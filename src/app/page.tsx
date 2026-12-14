"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Copy, Github, Linkedin, Mail, MapPin, X } from "lucide-react";
import DeskNotchNav from "@/components/desk/DeskNotchNav";
import HeroStickerStage from "@/components/desk/HeroStickerStage";
import FlagshipProjectsGrid from "@/components/desk/FlagshipProjectsGrid";
import SubmarineScrollTrail from "@/components/desk/SubmarineScrollTrail";
import {
  PixelAnchor,
  PixelAnglerfish,
  PixelBlueWhale,
  PixelCoral,
  PixelCrab,
  PixelCRTIcon,
  PixelJellyfish,
  PixelShoreHorizon,
  PixelStarfish,
} from "@/components/desk/PixelOceanSprites";
import SunkenSubTerminal from "@/components/SunkenSubTerminal";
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
  const [contactOpen, setContactOpen] = useState(false);
  const [copied, setCopied] = useState(false);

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
    <div className="relative min-h-screen bg-[var(--desk-bg)] text-[var(--desk-ink)] transition-colors duration-300">
      {/* Top MacBook Notch Nav */}
      <DeskNotchNav
        darkMode={darkMode}
        blueprintMode={blueprintMode}
        onToggleDarkMode={handleToggleDarkMode}
        onToggleBlueprint={() => setBlueprintMode((b) => !b)}
        onOpenTerminal={() => setTerminalOpen(true)}
        onResumeDownload={handleResumeDownload}
      />

      {/* Right-Margin Pixel Yellow Submarine Following Vertical Dashed Trail */}
      <SubmarineScrollTrail />

      <main className="relative z-10">
        {/* ================= 01. HERO (Taped Polaroid + Draggable Tech Stickers + Short Bio) ================= */}
        <HeroStickerStage
          onResumeDownload={handleResumeDownload}
          onSayHi={() => setContactOpen(true)}
        />

        {/* ================= LIVING 16-BIT PIXEL OCEAN SHORE HORIZON (0M · THE SHORE) ================= */}
        <PixelShoreHorizon />

        {/* ================= 02. FLAGSHIP PROJECTS (DEPTH 400M · CORAL REEF) ================= */}
        <FlagshipProjectsGrid />

        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <div className="border-t border-dashed border-[var(--desk-border)]" />
        </div>

        {/* ================= 03. EXPERIENCE (DEPTH 1,200M · OPEN SEA) ================= */}
        <section id="experience" className="relative max-w-4xl mx-auto px-5 sm:px-8 py-20 sm:py-24 scroll-mt-20">
          {/* Animated 16-bit Pixel Blue Whale (Top-Left) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col items-center absolute top-16 left-2 pointer-events-none select-none opacity-95"
          >
            <div className="relative anim-whale-glide">
              <span className="anim-bubble-1 absolute -top-2 left-4 w-1.5 h-1.5 bg-sky-300/80" />
              <span className="anim-bubble-2 absolute -top-3 left-8 w-1.5 h-1.5 bg-sky-200/70" />
              <PixelBlueWhale pixelSize={2.8} />
            </div>
            <span className="font-caveat text-xs text-[var(--desk-muted)] mt-0.5">open sea · 1,200m</span>
          </div>

          {/* Animated 16-bit Pixel Jellyfish (Top-Right) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col items-center absolute top-14 right-4 pointer-events-none select-none opacity-95"
          >
            <div className="anim-jelly-pulse relative">
              <span className="anim-bubble-1 absolute -top-2 right-1 w-1.5 h-1.5 bg-violet-300/80" />
              <PixelJellyfish pixelSize={2.6} />
            </div>
            <span className="font-caveat text-xs text-[var(--desk-muted)] mt-0.5">twilight zone</span>
          </div>

          <div className="text-center mb-14 space-y-1.5">
            <p className="font-hand text-2xl sm:text-3xl text-[var(--desk-ink)]">
              Places I&apos;ve built &amp; shipped software.
            </p>
            <p className="font-mono-code text-xs text-[var(--desk-muted)]">
              3+ years · production engineering
            </p>
          </div>

          <div className="divide-y divide-dashed divide-[var(--desk-border)]">
            {COMPACT_EXPERIENCE.map((exp) => (
              <article
                key={exp.company}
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
              </article>
            ))}
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-5 sm:px-8">
          <div className="border-t border-dashed border-[var(--desk-border)]" />
        </div>

        {/* ================= 04. EDUCATION (DEPTH 1,900M · DEEP TRENCH) ================= */}
        <section id="education" className="relative max-w-4xl mx-auto px-5 sm:px-8 py-16 sm:py-20 scroll-mt-20">
          {/* 16-bit Pixel Anchor (Left) & Glowing Deep-Sea Anglerfish (Right) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col items-center absolute top-14 left-4 pointer-events-none select-none opacity-90"
          >
            <PixelAnchor pixelSize={2.4} />
          </div>
          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col items-center absolute top-12 right-4 pointer-events-none select-none opacity-95"
          >
            <div className="anim-whale-glide">
              <PixelAnglerfish pixelSize={2.6} />
            </div>
            <span className="font-caveat text-xs text-[var(--desk-muted)] mt-0.5">trench · 1,900m</span>
          </div>
          <div className="text-center mb-10 space-y-1">
            <p className="font-hand text-2xl sm:text-3xl text-[var(--desk-ink)]">
              Where the foundation started.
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

          {/* Bottom Seabed Vignette: Pixel Shipwreck + Clickable 80s PATRO-86 CRT + Scuttling Crab (Left) & Socials (Right) */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-8 pb-10">
            <div className="flex items-end gap-4">
              <button
                type="button"
                onClick={() => setTerminalOpen(true)}
                aria-label="Boot SYSTEM-86 retro terminal"
                title="Click to boot SYSTEM-86 terminal"
                className="group relative flex items-center gap-3 cursor-pointer focus:outline-none"
              >
                <div className="group-hover:-translate-y-1 transition-transform">
                  <PixelCRTIcon pixelSize={3} />
                </div>
                <div className="text-left">
                  <span className="block font-caveat text-lg text-[var(--desk-ink)] leading-none group-hover:text-[var(--desk-accent)] transition-colors">
                    boot SYSTEM-86?
                  </span>
                </div>
              </button>

              {/* Animated 16-bit Pixel Scuttling Crab + Starfish & Coral Beside Terminal */}
              <div aria-hidden="true" className="flex items-end gap-2.5 mb-1">
                <div className="anim-crab-scuttle">
                  <PixelCrab pixelSize={2.5} />
                </div>
                <PixelStarfish pixelSize={2.1} className="opacity-90" />
                <PixelCoral pixelSize={2} className="hidden sm:block opacity-85" />
              </div>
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

          <div className="pt-6 border-t border-dashed border-[var(--desk-border)] text-center font-mono-code text-[11px] text-[var(--desk-muted)]">
            <div>© 2026 Ishwar Patro. All rights reserved.</div>
          </div>
        </footer>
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

      {/* ================= PATRO-86 RETRO CRT TERMINAL MODAL ================= */}
      <AnimatePresence>
        {terminalOpen && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            onClick={() => setTerminalOpen(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl relative"
            >
              <button
                type="button"
                onClick={() => setTerminalOpen(false)}
                aria-label="Close terminal"
                className="absolute -top-11 right-0 px-3 py-1.5 bg-[#E2D8C3] hover:bg-[#F3ECE0] border-2 border-[#151922] text-[#151922] font-pixel text-[8px] shadow-[3px_3px_0_#151922] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>ESC</span>
              </button>
              <SunkenSubTerminal />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
