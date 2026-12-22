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
  "FRAME 03/04 · RESTORING FLEET & PIXEL ATLAS",
  "FRAME 04/04 · UNIVERSE RECONSTRUCTED",
];

// All iconic pixel ships & artifacts across Caladan, Arrakis, Foundation & Interstellar
const FLEET_SPRITES = [
  "/sprites/interstellar-endurance.png",
  "/sprites/interstellar-tars.png",
  "/sprites/interstellar-console.png",
  "/sprites/interstellar-ranger.png",
  "/sprites/foundation-jumpship.png",
  "/sprites/foundation-invictus-outer.png",
  "/sprites/foundation-aegis.png",
  "/sprites/foundation-raven.png",
  "/sprites/foundation-slowship.png",
  "/sprites/foundation-prime-radiant.png",
  "/sprites/foundation-vault.png",
  "/sprites/dune-heighliner.png",
  "/sprites/dune-caladan-shuttle.png",
  "/sprites/dune-ornithopter.png",
  "/sprites/dune-harvester.png",
  "/sprites/dune-sardaukar-troopship.png",
  "/pixel-sub.png",
];

interface InfallingShip {
  img: HTMLImageElement;
  ang: number;
  dist: number;
  angVel: number;
  radialSpeed: number;
  delay: number;
  baseSize: number;
  spin: number;
  spinVel: number;
  swallowedFlash: number;
  ejected: boolean;
}

interface DiskFilament {
  rFactor: number;
  ang: number;
  speed: number;
  len: number;
  thickness: number;
  jitter: number;
}

/**
 * Interactive Relativistic Singularity Sequence:
 * 1. `collapsing` (~4.7s): Authentic Gargantua black hole (Einstein-lensed north/south halos,
 *    tilted Doppler-beamed accretion disk, Schwarzschild photon ring) slowly tearing ships
 *    from all 4 realms and portfolio section shards into tightening Keplerian spirals!
 * 2. `whitehole`: Time-reversed relativistic sapphire White Hole with anti-gravity lensing
 *    halos, counter-rotating disk, collimated polar plasma jets with Mach shock diamonds,
 *    expanding spacetime ripples, and outward spiraling matter.
 * 3. `bigbang`: Blinding cosmic inflation shockwave + expanding wireframe grid + fleet burst!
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
      setTimeout(() => setFrameIdx(1), 360),
      setTimeout(() => setFrameIdx(2), 780),
      setTimeout(() => setFrameIdx(3), 1220),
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

    const cx0 = vw / 2;
    const cy0 = vh / 2;
    const maxDim = Math.max(vw, vh);

    // Preload fleet images & seed ships from their live viewport rects when possible
    const imgCache = new Map<string, HTMLImageElement>();
    const getSpriteImg = (src: string) => {
      let im = imgCache.get(src);
      if (!im) {
        im = new Image();
        im.src = src;
        imgCache.set(src, im);
      }
      return im;
    };

    const ships: InfallingShip[] = [];
    const seenSrc = new Set<string>();

    // Snapshot currently visible ships & sprites on screen so they pull straight from where the user saw them!
    if (phase === "collapsing") {
      const domImgs = Array.from(
        document.querySelectorAll<HTMLImageElement>('main img[src*="/sprites/"], main img[src*="pixel-"]')
      );
      for (const el of domImgs) {
        const rect = el.getBoundingClientRect();
        const attrSrc = el.getAttribute("src") || "";
        if (!attrSrc) continue;
        // Include ships currently inside or just outside viewport
        if (rect.bottom > -240 && rect.top < vh + 240 && rect.width > 10) {
          seenSrc.add(attrSrc);
          const dx = rect.left + rect.width / 2 - cx0;
          const dy = rect.top + rect.height / 2 - cy0;
          ships.push({
            img: getSpriteImg(attrSrc),
            ang: Math.atan2(dy, dx),
            dist: Math.max(95, Math.hypot(dx, dy)),
            angVel: 0.72 + Math.random() * 0.45,
            radialSpeed: 38 + Math.random() * 28,
            delay: 0.08 + Math.random() * 0.45,
            baseSize: Math.min(72, Math.max(30, Math.round(Math.max(rect.width, rect.height) * 0.85))),
            spin: 0,
            spinVel: (Math.random() - 0.5) * 2.2,
            swallowedFlash: 0,
            ejected: false,
          });
        }
      }
    }

    // Add remaining fleet ships spiraling in from upper/outer realms (arriving in waves during 4.7s collapse)
    FLEET_SPRITES.forEach((src, i) => {
      if (phase === "collapsing" && seenSrc.has(src)) return;
      const ang = (i / FLEET_SPRITES.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      ships.push({
        img: getSpriteImg(src),
        ang,
        dist:
          phase === "whitehole"
            ? 50 + Math.random() * (maxDim * 0.48)
            : maxDim * (0.42 + (i % 4) * 0.14),
        angVel: 0.65 + (i % 3) * 0.22,
        radialSpeed: 55 + (i % 5) * 18,
        delay: phase === "collapsing" ? 0.45 + (i % 6) * 0.26 : 0,
        baseSize: 34 + (i % 3) * 12,
        spin: 0,
        spinVel: (Math.random() - 0.5) * 2.6,
        swallowedFlash: 0,
        ejected: false,
      });
    });

    // Background gravitational-lensed stars
    const stars = Array.from({ length: 140 }, () => ({
      x: (Math.random() - 0.5) * vw * 1.15,
      y: (Math.random() - 0.5) * vh * 1.15,
      size: Math.random() > 0.82 ? 2.5 : 1.5,
      twinkle: Math.random() * Math.PI * 2,
      warm: Math.random() > 0.7,
    }));

    // Torn UI section & terrain debris fragments (ocean cyan, dune ochre, foundation gold, slate cards)
    const shardPalette = [
      "#F8FAFC",
      "#E2E8F0",
      "#D97706",
      "#F59E0B",
      "#FDE68A",
      "#EA580C",
      "#38BDF8",
      "#0E7490",
      "#9A5B2C",
    ];
    const debris = Array.from({ length: 190 }, (_, i) => ({
      ang: Math.random() * Math.PI * 2,
      dist: 70 + Math.random() * maxDim * 0.68,
      speed: 85 + Math.random() * 145,
      w: i % 9 === 0 ? 18 : Math.random() > 0.6 ? 8 : 4, // periodic miniature torn UI card strips!
      h: i % 9 === 0 ? 11 : Math.random() > 0.6 ? 5 : 3,
      color: shardPalette[Math.floor(Math.random() * shardPalette.length)],
      alpha: 0.45 + Math.random() * 0.55,
    }));

    // Accretion disk plasma filaments (used for both Black Hole & counter-rotating White Hole)
    const diskFilaments: DiskFilament[] = Array.from({ length: 240 }, (_, i) => ({
      rFactor: 1.32 + Math.pow(Math.random(), 0.75) * 2.95,
      ang: (i / 240) * Math.PI * 2 + Math.random() * 0.25,
      speed: 1.4 + Math.random() * 1.8,
      len: 8 + Math.random() * 22,
      thickness: Math.random() > 0.6 ? 3 : 2,
      jitter: (Math.random() - 0.5) * 4,
    }));

    // Polar relativistic jet particles + Mach shock diamonds for White Hole
    const jets = Array.from({ length: 120 }, (_, i) => ({
      dir: i % 2 === 0 ? -1 : 1,
      y: Math.random() * (vh * 0.52),
      spread: (Math.random() - 0.5) * 1.0,
      vy: 240 + Math.random() * 240,
      len: 6 + Math.random() * 14,
      core: i % 3 === 0,
    }));

    // Helper: Draws a 16-bit relativistic disk pass (`frontOnly = true` renders y > 0 half in front of horizon!)
    const drawDiskPass = (
      cx: number,
      cy: number,
      holeR: number,
      tilt: number,
      frontOnly: boolean,
      mode: "blackhole" | "whitehole",
      dt: number
    ) => {
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const squash = 0.24; // perspective foreshortening of equatorial plane

      for (const f of diskFilaments) {
        const kepler = 1.6 / Math.pow(f.rFactor, 1.15);
        if (!frontOnly) {
          // Advance angle only on back pass so both passes share consistent positions per frame
          f.ang += (mode === "blackhole" ? 1 : -1.15) * f.speed * kepler * dt;
        }
        const rawX = Math.cos(f.ang) * holeR * f.rFactor;
        const rawY = Math.sin(f.ang) * holeR * f.rFactor * squash + f.jitter;
        const isFront = Math.sin(f.ang) > 0;
        if (isFront !== frontOnly) continue;

        const rx = rawX * cosT - rawY * sinT;
        const ry = rawX * sinT + rawY * cosT;

        // Relativistic Doppler beaming: left (-X) side approaches viewer -> hotter/brighter!
        const doppler = Math.max(0, Math.min(1, 0.55 - (rawX / (holeR * 4.2)) * 0.55));
        const radialHeat = Math.max(0, Math.min(1, 1 - (f.rFactor - 1.32) / 2.8));

        if (mode === "blackhole") {
          if (radialHeat > 0.72 && doppler > 0.55) {
            ctx.fillStyle = "#FFFBEB";
          } else if (radialHeat > 0.45 && doppler > 0.38) {
            ctx.fillStyle = "#FDE68A";
          } else if (doppler > 0.28 || radialHeat > 0.35) {
            ctx.fillStyle = "#F59E0B";
          } else if (radialHeat > 0.15) {
            ctx.fillStyle = "#EA580C";
          } else {
            ctx.fillStyle = "#9A3412";
          }
          ctx.globalAlpha = Math.max(0.25, Math.min(0.96, 0.35 + radialHeat * 0.5 + doppler * 0.25));
        } else {
          if (radialHeat > 0.65) {
            ctx.fillStyle = "#FFFFFF";
          } else if (doppler > 0.45 || radialHeat > 0.35) {
            ctx.fillStyle = "#BAE6FD";
          } else {
            ctx.fillStyle = "#38BDF8";
          }
          ctx.globalAlpha = Math.max(0.25, Math.min(0.95, 0.3 + radialHeat * 0.55 + doppler * 0.2));
        }

        // Draw tangent-aligned plasma pixel streak
        const tangAng = f.ang + Math.PI / 2;
        const dx = -Math.sin(f.ang) * (f.len * (0.65 + radialHeat * 0.65));
        const dy = Math.cos(f.ang) * (f.len * squash * 0.8);
        const tx = dx * cosT - dy * sinT;
        const ty = dx * sinT + dy * cosT;
        const steps = 3;
        for (let s = 0; s < steps; s++) {
          const px = cx + rx + (tx * (s - 1)) / steps;
          const py = cy + ry + (ty * (s - 1)) / steps;
          ctx.fillRect(Math.round(px), Math.round(py), f.thickness + 1, f.thickness);
        }
        void tangAng;
      }
      ctx.globalAlpha = 1;
    };

    // Helper: Draws Einstein-lensed upper & lower gravitational arches wrapping around the horizon
    const drawLensedHaloArches = (
      cx: number,
      cy: number,
      holeR: number,
      tilt: number,
      mode: "blackhole" | "whitehole",
      elapsed: number
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      const lanes = 5;
      for (let l = 0; l < lanes; l++) {
        const rArch = holeR + 4 + l * 4.5;
        const archColor =
          mode === "blackhole"
            ? l === 0
              ? "#FFFBEB"
              : l === 1
              ? "#FDE68A"
              : l === 2
              ? "#F59E0B"
              : "#EA580C"
            : l === 0
            ? "#FFFFFF"
            : l === 1
            ? "#E0F2FE"
            : l === 2
            ? "#7DD3FC"
            : "#38BDF8";

        ctx.fillStyle = archColor;
        ctx.globalAlpha = Math.max(0.18, 0.92 - l * 0.16);

        // Top lensed arch (warped image of far accretion disk above north pole)
        for (let a = Math.PI + 0.08; a <= Math.PI * 2 - 0.08; a += 0.045) {
          const wobble = Math.sin(a * 6 - elapsed * 4 + l) * 1.1;
          const x = Math.cos(a) * (rArch + wobble);
          const y = Math.sin(a) * (rArch * 0.94 + wobble);
          ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 2);
        }
        // Bottom mirrored lensed arch (weaker under south pole)
        ctx.globalAlpha = Math.max(0.12, 0.65 - l * 0.13);
        for (let a = 0.14; a <= Math.PI - 0.14; a += 0.05) {
          const x = Math.cos(a) * (rArch * 0.96);
          const y = Math.sin(a) * (rArch * 0.86);
          ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 2);
        }
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    };

    let raf = 0;
    let last: number | null = null;
    let elapsed = 0;

    const render = (now: number) => {
      if (last === null) last = now;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      elapsed += dt;

      ctx.setTransform(Math.min(window.devicePixelRatio || 1, 2), 0, 0, Math.min(window.devicePixelRatio || 1, 2), 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, vw, vh);

      const cx = vw / 2;
      const cy = vh / 2;

      if (phase === "collapsing") {
        // 4.7s progressive gravitational collapse curve!
        const p = Math.min(1, elapsed / 4.6);
        const holeR = Math.max(12, 20 + Math.pow(p, 0.72) * 68);
        const tilt = -0.19; // cinematic Gargantua tilt (-11 deg)

        // 1. Progressive darkening cosmos around Gargantua (leaves page visible early so DOM suction is seen!)
        const bgAlpha = Math.min(0.96, 0.12 + Math.pow(p, 1.3) * 0.86);
        ctx.fillStyle = `rgba(2, 4, 11, ${bgAlpha})`;
        ctx.fillRect(0, 0, vw, vh);

        // 2. Gravitationally Lensed Background Stars (bend away from Einstein ring!)
        if (bgAlpha > 0.22) {
          for (const st of stars) {
            const d = Math.hypot(st.x, st.y);
            if (d < holeR * 1.15) continue;
            const lensPush = (holeR * holeR * 1.35) / Math.max(holeR * 1.2, d);
            const sx = cx + st.x + (st.x / (d || 1)) * lensPush;
            const sy = cy + st.y + (st.y / (d || 1)) * lensPush;
            const tw = 0.35 + 0.5 * Math.abs(Math.sin(elapsed * 2.2 + st.twinkle));
            ctx.globalAlpha = tw * Math.min(1, (bgAlpha - 0.18) * 1.4);
            ctx.fillStyle = st.warm ? "#FDE68A" : "#E0F2FE";
            ctx.fillRect(Math.round(sx), Math.round(sy), st.size, st.size);
          }
          ctx.globalAlpha = 1;
        }

        // 3. Soft relativistic amber corona glow around Gargantua
        const corona = ctx.createRadialGradient(cx, cy, holeR * 0.85, cx, cy, holeR * 3.8);
        corona.addColorStop(0, "rgba(245, 158, 11, 0.42)");
        corona.addColorStop(0.4, "rgba(234, 88, 12, 0.18)");
        corona.addColorStop(1, "rgba(2, 4, 11, 0)");
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1, holeR * 3.8), 0, Math.PI * 2);
        ctx.fill();

        // 4. Torn UI Section Strips & Terrain Debris spiraling inward
        const gravityGain = 0.65 + p * 2.45;
        for (const d of debris) {
          const pull = 1 + 170 / Math.max(24, d.dist);
          d.ang += dt * 1.65 * gravityGain * pull;
          d.dist -= d.speed * dt * gravityGain * (0.55 + p * 1.4);
          if (d.dist < holeR * 0.85) {
            // Re-seed from outer page rim while still collapsing (< 3.8s)
            d.dist = elapsed < 3.6 ? maxDim * (0.48 + Math.random() * 0.25) : -999;
          }
          if (d.dist <= holeR * 0.85) continue;

          const x = cx + Math.cos(d.ang) * d.dist;
          const y = cy + Math.sin(d.ang) * d.dist * 0.82;
          // Subtle tidal spaghettification stretch near event horizon
          const tidalStretch = 1 + Math.max(0, 120 - d.dist) / 38;
          ctx.save();
          ctx.translate(Math.round(x), Math.round(y));
          ctx.rotate(d.ang + Math.PI / 2);
          ctx.scale(tidalStretch, 1 / Math.sqrt(tidalStretch));
          ctx.globalAlpha = d.alpha;
          ctx.fillStyle = d.color;
          ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
          ctx.restore();
        }
        ctx.globalAlpha = 1;

        // 5. Real Fleet Ships Spiraling & Spaghettifying into Gargantua!
        for (const sh of ships) {
          if (elapsed < sh.delay) continue;
          if (sh.dist <= holeR * 0.9) {
            sh.swallowedFlash = 0.3;
            continue;
          }
          const nearFactor = 1 + 220 / Math.max(26, sh.dist);
          sh.ang += sh.angVel * dt * (0.85 + p * 1.65) * nearFactor * 0.55;
          sh.dist -= sh.radialSpeed * dt * (0.75 + Math.pow(p, 0.8) * 3.1) * (1 + 95 / Math.max(30, sh.dist));
          sh.spin += sh.spinVel * dt;

          const sx = cx + Math.cos(sh.ang) * sh.dist;
          const sy = cy + Math.sin(sh.ang) * sh.dist * 0.78;
          const shrink = Math.max(0.18, Math.min(1.05, sh.dist / (maxDim * 0.32)));
          // Relativistic tidal stretching along radial infall line as ship nears horizon!
          const tidal = 1 + Math.max(0, holeR * 3.0 - sh.dist) / Math.max(28, holeR * 0.95);

          if (sh.img.complete && sh.img.naturalWidth > 0) {
            const aspect = sh.img.naturalWidth / sh.img.naturalHeight;
            const dw = sh.baseSize * shrink * (aspect >= 1 ? 1 : aspect);
            const dh = sh.baseSize * shrink * (aspect >= 1 ? 1 / aspect : 1);
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(sh.ang);
            ctx.scale(tidal, 1 / Math.sqrt(tidal));
            ctx.rotate(sh.spin * 0.45);
            ctx.globalAlpha = Math.max(0.15, Math.min(1, (sh.dist - holeR * 0.78) / 36));
            ctx.drawImage(sh.img, -dw / 2, -dh / 2, dw, dh);
            ctx.restore();
          }
        }
        ctx.globalAlpha = 1;

        // 6. Back half of tilted relativistic accretion disk + Einstein top/bottom arches
        drawDiskPass(cx, cy, holeR, tilt, false, "blackhole", dt);
        drawLensedHaloArches(cx, cy, holeR, tilt, "blackhole", elapsed);

        // 7. Schwarzschild Shadow Sphere + Asymmetric Relativistic Photon Ring
        const safeHoleR = Math.max(1, holeR);
        // Ultra-sharp Doppler-boosted photon sphere edge
        ctx.strokeStyle = "#FFFBEB";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, safeHoleR + 1.5, Math.PI * 0.55, Math.PI * 1.45);
        ctx.stroke();

        ctx.strokeStyle = "#F59E0B";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, safeHoleR + 1.5, 0, Math.PI * 2);
        ctx.stroke();

        // Pitch-black Event Horizon void core
        ctx.fillStyle = "#010205";
        ctx.beginPath();
        ctx.arc(cx, cy, safeHoleR, 0, Math.PI * 2);
        ctx.fill();

        // 8. Front half of accretion disk passing IN FRONT of the black hole shadow!
        drawDiskPass(cx, cy, holeR, tilt, true, "blackhole", 0);

        // Final pinch-flash right before inverting into White Hole at t ~ 4.45s
        if (elapsed > 4.3) {
          const ft = Math.min(1, (elapsed - 4.3) / 0.4);
          ctx.fillStyle = `rgba(224, 242, 254, ${ft * 0.88})`;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(1, holeR * (1 - ft * 0.5) + ft * 180), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (phase === "whitehole") {
        const holeR = 54;
        const tilt = -0.19;

        // 1. Deep void + gravitationally repelled starfield
        for (const st of stars) {
          const d = Math.hypot(st.x, st.y);
          if (d < holeR * 1.6) continue;
          const tw = 0.35 + 0.55 * Math.abs(Math.sin(elapsed * 2.5 + st.twinkle));
          ctx.globalAlpha = tw;
          ctx.fillStyle = st.warm ? "#FEF3C7" : "#BAE6FD";
          ctx.fillRect(Math.round(cx + st.x), Math.round(cy + st.y), st.size, st.size);
        }
        ctx.globalAlpha = 1;

        // 2. Radiant Electric-Sapphire Corona around White Hole
        const corona = ctx.createRadialGradient(cx, cy, holeR * 0.6, cx, cy, holeR * 4.4);
        corona.addColorStop(0, "rgba(255, 255, 255, 0.92)");
        corona.addColorStop(0.28, "rgba(125, 211, 252, 0.48)");
        corona.addColorStop(0.62, "rgba(37, 99, 235, 0.16)");
        corona.addColorStop(1, "rgba(2, 4, 11, 0)");
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1, holeR * 4.4), 0, Math.PI * 2);
        ctx.fill();

        // 3. Expanding Antigravity Spacetime Wavefront Ripples
        for (let rIdx = 0; rIdx < 3; rIdx++) {
          const waveT = (elapsed * 0.65 + rIdx / 3) % 1;
          const rippleR = Math.max(1, holeR + waveT * maxDim * 0.42);
          ctx.strokeStyle = `rgba(125, 211, 252, ${Math.max(0, (1 - waveT) * 0.38)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, rippleR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 4. Twin Vertical Collimated Relativistic Polar Plasma Jets + Mach Shock Diamonds!
        for (const dir of [-1, 1]) {
          const jetLen = vh * 0.48;
          const grad = ctx.createLinearGradient(cx, cy, cx, cy + dir * jetLen);
          grad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
          grad.addColorStop(0.35, "rgba(56, 189, 248, 0.42)");
          grad.addColorStop(1, "rgba(37, 99, 235, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(cx - 5, cy);
          ctx.lineTo(cx + 5, cy);
          ctx.lineTo(cx + 28, cy + dir * jetLen);
          ctx.lineTo(cx - 28, cy + dir * jetLen);
          ctx.closePath();
          ctx.fill();

          // Bright white spine
          ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
          ctx.fillRect(cx - 2, dir === -1 ? cy - jetLen : cy, 4, jetLen);

          // Moving Mach Shock Diamonds inside jet!
          for (let m = 0; m < 4; m++) {
            const mt = (elapsed * 1.4 + m * 0.25) % 1;
            const my = cy + dir * (holeR + mt * (jetLen - holeR));
            const mw = 8 + mt * 6;
            ctx.fillStyle = `rgba(224, 242, 254, ${Math.max(0, 1 - mt) * 0.9})`;
            ctx.beginPath();
            ctx.moveTo(cx, my - dir * 7);
            ctx.lineTo(cx + mw, my);
            ctx.lineTo(cx, my + dir * 7);
            ctx.lineTo(cx - mw, my);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Fast polar jet particles
        for (const j of jets) {
          j.y += j.vy * dt;
          if (j.y > vh * 0.5) j.y = holeR * 0.7;
          const coneX = cx + j.spread * (6 + (j.y / (vh * 0.5)) * 24);
          const py = cy + j.dir * j.y;
          ctx.fillStyle = j.core ? "#FFFFFF" : "#38BDF8";
          ctx.globalAlpha = Math.max(0.2, 1 - j.y / (vh * 0.52));
          ctx.fillRect(Math.round(coneX), Math.round(py), j.core ? 3 : 2, Math.round(j.len));
        }
        ctx.globalAlpha = 1;

        // 5. Time-Reversed Outflow Debris (swallowed matter ejecting in counter-spirals)
        for (const d of debris) {
          const push = 1 + 120 / Math.max(30, d.dist);
          d.ang -= dt * 1.35 * push;
          d.dist += d.speed * dt * 0.95;
          if (d.dist > maxDim * 0.65) {
            d.dist = holeR + Math.random() * 14;
          }
          const x = cx + Math.cos(d.ang) * d.dist;
          const y = cy + Math.sin(d.ang) * d.dist * 0.84;
          ctx.globalAlpha = Math.max(0.2, Math.min(0.95, 1 - d.dist / (maxDim * 0.68)));
          ctx.fillStyle = d.dist < 140 ? "#FFFFFF" : d.dist < 240 ? "#BAE6FD" : d.color;
          ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
        }
        ctx.globalAlpha = 1;

        // 6. Back inverse accretion disk + Sapphire Lensed Halos
        drawDiskPass(cx, cy, holeR, tilt, false, "whitehole", dt);
        drawLensedHaloArches(cx, cy, holeR, tilt, "whitehole", elapsed);

        // 7. Blinding White Hole Anti-Horizon Sphere & Diamond Rim
        const pulseR = Math.max(1, holeR + Math.sin(elapsed * 5) * 2.5);
        ctx.strokeStyle = "#BAE6FD";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, pulseR + 3, 0, Math.PI * 2);
        ctx.stroke();

        const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, pulseR);
        coreGrad.addColorStop(0, "#FFFFFF");
        coreGrad.addColorStop(0.76, "#F0F9FF");
        coreGrad.addColorStop(1, "#7DD3FC");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
        ctx.fill();

        // 8. Front inverse accretion disk passing across the radiant sphere!
        drawDiskPass(cx, cy, holeR, tilt, true, "whitehole", 0);
      } else if (phase === "bigbang") {
        // Cosmic Inflation Shockwave + Fleet Sprites bursting outward to rebuild universe!
        for (const d of debris) {
          d.dist += d.speed * dt * 4.2;
          const x = cx + Math.cos(d.ang) * d.dist;
          const y = cy + Math.sin(d.ang) * d.dist;
          ctx.fillStyle = d.color;
          ctx.fillRect(Math.round(x), Math.round(y), d.w, d.h);
        }

        for (const sh of ships) {
          if (!sh.ejected) {
            sh.dist = 24;
            sh.ejected = true;
          }
          sh.dist += (380 + sh.radialSpeed * 4) * dt;
          sh.ang += 0.35 * dt;
          if (sh.img.complete && sh.img.naturalWidth > 0) {
            const aspect = sh.img.naturalWidth / sh.img.naturalHeight;
            const dw = sh.baseSize * (aspect >= 1 ? 1 : aspect);
            const dh = sh.baseSize * (aspect >= 1 ? 1 / aspect : 1);
            const sx = cx + Math.cos(sh.ang) * sh.dist;
            const sy = cy + Math.sin(sh.ang) * sh.dist * 0.85;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(sh.ang);
            ctx.globalAlpha = Math.max(0, Math.min(1, 1 - elapsed / 1.65));
            ctx.drawImage(sh.img, -dw / 2, -dh / 2, dw, dh);
            ctx.restore();
          }
        }
        ctx.globalAlpha = 1;

        const ringR = Math.max(1, elapsed * maxDim * 0.92);
        ctx.strokeStyle = "#FDE68A";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();

        const innerRingR = Math.max(1, elapsed * maxDim * 0.62);
        ctx.strokeStyle = "#38BDF8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, innerRingR, 0, Math.PI * 2);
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
          ? "bg-transparent"
          : "bg-[#02040B]/40 pointer-events-none"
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
          className="relative z-10 mt-64 px-4 py-2 bg-[#04060C]/90 border-2 border-amber-400 font-pixel text-[8.5px] sm:text-[9px] text-amber-300 tracking-wider shadow-[4px_4px_0_rgba(0,0,0,0.65)]"
        >
          GARGANTUA SINGULARITY · PULLING FLEET &amp; REALMS...
        </motion.div>
      )}

      {phase === "whitehole" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 flex flex-col items-center mt-48"
        >
          {/* Hit target directly over the radiant White Hole core */}
          <button
            type="button"
            onClick={onTriggerBigBang}
            aria-label="Click White Hole to trigger Big Bang and rebuild website"
            className="w-40 h-40 rounded-full cursor-pointer focus:outline-none hover:scale-110 transition-transform -mt-44"
          />

          <div className="mt-16 flex flex-col items-center gap-2.5 text-center px-5 bg-[#02040B]/85 py-3.5 border border-sky-300/35 shadow-[0_0_24px_rgba(56,189,248,0.18)]">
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
            animate={{ opacity: [1, 0.78, 0], scale: [0.25, 2.5, 4.6] }}
            transition={{ duration: 0.85, ease: "easeOut" }}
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
