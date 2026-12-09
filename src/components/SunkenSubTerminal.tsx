"use client";

import React, { useState, useRef, useEffect } from "react";
import { AlertTriangle, Terminal as TerminalIcon } from "lucide-react";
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
      text: "SUB-07 BLACKBOX RECOVERED · DEPTH 2,400M · HULL BREACH DETECTED · AUX POWER 14%",
    },
    {
      type: "out",
      text: "Onboard diagnostic shell online. Type 'help', 'search <keyword>', 'skills', 'projects', 'whoami', or 'clear'.",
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

    const next: LogLine[] = [...lines, { type: "cmd", text: `sub07@abyss:~$ ${trimmed}` }];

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
    <div className="relative md:-rotate-[0.75deg] transition-transform duration-300 hover:rotate-0">
      {/* Oxidized Sunken Submarine Metallic Console Casing */}
      <div
        className="relative rounded-2xl overflow-hidden border border-[#5B91A3]/35 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
        style={{
          background: "linear-gradient(165deg, #162230 0%, #0C1520 55%, #070E17 100%)",
        }}
      >
        {/* Subtle Cracked Glass Fracture SVG Overlay (Top-Right Corner) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 140"
          className="pointer-events-none absolute top-0 right-0 w-44 h-28 opacity-35 z-20"
          fill="none"
        >
          <path
            d="M220 0 L175 34 L192 58 L148 82 M175 34 L132 22 L106 42 M192 58 L216 96"
            stroke="#CFEAE0"
            strokeWidth="1.2"
          />
          <path d="M175 34 L162 64" stroke="#83D7EA" strokeWidth="0.8" />
        </svg>

        {/* Weathered Console Header Bar */}
        <div className="px-4 sm:px-5 py-3 bg-[#09111B]/90 border-b border-[#5B91A3]/25 flex flex-wrap items-center justify-between gap-2 font-mono-code text-[11px]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-3.5 h-3.5 text-[#E8DFCA]" />
            <span className="text-[#F0EFE0] font-semibold tracking-wide">
              SUB-07 · SUNKEN ONBOARD COMPUTER
            </span>
          </div>
          <div className="flex items-center gap-3 text-[#83D7EA]/75">
            <span>2,400M</span>
            <span className="text-[#E8DFCA]/80">AUX 14%</span>
          </div>
        </div>

        {/* Sunken Water-Damaged Phosphor Output Screen */}
        <div
          ref={outRef}
          className="p-4 sm:p-5 h-60 overflow-y-auto terminal-scroll font-mono-code text-xs leading-relaxed space-y-2 bg-[#040A12]/90 shadow-[inset_0_4px_16px_rgba(0,0,0,0.9)] whitespace-pre-wrap break-words"
        >
          {lines.map((line, i) => (
            <div
              key={i}
              className={
                line.type === "cmd"
                  ? "text-[#83D7EA] font-semibold"
                  : line.type === "warn"
                  ? "text-[#E8DFCA]/90"
                  : "text-[#CFEAE0]/85"
              }
            >
              {line.text}
            </div>
          ))}
        </div>

        {/* Command Input Slot */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCmd(input);
          }}
          className="px-4 py-3 bg-[#070E18] border-t border-[#5B91A3]/25 flex items-center gap-2.5 font-mono-code text-xs"
        >
          <TerminalIcon className="w-3.5 h-3.5 text-[#83D7EA] shrink-0" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type command (help, search flutter, projects, skills)..."
            className="w-full bg-transparent text-[#F0EFE0] placeholder:text-[#CFEAE0]/40 focus:outline-none"
          />
          <button
            type="submit"
            className="ocean-btn-secondary px-3 py-1.5 text-[11px] font-semibold cursor-pointer shrink-0"
          >
            Run
          </button>
        </form>

        {/* Minimal Quick Commands */}
        <div className="px-4 py-2.5 bg-[#050A12] border-t border-[#5B91A3]/15 flex flex-wrap items-center gap-4 font-mono-code text-[11px] text-[#CFEAE0]/65">
          {["help", "skills", "projects", "search ai", "whoami", "clear"].map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => runCmd(cmd)}
              className="hover:text-[#83D7EA] transition-colors cursor-pointer"
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
