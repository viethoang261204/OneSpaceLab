import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download } from 'lucide-react';
import type { StudentProgress } from '../../../shared/types.ts';
import { useApi } from '../../lib/api.ts';
import { ErrorBox, Loading } from '../../ui/kit.tsx';
import { Bar } from '../Progress.tsx';
import { ago, byName, csvCell, daysSince, download, mean, plain } from './data.ts';

type Order = 'cham' | 'nhanh' | 'ten';
/** Cả lớp đi tới đâu trong khóa. Mặc định đưa em chậm nhất lên đầu để thầy cô nhắc trước. */
export function ProgressPanel({ classId, className }: { classId: number; className: string }) {
  const { data, error, reload } = useApi<StudentProgress[]>(`/teacher/classes/${classId}/progress`), [order, setOrder] = useState<Order>('cham'), [pick, setPick] = useState(0);
  if (!data) return error ? <ErrorBox message={error} onRetry={reload} /> : <Loading label="Đang tải tiến độ" />;
  if (!data.length) return <p>Lớp chưa có học sinh.</p>;
  const courses = data[0].courses, course = courses.find((c) => c.id === pick) ?? courses[0];
  const rows = data.map((s) => ({ s, c: s.courses.find((c) => c.id === course.id)! })).sort((a, b) => (order === 'cham' ? a.c.percent - b.c.percent : order === 'nhanh' ? b.c.percent - a.c.percent : 0) || byName(a.s, b.s));
  const save = () => download(`tien-do-${plain(className).replace(/[^a-z0-9]+/g, '-')}-${new Date().toLocaleDateString('sv-SE')}.csv`, '\ufeff' + [['Họ tên', 'Tên đăng nhập', 'Khóa', 'Tiến độ (%)', 'Phần đã xong', 'Tổng số phần', 'Bài xong trọn vẹn', 'Điểm trung bình', 'Phần xong trong 7 ngày', 'Lần học cuối'], ...rows.map(({ s, c }) => [s.name, s.username, c.name, c.percent, c.done, c.total, c.lessonsDone, c.score, c.week, s.lastActive ? new Date(s.lastActive).toLocaleDateString('vi-VN') : 'Chưa vào học'])].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n');
  return <div className="gv-prog">
    <div className="gv-row"><p>Cả lớp đi được <b>{mean(rows.map((r) => r.c.percent))}%</b> {course.name}. <b>{rows.filter((r) => r.c.week > 0).length}/{rows.length}</b> em xong thêm bài trong 7 ngày qua.</p>
      <div className="gv-tools">
        {courses.length > 1 && <label className="gv-pick"><span>Khóa</span><select className="input" value={course.id} onChange={(e) => setPick(Number(e.target.value))}>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
        <label className="gv-pick"><span>Xếp theo</span><select className="input" value={order} onChange={(e) => setOrder(e.target.value as Order)}><option value="cham">Chậm nhất trước</option><option value="nhanh">Nhanh nhất trước</option><option value="ten">Tên</option></select></label>
        <button className="btn quiet" onClick={save}><Download size={20} aria-hidden /> Xuất tiến độ</button></div></div>
    <ul className="panel">{rows.map(({ s, c }) => <li key={s.id}><Link to={`/giang-vien/hoc-sinh/${s.id}/tien-do?lop=${classId}`}>
      <b>{s.name}</b><span className="gv-prog-bar"><Bar v={c.percent} /><b>{c.percent}%</b></span>
      <span>{c.lessonsDone}/{c.lessons} bài<small>{c.score == null ? 'Chưa có điểm' : `Trung bình ${c.score}`}</small></span>
      <span>{c.week ? `+${c.week} phần tuần này` : c.done === c.total ? 'Đã xong khóa' : 'Tuần này chưa làm'}<small className={!s.lastActive || daysSince(s.lastActive) >= 7 ? 'gv-away' : ''}>{ago(s.lastActive)}</small></span>
      <ArrowRight size={18} aria-hidden /></Link></li>)}</ul></div>;
}
