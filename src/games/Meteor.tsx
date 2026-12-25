import { useEffect, useRef, useState } from 'react';
import { Shield } from 'lucide-react';
import { SKINS } from '../../shared/catalog.ts';
import type { ShotItem } from '../../shared/types.ts';
import { sfx } from '../lib/sound.ts';
import type { GameProps } from './types.ts';
import '../styles/game-meteor.css';

export const how = [
  'Đọc câu hỏi rồi bắn thiên thạch mang đáp án đúng, trước khi nó chạm khiên. Em có 3 khiên.',
  'Chạm hoặc nhấp thẳng vào thiên thạch để bắn.',
  'Dùng bàn phím: phím ← → để lái, phím cách để bắn, hoặc bấm số 1 đến 4.',
];

const TOTAL = 12, SHIELDS = 3;
const ROCKS = [['#5C73B3', '#465A94'], ['#6F68A8', '#57508C'], ['#4C7F9E', '#3A657F'], ['#806A98', '#66537C']];
const FONT = '"JetBrains Mono Variable", "JetBrains Mono", Consolas, monospace';

type Phase = 'intro' | 'fall' | 'hit' | 'reveal' | 'end';
interface Round { q: string; correct: string; options: string[]; answer: number }
interface Rock { lane: number; front: boolean; gone: boolean; angle: number; spin: number; shape: number[]; color: string[]; x: number; y: number; box: { x: number; y: number; w: number; h: number } }
interface Bit { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; star: boolean; rot: number }
interface World {
  phase: Phase; t: number; i: number; shields: number; right: number; combo: number; best: number; fall: number; speed: number;
  rocks: Rock[]; bits: Bit[]; shots: { x: number; y: number; lane: number | null }[];
  shipX: number; vx: number; goal: number | null; aim: number | null; cool: number; shake: number; flash: number; from: { x: number; y: number }; paused: boolean; done: boolean;
}
interface Ui { i: number; marks: boolean[]; shields: number; combo: number; phase: Phase; note: string; paused: boolean }

const shuffle = <T,>(a: readonly T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const makeRounds = (shots: ShotItem[]): Round[] => shuffle(shots).slice(0, TOTAL).map((s) => { const options = shuffle([s.correct, ...s.wrong]); return { q: s.q, correct: s.correct, options, answer: options.indexOf(s.correct) }; });
/** Giây để thiên thạch rơi tới khiên: câu dài được thêm thời gian, câu sau nhanh hơn câu trước. */
const fallTime = (r: Round, i: number, n: number) => 17 - 6 * (i / Math.max(1, n - 1)) + Math.min(4, r.q.length * .045) + Math.min(2.5, r.options.join('').length * .035);
const makeRocks = (): Rock[] => {
  const flip = Math.random() < .5; const colors = shuffle(ROCKS);
  return [0, 1, 2, 3].map((lane) => ({ lane, front: (lane % 2 === 0) === flip, gone: false, angle: Math.random() * 6, spin: (Math.random() - .5) * .5, shape: Array.from({ length: 10 }, () => .86 + Math.random() * .2), color: colors[lane], x: 0, y: 0, box: { x: 0, y: 0, w: 0, h: 0 } }));
};

export function Game({ data, skin, onFinish }: GameProps) {
  const [rounds] = useState(() => makeRounds(data.shots));
  const [ui, setUi] = useState<Ui>({ i: 0, marks: [], shields: SHIELDS, combo: 0, phase: 'intro', note: '', paused: false });
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), card = useRef<HTMLDivElement>(null);
  const world = useRef<World>(null);
  world.current ??= { phase: 'intro', t: 0, i: 0, shields: SHIELDS, right: 0, combo: 0, best: 0, fall: 0, speed: 1 / fallTime(rounds[0], 0, rounds.length), rocks: makeRocks(), bits: [], shots: [], shipX: -1, vx: 0, goal: null, aim: null, cool: 0, shake: 0, flash: 0, from: { x: 0, y: 0 }, paused: false, done: false };
  const finish = useRef(onFinish); finish.current = onFinish;
  const act = useRef<{ next: () => void; resume: () => void }>({ next: () => {}, resume: () => {} });

  useEffect(() => {
    const w = world.current!, cv = canvas.current!, g = cv.getContext('2d')!, n = rounds.length;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const c = SKINS[skin] ?? SKINS.coral;
    const body = new Path2D('M100 10c34 28 46 68 34 124-3 13-8 20-14 24H80c-6-4-11-11-14-24C54 78 66 38 100 10Z');
    const shade = new Path2D('M100 10c34 28 46 68 34 124-3 13-8 20-14 24h-14c22-46 20-104-6-148Z');
    const fins = new Path2D('M66 98C40 112 34 134 38 160c12-14 24-18 36-16Z M134 98c26 14 32 36 28 62-12-14-24-18-36-16Z');
    const sky = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.6, v: .004 + Math.random() * .012 }));
    const keys = new Set<string>();
    let W = 0, H = 0, top = 150, clock = 0, raf = 0, last = 0;

    /* ----- Kích thước ----- */
    const size = () => {
      if (!root.current || !card.current) return;
      const r = root.current.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), old = W; W = r.width; H = r.height;
      const pw = Math.round(W * d), ph = Math.round(H * d); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; } g.setTransform(d, 0, 0, d, 0, 0);
      top = card.current!.offsetTop + card.current!.offsetHeight; w.shipX = w.shipX < 0 || !old ? W / 2 : w.shipX / old * W;
    };
    const small = () => W < 860;
    const field = () => Math.min(W, 1160);
    const laneX = (l: number) => (W - field()) / 2 + field() * (l + .5) / 4;
    const rad = () => small() ? clamp(W / 8 - 7, 36, 54) : 58;
    const shipSize = () => small() ? 82 : 104;
    const shieldY = (x: number) => { const R = Math.max(W, 700) * 3; return H - (small() ? 142 : 172) + R - Math.sqrt(R * R - (x - W / 2) ** 2); };
    const shipY = () => shieldY(w.shipX) + shipSize() * .5 + 30;
    const place = () => {
      const r = rad(), gap = small() ? Math.min(108, r + 62) : 34, start = top + r + 22, dist = Math.max(60, shieldY(laneX(0)) - r - start - gap);
      for (const k of w.rocks) {
        k.x = laneX(k.lane); k.y = start + (k.front ? gap : 0) + w.fall * dist;
        if (w.phase === 'intro') { const p = 1 - Math.min(1, w.t / .7); k.y -= calm ? 0 : p * p * (start + gap + r); }
      }
    };

    /* ----- Diễn biến ----- */
    const show = (o: Partial<Ui>) => setUi((s) => ({ ...s, ...o }));
    const go = (p: Phase) => { w.phase = p; w.t = 0; };
    const burst = (x: number, y: number, count: number, colors: string[], star: boolean) => {
      if (calm) return;
      for (let i = 0; i < count; i++) { const a = Math.random() * 7, v = 60 + Math.random() * 300, max = .6 + Math.random() * .7; w.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: max, max, size: star ? 7 + Math.random() * 12 : 4 + Math.random() * 8, color: colors[i % colors.length], star, rot: Math.random() * 6 }); }
    };
    const lose = (note: string) => {
      const k = w.rocks[rounds[w.i].answer]; w.from = { x: k.x, y: k.y }; w.shields--; w.combo = 0; w.shots = []; w.aim = null; w.goal = null; w.flash = 1; if (!calm) w.shake = .35;
      sfx('bad'); go('reveal'); setUi((s) => ({ ...s, shields: w.shields, combo: 0, marks: [...s.marks, false], phase: 'reveal', note }));
    };
    const strike = (k: Rock) => {
      const r = rounds[w.i]; k.gone = true; sfx('boom'); w.shots = []; w.aim = null;
      if (k.lane !== r.answer) { burst(k.x, k.y, 16, k.color, false); lose(`Em bắn vào “${r.options[k.lane]}”, chưa đúng rồi.`); return; }
      w.right++; w.combo++; w.best = Math.max(w.best, w.combo); w.from = { x: k.x, y: k.y }; w.goal = null;
      burst(k.x, k.y, 18 + Math.min(6, w.combo) * 5, ['#FFD36E', '#FFF1C9', '#45D0E8'], true); sfx('good'); go('hit');
      setUi((s) => ({ ...s, combo: w.combo, marks: [...s.marks, true], phase: 'hit' }));
    };
    const end = () => {
      if (w.done) return; w.done = true; go('end'); const won = w.shields > 0;
      finish.current({ score: w.right / n * 100, won, lines: [`Bắn đúng ${w.right}/${n} câu.`, `Chuỗi đúng dài nhất: ${w.best}.`, won ? `Còn ${w.shields}/${SHIELDS} khiên.` : `Hết khiên ở câu ${w.i + 1}.`] });
    };
    const next = () => {
      if (w.done || (w.phase !== 'reveal' && w.phase !== 'hit')) return;
      if (w.shields <= 0 || w.i + 1 >= n) { end(); return; }
      w.i++; w.fall = 0; w.speed = 1 / fallTime(rounds[w.i], w.i, n); w.rocks = makeRocks(); w.shots = []; w.aim = null; go('intro'); show({ i: w.i, phase: 'intro', note: '' });
    };
    const pause = () => { if (w.done || w.paused) return; w.paused = true; keys.clear(); w.goal = null; show({ paused: true }); };
    const resume = () => { w.paused = false; show({ paused: false }); };
    act.current = { next, resume };
    const ready = () => !w.paused && (w.phase === 'fall' || (w.phase === 'intro' && w.t > .5));
    const fire = (lane: number | null) => { if (w.cool > 0) return; w.cool = .32; w.shots.push({ x: w.shipX, y: shipY() - shipSize() * .45, lane }); sfx('shoot'); };
    const aimAt = (lane: number) => { if (ready() && w.aim === null && !w.shots.length && !w.rocks[lane].gone) { w.aim = lane; w.goal = null; } };

    /* ----- Mỗi khung hình ----- */
    const step = (dt: number) => {
      w.t += dt; w.cool -= dt; w.shake = Math.max(0, w.shake - dt); w.flash = Math.max(0, w.flash - dt * 1.6);
      for (const b of w.bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 240 * dt; b.vx *= 1 - dt; b.rot += dt * 4; } w.bits = w.bits.filter((b) => b.life > 0);
      const before = w.shipX, half = shipSize() * .4, dir = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
      if (w.aim !== null) {
        const x = laneX(w.aim), d = x - w.shipX; w.shipX += Math.sign(d) * Math.min(Math.abs(d), Math.max(500, field() * 3) * dt);
        if (Math.abs(x - w.shipX) < 2 && !w.shots.length) fire(w.aim);
      } else if (dir) { w.goal = null; w.shipX += dir * Math.max(420, field() * .75) * dt; }
      else if (w.goal !== null) { const d = w.goal - w.shipX; w.shipX += d * Math.min(1, dt * 14); }
      w.shipX = clamp(w.shipX, half, W - half); w.vx += ((w.shipX - before) / Math.max(dt, .001) - w.vx) * Math.min(1, dt * 12);
      if (w.phase === 'intro' && w.t > .7) go('fall');
      // Đang ngắm thì đá gần như dừng: em đã chọn kịp thì không bị tính là trễ.
      if (w.phase === 'fall') w.fall += dt * w.speed * (w.aim !== null ? .1 : 1);
      place();
      if (w.phase === 'intro' || w.phase === 'fall') {
        for (const s of w.shots) {
          const y0 = s.y; s.y -= 1500 * dt;
          const hit = w.rocks.filter((k) => !k.gone && (s.lane === null ? Math.abs(k.x - s.x) < rad() : s.lane === k.lane) && s.y <= k.y + rad() * .8 && y0 >= k.y - rad()).sort((a, b) => b.y - a.y)[0];
          if (hit) { strike(hit); return; }
        }
        w.shots = w.shots.filter((s) => s.y > top - 20); if (w.aim !== null && !w.shots.length && w.cool <= 0 && Math.abs(laneX(w.aim) - w.shipX) < 2) w.aim = null;
        for (const k of w.rocks) if (!k.gone && k.y + rad() * .9 >= shieldY(k.x)) {
          if (k.lane === rounds[w.i].answer) { burst(k.x, shieldY(k.x), 16, ['#45D0E8', '#BFEBF5'], false); lose('Thiên thạch mang đáp án đúng đã chạm khiên.'); return; }
          k.gone = true; burst(k.x, k.y, 10, k.color, false); if (w.aim === k.lane) w.aim = null;
        }
      }
      if (w.phase === 'hit' && w.t > 1.25) next();
    };

    /* ----- Vẽ ----- */
    const star = (x: number, y: number, r: number, rot: number) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, q = i % 2 ? r * .36 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
    const fit = (text: string, max: number) => {
      const sizes = small() ? [16, 15, 14] : [20, 18, 16];
      for (const s of sizes) { g.font = `700 ${s}px ${FONT}`; const m = g.measureText(text).width; if (m <= max) return { s, lines: [text], m }; }
      const s = sizes[sizes.length - 1]; let cut = Math.ceil(text.length / 2), gap = 99;
      for (let i = 1; i < text.length; i++) if (/[\s=(,._]/.test(text[i - 1]) && Math.abs(i - text.length / 2) < gap) { gap = Math.abs(i - text.length / 2); cut = i; }
      const lines = [text.slice(0, cut).trimEnd(), text.slice(cut)]; return { s, lines, m: Math.max(...lines.map((l) => g.measureText(l).width)) };
    };
    const label = (k: Rock, text: string, x: number, y: number, free: boolean, tone: 'plain' | 'good') => {
      const lo = small() && !free ? (k.lane < 2 ? 6 : W / 2 + 4) : 6, hi = small() && !free ? (k.lane < 2 ? W / 2 - 4 : W - 6) : W - 6;
      const f = fit(text, small() ? (free ? W - 60 : W / 2 - 34) : field() / 4 - 50), bw = Math.max(f.m + 24, 52), bh = f.lines.length * f.s * 1.3 + 14, bx = clamp(x - bw / 2, lo, Math.max(lo, hi - bw)), by = y - bh / 2;
      g.beginPath(); g.roundRect(bx, by, bw, bh, Math.min(20, bh / 2)); g.fillStyle = tone === 'good' ? '#8FE0C4' : '#FFFFFF'; g.fill();
      g.fillStyle = '#0A1A3C'; g.textAlign = 'center'; g.textBaseline = 'middle'; f.lines.forEach((l, i) => g.fillText(l, bx + bw / 2, y + (i - (f.lines.length - 1) / 2) * f.s * 1.3 + 1));
      k.box = { x: bx, y: by, w: bw, h: bh };
    };
    const rock = (k: Rock, x: number, y: number) => {
      const r = rad(), rot = calm ? k.angle : k.angle + clock * k.spin;
      g.save(); g.translate(x, y);
      if (!calm && w.phase !== 'reveal') { g.fillStyle = '#14295A'; for (const [dx, h] of [[-.5, 1.5], [0, 2], [.5, 1.4]]) { g.beginPath(); g.roundRect(dx * r - r * .13, -r * h, r * .26, r * h, r * .13); g.fill(); } }
      g.rotate(rot); g.beginPath(); k.shape.forEach((s, i) => { const a = i / k.shape.length * Math.PI * 2; g.lineTo(Math.cos(a) * r * s, Math.sin(a) * r * s); }); g.closePath(); g.fillStyle = k.color[0]; g.fill();
      g.fillStyle = k.color[1]; for (const [a, d, s] of [[.6, .58, .2], [2.5, .62, .15], [4.4, .56, .24], [5.5, .7, .1]]) { g.beginPath(); g.arc(Math.cos(a) * r * d, Math.sin(a) * r * d, r * s, 0, 7); g.fill(); }
      g.restore();
    };
    const badge = (num: number, x: number, y: number) => { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fillStyle = '#FFD36E'; g.fill(); g.fillStyle = '#0A1A3C'; g.font = `700 16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(num), x, y + 1); };
    const ship = () => {
      const s = shipSize() / 200, sad = w.phase === 'reveal', joy = w.phase === 'hit';
      g.save(); g.translate(w.shipX, shipY() + (calm ? 0 : Math.sin(clock * 3) * 2)); g.rotate(clamp(w.vx / 2600, -.32, .32)); g.scale(s, s); g.translate(-100, -92);
      const len = calm ? 30 : 30 + Math.sin(clock * 26) * 8 + Math.min(16, Math.abs(w.vx) / 40); g.beginPath(); g.moveTo(82, 152); g.quadraticCurveTo(86, 170 + len * .4, 100, 164 + len); g.quadraticCurveTo(114, 170 + len * .4, 118, 152); g.closePath(); g.fillStyle = '#BFEBF5'; g.fill();
      g.fillStyle = c.fin; g.fill(fins); g.fillStyle = c.body; g.fill(body); g.globalAlpha = .35; g.fillStyle = c.fin; g.fill(shade); g.globalAlpha = 1;
      const dot = (x: number, y: number, r: number, f: string) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill(); };
      dot(100, 82, 30, '#fff'); dot(100, 82, 24, c.eye); g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round';
      if (joy) { g.beginPath(); g.arc(100, 90, 13, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else { const e = clamp(w.vx / 60, -8, 8); dot(94 + e, sad ? 91 : 72, 8, '#fff'); dot(107 + e, sad ? 79 : 87, 3.5, '#fff'); }
      g.strokeStyle = c.eye; g.beginPath(); if (sad) { g.moveTo(88, 132); g.quadraticCurveTo(100, 122, 112, 132); } else { g.moveTo(84, 122); g.quadraticCurveTo(100, 140, 116, 122); } g.stroke(); g.restore();
    };
    const arc = (off: number) => { const R = Math.max(W, 700) * 3, y = shieldY(W / 2) + off; g.beginPath(); g.arc(W / 2, y + R, R, -Math.PI / 2 - .3, -Math.PI / 2 + .3); };
    const draw = () => {
      g.fillStyle = '#06102A'; g.fillRect(-20, -20, W + 40, H + 40);
      g.save(); if (w.shake > 0) g.translate(Math.sin(clock * 70) * w.shake * 18, Math.cos(clock * 58) * w.shake * 12);
      g.fillStyle = '#A9BFE6'; for (const s of sky) { g.globalAlpha = .25 + s.r * .25; g.beginPath(); g.arc(s.x * W, ((s.y + (calm ? 0 : clock * s.v)) % 1) * H, s.r, 0, 7); g.fill(); } g.globalAlpha = 1;
      arc(shipSize() * .5 + 62); g.lineTo(W + 40, H + 40); g.lineTo(-40, H + 40); g.closePath(); g.fillStyle = '#14295A'; g.fill();
      for (let i = 0; i < SHIELDS; i++) { const on = i < w.shields, broke = i === w.shields && w.flash > 0; if (!on && !broke) continue; arc((SHIELDS - 1 - i) * 9); g.lineWidth = broke ? 5 + w.flash * 5 : 4; g.strokeStyle = broke ? '#F5A08D' : '#45D0E8'; g.globalAlpha = broke ? w.flash : 1 - (SHIELDS - 1 - i) * .22; g.stroke(); } g.globalAlpha = 1;
      const r = rounds[w.i], R = rad();
      g.fillStyle = '#FFD36E'; for (const s of w.shots) { g.beginPath(); g.roundRect(s.x - 4, s.y - 14, 8, 28, 4); g.fill(); }
      if (w.phase === 'intro' || w.phase === 'fall') {
        for (const k of w.rocks) if (!k.gone) { rock(k, k.x, k.y); if (w.aim === k.lane) { g.beginPath(); g.arc(k.x, k.y, R + 9, 0, 7); g.lineWidth = 4; g.strokeStyle = '#FFD36E'; g.stroke(); } }
        for (const k of w.rocks) if (!k.gone) { label(k, r.options[k.lane], k.x, k.y + 6, false, 'plain'); badge(k.lane + 1, k.x, k.y - R * .72); }
      } else if (w.phase === 'reveal') {
        const p = calm ? 1 : 1 - (1 - Math.min(1, w.t / .55)) ** 3, k = w.rocks[r.answer], x = w.from.x + (W / 2 - w.from.x) * p, y = w.from.y + (Math.max(top + R + 24, (top + shieldY(W / 2)) / 2) - w.from.y) * p;
        g.globalAlpha = Math.max(0, 1 - w.t / .4); if (g.globalAlpha > 0) for (const o of w.rocks) if (!o.gone && o !== k) rock(o, o.x, o.y); g.globalAlpha = 1;
        rock(k, x, y); g.beginPath(); g.arc(x, y, R + 13, 0, 7); g.lineWidth = 7; g.strokeStyle = '#8FE0C4'; g.stroke(); label(k, r.correct, x, y, true, 'good');
      }
      for (const b of w.bits) { g.globalAlpha = Math.min(1, b.life / b.max * 1.6); g.fillStyle = b.color; if (b.star) star(b.x, b.y, b.size, b.rot); else { g.beginPath(); g.arc(b.x, b.y, b.size * b.life / b.max, 0, 7); g.fill(); } } g.globalAlpha = 1;
      if (w.phase === 'hit') label(w.rocks[r.answer], r.correct, w.from.x, w.from.y - (calm ? 0 : Math.min(1, w.t) * 14), true, 'good');
      ship(); g.restore();
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (w.paused || w.done || !W) return; clock += dt; step(dt); if (!w.done) draw();
    };

    /* ----- Điều khiển ----- */
    const side = (e: KeyboardEvent) => e.code === 'ArrowLeft' || e.code === 'KeyA' ? 'l' : e.code === 'ArrowRight' || e.code === 'KeyD' ? 'r' : '';
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || w.done) return;
      const el = e.target instanceof Element ? e.target.closest('a, button') : null, press = e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter';
      if (press && el && (root.current!.contains(el) || el.matches(':focus-visible'))) return; // nút đang được chọn tự xử lý
      if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) { if (w.paused) resume(); else pause(); } return; }
      if (press) { e.preventDefault(); if (e.repeat && w.phase !== 'fall') return; if (w.paused) resume(); else if (w.phase === 'reveal') { if (w.t > .9) next(); } else if (e.code === 'Space' && ready() && w.aim === null) fire(null); return; }
      const s = side(e); if (s) { e.preventDefault(); if (!w.paused) keys.add(s); return; }
      const num = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (num && !e.repeat) aimAt(Number(num[1]) - 1);
    };
    const up = (e: KeyboardEvent) => { const s = side(e); if (s) keys.delete(s); };
    const at = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    const over = (p: { x: number; y: number }) => w.rocks.find((k) => !k.gone && p.x >= k.box.x - 4 && p.x <= k.box.x + k.box.w + 4 && p.y >= k.box.y - 4 && p.y <= k.box.y + k.box.h + 4) ?? w.rocks.find((k) => !k.gone && Math.hypot(p.x - k.x, p.y - k.y) < rad() + 6);
    let drag = false;
    const pDown = (e: PointerEvent) => {
      if (e.button !== 0 || !ready()) return; const p = at(e), k = over(p); if (k) { aimAt(k.lane); return; }
      if (w.aim === null && Math.hypot(p.x - w.shipX, p.y - shipY()) < shipSize() * .5) fire(null);
      drag = true; w.goal = p.x; cv.setPointerCapture(e.pointerId);
    };
    const pMove = (e: PointerEvent) => { const p = at(e); if (drag) w.goal = p.x; else if (e.pointerType === 'mouse') cv.style.cursor = ready() && over(p) ? 'pointer' : 'default'; };
    const pUp = () => { drag = false; };
    const hide = () => { if (document.hidden) pause(); };
    const blur = () => keys.clear();

    const ro = new ResizeObserver(() => { if (root.current && card.current) { size(); if (w.phase !== 'end') { place(); draw(); } } }); size(); if (root.current) ro.observe(root.current); if (card.current) ro.observe(card.current);
    void document.fonts?.load(`700 18px ${FONT}`, 'aă');
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur); document.addEventListener('visibilitychange', hide);
    cv.addEventListener('pointerdown', pDown); cv.addEventListener('pointermove', pMove); cv.addEventListener('pointerup', pUp); cv.addEventListener('pointercancel', pUp);
    raf = requestAnimationFrame((t) => { last = t; loop(t); });
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur); document.removeEventListener('visibilitychange', hide);
      cv.removeEventListener('pointerdown', pDown); cv.removeEventListener('pointermove', pMove); cv.removeEventListener('pointerup', pUp); cv.removeEventListener('pointercancel', pUp);
    };
  }, [rounds, skin]);

  const r = rounds[ui.i], last = ui.shields <= 0 || ui.i + 1 >= rounds.length;
  return <div className="mt" ref={root}>
    <canvas ref={canvas} className="mt-canvas" role="img" aria-label="Bốn thiên thạch mang đáp án đang rơi về phía tàu của em" />
    <div ref={card} className={'mt-card' + (ui.phase === 'reveal' ? ' bad' : ui.phase === 'hit' ? ' good' : '')}>
      <div className="mt-hud">
        <span className="mt-shields" role="img" aria-label={`Còn ${ui.shields} khiên`}>{Array.from({ length: SHIELDS }, (_, i) => <Shield key={i} size={24} className={i < ui.shields ? '' : 'off'} fill={i < ui.shields ? 'currentColor' : 'none'} />)}</span>
        <span className="mt-dots" role="img" aria-label={`Câu ${ui.i + 1} trên ${rounds.length}`}>{rounds.map((_, i) => <i key={i} className={i < ui.marks.length ? (ui.marks[i] ? 'ok' : 'no') : i === ui.i ? 'now' : ''} />)}</span>
        <span key={ui.combo} className={'mt-combo' + (ui.combo > 1 ? ' pop' : '')}>{ui.combo > 1 ? `Chuỗi ${ui.combo}` : ''}</span>
      </div>
      <div aria-live="polite">
        <p className="mt-q">{r.q}</p>
        <ol className="sr">{r.options.map((o, i) => <li key={i}>{`${i + 1}: ${o}`}</li>)}</ol>
      </div>
      {ui.phase === 'reveal' && <div className="mt-reveal" role="status"><p>{ui.note} Đáp án đúng: <code>{r.correct}</code></p><button className="btn sun" onClick={() => act.current.next()}>{last ? 'Xem kết quả' : 'Bắn câu tiếp'}</button></div>}
    </div>
    {ui.paused && <div className="mt-pause"><h2>Đang tạm dừng</h2><button className="btn" onClick={() => act.current.resume()}>Chơi tiếp</button></div>}
  </div>;
}
