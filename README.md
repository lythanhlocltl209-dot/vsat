# V-SAT 2027 Toán · Luyện Đề Trực Tuyến (Lý Vân Phong – LTL)

Phòng luyện đề trực tuyến chuẩn cấu trúc **V-SAT 2027 môn Toán (thang điểm 150, 25 câu, 90 phút)** với 30 đề tích hợp sẵn (750 câu hỏi), chấm điểm tự động 4 dạng bài, quy đổi điểm bách phân vị CTU, hiển thị KaTeX có cache, hỗ trợ cài đặt PWA chạy ngoại tuyến và xuất phiếu PDF A4 cách dòng chuẩn LTL.

## Chạy cục bộ

```bash
npm install
npm run dev
```

## Kiểm tra & Build

```bash
npm run validate:exams   # Kiểm tra toàn vẹn 30 đề & ảnh minh họa
npm test                 # Chạy unit test bộ chấm điểm
npm run lint             # Kiểm tra TypeScript (tsc --noEmit)
npm run build            # Build production (tách chunk React / KaTeX / Icons)
```

## Triển khai

Đã cấu hình sẵn `vercel.json` (Security Headers, Cache-Control immutable cho `/assets` & `/images`, SPA fallback) và `.github/workflows/ci.yml`. Chỉ cần đẩy lên GitHub và kết nối Vercel / Cloudflare Pages.

## Định dạng file JSON đề thi

Mỗi đề gồm `title`, `subtitle`, `tag`, `durationMinutes` và mảng `questions` với 4 loại `type`: `tf`, `mcq`, `match`, `short` (xem mẫu `SAMPLE_EXAM_TEMPLATE` trong `src/data/exams.ts`).
