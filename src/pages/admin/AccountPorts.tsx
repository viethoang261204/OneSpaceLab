import { useState } from 'react';
import { Copy, Download, RefreshCw, Trash2 } from 'lucide-react';
import type { AdminUser, ClassInfo, Role } from '../../../shared/types.ts';
import { STUDENT_PASSWORD } from '../../../shared/catalog.ts';
import { api, ApiError } from '../../lib/api.ts';
import { useMe } from '../../lib/session.tsx';
import { Port } from '../../ui/kit.tsx';
import { download, makePassword, makeUsername, parseNames, plain, toCsv, toTsv } from './people.ts';

const names = (users: AdminUser[]) => new Set(users.map((u) => u.username));
function ClassSelect({ classes, value, onChange }: { classes: ClassInfo[]; value: string; onChange: (v: string) => void }) {
  return <label className="field"><span>Lớp</span><select className="input" value={value} onChange={(e) => onChange(e.target.value)}><option value="">Chưa xếp lớp</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>;
}
function PasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <div className="field"><label htmlFor="qt-pass"><b>Mật khẩu</b></label><div className="qt-pass"><input id="qt-pass" className="input" autoComplete="off" spellCheck={false} value={value} maxLength={200} onChange={(e) => onChange(e.target.value)} /><button type="button" className="icon-btn" aria-label="Đổi mật khẩu gợi ý khác" title="Gợi ý khác" onClick={() => onChange(makePassword())}><RefreshCw size={19} /></button></div><small>Ít nhất 6 ký tự.</small></div>;
}
const ONCE = 'Chép lại ngay: mật khẩu chỉ hiện một lần. ', KID_NOTE = '';
function KidPassword() { return <div className="field"><b>Mật khẩu</b><p className="qt-kidpass">{STUDENT_PASSWORD}</p></div>; }
function CopyButton({ text, label = 'Chép' }: { text: string; label?: string }) {
  const [s, set] = useState('');
  return <button type="button" className="btn quiet" onClick={async () => { try { await navigator.clipboard.writeText(text); set('Đã chép'); } catch { set('Máy không cho chép, hãy bôi đen'); } setTimeout(() => set(''), 2500); }}><Copy size={18} aria-hidden /><span aria-live="polite">{s || label}</span></button>;
}
function Credentials({ name, username, password, note, onClose }: { name: string; username: string; password: string; note: string; onClose: () => void }) {
  return <Port title={`Thông tin đăng nhập của ${name}`} onClose={onClose} width={540}>
    <dl className="qt-cred"><div><dt>Tên đăng nhập</dt><dd>{username}</dd></div><div><dt>Mật khẩu</dt><dd>{password}</dd></div></dl>
    {note && <p>{note}</p>}
    <div className="qt-foot"><CopyButton text={`Tên đăng nhập: ${username}\nMật khẩu: ${password}`} /><button className="btn" onClick={onClose}>Xong</button></div></Port>;
}

export function AccountPort({ user, users, classes, defaultClass, onClose, onSaved }: { user?: AdminUser; users: AdminUser[]; classes: ClassInfo[]; defaultClass: number | null; onClose: () => void; onSaved: (msg?: string) => void }) {
  const me = useMe();
  const [name, setName] = useState(user?.name ?? ''), [username, setUsername] = useState<string | null>(null), [role, setRole] = useState<Role>(user?.role ?? 'student');
  const [klass, setKlass] = useState(String((user ? user.classId : defaultClass) ?? '')), [password, setPassword] = useState(makePassword), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [made, setMade] = useState('');
  const kid = role === 'student', promoted = user?.role === 'student' && !kid; // học sinh dùng mật khẩu chung, lên vai trò khác thì cần mật khẩu riêng
  const login = username ?? (name.trim() ? makeUsername(name, names(users)) : '');
  // `made` giữ đúng tên vừa tạo: tải lại danh sách xong thì tên gợi ý đã đổi sang tên khác vì trùng.
  const save = async () => {
    if (!name.trim()) return setErr('Nhập họ tên.');
    setBusy(true); setErr('');
    const classId = role === 'student' && klass ? Number(klass) : null;
    try {
      if (user) { await api('/admin/users/' + user.id, { method: 'PATCH', body: { name, role, classId, ...(promoted && { password }) } }); onSaved('Đã lưu ' + name.trim() + '.'); if (promoted) setMade(user.username); else onClose(); }
      else { await api('/admin/users', { body: { name, username: login, password, role, classId } }); setMade(login.trim().toLowerCase()); onSaved(); }
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  if (made) return <Credentials name={name.trim()} username={made} password={kid ? STUDENT_PASSWORD : password} note={kid ? KID_NOTE : ONCE + 'Lần đầu đăng nhập, người dùng sẽ được yêu cầu đổi mật khẩu.'} onClose={onClose} />;
  return <Port title={user ? 'Sửa tài khoản' : 'Tạo tài khoản'} onClose={() => !busy && onClose()} width={620}>
    <form className="qt-form" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <label className="field wide"><span>Họ tên</span><input autoFocus className="input" value={name} maxLength={80} onChange={(e) => { setName(e.target.value); setErr(''); }} /></label>
      <label className={'field' + (role !== 'student' && !user ? ' wide' : '')}><span>Vai trò</span><select className="input" value={role} disabled={user?.id === me.id} onChange={(e) => setRole(e.target.value as Role)}><option value="student">Học sinh</option><option value="teacher">Giảng viên</option><option value="admin">Quản trị</option></select></label>
      {role === 'student' && <ClassSelect classes={classes} value={klass} onChange={setKlass} />}
      {!user && <><label className="field"><span>Tên đăng nhập</span><input className="input" autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={60} value={login} onChange={(e) => setUsername(e.target.value)} /></label>{kid ? <KidPassword /> : <PasswordField value={password} onChange={setPassword} />}</>}
      {user && <p className="wide">Tên đăng nhập: <b>{user.username}</b> (không đổi được)</p>}
      {promoted && <PasswordField value={password} onChange={setPassword} />}
      {user && user.role !== 'student' && kid && <p className="wide qt-outcome warn">Mật khẩu sẽ thành {STUDENT_PASSWORD} như mọi học sinh, và người này bị đăng xuất.</p>}
      {role === 'admin' && user?.role !== 'admin' && <p className="wide qt-outcome warn">Người này sẽ có toàn quyền quản trị, giống như bạn.</p>}
      {user?.role === 'teacher' && role !== 'teacher' && <p className="wide qt-outcome warn">Các lớp người này đang dạy sẽ thành chưa có giảng viên.</p>}
      {err && <p className="wide qt-err" role="alert">{err}</p>}
      <div className="wide qt-foot"><button type="button" className="btn quiet" disabled={busy} onClick={onClose}>Huỷ</button><button className="btn" disabled={busy}>{busy ? 'Đang lưu' : user ? 'Lưu thay đổi' : 'Tạo tài khoản'}</button></div>
    </form></Port>;
}

export function ResetPort({ user, onClose, onSaved }: { user: AdminUser; onClose: () => void; onSaved: () => void }) {
  const me = useMe(); const self = me.id === user.id, kid = user.role === 'student';
  const [password, setPassword] = useState(makePassword), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [made, setMade] = useState(false);
  if (made) return <Credentials name={user.name} username={user.username} password={kid ? STUDENT_PASSWORD : password} note={kid ? KID_NOTE : self ? ONCE : ONCE + 'Khi đăng nhập, người dùng sẽ được yêu cầu đổi mật khẩu.'} onClose={onClose} />;
  return <Port title={`Đặt lại mật khẩu của ${user.name}`} onClose={() => !busy && onClose()} width={560}>
    <form className="qt-form one" onSubmit={async (e) => { e.preventDefault(); if (!kid && password.length < 6) return setErr('Mật khẩu cần ít nhất 6 ký tự.'); setBusy(true); setErr('');
      try { await api('/admin/users/' + user.id, { method: 'PATCH', body: { password: kid ? STUDENT_PASSWORD : password } }); setMade(true); onSaved(); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } }}>
      <p>{kid ? <>Mật khẩu của em sẽ về <b>{STUDENT_PASSWORD}</b>. Em bị đăng xuất khỏi mọi máy và đăng nhập lại bằng mật khẩu này.</> : self ? 'Bạn đang đổi mật khẩu của chính mình.' : 'Mật khẩu cũ hết dùng được và người này bị đăng xuất khỏi mọi máy.'}</p>
      {!kid && <PasswordField value={password} onChange={(v) => { setPassword(v); setErr(''); }} />}
      {err && <p className="qt-err" role="alert">{err}</p>}
      <div className="qt-foot"><button type="button" className="btn quiet" disabled={busy} onClick={onClose}>Huỷ</button><button className="btn" disabled={busy}>{busy ? 'Đang lưu' : 'Đặt lại mật khẩu'}</button></div>
    </form></Port>;
}

interface Draft { key: number; name: string; username: string; status: 'wait' | 'ok' | 'bad'; error?: string }
const MAX = 200;
export function ManyPort({ users, classes, defaultClass, onClose, onSaved }: { users: AdminUser[]; classes: ClassInfo[]; defaultClass: number | null; onClose: () => void; onSaved: () => void }) {
  const [text, setText] = useState(''), [klass, setKlass] = useState(String(defaultClass ?? '')), [rows, setRows] = useState<Draft[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const className = classes.find((c) => String(c.id) === klass)?.name ?? '';
  const ok = rows?.filter((r) => r.status === 'ok') ?? [], left = rows?.filter((r) => r.status !== 'ok') ?? [], started = !!rows?.some((r) => r.status !== 'wait');
  const table = [['Họ tên', 'Tên đăng nhập', 'Mật khẩu', 'Lớp'], ...ok.map((r) => [r.name, r.username, STUDENT_PASSWORD, className])];
  const found = parseNames(text);
  const close = () => { if (!busy) onClose(); };
  const preview = () => {
    if (!found.length) return setErr('Dán ít nhất một họ tên, mỗi dòng một em.'); if (found.length > MAX) return setErr(`Mỗi lần tạo tối đa ${MAX} em. Danh sách đang có ${found.length} em.`);
    const long = found.find((n) => n.length > 80); if (long) return setErr(`Dòng này dài quá 80 ký tự: ${long.slice(0, 40)}...`);
    const taken = names(users); setErr(''); setRows(found.map((name, key) => ({ key, name, username: makeUsername(name, taken), status: 'wait' })));
  };
  const create = async () => {
    if (!rows) return; setBusy(true); setErr(''); const taken = new Set([...names(users), ...rows.map((r) => r.username)]);
    const put = (r: Draft) => setRows((l) => l!.map((x) => x.key === r.key ? r : x));
    for (const r of rows) {
      if (r.status === 'ok') continue; let cur = r;
      for (let i = 0; ; i++) {
        try { await api('/admin/users', { body: { name: cur.name, username: cur.username, role: 'student', classId: klass ? Number(klass) : null } }); put({ ...cur, status: 'ok', error: undefined }); break; }
        catch (e) { // vừa có người khác lấy mất tên đăng nhập: đổi tên rồi thử lại
          if (e instanceof ApiError && e.status === 409 && i < 20) { cur = { ...cur, username: makeUsername(cur.name, taken) }; continue; }
          put({ ...cur, status: 'bad', error: (e as Error).message }); break;
        }
      }
    }
    setBusy(false); onSaved();
  };
  const dup = (r: Draft) => r.status === 'wait' && (users.some((u) => u.role === 'student' && plain(u.name) === plain(r.name) && String(u.classId ?? '') === klass) || rows!.some((x) => x.key < r.key && plain(x.name) === plain(r.name)));
  return <Port title={!rows ? 'Tạo nhiều học sinh' : started && !busy && !left.length ? `Đã tạo ${ok.length} học sinh` : `Xem trước ${rows.length} học sinh`} onClose={close} width={860}>
    {!rows ? <form className="qt-form one" onSubmit={(e) => { e.preventDefault(); preview(); }}>
      <label className="field"><span>Danh sách họ tên, mỗi dòng một em</span><textarea autoFocus className="input" rows={9} value={text} placeholder={'Nguyễn Minh An\nTrần Bảo Ngọc\nLê Gia Huy'} onChange={(e) => { setText(e.target.value); setErr(''); }} />{found.length > 0 && <small>Đang có {found.length} em.</small>}</label>
      <ClassSelect classes={classes} value={klass} onChange={setKlass} />
      {err && <p className="qt-err" role="alert">{err}</p>}
      <div className="qt-foot"><button type="button" className="btn quiet" onClick={onClose}>Huỷ</button><button className="btn">Xem trước</button></div>
    </form> : <>
      <p>{started ? `Mật khẩu: ${STUDENT_PASSWORD}` : `Lớp: ${className || 'chưa xếp lớp'}. Mật khẩu: ${STUDENT_PASSWORD}`}</p>
      <div className="qt-preview" tabIndex={0} role="region" aria-label="Danh sách tài khoản"><table><thead><tr><th>Họ tên</th><th>Tên đăng nhập</th><th><span className="sr">Kết quả</span></th></tr></thead><tbody>{rows.map((r) => <tr key={r.key}><td>{r.name}{dup(r) && <small>Trùng tên với một em khác</small>}{r.error && <small className="bad">{r.error}</small>}</td><td><code>{r.username}</code></td><td>{r.status === 'ok' ? <span className="tag ok">Đã tạo</span> : r.status === 'bad' ? <span className="tag bad">Chưa tạo</span> : !busy && !started && <button className="icon-btn" aria-label={`Bỏ ${r.name}`} onClick={() => { const n = rows.filter((x) => x !== r); setRows(n.length ? n : null); }}><Trash2 size={18} /></button>}</td></tr>)}</tbody></table></div>
      <div className="qt-foot">
        {ok.length > 0 && !busy && <><CopyButton text={toTsv(table)} label="Chép bảng" /><button className="btn ring" onClick={() => download(`tai-khoan-${plain(className || 'hoc-sinh').replace(/[^a-z0-9]+/g, '-')}.csv`, toCsv(table))}><Download size={18} aria-hidden />Tải CSV</button></>}
        {!started && <button className="btn quiet" onClick={() => setRows(null)}>Sửa danh sách</button>}
        {left.length > 0 ? <button className="btn" disabled={busy} onClick={() => void create()}>{busy ? `Đang tạo ${ok.length}/${rows.length}` : started ? `Thử lại ${left.length} em chưa tạo` : `Tạo ${rows.length} tài khoản`}</button> : <button className="btn quiet" onClick={close}>Đóng</button>}
      </div></>}
  </Port>;
}
