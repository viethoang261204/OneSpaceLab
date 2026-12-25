# Soạn nội dung một bài
Tạo `content/lessonNN.ts`: `import type { LessonContent } from '../shared/types.ts'; const lesson: LessonContent = {...}; export default lesson;`
Nguồn DUY NHẤT về phạm vi kiến thức: `docs/slides/slimNN.txt` (chữ trên slide). Chỉ dùng lệnh đã dạy tới bài đó (bài trước thì xem slim của bài trước khi cần). Kiến thức phải đúng tuyệt đối.

Chất lượng cần đạt:
- Học sinh lớp 5–8. Tình huống gần gũi, đa dạng (quán trà sữa, đội bóng, mèo, nhiệm vụ vũ trụ...), không chép nguyên câu hỏi trên slide; tên riêng là tên giả.
- 14 câu: phần 1 (7 câu) nhận biết, phần 2 (7 câu) vận dụng. Ít nhất 5 dạng `kind`, có `output`, `blank`, `order`, `match`. Phương án sai phải là lỗi học sinh hay mắc thật, không ngớ ngẩn; vị trí đáp án đúng rải đều; đáp án đúng không luôn dài nhất. Câu `blank` chỉ có đáp án rõ ràng, liệt kê mọi cách viết đúng hợp lý. Câu `order` chỉ có MỘT thứ tự đúng (nếu hai dòng đổi chỗ vẫn đúng thì sửa đề). Với `output`, đề nói rõ gõ đúng những gì máy in ra; tối đa 3 dòng, không cần dấu cách khó đoán.
- `explain`: 1–2 câu nói VÌ SAO, giúp cả em trả lời sai.
- `cards`: 8–10 thẻ nhớ, mặt trước là câu hỏi hoặc lệnh, mặt sau trả lời ngắn, có `code` khi hữu ích.
- `gameData`: đủ số lượng trong kiểu dữ liệu; không trùng nội dung với nhau hay với 14 câu ôn tập quá nhiều. `shots`, `pairs` cực ngắn vì hiện trong ô nhỏ. Các cặp `pairs` phải ghép được theo MỘT cách duy nhất. `puzzles` chỉ một thứ tự đúng, `distractors` 0–2 dòng sai rõ ràng (dòng sai không được tạo thành một lời giải đúng khác); `goal` tả rõ kết quả mong muốn. `bugs`: đúng một dòng có lỗi thật khiến chương trình báo lỗi hoặc chạy sai; `error` là thông báo lỗi Python thật hoặc mô tả kết quả sai; `fixes` là 3 phiên bản của CHÍNH dòng đó (giữ thụt lề), chỉ một cách đúng. `snippets`: dòng code đúng cú pháp, gõ được bằng bàn phím thường; ưu tiên ASCII, chuỗi tiếng Việt không dấu.
- `practice`: 2 bài, bài 2 khó hơn và cho sáng tạo. `story` là tình huống 1–3 câu; `steps` là yêu cầu kiểm tra được, ghi rõ chữ cần in và thứ tự input; `starter` có chú thích `#` gợi mở, chưa đạt; `tests` ≥3 với input khác nhau, chống viết cứng kết quả; `expect` chỉ đòi phần đề đã yêu cầu rõ để không chấm oan cách trình bày khác hợp lý; `mustUse` chỉ khi steps có nói. `sample.output` là toàn bộ màn hình khi chạy bài giải, gồm lời nhắc input và chữ người dùng gõ.
- `tagline` một câu ngắn gợi tò mò.

Xong thì chạy `node scripts/check-content.ts <số bài>` tới khi ĐẠT và `npx tsc --noEmit` không lỗi ở tệp mình. Sau đó tự làm lại cả 14 câu, mọi gate/shot/bug như một thầy giáo khó tính để bắt câu mơ hồ, hai đáp án đúng, sai kiến thức; dùng python chạy thử khi nghi ngờ (kể cả bug: xác nhận code gốc lỗi thật đúng như `error`).
