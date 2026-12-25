# Làm một trò chơi
Tệp: `src/games/<Ten>.tsx` export `Game` và `how` theo `src/games/types.ts`, CSS ở `src/styles/game-<id>.css`. `src/pages/Play.tsx` đã lo tiêu đề, màn hướng dẫn, màn kết thúc, lưu điểm, nút tiếng: trò chơi bắt đầu NGAY khi component được gắn và lấp đầy `.game-body` (nền tối `--abyss`).
Đường dẫn thử: `/bai/<số bài>/choi/<id>`; muốn thử ở bài không có trò này thì chọn bài có nó trong `games` của content.
- Phải thật sự là TRÒ CHƠI: có mục tiêu, áp lực vừa phải, phản hồi tức thì (âm thanh `sfx`, rung lắc nhẹ, hạt nổ), leo độ khó, combo; và phải ÔN BÀI: thắng nhờ hiểu bài. Khi sai, cho thấy đáp án đúng/lý do đủ lâu để đọc (trẻ đọc chậm), không trôi mất.
- Ván 2–4 phút, chọn ngẫu nhiên nội dung mỗi ván. Trẻ khoảng 10 tuổi học khá phải đạt 3 sao được; làm bừa không quá 1 sao. score là 0–100 phản ánh số câu đúng.
- Điều khiển được bằng bàn phím LẪN chạm/chuột. Không đổi focus lung tung. Tạm dừng khi ẩn tab (visibilitychange). Giảm chuyển động: vẫn chơi được, bỏ rung lắc/hạt.
- Vòng lặp dùng requestAnimationFrame + delta time có chặn trên, dọn sạch khi gỡ (React StrictMode gắn hai lần khi dev), không setState mỗi khung hình nếu tránh được; canvas thì xử lý devicePixelRatio và đổi kích thước. Chữ tiếng Việt và code trong vật thể phải đọc rõ, không tràn.
- `onFinish` gọi đúng một lần. Tự kiểm: chơi thật bằng script hết ván thắng và ván thua, màn 1440x900 và 390x844, xem ảnh giữa trận.
