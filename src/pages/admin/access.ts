// Tính trạng thái mở bài ngay trên giao diện, cùng thứ tự ưu tiên với server/access.ts: học sinh > lớp > tất cả.
import { useCallback, useEffect, useState } from 'react';
import { COURSES } from '../../../shared/catalog.ts';
import type { AccessRule, AccessScope, CourseRule, GameId } from '../../../shared/types.ts';
import { api, ApiError } from '../../lib/api.ts';
import { useToast } from '../../ui/kit.tsx';

export interface AccessData { rules: AccessRule[]; courseRules: CourseRule[]; lessons: { id: number; title: string; course: number }[]; games: { id: GameId; enabled: boolean }[] }
export interface AccessChange { scope: AccessScope; scopeId: number; lessonIds: number[]; open: boolean | null; opensAt?: string | null; clearOverrides?: boolean }
export interface Target { studentId?: number; classId?: number | null }
export interface Effect { state: 'open' | 'soon' | 'locked'; at: string | null; from: AccessScope | 'none' }

export const ruleOf = (rules: AccessRule[], scope: AccessScope, scopeId: number, lessonId: number) => rules.find((r) => r.scope === scope && r.scopeId === scopeId && r.lessonId === lessonId);
export function effectOfRule(rule: AccessRule | undefined, now: number): Effect {
  if (!rule) return { state: 'locked', at: null, from: 'none' };
  if (!rule.open) return { state: 'locked', at: null, from: rule.scope };
  return rule.opensAt && +new Date(rule.opensAt) > now ? { state: 'soon', at: rule.opensAt, from: rule.scope } : { state: 'open', at: null, from: rule.scope };
}
export function resolve(rules: AccessRule[], t: Target, lessonId: number, now: number): Effect {
  return effectOfRule((t.studentId != null ? ruleOf(rules, 'student', t.studentId, lessonId) : undefined)
    ?? (t.classId != null ? ruleOf(rules, 'class', t.classId, lessonId) : undefined)
    ?? ruleOf(rules, 'all', 0, lessonId), now);
}
/** Khóa có mở với học sinh không, cùng thứ tự ưu tiên với server/access.ts: học sinh > lớp > mặc định. */
export function courseOpen(rules: CourseRule[], studentId: number, classId: number | null, courseId: number) {
  const pick = (scope: string, id: number | null) => rules.find((r) => r.scope === scope && r.scopeId === id && r.courseId === courseId);
  return (pick('student', studentId) ?? pick('class', classId))?.open ?? COURSES.find((c) => c.id === courseId)?.openByDefault ?? false;
}
/** Áp thay đổi lên danh sách luật đúng như server làm, dùng cho cập nhật lạc quan và phần xem trước. */
export function applyChange(rules: AccessRule[], c: AccessChange): AccessRule[] {
  const hit = (r: AccessRule) => c.lessonIds.includes(r.lessonId) && ((r.scope === c.scope && r.scopeId === c.scopeId) || (c.scope === 'all' && !!c.clearOverrides && r.scope !== 'all'));
  const kept = rules.filter((r) => !hit(r));
  const { open } = c;
  return open === null ? kept : [...kept, ...c.lessonIds.map((lessonId) => ({ scope: c.scope, scopeId: c.scopeId, lessonId, open, opensAt: open ? c.opensAt ?? null : null }))];
}

interface Op { id: number; apply: (d: AccessData) => AccessData; send: () => Promise<Partial<AccessData>>; done?: string }
let queue: Promise<unknown> = Promise.resolve(); // gửi lần lượt để phản hồi cũ không đè phản hồi mới, kể cả khi đổi tab
let nextId = 0;

/** Dữ liệu từ server + các thay đổi đang gửi. Thay đổi hỏng được gỡ ra nên màn hình tự về đúng trạng thái cũ. */
export function useAccess() {
  const toast = useToast();
  const [base, setBase] = useState<AccessData>(); const [ops, setOps] = useState<Op[]>([]); const [error, setError] = useState('');
  const load = useCallback(() => { queue = queue.then(() => api<AccessData>('/admin/access')).then((d) => { setBase(d); setError(''); }, (e: Error) => setError(e.message)); }, []);
  useEffect(() => { load(); addEventListener('focus', load); return () => removeEventListener('focus', load); }, [load]);
  const run = (o: Omit<Op, 'id'>) => {
    const op = { ...o, id: ++nextId }; setOps((l) => [...l, op]);
    queue = queue.then(async () => {
      try { const part = await op.send(); setBase((b) => b && { ...b, ...part }); if (op.done) toast(op.done); }
      catch (e) { toast('Chưa lưu được, đã trả lại như cũ. ' + (e as Error).message, 'bad'); if (e instanceof ApiError && (e.status === 0 || e.status >= 500)) setTimeout(load); }
      setOps((l) => l.filter((x) => x.id !== op.id));
    });
  };
  return {
    data: base && ops.reduce((d, o) => o.apply(d), base), error, saving: ops.length > 0, reload: load,
    change: (c: AccessChange, done?: string) => run({ done, apply: (d) => ({ ...d, rules: applyChange(d.rules, c) }), send: () => api('/admin/access', { method: 'PUT', body: c }) }),
    setGame: (id: GameId, enabled: boolean) => run({ apply: (d) => ({ ...d, games: d.games.map((g) => g.id === id ? { ...g, enabled } : g) }), send: async () => ({ games: await api<AccessData['games']>('/admin/games/' + id, { method: 'PUT', body: { enabled } }) }) }),
  };
}

const two = (n: number) => String(n).padStart(2, '0');
/** Giá trị cho ô datetime-local, theo giờ máy. */
export const toLocalInput = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
export const shortTime = (s: string) => { const d = new Date(s); return `${two(d.getHours())}:${two(d.getMinutes())} ngày ${two(d.getDate())}/${two(d.getMonth() + 1)}${d.getFullYear() === new Date().getFullYear() ? '' : '/' + d.getFullYear()}`; };
