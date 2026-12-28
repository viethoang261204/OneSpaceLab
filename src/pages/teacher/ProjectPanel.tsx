import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { ProjectBoard } from '../../../shared/types.ts';
import { api, fmtDate, useApi } from '../../lib/api.ts';
import { ErrorBox, Loading, useToast } from '../../ui/kit.tsx';
import { StatusTag } from '../project/parts.tsx';
import { byName } from './data.ts';

type Row = ProjectBoard['rows'][number];
/** Dự án cuối khóa của cả lớp: chọn lúc mở, xem ai đã gửi. Dự án chờ duyệt lên đầu. */
export function ProjectPanel({ classId, className, course, onCourse }: { classId: number; className: string; course: string | null; onCourse: (id: string) => void }) {
  const base = `/teacher/classes/${classId}/projects`, { data: d, error, reload, setData } = useApi<ProjectBoard>(base + (course ? '?khoa=' + encodeURIComponent(course) : '')), [busy, setBusy] = useState(false), toast = useToast();
  if (!d) return error ? <ErrorBox message={error} onRetry={reload} /> : <Loading label="Đang tải dự án" />;
  const name = d.courses.find((c) => c.id === d.course)!.name, done = (r: Row) => d.lessons > 0 && r.lessonsDone === d.lessons;
  const rank = (r: Row) => r.project?.status === 'cho-duyet' ? 0 : r.project?.status === 'can-sua' ? 2 : r.project?.status === 'nhap' ? 3 : r.project ? 4 : 5, rows = [...d.rows].sort((a, b) => rank(a) - rank(b) || byName(a, b));
  const save = async (v: string) => { setBusy(true); try { setData(await api<ProjectBoard>(`${base}?khoa=${d.course}`, { method: 'PUT', body: { open: v === '' ? null : v === 'mo' } })); toast(`Đã lưu dự án ${name} cho lớp ${className}.`); } catch (e) { toast((e as Error).message, 'bad'); } finally { setBusy(false); } };
  const wait = rows.filter((r) => r.project?.status === 'cho-duyet').length, ok = rows.filter((r) => r.project?.status === 'dat').length;
  return <div className="gv-prog">
    <div className="gv-row"><p>{wait ? <><b>{wait} dự án</b> đang chờ duyệt. </> : 'Không có dự án chờ duyệt. '}<b>{ok}/{rows.length}</b> em có dự án {name} đã duyệt.</p>
      <div className="gv-tools da-tools">
        <label className="gv-pick"><span>Khóa</span><select className="input" value={d.course} onChange={(e) => onCourse(e.target.value)}>{d.courses.map((c) => <option key={c.id} value={c.id}>{c.name}{c.waiting ? ` (${c.waiting} chờ duyệt)` : ''}</option>)}</select></label>
        <label className="gv-pick"><span>Phần dự án</span><select className="input" disabled={busy} value={d.rule === null ? '' : d.rule ? 'mo' : 'khoa'} onChange={(e) => void save(e.target.value)}><option value="">{d.lessons ? 'Tự mở khi em học xong khóa' : 'Chưa mở'}</option><option value="mo">Mở cho cả lớp</option><option value="khoa">Khoá với cả lớp</option></select></label></div></div>
    {!rows.length ? <p>Lớp chưa có học sinh.</p> : <ul className="panel da-rows">{rows.map((r) => { const p = r.project, body = <>
      <b>{r.name}</b><span className="da-what">{p?.title || (p ? 'Chưa đặt tên' : !r.courseOpen ? 'Khóa học chưa mở với em' : r.open ? 'Chưa bắt đầu' : 'Phần dự án chưa mở')}{p?.submittedAt && p.status !== 'nhap' && <small>Gửi lúc {fmtDate(p.submittedAt)}</small>}</span>
      <span>{d.lessons > 0 && <>{r.lessonsDone}/{d.lessons} bài{done(r) && <small>Đã xong khóa</small>}</>}</span>
      <span>{p && <StatusTag status={p.status} />}</span></>;
      return <li key={r.id}>{p && p.status !== 'nhap' ? <Link to={`/giang-vien/hoc-sinh/${r.id}/du-an/${d.course}`}>{body}<ArrowRight size={18} aria-hidden /></Link> : <div>{body}<i /></div>}</li>; })}</ul>}
  </div>;
}
