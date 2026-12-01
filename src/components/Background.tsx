"use client";

import { useEffect, useRef } from "react";

/**
 * Ambient command-center backdrop: drifting glow orbs, a faint grid,
 * and a live particle field on canvas. Pure decoration, GPU-light.
 */
export function Background() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    type P = { x: number; y: number; vx: number; vy: number; r: number; a: number };
    let particles: P[] = [];

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(90, Math.floor((w * h) / 22000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.6 + 0.4,
        a: Math.random() * 0.5 + 0.1,
      }));
    };

    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      // links
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 120 * 120) {
            const o = (1 - Math.sqrt(d2) / 120) * 0.12;
            ctx.strokeStyle = `rgba(139,92,246,${o})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(196,181,253,${p.a})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };

    resize();
    tick();
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* drifting glow orbs */}
      <div
        className="animate-float-slow absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full opacity-50 blur-[120px]"
        style={{ background: "radial-gradient(circle, rgba(124,58,237,0.55), transparent 65%)" }}
      />
      <div
        className="animate-float-slow absolute -right-32 top-1/3 h-[28rem] w-[28rem] rounded-full opacity-40 blur-[120px]"
        style={{
          background: "radial-gradient(circle, rgba(34,211,238,0.32), transparent 65%)",
          animationDelay: "-4s",
        }}
      />
      <div
        className="animate-float-slow absolute bottom-[-12rem] left-1/3 h-[30rem] w-[30rem] rounded-full opacity-40 blur-[130px]"
        style={{
          background: "radial-gradient(circle, rgba(139,92,246,0.5), transparent 65%)",
          animationDelay: "-7s",
        }}
      />
      <div className="grid-backdrop absolute inset-0 opacity-60" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
