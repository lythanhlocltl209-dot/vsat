import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  FileDown,
  FileText,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import { WM_URL } from '../data/watermarks';
import {
  convertVsatTo10,
  formatPercent,
  formatScore10Vi,
  formatTime,
  getGradeAnalytics,
  getMasteryTier,
  gradeVsat,
  VSAT_CONVERSION_PRESETS,
} from '../utils/grader';
import {
  loadStudentMeta,
  safeDriveId,
  saveJson,
  STORAGE_STUDENT_META,
} from '../utils/storage';
import type {
  AppSettings,
  AttemptRecord,
  ConversionPresetId,
  PdfExportOptions,
  ReviewFilter,
  VsatExam,
} from '../types/vsat';
import { ModalDialog } from './ModalDialog';
import { QuestionCard } from './QuestionCard';
import { RadarPartChart, ScoreRing } from './ScoreCharts';
import { buildChallengeLink, exportExamToLatex, exportResultCardPng } from '../utils/exportUtils';
import type { AttemptTuViBreakdown, RankInfo } from '../utils/rank';

interface ResultPageProps {
  attempt: AttemptRecord | undefined;
  exam: VsatExam | undefined;
  allExams: VsatExam[];
  attempts: AttemptRecord[];
  rankInfo: RankInfo;
  attemptTuVi?: AttemptTuViBreakdown;
  settings: AppSettings;
  isAdmin: boolean;
  onStartExam: (examId: string, retry?: boolean) => void;
  onRetryWrong: (attempt: AttemptRecord) => void;
  onNavigate: (route: string) => void;
  onUpdateAttemptNote: (attemptId: string, note: string) => void;
  onNotify: (msg: string) => void;
}

export function ResultPage({
  attempt,
  exam,
  allExams,
  attempts,
  rankInfo,
  attemptTuVi,
  settings,
  isAdmin,
  onStartExam,
  onRetryWrong,
  onNavigate,
  onUpdateAttemptNote,
  onNotify,
}: ResultPageProps) {
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [hideExplanations, setHideExplanations] = useState(false);
  const [convPreset, setConvPreset] = useState<ConversionPresetId>('ctu2026');
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [ruledLines, setRuledLines] = useState(false);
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

  const analytics = useMemo(() => (graded ? getGradeAnalytics(graded) : null), [graded]);
  const [noteDraft, setNoteDraft] = useState(() => attempt?.note || '');

  const prevSameExam = useMemo(() => {
    if (!attempt) return null;
    const same = attempts.filter((a) => a.examId === attempt.examId && a.id !== attempt.id);
    return same.length > 0 ? same[0] : null;
  }, [attempts, attempt]);

  const nextExams = useMemo(() => {
    if (!exam) return [];
    return allExams.filter((e) => !e.hidden && !e.isVirtual && e.id !== exam.id).slice(0, 3);
  }, [allExams, exam]);

  useEffect(() => {
    const handleAfterPrint = () => {
      setIsPrinting(false);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  if (!attempt) {
    return (
      <main id="main-content" className="container">
        <div className="empty-state">
          <p className="mb-3 font-semibold" style={{ color: 'var(--tx-2)' }}>
            Không tìm thấy kết quả bài làm.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('/exams')}>
            Hồi Phúc Địa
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
            Về Điển Tịch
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
  const converted10 = attempt.converted10 ?? convertVsatTo10(graded.totalPts);

  const partBreakdown = [
    { label: 'Phần I · Đúng / Sai', pts: graded.p1Pts, max: graded.p1Max, color: 'var(--pri-light)' },
    { label: 'Phần II · Trắc nghiệm', pts: graded.p2Pts, max: graded.p2Max, color: 'var(--pri-solid)' },
    { label: 'Phần III · Ghép cột', pts: graded.p3Pts, max: graded.p3Max, color: 'var(--teal)' },
    { label: 'Phần IV · Trả lời ngắn', pts: graded.p4Pts, max: graded.p4Max, color: 'var(--butter-rich)' },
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
    const suffix = ruledLines ? '_CachDong' : '';
    document.title = `KetQua_VSAT2027_${safeExamCode}${safeName}_${graded.totalPts}-${graded.maxScore}d${suffix}`;

    const restoreTitle = () => {
      document.title = prevTitle;
      setIsPrinting(false);
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);

    onNotify('Đang mở hộp thoại xuất PDF chuẩn LTL…');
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
      {/* Print-Only Centered Song Ngư LTL Watermark (opacity ~17% in source PNG) */}
      <div className="print-only print-watermark" aria-hidden="true">
        <img src={WM_URL} alt="" />
      </div>

      {/* Print-Only LTL Single-Rule Running Header (LTL SKILL §3) */}
      <header className="print-only print-running-header" aria-hidden="true">
        <span className="print-rh-left">
          ▸ {exam.title} — Toán V-SAT 2027
        </span>
        <span className="print-rh-right">{settings.brandSub}</span>
      </header>

      {/* Formal A4 Print-Only Report Header Block */}
      <section className="print-only print-header" aria-hidden="true">
        <div className="print-header-cols">
          <div>
            <div style={{ fontWeight: 700, textTransform: 'uppercase' }}>
              HỆ THỐNG LUYỆN ĐỀ V-SAT 2027
            </div>
            <div style={{ fontWeight: 700, color: '#0079bc' }}>{settings.brandSub}</div>
            <div style={{ fontWeight: 700 }}>
              {exam.isCustom ? 'ĐỀ TỰ CHỌN JSON' : `ĐỀ LUYỆN TẬP SỐ ${exam.num}`}
            </div>
            <div style={{ fontStyle: 'italic', color: '#334155', fontSize: '9pt' }}>
              (Bài làm gồm {visibleItems.length} câu{ruledLines ? ' · Bản cách dòng' : ''})
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 700, textTransform: 'uppercase' }}>
              PHIẾU KẾT QUẢ &amp; CHI TIẾT BÀI LÀM
            </div>
            <div style={{ color: '#0079bc', fontWeight: 600 }}>Ngày nộp: {attempt.submittedAt}</div>
            <div style={{ fontWeight: 700 }}>Môn : Toán (Thang {graded.maxScore} điểm)</div>
            <div style={{ fontStyle: 'italic', color: '#334155', fontSize: '9pt' }}>
              Thời gian làm bài: {formatTime(attempt.elapsedSec)}
            </div>
          </div>
        </div>

        <div className="print-meta-strip">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 18px' }}>
            {pdfOptions.studentName.trim() && (
              <span>
                <strong>Họ và tên:</strong> {pdfOptions.studentName.trim()}
              </span>
            )}
            {pdfOptions.studentClass.trim() && (
              <span>
                <strong>Lớp / Trường:</strong> {pdfOptions.studentClass.trim()}
              </span>
            )}
            <span>
              <strong>Hoàn hảo:</strong> {graded.fullCorrectQs}/{qs.length} câu
              {pdfOptions.scope === 'incorrect' ? ' (Chỉ in câu sai & trống)' : ''}
            </span>
          </div>
          <div className="print-score-highlight">
            {graded.totalPts}/{graded.maxScore} điểm ({pct}%)
          </div>
        </div>

        <div className="print-breakdown">
          {partBreakdown.map((p) => (
            <div key={p.label} className="print-bd-item">
              <div style={{ fontSize: '8.2pt', color: '#334155', fontWeight: 600 }}>{p.label}</div>
              <div style={{ fontSize: '10.5pt', fontWeight: 700, color: '#003d8e' }}>
                {p.pts}/{p.max}đ
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Screen Result Hero with SVG Ring, LTL Seal & Cultivation Summary */}
      <section
        className="result-hero gu-frame anim-enter no-print"
        style={{ '--tier-color': rankInfo.tier.color } as CSSProperties}
      >
        <ScoreRing
          value={graded.totalPts}
          max={graded.maxScore}
          size={130}
          strokeWidth={11}
          primaryText={`${graded.totalPts}`}
          secondaryText={`/ ${graded.maxScore}đ · ${pct}%`}
          color={tier.color}
          ariaLabel={`Tổng điểm ${graded.totalPts} trên ${graded.maxScore} điểm (${pct}%)`}
        />

        <div className="w-full min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1.5 justify-center md:justify-start">
            <span className={`chip ${tier.chipClass}`}>{tier.label}</span>
            {graded.maxScore >= 150 && graded.totalPts >= 150 && (
              <span
                className="chip"
                style={{
                  background: 'linear-gradient(135deg, rgba(244, 214, 134, 0.3), rgba(0, 61, 142, 0.14))',
                  border: '1px solid rgba(217, 155, 42, 0.72)',
                  color: 'var(--pri)',
                }}
              >
                ★ Vĩnh Sinh · 150/150
              </span>
            )}
            <span className="chip chip-butter">
              Hoàn hảo {graded.fullCorrectQs}/{qs.length} câu
            </span>
            <span className="ltl-seal">{settings.brandSub}</span>
          </div>
          <h1
            className="m-0 mb-1 font-bold"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.28rem, 1.05rem + 0.8vw, 1.62rem)',
              color: 'var(--pri)',
            }}
          >
            {exam.title}
          </h1>
          <div className="text-[0.95rem] font-semibold mt-1" style={{ color: 'var(--tx)' }}>
            Quy đổi thang 10: {formatScore10Vi(converted10)}/10
          </div>
          {attempt.joke && (
            <p
              className="m-0 mt-1 mb-1.5 text-[0.95rem] font-bold leading-snug"
              style={{ color: 'var(--pri)' }}
            >
              {attempt.joke}
            </p>
          )}
          <div className="text-[0.82rem]" style={{ color: 'var(--mu)' }}>
            Thời gian: <strong>{formatTime(attempt.elapsedSec)}</strong> · Nộp lúc {attempt.submittedAt}
          </div>

          <div className="result-tuvi-box">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.84rem] font-bold" style={{ fontFamily: 'var(--font-serif)', color: rankInfo.tier.color }}>
                {rankInfo.tier.icon} {rankInfo.fullLabel} · {rankInfo.tier.essenceName}
              </span>
              <span
                className="text-[0.84rem] font-extrabold tabular-nums"
                style={{ color: (attemptTuVi?.tuVi || 0) > 0 ? 'var(--ok)' : 'var(--warn)' }}
              >
                {(attemptTuVi?.tuVi || 0) > 0
                  ? `+${attemptTuVi?.tuVi} ${rankInfo.energyName}`
                  : `+0 ${rankInfo.energyName}`}
              </span>
            </div>
            {(attemptTuVi?.tuVi || 0) > 0 ? (
              <div className="text-[0.78rem] mt-1" style={{ color: 'var(--tx-2)' }}>
                {rankInfo.nextTier ? (
                  <>
                    Hiện có <strong>{rankInfo.tuVi.toLocaleString('vi-VN')}</strong> {rankInfo.energyName} · còn{' '}
                    <strong>{rankInfo.tuViToNext.toLocaleString('vi-VN')}</strong> nữa đột phá{' '}
                    <strong>{rankInfo.nextTier.name}</strong>.
                  </>
                ) : (
                  <>Đạo hữu đã đạt đỉnh phong Cửu Chuyển Tôn Giả ({rankInfo.tuVi.toLocaleString('vi-VN')} {rankInfo.energyName}).</>
                )}
              </div>
            ) : (
              <div className="text-[0.78rem] mt-1 font-semibold" style={{ color: 'var(--warn)' }}>
                {attemptTuVi?.reasonText || 'Chưa tụ được Chân Nguyên — cần bế quan >= 2 phút và đạt điểm > 0.'}
              </div>
            )}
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

        {analytics && (
          <div className="mt-4 p-3.5 rounded-xl w-full col-span-full text-left grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[12.5px] no-print" style={{ background: 'var(--bg-2)', border: '1px solid var(--bd)' }}>
            <div>
              <div style={{ color: 'var(--mu)' }}>Mất oan Phần I (3/4 ý)</div>
              <strong style={{ color: analytics.tfNearMissCount > 0 ? 'var(--warn)' : 'var(--ok)' }}>
                {analytics.tfNearMissCount} câu (-{analytics.tfNearMissLostPts}đ)
              </strong>
            </div>
            <div>
              <div style={{ color: 'var(--mu)' }}>Ý Đúng/Sai chính xác</div>
              <strong style={{ color: 'var(--tx)' }}>
                {analytics.tfRightSubs}/{analytics.tfTotalSubs} ý
              </strong>
            </div>
            <div>
              <div style={{ color: 'var(--mu)' }}>Chuỗi đúng dài nhất</div>
              <strong style={{ color: 'var(--brand)' }}>{analytics.maxCorrectStreak} câu liên tiếp</strong>
            </div>
            <div>
              <div style={{ color: 'var(--mu)' }}>Sai / Bỏ trống / Rời tab</div>
              <strong style={{ color: 'var(--tx)' }}>
                {analytics.wrongCount} sai · {analytics.blankCount} trống
                {attempt.tabSwitches ? ` · ${attempt.tabSwitches} rời tab` : ''}
              </strong>
            </div>
            <div className="col-span-2 sm:col-span-4 pt-2 flex flex-wrap items-center justify-between gap-2" style={{ borderTop: '1px solid var(--bd)' }}>
              <span style={{ color: 'var(--mu)' }}>
                Hệ quy đổi thang 10:{' '}
                <strong style={{ color: 'var(--brand)' }}>
                  {formatScore10Vi(convertVsatTo10(graded.totalPts, convPreset))}/10
                </strong>{' '}
                ({VSAT_CONVERSION_PRESETS[convPreset].label})
              </span>
              <select
                className="input w-full sm:!w-auto !py-1.5 !px-2.5 !text-base sm:!text-[12px]"
                aria-label="Chọn hệ quy đổi điểm"
                value={convPreset}
                onChange={(e) => setConvPreset(e.target.value as ConversionPresetId)}
              >
                <option value="ctu2026">Bách phân vị CTU 2026</option>
                <option value="linear">Tuyến tính (điểm / 15)</option>
              </select>
            </div>
          </div>
        )}

        {graded && (
          <div className="mt-4 w-full col-span-full text-left grid grid-cols-1 md:grid-cols-2 gap-3 no-print">
            <div className="p-3.5 rounded-xl flex flex-col items-center justify-center" style={{ background: 'var(--bg-2)', border: '1px solid var(--bd)' }}>
              <div className="text-[12.5px] font-bold mb-1" style={{ color: 'var(--tx)' }}>
                Biểu đồ Radar độ chính xác 4 phần
              </div>
              <RadarPartChart
                p1={formatPercent(graded.p1Pts, graded.p1Max)}
                p2={formatPercent(graded.p2Pts, graded.p2Max)}
                p3={formatPercent(graded.p3Pts, graded.p3Max)}
                p4={formatPercent(graded.p4Pts, graded.p4Max)}
              />
            </div>

            <div className="p-3.5 rounded-xl flex flex-col justify-between gap-2.5" style={{ background: 'var(--bg-2)', border: '1px solid var(--bd)' }}>
              <div>
                <div className="text-[12.5px] font-bold mb-1" style={{ color: 'var(--tx)' }}>
                  So sánh &amp; Tự đánh giá lần thi này
                </div>
                {prevSameExam ? (
                  <div className="text-[12.5px] mb-2" style={{ color: 'var(--tx-2)' }}>
                    So với lần trước ({prevSameExam.score}/{prevSameExam.maxScore}đ):{' '}
                    <strong style={{ color: graded.totalPts >= prevSameExam.score ? 'var(--ok)' : 'var(--bad)' }}>
                      {graded.totalPts >= prevSameExam.score ? '+' : ''}
                      {(graded.totalPts - prevSameExam.score).toFixed(1)} điểm
                    </strong>
                  </div>
                ) : (
                  <div className="text-[12.5px] mb-2" style={{ color: 'var(--mu)' }}>
                    Đây là lần đầu bạn làm đề này. Hãy ghi lại lỗi hay mắc để lần sau cải thiện!
                  </div>
                )}
                <textarea
                  className="input !text-base sm:!text-[12.5px] min-h-[76px]"
                  placeholder="Ghi chú tự rút kinh nghiệm (VD: Sai điều kiện logarit câu 7, cần làm nhanh hơn Phần I)..."
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    onUpdateAttemptNote(attempt.id, noteDraft.trim());
                    onNotify('Đã lưu ghi chú cho lần thi này.');
                  }}
                >
                  Lưu ghi chú
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="result-actions col-span-full">
          <button type="button" className="btn btn-brand result-action-primary min-h-[44px]" onClick={() => setShowPdfModal(true)}>
            <FileDown size={16} aria-hidden="true" /> Khắc Bản In LTL
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              const ok = exportResultCardPng(exam, attempt, graded, settings.brandSub);
              onNotify(ok ? 'Đã lưu Chiến Báo PNG!' : 'Không thể tạo Chiến Báo PNG trên trình duyệt này.');
            }}
          >
            Lưu Chiến Báo
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              exportExamToLatex(exam, true);
              onNotify('Đã xuất file LaTeX (.tex) chuẩn LTL!');
            }}
          >
            Xuất LaTeX (.tex)
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              const link = buildChallengeLink(exam, graded.totalPts, graded.maxScore);
              navigator.clipboard?.writeText(link).catch(() => {});
              onNotify('Đã sao chép Chiến Thư! Gửi cho đạo hữu để tỷ thí cùng bí cảnh.');
            }}
          >
            Hạ Chiến Thư
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onStartExam(exam.id, true)}>
            <RotateCcw size={15} aria-hidden="true" /> Tái Độ Kiếp
          </button>
          {incorrectCount > 0 && (
            <button type="button" className="btn btn-warn-soft" onClick={() => onRetryWrong(attempt)}>
              <RotateCcw size={15} aria-hidden="true" /> Phá Giải {incorrectCount} Tàn Phương
            </button>
          )}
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
            <ArrowLeft size={15} aria-hidden="true" /> Hồi Phúc Địa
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
          <button
            type="button"
            className="pill"
            onClick={() => setHideExplanations((v) => !v)}
          >
            {hideExplanations ? 'Hiện tất cả lời giải' : 'Thu gọn lời giải'}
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
                showSolutionLines={ruledLines}
                hideExplanation={hideExplanations}
              />
            );
          })
        )}
      </div>

      {nextExams.length > 0 && (
        <section className="mt-8 p-4 rounded-2xl no-print" style={{ background: 'var(--bg-2)', border: '1px solid var(--bd)' }}>
          <h2 className="m-0 mb-3 text-[15px] font-extrabold" style={{ color: 'var(--tx)' }}>
            Đề tiếp theo gợi ý cho bạn
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {nextExams.map((nx) => (
              <button
                key={nx.id}
                type="button"
                className="text-left p-3 rounded-xl border cursor-pointer"
                style={{ background: 'var(--card)', borderColor: 'var(--bd)', color: 'var(--tx)' }}
                onClick={() => onStartExam(nx.id)}
              >
                <div className="text-[11px] font-bold mb-1" style={{ color: 'var(--brand)' }}>{nx.tag}</div>
                <div className="text-[13.5px] font-bold line-clamp-1">{nx.title}</div>
                <div className="text-[12px] mt-0.5" style={{ color: 'var(--mu)' }}>{nx.questionCount} câu · {nx.durationMinutes}p</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Print-Only LTL Footer (LTL SKILL §3) */}
      <footer className="print-only print-footer-note" aria-hidden="true">
        <span className="print-ft-left">{settings.brandSub}</span>
        <span className="print-ft-right">
          V-SAT 2027 Toán · Thang {graded.maxScore} điểm
        </span>
      </footer>

      {/* Native PDF Export Options Dialog */}
      <ModalDialog
        open={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        ariaLabelledBy="pdf-modal-title"
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h1 id="pdf-modal-title" className="dialog-title">
              Xuất PDF chuẩn LTL
            </h1>
            <p className="m-0 text-[0.82rem]" style={{ color: 'var(--mu)' }}>
              Bản in A4 có watermark Song Ngư LTL mờ 17%, bảng trong suốt viền <code>#A0E9F8</code>, công thức KaTeX và chữ <code>Noto Serif</code>.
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

          <label
            className="flex items-start gap-2.5 p-3 rounded-xl cursor-pointer text-[0.83rem]"
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--ltl-bd)',
              color: 'var(--tx-2)',
            }}
          >
            <input
              type="checkbox"
              className="switch-input mt-0.5"
              checked={ruledLines}
              onChange={(e) => setRuledLines(e.target.checked)}
            />
            <span>
              <strong style={{ color: 'var(--pri)' }}>Bản PDF cách dòng LTL:</strong> chèn nhãn <em>Lời giải:</em> và 6 dòng kẻ ngang <code>#90DDF2</code> (8,5mm) bên dưới mỗi câu để học sinh tự trình bày.
            </span>
          </label>

          <div className="alert-box info">
            <span>
              Trong cửa sổ in, hãy chọn <strong>Lưu dưới dạng PDF (Save as PDF)</strong> và bật{' '}
              <strong>Đồ họa nền (Background graphics)</strong> để hiện rõ watermark Song Ngư LTL và màu tiêu đề bảng.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2">
          <button type="button" className="btn btn-secondary min-h-[44px]" onClick={() => setShowPdfModal(false)}>
            Đóng
          </button>
          <button type="button" className="btn btn-primary min-h-[44px]" onClick={handleConfirmExportPdf}>
            <Printer size={15} aria-hidden="true" /> In / Lưu PDF
          </button>
        </div>
      </ModalDialog>
    </main>
  );
}
