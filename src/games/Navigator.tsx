import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as RPointer } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Check, CornerUpLeft, CornerUpRight, FileCode2, GitBranch, GripVertical, IndentDecrease, IndentIncrease, Lightbulb, LogOut, Minus, MoveUp, Play, Plus, Repeat, RotateCcw, Split, Square, Trash2, TriangleAlert, Undo2 } from 'lucide-react';
import type { GameProps } from './types.ts';
import { tokens } from '../lib/highlight.ts';
import { sfx } from '../lib/sound.ts';
import { Board } from './navigator/Board.tsx';
import type { Fx } from './navigator/Board.tsx';
import { build, checkSyntax, flipMap, fly, isHead, parseSky, text } from './navigator/engine.ts';
import type { Flight, Op, Row, Sky } from './navigator/engine.ts';
import { levelsFor } from './navigator/levels.ts';
import type { Level } from './navigator/levels.ts';
import { canShift, clampDepth, depthRange, groupEnd, insertAt, moveTo, removeAt, shift } from './navigator/program.ts';
import '../styles/game-navigator.css';

export const how = [
  'Bấm khối lệnh để viết chương trình, rồi bấm Chạy để tàu Rô bay theo từng dòng. Gom đủ sao, tránh thiên thạch và dừng đúng ở hành tinh.',
  'Kéo tay nắm hoặc dùng các nút để đổi chỗ, thụt lề, xoá khối. Bay hỏng thì xem dòng bị tô đỏ, sửa rồi chạy lại.',
  'Bàn phím: số để thêm khối, mũi tên lên xuống để chọn, trái phải để thụt lề, Delete để xoá, Enter để chạy.',
];
const ICON: Record<Op, typeof Repeat> = { T: MoveUp, L: CornerUpLeft, R: CornerUpRight, for: Repeat, while: RotateCcw, if: GitBranch, else: Split };
const SHORT: Partial<Record<Op, string>> = { for: 'for', while: 'while', if: 'if', else: 'else' };
const TELL: Record<Op, string> = { T: 'Tiến 1 ô', L: 'Rẽ trái tại chỗ', R: 'Rẽ phải tại chỗ', for: 'Lặp một số lượt', while: 'Lặp khi chưa tới đích', if: 'Nếu có đá phía trước', else: 'Nếu không' };
const STEP = 26; // độ rộng một mức thụt lề (px)
let nextId = 1000;
type Phase = 'edit' | 'run' | 'fail' | 'won';
interface Caret { at: number; d: number }
interface Drag { i: number; to: number; d: number; dx: number; dy: number }
/** Điểm một màn: hỏng 1 lần vẫn trọn điểm vì chạy thử là một phần của lập trình. */
const levelScore = (fails: number) => Math.max(60, 100 - Math.max(0, fails - 1) * 10);

function why(f: Flight, rows: Row[], sky: Sky): string {
  const n = f.line + 1, r = rows[f.line];
  switch (f.end) {
    case 'rock': return `Dòng ${n} cho tàu tiến vào thiên thạch. Xem lại: tàu cần rẽ trước đó, hay bay ít ô hơn?`;
    case 'edge': return `Dòng ${n} đưa tàu ra khỏi bản đồ. Xem lại: tàu cần rẽ trước đó, hay bay ít ô hơn?`;
    case 'short': return `Hết dòng ${n} là hết lệnh mà tàu chưa tới hành tinh. Thêm lệnh${rows.some((x) => x.op === 'for') ? ' hoặc tăng số lượt lặp' : ''} nhé.`;
    case 'passed': return 'Tàu đã tới hành tinh nhưng còn lệnh nên bay tiếp mất. Bớt lệnh thừa để dừng đúng chỗ.';
    case 'stars': { const k = f.frames.at(-1)?.got ?? 0, left = sky.stars.filter((_, i) => !(k & 1 << i)).length; return `Tới hành tinh rồi, nhưng còn ${left} ngôi sao chưa gom. Tìm đường đi qua ngôi sao nhé.`; }
    case 'loop': return `${text(r)} ở dòng ${n} sẽ lặp mãi: tàu cứ quay về đúng chỗ cũ nên không bao giờ tới đích. Sửa phần thụt vào của nó.`;
    default: return `Chương trình chạy quá nhiều bước ở dòng ${n}. Giảm bớt số lượt lặp nhé.`;
  }
}

export function Game({ lessonId, skin, onFinish }: GameProps) {
  // Lật bản đồ ngẫu nhiên để chơi lại không chép y nguyên lời giải cũ.
  const [set] = useState(() => levelsFor(lessonId).map((l) => { const x = Math.random() < .5, y = Math.random() < .5; return { l, swap: x !== y, skies: l.maps.map((m) => parseSky(flipMap(m, x, y))) }; }));
  const [no, setNo] = useState(0); const [marks, setMarks] = useState<{ fails: number; done: boolean; skipped: boolean }[]>(() => set.map(() => ({ fails: 0, done: false, skipped: false })));
  const { l, swap, skies } = set[no]; const mark = marks[no];
  const first = (lv: Level, sw: boolean): Row[] => lv.start ? build(lv.start, sw).map((r) => ({ ...r, id: nextId++ })) : [];
  const [rows, setRows] = useState<Row[]>(() => first(l, swap)); const [sel, setSel] = useState<number | null>(null); const [caret, setCaret] = useState<Caret>({ at: rows.length, d: 0 });
  const [past, setPast] = useState<Row[][]>([]); const [phase, setPhase] = useState<Phase>('edit'); const [fault, setFault] = useState<{ line: number; text: string } | null>(null);
  const [flights, setFlights] = useState<Flight[]>([]); const [m, setM] = useState(0); const [k, setK] = useState(-1); const [fast, setFast] = useState(false); const [hidden, setHidden] = useState(false); const [drag, setDrag] = useState<Drag | null>(null);
  const over = useRef(false), listEl = useRef<HTMLDivElement>(null), codeEl = useRef<HTMLDivElement>(null), scroller = useRef<HTMLDivElement>(null), grab = useRef({ x: 0, y: 0, d: 0 });

  const sky = skies[m], flight = flights[m], frame = phase === 'edit' ? undefined : flight?.frames[k], locked = phase === 'run' || phase === 'won', full = rows.length >= l.max;
  const selAt = rows.findIndex((r) => r.id === sel);
  const ms = (fast ? .45 : 1) * (frame?.kind === 'cond' ? 520 : 460);
  const fx: Fx = phase === 'fail' && (flight?.end === 'rock' || flight?.end === 'edge') ? 'crash' : phase === 'won' ? 'win' : '';
  const trail = useMemo(() => phase === 'edit' || !flight ? [sky.at] : [sky.at, ...flight.frames.slice(0, k + 1).filter((f) => f.op === 'T').map((f) => f.at)], [phase, flight, k, sky]);
  const line = phase === 'run' ? frame?.line : phase === 'fail' ? flight?.line : fault?.line;
  const code = rows.map((r) => '    '.repeat(r.d) + text(r));

  /* ---------- Soạn chương trình ---------- */
  const put = (next: Row[], pick: number | null, at?: Caret) => {
    if (next === rows) return; setPast((p) => [...p.slice(-30), rows]); setRows(next); setFault(null); setPhase('edit'); setK(-1);
    const i = next.findIndex((r) => r.id === pick); setSel(i < 0 ? null : pick);
    setCaret(at ?? (i < 0 ? { at: next.length, d: next.at(-1)?.d ?? 0 } : { at: i + 1, d: next[i].d + (isHead(next[i].op) ? 1 : 0) })); sfx('tap');
  };
  const pick = (i: number) => { const r = rows[i]; if (!r) return; setSel(r.id); setCaret({ at: i + 1, d: r.d + (isHead(r.op) ? 1 : 0) }); };
  const add = (op: Op) => {
    if (locked || full) return; const at = Math.min(caret.at, rows.length); let d = caret.d;
    // else luôn thẳng hàng với if gần nhất phía trên nên tự lùi ra đúng mức.
    if (op === 'else') for (let i = at - 1, lim = 99; i >= 0; i--) if (rows[i].d < lim) { lim = rows[i].d; if (rows[i].op === 'if' && at > i + 1) { d = rows[i].d; break; } }
    const id = nextId++; put(insertAt(rows, at, { id, op, d, n: 2 }), id);
  };
  const remove = () => { if (locked || selAt < 0) return; const i = selAt, next = removeAt(rows, i), near = next[i - 1] ?? next[0]; put(next, near?.id ?? null, i ? undefined : { at: 0, d: 0 }); };
  const nudge = (up: boolean) => { if (locked || selAt < 0) return; const e = groupEnd(rows, selAt), to = up ? selAt - 1 : e + 1; if (to < 0 || to > rows.length) return; put(moveTo(rows, selAt, to, rows[selAt].d), sel); };
  const tab = (by: 1 | -1) => { if (locked || selAt < 0 || !canShift(rows, selAt, by)) return; put(shift(rows, selAt, by), sel); };
  const times = (i: number, by: number) => { const n = Math.max(2, Math.min(9, rows[i].n + by)); if (!locked && n !== rows[i].n) put(rows.map((r, j) => j === i ? { ...r, n } : r), rows[i].id); };
  const undo = () => { const p = past.at(-1); if (locked || !p) return; setPast(past.slice(0, -1)); setRows(p); setSel(null); setCaret({ at: p.length, d: 0 }); setFault(null); setPhase('edit'); setK(-1); sfx('tap'); };
  const reset = () => { if (!locked) put(first(l, swap), null); };

  /* ---------- Kéo thả: dọc để đổi chỗ, ngang để thụt lề ---------- */
  const dragStart = (e: RPointer, i: number) => { if (locked) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); pick(i); grab.current = { x: e.clientX, y: e.clientY, d: rows[i].d }; setDrag({ i, to: i, d: rows[i].d, dx: 0, dy: 0 }); };
  const dragMove = (e: RPointer) => {
    if (!drag) return; const end = groupEnd(rows, drag.i), box = scroller.current!, b = box.getBoundingClientRect();
    if (e.clientY < b.top + 36) { box.scrollTop -= 9; } else if (e.clientY > b.bottom - 36) { box.scrollTop += 9; }
    let to = 0; listEl.current!.querySelectorAll<HTMLElement>('[data-row]').forEach((el) => { const j = Number(el.dataset.row), r = el.getBoundingClientRect(); if (j >= drag.i && j < end) return; if (e.clientY > r.top + r.height / 2) to = j + 1; });
    if (to >= drag.i && to <= end) to = drag.i; const rest = [...rows.slice(0, drag.i), ...rows.slice(end)];
    const d = clampDepth(rest, to > drag.i ? to - (end - drag.i) : to, grab.current.d + Math.round((e.clientX - grab.current.x) / STEP)); setDrag({ ...drag, to, d, dx: e.clientX - grab.current.x, dy: e.clientY - grab.current.y });
  };
  const dragEnd = (drop: boolean) => { if (!drag) return; const { i, to, d } = drag; setDrag(null); if (drop && (to !== i || d !== rows[i].d)) put(moveTo(rows, i, to, d), rows[i].id); };

  /* ---------- Chạy ---------- */
  const start = (prog = rows) => {
    if (!prog.length) { setFault({ line: -1, text: 'Chưa có lệnh nào. Bấm một khối lệnh để bắt đầu nhé.' }); return; }
    const bad = checkSyntax(prog); if (bad) { setPhase('edit'); setFault(bad); sfx('bad'); return; }
    setFault(null); setDrag(null); setFlights(skies.map((s) => fly(prog, s))); setM(0); setK(-1); setPhase('run'); sfx('launch');
  };
  const stop = () => { setPhase('edit'); setK(-1); setM(0); };
  const reveal = () => { const s = build(l.solution, swap).map((r) => ({ ...r, id: nextId++ })); setMarks((a) => a.map((x, i) => i === no ? { ...x, skipped: true } : x)); setPast([]); setRows(s); setSel(null); start(s); };
  const next = () => {
    if (no + 1 < set.length) { const n = set[no + 1], r = first(n.l, n.swap); setNo(no + 1); setRows(r); setSel(null); setCaret({ at: r.length, d: r.at(-1)?.d ?? 0 }); setPast([]); setFlights([]); setM(0); setK(-1); setPhase('edit'); setFault(null); sfx('flip'); return; }
    if (over.current) return; over.current = true;
    const good = marks.filter((x) => x.done), fails = marks.reduce((s, x) => s + x.fails, 0), clean = good.filter((x) => !x.fails).length;
    onFinish({ score: good.reduce((s, x) => s + levelScore(x.fails), 0) / set.length, won: good.length >= 4, lines: [`Tự lái xong ${good.length} trên ${set.length} màn.`, fails ? `Chạy hỏng ${fails} lần rồi sửa được, đúng kiểu lập trình viên.` : 'Không chạy hỏng lần nào!', clean ? `${clean} màn bay đúng ngay lần chạy đầu.` : 'Lần sau thử lần theo từng dòng trước khi bấm Chạy nhé.'] });
  };
  useEffect(() => { const f = () => setHidden(document.hidden); f(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  useEffect(() => {
    if (phase !== 'run' || hidden || !flight) return;
    const t = setTimeout(() => {
      const f = flight.frames[k + 1];
      if (f) { const got = f.got !== (flight.frames[k]?.got ?? 0), crash = k + 2 === flight.frames.length && (flight.end === 'rock' || flight.end === 'edge'); setK(k + 1); if (got) sfx('good'); else if (f.kind === 'act' && !crash) sfx('tap'); return; }
      if (flight.end !== 'ok') { setPhase('fail'); if (!mark.skipped) setMarks((a) => a.map((x, i) => i === no ? { ...x, fails: x.fails + 1 } : x)); setSel(rows[flight.line]?.id ?? null); pick(flight.line); sfx(flight.end === 'rock' || flight.end === 'edge' ? 'boom' : 'bad'); }
      else if (m + 1 < skies.length) { setM(m + 1); setK(-1); sfx('flip'); }
      else { setPhase('won'); if (!mark.skipped) setMarks((a) => a.map((x, i) => i === no ? { ...x, done: true } : x)); sfx('win'); }
    }, k < 0 ? 550 : flight.frames[k + 1] || flight.end !== 'ok' ? ms : 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [phase, hidden, flight, k, m, fast]);

  // Luôn giữ dòng đang chạy, dòng lỗi và chỗ chèn trong tầm nhìn (chỉ cuộn khung code, không cuộn trang).
  useEffect(() => {
    const box = scroller.current!, el = phase === 'run' ? codeEl.current?.querySelector('.on') : listEl.current?.querySelector('.bad') ?? listEl.current?.querySelector('.nv-slot') ?? listEl.current?.querySelector('.sel'); if (!el || drag) return;
    const b = box.getBoundingClientRect(), r = el.getBoundingClientRect(); if (r.bottom > b.bottom - 8) box.scrollTop += r.bottom - b.bottom + 14; else if (r.top < b.top + 8) box.scrollTop -= b.top - r.top + 14;
  }, [line, phase, rows, caret, drag]);

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (e.ctrlKey || e.metaKey) { if (e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } return; }
    const onBtn = (e.target as HTMLElement).closest?.('button, a, dialog');
    if (e.key === 'Enter') { if (onBtn || e.repeat) return; e.preventDefault(); if (phase === 'won') next(); else if (phase !== 'run') start(); return; }
    if (e.key === 'Escape' && phase === 'run') { stop(); return; } if (locked) return;
    const n = Number(e.key); if (n >= 1 && n <= l.tools.length) { add(l.tools[n - 1]); return; }
    const act: Record<string, () => void> = { Delete: remove, Backspace: remove, ArrowUp: () => e.altKey ? nudge(true) : pick(selAt < 0 ? rows.length - 1 : Math.max(0, selAt - 1)), ArrowDown: () => e.altKey ? nudge(false) : pick(Math.min(rows.length - 1, selAt + 1)), ArrowLeft: () => tab(-1), ArrowRight: () => tab(1),
      '+': () => selAt >= 0 && rows[selAt].op === 'for' && times(selAt, 1), '-': () => selAt >= 0 && rows[selAt].op === 'for' && times(selAt, -1) };
    if (act[e.key]) { e.preventDefault(); act[e.key](); }
  };
  useEffect(() => { const f = (e: KeyboardEvent) => keys.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);

  const [lo] = depthRange(rows, Math.min(caret.at, rows.length)), e = selAt < 0 ? 0 : groupEnd(rows, selAt), off = locked || selAt < 0;
  const slot = !locked && !drag && !full && <div className="nv-slot" style={{ marginLeft: caret.d * STEP }}><span><Plus size={16} />{rows.length ? caret.d ? 'Khối mới vào trong này' : 'Khối mới vào đây' : 'Bấm một khối lệnh để bắt đầu'}</span>{caret.d > lo && <button onClick={() => setCaret({ at: caret.at, d: caret.d - 1 })}><LogOut size={16} />Ra ngoài</button>}</div>;
  const drop = drag && <div className="nv-drop" style={{ marginLeft: drag.d * STEP }} />;
  const msg = phase === 'won' ? { c: 'good', i: <Check />, t: mark.skipped ? 'Đây là một cách giải. Đọc lại từng dòng rồi sang màn tiếp theo nhé.' : `Tới đích! ${skies.length > 1 ? 'Một chương trình bay đúng cả hai chuyến.' : `Em dùng ${rows.length} khối.`}` }
    : phase === 'fail' ? { c: 'oops', i: <TriangleAlert />, t: (skies.length > 1 ? `Chuyến ${m + 1}: ` : '') + why(flight, rows, sky) } : fault ? { c: 'oops', i: <TriangleAlert />, t: fault.text }
    : phase === 'run' ? { c: 'now', i: <Play />, t: frame ? `Dòng ${frame.line + 1}: ${frame.note}` : skies.length > 1 ? `Chuyến ${m + 1}: xuất phát` : 'Xuất phát' } : { c: '', i: null, t: l.goal };

  return <div className={`nv nv-is-${phase}`}>
    <section className="nv-sky" aria-label="Bản đồ sao">
      <div className="nv-top"><ol className="nv-dots" aria-label={`Màn ${no + 1} trên ${set.length}`}>{marks.map((x, i) => <li key={i} className={(i === no ? 'cur ' : '') + (x.done ? 'done' : x.skipped ? 'skip' : '')}>{x.done ? <Check size={16} /> : i + 1}</li>)}</ol><h2>{l.name}</h2>
        {skies.length > 1 && <div className="nv-trips" role="group" aria-label="Chọn chuyến bay để xem">{skies.map((_, i) => <button key={i} aria-pressed={m === i} disabled={phase === 'run'} onClick={() => { setM(i); if (phase === 'fail') { setPhase('edit'); setK(-1); } }}>Chuyến {i + 1}{(phase === 'won' || (phase === 'run' && i < m)) && <Check size={16} />}</button>)}</div>}</div>
      <div className="nv-hold"><Board key={no + '-' + m} sky={sky} lesson={lessonId} skin={skin} at={frame?.at ?? sky.at} turn={frame?.turn ?? sky.dir} got={frame?.got ?? 0} trail={trail} flying={phase === 'run'} fx={fx} ms={Math.min(ms, 380)} /></div>
      <div className={'nv-msg ' + msg.c} role={phase === 'run' ? undefined : 'status'}>{msg.i}<div><p>{msg.t}</p>
        {phase === 'fail' && mark.fails >= 2 && <p className="nv-hint"><Lightbulb size={18} />{l.hint}</p>}
        {phase === 'fail' && mark.fails >= 3 && !mark.skipped && <button className="nv-link" onClick={reveal}>Xem lời giải (màn này không có điểm)</button>}</div></div>
    </section>
    <section className="nv-lab" aria-label="Chương trình">
      <div className="nv-work" ref={scroller}>
        <div className="nv-prog"><div className="nv-cap"><h3>Khối lệnh</h3><b className={full ? 'full' : ''}>{rows.length}/{l.max} khối</b><button className="icon-btn" disabled={locked || !past.length} onClick={undo} aria-label="Hoàn tác" title="Hoàn tác"><Undo2 size={20} /></button><button className="icon-btn" disabled={locked || (!rows.length && !l.start)} onClick={reset} aria-label="Làm lại màn này từ đầu" title="Làm lại từ đầu"><RotateCcw size={20} /></button></div>
          <div className={'nv-list' + (drag ? ' dragging' : '')} ref={listEl}>
            {rows.map((r, i) => { const I = ICON[r.op], held = drag && i >= drag.i && i < groupEnd(rows, drag.i); return <div key={r.id} className="nv-item">{drag?.to === i && drop}{!drag && caret.at === i && slot}
              <div data-row={i} className={`nv-row nv-${isHead(r.op) ? r.op : 'move'}${r.id === sel && !locked ? ' sel' : ''}${line === i ? phase === 'run' ? ' on' : ' bad' : ''}${held ? ' held' : ''}`} style={{ marginLeft: r.d * STEP, transform: held ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined }}>
                <span className="nv-grip" title="Kéo để đổi chỗ" onPointerDown={(ev) => dragStart(ev, i)} onPointerMove={dragMove} onPointerUp={() => dragEnd(true)} onPointerCancel={() => dragEnd(false)}><GripVertical size={20} /></span>
                <button className="nv-name" disabled={locked} aria-pressed={r.id === sel} aria-label={`Dòng ${i + 1}: ${text(r)}`} onClick={() => pick(i)}><I size={18} /><code>{r.op === 'for' ? 'for i in range(' : text(r)}</code></button>
                {r.op === 'for' && <span className="nv-num"><button disabled={locked || r.n <= 2} onClick={() => times(i, -1)} aria-label="Bớt một lượt"><Minus size={18} /></button><b>{r.n}</b><button disabled={locked || r.n >= 9} onClick={() => times(i, 1)} aria-label="Thêm một lượt"><Plus size={18} /></button><code>):</code></span>}
              </div></div>; })}
            {drag?.to === rows.length && drop}{!drag && caret.at >= rows.length && slot}
            {full && !locked && <p className="nv-full">Đã dùng hết {l.max} khối. {l.tools.includes('for') ? 'Chưa đủ thì tìm đoạn lặp lại để gộp vào vòng lặp.' : 'Xoá khối thừa nếu cần thêm lệnh khác.'}</p>}
          </div></div>
        <div className="nv-code" ref={codeEl}><div className="nv-cap"><FileCode2 size={18} /><h3>lai_tau.py</h3></div>
          <pre className="code" tabIndex={0} aria-label="Code Python của chương trình"><ol>{code.length ? code.map((c, i) => <li key={i} className={line === i ? phase === 'run' ? 'on' : 'bad' : ''}><code>{tokens(c).map((t, j) => <span key={j} className={t.c}>{t.t}</span>)}</code></li>) : <li><code><span className="c"># chưa có lệnh nào</span></code></li>}</ol></pre></div>
      </div>
      <div className="nv-pal" role="group" aria-label="Thêm khối lệnh">{l.tools.map((op, i) => { const I = ICON[op]; return <button key={op} className={`nv-chip nv-${isHead(op) ? op : 'move'}`} disabled={locked || full} onClick={() => add(op)} title={`${TELL[op]} (phím ${i + 1})`} aria-label={`Thêm ${text({ op, n: 2 })} ${TELL[op]}`}><I size={18} /><span><code>{SHORT[op] ? <><span className="nv-long">{op === 'for' ? 'for i in range(n):' : text({ op, n: 2 })}</span><span className="nv-brief">{SHORT[op]}</span></> : text({ op, n: 2 })}</code><small>{TELL[op]}</small></span></button>; })}</div>
      <div className="nv-bar">
        <div className="nv-tools" role="group" aria-label="Sửa khối đang chọn">
          <button className="icon-btn" disabled={off || selAt === 0} onClick={() => nudge(true)} aria-label="Đưa khối lên" title="Đưa lên (Alt + mũi tên lên)"><ArrowUp /></button><button className="icon-btn" disabled={off || e >= rows.length} onClick={() => nudge(false)} aria-label="Đưa khối xuống" title="Đưa xuống (Alt + mũi tên xuống)"><ArrowDown /></button>
          <button className="icon-btn" disabled={off || !canShift(rows, selAt, -1)} onClick={() => tab(-1)} aria-label="Lùi khối ra ngoài" title="Lùi ra (mũi tên trái)"><IndentDecrease /></button><button className="icon-btn" disabled={off || !canShift(rows, selAt, 1)} onClick={() => tab(1)} aria-label="Thụt khối vào trong" title="Thụt vào (mũi tên phải)"><IndentIncrease /></button>
          <button className="icon-btn" disabled={off} onClick={remove} aria-label="Xoá khối" title="Xoá (Delete)"><Trash2 /></button></div>
        {phase === 'run' && <button className="nv-fast" aria-pressed={fast} onClick={() => setFast(!fast)}>Bay nhanh</button>}
        {phase === 'won' ? <button className="btn nv-go" onClick={next}>{no + 1 < set.length ? 'Màn tiếp theo' : 'Xem kết quả'}<ArrowRight size={20} /></button> : phase === 'run' ? <button className="btn quiet nv-go" onClick={stop}><Square size={18} />Dừng</button> : <button className="btn nv-go" onClick={() => start()}><Play size={20} fill="currentColor" />Chạy</button>}
      </div>
    </section>
  </div>;
}
