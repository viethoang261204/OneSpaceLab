import type { GameId } from './types.ts';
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
/** Màu tàu Rô đổi bằng mảnh sao. body = thân, fin = cánh, eye = viền cửa sổ */
export const SKINS: Record<string, { name: string; price: number; body: string; fin: string; eye: string }> = {
  coral: { name: 'San hô', price: 0, body: '#F5A08D', fin: '#E8694F', eye: '#0A1A3C' },
  mint: { name: 'Bạc hà', price: 60, body: '#8FE0C4', fin: '#2FA57A', eye: '#0A1A3C' },
  sun: { name: 'Mặt trời', price: 90, body: '#FFD36E', fin: '#F08A3C', eye: '#4A2A0A' },
  ice: { name: 'Băng xanh', price: 120, body: '#BFEBF5', fin: '#2FA9C9', eye: '#0A1A3C' },
  berry: { name: 'Dâu rừng', price: 160, body: '#F2A7C8', fin: '#C4417F', eye: '#3B0D2A' },
  night: { name: 'Đêm sao', price: 220, body: '#5468B0', fin: '#FFD36E', eye: '#06102A' },
  gold: { name: 'Vàng ròng', price: 400, body: '#F2C14E', fin: '#A86E10', eye: '#3A2404' },
};
export const BADGES: Record<string, { name: string; how: string }> = {
  'first-quiz': { name: 'Cất cánh', how: 'Hoàn thành bài ôn tập đầu tiên' },
  'perfect-quiz': { name: 'Không trượt phát nào', how: 'Đạt 100 điểm một bài ôn tập' },
  'first-code': { name: 'Dòng code đầu tiên', how: 'Nộp bài thực hành đầu tiên' },
  'clean-code': { name: 'Chạy là đúng', how: 'Bài thực hành vượt qua mọi kiểm tra' },
  'game-3': { name: 'Ba sao', how: 'Đạt 3 sao trong một trò chơi' },
  'boss-1': { name: 'Hạ trùm', how: 'Thắng một trận Đấu trùm' },
  'games-all': { name: 'Tay chơi vũ trụ', how: 'Chơi đủ 8 trò' },
  'streak-3': { name: 'Ba ngày liền', how: 'Học 3 ngày liên tiếp' },
  'streak-7': { name: 'Trọn một tuần', how: 'Học 7 ngày liên tiếp' },
  'half-way': { name: 'Nửa hành trình', how: 'Hoàn thành 5 bài' },
  'journey': { name: 'Về đích', how: 'Hoàn thành cả 10 bài' },
};
