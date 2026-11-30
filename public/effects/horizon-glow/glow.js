// Horizon glow — a black-to-electric-blue backdrop lit from the two bottom corners.
// One fullscreen WebGL 1 quad. The field is F = height + valley(x): the plain height
// above the bottom edge plus a sin(pi*x) "valley" that pushes the middle darker, so
// the horizon sags in the center and climbs up both sides (fitted to the reference:
// F ~= y + 0.18*sin(pi*x), with the dip deepening near the very bottom). F runs through
// a 7-stop color ramp sampled from the reference, and dither + grain kill banding.
// Entry: the whole field starts pushed past black and sinks back ("sunrise"); a small
// exposure overshoot settles at the end.
(() => {
  const canvas = document.getElementById("horizon-glow");
  const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });

  // ---- parameters ----
  // Stops run from the brightest corner light (F = 0) up to black.
  const C = {
    c0: "#a6e0fb", c1: "#6eb0f9", c2: "#3b7ff7", c3: "#0f4cd9", c4: "#062385", c5: "#040c38", c6: "#000000",
    s1: 0.08, s2: 0.17, s3: 0.27, s4: 0.4, s5: 0.55, s6: 0.78,
    valley: 0.165, valleyBottom: 0.1, valleyFalloff: 0.08, valleyShape: 1.0, valleyCenter: 0.5, heightScale: 1.0,
    edgeDip: 0, edgeWidth: 0.075, edgeFalloff: 0.45,
    speed: 1.0, drift: 0.02, breathe: 0.02, warp: 0.25,
    grain: 3,
    entrySec: 2.2, entryLift: 0.85, entryOvershoot: 0.05,
  };

  if (!gl) {
    // no WebGL: fall back to a CSS approximation (vertical ramp + darker center)
    document.body.style.background =
      `radial-gradient(ellipse 60% 40% at 50% 100%, rgba(0,0,40,.55), transparent 70%), linear-gradient(to top, ${C.c0} 0%, ${C.c1} 8%, ${C.c2} 17%, ${C.c3} 27%, ${C.c4} 40%, ${C.c5} 55%, #000 78%)`;
    canvas.style.display = "none";
    return;
  }

  const VERT = `
    attribute vec2 aPos;
    void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
  `;
  const FRAG = `
    precision highp float;
    uniform vec2 uRes;
    uniform float uTime;
    uniform vec3 uC[7];
    uniform float uS[7];
    uniform float uValley, uValleyBottom, uValleyFalloff, uValleyShape, uValleyCenter, uHeightScale;
    uniform float uEdgeDip, uEdgeWidth, uEdgeFalloff;
    uniform float uDrift, uBreathe, uWarp, uGrain;
    uniform float uLift, uExposure;   // entry animation, driven from JS

    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / uRes;   // y = 0 at the bottom edge
      float t = uTime;

      // valley profile: 0 at the side edges, 1 under valleyCenter (which drifts slowly)
      float vc = clamp(uValleyCenter + sin(t * 0.31) * uDrift, 0.05, 0.95);
      float px = uv.x < vc ? uv.x / vc * 0.5 : 0.5 + (uv.x - vc) / (1.0 - vc) * 0.5;
      float prof = pow(sin(3.14159265 * px), uValleyShape);
      float depth = uValley + uValleyBottom * exp(-uv.y / max(uValleyFalloff, 0.001));
      depth *= 1.0 + uBreathe * sin(t * 0.53);

      // gently undulating horizon so the light edge never reads as a perfect curve
      float wave = sin(uv.x * 3.1 + t * 0.6) * 0.5 + sin(uv.x * 5.7 - t * 0.41) * 0.3 + sin(uv.x * 9.3 + t * 0.27) * 0.2;

      // optional dip at the side edges too (0 by default): with a center valley this turns
      // the two bright corners into two lobes set in from the edges
      float xe = min(uv.x, 1.0 - uv.x);
      float edge = uEdgeDip * exp(-uv.y / max(uEdgeFalloff, 0.001)) * exp(-xe * xe / (2.0 * uEdgeWidth * uEdgeWidth));

      float F = uv.y * uHeightScale + depth * prof + edge + wave * uWarp * 0.03 * uv.y + uLift;

      vec3 col = uC[0];
      for (int i = 0; i < 6; i++) {
        col = mix(col, uC[i + 1], clamp((F - uS[i]) / max(uS[i + 1] - uS[i], 1e-4), 0.0, 1.0));
      }

      col *= uExposure;

      // triangular dither (always on) + adjustable animated grain
      vec2 fc = gl_FragCoord.xy;
      float n1 = hash(fc + fract(t * 7.13) * 97.0);
      float n2 = hash(fc.yx + fract(t * 3.71) * 61.0);
      col += (n1 + n2 - 1.0) * (1.0 + uGrain) / 255.0;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const U = {};
  for (const n of ["uRes", "uTime", "uC", "uS", "uValley", "uValleyBottom", "uValleyFalloff", "uValleyShape", "uValleyCenter", "uHeightScale", "uEdgeDip", "uEdgeWidth", "uEdgeFalloff", "uDrift", "uBreathe", "uWarp", "uGrain", "uLift", "uExposure"]) {
    U[n] = gl.getUniformLocation(prog, n);
  }

  const hex = (h) => {
    const v = parseInt(h.slice(1), 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // ---- entry timeline (seconds since start/replay; unaffected by C.speed) ----
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOut3 = (x) => 1 - (1 - x) ** 3;
  function entryState(e) {
    const d = Math.max(0.01, C.entrySec);
    const lift = C.entryLift * (1 - easeOut3(clamp01(e / d)));
    // exposure bump peaks as the light finishes rising, then settles to 1
    const b = clamp01((e - d * 0.6) / (d * 0.8));
    const exposure = 1 + C.entryOvershoot * Math.sin(Math.PI * b);
    return { lift, exposure };
  }

  function draw(time, entry) {
    const en = entryState(entry);
    gl.uniform1f(U.uLift, en.lift);
    gl.uniform1f(U.uExposure, en.exposure);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, time);
    gl.uniform3fv(U.uC, [C.c0, C.c1, C.c2, C.c3, C.c4, C.c5, C.c6].flatMap(hex));
    gl.uniform1fv(U.uS, [0, C.s1, C.s2, C.s3, C.s4, C.s5, C.s6]);
    gl.uniform1f(U.uValley, C.valley);
    gl.uniform1f(U.uValleyBottom, C.valleyBottom);
    gl.uniform1f(U.uValleyFalloff, C.valleyFalloff);
    gl.uniform1f(U.uValleyShape, C.valleyShape);
    gl.uniform1f(U.uValleyCenter, C.valleyCenter);
    gl.uniform1f(U.uHeightScale, C.heightScale);
    gl.uniform1f(U.uEdgeDip, C.edgeDip);
    gl.uniform1f(U.uEdgeWidth, C.edgeWidth);
    gl.uniform1f(U.uEdgeFalloff, C.edgeFalloff);
    gl.uniform1f(U.uDrift, C.drift);
    gl.uniform1f(U.uBreathe, C.breathe);
    gl.uniform1f(U.uWarp, C.warp);
    gl.uniform1f(U.uGrain, C.grain);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ---- parameter panel ----
  const DEFAULTS = { ...C };
  // Tuned values survive reloads: only the entries that differ from DEFAULTS are kept in
  // localStorage, and only the Reset button clears them. DEFAULTS stays the source values,
  // so the gallery's "copy prompt" still reports exactly what was changed.
  const STORE_KEY = "motionlab:horizon-glow:params";
  function loadSaved() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (!saved || typeof saved !== "object") return;
      for (const [k, v] of Object.entries(saved)) {
        if (!(k in DEFAULTS) || typeof v !== typeof DEFAULTS[k]) continue; // ignore stale/foreign keys
        if (typeof v === "number" && !Number.isFinite(v)) continue;
        C[k] = v;
      }
    } catch { /* storage blocked or corrupt: run with defaults */ }
  }
  function saveParams() {
    try {
      const changed = {};
      for (const k of Object.keys(DEFAULTS)) {
        // slider steps leave float noise (0.9500000000000001); keep values clean for storage and prompts
        if (typeof C[k] === "number") C[k] = +C[k].toFixed(6);
        if (C[k] !== DEFAULTS[k]) changed[k] = C[k];
      }
      if (Object.keys(changed).length) localStorage.setItem(STORE_KEY, JSON.stringify(changed));
      else localStorage.removeItem(STORE_KEY);
    } catch { /* storage blocked: tuning still works for this session */ }
  }
  loadSaved();
  // Gallery cards load the page with ?cover: always draw the source defaults (Original Blue)
  // there, but keep reporting the saved tuning so "copy prompt" on a card still includes it.
  const IS_COVER = new URLSearchParams(location.search).has("cover");
  const TUNED = { ...C };
  if (IS_COVER) Object.assign(C, DEFAULTS);

  // ---- presets ----
  // Each preset is DEFAULTS plus these overrides (applied in full, so the result is always
  // the same no matter what was tuned before). Ramps keep the original's value structure:
  // pale highlight → light → saturated mid → deep → near-black → black.
  const PRESETS = {
    "Original Blue": {},
    "Sunset": {
      c0: "#ffe3b8", c1: "#ffb36b", c2: "#ff7a3d", c3: "#e5381f", c4: "#8a1631", c5: "#2c0a1e", c6: "#000000",
      heightScale: 1.1, valley: 0.12,
    },
    "Aurora": {
      c0: "#c8fff0", c1: "#7ff2d0", c2: "#2fd6a8", c3: "#0b9e86", c4: "#075a5c", c5: "#04222a", c6: "#000000",
      heightScale: 0.85, valley: 0.2, warp: 0.7, drift: 0.04,
    },
    "Violet": {
      c0: "#e6d4ff", c1: "#b98cff", c2: "#8a52ff", c3: "#5b23e0", c4: "#2e0f8a", c5: "#12063a", c6: "#000000",
    },
    "Rose": {
      c0: "#ffe0ec", c1: "#ff9cc4", c2: "#ff5c9d", c3: "#d61f6e", c4: "#7a0d3f", c5: "#2a0517", c6: "#000000",
      valley: 0.22,
    },
    "Ember": {
      c0: "#ffd0b0", c1: "#ff8a5c", c2: "#ff4a2a", c3: "#c7140f", c4: "#6e0808", c5: "#240303", c6: "#000000",
      heightScale: 1.25, valley: 0.08, valleyBottom: 0.05,
    },
    "Midnight": {
      c0: "#9fb8ff", c1: "#5c7fe8", c2: "#2f4fc0", c3: "#17298a", c4: "#0b154d", c5: "#050820", c6: "#000000",
      heightScale: 1.6, breathe: 0.04,
    },
    "Silver": {
      c0: "#ffffff", c1: "#d6d9e0", c2: "#a3a8b5", c3: "#6b717f", c4: "#343844", c5: "#121419", c6: "#000000",
      grain: 5,
    },
    "Flat Horizon": { valley: 0, valleyBottom: 0, heightScale: 1.15 },
    // Fitted to a lovable.dev hero screenshot: a LIGHT backdrop. Hot red sits in two lobes
    // ~22% in from each side; the center dips (narrow valley, sigma ~0.11 width) and so do the
    // edges near the bottom, so the ramp runs red → hot pink → pink → lilac → blue → pale blue → off-white.
    "Lovable": {
      c0: "#ff2467", c1: "#fd3f94", c2: "#fd77d5", c3: "#eb84e8", c4: "#6a88fb", c5: "#c5d6fa", c6: "#f9f8f7",
      s1: 0.12, s2: 0.28, s3: 0.4, s4: 0.55, s5: 0.8, s6: 0.94,
      valley: 0.22, valleyBottom: 0, valleyShape: 8.4,
      edgeDip: 0.23, edgeWidth: 0.075, edgeFalloff: 0.38,
      grain: 0, // the reference is smooth; grain reads as dirt on a light backdrop
    },
    // Lovable's colors on the Original Blue shape: brightest (red) in the two bottom corners,
    // a soft sag in the middle, no edge dip — only the ramp and grain differ from DEFAULTS
    "Lovable Corners": {
      c0: "#ff2467", c1: "#fd3f94", c2: "#fd77d5", c3: "#eb84e8", c4: "#6a88fb", c5: "#c5d6fa", c6: "#f9f8f7",
      s1: 0.12, s2: 0.28, s3: 0.4, s4: 0.55, s5: 0.8, s6: 0.94,
      grain: 0,
    },
  };
  const CUSTOM = "Custom";
  function presetValues(name) { return { ...DEFAULTS, ...PRESETS[name] }; }
  function currentPresetName() {
    for (const name of Object.keys(PRESETS)) {
      const v = presetValues(name);
      if (Object.keys(DEFAULTS).every((k) => C[k] === v[k])) return name;
    }
    return CUSTOM;
  }
  // lets the gallery's "copy prompt" button read the live parameter values
  window.__motionLabParams = { configName: "C", get: () => ({ ...(IS_COVER ? TUNED : C) }), defaults: DEFAULTS };
  // [min, max, step] for sliders, "color" for pickers (rendered by Tweakpane below)
  const SCHEMA = {
    Horizon: {
      heightScale: [0.4, 2.5, 0.01], valley: [-0.2, 0.5, 0.005], valleyBottom: [0, 0.4, 0.005], valleyFalloff: [0.01, 0.4, 0.005],
      valleyShape: [0.3, 12, 0.05], valleyCenter: [0.1, 0.9, 0.005],
      edgeDip: [0, 0.5, 0.005], edgeWidth: [0.01, 0.3, 0.005], edgeFalloff: [0.05, 1.5, 0.01],
    },
    Ramp: {
      c0: "color", c1: "color", s1: [0, 1, 0.005], c2: "color", s2: [0, 1, 0.005], c3: "color", s3: [0, 1, 0.005],
      c4: "color", s4: [0, 1, 0.005], c5: "color", s5: [0, 1, 0.005], c6: "color", s6: [0, 1.5, 0.005],
    },
    Motion: { speed: [0, 4, 0.05], drift: [0, 0.2, 0.002], breathe: [0, 0.15, 0.002], warp: [0, 2, 0.02] },
    Entry: {
      entrySec: [0.5, 6, 0.1], entryLift: [0, 1.5, 0.01], entryOvershoot: [0, 0.3, 0.005],
    },
    Texture: { grain: [0, 20, 0.5] },
  };

  // Tweakpane 4 (MIT, vendored in /public/vendor) builds the panel. It is an ES module, so it
  // is pulled in with a dynamic import; if it fails to load, the effect still runs without UI.
  const TWEAKPANE_URL = "../../vendor/tweakpane-4.0.5.min.js";
  async function buildPanel() {
    if (IS_COVER || window.innerWidth < 640) return; // gallery covers stay clean
    let Pane;
    try { ({ Pane } = await import(TWEAKPANE_URL)); } catch (err) { console.warn("[horizon-glow] panel unavailable:", err); return; }

    const css = document.createElement("style");
    css.textContent = `
      .hg-pane{position:fixed;top:var(--hp-top,16px);right:16px;width:280px;max-height:calc(100vh - var(--hp-top,16px) - 16px);
        overflow-y:auto;z-index:10;border-radius:8px;box-shadow:0 8px 32px rgba(0,0,0,.45)}
      .hg-pane .pane-btn-row{display:flex}.hg-pane .pane-btn-row>*{flex:1;min-width:0}.hg-pane .pane-btn-row>:first-child{padding-right:2px}.hg-pane .pane-btn-row>:last-child{padding-left:2px}
      .hg-pane .tp-rotv{--tp-base-background-color:rgba(18,20,28,.88);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
    `;
    document.head.appendChild(css);
    // embedded in the gallery viewer: keep clear of its floating top bar
    if (window.self !== window.top) document.documentElement.style.setProperty("--hp-top", "84px");
    const host = document.createElement("div"); host.className = "hg-pane";
    document.body.appendChild(host);

    const pane = new Pane({ container: host, title: "Horizon Glow" });
    const replayBtn = pane.addButton({ title: "Replay" });
    replayBtn.on("click", replay);
    const resetBtn = pane.addButton({ title: "Reset" });
    resetBtn.on("click", () => { Object.assign(C, DEFAULTS); pane.refresh(); saveParams(); syncPreset(); replay(); });
    // Tweakpane stacks buttons; sit Replay and Reset side by side in one row
    const row = document.createElement("div"); row.className = "pane-btn-row";
    replayBtn.element.before(row); row.append(replayBtn.element, resetBtn.element);

    // preset picker: choosing one applies it in full; any manual tweak flips it to "Custom"
    const names = [...Object.keys(PRESETS), CUSTOM];
    const presetList = pane.addBlade({
      view: "list", label: "preset", value: currentPresetName(),
      options: names.map((n) => ({ text: n, value: n })),
    });
    let syncing = false;
    presetList.on("change", (ev) => {
      if (syncing || ev.value === CUSTOM) return;
      Object.assign(C, presetValues(ev.value));
      syncing = true; pane.refresh(); syncing = false;
      saveParams(); replay();
    });
    const syncPreset = () => {
      const name = currentPresetName();
      if (presetList.value !== name) { syncing = true; presetList.value = name; syncing = false; }
    };
    for (const [group, items] of Object.entries(SCHEMA)) {
      const f = pane.addFolder({ title: group, expanded: group !== "Texture" });
      for (const [key, spec] of Object.entries(items)) {
        if (spec === "color") f.addBinding(C, key, { view: "color" });
        else { const [min, max, step] = spec; f.addBinding(C, key, { min, max, step }); }
      }
    }
    // keep the panel from swallowing double-clicks meant for replay on the canvas
    host.addEventListener("dblclick", (e) => e.stopPropagation());
    pane.on("change", () => { if (syncing) return; saveParams(); syncPreset(); });
    window.__horizonGlowPane = pane; // handy for debugging / exportState()
  }

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let time = 0, last = 0, entry = reduced ? Infinity : 0;
  function replay() { if (!reduced) entry = 0; }

  window.addEventListener("resize", resize);
  canvas.addEventListener("dblclick", replay);
  resize(); buildPanel();

  requestAnimationFrame(function loop(t) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = t; return; }
    const dt = Math.min(0.05, Math.max(0, (t - (last || t)) / 1000));
    last = t;
    if (!reduced) { time += dt * C.speed; entry += dt; }
    draw(time, entry); // keep drawing even when reduced, so panel edits still show
  });
})();
