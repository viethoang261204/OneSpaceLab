import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { KeyRound, Lock, LockOpen, Pencil, Search, UserPlus, UsersRound } from 'lucide-react';
import type { AdminUser, ClassInfo, Role } from '../../../shared/types.ts';
import { api, fmtDate, useApi } from '../../lib/api.ts';
import { useMe } from '../../lib/session.tsx';
import { ErrorBox, Loading, Port, useToast } from '../../ui/kit.tsx';
import { AccountPort, ManyPort, ResetPort } from './AccountPorts.tsx';
import { plain } from './people.ts';

export const ROLE: Record<Role, string> = { student: 'Học sinh', teacher: 'Giảng viên', admin: 'Quản trị' };
const PAGE = 60;
type Dialog = { kind: 'new' | 'many' } | { kind: 'edit' | 'reset'; user: AdminUser } | { kind: 'move' } | { kind: 'active'; users: AdminUser[]; active: boolean };

export function PeopleTab() {
  const me = useMe(); const toast = useToast();
  const users = useApi<AdminUser[]>('/admin/users'), classes = useApi<ClassInfo[]>('/admin/classes');
  const [params, setParams] = useSearchParams();
  const klass = params.get('lop') ?? '';
  const [q, setQ] = useState(''); const [role, setRole] = useState<Role | ''>(''); const [status, setStatus] = useState('');
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set()); const [shown, setShown] = useState(PAGE); const [dialog, setDialog] = useState<Dialog | null>(null);
  if (!users.data) return users.error ? <ErrorBox message={users.error} onRetry={users.reload} /> : <Loading label="Đang tải tài khoản" />;

  const key = plain(q), all = users.data, cls = classes.data ?? [];
  const list = all.filter((u) => (!role || u.role === role) && (!klass || (klass === 'khong' ? u.role === 'student' && u.classId === null : u.classId === Number(klass))) && (!status || u.active === (status === 'mo')) && plain(`${u.name} ${u.username}`).includes(key));
  // Chỉ thao tác trên người đang nhìn thấy trong bộ lọc, tránh sửa nhầm người đã bị lọc ẩn.
  const chosen = list.filter((u) => picked.has(u.id) && u.id !== me.id), can = list.filter((u) => u.id !== me.id);
  const toggle = (id: number) => setPicked((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const setClass = (v: string) => { setParams(v ? { tab: 'tai-khoan', lop: v } : { tab: 'tai-khoan' }, { replace: true }); setShown(PAGE); };
  const saved = (msg?: string) => { users.reload(); classes.reload(); if (msg) toast(msg); };
  const close = () => setDialog(null);
  const filtered = !!(q || role || klass || status);

  return <>
    <div className="qt-bar">
      <p><b>{list.length}</b> {filtered ? `trong ${all.length} tài khoản` : 'tài khoản'}</p>
      <button className="btn quiet" onClick={() => setDialog({ kind: 'many' })}><UsersRound size={20} aria-hidden />Tạo nhiều học sinh</button>
      <button className="btn" onClick={() => setDialog({ kind: 'new' })}><UserPlus size={20} aria-hidden />Tạo tài khoản</button>
    </div>
    <div className="qt-filters">
      <div className="qt-find"><Search size={19} aria-hidden /><input type="search" className="input" aria-label="Tìm tài khoản" placeholder="Tìm theo tên hoặc tên đăng nhập" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} /></div>
      <select className="input" aria-label="Lọc vai trò" value={role} onChange={(e) => setRole(e.target.value as Role | '')}><option value="">Mọi vai trò</option>{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <select className="input" aria-label="Lọc lớp" value={klass} onChange={(e) => setClass(e.target.value)}><option value="">Mọi lớp</option>{cls.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="khong">Chưa có lớp</option></select>
      <select className="input" aria-label="Lọc trạng thái" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Mọi trạng thái</option><option value="mo">Đang dùng</option><option value="khoa">Đang khoá</option></select>
    </div>
    {(users.error || classes.error) && <ErrorBox message={'Chưa cập nhật được danh sách. ' + (users.error ?? classes.error)} onRetry={() => saved()} />}
    {chosen.length > 0 && <div className="qt-bulk on-deep" role="region" aria-label="Thao tác với người đã chọn"><b>Đã chọn {chosen.length}</b>
      <button className="btn quiet small" disabled={!chosen.some((u) => u.role === 'student')} onClick={() => setDialog({ kind: 'move' })}>Chuyển lớp</button>
      <button className="btn quiet small" disabled={!chosen.some((u) => u.active)} onClick={() => setDialog({ kind: 'active', users: chosen.filter((u) => u.active), active: false })}>Khoá</button>
      <button className="btn quiet small" disabled={chosen.every((u) => u.active)} onClick={() => setDialog({ kind: 'active', users: chosen.filter((u) => !u.active), active: true })}>Mở khoá</button>
      <button className="btn quiet small" onClick={() => setPicked(new Set())}>Bỏ chọn</button></div>}
    {list.length === 0 ? <div className="panel empty"><h2>Không có tài khoản nào khớp</h2><p>Thử từ khoá khác hoặc bỏ bớt bộ lọc.</p><button className="btn quiet" onClick={() => { setQ(''); setRole(''); setStatus(''); setClass(''); }}>Bỏ hết bộ lọc</button></div>
      : <div className="panel qt-tablewrap"><table className="qt-table">
        <thead><tr><th className="pick"><label className="qt-box"><input type="checkbox" aria-label={`Chọn cả ${can.length} người trong danh sách`} disabled={!can.length} checked={can.length > 0 && chosen.length === can.length} ref={(el) => { if (el) el.indeterminate = chosen.length > 0 && chosen.length < can.length; }} onChange={(e) => setPicked(e.target.checked ? new Set(can.map((u) => u.id)) : new Set())} /></label></th><th>Họ tên</th><th>Vai trò</th><th>Lớp</th><th>Trạng thái</th><th>Vào gần nhất</th><th className="num">Sao</th><th><span className="sr">Thao tác</span></th></tr></thead>
        <tbody>{list.slice(0, shown).map((u) => <tr key={u.id} className={u.role + (u.active ? '' : ' off')}>
          <td className="pick"><label className="qt-box"><input type="checkbox" aria-label={`Chọn ${u.name}`} disabled={u.id === me.id} checked={picked.has(u.id) && u.id !== me.id} onChange={() => toggle(u.id)} /></label></td>
          <td className="name"><b>{u.name}</b><span>{u.username}</span></td>
          <td className="role">{ROLE[u.role]}</td><td className="klass">{u.className ?? (u.role === 'student' ? 'Chưa có lớp' : '')}</td>
          <td className="state"><span className={'tag ' + (u.active ? 'ok' : 'bad')}>{u.active ? 'Đang dùng' : 'Đang khoá'}</span></td>
          <td className="seen">{u.lastActive ? fmtDate(u.lastActive) : 'Chưa vào'}</td><td className="num">{u.role === 'student' ? u.stars : ''}</td>
          <td className="act"><button className="icon-btn" title="Sửa" aria-label={`Sửa ${u.name}`} onClick={() => setDialog({ kind: 'edit', user: u })}><Pencil size={19} /></button>
            <button className="icon-btn" title="Đặt lại mật khẩu" aria-label={`Đặt lại mật khẩu của ${u.name}`} onClick={() => setDialog({ kind: 'reset', user: u })}><KeyRound size={19} /></button>
            <button className="icon-btn" title={u.active ? 'Khoá tài khoản' : 'Mở khoá tài khoản'} aria-label={`${u.active ? 'Khoá' : 'Mở khoá'} tài khoản ${u.name}`} disabled={u.id === me.id} onClick={() => setDialog({ kind: 'active', users: [u], active: !u.active })}>{u.active ? <Lock size={19} /> : <LockOpen size={19} />}</button></td>
        </tr>)}</tbody></table>
        {list.length > shown && <button className="btn quiet qt-more" onClick={() => setShown(shown + PAGE)}>Hiện thêm {Math.min(PAGE, list.length - shown)} người</button>}
      </div>}

    {(dialog?.kind === 'new' || dialog?.kind === 'edit') && <AccountPort user={dialog.kind === 'edit' ? dialog.user : undefined} users={all} classes={cls} defaultClass={Number(klass) || null} onClose={close} onSaved={saved} />}
    {dialog?.kind === 'many' && <ManyPort users={all} classes={cls} defaultClass={Number(klass) || null} onClose={close} onSaved={saved} />}
    {dialog?.kind === 'reset' && <ResetPort user={dialog.user} onClose={close} onSaved={saved} />}
    {dialog?.kind === 'move' && <BulkPort title={`Chuyển lớp cho ${chosen.filter((u) => u.role === 'student').length} học sinh`} users={chosen.filter((u) => u.role === 'student')} classes={cls} action="Chuyển lớp" onClose={close} onSaved={(m) => { setPicked(new Set()); saved(m); }}
      note={chosen.some((u) => u.role !== 'student') ? 'Giảng viên và quản trị trong danh sách chọn sẽ được bỏ qua.' : 'Điểm và bài đã nộp của các em được giữ nguyên.'} />}
    {dialog?.kind === 'active' && <BulkPort title={`${dialog.active ? 'Mở khoá' : 'Khoá'} ${dialog.users.length === 1 ? 'tài khoản ' + dialog.users[0].name : dialog.users.length + ' tài khoản'}?`} users={dialog.users} active={dialog.active} action={dialog.active ? 'Mở khoá' : 'Khoá'} onClose={close} onSaved={(m) => { setPicked(new Set()); saved(m); }}
      note={dialog.active ? 'Người dùng đăng nhập lại được bằng mật khẩu cũ.' : 'Người dùng bị đăng xuất ngay và không đăng nhập được cho tới khi mở khoá. Điểm và bài đã nộp vẫn còn.'} />}
  </>;
}

/** Sửa lần lượt từng tài khoản; ai hỏng thì giữ lại để thử tiếp, ai xong thì thôi. */
function BulkPort({ title, note, users, classes, active, action, onClose, onSaved }: { title: string; note: string; users: AdminUser[]; classes?: ClassInfo[]; active?: boolean; action: string; onClose: () => void; onSaved: (msg?: string) => void }) {
  const [left, setLeft] = useState(users); const [to, setTo] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(0); const [err, setErr] = useState('');
  const run = async () => {
    if (classes && !to) return setErr('Chọn lớp muốn chuyển tới.');
    setBusy(true); setErr(''); setDone(0); const bad: AdminUser[] = []; let why = '';
    for (const u of left) { try { await api('/admin/users/' + u.id, { method: 'PATCH', body: classes ? { classId: to === 'khong' ? null : Number(to) } : { active } }); } catch (e) { bad.push(u); why = (e as Error).message; } setDone((n) => n + 1); }
    setBusy(false);
    if (!bad.length) { onSaved(`${action} xong ${users.length} tài khoản.`); return onClose(); }
    onSavedPartial(); setLeft(bad); setErr(`Chưa xong ${bad.length} người: ${bad.slice(0, 3).map((u) => u.name).join(', ')}. ${why}`);
  };
  const [partial, setPartial] = useState(false); const onSavedPartial = () => setPartial(true);
  const shut = () => { if (busy) return; if (partial) onSaved(); onClose(); };
  return <Port title={title} onClose={shut} width={540}><p>{note}</p>
    {classes && <label className="field"><span>Lớp mới</span><select className="input" value={to} onChange={(e) => { setTo(e.target.value); setErr(''); }}><option value="">Chọn lớp</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="khong">Không thuộc lớp nào</option></select></label>}
    {err && <p className="qt-err" role="alert">{err}</p>}
    <div className="qt-foot"><button className="btn quiet" disabled={busy} onClick={shut}>Huỷ</button><button className={'btn ' + (active === false ? 'danger' : '')} disabled={busy} onClick={() => void run()}>{busy ? `Đang làm ${done}/${left.length}` : err && partial ? 'Thử lại' : action}</button></div>
  </Port>;
}
