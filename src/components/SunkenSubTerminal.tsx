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
      text: "ENDURANCE FLIGHT COMPUTER · TARS OS v4.2 · TELEMETRY ONLINE",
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

    const next: LogLine[] = [...lines, { type: "cmd", text: `TARS://ENDURANCE> ${trimmed}` }];

    if (cmd === "help") {
      next.push({
        type: "out",
        text: [
          "AVAILABLE TELEMETRY COMMANDS:",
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
        text: "Ishwar Patro · Software Engineer (3+ yrs)\nExperience: Hash Connect Integrated Services (Bangalore) & SMBXL Pvt Ltd\nEducation: B.Tech CSE, NIST Berhampur (8.01 CGPA)",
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
          next.push({ type: "warn", text: `No telemetry records matched '${q}'.` });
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
      {/* Sleek 16-Bit Pixel Interstellar Endurance Cockpit / TARS Titanium Deck Chassis */}
      <div
        className="relative bg-[#1B2433] border-[3px] border-[#090D16] shadow-[8px_8px_0_#05080F]"
        style={{
          boxShadow:
            "inset 3px 3px 0 #334155, inset -3px -3px 0 #0F172A, 8px 8px 0 #05080F",
        }}
      >
        {/* Top Aerospace Titanium Header Plate */}
        <div className="px-4 sm:px-5 py-3 border-b-[3px] border-[#090D16] flex flex-wrap items-center justify-between gap-2 bg-[#141C28]">
          <div className="flex items-center gap-3">
            <span className="px-2 py-1 bg-[#090D16] text-[#38BDF8] font-pixel text-[9px] tracking-wider border-2 border-[#38BDF8]/40">
              ENDURANCE-OS
            </span>
            <span className="font-pixel text-[9px] text-[#E2E8F0] tracking-wide">
              TARS TELEMETRY CONSOLE
            </span>
          </div>
          <div className="flex items-center gap-3 font-pixel text-[8.5px] text-[#94A3B8]">
            <span className="hidden sm:inline text-[#F59E0B]">HUMOR: 75%</span>
            <span className="inline-flex items-center gap-1.5 text-[#38BDF8]">
              <span className="w-2.5 h-2.5 bg-[#39FF88] border border-[#090D16] inline-block animate-pulse" />
              LINK
            </span>
          </div>
        </div>

        {/* Recessed Spacecraft Console Screen */}
        <div className="p-3.5 sm:p-5 bg-[#0F172A]">
          <div
            className="relative border-[3px] border-[#05080F] bg-[#040B14] overflow-hidden"
            style={{
              boxShadow: "inset 3px 3px 0 #02050A, inset -2px -2px 0 #0C1A2E",
            }}
          >
            {/* Subtle Spacecraft Scanlines */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 opacity-25"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(0deg, rgba(0,0,0,0.55) 0px, rgba(0,0,0,0.55) 2px, transparent 2px, transparent 4px)",
              }}
            />

            {/* Mini Gravitational Orbit Telemetry Graphic in Corner */}
            <svg
              aria-hidden="true"
              viewBox="0 0 40 24"
              shapeRendering="crispEdges"
              className="pointer-events-none absolute top-2 right-2.5 w-20 h-12 opacity-35 z-20"
            >
              <rect x="4" y="11" width="32" height="1" fill="#38BDF8" />
              <rect x="8" y="8" width="6" height="1" fill="#F59E0B" />
              <rect x="14" y="6" width="6" height="1" fill="#F59E0B" />
              <rect x="20" y="9" width="6" height="1" fill="#39FF88" />
              <rect x="26" y="13" width="6" height="1" fill="#38BDF8" />
            </svg>

            {/* Telemetry Output Buffer */}
            <div
              ref={outRef}
              className="relative z-0 p-4 sm:p-5 h-64 overflow-y-auto terminal-scroll font-mono-code text-xs sm:text-[13px] leading-relaxed space-y-2.5 whitespace-pre-wrap break-words"
            >
              {lines.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.type === "cmd"
                      ? "text-[#7DD3FC] font-bold"
                      : line.type === "warn"
                      ? "text-[#F5C451] font-pixel text-[9px] sm:text-[10px] leading-5"
                      : "text-[#39FF88]"
                  }
                >
                  {line.text}
                </div>
              ))}
            </div>

            {/* Aerospace Command Input Strip */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runCmd(input);
              }}
              className="relative z-20 px-4 py-3 bg-[#02070E] border-t-2 border-[#1E293B] flex items-center gap-2.5 font-mono-code text-xs"
            >
              <span className="font-pixel text-[8.5px] text-[#38BDF8] shrink-0">TARS&gt;</span>
              <input
                autoFocus
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="help, search flutter, projects, skills..."
                className="w-full bg-transparent text-[#E2E8F0] placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 border-2 border-[#090D16] bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#040B14] font-pixel text-[8.5px] shadow-[3px_3px_0_#000000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer shrink-0"
              >
                RUN
              </button>
            </form>
          </div>
        </div>

        {/* Lower Titanium Control Deck: Tactile Quick Keys + Morse Gravity Wave Bar */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#141C28] border-t-[3px] border-[#090D16] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {["help", "skills", "projects", "search ai", "whoami", "clear"].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runCmd(cmd)}
                className="px-2.5 py-1 bg-[#263244] hover:bg-[#334155] border-2 border-[#090D16] text-[#E2E8F0] font-pixel text-[8px] shadow-[3px_3px_0_#05080F] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
              >
                {cmd}
              </button>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-2">
            <span className="w-2 h-2 bg-[#F59E0B] inline-block" />
            <span className="w-4 h-1.5 bg-[#38BDF8]/70 inline-block" />
            <span className="font-pixel text-[7.5px] text-slate-400">GRAV-COM</span>
          </div>
        </div>
      </div>
    </div>
  );
}
