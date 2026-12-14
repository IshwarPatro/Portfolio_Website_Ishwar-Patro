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
      text: "SYSTEM-DOS v4.2 (C) 1986 · CRT TERMINAL · 640K RAM OK",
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
        text: "Ishwar Patro · Software Engineer (3+ yrs)\nExperience: Hash Connect Integrated Services & SMBXL Pvt Ltd\nEducation: B.Tech CSE, NIST Berhampur (8.01 CGPA)",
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
              matches.map((m) => `  > ${m.title}${m.link ? ` -> ${m.link}` : ""}`).join("\n"),
          });
        }
      }
    }

    setLines(next);
    setInput("");
  };

  return (
    <div className="relative max-w-2xl mx-auto pixel-art">
      {/* Authentic 16-Bit Pixel-Art Beige CRT Computer Monitor Chassis (0px corners, stepped bevels, hard pixel shadow) */}
      <div
        className="relative bg-[#C4B89E] border-4 border-[#151922] shadow-[8px_8px_0_#151922]"
        style={{
          boxShadow:
            "inset 4px 4px 0 #DDD3BE, inset -4px -4px 0 #8E836D, 8px 8px 0 #151922",
        }}
      >
        {/* 16-Bit Pixel Top Bezel & Model Plate */}
        <div className="px-4 sm:px-5 py-3 border-b-4 border-[#151922] flex flex-wrap items-center justify-between gap-2 bg-[#B7AA8F]">
          <div className="flex items-center gap-3">
            <span className="px-2 py-1 bg-[#151922] text-[#39FF88] font-pixel text-[9px] tracking-wider border-2 border-[#151922]">
              SYSTEM-86
            </span>
            <span className="font-pixel text-[9px] sm:text-[10px] text-[#151922] tracking-wide">
              CRT TERMINAL
            </span>
          </div>
          <div className="flex items-center gap-3 font-pixel text-[9px] text-[#151922]">
            {/* Pixel speaker vent slits */}
            <span aria-hidden="true" className="hidden sm:inline-flex gap-1 mr-1">
              <span className="w-1 h-3 bg-[#6F6654]" />
              <span className="w-1 h-3 bg-[#6F6654]" />
              <span className="w-1 h-3 bg-[#6F6654]" />
            </span>
            <span>2400M</span>
            <span className="inline-flex items-center gap-1.5">
              {/* Crisp square pixel PWR LED */}
              <span className="relative w-3 h-3 bg-[#FF4D42] border-2 border-[#151922] inline-block">
                <span className="absolute top-0 left-0 w-1 h-1 bg-[#FFB4AE]" />
              </span>
              PWR
            </span>
          </div>
        </div>

        {/* Stepped Pixel Recessed CRT Bezel Frame */}
        <div className="p-3.5 sm:p-5 bg-[#8E836D]">
          <div
            className="relative border-4 border-[#151922] bg-[#04180D] overflow-hidden"
            style={{
              boxShadow: "inset 4px 4px 0 #020C06, inset -3px -3px 0 #0B2E1A",
            }}
          >
            {/* Crisp 2px Pixel Scanlines Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 opacity-30"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(0deg, rgba(0,0,0,0.65) 0px, rgba(0,0,0,0.65) 2px, transparent 2px, transparent 4px)",
              }}
            />

            {/* Stepped 16-Bit Pixel-Art Corner Glass Crack */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 16"
              shapeRendering="crispEdges"
              className="pointer-events-none absolute top-0 right-0 w-24 h-16 opacity-30 z-20"
            >
              <rect x="23" y="0" width="1" height="1" fill="#8BFFB8" />
              <rect x="22" y="1" width="1" height="1" fill="#8BFFB8" />
              <rect x="21" y="2" width="1" height="1" fill="#8BFFB8" />
              <rect x="19" y="3" width="2" height="1" fill="#8BFFB8" />
              <rect x="18" y="4" width="1" height="2" fill="#8BFFB8" />
              <rect x="19" y="6" width="1" height="2" fill="#8BFFB8" />
              <rect x="18" y="8" width="1" height="1" fill="#8BFFB8" />
              <rect x="16" y="9" width="2" height="1" fill="#8BFFB8" />
              <rect x="14" y="10" width="2" height="1" fill="#8BFFB8" />
              {/* Upper branch */}
              <rect x="16" y="4" width="2" height="1" fill="#8BFFB8" />
              <rect x="14" y="3" width="2" height="1" fill="#8BFFB8" />
              <rect x="12" y="4" width="2" height="1" fill="#8BFFB8" />
              <rect x="10" y="5" width="2" height="1" fill="#8BFFB8" />
            </svg>

            {/* Phosphor-Green Output Buffer */}
            <div
              ref={outRef}
              className="relative z-0 p-4 sm:p-5 h-64 overflow-y-auto terminal-scroll font-mono-code text-xs sm:text-[13px] leading-relaxed space-y-2.5 whitespace-pre-wrap break-words"
            >
              {lines.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.type === "cmd"
                      ? "text-[#9EFFC4] font-bold"
                      : line.type === "warn"
                      ? "text-[#FFE47A] font-pixel text-[9px] sm:text-[10px] leading-5"
                      : "text-[#39FF88]"
                  }
                >
                  {line.text}
                </div>
              ))}
            </div>

            {/* 16-Bit DOS Prompt Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runCmd(input);
              }}
              className="relative z-20 px-4 py-3 bg-[#021008] border-t-4 border-[#0E3620] flex items-center gap-2.5 font-mono-code text-xs"
            >
              <span className="font-pixel text-[9px] text-[#39FF88] shrink-0">C:\&gt;</span>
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
                className="px-3 py-1.5 border-2 border-[#151922] bg-[#39FF88] hover:bg-[#7BFFB0] text-[#04180D] font-pixel text-[9px] shadow-[3px_3px_0_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer shrink-0 transition-none"
              >
                EXEC
              </button>
            </form>
          </div>
        </div>

        {/* 16-Bit Lower Monitor Chin: Pixel Mechanical Keycaps + Pixel Floppy Drive */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#B2A58B] border-t-4 border-[#151922] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {["help", "skills", "projects", "search ai", "whoami", "clear"].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runCmd(cmd)}
                className="px-2.5 py-1 bg-[#E2D8C3] hover:bg-[#F3ECE0] border-2 border-[#151922] text-[#151922] font-pixel text-[8px] shadow-[3px_3px_0_#151922] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* 16-Bit Pixel 5.25" Floppy Disk Drive Slot */}
          <div className="hidden sm:flex items-center gap-2">
            <div className="relative w-16 h-3 bg-[#151922] border-2 border-[#151922] flex items-center justify-center">
              <span className="w-5 h-1.5 bg-[#6F6654] block" />
            </div>
            <span className="w-2 h-2 bg-[#39FF88] border border-[#151922]" />
            <span className="font-pixel text-[8px] text-[#151922]">A:</span>
          </div>
        </div>
      </div>
    </div>
  );
}
