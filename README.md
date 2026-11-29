# MotionLab

A curated collection of standalone frontend animation & interaction experiments (CSS, SVG, Canvas, WebGL, React, and more).

## Preview Locally

```bash
npm install
npm run dev
```

Then open `http://127.0.0.1:4173/` to browse the gallery, or open any standalone effect directly under `public/effects/<slug>/`.

## Installing affectUI Components

This project is preconfigured with the `@affectui` registry in [`components.json`](./components.json).

1. For Pro components, copy `.env.example` to `.env.local` and set your `AFFECTUI_TOKEN` (never commit `.env.local`).
2. Install any free or Pro component by name:

```bash
npx shadcn@latest add @affectui/<component-name>
```

## Effects

| Effect | Tech | Path |
| --- | --- | --- |
| **Particle Orb** | WebGL 1 · Custom GLSL | [`public/effects/particle-orb/`](./public/effects/particle-orb/) |

## Adding a New Effect

1. Create a new folder under `public/effects/<effect-name>/` with a standalone `index.html` entry (or add a React component under `src/components/`).
2. Add an entry to [`src/registry.ts`](./src/registry.ts) — it will automatically appear in the gallery.
