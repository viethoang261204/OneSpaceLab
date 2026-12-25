import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import type { ClassInfo, PendingItem } from '../../shared/types.ts';
import { useApi } from '../lib/api.ts';
import { useMe } from '../lib/session.tsx';
import { ErrorBox, Loading } from '../ui/kit.tsx';
import { Ro } from '../ui/Ro.tsx';
import { byName, download, gradebookCsv, lessonStats, mean, plain, rowAvg } from './teacher/data.ts';
import type { Gradebook } from './teacher/data.ts';
import { GradeTable } from './teacher/GradeTable.tsx';
import { CoursePanel } from './teacher/CoursePanel.tsx';
import { ProgressPanel } from './teacher/ProgressPanel.tsx';
import { PendingList } from './teacher/PendingList.tsx';
import '../styles/teacher.css';

export default function Teacher() {
  const me = useMe(), [params, setParams] = useSearchParams();
  const classes = useApi<ClassInfo[]>('/teacher/classes'), pending = useApi<PendingItem[]>('/teacher/pending');
  const list = classes.data, cls = list?.find((c) => c.id === Number(params.get('lop'))) ?? list?.find((c) => c.students > 0) ?? list?.[0];
  const book = useApi<Gradebook>(cls ? `/teacher/classes/${cls.id}/gradebook` : null);
  const muc = params.get('muc'), tab = muc === 'cho-cham' || muc === 'khoa-hoc' || muc === 'tien-do' ? muc : 'so-diem';
  const set = (next: Record<string, string | null>, replace = true) => setParams((p) => { for (const [k, v] of Object.entries(next)) if (v) p.set(k, v); else p.delete(k); return p; }, { replace });
  const { reload: r1 } = pending, { reload: r2 } = book;
  useEffect(() => { const f = () => { r1(); r2(); }; addEventListener('focus', f); return () => removeEventListener('focus', f); }, [r1, r2]);
  // Ghi lớp đang xem lên URL để tải lại hay gửi đường dẫn vẫn đúng lớp.
  useEffect(() => { if (cls && params.get('lop') !== String(cls.id)) set({ lop: String(cls.id) }); });

  if (classes.loading) return <Loading label="Đang tải lớp học" />;
  if (!list) return <div className="page"><h1>Lớp học</h1><ErrorBox message={classes.error ?? 'Chưa tải được lớp học.'} onRetry={classes.reload} /></div>;
  if (!cls) return <div className="page"><h1>Lớp học</h1><div className="panel empty"><Ro mood="sleep" /><h2>Chưa có lớp nào</h2><p>{me.role === 'admin' ? <>Tạo lớp ở trang <Link to="/app-admin">Quản trị</Link>, rồi thêm học sinh vào lớp.</> : 'Thầy cô chưa được giao lớp. Nhờ quản trị viên thêm thầy cô vào lớp.'}</p></div></div>;

  const g = book.data, nPending = pending.data?.filter((p) => p.className === cls.name).length ?? 0, avg = g ? mean(g.rows.map(rowAvg)) : null;
  const to = (muc: string | null) => { const p = new URLSearchParams(params); if (muc) p.set('muc', muc); else p.delete('muc'); return '?' + p; };
  const exportCsv = () => g && download(`so-diem-${plain(cls.name).replace(/[^a-z0-9]+/g, '-')}-${new Date().toLocaleDateString('sv-SE')}.csv`, gradebookCsv(g, [...g.rows].sort(byName), lessonStats(g)));

  return <div className="page gv">
    <header className="page-head">
      <div><h1>{cls.name}</h1><p>{cls.students} học sinh{avg != null && `, trung bình lớp ${avg} điểm`}{me.role === 'admin' && `. Giảng viên: ${cls.teacherName ?? 'chưa có'}`}</p></div>
      <div className="gv-tools">
        {list.length > 1 && <label className="gv-pick"><span>Lớp</span><select className="input" value={cls.id} onChange={(e) => set({ lop: e.target.value, tim: null }, false)}>{list.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.students} em)</option>)}</select></label>}
        <button className="btn quiet" onClick={exportCsv} disabled={!g?.rows.length}><Download size={20} aria-hidden /> Xuất sổ điểm</button>
      </div>
    </header>
    <nav className="gv-tabs" aria-label="Nội dung lớp học">
      <Link to={to(null)} aria-current={tab === 'so-diem' ? 'page' : undefined}>Sổ điểm</Link>
      <Link to={to('tien-do')} aria-current={tab === 'tien-do' ? 'page' : undefined}>Tiến độ</Link>
      <Link to={to('cho-cham')} aria-current={tab === 'cho-cham' ? 'page' : undefined}>Chờ chấm {nPending > 0 && <b>{nPending}</b>}</Link>
      <Link to={to('khoa-hoc')} aria-current={tab === 'khoa-hoc' ? 'page' : undefined}>Mở khóa học</Link>
    </nav>
    {tab === 'tien-do' ? <ProgressPanel key={cls.id} classId={cls.id} className={cls.name} /> : tab === 'khoa-hoc' ? <CoursePanel key={cls.id} classId={cls.id} className={cls.name} /> : tab === 'so-diem' ? <>
      {book.error && <ErrorBox message={book.error} onRetry={book.reload} />}
      {book.loading && <Loading label="Đang tải sổ điểm" />}
      {g && <GradeTable key={cls.id} g={g} params={params} set={set} />}
    </> : <>
      {pending.error && <ErrorBox message={pending.error} onRetry={pending.reload} />}
      {pending.loading && <Loading label="Đang tải bài chờ chấm" />}
      {pending.data && <PendingList items={pending.data} className={cls.name} manyClasses={list.length > 1} all={params.get('pham-vi') === 'moi-lop'} setAll={(v) => set({ 'pham-vi': v ? 'moi-lop' : null })} lessons={g?.lessons} />}
    </>}
  </div>;
}
