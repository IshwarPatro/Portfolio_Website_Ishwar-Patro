"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Search, Terminal as TerminalIcon, ExternalLink, Compass } from "lucide-react";
import { portfolioConfig } from "@/config/portfolio.config";
import { CELESTIAL_BODIES, CelestialId } from "@/config/celestial.config";

interface CliEntry {
  type: "cmd" | "output" | "error" | "match";
  text: string;
  planetTarget?: CelestialId;
  url?: string;
}

interface RetroTerminalProps {
  onWarpToPlanet: (id: CelestialId) => void;
  exploredCount: number;
  shardsCollected: number;
  compact?: boolean;
}

export default function RetroTerminal({
  onWarpToPlanet,
  exploredCount,
  shardsCollected,
  compact = false,
}: RetroTerminalProps) {
  const [input, setInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [history, setHistory] = useState<CliEntry[]>([
    {
      type: "output",
      text:
        "RELAY-07 ORBITAL SHELL [v4.0 PIXEL-OS]\nCONNECTED TO DYSON PRIME TELEMETRY.\nType 'help', 'search <keyword>', 'projects', 'skills', or 'warp <planet>'.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history]);

  // Live instant search across all 15 projects, skills, and celestial sectors
  const liveMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const results: {
      title: string;
      kind: string;
      detail: string;
      planet: CelestialId;
      link?: string;
    }[] = [];

    for (const proj of portfolioConfig.projects) {
      const hay = `${proj.title} ${proj.category} ${proj.description} ${proj.tags.join(" ")} ${proj.clientOrOrg || ""}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          title: proj.title,
          kind: proj.isPersonal ? "NEMESIS // PERSONAL" : "AETHEL-IX // ENTERPRISE",
          detail: proj.tags.slice(0, 4).join(" · "),
          planet: proj.isPersonal ? "nemesis" : "enterprise",
          link: proj.link,
        });
      }
    }

    const allSkills = [
      ...portfolioConfig.skills.confirmedSkills.languages.map((s) => s.name),
      ...portfolioConfig.skills.confirmedSkills.frameworks.map((s) => s.name),
      ...portfolioConfig.skills.confirmedSkills.cloudBackendDatabases.map((s) => s.name),
      ...portfolioConfig.skills.tools.map((s) => s.name),
    ];
    const uniqueSkills = Array.from(new Set(allSkills));
    for (const sk of uniqueSkills) {
      if (sk.toLowerCase().includes(q)) {
        results.push({
          title: sk,
          kind: "FORGE-IV // SKILL",
          detail: "Verified Production Proficiency",
          planet: "stack",
        });
      }
    }

    for (const body of CELESTIAL_BODIES) {
      if (
        body.name.toLowerCase().includes(q) ||
        body.sectionLabel.toLowerCase().includes(q) ||
        body.subtitle.toLowerCase().includes(q)
      ) {
        results.push({
          title: `${body.name} (${body.sectionLabel})`,
          kind: "CELESTIAL SECTOR",
          detail: body.subtitle,
          planet: body.id,
        });
      }
    }

    return results.slice(0, 12);
  }, [searchQuery]);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(" ").trim();

    const next: CliEntry[] = [...history, { type: "cmd", text: `pilot@dyson-prime:~$ ${trimmed}` }];

    if (cmd === "clear") {
      setHistory([]);
      setInput("");
      return;
    }

    if (cmd === "help") {
      next.push({
        type: "output",
        text: [
          "COMMANDS:",
          "  search <query>  - Search all 15 projects, skills & sectors (e.g. 'search flutter')",
          "  warp <target>   - Land on a planet: dyson | stack | enterprise | nemesis | contact",
          "  scan            - Display star system radar & pilot exploration progress",
          "  projects        - List all 11 Enterprise + 4 Personal/AI projects",
          "  skills          - Print compiled languages, frameworks & cloud stack",
          "  whoami          - Engineer identity, experience & education",
          "  contact         - Subspace email, GitHub & LinkedIn links",
          "  clear           - Clear terminal buffer",
        ].join("\n"),
      });
    } else if (cmd === "search" || cmd === "find" || cmd === "grep") {
      if (!arg) {
        next.push({ type: "error", text: "USAGE: search <keyword>  (e.g. search flutter, search ai, search shopify)" });
      } else {
        setSearchQuery(arg);
        const q = arg.toLowerCase();
        const found = portfolioConfig.projects.filter((p) =>
          `${p.title} ${p.description} ${p.tags.join(" ")} ${p.category}`.toLowerCase().includes(q)
        );
        if (found.length === 0) {
          next.push({ type: "output", text: `SCAN COMPLETE: 0 project records matched '${arg}'.` });
        } else {
          next.push({ type: "output", text: `SCAN COMPLETE: ${found.length} match(es) for '${arg}':` });
          found.forEach((p) => {
            next.push({
              type: "match",
              text: `[${p.isPersonal ? "NEMESIS" : "AETHEL-IX"}] ${p.title}`,
              planetTarget: p.isPersonal ? "nemesis" : "enterprise",
              url: p.link,
            });
          });
        }
      }
    } else if (cmd === "warp" || cmd === "land" || cmd === "goto") {
      const target = arg.toLowerCase();
      const matched = CELESTIAL_BODIES.find(
        (b) =>
          b.id === target ||
          b.name.toLowerCase().includes(target) ||
          b.sectionLabel.toLowerCase().includes(target)
      );
      if (matched) {
        next.push({
          type: "output",
          text: `ENGAGING WARP DRIVE -> LANDING ON ${matched.name} (${matched.sectionLabel})...`,
        });
        setHistory(next);
        setInput("");
        setTimeout(() => onWarpToPlanet(matched.id), 220);
        return;
      } else {
        next.push({
          type: "error",
          text: "UNKNOWN TARGET. Valid destinations: dyson, stack, enterprise, nemesis, terminal, contact",
        });
      }
    } else if (cmd === "scan") {
      next.push({
        type: "output",
        text: [
          `SYSTEM: ISHWAR DYSON BINARY`,
          `SECTORS EXPLORED: ${exploredCount} / ${CELESTIAL_BODIES.length}`,
          `STAR SHARDS COLLECTED: ${shardsCollected} / 8`,
          `BODIES DETECTED:`,
          ...CELESTIAL_BODIES.map(
            (b) =>
              `  [${b.code}] ${b.name.padEnd(12)} -> ${b.sectionLabel} ${
                b.orbitDirection === -1 ? "(RETROGRADE ORBIT!)" : b.isDyson ? "(DYSON SPHERE CORE)" : ""
              }`
          ),
        ].join("\n"),
      });
    } else if (cmd === "projects") {
      next.push({
        type: "output",
        text: [
          "// AETHEL-IX :: 11 ENTERPRISE DEPLOYMENTS",
          ...portfolioConfig.projects
            .filter((p) => !p.isPersonal)
            .map((p, i) => `  ${String(i + 1).padStart(2, "0")}. ${p.title}`),
          "",
          "// NEMESIS (RETROGRADE) :: 4 PERSONAL & AI LABS",
          ...portfolioConfig.projects
            .filter((p) => p.isPersonal)
            .map((p, i) => `  0${i + 1}. ${p.title}`),
        ].join("\n"),
      });
    } else if (cmd === "skills") {
      next.push({
        type: "output",
        text: [
          "// FORGE-IV :: RUNTIME MATRIX",
          "• LANGUAGES : JavaScript, Python, Dart, SQL, C",
          "• FRAMEWORKS: Flutter, Node.js, Next.js, React, GraphQL",
          "• CLOUD & DB: PostgreSQL, Redis, MongoDB, Docker, GCP, Firebase, AWS",
          "• AI & EDGE : LiteRT-LM (Gemma), Firebase AI Logic, ChromaDB, AST RAG, MCP",
        ].join("\n"),
      });
    } else if (cmd === "whoami") {
      next.push({
        type: "output",
        text:
          "ISHWAR PATRO // SOFTWARE ENGINEER (3+ YEARS)\nExperience: Hash Connect Integrated Services & SMBXL Pvt Ltd\nEducation: B.Tech CSE, NIST Berhampur (8.01 CGPA)\nLocation: Bangalore, India",
      });
    } else if (cmd === "contact") {
      next.push({
        type: "output",
        text:
          "EMAIL   : ishwarpatro000@gmail.com\nGITHUB  : https://github.com/IshwarPatro\nLINKEDIN: https://www.linkedin.com/in/ishwar-patro-0b3a8b210/",
      });
    } else {
      // Auto-fallback: treat unknown single/multi-word input as a search!
      setSearchQuery(trimmed);
      const q = trimmed.toLowerCase();
      const found = portfolioConfig.projects.filter((p) =>
        `${p.title} ${p.description} ${p.tags.join(" ")}`.toLowerCase().includes(q)
      );
      if (found.length > 0) {
        next.push({ type: "output", text: `AUTO-SEARCH '${trimmed}': ${found.length} match(es) found:` });
        found.forEach((p) => {
          next.push({
            type: "match",
            text: `[${p.isPersonal ? "NEMESIS" : "AETHEL-IX"}] ${p.title}`,
            planetTarget: p.isPersonal ? "nemesis" : "enterprise",
            url: p.link,
          });
        });
      } else {
        next.push({
          type: "error",
          text: `ERR_CMD: '${trimmed}' not recognized. Type 'help' or 'search <keyword>'.`,
        });
      }
    }

    setHistory(next);
    setInput("");
  };

  return (
    <div className="glass-card rounded-2xl text-emerald-100 flex flex-col w-full p-3.5 sm:p-4 gap-3 font-ui">
      {/* Terminal Top Glass Header + Skeuo LED */}
      <div className="neu-raised rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="skeuo-led skeuo-led-green w-2.5 h-2.5" />
          <TerminalIcon className="w-4 h-4 text-emerald-400" />
          <span className="font-heading font-bold text-white tracking-tight">
            Relay-07 · Universal Search Shell
          </span>
        </div>
        <span className="neu-inset rounded-full px-2.5 py-0.5 text-[11px] font-mono-code text-emerald-400">
          {portfolioConfig.projects.length} projects indexed
        </span>
      </div>

      {/* Neumorphic Recessed Live Search Bar */}
      <div className="neu-input rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
        <Search className="w-4 h-4 text-cyan-400 shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Instant search projects, skills, or planets (e.g. flutter, ai, shopify, memento)..."
          className="w-full bg-transparent text-xs sm:text-sm font-ui text-white placeholder:text-slate-400 focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="skeuo-btn skeuo-btn-dark px-2.5 py-1 text-[10px] font-mono-code cursor-pointer"
          >
            CLR
          </button>
        )}
      </div>

      {/* Live Search Results Panel (Flat 2.0 / Material List) */}
      {searchQuery.trim().length > 0 && (
        <div className="max-h-52 overflow-y-auto terminal-scroll m3-card divide-y divide-white/10">
          {liveMatches.length === 0 ? (
            <div className="p-3 text-xs font-mono-code text-slate-400">
              No records matched &quot;{searchQuery}&quot;. Try &quot;flutter&quot;, &quot;ai&quot;, &quot;node&quot;, or &quot;memento&quot;.
            </div>
          ) : (
            liveMatches.map((m, idx) => (
              <div
                key={idx}
                className="p-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-white/[0.04] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-mono-code text-[#00f0ff] font-bold">{m.kind}</div>
                  <div className="text-xs sm:text-sm font-mono-code text-white font-semibold truncate">
                    {m.title}
                  </div>
                  <div className="text-[11px] font-mono-code text-slate-400 truncate">{m.detail}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onWarpToPlanet(m.planet)}
                    className="skeuo-btn skeuo-btn-amber min-h-[34px] px-2.5 py-1 text-[10px] font-mono-code font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Compass className="w-3 h-3" />
                    <span>LAND</span>
                  </button>
                  {m.link && (
                    <a
                      href={m.link}
                      target="_blank"
                      rel="noreferrer"
                      className="skeuo-btn skeuo-btn-dark min-h-[34px] px-2 py-1 text-[10px] font-mono-code inline-flex items-center"
                      title="Open External Link"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* CLI Output Buffer (Neumorphic Recessed Well) */}
      <div
        ref={scrollRef}
        className={`neu-inset rounded-xl p-3.5 sm:p-4 font-mono-code text-xs space-y-2 overflow-y-auto terminal-scroll whitespace-pre-wrap break-words leading-relaxed ${
          compact ? "h-48" : "h-64 sm:h-72"
        }`}
      >
        {history.map((entry, idx) => (
          <div key={idx}>
            {entry.type === "match" ? (
              <div className="flex flex-wrap items-center justify-between gap-2 py-1 px-2 bg-[#39ff14]/10 border border-[#39ff14]/30">
                <span className="text-[#39ff14] font-semibold">{entry.text}</span>
                {entry.planetTarget && (
                  <button
                    type="button"
                    onClick={() => onWarpToPlanet(entry.planetTarget!)}
                    className="px-2 py-0.5 bg-[#ffb000] text-black font-bold text-[10px] cursor-pointer"
                  >
                    WARP TO PLANET
                  </button>
                )}
              </div>
            ) : (
              <div
                className={
                  entry.type === "cmd"
                    ? "text-[#00f0ff] font-bold"
                    : entry.type === "error"
                    ? "text-[#ff3b5c]"
                    : "text-slate-200"
                }
              >
                {entry.text}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* CLI Input Row (Neumorphic Slot + Skeuo Key) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCommand(input);
        }}
        className="neu-input rounded-xl p-2 flex items-center gap-2 font-mono-code text-xs"
      >
        <span className="text-emerald-400 font-bold pl-2">&gt;_</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type command (e.g. search ai, warp nemesis, scan, skills)..."
          className="w-full bg-transparent text-white placeholder:text-slate-400 focus:outline-none"
        />
        <button
          type="submit"
          className="skeuo-btn skeuo-btn-green min-h-[36px] px-4 py-1 font-heading font-bold text-xs cursor-pointer shrink-0"
        >
          EXEC
        </button>
      </form>

      {/* Quick Command Material Tonal Chips */}
      <div className="px-1 py-0.5 flex flex-wrap gap-1.5 items-center text-[11px] font-mono-code">
        <span className="text-slate-400 mr-1">QUICK:</span>
        {["scan", "projects", "skills", "search ai", "warp nemesis", "whoami", "clear"].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => runCommand(c)}
            className="m3-chip min-h-[30px] px-3 py-0.5 text-[11px] cursor-pointer"
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
