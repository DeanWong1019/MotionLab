export interface MotionEffect {
  id: string;
  title: string;
  subtitle: string;
  promptNotes?: string;
  tech: string;
  tags: string[];
  path: string;
  files: string[];
  accent?: string;
  createdAt?: string;
}

export const MOTION_LAB_EFFECTS: MotionEffect[] = [
  {
    id: "particle-orb",
    title: "Particle Orb",
    subtitle: "交互式 3D 粒子球体与脉冲核心",
    promptNotes:
      "WebGL 1 + custom GLSL shaders rendering ~17,800 particles around a rotating 3D core. Interactions: drag to rotate, left-click for shockwave ripple, right-click for energy pulse.",
    tech: "WebGL 1 / GLSL",
    tags: ["WebGL", "Particles", "Interactive", "3D"],
    path: "./effects/particle-orb/",
    files: ["index.html", "style.css", "orb.js"],
    accent: "#52cc86",
    createdAt: "2026-11-25",
  },
  {
    id: "halftone",
    title: "Halftone Dot Grid",
    subtitle: "交互式半调点阵：呼吸核心、环形波与光标涟漪",
    promptNotes:
      "Pure Canvas2D hex-offset dot grid (7px spacing, no WebGL/video). Each frame sums amplitude fields into one dot radius+alpha per dot: warped-noise core disc with breathing radius, two animated rings with angular runners, inward/outward/halo gaussian cells, SDF outline shapes morphing between square/circle/triangle, and a cursor trail with expanding hover ripples. Entry animation: an expanding wavefront, then layers stagger in. All tunables live in one config object C (also exposed via a built-in controls panel); the panel is optional UI and the K-scale in resize() shrinks the 720px design for small containers. Interactions: move the cursor to paint a trail; double-click to replay.",
    tech: "Canvas 2D",
    tags: ["Canvas", "Halftone", "Interactive", "Procedural"],
    path: "./effects/halftone/",
    files: ["index.html", "style.css", "halftone.js"],
    accent: "#f5f5f5",
    createdAt: "2026-11-29",
  },
];
