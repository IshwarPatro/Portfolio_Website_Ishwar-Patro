"use client";

import React, { useEffect, useRef } from "react";

interface RealisticBlackHoleWebGLProps {
  /** 0.0 (wide Gargantua view) -> 1.0 (zoomed deep into space) */
  zoomProgress?: number;
  /** Optional ref for 60fps scroll-driven zoom without React re-renders */
  zoomRef?: React.MutableRefObject<number>;
  className?: string;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

// Photorealistic Interstellar / Gargantua Relativistic Black Hole
// True pitch-black deep space sky + pinpoint natural stars + molten orange/gold/white plasma disk
const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_zoom;
  uniform vec2 u_mouse;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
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

  mat2 rot2(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c);
  }

  // True realistic deep-black night sky with pinpoint multi-temperature stars & subtle Milky Way dust
  vec3 sampleRealSpace(vec3 dir, float time) {
    vec2 uv = vec2(atan(dir.z, dir.x), asin(clamp(dir.y, -1.0, 1.0)));

    // Pitch-black cosmic void (#020306) with ultra-subtle galactic dust band
    vec3 col = vec3(0.008, 0.010, 0.016);
    float band = exp(-abs(dir.y * 2.2 + dir.x * 0.6) * 2.8);
    float dust = fbm(uv * 3.5);
    col += vec3(0.025, 0.028, 0.042) * band * dust * 0.7;

    // Layer 1: Dense faint pinpoint stars
    vec2 g1 = floor(uv * 160.0);
    vec2 f1 = fract(uv * 160.0) - 0.5;
    float r1 = hash(g1);
    if (r1 > 0.968) {
      vec2 jitter = (vec2(hash(g1 + 1.1), hash(g1 + 2.7)) - 0.5) * 0.55;
      float d = length(f1 - jitter);
      float twinkle = 0.78 + 0.22 * sin(time * 2.0 + r1 * 100.0);
      float star = exp(-d * 26.0) * twinkle;
      // Natural stellar temperatures: blue-white, pure white, pale gold
      float temp = fract(r1 * 53.7);
      vec3 starCol = temp < 0.35
        ? vec3(0.76, 0.86, 1.0)
        : temp < 0.78
        ? vec3(0.98, 0.98, 1.0)
        : vec3(1.0, 0.88, 0.72);
      col += starCol * star * 1.1;
    }

    // Layer 2: Crisp brighter stars with subtle natural diffraction glow
    vec2 g2 = floor(uv * 58.0 + 31.4);
    vec2 f2 = fract(uv * 58.0 + 31.4) - 0.5;
    float r2 = hash(g2);
    if (r2 > 0.984) {
      vec2 jitter = (vec2(hash(g2 + 4.3), hash(g2 + 7.9)) - 0.5) * 0.45;
      float d = length(f2 - jitter);
      float twinkle = 0.85 + 0.15 * sin(time * 1.4 + r2 * 80.0);
      float core = exp(-d * 30.0);
      float halo = exp(-d * 9.0) * 0.22;
      float temp = fract(r2 * 37.1);
      vec3 starCol = temp < 0.4 ? vec3(0.82, 0.90, 1.0) : vec3(1.0, 0.93, 0.82);
      col += starCol * (core * 1.4 + halo) * twinkle;
    }

    return col;
  }

  // Real Blackbody Plasma Accretion Disk: deep burnt crimson-orange -> molten amber -> incandescent white-gold
  vec4 sampleAccretionDisk(vec3 hitPos, float time, float RS) {
    float r = length(hitPos.xz);
    if (r < RS * 1.38 || r > 6.2) return vec4(0.0);

    float innerFade = smoothstep(RS * 1.38, RS * 1.72, r);
    float outerFade = smoothstep(6.2, 2.1, r);
    float envelope = innerFade * outerFade;

    float angle = atan(hitPos.z, hitPos.x);
    float spin = time * (0.34 + 1.25 / (r + 0.25));

    // Seamless polar swirling plasma filaments
    vec2 swirlP = vec2(cos(angle - spin), sin(angle - spin)) * r;
    float n1 = fbm(swirlP * 1.25 + vec2(r * 0.7, 0.0));
    float n2 = fbm(swirlP * 2.8 - vec2(0.0, time * 0.18));
    float fineRings = 0.62 + 0.38 * sin(r * 9.0 - n1 * 5.2);
    float filaments = smoothstep(0.14, 0.9, (n1 * 0.58 + n2 * 0.42) * fineRings);

    // Relativistic Doppler beaming (left approaching side hotter & brighter, right receding side deeper amber)
    float doppler = 0.58 + 0.68 * clamp(-hitPos.x / (r + 0.01), -1.0, 1.0);

    // Blackbody temperature ramp: deep ember -> molten orange -> solar gold -> white-hot inner rim
    float heat = clamp(1.0 - (r - RS * 1.4) / 4.2, 0.0, 1.0);
    vec3 colOuter = vec3(0.45, 0.11, 0.02);   // Deep burnt ember
    vec3 colMid   = vec3(0.95, 0.44, 0.08);   // Molten solar orange
    vec3 colGold  = vec3(1.00, 0.78, 0.38);   // Incandescent gold
    vec3 colHot   = vec3(1.00, 0.96, 0.88);   // White-hot plasma

    vec3 col = mix(colOuter, colMid, smoothstep(0.0, 0.42, heat));
    col = mix(col, colGold, smoothstep(0.38, 0.78, heat));
    col = mix(col, colHot, smoothstep(0.72, 1.0, heat) * clamp(doppler, 0.4, 1.2));

    // Blazing hot inner photon-edge rim
    float innerRim = exp(-abs(r - RS * 1.66) * 6.0) * 1.1;
    col += colHot * innerRim * doppler;

    float alpha = clamp(envelope * (0.28 + 0.88 * filaments), 0.0, 0.98);
    return vec4(col * (0.75 + 0.95 * filaments) * doppler, alpha);
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / u_resolution.y;

    // Smooth camera zoom from wide Gargantua framing -> diving through event horizon into deep space
    float zDist = mix(11.4, 2.8, clamp(u_zoom * 1.15, 0.0, 1.0));
    vec3 ro = vec3(u_mouse.x * 0.48, 1.15 + u_mouse.y * 0.28 - u_zoom * 0.45, zDist);
    vec3 target = vec3(0.0, -0.02, 0.0);

    vec3 fwd = normalize(target - ro);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
    vec3 up = cross(fwd, right);

    float fov = mix(1.42, 1.02, u_zoom);
    vec3 rd = normalize(fwd * fov + right * uv.x + up * uv.y);

    float diskTilt = 0.13;
    const float RS = 1.04;

    vec3 pos = ro;
    vec3 dir = rd;
    vec3 accCol = vec3(0.0);
    float accAlpha = 0.0;
    float minR = 999.0;
    bool hitHorizon = false;

    for (int i = 0; i < 115; i++) {
      float r = length(pos);
      minR = min(minR, r);

      if (r < RS) {
        hitHorizon = true;
        break;
      }
      if (r > 26.0) {
        break;
      }

      float bend = 1.62 / (r * r + 0.035);
      vec3 gravity = -normalize(pos) * bend;

      float stepSize = clamp(r * 0.082, 0.038, 0.44);
      vec3 nextDir = normalize(dir + gravity * stepSize);
      vec3 nextPos = pos + nextDir * stepSize;

      vec3 pT = pos;
      pT.xy = rot2(diskTilt) * pT.xy;
      vec3 npT = nextPos;
      npT.xy = rot2(diskTilt) * npT.xy;

      if ((pT.y > 0.0 && npT.y <= 0.0) || (pT.y < 0.0 && npT.y >= 0.0)) {
        float tHit = abs(pT.y) / (abs(pT.y - npT.y) + 0.0001);
        vec3 hitP = mix(pT, npT, tHit);
        vec4 disk = sampleAccretionDisk(hitP, u_time, RS);
        if (disk.a > 0.001) {
          accCol += (1.0 - accAlpha) * disk.rgb * disk.a;
          accAlpha += (1.0 - accAlpha) * disk.a;
        }
      }

      pos = nextPos;
      dir = nextDir;
    }

    // Pure pitch-black shadow inside event horizon; realistic night sky outside
    vec3 bg = hitHorizon ? vec3(0.0) : sampleRealSpace(dir, u_time);

    // Thin incandescent white-gold photon ring right at the shadow boundary
    float photonRing = exp(-abs(minR - RS * 1.06) * 26.0) * 1.15;
    float warmScatter = exp(-max(0.0, minR - RS) * 2.2) * 0.14;
    vec3 ringGlow = vec3(1.0, 0.90, 0.72) * photonRing * (hitHorizon ? 0.15 : 1.0)
                  + vec3(0.95, 0.45, 0.10) * warmScatter;

    vec3 finalCol = bg * (1.0 - accAlpha * 0.94) + accCol + ringGlow;

    // ACES-like filmic tone mapping for photorealistic bright plasma & deep blacks
    finalCol = (finalCol * (2.51 * finalCol + 0.03)) / (finalCol * (2.43 * finalCol + 0.59) + 0.14);
    finalCol = clamp(finalCol, 0.0, 1.0);

    // As user scrolls deep past the event horizon (u_zoom > 0.42), gently settle into Void Black / Obsidian deep space
    float deepFade = smoothstep(0.35, 0.92, u_zoom);
    vec3 deepSpace = mix(vec3(0.020, 0.024, 0.035), sampleRealSpace(rd, u_time), 0.75);
    finalCol = mix(finalCol, deepSpace, deepFade * 0.78);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

export default function RealisticBlackHoleWebGL({
  zoomProgress = 0,
  zoomRef,
  className = "",
}: RealisticBlackHoleWebGLProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const zoomTargetRef = useRef(zoomProgress);

  useEffect(() => {
    zoomTargetRef.current = zoomProgress;
  }, [zoomProgress]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: true, powerPreference: "high-performance" });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn("Shader compile error:", gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(prog, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_resolution");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uZoom = gl.getUniformLocation(prog, "u_zoom");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let mouseX = 0;
    let mouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let smoothZoom = zoomTargetRef.current;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    let animId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const elapsed = prefersReducedMotion ? 0 : (now - start) / 1000;
      const desiredZoom = zoomRef ? zoomRef.current : zoomTargetRef.current;
      smoothZoom += (desiredZoom - smoothZoom) * 0.065;
      smoothMouseX += (mouseX - smoothMouseX) * 0.045;
      smoothMouseY += (mouseY - smoothMouseY) * 0.045;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uZoom, smoothZoom);
      gl.uniform2f(uMouse, smoothMouseX, smoothMouseY);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, []);

  return <canvas ref={canvasRef} className={`block w-full h-full ${className}`} />;
}
