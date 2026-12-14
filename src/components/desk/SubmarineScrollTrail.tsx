"use client";

import React, { useEffect, useRef, useState } from "react";

interface TrailPt {
  x: number;
  y: number;
  u: number; // normalized scroll-weight [0..1] so vertical legs stay centered in viewport & horizontal crossings glide smoothly
}

interface BubblePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  size: number;
}

/**
 * Clean, zero-collision 16-bit Pixel Submarine (/pixel-sub.png) weaving in a
 * rounded-corner zig-zag path around every section of the page (inspired by yl0.me):
 * - Dynamically anchors left & right lanes to the real DOM section rects (100% inside viewport at 100% zoom)
 * - Crosses horizontally ONLY through the clean whitespace gaps between sections (never over cards or text)
 * - Uses weighted scroll mapping (1.0/px vertical, 0.12/px horizontal) so the submarine stays in view
 *   in every section AND smoothly glides across the screen between sections (both down & up!)
 * - Flips nose direction cleanly when moving Left vs. Right
 */
export default function SubmarineScrollTrail() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const subBtnRef = useRef<HTMLButtonElement | null>(null);
  const pingUntilRef = useRef(0);
  const [shout, setShout] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const subImg = new Image();
    subImg.src = "/pixel-sub.png";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let pts: TrailPt[] = [];
    let checkpoints: number[] = [];

    const buildRoundedZigZag = (waypoints: { x: number; y: number }[], radius: number): TrailPt[] => {
      if (waypoints.length < 2) return [];

      // First generate a dense raw polyline with quadratic rounded corners
      const raw: { x: number; y: number }[] = [waypoints[0]];

      for (let i = 1; i < waypoints.length - 1; i++) {
        const prev = waypoints[i - 1];
        const curr = waypoints[i];
        const next = waypoints[i + 1];

        const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
        const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
        const r = Math.min(radius, d1 * 0.4, d2 * 0.4);

        const pBefore = {
          x: curr.x - ((curr.x - prev.x) / (d1 || 1)) * r,
          y: curr.y - ((curr.y - prev.y) / (d1 || 1)) * r,
        };
        const pAfter = {
          x: curr.x + ((next.x - curr.x) / (d2 || 1)) * r,
          y: curr.y + ((next.y - curr.y) / (d2 || 1)) * r,
        };

        // Straight segment up to corner start
        const last = raw[raw.length - 1];
        const segLen = Math.hypot(pBefore.x - last.x, pBefore.y - last.y);
        const steps = Math.max(1, Math.round(segLen / 2));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          raw.push({
            x: last.x + (pBefore.x - last.x) * t,
            y: last.y + (pBefore.y - last.y) * t,
          });
        }

        // Quadratic curve around corner
        const arcSteps = Math.max(8, Math.round((r * 1.6) / 2));
        for (let s = 1; s <= arcSteps; s++) {
          const t = s / arcSteps;
          const omt = 1 - t;
          raw.push({
            x: omt * omt * pBefore.x + 2 * omt * t * curr.x + t * t * pAfter.x,
            y: omt * omt * pBefore.y + 2 * omt * t * curr.y + t * t * pAfter.y,
          });
        }
      }

      // Final straight leg to end
      const endPt = waypoints[waypoints.length - 1];
      const last = raw[raw.length - 1];
      const finalLen = Math.hypot(endPt.x - last.x, endPt.y - last.y);
      const finalSteps = Math.max(1, Math.round(finalLen / 2));
      for (let s = 1; s <= finalSteps; s++) {
        const t = s / finalSteps;
        raw.push({
          x: last.x + (endPt.x - last.x) * t,
          y: last.y + (endPt.y - last.y) * t,
        });
      }

      // Compute weighted cumulative scroll progress `u`:
      // vertical movement weighs 1.0/px, horizontal crossing weighs 0.12/px
      // so the submarine stays vertically centered in every section while gliding smoothly across gaps!
      const out: TrailPt[] = [];
      let cumU = 0;
      for (let i = 0; i < raw.length; i++) {
        if (i > 0) {
          const dx = Math.abs(raw[i].x - raw[i - 1].x);
          const dy = Math.abs(raw[i].y - raw[i - 1].y);
          cumU += dy * 1.0 + dx * 0.12;
        }
        out.push({ x: raw[i].x, y: raw[i].y, u: cumU });
      }
      const totalU = cumU || 1;
      for (let i = 0; i < out.length; i++) {
        out[i].u /= totalU;
      }
      return out;
    };

    const buildTrail = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      if (vw < 768) {
        pts = [];
        checkpoints = [];
        return;
      }

      const scrollY = window.scrollY;
      const docH = Math.max(document.documentElement.scrollHeight, vh * 1.5);

      const getTop = (id: string, fallback: number) => {
        const el = document.getElementById(id);
        return el ? Math.round(el.getBoundingClientRect().top + scrollY) : fallback;
      };

      const projectsEl = document.getElementById("projects");
      const projectsRect = projectsEl?.getBoundingClientRect();

      // Dynamically fit left & right lanes 100% inside the viewport while hugging centered sections cleanly
      const leftX = projectsRect
        ? Math.max(26, Math.round(projectsRect.left - 18))
        : 28;
      const rightX = projectsRect
        ? Math.min(vw - 26, Math.round(projectsRect.right + 18))
        : vw - 28;

      const projectsTop = getTop("projects", Math.round(docH * 0.25));
      const expTop = getTop("experience", Math.round(docH * 0.56));
      const eduTop = getTop("education", Math.round(docH * 0.78));
      const contactTop = getTop("contact", Math.round(docH * 0.88));

      const startY = Math.min(350, Math.max(250, Math.round(vh * 0.42)));
      // Clean whitespace gaps between sections (below dividers, above headings)
      const gap1Y = Math.max(startY + 140, projectsTop + 26);
      const gap2Y = Math.max(gap1Y + 200, expTop + 14);
      const gap3Y = Math.max(gap2Y + 200, eduTop + 14);
      const gap4Y = Math.max(gap3Y + 160, contactTop + 16);
      const endY = Math.max(gap4Y + 110, docH - 115);

      const waypoints = [
        { x: rightX, y: startY },
        { x: rightX, y: gap1Y },
        { x: leftX, y: gap1Y },
        { x: leftX, y: gap2Y },
        { x: rightX, y: gap2Y },
        { x: rightX, y: gap3Y },
        { x: leftX, y: gap3Y },
        { x: leftX, y: gap4Y },
        { x: rightX, y: gap4Y },
        { x: rightX, y: endY },
      ];

      pts = buildRoundedZigZag(waypoints, 34);

      // Place subtle pixel 'X' depth checkpoints at the midpoints of the horizontal crossings
      const findNearestTo = (tx: number, ty: number) => {
        let best = 0;
        let bestD = Infinity;
        for (let i = 0; i < pts.length; i++) {
          const d = Math.hypot(pts[i].x - tx, pts[i].y - ty);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
        return best;
      };
      const midX = (leftX + rightX) / 2;
      checkpoints = [
        findNearestTo(midX, gap1Y),
        findNearestTo(midX, gap2Y),
        findNearestTo(midX, gap3Y),
      ];
    };

    buildTrail();
    const ro = new ResizeObserver(() => buildTrail());
    ro.observe(document.body);
    window.addEventListener("resize", buildTrail, { passive: true });
    window.visualViewport?.addEventListener("resize", buildTrail);

    let curIdx = 0;
    let facing = -1; // -1 = left, 1 = right
    let bubbles: BubblePuff[] = [];
    let lastTime = performance.now();
    let elapsed = 0;
    let raf = 0;

    const findIdxForU = (targetU: number) => {
      let lo = 0;
      let hi = pts.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (pts[mid].u < targetU) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, vw, vh);
      ctx.imageSmoothingEnabled = false;

      if (pts.length < 10) {
        if (subBtnRef.current) subBtnRef.current.style.pointerEvents = "none";
        raf = requestAnimationFrame(render);
        return;
      }

      const scrollY = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const scrollProg = Math.max(0, Math.min(1, scrollY / maxScroll));

      const targetIdx = findIdxForU(scrollProg);
      const diff = targetIdx - curIdx;
      const absDiff = Math.abs(diff);

      if (reduced) {
        curIdx = targetIdx;
      } else {
        const ease = 1 - Math.exp(-dt * 8.5);
        curIdx += diff * ease;
      }

      const idx = Math.max(0, Math.min(pts.length - 1, Math.round(curIdx)));
      const subPt = pts[idx];
      const subScreenY = subPt.y - scrollY;
      const isDark = document.documentElement.dataset.theme === "dark";

      // Compute tangent direction so the submarine nose faces Left or Right naturally
      const lookStep = diff >= 0 ? 6 : -6;
      const aheadPt = pts[Math.max(0, Math.min(pts.length - 1, idx + lookStep))];
      const tx = aheadPt.x - subPt.x;
      const ty = aheadPt.y - subPt.y;
      if (Math.abs(tx) > 1.5) {
        facing = tx >= 0 ? 1 : -1;
      }

      // 1. Crisp 1.5x1.5px pixel dashes ONLY ahead of the submarine (trail disappears as it passes!)
      ctx.fillStyle = isDark ? "rgba(148, 163, 184, 0.42)" : "rgba(138, 144, 174, 0.65)";
      for (let i = idx + 8; i < pts.length; i += 2) {
        const pt = pts[i];
        const sy = pt.y - scrollY;
        if (sy < -16 || sy > vh + 16) continue;
        if (i % 6 < 3) {
          ctx.fillRect(Math.round(pt.x), Math.round(sy), 1.5, 1.5);
        }
      }

      // 2. Subtle pixel 'X' depth checkpoints ahead on the trail
      ctx.fillStyle = isDark ? "#38BDF8" : "#0E7490";
      checkpoints.forEach((ci) => {
        if (ci <= idx || ci >= pts.length) return;
        const cp = pts[ci];
        const sy = cp.y - scrollY;
        if (sy < -16 || sy > vh + 16) return;
        const cx = Math.round(cp.x);
        const cy = Math.round(sy);
        [-3, -1.5, 0, 1.5, 3].forEach((k) => {
          ctx.fillRect(cx + k, cy + k, 1.5, 1.5);
          ctx.fillRect(cx + k, cy - k, 1.5, 1.5);
        });
      });

      // 3. Rising pixel bubbles while moving along the path
      if (!reduced && absDiff > 4 && Math.random() < 0.35) {
        bubbles.push({
          x: subPt.x - facing * 12 + (Math.random() - 0.5) * 4,
          y: subPt.y + (Math.random() - 0.5) * 6,
          vx: -facing * (8 + Math.random() * 8),
          vy: -16 - Math.random() * 12,
          age: 0,
          maxAge: 0.6 + Math.random() * 0.3,
          size: 2,
        });
      }

      bubbles = bubbles.filter((b) => {
        b.age += dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const sy = b.y - scrollY;
        if (b.age >= b.maxAge) return false;
        const alpha = 1 - b.age / b.maxAge;
        ctx.fillStyle = isDark
          ? `rgba(125, 211, 252, ${alpha * 0.8})`
          : `rgba(14, 116, 144, ${alpha * 0.6})`;
        ctx.fillRect(Math.round(b.x), Math.round(sy), b.size, b.size);
        return true;
      });

      // 4. Sonar ping ring on click
      if (now < pingUntilRef.current) {
        const pT = 1 - (pingUntilRef.current - now) / 1400;
        const r = 10 + pT * 34;
        ctx.strokeStyle = `rgba(14, 116, 144, ${(1 - pT) * 0.85})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(Math.round(subPt.x), Math.round(subScreenY), r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 5. Draw exact compact 30px pixel submarine sprite (/pixel-sub.png) facing travel direction
      const idleBob = Math.sin(elapsed * 3.0) * 1.8;
      const isHorizontal = Math.abs(tx) > Math.abs(ty);
      const diveTilt = isHorizontal ? 0 : Math.max(-0.22, Math.min(0.22, ty * 0.015));

      if (subImg.complete && subImg.naturalWidth > 0) {
        const drawW = 30;
        const drawH = Math.round((subImg.naturalHeight / subImg.naturalWidth) * drawW);
        ctx.save();
        ctx.translate(Math.round(subPt.x), Math.round(subScreenY + idleBob));
        ctx.scale(facing, 1);
        ctx.rotate(diveTilt);
        ctx.drawImage(subImg, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      }

      if (subBtnRef.current) {
        const onScreen = subScreenY > 20 && subScreenY < vh - 20;
        subBtnRef.current.style.pointerEvents = onScreen ? "auto" : "none";
        subBtnRef.current.style.transform = `translate3d(${Math.round(subPt.x - 18)}px, ${Math.round(
          subScreenY - 14
        )}px, 0)`;
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", buildTrail);
      window.visualViewport?.removeEventListener("resize", buildTrail);
    };
  }, []);

  const handleSubClick = () => {
    pingUntilRef.current = performance.now() + 1400;
    const lines = ["Sonar ping: all clear!", "Diving deep!", "Check SYSTEM-86 below!"];
    setShout(lines[Math.floor(Math.random() * lines.length)]);
    setTimeout(() => setShout(null), 2100);
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="hidden md:block fixed inset-0 w-full h-full z-20 pointer-events-none"
      />
      <button
        ref={subBtnRef}
        type="button"
        onClick={handleSubClick}
        aria-label="Ping pixel submarine"
        title="Click to send sonar ping!"
        style={{ pointerEvents: "none" }}
        className="hidden md:block fixed top-0 left-0 z-30 w-9 h-7 cursor-pointer focus:outline-none"
      >
        {shout && (
          <span className="pointer-events-none absolute -top-9 right-0 whitespace-nowrap px-2.5 py-1 rounded-lg bg-[#09090B] text-white font-mono-code text-[10px] shadow-lg border border-white/15">
            {shout}
          </span>
        )}
      </button>
    </>
  );
}
