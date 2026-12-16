"use client";

import React, { useEffect, useRef, useState } from "react";

interface TrailPt {
  x: number;
  y: number;
  u: number;
}

interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  size: number;
  realm: RealmKind;
}

type RealmKind = "ocean" | "dune" | "foundation" | "interstellar";

/**
 * Draws a crisp 16-bit Pixel Ornithopter (Dune) directly onto the 2D canvas
 * with animated flapping dragonfly wings!
 */
function drawPixelOrnithopter(ctx: CanvasRenderingContext2D, wingPhase: number) {
  const s = 2; // 2px pixel scale -> ~32px wide
  const px = (gx: number, gy: number, gw: number, gh: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(gx * s), Math.round(gy * s), Math.round(gw * s), Math.round(gh * s));
  };

  const flapY = Math.sin(wingPhase) > 0 ? -1 : 1;

  // Flapping upper/lower translucent dragonfly wings
  px(-6, -4 + flapY, 7, 1, "#151922");
  px(-5, -3 + flapY, 5, 1, "#CBD5E1");
  px(-1, -5 - flapY, 7, 1, "#151922");
  px(0, -4 - flapY, 5, 1, "#E2E8F0");

  // Tail boom
  px(-8, 0, 5, 2, "#151922");
  px(-7, 0, 4, 1, "#64748B");

  // Main fuselage
  px(-3, -2, 9, 5, "#151922");
  px(-2, -1, 7, 3, "#94A3B8");
  // Desert amber stripe
  px(-1, 1, 5, 1, "#D97706");
  // Cockpit canopy (sky cyan)
  px(2, -1, 3, 2, "#38BDF8");
  px(3, -1, 1, 1, "#E0F2FE");
  // Nose & landing skids
  px(6, 0, 2, 2, "#151922");
  px(-1, 3, 5, 1, "#151922");
}

/**
 * Draws an authentic 16-bit Foundation Vertical Singularity-Ring Jump Ship!
 */
function drawPixelJumpShip(ctx: CanvasRenderingContext2D, pulse: boolean) {
  const s = 2;
  const px = (gx: number, gy: number, gw: number, gh: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(gx * s), Math.round(gy * s), Math.round(gw * s), Math.round(gh * s));
  };

  // Vertical sleek obsidian-silver spire hull
  px(-2, -7, 4, 14, "#151922");
  px(-1, -6, 2, 12, "#94A3B8");
  px(-1, -5, 1, 4, "#F8FAFC");
  // Lower drive needle
  px(-1, 6, 2, 2, "#38BDF8");

  // Iconic horizontal glowing blue Singularity Jump Ring around upper waist!
  px(-6, -3, 12, 4, "#151922");
  px(-5, -2, 10, 2, pulse ? "#38BDF8" : "#7DD3FC");
  px(-1, -2, 2, 2, "#FEF9C3");
}

/**
 * Draws a crisp 16-bit Interstellar Ranger Shuttle (iconic white & carbon wedge spacecraft)!
 */
function drawPixelRanger(ctx: CanvasRenderingContext2D, thrustFlicker: boolean) {
  const s = 2;
  const px = (gx: number, gy: number, gw: number, gh: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(gx * s), Math.round(gy * s), Math.round(gw * s), Math.round(gh * s));
  };

  // Twin ice-blue thruster plumes
  px(-8, -2, 2, 1, thrustFlicker ? "#38BDF8" : "#BAE6FD");
  px(-8, 1, 2, 1, thrustFlicker ? "#38BDF8" : "#BAE6FD");

  // Iconic sleek delta-wedge Ranger body
  px(-6, -4, 4, 8, "#151922");
  px(-2, -3, 5, 6, "#151922");
  px(3, -2, 4, 4, "#151922");
  px(7, -1, 2, 2, "#151922");

  // Crisp white ceramic thermal hull plates
  px(-5, -3, 3, 6, "#F8FAFC");
  px(-2, -2, 5, 4, "#F8FAFC");
  px(3, -1, 4, 2, "#E2E8F0");

  // Dark carbon cockpit canopy & heat-shield nose
  px(0, -1, 3, 2, "#0F172A");
  px(1, -1, 1, 1, "#38BDF8");
  px(7, 0, 1, 1, "#334155");
}

/**
 * Multi-Realm Morphing 16-Bit Explorer weaving along a rounded-corner zig-zag
 * Pirate/Cartographer dotted trail around every section:
 * - Caladan Ocean (0%..22%): Yellow 16-bit Pixel Submarine + cyan bubbles
 * - Arrakis Dune (22%..56%): Flapping 16-bit Pixel Ornithopter + golden spice sparks
 * - Foundation / Star Wars / Interstellar (56%..100%): 16-bit Pixel Starfighter + ion thrusters
 */
export default function SubmarineScrollTrail() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const subBtnRef = useRef<HTMLButtonElement | null>(null);
  const pingUntilRef = useRef(0);
  const realmRef = useRef<RealmKind>("ocean");
  const [shout, setShout] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const loadImg = (src: string) => {
      const img = new Image();
      img.src = src;
      return img;
    };
    const subImg = loadImg("/pixel-sub.png");
    const thopterImg = loadImg("/sprites/dune-ornithopter.png");
    const jumpShipImg = loadImg("/sprites/foundation-jumpship.png");
    const rangerImg = loadImg("/sprites/interstellar-ranger.png");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let pts: TrailPt[] = [];
    let checkpoints: { idx: number; realm: RealmKind }[] = [];
    let arrakisThresholdY = 720;
    let foundationThresholdY = 1700;
    let interstellarThresholdY = 2350;

    const buildRoundedZigZag = (waypoints: { x: number; y: number }[], radius: number): TrailPt[] => {
      if (waypoints.length < 2) return [];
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

      const leftX = projectsRect ? Math.max(26, Math.round(projectsRect.left - 18)) : 28;
      const rightX = projectsRect ? Math.min(vw - 26, Math.round(projectsRect.right + 18)) : vw - 28;

      const projectsTop = getTop("projects", Math.round(docH * 0.25));
      const expTop = getTop("experience", Math.round(docH * 0.56));
      const eduTop = getTop("education", Math.round(docH * 0.78));
      const contactTop = getTop("contact", Math.round(docH * 0.88));

      // Exact DOM territory boundaries so the vehicle morphs the INSTANT it crosses into each of the 4 realms!
      arrakisThresholdY = projectsTop + 18;
      foundationThresholdY = expTop + 10;
      interstellarThresholdY = eduTop + 10;

      const startY = Math.min(350, Math.max(250, Math.round(vh * 0.42)));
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
        { idx: findNearestTo(midX, gap1Y), realm: "ocean" },
        { idx: findNearestTo(midX, gap2Y), realm: "dune" },
        { idx: findNearestTo(midX, gap3Y), realm: "foundation" },
        { idx: findNearestTo(midX, gap4Y), realm: "interstellar" },
      ];
    };

    buildTrail();
    const ro = new ResizeObserver(() => buildTrail());
    ro.observe(document.body);
    window.addEventListener("resize", buildTrail, { passive: true });
    window.visualViewport?.addEventListener("resize", buildTrail);

    let curIdx = 0;
    let facing = -1;
    let particles: TrailParticle[] = [];
    let morphBurstUntil = 0;
    let lastRealm: RealmKind = "ocean";
    let lastTime: number | null = null;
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
      if (lastTime === null) lastTime = now;
      const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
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
        // Gandalf-style unhurried, storybook pacing along the dotted route!
        const ease = 1 - Math.exp(-dt * 4.2);
        curIdx += diff * ease;
      }

      const idx = Math.max(0, Math.min(pts.length - 1, Math.round(curIdx)));
      const subPt = pts[idx];
      const subScreenY = subPt.y - scrollY;
      const isDark = document.documentElement.dataset.theme === "dark" || subPt.y >= foundationThresholdY;

      // Exact DOM-synced 4-realm check: Ocean -> Dune -> Foundation -> Interstellar!
      const realm: RealmKind =
        subPt.y < arrakisThresholdY
          ? "ocean"
          : subPt.y < foundationThresholdY
          ? "dune"
          : subPt.y < interstellarThresholdY
          ? "foundation"
          : "interstellar";

      // Trigger 16-bit pixel morph burst & flash ring right when crossing a realm border!
      if (realm !== lastRealm) {
        lastRealm = realm;
        morphBurstUntil = now + 420;
        if (!reduced) {
          for (let k = 0; k < 14; k++) {
            const ang = (k / 14) * Math.PI * 2;
            const spd = 28 + Math.random() * 28;
            particles.push({
              x: subPt.x,
              y: subPt.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              age: 0,
              maxAge: 0.48 + Math.random() * 0.2,
              size: 3,
              realm,
            });
          }
        }
      }
      realmRef.current = realm;

      const lookStep = diff >= 0 ? 6 : -6;
      const aheadPt = pts[Math.max(0, Math.min(pts.length - 1, idx + lookStep))];
      const tx = aheadPt.x - subPt.x;
      const ty = aheadPt.y - subPt.y;
      if (Math.abs(tx) > 1.5) {
        facing = tx >= 0 ? 1 : -1;
      }

      // 1. Crisp 1.5x1.5px inked pirate treasure dashes ONLY ahead of the traveler
      ctx.fillStyle = isDark ? "rgba(148, 163, 184, 0.42)" : "rgba(139, 107, 67, 0.55)";
      for (let i = idx + 8; i < pts.length; i += 2) {
        const pt = pts[i];
        const sy = pt.y - scrollY;
        if (sy < -16 || sy > vh + 16) continue;
        if (i % 6 < 3) {
          ctx.fillRect(Math.round(pt.x), Math.round(sy), 1.5, 1.5);
        }
      }

      // 2. Realm-tinted pixel 'X' treasure checkpoints ahead on the trail
      checkpoints.forEach((cpObj) => {
        if (cpObj.idx <= idx || cpObj.idx >= pts.length) return;
        const cp = pts[cpObj.idx];
        const sy = cp.y - scrollY;
        if (sy < -16 || sy > vh + 16) return;
        ctx.fillStyle =
          cpObj.realm === "ocean"
            ? isDark ? "#38BDF8" : "#0E7490"
            : cpObj.realm === "dune"
            ? "#D97706"
            : cpObj.realm === "foundation"
            ? "#F59E0B"
            : "#38BDF8";
        const cx = Math.round(cp.x);
        const cy = Math.round(sy);
        [-3, -1.5, 0, 1.5, 3].forEach((k) => {
          ctx.fillRect(cx + k, cy + k, 1.5, 1.5);
          ctx.fillRect(cx + k, cy - k, 1.5, 1.5);
        });
      });

      // 3. Realm-matched trailing particles (Ocean bubbles -> Dune spice sparks -> Space ion thrust)
      if (!reduced && absDiff > 4 && Math.random() < 0.4) {
        particles.push({
          x: subPt.x - facing * 13 + (Math.random() - 0.5) * 4,
          y: subPt.y + (Math.random() - 0.5) * 6,
          vx: -facing * (10 + Math.random() * 10),
          vy: realm === "ocean" ? -16 - Math.random() * 12 : (Math.random() - 0.5) * 14,
          age: 0,
          maxAge: 0.55 + Math.random() * 0.25,
          size: 2,
          realm,
        });
      }

      particles = particles.filter((p) => {
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const sy = p.y - scrollY;
        if (p.age >= p.maxAge) return false;
        const alpha = 1 - p.age / p.maxAge;
        ctx.fillStyle =
          p.realm === "ocean"
            ? `rgba(14, 116, 144, ${alpha * 0.65})`
            : p.realm === "dune"
            ? `rgba(217, 119, 6, ${alpha * 0.78})`
            : p.realm === "foundation"
            ? `rgba(245, 158, 11, ${alpha * 0.85})`
            : `rgba(56, 189, 248, ${alpha * 0.9})`;
        ctx.fillRect(Math.round(p.x), Math.round(sy), p.size, p.size);
        return true;
      });

      // 4. Sonar / scanner ping ring on click
      if (now < pingUntilRef.current) {
        const pT = Math.max(0, Math.min(1, 1 - (pingUntilRef.current - now) / 1400));
        const r = Math.max(1, 10 + pT * 34);
        ctx.strokeStyle =
          realm === "dune"
            ? `rgba(217, 119, 6, ${(1 - pT) * 0.85})`
            : `rgba(14, 116, 144, ${(1 - pT) * 0.85})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(Math.round(subPt.x), Math.round(subScreenY), r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 4b. Morph transition shockwave ring when switching realms!
      if (now < morphBurstUntil) {
        const mT = Math.max(0, Math.min(1, 1 - (morphBurstUntil - now) / 420));
        const mr = Math.max(1, 8 + mT * 28);
        ctx.strokeStyle =
          realm === "dune" || realm === "foundation"
            ? `rgba(245, 158, 11, ${(1 - mT) * 0.95})`
            : realm === "interstellar"
            ? `rgba(56, 189, 248, ${(1 - mT) * 0.95})`
            : `rgba(14, 116, 144, ${(1 - mT) * 0.95})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.round(subPt.x), Math.round(subScreenY), mr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 5. Draw morphing 16-bit vehicle for the active realm (with brief pop on morph!)
      const idleBob = Math.sin(elapsed * 2.8) * 1.8;
      const morphFrac = Math.max(0, Math.min(1, (morphBurstUntil - now) / 420));
      const morphScale = now < morphBurstUntil ? 1 + Math.sin(morphFrac * Math.PI) * 0.35 : 1;
      const isHorizontal = Math.abs(tx) > Math.abs(ty);
      const diveTilt = isHorizontal ? 0 : Math.max(-0.22, Math.min(0.22, ty * 0.015));

      ctx.save();
      ctx.translate(Math.round(subPt.x), Math.round(subScreenY + idleBob));
      ctx.scale(facing * morphScale, morphScale);
      ctx.rotate(diveTilt);

      const drawSprite = (img: HTMLImageElement, targetSize: number, vertical = false) => {
        if (!img.complete || img.naturalWidth === 0) return false;
        const drawW = vertical
          ? Math.round((img.naturalWidth / img.naturalHeight) * targetSize)
          : targetSize;
        const drawH = vertical
          ? targetSize
          : Math.round((img.naturalHeight / img.naturalWidth) * targetSize);
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        return true;
      };

      if (realm === "ocean") {
        drawSprite(subImg, 32);
      } else if (realm === "dune") {
        if (!drawSprite(thopterImg, 44)) drawPixelOrnithopter(ctx, elapsed * 24);
      } else if (realm === "foundation") {
        if (!drawSprite(jumpShipImg, 52, true)) drawPixelJumpShip(ctx, Math.floor(elapsed * 8) % 2 === 0);
      } else {
        if (!drawSprite(rangerImg, 40)) drawPixelRanger(ctx, Math.floor(elapsed * 14) % 2 === 0);
      }
      ctx.restore();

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

  const handleVehicleClick = () => {
    pingUntilRef.current = performance.now() + 1400;
    const msg =
      realmRef.current === "ocean"
        ? "Caladan submarine: sonar clear!"
        : realmRef.current === "dune"
        ? "Arrakis ornithopter: spice winds!"
        : realmRef.current === "foundation"
        ? "Foundation Jump Ship: Trantor bound!"
        : "Interstellar Ranger: Gargantua ahead!";
    setShout(msg);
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
        onClick={handleVehicleClick}
        aria-label="Ping pixel explorer vehicle"
        title="Click to ping!"
        style={{ pointerEvents: "none" }}
        className="hidden md:block fixed top-0 left-0 z-30 w-9 h-7 cursor-pointer focus:outline-none"
      >
        {shout && (
          <span className="pointer-events-none absolute -top-9 right-0 whitespace-nowrap px-2.5 py-1 bg-[#151922] text-[#FDE68A] font-pixel text-[8px] shadow-[3px_3px_0_rgba(21,25,34,0.3)] border-2 border-[#151922]">
            {shout}
          </span>
        )}
      </button>
    </>
  );
}
