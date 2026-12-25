import { Lock, Play, ShieldCheck, Sparkles, X } from 'lucide-react';
import { ModalDialog } from '../ModalDialog';
import {
  GU_REGISTRY,
  isGuUnlocked,
  type GuAnimationId,
} from './guRegistry';

export interface GuPreviewModalProps {
  open: boolean;
  onClose: () => void;
  /** 1..10 corresponding to rankInfo.tier.rank + 1 */
  currentTierNumber: number;
  hasPerfect150: boolean;
  isAdmin: boolean;
  onPreview: (id: GuAnimationId) => void;
}

export function GuPreviewModal({
  open,
  onClose,
  currentTierNumber,
  hasPerfect150,
  isAdmin,
  onPreview,
}: GuPreviewModalProps) {
  const unlockedCount = GU_REGISTRY.filter((meta) =>
    isGuUnlocked(meta, currentTierNumber, hasPerfect150)
  ).length;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      variant="lg"
      ariaLabelledBy="gu-preview-title"
      className="gu-preview-dialog"
    >
      <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b" style={{ borderColor: 'var(--bd)' }}>
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles size={15} style={{ color: 'var(--brand-aa)' }} aria-hidden="true" />
            <span
              className="text-[11px] font-bold uppercase tracking-[0.14em]"
              style={{ color: 'var(--brand-aa)' }}
            >
              Cổ Trùng Các · V-SAT 2027
            </span>
          </div>
          <h2
            id="gu-preview-title"
            className="dialog-title !mb-1 !text-[1.15rem] sm:!text-[1.28rem]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Xem trước 11 Cổ Trùng Tu Vi &amp; Vĩnh Sinh
          </h2>
          <p className="m-0 text-[13px] leading-relaxed" style={{ color: 'var(--tx-2)' }}>
            {isAdmin ? (
              <>
                <strong style={{ color: 'var(--brand-aa)' }}>Chế độ Quản trị viên:</strong> mở khóa xem trước toàn bộ{' '}
                <strong>11/11</strong> Cổ trùng (3,4 giây mỗi hiệu ứng).
              </>
            ) : (
              <>
                Đã mở khóa <strong>{unlockedCount}/11</strong> Cổ trùng. Thăng bậc tu vi hoặc đạt tuyệt đối{' '}
                <strong>150/150</strong> để khai mở thêm dị tượng mới.
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary !min-h-[40px] !min-w-[40px] !p-2 shrink-0"
          onClick={onClose}
          aria-label="Đóng bảng xem trước Cổ trùng"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[64vh] overflow-y-auto pr-1">
        {GU_REGISTRY.map((meta) => {
          const studentUnlocked = isGuUnlocked(meta, currentTierNumber, hasPerfect150);
          const canPlay = isAdmin || studentUnlocked;
          const isPerfectCard = meta.trigger === 'perfect_150';

          return (
            <button
              key={meta.id}
              type="button"
              disabled={!canPlay}
              aria-disabled={!canPlay}
              onClick={() => {
                if (canPlay) onPreview(meta.id);
              }}
              className={`group text-left rounded-xl p-3.5 border transition-all duration-150 flex flex-col justify-between gap-2.5 min-h-[132px] ${
                canPlay
                  ? 'cursor-pointer hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2'
                  : 'cursor-not-allowed opacity-70'
              }`}
              style={{
                background: isPerfectCard && canPlay
                  ? 'linear-gradient(135deg, color-mix(in srgb, var(--surface-2) 86%, #d97706 14%), var(--card))'
                  : canPlay
                  ? 'var(--card)'
                  : 'var(--surface-2)',
                borderColor: isPerfectCard && canPlay
                  ? 'color-mix(in srgb, #f59e0b 55%, var(--bd))'
                  : canPlay
                  ? 'var(--ltl-bd)'
                  : 'var(--bd)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className="text-[11.5px] font-bold tracking-[0.04em]"
                    style={{
                      fontFamily: 'var(--font-serif)',
                      color: canPlay ? 'var(--brand-aa)' : 'var(--mu)',
                    }}
                  >
                    #{meta.order} · {meta.calligraphy}
                  </span>

                  {studentUnlocked ? (
                    <span
                      className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded border"
                      style={{
                        color: 'var(--ok)',
                        borderColor: 'color-mix(in srgb, var(--ok) 40%, transparent)',
                        background: 'color-mix(in srgb, var(--ok) 10%, transparent)',
                      }}
                    >
                      <Play size={10} aria-hidden="true" />
                      Đã mở
                    </span>
                  ) : isAdmin ? (
                    <span
                      className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded border"
                      style={{
                        color: 'var(--brand-aa)',
                        borderColor: 'color-mix(in srgb, var(--pri) 35%, transparent)',
                        background: 'color-mix(in srgb, var(--pri) 10%, transparent)',
                      }}
                    >
                      <ShieldCheck size={11} aria-hidden="true" />
                      Admin
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded border"
                      style={{
                        color: 'var(--mu)',
                        borderColor: 'var(--bd)',
                        background: 'var(--card)',
                      }}
                    >
                      <Lock size={10} aria-hidden="true" />
                      Chưa mở
                    </span>
                  )}
                </div>

                <div
                  className="text-[15px] font-bold leading-snug mb-0.5"
                  style={{ fontFamily: 'var(--font-serif)', color: 'var(--tx)' }}
                >
                  {meta.name}
                </div>
                <div className="text-[11.5px] font-semibold mb-1.5" style={{ color: 'var(--mu)' }}>
                  {meta.rankLabel}
                </div>
              </div>

              <div className="pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--bd)' }}>
                <span className="text-[11.5px] leading-snug line-clamp-2" style={{ color: 'var(--tx-2)' }}>
                  {canPlay ? meta.quote : meta.unlockHint}
                </span>
                {canPlay && (
                  <span
                    className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-lg border transition-transform group-hover:scale-105"
                    style={{
                      borderColor: 'var(--ltl-bd)',
                      background: 'var(--surface-2)',
                      color: 'var(--brand-aa)',
                    }}
                    aria-hidden="true"
                  >
                    <Play size={12} fill="currentColor" />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-4 border-t"
        style={{ borderColor: 'var(--bd)' }}
      >
        <span className="text-[12px]" style={{ color: 'var(--mu)' }}>
          Khi đang chiếu hiệu ứng, chạm màn hình hoặc nhấn <code>Esc</code> để bỏ qua.
        </span>
        <button type="button" className="btn btn-primary !min-h-[40px]" onClick={onClose}>
          Đóng
        </button>
      </div>
    </ModalDialog>
  );
}
