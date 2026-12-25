import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LockOpen, Pencil, Plus, Rocket, Users } from 'lucide-react';
import type { AdminUser, ClassInfo } from '../../../shared/types.ts';
import { api, useApi } from '../../lib/api.ts';
import { ErrorBox, Loading, useToast } from '../../ui/kit.tsx';

export function ClassesTab() {
  const classes = useApi<ClassInfo[]>('/admin/classes'), users = useApi<AdminUser[]>('/admin/users');
  const teachers = (users.data ?? []).filter((u) => u.role === 'teacher');
  const [name, setName] = useState(''); const [teacher, setTeacher] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const toast = useToast();
  if (!classes.data) return classes.error ? <ErrorBox message={classes.error} onRetry={classes.reload} /> : <Loading label="Đang tải lớp học" />;
  const create = async () => {
    if (!name.trim()) return setErr('Nhập tên lớp.');
    setBusy(true); setErr('');
    try { await api('/admin/classes', { body: { name, teacherId: teacher ? Number(teacher) : null } }); toast(`Đã tạo lớp ${name.trim()}.`); setName(''); setTeacher(''); classes.reload(); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return <>
    <form className="panel qt-newclass" onSubmit={(e) => { e.preventDefault(); void create(); }}>
      <label className="field"><span>Tên lớp mới</span><input className="input" value={name} maxLength={60} placeholder="Python Sao Mai" onChange={(e) => { setName(e.target.value); setErr(''); }} /></label>
      <label className="field"><span>Giảng viên</span><TeacherSelect teachers={teachers} value={teacher} onChange={setTeacher} /></label>
      <button className="btn" disabled={busy}><Plus size={20} aria-hidden />Tạo lớp</button>
      {err && <p className="qt-err" role="alert">{err}</p>}
    </form>
    {users.error && <ErrorBox message={'Chưa tải được danh sách giảng viên. ' + users.error} onRetry={users.reload} />}
    {classes.data.length === 0 ? <div className="panel empty"><h2>Chưa có lớp nào</h2><p>Tạo lớp đầu tiên ở khung phía trên, rồi thêm học sinh ở mục Tài khoản.</p></div>
      : <ul className="qt-classes">{classes.data.map((c) => <ClassRow key={c.id} c={c} teachers={teachers} ready={!!users.data} onSaved={classes.reload} />)}</ul>}
  </>;
}

function TeacherSelect({ teachers, value, onChange, label, disabled }: { teachers: AdminUser[]; value: string; onChange: (v: string) => void; label?: string; disabled?: boolean }) {
  return <select className="input" aria-label={label} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}><option value="">Chưa có giảng viên</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}{t.active ? '' : ' (đang khoá)'}</option>)}</select>;
}

function ClassRow({ c, teachers, ready, onSaved }: { c: ClassInfo; teachers: AdminUser[]; ready: boolean; onSaved: () => void }) {
  const [draft, setDraft] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const toast = useToast();
  const save = async (body: object, done: string) => {
    setBusy(true); setErr('');
    try { await api('/admin/classes/' + c.id, { method: 'PATCH', body }); toast(done); setDraft(null); onSaved(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return <li className="panel qt-class">
    {draft === null ? <div className="qt-classname"><h2>{c.name}</h2><button className="icon-btn" aria-label={`Đổi tên lớp ${c.name}`} onClick={() => setDraft(c.name)}><Pencil size={18} /></button></div>
      : <form className="qt-rename" onSubmit={(e) => { e.preventDefault(); if (!draft.trim()) return setErr('Nhập tên lớp.'); void save({ name: draft }, 'Đã đổi tên lớp.'); }}><input autoFocus className="input" aria-label="Tên lớp" maxLength={60} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setDraft(null)} /><button className="btn ring small" disabled={busy}>Lưu tên</button><button type="button" className="btn quiet small" onClick={() => { setDraft(null); setErr(''); }}>Huỷ</button></form>}
    <label className="field"><span>Giảng viên</span>{ready ? <TeacherSelect teachers={teachers} value={c.teacherId ? String(c.teacherId) : ''} disabled={busy} onChange={(v) => void save({ teacherId: v ? Number(v) : null }, 'Đã đổi giảng viên.')} /> : <span>{c.teacherName ?? 'Chưa có giảng viên'}</span>}</label>
    {err && <p className="qt-err" role="alert">{err}</p>}
    <div className="qt-classlinks"><Link className="btn quiet small" to={`?tab=tai-khoan&lop=${c.id}`}><Users size={17} aria-hidden />{c.students} học sinh</Link><Link className="btn quiet small" to={`?tab=mo-bai&lop=${c.id}`}><LockOpen size={17} aria-hidden />Mở bài cho lớp</Link><Link className="btn quiet small" to={`/giang-vien?lop=${c.id}&muc=khoa-hoc`}><Rocket size={17} aria-hidden />Mở khóa học</Link></div>
  </li>;
}
