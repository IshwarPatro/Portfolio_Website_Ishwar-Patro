"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Github, Linkedin, RotateCcw } from "lucide-react";
import { portfolioConfig } from "@/config/portfolio.config";

interface HeroStickerStageProps {
  onResumeDownload: () => void;
  onSayHi: () => void;
}

interface StickerDef {
  id: string;
  label: string;
  angleDeg: number;
  tilt: number;
}

const STICKERS: StickerDef[] = [
  { id: "dart", label: "Dart", angleDeg: -90, tilt: -4 },
  { id: "node", label: "Node.js", angleDeg: -54, tilt: 6 },
  { id: "python", label: "Python", angleDeg: -18, tilt: -5 },
  { id: "docker", label: "Docker", angleDeg: 18, tilt: 5 },
  { id: "firebase", label: "Firebase", angleDeg: 54, tilt: -6 },
  { id: "aws", label: "AWS", angleDeg: 90, tilt: 3 },
  { id: "next", label: "Next.js", angleDeg: 126, tilt: -5 },
  { id: "mongo", label: "MongoDB", angleDeg: 162, tilt: 6 },
  { id: "github", label: "GitHub", angleDeg: 198, tilt: -4 },
  { id: "flutter", label: "Flutter", angleDeg: 234, tilt: 5 },
];

function BrandLogoSvg({ id }: { id: string }) {
  switch (id) {
    case "flutter":
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10">
          <path d="M27.6 4L8 23.6l6.1 6.1L39.8 4H27.6z" fill="#47C5FB" />
          <path d="M27.6 22.2L17.1 32.7l6.1 6.1 4.4-4.4 12.2-12.2H27.6z" fill="#47C5FB" />
          <path d="M23.2 38.8L27.6 43.2h12.2L29.3 32.7l-6.1 6.1z" fill="#00569E" />
          <path d="M17.1 32.7l6.1 6.1 6.1-6.1-6.1-6.1-6.1 6.1z" fill="#00B5F8" />
        </svg>
      );
    case "dart":
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10">
          <path d="M11 11h18.5L40 21.5V37H21.5L11 26.5V11z" fill="#0175C2" />
          <path d="M11 11l14 14 15-3.5L29.5 11H11z" fill="#29B6F6" />
          <path d="M11 11v15.5L21.5 37H37L11 11z" fill="#13B9FD" />
          <path d="M21.5 37H37l-4-4-11.5 4z" fill="#02569B" />
        </svg>
      );
    case "node":
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10">
          <polygon points="24,4 42,14 42,34 24,44 6,34 6,14" fill="#539E43" />
          <polygon points="24,8 38,16 38,32 24,40 10,32 10,16" fill="#FFFFFF" />
          <text x="24" y="29" textAnchor="middle" fill="#3C873A" fontSize="15" fontWeight="800" fontFamily="monospace">
            JS
          </text>
        </svg>
      );
    case "python":
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10">
          <path
            d="M23.8 5c-9.3 0-8.7 4-8.7 4v4.2h8.9v1.3H11.5S5 13.8 5 23.6s5.6 9.4 5.6 9.4h3.3v-4.5s-.2-5.6 5.5-5.6h9.5s5.3.1 5.3-5.2V10.1S35 5 23.8 5zm-5.2 3a1.7 1.7 0 110 3.4 1.7 1.7 0 010-3.4z"
            fill="#3776AB"
          />
          <path
            d="M24.2 43c9.3 0 8.7-4 8.7-4v-4.2H24v-1.3h12.5s6.5.7 6.5-9.1-5.6-9.4-5.6-9.4h-3.3v4.5s.2 5.6-5.5 5.6h-9.5s-5.3-.1-5.3 5.2v7.6S13 43 24.2 43zm5.2-3a1.7 1.7 0 110-3.4 1.7 1.7 0 010 3.4z"
            fill="#FFD43B"
          />
        </svg>
      );
    case "docker":
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10">
          <g fill="#2496ED">
            <rect x="11" y="18" width="5" height="4.5" rx="0.6" />
            <rect x="17" y="18" width="5" height="4.5" rx="0.6" />
            <rect x="23" y="18" width="5" height="4.5" rx="0.6" />
            <rect x="17" y="12.5" width="5" height="4.5" rx="0.6" />
            <rect x="23" y="12.5" width="5" height="4.5" rx="0.6" />
            <rect x="29" y="18" width="5" height="4.5" rx="0.6" />
            <path d="M43.5 22.8c-1.4-.9-3.6-1-5.2-.5-.3-2-1.6-3.7-3.2-4.8l-.7-.5-.5.7c-1 1.5-1.3 4-.4 5.8-.7.4-2.1.9-4 .9H6.2c-.5 3.3.1 7.6 2.8 10.6 2.5 2.8 6.3 4.2 11.4 4.2 10.8 0 18.8-5 22.5-14 1.5.1 4.6 0 6.2-3l.4-.7-.6-.4-5.4 1.7z" />
          </g>
          <circle cx="15" cy="31" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case "firebase":
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10">
          <path d="M11 35L16.5 7.5c.3-1.4 2.2-1.7 2.9-.5L25 17.5 11 35z" fill="#FFA000" />
          <path d="M11 35l19-18.5 4.8-4.7c1-1 2.7-.4 2.9 1L41 35 26 43.5c-.9.5-2.1.5-3 0L11 35z" fill="#FFCA28" />
          <path d="M11 35l14-17.5L19.4 7c-.7-1.2-2.6-.9-2.9.5L11 35z" fill="#F57C00" />
        </svg>
      );
    case "aws":
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10">
          <text x="24" y="25" textAnchor="middle" fill="#232F3E" fontSize="14.5" fontWeight="800" fontFamily="sans-serif">
            aws
          </text>
          <path
            d="M10 30.5 Q24 38 38 30.5"
            fill="none"
            stroke="#FF9900"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M35 28.5 L39.5 30 L37.5 34.5" fill="none" stroke="#FF9900" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "next":
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10">
          <circle cx="24" cy="24" r="20" fill="#09090B" />
          <path d="M17 33V15h3l13 18h-3.4L20 19.6V33h-3z" fill="#FFFFFF" />
          <rect x="29.5" y="15" width="2.8" height="12" fill="#FFFFFF" />
        </svg>
      );
    case "mongo":
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10">
          <path
            d="M24 5C19 12.5 14.5 18.8 14.5 26.8c0 6.5 4.2 11.4 8.5 13.4l1 3.8 1.2-3.8c4.3-2 8.3-6.9 8.3-13.4C33.5 18.8 29 12.5 24 5z"
            fill="#47A248"
          />
          <path d="M24 5v35.2c4.3-2 8.3-6.9 8.3-13.4C32.3 18.8 29 12.5 24 5z" fill="#3F9142" />
          <path d="M24 14v29" stroke="#C8E6C9" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "github":
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10">
          <circle cx="24" cy="24" r="20" fill="#181717" />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M24 11c-7.2 0-13 5.8-13 13 0 5.7 3.7 10.6 8.9 12.3.6.1.9-.3.9-.6v-2.2c-3.6.8-4.4-1.7-4.4-1.7-.6-1.5-1.4-1.9-1.4-1.9-1.2-.8.1-.8.1-.8 1.3.1 2 1.3 2 1.3 1.2 2 3 1.4 3.8 1.1.1-.8.5-1.4.8-1.7-2.9-.3-5.9-1.4-5.9-6.4 0-1.4.5-2.6 1.3-3.5-.1-.3-.6-1.7.1-3.4 0 0 1.1-.3 3.6 1.3 1-.3 2.1-.4 3.2-.4s2.2.1 3.2.4c2.5-1.7 3.6-1.3 3.6-1.3.7 1.8.3 3.1.1 3.4.8.9 1.3 2.1 1.3 3.5 0 5-3 6.1-5.9 6.4.5.4.9 1.2.9 2.4v3.6c0 .4.2.8.9.6 5.2-1.7 8.9-6.6 8.9-12.3 0-7.2-5.8-13-13-13z"
            fill="#FFFFFF"
          />
        </svg>
      );
    default:
      return null;
  }
}

const MOODS = ["idle", "happy", "wink", "love", "sleepy", "curious"] as const;
type BotMood = (typeof MOODS)[number];

export default function HeroStickerStage({
  onResumeDownload,
  onSayHi,
}: HeroStickerStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [blinking, setBlinking] = useState(false);
  const [mood, setMood] = useState<BotMood>("idle");
  const [avatarWaving, setAvatarWaving] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [offsets, setOffsets] = useState<Record<string, { x: number; y: number }>>({});
  const dragStartRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  // Shuffle-bag mood cycle every ~4.2s (like yl0.me's MoodMachine!)
  useEffect(() => {
    const moodTimer = setInterval(() => {
      setMood((prev) => {
        const pool = MOODS.filter((m) => m !== prev);
        return pool[Math.floor(Math.random() * pool.length)];
      });
    }, 4200);
    return () => clearInterval(moodTimer);
  }, []);

  const fullText =
    "Hey there, I'm Ishwar Patro!\nSoftware Engineer building production\nFlutter apps, Node.js backends & AI agents.";
  const [typedCount, setTypedCount] = useState(fullText.length);

  useEffect(() => {
    setTypedCount(0);
    let idx = 0;
    const timer = setInterval(() => {
      idx += 2;
      setTypedCount(Math.min(idx, fullText.length));
      if (idx >= fullText.length) clearInterval(timer);
    }, 20);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 140);
    }, 4000);
    return () => clearInterval(blinkInterval);
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.56;
      const cy = rect.top + rect.height * 0.48;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 200));
      setEyeOffset({ x: Math.round(dx * 5), y: Math.round(dy * 4) });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  const handleStickerPointerDown = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const cur = offsets[id] || { x: 0, y: 0 };
    dragStartRef.current = { id, startX: e.clientX, startY: e.clientY, origX: cur.x, origY: cur.y };
    setDraggingId(id);
  };

  const handleStickerPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragStartRef.current;
    if (!d) return;
    setOffsets((prev) => ({
      ...prev,
      [d.id]: { x: d.origX + (e.clientX - d.startX), y: d.origY + (e.clientY - d.startY) },
    }));
  };

  const handleStickerPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStartRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      dragStartRef.current = null;
      setDraggingId(null);
    }
  };

  const hasMovedAny = Object.values(offsets).some((o) => Math.abs(o.x) > 4 || Math.abs(o.y) > 4);

  const visibleText = fullText.slice(0, typedCount);
  const nameToken = "Ishwar Patro";
  const nameStart = fullText.indexOf(nameToken);
  const beforeName = visibleText.slice(0, Math.min(visibleText.length, nameStart));
  const insideName =
    visibleText.length > nameStart
      ? visibleText.slice(nameStart, Math.min(visibleText.length, nameStart + nameToken.length))
      : "";
  const afterName =
    visibleText.length > nameStart + nameToken.length
      ? visibleText.slice(nameStart + nameToken.length)
      : "";

  return (
    <section
      id="top"
      ref={stageRef}
      className="relative max-w-5xl mx-auto px-5 sm:px-8 pt-24 pb-8"
    >
      {/* Mockup-Matched Split Layout: Left Polaroid + 3-Line Bio | Right Sticker Ring + 8-Bit Pixel Eyes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-4 min-h-[520px]">
        {/* Left Column: Taped Polaroid directly above 3-Line Monospace Bio & CTAs */}
        <div className="lg:col-span-5 flex flex-col items-start gap-8">
          {/* 16-Bit Pixel-Art Comic Book Panel */}
          <button
            type="button"
            onMouseEnter={() => setAvatarWaving(true)}
            onMouseLeave={() => setAvatarWaving(false)}
            onClick={() => setAvatarWaving((w) => !w)}
            aria-label="Interact with Ishwar's comic panel"
            title="Hover or click!"
            className="relative -rotate-2 hover:rotate-0 transition-transform duration-300 ml-1 cursor-pointer text-left focus:outline-none group"
          >
            {/* Outer Heavy Ink Comic Panel Frame (0px corners, hard 6px pixel shadow) */}
            <div className="relative w-52 sm:w-56 bg-[#E6F4FA] border-[3px] border-[#151922] shadow-[6px_6px_0_#151922] overflow-hidden">
              {/* Classic Comic Narrative Caption Box (Top-Left) */}
              <div className="absolute top-0 left-0 z-20 px-2 py-1 bg-[#FDE68A] border-r-2 border-b-2 border-[#151922] font-pixel text-[7.5px] text-[#151922] tracking-wider">
                ISHWAR.DEV
              </div>

              {/* Issue Badge (Top-Right) */}
              <div className="absolute top-1.5 right-2 z-20 font-pixel text-[7px] text-[#0E7490] opacity-85">
                #01
              </div>

              {/* Pixel Comic Speech Bubble on Hover / Click */}
              {avatarWaving && (
                <div className="absolute top-8 right-2.5 z-20">
                  <div className="relative px-2 py-1 bg-white border-2 border-[#151922] shadow-[2px_2px_0_#151922] font-pixel text-[7.5px] text-[#151922] whitespace-nowrap">
                    HEY!
                    {/* Pixel speech tail */}
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1.5 left-2 w-2 h-2 bg-white border-r-2 border-b-2 border-[#151922] rotate-45"
                    />
                  </div>
                </div>
              )}

              {/* Comic Panel Artwork Stage */}
              <div className="relative h-52 sm:h-56 w-full flex items-end justify-center overflow-hidden">
                {/* Comic Halftone Dot Sky Background */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 opacity-35"
                  style={{
                    backgroundImage: "radial-gradient(#0E7490 1px, transparent 1px)",
                    backgroundSize: "6px 6px",
                    maskImage: "linear-gradient(to bottom, black 0%, transparent 72%)",
                    WebkitMaskImage: "linear-gradient(to bottom, black 0%, transparent 72%)",
                  }}
                />

                {/* Drifting 16-Bit Pixel Clouds */}
                <svg
                  aria-hidden="true"
                  width="36"
                  height="16"
                  viewBox="0 0 12 5"
                  shapeRendering="crispEdges"
                  className="anim-gull-fly absolute top-8 left-4 opacity-90 pointer-events-none"
                >
                  <rect x="3" y="1" width="5" height="1" fill="#FFFFFF" />
                  <rect x="2" y="2" width="8" height="2" fill="#FFFFFF" />
                  <rect x="1" y="3" width="10" height="1" fill="#E0F2FE" />
                </svg>
                <svg
                  aria-hidden="true"
                  width="28"
                  height="12"
                  viewBox="0 0 10 4"
                  shapeRendering="crispEdges"
                  className="anim-gull-fly-2 absolute top-11 right-5 opacity-80 pointer-events-none"
                >
                  <rect x="2" y="1" width="5" height="1" fill="#FFFFFF" />
                  <rect x="1" y="2" width="8" height="2" fill="#FFFFFF" />
                </svg>

                {/* Distant Pixel Ocean Horizon & Deck Floor Inside Comic Panel */}
                <div
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-0 h-11 bg-[#7DD3FC]/55 border-t-2 border-[#151922]"
                >
                  {/* Pixel wave highlights */}
                  <div className="mt-1.5 flex justify-around opacity-70">
                    <span className="w-5 h-0.5 bg-white block" />
                    <span className="w-4 h-0.5 bg-white block" />
                    <span className="w-6 h-0.5 bg-white block" />
                  </div>
                  {/* Wooden pier / deck foreground strip */}
                  <div className="absolute bottom-0 inset-x-0 h-5 bg-[#E6D7B8] border-t-2 border-[#151922]" />
                </div>

                {/* Unified 16-Bit Pixel Avatar Sprite */}
                <img
                  src="/pixel-avatar.png"
                  alt="Ishwar Patro 16-bit pixel avatar"
                  draggable={false}
                  className={`relative z-10 h-40 sm:h-44 w-auto mb-1.5 pixel-art select-none transition-transform duration-300 ${
                    avatarWaving ? "-translate-y-1.5 scale-105" : "anim-ship-bob"
                  }`}
                />
              </div>

              {/* Bottom Comic Panel Caption Strip */}
              <div className="px-3 py-1.5 bg-[#FFFDF7] border-t-[2.5px] border-[#151922] flex items-center justify-between">
                <span className="font-pixel text-[7.5px] text-[#151922] tracking-wider">
                  {avatarWaving ? "READY TO BUILD!" : "ISHWAR PATRO"}
                </span>
                <span className="font-mono-code text-[9px] text-[#0E7490] font-semibold">
                  SDE
                </span>
              </div>
            </div>
          </button>

          {/* Crisp 3-Line Monospace Bio + Actions */}
          <div className="space-y-4">
            <p className="font-mono-code text-sm leading-relaxed text-[var(--desk-body)] whitespace-pre-line min-h-[4.2rem]">
              {beforeName}
              <span className="font-semibold text-[var(--desk-accent)]">{insideName}</span>
              {afterName}
              <span className="inline-block w-2 h-4 ml-0.5 align-middle bg-[var(--desk-accent)] animate-pulse" />
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSayHi}
                className="px-5 py-2 rounded-full bg-[#09090B] text-white font-mono-code text-xs font-medium hover:bg-[#0E7490] transition-colors cursor-pointer shadow-sm"
              >
                Say hi
              </button>
              <button
                type="button"
                onClick={onResumeDownload}
                className="inline-flex items-center gap-1.5 font-mono-code text-xs text-[var(--desk-ink)] underline decoration-[var(--desk-border)] underline-offset-4 hover:text-[var(--desk-accent)] hover:decoration-[var(--desk-accent)] transition-colors cursor-pointer"
              >
                <span>Resume</span>
                <Download className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-center gap-3 pl-1 text-[var(--desk-muted)]">
                <a
                  href={portfolioConfig.socialLinks.github}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  className="hover:text-[var(--desk-ink)] transition-colors"
                >
                  <Github className="w-4 h-4" />
                </a>
                <a
                  href={portfolioConfig.socialLinks.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="hover:text-[var(--desk-ink)] transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Authentic 8-Bit Stepped Pixel Eyes + 10 Real Brand Logo Die-Cut Stickers */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center relative min-h-[380px] sm:min-h-[410px]">
          {/* Authentic 8-Bit Multi-Mood Pixel Eyes (Shuffle-Bag Moods + Cursor Gaze + Magnetic Drift!) */}
          <div
            aria-hidden="true"
            style={{
              transform: `translate(${eyeOffset.x * 1.4}px, ${eyeOffset.y * 1.2}px)`,
            }}
            className="relative z-10 flex flex-col items-center gap-2 select-none pointer-events-none transition-transform duration-150 ease-out"
          >
            <div className="flex items-center gap-3">
              {[0, 1].map((eye) => {
                const activeMood = draggingId ? "happy" : mood;
                const isWinkRight = activeMood === "wink" && eye === 1;
                return (
                  <svg key={eye} width="38" height="52" viewBox="0 0 19 26" className="drop-shadow-xs">
                    <path
                      d="M5 0h9v2h2v2h2v3h1v12h-1v3h-2v2h-2v2H5v-2H3v-2H1v-3H0V7h1V4h2V2h2V0z"
                      fill="#151922"
                    />
                    <path
                      d="M5 2h9v2h2v3h1v12h-1v3h-2v2H5v-2H3v-3H2V7h1V4h2V2z"
                      fill="#FFFFFF"
                    />
                    {blinking || isWinkRight ? (
                      <rect x="4" y="12" width="11" height="2" fill="#151922" />
                    ) : activeMood === "happy" ? (
                      <path d="M5 14h2v-2h2v-2h1v2h2v2h2v2h-2v-2h-2v-2H9v2H7v2H5v-2z" fill="#0E7490" />
                    ) : activeMood === "love" ? (
                      <path
                        d="M6 9h2v2h3V9h2v2h1v3h-1v2h-2v2H8v-2H6v-2H5v-3h1V9z"
                        fill="#EC4899"
                      />
                    ) : activeMood === "sleepy" ? (
                      <>
                        <rect x="3" y="4" width="13" height="8" fill="#E2E8F0" />
                        <rect x="3" y="12" width="13" height="2" fill="#151922" />
                        <rect x="7" y="14" width="5" height="5" fill="#151922" />
                      </>
                    ) : (
                      <g
                        transform={`translate(${Math.round(
                          eyeOffset.x * 0.55 + (activeMood === "curious" ? 1 : 0)
                        )}, ${Math.round(eyeOffset.y * 0.55)})`}
                      >
                        <rect x="6" y="8" width="7" height="10" fill="#151922" />
                        <rect x="7" y="9" width="2" height="2" fill="#FFFFFF" />
                      </g>
                    )}
                  </svg>
                );
              })}
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#09090B]/90 text-white font-mono-code text-[9px] tracking-wide">
              bot: {draggingId ? "excited!" : mood}
            </span>
          </div>

          {/* 10 Real Brand Logo Glossy Die-Cut Stickers */}
          {STICKERS.map((s) => {
            const rad = (s.angleDeg * Math.PI) / 180;
            const radiusX = 144;
            const radiusY = 132;
            const baseX = Math.round(Math.cos(rad) * radiusX);
            const baseY = Math.round(Math.sin(rad) * radiusY);
            const off = offsets[s.id] || { x: 0, y: 0 };
            const isDragging = draggingId === s.id;

            return (
              <button
                key={s.id}
                type="button"
                aria-label={s.label}
                title={`${s.label} — drag me or double-click to snap back`}
                onPointerDown={(e) => handleStickerPointerDown(e, s.id)}
                onPointerMove={handleStickerPointerMove}
                onPointerUp={handleStickerPointerUp}
                onDoubleClick={() =>
                  setOffsets((prev) => ({ ...prev, [s.id]: { x: 0, y: 0 } }))
                }
                style={{
                  transform: `translate(${baseX + off.x}px, ${baseY + off.y}px) rotate(${
                    isDragging ? 0 : s.tilt
                  }deg) scale(${isDragging ? 1.16 : 1})`,
                }}
                className={`absolute top-1/2 left-1/2 -ml-7 -mt-7 w-14 h-14 rounded-2xl bg-white p-1.5 border-2 border-white shadow-[0_6px_18px_rgba(15,23,42,0.14)] flex items-center justify-center select-none touch-none transition-shadow ${
                  isDragging
                    ? "z-30 cursor-grabbing shadow-[0_14px_30px_rgba(15,23,42,0.25)]"
                    : "z-20 cursor-grab hover:shadow-[0_10px_24px_rgba(15,23,42,0.19)]"
                }`}
              >
                <BrandLogoSvg id={s.id} />
              </button>
            );
          })}

          {/* Handwritten "Drag the stickers" Curved Arrow Callout */}
          <div className="hidden sm:flex items-center gap-1.5 absolute bottom-5 right-6 pointer-events-none select-none text-[var(--desk-body)]">
            <svg width="36" height="30" viewBox="0 0 36 30" fill="none" className="-mt-5">
              <path
                d="M32 26 C18 24, 10 16, 6 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeDasharray="3 3"
                strokeLinecap="round"
              />
              <path
                d="M2 9 L6 3 L12 7"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-caveat text-lg leading-none -rotate-3">Drag the stickers</span>
          </div>

          {hasMovedAny && (
            <button
              type="button"
              onClick={() => setOffsets({})}
              className="absolute bottom-0 right-6 inline-flex items-center gap-1 text-[11px] font-mono-code text-[var(--desk-muted)] hover:text-[var(--desk-accent)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>reset stickers</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
