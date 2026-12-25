import { Link } from 'react-router-dom';
import { ArrowRight, Lock, TrendingUp } from 'lucide-react';
import type { CourseSummary } from '../../shared/types.ts';
import { useApi } from '../lib/api.ts';
import { useMe } from '../lib/session.tsx';
import { ErrorBox, Loading } from '../ui/kit.tsx';
import '../styles/courses.css';

/** Trang chọn khóa học, nơi học sinh tới ngay sau khi đăng nhập. */
export default function Courses() {
  const me = useMe(), { data, error, reload } = useApi<CourseSummary[]>('/courses'), staff = me.role !== 'student';
  return <div className="page kh"><header className="page-head"><div><h1>{staff ? 'Khóa học' : `Chào ${me.name.trim().split(/\s+/).at(-1)}! Hôm nay em bay khóa nào?`}</h1><p>{staff ? 'Mọi khóa đều mở với thầy cô.' : 'Chọn một khóa để mở bản đồ bay.'}</p></div>{staff && <Link className="btn quiet" to="/giang-vien?muc=khoa-hoc">Mở khóa cho lớp</Link>}{!staff && <Link className="btn quiet" to="/tien-do"><TrendingUp size={20} aria-hidden />Tiến độ của em</Link>}</header>
    {!data ? error ? <ErrorBox message={error} onRetry={reload} /> : <Loading label="Đang tải khóa học" />
      : <ul className="kh-list">{data.map((c) => <Card key={c.id} c={c} staff={staff} />)}</ul>}</div>;
}
function Card({ c, staff }: { c: CourseSummary; staff: boolean }) {
  const body = <>
    <span className="kh-art"><img src={`${import.meta.env.BASE_URL}art/khoa-${c.id}.webp`} alt="" width={900} height={900} />{!c.open && <span className="kh-lock"><Lock size={34} aria-hidden /></span>}</span>
    <span className="kh-txt"><strong>{c.name}</strong><span>{c.blurb}</span>
      {!c.open ? <em>Chưa mở. Thầy cô sẽ mở khi em học tới khóa này.</em> : !c.lessons ? <em>Bài học đang được soạn.</em>
        : staff ? <em>{c.lessons} bài học</em>
        : <><span className="kh-bar" role="img" aria-label={`Xong ${c.done} trên ${c.lessons} bài`}><i style={{ width: `${c.done / c.lessons * 100}%` }} /></span><span className="kh-num"><b>{c.done}/{c.lessons}</b> bài đã xong{c.score != null && <>, trung bình <b>{c.score}</b> điểm</>}</span></>}
      {c.open && <span className="btn">{staff || c.done === 0 || !c.lessons ? 'Vào khóa' : 'Học tiếp'}<ArrowRight size={20} aria-hidden /></span>}</span></>;
  return <li>{c.open ? <Link className="kh-card" to={`/khoa/${c.id}`}>{body}</Link> : <div className="kh-card off">{body}</div>}</li>;
}
