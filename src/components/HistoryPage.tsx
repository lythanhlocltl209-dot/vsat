import { useMemo, useState, type CSSProperties } from 'react';
import { csvCell } from '../utils/adminAuth';
import { exportSyncCode, importSyncCode } from '../utils/storage';
import {
  ArrowRight,
  Award,
  BarChart3,
  Clock,
  FileCheck2,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatDurationLabel,
  formatPercent,
  formatTime,
  getMasteryTier,
} from '../utils/grader';
import type { AttemptRecord } from '../types/vsat';
import type { AttemptTuViBreakdown, RankInfo } from '../utils/rank';
import { ModalDialog } from './ModalDialog';
import { ScoreTrendChart } from './ScoreCharts';

interface HistoryPageProps {
  attempts: AttemptRecord[];
  rankInfo: RankInfo;
  attemptTuViMap: Map<string, AttemptTuViBreakdown>;
  hasPerfect150: boolean;
  isAdmin: boolean;
  onNavigate: (route: string) => void;
  onClearHistory: () => void;
  onDeleteAttempt: (attemptId: string) => void;
  onOpenGuPreview: () => void;
}

export function HistoryPage({
  attempts,
  rankInfo,
  attemptTuViMap,
  hasPerfect150,
  isAdmin,
  onNavigate,
  onClearHistory,
  onDeleteAttempt,
  onOpenGuPreview,
}: HistoryPageProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncInput, setSyncInput] = useState('');
  const [syncMsg, setSyncMsg] = useState('');
  const [selectedHeatDay, setSelectedHeatDay] = useState<{ key: string; count: number } | null>(null);

  const heatmapDays = useMemo(() => {
    const counts = new Map<string, number>();
    attempts.forEach((a) => {
      if (!a.submittedTs) return;
      const d = new Date(a.submittedTs);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    const cells: { key: string; count: number }[] = [];
    for (let i = 59; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      cells.push({ key, count: counts.get(key) || 0 });
    }
    return cells;
  }, [attempts]);

  const handleExportCsv = () => {
    const headers = ['Thoi gian', 'De thi', 'Diem', 'Toi da', 'Quy doi 10', 'So cau dung tron', 'Tong cau', 'Thoi gian lam (giay)'];
    const rows = attempts.map((a) => [
      a.submittedAt,
      a.examTitle,
      a.score,
      a.maxScore,
      a.converted10 ?? '',
      a.fullCorrectQs,
      a.totalQ,
      a.elapsedSec,
    ]);
    const csv = '﻿' + [headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vsat-lich-su-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySyncCode = () => {
    const code = exportSyncCode({ version: 2, exportedAt: new Date().toISOString(), attempts });
    navigator.clipboard?.writeText(code).catch(() => {});
    setSyncMsg('Đã sao chép mã đồng bộ lịch sử! Dán mã này sang thiết bị khác để nhập.');
  };

  const handleApplySyncCode = () => {
    const parsed = importSyncCode(syncInput);
    if (!parsed || !Array.isArray(parsed.attempts)) {
      setSyncMsg('Mã đồng bộ không hợp lệ.');
      return;
    }
    try {
      localStorage.setItem('ltl_vsat_attempts_v1', JSON.stringify(parsed.attempts));
      window.location.reload();
    } catch {
      setSyncMsg('Không thể lưu dữ liệu đồng bộ.');
    }
  };
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'oldest'>('newest');

  const totalTimeSec = useMemo(
    () => attempts.reduce((s, a) => s + (a.elapsedSec || 0), 0),
    [attempts]
  );
  const avgScore = useMemo(
    () =>
      attempts.length
        ? (attempts.reduce((s, a) => s + a.score, 0) / attempts.length).toFixed(1)
        : '—',
    [attempts]
  );
  const bestAttempt = useMemo(() => {
    if (!attempts.length) return null;
    return attempts.reduce((best, cur) =>
      formatPercent(cur.score, cur.maxScore) > formatPercent(best.score, best.maxScore) ? cur : best
    );
  }, [attempts]);

  const trendPoints = useMemo(
    () =>
      [...attempts]
        .slice(0, 14)
        .reverse()
        .map((a, i) => ({
          label: `L${i + 1}`,
          score: a.score,
          maxScore: a.maxScore,
          pct: formatPercent(a.score, a.maxScore),
        })),
    [attempts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = attempts.filter(
      (a) =>
        !q ||
        a.examTitle.toLowerCase().includes(q) ||
        a.submittedAt.toLowerCase().includes(q)
    );
    if (sortBy === 'highest') {
      return [...list].sort(
        (a, b) => formatPercent(b.score, b.maxScore) - formatPercent(a.score, a.maxScore)
      );
    }
    if (sortBy === 'oldest') {
      return [...list].reverse();
    }
    return list;
  }, [attempts, query, sortBy]);

  return (
    <main id="main-content" className="container">
      <div className="room-topbar">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="room-title !m-0">Điển Tịch Tu Luyện</h1>
            {hasPerfect150 && (
              <span
                className="chip"
                style={{
                  background: 'linear-gradient(135deg, rgba(244, 214, 134, 0.28), rgba(0, 61, 142, 0.14))',
                  border: '1px solid rgba(217, 155, 42, 0.65)',
                  color: 'var(--pri)',
                }}
                title="Đã đạt điểm tuyệt đối 150/150 V-SAT"
              >
                ★ Vĩnh Sinh · 150/150
              </span>
            )}
          </div>
          <div className="text-[12.5px] mt-1" style={{ color: 'var(--mu)' }}>
            {rankInfo.tier.icon} <strong>{rankInfo.fullLabel}</strong> · {rankInfo.tuVi.toLocaleString('vi-VN')} {rankInfo.energyName} ({rankInfo.tier.essenceName})
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-secondary btn-sm min-h-[38px] sm:min-h-0"
            onClick={onOpenGuPreview}
            title="Xem trước hiệu ứng 11 Cổ trùng"
          >
            <Sparkles size={13} aria-hidden="true" /> Xem trước Cổ trùng
          </button>
          {attempts.length > 0 && (
            <button type="button" className="btn btn-secondary btn-sm min-h-[38px] sm:min-h-0" onClick={handleExportCsv}>
              Xuất CSV
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-sm min-h-[38px] sm:min-h-0" onClick={() => setShowSyncModal(true)}>
            Truyền Âm Đồng Bộ
          </button>
          {attempts.length > 0 && (
            <button
              type="button"
              className="btn btn-danger-soft btn-sm min-h-[38px] sm:min-h-0"
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 size={14} aria-hidden="true" /> Xóa tất cả
            </button>
          )}
        </div>
      </div>

      {attempts.length === 0 ? (
        <div className="empty-state">
          <p className="mb-3.5 font-semibold" style={{ color: 'var(--tx-2)' }}>
            Chưa có điển tịch luyện cổ nào. Hãy nhập một bí cảnh để bắt đầu ngưng tụ Chân Nguyên!
          </p>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('/exams')}>
            Hồi Phúc Địa <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          {/* Summary KPI Strip */}
          <section className="kpi-grid" aria-label="Thống kê lịch sử làm bài">
            <div className="kpi-card">
              <div className="kpi-icon blue">
                <FileCheck2 size={20} aria-hidden="true" />
              </div>
              <div>
                <div className="kpi-val">{attempts.length}</div>
                <div className="kpi-lbl">Lượt đã nộp</div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon cyan">
                <BarChart3 size={20} aria-hidden="true" />
              </div>
              <div>
                <div className="kpi-val">{avgScore}</div>
                <div className="kpi-lbl">Điểm trung bình</div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon ok">
                <Award size={20} aria-hidden="true" />
              </div>
              <div>
                <div className="kpi-val">
                  {bestAttempt ? `${bestAttempt.score}/${bestAttempt.maxScore}` : '—'}
                </div>
                <div className="kpi-lbl">Thành tích cao nhất</div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon warn">
                <Clock size={20} aria-hidden="true" />
              </div>
              <div>
                <div className="kpi-val">{formatDurationLabel(totalTimeSec)}</div>
                <div className="kpi-lbl">Tổng thời gian luyện</div>
              </div>
            </div>
          </section>

          {/* Nhật Ký Bế Quan (60-day heatmap) */}
          <section
            className="chart-card gu-frame"
            style={{ '--tier-color': rankInfo.tier.color } as CSSProperties}
            aria-label="Nhật Ký Bế Quan 60 ngày"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
              <h2 className="chart-title !m-0">Nhật Ký Bế Quan</h2>
              <span className="text-[0.76rem] font-semibold" style={{ color: 'var(--mu)' }}>
                60 ngày gần nhất · {rankInfo.tier.essenceName}
              </span>
            </div>
            <div className="heatmap-grid" role="group" aria-label="Biểu đồ nhiệt tần suất luyện đề 60 ngày gần nhất">
              {heatmapDays.map((cell) => {
                const lvl = cell.count === 0 ? '' : cell.count === 1 ? 'lvl-1' : cell.count === 2 ? 'lvl-2' : cell.count === 3 ? 'lvl-3' : 'lvl-4';
                const isSelected = selectedHeatDay?.key === cell.key;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    className={`heatmap-cell border-0 p-0 cursor-pointer ${lvl} ${isSelected ? 'is-selected' : ''}`}
                    title={`${cell.key}: ${cell.count} lượt độ kiếp`}
                    aria-label={`${cell.key}: ${cell.count} lượt độ kiếp`}
                    onClick={() => setSelectedHeatDay(cell)}
                  />
                );
              })}
            </div>
            <div className="text-[0.74rem] mt-2 font-medium" style={{ color: 'var(--mu)' }}>
              {selectedHeatDay
                ? `Ngày ${selectedHeatDay.key}: ${selectedHeatDay.count} lượt độ kiếp.`
                : 'Chạm vào một ô để xem số lượt luyện theo ngày.'}
            </div>
          </section>

          {/* Score Trend Line Chart */}
          {trendPoints.length >= 2 && (
            <section className="chart-card" aria-label="Biểu đồ xu hướng điểm số">
              <h2 className="chart-title">Xu hướng điểm số gần đây</h2>
              <p className="chart-sub">
                Theo dõi phần trăm điểm đạt được qua {trendPoints.length} lượt nộp bài mới nhất.
              </p>
              <ScoreTrendChart points={trendPoints} />
            </section>
          )}

          {/* Filter & Sort */}
          <div className="toolbar-panel">
            <div className="search-wrap">
              <Search size={16} className="search-icon" aria-hidden="true" />
              <input
                type="search"
                className="search-input"
                placeholder="Tìm theo tên đề hoặc ngày nộp..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Tìm trong lịch sử làm bài"
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setQuery('')}
                  aria-label="Xóa từ khóa"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <label htmlFor="history-sort" className="text-[12.5px] font-bold shrink-0" style={{ color: 'var(--mu)' }}>
                Sắp xếp:
              </label>
              <select
                id="history-sort"
                className="select flex-1 sm:flex-none sm:!w-auto sm:min-w-[160px] !text-base sm:!text-sm"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'newest' | 'highest' | 'oldest')}
              >
                <option value="newest">Mới nhất trước</option>
                <option value="highest">Điểm cao nhất</option>
                <option value="oldest">Cũ nhất trước</option>
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">
              <p className="m-0 font-semibold" style={{ color: 'var(--tx-2)' }}>
                Không tìm thấy lượt làm bài nào khớp với từ khóa.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop / Tablet Accessible Table */}
              <div
                tabIndex={0}
                role="region"
                aria-label="Bảng lịch sử làm bài"
                className="table-wrapper table-card-desktop"
              >
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Đề thi</th>
                      <th>Kết quả</th>
                      <th>Tu Vi</th>
                      <th>Số câu tối đa</th>
                      <th>Thời gian</th>
                      <th>Ngày nộp</th>
                      <th style={{ textAlign: 'right' }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((att) => {
                      const pct = formatPercent(att.score, att.maxScore);
                      const tier = getMasteryTier(att.score, att.maxScore);
                      const tv = attemptTuViMap.get(att.id);
                      return (
                        <tr key={att.id}>
                          <td className="font-bold" style={{ color: 'var(--tx)' }}>
                            {att.examTitle}
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <span className={`chip ${tier.chipClass}`}>
                                {att.score}/{att.maxScore}đ ({pct}%)
                              </span>
                            </div>
                          </td>
                          <td className="tabular-nums font-bold" style={{ color: (tv?.tuVi || 0) > 0 ? 'var(--ok)' : 'var(--mu)' }}>
                            {(tv?.tuVi || 0) > 0 ? `+${tv?.tuVi}` : '0'}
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
                                Xem &amp; PDF
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  className="icon-btn icon-btn-sm danger"
                                  onClick={() => onDeleteAttempt(att.id)}
                                  title="Xóa lượt này (Admin)"
                                  aria-label={`Xóa lượt làm ${att.examTitle}`}
                                >
                                  <Trash2 size={14} aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="history-mobile-list" aria-label="Danh sách lịch sử làm bài">
                {filtered.map((att) => {
                  const pct = formatPercent(att.score, att.maxScore);
                  const tier = getMasteryTier(att.score, att.maxScore);
                  const tv = attemptTuViMap.get(att.id);
                  return (
                    <article key={att.id} className="history-mobile-card">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="m-0 text-[15px] font-extrabold leading-snug" style={{ color: 'var(--tx)' }}>
                          {att.examTitle}
                        </h2>
                        <span className={`chip ${tier.chipClass} shrink-0`}>
                          {att.score}/{att.maxScore}đ
                        </span>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${pct}%`, background: tier.color }}
                        />
                      </div>

                      <div
                        className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]"
                        style={{ color: 'var(--mu)' }}
                      >
                        <span className="tabular-nums font-bold" style={{ color: (tv?.tuVi || 0) > 0 ? 'var(--ok)' : 'var(--mu)' }}>
                          {(tv?.tuVi || 0) > 0 ? `+${tv?.tuVi} Tu Vi` : '0 Tu Vi'}
                        </span>
                        <span>
                          Tối đa: <strong style={{ color: 'var(--tx-2)' }}>{att.fullCorrectQs}/{att.totalQ}</strong> câu
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock size={13} aria-hidden="true" /> {formatTime(att.elapsedSec)}
                        </span>
                        <span>{att.submittedAt}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="btn btn-secondary flex-1 min-h-[42px]"
                          onClick={() => onNavigate(`/result/${att.id}`)}
                        >
                          Xem chi tiết &amp; PDF
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => onDeleteAttempt(att.id)}
                            aria-label={`Xóa lượt làm ${att.examTitle}`}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {/* Confirm Clear History Native Dialog */}
      <ModalDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        ariaLabelledBy="clear-history-title"
      >
        <h1 id="clear-history-title" className="dialog-title">
          Xóa toàn bộ lịch sử làm bài?
        </h1>
        <p className="m-0 mb-5 text-[14.5px]" style={{ color: 'var(--tx-2)' }}>
          Tất cả <strong>{attempts.length}</strong> lượt nộp bài đã lưu trên trình duyệt này sẽ bị xóa vĩnh viễn.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="btn btn-secondary"
            autoFocus
            onClick={() => setConfirmClear(false)}
          >
            Hủy
          </button>
          <button
            type="button"
            className="btn btn-danger-soft"
            onClick={() => {
              setConfirmClear(false);
              onClearHistory();
            }}
          >
            Xóa lịch sử
          </button>
        </div>
      </ModalDialog>

      {/* Truyền Âm Đồng Bộ Modal */}
      <ModalDialog
        open={showSyncModal}
        onClose={() => {
          setShowSyncModal(false);
          setSyncMsg('');
        }}
        ariaLabelledBy="sync-modal-title"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <h1 id="sync-modal-title" className="dialog-title !m-0">
            Truyền Âm Đồng Bộ
          </h1>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={() => {
              setShowSyncModal(false);
              setSyncMsg('');
            }}
            aria-label="Đóng"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <p className="m-0 mb-3 text-[13.5px]" style={{ color: 'var(--tx-2)' }}>
          Sao chép mã điển tịch để mang tiến độ tu luyện sang thiết bị khác, hoặc dán mã nhận được vào ô dưới.
        </p>
        <div className="flex flex-wrap gap-2 mb-3">
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCopySyncCode}>
            Sao chép mã truyền âm
          </button>
        </div>
        <textarea
          className="textarea min-h-[96px] mb-2"
          placeholder="Dán mã Truyền Âm Đồng Bộ vào đây..."
          value={syncInput}
          onChange={(e) => setSyncInput(e.target.value)}
        />
        {syncMsg && (
          <div className="text-[12.5px] font-semibold mb-3" style={{ color: 'var(--brand-aa)' }}>
            {syncMsg}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setShowSyncModal(false);
              setSyncMsg('');
            }}
          >
            Đóng
          </button>
          <button type="button" className="btn btn-primary" onClick={handleApplySyncCode}>
            Nhập Điển Tịch
          </button>
        </div>
      </ModalDialog>
    </main>
  );
}
