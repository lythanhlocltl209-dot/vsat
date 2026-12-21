import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  FileDown,
  FileText,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import { formatPercent, formatTime, getMasteryTier, gradeVsat } from '../utils/grader';
import {
  loadStudentMeta,
  safeDriveId,
  saveJson,
  STORAGE_STUDENT_META,
} from '../utils/storage';
import type {
  AppSettings,
  AttemptRecord,
  PdfExportOptions,
  ReviewFilter,
  VsatExam,
} from '../types/vsat';
import { ModalDialog } from './ModalDialog';
import { PiscesIcon } from './PiscesIcon';
import { QuestionCard } from './QuestionCard';
import { ScoreRing } from './ScoreCharts';

interface ResultPageProps {
  attempt: AttemptRecord | undefined;
  exam: VsatExam | undefined;
  settings: AppSettings;
  isAdmin: boolean;
  onStartExam: (examId: string) => void;
  onNavigate: (route: string) => void;
  onNotify: (msg: string) => void;
}

export function ResultPage({
  attempt,
  exam,
  settings,
  isAdmin,
  onStartExam,
  onNavigate,
  onNotify,
}: ResultPageProps) {
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfOptions, setPdfOptions] = useState<PdfExportOptions>(() => {
    const saved = loadStudentMeta();
    return {
      studentName: saved.studentName,
      studentClass: saved.studentClass,
      scope: 'all',
    };
  });
  const [isPrinting, setIsPrinting] = useState(false);

  const graded = useMemo(() => {
    if (!exam || !attempt) return null;
    return gradeVsat(exam, attempt.answers);
  }, [exam, attempt]);

  useEffect(() => {
    const handleAfterPrint = () => {
      setIsPrinting(false);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  if (!attempt) {
    return (
      <main className="container">
        <div className="empty-state">
          <p className="mb-3 font-semibold" style={{ color: 'var(--tx-2)' }}>
            Không tìm thấy kết quả bài làm.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('/exams')}>
            Về kho đề
          </button>
        </div>
      </main>
    );
  }

  if (!exam || !graded) {
    return (
      <main className="container">
        <div className="empty-state">
          <p className="mb-3 font-semibold" style={{ color: 'var(--tx-2)' }}>
            Đề thi này đã bị xóa khỏi danh sách JSON.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('/history')}>
            Về lịch sử
          </button>
        </div>
      </main>
    );
  }

  const qs = exam.questions || [];
  const canShowPdf = isAdmin || settings.allowStudentPdfLinks;
  const lgId = safeDriveId(settings.driveLoiGiaiId);
  const lgUrl =
    canShowPdf && exam.lgPage && lgId
      ? `https://drive.google.com/file/d/${lgId}/view`
      : '';

  const incorrectCount = graded.details.filter((d) => d.status !== 'correct').length;
  const pct = formatPercent(graded.totalPts, graded.maxScore);
  const tier = getMasteryTier(graded.totalPts, graded.maxScore);

  const partBreakdown = [
    { label: 'Phần I · Đúng / Sai', pts: graded.p1Pts, max: graded.p1Max, color: 'var(--pri-solid)' },
    { label: 'Phần II · Trắc nghiệm', pts: graded.p2Pts, max: graded.p2Max, color: 'var(--brand)' },
    { label: 'Phần III · Ghép cột', pts: graded.p3Pts, max: graded.p3Max, color: 'var(--teal)' },
    { label: 'Phần IV · Trả lời ngắn', pts: graded.p4Pts, max: graded.p4Max, color: 'var(--warn-solid)' },
  ].filter((p) => p.max > 0);

  const activeFilter: ReviewFilter = isPrinting
    ? pdfOptions.scope === 'incorrect'
      ? 'incorrect'
      : 'all'
    : reviewFilter;

  const visibleItems = qs
    .map((q, idx) => ({
      q,
      idx,
      detail: graded.details[idx],
      prevContext: idx > 0 ? qs[idx - 1].context ?? null : null,
    }))
    .filter((item) => {
      if (activeFilter === 'correct') return item.detail.status === 'correct';
      if (activeFilter === 'incorrect') return item.detail.status !== 'correct';
      return true;
    });

  const handleConfirmExportPdf = () => {
    saveJson(STORAGE_STUDENT_META, {
      studentName: pdfOptions.studentName.trim(),
      studentClass: pdfOptions.studentClass.trim(),
    });
    setShowPdfModal(false);
    setIsPrinting(true);

    const prevTitle = document.title;
    const safeExamCode = exam.isCustom ? 'JSON' : `De${exam.num}`;
    const safeName = pdfOptions.studentName.trim()
      ? `_${pdfOptions.studentName
          .trim()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}`
      : '';
    document.title = `KetQua_VSAT2027_${safeExamCode}${safeName}_${graded.totalPts}-${graded.maxScore}d`;

    const restoreTitle = () => {
      document.title = prevTitle;
      setIsPrinting(false);
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);

    onNotify('Đang mở hộp thoại xuất PDF…');
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
        setTimeout(() => {
          document.title = prevTitle;
          setIsPrinting(false);
        }, 1200);
      }, 120);
    });
  };

  return (
    <main className="container">
      {/* Formal A4 Print-Only Report Header */}
      <section className="print-only print-header" aria-hidden="true">
        <div className="print-header-top">
          <div className="print-brand">
            <span className="print-brand-mark">
              <PiscesIcon size={18} />
            </span>
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontWeight: 700,
                  fontSize: '15px',
                  color: '#0b4aa2',
                }}
              >
                PHIẾU KẾT QUẢ &amp; CHI TIẾT BÀI LÀM V-SAT 2027 TOÁN
              </div>
              <div style={{ fontSize: '11.5px', color: '#0284c7', fontWeight: 600 }}>
                Hệ thống luyện đề trực tuyến · {settings.brandSub}
              </div>
            </div>
          </div>

          <div className="print-score-box">
            <div style={{ fontSize: '10.5px', color: '#475569', fontWeight: 700 }}>
              TỔNG ĐIỂM ({pct}%)
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#0b4aa2', lineHeight: 1.1 }}>
              {graded.totalPts}{' '}
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                / {graded.maxScore}đ
              </span>
            </div>
          </div>
        </div>

        <div className="print-meta-grid">
          <div>
            <strong>Đề thi:</strong> {exam.title}
          </div>
          <div>
            <strong>Ngày giờ nộp:</strong> {attempt.submittedAt}
          </div>
          {pdfOptions.studentName.trim() && (
            <div>
              <strong>Họ và tên:</strong> {pdfOptions.studentName.trim()}
            </div>
          )}
          {pdfOptions.studentClass.trim() && (
            <div>
              <strong>Lớp / Trường:</strong> {pdfOptions.studentClass.trim()}
            </div>
          )}
          <div>
            <strong>Thời gian làm bài:</strong> {formatTime(attempt.elapsedSec)}
          </div>
          <div>
            <strong>Số câu đạt điểm tối đa:</strong> {graded.fullCorrectQs}/{qs.length} câu
            {pdfOptions.scope === 'incorrect' ? ' (Đang in: Câu sai & bỏ trống)' : ''}
          </div>
        </div>

        <div className="print-breakdown">
          {partBreakdown.map((p) => (
            <div key={p.label} className="print-bd-item">
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>{p.label}</div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#0b4aa2' }}>
                {p.pts}/{p.max}đ
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Screen Result Hero with SVG Ring & 4-Part Breakdown Bars */}
      <section className="result-hero no-print">
        <ScoreRing
          value={graded.totalPts}
          max={graded.maxScore}
          size={128}
          strokeWidth={11}
          primaryText={`${graded.totalPts}`}
          secondaryText={`/ ${graded.maxScore}đ · ${pct}%`}
          color={tier.color}
          ariaLabel={`Tổng điểm ${graded.totalPts} trên ${graded.maxScore} điểm (${pct}%)`}
        />

        <div className="w-full min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1.5 justify-center md:justify-start">
            <span className={`chip ${tier.chipClass}`}>{tier.label}</span>
            <span className="chip chip-neutral">
              Hoàn hảo {graded.fullCorrectQs}/{qs.length} câu
            </span>
          </div>
          <h1 className="m-0 mb-1 text-[21px] sm:text-[23px] font-extrabold" style={{ color: 'var(--tx)' }}>
            {exam.title}
          </h1>
          <div className="text-[13px]" style={{ color: 'var(--mu)' }}>
            Thời gian: <strong>{formatTime(attempt.elapsedSec)}</strong> · Nộp lúc {attempt.submittedAt}
          </div>

          <div className="breakdown-bars">
            {partBreakdown.map((p) => {
              const pPct = formatPercent(p.pts, p.max);
              return (
                <div key={p.label} className="bd-bar-item">
                  <div className="bd-bar-top">
                    <span style={{ color: 'var(--tx-2)' }}>{p.label}</span>
                    <span className="bd-bar-val">
                      {p.pts}/{p.max}đ ({pPct}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${pPct}%`, background: p.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="result-actions">
          <button type="button" className="btn btn-brand" onClick={() => setShowPdfModal(true)}>
            <FileDown size={16} aria-hidden="true" /> Xuất kết quả PDF
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onStartExam(exam.id)}>
            <RotateCcw size={15} aria-hidden="true" /> Làm lại đề này
          </button>
          {lgUrl && (
            <a
              className="btn btn-secondary"
              href={lgUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FileText size={15} aria-hidden="true" /> PDF Lời giải
            </a>
          )}
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('/exams')}>
            <ArrowLeft size={15} aria-hidden="true" /> Về kho đề
          </button>
        </div>
      </section>

      {/* Review Filter Strip */}
      <div className="part-bar no-print">
        <div className="part-pills no-scrollbar" role="tablist" aria-label="Lọc câu hỏi đã chấm">
          <button
            type="button"
            role="tab"
            aria-selected={reviewFilter === 'all'}
            className={`pill ${reviewFilter === 'all' ? 'active' : ''}`}
            onClick={() => setReviewFilter('all')}
          >
            Tất cả ({qs.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={reviewFilter === 'incorrect'}
            className={`pill ${reviewFilter === 'incorrect' ? 'active' : ''}`}
            onClick={() => setReviewFilter('incorrect')}
          >
            Sai / Một phần / Trống ({incorrectCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={reviewFilter === 'correct'}
            className={`pill ${reviewFilter === 'correct' ? 'active' : ''}`}
            onClick={() => setReviewFilter('correct')}
          >
            Đúng hoàn toàn ({graded.fullCorrectQs})
          </button>
        </div>
      </div>

      {/* Detailed Graded Questions */}
      <div>
        {visibleItems.length === 0 ? (
          <div className="empty-state">
            <p className="m-0 font-semibold" style={{ color: 'var(--tx-2)' }}>
              Không có câu hỏi nào thuộc mục lọc này.
            </p>
          </div>
        ) : (
          visibleItems.map((item, visibleIdx) => {
            const qNum = String(item.q.number || item.idx + 1);
            const effectivePrevContext =
              visibleIdx > 0 ? visibleItems[visibleIdx - 1].q.context ?? null : null;

            return (
              <QuestionCard
                key={`${attempt.id}-${qNum}`}
                question={item.q}
                index={item.idx}
                userAnswer={attempt.answers[qNum]}
                gradeDetail={item.detail}
                prevContext={effectivePrevContext}
              />
            );
          })
        )}
      </div>

      <div className="print-only print-footer-note" aria-hidden="true">
        <span>{settings.brandSub} · Luyện đề V-SAT 2027 Toán</span>
        <span>Xuất từ kết quả chấm tự động thang điểm {graded.maxScore}</span>
      </div>

      {/* Native PDF Export Options Dialog */}
      <ModalDialog
        open={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        ariaLabelledBy="pdf-modal-title"
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h1 id="pdf-modal-title" className="dialog-title">
              Xuất kết quả &amp; bài làm ra PDF
            </h1>
            <p className="m-0 text-[13px]" style={{ color: 'var(--mu)' }}>
              Tạo bản in A4 có đầy đủ điểm 4 phần, đáp án chuẩn và công thức KaTeX sắc nét.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={() => setShowPdfModal(false)}
            aria-label="Đóng"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 my-4">
          <div>
            <label htmlFor="pdf-student-name" className="field-label">
              Họ và tên thí sinh (tùy chọn)
            </label>
            <input
              id="pdf-student-name"
              type="text"
              className="input"
              placeholder="VD: Nguyễn Minh Anh"
              autoFocus
              value={pdfOptions.studentName}
              onChange={(e) =>
                setPdfOptions((prev) => ({ ...prev, studentName: e.target.value }))
              }
            />
          </div>

          <div>
            <label htmlFor="pdf-student-class" className="field-label">
              Lớp / Trường (tùy chọn)
            </label>
            <input
              id="pdf-student-class"
              type="text"
              className="input"
              placeholder="VD: 12A1 · THPT Chuyên..."
              value={pdfOptions.studentClass}
              onChange={(e) =>
                setPdfOptions((prev) => ({ ...prev, studentClass: e.target.value }))
              }
            />
          </div>

          <div>
            <div className="field-label">Nội dung chi tiết bài làm trong PDF</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                className={`btn ${pdfOptions.scope === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPdfOptions((prev) => ({ ...prev, scope: 'all' }))}
              >
                Toàn bộ đề ({qs.length} câu)
              </button>
              <button
                type="button"
                disabled={incorrectCount === 0}
                className={`btn ${pdfOptions.scope === 'incorrect' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPdfOptions((prev) => ({ ...prev, scope: 'incorrect' }))}
              >
                Câu sai &amp; trống ({incorrectCount})
              </button>
            </div>
          </div>

          <div className="alert-box info">
            <span>
              Trong cửa sổ in, hãy chọn <strong>Lưu dưới dạng PDF (Save as PDF)</strong> và bật{' '}
              <strong>Đồ họa nền (Background graphics)</strong> để giữ nguyên màu đánh dấu đúng/sai.
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={() => setShowPdfModal(false)}>
            Đóng
          </button>
          <button type="button" className="btn btn-primary" onClick={handleConfirmExportPdf}>
            <Printer size={15} aria-hidden="true" /> In / Lưu file PDF
          </button>
        </div>
      </ModalDialog>
    </main>
  );
}
