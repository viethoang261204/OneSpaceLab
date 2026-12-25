import type { ComponentType } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChartColumn, LockOpen, School, Users } from 'lucide-react';
import { AccessTab } from './admin/AccessTab.tsx';
import { PeopleTab } from './admin/PeopleTab.tsx';
import { ClassesTab } from './admin/ClassesTab.tsx';
import { OverviewTab } from './admin/OverviewTab.tsx';
import '../styles/admin.css';

const TABS: { id: string; label: string; icon: typeof Users; view: ComponentType }[] = [
  { id: 'mo-bai', label: 'Mở bài', icon: LockOpen, view: AccessTab },
  { id: 'tai-khoan', label: 'Tài khoản', icon: Users, view: PeopleTab },
  { id: 'lop-hoc', label: 'Lớp học', icon: School, view: ClassesTab },
  { id: 'tong-quan', label: 'Tổng quan', icon: ChartColumn, view: OverviewTab },
];

export default function Admin() {
  const [params] = useSearchParams();
  const tab = TABS.find((t) => t.id === params.get('tab')) ?? TABS[0];
  const View = tab.view;
  return <div className="page qt">
    <header className="qt-head">
      <h1>Quản trị</h1>
      <nav className="qt-tabs" aria-label="Các mục quản trị">
        {TABS.map(({ id, label, icon: Icon }) => <Link key={id} to={`?tab=${id}`} aria-current={id === tab.id ? 'page' : undefined}><Icon size={19} aria-hidden /><span>{label}</span></Link>)}
      </nav>
    </header>
    <View />
  </div>;
}
