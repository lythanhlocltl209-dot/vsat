import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  getGuById,
  GU_DEFAULT_DURATION_MS,
  GU_REDUCED_DURATION_MS,
  type GuAnimationId,
} from './guRegistry';
import { HyVongGuScene } from './HyVongGuScene';
import { NguyetQuangGuScene } from './NguyetQuangGuScene';
import { BachNgocGuScene } from './BachNgocGuScene';
import { CuXiKimNgoScene } from './CuXiKimNgoScene';
import { ToanLucDiPhoGuScene } from './ToanLucDiPhoGuScene';
import { LangHonGuScene } from './LangHonGuScene';
import { ChuVanOaScene } from './ChuVanOaScene';
import { VinhSinhGuScene } from './VinhSinhGuScene';
import './guAnimations.css';

const DinhTienDuScene = lazy(() => import('./DinhTienDuScene'));
const MongDiepTienCoScene = lazy(() => import('./MongDiepTienCoScene'));
const ChiTonTienThaiScene = lazy(() => import('./ChiTonTienThaiScene'));

export interface GuAnimationOverlayProps {
  /** Ordered queue of Gu worm animations to play sequentially; queue[0] is active. */
  queue: GuAnimationId[];
  /** Called when the current animation finishes or the user skips (click/Esc). */
  onAdvance: () => void;
  /** Default animation duration in ms (unified 3400ms across all 11 worms). */
  durationMs?: number;
}

const ROOT_CLASS_MAP: Record<GuAnimationId, string> = {
  hy_vong: 'gu-hy-root',
  nguyet_quang: 'gu-sh-root',
  bach_ngoc: 'gu-sh-root',
  cu_xi: 'gu-sh-root',
  toan_luc: 'gu-tl-root',
  lang_hon: 'gu-sh-root',
  dinh_tien_du: 'gu-dt-root',
  mong_diep: 'gu-md-root',
  chu_van_oa: 'gu-cv-root',
  chi_ton: 'gu-ct-root',
  vinh_sinh: 'gu-vs-root',
};

const ROOT_BG_MAP: Partial<Record<GuAnimationId, string>> = {
  nguyet_quang: 'radial-gradient(circle at 50% 45%, #0b1e3d 0%, #050d1e 54%, #01040a 100%)',
  bach_ngoc: 'radial-gradient(circle at 50% 46%, #102428 0%, #071317 52%, #020709 100%)',
  cu_xi: 'radial-gradient(circle at 50% 46%, #241706 0%, #110a03 52%, #050301 100%)',
  lang_hon: 'radial-gradient(circle at 50% 46%, #071a2e 0%, #030c18 52%, #010409 100%)',
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function GuAnimationOverlay({
  queue,
  onAdvance,
  durationMs = GU_DEFAULT_DURATION_MS,
}: GuAnimationOverlayProps) {
  const activeId = queue[0] ?? null;
  const onAdvanceRef = useRef(onAdvance);
  onAdvanceRef.current = onAdvance;

  const [batchTotal, setBatchTotal] = useState(0);
  const [playNonce, setPlayNonce] = useState(0);

  // Track total count in the current sequential batch so we can show "1 / 2" when chaining
  useEffect(() => {
    if (queue.length === 0) {
      setBatchTotal(0);
    } else {
      setBatchTotal((prev) => (prev === 0 || queue.length > prev ? queue.length : prev));
      setPlayNonce((n) => n + 1);
    }
  }, [queue]);

  const reduced = useMemo(() => (activeId ? prefersReducedMotion() : false), [activeId]);
  const effectiveDurationMs = reduced
    ? GU_REDUCED_DURATION_MS
    : Math.max(400, durationMs);

  // Lock body scroll cleanly while overlay is active
  useEffect(() => {
    if (!activeId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeId]);

  // Auto-advance timer & Escape key skip
  useEffect(() => {
    if (!activeId) return;
    let settled = false;
    const triggerAdvance = () => {
      if (settled) return;
      settled = true;
      onAdvanceRef.current();
    };

    const timer = window.setTimeout(triggerAdvance, effectiveDurationMs + 40);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        window.clearTimeout(timer);
        triggerAdvance();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [activeId, effectiveDurationMs, playNonce]);

  if (!activeId) return null;

  const meta = getGuById(activeId);
  const rootClass = ROOT_CLASS_MAP[activeId];
  const customBg = ROOT_BG_MAP[activeId];
  const currentStep = batchTotal > 1 ? Math.max(1, batchTotal - queue.length + 1) : 1;

  const overlayStyle: CSSProperties = {
    '--gu-dur': `${(effectiveDurationMs / 1000).toFixed(2)}s`,
    ...(customBg ? { background: customBg } : {}),
  } as CSSProperties;

  const renderScene = () => {
    switch (activeId) {
      case 'hy_vong':
        return <HyVongGuScene />;
      case 'nguyet_quang':
        return <NguyetQuangGuScene />;
      case 'bach_ngoc':
        return <BachNgocGuScene />;
      case 'cu_xi':
        return <CuXiKimNgoScene />;
      case 'toan_luc':
        return <ToanLucDiPhoGuScene />;
      case 'lang_hon':
        return <LangHonGuScene />;
      case 'dinh_tien_du':
        return (
          <Suspense fallback={null}>
            <DinhTienDuScene durationMs={effectiveDurationMs} reducedMotion={reduced} />
          </Suspense>
        );
      case 'mong_diep':
        return (
          <Suspense fallback={null}>
            <MongDiepTienCoScene durationMs={effectiveDurationMs} reducedMotion={reduced} />
          </Suspense>
        );
      case 'chu_van_oa':
        return <ChuVanOaScene />;
      case 'chi_ton':
        return (
          <Suspense fallback={null}>
            <ChiTonTienThaiScene durationMs={effectiveDurationMs} reducedMotion={reduced} />
          </Suspense>
        );
      case 'vinh_sinh':
        return <VinhSinhGuScene />;
    }
  };

  return (
    <div
      key={`${activeId}-${playNonce}`}
      className={`gu-anim-overlay ${rootClass} no-print`}
      style={overlayStyle}
      role="dialog"
      aria-modal="true"
      aria-label={`Hiệu ứng ${meta.name}`}
      onClick={onAdvance}
    >
      {batchTotal > 1 && (
        <div className="gu-anim-queue-pill" aria-hidden="true">
          Dị tượng {currentStep}/{batchTotal} · {meta.name}
        </div>
      )}

      {renderScene()}

      <div className="gu-anim-skip-hint">
        {queue.length > 1
          ? 'Chạm bất kỳ đâu hoặc nhấn Esc để chuyển dị tượng tiếp theo'
          : 'Chạm bất kỳ đâu hoặc nhấn Esc để bỏ qua'}
      </div>
    </div>
  );
}
