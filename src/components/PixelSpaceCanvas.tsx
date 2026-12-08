"use client";

import React, { useEffect, useRef } from "react";
import { CELESTIAL_BODIES, CelestialBody, CelestialId } from "@/config/celestial.config";

export interface TelemetrySnapshot {
  phase: "BLACK_HOLE" | "WORMHOLE" | "SOLAR_SYSTEM";
  scrollProgress: number;
  focusedBody: CelestialBody | null;
  nearbyBody: CelestialBody | null;
  hoveredBody: CelestialBody | null;
  shipSpeed: number;
}

interface PixelSpaceCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
  activePlanet: CelestialId | null;
  exploredIds: Set<CelestialId>;
  onSelectPlanet: (id: CelestialId) => void;
  onCollectShard: (totalCollected: number) => void;
  onTelemetryUpdate: (snapshot: TelemetrySnapshot) => void;
  mobileThrustRef: React.MutableRefObject<{ x: number; y: number; boost: boolean }>;
  warpTargetRef: React.MutableRefObject<CelestialId | null>;
}

interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  color: string;
  twinkleOffset: number;
}

interface Shard {
  id: number;
  scrollYNorm: number; // 0.20 -> 0.94 along vertical corridor
  laneX: number; // -0.32 -> +0.32
  collected: boolean;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const PIXEL = 3;

function snap(v: number): number {
  return Math.round(v / PIXEL) * PIXEL;
}

function drawPixelRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(snap(x), snap(y), Math.max(PIXEL, snap(w)), Math.max(PIXEL, snap(h)));
}

function drawPixelCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.fillStyle = color;
  const r2 = r * r;
  for (let dy = -r; dy <= r; dy += PIXEL) {
    const span = Math.sqrt(Math.max(0, r2 - dy * dy));
    const sx = snap(cx - span);
    const width = Math.max(PIXEL, snap(span * 2));
    ctx.fillRect(sx, snap(cy + dy), width, PIXEL);
  }
}

export default function PixelSpaceCanvas({
  scrollProgressRef,
  activePlanet,
  exploredIds,
  onSelectPlanet,
  onCollectShard,
  onTelemetryUpdate,
  mobileThrustRef,
  warpTargetRef,
}: PixelSpaceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePlanetRef = useRef<CelestialId | null>(activePlanet);
  const exploredRef = useRef<Set<CelestialId>>(exploredIds);

  useEffect(() => {
    activePlanetRef.current = activePlanet;
  }, [activePlanet]);

  useEffect(() => {
    exploredRef.current = exploredIds;
  }, [exploredIds]);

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
      ctx.imageSmoothingEnabled = false;
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const starPalette = ["#ffffff", "#e2e8f0", "#7dd3fc", "#fde68a", "#fda4af", "#c4b5fd"];
    const stars: Star[] = Array.from({ length: width < 768 ? 110 : 210 }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.25 + Math.random() * 0.75,
      size: Math.random() > 0.8 ? PIXEL * 2 : PIXEL,
      color: starPalette[Math.floor(Math.random() * starPalette.length)],
      twinkleOffset: Math.random() * Math.PI * 2,
    }));

    // 8 Collectible Star-Shards distributed vertically down the cosmic corridor
    const shards: Shard[] = Array.from({ length: 8 }, (_, idx) => ({
      id: idx,
      scrollYNorm: 0.20 + idx * 0.10,
      laneX: idx % 2 === 0 ? -0.06 : 0.06,
      collected: false,
      color: idx % 2 === 0 ? "#00f0ff" : "#ffb000",
    }));
    let collectedCount = 0;

    // Spaceship in screen-space coordinates so it always flies smoothly with the viewport!
    const ship = {
      x: width * 0.5,
      y: height * 0.62,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      thrusting: false,
      boosting: false,
    };

    const particles: Particle[] = [];
    const keys = new Set<string>();
    const pointer = { x: -9999, y: -9999 };
    let hoveredBody: CelestialBody | null = null;
    let nearbyBody: CelestialBody | null = null;
    let focusedBody: CelestialBody | null = null;
    let autoPilotTarget: CelestialId | null = null;

    const screenPositions = new Map<CelestialId, { x: number; y: number; r: number; body: CelestialBody }>();

    const onKeyDown = (e: KeyboardEvent) => {
      if (activePlanetRef.current) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " ", "shift"].includes(k)) {
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k) && scrollProgressRef.current >= 0.14) {
          e.preventDefault();
        }
        keys.add(k);
        autoPilotTarget = null;
      }
      if ((k === "e" || k === "enter") && (nearbyBody || focusedBody) && scrollProgressRef.current >= 0.14) {
        onSelectPlanet((nearbyBody || focusedBody)!.id);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    const onPointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };

    const onClick = (e: MouseEvent) => {
      if (activePlanetRef.current) return;
      if (scrollProgressRef.current < 0.13) return;

      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      let clicked: CelestialBody | null = null;
      screenPositions.forEach((pos) => {
        const dx = cx - pos.x;
        const dy = cy - pos.y;
        const hitR = Math.max(pos.r + 28, 52);
        if (dx * dx + dy * dy <= hitR * hitR) {
          clicked = pos.body;
        }
      });

      if (clicked) {
        const target = clicked as CelestialBody;
        const pos = screenPositions.get(target.id);
        if (pos) {
          const dist = Math.hypot(ship.x - pos.x, ship.y - pos.y);
          if (dist < 140 || prefersReducedMotion) {
            autoPilotTarget = null;
            onSelectPlanet(target.id);
          } else {
            autoPilotTarget = target.id;
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("mousemove", onPointerMove, { passive: true });
    canvas.addEventListener("click", onClick);

    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastTelemetryPush = 0;

    // Phase 1: Retro Pixel Black Hole (0.0 -> 0.15)
    const drawBlackHole = (prog: number, t: number) => {
      const cx = width / 2;
      const cy = height / 2;
      const zoomT = Math.min(1, prog / 0.14);
      const scale = 1 + Math.pow(zoomT, 2.2) * 10;
      const baseR = Math.min(width, height) * 0.135 * scale;

      stars.forEach((s) => {
        const sx = s.x * width;
        const sy = s.y * height;
        const dx = cx - sx;
        const dy = cy - sy;
        const dist = Math.hypot(dx, dy) || 1;
        const pull = Math.min(1, zoomT * 1.4);
        const curX = sx + (dx / dist) * pull * (190 * s.z);
        const curY = sy + (dy / dist) * pull * (190 * s.z);
        const streakLen = (3 + zoomT * 40) * s.z;

        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size * 0.65;
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.twinkleOffset);
        ctx.beginPath();
        ctx.moveTo(snap(curX), snap(curY));
        ctx.lineTo(snap(curX - (dx / dist) * streakLen), snap(curY - (dy / dist) * streakLen));
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      const glowRings = [
        { r: baseR * 2.1, color: "rgba(139, 92, 246, 0.15)" },
        { r: baseR * 1.6, color: "rgba(255, 107, 0, 0.22)" },
        { r: baseR * 1.25, color: "rgba(255, 176, 0, 0.42)" },
      ];
      glowRings.forEach((ring) => {
        if (ring.r < Math.max(width, height) * 1.3) {
          drawPixelCircle(ctx, cx, cy, Math.min(ring.r, Math.max(width, height) * 0.9), ring.color);
        }
      });

      const diskParticles = 96;
      for (let i = 0; i < diskParticles; i++) {
        const angle = (i / diskParticles) * Math.PI * 2 + t * (prefersReducedMotion ? 0 : 0.9);
        if (Math.sin(angle) < 0) {
          const band = (i % 4) * 0.22;
          const px = cx + Math.cos(angle) * baseR * (1.55 + band);
          const py = cy + Math.sin(angle) * baseR * (0.36 + band * 0.08);
          const color = i % 3 === 0 ? "#ffb000" : i % 3 === 1 ? "#ff5038" : "#fde047";
          drawPixelRect(ctx, px, py, PIXEL * 2, PIXEL * 1.5, color);
        }
      }

      drawPixelCircle(ctx, cx, cy, Math.min(baseR, Math.max(width, height)), "#020308");

      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2 - t * (prefersReducedMotion ? 0 : 0.5);
        const px = cx + Math.cos(a) * (baseR + PIXEL);
        const py = cy + Math.sin(a) * (baseR + PIXEL);
        drawPixelRect(ctx, px, py, PIXEL * 1.5, PIXEL * 1.5, i % 2 === 0 ? "#fff7ed" : "#ffb000");
      }

      for (let i = 0; i < diskParticles; i++) {
        const angle = (i / diskParticles) * Math.PI * 2 + t * (prefersReducedMotion ? 0 : 0.9);
        if (Math.sin(angle) >= 0) {
          const band = (i % 4) * 0.24;
          const px = cx + Math.cos(angle) * baseR * (1.6 + band);
          const py = cy + Math.sin(angle) * baseR * (0.38 + band * 0.09);
          const color = i % 3 === 0 ? "#fffbeb" : i % 3 === 1 ? "#ffb000" : "#ff3b5c";
          drawPixelRect(ctx, px, py, PIXEL * 2.5, PIXEL * 2, color);
        }
      }
    };

    const drawDysonSphere = (cx: number, cy: number, r: number, t: number) => {
      drawPixelCircle(ctx, cx, cy, r * 1.55, "rgba(255, 176, 0, 0.14)");
      drawPixelCircle(ctx, cx, cy, r * 1.25, "rgba(255, 107, 0, 0.28)");
      drawPixelCircle(ctx, cx, cy, r * 0.88, "#ff6b00");
      drawPixelCircle(ctx, cx, cy, r * 0.72, "#ffb000");
      drawPixelCircle(ctx, cx, cy, r * 0.45, "#fef08a");

      const rot = prefersReducedMotion ? 0.4 : t * 0.65;
      for (let i = 0; i < 6; i++) {
        const a = rot + (i * Math.PI) / 3;
        const x1 = cx + Math.cos(a) * r * 0.92;
        const y1 = cy + Math.sin(a) * r * 0.35;
        drawPixelRect(ctx, x1 - PIXEL * 1.5, y1 - PIXEL * 1.5, PIXEL * 3, PIXEL * 3, "#0f172a");
        drawPixelRect(ctx, x1 - PIXEL * 0.5, y1 - PIXEL * 0.5, PIXEL, PIXEL, "#00f0ff");
      }

      const ringAngles = [0.28, -0.45, 1.15];
      ringAngles.forEach((tilt, rIdx) => {
        const ringR = r * (1.18 + rIdx * 0.15);
        for (let i = 0; i < 30; i++) {
          const theta = (i / 30) * Math.PI * 2 + rot * (rIdx % 2 === 0 ? 1 : -1.2);
          const lx = Math.cos(theta) * ringR;
          const ly = Math.sin(theta) * ringR * 0.36;
          const rx = lx * Math.cos(tilt) - ly * Math.sin(tilt);
          const ry = lx * Math.sin(tilt) + ly * Math.cos(tilt);
          const isNode = i % 6 === 0;
          drawPixelRect(
            ctx,
            cx + rx - PIXEL / 2,
            cy + ry - PIXEL / 2,
            isNode ? PIXEL * 2 : PIXEL,
            isNode ? PIXEL * 2 : PIXEL,
            isNode ? "#00f0ff" : rIdx === 0 ? "#cbd5e1" : "#f59e0b"
          );
        }
      });
    };

    const drawNemesis = (cx: number, cy: number, r: number, t: number) => {
      drawPixelCircle(ctx, cx, cy, r * 1.65, "rgba(255, 30, 86, 0.18)");
      drawPixelCircle(ctx, cx, cy, r * 1.25, "rgba(159, 18, 57, 0.35)");
      drawPixelCircle(ctx, cx, cy, r, "#4c0519");
      drawPixelCircle(ctx, cx - r * 0.18, cy - r * 0.18, r * 0.65, "#be123c");
      drawPixelCircle(ctx, cx - r * 0.25, cy - r * 0.25, r * 0.3, "#ff1e56");

      // Retrograde spinning crimson/gold debris ring
      const rot = prefersReducedMotion ? 0 : -t * 1.9;
      for (let i = 0; i < 24; i++) {
        const a = rot + (i / 24) * Math.PI * 2;
        const px = cx + Math.cos(a) * r * 1.75;
        const py = cy + Math.sin(a) * r * 0.52;
        drawPixelRect(ctx, px, py, PIXEL * 1.5, PIXEL, i % 2 === 0 ? "#f59e0b" : "#ff1e56");
      }
    };

    const drawStation = (cx: number, cy: number, r: number, t: number) => {
      drawPixelCircle(ctx, cx, cy, r * 1.45, "rgba(57, 255, 20, 0.14)");
      drawPixelRect(ctx, cx - r * 0.6, cy - r * 0.6, r * 1.2, r * 1.2, "#1e293b");
      drawPixelRect(ctx, cx - r * 0.4, cy - r * 0.4, r * 0.8, r * 0.8, "#0f172a");
      drawPixelRect(ctx, cx - r * 1.5, cy - PIXEL * 1.5, r * 3, PIXEL * 3, "#065f46");
      drawPixelRect(ctx, cx - PIXEL * 1.5, cy - r * 1.3, PIXEL * 3, r * 2.6, "#065f46");
      const blink = Math.sin(t * 5) > 0;
      drawPixelRect(ctx, cx - PIXEL, cy - PIXEL, PIXEL * 2, PIXEL * 2, blink ? "#39ff14" : "#15803d");
    };

    const drawPlanet = (body: CelestialBody, cx: number, cy: number, r: number) => {
      drawPixelCircle(ctx, cx, cy, r * 1.35, `${body.primaryColor}24`);
      drawPixelCircle(ctx, cx, cy, r, body.secondaryColor);
      drawPixelCircle(ctx, cx - r * 0.2, cy - r * 0.2, r * 0.72, body.primaryColor);
      drawPixelRect(ctx, cx - r * 0.45, cy - r * 0.45, PIXEL * 2.2, PIXEL * 2.2, body.accentColor);
      if (body.hasRing) {
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * Math.PI * 2;
          const px = cx + Math.cos(a) * r * 1.72;
          const py = cy + Math.sin(a) * r * 0.4;
          drawPixelRect(ctx, px, py, PIXEL * 1.5, PIXEL, body.accentColor);
        }
      }
    };

    const drawSpaceship = (sx: number, sy: number, angle: number, thrusting: boolean, boosting: boolean) => {
      ctx.save();
      ctx.translate(snap(sx), snap(sy));
      ctx.rotate(angle + Math.PI / 2);

      if (thrusting || boosting) {
        const flameLen = boosting ? PIXEL * 6 : PIXEL * 3.5;
        const flicker = Math.random() > 0.5 ? PIXEL : 0;
        drawPixelRect(ctx, -PIXEL * 2.2, PIXEL * 2.5, PIXEL * 1.2, flameLen + flicker, boosting ? "#00f0ff" : "#ffb000");
        drawPixelRect(ctx, PIXEL * 1.0, PIXEL * 2.5, PIXEL * 1.2, flameLen + flicker, boosting ? "#00f0ff" : "#ffb000");
        drawPixelRect(ctx, -PIXEL * 0.6, PIXEL * 3, PIXEL * 1.2, flameLen * 0.8, "#ffffff");
      }

      drawPixelRect(ctx, -PIXEL * 4.5, PIXEL * 0.5, PIXEL * 9, PIXEL * 2, "#ff5038");
      drawPixelRect(ctx, -PIXEL * 3.5, -PIXEL * 0.5, PIXEL * 7, PIXEL * 2, "#e2e8f0");
      drawPixelRect(ctx, -PIXEL * 1.5, -PIXEL * 3.5, PIXEL * 3, PIXEL * 6, "#f8fafc");
      drawPixelRect(ctx, -PIXEL * 0.5, -PIXEL * 4.8, PIXEL, PIXEL * 1.5, "#ffb000");
      drawPixelRect(ctx, -PIXEL * 0.8, -PIXEL * 1.8, PIXEL * 1.6, PIXEL * 2.2, "#00f0ff");
      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      const prog = scrollProgressRef.current;

      ctx.fillStyle = "#04050a";
      ctx.fillRect(0, 0, width, height);

      if (prog < 0.15) {
        // PHASE 1: BLACK HOLE EVENT HORIZON
        drawBlackHole(prog, elapsed);

        if (prog > 0.11) {
          const flashAlpha = Math.min(0.92, ((prog - 0.11) / 0.04) * 0.92);
          ctx.fillStyle = `rgba(224, 242, 254, ${flashAlpha})`;
          ctx.fillRect(0, 0, width, height);
        }

        if (now - lastTelemetryPush > 110) {
          lastTelemetryPush = now;
          onTelemetryUpdate({
            phase: prog > 0.11 ? "WORMHOLE" : "BLACK_HOLE",
            scrollProgress: prog,
            focusedBody: null,
            nearbyBody: null,
            hoveredBody: null,
            shipSpeed: 0,
          });
        }
      } else {
        // PHASE 2: VERTICAL CELESTIAL SCROLL CORRIDOR (SPACIOUS & RECRUITER-CLEAR!)
        const isMobile = width < 768;
        // Total vertical world span in pixels so each planet gets its own generous stage!
        const worldSpanY = height * 4.8;
        const cameraY = prog * worldSpanY;

        // Deep 3-layer vertical parallax starfield
        stars.forEach((s) => {
          const sx = s.x * width;
          let sy = (s.y * height * 2 - cameraY * s.z * 0.45) % height;
          if (sy < 0) sy += height;
          const twinkle = 0.45 + 0.55 * Math.sin(elapsed * 2 + s.twinkleOffset);
          ctx.globalAlpha = twinkle;
          drawPixelRect(ctx, sx, sy, s.size, s.size, s.color);
        });
        ctx.globalAlpha = 1;

        // Compute screen positions of all 6 vertically arranged planets
        screenPositions.clear();
        const visibleNodes: { body: CelestialBody; x: number; y: number; r: number }[] = [];

        CELESTIAL_BODIES.forEach((body) => {
          const baseWorldY = body.scrollAnchor * worldSpanY;
          const screenY = height * 0.46 + (baseWorldY - cameraY);

          // Local subtle orbital loop (Nemesis orbits in REVERSE direction!)
          const angle = body.initialAngle + elapsed * body.orbitSpeed * body.orbitDirection;
          const swayX = body.orbitRadius > 0 ? Math.cos(angle) * (isMobile ? body.orbitRadius * 0.45 : body.orbitRadius) : 0;
          const swayY = body.orbitRadius > 0 ? Math.sin(angle) * (body.orbitRadius * 0.32) : 0;

          // On desktop, place planets alternating left/right so the recruiter briefing card sits cleanly opposite!
          // On mobile, center planets slightly higher so the bottom card sits cleanly below!
          const laneOffsetX = isMobile ? 0 : body.horizontalLane * Math.min(width, 1280);
          const screenX = width * 0.5 + laneOffsetX + swayX;
          const finalY = (isMobile ? screenY - height * 0.1 : screenY) + swayY;
          const r = isMobile ? body.radius * 0.78 : body.radius;

          screenPositions.set(body.id, { x: screenX, y: finalY, r, body });
          visibleNodes.push({ body, x: screenX, y: finalY, r });
        });

        // Draw crisp vertical dotted flight-path spine connecting the planets
        ctx.save();
        ctx.strokeStyle = "rgba(0, 240, 255, 0.2)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 10]);
        ctx.beginPath();
        visibleNodes.forEach((n, idx) => {
          if (idx === 0) ctx.moveTo(n.x, n.y);
          else ctx.lineTo(n.x, n.y);
        });
        ctx.stroke();
        ctx.restore();

        // Draw retrograde dashed orbit ellipse around Nemesis to highlight its reverse motion
        const nemNode = visibleNodes.find((n) => n.body.isNemesis);
        if (nemNode && nemNode.y > -200 && nemNode.y < height + 200) {
          ctx.save();
          ctx.strokeStyle = "rgba(255, 30, 86, 0.45)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.ellipse(
            width * 0.5 + (isMobile ? 0 : nemNode.body.horizontalLane * Math.min(width, 1280)),
            height * 0.46 + (nemNode.body.scrollAnchor * worldSpanY - cameraY) - (isMobile ? height * 0.1 : 0),
            isMobile ? 48 : 84,
            isMobile ? 22 : 34,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }

        // External warp trigger
        if (warpTargetRef.current) {
          autoPilotTarget = warpTargetRef.current;
          warpTargetRef.current = null;
        }

        // Update Spaceship Physics
        if (!activePlanetRef.current) {
          let ax = 0;
          let ay = 0;
          if (keys.has("w") || keys.has("arrowup")) ay -= 1;
          if (keys.has("s") || keys.has("arrowdown")) ay += 1;
          if (keys.has("a") || keys.has("arrowleft")) ax -= 1;
          if (keys.has("d") || keys.has("arrowright")) ax += 1;

          if (mobileThrustRef.current.x !== 0 || mobileThrustRef.current.y !== 0) {
            ax += mobileThrustRef.current.x;
            ay += mobileThrustRef.current.y;
            autoPilotTarget = null;
          }

          ship.boosting = keys.has("shift") || keys.has(" ") || mobileThrustRef.current.boost;

          if (autoPilotTarget) {
            const targetNode = visibleNodes.find((n) => n.body.id === autoPilotTarget);
            if (targetNode) {
              const dx = targetNode.x - ship.x;
              const dy = targetNode.y - ship.y;
              const dist = Math.hypot(dx, dy);
              if (dist < targetNode.r + 32 || targetNode.y < -120 || targetNode.y > height + 120) {
                const landedId = autoPilotTarget;
                autoPilotTarget = null;
                ship.vx *= 0.2;
                ship.vy *= 0.2;
                onSelectPlanet(landedId);
              } else {
                ax = dx / dist;
                ay = dy / dist;
                ship.boosting = true;
              }
            }
          }

          const mag = Math.hypot(ax, ay);
          ship.thrusting = mag > 0.05;
          const accel = ship.boosting ? 760 : 460;
          if (ship.thrusting) {
            ship.vx += (ax / mag) * accel * dt;
            ship.vy += (ay / mag) * accel * dt;
            ship.angle = Math.atan2(ay, ax);

            if (!prefersReducedMotion && Math.random() > 0.25) {
              particles.push({
                x: ship.x - Math.cos(ship.angle) * 14,
                y: ship.y - Math.sin(ship.angle) * 14,
                vx: -Math.cos(ship.angle) * 55 + (Math.random() - 0.5) * 20,
                vy: -Math.sin(ship.angle) * 55 + (Math.random() - 0.5) * 20,
                life: 0.4,
                maxLife: 0.4,
                color: ship.boosting ? "#00f0ff" : "#ffb000",
                size: PIXEL,
              });
            }
          }

          ship.vx *= Math.pow(0.15, dt);
          ship.vy *= Math.pow(0.15, dt);
          ship.x = Math.max(40, Math.min(width - 40, ship.x + ship.vx * dt));
          ship.y = Math.max(84, Math.min(height - 110, ship.y + ship.vy * dt));
        }

        // Collectible Star-Shards along the vertical corridor
        shards.forEach((sh) => {
          if (sh.collected) return;
          const sy = height * 0.46 + (sh.scrollYNorm * worldSpanY - cameraY);
          if (sy < -40 || sy > height + 40) return;
          const sx = width * 0.5 + sh.laneX * width + Math.sin(elapsed * 2 + sh.id) * 16;

          if (Math.hypot(ship.x - sx, ship.y - sy) < 30) {
            sh.collected = true;
            collectedCount += 1;
            onCollectShard(collectedCount);
            for (let p = 0; p < 12; p++) {
              const pa = (p / 12) * Math.PI * 2;
              particles.push({
                x: sx,
                y: sy,
                vx: Math.cos(pa) * 95,
                vy: Math.sin(pa) * 95,
                life: 0.55,
                maxLife: 0.55,
                color: sh.color,
                size: PIXEL * 1.5,
              });
            }
            return;
          }

          const bob = Math.sin(elapsed * 4 + sh.id) * 4;
          drawPixelRect(ctx, sx - PIXEL, sy + bob - PIXEL * 2, PIXEL * 2, PIXEL * 4, sh.color);
          drawPixelRect(ctx, sx - PIXEL * 2, sy + bob - PIXEL, PIXEL * 4, PIXEL * 2, sh.color);
          drawPixelRect(ctx, sx - PIXEL * 0.5, sy + bob - PIXEL * 0.5, PIXEL, PIXEL, "#ffffff");
        });

        // Determine Hovered, Nearby, and Viewport-Focused Planet
        hoveredBody = null;
        nearbyBody = null;
        focusedBody = null;
        let closestCenterDist = 9999;
        let closestShipDist = 9999;

        visibleNodes.forEach((n) => {
          const centerDist = Math.abs(n.y - height * 0.45);
          if (centerDist < closestCenterDist) {
            closestCenterDist = centerDist;
            focusedBody = n.body;
          }
          if (Math.hypot(pointer.x - n.x, pointer.y - n.y) <= Math.max(n.r + 28, 52)) {
            hoveredBody = n.body;
          }
          const sDist = Math.hypot(ship.x - n.x, ship.y - n.y);
          if (sDist < n.r + 62 && sDist < closestShipDist) {
            closestShipDist = sDist;
            nearbyBody = n.body;
          }
        });

        canvas.style.cursor = hoveredBody ? "pointer" : "crosshair";

        // Auto-pilot dotted cyan vector
        if (autoPilotTarget) {
          const target = visibleNodes.find((n) => n.body.id === autoPilotTarget);
          if (target) {
            ctx.save();
            ctx.strokeStyle = "#00f0ff";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(ship.x, ship.y);
            ctx.lineTo(target.x, target.y);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Render Visible Celestial Bodies with Recruiter-First Clear Labels
        visibleNodes.forEach((n) => {
          if (n.y < -220 || n.y > height + 220) return;

          const isHov = hoveredBody?.id === n.body.id;
          const isNear = nearbyBody?.id === n.body.id;
          const isFocus = focusedBody?.id === n.body.id;
          const isExplored = exploredRef.current.has(n.body.id);

          if (n.body.isDyson) {
            drawDysonSphere(n.x, n.y, n.r, elapsed);
          } else if (n.body.isNemesis) {
            drawNemesis(n.x, n.y, n.r, elapsed);
          } else if (n.body.isStation) {
            drawStation(n.x, n.y, n.r, elapsed);
          } else {
            drawPlanet(n.body, n.x, n.y, n.r);
          }

          if (isHov || isNear || isFocus) {
            const br = n.r + 14;
            const c = n.body.isNemesis ? "#ff1e56" : n.body.primaryColor;
            drawPixelRect(ctx, n.x - br, n.y - br, PIXEL * 3, PIXEL, c);
            drawPixelRect(ctx, n.x - br, n.y - br, PIXEL, PIXEL * 3, c);
            drawPixelRect(ctx, n.x + br - PIXEL * 3, n.y - br, PIXEL * 3, PIXEL, c);
            drawPixelRect(ctx, n.x + br, n.y - br, PIXEL, PIXEL * 3, c);
            drawPixelRect(ctx, n.x - br, n.y + br, PIXEL * 3, PIXEL, c);
            drawPixelRect(ctx, n.x - br, n.y + br - PIXEL * 3, PIXEL, PIXEL * 3, c);
            drawPixelRect(ctx, n.x + br - PIXEL * 3, n.y + br, PIXEL * 3, PIXEL, c);
            drawPixelRect(ctx, n.x + br, n.y + br - PIXEL * 3, PIXEL, PIXEL * 3, c);
          }

          // RECRUITER-FIRST PLANET LABEL (Big Clear Section Title + Planet Code Underneath)
          ctx.save();
          ctx.textAlign = "center";
          const labelY = n.y + n.r + (n.body.isDyson ? 28 : 22);
          const mainLabel = `${isExplored ? "✓ " : ""}${n.body.sectionLabel}`;
          const subLabel = n.body.isNemesis
            ? `↺ ${n.body.name} · RETROGRADE ORBIT`
            : `${n.body.code} · ${n.body.name}`;

          ctx.font = isMobile ? "bold 11px 'JetBrains Mono', monospace" : "bold 13px 'JetBrains Mono', monospace";
          const wMain = ctx.measureText(mainLabel).width;
          ctx.font = isMobile ? "9px 'JetBrains Mono', monospace" : "10px 'JetBrains Mono', monospace";
          const wSub = ctx.measureText(subLabel).width;
          const boxW = Math.max(wMain, wSub) + 20;

          ctx.fillStyle = "rgba(4, 6, 13, 0.88)";
          ctx.fillRect(snap(n.x - boxW / 2), snap(labelY - 14), snap(boxW), 34);
          ctx.strokeStyle = isFocus || isHov ? n.body.primaryColor : "rgba(255,255,255,0.2)";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(snap(n.x - boxW / 2), snap(labelY - 14), snap(boxW), 34);

          ctx.font = isMobile ? "bold 11px 'JetBrains Mono', monospace" : "bold 13px 'JetBrains Mono', monospace";
          ctx.fillStyle = "#ffffff";
          ctx.fillText(mainLabel, n.x, labelY);

          ctx.font = isMobile ? "9px 'JetBrains Mono', monospace" : "10px 'JetBrains Mono', monospace";
          ctx.fillStyle = n.body.primaryColor;
          ctx.fillText(subLabel, n.x, labelY + 13);
          ctx.restore();
        });

        // Exhaust & Spark Particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          drawPixelRect(ctx, p.x, p.y, p.size, p.size, p.color);
        }
        ctx.globalAlpha = 1;

        // Render Pilotable Retro Pixel Spaceship
        drawSpaceship(ship.x, ship.y, ship.angle, ship.thrusting, ship.boosting);

        // White hole fade-out veil right after emerging (0.15 -> 0.20)
        if (prog < 0.20) {
          const fade = Math.max(0, 1 - (prog - 0.15) / 0.05);
          ctx.fillStyle = `rgba(224, 242, 254, ${fade * 0.88})`;
          ctx.fillRect(0, 0, width, height);
        }

        if (now - lastTelemetryPush > 100) {
          lastTelemetryPush = now;
          onTelemetryUpdate({
            phase: "SOLAR_SYSTEM",
            scrollProgress: prog,
            focusedBody,
            nearbyBody,
            hoveredBody,
            shipSpeed: Math.round(Math.hypot(ship.vx, ship.vy)),
          });
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("mousemove", onPointerMove);
      canvas.removeEventListener("click", onClick);
    };
  }, [onCollectShard, onSelectPlanet, onTelemetryUpdate, scrollProgressRef, mobileThrustRef, warpTargetRef]);

  return (
    <canvas
      ref={canvasRef}
      id="pixel-space-canvas"
      aria-label="Interactive Retro Pixel Black Hole and Vertical Dyson Solar System"
      className="fixed inset-0 w-screen h-screen z-10 block"
    />
  );
}
