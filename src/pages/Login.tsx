import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { Me } from '../../shared/types.ts';
import { api, ApiError } from '../lib/api.ts';
import { useSession } from '../lib/session.tsx';
import { sfx } from '../lib/sound.ts';
import { Planet } from '../ui/Planet.tsx';
import { LangButton } from '../ui/LangButton.tsx';
import { Ro } from '../ui/Ro.tsx';
import type { RoMood } from '../ui/Ro.tsx';
import '../styles/login.css';

// Cả màn hình là logo phóng to: thân tàu, ô cửa sổ, tàu Rô, và luồng khói tràn qua viền thành mặt nền của form.
const LAUNCH_MS = 1300;
const RO_TILT: Record<RoMood, number> = { hi: -8, think: 10, cheer: 0, sad: 16, sleep: 24, fly: 38 }; // góc nghiêng có sẵn trong <Ro>
const HEADING: Record<RoMood, number> = { hi: 40, think: 22, cheer: 40, sad: 66, sleep: 46, fly: 40 }; // góc bay thật trong cảnh này
const ORBITS = [{ r: .55, size: .2, sec: 150, ids: [1, 5, 9] }, { r: .86, size: .25, sec: 240, ids: [2, 3, 4, 6, 7, 8, 10] }];
const STARS = [[-.42, -.56, .085], [-.62, -.2, .06], [.5, .42, .1], [.16, -.72, .05], [.68, -.3, .05]];
const DUST = Array.from({ length: 34 }, (_, i) => { const a = i * 2.39996, r = .16 + .8 * Math.sqrt((i + .5) / 34); return [Math.cos(a) * r, Math.sin(a) * r, i % 4 ? .006 : .011]; });
const star = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x + r * .16} ${y - r * .16} ${x + r} ${y}Q${x + r * .16} ${y + r * .16} ${x} ${y + r}Q${x - r * .16} ${y + r * .16} ${x - r} ${y}Q${x - r * .16} ${y - r * .16} ${x} ${y - r}Z`;

function scene(W: number, H: number, formH: number) {
  const wide = W >= 820 && W > H * 1.1;
  const pad = Math.min(120, Math.max(40, W * .06)), edge = pad + 360 + 70, top = Math.max(150, H - formH);
  const outer = wide ? H * .485 : Math.min(W * .56, top * .66), ring = outer * .115, R = outer - ring;
  const cx = wide ? Math.max((edge + W) / 2, edge + outer * .8) : W * .57, cy = wide ? H / 2 : top * .43;
  const S = R * (wide ? .98 : 1.06), t = HEADING.hi * Math.PI / 180, h = [Math.sin(t), -Math.cos(t)], p = [Math.cos(t), Math.sin(t)], w = S * .098;
  const n = [cx - R * .13, cy + R * .2]; // miệng ống xả: Rô luôn xoay quanh điểm này nên khói không bao giờ rời tàu
  const A = [n[0] - p[0] * w, n[1] - p[1] * w], B = [n[0] + p[0] * w, n[1] + p[1] * w], M = n;
  const back = (q: number[], d: number) => `${q[0] - h[0] * d} ${q[1] - h[1] * d}`;
  let smoke: string, fold: string, flow: string[];
  if (wide) {
    const qx = edge + R * .2, qy = cy + R * .66, bx = cx - R * .1;
    smoke = `M${A}C${back(A, R * .3)} ${qx + R * .3} ${qy} ${qx} ${qy}C${edge - 34} ${qy} ${edge + 6} ${H * .42} ${edge - 46} -20L-20 -20V${H + 20}H${bx}C${bx - R * .3} ${H - R * .1} ${back(B, R * .42)} ${B}Z`;
    fold = `M${M}C${back(M, R * .5)} ${qx + R * .28} ${H - R * .12} ${edge - R * .25} ${H + 20}H${bx}C${bx - R * .3} ${H - R * .1} ${back(B, R * .42)} ${B}Z`;
    flow = [`M${back(M, R * .1)}C${back(M, R * .55)} ${qx + R * .42} ${H - R * .2} ${qx + R * .12} ${H + 20}`, `M${back(B, R * .16)}C${back(B, R * .5)} ${bx - R * .42} ${H - R * .16} ${bx - R * .3} ${H + 20}`];
  } else {
    const ly = top * .8, ry = top * .99;
    smoke = `M${A}C${back(A, R * .5)} ${W * .2} ${ly} -20 ${ly}V${H + 400}H${W + 20}V${ry}C${W * .78} ${ry} ${back(B, R * .75)} ${B}Z`;
    fold = `M${M}C${back(M, R * .55)} ${W * .4} ${ry} ${W * .5} ${ry + 14}Q${W * .8} ${ry + 26} ${W + 20} ${ry + 12}V${ry}C${W * .78} ${ry} ${back(B, R * .75)} ${B}Z`;
    flow = [`M${back(M, R * .12)}C${back(M, R * .6)} ${W * .3} ${ly + 8} -20 ${ly + 16}`];
  }
  const far = Math.hypot(W, H);
  return { wide, top, pad, cx, cy, R, ring, outer, S, w, n, smoke, fold, flow, far, h, p };
}
type Scene = ReturnType<typeof scene>;
/** Tấm màn trắng buộc vào đuôi tàu khi tàu đã bay được `dist`; `wide` 0..1 là độ xoè. */
function curtain({ n, h, p, w, far }: Scene, dist: number, wide: number, f: number) {
  const at = (deep: number, side: number) => `${n[0] + h[0] * (dist - deep) + p[0] * side} ${n[1] + h[1] * (dist - deep) + p[1] * side}`;
  const side = w + wide * far * 1.3, wave = Math.sin(f * 13) * far * .05 * wide, mid = far * .62, end = far * 3.6;
  return `M${at(0, -w)}C${at(far * .2, -w)} ${at(far * .3, wave - side)} ${at(mid, wave - side)}L${at(end, wave - side)}L${at(end, side + wave)}L${at(mid, side + wave)}C${at(far * .3, side + wave)} ${at(far * .2, w)} ${at(0, w)}Z`;
}
/** Trời đã trắng hết thì giữ tấm màn thêm một nhịp cho trang mới hiện ra bên dưới, rồi tan dần. */
function veil() { const v = document.createElement('div'); v.className = 'dn-veil'; document.body.append(v); v.animate({ opacity: [1, 0] }, { duration: 500, delay: 300, easing: 'ease-out', fill: 'both' }); setTimeout(() => v.remove(), 850); }

function useScreen() {
  const [s, set] = useState(() => [innerWidth, innerHeight]);
  useEffect(() => {
    // Bàn phím ảo chỉ làm thấp màn hình: giữ nguyên cảnh để form không nhảy dưới tay.
    const f = () => set((o) => o[0] === innerWidth && innerHeight < o[1] && matchMedia('(pointer: coarse)').matches ? o : [innerWidth, innerHeight]);
    addEventListener('resize', f); return () => removeEventListener('resize', f);
  }, []);
  return s;
}

type Errs = { name?: string; pass?: string; form?: string };

export default function Login() {
  const { setMe } = useSession();
  const [W, H] = useScreen();
  const box = useRef<HTMLFormElement>(null), tow = useRef<HTMLDivElement>(null), neck = useRef<HTMLDivElement>(null), white = useRef<SVGPathElement>(null), blue = useRef<SVGPathElement>(null), nameRef = useRef<HTMLInputElement>(null), passRef = useRef<HTMLInputElement>(null);
  const [formH, setFormH] = useState(520);
  const [name, setName] = useState(''), [pass, setPass] = useState(''), [show, setShow] = useState(false);
  const [at, setAt] = useState<'name' | 'pass' | null>(null), [err, setErr] = useState<Errs>({}), [busy, setBusy] = useState(false), [go, setGo] = useState(false);
  useEffect(() => { const o = new ResizeObserver(() => box.current && setFormH(box.current.offsetHeight)); o.observe(box.current!); return () => o.disconnect(); }, []);

  const s = useMemo(() => scene(W, H, formH), [W, H, formH]);
  const failed = !!(err.name || err.pass || err.form);
  const mood: RoMood = go ? 'fly' : failed ? 'sad' : at === 'pass' ? 'sleep' : at === 'name' && name ? 'think' : 'hi';

  // Hai hiệu ứng này ngắn và là phản hồi khi em bấm nút, nên vẫn chạy cả trên máy đã tắt hiệu ứng của Windows (máy trường hay tắt cho nhẹ).
  const shake = () => { neck.current?.animate({ rotate: ['0deg', '-20deg', '18deg', '-15deg', '12deg', '-6deg', '0deg'] }, { duration: 760, easing: 'ease-in-out' }); };
  /** Tàu nhún lấy đà rồi lao đi, kéo màn trắng phủ kín màn hình. Tàu và màn vẽ chung một nhịp nên không rời nhau. */
  const fly = () => new Promise<void>((ok) => {
    const end = setTimeout(ok, LAUNCH_MS + 500); let t0 = 0; // tab bị ẩn thì trình duyệt ngừng vẽ, vẫn phải vào được app
    const step = (t: number) => {
      t0 ||= t; const f = Math.min(1, (t - t0) / LAUNCH_MS), g = Math.max(0, (f - .2) / .8), dist = s.far * (g ? 1.45 * g ** 2 : 0) - s.R * .16 * Math.sin(Math.min(1, f / .3) * Math.PI);
      if (tow.current) tow.current.style.translate = `${s.h[0] * dist}px ${s.h[1] * dist}px`;
      const k = g ** 2.6; blue.current?.setAttribute('d', curtain(s, dist, Math.min(1, k * 1.5), f)); white.current?.setAttribute('d', curtain(s, dist, k, f + .1));
      if (f < .86) requestAnimationFrame(step); else /* tới đây màn đã kín */ { clearTimeout(end); ok(); }
    };
    requestAnimationFrame(step);
  });
  const fail = (e: Errs) => { shake(); setErr(e); (e.name ? nameRef : e.pass ? passRef : null)?.current?.focus(); };
  async function submit(e: FormEvent) {
    e.preventDefault(); if (busy) return;
    const username = name.trim();
    if (!username || !pass) return fail({ name: username ? undefined : 'Em nhập tên đăng nhập nhé.', pass: pass ? undefined : 'Em nhập mật khẩu nhé.' });
    setBusy(true); setErr({});
    try {
      const me = await api<Me>('/login', { body: { username, password: pass } });
      (document.activeElement as HTMLElement | null)?.blur(); setGo(true); sfx('launch'); await fly(); veil();
      setMe(me);
    } catch (x) {
      const { status, message } = x as ApiError; setBusy(false); sfx('bad');
      if (status === 401) { fail({ pass: message }); passRef.current?.select(); } else fail(status === 403 ? { name: message } : { form: message });
    }
  }

  const place = (x: number, y: number, d: number): CSSProperties => ({ left: x - d / 2, top: y - d / 2, width: d, height: d });
  const seam = s.outer * 1.09;
  return (
    <main className={'dn' + (s.wide ? ' wide' : '') + (go ? ' go' : '')} style={{ '--pad': s.pad + 'px', '--top': s.top + 'px', '--in': `${-s.h[0] * s.R * .7}px ${-s.h[1] * s.R * .7}px` } as CSSProperties}>
      <div className="dn-scene" aria-hidden>
        <svg className="dn-full" width={W} height={H}>
          <g fill="none" stroke="var(--hull-line)" strokeWidth="3"><circle cx={s.cx} cy={s.cy} r={seam} /><path d={`M${s.cx + seam} ${s.cy}H${W}M${s.cx} ${s.cy - seam}V0M${s.cx} ${s.cy + seam}V${H}`} /></g>
        </svg>
        <div className="dn-sky" style={place(s.cx, s.cy, s.R * 2 + 4)}>
          <svg className="dn-full" width="100%" height="100%" viewBox="-1 -1 2 2">
            <circle r=".83" fill="#0a1f4a" /><circle r=".56" fill="#0f2a5e" />
            {DUST.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#bfebf5" opacity=".75" />)}
            {STARS.map(([x, y, r], i) => <path key={i} className="dn-star" style={{ animationDelay: -i * 1.3 + 's' }} d={star(x, y, r)} fill={i % 2 ? 'var(--sun)' : 'var(--coral)'} />)}
          </svg>
          {ORBITS.map((o) => o.ids.map((id, i) => {
            const d = o.size * s.R * (1 + (id % 3) * .14), r = o.r * s.R, a = `${i / o.ids.length * 360 - 50}deg`;
            return <div key={id} className="dn-orbit" style={{ '--a': a, '--r': r + 'px', '--sec': o.sec + 's', width: d, height: d, margin: -d / 2 } as CSSProperties}><Planet id={id} size={d} /></div>;
          }))}
        </div>
        <svg className="dn-full" width={W} height={H}>
          <circle cx={s.cx} cy={s.cy} r={s.R + s.ring / 2} fill="none" stroke="var(--ring)" strokeWidth={s.ring} />
          <circle cx={s.cx} cy={s.cy} r={s.R + s.ring * .1} fill="none" stroke="#1f9db6" strokeWidth={s.ring * .2} />
          {Array.from({ length: 12 }, (_, i) => { const a = (i * 30 + 15) * Math.PI / 180, r = s.R + s.ring * .6; return <circle key={i} cx={s.cx + Math.cos(a) * r} cy={s.cy + Math.sin(a) * r} r={s.ring * .13} fill="#1f9db6" />; })}
          <path d={s.smoke} fill="var(--foam)" /><path d={s.fold} fill="#d5f1f8" />
          {s.flow.map((d, i) => <path key={i} className="dn-flow" d={d} strokeWidth={s.w * .3} stroke={i || !s.wide ? 'var(--ring-soft)' : 'var(--foam)'} />)}
        </svg>
      </div>

      <form ref={box} className="dn-form" onSubmit={submit} noValidate>
        <img className="dn-logo" src={import.meta.env.BASE_URL + 'logo-word.png'} width={1000} height={372} alt="OneSpace" />
        <h1>Lên tàu thôi!</h1>
        <p className="dn-app"><b>OneSpace Lab</b>, học mà chơi</p>
        <div className="dn-field">
          <label htmlFor="dn-name">Tên đăng nhập</label>
          <input id="dn-name" ref={nameRef} className="input" name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" maxLength={60} value={name}
            onChange={(e) => { setName(e.target.value); setErr({}); }} onFocus={() => setAt('name')} onBlur={() => setAt(null)} aria-invalid={!!err.name} aria-describedby="dn-name-err" />
          <p id="dn-name-err" className="dn-err" role="alert">{err.name}</p>
        </div>
        <div className="dn-field">
          <label htmlFor="dn-pass">Mật khẩu</label>
          <div className="dn-pass">
            <input id="dn-pass" ref={passRef} className="input" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" maxLength={200} value={pass}
              onChange={(e) => { setPass(e.target.value); setErr({}); }} onFocus={() => setAt('pass')} onBlur={() => setAt(null)} aria-invalid={!!err.pass} aria-describedby="dn-pass-err" />
            <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>{show ? <EyeOff size={21} /> : <Eye size={21} />}</button>
          </div>
          <p id="dn-pass-err" className="dn-err" role="alert">{err.pass}</p>
        </div>
        <button className="btn dn-submit" aria-disabled={busy}>{go ? 'Cất cánh!' : busy ? 'Đang kiểm tra' : 'Đăng nhập'}</button>
        {err.form && <p className="dn-err" role="alert">{err.form}</p>}
        <LangButton />
      </form>
      <svg className="dn-full dn-over" width={W} height="100%" aria-hidden><path ref={blue} fill="#d5f1f8" /><path ref={white} fill="var(--foam)" /></svg>
      <div className="dn-tow" ref={tow} aria-hidden><div className="dn-fly" style={{ left: s.n[0] - s.S / 2, top: s.n[1] - s.S * .775, width: s.S, height: s.S }}>
        <div className="dn-head" style={{ rotate: HEADING[mood] + 'deg' }}><div className="dn-neck" ref={neck}><div className="dn-sway"><div style={{ rotate: -RO_TILT[mood] + 'deg' }}><Ro mood={mood} size={s.S} /></div></div></div></div>
      </div></div>
    </main>
  );
}
