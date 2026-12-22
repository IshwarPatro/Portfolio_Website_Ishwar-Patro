"use client";

import React, { useEffect, useRef } from "react";

interface PixelGridProps {
  grid: string[];
  palette: Record<string, string>;
  pixelSize?: number;
  className?: string;
}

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
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) {
        run++;
      }
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={run} height={1} fill={palette[ch]} />);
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

/* ==================== 1. DUNE: SNAKE-UNDULATING IN-AND-OUT-OF-SAND SHAI-HULUD ==================== */
export function PixelSandworm({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const w = Math.round(pixelSize * 112); // ~291px wide desert dune runway
  const h = Math.round(pixelSize * 34);  // ~88px tall; sand surface sits near bottom (y~76) right above label!

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const img = new Image();
    img.src = "/sprites/dune-sandworm-straight.png";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sandBaseY = h * 0.88; // sits right at bottom rim above "shai-hulud · arrakis"
    const duneY = (x: number) => sandBaseY + Math.sin(x * 0.032 + 0.4) * 2.5;

    // Precompute true-arc-length sinusoidal desert path (peaks arch ABOVE sand, troughs dive BELOW!)
    interface CurveSample {
      x: number;
      y: number;
      ang: number;
      s: number;
    }
    const curve: CurveSample[] = [];
    const waveLen = w * 0.62;
    const archAmp = h * 0.56;
    const centerDepthOffset = h * 0.16;
    let totalS = 0;

    const pathY = (x: number) =>
      duneY(x) + centerDepthOffset - archAmp * Math.sin(((x - 16) / waveLen) * Math.PI * 2);

    for (let x = -w * 0.95; x <= w * 1.95; x += 2) {
      const y = pathY(x);
      const yPrev = pathY(x - 2);
      const yNext = pathY(x + 2);
      const ang = Math.atan2(yNext - yPrev, 4);
      if (curve.length > 0) {
        const prev = curve[curve.length - 1];
        totalS += Math.hypot(x - prev.x, y - prev.y);
      }
      curve.push({ x, y, ang, s: totalS });
    }

    // Arc length indices where x enters left edge and exits right edge
    const enterIdx = curve.findIndex((p) => p.x >= -12);
    const exitIdx = curve.findIndex((p) => p.x >= w + 18);
    const enterS = enterIdx >= 0 ? curve[enterIdx].s : totalS * 0.28;
    const exitS = exitIdx >= 0 ? curve[exitIdx].s : totalS * 0.68;

    const sampleCurve = (targetS: number): CurveSample => {
      let lo = 0;
      let hi = curve.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (curve[mid].s < targetS) lo = mid + 1;
        else hi = mid;
      }
      return curve[lo];
    };

    interface SandGrain {
      x: number;
      y: number;
      vx: number;
      vy: number;
      age: number;
      maxAge: number;
      size: number;
      color: string;
    }
    let grains: SandGrain[] = [];
    const grainColors = ["#FEF3C7", "#F59E0B", "#B45309", "#78350F"];

    const wormArcLen = w * 0.80;
    const speed = 66; // steady serpentine pace along the tunnel curve
    let dir: 1 | -1 = 1;
    let headS = enterS + wormArcLen * 0.76; // start mid-breach arching out & in of sand!
    let pauseTimer = 0;
    let raf = 0;
    let last: number | null = null;
    let sprayCooldown = 0;

    const drawFrame = (dt: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);

      if (!img.complete || img.naturalWidth === 0) return;

      // 1. Track points where worm intersects sand surface for dune craters & spray
      const breachXs: number[] = [];
      const slices = 52;
      const srcW = img.naturalWidth;
      const srcH = img.naturalHeight;
      const targetScale = (w * 0.74) / srcW;
      const sliceSrcW = srcW / slices;
      const drawH = srcH * targetScale;

      let prevAbove: boolean | null = null;
      const sampledSpine: { px: number; py: number; ang: number; sx: number }[] = [];

      for (let i = 0; i < slices; i++) {
        const u = i / (slices - 1); // 0 = tail, 1 = jaws
        const sPos = headS - (1 - u) * wormArcLen;
        if (sPos < 0 || sPos > totalS) {
          prevAbove = null;
          continue;
        }
        const pt = sampleCurve(sPos);
        const worldX = dir === 1 ? pt.x : w - pt.x;
        const surfY = duneY(worldX);
        const above = pt.y < surfY + 4;
        if (prevAbove !== null && prevAbove !== above && worldX > 8 && worldX < w - 8) {
          breachXs.push(worldX);
        }
        prevAbove = above;
        sampledSpine.push({ px: pt.x, py: pt.y, ang: pt.ang, sx: i * sliceSrcW });
      }

      // Spawn crisp pixel sand burst grains at each active breach point
      sprayCooldown -= dt;
      if (!reduced && pauseTimer <= 0 && sprayCooldown <= 0 && breachXs.length > 0) {
        sprayCooldown = 0.07;
        for (const bx of breachXs) {
          grains.push({
            x: bx + (Math.random() - 0.5) * 10,
            y: duneY(bx) - 1,
            vx: (Math.random() - 0.5) * 44,
            vy: -(36 + Math.random() * 52),
            age: 0,
            maxAge: 0.45 + Math.random() * 0.28,
            size: Math.random() > 0.4 ? 2 : 3,
            color: grainColors[Math.floor(Math.random() * grainColors.length)],
          });
        }
      }

      // 2. Clip strictly ABOVE the dune horizon so buried tail/body disappear seamlessly into Arrakis sand!
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      for (let x = w; x >= 0; x -= 6) {
        ctx.lineTo(x, duneY(x));
      }
      ctx.closePath();
      ctx.clip();

      // Mirror canvas horizontally on reverse pass so jaws lead right-to-left too!
      ctx.save();
      if (dir === -1) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }

      // Draw overlapping 16-bit body slices from tail -> jaws along tangent curve
      for (let i = 0; i < sampledSpine.length; i++) {
        const seg = sampledSpine[i];
        if (seg.px < -30 || seg.px > w + 30) continue;
        // Skip slices far below sand (already clipped, optimization)
        if (seg.py > sandBaseY + drawH * 0.65) continue;

        const padSrc = 1.4;
        const sx0 = Math.max(0, seg.sx - padSrc * 0.5);
        const sw0 = Math.min(srcW - sx0, sliceSrcW + padSrc);
        const dw0 = sw0 * targetScale;

        ctx.save();
        ctx.translate(seg.px, seg.py);
        ctx.rotate(seg.ang);
        ctx.drawImage(img, sx0, 0, sw0, srcH, -dw0 * 0.5, -drawH * 0.5, dw0, drawH);
        ctx.restore();
      }

      ctx.restore();
      ctx.restore(); // remove sand clip

      // 3. Subtle 16-bit sand dune surface ripple + active pixel craters where worm breaches sand!
      ctx.fillStyle = "rgba(154, 91, 44, 0.35)";
      for (let x = 10; x < w - 10; x += 6) {
        if ((x / 6) % 2 === 0) {
          ctx.fillRect(x, Math.round(duneY(x)), 3, 1);
        }
      }
      for (const bx of breachXs) {
        const by = Math.round(duneY(bx));
        for (let dx = -16; dx <= 16; dx += 2) {
          const ridgeH = Math.max(1, Math.round((1 - Math.abs(dx) / 18) * 3));
          ctx.fillStyle = Math.abs(dx) < 8 ? "#78350F" : "#9A5B2C";
          ctx.fillRect(Math.round(bx + dx), by - ridgeH + 1, 2, ridgeH);
          if (Math.abs(dx) % 4 === 0) {
            ctx.fillStyle = "#FDE68A";
            ctx.fillRect(Math.round(bx + dx), by - ridgeH, 2, 1);
          }
        }
      }

      // 4. Update & draw flying pixel sand grains (plus subterranean tremor grains while burrowing)
      if (!reduced && pauseTimer > 0 && Math.random() < 0.35) {
        const tx = 40 + Math.random() * (w - 80);
        grains.push({
          x: tx,
          y: duneY(tx),
          vx: (Math.random() - 0.5) * 14,
          vy: -(14 + Math.random() * 18),
          age: 0,
          maxAge: 0.35,
          size: 2,
          color: "#B45309",
        });
      }

      grains = grains.filter((g) => {
        g.age += dt;
        if (g.age >= g.maxAge) return false;
        g.vy += 175 * dt;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        ctx.globalAlpha = Math.max(0, 1 - g.age / g.maxAge);
        ctx.fillStyle = g.color;
        ctx.fillRect(Math.round(g.x), Math.round(g.y), g.size, g.size);
        ctx.globalAlpha = 1;
        return true;
      });
    };

    const tick = (now: number) => {
      if (last === null) last = now;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;

      if (!reduced) {
        if (pauseTimer > 0) {
          pauseTimer -= dt;
          if (pauseTimer <= 0) {
            dir = dir === 1 ? -1 : 1;
            headS = enterS - 10; // jaws begin emerging smoothly at left/right breach!
          }
        } else {
          headS += speed * dt;
          if (headS >= exitS + wormArcLen) {
            pauseTimer = 0.55;
          }
        }
      }

      drawFrame(dt);
      if (!reduced) raf = requestAnimationFrame(tick);
    };

    img.onload = () => {
      drawFrame(0);
      if (!reduced) {
        raf = requestAnimationFrame(tick);
      }
    };
    if (img.complete && img.naturalWidth > 0) {
      drawFrame(0);
      if (!reduced) raf = requestAnimationFrame(tick);
    }

    return () => cancelAnimationFrame(raf);
  }, [w, h]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Shai-Hulud Sandworm slithering through Arrakis sand"
      className={`pixel-art select-none shrink-0 pointer-events-none ${className}`}
    />
  );
}

/* ==================== 2. DUNE: HIGH-DETAIL 16-BIT DRAGONFLY ORNITHOPTER ==================== */
export function PixelOrnithopter({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const w = Math.round(pixelSize * 34);
  return (
    <img
      src="/sprites/dune-ornithopter.png"
      alt="Dune Ornithopter"
      draggable={false}
      style={{ width: `${w}px` }}
      className={`h-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

/* ==================== 2B. DUNE: ARRAKEEN BRUTALIST CITADEL & MESA SPIRES ==================== */
const ARRAKEEN_GRID = [
  "......KK..........................KK....",
  ".....KMMK........................KMMK...",
  "....KMMMMK......KKKKKKKK........KMMMMK..",
  "....KMMMMK.....KDDDDDDDDK......KMMMMMMK.",
  "...KMMMMMMK...KKSSSSSSSSKK....KMMMMMMMMK",
  "...KMMMMMMK..KSSDDDDDDDDSSK..KMMMMMMMMMM",
  "..KMMMMMMMMKKSSDDYYYYYYDDSSKKMMMMMMMMMMM",
  "..KMMMMMMMMKSSDDDDDDDDDDDDSSKMMMMMMMMMMM",
  ".KMMMMMMMMMKSSDDDDKKKKDDDDSSKMMMMMMMMMMM",
  "KDDDDDDDDDDKKKKKKKKKKKKKKKKKKDDDDDDDDDDK",
];
const ARRAKEEN_PAL: Record<string, string> = {
  K: INK,
  M: "#9A5B2C",
  D: "#78350F",
  S: "#B89D7A",
  Y: "#FDE68A",
};

export function PixelArrakeenCitadel({ pixelSize = 2.5, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={ARRAKEEN_GRID} palette={ARRAKEEN_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 2C. DUNE: HIGH-DETAIL 16-BIT SPICE HARVESTER CRAWLER ==================== */
export function PixelSpiceHarvester({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const w = Math.round(pixelSize * 42);
  return (
    <div className={`relative inline-flex items-end ${className}`}>
      <img
        src="/sprites/dune-harvester.png"
        alt="Dune Spice Harvester"
        draggable={false}
        style={{ width: `${w}px` }}
        className="h-auto pixel-art select-none shrink-0"
      />
    </div>
  );
}

/* ==================== 3. DUNE / STAR WARS: PIXEL TWIN SUNS ==================== */
const TWIN_SUNS_GRID = [
  "...KKKK.............",
  ".KKYYYYKK...........",
  "KYYWWWWYYK..........",
  "KYWYYYYYYK....KKK...",
  "KYYYYYYYYK..KKOOOKK.",
  ".KKYYYYKK..KOOYYYYOK",
  "...KKKK....KOOOOOOOK",
  "............KKOOOKK.",
  "..............KKK...",
];
const TWIN_SUNS_PAL: Record<string, string> = {
  K: "#B45309",
  Y: "#FDE047",
  W: "#FEFCE8",
  O: "#FB923C",
};

export function PixelTwinSuns({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={TWIN_SUNS_GRID} palette={TWIN_SUNS_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 4. FOUNDATION: HIGH-DETAIL 16-BIT PRIME RADIANT ==================== */
export function PixelPrimeRadiant({ pixelSize = 2.8, className = "" }: { pixelSize?: number; className?: string }) {
  const s = Math.round(pixelSize * 20);
  return (
    <img
      src="/sprites/foundation-prime-radiant.png"
      alt="Foundation Prime Radiant"
      draggable={false}
      style={{ width: `${s}px`, height: `${s}px` }}
      className={`object-contain pixel-art select-none shrink-0 ${className}`}
    />
  );
}

/* ==================== 5. FOUNDATION: HIGH-DETAIL 16-BIT VERTICAL SINGULARITY JUMP SHIP FLEET ==================== */
export function PixelJumpShip({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  const h = Math.round(pixelSize * 34);
  return (
    <img
      src="/sprites/foundation-jumpship.png"
      alt="Foundation Imperial Jumpship"
      draggable={false}
      style={{ height: `${h}px` }}
      className={`w-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelRubiconJumpShip({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const h = Math.round(pixelSize * 30);
  return (
    <img
      src="/sprites/foundation-rubicon.png"
      alt="Imperial Jumpship Rubicon"
      draggable={false}
      style={{ height: `${h}px` }}
      className={`w-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelCommercialJumpShip({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const h = Math.round(pixelSize * 27);
  return (
    <img
      src="/sprites/foundation-commercial.png"
      alt="Foundation Commercial Jumpship"
      draggable={false}
      style={{ height: `${h}px` }}
      className={`w-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelAegisWarship({ pixelSize = 2.5, className = "" }: { pixelSize?: number; className?: string }) {
  const h = Math.round(pixelSize * 38);
  return (
    <img
      src="/sprites/foundation-aegis.png"
      alt="Foundation Aegis Type Warship"
      draggable={false}
      style={{ height: `${h}px` }}
      className={`w-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelSlowship({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const w = Math.round(pixelSize * 46);
  return (
    <img
      src="/sprites/foundation-slowship.png"
      alt="Foundation Imperative Class Slowship"
      draggable={false}
      style={{ width: `${w}px` }}
      className={`h-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelRavenCruiser({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const w = Math.round(pixelSize * 44);
  return (
    <img
      src="/sprites/foundation-raven.png"
      alt="Foundation Raven Warship"
      draggable={false}
      style={{ width: `${w}px` }}
      className={`h-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelHeavyShuttle({ pixelSize = 2.2, className = "" }: { pixelSize?: number; className?: string }) {
  const w = Math.round(pixelSize * 34);
  return (
    <img
      src="/sprites/foundation-shuttle.png"
      alt="Foundation Imperial Heavy Shuttle"
      draggable={false}
      style={{ width: `${w}px` }}
      className={`h-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

/**
 * 1000m INVICTUS Jump Ship: 3 nested concentric 16-bit gimbal rings
 * spinning along independent 3D spherical axes inside a preserve-3d stage.
 */
export function PixelInvictusRingShip({ size = 156, className = "" }: { size?: number; className?: string }) {
  return (
    <div
      style={{ width: `${size}px`, height: `${size}px`, perspective: "620px" }}
      className={`relative shrink-0 select-none ${className}`}
    >
      <div
        style={{ transformStyle: "preserve-3d" }}
        className="relative w-full h-full flex items-center justify-center"
      >
        {/* Central Singularity Core Glow */}
        <span
          aria-hidden="true"
          className="absolute w-5 h-5 rounded-full bg-sky-300/45 blur-[3px] animate-pulse pointer-events-none"
        />
        <span
          aria-hidden="true"
          className="absolute w-1.5 h-1.5 bg-amber-100 pointer-events-none"
        />

        {/* Ring 1: Massive Outer Armored Ring */}
        <img
          src="/sprites/foundation-invictus-outer.png"
          alt="Invictus Outer Gimbal Ring"
          draggable={false}
          style={{ width: `${size}px`, height: `${size}px` }}
          className="anim-invictus-outer absolute inset-0 object-contain pixel-art pointer-events-none"
        />

        {/* Ring 2: Middle Gimbal Ring with Docking Struts */}
        <img
          src="/sprites/foundation-invictus-mid.png"
          alt="Invictus Middle Gimbal Ring"
          draggable={false}
          style={{ width: `${size}px`, height: `${size}px` }}
          className="anim-invictus-mid absolute inset-0 object-contain pixel-art pointer-events-none"
        />

        {/* Ring 3: Inner Singularity Ring + Cathedral Bridge */}
        <img
          src="/sprites/foundation-invictus-inner.png"
          alt="Invictus Inner Command Ring"
          draggable={false}
          style={{ width: `${size}px`, height: `${size}px` }}
          className="anim-invictus-inner absolute inset-0 object-contain pixel-art pointer-events-none"
        />
      </div>
    </div>
  );
}

/* ==================== 5B. FOUNDATION: HIGH-DETAIL 16-BIT TERMINUS VAULT MONOLITH ==================== */
export function PixelVaultMonolith({ pixelSize = 2.7, className = "" }: { pixelSize?: number; className?: string }) {
  const h = Math.round(pixelSize * 27);
  return (
    <div className={`relative inline-flex flex-col items-center ${className}`}>
      <div className="relative anim-jelly-pulse">
        <span
          aria-hidden="true"
          className="anim-angler-glow absolute inset-1 rounded-full bg-amber-300/25 pointer-events-none"
        />
        <img
          src="/sprites/foundation-vault.png"
          alt="Foundation Terminus Vault"
          draggable={false}
          style={{ height: `${h}px` }}
          className="w-auto pixel-art select-none shrink-0"
        />
      </div>
      <span aria-hidden="true" className="w-8 h-1 bg-amber-300/65 mt-1 block" />
    </div>
  );
}

/* ==================== 6. INTERSTELLAR: HIGH-DETAIL 16-BIT GARGANTUA BLACK HOLE ==================== */
export function PixelGargantua({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  const w = Math.round(pixelSize * 36);
  return (
    <img
      src="/sprites/interstellar-gargantua.png"
      alt="Interstellar Gargantua Black Hole"
      draggable={false}
      style={{ width: `${w}px` }}
      className={`h-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

/* ==================== 7. INTERSTELLAR: HIGH-DETAIL 16-BIT ENDURANCE RING SHIP ==================== */
export function PixelEndurance({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const s = Math.round(pixelSize * 24);
  return (
    <img
      src="/sprites/interstellar-endurance.png"
      alt="Interstellar Endurance Ring Ship"
      draggable={false}
      style={{ width: `${s}px`, height: `${s}px` }}
      className={`object-contain pixel-art select-none shrink-0 ${className}`}
    />
  );
}

/* ==================== 7B. INTERSTELLAR: TARS MONOLITH & FLIGHT CONSOLE ==================== */
export function PixelTARS({ pixelSize = 2.5, className = "" }: { pixelSize?: number; className?: string }) {
  const h = Math.round(pixelSize * 24);
  return (
    <img
      src="/sprites/interstellar-tars.png"
      alt="TARS Robot"
      draggable={false}
      style={{ height: `${h}px` }}
      className={`w-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelInterstellarConsole({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  const w = Math.round(pixelSize * 24);
  return (
    <img
      src="/sprites/interstellar-console.png"
      alt="Endurance Flight Computer"
      draggable={false}
      style={{ width: `${w}px` }}
      className={`h-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

/* ==================== 8. PIRATE MAP: PIXEL COMPASS ROSE ==================== */
const COMPASS_GRID = [
  "......KK......",
  ".....KRRK.....",
  ".....KRRK.....",
  "....KRRRRK....",
  ".KKKKWWWWKKKK.",
  "KWWWWKYYKWWWWK",
  "KWWWWKYYKWWWWK",
  ".KKKKWWWWKKKK.",
  "....KSSSSK....",
  ".....KSSK.....",
  ".....KSSK.....",
  "......KK......",
];
const COMPASS_PAL: Record<string, string> = {
  K: INK,
  R: "#DC4C3E",
  W: "#FFFDF7",
  Y: "#FACC15",
  S: "#64748B",
};

export function PixelCompassRose({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={COMPASS_GRID} palette={COMPASS_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 9. DUNE: PIXEL ARRAKIS DESERT PLANET ==================== */
const ARRAKIS_PLANET_GRID = [
  "......KKKKKK......",
  "....KKOOOOOOKK....",
  "...KOOYYYYOOOOK...",
  "..KOYWWWWYYOOOOK..",
  ".KOOYYYYYOOODDDDK.",
  ".KOOOOOOODDDDDDDK.",
  ".KOODDDDDDDDDDDDK.",
  ".KOOODDDDDDDDDDDK.",
  "..KOOOOOODDDDDDK..",
  "...KKOOOOODDDKK...",
  ".....KKKKKKKK.....",
];
const ARRAKIS_PLANET_PAL: Record<string, string> = {
  K: INK,
  O: "#EA580C",
  Y: "#F59E0B",
  W: "#FEF3C7",
  D: "#92400E",
};

export function PixelArrakisPlanet({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={ARRAKIS_PLANET_GRID} palette={ARRAKIS_PLANET_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 10. FOUNDATION: TRANTOR CONCENTRIC ORBITAL RINGS ==================== */
const TRANTOR_GRID = [
  "......KKKKKKKKKK......",
  "....KKGGGGGGGGGGKK....",
  "...KGGKKKKKKKKKKGGK...",
  "..KGGK..KKKKKK..KGGK..",
  ".KGGK..KYYYYYYK..KGGK.",
  "KGGK..KYKKKKKKYK..KGGK",
  "KGGK..KYKCCCCKYK..KGGK",
  "KGGK..KYKKKKKKYK..KGGK",
  ".KGGK..KYYYYYYK..KGGK.",
  "..KGGK..KKKKKK..KGGK..",
  "...KGGKKKKKKKKKKGGK...",
  "....KKGGGGGGGGGGKK....",
  "......KKKKKKKKKK......",
];
const TRANTOR_PAL: Record<string, string> = {
  K: INK,
  G: "#B45309",
  Y: "#F5C451",
  C: "#38BDF8",
};

export function PixelTrantor({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={TRANTOR_GRID} palette={TRANTOR_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 12. INTERSTELLAR: PIXEL RINGED PLANET (SATURN / GARGANTUA SYSTEM) ==================== */
const RINGED_PLANET_GRID = [
  ".........KKKKKK.........",
  ".......KKBBBBBBKK.......",
  "......KBBCCCCCCBBK......",
  ".....KBBCCCCCCCCBBK..KKK",
  "....KBBBCCCCCCCCBBKKYYYK",
  "..KKKBBBCCCCCCCCBBKYYKK.",
  "KKYYYKBBBBBBBBBBKYYKK...",
  "KYYYYKKBBBBBBBBKYYK.....",
  ".KKYYYYKKKKKKKKKK.......",
  "...KKYYYYYYKKBBK........",
  ".....KKKKKKKKK..........",
];
const RINGED_PLANET_PAL: Record<string, string> = {
  K: INK,
  B: "#475569",
  C: "#94A3B8",
  Y: "#FDE68A",
};

export function PixelRingedPlanet({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={RINGED_PLANET_GRID} palette={RINGED_PLANET_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 13. INTERSTELLAR: PIXEL COOPER STATION ORBITAL RING SETTLEMENT ==================== */
const COOPER_STATION_GRID = [
  ".....KKKKKKKKKKKK.....",
  "...KKSSSSSSSSSSSSKK...",
  "..KSSGGGGGGGGGGGGSSK..",
  ".KSSGCCCCCCCCCCCCGSSK.",
  "KSSGGCCCCCCCCCCCCGGSSK",
  "KSSGGGGGGGGGGGGGGGGSSK",
  ".KSSGCCCCCCCCCCCCGSSK.",
  "..KSSGGGGGGGGGGGGSSK..",
  "...KKSSSSSSSSSSSSKK...",
  ".....KKKKKKKKKKKK.....",
];
const COOPER_STATION_PAL: Record<string, string> = {
  K: INK,
  S: "#CBD5E1",
  G: "#4ADE80",
  C: "#38BDF8",
};

export function PixelCooperStation({ pixelSize = 2.5, className = "" }: { pixelSize?: number; className?: string }) {
  return <PixelGrid grid={COOPER_STATION_GRID} palette={COOPER_STATION_PAL} pixelSize={pixelSize} className={className} />;
}

/* ==================== 9. PIRATE MAP: WOODEN SCROLL ROLLER BAR ==================== */
export function PixelScrollRoller({ label }: { label?: string }) {
  return (
    <div aria-hidden="true" className="w-full flex items-center justify-center select-none my-1">
      {/* Left Wooden Knob */}
      <div className="w-4 h-6 bg-[#92400E] border-2 border-[#151922] shadow-[inset_2px_2px_0_#D97706] shrink-0" />
      <div className="w-2.5 h-5 bg-[#B45309] border-y-2 border-[#151922] shrink-0" />
      {/* Main Wooden Roller Rod */}
      <div
        className="flex-1 h-4 bg-[#C28546] border-y-2 border-[#151922] flex items-center justify-center relative"
        style={{
          boxShadow: "inset 0 2px 0 #E6B57A, inset 0 -2px 0 #8C5523",
        }}
      >
        {label && (
          <span className="px-2.5 py-0.5 bg-[#F5EAD3] border-2 border-[#151922] font-pixel text-[7.5px] text-[#5C3A1E] tracking-wider shadow-[2px_2px_0_#151922]">
            {label}
          </span>
        )}
      </div>
      <div className="w-2.5 h-5 bg-[#B45309] border-y-2 border-[#151922] shrink-0" />
      {/* Right Wooden Knob */}
      <div className="w-4 h-6 bg-[#92400E] border-2 border-[#151922] shadow-[inset_2px_2px_0_#D97706] shrink-0" />
    </div>
  );
}

/* ==================== 10. PIXEL DUNE SAND-WAVE DIVIDER + BOTTOM WORM & CORIOLIS STORM ==================== */
export function PixelCoriolisStorm({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const H = 120;
    let W = Math.max(320, wrap.clientWidth || 960);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      W = Math.max(320, wrap.clientWidth || 960);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(wrap);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const groundY = 104;

    interface DustParticle {
      x: number;
      y: number;
      speed: number;
      len: number;
      size: number;
      color: string;
      alpha: number;
    }
    const stormPalette = ["#78350F", "#9A5B2C", "#B45309", "#D97706", "#FDE68A"];
    const gusts: DustParticle[] = Array.from({ length: 84 }, (_, idx) => ({
      x: Math.random() * W,
      y: 16 + Math.random() * (groundY - 12),
      speed: 145 + Math.random() * 195,
      len: idx < 28 ? 14 + Math.random() * 28 : 0,
      size: idx < 28 ? 2 : Math.random() > 0.45 ? 3 : 2,
      color: stormPalette[Math.floor(Math.random() * stormPalette.length)],
      alpha: 0.35 + Math.random() * 0.55,
    }));

    const windDir: 1 | -1 = -1;
    let stormPhase = W * 0.65;
    let elapsed = 0;
    let raf = 0;
    let last: number | null = null;

    const drawHaboobWall = (wx: number, t: number) => {
      const s = 3;
      ctx.save();
      ctx.translate(Math.round(wx), 96);
      ctx.scale(windDir, 1);

      const churn = Math.round(Math.sin(t * 7) * 1.5);
      const layers: [number, number, number, number, string][] = [
        [-48, -28 + churn, 56, 26, "rgba(217, 119, 6, 0.24)"],
        [-64, -18 - churn, 74, 18, "rgba(180, 83, 9, 0.28)"],
        [-32, -38 + churn, 44, 36, "rgba(154, 91, 44, 0.34)"],
        [-14, -46 - churn, 30, 44, "rgba(120, 53, 15, 0.36)"],
        [8,  -36 + churn, 16, 32, "rgba(180, 83, 9, 0.40)"],
        [18, -24,         10, 22, "rgba(245, 158, 11, 0.38)"],
        [-4, -48 - churn, 20, 4,  "rgba(253, 230, 138, 0.36)"],
        [-26,-40 + churn, 18, 3,  "rgba(253, 230, 138, 0.26)"],
      ];
      for (const [rx, ry, rw, rh, fill] of layers) {
        ctx.fillStyle = fill;
        ctx.fillRect(rx * s, ry * (s * 0.65), rw * s, rh * (s * 0.65));
      }

      if (!reduced && Math.sin(t * 17) > 0.88) {
        ctx.fillStyle = "rgba(253, 224, 71, 0.78)";
        ctx.fillRect(2 * s, -30, 3, 12);
        ctx.fillRect(5 * s, -18, 3, 10);
      }

      ctx.restore();
    };

    const render = (now: number) => {
      if (last === null) last = now;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      elapsed += dt;

      if (!reduced) {
        stormPhase += windDir * 115 * dt;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);

      // Towering Coriolis Haboob storm fronts sweeping across the Arrakis horizon
      const span = W + 340;
      let stormFrontX = stormPhase % span;
      if (stormFrontX < -170) stormFrontX += span;
      if (stormFrontX > W + 170) stormFrontX -= span;
      drawHaboobWall(stormFrontX, elapsed);

      let stormSecondX = (stormPhase + span * 0.5) % span;
      if (stormSecondX < -170) stormSecondX += span;
      if (stormSecondX > W + 170) stormSecondX -= span;
      ctx.globalAlpha = 0.72;
      drawHaboobWall(stormSecondX, elapsed + 1.5);
      ctx.globalAlpha = 1;

      // High-speed wind shear streaks & whipping sand grit
      for (const g of gusts) {
        if (!reduced) {
          g.x += windDir * g.speed * dt;
          g.y += Math.sin(elapsed * 4 + g.x * 0.03) * 14 * dt;
          if (g.x > W + 45) g.x = -45;
          if (g.x < -45) g.x = W + 45;
          if (g.y < 14) g.y = groundY - 10;
          if (g.y > groundY) g.y = 18;
        }
        ctx.globalAlpha = g.alpha;
        ctx.fillStyle = g.color;
        if (g.len > 0) {
          ctx.fillRect(Math.round(g.x), Math.round(g.y), Math.round(g.len), 2);
        } else {
          ctx.fillRect(Math.round(g.x), Math.round(g.y), g.size, g.size);
        }
      }
      ctx.globalAlpha = 1;

      if (!reduced) raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={wrapRef} className={`relative w-full h-[120px] pointer-events-none select-none ${className}`}>
      <canvas ref={canvasRef} aria-label="Coriolis desert storm sweeping across Arrakis" className="w-full h-full pixel-art" />
    </div>
  );
}

/* ==================== 10B. DUNE HEAVY & GUILD SHIPS ==================== */
export function PixelGuildHeighliner({ pixelSize = 2.6, className = "" }: { pixelSize?: number; className?: string }) {
  const w = Math.round(pixelSize * 46);
  return (
    <img
      src="/sprites/dune-heighliner.png"
      alt="Spacing Guild Heighliner"
      draggable={false}
      style={{ width: `${w}px` }}
      className={`h-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelGuildSphere({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const w = Math.round(pixelSize * 28);
  return (
    <img
      src="/sprites/dune-guild-sphere.png"
      alt="Imperial Herald Sphere Ship"
      draggable={false}
      style={{ width: `${w}px` }}
      className={`h-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelAtreidesFrigate({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const h = Math.round(pixelSize * 46);
  return (
    <img
      src="/sprites/dune-atreides-frigate.png"
      alt="House Atreides Frigate"
      draggable={false}
      style={{ height: `${h}px` }}
      className={`w-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelHarkonnenCruiser({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const h = Math.round(pixelSize * 48);
  return (
    <img
      src="/sprites/dune-harkonnen-cruiser.png"
      alt="Harkonnen Cruiser"
      draggable={false}
      style={{ height: `${h}px` }}
      className={`w-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelSardaukarTroopship({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const h = Math.round(pixelSize * 54);
  return (
    <img
      src="/sprites/dune-sardaukar-troopship.png"
      alt="Sardaukar Troopship"
      draggable={false}
      style={{ height: `${h}px` }}
      className={`w-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelDuneDropShip({ pixelSize = 2.4, className = "" }: { pixelSize?: number; className?: string }) {
  const w = Math.round(pixelSize * 46);
  return (
    <img
      src="/sprites/dune-caladan-shuttle.png"
      alt="Imperial Envoy Drop-Ship hovering over Arrakis"
      draggable={false}
      style={{ width: `${w}px` }}
      className={`h-auto pixel-art select-none shrink-0 ${className}`}
    />
  );
}

export function PixelDuneDivider() {
  return (
    <div aria-hidden="true" className="relative max-w-5xl mx-auto px-5 sm:px-8 pt-14 pb-5 select-none overflow-hidden">
      {/* Hovering Imperial Envoy Drop-Ship in the Arrakis Desert Sky */}
      <div className="hidden md:flex flex-col items-center absolute top-1 left-[18%] z-20 pointer-events-none opacity-95">
        <div className="anim-shuttle-glide">
          <PixelDuneDropShip pixelSize={2.45} />
        </div>
        <span className="font-caveat text-xs text-[#78350F] -mt-0.5">imperial drop-ship</span>
      </div>

      {/* Bottom Shai-Hulud Sandworm slithering in & out of the deep desert dune */}
      <div className="hidden md:flex flex-col items-center absolute right-10 bottom-6 z-10 pointer-events-none opacity-95">
        <PixelSandworm pixelSize={2.5} />
      </div>

      {/* Coriolis Desert Storm sweeping across the Arrakis horizon */}
      <div className="relative z-20 -mb-3">
        <PixelCoriolisStorm />
      </div>

      <div className="relative h-5 overflow-hidden z-20">
        <div className="anim-pixel-wave-slow flex w-[calc(100%+128px)] opacity-80">
          <svg
            viewBox="0 0 1120 12"
            preserveAspectRatio="none"
            shapeRendering="crispEdges"
            className="w-full h-3.5 text-amber-500"
          >
            {Array.from({ length: 35 }).map((_, i) => {
              const x = i * 32;
              return (
                <g key={i}>
                  <rect x={x + 6} y="2" width="8" height="2" fill="#FDE68A" />
                  <rect x={x} y="6" width="6" height="2" fill="currentColor" />
                  <rect x={x + 6} y="4" width="12" height="2" fill="currentColor" />
                  <rect x={x + 18} y="6" width="6" height="2" fill="currentColor" />
                  <rect x={x + 24} y="8" width="8" height="2" fill="#B45309" />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <span className="hidden sm:inline-block font-caveat text-xs text-[#78350F]/90 pl-2 -mt-0.5">
        coriolis storm · arrakis
      </span>
    </div>
  );
}
