"use client";

import React, { useState } from "react";
import { ArrowUpRight, Download, Maximize2, X } from "lucide-react";

type OptionId = 1 | 2 | 3 | 4;

const OPTIONS: {
  id: OptionId;
  tag: string;
  title: string;
  vibe: string;
  why: string;
}[] = [
  {
    id: 1,
    tag: "OPTION 01",
    title: "Real Coastal Photography / 4K Video + Editorial UI",
    vibe: "Cinematic Realism · Zero Fake 3D",
    why: "Uses real photography/4K looping ocean footage in the hero with a subtle dark vignette that transitions smoothly into deep dark ocean navy as you scroll — zero primitive 3D polygons.",
  },
  {
    id: 2,
    tag: "OPTION 02",
    title: "Nautical Bathymetry & Architectural Blueprint",
    vibe: "Linear × Teenage Engineering × Sonar Chart",
    why: "Replaces scenery completely with crisp 1px topographic ocean-depth contour lines, subtle engineering grids, live Bangalore coordinates, and razor-sharp typography.",
  },
  {
    id: 3,
    tag: "OPTION 03",
    title: "Firewatch / Alto's Odyssey 2D Layered Parallax",
    vibe: "Art-Directed Stylized 2D Silhouettes",
    why: "Keeps the Lighthouse → Ocean → Underwater story, but uses bold, cohesive 2D vector silhouette planes and rich atmospheric color bands so nothing ever looks uncanny.",
  },
  {
    id: 4,
    tag: "OPTION 04",
    title: "Pure Minimalist Tactile Editorial",
    vibe: "Mirelle × Rauno Freiberg × Apple Design",
    why: "Zero scenery or background gimmicks — puts 100% of the visual craft into typography, tactile buttons, subtle ambient light, and clean project showcases with Bangalore Day/Night theme.",
  },
];

function MockupPreview({ id, expanded = false }: { id: OptionId; expanded?: boolean }) {
  const minH = expanded ? "min-h-[78vh]" : "h-[420px]";

  // ================= OPTION 1: REAL COASTAL PHOTO / 4K VIDEO =================
  if (id === 1) {
    return (
      <div className={`relative w-full ${minH} overflow-hidden bg-[#06101C] text-[#F2EEDB] flex flex-col justify-between`}>
        {/* Real high-resolution moody ocean photograph */}
        <img
          src="https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=1600&q=80"
          alt="Moody coastal ocean horizon"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70 scale-[1.02]"
        />
        {/* Cinematic dark navy readability gradient */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#050B14]/88 via-[#071524]/55 to-[#050B14]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050B14] via-transparent to-[#050B14]/40" />

        {/* Frosted Navbar */}
        <div className="relative z-10 px-6 h-12 border-b border-white/10 bg-[#050B14]/35 backdrop-blur-md flex items-center justify-between text-xs">
          <span className="font-heading font-semibold tracking-tight">Ishwar Patro</span>
          <div className="hidden sm:flex items-center gap-5 text-[#CFEAE0]/75">
            <span>Experience</span>
            <span>Skills</span>
            <span>Work</span>
            <span>Contact</span>
          </div>
          <span className="font-mono-code text-[11px] text-[#78C7D4]">BLR 21°C · 0m</span>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 px-6 sm:px-10 py-8 max-w-xl space-y-4">
          <h3 className={`font-heading font-semibold tracking-[-0.03em] leading-none ${expanded ? "text-6xl" : "text-4xl"}`}>
            Ishwar Patro
          </h3>
          <p className="text-sm sm:text-base text-[#F2EEDB]/85 leading-relaxed">
            Software Engineer based in Bangalore. Three years shipping production Flutter apps, Node.js backend systems, and autonomous AI tools.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <span className="px-4 py-2 rounded-lg bg-[#F2EEDB] text-[#050B14] text-xs font-semibold inline-flex items-center gap-1.5 shadow-md">
              View Selected Work <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
            <span className="px-3.5 py-2 rounded-lg border border-white/20 bg-white/5 backdrop-blur-sm text-xs inline-flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Resume
            </span>
          </div>
        </div>

        {/* Clean Stats Footer */}
        <div className="relative z-10 px-6 sm:px-10 pb-5 pt-3 border-t border-white/10 grid grid-cols-4 gap-4 text-xs">
          <div><div className="font-heading text-lg font-semibold">11</div><div className="text-[#CFEAE0]/60 text-[11px]">Company builds</div></div>
          <div><div className="font-heading text-lg font-semibold">4</div><div className="text-[#CFEAE0]/60 text-[11px]">Personal & AI</div></div>
          <div><div className="font-heading text-lg font-semibold">3+ yrs</div><div className="text-[#CFEAE0]/60 text-[11px]">Production</div></div>
          <div><div className="font-heading text-lg font-semibold">8.01</div><div className="text-[#CFEAE0]/60 text-[11px]">B.Tech CSE</div></div>
        </div>
      </div>
    );
  }

  // ================= OPTION 2: NAUTICAL BATHYMETRY / ARCHITECTURAL BLUEPRINT =================
  if (id === 2) {
    return (
      <div className={`relative w-full ${minH} overflow-hidden bg-[#050A12] text-[#ECECE6] flex flex-col justify-between`}>
        {/* Subtle 1px architectural grid */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(120,199,212,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(120,199,212,0.14) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        {/* Precision SVG Ocean Bathymetry Depth Contour Lines */}
        <svg
          viewBox="0 0 900 460"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-65"
        >
          <g fill="none" stroke="#78C7D4" strokeWidth="0.9">
            <path d="M360,460 C430,360 520,310 620,250 C720,190 810,130 900,80" strokeOpacity="0.45" />
            <path d="M410,460 C480,375 565,330 660,275 C750,225 830,170 900,125" strokeOpacity="0.36" />
            <path d="M465,460 C530,390 610,350 700,300 C780,255 845,210 900,170" strokeOpacity="0.28" />
            <path d="M525,460 C585,405 655,370 735,328 C805,290 860,250 900,218" strokeOpacity="0.22" />
            <path d="M590,460 C645,420 705,392 775,358 C830,330 870,295 900,268" strokeOpacity="0.16" />
            {/* Subtle radar sonar ring */}
            <circle cx="710" cy="240" r="85" strokeOpacity="0.22" strokeDasharray="3 5" />
            <circle cx="710" cy="240" r="145" strokeOpacity="0.13" />
            <circle cx="710" cy="240" r="4" fill="#78C7D4" fillOpacity="0.7" />
          </g>
          {/* Depth markers */}
          <g fill="#78C7D4" fillOpacity="0.55" fontSize="10" fontFamily="monospace">
            <text x="640" y="232">-400M</text>
            <text x="728" y="295">-1,200M</text>
            <text x="792" y="352">-2,400M</text>
          </g>
        </svg>

        {/* Minimal Blueprint Header */}
        <div className="relative z-10 px-6 h-12 border-b border-white/10 flex items-center justify-between text-xs font-mono-code">
          <span className="text-[#F2EEDB] font-semibold tracking-tight font-heading">ISHWAR PATRO</span>
          <div className="hidden sm:flex items-center gap-5 text-[#78C7D4]/75">
            <span>EXPERIENCE</span>
            <span>SKILLS</span>
            <span>WORK</span>
            <span>TERMINAL</span>
          </div>
          <span className="text-[11px] text-[#78C7D4]">12.97°N 77.59°E · 21°C</span>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 px-6 sm:px-10 py-8 max-w-xl space-y-4">
          <div className="font-mono-code text-[11px] tracking-[0.2em] text-[#78C7D4] uppercase">
            Systems · Flutter · Backend · AI
          </div>
          <h3 className={`font-heading font-semibold tracking-[-0.035em] leading-none ${expanded ? "text-6xl" : "text-4xl"}`}>
            Ishwar Patro
          </h3>
          <p className="text-sm sm:text-base text-[#C8D4DE] leading-relaxed">
            Software Engineer based in Bangalore. Three years shipping production Flutter apps, Node.js backend systems, and autonomous AI tools.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <span className="px-4 py-2 rounded bg-[#78C7D4] text-[#050A12] text-xs font-semibold inline-flex items-center gap-1.5">
              View Selected Work <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
            <span className="px-3.5 py-2 rounded border border-[#78C7D4]/30 text-xs text-[#ECECE6] inline-flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Resume
            </span>
          </div>
        </div>

        {/* Hairline Telemetry Bar */}
        <div className="relative z-10 px-6 sm:px-10 pb-5 pt-3 border-t border-white/10 grid grid-cols-4 gap-4 text-xs font-mono-code">
          <div><div className="text-base font-semibold text-[#F2EEDB]">11</div><div className="text-[#78C7D4]/65 text-[10px]">DEPLOYMENTS</div></div>
          <div><div className="text-base font-semibold text-[#F2EEDB]">04</div><div className="text-[#78C7D4]/65 text-[10px]">AI & LABS</div></div>
          <div><div className="text-base font-semibold text-[#F2EEDB]">3+ YRS</div><div className="text-[#78C7D4]/65 text-[10px]">EXPERIENCE</div></div>
          <div><div className="text-base font-semibold text-[#F2EEDB]">8.01</div><div className="text-[#78C7D4]/65 text-[10px]">B.TECH CSE</div></div>
        </div>
      </div>
    );
  }

  // ================= OPTION 3: FIREWATCH / ALTO'S ODYSSEY 2D LAYERED PARALLAX =================
  if (id === 3) {
    return (
      <div className={`relative w-full ${minH} overflow-hidden bg-[#18223A] text-[#F5EFE0] flex flex-col justify-between`}>
        {/* Art-directed Firewatch / Alto's Odyssey Layered Vector Illustration */}
        <svg
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <linearGradient id="fwSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#141E36" />
              <stop offset="48%" stopColor="#2D4363" />
              <stop offset="76%" stopColor="#8A6B6E" />
              <stop offset="100%" stopColor="#D99873" />
            </linearGradient>
            <linearGradient id="fwBeam" x1="1" y1="0.5" x2="0" y2="0.5">
              <stop offset="0%" stopColor="#FFF0C2" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#FFF0C2" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="fwSea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#243B55" />
              <stop offset="55%" stopColor="#13263B" />
              <stop offset="100%" stopColor="#091524" />
            </linearGradient>
          </defs>

          {/* Atmospheric Sky */}
          <rect width="1200" height="400" fill="url(#fwSky)" />

          {/* Soft stylized sun/moon disc */}
          <circle cx="820" cy="245" r="46" fill="#FCE5BA" fillOpacity="0.9" />
          <circle cx="820" cy="245" r="95" fill="#F2B484" fillOpacity="0.22" />

          {/* Far coastal mountain ridge */}
          <path d="M0,385 L180,350 L360,370 L560,340 L760,365 L980,335 L1200,360 L1200,410 L0,410 Z" fill="#2A3C58" fillOpacity="0.65" />

          {/* Calm stylized ocean bands */}
          <rect y="385" width="1200" height="215" fill="url(#fwSea)" />
          {/* Warm reflection path */}
          <rect x="765" y="395" width="110" height="5" rx="2.5" fill="#F5C998" fillOpacity="0.45" />
          <rect x="782" y="412" width="76" height="4" rx="2" fill="#F5C998" fillOpacity="0.32" />
          <rect x="795" y="428" width="52" height="3" rx="1.5" fill="#F5C998" fillOpacity="0.22" />

          {/* Stylized Lighthouse Beam */}
          <polygon points="995,218 460,125 460,255" fill="url(#fwBeam)" />

          {/* Layered Headland Silhouette + Iconic Lighthouse */}
          <path d="M840,465 Q920,385 1015,378 Q1110,375 1200,425 L1200,520 L820,520 Z" fill="#0F1B2B" />
          {/* Lighthouse tower silhouette */}
          <polygon points="977,385 985,240 1005,240 1013,385" fill="#0C1624" />
          {/* Crisp accent stripe */}
          <polygon points="981,322 983,290 1007,290 1009,322" fill="#D98A6C" fillOpacity="0.85" />
          {/* Gallery & lantern */}
          <rect x="978" y="232" width="34" height="7" fill="#0C1624" />
          <rect x="987" y="212" width="16" height="20" fill="#FFF2CC" />
          <path d="M983,212 Q995,196 1007,212 Z" fill="#0C1624" />
          {/* Keeper's house silhouette */}
          <rect x="1020" y="352" width="42" height="30" fill="#0C1624" />
          <polygon points="1015,352 1041,334 1067,352" fill="#0C1624" />
          <rect x="1032" y="362" width="7" height="9" fill="#FFE0A3" />

          {/* Foreground dark coastal wave plane */}
          <path d="M0,490 Q280,455 560,485 T1200,475 L1200,600 L0,600 Z" fill="#07111E" />
        </svg>

        {/* Left scrim for crisp typography */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B1526]/70 via-[#0B1526]/25 to-transparent" />

        {/* Navbar */}
        <div className="relative z-10 px-6 h-12 border-b border-white/10 bg-[#0B1526]/30 backdrop-blur-sm flex items-center justify-between text-xs">
          <span className="font-heading font-semibold">Ishwar Patro</span>
          <div className="hidden sm:flex items-center gap-5 text-[#F5EFE0]/75">
            <span>Experience</span>
            <span>Skills</span>
            <span>Work</span>
            <span>Terminal</span>
          </div>
          <span className="font-mono-code text-[11px] text-[#F5C998]">BLR · Dusk</span>
        </div>

        {/* Hero */}
        <div className="relative z-10 px-6 sm:px-10 py-8 max-w-xl space-y-4">
          <h3 className={`font-heading font-semibold tracking-[-0.03em] leading-none ${expanded ? "text-6xl" : "text-4xl"}`}>
            Ishwar Patro
          </h3>
          <p className="text-sm sm:text-base text-[#F5EFE0]/90 leading-relaxed">
            Software Engineer based in Bangalore. Three years shipping production Flutter apps, Node.js backend systems, and autonomous AI tools.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <span className="px-4 py-2 rounded-lg bg-[#F5EFE0] text-[#0B1526] text-xs font-semibold inline-flex items-center gap-1.5 shadow">
              View Selected Work <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
            <span className="px-3.5 py-2 rounded-lg border border-white/25 bg-white/10 text-xs inline-flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Resume
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="relative z-10 px-6 sm:px-10 pb-5 pt-3 border-t border-white/10 grid grid-cols-4 gap-4 text-xs">
          <div><div className="font-heading text-lg font-semibold">11</div><div className="text-[#F5EFE0]/60 text-[11px]">Company builds</div></div>
          <div><div className="font-heading text-lg font-semibold">4</div><div className="text-[#F5EFE0]/60 text-[11px]">Personal & AI</div></div>
          <div><div className="font-heading text-lg font-semibold">3+ yrs</div><div className="text-[#F5EFE0]/60 text-[11px]">Production</div></div>
          <div><div className="font-heading text-lg font-semibold">8.01</div><div className="text-[#F5EFE0]/60 text-[11px]">B.Tech CSE</div></div>
        </div>
      </div>
    );
  }

  // ================= OPTION 4: PURE MINIMALIST TACTILE EDITORIAL (MIRELLE × APPLE) =================
  return (
    <div className={`relative w-full ${minH} overflow-hidden bg-[#0A0C10] text-[#F4F3EE] flex flex-col justify-between`}>
      {/* Subtle architectural ambient glow — zero scenery */}
      <div
        className="absolute -top-24 right-12 w-[420px] h-[420px] rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: "radial-gradient(circle, #78C7D4 0%, transparent 70%)" }}
      />

      {/* Ultra-clean Navbar */}
      <div className="relative z-10 px-6 h-12 border-b border-white/[0.08] flex items-center justify-between text-xs">
        <span className="font-heading font-semibold tracking-tight">Ishwar Patro</span>
        <div className="hidden sm:flex items-center gap-6 text-[#A3ABB6]">
          <span>Experience</span>
          <span>Skills</span>
          <span>Work</span>
          <span>Contact</span>
        </div>
        <span className="font-mono-code text-[11px] text-[#A3ABB6]">Bangalore, IN</span>
      </div>

      {/* Editorial Two-Column Hero */}
      <div className="relative z-10 px-6 sm:px-10 py-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
        <div className="md:col-span-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs text-[#78C7D4]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#78C7D4]" />
            <span>Available for SDE &amp; Backend Engineering roles</span>
          </div>
          <h3 className={`font-heading font-semibold tracking-[-0.04em] leading-[0.98] ${expanded ? "text-6xl" : "text-4xl"}`}>
            Ishwar Patro
          </h3>
          <p className="text-sm sm:text-base text-[#A3ABB6] leading-relaxed max-w-lg">
            Software Engineer based in Bangalore. Three years shipping production Flutter apps, Node.js backend systems, and autonomous AI tools.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <span className="px-4 py-2 rounded-xl bg-gradient-to-b from-[#FFFFFF] to-[#E2E4E8] text-[#0A0C10] text-xs font-semibold inline-flex items-center gap-1.5 shadow-[0_2px_10px_rgba(255,255,255,0.12),inset_0_1px_0_#fff]">
              View Selected Work <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
            <span className="px-3.5 py-2 rounded-xl border border-white/12 bg-white/[0.03] text-xs text-[#F4F3EE] inline-flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Resume
            </span>
          </div>
        </div>

        {/* Refined Index Preview */}
        <div className="hidden md:block md:col-span-4 border-l border-white/10 pl-5 space-y-2.5 text-xs">
          <div className="text-[10px] font-mono-code uppercase tracking-wider text-[#6D7684]">Featured Shipped</div>
          <div className="flex justify-between text-[#F4F3EE]"><span>IP FORGE</span><span className="text-[#6D7684] font-mono-code">2026</span></div>
          <div className="flex justify-between text-[#F4F3EE]"><span>Memento AI</span><span className="text-[#6D7684] font-mono-code">2026</span></div>
          <div className="flex justify-between text-[#F4F3EE]"><span>Dell &amp; Lenovo LMS</span><span className="text-[#6D7684] font-mono-code">2026</span></div>
          <div className="flex justify-between text-[#F4F3EE]"><span>her.store Shopify</span><span className="text-[#6D7684] font-mono-code">2026</span></div>
        </div>
      </div>

      {/* Clean Minimal Stats */}
      <div className="relative z-10 px-6 sm:px-10 pb-5 pt-3 border-t border-white/[0.08] grid grid-cols-4 gap-4 text-xs">
        <div><div className="font-heading text-lg font-semibold">11</div><div className="text-[#6D7684] text-[11px]">Company builds</div></div>
        <div><div className="font-heading text-lg font-semibold">4</div><div className="text-[#6D7684] text-[11px]">Personal & AI</div></div>
        <div><div className="font-heading text-lg font-semibold">3+ yrs</div><div className="text-[#6D7684] text-[11px]">Production</div></div>
        <div><div className="font-heading text-lg font-semibold">8.01</div><div className="text-[#6D7684] text-[11px]">B.Tech CSE</div></div>
      </div>
    </div>
  );
}

export default function MockupsGalleryPage() {
  const [expanded, setExpanded] = useState<OptionId | null>(null);

  return (
    <div className="min-h-screen bg-[#070A0F] text-[#F2EEDB] font-ui px-5 sm:px-10 py-12">
      <div className="max-w-7xl mx-auto space-y-10">
        <header className="space-y-2 border-b border-white/10 pb-6">
          <div className="font-mono-code text-xs text-[#78C7D4] uppercase tracking-widest">
            Visual Direction Comparison
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold tracking-tight">
            4 Art Style Options for Your Portfolio
          </h1>
          <p className="text-sm text-[#A6B3C2] max-w-2xl">
            Every option avoids fake procedural 3D primitives and keeps your exact content, navigation, and clean typography. Click expand on any option to view it full-width.
          </p>
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {OPTIONS.map((opt) => (
            <div
              key={opt.id}
              className="rounded-2xl border border-white/12 bg-[#0C1119] overflow-hidden shadow-2xl flex flex-col"
            >
              {/* Live Rendered Preview */}
              <div className="relative border-b border-white/10">
                <MockupPreview id={opt.id} />
                <button
                  type="button"
                  onClick={() => setExpanded(opt.id)}
                  className="absolute bottom-3 right-3 z-20 px-2.5 py-1.5 rounded-md bg-black/65 hover:bg-black/85 border border-white/15 text-[11px] text-white inline-flex items-center gap-1.5 cursor-pointer backdrop-blur-sm transition-colors"
                >
                  <Maximize2 className="w-3 h-3" />
                  Expand
                </button>
              </div>

              {/* Description */}
              <div className="p-5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[11px] text-[#78C7D4]">{opt.tag}</span>
                  <span className="text-[11px] text-[#A6B3C2]">{opt.vibe}</span>
                </div>
                <h2 className="font-heading text-lg font-semibold text-[#F2EEDB]">{opt.title}</h2>
                <p className="text-xs sm:text-sm text-[#A6B3C2] leading-relaxed">{opt.why}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Fullscreen Preview Modal */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 sm:p-8 flex items-center justify-center"
          onClick={() => setExpanded(null)}
        >
          <div
            className="w-full max-w-6xl rounded-2xl overflow-hidden border border-white/15 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setExpanded(null)}
              className="absolute top-3 right-3 z-30 p-2 rounded-lg bg-black/70 hover:bg-black text-white border border-white/15 cursor-pointer"
              aria-label="Close fullscreen preview"
            >
              <X className="w-4 h-4" />
            </button>
            <MockupPreview id={expanded} expanded />
          </div>
        </div>
      )}
    </div>
  );
}
