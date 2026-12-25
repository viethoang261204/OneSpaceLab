import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogOut } from 'lucide-react';
import type { Me } from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import { useMe, useSession } from '../lib/session.tsx';
import { setSound, sfx, soundOn } from '../lib/sound.ts';
import { useToast } from '../ui/kit.tsx';
import { Face } from '../ui/Hero.tsx';
import { Ro } from '../ui/Ro.tsx';
import '../styles/settings.css';

const ROLE = { student: 'Học sinh', teacher: 'Giảng viên', admin: 'Quản trị' };

export default function Settings() {
  const me = useMe(); const kid = me.role === 'student';
  if (me.mustChangePassword) return <div className="page st st-first">
    <Ro mood="think" skin={me.skin} size={92} />
    <h1>Đặt mật khẩu của riêng {kid ? 'em' : 'mình'}</h1>
    <p>{kid ? 'Mật khẩu em vừa dùng do trung tâm cấp nên có thể người khác cũng biết. Đổi sang mật khẩu mới để chỉ mình em mở được bài làm và điểm của em.' : 'Mật khẩu vừa dùng do quản trị viên cấp nên có thể người khác cũng biết. Thầy cô cần đổi mật khẩu mới trước khi xem dữ liệu lớp học.'}</p>
    <section className="panel"><PasswordForm me={me} first /></section>
    <Logout quiet />
  </div>;
  return <div className="page st">
    <h1>Cài đặt</h1>
    <div className="st-cols">
      <div className="st-side">
        <section className="panel st-me" aria-labelledby="st-me-h">
          <div className="st-face">{kid ? me.look.gender ? <Face look={me.look} size={128} /> : <Ro skin={me.skin} size={92} /> : <b aria-hidden>{me.name.trim().split(/\s+/).at(-1)![0]}</b>}</div>
          <h2 id="st-me-h">{me.name}</h2>
          <dl><div><dt>Tên đăng nhập</dt><dd>{me.username}</dd></div><div><dt>Vai trò</dt><dd>{ROLE[me.role]}</dd></div>{kid && <div><dt>Lớp</dt><dd>{me.className ?? 'Chưa xếp lớp'}</dd></div>}</dl>
          <p>{kid ? 'Tên hoặc lớp bị sai? Em báo thầy cô sửa giúp.' : me.role === 'teacher' ? 'Cần sửa tên? Thầy cô báo quản trị viên.' : 'Sửa tên tài khoản trong trang Quản trị.'}</p>
        </section>
        <Sound />
        <Logout />
      </div>
      <section className="panel" aria-labelledby="st-pw-h"><h2 id="st-pw-h">Đổi mật khẩu</h2><PasswordForm me={me} /></section>
    </div>
  </div>;
}

function Sound() {
  const [on, set] = useState(soundOn);
  return <label className="panel st-sound"><span><b>Âm thanh</b><small>Tiếng động khi chơi trò chơi và nhận thưởng, lưu trên máy này.</small></span>
    <input type="checkbox" role="switch" className="switch" checked={on} onChange={(e) => { setSound(e.target.checked); set(e.target.checked); sfx('good'); }} /></label>;
}

function Logout({ quiet }: { quiet?: boolean }) {
  const { logout } = useSession(); const toast = useToast(); const [busy, setBusy] = useState(false);
  return <button className={'btn quiet st-out' + (quiet ? ' small' : '')} disabled={busy} onClick={() => { setBusy(true); logout().catch((e: Error) => { toast(e.message, 'bad'); setBusy(false); }); }}><LogOut size={20} aria-hidden /> Đăng xuất</button>;
}

function PasswordForm({ me, first }: { me: Me; first?: boolean }) {
  const { setMe } = useSession(); const toast = useToast(); const go = useNavigate();
  const [v, set] = useState({ current: '', next: '', again: '' }), [show, setShow] = useState(false), [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ at: keyof typeof v | ''; text: string } | null>(null);
  const fail = (at: keyof typeof v | '', text: string) => { setErr({ at, text }); if (at) document.getElementById('st-' + at)?.focus(); };
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(null);
    if (!v.current) return fail('current', 'Nhập mật khẩu đang dùng.');
    if (v.next.length < 6) return fail('next', 'Mật khẩu mới cần ít nhất 6 ký tự.');
    if (v.next === v.current) return fail('next', 'Mật khẩu mới phải khác mật khẩu đang dùng.');
    if (v.next !== v.again) return fail('again', 'Hai lần nhập chưa giống nhau. Nhập lại mật khẩu mới.');
    setBusy(true);
    try {
      const m = await api<Me>('/me/password', { body: { current: v.current, next: v.next } });
      sfx('good'); toast('Đã đổi mật khẩu. Các máy khác đã được đăng xuất.'); setMe(m); if (first) return void go('/', { replace: true });
      set({ current: '', next: '', again: '' });
    } catch (x) { const t = (x as Error).message; fail(t.includes('hiện tại') ? 'current' : '', t); }
    setBusy(false);
  };
  const field = (k: keyof typeof v, label: string, hint?: string) => <label className="field"><span>{label}</span>
    <input id={'st-' + k} className="input" type={show ? 'text' : 'password'} autoComplete={k === 'current' ? 'current-password' : 'new-password'} maxLength={200} value={v[k]} onChange={(e) => { set({ ...v, [k]: e.target.value }); if (err?.at === k) setErr(null); }} aria-invalid={err?.at === k || undefined} aria-describedby={err?.at === k ? 'st-err' : undefined} />
    {err?.at === k ? <em id="st-err" className="st-err" role="alert">{err.text}</em> : hint && <small>{hint}</small>}</label>;
  return <form className="st-form" onSubmit={(e) => void submit(e)} noValidate>
    <input type="text" name="username" autoComplete="username" value={me.username} readOnly hidden />
    {field('current', first ? 'Mật khẩu được cấp' : 'Mật khẩu đang dùng')}
    {field('next', 'Mật khẩu mới', 'Ít nhất 6 ký tự. Ghép vài từ dễ nhớ với con số là tốt nhất.')}
    {field('again', 'Nhập lại mật khẩu mới')}
    <button type="button" className="st-show" aria-pressed={show} onClick={() => setShow(!show)}>{show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}{show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</button>
    {err && !err.at && <p className="error-box" role="alert">{err.text}</p>}
    <button className="btn" disabled={busy}>{busy ? 'Đang đổi…' : 'Đổi mật khẩu'}</button>
  </form>;
}
