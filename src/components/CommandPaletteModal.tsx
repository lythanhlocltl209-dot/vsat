import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, History, RotateCcw, Search, Shield, Shuffle, Type, X } from 'lucide-react';
import type { FontScale, VsatExam } from '../types/vsat';
import { ModalDialog } from './ModalDialog';

const FONT_SCALE_LABELS: Record<FontScale, string> = {
  sm: 'Nhỏ',
  md: 'Vừa',
  lg: 'Lớn',
  xl: 'Rất lớn',
};

interface CommandPaletteModalProps {
  open: boolean;
  exams: VsatExam[];
  hasWrongQuestions: boolean;
  fontScale?: FontScale;
  onCycleFontScale?: () => void;
  onClose: () => void;
  onStartExam: (examId: string) => void;
  onStartRandom: () => void;
  onStartWrongReview: () => void;
  onNavigate: (route: string) => void;
}

export function CommandPaletteModal({
  open,
  exams,
  hasWrongQuestions,
  fontScale,
  onCycleFontScale,
  onClose,
  onStartExam,
  onStartRandom,
  onStartWrongReview,
  onNavigate,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const visible = exams.filter((e) => !e.hidden);
    if (!q) return visible.slice(0, 8);
    return visible
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.tag.toLowerCase().includes(q) ||
          e.id.toLowerCase().includes(q) ||
          e.num.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [exams, query]);

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      ariaLabelledBy="cmd-palette-title"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 id="cmd-palette-title" className="dialog-title !m-0 text-[16px]">
          Truy Sát Bí Cảnh &amp; Lối Tắt
        </h2>
        <button type="button" className="icon-btn icon-btn-sm" onClick={handleClose} aria-label="Đóng Truy Sát Bí Cảnh">
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="relative flex items-center mb-3">
        <Search size={15} className="absolute left-3" style={{ color: 'var(--mu)' }} aria-hidden="true" />
        <input
          type="search"
          className="input pl-9"
          placeholder="Truy tìm số bí cảnh, DPAD, EMPIRE..."
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            handleClose();
            onStartRandom();
          }}
        >
          <Shuffle size={13} aria-hidden="true" /> Vô Định Phúc Địa
        </button>
        {hasWrongQuestions && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              handleClose();
              onStartWrongReview();
            }}
          >
            <RotateCcw size={13} aria-hidden="true" /> Tàn Phương Cần Phá
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            handleClose();
            onNavigate('/history');
          }}
        >
          <History size={13} aria-hidden="true" /> Điển Tịch
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            handleClose();
            onNavigate('/admin');
          }}
        >
          <Shield size={13} aria-hidden="true" /> Trưởng Lão
        </button>
        {onCycleFontScale && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCycleFontScale}
          >
            <Type size={13} aria-hidden="true" /> Cỡ chữ: {fontScale ? FONT_SCALE_LABELS[fontScale] : 'Vừa'}
          </button>
        )}
      </div>

      <div className="max-h-[300px] overflow-y-auto space-y-1.5">
        {filtered.length === 0 ? (
          <div className="text-[13px] py-6 text-center" style={{ color: 'var(--mu)' }}>
            Không tìm thấy đề phù hợp với &ldquo;{query}&rdquo;.
          </div>
        ) : (
          filtered.map((ex) => (
            <button
              key={ex.id}
              type="button"
              className="w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 cursor-pointer border transition-colors"
              style={{
                background: 'var(--bg-2)',
                borderColor: 'var(--bd)',
                color: 'var(--tx)',
              }}
              onClick={() => {
                handleClose();
                onStartExam(ex.id);
              }}
            >
              <span className="min-w-0 flex items-center gap-2">
                <BookOpen size={14} className="shrink-0" style={{ color: 'var(--brand)' }} aria-hidden="true" />
                <span className="truncate font-semibold text-[13.5px]">{ex.title}</span>
                <span className="chip chip-neutral !text-[11px] shrink-0">{ex.tag}</span>
              </span>
              <ArrowRight size={14} className="shrink-0" style={{ color: 'var(--mu)' }} aria-hidden="true" />
            </button>
          ))
        )}
      </div>
    </ModalDialog>
  );
}
