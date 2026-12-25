import type { CSSProperties } from 'react';

const SHARDS = [
  { top: '46%', left: '52%', dx: '-195px', dy: '92px', ec: '#7dd3fc' },
  { top: '52%', left: '48%', dx: '188px', dy: '-96px', ec: '#ffffff' },
  { top: '44%', left: '48%', dx: '-150px', dy: '118px', ec: '#bae6fd' },
  { top: '54%', left: '52%', dx: '152px', dy: '-116px', ec: '#7dd3fc' },
];

export function NguyetQuangGuScene() {
  return (
    <>
      <div className="gu-sh-flash gu-nq-flash" aria-hidden="true" />
      <div
        className="gu-sh-calligraphy"
        style={{ color: '#e0f2fe', textShadow: '0 0 22px rgba(56,189,248,.72)' }}
        aria-hidden="true"
      >
        月光蛊
      </div>
      <div className="gu-nq-scar gu-nq-scar-1" aria-hidden="true" />
      <div className="gu-nq-scar gu-nq-scar-2" aria-hidden="true" />

      <svg className="gu-nq-blade" viewBox="0 0 280 280" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="gu-nq-mbGrad" x1="30" y1="20" x2="240" y2="250" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fff" stopOpacity=".98" />
            <stop offset="45%" stopColor="#7dd3fc" stopOpacity=".82" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M52 24 C156 36,232 108,246 218 C202 154,134 106,52 24 Z" fill="url(#gu-nq-mbGrad)" />
        <path d="M58 28 C158 46,224 114,240 212" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      </svg>

      {SHARDS.map((s, i) => (
        <span
          key={i}
          className="gu-sh-ember gu-sh-shard-fly"
          style={
            {
              top: s.top,
              left: s.left,
              '--dx': s.dx,
              '--dy': s.dy,
              '--ec': s.ec,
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
                '--a1': 'rgba(224,242,254,.62)',
                '--a2': 'rgba(56,189,248,.28)',
                '--a3': 'rgba(3,105,161,.08)',
              } as CSSProperties
            }
          />
          <div className="gu-sh-shock gu-sh-s1" style={{ borderColor: 'rgba(224,242,254,.92)' }} />
          <div className="gu-sh-shock gu-sh-s2" style={{ borderColor: 'rgba(56,189,248,.82)' }} />
          <div className="gu-sh-shock gu-sh-s3" style={{ borderColor: 'rgba(186,230,253,.85)' }} />

          <svg className="gu-sh-rune-outer gu-sh-spin-out" viewBox="0 0 300 300" fill="none">
            <circle cx="150" cy="150" r="142" stroke="rgba(186,230,253,.48)" strokeWidth="1.2" strokeDasharray="10 6" />
            <circle cx="150" cy="150" r="128" stroke="rgba(56,189,248,.52)" strokeWidth="1.35" />
            <circle cx="150" cy="22" r="5" fill="#e0f2fe" />
            <circle cx="150" cy="278" r="5" stroke="#bae6fd" strokeWidth="1.4" />
            <circle cx="278" cy="150" r="4" fill="#7dd3fc" />
            <circle cx="22" cy="150" r="4" fill="#7dd3fc" />
          </svg>
          <svg className="gu-sh-rune-inner gu-sh-spin-in" viewBox="0 0 220 220" fill="none">
            <circle cx="110" cy="110" r="96" stroke="rgba(224,242,254,.62)" strokeWidth="1.3" />
            <polygon
              points="110,16 176,44 204,110 176,176 110,204 44,176 16,110 44,44"
              stroke="rgba(125,211,252,.55)"
              strokeWidth="1.15"
            />
          </svg>

          <div
            className="gu-sh-center gu-nq-anim"
            style={{ filter: 'drop-shadow(0 0 24px rgba(56,189,248,.58))' }}
          >
            <svg viewBox="0 0 220 220" width="210" height="210" fill="none">
              <defs>
                <linearGradient id="gu-nq-body" x1="36" y1="24" x2="184" y2="196" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fff" />
                  <stop offset="35%" stopColor="#e0f2fe" />
                  <stop offset="70%" stopColor="#7dd3fc" />
                  <stop offset="100%" stopColor="#0284c7" />
                </linearGradient>
              </defs>
              <path
                d="M138 26 C82 28,38 72,38 124 C38 172,80 202,134 196 C158 193,178 181,192 164 C172 172,148 172,128 162 C98 148,84 114,96 80 C104 56,120 38,138 26 Z"
                fill="url(#gu-nq-body)"
                stroke="#f0f9ff"
                strokeWidth="2"
              />
              <g className="gu-sh-seams" stroke="#fff" strokeLinecap="round">
                <path d="M134 30 C86 44,58 84,62 128 C66 164,102 186,152 182" strokeWidth="1.5" />
                <path d="M62 106 L86 96" />
                <path d="M56 136 L86 126" />
                <path d="M76 168 L106 150" />
              </g>
              <path d="M138 14 L141 24 L151 27 L141 30 L138 40 L135 30 L125 27 L135 24 Z" fill="#fff" />
              <path d="M148 92 L151 102 L161 105 L151 108 L148 118 L145 108 L135 105 L145 102 Z" fill="#fff" />
            </svg>
          </div>
        </div>

        <div className="gu-sh-caption">
          <div className="gu-sh-title" style={{ color: '#bae6fd' }}>
            Nguyệt Quang Cổ
          </div>
          <div
            className="gu-sh-quote"
            style={{ color: '#f0f9ff', textShadow: '0 0 22px rgba(56,189,248,.7)' }}
          >
            “Nguyệt Nhận Phá Không · Nhất Trảm Thanh Phong”
          </div>
          <div className="gu-sh-sub" style={{ color: 'rgba(186,230,253,.8)' }}>
            Bậc 2 · Nhất Chuyển Cổ Sư — Bản Mệnh Cổ Nguyệt Gia Tộc
          </div>
        </div>
      </div>
    </>
  );
}
