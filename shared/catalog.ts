import type { Feats, GameId, Look, Slot } from './types.ts';
export const GAMES: Record<GameId, { name: string; blurb: string; skill: string }> = {
  meteor: { name: 'Bắn thiên thạch', blurb: 'Bắn trúng thiên thạch mang đáp án đúng trước khi nó chạm tàu.', skill: 'Nhớ nhanh' },
  memory: { name: 'Ghép cặp vệ tinh', blurb: 'Lật thẻ, ghép lệnh với ý nghĩa của nó.', skill: 'Ghi nhớ' },
  assemble: { name: 'Lắp tên lửa', blurb: 'Xếp các dòng code đúng thứ tự để tên lửa cất cánh.', skill: 'Đọc hiểu code' },
  navigator: { name: 'Phi công lập trình', blurb: 'Viết lệnh lái tàu qua mê cung sao tới hành tinh đích.', skill: 'Tư duy thuật toán' },
  bughunt: { name: 'Săn bọ', blurb: 'Tìm dòng code có bọ rồi chọn cách sửa.', skill: 'Gỡ lỗi' },
  gates: { name: 'Cổng Đúng – Sai', blurb: 'Lái tàu lao qua cổng Đúng hoặc cổng Sai.', skill: 'Phản xạ' },
  typing: { name: 'Gõ code siêu tốc', blurb: 'Gõ đúng dòng code để tăng lực đẩy động cơ.', skill: 'Gõ phím' },
  boss: { name: 'Đấu trùm', blurb: 'Trả lời đúng liên tiếp để hạ trùm cuối bài.', skill: 'Tổng hợp' },
};
/** Môn học. Thêm môn mới: thêm một dòng ở đây rồi thêm các khóa của môn đó vào COURSES. */
export const SUBJECTS: Record<string, string> = { python: 'Python' };
/** Các khóa học, xếp theo thứ tự hiện trên trang chọn khóa. Thêm khóa mới:
    1. thêm một dòng ở đây với `id` chưa dùng; hình bìa là public/art/khoa-<id>.webp (chưa có hình thì mượn hình của sáu khóa đầu);
    2. viết bài học vào content/lesson<id bài>.ts, với id bài = id khóa × 100 + số thứ tự. Ví dụ bài 3 của khóa 2 là 203. Riêng khóa 1 dùng 1–99. */
export const COURSES: { id: number; subject: string; name: string; blurb: string; openByDefault: boolean }[] = [
  { id: 1, subject: 'python', name: 'Khóa 1 – Python', blurb: 'Từ dòng print đầu tiên tới chương trình biết hỏi AI.', openByDefault: true },
  { id: 2, subject: 'python', name: 'Khóa 2 – Python', blurb: 'Chặng bay tiếp theo sau khi em học xong Khóa 1.', openByDefault: false },
  { id: 3, subject: 'python', name: 'Khóa 3 – Python', blurb: 'Mở ra khi em học xong Khóa 2.', openByDefault: false },
  { id: 4, subject: 'python', name: 'Khóa 4 – Python', blurb: 'Mở ra khi em học xong Khóa 3.', openByDefault: false },
  { id: 5, subject: 'python', name: 'Khóa 5 – Python', blurb: 'Mở ra khi em học xong Khóa 4.', openByDefault: false },
  { id: 6, subject: 'python', name: 'Khóa 6 – Python', blurb: 'Chặng cuối của hành trình Python.', openByDefault: false },
];
export const COVERS = 6;
/** Bài thuộc khóa nào và là bài thứ mấy trong khóa, suy từ id bài. */
export const courseIdOf = (lesson: number) => lesson < 100 ? 1 : Math.floor(lesson / 100);
export const noOf = (lesson: number) => lesson < 100 ? lesson : lesson % 100;
/** Tên bài khi đứng cạnh bài của khóa khác: "Bài 3" hoặc "Bài 3 (Khóa 2 – Python)". */
export const labelOf = (lesson: number) => { const c = courseIdOf(lesson); return `Bài ${noOf(lesson)}` + (c === 1 ? '' : ` (${COURSES.find((x) => x.id === c)?.name ?? 'Khóa ' + c})`); };

/** Màu của Rô trong trò chơi, đi theo tên lửa đang dùng. body = thân, fin = cánh, eye = viền cửa sổ */
export const SKINS: Record<string, { name: string; body: string; fin: string; eye: string }> = {
  coral: { name: 'San hô', body: '#F5A08D', fin: '#E8694F', eye: '#0A1A3C' },
  mint: { name: 'Bạc hà', body: '#8FE0C4', fin: '#2FA57A', eye: '#0A1A3C' },
  sun: { name: 'Mặt trời', body: '#FFD36E', fin: '#F08A3C', eye: '#4A2A0A' },
  ice: { name: 'Băng xanh', body: '#BFEBF5', fin: '#2FA9C9', eye: '#0A1A3C' },
  berry: { name: 'Dâu rừng', body: '#F2A7C8', fin: '#C4417F', eye: '#3B0D2A' },
  night: { name: 'Đêm sao', body: '#5468B0', fin: '#FFD36E', eye: '#06102A' },
  gold: { name: 'Vàng ròng', body: '#F2C14E', fin: '#A86E10', eye: '#3A2404' },
};

/* ---------- Cửa hàng ---------- */
/* Giá tính cho cả trung tâm có vài chục khóa. Gem chỉ kiếm được khi tiến bộ, một khóa 10 bài trọn điểm được 1200 gem;
   mua hết cửa hàng cần khoảng 70 khóa như thế. Món huyền thoại còn đòi học xong nhiều khóa, nên không ai lấy được trong một khóa. */
export type NeedKind = keyof Feats;
export const NEED_TEXT: Record<NeedKind, (n: number) => string> = {
  lessons: (n) => `Học xong ${n} bài`, courses: (n) => `Học xong ${n} khóa`, boss: (n) => `Hạ trùm ở ${n} bài`, perfect: (n) => `Đạt 100 điểm ôn tập ở ${n} bài`,
};
export interface Item { slot: Slot; name: string; price: number; need?: [NeedKind, number]; skin?: string }
/** Hình ở public/art/nv/<mã>.webp; trang phục có hai hình <mã>-nam và <mã>-nu. */
export const ITEMS: Record<string, Item> = {
  'do-tap-su': { slot: 'do', name: 'Đồ tập sự', price: 0 },
  'do-hoodie': { slot: 'do', name: 'Hoodie ngôi sao', price: 150 },
  'do-ao-mua': { slot: 'do', name: 'Áo mưa nắng', price: 200 },
  'do-tho-may': { slot: 'do', name: 'Thợ máy tên lửa', price: 260 },
  'do-dau-bep': { slot: 'do', name: 'Đầu bếp không gian', price: 320 },
  'do-khoa-hoc': { slot: 'do', name: 'Nhà khoa học', price: 450, need: ['lessons', 5] },
  'do-tham-hiem': { slot: 'do', name: 'Nhà thám hiểm', price: 600, need: ['lessons', 10] },
  'do-khung-long': { slot: 'do', name: 'Khủng long tím', price: 750 },
  'do-dua-xe': { slot: 'do', name: 'Tay đua sao', price: 900, need: ['boss', 10] },
  'do-ao-dai': { slot: 'do', name: 'Áo dài lễ hội', price: 1000 },
  'do-ninja': { slot: 'do', name: 'Ninja sao', price: 1200, need: ['perfect', 10] },
  'do-cuop-bien': { slot: 'do', name: 'Thuyền trưởng sao chổi', price: 1600, need: ['boss', 25] },
  'do-robot': { slot: 'do', name: 'Người máy', price: 1900, need: ['courses', 2] },
  'do-phu-thuy': { slot: 'do', name: 'Phù thuỷ sao', price: 2300, need: ['perfect', 25] },
  'do-hiep-si': { slot: 'do', name: 'Hiệp sĩ thiên hà', price: 2700, need: ['boss', 45] },
  'do-phi-hanh-gia': { slot: 'do', name: 'Phi hành gia', price: 4000, need: ['courses', 5] },
  'do-chi-huy': { slot: 'do', name: 'Chỉ huy hạm đội', price: 5500, need: ['courses', 10] },
  'do-ngan-ha': { slot: 'do', name: 'Vệ thần Ngân Hà', price: 8000, need: ['courses', 20] },

  'tau-san-ho': { slot: 'tau', name: 'San hô', price: 0, skin: 'coral' },
  'tau-bac-ha': { slot: 'tau', name: 'Kẹo bạc hà', price: 200, skin: 'mint' },
  'tau-but-chi': { slot: 'tau', name: 'Bút chì', price: 400, skin: 'sun' },
  'tau-ca-map': { slot: 'tau', name: 'Cá mập', price: 700, skin: 'ice' },
  'tau-kem': { slot: 'tau', name: 'Kem ốc quế', price: 1000, skin: 'berry' },
  'tau-ong': { slot: 'tau', name: 'Ong vàng', price: 1200, skin: 'sun', need: ['lessons', 15] },
  'tau-rong': { slot: 'tau', name: 'Rồng lửa', price: 2000, skin: 'coral', need: ['boss', 30] },
  'tau-pha-le': { slot: 'tau', name: 'Pha lê băng', price: 2600, skin: 'ice', need: ['perfect', 35] },
  'tau-dem-sao': { slot: 'tau', name: 'Đêm hoàng gia', price: 4500, skin: 'night', need: ['courses', 8] },
  'tau-phuong-hoang': { slot: 'tau', name: 'Phượng hoàng vàng', price: 8000, skin: 'gold', need: ['courses', 20] },

  'lua-cam': { slot: 'lua', name: 'Lửa cam', price: 0 },
  'lua-xanh': { slot: 'lua', name: 'Plasma xanh', price: 180 },
  'lua-keo-bong': { slot: 'lua', name: 'Khói kẹo bông', price: 350 },
  'lua-mua-sao': { slot: 'lua', name: 'Mưa sao', price: 700, need: ['lessons', 12] },
  'lua-cau-vong': { slot: 'lua', name: 'Cầu vồng', price: 1200, need: ['boss', 15] },
  'lua-hoang-gia': { slot: 'lua', name: 'Lửa hoàng gia', price: 2200, need: ['perfect', 20] },

  'vong-bong-bay': { slot: 'vong', name: 'Bóng bay', price: 250 },
  'vong-den': { slot: 'vong', name: 'Dây đèn', price: 450 },
  'vong-vanh-dai': { slot: 'vong', name: 'Vành đai hành tinh', price: 900, need: ['lessons', 20] },
  'vong-den-sao': { slot: 'vong', name: 'Đèn ông sao', price: 1100 },
  'vong-nguyet-que': { slot: 'vong', name: 'Nguyệt quế vàng', price: 2400, need: ['perfect', 40] },
  'vong-xoan-oc': { slot: 'vong', name: 'Xoáy thiên hà', price: 4200, need: ['boss', 70] },

  'ban-robot': { slot: 'ban', name: 'Rô-bốt Tí', price: 350 },
  'ban-meo': { slot: 'ban', name: 'Mèo Cam', price: 500 },
  'ban-shiba': { slot: 'ban', name: 'Cún phản lực', price: 500 },
  'ban-canh-cut': { slot: 'ban', name: 'Cánh cụt phi công', price: 900, need: ['lessons', 15] },
  'ban-ngoai-hanh': { slot: 'ban', name: 'Bé ngoài hành tinh', price: 1200, need: ['boss', 20] },
  'ban-cu': { slot: 'ban', name: 'Cú thông thái', price: 1700, need: ['perfect', 15] },
  'ban-rong': { slot: 'ban', name: 'Rồng con', price: 3200, need: ['courses', 4] },
  'ban-cao': { slot: 'ban', name: 'Cáo sao ba đuôi', price: 6000, need: ['courses', 12] },

  'canh-xuong': { slot: 'canh', name: 'Xưởng tàu', price: 0 },
  'canh-mat-trang': { slot: 'canh', name: 'Mặt Trăng', price: 300 },
  'canh-sao-hoa': { slot: 'canh', name: 'Sao Hoả', price: 600, need: ['lessons', 8] },
  'canh-bang': { slot: 'canh', name: 'Hành tinh băng', price: 1300, need: ['courses', 1] },
  'canh-ngan-ha': { slot: 'canh', name: 'Đài Ngân Hà', price: 4500, need: ['courses', 8] },
};
export const TIERS = ['Thường', 'Hiếm', 'Sử thi', 'Huyền thoại'];
export const tierOf = (price: number) => price < 600 ? 0 : price < 1500 ? 1 : price < 4000 ? 2 : 3;
export const START: Look = { gender: null, do: 'do-tap-su', tau: 'tau-san-ho', lua: 'lua-cam', vong: null, ban: null, canh: 'canh-xuong' };
export const skinOf = (l: Look) => ITEMS[l.tau]?.skin ?? 'coral';

/* ---------- Huy hiệu ---------- */
/** Mỗi huy hiệu có sáu hạng, tính gộp mọi khóa và mọi môn: thêm khóa mới thì em cứ thế leo tiếp.
    levels: mốc của từng hạng. Hình ở public/art/huy-hieu-<mã>.webp. Số liệu tính ở server/progress.ts. */
export const RANKS = ['Đồng', 'Bạc', 'Vàng', 'Bạch kim', 'Kim cương', 'Huyền thoại'];
export const BADGES = {
  lessons: { name: 'Cất cánh', unit: 'bài học xong', levels: [1, 10, 30, 60, 120, 240] },
  courses: { name: 'Về đích', unit: 'khóa học xong', levels: [1, 3, 6, 12, 20, 30] },
  ace: { name: 'Cắm cờ mặt trăng', unit: 'khóa có điểm ôn tập trung bình từ 90', levels: [1, 2, 4, 8, 15, 25] },
  perfect: { name: 'Không trượt phát nào', unit: 'bài ôn tập 100 điểm', levels: [1, 5, 15, 40, 80, 160] },
  code: { name: 'Tay code', unit: 'bài thực hành đạt hết kiểm tra', levels: [1, 20, 60, 120, 240, 480] },
  clean: { name: 'Chạy là đúng', unit: 'bài thực hành đạt ngay lần nộp đầu', levels: [1, 15, 45, 90, 180, 360] },
  boss: { name: 'Hạ trùm', unit: 'trùm đã hạ', levels: [1, 8, 25, 60, 120, 240] },
  three: { name: 'Ba sao', unit: 'trò chơi đạt 3 sao', levels: [1, 15, 50, 120, 250, 500] },
  games: { name: 'Tay chơi vũ trụ', unit: 'sao trong trò chơi', levels: [10, 60, 200, 500, 1000, 2000] },
  streak: { name: 'Mặt trời chăm chỉ', unit: 'ngày học liên tiếp', levels: [3, 7, 14, 30, 60, 100] },
  days: { name: 'Bạn của vũ trụ', unit: 'ngày có học', levels: [7, 30, 90, 180, 365, 730] },
};
export type BadgeId = keyof typeof BADGES;
/** Mã lưu trong database: "boss:3" là huy hiệu Hạ trùm hạng 3. */
export const badgeText = (code: string) => { const [id, n] = code.split(':'); return `${BADGES[id as BadgeId]?.name ?? id}, hạng ${RANKS[Number(n) - 1] ?? n}`; };

/** Một phần việc đã xong chưa: ôn tập chỉ cần làm hết, thực hành phải đạt hết kiểm tra (100 điểm máy chấm). */
export const partDone = (part: string, score: number | null | undefined) => part.startsWith('th') ? score === 100 : score != null;

/** Mật khẩu chung của mọi học sinh. Học sinh không tự đổi được; giáo viên và quản trị thì có mật khẩu riêng. */
export const STUDENT_PASSWORD = '123456';
