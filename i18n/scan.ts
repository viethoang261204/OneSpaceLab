// Tìm mọi câu tiếng Việt trong code giao diện. Vite dùng để gắn bản dịch, scripts/check-i18n.ts dùng để báo câu chưa dịch.
import { parseSync } from 'vite';
export interface Found { key: string; at: number; edits: [number, number, string][] }
/** Từ đơn viết thường không dấu ('gem', 'sao') trong chuỗi thường là mã hoặc tên tệp, nên chỉ dịch khi nó là chữ hiện trên trang. */
const CODE = /^[a-z]+$/;
const VI = /[À-ỹĐđ]/, LETTER = /\p{L}/u, SKIP = new Set(['ImportDeclaration', 'ExportAllDeclaration', 'TSTypeAnnotation', 'TSTypeAliasDeclaration', 'TSInterfaceDeclaration', 'TSTypeParameterInstantiation', 'TaggedTemplateExpression']);
/** known: câu không dấu (như "Em") chỉ được dịch khi đã có trong từ điển. */
export function scan(file: string, code: string, known: (k: string) => boolean): Found[] {
  const out: Found[] = [], want = (s: string) => VI.test(s) || known(s), q = JSON.stringify;
  const walk = (n: any, up: any): void => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { for (const x of n) walk(x, up); return; }
    if (typeof n.type === 'string') {
      if (SKIP.has(n.type) || n.type.startsWith('TS') && !['TSAsExpression', 'TSNonNullExpression', 'TSSatisfiesExpression'].includes(n.type)) return;
      if (n.type === 'JSXText') {
        const s = n.value.split('\n').map((l: string, i: number, a: string[]) => { if (i) l = l.trimStart(); return i < a.length - 1 ? l.trimEnd() : l; }).filter(Boolean).join(' '), t = s.trim();
        if (LETTER.test(t)) out.push({ key: t, at: n.start, edits: [[n.start, n.end, `{${s[0] === ' ' ? '" "+' : ''}__tr(${q(t)})${s.at(-1) === ' ' ? '+" "' : ''}}`]] }); return;
      }
      if (n.type === 'Literal' && typeof n.value === 'string') {
        if (up?.type === 'Property' && up.key === n && !up.computed) return;
        if (want(n.value) && !CODE.test(n.value) && !(up?.type === 'JSXAttribute' && up.name.name === 'className')) { const c = `__tr(${q(n.value)})`; out.push({ key: n.value, at: n.start, edits: [[n.start, n.end, up?.type === 'JSXAttribute' ? `{${c}}` : c]] }); } return;
      }
      if (n.type === 'TemplateLiteral') {
        const key = n.quasis.map((x: any, i: number) => (i ? `{${i - 1}}` : '') + x.value.cooked).join('');
        if (VI.test(n.quasis.map((x: any) => x.value.cooked).join('')) || known(key)) {
          const ex = n.expressions, edits: Found['edits'] = [];
          if (!ex.length) edits.push([n.start, n.end, `__tr(${q(key)})`]);
          else { edits.push([n.start, ex[0].start, `__tr(${q(key)},`]); for (let i = 1; i < ex.length; i++) edits.push([ex[i - 1].end, ex[i].start, ',']); edits.push([ex.at(-1).end, n.end, ')']); }
          out.push({ key, at: n.start, edits });
        }
        for (const x of n.expressions) walk(x, n); return;
      }
    }
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') walk(n[k], n.type ? n : up);
  };
  const r = parseSync(file, code); if (r.errors.length) throw new Error(file + ': ' + r.errors[0].message); walk(r.program, null); return out;
}
export function apply(code: string, found: Found[]) {
  let s = code; for (const [a, b, t] of found.flatMap((f) => f.edits).sort((x, y) => y[0] - x[0])) s = s.slice(0, a) + t + s.slice(b); return s;
}
