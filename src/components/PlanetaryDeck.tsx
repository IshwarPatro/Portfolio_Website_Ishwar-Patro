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

  return (
    <div
      className={`m3-card p-6 sm:p-7 flex flex-col justify-between relative font-ui ${
        isFeatured ? "lg:col-span-2 border-amber-400/50 bg-gradient-to-br from-[#171429] via-[#111726] to-[#111b2e]" : isPersonal ? "border-rose-500/35" : ""
      }`}
    >
      <div>
        {/* Material 3 Metadata Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 mb-4 border-b border-white/10 font-mono-code text-[11px]">
          <div className="flex items-center gap-2.5">
            <span
              className={`neu-inset rounded-lg font-bold text-xs px-2.5 py-1 ${
                isPersonal ? "text-rose-400" : "text-cyan-400"
              }`}
            >
              {String(idx + 1).padStart(2, "0")}
            </span>
            <span className="text-slate-200 font-semibold">
              {proj.clientOrOrg || proj.category.split("·")[0].trim()}
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span className="m3-chip px-2.5 py-0.5 text-[10px] uppercase">{proj.badgeHighlight || proj.status}</span>
            <span className="text-amber-400 font-bold">{proj.year || "2026"}</span>
          </div>
        </div>

        <h3
          className={`font-heading font-bold tracking-tight leading-snug text-white mb-2.5 ${
            isFeatured ? "text-xl sm:text-2xl text-amber-300" : "text-lg sm:text-xl"
          }`}
        >
          {proj.title}
        </h3>

        <p className="text-slate-300 text-sm leading-relaxed mb-5">
          {proj.description}
        </p>

        {/* Architecture Bullets inside Neumorphic Recessed Well */}
        <div
          className={`neu-inset rounded-2xl p-4 space-y-2 mb-5 text-xs sm:text-sm text-slate-200 ${
            isFeatured ? "grid grid-cols-1 md:grid-cols-2 gap-3 space-y-0" : ""
          }`}
        >
          {proj.architectureDetails.slice(0, isFeatured ? 6 : 3).map((d, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className={isPersonal ? "text-amber-400 font-bold" : "text-cyan-400 font-bold"}>▸</span>
              <span className="leading-snug">{d}</span>
            </div>
          ))}
        </div>

        {/* Material 3 Tonal Chips */}
        <div className="flex flex-wrap gap-1.5 mb-5">
          {proj.tags.map((tag) => (
            <span
              key={tag}
              className="m3-chip px-3 py-1 text-[11px] font-medium"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Action Footer with Skeuomorphic 3D Buttons */}
      <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-400 font-mono-code truncate max-w-[55%]">
          {proj.impactMetrics[0] || "VERIFIED RELEASE"}
        </span>
        <div className="flex flex-wrap items-center gap-2 pb-0.5">
          {proj.githubUrl && (
            <a
              href={proj.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="skeuo-btn skeuo-btn-dark min-h-[38px] px-3.5 py-1.5 inline-flex items-center gap-1.5 font-heading font-semibold text-xs"
            >
              <Github className="w-3.5 h-3.5" />
              <span>Repo</span>
            </a>
          )}
          {proj.apkUrl && (
            <a
              href={proj.apkUrl}
              target="_blank"
              rel="noreferrer"
              className="skeuo-btn skeuo-btn-green min-h-[38px] px-3.5 py-1.5 inline-flex items-center gap-1.5 font-heading font-semibold text-xs"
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
              className={`skeuo-btn min-h-[38px] px-4 py-1.5 inline-flex items-center gap-1.5 font-heading font-bold text-xs ${
                isPersonal ? "skeuo-btn-amber" : "skeuo-btn-cyan"
              }`}
            >
              <span>
                {proj.link.includes("github.com")
                  ? "View Repo"
                  : proj.link.includes(".web.app")
                  ? "Live Web App"
                  : "View Store"}
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span className="neu-inset rounded-xl px-3 py-1.5 text-slate-400 font-mono-code text-[11px] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Internal Core</span>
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
      {/* Top Glassmorphic Cockpit Bar */}
      <div
        className="glass-hud px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 font-ui"
        style={{ borderBottomColor: `${body.primaryColor}55` }}
      >
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onClose}
            className="skeuo-btn skeuo-btn-dark min-h-[40px] px-4 py-1.5 font-heading font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Orbit</span>
          </button>
          <div className="hidden sm:flex flex-col">
            <span className="font-heading font-bold text-sm" style={{ color: body.primaryColor }}>
              {`${body.sectionLabel} · ${body.name}`}
            </span>
            <span className="font-mono-code text-[10px] text-slate-400">
              {body.atmosphere}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono-code text-[11px] text-slate-300">
          <span className="neu-inset rounded-xl px-3 py-1">
            {body.coordinates}
          </span>
          <span className="hidden md:inline text-slate-400">[ESC]</span>
        </div>
      </div>

      {/* Scrollable Planetary Surface Content */}
      <div className="flex-1 overflow-y-auto terminal-scroll px-4 sm:px-8 py-6 sm:py-8 font-ui">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Glassmorphic Hero Banner */}
          <div
            className="glass-card rounded-3xl p-6 sm:p-8 relative overflow-hidden"
            style={{
              borderColor: `${body.primaryColor}55`,
            }}
          >
            <div className="font-mono-code text-xs uppercase tracking-widest mb-2 flex items-center gap-2" style={{ color: body.primaryColor }}>
              <span className="skeuo-led w-2.5 h-2.5" style={{ backgroundColor: body.primaryColor }} />
              <span>{`${body.code} · ${body.name}`}</span>
            </div>
            <h2 className="font-heading font-extrabold tracking-tight text-2xl sm:text-4xl text-white leading-tight mb-2">
              {body.sectionLabel}
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-3xl">
              {body.subtitle}
            </p>
          </div>

          {/* ==================== 1. DYSON PRIME (IDENTITY, BIO & EXPERIENCE) ==================== */}
          {planetId === "dyson" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 neu-surface rounded-2xl p-6 sm:p-7 space-y-4">
                  <div className="font-mono-code text-xs font-bold uppercase tracking-wider text-amber-400">Commander Dossier</div>
                  <h3 className="font-heading font-bold text-2xl sm:text-3xl text-white tracking-tight">{portfolioConfig.name}</h3>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {portfolioConfig.about.bio}
                  </p>
                  <p className="neu-inset rounded-xl p-4 text-xs sm:text-sm text-slate-300 leading-relaxed border-l-2 border-amber-400">
                    {portfolioConfig.about.engineeringPhilosophy}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onResumeDownload}
                      className="skeuo-btn skeuo-btn-amber min-h-[44px] px-5 py-2.5 font-heading font-bold text-xs uppercase tracking-wide inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download Resume</span>
                    </button>
                    <a
                      href={portfolioConfig.socialLinks.github}
                      target="_blank"
                      rel="noreferrer"
                      className="skeuo-btn skeuo-btn-dark min-h-[44px] px-4 py-2.5 font-heading font-semibold text-xs inline-flex items-center gap-2"
                    >
                      <Github className="w-4 h-4" />
                      <span>GitHub</span>
                    </a>
                    <a
                      href={portfolioConfig.socialLinks.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="skeuo-btn skeuo-btn-cyan min-h-[44px] px-4 py-2.5 font-heading font-bold text-xs inline-flex items-center gap-2"
                    >
                      <Linkedin className="w-4 h-4" />
                      <span>LinkedIn</span>
                    </a>
                  </div>
                </div>

                <div className="lg:col-span-5 m3-card p-6 space-y-4">
                  <div className="font-mono-code text-xs font-bold uppercase tracking-wider text-cyan-400">Core Focus Sectors</div>
                  <div className="space-y-3">
                    {portfolioConfig.coreFocusAreas.map((area) => (
                      <div key={area.title} className="neu-inset rounded-xl p-3.5">
                        <div className="text-sm font-heading font-bold text-white mb-1">{area.title}</div>
                        <div className="text-xs text-slate-400 leading-relaxed">{area.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Experience & Education */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {portfolioConfig.experience.map((exp) => (
                  <div key={exp.company} className="m3-card p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-code text-xs font-bold text-amber-400">{exp.period}</span>
                      <span className="m3-chip text-[11px] px-3 py-0.5 text-cyan-300 font-medium">
                        {exp.status}
                      </span>
                    </div>
                    <h4 className="font-heading font-bold text-lg text-white leading-snug">{exp.company}</h4>
                    <div className="text-xs font-mono-code text-slate-400">{exp.role} · {exp.location}</div>
                    <ul className="neu-inset rounded-xl p-4 space-y-2 text-xs sm:text-sm text-slate-200">
                      {exp.highlights.slice(0, 4).map((h, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-amber-400 font-bold">▸</span>
                          <span className="leading-snug">{h}</span>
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
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="m3-card p-6 space-y-3 border-cyan-500/30">
                  <div className="flex items-center gap-2.5 text-cyan-400">
                    <Boxes className="w-5 h-5" />
                    <span className="font-heading font-bold text-base text-white">Mobile &amp; Full-Stack</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Production Flutter mobile apps, Next.js / React frontends, GraphQL APIs, and Microsoft Store WACK-certified Windows MSIX packaging.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-3 border-t border-white/10">
                    {["Flutter", "Dart", "Next.js", "React", "GraphQL", "MSIX / WACK"].map((t) => (
                      <span key={t} className="m3-chip px-2.5 py-1 text-[11px] text-cyan-200">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="m3-card p-6 space-y-3 border-rose-500/30">
                  <div className="flex items-center gap-2.5 text-rose-400">
                    <Server className="w-5 h-5" />
                    <span className="font-heading font-bold text-base text-white">Backend &amp; Systems</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Event-driven microservices, PostgreSQL / Redis / MongoDB topologies, idempotency layers, and zero-drop Shopify HMAC webhooks.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-3 border-t border-white/10">
                    {["Node.js", "Python", "SQL", "C", "PostgreSQL", "Redis", "Docker"].map((t) => (
                      <span key={t} className="m3-chip px-2.5 py-1 text-[11px] text-rose-200">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="m3-card p-6 space-y-3 border-amber-500/30">
                  <div className="flex items-center gap-2.5 text-amber-400">
                    <Cpu className="w-5 h-5" />
                    <span className="font-heading font-bold text-base text-white">AI &amp; Cloud Topology</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Hybrid edge+cloud AI (LiteRT-LM Gemma + Gemini), autonomous multi-agent SDLC loops, AST RAG, ChromaDB, GCP, AWS &amp; Firebase.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-3 border-t border-white/10">
                    {["LiteRT-LM", "Firebase AI", "ChromaDB", "AST RAG", "FastAPI", "GCP / AWS"].map((t) => (
                      <span key={t} className="m3-chip px-2.5 py-1 text-[11px] text-amber-200">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Verified Matrix */}
              <div className="neu-surface rounded-2xl p-6">
                <div className="font-heading font-bold text-base text-white mb-4">Verified Production Proficiencies</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 font-mono-code text-xs">
                  <div className="neu-inset rounded-xl p-4 space-y-2">
                    <div className="text-amber-400 font-bold">LANGUAGES</div>
                    {portfolioConfig.skills.confirmedSkills.languages.map((l) => (
                      <div key={l.name} className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white">{l.name}</span>
                        <span className="text-emerald-400">VERIFIED</span>
                      </div>
                    ))}
                  </div>
                  <div className="neu-inset rounded-xl p-4 space-y-2">
                    <div className="text-cyan-400 font-bold">FRAMEWORKS</div>
                    {portfolioConfig.skills.confirmedSkills.frameworks.map((f) => (
                      <div key={f.name} className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white">{f.name}</span>
                        <span className="text-cyan-400">PRODUCTION</span>
                      </div>
                    ))}
                  </div>
                  <div className="neu-inset rounded-xl p-4 space-y-2">
                    <div className="text-emerald-400 font-bold">CLOUD &amp; DATABASES</div>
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
                <div className="neu-surface rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <span className="skeuo-led skeuo-led-green w-2.5 h-2.5" />
                    <div className="font-heading font-bold text-sm text-purple-300 uppercase tracking-wider">Recruiter Quick Connect</div>
                  </div>
                  <div className="neu-inset rounded-xl p-3.5 space-y-1">
                    <div className="text-[10px] font-mono-code text-slate-400">AVAILABILITY STATUS</div>
                    <div className="text-xs text-emerald-400 font-bold flex items-center gap-2">
                      <span className="skeuo-led skeuo-led-green w-2 h-2 beacon-active" />
                      <span>Open to SDE / Full-Stack / AI Roles</span>
                    </div>
                  </div>
                  <div className="neu-inset rounded-xl p-3.5 space-y-1">
                    <div className="text-[10px] font-mono-code text-slate-400">LOCATION</div>
                    <div className="text-sm text-white font-semibold">Bangalore, India (Remote / On-Site)</div>
                  </div>

                  <div className="space-y-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onCopyEmail();
                        window.location.href = `mailto:${portfolioConfig.email}?subject=Portfolio%20Transmission`;
                      }}
                      className="skeuo-btn skeuo-btn-amber w-full min-h-[44px] px-4 py-2.5 font-heading font-bold text-xs uppercase tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Open Email Client</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCopyEmail}
                      className="skeuo-btn skeuo-btn-dark w-full min-h-[44px] px-4 py-2.5 text-xs font-mono-code inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Copy className="w-4 h-4 text-cyan-400" />
                      <span>{portfolioConfig.email}</span>
                    </button>
                    <div className="grid grid-cols-2 gap-3">
                      <a
                        href={portfolioConfig.socialLinks.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="skeuo-btn skeuo-btn-cyan min-h-[44px] px-3 py-2 text-xs font-heading font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <Linkedin className="w-4 h-4" />
                        <span>LinkedIn</span>
                      </a>
                      <a
                        href={portfolioConfig.socialLinks.github}
                        target="_blank"
                        rel="noreferrer"
                        className="skeuo-btn skeuo-btn-dark min-h-[44px] px-3 py-2 text-xs font-heading font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <Github className="w-4 h-4" />
                        <span>GitHub</span>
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

      {/* Bottom Glassmorphic Quick Warp Bar with Skeuo Switches */}
      <div className="glass-hud px-4 py-3 flex items-center gap-2 overflow-x-auto shrink-0 font-ui">
        <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">Sections</span>
        {CELESTIAL_BODIES.map((b) => {
          const active = b.id === planetId;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onSwitchPlanet(b.id)}
              className={`skeuo-btn min-h-[36px] px-3.5 py-1 font-heading text-xs shrink-0 cursor-pointer ${
                active ? "skeuo-btn-active font-bold" : "skeuo-btn-dark font-medium"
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
