import type { Q, Row } from './db.ts';
import { COURSES } from '../shared/catalog.ts';
/** Ưu tiên: học sinh > lớp > tất cả. Không có luật nào = khoá. */
export function resolveAccess(rules: Row[], user: { id: number; class_id: number | null }, lessonId: number, now = Date.now()) {
  const pick = (s: string, id: number | null) => id === null ? undefined : rules.find((r) => r.scope === s && r.scope_id === id && r.lesson_id === lessonId);
  const r = pick('student', user.id) ?? pick('class', user.class_id) ?? pick('all', 0);
  if (!r || !r.open) return { open: false, opensAt: null as string | null };
  const at = r.opens_at ? new Date(r.opens_at).getTime() : 0;
  return at > now ? { open: false, opensAt: new Date(at).toISOString() } : { open: true, opensAt: null };
}
/** Khóa có mở với học sinh này không. Ưu tiên: học sinh > lớp > mặc định của khóa. */
export function courseOpen(rules: Row[], user: { id: number; class_id: number | null }, courseId: number) {
  const pick = (s: string, id: number | null) => id === null ? undefined : rules.find((r) => r.scope === s && r.scope_id === id && r.course_id === courseId);
  return (pick('student', user.id) ?? pick('class', user.class_id))?.open ?? COURSES.find((c) => c.id === courseId)?.openByDefault ?? false;
}
export const loadCourseRules = (db: Q) => db.query('select * from course_rules');
export const loadRules = (db: Q) => db.query('select * from access_rules');
