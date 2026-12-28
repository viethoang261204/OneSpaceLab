import { readFileSync } from 'node:fs';
import type { NextFunction, Request, Response } from 'express';
import { fill } from '../i18n/fill.ts';
import { COURSES } from '../shared/catalog.ts';
import type { Lang } from '../shared/types.ts';
import { lessonIn, lessons } from './content.ts';

const dict: Record<string, string> = JSON.parse(readFileSync(new URL('../i18n/en.json', import.meta.url), 'utf8'));
const lower = new Map(Object.entries(dict).map(([k, v]) => [k.toLowerCase(), v]));
// Câu có chỗ trống ("Thiếu {0}.") đổi thành regex, câu nhiều chữ xét trước. Chỉ dùng câu còn ít nhất một chữ có dấu.
const patterns = Object.entries(dict).filter(([k]) => /\{\d/.test(k) && /[À-ỹĐđ]/.test(k)).sort((a, b) => b[0].length - a[0].length)
  .map(([k, v]) => ({ v, order: [...k.matchAll(/\{(\d+)\}/g)].map((m) => Number(m[1])), re: new RegExp('^' + k.split(/\{\d+\}/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$', 'iu') }));
/** Dịch một câu của máy chủ, kể cả câu đã ghép số liệu. Không có bản dịch thì trả nguyên. */
export function toEnglish(s: string, depth = 0): string {
  const hit = dict[s] ?? lower.get(s.toLowerCase()); if (hit) return hit; if (depth > 2 || !/[À-ỹĐđ]/.test(s)) return s;
  for (const p of patterns) { const m = p.re.exec(s); if (m) { const args: string[] = []; p.order.forEach((n, i) => { args[n] = toEnglish(m[i + 1], depth + 1); }); return fill(p.v, args); } }
  return s;
}
/** Những ô mang tên khóa, tên bài và tên mặc định. Chữ người dùng tự gõ không bao giờ bị đụng tới. */
const KEYS = new Set(['title', 'tagline', 'name', 'courseName', 'blurb', 'author']);
let names: Map<string, string> | null = null;
const catalog = () => names ??= new Map([...COURSES.flatMap((c) => [c.name, c.blurb]), 'Tài khoản đã xoá'].map((s): [string, string] => [s, toEnglish(s)]).concat([...lessons.values()].flatMap((l) => { const e = lessonIn(l, 'en'); return [[l.title, e.title], [l.tagline, e.tagline]] as [string, string][]; })));
const walk = (v: any): any => Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'string' ? KEYS.has(k) ? catalog().get(x) ?? x : x : walk(x)])) : v;

declare global { namespace Express { interface Request { lang: Lang } } }
/** Trang gửi kèm tiếng nó đang hiện, vì em có thể vừa đổi tiếng ở một tab khác. */
export const langOf = (q: Request): Lang => q.headers['x-lang'] ? q.headers['x-lang'] === 'en' ? 'en' : 'vi' : /(?:^|;\s*)os_lang=en(?:;|$)/.test(q.headers.cookie ?? '') ? 'en' : 'vi';
export function speak(q: Request, r: Response, next: NextFunction) {
  q.lang = langOf(q);
  if (q.lang === 'en') { const send = r.json.bind(r); r.json = (b: any) => send(r.statusCode >= 400 && typeof b?.error === 'string' ? { ...b, error: toEnglish(b.error) } : walk(b)); }
  next();
}
