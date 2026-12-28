import { readdirSync } from 'node:fs';
import { courseIdOf } from '../shared/catalog.ts';
import type { AnswerValue, Lang, LessonContent, PublicQuestion, Question } from '../shared/types.ts';

export const lessons = new Map<number, LessonContent>();
export const english = new Map<number, LessonContent>();
/** Bài học theo ngôn ngữ. Bài chưa có bản tiếng Anh ở content/en thì dùng bản tiếng Việt. */
export const lessonIn = (l: LessonContent, lang: Lang) => lang === 'en' ? english.get(l.id) ?? l : l;
export const courseOf = (l: LessonContent) => l.course ?? courseIdOf(l.id);
export async function loadContent() {
  for (const [to, dir] of [[lessons, new URL('../content/', import.meta.url)], [english, new URL('../content/en/', import.meta.url)]] as const) for (const f of readdirSync(dir).filter((f) => /^lesson\d{2,}\.ts$/.test(f)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)))) {
    const m = await import(new URL(f, dir).href);
    to.set(m.default.id, m.default);
  }
}
// Xáo trộn ổn định theo hạt giống, để tải lại trang không đổi thứ tự.
export function shuffle<T>(xs: T[], seed: number): T[] {
  const a = [...xs]; let s = seed * 2654435761 >>> 0 || 1;
  for (let i = a.length - 1; i > 0; i--) { s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0; s = (s + 0x9e3779b9) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  if (a.length > 1 && a.every((x, i) => x === xs[i])) a.push(a.shift()!);
  return a;
}
export function publicQuestion(q: Question, seed: number): PublicQuestion {
  const base = { id: q.id, part: q.part, kind: q.kind, prompt: q.prompt, code: q.code };
  switch (q.kind) {
    case 'choice': return { ...base, options: q.options };
    case 'blank': return { ...base, blanks: q.answers.length };
    case 'order': return { ...base, lines: shuffle(q.lines, seed) };
    case 'match': return { ...base, left: q.pairs.map((p) => p[0]), right: shuffle(q.pairs.map((p) => p[1]), seed) };
    default: return base;
  }
}
const text = (s: string) => s.normalize('NFC').replace(/\r/g, '').split('\n').map((l) => l.trimEnd()).join('\n').trim();
const codeish = (s: string) => s.normalize('NFC').trim().replace(/[“”]/g, '"').replace(/'/g, '"').replace(/\s+/g, ' ').replace(/ ?([=<>!+\-*/%(),:[\]{}]+) ?/g, '$1');
const strs = (v: unknown, n: number): v is string[] => Array.isArray(v) && v.length === n && v.every((x) => typeof x === 'string');
export function grade(q: Question, v: AnswerValue): boolean {
  switch (q.kind) {
    case 'choice': case 'bool': return v === q.answer;
    case 'output': return typeof v === 'string' && text(v) === text(q.answer);
    case 'blank': return strs(v, q.answers.length) && q.answers.every((ok, i) => ok.some((a) => codeish(a) === codeish(v[i])));
    case 'order': return strs(v, q.lines.length) && v.every((l, i) => l === q.lines[i]);
    case 'match': return strs(v, q.pairs.length) && v.every((r, i) => r === q.pairs[i][1]);
  }
}
export function solution(q: Question): AnswerValue {
  switch (q.kind) {
    case 'choice': case 'bool': case 'output': return q.answer;
    case 'blank': return q.answers.map((a) => a[0]);
    case 'order': return q.lines;
    case 'match': return q.pairs.map((p) => p[1]);
  }
}
