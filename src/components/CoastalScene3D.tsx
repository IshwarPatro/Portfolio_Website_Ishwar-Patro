"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createOceanNormalMap } from "./coastal/coastalTextures";
import { buildDetailedLighthouse, buildDetailedShip } from "./coastal/coastalModels";

export type TimeOfDay = "day" | "sunset" | "night";
export type WeatherMode = "clear" | "rain" | "storm";

interface CoastalScene3DProps {
  depthRef: React.MutableRefObject<number>;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  animationsEnabled?: boolean;
}

// ============================================================================
// CUSTOM GLSL SHADERS — PHYSICALLY COHERENT ATMOSPHERE, OCEAN & LIGHT BEAM
// ============================================================================

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uTime;
  uniform float uNight;
  uniform float uCloudCover;
  uniform float uLightning;
  uniform float uSubmerged;
  uniform vec3 uUwTop;
  uniform vec3 uUwBot;
  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Physically inspired Rayleigh + Mie sky scattering
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
    col = mix(col, uZenith, smoothstep(0.18, 0.82, h));

    vec3 sunD = normalize(uSunDir);
    float sunDot = max(dot(dir, sunD), 0.0);

    // Subtle Mie atmospheric glow around sun/moon
    float mieGlow = pow(sunDot, 6.0) * 0.22 + pow(sunDot, 36.0) * 0.26;
    float disc = smoothstep(0.9988, 0.9996, sunDot);
    col += uSunColor * (mieGlow * (1.0 - uCloudCover * 0.55) + disc * 0.85 * (1.0 - uCloudCover * 0.85));

    // Pinpoint twinkling night stars
    if (uNight > 0.1 && dir.y > 0.04) {
      vec2 starUV = dir.xz / (dir.y + 0.22) * 155.0;
      vec2 cell = floor(starUV);
      vec2 f = fract(starUV) - 0.5;
      float s = hash(cell);
      if (s > 0.9935) {
        float starDisc = smoothstep(0.2, 0.03, length(f));
        float tw = 0.5 + 0.5 * sin(uTime * 1.9 + s * 140.0);
        col += vec3(0.88, 0.94, 1.0) * starDisc * tw * uNight * smoothstep(0.04, 0.24, dir.y) * (1.0 - uCloudCover * 0.85);
      }
    }

    // Layered Atmospheric Clouds (Layer 1: High wispy cirrus, Layer 2: Volumetric stratus/cumulus with self-shadow)
    if (dir.y > 0.008) {
      float invY = 1.0 / (dir.y + 0.14);
      vec2 uvHigh = dir.xz * invY * 0.42 + vec2(uTime * 0.006, uTime * 0.002);
      vec2 uvLow  = dir.xz * invY * 0.82 + vec2(uTime * 0.014, uTime * 0.004);

      // Layer 1: High cirrus wisps
      float cirrus = fbm(uvHigh * vec2(2.6, 1.2));
      float cirrusMask = smoothstep(0.56, 0.82, cirrus) * smoothstep(0.04, 0.25, dir.y) * 0.28;
      col = mix(col, mix(uHorizon * 1.12, uSunColor, 0.2), cirrusMask * (1.0 - uCloudCover * 0.4));

      // Layer 2: Main coastal cloud deck with sun-facing silver lining & dark base shadow
      float cBase = fbm(uvLow * 1.85);
      float cLightSample = fbm((uvLow + sunD.xz * 0.06) * 1.85);
      float density = smoothstep(0.54 - uCloudCover * 0.26, 0.86 - uCloudCover * 0.14, cBase);
      float horizonFade = smoothstep(0.008, 0.16, dir.y);

      float selfShadow = clamp(0.42 + (cBase - cLightSample) * 2.2, 0.18, 1.0);
      vec3 cloudLit = mix(uHorizon * 1.08, uSunColor * 0.95, pow(sunDot, 3.0) * 0.55);
      vec3 cloudDark = mix(uZenith * 0.72, vec3(0.06, 0.1, 0.15), uCloudCover * 0.65);
      vec3 cloudCol = mix(cloudDark, cloudLit, selfShadow * (1.0 - uCloudCover * 0.35));

      col = mix(col, cloudCol, density * horizonFade * (0.58 + uCloudCover * 0.34));
    }

    // Natural atmospheric horizon haze band blending sea into sky
    float horizonMist = exp(-abs(dir.y) * 14.0);
    col = mix(col, uHorizon * (1.0 - uCloudCover * 0.2), horizonMist * 0.48);

    // Distant storm lightning illuminating the upper clouds
    col += vec3(0.68, 0.8, 0.98) * uLightning * (0.35 + 0.35 * smoothstep(0.0, 0.35, h));

    // Seamless transition to deep underwater volume once submerged
    if (uSubmerged > 0.001) {
      float uwGrad = clamp(dir.y * 0.6 + 0.45, 0.0, 1.0);
      vec3 uwCol = mix(uUwBot, uUwTop, uwGrad);
      col = mix(col, uwCol, uSubmerged);
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

const OCEAN_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uChop;
  varying vec3 vWorldPos;
  varying float vWaveH;
  varying float vSteepness;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);

    // 6 non-aligned directional ocean swells (zero repetitive parallel lines)
    float w1 = sin(dot(wp.xz, vec2(0.085, 0.032)) + uTime * 0.92) * 0.32;
    float w2 = sin(dot(wp.xz, vec2(-0.052, 0.118)) + uTime * 1.15) * 0.24;
    float w3 = sin(dot(wp.xz, vec2(0.145, -0.088)) + uTime * 1.48) * 0.14;
    float w4 = sin(dot(wp.xz, vec2(-0.195, -0.112)) + uTime * 1.82) * 0.08;
    float w5 = sin(dot(wp.xz, vec2(0.27, 0.19)) - uTime * 2.15) * 0.045;
    float w6 = cos(dot(wp.xz, vec2(-0.12, 0.31)) + uTime * 2.35) * 0.035;

    float h = (w1 + w2 + w3 + w4 + w5 + w6) * uChop;
    float shoreCalm = smoothstep(26.0, 11.0, wp.z);
    h *= shoreCalm;

    wp.y += h;
    vWaveH = h;
    vSteepness = clamp((w3 + w4 + w5) * uChop * 2.2, 0.0, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uChop;
  uniform sampler2D uNormalMap;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uBeamOrigin;
  uniform vec3 uBeamDir;
  uniform float uBeamStrength;
  uniform float uLightning;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying vec3 vWorldPos;
  varying float vWaveH;
  varying float vSteepness;

  void main() {
    vec3 viewVec = cameraPosition - vWorldPos;
    float dist = length(viewVec);
    vec3 V = normalize(viewVec);

    // Multi-scale dual-scrolled normal map for realistic wind-driven ocean micro-ripples
    vec2 uv1 = vWorldPos.xz * 0.042 + vec2(uTime * 0.018, -uTime * 0.012);
    vec2 uv2 = vWorldPos.xz * 0.105 + vec2(-uTime * 0.024, uTime * 0.019);
    vec2 uv3 = vWorldPos.xz * 0.24  + vec2(uTime * 0.031, uTime * 0.022);

    vec3 n1 = texture2D(uNormalMap, uv1).rgb * 2.0 - 1.0;
    vec3 n2 = texture2D(uNormalMap, uv2).rgb * 2.0 - 1.0;
    vec3 n3 = texture2D(uNormalMap, uv3).rgb * 2.0 - 1.0;

    // Distance fade on finest micro-ripples to prevent distant aliasing
    float detailFade = clamp(1.0 - dist / 140.0, 0.15, 1.0);
    vec3 detailN = normalize(vec3(
      (n1.x * 0.55 + n2.x * 0.35 + n3.x * 0.25 * detailFade) * (0.65 + uChop * 0.35),
      1.0,
      (n1.y * 0.55 + n2.y * 0.35 + n3.y * 0.25 * detailFade) * (0.65 + uChop * 0.35)
    ));
    vec3 N = normalize(detailN);
    if (!gl_FrontFacing) N = -N;

    // Physically based Schlick Fresnel for water (F0 = 0.02)
    float NdotV = max(dot(N, V), 0.001);
    float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);
    fresnel = clamp(fresnel * 0.92, 0.02, 0.88);

    // Reflected sky environment colour (natural gradient, no harsh mirror bands)
    vec3 R = reflect(-V, N);
    float reflElev = clamp(R.y, 0.0, 1.0);
    vec3 envRefl = mix(uSkyHorizon * 0.88, uSkyZenith * 0.82, smoothstep(0.0, 0.45, reflElev));

    // Subsurface deep-to-shallow ocean scatter
    float scatter = clamp(vWaveH * 0.38 + 0.32, 0.0, 1.0);
    vec3 waterBody = mix(uDeepColor, uShallowColor, scatter * 0.65);

    vec3 col = mix(waterBody, envRefl, fresnel);

    // Controlled GGX-inspired microfacet sun/moon glint (crisp sparkling ripples, no blown-out blobs)
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0);
    float roughness = clamp(0.14 + (uChop - 1.0) * 0.08, 0.12, 0.34);
    float a2 = roughness * roughness;
    float denom = (NdotH * NdotH * (a2 - 1.0) + 1.0);
    float D = a2 / (3.14159 * denom * denom + 0.0001);
    float spec = clamp(D * 0.038 * fresnel * 2.2, 0.0, 1.15);
    col += uSunColor * spec;

    // Subtle, physically plausible rotating lighthouse beam reflection on nearby ocean waves
    vec3 fromLH = vWorldPos - uBeamOrigin;
    float lhDist = length(fromLH.xz);
    vec2 toFrag2D = normalize(fromLH.xz + vec2(0.0001));
    float beamAlign = max(dot(toFrag2D, normalize(uBeamDir.xz)), 0.0);
    // Modulated by wave normal so the beam breaks naturally across ripples
    float rippleBreak = clamp(0.55 + detailN.x * 1.4, 0.2, 1.3);
    float beamPool = pow(beamAlign, 26.0) * exp(-lhDist * 0.026) * uBeamStrength * rippleBreak;
    col += vec3(0.98, 0.89, 0.68) * beamPool * (0.28 + fresnel * 0.65);

    // Subtle organic foam around rocky headland base & storm crests
    float rockDist = length((vWorldPos.xz - vec2(15.0, -18.0)) * vec2(0.85, 1.15));
    float rockRing = smoothstep(9.2, 5.4, rockDist) * smoothstep(2.8, 5.2, rockDist);
    float foamNoise = clamp(n2.x * 0.5 + 0.5, 0.0, 1.0);
    float rockFoam = rockRing * smoothstep(0.35, 0.78, foamNoise + sin(uTime * 1.4 - rockDist) * 0.18) * 0.42;
    float crestFoam = smoothstep(0.48, 0.92, vSteepness) * smoothstep(0.45, 0.8, foamNoise) * 0.28 * uChop;
    float totalFoam = clamp(rockFoam + crestFoam, 0.0, 0.52);
    vec3 foamCol = mix(uSkyHorizon * 0.9, vec3(0.88, 0.93, 0.96), 0.55);
    col = mix(col, foamCol, totalFoam);

    // Storm lightning reflection
    col += vec3(0.62, 0.76, 0.94) * uLightning * (0.14 + fresnel * 0.35);

    // Underwater view looking up through undulating surface
    if (!gl_FrontFacing) {
      float upDot = clamp(pow(max(dot(V, vec3(0.0, -1.0, 0.0)), 0.0), 1.4), 0.0, 1.0);
      col = mix(vec3(0.05, 0.22, 0.34), vec3(0.34, 0.66, 0.78), upDot);
    }

    // Smooth exponential horizon atmospheric perspective
    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 0.98);
  }
`;

const VOLUMETRIC_BEAM_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const VOLUMETRIC_BEAM_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    // Soft volumetric Fresnel edge fade (eliminates sharp cone edges)
    float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.35);
    // Natural inverse-distance falloff from lantern room outward into mist
    float nearFade = smoothstep(1.0, 0.92, vUv.y);
    float farFalloff = pow(vUv.y, 1.85);
    // Subtle drifting coastal mist modulation inside the light shaft
    float mist = 0.85 + 0.15 * sin(vWorldPos.x * 0.22 + uTime * 0.55) * cos(vWorldPos.z * 0.18 - uTime * 0.4);
    float alpha = edge * nearFade * farFalloff * mist * uIntensity;
    gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.38));
  }
`;

// ============================================================================
// COHERENT ENVIRONMENTAL LIGHTING STATES (DAY / SUNSET / NIGHT)
// ============================================================================
const ATMOSPHERE: Record<
  TimeOfDay,
  {
    zenith: THREE.Color;
    mid: THREE.Color;
    horizon: THREE.Color;
    fog: THREE.Color;
    deepWater: THREE.Color;
    shallowWater: THREE.Color;
    sunDir: THREE.Vector3;
    sunColor: THREE.Color;
    ambientIntensity: number;
    dirIntensity: number;
    beamStrength: number;
    nightFactor: number;
    exposure: number;
    windowEmissive: number;
  }
> = {
  day: {
    zenith: new THREE.Color("#295E8A"),
    mid: new THREE.Color("#568CB0"),
    horizon: new THREE.Color("#A8CADB"),
    fog: new THREE.Color("#7FA9BE"),
    deepWater: new THREE.Color("#0D2C44"),
    shallowWater: new THREE.Color("#1E5D7A"),
    sunDir: new THREE.Vector3(0.16, 0.25, -0.95),
    sunColor: new THREE.Color("#FFF6DE"),
    ambientIntensity: 0.98,
    dirIntensity: 1.5,
    beamStrength: 0.12,
    nightFactor: 0.0,
    exposure: 1.04,
    windowEmissive: 0.14,
  },
  sunset: {
    zenith: new THREE.Color("#121D36"),
    mid: new THREE.Color("#3D3752"),
    horizon: new THREE.Color("#C7744E"),
    fog: new THREE.Color("#574350"),
    deepWater: new THREE.Color("#0A192B"),
    shallowWater: new THREE.Color("#223E56"),
    sunDir: new THREE.Vector3(0.14, 0.09, -0.98),
    sunColor: new THREE.Color("#F7B978"),
    ambientIntensity: 0.58,
    dirIntensity: 1.15,
    beamStrength: 0.42,
    nightFactor: 0.22,
    exposure: 0.98,
    windowEmissive: 0.85,
  },
  night: {
    zenith: new THREE.Color("#050B14"),
    mid: new THREE.Color("#0B1725"),
    horizon: new THREE.Color("#162E42"),
    fog: new THREE.Color("#0D1D2E"),
    deepWater: new THREE.Color("#050B14"),
    shallowWater: new THREE.Color("#0D2336"),
    sunDir: new THREE.Vector3(0.16, 0.24, -0.95),
    sunColor: new THREE.Color("#BFD8EC"),
    ambientIntensity: 0.36,
    dirIntensity: 0.55,
    beamStrength: 0.68,
    nightFactor: 1.0,
    exposure: 1.06,
    windowEmissive: 1.25,
  },
};

export default function CoastalScene3D({
  depthRef,
  timeOfDay,
  weather,
  animationsEnabled = true,
}: CoastalScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timeRef = useRef<TimeOfDay>(timeOfDay);
  const weatherRef = useRef<WeatherMode>(weather);
  const animEnabledRef = useRef<boolean>(animationsEnabled);
  const [webglUnsupported, setWebglUnsupported] = useState(false);

  useEffect(() => {
    timeRef.current = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);

  useEffect(() => {
    animEnabledRef.current = animationsEnabled;
  }, [animationsEnabled]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglUnsupported(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2("#0D1D2E", 0.01);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.2,
      500
    );
    camera.position.set(0, 4.8, 25);

    // Physically coherent lighting rig
    const hemiLight = new THREE.HemisphereLight("#8BB8D4", "#0B1725", 0.65);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight("#FFF4D8", 1.2);
    sunLight.position.set(22, 22, -48);
    scene.add(sunLight);

    // Subtle cool coastal rim fill so dark rock faces keep natural detail
    const fillLight = new THREE.DirectionalLight("#4C7899", 0.28);
    fillLight.position.set(-28, 12, 18);
    scene.add(fillLight);

    // ------------------------------------------------------------------
    // 1. LAYERED ATMOSPHERIC SKY DOME
    // ------------------------------------------------------------------
    const initAtm = ATMOSPHERE[timeRef.current];
    const skyUniforms = {
      uZenith: { value: initAtm.zenith.clone() },
      uMid: { value: initAtm.mid.clone() },
      uHorizon: { value: initAtm.horizon.clone() },
      uSunDir: { value: initAtm.sunDir.clone() },
      uSunColor: { value: initAtm.sunColor.clone() },
      uTime: { value: 0 },
      uNight: { value: initAtm.nightFactor },
      uCloudCover: { value: 0.3 },
      uLightning: { value: 0 },
      uSubmerged: { value: 0 },
      uUwTop: { value: new THREE.Color("#143E5C") },
      uUwBot: { value: new THREE.Color("#050B14") },
    };
    const skyGeo = new THREE.SphereGeometry(280, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // Generate subtle IBL environment map for physically based glass/metal/wet-rock reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 16, 12), skyMat));
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // ------------------------------------------------------------------
    // 2. MULTI-SCALE NORMAL-MAPPED 3D OCEAN
    // ------------------------------------------------------------------
    const oceanNormalMap = createOceanNormalMap(isMobile ? 128 : 256);
    const oceanUniforms = {
      uTime: { value: 0 },
      uChop: { value: 1.0 },
      uNormalMap: { value: oceanNormalMap },
      uDeepColor: { value: initAtm.deepWater.clone() },
      uShallowColor: { value: initAtm.shallowWater.clone() },
      uSkyZenith: { value: initAtm.zenith.clone() },
      uSkyHorizon: { value: initAtm.horizon.clone() },
      uSunDir: { value: initAtm.sunDir.clone() },
      uSunColor: { value: initAtm.sunColor.clone() },
      uBeamOrigin: { value: new THREE.Vector3(15.0, 14.3, -18.0) },
      uBeamDir: { value: new THREE.Vector3(-1, 0, 0) },
      uBeamStrength: { value: initAtm.beamStrength },
      uLightning: { value: 0 },
      uFogColor: { value: fog.color.clone() },
      uFogDensity: { value: fog.density },
    };
    const oceanSegs = isMobile ? 72 : 128;
    const oceanGeo = new THREE.PlaneGeometry(380, 380, oceanSegs, oceanSegs);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERT,
      fragmentShader: OCEAN_FRAG,
      uniforms: oceanUniforms,
      transparent: true,
      side: THREE.DoubleSide,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.set(0, 0, -90);
    scene.add(oceanMesh);

    // ------------------------------------------------------------------
    // 3. ARCHITECTURAL 3D LIGHTHOUSE + ROCKY HEADLAND + VOLUMETRIC BEAM
    // ------------------------------------------------------------------
    const lighthouse = buildDetailedLighthouse(isMobile);
    lighthouse.group.position.set(15.0, 0, -18.0);
    scene.add(lighthouse.group);

    // Physically collimated twin Fresnel volumetric light beams
    const beamUniforms = {
      uColor: { value: new THREE.Color("#F5E6C4") },
      uIntensity: { value: 0.24 },
      uTime: { value: 0 },
    };
    const beamMat = new THREE.ShaderMaterial({
      vertexShader: VOLUMETRIC_BEAM_VERT,
      fragmentShader: VOLUMETRIC_BEAM_FRAG,
      uniforms: beamUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    // Subtle narrow collimated cone (starts at lantern lens width, gently widens into mist)
    const beamGeo1 = new THREE.CylinderGeometry(0.38, 4.4, 46, 28, 1, true);
    beamGeo1.translate(0, -23.3, 0);
    beamGeo1.rotateZ(Math.PI / 2);
    const beamMesh1 = new THREE.Mesh(beamGeo1, beamMat);
    lighthouse.beamRig.add(beamMesh1);

    const beamGeo2 = new THREE.CylinderGeometry(0.38, 3.8, 36, 28, 1, true);
    beamGeo2.translate(0, -18.3, 0);
    beamGeo2.rotateZ(-Math.PI / 2);
    const beamMesh2 = new THREE.Mesh(beamGeo2, beamMat);
    lighthouse.beamRig.add(beamMesh2);

    // Real directional SpotLight attached to the rotating beam rig
    const beamSpot = new THREE.SpotLight("#F7E7C4", 24, 65, Math.PI / 7, 0.75, 1.4);
    beamSpot.position.set(0, 0, 0);
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(-22, -4, 0);
    lighthouse.beamRig.add(spotTarget);
    beamSpot.target = spotTarget;
    lighthouse.beamRig.add(beamSpot);

    // ------------------------------------------------------------------
    // 4. DETAILED 3D COASTAL RESEARCH SHIP
    // ------------------------------------------------------------------
    const ship = buildDetailedShip();
    ship.group.position.set(2.5, 0.1, -34);
    ship.group.scale.setScalar(0.86);
    scene.add(ship.group);

    // ------------------------------------------------------------------
    // 5. DEPTH-LAYERED 3D RAIN (Mid & Far Layers — never blocks hero text)
    // ------------------------------------------------------------------
    const rainCount = isMobile ? 550 : 1200;
    const rainPositions = new Float32Array(rainCount * 6);
    const rainSpeeds = new Float32Array(rainCount);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 72;
      const ry = Math.random() * 34;
      // Keep rain in mid-to-far coastal space (z between 10 and -45) so it adds atmospheric depth without cluttering hero text
      const rz = 10 - Math.random() * 55;
      rainPositions[i * 6] = rx;
      rainPositions[i * 6 + 1] = ry;
      rainPositions[i * 6 + 2] = rz;
      rainPositions[i * 6 + 3] = rx - 0.14;
      rainPositions[i * 6 + 4] = ry - 0.85;
      rainPositions[i * 6 + 5] = rz;
      rainSpeeds[i] = 18 + Math.random() * 14;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: "#B6D2E6",
      transparent: true,
      opacity: 0.0,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    scene.add(rainLines);

    // ------------------------------------------------------------------
    // 6. RESTRAINED CINEMATIC UNDERWATER DESCENT (y = -6 to -124)
    // ------------------------------------------------------------------
    const underwaterGroup = new THREE.Group();
    underwaterGroup.visible = false;
    scene.add(underwaterGroup);

    // Subtle underwater sun-shafts strictly below y = -3
    const rayMat = new THREE.MeshBasicMaterial({
      color: "#78C7D4",
      transparent: true,
      opacity: 0.042,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const lightShafts: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const sGeo = new THREE.ConeGeometry(4.2 + (i % 2) * 1.4, 38, 16, 1, true);
      const shaft = new THREE.Mesh(sGeo, rayMat);
      shaft.position.set(-16 + i * 6.5, -24, -10 - (i % 3) * 6);
      shaft.rotation.z = -0.12;
      underwaterGroup.add(shaft);
      lightShafts.push(shaft);
    }

    // Instanced 3D swimming fish school (Reef depth)
    const fishCount = isMobile ? 28 : 50;
    const fishGeo = new THREE.ConeGeometry(0.14, 0.65, 6);
    fishGeo.rotateZ(-Math.PI / 2);
    const fishMat = new THREE.MeshStandardMaterial({
      color: "#7AC2D4",
      roughness: 0.4,
      metalness: 0.35,
    });
    const fishInstanced = new THREE.InstancedMesh(fishGeo, fishMat, fishCount);
    const fishData = Array.from({ length: fishCount }, (_, i) => ({
      x: (Math.random() - 0.5) * 44,
      y: -12 - (i % 7) * 5.4 - Math.random() * 2.5,
      z: -6 - Math.random() * 22,
      speed: (1.4 + Math.random() * 1.8) * (i % 3 === 0 ? -1 : 1),
      phase: Math.random() * Math.PI * 2,
      scale: 0.6 + Math.random() * 0.75,
    }));
    underwaterGroup.add(fishInstanced);

    // Translucent pulsing jellyfish (Twilight depth)
    const jellyGroups: { group: THREE.Group; baseY: number; phase: number }[] = [];
    const jellyMat = new THREE.MeshPhysicalMaterial({
      color: "#78C7D4",
      emissive: "#2B7A96",
      emissiveIntensity: 0.48,
      roughness: 0.25,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const tentacleMat = new THREE.LineBasicMaterial({
      color: "#8AD2E0",
      transparent: true,
      opacity: 0.26,
    });
    for (let i = 0; i < (isMobile ? 4 : 6); i++) {
      const jg = new THREE.Group();
      const bell = new THREE.Mesh(
        new THREE.SphereGeometry(0.85 + (i % 3) * 0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        jellyMat
      );
      jg.add(bell);
      for (let tIdx = 0; tIdx < 4; tIdx++) {
        const ang = (tIdx / 4) * Math.PI * 2;
        const pts = [
          new THREE.Vector3(Math.cos(ang) * 0.4, 0, Math.sin(ang) * 0.4),
          new THREE.Vector3(Math.cos(ang) * 0.3, -1.5, Math.sin(ang) * 0.3),
          new THREE.Vector3(Math.cos(ang) * 0.45, -2.9, Math.sin(ang) * 0.45),
        ];
        jg.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), tentacleMat));
      }
      const jy = -46 - i * 7.0;
      jg.position.set(-14 + (i % 3) * 14, jy, -12 - (i % 3) * 6);
      underwaterGroup.add(jg);
      jellyGroups.push({ group: jg, baseY: jy, phase: i * 1.4 });
    }

    // Marine snow & deep bioluminescent particles
    const snowCount = isMobile ? 280 : 600;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 64;
      snowPos[i * 3 + 1] = -4 - Math.random() * 120;
      snowPos[i * 3 + 2] = 6 - Math.random() * 44;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      color: "#78C7D4",
      size: 0.16,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    underwaterGroup.add(snowPoints);

    // Abyssal seafloor terrain at y = -124
    const floorGeo = new THREE.PlaneGeometry(180, 120, 36, 24);
    floorGeo.rotateX(-Math.PI / 2);
    const fPos = floorGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      fPos.setY(i, Math.sin(fPos.getX(i) * 0.08) * 2.2 + Math.cos(fPos.getZ(i) * 0.1) * 1.6);
    }
    floorGeo.computeVertexNormals();
    const floorMesh = new THREE.Mesh(
      floorGeo,
      new THREE.MeshStandardMaterial({ color: "#060E18", roughness: 0.95 })
    );
    floorMesh.position.set(0, -124, -18);
    underwaterGroup.add(floorMesh);

    // ------------------------------------------------------------------
    // 7. ANIMATION LOOP & SMOOTH WEATHER / CAMERA TRANSITIONS
    // ------------------------------------------------------------------
    let smoothDepth = depthRef.current;
    let mouseX = 0;
    let mouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let lightningFlash = 0;
    let nextLightning = 4.2;
    const dummy = new THREE.Object3D();
    const beamDirVec = new THREE.Vector3();

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize, { passive: true });

    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const shouldAnimate = !prefersReducedMotion && animEnabledRef.current;
      if (shouldAnimate) elapsed += dt;

      smoothDepth += (depthRef.current - smoothDepth) * 0.075;
      if (shouldAnimate) {
        smoothMouseX += (mouseX - smoothMouseX) * 0.035;
        smoothMouseY += (mouseY - smoothMouseY) * 0.035;
      }
      const d = Math.max(0, Math.min(1, smoothDepth));

      const tod = timeRef.current;
      const wMode = weatherRef.current;
      const atm = ATMOSPHERE[tod];

      // Occasional distant storm lightning
      if (wMode === "storm" && shouldAnimate) {
        nextLightning -= dt;
        if (nextLightning <= 0) {
          lightningFlash = 0.85;
          nextLightning = 4.0 + Math.random() * 6.5;
        }
        lightningFlash = Math.max(0, lightningFlash - dt * 3.8);
      } else {
        lightningFlash = 0;
      }

      // Smoothly transition sky, clouds, water, and lighting
      const targetCloud = wMode === "storm" ? 0.9 : wMode === "rain" ? 0.68 : 0.3;
      const targetChop = wMode === "storm" ? 1.85 : wMode === "rain" ? 1.3 : 0.92;

      skyUniforms.uTime.value = elapsed;
      skyUniforms.uZenith.value.lerp(atm.zenith, 0.05);
      skyUniforms.uMid.value.lerp(atm.mid, 0.05);
      skyUniforms.uHorizon.value.lerp(atm.horizon, 0.05);
      skyUniforms.uSunDir.value.lerp(atm.sunDir, 0.05);
      skyUniforms.uSunColor.value.lerp(atm.sunColor, 0.05);
      skyUniforms.uNight.value += (atm.nightFactor - skyUniforms.uNight.value) * 0.05;
      skyUniforms.uCloudCover.value += (targetCloud - skyUniforms.uCloudCover.value) * 0.04;
      skyUniforms.uLightning.value = lightningFlash;

      // Slow, majestic lighthouse beam rotation (~31s per full rotation)
      const beamAngle = 0.25 + elapsed * 0.2;
      lighthouse.beamRig.rotation.y = beamAngle;
      beamDirVec.set(-Math.cos(beamAngle), 0, Math.sin(beamAngle));

      const targetBeam = atm.beamStrength * (wMode === "clear" ? 1.0 : 1.2);
      beamUniforms.uTime.value = elapsed;
      beamUniforms.uIntensity.value += (targetBeam * 0.36 - beamUniforms.uIntensity.value) * 0.06;
      lighthouse.lanternPoint.intensity = 6 + targetBeam * 18;
      beamSpot.intensity = 8 + targetBeam * 24;
      lighthouse.windowMat.emissiveIntensity +=
        (atm.windowEmissive - lighthouse.windowMat.emissiveIntensity) * 0.06;

      // Ocean shader updates
      oceanUniforms.uTime.value = elapsed;
      oceanUniforms.uChop.value += (targetChop - oceanUniforms.uChop.value) * 0.04;
      oceanUniforms.uDeepColor.value.lerp(atm.deepWater, 0.05);
      oceanUniforms.uShallowColor.value.lerp(atm.shallowWater, 0.05);
      oceanUniforms.uSkyZenith.value.lerp(atm.zenith, 0.05);
      oceanUniforms.uSkyHorizon.value.lerp(atm.horizon, 0.05);
      oceanUniforms.uSunDir.value.lerp(atm.sunDir, 0.05);
      oceanUniforms.uSunColor.value.lerp(atm.sunColor, 0.05);
      oceanUniforms.uBeamDir.value.copy(beamDirVec);
      oceanUniforms.uBeamStrength.value = targetBeam;
      oceanUniforms.uLightning.value = lightningFlash;

      // Coherent scene lighting
      const stormDim = wMode === "storm" ? 0.56 : wMode === "rain" ? 0.78 : 1.0;
      hemiLight.intensity = atm.ambientIntensity * stormDim + lightningFlash * 0.9;
      sunLight.intensity = atm.dirIntensity * stormDim + lightningFlash * 1.6;
      sunLight.color.copy(atm.sunColor);
      renderer.toneMappingExposure += (atm.exposure - renderer.toneMappingExposure) * 0.05;

      // Subtle ship bobbing & slow drift across the middle distance
      ship.group.position.x = 2.0 + Math.sin(elapsed * 0.035) * 4.5;
      ship.group.position.y = 0.05 + Math.sin(elapsed * 1.15) * 0.18 * oceanUniforms.uChop.value;
      ship.group.rotation.z = Math.sin(elapsed * 0.95) * 0.032 * oceanUniforms.uChop.value;
      ship.group.rotation.x = Math.cos(elapsed * 0.85) * 0.022 * oceanUniforms.uChop.value;

      // Restrained cinematic camera: subtle parallax at shore -> smooth dive into the sea
      const diveT = Math.min(1, d / 0.16);
      const uwDepth = Math.max(0, (d - 0.14) / 0.86);

      const camZ = 25 - Math.pow(diveT, 1.35) * 27;
      const camY =
        d < 0.16
          ? 4.8 - Math.pow(diveT, 1.45) * 10.8
          : -6.0 - uwDepth * 108.0;

      camera.position.set(
        smoothMouseX * (d < 0.16 ? 1.6 : 2.4),
        camY - smoothMouseY * 0.55,
        camZ
      );

      const lookY =
        d < 0.16
          ? 3.2 - Math.pow(diveT, 1.3) * 12.2
          : camY - 3.2;
      camera.lookAt(smoothMouseX * 0.8, lookY, camZ - 36);

      skyMesh.position.copy(camera.position);

      // Smooth fog & sky-to-abyss underwater transition
      const isSubmerged = camera.position.y < -0.25;
      skyUniforms.uSubmerged.value += ((isSubmerged ? 1.0 : 0.0) - skyUniforms.uSubmerged.value) * 0.14;
      skyUniforms.uUwTop.value.copy(
        new THREE.Color("#143B56").lerp(new THREE.Color("#06111F"), Math.min(1, uwDepth * 1.3))
      );
      skyUniforms.uUwBot.value.copy(
        new THREE.Color("#091E30").lerp(new THREE.Color("#03070E"), Math.min(1, uwDepth * 1.2))
      );
      underwaterGroup.visible = d > 0.08;

      if (isSubmerged) {
        const deepFog = new THREE.Color("#0B263B").lerp(new THREE.Color("#050B14"), Math.min(1, uwDepth * 1.3));
        fog.color.lerp(deepFog, 0.12);
        fog.density += (0.022 + uwDepth * 0.015 - fog.density) * 0.1;
      } else {
        const surfFog = atm.fog.clone().multiplyScalar(wMode === "storm" ? 0.58 : wMode === "rain" ? 0.8 : 1.0);
        fog.color.lerp(surfFog, 0.06);
        const targetDens = wMode === "storm" ? 0.0145 : wMode === "rain" ? 0.0115 : 0.0078;
        fog.density += (targetDens - fog.density) * 0.06;
      }
      oceanUniforms.uFogColor.value.copy(fog.color);
      oceanUniforms.uFogDensity.value = fog.density;

      // Depth-layered rain animation (strictly above water)
      const wantRain = !isSubmerged && (wMode === "rain" || wMode === "storm");
      rainMat.opacity += ((wantRain ? (wMode === "storm" ? 0.34 : 0.2) : 0) - rainMat.opacity) * 0.06;
      if (rainMat.opacity > 0.01 && shouldAnimate) {
        const posArr = rainGeo.attributes.position.array as Float32Array;
        const wind = wMode === "storm" ? -0.36 : -0.15;
        for (let i = 0; i < rainCount; i++) {
          const sp = rainSpeeds[i] * dt * (wMode === "storm" ? 1.35 : 1.0);
          posArr[i * 6 + 1] -= sp;
          posArr[i * 6 + 4] -= sp;
          posArr[i * 6] += wind * sp * 0.18;
          posArr[i * 6 + 3] += wind * sp * 0.18;
          if (posArr[i * 6 + 1] < 0) {
            const nx = (Math.random() - 0.5) * 72;
            const ny = 28 + Math.random() * 8;
            posArr[i * 6] = nx;
            posArr[i * 6 + 1] = ny;
            posArr[i * 6 + 3] = nx + wind;
            posArr[i * 6 + 4] = ny - 0.9;
          }
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      // Underwater life animation
      if (underwaterGroup.visible) {
        for (let i = 0; i < fishCount; i++) {
          const f = fishData[i];
          if (shouldAnimate) {
            f.x += f.speed * dt;
            if (f.x > 24) f.x = -24;
            if (f.x < -24) f.x = 24;
          }
          dummy.position.set(f.x, f.y + Math.sin(elapsed * 1.8 + f.phase) * 0.35, f.z);
          dummy.rotation.set(0, f.speed > 0 ? 0 : Math.PI, Math.sin(elapsed * 5 + f.phase) * 0.06);
          dummy.scale.setScalar(f.scale);
          dummy.updateMatrix();
          fishInstanced.setMatrixAt(i, dummy.matrix);
        }
        fishInstanced.instanceMatrix.needsUpdate = true;

        jellyGroups.forEach((j) => {
          const pulse = Math.sin(elapsed * 1.6 + j.phase);
          j.group.position.y = j.baseY + Math.sin(elapsed * 0.8 + j.phase) * 0.9;
          j.group.scale.set(1 + pulse * 0.1, 1 - pulse * 0.08, 1 + pulse * 0.1);
        });

        lightShafts.forEach((s, idx) => {
          s.rotation.z = -0.12 + Math.sin(elapsed * 0.35 + idx) * 0.03;
        });

        if (shouldAnimate) {
          const sArr = snowGeo.attributes.position.array as Float32Array;
          for (let i = 0; i < snowCount; i++) {
            sArr[i * 3 + 1] += dt * (d < 0.25 ? 1.8 : 0.35);
            if (sArr[i * 3 + 1] > -3.5) sArr[i * 3 + 1] = -124;
          }
          snowGeo.attributes.position.needsUpdate = true;
        }
      }

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", onResize);
      oceanNormalMap.dispose();
      oceanGeo.dispose();
      oceanMat.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      beamGeo1.dispose();
      beamGeo2.dispose();
      beamMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      fishGeo.dispose();
      fishMat.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      floorGeo.dispose();
      envRT.dispose();
      lighthouse.dispose();
      ship.dispose();
      renderer.dispose();
    };
  }, [depthRef]);

  if (webglUnsupported) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none bg-gradient-to-b from-[#0B1725] via-[#142B3D] to-[#050B14]"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 w-screen h-screen z-0 pointer-events-none overflow-hidden"
    />
  );
}
