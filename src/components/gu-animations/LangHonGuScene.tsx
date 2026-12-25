import type { CSSProperties } from 'react';

const WISPS = [
  { top: '58%', left: '42%', dx: '-140px', dy: '-150px', ec: '#38bdf8' },
  { top: '58%', left: '58%', dx: '148px', dy: '-145px', ec: '#22d3ee' },
  { top: '54%', left: '46%', dx: '-185px', dy: '-70px', ec: '#7dd3fc' },
  { top: '54%', left: '54%', dx: '185px', dy: '-68px', ec: '#38bdf8' },
  { top: '46%', left: '50%', dx: '-32px', dy: '-180px', ec: '#e0f2fe' },
  { top: '46%', left: '50%', dx: '38px', dy: '-176px', ec: '#22d3ee' },
];

export function LangHonGuScene() {
  return (
    <>
      <div className="gu-sh-flash gu-lh-flash" aria-hidden="true" />
      <div
        className="gu-sh-calligraphy"
        style={{ color: '#7dd3fc', textShadow: '0 0 24px rgba(14,165,233,.8)' }}
        aria-hidden="true"
      >
        狼魂蛊
      </div>

      {/* 4 Vết Cào U Hồn song song rạch màn đêm */}
      <div className="gu-lh-claw gu-lh-wc1" aria-hidden="true" />
      <div className="gu-lh-claw gu-lh-wc2" aria-hidden="true" />
      <div className="gu-lh-claw gu-lh-wc3" aria-hidden="true" />
      <div className="gu-lh-claw gu-lh-wc4" aria-hidden="true" />

      {/* Quỷ Hỏa Hồn Đạo lượn lên */}
      {WISPS.map((w, i) => (
        <span
          key={i}
          className="gu-sh-ember gu-sh-wisp-float"
          style={
            {
              top: w.top,
              left: w.left,
              '--dx': w.dx,
              '--dy': w.dy,
              '--ec': w.ec,
            } as CSSProperties
          }
          aria-hidden="true"
        />
      ))}

      <div className="gu-sh-stage gu-sh-stage-shake">
        <div className="gu-sh-arena" aria-hidden="true">
          <div
            className="gu-sh-aura"
            style={
              {
                '--a1': 'rgba(125,211,252,.55)',
                '--a2': 'rgba(14,165,233,.28)',
                '--a3': 'rgba(30,58,138,.12)',
              } as CSSProperties
            }
          />
          <div className="gu-sh-shock gu-sh-s1" style={{ borderColor: 'rgba(125,211,252,.94)' }} />
          <div className="gu-sh-shock gu-sh-s2" style={{ borderColor: 'rgba(34,211,238,.82)' }} />
          <div className="gu-sh-shock gu-sh-s3" style={{ borderColor: 'rgba(224,242,254,.84)' }} />

          <svg className="gu-sh-rune-outer gu-sh-spin-out" viewBox="0 0 300 300" fill="none">
            <circle cx="150" cy="150" r="142" stroke="rgba(56,189,248,.52)" strokeWidth="1.3" strokeDasharray="12 6" />
            <polygon
              points="150,18 242,58 282,150 242,242 150,282 58,242 18,150 58,58"
              stroke="rgba(34,211,238,.55)"
              strokeWidth="1.2"
            />
          </svg>
          <svg className="gu-sh-rune-inner gu-sh-spin-in" viewBox="0 0 220 220" fill="none">
            <circle cx="110" cy="110" r="96" stroke="rgba(186,230,253,.58)" strokeWidth="1.3" />
            <polygon points="110,16 190,156 30,156" stroke="rgba(56,189,248,.65)" strokeWidth="1.2" />
          </svg>

          <div
            className="gu-sh-center gu-lh-anim"
            style={{ filter: 'drop-shadow(0 0 26px rgba(56,189,248,.62))' }}
          >
            <svg viewBox="0 0 220 240" width="210" height="228" fill="none">
              <defs>
                <linearGradient id="gu-lh-wolfSoul" x1="110" y1="20" x2="110" y2="225" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#e0f2fe" />
                  <stop offset="35%" stopColor="#38bdf8" />
                  <stop offset="75%" stopColor="#1d4ed8" stopOpacity=".85" />
                  <stop offset="100%" stopColor="#0f172a" stopOpacity=".35" />
                </linearGradient>
              </defs>
              <path
                d="M110 222 C60 202,28 158,34 102 L58 118 L48 64 L82 88 L72 34 L110 68 L148 34 L138 88 L172 64 L162 118 L186 102 C192 158,160 202,110 222 Z"
                fill="url(#gu-lh-wolfSoul)"
                opacity=".42"
              />
              <path
                d="M74 36 L94 76 L110 66 L126 76 L146 36 L154 92 L170 116 L152 146 L142 184 L110 212 L78 184 L68 146 L50 116 L66 92 Z"
                fill="url(#gu-lh-wolfSoul)"
                stroke="#e0f2fe"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                className="gu-sh-seams"
                d="M110 68 L110 182 M78 112 L110 132 L142 112 M86 164 L110 176 L134 164"
                stroke="#f0f9ff"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <polygon points="94,174 100,196 106,178" fill="#ffffff" />
              <polygon points="126,174 120,196 114,178" fill="#ffffff" />
              <g>
                <polygon points="74,108 98,116 86,124" fill="#ffffff" stroke="#22d3ee" strokeWidth="1.2" />
                <polygon points="146,108 122,116 134,124" fill="#ffffff" stroke="#22d3ee" strokeWidth="1.2" />
              </g>
            </svg>
          </div>
        </div>

        <div className="gu-sh-caption">
          <div className="gu-sh-title" style={{ color: '#7dd3fc' }}>
            Lang Hồn Cổ
          </div>
          <div
            className="gu-sh-quote"
            style={{ color: '#f0f9ff', textShadow: '0 0 24px rgba(56,189,248,.75)' }}
          >
            “Bách Lang Khiếu Nguyệt · Nhất Hồn Trấn Sơn Hà”
          </div>
          <div className="gu-sh-sub" style={{ color: 'rgba(125,211,252,.82)' }}>
            Bậc 6 · Ngũ Chuyển Cổ Sư — Hồn Đạo Bắc Nguyên Lang Vương
          </div>
        </div>
      </div>
    </>
  );
}
