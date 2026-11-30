import { useCallback, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge-clean";
import { Button } from "@/components/ui/button-clean";
import { Card, CardContent, CardHeader } from "@/components/ui/card-clean";
import { CodeBlock } from "@/components/ui/code-block-clean";
import { SegmentedControl } from "@/components/ui/segmented-control-clean";
import { Toaster, toast } from "@/components/ui/toaster";
import { MOTION_LAB_EFFECTS, type MotionEffect } from "./registry";
import {
  AlertIcon,
  ArrowLeftIcon,
  CheckIcon,
  CircleCheckIcon,
  CloseIcon,
  CodeIcon,
  CopyIcon,
  MaximizeIcon,
} from "./icons";

type CopyFeedback = "idle" | "copying" | "copied" | "failed";

interface LoadedFile {
  name: string;
  lang: string;
  content: string;
}

const fileCache = new Map<string, string>();

function getEntryUrl(item: MotionEffect) {
  return item.path.endsWith("/") ? `${item.path}index.html` : item.path;
}

function getBaseDir(item: MotionEffect) {
  return item.path.endsWith("/") ? item.path : `${item.path}/`;
}

function getLangFromFilename(filename: string) {
  const ext = (filename.split(".").pop() || "").toLowerCase();
  const map: Record<string, string> = {
    html: "html",
    css: "css",
    js: "javascript",
    mjs: "javascript",
    ts: "typescript",
    jsx: "jsx",
    tsx: "tsx",
    glsl: "glsl",
    vert: "glsl",
    frag: "glsl",
    svg: "svg",
    json: "json",
  };
  return map[ext] || "";
}

async function fetchEffectFile(item: MotionEffect, filename: string) {
  const url = `${getBaseDir(item)}${filename}`;
  if (fileCache.has(url)) return fileCache.get(url)!;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  fileCache.set(url, text);
  return text;
}

async function loadAllEffectFiles(item: MotionEffect): Promise<LoadedFile[]> {
  const files = item.files.length ? item.files : ["index.html"];
  return Promise.all(
    files.map(async (name) => ({
      name,
      lang: getLangFromFilename(name),
      content: await fetchEffectFile(item, name),
    }))
  );
}

function formatCodeBlocks(loadedFiles: LoadedFile[]) {
  return loadedFiles
    .map((f) => `### \`${f.name}\`\n\`\`\`${f.lang}\n${f.content.trimEnd()}\n\`\`\``)
    .join("\n\n");
}

// Tuned values are numbers for sliders and hex strings for colors.
type ParamValue = number | string;
type TunedParams = { configName: string; changed: Record<string, ParamValue> };

// Effects may expose window.__motionLabParams = { configName, get(), defaults } so the
// copied prompt can include values the user tuned in the effect's control panel.
function readTunedParams(item: MotionEffect, key: string): TunedParams | null {
  const frames = [
    key === "viewer" ? document.getElementById("viewer-frame") : null,
    ...Array.from(document.querySelectorAll<HTMLIFrameElement>(".card-preview iframe")).filter((f) => f.title === item.title),
  ] as (HTMLIFrameElement | null)[];
  for (const frame of frames) {
    try {
      const api = (frame?.contentWindow as any)?.__motionLabParams;
      if (!api) continue;
      const current = api.get() as Record<string, ParamValue>;
      const defaults = api.defaults as Record<string, ParamValue>;
      const changed: Record<string, ParamValue> = {};
      for (const k of Object.keys(current)) if (current[k] !== defaults[k]) changed[k] = current[k];
      return { configName: api.configName ?? "config", changed };
    } catch {
      // cross-origin or not ready: ignore
    }
  }
  return null;
}

function buildPrompt(item: MotionEffect, loadedFiles: LoadedFile[], tuned?: TunedParams | null) {
  const overviewLines = [
    `- **Effect**: ${item.title}`,
    `- **Summary**: ${item.subtitle}`,
    `- **Tech Stack**: ${item.tech}`,
    item.tags.length ? `- **Tags**: ${item.tags.join(", ")}` : null,
    item.promptNotes ? `- **Details & Interactions**: ${item.promptNotes}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    `Integrate the **${item.title}** animation effect into my project as a clean, reusable component based on the reference implementation below.`,
    "",
    "## Effect Overview",
    overviewLines,
    "",
    "## Requirements",
    "- **Project fit**: If you have access to my repository, inspect `package.json` and existing components to match the framework, TypeScript config, directory layout, and styling conventions (do not add unnecessary dependencies or edit unrelated files). Otherwise, output a single self-contained React + TypeScript component with a short usage example.",
    "- **Container sizing**: Replace hardcoded full-viewport `window` sizing (`innerWidth`/`innerHeight`, `100vw`/`100vh`) with parent-container sizing via `ResizeObserver` so it adapts cleanly to any layout block.",
    "- **Scoped styles**: Remove or isolate global `html`/`body` demo styles so the host page is unaffected.",
    "- **Lifecycle cleanup**: On unmount, cancel `requestAnimationFrame`, disconnect observers, remove all event listeners, and release WebGL/Canvas resources cleanly.",
    "- **SSR & StrictMode safe**: Guard browser-only globals (`window`, `document`, `devicePixelRatio`) and ensure React StrictMode double-mounting does not duplicate animation loops or contexts.",
    "- **Fidelity & props**: Preserve the visual appearance, motion feel, and pointer interactions while exposing sensible optional props (e.g. `className`, sizing).",
    "- **Drop the demo control panel**: Any tuning UI in the source (the Tweakpane panel loaded from `../../vendor/…`, its CSS, Replay/Reset buttons, `window.__motionLabParams` and other debug globals) exists only for this demo gallery. Do not port it or install Tweakpane; instead expose the entries of the config object as typed optional props with the source values as defaults, and keep non-panel interactions such as double-click to replay.",
    "",
    ...(tuned && Object.keys(tuned.changed).length
      ? [
          "## Tuned Parameters",
          `I adjusted these values in the live control panel. Use them as the defaults in place of the matching entries of \`${tuned.configName}\` in the reference source (all other values stay as in the source):`,
          "```json",
          JSON.stringify(tuned.changed, null, 2),
          "```",
          "",
        ]
      : []),
    "## Reference Source Files",
    "",
    formatCodeBlocks(loadedFiles),
  ].join("\n");
}

async function copyText(text: string) {
  if (!text) return false;
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

// The open viewer lives in the URL hash (#/view/<id>) so a refresh, a shared link or the
// browser's back button all behave; a hash also works on GitHub Pages with no server rewrites.
const VIEW_HASH = "#/view/";
function itemFromHash(): MotionEffect | null {
  if (typeof window === "undefined" || !window.location.hash.startsWith(VIEW_HASH)) return null;
  const id = decodeURIComponent(window.location.hash.slice(VIEW_HASH.length));
  return MOTION_LAB_EFFECTS.find((e) => e.id === id) ?? null;
}

export default function App() {
  const [feedbackMap, setFeedbackMap] = useState<Record<string, CopyFeedback>>({});

  const [viewerItem, setViewerItem] = useState<MotionEffect | null>(itemFromHash);
  // true when the viewer was opened by a click here, so closing can step back in history
  const openedHereRef = useRef(false);

  const openViewer = useCallback((item: MotionEffect) => {
    openedHereRef.current = true;
    window.location.hash = `${VIEW_HASH}${encodeURIComponent(item.id)}`; // hashchange syncs state
  }, []);

  const closeViewer = useCallback(() => {
    if (openedHereRef.current) {
      openedHereRef.current = false;
      window.history.back(); // drop the #/view entry we pushed; hashchange closes the viewer
    } else {
      // landed here from a refresh or a shared link: strip the hash without leaving the site
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setViewerItem(null);
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const next = itemFromHash();
      if (!next) openedHereRef.current = false;
      setViewerItem(next);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  const [codeItem, setCodeItem] = useState<MotionEffect | null>(null);
  const [activeFile, setActiveFile] = useState<string>("");
  const [codeContent, setCodeContent] = useState<string>("Loading...");

  const timersRef = useRef<Record<string, number>>({});

  const executeCopy = useCallback(async (key: string, item: MotionEffect) => {
    if (timersRef.current[key]) window.clearTimeout(timersRef.current[key]);
    setFeedbackMap((prev) => ({ ...prev, [key]: "copying" }));

    try {
      const loaded = await loadAllEffectFiles(item);
      const payload = buildPrompt(item, loaded, readTunedParams(item, key));
      const ok = await copyText(payload);
      setFeedbackMap((prev) => ({ ...prev, [key]: ok ? "copied" : "failed" }));
      if (ok) {
        toast.success("已复制 AI 指令", {
          description: `${item.title} · 包含完整源码与集成约束`,
          icon: <CircleCheckIcon />,
        });
      } else {
        toast.error("复制失败", {
          description: "请检查浏览器剪贴板权限",
          icon: <AlertIcon />,
        });
      }
    } catch {
      setFeedbackMap((prev) => ({ ...prev, [key]: "failed" }));
      toast.error("复制失败", {
        description: "读取动效源码时出错",
        icon: <AlertIcon />,
      });
    }

    timersRef.current[key] = window.setTimeout(() => {
      setFeedbackMap((prev) => ({ ...prev, [key]: "idle" }));
    }, 1800);
  }, []);

  const loadCodeTab = useCallback(async (item: MotionEffect, filename: string) => {
    setActiveFile(filename);
    const url = `${getBaseDir(item)}${filename}`;
    if (fileCache.has(url)) {
      setCodeContent(fileCache.get(url)!);
      return;
    }
    setCodeContent("加载中...");
    try {
      const text = await fetchEffectFile(item, filename);
      setCodeContent(text);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setCodeContent(`无法读取源码文件 (${url})：${msg}`);
    }
  }, []);

  const openCodeDrawer = useCallback(
    (item: MotionEffect) => {
      setCodeItem(item);
      const files = item.files.length ? item.files : ["index.html"];
      void loadCodeTab(item, files[0]);
    },
    [loadCodeTab]
  );

  useEffect(() => {
    document.body.style.overflow = viewerItem || codeItem ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [viewerItem, codeItem]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (codeItem) {
        setCodeItem(null);
      } else if (viewerItem) {
        closeViewer();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [codeItem, viewerItem, closeViewer]);

  const renderCopyPromptButton = (key: string, item: MotionEffect) => {
    const status = feedbackMap[key] || "idle";
    const label =
      status === "copying"
        ? "复制中..."
        : status === "copied"
          ? "已复制"
          : status === "failed"
            ? "复制失败"
            : "复制指令";

    return (
      <Button
        variant="primary"
        size="md"
        loading={status === "copying"}
        icon={status === "copied" ? <CheckIcon /> : status === "failed" ? <AlertIcon /> : <CopyIcon />}
        className={`copy-prompt-btn${status === "copied" ? " is-copied" : ""}`}
        title={`复制 ${item.title} 的 AI 指令`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void executeCopy(key, item);
        }}
      >
        {label}
      </Button>
    );
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-name">MotionLab</span>
          </div>
          <Badge tone="neutral" size="md" id="effect-count">
            {MOTION_LAB_EFFECTS.length} {MOTION_LAB_EFFECTS.length === 1 ? "effect" : "effects"}
          </Badge>
        </div>
      </header>

      <main className="container">
        <section className="intro">
          <h1>Animation Effects Library</h1>
          <p>独立、可复用的前端动效与交互实验合集，涵盖 CSS、SVG、Canvas、WebGL 等视觉效果。</p>
        </section>

        <section className="grid" id="effects-grid" aria-label="Effects Gallery">
          {MOTION_LAB_EFFECTS.map((item) => {
            const url = getEntryUrl(item);
            return (
              <Card as="article" key={item.id} className="effect-card">
                <div className="card-preview">
                  {/* ?cover asks the effect to render its source defaults (e.g. Original Blue)
                      instead of values saved from the panel, so covers stay consistent */}
                  <iframe src={`${url}?cover`} title={item.title} loading="lazy" tabIndex={-1} />
                  <div className="card-actions">
                    <Button
                      variant="secondary"
                      size="md"
                      icon={<MaximizeIcon />}
                      className="card-fullscreen-btn"
                      title={`全屏体验 ${item.title}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openViewer(item);
                      }}
                    >
                      全屏体验
                    </Button>
                  </div>
                </div>
                <div className="effect-card-inner">
                  <CardHeader
                    titleAs="h2"
                    title={<a href={url}>{item.title}</a>}
                    description={item.subtitle}
                    action={renderCopyPromptButton(`card:${item.id}`, item)}
                  />
                  <CardContent>
                    <div className="card-tags">
                      {item.tags.map((tag) => (
                        <Badge key={tag} tone="neutral" size="md">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </div>
              </Card>
            );
          })}
        </section>
      </main>

      {/* Fullscreen viewer overlay */}
      <div className={`viewer${viewerItem ? " is-open" : ""}`} id="viewer" aria-hidden={!viewerItem}>
        <div className="viewer-bar">
          <Button
            variant="secondary"
            size="md"
            icon={<ArrowLeftIcon />}
            id="viewer-close"
            className="viewer-glass-btn"
            onClick={closeViewer}
          >
            返回画廊
          </Button>
          <span className="viewer-title" id="viewer-title">
            {viewerItem?.title || ""}
          </span>
          <div className="viewer-bar-actions">
            {viewerItem && renderCopyPromptButton("viewer", viewerItem)}
            <Button
              variant="secondary"
              size="md"
              icon={<CodeIcon />}
              id="viewer-code-btn"
              className="viewer-glass-btn"
              onClick={() => viewerItem && openCodeDrawer(viewerItem)}
            >
              代码
            </Button>
          </div>
        </div>
        {/* A fresh iframe per open: changing an existing iframe's src adds a browser history
            entry, which would make Back (and closeViewer's history.back()) blank the frame
            instead of closing the viewer. A new iframe's first load adds no entry. */}
        {viewerItem && (
          <iframe
            key={viewerItem.id}
            className="viewer-frame"
            id="viewer-frame"
            title="Fullscreen Effect Preview"
            src={getEntryUrl(viewerItem)}
          />
        )}
      </div>

      {/* Slide-out source code drawer */}
      <div
        className={`code-backdrop${codeItem ? " is-open" : ""}`}
        id="code-backdrop"
        aria-hidden={!codeItem}
        onClick={() => setCodeItem(null)}
      />
      <aside
        className={`code-drawer${codeItem ? " is-open" : ""}`}
        id="code-drawer"
        aria-hidden={!codeItem}
      >
        <div className="code-drawer-header">
          <div className="code-drawer-heading">
            <span className="code-drawer-title" id="code-drawer-title">
              {codeItem?.title || "Source Code"}
            </span>
            <span className="code-drawer-path" id="code-drawer-path">
              {codeItem ? `${getBaseDir(codeItem)}${activeFile}`.replace(/^\.\//, "") : ""}
            </span>
          </div>
          <Button
            variant="ghost"
            size="md"
            icon={<CloseIcon />}
            id="code-close-btn"
            aria-label="关闭代码面板"
            onClick={() => setCodeItem(null)}
          />
        </div>

        <div className="code-toolbar">
          <SegmentedControl
            kind="tabs"
            variant="tray"
            size="sm"
            aria-label="选择源码文件"
            value={activeFile}
            onChange={(file) => codeItem && void loadCodeTab(codeItem, file)}
            options={(codeItem?.files.length ? codeItem.files : ["index.html"]).map((file) => ({
              value: file,
              label: file,
            }))}
          />
        </div>

        <div className="code-body">
          <CodeBlock
            code={codeContent}
            language={getLangFromFilename(activeFile)}
            filename={codeItem ? `${getBaseDir(codeItem)}${activeFile}`.replace(/^\.\//, "") : activeFile}
            showLineNumbers
            copyable
            onCopy={() =>
              toast.success("已复制源码", {
                description: activeFile,
                icon: <CircleCheckIcon />,
              })
            }
          />
        </div>
      </aside>

      <Toaster position="bottom-right" duration={2600} />
    </>
  );
}
