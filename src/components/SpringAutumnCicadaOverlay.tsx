import { useCallback, useEffect, useRef, type CSSProperties } from 'react';

interface SpringAutumnCicadaOverlayProps {
  open: boolean;
  durationMs?: number;
  onComplete: () => void;
}

const DEFAULT_DURATION_MS = 2600;
const REDUCED_MOTION_MS = 250;

export function SpringAutumnCicadaOverlay({
  open,
  durationMs = DEFAULT_DURATION_MS,
  onComplete,
}: SpringAutumnCicadaOverlayProps) {
  const finishedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finishOnce = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    if (!open) {
      finishedRef.current = false;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    finishedRef.current = false;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const effectiveMs = prefersReduced ? REDUCED_MOTION_MS : durationMs;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finishOnce();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    timerRef.current = window.setTimeout(() => {
      finishOnce();
    }, effectiveMs);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, durationMs, finishOnce]);

  if (!open) return null;

  const style = { '--dur': `${durationMs / 1000}s` } as CSSProperties;

  return (
    <div
      className="cicada-overlay playing"
      style={style}
      role="dialog"
      aria-modal="true"
      aria-label="Hiệu ứng Xuân Thu Thiền"
      onClick={finishOnce}
    >
      {/* Dòng sông Quang Âm Trường Hà */}
      <div className="river-layer">
        <svg className="river-svg" viewBox="0 0 1200 700" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="sat-waveGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#a0e9f8" stopOpacity="0" />
              <stop offset="35%" stopColor="#d7cbb4" stopOpacity="0.38" />
              <stop offset="65%" stopColor="#f6e7c1" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#a0e9f8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="sat-waveGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="50%" stopColor="#a0e9f8" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g className="river-track-1" fill="none" stroke="url(#sat-waveGrad1)" strokeLinecap="round">
            <path d="M-120 110 Q 180 86, 480 112 T 1080 105 T 1400 118" strokeWidth="1.4" />
            <path d="M-80 190 Q 240 212, 560 185 T 1180 198 T 1440 182" strokeWidth="2" />
            <path d="M-150 285 Q 200 260, 540 292 T 1120 278 T 1460 290" strokeWidth="1.3" />
            <path d="M-90 420 Q 220 446, 590 416 T 1160 434 T 1450 412" strokeWidth="2.1" />
            <path d="M-140 520 Q 190 495, 510 526 T 1100 512 T 1440 530" strokeWidth="1.5" />
            <path d="M-100 610 Q 260 632, 620 604 T 1200 618 T 1460 605" strokeWidth="1.2" />
          </g>
          <g className="river-track-2" fill="none" stroke="url(#sat-waveGrad2)" strokeLinecap="round">
            <path d="M-60 150 Q 260 132, 580 154 T 1220 144" strokeWidth="1" />
            <path d="M-110 350 Q 230 374, 590 344 T 1240 358" strokeWidth="1.8" />
            <path d="M-70 472 Q 250 452, 610 476 T 1260 466" strokeWidth="1.1" />
            <path d="M-130 568 Q 210 586, 570 562 T 1220 574" strokeWidth="1" />
          </g>
        </svg>
      </div>

      {/* Chữ thư pháp dọc 春秋蝉 */}
      <div className="cicada-calligraphy" aria-hidden="true">春秋蝉</div>

      {/* Sóng bùng phát */}
      <div className="cicada-burst-core" aria-hidden="true" />
      <div className="cicada-shockwave-ring ring-1" aria-hidden="true" />
      <div className="cicada-shockwave-ring ring-2" aria-hidden="true" />
      <div className="cicada-screen-flash" aria-hidden="true" />

      {/* Hình tượng Xuân Thu Thiền */}
      <div className="cicada-stage">
        <svg
          className="cicada-svg"
          viewBox="0 0 240 330"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="sat-bodyWood" x1="120" y1="45" x2="120" y2="235" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8c6d3b" stopOpacity="0.72" />
              <stop offset="48%" stopColor="#5d4827" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#3a2e1a" stopOpacity="0.52" />
            </linearGradient>
            <linearGradient id="sat-wingGlass" x1="120" y1="90" x2="120" y2="312" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f7f2e4" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#c9d9e6" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#a0e9f8" stopOpacity="0.06" />
            </linearGradient>
            <radialGradient id="sat-eyeAmber" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffde7" />
              <stop offset="45%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#eab308" />
            </radialGradient>
          </defs>

          {/* Râu & chân mảnh đối xứng */}
          <g stroke="#d8ceb8" strokeWidth="1.15" strokeLinecap="round" opacity="0.88">
            <path d="M107 52 Q 97 38, 86 33" />
            <path d="M133 52 Q 143 38, 154 33" />
            <path d="M92 78 L 76 68 L 68 54" />
            <path d="M148 78 L 164 68 L 172 54" />
            <path d="M84 114 L 62 118 L 54 134" />
            <path d="M156 114 L 178 118 L 186 134" />
            <path d="M83 158 L 62 174 L 58 196" />
            <path d="M157 158 L 178 174 L 182 196" />
          </g>

          {/* Đầu & thân màu vàng nâu có vân vòng tuổi cây */}
          <g>
            <path
              d="M94 58 C 102 45, 138 45, 146 58 L 149 74 C 138 80, 102 80, 91 74 Z"
              fill="url(#sat-bodyWood)"
              stroke="#e6dcc6"
              strokeWidth="1.35"
            />
            <path
              d="M91 74 C 82 96, 82 132, 86 168 C 91 206, 105 232, 120 242 C 135 232, 149 206, 154 168 C 158 132, 158 96, 149 74 Z"
              fill="url(#sat-bodyWood)"
              stroke="#e6dcc6"
              strokeWidth="1.35"
            />
            <g stroke="#d4b472" strokeWidth="0.95" opacity="0.68" fill="none">
              <path d="M97 86 Q 120 96, 143 86" />
              <path d="M93 102 Q 120 114, 147 102" />
              <path d="M91 118 Q 120 130, 149 118" />
              <path d="M91 136 Q 120 148, 149 136" />
              <path d="M92 154 Q 120 165, 148 154" />
              <path d="M95 172 Q 120 183, 145 172" />
              <path d="M99 190 Q 120 200, 141 190" />
              <path d="M105 208 Q 120 216, 135 208" />
              <ellipse cx="120" cy="112" rx="14" ry="8" opacity="0.55" />
              <ellipse cx="120" cy="112" rx="7" ry="4" opacity="0.65" />
            </g>
          </g>

          {/* Hai mắt vàng hổ phách phát sáng nổi bật */}
          <circle className="cicada-eye" cx="95" cy="61" r="7.2" fill="url(#sat-eyeAmber)" stroke="#fff7c2" strokeWidth="0.9" />
          <circle className="cicada-eye" cx="145" cy="61" r="7.2" fill="url(#sat-eyeAmber)" stroke="#fff7c2" strokeWidth="0.9" />

          {/* Cánh trái trong suốt như phiến lá có gân lưới */}
          <g className="wing-left">
            <path
              d="M116 98 C 82 104, 58 148, 60 212 C 62 268, 86 308, 108 312 C 122 308, 128 260, 124 198 C 122 150, 120 118, 116 98 Z"
              fill="url(#sat-wingGlass)"
              stroke="#efe7d4"
              strokeWidth="1.35"
            />
            <path d="M114 104 C 98 156, 94 236, 106 308" stroke="#f5eedc" strokeWidth="1.25" opacity="0.88" />
            <g stroke="#e5decb" strokeWidth="0.82" opacity="0.72">
              <path d="M108 134 C 92 142, 76 156, 66 172" />
              <path d="M104 166 C 86 178, 72 196, 63 216" />
              <path d="M101 198 C 85 212, 74 232, 68 254" />
              <path d="M101 232 C 89 248, 82 268, 80 288" />
              <path d="M104 264 C 96 278, 93 292, 95 305" />
              <path d="M108 146 C 115 162, 119 180, 122 198" />
              <path d="M103 184 C 113 198, 119 218, 122 242" />
              <path d="M102 222 C 111 236, 116 256, 117 282" />
              <path d="M78 154 L 84 184 L 77 218 L 86 254 L 94 284" opacity="0.55" />
              <path d="M90 144 L 95 174 L 90 210 L 96 246" opacity="0.5" />
            </g>
          </g>

          {/* Cánh phải trong suốt chồng nhẹ lên như hai phiến lá */}
          <g className="wing-right">
            <path
              d="M124 98 C 158 104, 182 148, 180 212 C 178 268, 154 308, 132 312 C 118 308, 112 260, 116 198 C 118 150, 120 118, 124 98 Z"
              fill="url(#sat-wingGlass)"
              stroke="#efe7d4"
              strokeWidth="1.35"
            />
            <path d="M126 104 C 142 156, 146 236, 134 308" stroke="#f5eedc" strokeWidth="1.25" opacity="0.88" />
            <g stroke="#e5decb" strokeWidth="0.82" opacity="0.72">
              <path d="M132 134 C 148 142, 164 156, 174 172" />
              <path d="M136 166 C 154 178, 168 196, 177 216" />
              <path d="M139 198 C 155 212, 166 232, 172 254" />
              <path d="M139 232 C 151 248, 158 268, 160 288" />
              <path d="M136 264 C 144 278, 147 292, 145 305" />
              <path d="M132 146 C 125 162, 121 180, 118 198" />
              <path d="M137 184 C 127 198, 121 218, 118 242" />
              <path d="M138 222 C 129 236, 124 256, 123 282" />
              <path d="M162 154 L 156 184 L 163 218 L 154 254 L 146 284" opacity="0.55" />
              <path d="M150 144 L 145 174 L 150 210 L 144 246" opacity="0.5" />
            </g>
          </g>
        </svg>

        <div className="cicada-caption">
          <div className="cicada-caption-main">Xuân Thu Thiền · Nghịch Chuyển Quang Âm</div>
          <div className="cicada-caption-sub">Trùng sinh nhập trận · Khởi lại đề thi</div>
        </div>
      </div>

      <div className="cicada-skip-hint">Chạm bất kỳ đâu hoặc nhấn Esc để bỏ qua</div>
    </div>
  );
}
