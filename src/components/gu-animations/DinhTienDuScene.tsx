import { useEffect, useRef } from 'react';
import { DINH_TIEN_DU_ASSETS } from './guWebpAssets';

export interface CanvasGuSceneProps {
  durationMs: number;
  reducedMotion: boolean;
}

interface Streak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  width: number;
}

interface JadeDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  diamond: boolean;
  phase: number;
  life: number;
  decay: number;
}

interface Portal {
  delay: number;
  span: number;
  maxR: number;
  lw: number;
  alpha: number;
}

export function DinhTienDuScene({ durationMs, reducedMotion }: CanvasGuSceneProps) {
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
    let streaks: Streak[] = [];
    let jadeDust: JadeDust[] = [];
    let portals: Portal[] = [];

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
      const cy = h * 0.44;
      streaks = [];
      const streakCount = Math.min(46, Math.max(24, Math.floor(w / 28)));
      for (let i = 0; i < streakCount; i++) {
        streaks.push({
          x: Math.random() * (w + 240) - 120,
          y: Math.random() * h,
          len: 36 + Math.random() * 95,
          speed: 0.9 + Math.random() * 2.2,
          alpha: 0.08 + Math.random() * 0.2,
          width: 0.8 + Math.random() * 1.4,
        });
      }

      jadeDust = [];
      const dustCount = Math.min(86, Math.max(48, Math.floor(w / 14)));
      for (let i = 0; i < dustCount; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const spreadX = (32 + Math.random() * Math.min(180, w * 0.34)) * side;
        jadeDust.push({
          x: cx + spreadX,
          y: cy + (Math.random() - 0.55) * 150,
          vx: (Math.random() - 0.5) * 0.65 + side * 0.25,
          vy: 0.55 + Math.random() * 1.35,
          size: 1.4 + Math.random() * 3.0,
          diamond: i % 3 === 0,
          phase: Math.random() * Math.PI * 2,
          life: Math.random(),
          decay: 0.28 + Math.random() * 0.42,
        });
      }

      portals = [
        { delay: 0.16, span: 0.48, maxR: Math.min(w, h) * 0.36, lw: 1.4, alpha: 0.36 },
        { delay: 0.42, span: 0.44, maxR: Math.min(w, h) * 0.48, lw: 1.6, alpha: 0.42 },
        { delay: 0.62, span: 0.36, maxR: Math.min(w, h) * 0.62, lw: 2.0, alpha: 0.52 },
      ];
    };

    const drawDiamond = (x: number, y: number, s: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.35);
      ctx.lineTo(s * 0.85, 0);
      ctx.lineTo(0, s * 1.35);
      ctx.lineTo(-s * 0.85, 0);
      ctx.closePath();
      ctx.fillStyle = `rgba(209, 250, 229, ${alpha.toFixed(3)})`;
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
      const cy = h * 0.44;
      const globalFade =
        progress < 0.12 ? progress / 0.12 : progress > 0.84 ? (1 - progress) / 0.16 : 1;
      const warpBoost =
        progress > 0.58 && progress < 0.86
          ? 1 + Math.sin(((progress - 0.58) / 0.28) * Math.PI) * 3.8
          : 1;

      ctx.clearRect(0, 0, w, h);

      ctx.lineCap = 'round';
      for (const st of streaks) {
        st.x -= st.speed * 0.72 * warpBoost;
        st.y += st.speed * 1.15 * warpBoost;
        if (st.y > h + 80 || st.x < -140) {
          st.x = Math.random() * (w + 260);
          st.y = -60 - Math.random() * 80;
        }
        const a = st.alpha * globalFade * (warpBoost > 1.2 ? 1.45 : 1);
        const dx = -st.len * 0.52 * (1 + (warpBoost - 1) * 0.35);
        const dy = st.len * 0.85 * (1 + (warpBoost - 1) * 0.35);
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(st.x + dx, st.y + dy);
        ctx.strokeStyle = `rgba(52, 211, 153, ${Math.min(0.65, a).toFixed(3)})`;
        ctx.lineWidth = st.width;
        ctx.stroke();
      }

      for (const pt of portals) {
        const t = (progress - pt.delay) / pt.span;
        if (t <= 0 || t >= 1) continue;
        const ease = 1 - Math.pow(1 - t, 3);
        const r = 34 + ease * pt.maxR;
        const a = Math.sin(t * Math.PI) * pt.alpha;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(110, 231, 183, ${a.toFixed(3)})`;
        ctx.lineWidth = pt.lw;
        ctx.stroke();
      }

      for (const d of jadeDust) {
        d.x += d.vx + Math.sin(elapsed * 2.6 + d.phase) * 0.25;
        d.y += d.vy * (warpBoost > 1.3 ? 1.6 : 1);
        d.life += d.decay * 0.016;
        if (d.life > 1) {
          d.life = 0;
          const side = Math.random() < 0.5 ? -1 : 1;
          d.x = cx + (28 + Math.random() * Math.min(165, w * 0.32)) * side;
          d.y = cy + (Math.random() - 0.6) * 120;
        }
        const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 7.5 + d.phase);
        const a = Math.sin(d.life * Math.PI) * 0.92 * twinkle * globalFade;
        if (a <= 0.02) continue;
        if (d.diamond) {
          drawDiamond(d.x, d.y, d.size, a);
        } else {
          const grad = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.size * 2.4);
          grad.addColorStop(0, `rgba(236, 253, 245, ${a.toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(52, 211, 153, ${(a * 0.65).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size * 2.4, 0, Math.PI * 2);
          ctx.fill();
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
      <div className="gu-dt-halo" aria-hidden="true" />
      <canvas ref={canvasRef} className="gu-dt-canvas" aria-hidden="true" />
      <div className="gu-dt-warp-flash" aria-hidden="true" />
      <div className="gu-dt-calligraphy" aria-hidden="true">
        定仙游
      </div>
      <div className="gu-dt-stage">
        <div className="gu-dt-rig" aria-hidden="true">
          <img className="gu-dt-wing gu-dt-wing-l" src={DINH_TIEN_DU_ASSETS.left} alt="" />
          <img className="gu-dt-wing gu-dt-wing-r" src={DINH_TIEN_DU_ASSETS.right} alt="" />
          <img className="gu-dt-body" src={DINH_TIEN_DU_ASSETS.body} alt="Định Tiên Du" />
        </div>
        <div className="gu-dt-caption">
          <div className="gu-dt-title">ĐỊNH TIÊN DU</div>
          <div className="gu-dt-sub">Một ý niệm vượt thiên sơn · Ba hơi thở qua vạn thủy</div>
        </div>
      </div>
    </>
  );
}

export default DinhTienDuScene;
