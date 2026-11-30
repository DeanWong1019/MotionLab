# MotionLab

[English](./README.md) | **简体中文**

一个独立前端动效与交互实验的合集：每个效果都是可单独运行的小项目，画廊里可以预览、全屏体验、查看源码，并一键复制"集成指令"交给 AI 接入你自己的项目。

**在线演示：<https://deanwong1019.github.io/MotionLab/>**

## 效果

| 效果 | 技术 | 说明 | 源码 |
| --- | --- | --- | --- |
| **Particle Orb** | WebGL 1 · GLSL | 约 17,800 个粒子围绕旋转的 3D 核心，拖拽旋转，左键冲击波，右键能量脉冲 | [`public/effects/particle-orb/`](./public/effects/particle-orb/) |
| **Halftone Dot Grid** | Canvas 2D | 半调点阵：呼吸核心、双环、漂移细胞、形变图形、光标拖尾与涟漪，内置参数面板 | [`public/effects/halftone/`](./public/effects/halftone/) |

## 画廊功能

- **卡片预览**：每个效果以 iframe 实时预览。
- **全屏体验**：全屏运行效果，需要调参的效果会显示参数面板。
- **查看源码**：侧边抽屉按文件浏览源码。
- **复制指令**：生成一段包含效果说明、集成要求和完整源码的提示词，复制后交给 AI 就能把效果改写成可复用组件。如果效果暴露了参数面板，在全屏中调过的参数也会一并写进指令里。

## 本地运行

```bash
npm install
npm run dev
```

打开 `http://127.0.0.1:4173/` 浏览画廊。单个效果也可以直接访问 `http://127.0.0.1:4173/effects/<slug>/index.html`。

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动开发服务器（端口 4173） |
| `npm run build` | 类型检查并构建到 `dist/` |
| `npm run preview` | 预览构建产物 |
| `npm run typecheck` | 仅做类型检查 |

## 添加新效果

1. 在 `public/effects/<effect-name>/` 下新建文件夹，放入独立可运行的 `index.html`（以及样式、脚本）。
2. 在 [`src/registry.ts`](./src/registry.ts) 里添加一条记录，画廊会自动出现新卡片：

```ts
{
  id: "my-effect",
  title: "My Effect",
  subtitle: "一句话描述效果",
  promptNotes: "给 AI 看的细节与交互说明",
  tech: "Canvas 2D",
  tags: ["Canvas", "Interactive"],
  path: "./effects/my-effect/",
  files: ["index.html", "style.css", "main.js"], // 复制指令与源码抽屉会读取这些文件
  accent: "#ffffff",
  createdAt: "2026-01-01",
}
```

### 让"复制指令"带上调好的参数（可选）

如果效果有自己的参数面板，在页面里暴露下面的接口，画廊复制指令时会把与默认值不同的参数附在提示词里：

```js
window.__motionLabParams = {
  configName: "C",           // 源码里配置对象的名字
  get: () => ({ ...C }),     // 返回当前参数
  defaults: DEFAULTS,        // 默认参数
};
```

## 部署

推送到 `main` 会通过 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) 自动构建并发布到 GitHub Pages。`vite.config.ts` 使用相对 `base`，可部署在任意子路径下。

## 技术栈

Vite · React 19 · TypeScript。各个效果本身是无依赖的原生 JS（Canvas 2D / WebGL），不依赖 React。

## 使用 affectUI 组件

项目已在 [`components.json`](./components.json) 里配置了 `@affectui` 注册表。

1. 安装 Pro 组件时，将 `.env.example` 复制为 `.env.local` 并填入 `AFFECTUI_TOKEN`（不要提交 `.env.local`）。
2. 按名称安装组件：

```bash
npx shadcn@latest add @affectui/<component-name>
```

## 致谢

Halftone Dot Grid 复刻自 [atom63 的博客文章](https://atom63.io/writing/halftone)，该文章本身是对 Antimetal 首页 Hero 动画的 Canvas 2D 重现。
