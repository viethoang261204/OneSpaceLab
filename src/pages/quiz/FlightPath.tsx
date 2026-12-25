import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { Planet } from '../../ui/Planet.tsx';
import { Ro } from '../../ui/Ro.tsx';
import type { RoMood } from '../../ui/Ro.tsx';

const WIDE = '(min-width: 1000px)';
function useWide() {
  const [w, set] = useState(() => matchMedia(WIDE).matches);
  useEffect(() => { const m = matchMedia(WIDE), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return w;
}
type Pt = [number, number];
/** Đường cong mềm đi qua mọi trạm (Catmull-Rom). */
const curve = (p: Pt[]) => p.slice(1).reduce((d, b, i) => {
  const a = p[i], z = p[i - 1] ?? a, c = p[i + 2] ?? b; return d + `C${a[0] + (b[0] - z[0]) / 6} ${a[1] + (b[1] - z[1]) / 6} ${b[0] - (c[0] - a[0]) / 6} ${b[1] - (c[1] - a[1]) / 6} ${b[0]} ${b[1]}`;
}, `M${p[0][0]} ${p[0][1]}`);

/** Tiến độ là chuyến bay của Rô: màn hình rộng thì bay lên hành tinh, điện thoại thì bay ngang. */
export function FlightPath({ marks, open, view, ship, partTwo, mood, combo, skin, lessonId, onPick }: {
  marks: (boolean | null)[]; open: number; view: number; ship: number; partTwo: number; mood: RoMood; combo: number; skin: string; lessonId: number; onPick: (i: number) => void;
}) {
  const wide = useWide(), n = marks.length, box = useRef<HTMLDivElement>(null), scroll = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Pt>([360, 760]);
  useLayoutEffect(() => { const el = box.current!, f = () => setSize([el.clientWidth, el.clientHeight]); f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect(); }, [wide]);
  const [w, h] = size, gap = 60;
  const pts: Pt[] = marks.map((_, i) => wide ? [w * (.5 + .23 * Math.sin(i * .95 + .4)), h - 58 - i * (h - 58 - 212) / (n - 1)] : [44 + i * gap, 102 + 12 * Math.sin(i * 1.05)]);
  const planet: Pt = wide ? [w / 2, 88] : [44 + n * gap + 34, 84]; const all = [...pts, planet];
  const s = Math.min(ship, n), [sx, sy] = all[s];
  const ro: Pt = wide ? s === n ? [sx, sy - 6] : [sx + (sx > w / 2 ? -66 : 66), sy - 4] : s === n ? [sx, sy - 6] : [sx, sy - 52];
  useEffect(() => { if (!wide) scroll.current?.scrollTo({ left: all[Math.min(view, n)][0] - scroll.current.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [view, wide]);
  return <div className={'qz-path' + (wide ? ' wide' : '')} ref={scroll}><div className="qz-track" ref={box} style={wide ? undefined : { width: 44 + n * gap + 100 }}>
    <span className="qz-planet" style={{ left: planet[0], top: planet[1] }}><Planet id={lessonId} size={wide ? 148 : 76} /></span>
    <svg className="qz-line" aria-hidden width={w} height={h}><path className="todo" d={curve(all)} />{s > 0 && <path className="done" d={curve(all.slice(0, s + 1))} />}</svg>
    {[0, partTwo].map((i, k) => i >= 0 && <span key={k} className="qz-part" style={wide ? { left: pts[i][0] > w / 2 ? 14 : undefined, right: pts[i][0] > w / 2 ? undefined : 14, top: pts[i][1] + (k ? 14 : 12) } : { left: pts[i][0] - 20, top: 126 }}>Phần {k + 1}</span>)}
    <ol aria-label="Các câu hỏi">{marks.map((m, i) => <li key={i} style={{ left: pts[i][0], top: pts[i][1] }}>
      <button type="button" className={'qz-stop' + (m === true ? ' ok' : m === false ? ' bad' : i === open ? ' now' : '')} aria-current={view === i ? 'step' : undefined} disabled={i > open} onClick={() => onPick(i)}
        aria-label={`Câu ${i + 1}, ${m === true ? 'đúng' : m === false ? 'chưa đúng' : i === open ? 'đang làm' : 'chưa tới'}`}>{m === true ? <Star size={19} fill="#0a1a3c" color="#0a1a3c" /> : i + 1}</button></li>)}</ol>
    <span className="qz-ro" style={{ transform: `translate(${ro[0]}px, ${ro[1]}px) translate(-50%, -50%)` }}><Ro mood={mood} skin={skin} size={wide ? 78 : 54} />{combo > 1 && <b key={combo}>x{combo}</b>}</span>
  </div></div>;
}
