# B-Licence · Driving Simulator

Ứng dụng mô phỏng sa hình luyện thi hạng B, xây dựng bằng Vite + Three.js và Supabase.

## Tính năng
- 11 khu vực/bài luyện tập theo danh sách bài thi hạng B.
- Chọn xe STD (số tự động) hoặc MT (số sàn).
- Ba góc camera: trong xe, camera bám đuôi và nhìn từ trên cao.
- Điều khiển cảm ứng, bàn phím, ga, phanh, vô lăng và cần số.
- Lưu lượt thi và tiến độ bài tập lên Supabase.
- GitHub Actions tự động build kiểm tra khi push hoặc mở pull request.

## Chạy local
```bash
npm install
cp .env.example .env
npm run dev
```

Điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` trong file `.env`.

## Supabase
Chạy migration trong `supabase/migrations` trên Supabase SQL Editor hoặc dùng Supabase CLI. Chỉ dùng publishable/anon key ở trình duyệt; tuyệt đối không đưa service-role key vào frontend.

## Deploy
Vercel được kết nối với repository GitHub `hoangnd675/B-Licence`. Mỗi lần push lên `main`, Vercel sẽ tự động build và deploy. Thêm hai biến môi trường Supabase nêu trên trong Vercel Project Settings.

## Giới hạn
Đây là mô hình 3D luyện tập cơ bản. Hình học sa hình, mô hình vật lý xe và thuật toán chấm điểm chưa được chứng nhận là trùng khớp phần mềm sát hạch chính thức. Cần hiệu chỉnh theo bộ đề/quy định hiện hành trước khi dùng làm tài liệu ôn thi chính thức.
