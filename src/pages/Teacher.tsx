import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import type { ClassInfo } from '../../shared/types.ts';
import { useApi } from '../lib/api.ts';
import { useMe } from '../lib/session.tsx';
import { centerTab, ErrorBox, Loading } from '../ui/kit.tsx';
import { Ro } from '../ui/Ro.tsx';
import { byName, download, gradebookCsv, lessonStats, mean, plain, rowAvg } from './teacher/data.ts';
import type { Gradebook } from './teacher/data.ts';
import { GradeTable } from './teacher/GradeTable.tsx';
import { CoursePanel } from './teacher/CoursePanel.tsx';
import { CertificatePanel } from './teacher/CertificatePanel.tsx';
import { ProjectPanel } from './teacher/ProjectPanel.tsx';
import { ProgressPanel } from './teacher/ProgressPanel.tsx';
import '../styles/teacher.css';

export default function Teacher() {
  const me = useMe(), [params, setParams] = useSearchParams();
  const classes = useApi<ClassInfo[]>('/teacher/classes');
  const list = classes.data, cls = list?.find((c) => c.id === Number(params.get('lop'))) ?? (params.get('muc') === 'du-an' ? list?.find((c) => c.waiting > 0) : undefined) ?? list?.find((c) => c.students > 0) ?? list?.[0];
  const book = useApi<Gradebook>(cls ? `/teacher/classes/${cls.id}/gradebook` + (params.get('khoa') ? `?khoa=${encodeURIComponent(params.get('khoa')!)}` : '') : null);
  const muc = params.get('muc'), tab = muc === 'khoa-hoc' || muc === 'tien-do' || muc === 'du-an' || muc === 'chung-nhan' ? muc : 'so-diem';
  const set = (next: Record<string, string | null>, replace = true) => setParams((p) => { for (const [k, v] of Object.entries(next)) if (v) p.set(k, v); else p.delete(k); return p; }, { replace });
  const { reload } = book;
  useEffect(() => { addEventListener('focus', reload); return () => removeEventListener('focus', reload); }, [reload]);
  // Ghi lớp đang xem lên URL để tải lại hay gửi đường dẫn vẫn đúng lớp.
  useEffect(() => { if (cls && params.get('lop') !== String(cls.id)) set({ lop: String(cls.id) }); });

  if (classes.loading) return <Loading label="Đang tải lớp học" />;
  if (!list) return <div className="page"><h1>Lớp học</h1><ErrorBox message={classes.error ?? 'Chưa tải được lớp học.'} onRetry={classes.reload} /></div>;
  if (!cls) return <div className="page"><h1>Lớp học</h1><div className="panel empty"><Ro mood="sleep" /><h2>Chưa có lớp nào</h2><p>{me.role === 'admin' ? <>Tạo lớp ở trang <Link to="/app-admin">Quản trị</Link>, rồi thêm học sinh vào lớp.</> : 'Thầy cô chưa được giao lớp. Nhờ quản trị viên thêm thầy cô vào lớp.'}</p></div></div>;

  const g = book.data, avg = g ? mean(g.rows.map(rowAvg)) : null;
  const to = (muc: string | null) => { const p = new URLSearchParams(params); if (muc) p.set('muc', muc); else p.delete('muc'); return '?' + p; };
  const exportCsv = () => g && download(`so-diem-${plain(cls.name + ' ' + (g.courses.find((c) => c.id === g.course)?.name ?? '')).replace(/[^a-z0-9]+/g, '-')}-${new Date().toLocaleDateString('sv-SE')}.csv`, gradebookCsv(g, [...g.rows].sort(byName), lessonStats(g)));

  return <div className="page gv">
    <header className="page-head">
      <div><h1>{cls.name}</h1><p>{cls.students} học sinh{avg != null && `, trung bình ${avg} điểm`}{me.role === 'admin' && `. Giảng viên: ${cls.teacherName ?? 'chưa có'}`}</p></div>
      <div className="gv-tools">
        {list.length > 1 && <label className="gv-pick"><span>Lớp</span><select className="input" value={cls.id} onChange={(e) => set({ lop: e.target.value, tim: null, 'du-an': null }, false)}>{list.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.students} em{c.waiting ? `, ${c.waiting} dự án chờ duyệt` : ''})</option>)}</select></label>}
        {tab === 'so-diem' && g && g.courses.length > 1 && <label className="gv-pick"><span>Khóa</span><select className="input" value={g.course} onChange={(e) => set({ khoa: e.target.value, xep: null }, false)}>{g.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
        <button className="btn quiet" onClick={exportCsv} disabled={!g?.rows.length}><Download size={20} aria-hidden /> Xuất sổ điểm</button>
      </div>
    </header>
    <nav className="gv-tabs" aria-label="Nội dung lớp học">
      <Link to={to(null)} ref={tab === 'so-diem' ? centerTab : undefined} aria-current={tab === 'so-diem' ? 'page' : undefined}>Sổ điểm</Link>
      <Link to={to('tien-do')} ref={tab === 'tien-do' ? centerTab : undefined} aria-current={tab === 'tien-do' ? 'page' : undefined}>Tiến độ</Link>
      <Link to={to('du-an')} ref={tab === 'du-an' ? centerTab : undefined} aria-current={tab === 'du-an' ? 'page' : undefined}>Dự án{cls.waiting > 0 && <b aria-label={`${cls.waiting} chờ duyệt`}>{cls.waiting}</b>}</Link>
      <Link to={to('chung-nhan')} ref={tab === 'chung-nhan' ? centerTab : undefined} aria-current={tab === 'chung-nhan' ? 'page' : undefined}>Chứng nhận</Link>
      <Link to={to('khoa-hoc')} ref={tab === 'khoa-hoc' ? centerTab : undefined} aria-current={tab === 'khoa-hoc' ? 'page' : undefined}>Mở khóa học</Link>
    </nav>
    {tab === 'tien-do' ? <ProgressPanel key={cls.id} classId={cls.id} className={cls.name} /> : tab === 'du-an' ? <ProjectPanel key={cls.id} classId={cls.id} className={cls.name} course={params.get('du-an')} onCourse={(id) => set({ 'du-an': id })} /> : tab === 'chung-nhan' ? <CertificatePanel key={cls.id} classId={cls.id} course={params.get('du-an')} onCourse={(id) => set({ 'du-an': id })} /> : tab === 'khoa-hoc' ? <CoursePanel key={cls.id} classId={cls.id} className={cls.name} /> : <>
      {book.error && <ErrorBox message={book.error} onRetry={book.reload} />}
      {book.loading && <Loading label="Đang tải sổ điểm" />}
      {g && <GradeTable key={cls.id + '-' + g.course} g={g} params={params} set={set} />}
    </>}
  </div>;
}
