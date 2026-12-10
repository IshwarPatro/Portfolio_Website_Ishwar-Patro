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
    <div className="relative max-w-2xl md:-rotate-[1.2deg] transition-transform duration-300 hover:rotate-0">
      {/* Hand-Inked Paper-Theater Sunken Shipwreck Hull-Plate Console */}
      <div
        className="relative rounded-xl overflow-hidden border-[3px] border-[#0D1520] shadow-[8px_10px_0_rgba(5,11,20,0.85),0_20px_50px_rgba(0,0,0,0.75)]"
        style={{
          background: "linear-gradient(170deg, #3A332E 0%, #242B33 42%, #131D27 100%)",
        }}
      >
        {/* Hand-Inked Brass Corner Rivets */}
        <span aria-hidden="true" className="absolute top-2 left-2 w-2.5 h-2.5 rounded-full bg-[#A9824E] border-2 border-[#0D1520] z-20" />
        <span aria-hidden="true" className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#A9824E] border-2 border-[#0D1520] z-20" />
        <span aria-hidden="true" className="absolute bottom-2 left-2 w-2.5 h-2.5 rounded-full bg-[#A9824E] border-2 border-[#0D1520] z-20" />
        <span aria-hidden="true" className="absolute bottom-2 right-2 w-2.5 h-2.5 rounded-full bg-[#A9824E] border-2 border-[#0D1520] z-20" />

        {/* Cracked Porthole Glass Fracture SVG Overlay (Top-Right Corner) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 140"
          className="pointer-events-none absolute top-0 right-0 w-40 h-24 opacity-45 z-20"
          fill="none"
        >
          <path
            d="M220 0 L175 34 L192 58 L148 82 M175 34 L132 22 L106 42 M192 58 L216 96"
            stroke="#CFEAE0"
            strokeWidth="1.6"
          />
          <path d="M175 34 L162 64" stroke="#83D7EA" strokeWidth="1.1" />
        </svg>

        {/* Weathered Timber & Brass Shipwreck Console Header Bar */}
        <div className="px-6 py-3 bg-[#473A31] border-b-[2.5px] border-[#0D1520] flex flex-wrap items-center justify-between gap-2 font-mono-code text-[11px]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-3.5 h-3.5 text-[#FFE082]" />
            <span className="text-[#F2EEDB] font-semibold tracking-wide">
              WRECK-07 · SUNKEN SHIP CONSOLE
            </span>
          </div>
          <div className="flex items-center gap-3 text-[#FFE082]/85">
            <span>2,400M</span>
            <span className="text-[#83D7EA]">AUX 14%</span>
          </div>
        </div>

        {/* Sunken Water-Damaged Inked Phosphor Output Screen */}
        <div className="p-3 bg-[#2B333C]">
          <div
            ref={outRef}
            className="p-4 h-56 overflow-y-auto terminal-scroll rounded-lg border-2 border-[#0D1520] font-mono-code text-xs leading-relaxed space-y-2 bg-[#08131D] shadow-[inset_0_4px_14px_rgba(0,0,0,0.85)] whitespace-pre-wrap break-words"
          >
            {lines.map((line, i) => (
              <div
                key={i}
                className={
                  line.type === "cmd"
                    ? "text-[#83D7EA] font-semibold"
                    : line.type === "warn"
                    ? "text-[#FFE082]"
                    : "text-[#DFECE6]"
                }
              >
                {line.text}
              </div>
            ))}
          </div>
        </div>

        {/* Command Input Slot */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCmd(input);
          }}
          className="px-5 py-3 bg-[#1E2730] border-t-[2.5px] border-[#0D1520] flex items-center gap-2.5 font-mono-code text-xs"
        >
          <TerminalIcon className="w-3.5 h-3.5 text-[#FFE082] shrink-0" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type command (help, search flutter, projects, skills)..."
            className="w-full bg-transparent text-[#F2EEDB] placeholder:text-[#CFEAE0]/45 focus:outline-none"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded border-2 border-[#0D1520] bg-[#B0854B] hover:bg-[#C69A5E] text-[#0D1520] text-[11px] font-bold cursor-pointer shrink-0 transition-colors"
          >
            Run
          </button>
        </form>

        {/* Minimal Quick Commands */}
        <div className="px-6 py-2.5 bg-[#151D26] border-t-2 border-[#0D1520] flex flex-wrap items-center gap-4 font-mono-code text-[11px] text-[#CFEAE0]/70">
          {["help", "skills", "projects", "search ai", "whoami", "clear"].map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => runCmd(cmd)}
              className="hover:text-[#FFE082] transition-colors cursor-pointer"
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
