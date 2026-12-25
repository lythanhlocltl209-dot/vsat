import { useMemo, type CSSProperties } from 'react';

interface DeterministicMote {
  isGold: boolean;
  style: CSSProperties;
}

export function VinhSinhGuScene() {
  const motes = useMemo<DeterministicMote[]>(() => {
    return Array.from({ length: 36 }, (_, i) => {
      const isGold = i % 3 === 0;
      const size = isGold ? 2.5 + (i % 4) : 2 + (i % 3);
      const startX = (i * 29) % 100;
      const startY = (i * 41) % 100;
      const driftX = (i % 2 === 0 ? -1 : 1) * (18 + (i % 5) * 14);
      const driftY = -28 - (i % 6) * 16;
      return {
        isGold,
        style: {
          width: `${size}px`,
          height: `${size}px`,
          left: `${startX}%`,
          top: `${startY}%`,
          '--op': (0.38 + (i % 5) * 0.12).toFixed(2),
          '--dx1': `${driftX * 0.35}px`,
          '--dy1': `${driftY * 0.35}px`,
          '--dx2': `${driftX * 0.8}px`,
          '--dy2': `${driftY * 0.8}px`,
          '--dx3': `${driftX * 1.4}px`,
          '--dy3': `${driftY * 1.4}px`,
          '--dx4': `${driftX * 1.9}px`,
          '--dy4': `${driftY * 1.9}px`,
        } as CSSProperties,
      };
    });
  }, []);

  return (
    <div className="gu-vs-stage">
      {/* Ink-wash sweeping clouds */}
      <svg className="gu-vs-ink-clouds gu-vs-ink-c1" viewBox="0 0 1200 700" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="gu-vs-inkCloudG1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#dfe6f0" stopOpacity="0" />
            <stop offset="32%" stopColor="#cfd6e2" stopOpacity="0.16" />
            <stop offset="68%" stopColor="#9ca6b8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#dfe6f0" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-80 280 Q 220 210, 520 270 T 1120 245 T 1340 280 L 1340 420 Q 980 390, 620 425 T -80 400 Z"
          fill="url(#gu-vs-inkCloudG1)"
        />
        <path
          d="M-60 470 Q 280 420, 620 475 T 1280 440 L 1280 620 L -60 620 Z"
          fill="url(#gu-vs-inkCloudG1)"
          opacity="0.65"
        />
      </svg>

      <svg className="gu-vs-ink-clouds gu-vs-ink-c2" viewBox="0 0 1200 700" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="gu-vs-inkCloudG2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="50%" stopColor="#f1ead8" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-40 160 Q 320 120, 640 175 T 1280 140 L 1280 250 Q 860 210, 480 260 T -40 225 Z"
          fill="url(#gu-vs-inkCloudG2)"
        />
      </svg>

      {/* Floating Snow & Golden Dust Motes */}
      <div className="gu-vs-motes-layer" aria-hidden="true">
        {motes.map((m, i) => (
          <div
            key={i}
            className={m.isGold ? 'gu-vs-mote gu-vs-mote-gold' : 'gu-vs-mote'}
            style={m.style}
          />
        ))}
      </div>

      {/* Vertical Calligraphy 永生蛊 */}
      <div className="gu-vs-calligraphy" aria-hidden="true">
        永生蛊
      </div>

      {/* Horizon Supernova & Anamorphic Flare */}
      <div className="gu-vs-horizon-sun" aria-hidden="true" />
      <div className="gu-vs-horizon-beam" aria-hidden="true" />
      <div className="gu-vs-ink-ring gu-vs-r1" aria-hidden="true" />
      <div className="gu-vs-ink-ring gu-vs-r2" aria-hidden="true" />

      {/* Hero Scene: Lone Seeker Silhouette + Unformed Golden Spirit Light */}
      <div className="gu-vs-hero-wrap">
        <svg className="gu-vs-scene-svg" viewBox="0 0 400 280" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="gu-vs-inkBody" x1="200" y1="140" x2="200" y2="280" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0a0d14" />
              <stop offset="65%" stopColor="#111622" />
              <stop offset="100%" stopColor="#05070a" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="gu-vs-rimWhite" x1="200" y1="130" x2="200" y2="255" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="50%" stopColor="#f5dfb0" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="gu-vs-spiritCore" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="32%" stopColor="#fff4c8" />
              <stop offset="66%" stopColor="#e8be63" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#a0e9f8" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="gu-vs-wispGold" x1="200" y1="118" x2="100" y2="75" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fff6d1" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#f0c869" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#a0e9f8" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g className="gu-vs-spirit-orb">
            <circle cx="200" cy="118" r="36" fill="url(#gu-vs-spiritCore)" />
            <path
              d="M200 94 L206 112 L224 118 L206 124 L200 142 L194 124 L176 118 L194 112 Z"
              fill="#ffffff"
              opacity="0.96"
            />
            <circle cx="200" cy="118" r="4.5" fill="#fffdf0" />

            <g className="gu-vs-wisp-l">
              <path d="M196 118 C164 88, 128 74, 102 82 C126 102, 152 118, 194 122 Z" fill="url(#gu-vs-wispGold)" />
              <path
                d="M194 120 C166 118, 134 128, 118 144 C146 144, 174 134, 196 124 Z"
                fill="url(#gu-vs-wispGold)"
                opacity="0.72"
              />
            </g>
            <g className="gu-vs-wisp-r">
              <path d="M204 118 C236 88, 272 74, 298 82 C274 102, 248 118, 206 122 Z" fill="url(#gu-vs-wispGold)" />
              <path
                d="M206 120 C234 118, 266 128, 282 144 C254 144, 226 134, 204 124 Z"
                fill="url(#gu-vs-wispGold)"
                opacity="0.72"
              />
            </g>
          </g>

          <g>
            <g className="gu-vs-cloak-sway">
              <path
                d="M188 168 C156 176, 116 198, 76 208 C110 218, 146 212, 174 198 L164 274 L236 274 L224 198 C236 206, 250 210, 262 208 C242 192, 224 176, 212 168 Z"
                fill="url(#gu-vs-inkBody)"
              />
              <path d="M190 154 C156 160, 126 184, 88 190" stroke="#0c1018" strokeWidth="5.5" strokeLinecap="round" />
              <path d="M192 162 C158 172, 128 202, 96 212" stroke="#161d2b" strokeWidth="3.2" strokeLinecap="round" />
              <path
                d="M188 156 C158 164, 130 186, 94 192"
                stroke="url(#gu-vs-rimWhite)"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.75"
              />
            </g>

            <circle cx="200" cy="152" r="15.5" fill="#090c12" stroke="url(#gu-vs-rimWhite)" strokeWidth="1.6" />
            <path
              d="M168 184 C178 168, 222 168, 232 184 L240 272 L160 272 Z"
              fill="url(#gu-vs-inkBody)"
              stroke="url(#gu-vs-rimWhite)"
              strokeWidth="1.4"
            />
            <path d="M186 172 L200 186 L214 172" stroke="rgba(255,244,210,0.65)" strokeWidth="1.3" strokeLinecap="round" />
          </g>
        </svg>

        <div className="gu-vs-caption">
          <div className="gu-vs-cap-badge">150 / 150 · VĨNH SINH</div>
          <div className="gu-vs-cap-title">Vĩnh Sinh Cổ · Vô Hình Chi Đạo</div>
          <div className="gu-vs-cap-quote">“Cho dù thiên địa diệt, ta vẫn còn. Cho dù thời gian trôi, ta vẫn còn.”</div>
        </div>
      </div>

      <div className="gu-vs-white-flash" aria-hidden="true" />
    </div>
  );
}
