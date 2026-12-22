export interface ShipTerminalDef {
  id: number;
  x: number;
  z: number;
  unlocksGateGroup: number; // 1 = East Skybridge, 2 = West Skybridge, 3 = North Vault Bridge
  label: string;
  speaker: string;
  transmission: string;
}

export interface ShipLoreDef {
  x: number;
  z: number;
  speaker: string;
  title: string;
  text: string;
}

export interface ShipDroneDef {
  id: number;
  mode: "arc" | "patrol";
  // For "arc": patrols back & forth along a ring radius between two angles
  ringR?: number;
  aMin?: number;
  aMax?: number;
  startA?: number;
  // For "patrol": linear waypoints
  waypoints?: [number, number][];
  speed: number; // world units/sec
  visionRange: number;
}

export interface ShipPropDef {
  x: number;
  z: number;
  rotY: number;
  kind: "reactor" | "holotable" | "cryo" | "statue" | "crate";
  sector: number;
}

export interface ShipGateDef {
  groupId: number;
  x: number;
  z: number;
  rotY: number; // 0 = blocks North-South hall (door faces Z), Math.PI/2 = blocks East-West bridge (door faces X)
  halfWidth: number;
}

export interface StoryChapterBeat {
  act: string;
  objective: string;
  speaker: string;
  transmission: string;
}

export const SHIP_GEOM = {
  OUTER_R: 76,
  OUTER_HALF_W: 4.3,
  MID_R: 46,
  MID_HALF_W: 4.1,
  INNER_R: 24,
  INNER_HALF_W: 3.7,
  SANCTUM_R: 13.8,
  TUNNEL_HALF_W: 3.6,
  TUNNEL_Z_MIN: 72,
  TUNNEL_Z_MAX: 112,
  BRIDGE_HALF_W: 2.8,
};

export const STORY_CHAPTERS: StoryChapterBeat[] = [
  {
    act: "ACT I · THE DRIFTING TITAN",
    objective: "Advance north through the Boarding Spine, then curve east along the Outer Ring to Dock Seal [T1].",
    speaker: "DEMERZEL COMMS UPLINK",
    transmission:
      "Seven centuries ago, the 1000m warship INVICTUS vanished mid-jump with a rogue Prime Radiant aboard. Its Sentinel security net is live—use [SPACE] to Thruster-Dash, [E] for RIG Holo-Guide, and [F] for Ion EMP.",
  },
  {
    act: "ACT II · FROZEN CREW",
    objective: "Cross the East Glass Skybridge into the Middle Ring and slice Cryo Seal [T2] at the north arc.",
    speaker: "CHIEF ENGINEER VORN · ARCHIVE",
    transmission:
      "East Skybridge containment fields dropped! Crossing the open void between rings now. Bypass Cryo Terminal [T2] in the northern arc to unseal the Inner Cathedral Spire.",
  },
  {
    act: "ACT III · CATHEDRAL OF TIME",
    objective: "Cross the West Skybridge to the Inner Cathedral Ring and break Vault Seal [T3] on the South altar.",
    speaker: "CAPTAIN THYRA · BLACKBOX #09",
    transmission:
      "The Prime Radiant rewrote our jump coordinates beyond the end of Empire. Break Vault Seal [T3] in the Cathedral Ring to open the central Sanctum Dome.",
  },
  {
    act: "FINALE · HEART OF THE RADIANT",
    objective: "Cross the open North Vault Bridge into the Sanctum Dome (0, 0) and claim the Prime Radiant [SPACE]!",
    speaker: "HARI SELDON · VAULT ECHO",
    transmission:
      "You have walked the spiral of the Invictus from outer hull to singularity heart. Step into the Sanctum Dome and recover the Prime Radiant.",
  },
];

export interface InvictusWorldData {
  spawn: { x: number; z: number; yaw: number };
  radiant: { x: number; z: number };
  terminals: ShipTerminalDef[];
  lores: ShipLoreDef[];
  gates: ShipGateDef[];
  drones: ShipDroneDef[];
  props: ShipPropDef[];
  shards: [number, number][];
  checkpoints: { id: number; label: string; x: number; z: number; yaw: number }[];
}

export function getSectorFromWorldPos(wx: number, wz: number): { id: number; name: string; trim: string } {
  const dist = Math.hypot(wx, wz);
  if (wz > 80.5) {
    return { id: 1, name: "BOARDING SPINE · ENTRANCE TUNNEL", trim: "#F5C451" };
  }
  if (dist > 60) {
    if (wz < -10) return { id: 2, name: "SECTOR 2 · OUTER CRYO PROMENADE", trim: "#38BDF8" };
    return { id: 2, name: "SECTOR 1 · OUTER DOCKING RING", trim: "#F5C451" };
  }
  if (dist > 34) {
    return { id: 3, name: "SECTOR 3 · GIMBAL ENGINEERING RING", trim: "#FB923C" };
  }
  if (dist > 15) {
    return { id: 4, name: "SECTOR 4 · CATHEDRAL SPIRE RING", trim: "#C084FC" };
  }
  return { id: 5, name: "SECTOR 5 · SELDON VAULT SANCTUM", trim: "#FDE68A" };
}

/** Analytical collision check along true smooth rings, glass skybridges & entrance tunnel (zero jagged corners). */
export function isWalkableWorld(wx: number, wz: number, openGates: Set<number>, margin = 0.68): boolean {
  const {
    OUTER_R,
    OUTER_HALF_W,
    MID_R,
    MID_HALF_W,
    INNER_R,
    INNER_HALF_W,
    SANCTUM_R,
    TUNNEL_HALF_W,
    TUNNEL_Z_MIN,
    TUNNEL_Z_MAX,
    BRIDGE_HALF_W,
  } = SHIP_GEOM;

  // Check closed Blast Gates first
  if (!openGates.has(1) && Math.abs(wz) <= BRIDGE_HALF_W + 1.5 && wx >= 57.6 - margin && wx <= 60.4 + margin) {
    return false;
  }
  if (!openGates.has(2) && Math.abs(wz) <= BRIDGE_HALF_W + 1.5 && wx >= -36.4 - margin && wx <= -33.6 + margin) {
    return false;
  }
  if (!openGates.has(3) && Math.abs(wx) <= BRIDGE_HALF_W + 1.5 && wz >= -18.9 - margin && wz <= -16.1 + margin) {
    return false;
  }

  const r = Math.hypot(wx, wz);

  // 1. South Boarding Tunnel
  if (Math.abs(wx) <= TUNNEL_HALF_W - margin && wz >= TUNNEL_Z_MIN && wz <= TUNNEL_Z_MAX - margin) return true;
  // 2. Outer Ring
  if (r >= OUTER_R - OUTER_HALF_W + margin && r <= OUTER_R + OUTER_HALF_W - margin) return true;
  // 3. East Skybridge (Outer -> Mid)
  if (Math.abs(wz) <= BRIDGE_HALF_W - margin && wx >= MID_R + MID_HALF_W - 2.2 && wx <= OUTER_R - OUTER_HALF_W + 2.2) {
    return true;
  }
  // 4. Middle Ring
  if (r >= MID_R - MID_HALF_W + margin && r <= MID_R + MID_HALF_W - margin) return true;
  // 5. West Skybridge (Mid -> Inner)
  if (Math.abs(wz) <= BRIDGE_HALF_W - margin && wx >= -(MID_R - MID_HALF_W + 2.2) && wx <= -(INNER_R + INNER_HALF_W - 2.2)) {
    return true;
  }
  // 6. Inner Cathedral Ring
  if (r >= INNER_R - INNER_HALF_W + margin && r <= INNER_R + INNER_HALF_W - margin) return true;
  // 7. North Vault Bridge (Inner North -> Sanctum)
  if (Math.abs(wx) <= BRIDGE_HALF_W - margin && wz >= -(INNER_R - INNER_HALF_W + 2.2) && wz <= -(SANCTUM_R - 2.2)) {
    return true;
  }
  // 8. Central Sanctum Dome
  if (r <= SANCTUM_R - margin) return true;

  return false;
}

export function buildInvictusWorldData(): InvictusWorldData {
  const terminals: ShipTerminalDef[] = [
    {
      id: 1,
      x: Math.cos(Math.PI * 0.25) * SHIP_GEOM.OUTER_R,
      z: Math.sin(Math.PI * 0.25) * SHIP_GEOM.OUTER_R, // South-East Outer Ring
      unlocksGateGroup: 1,
      label: "DOCK SEAL 01 OVERRIDDEN · EAST SKYBRIDGE OPEN!",
      speaker: "SYSTEM OVERRIDE // SEAL 01",
      transmission:
        "East Skybridge atmospheric lock disengaged! Follow the Outer Ring north to East-Zero and cross the glass tube over deep space into the Middle Ring.",
    },
    {
      id: 2,
      x: 0,
      z: -SHIP_GEOM.MID_R, // Due North of Middle Ring
      unlocksGateGroup: 2,
      label: "CRYO SEAL 02 BYPASSED · WEST SKYBRIDGE UNLOCKED!",
      speaker: "CRYO TELEMETRY // SEAL 02",
      transmission:
        "Cryo-stasis manifolds diverted. Head west around the Gimbal Ring to cross the West Cathedral Skybridge into the Inner Spire!",
    },
    {
      id: 3,
      x: 0,
      z: SHIP_GEOM.INNER_R, // Due South of Inner Ring
      unlocksGateGroup: 3,
      label: "VAULT SEAL 03 BROKEN · SANCTUM DOME OPEN!",
      speaker: "VAULT ARCHIVE // FINAL SEAL 03",
      transmission:
        "Central Vault Forcefield lowered! Follow the Cathedral Ring around to the North Vault Bridge and claim Hari Seldon's Prime Radiant.",
    },
  ];

  const gates: ShipGateDef[] = [
    { groupId: 1, x: 59, z: 0, rotY: Math.PI / 2, halfWidth: SHIP_GEOM.BRIDGE_HALF_W },
    { groupId: 2, x: -35, z: 0, rotY: Math.PI / 2, halfWidth: SHIP_GEOM.BRIDGE_HALF_W },
    { groupId: 3, x: 0, z: -17.5, rotY: 0, halfWidth: SHIP_GEOM.BRIDGE_HALF_W },
  ];

  const lores: ShipLoreDef[] = [
    {
      x: -2.4,
      z: 93,
      speaker: "DOCKING CONTROL LOG #01",
      title: "THE GHOST SPINE",
      text: "Year 12,067: Emperor ordered a blind jump. When the Invictus emerged 700 years adrift, the crew had walked toward the Vault Sanctum and vanished into math.",
    },
    {
      x: -SHIP_GEOM.OUTER_R,
      z: 0,
      speaker: "STASIS HANGAR RECORDER",
      title: "SILENT SHUTTLE BAY",
      text: "Port hull clamps still hold an Imperial shuttle fueled for launch. Whoever boarded never came back from the Inner Cathedral.",
    },
    {
      x: 0,
      z: SHIP_GEOM.MID_R,
      speaker: "CHIEF ENGINEER VORN",
      title: "THREE GIMBAL SINGULARITY",
      text: "Our counter-rotating rings don't just fold space—inside the central dome they hold Seldon's Prime Radiant in perpetual zero-entropy stasis.",
    },
    {
      x: SHIP_GEOM.INNER_R,
      z: 0,
      speaker: "CATHEDRAL ARCHIVE #04",
      title: "SENTINEL OVERRIDE TIP",
      text: "Sentinels sweep crimson containment beams along the Cathedral curves. Trigger [F] EMP Disruptor to scramble their optics cleanly.",
    },
  ];

  const drones: ShipDroneDef[] = [
    { id: 1, mode: "arc", ringR: SHIP_GEOM.OUTER_R, aMin: 0.48, aMax: 1.15, startA: 0.95, speed: 6.5, visionRange: 10.5 },
    { id: 2, mode: "arc", ringR: SHIP_GEOM.OUTER_R, aMin: -0.95, aMax: -0.15, startA: -0.5, speed: 7.0, visionRange: 10.5 },
    { id: 3, mode: "arc", ringR: SHIP_GEOM.MID_R, aMin: -1.35, aMax: -0.25, startA: -0.85, speed: 6.8, visionRange: 10.5 },
    { id: 4, mode: "arc", ringR: SHIP_GEOM.MID_R, aMin: -2.95, aMax: -1.85, startA: -2.35, speed: 7.0, visionRange: 10.5 },
    { id: 5, mode: "arc", ringR: SHIP_GEOM.INNER_R, aMin: 0.35, aMax: 1.35, startA: 0.85, speed: 6.2, visionRange: 9.5 },
  ];

  const props: ShipPropDef[] = [
    { x: -2.3, z: 101, rotY: 0.2, kind: "crate", sector: 1 },
    { x: 2.3, z: 86, rotY: -0.3, kind: "holotable", sector: 1 },
    { x: SHIP_GEOM.OUTER_R * 0.96, z: 14, rotY: 0, kind: "reactor", sector: 2 },
    { x: -SHIP_GEOM.OUTER_R * 0.96, z: 18, rotY: 0.4, kind: "crate", sector: 2 },
    { x: SHIP_GEOM.MID_R * Math.cos(-0.6), z: SHIP_GEOM.MID_R * Math.sin(-0.6), rotY: 0, kind: "cryo", sector: 3 },
    { x: SHIP_GEOM.MID_R * Math.cos(-2.4), z: SHIP_GEOM.MID_R * Math.sin(-2.4), rotY: 0, kind: "cryo", sector: 3 },
    { x: 0, z: SHIP_GEOM.MID_R + 2.2, rotY: 0, kind: "reactor", sector: 3 },
    { x: -6.5, z: -6.5, rotY: Math.PI / 4, kind: "statue", sector: 5 },
    { x: 6.5, z: -6.5, rotY: -Math.PI / 4, kind: "statue", sector: 5 },
    { x: -6.5, z: 6.5, rotY: Math.PI * 0.75, kind: "holotable", sector: 5 },
    { x: 6.5, z: 6.5, rotY: -Math.PI * 0.75, kind: "holotable", sector: 5 },
  ];

  const shards: [number, number][] = [
    [0, 96],
    [0, 82],
    [SHIP_GEOM.OUTER_R * Math.cos(1.1), SHIP_GEOM.OUTER_R * Math.sin(1.1)],
    [SHIP_GEOM.OUTER_R * Math.cos(0.35), SHIP_GEOM.OUTER_R * Math.sin(0.35)],
    [65, 0],
    [SHIP_GEOM.MID_R * Math.cos(-0.5), SHIP_GEOM.MID_R * Math.sin(-0.5)],
    [SHIP_GEOM.MID_R * Math.cos(-2.2), SHIP_GEOM.MID_R * Math.sin(-2.2)],
    [-31, 0],
    [SHIP_GEOM.INNER_R * Math.cos(0.75), SHIP_GEOM.INNER_R * Math.sin(0.75)],
    [SHIP_GEOM.INNER_R * Math.cos(-0.75), SHIP_GEOM.INNER_R * Math.sin(-0.75)],
    [-4.5, 0],
    [4.5, 0],
  ];

  const checkpoints = [
    { id: 1, label: "1. TUNNEL", x: 0, z: 108, yaw: 0 },
    { id: 2, label: "2. OUTER RING", x: 0, z: SHIP_GEOM.OUTER_R, yaw: -Math.PI / 2 },
    { id: 3, label: "3. GIMBAL RING", x: SHIP_GEOM.MID_R, z: 0, yaw: 0 },
    { id: 4, label: "4. INNER SPIRE", x: -SHIP_GEOM.INNER_R, z: 0, yaw: Math.PI },
    { id: 5, label: "5. VAULT GATE", x: 0, z: -SHIP_GEOM.INNER_R, yaw: Math.PI },
  ];

  return {
    spawn: { x: 0, z: 108, yaw: 0 },
    radiant: { x: 0, z: 0 },
    terminals,
    lores,
    gates,
    drones,
    props,
    shards,
    checkpoints,
  };
}

/** Generates smooth breadcrumb world-points along tunnel & curved circular rings toward active objective for [E] RIG Guide. */
export function buildRingGuidePath(px: number, pz: number, targetX: number, targetZ: number): [number, number][] {
  const pts: [number, number][] = [];
  const sampleArc = (r: number, a0: number, a1: number, steps: number) => {
    let diff = a1 - a0;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    for (let i = 1; i <= steps; i++) {
      const a = a0 + (diff * i) / steps;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  };
  const sampleLine = (x0: number, z0: number, x1: number, z1: number, steps: number) => {
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      pts.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  };

  let curX = px;
  let curZ = pz;

  // If still inside Boarding Tunnel, lead straight north to Outer Ring south entry
  if (curZ > 80) {
    sampleLine(curX, curZ, 0, SHIP_GEOM.OUTER_R, 10);
    curX = 0;
    curZ = SHIP_GEOM.OUTER_R;
  }

  const curR = Math.hypot(curX, curZ);
  const tgtR = Math.hypot(targetX, targetZ);

  if (curR > 60) {
    const aCur = Math.atan2(curZ, curX);
    if (tgtR > 60) {
      sampleArc(SHIP_GEOM.OUTER_R, aCur, Math.atan2(targetZ, targetX), 18);
      return pts;
    }
    sampleArc(SHIP_GEOM.OUTER_R, aCur, 0, 14);
    sampleLine(SHIP_GEOM.OUTER_R, 0, SHIP_GEOM.MID_R, 0, 8);
    curX = SHIP_GEOM.MID_R;
    curZ = 0;
  }

  if (Math.hypot(curX, curZ) > 34) {
    const aCur = Math.atan2(curZ, curX);
    if (tgtR > 34 && tgtR <= 60) {
      sampleArc(SHIP_GEOM.MID_R, aCur, Math.atan2(targetZ, targetX), 16);
      return pts;
    }
    sampleArc(SHIP_GEOM.MID_R, aCur, Math.PI, 14);
    sampleLine(-SHIP_GEOM.MID_R, 0, -SHIP_GEOM.INNER_R, 0, 8);
    curX = -SHIP_GEOM.INNER_R;
    curZ = 0;
  }

  if (Math.hypot(curX, curZ) > 15) {
    const aCur = Math.atan2(curZ, curX);
    if (tgtR > 15 && tgtR <= 34) {
      sampleArc(SHIP_GEOM.INNER_R, aCur, Math.atan2(targetZ, targetX), 14);
      return pts;
    }
    sampleArc(SHIP_GEOM.INNER_R, aCur, -Math.PI / 2, 10);
    sampleLine(0, -SHIP_GEOM.INNER_R, targetX, targetZ, 10);
    return pts;
  }

  sampleLine(curX, curZ, targetX, targetZ, 10);
  return pts;
}
