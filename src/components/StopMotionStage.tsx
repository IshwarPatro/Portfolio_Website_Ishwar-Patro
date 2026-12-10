"use client";

import React, { useEffect, useRef, useState } from "react";

export type TimeOfDay = "day" | "sunset" | "night";
export type WeatherMode = "clear" | "rain" | "storm";

interface StopMotionStageProps {
  depthRef: React.MutableRefObject<number>;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

const CHAPTER_LABELS = [
  "01 · RESEARCH VESSEL & CABLE LAUNCH",
  "02 · REEF & OCTOPUS SHELF",
  "03 · OPEN SEA · SHARK & WHALE",
  "04 · SUNKEN SHIP & EXPLORERS",
] as const;

const INK = "#0D1520";

/**
 * Continuous Vertical Stop-Motion Paper-Theater Cutout Stage:
 * - Zero abrupt fade cuts: one continuous vertical descent from surface -> seabed.
 * - Scroll 0%->16%: Zooms into the Research Ship as its crane lowers a Cabled Submarine Capsule into the ocean.
 * - Scroll 16%->84%: Descend continuously alongside the cabled submarine past Octopus, Fish, Turtle, Shark, Whale, Jellyfish & Manta Ray.
 * - Scroll 84%->100%: Submarine lands on the ocean floor beside a Sunken Shipwreck; 2 Deep-Sea Explorers step out to explore!
 */
export default function StopMotionStage({
  depthRef,
  timeOfDay,
  weather,
}: StopMotionStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef<TimeOfDay>(timeOfDay);
  const weatherRef = useRef<WeatherMode>(weather);
  const [chapterIdx, setChapterIdx] = useState(0);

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
      gCtx.fillStyle = i % 2 === 0 ? "rgba(255,248,230,0.024)" : "rgba(0,0,0,0.03)";
      gCtx.fillRect(gx, gy, 1.5, 1.5);
    }
    const paperPattern = ctx.createPattern(grainCanvas, "repeat");

    // Pre-seeded stage puppets distributed across continuous normalized depth (0.18 -> 0.85)
    const fishPuppets = Array.from({ length: 16 }, (_, i) => ({
      x: (i / 16) * 1.2 - 0.1,
      depth: 0.22 + (i % 6) * 0.06 + (i > 8 ? 0.14 : 0),
      dir: i % 3 === 0 ? -1 : 1,
      speed: 0.032 + (i % 4) * 0.012,
      size: 9 + (i % 3) * 4.5,
      color: i % 3 === 0 ? "#D97A54" : i % 3 === 1 ? "#E8C37A" : "#83D7EA",
      phase: i * 1.3,
    }));

    const jellies = Array.from({ length: 5 }, (_, i) => ({
      x: 0.52 + (i % 3) * 0.15 + (i > 2 ? 0.05 : 0),
      depth: 0.62 + i * 0.042,
      size: 16 + (i % 3) * 5,
      phase: i * 1.7,
    }));

    const bubbles = Array.from({ length: 38 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 2.0 + (i % 4) * 1.4,
      speed: 0.022 + (i % 3) * 0.011,
      phase: i * 1.1,
    }));

    const rainDrops = Array.from({ length: 85 }, () => ({
      x: Math.random() * 1.2,
      y: Math.random(),
      len: 16 + Math.random() * 14,
      speed: 0.8 + Math.random() * 0.5,
    }));

    const setShadow = (blur = 16, oy = 7, alpha = 0.45) => {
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

    // Convert normalized world depth (0 = surface, 1 = seabed) to screen Y
    // Total virtual vertical stage height = 4.6 viewports -> smooth continuous travel!
    const worldY = (entityDepth: number, curDepth: number) =>
      height * 0.58 + (entityDepth - curDepth) * height * 4.2;

    // -------------------------------------------------------------------------
    // PAPER-THEATER CUTOUT DRAWERS
    // -------------------------------------------------------------------------

    const drawWaveRail = (
      baseY: number,
      slideX: number,
      crestW: number,
      crestH: number,
      fill: string,
      foamColor: string
    ) => {
      if (baseY > height + 140 || baseY < -height * 0.9) return;
      ctx.save();
      setShadow(18, -5, 0.48);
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
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      for (let x = startX; x < width + crestW * 2; x += crestW) {
        ctx.moveTo(x + crestW * 0.14, baseY - crestH * 0.32);
        ctx.quadraticCurveTo(x + crestW * 0.36, baseY - crestH * 0.85, x + crestW * 0.52, baseY - crestH * 0.18);
      }
      ctx.strokeStyle = foamColor;
      ctx.lineWidth = 2.0;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
    };

    const drawCloudCutout = (cx: number, cy: number, s: number, fill: string) => {
      if (cy < -120 || cy > height + 80) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      setShadow(10, 5, 0.26);
      ctx.fillStyle = fill;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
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

    // Research Vessel with A-Frame Launch Crane (the ship we zoom into!)
    const drawResearchShipCutout = (sx: number, sy: number, scale: number, stepT: number) => {
      if (sy < -260 || sy > height + 260) return;
      ctx.save();
      const rock = Math.sin(stepT * 2.0) * 0.045;
      const bob = Math.cos(stepT * 2.0) * 4;
      ctx.translate(sx, sy + bob);
      ctx.rotate(rock);
      ctx.scale(scale, scale);
      setShadow(20, 10, 0.52);

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;

      // Hull (deep slate-navy + terracotta waterline)
      ctx.fillStyle = "#2A3E52";
      ctx.beginPath();
      ctx.moveTo(-118, -6);
      ctx.lineTo(112, -12);
      ctx.lineTo(88, 28);
      ctx.lineTo(-96, 28);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Terracotta hull stripe
      ctx.fillStyle = "#B8533E";
      ctx.beginPath();
      ctx.moveTo(-104, 14);
      ctx.lineTo(96, 14);
      ctx.lineTo(88, 28);
      ctx.lineTo(-96, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cream & timber cabin decks
      ctx.fillStyle = "#E6DEC8";
      ctx.fillRect(-74, -42, 92, 34);
      ctx.strokeRect(-74, -42, 92, 34);
      ctx.fillRect(-52, -74, 56, 32);
      ctx.strokeRect(-52, -74, 56, 32);

      // Warm glowing bridge windows & portholes
      ctx.fillStyle = "#FFE082";
      ctx.fillRect(-44, -64, 40, 12);
      ctx.strokeRect(-44, -64, 40, 12);
      [-56, -34, -12].forEach((px) => {
        ctx.beginPath();
        ctx.arc(px, -24, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Smokestack puffing stop-motion smoke
      ctx.fillStyle = "#9C5A40";
      ctx.fillRect(-66, -68, 12, 26);
      ctx.strokeRect(-66, -68, 12, 26);
      const smk = Math.floor(stepT * 2) % 3;
      for (let i = 0; i < 3; i++) {
        const k = (i + smk) % 3;
        ctx.fillStyle = "rgba(232,238,242,0.34)";
        ctx.beginPath();
        ctx.arc(-72 - k * 12, -78 - k * 14, 5 + k * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stern A-Frame Submersible Launch Crane (extends out to x = +72!)
      ctx.fillStyle = "#A97D49";
      ctx.beginPath();
      ctx.moveTo(22, -8);
      ctx.lineTo(66, -66);
      ctx.lineTo(78, -62);
      ctx.lineTo(36, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Winch pulley wheel at tip of crane (cable originates here at x=72, y=-62)
      ctx.fillStyle = "#5C4428";
      ctx.beginPath();
      ctx.arc(72, -62, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    // Distant Coastal Lighthouse on far right headland
    const drawDistantLighthouse = (lx: number, ly: number, scale: number, stepT: number) => {
      if (ly < -280 || ly > height + 240) return;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(scale, scale);
      setShadow(16, 8, 0.45);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;

      // Cliff rock
      ctx.fillStyle = "#253440";
      ctx.beginPath();
      ctx.moveTo(-88, 56);
      ctx.lineTo(-56, 2);
      ctx.lineTo(48, 0);
      ctx.lineTo(96, 56);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Rotating beam
      const sweep = Math.sin(stepT * 0.8);
      ctx.save();
      ctx.translate(0, -118);
      ctx.rotate(-0.08 + sweep * 0.2);
      const bg = ctx.createLinearGradient(0, 0, -280, 0);
      bg.addColorStop(0, "rgba(255,236,174,0.32)");
      bg.addColorStop(1, "rgba(255,236,174,0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(-280, -55);
      ctx.lineTo(-280, 45);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Tower
      ctx.fillStyle = "#E6DEC8";
      ctx.beginPath();
      ctx.moveTo(-22, 4);
      ctx.lineTo(-14, -104);
      ctx.lineTo(14, -104);
      ctx.lineTo(22, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#B8533E";
      ctx.fillRect(-19, -46, 38, 22);
      ctx.strokeRect(-19, -46, 38, 22);
      ctx.fillRect(-16, -88, 32, 18);
      ctx.strokeRect(-16, -88, 32, 18);

      // Lantern & dome
      ctx.fillStyle = "#FFE48A";
      ctx.fillRect(-11, -124, 22, 20);
      ctx.strokeRect(-11, -124, 22, 20);
      ctx.fillStyle = "#9C4A36";
      ctx.beginPath();
      ctx.moveTo(-14, -124);
      ctx.quadraticCurveTo(0, -144, 14, -124);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    // Cabled Submarine Capsule (Bathyscaphe) that drops from the ship and travels with us to the bottom!
    const drawCabledSubmarine = (
      sx: number,
      sy: number,
      cableTopY: number,
      scale: number,
      stepT: number,
      hatchOpen: number // 0 = closed, 1 = open at seabed
    ) => {
      ctx.save();

      // Continuous taut inked steel cable running from ship crane above down to capsule top shackle!
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(sx, Math.min(cableTopY, sy - 48 * scale));
      ctx.lineTo(sx, sy - 42 * scale);
      ctx.stroke();

      ctx.strokeStyle = "#A9824E";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, Math.min(cableTopY, sy - 48 * scale));
      ctx.lineTo(sx, sy - 42 * scale);
      ctx.stroke();
      ctx.setLineDash([]);

      // Capsule body
      const sway = hatchOpen > 0.3 ? 0 : Math.sin(stepT * 2.2) * 0.045;
      ctx.translate(sx, sy);
      ctx.rotate(sway);
      ctx.scale(scale, scale);

      // Twin volumetric headlight beams shining left into the deep sea
      const bGrad = ctx.createLinearGradient(-44, 4, -300, 70);
      bGrad.addColorStop(0, "rgba(255, 236, 168, 0.38)");
      bGrad.addColorStop(0.55, "rgba(131, 215, 234, 0.14)");
      bGrad.addColorStop(1, "rgba(131, 215, 234, 0)");
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(-42, -10);
      ctx.lineTo(-300, -10);
      ctx.lineTo(-270, 125);
      ctx.lineTo(-38, 22);
      ctx.closePath();
      ctx.fill();

      setShadow(20, 10, 0.55);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;

      // Top cable shackle & winch ring
      ctx.fillStyle = "#7A5B36";
      ctx.fillRect(-10, -48, 20, 14);
      ctx.strokeRect(-10, -48, 20, 14);

      // Landing skids underneath
      ctx.fillStyle = "#4A5660";
      ctx.fillRect(-38, 34, 76, 8);
      ctx.strokeRect(-38, 34, 76, 8);

      // Riveted Cream & Brass Bathyscaphe Capsule
      ctx.fillStyle = "#D8CFBA";
      ctx.beginPath();
      ctx.roundRect(-52, -36, 104, 70, 32);
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Brass center collar
      ctx.fillStyle = "#B0854B";
      ctx.fillRect(-14, -36, 28, 70);
      ctx.strokeRect(-14, -36, 28, 70);

      // Glowing front viewport (left)
      ctx.fillStyle = "#FFE594";
      ctx.beginPath();
      ctx.arc(-28, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Side exit hatch (swings open when explorers step out at the seabed!)
      ctx.fillStyle = hatchOpen > 0.2 ? "#1A2C38" : "#8A683B";
      ctx.beginPath();
      ctx.roundRect(14, -14, 24, 34, 6);
      ctx.fill();
      ctx.stroke();
      if (hatchOpen > 0.2) {
        ctx.fillStyle = "#9C7846";
        ctx.beginPath();
        ctx.roundRect(38, -14, 14 * hatchOpen, 34, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Rear propeller spinning when descending
      if (hatchOpen < 0.2) {
        const blade = Math.abs(Math.sin(stepT * 9)) * 16 + 4;
        ctx.fillStyle = "#8C6A42";
        ctx.fillRect(52, -blade, 8, blade * 2);
        ctx.strokeRect(52, -blade, 8, blade * 2);
      }

      ctx.restore();
    };

    // Giant Cutout Octopus with 6 Waving Curled Tentacles (Shallow Reef)
    const drawOctopusCutout = (ox: number, oy: number, scale: number, stepT: number) => {
      if (oy < -180 || oy > height + 180) return;
      ctx.save();
      ctx.translate(ox, oy + Math.sin(stepT * 2.2) * 6);
      ctx.scale(scale, scale);
      setShadow(18, 8, 0.45);

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;

      // 6 waving cutout tentacles
      for (let i = 0; i < 6; i++) {
        const side = i < 3 ? -1 : 1;
        const idx = i % 3;
        const wave = Math.sin(stepT * 3.2 + i * 1.1) * 16;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 13;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(side * (10 + idx * 8), 12);
        ctx.quadraticCurveTo(
          side * (34 + idx * 14),
          38 + wave * 0.5,
          side * (56 + idx * 16),
          54 + wave
        );
        ctx.stroke();

        ctx.strokeStyle = "#C45B47";
        ctx.lineWidth = 8;
        ctx.stroke();
      }

      // Bulbous mantle head
      ctx.fillStyle = "#D46A52";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, -14, 34, 30, -0.1, 0, Math.PI * 2);
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Expressive comic eyes
      [-11, 11].forEach((ex) => {
        ctx.fillStyle = "#F5EFE0";
        ctx.beginPath();
        ctx.arc(ex, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex - 2, 0, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    };

    // Sleek Patrol Shark Cutout (Mid-Ocean)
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

      // Tail fin
      ctx.fillStyle = "#486376";
      ctx.beginPath();
      ctx.moveTo(-64, 0);
      ctx.lineTo(-104, -32 + wag);
      ctx.lineTo(-86, wag * 0.3);
      ctx.lineTo(-100, 26 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dorsal fin
      ctx.beginPath();
      ctx.moveTo(-6, -18);
      ctx.lineTo(-22, -52);
      ctx.lineTo(18, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Streamlined body
      ctx.fillStyle = "#5B788C";
      ctx.beginPath();
      ctx.moveTo(82, 4);
      ctx.quadraticCurveTo(38, -28, -68, -4);
      ctx.quadraticCurveTo(-10, 26, 82, 4);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Pale underbelly stripe
      ctx.fillStyle = "#C6D4DC";
      ctx.beginPath();
      ctx.moveTo(74, 6);
      ctx.quadraticCurveTo(20, 22, -46, 8);
      ctx.quadraticCurveTo(18, 12, 74, 6);
      ctx.closePath();
      ctx.fill();

      // Gills & eye
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      [22, 28, 34].forEach((gx) => {
        ctx.beginPath();
        ctx.moveTo(gx, -4);
        ctx.lineTo(gx - 2, 7);
        ctx.stroke();
      });
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(54, -4, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    // Majestic Giant Whale Cutout gliding in the Mid-Deep background!
    const drawWhaleCutout = (wx: number, wy: number, scale: number, stepT: number) => {
      if (wy < -220 || wy > height + 220) return;
      ctx.save();
      ctx.translate(wx, wy + Math.sin(stepT * 1.2) * 12);
      ctx.scale(scale, scale);
      setShadow(24, 12, 0.5);

      const fluke = Math.sin(stepT * 2.2) * 14;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;

      // Tail fluke
      ctx.fillStyle = "#264359";
      ctx.beginPath();
      ctx.moveTo(118, 6);
      ctx.quadraticCurveTo(156, -24 + fluke, 178, -32 + fluke);
      ctx.quadraticCurveTo(162, 6 + fluke * 0.4, 176, 36 + fluke);
      ctx.quadraticCurveTo(150, 22 + fluke * 0.4, 118, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Massive rounded whale body (facing left)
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

      // Grooved pale throat belly
      ctx.fillStyle = "#95B3C2";
      ctx.beginPath();
      ctx.moveTo(-128, 18);
      ctx.quadraticCurveTo(-72, 42, 18, 34);
      ctx.quadraticCurveTo(-56, 20, -128, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pectoral flipper (hinged gentle wave)
      ctx.save();
      ctx.translate(-34, 24);
      ctx.rotate(0.25 + Math.sin(stepT * 1.8) * 0.14);
      ctx.fillStyle = "#294961";
      ctx.beginPath();
      ctx.ellipse(16, 14, 32, 11, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Gentle eye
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

    // Large Sunken Shipwreck Cutout on the Abyssal Ocean Floor (left-center behind the left-aligned terminal!)
    const drawSunkenShipwreck = (wx: number, wy: number, scale: number, stepT: number) => {
      if (wy < -260 || wy > height + 260) return;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(-0.08);
      ctx.scale(scale, scale);
      setShadow(24, 12, 0.65);

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;

      // Broken tilted wooden mast & tattered sail
      ctx.fillStyle = "#524136";
      ctx.save();
      ctx.translate(-35, -40);
      ctx.rotate(-0.22);
      ctx.fillRect(-7, -140, 14, 140);
      ctx.strokeRect(-7, -140, 14, 140);
      // Crossbeam
      ctx.fillRect(-68, -108, 136, 10);
      ctx.strokeRect(-68, -108, 136, 10);
      // Swaying tattered sail cloth
      const sway = Math.sin(stepT * 1.8) * 10;
      ctx.fillStyle = "rgba(182, 174, 154, 0.38)";
      ctx.beginPath();
      ctx.moveTo(-54, -98);
      ctx.lineTo(54, -98);
      ctx.quadraticCurveTo(42 + sway, -44, 24 + sway, -28);
      ctx.lineTo(-10 + sway * 0.5, -52);
      ctx.lineTo(-42 + sway, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Massive broken timber & rusted iron shipwreck hull
      ctx.fillStyle = "#3E3834";
      ctx.beginPath();
      ctx.moveTo(-210, -32);
      ctx.lineTo(135, -48);
      ctx.lineTo(165, -8);
      ctx.lineTo(125, 48);
      ctx.lineTo(-175, 48);
      ctx.closePath();
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Hull planking lines & broken ribs
      ctx.strokeStyle = "rgba(13,21,32,0.7)";
      ctx.lineWidth = 2;
      [-12, 14, 34].forEach((py) => {
        ctx.beginPath();
        ctx.moveTo(-185, py);
        ctx.lineTo(132, py - 8);
        ctx.stroke();
      });

      // Glowing broken portholes on the wreck
      ctx.fillStyle = "rgba(131, 215, 234, 0.55)";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      [-110, -48, 14, 72].forEach((px) => {
        ctx.beginPath();
        ctx.arc(px, 2, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      ctx.restore();
    };

    // Deep-Sea Vintage Brass-Helmet Explorer Cutout stepping out from the submarine capsule!
    const drawExplorerCutout = (
      ex: number,
      ey: number,
      scale: number,
      stepT: number,
      phase: number,
      facingLeft: boolean
    ) => {
      ctx.save();
      const stride = Math.sin(stepT * 4.5 + phase);
      const bob = Math.abs(stride) * -4;
      ctx.translate(ex, ey + bob);
      ctx.scale(facingLeft ? -scale : scale, scale);

      // Headlamp beam shining ahead toward the sunken wreck
      const beam = ctx.createLinearGradient(10, -32, 130, -14);
      beam.addColorStop(0, "rgba(255, 238, 174, 0.42)");
      beam.addColorStop(1, "rgba(131, 215, 234, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(10, -36);
      ctx.lineTo(130, -56);
      ctx.lineTo(130, 12);
      ctx.lineTo(10, -26);
      ctx.closePath();
      ctx.fill();

      setShadow(12, 6, 0.5);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;

      // Hinged legs stepping in stop-motion!
      ctx.fillStyle = "#5B6E78";
      ctx.save();
      ctx.translate(-4, -2);
      ctx.rotate(stride * 0.25);
      ctx.fillRect(-5, 0, 10, 22);
      ctx.strokeRect(-5, 0, 10, 22);
      ctx.restore();

      ctx.save();
      ctx.translate(5, -2);
      ctx.rotate(-stride * 0.25);
      ctx.fillRect(-5, 0, 10, 22);
      ctx.strokeRect(-5, 0, 10, 22);
      ctx.restore();

      // Diving suit torso + oxygen tank
      ctx.fillStyle = "#3E525E";
      ctx.fillRect(-15, -24, 9, 20);
      ctx.strokeRect(-15, -24, 9, 20);

      ctx.fillStyle = "#D4C7AE";
      ctx.beginPath();
      ctx.roundRect(-9, -28, 20, 28, 6);
      ctx.fill();
      clearShadow();
      ctx.stroke();

      // Vintage brass diving helmet
      ctx.fillStyle = "#B88B4A";
      ctx.beginPath();
      ctx.arc(1, -36, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing visor glass
      ctx.fillStyle = "#FFE69C";
      ctx.beginPath();
      ctx.arc(6, -36, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    // =========================================================================
    // MAIN CONTINUOUS VERTICAL STAGE LOOP (60fps scroll + 12fps puppet ticks)
    // =========================================================================
    let smoothDepth = depthRef.current;
    let mouseX = 0;
    let mouseY = 0;
    let smoothMX = 0;
    let smoothMY = 0;
    let lastChapter = 0;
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

      smoothDepth += (depthRef.current - smoothDepth) * 0.085;
      if (!reduced) {
        smoothMX += (mouseX - smoothMX) * 0.045;
        smoothMY += (mouseY - smoothMY) * 0.045;
      }
      const d = clamp(smoothDepth, 0, 1);
      const stepT = Math.floor(elapsed * 12) / 12; // authentic 12 FPS stop-motion

      const ch = d < 0.2 ? 0 : d < 0.46 ? 1 : d < 0.78 ? 2 : 3;
      if (ch !== lastChapter) {
        lastChapter = ch;
        setChapterIdx(ch);
      }

      const tod = timeRef.current;
      const wMode = weatherRef.current;
      const mScale = width < 768 ? 0.62 : 1.0;

      // 1. CONTINUOUS SKY-TO-ABYSS BACKGROUND GRADIENT (No abrupt fade cuts!)
      const surfaceY = worldY(0.045, d); // Waterline rises continuously off top of screen as you dive!
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (d < 0.24) {
        const uwT = smoothstep(0.06, 0.22, d);
        if (tod === "day") {
          bgGrad.addColorStop(0, uwT > 0.5 ? "#123C54" : "#2D6388");
          bgGrad.addColorStop(1, "#0C2B40");
        } else if (tod === "sunset") {
          bgGrad.addColorStop(0, uwT > 0.5 ? "#123248" : "#232C4A");
          bgGrad.addColorStop(1, "#0B2438");
        } else {
          bgGrad.addColorStop(0, "#0D1A2B");
          bgGrad.addColorStop(1, "#091F32");
        }
      } else {
        const deepT = smoothstep(0.24, 0.92, d);
        const rTop = Math.round(18 * (1 - deepT) + 5 * deepT);
        const gTop = Math.round(60 * (1 - deepT) + 11 * deepT);
        const bTop = Math.round(84 * (1 - deepT) + 20 * deepT);
        bgGrad.addColorStop(0, `rgb(${rTop},${gTop},${bTop})`);
        bgGrad.addColorStop(1, "#040912");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. SURFACE SKY, CLOUDS, LIGHTHOUSE & RESEARCH SHIP (with Zoom-Into-Ship at 0% -> 14%!)
      const shipZoomT = smoothstep(0.0, 0.14, d);
      const shipCenterX = width * 0.64 - smoothMX * 24;
      const shipScreenY = surfaceY - 12;

      if (surfaceY > -260) {
        // Clouds & Moon above the waterline
        const cloudCol = tod === "day" ? "#D6E2E8" : tod === "sunset" ? "#8E6E76" : "#2F4156";
        drawCloudCutout(((stepT * 9 + width * 0.15) % (width + 260)) - 130, surfaceY - height * 0.42, 0.95, cloudCol);
        drawCloudCutout(((stepT * 6 + width * 0.72) % (width + 260)) - 130, surfaceY - height * 0.48, 0.8, cloudCol);

        // Back ocean wave rail
        drawWaveRail(surfaceY - 16, stepT * 24 - smoothMX * 12, 130, 14, "#1C4960", "rgba(207,234,224,0.4)");

        // Distant lighthouse on right headland (slides gracefully right as we zoom into the ship!)
        drawDistantLighthouse(
          width * 0.9 + shipZoomT * 110 - smoothMX * 18,
          surfaceY - 4,
          mScale * 0.9,
          stepT
        );

        // THE RESEARCH SHIP (scales up as we zoom into it!)
        const shipScale = mScale * (0.95 + shipZoomT * 0.42);
        drawResearchShipCutout(shipCenterX, shipScreenY, shipScale, stepT);

        // Mid ocean wave rail right in front of the ship hull
        drawWaveRail(surfaceY + 14, -stepT * 38 - smoothMX * 26, 155, 19, "#14384D", "rgba(232,242,246,0.55)");
      }

      // 3. CONTINUOUS UNDERWATER MARINE CREATURES AT THEIR TRUE DEPTH STRATA
      // 3a. Underwater sunlit shafts near the top of the ocean
      if (d > 0.08 && d < 0.48) {
        const rayOp = smoothstep(0.08, 0.2, d) * (1 - smoothstep(0.34, 0.48, d));
        ctx.save();
        ctx.globalAlpha = rayOp;
        for (let i = 0; i < 5; i++) {
          const rx = width * (0.14 + i * 0.18) + Math.sin(stepT * 0.8 + i) * 16;
          const rg = ctx.createLinearGradient(rx, 0, rx + 85, height * 0.85);
          rg.addColorStop(0, "rgba(182, 232, 240, 0.13)");
          rg.addColorStop(1, "rgba(182, 232, 240, 0)");
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(rx, 0);
          ctx.lineTo(rx + 60, 0);
          ctx.lineTo(rx + 165, height);
          ctx.lineTo(rx + 50, height);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 3b. Swimming Fish Schools (Reef & Upper Sea)
      fishPuppets.forEach((f) => {
        const fx = ((((f.x + stepT * f.speed * f.dir) % 1.24) + 1.24) % 1.24 - 0.12) * width;
        const fy = worldY(f.depth, d);
        drawFishCutout(fx, fy, f.size * mScale, f.dir, f.color, stepT, f.phase);
      });

      // 3c. Giant Inked Octopus on Coral Reef Shelf (depth ~ 0.30)
      const octoY = worldY(0.30, d);
      drawOctopusCutout(width * 0.84 - smoothMX * 26, octoY, mScale * 1.1, stepT);

      // 3d. Patrol Shark cruising across Mid-Ocean (depth ~ 0.46)
      const sharkX = ((((0.2 + stepT * 0.055) % 1.35) - 0.17)) * width;
      const sharkY = worldY(0.46, d);
      drawSharkCutout(sharkX, sharkY, mScale * 1.05, 1, stepT);

      // 3e. Majestic Giant Whale gliding slowly in the Deep Pelagic (depth ~ 0.58)
      const whaleX = (1.22 - ((stepT * 0.024 + 0.18) % 1.48)) * width;
      const whaleY = worldY(0.58, d);
      drawWhaleCutout(whaleX, whaleY, mScale * 1.18, stepT);

      // 3f. Pulsing Bioluminescent Jellyfish (Twilight Zone, depth ~ 0.62 - 0.78)
      jellies.forEach((j) => {
        drawJellyCutout(j.x * width - smoothMX * 20, worldY(j.depth, d), j.size * mScale, stepT, j.phase);
      });

      // 4. ABYSSAL OCEAN FLOOR, SUNKEN SHIPWRECK & 2 EXPLORERS (depth ~ 0.94 - 1.0)
      const seabedY = worldY(1.01, d);
      if (seabedY < height + 260) {
        // Back ocean floor ridge
        drawWaveRail(seabedY - 46, -smoothMX * 18, 280, 22, "#0A1724", "rgba(78,122,140,0.16)");

        // Large Sunken Shipwreck positioned toward the LEFT-CENTER (behind & framing the left-aligned terminal!)
        drawSunkenShipwreck(width * 0.34 - smoothMX * 22, seabedY - 26, mScale * 1.15, stepT);

        // 2 Deep-Sea Explorers stepping out of the Cabled Submarine Capsule toward the sunken wreck!
        const exploreProgress = smoothstep(0.84, 0.97, d);
        if (exploreProgress > 0.02) {
          const subLandX = width * 0.78 - smoothMX * 26;
          // Explorer 1 walks further left toward the wreck
          drawExplorerCutout(
            subLandX - 68 - exploreProgress * 125,
            seabedY - 8,
            mScale * 1.1,
            stepT,
            0,
            true
          );
          // Explorer 2 follows right behind examining the seabed
          drawExplorerCutout(
            subLandX - 42 - exploreProgress * 65,
            seabedY - 4,
            mScale * 1.0,
            stepT,
            2.1,
            true
          );
        }

        // Foreground seabed ridge
        drawWaveRail(seabedY + 12, -smoothMX * 40, 230, 24, "#050C15", "rgba(70,110,130,0.12)");
      }

      // 5. THE CABLED SUBMARINE CAPSULE (drops from the ship's crane and travels all the way to the seabed!)
      const shipScaleCur = mScale * (0.95 + shipZoomT * 0.42);
      const craneTipX = shipCenterX + 72 * shipScaleCur;
      const craneTipY = shipScreenY - 62 * shipScaleCur;

      // Capsule X glides smoothly from the ship's crane tip (x~72%) to the right stage column (x~78%)
      const dropT = smoothstep(0.03, 0.18, d);
      const subX = craneTipX * (1 - dropT) + (width * 0.78 - smoothMX * 26) * dropT;
      // Capsule Y starts hanging right under the crane, drops smoothly into center-frame, and lands on the seabed!
      const hangingY = craneTipY + 46 * mScale;
      const cruisingY = height * 0.48 + Math.sin(stepT * 1.6) * 8;
      const landedY = seabedY - 38 * mScale;
      let subY = hangingY * (1 - dropT) + cruisingY * dropT;
      if (seabedY < height + 120) {
        const landBlend = smoothstep(0.82, 0.95, d);
        subY = subY * (1 - landBlend) + landedY * landBlend;
      }
      const hatchOpen = smoothstep(0.85, 0.94, d);

      // Show the cabled submarine as soon as we start scrolling (and slightly hanging from crane at 0%)
      drawCabledSubmarine(
        subX,
        subY,
        craneTipY,
        mScale * (0.78 + dropT * 0.28),
        stepT,
        hatchOpen
      );

      // Foreground ocean wave rail overlaps the cable drop right at the surface!
      if (surfaceY > -200 && surfaceY < height + 100) {
        drawWaveRail(surfaceY + 48, stepT * 52 - smoothMX * 44, 185, 25, "#0B2436", "rgba(235,245,248,0.58)");
      }

      // 6. INKED RAIN ABOVE WATER & RISING BUBBLES UNDERWATER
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

      if (d > 0.12) {
        const vis = smoothstep(0.12, 0.22, d);
        ctx.save();
        ctx.globalAlpha = vis;
        bubbles.forEach((b) => {
          const bx = b.x * width + Math.sin(stepT * 2.2 + b.phase) * 10;
          const by = (((b.y - stepT * b.speed) % 1.1) + 1.1) % 1.1 * height;
          if (by < surfaceY + 20) return;
          if (d < 0.62) {
            ctx.strokeStyle = "rgba(210, 240, 244, 0.45)";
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

      // Left readability scrim so warm ivory portfolio typography always pops cleanly
      const scrim = ctx.createLinearGradient(0, 0, width * 0.68, 0);
      scrim.addColorStop(0, "rgba(5, 11, 20, 0.72)");
      scrim.addColorStop(0.55, "rgba(5, 11, 20, 0.34)");
      scrim.addColorStop(1, "rgba(5, 11, 20, 0)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width * 0.72, height);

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
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#050B14]"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Subtle Paper-Theater Outer Frame */}
      <div className="hidden lg:block absolute inset-4 rounded-xl border border-[#F2EEDB]/[0.09] pointer-events-none" />

      {/* Minimal Chapter Caption Box */}
      <div className="hidden md:flex fixed bottom-6 left-7 z-20 items-center gap-2.5 px-3 py-1.5 rounded bg-[#050B14]/80 border border-[#F2EEDB]/20 backdrop-blur-sm font-mono-code text-[11px] tracking-wider text-[#F2EEDB]/85 shadow-lg">
        <span className="w-1.5 h-1.5 rounded-full bg-[#F5C97A]" />
        <span>{CHAPTER_LABELS[chapterIdx]}</span>
      </div>
    </div>
  );
}
