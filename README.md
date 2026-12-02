# B-Licence 3D — Vietnam Driving Test Simulator

Ứng dụng web mô phỏng luyện thi sát hạch lái xe ô tô sa hình Việt Nam, xây dựng bằng **Vite + Three.js**. Môi trường, xe, biển báo, cây xanh, bó vỉa và vạch đường được tạo trực tiếp bằng Three.js Geometry/Materials; không cần tải mô hình 3D hoặc tệp âm thanh từ máy chủ bên ngoài.

## Chạy local

```bash
npm install
npm run dev
```

## Build production

```bash
npm run build
npm run preview
```

## Deploy Vercel

Repository: https://github.com/hoangnd675/B-Licence  
Production: https://b-licence.vercel.app

Cấu hình Vercel: Framework preset **Vite**, Build command `npm run build`, Output directory `dist`. Các thiết lập này đã được khai báo trong `vercel.json`.

## Điều khiển

- **Vô lăng:** kéo bằng chuột hoặc cảm ứng.
- **Ga / phanh:** nhấn giữ; hỗ trợ pointer events.
- **Số:** P, R, N, D.
- **Camera:** 1 (cockpit), 2 (chase), 3 (top-down).
- **Xi-nhan:** trái/phải; Hazard để bật cảnh báo.
- **Bài thi:** thi liên hoàn 11 bài hoặc chọn luyện tập từng bài, bao gồm ghép xe ngang mở rộng.
- **Phím tắt:** mũi tên hoặc WASD để điều khiển; phím 1/2/3 đổi camera.

## Phạm vi mô phỏng

Đây là sản phẩm học tập/giải trí. Mô hình vật lý xe, cảm biến, sa hình, thời gian và checkpoint được giản lược cho trình duyệt; nút xác nhận bài chạy checklist mô phỏng, chưa phải hệ thống cảm biến tự động hay phần mềm sát hạch được cơ quan quản lý chứng nhận. Cần hiệu chỉnh kích thước sa hình, vị trí vạch, vùng cảm biến, luật trừ điểm và tình huống thực tế theo quy chuẩn sát hạch hiện hành trước khi dùng làm công cụ đào tạo chính thức.
