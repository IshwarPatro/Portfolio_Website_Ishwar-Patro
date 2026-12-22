import { isWalkableWorld, SHIP_GEOM } from "./invictusShipMap";

export interface BakedSpriteStack {
  slices: HTMLCanvasElement[];
  w: number;
  h: number;
  step: number;
}

export interface InvictusSpriteAtlas {
  explorerIdle: BakedSpriteStack;
  explorerStepL: BakedSpriteStack;
  explorerStepR: BakedSpriteStack;
  drone: BakedSpriteStack;
  terminalActive: BakedSpriteStack;
  terminalLocked: BakedSpriteStack;
  sealHolo: BakedSpriteStack;
  shuttle: BakedSpriteStack;
  skiffRed: BakedSpriteStack;
  skiffWhite: BakedSpriteStack;
  tentAmber: BakedSpriteStack;
  tentCyan: BakedSpriteStack;
  reactor: BakedSpriteStack;
  cryoPod: BakedSpriteStack;
  techSpire: BakedSpriteStack;
  crawlerBot: BakedSpriteStack;
  crate: BakedSpriteStack;
  chevronSign: BakedSpriteStack;
  lorePylon: BakedSpriteStack;
  shard: BakedSpriteStack;
  primeAltar: BakedSpriteStack;
  primeCube: BakedSpriteStack;
  startGantry: BakedSpriteStack;
  marshalBot: BakedSpriteStack;
}

const OUTLINE_COLOR = "#090d16";

function makeOffscreen(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function stackRepeat<T>(item: T, count: number): T[] {
  const out: T[] = [];
  for (let i = 0; i < count; i++) out.push(item);
  return out;
}

/**
 * Bakes horizontal 2D pixel-art layers into crisp 1px-outlined Canvas slices
 * for authentic Dustline Rally / SpriteCook pseudo-3D stacked rendering.
 */
function bakeStack(
  layers: string[][],
  palette: Record<string, string>,
  step = 1.05,
  autoOutline = true
): BakedSpriteStack {
  const rawH = layers[0]?.length ?? 1;
  const rawW = layers[0]?.[0]?.length ?? 1;
  const pad = autoOutline ? 1 : 0;
  const w = rawW + pad * 2;
  const h = rawH + pad * 2;

  const slices = layers.map((grid, layerIdx) => {
    const [c, ctx] = makeOffscreen(w, h);
    const shadeFactor = layers.length > 1 ? 0.84 + 0.2 * (layerIdx / (layers.length - 1)) : 1;

    // 1. Optional 1px dark silhouette outline around occupied slice pixels
    if (autoOutline) {
      ctx.fillStyle = OUTLINE_COLOR;
      for (let y = 0; y < rawH; y++) {
        for (let x = 0; x < rawW; x++) {
          const ch = grid[y]?.[x] ?? ".";
          if (ch === "." || ch === " ") continue;
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const nx = x + dx;
            const ny = y + dy;
            const nch = nx >= 0 && nx < rawW && ny >= 0 && ny < rawH ? grid[ny]?.[nx] ?? "." : ".";
            if (nch === "." || nch === " ") {
              ctx.fillRect(x + pad + dx, y + pad + dy, 1, 1);
            }
          }
        }
      }
    }

    // 2. Interior pixel colors with subtle per-layer vertical brightness gradient
    for (let y = 0; y < rawH; y++) {
      for (let x = 0; x < rawW; x++) {
        const ch = grid[y]?.[x] ?? ".";
        if (ch === "." || ch === " " || !(ch in palette)) continue;
        const hex = palette[ch];
        if (ch === "C" || ch === "E" || ch === "R" || ch === "G" || ch === "Y") {
          ctx.fillStyle = hex; // Unshaded glowing neon / visor / gold emissive accents
        } else {
          const n = parseInt(hex.slice(1), 16);
          const rr = Math.min(255, Math.round(((n >> 16) & 255) * shadeFactor));
          const gg = Math.min(255, Math.round(((n >> 8) & 255) * shadeFactor));
          const bb = Math.min(255, Math.round((n & 255) * shadeFactor));
          ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
        }
        ctx.fillRect(x + pad, y + pad, 1, 1);
      }
    }
    return c;
  });

  return { slices, w, h, step };
}

/** Draws a baked sprite stack in oblique 2D Canvas view with crisp shadow & angle rotation. */
export function drawBakedStack(
  ctx: CanvasRenderingContext2D,
  stack: BakedSpriteStack,
  sx: number,
  sy: number,
  angleRad: number,
  scale = 1,
  liftPx = 0,
  drawShadow = true
) {
  if (drawShadow) {
    ctx.fillStyle = "rgba(5, 8, 15, 0.42)";
    ctx.beginPath();
    ctx.ellipse(
      Math.round(sx + 1.5 * scale),
      Math.round(sy + 1.5 * scale),
      Math.max(3, stack.w * 0.42 * scale),
      Math.max(2, stack.h * 0.28 * scale),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  const dw = stack.w * scale;
  const dh = stack.h * scale;
  for (let i = 0; i < stack.slices.length; i++) {
    const yy = sy - i * stack.step * scale - liftPx;
    ctx.save();
    ctx.translate(sx, yy);
    if (angleRad !== 0) ctx.rotate(angleRad);
    ctx.drawImage(stack.slices[i], -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }
}

export function createInvictusSpriteAtlas(): InvictusSpriteAtlas {
  const PAL: Record<string, string> = {
    K: "#090d16",
    D: "#2b3952",
    S: "#52688a",
    L: "#849ec2",
    W: "#e2e8f0",
    B: "#f5c451",
    O: "#f97316",
    C: "#38bdf8",
    E: "#e0f2fe",
    R: "#f43f5e",
    G: "#fde047",
    M: "#34d399",
    T: "#854d0e",
    P: "#2dd4bf",
    Q: "#0f766e",
  };

  // Explorer faces UP (-Y on slice grid = forward direction of travel, angle=0 -> North)
  const expBootNeutral = [
    "............",
    "............",
    "..SSS..SSS..",
    "..DDD..DDD..",
    "..SSS..SSS..",
    "............",
    "............",
    "............",
  ];
  const expBootStepL = [
    "..SSS.......",
    "..DDD.......",
    "..SSS..SSS..",
    ".......DDD..",
    ".......SSS..",
    "............",
    "............",
    "............",
  ];
  const expBootStepR = [
    ".......SSS..",
    ".......DDD..",
    "..SSS..SSS..",
    "..DDD.......",
    "..SSS.......",
    "............",
    "............",
    "............",
  ];
  const expLegNeutral = [
    "............",
    "............",
    "..DDD..DDD..",
    "..SBS..SBS..",
    "..DDD..DDD..",
    "...DDDDDD...",
    "............",
    "............",
  ];
  const expCoat = [
    "............",
    "..DDDDDDDD..",
    ".DSSSSSSSSB.",
    ".DSSSSSSSSB.",
    ".DDDDCCDDDD.",
    ".DD..DD..DD.",
    "............",
    "............",
  ];
  const expBelt = [
    "............",
    "..BBBBBBBB..",
    ".SSSSSSSSSS.",
    ".SDDDDDDDDS.",
    ".SSCCCCCCSS.",
    "..BBSSSSBB..",
    "............",
    "............",
  ];
  const expTorsoRig = [
    "............",
    ".BBSSSSSSBB.",
    "SSSSSSSSSSSS",
    "SDLLLLLLLLDS",
    "SSSSCEECSSSS",
    "..SSCEECSS..",
    "............",
    "............",
  ];
  const expTorsoStepL = [
    ".SS.........",
    ".BBSSSSSSBB.",
    "SSSSSSSSSSSS",
    "SDLLLLLLLLDS",
    "SSSSCEECSSSS",
    "..SSCEECSSBB",
    "............",
    "............",
  ];
  const expTorsoStepR = [
    ".........SS.",
    ".BBSSSSSSBB.",
    "SSSSSSSSSSSS",
    "SDLLLLLLLLDS",
    "SSSSCEECSSSS",
    "BBSSCEECSS..",
    "............",
    "............",
  ];
  const expShoulders = [
    "............",
    "BB.SSSSSS.BB",
    "LLSSSSSSSSLL",
    "SSDDDDDDDDSS",
    "SSSSCEECSSSS",
    "..SSSSSSSS..",
    "............",
    "............",
  ];
  const expHelmVisor = [
    "............",
    "...CEEEEC...",
    "..SSSSSSSS..",
    ".BLLLLLLLLB.",
    "..SSSSSSSS..",
    "...SSEESS...",
    "............",
    "............",
  ];
  const expHelmTop = [
    "............",
    "....SSSS....",
    "...SLLLLS...",
    "...SSBBSS...",
    "...SLLLLS...",
    "....SSSS....",
    "............",
    "............",
  ];

  const makeExp = (boot: string[], torso: string[]) =>
    bakeStack(
      [
        ...stackRepeat(boot, 2),
        ...stackRepeat(expLegNeutral, 2),
        ...stackRepeat(expCoat, 2),
        expBelt,
        ...stackRepeat(torso, 3),
        ...stackRepeat(expShoulders, 2),
        ...stackRepeat(expHelmVisor, 2),
        ...stackRepeat(expHelmTop, 2),
      ],
      PAL,
      1.15
    );

  // Sentinel Drone (Floats & sweeps red eye forward = UP on grid)
  const drBot = [
    "..SSSS..",
    ".SDDDDS.",
    ".SDDDDS.",
    "..SSSS..",
    "........",
  ];
  const drEye = [
    "..RRRR..",
    ".RLLLLR.",
    "BBBBBBBB",
    "SSSSSSSS",
    ".SSSSSS.",
  ];
  const drTop = [
    "..SSSS..",
    ".SLLLLS.",
    ".SB..BS.",
    "..SSSS..",
    "........",
  ];
  const drone = bakeStack(
    [drBot, drBot, ...stackRepeat(drEye, 2), drTop, drTop],
    PAL,
    1.1
  );

  // Seal Console + Holo Seal
  const consBase = stackRepeat(["SSSSSS", "SLLLLS", "SDDDDS", "SSSSSS"], 4);
  const consLocked = bakeStack([...consBase, ["BBBBBB", "BGGGGb".replace("b", "B"), "GGGGGG", "BBBBBB"]], PAL, 1.15);
  const consActive = bakeStack([...consBase, ["MMMMMM", "MEEEEM", "MMMMMM", "MMMMMM"]], PAL, 1.15);
  const sealHolo = bakeStack(
    [
      ["..GG..", ".G..G.", ".G..G.", "..GG.."],
      [".GGGG.", "G.EE.G", "G.EE.G", ".GGGG."],
      ["..GG..", ".G..G.", ".G..G.", "..GG.."],
    ],
    PAL,
    1.3
  );

  // Imperial Shuttle (Docked Foundation ship matching Dustline Rally's parked wing vehicles!)
  const shBase = [
    "......DDDD......",
    ".....DDDDDD.....",
    "....SSSSSSSS....",
    "..SSSSSSSSSSSS..",
    "BBBBSSSSSSSSBBBB",
    "SSSSSSSSSSSSSSSS",
    "LLDDDDDDDDDDDDLL",
    "..SSSSSSSSSSSS..",
    "....BB....BB....",
  ];
  const shBody = [
    ".......CC.......",
    "......CEEC......",
    ".....SLLLLS.....",
    "....SSSSSSSS....",
    "...SSBBBBBBSS...",
    "...SSSSSSSSSS...",
    "....DDDDDDDD....",
    ".....SSSSSS.....",
    "......RRRR......",
  ];
  const shFin = [
    "................",
    ".......SS.......",
    "......SLLS......",
    "......SLLS......",
    "......SBBS......",
    "......SSSS......",
    "......SSSS......",
    "................",
    "................",
  ];
  const shuttle = bakeStack(
    [...stackRepeat(shBase, 2), ...stackRepeat(shBody, 3), ...stackRepeat(shFin, 4)],
    PAL,
    1.15
  );

  // Parked Deck Utility Skiffs (Like Dustline Rally's spectator & service cars!)
  const makeSkiff = (bodyCh: string, stripeCh: string) =>
    bakeStack(
      [
        ["KKKKKK", "KDDDDK", "KDDDDK", "KDDDDK", "KKKKKK"],
        [bodyCh.repeat(6), bodyCh + "CC" + bodyCh.repeat(3), bodyCh + stripeCh.repeat(4) + bodyCh, bodyCh.repeat(6), bodyCh.repeat(6)],
        ["." + bodyCh.repeat(4) + ".", ".CCCC.", "." + bodyCh.repeat(4) + ".", "." + stripeCh.repeat(4) + ".", "......"],
      ],
      PAL,
      1.2
    );

  // Service Bays / Striped Tents (Matches Dustline Rally's red/white & blue/white rally tents!)
  const makeTent = (c1: string, c2: string) =>
    bakeStack(
      [
        ...stackRepeat([c1 + "...." + c2, "......", "......", c2 + "...." + c1], 3),
        [c1 + c2 + c1 + c2 + c1 + c2, c1 + c2 + c1 + c2 + c1 + c2, c1 + c2 + c1 + c2 + c1 + c2, c1 + c2 + c1 + c2 + c1 + c2],
        ["." + c1 + c2 + c1 + c2 + ".", "." + c1 + c2 + c1 + c2 + ".", "." + c1 + c2 + c1 + c2 + ".", "......"],
        [".." + c1 + c2 + "..", ".." + c1 + c2 + "..", "......", "......"],
      ],
      PAL,
      1.2
    );

  // Reactor Tower, Cryo Pod, Tech Spire (like Dustline Rally's stacked spruce/birch trees!), Crawler Bot (moose!), Cargo Crate
  const reactor = bakeStack(
    [
      ...stackRepeat(["..SSSS..", ".SLLLLS.", "SSSSSSSS", "SSSSSSSS", ".SSSSSS.", "..SSSS.."], 3),
      ...stackRepeat(["...OO...", "..OEEO..", "..OEEO..", "...OO...", "........", "........"], 5),
      ...stackRepeat(["..BBBB..", ".BSSSSB.", "BSSSSSSB", ".BSSSSB.", "..BBBB..", "........"], 2),
    ],
    PAL,
    1.15
  );

  const cryoPod = bakeStack(
    [
      ...stackRepeat([".SSSS.", "SLLLLS", "SLLLLS", ".SSSS."], 2),
      ...stackRepeat([".CCCC.", "CEEEEC", "CEEEEC", ".CCCC."], 6),
      ...stackRepeat([".BBBB.", "BSSSSB", "BSSSSB", ".BBBB."], 2),
    ],
    PAL,
    1.1
  );

  const techSpire = bakeStack(
    [
      ...stackRepeat(["..DDDD..", ".DDDDDD.", "DDDDDDDD", ".DDDDDD.", "..DDDD.."], 2),
      ...stackRepeat(["..QQQQ..", ".QPPPPQ.", "QPPCCPPQ", ".QPPPPQ.", "..QQQQ.."], 3),
      ...stackRepeat(["...QQ...", "..QPPQ..", "..PCEP..", "...QQ...", "........"], 3),
      ...stackRepeat(["........", "...PP...", "...EE...", "...PP...", "........"], 3),
    ],
    PAL,
    1.1
  );

  const crawlerBot = bakeStack(
    [
      ["T....T", ".SSSS.", ".STTS.", "T....T"],
      [".BBBB.", "BSSSSB", "BCCCCB", ".BBBB."],
      ["..CC..", "..SS..", "......", "......"],
    ],
    PAL,
    1.15
  );

  const crate = bakeStack(
    [
      ...stackRepeat(["SSSSSS", "SLLLLS", "SDDDDS", "SSSSSS"], 2),
      ["BBBBBB", "BSSSSB", "BSSSSB", "BBBBBB"],
      ["SSSSSS", "SLLLLS", "SLLLLS", "SSSSSS"],
    ],
    PAL,
    1.1
  );

  const chevronSign = bakeStack(
    [
      ["..TT..", "..TT.."],
      ["..TT..", "..TT.."],
      ["GBGBGB", "BGBGBG"],
      ["BGBGBG", "GBGBGB"],
    ],
    PAL,
    1.1
  );

  const lorePylon = bakeStack(
    [
      ...stackRepeat(["SSSS", "SLLS", "SLLS", "SSSS"], 3),
      ...stackRepeat([".CC.", "CEEC", "CEEC", ".CC."], 4),
    ],
    PAL,
    1.15
  );

  const shard = bakeStack(
    [[".C."], ["CEC"], [".E."], [".C."]],
    PAL,
    1.2
  );

  const primeAltar = bakeStack(
    [
      ...stackRepeat(["..SSSSSSSSSS..", ".SLLLLLLLLLLS.", "SBBBBBBBBBBBBS", "SBBGGGGGGGGBBS", "SBBGGGGGGGGBBS", "SBBBBBBBBBBBBS", ".SLLLLLLLLLLS.", "..SSSSSSSSSS.."], 3),
      ...stackRepeat(["....BBBBBB....", "...BSSSSSSB...", "...BSCCCCSB...", "...BSSSSSSB...", "....BBBBBB...."], 3),
    ],
    PAL,
    1.2
  );

  const primeCube = bakeStack(
    [
      ["..GG..", ".GEEG.", ".GEEG.", "..GG.."],
      [".GGGG.", "GEEEEG", "GEEEEG", ".GGGG."],
      [".BBBB.", "BEEEEB", "BEEEEB", ".BBBB."],
      ["..GG..", ".GEEG.", ".GEEG.", "..GG.."],
    ],
    PAL,
    1.25
  );

  // Checkered Airlock Start Gantry (matches Dustline Rally start gantry!)
  const startGantry = bakeStack(
    [
      ...stackRepeat(["SS....................SS", "SS....................SS"], 7),
      ["BBBBBBBBBBBBBBBBBBBBBBBB", "GGGGGGGGGGGGGGGGGGGGGGGG"],
      ["KWKWKWKWKWKWKWKWKWKWKWKW", "WKWKWKWKWKWKWKWKWKWKWKWK"],
      ["CCCCCCCCCCCCCCCCCCCCCCCC", "SSSSSSSSSSSSSSSSSSSSSSSS"],
    ],
    PAL,
    1.15
  );

  const marshalBot = bakeStack(
    [["DD", "DD"], ["OO", "SS"], ["EE", "DD"]],
    PAL,
    1.15
  );

  return {
    explorerIdle: makeExp(expBootNeutral, expTorsoRig),
    explorerStepL: makeExp(expBootStepL, expTorsoStepL),
    explorerStepR: makeExp(expBootStepR, expTorsoStepR),
    drone,
    terminalLocked: consLocked,
    terminalActive: consActive,
    sealHolo,
    shuttle,
    skiffRed: makeSkiff("R", "W"),
    skiffWhite: makeSkiff("W", "O"),
    tentAmber: makeTent("B", "D"),
    tentCyan: makeTent("C", "W"),
    reactor,
    cryoPod,
    techSpire,
    crawlerBot,
    crate,
    chevronSign,
    lorePylon,
    shard,
    primeAltar,
    primeCube,
    startGantry,
    marshalBot,
  };
}

// ==================== PRE-BAKED OBLIQUE 2D INVICTUS TERRAIN MAP ====================
export const MAP_PX_PER_X = 10;
export const MAP_PX_PER_Z = 8; // Oblique 3/4 compression (~0.80) matches Dustline Rally angle!
export const MAP_ORIGIN_X = 900; // world x=0 -> pixel 900
export const MAP_ORIGIN_Z = 720; // world z=0 -> pixel 720 (covers [-90..90] x [-90..120])
export const MAP_W = 1800;
export const MAP_H = 1690;

export function worldToMapPx(wx: number, wz: number): [number, number] {
  return [MAP_ORIGIN_X + wx * MAP_PX_PER_X, MAP_ORIGIN_Z + wz * MAP_PX_PER_Z];
}

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/**
 * Generates the entire 1000m 3-Ring Invictus warship diorama floor/void map
 * with Bayer-dithered gunmetal clearings, cobalt reactor/coolant lakes with
 * glowing cyan shorelines, speckled armored corridor decks, tire-track guide rails,
 * and bridge planking — matching Dustline Rally's pixel-art craft inside Foundation's world!
 */
export function buildInvictusTerrainCanvas(): HTMLCanvasElement {
  const [c, ctx] = makeOffscreen(MAP_W, MAP_H);
  const img = ctx.createImageData(MAP_W, MAP_H);
  const data = img.data;

  const openAll = new Set<number>([1, 2, 3]);
  const { OUTER_R, OUTER_HALF_W, MID_R, MID_HALF_W, INNER_R, INNER_HALF_W, SANCTUM_R } = SHIP_GEOM;

  const hash2 = (x: number, y: number) => {
    const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };

  for (let py = 0; py < MAP_H; py++) {
    const wz = (py - MAP_ORIGIN_Z) / MAP_PX_PER_Z;
    for (let px = 0; px < MAP_W; px++) {
      const wx = (px - MAP_ORIGIN_X) / MAP_PX_PER_X;
      const idx = (py * MAP_W + px) * 4;
      const bayer = BAYER4[py & 3][px & 3] / 16;
      const r = Math.hypot(wx, wz);

      // Determine Surface Zone:
      // 1) Outer open space void beyond ship hull radius (> 86) or far corners
      // 2) Walkable Corridor Path (0 margin, slight rim border at 0..0.4m)
      // 3) Glowing Cobalt Coolant / Reactor Lakes nested neatly inside hull gaps between rings
      // 4) Textured Armored Hull Clearings surrounding paths
      const walkable = isWalkableWorld(wx, wz, openAll, 0.05);
      const walkableRim = !walkable && isWalkableWorld(wx, wz, openAll, -0.45);
      const walkableEdgeInk = !walkable && !walkableRim && isWalkableWorld(wx, wz, openAll, -0.68);

      let rr = 10;
      let gg = 15;
      let bb = 28;

      if (walkable) {
        // Speckled Titanium Corridor Track (analogous to Dustline Rally's gritty gravel road!)
        const noise = hash2(px >> 1, py >> 1);
        const plateSeam = (Math.floor(wx * 2) % 4 === 0 && Math.floor(wz * 2) % 4 === 0) || (px % 24 === 0 && bayer > 0.4);
        // Check twin inner track ruts along rings / tunnel / bridges
        const nearTrack =
          Math.abs(r - OUTER_R) < 1.9 && Math.abs(Math.abs(r - OUTER_R) - 1.1) < 0.28 ||
          Math.abs(r - MID_R) < 1.8 && Math.abs(Math.abs(r - MID_R) - 1.0) < 0.26 ||
          Math.abs(r - INNER_R) < 1.6 && Math.abs(Math.abs(r - INNER_R) - 0.9) < 0.24 ||
          (wz > 74 && Math.abs(Math.abs(wx) - 1.1) < 0.25) ||
          (Math.abs(wz) < 2.2 && Math.abs(Math.abs(wz) - 0.9) < 0.24 && r > SANCTUM_R);

        // Skybridge transverse metal plank striations
        const onBridge =
          (Math.abs(wz) < 2.8 && ((wx > 49 && wx < 72) || (wx < -27 && wx > -42))) ||
          (Math.abs(wx) < 2.8 && wz < -13 && wz > -21);

        if (nearTrack) {
          rr = 54;
          gg = 68;
          bb = 92;
        } else if (onBridge && Math.floor(wx * 4 + wz * 4) % 2 === 0) {
          rr = 92;
          gg = 104;
          bb = 126;
        } else if (plateSeam) {
          rr = 46;
          gg = 58;
          bb = 78;
        } else {
          const speck = noise > 0.65 ? 12 : noise < 0.25 ? -8 : 0;
          rr = 72 + speck;
          gg = 88 + speck;
          bb = 112 + speck;
        }

        // Sanctum Mandala Floor Highlights inside Core (0, 0)
        if (r < SANCTUM_R) {
          if (Math.abs(r - 9.5) < 0.35 || Math.abs(r - 5.5) < 0.25) {
            rr = 226;
            gg = 168;
            bb = 59;
          }
        }
      } else if (walkableRim) {
        // Warm Bronze / Slate Curb Shoulder along corridor edges
        const isLit = Math.floor(wx * 1.5 + wz * 1.5) % 5 === 0;
        rr = isLit ? 210 : 48;
        gg = isLit ? 156 : 62;
        bb = isLit ? 56 : 84;
      } else if (walkableEdgeInk) {
        rr = 9;
        gg = 13;
        bb = 22;
      } else {
        // Off-corridor zones: Deep Space outside r > 86, Organic Quantum Coolant Lagoons, Hull Clearings!
        const angle = Math.atan2(wz, wx);
        const outerVoid =
          r > OUTER_R + OUTER_HALF_W + 7.5 + Math.sin(angle * 7) * 2.5 &&
          !(Math.abs(wx) < 11 && wz >= 74 && wz <= 116);

        // Organic curved Quantum Coolant Lagoons tucked neatly into hull quadrants (zero boxy sharp corners!)
        const lakeDist = (lx: number, lz: number, rx: number, rz: number) => {
          const dx = (wx - lx) / rx;
          const dz = (wz - lz) / rz;
          return Math.hypot(dx, dz) + Math.sin(wx * 0.25 + wz * 0.19) * 0.08;
        };
        const minLakeD = Math.min(
          lakeDist(43, 43, 12.5, 11.5),
          lakeDist(-43, 43, 13.0, 12.0),
          lakeDist(43, -43, 12.5, 11.5),
          lakeDist(-43, -43, 12.5, 11.5),
          lakeDist(0, 59, 9.0, 6.2),
          lakeDist(25, 25, 6.5, 6.0),
          lakeDist(-25, -25, 6.5, 6.0),
          lakeDist(25, -25, 6.2, 5.8),
          lakeDist(-25, 25, 6.2, 5.8)
        );
        const inCoolantLake = minLakeD < 0.92;
        const coolantShore = !inCoolantLake && minLakeD < 0.985;
        const coolantShoreRim = !inCoolantLake && !coolantShore && minLakeD < 1.02;

        if (outerVoid) {
          // Deep Cosmic Void with twinkling pixel stars!
          const starRoll = hash2(px, py);
          if (starRoll > 0.9965) {
            rr = 224;
            gg = 242;
            bb = 254;
          } else if (starRoll > 0.993) {
            rr = 148;
            gg = 163;
            bb = 184;
          } else {
            const neb = Math.sin(wx * 0.06) * Math.cos(wz * 0.06);
            rr = 9 + (neb > bayer - 0.3 ? 5 : 0);
            gg = 14 + (neb > bayer - 0.3 ? 8 : 0);
            bb = 28 + (neb > bayer - 0.3 ? 14 : 0);
          }
        } else if (inCoolantLake) {
          // Rich Cobalt Quantum Lagoon (mirrors Dustline Rally's vibrant cobalt lakes!)
          const dither = Math.sin(wx * 0.18 + wz * 0.12) * 0.5 + 0.5 > bayer;
          rr = dither ? 38 : 28;
          gg = dither ? 104 : 82;
          bb = dither ? 208 : 172;
        } else if (coolantShore) {
          // Crisp delicate 2px pale-cyan shoreline foam border
          rr = 148;
          gg = 224;
          bb = 255;
        } else if (coolantShoreRim) {
          rr = 14;
          gg = 22;
          bb = 36;
        } else {
          // Textured Steel-Teal Structural Deck Clearings w/ Bayer Dithered Plating
          const wave = Math.sin(wx * 0.14) * Math.cos(wz * 0.14) * 0.5 + 0.5;
          const panelLine = px % 32 === 0 || py % 26 === 0;
          if (panelLine) {
            rr = 26;
            gg = 38;
            bb = 54;
          } else {
            const hi = wave > bayer ? 11 : 0;
            rr = 38 + hi;
            gg = 56 + hi;
            bb = 76 + hi;
          }
        }
      }

      data[idx] = rr;
      data[idx + 1] = gg;
      data[idx + 2] = bb;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  // Crisp Split-Gate / Checkpoint Hazard Yellow Lines on Floor (matching Dustline Rally!)
  ctx.fillStyle = "#eab308";
  // Start Gate Checkered Strip at (0, 106)
  const [sx0, sy0] = worldToMapPx(-3.4, 106);
  for (let gx = 0; gx < 68; gx += 4) {
    ctx.fillStyle = (gx / 4) % 2 === 0 ? "#f8fafc" : "#0f172a";
    ctx.fillRect(sx0 + gx, sy0, 4, 4);
    ctx.fillStyle = (gx / 4) % 2 === 1 ? "#f8fafc" : "#0f172a";
    ctx.fillRect(sx0 + gx, sy0 + 4, 4, 4);
  }
  // Seal Gate Yellow Split Lines
  ctx.fillStyle = "#facc15";
  const [g1x, g1y] = worldToMapPx(59, -2.8);
  ctx.fillRect(g1x - 1, g1y, 3, 44);
  const [g2x, g2y] = worldToMapPx(-35, -2.8);
  ctx.fillRect(g2x - 1, g2y, 3, 44);
  const [g3x, g3y] = worldToMapPx(-2.8, -17.5);
  ctx.fillRect(g3x, g3y - 1, 56, 3);

  return c;
}
