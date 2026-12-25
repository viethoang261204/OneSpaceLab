import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent as RPointerEvent } from 'react';
import { Check, GripVertical, Rocket, TriangleAlert } from 'lucide-react';
import { SKINS } from '../../shared/catalog.ts';
import type { PuzzleItem } from '../../shared/types.ts';
import { tokens } from '../lib/highlight.ts';
import { sfx } from '../lib/sound.ts';
import { Planet } from '../ui/Planet.tsx';
import type { GameProps } from './types.ts';
import '../styles/game-assemble.css';

export const how = [
  'Xếp các dòng code vào khung cho đúng thứ tự. Mỗi dòng là một tầng tên lửa. Coi chừng, có mảnh thừa!',
  'Chạm vào mảnh để đưa lên khung, chạm lần nữa để trả về khay, hoặc nắm tay cầm ở đầu mảnh mà kéo. Bàn phím: Tab để chọn, Enter để đặt, mũi tên lên xuống để đổi chỗ.',
  'Đủ tầng thì bấm Phóng. Mỗi tên lửa được thử 3 lần, phóng đúng càng sớm càng nhiều điểm.',
];

const ROUNDS = 4, POINTS = [25, 17, 9, 0], TRIES = 3;
type Slots = (number | null)[];
type Phase = 'build' | 'launch' | 'done' | 'reveal';
type Step = 'idle' | '3' | '2' | '1' | 'fire' | 'lift';
type Result = { pts: number; first: boolean };

function shuffle<T>(a: T[]): T[] { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
const indentOf = (s: string) => s.length - s.trimStart().length;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Đặt mảnh vào ô j. Ô đã có mảnh thì dồn các mảnh về phía ô trống gần nhất (ưu tiên ô vừa rời đi); hết ô trống thì mảnh cũ về khay. */
function put(slots: Slots, piece: number, j: number): Slots {
  const s = [...slots]; const from = s.indexOf(piece); if (from === j) return slots; if (from >= 0) s[from] = null;
  if (s[j] != null) {
    let gap = from; if (gap < 0) for (let d = 1; d < s.length && gap < 0; d++) { if (j + d < s.length && s[j + d] == null) gap = j + d; else if (j - d >= 0 && s[j - d] == null) gap = j - d; }
    if (gap >= 0) for (let k = gap, step = gap > j ? -1 : 1; k !== j; k += step) s[k] = s[k + step];
  }
  s[j] = piece; return s;
}

/** Vì sao dòng ở ô i chưa đúng, nói bằng lời của bài học. */
function reason(p: PuzzleItem, text: string, i: number): string {
  const prev = i ? p.lines[i - 1] : ''; const opens = prev.trimEnd().endsWith(':'); const inPar = prev.trimEnd().endsWith('('); const need = p.lines[i];
  if (p.lines.some((l) => l !== text && l.trim() === text.trim())) return 'Lệnh này đúng chữ, nhưng thụt lề chưa đúng. Em tìm mảnh giống vậy có vạch thụt lề khác.';
  if (inPar) return 'Dòng trên mở ngoặc mà chưa đóng. Dòng tiếp theo phải là phần nằm trong ngoặc.';
  if (opens && indentOf(text) <= indentOf(prev)) return 'Dòng trên kết thúc bằng dấu hai chấm, nên dòng ngay dưới phải thụt vào trong.';
  if (p.distractors.includes(text)) return 'Đây là mảnh thừa. Em so nó với mảnh gần giống: khác nhau ở dấu, ở số hay ở tên?';
  if (!i && indentOf(text)) return 'Dòng đầu tiên của chương trình không được thụt lề.';
  if (!opens && indentOf(text) > indentOf(prev)) return 'Dòng này thụt vào sâu hơn dòng trên, nên nó phải nằm dưới một dòng có dấu hai chấm.';
  if (/^(elif|else|except)\b/.test(text.trim())) return `Phần ${text.trim().match(/^\w+/)![0]} chỉ đứng ngay sau khối lệnh thụt lề của phần phía trên nó.`;
  if (indentOf(text) !== indentOf(need)) return 'Chương trình cần dòng này, nhưng chưa tới lượt. Em nhìn vạch thụt lề xem nó thuộc về khối nào.';
  return 'Chương trình cần dòng này, nhưng chưa tới lượt. Em đọc lại nhiệm vụ: việc gì phải làm trước?';
}

function CodeLine({ text }: { text: string }) {
  const n = Math.round(indentOf(text) / 4);
  return <span className="as-line">{Array.from({ length: n }, (_, i) => <i key={i} className="as-tab" aria-hidden />)}{n > 0 && <span className="sr">thụt lề {n} bậc: </span>}
    <code>{tokens(text.trimStart()).map((t, i) => t.c ? <span key={i} className={t.c}>{t.t}</span> : <Fragment key={i}>{t.t}</Fragment>)}</code></span>;
}

export function Game({ data, lessonId, skin, onFinish }: GameProps) {
  const [puzzles] = useState(() => shuffle(data.puzzles).slice(0, ROUNDS).sort((a, b) => a.lines.length + a.distractors.length - b.lines.length - b.distractors.length));
  const [results, setResults] = useState<Result[]>([]); const [idx, setIdx] = useState(0);
  const total = results.reduce((s, r) => s + r.pts, 0); let streak = 0; for (const r of results) streak = r.first ? streak + 1 : 0;
  const next = () => {
    if (idx + 1 < puzzles.length) { setIdx(idx + 1); return; }
    const score = Math.round(total * 100 / (puzzles.length * POINTS[0])); let best = 0, run = 0; for (const r of results) { run = r.first ? run + 1 : 0; best = Math.max(best, run); }
    onFinish({ score, won: score >= 40, lines: [`Phóng thành công ${results.filter((r) => r.pts > 0).length} trên ${puzzles.length} tên lửa.`, `Đúng ngay lần đầu: ${results.filter((r) => r.first).length} tên lửa.`, ...(best > 1 ? [`Chuỗi phóng chuẩn dài nhất: ${best}.`] : [])] });
  };
  return <Round key={idx} idx={idx} count={puzzles.length} p={puzzles[idx]} results={results} total={total} streak={streak} skin={skin} lessonId={lessonId} onResult={(r) => setResults((l) => l.length > idx ? l : [...l, r])} onNext={next} />;
}

interface RoundProps { idx: number; count: number; p: PuzzleItem; results: Result[]; total: number; streak: number; skin: string; lessonId: number; onResult: (r: Result) => void; onNext: () => void }
interface Drag { piece: number; w: number; h: number; dx: number; dy: number }

function Round({ idx, count, p, results, total, streak, skin, lessonId, onResult, onNext }: RoundProps) {
  const n = p.lines.length;
  const [texts] = useState(() => [...p.lines, ...p.distractors]); // chỉ số < n chính là vị trí đúng
  const [order] = useState(() => { const ids = texts.map((_, i) => i); let o = shuffle(ids); for (let k = 0; k < 9 && o.filter((x) => x < n).every((x, i) => x === i); k++) o = shuffle(ids); return o; });
  const [slots, setSlots] = useState<Slots>(() => Array(n).fill(null)); const [aim, setAim] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>('build'); const [step, setStep] = useState<Step>('idle');
  const [wrongs, setWrongs] = useState(0); const [okN, setOkN] = useState(0); const [fail, setFail] = useState<{ i: number; piece: number; why: string } | null>(null); const [mine, setMine] = useState<Slots | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null); const [over, setOver] = useState<number | 'tray' | null>(null);
  const root = useRef<HTMLDivElement>(null); const ghost = useRef<HTMLDivElement>(null); const title = useRef<HTMLHeadingElement>(null);
  const live = useRef({ slots, phase }); live.current = { slots, phase };
  const wantFocus = useRef(''); const dragged = useRef(false); const stopDrag = useRef<() => void>(undefined); const at = useRef({ x: 0, y: 0 }); const report = useRef(onResult); report.current = onResult;

  const empty = slots.filter((s) => s == null).length; const building = phase === 'build';
  const bad = fail && phase !== 'launch' && slots[fail.i] === fail.piece ? fail.i : -1;
  const tray = order.filter((x) => !slots.includes(x));

  useEffect(() => { if (idx) title.current?.focus({ preventScroll: true }); return () => stopDrag.current?.(); }, [idx]);
  useLayoutEffect(() => { if (wantFocus.current) { root.current?.querySelector<HTMLElement>(wantFocus.current)?.focus(); wantFocus.current = ''; } });

  // Đồng hồ phóng: cộng dồn theo khung hình nên tự dừng khi ẩn tab.
  useEffect(() => {
    if (phase !== 'launch') return;
    const quick = calm(); const marks: [number, Step][] = [[0, '3'], [800, '2'], [1600, '1'], [2400, 'fire'], [quick ? 2500 : 3300, 'lift']]; const end = quick ? 3200 : 6500;
    let raf = 0, last = performance.now(), t = 0, k = 0;
    const tick = (now: number) => {
      t += Math.min(100, Math.max(0, now - last)); last = now;
      while (k < marks.length && t >= marks[k][0]) { const s = marks[k++][1]; setStep(s); sfx(s === 'fire' ? 'boom' : s === 'lift' ? 'launch' : 'tap'); }
      if (t >= end) { setPhase('done'); sfx('good'); report.current({ pts: POINTS[wrongs], first: wrongs === 0 }); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [phase, wrongs]);

  const place = (piece: number, j: number) => { const s = live.current.slots; const r = put(s, piece, j); if (r !== s) { setSlots(r); sfx('flip'); } setAim(null); };
  const remove = (piece: number) => { setSlots((s) => s.map((x) => x === piece ? null : x)); sfx('tap'); };
  const tapTray = (piece: number, key: boolean) => {
    const j = aim ?? slots.indexOf(null); if (j < 0) return;
    if (key) { const rest = tray.filter((x) => x !== piece); wantFocus.current = empty === 1 ? '.as-go' : `[data-p="${rest[Math.min(tray.indexOf(piece), rest.length - 1)]}"]`; }
    place(piece, j);
  };
  const tapSlot = (piece: number, i: number, key: boolean) => { if (key) wantFocus.current = `[data-slot="${i}"] button`; remove(piece); };
  const slotKey = (e: KeyboardEvent, piece: number, i: number) => {
    const j = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -9; if (j === -9 || !building) return; e.preventDefault();
    if (j >= 0 && j < n) { wantFocus.current = `[data-p="${piece}"]`; place(piece, j); }
  };

  const down = (e: RPointerEvent<HTMLElement>, piece: number) => {
    if (!building || e.button !== 0 || !e.isPrimary) return;
    stopDrag.current?.(); dragged.current = false;
    const box = e.currentTarget.getBoundingClientRect(), id = e.pointerId, x0 = e.clientX, y0 = e.clientY;
    const free = e.pointerType !== 'touch' || !!(e.target as Element).closest('.as-grip'); // chạm vào thân mảnh: vuốt dọc vẫn là cuộn trang
    let on = false, raf = 0, spot: number | 'tray' | null = null;
    const paint = () => { if (ghost.current) ghost.current.style.transform = `translate(${at.current.x - (x0 - box.left)}px, ${at.current.y - (y0 - box.top)}px)`; };
    const find = () => {
      const { x, y } = at.current; const el = root.current!; const inside = (s: string, m: number) => { const b = el.querySelector(s)?.getBoundingClientRect(); return !!b && x > b.left - m && x < b.right + m && y > b.top - m && y < b.bottom + m; };
      let to: number | 'tray' | null = null;
      if (inside('.as-slots', 14)) { let d = 1e9; el.querySelectorAll<HTMLElement>('[data-slot]').forEach((s) => { const b = s.getBoundingClientRect(); const v = Math.abs(y - (b.top + b.bottom) / 2); if (v < d) { d = v; to = Number(s.dataset.slot); } }); }
      else if (inside('.as-tray', 0)) to = 'tray';
      if (to !== spot) { spot = to; setOver(to); }
    };
    const loop = () => { // kéo sát mép thì khung tự cuộn
      const { y } = at.current; const v = y < 130 ? (y - 130) / 7 : y > innerHeight - 120 ? (y - innerHeight + 120) / 7 : 0;
      if (v) { root.current?.scrollBy(0, v); root.current?.querySelector('.as-work')?.scrollBy(0, v); find(); }
      raf = requestAnimationFrame(loop);
    };
    const move = (m: PointerEvent) => {
      if (m.pointerId !== id) return; const dx = m.clientX - x0, dy = m.clientY - y0; at.current = { x: m.clientX, y: m.clientY };
      if (!on) { if (free ? Math.hypot(dx, dy) < 6 : Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return; on = true; dragged.current = true; setDrag({ piece, w: box.width, h: box.height, dx: box.left + dx, dy: box.top + dy }); raf = requestAnimationFrame(loop); }
      paint(); find();
    };
    const stop = () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); removeEventListener('keydown', esc); stopDrag.current = undefined; setDrag(null); setOver(null); };
    const up = (m: PointerEvent) => { if (m.pointerId !== id) return; const to = on ? spot : null; stop(); if (live.current.phase !== 'build') return; if (typeof to === 'number') place(piece, to); else if (to === 'tray' && live.current.slots.includes(piece)) remove(piece); };
    const cancel = (m: PointerEvent) => { if (m.pointerId === id) stop(); };
    const esc = (k: globalThis.KeyboardEvent) => { if (k.key === 'Escape') stop(); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel); addEventListener('keydown', esc); stopDrag.current = stop;
  };
  /** Bỏ qua cú click trình duyệt sinh ra sau khi kéo; click từ bàn phím có detail = 0. */
  const click = (e: { detail: number }, fn: (key: boolean) => void) => { if (!building || (dragged.current && e.detail)) return; fn(e.detail === 0); };

  const go = () => {
    if (phase === 'done' || phase === 'reveal') { onNext(); return; }
    if (!building || empty || bad >= 0) return;
    const i = slots.findIndex((x, k) => x !== k); setAim(null);
    if (i < 0) { setFail(null); setOkN(n); setPhase('launch'); return; }
    const w = wrongs + 1; setWrongs(w); setOkN(i); setFail({ i, piece: slots[i]!, why: reason(p, texts[slots[i]!], i) }); sfx('bad');
    if (w >= TRIES) { setMine(slots); setSlots(p.lines.map((_, k) => k)); setPhase('reveal'); onResult({ pts: 0, first: false }); }
    else if (matchMedia('(max-width: 759px)').matches) requestAnimationFrame(() => root.current?.querySelector(`[data-slot="${i}"]`)?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }));
  };

  const last = idx + 1 === count; const off = (building && (empty > 0 || bad >= 0)) || phase === 'launch';
  const label = phase === 'done' || phase === 'reveal' ? (last ? 'Xem kết quả' : 'Tên lửa tiếp theo') : phase === 'launch' ? 'Đang phóng' : empty ? `Còn ${empty} ô trống` : bad >= 0 ? `Sửa dòng ${bad + 1} rồi phóng` : 'Phóng';
  const note = phase === 'done' ? (wrongs ? `Cất cánh! +${POINTS[wrongs]} điểm.` : streak > 1 ? `Phóng chuẩn ${streak} lần liên tiếp! +${POINTS[0]} điểm.` : `Đúng ngay lần đầu! +${POINTS[0]} điểm.`)
    : phase === 'reveal' ? 'Đây là lời giải. Em đọc từ trên xuống rồi đi tiếp nhé.' : phase === 'launch' ? 'Tất cả các dòng đều đúng!' : `Còn ${TRIES - wrongs} lần thử, phóng đúng được ${POINTS[wrongs]} điểm.`;
  const why = fail && <p className="as-why"><TriangleAlert size={20} aria-hidden /><span>{phase === 'reveal' && mine ? <>Lần cuối em đặt <code>{texts[mine[fail.i]!].trim()}</code> ở dòng {fail.i + 1}. </> : <b>Dòng {fail.i + 1}: </b>}{fail.why}</span></p>;

  const piece = (id: number, i?: number) => <button type="button" data-p={id} className={'as-piece' + (drag?.piece === id ? ' lifted' : '')} aria-disabled={!building || undefined}
    onPointerDown={(e) => down(e, id)} onKeyDown={i == null ? undefined : (e) => slotKey(e, id, i)} onClick={(e) => click(e, (key) => i == null ? tapTray(id, key) : tapSlot(id, i, key))}>
    <span className="as-grip" aria-hidden><GripVertical size={20} /></span><CodeLine text={texts[id]} /></button>;

  return <div className={`as-root as-${phase}`} ref={root}>
    <div className="as-work">
      <header className="as-brief">
        <div className="as-hud"><ol className="as-dots" aria-label={`Tên lửa ${idx + 1} trên ${count}`}>{Array.from({ length: count }, (_, i) => { const r = results[i]; return <li key={i} className={r ? (r.first ? 'full' : r.pts ? 'part' : 'miss') : i === idx ? 'now' : ''}>{r?.pts ? <Check size={16} strokeWidth={3} /> : i + 1}</li>; })}</ol><p><b>{total}</b> điểm</p></div>
        <h2 ref={title} tabIndex={-1}>{p.title}</h2><p className="as-goal">{p.goal}</p>
      </header>
      <div className="as-boards">
        <section className="as-tray" aria-label="Khay mảnh code">
          <h3>{building ? 'Khay mảnh code' : tray.length ? 'Mảnh thừa, không dùng tới' : 'Khay trống'}</h3>
          <ul>{tray.map((id) => <li key={id}>{piece(id)}</li>)}</ul>{building && !tray.length && <p className="as-none">Khay đã hết mảnh.</p>}
        </section>
        <section className="as-frame" aria-label="Khung chương trình">
          <h3>{phase === 'reveal' ? 'Lời giải' : 'Chương trình của em'}</h3>
          <ol className="as-slots">{slots.map((id, i) => {
            const ok = phase === 'launch' || phase === 'done' || (phase === 'reveal' ? mine?.[i] === i : i < okN && id === i);
            return <Fragment key={i}><li data-slot={i} className={'as-slot' + (ok ? ' ok' : '') + (bad === i && building ? ' bad' : '') + (phase === 'reveal' && !ok ? ' fix' : '') + (over === i ? ' over' : '') + (aim === i ? ' aim' : '')}>
              <span className="as-no">{ok ? <Check size={18} strokeWidth={3} aria-label={`Dòng ${i + 1} đúng`} /> : i + 1}</span>
              {id == null ? <button type="button" className="as-hole" aria-pressed={aim === i} onClick={() => building && setAim(aim === i ? null : i)}>{aim === i ? 'Chọn một mảnh cho ô này' : <span className="sr">Ô trống dòng {i + 1}</span>}</button> : piece(id, i)}
            </li>{fail?.i === i && phase !== 'launch' && phase !== 'done' && <li className="as-why-row">{why}</li>}</Fragment>;
          })}</ol>
        </section>
      </div>
      <footer className="as-foot"><p role="status">{note}{fail && building && <span className="sr"> Dòng {fail.i + 1} chưa đúng. {fail.why}</span>}</p>
        <button type="button" className={'btn as-go' + (building ? '' : ' sun')} aria-disabled={off || undefined} onClick={go}>{building && !off && <Rocket size={20} aria-hidden />}{label}</button></footer>
    </div>
    <Scene n={n} slots={slots} okN={okN} bad={bad} cough={building ? wrongs : 0} phase={phase} step={step} skin={skin} lessonId={lessonId} />
    {drag && <div className="as-ghost as-piece" ref={ghost} aria-hidden style={{ width: drag.w, minHeight: drag.h, transform: `translate(${drag.dx}px, ${drag.dy}px)` }}><span className="as-grip"><GripVertical size={20} /></span><CodeLine text={texts[drag.piece]} /></div>}
  </div>;
}

/* ---------- Giàn phóng ---------- */
const CX = 270, R = 50, FLOOR = 588, NOSE = 112;
const STARS = Array.from({ length: 46 }, (_, i) => ({ x: -520 + (i * 397) % 1500, y: -420 + (i * 263) % 1040, s: 3 + (i * 7) % 6 }));
const PUFFS = [[-150, 34], [-104, 46], [-58, 40], [-14, 50], [34, 44], [82, 48], [130, 38], [172, 28], [-190, 24]];

function useNarrow() {
  const [v, set] = useState(() => matchMedia('(max-width: 759px)').matches);
  useEffect(() => { const m = matchMedia('(max-width: 759px)'); const f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return v;
}

function Scene({ n, slots, okN, bad, cough, phase, step, skin, lessonId }: { n: number; slots: Slots; okN: number; bad: number; cough: number; phase: Phase; step: Step; skin: string; lessonId: number }) {
  const c = SKINS[skin] ?? SKINS.coral; const narrow = useNarrow(); const h = Math.min(92, (440 - NOSE) / (n - 1)); const flying = step === 'fire' || step === 'lift'; const gone = phase === 'done';
  const top = (i: number) => i === n - 1 ? FLOOR - h * (n - 1) - NOSE : FLOOR - h * (i + 1);
  const nose = (y: number) => `M${CX} ${y}c27 20 ${R} 58 ${R} ${NOSE}h${-2 * R}c0-54 23-92 ${R}-${NOSE}Z`;
  const box = narrow && phase !== 'launch' ? '66 32 390 630' : '0 0 480 720';
  return <div className={`as-scene step-${step} ${gone ? 'gone' : ''}`} role="img" aria-label={gone ? 'Tên lửa đã cất cánh' : `Giàn phóng: đã lắp ${slots.filter((s) => s != null).length} trên ${n} tầng`}>
    {phase === 'launch' && step === 'lift' && <div className="as-planet"><Planet id={lessonId} size={150} /></div>}
    <svg viewBox={box} preserveAspectRatio="xMidYMax meet" aria-hidden>
      <defs><clipPath id="as-under"><rect x="-600" y="104" width="1700" height="1600" /></clipPath></defs>
      <g className="as-stars">{STARS.map((s, i) => <path key={i} d={`M${s.x} ${s.y - s.s}l${s.s * .3} ${s.s * .7} ${s.s * .7} ${s.s * .3} ${-s.s * .7} ${s.s * .3} ${-s.s * .3} ${s.s * .7} ${-s.s * .3} ${-s.s * .7} ${-s.s * .7} ${-s.s * .3} ${s.s * .7} ${-s.s * .3}Z`} />)}</g>
      {step === 'lift' && <g className="as-streaks">{STARS.map((s, i) => <path key={i} d={`M${s.x} ${s.y - 700}v${60 + s.s * 12}`} />)}</g>}
      <g className="as-world">
        <circle cx={CX} cy="372" r="250" fill="var(--deep)" /><circle cx={CX} cy="372" r="250" fill="none" stroke="var(--hull)" strokeWidth="10" />
        <path d="M-900 640h2400v2600h-2400Z" fill="var(--hull)" /><path d="M-900 640h2400" stroke="var(--hull-line)" strokeWidth="6" />
        <path d="M176 640l22-34h144l22 34Z" fill="var(--ring)" /><path d="M176 640l22-34h40l-14 34Z" fill="#1f9db6" />
        {/* tháp */}
        <path d={`M92 640V84M148 640V84${Array.from({ length: 9 }, (_, i) => `M92 ${640 - i * 62}l56-62M148 ${640 - i * 62}l-56-62M92 ${578 - i * 62}h56`).join('')}`} fill="none" stroke="#3d5fa8" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M64 84h392M120 40L64 84M120 40l322 44M120 84V40" fill="none" stroke="var(--sun)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /><rect x="58" y="84" width="38" height="34" rx="6" fill="var(--sun-deep)" />
        {slots.map((s, i) => <rect key={i} className={'as-arm' + (s != null && !flying ? ' on' : '')} x="148" y={(i === n - 1 ? FLOOR - h * i - 24 : FLOOR - h * (i + .5)) - 5} width={CX - R - 148} height="10" rx="3" fill="var(--ring)" />)}
      </g>
      {!gone && <g className="as-ship"><g className="as-rumble">
        {flying && <g className="as-flame"><path d={`M${CX - 30} ${FLOOR + 12}q4 70 30 150 26-80 30-150Z`} fill="var(--coral)" /><path d={`M${CX - 17} ${FLOOR + 12}q3 40 17 92 14-52 17-92Z`} fill="var(--sun)" /></g>}
        {slots.map((s, i) => {
          const y = top(i), tip = i === n - 1; const H = tip ? NOSE : h; const cy = y + (tip ? 66 : H / 2); const r = tip ? 26 : Math.min(19, H / 2 - 5); const paint = tip || i % 2 === 0 ? c.body : '#eaf7fa', shade = tip || i % 2 === 0 ? c.fin : '#a9c9d6';
          if (s == null) return <g key={i} className="as-blank"><path d={tip ? nose(y) : `M${CX - R} ${y}h${2 * R}v${H}h${-2 * R}Z`} /><text x={CX} y={cy + 8}>{i + 1}</text></g>;
          return <g key={i} className={'as-stage' + (bad === i ? ' bad' : '')} style={{ '--dn': `${636 - y - H}px`, '--up': `${Math.min(0, 128 - y)}px` } as CSSProperties}><g className="as-hx">
            <rect className="as-trolley" x={CX - 16} y="82" width="32" height="18" rx="5" fill="var(--sun-deep)" />
            <g clipPath="url(#as-under)"><g className="as-hy"><path className="as-cable" d={`M${CX} ${y}v-900`} /><g className="as-jolt">
              {i === 0 && <><path d={`M${CX - R + 2} ${y + H * .25}c-34 14-46 44-42 ${H * .75 + 14}l42-20ZM${CX + R - 2} ${y + H * .25}c34 14 46 44 42 ${H * .75 + 14}l-42-20Z`} fill={c.fin} /><path d={`M${CX - 24} ${FLOOR - 2}h48l8 18h-64Z`} fill="#7e93c4" /></>}
              {tip ? <><path d={nose(y)} fill={paint} /><path d={`M${CX} ${y}c27 20 ${R} 58 ${R} ${NOSE}h-26c6-46-6-88-24-${NOSE}Z`} fill={shade} opacity=".45" /></> : <><rect x={CX - R} y={y} width={2 * R} height={H} fill={paint} /><rect x={CX + R - 26} y={y} width="26" height={H} fill={shade} opacity=".5" /><path d={`M${CX - R} ${y + 2}h${2 * R}`} stroke={shade} strokeWidth="4" /></>}
              <circle cx={CX} cy={cy} r={r + 5} fill={bad === i ? '#c23350' : i < okN && s === i ? '#1f8f66' : tip ? '#fff' : 'var(--ring)'} />
              <circle cx={CX} cy={cy} r={r} fill="var(--deep)" />
              {tip ? <><circle cx={CX - 7} cy={cy + (bad >= 0 ? 8 : -8)} r="8" fill="#fff" /><circle cx={CX + 8} cy={cy + (bad >= 0 ? -5 : 8)} r="3.5" fill="#fff" opacity=".8" /></> : <text className="as-num" x={CX} y={cy + r * .36} fontSize={r * 1.05}>{i + 1}</text>}
            </g></g></g></g></g>;
        })}
      </g></g>}
      {flying && <g className="as-world"><g className="as-billow">{PUFFS.map(([x, r], i) => <circle key={i} cx={CX + x} cy={640 - r * .3} r={r} fill={i % 3 === 1 ? '#bfebf5' : '#eaf7fa'} style={{ animationDelay: `${i * 45}ms` }} />)}</g></g>}
      {cough > 0 && <g key={cough} className="as-cough">{[-46, 40, -8, -70, 66, 14].map((x, i) => <circle key={i} cx={CX + x * .4} cy={FLOOR + 26} r={17 + (i % 3) * 7} fill={i % 2 ? '#8fa0c4' : '#6c7fae'} style={{ '--x': `${x * 1.5}px`, '--y': `${-30 - (i % 3) * 34}px`, animationDelay: `${i * 170}ms` } as CSSProperties} />)}</g>}
      {(step === '3' || step === '2' || step === '1') && phase === 'launch' && <g key={step} className="as-count"><circle cx="396" cy="236" r="62" fill="var(--abyss)" stroke="var(--hull-line)" strokeWidth="12" /><circle className="as-sweep" cx="396" cy="236" r="62" pathLength="100" fill="none" stroke="var(--ring)" strokeWidth="12" transform="rotate(-90 396 236)" /><text x="396" y="264">{step}</text></g>}
    </svg>
  </div>;
}
