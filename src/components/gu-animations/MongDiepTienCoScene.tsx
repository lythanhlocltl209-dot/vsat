import { useEffect, useRef } from 'react';
import { MONG_DIEP_ASSETS } from './guWebpAssets';
import type { CanvasGuSceneProps } from './DinhTienDuScene';

interface DreamOrb {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  pink: boolean;
  alpha: number;
}

interface Stardust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  life: number;
  decay: number;
  pink: boolean;
}

interface Ripple {
  delay: number;
  span: number;
  maxR: number;
  lw: number;
  alpha: number;
}

export function MongDiepTienCoScene({ durationMs, reducedMotion }: CanvasGuSceneProps) {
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
    let orbs: DreamOrb[] = [];
    let stardust: Stardust[] = [];
    let ripples: Ripple[] = [];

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

      orbs = [];
      const orbCount = Math.min(26, Math.max(14, Math.floor(w / 46)));
      for (let i = 0; i < orbCount; i++) {
        orbs.push({
          x: Math.random() * w,
          y: h * (0.25 + Math.random() * 0.85),
          r: 6 + Math.random() * 18,
          vy: -(0.35 + Math.random() * 0.75),
          vx: (Math.random() - 0.5) * 0.45,
          phase: Math.random() * Math.PI * 2,
          pink: i % 2 === 0,
          alpha: 0.16 + Math.random() * 0.28,
        });
      }

      stardust = [];
      const dustCount = Math.min(80, Math.max(44, Math.floor(w / 15)));
      for (let i = 0; i < dustCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 24 + Math.random() * Math.min(240, w * 0.42);
        stardust.push({
          x: cx + Math.cos(angle) * dist,
          y: cy + Math.sin(angle) * dist * 0.75,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -(0.2 + Math.random() * 0.65),
          r: 1.0 + Math.random() * 2.4,
          phase: Math.random() * Math.PI * 2,
          life: Math.random(),
          decay: 0.22 + Math.random() * 0.34,
          pink: i % 3 === 0,
        });
      }

      ripples = [
        { delay: 0.16, span: 0.52, maxR: Math.min(w, h) * 0.4, lw: 1.3, alpha: 0.34 },
        { delay: 0.38, span: 0.5, maxR: Math.min(w, h) * 0.54, lw: 1.1, alpha: 0.28 },
        { delay: 0.58, span: 0.42, maxR: Math.min(w, h) * 0.64, lw: 0.9, alpha: 0.22 },
      ];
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
        progress < 0.13 ? progress / 0.13 : progress > 0.84 ? (1 - progress) / 0.16 : 1;

      ctx.clearRect(0, 0, w, h);

      for (const rp of ripples) {
        const t = (progress - rp.delay) / rp.span;
        if (t <= 0 || t >= 1) continue;
        const ease = 1 - Math.pow(1 - t, 3);
        const r = 34 + ease * rp.maxR;
        const a = Math.sin(t * Math.PI) * rp.alpha;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(216, 180, 254, ${a.toFixed(3)})`;
        ctx.lineWidth = rp.lw;
        ctx.stroke();
      }

      for (const o of orbs) {
        o.x += o.vx + Math.sin(elapsed * 1.4 + o.phase) * 0.32;
        o.y += o.vy;
        if (o.y < -40) {
          o.y = h + 30;
          o.x = Math.random() * w;
        }
        const a = o.alpha * globalFade;
        if (a <= 0.01) continue;
        const grad = ctx.createRadialGradient(
          o.x - o.r * 0.3,
          o.y - o.r * 0.3,
          o.r * 0.1,
          o.x,
          o.y,
          o.r
        );
        if (o.pink) {
          grad.addColorStop(0, `rgba(253, 242, 248, ${(a * 0.95).toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(244, 114, 182, ${(a * 0.38).toFixed(3)})`);
          grad.addColorStop(1, `rgba(192, 132, 252, ${(a * 0.05).toFixed(3)})`);
        } else {
          grad.addColorStop(0, `rgba(245, 243, 255, ${(a * 0.95).toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(192, 132, 252, ${(a * 0.4).toFixed(3)})`);
          grad.addColorStop(1, `rgba(129, 140, 248, ${(a * 0.05).toFixed(3)})`);
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(243, 232, 255, ${(a * 0.72).toFixed(3)})`;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }

      for (const p of stardust) {
        p.x += p.vx + Math.sin(elapsed * 2.1 + p.phase) * 0.24;
        p.y += p.vy;
        p.life += p.decay * 0.016;
        if (p.life > 1) {
          p.life = 0;
          p.x = cx + (Math.random() - 0.5) * Math.min(380, w * 0.65);
          p.y = cy + (Math.random() - 0.45) * 180;
        }
        const twinkle = 0.62 + 0.38 * Math.sin(elapsed * 6.5 + p.phase);
        const a = Math.sin(p.life * Math.PI) * 0.9 * twinkle * globalFade;
        if (a <= 0.02) continue;
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.5);
        grad.addColorStop(0, `rgba(255, 250, 255, ${a.toFixed(3)})`);
        grad.addColorStop(
          0.45,
          p.pink
            ? `rgba(244, 114, 182, ${(a * 0.6).toFixed(3)})`
            : `rgba(192, 132, 252, ${(a * 0.65).toFixed(3)})`
        );
        grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.5, 0, Math.PI * 2);
        ctx.fill();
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
      <div className="gu-md-halo" aria-hidden="true" />
      <canvas ref={canvasRef} className="gu-md-canvas" aria-hidden="true" />
      <div className="gu-md-calligraphy" aria-hidden="true">
        梦蝶仙蛊
      </div>
      <div className="gu-md-stage">
        <div className="gu-md-cluster" aria-hidden="true">
          <div className="gu-md-rig gu-md-echo-l">
            <img className="gu-md-wing gu-md-wing-l" src={MONG_DIEP_ASSETS.left} alt="" />
            <img className="gu-md-wing gu-md-wing-r" src={MONG_DIEP_ASSETS.right} alt="" />
            <img className="gu-md-body" src={MONG_DIEP_ASSETS.body} alt="" />
          </div>
          <div className="gu-md-rig gu-md-echo-r">
            <img className="gu-md-wing gu-md-wing-l" src={MONG_DIEP_ASSETS.left} alt="" />
            <img className="gu-md-wing gu-md-wing-r" src={MONG_DIEP_ASSETS.right} alt="" />
            <img className="gu-md-body" src={MONG_DIEP_ASSETS.body} alt="" />
          </div>
          <div className="gu-md-rig gu-md-main">
            <img className="gu-md-wing gu-md-wing-l" src={MONG_DIEP_ASSETS.left} alt="" />
            <img className="gu-md-wing gu-md-wing-r" src={MONG_DIEP_ASSETS.right} alt="" />
            <img className="gu-md-body" src={MONG_DIEP_ASSETS.body} alt="Mộng Điệp Tiên Cổ" />
          </div>
        </div>
        <div className="gu-md-caption">
          <div className="gu-md-title">MỘNG ĐIỆP TIÊN CỔ</div>
          <div className="gu-md-sub">
            Thăm dò mộng cảnh · Biết trước một bước, tránh vạn kiếp bất phục
          </div>
        </div>
      </div>
    </>
  );
}

export default MongDiepTienCoScene;
