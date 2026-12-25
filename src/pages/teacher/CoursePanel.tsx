import { useState } from 'react';
import { Lock, LockOpen } from 'lucide-react';
import type { CourseBoard } from '../../../shared/types.ts';
import { api, useApi } from '../../lib/api.ts';
import { ErrorBox, Loading, useToast } from '../../ui/kit.tsx';
import { byName } from './data.ts';

/** Mở hoặc khoá từng khóa cho cả lớp, và đặt riêng cho từng em. Luật riêng của em thắng luật của lớp. */
export function CoursePanel({ classId, className }: { classId: number; className: string }) {
  const path = `/teacher/classes/${classId}/courses`, { data, error, reload, setData } = useApi<CourseBoard>(path), [busy, setBusy] = useState(false), toast = useToast();
  if (!data) return error ? <ErrorBox message={error} onRetry={reload} /> : <Loading label="Đang tải khóa học" />;
  const save = async (courseId: number, open: boolean | null, done: string, studentId?: number) => {
    setBusy(true);
    try { setData(await api<CourseBoard>(path, { method: 'PUT', body: { courseId, open, studentId } })); toast(done); } catch (e) { toast((e as Error).message, 'bad'); } finally { setBusy(false); }
  };
  const ruleOf = (scope: string, id: number, course: number) => data.rules.find((r) => r.scope === scope && r.scopeId === id && r.courseId === course)?.open;
  return <div className="gv-courses">{data.courses.map((c) => {
    const klass = ruleOf('class', classId, c.id) ?? c.byDefault, own = data.students.filter((s) => ruleOf('student', s.id, c.id) !== undefined).length;
    const inside = data.students.filter((s) => ruleOf('student', s.id, c.id) ?? klass).length;
    return <section key={c.id} className="panel" aria-labelledby={'kh' + c.id}>
      <header><div><h2 id={'kh' + c.id}>{c.name}</h2><p>{c.lessons ? `${c.lessons} bài học` : 'Chưa có bài học. Mở trước cũng được, bài sẽ hiện khi có.'}</p></div>
        <label className="gv-course-sw"><span>{klass ? <LockOpen size={18} aria-hidden /> : <Lock size={18} aria-hidden />}{klass ? 'Đang mở cho lớp' : 'Đang khoá với lớp'}</span>
          <input type="checkbox" role="switch" className="switch" aria-label={`Mở ${c.name} cho lớp ${className}`} checked={klass} disabled={busy} onChange={(e) => void save(c.id, e.target.checked, `Đã ${e.target.checked ? 'mở' : 'khoá'} ${c.name} cho lớp ${className}.`)} /></label></header>
      <details><summary>{inside}/{data.students.length} em vào được{own > 0 && `, ${own} em đặt riêng`}</summary>
        {data.students.length ? <ul>{[...data.students].sort(byName).map((s) => { const r = ruleOf('student', s.id, c.id);
          return <li key={s.id}><span><b>{s.name}</b>{!s.active && ' (tài khoản đang khoá)'}</span>
            <select className="input" aria-label={`${c.name} với ${s.name}`} disabled={busy} value={r === undefined ? '' : r ? 'mo' : 'khoa'} onChange={(e) => { const v = e.target.value; void save(c.id, v === '' ? null : v === 'mo', `Đã lưu ${c.name} cho ${s.name}.`, s.id); }}>
              <option value="">Theo lớp ({klass ? 'mở' : 'khoá'})</option><option value="mo">Mở riêng cho em</option><option value="khoa">Khoá riêng em</option></select></li>; })}</ul> : <p>Lớp chưa có học sinh.</p>}
      </details></section>; })}</div>;
}
