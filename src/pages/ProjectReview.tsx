import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Check, ChevronLeft } from 'lucide-react';
import type { ProjectReview as Data } from '../../shared/types.ts';
import { api, fmtDate, useApi } from '../lib/api.ts';
import { ErrorBox, Loading, useToast } from '../ui/kit.tsx';
import { useRunner } from './practice/useRunner.ts';
import { ProductLink, ProjectRun, StatusTag } from './project/parts.tsx';
import { CodeView } from './teacher/CodeView.tsx';
import '../styles/teacher.css';

/** Thầy cô xem, chạy thử và duyệt dự án của một em, chứng nhận khóa học trao ở mục riêng. */
export default function ProjectReview() {
  const { student, course } = useParams(), path = `/teacher/students/${student}/projects/${course}`, { data: d, error, reload, setData } = useApi<Data>(path), r = useRunner(), toast = useToast();
  const [note, setNote] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [again, setAgain] = useState(false);
  if (!d) return error ? <div className="page"><Link className="da-back" to="/giang-vien?muc=du-an"><ChevronLeft size={18} aria-hidden />Dự án của lớp</Link><ErrorBox message={error} onRetry={reload} /></div> : <Loading label="Đang tải dự án" />;
  const p = d.project, c = d.certificate;
  const post = async (to: string, body: object, done: string) => { setBusy(true); setErr(''); try { setData(await api<Data>(path + to, { body })); setNote(''); setAgain(false); toast(done); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); } };
  const review = (status: 'dat' | 'can-sua') => status === 'can-sua' && !note.trim() ? setErr('Ghi cho em biết cần sửa gì.') : void post('/review', { status, note, submittedAt: p.submittedAt }, status === 'dat' ? `Đã duyệt dự án của ${d.student.name}.` : `Đã gửi lời nhắn cho ${d.student.name}.`);
  return <div className="page da"><header className="page-head"><div>
    <Link className="da-back" to={`/giang-vien?muc=du-an&lop=${d.student.classId}&du-an=${d.course.id}`}><ChevronLeft size={18} aria-hidden />Dự án của lớp {d.student.className}</Link>
    <h1>{p.title || 'Chưa đặt tên'}</h1><p className="da-sub">{d.student.name}, {d.course.name}. Gửi lúc {fmtDate(p.submittedAt)}<StatusTag status={p.status} /></p></div></header>
    <div className="da-review"><div>
      {(p.summary || p.link) && <section className="panel da-form">{p.summary && <><h2>Giới thiệu</h2><p className="da-text">{p.summary}</p></>}{p.link && <p><b>Đường dẫn:</b> <ProductLink link={p.link} /></p>}</section>}
      {p.code.trim() && <><CodeView code={p.code} label={'Code dự án của ' + d.student.name} /><ProjectRun r={r} code={p.code} /></>}</div>
      <aside>
        <section className="panel da-form" aria-labelledby="da-d"><h2 id="da-d">Duyệt dự án</h2>
          {err && <p className="error-box" role="alert">{err}</p>}
          {p.status === 'cho-duyet' || again ? <>
            <label className="field"><span>Lời nhắn cho em</span><textarea className="input" rows={4} maxLength={1000} value={note} onChange={(e) => { setNote(e.target.value); setErr(''); }} /></label>
            <div className="da-btns">{!again && <button className="btn" disabled={busy} onClick={() => review('dat')}><Check size={20} aria-hidden />Duyệt dự án</button>}<button className="btn quiet" disabled={busy} onClick={() => review('can-sua')}>Yêu cầu em sửa</button></div>
          </> : <><p>{p.status === 'dat' ? 'Đã duyệt' : 'Đang chờ em sửa và gửi lại'}{p.reviewer && `, bởi ${p.reviewer} lúc ${fmtDate(p.reviewedAt)}`}.</p>{p.note && <blockquote>{p.note}</blockquote>}{p.status === 'dat' && <div className="da-btns"><Link className="btn sun" to={`/giang-vien?muc=chung-nhan&lop=${d.student.classId}&du-an=${d.course.id}`}><Award size={20} aria-hidden />Tới mục Chứng nhận</Link>{!c && <button className="btn quiet" onClick={() => setAgain(true)}>Mở lại để em sửa</button>}</div>}</>}
        </section></aside></div>
  </div>;
}
