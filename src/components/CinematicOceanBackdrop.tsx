"use client";

import React, { useEffect, useRef, useState } from "react";

export type TimeOfDay = "day" | "sunset" | "night";
export type WeatherMode = "clear" | "rain" | "storm";

interface CinematicOceanBackdropProps {
  depthRef: React.MutableRefObject<number>;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
}

export default function CinematicOceanBackdrop({
  depthRef,
  timeOfDay,
  weather,
}: CinematicOceanBackdropProps) {
  const surfaceLayerRef = useRef<HTMLDivElement | null>(null);
  const underwaterLayerRef = useRef<HTMLDivElement | null>(null);
  const abyssMaskRef = useRef<HTMLDivElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const weatherRef = useRef<WeatherMode>(weather);
  const timeRef = useRef<TimeOfDay>(timeOfDay);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);

  useEffect(() => {
    timeRef.current = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPrefersReduced(reduced);

    const canvas = fxCanvasRef.current;
    const ctx = canvas ? canvas.getContext("2d") : null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas && ctx) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    // Subtle rain streaks (only rendered in Rain / Storm above water)
    const raindrops = Array.from({ length: width < 768 ? 55 : 120 }, () => ({
      x: Math.random() * 1.2,
      y: Math.random(),
      len: 14 + Math.random() * 20,
      speed: 0.72 + Math.random() * 0.55,
      alpha: 0.1 + Math.random() * 0.2,
    }));

    // Subtle floating underwater light motes (only rendered once submerged)
    const motes = Array.from({ length: width < 768 ? 28 : 55 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 2.0,
      speedY: 0.008 + Math.random() * 0.016,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.12 + Math.random() * 0.28,
    }));

    let smoothDepth = depthRef.current;
    let mouseX = 0;
    let mouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let lightningAlpha = 0;
    let nextLightning = 4.0;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / width - 0.5) * 2;
      mouseY = (e.clientY / height - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!reduced) elapsed += dt;

      smoothDepth += (depthRef.current - smoothDepth) * 0.085;
      if (!reduced) {
        smoothMouseX += (mouseX - smoothMouseX) * 0.04;
        smoothMouseY += (mouseY - smoothMouseY) * 0.04;
      }
      const d = Math.max(0, Math.min(1, smoothDepth));

      // 1. GPU-accelerated smooth scroll zoom & cross-dissolve between Surface -> Underwater -> Abyss
      // Surface photo gently scales forward (1.0 -> 1.16) as you scroll into the ocean, then dissolves cleanly
      const surfaceOpacity = Math.max(0, Math.min(1, 1 - (d - 0.04) / 0.22));
      const surfaceScale = 1.03 + Math.min(1, d / 0.26) * 0.14 + (reduced ? 0 : Math.sin(elapsed * 0.18) * 0.012);
      const px = -smoothMouseX * 14;
      const py = -smoothMouseY * 8;

      if (surfaceLayerRef.current) {
        surfaceLayerRef.current.style.opacity = surfaceOpacity.toFixed(3);
        surfaceLayerRef.current.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${surfaceScale.toFixed(4)})`;
      }

      // Real underwater sunlit reef photo fades in smoothly (0.08 -> 0.28) and fades into abyssal darkness (0.62 -> 0.88)
      const uwIn = Math.max(0, Math.min(1, (d - 0.06) / 0.2));
      const uwOut = Math.max(0, Math.min(1, 1 - (d - 0.58) / 0.3));
      const uwOpacity = uwIn * uwOut * 0.72;
      const uwScale = 1.04 + d * 0.12;

      if (underwaterLayerRef.current) {
        underwaterLayerRef.current.style.opacity = uwOpacity.toFixed(3);
        underwaterLayerRef.current.style.transform = `translate3d(${(px * 0.7).toFixed(1)}px, ${(-d * 40).toFixed(1)}px, 0) scale(${uwScale.toFixed(4)})`;
      }

      // Progressive abyssal depth darkening overlay (keeps text razor-sharp at every depth)
      if (abyssMaskRef.current) {
        const abyssDark = 0.22 + Math.pow(d, 1.2) * 0.74;
        abyssMaskRef.current.style.opacity = Math.min(0.96, abyssDark).toFixed(3);
      }

      // 2. Subtle Canvas Atmosphere Overlay (Rain / Storm Lightning above water + Soft Bokeh Motes underwater)
      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        const wMode = weatherRef.current;

        // Occasional distant storm lightning flash above water
        if (wMode === "storm" && surfaceOpacity > 0.15 && !reduced) {
          nextLightning -= dt;
          if (nextLightning <= 0) {
            lightningAlpha = 0.24;
            nextLightning = 4.2 + Math.random() * 6.0;
          }
          lightningAlpha = Math.max(0, lightningAlpha - dt * 1.4);
          if (lightningAlpha > 0.005) {
            ctx.fillStyle = `rgba(210, 232, 255, ${lightningAlpha * surfaceOpacity})`;
            ctx.fillRect(0, 0, width, height);
          }
        }

        // Fine film-like diagonal rain streaks in Rain / Storm (fades out once you dive underwater)
        if ((wMode === "rain" || wMode === "storm") && surfaceOpacity > 0.05) {
          const slant = wMode === "storm" ? -5.5 : -2.5;
          const count = wMode === "storm" ? raindrops.length : Math.floor(raindrops.length * 0.55);
          ctx.strokeStyle = `rgba(215, 232, 245, ${(wMode === "storm" ? 0.28 : 0.18) * surfaceOpacity})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let i = 0; i < count; i++) {
            const r = raindrops[i];
            if (!reduced) {
              r.y += r.speed * dt * (wMode === "storm" ? 1.4 : 1.0);
              r.x += slant * 0.003 * dt * 60;
              if (r.y > 1.06) {
                r.y = -0.06;
                r.x = Math.random() * 1.25;
              }
            }
            const rx = r.x * width;
            const ry = r.y * height;
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx + slant, ry + r.len);
          }
          ctx.stroke();
        }

        // Subtle underwater floating light dust / marine snow (only once submerged)
        if (d > 0.12) {
          const moteVis = Math.min(1, (d - 0.12) / 0.18);
          for (let i = 0; i < motes.length; i++) {
            const m = motes[i];
            if (!reduced) {
              m.y -= m.speedY * dt;
              if (m.y < -0.04) {
                m.y = 1.04;
                m.x = Math.random();
              }
            }
            const mx = m.x * width + Math.sin(elapsed * 0.7 + m.phase) * 14;
            const my = m.y * height;
            const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 1.6 + m.phase);
            ctx.fillStyle = `rgba(148, 218, 232, ${m.alpha * twinkle * moteVis})`;
            ctx.beginPath();
            ctx.arc(mx, my, m.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, [depthRef]);

  // Select which real coastal photograph is active based on live Time of Day & Weather
  const activePhoto: "day" | "sunset" | "night" | "storm" =
    weather === "storm"
      ? "storm"
      : timeOfDay === "sunset"
      ? "sunset"
      : timeOfDay === "night"
      ? "night"
      : "day";

  // Subtle cinematic film color grade per state
  const gradeFilter =
    weather === "rain"
      ? "saturate(0.78) brightness(0.76) contrast(1.06)"
      : weather === "storm"
      ? "saturate(0.65) brightness(0.62) contrast(1.14)"
      : timeOfDay === "night"
      ? "saturate(0.78) brightness(0.54) contrast(1.12) hue-rotate(-6deg)"
      : timeOfDay === "sunset"
      ? "saturate(1.05) brightness(0.8) contrast(1.06)"
      : "saturate(0.95) brightness(0.84) contrast(1.04)";

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#050B14]"
    >
      {/* LAYER 1: REAL UNDERWATER SUNLIT CORAL REEF PHOTO (cross-fades in as you scroll down) */}
      <div
        ref={underwaterLayerRef}
        className="absolute inset-0 will-change-transform opacity-0"
      >
        <img
          src="/ocean/underwater.jpg"
          alt=""
          className="w-full h-full object-cover object-center"
          style={{ filter: "saturate(0.82) brightness(0.55) contrast(1.08)" }}
        />
      </div>

      {/* LAYER 2: REAL COASTAL SURFACE PHOTOGRAPHS (cross-dissolve smoothly across Day / Sunset / Night / Storm) */}
      <div
        ref={surfaceLayerRef}
        className="absolute inset-0 will-change-transform"
        style={{ filter: gradeFilter, transition: "filter 900ms ease" }}
      >
        {/* Day Clear: Real Aerial Turquoise Coastal Beach Waves */}
        <img
          src="/ocean/day-clear.jpg"
          alt=""
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ${
            activePhoto === "day" ? "opacity-100" : "opacity-0"
          }`}
        />
        {/* Sunset / Evening: Real Dramatic Ocean Waves Under Sunset Clouds */}
        <img
          src="/ocean/night.jpg"
          alt=""
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ${
            activePhoto === "sunset" ? "opacity-100" : "opacity-0"
          }`}
        />
        {/* Night & Storm: Real Deep Rolling Ocean Swells */}
        <img
          src="/ocean/storm.jpg"
          alt=""
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ${
            activePhoto === "night" || activePhoto === "storm" ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      {/* LAYER 3: CINEMATIC VIGNETTE & DEPTH DARKENING SCRIM (guarantees effortless text contrast) */}
      <div
        ref={abyssMaskRef}
        className="absolute inset-0 bg-[#050B14]"
        style={{ opacity: 0.25 }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#050B14]/82 via-[#071524]/48 to-[#050B14]/20" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#050B14]/45 via-transparent to-[#050B14]/88" />

      {/* LAYER 4: SUBTLE REAL-TIME RAIN, LIGHTNING & UNDERWATER LIGHT MOTES */}
      <canvas
        ref={fxCanvasRef}
        className="absolute inset-0 w-full h-full block"
      />
    </div>
  );
}
