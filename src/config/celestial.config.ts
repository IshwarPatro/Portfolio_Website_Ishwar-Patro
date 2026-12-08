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
  sectionLabel: string;
  subtitle: string;
  orbitRadius: number; // 0 for central Dyson Sphere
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
    code: "STAR-00",
    sectionLabel: "IDENTITY & BIO",
    subtitle: "Ishwar Patro · Software Engineer, Experience & Resume",
    orbitRadius: 0,
    orbitSpeed: 0,
    orbitDirection: 1,
    initialAngle: 0,
    radius: 44,
    primaryColor: "#ffb000",
    secondaryColor: "#ff6b00",
    accentColor: "#00f0ff",
    atmosphere: "TYPE-II DYSON HARVESTER // 1.4e26 W",
    coordinates: "SECTOR 00.00 // CORE SINGULARITY",
    isDyson: true,
  },
  {
    id: "stack",
    name: "FORGE-IV",
    code: "PLN-01",
    sectionLabel: "SKILLS & STACK",
    subtitle: "Flutter, Node.js, Distributed Systems & AI Runtime Matrix",
    orbitRadius: 118,
    orbitSpeed: 0.24,
    orbitDirection: 1,
    initialAngle: 0.6,
    radius: 19,
    primaryColor: "#00f0ff",
    secondaryColor: "#1d4ed8",
    accentColor: "#7dd3fc",
    atmosphere: "SILICON-NITRIDE // HIGH-THROUGHPUT",
    coordinates: "ORBIT 1.18 AU // PROGRADE",
    hasRing: true,
  },
  {
    id: "enterprise",
    name: "AETHEL-IX",
    code: "PLN-02",
    sectionLabel: "ENTERPRISE (11)",
    subtitle: "11 Live Production Deployments at Hash Connect & SMBXL",
    orbitRadius: 182,
    orbitSpeed: 0.16,
    orbitDirection: 1,
    initialAngle: 2.3,
    radius: 24,
    primaryColor: "#ff5038",
    secondaryColor: "#10b981",
    accentColor: "#fde047",
    atmosphere: "MULTI-TENANT BIOSPHERE // 11 LIVE NODES",
    coordinates: "ORBIT 1.82 AU // PROGRADE",
  },
  {
    id: "terminal",
    name: "RELAY-07",
    code: "STN-03",
    sectionLabel: "SEARCH TERMINAL",
    subtitle: "Interactive CLI Shell — Search All Projects, Skills & Logs",
    orbitRadius: 238,
    orbitSpeed: 0.12,
    orbitDirection: 1,
    initialAngle: 4.1,
    radius: 17,
    primaryColor: "#39ff14",
    secondaryColor: "#065f46",
    accentColor: "#bbf7d0",
    atmosphere: "ENCRYPTED DATA RELAY // DIRECT SHELL",
    coordinates: "ORBIT 2.38 AU // PROGRADE",
    isStation: true,
  },
  {
    id: "nemesis",
    name: "NEMESIS",
    code: "DRK-04",
    sectionLabel: "PERSONAL & AI LABS (4)",
    subtitle: "Retrograde Dark Star · IP FORGE, Memento, Space Arcade & TTOD",
    orbitRadius: 292,
    orbitSpeed: 0.14,
    orbitDirection: -1, // ORBITS IN REVERSE TO THE DYSON SUN!
    initialAngle: 5.4,
    radius: 26,
    primaryColor: "#ff1e56",
    secondaryColor: "#4c0519",
    accentColor: "#f59e0b",
    atmosphere: "RETROGRADE BINARY ANOMALY // R&D LABS",
    coordinates: "ORBIT 2.92 AU // RETROGRADE (REVERSE)",
    isNemesis: true,
    hasRing: true,
  },
  {
    id: "contact",
    name: "BEACON-0",
    code: "COM-05",
    sectionLabel: "ORBITAL COMMS",
    subtitle: "Establish Transmission Link · Email, LinkedIn & GitHub",
    orbitRadius: 344,
    orbitSpeed: 0.085,
    orbitDirection: 1,
    initialAngle: 1.35,
    radius: 18,
    primaryColor: "#a855f7",
    secondaryColor: "#3b0764",
    accentColor: "#e9d5ff",
    atmosphere: "SUBSPACE TRANSCEIVER // SIGNAL OPEN",
    coordinates: "ORBIT 3.44 AU // OUTER RIM",
  },
];
