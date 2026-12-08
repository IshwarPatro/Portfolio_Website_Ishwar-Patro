"use client";

import React, { useRef, useState } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
  useMotionValue,
} from "framer-motion";

const SPRING_CONFIG = {
  stiffness: 180,
  damping: 30,
  mass: 0.65,
};

interface ParallaxScrollStageProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  intensity?: "subtle" | "medium" | "deep";
}

/**
 * 3D Perspective Scroll Stage
 * Applies GPU-composited rotateX, translateY, scale, and opacity transforms
 * linked to viewport scroll progress. Automatically flattens for reduced-motion users.
 */
export function ParallaxScrollStage({
  children,
  className = "",
  id,
  intensity = "medium",
}: ParallaxScrollStageProps) {
  const ref = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, SPRING_CONFIG);

  const tiltRange =
    intensity === "deep" ? [7, 0, -5] : intensity === "subtle" ? [3, 0, -2.5] : [5, 0, -3.5];
  const yRange =
    intensity === "deep" ? [48, 0, -48] : intensity === "subtle" ? [20, 0, -20] : [32, 0, -32];
  const scaleRange =
    intensity === "deep" ? [0.955, 1, 0.975] : intensity === "subtle" ? [0.985, 1, 0.99] : [0.97, 1, 0.985];

  const rotateX = useTransform(smoothProgress, [0, 0.32, 0.72, 1], [tiltRange[0], tiltRange[1], tiltRange[1], tiltRange[2]]);
  const y = useTransform(smoothProgress, [0, 0.5, 1], yRange);
  const scale = useTransform(smoothProgress, [0, 0.3, 0.75, 1], [scaleRange[0], scaleRange[1], scaleRange[1], scaleRange[2]]);
  const opacity = useTransform(smoothProgress, [0, 0.14, 0.88, 1], [0.72, 1, 1, 0.82]);

  return (
    <section
      ref={ref}
      id={id}
      data-parallax-stage={id || "stage"}
      className={`perspective-stage ${className}`}
    >
      <motion.div
        data-parallax-plane={id || "plane"}
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX,
                y,
                scale,
                opacity,
                transformStyle: "preserve-3d",
                willChange: "transform, opacity",
              }
        }
        className="w-full"
      >
        {children}
      </motion.div>
    </section>
  );
}

interface ParallaxLayerProps {
  children: React.ReactNode;
  className?: string;
  /** Vertical pixel parallax travel from enter to leave. Negative moves faster upward. */
  offsetY?: number;
  /** Optional subtle 3D Z-elevation in px (requires preserve-3d parent). */
  depthZ?: number;
}

/**
 * Multi-Plane Depth Layer
 * Creates parallax speed differentials between foreground, midground, and background elements.
 */
export function ParallaxLayer({
  children,
  className = "",
  offsetY = 24,
  depthZ = 0,
}: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, SPRING_CONFIG);
  const y = useTransform(smoothProgress, [0, 1], [offsetY, -offsetY]);

  return (
    <div ref={ref} className={className}>
      <motion.div
        data-parallax-layer="true"
        style={
          prefersReducedMotion
            ? undefined
            : {
                y,
                translateZ: depthZ,
                willChange: "transform",
              }
        }
      >
        {children}
      </motion.div>
    </div>
  );
}

interface ParallaxHeroLayerProps {
  children: React.ReactNode;
  className?: string;
  speed?: "foreground" | "midground" | "console";
}

/**
 * Hero 3D Parallax Choreography
 * Drives immediate scroll-linked 3D spatial descent from scrollY = 0.
 */
export function ParallaxHeroLayer({
  children,
  className = "",
  speed = "foreground",
}: ParallaxHeroLayerProps) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const smoothScrollY = useSpring(scrollY, { stiffness: 200, damping: 32, mass: 0.5 });

  const y = useTransform(
    smoothScrollY,
    [0, 700],
    speed === "console" ? [0, -88] : speed === "midground" ? [0, -52] : [0, -34]
  );
  const rotateX = useTransform(
    smoothScrollY,
    [0, 700],
    speed === "console" ? [0, 7] : [0, 3.5]
  );
  const rotateY = useTransform(
    smoothScrollY,
    [0, 700],
    speed === "console" ? [-2.5, 3] : [0, 0]
  );
  const scale = useTransform(
    smoothScrollY,
    [0, 700],
    speed === "console" ? [1, 0.94] : [1, 0.97]
  );
  const opacity = useTransform(smoothScrollY, [0, 680], [1, 0.32]);

  return (
    <div className={`perspective-stage ${className}`}>
      <motion.div
        data-parallax-hero={speed}
        style={
          prefersReducedMotion
            ? undefined
            : {
                y,
                rotateX,
                rotateY,
                scale,
                opacity,
                transformStyle: "preserve-3d",
                willChange: "transform, opacity",
              }
        }
      >
        {children}
      </motion.div>
    </div>
  );
}

interface ParallaxTiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glowColor?: "coral" | "cyan" | "amber" | "emerald";
}

/**
 * Tactile 3D Pointer-Reactive Card
 * Bounded ±4deg spring-damped 3D tilt with cursor-tracking radial spotlight sheen.
 * Strictly GPU-composited; disables automatically on touch devices & reduced motion.
 */
export function ParallaxTiltCard({
  children,
  className = "",
  maxTilt = 4,
  glowColor = "coral",
}: ParallaxTiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);

  const rotateX = useSpring(rawRotateX, { stiffness: 260, damping: 26, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 260, damping: 26, mass: 0.6 });

  const glowRgba =
    glowColor === "amber"
      ? "rgba(245, 158, 11, 0.14)"
      : glowColor === "cyan"
      ? "rgba(56, 189, 248, 0.14)"
      : glowColor === "emerald"
      ? "rgba(16, 185, 129, 0.14)"
      : "rgba(255, 80, 56, 0.14)";

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !cardRef.current) return;
    if (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches) return;

    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    rawRotateX.set((0.5 - py) * maxTilt * 2);
    rawRotateY.set((px - 0.5) * maxTilt * 2);

    cardRef.current.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
  };

  const handleMouseEnter = () => {
    if (!prefersReducedMotion) setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  return (
    <div className="perspective-card h-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
                willChange: "transform",
              }
        }
        className={`relative h-full ${className}`}
      >
        {/* Cursor-tracking specular spotlight overlay */}
        {!prefersReducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200 z-10"
            style={{
              opacity: isHovered ? 1 : 0,
              background: `radial-gradient(460px circle at var(--mx, 50%) var(--my, 50%), ${glowRgba}, transparent 65%)`,
            }}
          />
        )}
        {children}
      </motion.div>
    </div>
  );
}

/**
 * 3D Perspective Depth Horizon Divider
 * Visual spatial plane separating vertical strata as the user scrolls deeper.
 */
export function DepthHorizonDivider({
  label,
  stratum,
}: {
  label: string;
  stratum: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const smoothProgress = useSpring(scrollYProgress, SPRING_CONFIG);
  const scaleX = useTransform(smoothProgress, [0.1, 0.5, 0.9], [0.65, 1, 0.8]);
  const opacity = useTransform(smoothProgress, [0, 0.4, 0.8, 1], [0.25, 0.9, 0.9, 0.25]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative py-4 sm:py-6 flex flex-col items-center justify-center overflow-hidden select-none"
    >
      <motion.div
        style={prefersReducedMotion ? undefined : { scaleX, opacity, willChange: "transform, opacity" }}
        className="w-full max-w-5xl h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />
      <div className="mt-3 flex items-center gap-3 text-[10px] font-mono-code tracking-[0.22em] text-slate-400 uppercase">
        <span>{stratum}</span>
        <span className="w-1 h-1 rounded-full bg-red-400/80" />
        <span className="text-slate-300">{label}</span>
      </div>
    </div>
  );
}
