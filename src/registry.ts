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
];
