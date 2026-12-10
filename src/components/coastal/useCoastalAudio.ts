import { useEffect, useRef, useState } from "react";
import { WeatherMode } from "../StopMotionStage";

/**
 * Subtle, optional, muted-by-default procedural coastal ambience (ocean surf + rain patter).
 * Uses pure Web Audio API filtered noise — zero external downloads, never autoplays.
 */
export function useCoastalAudio(weather: WeatherMode) {
  const [audioOn, setAudioOn] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const rainGainRef = useRef<GainNode | null>(null);
  const weatherRef = useRef<WeatherMode>(weather);

  useEffect(() => {
    weatherRef.current = weather;
    if (rainGainRef.current && ctxRef.current && audioOn) {
      const targetRain = weather === "storm" ? 0.14 : weather === "rain" ? 0.08 : 0.0;
      rainGainRef.current.gain.setTargetAtTime(targetRain, ctxRef.current.currentTime, 0.6);
    }
  }, [weather, audioOn]);

  const toggleAudio = () => {
    if (!audioOn) {
      // Lazy-create Web Audio graph on explicit user click
      if (!ctxRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        ctxRef.current = ctx;

        // 4-second looping pink-ish noise buffer
        const bufSize = ctx.sampleRate * 4;
        const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < bufSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2 + white * 0.04) * 0.5;
        }

        const master = ctx.createGain();
        master.gain.value = 0.0;
        master.connect(ctx.destination);
        masterGainRef.current = master;

        // Layer 1: Gentle rhythmic ocean surf (low-pass modulated by slow LFO)
        const surfSrc = ctx.createBufferSource();
        surfSrc.buffer = buffer;
        surfSrc.loop = true;
        const surfFilter = ctx.createBiquadFilter();
        surfFilter.type = "lowpass";
        surfFilter.frequency.value = 340;
        const surfGain = ctx.createGain();
        surfGain.gain.value = 0.22;

        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.13; // ~7.7s natural coastal wave cadence
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 140;
        lfo.connect(lfoGain);
        lfoGain.connect(surfFilter.frequency);
        lfo.start();

        surfSrc.connect(surfFilter);
        surfFilter.connect(surfGain);
        surfGain.connect(master);
        surfSrc.start();

        // Layer 2: Soft rain / storm ambience (band-pass noise)
        const rainSrc = ctx.createBufferSource();
        rainSrc.buffer = buffer;
        rainSrc.loop = true;
        const rainFilter = ctx.createBiquadFilter();
        rainFilter.type = "bandpass";
        rainFilter.frequency.value = 1350;
        rainFilter.Q.value = 0.7;
        const rainGain = ctx.createGain();
        rainGain.gain.value = 0.0;
        rainGainRef.current = rainGain;

        rainSrc.connect(rainFilter);
        rainFilter.connect(rainGain);
        rainGain.connect(master);
        rainSrc.start();
      }

      const ctx = ctxRef.current;
      if (ctx.state === "suspended") ctx.resume();
      masterGainRef.current?.gain.setTargetAtTime(0.42, ctx.currentTime, 0.5);
      const targetRain = weatherRef.current === "storm" ? 0.14 : weatherRef.current === "rain" ? 0.08 : 0.0;
      rainGainRef.current?.gain.setTargetAtTime(targetRain, ctx.currentTime, 0.5);
      setAudioOn(true);
    } else {
      if (ctxRef.current && masterGainRef.current) {
        masterGainRef.current.gain.setTargetAtTime(0.0, ctxRef.current.currentTime, 0.35);
      }
      setAudioOn(false);
    }
  };

  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
      }
    };
  }, []);

  return { audioOn, toggleAudio };
}
