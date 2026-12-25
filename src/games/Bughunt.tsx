import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight, Check, Flashlight, Terminal, X } from 'lucide-react';
import type { BugItem } from '../../shared/types.ts';
import { tokens } from '../lib/highlight.ts';
import { sfx } from '../lib/sound.ts';
import { Ro } from '../ui/Ro.tsx';
import type { GameProps } from './types.ts';
import '../styles/game-bughunt.css';

export const how = [
  'Có 6 con bọ trốn trong code. Đọc thông báo lỗi, bấm vào dòng có bọ (hoặc gõ số của dòng), rồi chọn cách sửa đúng (hoặc gõ A, B, C).',
  'Rê chuột hoặc chạm để soi đèn. Mỗi lần chọn nhầm, đèn mất một vạch pin.',
  'Cứ đọc thật kỹ: đồng hồ chỉ để thưởng thêm, hết giờ em vẫn chơi tiếp.',
];

const CASES = 6, POWER = 6, BONUS_SEC = 40;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const shuffle = <T,>(a: readonly T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/* ---------- Sáu loài bọ: hình phẳng, quay mặt sang phải, chân chạm đáy khung 100x80 ---------- */
type Mood = 'calm' | 'laugh' | 'scared';
const INK = '#0a1a3c';
function Face({ x, y, mood, s = 1 }: { x: number; y: number; mood: Mood; s?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    {mood === 'laugh' ? <path d="M-11-1q5-8 10 0M3-1q5-8 10 0" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      : <><circle cx="-6" cy="-2" r="7.5" fill="#fff" /><circle cx="8" cy="-2" r="7.5" fill="#fff" /><circle cx={mood === 'scared' ? -6 : -4} cy="-2" r={mood === 'scared' ? 2 : 3.8} fill={INK} /><circle cx={mood === 'scared' ? 8 : 10} cy="-2" r={mood === 'scared' ? 2 : 3.8} fill={INK} /></>}
    {mood === 'laugh' ? <path d="M-6 6h14q-1 9-7 9t-7-9Z" fill={INK} /> : mood === 'scared' ? <ellipse cx="1" cy="11" rx="3" ry="3.6" fill={INK} /> : <path d="M-3 8q4 5 8 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />}
  </g>;
}
const Legs = ({ xs, y = 60, c }: { xs: number[]; y?: number; c: string }) => <g stroke={c} strokeWidth="5" strokeLinecap="round" fill="none">{xs.map((x, i) => <path key={x} className={'bh-leg' + (i % 2 ? ' odd' : '')} d={`M${x} ${y}V${76}h4`} />)}</g>;
const SPECIES: { name: string; draw: (m: Mood) => ReactNode }[] = [
  { name: 'Rùa Đốm', draw: (m) => <><Legs xs={[22, 38, 54]} c="#e6f3ff" /><circle cx="73" cy="48" r="20" fill="#48609e" /><path d="M70 30q2-14 12-16M82 31q6-10 14-8" fill="none" stroke="#e6f3ff" strokeWidth="3.4" strokeLinecap="round" /><path d="M6 64a30 36 0 0 1 60 0Z" fill="#f5a08d" /><path d="M36 28a30 36 0 0 1 30 36H50q2-22-14-36Z" fill="#e8694f" /><g fill={INK}><circle cx="24" cy="46" r="5.5" /><circle cx="42" cy="40" r="5" /><circle cx="35" cy="56" r="4.5" /><circle cx="56" cy="55" r="4.5" /></g><Face x={74} y={48} mood={m} s={.92} /></> },
  { name: 'Sừng Cong', draw: (m) => <><Legs xs={[20, 36, 54]} c="#45d0e8" /><path d="M4 64q0-40 38-40 24 0 24 40Z" fill="#45d0e8" /><path d="M32 25q10-2 18 1 4 18 2 38h-8q2-24-12-39Z" fill="#1f9db6" /><path d="M76 34q14-6 10-28 16 14 6 36Z" fill="#ffd36e" /><rect x="54" y="30" width="40" height="36" rx="17" fill="#bfebf5" /><Face x={73} y={46} mood={m} s={.95} /></> },
  { name: 'Sâu Cuộn', draw: (m) => <><Legs xs={[14, 28, 42, 56]} y={64} c="#2fa57a" /><circle cx="14" cy="58" r="12" fill="#2fa57a" /><circle cx="30" cy="51" r="14" fill="#8fe0c4" /><circle cx="48" cy="55" r="14" fill="#2fa57a" /><path d="M66 24q-6-10-2-18M80 23q4-10 12-12" fill="none" stroke="#8fe0c4" strokeWidth="3.4" strokeLinecap="round" /><circle cx="64" cy="6" r="4" fill="#ffd36e" /><circle cx="92" cy="11" r="4" fill="#ffd36e" /><circle cx="73" cy="44" r="22" fill="#8fe0c4" /><Face x={74} y={43} mood={m} /></> },
  { name: 'Ong Vằn', draw: (m) => <><Legs xs={[30, 44, 58]} y={62} c="#e6f3ff" /><g className="bh-wing"><ellipse cx="34" cy="20" rx="13" ry="19" fill="#bfebf5" transform="rotate(-28 34 20)" /><ellipse cx="50" cy="18" rx="11" ry="17" fill="#eaf7fa" transform="rotate(8 50 18)" /></g><path d="M12 50L0 44l3 15Z" fill="#e6f3ff" /><rect x="8" y="30" width="84" height="38" rx="19" fill="#ffd36e" /><path d="M24 31h11v36H24q-3-18 0-36ZM44 30h11v38H44Z" fill={INK} /><path d="M72 31q0-12 8-14M82 33q4-10 13-9" fill="none" stroke="#ffd36e" strokeWidth="3.4" strokeLinecap="round" /><Face x={75} y={47} mood={m} s={.92} /></> },
  { name: 'Mọt Vòi', draw: (m) => <><Legs xs={[18, 34, 50]} c="#f2a7c8" /><ellipse cx="32" cy="46" rx="29" ry="22" fill="#c4417f" /><path d="M8 38h48M4 49h56" stroke="#f2a7c8" strokeWidth="3.4" strokeDasharray="1 9" strokeLinecap="round" /><path d="M80 50q18 0 16 24" fill="none" stroke="#c4417f" strokeWidth="8" strokeLinecap="round" /><circle cx="68" cy="42" r="20" fill="#f2a7c8" /><path d="M64 23q0-12-8-15M76 24q4-10 12-10" fill="none" stroke="#f2a7c8" strokeWidth="3.4" strokeLinecap="round" /><Face x={68} y={41} mood={m} s={.92} /></> },
  { name: 'Đóm Đêm', draw: (m) => <><Legs xs={[38, 50, 62]} y={58} c="#e6f3ff" /><circle cx="18" cy="48" r="17" fill="#ffd36e" /><path d="M18 24v-9M1 34l-6-6M4 62l-6 5" stroke="#ffd36e" strokeWidth="4" strokeLinecap="round" /><path d="M22 32h36v32H22q8-16 0-32Z" fill="#8296d8" /><path d="M30 32q14-22 38-6l-8 12Z" fill="#bfebf5" /><circle cx="73" cy="46" r="20" fill="#e8694f" /><path d="M72 27q0-12 7-16M82 29q6-8 14-6" fill="none" stroke="#e6f3ff" strokeWidth="3.4" strokeLinecap="round" /><Face x={74} y={46} mood={m} s={.92} /></> },
];
const Bug = ({ kind, mood = 'calm' }: { kind: number; mood?: Mood }) => <svg viewBox="-6 -2 112 82" aria-hidden>{SPECIES[kind].draw(mood)}</svg>;
const Jar = ({ kind }: { kind: number | null }) => <span className={'bh-jar' + (kind == null ? '' : ' full')}>
  <svg viewBox="0 0 80 84" aria-hidden><path d="M16 18h48q10 8 10 20v32q0 12-12 12H18Q6 82 6 70V38q0-12 10-20Z" className="glass" /><rect x="14" y="4" width="52" height="13" rx="5" className="lid" /></svg>
  {kind != null && <i><Bug kind={kind} /></i>}</span>;

/* ---------- Đọc thông báo lỗi giúp học sinh ---------- */
function decode(e: string): string {
  const name = /name '([^']+)'|object has no attribute '([^']+)'|named '([^']+)'|KeyError: '([^']+)'/.exec(e); const n = name && (name[1] ?? name[2] ?? name[3] ?? name[4]);
  if (e.includes("expected 'except'")) return 'Khối try đang bị ngắt giữa chừng. Xem dòng nào chưa thụt lề vào trong try.';
  if (e.includes("expected ':'")) return 'Máy đang chờ dấu hai chấm. Xem các dòng mở khối lệnh như if, else, for, while, def, try.';
  if (e.includes("'=='")) return 'Một dấu = là cất giá trị, hai dấu == mới là so sánh bằng. Tìm chỗ dùng nhầm.';
  if (e.includes('unterminated string')) return 'Có chữ mở ngoặc kép mà quên đóng lại.';
  if (e.includes('was never closed')) return 'Có dấu ngoặc mở ra mà chưa đóng. Đếm ngoặc mở và ngoặc đóng ở từng dòng.';
  if (e.includes('forgot a comma')) return 'Giữa hai thứ cần in phải có dấu phẩy.';
  if (e.includes('decimal literal')) return 'Tên biến không được bắt đầu bằng chữ số.';
  if (e.startsWith('SyntaxError')) return 'Có dòng viết chưa đúng luật Python. Soi từng ký hiệu một.';
  if (e.startsWith('IndentationError')) return 'Lệnh nằm trong một khối phải thụt vào 4 dấu cách. Xem dòng nào chưa thụt.';
  if (e.startsWith('NameError')) return `Máy không biết tên ${n}. So tên này ở từng dòng, cả chữ hoa và chữ thường.`;
  if (e.startsWith('AttributeError')) return `Không có thứ gì tên ${n}. Tìm chỗ gõ thiếu hoặc nhầm chữ cái.`;
  if (e.startsWith('ModuleNotFoundError')) return `Không có thư viện tên ${n}. Xem lại dòng import.`;
  if (e.startsWith('KeyError')) return `Trong từ điển không có khoá ${n}. So tên khoá ở từng dòng.`;
  if (e.startsWith('IndexError')) return 'Code đang lấy một vị trí không có trong danh sách. Nhớ rằng vị trí đếm từ 0.';
  if (e.startsWith('ValueError')) return 'int() chỉ đổi được chữ gồm toàn chữ số. Xem chữ nào đang được đổi.';
  if (e.includes('missing 1 required')) return 'Hàm cần thêm một thông tin trong ngoặc khi gọi.';
  if (e.startsWith('TypeError')) return 'Chữ và số đang bị trộn với nhau. Xem biến nào là chữ, biến nào là số.';
  return 'Máy vẫn chạy nhưng kết quả chưa đúng ý. Đi từng dòng và tự nói xem máy sẽ làm gì.';
}

/** Một dòng code; khoảng trắng đầu dòng hiện thành chấm để thấy rõ thụt lề. */
function Line({ code }: { code: string }) {
  const pad = code.length - code.trimStart().length;
  return <code className="bh-code" style={{ '--pad': pad } as CSSProperties}>{pad > 0 && <i aria-hidden>{'·'.repeat(pad)}</i>}{tokens(code.slice(pad)).map((t, i) => t.c ? <span key={i} className={t.c}>{t.t}</span> : t.t)}</code>;
}
const spoken = (c: string) => { const pad = c.length - c.trimStart().length; return c.trim() + (pad ? `, thụt vào ${pad} dấu cách` : ''); };

type Phase = 'find' | 'fix' | 'caught' | 'dead';
interface Case { bug: BugItem; kind: number; fixes: { text: string; right: boolean }[] }
function deal(bugs: BugItem[]): Case[] {
  // Khó dần: lỗi máy chỉ ra trước, lỗi "chạy được mà sai" và đoạn dài để sau.
  const hard = (b: BugItem) => (/^\w+Error/.test(b.error) ? 0 : 3) + b.code.length * .6 + Math.random() * 1.5;
  const kinds = shuffle(SPECIES.map((_, i) => i));
  return shuffle(bugs).slice(0, CASES).map((b) => [hard(b), b] as const).sort((a, b) => a[0] - b[0]).map(([, bug], i) => ({ bug, kind: kinds[i % kinds.length], fixes: shuffle(bug.fixes.map((text, k) => ({ text, right: k === bug.answer }))) }));
}

export function Game({ data, skin, onFinish }: GameProps) {
  const [cases] = useState(() => deal(data.bugs));
  const [at, setAt] = useState(0); const [phase, setPhase] = useState<Phase>('find');
  const [badLines, setBadLines] = useState<number[]>([]); const [badFixes, setBadFixes] = useState<number[]>([]);
  const [power, setPower] = useState(POWER); const [combo, setCombo] = useState(0);
  const [mood, setMood] = useState<Mood>('calm'); const [hint, setHint] = useState<{ head: string; text: string } | null>(null);
  const [jars, setJars] = useState<number[]>([]); const [fast, setFast] = useState(0);
  const [clock, setClock] = useState<{ reading: boolean; sec: number }>({ reading: true, sec: BONUS_SEC });
  const stats = useRef({ credit: 0, caught: 0, clean: 0, fast: 0, best: 0, done: false });
  const chamber = useRef<HTMLDivElement>(null), bugEl = useRef<HTMLDivElement>(null), side = useRef<HTMLDivElement>(null), shelf = useRef<HTMLOListElement>(null), root = useRef<HTMLDivElement>(null);
  const world = useRef({ phase: 'find' as Phase, boost: 0, power: POWER, combo: 0, left: 0, read: 0 });
  const laughT = useRef(0);
  const c = cases[at], bug = c.bug, open = phase === 'find' || phase === 'fix';
  useEffect(() => { Object.assign(world.current, { phase, power, combo }); }, [phase, power, combo]);
  useEffect(() => () => clearTimeout(laughT.current), []);

  /* Đồng hồ thưởng: chỉ chạy sau khi đủ thời gian đọc. */
  useEffect(() => {
    const w = world.current; w.read = 9 + bug.code.length * 2.5 + bug.error.length * .06; w.left = BONUS_SEC; setClock({ reading: true, sec: BONUS_SEC });
  }, [bug]);

  /* Vòng lặp: đèn đi theo tay, bọ bò quanh vách khoang máy. */
  useEffect(() => {
    const box = chamber.current!, el = bugEl.current!, calm = reduced(); let raf = 0, last = performance.now(), shown = '';
    let p = Math.random() * 300, dir = 1, idle = 0, walk = 3, turn = 0, startled = 0, rot = 0, W = 0, H = 0, S = 0;
    const lamp = { x: 0, y: 0, tx: 0, ty: 0, r: 0, used: false };
    const measure = () => { W = box.clientWidth; H = box.clientHeight; S = el.offsetWidth; if (!lamp.used) { lamp.x = lamp.tx = W * .72; lamp.y = lamp.ty = H * .4; } }; measure();
    const ro = new ResizeObserver(measure); ro.observe(box);
    const aim = (e: PointerEvent) => { const b = box.getBoundingClientRect(); lamp.used = true; lamp.tx = e.clientX - b.left - box.clientLeft; lamp.ty = e.clientY - b.top - box.clientTop; };
    const focus = (e: FocusEvent) => { const t = e.target as HTMLElement; if (!t.matches(':focus-visible')) return; const a = t.getBoundingClientRect(), b = box.getBoundingClientRect(); lamp.used = true; lamp.tx = a.left - b.left + Math.min(150, a.width / 2); lamp.ty = a.top - b.top + a.height / 2; };
    box.addEventListener('pointermove', aim); box.addEventListener('pointerdown', aim); box.addEventListener('focusin', focus);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const w = world.current;
      if (w.phase === 'find' || w.phase === 'fix') {
        if (w.read > 0) w.read -= dt; else if (w.left > 0) w.left = Math.max(0, w.left - dt);
        const sec = Math.ceil(w.left), key = (w.read > 0) + ':' + sec; if (key !== shown) { shown = key; setClock({ reading: w.read > 0, sec }); }
      }
      const k = calm ? 1 : 1 - Math.exp(-dt * 16), small = W < 560; lamp.x += (lamp.tx - lamp.x) * k; lamp.y += (lamp.ty - lamp.y) * k;
      const r = (small ? 58 : 84) + w.power * (small ? 5 : 9) + Math.min(w.combo, 6) * (small ? 4 : 8); lamp.r += (r - lamp.r) * k;
      box.style.setProperty('--lx', lamp.x.toFixed(1) + 'px'); box.style.setProperty('--ly', lamp.y.toFixed(1) + 'px'); box.style.setProperty('--lr', lamp.r.toFixed(1) + 'px');

      const h = S * .375, m = S * .5, iw = W - 2 * m, ih = H - 2 * m, L = small ? iw : 2 * (iw + ih);
      const hold = w.phase !== 'find' && w.boost <= 0; w.boost = Math.max(0, w.boost - dt); startled = Math.max(0, startled - dt); turn = Math.max(0, turn - dt);
      let v = 0;
      if (!hold && !(calm && w.boost <= 0)) { if (w.boost > 0) v = 330; else if (startled > 0) v = 210; else if (idle > 0) idle -= dt; else { v = 62; walk -= dt; if (walk <= 0) { walk = 2 + Math.random() * 3; idle = .5 + Math.random(); if (Math.random() < .3) dir = -dir; } } }
      p += v * dir * dt;
      if (small) { if (p < 0) { p = 0; dir = 1; } if (p > L) { p = L; dir = -1; } } else p = ((p % L) + L) % L;
      let x = m + p, y = H - h, target = 0;
      if (!small) {
        if (p < iw) { /* sàn */ } else if (p < iw + ih) { x = W - h; y = H - m - (p - iw); target = -90; } else if (p < 2 * iw + ih) { x = W - m - (p - iw - ih); y = h; target = -180; } else { x = h; y = m + (p - 2 * iw - ih); target = -270; }
      }
      const diff = ((target - rot + 540) % 360) - 180; rot += diff * (calm ? 1 : 1 - Math.exp(-dt * 11));
      if (w.phase === 'find' && lamp.used && startled <= 0 && turn <= 0 && Math.hypot(x - lamp.x, y - lamp.y) < lamp.r) { startled = .9; turn = 2.4; idle = 0; if (!small || (p > 30 && p < L - 30)) dir = -dir; }
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) rotate(${rot.toFixed(1)}deg) scaleX(${dir})`; el.dataset.go = v > 0 ? '1' : '';
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); box.removeEventListener('pointermove', aim); box.removeEventListener('pointerdown', aim); box.removeEventListener('focusin', focus); };
  }, []);

  /* Trên điện thoại, đưa phần cần đọc tiếp vào tầm mắt. */
  useEffect(() => { if (phase !== 'find' && innerWidth < 1000) side.current?.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); }, [phase, hint]);

  const miss = (head: string, text: string) => {
    const left = power - 1; sfx('bad'); setPower(left); setCombo(0); setHint({ head, text });
    if (!reduced()) chamber.current?.animate([0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), 320);
    if (left <= 0) { setMood('laugh'); setPhase('dead'); return; }
    world.current.boost = 1.3; setMood('laugh'); clearTimeout(laughT.current); laughT.current = window.setTimeout(() => setMood(world.current.phase === 'fix' ? 'scared' : 'calm'), 1700);
  };
  const pickLine = (n: number) => {
    if (phase !== 'find' || badLines.includes(n) || n >= bug.code.length) return;
    if (n === bug.bugLine) { sfx('flip'); clearTimeout(laughT.current); world.current.boost = 0; setMood('scared'); setHint(null); setPhase('fix'); return; }
    const bad = [...badLines, n], rest = bug.code.map((_, i) => i).filter((i) => !bad.includes(i)); setBadLines(bad);
    const near = rest.length === 1 ? ` Chỉ còn dòng ${rest[0] + 1} thôi.` : bad.length > 1 ? ` Bọ ở dòng ${[bug.bugLine, shuffle(rest.filter((i) => i !== bug.bugLine))[0]].sort((a, b) => a - b).map((i) => i + 1).join(' hoặc dòng ')}.` : '';
    miss(`Bọ không ở dòng ${n + 1}`, decode(bug.error) + near);
  };
  const pickFix = (n: number) => {
    if (phase !== 'fix' || badFixes.includes(n) || !c.fixes[n]) return;
    if (!c.fixes[n].right) { setBadFixes([...badFixes, n]); miss(`Cách ${'ABC'[n]} chưa sửa được`, badFixes.length ? 'Chỉ còn một cách. Em so nó với dòng cũ xem khác nhau ở đâu.' : decode(bug.error)); return; }
    const wrong = badLines.length + badFixes.length, quick = !wrong && world.current.left > 0, s = stats.current, run = wrong ? 0 : combo + 1;
    s.credit += wrong === 0 ? 1 : wrong === 1 ? .5 : .2; s.caught++; if (!wrong) s.clean++; if (quick) s.fast++; s.best = Math.max(s.best, run);
    clearTimeout(laughT.current); world.current.boost = 0; setCombo(run); setFast(quick ? (power < POWER ? 2 : 1) : 0); if (quick) setPower(Math.min(POWER, power + 1)); setHint(null); setMood('scared'); setPhase('caught'); sfx('good');
    fly(jars.length);
  };
  /** Bọ bay từ khoang máy vào lọ trên kệ. */
  const fly = (slot: number) => {
    const from = bugEl.current!.getBoundingClientRect(), to = shelf.current!.children[slot]?.getBoundingClientRect(), kind = c.kind, put = () => setJars((j) => j.includes(kind) ? j : [...j, kind]);
    if (reduced() || !to) return put();
    const g = bugEl.current!.firstElementChild!.cloneNode(true) as HTMLElement; g.className = 'bh-fly'; const size = bugEl.current!.offsetWidth; g.style.width = size + 'px'; root.current!.append(g);
    const x0 = from.left + from.width / 2, y0 = from.top + from.height / 2, x1 = to.left + to.width / 2, y1 = to.top + 34, pos = (x: number, y: number, r: number, s: number) => ({ transform: `translate(${x - size / 2}px,${y - size * .37}px) rotate(${r}deg) scale(${s})` });
    const a = g.animate([pos(x0, y0, 0, 1), pos((x0 + x1) / 2, Math.min(y0, y1) - 90, 200, 1.35), pos(x1, y1, 360, .55)], { duration: 850, easing: 'cubic-bezier(.4,0,.5,1)' });
    a.onfinish = () => { g.remove(); put(); sfx('tap'); burst(x1, y1); }; a.oncancel = () => g.remove();
  };
  const burst = (x: number, y: number) => {
    if (!root.current) return;
    for (let i = 0; i < 12; i++) { const s = document.createElement('i'); s.className = 'bh-spark'; s.style.background = ['#ffd36e', '#45d0e8', '#f5a08d'][i % 3]; root.current.append(s); const t = i / 12 * Math.PI * 2, d = 40 + Math.random() * 34; s.animate([{ transform: `translate(${x}px,${y}px) scale(1)` }, { transform: `translate(${x + Math.cos(t) * d}px,${y + Math.sin(t) * d}px) scale(0)` }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => s.remove(); }
  };
  const next = () => {
    if (open) return;
    if (phase === 'dead' || at === cases.length - 1) {
      const s = stats.current; if (s.done) return; s.done = true;
      onFinish({ score: Math.min(100, Math.round(s.credit / cases.length * 100 + s.fast * 2)), won: phase === 'caught', lines: [`Em bắt được ${s.caught}/${cases.length} con bọ.`, `${s.clean} vụ em tìm và sửa đúng ngay lần đầu.`, s.best > 1 ? `Chuỗi bắt trúng dài nhất: ${s.best} vụ.` : 'Mẹo: đọc thông báo lỗi trước khi bấm chọn dòng.'] });
      return;
    }
    sfx('tap'); setAt(at + 1); setPhase('find'); setBadLines([]); setBadFixes([]); setHint(null); setMood('calm'); setFast(0);
    if (scrollY > 0) scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  };

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return; const digit = /^[1-9]$/.test(e.key) ? +e.key - 1 : -1, letter = 'abc'.indexOf(e.key.toLowerCase());
    if (phase === 'find' && digit >= 0) return pickLine(digit);
    if (phase === 'fix' && (digit >= 0 || (letter >= 0 && e.key.length === 1))) return pickFix(digit >= 0 ? digit : letter);
    if (!open && e.key === 'Enter' && !(e.target as HTMLElement).closest?.('.bh-next, .game-bar')) { e.preventDefault(); return next(); }
    if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      const all = [...root.current!.querySelectorAll<HTMLElement>(phase === 'find' ? '.bh-line' : '.bh-fix')], i = all.indexOf(document.activeElement as HTMLElement); e.preventDefault();
      all[i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
    }
  };
  useEffect(() => { keys.current = onKey; });
  useEffect(() => { const f = (e: KeyboardEvent) => keys.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const noFocusJump = useCallback((e: React.MouseEvent) => e.preventDefault(), []);

  const fixed = bug.fixes[bug.answer], isErr = /^\w+Error/.test(bug.error), name = SPECIES[c.kind].name, last = at === cases.length - 1;
  const arc = clock.reading ? 1 : clock.sec / BONUS_SEC;
  return <div className="bh" ref={root}>
    <div className="bh-hud">
      <div className="bh-power" role="img" aria-label={`Pin đèn còn ${power} trên ${POWER} vạch`}><Flashlight size={26} aria-hidden /><span>{Array.from({ length: POWER }, (_, i) => <i key={i} className={i < power ? 'on' : ''} />)}</span></div>
      <p className="bh-count">Vụ <b>{at + 1}</b>/{cases.length}</p>
      {combo > 1 && <p className="bh-combo" key={combo}>Chuỗi {combo}</p>}
      <div className={'bh-clock' + (clock.sec === 0 ? ' off' : '')}><span>{clock.reading ? 'Cứ đọc kỹ nhé' : clock.sec > 0 ? <>Thưởng nhanh <b>{clock.sec}</b></> : 'Hết giờ thưởng, em cứ tìm tiếp'}</span>
        <svg viewBox="0 0 40 40" aria-hidden><circle cx="20" cy="20" r="15" /><circle cx="20" cy="20" r="15" className="arc" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - arc} /></svg></div>
    </div>

    <section className="bh-main" aria-label={`Vụ ${at + 1}: ${bug.title}`}>
      <div className="bh-log"><Terminal size={24} aria-hidden /><div><h2>{bug.title}</h2><p className={isErr ? 'mono' : ''}>{bug.error}</p></div></div>
      <div className={'bh-chamber ' + phase} ref={chamber}>
        <div className="bh-light" />
        <ol className="bh-lines" key={at}>{bug.code.map((s, i) => {
          const hit = i === bug.bugLine, solved = !open && hit, bad = badLines.includes(i), code = solved ? fixed : s;
          return <li key={i}><button className={'bh-line' + (bad ? ' bad' : '') + (hit && phase === 'fix' ? ' hit' : '') + (solved ? ' solved' : '')} aria-disabled={phase !== 'find' || bad} aria-label={`Dòng ${i + 1}: ${spoken(code)}${bad ? ', không phải dòng này' : solved ? ', đã sửa' : ''}`} onMouseDown={noFocusJump} onClick={() => pickLine(i)}>
            <span className="no">{i + 1}{bad && <X size={18} strokeWidth={3.5} aria-hidden />}</span><Line code={code} />{solved && <Check size={22} aria-hidden />}</button></li>;
        })}</ol>
        <div className="bh-dark" />
        <div className="bh-bug" ref={bugEl} data-mood={mood} style={phase === 'caught' ? { visibility: 'hidden' } : undefined}><div><Bug kind={c.kind} mood={mood} /></div></div>
      </div>
    </section>

    <aside className="bh-side" ref={side} aria-live="polite">
      {hint && phase !== 'dead' && <div className="bh-hint" key={hint.head}><h3>{hint.head}</h3><p>{hint.text}</p></div>}
      {phase === 'find' && !hint && <div className="bh-say"><Ro mood="think" skin={skin} size={92} /><div><h3>Bọ trốn ở dòng nào?</h3><p>Đọc thông báo của máy, soi từng dòng rồi bấm vào dòng cần sửa.</p></div></div>}
      {phase === 'fix' && <div className="bh-fixes"><h3>Đúng dòng {bug.bugLine + 1} rồi! Sửa thế nào?</h3>
        {c.fixes.map((f, i) => <button key={i} className={'bh-fix' + (badFixes.includes(i) ? ' bad' : '')} aria-disabled={badFixes.includes(i)} aria-label={`Cách ${'ABC'[i]}: ${spoken(f.text)}`} onMouseDown={noFocusJump} onClick={() => pickFix(i)}><b>{'ABC'[i]}</b><Line code={f.text} />{badFixes.includes(i) && <X size={20} aria-hidden />}</button>)}
        {[...bug.fixes, ...bug.code].some((f) => f.startsWith(' ')) && <p className="bh-note">Mỗi chấm mờ ở đầu dòng là một dấu cách.</p>}</div>}
      {!open && <div className="bh-result"><div className="bh-say"><Ro mood={phase === 'caught' ? 'cheer' : 'sad'} skin={skin} size={92} /><div><h3>{phase === 'caught' ? `Nhốt được ${name}!` : 'Đèn hết pin mất rồi'}</h3>{phase === 'caught' ? fast > 0 && <p className="bh-plus">Nhanh và chuẩn: em thêm 2 điểm{fast > 1 && ', đèn thêm 1 vạch pin'}</p> : <p>Bọ ở dòng {bug.bugLine + 1}. Sửa như thế này nhé:</p>}</div></div>
        <div className="bh-swap"><div className="old"><X size={18} aria-label="Dòng cũ" /><Line code={bug.code[bug.bugLine]} /></div><div className="new"><Check size={18} aria-label="Dòng đã sửa" /><Line code={fixed} /></div></div>
        <p className="bh-why">{bug.why}</p>
        <button className="btn bh-next" onClick={next}>{phase === 'dead' || last ? 'Xem kết quả' : 'Vụ tiếp theo'} <ArrowRight size={20} aria-hidden /></button></div>}
    </aside>

    <ol className="bh-shelf" ref={shelf} aria-label="Bộ sưu tập bọ">{cases.map((x, i) => <li key={i}><Jar kind={jars[i] ?? null} /><span>{jars[i] != null ? SPECIES[jars[i]].name : 'Lọ trống'}</span></li>)}</ol>
  </div>;
}
