// Nối vệ tinh: lật thẻ ghép cặp. Mỗi cặp đúng thành hai vệ tinh nối tia, bay lên lấp đầy quỹ đạo quanh hành tinh của bài.
import { Fragment, useEffect, useReducer, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { Radar, Zap } from 'lucide-react';
import type { PairItem } from '../../shared/types.ts';
import { sfx } from '../lib/sound.ts';
import { Planet } from '../ui/Planet.tsx';
import { Ro } from '../ui/Ro.tsx';
import type { RoMood } from '../ui/Ro.tsx';
import type { GameProps } from './types.ts';
import '../styles/game-memory.css';

export const how = [
  'Lật một thẻ vệ tinh (viền xanh) và một thẻ ăng-ten (viền vàng). Hai thẻ hợp nghĩa sẽ nối tia và bay lên quỹ đạo.',
  'Mở thẻ mới thì không mất gì. Chọn sai khi đã từng thấy thẻ đúng thì tốn 1 vạch năng lượng.',
  'Chạm vào thẻ, hoặc dùng phím mũi tên và Enter. Nối 3 cặp liền không tốn năng lượng được 1 lần quét radar (phím R).',
];

const COLS = 4, SIZES = [6, 8], ENERGY = [8, 10], HOLD = 1000, FLY = 1200, PEEK = 4000, SCAN = 2200;
type Side = 'a' | 'b';
interface Card { pair: number; side: Side; text: string; seen: boolean; st: 'down' | 'open' | 'hold' | 'gone' }
interface Sat { slot: number; t0: number; from: Record<Side, { x: number; y: number }> }
interface Msg { kind: 'info' | 'ok' | 'free' | 'waste'; note: string; pair?: PairItem }
interface State {
  round: number; pairs: PairItem[]; cards: Card[]; open: number[]; energy: number; got: number[]; sats: Sat[];
  scan: boolean; radar: number; combo: number; best: number; waste: number; matched: number; msg: Msg; phase: 'play' | 'done' | 'recap'; lost: boolean; shake: boolean;
}

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Vòng 2 ưu tiên cặp chưa gặp, thiếu thì ôn lại cặp của vòng 1. Bỏ cặp trùng chữ để không có hai đáp án. */
function plan(all: PairItem[]): PairItem[][] {
  const a = new Set<string>(), b = new Set<string>();
  const uniq = shuffle(all).filter((p) => { if (a.has(p.a) || b.has(p.b)) return false; a.add(p.a); b.add(p.b); return true; });
  const first = uniq.slice(0, SIZES[0]);
  return [first, [...uniq.slice(SIZES[0]), ...shuffle(first)].slice(0, SIZES[1])];
}
const deal = (pairs: PairItem[]): Card[] => shuffle(pairs.flatMap((p, pair) => (['a', 'b'] as const).map((side): Card => ({ pair, side, text: p[side], seen: false, st: 'down' }))));
const fresh = (round: number, pairs: PairItem[]) => ({
  round, pairs, cards: deal(pairs), open: [], energy: ENERGY[round], got: [], sats: [], scan: false, phase: 'play' as const, lost: false, shake: false,
  msg: { kind: 'info' as const, note: round ? 'Vòng 2 có 8 cặp. Nhớ vị trí những thẻ em đã mở nhé.' : 'Em lật một thẻ bất kỳ để bắt đầu.' },
});

const isCode = (t: string, side: Side) => side === 'a' ? !/[^\x00-\x7f]/.test(t.replace(/"[^"]*"/g, '')) : !/[a-zà-ỹđ]{3}/i.test(t);
/** Chèn chỗ được phép xuống dòng để code dài không bị cắt giữa từ. */
function Txt({ t, side }: { t: string; side: Side }) {
  const code = isCode(t, side), parts = code ? t.split(/(?<=[a-z0-9][(_.=])(?=\.\.\.|[^)\s.])|(?<=[a-z])(?=[A-Z])|(?=--)/) : [t];
  return <span className={code ? 'mm-code' : undefined}>{parts.map((p, i) => <Fragment key={i}>{i > 0 && <wbr />}{p.startsWith('--') ? <span className="mm-keep">{p}</span> : p}</Fragment>)}</span>;
}
function SatArt({ side }: { side: Side }) {
  return side === 'a'
    ? <svg viewBox="0 0 48 48" aria-hidden><g transform="rotate(-24 24 24)"><path d="M14 24h20" stroke="#EEF8FF" strokeWidth="3" /><rect x="1" y="16" width="14" height="16" rx="2" fill="#45D0E8" /><rect x="33" y="16" width="14" height="16" rx="2" fill="#45D0E8" /><path d="M8 16v16M1 24h14M40 16v16M33 24h14" stroke="#14295A" strokeWidth="2" /><rect x="17" y="13" width="14" height="22" rx="5" fill="#F5A08D" stroke="#0A1A3C" strokeWidth="2" /><circle cx="24" cy="21" r="3.5" fill="#0A1A3C" /></g></svg>
    : <svg viewBox="0 0 48 48" aria-hidden><path d="M24 30v9M14 42h20" stroke="#EEF8FF" strokeWidth="4" strokeLinecap="round" /><path d="M8 11a18 18 0 0 0 27 22Z" fill="#FFD36E" /><path d="M8 11 35 33" stroke="#D99A1C" strokeWidth="3" strokeLinecap="round" /><path d="M22 22l9-9" stroke="#EEF8FF" strokeWidth="3" /><circle cx="32" cy="12" r="4" fill="#F5A08D" /></svg>;
}
const PairLine = ({ p }: { p: PairItem }) => <p className="mm-pair"><b><Txt t={p.a} side="a" /></b><svg viewBox="0 0 34 12" aria-label="đi với" role="img"><path d="M5 6h24" stroke="currentColor" strokeWidth="2.5" /><circle cx="5" cy="6" r="4.5" fill="#45D0E8" /><circle cx="29" cy="6" r="4.5" fill="#FFD36E" /></svg><span><Txt t={p.b} side="b" /></span></p>;

export function Game({ data, lessonId, skin, onFinish }: GameProps) {
  const [rounds] = useState(() => plan(data.pairs));
  const [first] = useState<State>(() => ({ ...fresh(0, rounds[0]), radar: 0, combo: 0, best: 0, waste: 0, matched: 0 }));
  const ref = useRef(first), g = ref.current;
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const [cur, setCur] = useState(0);
  const [still] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const board = useRef<HTMLDivElement>(null), sky = useRef<HTMLDivElement>(null), go = useRef<HTMLButtonElement>(null);
  const clock = useRef(0), timers = useRef<{ at: number; fn: () => void }[]>([]), sent = useRef(false);
  const total = rounds[0].length + rounds[1].length, n = g.pairs.length;

  // Đồng hồ riêng của trò chơi: tự dừng khi ẩn tab vì chạy theo requestAnimationFrame.
  const later = (ms: number, fn: () => void) => { timers.current.push({ at: clock.current + ms, fn }); };
  const closeOpen = () => { for (const i of g.open) if (g.cards[i].st === 'open') g.cards[i].st = 'down'; g.open = []; g.shake = false; };

  useEffect(() => {
    let raf = 0, last = performance.now(), theta = 0, w = 0, h = 0;
    const el = sky.current!, ro = new ResizeObserver(() => { w = el.clientWidth; h = el.clientHeight; });
    ro.observe(el); w = el.clientWidth; h = el.clientHeight;
    const q = <T extends Element>(s: string) => el.querySelector<T & (HTMLElement | SVGElement)>(s);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(50, Math.max(0, now - last)); last = now; clock.current += dt; if (!still) theta += dt * .00014;
      const due = timers.current.filter((t) => t.at <= clock.current);
      if (due.length) { timers.current = timers.current.filter((t) => t.at > clock.current); due.forEach((t) => t.fn()); }
      const s = ref.current, k = s.pairs.length, tilt = -.2;
      const rx = Math.min(w * .44, h * .82), ry = rx * .34, planet = Math.min(h * .62, rx * 1.05), size = Math.max(24, Math.min(46, rx * .17));
      const at = (ang: number) => { const x = Math.cos(ang) * rx, y = Math.sin(ang) * ry; return { x: w / 2 + x * Math.cos(tilt) - y * Math.sin(tilt), y: h / 2 + x * Math.sin(tilt) + y * Math.cos(tilt), z: Math.sin(ang) }; };
      const line = (a: number, b: number, m = 14) => { let d = ''; for (let i = 0; i <= m; i++) { const p = at(a + (b - a) * i / m); d += (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); } return d; };
      el.style.setProperty('--planet', planet + 'px');
      q('.mm-track-back')?.setAttribute('d', line(Math.PI, Math.PI * 2, 48)); q('.mm-track-front')?.setAttribute('d', line(0, Math.PI, 48));
      for (const sat of s.sats) {
        const raw = still ? 1 : Math.max(0, Math.min(1, (clock.current - sat.t0) / FLY)), e = raw < .5 ? 4 * raw ** 3 : 1 - (-2 * raw + 2) ** 3 / 2;
        const mid = theta + sat.slot * Math.PI * 2 / k, half = Math.PI / (2 * k); const pos: Record<Side, { x: number; y: number }> = { a: { x: 0, y: 0 }, b: { x: 0, y: 0 } };
        for (const side of ['a', 'b'] as const) {
          const t = at(mid + (side === 'a' ? -half : half)), f = sat.from[side], lift = Math.sin(e * Math.PI) * 50;
          const x = f.x + (t.x - f.x) * e, y = f.y + (t.y - f.y) * e - lift, sc = (1.7 + (.94 + t.z * .16 - 1.7) * e) * size / 48; pos[side] = { x, y };
          const d = q<HTMLElement>(`[data-sat="${side}${sat.slot}"]`); if (d) { d.style.transform = `translate(${x - 24}px,${y - 24}px) scale(${sc})`; d.style.zIndex = raw < 1 ? '5' : t.z < 0 ? '1' : '4'; }
        }
        const back = q(`[data-arc="b${sat.slot}"]`), front = q(`[data-arc="f${sat.slot}"]`), link = `M${pos.a.x} ${pos.a.y}L${pos.b.x} ${pos.b.y}`;
        const inFront = raw < 1 || Math.sin(mid) >= 0, d = raw < 1 ? link : line(mid - half, mid + half);
        front?.setAttribute('d', inFront ? d : ''); back?.setAttribute('d', inFront ? '' : d);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [still]);

  const recap = (ms: number) => later(ms, () => { g.phase = 'recap'; draw(); });
  useEffect(() => { if (g.phase === 'recap') go.current?.focus({ preventScroll: true }); }, [g.phase]);

  const fly = (one: number, two: number, slot: number) => {
    const o = sky.current!.getBoundingClientRect();
    const spot = (i: number) => { const r = board.current!.children[i].getBoundingClientRect(); return { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top }; };
    const [a, b] = g.cards[one].side === 'a' ? [one, two] : [two, one];
    g.sats.push({ slot, t0: clock.current, from: { a: spot(a), b: spot(b) } }); g.cards[one].st = g.cards[two].st = 'gone'; sfx('shoot');
  };

  const flip = (i: number) => {
    setCur(i);
    const c = g.cards[i];
    if (g.phase !== 'play' || g.scan) return;
    if (g.open.length === 2) { closeOpen(); draw(); }
    if (c.st !== 'down') return;
    const one = g.open.length ? g.cards[g.open[0]] : undefined;
    if (one && one.side === c.side) { g.msg = { kind: 'info', note: c.side === 'a' ? 'Em chọn tiếp một thẻ ăng-ten viền vàng nhé.' : 'Em chọn tiếp một thẻ vệ tinh viền xanh nhé.' }; sfx('tap'); draw(); return; }
    const knew = c.seen; c.st = 'open'; c.seen = true; g.open.push(i);
    if (!one) { sfx('flip'); draw(); return; }
    const pair = g.pairs[one.pair];
    if (one.pair === c.pair) {
      const j = g.open[0], slot = g.got.length; g.open = []; one.st = c.st = 'hold'; g.got.push(c.pair); g.matched++; g.combo++; g.best = Math.max(g.best, g.combo);
      const prize = g.combo % 3 === 0; if (prize) g.radar = Math.min(2, g.radar + 1);
      g.msg = { kind: 'ok', pair, note: prize ? `Nối liền ${g.combo} cặp, em được 1 lần quét radar!` : g.combo > 1 ? `Nối đúng! Chuỗi ${g.combo} cặp.` : 'Nối đúng!' }; sfx('good');
      later(HOLD, () => { fly(j, i, slot); draw(); });
      if (g.got.length === g.pairs.length) { g.phase = 'done'; later(HOLD + FLY, () => sfx('launch')); recap(HOLD + FLY + 1500); }
    } else {
      const partner = g.cards.find((x) => x.pair === one.pair && x !== one)!, wasted = knew || partner.seen;
      if (wasted) { g.energy--; g.waste++; g.combo = 0; g.shake = true; sfx('bad'); } else sfx('flip');
      g.msg = { kind: wasted ? 'waste' : 'free', pair, note: !wasted ? 'Chưa khớp. Thẻ mới nên không tốn năng lượng.' : partner.seen ? 'Tốn 1 vạch: thẻ khớp em đã mở rồi. Cặp đúng là:' : 'Tốn 1 vạch: thẻ thứ hai em đã mở rồi. Cặp đúng là:' };
      const mark = g.open;
      if (g.energy <= 0) { g.phase = 'done'; g.lost = true; recap(PEEK); } else later(PEEK, () => { if (g.open === mark) { closeOpen(); draw(); } });
    }
    draw();
  };
  const scan = () => {
    if (g.phase !== 'play' || g.scan || !g.radar) return;
    if (g.open.length === 2) closeOpen();
    g.radar--; g.scan = true; g.msg = { kind: 'info', note: 'Radar đang quét. Nhớ thật nhanh vị trí các thẻ!' }; sfx('launch'); draw();
    later(SCAN, () => { g.scan = false; draw(); });
  };
  const next = () => {
    if (g.phase !== 'recap') return;
    if (!g.lost && g.round === 0) { timers.current = []; Object.assign(g, fresh(1, rounds[1])); setCur(0); sfx('tap'); draw(); return; }
    if (sent.current) return; sent.current = true;
    onFinish({ score: 100 * g.matched / total - 2.5 * Math.max(0, g.waste - 3), won: !g.lost, lines: [`Em nối được ${g.matched}/${total} cặp vệ tinh.`, `Lật thừa ${g.waste} lần, chuỗi dài nhất ${g.best} cặp.`] });
  };

  const move = (dx: number, dy: number) => {
    const x0 = cur % COLS, y0 = Math.floor(cur / COLS); let to = -1, min = Infinity;
    g.cards.forEach((c, i) => {
      if (c.st === 'gone' || c.st === 'hold') return;
      const x = i % COLS - x0, y = Math.floor(i / COLS) - y0, along = dx ? x * dx : y * dy, off = Math.abs(dx ? y : x);
      if (along > 0 && along + off * 5 < min) { min = along + off * 5; to = i; }
    });
    if (!board.current?.contains(document.activeElement) && g.cards[cur].st === 'down') to = cur;
    if (to >= 0) { setCur(to); (board.current?.children[to] as HTMLElement | undefined)?.focus(); }
  };
  const keys = useRef<(e: globalThis.KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || g.phase === 'recap') return;
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (d) { e.preventDefault(); move(...d); } else if (e.key.toLowerCase() === 'r' && !e.repeat) scan();
  };
  useEffect(() => { const f = (e: globalThis.KeyboardEvent) => keys.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const noRepeat = (e: KeyboardEvent) => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); };

  const wait = g.open.length === 1 ? g.cards[g.open[0]].side : undefined;
  const mood: RoMood = g.msg.kind === 'ok' ? 'cheer' : g.msg.kind === 'waste' ? 'sad' : g.msg.kind === 'free' ? 'think' : 'hi';
  const full = g.sats.length === n;
  return <div className={'mm' + (g.phase === 'recap' ? ' mm-ended' : '')}>
    <div className="mm-hud">
      <span className="mm-round">Vòng {g.round + 1}/2</span>
      <span className="mm-energy" role="img" aria-label={`Năng lượng còn ${g.energy} trên ${ENERGY[g.round]} vạch`}><Zap size={18} fill="currentColor" />{Array.from({ length: ENERGY[g.round] }, (_, i) => <i key={i} className={i < g.energy ? 'on' : ''} />)}</span>
      <button className="mm-radar" onClick={scan} aria-disabled={!g.radar || g.scan} aria-label={`Quét radar, còn ${g.radar} lần`}><Radar size={22} /><span>Radar</span><b>{g.radar}</b></button>
    </div>
    <div className={'mm-sky' + (full ? ' mm-full' : '')} ref={sky} role="img" aria-label={`Quỹ đạo có ${g.sats.length} trên ${n} cặp vệ tinh`}>
      <svg className="mm-lines mm-behind"><path className="mm-track mm-track-back" />{g.sats.map((s) => <path key={s.slot} className="mm-arc" data-arc={'b' + s.slot} />)}</svg>
      <div className="mm-planet"><Planet id={lessonId} size={200} /></div>
      <svg className="mm-lines mm-before"><path className="mm-track mm-track-front" />{g.sats.map((s) => <path key={s.slot} className="mm-arc" data-arc={'f' + s.slot} />)}</svg>
      {g.sats.map((s) => (['a', 'b'] as const).map((side) => <div key={side + s.slot} className="mm-sat" data-sat={side + s.slot}><SatArt side={side} /></div>))}
      <span className="mm-count" aria-hidden>{g.got.length}/{n} cặp</span>
    </div>
    {g.phase === 'recap' ? <section className="mm-recap">
      <h2>{g.lost ? 'Hết năng lượng rồi' : 'Quỹ đạo đã đầy!'}</h2>
      <p>{g.lost ? 'Em xem lại các cặp của vòng này, ván sau sẽ nhớ dễ hơn.' : g.round ? 'Em đọc lại các cặp vừa nối một lượt nhé.' : 'Em đọc lại một lượt cho nhớ, rồi sang vòng 2.'}</p>
      <ul>{g.pairs.map((p, i) => <li key={p.a} className={g.got.includes(i) ? '' : 'mm-missed'}><PairLine p={p} />{!g.got.includes(i) && <small>Chưa nối</small>}</li>)}</ul>
      <button className="btn" ref={go} onClick={next}>{!g.lost && !g.round ? 'Sang vòng 2' : 'Xem kết quả'}</button>
    </section> : <>
      <div className={'mm-say mm-' + g.msg.kind} role="status"><Ro mood={mood} skin={skin} size={64} /><div><p className="mm-note">{g.msg.note}</p>{g.msg.pair && <PairLine p={g.msg.pair} />}</div></div>
      <div ref={board} className={'mm-board' + (g.shake && !still ? ' mm-shake' : '')} style={{ '--rows': Math.ceil(g.cards.length / COLS) } as CSSProperties}>
        {g.cards.map((c, i) => {
          const up = c.st === 'open' || c.st === 'hold' || (g.scan && c.st === 'down'), kind = c.side === 'a' ? 'vệ tinh' : 'ăng-ten';
          return <button key={`${g.round}-${i}`} type="button" tabIndex={i === cur ? 0 : -1} onClick={() => flip(i)} onFocus={() => setCur(i)} onKeyDown={noRepeat}
            className={`mm-card mm-${c.side} is-${c.st}${up ? ' up' : ''}${wait === c.side && c.st === 'down' ? ' mm-dim' : ''}${g.open.length === 2 && g.open.includes(i) ? ' mm-' + g.msg.kind : ''}`}
            aria-label={c.st === 'gone' ? 'Ô trống, đã bay lên quỹ đạo' : up ? `Thẻ ${kind}: ${c.text}` : `Thẻ ${kind} số ${i + 1}, đang úp`} style={{ '--i': i } as CSSProperties}>
            <span className="mm-in"><span className="mm-back"><i><SatArt side={c.side} /></i></span><span className={'mm-face' + (c.text.length <= 7 ? ' mm-short' : '')}>{up && <Txt t={c.text} side={c.side} />}</span></span>
          </button>;
        })}
        <Beams cards={g.cards} rows={Math.ceil(g.cards.length / COLS)} />
      </div>
    </>}
  </div>;
}
/** Tia nối giữa hai thẻ vừa ghép đúng, vẽ theo phần trăm của bàn thẻ. */
function Beams({ cards, rows }: { cards: Card[]; rows: number }) {
  const by = new Map<number, number[]>(); cards.forEach((c, i) => { if (c.st === 'hold') by.set(c.pair, [...(by.get(c.pair) ?? []), i]); });
  return <svg className="mm-beams" viewBox={`0 0 ${COLS * 100} ${rows * 100}`} preserveAspectRatio="none" aria-hidden>{[...by].map(([pair, [p, q]]) => {
    if (q == null) return null;
    const ax = p % COLS * 100 + 50, ay = Math.floor(p / COLS) * 100 + 50, bx = q % COLS * 100 + 50, by2 = Math.floor(q / COLS) * 100 + 50, dx = bx - ax, dy = by2 - ay, cut = 41 / Math.max(Math.abs(dx), Math.abs(dy));
    return <g key={pair}>{['mm-beam', 'mm-beam mm-pulse'].map((c) => <line key={c} className={c} x1={ax + dx * cut} y1={ay + dy * cut} x2={bx - dx * cut} y2={by2 - dy * cut} />)}<path className="mm-dot" d={`M${ax + dx * cut} ${ay + dy * cut}h.01M${bx - dx * cut} ${by2 - dy * cut}h.01`} /></g>;
  })}</svg>;
}
