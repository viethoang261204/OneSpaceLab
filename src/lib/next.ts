import type { LessonSummary } from '../../shared/types.ts';

const LOW = 60;
/* ---------- Việc nên làm tiếp ---------- */
export interface Next { lesson?: LessonSummary; text: string; to?: string; cta?: string }
export const PARTS = [['quizScore', 'ôn tập', 'on-tap'], ['th1', 'thực hành 1', 'thuc-hanh/1'], ['th2', 'thực hành 2', 'thuc-hanh/2']] as const;
export const started = (l: LessonSummary) => PARTS.some(([k]) => l[k] != null);
export function nextStep(ls: LessonSummary[], staff: boolean, now: number): Next {
  const open = ls.filter((l) => l.open);
  if (staff) return { lesson: open[0], text: 'Mọi bài đều mở với thầy cô. Chọn một hành tinh để xem bài như học sinh.' };
  const doing = open.find((l) => started(l) && !l.done);
  if (doing) {
    const left = PARTS.filter(([k]) => doing[k] == null);
    return { lesson: doing, text: `Em đang làm dở bài ${doing.id}, còn ${left.map((p) => p[1]).join(' và ')}.`, to: `/bai/${doing.id}/${left[0][2]}`, cta: `Làm tiếp bài ${doing.id}` };
  }
  const low = open.filter((l) => l.done && l.score! < LOW).sort((a, b) => a.score! - b.score!)[0];
  if (low) {
    const worst = [...PARTS].sort((a, b) => low[a[0]]! - low[b[0]]!)[0];
    return { lesson: low, text: `Bài ${low.id} mới được ${low.score} điểm. Em thử làm lại phần ${worst[1]} để kéo điểm lên nhé.`, to: `/bai/${low.id}/${worst[2]}`, cta: `Làm lại ${worst[1]}` };
  }
  const fresh = open.find((l) => !l.done);
  if (fresh?.quizGoing) return { lesson: fresh, text: `Em đang ôn tập dở bài ${fresh.id}.`, to: `/bai/${fresh.id}/on-tap`, cta: `Làm tiếp bài ${fresh.id}` };
  if (fresh) return { lesson: fresh, text: `Chặng tiếp theo là bài ${fresh.id}: ${fresh.title}.`, to: `/bai/${fresh.id}`, cta: `Bắt đầu bài ${fresh.id}` };
  const soon = ls.filter((l) => !l.open && l.opensAt).sort((a, b) => a.opensAt!.localeCompare(b.opensAt!))[0];
  const wait = soon ? ` Bài ${soon.id} mở sau ${left(soon.opensAt!, now)}.` : '';
  if (open.length) return { lesson: open.at(-1), text: `Em đã xong mọi bài đang mở, giỏi quá!${wait}`, to: '/tien-do', cta: 'Xem tiến độ' };
  return { text: soon ? `Tàu đang chờ lệnh cất cánh.${wait}` : 'Chưa có bài nào mở. Em đợi thầy cô mở bài đầu tiên nhé.' };
}
/** Thời gian còn lại, đọc được ngay: "2 ngày 5 giờ", "3 giờ 20 phút", "12 phút". */
export function left(at: string, now: number) {
  const m = Math.max(1, Math.ceil((new Date(at).getTime() - now) / 60000)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24;
  if (d) return `${d} ngày${h ? ` ${h} giờ` : ''}`;
  return h ? `${h} giờ${m % 60 ? ` ${m % 60} phút` : ''}` : `${m} phút`;
}
