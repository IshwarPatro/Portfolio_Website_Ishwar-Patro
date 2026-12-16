"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Grid3X3, Moon, Sun, Terminal } from "lucide-react";
import { PixelLighthouse, PixelResearchShip } from "./PixelOceanSprites";
import {
  PixelGargantua,
  PixelInterstellarConsole,
  PixelJumpShip,
  PixelOrnithopter,
  PixelPrimeRadiant,
  PixelSandworm,
  PixelVaultMonolith,
} from "./PixelRealmSprites";

interface DeskNotchNavProps {
  darkMode: boolean;
  blueprintMode: boolean;
  onToggleDarkMode: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleBlueprint: () => void;
  onOpenTerminal: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onResumeDownload: () => void;
}

type RealmId = "home" | "projects" | "experience" | "education" | "contact" | "matrix";

const MENU_ITEMS: {
  id: RealmId;
  num: string;
  label: string;
  realm: string;
  href?: string;
}[] = [
  { id: "home", num: "01", label: "Home", realm: "Caladan Shore", href: "#top" },
  { id: "projects", num: "02", label: "Projects", realm: "Arrakis · Dune", href: "#projects" },
  { id: "experience", num: "03", label: "Experience", realm: "Foundation · Trantor", href: "#experience" },
  { id: "education", num: "04", label: "Education", realm: "Interstellar · Gargantua", href: "#education" },
  { id: "contact", num: "05", label: "Contact", realm: "End of Chart", href: "#contact" },
  { id: "matrix", num: "06", label: "ENDURANCE-OS", realm: "Matrix / TARS Link" },
];

/**
 * Minimalist transparent AppBar modeled directly after `ye-OLD-portfolio`:
 * - Transparent floating header (no bar, no bottom border, no pill clutter!)
 * - Left: bold monogram logo mark (`IP`)
 * - Right: iconic two-line bold hamburger (`=`) that morphs into a circular `⊗` close icon
 * - Auto-hides smoothly on scroll down, reappears on scroll up or at top
 * - Full-screen slide-down editorial curtain menu with live 16-bit Pixel Realm Previews
 */
export default function DeskNotchNav({
  darkMode,
  blueprintMode,
  onToggleDarkMode,
  onToggleBlueprint,
  onOpenTerminal,
  onResumeDownload,
}: DeskNotchNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<RealmId>("home");
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 40) {
        setHidden(false);
      } else if (y > lastScrollY.current + 6) {
        setHidden(true);
      } else if (y < lastScrollY.current - 6) {
        setHidden(false);
      }
      lastScrollY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Automatically invert icon color when scrolled over the dark Space / Interstellar realms
  const [overDarkSpace, setOverDarkSpace] = useState(false);
  useEffect(() => {
    const onScrollSpace = () => {
      const expEl = document.getElementById("experience");
      if (!expEl) return;
      const rect = expEl.getBoundingClientRect();
      setOverDarkSpace(rect.top < 80);
    };
    onScrollSpace();
    window.addEventListener("scroll", onScrollSpace, { passive: true });
    return () => window.removeEventListener("scroll", onScrollSpace);
  }, []);

  const iconColorClass =
    menuOpen
      ? "text-[var(--desk-ink)]"
      : overDarkSpace || darkMode
      ? "text-white"
      : "text-[#151922]";

  return (
    <>
      {/* Exact ye-OLD-portfolio Transparent Floating AppBar (Hides cleanly on scroll down!) */}
      <header
        className={`fixed top-0 inset-x-0 z-50 pointer-events-none transition-all duration-300 ease-out ${
          hidden && !menuOpen ? "-translate-y-full opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-10 h-20 flex items-center justify-between">
          {/* Left: Clean Monogram Logo (ye-OLD-portfolio Logo homage) */}
          <a
            href="#top"
            onClick={() => setMenuOpen(false)}
            aria-label="Ishwar Patro Home"
            className={`pointer-events-auto group flex items-center gap-2.5 focus:outline-none ${iconColorClass}`}
          >
            <svg
              width="38"
              height="38"
              viewBox="0 0 38 38"
              fill="none"
              className="transition-transform duration-300 group-hover:scale-105"
            >
              <rect
                x="2"
                y="2"
                width="34"
                height="34"
                stroke="currentColor"
                strokeWidth="2.5"
              />
              <path
                d="M12 12V26M18 26V12H23.5C25.5 12 27 13.4 27 15.5C27 17.6 25.5 19 23.5 19H18"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="square"
              />
            </svg>
          </a>

          {/* Right: Signature ye-OLD-portfolio Two-Line Bold Menu Button (= <-> xmark circle) */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className={`pointer-events-auto w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-110 focus:outline-none ${iconColorClass}`}
          >
            {menuOpen ? (
              <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
                <circle cx="17" cy="17" r="14.5" stroke="currentColor" strokeWidth="2.4" />
                <path
                  d="M12.5 12.5L21.5 21.5M21.5 12.5L12.5 21.5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg width="34" height="24" viewBox="0 0 34 24" fill="none">
                <line x1="4" y1="7" x2="30" y2="7" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
                <line x1="10" y1="17" x2="30" y2="17" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* Full-Screen Slide-Down Curtain Menu (ye-OLD-portfolio MenuPage Homage!) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ y: "-100%" }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-40 bg-[var(--desk-bg)] pt-24 pb-10 px-6 sm:px-12 overflow-y-auto"
          >
            <div className="max-w-5xl mx-auto h-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Left Column: Large Numbered Editorial Menu Items */}
              <nav className="lg:col-span-7 flex flex-col divide-y divide-dashed divide-[var(--desk-border)]">
                {MENU_ITEMS.map((item) => {
                  const isHovered = hoveredId === item.id;
                  const commonClass =
                    "group py-4 sm:py-5 flex items-baseline justify-between gap-4 text-left transition-all cursor-pointer";

                  if (item.id === "matrix") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setHoveredId(item.id)}
                        onClick={(e) => {
                          setMenuOpen(false);
                          onOpenTerminal(e);
                        }}
                        className={commonClass}
                      >
                        <div className="flex items-baseline gap-4">
                          <span className="font-pixel text-[10px] text-emerald-500">{item.num}</span>
                          <span
                            className={`font-hand text-3xl sm:text-4xl transition-transform duration-200 ${
                              isHovered
                                ? "translate-x-2 text-emerald-500"
                                : "text-[var(--desk-ink)]"
                            }`}
                          >
                            {item.label}
                          </span>
                        </div>
                        <span className="font-mono-code text-xs text-emerald-500/80">
                          {item.realm}
                        </span>
                      </button>
                    );
                  }

                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      onMouseEnter={() => setHoveredId(item.id)}
                      onClick={() => setMenuOpen(false)}
                      className={commonClass}
                    >
                      <div className="flex items-baseline gap-4">
                        <span className="font-pixel text-[10px] text-[var(--desk-accent)]">
                          {item.num}
                        </span>
                        <span
                          className={`font-hand text-3xl sm:text-4xl transition-transform duration-200 ${
                            isHovered
                              ? "translate-x-2 text-[var(--desk-accent)]"
                              : "text-[var(--desk-ink)]"
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                      <span className="font-mono-code text-xs text-[var(--desk-muted)]">
                        {item.realm}
                      </span>
                    </a>
                  );
                })}

                {/* Utility Controls cleanly housed inside the Curtain Menu */}
                <div className="pt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      setMenuOpen(false);
                      onOpenTerminal(e);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#04180D] hover:bg-[#072B17] text-[#39FF88] border border-[#39FF88]/50 font-mono-code text-xs cursor-pointer transition-colors"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Take Green Pill (Matrix)</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleBlueprint}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border font-mono-code text-xs cursor-pointer transition-colors ${
                      blueprintMode
                        ? "bg-[#0E7490] text-white border-[#0E7490]"
                        : "border-[var(--desk-border)] text-[var(--desk-ink)] hover:border-[var(--desk-accent)]"
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5" />
                    <span>Blueprint</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleDarkMode}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-[var(--desk-border)] text-[var(--desk-ink)] hover:border-[var(--desk-accent)] font-mono-code text-xs cursor-pointer transition-colors"
                  >
                    {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{darkMode ? "Light" : "Dark"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onResumeDownload();
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-dashed border-[var(--desk-border)] hover:border-[var(--desk-accent)] font-mono-code text-xs text-[var(--desk-ink)] cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-[var(--desk-accent)]" />
                    <span>Resume PDF</span>
                  </button>
                </div>
              </nav>

              {/* Right Column: Live 16-Bit Pixel Realm Preview Card on Hover */}
              <div className="hidden lg:flex lg:col-span-5 flex-col items-center justify-center">
                <div className="w-full max-w-xs aspect-square border-[3px] border-[#151922] shadow-[8px_8px_0_#151922] p-6 flex flex-col items-center justify-between bg-[var(--desk-surface)] relative overflow-hidden">
                  <div className="w-full flex items-center justify-between font-pixel text-[8px] text-[var(--desk-muted)]">
                    <span>REALM PREVIEW</span>
                    <span>{MENU_ITEMS.find((m) => m.id === hoveredId)?.num}</span>
                  </div>

                  <div className="my-auto flex items-center justify-center gap-4">
                    {hoveredId === "home" && (
                      <>
                        <PixelLighthouse pixelSize={3.2} />
                        <PixelResearchShip pixelSize={2.8} />
                      </>
                    )}
                    {hoveredId === "projects" && (
                      <>
                        <PixelOrnithopter pixelSize={3.2} />
                        <PixelSandworm pixelSize={3.2} />
                      </>
                    )}
                    {hoveredId === "experience" && (
                      <div className="flex items-center gap-4">
                        <PixelPrimeRadiant pixelSize={2.6} />
                        <PixelVaultMonolith pixelSize={2.2} />
                        <PixelJumpShip pixelSize={2.3} />
                      </div>
                    )}
                    {hoveredId === "education" && <PixelGargantua pixelSize={3.6} />}
                    {hoveredId === "contact" && <PixelInterstellarConsole pixelSize={3.6} />}
                    {hoveredId === "matrix" && (
                      <div className="p-4 bg-[#04180D] border-2 border-[#39FF88] text-[#39FF88] font-pixel text-[10px] leading-relaxed text-center">
                        WAKE UP,
                        <br />
                        RECRUITER...
                      </div>
                    )}
                  </div>

                  <div className="w-full text-center font-caveat text-lg text-[var(--desk-ink)]">
                    {MENU_ITEMS.find((m) => m.id === hoveredId)?.realm}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
