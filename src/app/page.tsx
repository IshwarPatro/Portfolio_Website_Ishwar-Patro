"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Copy, Github, Linkedin, Mail, MapPin, X } from "lucide-react";
import DeskNotchNav from "@/components/desk/DeskNotchNav";
import HeroStickerStage from "@/components/desk/HeroStickerStage";
import FlagshipProjectsGrid from "@/components/desk/FlagshipProjectsGrid";
import SubmarineScrollTrail from "@/components/desk/SubmarineScrollTrail";
import { PixelShoreHorizon } from "@/components/desk/PixelOceanSprites";
import {
  PixelAegisWarship,
  PixelAtreidesFrigate,
  PixelCommercialJumpShip,
  PixelDuneDivider,
  PixelEndurance,
  PixelGargantua,
  PixelGuildHeighliner,
  PixelGuildSphere,
  PixelHarkonnenCruiser,
  PixelHeavyShuttle,
  PixelInterstellarConsole,
  PixelInvictusRingShip,
  PixelJumpShip,
  PixelPrimeRadiant,
  PixelRavenCruiser,
  PixelRubiconJumpShip,
  PixelSardaukarTroopship,
  PixelSlowship,
  PixelTARS,
  PixelVaultMonolith,
} from "@/components/desk/PixelRealmSprites";
import { SlideBoxHeading } from "@/components/desk/PirateScrollMap";
import MatrixTerminalOverlay from "@/components/desk/MatrixTerminalOverlay";
import SingularityOverlay, { SingularityPhase } from "@/components/desk/SingularityOverlay";
import InvictusGameModal from "@/components/desk/InvictusGameModal";
import ContactForm from "@/components/ContactForm";
import { portfolioConfig } from "@/config/portfolio.config";

const COMPACT_EXPERIENCE = [
  {
    year: "2026",
    now: true,
    company: "Hash Connect Integrated Services",
    role: "Software Engineer / Flutter & Backend",
    location: "Bangalore, India",
    period: "Mar 2026 – Present",
    bullets: [
      "Shipped production Flutter mobile, web & Windows MSIX apps for Dell, Lenovo, Acer & Achivr.",
      "Built high-throughput Node.js Shopify GraphQL/REST bridge with verified HMAC webhooks for her.store.",
      "Led Flutter 3.47.7, Gradle, AGP & Kotlin migrations alongside Docker web builds and Jenkins CI/CD.",
    ],
  },
  {
    year: "2022",
    now: false,
    company: "SMBXL Pvt Ltd",
    role: "Software Engineer",
    location: "Hyderabad, India",
    period: "Jun 2022 – Jun 2025",
    bullets: [
      "Built Numaish Exhibition mobile commerce app with stall directories, payments & push notifications.",
      "Architected FamilyCentral, an offline-first encrypted family-office document vault.",
      "Developed Python, OpenCV & dlib computer-vision prototypes for automated identity verification.",
    ],
  },
];

export default function Home() {
  const prefersReducedMotion = useReducedMotion();
  const [darkMode, setDarkMode] = useState(false);
  const [blueprintMode, setBlueprintMode] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [matrixOrigin, setMatrixOrigin] = useState({ x: 640, y: 32 });
  const [invictusOpen, setInvictusOpen] = useState(false);
  const [invictusOrigin, setInvictusOrigin] = useState({ x: 640, y: 360 });
  const [singularityPhase, setSingularityPhase] = useState<SingularityPhase>("idle");
  const [collapseOriginY, setCollapseOriginY] = useState("88%");
  const [realmWhisper, setRealmWhisper] = useState<string | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const triggerBlackHoleCollapse = () => {
    setCollapseOriginY(`${Math.round(window.scrollY + window.innerHeight * 0.5)}px`);
    setSingularityPhase("collapsing");
    setTimeout(() => {
      setSingularityPhase("whitehole");
    }, 4700);
  };

  const triggerWhiteHoleBigBang = () => {
    setSingularityPhase("bigbang");
    setTimeout(() => {
      setSingularityPhase("idle");
      triggerWhisper("BIG BANG COMPLETE · UNIVERSE RESTORED!");
    }, 1750);
  };

  const openMatrixTerminal = (e?: React.MouseEvent<HTMLButtonElement>) => {
    if (e) {
      setMatrixOrigin({ x: Math.round(e.clientX), y: Math.round(e.clientY) });
    } else {
      setMatrixOrigin({ x: Math.round(window.innerWidth / 2), y: Math.round(window.innerHeight / 2) });
    }
    setTerminalOpen(true);
  };

  const openInvictusGame = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setInvictusOrigin({
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
    setInvictusOpen(true);
  };

  const triggerWhisper = (msg: string) => {
    setRealmWhisper(msg);
    setTimeout(() => setRealmWhisper((prev) => (prev === msg ? null : prev)), 2600);
  };

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.dataset.blueprint = blueprintMode ? "true" : "false";
  }, [blueprintMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTerminalOpen(false);
        setContactOpen(false);
        setInvictusOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Circle-Pop View Transition for Dark/Light Mode Toggle
  const handleToggleDarkMode = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = !darkMode;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    if (!doc.startViewTransition || prefersReducedMotion) {
      setDarkMode(next);
      return;
    }
    const x = e.clientX;
    const y = e.clientY;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    const transition = doc.startViewTransition(() => {
      setDarkMode(next);
    });
    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 420,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    });
  };

  const handleResumeDownload = () => {
    const link = document.createElement("a");
    link.href = "/Ishwar_Patro_Resume.pdf";
    link.download = "Ishwar_Patro_Software_Engineer_Resume.pdf";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(portfolioConfig.email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      data-singularity={singularityPhase}
      className={`relative min-h-screen transition-colors duration-300 ${
        singularityPhase !== "idle"
          ? "bg-[#02040B] text-white"
          : "bg-[var(--desk-bg)] text-[var(--desk-ink)]"
      }`}
    >
      {/* Top Editorial Nav + Slide-Down Curtain Menu + Matrix Pill */}
      <DeskNotchNav
        darkMode={darkMode}
        blueprintMode={blueprintMode}
        onToggleDarkMode={handleToggleDarkMode}
        onToggleBlueprint={() => setBlueprintMode((b) => !b)}
        onOpenTerminal={openMatrixTerminal}
        onResumeDownload={handleResumeDownload}
      />

      {/* Morphing Multi-Realm Zig-Zag Explorer */}
      <SubmarineScrollTrail />

      {/* Subtle Floating Easter-Egg Toast when clicking Prime Radiant / Gargantua */}
      <AnimatePresence>
        {realmWhisper && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 bg-[#151922] text-[#FDE68A] border-2 border-[#FDE68A]/60 font-pixel text-[8px] shadow-[4px_4px_0_rgba(0,0,0,0.4)] whitespace-nowrap"
          >
            {realmWhisper}
          </motion.div>
        )}
      </AnimatePresence>

      <main
        className="singularity-main relative z-10"
        style={{
          transformOrigin: `50% ${collapseOriginY}`,
          ...(singularityPhase === "whitehole"
            ? { transform: "scale(0)", opacity: 0, transition: "none" }
            : singularityPhase === "bigbang"
            ? { transform: "scale(0.97)", opacity: 0.85, outline: "1px dashed #38BDF8", transition: "all 0.9s ease-out" }
            : {}),
        }}
      >
        {/* ================= REALM 1: CALADAN OCEAN TERRAIN (Hero + Living Shore) ================= */}
        <div className="terrain-caladan transition-colors duration-300">
          <HeroStickerStage
            onResumeDownload={handleResumeDownload}
            onSayHi={() => setContactOpen(true)}
          />
          <PixelShoreHorizon />
        </div>

        {/* ================= REALM 2: ARRAKIS / DUNE DESERT TERRAIN (Projects) ================= */}
        <div className="terrain-arrakis relative overflow-hidden transition-colors duration-300">
          {/* Arrakis Orbital & Atmospheric Armada along outer left/right desert flanks */}
          {/* Left Upper: Spacing Guild Heighliner */}
          <button
            type="button"
            onClick={() => triggerWhisper("SPACING GUILD HEIGHLINER · FOLDSPACE IN ORBIT")}
            aria-label="Inspect Guild Heighliner"
            className="hidden min-[1220px]:flex flex-col items-center absolute top-44 left-2 z-10 cursor-pointer select-none focus:outline-none group opacity-95"
          >
            <div className="anim-shuttle-glide group-hover:scale-105 transition-transform">
              <PixelGuildHeighliner pixelSize={2.3} />
            </div>
            <span className="font-caveat text-xs text-[#78350F] mt-0.5">guild heighliner</span>
          </button>

          {/* Left Mid: Atreides Frigate */}
          <div
            aria-hidden="true"
            className="hidden min-[1220px]:flex flex-col items-center absolute top-[48%] left-6 pointer-events-none select-none opacity-95"
          >
            <div className="anim-jumpship-drift" style={{ animationDelay: "1.1s" }}>
              <PixelAtreidesFrigate pixelSize={2.3} />
            </div>
            <span className="font-caveat text-xs text-[#78350F] mt-0.5">atreides frigate</span>
          </div>

          {/* Left Lower: Imperial Herald Sphere */}
          <div
            aria-hidden="true"
            className="hidden min-[1220px]:flex flex-col items-center absolute bottom-44 left-6 pointer-events-none select-none opacity-95"
          >
            <div className="anim-radiant-float" style={{ animationDelay: "0.8s" }}>
              <PixelGuildSphere pixelSize={2.3} />
            </div>
            <span className="font-caveat text-xs text-[#78350F] mt-0.5">herald sphere</span>
          </div>

          {/* Right Upper: Harkonnen Cruiser */}
          <div
            aria-hidden="true"
            className="hidden min-[1220px]:flex flex-col items-center absolute top-44 right-4 pointer-events-none select-none opacity-95"
          >
            <div className="anim-jumpship-drift" style={{ animationDelay: "1.9s" }}>
              <PixelHarkonnenCruiser pixelSize={2.4} />
            </div>
            <span className="font-caveat text-xs text-[#78350F] mt-0.5">harkonnen cruiser</span>
          </div>

          {/* Right Lower: Sardaukar Troopship */}
          <div
            aria-hidden="true"
            className="hidden min-[1220px]:flex flex-col items-center absolute bottom-44 right-6 pointer-events-none select-none opacity-95"
          >
            <div className="anim-shuttle-glide" style={{ animationDelay: "2.4s" }}>
              <PixelSardaukarTroopship pixelSize={2.4} />
            </div>
            <span className="font-caveat text-xs text-[#78350F] mt-0.5">sardaukar</span>
          </div>

          <FlagshipProjectsGrid />
          <PixelDuneDivider />
        </div>

        {/* ================= REALM 3: PURE FOUNDATION BYZANTINE-GOLD SPACE (Experience) ================= */}
        <div className="terrain-foundation relative overflow-hidden transition-colors duration-300">
        {/* Subtle Golden Psychohistory Concentric Astrolabe Mural Lines Behind Content */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 560"
          fill="none"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.13]"
        >
          <circle cx="600" cy="280" r="240" stroke="#F5C451" strokeWidth="1" strokeDasharray="6 6" />
          <circle cx="600" cy="280" r="360" stroke="#F5C451" strokeWidth="1" strokeDasharray="3 8" />
          <circle cx="600" cy="280" r="490" stroke="#2DD4BF" strokeWidth="0.9" strokeDasharray="8 10" />
          <line x1="0" y1="280" x2="1200" y2="280" stroke="#F5C451" strokeWidth="0.6" strokeDasharray="4 8" />
          <line x1="600" y1="0" x2="600" y2="560" stroke="#F5C451" strokeWidth="0.6" strokeDasharray="4 8" />
        </svg>

        {/* FULL-BLEED FOUNDATION ARMADA CORRIDORS (separated ships outside max-w-3xl text column!) */}
        {/* Right Orbital Corridor Top-Mid: INVICTUS (1000m 3-ring spherical gimbal ship — click to zoom & play!) */}
        <button
          type="button"
          onClick={openInvictusGame}
          aria-label="Inspect Invictus Ring Ship"
          title="Click Invictus to enter mini-game & find the Prime Radiant!"
          className="hidden lg:flex flex-col items-center absolute top-24 right-4 lg:right-8 z-10 cursor-pointer select-none focus:outline-none group"
        >
          <div className="anim-invictus-zigzag group-hover:scale-110 transition-transform">
            <PixelInvictusRingShip size={156} />
            <span className="block text-center font-caveat text-xs text-amber-200/90 mt-0.5 group-hover:text-sky-300">
              invictus · click to play!
            </span>
          </div>
        </button>

        {/* Left Orbital Corridor 1 (Upper): Imperial Heavy Shuttle */}
        <div
          aria-hidden="true"
          className="hidden min-[1140px]:flex flex-col items-center absolute top-14 left-6 pointer-events-none select-none opacity-90"
        >
          <div className="anim-shuttle-glide">
            <PixelHeavyShuttle pixelSize={2.2} />
          </div>
          <span className="font-caveat text-xs text-slate-300/80 mt-0.5">heavy shuttle</span>
        </div>

        {/* Left Orbital Corridor 2 (Upper-Mid): Commercial Jumpship */}
        <div
          aria-hidden="true"
          className="hidden min-[1140px]:flex flex-col items-center absolute top-44 left-12 pointer-events-none select-none opacity-95"
        >
          <div className="anim-jumpship-drift" style={{ animationDelay: "1.4s" }}>
            <PixelCommercialJumpShip pixelSize={2.3} />
          </div>
          <span className="font-caveat text-xs text-sky-300/80 mt-0.5">commercial jumpship</span>
        </div>

        {/* Left Orbital Corridor 3 (Mid): Imperative Class Slowship */}
        <div
          aria-hidden="true"
          className="hidden min-[1140px]:flex flex-col items-center absolute top-[56%] left-5 pointer-events-none select-none opacity-95"
        >
          <div className="anim-slowship-cruise flex flex-col items-center">
            <PixelSlowship pixelSize={2.4} />
            <span className="font-caveat text-xs text-teal-300/85 mt-0.5">imperative slowship</span>
          </div>
        </div>

        {/* Left Orbital Corridor 4 (Lower): Imperial Jumpship Rubicon */}
        <div
          aria-hidden="true"
          className="hidden min-[1140px]:flex flex-col items-center absolute bottom-16 left-10 pointer-events-none select-none opacity-95"
        >
          <div className="anim-jumpship-drift" style={{ animationDelay: "2.8s" }}>
            <PixelRubiconJumpShip pixelSize={2.4} />
          </div>
          <span className="font-caveat text-xs text-amber-200/80 mt-0.5">rubicon jumpship</span>
        </div>

        {/* Right Orbital Corridor Lower-Mid: Aegis Type Warship (positioned clear between text column and scroll trail) */}
        <div
          aria-hidden="true"
          className="hidden min-[1140px]:flex flex-col items-center absolute bottom-32 right-[13%] pointer-events-none select-none opacity-95"
        >
          <div className="anim-jumpship-drift" style={{ animationDelay: "2.1s" }}>
            <PixelAegisWarship pixelSize={2.4} />
          </div>
          <span className="font-caveat text-xs text-slate-300/80 mt-0.5">aegis warship</span>
        </div>

        {/* Right Orbital Corridor Bottom: Raven Lance Cruiser */}
        <div
          aria-hidden="true"
          className="hidden min-[1140px]:flex flex-col items-center absolute bottom-8 right-12 pointer-events-none select-none opacity-95"
        >
          <div className="anim-raven-cruise flex flex-col items-center">
            <PixelRavenCruiser pixelSize={2.2} />
            <span className="font-caveat text-xs text-amber-200/75 mt-0.5">raven</span>
          </div>
        </div>

        <section id="experience" className="relative max-w-3xl mx-auto px-5 sm:px-8 py-20 sm:py-24 scroll-mt-20">
          {/* 1. Foundation: Prime Radiant alone on Top-Left (slow golden precession) */}
          <button
            type="button"
            onClick={() => triggerWhisper("PRIME RADIANT: PSYCHOHISTORY PREDICTS -> HIRE ISHWAR")}
            aria-label="Inspect Prime Radiant"
            className="hidden lg:flex flex-col items-center absolute top-10 left-4 cursor-pointer select-none opacity-95 focus:outline-none group"
          >
            <div className="relative anim-radiant-float group-hover:scale-110 transition-transform">
              <span className="anim-angler-glow absolute inset-2 rounded-full bg-amber-300/30 pointer-events-none" />
              <PixelPrimeRadiant pixelSize={2.7} />
            </div>
            <span className="font-caveat text-xs text-amber-200/80 mt-1">prime radiant</span>
          </button>

          {/* 2. Foundation: Detailed Imperial Jumpship on Top-Right (new reference model!) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col items-center absolute top-6 right-4 pointer-events-none select-none opacity-95"
          >
            <div className="anim-jumpship-drift">
              <PixelJumpShip pixelSize={2.8} />
            </div>
            <span className="font-caveat text-xs text-sky-300/85 mt-1">imperial jumpship</span>
          </div>

          {/* 3. Foundation: Floating Terminus Vault separated down on Bottom-Left */}
          <button
            type="button"
            onClick={() => triggerWhisper("THE VAULT: SELDON CRISIS SOLVED")}
            aria-label="Inspect Terminus Vault"
            className="hidden lg:flex flex-col items-center absolute bottom-8 left-4 cursor-pointer select-none opacity-95 focus:outline-none group"
          >
            <PixelVaultMonolith pixelSize={2.4} className="group-hover:scale-105 transition-transform" />
            <span className="font-caveat text-xs text-amber-200/80 mt-1">the vault</span>
          </button>

          <div className="text-center mb-14 space-y-1.5">
            <p className="font-hand text-2xl sm:text-3xl text-[var(--desk-ink)]">
              <SlideBoxHeading barColor="#0E7490">
                Places I&apos;ve built &amp; shipped software.
              </SlideBoxHeading>
            </p>
            <p className="font-mono-code text-xs text-[var(--desk-muted)]">
              3+ years · production engineering
            </p>
          </div>

          <div className="divide-y divide-dashed divide-[var(--desk-border)]" style={{ perspective: "900px" }}>
            {COMPACT_EXPERIENCE.map((exp, idx) => (
              <motion.article
                key={exp.company}
                initial={prefersReducedMotion ? false : { opacity: 0, rotateX: 14, y: 18 }}
                whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: "easeOut" }}
                className="py-9 first:pt-0 last:pb-0 grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8"
              >
                <div className="md:col-span-3 flex md:flex-col items-center md:items-start gap-2.5">
                  <span className="font-pixel text-sm sm:text-base text-[var(--desk-ink)]">
                    {exp.year}
                  </span>
                  {exp.now && (
                    <span className="px-2 py-0.5 rounded bg-[var(--desk-accent)] text-white font-pixel text-[9px] tracking-wider">
                      NOW
                    </span>
                  )}
                </div>

                <div className="md:col-span-9 space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-mono-code font-bold text-base sm:text-lg text-[var(--desk-ink)]">
                      {exp.company}
                    </h3>
                    <span className="inline-flex items-center gap-1 font-mono-code text-xs text-[var(--desk-muted)]">
                      <MapPin className="w-3 h-3 text-[var(--desk-accent)]" />
                      {exp.location}
                    </span>
                  </div>

                  <div className="font-mono-code text-xs text-[var(--desk-body)]">
                    <span>{exp.role}</span>
                    <span className="mx-2 text-[var(--desk-muted)]">·</span>
                    <span className="text-[var(--desk-accent)] font-medium">{exp.period}</span>
                  </div>

                  <ul className="pt-1.5 space-y-2 font-mono-code text-xs sm:text-[13px] text-[var(--desk-body)] leading-relaxed">
                    {exp.bullets.map((b, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="text-[var(--desk-accent)] shrink-0 mt-0.5">▸</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.article>
            ))}
          </div>
        </section>
        </div>

        {/* ================= REALM 4: INTERSTELLAR GARGANTUA TERRAIN (Education + Footer) ================= */}
        <div className="terrain-gargantua relative transition-colors duration-300 border-t border-dashed border-[var(--desk-border)]">
        <section id="education" className="relative max-w-4xl mx-auto px-5 sm:px-8 py-16 sm:py-20 scroll-mt-20">
          {/* Interstellar: Spinning 16-bit Endurance Ring Ship (Top-Left — uniform pixel density!) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col items-center absolute top-12 left-6 pointer-events-none select-none opacity-95"
          >
            <div className="anim-endurance-spin">
              <PixelEndurance pixelSize={2.6} />
            </div>
            <span className="font-caveat text-xs text-slate-400 mt-1">endurance</span>
          </div>

          {/* Interstellar: Clickable 16-bit Gargantua Black Hole (Top-Right — uniform pixel density!) */}
          <div className="hidden lg:flex items-center absolute top-12 right-4 select-none opacity-95">
            <button
              type="button"
              onClick={triggerBlackHoleCollapse}
              aria-label="Click Gargantua Black Hole to collapse universe"
              title="Click Gargantua Black Hole!"
              className="flex flex-col items-center cursor-pointer focus:outline-none group"
            >
              <div className="anim-octopus-float group-hover:scale-110 transition-transform">
                <PixelGargantua pixelSize={2.7} />
              </div>
              <span className="font-caveat text-xs text-amber-300 mt-1 group-hover:underline">
                click gargantua!
              </span>
            </button>
          </div>
          <div className="text-center mb-10 space-y-1">
            <p className="font-hand text-2xl sm:text-3xl text-[var(--desk-ink)]">
              <SlideBoxHeading barColor="#EA580C">
                Where the foundation started.
              </SlideBoxHeading>
            </p>
          </div>

          <div className="relative pt-6">
            <div className="hidden sm:block absolute top-6 left-0 right-0 border-t border-dashed border-[var(--desk-border)]" />

            <div className="relative flex flex-col sm:flex-row sm:items-start justify-between gap-4 sm:pt-6">
              <div className="relative">
                {/* Tiny Pixel Anchor Milestone Node */}
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute -top-[30px] left-0 w-3 h-3 bg-[var(--desk-accent)] border-2 border-[var(--desk-bg)]"
                />
                <h3 className="font-mono-code font-bold text-sm sm:text-base text-[var(--desk-ink)]">
                  National Institute of Science and Technology (NIST)
                </h3>
                <p className="font-mono-code text-xs text-[var(--desk-body)] mt-1">
                  B.Tech in Computer Science &amp; Engineering
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded bg-[var(--desk-accent-soft)] text-[var(--desk-accent)] font-mono-code text-xs font-semibold">
                  CGPA · 8.01 / 10
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 05. SEABED FOOTER (DEPTH 2,400M · SHIPWRECK + CRAB + PATRO-86 CRT) ================= */}
        <footer
          id="contact"
          className="relative max-w-5xl mx-auto px-5 sm:px-8 pt-12 pb-16 border-t border-dashed border-[var(--desk-border)] scroll-mt-20"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 w-56 h-56 desk-dot-corner-bl -z-10"
          />

          <div className="text-center max-w-xl mx-auto mb-14 space-y-4">
            <p className="font-hand text-2xl sm:text-3xl text-[var(--desk-ink)]">
              &ldquo;Build reliable systems. Keep the interface calm.&rdquo;
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="px-5 py-2.5 rounded-full bg-[#09090B] text-white font-mono-code text-xs font-medium hover:bg-[#0E7490] transition-colors cursor-pointer shadow-sm"
              >
                Send a message
              </button>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-dashed border-[var(--desk-border)] font-mono-code text-xs text-[var(--desk-body)] hover:border-[var(--desk-accent)] hover:text-[var(--desk-ink)] transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied email!" : portfolioConfig.email}</span>
              </button>
            </div>
          </div>

          {/* Interstellar: TARS Articulated Robot Striding Beside the Endurance Flight Computer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-8 pb-10">
            <div className="flex items-end gap-5">
              <button
                type="button"
                onClick={openMatrixTerminal}
                aria-label="Boot ENDURANCE-OS Flight Terminal"
                title="Click to boot Interstellar ENDURANCE-OS Flight Terminal"
                className="group relative flex items-center gap-3.5 cursor-pointer focus:outline-none"
              >
                <div className="group-hover:-translate-y-1 transition-transform">
                  <PixelInterstellarConsole pixelSize={2.8} />
                </div>
                <div className="text-left">
                  <span className="block font-caveat text-lg text-[var(--desk-ink)] leading-none group-hover:text-sky-300 transition-colors">
                    boot ENDURANCE-OS?
                  </span>
                  <span className="font-mono-code text-[10px] text-slate-400">
                    tars telemetry link
                  </span>
                </div>
              </button>

              {/* Articulated TARS Monolith Walking Beside Console */}
              <button
                type="button"
                onClick={() => triggerWhisper("TARS: HONESTY SETTING AT 90% · HIRE ISHWAR")}
                aria-label="Talk to TARS robot"
                title="Click TARS!"
                className="hidden sm:flex flex-col items-center cursor-pointer focus:outline-none group"
              >
                <div className="anim-tars-stride group-hover:scale-105 transition-transform">
                  <PixelTARS pixelSize={2.3} />
                </div>
              </button>
            </div>

            {/* Social Icon Circles */}
            <div className="flex flex-col items-center sm:items-end gap-2">
              <span className="font-mono-code text-[11px] text-[var(--desk-muted)]">
                Find me via
              </span>
              <div className="flex items-center gap-2.5">
                <a
                  href={portfolioConfig.socialLinks.github}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  className="w-9 h-9 rounded-full bg-[#09090B] text-white flex items-center justify-center hover:bg-[#0E7490] transition-colors"
                >
                  <Github className="w-4 h-4" />
                </a>
                <a
                  href={portfolioConfig.socialLinks.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="w-9 h-9 rounded-full bg-[#09090B] text-white flex items-center justify-center hover:bg-[#0E7490] transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
                <a
                  href={`mailto:${portfolioConfig.email}`}
                  aria-label="Email"
                  className="w-9 h-9 rounded-full bg-[#09090B] text-white flex items-center justify-center hover:bg-[#0E7490] transition-colors"
                >
                  <Mail className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-dashed border-sky-400/25 flex flex-col sm:flex-row items-center justify-between gap-2 font-mono-code text-[11px] text-slate-400">
            <div>© 2026 Ishwar Patro. All rights reserved.</div>
            <div className="font-pixel text-[8px] text-sky-400/75 tracking-wider">
              ENDURANCE · EVENT HORIZON
            </div>
          </div>
        </footer>
        </div>
      </main>

      {/* ================= SAY HI / CONTACT MODAL ================= */}
      <AnimatePresence>
        {contactOpen && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            onClick={() => setContactOpen(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-[#0F172A] text-white border border-white/15 p-6 shadow-2xl relative"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-mono-code font-bold text-base">Say hi to Ishwar</h3>
                  <p className="font-mono-code text-xs text-slate-400 mt-0.5">
                    Open to Software Engineering, Flutter, Backend &amp; AI roles.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setContactOpen(false)}
                  aria-label="Close contact dialog"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ContactForm />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= INTERSTELLAR BLACK HOLE -> WHITE HOLE BIG BANG ================= */}
      <SingularityOverlay
        phase={singularityPhase}
        onTriggerBigBang={triggerWhiteHoleBigBang}
      />

      {/* ================= MATRIX GREEN-PILL FULL-SCREEN TERMINAL TAKEOVER ================= */}
      <AnimatePresence>
        {terminalOpen && (
          <MatrixTerminalOverlay
            origin={matrixOrigin}
            onClose={() => setTerminalOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* ================= INVICTUS MARIO-STYLE 5-STAGE QUEST FOR THE PRIME RADIANT ================= */}
      <AnimatePresence>
        {invictusOpen && (
          <InvictusGameModal
            origin={invictusOrigin}
            onClose={() => setInvictusOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
