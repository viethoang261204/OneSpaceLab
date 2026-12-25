import type { BugItem, GameData, GateItem, ShotItem } from '../../../shared/types.ts';
export type Kind = 'shot' | 'gate' | 'line' | 'fix';
export interface Ask {
  key: string; kind: Kind; q: string; note?: string; options: { text: string; code: boolean }[]; answer: number; why?: string;
  code?: string[]; mark?: number; // dòng được tô khi hỏi cách sửa
  picks?: number[]; // hỏi dòng lỗi: options[i] là dòng code[picks[i]]
  secs: number; again?: boolean;
}
export const shuffle = <T,>(a: readonly T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const looksCode = (s: string) => /[()[\]{}=<>_"'\\/*%#]|\w\.\w|^[a-z]+(?:Error|else)$|:$/.test(s.replace(/[\p{L}]\/[\p{L}]/gu, '')) || /^[\d\W]+$/.test(s) || /^(if|elif|else|for|while|def|break|print|input|int|str|float|bool|list|len|range|return|import|try|except)$/.test(s);
/** Có dấu tiếng Việt ngoài ngoặc kép là lời văn: cả bốn đáp án dùng chung một kiểu chữ. */
const isWords = (s: string) => /[^\x00-\x7F]/.test(s.replace(/"[^"]*"|'[^']*'/g, ''));
const shot = (s: ShotItem): Ask => { const o = shuffle([s.correct, ...s.wrong]), mono = o.some(looksCode) && !o.some(isWords); return { key: s.q, kind: 'shot', q: s.q, options: o.map((text) => ({ text, code: mono })), answer: o.indexOf(s.correct), secs: 14 + (s.q.length + o.join('').length) / 10 }; };
const gate = (g: GateItem): Ask => ({ key: g.statement, kind: 'gate', q: g.statement, options: [{ text: 'Đúng', code: false }, { text: 'Sai', code: false }], answer: g.truth ? 0 : 1, why: g.why, secs: 12 + g.statement.length / 9 });
function line(b: BugItem): Ask {
  // Số trên nút trùng số dòng thật (thông báo lỗi có thể nhắc "line 2"); lỗi nằm quá dòng 4 thì hỏi cách sửa.
  if (b.bugLine > 3) return fix(b);
  const picks = b.code.map((_, i) => i).slice(0, 4);
  return { key: b.title, kind: 'line', q: 'Dòng nào có lỗi?', note: b.error, code: b.code, picks, options: picks.map((i) => ({ text: b.code[i], code: true })), answer: picks.indexOf(b.bugLine), why: b.why, secs: 24 + b.code.length * 2.5 };
}
function fix(b: BugItem): Ask { const o = shuffle(b.fixes.map((_, i) => i)); return { key: b.title, kind: 'fix', q: 'Sửa dòng được tô thế nào?', note: b.error, code: b.code, mark: b.bugLine, options: o.map((i) => ({ text: b.fixes[i], code: true })), answer: o.indexOf(b.answer), why: b.why, secs: 28 + b.code.length * 2 }; }

const PATTERN: Kind[] = ['shot', 'gate', 'shot', 'line', 'shot', 'gate', 'fix', 'shot', 'gate', 'line', 'shot', 'shot', 'fix', 'gate'];
/** Rút câu cho cả trận: không lặp trong ván, câu sai quay lại sau vài lượt, chừa sẵn một câu sửa lỗi cho đòn cuối. */
export class Deck {
  private shots; private gates; private bugs; private n = 0; private asked = 0; private missed: { q: Ask; due: number }[] = [];
  private data: GameData;
  constructor(data: GameData) { this.data = data; this.shots = shuffle(data.shots); this.gates = shuffle(data.gates); this.bugs = shuffle(data.bugs); }
  miss(q: Ask) { this.missed.push({ q, due: this.asked + 3 }); }
  next(final: boolean): Ask {
    this.asked++;
    if (final) { const b = this.bugs.pop(); if (b) return fix(b); }
    const i = this.missed.findIndex((m) => final || m.due <= this.asked);
    if (i >= 0) return { ...this.missed.splice(i, 1)[0].q, again: true };
    const kind = PATTERN[this.n++ % PATTERN.length];
    if (kind === 'gate' && this.gates.length) return gate(this.gates.pop()!);
    if ((kind === 'line' || kind === 'fix') && this.bugs.length > 1) return (kind === 'line' ? line : fix)(this.bugs.pop()!);
    if (!this.shots.length) this.shots = shuffle(this.data.shots);
    return shot(this.shots.pop()!);
  }
}
