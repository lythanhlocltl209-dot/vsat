import type { CSSProperties } from 'react';

const RAYS = ['0deg', '45deg', '90deg', '135deg', '180deg', '225deg', '270deg', '315deg'];

const EMBERS = [
  { top: '46%', left: '48%', dx: '-150px', dy: '-90px' },
  { top: '48%', left: '52%', dx: '160px', dy: '-85px' },
  { top: '52%', left: '47%', dx: '-165px', dy: '72px' },
  { top: '53%', left: '53%', dx: '155px', dy: '86px' },
  { top: '44%', left: '50%', dx: '-28px', dy: '-155px' },
  { top: '54%', left: '50%', dx: '36px', dy: '145px' },
  { top: '49%', left: '45%', dx: '-185px', dy: '-12px' },
  { top: '49%', left: '55%', dx: '185px', dy: '14px' },
];

export function ToanLucDiPhoGuScene() {
  return (
    <>
      <div className="gu-tl-flash" aria-hidden="true" />
      <div className="gu-tl-calligraphy" aria-hidden="true">
        全力以赴
      </div>

      <div className="gu-tl-ray-wrap" aria-hidden="true">
        {RAYS.map((ang) => (
          <div key={ang} className="gu-tl-ray" style={{ '--ang': ang } as CSSProperties} />
        ))}
      </div>

      {EMBERS.map((e, i) => (
        <span
          key={i}
          className="gu-tl-ember"
          style={{ top: e.top, left: e.left, '--dx': e.dx, '--dy': e.dy } as CSSProperties}
          aria-hidden="true"
        />
      ))}

      <div className="gu-tl-stage">
        <div className="gu-tl-arena" aria-hidden="true">
          <div className="gu-tl-aura" />
          <div className="gu-tl-shock gu-tl-s1" />
          <div className="gu-tl-shock gu-tl-s2" />
          <div className="gu-tl-shock gu-tl-s3" />

          <svg className="gu-tl-rune-outer" viewBox="0 0 300 300" fill="none">
            <circle cx="150" cy="150" r="142" stroke="rgba(253,186,116,0.5)" strokeWidth="1.2" strokeDasharray="10 6" />
            <circle cx="150" cy="150" r="132" stroke="rgba(234,88,12,0.55)" strokeWidth="1.5" />
            <polygon
              points="150,18 243,57 282,150 243,243 150,282 57,243 18,150 57,57"
              stroke="rgba(254,215,170,0.45)"
              strokeWidth="1.1"
              fill="none"
            />
            <polygon
              points="150,28 236,64 272,150 236,236 150,272 64,236 28,150 64,64"
              stroke="rgba(249,115,22,0.35)"
              strokeWidth="0.9"
              fill="none"
              transform="rotate(22.5 150 150)"
            />
          </svg>

          <svg className="gu-tl-rune-inner" viewBox="0 0 220 220" fill="none">
            <circle cx="110" cy="110" r="98" stroke="rgba(254,240,138,0.65)" strokeWidth="1.4" />
            <polygon points="110,16 191,158 29,158" stroke="rgba(251,146,60,0.65)" strokeWidth="1.2" fill="none" />
            <polygon points="110,204 29,62 191,62" stroke="rgba(253,186,116,0.55)" strokeWidth="1.2" fill="none" />
          </svg>

          <svg className="gu-tl-beast-plume" viewBox="0 0 320 320" fill="none">
            <defs>
              <linearGradient id="gu-tl-plumeGrad" x1="160" y1="20" x2="160" y2="290" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fff7ed" stopOpacity="0.9" />
                <stop offset="40%" stopColor="#fb923c" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#9a3412" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M160 210 C 90 190, 44 134, 34 62 C 66 96, 102 114, 146 132 C 118 98, 108 58, 122 24 C 140 58, 152 88, 160 112 Z"
              fill="url(#gu-tl-plumeGrad)"
              opacity="0.55"
            />
            <path
              d="M160 210 C 230 190, 276 134, 286 62 C 254 96, 218 114, 174 132 C 202 98, 212 58, 198 24 C 180 58, 168 88, 160 112 Z"
              fill="url(#gu-tl-plumeGrad)"
              opacity="0.55"
            />
          </svg>

          <div className="gu-tl-beetle-wrap">
            <svg viewBox="0 0 220 250" width="196" height="224" fill="none">
              <defs>
                <linearGradient id="gu-tl-bronzeArmor" x1="60" y1="40" x2="165" y2="230" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#d69e5c" />
                  <stop offset="28%" stopColor="#7c471b" />
                  <stop offset="68%" stopColor="#3f210c" />
                  <stop offset="100%" stopColor="#1f0f05" />
                </linearGradient>
                <linearGradient id="gu-tl-hornMetal" x1="110" y1="8" x2="110" y2="94" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fef3c7" />
                  <stop offset="35%" stopColor="#d97706" />
                  <stop offset="75%" stopColor="#5c2d0c" />
                  <stop offset="100%" stopColor="#2a1306" />
                </linearGradient>
                <linearGradient id="gu-tl-legMetal" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#b4692b" />
                  <stop offset="55%" stopColor="#4e290f" />
                  <stop offset="100%" stopColor="#221005" />
                </linearGradient>
              </defs>

              <g stroke="#e0a458" strokeWidth="1.15" strokeLinejoin="round" fill="url(#gu-tl-legMetal)">
                <path d="M84 102 L 46 84 L 28 54 L 38 52 L 54 74 L 86 92 Z" />
                <path d="M136 102 L 174 84 L 192 54 L 182 52 L 166 74 L 134 92 Z" />
                <path d="M72 138 L 32 140 L 18 164 L 27 168 L 40 149 L 74 148 Z" />
                <path d="M148 138 L 188 140 L 202 164 L 193 168 L 180 149 L 146 148 Z" />
                <path d="M76 178 L 40 200 L 32 230 L 42 230 L 50 206 L 82 188 Z" />
                <path d="M144 178 L 180 200 L 188 230 L 178 230 L 170 206 L 138 188 Z" />
              </g>

              <path
                d="M110 112 C 154 112, 168 144, 162 186 C 156 218, 136 236, 110 238 C 84 236, 64 218, 58 186 C 52 144, 66 112, 110 112 Z"
                fill="url(#gu-tl-bronzeArmor)"
                stroke="#f3c687"
                strokeWidth="1.5"
              />
              <path
                d="M110 74 C 146 74, 164 96, 158 122 C 142 132, 78 132, 62 122 C 56 96, 74 74, 110 74 Z"
                fill="url(#gu-tl-bronzeArmor)"
                stroke="#f6d198"
                strokeWidth="1.5"
              />
              <path
                d="M90 66 C 98 56, 122 56, 130 66 L 132 82 C 120 88, 100 88, 88 82 Z"
                fill="#3b1d0a"
                stroke="#e2a762"
                strokeWidth="1.3"
              />
              <circle cx="92" cy="74" r="3.2" fill="#f97316" stroke="#fef08a" strokeWidth="0.8" />
              <circle cx="128" cy="74" r="3.2" fill="#f97316" stroke="#fef08a" strokeWidth="0.8" />
              <path
                d="M101 76 C 100 54, 103 34, 96 14 L 106 24 L 110 8 L 114 24 L 124 14 C 117 34, 120 54, 119 76 Z"
                fill="url(#gu-tl-hornMetal)"
                stroke="#fef3c7"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <g className="gu-tl-beetle-seams" stroke="#fed7aa" strokeLinecap="round">
                <path d="M110 128 L 110 236" strokeWidth="2" />
                <path d="M74 142 C 88 152, 98 174, 102 222" strokeWidth="1.15" />
                <path d="M146 142 C 132 152, 122 174, 118 222" strokeWidth="1.15" />
                <path d="M84 96 Q 110 110, 136 96" strokeWidth="1.5" />
                <path d="M110 24 L 110 74" strokeWidth="1.4" />
              </g>
              <ellipse cx="88" cy="158" rx="14" ry="30" transform="rotate(-10 88 158)" fill="#fff7ed" opacity="0.16" />
              <ellipse cx="132" cy="158" rx="10" ry="24" transform="rotate(10 132 158)" fill="#fde68a" opacity="0.1" />
              <ellipse cx="96" cy="96" rx="18" ry="8" transform="rotate(-14 96 96)" fill="#fff7ed" opacity="0.22" />
            </svg>
          </div>
        </div>

        <div className="gu-tl-caption">
          <div className="gu-tl-title">Toàn Lực Dĩ Phó Cổ</div>
          <div className="gu-tl-quote">“Thú Lực Tề Phát · Nhất Quyền Phá Thiên”</div>
          <div className="gu-tl-sub">Tứ Chuyển Cổ Sư · Hạch Tâm Lực Đạo Thượng Cổ</div>
        </div>
      </div>
    </>
  );
}
