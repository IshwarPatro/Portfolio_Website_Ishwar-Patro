"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

export type SingularityPhase = "idle" | "collapsing" | "whitehole" | "bigbang";

interface SingularityOverlayProps {
  phase: SingularityPhase;
  onTriggerBigBang: () => void;
}

const REBUILD_FRAMES = [
  "FRAME 01/04 · SPACETIME WIREFRAME LATTICE",
  "FRAME 02/04 · CONDENSING TERRAIN LAYERS",
  "FRAME 03/04 · RESTORING PIXEL ATLAS",
  "FRAME 04/04 · UNIVERSE RECONSTRUCTED",
];

/**
 * Interactive Interstellar Singularity Sequence (100% canvas-driven 16-bit gravitational physics):
 * 1. `collapsing`: Swirling pixel Gargantua accretion disk + DOM-color pixel fragments spiraling inward
 *    into the black hole while the page physically warps and gets pulled into the event horizon!
 * 2. `whitehole`: Relativistic 16-bit White Hole in deep void with bright vertical polar plasma jets,
 *    counter-rotating inverse accretion rings, and an orbiting time crystal — clickable to trigger Big Bang!
 * 3. `bigbang`: Expanding white/gold shockwave + wireframe pixel grid rebuilding the website frame-by-frame!
 */
export default function SingularityOverlay({
  phase,
  onTriggerBigBang,
}: SingularityOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (phase !== "bigbang") {
      setFrameIdx(0);
      return;
    }
    const timers = [
      setTimeout(() => setFrameIdx(1), 320),
      setTimeout(() => setFrameIdx(2), 680),
      setTimeout(() => setFrameIdx(3), 1040),
    ];
    return () => timers.forEach(clearTimeout);
  }, [phase]);

  useEffect(() => {
    if (phase === "idle") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    const resize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
    };
    resize();
    window.addEventListener("resize", resize);

    // Debris particles representing torn-off UI blocks, desert ochre, ocean cyan, and gold accretion plasma
    const palette = ["#F8FAFC", "#F59E0B", "#EA580C", "#38BDF8", "#FDE68A", "#C28546"];
    const shards = Array.from({ length: 220 }, () => ({
      ang: Math.random() * Math.PI * 2,
      dist: 60 + Math.random() * Math.max(vw, vh) * 0.62,
      speed: 180 + Math.random() * 280,
      w: Math.random() > 0.7 ? 8 : Math.random() > 0.4 ? 5 : 3,
      h: Math.random() > 0.7 ? 5 : 3,
      color: palette[Math.floor(Math.random() * palette.length)],
    }));

    // Polar jet particles for the White Hole
    const jets = Array.from({ length: 90 }, (_, i) => ({
      dir: i % 2 === 0 ? -1 : 1,
      y: Math.random() * 260,
      vx: (Math.random() - 0.5) * 18,
      vy: 160 + Math.random() * 190,
      size: Math.random() > 0.5 ? 4 : 2,
    }));

    let raf = 0;
    let last: number | null = null;
    let elapsed = 0;

    const render = (now: number) => {
      if (last === null) last = now;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      elapsed += dt;

      ctx.clearRect(0, 0, vw, vh);
      const cx = vw / 2;
      const cy = vh / 2;

      if (phase === "collapsing") {
        // Darkening gravitational funnel + pixel accretion disk
        const holeR = Math.min(92, 34 + elapsed * 46);

        // Swirling torn UI pixel shards spiraling inward
        for (const p of shards) {
          const pull = 1 + 140 / Math.max(30, p.dist);
          p.ang += dt * 3.1 * pull;
          p.dist -= p.speed * dt * 1.15;
          if (p.dist < holeR * 0.5) {
            p.dist = Math.max(vw, vh) * 0.62;
          }
          const x = cx + Math.cos(p.ang) * p.dist;
          const y = cy + Math.sin(p.ang) * p.dist * 0.85;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(x), Math.round(y), p.w, p.h);
        }

        // Pixelated golden-amber Gargantua gravitational-lensing halo (drawn behind & around horizon)
        for (let a = 0; a < Math.PI * 2; a += 0.05) {
          const rx = Math.cos(a) * (holeR + 48);
          const ry = Math.sin(a) * (holeR * 0.42);
          ctx.fillStyle = a < Math.PI ? "#FDE68A" : "#EA580C";
          ctx.fillRect(Math.round(cx + rx), Math.round(cy + ry), 6, 4);
        }
        for (let a = 0; a < Math.PI * 2; a += 0.07) {
          const rx = Math.cos(a) * (holeR + 12);
          const ry = Math.sin(a) * (holeR + 12);
          ctx.fillStyle = "#F59E0B";
          ctx.fillRect(Math.round(cx + rx), Math.round(cy + ry), 4, 4);
        }

        // Pitch-black Event Horizon pixel core + photon rim
        const safeHoleR = Math.max(1, holeR);
        ctx.fillStyle = "#F59E0B";
        ctx.beginPath();
        ctx.arc(cx, cy, safeHoleR + 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#020307";
        ctx.beginPath();
        ctx.arc(cx, cy, safeHoleR, 0, Math.PI * 2);
        ctx.fill();
      } else if (phase === "whitehole") {
        // Counter-rotating relativistic White Hole ejection particles
        for (const p of shards) {
          p.ang -= dt * 1.4;
          p.dist += dt * (90 + (p.dist < 140 ? 110 : 40));
          if (p.dist > Math.max(vw, vh) * 0.62) {
            p.dist = 36 + Math.random() * 24;
          }
          const x = cx + Math.cos(p.ang) * p.dist;
          const y = cy + Math.sin(p.ang) * p.dist;
          ctx.fillStyle = Math.random() > 0.4 ? "#E0F2FE" : "#FDE68A";
          ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
        }

        // Twin vertical relativistic polar plasma jets shooting up & down!
        for (const j of jets) {
          j.y += j.vy * dt;
          if (j.y > vh * 0.48) j.y = 32;
          const spread = (j.y / (vh * 0.5)) * 18;
          const jx = cx + (j.vx / 18) * spread;
          const jy = cy + j.dir * j.y;
          ctx.fillStyle = j.y < 140 ? "#FFFFFF" : "#38BDF8";
          ctx.fillRect(Math.round(jx), Math.round(jy), j.size, j.size * 2);
        }

        // Horizontal inverse white-gold accretion beam
        for (let a = 0; a < Math.PI * 2; a += 0.08) {
          const rx = Math.cos(a + elapsed * 2) * 96;
          const ry = Math.sin(a + elapsed * 2) * 20;
          ctx.fillStyle = "#BAE6FD";
          ctx.fillRect(Math.round(cx + rx), Math.round(cy + ry), 5, 3);
        }

        // Outer electric-cyan halo + pure radiant White Hole core
        const haloR = Math.max(1, 58 + Math.sin(elapsed * 5) * 4);
        ctx.fillStyle = "rgba(186, 230, 253, 0.35)";
        ctx.beginPath();
        ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(cx, cy, 42, 0, Math.PI * 2);
        ctx.fill();
      } else if (phase === "bigbang") {
        // Explosive Big Bang shockwave + golden pixel sparks flying outward
        for (const p of shards) {
          p.dist += p.speed * dt * 3.4;
          const x = cx + Math.cos(p.ang) * p.dist;
          const y = cy + Math.sin(p.ang) * p.dist;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(x), Math.round(y), p.w, p.h);
        }

        const ringR = Math.max(1, elapsed * Math.max(vw, vh) * 0.95);
        ctx.strokeStyle = "#FDE68A";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [phase]);

  if (phase === "idle") return null;

  return (
    <div
      className={`fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden transition-colors duration-500 ${
        phase === "whitehole"
          ? "bg-[#02040B]"
          : phase === "collapsing"
          ? "bg-[#02040B]/35"
          : "bg-[#02040B]/45 pointer-events-none"
      }`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 w-full h-full pointer-events-none"
      />

      {phase === "collapsing" && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 mt-56 px-4 py-2 bg-[#04060C]/90 border-2 border-amber-400 font-pixel text-[8.5px] sm:text-[9px] text-amber-300 tracking-wider"
        >
          GRAVITATIONAL COLLAPSE · ABSORBING UNIVERSE...
        </motion.div>
      )}

      {phase === "whitehole" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 flex flex-col items-center mt-24"
        >
          {/* Invisible hit target directly over the radiant canvas White Hole */}
          <button
            type="button"
            onClick={onTriggerBigBang}
            aria-label="Click White Hole to trigger Big Bang and rebuild website"
            className="w-36 h-36 rounded-full cursor-pointer focus:outline-none hover:scale-110 transition-transform -mt-20"
          />

          <div className="mt-8 flex flex-col items-center gap-2.5 text-center px-4 bg-[#02040B]/80 py-3 border border-sky-300/30">
            <div className="font-pixel text-[10px] sm:text-xs text-sky-200 tracking-widest drop-shadow">
              WHITE HOLE SINGULARITY
            </div>
            <button
              type="button"
              onClick={onTriggerBigBang}
              className="px-5 py-2.5 bg-[#FFFDF7] hover:bg-amber-200 text-[#05070C] border-2 border-sky-300 font-pixel text-[9px] shadow-[4px_4px_0_#38BDF8] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
            >
              TRIGGER BIG BANG · REBUILD
            </button>
          </div>
        </motion.div>
      )}

      {phase === "bigbang" && (
        <>
          <motion.div
            initial={{ opacity: 1, scale: 0.25 }}
            animate={{ opacity: [1, 0.75, 0], scale: [0.25, 2.5, 4.5] }}
            transition={{ duration: 0.75, ease: "easeOut" }}
            className="fixed inset-0 bg-white rounded-full pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none opacity-45"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(56,189,248,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.4) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />
          <div className="relative z-20 px-4 py-2.5 bg-[#040812]/95 border-2 border-[#38BDF8] font-pixel text-[9px] sm:text-[10px] text-[#38BDF8] shadow-[4px_4px_0_#000000]">
            {REBUILD_FRAMES[frameIdx]}
          </div>
        </>
      )}
    </div>
  );
}
