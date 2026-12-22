import * as THREE from "three";

// Seamless periodic value noise for tileable PBR maps (no visible seams when repeated)
function hash2(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function periodicNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy, period, seed);
  const b = hash2(ix + 1, iy, period, seed);
  const c = hash2(ix, iy + 1, period, seed);
  const d = hash2(ix + 1, iy + 1, period, seed);

  return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
}

function tileableFbm(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let val = 0;
  let amp = 0.5;
  let period = basePeriod;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += periodicNoise(u, v, period, seed + i * 13.7) * amp;
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return val / norm;
}

/**
 * Generates a seamless, tileable multi-octave Tangent-Space Normal Map for realistic ocean micro-ripples.
 */
export function createOceanNormalMap(size = 256): THREE.DataTexture {
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      // Anisotropic wind-driven ocean chop (slightly elongated along wave crests)
      const h1 = tileableFbm(u, v, 6, 4, 1.3);
      const h2 = tileableFbm(u * 1.0, v * 2.0, 8, 3, 9.7) * 0.45;
      heights[y * size + x] = h1 + h2;
    }
  }

  const data = new Uint8Array(size * size * 4);
  const strength = 2.6;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates weathered coastal stone & painted plaster PBR maps (albedo + bump + roughness) for the Lighthouse.
 */
export function createLighthousePBRTextures() {
  const size = 512;

  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d")!;

  // Base weathered warm ivory limewash
  aCtx.fillStyle = "#E6E0CE";
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = "#C8C8C8"; // ~0.78 roughness
  rCtx.fillRect(0, 0, size, size);

  // Subtle horizontal dressed-stone masonry courses & vertical joints
  const rowH = 16;
  for (let row = 0; row < size / rowH; row++) {
    const y = row * rowH;
    // Slight tonal variation per stone block
    const cols = 8;
    const colW = size / cols;
    const offset = (row % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const shade = Math.sin(row * 17.3 + c * 31.1) * 7;
      aCtx.fillStyle = `rgba(${130 + shade}, ${126 + shade}, ${118 + shade}, 0.06)`;
      aCtx.fillRect(bx, y, colW - 1, rowH - 1);

      bCtx.fillStyle = `rgb(${128 + Math.round(shade * 1.4)}, ${128 + Math.round(shade * 1.4)}, ${128 + Math.round(shade * 1.4)})`;
      bCtx.fillRect(bx + 1, y + 1, colW - 2, rowH - 2);
    }

    // Mortar seams
    aCtx.fillStyle = "rgba(35, 42, 48, 0.14)";
    aCtx.fillRect(0, y, size, 1);
    bCtx.fillStyle = "#484848";
    bCtx.fillRect(0, y, size, 1.5);
  }

  // Two classic weathered coastal crimson bands (desaturated, realistic maritime paint)
  const bands = [
    { y: 92, h: 90 },
    { y: 274, h: 96 },
  ];
  bands.forEach((b) => {
    aCtx.fillStyle = "rgba(148, 42, 34, 0.92)";
    aCtx.fillRect(0, b.y, size, b.h);
    // Subtle sun-faded salt weathering streaks on the paint
    for (let i = 0; i < 65; i++) {
      const sx = (Math.sin(i * 45.7 + b.y) * 0.5 + 0.5) * size;
      const sy = b.y + (Math.cos(i * 23.1) * 0.5 + 0.5) * b.h;
      const sw = 3 + (i % 6) * 2;
      const sh = 8 + (i % 5) * 6;
      aCtx.fillStyle = "rgba(225, 218, 200, 0.09)";
      aCtx.fillRect(sx, sy, sw, sh);
    }
    // Slightly lower roughness on painted bands
    rCtx.fillStyle = "#ADADAD";
    rCtx.fillRect(0, b.y, size, b.h);
  });

  // Salt-spray & coastal damp weathering near the bottom base
  const grime = aCtx.createLinearGradient(0, size * 0.72, 0, size);
  grime.addColorStop(0, "rgba(24, 34, 42, 0)");
  grime.addColorStop(0.65, "rgba(26, 36, 42, 0.24)");
  grime.addColorStop(1, "rgba(20, 28, 34, 0.52)");
  aCtx.fillStyle = grime;
  aCtx.fillRect(0, size * 0.72, size, size * 0.28);

  // Damp base is slightly shinier
  const wetRough = rCtx.createLinearGradient(0, size * 0.82, 0, size);
  wetRough.addColorStop(0, "rgba(180, 180, 180, 0)");
  wetRough.addColorStop(1, "rgba(85, 85, 85, 0.7)");
  rCtx.fillStyle = wetRough;
  rCtx.fillRect(0, size * 0.82, size, size * 0.18);

  // Fine plaster grain
  for (let i = 0; i < 2400; i++) {
    const gx = Math.floor(Math.abs(Math.sin(i * 12.9898) * 43758.5453) % size);
    const gy = Math.floor(Math.abs(Math.cos(i * 78.233) * 43758.5453) % size);
    const dark = i % 2 === 0;
    aCtx.fillStyle = dark ? "rgba(20,25,30,0.06)" : "rgba(255,252,240,0.06)";
    aCtx.fillRect(gx, gy, 2, 2);
    bCtx.fillStyle = dark ? "rgba(95,95,95,0.4)" : "rgba(165,165,165,0.4)";
    bCtx.fillRect(gx, gy, 2, 2);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;

  return { map, bumpMap, roughnessMap };
}

/**
 * Generates natural coastal basalt/granite rock textures (dry upper granite, wet dark lower tide line).
 */
export function createCoastalRockTextures() {
  const size = 256;
  const aCanvas = document.createElement("canvas");
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext("2d")!;

  const bCanvas = document.createElement("canvas");
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext("2d")!;

  const imgA = aCtx.createImageData(size, size);
  const imgB = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n1 = tileableFbm(u, v, 5, 4, 3.1);
      const strata = tileableFbm(u * 0.5, v * 2.5, 4, 3, 11.4);
      const ridge = 1.0 - Math.abs(n1 * 2 - 1);
      const val = n1 * 0.55 + strata * 0.25 + ridge * 0.2;

      // Coastal slate-basalt with subtle warm mineral / lichen variation
      const r = Math.round(38 + val * 58);
      const g = Math.round(44 + val * 60);
      const b = Math.round(50 + val * 56);

      const idx = (y * size + x) * 4;
      imgA.data[idx] = r;
      imgA.data[idx + 1] = g;
      imgA.data[idx + 2] = b;
      imgA.data[idx + 3] = 255;

      const bv = Math.round(val * 255);
      imgB.data[idx] = bv;
      imgB.data[idx + 1] = bv;
      imgB.data[idx + 2] = bv;
      imgB.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(imgA, 0, 0);
  bCtx.putImageData(imgB, 0, 0);

  const map = new THREE.CanvasTexture(aCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  return { map, bumpMap };
}
