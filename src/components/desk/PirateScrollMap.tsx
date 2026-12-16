"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { PixelCompassRose } from "./PixelRealmSprites";

/**
 * Dynamic, non-block angled 16-Bit Comic Book Panel:
 * - Slanted irregular polygon frame (no rigid square block!) with heavy ink offset shadow
 * - 3D pop-out effect: Ishwar's 16-bit pixel avatar breaks above the top panel edge
 * - Split Caladan-sky / Arrakis-dune comic halftone backdrop with diagonal speed lines
 * - Interactive comic speech bubble & micro-lore strip on hover/click
 */
export function PirateScrollMap() {
  const [active, setActive] = useState(false);

  const lines = ["HEY! READY TO BUILD!", "WALK WITHOUT RHYTHM", "CALADAN -> ARRAKIS"];
  const [lineIdx, setLineIdx] = useState(0);

  return (
    <button
      type="button"
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onClick={() => {
        setActive(true);
        setLineIdx((i) => (i + 1) % lines.length);
      }}
      aria-label="Interact with Ishwar's comic panel"
      title="Click for a comic quote!"
      className="relative w-64 sm:w-72 h-52 pt-6 select-none cursor-pointer group focus:outline-none text-left"
    >
      {/* Heavy Offset Ink Silhouette Polygon (Comic Drop Shadow) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-1 top-8 bottom-0 bg-[#151922] translate-x-2 translate-y-2 transition-transform duration-300 group-hover:translate-x-2.5 group-hover:translate-y-2.5"
        style={{ clipPath: "polygon(5% 8%, 99% 0%, 94% 94%, 0% 100%)" }}
      />

      {/* Slanted Ink Outline Polygon */}
      <div
        aria-hidden="true"
        className="absolute inset-x-1 top-8 bottom-0 bg-[#151922]"
        style={{ clipPath: "polygon(5% 8%, 99% 0%, 94% 94%, 0% 100%)" }}
      />

      {/* Inner Angled Comic Artwork Surface (inset 3px inside ink polygon) */}
      <div
        className="absolute inset-x-[7px] top-[35px] bottom-[3px] overflow-hidden"
        style={{
          clipPath: "polygon(5% 8%, 99% 0%, 94% 94%, 0% 100%)",
          background:
            "linear-gradient(125deg, #E3F4FC 0%, #E3F4FC 54%, #FBEBC8 54%, #F7DFAC 100%)",
        }}
      >
        {/* Ben-Day Comic Halftone Dots */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: "radial-gradient(#0E7490 1px, transparent 1px)",
            backgroundSize: "6px 6px",
          }}
        />

        {/* Dynamic Comic Diagonal Action Speed Lines */}
        <svg
          aria-hidden="true"
          viewBox="0 0 260 160"
          className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
        >
          <line x1="150" y1="0" x2="90" y2="160" stroke="#151922" strokeWidth="2" />
          <line x1="175" y1="0" x2="115" y2="160" stroke="#151922" strokeWidth="1.5" />
          <line x1="215" y1="0" x2="160" y2="160" stroke="#D97706" strokeWidth="2" />
        </svg>

        {/* Distant Mini Pixel Sand Dune Silhouette on Right */}
        <svg
          aria-hidden="true"
          viewBox="0 0 80 28"
          shapeRendering="crispEdges"
          className="absolute bottom-0 right-0 w-36 h-12 opacity-90"
        >
          <rect x="24" y="16" width="56" height="12" fill="#E6B57A" />
          <rect x="34" y="12" width="46" height="4" fill="#E6B57A" />
          <rect x="46" y="8" width="34" height="4" fill="#F2C88B" />
          <rect x="0" y="20" width="80" height="8" fill="#D97706" fillOpacity="0.35" />
        </svg>

        {/* Mini Pixel Compass Rose Watermark */}
        <div className="absolute bottom-3 right-4 opacity-80">
          <PixelCompassRose pixelSize={1.8} />
        </div>
      </div>

      {/* 3D POP-OUT: 16-Bit Pixel Avatar Breaking ABOVE the Angled Comic Panel Edge! */}
      <img
        src="/pixel-avatar.png"
        alt="Ishwar Patro 16-bit pixel explorer"
        draggable={false}
        className={`relative z-20 h-44 sm:h-48 w-auto ml-5 -mt-4 pixel-art select-none drop-shadow-[3px_3px_0_rgba(21,25,34,0.28)] transition-transform duration-300 ${
          active ? "-translate-y-1.5 scale-105" : "anim-ship-bob"
        }`}
      />

      {/* Angled Comic Speech Bubble Floating Top-Right */}
      <div
        className={`absolute top-3 right-0 z-30 transition-all duration-200 ${
          active ? "scale-105 -rotate-1" : "rotate-2"
        }`}
      >
        <div className="relative px-2.5 py-1.5 bg-[#FFFDF7] border-2 border-[#151922] shadow-[3px_3px_0_#151922] font-pixel text-[7.5px] text-[#151922] leading-snug max-w-[132px]">
          {active ? lines[lineIdx] : "ISHWAR.DEV"}
          {/* Speech pointer */}
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 left-3 w-2.5 h-2.5 bg-[#FFFDF7] border-r-2 border-b-2 border-[#151922] rotate-45"
          />
        </div>
      </div>

      {/* Asymmetric Tilted Comic Caption Strip (Bottom-Left) */}
      <div className="absolute -bottom-1.5 left-2 z-30 -rotate-2 px-2.5 py-1 bg-[#FDE68A] border-2 border-[#151922] shadow-[3px_3px_0_#151922] font-pixel text-[7.5px] text-[#151922] tracking-wider">
        VOL. 01 · ATLAS
      </div>
    </button>
  );
}

/**
 * Slide-Box Reveal Heading (inspired by ye-OLD-portfolio's AnimatedTextSlideBoxTransition)
 * A crisp 16-bit ink accent bar wipes across and reveals the heading underneath on scroll!
 */
export function SlideBoxHeading({
  children,
  className = "",
  barColor = "#0E7490",
}: {
  children: React.ReactNode;
  className?: string;
  barColor?: string;
}) {
  return (
    <span className={`relative inline-block overflow-hidden align-bottom ${className}`}>
      <motion.span
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.35, delay: 0.16, ease: "easeOut" }}
        className="inline-block"
      >
        {children}
      </motion.span>
      <motion.span
        aria-hidden="true"
        initial={{ scaleX: 0, originX: 0 }}
        whileInView={{ scaleX: [0, 1, 1, 0], originX: [0, 0, 1, 1] }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.65, times: [0, 0.4, 0.55, 1], ease: "easeInOut" }}
        style={{ backgroundColor: barColor }}
        className="absolute inset-0 z-10 pointer-events-none"
      />
    </span>
  );
}
