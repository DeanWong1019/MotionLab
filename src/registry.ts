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
  {
    id: "horizon-glow",
    title: "Horizon Glow",
    subtitle: "纯黑到电光蓝的地平线光晕，光从底部两角升起",
    promptNotes:
      "Single fullscreen WebGL 1 fragment shader (no textures). Scalar field F = y * heightScale + depth * sin(pi * x)^valleyShape, where depth = valley + valleyBottom * exp(-y / valleyFalloff): the horizon sags in the middle and climbs up both side edges, so the brightest light sits in the two bottom corners (field fitted to a reference screenshot). F is mapped through a 7-stop linear color ramp (pale cyan #a6e0fb → sky blue → electric blue #0f4cd9 → indigo → near-black → black). Slow motion: the valley center drifts, its depth breathes, and a small sine wave ripples the horizon. Triangular dither + animated grain prevent 8-bit banding. All tunables live in one config object C (also exposed via a built-in controls panel with color pickers per stop); the panel is optional UI. A PRESETS map holds named looks (Original Blue, Sunset, Aurora, Violet, Rose, Ember, Midnight, Silver, Flat Horizon, Lovable, Lovable Corners) as overrides of C — worth keeping as an optional `preset` prop. Static when prefers-reduced-motion is set; CSS gradient fallback when WebGL is unavailable.",
    tech: "WebGL 1 / GLSL",
    tags: ["WebGL", "Gradient", "Background", "Shader"],
    path: "./effects/horizon-glow/",
    files: ["index.html", "style.css", "glow.js"],
    accent: "#3a74fa",
    createdAt: "2026-11-30",
  },
];
