"use client";

import React, { useEffect, useRef, useState } from "react";

export type TimeOfDay = "day" | "sunset" | "night";
export type WeatherMode = "clear" | "rain" | "storm";

interface ComicDioramaEngineProps {
  depthRef: React.MutableRefObject<number>;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
}

const CHAPTERS = [
  { id: "outpost", src: "/diorama/01-outpost.jpg", label: "CH. 01 · COASTAL OUTPOST" },
  { id: "reef", src: "/diorama/02-reef.jpg", label: "CH. 02 · CORAL REEF STATION" },
  { id: "submersible", src: "/diorama/03-submersible.jpg", label: "CH. 03 · DEEP TRENCH DESCENT" },
  { id: "wreck", src: "/diorama/04-abyss-wreck.jpg", label: "CH. 04 · ABYSSAL WRECKAGE" },
] as const;

const VERT_SRC = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

// 60fps Living Hand-Drawn Comic-Book Shader:
// - Cover-fits 16:9 full-bleed illustrations cleanly to any viewport aspect ratio
// - Applies real-time rolling ocean wave UV displacement on Chapter 1's water
// - Applies real-time liquid underwater current refraction & caustic shimmer on Chapters 2-4
// - Adds live rotating lighthouse beam glow (Ch 1), pulsing headlights (Ch 3), flickering console (Ch 4)
// - Performs smooth comic-book zoom-in / zoom-out + organic ripple dissolve between chapters
const FRAG_SRC = `
  precision highp float;

  uniform sampler2D uTex0;
  uniform sampler2D uTex1;
  uniform sampler2D uTex2;
  uniform sampler2D uTex3;

  uniform float uTime;
  uniform float uDepth;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  uniform float uDayFactor;    // 1.0 = day, 0.0 = night
  uniform float uSunsetFactor; // 1.0 = sunset
  uniform float uStormFactor;  // 0.0 clear, 0.5 rain, 1.0 storm
  uniform float uLightning;

  varying vec2 vUv;

  float clamp01(float x) { return clamp(x, 0.0, 1.0); }

  // Aspect-ratio preserving cover UV with zoom & pan around an anchor point
  vec2 coverZoomUv(vec2 uv, float zoom, vec2 anchor, vec2 pan) {
    float viewAspect = uRes.x / max(uRes.y, 1.0);
    float imgAspect = 16.0 / 9.0;
    vec2 cov = uv;
    if (viewAspect > imgAspect) {
      float s = imgAspect / viewAspect;
      cov.y = (cov.y - 0.5) * s + 0.5;
    } else {
      float s = viewAspect / imgAspect;
      cov.x = (cov.x - 0.5) * s + 0.5;
    }
    vec2 zUv = (cov - anchor) / zoom + anchor + pan;
    return clamp(zUv, vec2(0.002), vec2(0.998));
  }

  // Sample Chapter 1 (Outpost) with live rolling ocean waves & sweeping lighthouse beam
  vec3 sampleOutpost(vec2 uv, float zoom, vec2 pan) {
    vec2 p = coverZoomUv(uv, zoom, vec2(0.58, 0.36), pan);
    // Live ocean wave ripple strictly below horizon line (p.y < 0.42 in GLSL bottom-up UVs)
    float waterMask = smoothstep(0.44, 0.34, p.y);
    float chop = 1.0 + uStormFactor * 0.9;
    float wx = sin(p.y * 46.0 - uTime * 2.1 + p.x * 8.0) * 0.0038 * chop
             + cos(p.y * 82.0 + uTime * 2.8 - p.x * 14.0) * 0.0018 * chop;
    float wy = sin(p.x * 26.0 + uTime * 1.6) * 0.0016 * chop;
    vec2 wp = clamp(p + vec2(wx, wy) * waterMask, vec2(0.002), vec2(0.998));

    vec3 col = texture2D(uTex0, wp).rgb;

    // Live subtle sweeping lighthouse beam from lantern room (~0.686, 0.842)
    vec2 lantern = vec2(0.686, 0.842);
    vec2 dL = p - lantern;
    float dist = length(dL);
    float sweepAng = 3.05 + sin(uTime * 0.55) * 0.28; // gently sweeps left across twilight sky
    vec2 beamDir = vec2(cos(sweepAng), sin(sweepAng));
    float align = max(dot(normalize(dL + vec2(0.0001)), beamDir), 0.0);
    float beam = pow(align, 14.0) * exp(-dist * 2.4) * (0.28 + (1.0 - uDayFactor) * 0.22);
    float halo = exp(-dist * 11.0) * (0.16 + 0.05 * sin(uTime * 2.4));
    col += vec3(1.0, 0.9, 0.65) * (beam + halo);

    // Subtle moonlight / sun shimmer on rolling water ripples
    float glint = pow(max(sin(p.x * 65.0 + uTime * 2.4) * cos(p.y * 90.0 - uTime * 1.9), 0.0), 8.0);
    col += vec3(0.65, 0.85, 0.92) * glint * waterMask * 0.09;

    return col;
  }

  // Sample Chapter 2 (Reef) with liquid underwater current sway & shimmering sunlit caustics
  vec3 sampleReef(vec2 uv, float zoom, vec2 pan) {
    vec2 p = coverZoomUv(uv, zoom, vec2(0.62, 0.45), pan);
    float swayX = sin(p.y * 14.0 + uTime * 1.35) * 0.0032 + cos(p.x * 10.0 - uTime * 0.9) * 0.0014;
    float swayY = cos(p.x * 12.0 + uTime * 1.1) * 0.0022;
    vec2 wp = clamp(p + vec2(swayX, swayY), vec2(0.002), vec2(0.998));

    vec3 col = texture2D(uTex1, wp).rgb;

    // Animated sunlit underwater caustic rays streaming from top-left
    float ray = pow(max(sin((p.x * 1.15 - p.y * 0.45) * 16.0 + uTime * 0.7), 0.0), 3.0)
              * smoothstep(0.15, 0.95, p.y) * 0.09;
    col += vec3(0.48, 0.86, 0.92) * ray;
    return col;
  }

  // Sample Chapter 3 (Submersible) with gentle current sway & pulsing twin headlight beams
  vec3 sampleSub(vec2 uv, float zoom, vec2 pan) {
    vec2 p = coverZoomUv(uv, zoom, vec2(0.64, 0.52), pan);
    float swayX = sin(p.y * 12.0 + uTime * 1.1) * 0.0025;
    float swayY = cos(p.x * 11.0 - uTime * 0.95) * 0.002;
    vec2 wp = clamp(p + vec2(swayX, swayY), vec2(0.002), vec2(0.998));

    vec3 col = texture2D(uTex2, wp).rgb;

    // Gentle living pulse on submersible nose lamp & glowing jellyfish
    float pulse = 0.05 * sin(uTime * 2.2);
    float noseGlow = exp(-length(p - vec2(0.64, 0.52)) * 5.2) * (0.1 + pulse);
    float jellyGlow = exp(-length(p - vec2(0.50, 0.25)) * 7.0) * (0.12 + 0.06 * sin(uTime * 1.9));
    col += vec3(1.0, 0.88, 0.62) * noseGlow + vec3(0.35, 0.88, 0.98) * jellyGlow;
    return col;
  }

  // Sample Chapter 4 (Abyssal Wreck) with subtle deep-sea drift & flickering emergency console glow
  vec3 sampleWreck(vec2 uv, float zoom, vec2 pan) {
    vec2 p = coverZoomUv(uv, zoom, vec2(0.66, 0.44), pan);
    float sway = sin(p.y * 10.0 + uTime * 0.8) * 0.0018;
    vec2 wp = clamp(p + vec2(sway, 0.0), vec2(0.002), vec2(0.998));

    vec3 col = texture2D(uTex3, wp).rgb;

    // Subtle flickering cyan-amber emergency console light inside open submarine hatch (~0.76, 0.40)
    float flicker = 0.72 + 0.28 * sin(uTime * 5.5) * cos(uTime * 13.0);
    float consoleGlow = exp(-length(p - vec2(0.76, 0.40)) * 7.5) * 0.16 * flicker;
    col += vec3(0.45, 0.92, 0.96) * consoleGlow;
    return col;
  }

  void main() {
    float d = clamp01(uDepth);
    vec2 mousePan = uMouse * vec2(0.014, -0.01);
    float breath = sin(uTime * 0.45) * 0.008;

    // Smooth comic-book zoom-in / zoom-out transitions across all 4 full-bleed chapters
    float t01 = smoothstep(0.18, 0.28, d);
    float t12 = smoothstep(0.46, 0.56, d);
    float t23 = smoothstep(0.72, 0.82, d);

    // Organic liquid ripple distortion during chapter transitions
    float transWave = sin(vUv.y * 22.0 + uTime * 3.0) * 0.006;

    vec3 col = vec3(0.02, 0.043, 0.078);

    if (d < 0.30) {
      float z0 = 1.02 + smoothstep(0.02, 0.27, d) * 0.36 + breath;
      vec3 c0 = sampleOutpost(vUv, z0, mousePan + vec2(0.0, smoothstep(0.02, 0.27, d) * -0.04));
      if (t01 > 0.001) {
        float z1 = 1.02 + (1.0 - smoothstep(0.18, 0.34, d)) * 0.26 + breath;
        vec3 c1 = sampleReef(vUv + vec2(transWave * (1.0 - t01), 0.0), z1, mousePan);
        col = mix(c0, c1, t01);
      } else {
        col = c0;
      }
    } else if (d < 0.58) {
      float zOut1 = 1.0 - smoothstep(0.18, 0.34, d);
      float zIn1 = smoothstep(0.42, 0.56, d);
      float z1 = 1.02 + zOut1 * 0.26 + zIn1 * 0.32 + breath;
      vec3 c1 = sampleReef(vUv, z1, mousePan);
      if (t12 > 0.001) {
        float z2 = 1.02 + (1.0 - smoothstep(0.46, 0.62, d)) * 0.26 + breath;
        vec3 c2 = sampleSub(vUv + vec2(transWave * (1.0 - t12), 0.0), z2, mousePan);
        col = mix(c1, c2, t12);
      } else {
        col = c1;
      }
    } else if (d < 0.84) {
      float zOut2 = 1.0 - smoothstep(0.46, 0.62, d);
      float zIn2 = smoothstep(0.68, 0.82, d);
      float z2 = 1.02 + zOut2 * 0.26 + zIn2 * 0.32 + breath;
      vec3 c2 = sampleSub(vUv, z2, mousePan);
      if (t23 > 0.001) {
        float z3 = 1.02 + (1.0 - smoothstep(0.72, 0.94, d)) * 0.24 + breath;
        vec3 c3 = sampleWreck(vUv + vec2(transWave * (1.0 - t23), 0.0), z3, mousePan);
        col = mix(c2, c3, t23);
      } else {
        col = c2;
      }
    } else {
      float zOut3 = 1.0 - smoothstep(0.72, 0.94, d);
      float z3 = 1.02 + zOut3 * 0.24 + breath;
      col = sampleWreck(vUv, z3, mousePan);
    }

    // Live Bangalore Day / Sunset / Night & Weather atmospheric color grade
    float surfaceWeight = 1.0 - t01;
    // Day brightens slightly; Sunset adds warm golden-amber; Storm cools & darkens
    col *= mix(1.0, 1.12, uDayFactor * surfaceWeight);
    col = mix(col, col * vec3(1.14, 0.98, 0.88), uSunsetFactor * surfaceWeight);
    col *= mix(1.0, 0.72, uStormFactor * surfaceWeight);
    col += vec3(0.65, 0.8, 0.98) * uLightning * surfaceWeight * 0.35;

    // Subtle left editorial readability gradient so warm-ivory typography always reads cleanly
    float leftScrim = smoothstep(0.68, 0.0, vUv.x) * 0.56;
    col = mix(col, vec3(0.02, 0.043, 0.078), leftScrim);

    // Subtle top/bottom vignette
    float edgeVignette = smoothstep(0.84, 1.0, vUv.y) * 0.3 + smoothstep(0.16, 0.0, vUv.y) * 0.35;
    col = mix(col, vec3(0.02, 0.043, 0.078), edgeVignette);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export default function ComicDioramaEngine({
  depthRef,
  timeOfDay,
  weather,
}: ComicDioramaEngineProps) {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef<TimeOfDay>(timeOfDay);
  const weatherRef = useRef<WeatherMode>(weather);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [webglFallback, setWebglFallback] = useState(false);

  useEffect(() => {
    timeRef.current = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    weatherRef.current = weather;
  }, [weather]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const glCanvas = glCanvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    if (!glCanvas || !fxCanvas) return;

    const gl = glCanvas.getContext("webgl", { alpha: false, antialias: false });
    const fxCtx = fxCanvas.getContext("2d");

    if (!gl) {
      setWebglFallback(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setWebglFallback(true);
      return;
    }

    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setWebglFallback(true);
      return;
    }
    gl.useProgram(prog);

    // Full-screen quad
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    // Load all 4 full-bleed comic illustrations into GPU textures
    const textures: WebGLTexture[] = CHAPTERS.map((ch, idx) => {
      const tex = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + idx);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      // 1x1 abyssal navy placeholder until image finishes loading
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([5, 11, 20, 255])
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      const img = new Image();
      img.onload = () => {
        gl.activeTexture(gl.TEXTURE0 + idx);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      };
      img.src = ch.src;
      return tex;
    });

    gl.uniform1i(gl.getUniformLocation(prog, "uTex0"), 0);
    gl.uniform1i(gl.getUniformLocation(prog, "uTex1"), 1);
    gl.uniform1i(gl.getUniformLocation(prog, "uTex2"), 2);
    gl.uniform1i(gl.getUniformLocation(prog, "uTex3"), 3);

    const uTime = gl.getUniformLocation(prog, "uTime");
    const uDepth = gl.getUniformLocation(prog, "uDepth");
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uMouse = gl.getUniformLocation(prog, "uMouse");
    const uDayFactor = gl.getUniformLocation(prog, "uDayFactor");
    const uSunsetFactor = gl.getUniformLocation(prog, "uSunsetFactor");
    const uStormFactor = gl.getUniformLocation(prog, "uStormFactor");
    const uLightning = gl.getUniformLocation(prog, "uLightning");

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      glCanvas.width = Math.floor(width * dpr);
      glCanvas.height = Math.floor(height * dpr);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);

      if (fxCtx) {
        fxCanvas.width = Math.floor(width * dpr);
        fxCanvas.height = Math.floor(height * dpr);
        fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    // Inked rain & underwater spores
    const raindrops = Array.from({ length: width < 768 ? 50 : 115 }, () => ({
      x: Math.random() * 1.2,
      y: Math.random(),
      len: 14 + Math.random() * 18,
      speed: 0.72 + Math.random() * 0.52,
    }));

    const motes = Array.from({ length: width < 768 ? 24 : 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.0 + Math.random() * 2.2,
      speedY: 0.008 + Math.random() * 0.015,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.16 + Math.random() * 0.34,
    }));

    let smoothDepth = depthRef.current;
    let mouseX = 0;
    let mouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let curDay = timeRef.current === "day" ? 1 : 0;
    let curSunset = timeRef.current === "sunset" ? 1 : 0;
    let curStorm = weatherRef.current === "storm" ? 1 : weatherRef.current === "rain" ? 0.5 : 0;
    let lightningFlash = 0;
    let nextLightning = 4.2;
    let lastIdx = 0;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / width - 0.5) * 2;
      mouseY = (e.clientY / height - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!reduced) elapsed += dt;

      smoothDepth += (depthRef.current - smoothDepth) * 0.08;
      if (!reduced) {
        smoothMouseX += (mouseX - smoothMouseX) * 0.04;
        smoothMouseY += (mouseY - smoothMouseY) * 0.04;
      }
      const d = Math.max(0, Math.min(1, smoothDepth));

      const chIdx = d < 0.24 ? 0 : d < 0.52 ? 1 : d < 0.78 ? 2 : 3;
      if (chIdx !== lastIdx) {
        lastIdx = chIdx;
        setActiveChapterIdx(chIdx);
      }

      const tod = timeRef.current;
      const wMode = weatherRef.current;
      curDay += ((tod === "day" ? 1 : 0) - curDay) * 0.06;
      curSunset += ((tod === "sunset" ? 1 : 0) - curSunset) * 0.06;
      curStorm += ((wMode === "storm" ? 1 : wMode === "rain" ? 0.5 : 0) - curStorm) * 0.06;

      if (wMode === "storm" && d < 0.25 && !reduced) {
        nextLightning -= dt;
        if (nextLightning <= 0) {
          lightningFlash = 1.0;
          nextLightning = 4.2 + Math.random() * 5.8;
        }
        lightningFlash = Math.max(0, lightningFlash - dt * 3.0);
      } else {
        lightningFlash = 0;
      }

      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uDepth, d);
      gl.uniform2f(uRes, width, height);
      gl.uniform2f(uMouse, smoothMouseX, smoothMouseY);
      gl.uniform1f(uDayFactor, curDay);
      gl.uniform1f(uSunsetFactor, curSunset);
      gl.uniform1f(uStormFactor, curStorm);
      gl.uniform1f(uLightning, lightningFlash);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // Inked rain & floating bubbles/spores
      if (fxCtx) {
        fxCtx.clearRect(0, 0, width, height);
        const surfOp = Math.max(0, Math.min(1, 1 - (d - 0.16) / 0.12));

        if ((wMode === "rain" || wMode === "storm") && surfOp > 0.05) {
          const slant = wMode === "storm" ? -5.0 : -2.2;
          const count = wMode === "storm" ? raindrops.length : Math.floor(raindrops.length * 0.55);
          fxCtx.strokeStyle = `rgba(235, 240, 245, ${(wMode === "storm" ? 0.3 : 0.2) * surfOp})`;
          fxCtx.lineWidth = 1.1;
          fxCtx.beginPath();
          for (let i = 0; i < count; i++) {
            const r = raindrops[i];
            if (!reduced) {
              r.y += r.speed * dt * (wMode === "storm" ? 1.35 : 1.0);
              r.x += slant * 0.003 * dt * 60;
              if (r.y > 1.06) {
                r.y = -0.06;
                r.x = Math.random() * 1.25;
              }
            }
            const rx = r.x * width;
            const ry = r.y * height;
            fxCtx.moveTo(rx, ry);
            fxCtx.lineTo(rx + slant, ry + r.len);
          }
          fxCtx.stroke();
        }

        if (d > 0.18) {
          const vis = Math.min(1, (d - 0.18) / 0.12);
          for (let i = 0; i < motes.length; i++) {
            const m = motes[i];
            if (!reduced) {
              m.y -= m.speedY * dt;
              if (m.y < -0.04) {
                m.y = 1.04;
                m.x = Math.random();
              }
            }
            const mx = m.x * width + Math.sin(elapsed * 0.8 + m.phase) * 14;
            const my = m.y * height;
            const tw = 0.55 + 0.45 * Math.sin(elapsed * 1.8 + m.phase);
            if (d < 0.55) {
              fxCtx.strokeStyle = `rgba(207, 234, 224, ${m.alpha * tw * vis})`;
              fxCtx.lineWidth = 1;
              fxCtx.beginPath();
              fxCtx.arc(mx, my, m.r, 0, Math.PI * 2);
              fxCtx.stroke();
            } else {
              fxCtx.fillStyle = `rgba(131, 215, 234, ${m.alpha * tw * vis})`;
              fxCtx.beginPath();
              fxCtx.arc(mx, my, m.r * 0.9, 0, Math.PI * 2);
              fxCtx.fill();
            }
          }
        }
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [depthRef]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#050B14]"
    >
      {webglFallback ? (
        <img
          src={CHAPTERS[activeChapterIdx].src}
          alt=""
          className="w-full h-full object-cover object-center opacity-80"
        />
      ) : (
        <canvas ref={glCanvasRef} className="absolute inset-0 w-full h-full block" />
      )}

      {/* Subtle Comic-Book Outer Ink Frame Border (desktop) */}
      <div className="hidden lg:block absolute inset-4 rounded-xl border border-[#F2EEDB]/[0.08] pointer-events-none" />

      {/* Inked Rain & Underwater Spores Overlay */}
      <canvas ref={fxCanvasRef} className="absolute inset-0 w-full h-full block" />

      {/* Minimal Graphic-Novel Chapter Caption Box */}
      <div className="hidden md:flex fixed bottom-6 left-7 z-20 items-center gap-2.5 px-3 py-1.5 rounded bg-[#050B14]/75 border border-[#F2EEDB]/20 backdrop-blur-sm font-mono-code text-[11px] tracking-wider text-[#F2EEDB]/85 shadow-lg">
        <span className="w-1.5 h-1.5 rounded-full bg-[#F5C97A]" />
        <span>{CHAPTERS[activeChapterIdx].label}</span>
      </div>
    </div>
  );
}
