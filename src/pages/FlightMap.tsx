import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as PE } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Clock, Flame, Lock, LocateFixed, Star } from 'lucide-react';
import type { CourseSummary, LessonDetail, LessonSummary, Me } from '../../shared/types.ts';
import { useApi } from '../lib/api.ts';
import { useMe } from '../lib/session.tsx';
import { sfx } from '../lib/sound.ts';
import { ErrorBox, Loading, Port } from '../ui/kit.tsx';
import { Planet } from '../ui/Planet.tsx';
import { Ro } from '../ui/Ro.tsx';
import '../styles/map.css';

const LOW = 60;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (x: number) => { const v = clamp(x, 0, 1); return v * v * (3 - 2 * v); };

/* ---------- Việc nên làm tiếp ---------- */
interface Next { lesson?: LessonSummary; text: string; to?: string; cta?: string }
const PARTS = [['quizScore', 'ôn tập', 'on-tap'], ['th1', 'thực hành 1', 'thuc-hanh/1'], ['th2', 'thực hành 2', 'thuc-hanh/2']] as const;
const started = (l: LessonSummary) => PARTS.some(([k]) => l[k] != null);
function nextStep(ls: LessonSummary[], staff: boolean, now: number): Next {
  const open = ls.filter((l) => l.open);
  if (staff) return { lesson: open[0], text: 'Mọi bài đều mở với thầy cô. Chọn một hành tinh để xem bài như học sinh.' };
  const doing = open.find((l) => started(l) && !l.done);
  if (doing) {
    const left = PARTS.filter(([k]) => doing[k] == null);
    return { lesson: doing, text: `Em đang làm dở bài ${doing.id}, còn ${left.map((p) => p[1]).join(' và ')}.`, to: `/bai/${doing.id}/${left[0][2]}`, cta: `Làm tiếp bài ${doing.id}` };
  }
  const low = open.filter((l) => l.done && l.score! < LOW).sort((a, b) => a.score! - b.score!)[0];
  if (low) {
    const worst = [...PARTS].sort((a, b) => low[a[0]]! - low[b[0]]!)[0];
    return { lesson: low, text: `Bài ${low.id} mới được ${low.score} điểm. Em thử làm lại phần ${worst[1]} để kéo điểm lên nhé.`, to: `/bai/${low.id}/${worst[2]}`, cta: `Làm lại ${worst[1]}` };
  }
  const fresh = open.find((l) => !l.done);
  if (fresh) return { lesson: fresh, text: `Chặng tiếp theo là bài ${fresh.id}: ${fresh.title}.`, to: `/bai/${fresh.id}`, cta: `Bắt đầu bài ${fresh.id}` };
  const soon = ls.filter((l) => !l.open && l.opensAt).sort((a, b) => a.opensAt!.localeCompare(b.opensAt!))[0];
  const wait = soon ? ` Bài ${soon.id} mở sau ${left(soon.opensAt!, now)}.` : '';
  if (open.length) return { lesson: open.at(-1), text: `Em đã xong mọi bài đang mở, giỏi quá!${wait}`, to: '/tro-choi', cta: 'Chơi ôn bài' };
  return { text: soon ? `Tàu đang chờ lệnh cất cánh.${wait}` : 'Chưa có bài nào mở. Em đợi thầy cô mở bài đầu tiên nhé.' };
}
/** Thời gian còn lại, đọc được ngay: "2 ngày 5 giờ", "3 giờ 20 phút", "12 phút". */
function left(at: string, now: number) {
  const m = Math.max(1, Math.ceil((new Date(at).getTime() - now) / 60000)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24;
  if (d) return `${d} ngày${h ? ` ${h} giờ` : ''}`;
  return h ? `${h} giờ${m % 60 ? ` ${m % 60} phút` : ''}` : `${m} phút`;
}
const when = (at: string) => { const d = new Date(at); return `${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}, ${d.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' }).toLowerCase()}`; };

/* ---------- Hình học đường bay: nút 0 là bệ phóng, nút i là bài thứ i ---------- */
interface Pt { x: number; y: number }
interface Geo { w: number; h: number; size: number; vert: boolean; nodes: Pt[]; segs: [Pt, Pt, Pt, Pt][] }
const YS = [.46, .3, .55, .36, .6, .29, .5, .31, .58, .4], XS = [.27, .72, .29, .74, .26, .7, .28, .73, .27, .71];
function plot(n: number, vw: number, vh: number, vert: boolean): Geo {
  const nodes: Pt[] = []; let w = vw, h = vh, size = 104;
  if (vert) {
    const gap = 212; h = Math.max(vh, 190 + n * gap + 130); nodes.push({ x: vw / 2, y: h - 128 });
    for (let i = 0; i < n; i++) nodes.push({ x: vw * XS[i % 10], y: h - 190 - (i + .62) * gap });
  } else {
    size = clamp(vh * .2, 84, 152); const gap = clamp(vw * .26, 270, 390); nodes.push({ x: 190, y: vh - 172 });
    for (let i = 0; i < n; i++) nodes.push({ x: 190 + gap * (i + .95), y: vh * YS[i % 10] });
    w = Math.max(vw, nodes[n].x + vw * .32);
  }
  const segs = nodes.slice(1).map((b, i): [Pt, Pt, Pt, Pt] => {
    const a = nodes[i];
    if (vert) { const k = (a.y - b.y) * .55; return [a, { x: a.x, y: a.y - k }, { x: b.x, y: b.y + k }, b]; }
    const k = (b.x - a.x) * .5; return [a, i ? { x: a.x + k, y: a.y } : { x: a.x, y: b.y + 40 }, { x: b.x - k, y: b.y }, b];
  });
  return { w, h, size, vert, nodes, segs };
}
const pathOf = (g: Geo) => g.segs.map(([a, b, c, d], i) => `${i ? '' : `M${a.x} ${a.y}`}C${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`).join('');
function along(g: Geo, t: number) {
  const i = clamp(Math.floor(t), 0, g.segs.length - 1), f = t - i, u = 1 - f, [a, b, c, d] = g.segs[i];
  const at = (k: 'x' | 'y') => u * u * u * a[k] + 3 * u * u * f * b[k] + 3 * u * f * f * c[k] + f * f * f * d[k];
  const dv = (k: 'x' | 'y') => 3 * u * u * (b[k] - a[k]) + 6 * u * f * (c[k] - b[k]) + 3 * f * f * (d[k] - c[k]);
  return { x: at('x'), y: at('y'), dx: dv('x'), dy: dv('y') };
}
/** Chỗ tàu đậu cạnh hành tinh, không che tên bài. */
function dock(g: Geo, i: number): Pt {
  if (!i) return { x: 0, y: 0 };
  return g.vert ? { x: (g.nodes[i].x < g.w / 2 ? 1 : -1) * g.size * .5, y: -g.size * .78 } : { x: g.size * .56, y: -g.size * .66 };
}

/* ---------- Trời sao: ba lớp trôi lệch tốc độ, mỗi lớp là một ô lặp vô hạn ---------- */
const TILE = 900;
const LAYERS = ([[70, 1.1, '#7f97c9', .06, 0], [30, 1.9, '#c9dcfa', .16, 0], [7, 8, '#FFD36E', .3, 1]] as const).map(([n, r, c, k, spark], s) => {
  let seed = 7 + s * 101; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dots = Array.from({ length: n }, () => { const x = 12 + rnd() * (TILE - 24), y = 12 + rnd() * (TILE - 24), q = r * (.6 + rnd() * .7);
    return spark ? `<path d='M${x} ${y - q}l${q * .28} ${q * .72} ${q * .72} ${q * .28} ${-q * .72} ${q * .28} ${-q * .28} ${q * .72} ${-q * .28} ${-q * .72} ${-q * .72} ${-q * .28} ${q * .72} ${-q * .28}z'/>` : `<circle cx='${x}' cy='${y}' r='${q}'/>`; }).join('');
  return { k, bg: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${TILE}' height='${TILE}' fill='${c}'>${dots}</svg>`)}")` };
});

export default function FlightMap() {
  const me = useMe(), { course } = useParams(), courses = useApi<CourseSummary[]>('/courses'), all = useApi<LessonSummary[]>('/lessons');
  const { reload } = all, error = all.error ?? courses.error, info = courses.data?.find((c) => c.id === Number(course)), data = useMemo(() => all.data?.filter((l) => l.course === Number(course)), [all.data, course]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t); }, []);
  const due = !!data?.some((l) => !l.open && l.opensAt && new Date(l.opensAt).getTime() <= now);
  useEffect(() => { if (due) reload(); }, [due, now, reload]);
  const again = () => { courses.reload(); reload(); };
  if (!data || !courses.data) return <div className="mp on-deep">{error ? <div className="mp-msg"><ErrorBox message={error} onRetry={again} /></div> : <Loading label="Đang mở bản đồ bay" />}</div>;
  if (!info?.open || !data.length) return <div className="mp on-deep"><div className="mp-msg"><Ro mood="sleep" skin={me.skin} size={150} /><h1>{!info ? 'Không có khóa này' : !info.open ? `${info.name} chưa mở` : `${info.name} đang được soạn`}</h1><p>{!info ? 'Em quay về trang khóa học để chọn lại nhé.' : !info.open ? 'Thầy cô sẽ mở khi em học tới khóa này.' : 'Khi có bài học, các hành tinh sẽ hiện ra ở đây.'}</p><Link className="btn" to="/">Chọn khóa khác</Link></div></div>;
  return <Journey key={info.id} course={info} lessons={data} me={me} now={now} />;
}

function Journey({ course, lessons, me, now }: { course: CourseSummary; lessons: LessonSummary[]; me: Me; now: number }) {
  const staff = me.role !== 'student', n = lessons.length;
  const next = nextStep(lessons, staff, now);
  const home = next.lesson ? lessons.indexOf(next.lesson) + 1 : 0; // nút tàu đậu khi vào trang
  const flown = Math.max(0, ...lessons.map((l, i) => started(l) ? i + 1 : 0));
  // Bài mới tinh nhưng đã trả lời vài câu ôn tập: nói rõ em dừng ở câu mấy.
  const { data: detail } = useApi<LessonDetail>(!staff && next.lesson && next.lesson.quizScore == null ? `/lessons/${next.lesson.id}` : null);
  if (detail && detail.id === next.lesson?.id && detail.quizAnswered > 0 && detail.quizScore == null) { next.text = `Em đang ôn tập dở bài ${detail.id}: đã trả lời ${detail.quizAnswered} trên ${detail.quizTotal} câu.`; next.to = `/bai/${detail.id}/on-tap`; next.cta = `Làm tiếp bài ${detail.id}`; }

  const view = useRef<HTMLDivElement>(null), ship = useRef<HTMLDivElement>(null), clip = useRef<SVGRectElement>(null), sky = useRef<HTMLDivElement>(null), btns = useRef<(HTMLButtonElement | null)[]>([]);
  const [box, setBox] = useState<{ w: number; h: number; vert: boolean }>();
  const geo = useMemo(() => box && plot(n, box.w, box.h, box.vert), [box, n]);
  const at = useRef(Math.max(0, home - 1)), cursor = useRef(home), lit = useRef(flown), raf = useRef(0), glideRaf = useRef(0), intro = useRef(false);
  const [flying, setFlying] = useState(false), [away, setAway] = useState(false), [open, setOpen] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = view.current!; const read = () => setBox((o) => { const v = { w: el.clientWidth, h: el.clientHeight, vert: matchMedia('(max-width: 760px)').matches }; return o && o.w === v.w && o.h === v.h && o.vert === v.vert ? o : v; });
    read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect();
  }, []);

  /* Tàu và vệt bay vẽ thẳng vào DOM để không render lại mỗi khung hình */
  // Độ lệch và góc nghiêng của tàu so với đường bay; đổi hướng giữa chừng thì bay tiếp từ đúng chỗ đang ở.
  const pose = useRef({ x: 0, y: 0, a: 0 }), start = useRef(pose.current);
  const place = useCallback((g: Geo, t: number, from = t, to = t) => {
    const p = along(g, t), dA = Math.abs(t - from), dB = Math.abs(t - to), leaving = dA < dB, w = 1 - smooth(Math.min(dA, dB) / .3), o = leaving ? start.current : { ...dock(g, to), a: 0 };
    let deg = Math.atan2(p.dy, p.dx) * 180 / Math.PI + 90 + (to < from ? 180 : 0); deg = ((deg + 540) % 360) - 180;
    const v = pose.current = { x: o.x * w, y: o.y * w, a: (deg - 38) * (1 - w) + o.a * w };
    ship.current!.style.transform = `translate(${p.x + v.x}px, ${p.y + v.y}px) translate(-50%, -50%) rotate(${v.a}deg)`;
    const l = along(g, clamp(lit.current, 0, n)), c = clip.current!;
    if (g.vert) { c.setAttribute('y', String(l.y)); c.setAttribute('height', String(g.h - l.y)); c.setAttribute('width', String(g.w)); } else { c.setAttribute('y', '0'); c.setAttribute('height', String(g.h)); c.setAttribute('width', String(l.x)); }
  }, [n]);
  const stopGlide = () => cancelAnimationFrame(glideRaf.current);
  const aim = useRef(0);
  const glide = useCallback((to: number) => {
    const el = view.current!, k = geo!.vert ? 'scrollTop' : 'scrollLeft'; aim.current = clamp(to, 0, geo!.vert ? geo!.h - el.clientHeight : geo!.w - el.clientWidth);
    stopGlide(); if (calm()) { el[k] = aim.current; return; }
    let pos = el[k], last = performance.now();
    const step = (ts: number) => { const dt = clamp(ts - last, 0, 50); last = ts; pos += (aim.current - pos) * (1 - Math.exp(-dt / 130)); const end = Math.abs(aim.current - pos) < .6; el[k] = end ? aim.current : pos; if (!end) glideRaf.current = requestAnimationFrame(step); };
    glideRaf.current = requestAnimationFrame(step);
  }, [geo]);
  const centre = useCallback((i: number) => { const p = geo!.nodes[i], el = view.current!; return geo!.vert ? p.y - el.clientHeight * .52 : p.x - el.clientWidth * .46; }, [geo]);

  const fly = useCallback((to: number, then?: () => void, ms = 0) => {
    const g = geo!, from = at.current; cancelAnimationFrame(raf.current); cursor.current = to;
    const land = () => { at.current = to; lit.current = Math.max(flown, home); place(g, to); setFlying(false); then?.(); };
    if (from === to || calm()) { land(); return; }
    start.current = pose.current; setFlying(true); const t0 = performance.now(), dur = ms || clamp(620 + Math.abs(to - from) * 130, 700, 1200);
    const step = (ts: number) => { const f = clamp((ts - t0) / dur, 0, 1), t = from + (to - from) * smooth(f); at.current = t; if (ms) lit.current = Math.max(flown, t); if (f >= 1) { land(); return; } place(g, t, from, to); raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  }, [geo, flown, home, place]);

  const paint = useCallback(() => {
    const el = view.current, g = geo; if (!el || !g) return; const s = g.vert ? el.scrollTop : el.scrollLeft;
    sky.current!.querySelectorAll<HTMLElement>('[data-k]').forEach((d) => { const v = s * Number(d.dataset.k), o = d.dataset.free ? v : ((v % TILE) + TILE) % TILE; d.style.transform = g.vert ? `translate3d(0, ${-o}px, 0)` : `translate3d(${-o}px, 0, 0)`; });
    const p = along(g, at.current), q = g.vert ? p.y - s : p.x - s, max = g.vert ? el.clientHeight : el.clientWidth; setAway(q < 0 || q > max);
  }, [geo]);

  // Vào trang: đứng sẵn ở bài cần làm, tàu bay nốt chặng cuối. Đổi cỡ màn hình: đặt lại tàu, không bay lại.
  useLayoutEffect(() => {
    if (!geo) return; const el = view.current!; stopGlide(); el[geo.vert ? 'scrollTop' : 'scrollLeft'] = centre(cursor.current);
    let wait = 0;
    if (!intro.current && !calm()) { at.current = Math.max(0, home - 1); place(geo, at.current); if (home) wait = window.setTimeout(() => { intro.current = true; fly(home, undefined, 1500); }, 350); }
    else { cancelAnimationFrame(raf.current); intro.current = true; at.current = lessons[cursor.current - 1]?.open ? cursor.current : home; lit.current = Math.max(flown, home); place(geo, at.current); setFlying(false); }
    paint(); return () => { clearTimeout(wait); cancelAnimationFrame(raf.current); stopGlide(); };
  }, [geo]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Cuộn chuột dọc thành bay ngang */
  useEffect(() => {
    const el = view.current!; if (!geo || geo.vert) return; let until = 0;
    const f = (e: WheelEvent) => { if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { stopGlide(); return; } e.preventDefault(); const t = performance.now(), base = t < until ? aim.current : el.scrollLeft; until = t + 400; glide(base + e.deltaY * (e.deltaMode ? 32 : 1.3)); };
    el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f);
  }, [geo, glide]);

  /* Kéo bằng chuột; ngón tay dùng cuộn sẵn có của máy */
  const drag = useRef<{ x: number; s: number; moved: boolean; v: number; t: number } | null>(null), dragged = useRef(false);
  const pos = (e: PE) => geo?.vert ? e.clientY : e.clientX;
  const down = (e: PE) => { stopGlide(); dragged.current = false; if (e.pointerType !== 'mouse' || e.button || !geo) return; drag.current = { x: pos(e), s: geo.vert ? view.current!.scrollTop : view.current!.scrollLeft, moved: false, v: 0, t: e.timeStamp }; };
  const move = (e: PE) => {
    const d = drag.current, el = view.current!; if (!d) return; const dx = pos(e) - d.x; if (!d.moved && Math.abs(dx) < 6) return;
    if (!d.moved) { d.moved = dragged.current = true; el.setPointerCapture(e.pointerId); el.classList.add('drag'); }
    const k = geo!.vert ? 'scrollTop' : 'scrollLeft', old = el[k]; el[k] = d.s - dx; d.v = d.v * .6 + (el[k] - old) / Math.max(1, e.timeStamp - d.t) * .4; d.t = e.timeStamp;
  };
  const up = (e: PE) => { const d = drag.current, el = view.current!; drag.current = null; if (!d?.moved) return; el.classList.remove('drag'); if (e.timeStamp - d.t < 80) glide((geo!.vert ? el.scrollTop : el.scrollLeft) + d.v * 260); };

  const pick = (i: number) => {
    if (dragged.current) { dragged.current = false; return; } sfx('tap'); glide(centre(i));
    if (!lessons[i - 1].open || at.current === i) { cursor.current = i; setOpen(i); } else { sfx('launch'); fly(i, () => setOpen(i)); }
  };
  const step = useCallback((d: number) => { const i = clamp((cursor.current || 0) + d, 1, n); cursor.current = i; glide(centre(i)); if (lessons[i - 1].open) fly(i); return i; }, [n, glide, centre, fly, lessons]);
  useEffect(() => {
    if (!geo || open) return;
    const f = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest('input, textarea, select, .rail')) return;
      const [fw, bk] = geo.vert ? ['ArrowUp', 'ArrowDown'] : ['ArrowRight', 'ArrowLeft'], d = e.key === fw ? 1 : e.key === bk ? -1 : e.key === 'Home' ? -n : e.key === 'End' ? n : 0;
      if (!d) return; e.preventDefault(); const k = btns.current.indexOf(document.activeElement as HTMLButtonElement); if (k >= 0) cursor.current = k + 1; btns.current[step(d) - 1]?.focus({ preventScroll: true });
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, [geo, open, step, n]);

  const d = geo && pathOf(geo), cur = open ? lessons[open - 1] : null;
  return <div className="mp on-deep">
    <div className="mp-sky" ref={sky} aria-hidden>
      {LAYERS.slice(0, 2).map((l) => <i key={l.k} data-k={l.k} style={{ backgroundImage: l.bg }} />)}
      <svg className="mp-far" data-k=".34" data-free="1" width="3600" height="2400"><g fill="#0a1a3c"><circle cx="1180" cy="760" r="330" /><circle cx="260" cy="1500" r="230" /><circle cx="2350" cy="120" r="270" /></g><g fill="none" stroke="#0a1a3c" strokeWidth="26"><circle cx="1180" cy="760" r="400" /><circle cx="260" cy="1500" r="290" /></g></svg>
      <i data-k={LAYERS[2].k} style={{ backgroundImage: LAYERS[2].bg }} />
    </div>
    <header className="mp-top">
      <div><Link className="mp-course" to="/"><ChevronLeft size={20} aria-hidden />{course.name}<span className="sr">, đổi khóa</span></Link><h1>{staff ? 'Xin chào' : 'Chào'} {me.name.trim().split(/\s+/).at(-1)}!</h1></div>
      {!staff && <ul className="mp-stats">
        <li><Star size={22} fill="#FFD36E" color="#FFD36E" aria-hidden /><b>{me.stars}</b> sao</li>
        <li><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d="M13 1 21 9 16 23 4 17 3 7Z" fill="#45D0E8" /><path d="M13 1 11 12 3 7Z" fill="#BFEBF5" /><path d="M11 12 21 9 16 23Z" fill="#1F9DB6" /></svg><b>{me.coins}</b> mảnh sao</li>
        <li><Flame size={22} fill={me.streak ? '#F5A08D' : 'none'} color="#F5A08D" aria-hidden /><b>{me.streak}</b> ngày liền</li>
      </ul>}
      <div className="mp-next"><p>{next.text}</p>{next.to && <Link className="btn" to={next.to}>{next.cta}</Link>}</div>
    </header>
    <div className="mp-stage">
      <div className="mp-view" ref={view} onScroll={paint} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDragStart={(e) => e.preventDefault()}>
        {geo && <div className={'mp-world' + (geo.vert ? ' vert' : '')} style={{ width: geo.w, height: geo.h, '--s': geo.size + 'px' } as CSSProperties}>
          <svg className="mp-line" width={geo.w} height={geo.h} aria-hidden>
            <defs><clipPath id="mp-lit"><rect ref={clip} x="0" y="0" width="0" height="0" /></clipPath></defs>
            <Pad x={geo.nodes[0].x} y={geo.nodes[0].y} wide={geo.vert ? geo.w : 0} />
            <path d={d} className="ahead" /><path d={d} className="lit" clipPath="url(#mp-lit)" />
          </svg>
          <ol aria-label="Các bài học">{lessons.map((l, i) => { const p = geo.nodes[i + 1]; return <li key={l.id} style={{ left: p.x, top: p.y }} className={geo.vert ? (p.x < geo.w / 2 ? 'lab-r' : 'lab-l') : ''}>
            <button ref={(b) => { btns.current[i] = b; }} className={'mp-planet' + (l.open ? '' : ' locked')} onClick={() => pick(i + 1)} aria-haspopup="dialog">
              <Orbit l={l} staff={staff} /><Planet id={l.id} size={geo.size} locked={!l.open} /><span className="mp-no"><span className="sr">Bài </span>{l.id}</span>
              <span className="mp-label"><strong>{l.title}</strong><State l={l} now={now} staff={staff} /></span>
            </button></li>; })}</ol>
          <div className="mp-ship" ref={ship} aria-hidden><Ro mood={flying ? 'fly' : 'hi'} skin={me.skin} size={Math.max(66, geo.size * .62)} /></div>
        </div>}
      </div>
      {away && <button className="mp-back" onClick={() => glide(centre(Math.round(at.current)))}><LocateFixed size={20} aria-hidden />Về chỗ tàu</button>}
      <div className="mp-arrows"><button aria-label="Lùi về bài trước" onClick={() => step(-1)}><ChevronLeft /></button><button aria-label="Tới bài sau" onClick={() => step(1)}><ChevronRight /></button></div>
    </div>
    {cur && <Window key={cur.id} l={cur} now={now} staff={staff} onClose={() => { const i = open!; setOpen(null); setTimeout(() => btns.current[i - 1]?.focus({ preventScroll: true })); }} />}
  </div>;
}

/** Quỹ đạo ba cung: ôn tập, thực hành 1, thực hành 2. Làm xong phần nào, cung đó sáng. */
function Orbit({ l, staff }: { l: LessonSummary; staff: boolean }) {
  const r = 74, c = 2 * Math.PI * r, seg = c / 3 - 13;
  return <svg className="mp-orbit" viewBox="0 0 160 160" aria-hidden>{!l.open || staff ? <circle cx="80" cy="80" r={r} strokeWidth="3" strokeDasharray={l.open ? undefined : '3 10'} /> : PARTS.map(([k], i) => <circle key={k} cx="80" cy="80" r={r} className={l[k] != null ? 'on' : ''} strokeDasharray={`${seg} ${c}`} transform={`rotate(${-90 + i * 120 + 5} 80 80)`} />)}</svg>;
}
function State({ l, now, staff }: { l: LessonSummary; now: number; staff: boolean }) {
  if (!l.open) return l.opensAt ? <span className="mp-state soon"><Clock size={17} aria-hidden />Mở sau {left(l.opensAt, now)}</span> : <span className="mp-state"><Lock size={16} aria-hidden />Chưa mở</span>;
  if (staff) return null;
  return <span className="mp-state">{l.score != null ? <span><b>{l.score}</b> điểm</span> : <span>{l.quizGoing ? 'Đang làm' : 'Chưa làm'}</span>}{l.gameStars > 0 && <span className="mp-gs"><Star size={16} fill="#FFD36E" color="#FFD36E" aria-hidden /><b>{l.gameStars}</b><span className="sr"> sao trò chơi</span></span>}</span>;
}
function Window({ l, now, staff, onClose }: { l: LessonSummary; now: number; staff: boolean; onClose: () => void }) {
  const go = useRef<HTMLAnchorElement>(null); useEffect(() => { go.current?.focus({ preventScroll: true }); }, []);
  return <Port title={<><span className="mp-wno">Bài {l.id}</span>{l.title}</>} onClose={onClose}>
    <div className={"mp-wplanet" + (l.open ? "" : " dim")}><Planet id={l.id} size={l.open && !staff ? 118 : 170} locked={!l.open} /></div>
    <p className="mp-tag">{l.tagline}</p>
    {!l.open ? <p className="mp-locked">{l.opensAt ? <><b>Mở sau {left(l.opensAt, now)}</b>Lúc {when(l.opensAt)}</> : <><b>Bài này chưa mở</b>Thầy cô sẽ mở khi tới buổi học.</>}</p>
      : <>{!staff && <><dl className="mp-dials"><Dial name="Ôn tập" v={l.quizScore} going={l.quizGoing} /><Dial name="Thực hành 1" v={l.th1} /><Dial name="Thực hành 2" v={l.th2} /></dl>
        {l.gameStars > 0 && <p className="mp-wstars"><Star size={18} fill="#FFD36E" color="#FFD36E" aria-hidden />{l.gameStars} sao trò chơi</p>}</>}
        <Link ref={go} className="btn" to={`/bai/${l.id}`}>Vào bài</Link></>}
  </Port>;
}
function Dial({ name, v, going }: { name: string; v: number | null; going?: boolean }) {
  const c = 2 * Math.PI * 28, tone = v == null ? '' : v >= 80 ? '#8FE0C4' : v >= 50 ? '#FFD36E' : '#F5A08D';
  return <div><dt>{name}</dt><dd><svg viewBox="0 0 68 68" aria-hidden><circle cx="34" cy="34" r="28" stroke="#2a4684" />{v != null && v > 0 && <circle cx="34" cy="34" r="28" stroke={tone} strokeDasharray={`${c * v / 100} ${c}`} transform="rotate(-90 34 34)" />}</svg>{v == null ? <span className="none">{going ? 'Đang làm' : 'Chưa làm'}</span> : <b>{v}</b>}</dd></div>;
}
/** Trái đất và bệ phóng, chỗ hành trình bắt đầu. */
function Pad({ x, y, wide }: { x: number; y: number; wide: number }) {
  const R = wide ? 520 : 900, top = y + 62;
  return <g><circle cx={wide ? x : x - 90} cy={top + R - (wide ? 0 : 4)} r={R} fill="#1B7F99" /><circle cx={wide ? x : x - 90} cy={top + R + 34} r={R} fill="#14607a" />
    <g transform={`translate(${x} ${y})${wide ? ' scale(-1 1)' : ''}`}><path d="M-58 70V-62h10V70ZM-30 70V-62h10V70Z" fill="#E8694F" /><path d="m-53-52 28 26m0 6-28 26m0 6 28 26m0 6-28 22" stroke="#E8694F" strokeWidth="6" fill="none" /><path d="M-58-66h44v9h-44Z" fill="#F5A08D" /><path d="M-48 56h96l14 18H-62Z" fill="#BFEBF5" /><path d="M-62 74H62v12H-62Z" fill="#14295A" /></g>
  </g>;
}
