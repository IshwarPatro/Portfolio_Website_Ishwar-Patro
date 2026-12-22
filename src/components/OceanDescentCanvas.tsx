"use client";

import React, { useEffect, useRef } from "react";

export type TimeOfDay = "day" | "sunset" | "night";
export type WeatherMode = "clear" | "rain" | "storm";

interface OceanDescentCanvasProps {
  depthRef: React.MutableRefObject<number>;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerpRGB(c1: RGB, c2: RGB, t: number): RGB {
  return {
    r: Math.round(lerp(c1.r, c2.r, t)),
    g: Math.round(lerp(c1.g, c2.g, t)),
    b: Math.round(lerp(c1.b, c2.b, t)),
  };
}

function rgbStr(c: RGB, a = 1): string {
  return a === 1 ? `rgb(${c.r}, ${c.g}, ${c.b})` : `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`;
}

// Atmosphere palettes per Time of Day
const SKY_PALETTES: Record<
  TimeOfDay,
  {
    zenith: RGB;
    mid: RGB;
    horizon: RGB;
    waterTop: RGB;
    waterFar: RGB;
    sunColor: RGB;
    sunHalo: RGB;
    sandLight: RGB;
    sandWet: RGB;
    beamIntensity: number;
  }
> = {
  day: {
    zenith: { r: 34, g: 88, b: 136 },
    mid: { r: 66, g: 138, b: 184 },
    horizon: { r: 162, g: 208, b: 226 },
    waterTop: { r: 28, g: 102, b: 138 },
    waterFar: { r: 22, g: 76, b: 112 },
    sunColor: { r: 255, g: 249, b: 228 },
    sunHalo: { r: 255, g: 235, b: 186 },
    sandLight: { r: 218, g: 200, b: 162 },
    sandWet: { r: 146, g: 136, b: 114 },
    beamIntensity: 0.24,
  },
  sunset: {
    zenith: { r: 26, g: 40, b: 78 },
    mid: { r: 94, g: 74, b: 106 },
    horizon: { r: 226, g: 138, b: 92 },
    waterTop: { r: 34, g: 62, b: 94 },
    waterFar: { r: 78, g: 64, b: 84 },
    sunColor: { r: 255, g: 214, b: 148 },
    sunHalo: { r: 245, g: 132, b: 76 },
    sandLight: { r: 182, g: 142, b: 112 },
    sandWet: { r: 104, g: 82, b: 78 },
    beamIntensity: 0.46,
  },
  night: {
    zenith: { r: 6, g: 12, b: 26 },
    mid: { r: 12, g: 24, b: 48 },
    horizon: { r: 24, g: 46, b: 74 },
    waterTop: { r: 10, g: 24, b: 44 },
    waterFar: { r: 8, g: 18, b: 36 },
    sunColor: { r: 232, g: 242, b: 255 },
    sunHalo: { r: 131, g: 196, b: 234 },
    sandLight: { r: 74, g: 84, b: 96 },
    sandWet: { r: 34, g: 46, b: 60 },
    beamIntensity: 0.72,
  },
};

const UNDERWATER_TOP: { at: number; col: RGB }[] = [
  { at: 0.0, col: { r: 24, g: 92, b: 132 } },
  { at: 0.3, col: { r: 18, g: 66, b: 104 } },
  { at: 0.6, col: { r: 11, g: 34, b: 62 } },
  { at: 0.85, col: { r: 7, g: 18, b: 34 } },
  { at: 1.0, col: { r: 4, g: 9, b: 18 } },
];

const UNDERWATER_BOT: { at: number; col: RGB }[] = [
  { at: 0.0, col: { r: 14, g: 56, b: 88 } },
  { at: 0.3, col: { r: 10, g: 38, b: 68 } },
  { at: 0.6, col: { r: 6, g: 20, b: 38 } },
  { at: 0.85, col: { r: 4, g: 10, b: 20 } },
  { at: 1.0, col: { r: 2, g: 5, b: 12 } },
];

function sampleStops(stops: { at: number; col: RGB }[], d: number): RGB {
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (d >= a.at && d <= b.at) {
      return lerpRGB(a.col, b.col, (d - a.at) / (b.at - a.at || 1));
    }
  }
  return stops[stops.length - 1].col;
}

export default function OceanDescentCanvas({
  depthRef,
  timeOfDay,
  weather,
}: OceanDescentCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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

    // Night Stars
    const stars = Array.from({ length: 110 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.56,
      r: 0.5 + Math.random() * 1.4,
      twinkle: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 1.8,
    }));

    // Atmospheric Clouds
    const clouds = Array.from({ length: 7 }, (_, i) => ({
      x: (i / 7) * 1.3 - 0.15,
      y: 0.1 + (i % 3) * 0.11 + Math.random() * 0.05,
      w: 170 + (i % 4) * 75,
      h: 36 + (i % 3) * 16,
      speed: 0.003 + (i % 3) * 0.0018,
    }));

    // Raindrops (active in rain / storm)
    const raindrops = Array.from({ length: width < 768 ? 80 : 160 }, () => ({
      x: Math.random() * 1.2,
      y: Math.random(),
      len: 12 + Math.random() * 18,
      speed: 0.75 + Math.random() * 0.65,
      alpha: 0.15 + Math.random() * 0.25,
    }));

    // Schools of depth-shaded fish
    const fishSchool = Array.from({ length: width < 768 ? 16 : 30 }, (_, i) => {
      const z = 0.35 + (i % 5) * 0.16; // depth perspective 0.35 (far) -> 1.0 (near)
      return {
        x: Math.random() * 1.3 - 0.15,
        depthAnchor: 0.18 + (i % 7) * 0.075 + Math.random() * 0.03,
        speed: (0.014 + z * 0.02) * (i % 3 === 0 ? -1 : 1),
        size: (4.5 + Math.random() * 5.5) * z,
        z,
        phase: Math.random() * Math.PI * 2,
      };
    });

    // Translucent drifting jellyfish
    const jellies = Array.from({ length: 6 }, (_, i) => ({
      x: 0.1 + i * 0.165,
      depthAnchor: 0.45 + (i % 3) * 0.13,
      size: 15 + (i % 3) * 6,
      phase: i * 1.35,
    }));

    // Rising bubbles & deep marine snow / bioluminescent motes
    const particles = Array.from({ length: width < 768 ? 50 : 100 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 2.4,
      speedY: 0.012 + Math.random() * 0.025,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 6 + Math.random() * 14,
      alpha: 0.14 + Math.random() * 0.36,
    }));

    let smoothDepth = depthRef.current;
    let mouseX = 0;
    let smoothMouseX = 0;
    let lightningFlash = 0;
    let nextLightning = 3.5;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / width - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const drawTerrainLayer = (
      baseY: number,
      amp1: number,
      amp2: number,
      freq: number,
      phase: number,
      parallaxX: number,
      fillStyle: string | CanvasGradient
    ) => {
      if (baseY > height + 240 || baseY < -height * 0.7) return;
      ctx.beginPath();
      ctx.moveTo(0, height + 100);
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const x = (i / steps) * width;
        const nx = (x + parallaxX) * freq;
        const y =
          baseY +
          Math.sin(nx + phase) * amp1 +
          Math.cos(nx * 2.1 - phase * 0.65) * amp2;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height + 100);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
    };

    // Realistic Soft Multi-Puff Atmospheric Cloud Bank (no sharp oval edges)
    const drawCloud = (cx: number, cy: number, cw: number, ch: number, alpha: number, tint: RGB) => {
      const puffs = [
        { ox: -0.34, oy: 0.14, r: 0.24 },
        { ox: -0.16, oy: -0.06, r: 0.3 },
        { ox: 0.04, oy: -0.12, r: 0.34 },
        { ox: 0.22, oy: -0.02, r: 0.28 },
        { ox: 0.36, oy: 0.14, r: 0.22 },
      ];
      puffs.forEach((p) => {
        const px = cx + p.ox * cw;
        const py = cy + p.oy * ch * 1.4;
        const pr = p.r * cw * 0.72;
        const grad = ctx.createRadialGradient(px, py - pr * 0.15, pr * 0.05, px, py, pr);
        grad.addColorStop(0, rgbStr(tint, alpha * 0.55));
        grad.addColorStop(0.45, rgbStr(tint, alpha * 0.22));
        grad.addColorStop(1, rgbStr(tint, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    // Realistic Shaded Ocean Surface with Horizon Perspective & Sun/Moon Glitter Path
    const drawRealisticSeaSurface = (
      horizonY: number,
      shoreY: number,
      sunX: number,
      pal: (typeof SKY_PALETTES)[TimeOfDay],
      wMode: WeatherMode,
      t: number
    ) => {
      const seaH = Math.max(40, shoreY - horizonY + 30);
      const seaGrad = ctx.createLinearGradient(0, horizonY, 0, shoreY + 30);
      const stormDim = wMode === "storm" ? 0.65 : wMode === "rain" ? 0.8 : 1.0;
      const farCol = {
        r: Math.round(pal.waterFar.r * stormDim),
        g: Math.round(pal.waterFar.g * stormDim),
        b: Math.round(pal.waterFar.b * stormDim),
      };
      const nearCol = {
        r: Math.round(pal.waterTop.r * stormDim),
        g: Math.round(pal.waterTop.g * stormDim),
        b: Math.round(pal.waterTop.b * stormDim),
      };
      seaGrad.addColorStop(0, rgbStr(farCol));
      seaGrad.addColorStop(0.55, rgbStr(nearCol));
      seaGrad.addColorStop(1, rgbStr(lerpRGB(nearCol, { r: 78, g: 158, b: 178 }, 0.35)));
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, horizonY, width, seaH);

      // Perspective Wave Ripples & Specular Sun/Moon Glitter Path
      const rows = 26;
      const glitterMult = wMode === "clear" ? 1.0 : wMode === "rain" ? 0.35 : 0.2;
      for (let i = 0; i < rows; i++) {
        const p = i / rows; // 0 = far horizon, 1 = near surf
        const y = horizonY + Math.pow(p, 1.55) * (shoreY - horizonY);
        const waveAmp = (0.8 + p * 3.2) * (wMode === "storm" ? 1.9 : 1.0);
        const waveFreq = 0.025 - p * 0.016;

        // Subtle dark trough + light crest
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.04 + p * 0.08) * (wMode === "storm" ? 1.5 : 1)})`;
        ctx.lineWidth = 0.7 + p * 1.4;
        ctx.beginPath();
        const segs = 28;
        for (let s = 0; s <= segs; s++) {
          const x = (s / segs) * width;
          const wy = y + Math.sin(x * waveFreq + t * (1.2 + p) + i * 1.7) * waveAmp;
          if (s === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();

        // Specular Sun/Moon Shimmer Column on the Water
        if (glitterMult > 0.05) {
          const spread = 24 + p * 145;
          const shimmerCount = 3 + Math.floor(p * 6);
          for (let g = 0; g < shimmerCount; g++) {
            const hash = Math.sin(i * 12.9898 + g * 78.233 + Math.floor(t * 5) * 0.35);
            const gx = sunX + hash * spread;
            const gw = (5 + p * 22) * (0.6 + 0.4 * Math.sin(t * 3 + i + g));
            ctx.fillStyle = rgbStr(pal.sunColor, (0.14 + (1 - Math.abs(hash)) * 0.28) * glitterMult);
            ctx.fillRect(gx - gw * 0.5, y - 0.6, gw, 1.2 + p * 1.2);
          }
        }
      }
    };

    // Realistic Cylindrical-Shaded Coastal Lighthouse on Detailed Rocky Headland
    const drawRealisticLighthouse = (
      lx: number,
      baseY: number,
      scale: number,
      pal: (typeof SKY_PALETTES)[TimeOfDay],
      tod: TimeOfDay,
      wMode: WeatherMode,
      t: number
    ) => {
      ctx.save();
      ctx.translate(lx, baseY);
      ctx.scale(scale, scale);

      // 1. Multi-faceted Rocky Cliff Headland with Cast Shadows
      const rockDark = tod === "night" ? "#0d1624" : tod === "sunset" ? "#262230" : "#253646";
      const rockMid = tod === "night" ? "#172538" : tod === "sunset" ? "#453744" : "#3d5466";
      const rockLit = tod === "night" ? "#253b54" : tod === "sunset" ? "#7a5856" : "#6c7f86";

      ctx.fillStyle = rockDark;
      ctx.beginPath();
      ctx.moveTo(-145, 58);
      ctx.lineTo(-105, 18);
      ctx.lineTo(-68, 4);
      ctx.lineTo(-22, -6);
      ctx.lineTo(36, -4);
      ctx.lineTo(92, 14);
      ctx.lineTo(155, 58);
      ctx.closePath();
      ctx.fill();

      // Sunlit rock facets on left/top edge
      ctx.fillStyle = rockMid;
      ctx.beginPath();
      ctx.moveTo(-118, 42);
      ctx.lineTo(-68, 4);
      ctx.lineTo(-22, -6);
      ctx.lineTo(14, 18);
      ctx.lineTo(-42, 46);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = rockLit;
      ctx.beginPath();
      ctx.moveTo(-92, 22);
      ctx.lineTo(-64, 5);
      ctx.lineTo(-22, -5);
      ctx.lineTo(-18, 8);
      ctx.lineTo(-56, 22);
      ctx.closePath();
      ctx.fill();

      // Crashing white sea spray at the rocky base
      const sprayPulse = 0.55 + 0.45 * Math.sin(t * 2.1);
      const sprayGrad = ctx.createRadialGradient(-92, 34, 4, -92, 34, 46);
      sprayGrad.addColorStop(0, `rgba(240, 246, 250, ${0.42 * sprayPulse})`);
      sprayGrad.addColorStop(1, "rgba(240, 246, 250, 0)");
      ctx.fillStyle = sprayGrad;
      ctx.beginPath();
      ctx.ellipse(-92, 34, 46, 16, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // 2. Volumetric Rotating Fresnel Lighthouse Beam (dramatic at Sunset/Night/Storm)
      const sweep = Math.sin(t * 0.55);
      const beamStrength = pal.beamIntensity * (wMode === "clear" ? 1 : 1.25);
      const beamLen = 520;
      const beamAngle = -0.04 + sweep * 0.12;

      ctx.save();
      ctx.translate(0, -148);
      ctx.rotate(beamAngle);
      const bGrad = ctx.createLinearGradient(0, 0, -beamLen, 0);
      bGrad.addColorStop(0, `rgba(255, 244, 200, ${beamStrength * 1.15})`);
      bGrad.addColorStop(0.28, `rgba(255, 232, 168, ${beamStrength * 0.52})`);
      bGrad.addColorStop(0.7, `rgba(220, 235, 245, ${beamStrength * 0.14})`);
      bGrad.addColorStop(1, "rgba(220, 235, 245, 0)");
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(-beamLen, -74);
      ctx.lineTo(-beamLen, 62);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();

      // Secondary opposite Fresnel cone
      const b2Grad = ctx.createLinearGradient(0, 0, 200, 0);
      b2Grad.addColorStop(0, `rgba(255, 244, 200, ${beamStrength * 0.7})`);
      b2Grad.addColorStop(1, "rgba(255, 244, 200, 0)");
      ctx.fillStyle = b2Grad;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(200, -34);
      ctx.lineTo(200, 28);
      ctx.lineTo(0, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 3. Stone Keeper's House with Shaded Roof & Warm Lit Windows
      const houseLit = tod === "night" ? "#3c4b5c" : tod === "sunset" ? "#b6988e" : "#dcd8cc";
      const houseShade = tod === "night" ? "#202b38" : tod === "sunset" ? "#6d585a" : "#9ba3a8";
      const houseGrad = ctx.createLinearGradient(20, 0, 62, 0);
      houseGrad.addColorStop(0, houseLit);
      houseGrad.addColorStop(1, houseShade);
      ctx.fillStyle = houseGrad;
      ctx.fillRect(22, -26, 40, 24);

      ctx.fillStyle = tod === "night" ? "#2c1e24" : "#7c322c";
      ctx.beginPath();
      ctx.moveTo(18, -26);
      ctx.lineTo(42, -41);
      ctx.lineTo(66, -26);
      ctx.closePath();
      ctx.fill();

      // Warm glowing cottage windows
      ctx.fillStyle = tod === "day" ? "rgba(42, 58, 72, 0.85)" : "rgba(255, 214, 128, 0.95)";
      ctx.fillRect(30, -19, 7, 8);
      ctx.fillRect(46, -19, 7, 8);

      // 4. Cylindrical 3D-Shaded Stone Lighthouse Tower (left sunlit -> right deep shadow)
      const towerPath = () => {
        ctx.beginPath();
        ctx.moveTo(-21, -2);
        ctx.lineTo(-13, -134);
        ctx.lineTo(13, -134);
        ctx.lineTo(21, -2);
        ctx.closePath();
      };

      const whiteCyl = ctx.createLinearGradient(-21, 0, 21, 0);
      if (tod === "night") {
        whiteCyl.addColorStop(0, "#6f8398");
        whiteCyl.addColorStop(0.42, "#4a5c70");
        whiteCyl.addColorStop(1, "#1c2736");
      } else if (tod === "sunset") {
        whiteCyl.addColorStop(0, "#f2ccb2");
        whiteCyl.addColorStop(0.45, "#bfa092");
        whiteCyl.addColorStop(1, "#584852");
      } else {
        whiteCyl.addColorStop(0, "#f4f2e8");
        whiteCyl.addColorStop(0.45, "#d8d6cc");
        whiteCyl.addColorStop(1, "#828f98");
      }
      towerPath();
      ctx.fillStyle = whiteCyl;
      ctx.fill();

      // Clipped Cylindrical Crimson Bands + Stone Mortar Rings
      ctx.save();
      towerPath();
      ctx.clip();

      const redCyl = ctx.createLinearGradient(-21, 0, 21, 0);
      if (tod === "night") {
        redCyl.addColorStop(0, "#5e2d32");
        redCyl.addColorStop(0.5, "#3d1c22");
        redCyl.addColorStop(1, "#190d12");
      } else if (tod === "sunset") {
        redCyl.addColorStop(0, "#c85240");
        redCyl.addColorStop(0.5, "#8f342c");
        redCyl.addColorStop(1, "#3f1c20");
      } else {
        redCyl.addColorStop(0, "#c84638");
        redCyl.addColorStop(0.5, "#9c3228");
        redCyl.addColorStop(1, "#541e1c");
      }
      ctx.fillStyle = redCyl;
      ctx.fillRect(-24, -56, 48, 28);
      ctx.fillRect(-24, -112, 48, 26);

      // Subtle architectural stone rings
      ctx.strokeStyle = "rgba(0, 0, 0, 0.12)";
      ctx.lineWidth = 0.8;
      for (let ry = -16; ry > -130; ry -= 14) {
        ctx.beginPath();
        ctx.moveTo(-22, ry);
        ctx.lineTo(22, ry);
        ctx.stroke();
      }
      ctx.restore();

      // Recessed Lighthouse Stairwell Windows
      ctx.fillStyle = tod === "night" ? "rgba(255, 216, 138, 0.85)" : "rgba(18, 28, 40, 0.85)";
      ctx.fillRect(-3, -76, 5, 9);
      ctx.fillRect(-3, -22, 5, 10);

      // 5. Iron Gallery Deck & Railing
      ctx.fillStyle = "#16202c";
      ctx.fillRect(-19, -138, 38, 5);
      ctx.strokeStyle = "rgba(220, 228, 234, 0.45)";
      ctx.lineWidth = 1;
      ctx.strokeRect(-18, -144, 36, 6);

      // 6. Glass Lantern Room & Glowing Fresnel Core
      const glassGrad = ctx.createRadialGradient(0, -150, 1, 0, -150, 12);
      glassGrad.addColorStop(0, "#fffdf0");
      glassGrad.addColorStop(0.55, "rgba(255, 228, 152, 0.92)");
      glassGrad.addColorStop(1, "rgba(198, 224, 236, 0.45)");
      ctx.fillStyle = glassGrad;
      ctx.fillRect(-10, -158, 20, 18);

      // Iron mullions
      ctx.strokeStyle = "rgba(18, 26, 36, 0.85)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-10, -158, 20, 18);
      ctx.beginPath();
      ctx.moveTo(-3.5, -158);
      ctx.lineTo(-3.5, -140);
      ctx.moveTo(3.5, -158);
      ctx.lineTo(3.5, -140);
      ctx.stroke();

      // Atmospheric Lantern Bloom
      const lampBloom = ctx.createRadialGradient(0, -149, 3, 0, -149, 48);
      lampBloom.addColorStop(0, `rgba(255, 246, 208, ${0.75 + pal.beamIntensity * 0.25})`);
      lampBloom.addColorStop(0.4, `rgba(255, 224, 148, ${0.28 + pal.beamIntensity * 0.2})`);
      lampBloom.addColorStop(1, "rgba(255, 224, 148, 0)");
      ctx.fillStyle = lampBloom;
      ctx.beginPath();
      ctx.arc(0, -149, 48, 0, Math.PI * 2);
      ctx.fill();

      // Copper/Crimson Cupola Dome & Lightning Rod
      ctx.fillStyle = tod === "night" ? "#3b1c20" : "#8e2d26";
      ctx.beginPath();
      ctx.moveTo(-13, -158);
      ctx.quadraticCurveTo(0, -174, 13, -158);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(235, 240, 244, 0.75)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -166);
      ctx.lineTo(0, -179);
      ctx.stroke();

      ctx.restore();
    };

    // Realistic Distant Research Vessel with Shaded Hull, Superstructure & Night Navigation Lights
    const drawRealisticShip = (sx: number, sy: number, tod: TimeOfDay, t: number) => {
      ctx.save();
      ctx.translate(sx, sy + Math.sin(t * 1.35) * 2.2);
      ctx.rotate(Math.sin(t * 1.05) * 0.022);

      // Hull with waterline shadow
      const hullGrad = ctx.createLinearGradient(0, -4, 0, 14);
      hullGrad.addColorStop(0, tod === "night" ? "#1b2838" : "#223447");
      hullGrad.addColorStop(0.65, "#101a26");
      hullGrad.addColorStop(1, "#5c2524"); // red anti-fouling lower hull stripe
      ctx.fillStyle = hullGrad;
      ctx.beginPath();
      ctx.moveTo(-64, 0);
      ctx.lineTo(72, -3);
      ctx.lineTo(56, 13);
      ctx.lineTo(-54, 13);
      ctx.closePath();
      ctx.fill();

      // White upper deckhouse & bridge tiers
      const deckCol = tod === "night" ? "#4e6276" : tod === "sunset" ? "#d6b8a8" : "#e8e8e0";
      const deckShade = tod === "night" ? "#2a3848" : tod === "sunset" ? "#8b6d6c" : "#a9b4bc";
      const supGrad = ctx.createLinearGradient(-22, 0, 28, 0);
      supGrad.addColorStop(0, deckCol);
      supGrad.addColorStop(1, deckShade);
      ctx.fillStyle = supGrad;
      ctx.fillRect(-26, -11, 56, 11);
      ctx.fillRect(-14, -21, 32, 10);

      // Bridge windows
      ctx.fillStyle = tod === "night" ? "rgba(255, 224, 148, 0.9)" : "rgba(18, 30, 44, 0.85)";
      ctx.fillRect(-10, -18, 22, 4);

      // Aft crane / research A-frame
      ctx.strokeStyle = deckShade;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.lineTo(-34, -14);
      ctx.lineTo(-26, 0);
      ctx.stroke();

      // Radar mast & communications array
      ctx.strokeStyle = deckCol;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2, -21);
      ctx.lineTo(2, -39);
      ctx.moveTo(-6, -32);
      ctx.lineTo(10, -32);
      ctx.stroke();

      // Navigation & cabin lights (glowing warmly at Sunset/Night)
      if (tod !== "day") {
        // Masthead white light
        ctx.fillStyle = "rgba(255, 248, 220, 0.95)";
        ctx.beginPath();
        ctx.arc(2, -40, 2, 0, Math.PI * 2);
        ctx.fill();
        // Port red & starboard green
        ctx.fillStyle = "rgba(255, 92, 82, 0.9)";
        ctx.beginPath();
        ctx.arc(-20, -11, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(110, 240, 170, 0.9)";
        ctx.beginPath();
        ctx.arc(24, -11, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft hull reflection & foam wake on ocean surface
      ctx.fillStyle = "rgba(10, 22, 36, 0.35)";
      ctx.fillRect(-52, 13, 106, 5);
      ctx.strokeStyle = "rgba(230, 242, 248, 0.32)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-78, 14);
      ctx.lineTo(78, 14);
      ctx.stroke();

      ctx.restore();
    };

    // Realistic Depth-Shaded Fish
    const drawFish = (x: number, y: number, size: number, dir: number, phase: number, z: number) => {
      if (y < -40 || y > height + 40) return;
      ctx.save();
      ctx.translate(x, y);
      if (dir < 0) ctx.scale(-1, 1);

      const wag = Math.sin(phase) * (size * 0.28);
      const alpha = 0.22 + z * 0.42;
      const bodyGrad = ctx.createLinearGradient(0, -size * 0.4, 0, size * 0.4);
      bodyGrad.addColorStop(0, `rgba(190, 232, 244, ${alpha})`);
      bodyGrad.addColorStop(1, `rgba(38, 86, 118, ${alpha * 0.85})`);
      ctx.fillStyle = bodyGrad;

      ctx.beginPath();
      ctx.ellipse(0, 0, size, size * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-size * 0.82, 0);
      ctx.lineTo(-size * 1.55, -size * 0.46 + wag);
      ctx.lineTo(-size * 1.3, wag * 0.5);
      ctx.lineTo(-size * 1.55, size * 0.46 + wag);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    const drawSeaTurtle = (x: number, y: number, scale: number, t: number) => {
      if (y < -90 || y > height + 90) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.rotate(-0.12 + Math.sin(t * 0.8) * 0.05);

      const flap = Math.sin(t * 2.1) * 0.34;
      ctx.fillStyle = "rgba(128, 198, 212, 0.32)";

      ctx.save();
      ctx.rotate(flap);
      ctx.beginPath();
      ctx.ellipse(4, -19, 7, 19, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.rotate(-flap * 0.8);
      ctx.beginPath();
      ctx.ellipse(4, 19, 7, 19, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const shellGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 24);
      shellGrad.addColorStop(0, "rgba(182, 228, 234, 0.42)");
      shellGrad.addColorStop(1, "rgba(28, 68, 92, 0.36)");
      ctx.fillStyle = shellGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 23, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(26, 0, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawMantaRay = (x: number, y: number, scale: number, t: number) => {
      if (y < -120 || y > height + 120) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const wing = Math.sin(t * 1.55) * 9;

      const grad = ctx.createLinearGradient(30, 0, -25, 0);
      grad.addColorStop(0, "rgba(131, 215, 234, 0.28)");
      grad.addColorStop(1, "rgba(24, 58, 86, 0.22)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(34, 0);
      ctx.quadraticCurveTo(8, -14, -12, -48 + wing);
      ctx.quadraticCurveTo(-18, -12, -28, 0);
      ctx.quadraticCurveTo(-18, 12, -12, 48 - wing);
      ctx.quadraticCurveTo(8, 14, 34, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(131, 215, 234, 0.22)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.quadraticCurveTo(-52, Math.sin(t * 2) * 8, -78, Math.sin(t * 2 + 1) * 12);
      ctx.stroke();

      ctx.restore();
    };

    const drawJellyfish = (x: number, y: number, size: number, t: number, phase: number) => {
      if (y < -100 || y > height + 100) return;
      const pulse = Math.sin(t * 1.85 + phase);
      const bellW = size * (1 + pulse * 0.14);
      const bellH = size * (0.72 - pulse * 0.08);
      const bobY = y + Math.sin(t * 1.1 + phase) * 12;

      ctx.save();
      ctx.translate(x, bobY);

      const grad = ctx.createRadialGradient(0, -bellH * 0.25, 2, 0, 0, bellW * 1.25);
      grad.addColorStop(0, "rgba(164, 232, 248, 0.45)");
      grad.addColorStop(0.6, "rgba(96, 178, 216, 0.18)");
      grad.addColorStop(1, "rgba(96, 178, 216, 0.02)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, bellW, bellH, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(186, 234, 246, 0.26)";
      ctx.lineWidth = 1.1;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * (bellW * 0.26), 0);
        const sway = Math.sin(t * 2.2 + phase + i) * 7;
        ctx.quadraticCurveTo(i * (bellW * 0.3) + sway, size * 1.1, i * (bellW * 0.22) - sway * 0.5, size * 2.3);
        ctx.stroke();
      }

      ctx.restore();
    };

    // Shaded Deep-Sea Research Submersible with Volumetric Twin Floodlights
    const drawSubmarine = (x: number, y: number, t: number, depthProg: number) => {
      if (y < -120 || y > height + 120) return;
      ctx.save();
      ctx.translate(x, y + Math.sin(t * 1.2) * 5);
      ctx.rotate(0.05 + Math.sin(t * 0.8) * 0.02);

      const beamLen = width < 640 ? 170 : 280;
      const beamAlpha = 0.16 + depthProg * 0.22;
      const beamGrad = ctx.createLinearGradient(36, 0, 36 + beamLen, 0);
      beamGrad.addColorStop(0, `rgba(255, 248, 224, ${beamAlpha})`);
      beamGrad.addColorStop(0.45, `rgba(131, 215, 234, ${beamAlpha * 0.5})`);
      beamGrad.addColorStop(1, "rgba(131, 215, 234, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(36, -6);
      ctx.lineTo(36 + beamLen, -64);
      ctx.lineTo(36 + beamLen, 64);
      ctx.lineTo(36, 6);
      ctx.closePath();
      ctx.fill();

      // 3D-shaded pressure hull
      const hullGrad = ctx.createLinearGradient(0, -18, 0, 18);
      hullGrad.addColorStop(0, "rgba(222, 230, 228, 0.82)");
      hullGrad.addColorStop(0.55, "rgba(134, 162, 174, 0.78)");
      hullGrad.addColorStop(1, "rgba(28, 46, 66, 0.88)");
      ctx.fillStyle = hullGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      // Conning tower
      ctx.fillStyle = "rgba(182, 204, 212, 0.78)";
      ctx.fillRect(-10, -26, 20, 12);
      ctx.strokeStyle = "rgba(232, 240, 242, 0.65)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(2, -26);
      ctx.lineTo(2, -34);
      ctx.lineTo(10, -34);
      ctx.stroke();

      // Glowing viewports
      [-14, 0, 14].forEach((wx) => {
        ctx.fillStyle = "rgba(255, 236, 176, 0.75)";
        ctx.beginPath();
        ctx.arc(wx, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = "rgba(146, 178, 192, 0.6)";
      ctx.fillRect(-50, -9, 6, 18);

      ctx.restore();
    };

    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!prefersReducedMotion) elapsed += dt;

      smoothDepth += (depthRef.current - smoothDepth) * 0.085;
      smoothMouseX += (mouseX - smoothMouseX) * 0.04;
      const d = clamp(smoothDepth, 0, 1);
      const tod = timeRef.current;
      const wMode = weatherRef.current;
      const pal = SKY_PALETTES[tod];

      // Storm lightning timer
      if (wMode === "storm" && !prefersReducedMotion) {
        nextLightning -= dt;
        if (nextLightning <= 0) {
          lightningFlash = 0.75;
          nextLightning = 3.5 + Math.random() * 5.5;
        }
        lightningFlash = Math.max(0, lightningFlash - dt * 3.2);
      } else {
        lightningFlash = 0;
      }

      // Submersion factor: 0 = on beach looking out at ocean, 1 = fully underwater
      const diveT = clamp(d / 0.14, 0, 1);
      const uwBlend = clamp((d - 0.04) / 0.1, 0, 1);
      const uwDepth = clamp((d - 0.08) / 0.92, 0, 1);

      // 1. BASE BACKGROUND: Underwater Column (always ready underneath as surface dissolves)
      const uwTop = sampleStops(UNDERWATER_TOP, uwDepth);
      const uwBot = sampleStops(UNDERWATER_BOT, uwDepth);
      // Night/Storm subtly deepens shallow underwater brightness
      const uwLightMod = tod === "night" ? 0.62 : tod === "sunset" ? 0.84 : 1.0;
      const uwGrad = ctx.createLinearGradient(0, 0, 0, height);
      uwGrad.addColorStop(
        0,
        rgbStr({
          r: Math.round(uwTop.r * lerp(uwLightMod, 1, uwDepth)),
          g: Math.round(uwTop.g * lerp(uwLightMod, 1, uwDepth)),
          b: Math.round(uwTop.b * lerp(uwLightMod, 1, uwDepth)),
        })
      );
      uwGrad.addColorStop(1, rgbStr(uwBot));
      ctx.fillStyle = uwGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. ABOVE-WATER COASTAL SCENE (0% -> 14%) WITH BLACK-HOLE-STYLE EXPONENTIAL ZOOM INTO THE SEA!
      const surfaceAlpha = clamp(1 - uwBlend, 0, 1);
      if (surfaceAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = surfaceAlpha;

        // Exponential camera zoom directly into the ocean focal point (just like the Black Hole zoom!)
        const zoomScale = 1 + Math.pow(diveT, 1.65) * 2.4;
        const focusX = width * 0.5;
        const focusY = height * 0.68; // zoom straight into the ocean surface!
        ctx.translate(focusX, focusY);
        ctx.scale(zoomScale, zoomScale);
        ctx.translate(-focusX, -focusY);

        const horizonY = height * 0.62;
        const shoreY = height * 0.79;

        // 2a. Multi-stop Atmospheric Sky
        const stormGrey = wMode === "storm" ? 0.48 : wMode === "rain" ? 0.72 : 1.0;
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
        skyGrad.addColorStop(
          0,
          rgbStr({
            r: Math.round(pal.zenith.r * stormGrey),
            g: Math.round(pal.zenith.g * stormGrey),
            b: Math.round(pal.zenith.b * stormGrey),
          })
        );
        skyGrad.addColorStop(
          0.55,
          rgbStr({
            r: Math.round(pal.mid.r * stormGrey),
            g: Math.round(pal.mid.g * stormGrey),
            b: Math.round(pal.mid.b * stormGrey),
          })
        );
        skyGrad.addColorStop(
          1,
          rgbStr({
            r: Math.round(pal.horizon.r * stormGrey),
            g: Math.round(pal.horizon.g * stormGrey),
            b: Math.round(pal.horizon.b * stormGrey),
          })
        );
        ctx.fillStyle = skyGrad;
        ctx.fillRect(-width * 0.2, -height * 0.2, width * 1.4, horizonY + height * 0.22);

        // 2b. Twinkling Night Stars
        if (tod === "night" && wMode === "clear") {
          stars.forEach((st) => {
            const tw = 0.35 + 0.65 * Math.sin(elapsed * st.speed + st.twinkle);
            ctx.fillStyle = `rgba(235, 245, 255, ${tw * 0.82})`;
            ctx.beginPath();
            ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // 2c. Sun / Sunset Orb / Crescent Moon
        const sunX = width * 0.68 - smoothMouseX * 18;
        const sunY = tod === "sunset" ? horizonY - 26 : height * 0.2;
        if (wMode !== "storm") {
          const haloR = tod === "sunset" ? width * 0.42 : width * 0.32;
          const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, haloR);
          halo.addColorStop(0, rgbStr(pal.sunColor, wMode === "rain" ? 0.32 : 0.72));
          halo.addColorStop(0.22, rgbStr(pal.sunHalo, wMode === "rain" ? 0.14 : 0.34));
          halo.addColorStop(1, rgbStr(pal.sunHalo, 0));
          ctx.fillStyle = halo;
          ctx.fillRect(0, 0, width, horizonY + 40);

          // Crisp Sun/Moon Disc
          ctx.fillStyle = rgbStr(pal.sunColor, wMode === "rain" ? 0.45 : 0.94);
          ctx.beginPath();
          ctx.arc(sunX, sunY, tod === "night" ? 18 : 22, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2d. Soft Drifting Clouds
        const cloudTint =
          tod === "night"
            ? { r: 42, g: 58, b: 84 }
            : tod === "sunset"
            ? { r: 235, g: 162, b: 124 }
            : { r: 242, g: 246, b: 250 };
        const cloudAlpha = wMode === "storm" ? 0.55 : wMode === "rain" ? 0.42 : 0.24;
        clouds.forEach((c) => {
          const cx = (((c.x + elapsed * c.speed) % 1.4) - 0.2) * width;
          drawCloud(cx, c.y * height, c.w, c.h, cloudAlpha, cloudTint);
        });

        // 2e. Lightning Flash in Storm Sky
        if (lightningFlash > 0.02) {
          ctx.fillStyle = `rgba(218, 236, 255, ${lightningFlash * 0.35})`;
          ctx.fillRect(0, 0, width, horizonY + 10);
        }

        // 2f. Realistic Perspective Sea Surface with Specular Glitter
        drawRealisticSeaSurface(horizonY, shoreY, sunX, pal, wMode, elapsed);

        // 2g. Distant Realistic Research Ship on the Ocean Horizon
        drawRealisticShip(width * 0.62 - smoothMouseX * 16, horizonY + 8, tod, elapsed);

        // 2h. Realistic 3D-Shaded Coastal Lighthouse on Rocky Headland (Right Third)
        const lhScale = width < 640 ? 0.68 : 1.04;
        drawRealisticLighthouse(
          width * 0.86 - smoothMouseX * 24,
          horizonY + 26,
          lhScale,
          pal,
          tod,
          wMode,
          elapsed
        );

        // 2i. Realistic Wet-Sand Shore, Translucent Lapping Seafoam & Golden Beach Foreground
        const wetGrad = ctx.createLinearGradient(0, shoreY - 10, 0, height + 20);
        wetGrad.addColorStop(0, rgbStr(pal.sandWet, 0.92));
        wetGrad.addColorStop(0.28, rgbStr(pal.sandLight, 0.96));
        wetGrad.addColorStop(1, rgbStr(lerpRGB(pal.sandLight, { r: 162, g: 142, b: 108 }, 0.35), 1));

        // Animated lapping surf foam edge
        const foamOffset = Math.sin(elapsed * 1.15) * 7;
        drawTerrainLayer(shoreY - 4 + foamOffset, 7, 3, 0.0042, elapsed * 0.55, smoothMouseX * 26, "rgba(240, 248, 252, 0.55)");
        drawTerrainLayer(shoreY + 6 + foamOffset * 0.5, 9, 4, 0.0032, 0.7, smoothMouseX * 30, wetGrad);

        // Subtle dark atmospheric left-side vignette so cream Hero text stays razor-sharp in Day/Sunset/Night
        const heroReadGrad = ctx.createLinearGradient(0, 0, width * 0.68, 0);
        heroReadGrad.addColorStop(0, tod === "night" ? "rgba(6, 12, 24, 0.35)" : "rgba(12, 34, 54, 0.32)");
        heroReadGrad.addColorStop(1, "rgba(12, 34, 54, 0)");
        ctx.fillStyle = heroReadGrad;
        ctx.fillRect(0, 0, width * 0.7, height);

        ctx.restore();
      }

      // 2j. LIVE WEATHER OVERLAY (Rain / Storm Streaks Above Water)
      if ((wMode === "rain" || wMode === "storm") && surfaceAlpha > 0.05) {
        ctx.save();
        ctx.globalAlpha = surfaceAlpha;
        const slant = wMode === "storm" ? -6.5 : -3.0;
        const count = wMode === "storm" ? raindrops.length : Math.floor(raindrops.length * 0.6);
        ctx.strokeStyle = "rgba(214, 232, 246, 0.34)";
        ctx.lineWidth = 1;
        for (let i = 0; i < count; i++) {
          const r = raindrops[i];
          if (!prefersReducedMotion) {
            r.y += r.speed * dt * (wMode === "storm" ? 1.45 : 1.0);
            r.x += (slant * 0.004) * dt * 60;
            if (r.y > 1.05) {
              r.y = -0.05;
              r.x = Math.random() * 1.25;
            }
          }
          const rx = r.x * width;
          const ry = r.y * height;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + slant, ry + r.len);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. WATER-ENTRY SUBMERSION MENISCUS & REFRACTION FLASH (0.04 -> 0.16)
      if (d > 0.035 && d < 0.17) {
        const subP = (d - 0.035) / 0.135;
        const menY = height * (0.76 - subP * 0.96);
        const menA = Math.sin(subP * Math.PI) * 0.65;
        const surfGrad = ctx.createLinearGradient(0, menY - 45, 0, menY + 55);
        surfGrad.addColorStop(0, "rgba(240, 248, 252, 0)");
        surfGrad.addColorStop(0.42, `rgba(210, 242, 248, ${menA})`);
        surfGrad.addColorStop(0.55, `rgba(110, 198, 224, ${menA * 0.85})`);
        surfGrad.addColorStop(1, "rgba(24, 92, 132, 0)");
        ctx.fillStyle = surfGrad;
        ctx.fillRect(0, menY - 45, width, 100);
      }

      // 4. UNDERWATER VOLUMETRIC CAUSTIC GOD-RAYS (once submerged, fades with depth)
      if (uwBlend > 0.05 && uwDepth < 0.72) {
        const rayStrength = uwBlend * clamp(1 - uwDepth * 1.45, 0, 1) * (tod === "night" ? 0.35 : 0.95);
        ctx.save();
        for (let i = 0; i < 8; i++) {
          const rx = width * (0.06 + i * 0.13) + Math.sin(elapsed * 0.42 + i * 1.3) * 32 - smoothMouseX * 20;
          const rw = 36 + (i % 3) * 34;
          const rg = ctx.createLinearGradient(rx, 0, rx + 95, height * 0.88);
          rg.addColorStop(0, `rgba(196, 238, 248, ${0.12 * rayStrength})`);
          rg.addColorStop(0.5, `rgba(131, 215, 234, ${0.05 * rayStrength})`);
          rg.addColorStop(1, "rgba(131, 215, 234, 0)");
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(rx, 0);
          ctx.lineTo(rx + rw, 0);
          ctx.lineTo(rx + rw + 135, height * 0.92);
          ctx.lineTo(rx + 65, height * 0.92);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. UNDERWATER ZONES (Reef -> Open Sea -> Abyss)
      if (uwBlend > 0.05) {
        ctx.save();
        ctx.globalAlpha = uwBlend;

        // Coral Reef Ridges
        const reefBaseY = height * (1.28 - d * 1.75);
        drawTerrainLayer(reefBaseY, 28, 14, 0.0042, 1.1, smoothMouseX * 22, "rgba(22, 52, 78, 0.5)");
        drawTerrainLayer(reefBaseY + 75, 36, 18, 0.0055, 2.8, smoothMouseX * 36, "rgba(14, 36, 58, 0.62)");

        // Fish Schools
        fishSchool.forEach((f) => {
          if (!prefersReducedMotion) {
            f.x += f.speed * dt;
            if (f.x > 1.18) f.x = -0.18;
            if (f.x < -0.18) f.x = 1.18;
          }
          const fy = height * 0.5 + (f.depthAnchor - d) * height * 2.5 + Math.sin(elapsed * 1.5 + f.phase) * 10;
          drawFish(f.x * width, fy, f.size, f.speed, elapsed * 7 + f.phase, f.z);
        });

        // Sea Turtle
        if (d > 0.12 && d < 0.58) {
          const turtleX = (((elapsed * 0.025 + 0.2) % 1.35) - 0.15) * width;
          const turtleY = height * 0.5 + (0.28 - d) * height * 2.4;
          drawSeaTurtle(turtleX, turtleY, width < 640 ? 0.85 : 1.15, elapsed);
        }

        // Open Sea Canyon
        const canyonBaseY = height * (1.88 - d * 1.85);
        drawTerrainLayer(canyonBaseY, 48, 22, 0.003, 4.2, smoothMouseX * 30, "rgba(12, 22, 38, 0.68)");
        drawTerrainLayer(canyonBaseY + 95, 55, 24, 0.0038, 0.6, smoothMouseX * 48, "rgba(7, 14, 26, 0.78)");

        // Manta Ray
        if (d > 0.36 && d < 0.82) {
          const mantaX = (1.18 - ((elapsed * 0.02 + 0.35) % 1.38)) * width;
          const mantaY = height * 0.5 + (0.52 - d) * height * 2.4;
          ctx.save();
          ctx.translate(mantaX, mantaY);
          ctx.scale(-1, 1);
          drawMantaRay(0, 0, width < 640 ? 0.75 : 1.1, elapsed);
          ctx.restore();
        }

        // Bioluminescent Jellyfish
        if (d > 0.34) {
          jellies.forEach((j) => {
            const jy = height * 0.5 + (j.depthAnchor - d) * height * 2.4;
            drawJellyfish(j.x * width - smoothMouseX * 20, jy, j.size, elapsed, j.phase);
          });
        }

        // Active Descending Research Submarine
        if (d > 0.36 && d < 0.86) {
          const subX = width * 0.14 + Math.sin(d * Math.PI * 2) * (width * 0.05) - smoothMouseX * 24;
          const subY = height * 0.38 + (d - 0.55) * height * 0.32;
          drawSubmarine(subX, subY, elapsed, d);
        }

        // Abyssal Ocean Floor
        const trenchBaseY = height * (2.32 - d * 1.56);
        drawTerrainLayer(trenchBaseY, 34, 15, 0.0035, 3.1, smoothMouseX * 40, "rgba(4, 9, 18, 0.95)");

        // Rising Submersion Bubbles & Deep Marine Snow / Bioluminescence
        const plungeBoost = d > 0.04 && d < 0.2 ? 2.6 : 1.0;
        particles.forEach((p) => {
          if (!prefersReducedMotion) {
            p.y -= p.speedY * plungeBoost * dt;
            if (p.y < -0.05) {
              p.y = 1.05;
              p.x = Math.random();
            }
          }
          const px = p.x * width + Math.sin(elapsed * 0.9 + p.swayPhase) * p.swayAmp;
          const py = p.y * height;

          if (d < 0.52) {
            ctx.strokeStyle = `rgba(210, 240, 248, ${p.alpha * 0.8})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(px, py, p.r, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            const glowAlpha = p.alpha * (0.6 + 0.4 * Math.sin(elapsed * 2 + p.swayPhase));
            ctx.fillStyle = `rgba(131, 215, 234, ${glowAlpha})`;
            ctx.beginPath();
            ctx.arc(px, py, p.r * 0.9, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        ctx.restore();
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
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-screen h-screen z-0 pointer-events-none block"
    />
  );
}
