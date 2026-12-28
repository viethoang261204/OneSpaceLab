// Chữ trên chứng nhận, đúng theo hai bản chuẩn của OneSpace (tiếng Việt kèm tiếng Anh, và bản chỉ tiếng Anh).
// Tệp này không đi qua plugin dịch: bản tiếng Việt vẫn phải là tiếng Việt khi app đang để tiếng Anh.
import type { Lang } from './i18n.ts';
/** Tên in trên chứng nhận: bản tiếng Anh bỏ dấu (Nguyễn Văn Đức thành Nguyen Van Duc). */
export const certName = (name: string, lang: Lang) => lang === 'en' ? name.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D') : name.normalize('NFC');
/** Toạ độ tính bằng point trên khổ A4 ngang (841,89 × 595,28), lấy từ tệp PDF chuẩn. y là chân chữ. */
export interface Line { y: number; size: number; text: string; soft?: boolean }
export function certText(lang: Lang, course: string, at: string): { name: { y: number; size: number; line: number }; lines: Line[] } {
  const d = new Date(at);
  if (lang === 'en') return { name: { y: 355.1, size: 39.9, line: 365.5 }, lines: [
    { y: 279.7, size: 21, text: 'This certificate is proudly presented to' }, { y: 407.1, size: 21, text: `for successfully completing the ${course} course` },
    { y: 436.4, size: 21, text: 'held by OneSpace Education.' }, { y: 490.8, size: 12, text: `${d.toLocaleDateString('en-US', { month: 'long' })} ${d.getDate()} ${d.getFullYear()}` }] };
  return { name: { y: 366.8, size: 32.9, line: 375.6 }, lines: [
    { y: 274.3, size: 15, text: 'Giấy chứng nhận này được trân trọng trao tặng cho' }, { y: 293.6, size: 12, soft: true, text: 'This certificate is proudly presented to' },
    { y: 411.2, size: 15, text: `vì đã hoàn thành xuất sắc Khóa học ${course} được tổ chức bởi OneSpace Education` }, { y: 446, size: 12, soft: true, text: `for successfully completing the ${course} Course held by OneSpace Education.` },
    { y: 480.5, size: 12, text: `Ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}` }] };
}
