"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Terminal as TerminalIcon,
  Volume2,
  VolumeX,
  Compass,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Zap,
  X,
} from "lucide-react";
import PixelSpaceCanvas, { TelemetrySnapshot } from "@/components/PixelSpaceCanvas";
import PlanetaryDeck from "@/components/PlanetaryDeck";
import RetroTerminal from "@/components/RetroTerminal";
import { CELESTIAL_BODIES, CelestialId } from "@/config/celestial.config";
import { portfolioConfig } from "@/config/portfolio.config";

interface ToastItem {
  id: number;
  message: string;
}

export default function Home() {
  const scrollProgressRef = useRef<number>(0);
  const mobileThrustRef = useRef<{ x: number; y: number; boost: boolean }>({
    x: 0,
    y: 0,
    boost: false,
  });
  const warpTargetRef = useRef<CelestialId | null>(null);

  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>({
    phase: "BLACK_HOLE",
    scrollProgress: 0,
    focusedBody: null,
    nearbyBody: null,
    hoveredBody: null,
    shipSpeed: 0,
  });

  const [activePlanet, setActivePlanet] = useState<CelestialId | null>(null);
  const [quickTerminalOpen, setQuickTerminalOpen] = useState(false);
  const [exploredIds, setExploredIds] = useState<Set<CelestialId>>(new Set());
  const [shardsCollected, setShardsCollected] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(0);

  // Retro WebAudio Ambient Chiptune Drone
  const [isAudioOn, setIsAudioOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const osc1Ref = useRef<OscillatorNode | null>(null);
  const osc2Ref = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const showToast = useCallback((message: string) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Track scroll progress across the 440vh cosmic descent track
  useEffect(() => {
    const handleScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const prog = maxScroll > 0 ? Math.max(0, Math.min(1, window.scrollY / maxScroll)) : 0;
      scrollProgressRef.current = prog;
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Support backtick (`) shortcut to toggle universal search terminal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "`") {
        e.preventDefault();
        setQuickTerminalOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Support hash deep links (e.g. /#projects -> AETHEL-IX, /#stack -> FORGE-IV)
  useEffect(() => {
    const hash = window.location.hash.replace("#", "").toLowerCase();
    if (!hash) return;
    const map: Record<string, CelestialId> = {
      hero: "dyson",
      dyson: "dyson",
      stack: "stack",
      projects: "enterprise",
      enterprise: "enterprise",
      nemesis: "nemesis",
      personal: "nemesis",
      cli: "terminal",
      terminal: "terminal",
      contact: "contact",
    };
    if (map[hash]) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({ top: Math.round(maxScroll * 0.55), behavior: "instant" as ScrollBehavior });
      scrollProgressRef.current = 0.55;
      setActivePlanet(map[hash]);
      setExploredIds((prev) => new Set(prev).add(map[hash]));
    }
  }, []);

  const handleSelectPlanet = useCallback(
    (id: CelestialId) => {
      setQuickTerminalOpen(false);
      setActivePlanet(id);
      setExploredIds((prev) => {
        const next = new Set(prev);
        if (!next.has(id)) {
          next.add(id);
          const body = CELESTIAL_BODIES.find((b) => b.id === id);
          if (body) showToast(`SECTOR DISCOVERED: ${body.name} (+250 XP)`);
        }
        return next;
      });
    },
    [showToast]
  );

  const handleCollectShard = useCallback(
    (total: number) => {
      setShardsCollected(total);
      showToast(`STAR SHARD COLLECTED (${total}/8) +100 XP`);
    },
    [showToast]
  );

  const handleTelemetryUpdate = useCallback((snap: TelemetrySnapshot) => {
    setTelemetry(snap);
  }, []);

  const enterSolarSystem = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: Math.round(maxScroll * CELESTIAL_BODIES[0].scrollAnchor), behavior: "smooth" });
  };

  const handleWarpFromHud = (id: CelestialId) => {
    const body = CELESTIAL_BODIES.find((b) => b.id === id);
    if (!body) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: Math.round(maxScroll * body.scrollAnchor), behavior: "smooth" });
    showToast(`SCROLLING TO ${body.sectionLabel} (${body.name})`);
  };

  const handleResumeDownload = () => {
    showToast("DOWNLOADING RESUME PACKET...");
    const link = document.createElement("a");
    link.href = "/Ishwar_Patro_Resume.pdf";
    link.download = "Ishwar_Patro_Software_Engineer_Resume.pdf";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyEmail = () => {
    navigator.clipboard.writeText(portfolioConfig.email);
    showToast("COPIED: " + portfolioConfig.email);
  };

  const toggleRetroAudio = () => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();

      if (!isAudioOn) {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 1.2);

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(220, ctx.currentTime);

        const osc1 = ctx.createOscillator();
        osc1.type = "square";
        osc1.frequency.setValueAtTime(55, ctx.currentTime);

        const osc2 = ctx.createOscillator();
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(82.41, ctx.currentTime);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc1.start();
        osc2.start();

        gainRef.current = gain;
        osc1Ref.current = osc1;
        osc2Ref.current = osc2;
        setIsAudioOn(true);
      } else {
        if (gainRef.current) {
          gainRef.current.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
          setTimeout(() => {
            osc1Ref.current?.stop();
            osc2Ref.current?.stop();
            osc1Ref.current = null;
            osc2Ref.current = null;
          }, 420);
        }
        setIsAudioOn(false);
      }
    } catch {
      // Ignore audio errors on restricted environments
    }
  };

  const totalXp = exploredIds.size * 250 + shardsCollected * 100;
  const pilotRank =
    totalXp >= 1600
      ? "SYSTEM ARCHITECT"
      : totalXp >= 900
      ? "STAR COMMANDER"
      : totalXp >= 350
      ? "NAVIGATOR"
      : "CADET";

  const isBlackHolePhase = telemetry.phase === "BLACK_HOLE" || telemetry.phase === "WORMHOLE";

  return (
    <div className="relative bg-[#04050a] text-slate-100">
      {/* 1. FULL-VIEWPORT RETRO PIXEL BLACK HOLE & DYSON SOLAR SYSTEM CANVAS */}
      <PixelSpaceCanvas
        scrollProgressRef={scrollProgressRef}
        activePlanet={activePlanet}
        exploredIds={exploredIds}
        onSelectPlanet={handleSelectPlanet}
        onCollectShard={handleCollectShard}
        onTelemetryUpdate={handleTelemetryUpdate}
        mobileThrustRef={mobileThrustRef}
        warpTargetRef={warpTargetRef}
      />

      {/* Subtle Retro CRT Scanlines */}
      <div className="crt-scanlines z-20 opacity-35" />

      {/* 2. SCROLL TRACK (560vh vertical corridor: Black Hole -> 6 Spacious Vertical Planet Stages) */}
      <div className="relative z-0 h-[560vh] w-full pointer-events-none" aria-hidden="true" />

      {/* 3. TOP RETRO COCKPIT HUD BAR */}
      <header className="fixed top-3 left-1/2 -translate-x-1/2 z-40 w-[96%] max-w-6xl pointer-events-auto">
        <div className="pixel-box bg-[#060913]/92 border-2 border-[#00f0ff]/45 px-3 sm:px-4 py-2 flex items-center justify-between gap-2 backdrop-blur-md">
          {/* Left: Pilot Identity & Phase */}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 shrink-0 bg-[#ffb000] beacon-active" />
            <div className="flex flex-col min-w-0">
              <span className="font-pixel text-[9px] sm:text-[11px] text-white truncate">
                ISHWAR_PATRO
              </span>
              <span className="font-mono-code text-[9px] sm:text-[10px] text-[#00f0ff] truncate">
                {isBlackHolePhase ? "EVENT HORIZON // SINGULARITY" : "DYSON PRIME BINARY SYSTEM"}
              </span>
            </div>
          </div>

          {/* Center: Gamified Pilot Stats (Desktop) */}
          <div className="hidden md:flex items-center gap-4 font-mono-code text-[11px]">
            <div className="px-2.5 py-1 bg-black/60 border border-white/15">
              <span className="text-slate-400">RANK: </span>
              <span className="text-[#ffb000] font-bold">{pilotRank}</span>
            </div>
            <div className="px-2.5 py-1 bg-black/60 border border-white/15">
              <span className="text-slate-400">WORLDS: </span>
              <span className="text-[#00f0ff] font-bold">
                {exploredIds.size}/{CELESTIAL_BODIES.length}
              </span>
            </div>
            <div className="px-2.5 py-1 bg-black/60 border border-white/15">
              <span className="text-slate-400">SHARDS: </span>
              <span className="text-[#39ff14] font-bold">{shardsCollected}/8</span>
            </div>
          </div>

          {/* Right: Universal Search Terminal & Retro Audio */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setQuickTerminalOpen((v) => !v)}
              className="min-h-[40px] px-2.5 sm:px-3 py-1.5 bg-[#39ff14]/15 hover:bg-[#39ff14]/30 border-2 border-[#39ff14]/70 text-[#39ff14] font-pixel text-[9px] inline-flex items-center gap-1.5 cursor-pointer"
              title="Open Universal Search Terminal (Shortcut: `)"
            >
              <TerminalIcon className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">TERMINAL</span>
            </button>
            <button
              type="button"
              onClick={toggleRetroAudio}
              className="min-h-[40px] min-w-[40px] px-2 py-1.5 bg-white/5 hover:bg-white/15 border-2 border-white/25 text-slate-200 inline-flex items-center justify-center cursor-pointer"
              title="Toggle Retro Space Synth"
            >
              {isAudioOn ? (
                <Volume2 className="w-4 h-4 text-[#39ff14]" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* 4. PHASE 1 OVERLAY: BLACK HOLE SINGULARITY INTRO (Visible when scrollProgress < 0.14) */}
      <AnimatePresence>
        {isBlackHolePhase && !activePlanet && !quickTerminalOpen && (
          <motion.div
            key="black-hole-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: Math.max(0, 1 - telemetry.scrollProgress / 0.12) }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-30 pointer-events-none flex flex-col items-center justify-between py-24 sm:py-28 px-5 text-center"
          >
            {/* Top Tag */}
            <div className="inline-flex max-w-full items-center gap-2 px-3 py-1.5 bg-[#060913]/85 border-2 border-[#ffb000]/60 text-[#ffb000] font-mono-code text-[10px] sm:text-xs">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">GARGANTUA GATEWAY // SCROLL TO DIVE INTO THE PORTFOLIO</span>
            </div>

            {/* Bottom Title & CTA */}
            <div className="space-y-4 pointer-events-auto max-w-2xl">
              <h1 className="font-pixel text-2xl sm:text-4xl md:text-5xl text-white leading-tight drop-shadow-[4px_4px_0px_#000]">
                ISHWAR PATRO
              </h1>
              <p className="font-mono-code text-xs sm:text-sm text-slate-200 bg-[#04050a]/80 px-4 py-2 border border-white/15">
                Software Engineer · Full-Stack, Flutter, Backend &amp; Autonomous AI Systems
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={enterSolarSystem}
                  className="min-h-[44px] px-5 py-2.5 bg-[#ffb000] hover:bg-[#ffc933] border-2 border-[#fff7ed] text-black font-pixel text-[10px] sm:text-[11px] inline-flex items-center gap-2 shadow-[4px_4px_0px_#000] cursor-pointer"
                >
                  <span>ENTER DYSON SYSTEM</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setQuickTerminalOpen(true)}
                  className="min-h-[44px] px-4 py-2.5 bg-[#060913]/90 hover:bg-[#39ff14]/20 border-2 border-[#39ff14]/70 text-[#39ff14] font-pixel text-[10px] inline-flex items-center gap-2 cursor-pointer"
                >
                  <TerminalIcon className="w-4 h-4" />
                  <span>SEARCH CLI</span>
                </button>
              </div>
              <div className="font-mono-code text-[10px] text-slate-400 tracking-widest uppercase animate-bounce pt-1">
                ▼ SCROLL DOWN TO PASS THE EVENT HORIZON ▼
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. PHASE 2 OVERLAY: VERTICAL CORRIDOR RECRUITER BRIEFING CARD, D-PAD & SECTION DOCK */}
      {!isBlackHolePhase && !activePlanet && (
        <>
          {/* Recruiter-Friendly Briefing Card positioned opposite the active planet! */}
          {telemetry.focusedBody && !quickTerminalOpen && (
            <div
              className={`fixed z-30 pointer-events-auto transition-all duration-200 ${
                telemetry.focusedBody.horizontalLane < 0
                  ? "left-1/2 -translate-x-1/2 bottom-[92px] w-[92%] max-w-md md:translate-x-0 md:left-auto md:right-8 lg:right-14 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:w-[390px]"
                  : "left-1/2 -translate-x-1/2 bottom-[92px] w-[92%] max-w-md md:translate-x-0 md:left-8 lg:left-14 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:w-[390px]"
              }`}
            >
              <div
                className="pixel-box bg-[#060914]/92 backdrop-blur-md border-2 p-4 sm:p-5 space-y-3"
                style={{
                  borderColor: telemetry.focusedBody.primaryColor,
                  boxShadow: `5px 5px 0px ${telemetry.focusedBody.primaryColor}55`,
                }}
              >
                <div className="flex items-center justify-between gap-2 font-mono-code text-[10px]">
                  <span
                    className="font-bold uppercase tracking-wider px-2 py-0.5 border"
                    style={{
                      color: telemetry.focusedBody.primaryColor,
                      borderColor: `${telemetry.focusedBody.primaryColor}66`,
                      backgroundColor: `${telemetry.focusedBody.primaryColor}18`,
                    }}
                  >
                    {telemetry.focusedBody.isNemesis
                      ? `↺ ${telemetry.focusedBody.name} · RETROGRADE`
                      : `${telemetry.focusedBody.code} · ${telemetry.focusedBody.name}`}
                  </span>
                  <span className="text-slate-400">
                    {exploredIds.has(telemetry.focusedBody.id) ? "✓ EXPLORED" : "CLICK TO LAND"}
                  </span>
                </div>

                <h2 className="font-pixel text-sm sm:text-base text-white leading-snug">
                  {telemetry.focusedBody.sectionLabel}
                </h2>

                <ul className="hidden sm:block space-y-1.5 font-mono-code text-xs text-slate-300">
                  {telemetry.focusedBody.recruiterHighlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span style={{ color: telemetry.focusedBody!.primaryColor }} className="font-bold">
                        ▸
                      </span>
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>

                <p className="sm:hidden font-mono-code text-[11px] text-slate-300 line-clamp-2">
                  {telemetry.focusedBody.subtitle}
                </p>

                <button
                  type="button"
                  onClick={() => handleSelectPlanet(telemetry.focusedBody!.id)}
                  className="w-full min-h-[42px] px-4 py-2 font-pixel text-[10px] text-black inline-flex items-center justify-center gap-2 border-2 border-white shadow-[3px_3px_0px_#000] cursor-pointer transition-transform active:translate-y-0.5"
                  style={{ backgroundColor: telemetry.focusedBody.primaryColor }}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>EXPLORE {telemetry.focusedBody.shortNavLabel} ▸</span>
                </button>
              </div>
            </div>
          )}

          {/* Bottom Section Quick-Jump Bar & Flight Controls */}
          <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 w-[96%] max-w-6xl pointer-events-auto">
            <div className="pixel-box bg-[#060913]/92 border-2 border-white/20 p-2 sm:p-2.5 space-y-2 backdrop-blur-md">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="font-pixel text-[8px] text-slate-400 shrink-0 px-1.5">
                  SECTIONS:
                </span>
                {CELESTIAL_BODIES.map((b) => {
                  const visited = exploredIds.has(b.id);
                  const isFocused = telemetry.focusedBody?.id === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleWarpFromHud(b.id)}
                      className={`min-h-[38px] px-2.5 sm:px-3 py-1 border-2 font-mono-code text-[11px] shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        isFocused
                          ? "bg-white text-black border-white font-bold"
                          : b.isNemesis
                          ? "bg-[#ff1e56]/15 hover:bg-[#ff1e56]/30 border-[#ff1e56]/70 text-rose-200"
                          : b.isDyson
                          ? "bg-[#ffb000]/15 hover:bg-[#ffb000]/30 border-[#ffb000]/70 text-amber-200"
                          : "bg-white/5 hover:bg-[#00f0ff]/20 border-white/20 hover:border-[#00f0ff] text-slate-100"
                      }`}
                    >
                      <span
                        className="w-2 h-2 shrink-0"
                        style={{ backgroundColor: isFocused ? "#000" : b.primaryColor }}
                      />
                      <span className="font-bold">{b.shortNavLabel}</span>
                      {visited && (
                        <span className={isFocused ? "text-emerald-700 font-bold" : "text-[#39ff14] font-bold"}>
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="hidden sm:flex items-center justify-between text-[10px] font-mono-code text-slate-400 px-1.5 pt-1 border-t border-white/10">
                <span>
                  <strong className="text-white">SCROLL</strong> MOVE BETWEEN PLANETS ·{" "}
                  <strong className="text-[#00f0ff]">WASD / ARROWS</strong> FLY SHIP ·{" "}
                  <strong className="text-[#ffb000]">CLICK PLANET / [E]</strong> LAND &amp; EXPLORE
                </span>
                <span>
                  SPEED: <strong className="text-[#39ff14]">{telemetry.shipSpeed} m/s</strong> ·{" "}
                  DEPTH: <strong className="text-white">{Math.round(telemetry.scrollProgress * 100)}%</strong>
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 6. UNIVERSAL SEARCHABLE TERMINAL DRAWER */}
      <AnimatePresence>
        {quickTerminalOpen && !activePlanet && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-x-3 sm:inset-x-auto sm:right-6 top-20 z-50 sm:w-[580px] max-w-[96vw] pointer-events-auto"
          >
            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickTerminalOpen(false)}
                aria-label="Close Terminal"
                className="absolute -top-3 -right-2 z-10 w-8 h-8 bg-[#ff1e56] border-2 border-white text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <RetroTerminal
                onWarpToPlanet={(id) => {
                  setQuickTerminalOpen(false);
                  handleSelectPlanet(id);
                }}
                exploredCount={exploredIds.size}
                shardsCollected={shardsCollected}
                compact
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 7. PLANETARY LANDING EXPLORATION DECK */}
      <AnimatePresence>
        {activePlanet && (
          <PlanetaryDeck
            planetId={activePlanet}
            onClose={() => setActivePlanet(null)}
            onSwitchPlanet={(id) => handleSelectPlanet(id)}
            onResumeDownload={handleResumeDownload}
            onCopyEmail={copyEmail}
            exploredCount={exploredIds.size}
            shardsCollected={shardsCollected}
          />
        )}
      </AnimatePresence>

      {/* 8. GAMIFIED XP / TELEMETRY TOASTS */}
      <div className="fixed bottom-24 left-4 z-50 pointer-events-none flex flex-col gap-2 items-start">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pixel-box px-3.5 py-2 bg-[#060913]/95 border-2 border-[#ffb000] text-[#ffb000] font-mono-code text-xs font-bold"
          >
            ★ {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
