# OneSpace Lab

App làm bài tập và chơi trò chơi để ôn Python, dành cho học sinh khoảng lớp 5–8. Mỗi bài học là một hành tinh: em ôn tập, viết code chạy thật ngay trong trình duyệt, rồi đấu trùm để kiếm sao và gem.

**Xem trên web:** https://viethoang261204.github.io/OneSpaceLab/ (chạy hoàn toàn trong trình duyệt, dữ liệu chỉ lưu trên máy người xem).

![Trang chọn khóa học](docs/anh/khoa.webp)

| | |
|---|---|
| ![Bản đồ bài học](docs/anh/bando.webp) | ![Trang tiến độ](docs/anh/tiendo.webp) |
| ![Phòng thay đồ nhân vật](docs/anh/nhanvat.webp) | ![Huy hiệu](docs/anh/phanthuong.webp) |
| ![Đấu trùm](docs/anh/trum.webp) | ![Viết code Python](docs/anh/code.webp) |

## Có gì trong app

**Học sinh**
- Chọn khóa rồi bay theo bản đồ bài học. Python có 6 khóa. Khóa 1 đã có đủ 10 bài, từ `print` đến chương trình gọi AI; các khóa sau đang được soạn.
- Mỗi bài có phần ôn tập, hai bài thực hành viết code và vài trò chơi ôn lại đúng bài đó.
- Bấm Nộp bài là máy chạy các bộ kiểm tra và chấm ngay. Đạt hết là xong, chưa đạt thì thấy sai ở đâu để sửa rồi nộp lại.
- 8 trò chơi: Bắn thiên thạch, Ghép cặp vệ tinh, Lắp tên lửa, Phi công lập trình, Săn bọ, Cổng Đúng – Sai, Gõ code siêu tốc và Đấu trùm.
- Màn tiến độ: tên lửa của em bay cao dần từ bệ phóng tới hành tinh đích theo số phần đã học, kèm nhật ký từng tuần và điểm từng phần.
- Nhân vật nam hoặc nữ với 18 trang phục, 10 tên lửa, đuôi lửa, vòng bay, bạn đồng hành và bối cảnh, mua bằng gem kiếm được khi tiến bộ. Đồ chia bốn mức từ Thường đến Huyền thoại, món hiếm còn đòi thành tích ở nhiều khóa.
- 11 huy hiệu, mỗi huy hiệu có 6 hạng từ Đồng đến Huyền thoại, tính gộp mọi khóa.
- Dự án của tôi: sản phẩm cuối khóa do em tự làm, viết và chạy ngay trong app rồi nộp. Thầy cô duyệt xong và em học đủ bài thì được trao chứng nhận khóa học, có bản tiếng Việt và tiếng Anh, in được ra A4.

**Giảng viên**
- Sổ điểm của lớp do máy chấm tự động. Bấm vào từng ô để xem code và kết quả từng kiểm tra của em đó.
- Tiến độ cả lớp: em nào đang chậm, tuần này ai học thêm, xuất ra Excel (CSV).
- Mở khóa học cho cả lớp hoặc cho riêng từng em.
- Chọn lúc mở phần dự án, xem và chạy thử dự án của từng em, duyệt hoặc nhắn em sửa, rồi trao chứng nhận.

**Admin**
- Quản lý tài khoản và lớp, mở hoặc hẹn giờ mở từng bài, bật tắt trò chơi.

## Chạy trên máy

Cần [Node.js](https://nodejs.org) 24 trở lên.

    git clone https://github.com/viethoang261204/OneSpaceLab.git
    cd OneSpaceLab
    npm install
    npm run dev

Mở http://localhost:5180. Không cần cài database: app dùng Postgres nhúng và lưu trong thư mục `.data/`. Muốn làm lại dữ liệu từ đầu thì tắt app, xoá `.data/` rồi chạy lại.

Lần chạy đầu app trống, chỉ có tài khoản `admin`. Mật khẩu ngẫu nhiên được in trong cửa sổ lệnh, đăng nhập xong app sẽ yêu cầu đổi.

Tài khoản học sinh luôn có mật khẩu `123456` và học sinh không tự đổi được. Giáo viên và quản trị viên có mật khẩu riêng.

## Đưa lên mạng để dùng thật

Lớp học thật cần máy chủ và database chung. Repo có sẵn cấu hình cho [Render](https://render.com) và [Neon](https://neon.tech):

1. **Neon:** tạo project, bật *Connection pooling* và chép chuỗi `postgresql://...`.
2. **Render:** chọn *New → Blueprint*, trỏ tới repo này rồi điền:
   - `DATABASE_URL`: chuỗi vừa chép từ Neon.
   - `ADMIN_PASSWORD`: mật khẩu admin tự đặt, từ 6 ký tự.
3. Khi chạy xong, đăng nhập `admin` và vào `/app-admin`. App bắt đầu trống: tạo giảng viên, tạo lớp, thêm học sinh rồi mở bài. Mọi bài đều khoá cho tới khi admin mở.

`ADMIN_PASSWORD` chỉ dùng cho lần chạy đầu, sau đó đổi mật khẩu trong Cài đặt.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `content/` | Nội dung từng bài: câu hỏi, bài thực hành, dữ liệu trò chơi |
| `content/en/` | Bản tiếng Anh của từng bài, cùng cấu trúc với bản tiếng Việt |
| `i18n/en.json` | Bản tiếng Anh của mọi câu trên giao diện và thông báo của máy chủ |
| `src/` | Giao diện (React, Vite) |
| `server/` | API và database (Express, Postgres) |
| `shared/` | Kiểu dữ liệu và danh mục dùng chung: khóa học, trò chơi, cửa hàng, huy hiệu |
| `public/art/` | Hình minh hoạ |

Code Python của học sinh chạy bằng [Pyodide](https://pyodide.org) ngay trong trình duyệt.

**Thêm hoặc sửa bài:** mỗi bài là một tệp `content/lesson<id>.ts`. Id bài = id khóa × 100 + số thứ tự, ví dụ bài 3 của Khóa 2 là `lesson203.ts`. Riêng Khóa 1 dùng `lesson01.ts` đến `lesson99.ts`. Sửa xong chạy `npm run content` để thử mọi đáp án và code mẫu.

**Hai ngôn ngữ:** bấm quả cầu cuối thanh bên trái (hoặc dưới nút Đăng nhập) để đổi Tiếng Việt – English. Trong code cứ viết tiếng Việt như thường, rồi thêm câu tiếng Anh vào `i18n/en.json`. `npm run i18n` báo câu nào chưa dịch. Bài học chưa có bản ở `content/en/` thì hiện tiếng Việt.

**Thêm khóa hoặc môn:** thêm một dòng vào `COURSES` (và `SUBJECTS` nếu là môn mới) trong `shared/catalog.ts`. Hình bìa là `public/art/khoa-<id>.webp`. Khi có từ hai môn trở lên, trang chọn khóa tự hiện bộ lọc theo môn. Mức huy hiệu và giá đồ cũng nằm trong tệp này.

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy trên máy |
| `npm run check` | Kiểm tra kiểu |
| `npm test` | Chạy test API |
| `npm run content` | Kiểm tra nội dung bài học, cả hai ngôn ngữ |
| `npm run i18n` | Tìm câu chưa dịch sang tiếng Anh |
| `npm run build` rồi `npm start` | Chạy như trên máy chủ thật |
| `npm run build:pages` | Đóng gói bản GitHub Pages vào `dist-pages/`, đẩy lên nhánh `gh-pages` |

---

Created by **Viethoang**
