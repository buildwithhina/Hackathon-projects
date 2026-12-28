"use client";

import { useEffect, useRef } from "react";

type NodePoint = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  filled: boolean; // true = Swiss Red dot, false = hollow ink circle
  r: number;
};

const K_NEAREST = 5;
const MAX_CONNECT_DIST = 260;

/**
 * Lightweight, Swiss Minimal interactive KNN constellation background.
 * - Solid Swiss Red (#E10600) nodes & hollow ink (#0A0A0A) circles drift gently.
 * - Moving the cursor shows a subtle ring and dashed lines to the 5 nearest nodes.
 * - Respects prefers-reduced-motion and pauses when tab is hidden.
 */
export function InteractiveCanvasBg() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let running = !document.hidden;

    const pointer = { x: -9999, y: -9999, active: false };
    let nodes: NodePoint[] = [];

    function resize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Scale node count gently with viewport size (keeps low-end devices light)
      const count = Math.min(72, Math.max(28, Math.round((width * height) / 24000)));
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: reducedMotion ? 0 : (Math.random() - 0.5) * 0.28,
        vy: reducedMotion ? 0 : (Math.random() - 0.5) * 0.28,
        filled: i % 2 === 0,
        r: i % 2 === 0 ? 3 + Math.random() * 1.4 : 3.4 + Math.random() * 1.2,
      }));
    }

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      // Move nodes slowly
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -10) n.x = width + 10;
        if (n.x > width + 10) n.x = -10;
        if (n.y < -10) n.y = height + 10;
        if (n.y > height + 10) n.y = -10;
      }

      // Compute nearest K nodes to cursor when active
      let nearest: Array<{ node: NodePoint; dist: number }> = [];
      let accentVotes = 0;

      if (pointer.active) {
        nearest = nodes
          .map((node) => ({
            node,
            dist: Math.hypot(node.x - pointer.x, node.y - pointer.y),
          }))
          .filter((item) => item.dist <= MAX_CONNECT_DIST)
          .sort((a, b) => a.dist - b.dist)
          .slice(0, K_NEAREST);

        accentVotes = nearest.filter((item) => item.node.filled).length;
        const majorityRed = accentVotes >= Math.ceil(nearest.length / 2);
        const lineColor = majorityRed
          ? "rgba(225, 6, 0, 0.35)"
          : "rgba(10, 10, 10, 0.28)";

        // Radar ring around cursor
        if (nearest.length > 0) {
          const ringRadius = Math.max(
            42,
            nearest[nearest.length - 1].dist + 12
          );
          ctx.beginPath();
          ctx.arc(pointer.x, pointer.y, ringRadius, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(10, 10, 10, 0.08)";
          ctx.lineWidth = 1;
          ctx.setLineDash([]);
          ctx.stroke();

          // Dashed lines to K nearest points
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = lineColor;
          ctx.lineWidth = 1;
          for (const item of nearest) {
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(item.node.x, item.node.y);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Cursor center marker
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 9, 0, Math.PI * 2);
        ctx.strokeStyle = majorityRed
          ? "rgba(225, 6, 0, 0.45)"
          : "rgba(10, 10, 10, 0.3)";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = majorityRed ? "#E10600" : "#0A0A0A";
        ctx.fill();
      }

      const nearestSet = new Set(nearest.map((i) => i.node));

      // Draw all nodes
      for (const n of nodes) {
        const isHighlighted = nearestSet.has(n);
        ctx.beginPath();
        ctx.arc(n.x, n.y, isHighlighted ? n.r + 1.2 : n.r, 0, Math.PI * 2);

        if (n.filled) {
          ctx.fillStyle = isHighlighted
            ? "rgba(225, 6, 0, 0.85)"
            : "rgba(225, 6, 0, 0.32)";
          ctx.fill();
        } else {
          ctx.strokeStyle = isHighlighted
            ? "rgba(10, 10, 10, 0.72)"
            : "rgba(10, 10, 10, 0.25)";
          ctx.lineWidth = isHighlighted ? 1.5 : 1.1;
          ctx.stroke();
        }
      }

      if (running) {
        rafId = window.requestAnimationFrame(draw);
      }
    }

    function onPointerMove(e: PointerEvent) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function onVisibilityChange() {
      running = !document.hidden;
      if (running) {
        rafId = window.requestAnimationFrame(draw);
      } else {
        window.cancelAnimationFrame(rafId);
      }
    }

    resize();
    rafId = window.requestAnimationFrame(draw);

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
