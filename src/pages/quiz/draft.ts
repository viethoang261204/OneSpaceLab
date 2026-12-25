import type { AnswerValue, PublicQuestion } from '../../../shared/types.ts';
/** Câu trả lời đang làm dở. order/match lưu chỉ số để hai dòng giống nhau vẫn phân biệt được. */
export type Draft = number | boolean | string | string[] | number[];

/** Đổi bản nháp thành giá trị gửi server; null nếu chưa trả lời đủ. */
export function toValue(q: PublicQuestion, d: Draft | undefined): AnswerValue | null {
  if (d === undefined) return null;
  switch (q.kind) {
    case 'choice': case 'bool': return d as number | boolean;
    case 'output': return (d as string).trim() ? d as string : null;
    case 'blank': return (d as string[]).every((x) => x.trim()) ? d as string[] : null;
    case 'order': return (d as number[]).map((i) => q.lines![i]);
    case 'match': return (d as number[]).every((i) => i >= 0) ? (d as number[]).map((i) => q.right![i]) : null;
  }
}
const indexes = (pool: string[], picked: string[]) => {
  const used = new Set<number>();
  return picked.map((p) => { const i = pool.findIndex((x, k) => x === p && !used.has(k)); used.add(i); return i; });
};
export function fromValue(q: PublicQuestion, v: AnswerValue): Draft {
  if (q.kind === 'order') return indexes(q.lines!, v as string[]);
  if (q.kind === 'match') return indexes(q.right!, v as string[]);
  return v;
}
/** Chữ này là code hay lời văn? Có dấu tiếng Việt ngoài ngoặc kép thì là lời văn. */
export const looksCode = (s: string) => {
  const bare = s.replace(/"[^"]*"|'[^']*'/g, '""');
  return !/[^\x00-\x7f]/.test(bare) && /[()[\]{}="'+*/<>%#]|\w_\w|\w\.\w/.test(bare);
};
