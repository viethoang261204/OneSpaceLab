import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardCheck, Hammer, MessageCircle } from 'lucide-react';
import type { AdminOverview } from '../../../shared/types.ts';
import { useApi } from '../../lib/api.ts';
import { ErrorBox, Loading } from '../../ui/kit.tsx';

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export function OverviewTab() {
  const { data: o, error, reload } = useApi<AdminOverview>('/admin/overview');
  if (!o) return error ? <ErrorBox message={error} onRetry={reload} /> : <Loading label="Đang tải số liệu" />;
  const days = o.daily.map((d, i) => { const [y, m, n] = d.day.split('-').map(Number); return { ...d, date: `${n}/${m}`, n, week: WEEKDAY[new Date(y, m - 1, n).getDay()], today: i === o.daily.length - 1 }; });
  const max = Math.max(1, ...days.map((d) => d.active)), any = days.some((d) => d.active > 0);
  return <>
    <dl className="qt-stats on-deep">
      {([['Số học sinh', o.students], ['Hoạt động hôm nay', o.activeToday], ['Bài nộp trong 7 ngày', o.submissionsWeek], ['Bài đang mở', o.openLessons], ['Lớp học', o.classes], ['Số giảng viên', o.teachers]] as const).map(([label, n]) => <div key={label}><dt>{label}</dt><dd>{n.toLocaleString('vi-VN')}</dd></div>)}
    </dl>
    <div className="qt-split">
      <section className="panel qt-chart"><div><h2>Học sinh hoạt động mỗi ngày</h2><p>{days[0]?.date} đến {days.at(-1)?.date}{any ? '' : '. Chưa có em nào làm bài trong 14 ngày này.'}</p></div>
        <ol>{days.map((d) => <li key={d.day} className={d.today ? 'today' : ''} title={`${d.week} ${d.date}: ${d.active} học sinh`}><span className="sr">{d.today ? 'Hôm nay' : `${d.week} ngày ${d.date}`}: {d.active} học sinh</span><div aria-hidden className="col"><b>{d.active}</b><i style={{ height: `${d.active / max * 100}%` }} /></div><span aria-hidden className="day">{d.n}<small>{d.week}</small></span></li>)}</ol>
      </section>
      <nav className="qt-todo" aria-label="Việc cần xử lý">
        <Link className="panel" to="/giang-vien"><ClipboardCheck size={26} aria-hidden /><span><b>Sổ điểm các lớp</b></span><ArrowRight size={20} aria-hidden /></Link>
        <Link className="panel" to="/giang-vien?muc=du-an"><Hammer size={26} aria-hidden /><span><b>{o.waitingProjects ? `${o.waitingProjects} dự án chờ duyệt` : 'Không có dự án chờ duyệt'}</b></span><ArrowRight size={20} aria-hidden /></Link>
        <Link className="panel" to="/gop-y"><MessageCircle size={26} aria-hidden /><span><b>{o.openTickets ? `${o.openTickets} góp ý chưa xong` : 'Không có góp ý chưa xong'}</b></span><ArrowRight size={20} aria-hidden /></Link>
      </nav>
    </div>
  </>;
}
