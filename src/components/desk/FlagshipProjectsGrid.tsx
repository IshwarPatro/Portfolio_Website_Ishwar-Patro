"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, FolderOpen, X } from "lucide-react";
import { portfolioConfig, ProjectItem } from "@/config/portfolio.config";
import {
  PixelOrnithopter,
  PixelSandworm,
  PixelSpiceHarvester,
} from "./PixelRealmSprites";
import { SlideBoxHeading } from "./PirateScrollMap";

interface FlagshipCardData {
  num: string;
  title: string;
  tagline: string;
  badge: string;
  href: string;
  wide?: boolean;
  preview: "ipforge" | "memento" | "achivr" | "shopify" | "enterprise";
}

const FLAGSHIP_CARDS: FlagshipCardData[] = [
  {
    num: "01",
    title: "IP FORGE",
    tagline: "Multi-agent AI SDLC · Python",
    badge: "Personal",
    href: "https://github.com/IshwarPatro/IP-FORGE",
    preview: "ipforge",
  },
  {
    num: "02",
    title: "Memento",
    tagline: "Offline Hybrid AI · Flutter",
    badge: "Personal",
    href: "https://memento-hybrid-ai-2026.web.app",
    preview: "memento",
  },
  {
    num: "03",
    title: "Achivr",
    tagline: "Full-Stack Social App · Flutter & Node.js",
    badge: "Google Play",
    href: "https://play.google.com/store/apps/details?id=com.achivr.app",
    wide: true,
    preview: "achivr",
  },
  {
    num: "04",
    title: "her.store Bridge",
    tagline: "Shopify GraphQL Sync · Node.js",
    badge: "Backend",
    href: "https://her.store",
    preview: "shopify",
  },
  {
    num: "05",
    title: "Enterprise LMS & RMN",
    tagline: "Dell, Lenovo & Acer · MSIX",
    badge: "Enterprise",
    href: "#experience",
    preview: "enterprise",
  },
];

function CardPreview({ kind }: { kind: FlagshipCardData["preview"] }) {
  if (kind === "ipforge") {
    return (
      <div className="w-full h-44 rounded-lg bg-[#0D131F] border border-slate-700/60 p-3 flex flex-col justify-between overflow-hidden shadow-inner group-hover:scale-[1.015] transition-transform duration-300">
        <div className="flex items-center justify-between text-[10px] font-mono-code text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            <span className="w-2 h-2 rounded-full bg-amber-300" />
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="ml-1 text-slate-300">forge/loop.py</span>
          </div>
          <span className="text-emerald-400">6 agents · MCP</span>
        </div>
        <div className="font-mono-code text-[10px] leading-relaxed space-y-1 my-auto">
          <div className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300">- def retry_patch(err): return None</div>
          <div className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">+ def self_heal(ast, max_cycles=3):</div>
          <div className="px-2 py-0.5 text-sky-300/90 pl-5">return debugger.verify(pytest_out)</div>
        </div>
        <div className="flex items-center gap-1 text-[8.5px] font-mono-code">
          {["Planner", "Architect", "Coder", "Tester"].map((role) => (
            <span
              key={role}
              className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700"
            >
              {role}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (kind === "memento") {
    return (
      <div className="w-full h-44 rounded-lg bg-[#F3E4C9] border-2 border-[#151922] p-3 flex items-center justify-between gap-3 overflow-hidden relative group-hover:scale-[1.015] transition-transform duration-300">
        {/* Corkboard dot grid */}
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage: "radial-gradient(#0A2947 1px, transparent 1px)",
            backgroundSize: "10px 10px",
          }}
        />
        {/* Sticky notes + dashed AI connector thread */}
        <div className="relative z-10 flex-1 h-full flex items-center justify-center">
          <div className="w-24 h-20 bg-[#FFF8E7] border-2 border-[#151922] shadow-[3px_3px_0_#151922] p-1.5 -rotate-3 group-hover:-rotate-6 transition-transform">
            <div className="w-2 h-2 rounded-full bg-[#0A2947] mx-auto -mt-2.5 border border-white" />
            <div className="mt-1 font-mono-code text-[8px] font-bold text-[#0A2947]">#1 FIELD NOTE</div>
            <div className="mt-1 h-1.5 w-16 bg-[#0A2947]/30" />
            <div className="mt-1 h-1.5 w-12 bg-[#0A2947]/20" />
          </div>
          <div className="w-8 border-t-2 border-dashed border-[#8B5E3C]" />
          <div className="w-24 h-20 bg-[#D3D4C0] border-2 border-[#151922] shadow-[3px_3px_0_#151922] p-1.5 rotate-3 group-hover:rotate-6 transition-transform">
            <div className="w-2 h-2 rounded-full bg-[#8B5E3C] mx-auto -mt-2.5 border border-white" />
            <div className="mt-1 font-mono-code text-[8px] font-bold text-[#0A2947]">LOCAL · AI</div>
            <div className="mt-1 h-1.5 w-14 bg-[#0A2947]/30" />
            <div className="mt-1 h-1.5 w-16 bg-[#0A2947]/20" />
          </div>
        </div>
      </div>
    );
  }

  if (kind === "achivr") {
    return (
      <div className="w-full h-44 rounded-lg bg-[var(--desk-subtle)] border border-[var(--desk-border)] p-3 flex items-center justify-center gap-2.5 overflow-hidden group-hover:scale-[1.015] transition-transform duration-300">
        {/* Mini Mobile Frame */}
        <div className="w-20 h-34 rounded-xl bg-white border-2 border-[#151922] p-1.5 shadow-sm flex flex-col justify-between shrink-0 group-hover:-translate-y-1 transition-transform">
          <div className="w-6 h-1 rounded-full bg-slate-300 mx-auto" />
          <div className="space-y-1 my-1">
            <div className="h-9 rounded bg-gradient-to-br from-[#0E7490] to-[#0284C7] p-1 flex items-end">
              <span className="font-mono-code text-[7px] text-white font-semibold">Achivr</span>
            </div>
            <div className="h-1.5 w-12 rounded bg-slate-200" />
            <div className="h-1.5 w-14 rounded bg-slate-100" />
          </div>
          <div className="flex justify-between px-1">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-100" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-100" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-100" />
          </div>
        </div>

        {/* Compact Enterprise / Cloud Window */}
        <div className="flex-1 h-32 rounded-lg bg-[#0F172A] text-white border border-slate-700 p-2.5 shadow-sm flex flex-col justify-between group-hover:translate-y-0.5 transition-transform">
          <div className="flex items-center justify-between text-[8px] font-mono-code text-sky-300">
            <span>Flutter · Node</span>
            <span className="px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[7px]">LIVE</span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-center font-mono-code text-[8px]">
            <div className="rounded bg-slate-800/90 py-1.5 border border-slate-700">MongoDB</div>
            <div className="rounded bg-slate-800/90 py-1.5 border border-slate-700">AWS</div>
          </div>
          <div className="text-[7.5px] font-mono-code text-slate-400 truncate">
            Google Play Store
          </div>
        </div>
      </div>
    );
  }

  if (kind === "shopify") {
    return (
      <div className="w-full h-44 rounded-lg bg-[var(--desk-subtle)] border border-[var(--desk-border)] p-4 flex flex-col justify-center gap-3 overflow-hidden group-hover:scale-[1.015] transition-transform duration-300">
        <div className="flex items-center justify-between gap-2 font-mono-code text-[10px]">
          <div className="px-2.5 py-2 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900 font-semibold">
            Shopify Store
          </div>
          <div className="flex-1 border-t-2 border-dashed border-[#0E7490] relative">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[9px] text-[#0E7490] bg-[var(--desk-subtle)] px-1 whitespace-nowrap">
              HMAC + GraphQL
            </span>
          </div>
          <div className="px-2.5 py-2 rounded-lg bg-[#09090B] text-white font-semibold">
            her.store API
          </div>
        </div>
        <div className="flex items-center justify-center gap-2 text-[9px] font-mono-code text-[var(--desk-muted)]">
          <span className="px-2 py-0.5 rounded bg-[var(--desk-bg)] border border-[var(--desk-border)]">
            Bidirectional Sync
          </span>
          <span className="px-2 py-0.5 rounded bg-[var(--desk-bg)] border border-[var(--desk-border)]">
            Rate-Limited
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-44 rounded-lg bg-[var(--desk-subtle)] border border-[var(--desk-border)] p-4 flex flex-col justify-between overflow-hidden group-hover:scale-[1.015] transition-transform duration-300">
      <div className="flex items-center justify-between font-mono-code text-[10px] text-[var(--desk-muted)]">
        <span>Windows MSIX · Flutter · Docker</span>
        <span className="text-[#0E7490] font-semibold">Microsoft Store</span>
      </div>
      <div className="grid grid-cols-3 gap-2 my-auto">
        {[
          { name: "Dell", sub: "LMS · RMN" },
          { name: "Lenovo", sub: "Partner · NLP" },
          { name: "Acer", sub: "MSIX Store" },
        ].map((client) => (
          <div
            key={client.name}
            className="rounded-lg bg-[var(--desk-bg)] border border-[var(--desk-border)] p-2.5 text-center shadow-sm"
          >
            <div className="font-mono-code font-bold text-xs text-[var(--desk-ink)]">{client.name}</div>
            <div className="font-mono-code text-[9px] text-[var(--desk-muted)] mt-0.5">{client.sub}</div>
          </div>
        ))}
      </div>
      <div className="font-mono-code text-[9px] text-[var(--desk-muted)] text-center">
        CX9 Unified Core · Jenkins CI/CD
      </div>
    </div>
  );
}

export default function FlagshipProjectsGrid() {
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveFilter, setArchiveFilter] = useState<"all" | "company" | "personal">("all");
  const [octoNote, setOctoNote] = useState(false);
  const [quake, setQuake] = useState(false);

  const handleSandwormClick = () => {
    setOctoNote((v) => !v);
    setQuake(true);
    setTimeout(() => setQuake(false), 600);
  };

  const filteredArchive = portfolioConfig.projects.filter((p) => {
    if (archiveFilter === "company") return !p.isPersonal;
    if (archiveFilter === "personal") return p.isPersonal;
    return true;
  });

  return (
    <section
      id="projects"
      className={`relative max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-24 scroll-mt-20 ${
        quake ? "anim-sandworm-quake" : ""
      }`}
    >
      {/* Dune: Hovering & Patrolling 16-bit Dragonfly Ornithopter (Top-Left) */}
      <div
        aria-hidden="true"
        className="hidden lg:flex flex-col items-center absolute top-12 left-6 pointer-events-none select-none"
      >
        <div className="anim-thopter-flight">
          <PixelOrnithopter pixelSize={2.8} />
        </div>
        <span className="font-caveat text-xs text-[#78350F] mt-1">ornithopter patrol</span>
      </div>

      {/* Clickable Full-Body Shai-Hulud Sandworm Slithering In & Out of the Arrakis Sand! */}
      <button
        type="button"
        onClick={handleSandwormClick}
        aria-label="Sandworm dune note"
        className="hidden lg:flex flex-col items-center absolute top-2 right-2 cursor-pointer focus:outline-none group z-20"
      >
        {octoNote && (
          <span className="absolute -top-6 right-2 whitespace-nowrap px-2.5 py-1 bg-[#151922] text-[#FDE68A] font-pixel text-[8px] border-2 border-[#151922] shadow-[3px_3px_0_rgba(21,25,34,0.3)] z-30">
            WALK WITHOUT RHYTHM · 15 BUILDS!
          </span>
        )}
        <div className="group-hover:scale-[1.03] transition-transform">
          <PixelSandworm pixelSize={2.6} />
        </div>
        <span className="font-caveat text-xs text-[#78350F] mt-0.5">shai-hulud · arrakis</span>
      </button>

      {/* Centered Handwritten Section Subtitle with ye-OLD-portfolio Slide-Box Reveal */}
      <div className="text-center mt-8 sm:mt-4 mb-14 space-y-2">
        <p className="font-hand text-2xl sm:text-3xl text-[var(--desk-ink)]">
          <SlideBoxHeading barColor="#D97706">
            Apps, backend systems &amp; AI agents{" "}
            <span className="underline decoration-[#D97706] decoration-2 underline-offset-4">
              I&apos;ve shipped.
            </span>
          </SlideBoxHeading>
        </p>
        <p className="font-mono-code text-xs text-[var(--desk-muted)]">
          5 flagship highlights · full archive below
        </p>
      </div>

      {/* Mockup-Matched 3-Column Row (01 IP FORGE, 02 Memento, 03 Achivr) + 2-Column Row (04 her.store, 05 Enterprise) */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-7 sm:gap-8">
        {FLAGSHIP_CARDS.map((card, idx) => {
          const isExternal = card.href.startsWith("http");
          const colSpanClass = idx < 3 ? "md:col-span-2" : "md:col-span-3";
          return (
            <motion.a
              key={card.num}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.32, delay: idx * 0.04 }}
              href={card.href}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noreferrer" : undefined}
              className={`group relative block rounded-sm border border-dashed border-[var(--desk-border)] bg-[var(--desk-surface)] p-4 pt-6 transition-all hover:border-[var(--desk-accent)] hover:shadow-[0_12px_32px_rgba(14,116,144,0.09)] ${colSpanClass}`}
            >
              {/* 4 Crisp L-Shaped Corner Registration Brackets */}
              <span aria-hidden="true" className="absolute -top-px -left-px w-3 h-3 border-t-2 border-l-2 border-[var(--desk-bracket)]" />
              <span aria-hidden="true" className="absolute -top-px -right-px w-3 h-3 border-t-2 border-r-2 border-[var(--desk-bracket)]" />
              <span aria-hidden="true" className="absolute -bottom-px -left-px w-3 h-3 border-b-2 border-l-2 border-[var(--desk-bracket)]" />
              <span aria-hidden="true" className="absolute -bottom-px -right-px w-3 h-3 border-b-2 border-r-2 border-[var(--desk-bracket)]" />

              {/* Pixel Index Number Resting on Top Border */}
              <span className="absolute -top-3 left-4 px-2 bg-[var(--desk-bg)] font-pixel text-xs text-[var(--desk-ink)] tracking-wider">
                {card.num}
              </span>

              {/* Mockup-Matched Title ABOVE the Preview Frame */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-mono-code font-bold text-sm sm:text-base text-[var(--desk-ink)] group-hover:text-[var(--desk-accent)] transition-colors">
                  {card.title}
                </h3>
                <ArrowUpRight className="w-4 h-4 text-[var(--desk-muted)] group-hover:text-[var(--desk-accent)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </div>

              {/* Visual-First Interactive Mini Preview */}
              <CardPreview kind={card.preview} />

              {/* Single-Line Minimal Footer Tagline */}
              <div className="mt-3 flex items-center justify-between gap-2">
                <p className="font-mono-code text-[11px] text-[var(--desk-muted)]">
                  {card.tagline}
                </p>
                <span className="px-1.5 py-0.5 rounded bg-[var(--desk-accent-soft)] text-[var(--desk-accent)] font-mono-code text-[9px] font-medium shrink-0">
                  {card.badge}
                </span>
              </div>
            </motion.a>
          );
        })}
      </div>

      {/* Clean Expandable Archive Trigger + Crawling Spice Harvester & Returning Ornithopter */}
      <div className="mt-12 relative flex items-center justify-center">
        <div aria-hidden="true" className="hidden md:flex flex-col items-start absolute left-2 -bottom-1 opacity-95">
          <div className="anim-harvester-crawl">
            <PixelSpiceHarvester pixelSize={2.5} />
          </div>
          <span className="font-caveat text-[11px] text-[#78350F]">spice harvester</span>
        </div>

        <button
          type="button"
          onClick={() => setArchiveOpen(true)}
          className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border border-dashed border-[#92400E]/50 bg-[#FFFDF7]/90 hover:border-[#B45309] text-[#151922] font-mono-code text-xs transition-colors cursor-pointer shadow-xs"
        >
          <FolderOpen className="w-3.5 h-3.5 text-[#B45309]" />
          <span>View all {portfolioConfig.projects.length} projects (11 Company · 4 Personal)</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#78350F]" />
        </button>

        <div aria-hidden="true" className="hidden md:flex items-center absolute right-4 bottom-0 pointer-events-none">
          <div className="anim-thopter-flight" style={{ animationDirection: "reverse" }}>
            <PixelOrnithopter pixelSize={2.5} className="-scale-x-100" />
          </div>
        </div>
      </div>

      {/* Full 15-Project Archive Modal */}
      <AnimatePresence>
        {archiveOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setArchiveOpen(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[84vh] rounded-2xl bg-[var(--desk-bg)] border border-[var(--desk-border)] shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-dashed border-[var(--desk-border)] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-mono-code font-bold text-sm text-[var(--desk-ink)]">
                    Complete Project Archive ({portfolioConfig.projects.length})
                  </h3>
                  <div className="flex items-center gap-4 mt-2 font-mono-code text-xs">
                    {(
                      [
                        { id: "all", label: "All (15)" },
                        { id: "company", label: "Company (11)" },
                        { id: "personal", label: "Personal (4)" },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setArchiveFilter(t.id)}
                        className={`pb-1 cursor-pointer transition-colors ${
                          archiveFilter === t.id
                            ? "text-[var(--desk-accent)] font-semibold border-b-2 border-[var(--desk-accent)]"
                            : "text-[var(--desk-muted)] hover:text-[var(--desk-ink)]"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setArchiveOpen(false)}
                  aria-label="Close project archive"
                  className="w-8 h-8 rounded-lg hover:bg-[var(--desk-subtle)] flex items-center justify-center text-[var(--desk-muted)] hover:text-[var(--desk-ink)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Clean Rows */}
              <div className="overflow-y-auto divide-y divide-dashed divide-[var(--desk-border)] px-5">
                {filteredArchive.map((proj: ProjectItem, i: number) => (
                  <div key={proj.id} className="py-4 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="font-pixel text-[10px] text-[var(--desk-accent)]">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <h4 className="font-mono-code font-semibold text-sm text-[var(--desk-ink)]">
                          {proj.title}
                        </h4>
                      </div>
                      <span className="font-mono-code text-[10px] text-[var(--desk-muted)] shrink-0">
                        {proj.isPersonal ? "Personal" : proj.clientOrOrg || "Company"}
                      </span>
                    </div>
                    <p className="font-mono-code text-xs text-[var(--desk-body)] leading-relaxed">
                      {proj.description}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="font-mono-code text-[10px] text-[var(--desk-muted)]">
                        {proj.tags.slice(0, 5).join(" · ")}
                      </span>
                      <div className="flex items-center gap-3 font-mono-code text-[11px]">
                        {proj.link && (
                          <a
                            href={proj.link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--desk-accent)] hover:underline inline-flex items-center gap-0.5"
                          >
                            Live <ArrowUpRight className="w-3 h-3" />
                          </a>
                        )}
                        {proj.githubUrl && (
                          <a
                            href={proj.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--desk-ink)] hover:text-[var(--desk-accent)] hover:underline inline-flex items-center gap-0.5"
                          >
                            GitHub <ArrowUpRight className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
