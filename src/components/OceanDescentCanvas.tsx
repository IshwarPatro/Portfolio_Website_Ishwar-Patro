"use client";

import React, { useEffect, useRef } from "react";

interface OceanDescentCanvasProps {
  depthRef: React.MutableRefObject<number>;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRGB(c1: RGB, c2: RGB, t: number): string {
  return `rgb(${Math.round(lerp(c1.r, c2.r, t))}, ${Math.round(lerp(c1.g, c2.g, t))}, ${Math.round(lerp(c1.b, c2.b, t))})`;
}

const TOP_STOPS: { at: number; col: RGB }[] = [
  { at: 0.0, col: { r: 88, g: 162, b: 204 } },  // Sunlit Coastal Sky
  { at: 0.22, col: { r: 34, g: 98, b: 138 } },  // Rich Shallow Reef Blue
  { at: 0.52, col: { r: 24, g: 56, b: 88 } },   // Mid-Ocean Blue
  { at: 0.82, col: { r: 14, g: 26, b: 44 } },   // Abyss Navy
  { at: 1.0, col: { r: 6, g: 13, b: 24 } },     // Deep Trench
];

const BOT_STOPS: { at: number; col: RGB }[] = [
  { at: 0.0, col: { r: 46, g: 114, b: 154 } },  // Turquoise Shoreline Water
  { at: 0.22, col: { r: 22, g: 58, b: 88 } },   // Reef Shallows
  { at: 0.52, col: { r: 16, g: 28, b: 46 } },   // Deep Pelagic
  { at: 0.82, col: { r: 8, g: 15, b: 26 } },    // Midnight Zone
  { at: 1.0, col: { r: 3, g: 7, b: 14 } },      // Ocean Floor
];

function sampleStops(stops: { at: number; col: RGB }[], d: number): string {
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (d >= a.at && d <= b.at) {
      return lerpRGB(a.col, b.col, (d - a.at) / (b.at - a.at || 1));
    }
  }
  const last = stops[stops.length - 1].col;
  return `rgb(${last.r}, ${last.g}, ${last.b})`;
}

export default function OceanDescentCanvas({ depthRef }: OceanDescentCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

    // Schools of tropical fish (Reef & Mid-Ocean)
    const fishSchool = Array.from({ length: width < 768 ? 14 : 24 }, (_, i) => ({
      x: Math.random() * 1.3 - 0.15,
      depthAnchor: 0.18 + (i % 6) * 0.08 + Math.random() * 0.04,
      speed: (0.018 + Math.random() * 0.022) * (i % 3 === 0 ? -1 : 1),
      size: 6 + Math.random() * 7,
      phase: Math.random() * Math.PI * 2,
      color: i % 3 === 0 ? "rgba(240, 239, 224, 0.55)" : i % 3 === 1 ? "rgba(131, 215, 234, 0.5)" : "rgba(207, 234, 224, 0.45)",
    }));

    // Translucent drifting jellyfish (Open Sea & Twilight)
    const jellies = Array.from({ length: 5 }, (_, i) => ({
      x: 0.12 + i * 0.2,
      depthAnchor: 0.48 + (i % 3) * 0.14,
      size: 14 + (i % 3) * 6,
      phase: i * 1.4,
    }));

    // Rising bubbles & deep bioluminescent spores
    const particles = Array.from({ length: width < 768 ? 40 : 80 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.0 + Math.random() * 2.4,
      speedY: 0.012 + Math.random() * 0.024,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 6 + Math.random() * 14,
      alpha: 0.14 + Math.random() * 0.34,
    }));

    let smoothDepth = depthRef.current;
    let mouseX = 0;
    let smoothMouseX = 0;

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
      fillStyle: string
    ) => {
      if (baseY > height + 180 || baseY < -height * 0.6) return;
      ctx.beginPath();
      ctx.moveTo(0, height + 50);
      const steps = 42;
      for (let i = 0; i <= steps; i++) {
        const x = (i / steps) * width;
        const nx = (x + parallaxX) * freq;
        const y =
          baseY +
          Math.sin(nx + phase) * amp1 +
          Math.cos(nx * 2.1 - phase * 0.65) * amp2;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height + 50);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
    };

    // Draw Ocean Research Ship bobbing on the sunlit horizon
    const drawSurfaceShip = (sx: number, sy: number, t: number) => {
      if (sy < -120 || sy > height + 120) return;
      ctx.save();
      ctx.translate(sx, sy + Math.sin(t * 1.4) * 3.5);
      ctx.rotate(Math.sin(t * 1.1) * 0.035);

      // Hull
      ctx.fillStyle = "rgba(19, 27, 43, 0.78)";
      ctx.beginPath();
      ctx.moveTo(-58, 0);
      ctx.lineTo(66, 0);
      ctx.lineTo(52, 16);
      ctx.lineTo(-48, 16);
      ctx.closePath();
      ctx.fill();

      // Warm sand deck stripe
      ctx.fillStyle = "rgba(240, 239, 224, 0.72)";
      ctx.fillRect(-46, 3, 98, 3);

      // Bridge & cabin superstructure
      ctx.fillStyle = "rgba(240, 239, 224, 0.82)";
      ctx.fillRect(-18, -16, 44, 16);
      ctx.fillStyle = "rgba(47, 74, 99, 0.9)";
      ctx.fillRect(-12, -12, 32, 6);

      // Mast & radar
      ctx.strokeStyle = "rgba(240, 239, 224, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(4, -16);
      ctx.lineTo(4, -36);
      ctx.moveTo(-6, -28);
      ctx.lineTo(14, -28);
      ctx.stroke();

      // Soft wake reflection
      ctx.strokeStyle = "rgba(240, 239, 224, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-76, 17);
      ctx.lineTo(80, 17);
      ctx.stroke();

      ctx.restore();
    };

    // Draw Sleek Swimming Fish
    const drawFish = (x: number, y: number, size: number, dir: number, phase: number, color: string) => {
      if (y < -40 || y > height + 40) return;
      ctx.save();
      ctx.translate(x, y);
      if (dir < 0) ctx.scale(-1, 1);

      const wag = Math.sin(phase) * (size * 0.28);
      ctx.fillStyle = color;

      // Streamlined body
      ctx.beginPath();
      ctx.ellipse(0, 0, size, size * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      // Forked tail fin
      ctx.beginPath();
      ctx.moveTo(-size * 0.85, 0);
      ctx.lineTo(-size * 1.55, -size * 0.45 + wag);
      ctx.lineTo(-size * 1.32, wag * 0.5);
      ctx.lineTo(-size * 1.55, size * 0.45 + wag);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    };

    // Draw Graceful Gliding Sea Turtle (Coral Reef Zone)
    const drawSeaTurtle = (x: number, y: number, scale: number, t: number) => {
      if (y < -80 || y > height + 80) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.rotate(-0.12 + Math.sin(t * 0.8) * 0.06);

      const flap = Math.sin(t * 2.2) * 0.35;
      ctx.fillStyle = "rgba(207, 234, 224, 0.38)";

      // Front flippers
      ctx.save();
      ctx.rotate(flap);
      ctx.beginPath();
      ctx.ellipse(4, -18, 7, 18, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.rotate(-flap * 0.8);
      ctx.beginPath();
      ctx.ellipse(4, 18, 7, 18, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Shell & Head
      ctx.fillStyle = "rgba(131, 215, 234, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(25, 0, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    // Draw Gliding Manta Ray (Mid-Ocean Zone)
    const drawMantaRay = (x: number, y: number, scale: number, t: number) => {
      if (y < -120 || y > height + 120) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      const wing = Math.sin(t * 1.6) * 14;

      ctx.fillStyle = "rgba(131, 215, 234, 0.22)";
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.quadraticCurveTo(6, -34 + wing, -24, -44 + wing * 1.2);
      ctx.quadraticCurveTo(-10, -10, -28, 0);
      ctx.quadraticCurveTo(-10, 10, -24, 44 - wing * 1.2);
      ctx.quadraticCurveTo(6, 34 - wing, 32, 0);
      ctx.closePath();
      ctx.fill();

      // Long whip tail
      ctx.strokeStyle = "rgba(131, 215, 234, 0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.quadraticCurveTo(-55, Math.sin(t * 2) * 8, -82, 0);
      ctx.stroke();

      ctx.restore();
    };

    // Draw Pulsing Bioluminescent Jellyfish
    const drawJellyfish = (x: number, y: number, r: number, t: number, phase: number) => {
      if (y < -80 || y > height + 80) return;
      ctx.save();
      ctx.translate(x, y + Math.sin(t * 1.2 + phase) * 8);
      const pulse = 1 + Math.sin(t * 2.4 + phase) * 0.12;

      // Translucent glowing bell
      const grad = ctx.createRadialGradient(0, -r * 0.2, 2, 0, 0, r * 1.3);
      grad.addColorStop(0, "rgba(207, 234, 224, 0.5)");
      grad.addColorStop(0.6, "rgba(131, 215, 234, 0.24)");
      grad.addColorStop(1, "rgba(131, 215, 234, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * pulse, Math.PI, 0);
      ctx.quadraticCurveTo(0, r * 0.25, -r * pulse, 0);
      ctx.fill();

      // Trailing tentacles
      ctx.strokeStyle = "rgba(131, 215, 234, 0.28)";
      ctx.lineWidth = 1.2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * (r * 0.28), 2);
        ctx.quadraticCurveTo(
          i * (r * 0.32) + Math.sin(t * 2 + phase + i) * 6,
          r * 1.2,
          i * (r * 0.22) + Math.cos(t * 1.8 + phase + i) * 8,
          r * 2.3
        );
        ctx.stroke();
      }
      ctx.restore();
    };

    // Draw Research Submarine descending with soft volumetric headlight cone!
    const drawSubmarine = (x: number, y: number, t: number, depth: number) => {
      if (y < -120 || y > height + 120) return;
      ctx.save();
      ctx.translate(x, y + Math.sin(t * 1.1) * 5);
      ctx.rotate(0.06 + Math.sin(t * 0.7) * 0.03);

      // Volumetric headlight beam cutting through deep water
      const beamAlpha = Math.min(0.28, 0.08 + depth * 0.24);
      const beamGrad = ctx.createLinearGradient(36, 0, 260, 0);
      beamGrad.addColorStop(0, `rgba(240, 239, 224, ${beamAlpha})`);
      beamGrad.addColorStop(0.5, `rgba(131, 215, 234, ${beamAlpha * 0.45})`);
      beamGrad.addColorStop(1, "rgba(131, 215, 234, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(38, -5);
      ctx.lineTo(260, -56);
      ctx.lineTo(260, 56);
      ctx.lineTo(38, 5);
      ctx.closePath();
      ctx.fill();

      // Conning tower
      ctx.fillStyle = "rgba(240, 239, 224, 0.62)";
      ctx.beginPath();
      ctx.roundRect(-10, -24, 22, 14, 4);
      ctx.fill();

      // Main submarine hull
      ctx.fillStyle = "rgba(240, 239, 224, 0.72)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Deep ocean trim stripe & viewport windows
      ctx.fillStyle = "rgba(19, 27, 43, 0.75)";
      ctx.fillRect(-30, -2, 60, 4);
      [-14, 2, 18].forEach((wx) => {
        ctx.fillStyle = "rgba(131, 215, 234, 0.9)";
        ctx.beginPath();
        ctx.arc(wx, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Tail propeller fin
      ctx.fillStyle = "rgba(207, 234, 224, 0.55)";
      ctx.fillRect(-48, -9, 6, 18);

      ctx.restore();
    };

    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!prefersReducedMotion) elapsed += dt;

      smoothDepth += (depthRef.current - smoothDepth) * 0.075;
      smoothMouseX += (mouseX - smoothMouseX) * 0.04;
      const d = Math.max(0, Math.min(1, smoothDepth));

      // 1. Depth-Adaptive Ocean Column
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, sampleStops(TOP_STOPS, d));
      bgGrad.addColorStop(1, sampleStops(BOT_STOPS, d));
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Sunlit Sky & Underwater God-Rays
      const sunStrength = Math.max(0, 1 - d * 1.65);
      if (sunStrength > 0.01) {
        const sunX = width * 0.74 - smoothMouseX * 30;
        const sunY = height * 0.14 - d * height * 1.4;
        const sunGrad = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, width * 0.65);
        sunGrad.addColorStop(0, `rgba(240, 239, 224, ${0.55 * sunStrength})`);
        sunGrad.addColorStop(0.32, `rgba(131, 215, 234, ${0.24 * sunStrength})`);
        sunGrad.addColorStop(1, "rgba(70, 136, 189, 0)");
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, width, height);

        // Volumetric Sunbeams
        ctx.save();
        for (let i = 0; i < 6; i++) {
          const rayX = width * (0.12 + i * 0.16) + Math.sin(elapsed * 0.35 + i) * 24 - smoothMouseX * 18;
          const rayW = 50 + (i % 3) * 35;
          const rayGrad = ctx.createLinearGradient(rayX, 0, rayX + 80, height * 0.85);
          rayGrad.addColorStop(0, `rgba(240, 239, 224, ${0.13 * sunStrength})`);
          rayGrad.addColorStop(1, "rgba(131, 215, 234, 0)");
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(rayX, 0);
          ctx.lineTo(rayX + rayW, 0);
          ctx.lineTo(rayX + rayW + 120, height * 0.9);
          ctx.lineTo(rayX + 60, height * 0.9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. ZONE 1 (0% -> 16%): BEACH SHORELINE, GOLDEN SAND & RESEARCH SHIP ON SURFACE
      const surfaceY = height * 0.72 - d * height * 2.4;
      const shoreFade = Math.max(0, 1 - d * 6.5);
      if (shoreFade > 0.01 && surfaceY > -220) {
        ctx.save();
        ctx.globalAlpha = shoreFade;
        // Bobbing Research Ship on the sunlit horizon
        drawSurfaceShip(width * 0.85 - smoothMouseX * 22, surfaceY - 14, elapsed);

        // Lapping turquoise water & seafoam shoreline
        drawTerrainLayer(surfaceY, 10, 4, 0.0048, elapsed * 0.8, smoothMouseX * 16, "rgba(131, 215, 234, 0.36)");
        drawTerrainLayer(surfaceY + 40, 14, 5, 0.0034, elapsed * 0.5 + 0.5, smoothMouseX * 22, "rgba(240, 239, 224, 0.34)");

        // Warm Coastal Beach Sand Dune Foreground (#E6D8B4 / #D9C89E)
        drawTerrainLayer(surfaceY + 56, 20, 8, 0.0025, 0.8, smoothMouseX * 28, "rgba(228, 214, 178, 0.48)");
        drawTerrainLayer(surfaceY + 102, 16, 6, 0.0032, 2.2, smoothMouseX * 36, "rgba(216, 198, 158, 0.42)");
        ctx.restore();
      }

      // 4. ZONE 2 (18% -> 58%): CORAL REEF TERRAIN, TROPICAL FISH SCHOOLS & SEA TURTLE
      const reefBaseY = height * (1.28 - d * 1.75);
      drawTerrainLayer(reefBaseY, 28, 14, 0.0042, 1.1, smoothMouseX * 22, "rgba(47, 74, 99, 0.45)");
      drawTerrainLayer(reefBaseY + 75, 36, 18, 0.0055, 2.8, smoothMouseX * 36, "rgba(27, 52, 76, 0.55)");

      // Swimming schools of fish
      fishSchool.forEach((f) => {
        if (!prefersReducedMotion) {
          f.x += f.speed * dt;
          if (f.x > 1.18) f.x = -0.18;
          if (f.x < -0.18) f.x = 1.18;
        }
        const fy = height * 0.5 + (f.depthAnchor - d) * height * 2.5 + Math.sin(elapsed * 1.5 + f.phase) * 10;
        drawFish(f.x * width, fy, f.size, f.speed, elapsed * 7 + f.phase, f.color);
      });

      // Gliding Sea Turtle in the Coral Reef zone
      const turtleX = ((elapsed * 0.025 + 0.2) % 1.35 - 0.15) * width;
      const turtleY = height * 0.5 + (0.28 - d) * height * 2.4;
      drawSeaTurtle(turtleX, turtleY, width < 640 ? 0.85 : 1.15, elapsed);

      // 5. ZONE 3 (45% -> 86%): OPEN SEA CANYON, MANTA RAY, JELLYFISH & DESCENDING SUBMARINE
      const canyonBaseY = height * (1.88 - d * 1.85);
      drawTerrainLayer(canyonBaseY, 48, 22, 0.003, 4.2, smoothMouseX * 30, "rgba(19, 27, 43, 0.64)");
      drawTerrainLayer(canyonBaseY + 95, 55, 24, 0.0038, 0.6, smoothMouseX * 48, "rgba(12, 20, 34, 0.74)");

      // Gliding Manta Ray
      const mantaX = (1.18 - ((elapsed * 0.02 + 0.35) % 1.38)) * width;
      const mantaY = height * 0.5 + (0.52 - d) * height * 2.4;
      ctx.save();
      ctx.translate(mantaX, mantaY);
      ctx.scale(-1, 1);
      drawMantaRay(0, 0, width < 640 ? 0.75 : 1.1, elapsed);
      ctx.restore();

      // Drifting Jellyfish
      jellies.forEach((j) => {
        const jy = height * 0.5 + (j.depthAnchor - d) * height * 2.4;
        drawJellyfish(j.x * width - smoothMouseX * 20, jy, j.size, elapsed, j.phase);
      });

      // Active Descending Research Submarine (visible mid-descent 0.36 -> 0.86)
      if (d > 0.36 && d < 0.88) {
        const subX = width * 0.14 + Math.sin(d * Math.PI * 2) * (width * 0.05) - smoothMouseX * 24;
        const subY = height * 0.38 + (d - 0.55) * height * 0.32;
        drawSubmarine(subX, subY, elapsed, d);
      }

      // 6. ZONE 4 (76% -> 100%): ABYSSAL OCEAN FLOOR / DEEP TRENCH
      const trenchBaseY = height * (2.32 - d * 1.58);
      drawTerrainLayer(trenchBaseY, 34, 15, 0.0035, 3.1, smoothMouseX * 40, "rgba(5, 11, 20, 0.92)");

      // 7. Rising Bubbles & Deep Bioluminescent Motes
      particles.forEach((p) => {
        if (!prefersReducedMotion) {
          p.y -= p.speedY * dt;
          if (p.y < -0.05) {
            p.y = 1.05;
            p.x = Math.random();
          }
        }
        const px = p.x * width + Math.sin(elapsed * 0.9 + p.swayPhase) * p.swayAmp;
        const py = p.y * height;

        if (d < 0.55) {
          ctx.strokeStyle = `rgba(207, 234, 224, ${p.alpha * 0.75})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const glowAlpha = p.alpha * (0.65 + 0.35 * Math.sin(elapsed * 2 + p.swayPhase));
          ctx.fillStyle = `rgba(131, 215, 234, ${glowAlpha})`;
          ctx.beginPath();
          ctx.arc(px, py, p.r * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      });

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
