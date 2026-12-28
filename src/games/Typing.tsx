import { LANG } from '../lib/i18n.ts';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { SKINS } from '../../shared/catalog.ts';
import { tokens } from '../lib/highlight.ts';
import { sfx } from '../lib/sound.ts';
import type { GameProps } from './types.ts';
import '../styles/game-typing.css';

export const how = [
  'Gõ lại đúng từng ký tự của dòng code để đẩy tàu từ mặt đất lên trạm vũ trụ. Gõ đúng liên tục thì lửa động cơ càng dài.',
  'Gõ sai thì động cơ khục khặc: nhìn ký tự đang sáng rồi gõ lại, không cần xoá. Gõ chuẩn được nhiều điểm hơn gõ nhanh.',
  'Dùng bàn phím máy tính, bàn phím nhỏ trên màn hình chỉ phím và ngón tay. Trên điện thoại, chạm vào dòng code để mở bàn phím.',
];

/* ---------- Đọc phím: chịu được Unikey/Telex/VNI, composition, nháy cong ---------- */
const PLAIN: Record<string, string> = { '“': '"', '”': '"', '„': '"', '‟': '"', '«': '"', '»': '"', '″': '"', '‘': "'", '’': "'", '‚': "'", '‛': "'", '′': "'", '–': '-', '—': '-', '−': '-', '…': '...', '\u00a0': ' ', '\u202f': ' ', '\u3000': ' ' };
const clean = (s: string) => s.normalize('NFC').replace(/[\u200b-\u200d\u2060\ufeff\r\n]/g, '').replace(/[“”„‟«»″‘’‚‛′–—−…\u00a0\u202f\u3000]/g, (c) => PLAIN[c]).replace(/[\uff01-\uff5e]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
const MARK: Record<string, string> = { '\u0301': 's1', '\u0300': 'f2', '\u0309': 'r3', '\u0303': 'x4', '\u0323': 'j5', '\u031b': 'w7', '\u0306': 'w8' };
/** Bộ gõ vừa đổi "fo" thành "fỏ": suy ngược ra những phím em có thể đã bấm (r của Telex, 3 của VNI). */
function imeKeys(s: string): string {
  let out = '', base = '';
  for (const c of s.normalize('NFD')) { if (c === 'đ' || c === 'Đ') out += 'd9'; else if (c === '\u0302') out += base + '6'; else if (MARK[c]) out += MARK[c]; else base = c.toLowerCase(); }
  return out;
}

/* ---------- Bàn phím và ngón tay ---------- */
const ROWS = [['`~', '1!', '2@', '3#', '4$', '5%', '6^', '7&', '8*', '9(', '0)', '-_', '=+'], ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[{', ']}', '\\|'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';:', '\'"'], ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',<', '.>', '/?']];
const OFF = [0, 1.5, 1.8, 2.3];
const FINGER = ['`1qaz', '2wsx', '3edc', '45rtfgvb', ' ', '67yuhjnm', '8ik,', '9ol.', "0-=p[]\\;'/"]; // 0-3 tay trái, 4 ngón cái, 5-8 tay phải
const FNAME = ['ngón út trái', 'ngón áp út trái', 'ngón giữa trái', 'ngón trỏ trái', 'ngón cái', 'ngón trỏ phải', 'ngón giữa phải', 'ngón áp út phải', 'ngón út phải'];
const CNAME: Record<string, string> = { '(': 'mở ngoặc tròn', ')': 'đóng ngoặc tròn', '[': 'mở ngoặc vuông', ']': 'đóng ngoặc vuông', '{': 'mở ngoặc nhọn', '}': 'đóng ngoặc nhọn', '"': 'nháy kép', "'": 'nháy đơn', ':': 'hai chấm', '_': 'gạch dưới', '=': 'dấu bằng', '+': 'dấu cộng', '-': 'dấu trừ', '*': 'dấu nhân', '/': 'gạch chéo', '\\': 'gạch chéo ngược', '%': 'phần trăm', '<': 'bé hơn', '>': 'lớn hơn', '!': 'chấm than', '?': 'dấu hỏi', ',': 'dấu phẩy', '.': 'dấu chấm', '#': 'dấu thăng' };
type KeyInfo = { key: string; shift: boolean; finger: number; shiftFinger: number };
function keyOf(ch: string): KeyInfo {
  let key = ch, shift = false;
  if (/[A-Z]/.test(ch)) { key = ch.toLowerCase(); shift = true; }
  else for (const k of ROWS.flat()) if (k.length === 2 && k[1] === ch) { key = k[0]; shift = true; }
  const finger = key ? FINGER.findIndex((f) => f.includes(key)) : -1;
  return { key, shift, finger, shiftFinger: finger < 4 ? 8 : 0 };
}
const show = (c: string) => (c === ' ' ? 'dấu cách' : c);

function Keyboard({ ch, bad }: { ch: string; bad: boolean }) {
  const k = keyOf(ch); const U = 31;
  const cap = (x: number, y: number, w: number, on: boolean, label: string, top = '') => <g key={label + x + y} className={on ? (bad ? 'on bad' : 'on') : undefined}>
    <rect x={x * U + 1.5} y={y * U + 1.5} width={w * U - 3} height={U - 3} rx="7" /><text x={(x + w / 2) * U} y={y * U + 21}>{on && top && k.shift ? top : label}</text></g>;
  const F = [20, 8, 2, 9]; // độ thụt đầu ngón
  return <svg className="ty-kb" viewBox={`0 0 ${15 * U} ${5 * U + 54}`} aria-hidden="true">
    {ROWS.map((r, y) => r.map((s, i) => cap(OFF[y] + i, y, y === 1 && i === 12 ? 1.5 : 1, s[0] === k.key, s[0], s[1] ?? (k.shift ? s[0].toUpperCase() : ''))))}
    {cap(0, 3, 2.3, k.shift && k.shiftFinger === 0, 'Shift')}{cap(12.3, 3, 2.7, k.shift && k.shiftFinger === 8, 'Shift')}{cap(4, 4, 6.5, k.key === ' ', 'cách')}
    <g className="ty-hands" transform={`translate(0 ${5 * U + 6})`}>
      {[0, 1, 2, 3, 5, 6, 7, 8].map((f) => { const right = f > 4; const n = right ? 8 - f : f; const x = right ? 15 * U - 118 - n * 24 : 118 + n * 24; return <rect key={f} className={f === k.finger || (k.shift && f === k.shiftFinger) ? 'on' : undefined} x={x - (right ? 18 : 0)} y={F[n]} width="18" height={60 - F[n]} rx="9" />; })}
      {[216, 231].map((x) => <rect key={x} className={k.finger === 4 ? 'on' : undefined} x={x} y="26" width="18" height="34" rx="9" />)}
    </g>
  </svg>;
}

function Guide({ ch, wrong, touch }: { ch: string; wrong: string; touch: boolean }) {
  const k = keyOf(ch); const letter = /[a-z ]/i.test(ch);
  const what = <><kbd>{show(ch)}</kbd>{CNAME[ch] && <> {CNAME[ch]}</>}</>;
  const act = touch ? (/[A-Z]/.test(ch) ? 'Chữ hoa: chạm mũi tên lên trước.' : letter ? '' : 'Chạm ?123 để tìm ký tự này.')
    : k.shift ? <>Giữ <b>Shift</b> bằng {FNAME[k.shiftFinger]}, bấm <b>{k.key.toUpperCase()}</b> bằng {FNAME[k.finger]}.</> : <>Dùng {FNAME[k.finger]}.</>;
  return <p className={wrong ? 'ty-guide bad' : 'ty-guide'} role="status">{wrong ? <span>Em gõ <kbd className="no">{show(wrong)}</kbd>, cần gõ {what}</span> : <span>Gõ {what}</span>} <span>{act}</span></p>;
}

/* ---------- Ván chơi ---------- */
const CPS = 1, GATE = 70, STEADY = 25; // tàu ma: 60 phím mỗi phút; trạm mở cửa thêm 70 giây; 25 phím đúng liền là lửa dài nhất
function pick(all: string[]): string[] {
  const pool = [...all]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const out: string[] = []; let n = 0;
  for (const s of pool) { if (out.length >= 10 || (out.length >= 8 && n + s.length > 180)) break; out.push(s); n += s.length; }
  const hard = (s: string) => s.length + 2 * (s.match(/[^\w\s]/g)?.length ?? 0);
  return out.sort((a, b) => hard(a) - hard(b));
}
interface Run { lines: string[]; total: number; li: number; pos: number; done: number; miss: Set<string>; missed: Record<string, number>; first: number; wrong: string; streak: number; best: number; time: number; started: boolean; focused: boolean; over: '' | 'win' | 'lose'; overAt: number; ghostAt: number; sputter: number; burst: number; notice: '' | 'ime' | 'caps'; noticeAt: number; sent: boolean }
const LAYERS: [number, string][] = [[0, 'Mặt đất'], [.17, 'Tầng mây'], [.4, 'Tầng bình lưu'], [.62, 'Vùng sao'], [.93, 'Trạm vũ trụ']];
const KM: [number, number][] = [[0, 0], [.17, 2], [.4, 12], [.62, 50], [.8, 100], [1, 400]];
function km(a: number) { for (let i = 1; i < KM.length; i++) if (a <= KM[i][0]) { const [x0, y0] = KM[i - 1], [x1, y1] = KM[i]; return y0 + (y1 - y0) * (a - x0) / (x1 - x0); } return 400; }
const accOf = (g: Run) => (g.done ? g.first / g.done : 1);
const cpmOf = (g: Run) => (g.done ? Math.round(g.done / Math.max(4, g.time) * 60) : 0);

export function Game({ data, skin, onFinish }: GameProps) {
  const [g] = useState<Run>(() => { const lines = pick(data.snippets.map(clean)); const total = lines.reduce((n, s) => n + s.length, 0); return { lines, total, li: 0, pos: 0, done: 0, miss: new Set(), missed: {}, first: 0, wrong: '', streak: 0, best: 0, time: 0, started: false, focused: false, over: '', overAt: 0, ghostAt: total / CPS, sputter: 0, burst: 0, notice: '', noticeAt: 0, sent: false }; });
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), canvas = useRef<HTMLCanvasElement>(null), codeBox = useRef<HTMLDivElement>(null), place = useRef<HTMLSpanElement>(null);
  const finish = useRef(onFinish); finish.current = onFinish;
  const [cols, setCols] = useState(46); const [touch] = useState(() => matchMedia('(pointer: coarse)').matches);

  /* Nhận phím */
  useEffect(() => {
    const el = input.current!; let prev = '', base: string | null = null, timer = 0;
    const note = (n: Run['notice']) => { if (g.notice !== n) { g.notice = n; } g.noticeAt = performance.now(); };
    const right = () => {
      const id = g.li + ':' + g.pos; g.started = true; if (!g.miss.has(id)) g.first++;
      g.done++; g.pos++; g.wrong = ''; g.streak++; g.best = Math.max(g.best, g.streak);
      if (g.streak === 10 || g.streak === STEADY || (g.streak > STEADY && g.streak % 25 === 0)) { g.burst = 1; sfx('good'); } else sfx('tap');
      if (g.pos >= g.lines[g.li].length) { if (g.li === g.lines.length - 1) { g.over = 'win'; g.overAt = performance.now(); sfx('launch'); } else { g.li++; g.pos = 0; sfx('flip'); } }
    };
    const miss = (c: string) => {
      const id = g.li + ':' + g.pos, want = g.lines[g.li][g.pos]; g.started = true; g.wrong = c;
      if (!g.miss.has(id)) { g.miss.add(id); g.missed[want] = (g.missed[want] ?? 0) + 1; }
      g.streak = 0; g.sputter = .8; sfx('bad');
    };
    /** Một lần bấm phím, bộ gõ có thể đã biến nó thành cụm chữ có dấu. */
    const one = (s: string) => {
      if (g.over) return false; const want = g.lines[g.li][g.pos], keys = imeKeys(s); if (keys) note('ime');
      if ((keys && keys.includes(want.toLowerCase())) || s.at(-1) === want) { right(); return true; }
      miss([...s].at(-1)!); return false;
    };
    const apply = (from: string, to: string) => {
      const a = clean(from), b = clean(to); if (a === b) return; let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
      const ins = b.slice(i); if (!ins) g.wrong = ''; else if (i < a.length) one(ins); else for (const c of ins) if (!one(c)) break;
      draw();
    };
    const flush = () => { clearTimeout(timer); if (base === null) return; const b = base; base = null; apply(b, prev); };
    const onInput = (e: Event) => {
      const v = el.value, was = prev;
      if ((e as InputEvent).isComposing) { flush(); prev = v; apply(was, v); return; }
      // Unikey gửi Backspace rồi mới gửi chữ có dấu: gom cả cụm thành một phím.
      if (base !== null || !v.startsWith(was)) { base ??= was; prev = v; clearTimeout(timer); timer = window.setTimeout(flush, 40); return; }
      prev = v; apply(was, v);
    };
    const onKey = (e: KeyboardEvent) => {
      if (/^(Arrow|Home|End|Page|Enter|Delete)/.test(e.key) || (e.repeat && e.key.length === 1)) e.preventDefault();
      if ((e.ctrlKey || e.metaKey) && /^[azxy]$/i.test(e.key)) e.preventDefault();
      if (e.getModifierState?.('CapsLock')) { if (g.notice !== 'ime') note('caps'); } else if (g.notice === 'caps' && e.key.length === 1) { g.notice = ''; }
    };
    const stop = (e: Event) => { if (!(e.type === 'paste' && base !== null)) e.preventDefault(); };
    const toEnd = () => { const n = el.value.length; if (el.selectionStart !== n || el.selectionEnd !== n) el.setSelectionRange(n, n); };
    const focus = () => { g.focused = true; toEnd(); draw(); }, blur = () => { flush(); g.focused = false; draw(); };
    const wake = (e: KeyboardEvent) => { if (document.activeElement === document.body && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) el.focus({ preventScroll: true }); };
    el.value = ''; el.addEventListener('input', onInput); el.addEventListener('keydown', onKey); el.addEventListener('focus', focus); el.addEventListener('blur', blur); el.addEventListener('click', toEnd);
    for (const t of ['paste', 'drop', 'cut']) el.addEventListener(t, stop); window.addEventListener('keydown', wake);
    el.focus({ preventScroll: true }); g.focused = document.activeElement === el; draw();
    return () => { clearTimeout(timer); el.removeEventListener('input', onInput); el.removeEventListener('keydown', onKey); el.removeEventListener('focus', focus); el.removeEventListener('blur', blur); el.removeEventListener('click', toEnd); for (const t of ['paste', 'drop', 'cut']) el.removeEventListener(t, stop); window.removeEventListener('keydown', wake); };
  }, [g]);

  /* Kích thước: né bàn phím điện thoại, tính số ký tự vừa một hàng */
  useEffect(() => {
    const box = codeBox.current!, el = root.current!, vv = window.visualViewport;
    const fit = () => {
      const small = innerWidth <= 760 || vv && vv.height < innerHeight - 120;
      el.style.height = small && vv ? Math.max(330, vv.height - el.getBoundingClientRect().top - scrollY) + 'px' : '';
      const s = getComputedStyle(box); setCols(Math.max(16, Math.floor((box.clientWidth - 4) / (parseFloat(s.fontSize) * .6))));
    };
    const ro = new ResizeObserver(fit); ro.observe(box); vv?.addEventListener('resize', fit); void document.fonts?.ready.then(fit); fit();
    return () => { ro.disconnect(); vv?.removeEventListener('resize', fit); };
  }, []);

  /* Vòng lặp + cảnh */
  useEffect(() => {
    const scene = makeScene(canvas.current!, skin, matchMedia('(prefers-reduced-motion: reduce)').matches);
    let id = 0, last = performance.now(), sec = -1, label = '';
    const loop = (now: number) => {
      id = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now;
      const run = g.started && g.focused && !g.over && !document.hidden;
      if (run) { g.time += dt; if (g.time >= g.ghostAt + GATE) { g.over = 'lose'; g.overAt = now; draw(); } }
      if (g.notice === 'ime' && now - g.noticeAt > 9000) { g.notice = ''; draw(); }
      if (Math.floor(g.time) !== sec) { sec = Math.floor(g.time); draw(); }
      const live = g.focused || !!g.over;
      const a = scene.step(live ? dt : 0, { p: g.done / g.total, ghost: Math.min(1, g.time / g.ghostAt), thrust: g.started ? Math.min(1, g.streak / STEADY) : -1, sputter: g.sputter, burst: g.burst, over: g.over });
      if (live) g.sputter = Math.max(0, g.sputter - dt); g.burst = 0;
      const t = `${LAYERS.findLast((l) => a >= l[0])![1]}: ${km(a) < 10 ? km(a).toFixed(1).replace('.', LANG === 'en' ? '.' : ',') : Math.round(km(a))} km`; if (t !== label && place.current) place.current.textContent = label = t;
      if (g.over && !g.sent && now - g.overAt > (g.over === 'win' ? 2600 : 3200)) { g.sent = true; finish.current(result(g)); }
    };
    id = requestAnimationFrame(loop); return () => { cancelAnimationFrame(id); scene.end(); };
  }, [g, skin]);

  const line = g.lines[g.li], ch = line[g.pos] ?? ' ', acc = Math.round(accOf(g) * 100), left = Math.max(0, Math.ceil(g.ghostAt + GATE - g.time));
  const rows = useMemo(() => wrap(line, cols), [line, cols]);
  const keep = (e: PointerEvent) => { if (e.target !== input.current) { e.preventDefault(); input.current?.focus({ preventScroll: true }); } };
  return <div className="ty" ref={root} onPointerDown={keep} onMouseDown={(e) => { if (e.target !== input.current) e.preventDefault(); }}>
    <div className="ty-sky">
      <canvas ref={canvas} aria-hidden="true" />
      <div className="ty-place"><span ref={place}>Mặt đất</span></div>
      <dl className="ty-hud">
        <div className="ty-acc"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" /><circle className="v" cx="50" cy="50" r="43" pathLength="100" strokeDasharray={`${acc} 100`} /></svg><dt className="sr">Chính xác</dt><dd>{acc}%</dd></div>
        <div className="ty-num"><dt>Chính xác</dt><dd>{g.done - g.first === 0 ? 'chưa sai phím nào' : `sai ${g.done - g.first} trên ${g.done} phím`}</dd></div>
        <div className="ty-num"><dt>Tốc độ</dt><dd><b>{cpmOf(g)}</b> phím/phút</dd></div>
        <div className="ty-num"><dt>Đúng liền</dt><dd><b>{g.streak}</b> phím</dd></div>
      </dl>
      {g.time >= g.ghostAt && !g.over && <p className="ty-gate" role="status">Tàu ma tới rồi. Trạm còn mở cửa <b>{left}</b> giây</p>}
      {g.over && <p className={'ty-gate big ' + g.over} role="status">{g.over === 'win' ? 'Đã cập trạm vũ trụ!' : `Trạm đóng cửa rồi. Em đã bay được ${Math.round(g.done / g.total * 100)}% quãng đường.`}</p>}
    </div>
    <div className="ty-deck">
      <div className="ty-code">
        <div className="ty-meta"><span>Dòng {g.li + 1} trên {g.lines.length}</span><i aria-hidden="true">{g.lines.map((_, i) => <u key={i} className={i < g.li || g.over === 'win' ? 'ok' : i === g.li ? 'now' : ''} />)}</i></div>
        <div className="ty-line" ref={codeBox} aria-hidden="true"><div className="ty-rows" key={g.li}>
          {rows.map((r) => <div key={r[0].i}>{r.map(({ c, k, i }) => <span key={i} className={`${k} ${i < g.pos ? 'done' : i === g.pos ? (g.wrong ? 'cur bad' : 'cur') : ''} ${g.miss.has(g.li + ':' + i) ? 'miss' : ''}`}>{c === ' ' && i === g.pos ? '\u2423' : c}{i === g.pos && g.wrong && <em>{g.wrong === ' ' ? '\u2423' : g.wrong}</em>}</span>)}</div>)}
        </div></div>
        {g.over ? <p className="ty-guide">{g.over === 'win' ? 'Em đã gõ xong tất cả các dòng.' : 'Lần sau cứ gõ đều tay, đừng vội.'}</p> : <Guide ch={ch} wrong={g.wrong} touch={touch} />}
        <ol className="ty-next" aria-label="Các dòng tiếp theo">{g.lines.slice(g.li + 1, g.li + 4).map((s) => <li key={s}>{tokens(s).map((t, i) => <span key={i} className={t.c}>{t.t}</span>)}</li>)}{g.li === g.lines.length - 1 && <li className="last">Dòng cuối cùng, sắp tới trạm rồi!</li>}</ol>
        <input ref={input} className="ty-input" type="text" aria-label={`Gõ dòng code: ${line}`} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} inputMode="text" enterKeyHint="next" data-gramm="false" data-lpignore="true" data-1p-ignore />
        {!g.focused && !g.over && <div className="ty-pause"><b>{g.started ? 'Đang tạm dừng' : 'Sẵn sàng cất cánh'}</b><span>{touch ? 'Chạm vào đây để mở bàn phím' : 'Bấm vào đây rồi gõ'}</span></div>}
      </div>
      <Keyboard ch={g.over ? '' : ch} bad={!!g.wrong} />
      {g.notice && <p className="ty-note" role="status">{g.notice === 'ime' ? <>Máy đang bật bộ gõ tiếng Việt. {touch ? 'Đổi sang bàn phím English' : <>Nhấn <b>Ctrl + Shift</b> để chuyển sang chữ E</>} cho dễ gõ. Cứ gõ tiếp cũng được, tàu vẫn hiểu.</> : <>Phím <b>Caps Lock</b> đang bật nên chữ bị viết hoa. Bấm Caps Lock một lần để tắt.</>}</p>}
    </div>
  </div>;
}

type Cell = { c: string; k: string; i: number };
/** Cắt dòng dài thành nhiều hàng ở chỗ có dấu cách hoặc sau dấu ngoặc, phẩy; không để tràn. */
function wrap(line: string, cols: number): Cell[][] {
  const cells: Cell[] = tokens(line).flatMap((t) => [...t.t].map((c) => ({ c, k: t.c }))).map((x, i) => ({ ...x, i })); const rows: Cell[][] = [];
  while (cells.length > cols) { let n = cols; while (n > cols / 2 && !/[\s(,]/.test(cells[n - 1].c)) n--; rows.push(cells.splice(0, n > cols / 2 ? n : cols)); }
  if (cells.length) rows.push(cells); return rows;
}

function result(g: Run) {
  const acc = accOf(g), part = g.done / g.total, cpm = cpmOf(g);
  // 85 điểm cho chính xác (97% là trọn vẹn), 15 điểm cho tốc độ (bằng tàu ma là trọn vẹn), nhân với quãng đường đã bay.
  const score = part * (85 * Math.max(0, Math.min(1, (acc - .4) / .57)) + 15 * Math.min(1, cpm / (CPS * 60)));
  const lines = [`Đúng ngay lần đầu ${Math.round(acc * 100)}% số ký tự, dài nhất ${g.best} phím liền không sai.`];
  const gap = Math.round(g.ghostAt - g.time); lines.push(`Tốc độ ${cpm} phím mỗi phút` + (g.over === 'win' ? gap > 0 ? `, về trước tàu ma ${gap} giây.` : gap < 0 ? `, sau tàu ma ${-gap} giây.` : ', về cùng lúc với tàu ma.' : '. Gõ đều tay, đừng vội, em sẽ tới trạm.'));
  const hard = Object.entries(g.missed).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => (CNAME[c] ? `${c} (${CNAME[c]})` : show(c)));
  lines.push(hard.length ? `Phím nên luyện thêm: ${hard.join(', ')}.` : 'Không sai phím nào, tuyệt vời!');
  return { score, won: g.over === 'win', lines };
}

/* ---------- Cảnh bay (canvas) ---------- */
interface Frame { p: number; ghost: number; thrust: number; sputter: number; burst: number; over: string }
const BANDS: [number, string][] = [[.9, '#0a1a3c'], [.74, '#14295a'], [.6, '#1b4177'], [.48, '#256493'], [.38, '#3690b3'], [.27, '#5cbfd8'], [.17, '#8edbea'], [.08, '#bfebf5']];
const P2 = { finL: 'M66 98C40 112 34 134 38 160c12-14 24-18 36-16Z', finR: 'M134 98c26 14 32 36 28 62-12-14-24-18-36-16Z', body: 'M100 10c34 28 46 68 34 124-3 13-8 20-14 24H80c-6-4-11-11-14-24C54 78 66 38 100 10Z', side: 'M100 10c34 28 46 68 34 124-3 13-8 20-14 24h-14c22-46 20-104-6-148Z' };
function makeScene(cv: HTMLCanvasElement, skin: string, calm: boolean) {
  const x = cv.getContext('2d')!; const col = SKINS[skin] ?? SKINS.coral; const path = Object.fromEntries(Object.entries(P2).map(([k, d]) => [k, new Path2D(d)])) as Record<keyof typeof P2, Path2D>;
  let W = 0, H = 0, t = 0, a = 0, ga = 0, flame = 0; const TAU = Math.PI * 2;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clouds = Array.from({ length: 17 }, (_, i) => ({ a: .07 + i * .0215 + rnd() * .012, x: (i * .381 + rnd() * .12) % 1, s: .6 + rnd() * .8, d: .8 + rnd() * .5 }));
  const stars = Array.from({ length: 150 }, () => ({ a: .56 + rnd() * .75, x: rnd(), s: rnd(), d: .45 + rnd() * .4 }));
  const puffs: { x: number; h: number; vx: number; vh: number; r: number; life: number; c: string }[] = []; let ring = 0;
  const size = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr)); x.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const ro = new ResizeObserver(size); ro.observe(cv); size();
  const dot = (cx: number, cy: number, r: number, c: string) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, Math.max(0, r), 0, TAU); x.fill(); };
  const box = (l: number, tp: number, w: number, h: number, c: string, r = 0) => { x.fillStyle = c; x.beginPath(); x.roundRect(l, tp, w, h, r); x.fill(); };
  const star4 = (cx: number, cy: number, r: number, c: string) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .32 : r, an = i * Math.PI / 4; x.lineTo(cx + Math.cos(an) * q, cy + Math.sin(an) * q); } x.fill(); };
  const text = (s: string, tx: number, ty: number, c: string, al: CanvasTextAlign = 'left') => { x.font = '600 14px "Be Vietnam Pro", sans-serif'; x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(s, Math.round(tx), Math.round(ty)); };

  const cloud = (cx: number, cy: number, s: number) => { x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(cx - 70 * s, cy - 4 * s, 140 * s, 30 * s, 15 * s); x.fill(); dot(cx - 26 * s, cy, 26 * s, '#fff'); dot(cx + 18 * s, cy - 8 * s, 34 * s, '#fff'); };
  const ground = (y: number, k: number) => {
    dot(W * .14, y + W * .3 + 6, W * .3 + 60 * k, '#5fb996'); dot(W * .726, y + W * .4 + 4, W * .4 + 44 * k, '#48a884'); box(0, y, W, H + 60, '#1f8f66');
    for (const [q, s] of [[.08, 1], [.2, .7], [.27, 1.1], [.74, .8], [.9, 1.2]]) { box(W * q - 3 * k, y - 26 * k * s, 6 * k, 28 * k * s, '#14295a'); dot(W * q, y - 38 * k * s, 20 * k * s, '#13664a'); }
    const c = W / 2; box(c - 96 * k, y - 8 * k, 192 * k, 14 * k, '#14295a', 5); box(c - 70 * k, y + 6 * k, 140 * k, 12 * k, '#0a1a3c', 4);
    const tx = c - 84 * k; box(tx, y - 170 * k, 10 * k, 164 * k, '#c23350'); box(tx - 22 * k, y - 170 * k, 8 * k, 164 * k, '#c23350'); for (let i = 0; i < 6; i++) box(tx - 18 * k, y - (164 - i * 28) * k, 22 * k, 6 * k, '#97203a');
    if (a < .004) box(tx + 6 * k, y - 104 * k, 46 * k, 7 * k, '#97203a'); 
  };
  const station = (cx: number, y: number, k: number, open: boolean) => {
    box(cx - 230 * k, y - 60 * k, 460 * k, 10 * k, '#a9bfe6'); 
    for (const s of [-1, 1]) for (const q of [112, 178]) { const l = cx + s * q * k - 27 * k; box(l, y - 118 * k, 54 * k, 126 * k, '#2a4684', 5); x.fillStyle = '#45d0e8'; for (let i = 1; i < 5; i++) x.fillRect(l + 4 * k, y - 118 * k + i * 25 * k, 46 * k, 2 * k); x.fillRect(l + 26 * k, y - 114 * k, 2 * k, 118 * k); }
    box(cx - 26 * k, y - 26 * k, 52 * k, 26 * k, open ? '#ffd36e' : '#c23350', 6); dot(cx, y - 58 * k, 52 * k, '#45d0e8'); dot(cx, y - 58 * k, 41 * k, '#0a1a3c'); dot(cx, y - 58 * k, 33 * k, '#eaf7fa'); dot(cx - 10 * k, y - 68 * k, 9 * k, '#fff'); star4(cx + 6 * k, y - 54 * k, 15 * k, '#d99a1c');
  };
  const ship = (cx: number, y: number, h: number, L: number, ghost: boolean, sad: boolean, tilt: number) => {
    const s = h / 150; x.save(); x.translate(cx, y); x.rotate(tilt); x.scale(s, s); x.translate(-100, -158);
    if (L > 0) {
      const f = (w: number, l: number, c: string) => { x.fillStyle = c; x.beginPath(); x.moveTo(100 - w, 152); x.quadraticCurveTo(100 - w * 1.25, 152 + l * .5, 100, 152 + l); x.quadraticCurveTo(100 + w * 1.25, 152 + l * .5, 100 + w, 152); x.fill(); };
      if (ghost) f(12, L, '#ffffff80'); else { f(21, L, '#e8694f'); f(15, L * .76, '#ffd36e'); f(8, L * .45, '#ffffff'); }
    }
    if (ghost) { x.globalAlpha = .8; x.fillStyle = '#a9bfe6'; for (const k of ['finL', 'finR'] as const) x.fill(path[k]); x.fillStyle = '#eef8ff'; x.fill(path.body); x.lineWidth = 6; x.strokeStyle = '#48597f'; x.setLineDash([12, 9]); x.stroke(path.body); x.setLineDash([]); dot(88, 84, 11, '#14295a'); dot(114, 84, 11, '#14295a'); x.globalAlpha = 1; }
    else {
      x.fillStyle = col.fin; x.fill(path.finL); x.fill(path.finR); x.fillStyle = col.body; x.fill(path.body); x.globalAlpha = .35; x.fillStyle = col.fin; x.fill(path.side); x.globalAlpha = 1;
      dot(100, 82, 30, '#fff'); dot(100, 82, 24, col.eye); if (sad) { x.lineWidth = 6; x.lineCap = 'round'; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(90, 74); x.lineTo(110, 92); x.moveTo(110, 74); x.lineTo(90, 92); x.stroke(); } else { dot(94, 73, 8, '#fff'); dot(108, 88, 3.5, '#fff'); }
      x.lineWidth = 6; x.lineCap = 'round'; x.strokeStyle = col.eye; x.beginPath(); if (sad) { x.moveTo(88, 132); x.quadraticCurveTo(100, 122, 112, 132); } else { x.moveTo(86, 122); x.quadraticCurveTo(100, 137, 114, 122); } x.stroke();
    }
    x.restore();
  };
  const ruler = (small: boolean) => {
    const l = small ? 22 : 40, top = small ? 56 : 74, bot = H - 26, len = bot - top, at = (q: number) => bot - q * len;
    box(l - 9, top - 14, 18, len + 28, '#0a1a3c', 9); box(l - 3, top, 6, len, '#2a4684', 3); box(l - 3, at(a), 6, a * len, '#45d0e8', 3);
    for (const [q, n] of LAYERS) { const y = at(q === .93 ? 1 : q); dot(l, y, 4, '#eef8ff'); if (!small) { x.font = '600 14px "Be Vietnam Pro", sans-serif'; const w = x.measureText(n).width + 18; box(l + 34, y - 13, w, 26, a >= q ? '#45d0e8' : '#0a1a3c', 13); text(n, l + 43, y + 1, a >= q ? '#0a1a3c' : '#a9bfe6'); } }
    const mark = (q: number, c: string, r: number) => { dot(l, at(q), r + 3, '#0a1a3c'); dot(l, at(q), r, c); }; mark(ga, '#eef8ff', 6); mark(a, col.body, 9); dot(l, at(a), 3.5, col.eye);
  };

  return {
    step(dt: number, f: Frame) {
      t += dt; const ease = (v: number, to: number, k: number) => v + (to - v) * (1 - Math.exp(-dt * k)); a = ease(a, f.p, 2.4); ga = ease(ga, f.ghost, 4); if (f.p >= 1 && a > .998) a = 1;
      const small = W < 620, h = Math.max(84, Math.min(170, H * .33)), k = h / 150, world = Math.max(H, 420) * 5; const lift = Math.min(1, a / .06), shipY = H * (.88 - .16 * lift), cx = W / 2, Y = (q: number, d = 1) => shipY + (a - q) * world * d;
      const cough = f.sputter > 0; flame = ease(flame, f.thrust < 0 ? 0 : 30 + 95 * f.thrust, 7); const flick = calm ? 1 : .9 + .1 * Math.sin(t * 38); let L = flame * flick; if (cough) L = calm ? 16 : Math.sin(t * 46) > .1 ? 30 : 6; if (f.over === 'win' && a > .99) L = 14; if (f.over === 'lose') L = 0;
      x.fillStyle = '#06102a'; x.fillRect(0, 0, W, H); const R = Math.max(W, 700) * 1.5;
      for (const [q, c] of BANDS) { const y = Y(q); if (y < H + 40) dot(cx, y + R, R, c); }
      for (const s of stars) { const y = Y(s.a, s.d); if (y < -10 || y > H + 10) continue; const sx = s.x * W; if (s.s > .86) star4(sx, y, 7 + s.s * 3, '#ffd36e'); else dot(sx, y, 1 + s.s * 1.6, '#eef8ff'); }
      { const y = Y(.79, .7), r = 46 * k; if (y > -120 && y < H + 120) { dot(W * .72, y, r, '#f5a08d'); dot(W * .72 - r * .3, y - r * .2, r * .22, '#e8694f'); dot(W * .72 + r * .35, y + r * .3, r * .14, '#e8694f'); x.strokeStyle = '#ffd36e'; x.lineWidth = 7 * k; x.beginPath(); x.ellipse(W * .72, y, r * 1.65, r * .4, -.3, -.25, Math.PI + .25); x.stroke(); } }
      { const y = Y(.7, .9), sx = W * (small ? .2 : .26) + Math.sin(t * .4) * 14; if (y > -60 && y < H + 60) { x.save(); x.translate(sx, y); x.rotate(-.35); box(-52 * k, -9 * k, 30 * k, 18 * k, '#45d0e8', 3); box(22 * k, -9 * k, 30 * k, 18 * k, '#45d0e8', 3); box(-24 * k, -2 * k, 48 * k, 4 * k, '#a9bfe6'); box(-14 * k, -14 * k, 28 * k, 28 * k, '#eef8ff', 6); dot(0, 0, 7 * k, '#14295a'); x.restore(); } }
      { const y = Y(.5, .9), sx = W * (small ? .22 : .28), b = 40 * k; if (y > -140 && y < H + 160) { x.strokeStyle = '#eaf7fa'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx - 14 * k, y + b * .8); x.lineTo(sx, y + 78 * k); x.lineTo(sx + 14 * k, y + b * .8); x.stroke(); dot(sx, y, b, '#fff2d1'); x.fillStyle = '#f5a08d'; x.beginPath(); x.ellipse(sx, y, b * .42, b, 0, 0, TAU); x.fill(); box(sx - 11 * k, y + 74 * k, 22 * k, 18 * k, '#14295a', 4); } }
      { const y = Y(.4), sx = (t * 34 + W * .55) % (W + 240) - 120; if (y > -40 && y < H + 40) { box(sx - 44 * k, y - 8 * k, 88 * k, 17 * k, '#fff', 9); x.fillStyle = '#e8694f'; x.beginPath(); x.moveTo(sx - 40 * k, y); x.lineTo(sx - 54 * k, y - 24 * k); x.lineTo(sx - 24 * k, y - 6 * k); x.fill(); x.fillStyle = '#14295a'; x.beginPath(); x.moveTo(sx + 8 * k, y + 2 * k); x.lineTo(sx - 20 * k, y + 24 * k); x.lineTo(sx - 12 * k, y + 2 * k); x.fill(); for (let i = 0; i < 4; i++) dot(sx + (30 - i * 12) * k, y - 1 * k, 2.6 * k, '#14295a'); } }
      if (Y(0) < H + 260) ground(Y(0), k);
      for (const c of clouds) { const y = Y(c.a, c.d); if (y > -60 && y < H + 60) cloud(((c.x * (W + 200) + (calm ? 0 : t * 5 * c.d)) % (W + 200)) - 100, y, c.s * (small ? .62 : 1)); }
      if (a > .7) station(cx, Y(1) - h * .99, small ? k * .8 : k, f.over !== 'lose');
      // khói và vòng lực đẩy
      if (!calm && dt > 0) {
        const n = cough ? .7 : a < .05 && f.thrust >= 0 ? .55 : f.thrust > .3 ? .16 : 0; if (Math.random() < n * dt * 60 && puffs.length < 90) puffs.push({ x: (Math.random() - .5) * 26 * k, h: a * world - 14 * k, vx: (Math.random() - .5) * (cough ? 130 : 90), vh: -50 - Math.random() * 70, r: (6 + Math.random() * 9) * k, life: 1, c: cough ? '#48597f' : '#eaf7fa' });
        for (let i = puffs.length; i--;) { const p = puffs[i]; p.life -= dt * 1.1; p.x += p.vx * dt; p.h += p.vh * dt; p.r += 16 * dt; if (p.life <= 0) puffs.splice(i, 1); }
        if (f.burst) ring = 1; ring = Math.max(0, ring - dt * 1.5);
      }
      for (const p of puffs) { x.globalAlpha = Math.min(1, p.life * 1.4) * .9; dot(cx + p.x, shipY + a * world - p.h, p.r, p.c); } x.globalAlpha = 1;
      if (ring > 0) { x.globalAlpha = ring; x.strokeStyle = '#ffd36e'; x.lineWidth = 8 * ring + 1; x.beginPath(); x.arc(cx, shipY - h * .5, h * (.6 + (1 - ring) * .8), 0, TAU); x.stroke(); x.globalAlpha = 1; }
      // tàu ma: luôn thấy được, ra ngoài khung thì bám mép kèm mũi tên
      const gx = cx + Math.min(230, W * .27), gh = h * .74, raw = shipY + (a - ga) * world, gy = Math.max(gh + 40, Math.min(H - 34, raw)), off = raw < gh + 39 ? -1 : raw > H - 33 ? 1 : 0;
      ship(gx, gy, off ? gh * .7 : gh, off || f.thrust < 0 ? 0 : 34 * flick, true, false, 0);
      { const s = off ? `Tàu ma ${off < 0 ? 'trên cao' : 'phía dưới'}` : 'Tàu ma'; x.font = '600 14px "Be Vietnam Pro", sans-serif'; const w = x.measureText(s).width + 20, lx = Math.min(W - w / 2 - 6, gx), ly = gy - (off ? gh * .7 : gh) - 18; box(lx - w / 2, ly - 13, w, 26, '#0a1a3c', 13); text(s, lx, ly + 1, '#eef8ff', 'center'); }
      const jig = cough && !calm ? Math.sin(t * 60) * 4 : 0; ship(cx + jig, shipY, h, L, false, cough || f.over === 'lose', cough && !calm ? Math.sin(t * 31) * .05 : 0);
      ruler(small); return a;
    },
    end() { ro.disconnect(); },
  };
}
