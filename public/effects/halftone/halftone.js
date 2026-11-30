// Halftone dot grid — Canvas2D port of the amplitude-field approach from
// atom63.io/writing/halftone (itself a study of Antimetal's hero animation).
(() => {
  const canvas = document.getElementById("halftone");
  const ctx = canvas.getContext("2d");
  const FG = [238, 238, 238];
  const BG = "#111111";

  // ---- parameters (from the original dialkit defaults) ----
  const C = {
    spacing: 7, dotMin: 0.2, dotMax: 2,
    rInner: 0.25, rRing1: 0.32, rRing1W: 0.02, rRing2: 0.48, rRing2W: 0.018,
    coreBreathe: 0.045, coreContrast: 1.4, coreFreq: 16, coreSpeed: 0.55,
    coreDriftX: 0.48, coreDriftY: -0.32,
    cellCount: 9, cellSigma: 0.026, outCellCount: 7, outCellSigma: 0.02,
    haloCellCount: 14, haloCellSigma: 0.0075,
    sqCount: 3, sqHalf: 28, sqEdge: 3.5, minSize: 6, maxSize: 90,
    shapeDotMin: 0.2, shapeDotMax: 2,
    trailLife: 1.2, trailSigma: 0.025,
    rippleBlend: 0.38, rippleFade: 0.95, rippleGain: 0.62, rippleLag: 0.072, rippleSecondary: 0.36, rippleSigma: 0.024, rippleSpeed: 0.28,
    bandVariance: 1, primaryPeak: 1.3, expLag: 0.15, expSecondary: 0.7, shard: 1, wobble: 0.35,
    entrySec: 3.3,
  };
  const SHAPES = ["square", "circle", "triangle"];

  // ---- helpers ----
  const hash = (e) => { const t = Math.sin(e * 12.9898) * 43758.5453; return t - Math.floor(t); };
  const hash2 = (e, t) => { const n = Math.sin(e * 12.9898 + t * 78.233) * 43758.5453; return n - Math.floor(n); };
  const cube = (e) => e * e * e;
  const easeOut4 = (e) => 1 - (1 - e) ** 4;
  const smooth = (a, b, x) => { const r = Math.max(0, Math.min(1, (x - a) / (b - a))); return r * r * (3 - 2 * r); };
  const dotColor = (a) => `rgba(${FG[0]},${FG[1]},${FG[2]},${Math.min(1, 0.04 + a * 0.96)})`;
  const trailColor = (a) => `rgba(${FG[0]},${FG[1]},${FG[2]},${Math.min(1, 0.15 + a * 0.8)})`;

  function warpedNoise(e, t, n) {
    const r = e + 0.32 * Math.sin(t * 3.1 + n * 0.38);
    const i = t + 0.32 * Math.cos(e * 2.7 - n * 0.3);
    return Math.sin(r * 6.8 + n * 0.75) * 0.28 + Math.sin(i * 5 - n * 0.62) * 0.25 +
      Math.sin((r + i) * 3.8 + n * 0.52) * 0.22 + Math.sin(Math.hypot(r, i) * 8.5 - n * 1.05) * 0.25;
  }
  function voronoi(e, t) {
    const n = Math.floor(e), r = Math.floor(t);
    let best = Infinity, val = 0;
    for (let o = -1; o <= 1; o++) for (let s = -1; s <= 1; s++) {
      const c = n + s, l = r + o;
      const fx = c + 0.5 + (hash(c * 1271 + l * 311) - 0.5) * 0.92;
      const fy = l + 0.5 + (hash(c * 523 + l * 1009) - 0.5) * 0.92;
      const d = (e - fx) ** 2 + (t - fy) ** 2;
      if (d < best) { best = d; val = hash(c * 719 + l * 997 + 13); }
    }
    return val;
  }


  // ---- entry explosion (wavefront) ----
  const gauss = (e, t, n, r) => { const i = Math.abs(e - t); return Math.exp(-(i * i) / (2 * n * n)) * r; };
  const ramp = (e, t) => (e <= 0 ? 0 : Math.min(1, e / t));
  const wobbleFn = (e, t) => t * (0.038 * Math.sin(e * 3 + 1.4) + 0.024 * Math.sin(e * 7 - 0.8) + 0.014 * Math.sin(e * 11 + 2.1));
  const bandVar = (e, t) => 1 + t * (0.35 * Math.sin(e * 4 + 1.7) + 0.15 * Math.sin(e * 9 - 2.3));
  const shardOff = (e, t) => {
    if (t <= 0) return 0;
    const n = e / (Math.PI * 2), r = Math.floor(n * 19), i = Math.floor(n * 47), a = Math.floor(n * 11);
    return t * (hash(r * 503 + i * 301 + 199) * 0.52 + hash(i * 709 + a * 977 + 51) * 0.33 + hash(r * 401 + a * 601 + 17) * 0.15 - 0.5) * 0.15;
  };
  const shardScale = (e, t) => (t <= 0 ? 1 : 1 + t * 0.4 * (hash(Math.floor((e / (Math.PI * 2)) * 17) * 911 + 257) - 0.5));
  const FULL = { skip: false, wf: 0, only: false, core: 1, r1: 1, r2: 1, cell: 1, trail: 1, shape: 1 };
  const SKIP = { skip: true };
  const ONLY = (w) => ({ skip: false, only: true, wf: w });
  function explosion(dist, ang, n) {
    if (n >= 1) return FULL;
    if (n < 0.5) {
      const t = n <= 0.3 ? easeOut3(n / 0.3) * 0.8 : n <= 0.4 ? 0.8 : 0.8 * (1 - cube((n - 0.4) / 0.1));
      if (t <= 0) return SKIP;
      return Math.abs(dist - t) > 0.09 ? SKIP : ONLY(gauss(dist, t, 0.032, C.primaryPeak));
    }
    const i = (n - 0.5) / 0.5;
    const a = wobbleFn(ang, C.wobble) + shardOff(ang, C.shard);
    const o = Math.max(0, i + a), s = Math.max(0, i - C.expLag + a);
    const c = gauss(dist, o, 0.032, C.primaryPeak);
    const l = i > C.expLag;
    const u = l ? gauss(dist, s, 0.055, C.expSecondary) * ramp(i - C.expLag, 0.05) : 0;
    const d = Math.max(c, u), f = Math.abs(dist - o), p = Math.abs(dist - s);
    const m = 0.09 * bandVar(ang, C.bandVariance) * shardScale(ang, C.shard);
    if (i < 0.55) return f > m && (!l || p > m) ? SKIP : ONLY(d);
    return { skip: false, only: false, wf: d * (1 - (i - 0.55) / 0.45) * 0.85,
      core: smooth(0.55, 0.7, i), r1: smooth(0.68, 0.82, i), r2: smooth(0.78, 0.92, i),
      cell: smooth(0.86, 1, i), trail: smooth(0.8, 0.95, i), shape: smooth(0.9, 1, i) };
  }
  const easeOut3 = (e) => 1 - (1 - e) ** 3;

  // ---- hover ripple ----
  let ripples = [], lastRip = { x: 0, y: 0, t: 0 };
  function prepRipples(now) {
    const sig = C.rippleSigma * S, spd = C.rippleSpeed * S, maxR = 1.25 * Math.hypot(W, H);
    const fadeRate = C.rippleFade, out = [];
    ripples = ripples.filter((r) => now - r.born <= 6 && Math.exp(-(now - r.born) * fadeRate) >= 0.0025);
    for (const r of ripples) {
      const e = now - r.born; if (e < 0) continue;
      const fade = Math.exp(-e * fadeRate); if (fade < 0.002) continue;
      out.push({ x: r.x, y: r.y, fade, r1: Math.min(e * spd, maxR), r2: Math.min(Math.max(0, e - C.rippleLag) * spd, maxR) });
    }
    return { list: out, sig, perPeak: C.rippleGain * 0.38, sec: C.rippleSecondary };
  }
  function rippleAmp(x, y, rp) {
    if (rp.perPeak <= 0 || !rp.list.length) return 0;
    const reach = 6 * rp.sig; let d = 0;
    const lim = (1.25 * Math.hypot(W, H) + reach) ** 2;
    for (const n of rp.list) {
      const dx = x - n.x, dy = y - n.y, s = dx * dx + dy * dy;
      if (s > lim) continue;
      const c = Math.sqrt(s);
      d += (gauss(c, n.r1, rp.sig, rp.perPeak) + gauss(c, n.r2, rp.sig * 1.12, rp.perPeak * rp.sec)) * n.fade;
    }
    return Math.min(1, d);
  }

  // ---- structure layers ----
  function coreAmp(nx, ny, dist, rIn, t) {
    const f = C.coreFreq, b = 0.78, mix = 0.34, w = 0.72;
        const dx = t * C.coreDriftX, dy = t * C.coreDriftY;
    const X = nx * f + dx, Y = ny * f + dy;
    const g = warpedNoise(X, Y, t * C.coreSpeed) * 0.5 + 0.5;
    const v = voronoi(X * b, Y * b);
    const y = v * (1 - mix + mix * g) * w + g * (1 - w);
    const s = y * y * (3 - 2 * y);
    const fall = (1 - dist / rIn) ** 0.35;
    return Math.min(1, Math.max(0.08, s) * fall * C.coreContrast);
  }
  function ring1(r, dx, dy, R, W, t) {
    const o = (r - (R - W)) / W, s = Math.sin(o * Math.PI), c = Math.atan2(dy, dx);
    const l = Math.sin(c * 6 + t * 1.4) * 0.3 + Math.sin(c * 10 - t * 0.9) * 0.25 + Math.sin(c * 3 + t * 0.7) * 0.25 + 0.5;
    const d = Math.abs(((c - t * 1.8 + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const f = Math.exp(-(d * d) / (2 * 0.12 * 0.12));
    return Math.max(0, (l + f * 0.7) * s) * 0.9;
  }
  function ring2(r, dx, dy, R, W, t) {
    const o = (r - (R - W)) / W, s = Math.sin(o * Math.PI), c = Math.atan2(dy, dx);
    const l = Math.sin(c * 8 - t * 1.1) * 0.28 + Math.sin(c * 14 + t * 0.8) * 0.22 + Math.sin(c * 4 - t * 0.5) * 0.25 + 0.5;
    const u = t * 1.2, d2 = -t * 0.9 + Math.PI;
    const f = Math.abs(((c - u + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const p = Math.abs(((c - d2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const m = Math.exp(-(f * f) / (2 * 0.14 * 0.14)) * 0.6 + Math.exp(-(p * p) / (2 * 0.18 * 0.18)) * 0.4;
    return Math.max(0, (l + m) * s) * 0.8;
  }

  // ---- cells ----
  const rnd = Math.random;
  const mkIn = (p = 0) => ({ angle: rnd() * 6.2832, startR: 0.5 + rnd() * 0.05, sigma: C.cellSigma * (0.7 + rnd() * 0.4), progress: p, speed: 0.0018 + rnd() * 0.0014, wobble: (rnd() - 0.5) * 0.55 });
  const mkOut = (p = 0) => ({ angle: rnd() * 6.2832, startR: 0.01 + rnd() * 0.04, sigma: C.outCellSigma * (0.7 + rnd() * 0.5), progress: p, speed: 0.0016 + rnd() * 0.0012, wobble: (rnd() - 0.5) * 0.35 });
  const mkHalo = (p = 0) => ({ angle: rnd() * 6.2832, startR: 0.5 + rnd() * 0.11, attractR: 0.045 + rnd() * 0.055, sigmaMul: 0.62 + rnd() * 0.38, progress: p, speed: 85e-5 + rnd() * 75e-5, wobble: (rnd() - 0.5) * 0.22 });

  const golden = Math.PI * (3 - Math.sqrt(5));
  function mkShape(p, idx, n) {
    const r = idx * golden + 0.7, rad = 0.08 + 0.27 * Math.sqrt((idx + 1) / (Math.max(1, n) + 1));
    const a = SHAPES[Math.floor(rnd() * 3)];
    const rest = SHAPES.filter((s) => s !== a);
    const t1 = 0.15 + rnd() * 0.05, t2 = t1 + 0.18 + rnd() * 0.08, t3 = t2 + 0.05 + rnd() * 0.02, t4 = t3 + 0.16 + rnd() * 0.08;
    return {
      x: 0.5 + rad * Math.cos(r) + (rnd() - 0.5) * 0.06, y: 0.5 + rad * Math.sin(r) + (rnd() - 0.5) * 0.06,
      driftAmp: 0.04 + rnd() * 0.06, driftFreqX: 0.18 + rnd() * 0.22, driftFreqY: 0.14 + rnd() * 0.2,
      driftPhaseX: rnd() * 6.2832, driftPhaseY: rnd() * 6.2832, sizeVar: 0.55 + rnd() * 0.7,
      shapeA: a, shapeB: rest[Math.floor(rnd() * 2)], progress: p, speed: 0.0018 + rnd() * 0.0014, t1, t2, t3, t4, idx,
    };
  }
  function shapePhase(e, t1, t2, t3, t4) {
    if (e < t1) { const n = e / t1; return { scale: Math.max(0, 1 + 0.28 * Math.sin(n * Math.PI * 4) * (1 - n) - (1 - n) ** 3 * 1.28), morphT: 0 }; }
    if (e < t2) return { scale: 1, morphT: 0 };
    if (e < t3) { const t = (e - t2) / (t3 - t2); return { scale: 1, morphT: Math.max(0, Math.min(1, 1 + 0.25 * Math.sin(t * Math.PI * 3) * (1 - t) - (1 - t) ** 3 * 1.25)) }; }
    if (e < t4) return { scale: 1, morphT: 1 };
    const a = (e - t4) / (1 - t4); return { scale: 1 - a * a, morphT: 1 };
  }
  function sizeFor(v, base, mn, mx) {
    const hi = Math.max(mn, mx), lo = Math.min(mn, hi), o = v * base;
    return o >= lo && o <= hi ? o : lo + Math.max(0, Math.min(1, (v - 0.55) / 0.7)) * (hi - lo);
  }
  const sdSquare = (x, y, n) => { const a = Math.abs(x) - n, b = Math.abs(y) - n; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
  const sdCircle = (x, y, n) => Math.hypot(x, y) - n;
  function sdTriangle(x, y, n) {
    const r = Math.sqrt(3); let i = Math.abs(x) - n, a = y + n / r;
    if (i + r * a > 0) { const e = i, t = a; i = (e - r * t) * 0.5; a = (-r * e - t) * 0.5; }
    i -= Math.max(Math.min(i, 0), -2 * n);
    return -Math.hypot(i, a) * Math.sign(a);
  }
  const sdf = (k, x, y, n) => (k === "circle" ? sdCircle(x, y, n) : k === "triangle" ? sdTriangle(x, y, n) : sdSquare(x, y, n));

  // ---- state ----
  let W = 0, H = 0, S = 0, K = 1, cx = 0, cy = 0, dpr = 1;
  let inward = [], outward = [], halo = [], shapes = [];
  let trail = [];
  let time = 0, entry = 0;
  const mouse = { x: -1, y: -1, active: false };

  function reset() {
    inward = Array.from({ length: C.cellCount }, (_, i) => mkIn(i / C.cellCount));
    outward = Array.from({ length: C.outCellCount }, (_, i) => mkOut(i / C.outCellCount));
    halo = Array.from({ length: C.haloCellCount }, (_, i) => mkHalo(i / C.haloCellCount));
    shapes = Array.from({ length: C.sqCount }, (_, i) => mkShape(i / C.sqCount, i, C.sqCount));
    trail = []; ripples = []; time = 0; entry = 0;
  }
  function resize() {
    dpr = window.devicePixelRatio || 1;
    const pw = window.innerWidth, ph = window.innerHeight;
    // small embeds (gallery thumbnails) render a scaled-down copy of a 720px design
    K = Math.min(1, Math.min(pw, ph) / 720);
    W = pw / K; H = ph / K;
    canvas.width = Math.round(pw * dpr); canvas.height = Math.round(ph * dpr);
    ctx.setTransform(dpr * K, 0, 0, dpr * K, 0, 0);
    S = Math.min(W, H); cx = W / 2; cy = H / 2;
  }

  function advance(list, make, dt) {
    for (let i = 0; i < list.length; i++) { list[i].progress += list[i].speed * dt; if (list[i].progress >= 1) list[i] = make(0); }
  }

  // cells → world-space gaussians
  function cellFields(list, kind) {
    return list.map((a) => {
      const s = a.progress;
      let c, l, u, d, f, p;
      if (kind === "in") {
        c = cube(s); l = (1 - s) ** 2; u = a.angle + a.wobble * Math.sin(s * Math.PI * 2.5) * l;
        d = Math.sin(s * Math.PI) ** 1.4; f = a.startR * (1 - c) + C.rRing2 * c; p = a.sigma * S * d;
      } else if (kind === "out") {
        c = 1 - (1 - s) ** 2.5; l = (1 - s) ** 2; u = a.angle + a.wobble * Math.sin(s * Math.PI * 2) * l;
        d = Math.sin(s * Math.PI) ** 1.6; f = a.startR * (1 - c) + C.rRing2 * c; p = a.sigma * S * d;
      } else {
        c = cube(s); l = (1 - s) ** 1.6; u = a.angle + a.wobble * Math.sin(s * Math.PI * 3.2) * l;
        d = Math.sin(s * Math.PI) ** 1.15; f = a.startR * (1 - c) + a.attractR * c; p = C.haloCellSigma * a.sigmaMul * S * d;
      }
      return { x: cx + Math.cos(u) * f * S, y: cy + Math.sin(u) * f * S, twoSig2: 2 * p * p, cutoff: p * 3, env: d };
    });
  }
  function cellAmp(x, y, fields) {
    let r = 0;
    for (const i of fields) {
      if (i.env < 0.01) continue;
      const dx = x - i.x, dy = y - i.y;
      if (Math.abs(dx) > i.cutoff || Math.abs(dy) > i.cutoff) continue;
      const o = dx * dx + dy * dy;
      if (o > i.cutoff * i.cutoff) continue;
      const s = Math.exp(-o / i.twoSig2);
      if (s > r) r = s;
    }
    return r;
  }
  function shapeAmp(x, y, fields, edge) {
    let best = 0;
    for (const a of fields) {
      const dx = x - a.cx, dy = y - a.cy;
      if (Math.abs(dx) > a.half + edge * 2 || Math.abs(dy) > a.half + edge * 2) continue;
      const l = sdf(a.shapeA, dx, dy, a.half), u = sdf(a.shapeB, dx, dy, a.half);
      const d = Math.abs(l + (u - l) * a.morphT), f = edge * 0.55, p = Math.exp(-(d * d) / (2 * f * f));
      if (p < 0.015) continue;
      const m = Math.min(1, p * a.scale * 4);
      if (m > best) best = m;
    }
    return best;
  }
  function trailAmp(x, y, samples, twoSig2, cullR2) {
    let a = 0;
    for (const o of samples) {
      const dx = x - o.x, dy = y - o.y, c = dx * dx + dy * dy;
      if (c > cullR2) continue;
      a += Math.exp(-c / twoSig2) * o.weight;
      if (a >= 1) return 1;
    }
    const m = Math.min(1, a); return m * m * (3 - 2 * m);
  }

  function dot(x, y, a, mn, mx, jit) {
    ctx.beginPath(); ctx.arc(x, y, (mn + a * (mx - mn)) * jit, 0, 6.2832); ctx.fillStyle = dotColor(a); ctx.fill();
  }
  function trailDot(x, y, a, nx, ny, mn, mx, jit) {
    const u = 0.3 + (warpedNoise(nx * 4.5, ny * 4.5, time * 0.35) * 0.5 + 0.5) * 1.5;
    ctx.beginPath(); ctx.arc(x, y, (mn + a * (mx - mn)) * jit * u, 0, 6.2832); ctx.fillStyle = trailColor(a); ctx.fill();
  }

  function fit(list, n, make) { while (list.length < n) list.push(make(Math.random())); list.length = n; }
  function syncCounts() {
    fit(inward, Math.round(C.cellCount), mkIn); fit(outward, Math.round(C.outCellCount), mkOut);
    fit(halo, Math.round(C.haloCellCount), mkHalo);
    fit(shapes, Math.round(C.sqCount), (p) => mkShape(p, shapes.length, Math.round(C.sqCount)));
  }

  function frame(dtFrames) {
    syncCounts();
    time += 0.016 * dtFrames;
    entry = Math.min(1, entry + (0.016 * dtFrames) / C.entrySec);
        advance(inward, mkIn, dtFrames); advance(outward, mkOut, dtFrames);
    advance(halo, mkHalo, dtFrames); advance(shapes, (p) => mkShape(p, 0, C.sqCount), dtFrames);
    const cellF = cellFields(inward, "in"), outF = cellFields(outward, "out"), haloF = cellFields(halo, "halo");

    const now = performance.now() / 1000;
    trail = trail.filter((o) => now - o.born < C.trailLife);
    const n = trail.length;
    const samples = trail.map((o, i) => {
      const s = (now - o.born) / C.trailLife, c = i / Math.max(1, n - 1);
      return { x: o.x, y: o.y, weight: (1 - s) ** 2 * (0.08 + c * 0.92) };
    }).filter((o) => o.weight >= 0.005);
    if (mouse.active && mouse.x > 0) samples.push({ x: mouse.x, y: mouse.y, weight: 1 });
    const rp = prepRipples(now);
    const sg = C.trailSigma * S, twoSig2 = 2 * sg * sg, cullR2 = (sg * 2.8) ** 2;

    const sf = [];
    for (const o of shapes) {
      const ph = shapePhase(o.progress, o.t1, o.t2, o.t3, o.t4);
      if (ph.scale < 0.01) continue;
      sf.push({
        cx: cx + (o.x - 0.5 + Math.sin(time * o.driftFreqX + o.driftPhaseX) * o.driftAmp) * S,
        cy: cy + (o.y - 0.5 + Math.sin(time * o.driftFreqY + o.driftPhaseY) * o.driftAmp) * S,
        half: sizeFor(o.sizeVar, C.sqHalf, C.minSize, C.maxSize) * ph.scale,
        morphT: ph.morphT, shapeA: o.shapeA, shapeB: o.shapeB, scale: ph.scale,
      });
    }

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#111111"; ctx.fillRect(0, 0, W, H);

    const en = easeOut4(entry);
    const sp = C.spacing, cols = Math.ceil(W / sp) + 2, rows = Math.ceil(H / sp) + 2;
    const breathe = 1 + C.coreBreathe * Math.sin(time * 1.1) * Math.cos(time * 0.7);
    const rIn = C.rInner * breathe;

    for (let row = 0; row < rows; row++) {
      const off = row % 2 === 0 ? 0 : sp * 0.5;
      for (let col = 0; col < cols; col++) {
        const x = col * sp + off - sp, y = row * sp - sp;
        const dxW = (x - cx) / S, dyW = (y - cy) / S;
        const dist = Math.hypot(dxW, dyW);
        const nx = x / S, ny = y / S;
        const rj = hash2(col, row);
        const ex = explosion(dist, Math.atan2(dyW, dxW), en);
        if (ex.skip) continue;
        if (ex.only) { if (ex.wf >= 0.05) dot(x, y, Math.min(1, ex.wf), C.dotMin, C.dotMax, 0.65 + rj * 0.35); continue; }
        const g = (k) => (en >= 1 ? 1 : +(rj < ex[k]));
        const cell = Math.min(0.75, Math.max(cellAmp(x, y, cellF), cellAmp(x, y, outF), cellAmp(x, y, haloF))) * g("cell");
        let st = 0;
        if (dist < rIn) st = coreAmp(nx, ny, dist, rIn, time) * g("core");
        else if (dist > C.rRing1 - C.rRing1W && dist < C.rRing1) st = ring1(dist, dxW, dyW, C.rRing1, C.rRing1W, time) * g("r1");
        else if (dist > C.rRing2 - C.rRing2W && dist < C.rRing2) st = ring2(dist, dxW, dyW, C.rRing2, C.rRing2W, time) * g("r2");
        const amp = Math.min(1, cell + st + (en >= 1 ? 0 : ex.wf));
        const trg = g("trail");
        const tr = Math.min(1, (samples.length ? trailAmp(x, y, samples, twoSig2, cullR2) : 0) * trg + rippleAmp(x, y, rp) * trg * C.rippleBlend);
        const sh = sf.length ? shapeAmp(x, y, sf, C.sqEdge) * g("shape") : 0;
        if (amp < 0.012 && tr < 0.01 && sh < 0.012) continue;
        const jit = 0.65 + rj * 0.35;
        if (amp >= 0.012) dot(x, y, amp, C.dotMin, C.dotMax, jit);
        if (tr > 0.01) trailDot(x, y, tr, nx, ny, C.dotMin, C.dotMax, jit);
        if (sh >= 0.012) dot(x, y, Math.min(1, sh ** 0.4), C.shapeDotMin, C.shapeDotMax, jit);
      }
    }
  }


  // ---- parameter panel ----
  const DEFAULTS = { ...C };
  // Tuned values survive reloads: only the entries that differ from DEFAULTS are kept in
  // localStorage, and only the Reset button clears them. DEFAULTS stays the source values,
  // so the gallery's "copy prompt" still reports exactly what was changed.
  const STORE_KEY = "motionlab:halftone:params";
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
  // lets the gallery's "copy prompt" button read the live parameter values
  window.__motionLabParams = { configName: "C", get: () => ({ ...C }), defaults: DEFAULTS };
  const SCHEMA = {
    Grid: { spacing: [3, 20, 0.5], dotMin: [0.1, 1, 0.05], dotMax: [0.5, 5, 0.1] },
    Structure: {
      coreBreathe: [0, 0.15, 0.005], coreContrast: [0.5, 3, 0.1], coreDriftX: [-1.2, 1.2, 0.02], coreDriftY: [-1.2, 1.2, 0.02],
      coreFreq: [1, 20, 0.5], coreSpeed: [0.01, 3, 0.01], rInner: [0.05, 0.25, 0.001],
      rRing1: [0.1, 0.45, 0.001], rRing1W: [0.005, 0.06, 0.001], rRing2: [0.25, 0.72, 0.001], rRing2W: [0.005, 0.06, 0.001],
    },
    Cells: {
      cellCount: [1, 20, 1], cellSigma: [0.005, 0.1, 0.001], haloCellCount: [0, 36, 1], haloCellSigma: [0.003, 0.018, 0.0005],
      outCellCount: [1, 20, 1], outCellSigma: [0.005, 0.1, 0.001],
    },
    Shapes: {
      sqCount: [1, 8, 1], sqHalf: [8, 80, 1], sqEdge: [1, 12, 0.5], minSize: [2, 60, 1], maxSize: [20, 140, 1],
      shapeDotMin: [0.05, 2, 0.05], shapeDotMax: [0.2, 6, 0.1],
    },
    Trail: {
      trailLife: [0.3, 3, 0.1], trailSigma: [0.005, 0.08, 0.001], rippleBlend: [0, 1, 0.02], rippleFade: [0.25, 4, 0.05],
      rippleGain: [0, 1.6, 0.05], rippleLag: [0, 0.28, 0.005], rippleSecondary: [0, 1.2, 0.05], rippleSigma: [0.008, 0.07, 0.001],
      rippleSpeed: [0.08, 1.4, 0.02],
    },
    Explosion: {
      bandVariance: [0, 2, 0.05], primaryPeak: [0.3, 2, 0.05], expLag: [0.05, 0.3, 0.01], expSecondary: [0, 1.5, 0.05],
      shard: [0, 2.5, 0.05], wobble: [0, 3, 0.05],
    },
  };

  // Tweakpane 4 (MIT, vendored in /public/vendor) builds the panel. It is an ES module, so it
  // is pulled in with a dynamic import; if it fails to load, the effect still runs without UI.
  const TWEAKPANE_URL = "../../vendor/tweakpane-4.0.5.min.js";
  async function buildPanel() {
    if (window.innerWidth < 640) return; // gallery thumbnails stay clean
    let Pane;
    try { ({ Pane } = await import(TWEAKPANE_URL)); } catch (err) { console.warn("[halftone] panel unavailable:", err); return; }

    const css = document.createElement("style");
    css.textContent = `
      .ht-pane{position:fixed;top:var(--hp-top,16px);right:16px;width:280px;max-height:calc(100vh - var(--hp-top,16px) - 16px);
        overflow-y:auto;z-index:10;border-radius:8px;box-shadow:0 8px 32px rgba(0,0,0,.45)}
      .ht-pane .pane-btn-row{display:flex}.ht-pane .pane-btn-row>*{flex:1;min-width:0}.ht-pane .pane-btn-row>:first-child{padding-right:2px}.ht-pane .pane-btn-row>:last-child{padding-left:2px}
      .ht-pane .tp-rotv{--tp-base-background-color:rgba(24,24,24,.88);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
    `;
    document.head.appendChild(css);
    // embedded in the gallery viewer: keep clear of its floating top bar
    if (window.self !== window.top) document.documentElement.style.setProperty("--hp-top", "84px");
    const host = document.createElement("div"); host.className = "ht-pane";
    document.body.appendChild(host);

    const pane = new Pane({ container: host, title: "Halftone" });
    const replayBtn = pane.addButton({ title: "Replay" });
    replayBtn.on("click", reset);
    const resetBtn = pane.addButton({ title: "Reset" });
    resetBtn.on("click", () => { Object.assign(C, DEFAULTS); pane.refresh(); saveParams(); reset(); });
    // Tweakpane stacks buttons; sit Replay and Reset side by side in one row
    const row = document.createElement("div"); row.className = "pane-btn-row";
    replayBtn.element.before(row); row.append(replayBtn.element, resetBtn.element);
    for (const [group, items] of Object.entries(SCHEMA)) {
      const f = pane.addFolder({ title: group, expanded: group === "Structure" || group === "Grid" });
      for (const [key, [min, max, step]] of Object.entries(items)) f.addBinding(C, key, { min, max, step });
    }
    host.addEventListener("pointermove", (e) => e.stopPropagation());
    host.addEventListener("dblclick", (e) => e.stopPropagation());
    pane.on("change", saveParams);
    window.__halftonePane = pane; // handy for debugging / exportState()
  }

  // ---- input ----
  canvas.addEventListener("pointermove", (ev) => {
    const wasActive = mouse.active;
    mouse.x = (ev.clientX / K); mouse.y = (ev.clientY / K); mouse.active = true;
    const now = performance.now() / 1000;
    if (C.rippleGain > 0 && C.rippleBlend > 0) {
      const dx = (ev.clientX / K) - lastRip.x, dy = (ev.clientY / K) - lastRip.y;
      if (!wasActive || Math.hypot(dx, dy) >= 9 || now - lastRip.t >= 0.048) {
        ripples.push({ x: (ev.clientX / K), y: (ev.clientY / K), born: now }); if (ripples.length > 36) ripples.shift();
        lastRip = { x: (ev.clientX / K), y: (ev.clientY / K), t: now };
      }
    }
    trail.push({ born: now, x: (ev.clientX / K), y: (ev.clientY / K) });
    if (trail.length > 48) trail.shift();
  });
  canvas.addEventListener("pointerleave", () => { mouse.active = false; });
  canvas.addEventListener("dblclick", reset);
  window.addEventListener("resize", resize);

  resize(); reset(); buildPanel();
  let last = 0;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) { entry = 1; frame(0); }
  else requestAnimationFrame(function loop(t) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = t; return; }
    const dt = Math.min(2, Math.max(0, ((t - (last || t)) / 1000) * 60));
    last = t; frame(dt);
  });
})();
