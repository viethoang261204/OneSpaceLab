import { lazy, Suspense, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Award, ClipboardCheck, Ellipsis, Hammer, Map as MapIcon, Medal, MessageCircle, Settings as Cog, SlidersHorizontal, TrendingUp, UserRoundCog } from 'lucide-react';
import type { Role } from '../shared/types.ts';
import { useSession } from './lib/session.tsx';
import { ErrorBox, Loading } from './ui/kit.tsx';
import { LangButton } from './ui/LangButton.tsx';
const Projects = lazy(() => import('./pages/Projects.tsx')), Project = lazy(() => import('./pages/Project.tsx')), ProjectReview = lazy(() => import('./pages/ProjectReview.tsx')), Certificates = lazy(() => import('./pages/Certificates.tsx')), Certificate = lazy(() => import('./pages/Certificate.tsx'));
const MyProgress = lazy(() => import('./pages/MyProgress.tsx')), Progress = lazy(() => import('./pages/Progress.tsx')), Courses = lazy(() => import('./pages/Courses.tsx')), Login = lazy(() => import('./pages/Login.tsx')), FlightMap = lazy(() => import('./pages/FlightMap.tsx')), Lesson = lazy(() => import('./pages/Lesson.tsx')), Quiz = lazy(() => import('./pages/Quiz.tsx')), Practice = lazy(() => import('./pages/Practice.tsx')), Play = lazy(() => import('./pages/Play.tsx')), Hangar = lazy(() => import('./pages/Hangar.tsx')), Rewards = lazy(() => import('./pages/Rewards.tsx')), Feedback = lazy(() => import('./pages/Feedback.tsx')), Settings = lazy(() => import('./pages/Settings.tsx')), Teacher = lazy(() => import('./pages/Teacher.tsx')), Review = lazy(() => import('./pages/Review.tsx')), Admin = lazy(() => import('./pages/Admin.tsx'));
const NAV: Record<Role, [string, string, typeof Cog][]> = {
  student: [['/', 'Khóa học', MapIcon], ['/tien-do', 'Tiến độ', TrendingUp], ['/du-an', 'Dự án của tôi', Hammer], ['/chung-nhan', 'Chứng nhận', Award], ['/nhan-vat', 'Nhân vật', UserRoundCog], ['/phan-thuong', 'Huy hiệu', Medal], ['/gop-y', 'Góp ý', MessageCircle], ['/cai-dat', 'Cài đặt', Cog]],
  teacher: [['/giang-vien', 'Lớp học', ClipboardCheck], ['/', 'Khóa học', MapIcon], ['/gop-y', 'Góp ý', MessageCircle], ['/cai-dat', 'Cài đặt', Cog]],
  admin: [['/app-admin', 'Quản trị', SlidersHorizontal], ['/giang-vien', 'Lớp học', ClipboardCheck], ['/', 'Khóa học', MapIcon], ['/gop-y', 'Góp ý', MessageCircle], ['/cai-dat', 'Cài đặt', Cog]],
};
function Shell() {
  const { me } = useSession(), { pathname } = useLocation(), inCourse = /^\/(khoa|bai)\//.test(pathname);
  // Điện thoại chỉ đủ chỗ cho năm mục: bốn mục đầu, phần còn lại nằm trong nút Thêm.
  const nav = NAV[me!.role], many = nav.length > 6, [more, setMore] = useState(false), inMore = many && nav.slice(4).some(([to]) => pathname.startsWith(to));
  useEffect(() => { setMore(false); }, [pathname]);
  useEffect(() => { if (!more) return; const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as Element).closest('.rail')) setMore(false); }; addEventListener('keydown', f); addEventListener('pointerdown', f); return () => { removeEventListener('keydown', f); removeEventListener('pointerdown', f); }; }, [more]);
  const item = ([to, label, Icon]: (typeof nav)[number]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => 'item' + (isActive || (to === '/' && inCourse) ? ' active' : '')}><i><Icon size={22} /></i>{label}</NavLink>;
  return <div className="shell"><aside className="rail on-deep"><NavLink to={HOME[me!.role]} className="brand" aria-label="OneSpace Lab, về trang chính"><img src={import.meta.env.BASE_URL + 'logo-emblem.png'} alt="" /></NavLink><nav aria-label="Menu chính" className={(many ? 'many' : '') + (more ? ' more' : '')}>{(many ? nav.slice(0, 4) : nav).map(item)}<div className="rail-extra">{many && nav.slice(4).map(item)}<LangButton /></div>{many && <button className={'item rail-more' + (inMore ? ' active' : '')} aria-expanded={more} onClick={() => setMore(!more)}><i><Ellipsis size={22} /></i>Thêm</button>}</nav></aside>
    <main className="main"><Suspense fallback={<Loading />}><Outlet /></Suspense></main></div>;
}
const HOME: Record<Role, string> = { student: '/', teacher: '/giang-vien', admin: '/app-admin' };
/** Chưa đăng nhập → trang đăng nhập (nhớ trang đang xem). Sai vai trò → trang chính của vai trò đó. */
function Guard({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { me } = useSession(); const loc = useLocation(); if (!me) return <Navigate to="/dang-nhap" replace state={{ from: loc.pathname }} />;
  if (me.mustChangePassword && loc.pathname !== '/cai-dat') return <Navigate to="/cai-dat" replace />;
  return roles && !roles.includes(me.role) ? <Navigate to={HOME[me.role]} replace /> : children;
}
export function App() {
  const { me, error, refresh } = useSession(); const loc = useLocation();
  if (error && me === undefined) return <div className="page"><ErrorBox message={error} onRetry={() => void refresh()} /></div>; if (me === undefined) return <Loading />;
  return <Suspense fallback={<Loading />}><Routes>
    <Route path="/dang-nhap" element={me ? <Navigate to={(loc.state as { from?: string } | null)?.from && loc.state.from !== '/' ? loc.state.from : HOME[me.role]} replace /> : <Login />} />
    <Route path="/bai/:id/on-tap" element={<Guard><Quiz /></Guard>} /><Route path="/bai/:id/thuc-hanh/:task" element={<Guard><Practice /></Guard>} /><Route path="/bai/:id/choi/:game" element={<Guard><Play /></Guard>} />
    <Route path="/chung-nhan/:id" element={<Guard><Certificate /></Guard>} />
    <Route element={<Guard><Shell /></Guard>}>
      <Route path="/" element={<Courses />} /><Route path="/tien-do" element={<Guard roles={['student']}><MyProgress /></Guard>} /><Route path="/chung-nhan" element={<Guard roles={['student']}><Certificates /></Guard>} /><Route path="/du-an" element={<Guard roles={['student']}><Projects /></Guard>} /><Route path="/du-an/:course" element={<Guard roles={['student']}><Project /></Guard>} /><Route path="/nhan-vat" element={<Guard roles={['student']}><Hangar /></Guard>} /><Route path="/khoa/:course" element={<FlightMap />} /><Route path="/bai/:id" element={<Lesson />} /><Route path="/phan-thuong" element={<Guard roles={['student']}><Rewards /></Guard>} /><Route path="/gop-y" element={<Feedback />} /><Route path="/cai-dat" element={<Settings />} />
      <Route path="/giang-vien" element={<Guard roles={['teacher', 'admin']}><Teacher /></Guard>} /><Route path="/giang-vien/hoc-sinh/:student/tien-do" element={<Guard roles={['teacher', 'admin']}><Progress /></Guard>} /><Route path="/giang-vien/hoc-sinh/:student/du-an/:course" element={<Guard roles={['teacher', 'admin']}><ProjectReview /></Guard>} /><Route path="/giang-vien/hoc-sinh/:student/bai/:lesson" element={<Guard roles={['teacher', 'admin']}><Review /></Guard>} />
      <Route path="/app-admin" element={<Guard roles={['admin']}><Admin /></Guard>} /></Route>
    <Route path="*" element={<Navigate to="/" replace />} /></Routes></Suspense>;
}
