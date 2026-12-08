export type CelestialId =
  | "dyson"
  | "stack"
  | "enterprise"
  | "nemesis"
  | "terminal"
  | "contact";

export interface CelestialBody {
  id: CelestialId;
  name: string;
  code: string;
  sectionLabel: string; // Recruiter-first clear section name!
  shortNavLabel: string; // Compact HUD dock label
  subtitle: string;
  recruiterHighlights: string[];
  scrollAnchor: number; // 0.0 -> 1.0 vertical scroll position along the cosmic corridor
  horizontalLane: number; // -0.25 (left) to +0.25 (right) of viewport center
  orbitRadius: number; // Local orbital sway radius
  orbitSpeed: number; // radians per second
  orbitDirection: 1 | -1; // 1 = prograde, -1 = retrograde (Nemesis!)
  initialAngle: number;
  radius: number; // visual radius in logical pixels
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  atmosphere: string;
  coordinates: string;
  isDyson?: boolean;
  isNemesis?: boolean;
  hasRing?: boolean;
  isStation?: boolean;
}

export const CELESTIAL_BODIES: CelestialBody[] = [
  {
    id: "dyson",
    name: "DYSON PRIME",
    code: "01 // SUN",
    sectionLabel: "ABOUT & EXPERIENCE",
    shortNavLabel: "ABOUT & EXP",
    subtitle: "Ishwar Patro · Software Engineer (3+ Yrs) · Hash Connect & SMBXL · Resume",
    recruiterHighlights: [
      "3+ years shipping production Flutter, Node.js & Cloud systems",
      "Hash Connect Integrated Services & SMBXL Pvt Ltd",
      "B.Tech CSE (8.01 CGPA) · Instant PDF Resume Download",
    ],
    scrollAnchor: 0.22,
    horizontalLane: -0.22,
    orbitRadius: 0,
    orbitSpeed: 0,
    orbitDirection: 1,
    initialAngle: 0,
    radius: 56,
    primaryColor: "#ffb000",
    secondaryColor: "#ff6b00",
    accentColor: "#00f0ff",
    atmosphere: "TYPE-II DYSON SPHERE // CORE IDENTITY",
    coordinates: "SECTOR 01 // DYSON CORE",
    isDyson: true,
  },
  {
    id: "stack",
    name: "FORGE-IV",
    code: "02 // TECH",
    sectionLabel: "SKILLS & TECH STACK",
    shortNavLabel: "SKILLS",
    subtitle: "Flutter, Dart, Node.js, Next.js, PostgreSQL, Redis, Docker, GCP & AI",
    recruiterHighlights: [
      "Languages: JavaScript, Python, Dart, SQL, C",
      "Frameworks: Flutter, Node.js, Next.js, React, GraphQL",
      "Infra & AI: Docker, GCP, Firebase, AWS, LiteRT-LM, RAG",
    ],
    scrollAnchor: 0.37,
    horizontalLane: 0.23,
    orbitRadius: 24,
    orbitSpeed: 0.75,
    orbitDirection: 1,
    initialAngle: 0.6,
    radius: 34,
    primaryColor: "#00f0ff",
    secondaryColor: "#1d4ed8",
    accentColor: "#7dd3fc",
    atmosphere: "SILICON-NITRIDE // RUNTIME MATRIX",
    coordinates: "SECTOR 02 // 1.18 AU",
    hasRing: true,
  },
  {
    id: "enterprise",
    name: "AETHEL-IX",
    code: "03 // WORK",
    sectionLabel: "COMPANY PROJECTS (11)",
    shortNavLabel: "COMPANY (11)",
    subtitle: "11 Live Production Systems · Achivr, her.store, Lenovo, Dell & Acer",
    recruiterHighlights: [
      "Google Play Store: Achivr, Dell LMS, Lenovo Partner & LMS",
      "Microsoft Store (MSIX/WACK): Acer RMN & HC Retail",
      "Backend: her.store Shopify HMAC Bridge & CX9 Architecture",
    ],
    scrollAnchor: 0.52,
    horizontalLane: -0.23,
    orbitRadius: 26,
    orbitSpeed: 0.6,
    orbitDirection: 1,
    initialAngle: 2.1,
    radius: 40,
    primaryColor: "#ff5038",
    secondaryColor: "#10b981",
    accentColor: "#fde047",
    atmosphere: "ENTERPRISE BIOSPHERE // 11 DEPLOYMENTS",
    coordinates: "SECTOR 03 // 1.82 AU",
  },
  {
    id: "nemesis",
    name: "NEMESIS",
    code: "04 // R&D",
    sectionLabel: "PERSONAL & AI LABS (4)",
    shortNavLabel: "↺ AI LABS (4)",
    subtitle: "Retrograde Dark Star · IP FORGE, Memento (#BuildHybridAI), Space Arcade & TTOD",
    recruiterHighlights: [
      "IP FORGE: 6-Agent Self-Healing SDLC Agency (Apple M4 + AMD MI300X)",
      "Memento: Google #BuildHybridAI 2026 Offline-First Hybrid AI Canvas",
      "Space Arcade (Flame 2D) & TTOD Privacy-First Health Tracker",
    ],
    scrollAnchor: 0.67,
    horizontalLane: 0.22,
    orbitRadius: 34,
    orbitSpeed: 0.95,
    orbitDirection: -1, // ORBITS IN REVERSE (RETROGRADE!)
    initialAngle: 4.4,
    radius: 42,
    primaryColor: "#ff1e56",
    secondaryColor: "#4c0519",
    accentColor: "#f59e0b",
    atmosphere: "RETROGRADE DARK COMPANION // AI & OPEN SOURCE",
    coordinates: "SECTOR 04 // RETROGRADE ORBIT (REVERSE)",
    isNemesis: true,
    hasRing: true,
  },
  {
    id: "terminal",
    name: "RELAY-07",
    code: "05 // CLI",
    sectionLabel: "SEARCH TERMINAL",
    shortNavLabel: "TERMINAL",
    subtitle: "Interactive CLI Shell · Instant Search Across All 15 Projects & Skills",
    recruiterHighlights: [
      "Instant keyword search across all 15 projects & tech stack",
      "CLI commands: search, warp, scan, projects, skills, whoami",
      "Press backtick (`) anytime to open quick search",
    ],
    scrollAnchor: 0.81,
    horizontalLane: -0.22,
    orbitRadius: 20,
    orbitSpeed: 0.55,
    orbitDirection: 1,
    initialAngle: 1.2,
    radius: 30,
    primaryColor: "#39ff14",
    secondaryColor: "#065f46",
    accentColor: "#bbf7d0",
    atmosphere: "ORBITAL DATA RELAY // DIRECT SHELL",
    coordinates: "SECTOR 05 // 2.90 AU",
    isStation: true,
  },
  {
    id: "contact",
    name: "BEACON-0",
    code: "06 // HIRE",
    sectionLabel: "CONTACT & HIRE ME",
    shortNavLabel: "CONTACT",
    subtitle: "Open for SDE, Full-Stack, Backend & AI Roles · Bangalore, India",
    recruiterHighlights: [
      "Direct Email: ishwarpatro000@gmail.com",
      "GitHub & LinkedIn quick links + Direct Transmission Form",
      "Available for full-time roles & freelance consulting",
    ],
    scrollAnchor: 0.94,
    horizontalLane: 0.22,
    orbitRadius: 22,
    orbitSpeed: 0.5,
    orbitDirection: 1,
    initialAngle: 3.1,
    radius: 32,
    primaryColor: "#a855f7",
    secondaryColor: "#3b0764",
    accentColor: "#e9d5ff",
    atmosphere: "SUBSPACE TRANSCEIVER // SIGNAL OPEN",
    coordinates: "SECTOR 06 // OUTER RIM",
  },
];
