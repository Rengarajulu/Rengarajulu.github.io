/* Interactive game resume: scroll-driven side-scroller (v2).
   Content comes from data.js (window.RESUME). All art is drawn in code. */
(() => {
  "use strict";
  const R = window.RESUME;
  const $ = (id) => document.getElementById(id);
  const canvas = $("game");
  const ctx = canvas.getContext("2d");

  // ---------- constants ----------
  const BASE_H = 720, MIN_VW = 520, GROUND = 600;
  const G = 2600, MAXV = 950, MAXW = 520, ACC = 3200, KEY_SPEED = 820;
  const HERO_H = 142, INK = "#1d1d2b";
  const SURFACE = 640, SWIM_Y = 1200, SEABED = 1300;
  const UG_FLOOR = GROUND + 800, CAVE_TOP = GROUND + 260, SKY_FLOOR = GROUND - 760, RIM = GROUND - 100, RIG_S = 0.222;
  const HEAD = "Fredoka, Nunito, sans-serif", BODY = "Nunito, system-ui, sans-serif";
  const SKIN = "#f6c49a", SKIN_D = "#d99a6c", HOOD = "#e53b2f", HOOD_D = "#a92319", JEANS = "#2f5590", JEANS_D = "#1f3a66";

  // ---------- state ----------
  const hero = { x: 220, y: GROUND, vx: 0, vy: 0, onGround: true, face: 1, lock: null, squash: 0, phase: 0, swim: 0, rot: 0, mode: "land", splashT: 0, anim: null, climb: 0, angryT: 0, cheerT: -1, helloT: 0 };
  let target = 220, idle = 9, started = false, built = false, coinCount = 0, time = 0, curLevel = -1, celebrated = false, camStart = 0;
  const parts = [];
  const keys = { up: false, down: false };

  // ---------- view ----------
  let DPR = 1, W = 0, H = 0, scale = 1, VW = 0, VH = 0, camX = 0, camY = 0, camY0 = 0, camDy = 0;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    scale = Math.min(H / BASE_H, W / MIN_VW);
    VW = W / scale; VH = H / scale;
    camY0 = -(VH - BASE_H) * 0.55; camY = camY0 + camDy;
    if (built && !started) placeStartProps();
  }
  addEventListener("resize", resize);
  resize();

  // ---------- helpers ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { const x = hexToRgb(a), y = hexToRgb(b); return "#" + x.map((v, i) => Math.round(lerp(v, y[i], t)).toString(16).padStart(2, "0")).join(""); }
  const shade = (h, a) => a > 0 ? mix(h, "#ffffff", a) : mix(h, "#000000", -a);
  function rrc(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  const rr = (x, y, w, h, r) => rrc(ctx, x, y, w, h, r);
  const mctx = document.createElement("canvas").getContext("2d");
  function wrapText(text, font, maxW) {
    mctx.font = font; const out = [];
    String(text).split("\n").forEach((para) => {
      let line = "";
      para.split(" ").forEach((w) => {
        const t = line ? line + " " + w : w;
        if (mctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
      });
      out.push(line);
    });
    return out;
  }
  function starPath(c, x, y, r, inner = 0.45) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath();
  }
  function star(c, x, y, r, fill, lw = 2) { starPath(c, x, y, r); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } }
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function rad(c, x, y, r0, r1, stops, ox = 0, oy = 0) { const g = c.createRadialGradient(x + ox, y + oy, r0, x, y, r1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }

  // sprite cache: draw once into an offscreen canvas, blit every frame
  const SPR = {};
  function spr(key, w, h, ox, oy, fn, k = 2) {
    let s = SPR[key]; if (s) return s;
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
    const c = cv.getContext("2d"); c.scale(k, k); c.translate(ox, oy); c.lineJoin = "round"; c.lineCap = "round";
    fn(c);
    return (SPR[key] = { cv, w, h, ox, oy });
  }
  function blit(s, x, y, sc = 1) { ctx.drawImage(s.cv, x - s.ox * sc, y - s.oy * sc, s.w * sc, s.h * sc); }

  // ---------- assets ----------
  const IMG = {};
  function loadImg(key, src) {
    return new Promise((res) => { if (!src) return res(); const i = new Image(); i.onload = () => { IMG[key] = i; res(); }; i.onerror = () => res(); i.src = src; });
  }
  const loads = [loadImg("atlas", "assets/hero-atlas.png"), loadImg("logo0", R.work[0] && R.work[0].logo)];
  let rig = null;
  R.galleries.forEach((g) => g.images.forEach((im) => loads.push(loadImg(im.id, "assets/gallery/thumb/" + im.id + ".jpg"))));
  function prepHead() { if (IMG.atlas && window.HeroRig) rig = window.HeroRig(IMG.atlas); }

  // ---------- world ----------
  const levels = [], panels = [], hazards = [], blocks = [], coins = [], frames = [], trophies = [], landmarks = [], signs = [], decor = [], startProps = [];
  let WORLD_END = 0, WATER = null, FLAG_X = 0, CAVE = null, SKY = null, GY = GROUND;
  const WELCOME = { x: 600, y: 210 };

  function coinRow(x, n, y = GY - 60, gap = 46) { for (let i = 0; i < n; i++) coins.push({ x: x + i * gap, y, taken: false }); }
  function coinArc(x0, x1) { const n = 4; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; coins.push({ x: lerp(x0, x1, t), y: GY - 70 - Math.sin(t * Math.PI) * 140, taken: false }); } }
  function addHazard(h) { h.gy = GY; hazards.push(h); if (h.type !== "bug") coinArc(h.x0 - 30, h.x1 + 30); return h; }
  function pit(x, w = 130) { return addHazard({ type: "pit", x0: x, x1: x + w, h: 0 }); }
  function crate(x, label, stack = 1) { return addHazard({ type: "crate", x0: x, x1: x + 70, h: 64 * stack, label, stack }); }
  function bug(x, range = 160) { const b = { type: "bug", x, home: x, range, dir: -1, h: 46, dead: 0, x0: 0, x1: 0, gy: GY }; hazards.push(b); return b; }
  function panel(x, y, w, title, bullets, o = {}) { const p = Object.assign({ id: panels.length, x, y, w, title, bullets, color: "#e4572e", kind: "board", gy: GY }, o); layoutPanel(p); panels.push(p); return p; }
  function startLevel(name, num, x) { const L = { name, num, start: x, end: 0 }; levels.push(L); signs.push({ x: x + 60, num, name }); return L; }
  function tree(kind, x, s = 1) { decor.push({ kind, x, s }); }
  function trophy(x, icon) { trophies.push({ x, icon, gy: GY }); }

  function layoutPanel(p) {
    for (let tries = 0; tries < 4; tries++) {
      p.tf = `700 ${p.big ? 25 : 21}px ${HEAD}`; p.tl = p.big ? 30 : 26;
      p.bf = `700 16px ${BODY}`; p.bl = 22;
      p.titleLines = wrapText(p.title, p.tf, p.w - 40);
      p.items = (p.bullets || []).map((b) => wrapText(b, p.bf, p.w - 62));
      p.titleH = p.titleLines.length * p.tl + 20;
      const n = p.items.reduce((s, l) => s + l.length, 0);
      p.h = p.titleH + 14 + (p.imgH ? p.imgH + 14 : 0) + n * p.bl + Math.max(0, p.items.length - 1) * 6 + 14;
      if (p.kind !== "board" || p.h < 380 || p.w >= 480) break;
      p.w += 40;
    }
    if (!p.y) p.y = Math.max(p.gy - 505, p.gy - 150 - p.h);
  }

  function build() {
    let x = 0;
    // ----- start -----
    const L0 = startLevel("Start", "", x); signs.pop();
    tree("palm", 90, 1); tree("bush", 430, 0.9); tree("tree", 1010, 1.05); tree("bush", 1190, 0.8);
    coinRow(760, 5);
    x = 1300; L0.end = x;

    // ----- 1. About me -----
    let L = startLevel("About Me", 1, x);
    x += 300;
    let p = panel(x, 0, 460, R.about.title, R.about.bullets, { color: "#e4572e" });
    x += p.w + 120;
    tree("tree", x - 40, 0.95);
    pit(x + 80); x += 360;
    landmarks.push({ type: "rockfort", x: x + 40 });
    tree("palm", x - 40, 0.9);
    p = panel(x + 440, 0, 320, R.hometown.title, R.hometown.bullets, { color: "#2e86de" });
    x += 440 + p.w + 140;
    bug(x); x += 260;
    tree("pine", x - 60, 1);
    p = panel(x, 0, 320, R.languages.title, R.languages.bullets, { color: "#8e44ad" });
    x += p.w + 120;
    tree("tree", x + 20, 1.1); tree("bush", x + 230, 0.9);
    crate(x + 360, "", 1); x += 600;
    tree("cypress", x - 80, 1);
    bug(x, 120); x += 300; L.end = x;

    // ----- 2. Education -----
    L = startLevel("Education", 2, x);
    x += 300;
    landmarks.push({ type: "college", x, w: 620 });
    tree("cypress", x - 50, 1.1); tree("cypress", x + 680, 1.1);
    p = panel(x + 760, 0, 420, R.education.title, R.education.bullets, { color: "#2e86de" });
    x += 760 + p.w + 120;
    pit(x); x += 300;
    R.education.awards.forEach((a, i) => {
      trophy(x + 60, i ? "cup" : "medal");
      p = panel(x + 150, 0, a.img ? 400 : 340, a.title, a.bullets, { color: "#e67e22", img: a.img, imgH: a.img ? 150 : 0 });
      x += 150 + p.w + 140;
      if (i === 0) { bug(x, 100); x += 200; }
    });
    tree("tree", x + 40, 1); x += 300; L.end = x;

    // ----- 3. Skills (underground, through a pipe) -----
    L = startLevel("Skills", 3, x);
    x += 300;
    landmarks.push({ type: "ugsign", x: x - 30 });
    tree("bush", x - 150, 0.8);
    const pa = x + 260;
    x = pa + 230;
    GY = UG_FLOOR;
    R.skills.forEach((grp, gi) => {
      panel(x, 0, 300, grp.group, [grp.items.length + " power-ups ahead", "Bump each ★ block to reveal"], { color: ["#e4572e", "#2e86de", "#16a085"][gi % 3], big: true });
      x += 360;
      grp.items.forEach((it) => { blocks.push({ x: x + 32, y: GY - 344, gy: GY, w: 64, h: 64, skill: it, hit: false, bump: 0, card: 0 }); x += 230; });
      x += 60;
      if (gi < R.skills.length - 1) { crate(x + 140, "", gi + 1); x += 360; }
    });
    coinRow(x - 40, 3);
    const pb = x + 160;
    GY = GROUND;
    CAVE = { pa, pb, x0: pa - 200, x1: pb + 260, lamps: [], gems: [] };
    { const r = rng(31); for (let lx = pa + 160; lx < pb - 100; lx += 520 + r() * 160) CAVE.lamps.push(lx);
      for (let gx = pa + 40; gx < pb + 200; gx += 90 + r() * 170) CAVE.gems.push({ x: gx, s: 0.6 + r() * 0.7, h: r() < 0.5 ? 190 : 285, seed: Math.floor(r() * 99), wall: r() < 0.3 }); }
    tree("tree", pa + 260, 1); tree("pine", pa + 900, 1.05); tree("bush", pa + 1400, 0.9); tree("cypress", pb - 300, 1);
    x = pb + 420; tree("tree", x - 60, 0.9); L.end = x;

    // ----- 4. Work -----
    R.work.forEach((job, ji) => {
      L = startLevel("Work Experience", 4, x);
      x += 300;
      landmarks.push({ type: "city", x: x - 260 });
      landmarks.push({ type: "office", x, w: 520, logo: "logo" + ji });
      p = panel(x + 760, 0, 440, job.title, job.bullets, { color: "#2c3e50" });
      x += 760 + p.w + 160;
      job.points.forEach((pt, i) => {
        landmarks.push({ type: "wflag", x: x - 60, n: i + 1 });
        p = panel(x, 0, 400, pt.title, pt.bullets, { color: ["#e4572e", "#2e86de", "#8e44ad"][i % 3] });
        x += p.w + 140;
        if (i === 0) { bug(x, 120); x += 200; }
        if (i === 1) { pit(x); x += 300; }
      });
      p = panel(x, 0, 320, "🧰 Tech I use", [job.tech.join(" · "), "Hop over my tool crates! 📦"], { color: "#16a085" });
      x += p.w + 120;
      job.tech.forEach((t, i) => { crate(x, t, i % 3 === 2 ? 2 : 1); x += 260; });
      x += 100; L.end = x;
    });

    // ----- 5. Projects (underwater) -----
    L = startLevel("Projects", 5, x);
    x += 300;
    landmarks.push({ type: "divesign", x: x });
    x += 300;
    const x0 = x; let px = x0 + 640;
    const chests = [];
    R.projects.forEach((pr, i) => {
      p = panel(px, SURFACE + 90, 420, pr.name, pr.bullets, { color: ["#0e7490", "#7c3aed", "#db2777"][i % 3], kind: "float" });
      chests.push(px + p.w / 2);
      coinRow(px + p.w + 30, 3, SWIM_Y - 70, 44);
      px += p.w + 170;
    });
    const x1 = px + 600;
    WATER = { x0, x1, chests, decor: [], fish: [], jelly: [] };
    const r = rng(77);
    for (let wx = x0 + 60; wx < x1 - 40; wx += 60 + r() * 90) {
      const q = r();
      WATER.decor.push({ type: q < 0.38 ? "kelp" : q < 0.56 ? "coral" : q < 0.68 ? "brain" : q < 0.8 ? "fan" : q < 0.92 ? "rock" : "starfish", x: wx, s: 0.75 + r() * 0.5, seed: Math.floor(r() * 1000) });
    }
    const fishCols = [["#ffb703", "#fb8500"], ["#ff6b9d", "#c9184a"], ["#8ecae6", "#219ebc"], ["#ffd166", "#ef476f"], ["#06d6a0", "#118ab2"]];
    for (let i = 0; i < 18; i++) WATER.fish.push({ y: SURFACE + 110 + r() * (SEABED - SURFACE - 200), sp: 30 + r() * 50, dir: r() < 0.5 ? -1 : 1, s: 0.6 + r() * 0.7, col: fishCols[i % 5], off: r() * 5000, school: i % 6 === 0 });
    for (let i = 0; i < 5; i++) WATER.jelly.push({ x: x0 + 500 + i * ((x1 - x0 - 800) / 5) + r() * 200, y: SURFACE + 200 + r() * 300, s: 0.7 + r() * 0.5, off: r() * 10 });
    x = x1 + 300; L.end = x;

    // ----- 6. Design gallery -----
    L = startLevel("Design Gallery", 6, x);
    x += 300;
    tree("palm", x - 120, 0.9);
    R.galleries.forEach((g, gi) => {
      p = panel(x, 0, 320, g.title, g.bullets, { color: ["#d35400", "#8e44ad", "#16a085"][gi % 3] });
      x += p.w + 90;
      g.images.forEach((im) => { frames.push({ x, y: 230, w: 300, h: 212, id: im.id, title: im.title }); x += 360; });
      x += 80;
      if (gi < R.galleries.length - 1) { tree("tree", x - 20, 0.85); bug(x + 120, 100); x += 300; }
    });
    x += 100; L.end = x;

    // ----- 7. Achievements (night sky, up a vine) -----
    L = startLevel("Achievements", 7, x);
    x += 300;
    landmarks.push({ type: "vinesign", x: x - 40 });
    const va0 = x + 160, va1 = va0 + 440;
    x = va1 + 220;
    GY = SKY_FLOOR;
    R.achievements.forEach((a, i) => {
      trophy(x + 60, a.icon);
      p = panel(x + 140, 0, 410, a.title, a.bullets, { color: ["#f39c12", "#e4572e", "#8e44ad", "#2e86de"][i % 4], kind: "star" });
      x += 140 + p.w + 110;
      if (i % 3 === 1) { pit(x - 20, 120); x += 220; }
      else if (i % 3 === 2) { bug(x, 90); x += 180; }
    });
    coinRow(x - 60, 3);
    const vb0 = x + 120, vb1 = vb0 + 440;
    GY = GROUND;
    SKY = { va0, va1, vb0, vb1 };
    for (let i = 1; i < 6; i++) { const cx = lerp(va0, va1, i / 6); coins.push({ x: cx + 40, y: vineY(cx) - 80, taken: false }); }
    x = vb1 + 260; tree("pine", vb1 + 140, 0.9); L.end = x;

    // ----- 8. Contact -----
    L = startLevel("Contact", 8, x);
    x += 300;
    p = panel(x, 0, 380, R.contactPanel.title, R.contactPanel.bullets, { color: "#e4572e" });
    x += p.w + 180;
    coinRow(x - 100, 6);
    FLAG_X = x + 300;
    landmarks.push({ type: "castle", x: FLAG_X + 260 });
    tree("pine", FLAG_X + 140, 0.8); tree("pine", FLAG_X + 760, 1);
    x = FLAG_X + 900;
    L.end = x;
    WORLD_END = FLAG_X + 60;

    // start props (hobbies) float around the start card
    R.hobbies.forEach((h, i) => startProps.push({ icon: h.icon, label: h.label, i, x: 0, y: 0 }));
    built = true;
    placeStartProps();
  }

  function startCamX() { return clamp(hero.x - VW * 0.35, -40, 1e9); }
  function placeStartProps() {
    const cx = startCamX(); camX = cx; camStart = cx;
    const wide = W / H > 1.05;
    const FR = wide
      ? [[0.07, 0.14], [0.19, 0.27], [0.07, 0.38], [0.19, 0.5], [0.07, 0.62], [0.93, 0.14], [0.81, 0.27], [0.93, 0.4], [0.81, 0.53]]
      : [[0.1, 0.05], [0.3, 0.05], [0.5, 0.05], [0.7, 0.05], [0.9, 0.05], [0.2, 0.14], [0.4, 0.14], [0.6, 0.14], [0.8, 0.14]];
    startProps.forEach((p, i) => { const f = FR[i % FR.length]; p.x = cx + f[0] * VW; p.y = camY0 + f[1] * VH; p.sc = wide ? 1 : 0.78; });
    WELCOME.x = cx + VW * 0.5; WELCOME.y = Math.max(170, camY0 + VH * 0.28);
  }

  // ---------- underwater path ----------
  function inZone(x) { return WATER && x > WATER.x0 + 10 && x < WATER.x1 + 60; }
  function arcs() { const { x0, x1 } = WATER; return { D0: x0 + 10, D1: x0 + 220, S0: x0 + 760, R0: x1 - 760, R1: x1 - 210, L1: x1 + 60 }; }
  function profile(x) {
    const A = arcs();
    if (x <= A.D0 || x >= A.L1) return GROUND;
    if (x < A.D1) { const t = (x - A.D0) / (A.D1 - A.D0); return lerp(GROUND, SURFACE, t) - 4 * 150 * t * (1 - t); }
    if (x < A.S0) { const t = (x - A.D1) / (A.S0 - A.D1); return lerp(SURFACE, SWIM_Y, Math.sin(t * Math.PI / 2)); }
    if (x < A.R0) return SWIM_Y + Math.sin((x - A.S0) / 110) * 12 * Math.min(1, (x - A.S0) / 200, (A.R0 - x) / 200);
    if (x < A.R1) { const t = (x - A.R0) / (A.R1 - A.R0); return lerp(SWIM_Y, SURFACE, 1 - Math.cos(t * Math.PI / 2)); }
    const t = (x - A.R1) / (A.L1 - A.R1); return lerp(SURFACE, GROUND, t) - 4 * 170 * t * (1 - t);
  }

  // ---------- cave (pipe) + sky (vine) layers ----------
  function floorAt(x) {
    if (CAVE && x > CAVE.pa && x < CAVE.pb + 90) return UG_FLOOR;
    if (SKY && x >= SKY.va1 - 4 && x <= SKY.vb0 + 4) return SKY_FLOOR;
    return GROUND;
  }
  const vease = (t) => t - Math.sin(2 * Math.PI * t) / (2 * Math.PI);
  function vineY(x) {
    if (!SKY) return null;
    if (x >= SKY.va0 && x <= SKY.va1) return lerp(GROUND, SKY_FLOOR, vease((x - SKY.va0) / (SKY.va1 - SKY.va0)));
    if (x >= SKY.vb0 && x <= SKY.vb1) return lerp(SKY_FLOOR, GROUND, vease((x - SKY.vb0) / (SKY.vb1 - SKY.vb0)));
    return null;
  }
  function climbZone(x) { return !!SKY && ((x > SKY.va0 + 4 && x < SKY.va1 - 4) || (x > SKY.vb0 + 4 && x < SKY.vb1 - 4)); }
  function pipeSeq(kind) {
    const { pa, pb } = CAVE, x = hero.x, y = hero.y, X = pb + 90;
    const S = {
      aIn: [["hop", x, y, pa, RIM, 0.42], ["sink", pa, RIM, pa, RIM + 170, 0.5, "pipe"], ["in", pa, RIM + 170, pa, CAVE_TOP + 100, 0.7], ["fall", pa, CAVE_TOP + 100, pa + 80, UG_FLOOR, 0.55]],
      aOut: [["rise", x, y, pa, CAVE_TOP + 90, 0.5, "pipe"], ["in", pa, CAVE_TOP + 90, pa, RIM + 170, 0.7], ["pop", pa, RIM + 170, pa, RIM, 0.45], ["hop", pa, RIM, pa - 100, GROUND, 0.42]],
      bIn: [["walk", x, y, X, UG_FLOOR, 0.6, "pipe"], ["in", X, UG_FLOOR, X, RIM + 170, 1.0], ["pop", X, RIM + 170, X, RIM, 0.45], ["hop", X, RIM, X + 110, GROUND, 0.42]],
      bOut: [["hop", x, y, X, RIM, 0.42], ["sink", X, RIM, X, RIM + 170, 0.5, "pipe"], ["in", X, RIM + 170, X, UG_FLOOR, 1.0], ["walk", X, UG_FLOOR, pb - 70, UG_FLOOR, 0.6]]
    }[kind];
    hero.anim = { kind, segs: S, i: 0, t: 0, dir: kind === "aIn" || kind === "bIn" ? 1 : -1, type: S[0][0] };
    hero.lock = null; hero.vx = 0; hero.mode = "pipe"; hero.onGround = false;
  }
  function runAnim(dt) {
    const A = hero.anim, s = A.segs[A.i];
    if (A.t === 0 && s[6]) Snd.sfx(s[6]);
    A.t += dt;
    const k = Math.min(1, A.t / s[5]), [type, x0, y0, x1, y1] = s, px = hero.x, py = hero.y;
    let x = lerp(x0, x1, k), y = lerp(y0, y1, k);
    if (type === "hop") y -= 4 * (60 + Math.abs(y0 - y1) * 0.6) * k * (1 - k);
    else if (type === "rise") y = lerp(y0, y1, 1 - (1 - k) * (1 - k));
    else if (type === "fall") y = lerp(y0, y1, k * k);
    else if (type === "pop") y = lerp(y0, y1, 1 - (1 - k) * (1 - k));
    hero.x = x; hero.y = y; A.type = type;
    hero.vx = dt > 0 ? (x - px) / dt : 0; hero.vy = dt > 0 ? (y - py) / dt : 0;
    if (Math.abs(x1 - x0) > 1) hero.face = Math.sign(x1 - x0);
    if (k >= 1) {
      A.i++; A.t = 0;
      if ((type === "hop" || type === "fall") && A.i >= A.segs.length) { hero.squash = 1; puff(hero.x, y1, 6, () => ({ vy: rand(-80, -20) })); }
      if (type === "pop") puff(hero.x, RIM - 10, 8, () => ({ vy: rand(-160, -60), color: "rgba(255,240,220,.85)" }));
      if (A.i >= A.segs.length) {
        hero.anim = null; hero.mode = "land"; hero.onGround = true; hero.vx = hero.vy = 0; hero.y = floorAt(hero.x);
        target = clamp(A.dir > 0 ? Math.max(target, hero.x + 60) : Math.min(target, hero.x - 60), 120, WORLD_END); idle = 0;
      }
    }
  }

  // ---------- audio (original chiptune, generated) ----------
  const Snd = {
    ac: null, on: localStorage.getItem("snd") !== "off", step: 0, next: 0, timer: null, mode: "land",
    init() {
      if (this.ac) return;
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ac = new AC(); this.master = this.ac.createGain(); this.master.gain.value = this.on ? 0.5 : 0; this.master.connect(this.ac.destination);
      this.music = this.ac.createGain(); this.music.gain.value = 0.32; this.music.connect(this.master);
      this.next = this.ac.currentTime + 0.1;
      this.timer = setInterval(() => this.schedule(), 40);
    },
    toggle() { this.on = !this.on; localStorage.setItem("snd", this.on ? "on" : "off"); if (this.ac) { this.ac.resume(); this.master.gain.setTargetAtTime(this.on ? 0.5 : 0, this.ac.currentTime, 0.05); } },
    tone(f, t, d, type = "square", vol = 0.2, dest, slideTo) {
      if (!this.ac) return; const o = this.ac.createOscillator(), g = this.ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + d + 0.02);
    },
    midi(n) { return 440 * Math.pow(2, (n - 69) / 12); },
    MEL: [76, 0, 79, 76, 74, 72, 74, 0, 72, 0, 76, 79, 81, 79, 76, 0, 77, 0, 81, 77, 76, 74, 72, 0, 74, 76, 79, 0, 77, 76, 74, 0],
    MEL2: [79, 0, 81, 79, 76, 0, 74, 76, 72, 74, 76, 0, 79, 0, 76, 0, 77, 79, 81, 0, 84, 0, 81, 79, 79, 77, 76, 74, 72, 0, 0, 0],
    BASS: [48, 45, 41, 43],
    schedule() {
      if (!this.ac || !this.on || this.ac.state !== "running") { if (this.ac) this.next = this.ac.currentTime + 0.05; return; }
      const spb = 60 / 132 / 2;
      while (this.next < this.ac.currentTime + 0.25) {
        const s = this.step % 64, bar = Math.floor((s % 32) / 8), mel = s < 32 ? this.MEL : this.MEL2;
        const water = this.mode === "water", night = this.mode === "night";
        const n = mel[s % 32];
        if (n) this.tone(this.midi(water ? n - 12 : n), this.next, spb * 0.9, water ? "sine" : night ? "triangle" : "square", water ? 0.22 : 0.12, this.music);
        if (s % 2 === 0) { const root = this.BASS[bar]; this.tone(this.midi(s % 4 === 0 ? root : root + 7), this.next, spb * 1.6, "triangle", 0.3, this.music); }
        if (!water && s % 4 === 2) this.tone(1800, this.next, 0.03, "square", 0.03, this.music);
        this.step++; this.next += spb;
      }
    },
    sfx(name) {
      if (!this.ac || !this.on) return; const t = this.ac.currentTime;
      if (name === "jump") this.tone(320, t, 0.18, "square", 0.12, null, 760);
      if (name === "coin") { this.tone(988, t, 0.07, "square", 0.1); this.tone(1319, t + 0.07, 0.2, "square", 0.1); }
      if (name === "bump") { this.tone(160, t, 0.08, "square", 0.18); this.tone(660, t + 0.06, 0.12, "triangle", 0.15, null, 990); }
      if (name === "stomp") this.tone(260, t, 0.15, "square", 0.15, null, 60);
      if (name === "warp") this.tone(200, t, 0.35, "sine", 0.2, null, 1200);
      if (name === "pipe") [0, 0.12, 0.24].forEach((d, i) => this.tone(520 - i * 140, t + d, 0.1, "square", 0.13, null, 260 - i * 60));
      if (name === "flag") [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.11, 0.18, "square", 0.12));
      if (name === "splash") {
        const len = 0.55, ac = this.ac, buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.2);
        const src = ac.createBufferSource(); src.buffer = buf;
        const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(260, t + len);
        const g = ac.createGain(); g.gain.value = 0.45; src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
        this.tone(500, t, 0.25, "sine", 0.08, null, 140);
      }
    }
  };

  // ---------- input ----------
  function moveBy(d) { if (!started) beginGame(false); target = clamp(target + d, 120, WORLD_END); idle = 0; }
  function blockedTarget(el) { return el && el.closest && el.closest(".modal, #menu, #hud"); }
  addEventListener("wheel", (e) => {
    if (blockedTarget(e.target)) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 600 : 1;
    let d = e.deltaY * unit; if (Math.abs(e.deltaX) > Math.abs(d)) d = e.deltaX * unit;
    moveBy(clamp(d, -260, 260) * 1.1);
  }, { passive: false });
  addEventListener("keydown", (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "Escape") { closeModals(); $("menu").classList.add("hidden"); return; }
    if (!modalOpen()) {
      if (["ArrowDown", "ArrowRight", "PageDown", "s"].includes(e.key)) { keys.down = true; e.preventDefault(); if (!started) beginGame(true); }
      if (["ArrowUp", "ArrowLeft", "PageUp", "w"].includes(e.key)) { keys.up = true; e.preventDefault(); }
      if ((e.key === "Enter" || e.key === " ") && !started) { e.preventDefault(); beginGame(true); }
    }
  });
  addEventListener("keyup", (e) => {
    if (["ArrowDown", "ArrowRight", "PageDown", "s"].includes(e.key)) keys.down = false;
    if (["ArrowUp", "ArrowLeft", "PageUp", "w"].includes(e.key)) keys.up = false;
  });
  let touchY = null, touchX = null, touchMoved = 0;
  canvas.addEventListener("touchstart", (e) => { touchY = e.touches[0].clientY; touchX = e.touches[0].clientX; touchMoved = 0; Snd.init(); Snd.ac && Snd.ac.resume(); }, { passive: true });
  canvas.addEventListener("touchmove", (e) => {
    if (touchY == null) return; e.preventDefault();
    const y = e.touches[0].clientY, x = e.touches[0].clientX;
    const dy = touchY - y, dx = touchX - x; touchY = y; touchX = x;
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy; touchMoved += Math.abs(d);
    moveBy(d * 2.2);
  }, { passive: false });
  canvas.addEventListener("touchend", (e) => { if (touchMoved < 8 && e.changedTouches[0]) tapAt(e.changedTouches[0].clientX, e.changedTouches[0].clientY); touchY = null; });
  canvas.addEventListener("click", (e) => tapAt(e.clientX, e.clientY));
  canvas.addEventListener("mousemove", (e) => { canvas.style.cursor = frameAt(e.clientX, e.clientY) ? "zoom-in" : "default"; });

  function toWorld(cx, cy) { return { x: cx / scale + camX, y: cy / scale + camY }; }
  function frameAt(cx, cy) { const p = toWorld(cx, cy); return frames.find((f) => p.x > f.x - 14 && p.x < f.x + f.w + 14 && p.y > f.y - 14 && p.y < f.y + f.h + 54); }
  function tapAt(cx, cy) { const f = frameAt(cx, cy); if (f) openLightbox(f); }

  // ---------- DOM UI ----------
  function modalOpen() { return !!document.querySelector(".modal:not(.hidden)"); }
  function closeModals() { document.querySelectorAll(".modal").forEach((m) => m.classList.add("hidden")); }
  document.querySelectorAll(".modal").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m || e.target.hasAttribute("data-close")) m.classList.add("hidden"); }));
  function openLightbox(f) { $("lbImg").src = "assets/gallery/" + f.id + ".jpg"; $("lbImg").alt = f.title; $("lbCap").textContent = f.title; $("lightbox").classList.remove("hidden"); }

  $("startName").textContent = R.name; $("startTitle").textContent = R.title; $("startTag").textContent = R.tagline;
  $("startBtn").addEventListener("click", () => beginGame(true));
  function beginGame(withAudio) {
    if (withAudio) { Snd.init(); Snd.ac && Snd.ac.resume(); }
    if (started) return; started = true;
    if (hero.onGround && !hero.lock && !hero.anim) startJump(760, hero.x);
    $("start").classList.add("gone"); setTimeout(() => $("start").classList.add("hidden"), 600);
    $("hud").classList.remove("hidden"); $("hint").classList.remove("hidden");
  }
  const soundBtn = $("soundBtn");
  const paintSound = () => soundBtn.classList.toggle("off", !Snd.on);
  paintSound();
  soundBtn.addEventListener("click", () => { Snd.init(); Snd.ac && Snd.ac.resume(); Snd.toggle(); paintSound(); });
  $("menuBtn").addEventListener("click", () => $("menu").classList.toggle("hidden"));
  $("replayBtn").addEventListener("click", () => { closeModals(); warpTo(0); });

  function buildMenu() {
    const m = $("menu"); m.innerHTML = "";
    levels.forEach((L, i) => {
      const b = document.createElement("button");
      b.innerHTML = (L.num ? `<small>${L.num}</small>` : "<small>▶</small>") + L.name;
      b.addEventListener("click", () => { m.classList.add("hidden"); warpTo(i); });
      m.appendChild(b);
    });
    const c = document.createElement("button"); c.innerHTML = "<small>✉</small>Send me a message";
    c.addEventListener("click", () => { m.classList.add("hidden"); $("contact").classList.remove("hidden"); });
    m.appendChild(c);
    const ticks = $("progressTicks");
    levels.slice(1).forEach((L) => { const s = document.createElement("span"); s.style.left = (L.start / WORLD_END * 100) + "%"; ticks.appendChild(s); });
    const links = $("links"), C2 = R.contact;
    [["yt", "▶ YouTube", C2.youtube], ["li", "in LinkedIn", C2.linkedin], ["gh", "⌥ GitHub", C2.github]].forEach(([cls, t, href]) => {
      if (!href) return; const a = document.createElement("a"); a.className = cls; a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = t; links.appendChild(a);
    });
  }
  function placeHero(x) {
    const vy = climbZone(x) ? vineY(x) : null;
    hero.x = target = x; hero.y = vy !== null ? vy : floorAt(x); hero.vx = hero.vy = 0; hero.lock = null; hero.anim = null; hero.onGround = vy === null; hero.mode = vy !== null ? "climb" : "land"; hero.rot = 0;
    camX = clamp(x - VW * 0.35, -40, WORLD_END + 500 - VW); camDy = hero.y - GROUND; camY = camY0 + camDy;
    hazards.forEach((h) => { if (h.type === "bug") { h.dead = 0; h.x = h.home; } });
  }
  function warpTo(i) {
    if (!started) beginGame(true);
    const f = $("fade"); f.style.opacity = 1; Snd.sfx("warp");
    setTimeout(() => {
      placeHero(i === 0 ? 220 : levels[i].start + 140);
      if (i < levels.length - 1) { celebrated = false; hero.cheerT = -1; }
      f.style.opacity = 0;
    }, 260);
  }

  $("contactForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const st = $("formStatus"), btn = $("sendBtn"), fd = new FormData(e.target);
    if (fd.get("botcheck")) return;
    if (!R.contact.web3formsKey) { st.className = "err"; st.textContent = "The message form isn't connected yet. Please reach me on LinkedIn for now."; return; }
    btn.disabled = true; st.className = ""; st.textContent = "Sending…";
    try {
      const r = await fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: R.contact.web3formsKey, subject: "New message from your game resume", from_name: fd.get("name"), name: fd.get("name"), email: fd.get("email"), message: fd.get("message") })
      });
      const j = await r.json();
      if (j.success) { st.className = "ok"; st.textContent = "Message sent! I'll get back to you soon. 🎉"; e.target.reset(); }
      else throw new Error(j.message);
    } catch (err) { st.className = "err"; st.textContent = "Couldn't send right now. Please try again, or reach me on LinkedIn."; }
    btn.disabled = false;
  });

  // ---------- particles ----------
  function puff(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) parts.push(Object.assign({ x, y, vx: rand(-120, 120), vy: rand(-200, -40), life: 0.6, t: 0, r: rand(4, 9), color: "rgba(255,255,255,0.85)", g: 300 }, typeof o === "function" ? o(i) : o));
  }
  function popText(x, y, text, color = "#fff") { parts.push({ x, y, vx: 0, vy: -70, life: 0.9, t: 0, text, color, g: 0 }); }
  function splash(x, strength) {
    const n = Math.round(clamp(strength / 30, 14, 34));
    for (let i = 0; i < n; i++) parts.push({ x: x + rand(-24, 24), y: SURFACE - 2, vx: rand(-230, 230), vy: rand(-560, -180), g: 1500, life: 1.1, t: 0, r: rand(2.5, 6), color: i % 3 ? "rgba(210,240,255,.95)" : "rgba(255,255,255,.95)", drop: true });
    parts.push({ x, y: SURFACE, vx: 0, vy: 0, g: 0, life: 0.7, t: 0, ring: true, r: 20 });
    parts.push({ x, y: SURFACE, vx: 0, vy: 0, g: 0, life: 1.0, t: 0, ring: true, r: 34 });
    Snd.sfx("splash");
  }

  // ---------- update ----------
  function hazardEdges(h) { if (h.type === "bug") { h.x0 = h.x - 30; h.x1 = h.x + 30; } return h; }
  function hazardAt(x) { return hazards.find((h) => (h.type !== "bug" || !h.dead) && (hazardEdges(h), x > h.x0 - 25 && x < h.x1 + 25)); }

  function startJump(vy0, x1, extra = {}) {
    const T = 2 * vy0 / G;
    hero.lock = Object.assign({ x0: hero.x, x1, T, t: 0 }, extra);
    hero.vy = -vy0; hero.onGround = false; Snd.sfx("jump");
  }

  function update(dt) {
    time += dt;
    if (!modalOpen()) { if (keys.down) moveBy(KEY_SPEED * dt); if (keys.up) moveBy(-KEY_SPEED * dt); }
    idle += dt;
    const zone = inZone(hero.x);
    const A = WATER ? arcs() : null;

    // keep resting spots out of hazards and out of mid-air dive arcs
    if (idle > 0.25 && !hero.lock) {
      const hz = hazardAt(target);
      if (hz) target = (target - hz.x0 < hz.x1 - target) ? hz.x0 - 40 : hz.x1 + 40;
      if (A) {
        if (target > A.D0 - 10 && target < A.D1 + 40) target = (target - A.D0 < A.D1 - target) ? A.D0 - 30 : A.D1 + 100;
        if (target > A.R1 - 40 && target < A.L1 + 10) target = (target - A.R1 < A.L1 - target) ? A.R1 - 100 : A.L1 + 70;
      }
      if (CAVE) {
        const { pa, pb } = CAVE;
        if (target > pa - 75 && target < pa + 110) target = (target - (pa - 75) < pa + 110 - target) ? pa - 95 : pa + 130;
        if (target > pb - 55 && target < pb + 200) target = (target - (pb - 55) < pb + 200 - target) ? pb - 75 : pb + 220;
      }
      target = clamp(target, 120, WORLD_END);
    }

    // bugs patrol
    hazards.forEach((h) => {
      if (h.type !== "bug") return;
      if (h.dead) { h.dead += dt; if (h.dead > 1 && Math.abs(hero.x - h.home) > VW) { h.dead = 0; h.x = h.home; } return; }
      h.x += h.dir * 45 * dt;
      if (Math.abs(h.x - h.home) > h.range / 2) h.dir = Math.sign(h.home - h.x) || 1;
      if (Math.abs(h.x - hero.x) < 110 && Math.sign(hero.x - h.x) === h.dir && hero.onGround) h.dir *= -1;
    });

    if (hero.anim) runAnim(dt);
    else {
    if (hero.lock) {
      const L = hero.lock; L.t += dt;
      const k = Math.min(1, L.t / L.T);
      hero.x = lerp(L.x0, L.x1, k);
      hero.vx = (L.x1 - L.x0) / L.T;
    } else {
      const vmax = zone ? MAXW : climbZone(hero.x) ? 240 : MAXV;
      const desired = clamp((target - hero.x) * 5, -vmax, vmax);
      const dv = desired - hero.vx, a = ACC * dt;
      hero.vx += clamp(dv, -a, a);
      if (Math.abs(target - hero.x) < 2 && Math.abs(hero.vx) < 30) hero.vx = 0;
      hero.x += hero.vx * dt;
      if (Math.abs(hero.vx) > 25) hero.face = Math.sign(hero.vx);

      if (!zone && hero.onGround && Math.abs(hero.vx) > 5) {
        const d = Math.sign(hero.vx), fl = floorAt(hero.x);
        for (const h of hazards) {
          if ((h.type === "bug" && h.dead) || h.gy !== fl) continue;
          hazardEdges(h);
          const near = d > 0 ? h.x0 : h.x1, far = d > 0 ? h.x1 : h.x0;
          const dist = (near - hero.x) * d;
          const look = 34 + Math.abs(hero.vx) * 0.06;
          if (dist > -5 && dist < look) {
            if ((target - near) * d > 0) {
              if (h.type === "bug") startJump(980, h.x - d * 4, { stomp: h, d });
              else { const vy0 = Math.max(960, Math.sqrt(2 * G * (h.h + 110))); startJump(vy0, far + d * 45); }
              target = d > 0 ? Math.max(target, hero.lock.x1 + (h.type === "bug" ? 120 : 0)) : Math.min(target, hero.lock.x1 - (h.type === "bug" ? 120 : 0));
              target = clamp(target, 120, WORLD_END);
            } else { hero.x = near - d * 26; hero.vx = 0; }
            break;
          }
        }
        if (!hero.lock) for (const b of blocks) {
          if (b.hit || b.gy !== fl) continue;
          const run = clamp(Math.abs(hero.vx) * 0.8, 50, 170);
          const dist = (b.x - hero.x) * d;
          if (dist > -10 && dist < run * 0.22 + 6 && (target - b.x) * d > 0) { startJump(1060, hero.x + d * run, { block: b }); break; }
        }
      }
    }
    // once airborne over the water, finish the arc
    if (A && !hero.lock) {
      const d = Math.abs(hero.vx) > 20 ? Math.sign(hero.vx) : 0;
      if (hero.x > A.D0 && hero.x < A.D1 && d) target = d > 0 ? Math.max(target, A.D1 + 100) : Math.min(target, A.D0 - 30);
      if (hero.x > A.R1 && hero.x < A.L1 && d) target = d > 0 ? Math.max(target, A.L1 + 70) : Math.min(target, A.R1 - 100);
    }
    hero.x = clamp(hero.x, 60, WORLD_END + 200);
    if (CAVE && hero.onGround && !hero.lock) {
      const { pa, pb } = CAVE, fl = floorAt(hero.x);
      if (fl === GROUND && hero.x < pa && hero.x > pa - 80 && target > pa) pipeSeq("aIn");
      else if (fl === UG_FLOOR && hero.x < pa + 95 && target < pa + 40) pipeSeq("aOut");
      else if (fl === UG_FLOOR && hero.x > pb - 60 && target > pb) pipeSeq("bIn");
      else if (fl === GROUND && hero.x > pb + 90 && hero.x < pb + 205 && target < pb + 150) pipeSeq("bOut");
    }

    // vertical
    hero.splashT -= dt;
    if (inZone(hero.x)) {
      hero.lock = null; hero.onGround = false;
      const prev = hero.y, py = profile(hero.x);
      hero.vy = dt > 0 ? clamp((py - prev) / dt, -2000, 2000) : 0; hero.y = py;
      hero.mode = py < SURFACE - 2 ? (hero.x < (WATER.x0 + WATER.x1) / 2 ? "dive" : "leap") : "swim";
      if ((prev < SURFACE) !== (py < SURFACE) && hero.splashT <= 0) { splash(hero.x, Math.abs(hero.vy)); hero.splashT = 0.4; }
      hero.swim += dt * (1 + Math.abs(hero.vx) / 260);
      if (hero.mode === "swim" && hero.y > SURFACE + 60 && Math.random() < dt * 5) parts.push({ x: hero.x + hero.face * 34, y: hero.y - 110, vx: rand(-10, 10), vy: -70, life: 2.4, t: 0, r: rand(3, 7), bubble: true, g: -25 });
    } else if (climbZone(hero.x)) {
      hero.lock = null; hero.onGround = false;
      const prev = hero.y, vy = vineY(hero.x);
      hero.vy = dt > 0 ? clamp((vy - prev) / dt, -2000, 2000) : 0; hero.y = vy; hero.mode = "climb";
      hero.climb += Math.abs(vy - prev) + Math.abs(hero.vx) * dt * 0.3;
    } else {
      const fl = floorAt(hero.x);
      if (hero.mode !== "land") { hero.mode = "land"; hero.y = fl; hero.vy = 0; hero.onGround = true; hero.squash = 1; puff(hero.x, fl, 6, () => ({ vy: rand(-80, -20) })); }
      hero.vy += G * dt; hero.y += hero.vy * dt;
      if (hero.vy < 0) for (const b of blocks) {
        if (Math.abs(hero.x - b.x) < b.w / 2 + 16 && hero.y - HERO_H <= b.y + b.h && hero.y - HERO_H > b.y + b.h - 40) {
          hero.vy = 160; b.bump = 1; Snd.sfx("bump");
          if (!b.hit) { b.hit = true; coinCount++; popText(b.x, b.y - 10, "+1", "#ffd23f"); puff(b.x, b.y, 8, () => ({ color: "#ffd23f", r: rand(3, 6) })); }
        }
      }
      const L = hero.lock;
      if (L && L.stomp && hero.vy > 0 && hero.y > L.stomp.gy - L.stomp.h && !L.stomp.dead) {
        const sg = L.stomp.gy;
        L.stomp.dead = 0.001; Snd.sfx("stomp"); coinCount++; popText(L.stomp.x, sg - 80, "+1", "#ffd23f");
        puff(L.stomp.x, sg - 20, 10); hero.angryT = 0.7;
        hero.y = sg - L.stomp.h; startJump(720, L.stomp.x + L.d * 110);
      }
      if (hero.y >= fl) {
        if (!hero.onGround) { hero.squash = 1; puff(hero.x, fl, 6, () => ({ vy: rand(-80, -20), color: "rgba(255,255,255,.8)" })); }
        hero.y = fl; hero.vy = 0; hero.onGround = true; hero.lock = null;
      }
    }
    }
    hero.squash = Math.max(0, hero.squash - dt * 4);
    hero.angryT = Math.max(0, hero.angryT - dt);
    if (hero.cheerT >= 0) hero.cheerT += dt;
    hero.phase += dt * Math.abs(hero.vx) / 30;
    if (hero.mode === "land" && hero.onGround && Math.abs(hero.vx) > 400 && Math.random() < dt * 14) puff(hero.x - hero.face * 26, floorAt(hero.x) - 4, 1, { vx: -hero.face * 60, vy: -40, r: rand(3, 6), life: 0.4 });

    // body rotation
    let want;
    if (hero.mode === "climb" || hero.mode === "pipe") want = 0;
    else if (hero.mode === "land") want = hero.onGround ? clamp(Math.abs(hero.vx) / 600, 0, 1) * 0.08 : clamp(-hero.vy / 4000, -0.12, 0.12);
    else {
      const sp = Math.abs(hero.vx) + Math.abs(hero.vy);
      if (sp > 40) {
        const a = Math.atan2(hero.vy, Math.abs(hero.vx) + 1);
        want = hero.mode === "leap" ? clamp((Math.PI / 2 + a) * 0.3, -0.3, 0.6) : clamp(Math.PI / 2 + a, 0.3, 2.9);
      } else want = hero.mode === "swim" ? 0.3 : hero.rot;
    }
    hero.rot = lerp(hero.rot, want, Math.min(1, dt * 8));

    // coins
    for (const c of coins) {
      if (c.taken) continue;
      const hy = hero.y - HERO_H / 2;
      if (Math.abs(c.x - hero.x) < 42 && Math.abs(c.y - hy) < HERO_H / 2 + 20) {
        c.taken = true; coinCount++; Snd.sfx("coin"); puff(c.x, c.y, 5, () => ({ color: "#ffd23f", r: rand(2, 4), g: 0 }));
      }
    }
    blocks.forEach((b) => { b.bump = Math.max(0, b.bump - dt * 5); if (b.hit) b.card = Math.min(1, b.card + dt * 3); });

    // particles
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.t > p.life || (p.drop && p.vy > 0 && p.y > SURFACE + 4) || (p.bubble && p.y < SURFACE + 6)) parts.splice(i, 1);
    }

    // celebrate at flag
    if (!celebrated && hero.x > FLAG_X - 30) {
      celebrated = true; hero.cheerT = 0; Snd.sfx("flag");
      for (let k = 0; k < 6; k++) setTimeout(() => firework(FLAG_X + rand(-200, 500), rand(80, 260)), k * 280);
      setTimeout(() => $("contact").classList.remove("hidden"), 1300);
    }

    // camera
    if (started || hero.x !== 220) {
      const wantX = clamp(hero.x - VW * 0.35, -40, WORLD_END + 500 - VW);
      camX += (wantX - camX) * Math.min(1, dt * 6);
    }
    let camWant, camRate = 4;
    if (hero.mode === "pipe" || hero.mode === "climb") { camWant = clamp(hero.y, SKY_FLOOR, UG_FLOOR) - GROUND; camRate = 7; }
    else if (floorAt(hero.x) !== GROUND && hero.mode === "land") camWant = floorAt(hero.x) - GROUND;
    else {
      const deep = hero.mode !== "land" ? clamp((hero.y - GROUND) / (SWIM_Y - GROUND), 0, 1) : 0;
      camWant = deep * Math.max(0, SEABED + 70 - VH - camY0);
    }
    camDy += (camWant - camDy) * Math.min(1, dt * camRate);
    camY = camY0 + camDy;

    // HUD
    let li = 0; levels.forEach((L, i) => { if (hero.x >= L.start) li = i; });
    if (li !== curLevel) {
      curLevel = li; const L = levels[li];
      $("hudLevel").textContent = L.num ? `LEVEL ${L.num} · ${L.name.toUpperCase()}` : "START";
      $("menu").querySelectorAll("button").forEach((b, i) => b.classList.toggle("cur", i === li));
      if (L.num && started) { const b = $("banner"); b.classList.add("hidden"); void b.offsetWidth; $("bannerNum").textContent = "LEVEL " + L.num; $("bannerName").textContent = L.name; b.classList.remove("hidden"); }
    }
    Snd.mode = hero.mode === "swim" || floorAt(hero.x) === UG_FLOOR ? "water" : hero.x > levels[7].start - 200 ? "night" : "land";
    $("progressFill").style.width = clamp(hero.x / WORLD_END * 100, 0, 100) + "%";
    $("coinCount").textContent = coinCount;
    if (started && hero.x > 700) $("hint").classList.add("hidden");
  }
  function firework(x, y) {
    const col = ["#ffd23f", "#ff5e7e", "#5ce1e6", "#9bff6a", "#fff"][Math.floor(rand(0, 5))];
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, s = rand(140, 260); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.2, t: 0, r: 3, color: col, g: 120, glow: true }); }
    Snd.sfx("coin");
  }

  // ---------- sky ----------
  function skyAt(x) {
    const L = (i) => levels[i] ? levels[i].start : 0;
    const K = [
      [0, "#3f86f0", "#bfe0ff"], [L(4) - 400, "#3f86f0", "#bfe0ff"], [L(4) + 1600, "#5b86d6", "#ffd9a8"],
      [L(6) - 200, "#ff8a5c", "#ffd08a"], [L(6) + 900, "#d9607e", "#ffb36b"], [L(7) - 100, "#3b2a6b", "#c86b8a"],
      [L(7) + 700, "#0b1640", "#26326e"], [1e9, "#0b1640", "#26326e"]
    ];
    let top = K[0][1], bot = K[0][2];
    for (let i = 0; i < K.length - 1; i++) {
      const a = K[i], b = K[i + 1];
      if (x >= a[0] && x <= b[0]) { const t = (x - a[0]) / Math.max(1, b[0] - a[0]); top = mix(a[1], b[1], t); bot = mix(a[2], b[2], t); break; }
    }
    const night = clamp((x - (L(7) - 300)) / 1000, 0, 1);
    const dusk = clamp((x - (L(4) + 800)) / 1800, 0, 1) * (1 - night);
    return { top, bot, night, dusk };
  }

  // ---------- sprites: nature ----------
  function treeSprite(kind) {
    if (kind === "tree") return spr("tree", 240, 330, 120, 322, (c) => {
      const r = rng(11);
      c.fillStyle = lin(c, -16, 0, 16, 0, ["#4a2e1a", "#8a5a34", "#5a3a22"]);
      c.beginPath(); c.moveTo(-18, 0); c.quadraticCurveTo(-8, -70, -11, -160); c.lineTo(11, -160); c.quadraticCurveTo(8, -70, 18, 0); c.closePath(); c.fill();
      c.strokeStyle = "rgba(40,20,10,.4)"; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-8 + i * 4, -10); c.quadraticCurveTo(-6 + i * 3, -80, -6 + i * 3, -150); c.stroke(); }
      c.strokeStyle = "#6b4428"; c.lineWidth = 8; c.beginPath(); c.moveTo(-4, -115); c.lineTo(-44, -170); c.moveTo(4, -125); c.lineTo(46, -180); c.stroke();
      const blobs = [[-62, -180, 50], [62, -186, 48], [0, -222, 66], [-34, -258, 46], [36, -262, 44], [0, -168, 50], [-80, -220, 34], [82, -228, 32]];
      blobs.forEach(([x, y, q]) => { c.fillStyle = "#1d5424"; c.beginPath(); c.arc(x + 5, y + 7, q, 0, 7); c.fill(); });
      blobs.forEach(([x, y, q]) => { c.fillStyle = rad(c, x, y, q * 0.1, q, ["#9be063", "#4fae3d", "#2b7a2d"], -q * 0.35, -q * 0.4); c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); });
      for (let i = 0; i < 110; i++) { const b = blobs[i % blobs.length], a = r() * 6.28, d = r() * b[2] * 0.88; c.fillStyle = r() < 0.5 ? "rgba(190,245,130,.35)" : "rgba(15,60,25,.28)"; c.beginPath(); c.ellipse(b[0] + Math.cos(a) * d, b[1] + Math.sin(a) * d, 6, 3.5, a, 0, 7); c.fill(); }
    });
    if (kind === "palm") return spr("palm", 300, 330, 150, 322, (c) => {
      const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([Math.sin(t * 1.7) * 34 - t * 6, -t * 250]); }
      for (let i = 0; i < 14; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], w = 15 - i * 0.55;
        c.fillStyle = lin(c, ax - w, 0, ax + w, 0, ["#6e4a2a", i % 2 ? "#b07d48" : "#9c6c3c", "#5e3d22"]);
        c.beginPath(); c.moveTo(ax - w, ay + 1); c.lineTo(bx - w + 1, by); c.lineTo(bx + w - 1, by); c.lineTo(ax + w, ay + 1); c.closePath(); c.fill();
        c.strokeStyle = "rgba(50,28,12,.55)"; c.lineWidth = 2; c.beginPath(); c.moveTo(ax - w, ay); c.quadraticCurveTo(ax, ay - 4, ax + w, ay); c.stroke();
      }
      const [tx, ty] = pts[14];
      const fr = [-3.0, -2.55, -2.05, -1.55, -1.05, -0.55, -0.1, -1.3, -1.85];
      fr.forEach((a, fi) => {
        const L = fi > 6 ? 80 : 125, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.55 + (fi > 6 ? -10 : 55), cx = tx + Math.cos(a) * L * 0.55, cy = ty + Math.sin(a) * L * 0.6 - 30;
        for (let k = 0; k <= 22; k++) {
          const t = k / 22, px = (1 - t) * (1 - t) * tx + 2 * (1 - t) * t * cx + t * t * ex, py = (1 - t) * (1 - t) * ty + 2 * (1 - t) * t * cy + t * t * ey;
          const dx = 2 * (1 - t) * (cx - tx) + 2 * t * (ex - cx), dy = 2 * (1 - t) * (cy - ty) + 2 * t * (ey - cy), m = Math.hypot(dx, dy) || 1;
          const nx = -dy / m, ny = dx / m, len = (1 - Math.abs(t - 0.4) * 1.3) * 26 + 5;
          c.strokeStyle = k % 2 ? "#3c9e45" : "#2c8139"; c.lineWidth = 4;
          c.beginPath(); c.moveTo(px, py); c.lineTo(px + nx * len * 0.7, py + ny * len * 0.7 + len * 0.55); c.stroke();
          c.beginPath(); c.moveTo(px, py); c.lineTo(px - nx * len * 0.7, py - ny * len * 0.7 + len * 0.55); c.stroke();
        }
        c.strokeStyle = "#23662c"; c.lineWidth = 4; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(cx, cy, ex, ey); c.stroke();
      });
      [[-8, 6], [8, 8], [0, 14]].forEach(([dx, dy]) => { c.fillStyle = rad(c, tx + dx, ty + dy, 1, 9, ["#8a5a2b", "#4a2e14"], -3, -3); c.beginPath(); c.arc(tx + dx, ty + dy, 9, 0, 7); c.fill(); });
    });
    if (kind === "pine") return spr("pine", 170, 330, 85, 322, (c) => {
      c.fillStyle = lin(c, -10, 0, 10, 0, ["#4a2e1a", "#7a4e2c", "#4a2e1a"]); c.fillRect(-10, -60, 20, 60);
      for (let i = 0; i < 6; i++) {
        const y = -50 - i * 42, w = 78 - i * 11, h = 78;
        c.fillStyle = "#123d22"; c.beginPath(); c.moveTo(-w - 3, y + 5); c.lineTo(0, y - h); c.lineTo(w + 3, y + 5); c.closePath(); c.fill();
        c.fillStyle = lin(c, -w, 0, w, 0, ["#1f5e32", "#2f8a45", "#1a5530"]);
        c.beginPath(); c.moveTo(-w, y);
        for (let k = 0; k <= 6; k++) c.lineTo(-w + k * (w * 2 / 6), y + (k % 2 ? -8 : 0));
        c.lineTo(0, y - h); c.closePath(); c.fill();
        c.fillStyle = "rgba(170,230,150,.25)"; c.beginPath(); c.moveTo(0, y - h); c.lineTo(-w * 0.6, y - 10); c.lineTo(-w * 0.3, y - 10); c.closePath(); c.fill();
      }
    });
    if (kind === "cypress") return spr("cypress", 110, 340, 55, 332, (c) => {
      c.fillStyle = "#5a3a22"; c.fillRect(-6, -30, 12, 30);
      c.fillStyle = "#153f22"; c.beginPath(); c.ellipse(3, -170, 40, 150, 0, 0, 7); c.fill();
      c.fillStyle = lin(c, -38, 0, 38, 0, ["#2c7a3c", "#3f9a4c", "#1f5c2c"]); c.beginPath(); c.ellipse(0, -172, 38, 148, 0, 0, 7); c.fill();
      const r = rng(5); for (let i = 0; i < 60; i++) { c.fillStyle = r() < 0.5 ? "rgba(170,230,140,.3)" : "rgba(10,40,20,.3)"; const yy = -40 - r() * 270, ww = Math.sqrt(Math.max(0, 1 - Math.pow((yy + 172) / 148, 2))) * 34; c.beginPath(); c.ellipse((r() * 2 - 1) * ww, yy, 6, 3, r(), 0, 7); c.fill(); }
    });
    return spr("bush", 170, 90, 85, 84, (c) => {
      const blobs = [[-44, -26, 30], [44, -26, 30], [0, -40, 40], [-20, -20, 28], [22, -20, 28]];
      blobs.forEach(([x, y, q]) => { c.fillStyle = "#1d5424"; c.beginPath(); c.arc(x + 3, y + 4, q, 0, 7); c.fill(); });
      blobs.forEach(([x, y, q]) => { c.fillStyle = rad(c, x, y, 2, q, ["#9be063", "#46a33a", "#2a7a2c"], -q * 0.3, -q * 0.45); c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); });
      [[-40, -36, "#ff6b9d"], [12, -58, "#ffd23f"], [48, -30, "#fff"], [-8, -24, "#ff6b9d"]].forEach(([x, y, col]) => { for (let k = 0; k < 5; k++) { c.fillStyle = col; c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 4, y + Math.sin(k * 1.26) * 4, 3, 0, 7); c.fill(); } c.fillStyle = "#ffb703"; c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); });
    });
  }
  function cloudSprite(v) {
    return spr("cloud" + v, 300, 150, 150, 110, (c) => {
      const r = rng(v * 13 + 5), puffs = [];
      for (let i = 0; i < 7; i++) { const t = i / 6; puffs.push([-110 + i * 36 + r() * 10, -14 - Math.sin(t * Math.PI) * 34 - r() * 10, 26 + Math.sin(t * Math.PI) * 22 + r() * 8]); }
      c.fillStyle = "#c9d6ea"; c.beginPath(); c.ellipse(0, 4, 130, 18, 0, 0, 7); c.fill();
      puffs.forEach(([x, y, q]) => { c.fillStyle = "#cdd9ec"; c.beginPath(); c.arc(x, y + 6, q, 0, 7); c.fill(); });
      puffs.forEach(([x, y, q]) => { c.fillStyle = rad(c, x, y, q * 0.2, q, ["#ffffff", "#f6f9fd", "#dfe7f3"], -q * 0.3, -q * 0.5); c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); });
    });
  }

  // ---------- sprites: ground tiles ----------
  let soilPat = null, grassPat = null, stonePat = null;
  function makePatterns() {
    const mk = (w, h, fn) => { const cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2; const c = cv.getContext("2d"); c.scale(2, 2); fn(c); return cv; };
    const soil = mk(160, 160, (c) => {
      const r = rng(3);
      c.fillStyle = "#a8642f"; c.fillRect(0, 0, 160, 160);
      for (let i = 0; i < 40; i++) { c.fillStyle = r() < 0.5 ? "rgba(90,45,15,.22)" : "rgba(210,140,80,.18)"; c.beginPath(); c.ellipse(r() * 160, r() * 160, 6 + r() * 14, 3 + r() * 6, r() * 3, 0, 7); c.fill(); }
      for (let i = 0; i < 9; i++) {
        const x = 16 + r() * 128, y = 16 + r() * 128, w = 7 + r() * 9, h = 5 + r() * 6;
        c.fillStyle = "rgba(60,30,10,.35)"; c.beginPath(); c.ellipse(x + 1.5, y + 2, w, h, 0, 0, 7); c.fill();
        c.fillStyle = rad(c, x, y, 1, w, ["#d9c4a8", "#a38d74", "#7a6652"], -w * 0.3, -h * 0.4); c.beginPath(); c.ellipse(x, y, w, h, r() * 0.6, 0, 7); c.fill();
      }
      for (let i = 0; i < 70; i++) { c.fillStyle = "rgba(60,30,10,.35)"; c.fillRect(r() * 160, r() * 160, 2, 2); }
    });
    const grass = mk(64, 46, (c) => {
      const r = rng(9);
      c.fillStyle = "#a8642f"; c.fillRect(0, 22, 64, 24);
      c.fillStyle = lin(c, 0, 12, 0, 32, ["#86df5c", "#4fae3d", "#3a8f30"]); c.fillRect(0, 14, 64, 18);
      c.fillStyle = "#2f7d2a"; for (let x = -16; x <= 64; x += 16) { c.beginPath(); c.arc(x + 8, 30, 8, 0, Math.PI); c.fill(); }
      c.fillStyle = "#3a8f30"; for (let x = -16; x <= 64; x += 16) { c.beginPath(); c.arc(x + 8, 28, 7, 0, Math.PI); c.fill(); }
      for (let i = 0; i < 26; i++) { const x = 3 + r() * 58, h = 5 + r() * 10, w = 2 + r() * 2.5; c.fillStyle = ["#6cc94a", "#8fe36a", "#4aa83a", "#a5ec7c"][i % 4]; c.beginPath(); c.moveTo(x - w, 17); c.quadraticCurveTo(x + r() * 2, 17 - h * 0.6, x + (r() - 0.5) * 4, 17 - h); c.lineTo(x + w, 17); c.closePath(); c.fill(); }
      c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(0, 14, 64, 2);
    });
    const stone = mk(60, 40, (c) => {
      c.fillStyle = "#5f5a55"; c.fillRect(0, 0, 60, 40);
      [[0, 0, 34, 20], [34, 0, 26, 20], [0, 20, 18, 20], [18, 20, 42, 20]].forEach(([x, y, w, h]) => { c.fillStyle = lin(c, x, y, x + w, y + h, ["#a39d97", "#7d7771", "#625d58"]); c.fillRect(x + 1.5, y + 1.5, w - 3, h - 3); });
    });
    soilPat = ctx.createPattern(soil, "repeat"); grassPat = ctx.createPattern(grass, "repeat"); stonePat = ctx.createPattern(stone, "repeat");
    const M = (ty) => new DOMMatrix([0.5, 0, 0, 0.5, 0, ty]);
    soilPat.setTransform(M(GROUND)); grassPat.setTransform(M(GROUND - 22)); stonePat.setTransform(M(GROUND));
  }

  // ---------- sprites: objects ----------
  function crateSprite() {
    return spr("crate", 74, 68, 2, 2, (c) => {
      c.fillStyle = lin(c, 0, 0, 0, 64, ["#d9a066", "#b87a3e"]); c.fillRect(0, 0, 70, 64);
      c.strokeStyle = "rgba(90,50,20,.45)"; c.lineWidth = 1.5; for (let y = 16; y < 64; y += 16) { c.beginPath(); c.moveTo(6, y); c.lineTo(64, y); c.stroke(); }
      c.fillStyle = lin(c, 0, 0, 70, 0, ["#9a5f2a", "#b57638", "#8a5224"]); c.fillRect(0, 0, 70, 8); c.fillRect(0, 56, 70, 8); c.fillRect(0, 0, 8, 64); c.fillRect(62, 0, 8, 64);
      c.save(); c.beginPath(); c.rect(8, 8, 54, 48); c.clip(); c.strokeStyle = "#9a5f2a"; c.lineWidth = 9; c.beginPath(); c.moveTo(6, 58); c.lineTo(64, 6); c.stroke(); c.strokeStyle = "rgba(255,220,170,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(4, 55); c.lineTo(61, 3); c.stroke(); c.restore();
      c.fillStyle = "#4a4a55"; [[4, 4], [66, 4], [4, 60], [66, 60]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); });
      c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(0, 0, 70, 64);
    });
  }
  function blockSprite(hit) {
    return spr(hit ? "blkH" : "blk", 70, 70, 3, 3, (c) => {
      rrc(c, 0, 0, 64, 64, 9); c.fillStyle = hit ? lin(c, 0, 0, 0, 64, ["#b88452", "#7f522b"]) : lin(c, 0, 0, 64, 64, ["#ffe680", "#ffc21a", "#e89a00"]); c.fill();
      c.fillStyle = "rgba(255,255,255,.4)"; c.fillRect(6, 5, 52, 4); c.fillRect(5, 6, 4, 52);
      c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(6, 55, 52, 4); c.fillRect(55, 6, 4, 52);
      c.fillStyle = hit ? "#5f3d1f" : "#b87400"; [[12, 12], [52, 12], [12, 52], [52, 52]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); });
      rrc(c, 0, 0, 64, 64, 9); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
    });
  }
  function chestSprite() {
    return spr("chest", 110, 90, 55, 80, (c) => {
      c.fillStyle = lin(c, 0, -44, 0, 0, ["#9b6430", "#6b4120"]); rrc(c, -42, -44, 84, 44, 5); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      [-38, -14, 10, 34].forEach((x) => { c.strokeStyle = "rgba(40,20,5,.4)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 4, -42); c.lineTo(x + 4, -2); c.stroke(); });
      c.fillStyle = "#ffcf3f"; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(-26 + i * 9, -50 - (i % 2) * 4, 7, 4, 0, 0, 7); c.fill(); c.strokeStyle = "#a66f00"; c.lineWidth = 1.2; c.stroke(); }
      c.save(); c.translate(-42, -50); c.rotate(-0.42); c.fillStyle = lin(c, 0, -20, 0, 0, ["#b0773c", "#7d4f25"]); rrc(c, 0, -22, 86, 22, [10, 10, 2, 2]); c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.fillStyle = "#c9a227"; c.fillRect(8, -22, 7, 22); c.fillRect(70, -22, 7, 22); c.restore();
      c.fillStyle = "#c9a227"; c.fillRect(-38, -44, 7, 44); c.fillRect(31, -44, 7, 44); c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(-38, -44, 7, 44); c.strokeRect(31, -44, 7, 44);
      c.fillStyle = "#ffd84a"; rrc(c, -7, -34, 14, 16, 3); c.fill(); c.stroke(); c.fillStyle = INK; c.fillRect(-1.5, -29, 3, 6);
    });
  }
  function signSprite(s) {
    return spr("sign" + s.num, 220, 240, 110, 232, (c) => {
      c.fillStyle = lin(c, -7, 0, 7, 0, ["#5a3418", "#8b5a2b", "#5a3418"]); c.fillRect(-7, -150, 14, 150);
      c.fillStyle = "rgba(0,0,0,.25)"; rrc(c, -96, -222, 198, 96, 12); c.fill();
      rrc(c, -100, -228, 200, 96, 12); c.fillStyle = lin(c, 0, -228, 0, -132, ["#c4864a", "#9b6030"]); c.fill();
      c.strokeStyle = "rgba(70,35,10,.45)"; c.lineWidth = 2; [-196, -164].forEach((y) => { c.beginPath(); c.moveTo(-96, y); c.lineTo(96, y); c.stroke(); });
      c.fillStyle = "#3d2a1a"; [[-88, -218], [88, -218], [-88, -142], [88, -142]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); });
      rrc(c, -100, -228, 200, 96, 12); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
      c.textAlign = "center"; c.font = `700 16px ${HEAD}`; c.lineWidth = 4; c.strokeStyle = "rgba(40,20,5,.8)"; c.strokeText("LEVEL " + s.num, 0, -198); c.fillStyle = "#ffd23f"; c.fillText("LEVEL " + s.num, 0, -198);
      const fs = s.name.length > 13 ? 21 : 25; c.font = `700 ${fs}px ${HEAD}`; c.lineWidth = 5; c.strokeText(s.name, 0, -160); c.fillStyle = "#fff"; c.fillText(s.name, 0, -160);
    });
  }
  function frameSprite(f) {
    return spr("frame" + f.id, f.w + 40, f.h + 150, 20, 20, (c) => {
      const p = 14;
      c.fillStyle = lin(c, f.w / 2 - 40, f.h, f.w / 2 + 40, f.h, ["#5a3418", "#8b5a2b", "#5a3418"]);
      c.save(); c.translate(f.w / 2, f.h + p); [-0.16, 0.16].forEach((a) => { c.save(); c.rotate(a); c.fillRect(-6, 0, 12, 120); c.restore(); }); c.restore();
      c.fillStyle = "rgba(0,0,0,.28)"; rrc(c, -p + 6, -p + 8, f.w + p * 2, f.h + p * 2, 6); c.fill();
      c.fillStyle = lin(c, -p, -p, f.w + p, f.h + p, ["#f5d77a", "#b8860b", "#ffe9a6", "#a0740a"]); rrc(c, -p, -p, f.w + p * 2, f.h + p * 2, 6); c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
      c.strokeStyle = "#7a5500"; c.lineWidth = 2; c.strokeRect(-6, -6, f.w + 12, f.h + 12);
      c.fillStyle = "#fff"; c.fillRect(0, 0, f.w, f.h);
      const im = IMG[f.id]; if (im) { const s = Math.min(f.w / im.width, f.h / im.height), iw = im.width * s, ih = im.height * s; c.drawImage(im, (f.w - iw) / 2, (f.h - ih) / 2, iw, ih); }
      c.fillStyle = "rgba(255,255,255,.12)"; c.beginPath(); c.moveTo(0, 0); c.lineTo(f.w * 0.45, 0); c.lineTo(f.w * 0.2, f.h); c.lineTo(0, f.h); c.fill();
      c.font = `700 16px ${HEAD}`; const tw = Math.max(120, c.measureText(f.title).width + 28);
      c.fillStyle = lin(c, 0, f.h + 24, 0, f.h + 56, ["#3a3a4c", "#22222e"]); rrc(c, f.w / 2 - tw / 2, f.h + 24, tw, 32, 8); c.fill(); c.lineWidth = 2; c.strokeStyle = "#ffd76a"; c.stroke();
      c.fillStyle = "#ffd76a"; c.textAlign = "center"; c.fillText(f.title, f.w / 2, f.h + 46);
    });
  }
  function trophySprite(icon) {
    return spr("trophy" + icon, 130, 190, 65, 182, (c) => {
      c.fillStyle = lin(c, -40, 0, 40, 0, ["#9a9ab2", "#e6e6f0", "#b4b4c8", "#7c7c94"]); c.fillRect(-40, -62, 80, 62); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(-40, -62, 80, 62);
      c.fillStyle = lin(c, 0, -76, 0, -62, ["#f0f0f6", "#a4a4b8"]); c.fillRect(-48, -76, 96, 14); c.strokeRect(-48, -76, 96, 14);
      c.fillStyle = lin(c, -20, 0, 20, 0, ["#b8860b", "#ffe17a", "#b8860b"]); c.fillRect(-20, -44, 40, 16); c.lineWidth = 1.5; c.strokeRect(-20, -44, 40, 16);
      c.save(); c.translate(0, -76); trophyIcon(c, icon); c.restore();
    });
  }
  const goldG = (c, y0, y1) => lin(c, -34, y0, 34, y1, ["#fff4b8", "#ffcc33", "#d18f00", "#ffe066", "#b37400"]);
  function trophyIcon(c, icon) {
    c.lineWidth = 3; c.strokeStyle = INK;
    switch (icon) {
      case "medal":
        c.fillStyle = "#2e86de"; c.beginPath(); c.moveTo(-22, -100); c.lineTo(-8, -100); c.lineTo(6, -52); c.lineTo(-8, -52); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "#e4572e"; c.beginPath(); c.moveTo(22, -100); c.lineTo(8, -100); c.lineTo(-6, -52); c.lineTo(8, -52); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = goldG(c, -60, -14); c.beginPath(); c.arc(0, -36, 24, 0, 7); c.fill(); c.stroke();
        c.strokeStyle = "#a36b00"; c.lineWidth = 2; c.beginPath(); c.arc(0, -36, 17, 0, 7); c.stroke();
        star(c, 0, -36, 11, "#fff3b0", 1.5); break;
      case "star":
        starPath(c, 0, -46, 40, 0.48); c.fillStyle = goldG(c, -86, -6); c.fill(); c.lineWidth = 3; c.stroke();
        starPath(c, -2, -48, 22, 0.48); c.fillStyle = "rgba(255,255,255,.35)"; c.fill(); break;
      case "globe":
        c.fillStyle = "#8a8aa0"; c.fillRect(-4, -14, 8, 14); c.strokeRect(-4, -14, 8, 14);
        c.strokeStyle = "#b8860b"; c.lineWidth = 4; c.beginPath(); c.arc(0, -50, 38, 0.6, Math.PI - 0.6); c.stroke(); c.strokeStyle = INK; c.lineWidth = 3;
        c.fillStyle = rad(c, 0, -50, 4, 32, ["#7cc8ff", "#2e86de", "#174a8b"], -10, -12); c.beginPath(); c.arc(0, -50, 32, 0, 7); c.fill(); c.stroke();
        c.save(); c.beginPath(); c.arc(0, -50, 31, 0, 7); c.clip(); c.fillStyle = "#4cbb5a"; c.beginPath(); c.ellipse(-12, -60, 14, 10, 0.4, 0, 7); c.ellipse(14, -40, 10, 14, -0.3, 0, 7); c.ellipse(-4, -30, 6, 5, 0, 0, 7); c.fill(); c.restore();
        c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, -50, 13, 32, 0, 0, 7); c.moveTo(-32, -50); c.lineTo(32, -50); c.stroke(); break;
      case "shoe":
        c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-40, -6); c.lineTo(42, -6); c.quadraticCurveTo(46, -14, 38, -18); c.lineTo(-40, -16); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = lin(c, 0, -56, 0, -16, ["#ff6b5a", "#d62f22"]); c.beginPath(); c.moveTo(-38, -16); c.lineTo(-34, -50); c.quadraticCurveTo(-20, -58, -6, -50); c.lineTo(6, -34); c.quadraticCurveTo(30, -30, 40, -18); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, -24); c.quadraticCurveTo(0, -18, 24, -30); c.stroke();
        c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-10 + i * 6, -48 + i * 5); c.lineTo(-2 + i * 6, -44 + i * 5); c.stroke(); } break;
      case "sticks": {
        const cols = ["#e63946", "#ffb703", "#2a9d8f", "#3a86ff", "#fb8500", "#8338ec"];
        for (let i = 0; i < 6; i++) { c.save(); c.translate(-20 + (i % 3) * 20, -40); c.rotate(i < 3 ? 0.7 : -0.7); c.fillStyle = cols[i]; rrc(c, -4, -34, 8, 68, 4); c.fill(); c.lineWidth = 2; c.stroke(); c.restore(); }
        star(c, 30, -78, 9, "rgba(255,220,90,.95)", 1.5); break;
      }
      case "play":
        c.fillStyle = lin(c, 0, -66, 0, -10, ["#ff4d4d", "#c4100c"]); rrc(c, -40, -64, 80, 54, 16); c.fill(); c.stroke();
        c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-10, -50); c.lineTo(16, -37); c.lineTo(-10, -24); c.closePath(); c.fill(); break;
      default:
        c.beginPath(); c.arc(-30, -66, 11, Math.PI * 0.5, Math.PI * 1.5); c.moveTo(30, -77); c.arc(30, -66, 11, -Math.PI * 0.5, Math.PI * 0.5); c.lineWidth = 5; c.strokeStyle = "#b37400"; c.stroke(); c.lineWidth = 3; c.strokeStyle = INK;
        c.fillStyle = goldG(c, -92, -20);
        c.beginPath(); c.moveTo(-30, -90); c.lineTo(30, -90); c.quadraticCurveTo(28, -40, 0, -36); c.quadraticCurveTo(-28, -40, -30, -90); c.closePath(); c.fill(); c.stroke();
        c.fillRect(-5, -37, 10, 18); c.strokeRect(-5, -37, 10, 18); c.fillRect(-18, -20, 36, 12); c.strokeRect(-18, -20, 36, 12);
        c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.ellipse(-14, -72, 4, 12, 0.2, 0, 7); c.fill();
    }
  }

  // hobby props (start screen)
  function propSprite(type) {
    return spr("prop" + type, 130, 130, 65, 65, (c) => { c.lineWidth = 2.5; c.strokeStyle = INK; drawPropIcon(c, type); });
  }
  function drawPropIcon(c, type) {
    switch (type) {
      case "skateboard":
        c.save(); c.rotate(-0.25);
        c.fillStyle = lin(c, -52, 0, 52, 0, ["#ff3d6e", "#ff7a1a", "#ffd23f"]);
        c.beginPath(); c.moveTo(-40, -6); c.lineTo(40, -6); c.quadraticCurveTo(54, -6, 56, -16); c.quadraticCurveTo(54, 4, 40, 4); c.lineTo(-40, 4); c.quadraticCurveTo(-54, 4, -56, -16); c.quadraticCurveTo(-54, -6, -40, -6); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "#2b2b3a"; c.fillRect(-40, -6, 80, 3);
        [-28, 28].forEach((x) => { c.fillStyle = "#9aa3ad"; c.fillRect(x - 10, 4, 20, 5); c.strokeRect(x - 10, 4, 20, 5); [-8, 8].forEach((d) => { c.fillStyle = rad(c, x + d, 14, 1, 7, ["#fff8e6", "#e8d9b0"], -2, -2); c.beginPath(); c.arc(x + d, 14, 7, 0, 7); c.fill(); c.stroke(); }); });
        c.restore(); break;
      case "football": {
        c.fillStyle = rad(c, 0, 0, 3, 34, ["#ffffff", "#eef1f5", "#b9c2cc"], -10, -12); c.beginPath(); c.arc(0, 0, 34, 0, 7); c.fill();
        c.save(); c.beginPath(); c.arc(0, 0, 33, 0, 7); c.clip();
        const pent = (x, y, r, rot) => { c.beginPath(); for (let i = 0; i < 5; i++) { const a = rot + i * 1.2566; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fillStyle = "#1d1d2b"; c.fill(); };
        pent(0, 0, 12, -Math.PI / 2);
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566 + 0.63; pent(Math.cos(a) * 34, Math.sin(a) * 34, 12, a); }
        c.strokeStyle = "#555"; c.lineWidth = 1.2; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; c.beginPath(); c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); c.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); c.stroke(); }
        c.restore();
        c.beginPath(); c.arc(0, 0, 34, 0, 7); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
        c.fillStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.ellipse(-12, -16, 8, 5, -0.6, 0, 7); c.fill(); break;
      }
      case "strawhat":
        c.fillStyle = lin(c, 0, -2, 0, 22, ["#f7e08a", "#d9b24a"]); c.beginPath(); c.ellipse(0, 12, 52, 15, 0, 0, 7); c.fill(); c.stroke();
        c.strokeStyle = "rgba(150,110,30,.5)"; c.lineWidth = 1; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * 30, 12 + Math.sin(a) * 8); c.lineTo(Math.cos(a) * 50, 12 + Math.sin(a) * 14); c.stroke(); }
        c.strokeStyle = INK; c.lineWidth = 2.5;
        c.fillStyle = lin(c, -28, 0, 28, 0, ["#e3bf5c", "#f7e08a", "#d4a73e"]); c.beginPath(); c.moveTo(-28, 10); c.bezierCurveTo(-30, -26, 30, -26, 28, 10); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = lin(c, 0, -2, 0, 10, ["#ff3b30", "#b8160e"]); c.beginPath(); c.moveTo(-28, 1); c.quadraticCurveTo(0, 6, 28, 1); c.lineTo(28, 10); c.quadraticCurveTo(0, 15, -28, 10); c.closePath(); c.fill(); c.stroke(); break;
      case "starballs":
        [[-24, 14, 1], [24, 14, 2], [0, -20, 4]].forEach(([x, y, n]) => {
          c.fillStyle = rad(c, x, y, 2, 21, ["#ffe2a0", "#ffa62b", "#d9620a"], -7, -8); c.beginPath(); c.arc(x, y, 21, 0, 7); c.fill(); c.lineWidth = 2.5; c.stroke();
          const pos = n === 1 ? [[0, 0]] : n === 2 ? [[-6, 0], [6, 0]] : [[-6, -6], [6, -6], [-6, 6], [6, 6]];
          pos.forEach(([dx, dy]) => star(c, x + dx, y + dy, n === 1 ? 8 : 5.5, "#e01e1e", 0));
          c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.ellipse(x - 8, y - 9, 6, 3.5, -0.6, 0, 7); c.fill();
        }); break;
      case "dumbbells":
        c.save(); c.rotate(-0.15);
        c.fillStyle = lin(c, 0, -5, 0, 5, ["#f0f2f5", "#9aa3ad", "#d5dae0"]); c.fillRect(-40, -5, 80, 10); c.strokeRect(-40, -5, 80, 10);
        [-1, 1].forEach((s) => { [0, 13].forEach((o) => { const px = s * (40 - o); c.fillStyle = lin(c, px - 6, -24, px + 6, 24, ["#5a5a6a", "#2a2a36", "#16161e"]); rrc(c, px - 6, -24 + o * 0.5, 12, 48 - o, 4); c.fill(); c.stroke(); }); });
        c.restore(); break;
      case "joystick":
        c.fillStyle = lin(c, 0, 10, 0, 38, ["#454556", "#1f1f2a"]); rrc(c, -40, 12, 80, 28, 8); c.fill(); c.stroke();
        c.fillStyle = "rgba(255,255,255,.15)"; c.fillRect(-36, 15, 72, 3);
        c.fillStyle = lin(c, -4, 0, 4, 0, ["#777", "#ddd", "#777"]); c.fillRect(-4, -22, 8, 36); c.strokeRect(-4, -22, 8, 36);
        c.fillStyle = rad(c, 0, -28, 2, 15, ["#ff8a8a", "#e63946", "#9b1020"], -5, -5); c.beginPath(); c.arc(0, -28, 15, 0, 7); c.fill(); c.stroke();
        [[22, 24, "#ffd23f"], [32, 18, "#3a86ff"]].forEach(([x, y, col]) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.lineWidth = 1.5; c.stroke(); }); break;
      case "music":
        c.lineWidth = 9; c.strokeStyle = "#2b2b3a"; c.beginPath(); c.arc(0, 6, 32, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
        c.lineWidth = 4; c.strokeStyle = "#5a5a6e"; c.beginPath(); c.arc(0, 6, 32, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
        c.lineWidth = 2.5; c.strokeStyle = INK;
        [-34, 34].forEach((x) => { c.fillStyle = lin(c, x - 10, 0, x + 10, 0, ["#ff6b5a", "#e4572e", "#a8321c"]); rrc(c, x - 10, -2, 20, 34, 9); c.fill(); c.stroke(); c.fillStyle = "#2b2b3a"; rrc(c, x + (x < 0 ? 6 : -12), 2, 6, 26, 3); c.fill(); });
        c.fillStyle = "#ffd23f"; c.save(); c.translate(-2, -14);
        c.beginPath(); c.ellipse(-6, 10, 6, 4.5, -0.4, 0, 7); c.ellipse(12, 6, 6, 4.5, -0.4, 0, 7); c.fill(); c.stroke();
        c.fillRect(-1.5, -14, 3, 24); c.fillRect(16.5, -18, 3, 24); c.beginPath(); c.moveTo(-1.5, -14); c.lineTo(19.5, -18); c.lineTo(19.5, -12); c.lineTo(-1.5, -8); c.closePath(); c.fill(); c.stroke(); c.restore(); break;
      case "painting":
        c.save(); c.rotate(-0.2);
        c.fillStyle = lin(c, -44, -30, 44, 30, ["#e8c08a", "#c99256", "#a8743c"]);
        c.beginPath(); c.ellipse(0, 4, 46, 32, 0, 0, 7); c.moveTo(-14, 18); c.ellipse(-22, 18, 8, 6, 0, 0, 7, true); c.fill("evenodd"); c.stroke();
        [[-24, -10, "#e63946"], [-4, -18, "#ffd23f"], [18, -14, "#3a86ff"], [30, 4, "#2a9d8f"], [12, 16, "#8338ec"]].forEach(([x, y, col]) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.lineWidth = 1.5; c.stroke(); c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.arc(x - 2, y - 2, 2, 0, 7); c.fill(); });
        c.restore();
        c.save(); c.translate(26, -20); c.rotate(0.75); c.lineWidth = 2;
        c.fillStyle = lin(c, -3, 0, 3, 0, ["#7a4a1f", "#b5773a"]); rrc(c, -3.5, -6, 7, 44, 3); c.fill(); c.stroke();
        c.fillStyle = "#c0c6cc"; c.fillRect(-4, -14, 8, 9); c.strokeRect(-4, -14, 8, 9);
        c.fillStyle = "#e63946"; c.beginPath(); c.moveTo(-4, -14); c.quadraticCurveTo(0, -30, 4, -14); c.fill(); c.stroke(); c.restore(); break;
      case "camera":
        c.fillStyle = lin(c, 0, -22, 0, 28, ["#4a4a5a", "#22222c"]); rrc(c, -42, -18, 84, 46, 9); c.fill(); c.stroke();
        c.fillStyle = "#33333f"; rrc(c, -14, -30, 30, 14, 4); c.fill(); c.stroke();
        c.fillStyle = "#1a1a22"; rrc(c, -42, -10, 16, 38, 6); c.fill();
        c.fillStyle = "#e63946"; c.beginPath(); c.arc(-30, -22, 5, 0, 7); c.fill(); c.lineWidth = 1.5; c.stroke(); c.lineWidth = 2.5;
        c.fillStyle = lin(c, -20, -20, 20, 20, ["#5b5b6b", "#1b1b24"]); c.beginPath(); c.arc(6, 6, 22, 0, 7); c.fill(); c.stroke();
        c.fillStyle = rad(c, 6, 6, 1, 14, ["#9ad0ff", "#3a5bd9", "#1b1040"], -4, -5); c.beginPath(); c.arc(6, 6, 14, 0, 7); c.fill();
        c.fillStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.ellipse(1, 0, 4, 2.5, -0.6, 0, 7); c.fill();
        c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(32, -10, 3, 0, 7); c.fill(); break;
    }
  }

  // ---------- sprites: landmarks ----------
  function landmarkSprite(l) {
    if (l.type === "ugsign") return hintSign("ugsign", "Skills are underground", "Hop into the pipe ↓", "#b8652e");
    if (l.type === "vinesign") return hintSign("vinesign", "Achievements in the sky", "Climb the vine ↑", "#3f9a3a");
    if (l.type === "rockfort") return spr("rockfort", 420, 380, 90, 372, (c) => {
      c.fillStyle = lin(c, -40, -260, 260, 0, ["#b9b3aa", "#8f8981", "#6a655e"]);
      c.beginPath(); c.moveTo(-70, 0); c.quadraticCurveTo(-50, -170, 50, -228); c.quadraticCurveTo(150, -262, 220, -176); c.quadraticCurveTo(272, -86, 310, 0); c.closePath(); c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
      c.save(); c.clip();
      c.strokeStyle = "rgba(60,55,50,.45)"; c.lineWidth = 2.5; [[-30, -60, 60, -120, 140, -110], [10, -150, 90, -190, 170, -160], [120, -40, 180, -90, 260, -60], [-50, -20, 20, -30, 80, -10]].forEach(([a, b, d, e, f, g]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(d, e, f, g); c.stroke(); });
      c.fillStyle = "rgba(255,255,255,.12)"; c.beginPath(); c.ellipse(40, -190, 70, 26, -0.4, 0, 7); c.fill();
      c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.ellipse(230, -60, 90, 70, 0, 0, 7); c.fill();
      c.fillStyle = "#4f8a3c"; [[-40, -30], [250, -40], [180, -150], [10, -120]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 12, 0, 7); c.arc(x + 12, y + 2, 9, 0, 7); c.fill(); });
      c.restore();
      c.strokeStyle = "#e9e2d0"; c.lineWidth = 3; c.beginPath(); c.moveTo(-20, -10); c.lineTo(20, -60); c.lineTo(10, -90); c.lineTo(60, -150); c.lineTo(50, -180); c.lineTo(95, -232); c.stroke();
      const tx = 120, ty = -246;
      c.lineWidth = 2.5; c.strokeStyle = INK;
      c.fillStyle = "#f4efe2"; c.fillRect(tx - 44, ty - 30, 88, 32); c.strokeRect(tx - 44, ty - 30, 88, 32);
      c.fillStyle = "#c0392b"; for (let i = 0; i < 2; i++) c.fillRect(tx - 44, ty - 24 + i * 10, 88, 4);
      [[56, 14, "#f7d774"], [44, 14, "#f2c94c"], [32, 13, "#e8b93a"], [20, 12, "#d9a62a"]].forEach(([w, h, col], i) => { const y = ty - 30 - i * 13; c.fillStyle = col; c.beginPath(); c.moveTo(tx - w / 2, y); c.lineTo(tx - w / 2 + 3, y - h); c.lineTo(tx + w / 2 - 3, y - h); c.lineTo(tx + w / 2, y); c.closePath(); c.fill(); c.stroke(); });
      c.fillStyle = "#ffd23f"; c.beginPath(); c.ellipse(tx, ty - 90, 5, 9, 0, 0, 7); c.fill(); c.stroke();
      c.fillStyle = "#e67e22"; c.beginPath(); c.moveTo(tx + 30, ty - 30); c.lineTo(tx + 30, ty - 66); c.lineTo(tx + 52, ty - 58); c.lineTo(tx + 30, ty - 50); c.fill(); c.lineWidth = 2; c.stroke(); c.fillStyle = "#555"; c.fillRect(tx + 29, ty - 66, 2, 36);
      c.fillStyle = "rgba(29,29,43,.8)"; rrc(c, 50, -44, 150, 28, 8); c.fill();
      c.fillStyle = "#fff"; c.font = `700 15px ${HEAD}`; c.textAlign = "center"; c.fillText("Trichy Rock Fort", 125, -24);
    });
    if (l.type === "college") return spr("college", l.w + 100, 420, 50, 410, (c) => {
      const w = l.w, top = -340;
      c.lineWidth = 3.5; c.strokeStyle = INK;
      c.fillStyle = lin(c, 0, 0, 0, top + 60, ["#9e3b28", "#c0503a"]); c.fillRect(0, top + 60, w, 280);
      c.strokeStyle = "rgba(90,25,15,.35)"; c.lineWidth = 1; for (let y = top + 72, row = 0; y < 0; y += 12, row++) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = row % 2 ? 0 : 14; x < w; x += 28) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 12); c.stroke(); } }
      c.lineWidth = 3.5; c.strokeStyle = INK; c.strokeRect(0, top + 60, w, 280);
      c.fillStyle = lin(c, 0, top - 14, 0, top + 66, ["#fbf4e4", "#e5d8bd"]); c.beginPath(); c.moveTo(-24, top + 66); c.lineTo(w / 2, top - 14); c.lineTo(w + 24, top + 66); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = "#e5d8bd"; c.fillRect(-24, top + 60, w + 48, 12); c.strokeRect(-24, top + 60, w + 48, 12);
      const colW = (w - 80) / 5;
      for (let i = 0; i < 6; i++) {
        const x = 30 + i * colW;
        if (i < 5) { const wx = x + 34, ww = colW - 46; c.fillStyle = lin(c, 0, top + 170, 0, top + 250, ["#bfe3ff", "#6fa8dc"]); c.fillRect(wx, top + 170, ww, 74); c.strokeRect(wx, top + 170, ww, 74); c.lineWidth = 2; c.beginPath(); c.moveTo(wx + ww / 2, top + 170); c.lineTo(wx + ww / 2, top + 244); c.moveTo(wx, top + 207); c.lineTo(wx + ww, top + 207); c.stroke(); c.lineWidth = 3.5; }
        c.fillStyle = lin(c, x, 0, x + 22, 0, ["#d9ccb0", "#fffaf0", "#cbbd9f"]); c.fillRect(x, top + 140, 22, 200); c.strokeRect(x, top + 140, 22, 200); c.fillRect(x - 4, top + 134, 30, 8); c.strokeRect(x - 4, top + 134, 30, 8);
      }
      rrc(c, 30, top + 82, w - 60, 44, 8); c.fillStyle = lin(c, 0, top + 82, 0, top + 126, ["#284b7a", "#14305a"]); c.fill(); c.stroke();
      const name = R.education.school.toUpperCase(); let fs = 20; c.font = `700 ${fs}px ${HEAD}`; while (c.measureText(name).width > w - 90 && fs > 12) { fs--; c.font = `700 ${fs}px ${HEAD}`; }
      c.fillStyle = "#ffd76a"; c.textAlign = "center"; c.fillText(name, w / 2, top + 111);
      c.fillStyle = "#6b4226"; rrc(c, w / 2 - 34, -86, 68, 86, [30, 30, 0, 0]); c.fill(); c.stroke();
      c.fillStyle = "#b8b2a6"; c.fillRect(w / 2 - 90, -8, 180, 8); c.strokeRect(w / 2 - 90, -8, 180, 8);
      c.save(); c.translate(w / 2, top + 18); c.fillStyle = INK; c.beginPath(); c.moveTo(-40, 0); c.lineTo(0, -16); c.lineTo(40, 0); c.lineTo(0, 16); c.closePath(); c.fill(); c.fillRect(-14, 4, 28, 14); c.strokeStyle = "#ffcc00"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(30, 10); c.lineTo(30, 28); c.stroke(); c.restore();
    });
    if (l.type === "city") return spr("city", 1500, 470, 0, 462, (c) => {
      const r = rng(21);
      for (let i = 0; i < 12; i++) {
        const bw = 90 + r() * 70, bh = 180 + r() * 240, bx = i * 125 + r() * 20;
        c.fillStyle = lin(c, bx, 0, bx + bw, 0, ["#6c7ea6", "#8b9cc4", "#5a6b93"]); c.fillRect(bx, -bh, bw, bh);
        c.fillStyle = "rgba(40,50,80,.35)"; c.fillRect(bx + bw - 10, -bh, 10, bh);
        if (i % 3 === 0) { c.fillStyle = "#5a6b93"; c.fillRect(bx + bw / 2 - 2, -bh - 30, 4, 30); c.fillStyle = "#ff5e5e"; c.beginPath(); c.arc(bx + bw / 2, -bh - 30, 3, 0, 7); c.fill(); }
        for (let y = -bh + 14; y < -20; y += 30) for (let x = bx + 10; x < bx + bw - 22; x += 24) { c.fillStyle = r() < 0.35 ? "rgba(255,230,150,.85)" : "rgba(200,225,255,.55)"; c.fillRect(x, y, 13, 17); }
      }
    }, 1.5);
    if (l.type === "office") return spr("office", l.w + 340, 460, 10, 452, (c) => {
      const w = l.w;
      c.lineWidth = 3.5; c.strokeStyle = INK;
      const fx = w + 30;
      c.fillStyle = lin(c, 0, -170, 0, 0, ["#c9ced6", "#9aa2ad"]); c.fillRect(fx, -150, 260, 150); c.strokeRect(fx, -150, 260, 150);
      c.fillStyle = "#8a929e"; c.beginPath(); c.moveTo(fx, -150); for (let i = 0; i < 4; i++) { c.lineTo(fx + i * 65 + 40, -190); c.lineTo(fx + i * 65 + 65, -150); } c.closePath(); c.fill(); c.stroke();
      [[fx + 50, -330], [fx + 140, -290]].forEach(([x, y]) => { c.fillStyle = lin(c, x, 0, x + 30, 0, ["#8d6e63", "#b08070", "#7a5a50"]); c.fillRect(x, y, 30, -y - 150); c.strokeRect(x, y, 30, -y - 150); c.fillStyle = "#e4572e"; c.fillRect(x, y + 14, 30, 8); });
      c.fillStyle = "#4a5568"; for (let i = 0; i < 4; i++) c.fillRect(fx + 20 + i * 60, -100, 36, 50);
      c.fillStyle = lin(c, 0, 0, w, 0, ["#dfe6ee", "#f7fafc", "#c9d3de"]); c.fillRect(0, -400, w, 400); c.strokeRect(0, -400, w, 400);
      for (let r2 = 0; r2 < 5; r2++) for (let k = 0; k < 6; k++) { const x = 28 + k * 80, y = -230 + r2 * 44; c.fillStyle = lin(c, x, y, x + 56, y + 34, ["#a8d8f0", "#4f8fc0", "#9fd0ea"]); c.fillRect(x, y, 56, 32); c.lineWidth = 2; c.strokeRect(x, y, 56, 32); c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.moveTo(x + 6, y + 32); c.lineTo(x + 22, y); c.lineTo(x + 30, y); c.lineTo(x + 14, y + 32); c.fill(); }
      c.lineWidth = 3.5;
      rrc(c, w / 2 - 120, -382, 240, 128, 12); c.fillStyle = "#fff"; c.fill(); c.stroke();
      const lg = IMG[l.logo]; if (lg) { const s = Math.min(216 / lg.width, 110 / lg.height); c.drawImage(lg, w / 2 - lg.width * s / 2, -318 - lg.height * s / 2, lg.width * s, lg.height * s); }
      c.fillStyle = "#9aa2ad"; c.fillRect(w / 2 - 80, -72, 160, 8); c.strokeRect(w / 2 - 80, -72, 160, 8);
      c.fillStyle = lin(c, 0, -64, 0, 0, ["#5b7fa6", "#2c4a6b"]); c.fillRect(w / 2 - 50, -64, 100, 64); c.strokeRect(w / 2 - 50, -64, 100, 64); c.beginPath(); c.moveTo(w / 2, -64); c.lineTo(w / 2, 0); c.stroke();
    });
    if (l.type === "castle") return spr("castle", 460, 520, 20, 510, (c) => {
      c.lineWidth = 3.5; c.strokeStyle = INK;
      const stone = (x, y, w, h) => { c.fillStyle = lin(c, x, y, x + w, y + h, ["#d8b98f", "#b8946a"]); c.fillRect(x, y, w, h); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = "rgba(90,60,30,.35)"; c.lineWidth = 1.2; for (let yy = y, row = 0; yy < y + h; yy += 16, row++) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); for (let xx = x + (row % 2 ? 0 : 16); xx < x + w; xx += 32) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + 16); c.stroke(); } } c.restore(); c.lineWidth = 3.5; c.strokeStyle = INK; c.strokeRect(x, y, w, h); };
      stone(0, -260, 420, 260);
      for (let i = 0; i < 7; i++) stone(i * 64, -290, 36, 30);
      stone(140, -400, 140, 140);
      for (let i = 0; i < 3; i++) stone(140 + i * 52, -426, 36, 26);
      c.fillStyle = "#555"; c.fillRect(208, -486, 4, 60); c.fillStyle = "#e4572e"; c.beginPath(); c.moveTo(212, -486); c.lineTo(250, -474); c.lineTo(212, -462); c.fill(); c.lineWidth = 2; c.stroke(); c.lineWidth = 3.5;
      c.fillStyle = lin(c, 0, -130, 0, 0, ["#6b4226", "#4a2c18"]); c.beginPath(); c.arc(210, -80, 50, Math.PI, 0); c.lineTo(260, 0); c.lineTo(160, 0); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = "rgba(0,0,0,.4)"; c.lineWidth = 2; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(160 + i * 25, -120 + Math.abs(i - 2) * 6); c.lineTo(160 + i * 25, 0); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 3;
      [[190, -360], [50, -190], [330, -190]].forEach(([x, y]) => { c.fillStyle = "#ffe08a"; rrc(c, x, y, 40, 52, [20, 20, 0, 0]); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x + 20, y); c.lineTo(x + 20, y + 52); c.stroke(); });
    });
    if (l.type === "wflag") return spr("wflag" + l.n, 80, 140, 10, 132, (c) => {
      c.fillStyle = lin(c, 0, 0, 6, 0, ["#777", "#ccc", "#777"]); c.fillRect(0, -124, 6, 124); c.fillStyle = "#ffcc00"; c.beginPath(); c.arc(3, -126, 5, 0, 7); c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
      c.fillStyle = lin(c, 6, -120, 60, -90, ["#5ad15e", "#2e9a33"]); c.beginPath(); c.moveTo(6, -120); c.quadraticCurveTo(34, -112, 60, -104); c.lineTo(6, -86); c.closePath(); c.fill(); c.lineWidth = 2; c.stroke();
      c.fillStyle = "#fff"; c.font = `700 15px ${HEAD}`; c.textAlign = "center"; c.fillText(l.n, 24, -98);
    });
    if (l.type === "divesign") return spr("divesign", 200, 220, 100, 212, (c) => {
      c.fillStyle = lin(c, -6, 0, 6, 0, ["#5a3418", "#8b5a2b", "#5a3418"]); c.fillRect(-6, -120, 12, 120);
      rrc(c, -88, -196, 176, 80, 12); c.fillStyle = lin(c, 0, -196, 0, -116, ["#3fb6e8", "#1572b8"]); c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
      c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `700 26px ${HEAD}`; c.fillText("🌊 Dive in!", 0, -158);
      c.font = `700 14px ${HEAD}`; c.fillStyle = "#d6f3ff"; c.fillText("Projects are underwater", 0, -134);
    });
    return null;
  }

  // ---------- drawing ----------
  function draw() {
    const midX = camX + VW / 2;
    const sky = skyAt(midX);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky.top); gr.addColorStop(1, sky.bot);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);

    ctx.setTransform(DPR * scale, 0, 0, DPR * scale, 0, 0);
    drawSkyBodies(sky);
    for (let i = 0; i < 8; i++) {
      const span = VW + 500, cx = ((i * 430 - camX * 0.12 + time * 6) % span + span) % span - 250, cy = 70 + (i * 71) % 190 - camY * 0.35;
      ctx.globalAlpha = 0.95 - sky.night * 0.7; blit(cloudSprite(i % 3), cx, cy, 0.55 + (i % 3) * 0.2); ctx.globalAlpha = 1;
    }
    const n = sky.night, d = sky.dusk;
    ridge(0.08, 470, 210, mix(mix("#8fb0d6", "#b48aa0", d), "#1c2748", n * 0.9), mix(mix("#c7dcef", "#f0c0a0", d), "#2a3560", n * 0.9), 1.3, "mount");
    ridge(0.22, 520, 120, mix(mix("#6fbf5e", "#8f9a5a", d), "#163a3a", n * 0.9), mix(mix("#9ad88a", "#c0b080", d), "#1e4a48", n * 0.9), 2.1, "hill");
    ridge(0.42, 560, 80, mix(mix("#4ea547", "#6f8040", d), "#10302a", n * 0.9), mix(mix("#6fc060", "#9aa060", d), "#163a34", n * 0.9), 3.7, "hill");

    // world
    ctx.setTransform(DPR * scale, 0, 0, DPR * scale, -camX * DPR * scale, -camY * DPR * scale);
    const v0 = camX - 300, v1 = camX + VW + 300;
    landmarks.forEach((l) => { const s = landmarkSprite(l); if (s && l.x - s.ox + s.w > v0 && l.x - s.ox < v1) blit(s, l.x, GROUND + (l.type === "city" ? 0 : 2)); });
    decor.forEach((t) => { if (t.x > v0 - 200 && t.x < v1 + 200) blit(treeSprite(t.kind), t.x, GROUND + 4, t.s); });
    if (WATER && WATER.x1 > v0 && WATER.x0 < v1) drawWaterBack(v0, v1);
    drawSkyBack(v0, v1);
    drawGround(v0, v1);
    drawCave(v0, v1);
    drawCloudFloor(v0, v1);
    if (WATER && WATER.x1 + 200 > v0 && WATER.x0 - 300 < v1) drawPoolBits();
    signs.forEach((s) => { if (s.x > v0 && s.x < v1) blit(signSprite(s), s.x, GROUND + 2); });

    // time-of-day tint over the scenery
    if (n > 0 || d > 0) {
      ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (d > 0) { ctx.fillStyle = `rgba(255,120,60,${d * 0.12})`; ctx.fillRect(0, 0, W, H); }
      if (n > 0) { ctx.fillStyle = `rgba(8,14,50,${n * 0.42})`; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
    }
    if (n > 0.3) drawFireflies(n);

    drawStartTitle();
    drawStartProps();
    trophies.forEach((t) => { if (t.x > v0 && t.x < v1) { if (n > 0.2) glow(t.x, t.gy - 130, 90, `rgba(255,220,120,${0.25 * n})`); blit(trophySprite(t.icon), t.x, t.gy + 2); } });
    frames.forEach((f) => { if (f.x + f.w > v0 && f.x < v1) drawFrame(f); });
    panels.forEach((p) => { if (p.x + p.w > v0 && p.x < v1) drawPanel(p); });
    hazards.forEach((h) => { const hx = h.type === "bug" ? h.x : h.x0; if (hx > v0 - 100 && hx < v1) drawHazard(h); });
    blocks.forEach((b) => { if (b.x > v0 && b.x < v1) drawBlock(b); });
    coins.forEach((c) => { if (!c.taken && c.x > v0 && c.x < v1) drawCoin(c); });
    drawFlag();
    if (FLAG_X + 470 > v0 && FLAG_X < v1) { ctx.textAlign = "center"; ctx.font = `700 28px ${HEAD}`; ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.strokeText("THANK YOU FOR PLAYING!", FLAG_X + 470, GROUND - 470); ctx.fillStyle = "#ffd23f"; ctx.fillText("THANK YOU FOR PLAYING!", FLAG_X + 470, GROUND - 470); }
    drawVines(v0, v1);
    drawHero();
    drawPipes(v0, v1);
    parts.forEach(drawPart);
    if (WATER && WATER.x1 > v0 && WATER.x0 < v1) drawWaterFront(v0, v1);
  }

  function glow(x, y, r, col) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }

  function drawSkyBodies(sky) {
    const n = sky.night, d = sky.dusk;
    if (n < 1) {
      const sx = VW * 0.8, sy = lerp(120, 430, d) - camY * 0.15, col = mix("#fff3c4", "#ffb04a", d);
      ctx.globalAlpha = 1 - n;
      const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, 170); g.addColorStop(0, d > 0.3 ? "rgba(255,190,110,.55)" : "rgba(255,250,210,.6)"); g.addColorStop(1, "rgba(255,240,200,0)");
      ctx.fillStyle = g; ctx.fillRect(sx - 170, sy - 170, 340, 340);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx, sy, 44 + d * 10, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (n > 0) {
      ctx.globalAlpha = n;
      for (let i = 0; i < 110; i++) { const sx = ((i * 137.5 - camX * 0.03) % VW + VW) % VW, sy = (i * 53.3) % (VH * 0.62); const tw = 1 + Math.sin(time * 3 + i) * 0.6; ctx.fillStyle = i % 7 ? "#fff" : "#ffe9a8"; ctx.fillRect(sx, sy, tw + 0.6, tw + 0.6); }
      const mx = VW * 0.78, my = 110 - camY * 0.1;
      glow(mx, my, 120, "rgba(255,250,220,.35)");
      ctx.fillStyle = "#fff6d8"; ctx.beginPath(); ctx.arc(mx, my, 40, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(200,190,160,.5)"; [[-12, -8, 8], [10, 10, 6], [14, -14, 4], [-6, 16, 5]].forEach(([dx, dy, q]) => { ctx.beginPath(); ctx.arc(mx + dx, my + dy, q, 0, 7); ctx.fill(); });
      ctx.globalAlpha = 1;
    }
  }
  function ridge(par, base, amp, col, haze, seed, kind) {
    const off = camX * par, y0 = base - camY * (1 - par) * 0.3;
    const g = ctx.createLinearGradient(0, y0 - amp, 0, y0 + 60); g.addColorStop(0, col); g.addColorStop(1, haze);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, VH + 10);
    const tops = [];
    for (let sx = 0; sx <= VW + 16; sx += 12) {
      const wx = sx + off; let q;
      if (kind === "mount") q = Math.abs(Math.sin(wx * 0.0021 + seed)) * 0.6 + Math.abs(Math.sin(wx * 0.0057 + seed * 2)) * 0.3 + Math.sin(wx * 0.019 + seed) * 0.06;
      else q = 0.55 + Math.sin(wx * 0.0035 + seed) * 0.3 + Math.sin(wx * 0.0091 + seed * 1.7) * 0.15;
      const y = y0 - q * amp; ctx.lineTo(sx, y);
      if (kind === "hill" && Math.sin(Math.floor(wx / 46) * 2.3 + seed) > 0.2 && (Math.floor(wx) % 46) < 12) tops.push([sx, y, Math.floor(wx / 46)]);
    }
    ctx.lineTo(VW + 16, VH + 10); ctx.closePath(); ctx.fill();
    if (tops.length) { ctx.fillStyle = col; tops.forEach(([x, y, k]) => { const q = 9 + ((k * 7) % 6); ctx.beginPath(); ctx.arc(x, y - q * 0.6, q, 0, 7); ctx.arc(x + q * 0.8, y - q * 0.3, q * 0.8, 0, 7); ctx.fill(); }); }
  }
  function drawFireflies(n) {
    for (let i = 0; i < 26; i++) {
      const x = camX + (((i * 173 + Math.sin(time * 0.5 + i) * 60) % VW) + VW) % VW, y = (SKY && camX + VW / 2 > SKY.va1 && camX + VW / 2 < SKY.vb0 ? SKY_FLOOR : GROUND) - 30 - (i * 37) % 260 + Math.sin(time * 1.3 + i) * 14;
      const a = (0.5 + Math.sin(time * 3 + i * 1.7) * 0.5) * n;
      glow(x, y, 14, `rgba(255,240,120,${a * 0.6})`); ctx.fillStyle = `rgba(255,255,200,${a})`; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
    }
  }

  function drawStartTitle() {
    const x = WELCOME.x, y = WELCOME.y; if (!started || x < camX - 600 || x > camX + VW + 600) return;
    ctx.textAlign = "center"; ctx.lineJoin = "round";
    const name = R.name.toUpperCase(); let fs = 64; ctx.font = `700 ${fs}px ${HEAD}`; while (ctx.measureText(name).width > VW - 60 && fs > 30) { fs -= 2; ctx.font = `700 ${fs}px ${HEAD}`; }
    ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.strokeText(name, x, y);
    const g = ctx.createLinearGradient(0, y - fs, 0, y); g.addColorStop(0, "#fff"); g.addColorStop(1, "#ffe6a0"); ctx.fillStyle = g; ctx.fillText(name, x, y);
    ctx.font = `700 26px ${HEAD}`; ctx.lineWidth = 7; ctx.strokeText(R.title, x, y + 44); ctx.fillStyle = "#ffd23f"; ctx.fillText(R.title, x, y + 44);
    const hint = "Scroll ↓ to start the adventure →"; ctx.font = `700 20px ${HEAD}`; ctx.lineWidth = 6; ctx.globalAlpha = 0.7 + Math.sin(time * 3) * 0.3; ctx.strokeText(hint, x, y + 104); ctx.fillStyle = "#fff"; ctx.fillText(hint, x, y + 104); ctx.globalAlpha = 1;
  }
  function drawStartProps() {
    const fade = started ? clamp(1 - (camX - camStart) / 700, 0, 1) : 1;
    if (fade <= 0) return;
    startProps.forEach((p) => {
      const t = time + p.i * 0.9, bob = Math.sin(t * 1.4) * 10, rot = Math.sin(t * 0.9) * 0.14, sc = p.sc || 1;
      const x = p.x, y = p.y + bob;
      ctx.globalAlpha = fade;
      glow(x, y, 62 * sc, "rgba(255,255,255,.35)");
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); blit(propSprite(p.icon), 0, 0, 0.82); ctx.restore();
      ctx.font = `700 ${Math.round(13 * sc + 1)}px ${HEAD}`; const tw = ctx.measureText(p.label).width + 16;
      rr(x - tw / 2, y + 44 * sc, tw, 22 * sc + 2, 11); ctx.fillStyle = "rgba(29,29,43,.8)"; ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(p.label, x, y + 44 * sc + 16 * sc + 1);
      ctx.globalAlpha = 1;
    });
  }

  function drawGround(v0, v1) {
    const bottom = camY + VH + 20;
    const gaps = hazards.filter((h) => h.type === "pit" && h.gy === GROUND).map((p) => [p.x0, p.x1]);
    if (WATER) gaps.push([WATER.x0, WATER.x1]);
    let segs = [[v0, v1]];
    gaps.forEach(([g0, g1]) => { segs = segs.flatMap(([a, b]) => (g1 <= a || g0 >= b) ? [[a, b]] : [[a, g0], [g1, b]].filter(([s, e]) => e > s)); });
    hazards.forEach((p) => {
      if (p.type !== "pit" || p.gy !== GROUND || p.x1 < v0 || p.x0 > v1) return;
      const g = ctx.createLinearGradient(0, GROUND, 0, GROUND + 260); g.addColorStop(0, "#3a2414"); g.addColorStop(1, "#05030a");
      ctx.fillStyle = g; ctx.fillRect(p.x0, GROUND, p.x1 - p.x0, bottom - GROUND);
    });
    const dg = ctx.createLinearGradient(0, GROUND, 0, GROUND + 520); dg.addColorStop(0, "rgba(0,0,0,0)"); dg.addColorStop(1, "rgba(30,12,4,.55)");
    segs.forEach(([a, b]) => {
      ctx.fillStyle = soilPat; ctx.fillRect(a, GROUND, b - a, bottom - GROUND);
      ctx.fillStyle = dg; ctx.fillRect(a, GROUND, b - a, bottom - GROUND);
      ctx.fillStyle = grassPat; ctx.fillRect(a, GROUND - 22, b - a, 46);
    });
    gaps.forEach(([g0, g1]) => {
      if (g1 < v0 || g0 > v1) return;
      [[g0 - 10, 1], [g1, -1]].forEach(([x, s]) => { const g = ctx.createLinearGradient(x, 0, x + 10, 0); g.addColorStop(s > 0 ? 0 : 1, "rgba(0,0,0,0)"); g.addColorStop(s > 0 ? 1 : 0, "rgba(0,0,0,.35)"); ctx.fillStyle = g; ctx.fillRect(x, GROUND + 8, 10, bottom - GROUND); });
    });
  }

  // ---------- water ----------
  function drawWaterBack(v0, v1) {
    const { x0, x1 } = WATER, a = Math.max(x0, v0), b = Math.min(x1, v1), bottom = Math.max(camY + VH + 20, SEABED + 60);
    const g = ctx.createLinearGradient(0, SURFACE, 0, SEABED + 40);
    g.addColorStop(0, "#43c6f0"); g.addColorStop(0.22, "#1d9ad4"); g.addColorStop(0.65, "#0f62a6"); g.addColorStop(1, "#0a3f7a");
    ctx.fillStyle = g; ctx.fillRect(a, SURFACE - 4, b - a, bottom - SURFACE + 4);
    ctx.fillStyle = "rgba(8,50,105,.5)"; ctx.beginPath(); ctx.moveTo(a, SEABED);
    for (let x = a; x <= b + 20; x += 20) ctx.lineTo(Math.min(x, b), SEABED - 50 - (Math.sin(x * 0.006) * 0.5 + 0.5) * 110 - Math.sin(x * 0.021) * 14);
    ctx.lineTo(b, SEABED); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.rect(a, SURFACE, b - a, bottom - SURFACE); ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 14; i++) {
      const rx = x0 + ((i * 397) % (x1 - x0)) + Math.sin(time * 0.4 + i) * 30; if (rx < v0 - 300 || rx > v1 + 100) continue;
      const rg = ctx.createLinearGradient(0, SURFACE, 0, SEABED); rg.addColorStop(0, "rgba(255,255,255,.14)"); rg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(rx, SURFACE); ctx.lineTo(rx + 60 + (i % 3) * 20, SURFACE); ctx.lineTo(rx + 240, SEABED); ctx.lineTo(rx + 100, SEABED); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    WATER.jelly.forEach((j) => { const jx = j.x + Math.sin(time * 0.3 + j.off) * 40, jy = j.y + Math.sin(time * 0.8 + j.off) * 30; if (jx > v0 && jx < v1) drawJelly(jx, jy, j.s); });
    const span = x1 - x0;
    WATER.fish.forEach((f) => {
      const fx = x0 + (((f.off + time * f.sp * f.dir) % span) + span) % span, fy = f.y + Math.sin(time * 1.2 + f.off) * 12;
      if (fx < v0 || fx > v1) return;
      if (f.school) for (let k = 0; k < 6; k++) drawFish(fx + (k % 3) * 34 * -f.dir, fy + Math.floor(k / 3) * 26 + (k % 2) * 8, f.s * 0.55, f.dir, f.col);
      else drawFish(fx, fy, f.s, f.dir, f.col);
    });
    const sg = ctx.createLinearGradient(0, SEABED - 10, 0, SEABED + 120); sg.addColorStop(0, "#ecd69c"); sg.addColorStop(1, "#9c7d48");
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(a, bottom);
    for (let x = a; x <= b + 20; x += 20) ctx.lineTo(x, SEABED + Math.sin(x * 0.02) * 5);
    ctx.lineTo(b + 20, bottom); ctx.fill();
    ctx.strokeStyle = "rgba(150,115,60,.5)"; ctx.lineWidth = 2;
    for (let x = Math.ceil(a / 90) * 90; x < b; x += 90) { ctx.beginPath(); ctx.moveTo(x, SEABED + 26 + (x % 7)); ctx.quadraticCurveTo(x + 25, SEABED + 20, x + 50, SEABED + 26 + (x % 7)); ctx.stroke(); }
    WATER.decor.forEach((dd) => { if (dd.x > v0 - 80 && dd.x < v1 + 80) drawSeaDecor(dd); });
    WATER.chests.forEach((cx) => { if (cx > v0 - 100 && cx < v1 + 100) { glow(cx, SEABED - 40, 70, `rgba(255,220,100,${0.25 + Math.sin(time * 3 + cx) * 0.12})`); blit(chestSprite(), cx, SEABED + 8); } });
    ctx.restore();
    if (Math.random() < 0.25) { const lo = Math.max(a, camX + 40), hi = Math.min(b, camX + VW - 40); if (hi > lo) parts.push({ x: rand(lo, hi), y: SEABED - 5, vx: 0, vy: -40, life: 8, t: 0, r: rand(2, 5), bubble: true, g: -12 }); }
  }
  function drawFish(x, y, s, dir, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
    const wag = Math.sin(time * 9 + x * 0.05) * 0.3;
    ctx.fillStyle = col[1]; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-33, -12 + wag * 10); ctx.quadraticCurveTo(-27, 0, -33, 12 + wag * 10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, -9); ctx.quadraticCurveTo(2, -20, 10, -9); ctx.fill();
    const g = ctx.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, col[1]); g.addColorStop(0.45, col[0]); g.addColorStop(1, "#fff3dc");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 21, 11, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-4, -10); ctx.quadraticCurveTo(-7, 0, -4, 10); ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, 21, 11, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(11, -3, 3.6, 0, 7); ctx.fill(); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(12, -3, 2, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawJelly(x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const p = Math.sin(time * 2 + x) * 0.08;
    ctx.strokeStyle = "rgba(255,190,230,.55)"; ctx.lineWidth = 2.5;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-16 + i * 8, 0); for (let k = 1; k <= 6; k++) ctx.lineTo(-16 + i * 8 + Math.sin(time * 3 + k + i) * 5, k * 10); ctx.stroke(); }
    const g = ctx.createRadialGradient(-6, -14, 2, 0, -6, 26); g.addColorStop(0, "rgba(255,240,250,.9)"); g.addColorStop(1, "rgba(255,120,200,.45)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 24 * (1 + p), 22 * (1 - p), 0, Math.PI, 0); ctx.quadraticCurveTo(0, 8, -24 * (1 + p), 0); ctx.fill();
    ctx.restore();
  }
  function drawSeaDecor(dd) {
    const x = dd.x, y = SEABED + 4, s = dd.s;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (dd.type === "kelp") {
      for (let k = 0; k < 3; k++) {
        const ox = (k - 1) * 12, hgt = 7 + ((dd.seed + k) % 4);
        ctx.strokeStyle = k === 1 ? "#2e9a56" : "#237a44"; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(ox, 0);
        for (let i = 1; i <= hgt; i++) ctx.lineTo(ox + Math.sin(time * 1.6 + i * 0.7 + dd.seed + k) * (4 + i * 1.6), -i * 26);
        ctx.stroke();
        ctx.fillStyle = k === 1 ? "#3fb868" : "#2e9a56";
        for (let i = 2; i <= hgt; i += 2) { const lx = ox + Math.sin(time * 1.6 + i * 0.7 + dd.seed + k) * (4 + i * 1.6); ctx.beginPath(); ctx.ellipse(lx + 8, -i * 26, 10, 4, -0.5, 0, 7); ctx.fill(); }
      }
    } else if (dd.type === "coral") {
      const col = ["#ff6f61", "#ff9f43", "#f368e0"][dd.seed % 3];
      const br = (bx, by, a, len, depth) => { const ex = bx + Math.sin(a) * len, ey = by - Math.cos(a) * len; ctx.strokeStyle = col; ctx.lineWidth = 3 + depth * 3; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke(); if (depth > 0) { br(ex, ey, a - 0.5, len * 0.75, depth - 1); br(ex, ey, a + 0.45, len * 0.7, depth - 1); } else { ctx.fillStyle = shade(col, 0.4); ctx.beginPath(); ctx.arc(ex, ey, 4, 0, 7); ctx.fill(); } };
      br(0, 0, 0, 30, 3);
    } else if (dd.type === "brain") {
      const g = ctx.createRadialGradient(-10, -24, 3, 0, -12, 36); g.addColorStop(0, "#ffd29a"); g.addColorStop(1, "#d9883a");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 36, 30, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = "rgba(140,70,20,.6)"; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-24 + i * 3, -5 - i * 5); for (let k = 0; k < 6; k++) ctx.lineTo(-24 + i * 3 + k * 8, -6 - i * 5 + (k % 2 ? -3 : 3)); ctx.stroke(); }
    } else if (dd.type === "fan") {
      ctx.rotate(Math.sin(time + dd.seed) * 0.05);
      ctx.strokeStyle = "#9b5de5"; ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.sin(a) * 30, -40, Math.sin(a) * 52, -Math.cos(a) * 70); ctx.stroke(); }
      ctx.strokeStyle = "rgba(200,160,255,.7)"; ctx.lineWidth = 1.2; for (let r2 = 20; r2 < 70; r2 += 12) { ctx.beginPath(); ctx.arc(0, 0, r2, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.9); ctx.stroke(); }
    } else if (dd.type === "rock") {
      const g = ctx.createRadialGradient(-10, -20, 2, 0, -8, 40); g.addColorStop(0, "#8f9aa6"); g.addColorStop(1, "#3c4652");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 42, 26, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#2e9a56"; ctx.beginPath(); ctx.ellipse(-14, -22, 10, 4, 0.2, 0, 7); ctx.fill();
    } else {
      ctx.translate(0, -8); ctx.rotate(dd.seed); starPath(ctx, 0, 0, 14, 0.45); ctx.fillStyle = "#ff7b39"; ctx.fill(); ctx.strokeStyle = "#b8461a"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#ffd0a0"; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - Math.PI / 2; ctx.beginPath(); ctx.arc(Math.cos(a) * 7, Math.sin(a) * 7, 1.6, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  }
  function drawPoolBits() {
    const { x0, x1 } = WATER, bottom = Math.max(camY + VH + 20, SEABED + 60);
    ctx.fillStyle = stonePat; ctx.fillRect(x0 - 24, GROUND + 4, 24, bottom - GROUND); ctx.fillRect(x1, GROUND + 4, 24, bottom - GROUND);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x0, GROUND); ctx.lineTo(x0, bottom); ctx.moveTo(x1, GROUND); ctx.lineTo(x1, bottom); ctx.stroke();
    // diving board
    ctx.fillStyle = lin(ctx, 0, GROUND - 20, 0, GROUND, ["#c3c9d2", "#8a929e"]); ctx.fillRect(x0 - 150, GROUND - 16, 34, 16); ctx.lineWidth = 2; ctx.strokeRect(x0 - 150, GROUND - 16, 34, 16);
    const near = hero.mode === "land" && hero.x > x0 - 60 && hero.x < x0 + 12 ? 3 : 0;
    ctx.fillStyle = lin(ctx, 0, GROUND - 12, 0, GROUND, ["#ffffff", "#c9d6e2"]);
    ctx.beginPath(); ctx.moveTo(x0 - 160, GROUND - 12); ctx.lineTo(x0 + 50, GROUND - 12 + near); ctx.lineTo(x0 + 50, GROUND - 2 + near); ctx.lineTo(x0 - 160, GROUND - 2); ctx.closePath(); ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#3a86ff"; ctx.fillRect(x0 - 156, GROUND - 9, 200, 3);
    // ladder out
    ctx.strokeStyle = "#c0c6cc"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x1 - 40, SURFACE + 90); ctx.lineTo(x1 - 40, GROUND - 26); ctx.quadraticCurveTo(x1 - 40, GROUND - 46, x1 - 18, GROUND - 46); ctx.quadraticCurveTo(x1 + 4, GROUND - 46, x1 + 6, GROUND - 2);
    ctx.moveTo(x1 - 14, SURFACE + 90); ctx.lineTo(x1 - 14, GROUND - 14); ctx.quadraticCurveTo(x1 - 14, GROUND - 30, x1 + 2, GROUND - 30); ctx.quadraticCurveTo(x1 + 18, GROUND - 30, x1 + 20, GROUND - 2); ctx.stroke();
    ctx.lineWidth = 4; for (let y = SURFACE + 74; y > GROUND - 4; y -= 18) { ctx.beginPath(); ctx.moveTo(x1 - 40, y); ctx.lineTo(x1 - 14, y); ctx.stroke(); }
  }
  function drawWaterFront(v0, v1) {
    const { x0, x1 } = WATER, a = Math.max(x0, v0), b = Math.min(x1, v1); if (b <= a) return;
    const bottom = Math.max(camY + VH + 20, SEABED + 60);
    ctx.fillStyle = "rgba(20,110,190,.16)"; ctx.fillRect(a, SURFACE + 6, b - a, bottom - SURFACE);
    const wy = (x) => SURFACE + Math.sin(x / 38 + time * 2.6) * 4 + Math.sin(x / 17 - time * 1.7) * 2;
    ctx.beginPath(); ctx.moveTo(a, SURFACE + 16);
    for (let x = a; x <= b; x += 12) ctx.lineTo(x, wy(x));
    ctx.lineTo(b, wy(b)); ctx.lineTo(b, SURFACE + 16); ctx.closePath(); ctx.fillStyle = "rgba(190,240,255,.5)"; ctx.fill();
    ctx.beginPath(); for (let x = a; x <= b; x += 12) ctx.lineTo(x, wy(x));
    ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 2;
    for (let x = Math.ceil(a / 60) * 60; x < b - 40; x += 60) { ctx.beginPath(); ctx.moveTo(x + Math.sin(time + x) * 8, SURFACE + 24); ctx.quadraticCurveTo(x + 20, SURFACE + 34 + Math.sin(time * 2 + x) * 4, x + 40, SURFACE + 24); ctx.stroke(); }
  }

  // ---------- objects ----------
  function drawPanel(p) {
    const bob = p.kind === "float" ? Math.sin(time * 1.5 + p.x) * 6 : 0;
    const x = p.x, y = p.y + bob, w = p.w, h = p.h;
    if (p.kind === "board") {
      [x + 40, x + w - 54].forEach((px) => { ctx.fillStyle = lin(ctx, px, 0, px + 14, 0, ["#5a3418", "#8b5a2b", "#5a3418"]); ctx.fillRect(px, y + h - 6, 14, p.gy - y - h + 8); ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1.5; ctx.strokeRect(px, y + h - 6, 14, p.gy - y - h + 8); });
    }
    if (p.kind === "float") {
      const bx = x + w / 2, by = SURFACE + Math.sin(time * 2 + p.x) * 3;
      ctx.strokeStyle = "rgba(230,220,200,.85)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, y); ctx.stroke();
      ctx.fillStyle = "#ff4d3d"; ctx.beginPath(); ctx.ellipse(bx, by - 2, 16, 11, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(bx - 15, by - 4, 30, 4); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(bx, by - 2, 16, 11, 0, 0, 7); ctx.stroke();
    }
    if (p.kind === "star") {
      glow(x + w / 2, y + h / 2, Math.max(w, h) * 0.75, "rgba(255,220,140,.22)");
    }
    const s = spr("panel" + p.id, w + 12, h + 14, 0, 0, (c) => renderPanel(c, p));
    ctx.drawImage(s.cv, x, y, s.w, s.h);
  }
  function renderPanel(c, p) {
    const w = p.w, h = p.h;
    c.fillStyle = "rgba(0,0,0,.22)"; rrc(c, 6, 9, w, h, 16); c.fill();
    rrc(c, 0, 0, w, h, 16); c.fillStyle = lin(c, 0, 0, 0, h, ["#fffef9", "#f5eedf"]); c.fill();
    c.save(); rrc(c, 0, 0, w, h, 16); c.clip();
    c.fillStyle = lin(c, 0, 0, 0, p.titleH, [shade(p.color, 0.15), shade(p.color, -0.12)]); c.fillRect(0, 0, w, p.titleH);
    c.fillStyle = "rgba(255,255,255,.2)"; c.fillRect(0, 0, w, 4);
    c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(0, p.titleH - 3, w, 3);
    c.restore();
    rrc(c, 0, 0, w, h, 16); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
    c.textAlign = "left"; c.textBaseline = "alphabetic";
    c.font = p.tf;
    p.titleLines.forEach((l, i) => { const ty = 10 + p.tl * 0.8 + i * p.tl + 1; c.fillStyle = "rgba(0,0,0,.28)"; c.fillText(l, 21, ty + 2); c.fillStyle = "#fff"; c.fillText(l, 20, ty); });
    let y = p.titleH + 14;
    if (p.imgH && IMG[p.img]) { const im = IMG[p.img], iw = Math.min(w - 40, p.imgH * im.width / im.height), ix = (w - iw) / 2; c.drawImage(im, ix, y, iw, p.imgH); c.lineWidth = 2; c.strokeStyle = INK; c.strokeRect(ix, y, iw, p.imgH); y += p.imgH + 14; }
    c.font = p.bf;
    p.items.forEach((lines) => {
      c.save(); c.translate(29, y + p.bl * 0.46); c.rotate(Math.PI / 4); c.fillStyle = p.color; c.fillRect(-4, -4, 8, 8); c.lineWidth = 1.2; c.strokeStyle = INK; c.strokeRect(-4, -4, 8, 8); c.restore();
      c.fillStyle = "#2b2b3a"; lines.forEach((l, i) => c.fillText(l, 42, y + p.bl * 0.73 + i * p.bl));
      y += lines.length * p.bl + 6;
    });
  }
  function drawBlock(b) {
    const y = b.y - Math.sin(b.bump * Math.PI) * 14;
    if (b.hit && b.card > 0) {
      const cw = 200, ch = 76, cx = b.x - cw / 2, cy = b.y - 26 - ch - b.card * 12;
      ctx.globalAlpha = b.card;
      ctx.fillStyle = "rgba(0,0,0,.2)"; rr(cx + 4, cy + 6, cw, ch, 12); ctx.fill();
      rr(cx, cy, cw, ch, 12); ctx.fillStyle = lin(ctx, 0, cy, 0, cy + ch, ["#ffffff", "#f3eee0"]); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      ctx.textAlign = "center"; ctx.fillStyle = INK; ctx.font = `700 ${b.skill.name.length > 17 ? 15 : 18}px ${HEAD}`; ctx.fillText(b.skill.name, b.x, cy + 29);
      if (b.skill.level) { for (let i = 0; i < 5; i++) star(ctx, b.x - 48 + i * 24, cy + 53, 9, i < b.skill.level ? "#ffcc00" : "#d8d8e0"); }
      else { ctx.fillStyle = "#e4572e"; ctx.font = `700 14px ${HEAD}`; ctx.fillText("⚡ SUPERPOWER", b.x, cy + 57); }
      ctx.globalAlpha = 1;
    }
    blit(blockSprite(b.hit), b.x - 32, y);
    if (!b.hit) { const s = 1 + Math.sin(time * 5 + b.x) * 0.08; starPath(ctx, b.x, y + 33, 17 * s); ctx.fillStyle = lin(ctx, 0, y + 16, 0, y + 50, ["#ffffff", "#fff1b0"]); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#b87400"; ctx.stroke(); }
  }
  function drawCoin(c) {
    const k = Math.abs(Math.cos(time * 4 + c.x * 0.01)), w = 3 + k * 12;
    ctx.save(); ctx.translate(c.x, c.y);
    ctx.fillStyle = lin(ctx, -w, 0, w, 0, ["#b37400", "#ffe680", "#ffcc00", "#c98600"]); ctx.strokeStyle = "#7a4a00"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, w, 15, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (w > 7) { ctx.strokeStyle = "rgba(122,74,0,.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.62, 10, 0, 0, 7); ctx.stroke(); ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fillRect(-w * 0.2 - 1, -7, 2.5, 14); }
    ctx.restore();
  }
  function drawHazard(h) {
    if (h.type === "crate") {
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(h.x0 + 4, h.gy - 2, 66, 5);
      for (let s = 0; s < h.stack; s++) blit(crateSprite(), h.x0, h.gy - 64 * (s + 1));
      if (h.label) {
        const ty = h.gy - 64 * h.stack - 14; ctx.font = `700 16px ${HEAD}`; const tw = ctx.measureText(h.label).width + 22;
        rr(h.x0 + 35 - tw / 2, ty - 21, tw, 29, 9); ctx.fillStyle = lin(ctx, 0, ty - 21, 0, ty + 8, ["#22b89a", "#12806b"]); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(h.label, h.x0 + 35, ty);
      }
    } else if (h.type === "bug") drawBug(h);
  }
  function drawBug(h) {
    if (h.dead > 0.8) return;
    const x = h.x, flat = h.dead ? 0.35 : 1;
    ctx.save(); ctx.globalAlpha = h.dead ? 1 - h.dead / 0.8 : 1;
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(x - 2, h.gy + 1, 32, 5, 0, 0, 7); ctx.fill();
    ctx.translate(x, h.gy); ctx.scale(h.dir, flat);
    const st = time * 16 + x * 0.1;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let side = 0; side < 2; side++) {
      ctx.strokeStyle = side ? "#2a1838" : "#140a1e"; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { const ph = st + i * 2.1 + side * Math.PI, bx = -16 + i * 13, sw = Math.sin(ph) * 5, lift = Math.max(0, Math.cos(ph)) * 3; ctx.beginPath(); ctx.moveTo(bx, -16); ctx.lineTo(bx + 5 + sw * 0.5, -11 - lift); ctx.lineTo(bx + 3 + sw, -lift); ctx.stroke(); }
    }
    const g = ctx.createRadialGradient(-12, -34, 2, -4, -24, 30); g.addColorStop(0, "#e0b8ff"); g.addColorStop(0.35, "#8a3ffc"); g.addColorStop(1, "#2d0a5c");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-4, -24, 26, 18, 0, 0, 7); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = "rgba(20,0,40,.55)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, -42); ctx.quadraticCurveTo(-8, -24, -4, -7); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.18)"; [[-16, -28, 4], [6, -30, 3.5], [-12, -16, 3], [8, -18, 3]].forEach(([sx, sy, q]) => { ctx.beginPath(); ctx.arc(sx, sy, q, 0, 7); ctx.fill(); });
    ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.ellipse(-14, -34, 9, 4, -0.4, 0, 7); ctx.fill();
    const hg = ctx.createRadialGradient(18, -30, 1, 21, -24, 13); hg.addColorStop(0, "#5a2a8a"); hg.addColorStop(1, "#1e0638");
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(21, -24, 12, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = "#1e0638"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(24, -34); ctx.quadraticCurveTo(30, -52, 40, -50); ctx.moveTo(17, -35); ctx.quadraticCurveTo(16, -54, 25, -58); ctx.stroke();
    ctx.fillStyle = "#ff5e7e"; ctx.beginPath(); ctx.arc(40, -50, 3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(25, -58, 3, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(26, -27, 5, 6, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(28, -26, 2.6, 0, 7); ctx.fill();
    ctx.strokeStyle = "#000"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(21, -35); ctx.lineTo(31, -31); ctx.stroke();
    ctx.strokeStyle = "#e6d3a3"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(31, -17); ctx.lineTo(36, -14); ctx.moveTo(29, -14); ctx.lineTo(33, -10); ctx.stroke();
    ctx.restore();
    if (!h.dead) { ctx.font = `700 11px ${HEAD}`; rr(x - 22, h.gy - 76, 36, 17, 8); ctx.fillStyle = "#e4572e"; ctx.fill(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText("BUG", x - 4, h.gy - 63); }
  }
  function drawFlag() {
    const x = FLAG_X; if (x < camX - 200 || x > camX + VW + 200) return;
    ctx.fillStyle = lin(ctx, x - 5, 0, x + 5, 0, ["#9a9aa8", "#ffffff", "#9a9aa8"]); ctx.fillRect(x - 5, GROUND - 400, 10, 400); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x - 5, GROUND - 400, 10, 400);
    ctx.fillStyle = rad(ctx, x, GROUND - 408, 1, 13, ["#fff6b0", "#ffcc00", "#b37400"], -4, -4); ctx.beginPath(); ctx.arc(x, GROUND - 408, 13, 0, 7); ctx.fill(); ctx.stroke();
    const fy = celebrated ? GROUND - 392 : GROUND - 130, wv = Math.sin(time * 6) * 7;
    ctx.fillStyle = lin(ctx, x, fy, x + 95, fy + 50, ["#ff6b4a", "#d62f22"]); ctx.beginPath(); ctx.moveTo(x + 5, fy); ctx.quadraticCurveTo(x + 50, fy + 8 + wv, x + 96, fy + 26 + wv * 0.5); ctx.quadraticCurveTo(x + 50, fy + 40 - wv, x + 5, fy + 54); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = `700 18px ${HEAD}`; ctx.textAlign = "left"; ctx.fillText("R", x + 26, fy + 34);
    ctx.fillStyle = lin(ctx, 0, GROUND - 28, 0, GROUND, ["#b0b0c0", "#70708a"]); ctx.fillRect(x - 26, GROUND - 28, 52, 28); ctx.strokeRect(x - 26, GROUND - 28, 52, 28);
  }
  function drawFrame(f) {
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const g = ctx.createLinearGradient(0, 60, 0, f.y + f.h + 60); g.addColorStop(0, "rgba(255,240,180,0)"); g.addColorStop(1, "rgba(255,240,180,.09)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(f.x + f.w / 2 - 20, 60); ctx.lineTo(f.x - 40, f.y + f.h + 70); ctx.lineTo(f.x + f.w + 40, f.y + f.h + 70); ctx.lineTo(f.x + f.w / 2 + 20, 60); ctx.fill();
    ctx.restore();
    blit(frameSprite(f), f.x, f.y);
  }


  // ---------- cave ----------
  const caveCeil = (x) => CAVE_TOP + 26 + Math.sin(x * 0.013) * 12 + Math.sin(x * 0.037 + 1) * 7;
  function caveWall(y, side) { return (side < 0 ? CAVE.x0 + 26 : CAVE.x1 - 26) - side * (Math.sin(y * 0.045 + side) * 12 + Math.sin(y * 0.11) * 5); }
  function cavePath(v0, v1) {
    const C = CAVE, a = Math.max(C.x0 + 60, Math.floor((v0 - 60) / 24) * 24), b = Math.min(C.x1 - 60, v1 + 60);
    ctx.beginPath(); ctx.moveTo(caveWall(UG_FLOOR + 10, -1), UG_FLOOR + 10);
    for (let y = UG_FLOOR; y > CAVE_TOP + 60; y -= 30) ctx.lineTo(caveWall(y, -1), y);
    ctx.quadraticCurveTo(C.x0 + 34, caveCeil(C.x0 + 60), a, caveCeil(a));
    for (let x = a; x <= b; x += 24) ctx.lineTo(x, caveCeil(x));
    ctx.quadraticCurveTo(C.x1 - 34, caveCeil(C.x1 - 60), caveWall(CAVE_TOP + 60, 1), CAVE_TOP + 60);
    for (let y = CAVE_TOP + 60; y < UG_FLOOR; y += 30) ctx.lineTo(caveWall(y, 1), y);
    ctx.lineTo(caveWall(UG_FLOOR + 10, 1), UG_FLOOR + 10); ctx.closePath();
  }
  function drawCave(v0, v1) {
    const C = CAVE; if (!C || C.x1 < v0 || C.x0 > v1 || camY + VH < CAVE_TOP) return;
    const bottom = camY + VH + 20;
    ctx.save();
    cavePath(v0, v1);
    ctx.fillStyle = lin(ctx, 0, CAVE_TOP, 0, UG_FLOOR, ["#120d1c", "#221a30", "#2f2540"]); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = "#0a0710"; ctx.stroke();
    ctx.clip();
    // back-wall rocks
    for (let cell = Math.floor(Math.max(C.x0, v0) / 140); cell * 140 < Math.min(C.x1, v1); cell++) {
      const r = rng(cell + 500);
      for (let i = 0; i < 4; i++) {
        const x = cell * 140 + r() * 140, y = CAVE_TOP + 70 + r() * (UG_FLOOR - CAVE_TOP - 100), w = 30 + r() * 60, h = 18 + r() * 34;
        ctx.fillStyle = rad(ctx, x, y, 2, w, ["rgba(120,100,150,.22)", "rgba(60,48,80,.18)", "rgba(0,0,0,0)"], -w * 0.3, -h * 0.4);
        ctx.beginPath(); ctx.ellipse(x, y, w, h, r() * 0.8, 0, 7); ctx.fill();
      }
      ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 2; ctx.beginPath();
      const sx = cell * 140 + r() * 100, sy = CAVE_TOP + 120 + r() * 300; ctx.moveTo(sx, sy); ctx.lineTo(sx + 20 + r() * 20, sy + 30 + r() * 30); ctx.lineTo(sx + 10 + r() * 30, sy + 70 + r() * 40); ctx.stroke();
    }
    // mine supports + lanterns
    C.lamps.forEach((lx) => {
      if (lx < v0 - 200 || lx > v1 + 200) return;
      const top = caveCeil(lx) + 34;
      [lx - 120, lx + 106].forEach((px) => { ctx.fillStyle = lin(ctx, px, 0, px + 16, 0, ["#3c2412", "#7a4c26", "#3c2412"]); ctx.fillRect(px, top, 16, UG_FLOOR - top); ctx.strokeStyle = "#140a04"; ctx.lineWidth = 2; ctx.strokeRect(px, top, 16, UG_FLOOR - top); });
      ctx.fillStyle = lin(ctx, 0, top - 4, 0, top + 18, ["#8a5a2e", "#4a2c14"]); ctx.fillRect(lx - 136, top - 4, 272, 20); ctx.strokeRect(lx - 136, top - 4, 272, 20);
      const sw = Math.sin(time * 1.6 + lx) * 0.06, ly = top + 70;
      ctx.save(); ctx.translate(lx, top + 16); ctx.rotate(sw);
      ctx.strokeStyle = "#2a2a30"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 40); ctx.stroke();
      ctx.restore();
      const gx = lx + Math.sin(sw) * -54;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; glow(gx, ly, 190, `rgba(255,170,70,${0.2 + Math.sin(time * 9 + lx) * 0.02})`); ctx.restore();
      ctx.fillStyle = "#2a2a30"; rr(gx - 13, ly - 22, 26, 6, 3); ctx.fill(); rr(gx - 13, ly + 16, 26, 6, 3); ctx.fill();
      ctx.fillStyle = rad(ctx, gx, ly, 1, 16, ["#fffbe0", "#ffd166", "#f08a24"]); rr(gx - 10, ly - 17, 20, 34, 6); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#2a2a30"; ctx.stroke();
    });
    // crystals
    C.gems.forEach((g) => {
      if (g.x < v0 - 100 || g.x > v1 + 100) return;
      const r = rng(g.seed + 7), hue = g.seed % 3, cols = [["#b9fbff", "#38d6f0", "#0b7c99"], ["#f1c8ff", "#b45cf0", "#5a1d8f"], ["#ffd0e8", "#f05ca8", "#8f1d5a"]][hue];
      const y = g.wall ? caveCeil(g.x) + 6 : UG_FLOOR + 4, dir = g.wall ? 1 : -1;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; glow(g.x, y + dir * 30, 70 * g.s, ["rgba(80,220,255,.16)", "rgba(190,110,255,.16)", "rgba(255,110,180,.16)"][hue]); ctx.restore();
      for (let i = 0; i < 4; i++) {
        const h = (26 + r() * 44) * g.s, w = (8 + r() * 6) * g.s, a = (r() - 0.5) * 0.9, ox = (i - 1.5) * 11 * g.s;
        ctx.save(); ctx.translate(g.x + ox, y); ctx.rotate(a); ctx.scale(1, dir);
        ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w, -h * 0.7); ctx.lineTo(0, -h); ctx.lineTo(w, -h * 0.7); ctx.lineTo(w, 0); ctx.closePath();
        ctx.fillStyle = lin(ctx, -w, 0, w, 0, [cols[0], cols[1], cols[2]]); ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = "#0a0a18"; ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(-w * 0.55, -h * 0.65, w * 0.3, h * 0.5);
        ctx.restore();
      }
    });
    // stalactites
    for (let x = Math.floor(Math.max(C.x0, v0) / 70) * 70; x < Math.min(C.x1, v1); x += 70) {
      const r = rng(x + 3), len = 22 + r() * 60, w = 12 + r() * 14, sx = x + r() * 40, top = caveCeil(sx) - 4;
      ctx.fillStyle = lin(ctx, sx - w, 0, sx + w, 0, ["#3a3050", "#5c4f78", "#2a2238"]);
      ctx.beginPath(); ctx.moveTo(sx - w, top); ctx.quadraticCurveTo(sx - w * 0.3, top + len * 0.6, sx, top + len); ctx.quadraticCurveTo(sx + w * 0.3, top + len * 0.6, sx + w, top); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#0a0710"; ctx.stroke();
      if (r() < 0.25) { const dy = ((time * 160 + x * 3) % 420); ctx.fillStyle = `rgba(150,220,255,${0.7 * (1 - dy / 420)})`; ctx.beginPath(); ctx.ellipse(sx, top + len + 4 + dy, 2, 3.5, 0, 0, 7); ctx.fill(); }
    }
    ctx.restore();
    // floor
    const fa = Math.max(C.x0 + 10, v0), fb = Math.min(C.x1 - 10, v1);
    if (fb > fa) {
      ctx.fillStyle = stonePat; ctx.fillRect(fa, UG_FLOOR, fb - fa, bottom - UG_FLOOR);
      ctx.fillStyle = lin(ctx, 0, UG_FLOOR, 0, UG_FLOOR + 200, ["rgba(30,18,50,.35)", "rgba(10,6,20,.8)"]); ctx.fillRect(fa, UG_FLOOR, fb - fa, bottom - UG_FLOOR);
      ctx.fillStyle = lin(ctx, 0, UG_FLOOR - 6, 0, UG_FLOOR + 16, ["#8d7fa8", "#584a70", "#3a3050"]); ctx.fillRect(fa, UG_FLOOR - 6, fb - fa, 22);
      ctx.fillStyle = "#0a0710"; ctx.fillRect(fa, UG_FLOOR + 16, fb - fa, 3);
      ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(fa, UG_FLOOR - 6, fb - fa, 3);
    }
  }

  // ---------- copper pipes (original riveted look) ----------
  const COPPER = ["#4a200c", "#9a4f22", "#e89a5c", "#ffd0a0", "#d07a3a", "#7a3816", "#3e1a08"];
  const BRASS = ["#5e4208", "#c8962c", "#ffe9a0", "#d9a83a", "#6a4a08"];
  function bandV(x, y, w) {
    ctx.fillStyle = lin(ctx, x - w / 2, 0, x + w / 2, 0, BRASS); ctx.fillRect(x - w / 2, y, w, 16); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.strokeRect(x - w / 2, y, w, 16);
    ctx.fillStyle = "#3a2604"; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(x + i * w / 5.5, y + 8, 2.6, 0, 7); ctx.fill(); }
    ctx.fillStyle = "rgba(255,255,255,.7)"; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(x + i * w / 5.5 - 0.8, y + 7, 1, 0, 7); ctx.fill(); }
  }
  function pipeV(x, y0, y1, w = 96) {
    ctx.fillStyle = lin(ctx, x - w / 2, 0, x + w / 2, 0, COPPER); ctx.fillRect(x - w / 2, y0, w, y1 - y0);
    ctx.fillStyle = "rgba(0,0,0,.12)"; for (let y = Math.ceil(y0 / 46) * 46; y < y1; y += 46) ctx.fillRect(x - w / 2, y, w, 2);
    ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(x - w / 2, y0); ctx.lineTo(x - w / 2, y1); ctx.moveTo(x + w / 2, y0); ctx.lineTo(x + w / 2, y1); ctx.stroke();
    for (let y = Math.ceil((y0 + 60) / 150) * 150; y < y1 - 40; y += 150) bandV(x, y, w + 8);
  }
  function rimV(x, y, w = 124, h = 32, openTop = true) {
    ctx.fillStyle = lin(ctx, x - w / 2, 0, x + w / 2, 0, COPPER); rr(x - w / 2, y, w, h, 7); ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = lin(ctx, x - w / 2, 0, x + w / 2, 0, BRASS); ctx.fillRect(x - w / 2 + 3, y + h / 2 - 4, w - 6, 8);
    ctx.fillStyle = "#3a2604"; for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.arc(x + i * w / 10, y + h / 2, 2.2, 0, 7); ctx.fill(); }
    if (openTop) { ctx.fillStyle = "#120804"; ctx.beginPath(); ctx.ellipse(x, y + 4, w / 2 - 12, 6, 0, 0, 7); ctx.fill(); }
  }
  function gauge(x, y) {
    ctx.fillStyle = lin(ctx, x - 16, y - 16, x + 16, y + 16, BRASS); ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = "#fffbea"; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill();
    const a = -2.2 + Math.sin(time * 1.3) * 0.4 + 1.6; ctx.strokeStyle = "#d62f22"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); ctx.stroke();
  }
  function drawPipes(v0, v1) {
    const C = CAVE; if (!C) return;
    if (C.pa > v0 - 120 && C.pa < v1 + 120) {
      const x = C.pa, yb = CAVE_TOP + 100;
      pipeV(x, RIM + 26, yb - 30);
      rimV(x, RIM); rimV(x, yb - 32, 124, 32, false);
      ctx.fillStyle = "#120804"; ctx.beginPath(); ctx.ellipse(x, yb - 2, 50, 6, 0, 0, 7); ctx.fill();
      gauge(x + 26, GROUND - 46);
      if (!started || hero.x < x + 600) { const bob = Math.sin(time * 4) * 6; ctx.fillStyle = "#ffd23f"; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 14, RIM - 66 + bob); ctx.lineTo(x + 14, RIM - 66 + bob); ctx.lineTo(x + 14, RIM - 50 + bob); ctx.lineTo(x + 24, RIM - 50 + bob); ctx.lineTo(x, RIM - 26 + bob); ctx.lineTo(x - 24, RIM - 50 + bob); ctx.lineTo(x - 14, RIM - 50 + bob); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    const X = C.pb + 90;
    if (X > v0 - 200 && C.pb < v1 + 100) {
      const top = UG_FLOOR - 184;
      pipeV(X, RIM + 26, top + 20);
      rimV(X, RIM);
      // junction: horizontal barrel with a mouth facing left
      ctx.fillStyle = lin(ctx, 0, top, 0, UG_FLOOR, COPPER); rr(C.pb, top, X + 66 - C.pb, 182, 40); ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
      [X - 30, X + 24].forEach((bx) => { ctx.fillStyle = lin(ctx, 0, top, 0, UG_FLOOR, BRASS); ctx.fillRect(bx, top + 2, 14, 178); ctx.lineWidth = 2.5; ctx.strokeRect(bx, top + 2, 14, 178); ctx.fillStyle = "#3a2604"; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(bx + 7, top + 22 + i * 34, 2.4, 0, 7); ctx.fill(); } });
      ctx.fillStyle = lin(ctx, 0, top - 12, 0, UG_FLOOR + 6, COPPER); rr(C.pb - 18, top - 12, 34, 198, 10); ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = "#120804"; ctx.beginPath(); ctx.ellipse(C.pb - 4, UG_FLOOR - 92, 7, 80, 0, 0, 7); ctx.fill();
      const wx = X + 2, wy = top - 40; ctx.save(); ctx.translate(wx, wy); ctx.rotate(time * 0.4); ctx.strokeStyle = "#b8262a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(18, 0); ctx.stroke(); } ctx.restore();
      gauge(X - 26, GROUND - 46);
    }
  }

  // ---------- sky: cloud floor + climbing vines ----------
  function cloudFloorSegs() {
    const a0 = SKY.va1 - 60, b0 = SKY.vb0 + 60;
    let segs = [[a0, b0]];
    hazards.forEach((h) => { if (h.type === "pit" && h.gy === SKY_FLOOR) segs = segs.flatMap(([a, b]) => (h.x1 <= a || h.x0 >= b) ? [[a, b]] : [[a, h.x0 + 10], [h.x1 - 10, b]].filter(([s, e]) => e > s)); });
    return segs;
  }
  function drawSkyBack(v0, v1) {
    if (!SKY || SKY.vb1 < v0 || SKY.va0 > v1 || camY > SKY_FLOOR + 400) return;
    for (let x = Math.floor(Math.max(SKY.va1, v0 - 300) / 380) * 380; x < Math.min(SKY.vb0, v1 + 300); x += 380) {
      const r = rng(x), y = SKY_FLOOR + 180 + r() * 360;
      ctx.globalAlpha = 0.35 + r() * 0.2; blit(cloudSprite(Math.floor(r() * 3)), x + r() * 120, y, 1 + r() * 0.8); ctx.globalAlpha = 1;
    }
  }
  function drawCloudFloor(v0, v1) {
    if (!SKY || SKY.vb0 + 80 < v0 || SKY.va1 - 80 > v1 || camY > SKY_FLOOR + 200) return;
    cloudFloorSegs().forEach(([a, b]) => {
      const sa = Math.max(a, v0 - 60), sb = Math.min(b, v1 + 60); if (sb <= sa) return;
      const y = SKY_FLOOR;
      const puffs = (yy, rad0, off, cols) => {
        ctx.fillStyle = lin(ctx, 0, yy - rad0, 0, yy + rad0, cols);
        ctx.beginPath();
        const st = Math.max(a + 24, Math.ceil((sa - 60) / 44) * 44 + off), en = Math.min(b - 24, sb + 60);
        [a + 24, ...Array.from({ length: Math.max(0, Math.floor((en - st) / 44) + 1) }, (_, i) => st + i * 44), b - 24].forEach((cx) => { if (cx < sa - 60 || cx > sb + 60) return; const rr2 = rad0 + Math.sin(cx * 0.07) * 6; ctx.moveTo(cx + rr2, yy); ctx.arc(cx, yy, rr2, 0, 7); });
        ctx.fill();
      };
      ctx.fillStyle = "rgba(10,10,40,.25)"; rr(sa, y + 40, sb - sa, 40, 20); ctx.fill();
      puffs(y + 48, 26, 22, ["#c9c3f0", "#8d86c4"]);
      ctx.fillStyle = lin(ctx, 0, y - 6, 0, y + 56, ["#ffffff", "#e6e2ff", "#b5aee6"]); ctx.fillRect(Math.max(a + 10, sa), y - 4, Math.min(b - 10, sb) - Math.max(a + 10, sa), 52);
      puffs(y + 2, 20, 0, ["#ffffff", "#ece9ff"]);
      ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.fillRect(Math.max(a + 20, sa), y - 2, Math.min(b - 20, sb) - Math.max(a + 20, sa), 3);
    });
  }
  function drawVine(xa, xb, up) {
    const lo = up ? SKY.va0 : SKY.vb0, hi = up ? SKY.va1 : SKY.vb1;
    const pts = []; for (let x = xa; x <= xb + 0.1; x += 5) pts.push([x, vineY(clamp(x, lo, hi))]);
    const seg2 = (k, off) => { const p = pts[k], q = pts[Math.min(pts.length - 1, k + 1)], pp = pts[Math.max(0, k - 1)]; const dx = q[0] - pp[0], dy = q[1] - pp[1], l = Math.hypot(dx, dy) || 1; return [p[0] - dy / l * off, p[1] + dx / l * off]; };
    let s = 0; const S = [0]; for (let k = 1; k < pts.length; k++) { s += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); S.push(s); }
    for (let strand = 0; strand < 2; strand++) {
      const path = pts.map((_, k) => seg2(k, -6 + Math.sin(S[k] * 0.035 + strand * Math.PI) * 7));
      [[14, INK], [9, strand ? "#3f9a3a" : "#56b947"], [3, "rgba(200,255,170,.55)"]].forEach(([lw, col]) => { ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath(); path.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); });
    }
    for (let k = 4; k < pts.length - 2; k += 7) {
      const [x, y] = seg2(k, -6), side = (k / 7) % 2 < 1 ? 1 : -1, a = Math.atan2(pts[k + 1][1] - pts[k - 1][1], pts[k + 1][0] - pts[k - 1][0]) + side * 1.1 + Math.sin(time * 2 + k) * 0.08;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.fillStyle = lin(ctx, 0, -10, 30, 10, ["#8be06a", "#3f9a3a", "#2a7a2a"]);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(8, -16, 26, -14, 32, 0); ctx.bezierCurveTo(26, 14, 8, 16, 0, 0); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
      ctx.strokeStyle = "rgba(20,60,20,.6)"; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(26, 0); ctx.stroke();
      ctx.restore();
      if (k % 28 === 4) { const [fx, fy] = seg2(k, -6 - side * 18); ctx.save(); ctx.globalCompositeOperation = "lighter"; glow(fx, fy, 26, "rgba(255,250,200,.35)"); ctx.restore(); for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI * 2 + time * 0.3; ctx.fillStyle = "#fff7e6"; ctx.beginPath(); ctx.ellipse(fx + Math.cos(t) * 6, fy + Math.sin(t) * 6, 5, 3, t, 0, 7); ctx.fill(); } ctx.fillStyle = "#ffcc33"; ctx.beginPath(); ctx.arc(fx, fy, 3, 0, 7); ctx.fill(); }
    }
  }
  function drawVines(v0, v1) {
    if (!SKY) return;
    if (SKY.va1 > v0 - 100 && SKY.va0 < v1 + 100) drawVine(SKY.va0 - 10, SKY.va1 + 10, true);
    if (SKY.vb1 > v0 - 100 && SKY.vb0 < v1 + 100) drawVine(SKY.vb0 - 10, SKY.vb1 + 10, false);
  }
  function hintSign(key, l1, l2, col) {
    return spr(key, 240, 200, 120, 192, (c) => {
      c.fillStyle = lin(c, -6, 0, 6, 0, ["#5a3418", "#8b5a2b", "#5a3418"]); c.fillRect(-6, -110, 12, 110);
      rrc(c, -112, -176, 224, 74, 12); c.fillStyle = lin(c, 0, -176, 0, -102, [shade(col, 0.1), shade(col, -0.15)]); c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
      c.textAlign = "center"; c.fillStyle = "#fff"; c.font = `700 17px ${HEAD}`; c.fillText(l1, 0, -146); c.font = `700 15px ${HEAD}`; c.fillStyle = "#ffe9a0"; c.fillText(l2, 0, -120);
    });
  }

  // ---------- hero (rig built from your character sheet) ----------
  function heroPose() {
    const m = hero.mode, t = time;
    const air = (ex) => hero.vy < 0 ? { legs: [[0.95, -1.4], [-0.35, -0.5]], arms: [[2.5, 0.3], [-0.7, 0.8]], bob: 0, expr: ex || "laugh" } : { legs: [[0.4, -0.7], [-0.2, -0.35]], arms: [[1.9, 0.4], [1.5, 0.5]], bob: 0, expr: ex || (hero.vy > 350 ? "wow" : "smile") };
    if (m === "pipe") {
      const ty = hero.anim ? hero.anim.type : "";
      if (ty === "hop" || ty === "fall" || ty === "rise") return air(ty === "rise" ? "laugh" : "wow");
      if (ty === "walk") { const p = hero.phase; return { legs: [[Math.sin(p) * 0.7, -(0.2 + Math.max(0, Math.cos(p)) * 1.1)], [Math.sin(p + Math.PI) * 0.7, -(0.2 + Math.max(0, Math.cos(p + Math.PI)) * 1.1)]], arms: [[-Math.sin(p) * 0.7, 1.1], [Math.sin(p) * 0.7, 1.1]], bob: 0, expr: "wow" }; }
      return { legs: [[0.03, -0.02], [-0.03, -0.02]], arms: [[2.9, 0.1], [3.4, -0.1]], bob: 0, expr: ty === "pop" ? "laugh" : "wow" };
    }
    if (m === "climb") {
      const c = hero.climb * 0.03, s = Math.sin(c), up = hero.vy <= 0;
      return { legs: [[0.75 + s * 0.4, -1.3 - s * 0.35], [0.75 - s * 0.4, -1.3 + s * 0.35]], arms: [[2.55 + s * 0.35, 0.35], [2.55 - s * 0.35, 0.35]], bob: 0, expr: up ? "smile" : "laugh" };
    }
    if (m === "swim") {
      if (Math.abs(hero.vx) > 40) { const s = hero.swim * 5; return { legs: [[Math.sin(s * 1.6) * 0.35, -0.25], [-Math.sin(s * 1.6) * 0.35, -0.25]], arms: [[s % (Math.PI * 2), 0.15], [(s + Math.PI) % (Math.PI * 2), 0.15]], bob: 0, expr: "smile" }; }
      const s = t * 3; return { legs: [[Math.sin(s) * 0.3, -0.5], [-Math.sin(s) * 0.3, -0.5]], arms: [[1.3 + Math.sin(s) * 0.35, 0.7], [1.1 - Math.sin(s) * 0.35, 0.7]], bob: 0, expr: "smile" };
    }
    if (m === "dive") return { legs: [[0.06, -0.05], [-0.04, -0.12]], arms: [[Math.PI - 0.1, 0], [Math.PI + 0.06, 0]], bob: 0, expr: "wow" };
    if (m === "leap") return air("laugh");
    if (!hero.onGround) return air(hero.angryT > 0 ? "angry" : null);
    const sp = Math.abs(hero.vx);
    if (sp > 30) {
      const p = hero.phase, k = clamp(sp / 500, 0.45, 1);
      const leg = (q) => [Math.sin(q) * 0.8 * k, -(0.2 + Math.max(0, Math.cos(q)) * 1.25 * k)];
      return { legs: [leg(p), leg(p + Math.PI)], arms: [[-Math.sin(p) * 0.85 * k, 1.1], [Math.sin(p) * 0.85 * k, 1.1]], bob: -Math.abs(Math.cos(p)) * 4 * k, expr: hero.angryT > 0 ? "angry" : "smile" };
    }
    // finish line: jump for joy, then a thumbs up
    if (celebrated && hero.cheerT >= 0 && Math.abs(hero.x - FLAG_X) < 260) {
      if (hero.cheerT < 2.6) {
        const h = Math.abs(Math.sin(hero.cheerT * Math.PI * 1.6)), tuck = h > 0.15;
        return { legs: tuck ? [[0.7, -1.2], [-0.2, -0.9]] : [[0.1, -0.1], [-0.1, -0.1]], arms: [[2.85, 0.25], [3.45, -0.25]], bob: -h * 46, expr: "laugh" };
      }
      const b = Math.sin(t * 2.4);
      return { legs: [[0.08, -0.02], [-0.12, -0.02]], arms: [[0.75 + b * 0.05, 0], [-0.35, 1.7]], bob: b * 0.8, expr: Math.floor(t * 0.7) % 3 === 2 ? "wink" : "laugh", near: "thumb" };
    }
    // start screen + idle: wave hello with a peace sign
    const hello = !started || (idle > 6 && (idle % 9) < 2.4);
    if (hello) {
      const w = Math.sin(t * 7) * 0.18, b = Math.abs(Math.sin(t * 3.2));
      return { legs: [[0.08, -0.04 - b * 0.1], [-0.1, -0.04 - b * 0.1]], arms: [[2.55 + w, 0.35], [-0.12, 0.35]], bob: -b * 3, expr: "wink", near: "peace" };
    }
    const b = Math.sin(t * 2.4);
    return { legs: [[0.06, -0.02], [-0.06, -0.02]], arms: [[0.12 + b * 0.03, 0.3], [-0.1 - b * 0.03, 0.35]], bob: b * 0.8, expr: hero.angryT > 0 ? "angry" : "smile" };
  }
  function drawHero() {
    if (!rig) return;
    const P = heroPose();
    if (hero.mode === "land") { const fl = floorAt(hero.x), k = clamp(1 - (fl - hero.y) / 400, 0.3, 1); ctx.fillStyle = `rgba(0,0,0,${0.24 * k})`; ctx.beginPath(); ctx.ellipse(hero.x, fl + 2, 30 * k, 6 * k, 0, 0, 7); ctx.fill(); }
    const sq = hero.squash, sx = 1 + sq * 0.12, sy = 1 - sq * 0.14;
    ctx.save();
    ctx.translate(hero.x, hero.y - HERO_H / 2 + P.bob);
    ctx.scale(hero.face, 1); ctx.rotate(hero.rot); ctx.translate(0, HERO_H / 2); ctx.scale(sx * RIG_S, sy * RIG_S);
    rig.draw(ctx, P);
    ctx.restore();
  }

  function drawPart(p) {
    const a = 1 - p.t / p.life;
    if (p.text) { ctx.globalAlpha = a; ctx.font = `700 22px ${HEAD}`; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y); ctx.globalAlpha = 1; return; }
    if (p.bubble) { const bx = p.x + Math.sin(p.t * 6) * 4; ctx.globalAlpha = Math.min(1, a * 2) * 0.9; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(bx, p.y, p.r, 0, 7); ctx.stroke(); ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.beginPath(); ctx.arc(bx - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.3, 0, 7); ctx.fill(); ctx.globalAlpha = 1; return; }
    if (p.ring) { const k = p.t / p.life; ctx.globalAlpha = a; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r + k * 90, 6 + k * 10, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; return; }
    ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.glow || p.drop ? 1 : a + 0.3), 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }

  // ---------- loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    requestAnimationFrame(frame);
  }

  const fontLoads = document.fonts ? ["700 21px Fredoka", "600 20px Fredoka", "700 16px Nunito", "800 16px Nunito"].map((f) => document.fonts.load(f).catch(() => {})) : [];
  Promise.all([...loads, ...fontLoads]).then(() => {
    prepHead(); makePatterns();
    build(); buildMenu();
    requestAnimationFrame((t) => { last = t; frame(t); });
  });

  // test hook (used by automated layout checks)
  window.__game = { hero, levels, panels, get WATER() { return WATER; }, get CAVE() { return CAVE; }, get SKY() { return SKY; }, floorAt: (x) => floorAt(x), get celebrated() { return celebrated; }, get camY() { return camY; }, get camX() { return camX; }, warp: warpTo, place: placeHero, setTarget: (x) => { target = x; idle = 0; }, profile: (x) => profile(x) };
})();
