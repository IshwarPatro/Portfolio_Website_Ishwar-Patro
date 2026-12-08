"use client";

import React, { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Github,
  Linkedin,
  Send,
  Copy,
  Sparkles,
  ShieldCheck,
  Boxes,
  Server,
  Cpu,
  Terminal as TerminalIcon,
} from "lucide-react";
import { CELESTIAL_BODIES, CelestialId } from "@/config/celestial.config";
import { portfolioConfig, ProjectItem } from "@/config/portfolio.config";
import RetroTerminal from "@/components/RetroTerminal";
import ContactForm from "@/components/ContactForm";

interface PlanetaryDeckProps {
  planetId: CelestialId;
  onClose: () => void;
  onSwitchPlanet: (id: CelestialId) => void;
  onResumeDownload: () => void;
  onCopyEmail: () => void;
  exploredCount: number;
  shardsCollected: number;
}

function PixelProjectCard({ proj, idx, isPersonal }: { proj: ProjectItem; idx: number; isPersonal?: boolean }) {
  const isFeatured = proj.isFeaturedPersonal;
  const accentBorder = isFeatured
    ? "border-[#ffb000] shadow-[4px_4px_0px_#ffb000]"
    : isPersonal
    ? "border-[#ff1e56]/70 shadow-[4px_4px_0px_rgba(255,30,86,0.5)]"
    : "border-[#00f0ff]/45 shadow-[4px_4px_0px_rgba(0,240,255,0.3)]";

  return (
    <div
      className={`bg-[#080c17] border-2 p-5 sm:p-6 flex flex-col justify-between relative ${accentBorder} ${
        isFeatured ? "lg:col-span-2 bg-gradient-to-br from-[#130d1e] via-[#080c17] to-[#0a1324]" : ""
      }`}
    >
      <div>
        {/* Pixel Metadata Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-white/15 font-mono-code text-[11px]">
          <div className="flex items-center gap-2">
            <span
              className={`font-pixel text-[10px] px-2 py-1 ${
                isPersonal ? "bg-[#ff1e56]/20 text-[#ff3b5c] border border-[#ff1e56]/50" : "bg-[#00f0ff]/15 text-[#00f0ff] border border-[#00f0ff]/40"
              }`}
            >
              {String(idx + 1).padStart(2, "0")}
            </span>
            <span className="text-slate-200 font-semibold">
              {proj.clientOrOrg || proj.category.split("·")[0].trim()}
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span className="uppercase">{proj.badgeHighlight || proj.status}</span>
            <span>·</span>
            <span className="text-[#ffb000] font-bold">{proj.year || "2026"}</span>
          </div>
        </div>

        <h3
          className={`font-pixel leading-snug text-white mb-3 ${
            isFeatured ? "text-sm sm:text-base text-[#ffb000]" : "text-xs sm:text-sm"
          }`}
        >
          {proj.title}
        </h3>

        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mb-4 font-mono-code">
          {proj.description}
        </p>

        {/* Architecture Bullets */}
        <div
          className={`space-y-1.5 mb-5 text-xs font-mono-code text-slate-200 ${
            isFeatured ? "grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 bg-black/50 border border-[#ffb000]/35" : ""
          }`}
        >
          {proj.architectureDetails.slice(0, isFeatured ? 6 : 3).map((d, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className={isPersonal ? "text-[#ffb000] font-bold" : "text-[#00f0ff] font-bold"}>▸</span>
              <span className="leading-snug">{d}</span>
            </div>
          ))}
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-5">
          {proj.tags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 text-[10px] font-mono-code bg-white/5 border border-white/15 text-slate-200"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-code">
        <span className="text-slate-400 truncate max-w-[55%]">
          {proj.impactMetrics[0] || "VERIFIED RELEASE"}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {proj.githubUrl && (
            <a
              href={proj.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-[38px] px-3 py-1.5 bg-white/5 hover:bg-white/15 border border-white/25 text-white inline-flex items-center gap-1.5 font-bold"
            >
              <Github className="w-3.5 h-3.5" />
              <span>REPO</span>
            </a>
          )}
          {proj.apkUrl && (
            <a
              href={proj.apkUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-[38px] px-3 py-1.5 bg-[#39ff14]/15 hover:bg-[#39ff14]/30 border border-[#39ff14]/60 text-[#39ff14] inline-flex items-center gap-1.5 font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>APK</span>
            </a>
          )}
          {proj.link ? (
            <a
              href={proj.link}
              target="_blank"
              rel="noreferrer"
              className={`min-h-[38px] px-3.5 py-1.5 border-2 inline-flex items-center gap-1.5 font-bold transition-colors ${
                isPersonal
                  ? "bg-[#ffb000] hover:bg-[#ffc933] border-[#ffb000] text-black"
                  : "bg-[#00f0ff]/15 hover:bg-[#00f0ff]/30 border-[#00f0ff] text-[#00f0ff]"
              }`}
            >
              <span>
                {proj.link.includes("github.com")
                  ? "VIEW REPO"
                  : proj.link.includes(".web.app")
                  ? "LIVE WEB APP"
                  : "VIEW STORE"}
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span className="px-2.5 py-1.5 bg-white/5 border border-white/15 text-slate-400 inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>INTERNAL CORE</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PlanetaryDeck({
  planetId,
  onClose,
  onSwitchPlanet,
  onResumeDownload,
  onCopyEmail,
  exploredCount,
  shardsCollected,
}: PlanetaryDeckProps) {
  const prefersReducedMotion = useReducedMotion();
  const body = CELESTIAL_BODIES.find((b) => b.id === planetId) || CELESTIAL_BODIES[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Planetary Landing Deck: ${body.name}`}
      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 bg-[#04050a]/95 backdrop-blur-md flex flex-col overflow-hidden"
    >
      {/* Top Planetary Cockpit Bar */}
      <div
        className="px-4 sm:px-6 py-3 bg-[#070b15] border-b-2 flex flex-wrap items-center justify-between gap-3 shrink-0"
        style={{ borderColor: body.primaryColor }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3.5 py-1.5 bg-white/5 hover:bg-white/15 border-2 border-white/30 text-white font-pixel text-[10px] inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>RETURN TO ORBIT</span>
          </button>
          <div className="hidden sm:flex flex-col">
            <span className="font-pixel text-[11px]" style={{ color: body.primaryColor }}>
              {`${body.sectionLabel} // ${body.name}`}
            </span>
            <span className="font-mono-code text-[10px] text-slate-400">
              {body.atmosphere}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono-code text-[11px] text-slate-300">
          <span className="px-2.5 py-1 bg-black/60 border border-white/15">
            {body.coordinates}
          </span>
          <span className="hidden md:inline text-slate-400">[ESC TO LAUNCH]</span>
        </div>
      </div>

      {/* Scrollable Planetary Surface Content */}
      <div className="flex-1 overflow-y-auto terminal-scroll px-4 sm:px-8 py-6 sm:py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Planetary Header Banner */}
          <div
            className="p-5 sm:p-7 bg-[#080d1a] border-2 relative overflow-hidden"
            style={{
              borderColor: body.primaryColor,
              boxShadow: `6px 6px 0px ${body.primaryColor}55`,
            }}
          >
            <div className="font-mono-code text-xs uppercase tracking-widest mb-2" style={{ color: body.primaryColor }}>
              {`${body.code} // ${body.name}`}
            </div>
            <h2 className="font-pixel text-lg sm:text-2xl md:text-3xl text-white leading-snug mb-3">
              {body.sectionLabel}
            </h2>
            <p className="font-mono-code text-xs sm:text-sm text-slate-300 max-w-3xl">
              {body.subtitle}
            </p>
          </div>

          {/* ==================== 1. DYSON PRIME (IDENTITY, BIO & EXPERIENCE) ==================== */}
          {planetId === "dyson" && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-[#080c17] border-2 border-[#ffb000]/50 p-6 space-y-4">
                  <div className="font-pixel text-xs text-[#ffb000]">COMMANDER DOSSIER</div>
                  <h3 className="font-pixel text-lg sm:text-xl text-white">{portfolioConfig.name}</h3>
                  <p className="font-mono-code text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {portfolioConfig.about.bio}
                  </p>
                  <p className="font-mono-code text-xs text-slate-400 leading-relaxed border-l-2 border-[#ffb000] pl-3">
                    {portfolioConfig.about.engineeringPhilosophy}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onResumeDownload}
                      className="min-h-[44px] px-4 py-2 bg-[#ffb000] hover:bg-[#ffc933] text-black font-pixel text-[10px] inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>DOWNLOAD RESUME</span>
                    </button>
                    <a
                      href={portfolioConfig.socialLinks.github}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[44px] px-4 py-2 bg-white/5 hover:bg-white/15 border-2 border-white/25 text-white font-mono-code text-xs inline-flex items-center gap-2"
                    >
                      <Github className="w-4 h-4" />
                      <span>GitHub</span>
                    </a>
                    <a
                      href={portfolioConfig.socialLinks.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[44px] px-4 py-2 bg-white/5 hover:bg-white/15 border-2 border-white/25 text-[#00f0ff] font-mono-code text-xs inline-flex items-center gap-2"
                    >
                      <Linkedin className="w-4 h-4" />
                      <span>LinkedIn</span>
                    </a>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#080c17] border-2 border-[#00f0ff]/40 p-6 space-y-4 font-mono-code">
                  <div className="font-pixel text-xs text-[#00f0ff]">CORE FOCUS SECTORS</div>
                  <div className="space-y-3">
                    {portfolioConfig.coreFocusAreas.map((area) => (
                      <div key={area.title} className="p-3 bg-black/45 border border-white/10">
                        <div className="text-xs font-bold text-white mb-1">{area.title}</div>
                        <div className="text-[11px] text-slate-400">{area.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Experience & Education */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {portfolioConfig.experience.map((exp) => (
                  <div key={exp.company} className="bg-[#080c17] border-2 border-white/20 p-6 space-y-3 font-mono-code">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#ffb000]">{exp.period}</span>
                      <span className="text-[10px] px-2 py-0.5 bg-[#00f0ff]/15 text-[#00f0ff] border border-[#00f0ff]/40">
                        {exp.status}
                      </span>
                    </div>
                    <h4 className="font-pixel text-xs text-white leading-snug">{exp.company}</h4>
                    <div className="text-xs text-slate-300">{exp.role} · {exp.location}</div>
                    <ul className="space-y-1.5 text-[11px] text-slate-300 pt-2 border-t border-white/10">
                      {exp.highlights.slice(0, 4).map((h, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-[#ffb000]">▸</span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== 2. FORGE-IV (SKILLS & RUNTIME MATRIX) ==================== */}
          {planetId === "stack" && (
            <div className="space-y-6 font-mono-code">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-[#080c17] border-2 border-[#00f0ff]/60 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-[#00f0ff]">
                    <Boxes className="w-5 h-5" />
                    <span className="font-pixel text-[11px]">MOBILE &amp; FULL-STACK</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Production Flutter mobile apps, Next.js / React frontends, GraphQL APIs, and Microsoft Store WACK-certified Windows MSIX packaging.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                    {["Flutter", "Dart", "Next.js", "React", "GraphQL", "MSIX / WACK"].map((t) => (
                      <span key={t} className="px-2 py-1 text-[10px] bg-[#00f0ff]/10 border border-[#00f0ff]/35 text-[#7dd3fc]">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-[#080c17] border-2 border-[#ff5038]/60 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-[#ff5038]">
                    <Server className="w-5 h-5" />
                    <span className="font-pixel text-[11px]">BACKEND &amp; SYSTEMS</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Event-driven microservices, PostgreSQL / Redis / MongoDB topologies, idempotency layers, and zero-drop Shopify HMAC webhooks.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                    {["Node.js", "Python", "SQL", "C", "PostgreSQL", "Redis", "Docker"].map((t) => (
                      <span key={t} className="px-2 py-1 text-[10px] bg-[#ff5038]/10 border border-[#ff5038]/35 text-[#fda4af]">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-[#080c17] border-2 border-[#ffb000]/60 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-[#ffb000]">
                    <Cpu className="w-5 h-5" />
                    <span className="font-pixel text-[11px]">AI &amp; CLOUD TOPOLOGY</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Hybrid edge+cloud AI (LiteRT-LM Gemma + Gemini), autonomous multi-agent SDLC loops, AST RAG, ChromaDB, GCP, AWS &amp; Firebase.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                    {["LiteRT-LM", "Firebase AI", "ChromaDB", "AST RAG", "FastAPI", "GCP / AWS"].map((t) => (
                      <span key={t} className="px-2 py-1 text-[10px] bg-[#ffb000]/10 border border-[#ffb000]/35 text-[#fde68a]">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Verified Matrix */}
              <div className="bg-[#080c17] border-2 border-white/20 p-6">
                <div className="font-pixel text-xs text-white mb-4">VERIFIED PRODUCTION PROFICIENCIES</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                  <div className="p-4 bg-black/50 border border-white/10 space-y-2">
                    <div className="text-[#ffb000] font-bold">LANGUAGES</div>
                    {portfolioConfig.skills.confirmedSkills.languages.map((l) => (
                      <div key={l.name} className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white">{l.name}</span>
                        <span className="text-[#39ff14]">VERIFIED</span>
                      </div>
                    ))}
                  </div>
                  <div className="p-4 bg-black/50 border border-white/10 space-y-2">
                    <div className="text-[#00f0ff] font-bold">FRAMEWORKS</div>
                    {portfolioConfig.skills.confirmedSkills.frameworks.map((f) => (
                      <div key={f.name} className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white">{f.name}</span>
                        <span className="text-[#00f0ff]">PRODUCTION</span>
                      </div>
                    ))}
                  </div>
                  <div className="p-4 bg-black/50 border border-white/10 space-y-2">
                    <div className="text-[#39ff14] font-bold">CLOUD &amp; DATABASES</div>
                    {portfolioConfig.skills.confirmedSkills.cloudBackendDatabases.map((c) => (
                      <div key={c.name} className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white">{c.name}</span>
                        <span className="text-purple-300">DEPLOYED</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 3. AETHEL-IX (11 ENTERPRISE DEPLOYMENTS) ==================== */}
          {planetId === "enterprise" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {portfolioConfig.projects
                .filter((p) => !p.isPersonal)
                .map((proj, idx) => (
                  <PixelProjectCard key={proj.id} proj={proj} idx={idx} isPersonal={false} />
                ))}
            </div>
          )}

          {/* ==================== 4. NEMESIS (RETROGRADE: 4 PERSONAL & AI LABS) ==================== */}
          {planetId === "nemesis" && (
            <div className="space-y-6">
              <div className="p-4 bg-[#ff1e56]/10 border-2 border-[#ff1e56]/50 font-mono-code text-xs text-rose-200 flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-[#ffb000] shrink-0" />
                <span>
                  RETROGRADE ORBIT ANOMALY DETECTED — Independent AI Systems, Google Hackathon Builds &amp; Open-Source Labs engineered by Ishwar Patro.
                </span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {portfolioConfig.projects
                  .filter((p) => p.isPersonal)
                  .map((proj, idx) => (
                    <PixelProjectCard key={proj.id} proj={proj} idx={idx} isPersonal={true} />
                  ))}
              </div>
            </div>
          )}

          {/* ==================== 5. RELAY-07 (SEARCHABLE RETRO TERMINAL) ==================== */}
          {planetId === "terminal" && (
            <RetroTerminal
              onWarpToPlanet={onSwitchPlanet}
              exploredCount={exploredCount}
              shardsCollected={shardsCollected}
            />
          )}

          {/* ==================== 6. BEACON-0 (ORBITAL COMMS & CONTACT) ==================== */}
          {planetId === "contact" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Direct Recruiter Channels & Status */}
              <div className="lg:col-span-5 space-y-4 font-mono-code">
                <div className="pixel-box bg-[#080c17] border-2 border-[#a855f7]/60 p-5 space-y-4">
                  <div className="font-pixel text-[11px] text-[#a855f7]">RECRUITER QUICK CONNECT</div>
                  <div className="p-3 bg-black/50 border border-white/10 space-y-1">
                    <div className="text-[10px] text-slate-400">AVAILABILITY STATUS</div>
                    <div className="text-xs text-[#39ff14] font-bold flex items-center gap-2">
                      <span className="w-2 h-2 bg-[#39ff14] beacon-active" />
                      <span>OPEN TO SDE / FULL-STACK / AI ROLES</span>
                    </div>
                  </div>
                  <div className="p-3 bg-black/50 border border-white/10 space-y-1">
                    <div className="text-[10px] text-slate-400">LOCATION</div>
                    <div className="text-xs text-white font-semibold">Bangalore, India (Remote / On-Site)</div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onCopyEmail();
                        window.location.href = `mailto:${portfolioConfig.email}?subject=Portfolio%20Transmission`;
                      }}
                      className="w-full min-h-[44px] px-4 py-2.5 bg-[#ffb000] hover:bg-[#ffc933] border-2 border-[#fff7ed] text-black font-pixel text-[10px] inline-flex items-center justify-center gap-2 shadow-[4px_4px_0px_#000] cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>OPEN EMAIL CLIENT</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCopyEmail}
                      className="w-full min-h-[44px] px-4 py-2.5 bg-white/5 hover:bg-white/15 border-2 border-white/25 text-white text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Copy className="w-4 h-4 text-[#00f0ff]" />
                      <span>{portfolioConfig.email}</span>
                    </button>
                    <div className="grid grid-cols-2 gap-2.5">
                      <a
                        href={portfolioConfig.socialLinks.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-[44px] px-3 py-2 bg-[#00f0ff]/10 hover:bg-[#00f0ff]/25 border-2 border-[#00f0ff]/50 text-[#00f0ff] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <Linkedin className="w-4 h-4" />
                        <span>LINKEDIN</span>
                      </a>
                      <a
                        href={portfolioConfig.socialLinks.github}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-[44px] px-3 py-2 bg-white/5 hover:bg-white/15 border-2 border-white/25 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <Github className="w-4 h-4" />
                        <span>GITHUB</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Full-Width Retro Pixel Transmission Console */}
              <div className="lg:col-span-7">
                <ContactForm />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Quick Warp Bar */}
      <div className="px-4 py-2.5 bg-[#060912] border-t-2 border-white/15 flex items-center gap-2 overflow-x-auto shrink-0">
        <span className="font-pixel text-[9px] text-slate-400 shrink-0 mr-1">SECTIONS:</span>
        {CELESTIAL_BODIES.map((b) => {
          const active = b.id === planetId;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onSwitchPlanet(b.id)}
              className={`min-h-[36px] px-3 py-1 font-mono-code text-[11px] border shrink-0 transition-colors cursor-pointer ${
                active
                  ? "bg-white text-black font-bold border-white"
                  : "bg-white/5 text-slate-300 border-white/15 hover:border-white/40 hover:text-white"
              }`}
            >
              {b.shortNavLabel}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
