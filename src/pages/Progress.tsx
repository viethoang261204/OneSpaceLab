import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, ChevronLeft } from 'lucide-react';
import { noOf, partDone } from '../../shared/catalog.ts';
import type { CourseProgress, LessonProgress, StudentProgress } from '../../shared/types.ts';
import { useApi } from '../lib/api.ts';
import { ErrorBox, Loading } from '../ui/kit.tsx';
import { Planet } from '../ui/Planet.tsx';
import { ago, reviewUrl } from './teacher/data.ts';
import '../styles/progress.css';

/** Thầy cô xem tiến độ của một học sinh. Màn của chính học sinh là MyProgress.tsx. */
export default function Progress() {
  const { student } = useParams(), [q] = useSearchParams(), { data: p, error, reload } = useApi<StudentProgress>(`/teacher/students/${student}/progress`), [pick, setPick] = useState(0);
  if (!p) return error ? <div className="page"><ErrorBox message={error} onRetry={reload} /></div> : <Loading label="Đang tải tiến độ" />;
  const c = p.courses.find((x) => x.id === pick) ?? p.courses[0], who = 'Em ấy';
  return <div className="page td"><header className="page-head"><div>
    <Link className="td-back" to={'/giang-vien?muc=tien-do' + (q.get('lop') ? '&lop=' + q.get('lop') : '')}><ChevronLeft size={18} aria-hidden />Tiến độ cả lớp</Link>
    <h1>{p.name}</h1><p>{c.name}. Học lần cuối: {ago(p.lastActive).toLowerCase()}</p></div>
    {p.courses.length > 1 && <label className="td-pick"><span>Khóa</span><select className="input" value={c.id} onChange={(e) => setPick(Number(e.target.value))}>{p.courses.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}</header>
    <section className="panel td-top" aria-label="Tổng quan">
      <div className="td-big"><p><strong>{c.percent}%</strong> khóa học</p><Bar v={c.percent} /><p className="td-soft">{c.done} trên {c.total} phần đã xong</p></div>
      <dl><div><dt>Bài xong trọn vẹn</dt><dd>{c.lessonsDone}/{c.lessons}</dd></div><div><dt>Điểm trung bình</dt><dd>{c.score ?? '–'}</dd></div><div><dt>7 ngày qua</dt><dd>{c.week ? `+${c.week} phần` : 'Chưa có'}</dd></div><div><dt>Ngày học trong tuần</dt><dd>{p.daysWeek}/7</dd></div></dl>
    </section>
    <section className="panel" aria-labelledby="td-c"><h2 id="td-c">Tiến độ qua 8 tuần</h2><p className="td-soft">{trend(c, who)}</p><Chart c={c} /></section>
    <section className="panel" aria-labelledby="td-b"><h2 id="td-b">Từng bài</h2>{p.gain != null && p.gain > 0 && <p className="td-soft">Làm lại ôn tập tăng trung bình {p.gain} điểm mỗi bài.</p>}
      <ul className="td-list">{p.lessons.filter((l) => l.course === c.id).map((l) => <Row key={l.id} l={l} to={reviewUrl(p.id, l.id)} />)}</ul></section>
  </div>;
}
export function Bar({ v }: { v: number }) { return <span className="td-bar" role="img" aria-label={`Tiến độ ${v}%`}><i style={{ width: v + '%' }} /></span>; }
function trend(c: CourseProgress, who: string) {
  if (!c.done) return `${who} chưa xong phần nào.`;
  if (c.done === c.total) return `${who} đã xong cả khóa.`;
  return c.week ? `${who} xong thêm ${c.week} phần trong 7 ngày qua.` : `${who} chưa xong thêm phần nào trong 7 ngày qua.`;
}
const PARTS = [['quiz', 'Ôn tập'], ['th1', 'Thực hành 1'], ['th2', 'Thực hành 2']] as const;
function Row({ l, to }: { l: LessonProgress; to: string }) {
  const n = PARTS.filter(([k]) => partDone(k, l[k])).length, begun = PARTS.some(([k]) => l[k] != null);
  return <li><Link to={to}><Planet id={l.id} size={44} /><span className="td-name"><b>Bài {noOf(l.id)}: {l.title}</b><small>{n === 3 ? 'Đã xong' : begun ? `Xong ${n}/3 phần` : 'Chưa làm'}</small></span>
    {PARTS.map(([k, name]) => <span key={k} className={'td-part' + (l[k] == null ? ' no' : '')}><small>{name}</small><b>{l[k] ?? '–'}</b>{k !== 'quiz' && l[k] != null && !partDone(k, l[k]) && <small>chưa đạt hết</small>}{k === 'quiz' && l.quizFirst != null && l.quiz! > l.quizFirst && <small>lần đầu {l.quizFirst}</small>}</span>)}
    <ArrowRight className="td-go" size={18} aria-hidden /></Link></li>;
}

/** Xoay ngang máy hoặc kéo cửa sổ thì biểu đồ đổi cỡ theo, chữ không bị thu nhỏ. */
function useNarrow() {
  const q = '(max-width: 760px)', [is, set] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return is;
}
const H = 230, L = 46, R = 58, T = 22, B = 34;
function Chart({ c }: { c: CourseProgress }) {
  const narrow = useNarrow(), W = narrow ? 360 : 720, [on, setOn] = useState<number | null>(null), last = c.weeks.length - 1, x = (i: number) => L + i / last * (W - L - R), y = (v: number) => T + (1 - v / 100) * (H - T - B);
  const day = (i: number) => new Date(Date.now() - (last - i) * 7 * 864e5).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' }), label = (i: number) => i === last ? 'Hôm nay' : day(i);
  const line = c.weeks.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('');
  return <figure className="td-chart"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={'Tiến độ theo tuần: ' + c.weeks.map((v, i) => `${label(i)} ${v}%`).join(', ')} onPointerLeave={() => setOn(null)}>
    {[0, 50, 100].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="td-grid" /><text x={L - 10} y={y(v) + 5} textAnchor="end">{v}%</text></g>)}
    {c.weeks.map((_, i) => ((last - i) % (W < 500 ? 3 : 2) === 0) && <text key={i} x={x(i)} y={H - 8} textAnchor="middle">{label(i)}</text>)}
    <path d={`${line}V${y(0)}H${x(0)}Z`} className="td-area" /><path d={line} className="td-line" />
    {on != null && <line x1={x(on)} x2={x(on)} y1={T} y2={y(0)} className="td-cross" />}
    <circle cx={x(on ?? last)} cy={y(c.weeks[on ?? last])} r={6} className="td-dot" />
    {on == null && <text x={x(last) + 13} y={y(c.weeks[last]) + 6} className="td-end">{c.weeks[last]}%</text>}
    {c.weeks.map((_, i) => <rect key={i} x={x(i) - (W - L - R) / last / 2} y={0} width={(W - L - R) / last} height={H} fill="transparent" onPointerEnter={() => setOn(i)} onPointerDown={() => setOn(i)} />)}
  </svg>{on != null && <div className="td-tip" style={{ left: x(on) / W * 100 + '%', top: y(c.weeks[on]) / H * 100 + '%' }}><b>{c.weeks[on]}%</b> {label(on)}</div>}</figure>;
}
