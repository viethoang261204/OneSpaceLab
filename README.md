# OneSpace Lab

App làm bài tập và chơi trò chơi để ôn Python, dành cho học sinh khoảng lớp 5–8. Mỗi bài học là một hành tinh: em ôn tập, viết code chạy thật ngay trong trình duyệt, rồi đấu trùm để kiếm sao và gem.

**[Dùng thử ngay](https://viethoang261204.github.io/OneSpaceLab/)**, không cần cài gì.

![Trang chọn khóa học](docs/anh/khoa.webp)

| | |
|---|---|
| ![Bản đồ bài học](docs/anh/bando.webp) | ![Trang tiến độ](docs/anh/tiendo.webp) |
| ![Phòng thay đồ nhân vật](docs/anh/nhanvat.webp) | ![Chứng nhận và bảng xếp hạng](docs/anh/phanthuong.webp) |
| ![Đấu trùm](docs/anh/trum.webp) | ![Viết code Python](docs/anh/code.webp) |

## Có gì trong app

**Học sinh**
- Khóa 1 – Python có 10 bài, từ `print` đến chương trình gọi AI.
- Mỗi bài có phần ôn tập, hai bài thực hành viết code và vài trò chơi ôn lại đúng bài đó.
- 8 trò chơi: Bắn thiên thạch, Ghép cặp vệ tinh, Lắp tên lửa, Phi công lập trình, Săn bọ, Cổng Đúng – Sai, Gõ code siêu tốc và Đấu trùm.
- Màn tiến độ: tên lửa của em bay cao dần từ bệ phóng tới hành tinh đích theo số phần đã học, kèm nhật ký từng tuần và điểm từng phần.
- Nhân vật nam hoặc nữ với 18 trang phục, 10 tên lửa, đuôi lửa, vòng bay, bạn đồng hành và bối cảnh, mua bằng gem kiếm được khi tiến bộ. Món hiếm còn đòi thành tích: số bài đã xong, số trùm đã hạ, số lần đạt 100 điểm.
- Ba chứng nhận mỗi khóa, tải về hoặc in ra được, và bảng xếp hạng theo sao.

**Giảng viên**
- Sổ điểm của lớp, chấm bài và nhận xét từng em.
- Tiến độ cả lớp: em nào đang chậm, tuần này ai học thêm, xuất ra Excel (CSV).
- Mở khóa học cho cả lớp hoặc cho riêng từng em.

**Admin**
- Quản lý tài khoản và lớp, mở hoặc hẹn giờ mở từng bài, bật tắt trò chơi.

## Tài khoản dùng thử

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| Học sinh | `minhkhoi` | `hocsinh123` |
| Học sinh mới | `hocsinhmoi` | `hocsinh123` |
| Giảng viên | `colinh` | `giangvien123` |
| Admin | `admin` | `admin123` |

Mọi học sinh và lớp trong bản dùng thử đều là dữ liệu giả. Bản này chạy hoàn toàn trong trình duyệt, nên bài làm chỉ lưu trên máy của bạn và người khác không thấy.

## Chạy trên máy

Cần [Node.js](https://nodejs.org) 24 trở lên.

    git clone https://github.com/viethoang261204/OneSpaceLab.git
    cd OneSpaceLab
    npm install
    npm run dev

Mở http://localhost:5180. Không cần cài database: app dùng Postgres nhúng và lưu trong thư mục `.data/`. Muốn làm lại dữ liệu từ đầu thì tắt app, xoá `.data/` rồi chạy lại.

## Đưa lên mạng để dùng thật

Lớp học thật cần máy chủ và database chung. Repo có sẵn cấu hình cho [Render](https://render.com) và [Neon](https://neon.tech):

1. **Neon:** tạo project, bật *Connection pooling* và chép chuỗi `postgresql://...`.
2. **Render:** chọn *New → Blueprint*, trỏ tới repo này rồi điền:
   - `DATABASE_URL`: chuỗi vừa chép từ Neon.
   - `ADMIN_PASSWORD`: mật khẩu admin tự đặt, từ 6 ký tự.
3. Khi chạy xong, đăng nhập `admin` và vào `/app-admin` để tạo lớp, tài khoản và mở bài.

Giữ `SEED_DEMO=0` trên trang dùng thật, vì mật khẩu của các tài khoản giả được ghi công khai ở trên. `ADMIN_PASSWORD` chỉ dùng cho lần chạy đầu, sau đó đổi mật khẩu trong Cài đặt.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `content/` | Nội dung từng bài: câu hỏi, bài thực hành, dữ liệu trò chơi |
| `src/` | Giao diện (React, Vite) |
| `server/` | API và database (Express, Postgres) |
| `shared/` | Kiểu dữ liệu và danh mục dùng chung: khóa học, trò chơi, cửa hàng, chứng nhận |
| `demo/` | Phần giúp bản dùng thử chạy không cần máy chủ |
| `public/art/` | Hình minh hoạ |

Code Python của học sinh chạy bằng [Pyodide](https://pyodide.org) ngay trong trình duyệt.

**Thêm hoặc sửa bài:** mỗi bài là một tệp `content/lessonNN.ts`. Bài thuộc Khóa 2 thì thêm `course: 2`. Sửa xong chạy `npm run content` để thử mọi đáp án và code mẫu.

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy trên máy |
| `npm run check` | Kiểm tra kiểu |
| `npm test` | Chạy test API |
| `npm run content` | Kiểm tra nội dung bài học |
| `npm run build` rồi `npm start` | Chạy như trên máy chủ thật |
| `npm run build:pages` | Đóng gói bản dùng thử vào `dist-pages/` |

---

Created by **Viethoang**
