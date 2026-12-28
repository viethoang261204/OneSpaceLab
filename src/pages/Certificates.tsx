import { Link } from 'react-router-dom';
import type { ProjectSlot } from '../../shared/types.ts';
import { useApi } from '../lib/api.ts';
import { LANG } from '../lib/i18n.ts';
import { CertSheet } from '../ui/CertSheet.tsx';
import { ErrorBox, Loading } from '../ui/kit.tsx';
import { Steps } from './project/parts.tsx';

/** Chứng nhận hoàn thành khóa học của em: cái đã nhận treo thành tường, khóa đang học thì cho biết còn thiếu gì. */
export default function Certificates() {
  const { data, error, reload } = useApi<ProjectSlot[]>('/projects');
  if (!data) return error ? <div className="page"><ErrorBox message={error} onRetry={reload} /></div> : <Loading label="Đang tải chứng nhận" />;
  const got = data.filter((s) => s.certificate), todo = data.filter((s) => !s.certificate);
  return <div className="page da"><header className="page-head"><div><h1>Chứng nhận của em</h1>{got.length > 0 && <p>{`Em đã hoàn thành ${got.length} khóa học.`}</p>}</div></header>
    {got.length > 0 && <ul className="cc-wall">{got.map((s) => <li key={s.courseId}><Link to={`/chung-nhan/${s.certificate!.id}`}>
      <span className="cc-card"><CertSheet c={s.certificate!} lang={LANG} /></span>
      <span className="cc-cap"><b>{s.courseName}</b> trao ngày {new Date(s.certificate!.at).toLocaleDateString('vi-VN')}</span></Link></li>)}</ul>}
    {todo.length > 0 && <section className="cc-todo" aria-labelledby="cc-t"><h2 id="cc-t">Khóa em đang học</h2><ul>{todo.map((s) => { const ready = s.lessonsDone === s.lessons && s.project?.status === 'dat';
      return <li key={s.courseId} className="panel"><div><h3>{s.courseName}</h3>{ready && <p>Chờ thầy cô trao chứng nhận</p>}</div><Steps lessons={s.lessons} lessonsDone={s.lessonsDone} status={s.project?.status} /></li>; })}</ul></section>}
    {!data.length && <p>Chưa có khóa nào đang mở với em.</p>}
  </div>;
}
