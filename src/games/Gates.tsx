import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronsUp, Play as PlayIcon, Shield, Star } from 'lucide-react';
import { SKINS } from '../../shared/catalog.ts';
import type { GateItem } from '../../shared/types.ts';
import { sfx } from '../lib/sound.ts';
import type { GameProps } from './types.ts';
import '../styles/game-gates.css';

export const how = [
  'Đọc câu ở phía trên rồi lái tàu Rô qua cổng ĐÚNG (bên trái) hoặc cổng SAI (bên phải).',
  'Bàn phím: mũi tên trái, phải hoặc A, D để chọn cổng; mũi tên lên để tăng tốc khi đã chắc. Điện thoại: chạm nửa màn hình hoặc vuốt sang bên.',
  'Em có 4 khiên. Chọn nhầm thì mất một khiên và tàu dừng lại để em đọc lý do.',
];

const TOTAL = 14, SHIELDS = 4;
// Đơn vị không gian: tàu ở độ sâu 1, vật ở độ sâu z thu nhỏ 1/z.
const FAR = 10, LOCK = 1.75, STOP = 1.22, LANE = .47, GATE_Y = .18, SHIP_Y = .3;
const RIGHT = '#5fd6a2', WRONG = '#f2728a', DEEP = '#0a1a3c';
const ACCENTS = [[69, 208, 232], [245, 160, 141], [255, 211, 110]]; // mỗi chặng một màu vòng cửa

type Lane = -1 | 0 | 1;
type Phase = 'intro' | 'ask' | 'stars' | 'crash' | 'exit' | 'end';
interface Pickup { z: number; x: number; got: boolean }
interface Bit { x: number; y: number; vx: number; vy: number; life: number; color: string; r: number }
interface Gate { z: number; truth: boolean; shut: Lane | 2; shutAt: number; passed: boolean } // shut 2: cả hai cổng đều đóng
interface World {
  phase: Phase; t: number; time: number; cam: number; v: number; ship: number; lane: Lane; boost: boolean; locked: boolean;
  i: number; right: number; combo: number; best: number; stars: number; shields: number; gate: Gate | null; picks: Pickup[]; bits: Bit[];
  shake: number; ringT: number; ringColor: string; cruise: number; crashAt: number; paused: boolean; done: boolean;
}
interface Ui { phase: Phase; i: number; lane: Lane; boost: boolean; combo: number; stars: number; shields: number; paused: boolean; missed: boolean }

const shuffle = <T,>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
/** Chọn câu ngẫu nhiên nhưng cân bằng đúng/sai, để bấm mãi một bên không ăn điểm. */
function pick(all: GateItem[]) {
  const yes = shuffle(all.filter((g) => g.truth)), no = shuffle(all.filter((g) => !g.truth)), n = Math.min(TOTAL, all.length);
  const a = Math.min(yes.length, Math.max(n - no.length, Math.round(n / 2)));
  return shuffle([...yes.slice(0, a), ...no.slice(0, n - a)]);
}
const stageOf = (i: number) => i < 5 ? 0 : i < 10 ? 1 : 2;
/** Số giây từ lúc hiện câu tới lúc chạm cổng: câu dài được đọc lâu hơn, càng về cuối càng gấp. */
const readTime = (s: string, i: number) => Math.min(15, Math.max(7.5, 5.2 + s.length * .115)) * [1, .9, .8][stageOf(i)];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k)).join()})`;

function star4(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 - Math.PI / 2, q = k % 2 ? r * .36 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill();
}
function shape(c: CanvasRenderingContext2D, kind: 'yes' | 'no', r: number) {
  c.beginPath(); if (kind === 'yes') c.arc(0, 0, r, 0, 7); else { const d = r * 1.17; c.moveTo(0, -d); c.lineTo(d, 0); c.lineTo(0, d); c.lineTo(-d, 0); c.closePath(); }
}

function drawGate(c: CanvasRenderingContext2D, g: Gate, side: -1 | 1, s: number, chosen: boolean, now: number, reveal: boolean) {
  const kind = side < 0 ? 'yes' : 'no', color = side < 0 ? RIGHT : WRONG, r = .33 * s;
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  // thanh nối với vỏ hầm
  c.strokeStyle = '#2a4684'; c.lineWidth = .05 * s; c.beginPath(); c.moveTo(side * r, 0); c.lineTo(side * .72 * s, 0); c.moveTo(0, r); c.lineTo(0, .95 * s); c.stroke();
  shape(c, kind, r); c.fillStyle = '#06102a8c'; c.fill();
  if (g.shut === side || g.shut === 2) {
    const k = clamp((now - g.shutAt) / .16), w = r * 1.25;
    c.save(); shape(c, kind, r); c.clip();
    for (const h of [-1, 1]) {
      const x = h < 0 ? -w * (2 - k) : w * (1 - k);
      c.fillStyle = '#1d3670'; c.fillRect(x, -w, w, w * 2); c.fillStyle = '#2a4684'; for (const y of [-.6, 0, .6]) c.fillRect(x, y * w - .012 * s, w, .024 * s);
      c.fillStyle = '#ffd36e'; c.fillRect(h < 0 ? x + w - .035 * s : x, -w, .035 * s, w * 2);
    }
    c.restore();
  }
  shape(c, kind, r); c.strokeStyle = DEEP; c.lineWidth = .115 * s; c.stroke(); c.strokeStyle = color; c.lineWidth = .07 * s; c.stroke();
  if (chosen || reveal) { shape(c, kind, r + .085 * s); c.strokeStyle = '#eef8ff'; c.lineWidth = .016 * s; c.stroke(); }
  // bảng tên
  const pw = (kind === 'yes' ? .52 : .46) * s, ph = .15 * s, py = -r * (kind === 'yes' ? 1 : 1.17) - .13 * s;
  c.fillStyle = color; c.beginPath(); if (kind === 'yes') c.roundRect(-pw / 2, py - ph / 2, pw, ph, ph / 2); else { c.moveTo(-pw / 2, py); c.lineTo(-pw / 2 + ph / 2, py - ph / 2); c.lineTo(pw / 2 - ph / 2, py - ph / 2); c.lineTo(pw / 2, py); c.lineTo(pw / 2 - ph / 2, py + ph / 2); c.lineTo(-pw / 2 + ph / 2, py + ph / 2); c.closePath(); } c.fill();
  c.fillStyle = c.strokeStyle = DEEP; c.font = `700 ${.094 * s}px 'Be Vietnam Pro', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(side < 0 ? 'ĐÚNG' : 'SAI', (side < 0 ? .055 : .05) * s, py + .006 * s);
  const ix = (side < 0 ? -.165 : -.1) * s, q = .028 * s; c.lineWidth = .02 * s; c.beginPath();
  if (side < 0) { c.moveTo(ix - q, py); c.lineTo(ix - q * .2, py + q * .8); c.lineTo(ix + q * 1.2, py - q * .9); } else { c.moveTo(ix - q, py - q); c.lineTo(ix + q, py + q); c.moveTo(ix + q, py - q); c.lineTo(ix - q, py + q); } c.stroke();
  c.restore();
}

/** Tàu Rô nhìn từ phía sau, hơi từ trên xuống: mũi hướng vào hầm, ống xả hướng về người chơi. */
function drawShip(c: CanvasRenderingContext2D, s: number, skin: string, tilt: number, power: number, time: number, calm: boolean) {
  const k = SKINS[skin] ?? SKINS.coral, u = s * .0029; c.save(); c.rotate(tilt); c.scale(u, u); c.lineJoin = 'round';
  const wob = calm ? 0 : Math.sin(time * 34) * 3, len = 46 + power * 74 + wob;
  c.fillStyle = '#45d0e8'; c.beginPath(); c.moveTo(-17, 40); c.quadraticCurveTo(-24, 40 + len * .55, 0, 40 + len); c.quadraticCurveTo(24, 40 + len * .55, 17, 40); c.fill();
  c.fillStyle = '#eef8ff'; c.beginPath(); c.moveTo(-10, 40); c.quadraticCurveTo(-13, 40 + len * .35, 0, 40 + len * .62); c.quadraticCurveTo(13, 40 + len * .35, 10, 40); c.fill();
  c.fillStyle = k.fin; for (const h of [-1, 1]) { c.beginPath(); c.moveTo(h * 28, -14); c.bezierCurveTo(h * 66, 0, h * 78, 26, h * 74, 62); c.quadraticCurveTo(h * 54, 40, h * 24, 42); c.closePath(); c.fill(); }
  c.fillStyle = k.body; c.beginPath(); c.moveTo(0, -76); c.bezierCurveTo(28, -56, 46, -14, 40, 18); c.bezierCurveTo(36, 42, 20, 50, 0, 50); c.bezierCurveTo(-20, 50, -36, 42, -40, 18); c.bezierCurveTo(-46, -14, -28, -56, 0, -76); c.fill();
  c.save(); c.globalAlpha = .35; c.fillStyle = k.fin; c.beginPath(); c.moveTo(0, -76); c.bezierCurveTo(28, -56, 46, -14, 40, 18); c.bezierCurveTo(36, 42, 20, 50, 4, 50); c.bezierCurveTo(26, 14, 22, -40, 0, -76); c.fill(); c.restore();
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -28, 17, 15, 0, 0, 7); c.fill(); c.fillStyle = k.eye; c.beginPath(); c.ellipse(0, -28, 12.5, 10.5, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-4, -32, 3.6, 0, 7); c.fill();
  c.fillStyle = k.fin; c.beginPath(); c.ellipse(0, 32, 25, 18, 0, 0, 7); c.fill(); c.fillStyle = k.eye; c.beginPath(); c.ellipse(0, 33, 18, 12.5, 0, 0, 7); c.fill();
  c.fillStyle = '#45d0e8'; c.beginPath(); c.ellipse(0, 34, 12, 8, 0, 0, 7); c.fill(); c.fillStyle = '#eef8ff'; c.beginPath(); c.ellipse(0, 35, 6, 4, 0, 0, 7); c.fill();
  c.restore();
}

export function Game({ data, skin, onFinish }: GameProps) {
  const [items] = useState(() => pick(data.gates));
  const canvas = useRef<HTMLCanvasElement>(null), bar = useRef<HTMLElement>(null), next = useRef<HTMLButtonElement>(null), finish = useRef(onFinish); finish.current = onFinish;
  const [ui, setUi] = useState<Ui>({ phase: 'intro', i: 0, lane: 0, boost: false, combo: 0, stars: 0, shields: SHIELDS, paused: false, missed: false });
  const world = useRef<World>(null);
  world.current ??= { phase: 'intro', t: 0, time: 0, cam: 0, v: 3, ship: 0, lane: 0, boost: false, locked: false, i: 0, right: 0, combo: 0, best: 0, stars: 0, shields: SHIELDS, gate: null, picks: [], bits: [], shake: 0, ringT: 9, ringColor: RIGHT, cruise: 1, crashAt: 0, paused: false, done: false };
  const w = world.current;
  const act = useRef<{ steer: (l: Lane) => void; boost: () => void; go: () => void; resume: () => void }>(null!);

  useEffect(() => {
    const cv = canvas.current!, c = cv.getContext('2d')!, mq = matchMedia('(prefers-reduced-motion: reduce)');
    let W = 0, H = 0, raf = 0, last = 0;
    const sync = () => setUi({ phase: w.phase, i: w.i, lane: w.lane, boost: w.boost, combo: w.combo, stars: w.stars, shields: w.shields, paused: w.paused, missed: w.gate?.shut === 2 });
    const to = (p: Phase) => { w.phase = p; w.t = 0; };
    const ask = () => {
      w.lane = 0; w.boost = false; w.locked = false; w.picks = []; w.cruise = (FAR - 1) / readTime(items[w.i].statement, w.i);
      w.gate = { z: w.cam + FAR, truth: items[w.i].truth, shut: 0, shutAt: 0, passed: false }; to('ask'); sync();
    };
    const advance = () => { w.i++; if (w.i >= items.length) { w.i = items.length - 1; w.lane = 0; to('end'); sync(); } else ask(); };
    const burst = (x: number, y: number, n: number, color: string, power = 1) => { if (!mq.matches) for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, q = (.4 + Math.random() * .9) * power; w.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, life: 1, color, r: .018 + Math.random() * .026 }); } };
    const crash = () => { w.shields--; w.combo = 0; w.boost = false; w.v = 0; w.shake = mq.matches ? 0 : 1; w.crashAt = performance.now(); burst(w.ship, GATE_Y, 16, '#ffd36e'); sfx('bad'); to('crash'); sync(); };
    const pass = () => {
      const g = w.gate!; g.passed = true; w.right++; w.combo++; w.best = Math.max(w.best, w.combo); w.boost = false; w.ringT = 0; w.ringColor = g.truth ? RIGHT : WRONG; burst(w.ship, SHIP_Y, 18, w.ringColor, 1.3); sfx('good');
      const n = 3 + Math.min(w.combo, 5);
      if (mq.matches) w.stars += n;
      else { const flip = Math.random() < .65; w.picks = Array.from({ length: n }, (_, k) => ({ z: w.cam + 4.2 + k * .95 + (flip && k >= n / 2 ? 1.4 : 0), x: w.lane * (flip && k >= n / 2 ? -1 : 1) * LANE, got: false })); }
      to('stars'); sync();
    };
    act.current = {
      steer: (l) => {
        if (w.paused || (w.phase !== 'ask' && w.phase !== 'stars') || w.locked && w.phase === 'ask') return;
        if (w.lane === l) return; w.lane = l; w.boost = false; sfx('flip'); sync();
      },
      boost: () => { if (w.paused || w.phase !== 'ask' || !w.lane || w.boost || w.locked) return; w.boost = true; sfx('shoot'); sync(); },
      go: () => {
        if (w.paused || w.phase !== 'crash' || performance.now() - w.crashAt < 600) return; sfx('tap');
        if (w.shields <= 0) { if (!w.done) { w.done = true; result(false); } return; }
        const g = w.gate!; g.shut = 0; w.lane = g.truth ? -1 : 1; to('exit'); sync();
      },
      resume: () => { w.paused = false; last = 0; sync(); },
    };
    const result = (won: boolean) => finish.current({ score: w.right / items.length * 100, won, lines: [`Qua đúng ${w.right} trên ${items.length} cổng.`, `Combo dài nhất: ${w.best} cổng liên tiếp.`, `Gom được ${w.stars} sao trong đường hầm.`] });

    const step = (dt: number) => {
      const calm = mq.matches; w.t += dt; w.time += dt; w.ringT += dt; let want = w.cruise;
      if (w.phase === 'intro') { want = 2.4; if (w.t > 1.1) ask(); }
      else if (w.phase === 'ask') {
        const g = w.gate!, z = g.z - w.cam; if (w.boost) want = calm ? 4 : 6.5;
        if (!w.locked && z < LOCK) { w.locked = true; const good = w.lane && (w.lane < 0) === g.truth; if (!good) { g.shut = w.lane || 2; g.shutAt = w.time; sfx('boom'); } }
        if (g.shut) { w.v = Math.min(w.v, Math.max(.9, (z - STOP) * 6)); want = w.v; if (z <= STOP) crash(); } else if (z <= 1) pass();
      } else if (w.phase === 'crash') want = 0;
      else if (w.phase === 'exit') { want = Math.abs(w.ship - w.lane * LANE) > .12 ? .1 : 3.4; if (w.cam > w.gate!.z - .2) advance(); }
      else if (w.phase === 'stars') {
        want = calm ? 1.5 : 4.4;
        for (const p of w.picks) if (!p.got && p.z - w.cam < 1.05 && p.z - w.cam > .8 && Math.abs(p.x - w.ship) < .3) { p.got = true; w.stars++; burst(p.x, SHIP_Y - .05, 6, '#ffd36e', .7); sfx('tap'); sync(); }
        if (calm ? w.t > 1.3 : w.cam > w.picks[w.picks.length - 1].z - .7) advance();
      } else { want = calm ? 1 : 5; if (w.t > 1.4 && !w.done) { w.done = true; result(true); } }
      if (w.phase !== 'crash') { w.v += (want - w.v) * (1 - Math.exp(-dt * 4.5)); w.cam += w.v * dt; }
      w.ship += (w.lane * LANE - w.ship) * (1 - Math.exp(-dt * 9));
      w.shake = Math.max(0, w.shake - dt * 2.6);
      for (const b of w.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .97; b.vy = b.vy * .97 + dt * .5; b.life -= dt * 1.5; } w.bits = w.bits.filter((b) => b.life > 0);
      if (bar.current) bar.current.style.transform = `scaleX(${w.phase === 'ask' ? clamp((w.gate!.z - w.cam - 1) / (FAR - 1)) : 0})`;
    };

    const draw = () => {
      const calm = mq.matches, cam = calm ? 0 : w.cam, S = Math.min(W * .52, H * .5), fast = clamp((w.v - 1.5) / 4);
      const cx = W / 2 - (calm ? 0 : w.ship * S * .12), cy = H * (W < 640 ? .57 : .54), bend = (z: number) => calm ? 0 : Math.sin((w.cam + z) * .16) * .09 * (z - 1);
      c.save(); c.fillStyle = '#0a1a3c'; c.fillRect(0, 0, W, H);
      if (w.shake) c.translate(Math.sin(w.time * 70) * w.shake * 9, Math.cos(w.time * 55) * w.shake * 6);
      const X = (x: number, z: number) => cx + (x + bend(z)) / z * S, Y = (y: number, z: number) => cy + y / z * S;
      // vòng đồng tâm: vẽ từ gần ra xa, vòng xa đè lên trong
      const gap = .5, far = [16, 42, 92], stage = ACCENTS[stageOf(w.i)];
      for (let k = Math.ceil((cam + .2) / gap); k * gap - cam < 15; k++) {
        const z = k * gap - cam, fog = clamp((z - .6) / 9), r = 1.12 / z * S;
        c.beginPath(); c.arc(X(0, z), Y(0, z), r, 0, 7);
        c.fillStyle = mix(k % 2 ? [9, 22, 54] : [14 - fast * 2, 32 - fast * 4, 74 - fast * 8], far, fog); c.fill();
        if (k % 5 === 0) { c.strokeStyle = mix(stage, far, clamp(fog * 1.15 + (z < .7 ? .25 : 0))); c.lineWidth = .085 / z * S; c.stroke(); c.beginPath(); c.arc(X(0, z), Y(0, z), r - .075 / z * S, 0, 7); c.strokeStyle = mix([6, 16, 42], far, fog); c.lineWidth = .06 / z * S; c.stroke(); }
      }
      // vệt sao dọc vách hầm, dài ra khi bay nhanh
      c.lineCap = 'round';
      for (let k = 0; k < 34; k++) {
        const z = 12 - ((cam + k * 2.399) % 12) + .25, a = k * 2.399, R = .8 + (k % 5) * .06, z2 = z + (calm ? .02 : .05 + w.v * .07);
        c.strokeStyle = k % 4 ? '#a9bfe6' : '#ffd36e'; c.globalAlpha = clamp((12 - z) / 6) * .7; c.lineWidth = Math.min(4, .011 / z * S);
        c.beginPath(); c.moveTo(X(Math.cos(a) * R, z), Y(Math.sin(a) * R, z)); c.lineTo(X(Math.cos(a) * R, z2), Y(Math.sin(a) * R, z2)); c.stroke();
      }
      c.globalAlpha = 1;
      const g = w.gate, gz = g ? g.z - w.cam : -1;
      const gates = () => { if (!g || gz < .5) return; c.globalAlpha = clamp((gz - .5) / .5) * clamp((FAR + 1 - gz) * 2);
        for (const side of [-1, 1] as const) { c.save(); c.translate(X(side * LANE, gz), Y(GATE_Y, gz)); drawGate(c, g, side, S / gz, w.phase === 'ask' && w.lane === side, w.time, w.phase === 'crash' && (side < 0) === g.truth); c.restore(); } c.globalAlpha = 1; };
      const picks = (front: boolean) => { for (const p of w.picks) { const z = p.z - w.cam; if (p.got || z < .4 || z > 9 || z < 1 !== front) continue; c.fillStyle = '#ffd36e'; star4(c, X(p.x, z), Y(SHIP_Y - .04, z), .115 / z * S); } };
      picks(false); if (gz >= 1) gates();
      if (w.ringT < .55 && !calm) { const k = w.ringT / .55; c.globalAlpha = 1 - k; c.strokeStyle = w.ringColor; c.lineWidth = S * .06 * (1 - k); c.beginPath(); c.arc(X(w.ship, 1), Y(SHIP_Y, 1), S * (.25 + k * .9), 0, 7); c.stroke(); c.globalAlpha = 1; }
      const lean = w.lane * LANE - w.ship, hover = calm || w.phase === 'crash' ? 0 : Math.sin(w.time * 2.2) * .012;
      c.save(); c.translate(X(w.ship, 1), Y(SHIP_Y + hover, 1)); drawShip(c, S, skin, clamp(lean * 1.1, -.45, .45), w.phase === 'crash' ? -.35 : fast, w.time, calm); c.restore();
      if (gz < 1) gates(); picks(true);
      for (const b of w.bits) { c.globalAlpha = clamp(b.life * 1.6); c.fillStyle = b.color; star4(c, X(b.x, 1), Y(b.y, 1), b.r * S * 1.5); }
      c.restore();
    };
    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0); draw(); };
    const frame = (now: number) => { raf = requestAnimationFrame(frame); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; if (w.paused || w.done) return; step(dt); draw(); };
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const enter = e.key === 'Enter' || e.key === ' ';
      if (enter && e.repeat) { e.preventDefault(); return; } if (enter && (e.target as HTMLElement).closest?.('button, a')) return;
      const k = e.code; let used = true;
      if (k === 'ArrowLeft' || k === 'KeyA') act.current.steer(-1); else if (k === 'ArrowRight' || k === 'KeyD') act.current.steer(1);
      else if (k === 'ArrowUp' || k === 'KeyW' || enter) { if (enter && w.paused) act.current.resume(); else if (enter && w.phase === 'crash') act.current.go(); else if (!e.repeat) act.current.boost(); } else used = false;
      if (used) e.preventDefault();
    };
    const hide = () => { if (document.hidden && !w.done) { w.paused = true; sync(); } };
    const ro = new ResizeObserver(size); ro.observe(cv); addEventListener('keydown', onKey); document.addEventListener('visibilitychange', hide); raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', hide); };
  }, [items, skin, w]);

  useEffect(() => { if (ui.phase === 'crash' || ui.paused) next.current?.focus({ preventScroll: true }); }, [ui.phase, ui.paused]);

  // chạm nửa màn để chọn, vuốt ngang để đổi làn, vuốt lên để tăng tốc
  const touch = useRef<{ x: number; y: number; used: boolean } | null>(null);
  const item = items[ui.i], asking = ui.phase === 'ask' || ui.phase === 'crash' || ui.phase === 'exit', crash = ui.phase === 'crash';
  const lanes = ui.phase === 'ask' || ui.phase === 'stars';
  return <div className="gt">
    <canvas ref={canvas} className="gt-cv" aria-hidden
      onPointerDown={(e) => { touch.current = { x: e.clientX, y: e.clientY, used: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { const t = touch.current; if (!t || t.used) return; const dx = e.clientX - t.x, dy = e.clientY - t.y; if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy)) { t.used = true; act.current.steer(dx < 0 ? -1 : 1); } else if (dy < -44) { t.used = true; act.current.boost(); } }}
      onPointerUp={(e) => { const t = touch.current; touch.current = null; if (t && !t.used) { const r = e.currentTarget.getBoundingClientRect(); act.current.steer(e.clientX < r.left + r.width / 2 ? -1 : 1); } }}
      onPointerCancel={() => { touch.current = null; }} />
    <div className="gt-top">
      <div className="gt-hud">
        <span className="gt-count" aria-label={`Cổng ${ui.i + 1} trên ${items.length}`}>Cổng&nbsp;<b>{ui.i + 1}</b>/{items.length}</span>
        <span className="gt-shields" role="img" aria-label={`Còn ${ui.shields} khiên`}>{Array.from({ length: SHIELDS }, (_, k) => <Shield key={k} size={24} className={k < ui.shields ? 'on' : ''} />)}</span>
        <span className="gt-stars" aria-label={`${ui.stars} sao`}><Star size={22} fill="currentColor" /> <b>{ui.stars}</b></span>
      </div>
      <div className={'gt-card' + (crash ? ' crash' : '')} aria-live="polite">
        {asking ? <p key={ui.i} className="gt-say">{item.statement}</p>
          : <p key={ui.phase + ui.i} className="gt-say cheer">{ui.phase === 'intro' ? 'Sẵn sàng nhé, câu đầu tiên sắp tới!' : ui.phase === 'end' ? 'Ra khỏi đường hầm rồi!' : ui.combo > 1 ? `Chính xác! Combo ${ui.combo}` : 'Chính xác! Gom sao nào'}</p>}
        {crash && <div className="gt-why"><p><b>{ui.missed ? 'Em chưa kịp chọn cổng. ' : ''}Câu này <span className={item.truth ? 'yes' : 'no'}>{item.truth ? 'ĐÚNG' : 'SAI'}</span>.</b> {item.why}</p>
          <button ref={next} className="btn" onClick={() => act.current.go()}>{ui.shields > 0 ? 'Bay tiếp' : 'Xem kết quả'} <ArrowRight size={20} /></button></div>}
        {!crash && <i className="gt-time" aria-hidden><i ref={bar} /></i>}
      </div>
    </div>
    {!crash && ui.phase !== 'exit' && <div className="gt-keys">
      <button className={'gt-lane yes' + (ui.lane < 0 ? ' on' : '')} aria-pressed={ui.lane < 0} disabled={!lanes} onClick={() => act.current.steer(-1)}><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden><circle cx="13" cy="13" r="11" /><path d="M8 13.5l3.6 3.6L18.5 9.5" /></svg>ĐÚNG</button>
      <button className="gt-boost" disabled={ui.phase !== 'ask' || !ui.lane || ui.boost} onClick={() => act.current.boost()}><ChevronsUp size={24} />{ui.boost ? 'Đang lao tới' : 'Tăng tốc'}</button>
      <button className={'gt-lane no' + (ui.lane > 0 ? ' on' : '')} aria-pressed={ui.lane > 0} disabled={!lanes} onClick={() => act.current.steer(1)}><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden><path d="M13 1.500L24.5 13 13 24.5 1.5 13Z" /><path d="M9.5 9.500l7 7M16.5 9.500l-7 7" /></svg>SAI</button>
    </div>}
    {ui.paused && <div className="gt-pause"><h2>Đang tạm dừng</h2><p>Tàu Rô đợi em ở đây.</p><button ref={next} className="btn" onClick={() => act.current.resume()}><PlayIcon size={20} /> Bay tiếp</button></div>}
  </div>;
}
