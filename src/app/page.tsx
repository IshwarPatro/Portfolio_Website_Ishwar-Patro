"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  CloudLightning,
  CloudRain,
  Copy,
  Download,
  Github,
  Linkedin,
  Moon,
  Search,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import StopMotionStage, {
  TimeOfDay,
  WeatherMode,
} from "@/components/StopMotionStage";
import { useCoastalAudio } from "@/components/coastal/useCoastalAudio";
import ContactForm from "@/components/ContactForm";
import SunkenSubTerminal from "@/components/SunkenSubTerminal";
import { portfolioConfig, ProjectItem } from "@/config/portfolio.config";

const SKILL_GROUPS = [
  {
    title: "Languages",
    items: [
      { name: "Dart", level: 95 },
      { name: "JavaScript / TypeScript", level: 92 },
      { name: "Python", level: 88 },
      { name: "SQL", level: 86 },
      { name: "C", level: 78 },
    ],
  },
  {
    title: "Frameworks & Architecture",
    items: [
      { name: "Flutter & BLoC", level: 96 },
      { name: "Node.js & Express", level: 90 },
      { name: "Next.js & React", level: 88 },
      { name: "FastAPI", level: 84 },
      { name: "GraphQL & REST APIs", level: 88 },
    ],
  },
  {
    title: "Cloud, Data & Delivery",
    items: [
      { name: "GCP & Firebase", level: 90 },
      { name: "PostgreSQL & MongoDB", level: 86 },
      { name: "Redis & MySQL / MSSQL", level: 82 },
      { name: "Docker, Nginx & Jenkins", level: 84 },
      { name: "AWS & MSIX Store Packaging", level: 85 },
    ],
  },
  {
    title: "AI & Autonomous Systems",
    items: [
      { name: "Multi-Agent SDLC & MCP", level: 90 },
      { name: "AST Code RAG & ChromaDB", level: 88 },
      { name: "LiteRT-LM On-Device AI", level: 86 },
      { name: "Firebase AI Logic (Gemini)", level: 90 },
      { name: "Shopify HMAC Webhooks", level: 92 },
    ],
  },
];

export default function Home() {
  const prefersReducedMotion = useReducedMotion();
  const depthRef = useRef<number>(0);
  const manualTimeRef = useRef<boolean>(false);
  const manualWeatherRef = useRef<boolean>(false);

  const [depthMeters, setDepthMeters] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("night");
  const [weather, setWeather] = useState<WeatherMode>("clear");
  const [blrTemp, setBlrTemp] = useState<number | null>(null);
  const [filter, setFilter] = useState<"all" | "company" | "personal">("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const { audioOn, toggleAudio } = useCoastalAudio(weather);

  // Sync Day/Sunset/Night & Weather live to Bangalore (Asia/Kolkata, 12.9716°N, 77.5946°E)
  useEffect(() => {
    const getBangaloreHour = () => {
      try {
        const istHour = Number(
          new Intl.DateTimeFormat("en-US", {
            timeZone: "Asia/Kolkata",
            hour: "numeric",
            hour12: false,
          }).format(new Date())
        );
        return Number.isNaN(istHour) ? new Date().getHours() : istHour;
      } catch {
        return new Date().getHours();
      }
    };

    const hr = getBangaloreHour();
    if (hr >= 17 && hr < 19) setTimeOfDay("sunset");
    else if (hr >= 19 || hr < 6) setTimeOfDay("night");
    else setTimeOfDay("day");

    // Fetch live Bangalore weather from Open-Meteo (free, no API key required)
    const controller = new AbortController();
    fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=12.9716&longitude=77.5946&current=temperature_2m,is_day,weather_code&timezone=Asia%2FKolkata",
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.current) return;
        const { temperature_2m, is_day, weather_code } = data.current;
        if (typeof temperature_2m === "number") {
          setBlrTemp(Math.round(temperature_2m));
        }
        // WMO Weather Code mapping: 95-99 Thunderstorm -> storm, 51-82 Rain/Drizzle/Showers -> rain
        if (!manualWeatherRef.current) {
          if (weather_code >= 95) setWeather("storm");
          else if ((weather_code >= 51 && weather_code <= 67) || (weather_code >= 80 && weather_code <= 82)) {
            setWeather("rain");
          } else {
            setWeather("clear");
          }
        }
        if (!manualTimeRef.current) {
          if (is_day === 0) setTimeOfDay("night");
          else if (hr >= 17 && hr < 19) setTimeOfDay("sunset");
          else setTimeOfDay("day");
        }
      })
      .catch(() => {
        // Fallback silently to Bangalore local clock if offline
      });

    return () => controller.abort();
  }, []);

  const cycleTimeOfDay = () => {
    manualTimeRef.current = true;
    setTimeOfDay((prev) => (prev === "day" ? "sunset" : prev === "sunset" ? "night" : "day"));
  };

  const cycleWeather = () => {
    manualWeatherRef.current = true;
    setWeather((prev) => (prev === "clear" ? "rain" : prev === "rain" ? "storm" : "clear"));
  };

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const prog = maxScroll > 0 ? Math.max(0, Math.min(1, window.scrollY / maxScroll)) : 0;
      depthRef.current = prog;
      setDepthMeters(Math.round(prog * 2400));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleResumeDownload = () => {
    const link = document.createElement("a");
    link.href = "/Ishwar_Patro_Resume.pdf";
    link.download = "Ishwar_Patro_Software_Engineer_Resume.pdf";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(portfolioConfig.email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const filteredProjects = useMemo(() => {
    if (filter === "company") return portfolioConfig.projects.filter((p) => !p.isPersonal);
    if (filter === "personal") return portfolioConfig.projects.filter((p) => p.isPersonal);
    return portfolioConfig.projects;
  }, [filter]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return portfolioConfig.projects
      .filter((p) =>
        `${p.title} ${p.description} ${p.tags.join(" ")} ${p.clientOrOrg || ""}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 8);
  }, [searchQuery]);

  const depthZone =
    depthMeters < 200
      ? "Shoreline"
      : depthMeters < 850
      ? "Coral Reef"
      : depthMeters < 1700
      ? "Open Sea"
      : "Abyss";

  return (
    <div className="relative min-h-screen text-[#F2EEDB] font-ui">
      <StopMotionStage depthRef={depthRef} timeOfDay={timeOfDay} weather={weather} />

      {/* Minimal Frosted Glass Top Navigation */}
      <header className="fixed top-0 inset-x-0 z-40 ocean-glass">
        <nav className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="font-heading font-semibold text-base text-[#F0EFE0] tracking-tight">
            Ishwar Patro
          </a>

          <div className="hidden sm:flex items-center gap-7 text-sm text-[#CFEAE0]/80">
            <a href="#experience" className="hover:text-[#F0EFE0] transition-colors">Experience</a>
            <a href="#skills" className="hover:text-[#F0EFE0] transition-colors">Skills</a>
            <a href="#work" className="hover:text-[#F0EFE0] transition-colors">Work</a>
            <a href="#contact" className="hover:text-[#F0EFE0] transition-colors">Contact</a>
            <a href="#terminal" className="hover:text-[#F0EFE0] transition-colors">Terminal</a>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden lg:inline font-mono-code text-xs text-[#CFEAE0]/75 tabular-nums mr-1">
              {blrTemp !== null ? `BLR ${blrTemp}°C · ` : "BLR · "}
              {depthMeters}m
            </span>

            {/* Minimal Day / Sunset / Night Toggle */}
            <button
              type="button"
              onClick={cycleTimeOfDay}
              title={`Time: ${timeOfDay} (click to switch)`}
              aria-label={`Switch time of day (current: ${timeOfDay})`}
              className="min-h-[38px] px-2 text-xs text-[#F0EFE0]/80 hover:text-[#F0EFE0] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {timeOfDay === "day" ? (
                <Sun className="w-4 h-4 text-[#FFE8A3]" />
              ) : timeOfDay === "sunset" ? (
                <Sunset className="w-4 h-4 text-[#FFAE7A]" />
              ) : (
                <Moon className="w-4 h-4 text-[#83D7EA]" />
              )}
              <span className="hidden md:inline capitalize">{timeOfDay}</span>
            </button>

            {/* Minimal Weather Toggle (Clear / Rain / Storm) */}
            <button
              type="button"
              onClick={cycleWeather}
              title={`Weather: ${weather} (click to switch)`}
              aria-label={`Switch weather (current: ${weather})`}
              className="min-h-[38px] px-2 text-xs text-[#F0EFE0]/80 hover:text-[#F0EFE0] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {weather === "storm" ? (
                <CloudLightning className="w-4 h-4 text-[#83D7EA]" />
              ) : weather === "rain" ? (
                <CloudRain className="w-4 h-4 text-[#83D7EA]" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-[#CFEAE0]/80" />
              )}
              <span className="hidden md:inline capitalize">{weather}</span>
            </button>

            {/* Optional Subtle Ocean Ambience Audio Toggle (Muted by Default) */}
            <button
              type="button"
              onClick={toggleAudio}
              title={audioOn ? "Mute coastal ambience" : "Play subtle ocean ambience"}
              aria-label={audioOn ? "Mute coastal ambience" : "Unmute coastal ambience"}
              className="min-h-[38px] min-w-[36px] px-1.5 text-xs text-[#F2EEDB]/75 hover:text-[#F2EEDB] inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              {audioOn ? (
                <Volume2 className="w-4 h-4 text-[#78C7D4]" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search portfolio"
              className="min-h-[38px] min-w-[38px] px-2 text-sm text-[#F0EFE0]/85 hover:text-[#F0EFE0] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline text-xs font-mono-code text-[#CFEAE0]/65">⌘K</span>
            </button>
          </div>
        </nav>
      </header>

      <main id="top" className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8">
        {/* ================= HERO (Sunlit Beach & Surface) ================= */}
        <section className="min-h-[92vh] flex flex-col justify-center pt-24 pb-16">
          <div className="max-w-3xl space-y-7">
            <h1 className="font-heading font-semibold text-5xl sm:text-7xl md:text-[5.25rem] text-[#F0EFE0] tracking-[-0.035em] leading-[1.02]">
              Ishwar Patro
            </h1>

            <p className="text-lg sm:text-2xl text-[#F0EFE0]/90 font-normal leading-relaxed max-w-2xl">
              Software Engineer based in Bangalore. Three years shipping production Flutter apps, Node.js backend systems, and autonomous AI tools.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#work"
                className="ocean-btn-primary min-h-[48px] px-6 py-3 font-heading font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <span>View Selected Work</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={handleResumeDownload}
                className="ocean-btn-secondary min-h-[48px] px-5 py-3 font-heading font-medium text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Resume</span>
              </button>
              <div className="flex items-center gap-5 pl-2 text-sm text-[#CFEAE0]/85">
                <a
                  href={portfolioConfig.socialLinks.github}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#F0EFE0] transition-colors inline-flex items-center gap-1.5"
                >
                  <Github className="w-4 h-4" />
                  <span>GitHub</span>
                </a>
                <a
                  href={portfolioConfig.socialLinks.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#F0EFE0] transition-colors inline-flex items-center gap-1.5"
                >
                  <Linkedin className="w-4 h-4" />
                  <span>LinkedIn</span>
                </a>
              </div>
            </div>
          </div>

          {/* Clean Typographic Summary Bar — No Boxes */}
          <div className="mt-20 pt-8 border-t border-[#F0EFE0]/20 grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
            <div>
              <div className="font-heading text-2xl sm:text-3xl font-semibold text-[#F0EFE0]">11</div>
              <div className="text-[#CFEAE0]/75 mt-1">Company deployments</div>
            </div>
            <div>
              <div className="font-heading text-2xl sm:text-3xl font-semibold text-[#F0EFE0]">4</div>
              <div className="text-[#CFEAE0]/75 mt-1">Personal &amp; AI labs</div>
            </div>
            <div>
              <div className="font-heading text-2xl sm:text-3xl font-semibold text-[#F0EFE0]">3+ yrs</div>
              <div className="text-[#CFEAE0]/75 mt-1">Production engineering</div>
            </div>
            <div>
              <div className="font-heading text-2xl sm:text-3xl font-semibold text-[#F0EFE0]">8.01</div>
              <div className="text-[#CFEAE0]/75 mt-1">B.Tech CSE, NIST</div>
            </div>
          </div>
        </section>

        {/* ================= EXPERIENCE (Shallow Coral Reef) ================= */}
        <section id="experience" className="py-24 sm:py-32 scroll-mt-20 border-t border-[#CFEAE0]/15">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4">
              <h2 className="font-heading font-semibold text-3xl sm:text-4xl text-[#F0EFE0] tracking-tight sticky top-24">
                Experience
              </h2>
            </div>

            <div className="lg:col-span-8 divide-y divide-[#CFEAE0]/15">
              {portfolioConfig.experience.map((exp) => (
                <div key={exp.company} className="py-8 first:pt-0 last:pb-0 space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-heading font-semibold text-xl sm:text-2xl text-[#F0EFE0]">
                      {exp.company}
                    </h3>
                    <span className="font-mono-code text-xs text-[#83D7EA]">{exp.period}</span>
                  </div>
                  <div className="text-sm text-[#CFEAE0]/80">
                    {exp.role} · {exp.location}
                  </div>
                  <ul className="space-y-2.5 text-sm sm:text-base text-[#F0EFE0]/85 leading-relaxed pt-1">
                    {exp.highlights.map((h, i) => (
                      <li key={i} className="pl-4 border-l border-[#83D7EA]/40">
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= SKILLS (Coral Reef / Open Sea — Clean Typographic Matrix, Zero Pill Spam) ================= */}
        <section id="skills" className="py-24 sm:py-32 scroll-mt-20 border-t border-[#CFEAE0]/15">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-3">
              <h2 className="font-heading font-semibold text-3xl sm:text-4xl text-[#F0EFE0] tracking-tight lg:sticky lg:top-24">
                Skills
              </h2>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-12">
              {SKILL_GROUPS.map((group) => (
                <div key={group.title} className="space-y-4">
                  <h3 className="font-heading font-semibold text-lg text-[#F0EFE0] pb-2 border-b border-[#F0EFE0]/25">
                    {group.title}
                  </h3>
                  <div className="space-y-3.5">
                    {group.items.map((skill) => (
                      <div key={skill.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-[#F0EFE0]">{skill.name}</span>
                          <span className="font-mono-code text-xs text-[#F0EFE0]/85 tabular-nums">
                            {skill.level}%
                          </span>
                        </div>
                        <div className="h-[2px] w-full bg-[#F0EFE0]/20 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#83D7EA] to-[#F0EFE0]"
                            style={{ width: `${skill.level}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= SELECTED WORK (Twilight Shelf — Open Editorial List, Zero Card Soup) ================= */}
        <section id="work" className="py-24 sm:py-32 scroll-mt-20 border-t border-[#CFEAE0]/15 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <h2 className="font-heading font-semibold text-3xl sm:text-4xl text-[#F0EFE0] tracking-tight">
              Selected Work
            </h2>

            {/* Clean Underline Filter Bar — Zero Pills */}
            <div className="flex items-center gap-6 text-sm border-b border-[#CFEAE0]/15">
              {[
                { id: "all", label: `All (${portfolioConfig.projects.length})` },
                { id: "company", label: `Company (${portfolioConfig.projects.filter((p) => !p.isPersonal).length})` },
                { id: "personal", label: `Personal & AI (${portfolioConfig.projects.filter((p) => p.isPersonal).length})` },
              ].map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id as "all" | "company" | "personal")}
                    className={`pb-3 -mb-px transition-colors cursor-pointer ${
                      active
                        ? "text-[#F0EFE0] font-semibold border-b-2 border-[#83D7EA]"
                        : "text-[#CFEAE0]/60 hover:text-[#F0EFE0]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clean Editorial Rows */}
          <div className="divide-y divide-[#CFEAE0]/15">
            {filteredProjects.map((proj: ProjectItem, idx: number) => (
              <article
                key={proj.id}
                className="py-9 first:pt-2 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 group"
              >
                {/* Left Meta Column */}
                <div className="lg:col-span-3 space-y-1.5 font-mono-code text-xs">
                  <div className="text-[#83D7EA]">
                    {String(idx + 1).padStart(2, "0")} · {proj.year || "2026"}
                  </div>
                  <div className="text-[#CFEAE0]/80">
                    {proj.clientOrOrg || (proj.isPersonal ? "Personal Lab" : "Enterprise")}
                  </div>
                  {proj.isFeaturedPersonal && (
                    <div className="text-[#F0EFE0] font-semibold pt-1">Flagship Project</div>
                  )}
                </div>

                {/* Right Editorial Content Column */}
                <div className="lg:col-span-9 space-y-3.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h3 className="font-heading font-semibold text-xl sm:text-2xl text-[#F0EFE0] group-hover:text-[#83D7EA] transition-colors">
                      {proj.title}
                    </h3>
                  </div>

                  <p className="text-sm sm:text-base text-[#CFEAE0]/85 leading-relaxed max-w-2xl">
                    {proj.description}
                  </p>

                  {/* Clean inline stack text instead of 10 noisy pills */}
                  <div className="font-mono-code text-xs text-[#83D7EA]/80">
                    {proj.tags.slice(0, 6).join("  ·  ")}
                  </div>

                  {/* Direct Clean Links */}
                  {(proj.link || proj.githubUrl || proj.apkUrl) && (
                    <div className="flex flex-wrap items-center gap-6 pt-1 text-sm font-medium">
                      {proj.link && (
                        <a
                          href={proj.link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#F0EFE0] hover:text-[#83D7EA] inline-flex items-center gap-1 transition-colors"
                        >
                          <span>
                            {proj.link.includes("github.com")
                              ? "GitHub Repository"
                              : proj.link.includes(".web.app")
                              ? "Live Web App"
                              : "View Live"}
                          </span>
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                      )}
                      {proj.githubUrl && (
                        <a
                          href={proj.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#CFEAE0]/80 hover:text-[#F0EFE0] inline-flex items-center gap-1 transition-colors"
                        >
                          <span>Source Code</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                      )}
                      {proj.apkUrl && (
                        <a
                          href={proj.apkUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#CFEAE0]/80 hover:text-[#F0EFE0] inline-flex items-center gap-1 transition-colors"
                        >
                          <span>Android APK</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ================= CONTACT (Abyssal Floor) ================= */}
        <section id="contact" className="py-24 sm:py-32 scroll-mt-20 border-t border-[#CFEAE0]/15">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-6">
              <h2 className="font-heading font-semibold text-3xl sm:text-4xl text-[#F0EFE0] tracking-tight">
                Contact
              </h2>
              <p className="text-sm sm:text-base text-[#CFEAE0]/80 leading-relaxed">
                Open to software engineering, backend architecture, and AI systems roles. Reach out directly by email or use the form.
              </p>

              <div className="space-y-3 pt-2 text-sm">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="text-[#F0EFE0] hover:text-[#83D7EA] inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-[#83D7EA]" />
                  <span>{copied ? "Copied to clipboard" : portfolioConfig.email}</span>
                </button>
                <div className="flex items-center gap-5 pt-2 text-[#CFEAE0]/80">
                  <a
                    href={portfolioConfig.socialLinks.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#F0EFE0] transition-colors"
                  >
                    LinkedIn
                  </a>
                  <a
                    href={portfolioConfig.socialLinks.github}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#F0EFE0] transition-colors"
                  >
                    GitHub
                  </a>
                  <button
                    type="button"
                    onClick={handleResumeDownload}
                    className="hover:text-[#F0EFE0] transition-colors cursor-pointer"
                  >
                    Resume PDF
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </section>

        {/* ================= SUNKEN SHIPWRECK TERMINAL (Aligned Left Inside Wreckage, Explorers on Right) ================= */}
        <section id="terminal" className="py-24 sm:py-32 scroll-mt-20 border-t border-[#CFEAE0]/12">
          <div className="space-y-6 max-w-2xl">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="font-heading font-semibold text-3xl sm:text-4xl text-[#F2EEDB] tracking-tight">
                Sunken Wreck Console
              </h2>
              <span className="font-mono-code text-xs text-[#83D7EA]/80">
                2,400M · SEABED SALVAGE
              </span>
            </div>
            <SunkenSubTerminal />
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="py-10 border-t border-[#CFEAE0]/12 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#CFEAE0]/60">
          <span>© 2026 Ishwar Patro · Bangalore, India</span>
          <a href="#top" className="hover:text-[#F0EFE0] transition-colors">
            Back to surface ↑
          </a>
        </footer>
      </main>

      {/* Clean Search Overlay (⌘K) */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#07111D]/80 backdrop-blur-md flex items-start justify-center pt-24 px-4"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-2xl bg-[#131B2B]/95 border border-[#CFEAE0]/20 shadow-2xl overflow-hidden"
            >
              <div className="px-4 py-3.5 border-b border-[#CFEAE0]/15 flex items-center gap-3">
                <Search className="w-4 h-4 text-[#83D7EA] shrink-0" />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects or technologies..."
                  className="w-full bg-transparent text-sm text-[#F0EFE0] placeholder:text-[#CFEAE0]/45 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-1 text-[#CFEAE0]/60 hover:text-[#F0EFE0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-[#CFEAE0]/10">
                {searchQuery.trim() === "" ? (
                  <div className="p-4 text-xs text-[#CFEAE0]/60">
                    Try searching: Flutter, Shopify, Memento, IP FORGE, Node.js, MSIX
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="p-5 text-sm text-[#CFEAE0]/65">No results found.</div>
                ) : (
                  searchResults.map((p) => (
                    <a
                      key={p.id}
                      href={p.link || "#work"}
                      target={p.link ? "_blank" : undefined}
                      rel={p.link ? "noreferrer" : undefined}
                      onClick={() => setSearchOpen(false)}
                      className="block px-4 py-3.5 hover:bg-white/[0.04] transition-colors"
                    >
                      <div className="text-sm font-medium text-[#F0EFE0]">{p.title}</div>
                      <div className="text-xs font-mono-code text-[#83D7EA]/75 mt-0.5">
                        {p.tags.slice(0, 4).join(" · ")}
                      </div>
                    </a>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
