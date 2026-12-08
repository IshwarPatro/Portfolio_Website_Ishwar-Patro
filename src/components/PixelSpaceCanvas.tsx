"use client";

import React, { useEffect, useRef } from "react";
import { CELESTIAL_BODIES, CelestialBody, CelestialId } from "@/config/celestial.config";

export interface TelemetrySnapshot {
  phase: "BLACK_HOLE" | "WORMHOLE" | "SOLAR_SYSTEM";
  scrollProgress: number;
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
  z: number; // parallax depth 0.2 - 1.0
  size: number;
  color: string;
  twinkleOffset: number;
}

interface Shard {
  id: number;
  orbitRadius: number;
  angle: number;
  speed: number;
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

const PIXEL = 3; // Crisp pixel art quantization unit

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

    // Multi-layer deep space starfield
    const starPalette = ["#ffffff", "#e2e8f0", "#7dd3fc", "#fde68a", "#fda4af", "#c4b5fd"];
    const stars: Star[] = Array.from({ length: width < 768 ? 110 : 210 }, () => ({
      x: (Math.random() - 0.5) * 2.2,
      y: (Math.random() - 0.5) * 2.2,
      z: 0.25 + Math.random() * 0.75,
      size: Math.random() > 0.8 ? PIXEL * 2 : PIXEL,
      color: starPalette[Math.floor(Math.random() * starPalette.length)],
      twinkleOffset: Math.random() * Math.PI * 2,
    }));

    // Collectible Star-Shards orbiting in the Dyson system
    const shards: Shard[] = Array.from({ length: 8 }, (_, idx) => ({
      id: idx,
      orbitRadius: 92 + idx * 34,
      angle: (idx * Math.PI * 2) / 8 + 0.4,
      speed: (idx % 2 === 0 ? 1 : -1) * (0.1 + idx * 0.015),
      collected: false,
      color: idx % 2 === 0 ? "#00f0ff" : "#ffb000",
    }));
    let collectedCount = 0;

    // Spaceship physics state (in solar-system world coordinates centered at 0,0)
    const ship = {
      x: -145,
      y: 120,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 4,
      thrusting: false,
      boosting: false,
    };

    const particles: Particle[] = [];
    const keys = new Set<string>();
    const pointer = { x: -9999, y: -9999 };
    let hoveredBody: CelestialBody | null = null;
    let nearbyBody: CelestialBody | null = null;
    let autoPilotTarget: CelestialId | null = null;

    // Screen positions cache for hit-testing planets
    const screenPositions = new Map<CelestialId, { x: number; y: number; r: number; body: CelestialBody }>();

    const getSystemScale = (prog: number) => {
      const minDim = Math.min(width, height);
      const baseFit = minDim / 780;
      const scrollZoom = 0.82 + Math.max(0, (prog - 0.34) / 0.66) * 0.32;
      return Math.max(0.46, baseFit * scrollZoom);
    };

    const getOrbitTilt = (prog: number) => {
      // Smooth 3D perspective tilt as you scroll deeper into the system
      const t = Math.max(0, Math.min(1, (prog - 0.34) / 0.66));
      return 0.66 - t * 0.14;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (activePlanetRef.current) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " ", "shift"].includes(k)) {
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k) && scrollProgressRef.current >= 0.34) {
          e.preventDefault();
        }
        keys.add(k);
        autoPilotTarget = null;
      }
      if ((k === "e" || k === "enter") && nearbyBody && scrollProgressRef.current >= 0.34) {
        onSelectPlanet(nearbyBody.id);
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
      if (scrollProgressRef.current < 0.32) return;

      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      let clicked: CelestialBody | null = null;
      screenPositions.forEach((pos) => {
        const dx = cx - pos.x;
        const dy = cy - pos.y;
        const hitR = Math.max(pos.r + 18, 32);
        if (dx * dx + dy * dy <= hitR * hitR) {
          clicked = pos.body;
        }
      });

      if (clicked) {
        const target = clicked as CelestialBody;
        autoPilotTarget = target.id;
        // Immediate responsive landing if already close, otherwise quick auto-pilot warp
        const pos = screenPositions.get(target.id);
        if (pos) {
          const distToShip = Math.hypot(ship.x - (pos.x - width / 2) / getSystemScale(scrollProgressRef.current), ship.y - (pos.y - height / 2) / getSystemScale(scrollProgressRef.current));
          if (distToShip < 110 || prefersReducedMotion) {
            autoPilotTarget = null;
            onSelectPlanet(target.id);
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

    // Draw the Retro Pixel Black Hole (Phase 1: 0.0 -> 0.34)
    const drawBlackHole = (prog: number, t: number) => {
      const cx = width / 2;
      const cy = height / 2;
      const zoomT = Math.min(1, prog / 0.32);
      const scale = 1 + Math.pow(zoomT, 2.3) * 11;
      const baseR = Math.min(width, height) * 0.13 * scale;

      // Starlight radial pull streaks during descent
      stars.forEach((s) => {
        const sx = cx + s.x * width * 0.55;
        const sy = cy + s.y * height * 0.55;
        const dx = cx - sx;
        const dy = cy - sy;
        const dist = Math.hypot(dx, dy) || 1;
        const pull = Math.min(1, zoomT * 1.4);
        const curX = sx + (dx / dist) * pull * (180 * s.z);
        const curY = sy + (dy / dist) * pull * (180 * s.z);
        const streakLen = (4 + zoomT * 38) * s.z;

        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size * 0.65;
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 2 + s.twinkleOffset);
        ctx.beginPath();
        ctx.moveTo(snap(curX), snap(curY));
        ctx.lineTo(snap(curX - (dx / dist) * streakLen), snap(curY - (dy / dist) * streakLen));
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // Gravitational lensing outer violet/amber aura (pixelated concentric arcs)
      const glowRings = [
        { r: baseR * 2.15, color: "rgba(139, 92, 246, 0.16)" },
        { r: baseR * 1.65, color: "rgba(255, 107, 0, 0.22)" },
        { r: baseR * 1.28, color: "rgba(255, 176, 0, 0.42)" },
      ];
      glowRings.forEach((ring) => {
        if (ring.r < Math.max(width, height) * 1.4) {
          drawPixelCircle(ctx, cx, cy, Math.min(ring.r, Math.max(width, height) * 0.9), ring.color);
        }
      });

      // Back half of tilted pixel accretion disk
      const diskParticles = 96;
      for (let i = 0; i < diskParticles; i++) {
        const angle = (i / diskParticles) * Math.PI * 2 + t * (prefersReducedMotion ? 0 : 0.9);
        if (Math.sin(angle) < 0) {
          const band = (i % 4) * 0.22;
          const rx = baseR * (1.55 + band);
          const ry = baseR * (0.36 + band * 0.08);
          const px = cx + Math.cos(angle) * rx;
          const py = cy + Math.sin(angle) * ry;
          const color = i % 3 === 0 ? "#ffb000" : i % 3 === 1 ? "#ff5038" : "#fde047";
          drawPixelRect(ctx, px, py, PIXEL * (2 + (i % 2)), PIXEL * 1.5, color);
        }
      }

      // Event horizon pure pitch-black core
      drawPixelCircle(ctx, cx, cy, Math.min(baseR, Math.max(width, height)), "#020308");

      // Bright photon ring pixel edge
      const photonDots = 48;
      for (let i = 0; i < photonDots; i++) {
        const a = (i / photonDots) * Math.PI * 2 - t * (prefersReducedMotion ? 0 : 0.5);
        const px = cx + Math.cos(a) * (baseR + PIXEL);
        const py = cy + Math.sin(a) * (baseR + PIXEL);
        drawPixelRect(ctx, px, py, PIXEL * 1.5, PIXEL * 1.5, i % 2 === 0 ? "#fff7ed" : "#ffb000");
      }

      // Front half of tilted pixel accretion disk (passes IN FRONT of the black hole!)
      for (let i = 0; i < diskParticles; i++) {
        const angle = (i / diskParticles) * Math.PI * 2 + t * (prefersReducedMotion ? 0 : 0.9);
        if (Math.sin(angle) >= 0) {
          const band = (i % 4) * 0.24;
          const rx = baseR * (1.6 + band);
          const ry = baseR * (0.38 + band * 0.09);
          const px = cx + Math.cos(angle) * rx;
          const py = cy + Math.sin(angle) * ry;
          const color = i % 3 === 0 ? "#fffbeb" : i % 3 === 1 ? "#ffb000" : "#ff3b5c";
          drawPixelRect(ctx, px, py, PIXEL * (2.5 + (i % 2)), PIXEL * 2, color);
        }
      }
    };

    // Draw the Central DYSON SPHERE Sun
    const drawDysonSphere = (cx: number, cy: number, r: number, t: number, isHovered: boolean) => {
      // Solar corona aura
      drawPixelCircle(ctx, cx, cy, r * 1.55, "rgba(255, 176, 0, 0.14)");
      drawPixelCircle(ctx, cx, cy, r * 1.25, "rgba(255, 107, 0, 0.28)");

      // Inner blazing pixel star
      drawPixelCircle(ctx, cx, cy, r * 0.88, "#ff6b00");
      drawPixelCircle(ctx, cx, cy, r * 0.72, "#ffb000");
      drawPixelCircle(ctx, cx, cy, r * 0.45, "#fef08a");

      // Dyson Mega-Structure Lattice Shell (dark titanium pixel meridian & latitude bands)
      const rot = prefersReducedMotion ? 0.4 : t * 0.65;
      for (let i = 0; i < 6; i++) {
        const a = rot + (i * Math.PI) / 3;
        const x1 = cx + Math.cos(a) * r * 0.92;
        const y1 = cy + Math.sin(a) * r * 0.35;
        drawPixelRect(ctx, x1 - PIXEL * 1.5, y1 - PIXEL * 1.5, PIXEL * 3, PIXEL * 3, "#0f172a");
        drawPixelRect(ctx, x1 - PIXEL * 0.5, y1 - PIXEL * 0.5, PIXEL, PIXEL, "#00f0ff");
      }

      // 3 Rotating Cyan/Gold Dyson Collector Rings (pixel dots along 3D-tilted rings)
      const ringAngles = [0.28, -0.45, 1.15];
      ringAngles.forEach((tilt, rIdx) => {
        const ringR = r * (1.18 + rIdx * 0.14);
        const steps = 28;
        for (let i = 0; i < steps; i++) {
          const theta = (i / steps) * Math.PI * 2 + rot * (rIdx % 2 === 0 ? 1 : -1.2);
          const lx = Math.cos(theta) * ringR;
          const ly = Math.sin(theta) * ringR * 0.38;
          // Rotate ring by tilt
          const rx = lx * Math.cos(tilt) - ly * Math.sin(tilt);
          const ry = lx * Math.sin(tilt) + ly * Math.cos(tilt);
          const isNode = i % 7 === 0;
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

      if (isHovered) {
        drawPixelRect(ctx, cx - r * 1.5, cy - r * 1.5, PIXEL * 4, PIXEL, "#00f0ff");
        drawPixelRect(ctx, cx + r * 1.5 - PIXEL * 4, cy - r * 1.5, PIXEL * 4, PIXEL, "#00f0ff");
        drawPixelRect(ctx, cx - r * 1.5, cy + r * 1.5, PIXEL * 4, PIXEL, "#00f0ff");
        drawPixelRect(ctx, cx + r * 1.5 - PIXEL * 4, cy + r * 1.5, PIXEL * 4, PIXEL, "#00f0ff");
      }
    };

    // Draw Retrograde NEMESIS Dark Star
    const drawNemesis = (cx: number, cy: number, r: number, t: number) => {
      // Menacing crimson/violet corona
      drawPixelCircle(ctx, cx, cy, r * 1.65, "rgba(255, 30, 86, 0.18)");
      drawPixelCircle(ctx, cx, cy, r * 1.25, "rgba(159, 18, 57, 0.35)");
      drawPixelCircle(ctx, cx, cy, r, "#4c0519");
      drawPixelCircle(ctx, cx - r * 0.18, cy - r * 0.18, r * 0.65, "#be123c");
      drawPixelCircle(ctx, cx - r * 0.25, cy - r * 0.25, r * 0.3, "#ff1e56");

      // Retrograde fiery debris ring spinning counter-clockwise
      const rot = prefersReducedMotion ? 0 : -t * 1.8;
      for (let i = 0; i < 20; i++) {
        const a = rot + (i / 20) * Math.PI * 2;
        const px = cx + Math.cos(a) * r * 1.75;
        const py = cy + Math.sin(a) * r * 0.55;
        drawPixelRect(ctx, px, py, PIXEL * 1.5, PIXEL, i % 2 === 0 ? "#f59e0b" : "#ff1e56");
      }
    };

    // Draw Relay-07 Pixel Space Station
    const drawStation = (cx: number, cy: number, r: number, t: number) => {
      drawPixelCircle(ctx, cx, cy, r * 1.4, "rgba(57, 255, 20, 0.14)");
      // Central hub
      drawPixelRect(ctx, cx - r * 0.6, cy - r * 0.6, r * 1.2, r * 1.2, "#1e293b");
      drawPixelRect(ctx, cx - r * 0.4, cy - r * 0.4, r * 0.8, r * 0.8, "#0f172a");
      // Solar wings
      drawPixelRect(ctx, cx - r * 1.5, cy - PIXEL * 1.5, r * 3, PIXEL * 3, "#065f46");
      drawPixelRect(ctx, cx - PIXEL * 1.5, cy - r * 1.3, PIXEL * 3, r * 2.6, "#065f46");
      // Blinking green terminal core
      const blink = Math.sin(t * 5) > 0;
      drawPixelRect(ctx, cx - PIXEL, cy - PIXEL, PIXEL * 2, PIXEL * 2, blink ? "#39ff14" : "#15803d");
    };

    // Draw Standard Pixel Planet
    const drawPlanet = (body: CelestialBody, cx: number, cy: number, r: number) => {
      drawPixelCircle(ctx, cx, cy, r * 1.35, `${body.primaryColor}22`);
      drawPixelCircle(ctx, cx, cy, r, body.secondaryColor);
      drawPixelCircle(ctx, cx - r * 0.2, cy - r * 0.2, r * 0.72, body.primaryColor);
      // Pixel specular highlight
      drawPixelRect(ctx, cx - r * 0.45, cy - r * 0.45, PIXEL * 2, PIXEL * 2, body.accentColor);
      // Planetary ring if configured
      if (body.hasRing) {
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          const px = cx + Math.cos(a) * r * 1.7;
          const py = cy + Math.sin(a) * r * 0.42;
          drawPixelRect(ctx, px, py, PIXEL * 1.5, PIXEL, body.accentColor);
        }
      }
    };

    // Draw Pilotable 16-bit Retro Pixel Spaceship
    const drawSpaceship = (sx: number, sy: number, angle: number, thrusting: boolean, boosting: boolean) => {
      ctx.save();
      ctx.translate(snap(sx), snap(sy));
      ctx.rotate(angle + Math.PI / 2);

      // Animated pixel thruster exhaust
      if (thrusting || boosting) {
        const flameLen = boosting ? PIXEL * 6 : PIXEL * 3.5;
        const flicker = Math.random() > 0.5 ? PIXEL : 0;
        drawPixelRect(ctx, -PIXEL * 2.2, PIXEL * 2.5, PIXEL * 1.2, flameLen + flicker, boosting ? "#00f0ff" : "#ffb000");
        drawPixelRect(ctx, PIXEL * 1.0, PIXEL * 2.5, PIXEL * 1.2, flameLen + flicker, boosting ? "#00f0ff" : "#ffb000");
        drawPixelRect(ctx, -PIXEL * 0.6, PIXEL * 3, PIXEL * 1.2, flameLen * 0.8, "#ffffff");
      }

      // Swept Coral Wings
      drawPixelRect(ctx, -PIXEL * 4.5, PIXEL * 0.5, PIXEL * 9, PIXEL * 2, "#ff5038");
      drawPixelRect(ctx, -PIXEL * 3.5, -PIXEL * 0.5, PIXEL * 7, PIXEL * 2, "#e2e8f0");
      // Fuselage body
      drawPixelRect(ctx, -PIXEL * 1.5, -PIXEL * 3.5, PIXEL * 3, PIXEL * 6, "#f8fafc");
      // Nose tip
      drawPixelRect(ctx, -PIXEL * 0.5, -PIXEL * 4.8, PIXEL, PIXEL * 1.5, "#ffb000");
      // Cyan pixel cockpit canopy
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

      // Clear deep OLED void
      ctx.fillStyle = "#04050a";
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;

      if (prog < 0.34) {
        // PHASE 1: BLACK HOLE EVENT HORIZON
        drawBlackHole(prog, elapsed);

        // White hole emergence flash right at 0.27 -> 0.34
        if (prog > 0.26) {
          const flashAlpha = Math.min(0.92, ((prog - 0.26) / 0.08) * 0.92);
          ctx.fillStyle = `rgba(224, 242, 254, ${flashAlpha})`;
          ctx.fillRect(0, 0, width, height);
        }

        if (now - lastTelemetryPush > 120) {
          lastTelemetryPush = now;
          onTelemetryUpdate({
            phase: prog > 0.26 ? "WORMHOLE" : "BLACK_HOLE",
            scrollProgress: prog,
            nearbyBody: null,
            hoveredBody: null,
            shipSpeed: 0,
          });
        }
      } else {
        // PHASE 3: DYSON SOLAR SYSTEM + RETROGRADE NEMESIS + SPACESHIP
        const systemScale = getSystemScale(prog);
        const orbitTilt = getOrbitTilt(prog);

        // Deep 3-layer parallax starfield
        stars.forEach((s) => {
          const parallaxY = ((prog - 0.34) * 280 * s.z) % height;
          let sx = cx + s.x * width * 0.65 - ship.x * 0.06 * s.z;
          let sy = cy + s.y * height * 0.65 - parallaxY - ship.y * 0.06 * s.z;
          sx = ((sx % width) + width) % width;
          sy = ((sy % height) + height) % height;

          const twinkle = 0.45 + 0.55 * Math.sin(elapsed * 2.2 + s.twinkleOffset);
          ctx.globalAlpha = twinkle;
          drawPixelRect(ctx, sx, sy, s.size, s.size, s.color);
        });
        ctx.globalAlpha = 1;

        // Draw orbital paths
        CELESTIAL_BODIES.forEach((body) => {
          if (body.orbitRadius <= 0) return;
          const rx = body.orbitRadius * systemScale;
          const ry = rx * orbitTilt;
          ctx.save();
          ctx.strokeStyle = body.isNemesis
            ? "rgba(255, 30, 86, 0.38)"
            : "rgba(148, 163, 184, 0.18)";
          ctx.lineWidth = body.isNemesis ? 1.5 : 1;
          ctx.setLineDash(body.isNemesis ? [6, 6] : [3, 6]);
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        });

        // Compute world & screen coordinates for every celestial body
        screenPositions.clear();
        const renderList: { body: CelestialBody; x: number; y: number; wx: number; wy: number; r: number }[] = [];

        CELESTIAL_BODIES.forEach((body) => {
          const angle =
            body.initialAngle +
            elapsed * body.orbitSpeed * body.orbitDirection;
          const wx = Math.cos(angle) * body.orbitRadius;
          const wy = Math.sin(angle) * body.orbitRadius * orbitTilt;
          const sx = cx + wx * systemScale;
          const sy = cy + wy * systemScale;
          const sr = Math.max(10, body.radius * systemScale);

          screenPositions.set(body.id, { x: sx, y: sy, r: sr, body });
          renderList.push({ body, x: sx, y: sy, wx, wy, r: sr });
        });

        // Sort by Y for pseudo-3D painter's occlusion!
        renderList.sort((a, b) => a.y - b.y);

        // External warp trigger from HUD / Terminal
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

          // Mobile virtual thruster
          if (mobileThrustRef.current.x !== 0 || mobileThrustRef.current.y !== 0) {
            ax += mobileThrustRef.current.x;
            ay += mobileThrustRef.current.y;
            autoPilotTarget = null;
          }

          ship.boosting = keys.has("shift") || keys.has(" ") || mobileThrustRef.current.boost;

          // Auto-pilot to clicked planet
          if (autoPilotTarget) {
            const targetItem = renderList.find((item) => item.body.id === autoPilotTarget);
            if (targetItem) {
              const dx = targetItem.wx - ship.x;
              const dy = targetItem.wy - ship.y;
              const dist = Math.hypot(dx, dy);
              if (dist < targetItem.body.radius + 20) {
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
          const accel = ship.boosting ? 560 : 340;
          if (ship.thrusting) {
            ship.vx += (ax / mag) * accel * dt;
            ship.vy += (ay / mag) * accel * dt;
            ship.angle = Math.atan2(ay, ax);

            // Spawn retro pixel exhaust particles
            if (!prefersReducedMotion && Math.random() > 0.25) {
              particles.push({
                x: ship.x - Math.cos(ship.angle) * 12,
                y: ship.y - Math.sin(ship.angle) * 12,
                vx: -Math.cos(ship.angle) * (40 + Math.random() * 40) + (Math.random() - 0.5) * 20,
                vy: -Math.sin(ship.angle) * (40 + Math.random() * 40) + (Math.random() - 0.5) * 20,
                life: 0.45,
                maxLife: 0.45,
                color: ship.boosting ? "#00f0ff" : "#ffb000",
                size: PIXEL,
              });
            }
          }

          // Inertial damping
          ship.vx *= Math.pow(0.18, dt);
          ship.vy *= Math.pow(0.18, dt);
          ship.x += ship.vx * dt;
          ship.y += ship.vy * dt;

          // Keep ship inside solar system bounds
          const maxBound = 390;
          ship.x = Math.max(-maxBound, Math.min(maxBound, ship.x));
          ship.y = Math.max(-maxBound * orbitTilt, Math.min(maxBound * orbitTilt, ship.y));
        }

        // Draw Collectible Star-Shards & Check Pickup
        shards.forEach((sh) => {
          if (sh.collected) return;
          const a = sh.angle + elapsed * sh.speed;
          const wx = Math.cos(a) * sh.orbitRadius;
          const wy = Math.sin(a) * sh.orbitRadius * orbitTilt;

          if (Math.hypot(ship.x - wx, ship.y - wy) < 24) {
            sh.collected = true;
            collectedCount += 1;
            onCollectShard(collectedCount);
            for (let p = 0; p < 12; p++) {
              const pa = (p / 12) * Math.PI * 2;
              particles.push({
                x: wx,
                y: wy,
                vx: Math.cos(pa) * 90,
                vy: Math.sin(pa) * 90,
                life: 0.6,
                maxLife: 0.6,
                color: sh.color,
                size: PIXEL * 1.5,
              });
            }
            return;
          }

          const sx = cx + wx * systemScale;
          const sy = cy + wy * systemScale;
          const bob = Math.sin(elapsed * 4 + sh.id) * 3;
          drawPixelRect(ctx, sx - PIXEL, sy + bob - PIXEL * 2, PIXEL * 2, PIXEL * 4, sh.color);
          drawPixelRect(ctx, sx - PIXEL * 2, sy + bob - PIXEL, PIXEL * 4, PIXEL * 2, sh.color);
          drawPixelRect(ctx, sx - PIXEL * 0.5, sy + bob - PIXEL * 0.5, PIXEL, PIXEL, "#ffffff");
        });

        // Hover & Proximity Detection
        hoveredBody = null;
        nearbyBody = null;
        let closestDist = 9999;

        renderList.forEach((item) => {
          const pDist = Math.hypot(pointer.x - item.x, pointer.y - item.y);
          if (pDist <= Math.max(item.r + 18, 32)) {
            hoveredBody = item.body;
          }
          const sDist = Math.hypot(ship.x - item.wx, ship.y - item.wy);
          if (sDist < item.body.radius + 46 && sDist < closestDist) {
            closestDist = sDist;
            nearbyBody = item.body;
          }
        });

        canvas.style.cursor = hoveredBody ? "pointer" : "crosshair";

        // Draw Auto-Pilot Flight Vector
        if (autoPilotTarget) {
          const target = renderList.find((i) => i.body.id === autoPilotTarget);
          if (target) {
            ctx.save();
            ctx.strokeStyle = "#00f0ff";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(cx + ship.x * systemScale, cy + ship.y * systemScale);
            ctx.lineTo(target.x, target.y);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Render Celestial Bodies in 3D Depth Order
        renderList.forEach((item) => {
          const isHov = hoveredBody?.id === item.body.id;
          const isNear = nearbyBody?.id === item.body.id;
          const isExplored = exploredRef.current.has(item.body.id);

          if (item.body.isDyson) {
            drawDysonSphere(item.x, item.y, item.r, elapsed, isHov || isNear);
          } else if (item.body.isNemesis) {
            drawNemesis(item.x, item.y, item.r, elapsed);
          } else if (item.body.isStation) {
            drawStation(item.x, item.y, item.r, elapsed);
          } else {
            drawPlanet(item.body, item.x, item.y, item.r);
          }

          // Target Lock Pixel Brackets on Hover or Proximity
          if (isHov || isNear) {
            const br = item.r + 10;
            const c = item.body.isNemesis ? "#ff1e56" : "#00f0ff";
            drawPixelRect(ctx, item.x - br, item.y - br, PIXEL * 3, PIXEL, c);
            drawPixelRect(ctx, item.x - br, item.y - br, PIXEL, PIXEL * 3, c);
            drawPixelRect(ctx, item.x + br - PIXEL * 3, item.y - br, PIXEL * 3, PIXEL, c);
            drawPixelRect(ctx, item.x + br, item.y - br, PIXEL, PIXEL * 3, c);
            drawPixelRect(ctx, item.x - br, item.y + br, PIXEL * 3, PIXEL, c);
            drawPixelRect(ctx, item.x - br, item.y + br - PIXEL * 3, PIXEL, PIXEL * 3, c);
            drawPixelRect(ctx, item.x + br - PIXEL * 3, item.y + br, PIXEL * 3, PIXEL, c);
            drawPixelRect(ctx, item.x + br, item.y + br - PIXEL * 3, PIXEL, PIXEL * 3, c);
          }

          // Crisp Pixel Planet Label Tag
          ctx.save();
          ctx.font = width < 640 ? "bold 9px 'JetBrains Mono', monospace" : "bold 11px 'JetBrains Mono', monospace";
          ctx.textAlign = "center";
          const labelY = item.y + item.r + (item.body.isDyson ? 22 : 16);
          const tagText = `${isExplored ? "✓ " : ""}${item.body.name}`;
          const subText = item.body.isNemesis ? "↺ RETROGRADE · AI LABS" : item.body.sectionLabel;

          ctx.fillStyle = "rgba(4, 5, 10, 0.82)";
          const w1 = Math.max(ctx.measureText(tagText).width, ctx.measureText(subText).width) + 14;
          ctx.fillRect(snap(item.x - w1 / 2), snap(labelY - 10), snap(w1), 26);

          ctx.fillStyle = item.body.isNemesis
            ? "#ff3b5c"
            : item.body.isDyson
            ? "#ffb000"
            : isHov || isNear
            ? "#00f0ff"
            : "#f8fafc";
          ctx.fillText(tagText, item.x, labelY);

          ctx.font = width < 640 ? "8px 'JetBrains Mono', monospace" : "9px 'JetBrains Mono', monospace";
          ctx.fillStyle = "#94a3b8";
          ctx.fillText(subText, item.x, labelY + 11);
          ctx.restore();
        });

        // Update & Render Pixel Exhaust / Pickup Particles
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
          drawPixelRect(ctx, cx + p.x * systemScale, cy + p.y * systemScale, p.size, p.size, p.color);
        }
        ctx.globalAlpha = 1;

        // Render Pilotable Retro Pixel Spaceship
        drawSpaceship(
          cx + ship.x * systemScale,
          cy + ship.y * systemScale,
          ship.angle,
          ship.thrusting,
          ship.boosting
        );

        // White hole fade-out veil right after emerging (0.34 -> 0.42)
        if (prog < 0.42) {
          const fade = Math.max(0, 1 - (prog - 0.34) / 0.08);
          ctx.fillStyle = `rgba(224, 242, 254, ${fade * 0.9})`;
          ctx.fillRect(0, 0, width, height);
        }

        if (now - lastTelemetryPush > 110) {
          lastTelemetryPush = now;
          onTelemetryUpdate({
            phase: "SOLAR_SYSTEM",
            scrollProgress: prog,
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
      aria-label="Interactive Retro Pixel Black Hole and Dyson Solar System"
      className="fixed inset-0 w-screen h-screen z-10 block"
    />
  );
}
