import { Link } from 'react-router-dom';
import { ArrowRight, Lock } from 'lucide-react';
import { COVERS } from '../../shared/catalog.ts';
import type { ProjectSlot } from '../../shared/types.ts';
import { useApi } from '../lib/api.ts';
import { ErrorBox, Loading } from '../ui/kit.tsx';
import { StatusTag } from './project/parts.tsx';

/** Dự án của tôi: mỗi khóa em học có một sản phẩm cuối khóa. */
export default function Projects() {
  const { data, error, reload } = useApi<ProjectSlot[]>('/projects');
  if (!data) return error ? <div className="page"><ErrorBox message={error} onRetry={reload} /></div> : <Loading label="Đang tải dự án" />;
  // Việc cần em làm lên đầu, dự án đã duyệt xuống cuối.
  const rank = (s: ProjectSlot) => s.project?.status === 'dat' ? 4 : s.project?.status === 'can-sua' ? 0 : s.open && s.project?.status !== 'cho-duyet' ? 1 : s.project ? 2 : 3, list = [...data].sort((a, b) => rank(a) - rank(b));
  const base = import.meta.env.BASE_URL;
  return <div className="page da">
    <header className="da-hero on-deep"><div><h1>Dự án của tôi</h1></div><img src={base + 'art/du-an.webp'} alt="" width={1200} height={800} /></header>
    {!list.length && <p>Chưa có khóa nào đang mở với em.</p>}
    <ul className="da-list">{list.map((s) => <li key={s.courseId} className="panel">
      <span className="da-cover"><img src={`${base}art/khoa-${(s.courseId - 1) % COVERS + 1}.webp`} alt="" width={900} height={900} loading="lazy" /></span>
      <div className="da-main"><p>{s.courseName}</p><h2>{s.project?.title || 'Dự án cuối khóa'}{s.project && <StatusTag status={s.project.status} />}</h2>{say(s) && <p>{say(s)}</p>}</div>
      <div className="da-go">{s.open || s.project ? <Link className={'btn' + (s.project?.status === 'dat' || s.project?.status === 'cho-duyet' ? ' quiet' : '')} to={`/du-an/${s.courseId}`}>{!s.project ? 'Bắt đầu làm' : s.open && s.project.status === 'nhap' ? 'Làm tiếp' : s.open && s.project.status === 'can-sua' ? 'Sửa dự án' : 'Xem dự án'}<ArrowRight size={20} aria-hidden /></Link>
          : <span className="da-lock"><Lock size={18} aria-hidden />Chưa mở</span>}</div>
    </li>)}</ul>
  </div>;
}
function say(s: ProjectSlot) {
  const p = s.project;
  if (p?.status === 'cho-duyet') return '';
  if (p?.status === 'dat') return '';
  if (!s.open) return s.byTeacher ? '' : s.lessons ? `Mở khi em học xong mọi bài (${s.lessonsDone}/${s.lessons})` : '';
  return p?.status === 'can-sua' ? 'Thầy cô có lời nhắn cho em' : '';
}
