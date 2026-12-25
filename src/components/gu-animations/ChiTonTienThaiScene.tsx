import { useEffect, useRef } from 'react';
import { CHI_TON_FETUS_URI } from './guWebpAssets';
import type { CanvasGuSceneProps } from './DinhTienDuScene';

type Rgb = readonly [number, number, number];

const TEN_EXTREME_COLORS: readonly Rgb[] = [
  [253, 224, 71],  // 1. Hoàng Hạnh Kim (Rank 9 Gold)
  [125, 211, 252], // 2. Bắc Minh Băng Phách (Ice Cyan)
  [192, 132, 252], // 3. Thuần Mộng Cầu Chân (Dream Violet)
  [52, 211, 153],  // 4. Vũ Đạo / Mộc (Emerald)
  [248, 113, 113], // 5. Viêm Hoàng Lôi Trạch (Flame Red)
  [244, 114, 182], // 6. Huyết / Mị (Rose)
  [251, 146, 60],  // 7. Đại Lực Chân Vũ (Strength Amber)
  [165, 180, 252], // 8. Tinh Đạo (Starlight Indigo)
  [94, 234, 212],  // 9. Hồn Đạo (Soul Teal)
  [255, 255, 240], // 10. Nhân Đạo Bạch Quang (Pure Human White)
];

interface TenStream {
  angle: number;
  maxDist: number;
  color: Rgb;
  width: number;
  delay: number;
}

interface CosmosStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: Rgb;
  phase: number;
  life: number;
  decay: number;
  star4: boolean;
}

interface Shockwave {
  delay: number;
  span: number;
  maxR: number;
  color: Rgb;
  lw: number;
  alpha: number;
}

export function ChiTonTienThaiScene({ durationMs, reducedMotion }: CanvasGuSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const durationSec = Math.max(0.28, durationMs / 1000);
    let rafId = 0;
    let w = 0;
    let h = 0;
    let tenStreams: TenStream[] = [];
    let cosmosStars: CosmosStar[] = [];
    let shockwaves: Shockwave[] = [];

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnScene = () => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxDist = Math.hypot(w, h) * 0.56;

      tenStreams = [];
      for (let i = 0; i < 10; i++) {
        const baseAngle = (i / 10) * Math.PI * 2 - Math.PI / 2;
        tenStreams.push({
          angle: baseAngle,
          maxDist,
          color: TEN_EXTREME_COLORS[i],
          width: 2.6,
          delay: (i % 5) * 0.015,
        });
      }

      cosmosStars = [];
      const starCount = Math.min(110, Math.max(60, Math.floor(w / 11)));
      for (let i = 0; i < starCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = 0.45 + Math.random() * 2.1;
        cosmosStars.push({
          x: cx + (Math.random() - 0.5) * 60,
          y: cy + (Math.random() - 0.5) * 60,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 0.25,
          r: 1.2 + Math.random() * 2.8,
          color: TEN_EXTREME_COLORS[i % 10],
          phase: Math.random() * Math.PI * 2,
          life: Math.random(),
          decay: 0.24 + Math.random() * 0.36,
          star4: i % 4 === 0,
        });
      }

      shockwaves = [
        { delay: 0.35, span: 0.4, maxR: Math.min(w, h) * 0.65, color: [254, 240, 138], lw: 2.6, alpha: 0.68 },
        { delay: 0.42, span: 0.42, maxR: Math.min(w, h) * 0.72, color: [186, 230, 253], lw: 1.8, alpha: 0.52 },
        { delay: 0.52, span: 0.42, maxR: Math.min(w, h) * 0.78, color: [233, 213, 255], lw: 1.4, alpha: 0.44 },
      ];
    };

    const drawStar4 = (x: number, y: number, s: number, color: Rgb, alpha: number) => {
      const [r, g, b] = color;
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.moveTo(0, -s * 2.1);
      ctx.quadraticCurveTo(0, 0, s * 2.1, 0);
      ctx.quadraticCurveTo(0, 0, 0, s * 2.1);
      ctx.quadraticCurveTo(0, 0, -s * 2.1, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s * 2.1);
      ctx.closePath();
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.fill();
      ctx.restore();
    };

    resizeCanvas();
    spawnScene();
    const startTime = performance.now();

    const drawFrame = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const progress = Math.min(1, elapsed / durationSec);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const globalFade =
        progress < 0.08 ? progress / 0.08 : progress > 0.88 ? (1 - progress) / 0.12 : 1;

      ctx.clearRect(0, 0, w, h);

      if (progress < 0.44) {
        ctx.lineCap = 'round';
        for (const st of tenStreams) {
          const t = (progress - st.delay) / 0.36;
          if (t <= 0 || t >= 1.15) continue;
          const clampedT = Math.min(1, t);
          const ease = 1 - Math.pow(1 - clampedT, 2.2);
          const headR = st.maxDist * (1 - ease);
          const tailR = st.maxDist * (1 - Math.max(0, ease - 0.34));
          const [cr, cg, cb] = st.color;
          const alpha =
            (t > 1 ? Math.max(0, 1 - (t - 1) / 0.15) : Math.sin(clampedT * Math.PI * 0.85 + 0.15)) *
            0.92;

          ctx.beginPath();
          const steps = 14;
          for (let k = 0; k <= steps; k++) {
            const frac = k / steps;
            const r = tailR + (headR - tailR) * frac;
            const spin = (1 - r / st.maxDist) * 2.35;
            const ang = st.angle + spin;
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.82).toFixed(3)})`;
          ctx.lineWidth = st.width * (1.2 - ease * 0.4);
          ctx.stroke();

          const headSpin = (1 - headR / st.maxDist) * 2.35;
          const hx = cx + Math.cos(st.angle + headSpin) * headR;
          const hy = cy + Math.sin(st.angle + headSpin) * headR;
          const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 14);
          g.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
          g.addColorStop(0.45, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.78).toFixed(3)})`);
          g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(hx, hy, 14, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (const sw of shockwaves) {
        const t = (progress - sw.delay) / sw.span;
        if (t <= 0 || t >= 1) continue;
        const ease = 1 - Math.pow(1 - t, 3);
        const r = 24 + ease * sw.maxR;
        const a = Math.sin(t * Math.PI) * sw.alpha;
        const [cr, cg, cb] = sw.color;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${a.toFixed(3)})`;
        ctx.lineWidth = sw.lw * (1 - ease * 0.55);
        ctx.stroke();
      }

      if (progress > 0.34) {
        const starGlobal = Math.min(1, (progress - 0.34) / 0.14) * globalFade;
        for (const p of cosmosStars) {
          p.x += p.vx;
          p.y += p.vy;
          p.life += p.decay * 0.016;
          if (p.life > 1) {
            p.life = 0;
            const ang = Math.random() * Math.PI * 2;
            const d = 18 + Math.random() * 140;
            p.x = cx + Math.cos(ang) * d;
            p.y = cy + Math.sin(ang) * d;
          }
          const twinkle = 0.62 + 0.38 * Math.sin(elapsed * 7.2 + p.phase);
          const a = Math.sin(p.life * Math.PI) * 0.94 * twinkle * starGlobal;
          if (a <= 0.02) continue;
          if (p.star4) {
            drawStar4(p.x, p.y, p.r, p.color, a);
          } else {
            const [cr, cg, cb] = p.color;
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.8);
            grad.addColorStop(0, `rgba(255, 255, 250, ${a.toFixed(3)})`);
            grad.addColorStop(0.45, `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.72).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    window.addEventListener('resize', resizeCanvas);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      ctx.clearRect(0, 0, w, h);
    };
  }, [durationMs, reducedMotion]);

  return (
    <>
      <div className="gu-ct-halo" aria-hidden="true" />
      <div className="gu-ct-wheel gu-ct-wheel-outer" aria-hidden="true" />
      <div className="gu-ct-wheel gu-ct-wheel-mid" aria-hidden="true" />
      <div className="gu-ct-wheel gu-ct-wheel-inner" aria-hidden="true" />
      <canvas ref={canvasRef} className="gu-ct-canvas" aria-hidden="true" />
      <div className="gu-ct-flash" aria-hidden="true" />
      <div className="gu-ct-calligraphy" aria-hidden="true">
        至尊仙胎蛊
      </div>
      <div className="gu-ct-stage">
        <div className="gu-ct-fetus-wrap">
          <img className="gu-ct-fetus-img" src={CHI_TON_FETUS_URI} alt="Chí Tôn Tiên Thai Cổ" />
        </div>
      </div>
      <div className="gu-ct-caption">
        <div className="gu-ct-rank">Cửu Chuyển Nhân Đạo Tiên Cổ</div>
        <div className="gu-ct-title">CHÍ TÔN TIÊN THAI CỔ</div>
        <div className="gu-ct-sub">
          Thập Tuyệt quy nhất · Đạo ngân bất bài xích · Chí Tôn Tiên Thể giáng lâm
        </div>
      </div>
    </>
  );
}

export default ChiTonTienThaiScene;
