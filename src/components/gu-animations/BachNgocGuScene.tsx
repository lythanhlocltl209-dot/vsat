import type { CSSProperties } from 'react';

const HEX_SHIELDS = [
  { cls: 'gu-bn-h1', stroke: '#ccfbf1' },
  { cls: 'gu-bn-h2', stroke: '#99f6e4' },
  { cls: 'gu-bn-h3', stroke: '#ccfbf1' },
  { cls: 'gu-bn-h4', stroke: '#99f6e4' },
  { cls: 'gu-bn-h5', stroke: '#ccfbf1' },
  { cls: 'gu-bn-h6', stroke: '#99f6e4' },
];

const FIREFLIES = [
  { top: '52%', left: '45%', dx: '-120px', dy: '-90px', ec: '#ccfbf1' },
  { top: '52%', left: '55%', dx: '125px', dy: '-95px', ec: '#ffffff' },
  { top: '46%', left: '50%', dx: '0px', dy: '-150px', ec: '#99f6e4' },
  { top: '56%', left: '48%', dx: '-145px', dy: '40px', ec: '#ffffff' },
  { top: '56%', left: '52%', dx: '145px', dy: '42px', ec: '#ccfbf1' },
];

export function BachNgocGuScene() {
  return (
    <>
      <div className="gu-sh-flash gu-bn-flash" aria-hidden="true" />
      <div
        className="gu-sh-calligraphy"
        style={{ color: '#ecfdf5', textShadow: '0 0 22px rgba(153,246,228,.75)' }}
        aria-hidden="true"
      >
        白玉蛊
      </div>

      {/* 6 Phiến Khiên Lục Giác Bạch Ngọc bung ra xếp thành Kết Giới Hộ Thân */}
      <div className="gu-bn-dome-wrap" aria-hidden="true">
        {HEX_SHIELDS.map((h) => (
          <svg key={h.cls} className={`gu-bn-hex ${h.cls}`} viewBox="0 0 120 120" fill="none">
            <polygon
              points="60,8 106,34 106,86 60,112 14,86 14,34"
              fill="rgba(236,253,245,.12)"
              stroke={h.stroke}
              strokeWidth="1.8"
            />
          </svg>
        ))}
      </div>

      {/* Hạt sương bạch ngọc ôn nhuận */}
      {FIREFLIES.map((f, i) => (
        <span
          key={i}
          className="gu-sh-ember gu-sh-firefly-up"
          style={
            {
              top: f.top,
              left: f.left,
              '--dx': f.dx,
              '--dy': f.dy,
              '--ec': f.ec,
            } as CSSProperties
          }
          aria-hidden="true"
        />
      ))}

      <div className="gu-sh-stage">
        <div className="gu-sh-arena" aria-hidden="true">
          <div
            className="gu-sh-aura"
            style={
              {
                '--a1': 'rgba(255,255,255,.68)',
                '--a2': 'rgba(153,246,228,.3)',
                '--a3': 'rgba(20,184,166,.08)',
              } as CSSProperties
            }
          />
          <div
            className="gu-sh-shock gu-sh-s1"
            style={{ borderColor: 'rgba(255,255,255,.94)', borderWidth: '2.5px' }}
          />
          <div
            className="gu-sh-shock gu-sh-s2"
            style={{ borderColor: 'rgba(153,246,228,.85)', borderWidth: '2px' }}
          />
          <div
            className="gu-sh-shock gu-sh-s3"
            style={{ borderColor: 'rgba(204,251,241,.82)', borderWidth: '1.2px' }}
          />

          <svg className="gu-sh-rune-outer gu-sh-spin-out" viewBox="0 0 300 300" fill="none">
            <circle cx="150" cy="150" r="142" stroke="rgba(236,253,245,.55)" strokeWidth="1.5" />
            <polygon
              points="150,14 268,82 268,218 150,286 32,218 32,82"
              stroke="rgba(153,246,228,.68)"
              strokeWidth="1.6"
              fill="rgba(204,251,241,.03)"
            />
            <polygon
              points="150,26 257,88 257,212 150,274 43,212 43,88"
              stroke="rgba(255,255,255,.4)"
              strokeWidth="1"
              transform="rotate(30 150 150)"
            />
          </svg>
          <svg className="gu-sh-rune-inner gu-sh-spin-in" viewBox="0 0 220 220" fill="none">
            <circle cx="110" cy="110" r="98" stroke="rgba(255,255,255,.62)" strokeWidth="1.3" strokeDasharray="14 6" />
            <polygon
              points="110,16 192,63 192,157 110,204 28,157 28,63"
              stroke="rgba(153,246,228,.65)"
              strokeWidth="1.3"
            />
          </svg>

          {/* VIÊN ĐÁ CUỘI BẠCH NGỌC THƯỢNG HẠNG (tuyệt đối không mang hình hài sâu bọ) */}
          <div
            className="gu-sh-center gu-bn-anim"
            style={{ filter: 'drop-shadow(0 14px 28px rgba(153,246,228,.45))' }}
          >
            <svg viewBox="0 0 220 240" width="206" height="224" fill="none">
              <defs>
                <radialGradient id="gu-bn-jadeStone" cx="38%" cy="32%" r="68%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="32%" stopColor="#f5fffe" />
                  <stop offset="68%" stopColor="#d5f3ef" />
                  <stop offset="92%" stopColor="#99d5ce" />
                  <stop offset="100%" stopColor="#5e9e97" />
                </radialGradient>
                <linearGradient id="gu-bn-jadeSheen" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="48%" stopColor="#ffffff" stopOpacity=".92" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <clipPath id="gu-bn-pebbleClip">
                  <path d="M110 34 C156 34,178 78,174 130 C170 182,144 212,110 212 C76 212,50 182,46 130 C42 78,64 34,110 34 Z" />
                </clipPath>
              </defs>
              <ellipse cx="110" cy="124" rx="82" ry="96" fill="rgba(204,251,241,.18)" />
              <path
                d="M110 34 C156 34,178 78,174 130 C170 182,144 212,110 212 C76 212,50 182,46 130 C42 78,64 34,110 34 Z"
                fill="url(#gu-bn-jadeStone)"
                stroke="#ffffff"
                strokeWidth="2.2"
              />
              <g
                className="gu-sh-seams"
                stroke="#99f6e4"
                strokeLinecap="round"
                fill="none"
                clipPath="url(#gu-bn-pebbleClip)"
              >
                <path d="M68 92 C92 104,116 96,154 78" strokeWidth="1.4" opacity=".7" />
                <path d="M56 146 C94 136,126 148,164 136" strokeWidth="1.2" opacity=".65" />
                <path d="M84 184 C108 176,128 182,148 170" strokeWidth="1.1" opacity=".55" />
                <polygon
                  points="110,74 148,96 148,140 110,162 72,140 72,96"
                  stroke="#ffffff"
                  strokeWidth="1.3"
                  opacity=".85"
                />
                <circle cx="110" cy="118" r="14" stroke="#ffffff" strokeWidth="1.1" opacity=".8" />
              </g>
              <g clipPath="url(#gu-bn-pebbleClip)">
                <rect
                  className="gu-bn-gloss-sweep"
                  x="-40"
                  y="10"
                  width="60"
                  height="230"
                  fill="url(#gu-bn-jadeSheen)"
                  transform="rotate(24 110 120)"
                />
              </g>
              <ellipse cx="86" cy="74" rx="18" ry="10" transform="rotate(-28 86 74)" fill="#ffffff" opacity=".82" />
              <ellipse cx="142" cy="176" rx="10" ry="5" transform="rotate(-30 142 176)" fill="#ffffff" opacity=".42" />
            </svg>
          </div>
        </div>

        <div className="gu-sh-caption">
          <div className="gu-sh-title" style={{ color: '#ccfbf1' }}>
            Bạch Ngọc Cổ
          </div>
          <div
            className="gu-sh-quote"
            style={{ color: '#f0fdfa', textShadow: '0 0 22px rgba(153,246,228,.7)' }}
          >
            “Bạch Ngọc Hộ Thân · Vạn Kiếp Bất Hoại”
          </div>
          <div className="gu-sh-sub" style={{ color: 'rgba(204,251,241,.82)' }}>
            Bậc 3 · Nhị Chuyển Cổ Sư — Đá Cuội Bạch Ngọc Hộ Thân
          </div>
        </div>
      </div>
    </>
  );
}
