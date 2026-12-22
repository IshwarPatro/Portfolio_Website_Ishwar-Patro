import * as THREE from "three";
import { ShipPropDef } from "./invictusShipMap";

export interface ShipTexturePack {
  toonGradient: THREE.DataTexture;
  wallPanelMap: THREE.CanvasTexture;
  deckFloorMap: THREE.CanvasTexture;
  ceilingPanelMap: THREE.CanvasTexture;
  godRayMap: THREE.CanvasTexture;
  suitArmorMap: THREE.CanvasTexture;
  suitBackMap: THREE.CanvasTexture;
  hexSealHoloMap: THREE.CanvasTexture;
  runeFloorMap: THREE.CanvasTexture;
  gateLaserMap: THREE.CanvasTexture;
  loadSprite: (url: string) => THREE.Texture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function makePixelTex(c: HTMLCanvasElement, repeat = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Optional crisp structural edge outline for key exterior hull accents. */
export function addInkOutline(mesh: THREE.Mesh, thresholdAngle = 28, opacity = 0.7): THREE.LineSegments {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: 0x05080f, transparent: true, opacity })
  );
  mesh.add(line);
  return line;
}

// ==================== SPRITE-STACKED VOXEL SLICE ENGINE ====================
type VoxelPalette = Record<string, number>;

interface StackBuildOptions {
  px: number;
  origin?: [number, number, number];
  emissiveKeys?: Set<string>;
  autoDarkRim?: boolean;
}

const FACE_DEFS: {
  dir: [number, number, number];
  shade: number;
  corners: [[number, number, number], [number, number, number], [number, number, number], [number, number, number]];
}[] = [
  {
    dir: [1, 0, 0],
    shade: 0.92,
    corners: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
  },
  {
    dir: [-1, 0, 0],
    shade: 0.88,
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
  },
  {
    dir: [0, 1, 0],
    shade: 1.12,
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
  },
  {
    dir: [0, -1, 0],
    shade: 0.68,
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
  },
  {
    dir: [0, 0, 1],
    shade: 1.04,
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
  },
  {
    dir: [0, 0, -1],
    shade: 1.0,
    corners: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
  },
];

/**
 * Compiles 2D horizontal pixel-art slice layers (`string[][]`, y bottom-to-top,
 * z top-to-bottom within each slice, x left-to-right) into crisp sprite-stacked
 * 3D geometry with neighbor-culled faces and baked per-slice ambient shading.
 */
function buildSpriteStackMesh(
  layers: string[][],
  palette: VoxelPalette,
  opts: StackBuildOptions
): THREE.Group {
  const { px, origin = [0, 0, 0], emissiveKeys = new Set<string>() } = opts;
  const h = layers.length;
  const d = layers[0]?.length ?? 0;
  const w = layers[0]?.[0]?.length ?? 0;

  const getChar = (x: number, y: number, z: number): string => {
    if (y < 0 || y >= h || z < 0 || z >= d || x < 0 || x >= w) return ".";
    return layers[y]?.[z]?.[x] ?? ".";
  };

  const cxOff = w * 0.5;
  const czOff = d * 0.5;

  const solidPos: number[] = [];
  const solidNorm: number[] = [];
  const solidCol: number[] = [];
  const solidIdx: number[] = [];

  const glowPos: number[] = [];
  const glowNorm: number[] = [];
  const glowCol: number[] = [];
  const glowIdx: number[] = [];

  const colorTmp = new THREE.Color();

  for (let y = 0; y < h; y++) {
    const layerRatio = h > 1 ? 0.88 + 0.14 * (y / (h - 1)) : 1.0;
    for (let z = 0; z < d; z++) {
      for (let x = 0; x < w; x++) {
        const ch = getChar(x, y, z);
        if (ch === "." || ch === " " || !(ch in palette)) continue;

        const isGlow = emissiveKeys.has(ch);
        const posArr = isGlow ? glowPos : solidPos;
        const normArr = isGlow ? glowNorm : solidNorm;
        const colArr = isGlow ? glowCol : solidCol;
        const idxArr = isGlow ? glowIdx : solidIdx;

        for (const f of FACE_DEFS) {
          const nCh = getChar(x + f.dir[0], y + f.dir[1], z + f.dir[2]);
          if (nCh !== "." && nCh !== " ") continue;

          colorTmp.setHex(palette[ch]);
          if (!isGlow) {
            colorTmp.multiplyScalar(f.shade * layerRatio);
          }

          const baseVert = posArr.length / 3;
          for (const c of f.corners) {
            posArr.push(
              (x + c[0] - cxOff) * px - origin[0],
              (y + c[1]) * px - origin[1],
              (z + c[2] - czOff) * px - origin[2]
            );
            normArr.push(f.dir[0], f.dir[1], f.dir[2]);
            colArr.push(colorTmp.r, colorTmp.g, colorTmp.b);
          }
          idxArr.push(baseVert, baseVert + 1, baseVert + 2, baseVert, baseVert + 2, baseVert + 3);
        }
      }
    }
  }

  const group = new THREE.Group();

  if (solidIdx.length > 0) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(solidPos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(solidNorm, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(solidCol, 3));
    geo.setIndex(solidIdx);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  if (glowIdx.length > 0) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(glowPos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(glowNorm, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(glowCol, 3));
    geo.setIndex(glowIdx);
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
  }

  return group;
}

/** Expands repeated slice strings cleanly so layered pixel sculptures stay readable. */
function stackRepeat(slice: string[], count: number): string[][] {
  const out: string[][] = [];
  for (let i = 0; i < count; i++) out.push(slice);
  return out;
}

// ==================== PIXEL-ART SHIP TEXTURES (64x64 NEAREST) ====================
export function createShipTexturePack(): ShipTexturePack {
  const loadedSprites: THREE.Texture[] = [];
  const loader = new THREE.TextureLoader();

  const loadSprite = (url: string) => {
    const t = loader.load(url);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace;
    loadedSprites.push(t);
    return t;
  };

  const ramp = new Uint8Array([92, 108, 132, 255, 138, 158, 186, 255, 198, 214, 232, 255, 250, 252, 255, 255]);
  const toonGradient = new THREE.DataTexture(ramp, 4, 1, THREE.RGBAFormat);
  toonGradient.minFilter = THREE.NearestFilter;
  toonGradient.magFilter = THREE.NearestFilter;
  toonGradient.needsUpdate = true;

  // 1. 64x64 Crisp Pixel-Art Steel-Gunmetal Wall Panels (Clean Mockup Palette!)
  const [wC, wCtx] = makeCanvas(64, 64);
  wCtx.fillStyle = "#263143";
  wCtx.fillRect(0, 0, 64, 64);

  const pxPanel = (x: number, y: number, w: number, h: number, base: string, hi: string) => {
    wCtx.fillStyle = base;
    wCtx.fillRect(x, y, w, h);
    wCtx.fillStyle = "#101621";
    wCtx.fillRect(x, y, w, 1);
    wCtx.fillRect(x, y + h - 1, w, 1);
    wCtx.fillRect(x, y, 1, h);
    wCtx.fillRect(x + w - 1, y, 1, h);
    wCtx.fillStyle = hi;
    wCtx.fillRect(x + 1, y + 1, w - 2, 1);
    wCtx.fillRect(x + 1, y + 1, 1, h - 2);
    // Corner pixel bolts
    wCtx.fillStyle = "#0b0f17";
    wCtx.fillRect(x + 2, y + 2, 1, 1);
    wCtx.fillRect(x + w - 3, y + 2, 1, 1);
    wCtx.fillRect(x + 2, y + h - 3, 1, 1);
    wCtx.fillRect(x + w - 3, y + h - 3, 1, 1);
  };

  pxPanel(1, 1, 30, 22, "#2f3d52", "#475973");
  pxPanel(33, 1, 30, 22, "#2a374a", "#3f5069");
  pxPanel(1, 25, 22, 26, "#273345", "#3b4c63");
  pxPanel(25, 25, 38, 26, "#324157", "#4b5d78");
  pxPanel(1, 53, 62, 10, "#1c2534", "#2e3c52");

  // Pixel louver vents
  wCtx.fillStyle = "#0e131d";
  for (let vx = 4; vx < 26; vx += 3) wCtx.fillRect(vx, 6, 2, 10);
  for (let vx = 30; vx < 58; vx += 3) wCtx.fillRect(vx, 32, 2, 12);
  // Subtle bronze conduit & diagnostic pixel LEDs
  wCtx.fillStyle = "#b58432";
  wCtx.fillRect(2, 51, 60, 1);
  wCtx.fillStyle = "#38bdf8";
  wCtx.fillRect(6, 30, 4, 1);
  wCtx.fillStyle = "#f5b841";
  wCtx.fillRect(12, 30, 3, 1);
  const wallPanelMap = makePixelTex(wC);

  // 2. 64x64 Crisp Pixel-Art Brushed Metallic Deck Floor w/ Grating & Recessed Trim Slots
  const [dC, dCtx] = makeCanvas(64, 64);
  dCtx.fillStyle = "#1d2635";
  dCtx.fillRect(0, 0, 64, 64);
  // Subtle center deck sheen band (like brushed steel floor in mockup)
  dCtx.fillStyle = "#253144";
  dCtx.fillRect(16, 0, 32, 64);
  dCtx.fillStyle = "#2e3c52";
  dCtx.fillRect(24, 0, 16, 64);
  // Slatted dark steel floor grate slots in center
  dCtx.fillStyle = "#131924";
  for (let gy = 4; gy < 60; gy += 4) {
    dCtx.fillRect(26, gy, 12, 2);
  }
  // Crisp pixel deck plate seams
  dCtx.fillStyle = "#0c111b";
  for (let y = 0; y < 64; y += 16) {
    dCtx.fillRect(0, y, 64, 1);
    dCtx.fillStyle = "#394963";
    dCtx.fillRect(0, y + 1, 64, 1);
    dCtx.fillStyle = "#0c111b";
  }
  // Intermittent subtle amber & cyan recessed floor trim slots (matching mockup!)
  dCtx.fillStyle = "#e2a83b";
  dCtx.fillRect(8, 3, 2, 7);
  dCtx.fillRect(8, 35, 2, 7);
  dCtx.fillStyle = "#38bdf8";
  dCtx.fillRect(54, 19, 2, 7);
  dCtx.fillRect(54, 51, 2, 7);
  const deckFloorMap = makePixelTex(dC);

  // 3. 64x64 Vaulted Dark Ribbed Ceiling Panels with Vent Grilles
  const [cC, cCtx] = makeCanvas(64, 64);
  cCtx.fillStyle = "#18202e";
  cCtx.fillRect(0, 0, 64, 64);
  cCtx.fillStyle = "#0b0f18";
  cCtx.fillRect(0, 0, 64, 1);
  cCtx.fillRect(0, 0, 1, 64);
  cCtx.fillStyle = "#232e42";
  cCtx.fillRect(6, 6, 52, 52);
  cCtx.fillStyle = "#0f141e";
  for (let gx = 10; gx < 54; gx += 4) cCtx.fillRect(gx, 12, 2, 40);
  const ceilingPanelMap = makePixelTex(cC);

  // 4. Soft Feathered Volumetric Pixel Window Ray
  const [gC, gCtx] = makeCanvas(64, 64);
  gCtx.imageSmoothingEnabled = true;
  const gxGrad = gCtx.createLinearGradient(0, 0, 64, 0);
  gxGrad.addColorStop(0.0, "rgba(186, 230, 253, 0)");
  gxGrad.addColorStop(0.5, "rgba(186, 230, 253, 0.14)");
  gxGrad.addColorStop(1.0, "rgba(186, 230, 253, 0)");
  gCtx.fillStyle = gxGrad;
  gCtx.fillRect(0, 0, 64, 64);
  const gyGrad = gCtx.createLinearGradient(0, 0, 0, 64);
  gyGrad.addColorStop(0.0, "rgba(255,255,255,0.95)");
  gyGrad.addColorStop(0.6, "rgba(255,255,255,0.35)");
  gyGrad.addColorStop(1.0, "rgba(255,255,255,0)");
  gCtx.globalCompositeOperation = "destination-in";
  gCtx.fillStyle = gyGrad;
  gCtx.fillRect(0, 0, 64, 64);
  const godRayMap = makePixelTex(gC, false);

  // 5. Fallback suit maps for exterior/compatibility
  const [saC, saCtx] = makeCanvas(32, 32);
  saCtx.fillStyle = "#2b374b";
  saCtx.fillRect(0, 0, 32, 32);
  const suitArmorMap = makePixelTex(saC, false);

  const [sbC, sbCtx] = makeCanvas(32, 32);
  sbCtx.fillStyle = "#222c3c";
  sbCtx.fillRect(0, 0, 32, 32);
  const suitBackMap = makePixelTex(sbC, false);

  // 6. Crisp Pixel-Art Golden Hexagonal Imperial Seal Hologram (64x64)
  const [hxC, hxCtx] = makeCanvas(64, 64);
  hxCtx.clearRect(0, 0, 64, 64);
  const plotPixelHex = (rad: number, col: string) => {
    hxCtx.fillStyle = col;
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / 6) * Math.PI * 2 - Math.PI / 2;
      const x0 = 32 + Math.cos(a0) * rad;
      const y0 = 32 + Math.sin(a0) * rad;
      const x1 = 32 + Math.cos(a1) * rad;
      const y1 = 32 + Math.sin(a1) * rad;
      const steps = Math.ceil(rad * 1.4);
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        hxCtx.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), 2, 2);
      }
    }
  };
  plotPixelHex(26, "#f5c451");
  plotPixelHex(19, "#fde68a");
  plotPixelHex(11, "#f5c451");
  hxCtx.fillStyle = "#fef08a";
  hxCtx.fillRect(29, 29, 6, 6);
  const hexSealHoloMap = makePixelTex(hxC, false);

  // 7. Vault Sanctum Floor Mandala (64x64 pixel ring)
  const [rfC, rfCtx] = makeCanvas(64, 64);
  rfCtx.clearRect(0, 0, 64, 64);
  rfCtx.fillStyle = "#e2a83b";
  for (let a = 0; a < 96; a++) {
    const th = (a / 96) * Math.PI * 2;
    rfCtx.fillRect(Math.round(32 + Math.cos(th) * 28), Math.round(32 + Math.sin(th) * 28), 2, 2);
    rfCtx.fillRect(Math.round(32 + Math.cos(th) * 19), Math.round(32 + Math.sin(th) * 19), 1, 1);
  }
  const runeFloorMap = makePixelTex(rfC, false);

  // 8. Crimson Pixel Laser Forcefield Grid (64x64)
  const [glC, glCtx] = makeCanvas(64, 64);
  glCtx.fillStyle = "rgba(127, 29, 29, 0.35)";
  glCtx.fillRect(0, 0, 64, 64);
  glCtx.fillStyle = "#f43f5e";
  for (let y = 4; y < 64; y += 8) glCtx.fillRect(0, y, 64, 2);
  glCtx.fillStyle = "#fde68a";
  glCtx.fillRect(26, 26, 12, 12);
  glCtx.fillStyle = "#090d16";
  glCtx.fillRect(29, 29, 6, 6);
  const gateLaserMap = makePixelTex(glC);

  return {
    toonGradient,
    wallPanelMap,
    deckFloorMap,
    ceilingPanelMap,
    godRayMap,
    suitArmorMap,
    suitBackMap,
    hexSealHoloMap,
    runeFloorMap,
    gateLaserMap,
    loadSprite,
    dispose: () => {
      toonGradient.dispose();
      wallPanelMap.dispose();
      deckFloorMap.dispose();
      ceilingPanelMap.dispose();
      godRayMap.dispose();
      suitArmorMap.dispose();
      suitBackMap.dispose();
      hexSealHoloMap.dispose();
      runeFloorMap.dispose();
      gateLaserMap.dispose();
      loadedSprites.forEach((s) => s.dispose());
    },
  };
}

/** Creates a thick heavy Chamfered Octagonal Corridor Arch Rib matching the Environment Mockup. */
export function buildChamferedArchGeometry(halfW: number, height: number, depth = 0.72): THREE.ExtrudeGeometry {
  const outerW = halfW + 0.65;
  const outerH = height + 0.55;
  const innerW = halfW - 0.1;
  const lowChamfer = 0.72;
  const topChamfer = 1.15;

  const shape = new THREE.Shape();
  shape.moveTo(-outerW, 0);
  shape.lineTo(outerW, 0);
  shape.lineTo(outerW, outerH - topChamfer * 0.7);
  shape.lineTo(outerW - topChamfer * 0.7, outerH);
  shape.lineTo(-(outerW - topChamfer * 0.7), outerH);
  shape.lineTo(-outerW, outerH - topChamfer * 0.7);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-(innerW - lowChamfer), 0);
  hole.lineTo(innerW - lowChamfer, 0);
  hole.lineTo(innerW, lowChamfer);
  hole.lineTo(innerW, height - topChamfer);
  hole.lineTo(innerW - topChamfer, height);
  hole.lineTo(-(innerW - topChamfer), height);
  hole.lineTo(-innerW, height - topChamfer);
  hole.lineTo(-innerW, lowChamfer);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

// ==================== EXTERIOR 3-RING INVICTUS APPROACH SHIP ====================
export interface InvictusExteriorHandles {
  root: THREE.Group;
  outerRing: THREE.Group;
  midRing: THREE.Group;
  innerRing: THREE.Group;
  coreMesh: THREE.Mesh;
  coreHalo: THREE.Mesh;
  irisLeft: THREE.Mesh;
  irisRight: THREE.Mesh;
}

export function buildInvictusExteriorGroup(tex: ShipTexturePack): InvictusExteriorHandles {
  const root = new THREE.Group();

  const armorMat = new THREE.MeshLambertMaterial({ map: tex.wallPanelMap, color: 0xc2d2e8 });
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xd99e36 });

  const buildRing = (radius: number, tube: number, segments: number, spriteUrl: string, spriteSpan: number) => {
    const g = new THREE.Group();
    const torus = new THREE.Mesh(new THREE.TorusGeometry(radius, tube * 0.68, 8, segments), armorMat);
    g.add(torus);

    const spriteTex = tex.loadSprite(spriteUrl);
    const spriteMat = new THREE.MeshBasicMaterial({
      map: spriteTex,
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
    });
    const spFront = new THREE.Mesh(new THREE.PlaneGeometry(spriteSpan, spriteSpan), spriteMat);
    spFront.position.z = 0.08;
    const spBack = spFront.clone();
    spBack.position.z = -0.08;
    g.add(spFront, spBack);

    const modGeo = new THREE.BoxGeometry(tube * 1.85, tube * 1.75, tube * 1.5);
    for (let i = 0; i < segments; i += 2) {
      const a = (i / segments) * Math.PI * 2;
      const b = new THREE.Mesh(modGeo, i % 4 === 0 ? brassMat : armorMat);
      b.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      b.rotation.z = a;
      g.add(b);
    }
    return g;
  };

  const outerRing = buildRing(11.4, 0.64, 40, "/sprites/foundation-invictus-outer.png", 25.4);
  outerRing.rotation.set(0.2, -0.16, 0);
  root.add(outerRing);

  const midRing = buildRing(7.9, 0.5, 32, "/sprites/foundation-invictus-mid.png", 17.6);
  midRing.rotation.set(-0.32, 0.26, 0.3);
  root.add(midRing);

  const innerRing = buildRing(4.9, 0.4, 24, "/sprites/foundation-invictus-inner.png", 11.4);
  innerRing.rotation.set(0.1, -0.08, 0);
  root.add(innerRing);

  const airlockBay = new THREE.Group();
  airlockBay.position.set(0, -4.45, 0);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.75, 2.6), armorMat);
  addInkOutline(frame);
  airlockBay.add(frame);

  const portalGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 1.25),
    new THREE.MeshBasicMaterial({ color: 0xbae6fd, side: THREE.DoubleSide })
  );
  portalGlow.position.set(0, 0, 1.32);
  airlockBay.add(portalGlow);

  const irisLeft = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.28, 0.22), brassMat);
  irisLeft.position.set(-0.6, 0, 1.42);
  const irisRight = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.28, 0.22), brassMat);
  irisRight.position.set(0.6, 0, 1.42);
  airlockBay.add(irisLeft, irisRight);
  innerRing.add(airlockBay);

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
  root.add(coreMesh);
  const coreHalo = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.1, 0),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.45 })
  );
  root.add(coreHalo);

  return { root, outerRing, midRing, innerRing, coreMesh, coreHalo, irisLeft, irisRight };
}

// ==================== SPRITE-STACKED VOID-SCOUT EXPLORER ====================
export interface Explorer3DHandles {
  root: THREE.Group;
  body: THREE.Group;
  torsoGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftForearm: THREE.Group;
  rightShoulder: THREE.Group;
  rightForearm: THREE.Group;
  leftHip: THREE.Group;
  leftShin: THREE.Group;
  rightHip: THREE.Group;
  rightShin: THREE.Group;
  tassetLeft: THREE.Mesh;
  tassetRight: THREE.Mesh;
  thrusterLeft: THREE.Mesh;
  thrusterRight: THREE.Mesh;
  gauntletHolo: THREE.Mesh;
  flashlight: THREE.SpotLight;
  flashTarget: THREE.Object3D;
}

const EXPLORER_PALETTE: VoxelPalette = {
  K: 0x0e1420, // crisp pixel ink outline / dark seam
  D: 0x243042, // dark slate cloth / undersuit
  G: 0x4b5d7a, // brushed gunmetal steel plate
  L: 0x7389ab, // highlight steel bevel
  B: 0xe2a83b, // warm bronze-gold armor trim
  C: 0x38bdf8, // cyan energy glow
  E: 0xe0f2fe, // bright cyan core
};
const EXPLORER_EMISSIVE = new Set(["C", "E"]);

/**
 * Builds the Articulated Sprite-Stacked Pixel-Art Void-Scout Explorer matching both
 * `invictus_character_mockup` and the pixel-art explorer in `invictus_environment_mockup`:
 * crisp pixel-layered armor, glowing 5-cell cyan spinal RIG, bronze shoulder piping,
 * split trench coat tails, articulated limbs, and kinetic dash thrusters.
 */
export function buildExplorerMesh(_tex: ShipTexturePack): Explorer3DHandles {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const px = 0.05; // 1 pixel voxel = 5cm -> crisp 1.80m sprite stack

  // 1. Articulated Leg Stacks (Thigh 6x6x8 -> Shin + Knee + Boot 6x7x9)
  const thighSlice = [
    ".KDDK.",
    "KDGGDK",
    "DGGGGD",
    "KGGGGK",
    "KDDDDK",
    ".KKKK.",
  ];
  const shinBootSole = [
    ".KKKK.",
    "KDDDDK",
    "KDDDDK",
    "KGGGGK",
    "KGGGGK",
    "KDDDDK",
    ".KKKK.",
  ];
  const shinGreave = [
    "..KK..",
    ".KGGK.",
    "KGLLGK",
    "KGGGGK",
    "KGGCGK",
    ".KDDK.",
    "..KK..",
  ];
  const shinKnee = [
    ".KKKK.",
    "KBBBBK",
    "KGGGGK",
    "KGGGGK",
    ".KDDK.",
    "..KK..",
    "......",
  ];

  const thighLayers = stackRepeat(thighSlice, 8);
  const shinLayers = [
    ...stackRepeat(shinBootSole, 3),
    ...stackRepeat(shinGreave, 4),
    ...stackRepeat(shinKnee, 2),
  ];

  const buildLeg = (xOff: number) => {
    const hip = new THREE.Group();
    hip.position.set(xOff, 0.86, 0);
    const thighStack = buildSpriteStackMesh(thighLayers, EXPLORER_PALETTE, {
      px,
      origin: [0, 8 * px, 0],
      emissiveKeys: EXPLORER_EMISSIVE,
    });
    hip.add(thighStack);

    const shinGroup = new THREE.Group();
    shinGroup.position.y = -0.4;
    const shinStack = buildSpriteStackMesh(shinLayers, EXPLORER_PALETTE, {
      px,
      origin: [0, 9 * px, 0.02],
      emissiveKeys: EXPLORER_EMISSIVE,
    });
    shinGroup.add(shinStack);
    hip.add(shinGroup);
    return { hip, shinGroup };
  };

  const legL = buildLeg(-0.145);
  const legR = buildLeg(0.145);
  body.add(legL.hip, legR.hip);

  // 2. Torso + Contoured Vertebral RIG Pack Stack (12w x 9d x 13h, facing -Z)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.85;
  body.add(torsoGroup);

  const beltSlice = [
    "..KKKKKKKK..",
    ".KBBBBBBBBK.",
    "KGGGGGGGGGGK",
    "KGGDDDDDDGGK",
    "KGGDDDDDDGGK",
    "KGGGGGGGGGGK",
    "KBGGGGGGGGBK",
    ".KGBBBBBBGGK",
    "..KGGGGGGK..",
  ];
  const chestLower = [
    "..KKKKKKKK..",
    ".KGLLLLLLGK.",
    "KDGGGGGGGGDK",
    "KDDDDDDDDDDK",
    "KDDDDDDDDDDK",
    "KGGDDDDDDGGK",
    "KGGGGGGGGGGK",
    ".KGBGGGGGBGK",
    "..KGGCCGGK..",
  ];
  const chestRigCell = [
    ".KKKKKKKKKK.",
    "KBGLLLLLLGBK",
    "KGGGGGGGGGGK",
    "KDDDDDDDDDDK",
    "KDDDDDDDDDDK",
    "KGGDDDDDDGGK",
    "KGGGGGGGGGGK",
    "KGGKGGGGKGGK",
    "..KGGEEGGK..",
  ];
  const chestRigRib = [
    ".KKKKKKKKKK.",
    "KBBGGGGGGGBK",
    "KGGGGGGGGGGK",
    "KDDDDDDDDDDK",
    "KDDDDDDDDDDK",
    "KGGGGGGGGGGK",
    "KGGGGGGGGGGK",
    ".KGGGGGGGGK.",
    "..KGDDDDGK..",
  ];
  const shoulderYoke = [
    "..KKKKKKKK..",
    ".KBBBBBBBBK.",
    "KGGLLLLLLGGK",
    "KGGGGGGGGGGK",
    "KDDDDDDDDDDK",
    "KGGGGGGGGGGK",
    "KGGLLLLLLGGK",
    ".KBGGGGGGGBK",
    "..KGGCCGGK..",
  ];
  const neckCollar = [
    "............",
    "...KKKKKK...",
    "..KBBBBBBK..",
    "..KDDDDDDK..",
    "..KDDDDDDK..",
    "..KGGGGGGK..",
    "...KGGGGK...",
    "....KKKK....",
    "............",
  ];

  // Stack chest bottom-up with alternating glowing cyan RIG cells & dark steel vertebrae
  const torsoLayers = [
    ...stackRepeat(beltSlice, 2),
    ...stackRepeat(chestLower, 1),
    chestRigCell,
    chestRigRib,
    chestRigCell,
    chestRigRib,
    chestRigCell,
    chestRigRib,
    chestRigCell,
    ...stackRepeat(shoulderYoke, 2),
    neckCollar,
  ];
  const torsoStack = buildSpriteStackMesh(torsoLayers, EXPLORER_PALETTE, {
    px,
    emissiveKeys: EXPLORER_EMISSIVE,
  });
  torsoGroup.add(torsoStack);

  // 3. Split Armored Coat-Tassets (Sprite-stacked tails attached to hips)
  const tassetLayers = [
    ...stackRepeat(["..KK..", ".KBBK.", "KDDDDK", "KGGGGK", ".KKKK."], 1),
    ...stackRepeat(["..KK..", ".KDDK.", "KGGGGK", "KDDDDK", ".KKKK."], 7),
    ...stackRepeat(["..KK..", ".KDDK.", "KDDDDK", ".KKKK.", "......"], 2),
  ];
  const buildTasset = (xOff: number, tiltZ: number) => {
    const holder = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.01, 0.01),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    holder.position.set(xOff, 0.06, 0.14);
    holder.rotation.set(0.16, 0, tiltZ);
    const st = buildSpriteStackMesh(tassetLayers, EXPLORER_PALETTE, {
      px: 0.044,
      origin: [0, 10 * 0.044, 0],
    });
    holder.add(st);
    torsoGroup.add(holder);
    return holder;
  };
  const tassetLeft = buildTasset(-0.145, -0.07);
  const tassetRight = buildTasset(0.145, 0.07);

  // 4. Jet Thruster Nozzles + Stealth Plumes (Hidden unless dashing!)
  const plumeGeo = new THREE.BoxGeometry(0.08, 0.36, 0.08);
  plumeGeo.translate(0, -0.18, 0);
  const buildThruster = (xOff: number) => {
    const m = new THREE.Mesh(
      plumeGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
    );
    m.position.set(xOff, 0.16, 0.24);
    m.rotation.set(0.45, 0, xOff > 0 ? 0.14 : -0.14);
    torsoGroup.add(m);
    return m;
  };
  const thrusterLeft = buildThruster(-0.11);
  const thrusterRight = buildThruster(0.11);

  // 5. Rounded Pixel Sprite-Stacked Helmet (front & rear glowing cyan vents directly on exposed outer rows!)
  const helmLower = [
    "...KKKK...",
    "..KGGGGK..",
    ".KGGLLGGK.",
    ".KGGGGGGK.",
    "KGGGGGGGGK",
    "KGDDDDDDGK",
    ".KGGGGGGK.",
    ".KGGGGGGK.",
    "..KGGGGK..",
    "...KKKK...",
  ];
  const helmVisor = [
    "..KCEECK..",
    ".KCEEEECK.",
    ".KGGLLGGK.",
    "KGGGGGGGGK",
    "KGLLLLLLGK",
    "KBGGGGGGGB",
    "KBGGGGGGGB",
    ".KGGGGGGK.",
    ".KGLLLLGK.",
    "..KCEECK..",
  ];
  const helmMid = [
    "...KGGK...",
    "..KGLLGK..",
    ".KGLLLLGK.",
    ".KGGGGGGK.",
    "KGGLLLLGGK",
    "KGGGGGGGGK",
    "KGGGGGGGGK",
    ".KGGLLGGK.",
    "..KGGGGK..",
    "...KGGK...",
  ];
  const helmTop = [
    "..........",
    "...KGGK...",
    "..KGGGGK..",
    "..KGLLGK..",
    ".KGGGGGGK.",
    ".KGGLLGGK.",
    "..KGGGGK..",
    "..KGGGGK..",
    "...KGGK...",
    "..........",
  ];
  const helmCap = [
    "..........",
    "..........",
    "...KKKK...",
    "..KGGGGK..",
    "..KBBBBK..",
    "..KGGGGK..",
    "...KKKK...",
    "..........",
    "..........",
    "..........",
  ];
  const helmetStack = buildSpriteStackMesh(
    [helmLower, ...stackRepeat(helmVisor, 2), ...stackRepeat(helmMid, 2), helmTop, helmCap],
    EXPLORER_PALETTE,
    { px: 0.044, emissiveKeys: EXPLORER_EMISSIVE }
  );
  helmetStack.position.set(0, 0.65, -0.01);
  torsoGroup.add(helmetStack);

  // 6. Articulated Sprite-Stacked Arms w/ Contoured Pauldrons & Bronze Wrist Cuffs
  const pauldronLayers = [
    [".KKKK.", "KBBBBK", "KGGGGK", ".KKKK."],
    [".KKKK.", "KLLLLK", "KGGGGK", ".KKKK."],
    ["..KK..", ".KGGK.", ".KBBK.", "..KK.."],
  ];
  const upperArmLayers = stackRepeat([".KKKK.", "KGDDGK", "KDDDDK", ".KKKK."], 5);
  const forearmLayers = [
    stackRepeat(["..KK..", ".KGGK.", ".KGGK.", "..KK.."], 1)[0], // gloved fist
    stackRepeat([".KKKK.", "KBBBBK", "KGGGGK", ".KKKK."], 1)[0], // bronze cuff
    ...stackRepeat([".KKKK.", "KGLLGK", "KGGGGK", ".KKKK."], 4),
  ];

  const buildArm = (xOff: number, isRight: boolean) => {
    const sh = new THREE.Group();
    sh.position.set(xOff, 0.58, 0);

    const pauldronStack = buildSpriteStackMesh(pauldronLayers, EXPLORER_PALETTE, { px: 0.048 });
    pauldronStack.position.set(xOff > 0 ? 0.02 : -0.02, -0.02, 0);
    pauldronStack.rotation.z = xOff > 0 ? -0.22 : 0.22;
    sh.add(pauldronStack);

    const uArmStack = buildSpriteStackMesh(upperArmLayers, EXPLORER_PALETTE, {
      px: 0.044,
      origin: [0, 5 * 0.044, 0],
    });
    sh.add(uArmStack);

    const forearm = new THREE.Group();
    forearm.position.y = -0.24;
    const fArmStack = buildSpriteStackMesh(forearmLayers, EXPLORER_PALETTE, {
      px: 0.044,
      origin: [0, 6 * 0.044, 0],
    });
    forearm.add(fArmStack);

    let holoMesh: THREE.Mesh | null = null;
    if (isRight) {
      holoMesh = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.24, 6),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0 })
      );
      holoMesh.position.set(0.09, -0.18, -0.06);
      holoMesh.rotation.y = Math.PI / 2;
      forearm.add(holoMesh);
    }
    sh.add(forearm);
    return { sh, forearm, holoMesh };
  };

  const armL = buildArm(-0.33, false);
  const armR = buildArm(0.33, true);
  torsoGroup.add(armL.sh, armR.sh);

  const flashlight = new THREE.SpotLight(0xdbeafe, 16, 28, Math.PI / 4.2, 0.55, 1.0);
  flashlight.position.set(0, 1.62, -0.22);
  const flashTarget = new THREE.Object3D();
  flashTarget.position.set(0, 0.6, -10);
  body.add(flashlight, flashTarget);
  flashlight.target = flashTarget;

  return {
    root,
    body,
    torsoGroup,
    leftShoulder: armL.sh,
    leftForearm: armL.forearm,
    rightShoulder: armR.sh,
    rightForearm: armR.forearm,
    leftHip: legL.hip,
    leftShin: legL.shinGroup,
    rightHip: legR.hip,
    rightShin: legR.shinGroup,
    tassetLeft,
    tassetRight,
    thrusterLeft,
    thrusterRight,
    gauntletHolo: armR.holoMesh!,
    flashlight,
    flashTarget,
  };
}

// ==================== SPRITE-STACKED IMPERIAL SENTINEL DRONE ====================
export interface Sentinel3DHandles {
  root: THREE.Group;
  core: THREE.Mesh;
  cone: THREE.Mesh;
  setStunned: (stunned: boolean) => void;
}

const DRONE_PALETTE: VoxelPalette = {
  K: 0x0b0f18,
  S: 0x2d394d,
  L: 0x4b5e7a,
  B: 0xc89232,
  R: 0xf43f5e,
};

export function buildSentinelDroneMesh(visionRange: number, _tex: ShipTexturePack): Sentinel3DHandles {
  const root = new THREE.Group();

  const cap = [
    "........",
    "..KKKK..",
    ".KSSSSK.",
    ".KLLLLK.",
    ".KSSSSK.",
    "..KKKK..",
    "........",
    "........",
  ];
  const upper = [
    "..KKKK..",
    ".KSSSSK.",
    "KSLLLLSK",
    "KSSSSSSK",
    "KSSSSSSK",
    "KSSSSSSK",
    ".KSSSSK.",
    "..KKKK..",
  ];
  const eyeRing = [
    ".KKKKKK.",
    "KSSSSSSK",
    "KBBBBBBK",
    "KSSSSSSK",
    "KSSSSSSK",
    "KSSRRSSK",
    "KSRRRRSK",
    ".KKRRKK.",
  ];
  const ant = [
    "........",
    "........",
    ".K....K.",
    ".L....L.",
    "........",
    "........",
    "........",
    "........",
  ];

  const droneStack = buildSpriteStackMesh(
    [cap, ...stackRepeat(upper, 2), ...stackRepeat(eyeRing, 2), ...stackRepeat(upper, 2), cap, ...stackRepeat(ant, 3)],
    DRONE_PALETTE,
    { px: 0.125, emissiveKeys: new Set(["R"]) }
  );
  droneStack.position.y = 1.1;
  root.add(droneStack);

  const coreMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.16), coreMat);
  core.position.set(0, 1.62, 0.46);
  root.add(core);

  const coneRadius = Math.tan(0.32) * visionRange;
  const coneGeo = new THREE.ConeGeometry(coneRadius, visionRange, 12, 1, true);
  coneGeo.translate(0, -visionRange / 2, 0);
  coneGeo.rotateX(-Math.PI / 2);

  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(0, 1.54, 0.48);
  cone.rotation.x = 0.14;
  root.add(cone);

  const setStunned = (stunned: boolean) => {
    coreMat.color.setHex(stunned ? 0x38bdf8 : 0xf43f5e);
    coneMat.color.setHex(stunned ? 0x38bdf8 : 0xf43f5e);
    coneMat.opacity = stunned ? 0.08 : 0.22;
  };

  return { root, core, cone, setStunned };
}

// ==================== SPRITE-STACKED PRIME RADIANT SHRINE ====================
export interface PrimeRadiant3DHandles {
  root: THREE.Group;
  outerPoly: THREE.Mesh;
  innerPoly: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  coreSprite: THREE.Sprite;
}

export function buildPrimeRadiantMesh(tex: ShipTexturePack): PrimeRadiant3DHandles {
  const root = new THREE.Group();

  // Stepped Pixel-Voxel Altar Stack
  const stepBase = stackRepeat(
    [
      "..KKKKKKKKKKKK..",
      ".KGGGGGGGGGGGGK.",
      "KGLLLLLLLLLLLLGK",
      "KGGGGGGGGGGGGGGK",
      "KGGGGGBBBBGGGGGK",
      "KGGGGBEEEEBGGGGK",
      "KGGGGGBBBBGGGGGK",
      "KGGGGGGGGGGGGGGK",
      ".KGGGGGGGGGGGGK.",
      "..KKKKKKKKKKKK..",
    ],
    2
  );
  const plinth = stackRepeat(
    [
      "....KKKKKKKK....",
      "...KBBBBBBBBK...",
      "...KGLLLLLLGK...",
      "...KGGGGGGGGK...",
      "...KGCCGGCCGK...",
      "...KGGGGGGGGK...",
      "...KBBBBBBBBK...",
      "....KKKKKKKK....",
    ],
    5
  );
  const altarStack = buildSpriteStackMesh(
    [...stepBase, ...plinth],
    { K: 0x0b0f18, G: 0x324054, L: 0x4b5d78, B: 0xd99e36, E: 0xfde68a, C: 0x38bdf8 },
    { px: 0.22, emissiveKeys: new Set(["E", "C"]) }
  );
  root.add(altarStack);

  const wireGold = new THREE.MeshBasicMaterial({ color: 0xfde68a, wireframe: true });
  const outerPoly = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), wireGold);
  outerPoly.position.y = 2.35;
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xf5c451, emissive: 0x6b4209 });
  const innerPoly = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), trimMat);
  innerPoly.position.y = 2.35;
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.045, 6, 20), trimMat);
  ringA.position.y = 2.35;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.04, 6, 20), trimMat);
  ringB.position.y = 2.35;
  root.add(outerPoly, innerPoly, ringA, ringB);

  const spriteTex = tex.loadSprite("/sprites/foundation-prime-radiant.png");
  const coreSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: spriteTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  coreSprite.position.y = 2.35;
  coreSprite.scale.set(2.1, 2.1, 2.1);
  root.add(coreSprite);

  const light = new THREE.PointLight(0xfde68a, 24, 24, 1.15);
  light.position.set(0, 2.6, 0);
  root.add(light);

  return { root, outerPoly, innerPoly, ringA, ringB, coreSprite };
}

// ==================== SPRITE-STACKED SECTOR DECK PROPS ====================
export function buildDeckPropMesh(kind: ShipPropDef["kind"], sectorStage: number, tex: ShipTexturePack): THREE.Group {
  const g = new THREE.Group();
  const accentCol = sectorStage === 2 ? 0x38bdf8 : 0xe2a83b;
  const palette: VoxelPalette = {
    K: 0x0b0f18,
    G: 0x324054,
    L: 0x526582,
    B: accentCol,
    A: 0xfb923c,
    C: 0x38bdf8,
    E: 0xbae6fd,
  };
  const emKeys = new Set(["A", "C", "E"]);

  if (kind === "reactor") {
    const base = stackRepeat(
      [
        ".KKKKKK.",
        "KGGGGGGK",
        "KGLLLLGK",
        "KGBAABGK",
        "KGBAABGK",
        "KGGGGGGK",
        ".KKKKKK.",
      ],
      3
    );
    const core = stackRepeat(
      [
        "........",
        "..KKKK..",
        ".KAAAAK.",
        ".KAEAAK.",
        ".KAAAAK.",
        "..KKKK..",
        "........",
      ],
      10
    );
    const st = buildSpriteStackMesh([...base, ...core, ...base], palette, { px: 0.16, emissiveKeys: emKeys });
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.07, 6, 14),
      new THREE.MeshLambertMaterial({ color: accentCol, emissive: 0x3a2006 })
    );
    ring.position.y = 1.35;
    ring.rotation.x = Math.PI / 2;
    ring.name = "spin";
    g.add(st, ring);
  } else if (kind === "holotable") {
    const tbl = [
      ...stackRepeat([".KKKK.", "KGGGGK", "KGGGGK", ".KKKK."], 4),
      ...stackRepeat(["KKKKKK", "KBBBBK", "KGCCGK", "KBBBBK", "KKKKKK"], 2),
    ];
    const st = buildSpriteStackMesh(tbl, palette, { px: 0.17, emissiveKeys: emKeys });
    const holo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({ map: tex.hexSealHoloMap, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    holo.position.y = 1.72;
    holo.name = "spin";
    g.add(st, holo);
  } else if (kind === "cryo") {
    const podCap = stackRepeat([".KKKKKK.", "KGGGGGGK", "KBBBBBBK", "KGGGGGGK", ".KKKKKK."], 3);
    const podGlass = stackRepeat(["..KKKK..", ".KCCCCK.", "KCCEECCK", ".KCCCCK.", "..KKKK.."], 11);
    const st = buildSpriteStackMesh([...podCap, ...podGlass, ...podCap], palette, { px: 0.15, emissiveKeys: emKeys });
    g.add(st);
  } else if (kind === "statue") {
    const ped = stackRepeat(["KKKKKK", "KGGGGK", "KBBBBK", "KGGGGK", "KKKKKK"], 4);
    const st = buildSpriteStackMesh(ped, palette, { px: 0.18 });
    const vaultTex = tex.loadSprite("/sprites/foundation-vault.png");
    const holo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 1.8),
      new THREE.MeshBasicMaterial({ map: vaultTex, transparent: true, side: THREE.DoubleSide })
    );
    holo.position.y = 1.65;
    holo.name = "spin";
    g.add(st, holo);
  } else {
    const crate = [
      ...stackRepeat(["KKKKKKKK", "KGGGGGGK", "KGLLLLGK", "KGGGGGGK", "KGGGGGGK", "KKKKKKKK"], 3),
      ...stackRepeat(["KKKKKKKK", "KBBBBBBK", "KBBBBBBK", "KBBBBBBK", "KBBBBBBK", "KKKKKKKK"], 1),
      ...stackRepeat(["KKKKKKKK", "KGLLLLGK", "KGGGGGGK", "KGLLLLGK", "KGGGGGGK", "KKKKKKKK"], 2),
    ];
    const st = buildSpriteStackMesh(crate, palette, { px: 0.16 });
    g.add(st);
  }

  return g;
}
