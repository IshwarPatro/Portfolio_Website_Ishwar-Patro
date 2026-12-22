import * as THREE from "three";
import {
  createCoastalRockTextures,
  createLighthousePBRTextures,
} from "./coastalTextures";

// Deterministic 3D ridged noise for natural stratified coastal basalt rock
function rockNoise(x: number, y: number, z: number): number {
  const n1 = Math.sin(x * 1.3 + z * 0.9) * Math.cos(y * 2.1 - x * 0.7);
  const n2 = Math.sin(x * 3.1 - y * 2.7 + z * 2.3) * 0.45;
  const n3 = Math.cos(x * 6.4 + z * 5.8 - y * 4.2) * 0.2;
  const strata = Math.sin(y * 5.5 + n1 * 1.2) * 0.14;
  return n1 * 0.35 + n2 + n3 + strata;
}

function createSculptedRock(
  radius: number,
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  seed: number,
  detail: number
): THREE.BufferGeometry {
  // Indexed SphereGeometry shares vertices so computeVertexNormals() produces smooth natural coastal basalt
  const segsW = detail >= 4 ? 36 : 20;
  const segsH = detail >= 4 ? 24 : 14;
  const geo = new THREE.SphereGeometry(radius, segsW, segsH);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const n = rockNoise(x * 0.85 + seed, y * 0.85 + seed * 0.5, z * 0.85 - seed);
    const disp = 1 + n * 0.22;
    x *= scaleX * disp;
    y *= scaleY * (y > 0 ? 0.78 + n * 0.14 : 1.05);
    z *= scaleZ * disp;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export interface BuiltLighthouse {
  group: THREE.Group;
  beamRig: THREE.Group;
  fresnelCore: THREE.Mesh;
  lanternPoint: THREE.PointLight;
  windowMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

/**
 * Builds an architecturally proportioned, PBR-textured 3D Coastal Lighthouse,
 * Stone Keeper's Cottage, and Sculpted Coastal Basalt Headland.
 */
export function buildDetailedLighthouse(isMobile: boolean): BuiltLighthouse {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const { map: lhMap, bumpMap: lhBump, roughnessMap: lhRough } = createLighthousePBRTextures();
  const { map: rockMap, bumpMap: rockBump } = createCoastalRockTextures();
  disposables.push(lhMap, lhBump, lhRough, rockMap, rockBump);

  // ------------------------------------------------------------------
  // 1. SCULPTED COASTAL BASALT HEADLAND (Wet waterline + dry granite)
  // ------------------------------------------------------------------
  const rockDetail = isMobile ? 2 : 4;
  const dryRockMat = new THREE.MeshStandardMaterial({
    map: rockMap,
    bumpMap: rockBump,
    bumpScale: 0.35,
    roughness: 0.88,
    metalness: 0.04,
  });
  // Darker glossy wet basalt near the tide splash zone
  const wetRockMat = new THREE.MeshStandardMaterial({
    map: rockMap,
    bumpMap: rockBump,
    bumpScale: 0.25,
    color: "#3A4652",
    roughness: 0.24,
    metalness: 0.12,
  });
  disposables.push(dryRockMat, wetRockMat);

  const rockConfigs = [
    // Main upper headland plateau
    { r: 4.4, sx: 1.85, sy: 0.78, sz: 1.35, pos: [0.4, 0.85, 0], seed: 1.2, mat: dryRockMat },
    // Left seaward crag (wet tide shelf)
    { r: 3.1, sx: 1.55, sy: 0.56, sz: 1.2, pos: [-4.6, 0.05, 1.3], seed: 4.7, mat: wetRockMat },
    // Right cliff shoulder supporting cottage
    { r: 3.6, sx: 1.45, sy: 0.68, sz: 1.25, pos: [4.8, 0.45, -0.6], seed: 8.3, mat: dryRockMat },
    // Foreground wave-breaker reef rocks (wet glossy)
    { r: 2.2, sx: 1.4, sy: 0.42, sz: 1.0, pos: [-1.4, -0.22, 3.6], seed: 12.1, mat: wetRockMat },
    { r: 1.8, sx: 1.3, sy: 0.38, sz: 1.1, pos: [3.2, -0.25, 3.1], seed: 16.4, mat: wetRockMat },
  ];

  rockConfigs.forEach((rc) => {
    const geo = createSculptedRock(rc.r, rc.sx, rc.sy, rc.sz, rc.seed, rockDetail);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, rc.mat);
    mesh.position.set(rc.pos[0], rc.pos[1], rc.pos[2]);
    group.add(mesh);
  });

  // ------------------------------------------------------------------
  // 2. ARCHITECTURAL LIGHTHOUSE TOWER (LatheGeometry with subtle entasis)
  // ------------------------------------------------------------------
  const stoneTrimMat = new THREE.MeshStandardMaterial({
    color: "#525C64",
    bumpMap: rockBump,
    bumpScale: 0.14,
    roughness: 0.85,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: "#1B232B",
    roughness: 0.42,
    metalness: 0.72,
  });
  const copperRoofMat = new THREE.MeshStandardMaterial({
    color: "#762D27",
    roughness: 0.48,
    metalness: 0.32,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: "#FFE3A8",
    emissive: "#FFB85C",
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });
  disposables.push(stoneTrimMat, ironMat, copperRoofMat, windowMat);

  // Stepped dressed-stone foundation plinth
  const plinth1 = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.38, 1.3, 28), stoneTrimMat);
  plinth1.position.set(0, 2.55, 0);
  const plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.98, 0.55, 28), stoneTrimMat);
  plinth2.position.set(0, 3.45, 0);
  group.add(plinth1, plinth2);

  // Subtle curved entasis tower profile via LatheGeometry
  const towerPts: THREE.Vector2[] = [];
  const segsY = 18;
  const towerH = 9.2;
  for (let i = 0; i <= segsY; i++) {
    const t = i / segsY;
    // Slight concave coastal lighthouse flare at base, tapering smoothly toward gallery
    const r = 1.66 - t * 0.64 + Math.pow(1 - t, 3) * 0.12;
    towerPts.push(new THREE.Vector2(r, t * towerH));
  }
  const towerGeo = new THREE.LatheGeometry(towerPts, 36);
  const towerMat = new THREE.MeshStandardMaterial({
    map: lhMap,
    bumpMap: lhBump,
    bumpScale: 0.12,
    roughnessMap: lhRough,
    roughness: 0.82,
    metalness: 0.04,
  });
  disposables.push(towerGeo, towerMat);
  const towerMesh = new THREE.Mesh(towerGeo, towerMat);
  towerMesh.position.set(0, 3.65, 0);
  group.add(towerMesh);

  // Architectural recessed stairwell windows with stone sills & lintels
  const windowHeights = [5.8, 8.2, 10.6];
  windowHeights.forEach((wy, idx) => {
    const radiusAtY = 1.64 - ((wy - 3.65) / towerH) * 0.64;
    const wFrame = new THREE.Group();
    wFrame.position.set(0, wy, radiusAtY - 0.04);
    wFrame.rotation.y = idx === 1 ? -0.35 : 0.12;

    const surround = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.14), stoneTrimMat);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.5), windowMat);
    pane.position.z = 0.075;
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.2), stoneTrimMat);
    sill.position.y = -0.36;
    wFrame.add(surround, pane, sill);
    group.add(wFrame);
  });

  // ------------------------------------------------------------------
  // 3. GALLERY CORBELS, DECK & CAST-IRON RAILING
  // ------------------------------------------------------------------
  const galleryY = 12.85;
  // Upper stone cornice collar
  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.1, 0.45, 32), stoneTrimMat);
  cornice.position.set(0, galleryY - 0.2, 0);
  group.add(cornice);

  // 12 architectural stone corbel brackets under the gallery deck
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.36), stoneTrimMat);
    corbel.position.set(Math.cos(a) * 1.18, galleryY - 0.32, Math.sin(a) * 1.18);
    corbel.rotation.y = -a + Math.PI / 2;
    group.add(corbel);
  }

  // Gallery deck slab
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.5, 0.2, 32), ironMat);
  deck.position.set(0, galleryY + 0.08, 0);
  group.add(deck);

  // Double iron handrails + 16 vertical stanchion posts
  const railTop = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.032, 8, 36), ironMat);
  railTop.rotation.x = Math.PI / 2;
  railTop.position.set(0, galleryY + 0.78, 0);
  const railMid = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.022, 8, 36), ironMat);
  railMid.rotation.x = Math.PI / 2;
  railMid.position.set(0, galleryY + 0.46, 0);
  group.add(railTop, railMid);

  const postCount = isMobile ? 10 : 16;
  const postGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.68, 6);
  disposables.push(postGeo);
  for (let i = 0; i < postCount; i++) {
    const a = (i / postCount) * Math.PI * 2;
    const post = new THREE.Mesh(postGeo, ironMat);
    post.position.set(Math.cos(a) * 1.48, galleryY + 0.44, Math.sin(a) * 1.48);
    group.add(post);
  }

  // ------------------------------------------------------------------
  // 4. LANTERN ROOM, ASTRAGAL MULLIONS, GLASS & FRESNEL LENS
  // ------------------------------------------------------------------
  // Watch-room solid lower drum
  const watchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.02, 0.72, 24), ironMat);
  watchDrum.position.set(0, galleryY + 0.52, 0);
  group.add(watchDrum);

  const lanternY = galleryY + 1.52;
  // Reflective glass cylinder
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#DCEAF2",
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
  });
  disposables.push(glassMat);
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 1.36, 24, 1, true), glassMat);
  lanternGlass.position.set(0, lanternY, 0);
  group.add(lanternGlass);

  // 12 vertical iron lantern mullions
  const mullionGeo = new THREE.CylinderGeometry(0.024, 0.024, 1.38, 6);
  disposables.push(mullionGeo);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const m = new THREE.Mesh(mullionGeo, ironMat);
    m.position.set(Math.cos(a) * 0.93, lanternY, Math.sin(a) * 0.93);
    group.add(m);
  }

  // Glowing Brass Fresnel Lens Core inside lantern room
  const fresnelCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.92, 16),
    new THREE.MeshBasicMaterial({ color: "#FFF5DB" })
  );
  fresnelCore.position.set(0, lanternY, 0);
  group.add(fresnelCore);

  // Ribbed Copper Cupola Roof, Ventilator Ball & Lightning Rod
  const roofRim = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.02, 0.16, 24), ironMat);
  roofRim.position.set(0, lanternY + 0.72, 0);
  const cupola = new THREE.Mesh(
    new THREE.SphereGeometry(0.98, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    copperRoofMat
  );
  cupola.position.set(0, lanternY + 0.76, 0);
  const ventBall = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), copperRoofMat);
  ventBall.position.set(0, lanternY + 1.84, 0);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.045, 0.95, 8), ironMat);
  spire.position.set(0, lanternY + 2.38, 0);
  group.add(roofRim, cupola, ventBall, spire);

  // ------------------------------------------------------------------
  // 5. STONE KEEPER'S COTTAGE + CHIMNEY + COURTYARD WALL
  // ------------------------------------------------------------------
  const cottageGroup = new THREE.Group();
  cottageGroup.position.set(3.45, 2.75, 0.25);
  cottageGroup.rotation.y = -0.18;

  const wallMat = new THREE.MeshStandardMaterial({
    color: "#D6CFC0",
    bumpMap: lhBump,
    bumpScale: 0.08,
    roughness: 0.88,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: "#2E3944",
    roughness: 0.76,
    metalness: 0.1,
  });
  disposables.push(wallMat, slateMat);

  const cottageBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.9, 2.3), wallMat);
  cottageGroup.add(cottageBody);

  // Gable roof via triangular extruded prism
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.82, 0);
  roofShape.lineTo(0, 1.18);
  roofShape.lineTo(1.82, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 2.55, bevelEnabled: false });
  roofGeo.translate(0, 0.92, -1.275);
  disposables.push(roofGeo);
  const gableRoof = new THREE.Mesh(roofGeo, slateMat);
  cottageGroup.add(gableRoof);

  // Stone chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.45), stoneTrimMat);
  chimney.position.set(1.05, 1.65, -0.35);
  cottageGroup.add(chimney);

  // Mullioned cottage windows
  [-0.78, 0.72].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.64, 0.08), ironMat);
    frame.position.set(wx, 0.12, 1.15);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), windowMat);
    glass.position.set(wx, 0.12, 1.195);
    cottageGroup.add(frame, glass);
  });

  // Low stone courtyard wall connecting cottage to tower
  const courtWall = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.75, 0.28), stoneTrimMat);
  courtWall.position.set(-1.95, -0.55, 0.85);
  cottageGroup.add(courtWall);

  group.add(cottageGroup);

  // ------------------------------------------------------------------
  // 6. ROTATING BEAM RIG + LANTERN POINT LIGHT
  // ------------------------------------------------------------------
  const beamRig = new THREE.Group();
  beamRig.position.set(0, lanternY, 0);
  group.add(beamRig);

  const lanternPoint = new THREE.PointLight("#FFE1A6", 16, 42, 1.5);
  lanternPoint.position.set(0, lanternY, 0);
  group.add(lanternPoint);

  return {
    group,
    beamRig,
    fresnelCore,
    lanternPoint,
    windowMat,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/**
 * Builds a properly proportioned 3D Coastal Research / Maritime Vessel silhouette.
 */
export function buildDetailedShip(): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const hullMat = new THREE.MeshStandardMaterial({
    color: "#1B2836",
    roughness: 0.52,
    metalness: 0.28,
  });
  const lowerHullMat = new THREE.MeshStandardMaterial({
    color: "#5C2624",
    roughness: 0.65,
    metalness: 0.15,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: "#DDDCD4",
    roughness: 0.68,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: "#2E3F4F",
    roughness: 0.55,
    metalness: 0.35,
  });
  const cabinGlow = new THREE.MeshBasicMaterial({ color: "#FFE0A3" });
  disposables.push(hullMat, lowerHullMat, deckMat, trimMat, cabinGlow);

  // Sculpted flared ship hull profile
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-4.0, 0.1);
  hullShape.lineTo(3.2, 0.1);
  hullShape.quadraticCurveTo(4.3, 0.35, 4.9, 1.15); // flared maritime bow
  hullShape.lineTo(2.4, 1.05);
  hullShape.lineTo(-4.1, 0.92);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.75,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  hullGeo.translate(0, 0, -0.875);
  disposables.push(hullGeo);
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  group.add(hullMesh);

  // Waterline anti-fouling lower hull
  const keel = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.36, 1.78), lowerHullMat);
  keel.position.set(-0.2, 0.02, 0);
  group.add(keel);

  // Stepped Deckhouse & Bridge Superstructure
  const deck1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.82, 1.52), deckMat);
  deck1.position.set(-0.35, 1.38, 0);
  const deck2 = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 1.36), deckMat);
  deck2.position.set(0.1, 2.12, 0);
  const bridgeCap = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 1.48), trimMat);
  bridgeCap.position.set(0.15, 2.52, 0);
  group.add(deck1, deck2, bridgeCap);

  // Bridge windows & hull portholes
  const bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 1.39), cabinGlow);
  bridgeWin.position.set(0.22, 2.18, 0);
  group.add(bridgeWin);

  // Funnel stack
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.05, 12), trimMat);
  funnel.position.set(-1.35, 2.25, 0);
  funnel.rotation.z = 0.15;
  group.add(funnel);

  // Radar Mast with cross-trees
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.065, 2.25, 8), deckMat);
  mast.position.set(0.25, 3.65, 0);
  const crossTree = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.15), deckMat);
  crossTree.position.set(0.25, 4.15, 0);
  group.add(mast, crossTree);

  // Aft research A-frame crane
  const craneL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.4, 6), trimMat);
  craneL.position.set(-3.3, 1.45, 0.55);
  craneL.rotation.z = 0.28;
  const craneR = craneL.clone();
  craneR.position.z = -0.55;
  group.add(craneL, craneR);

  // Navigation Lights (Masthead White, Port Red, Starboard Green)
  const navWhite = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 8, 8),
    new THREE.MeshBasicMaterial({ color: "#FFF6D6" })
  );
  navWhite.position.set(0.25, 4.82, 0);
  const navRed = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 8, 8),
    new THREE.MeshBasicMaterial({ color: "#FF4D45" })
  );
  navRed.position.set(-0.95, 1.88, 0.78);
  const navGreen = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 8, 8),
    new THREE.MeshBasicMaterial({ color: "#4EE892" })
  );
  navGreen.position.set(1.15, 1.88, 0.78);
  group.add(navWhite, navRed, navGreen);

  return {
    group,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
