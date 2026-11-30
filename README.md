# MotionLab

[English](./README.md) | [简体中文](./README.zh-CN.md)

A collection of standalone frontend motion and interaction experiments. Each effect is a small self-contained project. The gallery lets you preview it, run it fullscreen, read its source, and copy an "integration prompt" that an AI can use to port the effect into your own project.

**Live demo: <https://deanwong1019.github.io/MotionLab/>**

## Effects

| Effect | Tech | Description | Source |
| --- | --- | --- | --- |
| **Particle Orb** | WebGL 1 · GLSL | ~17,800 particles around a rotating 3D core. Drag to rotate, left-click for a shockwave, right-click for an energy pulse | [`public/effects/particle-orb/`](./public/effects/particle-orb/) |
| **Halftone Dot Grid** | Canvas 2D | Halftone dot grid with a breathing core, two rings, drifting cells, morphing shapes, a cursor trail and ripples. Includes a built-in control panel | [`public/effects/halftone/`](./public/effects/halftone/) |

## Gallery features

- **Card preview**: every effect runs live inside an iframe.
- **Fullscreen**: run the effect fullscreen. Effects with tunable parameters show a control panel.
- **Source viewer**: browse the source files in a side drawer.
- **Copy prompt**: builds a prompt with the effect description, integration requirements and full source. Paste it to an AI to turn the effect into a reusable component. If the effect exposes a control panel, parameters you tuned in fullscreen are included.

## Run locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:4173/` for the gallery. A single effect can also be opened directly at `http://127.0.0.1:4173/effects/<slug>/index.html`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server (port 4173) |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | Type-check only |

## Add a new effect

1. Create `public/effects/<effect-name>/` with a standalone `index.html` (plus styles and scripts).
2. Add an entry to [`src/registry.ts`](./src/registry.ts). A new card appears in the gallery automatically:

```ts
{
  id: "my-effect",
  title: "My Effect",
  subtitle: "One-line description",
  promptNotes: "Details and interactions for the AI",
  tech: "Canvas 2D",
  tags: ["Canvas", "Interactive"],
  path: "./effects/my-effect/",
  files: ["index.html", "style.css", "main.js"], // read by the copy prompt and the source viewer
  accent: "#ffffff",
  createdAt: "2026-01-01",
}
```

### Include tuned parameters in the copied prompt (optional)

If your effect has its own control panel, expose this interface on the page. When the gallery copies the prompt, it appends the parameters that differ from the defaults:

```js
window.__motionLabParams = {
  configName: "C",           // name of the config object in your source
  get: () => ({ ...C }),     // returns the current parameters
  defaults: DEFAULTS,        // default parameters
};
```

## Deployment

Pushing to `main` builds and publishes to GitHub Pages through [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml). `vite.config.ts` uses a relative `base`, so the site works under any sub-path.

## Tech stack

Vite · React 19 · TypeScript. The effects themselves are dependency-free vanilla JS (Canvas 2D / WebGL) and do not rely on React.

## Using affectUI components

The `@affectui` registry is preconfigured in [`components.json`](./components.json).

1. For Pro components, copy `.env.example` to `.env.local` and set `AFFECTUI_TOKEN` (never commit `.env.local`).
2. Install a component by name:

```bash
npx shadcn@latest add @affectui/<component-name>
```

## Credits

Halftone Dot Grid is a recreation based on [atom63's write-up](https://atom63.io/writing/halftone), which itself recreates the hero animation on Antimetal's homepage in Canvas 2D.
