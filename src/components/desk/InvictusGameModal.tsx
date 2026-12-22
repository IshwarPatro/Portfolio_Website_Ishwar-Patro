"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Pause, Play, Radio, RotateCcw, Sparkles, Trophy, Volume2, VolumeX, X, Zap } from "lucide-react";
import {
  buildInvictusTerrainCanvas,
  createInvictusSpriteAtlas,
  drawBakedStack,
  MAP_ORIGIN_X,
  MAP_ORIGIN_Z,
  MAP_PX_PER_X,
  MAP_PX_PER_Z,
  worldToMapPx,
} from "./invictusSpriteStacks";
import {
  buildInvictusWorldData,
  buildRingGuidePath,
  getSectorFromWorldPos,
  isWalkableWorld,
  SHIP_GEOM,
  STORY_CHAPTERS,
} from "./invictusShipMap";

interface InvictusGameModalProps {
  origin: { x: number; y: number };
  onClose: () => void;
}

type ModalPhase = "zooming" | "exploring" | "caught" | "victory";

function playSynth(
  audioRef: React.MutableRefObject<AudioContext | null>,
  enabled: boolean,
  freqStart: number,
  freqEnd: number,
  duration = 0.14,
  type: OscillatorType = "triangle",
  gainLevel = 0.06
) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audioRef.current) audioRef.current = new AudioCtx();
    const ctx = audioRef.current;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // Audio optional
  }
}

function lerpAngle(current: number, target: number, alpha: number): number {
  const diff = ((target - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return current + diff * alpha;
}

function formatRaceTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec * 100) % 100);
  return `${m}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

interface SceneryProp {
  wx: number;
  wz: number;
  kind: "spire" | "reactor" | "cryo" | "skiffRed" | "skiffWhite" | "tentAmber" | "tentCyan" | "shuttle" | "crate" | "chevron" | "crawler" | "marshal";
  angle: number;
  scale: number;
  baseX?: number;
  baseZ?: number;
  phase?: number;
}

/** Deterministic rich hull scenery matching Dustline Rally's dense forest/lakeside/start-gantry feel. */
function buildHullScenery(): SceneryProp[] {
  const items: SceneryProp[] = [];
  const openAll = new Set<number>([1, 2, 3]);
  const { OUTER_R, OUTER_HALF_W, MID_R, MID_HALF_W, INNER_R, INNER_HALF_W } = SHIP_GEOM;

  // 1. Airlock Start Bay Flanking Crowds, Parked Shuttles, Service Skiffs & Tents (matches SS1 Start Gantry!)
  items.push({ wx: -12.5, wz: 103, kind: "shuttle", angle: 0.28, scale: 1.5 });
  items.push({ wx: 12.0, wz: 104, kind: "shuttle", angle: -0.35, scale: 1.45 });
  items.push({ wx: -6.8, wz: 98, kind: "tentCyan", angle: 0.1, scale: 1.45 });
  items.push({ wx: 6.6, wz: 96, kind: "tentAmber", angle: -0.1, scale: 1.45 });
  items.push({ wx: -8.2, wz: 106, kind: "skiffWhite", angle: 0.5, scale: 1.35 });
  items.push({ wx: 7.4, wz: 107, kind: "skiffRed", angle: -0.45, scale: 1.35 });
  items.push({ wx: 8.4, wz: 101, kind: "skiffWhite", angle: 0.15, scale: 1.35 });

  // Marshal/Crew bots lining both sides of Start Gantry
  for (let mz = 99; mz <= 111; mz += 2.2) {
    items.push({ wx: -4.6, wz: mz, kind: "marshal", angle: Math.PI / 2, scale: 1.35, phase: mz * 0.7 });
    items.push({ wx: 4.6, wz: mz, kind: "marshal", angle: -Math.PI / 2, scale: 1.35, phase: mz * 1.1 });
  }

  // Hazard Chevron warning signs near T-junctions & Seal corners
  items.push({ wx: -3.2, wz: 71.0, kind: "chevron", angle: 0, scale: 1.3 });
  items.push({ wx: 0, wz: 71.0, kind: "chevron", angle: 0, scale: 1.3 });
  items.push({ wx: 3.2, wz: 71.0, kind: "chevron", angle: 0, scale: 1.3 });
  items.push({ wx: Math.cos(Math.PI * 0.25) * (OUTER_R + 5.6), wz: Math.sin(Math.PI * 0.25) * (OUTER_R + 5.6), kind: "tentAmber", angle: -0.7, scale: 1.4 });
  items.push({ wx: Math.cos(Math.PI * 0.25) * (OUTER_R - 6.0), wz: Math.sin(Math.PI * 0.25) * (OUTER_R - 6.0), kind: "skiffRed", angle: 0.8, scale: 1.3 });

  // 2. Dense Tech-Spire & Reactor "Forests" along hull clearings + Crawlers patrolling clearings (like moose!)
  const hash = (i: number, salt: number) => {
    const v = Math.sin(i * 91.345 + salt * 47.123) * 29384.53;
    return v - Math.floor(v);
  };

  for (let i = 0; i < 460; i++) {
    const ringBand = i % 3;
    const minR = ringBand === 0 ? MID_R + MID_HALF_W + 3.2 : ringBand === 1 ? INNER_R + INNER_HALF_W + 2.6 : OUTER_R + OUTER_HALF_W + 2.2;
    const maxR = ringBand === 0 ? OUTER_R - OUTER_HALF_W - 2.2 : ringBand === 1 ? MID_R - MID_HALF_W - 2.2 : OUTER_R + OUTER_HALF_W + 6.8;
    const rad = minR + hash(i, 1) * Math.max(2, maxR - minR);
    const a = hash(i, 2) * Math.PI * 2;
    const wx = Math.cos(a) * rad;
    const wz = Math.sin(a) * rad;

    // Keep clear of organic Quantum Lagoons so towers stand cleanly on deck islands
    const lDist = (lx: number, lz: number, rx: number, rz: number) =>
      Math.hypot((wx - lx) / rx, (wz - lz) / rz) + Math.sin(wx * 0.25 + wz * 0.19) * 0.08;
    const minLD = Math.min(
      lDist(43, 43, 12.5, 11.5),
      lDist(-43, 43, 13.0, 12.0),
      lDist(43, -43, 12.5, 11.5),
      lDist(-43, -43, 12.5, 11.5),
      lDist(0, 59, 9.0, 6.2),
      lDist(25, 25, 6.5, 6.0),
      lDist(-25, -25, 6.5, 6.0),
      lDist(25, -25, 6.2, 5.8),
      lDist(-25, 25, 6.2, 5.8)
    );
    if (minLD < 1.05) continue;
    if (isWalkableWorld(wx, wz, openAll, -1.5)) continue;

    const pick = hash(i, 3);
    if (pick < 0.56) {
      items.push({ wx, wz, kind: "spire", angle: hash(i, 4) * 6.28, scale: 1.2 + hash(i, 5) * 0.45 });
    } else if (pick < 0.74) {
      items.push({ wx, wz, kind: "reactor", angle: 0, scale: 1.15 + hash(i, 5) * 0.3 });
    } else if (pick < 0.86) {
      items.push({ wx, wz, kind: "cryo", angle: 0, scale: 1.2 });
    } else if (pick < 0.94) {
      items.push({ wx, wz, kind: "crate", angle: hash(i, 4) * 3.14, scale: 1.25 });
    } else {
      items.push({ wx, wz, baseX: wx, baseZ: wz, kind: "crawler", angle: hash(i, 4) * 6.28, scale: 1.35, phase: i * 1.3 });
    }
  }

  return items;
}

export default function InvictusGameModal({ origin, onClose }: InvictusGameModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const minimapRef = useRef<HTMLCanvasElement>(null);

  const [phase, setPhase] = useState<ModalPhase>("zooming");
  const phaseRef = useRef<ModalPhase>("zooming");
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const [sectorInfo, setSectorInfo] = useState({
    id: 1,
    name: "BOARDING SPINE · AIRLOCK BAY",
    trim: "#F5C451",
  });
  const [shields, setShields] = useState(3);
  const [shards, setShards] = useState(0);
  const [score, setScore] = useState(0);
  const [sealsDone, setSealsDone] = useState(0);
  const [missionTime, setMissionTime] = useState(0);
  const [progressPct, setProgressPct] = useState(4);
  const [speedVal, setSpeedVal] = useState(0);
  const [navCallout, setNavCallout] = useState({ dirDeg: 0, distM: 74, label: "DOCK SEAL 1", sub: "RIGHT" });
  const [empCooldownPct, setEmpCooldownPct] = useState(0);
  const [storyComms, setStoryComms] = useState<{
    speaker: string;
    title: string;
    body: string;
  } | null>({
    speaker: STORY_CHAPTERS[0].speaker,
    title: STORY_CHAPTERS[0].act,
    body: STORY_CHAPTERS[0].transmission,
  });
  const [shipLog, setShipLog] = useState(STORY_CHAPTERS[0].objective);
  const [nearPrompt, setNearPrompt] = useState<string | null>(null);
  const [sfxOn, setSfxOn] = useState(true);
  const sfxRef = useRef(true);
  useEffect(() => {
    sfxRef.current = sfxOn;
  }, [sfxOn]);

  const [resetTick, setResetTick] = useState(0);
  const audioRef = useRef<AudioContext | null>(null);
  const warpRequestRef = useRef<{ x: number; z: number; yaw: number } | null>(null);

  const keysRef = useRef({
    up: false,
    down: false,
    turnLeft: false,
    turnRight: false,
    actionPressed: false,
    guidePressed: false,
    empPressed: false,
  });

  const resetEntireShip = useCallback(() => {
    setShields(3);
    setShards(0);
    setScore(0);
    setSealsDone(0);
    setMissionTime(0);
    setEmpCooldownPct(0);
    setNearPrompt(null);
    setPaused(false);
    setStoryComms({
      speaker: STORY_CHAPTERS[0].speaker,
      title: STORY_CHAPTERS[0].act,
      body: STORY_CHAPTERS[0].transmission,
    });
    setShipLog(STORY_CHAPTERS[0].objective);
    setPhase("exploring");
    setResetTick((t) => t + 1);
  }, []);

  // ==================== 1. KEYBOARD CONTROLS ====================
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(k)) {
        e.preventDefault();
      }
      if (k === "Escape") {
        onClose();
        return;
      }
      if (k === "p" || k === "P") {
        if (phaseRef.current === "exploring") setPaused((p) => !p);
        return;
      }
      if (k === "r" || k === "R") {
        if (phaseRef.current !== "zooming") resetEntireShip();
        return;
      }
      if (k === "ArrowUp" || k === "w" || k === "W") keysRef.current.up = true;
      if (k === "ArrowDown" || k === "s" || k === "S") keysRef.current.down = true;
      if (k === "ArrowLeft" || k === "a" || k === "A") keysRef.current.turnLeft = true;
      if (k === "ArrowRight" || k === "d" || k === "D") keysRef.current.turnRight = true;
      if ((k === "e" || k === "E") && !e.repeat) keysRef.current.guidePressed = true;
      if ((k === "f" || k === "F") && !e.repeat) keysRef.current.empPressed = true;
      if (k === " " && !e.repeat) {
        if (phaseRef.current === "zooming") {
          setPhase("exploring");
        } else {
          keysRef.current.actionPressed = true;
        }
      }
    };

    const onUp = (e: KeyboardEvent) => {
      const k = e.key;
      if (k === "ArrowUp" || k === "w" || k === "W") keysRef.current.up = false;
      if (k === "ArrowDown" || k === "s" || k === "S") keysRef.current.down = false;
      if (k === "ArrowLeft" || k === "a" || k === "A") keysRef.current.turnLeft = false;
      if (k === "ArrowRight" || k === "d" || k === "D") keysRef.current.turnRight = false;
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [onClose, resetEntireShip]);

  // ==================== 2. PIXEL-ART ZOOM APPROACH + SPRITE-STACKED ENGINE ====================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pxScale = 2.6;
    const resizeCanvas = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.max(400, Math.round(w / pxScale));
      canvas.height = Math.max(240, Math.round(h / pxScale));
      ctx.imageSmoothingEnabled = false;
    };
    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(canvas);

    // Phase 1: Crisp Pixel-Art Animated 3-Ring Invictus Approach Zoom
    if (phase === "zooming") {
      playSynth(audioRef, sfxRef.current, 140, 560, 0.85, "sine", 0.05);
      const stars = Array.from({ length: 160 }, () => ({
        x: Math.random(),
        y: Math.random(),
        z: 0.3 + Math.random() * 0.7,
        s: Math.random() > 0.85 ? 2 : 1,
      }));
      let startTs: number | null = null;
      let raf = 0;

      const drawRingGroup = (cx: number, cy: number, rx: number, ry: number, rot: number, segments: number, thick: number, trimCol: string) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.strokeStyle = "#090d16";
        ctx.lineWidth = thick + 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = "#3c4d69";
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = trimCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx - thick * 0.28, ry - thick * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Segmented bulkhead armor blocks
        for (let i = 0; i < segments; i++) {
          const a = (i / segments) * Math.PI * 2;
          const bx = Math.cos(a) * rx;
          const by = Math.sin(a) * ry;
          ctx.fillStyle = i % 4 === 0 ? "#e2a83b" : "#647a9c";
          ctx.fillRect(Math.round(bx - 3), Math.round(by - 3), 6, 6);
        }
        ctx.restore();
      };

      const animZoom = (now: number) => {
        if (startTs === null) startTs = now;
        const elapsed = (now - startTs) / 1000;
        const p = Math.min(1, elapsed / 2.2);
        const ease = p * p * (3 - 2 * p);
        const cw = canvas.width;
        const ch = canvas.height;

        ctx.fillStyle = "#070b15";
        ctx.fillRect(0, 0, cw, ch);

        for (const st of stars) {
          const sx = Math.round(((st.x - 0.5) * (1 + ease * st.z * 0.8) + 0.5) * cw);
          const sy = Math.round(((st.y - 0.5) * (1 + ease * st.z * 0.8) + 0.5) * ch);
          ctx.fillStyle = st.s === 2 ? "#bae6fd" : "#647a9c";
          ctx.fillRect(sx, sy, st.s, st.s);
        }

        const scaleZoom = 1 + ease * 3.8;
        const cx = Math.round(cw * 0.5);
        const cy = Math.round(ch * 0.5 - ease * ch * 0.28);

        drawRingGroup(cx, cy, 118 * scaleZoom, 88 * scaleZoom, elapsed * 0.22, 24, Math.max(8, 12 * scaleZoom * 0.45), "#e2a83b");
        drawRingGroup(cx, cy, 78 * scaleZoom, 58 * scaleZoom, -elapsed * 0.34, 18, Math.max(6, 9 * scaleZoom * 0.45), "#38bdf8");
        drawRingGroup(cx, cy, 46 * scaleZoom, 34 * scaleZoom, elapsed * 0.45, 14, Math.max(5, 7 * scaleZoom * 0.45), "#f5c451");

        // glowing Prime Radiant core + South Airlock Docking Light
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(4, 9 * (1 + ease)), 0, Math.PI * 2);
        ctx.fill();

        const dockY = cy + 88 * scaleZoom;
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(Math.round(cx - 12 * scaleZoom), Math.round(dockY - 4), Math.round(24 * scaleZoom), Math.round(8 * scaleZoom));

        if (p >= 1) {
          playSynth(audioRef, sfxRef.current, 420, 880, 0.22, "triangle", 0.06);
          setPhase("exploring");
          return;
        }
        raf = requestAnimationFrame(animZoom);
      };
      raf = requestAnimationFrame(animZoom);
      return () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
      };
    }

    // ==================== PHASE 2: SPRITE-STACKED 2D CANVAS WORLD ENGINE ====================
    const worldData = buildInvictusWorldData();
    const terrainCanvas = buildInvictusTerrainCanvas();
    const atlas = createInvictusSpriteAtlas();
    const hullScenery = buildHullScenery();

    const openGateGroups = new Set<number>();
    const gateSlide = [0, 0, 0, 0];

    const termEntries = worldData.terminals.map((t) => ({ ...t, active: false }));
    const loreEntries = worldData.lores.map((l) => ({ ...l, read: false }));
    const shardEntries = worldData.shards.map(([wx, wz]) => ({ wx, wz, collected: false }));
    const droneStates = worldData.drones.map((d) => {
      const a0 = d.startA ?? 0;
      const rr = d.ringR ?? SHIP_GEOM.OUTER_R;
      return {
        ...d,
        wx: Math.cos(a0) * rr,
        wz: Math.sin(a0) * rr,
        curA: a0,
        dirSign: 1,
        dirX: 0,
        dirZ: 1,
        angle: 0,
        stunTimer: 0,
      };
    });

    const player = {
      wx: worldData.spawn.x,
      wz: worldData.spawn.z,
      vx: 0,
      vz: 0,
      angle: 0, // 0 = facing North (-Z)
      dashTimer: 0,
      dashCooldown: 0,
      empCooldown: 0,
      castTimer: 0,
      invuln: 0,
      walkPhase: 0,
    };

    const cam = { wx: player.wx, wz: player.wz - 3 };

    // Dust & thruster pixel puff particles (mirrors Dustline Rally billowing trails!)
    interface Puff {
      wx: number;
      wz: number;
      vx: number;
      vz: number;
      lift: number;
      age: number;
      life: number;
      size: number;
      col: string;
    }
    const puffs: Puff[] = [];
    const spawnPuff = (wx: number, wz: number, count: number, col: string, spread = 2.6, size = 3.5, life = 0.45) => {
      for (let i = 0; i < count; i++) {
        if (puffs.length > 140) puffs.shift();
        puffs.push({
          wx: wx + (Math.random() - 0.5) * 0.6,
          wz: wz + (Math.random() - 0.5) * 0.6,
          vx: (Math.random() - 0.5) * spread,
          vz: (Math.random() - 0.5) * spread,
          lift: 1 + Math.random() * 2,
          age: 0,
          life,
          size: size + Math.random() * 2,
          col,
        });
      }
    };

    let empRingAge = -1;
    let empOriginX = 0;
    let empOriginZ = 0;
    let guideTimer = 0;
    let activeGuidePath: [number, number][] = [];

    // Pre-bake 3-Ring Radar Minimap background
    const miniBg = document.createElement("canvas");
    miniBg.width = 136;
    miniBg.height = 148;
    const mCtx0 = miniBg.getContext("2d")!;
    mCtx0.fillStyle = "rgba(10, 15, 28, 0.85)";
    mCtx0.fillRect(0, 0, 136, 148);
    const toMX = (wx: number) => 68 + wx * 0.64;
    const toMZ = (wz: number) => 60 + wz * 0.64;
    mCtx0.strokeStyle = "#475569";
    for (const [r, lw] of [
      [SHIP_GEOM.OUTER_R, 5],
      [SHIP_GEOM.MID_R, 4.5],
      [SHIP_GEOM.INNER_R, 4],
    ]) {
      mCtx0.lineWidth = lw;
      mCtx0.beginPath();
      mCtx0.arc(68, 60, r * 0.64, 0, Math.PI * 2);
      mCtx0.stroke();
    }
    mCtx0.fillStyle = "#475569";
    mCtx0.beginPath();
    mCtx0.arc(68, 60, SHIP_GEOM.SANCTUM_R * 0.64, 0, Math.PI * 2);
    mCtx0.fill();
    mCtx0.fillRect(toMX(-3.5), toMZ(75), 7 * 0.64, 38 * 0.64);
    mCtx0.fillRect(toMX(46), toMZ(-2.5), 30 * 0.64, 5 * 0.64);
    mCtx0.fillRect(toMX(-46), toMZ(-2.5), 22 * 0.64, 5 * 0.64);
    mCtx0.fillRect(toMX(-2.5), toMZ(-24), 5 * 0.64, 11 * 0.64);

    let elapsed = 0;
    let simTimer = 0;
    let gameWon = false;
    let lastSectorName = "";
    let lastPrompt: string | null = null;
    let lastUiSync = 0;
    let raf = 0;
    let lastTs: number | null = null;

    const tick = (now: number) => {
      if (lastTs === null) lastTs = now;
      const dt = Math.max(0, Math.min(0.04, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const isActiveSim = phaseRef.current === "exploring" && !pausedRef.current && !gameWon;

      if (isActiveSim) {
        simTimer += dt;

        // Instant checkpoint warp from Sector HUD buttons
        if (warpRequestRef.current) {
          player.wx = warpRequestRef.current.x;
          player.wz = warpRequestRef.current.z;
          player.vx = 0;
          player.vz = 0;
          player.angle = -warpRequestRef.current.yaw;
          cam.wx = player.wx;
          cam.wz = player.wz - 2;
          warpRequestRef.current = null;
        }

        if (player.invuln > 0) player.invuln -= dt;
        if (player.dashCooldown > 0) player.dashCooldown -= dt;
        if (player.dashTimer > 0) player.dashTimer -= dt;
        if (player.castTimer > 0) player.castTimer -= dt;
        if (player.empCooldown > 0) player.empCooldown = Math.max(0, player.empCooldown - dt);

        // Intuitive Top-Down Oblique Steering w/ Smooth Inertia & Arcade Drift!
        const ix = (keysRef.current.turnRight ? 1 : 0) - (keysRef.current.turnLeft ? 1 : 0);
        const iz = (keysRef.current.down ? 1 : 0) - (keysRef.current.up ? 1 : 0);
        const hasInput = ix !== 0 || iz !== 0;

        let targetVx = 0;
        let targetVz = 0;
        if (hasInput) {
          const invLen = 1 / Math.hypot(ix, iz);
          const topSpeed = player.dashTimer > 0 ? 24.5 : 14.2;
          targetVx = ix * invLen * topSpeed;
          targetVz = iz * invLen * topSpeed;
          const targetAngle = Math.atan2(targetVx, -targetVz);
          player.angle = lerpAngle(player.angle, targetAngle, Math.min(1, dt * 14));
        }

        const accel = hasInput ? 11.5 : 8.5;
        player.vx += (targetVx - player.vx) * Math.min(1, dt * accel);
        player.vz += (targetVz - player.vz) * Math.min(1, dt * accel);

        const speed = Math.hypot(player.vx, player.vz);
        if (speed > 0.35) {
          player.walkPhase += dt * (player.dashTimer > 0 ? 20 : 12.5);
          const nx = player.wx + player.vx * dt;
          const nz = player.wz + player.vz * dt;
          if (isWalkableWorld(nx, player.wz, openGateGroups)) player.wx = nx;
          else player.vx *= 0.2;
          if (isWalkableWorld(player.wx, nz, openGateGroups)) player.wz = nz;
          else player.vz *= 0.2;

          // Billowing pixel dust & thruster trail particles!
          if (player.dashTimer > 0 && Math.random() < 0.9) {
            spawnPuff(player.wx, player.wz, 2, "#7dd3fc", 3.2, 4.2, 0.34);
            spawnPuff(player.wx, player.wz, 1, "#94a3b8", 2.0, 5.0, 0.5);
          } else if (speed > 6 && Math.random() < 0.35) {
            spawnPuff(player.wx, player.wz, 1, "#94a3b8", 1.8, 3.8, 0.42);
          }
        }

        // Camera Lead Ahead of Movement Vector (feels crisp & responsive!)
        const targetCamX = player.wx + player.vx * 0.28;
        const targetCamZ = player.wz + player.vz * 0.25 - 1.5;
        cam.wx += (targetCamX - cam.wx) * Math.min(1, dt * 7.5);
        cam.wz += (targetCamZ - cam.wz) * Math.min(1, dt * 7.5);

        // Live Sector, Objectives & Interactions
        const sec = getSectorFromWorldPos(player.wx, player.wz);
        if (sec.name !== lastSectorName) {
          lastSectorName = sec.name;
          setSectorInfo(sec);
        }

        const nextUnacked = termEntries.find((t) => !t.active);
        const goalX = nextUnacked ? nextUnacked.x : 0;
        const goalZ = nextUnacked ? nextUnacked.z : 0;

        for (const se of shardEntries) {
          if (!se.collected && Math.hypot(player.wx - se.wx, player.wz - se.wz) < 1.55) {
            se.collected = true;
            setShards((s) => s + 1);
            setScore((sc) => sc + 100);
            spawnPuff(se.wx, se.wz, 8, "#38bdf8", 4.5, 3, 0.4);
            playSynth(audioRef, sfxRef.current, 680, 1240, 0.11, "triangle", 0.05);
          }
        }

        const nearTerm = termEntries.find((t) => !t.active && Math.hypot(player.wx - t.x, player.wz - t.z) < 3.2);
        const nearLore = loreEntries.find((l) => !l.read && Math.hypot(player.wx - l.x, player.wz - l.z) < 3.0);
        const nearRadiant = Math.hypot(player.wx, player.wz) < 3.6 && openGateGroups.has(3);

        const nextPrompt = nearTerm
          ? `[SPACE] HACK SEAL TERMINAL #${nearTerm.id}`
          : nearLore
          ? "[SPACE] DECRYPT SHIP BLACKBOX"
          : nearRadiant
          ? "[SPACE] CLAIM THE PRIME RADIANT"
          : null;
        if (nextPrompt !== lastPrompt) {
          lastPrompt = nextPrompt;
          setNearPrompt(nextPrompt);
        }

        if (keysRef.current.guidePressed) {
          keysRef.current.guidePressed = false;
          player.castTimer = 0.45;
          activeGuidePath = buildRingGuidePath(player.wx, player.wz, goalX, goalZ);
          guideTimer = 7.0;
          spawnPuff(player.wx, player.wz, 10, "#38bdf8", 5.5, 3.5, 0.45);
          setShipLog(`RIG HOLO-GUIDE ACTIVE: ${activeGuidePath.length} nodes plotted.`);
          playSynth(audioRef, sfxRef.current, 420, 860, 0.18, "sine", 0.055);
        }

        if (keysRef.current.empPressed) {
          keysRef.current.empPressed = false;
          if (player.empCooldown <= 0) {
            player.empCooldown = 4.0;
            player.castTimer = 0.5;
            empRingAge = 0;
            empOriginX = player.wx;
            empOriginZ = player.wz;
            spawnPuff(player.wx, player.wz, 18, "#38bdf8", 9.0, 4, 0.55);
            let stunned = 0;
            for (const dr of droneStates) {
              if (Math.hypot(dr.wx - player.wx, dr.wz - player.wz) <= 13.0) {
                dr.stunTimer = 5.0;
                stunned++;
              }
            }
            if (stunned > 0) setScore((s) => s + stunned * 50);
            setShipLog(stunned > 0 ? `ION EMP: ${stunned} Sentinel${stunned > 1 ? "s" : ""} stunned 5s!` : "ION EMP DISCHARGED.");
            playSynth(audioRef, sfxRef.current, 920, 180, 0.28, "sawtooth", 0.065);
          }
        }

        if (keysRef.current.actionPressed) {
          keysRef.current.actionPressed = false;
          if (nearTerm) {
            nearTerm.active = true;
            player.castTimer = 0.5;
            openGateGroups.add(nearTerm.unlocksGateGroup);
            const done = termEntries.filter((t) => t.active).length;
            setSealsDone(done);
            setScore((s) => s + 350);
            setStoryComms({ speaker: nearTerm.speaker, title: nearTerm.label, body: nearTerm.transmission });
            setShipLog(STORY_CHAPTERS[Math.min(done, STORY_CHAPTERS.length - 1)].objective);
            activeGuidePath = [];
            guideTimer = 0;
            spawnPuff(nearTerm.x, nearTerm.z, 16, "#34d399", 7.5, 4, 0.55);
            playSynth(audioRef, sfxRef.current, 480, 1180, 0.28, "triangle", 0.07);
          } else if (nearLore) {
            nearLore.read = true;
            player.castTimer = 0.4;
            setScore((s) => s + 150);
            setStoryComms({ speaker: nearLore.speaker, title: nearLore.title, body: nearLore.text });
            spawnPuff(nearLore.x, nearLore.z, 10, "#38bdf8", 5.5, 3, 0.45);
            playSynth(audioRef, sfxRef.current, 600, 900, 0.15, "sine", 0.06);
          } else if (nearRadiant) {
            gameWon = true;
            setScore((s) => s + 2000);
            playSynth(audioRef, sfxRef.current, 523, 1318, 0.38, "triangle", 0.08);
            setPhase("victory");
          } else if (player.dashCooldown <= 0) {
            player.dashTimer = 0.24;
            player.dashCooldown = 0.55;
            if (!hasInput) {
              player.vx = Math.sin(player.angle) * 23;
              player.vz = -Math.cos(player.angle) * 23;
            }
            spawnPuff(player.wx, player.wz, 10, "#7dd3fc", 4.5, 4.5, 0.42);
            playSynth(audioRef, sfxRef.current, 320, 680, 0.12, "sine", 0.045);
          }
        }

        if (Math.hypot(player.wx, player.wz) < 1.6 && openGateGroups.has(3)) {
          gameWon = true;
          setScore((s) => s + 2000);
          playSynth(audioRef, sfxRef.current, 523, 1318, 0.38, "triangle", 0.08);
          setPhase("victory");
        }

        // Gate slides & Sentinel Patrols
        for (let gId = 1; gId <= 3; gId++) {
          const tgt = openGateGroups.has(gId) ? 1 : 0;
          gateSlide[gId] += (tgt - gateSlide[gId]) * Math.min(1, dt * 6);
        }

        for (const dr of droneStates) {
          if (dr.stunTimer > 0) {
            dr.stunTimer = Math.max(0, dr.stunTimer - dt);
            continue;
          }
          const rr = dr.ringR ?? SHIP_GEOM.OUTER_R;
          dr.curA += (dr.speed / rr) * dr.dirSign * dt;
          if (dr.aMax !== undefined && dr.curA > dr.aMax) {
            dr.curA = dr.aMax;
            dr.dirSign = -1;
          } else if (dr.aMin !== undefined && dr.curA < dr.aMin) {
            dr.curA = dr.aMin;
            dr.dirSign = 1;
          }
          dr.wx = Math.cos(dr.curA) * rr;
          dr.wz = Math.sin(dr.curA) * rr;
          dr.dirX = -Math.sin(dr.curA) * dr.dirSign;
          dr.dirZ = Math.cos(dr.curA) * dr.dirSign;
          dr.angle = Math.atan2(dr.dirX, -dr.dirZ);

          if (player.invuln <= 0 && player.dashTimer <= 0) {
            const px = player.wx - dr.wx;
            const pz = player.wz - dr.wz;
            const pDist = Math.hypot(px, pz);
            if (pDist < dr.visionRange) {
              const dot = (px / Math.max(0.01, pDist)) * dr.dirX + (pz / Math.max(0.01, pDist)) * dr.dirZ;
              if (dot > 0.78) {
                player.invuln = 1.8;
                playSynth(audioRef, sfxRef.current, 240, 100, 0.26, "sawtooth", 0.08);
                setShipLog("SPOTTED BY SENTINEL · RETURNED TO AIRLOCK! Press [F] EMP to stun!");
                setShields((prev) => {
                  const next = prev - 1;
                  if (next <= 0) setPhase("caught");
                  else {
                    player.wx = worldData.spawn.x;
                    player.wz = worldData.spawn.z;
                    player.vx = 0;
                    player.vz = 0;
                  }
                  return Math.max(0, next);
                });
              }
            }
          }
        }

        // Autonomous Crawler Bots wandering hull clearings (like Dustline Rally's moose!)
        for (const hs of hullScenery) {
          if (hs.kind === "crawler" && hs.baseX !== undefined && hs.baseZ !== undefined) {
            const ph = (hs.phase ?? 0) + elapsed * 0.45;
            const nx = hs.baseX + Math.sin(ph) * 2.2;
            const nz = hs.baseZ + Math.cos(ph * 0.7) * 1.6;
            hs.angle = Math.atan2(nx - hs.wx, -(nz - hs.wz));
            hs.wx = nx;
            hs.wz = nz;
          }
        }

        // Particles update
        for (let i = puffs.length - 1; i >= 0; i--) {
          const p = puffs[i];
          p.age += dt;
          if (p.age >= p.life) puffs.splice(i, 1);
          else {
            p.wx += p.vx * dt * 0.35;
            p.wz += p.vz * dt * 0.35;
            p.lift += dt * 7.5;
          }
        }
        if (empRingAge >= 0) {
          empRingAge += dt;
          if (empRingAge > 0.45) empRingAge = -1;
        }
        if (guideTimer > 0) guideTimer -= dt;

        // UI telemetry sync (~15Hz)
        if (elapsed - lastUiSync > 0.065) {
          lastUiSync = elapsed;
          setMissionTime(simTimer);
          setSpeedVal(Math.round(speed * 3.8));
          setEmpCooldownPct(Math.round((player.empCooldown / 4.0) * 100));
          const distToGoal = Math.round(Math.hypot(goalX - player.wx, goalZ - player.wz));
          const angToGoal = Math.round((Math.atan2(goalX - player.wx, -(goalZ - player.wz)) * 180) / Math.PI);
          const sealCount = termEntries.filter((t) => t.active).length;
          const lbl = nextUnacked ? `SEAL #${nextUnacked.id}` : "RADIANT";
          const dirWord = angToGoal > 35 && angToGoal < 145 ? "EAST" : angToGoal < -35 && angToGoal > -145 ? "WEST" : Math.abs(angToGoal) <= 35 ? "NORTH" : "SOUTH";
          setNavCallout({ dirDeg: angToGoal, distM: distToGoal, label: lbl, sub: dirWord });
          const ringProg = Math.min(99, Math.round((sealCount * 28) + (1 - Math.min(1, Math.hypot(player.wx, player.wz) / 108)) * 16));
          setProgressPct(ringProg);
        }
      }

      // ==================== RENDER PIXEL-ART SPRITE-STACKED FRAME ====================
      const cw = canvas.width;
      const ch = canvas.height;
      const [camMapX, camMapY] = worldToMapPx(cam.wx, cam.wz);
      const srcX = camMapX - cw * 0.5;
      const srcY = camMapY - ch * 0.54;

      ctx.fillStyle = "#080d1a";
      ctx.fillRect(0, 0, cw, ch);

      // 1. Pre-baked Oblique Terrain & Star Void Blit
      const sx0 = Math.max(0, Math.floor(srcX));
      const sy0 = Math.max(0, Math.floor(srcY));
      const sw = Math.min(terrainCanvas.width - sx0, cw - Math.max(0, sx0 - Math.floor(srcX)));
      const sh = Math.min(terrainCanvas.height - sy0, ch - Math.max(0, sy0 - Math.floor(srcY)));
      if (sw > 0 && sh > 0) {
        const dx0 = Math.max(0, sx0 - Math.floor(srcX));
        const dy0 = Math.max(0, sy0 - Math.floor(srcY));
        ctx.drawImage(terrainCanvas, sx0, sy0, sw, sh, dx0, dy0, sw, sh);
      }

      const worldToScreen = (wx: number, wz: number): [number, number] => {
        return [MAP_ORIGIN_X + wx * MAP_PX_PER_X - srcX, MAP_ORIGIN_Z + wz * MAP_PX_PER_Z - srcY];
      };

      // 2. Animated Quantum Coolant & Star Shimmer Glints (matches Dustline Rally's lake sparkles!)
      ctx.fillStyle = "#93c5fd";
      for (let gi = 0; gi < 26; gi++) {
        const ga = (elapsed * 0.35 + gi * 1.13) % (Math.PI * 2);
        const gx = Math.cos(ga + gi) * (55 + (gi % 5) * 3.5);
        const gz = Math.sin(ga + gi) * (55 + (gi % 5) * 3.5);
        const [gsx, gsy] = worldToScreen(gx, gz);
        if (gsx > 0 && gsx < cw && gsy > 0 && gsy < ch && Math.sin(elapsed * 4 + gi * 2) > 0.25) {
          ctx.fillRect(Math.round(gsx), Math.round(gsy), 2, 1);
        }
      }

      // 3. Holo-Guide Breadcrumb Chevrons on Floor
      if (guideTimer > 0 && activeGuidePath.length > 0) {
        ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.95, guideTimer * 0.4).toFixed(2)})`;
        for (let i = 0; i < activeGuidePath.length; i++) {
          const [bx, bz] = activeGuidePath[i];
          const [bsx, bsy] = worldToScreen(bx, bz);
          const bob = Math.sin(elapsed * 6 - i * 0.5) * 1.5;
          ctx.fillRect(Math.round(bsx - 2), Math.round(bsy + bob - 2), 4, 4);
        }
      }

      // 4. Crimson Laser Forcefield Gates & Sentinel Vision Cones on Floor
      for (const gd of worldData.gates) {
        const s = gateSlide[gd.groupId];
        if (s >= 0.98) continue;
        const [gsx, gsy] = worldToScreen(gd.x, gd.z);
        ctx.save();
        ctx.translate(gsx, gsy);
        ctx.rotate(gd.rotY === 0 ? 0 : Math.PI / 2);
        const span = gd.halfWidth * MAP_PX_PER_X * 2 * (1 - s);
        ctx.fillStyle = "rgba(244, 63, 94, 0.35)";
        ctx.fillRect(-span / 2, -6, span, 12);
        ctx.fillStyle = "#f43f5e";
        ctx.fillRect(-span / 2, -3, span, 2);
        ctx.fillRect(-span / 2, 1, span, 2);
        ctx.restore();
      }

      for (const dr of droneStates) {
        const [dsx, dsy] = worldToScreen(dr.wx, dr.wz);
        if (dsx < -120 || dsx > cw + 120 || dsy < -120 || dsy > ch + 120) continue;
        const stunned = dr.stunTimer > 0;
        const vx1 = dr.wx + Math.cos(Math.atan2(dr.dirZ, dr.dirX) - 0.32) * dr.visionRange;
        const vz1 = dr.wz + Math.sin(Math.atan2(dr.dirZ, dr.dirX) - 0.32) * dr.visionRange;
        const vx2 = dr.wx + Math.cos(Math.atan2(dr.dirZ, dr.dirX) + 0.32) * dr.visionRange;
        const vz2 = dr.wz + Math.sin(Math.atan2(dr.dirZ, dr.dirX) + 0.32) * dr.visionRange;
        const [p1x, p1y] = worldToScreen(vx1, vz1);
        const [p2x, p2y] = worldToScreen(vx2, vz2);
        ctx.fillStyle = stunned ? "rgba(56, 189, 248, 0.14)" : "rgba(244, 63, 94, 0.24)";
        ctx.beginPath();
        ctx.moveTo(dsx, dsy - 6);
        ctx.lineTo(p1x, p1y);
        ctx.lineTo(p2x, p2y);
        ctx.closePath();
        ctx.fill();
      }

      // 5. Ion EMP Expanding Ground Shockwave Ring
      if (empRingAge >= 0) {
        const ep = empRingAge / 0.45;
        const [esx, esy] = worldToScreen(empOriginX, empOriginZ);
        const radX = (1 + ep * 12.5) * MAP_PX_PER_X;
        const radY = (1 + ep * 12.5) * MAP_PX_PER_Z;
        ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - ep).toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(esx, esy, radX, radY, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 6. Gather Visible Sprite-Stacked Drawables & Sort in Oblique Painter's Order (by wz)
      const drawList: { sortZ: number; render: () => void }[] = [];
      const isVisible = (sx: number, sy: number) => sx > -70 && sx < cw + 70 && sy > -70 && sy < ch + 90;

      // Hull Scenery (Spires, Shuttles, Tents, Skiffs, Crawlers, Marshals)
      for (const hs of hullScenery) {
        const [sx, sy] = worldToScreen(hs.wx, hs.wz);
        if (!isVisible(sx, sy)) continue;
        drawList.push({
          sortZ: hs.wz,
          render: () => {
            const st =
              hs.kind === "shuttle"
                ? atlas.shuttle
                : hs.kind === "tentAmber"
                ? atlas.tentAmber
                : hs.kind === "tentCyan"
                ? atlas.tentCyan
                : hs.kind === "skiffRed"
                ? atlas.skiffRed
                : hs.kind === "skiffWhite"
                ? atlas.skiffWhite
                : hs.kind === "reactor"
                ? atlas.reactor
                : hs.kind === "cryo"
                ? atlas.cryoPod
                : hs.kind === "crawler"
                ? atlas.crawlerBot
                : hs.kind === "crate"
                ? atlas.crate
                : hs.kind === "chevron"
                ? atlas.chevronSign
                : hs.kind === "marshal"
                ? atlas.marshalBot
                : atlas.techSpire;
            const cheerBounce = hs.kind === "marshal" ? Math.max(0, Math.sin(elapsed * 7 + (hs.phase ?? 0)) * 2.5) : 0;
            drawBakedStack(ctx, st, sx, sy, hs.angle, hs.scale, cheerBounce, true);
          },
        });
      }

      // Overhead Start Gantry at Entrance Bay (z = 104)
      const [gantSx, gantSy] = worldToScreen(0, 104);
      if (isVisible(gantSx, gantSy)) {
        drawList.push({
          sortZ: 104.2,
          render: () => drawBakedStack(ctx, atlas.startGantry, gantSx, gantSy, 0, 2.7, 0, false),
        });
      }

      // Sector Props from worldData
      for (const pr of worldData.props) {
        const [sx, sy] = worldToScreen(pr.x, pr.z);
        if (!isVisible(sx, sy)) continue;
        drawList.push({
          sortZ: pr.z,
          render: () => {
            const st =
              pr.kind === "reactor"
                ? atlas.reactor
                : pr.kind === "cryo"
                ? atlas.cryoPod
                : pr.kind === "holotable" || pr.kind === "statue"
                ? atlas.terminalActive
                : atlas.crate;
            drawBakedStack(ctx, st, sx, sy, pr.rotY, 1.4, 0, true);
          },
        });
      }

      // Seal Consoles + Floating Rotating Holo Hex Seals
      for (const te of termEntries) {
        const [sx, sy] = worldToScreen(te.x, te.z);
        if (!isVisible(sx, sy)) continue;
        drawList.push({
          sortZ: te.z,
          render: () => {
            drawBakedStack(ctx, te.active ? atlas.terminalActive : atlas.terminalLocked, sx, sy, 0, 1.6, 0, true);
            const bob = 10 + Math.sin(elapsed * 3.5 + te.id) * 2.5;
            drawBakedStack(ctx, atlas.sealHolo, sx, sy, elapsed * 1.4, 1.5, bob, false);
          },
        });
      }

      // Lore Pylons & Floating Data Shards
      for (const le of loreEntries) {
        const [sx, sy] = worldToScreen(le.x, le.z);
        if (!isVisible(sx, sy)) continue;
        drawList.push({
          sortZ: le.z,
          render: () => drawBakedStack(ctx, atlas.lorePylon, sx, sy, elapsed * 0.5, 1.4, 0, true),
        });
      }

      for (const se of shardEntries) {
        if (se.collected) continue;
        const [sx, sy] = worldToScreen(se.wx, se.wz);
        if (!isVisible(sx, sy)) continue;
        drawList.push({
          sortZ: se.wz,
          render: () => drawBakedStack(ctx, atlas.shard, sx, sy, elapsed * 2.6, 1.6, 6 + Math.sin(elapsed * 4 + se.wx) * 2, true),
        });
      }

      // Central Prime Radiant Shrine at (0, 0)
      const [prSx, prSy] = worldToScreen(0, 0);
      if (isVisible(prSx, prSy)) {
        drawList.push({
          sortZ: 0,
          render: () => {
            drawBakedStack(ctx, atlas.primeAltar, prSx, prSy, 0, 1.75, 0, true);
            drawBakedStack(ctx, atlas.primeCube, prSx, prSy, elapsed * 1.6, 1.65, 13 + Math.sin(elapsed * 3) * 3, false);
          },
        });
      }

      // Sentinel Drones
      for (const dr of droneStates) {
        const [sx, sy] = worldToScreen(dr.wx, dr.wz);
        if (!isVisible(sx, sy)) continue;
        const jitterX = dr.stunTimer > 0 ? Math.sin(elapsed * 40) * 1.5 : 0;
        const hover = 7 + Math.sin(elapsed * 3.5 + dr.id) * 2;
        drawList.push({
          sortZ: dr.wz,
          render: () => drawBakedStack(ctx, atlas.drone, sx + jitterX, sy, dr.angle, 1.45, hover, true),
        });
      }

      // Void-Scout Explorer (Animated Multi-Frame Sprite Stack!)
      const [exSx, exSy] = worldToScreen(player.wx, player.wz);
      const pSpeed = Math.hypot(player.vx, player.vz);
      const strideStack =
        pSpeed < 1.2
          ? atlas.explorerIdle
          : Math.sin(player.walkPhase) >= 0
          ? atlas.explorerStepL
          : atlas.explorerStepR;
      const flashBlink = player.invuln <= 0 || Math.floor(elapsed * 16) % 2 === 0;
      if (flashBlink) {
        drawList.push({
          sortZ: player.wz,
          render: () => {
            const lift = player.dashTimer > 0 ? 4 : pSpeed > 1.2 ? Math.abs(Math.sin(player.walkPhase)) * 1.8 : 0;
            drawBakedStack(ctx, strideStack, exSx, exSy, player.angle, 1.45, lift, true);
          },
        });
      }

      drawList.sort((a, b) => a.sortZ - b.sortZ);
      for (const item of drawList) item.render();

      // 7. Pixel Dust & Thruster Puffs Drawn Crisp On Top
      for (const p of puffs) {
        const [psx, psy] = worldToScreen(p.wx, p.wz);
        const alpha = Math.max(0, 1 - p.age / p.life);
        ctx.globalAlpha = alpha * 0.85;
        ctx.fillStyle = p.col;
        const sz = Math.max(2, Math.round(p.size * alpha));
        ctx.fillRect(Math.round(psx - sz / 2), Math.round(psy - p.lift - sz / 2), sz, sz);
      }
      ctx.globalAlpha = 1;

      // 8. Update Square Top-Right Minimap
      if (minimapRef.current && Math.floor(elapsed * 15) !== Math.floor((elapsed - dt) * 15)) {
        const mCtx = minimapRef.current.getContext("2d");
        if (mCtx) {
          mCtx.clearRect(0, 0, miniBg.width, miniBg.height);
          mCtx.drawImage(miniBg, 0, 0);

          for (const te of termEntries) {
            mCtx.fillStyle = te.active ? "#34d399" : "#f5c451";
            mCtx.beginPath();
            mCtx.arc(toMX(te.x), toMZ(te.z), 3, 0, Math.PI * 2);
            mCtx.fill();
          }

          mCtx.fillStyle = "#fde68a";
          mCtx.beginPath();
          mCtx.arc(toMX(0), toMZ(0), 3.5, 0, Math.PI * 2);
          mCtx.fill();

          for (const dr of droneStates) {
            mCtx.fillStyle = dr.stunTimer > 0 ? "#38bdf8" : "#f43f5e";
            mCtx.fillRect(toMX(dr.wx) - 1.5, toMZ(dr.wz) - 1.5, 3, 3);
          }

          if (guideTimer > 0 && activeGuidePath.length > 0) {
            mCtx.strokeStyle = "#38bdf8";
            mCtx.lineWidth = 1.5;
            mCtx.beginPath();
            activeGuidePath.forEach(([gx, gz], idx) => {
              if (idx === 0) mCtx.moveTo(toMX(gx), toMZ(gz));
              else mCtx.lineTo(toMX(gx), toMZ(gz));
            });
            mCtx.stroke();
          }

          mCtx.fillStyle = "#f97316";
          mCtx.beginPath();
          mCtx.arc(toMX(player.wx), toMZ(player.wz), 3.2, 0, Math.PI * 2);
          mCtx.fill();
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [phase, resetTick]);

  const holdKey = (keyName: keyof typeof keysRef.current) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      keysRef.current[keyName] = true;
    },
    onPointerUp: () => {
      keysRef.current[keyName] = false;
    },
    onPointerLeave: () => {
      keysRef.current[keyName] = false;
    },
  });

  const checkpoints = buildInvictusWorldData().checkpoints;

  return (
    <motion.div
      initial={{ clipPath: `circle(0px at ${origin.x}px ${origin.y}px)` }}
      animate={{ clipPath: `circle(175vmax at ${origin.x}px ${origin.y}px)` }}
      exit={{ clipPath: `circle(0px at ${origin.x}px ${origin.y}px)` }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[90] w-screen h-screen bg-[#070b15] overflow-hidden select-none"
    >
      {/* FULL-SCREEN PIXEL-ART SPRITE-STACKED 2D CANVAS */}
      <canvas ref={canvasRef} className="block w-full h-full [image-rendering:pixelated]" />

      {/* DUSTLINE-INSPIRED TOP PROGRESS BAR */}
      <div className="pointer-events-none absolute top-0 inset-x-0 z-30 h-1.5 bg-slate-950/90">
        <div
          className="h-full bg-gradient-to-r from-[#f97316] to-[#f5c451] transition-all duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* TOP HUD: LEFT TIMER CARD · CENTER NAV PACENOTES · RIGHT TELEMETRY & MINIMAP */}
      <div className="pointer-events-none absolute top-2.5 inset-x-3 sm:inset-x-4 z-20 flex items-start justify-between gap-2">
        {/* TOP-LEFT STAGE TIMER CARD */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="px-3 py-2 bg-[#0a0f1d]/85 backdrop-blur-md border border-slate-700/80 shadow-xl">
            <div className="font-pixel text-[7.5px] sm:text-[8.5px] text-[#f5c451] tracking-wider uppercase">
              {phase === "zooming" ? "APPROACHING INVICTUS" : sectorInfo.name}
            </div>
            <div className="font-mono-code font-bold text-xl sm:text-2xl text-white leading-tight mt-0.5">
              {formatRaceTimer(missionTime)}
            </div>
            <div className="flex items-center gap-2.5 mt-1 font-pixel text-[7px] text-slate-300">
              <span className="text-emerald-300">SEALS {sealsDone}/3</span>
              <span className="text-amber-300">SHARDS {shards}</span>
              <span className="text-sky-300">PTS {score}</span>
            </div>
          </div>

          {/* COMPACT SECTOR QUICK-WARP */}
          {phase === "exploring" && (
            <div className="hidden lg:flex flex-wrap items-center gap-1">
              {checkpoints.map((cp) => (
                <button
                  key={cp.id}
                  onClick={() => {
                    warpRequestRef.current = { x: cp.x, z: cp.z, yaw: cp.yaw };
                  }}
                  className={`px-1.5 py-0.5 text-[7px] font-pixel border transition-colors ${
                    sectorInfo.id === cp.id
                      ? "bg-[#f5c451] text-black border-[#f5c451]"
                      : "bg-[#0a0f1d]/80 text-slate-300 border-slate-700 hover:border-sky-400"
                  }`}
                >
                  {cp.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* TOP-CENTER PACENOTE CALLOUT CARDS */}
        {phase === "exploring" && (
          <div className="hidden sm:flex items-start gap-1.5">
            <div className="flex items-center gap-2.5 px-3 py-1.5 bg-sky-400 text-[#050811] border-2 border-white/80 shadow-lg">
              <span
                className="inline-block font-bold text-lg leading-none transition-transform"
                style={{ transform: `rotate(${navCallout.dirDeg}deg)` }}
              >
                ↑
              </span>
              <div className="leading-none">
                <div className="font-mono-code font-black text-base">{navCallout.distM}m</div>
                <div className="font-pixel text-[7px] mt-0.5">{navCallout.label}</div>
              </div>
            </div>
            <div className="px-2.5 py-1.5 bg-[#0a0f1d]/85 text-[#f5c451] border border-[#f5c451]/60 leading-none">
              <div className="font-pixel text-[7px] text-slate-300">COURSE</div>
              <div className="font-mono-code font-bold text-xs mt-1">{navCallout.sub}</div>
            </div>
          </div>
        )}

        {/* TOP-RIGHT SPEED/SHIELDS + PAUSE + SQUARE MINIMAP */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2 px-2.5 py-1.5 bg-[#0a0f1d]/85 backdrop-blur-md border border-slate-700/80 shadow-xl">
            <div className="text-right pr-2 border-r border-slate-700">
              <div className="font-mono-code font-bold text-lg text-white leading-none">{speedVal}</div>
              <div className="font-pixel text-[6.5px] text-slate-400">KM/H</div>
            </div>
            <div className="font-pixel text-[8px] text-sky-300" title="Suit Shields">
              {"♦".repeat(Math.max(0, shields))}
              <span className="text-slate-600">{"◇".repeat(Math.max(0, 3 - shields))}</span>
            </div>
            <button
              onClick={() => setPaused((p) => !p)}
              title="Pause (P)"
              className="p-1 border border-slate-600 text-slate-200 hover:border-amber-400"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={resetEntireShip}
              title="Restart (R)"
              className="p-1 border border-slate-600 text-slate-200 hover:border-sky-400"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setSfxOn((v) => !v)}
              title={sfxOn ? "Mute" : "Unmute"}
              className="p-1 border border-slate-600 text-slate-200 hover:border-sky-400"
            >
              {sfxOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={onClose}
              aria-label="Exit Invictus Exploration"
              className="flex items-center gap-1 px-2 py-1 bg-[#4c121e] border border-[#f43f5e]/60 text-white font-pixel text-[7.5px] hover:bg-[#6e1a2b]"
            >
              <X className="w-3 h-3" /> EXIT
            </button>
          </div>

          {/* DUSTLINE-STYLE SQUARE MINIMAP */}
          {phase === "exploring" && (
            <div className="border border-slate-600/80 bg-[#050811]/85 shadow-xl overflow-hidden">
              <canvas ref={minimapRef} width={136} height={148} className="block" />
            </div>
          )}
        </div>
      </div>

      {/* FLOATING NARRATIVE STORY TRANSMISSION CARD (BOTTOM-LEFT) */}
      {phase === "exploring" && storyComms && (
        <div className="pointer-events-auto absolute bottom-16 left-3 sm:left-5 z-20 max-w-md bg-[#0a0f1d]/90 backdrop-blur-md border border-sky-400/55 px-3.5 py-2.5 shadow-2xl">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="flex items-center gap-1.5 font-pixel text-[7.5px] text-[#f5c451]">
              <Radio className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
              {storyComms.speaker}
            </span>
            <button
              onClick={() => setStoryComms(null)}
              aria-label="Close Story Transmission"
              className="px-1.5 py-0.5 font-pixel text-[7px] bg-slate-800 text-slate-300 hover:text-white"
            >
              OK
            </button>
          </div>
          <div className="font-pixel text-[8.5px] text-sky-200 mb-1">{storyComms.title}</div>
          <p className="text-[11px] font-mono-code text-slate-200 leading-relaxed">{storyComms.body}</p>
        </div>
      )}

      {/* CONTEXT ACTION PROMPT */}
      {phase === "exploring" && nearPrompt && (
        <div className="pointer-events-none absolute bottom-16 inset-x-0 z-20 flex justify-center">
          <div className="px-4 py-1.5 bg-[#f5c451] text-[#050811] font-pixel text-[8.5px] shadow-[0_0_24px_rgba(245,196,81,0.75)] animate-bounce">
            {nearPrompt}
          </div>
        </div>
      )}

      {/* FLOATING BOTTOM CONTROLS BAR */}
      <div className="pointer-events-none absolute bottom-0 inset-x-0 z-20 p-2.5 sm:p-3.5 flex flex-col items-center gap-1.5">
        <div className="px-3 py-1 bg-[#0a0f1d]/85 backdrop-blur-md border border-slate-700/80 font-mono-code text-[10px] text-sky-200 max-w-2xl truncate">
          {shipLog}
        </div>

        <div className="pointer-events-auto w-full flex items-center justify-between gap-2 px-3 py-1.5 bg-[#0a0f1d]/85 backdrop-blur-md border border-slate-700/80">
          <div className="flex items-center gap-2 font-mono-code text-[10px] text-slate-300">
            <span className="hidden sm:inline text-slate-400">WASD / Arrows Move</span>
            <button
              onClick={() => (keysRef.current.guidePressed = true)}
              className="flex items-center gap-1 px-2 py-1 bg-sky-500/20 border border-sky-400/60 text-sky-200 font-pixel text-[7.5px] hover:bg-sky-500/35"
            >
              [E] GUIDE
            </button>
            <button
              onClick={() => (keysRef.current.empPressed = true)}
              className={`flex items-center gap-1 px-2 py-1 border font-pixel text-[7.5px] ${
                empCooldownPct > 0
                  ? "bg-slate-900 border-slate-700 text-slate-500"
                  : "bg-indigo-500/25 border-indigo-400/70 text-indigo-200 hover:bg-indigo-500/40"
              }`}
            >
              <Zap className="w-3 h-3" /> {empCooldownPct > 0 ? `EMP ${100 - empCooldownPct}%` : "[F] EMP"}
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button {...holdKey("turnLeft")} className="px-2 py-1 bg-slate-900 border border-slate-700 text-white text-[11px]">
              ◀
            </button>
            <button {...holdKey("up")} className="px-2 py-1 bg-slate-900 border border-slate-700 text-white text-[11px]">
              ▲
            </button>
            <button {...holdKey("down")} className="px-2 py-1 bg-slate-900 border border-slate-700 text-white text-[11px]">
              ▼
            </button>
            <button {...holdKey("turnRight")} className="px-2 py-1 bg-slate-900 border border-slate-700 text-white text-[11px]">
              ▶
            </button>
            <button
              onClick={() => {
                if (phase === "zooming") setPhase("exploring");
                else keysRef.current.actionPressed = true;
              }}
              className="ml-1 px-3 py-1 bg-[#38bdf8] text-[#050811] font-pixel text-[7.5px] font-bold"
            >
              {phase === "zooming" ? "BOARD NOW [SPACE]" : "[SPACE] ACT / DASH"}
            </button>
          </div>
        </div>
      </div>

      {/* PAUSED OVERLAY */}
      {paused && phase === "exploring" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#040710]/70 backdrop-blur-sm">
          <div className="px-8 py-6 bg-[#0a0f1d] border-2 border-[#f5c451] text-center">
            <h3 className="font-pixel text-base text-[#f5c451]">BOARDING PAUSED</h3>
            <div className="mt-4 flex justify-center gap-3">
              <button onClick={() => setPaused(false)} className="px-4 py-2 bg-[#f5c451] text-black font-pixel text-[9px]">
                RESUME [P]
              </button>
              <button onClick={resetEntireShip} className="px-4 py-2 border border-sky-400 text-sky-200 font-pixel text-[9px]">
                RESTART
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CAUGHT / SHIELD DEPLETED */}
      {phase === "caught" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050811]/82 backdrop-blur-md">
          <div className="p-6 max-w-md border-2 border-[#f43f5e] bg-[#0a0f1d] text-center shadow-2xl">
            <h3 className="font-pixel text-base text-[#f43f5e]">SENTINEL LOCKDOWN</h3>
            <p className="mt-2 font-mono-code text-xs text-slate-300">
              Your void suit shields collapsed. Press [F] Ion EMP to stun Sentinels before crossing open arcs!
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <button onClick={resetEntireShip} className="px-4 py-2 bg-[#f5c451] text-[#050811] font-pixel text-[9px]">
                RETRY [R]
              </button>
              <button onClick={onClose} className="px-4 py-2 border border-slate-600 text-slate-300 font-pixel text-[9px]">
                EXIT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / PRIME RADIANT RECOVERY */}
      {phase === "victory" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#040710]/85 backdrop-blur-md">
          <div className="p-7 max-w-lg border-2 border-[#f5c451] bg-[#0a0f1d]/95 text-center shadow-[0_0_60px_rgba(245,196,81,0.3)]">
            <Trophy className="w-10 h-10 text-[#f5c451] mx-auto animate-bounce" />
            <h3 className="mt-3 font-pixel text-base text-[#f5c451]">PRIME RADIANT CLAIMED</h3>
            <p className="mt-2 font-mono-code text-xs text-slate-200 leading-relaxed">
              &ldquo;Hari Seldon&apos;s equations live inside the crystal lattice. Humanity&apos;s path through the Second Crisis is illuminated.&rdquo;
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 font-pixel text-[8px]">
              <div className="p-2 border border-slate-700 text-sky-300">TIME {formatRaceTimer(missionTime)}</div>
              <div className="p-2 border border-slate-700 text-amber-300">SHARDS {shards}</div>
              <div className="p-2 border border-slate-700 text-emerald-300">PTS {score}</div>
            </div>
            <div className="mt-5 flex justify-center gap-3">
              <button onClick={resetEntireShip} className="px-4 py-2 bg-slate-800 border border-slate-600 text-slate-200 font-pixel text-[8.5px]">
                PLAY AGAIN
              </button>
              <button
                onClick={onClose}
                className="flex items-center gap-1.5 px-5 py-2 bg-[#f5c451] text-[#050811] font-pixel text-[8.5px]"
              >
                <Sparkles className="w-3.5 h-3.5" /> RETURN TO PORTFOLIO
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
