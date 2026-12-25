import { useMemo } from 'react';
import { tokens } from '../../lib/highlight.ts';
import type { Tok } from '../../lib/highlight.ts';

/** Code có số dòng. Số dòng vẽ bằng CSS nên bôi đen chép ra không bị dính số. */
export function CodeView({ code, label, badLine }: { code: string; label: string; badLine?: number | null }) {
  const lines = useMemo(() => {
    const out: Tok[][] = [[]];
    for (const t of tokens(code.replace(/\r\n?/g, '\n').replace(/\n+$/, ''))) t.t.split('\n').forEach((s, i) => { if (i) out.push([]); if (s) out.at(-1)!.push({ t: s, c: t.c }); });
    return out;
  }, [code]);
  return <pre className="code gv-code" tabIndex={0} role="region" aria-label={label}><code>{lines.map((l, i) => <span key={i} className={'gv-line' + (badLine === i + 1 ? ' gv-badline' : '')}>{l.map((t, j) => t.c ? <span key={j} className={t.c}>{t.t}</span> : t.t)}{'\n'}</span>)}</code></pre>;
}
/** Phần in ra màn hình; chữ người dùng gõ (giữa \x02 và \x03) được tô khác màu. */
export function Output({ text }: { text: string }) {
  return <pre className="gv-out" tabIndex={0} role="region" aria-label="Chương trình in ra"><code>{text ? text.split(/(\x02[^\x03]*\x03)/).map((s, i) => s[0] === '\x02' ? <kbd key={i}>{s.slice(1, -1)}</kbd> : s) : <i>Không in ra gì</i>}</code></pre>;
}
