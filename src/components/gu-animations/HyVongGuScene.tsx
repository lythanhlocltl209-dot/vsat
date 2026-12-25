import type { CSSProperties } from 'react';

const MOTES: Array<{ top: string; left: string; dx: string; dy: string }> = [
  { top: '34%', left: '38%', dx: '-46px', dy: '-38px' },
  { top: '42%', left: '64%', dx: '52px', dy: '-28px' },
  { top: '58%', left: '34%', dx: '-58px', dy: '34px' },
  { top: '62%', left: '62%', dx: '44px', dy: '46px' },
  { top: '28%', left: '52%', dx: '18px', dy: '-62px' },
  { top: '68%', left: '48%', dx: '-22px', dy: '54px' },
];

export function HyVongGuScene() {
  return (
    <>
      <div className="gu-hy-mist" aria-hidden="true" />

      <div className="gu-hy-beam-wrap" aria-hidden="true">
        <div className="gu-hy-beam gu-hy-b1" />
        <div className="gu-hy-beam gu-hy-b2" />
        <div className="gu-hy-beam gu-hy-b3" />
        <div className="gu-hy-beam gu-hy-b4" />
      </div>

      {MOTES.map((m, i) => (
        <span
          key={i}
          className="gu-hy-mote"
          style={
            {
              top: m.top,
              left: m.left,
              '--dx': m.dx,
              '--dy': m.dy,
            } as CSSProperties
          }
          aria-hidden="true"
        />
      ))}

      <div className="gu-hy-calligraphy" aria-hidden="true">
        希望
      </div>
      <div className="gu-hy-dawn-flash" aria-hidden="true" />

      <div className="gu-hy-stage">
        <div className="gu-hy-orb-wrap" aria-hidden="true">
          <div className="gu-hy-orb-far" />
          <div className="gu-hy-orb-aura" />
          <div className="gu-hy-halo-ring gu-hy-r1" />
          <div className="gu-hy-halo-ring gu-hy-r2" />
          <div className="gu-hy-orb-core" />
        </div>

        <div className="gu-hy-caption">
          <div className="gu-hy-title">Hy Vọng Cổ</div>
          <div className="gu-hy-quote">“Hy Vọng Là Thế Gian Này Khát Vọng”</div>
          <div className="gu-hy-sub">Khai mở không khiếu · Khởi đầu hành trình</div>
        </div>
      </div>
    </>
  );
}
