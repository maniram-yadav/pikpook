'use client';

import { useEffect, useRef } from 'react';

interface NetworkDiagramProps {
  nodes: string[];
  /** Clockwise rotation speed in degrees per second. Defaults to a slow drift; pass 0 to disable. */
  rotationSpeed?: number;
}

const ACCENT = '#4c6ef5';
const INK = '#0f172a';
const MUTED = '#94a3b8';
const LINE = '#cbd5e1';

export function NetworkDiagram({ nodes, rotationSpeed = 3 }: NetworkDiagramProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rotationRadPerMs = (rotationSpeed * Math.PI) / 180 / 1000;
    let raf = 0;
    let layout = { cx: 0, cy: 0, r: 0 };
    let baseNodes: { baseAngle: number; label: string; phase: number }[] = [];

    function computeLayout() {
      if (!canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout = { cx: w / 2, cy: h / 2, r: Math.min(w, h) * 0.36 };
      baseNodes = nodes.map((label, i) => ({
        baseAngle: (i / nodes.length) * Math.PI * 2 - Math.PI / 2,
        label,
        phase: Math.random(),
      }));
    }

    function draw(t: number) {
      if (!canvas || !ctx) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const rotation = reduceMotion ? 0 : t * rotationRadPerMs;
      const hub = { x: layout.cx, y: layout.cy };
      const points = baseNodes.map((n) => {
        const angle = n.baseAngle + rotation;
        return {
          x: hub.x + Math.cos(angle) * layout.r,
          y: hub.y + Math.sin(angle) * layout.r,
          label: n.label,
          phase: n.phase,
        };
      });

      points.forEach((n) => {
        ctx.beginPath();
        ctx.moveTo(hub.x, hub.y);
        ctx.lineTo(n.x, n.y);
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      points.forEach((n) => {
        const speed = reduceMotion ? 0 : 0.00035;
        const p = reduceMotion ? 0.5 : (t * speed + n.phase) % 1;
        const px = hub.x + (n.x - hub.x) * p;
        const py = hub.y + (n.y - hub.y) * p;
        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = ACCENT;
        ctx.fill();
      });

      ctx.beginPath();
      ctx.arc(hub.x, hub.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = ACCENT;
      ctx.fill();
      ctx.font = '600 13px ui-monospace, monospace';
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'center';
      
      ctx.strokeStyle = '#ffffff'; 
      ctx.lineWidth = 5; // Controls how far the "shadow" expands
      ctx.strokeText('Skills Network', hub.x, hub.y + 22);

      ctx.fillStyle = 'blue'; 
      ctx.fillText('Skills Network', hub.x, hub.y + 22);

        points.forEach((n) => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = ACCENT;
        ctx.stroke();
       
        ctx.font = '600 11px ui-monospace, monospace';
        const dy = n.y < hub.y ? -12 : 18;

        // 1. Draw a thick background outline
        ctx.strokeStyle = '#ffffff'; 
        ctx.lineWidth = 5; // Controls how far the "shadow" expands
        ctx.strokeText(n.label, n.x, n.y + dy);

        // 2. Fill the text over the outline
        ctx.fillStyle = '#111111';
        ctx.fillText(n.label, n.x, n.y + dy);

       
        ctx.shadowBlur = 0; 
      });

      if (!reduceMotion) raf = requestAnimationFrame(draw);
    }

    computeLayout();
    raf = requestAnimationFrame(draw);
    if (reduceMotion) draw(0);

    window.addEventListener('resize', computeLayout);
    return () => {
      window.removeEventListener('resize', computeLayout);
      cancelAnimationFrame(raf);
    };
  }, [nodes, rotationSpeed]);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}
