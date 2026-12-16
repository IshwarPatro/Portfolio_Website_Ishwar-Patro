"use client";

import React, { useState } from "react";

interface PixelGridProps {
  grid: string[];
  palette: Record<string, string>;
  pixelSize?: number;
  className?: string;
}

/**
 * Renders an authentic 16-bit crisp pixel-art sprite from an ASCII pixel matrix
 * using `shapeRendering="crispEdges"`, matching the exact ink-outline style of `/pixel-sub.png`.
 */
function PixelGrid({ grid, palette, pixelSize = 3, className = "" }: PixelGridProps) {
  const rows = grid.length;
  const cols = grid[0]?.length || 1;
  const rects: React.ReactElement[] = [];

  for (let y = 0; y < rows; y++) {
    const row = grid[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === "." || ch === " " || !palette[ch]) {
        x++;
        continue;
      }
      // Run-length merge horizontal pixels of the same color for ultra-light DOM
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) {
        run++;
      }
      rects.push(
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={run}
          height={1}
          fill={palette[ch]}
        />
      );
      x += run;
    }
  }

  return (
    <svg
      width={cols * pixelSize}
      height={rows * pixelSize}
      viewBox={`0 0 ${cols} ${rows}`}
      shapeRendering="crispEdges"
      className={`pixel-art shrink-0 ${className}`}
      aria-hidden="true"
    >
      {rects}
    </svg>
  );
}

const INK = "#151922";

/* ==================== 1. PIXEL LIGHTHOUSE ==================== */
const LIGHTHOUSE_GRID = [
  "......KK......",
  ".....KRRK.....",
  "....KRRRRK....",
  "....KKKKKK....",
  "....KYYYYK....",
  "....KYWWYK....",
  "....KKKKKK....",
  "....KWWWWK....",
  "....KWWWWK....",
  "...KKRRRRKK...",
  "...KRRRRRRK...",
  "...KWWWWWWK...",
  "...KWWWWWWK...",
  "..KKRRRRRRKK..",
  "..KRRRRRRRRK..",
  "..KWWWWWWWWK..",
  "..KWWKWWKWWK..",
  ".KKRRRRRRRRKK.",
  ".KGGGGGGGGGGK.",
  "KGGGGDDDDGGGGK",
  "KKKKKKKKKKKKKK",
];
const LIGHTHOUSE_PAL: Record<string, string> = {
  K: INK,
  R: "#DC4C3E",
  W: "#FBFBF9",
  Y: "#FACC15",
  G: "#64748B",
  D: "#475569",
};

export function PixelLighthouse({ pixelSize = 3, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={LIGHTHOUSE_GRID} palette={LIGHTHOUSE_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 2. PIXEL RESEARCH SHIP ==================== */
const SHIP_GRID = [
  ".................KK.......",
  ".................KRK......",
  ".................KRK......",
  "...........KKKKKKKKK......",
  "...........KWWWWWWWK......",
  ".....KK....KWCCWCCWK......",
  "....KYYK...KWCCWCCWK......",
  ".....KYYK..KWWWWWWWK......",
  "......KYYK.KWWWWWWWK......",
  ".KKKKKKKKKKKKKKKKKKKKKKKK.",
  ".KNNNNNNNNNNNNNNNNNNNNNNK.",
  "..KNNWWNNWWNNWWNNWWNNNNK..",
  "..KNNNNNNNNNNNNNNNNNNNNK..",
  "...KRRRRRRRRRRRRRRRRRRK...",
  "...KRRRRRRRRRRRRRRRRRRK...",
  "....KKKKKKKKKKKKKKKKKK....",
];
const SHIP_PAL: Record<string, string> = {
  K: INK,
  R: "#DC4C3E",
  W: "#FBFBF9",
  C: "#7DD3FC",
  N: "#1E3A5F",
  Y: "#F59E0B",
};

export function PixelResearchShip({ pixelSize = 3, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={SHIP_GRID} palette={SHIP_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 3. PIXEL DOLPHIN ==================== */
const DOLPHIN_GRID = [
  ".......KKKK.......",
  ".....KKBBBBKK.....",
  "....KBBLLBBBBKK...",
  "...KBBLBBBBBBBBKK.",
  "..KBBBBBBBBBKKBBBK",
  ".KBBBKBBBBBBBBBBK.",
  "KKBBK..KWWWWWWWWK.",
  "KBBK....KKKKKKKK..",
  ".KK...............",
];
const DOLPHIN_PAL: Record<string, string> = {
  K: INK,
  B: "#38BDF8",
  L: "#BAE6FD",
  W: "#E0F2FE",
};

export function PixelDolphin({ pixelSize = 3, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={DOLPHIN_GRID} palette={DOLPHIN_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 4. PIXEL SEAGULL ==================== */
const SEAGULL_GRID = [
  ".KK.....KK.",
  "KWWK...KWWK",
  "..KWWKWWK..",
  "...KWWWK...",
  "....KKK....",
];
const SEAGULL_PAL: Record<string, string> = {
  K: "#334155",
  W: "#F8FAFC",
};

export function PixelSeagull({ pixelSize = 2.5, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={SEAGULL_GRID} palette={SEAGULL_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 5. PIXEL OCTOPUS ==================== */
const OCTOPUS_GRID = [
  "....KKKKKKKK....",
  "..KKOOOOOOOOOK..",
  ".KOOLLOOOOOOOOK.",
  ".KOLLOOOOOOOOOK.",
  ".KOOOOOOOOOOOOK.",
  ".KOOOWKOOOWKOOK.",
  ".KOOOKKOOOKKOOK.",
  ".KOOOOOOOOOOOOK.",
  "..KKOOOOOOOOOK..",
  ".KOOKKOOKKOOKOK.",
  "KOOK.KOOK.KOOKOK",
  "KDK..KDK..KDK.KK",
  ".KK...KK...KK...",
];
const OCTOPUS_PAL: Record<string, string> = {
  K: INK,
  O: "#EA580C",
  L: "#FB923C",
  D: "#C2410C",
  W: "#FFFFFF",
};

export function PixelOctopus({ pixelSize = 3, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={OCTOPUS_GRID} palette={OCTOPUS_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 6. PIXEL CLOWNFISH ==================== */
const CLOWNFISH_GRID = [
  ".....KKKKKK..",
  ".KK.KOOWWOKK.",
  "KOKKOOWWOKOK.",
  "KOOKOOWWOKWKK",
  "KOOKOOWWOKKKK",
  "KOKKOOWWOKOK.",
  ".KK.KOOWWOKK.",
  ".....KKKKKK..",
];
const CLOWNFISH_PAL: Record<string, string> = {
  K: INK,
  O: "#F97316",
  W: "#FFFFFF",
};

export function PixelClownfish({ pixelSize = 2.5, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={CLOWNFISH_GRID} palette={CLOWNFISH_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 7. PIXEL SEA TURTLE ==================== */
const TURTLE_GRID = [
  ".....KKKKKKK......",
  "...KKGGLGGGLKK....",
  "..KGGLGGGLGGGGKK..",
  ".KGGGGGGLGGGGGGGK.",
  "KKGGGGGGGGGGGGGGKK",
  "KLLKKKKKKKKKKKKLLK",
  ".KKKLLK....KLLKKK.",
  "...KKK......KKK...",
];
const TURTLE_PAL: Record<string, string> = {
  K: INK,
  G: "#15803D",
  L: "#4ADE80",
};

export function PixelSeaTurtle({ pixelSize = 3, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={TURTLE_GRID} palette={TURTLE_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 8. PIXEL BLUE WHALE ==================== */
const WHALE_GRID = [
  "......KKKKKKKKKK........",
  "....KKTTTTTTTTTTKK....KK",
  "..KKTTLLTTTTTTTTTTKK.KTK",
  ".KTTLLTTTTTTTTTTTTTTKKTK",
  "KTTTTTTTTTTTTTTTTTTTTTTK",
  "KTTWKTTTTTTTTTTTTTTTTTK.",
  "KTTTTTTTTTTTTTTTTTTTTK..",
  "KWWWWWWWWWWWWTTTTTTKK...",
  ".KWWWWWWWWWWTTTTKKK.....",
  "..KKKKKKKKKKKKKK........",
];
const WHALE_PAL: Record<string, string> = {
  K: INK,
  T: "#0E7490",
  L: "#38BDF8",
  W: "#BAE6FD",
};

export function PixelBlueWhale({ pixelSize = 3, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={WHALE_GRID} palette={WHALE_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 9. PIXEL JELLYFISH ==================== */
const JELLY_GRID = [
  "...KKKKKKK...",
  "..KCCLLCCCK..",
  ".KCCLLCCCCCK.",
  ".KCCCCCCCCCK.",
  ".KCPPPPPPPPK.",
  ".KKKKKKKKKKK.",
  "..K.K.K.K.K..",
  "..C.P.C.P.C..",
  ".C..P..C..P..",
  "..C.P.C.P.C..",
  "..P...C...P..",
];
const JELLY_PAL: Record<string, string> = {
  K: INK,
  C: "#38BDF8",
  L: "#E0F2FE",
  P: "#A78BFA",
};

export function PixelJellyfish({ pixelSize = 3, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={JELLY_GRID} palette={JELLY_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 10. PIXEL ANGLERFISH ==================== */
const ANGLER_GRID = [
  "....KKKK..........",
  "...K....K.........",
  "..K......Y........",
  ".....KKKKKKKK.....",
  "...KKNNNNNNNNKK.KK",
  "..KNNNNNNNNNNNNKNK",
  ".KNNWKNNNNNNNNNNNK",
  ".KNNNNNNNNNNNNNNNK",
  ".KNNWKWKWKNNNNNNNK",
  "..KKNNNNNNNNNNNKNK",
  "....KKKKKKKKKK..KK",
];
const ANGLER_PAL: Record<string, string> = {
  K: INK,
  N: "#1E293B",
  W: "#F8FAFC",
  Y: "#FDE047",
};

export function PixelAnglerfish({ pixelSize = 3, className = "" }: { pixelSize?: number; className?: string }) {
  return (
    <div className="relative inline-flex items-center">
      <span
        aria-hidden="true"
        className="anim-angler-glow absolute left-[18px] top-[2px] w-2.5 h-2.5 rounded-full bg-yellow-300/70 pointer-events-none"
      />
      <PixelGrid grid={ANGLER_GRID} palette={ANGLER_PAL} pixelSize={pixelSize} className={className} />
    </div>
  );
}

/* ==================== 11. PIXEL ANCHOR ==================== */
const ANCHOR_GRID = [
  "....KKKK....",
  "...KS..SK...",
  "....KKKK....",
  ".....KSK....",
  "..KKKKKKKK..",
  "..KSSSSSSK..",
  ".....KSK....",
  ".....KSK....",
  ".KK..KSK..KK",
  "KSK..KSK..KSK",
  ".KSSKKSKKSSK",
  "..KKSSSSSKK.",
  "....KKKKK...",
];
const ANCHOR_PAL: Record<string, string> = {
  K: INK,
  S: "#64748B",
};

export function PixelAnchor({ pixelSize = 2.5, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={ANCHOR_GRID} palette={ANCHOR_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 12. PIXEL CRAB ==================== */
const CRAB_GRID = [
  ".KK.........KK.",
  "KRRK.......KRRK",
  "KRRK.KKKKK.KRRK",
  ".KKKRRRRRRRKKK.",
  "..KRRWKRRWKRK..",
  "..KRRRRRRRRRK..",
  ".KRRRRRRRRRRRK.",
  ".KK.KK.KK.KK.KK",
  "KK..K...K..K..KK",
];
const CRAB_PAL: Record<string, string> = {
  K: INK,
  R: "#DC4C3E",
  W: "#FFFFFF",
};

export function PixelCrab({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={CRAB_GRID} palette={CRAB_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 13. PIXEL STARFISH ==================== */
const STARFISH_GRID = [
  "....KKK....",
  "...KYYYK...",
  "KKKYYYYYKKK",
  "KYYYYYYYYYK",
  ".KKYYYYYKK.",
  "..KYYYYYK..",
  ".KYYKKKYYK.",
  ".KKK...KKK.",
];
const STARFISH_PAL: Record<string, string> = {
  K: INK,
  Y: "#FB923C",
};

export function PixelStarfish({ pixelSize = 2.5, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={STARFISH_GRID} palette={STARFISH_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 14. PIXEL CORAL ==================== */
const CORAL_GRID = [
  "..KK....KK..",
  ".KPPK..KPPK.",
  ".KPPK.KKPPK.",
  "..KPPKPPPK..",
  "KK.KPPPPK.KK",
  "KPKKPPPPKKPK",
  ".KKPPPPPPKK.",
  "...KPPPPK...",
  "..KKKKKKKK..",
];
const CORAL_PAL: Record<string, string> = {
  K: INK,
  P: "#F472B6",
};

export function PixelCoral({ pixelSize = 2.5, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={CORAL_GRID} palette={CORAL_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 15. PIXEL CRT COMPUTER ICON (PATRO-86) ==================== */
const CRT_ICON_GRID = [
  ".KKKKKKKKKKKKKKKK.",
  "KBBBBBBBBBBBBBBBBK",
  "KBKKKKKKKKKKKKKKBK",
  "KBKDDDDDDDDDDDDKBK",
  "KBKDGGGGGGDDDDDKBK",
  "KBKDDDDDDDDDDDDKBK",
  "KBKDGGGGGGGGDDDKBK",
  "KBKDDDDDDDDDDDDKBK",
  "KBKDGGDDDDDDDDDKBK",
  "KBKKKKKKKKKKKKKKBK",
  "KBBBBBBBBBBBBRRBBK",
  ".KKKKKKKKKKKKKKKK.",
  "...KSSSSSSSSSSK...",
  ".KKKKKKKKKKKKKKKK.",
  "KBBBBBBBBBBBBBBBBK",
  "KKKKKKKKKKKKKKKKKK",
];
const CRT_ICON_PAL: Record<string, string> = {
  K: INK,
  B: "#C4B89E",
  S: "#8E836D",
  D: "#04180D",
  G: "#39FF88",
  R: "#FF4D42",
};

export function PixelCRTIcon({ pixelSize = 3, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={CRT_ICON_GRID} palette={CRT_ICON_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 16. STANDALONE ANIMATED 16-BIT PIXEL DEVELOPER AVATAR ==================== */
export function PixelDeveloperAvatar({
  blinking = false,
  lookX = 0,
  waving = false,
}: {
  blinking?: boolean;
  lookX?: number;
  waving?: boolean;
}) {
  const px = lookX > 0.35 ? 1 : lookX < -0.35 ? -1 : 0;

  return (
    <svg
      viewBox="0 0 28 30"
      shapeRendering="crispEdges"
      className="w-32 h-36 sm:w-36 sm:h-40 pixel-art select-none overflow-visible"
      aria-hidden="true"
    >
      {/* Subtle Pixel Ground Shadow */}
      <rect x="7" y="28" width="14" height="2" fill="rgba(21, 25, 34, 0.14)" />
      <rect x="9" y="27" width="10" height="1" fill="rgba(21, 25, 34, 0.08)" />

      {/* Tiny Rising Pixel Bubbles / Sparkles */}
      <rect x="3" y="8" width="1" height="1" fill="#38BDF8" className="anim-bubble-1" />
      <rect x="24" y="6" width="1" height="1" fill="#7DD3FC" className="anim-bubble-2" />

      {/* Legs & Pixel Sneakers (Anchored on ground, extending seamlessly behind hoodie) */}
      {/* Left leg */}
      <rect x="9" y="20" width="4" height="7" fill="#151922" />
      <rect x="10" y="20" width="2" height="5" fill="#334155" />
      <rect x="9" y="25" width="4" height="2" fill="#151922" />
      <rect x="10" y="25" width="2" height="1" fill="#F8FAFC" />
      {/* Right leg */}
      <rect x="15" y="20" width="4" height="7" fill="#151922" />
      <rect x="16" y="20" width="2" height="5" fill="#334155" />
      <rect x="15" y="25" width="4" height="2" fill="#151922" />
      <rect x="16" y="25" width="2" height="1" fill="#F8FAFC" />

      {/* Upper Body + Head Group with Gentle Breathing Bob */}
      <g className={waving ? "animate-bounce" : "anim-ship-bob"}>
        {/* Left Arm holding tiny coffee cup / relaxed */}
        <rect x="5" y="16" width="3" height="6" fill="#151922" />
        <rect x="6" y="17" width="2" height="4" fill="#1E293B" />
        <rect x="6" y="21" width="2" height="1" fill="#F4C29F" />

        {/* Right Arm: either relaxed or raised waving! */}
        {waving ? (
          <g>
            <rect x="20" y="11" width="3" height="7" fill="#151922" />
            <rect x="21" y="12" width="1" height="5" fill="#1E293B" />
            <rect x="20" y="9" width="3" height="3" fill="#151922" />
            <rect x="21" y="10" width="2" height="2" fill="#F4C29F" />
          </g>
        ) : (
          <g>
            <rect x="20" y="16" width="3" height="6" fill="#151922" />
            <rect x="20" y="17" width="2" height="4" fill="#1E293B" />
            <rect x="20" y="21" width="2" height="1" fill="#F4C29F" />
          </g>
        )}

        {/* Developer Hoodie Torso */}
        <rect x="7" y="15" width="14" height="8" fill="#151922" />
        <rect x="8" y="16" width="12" height="6" fill="#1E293B" />
        {/* Teal hoodie drawstrings + front pocket */}
        <rect x="12" y="16" width="1" height="3" fill="#38BDF8" />
        <rect x="15" y="16" width="1" height="3" fill="#38BDF8" />
        <rect x="10" y="20" width="8" height="2" fill="#0F172A" />

        {/* Neck */}
        <rect x="12" y="13" width="4" height="3" fill="#151922" />
        <rect x="13" y="14" width="2" height="2" fill="#E5AE87" />

        {/* Ears */}
        <rect x="7" y="8" width="2" height="3" fill="#151922" />
        <rect x="8" y="9" width="1" height="1" fill="#E5AE87" />
        <rect x="19" y="8" width="2" height="3" fill="#151922" />
        <rect x="19" y="9" width="1" height="1" fill="#E5AE87" />

        {/* Head Outline */}
        <rect x="9" y="2" width="10" height="12" fill="#151922" />
        <rect x="8" y="4" width="12" height="9" fill="#151922" />

        {/* Face Skin Fill */}
        <rect x="9" y="5" width="10" height="8" fill="#F4C29F" />
        <rect x="10" y="13" width="8" height="1" fill="#E5AE87" />

        {/* Cheek Blush */}
        <rect x="9" y="10" width="1" height="1" fill="#F29E8E" />
        <rect x="18" y="10" width="1" height="1" fill="#F29E8E" />

        {/* Hair (16-bit dark slate with specular highlight) */}
        <rect x="9" y="2" width="10" height="4" fill="#1E2430" />
        <rect x="8" y="4" width="12" height="3" fill="#1E2430" />
        <rect x="9" y="6" width="2" height="1" fill="#1E2430" />
        <rect x="17" y="6" width="2" height="1" fill="#1E2430" />
        <rect x="11" y="3" width="3" height="1" fill="#334155" />
        <rect x="15" y="3" width="1" height="1" fill="#334155" />

        {/* Round Pixel Glasses */}
        <rect x="9" y="7" width="4" height="4" fill="#151922" />
        <rect x="10" y="8" width="2" height="2" fill="#FFFFFF" />
        <rect x="15" y="7" width="4" height="4" fill="#151922" />
        <rect x="16" y="8" width="2" height="2" fill="#FFFFFF" />
        <rect x="13" y="8" width="2" height="1" fill="#151922" />

        {/* Animated Eyes inside Glasses */}
        {blinking ? (
          <>
            <rect x="10" y="9" width="2" height="1" fill="#151922" />
            <rect x="16" y="9" width="2" height="1" fill="#151922" />
          </>
        ) : waving ? (
          <>
            <rect x="10" y="8" width="2" height="1" fill="#0E7490" />
            <rect x="16" y="8" width="2" height="1" fill="#0E7490" />
          </>
        ) : (
          <>
            <rect x={10 + (px > 0 ? 1 : 0)} y="8" width="1" height="2" fill="#151922" />
            <rect x={16 + (px > 0 ? 1 : 0)} y="8" width="1" height="2" fill="#151922" />
            <rect x={10 + (px > 0 ? 0 : 1)} y="8" width="1" height="1" fill="#BAE6FD" />
            <rect x={16 + (px > 0 ? 0 : 1)} y="8" width="1" height="1" fill="#BAE6FD" />
          </>
        )}

        {/* Friendly Smile */}
        {waving ? (
          <>
            <rect x="12" y="11" width="4" height="1" fill="#151922" />
            <rect x="13" y="12" width="2" height="1" fill="#DC4C3E" />
          </>
        ) : (
          <>
            <rect x="12" y="11" width="1" height="1" fill="#151922" />
            <rect x="13" y="12" width="2" height="1" fill="#151922" />
            <rect x="15" y="11" width="1" height="1" fill="#151922" />
          </>
        )}
      </g>
    </svg>
  );
}

/* ==================== 17. MALDIVES BEACH: OVERWATER THATCHED BUNGALOWS + PALMS ==================== */
const OVERWATER_VILLA_GRID = [
  "....KK..KK............................",
  "..KKGGKKGGKK..........................",
  ".KGGGGGGGGGGK.........KKKKKK..........",
  "..KKGGGGGGKK........KKTTTTTTKK........",
  ".....KBBK..........KTTTTTTTTTTK.......",
  ".....KBBK.........KTTDDDDDDDDTTK......",
  "....KBBK..........KKKKKKKKKKKKKK......",
  "....KBBK...........KWWYYYYYYWWK.......",
  "....KBBK...........KWWYYWWYYWWK.......",
  "...KBBBBK..........KWWWWWWWWWWK.......",
  "..KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK....",
  "..KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK....",
  "...KK..KK......KK......KK......KK.....",
  "...KK..KK......KK......KK......KK.....",
];
const OVERWATER_VILLA_PAL: Record<string, string> = {
  K: INK,
  G: "#15803D",
  B: "#92400E",
  T: "#D97706",
  D: "#B45309",
  W: "#FFFDF7",
  Y: "#FDE68A",
};

export function PixelOverwaterVilla({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={OVERWATER_VILLA_GRID} palette={OVERWATER_VILLA_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 18. MALDIVES BEACH: DRIFTWOOD BEACH SWING ==================== */
const BEACH_SWING_GRID = [
  "..KK............KK..",
  "...KK..........KK...",
  "....KBBBBBBBBBBK....",
  "....K.K......K.K....",
  "....K.K......K.K....",
  "....K.K......K.K....",
  "...K..K......K..K...",
  "...K.KKBBBBBBKK.K...",
  "...K.KKKKKKKKKK.K...",
  "..KK............KK..",
  "..KK............KK..",
];
const BEACH_SWING_PAL: Record<string, string> = {
  K: INK,
  B: "#B45309",
};

export function PixelBeachSwing({ pixelSize = 2.5, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={BEACH_SWING_GRID} palette={BEACH_SWING_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 19. MALDIVES BEACH: COASTAL HERON ON CORAL ROCK ==================== */
const HERON_GRID = [
  "....KKYY...",
  "...KWWK....",
  "....KWK....",
  "....KWK....",
  "....KWWKK..",
  "....KGGGWK.",
  ".....KGGGWK",
  "......KGGK.",
  "......K..K.",
  "......K..K.",
  "....KKSSSSK",
  "...KSSSSSSK",
];
const HERON_PAL: Record<string, string> = {
  K: INK,
  W: "#F8FAFC",
  G: "#94A3B8",
  Y: "#F59E0B",
  S: "#78716C",
};

export function PixelHeron({ pixelSize = 2.5, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={HERON_GRID} palette={HERON_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 20. MALDIVES LAGOON: GLIDING MANTA RAY ==================== */
const MANTA_RAY_GRID = [
  "........KK............",
  "......KKSSK...........",
  "....KKSSSSSK..........",
  "..KKSSSSSSSSK.........",
  ".KSSWWSSSSSSSK........",
  "KSSWWWWSSSSSSSSKKKKKKK",
  ".KSSWWSSSSSSSK........",
  "..KKSSSSSSSSK.........",
  "....KKSSSSSK..........",
  "......KKSSK...........",
  "........KK............",
];
const MANTA_RAY_PAL: Record<string, string> = {
  K: INK,
  S: "#0E7490",
  W: "#BAE6FD",
};

export function PixelMantaRay({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={MANTA_RAY_GRID} palette={MANTA_RAY_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 21. MALDIVES LAGOON: SPOTTED WHALE SHARK ==================== */
const WHALE_SHARK_GRID = [
  "...........KKKK..............",
  ".........KKBBBBK.............",
  "....KKKKKBBBBBBBK..........KK",
  "..KKBBWBBWBBWBBBBKK.......KBK",
  ".KBBWBBWBBWBBWBBBBBKK....KBBK",
  "KBBBBWBBWBBWBBWBBBBBBKKKKBBBK",
  "KBBKBBBBBBBBBBBBBBBBBBBBBBBK.",
  "KWWWWWWWWWWWWWWBBBBBBBBBBKK..",
  ".KKKKKKKKKKKKKKKKKKKKKKK.....",
];
const WHALE_SHARK_PAL: Record<string, string> = {
  K: INK,
  B: "#1E3A5F",
  W: "#E0F2FE",
};

export function PixelWhaleShark({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={WHALE_SHARK_GRID} palette={WHALE_SHARK_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 22. LIVING 16-BIT MALDIVES BEACH & LAGOON PANORAMA ==================== */
export function PixelShoreHorizon() {
  const [note, setNote] = useState<string | null>(null);

  const triggerNote = (msg: string) => {
    setNote(msg);
    setTimeout(() => setNote((prev) => (prev === msg ? null : prev)), 2400);
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-2 pb-4 select-none">
      {/* Upper Beach & Lagoon Surface: Overwater Villa + Driftwood Swing + Leaping Dolphin Pod + Coastal Heron */}
      <div className="relative h-28 sm:h-32 flex items-end justify-between px-2 overflow-visible">
        {/* Soaring Coastal Seagulls */}
        <div
          aria-hidden="true"
          className="anim-gull-fly hidden sm:block absolute top-1 left-[24%] pointer-events-none opacity-85"
        >
          <PixelSeagull pixelSize={2.3} />
        </div>
        <div
          aria-hidden="true"
          className="anim-gull-fly-2 hidden sm:block absolute top-4 left-[60%] pointer-events-none opacity-75"
        >
          <PixelSeagull pixelSize={2} />
        </div>

        {/* Left: Overwater Thatched Bungalows & Palm Jetty + Driftwood Swing */}
        <div className="flex items-end gap-3 -mb-1 shrink-0">
          <button
            type="button"
            onClick={() => triggerNote("overwater jetty · turquoise lagoon")}
            title="Click the overwater bungalows!"
            className="cursor-pointer group focus:outline-none"
          >
            <PixelOverwaterVilla pixelSize={2.5} className="transition-transform group-hover:scale-105" />
          </button>
          <button
            type="button"
            onClick={() => triggerNote("driftwood beach swing · white sandbar")}
            title="Click the driftwood swing!"
            className="hidden md:block cursor-pointer group focus:outline-none"
          >
            <PixelBeachSwing pixelSize={2.3} className="transition-transform group-hover:-rotate-2" />
          </button>
        </div>

        {/* Center: Pod of 2 Leaping Dolphins + Bioluminescent / Lagoon Caption */}
        <button
          type="button"
          onClick={() => triggerNote("toggle dark mode for bioluminescent night surf!")}
          title="Click the dolphin pod!"
          className="hidden sm:flex flex-col items-center -mb-1 cursor-pointer focus:outline-none relative"
        >
          <div className="relative flex items-end gap-1">
            <div className="anim-dolphin-leap">
              <PixelDolphin pixelSize={2.6} />
            </div>
            <div className="anim-dolphin-leap opacity-90" style={{ animationDelay: "0.45s" }}>
              <PixelDolphin pixelSize={2.1} />
            </div>
            <span aria-hidden="true" className="anim-bubble-1 absolute -bottom-1 left-2 w-1.5 h-1.5 bg-cyan-400" />
            <span aria-hidden="true" className="anim-bubble-2 absolute -bottom-1 right-2 w-1.5 h-1.5 bg-sky-300" />
          </div>
          <span className="font-caveat text-xs text-[var(--desk-muted)] mt-1">
            {note || "turquoise lagoon · dive below"}
          </span>
        </button>

        {/* Right: Coastal Heron on Coral Rock + Cruising Research Boat */}
        <div className="flex items-end gap-3 -mb-1 shrink-0">
          <button
            type="button"
            onClick={() => triggerNote("coastal heron watching the shallow reef")}
            title="Click the heron!"
            className="hidden md:block cursor-pointer group focus:outline-none"
          >
            <PixelHeron pixelSize={2.4} className="transition-transform group-hover:scale-105" />
          </button>
          <button
            type="button"
            onClick={() => triggerNote("clear lagoon · whale shark spotted below!")}
            title="Click the boat!"
            className="cursor-pointer group focus:outline-none"
          >
            <div className="anim-ship-cruise relative">
              <span
                aria-hidden="true"
                className="anim-smoke-1 absolute -top-3 right-[20px] w-2 h-2 bg-slate-300/90 border border-slate-500/40"
              />
              <PixelResearchShip pixelSize={2.5} className="transition-transform group-hover:scale-105" />
            </div>
          </button>
        </div>
      </div>

      {/* Dual-Layer Flowing Turquoise / Bioluminescent Pixel Surf Line */}
      <div aria-hidden="true" className="relative h-6 overflow-hidden">
        <div className="anim-pixel-wave-slow flex w-[calc(100%+128px)] opacity-55">
          <svg
            viewBox="0 0 1120 12"
            preserveAspectRatio="none"
            shapeRendering="crispEdges"
            className="w-full h-3 text-cyan-400"
          >
            {Array.from({ length: 35 }).map((_, i) => {
              const x = i * 32;
              return (
                <g key={i} fill="currentColor">
                  <rect x={x} y="6" width="8" height="2" />
                  <rect x={x + 8} y="4" width="8" height="2" />
                  <rect x={x + 16} y="6" width="8" height="2" />
                  <rect x={x + 24} y="8" width="8" height="2" />
                </g>
              );
            })}
          </svg>
        </div>

        <div className="anim-pixel-wave -mt-1.5 flex w-[calc(100%+128px)]">
          <svg
            viewBox="0 0 1120 14"
            preserveAspectRatio="none"
            shapeRendering="crispEdges"
            className="w-full h-3.5 text-[#0891B2] dark:text-[#00D2FF]"
          >
            {Array.from({ length: 35 }).map((_, i) => {
              const x = i * 32;
              return (
                <g key={i}>
                  <rect x={x + 4} y="2" width="6" height="2" fill="#A5F3FC" />
                  <rect x={x} y="6" width="6" height="2" fill="currentColor" />
                  <rect x={x + 6} y="4" width="10" height="2" fill="currentColor" />
                  <rect x={x + 16} y="6" width="6" height="2" fill="currentColor" />
                  <rect x={x + 22} y="8" width="10" height="2" fill="currentColor" />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Crystal-Clear Shallow Lagoon Band Beneath the Surf: Gliding Manta Ray, Sea Turtle & Spotted Whale Shark */}
      <div className="relative mt-2 px-4 flex items-center justify-between gap-4 opacity-95">
        <div aria-hidden="true" className="anim-fish-swim flex items-center gap-2">
          <PixelMantaRay pixelSize={2.3} />
          <span className="hidden sm:inline font-caveat text-[11px] text-[var(--desk-muted)]">manta ray</span>
        </div>

        <div aria-hidden="true" className="hidden sm:flex items-center gap-2 anim-turtle-glide">
          <PixelSeaTurtle pixelSize={2.3} />
          <span className="font-caveat text-[11px] text-[var(--desk-muted)]">reef turtle</span>
        </div>

        <button
          type="button"
          onClick={() => triggerNote("gentle giant · spotted whale shark cruising the reef")}
          className="anim-whale-glide flex items-center gap-2 cursor-pointer focus:outline-none group"
        >
          <span className="hidden sm:inline font-caveat text-[11px] text-[var(--desk-muted)]">whale shark</span>
          <PixelWhaleShark pixelSize={2.5} className="group-hover:scale-105 transition-transform" />
        </button>
      </div>
    </div>
  );
}
