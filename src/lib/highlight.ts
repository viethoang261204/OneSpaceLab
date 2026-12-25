const KW = /^(False|True|None|and|as|break|continue|def|elif|else|except|for|from|if|import|in|is|not|or|pass|return|try|while)$/;
export type Tok = { t: string; c: '' | 'k' | 's' | 'n' | 'f' | 'c' };
/** Tách code Python thành token để tô màu. */
export function tokens(code: string): Tok[] {
  return [...code.matchAll(/#[^\n]*|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{N}_]*|\s+|[^\s]/gu)].map((m) => {
    const t = m[0]; const c = t[0] === '#' ? 'c' : /^["']/.test(t) ? 's' : /^\d/.test(t) ? 'n' : KW.test(t) ? 'k' : /^[\p{L}_]/u.test(t) && code[m.index + t.length] === '(' ? 'f' : ''; return { t, c };
  });
}
