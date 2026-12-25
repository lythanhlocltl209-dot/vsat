import type { CSSProperties } from 'react';

const SPARKS = [
  { top: '46%', left: '48%', dx: '-210px', dy: '-110px', ec: '#fef08a' },
  { top: '48%', left: '52%', dx: '220px', dy: '-96px', ec: '#fbbf24' },
  { top: '52%', left: '47%', dx: '-195px', dy: '94px', ec: '#ffffff' },
  { top: '53%', left: '53%', dx: '205px', dy: '104px', ec: '#f59e0b' },
  { top: '45%', left: '50%', dx: '-44px', dy: '-180px', ec: '#fef08a' },
  { top: '55%', left: '50%', dx: '52px', dy: '175px', ec: '#fbbf24' },
];

export function CuXiKimNgoScene() {
  return (
    <>
      <div className="gu-sh-flash gu-cx-flash" aria-hidden="true" />
      <div
        className="gu-sh-calligraphy"
        style={{ color: '#fde68a', textShadow: '0 0 22px rgba(245,158,11,.78)' }}
        aria-hidden="true"
      >
        锯齿金蜈
      </div>

      {/* 3 Vết Cào Răng Cưa Kim Thiết rạch chéo màn hình */}
      <div className="gu-cx-slash gu-cx-sw1" aria-hidden="true" />
      <div className="gu-cx-slash gu-cx-sw2" aria-hidden="true" />
      <div className="gu-cx-slash gu-cx-sw3" aria-hidden="true" />

      {/* Tia lửa kim loại bắn tung tóe như máy cưa */}
      {SPARKS.map((sp, i) => (
        <span
          key={i}
          className="gu-sh-ember gu-sh-spark-metal"
          style={
            {
              top: sp.top,
              left: sp.left,
              '--dx': sp.dx,
              '--dy': sp.dy,
              '--ec': sp.ec,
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
                '--a1': 'rgba(254,240,138,.56)',
                '--a2': 'rgba(245,158,11,.28)',
                '--a3': 'rgba(146,64,14,.1)',
              } as CSSProperties
            }
          />
          <div className="gu-sh-shock gu-sh-s1" style={{ borderColor: 'rgba(254,240,138,.95)' }} />
          <div className="gu-sh-shock gu-sh-s2" style={{ borderColor: 'rgba(245,158,11,.85)' }} />
          <div className="gu-sh-shock gu-sh-s3" style={{ borderColor: 'rgba(226,232,240,.85)' }} />

          <svg className="gu-sh-rune-outer gu-cx-spin-out" viewBox="0 0 300 300" fill="none">
            <circle cx="150" cy="150" r="142" stroke="rgba(251,191,36,.65)" strokeWidth="2" strokeDasharray="14 6" />
            <circle cx="150" cy="150" r="128" stroke="rgba(226,232,240,.55)" strokeWidth="1.3" />
            <polygon
              points="150,12 164,34 190,18 196,44 226,38 222,64 252,70 238,94 266,110 244,128 268,150 244,172 266,190 238,206 252,230 222,236 226,262 196,256 190,282 164,266 150,288 136,266 110,282 104,256 74,262 78,236 48,230 62,206 34,190 56,172 32,150 56,128 34,110 62,94 48,70 78,64 74,38 104,44 110,18 136,34"
              stroke="rgba(253,224,71,.52)"
              strokeWidth="1.2"
              fill="none"
            />
          </svg>
          <svg className="gu-sh-rune-inner gu-cx-spin-in" viewBox="0 0 220 220" fill="none">
            <circle cx="110" cy="110" r="96" stroke="rgba(245,158,11,.65)" strokeWidth="1.4" />
            <polygon points="110,16 192,156 28,156" stroke="rgba(254,240,138,.6)" strokeWidth="1.2" />
            <polygon points="110,204 28,64 192,64" stroke="rgba(226,232,240,.55)" strokeWidth="1.2" />
          </svg>

          <div
            className="gu-sh-center gu-cx-anim"
            style={{ filter: 'drop-shadow(0 12px 24px rgba(245,158,11,.48))' }}
          >
            <svg viewBox="0 0 220 260" width="210" height="248" fill="none">
              <defs>
                <linearGradient id="gu-cx-gold" x1="70" y1="20" x2="150" y2="240" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="32%" stopColor="#eab308" />
                  <stop offset="72%" stopColor="#92400e" />
                  <stop offset="100%" stopColor="#451a03" />
                </linearGradient>
                <linearGradient id="gu-cx-silver" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="55%" stopColor="#cbd5e1" />
                  <stop offset="100%" stopColor="#475569" />
                </linearGradient>
              </defs>
              <g className="gu-cx-legs-l" fill="url(#gu-cx-silver)" stroke="#f8fafc" strokeWidth=".9">
                <polygon points="94,70 52,58 72,78" />
                <polygon points="88,92 44,84 66,102" />
                <polygon points="86,114 42,110 64,126" />
                <polygon points="90,136 46,136 68,150" />
                <polygon points="96,158 54,162 76,174" />
                <polygon points="102,180 62,188 84,198" />
                <polygon points="106,202 70,214 92,220" />
              </g>
              <g className="gu-cx-legs-r" fill="url(#gu-cx-silver)" stroke="#f8fafc" strokeWidth=".9">
                <polygon points="126,70 168,58 148,78" />
                <polygon points="124,92 168,84 146,102" />
                <polygon points="122,114 166,110 144,126" />
                <polygon points="126,136 170,136 148,150" />
                <polygon points="132,158 174,162 152,174" />
                <polygon points="136,180 176,188 154,198" />
                <polygon points="134,202 170,214 148,220" />
              </g>
              <path
                d="M98 54 C80 34,82 14,104 10 C96 22,98 34,106 46 Z"
                fill="url(#gu-cx-silver)"
                stroke="#fef08a"
                strokeWidth="1.2"
              />
              <path
                d="M122 54 C140 34,138 14,116 10 C124 22,122 34,114 46 Z"
                fill="url(#gu-cx-silver)"
                stroke="#fef08a"
                strokeWidth="1.2"
              />
              <g fill="url(#gu-cx-gold)" stroke="#fef08a" strokeWidth="1.35">
                <ellipse cx="110" cy="56" rx="22" ry="15" />
                <ellipse cx="106" cy="78" rx="21" ry="13" />
                <ellipse cx="104" cy="100" rx="21" ry="13" />
                <ellipse cx="106" cy="122" rx="21" ry="13" />
                <ellipse cx="112" cy="144" rx="21" ry="13" />
                <ellipse cx="118" cy="166" rx="20" ry="13" />
                <ellipse cx="120" cy="188" rx="18" ry="12" />
                <ellipse cx="116" cy="210" rx="15" ry="11" />
                <path d="M104 220 L114 248 L124 220 Z" />
              </g>
              <circle cx="99" cy="52" r="3.2" fill="#ef4444" stroke="#fef08a" strokeWidth=".9" />
              <circle cx="121" cy="52" r="3.2" fill="#ef4444" stroke="#fef08a" strokeWidth=".9" />
              <path
                className="gu-sh-seams"
                d="M110 48 C102 86,102 122,114 156 C122 182,118 210,114 242"
                stroke="#fef9c3"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        <div className="gu-sh-caption">
          <div className="gu-sh-title" style={{ color: '#fde68a' }}>
            Cứ Xỉ Kim Ngô
          </div>
          <div
            className="gu-sh-quote"
            style={{ color: '#fffbeb', textShadow: '0 0 22px rgba(245,158,11,.72)' }}
          >
            “Kim Xỉ Phá Giáp · Xuyên Thạch Đoạn Kim”
          </div>
          <div className="gu-sh-sub" style={{ color: 'rgba(254,240,138,.82)' }}>
            Bậc 4 · Tam Chuyển Cổ Sư — Kim Đạo Hoang Cổ Thanh Mao Sơn
          </div>
        </div>
      </div>
    </>
  );
}
