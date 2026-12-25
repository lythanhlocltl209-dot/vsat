import type { CSSProperties } from 'react';

const STREAMS = [
  { ang: '-150deg', sc: '#fde047' },
  { ang: '-120deg', sc: '#86efac' },
  { ang: '-90deg', sc: '#ffffff' },
  { ang: '-60deg', sc: '#f87171' },
  { ang: '-30deg', sc: '#e879f9' },
];

const GOLD_MOTES = [
  { top: '46%', left: '45%', dx: '-135px', dy: '-165px' },
  { top: '46%', left: '55%', dx: '138px', dy: '-162px' },
  { top: '44%', left: '48%', dx: '-72px', dy: '-190px' },
  { top: '44%', left: '52%', dx: '76px', dy: '-188px' },
  { top: '50%', left: '44%', dx: '-168px', dy: '-90px' },
  { top: '50%', left: '56%', dx: '170px', dy: '-88px' },
  { top: '42%', left: '50%', dx: '-16px', dy: '-205px' },
  { top: '42%', left: '50%', dx: '24px', dy: '-202px' },
];

export function ChuVanOaScene() {
  return (
    <>
      <div className="gu-cv-flash" aria-hidden="true" />
      <div className="gu-cv-pillar" aria-hidden="true" />
      <div className="gu-cv-calligraphy" aria-hidden="true">
        煮运锅
      </div>

      <div className="gu-cv-stream-wrap" aria-hidden="true">
        {STREAMS.map((st, i) => (
          <div
            key={i}
            className="gu-cv-stream"
            style={{ '--ang': st.ang, '--sc': st.sc } as CSSProperties}
          />
        ))}
      </div>

      {GOLD_MOTES.map((m, i) => (
        <span
          key={i}
          className="gu-cv-mote"
          style={{ top: m.top, left: m.left, '--dx': m.dx, '--dy': m.dy } as CSSProperties}
          aria-hidden="true"
        />
      ))}

      <div className="gu-cv-stage">
        <div className="gu-cv-arena" aria-hidden="true">
          <div className="gu-cv-aura" />
          <div className="gu-cv-shock gu-cv-s1" />
          <div className="gu-cv-shock gu-cv-s2" />
          <div className="gu-cv-shock gu-cv-s3" />

          <svg className="gu-cv-rune-outer" viewBox="0 0 300 300" fill="none">
            <circle cx="150" cy="150" r="142" stroke="rgba(254,240,138,0.52)" strokeWidth="1.2" strokeDasharray="10 6" />
            <circle cx="150" cy="150" r="132" stroke="rgba(234,179,8,0.58)" strokeWidth="1.5" />
            <polygon
              points="150,18 243,57 282,150 243,243 150,282 57,243 18,150 57,57"
              stroke="rgba(254,240,138,0.48)"
              strokeWidth="1.1"
              fill="none"
            />
            <polygon
              points="150,28 236,64 272,150 236,236 150,272 64,236 28,150 64,64"
              stroke="rgba(234,179,8,0.36)"
              strokeWidth="0.9"
              fill="none"
              transform="rotate(22.5 150 150)"
            />
          </svg>

          <svg className="gu-cv-rune-inner" viewBox="0 0 220 220" fill="none">
            <circle cx="110" cy="110" r="98" stroke="rgba(254,240,138,0.65)" strokeWidth="1.4" />
            <polygon points="110,16 191,158 29,158" stroke="rgba(250,204,21,0.62)" strokeWidth="1.2" fill="none" />
            <polygon points="110,204 29,62 191,62" stroke="rgba(253,224,71,0.52)" strokeWidth="1.2" fill="none" />
          </svg>

          <svg className="gu-cv-dragon-plume" viewBox="0 0 320 320" fill="none">
            <defs>
              <linearGradient id="gu-cv-plumeLuck" x1="160" y1="20" x2="160" y2="290" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.92" />
                <stop offset="42%" stopColor="#facc15" stopOpacity="0.56" />
                <stop offset="100%" stopColor="#854d0e" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M160 212 C 90 192, 44 134, 34 62 C 66 96, 102 114, 146 132 C 118 98, 108 58, 122 24 C 140 58, 152 88, 160 112 Z"
              fill="url(#gu-cv-plumeLuck)"
              opacity="0.55"
            />
            <path
              d="M160 212 C 230 192, 276 134, 286 62 C 254 96, 218 114, 174 132 C 202 98, 212 58, 198 24 C 180 58, 168 88, 160 112 Z"
              fill="url(#gu-cv-plumeLuck)"
              opacity="0.55"
            />
          </svg>

          <div className="gu-cv-cauldron-wrap">
            <svg viewBox="0 0 240 260" width="224" height="242" fill="none">
              <defs>
                <linearGradient id="gu-cv-metal" x1="58" y1="74" x2="188" y2="226" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#f5d07a" />
                  <stop offset="28%" stopColor="#b47b22" />
                  <stop offset="68%" stopColor="#5c380b" />
                  <stop offset="100%" stopColor="#281503" />
                </linearGradient>
                <linearGradient id="gu-cv-bright" x1="120" y1="54" x2="120" y2="124" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fef9c3" />
                  <stop offset="45%" stopColor="#eab308" />
                  <stop offset="100%" stopColor="#713f12" />
                </linearGradient>
                <linearGradient id="gu-cv-legDark" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#854d0e" />
                  <stop offset="100%" stopColor="#241203" />
                </linearGradient>
                <linearGradient id="gu-cv-flame" x1="120" y1="16" x2="120" y2="86" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="48%" stopColor="#fef08a" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.95" />
                </linearGradient>
              </defs>

              <path className="gu-cv-seams" d="M84 82 L 106 46 L 120 14 L 134 46 L 156 82 Z" fill="url(#gu-cv-flame)" opacity="0.72" />

              <g fill="url(#gu-cv-legDark)" stroke="#ca8a04" strokeWidth="1.1" strokeLinejoin="round">
                <path d="M74 188 L 54 218 L 62 232 L 72 222 L 84 194 Z" />
                <path d="M104 198 L 96 228 L 104 240 L 112 230 L 114 200 Z" />
                <path d="M136 198 L 144 228 L 136 240 L 128 230 L 126 200 Z" />
                <path d="M166 188 L 186 218 L 178 232 L 168 222 L 156 194 Z" />
              </g>

              <g fill="url(#gu-cv-legDark)" stroke="#eab308" strokeWidth="1.15" strokeLinejoin="round">
                <path d="M84 74 L 76 52 L 92 60 L 100 48 L 104 72 Z" />
                <path d="M156 74 L 164 52 L 148 60 L 140 48 L 136 72 Z" />
              </g>

              <g fill="url(#gu-cv-bright)" stroke="#fef3c7" strokeWidth="1.35" strokeLinejoin="round">
                <path d="M60 94 L 30 84 L 22 60 L 36 68 L 44 54 L 54 76 L 66 84 Z" />
                <path d="M56 102 C 30 108, 24 142, 46 164 L 58 156 C 42 140, 44 118, 60 112 Z" />
                <path d="M180 94 L 210 84 L 218 60 L 204 68 L 196 54 L 186 76 L 174 84 Z" />
                <path d="M184 102 C 210 108, 216 142, 194 164 L 182 156 C 198 140, 196 118, 180 112 Z" />
              </g>

              <g fill="url(#gu-cv-metal)" stroke="#f6d198" strokeWidth="1.35" strokeLinejoin="round">
                <path d="M62 174 L 36 208 L 32 232 L 46 226 L 56 206 L 74 184 Z" />
                <path d="M92 192 L 78 228 L 82 246 L 94 238 L 98 218 L 106 196 Z" />
                <path d="M148 192 L 162 228 L 158 246 L 146 238 L 142 218 L 134 196 Z" />
                <path d="M178 174 L 204 208 L 208 232 L 194 226 L 184 206 L 166 184 Z" />
              </g>

              <path
                d="M56 84 L 184 84 C 192 112, 196 150, 182 178 C 168 198, 146 206, 120 208 C 94 206, 72 198, 58 178 C 44 150, 48 112, 56 84 Z"
                fill="url(#gu-cv-metal)"
                stroke="#f6d198"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M50 82 L 190 82 L 184 102 C 154 110, 86 110, 56 102 Z"
                fill="url(#gu-cv-bright)"
                stroke="#fef3c7"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <ellipse cx="120" cy="82" rx="70" ry="11" fill="#451a03" stroke="#fef3c7" strokeWidth="1.5" />
              <ellipse className="gu-cv-seams" cx="120" cy="82" rx="54" ry="6" fill="#fef08a" />

              <g className="gu-cv-seams" stroke="#fef08a" strokeLinecap="round" strokeLinejoin="round" fill="none">
                <path d="M120 108 L 120 204" strokeWidth="1.8" />
                <path d="M64 118 Q 120 132, 176 118" strokeWidth="1.5" />
                <path d="M62 164 Q 120 178, 178 164" strokeWidth="1.4" />
                <path d="M76 122 L 68 142 L 84 154 L 74 176" strokeWidth="1.3" />
                <path d="M102 126 L 94 146 L 106 160 L 98 188" strokeWidth="1.3" />
                <path d="M138 126 L 146 146 L 134 160 L 142 188" strokeWidth="1.3" />
                <path d="M164 122 L 172 142 L 156 154 L 166 176" strokeWidth="1.3" />
              </g>

              <g stroke="#fefce8" strokeWidth="1.1">
                <polygon points="78,144 84,137 90,144 84,151" fill="#facc15" />
                <polygon points="96,152 102,145 108,152 102,159" fill="#4ade80" />
                <polygon points="120,136 128,147 120,158 112,147" fill="#ffffff" />
                <polygon points="132,152 138,145 144,152 138,159" fill="#f87171" />
                <polygon points="150,144 156,137 162,144 156,151" fill="#e879f9" />
              </g>

              <ellipse cx="86" cy="146" rx="12" ry="28" transform="rotate(-12 86 146)" fill="#fffbeb" opacity="0.16" />
              <ellipse cx="154" cy="146" rx="9" ry="22" transform="rotate(12 154 146)" fill="#fde68a" opacity="0.1" />
            </svg>
          </div>
        </div>

        <div className="gu-cv-caption">
          <div className="gu-cv-title">Chử Vận Oa</div>
          <div className="gu-cv-quote">“Bát Long Trấn Đỉnh · Nấu Luyện Thăng Hoa Khí Vận”</div>
          <div className="gu-cv-sub">Bậc 9 · Bát Chuyển Vận Đạo Tiên Cổ Ốc — Cự Dương Chân Truyền</div>
        </div>
      </div>
    </>
  );
}
