import { noOf } from '../../../shared/catalog.ts';
import type { AnswerValue, ClassInfo, GameProgress, GradebookCell, GradebookRow, PracticeTask, SubmissionInfo } from '../../../shared/types.ts';

/* ---------- Dữ liệu server trả về ---------- */
export interface Gradebook { class: ClassInfo; course: number; courses: { id: number; name: string }[]; lessons: { id: number; title: string }[]; rows: GradebookRow[] }
export interface WrongAnswer { prompt: string; code: string | null; value: AnswerValue; solution: AnswerValue }
export interface ReviewData {
  student: { id: number; name: string; className: string | null }; lesson: { id: number; title: string };
  practice: PracticeTask[]; submissions: SubmissionInfo[];
  quiz: { finished: boolean; score: number | null; wrong: WrongAnswer[] } | null; games: GameProgress[];
}

/* ---------- Tiện ích ---------- */
/** Bỏ dấu để gõ "khoi" vẫn tìm ra "Khôi". */
export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
export const mean = (xs: (number | null | undefined)[]) => { const v = xs.filter((x): x is number => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
export const daysSince = (at: string) => Math.max(0, Math.round((midnight(Date.now()) - midnight(Date.parse(at))) / 864e5));
export function ago(at: string | null) {
  if (!at) return 'Chưa vào học'; const d = daysSince(at);
  return d === 0 ? 'Hôm nay' : d === 1 ? 'Hôm qua' : `${d} ngày trước`;
}
/** Người Việt xếp danh sách lớp theo tên rồi mới tới họ. */
export const byName = (a: { name: string }, b: { name: string }) => { const g = (s: string) => s.trim().split(/\s+/).at(-1)!; return g(a.name).localeCompare(g(b.name), 'vi') || a.name.localeCompare(b.name, 'vi'); };
export const band = (n: number) => n >= 90 ? 5 : n >= 80 ? 4 : n >= 65 ? 3 : n >= 50 ? 2 : 1;
export const rowAvg = (r: GradebookRow) => mean(Object.values(r.lessons).map((c) => c.score));
export const reviewUrl = (student: number, lesson: number) => `/giang-vien/hoc-sinh/${student}/bai/${lesson}`;

/* ---------- Cả lớp yếu ở đâu ---------- */
const PARTS: [keyof Pick<GradebookCell, 'quiz' | 'th1' | 'th2'>, string][] = [['quiz', 'Ôn tập'], ['th1', 'Thực hành 1'], ['th2', 'Thực hành 2']];
export interface LessonStat { id: number; title: string; avg: number | null; done: number; weakPart: { name: string; avg: number } | null; weak: boolean }
export function lessonStats(g: Gradebook): LessonStat[] {
  return g.lessons.map(({ id, title }) => {
    const cells = g.rows.map((r) => r.lessons[id]).filter((c) => c?.score != null), avg = mean(cells.map((c) => c.score));
    const parts = PARTS.map(([k, name]) => ({ name, avg: mean(cells.map((c) => c[k])) })).filter((p): p is { name: string; avg: number } => p.avg != null).sort((a, b) => a.avg - b.avg);
    return { id, title, avg, done: cells.length, weakPart: parts[0] ?? null, weak: parts.length > 0 && parts[0].avg < 70 && cells.length >= Math.min(3, g.rows.length) };
  });
}

/* ---------- Em nào cần để ý, vì sao ---------- */
export interface Attention { row: GradebookRow; reasons: string[]; weight: number; lesson: number | null }
export function attention(g: Gradebook): Attention[] {
  const count = (r: GradebookRow) => g.lessons.filter((l) => r.lessons[l.id]?.score != null).length;
  const counts = g.rows.map(count).sort((a, b) => a - b), usual = counts[Math.floor(counts.length / 2)] ?? 0;
  return g.rows.flatMap((row) => {
    const reasons: string[] = []; let weight = 0, lesson: number | null = null;
    const done = count(row), away = row.lastActive ? daysSince(row.lastActive) : null;
    if (away === null) { reasons.push('Chưa vào học lần nào'); weight += 50; }
    else if (away >= 7) { reasons.push(`${away} ngày chưa vào học`); weight += 20 + Math.min(away, 40); }
    // Thực hành đạt hết mới xong, nên em nộp rồi mà chưa đạt là em đang cần giúp.
    const stuck = g.lessons.flatMap((l) => ([['th1', 1], ['th2', 2]] as const).flatMap(([k, n]) => { const s = row.lessons[l.id]?.[k]; return s != null && s < 100 ? [{ id: l.id, n, s }] : []; }));
    if (stuck.length) { reasons.push(`Đang vướng Thực hành ${stuck[0].n} Bài ${noOf(stuck[0].id)}, mới được ${stuck[0].s} điểm${stuck.length > 1 ? `, và ${stuck.length - 1} bài thực hành khác` : ''}`); weight += 35 + stuck.length * 5; lesson = stuck[0].id; }
    const quiz = g.lessons.map((l) => ({ id: l.id, s: row.lessons[l.id]?.quiz })).filter((x): x is { id: number; s: number } => x.s != null).sort((a, b) => a.s - b.s), low = quiz[0], avg = mean(quiz.map((x) => x.s));
    if (avg != null && avg < 65) { reasons.push(quiz.length > 1 ? `Ôn tập trung bình ${avg}, thấp nhất Bài ${noOf(low.id)} (${low.s} điểm)` : `Ôn tập Bài ${noOf(low.id)} được ${low.s} điểm`); weight += 90 - avg; lesson ??= low.id; }
    else if (low && low.s < 50) { reasons.push(`Ôn tập Bài ${noOf(low.id)} chỉ được ${low.s} điểm, các bài khác ổn`); weight += 15; lesson ??= low.id; }
    if (usual - done >= 2) { reasons.push(done ? `Mới làm ${done} bài, cả lớp thường đã làm ${usual} bài` : `Chưa làm bài nào, cả lớp thường đã làm ${usual} bài`); weight += (usual - done) * 6; }
    return reasons.length ? [{ row, reasons, weight, lesson }] : [];
  }).sort((a, b) => b.weight - a.weight || byName(a.row, b.row));
}

/* ---------- Xuất sổ điểm ---------- */
/** Ô bắt đầu bằng = + - @ (kể cả sau dấu cách) bị Excel hiểu là công thức, nên thêm dấu nháy đơn phía trước. */
export const csvCell = (v: string | number | null) => { if (v == null) return ''; if (typeof v === 'number') return String(v); const s = /^[\s\u00a0]*[=+\-@＝＋－＠]|^[\t\r\n]/.test(v) ? "'" + v : v; return '"' + s.replace(/"/g, '""') + '"'; };
export function gradebookCsv(g: Gradebook, rows: GradebookRow[], stats: LessonStat[]) {
  const head = ['Họ tên', 'Tên đăng nhập', 'Trung bình', ...g.lessons.map((l) => `Bài ${noOf(l.id)}: ${l.title}`), 'Lần học cuối'];
  const day = (d: string | null) => d ? new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Chưa vào học';
  const body = rows.map((r) => [r.name, r.username, rowAvg(r), ...g.lessons.map((l) => r.lessons[l.id]?.score ?? null), day(r.lastActive)]);
  const foot = ['Trung bình lớp', '', mean(rows.map(rowAvg)), ...stats.map((s) => s.avg), ''];
  return '\ufeff' + [head, ...body, foot].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
