"use client";

import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import SunkenSubTerminal from "@/components/SunkenSubTerminal";

interface MatrixTerminalOverlayProps {
  origin: { x: number; y: number };
  onClose: () => void;
}

/**
 * Full-screen Matrix Theme Takeover triggered via Circle-Pop from the Matrix Pill
 * or `boot SYSTEM-86?`. Renders live falling Matrix digital rain behind the
 * interactive 16-bit pixel SYSTEM-86 CRT terminal, with a Blue Pill exit button.
 */
export default function MatrixTerminalOverlay({
  origin,
  onClose,
}: MatrixTerminalOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const chars = "01アイウエオカキクケコサシスセソタチツテトナニヌネノSYSTEM86ISHWAR";
    const fontSize = 14;
    let cols = 0;
    let drops: number[] = [];

    const resize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(vw / fontSize);
      drops = Array.from({ length: cols }, () => Math.floor(Math.random() * -40));
    };

    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let lastTick = 0;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - lastTick < 48) return; // crisp ~20fps retro Matrix cadence
      lastTick = now;

      const vw = window.innerWidth;
      const vh = window.innerHeight;

      ctx.fillStyle = "rgba(2, 11, 6, 0.14)";
      ctx.fillRect(0, 0, vw, vh);

      ctx.font = `${fontSize}px 'JetBrains Mono', monospace`;
      for (let i = 0; i < cols; i++) {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        const x = i * fontSize;
        const y = drops[i] * fontSize;

        // Bright white-green lead glyph
        ctx.fillStyle = Math.random() > 0.85 ? "#D1FAE5" : "#39FF88";
        ctx.fillText(ch, x, y);

        if (y > vh && Math.random() > 0.97) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{
        clipPath: `circle(0px at ${origin.x}px ${origin.y}px)`,
      }}
      animate={{
        clipPath: `circle(155vmax at ${origin.x}px ${origin.y}px)`,
      }}
      exit={{
        clipPath: `circle(0px at ${origin.x}px ${origin.y}px)`,
      }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[70] bg-[#020B06] flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden"
    >
      {/* Live Falling Matrix Digital Rain Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 w-full h-full pointer-events-none opacity-65"
      />

      {/* Subtle Matrix CRT Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at center, transparent 30%, rgba(2, 11, 6, 0.88) 100%)",
        }}
      />

      {/* Top Matrix HUD Bar + Blue Pill Exit */}
      <div className="relative z-10 w-full max-w-2xl mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-[#04180D]/90 border-2 border-[#39FF88]/50 font-pixel text-[8px] text-[#39FF88] tracking-wider">
          <span className="w-2 h-2 bg-[#39FF88] animate-pulse" />
          <span>MATRIX LINK · ACTIVE</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#1D4ED8] hover:bg-[#2563EB] text-white border-2 border-[#93C5FD] font-pixel text-[8px] shadow-[3px_3px_0_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
        >
          <span className="w-2.5 h-1.5 bg-[#93C5FD] inline-block" />
          <span>BLUE PILL · EXIT (ESC)</span>
        </button>
      </div>

      {/* Centered 16-Bit Pixel SYSTEM-86 CRT Terminal */}
      <div className="relative z-10 w-full max-w-2xl">
        <SunkenSubTerminal />
      </div>
    </motion.div>
  );
}
