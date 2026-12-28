import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award } from 'lucide-react';
import type { ProjectBoard } from '../../../shared/types.ts';
import { api, useApi } from '../../lib/api.ts';
import { ErrorBox, Loading, Port, useToast } from '../../ui/kit.tsx';
import { byName } from './data.ts';
import '../../styles/projects.css';

type Row = ProjectBoard['rows'][number];
/** Chứng nhận hoàn thành khóa học: em đủ điều kiện lên đầu, trao từng em hoặc cả nhóm một lần. */
export function CertificatePanel({ classId, course, onCourse }: { classId: number; course: string | null; onCourse: (id: string) => void }) {
  const { data: d, error, reload } = useApi<ProjectBoard>(`/teacher/classes/${classId}/projects` + (course ? '?khoa=' + encodeURIComponent(course) : '')), [busy, setBusy] = useState(false), [undo, setUndo] = useState<Row | null>(null), toast = useToast();
  if (!d) return error ? <ErrorBox message={error} onRetry={reload} /> : <Loading label="Đang tải chứng nhận" />;
  const name = d.courses.find((c) => c.id === d.course)!.name, ready = (r: Row) => !r.certificate && r.project?.status === 'dat' && r.lessonsDone === d.lessons;
  const rank = (r: Row) => ready(r) ? 0 : r.certificate ? 1 : 2, rows = [...d.rows].sort((a, b) => rank(a) - rank(b) || byName(a, b)), can = rows.filter(ready), given = rows.filter((r) => r.certificate).length;
  const give = async (list: Row[], on: boolean) => {
    setBusy(true); let n = 0;
    try { for (const r of list) { await api(`/teacher/students/${r.id}/projects/${d.course}/certificate`, { body: { give: on } }); n++; } toast(!on ? `Đã thu hồi chứng nhận của ${list[0].name}.` : n === 1 ? `Đã trao chứng nhận cho ${list[0].name}.` : `Đã trao chứng nhận cho ${n} em.`); }
    catch (e) { toast((e as Error).message, 'bad'); } finally { setBusy(false); setUndo(null); reload(); }
  };
  const why = (r: Row) => [d.lessons > r.lessonsDone && `còn ${d.lessons - r.lessonsDone} bài`, r.project?.status !== 'dat' && (r.project?.status === 'cho-duyet' ? 'dự án chờ duyệt' : r.project ? 'dự án chưa xong' : 'chưa có dự án')].filter(Boolean).join(', ');
  return <div className="gv-prog">
    <div className="gv-row"><p>{can.length > 0 && <><b>{can.length} em</b> đủ điều kiện nhận. </>}<b>{given}/{rows.length}</b> em đã có chứng nhận {name}.</p>
      <div className="gv-tools da-tools"><label className="gv-pick"><span>Khóa</span><select className="input" value={d.course} onChange={(e) => onCourse(e.target.value)}>{d.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        {can.length > 1 && <button className="btn sun" disabled={busy} onClick={() => void give(can, true)}><Award size={20} aria-hidden />Trao cho cả {can.length} em</button>}</div></div>
    {!rows.length ? <p>Lớp chưa có học sinh.</p> : <ul className="panel cc-rows">{rows.map((r) => <li key={r.id}><b>{r.name}</b>
      <span>{r.certificate ? <span className="tag ok"><Award size={16} aria-hidden />Đã trao</span> : ready(r) ? <span className="tag warn">Đủ điều kiện</span> : <span className="gv-soft">Chưa đủ: {why(r)}</span>}</span>
      <div className="da-btns">{r.certificate ? <><Link className="btn quiet small" to={`/chung-nhan/${r.certificate}`}>Xem và in</Link><button className="btn quiet small" disabled={busy} aria-label={`Thu hồi chứng nhận của ${r.name}`} onClick={() => setUndo(r)}>Thu hồi</button></>
        : ready(r) && <button className="btn sun small" disabled={busy} aria-label={`Trao chứng nhận cho ${r.name}`} onClick={() => void give([r], true)}>Trao chứng nhận</button>}</div></li>)}</ul>}
    {undo && <Port title="Thu hồi chứng nhận?" width={500} onClose={() => setUndo(null)}><p>{undo.name} sẽ không còn thấy chứng nhận {name}. Trao lại sau thì chứng nhận có số mới.</p><div className="da-btns"><button className="btn danger" disabled={busy} onClick={() => void give([undo], false)}>Thu hồi chứng nhận</button><button className="btn quiet" onClick={() => setUndo(null)}>Giữ lại</button></div></Port>}
  </div>;
}
