"use client";

import React, { useEffect, useRef } from "react";

export type TimeOfDay = "day" | "sunset" | "night";
export type WeatherMode = "clear" | "rain" | "storm";

interface StopMotionStageProps {
  depthRef: React.MutableRefObject<number>;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  onOpenTerminal?: () => void;
  onCycleTimeOfDay?: () => void;
  onCycleWeather?: () => void;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerpRGB(a: RGB, b: RGB, t: number): RGB {
  const k = clamp(t, 0, 1);
  return {
    r: Math.round(a.r + (b.r - a.r) * k),
    g: Math.round(a.g + (b.g - a.g) * k),
    b: Math.round(a.b + (b.b - a.b) * k),
  };
}

function rgbStr(c: RGB, alpha = 1): string {
  return alpha === 1 ? `rgb(${c.r},${c.g},${c.b})` : `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

const INK = "#0D1520";

export default function StopMotionStage({
  depthRef,
  timeOfDay,
  weather,
  onOpenTerminal,
  onCycleTimeOfDay,
  onCycleWeather,
}: StopMotionStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const crtHitRef = useRef<HTMLButtonElement | null>(null);
  const secretTimeHitRef = useRef<HTMLButtonElement | null>(null);
  const secretWeatherHitRef = useRef<HTMLButtonElement | null>(null);
  const timeRef = useRef<TimeOfDay>(timeOfDay);
  const weatherRef = useRef<WeatherMode>(weather);

  useEffect(() => {
    timeRef.current = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    // Organic fine paper-grain texture
    const grainCanvas = document.createElement("canvas");
    grainCanvas.width = 160;
    grainCanvas.height = 160;
    const gCtx = grainCanvas.getContext("2d")!;
    for (let i = 0; i < 1100; i++) {
      const gx = Math.floor(Math.random() * 160);
      const gy = Math.floor(Math.random() * 160);
      gCtx.fillStyle = i % 2 === 0 ? "rgba(255,248,230,0.022)" : "rgba(0,0,0,0.028)";
      gCtx.fillRect(gx, gy, 1.5, 1.5);
    }
    const paperPattern = ctx.createPattern(grainCanvas, "repeat");

    // Rich Twinkling Night Sky Stars (165 varied stars across upper & mid sky!)
    const stars = Array.from({ length: 165 }, (_, i) => ({
      x: Math.random(),
      y: 0.03 + Math.random() * 0.54,
      r: i % 9 === 0 ? 2.1 + Math.random() * 1.1 : 0.8 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      warm: i % 5 === 0,
    }));

    // Soaring Coastal Seagulls (Morning/Day & Evening/Sunset)
    const birds = Array.from({ length: 8 }, (_, i) => ({
      x: (i * 0.14) % 1.15,
      y: 0.11 + (i % 4) * 0.072,
      speed: 0.022 + (i % 3) * 0.01,
      scale: 0.75 + (i % 3) * 0.2,
      phase: i * 1.4,
    }));

    // Plunge bubble curtain particles (for smooth surface -> ocean dive transition!)
    const plungeBubbles = Array.from({ length: 68 }, (_, i) => ({
      x: (i / 68) + (Math.random() - 0.5) * 0.03,
      yOff: (Math.random() - 0.5) * 190,
      r: 5 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
    }));

    // Pre-seeded stage puppets distributed across continuous normalized depth (starting right below the waves at 0.09!)
    const fishPuppets = Array.from({ length: 28 }, (_, i) => ({
      x: (i / 28) * 1.24 - 0.12,
      depth: 0.09 + (i % 9) * 0.038 + (i > 16 ? 0.11 : 0),
      dir: i % 3 === 0 ? -1 : 1,
      speed: 0.028 + (i % 4) * 0.012,
      size: 8.5 + (i % 3) * 4.2,
      color: i % 4 === 0 ? "#D97A54" : i % 4 === 1 ? "#E8C37A" : i % 4 === 2 ? "#83D7EA" : "#F2A86B",
      phase: i * 1.3,
    }));

    const jellies = Array.from({ length: 6 }, (_, i) => ({
      x: 0.48 + (i % 3) * 0.16 + (i > 2 ? 0.04 : 0),
      depth: 0.56 + i * 0.045,
      size: 16 + (i % 3) * 5,
      phase: i * 1.7,
    }));

    const bubbles = Array.from({ length: 56 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 2.2 + (i % 4) * 1.6,
      speed: 0.024 + (i % 3) * 0.012,
      phase: i * 1.1,
    }));

    const rainDrops = Array.from({ length: 85 }, () => ({
      x: Math.random() * 1.2,
      y: Math.random(),
      len: 16 + Math.random() * 14,
      speed: 0.8 + Math.random() * 0.5,
    }));

    const setShadow = (blur = 16, oy = 7, alpha = 0.42) => {
      ctx.shadowColor = `rgba(3, 8, 16, ${alpha})`;
      ctx.shadowBlur = blur;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = oy;
    };
    const clearShadow = () => {
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    };

    // Continuous vertical world mapping (0 = surface, 1 = seabed)
    const worldY = (entityDepth: number, curDepth: number) =>
      height * 0.6 + (entityDepth - curDepth) * height * 4.2;

    // -------------------------------------------------------------------------
    // PAPER-THEATER CUTOUT DRAWERS
    // -------------------------------------------------------------------------

    const drawWaveRail = (
      baseY: number,
      slideX: number,
      crestW: number,
      crestH: number,
      fill: string,
      foamColor: string,
      alpha = 1
    ) => {
      if (alpha <= 0.01 || baseY > height + 160 || baseY < -height * 0.9) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      setShadow(16, -4, 0.42);
      ctx.beginPath();
      const startX = -crestW * 2 + (slideX % crestW);
      ctx.moveTo(startX, height + 180);
      ctx.lineTo(startX, baseY);
      for (let x = startX; x < width + crestW * 2; x += crestW) {
        ctx.quadraticCurveTo(x + crestW * 0.35, baseY - crestH, x + crestW * 0.55, baseY - crestH * 0.2);
        ctx.quadraticCurveTo(x + crestW * 0.78, baseY + crestH * 0.45, x + crestW, baseY);
      }
      ctx.lineTo(width + crestW * 2, height + 180);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      clearShadow();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.beginPath();
      for (let x = startX; x < width + crestW * 2; x += crestW) {
        ctx.moveTo(x + crestW * 0.14, baseY - crestH * 0.32);
        ctx.quadraticCurveTo(x + crestW * 0.36, baseY - crestH * 0.85, x + crestW * 0.52, baseY - crestH * 0.18);
      }
      ctx.strokeStyle = foamColor;
      ctx.lineWidth = 2.1;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
    };

    // Surface Sea Creature: Graceful Whale Fluke / Tail Dipping at the Horizon!
    const drawSurfaceWhaleTail = (wx: number, wy: number, scale: number, stepT: number) => {
      const cycle = (stepT * 0.22 + 0.35) % 1;
      if (cycle > 0.52) return;
      const arc = Math.sin((cycle / 0.52) * Math.PI);
      const lift = arc * 42 * scale;
      ctx.save();
      ctx.translate(wx, wy + 18 * scale - lift);
      ctx.scale(scale, scale);
      ctx.rotate(-0.14 + (cycle / 0.52) * 0.28);
      setShadow(12, 5, 0.38);
      ctx.fillStyle = "#244358";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-7, 26);
      ctx.quadraticCurveTo(-5, 4, -2, -4);
      ctx.quadraticCurveTo(-22, -24, -44, -18);
      ctx.quadraticCurveTo(-26, 2, -6, 6);
      ctx.lineTo(6, 6);
      ctx.quadraticCurveTo(26, 2, 44, -18);
      ctx.quadraticCurveTo(22, -24, 2, -4);
      ctx.quadraticCurveTo(5, 4, 7, 26);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();
      ctx.restore();
    };

    // Surface Sea Creature: Skimming Flying Fish Arcing Above the Waves!
    const drawFlyingFish = (fx: number, fy: number, scale: number, stepT: number, phase: number) => {
      const cycle = (stepT * 0.55 + phase) % 1;
      if (cycle > 0.62) return;
      const p = cycle / 0.62;
      const x = fx + (p - 0.5) * 140 * scale;
      const y = fy - Math.sin(p * Math.PI) * 34 * scale;
      const rot = (p - 0.5) * 0.9;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(scale, scale);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      // Gliding pectoral wing
      ctx.fillStyle = "#A9E4F2";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-10, -16, -22, -10);
      ctx.quadraticCurveTo(-12, -2, 0, 0);
      ctx.fill();
      ctx.stroke();
      // Sleek silver-blue body
      ctx.fillStyle = "#6FBBD4";
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const drawCloudCutout = (cx: number, cy: number, s: number, fill: string) => {
      if (cy < -120 || cy > height + 80) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      setShadow(10, 5, 0.22);
      ctx.fillStyle = fill;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-64, 14);
      ctx.arc(-44, 2, 22, Math.PI * 0.5, Math.PI * 1.55);
      ctx.arc(-14, -10, 28, Math.PI * 1.05, Math.PI * 1.9);
      ctx.arc(24, -4, 24, Math.PI * 1.15, Math.PI * 1.95);
      ctx.arc(50, 4, 16, Math.PI * 1.3, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();
      ctx.restore();
    };

    // Hand-Inked Coastal Seagull Cutout (Morning/Day & Evening/Sunset!)
    const drawSeagullCutout = (
      bx: number,
      by: number,
      scale: number,
      stepT: number,
      phase: number,
      isSunset: boolean,
      carryingFish = false
    ) => {
      if (by < -60 || by > height + 60) return;
      const flap = Math.sin(stepT * 5.2 + phase) * 9;
      ctx.save();
      ctx.translate(bx, by + Math.cos(stepT * 3 + phase) * 4);
      ctx.scale(scale, scale);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.lineCap = "round";

      // Swept grey/white gull wings
      ctx.fillStyle = isSunset ? "#EBD8C8" : "#F5F8FA";
      ctx.beginPath();
      ctx.moveTo(-22, flap - 2);
      ctx.quadraticCurveTo(-10, -12 + flap * 0.3, 0, -2);
      ctx.quadraticCurveTo(10, -12 + flap * 0.3, 22, flap - 2);
      ctx.quadraticCurveTo(10, 2, 0, 3);
      ctx.quadraticCurveTo(-10, 2, -22, flap - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Iconic black seagull wingtips
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-22, flap - 2);
      ctx.lineTo(-16, flap - 4);
      ctx.moveTo(22, flap - 2);
      ctx.lineTo(16, flap - 4);
      ctx.stroke();

      // Gull body & yellow beak
      ctx.lineWidth = 1.8;
      ctx.fillStyle = isSunset ? "#F5E4D6" : "#FFFFFF";
      ctx.beginPath();
      ctx.ellipse(2, 2, 9, 4.5, 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#F4B942";
      ctx.beginPath();
      ctx.moveTo(10, 1);
      ctx.lineTo(17, 3);
      ctx.lineTo(10, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wiggling caught silver fish in beak!
      if (carryingFish) {
        const wig = Math.sin(stepT * 14) * 3;
        ctx.fillStyle = "#9EE2F5";
        ctx.beginPath();
        ctx.ellipse(18, 7, 8, 3.2, 0.25 + wig * 0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(25, 9);
        ctx.lineTo(30, 6 + wig);
        ctx.lineTo(30, 12 + wig);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };

    // Animated Stop-Motion Vignette: Diving Seagull Catching a Jumping Fish Above the Waves!
    const drawSeagullCatchingFish = (
      baseX: number,
      waterY: number,
      scale: number,
      stepT: number,
      phase: number,
      isSunset: boolean
    ) => {
      const cycle = ((stepT * 0.24 + phase) % 1 + 1) % 1;
      if (cycle > 0.78) return;
      const t = cycle / 0.78; // 0 -> 0.48 dive & fish jump, 0.48 catch!, 0.48 -> 1.0 gull climbs away with fish!
      const catchX = baseX;
      const catchY = waterY - 46 * scale;

      if (t < 0.48) {
        const p = t / 0.48;
        // Jumping silver fish leaping out of the wave up to the catch apex
        const fx = catchX - (1 - p) * 44 * scale;
        const fy = waterY + 12 - Math.sin(p * Math.PI * 0.5) * 58 * scale;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(-0.65 + p * 0.45);
        ctx.scale(scale, scale);
        ctx.fillStyle = "#9EE2F5";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(-15, -4);
        ctx.lineTo(-15, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Seagull swooping down from upper-left sky straight toward the jumping fish!
        const gx = catchX - (1 - p) * 180 * scale;
        const gy = catchY - (1 - p) * (1 - p) * 145 * scale;
        drawSeagullCutout(gx, gy, scale * 0.96, stepT, phase * 3, isSunset, false);
      } else {
        const p = (t - 0.48) / 0.52;
        // Tiny comic splash ring right at catch moment
        if (p < 0.25) {
          ctx.save();
          ctx.strokeStyle = `rgba(240, 250, 255, ${1 - p * 4})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(catchX, catchY + 6, 8 + p * 45, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        // Seagull climbing up & right into the sky carrying the wiggling fish in its beak!
        const gx = catchX + p * 220 * scale;
        const gy = catchY - Math.pow(p, 1.15) * 155 * scale;
        drawSeagullCutout(gx, gy, scale * 0.96, stepT, phase * 3, isSunset, true);
      }
    };

    // Playful Leaping Dolphin Cutout popping out of waves during DAY!
    const drawDolphinCutout = (
      baseX: number,
      waterY: number,
      scale: number,
      stepT: number,
      phase: number
    ) => {
      // Smooth periodic parabolic leap: pops out of water for 45% of cycle, dives back in
      const cycle = ((stepT * 0.34 + phase) % 1 + 1) % 1;
      if (cycle > 0.52) return;
      const t = cycle / 0.52; // 0 -> 1 across the jump arc
      const arcX = baseX + (t - 0.5) * 140 * scale;
      const arcY = waterY + 26 - Math.sin(t * Math.PI) * 88 * scale;
      const angle = (t - 0.5) * 1.55; // pitches upward on exit, arcs over, dives nose-down!

      ctx.save();
      ctx.translate(arcX, arcY);
      ctx.rotate(angle);
      ctx.scale(scale, scale);
      setShadow(12, 6, 0.32);

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillStyle = "#4D89A8";

      // Arched dolphin body + snout
      ctx.beginPath();
      ctx.moveTo(34, 2);
      ctx.quadraticCurveTo(18, -14, -14, -10);
      ctx.quadraticCurveTo(-34, -6, -42, 4);
      ctx.lineTo(-54, -4); // upper fluke
      ctx.lineTo(-48, 6);
      ctx.lineTo(-54, 14); // lower fluke
      ctx.lineTo(-40, 8);
      ctx.quadraticCurveTo(-14, 10, 14, 6);
      ctx.quadraticCurveTo(26, 7, 34, 2);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Dorsal fin
      ctx.beginPath();
      ctx.moveTo(-2, -10);
      ctx.quadraticCurveTo(-10, -24, -16, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pale belly highlight
      ctx.fillStyle = "#D4E8F0";
      ctx.beginPath();
      ctx.moveTo(24, 3);
      ctx.quadraticCurveTo(2, 9, -22, 6);
      ctx.quadraticCurveTo(2, 2, 24, 3);
      ctx.closePath();
      ctx.fill();

      // Cute eye
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(18, -2, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Little water splash droplets on entry & exit
      if (t < 0.22 || t > 0.78) {
        ctx.save();
        ctx.fillStyle = "rgba(240, 248, 252, 0.85)";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        [-14, 0, 14].forEach((dx, idx) => {
          ctx.beginPath();
          ctx.arc(arcX + dx, waterY - 4 - (idx === 1 ? 8 : 2), 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
        ctx.restore();
      }
    };

    // LEFT-SIDE COASTAL LIGHTHOUSE — Beam ONLY flashes/sweeps onto "Ishwar Patro" at NIGHT!
    const drawLeftLighthouse = (
      lx: number,
      ly: number,
      scale: number,
      stepT: number,
      tod: TimeOfDay
    ) => {
      if (ly < -320 || ly > height + 260) return;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(scale, scale);

      // NIGHT-ONLY FLASHING / SWEEPING LIGHTHOUSE BEAM AIMED RIGHTWARD ONTO "Ishwar Patro"!
      if (tod === "night") {
        // Periodic lighthouse flash-sweep cadence aimed right across the hero name
        const flashCycle = 0.45 + 0.55 * Math.pow(Math.max(0, Math.sin(stepT * 1.45)), 2);
        const sweepAngle = -0.56 + Math.sin(stepT * 0.9) * 0.12;
        const beamLen = width * 0.65 / Math.max(scale, 0.5);

        ctx.save();
        ctx.translate(0, -148);
        ctx.rotate(sweepAngle);
        const bg = ctx.createLinearGradient(0, 0, beamLen, 0);
        bg.addColorStop(0, `rgba(255, 238, 174, ${0.52 * flashCycle})`);
        bg.addColorStop(0.45, `rgba(255, 226, 148, ${0.22 * flashCycle})`);
        bg.addColorStop(1, "rgba(255, 226, 148, 0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(beamLen, -108);
        ctx.lineTo(beamLen, 84);
        ctx.lineTo(0, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      setShadow(18, 8, 0.48);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;

      // Left coastal rocky headland
      ctx.fillStyle = tod === "day" ? "#455866" : "#24323E";
      ctx.beginPath();
      ctx.moveTo(-120, 74);
      ctx.lineTo(-100, 4);
      ctx.lineTo(44, -2);
      ctx.lineTo(106, 36);
      ctx.lineTo(126, 74);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Small keeper's cottage to the left/base
      ctx.fillStyle = tod === "day" ? "#D9755A" : "#A8523D";
      ctx.fillRect(-74, -44, 52, 46);
      ctx.strokeRect(-74, -44, 52, 46);
      ctx.fillStyle = "#5C4234";
      ctx.beginPath();
      ctx.moveTo(-80, -44);
      ctx.lineTo(-48, -68);
      ctx.lineTo(-16, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = tod === "night" ? "#FFE082" : "#384E60";
      ctx.fillRect(-58, -32, 16, 18);
      ctx.strokeRect(-58, -32, 16, 18);

      // Tapered Lighthouse Tower
      ctx.fillStyle = tod === "day" ? "#F4EFE0" : "#DDD5C0";
      ctx.beginPath();
      ctx.moveTo(-26, 2);
      ctx.lineTo(-17, -126);
      ctx.lineTo(17, -126);
      ctx.lineTo(26, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crimson maritime stripes
      ctx.fillStyle = tod === "day" ? "#C94C38" : "#A63E2E";
      ctx.fillRect(-23, -52, 46, 26);
      ctx.strokeRect(-23, -52, 46, 26);
      ctx.fillRect(-20, -104, 40, 22);
      ctx.strokeRect(-20, -104, 40, 22);

      // Gallery deck & iron rail
      ctx.fillStyle = "#2A2422";
      ctx.fillRect(-24, -132, 48, 7);
      ctx.strokeRect(-24, -132, 48, 7);

      // Lantern room (bright glowing yellow at NIGHT, cool reflective glass in DAY/EVENING)
      ctx.fillStyle = tod === "night" ? "#FFF0A6" : tod === "sunset" ? "#F2C49B" : "#BCE0EC";
      ctx.fillRect(-14, -158, 28, 26);
      ctx.strokeRect(-14, -158, 28, 26);
      // Mullions
      ctx.beginPath();
      ctx.moveTo(-4, -158);
      ctx.lineTo(-4, -132);
      ctx.moveTo(5, -158);
      ctx.lineTo(5, -132);
      ctx.stroke();

      // Cupola roof & spire
      ctx.fillStyle = "#9C4232";
      ctx.beginPath();
      ctx.moveTo(-18, -158);
      ctx.quadraticCurveTo(0, -184, 18, -158);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    // ENLARGED, CLOSER, HIGH-DETAIL RESEARCH SHIP ON THE RIGHT!
    const drawResearchShipCutout = (
      sx: number,
      sy: number,
      scale: number,
      stepT: number,
      tod: TimeOfDay
    ) => {
      if (sy < -360 || sy > height + 360) return;
      ctx.save();
      const rock = Math.sin(stepT * 2.0) * 0.036;
      const bob = Math.cos(stepT * 2.0) * 5;
      ctx.translate(sx, sy + bob);
      ctx.rotate(rock);
      ctx.scale(scale, scale);
      setShadow(24, 12, 0.5);

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;

      // 1. Main Detailed Ship Hull (flared bow on left, stern launch deck on right/center)
      ctx.fillStyle = tod === "day" ? "#2E4A62" : "#223648";
      ctx.beginPath();
      ctx.moveTo(-160, -14);
      ctx.lineTo(156, -8);
      ctx.lineTo(132, 38);
      ctx.lineTo(-124, 38);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Terracotta anti-fouling lower hull stripe
      ctx.fillStyle = tod === "day" ? "#C9523D" : "#A64433";
      ctx.beginPath();
      ctx.moveTo(-136, 18);
      ctx.lineTo(142, 18);
      ctx.lineTo(132, 38);
      ctx.lineTo(-124, 38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White hull sheer trim line + riveted deck railing
      ctx.strokeStyle = "#EFEAE0";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-152, -4);
      ctx.lineTo(150, -2);
      ctx.stroke();

      // Deck railing posts
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-152, -24);
      ctx.lineTo(-56, -24);
      for (let rx = -148; rx <= -60; rx += 18) {
        ctx.moveTo(rx, -24);
        ctx.lineTo(rx, -12);
      }
      ctx.stroke();

      // Hanging ship anchor on bow
      ctx.fillStyle = "#3E4B56";
      ctx.beginPath();
      ctx.arc(-122, 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 2. Detailed Multi-Tier Superstructure & Bridge
      ctx.lineWidth = 2.5;
      ctx.fillStyle = tod === "day" ? "#F2ECE0" : "#DED6C4";
      // Lower deckhouse
      ctx.fillRect(-38, -56, 126, 46);
      ctx.strokeRect(-38, -56, 126, 46);
      // Upper bridge deck
      ctx.fillRect(-16, -96, 82, 40);
      ctx.strokeRect(-16, -96, 82, 40);
      // Bridge roof visor
      ctx.fillStyle = "#3A4E5E";
      ctx.fillRect(-24, -102, 98, 8);
      ctx.strokeRect(-24, -102, 98, 8);

      // Bridge panoramic windows (warm glow at Night/Sunset, sky-blue glass in Day)
      ctx.fillStyle = tod === "day" ? "#7FC2D9" : "#FFE082";
      ctx.fillRect(-6, -86, 60, 16);
      ctx.strokeRect(-6, -86, 60, 16);
      // Window mullions
      [14, 34].forEach((mx) => {
        ctx.beginPath();
        ctx.moveTo(mx, -86);
        ctx.lineTo(mx, -70);
        ctx.stroke();
      });

      // Lower deck cabin portholes & red-white life ring buoy!
      [-18, 6, 30, 54].forEach((px) => {
        ctx.fillStyle = tod === "day" ? "#7FC2D9" : "#FFE082";
        ctx.beginPath();
        ctx.arc(px, -34, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      // Life ring buoy mounted on side
      ctx.strokeStyle = "#D64933";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(74, -34, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // 3. Radar Mast & Rotating Dish + Puffing Smokestack
      ctx.lineWidth = 2.4;
      ctx.fillStyle = "#B05B40";
      ctx.fillRect(46, -124, 16, 24);
      ctx.strokeRect(46, -124, 16, 24);
      // Stop-motion smoke puffs
      const smk = Math.floor(stepT * 2.2) % 3;
      for (let i = 0; i < 3; i++) {
        const k = (i + smk) % 3;
        ctx.fillStyle = tod === "day" ? "rgba(255,255,255,0.52)" : "rgba(224,232,240,0.34)";
        ctx.beginPath();
        ctx.arc(62 + k * 15, -134 - k * 14, 6 + k * 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Communications mast & rotating radar bar
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(14, -102);
      ctx.lineTo(14, -136);
      const radW = 14 * Math.cos(stepT * 2.5);
      ctx.moveTo(14 - radW, -126);
      ctx.lineTo(14 + radW, -126);
      ctx.stroke();
      // Masthead light
      ctx.fillStyle = "#FFE894";
      ctx.beginPath();
      ctx.arc(14, -138, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Wooden deck cargo crates
      ctx.fillStyle = "#9C754B";
      ctx.fillRect(-74, -26, 24, 16);
      ctx.strokeRect(-74, -26, 24, 16);

      // 4. Heavy Brass A-Frame Launch Crane on Left Fore-Deck (drops the Ocean Pod at x = -112, y = -72!)
      ctx.fillStyle = "#B5894C";
      ctx.beginPath();
      ctx.moveTo(-42, -12);
      ctx.lineTo(-108, -76);
      ctx.lineTo(-120, -70);
      ctx.lineTo(-58, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Winch pulley wheel at crane tip (-112, -72)
      ctx.fillStyle = "#5C4428";
      ctx.beginPath();
      ctx.arc(-112, -72, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    // UPGRADED HIGH-DETAIL OCEAN POD (Nautilus-Style Cabled Deep-Sea Bathyscaphe with Rotating Hatch Wheel!)
    const drawOceanPodCutout = (
      sx: number,
      sy: number,
      cableTopX: number,
      cableTopY: number,
      scale: number,
      stepT: number,
      knobTurnT: number,
      hatchOpen: number
    ) => {
      ctx.save();

      // Continuous taut inked steel/copper cable locked directly into the ship's crane pulley wheel!
      const topAttachY = sy - 58 * scale;
      const topY = Math.min(cableTopY, topAttachY);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.moveTo(cableTopX, topY);
      ctx.lineTo(sx, topAttachY);
      ctx.stroke();

      ctx.strokeStyle = "#C69A58";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(cableTopX, topY);
      ctx.lineTo(sx, topAttachY);
      ctx.stroke();
      ctx.setLineDash([]);

      const sway = knobTurnT > 0.02 || hatchOpen > 0.02 ? 0 : Math.sin(stepT * 2.2) * 0.04;
      ctx.translate(sx, sy);
      ctx.rotate(sway);
      ctx.scale(scale, scale);

      // Twin volumetric headlight beams shining left into the ocean
      const bGrad = ctx.createLinearGradient(-52, 4, -340, 82);
      bGrad.addColorStop(0, "rgba(255, 238, 174, 0.42)");
      bGrad.addColorStop(0.5, "rgba(131, 215, 234, 0.16)");
      bGrad.addColorStop(1, "rgba(131, 215, 234, 0)");
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(-48, -14);
      ctx.lineTo(-340, -18);
      ctx.lineTo(-300, 138);
      ctx.lineTo(-42, 26);
      ctx.closePath();
      ctx.fill();

      setShadow(22, 10, 0.55);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;

      // Upper cable winch turret + antenna
      ctx.fillStyle = "#8C683B";
      ctx.beginPath();
      ctx.roundRect(-16, -60, 32, 20, 6);
      ctx.fill();
      ctx.stroke();
      // Top yellow beacon lamp
      const lampOn = Math.floor(stepT * 3) % 2 === 0;
      ctx.fillStyle = lampOn ? "#FFE88A" : "#C49A48";
      ctx.beginPath();
      ctx.arc(0, -64, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Armored Landing Skids + Hydraulic Struts
      ctx.fillStyle = "#3E4C58";
      ctx.fillRect(-46, 42, 92, 9);
      ctx.strokeRect(-46, 42, 92, 9);
      ctx.fillRect(-30, 30, 8, 14);
      ctx.strokeRect(-30, 30, 8, 14);
      ctx.fillRect(22, 30, 8, 14);
      ctx.strokeRect(22, 30, 8, 14);

      // Articulated Mechanical Sample Claw Arm underneath (gently moving!)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-24, 30);
      ctx.lineTo(-48, 48 + Math.sin(stepT * 2.8) * 3);
      ctx.lineTo(-64, 42 + Math.sin(stepT * 2.8) * 5);
      ctx.stroke();

      // Rear Propeller Shroud & Spinning Blades
      ctx.fillStyle = "#7D5E38";
      ctx.fillRect(54, -22, 16, 44);
      ctx.strokeRect(54, -22, 16, 44);
      if (knobTurnT < 0.1 && hatchOpen < 0.05) {
        const blade = Math.abs(Math.sin(stepT * 10)) * 18 + 4;
        ctx.fillStyle = "#C9A15C";
        ctx.fillRect(70, -blade, 7, blade * 2);
        ctx.strokeRect(70, -blade, 7, blade * 2);
      }

      // Main Spherical-Capsule Pressure Hull (Weathered Warm Ivory + Brass Ribs)
      ctx.fillStyle = "#E4DBC4";
      ctx.beginPath();
      ctx.roundRect(-58, -42, 116, 80, 38);
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Brass equatorial armor band + ballast tank cylinder
      ctx.fillStyle = "#B88C4C";
      ctx.fillRect(-16, -42, 30, 80);
      ctx.strokeRect(-16, -42, 30, 80);

      // Lower pressurized oxygen ballast cylinder
      ctx.fillStyle = "#C96A4B";
      ctx.beginPath();
      ctx.roundRect(-22, 22, 44, 14, 7);
      ctx.fill();
      ctx.stroke();

      // Bolted Panoramic Glass Nose Viewport (with specular reflection)
      ctx.fillStyle = "#6E5230";
      ctx.beginPath();
      ctx.arc(-30, -2, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#FFE79A";
      ctx.beginPath();
      ctx.arc(-30, -2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glass reflection crescent
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      ctx.beginPath();
      ctx.arc(-36, -8, 5, 0, Math.PI * 2);
      ctx.fill();

      // Twin mounted spotlight housings above/below nose
      ctx.fillStyle = "#3E4C58";
      ctx.fillRect(-48, -28, 12, 8);
      ctx.strokeRect(-48, -28, 12, 8);

      // Side Airlock Door Frame
      ctx.fillStyle = hatchOpen > 0.04 ? "#10212E" : "#9A7440";
      ctx.beginPath();
      ctx.roundRect(18, -16, 26, 36, 7);
      ctx.fill();
      ctx.stroke();

      // Warm amber interior glow inside open airlock + unfolding boarding step
      if (hatchOpen > 0.04) {
        const innerGlow = ctx.createRadialGradient(31, 0, 2, 31, 2, 18);
        innerGlow.addColorStop(0, `rgba(255, 224, 140, ${0.42 * hatchOpen})`);
        innerGlow.addColorStop(1, "rgba(16, 33, 46, 0)");
        ctx.fillStyle = innerGlow;
        ctx.fillRect(19, -15, 24, 34);

        // Unfolding steel boarding ramp/step
        ctx.fillStyle = "#526270";
        ctx.beginPath();
        ctx.moveTo(20, 20);
        ctx.lineTo(42, 20);
        ctx.lineTo(42 - hatchOpen * 10, 20 + hatchOpen * 22);
        ctx.lineTo(20 - hatchOpen * 14, 20 + hatchOpen * 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Animated Airlock Door Leaf + Rotating Brass Wheel/Doorknob!
      // Stage 1: knobTurnT (0 -> 1) spins the brass 4-spoke door wheel 2 full turns
      // Stage 2: hatchOpen (0 -> 1) swings the door leaf outward on its right hinge (x = 44)
      ctx.save();
      ctx.translate(44, 2);
      const leafWidth = 26 * (1 - hatchOpen * 0.65);
      if (hatchOpen <= 0.04) {
        // Closed door with rotating brass wheel knob centered at (-13, 0)
        ctx.save();
        ctx.translate(-13, 0);
        ctx.rotate(knobTurnT * Math.PI * 3.5);
        // Outer brass wheel rim
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#E8C37A";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
        ctx.stroke();
        // 4 rotating spokes so the turn is unmistakably visible!
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        for (let sp = 0; sp < 4; sp++) {
          const ang = (sp * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * 8.5, Math.sin(ang) * 8.5);
          ctx.stroke();
        }
        // Center red/brass hub cap
        ctx.fillStyle = knobTurnT > 0.1 ? "#39FF88" : "#C96A4B";
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        // Swinging open brass hatch door pivoted on right hinge
        ctx.fillStyle = "#AD844A";
        ctx.beginPath();
        ctx.roundRect(0, -18, Math.max(8, leafWidth), 36, 4);
        ctx.fill();
        ctx.stroke();
        // Side profile of the turned door wheel on the open leaf
        ctx.fillStyle = "#E8C37A";
        ctx.fillRect(Math.max(8, leafWidth) - 2, -6, 4, 12);
        ctx.strokeRect(Math.max(8, leafWidth) - 2, -6, 4, 12);
      }
      ctx.restore();

      // Pressurized airlock release bubbles popping out while wheel unlocks!
      if (knobTurnT > 0.08 && knobTurnT < 0.98) {
        ctx.save();
        ctx.strokeStyle = "rgba(210, 245, 255, 0.85)";
        ctx.fillStyle = "rgba(131, 215, 234, 0.4)";
        ctx.lineWidth = 1.4;
        for (let b = 0; b < 5; b++) {
          const bx = 22 + ((b * 9 + stepT * 18) % 24);
          const by = -16 - ((stepT * 42 + b * 11) % 30);
          ctx.beginPath();
          ctx.arc(bx, by, 2.2 + (b % 2) * 1.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
    };

    // Detailed Hand-Inked Octopus with S-Curved Spiral Tentacles & Suction Cups (Shallow Reef)
    const drawOctopusCutout = (ox: number, oy: number, scale: number, stepT: number) => {
      if (oy < -200 || oy > height + 200) return;
      ctx.save();
      ctx.translate(ox, oy + Math.sin(stepT * 2.0) * 7);
      ctx.scale(scale, scale);
      setShadow(18, 8, 0.45);

      // 8 graceful S-curved tapering tentacles with curled tips
      const tentacleSpecs = [
        { ax: -26, bx: -68, cy: 18, ex: -84, ey: 44, phase: 0.2 },
        { ax: -18, bx: -48, cy: 36, ex: -62, ey: 68, phase: 1.1 },
        { ax: -10, bx: -26, cy: 48, ex: -32, ey: 82, phase: 2.0 },
        { ax: -2, bx: -8, cy: 54, ex: -4, ey: 86, phase: 2.9 },
        { ax: 6, bx: 18, cy: 52, ex: 26, ey: 82, phase: 3.7 },
        { ax: 14, bx: 38, cy: 44, ex: 54, ey: 70, phase: 4.5 },
        { ax: 22, bx: 58, cy: 30, ex: 76, ey: 52, phase: 5.3 },
        { ax: 28, bx: 68, cy: 10, ex: 86, ey: 24, phase: 6.1 },
      ];

      tentacleSpecs.forEach((t, idx) => {
        const w = Math.sin(stepT * 3.0 + t.phase) * 10;
        const tipX = t.ex + w * 0.7;
        const tipY = t.ey + Math.cos(stepT * 2.6 + t.phase) * 8;

        ctx.lineCap = "round";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 11.5;
        ctx.beginPath();
        ctx.moveTo(t.ax, 10);
        ctx.bezierCurveTo(t.bx, t.cy + w * 0.3, t.ex - w * 0.4, t.ey - 10, tipX, tipY);
        ctx.stroke();

        ctx.strokeStyle = idx % 2 === 0 ? "#B84C3E" : "#C95A47";
        ctx.lineWidth = 7.2;
        ctx.stroke();

        // Pale suction-cup dots along underside
        ctx.fillStyle = "#F0D2B8";
        const mx = (t.bx + tipX) * 0.5;
        const my = (t.cy + tipY) * 0.5 + 3;
        ctx.beginPath();
        ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
        ctx.arc((t.ax + mx) * 0.5, (14 + my) * 0.5 + 2, 2.4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Sculpted organic pear-shaped mantle head
      ctx.fillStyle = "#C95A47";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-26, 8);
      ctx.bezierCurveTo(-36, -18, -22, -46, 4, -44);
      ctx.bezierCurveTo(32, -42, 38, -12, 26, 8);
      ctx.quadraticCurveTo(0, 18, -26, 8);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Subtle mottled mantle spots
      ctx.fillStyle = "#A23E32";
      ctx.beginPath();
      ctx.ellipse(8, -28, 7, 4.5, 0.3, 0, Math.PI * 2);
      ctx.ellipse(-10, -22, 5, 3.5, -0.2, 0, Math.PI * 2);
      ctx.ellipse(18, -14, 4, 3, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Expressive sleek half-lidded eyes (cool comic character!)
      [-11, 10].forEach((ex) => {
        ctx.fillStyle = "#F7E6B5";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(ex, -4, 6.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Horizontal octopus pupil
        ctx.fillStyle = INK;
        ctx.fillRect(ex - 3.5, -5, 7, 2.4);

        // Brow ridge
        ctx.beginPath();
        ctx.moveTo(ex - 7, -8);
        ctx.lineTo(ex + 7, -7);
        ctx.stroke();
      });

      ctx.restore();
    };

    // Graceful Sea Turtle Cutout with Hinged Flippers (Shallow Reef)
    const drawTurtleCutout = (tx: number, ty: number, scale: number, stepT: number) => {
      if (ty < -120 || ty > height + 120) return;
      ctx.save();
      ctx.translate(tx, ty + Math.sin(stepT * 2.0) * 8);
      ctx.scale(scale, scale);
      ctx.rotate(-0.1 + Math.sin(stepT * 1.4) * 0.05);
      setShadow(12, 6, 0.36);

      const flap = Math.sin(stepT * 4.0) * 0.38;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillStyle = "#628E76";

      ctx.save();
      ctx.rotate(flap);
      ctx.beginPath();
      ctx.ellipse(4, -20, 7, 19, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate(-flap * 0.85);
      ctx.beginPath();
      ctx.ellipse(4, 20, 7, 19, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#4B735F";
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Shell hexagonal pattern line
      ctx.strokeStyle = "rgba(13,21,32,0.5)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillStyle = "#628E76";
      ctx.beginPath();
      ctx.ellipse(30, 0, 9, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // Gliding Manta Ray Cutout (Mid-Deep Ocean)
    const drawMantaCutout = (mx: number, my: number, scale: number, stepT: number) => {
      if (my < -140 || my > height + 140) return;
      ctx.save();
      ctx.translate(mx, my + Math.sin(stepT * 1.6) * 10);
      ctx.scale(scale, scale);
      setShadow(14, 7, 0.4);
      const wing = Math.sin(stepT * 3.0) * 14;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = "#2E546E";

      ctx.beginPath();
      ctx.moveTo(44, 0);
      ctx.quadraticCurveTo(10, -16, -14, -56 + wing);
      ctx.quadraticCurveTo(-24, -14, -36, 0);
      ctx.quadraticCurveTo(-24, 14, -14, 56 - wing);
      ctx.quadraticCurveTo(10, 16, 44, 0);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Whip tail
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.quadraticCurveTo(-62, Math.sin(stepT * 3) * 8, -88, Math.sin(stepT * 3 + 1) * 12);
      ctx.stroke();
      ctx.restore();
    };

    // Bioluminescent Deep-Sea Anglerfish Cutout with Glowing Lantern Lure (Twilight / Abyss)!
    const drawAnglerfishCutout = (ax: number, ay: number, scale: number, stepT: number) => {
      if (ay < -140 || ay > height + 140) return;
      ctx.save();
      ctx.translate(ax, ay + Math.sin(stepT * 1.8) * 8);
      ctx.scale(scale, scale);
      setShadow(16, 8, 0.55);

      const lureBob = Math.sin(stepT * 3.5) * 4;
      // Glowing esca lantern bloom
      const glow = ctx.createRadialGradient(-56, -24 + lureBob, 2, -56, -24 + lureBob, 38);
      glow.addColorStop(0, "rgba(131, 240, 248, 0.85)");
      glow.addColorStop(0.45, "rgba(131, 215, 234, 0.28)");
      glow.addColorStop(1, "rgba(131, 215, 234, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(-56, -24 + lureBob, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;

      // Dangling fishing stalk
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.quadraticCurveTo(-40, -46, -56, -24 + lureBob);
      ctx.stroke();
      ctx.fillStyle = "#B8F8FF";
      ctx.beginPath();
      ctx.arc(-56, -24 + lureBob, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tail fin
      ctx.fillStyle = "#2A3948";
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.lineTo(54, -18 + lureBob);
      ctx.lineTo(50, 18 + lureBob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Chunky deep-sea body
      ctx.fillStyle = "#364758";
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Jaw & tiny comic teeth
      ctx.fillStyle = "#16202B";
      ctx.beginPath();
      ctx.moveTo(-34, 6);
      ctx.lineTo(-10, 12);
      ctx.lineTo(-30, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#F2EEDB";
      [-30, -24, -18].forEach((tx) => {
        ctx.beginPath();
        ctx.moveTo(tx, 14);
        ctx.lineTo(tx + 2, 8);
        ctx.lineTo(tx + 4, 15);
        ctx.fill();
      });

      // Glowing yellow eye
      ctx.fillStyle = "#FFE58F";
      ctx.beginPath();
      ctx.arc(-18, -7, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const drawSharkCutout = (sx: number, sy: number, scale: number, dir: number, stepT: number) => {
      if (sy < -140 || sy > height + 140) return;
      ctx.save();
      ctx.translate(sx, sy + Math.sin(stepT * 2.0) * 8);
      if (dir < 0) ctx.scale(-scale, scale);
      else ctx.scale(scale, scale);
      setShadow(16, 8, 0.45);
      const wag = Math.sin(stepT * 4.5) * 10;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "#486376";
      ctx.beginPath();
      ctx.moveTo(-64, 0);
      ctx.lineTo(-104, -32 + wag);
      ctx.lineTo(-86, wag * 0.3);
      ctx.lineTo(-100, 26 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, -18);
      ctx.lineTo(-22, -52);
      ctx.lineTo(18, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#5B788C";
      ctx.beginPath();
      ctx.moveTo(82, 4);
      ctx.quadraticCurveTo(38, -28, -68, -4);
      ctx.quadraticCurveTo(-10, 26, 82, 4);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();
      ctx.fillStyle = "#C6D4DC";
      ctx.beginPath();
      ctx.moveTo(74, 6);
      ctx.quadraticCurveTo(20, 22, -46, 8);
      ctx.quadraticCurveTo(18, 12, 74, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(54, -4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawWhaleCutout = (wx: number, wy: number, scale: number, stepT: number) => {
      if (wy < -220 || wy > height + 220) return;
      ctx.save();
      ctx.translate(wx, wy + Math.sin(stepT * 1.2) * 12);
      ctx.scale(scale, scale);
      setShadow(24, 12, 0.5);
      const fluke = Math.sin(stepT * 2.2) * 14;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.fillStyle = "#264359";
      ctx.beginPath();
      ctx.moveTo(118, 6);
      ctx.quadraticCurveTo(156, -24 + fluke, 178, -32 + fluke);
      ctx.quadraticCurveTo(162, 6 + fluke * 0.4, 176, 36 + fluke);
      ctx.quadraticCurveTo(150, 22 + fluke * 0.4, 118, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#315570";
      ctx.beginPath();
      ctx.moveTo(-132, 16);
      ctx.quadraticCurveTo(-136, -42, -52, -48);
      ctx.quadraticCurveTo(46, -50, 124, 6);
      ctx.quadraticCurveTo(42, 46, -68, 42);
      ctx.quadraticCurveTo(-124, 38, -132, 16);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();
      ctx.fillStyle = "#95B3C2";
      ctx.beginPath();
      ctx.moveTo(-128, 18);
      ctx.quadraticCurveTo(-72, 42, 18, 34);
      ctx.quadraticCurveTo(-56, 20, -128, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(-34, 24);
      ctx.rotate(0.25 + Math.sin(stepT * 1.8) * 0.14);
      ctx.fillStyle = "#294961";
      ctx.beginPath();
      ctx.ellipse(16, 14, 32, 11, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#F2EEDB";
      ctx.beginPath();
      ctx.arc(-96, 8, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-97, 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Orca (Killer Whale) Cutout — Jet-Black & Crisp-White with Tall Dorsal Fin & Eye Patch!
    const drawOrcaCutout = (ox: number, oy: number, scale: number, stepT: number) => {
      if (oy < -180 || oy > height + 180) return;
      ctx.save();
      ctx.translate(ox, oy + Math.sin(stepT * 1.5) * 10);
      ctx.scale(scale, scale);
      setShadow(20, 10, 0.5);
      const fluke = Math.sin(stepT * 2.8) * 11;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;

      // Tail flukes
      ctx.fillStyle = "#141D26";
      ctx.beginPath();
      ctx.moveTo(-90, 4);
      ctx.quadraticCurveTo(-122, -22 + fluke, -138, -26 + fluke);
      ctx.quadraticCurveTo(-124, 4 + fluke * 0.4, -136, 28 + fluke);
      ctx.quadraticCurveTo(-114, 16 + fluke * 0.4, -90, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tall iconic Orca dorsal fin
      ctx.beginPath();
      ctx.moveTo(-8, -24);
      ctx.quadraticCurveTo(-24, -76, -42, -72);
      ctx.quadraticCurveTo(-26, -38, -36, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sleek black Orca body
      ctx.beginPath();
      ctx.moveTo(96, 8);
      ctx.quadraticCurveTo(86, -24, 24, -30);
      ctx.quadraticCurveTo(-40, -30, -94, 4);
      ctx.quadraticCurveTo(-40, 28, 34, 26);
      ctx.quadraticCurveTo(82, 24, 96, 8);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Crisp white Orca underbelly & flank sweep
      ctx.fillStyle = "#F2F6FA";
      ctx.beginPath();
      ctx.moveTo(90, 10);
      ctx.quadraticCurveTo(48, 26, -20, 22);
      ctx.quadraticCurveTo(-4, 6, -34, 6);
      ctx.quadraticCurveTo(22, 16, 90, 10);
      ctx.closePath();
      ctx.fill();

      // Signature white Orca eye patch & grey saddle patch
      ctx.beginPath();
      ctx.ellipse(54, -8, 13, 5.5, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(180, 198, 212, 0.42)";
      ctx.beginPath();
      ctx.ellipse(-28, -14, 14, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Pectoral flipper
      ctx.fillStyle = "#141D26";
      ctx.beginPath();
      ctx.ellipse(26, 22, 22, 9, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // Great White Shark Cutout — Pointed Snout, 5 Gill Slits, Stark White Belly & Toothy Grin!
    const drawWhiteSharkCutout = (sx: number, sy: number, scale: number, dir: number, stepT: number) => {
      if (sy < -150 || sy > height + 150) return;
      ctx.save();
      ctx.translate(sx, sy + Math.sin(stepT * 2.0) * 8);
      ctx.scale(dir < 0 ? -scale : scale, scale);
      setShadow(18, 8, 0.46);
      const wag = Math.sin(stepT * 4.5) * 11;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;

      // Crescent caudal tail
      ctx.fillStyle = "#5B6E7D";
      ctx.beginPath();
      ctx.moveTo(-68, 0);
      ctx.lineTo(-112, -38 + wag);
      ctx.lineTo(-92, wag * 0.25);
      ctx.lineTo(-106, 30 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sharp dorsal fin
      ctx.beginPath();
      ctx.moveTo(-4, -20);
      ctx.lineTo(-22, -58);
      ctx.lineTo(22, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upper slate-grey body
      ctx.fillStyle = "#6C8090";
      ctx.beginPath();
      ctx.moveTo(92, 2);
      ctx.quadraticCurveTo(42, -32, -72, -4);
      ctx.quadraticCurveTo(-12, 28, 92, 2);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Stark bright-white Great White underbelly
      ctx.fillStyle = "#EDF3F7";
      ctx.beginPath();
      ctx.moveTo(86, 4);
      ctx.quadraticCurveTo(22, 26, -54, 10);
      ctx.quadraticCurveTo(18, 12, 86, 4);
      ctx.closePath();
      ctx.fill();

      // 5 gill slits + toothy jaw
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      for (let g = 0; g < 5; g++) {
        ctx.beginPath();
        ctx.moveTo(30 - g * 5.5, -2);
        ctx.lineTo(29 - g * 5.5, 9);
        ctx.stroke();
      }
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.moveTo(52, 10);
      ctx.lineTo(56, 15);
      ctx.lineTo(60, 10);
      ctx.lineTo(64, 14);
      ctx.lineTo(68, 9);
      ctx.fill();
      ctx.stroke();

      // Dark bead eye
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(62, -5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Hand-Inked Squid Cutout (Jet-Propelling Arrow Mantle & Trailing Tentacles!)
    const drawSquidCutout = (qx: number, qy: number, scale: number, stepT: number, phase: number) => {
      if (qy < -120 || qy > height + 120) return;
      ctx.save();
      const jet = Math.sin(stepT * 3.8 + phase) * 8;
      ctx.translate(qx + jet, qy + Math.sin(stepT * 2 + phase) * 6);
      ctx.scale(scale, scale);
      setShadow(12, 6, 0.4);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;

      // Trailing tentacles
      for (let t = -2; t <= 2; t++) {
        const wave = Math.sin(stepT * 5 + phase + t) * 7;
        ctx.strokeStyle = "#E898A8";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-18, t * 4);
        ctx.quadraticCurveTo(-42, t * 6 + wave, -62, t * 5 - wave);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Arrow-tip fins + torpedo mantle
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.fillStyle = "#DF7F92";
      ctx.beginPath();
      ctx.moveTo(38, 0);
      ctx.lineTo(14, -18);
      ctx.lineTo(10, 0);
      ctx.lineTo(14, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#EB96A6";
      ctx.beginPath();
      ctx.moveTo(34, 0);
      ctx.quadraticCurveTo(8, -13, -20, -9);
      ctx.lineTo(-20, 9);
      ctx.quadraticCurveTo(8, 13, 34, 0);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Big expressive squid eye
      ctx.fillStyle = "#FFF5D6";
      ctx.beginPath();
      ctx.arc(-10, -2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-11, -2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Coral-Pink Shrimp / Prawn Cutout with Long Curved Antennae!
    const drawShrimpCutout = (rx: number, ry: number, scale: number, dir: number, stepT: number, phase: number) => {
      if (ry < -80 || ry > height + 80) return;
      ctx.save();
      ctx.translate(rx, ry + Math.sin(stepT * 4 + phase) * 5);
      ctx.scale(dir < 0 ? -scale : scale, scale);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;

      // Long sweeping antennae whiskers
      ctx.strokeStyle = "rgba(255, 198, 174, 0.85)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(14, -3);
      ctx.quadraticCurveTo(28, -16, 40, -10 + Math.sin(stepT * 6 + phase) * 3);
      ctx.moveTo(14, -1);
      ctx.quadraticCurveTo(26, -8, 36, -2);
      ctx.stroke();

      // Segmented curved prawn body
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.fillStyle = "#F28D72";
      ctx.beginPath();
      ctx.moveTo(16, -2);
      ctx.quadraticCurveTo(2, -13, -14, -4);
      ctx.quadraticCurveTo(-22, 4, -18, 12);
      ctx.lineTo(-10, 9);
      ctx.quadraticCurveTo(-11, 2, -2, 1);
      ctx.quadraticCurveTo(8, 2, 16, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tiny black bead eye
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(12, -4, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Bioluminescent Deep-Sea Glow Fish Cutout!
    const drawGlowFishCutout = (gx: number, gy: number, scale: number, dir: number, stepT: number, phase: number) => {
      if (gy < -80 || gy > height + 80) return;
      ctx.save();
      ctx.translate(gx, gy + Math.sin(stepT * 3 + phase) * 6);
      ctx.scale(dir < 0 ? -scale : scale, scale);
      const pulse = 0.72 + 0.28 * Math.sin(stepT * 5 + phase);
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      halo.addColorStop(0, `rgba(92, 245, 255, ${0.42 * pulse})`);
      halo.addColorStop(1, "rgba(92, 245, 255, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      const wag = Math.sin(stepT * 8 + phase) * 4;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.fillStyle = "#1D6B82";
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(-22, -7 + wag);
      ctx.lineTo(-22, 7 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing neon-cyan lateral spots
      ctx.fillStyle = "#7CFFFF";
      [-5, 0, 5].forEach((dx) => {
        ctx.beginPath();
        ctx.arc(dx, 0, 2.0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    };

    // Undulating Electric Eel Cutout with Animated Jagged Cyan/Yellow Lightning Arcs!
    const drawElectricEelCutout = (ex: number, ey: number, scale: number, dir: number, stepT: number, phase: number) => {
      if (ey < -100 || ey > height + 100) return;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(dir < 0 ? -scale : scale, scale);
      setShadow(12, 5, 0.42);

      // Sinuous ribbon body
      const pts: [number, number][] = [];
      for (let i = 0; i <= 7; i++) {
        const px = 48 - i * 16;
        const py = Math.sin(stepT * 5.5 + phase + i * 0.85) * 11;
        pts.push([px, py]);
      }

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();

      ctx.strokeStyle = "#2E5B66";
      ctx.lineWidth = 9.5;
      ctx.stroke();
      clearShadow();

      // Bright yellow-gold belly stripe
      ctx.strokeStyle = "#F5D061";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py + 3) : ctx.lineTo(px, py + 3)));
      ctx.stroke();

      // Animated jagged neon-cyan electric discharge sparks!
      if (Math.floor(stepT * 6 + phase) % 2 === 0) {
        ctx.strokeStyle = "#7CFFFF";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(30, pts[1][1] - 9);
        ctx.lineTo(18, pts[2][1] - 18);
        ctx.lineTo(6, pts[3][1] - 8);
        ctx.lineTo(-10, pts[4][1] - 19);
        ctx.lineTo(-24, pts[5][1] - 9);
        ctx.stroke();
      }

      // Eel eye
      ctx.fillStyle = "#FFE87A";
      ctx.beginPath();
      ctx.arc(46, pts[0][1] - 2, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Scuttling Seabed Crab Cutout with Raised Snapping Pincers!
    const drawCrabCutout = (cx: number, cy: number, scale: number, stepT: number, phase: number) => {
      ctx.save();
      const scuttle = Math.sin(stepT * 2.2 + phase) * 26;
      ctx.translate(cx + scuttle, cy + Math.abs(Math.sin(stepT * 8 + phase)) * -2);
      ctx.scale(scale, scale);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;

      // 6 scuttling legs
      const legKick = Math.sin(stepT * 10 + phase) * 3;
      [-1, 1].forEach((side) => {
        for (let l = 0; l < 3; l++) {
          ctx.beginPath();
          ctx.moveTo(side * 10, 2 + l * 3);
          ctx.lineTo(side * (19 + l * 2), 8 + l * 3 + (l % 2 === 0 ? legKick : -legKick));
          ctx.stroke();
        }
      });

      // Raised snapping pincer claws
      const snap = Math.abs(Math.sin(stepT * 5 + phase)) * 4;
      ctx.fillStyle = "#D9563F";
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(side * 11, -3);
        ctx.lineTo(side * 18, -14 - snap);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(side * 19, -16 - snap, 5.5, 0.3, Math.PI * 1.85);
        ctx.fill();
        ctx.stroke();
      });

      // Rounded crab shell
      ctx.fillStyle = "#E0634A";
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute stalk eyes
      ctx.fillStyle = "#FFF8E8";
      [-5, 5].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, -10, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex, -10, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFF8E8";
      });
      ctx.restore();
    };

    // 5-Pointed Seabed Starfish Cutout!
    const drawStarfishCutout = (sx: number, sy: number, scale: number, rot: number, color: string) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.scale(scale, scale);
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 15 : 6.2;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const drawFishCutout = (
      x: number,
      y: number,
      size: number,
      dir: number,
      color: string,
      stepT: number,
      phase: number
    ) => {
      if (y < -40 || y > height + 40) return;
      ctx.save();
      ctx.translate(x, y + Math.sin(stepT * 3 + phase) * 5);
      if (dir < 0) ctx.scale(-1, 1);
      const wag = Math.sin(stepT * 7 + phase) * (size * 0.35);
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, size, size * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-size * 0.85, 0);
      ctx.lineTo(-size * 1.55, -size * 0.5 + wag);
      ctx.lineTo(-size * 1.55, size * 0.5 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const drawJellyCutout = (jx: number, jy: number, size: number, stepT: number, phase: number) => {
      if (jy < -90 || jy > height + 90) return;
      ctx.save();
      const bob = Math.sin(stepT * 2.4 + phase) * 10;
      const pulse = Math.sin(stepT * 3.6 + phase);
      ctx.translate(jx, jy + bob);
      ctx.strokeStyle = "rgba(131, 215, 234, 0.72)";
      ctx.lineWidth = 2;
      for (let t = -2; t <= 2; t++) {
        ctx.beginPath();
        ctx.moveTo(t * size * 0.25, 0);
        const sway = Math.sin(stepT * 4 + phase + t) * 7;
        ctx.quadraticCurveTo(t * size * 0.3 + sway, size * 1.0, t * size * 0.2 - sway, size * 2.0);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(116, 212, 232, 0.45)";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * (1 + pulse * 0.14), size * (0.72 - pulse * 0.08), 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // MASSIVE COMPLETELY BROKEN SUNKEN SHIPWRECK + SCATTERED DEBRIS BASE (properly scaled WAY bigger than the Pod!)
    const drawSunkenShipwreck = (wx: number, wy: number, scale: number, stepT: number) => {
      if (wy < -340 || wy > height + 340) return;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.scale(scale, scale);
      setShadow(26, 12, 0.65);

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;

      // 1. Snapped Tilted Main Mast & Tattered Sail (towering behind the broken hull)
      ctx.save();
      ctx.translate(-95, -55);
      ctx.rotate(-0.26);
      ctx.fillStyle = "#4A3B31";
      ctx.fillRect(-9, -185, 18, 185);
      ctx.strokeRect(-9, -185, 18, 185);
      // Broken jagged top spar
      ctx.fillRect(-85, -138, 170, 12);
      ctx.strokeRect(-85, -138, 170, 12);
      // Swaying tattered sail cloth
      const sway = Math.sin(stepT * 1.6) * 12;
      ctx.fillStyle = "rgba(182, 174, 152, 0.34)";
      ctx.beginPath();
      ctx.moveTo(-70, -126);
      ctx.lineTo(68, -126);
      ctx.quadraticCurveTo(54 + sway, -58, 30 + sway, -34);
      ctx.lineTo(-4 + sway * 0.5, -66);
      ctx.lineTo(-34 + sway, -28);
      ctx.lineTo(-56 + sway * 0.6, -74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 2. Massive Left/Main Shattered Hull Section (split open on the right with exposed ribs!)
      ctx.save();
      ctx.rotate(-0.07);
      // Exposed curved wooden ship ribs sticking out of the jagged hull break
      ctx.fillStyle = "#332924";
      [88, 114, 140, 166].forEach((rx, i) => {
        ctx.beginPath();
        ctx.moveTo(rx, 46);
        ctx.quadraticCurveTo(rx + 14, -8 - i * 4, rx - 4, -56 + i * 10);
        ctx.lineTo(rx + 10, -52 + i * 10);
        ctx.quadraticCurveTo(rx + 26, -6 - i * 4, rx + 14, 46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      // Main massive broken hull body
      ctx.fillStyle = "#3D3530";
      ctx.beginPath();
      ctx.moveTo(-290, -52);
      ctx.lineTo(105, -68);
      ctx.lineTo(88, -32);
      ctx.lineTo(122, -6);
      ctx.lineTo(92, 22);
      ctx.lineTo(130, 56);
      ctx.lineTo(-245, 56);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Cracked plank seam lines
      ctx.strokeStyle = "rgba(13,21,32,0.75)";
      ctx.lineWidth = 2;
      [-26, 2, 28].forEach((py) => {
        ctx.beginPath();
        ctx.moveTo(-262, py);
        ctx.lineTo(95, py - 8);
        ctx.stroke();
      });

      // Collapsed wooden captain's cabin on the stern
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = "#4D3F36";
      ctx.beginPath();
      ctx.moveTo(-235, -52);
      ctx.lineTo(-225, -104);
      ctx.lineTo(-105, -96);
      ctx.lineTo(-118, -56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Broken dim glowing portholes along the giant hull
      [-195, -130, -65, 0, 58].forEach((px, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? "rgba(131, 215, 234, 0.45)" : "rgba(20, 34, 44, 0.85)";
        ctx.beginPath();
        ctx.arc(px, -4, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();

      // 3. Detached Broken Bow Chunk Lying Tilted Further Right (half-buried in sand!)
      ctx.save();
      ctx.translate(230, 26);
      ctx.rotate(0.18);
      ctx.fillStyle = "#352F2B";
      ctx.beginPath();
      ctx.moveTo(-58, 28);
      ctx.lineTo(-42, -32);
      ctx.lineTo(74, -46);
      ctx.lineTo(44, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 4. SCATTERED WRECKAGE DEBRIS ACROSS THE SEABED BASE
      // Heavy rusted anchor leaning in the sand
      ctx.save();
      ctx.translate(158, 42);
      ctx.rotate(0.45);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(0, 14);
      ctx.moveTo(-16, -24);
      ctx.lineTo(16, -24);
      ctx.stroke();
      ctx.strokeStyle = "#5A4A40";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 6, 18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = "#5A4A40";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // Broken ship's wooden helm wheel half-buried in sand
      ctx.save();
      ctx.translate(65, 56);
      ctx.rotate(-0.3);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillStyle = "#6B503B";
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * 24, Math.sin(ang) * 24);
        ctx.stroke();
      }
      ctx.restore();

      // Scattered wooden crates, barrels & splintered planks across the floor
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      // Spilled crate 1
      ctx.save();
      ctx.translate(108, 52);
      ctx.rotate(-0.18);
      ctx.fillStyle = "#6E523D";
      ctx.fillRect(-16, -14, 32, 24);
      ctx.strokeRect(-16, -14, 32, 24);
      ctx.beginPath();
      ctx.moveTo(-16, -14);
      ctx.lineTo(16, 10);
      ctx.stroke();
      ctx.restore();

      // Tilted barrel
      ctx.save();
      ctx.translate(320, 56);
      ctx.rotate(0.5);
      ctx.fillStyle = "#5E4636";
      ctx.beginPath();
      ctx.roundRect(-12, -16, 24, 30, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Scattered splintered timber planks & chain links
      [
        [-120, 62, 54, 8, -0.1],
        [18, 66, 46, 7, 0.14],
        [205, 64, 58, 7, -0.08],
        [365, 62, 42, 6, 0.16],
      ].forEach(([px, py, pw, ph, rot]) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.fillStyle = "#4E3E33";
        ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
        ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);
        ctx.restore();
      });

      // 5. TINY 1980s CRT COMPUTER PHYSICALLY EMBEDDED IN THE BROKEN WRECKAGE (local coords: x=18, y=28)
      // Moves 100% locked with the shipwreck! ONLY the recessed CRT screen glows phosphor-green.
      ctx.save();
      ctx.translate(18, 28);
      ctx.rotate(-0.1);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;

      // Monitor casing depth & weathered putty bezel (solid, NO outer glow halo)
      ctx.fillStyle = "#6E6758";
      ctx.fillRect(-20, -24, 48, 34);
      ctx.strokeRect(-20, -24, 48, 34);

      ctx.fillStyle = "#9C927E";
      ctx.beginPath();
      ctx.roundRect(-24, -24, 46, 34, 4);
      ctx.fill();
      ctx.stroke();

      // Recessed CRT Glass Screen — SCREEN-ONLY PHOSPHOR GREEN GLOW
      ctx.fillStyle = "#041C0F";
      ctx.beginPath();
      ctx.roundRect(-19, -19, 36, 22, 2.5);
      ctx.fill();
      ctx.stroke();

      const scrGlow = ctx.createRadialGradient(-1, -8, 2, -1, -8, 19);
      const pulse = 0.72 + 0.28 * Math.sin(stepT * 4.5);
      scrGlow.addColorStop(0, `rgba(57, 255, 136, ${0.46 * pulse})`);
      scrGlow.addColorStop(1, "rgba(57, 255, 136, 0)");
      ctx.fillStyle = scrGlow;
      ctx.fillRect(-18, -18, 34, 20);

      // Tiny glowing phosphor prompt lines & blinking cursor inside the screen
      ctx.strokeStyle = "#39FF88";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      ctx.lineTo(-2, -12);
      ctx.moveTo(-14, -7);
      ctx.lineTo(5, -7);
      ctx.moveTo(-14, -2);
      ctx.lineTo(-6, -2);
      ctx.stroke();
      if (Math.floor(stepT * 2.5) % 2 === 0) {
        ctx.fillStyle = "#7BFFB0";
        ctx.fillRect(-3, -4, 3.5, 4);
      }

      // Red power LED + floppy slit
      ctx.fillStyle = INK;
      ctx.fillRect(-17, 6, 12, 2);
      ctx.fillStyle = "#FF5A4E";
      ctx.beginPath();
      ctx.arc(14, 7, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Tiny tilted mechanical keyboard half-tucked into the wreck debris
      ctx.fillStyle = "#8C8370";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-26, 13);
      ctx.lineTo(24, 13);
      ctx.lineTo(28, 22);
      ctx.lineTo(-30, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      ctx.restore();
    };

    const drawExplorerCutout = (
      ex: number,
      ey: number,
      scale: number,
      stepT: number,
      phase: number,
      facingLeft: boolean,
      walking: boolean,
      working: boolean,
      carryingCase: boolean,
      alpha = 1
    ) => {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const stride = walking ? Math.sin(stepT * 5.2 + phase) : 0;
      const bob = walking ? Math.abs(stride) * -4 : working ? Math.sin(stepT * 3 + phase) * 1.2 : 0;
      ctx.translate(ex, ey + bob);
      ctx.scale(facingLeft ? -scale : scale, scale);

      // Headlamp beam
      const beam = ctx.createLinearGradient(10, -32, 125, -14);
      beam.addColorStop(0, "rgba(255, 238, 174, 0.4)");
      beam.addColorStop(1, "rgba(131, 215, 234, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(10, -36);
      ctx.lineTo(125, -54);
      ctx.lineTo(125, 10);
      ctx.lineTo(10, -26);
      ctx.closePath();
      ctx.fill();

      setShadow(12, 6, 0.5);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillStyle = "#5B6E78";
      ctx.save();
      ctx.translate(-4, -2);
      ctx.rotate(stride * 0.28);
      ctx.fillRect(-5, 0, 10, 22);
      ctx.strokeRect(-5, 0, 10, 22);
      ctx.restore();
      ctx.save();
      ctx.translate(5, -2);
      ctx.rotate(-stride * 0.28);
      ctx.fillRect(-5, 0, 10, 22);
      ctx.strokeRect(-5, 0, 10, 22);
      ctx.restore();

      // Oxygen backpack
      ctx.fillStyle = "#3E525E";
      ctx.fillRect(-15, -24, 9, 20);
      ctx.strokeRect(-15, -24, 9, 20);

      // Diving suit torso
      ctx.fillStyle = "#D4C7AE";
      ctx.beginPath();
      ctx.roundRect(-9, -28, 20, 28, 6);
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Arm (either carrying the folded field research case, or typing/working at the field computer!)
      ctx.save();
      ctx.translate(6, -18);
      if (working) {
        const tap = Math.sin(stepT * 9 + phase) * 0.14;
        ctx.rotate(-0.22 + tap);
        ctx.fillStyle = "#C6B99E";
        ctx.beginPath();
        ctx.roundRect(0, -3, 18, 7, 3);
        ctx.fill();
        ctx.stroke();
      } else if (carryingCase) {
        ctx.rotate(0.45);
        ctx.fillStyle = "#C6B99E";
        ctx.beginPath();
        ctx.roundRect(0, -3, 15, 7, 3);
        ctx.fill();
        ctx.stroke();
        // Folded olive/yellow field computer suitcase in hand!
        ctx.fillStyle = "#C69A42";
        ctx.fillRect(10, 2, 16, 11);
        ctx.strokeRect(10, 2, 16, 11);
      } else {
        ctx.rotate(0.35 - stride * 0.25);
        ctx.fillStyle = "#C6B99E";
        ctx.beginPath();
        ctx.roundRect(0, -3, 15, 7, 3);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Brass diving helmet
      ctx.fillStyle = "#B88B4A";
      ctx.beginPath();
      ctx.arc(1, -36, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FFE69C";
      ctx.beginPath();
      ctx.arc(6, -36, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // Companion Deep-Sea Research Bot (Rolls/Hovers Out Alongside the 2 Explorers & Scans Wreckage!)
    const drawResearchBotCutout = (
      bx: number,
      by: number,
      scale: number,
      stepT: number,
      facingLeft: boolean,
      scanning: number,
      alpha = 1
    ) => {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const hover = Math.sin(stepT * 4.2) * 3.5;
      ctx.translate(bx, by + hover);
      ctx.scale(facingLeft ? -scale : scale, scale);

      // Active cyan sonar scan cone sweeping toward the wreckage when stationed!
      if (scanning > 0.15) {
        const sweep = Math.sin(stepT * 3.4) * 14;
        const scanGrad = ctx.createLinearGradient(18, -14, 115, sweep);
        scanGrad.addColorStop(0, `rgba(110, 232, 255, ${0.42 * scanning})`);
        scanGrad.addColorStop(1, "rgba(110, 232, 255, 0)");
        ctx.fillStyle = scanGrad;
        ctx.beginPath();
        ctx.moveTo(16, -16);
        ctx.lineTo(118, -36 + sweep);
        ctx.lineTo(118, 18 + sweep);
        ctx.lineTo(16, -10);
        ctx.closePath();
        ctx.fill();
      }

      setShadow(10, 5, 0.45);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;

      // Top radar antenna with pulsing amber beacon
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(0, -40);
      ctx.stroke();
      ctx.fillStyle = Math.floor(stepT * 3.5) % 2 === 0 ? "#FFD966" : "#B87E34";
      ctx.beginPath();
      ctx.arc(0, -42, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Compact armored caterpillar tread base
      ctx.fillStyle = "#32424E";
      ctx.beginPath();
      ctx.roundRect(-16, 4, 32, 11, 5);
      ctx.fill();
      ctx.stroke();
      // Rolling wheel hubs
      [-9, 0, 9].forEach((wx) => {
        ctx.fillStyle = "#8C9AA6";
        ctx.beginPath();
        ctx.arc(wx, 9.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Retro brass/yellow boxy bot torso
      ctx.fillStyle = "#D6A248";
      ctx.beginPath();
      ctx.roundRect(-15, -20, 30, 25, 6);
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Side utility panel stripes
      ctx.fillStyle = "#4A5E6C";
      ctx.fillRect(-10, -8, 10, 8);
      ctx.strokeRect(-10, -8, 10, 8);

      // Domed camera head + twin glowing cyan optical sensor eyes
      ctx.fillStyle = "#E4DBC4";
      ctx.beginPath();
      ctx.roundRect(-11, -31, 24, 13, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#081C28";
      ctx.beginPath();
      ctx.roundRect(-2, -29, 13, 9, 3);
      ctx.fill();
      ctx.stroke();

      const eyePulse = 0.78 + 0.22 * Math.sin(stepT * 5);
      ctx.fillStyle = `rgba(110, 238, 255, ${eyePulse})`;
      ctx.beginPath();
      ctx.arc(2.5, -24.5, 2.3, 0, Math.PI * 2);
      ctx.arc(8.2, -24.5, 2.0, 0, Math.PI * 2);
      ctx.fill();

      // Articulated front mini gripper/scanner arm
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(14, -8);
      ctx.lineTo(24, -12 + Math.sin(stepT * 3) * 2.5);
      ctx.stroke();

      ctx.restore();
    };

    // Separate Portable Field Research Computer Set Up by the Explorers on the Seabed!
    const drawFieldResearchComputer = (
      fx: number,
      fy: number,
      scale: number,
      stepT: number,
      setupT: number
    ) => {
      if (setupT <= 0.02) return;
      const legsT = clamp(setupT / 0.45, 0, 1);
      const rigT = clamp((setupT - 0.28) / 0.44, 0, 1);
      const screenT = clamp((setupT - 0.62) / 0.38, 0, 1);

      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(scale, scale);
      setShadow(10, 5, 0.45);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;

      // Folding tripod table legs unfolding onto the seabed
      const legH = 22 * legsT;
      ctx.beginPath();
      ctx.moveTo(-14, 18);
      ctx.lineTo(-9, 18 - legH);
      ctx.moveTo(14, 18);
      ctx.lineTo(9, 18 - legH);
      ctx.moveTo(0, 18);
      ctx.lineTo(0, 18 - legH);
      ctx.stroke();

      // Rugged field desk / case top
      const deskY = 18 - legH;
      ctx.fillStyle = "#5B6E68";
      ctx.beginPath();
      ctx.roundRect(-18, deskY - 6, 36, 7, 2);
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Hinged Field Research Computer Screen unfolding upward!
      if (rigT > 0.04) {
        const scrH = 22 * rigT;
        ctx.fillStyle = "#C69A42";
        ctx.beginPath();
        ctx.roundRect(-15, deskY - 6 - scrH, 30, scrH, 3);
        ctx.fill();
        ctx.stroke();

        // Mini sonar dish antenna popping up on the side of the field rig
        ctx.beginPath();
        ctx.moveTo(13, deskY - 6 - scrH);
        ctx.lineTo(17, deskY - 16 - scrH * 0.4);
        ctx.stroke();
        ctx.fillStyle = "#83D7EA";
        ctx.beginPath();
        ctx.arc(17, deskY - 17 - scrH * 0.4, 3.2 * rigT, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Dark recessed monitor glass
        if (scrH > 8) {
          ctx.fillStyle = "#061A24";
          ctx.fillRect(-12, deskY - 4 - scrH, 24, scrH - 5);
          ctx.strokeRect(-12, deskY - 4 - scrH, 24, scrH - 5);
        }

        // Live animated cyan/amber research telemetry waveforms once booted!
        if (screenT > 0.05) {
          ctx.save();
          ctx.globalAlpha = screenT;
          // Screen-only soft cyan telemetry glow
          const glow = ctx.createRadialGradient(0, deskY - 15, 1, 0, deskY - 15, 13);
          glow.addColorStop(0, "rgba(110, 232, 255, 0.42)");
          glow.addColorStop(1, "rgba(110, 232, 255, 0)");
          ctx.fillStyle = glow;
          ctx.fillRect(-11, deskY - 3 - scrH, 22, scrH - 7);

          // Live sonar sine waveform
          ctx.strokeStyle = "#7BE8FF";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let px = -10; px <= 10; px += 2) {
            const wy = deskY - 15 + Math.sin(px * 0.55 + stepT * 6) * 3.5;
            if (px === -10) ctx.moveTo(px, wy);
            else ctx.lineTo(px, wy);
          }
          ctx.stroke();

          // Tiny amber data bars at bottom of screen
          ctx.fillStyle = "#F5C97A";
          for (let bar = 0; bar < 5; bar++) {
            const bh = 2 + Math.abs(Math.sin(stepT * 4 + bar * 1.3)) * 4;
            ctx.fillRect(-9 + bar * 4, deskY - 9 - bh, 2.4, bh);
          }
          ctx.restore();
        }
      }

      ctx.restore();
    };

    // =========================================================================
    // MAIN CONTINUOUS STAGE LOOP (Smooth 60fps scroll + 12fps puppet motion)
    // =========================================================================
    let smoothDepth = depthRef.current;
    let scrollDir = 1;
    let mouseX = 0;
    let mouseY = 0;
    let smoothMX = 0;
    let smoothMY = 0;
    let animId = 0;
    let lastNow = performance.now();
    let elapsed = 0;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / width - 0.5) * 2;
      mouseY = (e.clientY / height - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      if (!reduced) elapsed += dt;

      const deltaDepth = depthRef.current - smoothDepth;
      if (deltaDepth > 0.0004) scrollDir = 1;
      else if (deltaDepth < -0.0004) scrollDir = -1;
      smoothDepth += deltaDepth * 0.085;
      if (!reduced) {
        smoothMX += (mouseX - smoothMX) * 0.045;
        smoothMY += (mouseY - smoothMY) * 0.045;
      }
      const d = clamp(smoothDepth, 0, 1);
      const stepT = Math.floor(elapsed * 12) / 12;

      const tod = timeRef.current;
      const wMode = weatherRef.current;
      const mScale = width < 768 ? 0.62 : 1.0;

      // 1. CONTINUOUS, SMOOTH COLOR-INTERPOLATED SKY -> REEF -> ABYSS BACKGROUND
      const surfaceY = worldY(0.055, d);
      const uwBlend = smoothstep(0.05, 0.24, d);
      const abyssBlend = smoothstep(0.24, 0.92, d);

      // Sky colors per Time of Day (Day is now genuinely bright & sunlit!)
      const skyTop =
        tod === "day"
          ? { r: 62, g: 152, b: 204 }
          : tod === "sunset"
          ? { r: 38, g: 45, b: 84 }
          : { r: 10, g: 19, b: 34 };
      const skyBot =
        tod === "day"
          ? { r: 162, g: 218, b: 236 }
          : tod === "sunset"
          ? { r: 232, g: 142, b: 92 }
          : { r: 26, g: 44, b: 68 };

      const reefTop = { r: 20, g: 76, b: 108 };
      const reefBot = { r: 10, g: 40, b: 64 };
      const abyssTop = { r: 5, g: 11, b: 20 };
      const abyssBot = { r: 3, g: 7, b: 14 };

      const curTop = lerpRGB(lerpRGB(skyTop, reefTop, uwBlend), abyssTop, abyssBlend);
      const curBot = lerpRGB(lerpRGB(skyBot, reefBot, uwBlend), abyssBot, abyssBlend);

      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, rgbStr(curTop));
      bgGrad.addColorStop(1, rgbStr(curBot));
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. SURFACE SKY (SUN / SUNSET / MOON+STARS, BIRDS, CLOUDS, LEFT LIGHTHOUSE, CLOSER RIGHT SHIP, DOLPHINS)
      const shipZoomT = smoothstep(0.0, 0.16, d);
      const shipCenterX = width * 0.72 - smoothMX * 28;
      const shipScreenY = surfaceY - 14;

      if (surfaceY > -340) {
        // NIGHT: Rich 165-Star Twinkling Sky + Crescent Moon
        if (tod === "night") {
          stars.forEach((st) => {
            const sy = surfaceY - height * (0.64 - st.y);
            if (sy < -10 || sy > surfaceY - 10) return;
            const tw = 0.38 + 0.62 * Math.sin(stepT * 2.8 + st.phase);
            ctx.fillStyle = st.warm
              ? `rgba(255, 240, 200, ${tw * 0.92})`
              : `rgba(236, 246, 255, ${tw * 0.9})`;
            ctx.beginPath();
            ctx.arc(st.x * width, sy, st.r, 0, Math.PI * 2);
            ctx.fill();
          });

          // Crescent Moon in open upper-right sky
          const moonX = width * 0.8 - smoothMX * 10;
          const moonY = surfaceY - height * 0.52;
          ctx.save();
          ctx.translate(moonX, moonY);
          ctx.fillStyle = "#F2ECD8";
          ctx.beginPath();
          ctx.arc(0, 0, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = rgbStr(curTop);
          ctx.beginPath();
          ctx.arc(9, -5, 21, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // DAY: Bright Sun in open upper-right sky
        if (tod === "day") {
          const sunX = width * 0.8 - smoothMX * 12;
          const sunY = surfaceY - height * 0.52;
          const sunHalo = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 140);
          sunHalo.addColorStop(0, "rgba(255, 250, 216, 0.92)");
          sunHalo.addColorStop(0.35, "rgba(255, 242, 184, 0.35)");
          sunHalo.addColorStop(1, "rgba(255, 242, 184, 0)");
          ctx.fillStyle = sunHalo;
          ctx.beginPath();
          ctx.arc(sunX, sunY, 140, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#FFF7CF";
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sunX, sunY, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // EVENING / SUNSET: Large Glowing Setting Sun sitting low near the horizon!
        if (tod === "sunset") {
          const setX = width * 0.46 - smoothMX * 12;
          const setY = surfaceY - 38;
          const setHalo = ctx.createRadialGradient(setX, setY, 18, setX, setY, 210);
          setHalo.addColorStop(0, "rgba(255, 224, 142, 0.92)");
          setHalo.addColorStop(0.4, "rgba(242, 134, 82, 0.42)");
          setHalo.addColorStop(1, "rgba(242, 134, 82, 0)");
          ctx.fillStyle = setHalo;
          ctx.beginPath();
          ctx.arc(setX, setY, 210, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#FFD68A";
          ctx.beginPath();
          ctx.arc(setX, setY, 46, 0, Math.PI * 2);
          ctx.fill();
        }

        // Clouds
        const cloudCol = tod === "day" ? "#F4F8FA" : tod === "sunset" ? "#D48872" : "#2A3B50";
        drawCloudCutout(((stepT * 9 + width * 0.22) % (width + 260)) - 130, surfaceY - height * 0.45, 0.95, cloudCol);
        drawCloudCutout(((stepT * 6 + width * 0.78) % (width + 260)) - 130, surfaceY - height * 0.48, 0.82, cloudCol);

        // Soaring Coastal Seagulls (Morning/Day & Evening/Sunset!)
        if (tod === "day" || tod === "sunset") {
          birds.forEach((b) => {
            const bx = ((((b.x + stepT * b.speed) % 1.2) - 0.1)) * width;
            const by = surfaceY - height * (0.58 - b.y);
            drawSeagullCutout(bx, by, b.scale * mScale, stepT, b.phase, tod === "sunset", false);
          });
        }

        // Back Ocean Wave Rail (fades cleanly as we submerge so it NEVER hides the underwater reef or pod!)
        const surfaceWaveAlpha = 1 - smoothstep(0.06, 0.14, d);
        const backWaveCol = tod === "day" ? "#2E84A6" : tod === "sunset" ? "#2E4C68" : "#1A4358";
        drawWaveRail(surfaceY - 18, stepT * 24 - smoothMX * 12, 130, 14, backWaveCol, "rgba(235,248,252,0.48)", surfaceWaveAlpha);

        // SURFACE SEA CREATURE: Breaching Whale Tail rising gracefully at the horizon!
        if (surfaceWaveAlpha > 0.05) {
          drawSurfaceWhaleTail(width * 0.24 - smoothMX * 18, surfaceY - 4, mScale * 0.88, stepT);
        }

        // LEFT LIGHTHOUSE (slides gently left as we zoom into the right ship; beam flashes onto name ONLY at Night!)
        drawLeftLighthouse(
          width * 0.075 - shipZoomT * 90 - smoothMX * 16,
          surfaceY + 4,
          mScale * 0.98,
          stepT,
          tod
        );

        // SURFACE SEA CREATURES: Playful Leaping Dolphins, Skimming Flying Fish & Seagulls Catching Jumping Fishes!
        if (tod !== "night" && surfaceWaveAlpha > 0.05) {
          drawDolphinCutout(width * 0.34 - smoothMX * 20, surfaceY + 8, mScale * 0.95, stepT, 0.1);
          drawDolphinCutout(width * 0.46 - smoothMX * 22, surfaceY + 14, mScale * 0.82, stepT, 0.56);
          drawFlyingFish(width * 0.54 - smoothMX * 22, surfaceY + 12, mScale * 0.95, stepT, 0.0);
          drawFlyingFish(width * 0.40 - smoothMX * 20, surfaceY + 16, mScale * 0.82, stepT, 0.42);
          drawSeagullCatchingFish(width * 0.29 - smoothMX * 18, surfaceY + 6, mScale * 0.96, stepT, 0.05, tod === "sunset");
          drawSeagullCatchingFish(width * 0.50 - smoothMX * 20, surfaceY + 10, mScale * 0.88, stepT, 0.55, tod === "sunset");
        }

        // ENLARGED, CLOSER RESEARCH SHIP ON THE RIGHT (clearly much larger than the compact Ocean Pod!)
        const shipScale = mScale * (1.42 + shipZoomT * 0.36);
        drawResearchShipCutout(shipCenterX, shipScreenY, shipScale, stepT, tod);

        // Mid Ocean Wave Rail right in front of ship hull
        const midWaveCol = tod === "day" ? "#216D8E" : tod === "sunset" ? "#213E58" : "#133549";
        drawWaveRail(surfaceY + 18, -stepT * 38 - smoothMX * 26, 155, 19, midWaveCol, "rgba(240,250,255,0.6)", surfaceWaveAlpha);
      }

      // 3. UNDERWATER GOD-RAYS — Strictly below the water surface, only when submerged (d > 0.10), and alpha baked into stops (Safari-safe!)
      if (d > 0.1 && d < 0.54) {
        const rayOp = smoothstep(0.1, 0.2, d) * (1 - smoothstep(0.38, 0.54, d));
        const rayTop = Math.max(0, surfaceY + 24);
        const maxAlpha = (tod === "night" ? 0.055 : tod === "sunset" ? 0.11 : 0.14) * rayOp;
        if (maxAlpha > 0.004 && rayTop < height - 40) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, rayTop, width, height - rayTop);
          ctx.clip();
          for (let i = 0; i < 6; i++) {
            const rx = width * (0.08 + i * 0.17) + Math.sin(stepT * 0.8 + i) * 16;
            const rg = ctx.createLinearGradient(rx, rayTop, rx + 85, height * 0.92);
            rg.addColorStop(0, `rgba(182, 236, 244, ${maxAlpha.toFixed(4)})`);
            rg.addColorStop(1, "rgba(182, 236, 244, 0)");
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.moveTo(rx, rayTop);
            ctx.lineTo(rx + 64, rayTop);
            ctx.lineTo(rx + 175, height);
            ctx.lineTo(rx + 50, height);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Swaying mid-water plants removed — open ocean keeps clean sunlit water + swimming sea creatures!
      fishPuppets.forEach((f) => {
        const fx = ((((f.x + stepT * f.speed * f.dir) % 1.24) + 1.24) % 1.24 - 0.12) * width;
        drawFishCutout(fx, worldY(f.depth, d), f.size * mScale, f.dir, f.color, stepT, f.phase);
      });

      // Shallow Sunlit Sea Turtle gliding right below the waves (depth ~ 0.14)
      const shallowTurtX = (1.18 - ((stepT * 0.028 + 0.25) % 1.38)) * width;
      ctx.save();
      ctx.translate(shallowTurtX, worldY(0.14, d));
      ctx.scale(-1, 1);
      drawTurtleCutout(0, 0, mScale * 0.92, stepT + 1.4);
      ctx.restore();

      // Gliding Shallow Reef Ray right in the Skills zone (depth ~ 0.20)
      const shallowRayX = ((((0.12 + stepT * 0.042) % 1.36) - 0.18)) * width;
      drawMantaCutout(shallowRayX, worldY(0.20, d), mScale * 0.82, stepT + 2.0);

      // Reef Sea Turtle gliding in mid-reef (depth ~ 0.27)
      const turtX = ((((0.18 + stepT * 0.032) % 1.32) - 0.16)) * width;
      drawTurtleCutout(turtX, worldY(0.27, d), mScale * 1.05, stepT);

      // Shrimp & Prawns darting through shallow & mid-reef
      const sh1X = ((((0.15 + stepT * 0.044) % 1.32) - 0.16)) * width;
      drawShrimpCutout(sh1X, worldY(0.22, d), mScale * 0.95, 1, stepT, 0.4);
      const sh2X = (1.16 - ((stepT * 0.038 + 0.3) % 1.32)) * width;
      drawShrimpCutout(sh2X, worldY(0.37, d), mScale * 0.88, -1, stepT, 2.2);
      const sh3X = ((((0.45 + stepT * 0.036) % 1.32) - 0.16)) * width;
      drawShrimpCutout(sh3X, worldY(0.77, d), mScale * 0.85, 1, stepT, 4.1);

      // Multiple Octopuses across reef & deep shelf!
      drawOctopusCutout(width * 0.12 - smoothMX * 22, worldY(0.24, d), mScale * 0.86, stepT + 1.8);
      drawOctopusCutout(width * 0.85 - smoothMX * 26, worldY(0.34, d), mScale * 1.05, stepT);
      drawOctopusCutout(width * 0.88 - smoothMX * 24, worldY(0.72, d), mScale * 0.92, stepT + 3.4);

      // Jet-Propelling Squids
      const sq1X = ((((0.35 + stepT * 0.048) % 1.34) - 0.17)) * width;
      drawSquidCutout(sq1X, worldY(0.30, d), mScale * 0.95, stepT, 0.6);
      const sq2X = (1.18 - ((stepT * 0.042 + 0.5) % 1.36)) * width;
      ctx.save();
      ctx.translate(sq2X, worldY(0.50, d));
      ctx.scale(-1, 1);
      drawSquidCutout(0, 0, mScale * 0.88, stepT, 2.7);
      ctx.restore();

      // Undulating Electric Eels with Animated Cyan Lightning Sparks!
      const eel1X = ((((0.1 + stepT * 0.04) % 1.36) - 0.18)) * width;
      drawElectricEelCutout(eel1X, worldY(0.41, d), mScale * 0.98, 1, stepT, 0.5);
      const eel2X = (1.18 - ((stepT * 0.036 + 0.4) % 1.36)) * width;
      drawElectricEelCutout(eel2X, worldY(0.68, d), mScale * 0.92, -1, stepT, 2.8);

      // Great White Shark patrolling open ocean (depth ~ 0.46)
      const sharkX = ((((0.2 + stepT * 0.055) % 1.35) - 0.17)) * width;
      drawWhiteSharkCutout(sharkX, worldY(0.46, d), mScale * 1.12, 1, stepT);

      // Orca (Killer Whale) gliding across mid-ocean (depth ~ 0.53)
      const orcaX = ((((0.55 + stepT * 0.036) % 1.42) - 0.21)) * width;
      drawOrcaCutout(orcaX, worldY(0.53, d), mScale * 1.08, stepT);

      // Gliding Manta Ray (depth ~ 0.57)
      const mantaX = ((((0.7 + stepT * 0.038) % 1.38) - 0.19)) * width;
      drawMantaCutout(mantaX, worldY(0.57, d), mScale * 0.95, stepT);

      // Majestic Blue Whale (depth ~ 0.62)
      const whaleX = (1.22 - ((stepT * 0.024 + 0.18) % 1.48)) * width;
      drawWhaleCutout(whaleX, worldY(0.62, d), mScale * 1.24, stepT);

      // Bioluminescent Glow Fish schools in Twilight & Abyss!
      [
        { dPos: 0.56, speed: 0.034, dir: 1, ph: 0.2, off: 0.15 },
        { dPos: 0.65, speed: 0.029, dir: -1, ph: 1.7, off: 0.65 },
        { dPos: 0.73, speed: 0.038, dir: 1, ph: 3.1, off: 0.4 },
        { dPos: 0.79, speed: 0.031, dir: -1, ph: 4.5, off: 0.82 },
      ].forEach((gf) => {
        const gx =
          gf.dir > 0
            ? ((((gf.off + stepT * gf.speed) % 1.3) - 0.15)) * width
            : (1.15 - ((stepT * gf.speed + gf.off) % 1.3)) * width;
        drawGlowFishCutout(gx, worldY(gf.dPos, d), mScale * 0.95, gf.dir, stepT, gf.ph);
      });

      // Bioluminescent Deep-Sea Anglerfish (depth ~ 0.76)
      const anglerX = (1.15 - ((stepT * 0.026 + 0.4) % 1.38)) * width;
      drawAnglerfishCutout(anglerX, worldY(0.76, d), mScale * 1.05, stepT);

      jellies.forEach((j) => {
        drawJellyCutout(j.x * width - smoothMX * 20, worldY(j.depth, d), j.size * mScale, stepT, j.phase);
      });

      // 4. SOLID ABYSSAL OCEAN FLOOR BASE + SHIPWRECK (Settles at d = 0.855 so d = 0.855 -> 1.00 plays the full reversible seabed choreography!)
      const seabedDepth = 0.855;
      const seabedY = Math.max(height * 0.64, worldY(seabedDepth, Math.min(d, seabedDepth)));
      const seabedVisible = seabedY < height + 260;

      if (seabedVisible) {
        // Distant dark trench ridge
        drawWaveRail(seabedY - 62, -smoothMX * 16, 280, 22, "#0B1927", "rgba(78,122,140,0.16)");

        // Solid Abyssal Sandy/Rocky Seabed Base (continuous ground plane!)
        ctx.save();
        setShadow(18, -6, 0.55);
        ctx.fillStyle = "#162533";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-20, height + 100);
        ctx.lineTo(-20, seabedY - 10);
        ctx.quadraticCurveTo(width * 0.25, seabedY - 24, width * 0.52, seabedY - 8);
        ctx.quadraticCurveTo(width * 0.78, seabedY + 6, width + 20, seabedY - 12);
        ctx.lineTo(width + 20, height + 100);
        ctx.closePath();
        ctx.fill();
        clearShadow();
        ctx.stroke();

        // Seabed boulders, starfish & glowing deep-sea anemones on the base
        ctx.fillStyle = "#223444";
        [
          [width * 0.1, seabedY + 6, 36, 16],
          [width * 0.55, seabedY + 8, 28, 13],
          [width * 0.9, seabedY + 4, 42, 18],
        ].forEach(([rx, ry, rw, rh]) => {
          ctx.beginPath();
          ctx.ellipse(rx, ry, rw, rh, 0, Math.PI, Math.PI * 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });

        // Little glowing cyan sea-anemone tufts along the base
        [width * 0.14, width * 0.53, width * 0.87].forEach((ax, idx) => {
          const glow = 0.65 + 0.35 * Math.sin(stepT * 2.5 + idx);
          ctx.strokeStyle = `rgba(131, 224, 238, ${glow})`;
          ctx.lineWidth = 2.2;
          for (let k = -2; k <= 2; k++) {
            ctx.beginPath();
            ctx.moveTo(ax, seabedY - 4);
            ctx.lineTo(ax + k * 5, seabedY - 18 - (idx % 2) * 4);
            ctx.stroke();
          }
        });
        ctx.restore();

        // Seabed Starfish & Scuttling Crabs along the ocean floor!
        drawStarfishCutout(width * 0.11 - smoothMX * 18, seabedY + 2, mScale * 0.9, 0.3, "#E87A54");
        drawStarfishCutout(width * 0.50 - smoothMX * 20, seabedY + 6, mScale * 0.78, -0.45, "#F2C166");
        drawStarfishCutout(width * 0.91 - smoothMX * 22, seabedY + 3, mScale * 0.85, 0.6, "#DF6B57");
        drawCrabCutout(width * 0.46 - smoothMX * 22, seabedY - 2, mScale * 0.88, stepT, 0.4);
        drawCrabCutout(width * 0.89 - smoothMX * 24, seabedY - 4, mScale * 0.82, stepT, 2.7);

        // Massive Shattered Sunken Shipwreck & Scattered Debris spanning across the seabed base!
        const wreckX = width * 0.25 - smoothMX * 22;
        const wreckY = seabedY - 46;
        const wreckScale = mScale * 1.18;
        drawSunkenShipwreck(wreckX, wreckY, wreckScale, stepT);

        // Keep the invisible clickable hit-target 100% pixel-locked to the embedded 80s CRT computer!
        const wreckActive = d > 0.76 && wreckY > 20 && wreckY < height + 40;
        if (crtHitRef.current) {
          const crtScreenX = wreckX + 18 * wreckScale;
          const crtScreenY = wreckY + 28 * wreckScale;
          const visible = wreckActive && crtScreenY > 40 && crtScreenY < height - 20;
          crtHitRef.current.style.opacity = visible ? "1" : "0";
          crtHitRef.current.style.pointerEvents = visible ? "auto" : "none";
          crtHitRef.current.style.transform = `translate3d(${(crtScreenX - 42).toFixed(1)}px, ${(crtScreenY - 36).toFixed(1)}px, 0)`;
        }
        // Two completely hidden secret buttons embedded in the shipwreck's broken portholes (1st = Time of Day, 2nd = Weather)
        if (secretTimeHitRef.current) {
          const tx = wreckX - 195 * wreckScale;
          const ty = wreckY + 10 * wreckScale;
          secretTimeHitRef.current.style.pointerEvents = wreckActive ? "auto" : "none";
          secretTimeHitRef.current.style.transform = `translate3d(${(tx - 18).toFixed(1)}px, ${(ty - 18).toFixed(1)}px, 0)`;
        }
        if (secretWeatherHitRef.current) {
          const wx = wreckX - 130 * wreckScale;
          const wy = wreckY + 5 * wreckScale;
          secretWeatherHitRef.current.style.pointerEvents = wreckActive ? "auto" : "none";
          secretWeatherHitRef.current.style.transform = `translate3d(${(wx - 18).toFixed(1)}px, ${(wy - 18).toFixed(1)}px, 0)`;
        }
      } else {
        if (crtHitRef.current) {
          crtHitRef.current.style.opacity = "0";
          crtHitRef.current.style.pointerEvents = "none";
        }
        if (secretTimeHitRef.current) secretTimeHitRef.current.style.pointerEvents = "none";
        if (secretWeatherHitRef.current) secretWeatherHitRef.current.style.pointerEvents = "none";
      }

      // 5. UPGRADED OCEAN POD — LOCKED DIRECTLY TO SHIP CRANE PULLEY WHILE SHIP IS VISIBLE, THEN CRUISES TO RIGHT LANE!
      const shipScaleCur = mScale * (1.42 + shipZoomT * 0.36);
      const shipRock = Math.sin(stepT * 2.0) * 0.036;
      const shipBob = Math.cos(stepT * 2.0) * 5;
      const localCraneX = -112 * shipScaleCur;
      const localCraneY = -72 * shipScaleCur;
      const craneTipX = shipCenterX + (localCraneX * Math.cos(shipRock) - localCraneY * Math.sin(shipRock));
      const craneTipY = shipScreenY + shipBob + (localCraneX * Math.sin(shipRock) + localCraneY * Math.cos(shipRock));

      // Vertical drop starts immediately as we scroll; horizontal lane shift waits until ship has left the top of the screen!
      const dropT = smoothstep(0.02, 0.16, d);
      const laneShiftT = smoothstep(0.22, 0.34, d);
      const cruiseLaneX = width * 0.82 - smoothMX * 24;
      const podX = craneTipX * (1 - laneShiftT) + cruiseLaneX * laneShiftT;
      const cableTopX = craneTipX * (1 - laneShiftT) + podX * laneShiftT;

      const hangingY = craneTipY + 46 * mScale;
      const cruisingY = height * 0.48 + Math.sin(stepT * 1.6) * 8;
      const depthGrow = smoothstep(0.05, 0.855, d);
      const podScale = mScale * (0.44 + depthGrow * 0.52);
      const landedY = seabedY - 48 * podScale;
      let podY = hangingY * (1 - dropT) + cruisingY * dropT;
      if (seabedY < height + 160) {
        const landBlend = smoothstep(0.76, 0.855, d);
        podY = podY * (1 - landBlend) + landedY * landBlend;
      }

      // Reversible Seabed Choreography Timings (automatically plays in reverse when scrolling UP!)
      const knobTurnT = smoothstep(0.858, 0.892, d); // 1. Brass door knob rotates 2 full turns
      const hatchOpen = smoothstep(0.888, 0.916, d); // 2. Airlock hatch swings open & ramp unfolds
      const exp1T = smoothstep(0.912, 0.958, d); // 3. Explorer 1 steps out of open hatch carrying field kit
      const exp2T = smoothstep(0.922, 0.966, d); // 4. Explorer 2 walks out right behind Explorer 1
      const botT = smoothstep(0.930, 0.972, d); // 5. Companion Research Bot rolls/hovers out alongside them
      const campT = smoothstep(0.954, 0.992, d); // 6. Separate Portable Field Research Computer unfolds & boots up!

      drawOceanPodCutout(podX, podY, cableTopX, craneTipY, podScale, stepT, knobTurnT, hatchOpen);

      // 5B. EXPLORERS, RESEARCH BOT & SEPARATE FIELD COMPUTER (Emerge directly from open pod hatch & walk back in on scroll up!)
      if (seabedVisible && hatchOpen > 0.25) {
        const doorX = podX + 26 * podScale;
        const doorY = seabedY - 12;

        // Destination research positions in front of the shattered shipwreck
        const campX = podX - 245 * mScale;
        const exp1DestX = campX + 34 * mScale; // stands right beside portable field computer typing/researching
        const exp2DestX = podX - 138 * mScale; // inspects debris & monitors bot
        const botDestX = campX - 42 * mScale; // companion bot scanning the broken ship hull!

        // Separate Portable Field Research Computer (unfolds right after Explorer 1 arrives!)
        if (campT > 0.02) {
          drawFieldResearchComputer(campX, seabedY - 18, mScale * 0.98, stepT, campT);
        }

        // Companion Deep-Sea Research Bot rolling out from open hatch!
        if (botT > 0.01) {
          const bx = doorX + (botDestX - doorX) * botT;
          const bAlpha = clamp(botT / 0.14, 0, 1);
          const bScale = mScale * 0.88 * (0.55 + 0.45 * bAlpha);
          const bFacingLeft = botT > 0.94 ? true : scrollDir >= 0;
          const bScanning = smoothstep(0.965, 0.992, d);
          drawResearchBotCutout(bx, seabedY - 16, bScale, stepT, bFacingLeft, bScanning, bAlpha);
        }

        // Explorer 1 stepping out of open hatch -> walking to camp -> setting up & typing on field computer!
        if (exp1T > 0.01) {
          const ex1 = doorX + (exp1DestX - doorX) * exp1T;
          const e1Alpha = clamp(exp1T / 0.14, 0, 1);
          const e1Scale = mScale * 0.92 * (0.62 + 0.38 * e1Alpha);
          const e1Walking = exp1T > 0.02 && exp1T < 0.95;
          const e1FacingLeft = e1Walking ? scrollDir >= 0 : true;
          const e1Carrying = exp1T < 0.92 && campT < 0.15;
          const e1Working = campT > 0.45;
          drawExplorerCutout(ex1, doorY, e1Scale, stepT, 0, e1FacingLeft, e1Walking, e1Working, e1Carrying, e1Alpha);
        }

        // Explorer 2 stepping out of open hatch -> walking behind Explorer 1 -> researching wreckage!
        if (exp2T > 0.01) {
          const ex2 = doorX + (exp2DestX - doorX) * exp2T;
          const e2Alpha = clamp(exp2T / 0.14, 0, 1);
          const e2Scale = mScale * 0.86 * (0.62 + 0.38 * e2Alpha);
          const e2Walking = exp2T > 0.02 && exp2T < 0.95;
          const e2FacingLeft = e2Walking ? scrollDir >= 0 : true;
          drawExplorerCutout(ex2, seabedY - 10, e2Scale, stepT, 2.1, e2FacingLeft, e2Walking, false, false, e2Alpha);
        }
      }

      // Foreground dark seabed lip framing the very bottom edge (drawn over feet/skids for grounded depth!)
      if (seabedVisible) {
        drawWaveRail(seabedY + 28, -smoothMX * 38, 230, 20, "#0A141E", "rgba(70,110,130,0.12)");
      }

      // Foreground ocean wave rail at the surface — fades smoothly out as we submerge so it NEVER hides the Ocean Pod!
      const foreWaveAlpha = 1 - smoothstep(0.055, 0.125, d);
      if (foreWaveAlpha > 0.01 && surfaceY > -200 && surfaceY < height + 120) {
        const foreWaveCol = tod === "day" ? "#165878" : tod === "sunset" ? "#162E44" : "#0B2436";
        drawWaveRail(surfaceY + 52, stepT * 52 - smoothMX * 44, 185, 25, foreWaveCol, "rgba(240,250,255,0.62)", foreWaveAlpha);
      }

      // Continuous rising thruster/exhaust bubble trail from the Ocean Pod whenever underwater!
      if (d > 0.06 && d < 0.855) {
        ctx.save();
        const trailVis = smoothstep(0.06, 0.14, d) * (1 - smoothstep(0.82, 0.855, d));
        ctx.globalAlpha = trailVis * 0.85;
        for (let tb = 0; tb < 12; tb++) {
          const cycle = ((stepT * 0.72 + tb * 0.083) % 1);
          const bx = podX + (44 + cycle * 24) * podScale + Math.sin(stepT * 5 + tb * 1.7) * 9;
          const by = podY - 12 * podScale - cycle * 155 * mScale;
          const br = (2.6 + (tb % 3) * 1.8) * (1 - cycle * 0.35);
          ctx.fillStyle = "rgba(218, 246, 252, 0.35)";
          ctx.strokeStyle = "rgba(240, 252, 255, 0.78)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6. SURFACE-TO-OCEAN BUBBLE CURTAIN / SPLASH PLUNGE TRANSITION (completes right before Experience enters!)
      if (d > 0.03 && d < 0.21) {
        const pT = (d - 0.03) / 0.18; // 0 -> 1
        const curtainY = height * (1.06 - pT * 1.18);
        const curtainAlpha = Math.sin(Math.pow(pT, 0.78) * Math.PI) * 0.78;

        ctx.save();
        ctx.globalAlpha = curtainAlpha;
        // Soft turquoise seafoam band sweeping across the lens
        const foamGrad = ctx.createLinearGradient(0, curtainY - 140, 0, curtainY + 140);
        foamGrad.addColorStop(0, "rgba(131, 215, 234, 0)");
        foamGrad.addColorStop(0.5, "rgba(168, 228, 238, 0.24)");
        foamGrad.addColorStop(1, "rgba(20, 76, 108, 0)");
        ctx.fillStyle = foamGrad;
        ctx.fillRect(0, curtainY - 140, width, 280);

        // 68 crisp hand-inked stop-motion plunge bubbles rushing & lingering past!
        plungeBubbles.forEach((pb) => {
          const bx = pb.x * width + Math.sin(stepT * 4 + pb.phase) * 16;
          const by = curtainY + pb.yOff * 1.45 - Math.sin(stepT * 3 + pb.phase) * 14;
          ctx.fillStyle = "rgba(218, 246, 252, 0.34)";
          ctx.strokeStyle = "rgba(240, 252, 255, 0.78)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(bx, by, pb.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Cute comic bubble specular dot
          ctx.fillStyle = "rgba(255,255,255,0.8)";
          ctx.beginPath();
          ctx.arc(bx - pb.r * 0.32, by - pb.r * 0.32, pb.r * 0.22, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // 7. RAIN ABOVE WATER & CONTINUOUS UNDERWATER BUBBLES (starts right as you dip under the waves!)
      if ((wMode === "rain" || wMode === "storm") && surfaceY > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, Math.min(height, surfaceY + 40));
        ctx.clip();
        ctx.strokeStyle = wMode === "storm" ? "rgba(230,242,250,0.4)" : "rgba(230,242,250,0.22)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        rainDrops.forEach((r) => {
          const rx = (((r.x - stepT * 0.18) % 1.2 + 1.2) % 1.2) * width;
          const ry = ((r.y + stepT * r.speed) % 1.1) * height;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 5, ry + r.len);
        });
        ctx.stroke();
        ctx.restore();
      }

      if (d > 0.04) {
        const vis = smoothstep(0.04, 0.12, d);
        ctx.save();
        ctx.globalAlpha = vis;
        bubbles.forEach((b) => {
          const bx = b.x * width + Math.sin(stepT * 2.2 + b.phase) * 10;
          const by = (((b.y - stepT * b.speed) % 1.1) + 1.1) % 1.1 * height;
          if (by < surfaceY + 20) return;
          if (d < 0.62) {
            ctx.strokeStyle = "rgba(218, 246, 250, 0.48)";
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(bx, by, b.r, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = "rgba(131, 215, 234, 0.42)";
            ctx.beginPath();
            ctx.arc(bx, by, b.r * 0.85, 0, Math.PI * 2);
            ctx.fill();
          }
        });
        ctx.restore();
      }

      // Adaptive Readability Scrim: MUCH lighter during bright Day so the sunlit sky stays vivid & bright!
      const isBrightDay = tod === "day" && d < 0.18;
      const scrim = ctx.createLinearGradient(0, 0, width * 0.65, 0);
      if (isBrightDay) {
        scrim.addColorStop(0, "rgba(14, 48, 76, 0.34)");
        scrim.addColorStop(0.55, "rgba(14, 48, 76, 0.14)");
        scrim.addColorStop(1, "rgba(14, 48, 76, 0)");
      } else {
        scrim.addColorStop(0, "rgba(5, 11, 20, 0.66)");
        scrim.addColorStop(0.55, "rgba(5, 11, 20, 0.3)");
        scrim.addColorStop(1, "rgba(5, 11, 20, 0)");
      }
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width * 0.7, height);

      if (paperPattern) {
        ctx.fillStyle = paperPattern;
        ctx.fillRect(0, 0, width, height);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, [depthRef]);

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#050B14]"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Subtle Paper-Theater Outer Frame */}
        <div className="hidden lg:block absolute inset-4 rounded-xl border border-[#F2EEDB]/[0.09] pointer-events-none" />
      </div>

      {/* Completely Hidden Secret Shipwreck Controls (1st Porthole = Time of Day, 2nd Porthole = Weather) */}
      <button
        ref={secretTimeHitRef}
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => onCycleTimeOfDay?.()}
        style={{ pointerEvents: "none" }}
        className="fixed top-0 left-0 z-30 w-9 h-9 rounded-full opacity-0 cursor-default focus:outline-none"
      />
      <button
        ref={secretWeatherHitRef}
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => onCycleWeather?.()}
        style={{ pointerEvents: "none" }}
        className="fixed top-0 left-0 z-30 w-9 h-9 rounded-full opacity-0 cursor-default focus:outline-none"
      />

      {/* Pixel-Locked Clickable Hit-Target Directly Over the Embedded 80s Wreckage CRT Computer */}
      <button
        ref={crtHitRef}
        type="button"
        onClick={() => onOpenTerminal?.()}
        aria-label="Open sunken ship terminal console"
        title="Click to boot 80s shipwreck terminal"
        style={{ opacity: 0, pointerEvents: "none" }}
        className="fixed top-0 left-0 z-30 w-[84px] h-[72px] rounded-lg cursor-pointer group focus:outline-none focus:ring-2 focus:ring-[#39FF88]/70"
      >
        <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded bg-[#050B14]/90 border border-[#39FF88]/45 font-mono-code text-[10px] text-[#7BFFB0] opacity-0 group-hover:opacity-100 transition-opacity shadow">
          boot CRT
        </span>
      </button>
    </>
  );
}
