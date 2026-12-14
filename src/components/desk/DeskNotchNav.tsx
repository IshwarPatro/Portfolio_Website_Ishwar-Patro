"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Grid3X3, Menu, Moon, Sun, Terminal, X } from "lucide-react";

interface DeskNotchNavProps {
  darkMode: boolean;
  blueprintMode: boolean;
  onToggleDarkMode: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleBlueprint: () => void;
  onOpenTerminal: () => void;
  onResumeDownload: () => void;
}

export default function DeskNotchNav({
  darkMode,
  blueprintMode,
  onToggleDarkMode,
  onToggleBlueprint,
  onOpenTerminal,
  onResumeDownload,
}: DeskNotchNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { label: "01 · Projects", href: "#projects" },
    { label: "02 · Experience", href: "#experience" },
    { label: "03 · Education", href: "#education" },
    { label: "04 · Contact", href: "#contact" },
  ];

  return (
    <>
      {/* Subtle Top-Right Fading Dot Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 right-0 w-72 h-72 desk-dot-corner z-0"
      />

      <header className="fixed top-0 inset-x-0 z-40 pointer-events-none">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          {/* Left Wordmark */}
          <a
            href="#top"
            className="pointer-events-auto font-mono-code text-xs sm:text-sm tracking-tight text-[var(--desk-ink)] hover:text-[var(--desk-accent)] transition-colors"
          >
            <span className="font-semibold">ishwar.patro</span>
            <span className="text-[var(--desk-muted)]"> / dev</span>
          </a>
        </div>

        {/* Centered Docked MacBook-Style Notch */}
        <div className="fixed top-0 left-1/2 -translate-x-1/2 z-50 pointer-events-auto flex flex-col items-center">
          <div className="bg-[#09090B] text-white rounded-b-2xl px-3.5 h-10 flex items-center gap-1.5 shadow-[0_6px_24px_rgba(0,0,0,0.22)] border-x border-b border-white/10">
            {/* Blueprint Mode Toggle */}
            <button
              type="button"
              onClick={onToggleBlueprint}
              title={blueprintMode ? "Disable Blueprint mode" : "Enable Blueprint mode"}
              aria-label="Toggle blueprint grid mode"
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                blueprintMode
                  ? "bg-[#0E7490] text-white"
                  : "text-white/75 hover:text-white hover:bg-white/10"
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
            </button>

            {/* Menu Toggle */}
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              title="Navigation menu"
              aria-label="Toggle navigation menu"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              {menuOpen ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
            </button>

            {/* Dark / Light Mode Toggle (Circle-Pop View Transition) */}
            <button
              type="button"
              onClick={onToggleDarkMode}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              aria-label="Toggle dark mode"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              {darkMode ? (
                <Sun className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Expanding Notch Menu Dropdown */}
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 8, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.16 }}
                className="w-56 rounded-2xl bg-[#09090B]/95 backdrop-blur-md text-white p-2 shadow-2xl border border-white/12 font-mono-code text-xs"
              >
                <div className="flex flex-col">
                  {navItems.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="px-3 py-2 rounded-xl hover:bg-white/10 text-white/85 hover:text-white transition-colors"
                    >
                      {item.label}
                    </a>
                  ))}
                  <div className="my-1 border-t border-white/10" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenTerminal();
                    }}
                    className="px-3 py-2 rounded-xl hover:bg-white/10 text-emerald-300 hover:text-emerald-200 transition-colors flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>SYSTEM-86 CRT</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onResumeDownload();
                    }}
                    className="px-3 py-2 rounded-xl hover:bg-white/10 text-white/85 hover:text-white transition-colors flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Resume</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>
    </>
  );
}
