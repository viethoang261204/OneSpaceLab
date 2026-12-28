import { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { LANG, setLang } from '../lib/i18n.ts';
import type { Lang } from '../lib/i18n.ts';

const LANGS: [Lang, string][] = [['vi', 'Ti\u1ebfng Vi\u1ec7t'], ['en', 'English']]; // tên ngôn ngữ luôn viết bằng chính ngôn ngữ đó
/** Quả cầu đổi ngôn ngữ. Đổi xong thì tải lại trang để mọi chữ và bài học cùng đổi. */
export function LangButton() {
  const [open, set] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) set(false); }; addEventListener('keydown', f); addEventListener('pointerdown', f); return () => { removeEventListener('keydown', f); removeEventListener('pointerdown', f); }; }, [open]);
  return <div className="lang" ref={box}><button type="button" className="item" aria-haspopup="menu" aria-expanded={open} aria-label="Ngôn ngữ / Language" onClick={() => set(!open)}><i><Globe size={22} aria-hidden /></i>{LANGS.find(([k]) => k === LANG)![1]}</button>
    {open && <div className="lang-menu" role="menu">{LANGS.map(([k, name]) => <button key={k} type="button" role="menuitemradio" aria-checked={k === LANG} lang={k} onClick={() => k === LANG ? set(false) : setLang(k)}>{name}{k === LANG && <Check size={18} aria-hidden />}</button>)}</div>}</div>;
}
