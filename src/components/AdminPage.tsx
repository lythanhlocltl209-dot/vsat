import { useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  FileJson,
  FileSpreadsheet,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AdminTab,
  AppSettings,
  AttemptRecord,
  BackupPayload,
  ExamOverride,
  ThemeMode,
  VsatExam,
} from '../types/vsat';
import { csvCell } from '../utils/adminAuth';
import { formatPercent, formatTime, getMasteryTier } from '../utils/grader';
import { DEFAULT_SETTINGS } from '../utils/storage';
import { ModalDialog } from './ModalDialog';
import { DistributionBarChart } from './ScoreCharts';

interface AdminPageProps {
  exams: VsatExam[];
  customExams: VsatExam[];
  examOverrides: Record<string, ExamOverride>;
  attempts: AttemptRecord[];
  settings: AppSettings;
  isDefaultPin: boolean;
  onLogout: () => void;
  onNavigate: (route: string) => void;
  onImportFiles: (files: File[]) => void;
  onCreateExam: () => void;
  onEditExam: (exam: VsatExam) => void;
  onInspectExam: (exam: VsatExam) => void;
  onToggleHideExam: (examId: string) => void;
  onResetExamOverride: (examId: string) => void;
  onDeleteCustom: (examId: string) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onClearHistory: () => void;
  onSaveSettings: (next: AppSettings) => void;
  onChangeTheme: (mode: ThemeMode) => void;
  onChangePin: (oldPin: string, newPin: string) => Promise<{ ok: boolean; message: string }>;
  onRestoreBackup: (payload: BackupPayload) => void;
  onResetAllOverrides: () => void;
  onNotify: (msg: string) => void;
}

function downloadBlob(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function AdminPage({
  exams,
  customExams,
  examOverrides,
  attempts,
  settings,
  isDefaultPin,
  onLogout,
  onNavigate,
  onImportFiles,
  onCreateExam,
  onEditExam,
  onInspectExam,
  onToggleHideExam,
  onResetExamOverride,
  onDeleteCustom,
  onDeleteAttempt,
  onClearHistory,
  onSaveSettings,
  onChangeTheme,
  onChangePin,
  onRestoreBackup,
  onResetAllOverrides,
  onNotify,
}: AdminPageProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [dragOver, setDragOver] = useState(false);
  const [examQuery, setExamQuery] = useState('');
  const [attemptQuery, setAttemptQuery] = useState('');
  const [confirmClearAttempts, setConfirmClearAttempts] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  // Settings local draft
  const [draft, setDraft] = useState<AppSettings>(settings);

  // Change PIN form
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const visibleCount = exams.filter((e) => !e.hidden).length;
  const hiddenCount = exams.length - visibleCount;
  const totalQuestions = exams.reduce((s, e) => s + e.questionCount, 0);
  const avgPct = attempts.length
    ? Math.round(
        attempts.reduce((s, a) => s + formatPercent(a.score, a.maxScore), 0) / attempts.length
      )
    : 0;

  // Score distribution buckets
  const distBuckets = useMemo(() => {
    const b = [
      { label: 'Xuất sắc (85% – 100%)', count: 0, color: 'var(--ok-solid)' },
      { label: 'Khá giỏi (70% – 84%)', count: 0, color: 'var(--brand)' },
      { label: 'Đạt yêu cầu (50% – 69%)', count: 0, color: 'var(--warn-solid)' },
      { label: 'Cần củng cố (< 50%)', count: 0, color: 'var(--bad-solid)' },
    ];
    for (const a of attempts) {
      const pct = formatPercent(a.score, a.maxScore);
      if (pct >= 85) b[0].count++;
      else if (pct >= 70) b[1].count++;
      else if (pct >= 50) b[2].count++;
      else b[3].count++;
    }
    return b;
  }, [attempts]);

  // Per-exam analytics
  const perExamStats = useMemo(() => {
    return exams.map((exam) => {
      const list = attempts.filter((a) => a.examId === exam.id);
      const avg = list.length
        ? (list.reduce((s, a) => s + a.score, 0) / list.length).toFixed(1)
        : '—';
      const best = list.length ? Math.max(...list.map((a) => a.score)) : '—';
      return { exam, count: list.length, avg, best };
    });
  }, [exams, attempts]);

  const filteredExams = exams.filter((e) => {
    const q = examQuery.trim().toLowerCase();
    return (
      !q ||
      e.title.toLowerCase().includes(q) ||
      e.tag.toLowerCase().includes(q) ||
      e.num.toLowerCase().includes(q)
    );
  });

  const filteredAttempts = attempts.filter((a) => {
    const q = attemptQuery.trim().toLowerCase();
    return !q || a.examTitle.toLowerCase().includes(q) || a.submittedAt.toLowerCase().includes(q);
  });

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      f.name.toLowerCase().endsWith('.json')
    );
    if (files.length) onImportFiles(files);
  };

  const handleExportExamJson = (exam: VsatExam) => {
    const payload = {
      title: exam.title,
      subtitle: exam.subtitle,
      tag: exam.tag,
      durationMinutes: exam.durationMinutes,
      questions: exam.questions,
    };
    const slug = exam.isCustom ? exam.id : `vsat-de-${exam.num}`;
    downloadBlob(`${slug}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    onNotify(`Đã xuất file ${slug}.json`);
  };

  const handleExportAttemptsCsv = () => {
    const header = ['Mã lượt', 'Đề thi', 'Điểm', 'Thang điểm', 'Tỷ lệ (%)', 'Số câu tối đa', 'Tổng câu', 'Thời gian', 'Ngày nộp'];
    const rows = attempts.map((a) => [
      a.id,
      a.examTitle,
      a.score,
      a.maxScore,
      formatPercent(a.score, a.maxScore),
      a.fullCorrectQs,
      a.totalQ,
      formatTime(a.elapsedSec),
      a.submittedAt,
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
    downloadBlob(`vsat-lich-su-${Date.now()}.csv`, csv, 'text/csv;charset=utf-8');
    onNotify('Đã xuất báo cáo CSV (hỗ trợ tiếng Việt trong Excel).');
  };

  const handleExportAttemptsJson = () => {
    downloadBlob(
      `vsat-lich-su-${Date.now()}.json`,
      JSON.stringify(attempts, null, 2),
      'application/json;charset=utf-8'
    );
    onNotify('Đã xuất lịch sử làm bài dạng JSON.');
  };

  const handleExportFullBackup = () => {
    const backup: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      customExams,
      examOverrides,
      attempts,
      settings,
    };
    downloadBlob(
      `vsat-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(backup, null, 2),
      'application/json;charset=utf-8'
    );
    onNotify('Đã tải xuống bản sao lưu toàn bộ dữ liệu.');
  };

  const handleImportBackupFile = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<BackupPayload>;
      if (!parsed || typeof parsed !== 'object' || (!parsed.customExams && !parsed.attempts && !parsed.settings)) {
        onNotify('File sao lưu không đúng định dạng.');
        return;
      }
      const next: BackupPayload = {
        version: Number(parsed.version) || 1,
        exportedAt: String(parsed.exportedAt || new Date().toISOString()),
        customExams: Array.isArray(parsed.customExams) ? parsed.customExams : [],
        examOverrides:
          parsed.examOverrides && typeof parsed.examOverrides === 'object' ? parsed.examOverrides : {},
        attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
        settings:
          parsed.settings && typeof parsed.settings === 'object'
            ? { ...DEFAULT_SETTINGS, ...parsed.settings }
            : settings,
      };
      onRestoreBackup(next);
      setDraft(next.settings);
    } catch {
      onNotify('Không thể đọc file sao lưu JSON.');
    }
  };

  const handleSubmitSettings = (e: FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...draft,
      defaultDurationMinutes: Math.max(5, Math.min(300, Number(draft.defaultDurationMinutes) || 90)),
    });
  };

  const handleSubmitPin = async (e: FormEvent) => {
    e.preventDefault();
    setPinMsg(null);
    if (newPin.trim().length < 4) {
      setPinMsg({ ok: false, text: 'Mã PIN mới cần ít nhất 4 ký tự.' });
      return;
    }
    if (newPin !== confirmPin) {
      setPinMsg({ ok: false, text: 'Xác nhận mã PIN mới không khớp.' });
      return;
    }
    const res = await onChangePin(oldPin, newPin);
    setPinMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setOldPin('');
      setNewPin('');
      setConfirmPin('');
    }
  };

  return (
    <main className="container">
      {/* Top Header */}
      <div className="room-topbar">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="chip chip-warn">
              <ShieldCheck size={12} aria-hidden="true" /> Quản trị viên đã mở khóa
            </span>
            {isDefaultPin && <span className="chip chip-bad">Đang dùng PIN mặc định</span>}
          </div>
          <h1 className="room-title">Bảng điều khiển Quản trị V-SAT</h1>
          <div className="text-[12.5px] mt-0.5" style={{ color: 'var(--mu)' }}>
            Quản lý kho đề, xem đáp án, theo dõi kết quả, cấu hình hệ thống &amp; sao lưu dữ liệu.
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('/exams')}>
            Xem kho đề học sinh
          </button>
          <button type="button" className="btn btn-danger-soft btn-sm" onClick={onLogout}>
            <LogOut size={14} aria-hidden="true" /> Khóa Admin
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="admin-tabs no-scrollbar" role="tablist" aria-label="Các mục quản trị">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'overview'}
          className="admin-tab"
          onClick={() => setTab('overview')}
        >
          <BarChart3 size={15} aria-hidden="true" /> Tổng quan
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'exams'}
          className="admin-tab"
          onClick={() => setTab('exams')}
        >
          <BookOpen size={15} aria-hidden="true" /> Quản lý đề ({exams.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'attempts'}
          className="admin-tab"
          onClick={() => setTab('attempts')}
        >
          <FileSpreadsheet size={15} aria-hidden="true" /> Lịch sử bài làm ({attempts.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'settings'}
          className="admin-tab"
          onClick={() => {
            setDraft(settings);
            setTab('settings');
          }}
        >
          <Settings size={15} aria-hidden="true" /> Cài đặt &amp; Sao lưu
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <section className="kpi-grid" aria-label="Chỉ số tổng quan hệ thống">
            <div className="kpi-card">
              <div className="kpi-icon blue">
                <BookOpen size={20} aria-hidden="true" />
              </div>
              <div>
                <div className="kpi-val">{visibleCount}</div>
                <div className="kpi-lbl">
                  Đề hiển thị {hiddenCount > 0 ? `(${hiddenCount} ẩn)` : ''}
                </div>
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-icon cyan">
                <Database size={20} aria-hidden="true" />
              </div>
              <div>
                <div className="kpi-val">{totalQuestions}</div>
                <div className="kpi-lbl">Tổng số câu hỏi</div>
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-icon warn">
                <FileSpreadsheet size={20} aria-hidden="true" />
              </div>
              <div>
                <div className="kpi-val">{attempts.length}</div>
                <div className="kpi-lbl">Tổng lượt nộp bài</div>
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-icon ok">
                <BarChart3 size={20} aria-hidden="true" />
              </div>
              <div>
                <div className="kpi-val">{attempts.length ? `${avgPct}%` : '—'}</div>
                <div className="kpi-lbl">Tỷ lệ điểm TB</div>
              </div>
            </div>
          </section>

          <div className="admin-grid-2">
            <section className="settings-card">
              <h2>Phân bố kết quả</h2>
              <p className="settings-card-desc">
                Phân loại {attempts.length} lượt làm bài theo mức độ đạt điểm.
              </p>
              <DistributionBarChart buckets={distBuckets} />
            </section>

            <section className="settings-card">
              <h2>Thao tác nhanh</h2>
              <p className="settings-card-desc">
                Các công cụ thường dùng của quản trị viên.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  className="btn btn-primary min-h-[44px]"
                  onClick={() => {
                    setTab('exams');
                    onCreateExam();
                  }}
                >
                  <Plus size={15} aria-hidden="true" /> Tạo đề JSON mới
                </button>
                <button
                  type="button"
                  className="btn btn-secondary min-h-[44px]"
                  onClick={() => importInputRef.current?.click()}
                >
                  <Upload size={15} aria-hidden="true" /> Nhập file JSON
                </button>
                <button
                  type="button"
                  className="btn btn-secondary min-h-[44px]"
                  disabled={attempts.length === 0}
                  onClick={handleExportAttemptsCsv}
                >
                  <FileSpreadsheet size={15} aria-hidden="true" /> Xuất Excel (CSV)
                </button>
                <button
                  type="button"
                  className="btn btn-secondary min-h-[44px]"
                  onClick={handleExportFullBackup}
                >
                  <Download size={15} aria-hidden="true" /> Sao lưu toàn bộ
                </button>
              </div>
            </section>
          </div>

          <section className="settings-card !p-0 overflow-hidden">
            <div className="p-5 pb-3">
              <h2 className="!mb-0.5">Hiệu suất theo từng đề thi</h2>
              <p className="settings-card-desc !mb-0">
                Tổng hợp số lượt làm, điểm trung bình và điểm cao nhất của mỗi đề.
              </p>
            </div>
            <div className="table-wrapper !border-0 !rounded-none !shadow-none" tabIndex={0} role="region" aria-label="Bảng hiệu suất theo đề">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Đề thi</th>
                    <th>Trạng thái</th>
                    <th>Số lượt</th>
                    <th>Điểm TB</th>
                    <th>Cao nhất</th>
                    <th style={{ textAlign: 'right' }}>Xem nhanh</th>
                  </tr>
                </thead>
                <tbody>
                  {perExamStats.map(({ exam, count, avg, best }) => (
                    <tr key={exam.id}>
                      <td className="font-bold" style={{ color: 'var(--tx)' }}>
                        {exam.title}
                      </td>
                      <td>
                        {exam.hidden ? (
                          <span className="chip chip-warn">Đang ẩn</span>
                        ) : (
                          <span className="chip chip-ok">Hiển thị</span>
                        )}
                      </td>
                      <td className="tabular-nums">{count}</td>
                      <td className="tabular-nums font-semibold">{avg}</td>
                      <td className="tabular-nums font-bold" style={{ color: 'var(--pri)' }}>
                        {best}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onInspectExam(exam)}
                        >
                          <KeyRound size={13} aria-hidden="true" /> Đáp án
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: EXAMS MANAGER */}
      {tab === 'exams' && (
        <div>
          <div
            className={`dropzone ${dragOver ? 'is-dragover' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => importInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                importInputRef.current?.click();
              }
            }}
          >
            <Upload size={26} className="mx-auto mb-2" style={{ color: 'var(--brand)' }} aria-hidden="true" />
            <div className="font-bold text-[15px]" style={{ color: 'var(--tx)' }}>
              Kéo thả file đề JSON vào đây hoặc nhấn để chọn file
            </div>
            <div className="text-[12.5px] mt-1" style={{ color: 'var(--mu)' }}>
              Hỗ trợ nhập nhiều file cùng lúc · Kiểm tra tự động 4 dạng câu hỏi (tf, mcq, match, short)
            </div>
          </div>

          <div className="toolbar-panel">
            <div className="search-wrap">
              <Search size={16} className="search-icon" aria-hidden="true" />
              <input
                type="search"
                className="search-input"
                placeholder="Tìm đề thi cần quản lý..."
                value={examQuery}
                onChange={(e) => setExamQuery(e.target.value)}
                aria-label="Tìm đề trong bảng quản trị"
              />
              {examQuery && (
                <button type="button" className="search-clear" onClick={() => setExamQuery('')} aria-label="Xóa từ khóa">
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary btn-sm min-h-[42px]" onClick={onCreateExam}>
                <Plus size={15} aria-hidden="true" /> Tạo đề JSON mới
              </button>
            </div>
          </div>

          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Bảng quản lý đề thi">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Đề thi</th>
                  <th>Nguồn</th>
                  <th>Cấu trúc</th>
                  <th>Hiển thị</th>
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredExams.map((exam) => (
                  <tr key={exam.id}>
                    <td>
                      <div className="font-bold" style={{ color: 'var(--tx)' }}>
                        {exam.title}
                      </div>
                      <div className="text-[12px]" style={{ color: 'var(--mu)' }}>
                        {exam.subtitle}
                      </div>
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        <span className={`chip ${exam.isCustom ? 'chip-cyan' : 'chip-blue'}`}>
                          {exam.isCustom ? 'JSON' : `Đề ${exam.num}`}
                        </span>
                        {exam.hasOverride && !exam.isCustom && (
                          <span className="chip chip-teal">Đã sửa</span>
                        )}
                      </div>
                    </td>
                    <td className="tabular-nums text-[13px]">
                      {exam.questionCount} câu · {exam.durationMinutes}p · {exam.maxScore}đ
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn-sm ${exam.hidden ? 'btn-warn-soft' : 'btn-secondary'}`}
                        onClick={() => onToggleHideExam(exam.id)}
                      >
                        {exam.hidden ? (
                          <>
                            <Eye size={13} aria-hidden="true" /> Đang ẩn
                          </>
                        ) : (
                          <>
                            <EyeOff size={13} aria-hidden="true" /> Hiển thị
                          </>
                        )}
                      </button>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          className="icon-btn icon-btn-sm"
                          onClick={() => onInspectExam(exam)}
                          title="Xem đáp án & lời giải"
                          aria-label={`Xem đáp án ${exam.title}`}
                        >
                          <KeyRound size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-sm"
                          onClick={() => onEditExam(exam)}
                          title="Chỉnh sửa JSON / thông tin đề"
                          aria-label={`Chỉnh sửa ${exam.title}`}
                        >
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-sm"
                          onClick={() => handleExportExamJson(exam)}
                          title="Xuất file JSON"
                          aria-label={`Xuất JSON ${exam.title}`}
                        >
                          <FileJson size={14} aria-hidden="true" />
                        </button>
                        {exam.hasOverride && !exam.isCustom && (
                          <button
                            type="button"
                            className="icon-btn icon-btn-sm"
                            onClick={() => onResetExamOverride(exam.id)}
                            title="Khôi phục đề gốc"
                            aria-label={`Khôi phục ${exam.title}`}
                          >
                            <RotateCcw size={14} aria-hidden="true" />
                          </button>
                        )}
                        {exam.isCustom && (
                          <button
                            type="button"
                            className="icon-btn icon-btn-sm danger"
                            onClick={() => onDeleteCustom(exam.id)}
                            title="Xóa đề JSON"
                            aria-label={`Xóa ${exam.title}`}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ATTEMPTS MANAGER */}
      {tab === 'attempts' && (
        <div>
          <div className="toolbar-panel">
            <div className="search-wrap">
              <Search size={16} className="search-icon" aria-hidden="true" />
              <input
                type="search"
                className="search-input"
                placeholder="Tìm lượt làm theo tên đề hoặc ngày nộp..."
                value={attemptQuery}
                onChange={(e) => setAttemptQuery(e.target.value)}
                aria-label="Tìm lượt làm bài"
              />
              {attemptQuery && (
                <button type="button" className="search-clear" onClick={() => setAttemptQuery('')} aria-label="Xóa từ khóa">
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-secondary btn-sm min-h-[42px]"
                disabled={attempts.length === 0}
                onClick={handleExportAttemptsCsv}
              >
                <FileSpreadsheet size={14} aria-hidden="true" /> Xuất CSV
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm min-h-[42px]"
                disabled={attempts.length === 0}
                onClick={handleExportAttemptsJson}
              >
                <FileJson size={14} aria-hidden="true" /> Xuất JSON
              </button>
              <button
                type="button"
                className="btn btn-danger-soft btn-sm min-h-[42px]"
                disabled={attempts.length === 0}
                onClick={() => setConfirmClearAttempts(true)}
              >
                <Trash2 size={14} aria-hidden="true" /> Xóa tất cả
              </button>
            </div>
          </div>

          {filteredAttempts.length === 0 ? (
            <div className="empty-state">
              <p className="m-0 font-semibold" style={{ color: 'var(--tx-2)' }}>
                Chưa có lượt làm bài nào phù hợp.
              </p>
            </div>
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Bảng quản lý lượt làm bài">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Đề thi</th>
                    <th>Điểm số</th>
                    <th>Hoàn hảo</th>
                    <th>Thời gian</th>
                    <th>Ngày nộp</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAttempts.map((att) => {
                    const pct = formatPercent(att.score, att.maxScore);
                    const tier = getMasteryTier(att.score, att.maxScore);
                    return (
                      <tr key={att.id}>
                        <td className="font-bold" style={{ color: 'var(--tx)' }}>
                          {att.examTitle}
                        </td>
                        <td>
                          <span className={`chip ${tier.chipClass}`}>
                            {att.score}/{att.maxScore}đ ({pct}%)
                          </span>
                        </td>
                        <td className="tabular-nums">
                          {att.fullCorrectQs}/{att.totalQ} câu
                        </td>
                        <td className="tabular-nums">{formatTime(att.elapsedSec)}</td>
                        <td className="text-[13px]" style={{ color: 'var(--mu)' }}>
                          {att.submittedAt}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => onNavigate(`/result/${att.id}`)}
                            >
                              Xem
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn-sm danger"
                              onClick={() => onDeleteAttempt(att.id)}
                              title="Xóa lượt làm này"
                              aria-label={`Xóa lượt làm ${att.examTitle}`}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SETTINGS & BACKUP */}
      {tab === 'settings' && (
        <div className="space-y-5">
          <div className="admin-grid-2">
            {/* System & Branding Settings */}
            <form className="settings-card space-y-3.5" onSubmit={handleSubmitSettings}>
              <div>
                <h2>Thương hiệu &amp; Đường dẫn PDF</h2>
                <p className="settings-card-desc !mb-0">
                  Tùy chỉnh thông tin hiển thị trên trang chủ và liên kết tài liệu Google Drive.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="st-brand-title" className="field-label">Tên thương hiệu</label>
                  <input
                    id="st-brand-title"
                    className="input"
                    value={draft.brandTitle}
                    onChange={(e) => setDraft((d) => ({ ...d, brandTitle: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="st-brand-sub" className="field-label">Phụ đề / Tác giả</label>
                  <input
                    id="st-brand-sub"
                    className="input"
                    value={draft.brandSub}
                    onChange={(e) => setDraft((d) => ({ ...d, brandSub: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="st-hero-title" className="field-label">Tiêu đề chính (Hero)</label>
                <input
                  id="st-hero-title"
                  className="input"
                  value={draft.heroTitle}
                  onChange={(e) => setDraft((d) => ({ ...d, heroTitle: e.target.value }))}
                />
              </div>

              <div>
                <label htmlFor="st-hero-desc" className="field-label">Mô tả trang chủ</label>
                <textarea
                  id="st-hero-desc"
                  className="input !min-h-[82px] !py-2.5 resize-y"
                  value={draft.heroDesc}
                  onChange={(e) => setDraft((d) => ({ ...d, heroDesc: e.target.value }))}
                />
              </div>

              <div>
                <label htmlFor="st-drive-folder" className="field-label">Link thư mục Google Drive PDF gốc</label>
                <input
                  id="st-drive-folder"
                  className="input"
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={draft.driveFolderUrl}
                  onChange={(e) => setDraft((d) => ({ ...d, driveFolderUrl: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="st-de-id" className="field-label">Drive File ID (PDF Đề)</label>
                  <input
                    id="st-de-id"
                    className="input font-mono text-[13px]"
                    value={draft.driveDeId}
                    onChange={(e) => setDraft((d) => ({ ...d, driveDeId: e.target.value }))}
                  />
                </div>
                <div>
                  <label htmlFor="st-lg-id" className="field-label">Drive File ID (Lời giải)</label>
                  <input
                    id="st-lg-id"
                    className="input font-mono text-[13px]"
                    value={draft.driveLoiGiaiId}
                    onChange={(e) => setDraft((d) => ({ ...d, driveLoiGiaiId: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label htmlFor="st-dur" className="field-label">Thời gian mặc định (phút)</label>
                  <input
                    id="st-dur"
                    type="number"
                    min={5}
                    max={300}
                    className="input"
                    value={draft.defaultDurationMinutes}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, defaultDurationMinutes: Number(e.target.value) }))
                    }
                  />
                </div>
              </div>

              <div className="pt-1">
                <div className="toggle-row">
                  <div>
                    <div className="text-[13.5px] font-bold" style={{ color: 'var(--tx)' }}>
                      Cho phép học sinh tự nhập file JSON
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--mu)' }}>
                      Khi tắt, chỉ Quản trị viên mới thêm/xóa đề JSON được.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    className="switch-input"
                    checked={draft.allowStudentJsonImport}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, allowStudentJsonImport: e.target.checked }))
                    }
                    aria-label="Cho phép học sinh tự nhập file JSON"
                  />
                </div>
                <div className="toggle-row">
                  <div>
                    <div className="text-[13.5px] font-bold" style={{ color: 'var(--tx)' }}>
                      Hiển thị nút PDF gốc &amp; lời giải cho học sinh
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--mu)' }}>
                      Kiểm soát quyền truy cập link Google Drive từ trang học sinh.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    className="switch-input"
                    checked={draft.allowStudentPdfLinks}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, allowStudentPdfLinks: e.target.checked }))
                    }
                    aria-label="Hiển thị link PDF cho học sinh"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button type="submit" className="btn btn-primary">
                  <Save size={15} aria-hidden="true" /> Lưu cấu hình
                </button>
              </div>
            </form>

            {/* Right column: Theme, PIN Change, Backup */}
            <div className="space-y-5">
              {/* Theme Mode */}
              <section className="settings-card">
                <h2>Chế độ giao diện</h2>
                <p className="settings-card-desc">
                  Chọn giao diện sáng, tối hoặc tự động theo thiết bị.
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { k: 'system', l: 'Hệ thống', icon: Monitor },
                      { k: 'light', l: 'Sáng', icon: Sun },
                      { k: 'dark', l: 'Tối', icon: Moon },
                    ] as { k: ThemeMode; l: string; icon: typeof Sun }[]
                  ).map(({ k, l, icon: Icon }) => (
                    <button
                      key={k}
                      type="button"
                      className={`btn ${settings.theme === k ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => onChangeTheme(k)}
                      aria-pressed={settings.theme === k}
                    >
                      <Icon size={15} aria-hidden="true" /> {l}
                    </button>
                  ))}
                </div>
              </section>

              {/* Change Admin PIN */}
              <form className="settings-card space-y-3" onSubmit={handleSubmitPin}>
                <div>
                  <h2>Đổi mã PIN Quản trị viên</h2>
                  <p className="settings-card-desc !mb-0">
                    Mã PIN được băm SHA-256 trước khi lưu cục bộ trong <code>localStorage</code>.
                  </p>
                </div>

                <div>
                  <label htmlFor="pin-old" className="field-label">Mã PIN hiện tại</label>
                  <input
                    id="pin-old"
                    type="password"
                    className="input"
                    value={oldPin}
                    onChange={(e) => setOldPin(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pin-new" className="field-label">Mã PIN mới (tối thiểu 4 ký tự)</label>
                    <input
                      id="pin-new"
                      type="password"
                      className="input"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="pin-confirm" className="field-label">Nhập lại mã PIN mới</label>
                    <input
                      id="pin-confirm"
                      type="password"
                      className="input"
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value)}
                    />
                  </div>
                </div>

                {pinMsg && (
                  <div className={`alert-box ${pinMsg.ok ? 'info' : 'error'}`} role="alert">
                    {pinMsg.ok ? (
                      <CheckCircle2 size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--ok)' }} aria-hidden="true" />
                    ) : (
                      <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span>{pinMsg.text}</span>
                  </div>
                )}

                <div className="flex justify-end">
                  <button type="submit" className="btn btn-primary btn-sm min-h-[40px]">
                    <KeyRound size={14} aria-hidden="true" /> Cập nhật mã PIN
                  </button>
                </div>
              </form>

              {/* Backup & Restore */}
              <section className="settings-card space-y-3">
                <div>
                  <h2>Sao lưu &amp; Khôi phục dữ liệu</h2>
                  <p className="settings-card-desc !mb-0">
                    Lưu toàn bộ đề JSON, chỉnh sửa đề, lịch sử làm bài và cấu hình thành 1 file duy nhất.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button type="button" className="btn btn-primary" onClick={handleExportFullBackup}>
                    <Download size={15} aria-hidden="true" /> Tải bản sao lưu
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => backupInputRef.current?.click()}
                  >
                    <Upload size={15} aria-hidden="true" /> Khôi phục từ file
                  </button>
                </div>
                <div className="pt-2" style={{ borderTop: '1px solid var(--bd)' }}>
                  <button
                    type="button"
                    className="btn btn-danger-soft w-full"
                    onClick={() => setConfirmResetAll(true)}
                  >
                    <RotateCcw size={15} aria-hidden="true" /> Đặt lại cấu hình &amp; ghi đè đề về mặc định
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* Hidden File Inputs */}
      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length) onImportFiles(files);
          e.target.value = '';
        }}
      />
      <input
        ref={backupInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImportBackupFile(f);
          e.target.value = '';
        }}
      />

      {/* Confirm clear all attempts */}
      <ModalDialog
        open={confirmClearAttempts}
        onClose={() => setConfirmClearAttempts(false)}
        ariaLabelledBy="adm-clear-att-title"
      >
        <h1 id="adm-clear-att-title" className="dialog-title">
          Xóa toàn bộ lịch sử làm bài?
        </h1>
        <p className="m-0 mb-5 text-[14px]" style={{ color: 'var(--tx-2)' }}>
          Hành động này sẽ xóa vĩnh viễn <strong>{attempts.length}</strong> lượt nộp bài trên trình duyệt này. Bạn nên xuất CSV hoặc sao lưu trước khi xóa.
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" autoFocus onClick={() => setConfirmClearAttempts(false)}>
            Hủy
          </button>
          <button
            type="button"
            className="btn btn-danger-soft"
            onClick={() => {
              setConfirmClearAttempts(false);
              onClearHistory();
            }}
          >
            Xóa toàn bộ
          </button>
        </div>
      </ModalDialog>

      {/* Confirm reset settings & overrides */}
      <ModalDialog
        open={confirmResetAll}
        onClose={() => setConfirmResetAll(false)}
        ariaLabelledBy="adm-reset-title"
      >
        <h1 id="adm-reset-title" className="dialog-title">
          Đặt lại cấu hình về mặc định?
        </h1>
        <p className="m-0 mb-5 text-[14px]" style={{ color: 'var(--tx-2)' }}>
          Tất cả chỉnh sửa/ẩn đề sẵn và tùy chỉnh thương hiệu sẽ trở về mặc định. Lịch sử làm bài và đề JSON tự nhập vẫn được giữ nguyên.
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" autoFocus onClick={() => setConfirmResetAll(false)}>
            Hủy
          </button>
          <button
            type="button"
            className="btn btn-danger-soft"
            onClick={() => {
              setConfirmResetAll(false);
              onResetAllOverrides();
              setDraft({ ...DEFAULT_SETTINGS, theme: settings.theme });
            }}
          >
            Xác nhận đặt lại
          </button>
        </div>
      </ModalDialog>
    </main>
  );
}
