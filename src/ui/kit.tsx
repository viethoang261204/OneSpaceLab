import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Star, X } from 'lucide-react';
import { tokens } from '../lib/highlight.ts';
import { Ro } from './Ro.tsx';

export function Code({ children, className = '' }: { children: string; className?: string }) {
  return <pre className={'code ' + className} tabIndex={0}><code>{tokens(children).map((t, i) => t.c ? <span key={i} className={t.c}>{t.t}</span> : t.t)}</code></pre>;
}
export function Loading({ label = 'Đang tải' }: { label?: string }) { return <div className="loading" role="status"><Ro mood="fly" size={90} /><span className="sr">{label}</span></div>; }
export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) { return <div className="error-box" role="alert"><p>{message}</p>{onRetry && <button className="btn quiet small" style={{ marginTop: 10 }} onClick={onRetry}>Thử lại</button>}</div>; }
export function Stars({ n, size = 20 }: { n: number; size?: number }) { return <span className="stars-row" role="img" aria-label={`${n} trên 3 sao`}>{[1, 2, 3].map((i) => <Star key={i} size={size} fill={i <= n ? '#FFD36E' : 'none'} color={i <= n ? '#D99A1C' : '#8FA5C9'} />)}</span>; }
export function ScoreTag({ value }: { value: number | null }) { return value == null ? <span className="tag">Chưa có</span> : <span className={'tag ' + (value >= 80 ? 'ok' : value >= 50 ? 'warn' : 'bad')}>{value}</span>; }
/** Gắn làm ref cho mục đang chọn của thanh tab cuộn ngang: kéo mục đó vào giữa để không bị khuất trên điện thoại. */
export const centerTab = (el: HTMLElement | null) => { const p = el?.parentElement; if (p && p.scrollWidth > p.clientWidth) p.scrollLeft = el!.offsetLeft - p.offsetLeft - (p.clientWidth - el!.offsetWidth) / 2; };
/** Hộp thoại "cửa sổ tàu". Luôn render có điều kiện: {open && <Port …>} */
export function Port({ title, onClose, children, width }: { title: ReactNode; onClose: () => void; children: ReactNode; width?: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} className="port" style={width ? { width: `min(${width}px, calc(100vw - 24px))` } : undefined} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}>
    <div className="port-body"><div className="port-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Đóng"><X /></button></div>{children}</div></dialog>;
}
const ToastCtx = createContext<(text: string, kind?: 'ok' | 'bad') => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastHost({ children }: { children: ReactNode }) {
  const [list, set] = useState<{ id: number; text: string; kind: string }[]>([]); const n = useRef(0);
  const push = useCallback((text: string, kind = 'ok') => { const id = ++n.current; set((l) => [...l.slice(-2), { id, text, kind }]); setTimeout(() => set((l) => l.filter((t) => t.id !== id)), 4500); }, []);
  return <ToastCtx.Provider value={push}>{children}<div className="toasts" aria-live="polite">{list.map((t) => <div key={t.id} className={'toast ' + t.kind}>{t.text}</div>)}</div></ToastCtx.Provider>;
}
/** Sao giấy rơi khi thắng. */
export function Confetti() {
  const [bits] = useState(() => Array.from({ length: 44 }, (_, i) => ({ x: Math.random() * 100, d: Math.random() * .7, r: Math.random() * 720 - 360, c: ['#45D0E8', '#F5A08D', '#FFD36E', '#8FE0C4'][i % 4], s: 10 + Math.random() * 16 })));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  return <div aria-hidden style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 60 }}>{bits.map((b, i) => <svg key={i} ref={(el) => { el?.animate([{ transform: 'translateY(-10vh) rotate(0)' }, { transform: `translateY(112vh) rotate(${b.r}deg)` }], { duration: 2300 + b.d * 1500, delay: b.d * 700, fill: 'both', easing: 'cubic-bezier(.3,.2,.7,1)' }); }} width={b.s} height={b.s} viewBox="0 0 24 24" style={{ position: 'absolute', left: b.x + '%', top: 0 }}><path d="M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" fill={b.c} /></svg>)}</div>;
}
