import { callName } from '../lib/name.ts';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Hammer, Lock } from 'lucide-react';
import { COVERS, SUBJECTS } from '../../shared/catalog.ts';
import type { CourseSummary, ProjectSlot } from '../../shared/types.ts';
import { useApi } from '../lib/api.ts';
import { useMe } from '../lib/session.tsx';
import { ErrorBox, Loading } from '../ui/kit.tsx';
import '../styles/courses.css';
import '../styles/projects.css';

/** Trang chọn khóa học, nơi học sinh tới ngay sau khi đăng nhập. Khóa học được ngay là thẻ lớn, khóa chưa mở là thẻ nhỏ, để có vài chục khóa vẫn gọn. */
export default function Courses() {
  const me = useMe(), { data, error, reload } = useApi<CourseSummary[]>('/courses'), staff = me.role !== 'student', [mon, setMon] = useState('');
  const subjects = Object.keys(SUBJECTS).filter((s) => data?.some((c) => c.subject === s)), list = data?.filter((c) => !mon || c.subject === mon) ?? [];
  const now = list.filter((c) => c.open && c.lessons > 0), later = list.filter((c) => !now.includes(c)), finished = data?.filter((c) => c.lessons && c.done === c.lessons).length ?? 0;
  // Khóa đang học dở lên đầu, khóa đã xong xuống cuối.
  const order = (c: CourseSummary) => staff ? 0 : c.done === c.lessons ? 2 : c.done || c.score != null ? 0 : 1; now.sort((a, b) => order(a) - order(b));
  return <div className="page kh"><header className="page-head"><div><h1>{staff ? 'Khóa học' : `Chào ${callName(me.name)}! Hôm nay em bay khóa nào?`}</h1>{!staff && finished > 0 && <p>{`Em đã học xong ${finished} khóa.`}</p>}</div>{staff && <Link className="btn quiet" to="/giang-vien?muc=khoa-hoc">Mở khóa cho lớp</Link>}</header>
    {!staff && <Nudge />}
    {!data ? error ? <ErrorBox message={error} onRetry={reload} /> : <Loading label="Đang tải khóa học" /> : <>
      {subjects.length > 1 && <div className="kh-mon" role="group" aria-label="Lọc theo môn">{[['', 'Mọi môn'], ...subjects.map((s) => [s, SUBJECTS[s]])].map(([k, l]) => <button key={k} aria-pressed={mon === k} onClick={() => setMon(k)}>{l}</button>)}</div>}
      {now.length > 0 && <ul className="kh-list">{now.map((c) => <Card key={c.id} c={c} staff={staff} />)}</ul>}
      {later.length > 0 && <section className="kh-later" aria-labelledby="kh-l"><h2 id="kh-l">{staff ? 'Chưa có bài học' : 'Những chặng bay phía trước'}</h2><ul>{later.map((c) => <li key={c.id}><Cover c={c} /><div><b>{c.name}</b>{c.open && !staff && <span>Bài học đang được soạn</span>}</div></li>)}</ul></section>}</>}</div>;
}
/** Một dòng nhắc về dự án: có chứng nhận mới, thầy cô nhắn sửa, hoặc phần dự án vừa mở. */
function Nudge() {
  const list = useApi<ProjectSlot[]>('/projects').data; if (!list) return null;
  const won = list.find((s) => s.certificate && Date.now() - Date.parse(s.certificate.at) < 7 * 864e5), fix = list.find((s) => s.open && s.project?.status === 'can-sua'), go = list.find((s) => s.open && (!s.project || s.project.status === 'nhap'));
  const [text, to, cta] = fix ? [`Thầy cô nhắn em sửa dự án “${fix.project!.title}”.`, `/du-an/${fix.courseId}`, 'Xem lời nhắn'] : won ? [`Em vừa nhận chứng nhận ${won.courseName}. Chúc mừng em!`, `/chung-nhan/${won.certificate!.id}`, 'Xem chứng nhận'] : go ? [`Phần dự án của ${go.courseName} đang mở.`, `/du-an/${go.courseId}`, go.project ? 'Làm tiếp' : 'Bắt đầu làm'] : [];
  return text ? <aside className="kh-nudge on-deep">{won && !fix ? <Award size={26} aria-hidden /> : <Hammer size={26} aria-hidden />}<p>{text}</p><Link className="btn sun small" to={to!}>{cta}</Link></aside> : null;
}
function Cover({ c }: { c: CourseSummary }) {
  return <span className="kh-art"><img src={`${import.meta.env.BASE_URL}art/khoa-${(c.id - 1) % COVERS + 1}.webp`} alt="" width={900} height={900} loading="lazy" />{!c.open && <span className="kh-lock"><Lock size={24} aria-hidden /></span>}</span>;
}
function Card({ c, staff }: { c: CourseSummary; staff: boolean }) {
  return <li><Link className="kh-card" to={`/khoa/${c.id}`}><Cover c={c} />
    <span className="kh-txt"><strong>{c.name}</strong><span>{c.blurb}</span>
      {staff ? <em>{c.lessons} bài học</em> : <><span className="kh-bar" role="img" aria-label={`Xong ${c.done} trên ${c.lessons} bài`}><i style={{ width: `${c.done / c.lessons * 100}%` }} /></span><span className="kh-num"><b>{c.done}/{c.lessons}</b> bài đã xong{c.score != null && <>, trung bình <b>{c.score}</b> điểm</>}</span></>}
      <span className="btn">{staff || (!c.done && c.score == null) ? 'Vào khóa' : c.done === c.lessons ? 'Xem lại' : 'Học tiếp'}<ArrowRight size={20} aria-hidden /></span></span></Link></li>;
}
