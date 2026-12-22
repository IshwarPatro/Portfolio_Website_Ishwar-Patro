export interface SectorTheme {
  id: number;
  name: string;
  deckTag: string;
  floorA: string;
  floorB: string;
  runner: string;
  wallTop: string;
  wallFace: string;
  wallEdge: string;
  trim: string;
  ambientGlow: string;
}

export interface RoomDroneDef {
  x: number; // tile x
  y: number; // tile y
  waypoints: [number, number][]; // tile coords loop
  speed: number; // px/s
  visionRange: number; // px
}

export interface RoomPropDef {
  x: number;
  y: number;
  kind: "reactor" | "holotable" | "cryo" | "crate" | "statue";
  label?: string;
}

export interface RoomLevelData {
  stage: number; // 1..5
  level: number; // 1..3
  code: string;  // "1-1" .. "5-3"
  title: string;
  objective: string;
  logText: string;
  /**
   * 16 rows x 26 cols (or larger) 2.5D interior grid:
   * '#' = Metallic Bulkhead Wall (with front facade & cast shadow)
   * 'W' = Viewport Window Wall (looking into deep space & Invictus rings)
   * 'G' = Floor Grate (amber/cyan underglow)
   * '.' = Brushed Alloy Deck
   * ',' = Royal Carpet Runner Path
   * 'T' = Security Terminal (unlocks 'D' forcefield doors when activated with SPACE)
   * 'D' = Forcefield Laser Door (blocks until Terminals activated)
   * 'L' = Lore Console (readable Foundation ship log + bonus score)
   * 'o' = Seldon Data Shard collectible
   * 'S' = Explorer Spawn
   * 'E' = Airlock Exit Elevator to next Deck
   * 'R' = Sacred Prime Radiant Altar (Sector 5-3 Finale!)
   */
  grid: string[];
  drones: RoomDroneDef[];
  props: RoomPropDef[];
}

export const SECTOR_THEMES: SectorTheme[] = [
  {
    id: 1,
    name: "SECTOR 1 · OUTER DOCKING RING",
    deckTag: "AIRLOCK & CARGO BAYS",
    floorA: "#1A2232",
    floorB: "#151C29",
    runner: "#273752",
    wallTop: "#475569",
    wallFace: "#293548",
    wallEdge: "#0F172A",
    trim: "#F5C451",
    ambientGlow: "rgba(245, 196, 81, 0.16)",
  },
  {
    id: 2,
    name: "SECTOR 2 · COOLANT & CRYO DECKS",
    deckTag: "HYDRO-CONDUIT RING",
    floorA: "#122634",
    floorB: "#0E1E2A",
    runner: "#164E63",
    wallTop: "#335C73",
    wallFace: "#1C3B4D",
    wallEdge: "#081C26",
    trim: "#38BDF8",
    ambientGlow: "rgba(56, 189, 248, 0.16)",
  },
  {
    id: 3,
    name: "SECTOR 3 · GIMBAL ENGINEERING",
    deckTag: "SINGULARITY DRIVE CORE",
    floorA: "#241B29",
    floorB: "#1C1421",
    runner: "#4C1D42",
    wallTop: "#5C4766",
    wallFace: "#382940",
    wallEdge: "#140D18",
    trim: "#FB923C",
    ambientGlow: "rgba(251, 146, 60, 0.16)",
  },
  {
    id: 4,
    name: "SECTOR 4 · CATHEDRAL SPIRE",
    deckTag: "IMPERIAL NAVIGATION HALLS",
    floorA: "#191E33",
    floorB: "#131729",
    runner: "#312E6B",
    wallTop: "#52527A",
    wallFace: "#2D2E4D",
    wallEdge: "#0B0D1C",
    trim: "#A78BFA",
    ambientGlow: "rgba(167, 139, 250, 0.17)",
  },
  {
    id: 5,
    name: "SECTOR 5 · SELDON VAULT SANCTUM",
    deckTag: "CHAMBER OF THE PRIME RADIANT",
    floorA: "#261E11",
    floorB: "#1C160C",
    runner: "#6E4713",
    wallTop: "#8C672A",
    wallFace: "#4D3612",
    wallEdge: "#1C1104",
    trim: "#FDE68A",
    ambientGlow: "rgba(253, 230, 138, 0.22)",
  },
];

// 26 cols x 15 rows helper so every corridor/chamber has clean perimeter walls & zero unreachable islands
function buildChamber(
  innerBlocks: { x: number; y: number; w: number; h: number }[],
  windows: number[],
  runners: { x: number; y: number; w: number; h: number }[],
  grates: [number, number][],
  terminals: [number, number][],
  doors: [number, number][],
  lores: [number, number][],
  orbs: [number, number][],
  spawn: [number, number],
  exit: [number, number],
  isRadiant = false
): string[] {
  const cols = 26;
  const rows = 15;
  const g: string[][] = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) =>
      y === 0 || y === rows - 1 || x === 0 || x === cols - 1 ? "#" : "."
    )
  );

  for (const wx of windows) {
    if (wx > 0 && wx < cols - 1) g[0][wx] = "W";
  }

  for (const r of runners) {
    for (let dy = 0; dy < r.h; dy++) {
      for (let dx = 0; dx < r.w; dx++) {
        const xx = r.x + dx;
        const yy = r.y + dy;
        if (xx > 0 && xx < cols - 1 && yy > 0 && yy < rows - 1) g[yy][xx] = ",";
      }
    }
  }

  for (const b of innerBlocks) {
    for (let dy = 0; dy < b.h; dy++) {
      for (let dx = 0; dx < b.w; dx++) {
        const xx = b.x + dx;
        const yy = b.y + dy;
        if (xx > 0 && xx < cols - 1 && yy > 0 && yy < rows - 1) g[yy][xx] = "#";
      }
    }
  }

  for (const [gx, gy] of grates) g[gy][gx] = "G";
  for (const [tx, ty] of terminals) g[ty][tx] = "T";
  for (const [dx, dy] of doors) g[dy][dx] = "D";
  for (const [lx, ly] of lores) g[ly][lx] = "L";
  for (const [ox, oy] of orbs) g[oy][ox] = "o";

  g[spawn[1]][spawn[0]] = "S";
  g[exit[1]][exit[0]] = isRadiant ? "R" : "E";
  return g.map((row) => row.join(""));
}

export const SHIP_ROOMS: RoomLevelData[] = [
  // ==================== SECTOR 1: OUTER DOCKING RING ====================
  {
    stage: 1,
    level: 1,
    code: "1-1",
    title: "Cathedral Airlock",
    objective: "Unlock the Blast Door [Terminal T] & board the East Lift",
    logText: "AIRLOCK LOG: Invictus drifted for 700 years before signal acquisition.",
    grid: buildChamber(
      [
        { x: 6, y: 1, h: 4, w: 2 },
        { x: 6, y: 9, h: 5, w: 2 },
        { x: 14, y: 3, h: 4, w: 2 },
        { x: 20, y: 1, h: 5, w: 2 },
        { x: 20, y: 9, h: 5, w: 2 },
      ],
      [3, 4, 10, 11, 17, 18],
      [
        { x: 1, y: 6, w: 24, h: 3 },
        { x: 9, y: 2, w: 3, h: 11 },
      ],
      [[4, 3], [4, 11], [17, 11]],
      [[10, 3]],
      [[20, 6], [20, 7], [20, 8], [21, 6], [21, 7], [21, 8]],
      [[4, 11]],
      [[5, 2], [11, 12], [17, 5], [18, 11]],
      [2, 7],
      [23, 7]
    ),
    drones: [{ x: 16, y: 10, waypoints: [[12, 10], [18, 10], [18, 4], [12, 4]], speed: 62, visionRange: 95 }],
    props: [
      { x: 3, y: 2, kind: "crate" },
      { x: 12, y: 2, kind: "holotable" },
      { x: 16, y: 12, kind: "reactor" },
    ],
  },
  {
    stage: 1,
    level: 2,
    code: "1-2",
    title: "Cargo Manifest Bay",
    objective: "Disable both cargo locks [T] & reach the Lift",
    logText: "CARGO MANIFEST: Stasis crates bound for Terminus — destination overwritten.",
    grid: buildChamber(
      [
        { x: 7, y: 2, w: 3, h: 3 },
        { x: 7, y: 9, w: 3, h: 3 },
        { x: 14, y: 5, w: 2, h: 5 },
        { x: 20, y: 1, w: 2, h: 5 },
        { x: 20, y: 9, w: 2, h: 5 },
      ],
      [4, 5, 11, 12, 18, 19],
      [
        { x: 1, y: 6, w: 24, h: 3 },
        { x: 11, y: 2, w: 2, h: 11 },
      ],
      [[5, 7], [17, 3], [17, 11]],
      [[5, 3], [17, 12]],
      [[20, 6], [20, 7], [20, 8], [21, 6], [21, 7], [21, 8]],
      [[11, 12]],
      [[3, 11], [12, 3], [17, 3], [19, 12]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 12, y: 4, waypoints: [[12, 3], [18, 3], [18, 11], [12, 11]], speed: 68, visionRange: 100 },
    ],
    props: [
      { x: 3, y: 3, kind: "crate" },
      { x: 17, y: 2, kind: "holotable" },
      { x: 11, y: 12, kind: "crate" },
    ],
  },
  {
    stage: 1,
    level: 3,
    code: "1-3",
    title: "Crew Ring Promenade",
    objective: "Unlock the Promenade Bulkhead & ascend to Sector 2",
    logText: "CREW QUARTERS: Coffee mugs remain warm. Fold-space time dilation detected.",
    grid: buildChamber(
      [
        { x: 6, y: 4, w: 2, h: 7 },
        { x: 12, y: 1, w: 2, h: 5 },
        { x: 12, y: 9, w: 2, h: 5 },
        { x: 19, y: 1, w: 2, h: 5 },
        { x: 19, y: 9, w: 2, h: 5 },
      ],
      [2, 3, 9, 10, 16, 17, 22, 23],
      [
        { x: 2, y: 2, w: 17, h: 2 },
        { x: 2, y: 11, w: 17, h: 2 },
        { x: 15, y: 6, w: 10, h: 3 },
      ],
      [[9, 7], [16, 3], [16, 11]],
      [[9, 2], [9, 12]],
      [[19, 6], [19, 7], [19, 8], [20, 6], [20, 7], [20, 8]],
      [[4, 7]],
      [[4, 2], [10, 7], [16, 3], [16, 12], [22, 3]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 10, y: 4, waypoints: [[8, 4], [10, 4], [10, 10], [8, 10]], speed: 72, visionRange: 102 },
      { x: 16, y: 4, waypoints: [[15, 3], [18, 3], [18, 11], [15, 11]], speed: 74, visionRange: 102 },
    ],
    props: [
      { x: 3, y: 2, kind: "cryo" },
      { x: 15, y: 2, kind: "holotable" },
      { x: 17, y: 12, kind: "cryo" },
    ],
  },

  // ==================== SECTOR 2: COOLANT & CRYO DECKS ====================
  {
    stage: 2,
    level: 1,
    code: "2-1",
    title: "Coolant Bridge",
    objective: "Route past Coolant Drones, unlock [T] & reach Lift",
    logText: "THERMAL DECK: Liquid helium conduits regulate the outer ring spin.",
    grid: buildChamber(
      [
        { x: 6, y: 1, w: 2, h: 5 },
        { x: 6, y: 9, w: 2, h: 5 },
        { x: 13, y: 4, w: 3, h: 7 },
        { x: 20, y: 1, w: 2, h: 5 },
        { x: 20, y: 9, w: 2, h: 5 },
      ],
      [3, 4, 10, 11, 17, 18],
      [{ x: 1, y: 6, w: 24, h: 3 }],
      [[10, 3], [10, 11], [18, 7]],
      [[18, 2]],
      [[20, 6], [20, 7], [20, 8], [21, 6], [21, 7], [21, 8]],
      [[4, 11]],
      [[10, 2], [11, 12], [17, 12], [22, 11]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 10, y: 3, waypoints: [[9, 2], [18, 2], [18, 12], [9, 12]], speed: 78, visionRange: 110 },
    ],
    props: [
      { x: 4, y: 2, kind: "cryo" },
      { x: 9, y: 7, kind: "reactor" },
      { x: 17, y: 12, kind: "cryo" },
    ],
  },
  {
    stage: 2,
    level: 2,
    code: "2-2",
    title: "Cryo Stasis Wing",
    objective: "Disable Twin Cryo Seals [T] to open Central Gate",
    logText: "CRYO PODS: Imperial navigators suspended mid-jump.",
    grid: buildChamber(
      [
        { x: 5, y: 3, w: 2, h: 4 },
        { x: 5, y: 9, w: 2, h: 4 },
        { x: 12, y: 1, w: 2, h: 5 },
        { x: 12, y: 9, w: 2, h: 5 },
        { x: 19, y: 1, w: 2, h: 5 },
        { x: 19, y: 9, w: 2, h: 5 },
      ],
      [2, 3, 8, 9, 15, 16],
      [
        { x: 2, y: 6, w: 22, h: 3 },
        { x: 8, y: 2, w: 3, h: 11 },
      ],
      [[9, 7], [16, 4], [16, 10]],
      [[3, 2], [16, 12]],
      [[19, 6], [19, 7], [19, 8], [20, 6], [20, 7], [20, 8]],
      [[9, 2]],
      [[3, 12], [9, 12], [16, 2], [18, 7]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 10, y: 4, waypoints: [[8, 3], [11, 3], [11, 11], [8, 11]], speed: 78, visionRange: 108 },
      { x: 16, y: 10, waypoints: [[15, 3], [18, 3], [18, 11], [15, 11]], speed: 82, visionRange: 110 },
    ],
    props: [
      { x: 2, y: 2, kind: "cryo" },
      { x: 10, y: 2, kind: "cryo" },
      { x: 15, y: 2, kind: "holotable" },
    ],
  },
  {
    stage: 2,
    level: 3,
    code: "2-3",
    title: "Conduit Junction",
    objective: "Unlock Conduit Seals [T] & reach Gimbal Lift",
    logText: "CONDUIT LOG: Energy spikes trace deeper toward the Inner Cathedral Spire.",
    grid: buildChamber(
      [
        { x: 6, y: 4, w: 2, h: 7 },
        { x: 11, y: 1, w: 2, h: 5 },
        { x: 11, y: 9, w: 2, h: 5 },
        { x: 16, y: 4, w: 2, h: 7 },
        { x: 21, y: 1, w: 1, h: 5 },
        { x: 21, y: 9, w: 1, h: 5 },
      ],
      [4, 5, 9, 10, 14, 15, 19, 20],
      [{ x: 1, y: 6, w: 24, h: 3 }],
      [[4, 7], [9, 3], [14, 11], [19, 7]],
      [[9, 2], [14, 12], [19, 2]],
      [[21, 6], [21, 7], [21, 8]],
      [[4, 12]],
      [[4, 2], [9, 12], [14, 2], [19, 12]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 9, y: 5, waypoints: [[8, 2], [10, 2], [10, 12], [8, 12]], speed: 84, visionRange: 112 },
      { x: 14, y: 9, waypoints: [[13, 12], [15, 12], [15, 2], [13, 2]], speed: 84, visionRange: 112 },
      { x: 19, y: 5, waypoints: [[18, 2], [20, 2], [20, 12], [18, 12]], speed: 80, visionRange: 112 },
    ],
    props: [
      { x: 3, y: 3, kind: "reactor" },
      { x: 14, y: 7, kind: "holotable" },
      { x: 19, y: 11, kind: "cryo" },
    ],
  },

  // ==================== SECTOR 3: GIMBAL ENGINEERING ====================
  {
    stage: 3,
    level: 1,
    code: "3-1",
    title: "Reactor Spine",
    objective: "Access Reactor Consoles [T] & cross Engine Spine",
    logText: "ENGINEERING: Three gimbal rings stabilize a compressed black-hole jump drive.",
    grid: buildChamber(
      [
        { x: 7, y: 1, w: 2, h: 5 },
        { x: 7, y: 9, w: 2, h: 5 },
        { x: 13, y: 3, w: 3, h: 3 },
        { x: 13, y: 9, w: 3, h: 3 },
        { x: 20, y: 1, w: 2, h: 5 },
        { x: 20, y: 9, w: 2, h: 5 },
      ],
      [3, 4, 11, 12, 17, 18],
      [{ x: 1, y: 6, w: 24, h: 3 }],
      [[10, 7], [14, 7], [18, 7]],
      [[5, 2], [18, 12]],
      [[20, 6], [20, 7], [20, 8], [21, 6], [21, 7], [21, 8]],
      [[11, 12]],
      [[4, 12], [10, 2], [14, 1], [18, 2], [18, 7]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 10, y: 3, waypoints: [[10, 2], [18, 2], [18, 12], [10, 12]], speed: 88, visionRange: 118 },
      { x: 18, y: 10, waypoints: [[18, 12], [10, 12], [10, 2], [18, 2]], speed: 88, visionRange: 118 },
    ],
    props: [
      { x: 4, y: 11, kind: "reactor" },
      { x: 14, y: 7, kind: "reactor" },
      { x: 17, y: 2, kind: "holotable" },
    ],
  },
  {
    stage: 3,
    level: 2,
    code: "3-2",
    title: "Singularity Drive Bay",
    objective: "Disable Drive Interlocks [T] without triggering scanners",
    logText: "DRIVE BAY: Radiation shielding holds at 98%. Proceed past patrols.",
    grid: buildChamber(
      [
        { x: 6, y: 3, w: 2, h: 9 },
        { x: 12, y: 1, w: 2, h: 5 },
        { x: 12, y: 9, w: 2, h: 5 },
        { x: 18, y: 3, w: 2, h: 4 },
        { x: 18, y: 8, w: 2, h: 4 },
        { x: 21, y: 1, w: 1, h: 5 },
        { x: 21, y: 9, w: 1, h: 5 },
      ],
      [2, 3, 9, 10, 15, 16],
      [
        { x: 2, y: 2, w: 19, h: 1 },
        { x: 2, y: 12, w: 19, h: 1 },
      ],
      [[9, 7], [15, 7]],
      [[9, 3], [15, 11]],
      [[21, 6], [21, 7], [21, 8]],
      [[4, 12]],
      [[3, 2], [9, 12], [15, 2], [16, 12]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 9, y: 4, waypoints: [[8, 3], [11, 3], [11, 11], [8, 11]], speed: 92, visionRange: 122 },
      { x: 15, y: 10, waypoints: [[14, 11], [17, 11], [17, 3], [14, 3]], speed: 92, visionRange: 122 },
    ],
    props: [
      { x: 4, y: 2, kind: "reactor" },
      { x: 10, y: 7, kind: "holotable" },
      { x: 15, y: 3, kind: "reactor" },
    ],
  },
  {
    stage: 3,
    level: 3,
    code: "3-3",
    title: "Auxiliary Helm",
    objective: "Hack 3 Helm Consoles [T] to unlock the Cathedral Lift",
    logText: "HELM LOG: Psychohistory beacon detected directly inside the Inner Cathedral Ring.",
    grid: buildChamber(
      [
        { x: 6, y: 1, w: 2, h: 5 },
        { x: 6, y: 9, w: 2, h: 5 },
        { x: 12, y: 5, w: 3, h: 5 },
        { x: 19, y: 1, w: 2, h: 5 },
        { x: 19, y: 9, w: 2, h: 5 },
      ],
      [3, 4, 10, 11, 16, 17],
      [{ x: 1, y: 6, w: 24, h: 3 }],
      [[10, 3], [17, 3], [17, 11]],
      [[10, 2], [10, 12], [17, 2]],
      [[19, 6], [19, 7], [19, 8], [20, 6], [20, 7], [20, 8]],
      [[13, 12]],
      [[4, 2], [4, 12], [13, 2], [17, 12], [22, 11]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 10, y: 3, waypoints: [[9, 2], [17, 2], [17, 12], [9, 12]], speed: 94, visionRange: 126 },
      { x: 17, y: 11, waypoints: [[17, 12], [9, 12], [9, 2], [17, 2]], speed: 94, visionRange: 126 },
    ],
    props: [
      { x: 4, y: 11, kind: "holotable" },
      { x: 10, y: 7, kind: "holotable" },
      { x: 17, y: 11, kind: "reactor" },
    ],
  },

  // ==================== SECTOR 4: CATHEDRAL SPIRE ====================
  {
    stage: 4,
    level: 1,
    code: "4-1",
    title: "Clerisy Hall",
    objective: "Explore Cathedral Pillars, unlock [T] & advance",
    logText: "CLERISY HALL: Vault inscriptions mirror Hari Seldon's First Equation.",
    grid: buildChamber(
      [
        { x: 6, y: 3, w: 2, h: 2 },
        { x: 6, y: 10, w: 2, h: 2 },
        { x: 12, y: 3, w: 2, h: 2 },
        { x: 12, y: 10, w: 2, h: 2 },
        { x: 19, y: 1, w: 2, h: 5 },
        { x: 19, y: 9, w: 2, h: 5 },
      ],
      [3, 4, 9, 10, 15, 16],
      [
        { x: 2, y: 6, w: 22, h: 3 },
        { x: 9, y: 2, w: 2, h: 11 },
      ],
      [[9, 7], [15, 7]],
      [[9, 2], [16, 12]],
      [[19, 6], [19, 7], [19, 8], [20, 6], [20, 7], [20, 8]],
      [[3, 12]],
      [[4, 2], [9, 12], [15, 2], [17, 7], [22, 3]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 9, y: 3, waypoints: [[4, 2], [16, 2], [16, 12], [4, 12]], speed: 96, visionRange: 126 },
      { x: 16, y: 11, waypoints: [[16, 12], [4, 12], [4, 2], [16, 2]], speed: 96, visionRange: 126 },
    ],
    props: [
      { x: 3, y: 2, kind: "statue" },
      { x: 9, y: 7, kind: "holotable" },
      { x: 16, y: 2, kind: "statue" },
    ],
  },
  {
    stage: 4,
    level: 2,
    code: "4-2",
    title: "Astrolabe Gallery",
    objective: "Unseal all 3 Astrolabe Locks [T] in the Gallery",
    logText: "ASTROLABE: Centuries of galactic star charts converge upon Terminus.",
    grid: buildChamber(
      [
        { x: 5, y: 4, w: 2, h: 7 },
        { x: 10, y: 1, w: 2, h: 5 },
        { x: 10, y: 9, w: 2, h: 5 },
        { x: 15, y: 4, w: 2, h: 7 },
        { x: 20, y: 1, w: 2, h: 5 },
        { x: 20, y: 9, w: 2, h: 5 },
      ],
      [2, 3, 7, 8, 13, 14, 17, 18],
      [{ x: 1, y: 6, w: 24, h: 3 }],
      [[8, 7], [13, 7], [18, 7]],
      [[8, 2], [13, 12], [18, 2]],
      [[20, 6], [20, 7], [20, 8], [21, 6], [21, 7], [21, 8]],
      [[18, 12]],
      [[3, 2], [8, 12], [13, 2], [18, 11], [23, 11]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 8, y: 4, waypoints: [[7, 2], [9, 2], [9, 12], [7, 12]], speed: 98, visionRange: 128 },
      { x: 13, y: 10, waypoints: [[12, 12], [14, 12], [14, 2], [12, 2]], speed: 98, visionRange: 128 },
      { x: 18, y: 4, waypoints: [[17, 2], [19, 2], [19, 12], [17, 12]], speed: 98, visionRange: 128 },
    ],
    props: [
      { x: 3, y: 11, kind: "statue" },
      { x: 13, y: 7, kind: "holotable" },
      { x: 18, y: 12, kind: "holotable" },
    ],
  },
  {
    stage: 4,
    level: 3,
    code: "4-3",
    title: "Imperial Scriptorium",
    objective: "Override Scriptorium Vault Gates [T] -> Sector 5",
    logText: "SCRIPTORIUM: You stand outside the Seldon Sanctum. Prepare for Null Field.",
    grid: buildChamber(
      [
        { x: 6, y: 1, w: 2, h: 4 },
        { x: 6, y: 10, w: 2, h: 4 },
        { x: 11, y: 3, w: 4, h: 3 },
        { x: 11, y: 9, w: 4, h: 3 },
        { x: 19, y: 1, w: 2, h: 5 },
        { x: 19, y: 9, w: 2, h: 5 },
      ],
      [3, 4, 9, 10, 16, 17],
      [{ x: 1, y: 6, w: 24, h: 3 }],
      [[9, 7], [17, 7]],
      [[9, 2], [9, 12], [17, 7]],
      [[19, 6], [19, 7], [19, 8], [20, 6], [20, 7], [20, 8]],
      [[13, 7]],
      [[3, 2], [3, 12], [12, 1], [12, 13], [17, 2], [17, 12]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 9, y: 4, waypoints: [[4, 2], [17, 2], [17, 12], [4, 12]], speed: 104, visionRange: 130 },
      { x: 17, y: 10, waypoints: [[17, 12], [4, 12], [4, 2], [17, 2]], speed: 104, visionRange: 130 },
    ],
    props: [
      { x: 4, y: 2, kind: "statue" },
      { x: 4, y: 12, kind: "statue" },
      { x: 17, y: 2, kind: "holotable" },
    ],
  },

  // ==================== SECTOR 5: SELDON VAULT SANCTUM ====================
  {
    stage: 5,
    level: 1,
    code: "5-1",
    title: "Outer Vault Threshold",
    objective: "Pass the Sanctum Patrols, unlock [T] & descend",
    logText: "SANCTUM THRESHOLD: Null field dampening shields. Avoid sentinel beams.",
    grid: buildChamber(
      [
        { x: 6, y: 2, w: 2, h: 4 },
        { x: 6, y: 9, w: 2, h: 4 },
        { x: 12, y: 4, w: 2, h: 7 },
        { x: 19, y: 1, w: 2, h: 5 },
        { x: 19, y: 9, w: 2, h: 5 },
      ],
      [3, 4, 9, 10, 15, 16],
      [{ x: 1, y: 6, w: 24, h: 3 }],
      [[9, 3], [9, 11], [16, 7]],
      [[9, 2], [16, 12]],
      [[19, 6], [19, 7], [19, 8], [20, 6], [20, 7], [20, 8]],
      [[4, 12]],
      [[4, 2], [9, 12], [16, 2], [17, 7], [22, 11]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 9, y: 5, waypoints: [[8, 2], [11, 2], [11, 12], [8, 12]], speed: 104, visionRange: 132 },
      { x: 16, y: 9, waypoints: [[15, 12], [18, 12], [18, 2], [15, 2]], speed: 108, visionRange: 132 },
    ],
    props: [
      { x: 3, y: 2, kind: "statue" },
      { x: 10, y: 7, kind: "reactor" },
      { x: 16, y: 2, kind: "holotable" },
    ],
  },
  {
    stage: 5,
    level: 2,
    code: "5-2",
    title: "Seldon Corridor",
    objective: "Disable All 3 Sanctum Seals [T] -> Prime Vault",
    logText: "HARI SELDON: Equations glow behind the final obsidian seal.",
    grid: buildChamber(
      [
        { x: 5, y: 1, w: 2, h: 5 },
        { x: 5, y: 9, w: 2, h: 5 },
        { x: 10, y: 3, w: 2, h: 9 },
        { x: 15, y: 1, w: 2, h: 5 },
        { x: 15, y: 9, w: 2, h: 5 },
        { x: 20, y: 1, w: 2, h: 5 },
        { x: 20, y: 9, w: 2, h: 5 },
      ],
      [2, 3, 7, 8, 12, 13, 17, 18],
      [{ x: 1, y: 6, w: 24, h: 3 }],
      [[8, 7], [13, 7], [18, 7]],
      [[8, 2], [13, 12], [18, 2]],
      [[20, 6], [20, 7], [20, 8], [21, 6], [21, 7], [21, 8]],
      [[3, 12]],
      [[3, 2], [8, 12], [13, 2], [18, 12], [23, 3]],
      [2, 7],
      [23, 7]
    ),
    drones: [
      { x: 8, y: 3, waypoints: [[7, 2], [9, 2], [9, 12], [7, 12]], speed: 106, visionRange: 132 },
      { x: 13, y: 11, waypoints: [[12, 12], [14, 12], [14, 2], [12, 2]], speed: 108, visionRange: 132 },
      { x: 18, y: 4, waypoints: [[17, 2], [19, 2], [19, 12], [17, 12]], speed: 110, visionRange: 132 },
    ],
    props: [
      { x: 3, y: 2, kind: "statue" },
      { x: 13, y: 7, kind: "reactor" },
      { x: 18, y: 12, kind: "statue" },
    ],
  },
  {
    stage: 5,
    level: 3,
    code: "5-3",
    title: "Heart of the Prime Radiant",
    objective: "Unlock the Final Seals [T] & Claim the Prime Radiant [SPACE]!",
    logText: "THE PRIME RADIANT AWAITS: Infinite trajectories of humanity glow before you.",
    grid: buildChamber(
      [
        { x: 6, y: 3, w: 2, h: 3 },
        { x: 6, y: 9, w: 2, h: 3 },
        { x: 12, y: 2, w: 2, h: 3 },
        { x: 12, y: 10, w: 2, h: 3 },
        { x: 18, y: 1, w: 2, h: 5 },
        { x: 18, y: 9, w: 2, h: 5 },
      ],
      [3, 4, 9, 10, 15, 16, 22, 23],
      [
        { x: 2, y: 6, w: 22, h: 3 },
        { x: 20, y: 4, w: 4, h: 7 },
      ],
      [[9, 7], [15, 7], [22, 5], [22, 9]],
      [[9, 2], [9, 12], [15, 2], [15, 12]],
      [[18, 6], [18, 7], [18, 8], [19, 6], [19, 7], [19, 8]],
      [[4, 12]],
      [[4, 2], [10, 7], [16, 7], [21, 3], [21, 11]],
      [2, 7],
      [22, 7],
      true // PRIME RADIANT SHRINE AT (22, 7)!
    ),
    drones: [
      { x: 9, y: 4, waypoints: [[4, 2], [16, 2], [16, 12], [4, 12]], speed: 112, visionRange: 136 },
      { x: 16, y: 10, waypoints: [[16, 12], [4, 12], [4, 2], [16, 2]], speed: 112, visionRange: 136 },
    ],
    props: [
      { x: 3, y: 2, kind: "statue" },
      { x: 3, y: 12, kind: "statue" },
      { x: 21, y: 2, kind: "statue" },
      { x: 21, y: 12, kind: "statue" },
    ],
  },
];
