# Danh sách tổng hợp nâng cấp V-SAT 2027 LTL (v2.0)

Bản nâng cấp này triển khai các nhóm đề xuất có tác động cao nhất trên toàn bộ mã nguồn `vsat-main` (giữ nguyên toàn bộ 30 đề / 750 câu hỏi, bộ nhận diện LTL và cấu trúc hiện có):

## 1. Hiệu năng, Dung lượng & Gói phụ thuộc
- Xóa thư mục rác `public/assets/aistudio/` (tiết kiệm ~774 KB).
- Chuyển đổi toàn bộ 191 ảnh PNG trong `public/images/empire/` sang WebP (resize max 1100px, quality 82), **giảm 12,44 MB** dung lượng; cập nhật `manifest.json` và `builtinVsatData.json` kèm `imageWidth`/`imageHeight` chống nhảy bố cục (CLS).
- Chuyển `ltl-emblem` và `ltl-watermark` sang WebP (giảm >50% dung lượng).
- Tách `vsat_jokes_5000.json` (626 KB) khỏi JS bundle sang `public/data/vsat_jokes_5000.json`, tải động (`fetch`) chỉ khi nộp bài kèm cache + chống lặp lại câu vừa dùng.
- Gỡ 3 gói không dùng trong `package.json`: `@google/genai`, `express`, `dotenv`, `@types/express`; đổi tên gói sang `vsat-2027-ltl` v2.0.0.
- Tách chunk bundle (`vendor-react`, `vendor-katex`, `vendor-icons`) trong `vite.config.ts`.
- Áp dụng `React.lazy` + `Suspense` trong `src/App.tsx` cho `AdminPage`, `AdminLoginGate`, `HistoryPage`, `ResultPage`, `AnswerKeyModal`, `ExamEditorModal`.
- Bổ sung **LRU Cache** cho KaTeX trong `src/components/MathText.tsx` để không parse lại DOM lặp lại.
- Thêm `loading="lazy"`, `decoding="async"`, `width`/`height` và preload ảnh câu kế tiếp trong `ExamRoom.tsx` / `QuestionCard.tsx`.

## 2. Phòng thi trực tuyến & Trải nghiệm làm bài (`ExamRoom.tsx`, `QuestionCard.tsx`, `FormulaDrawer.tsx`)
- Tự động lưu bài đang làm (`activeExam`) vào `localStorage` và khôi phục khi F5 + banner **"Tiếp tục làm bài dở"** trên trang chủ.
- Cảnh báo `beforeunload` khi lỡ đóng tab lúc đang thi.
- **Chế độ 1 câu/trang** (giống máy thi V-SAT thật) + chuyển đổi nhanh Xem tất cả / Từng câu.
- **Gắn cờ xem lại (Flag/Bookmark)** từng câu hiển thị chấm vàng trên Palette.
- **Nút xóa nhanh lựa chọn** của từng câu & **nút Báo lỗi đề/đáp án** copy sẵn mã đề + số câu.
- **Chế độ Tự luyện (Practice Mode)** cho phép kiểm tra đáp án & lời giải từng câu ngay trong phòng thi.
- **Bàn phím ký tự toán mini** (`-`, `,`, `.`, `/`) + cảnh báo nhập sai định dạng ngay dưới ô Trả lời ngắn.
- **Lightbox phóng to ảnh** khi bấm vào hình minh họa đề bài + làm dịu ảnh nền trắng ở Dark Mode.
- **Che nội dung đề thi khi bấm Tạm dừng (Pause)** để chống gian lận thời gian.
- **Chế độ Tập trung (Zen Mode)** ẩn Header/Footer, **Chế độ Toàn màn hình (Fullscreen)**, và nút **Ẩn đồng hồ**.
- **Bảng tra cứu công thức Toán V-SAT nhanh** (`FormulaDrawer.tsx`) mở ngay không cần rời phòng thi.
- **Phím tắt bàn phím**: `Ctrl+K` (tìm nhanh), `?` (hướng dẫn phím tắt), `←`/`→` (đổi câu), `F` (gắn cờ), `P` (tạm dừng), `Z` (tập trung), `Ctrl+Enter` (nộp bài), `Esc` (đóng modal).
- **Thanh tiến độ 3px** dính trên đầu phòng thi + **Modal xác nhận nộp bài liệt kê chi tiết các câu thiếu ý** (VD: mới chọn 2/4 ý Đ/S) bấm nhảy thẳng tới câu đó.

## 3. Luyện tập thông minh, Chấm điểm & Phân tích (`grader.ts`, `exams.ts`, `ResultPage.tsx`, `ExamsPage.tsx`, `HistoryPage.tsx`)
- Nâng cấp `grader.ts`: hỗ trợ phân số (`3/2` = `1.5`), chuẩn hóa `-0` = `0`, hỗ trợ đề custom có số ý Đ/S khác 4.
- **Tạo đề trộn ngẫu nhiên 25 câu** chuẩn cấu trúc V-SAT (9 Đ/S + 6 TN + 5 Ghép + 5 TLN) từ kho 750 câu.
- **Sổ tay câu sai** & nút **"Ôn X câu sai"** trực tiếp trên trang Kết quả và Trang chủ.
- **Luyện riêng từng phần** (Đúng/Sai, Trắc nghiệm, Ghép cột, Trả lời ngắn).
- **Phân tích chuyên sâu trên `ResultPage.tsx`**: đếm số câu mất oan Phần I (đạt 3/4 ý), tỷ lệ ý Đ/S đúng, chuỗi câu đúng dài nhất, thống kê bỏ trống/sai/rời tab, chọn hệ quy đổi điểm (`CTU 2026` / `Tuyến tính`), thu gọn/mở rộng tất cả lời giải, gợi ý 3 đề tiếp theo.
- **Trang chủ `ExamsPage.tsx`**: sắp xếp đề (`Mặc định`, `Chưa làm trước`, `Điểm thấp nhất`, `Mới nhất`), chuỗi ngày học **Daily Streak**, đếm ngược ngày thi V-SAT 2027, nút sao chép link chia sẻ đề (`?exam=...`), thanh trượt quy đổi điểm nhanh và FAQ V-SAT.
- **Trang lịch sử `HistoryPage.tsx`**: **Lịch nhiệt luyện đề 60 ngày (Activity Heatmap)**, lọc lịch sử theo tên đề, **Xuất CSV** (chống Formula Injection) và **Mã đồng bộ thiết bị (`VSATSYNC1:`)** không cần đăng nhập Google.

## 4. Bảo mật, SEO, PWA, Accessibility & DevOps
- Nâng cấp `adminAuth.ts`: băm PIN bằng **PBKDF2 (100.000 vòng)**, khóa tạm **30 giây sau 5 lần nhập sai**, tự hết hạn phiên (30 phút hoặc 7 ngày).
- Lọc chặt đường dẫn ảnh chống XSS (`safeImageUrl`), giới hạn file import JSON `<= 2MB` và `<= 200` câu, kiểm tra cấu trúc file sao lưu (`validateBackupPayload`), xử lý `QuotaExceededError` trong `storage.ts`, thêm nút **Xóa dữ liệu máy này** ở Footer.
- **SEO**: `public/robots.txt`, `public/sitemap.xml` (đủ 30 đề), `public/og-image.png` (1200×630), `canonical`, `og:locale`, `og:site_name`, `author`, **JSON-LD (`WebSite`, `Course`, `FAQPage`)**, cập nhật `document.title` động theo từng trang/đề.
- **PWA Offline-First**: `public/manifest.json`, icon 192/512, `public/sw.js` tự động cache App Shell + dữ liệu, banner báo trạng thái ngoại tuyến.
- **Accessibility & In ấn**: Skip-to-content link, `:focus-visible`, `prefers-reduced-motion`, KaTeX cuộn ngang trên mobile, `break-inside: avoid` + `@page` khi in PDF, số dòng kẻ PDF tự động thích ứng theo dạng câu hỏi.
- **Kiến trúc & CI/CD**: `ErrorBoundary.tsx` chống trắng trang, `vercel.json` (Security Headers + Cache-Control), `.github/workflows/ci.yml`, `scripts/validate-exams.mjs`, `scripts/test-grader.mjs` và `README.md`.

---

# Nâng cấp Đợt 2 — Phiên bản v3.0 (Hoàn thiện toàn diện)

## 5. Gắn nhãn học thuật & Luyện tập chuyên sâu
- Tự động phân loại `topic` (9 chuyên đề Toán THPT: Hình học Oxyz, Xác suất & Thống kê, Hàm số & Đạo hàm, Nguyên hàm - Tích phân, Hình học không gian, Mũ & Logarit, Tổ hợp & Dãy số, Lượng giác & Phương trình, Tổng hợp) và `difficulty` (`NB`/`TH`/`VD`/`VDC`) cho toàn bộ **750 câu hỏi** trong `builtinVsatData.json`.
- **Luyện theo chuyên đề** (`buildTopicPracticeExam`) chọn trực tiếp chuyên đề ngay trên thanh Luyện nhanh của `ExamsPage.tsx`.
- **Đề mini 15 phút** (`buildMiniExam`: 8 câu đủ 4 phần) cho phiên ôn ngắn.
- **Trình nhập nhanh từ văn bản Word/Text (`parsePlainTextExam`)** + **Xem trước KaTeX trực tiếp (Live Preview)** trong `ExamEditorModal.tsx`.

## 6. Trải nghiệm phòng thi & Công cụ hỗ trợ (`ExamRoom.tsx`, `QuestionCard.tsx`, `ScratchpadModal.tsx`)
- **Bảng nháp vẽ tay Canvas (`ScratchpadModal.tsx`)** hỗ trợ chuột/cảm ứng, 4 màu mực, cục tẩy và xóa sạch.
- **Gạch bỏ phương án nhiễu (Strikethrough)** bằng chuột phải trên đáp án Trắc nghiệm `mcq` (lưu trong `activeExam.eliminated`).
- **Ghi chú nhanh theo từng câu** (sticky note nhỏ trên `QuestionCard`) và **Đọc đề bằng giọng nói (`Web Speech API` tiếng Việt)**.
- **Chế độ không giới hạn thời gian (Untimed)** đếm xuôi thời gian làm bài thay vì tự động nộp khi hết giờ.
- **Vuốt trái/phải (Touch Swipe)** chuyển câu trên điện thoại khi ở chế độ 1 câu/trang.
- **Khóa cuộn nền (`overflow: hidden`)** trên `ModalDialog.tsx` khi mở hộp thoại trên mobile.

## 7. Biểu đồ, Chia sẻ & Gamification (`ScoreCharts.tsx`, `exportUtils.ts`, `ResultPage.tsx`, `ExamsPage.tsx`)
- **Biểu đồ Radar 4 phần (`RadarPartChart` SVG siêu nhẹ)** hiển thị ngay trên `ResultPage.tsx`.
- **So sánh tiến bộ với lần làm trước của cùng đề** (+ / - bao nhiêu điểm) và **Ô ghi chú tự đánh giá** lưu vào `AttemptRecord`.
- **Xuất thẻ ảnh kết quả PNG (1200×630)** chuẩn LTL để chia sẻ lên Story/Zalo.
- **Xuất đề thi ra file LaTeX (`.tex`)** chuẩn `Câu N:[LTL]` sẵn sàng biên dịch XeLaTeX.
- **Thách đấu bạn bè (`?exam=...&chal=...`)**: tạo link thách đấu kèm điểm số và hiện banner thách đấu khi bạn bè mở link.
- **Mục tiêu tuần (3 đề/tuần)** và **6 Huy hiệu thành tích** (`computeAchievements`) hiển thị trên trang chủ.
