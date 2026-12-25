import type { GameId, Look, Slot } from './types.ts';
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
/** Các khóa học. Thêm khóa mới: thêm một dòng ở đây, rồi ghi `course` trong từng tệp content/lessonNN.ts. */
export const COURSES: { id: number; name: string; blurb: string; openByDefault: boolean }[] = [
  { id: 1, name: 'Khóa 1 – Python', blurb: 'Từ dòng print đầu tiên tới chương trình biết hỏi AI.', openByDefault: true },
  { id: 2, name: 'Khóa 2', blurb: 'Chặng bay tiếp theo sau khi em học xong Khóa 1.', openByDefault: false },
];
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
/* Gem chỉ kiếm được khi tiến bộ, và một khóa 10 bài làm trọn điểm mọi thứ được 1200 gem.
   Cả cửa hàng đắt gấp hơn mười lần số đó: em phải chọn món mình thích nhất, không mua hết được. */
export type NeedKind = 'lessons' | 'boss' | 'perfect';
export const NEED_TEXT: Record<NeedKind, (n: number) => string> = {
  lessons: (n) => `Học xong ${n} bài`, boss: (n) => `Hạ trùm ở ${n} bài`, perfect: (n) => `Đạt 100 điểm ôn tập ở ${n} bài`,
};
export interface Item { slot: Slot; name: string; price: number; need?: [NeedKind, number]; skin?: string }
/** Hình ở public/art/nv/<mã>.webp; trang phục có hai hình <mã>-nam và <mã>-nu. */
export const ITEMS: Record<string, Item> = {
  'do-tap-su': { slot: 'do', name: 'Đồ tập sự', price: 0 },
  'do-hoodie': { slot: 'do', name: 'Hoodie ngôi sao', price: 90 },
  'do-ao-mua': { slot: 'do', name: 'Áo mưa nắng', price: 120 },
  'do-tho-may': { slot: 'do', name: 'Thợ máy tên lửa', price: 160 },
  'do-dau-bep': { slot: 'do', name: 'Đầu bếp không gian', price: 180 },
  'do-khoa-hoc': { slot: 'do', name: 'Nhà khoa học', price: 220, need: ['lessons', 2] },
  'do-tham-hiem': { slot: 'do', name: 'Nhà thám hiểm', price: 260, need: ['lessons', 3] },
  'do-khung-long': { slot: 'do', name: 'Khủng long tím', price: 300 },
  'do-dua-xe': { slot: 'do', name: 'Tay đua sao', price: 320, need: ['boss', 2] },
  'do-ao-dai': { slot: 'do', name: 'Áo dài lễ hội', price: 360 },
  'do-ninja': { slot: 'do', name: 'Ninja sao', price: 420, need: ['perfect', 1] },
  'do-cuop-bien': { slot: 'do', name: 'Thuyền trưởng sao chổi', price: 450, need: ['boss', 4] },
  'do-robot': { slot: 'do', name: 'Người máy', price: 500, need: ['lessons', 5] },
  'do-phu-thuy': { slot: 'do', name: 'Phù thuỷ sao', price: 580, need: ['perfect', 3] },
  'do-hiep-si': { slot: 'do', name: 'Hiệp sĩ thiên hà', price: 650, need: ['boss', 6] },
  'do-phi-hanh-gia': { slot: 'do', name: 'Phi hành gia', price: 750, need: ['lessons', 7] },
  'do-chi-huy': { slot: 'do', name: 'Chỉ huy hạm đội', price: 900, need: ['lessons', 9] },
  'do-ngan-ha': { slot: 'do', name: 'Vệ thần Ngân Hà', price: 1000, need: ['lessons', 10] },

  'tau-san-ho': { slot: 'tau', name: 'San hô', price: 0, skin: 'coral' },
  'tau-bac-ha': { slot: 'tau', name: 'Kẹo bạc hà', price: 120, skin: 'mint' },
  'tau-but-chi': { slot: 'tau', name: 'Bút chì', price: 200, skin: 'sun' },
  'tau-ca-map': { slot: 'tau', name: 'Cá mập', price: 280, skin: 'ice' },
  'tau-kem': { slot: 'tau', name: 'Kem ốc quế', price: 340, skin: 'berry' },
  'tau-ong': { slot: 'tau', name: 'Ong vàng', price: 380, skin: 'sun', need: ['lessons', 3] },
  'tau-rong': { slot: 'tau', name: 'Rồng lửa', price: 550, skin: 'coral', need: ['boss', 5] },
  'tau-pha-le': { slot: 'tau', name: 'Pha lê băng', price: 650, skin: 'ice', need: ['perfect', 4] },
  'tau-dem-sao': { slot: 'tau', name: 'Đêm hoàng gia', price: 800, skin: 'night', need: ['lessons', 8] },
  'tau-phuong-hoang': { slot: 'tau', name: 'Phượng hoàng vàng', price: 1100, skin: 'gold', need: ['lessons', 10] },

  'lua-cam': { slot: 'lua', name: 'Lửa cam', price: 0 },
  'lua-xanh': { slot: 'lua', name: 'Plasma xanh', price: 90 },
  'lua-keo-bong': { slot: 'lua', name: 'Khói kẹo bông', price: 150 },
  'lua-mua-sao': { slot: 'lua', name: 'Mưa sao', price: 240, need: ['lessons', 3] },
  'lua-cau-vong': { slot: 'lua', name: 'Cầu vồng', price: 320, need: ['boss', 3] },
  'lua-hoang-gia': { slot: 'lua', name: 'Lửa hoàng gia', price: 480, need: ['perfect', 3] },

  'vong-bong-bay': { slot: 'vong', name: 'Bóng bay', price: 150 },
  'vong-den': { slot: 'vong', name: 'Dây đèn', price: 220 },
  'vong-vanh-dai': { slot: 'vong', name: 'Vành đai hành tinh', price: 300, need: ['lessons', 4] },
  'vong-den-sao': { slot: 'vong', name: 'Đèn ông sao', price: 360 },
  'vong-nguyet-que': { slot: 'vong', name: 'Nguyệt quế vàng', price: 550, need: ['perfect', 5] },
  'vong-xoan-oc': { slot: 'vong', name: 'Xoáy thiên hà', price: 800, need: ['boss', 9] },

  'ban-robot': { slot: 'ban', name: 'Rô-bốt Tí', price: 200 },
  'ban-meo': { slot: 'ban', name: 'Mèo Cam', price: 260 },
  'ban-shiba': { slot: 'ban', name: 'Cún phản lực', price: 260 },
  'ban-canh-cut': { slot: 'ban', name: 'Cánh cụt phi công', price: 320, need: ['lessons', 3] },
  'ban-ngoai-hanh': { slot: 'ban', name: 'Bé ngoài hành tinh', price: 380, need: ['boss', 3] },
  'ban-cu': { slot: 'ban', name: 'Cú thông thái', price: 460, need: ['perfect', 2] },
  'ban-rong': { slot: 'ban', name: 'Rồng con', price: 720, need: ['boss', 7] },
  'ban-cao': { slot: 'ban', name: 'Cáo sao ba đuôi', price: 950, need: ['lessons', 9] },

  'canh-xuong': { slot: 'canh', name: 'Xưởng tàu', price: 0 },
  'canh-mat-trang': { slot: 'canh', name: 'Mặt Trăng', price: 180 },
  'canh-sao-hoa': { slot: 'canh', name: 'Sao Hoả', price: 260, need: ['lessons', 2] },
  'canh-bang': { slot: 'canh', name: 'Hành tinh băng', price: 380, need: ['lessons', 5] },
  'canh-ngan-ha': { slot: 'canh', name: 'Đài Ngân Hà', price: 750, need: ['lessons', 9] },
};
export const START: Look = { gender: null, do: 'do-tap-su', tau: 'tau-san-ho', lua: 'lua-cam', vong: null, ban: null, canh: 'canh-xuong' };
export const skinOf = (l: Look) => ITEMS[l.tau]?.skin ?? 'coral';

/** Chứng nhận của mỗi khóa. part: phần số bài của khóa phải học xong. */
export const CERTS = {
  'cat-canh': { name: 'Cất cánh', part: .3 },
  'nua-chang': { name: 'Nửa chặng đường', part: .5 },
  've-dich': { name: 'Về đích', part: 1 },
};
export type CertKind = keyof typeof CERTS;
