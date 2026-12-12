"use client";

import React, { useState, useRef, useEffect } from "react";
import { portfolioConfig } from "@/config/portfolio.config";

interface LogLine {
  type: "cmd" | "out" | "warn";
  text: string;
}

export default function SunkenSubTerminal() {
  const [input, setInput] = useState("");
  const [lines, setLines] = useState<LogLine[]>([
    {
      type: "warn",
      text: "PATRO-DOS v4.2 (C) 1986 · DEEP SALVAGE CRT TERMINAL · 640K RAM OK",
    },
    {
      type: "out",
      text: "Type 'help', 'search <keyword>', 'skills', 'projects', 'whoami', or 'clear'.",
    },
  ]);
  const outRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (outRef.current) {
      outRef.current.scrollTop = outRef.current.scrollHeight;
    }
  }, [lines]);

  const runCmd = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(" ").trim();

    if (cmd === "clear") {
      setLines([]);
      setInput("");
      return;
    }

    const next: LogLine[] = [...lines, { type: "cmd", text: `C:\\WRECK07> ${trimmed}` }];

    if (cmd === "help") {
      next.push({
        type: "out",
        text: [
          "AVAILABLE ROUTINES:",
          "  search <term>  Search all 15 projects & skills (e.g. search flutter)",
          "  projects       List all 11 company deployments + 4 personal & AI labs",
          "  skills         Print verified languages, frameworks, cloud & AI stack",
          "  whoami         Engineer dossier & education",
          "  contact        Email, GitHub & LinkedIn links",
          "  clear          Clear terminal buffer",
        ].join("\n"),
      });
    } else if (cmd === "projects") {
      next.push({
        type: "out",
        text: portfolioConfig.projects
          .map((p, i) => `${String(i + 1).padStart(2, "0")}. ${p.title} (${p.isPersonal ? "Personal" : "Company"})`)
          .join("\n"),
      });
    } else if (cmd === "skills") {
      next.push({
        type: "out",
        text: [
          "LANGUAGES : JavaScript, TypeScript, Python, Dart, SQL, C",
          "FRAMEWORKS: Flutter, Node.js, Next.js, React, GraphQL, FastAPI",
          "DATA/CLOUD: PostgreSQL, MongoDB, Redis, GCP, Firebase, AWS, Docker, Nginx",
          "AI & EDGE : LiteRT-LM (Gemma), Firebase AI Logic, AST RAG, ChromaDB, MCP",
        ].join("\n"),
      });
    } else if (cmd === "whoami") {
      next.push({
        type: "out",
        text: "Ishwar Patro · Software Engineer (3+ yrs) · Bangalore, India\nExperience: Hash Connect Integrated Services & SMBXL Pvt Ltd\nEducation: B.Tech CSE, NIST Berhampur (8.01 CGPA)",
      });
    } else if (cmd === "contact") {
      next.push({
        type: "out",
        text: `Email: ${portfolioConfig.email}\nGitHub: ${portfolioConfig.socialLinks.github}\nLinkedIn: ${portfolioConfig.socialLinks.linkedin}`,
      });
    } else {
      const q = (cmd === "search" ? arg : trimmed).toLowerCase();
      if (!q) {
        next.push({ type: "warn", text: "Usage: search <keyword> (e.g. search ai)" });
      } else {
        const matches = portfolioConfig.projects.filter((p) =>
          `${p.title} ${p.description} ${p.tags.join(" ")}`.toLowerCase().includes(q)
        );
        if (matches.length === 0) {
          next.push({ type: "warn", text: `No blackbox records matched '${q}'.` });
        } else {
          next.push({
            type: "out",
            text:
              `Recovered ${matches.length} record(s) for '${q}':\n` +
              matches.map((m) => `  ▸ ${m.title}${m.link ? ` -> ${m.link}` : ""}`).join("\n"),
          });
        }
      }
    }

    setLines(next);
    setInput("");
  };

  return (
    <div className="relative max-w-2xl mx-auto">
      {/* Authentic 1980s Chunky Beige/Putty CRT Computer Monitor Casing (Hand-Inked Comic Style) */}
      <div
        className="relative rounded-2xl overflow-hidden border-[3.5px] border-[#0D1520] shadow-[10px_12px_0_rgba(5,11,20,0.9),0_28px_70px_rgba(0,0,0,0.85)]"
        style={{
          background: "linear-gradient(175deg, #C7BCA4 0%, #B2A68E 55%, #998E78 100%)",
        }}
      >
        {/* 1980s Monitor Top Bezel & Model Badge */}
        <div className="px-5 py-2.5 border-b-[2.5px] border-[#0D1520] flex flex-wrap items-center justify-between gap-2 font-mono-code text-[11px] bg-[#B8AD96]">
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-0.5 rounded bg-[#0D1520] text-[#39FF88] font-bold tracking-widest text-[10px]">
              PATRO-86
            </span>
            <span className="text-[#1A2026] font-bold tracking-wide">
              PHOSPHOR CRT TERMINAL
            </span>
          </div>
          <div className="flex items-center gap-3 text-[#2A3036] font-semibold">
            <span>2,400M</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF4D42] border border-[#0D1520] shadow-[0_0_8px_#FF4D42]" />
              PWR
            </span>
          </div>
        </div>

        {/* Recessed Curved Dark-Green 80s CRT Screen + Scanlines */}
        <div className="p-4 sm:p-5 bg-[#8F8570]">
          <div className="relative rounded-xl overflow-hidden border-[3px] border-[#0D1520] bg-[#04180D] shadow-[inset_0_0_38px_rgba(0,0,0,0.95),0_0_24px_rgba(57,255,136,0.16)]">
            {/* Subtle 80s CRT Horizontal Scanlines Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 opacity-25"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(0deg, rgba(0,0,0,0.55) 0px, rgba(0,0,0,0.55) 1px, transparent 1px, transparent 3px)",
              }}
            />

            {/* Subtle Cracked Corner Glass */}
            <svg
              aria-hidden="true"
              viewBox="0 0 220 140"
              className="pointer-events-none absolute top-0 right-0 w-36 h-20 opacity-35 z-20"
              fill="none"
            >
              <path
                d="M220 0 L175 34 L192 58 L148 82 M175 34 L132 22 L106 42"
                stroke="#8BFFB8"
                strokeWidth="1.4"
              />
            </svg>

            {/* Phosphor-Green Output Buffer */}
            <div
              ref={outRef}
              className="relative z-0 p-4 sm:p-5 h-64 overflow-y-auto terminal-scroll font-mono-code text-xs sm:text-[13px] leading-relaxed space-y-2 whitespace-pre-wrap break-words"
              style={{ textShadow: "0 0 8px rgba(57, 255, 136, 0.45)" }}
            >
              {lines.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.type === "cmd"
                      ? "text-[#9EFFC4] font-bold"
                      : line.type === "warn"
                      ? "text-[#FFE47A]"
                      : "text-[#39FF88]"
                  }
                >
                  {line.text}
                </div>
              ))}
            </div>

            {/* 80s DOS Command Prompt Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runCmd(input);
              }}
              className="relative z-20 px-4 py-3 bg-[#03120A] border-t border-[#39FF88]/25 flex items-center gap-2.5 font-mono-code text-xs"
            >
              <span className="text-[#39FF88] font-bold shrink-0">C:\&gt;</span>
              <input
                autoFocus
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="help, search flutter, projects, skills..."
                className="w-full bg-transparent text-[#7BFFB0] placeholder:text-[#39FF88]/40 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1 rounded border-2 border-[#0D1520] bg-[#39FF88] hover:bg-[#7BFFB0] text-[#04180D] text-[11px] font-bold cursor-pointer shrink-0 transition-colors"
              >
                EXEC
              </button>
            </form>
          </div>
        </div>

        {/* 80s Lower Monitor Chin: Floppy Drive Slot + Quick Command Keys */}
        <div className="px-5 py-3 bg-[#ADA18A] border-t-[2.5px] border-[#0D1520] flex flex-wrap items-center justify-between gap-3 font-mono-code text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            {["help", "skills", "projects", "search ai", "whoami", "clear"].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runCmd(cmd)}
                className="px-2 py-0.5 rounded bg-[#D6CCB6] hover:bg-[#EDE4CF] border-[1.5px] border-[#0D1520] text-[#141A20] font-semibold shadow-[0_2px_0_#0D1520] active:translate-y-0.5 cursor-pointer transition-all"
              >
                {cmd}
              </button>
            ))}
          </div>
          {/* Tiny 5.25" Floppy Disk Slot Detail */}
          <div className="hidden sm:flex items-center gap-2">
            <span className="w-16 h-2 rounded-sm bg-[#161C22] border border-[#0D1520]" />
            <span className="text-[10px] text-[#2A3036] font-bold">FLOPPY A:</span>
          </div>
        </div>
      </div>
    </div>
  );
}
