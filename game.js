/* Interactive game resume: scroll-driven side-scroller.
   Content comes from data.js (window.RESUME). */
(() => {
  "use strict";
  const R = window.RESUME;
  const $ = (id) => document.getElementById(id);
  const canvas = $("game");
  const ctx = canvas.getContext("2d");

  // ---------- constants ----------
  const BASE_H = 720, MIN_VW = 560, GROUND = 600;
  const G = 2600, MAXV = 950, ACC = 3200, KEY_SPEED = 820;
  const HERO_H = 130;
  const HEAD = "Fredoka, Nunito, sans-serif", BODY = "Nunito, system-ui, sans-serif";
  const C = { red: "#e4572e", ink: "#1d1d2b", gold: "#ffcc00", green: "#43b047", grass: "#5ac94a", grassDark: "#2f8f2a", dirt: "#c8743a", dirtDark: "#9b5226", sky: "#5c94fc", white: "#fff" };

  // ---------- view ----------
  let DPR = 1, W = 0, H = 0, scale = 1, VW = 0, VH = 0, camX = 0, camY = 0;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    scale = Math.min(H / BASE_H, W / MIN_VW);
    VW = W / scale; VH = H / scale;
    camY = -(VH - BASE_H) * 0.55;
  }
  addEventListener("resize", resize);
  resize();

  // ---------- assets ----------
  const IMG = {};
  function loadImg(key, src) {
    return new Promise((res) => { const i = new Image(); i.onload = () => { IMG[key] = i; res(); }; i.onerror = () => res(); i.src = src; });
  }
  const loads = [loadImg("hero", "assets/hero.png"), loadImg("logo0", R.work[0] && R.work[0].logo)];
  R.galleries.forEach((g) => g.images.forEach((im) => loads.push(loadImg(im.id, "assets/gallery/thumb/" + im.id + ".jpg"))));

  // ---------- helpers ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { const x = hexToRgb(a), y = hexToRgb(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join(",")})`; }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function wrap(text, font, maxW) {
    ctx.font = font; const out = [];
    String(text).split("\n").forEach((para) => {
      let line = "";
      para.split(" ").forEach((w) => {
        const t = line ? line + " " + w : w;
        if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
      });
      out.push(line);
    });
    return out;
  }

  // ---------- world ----------
  const levels = [], panels = [], hazards = [], blocks = [], coins = [], props = [], frames = [], trophies = [], landmarks = [], signs = [];
  let WORLD_END = 0, WATER = null, FLAG_X = 0;

  function coinRow(x, n, y = GROUND - 60, gap = 46) { for (let i = 0; i < n; i++) coins.push({ x: x + i * gap, y, taken: false }); }
  function coinArc(x0, x1, top = GROUND - 210) { const n = 4; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; coins.push({ x: lerp(x0, x1, t), y: GROUND - 70 - Math.sin(t * Math.PI) * (GROUND - 70 - top), taken: false }); } }
  function addHazard(h) { hazards.push(h); if (h.type !== "bug") coinArc(h.x0 - 30, h.x1 + 30); return h; }
  function pit(x, w = 130) { return addHazard({ type: "pit", x0: x, x1: x + w, h: 0 }); }
  function crate(x, label, stack = 1) { return addHazard({ type: "crate", x0: x, x1: x + 70, h: 64 * stack, label, stack }); }
  function bug(x, range = 160) { const b = { type: "bug", x: x, home: x, range, dir: -1, h: 46, dead: 0, x0: 0, x1: 0 }; hazards.push(b); return b; }
  function panel(x, y, w, title, body, o = {}) { const p = Object.assign({ x, y, w, title, body, color: C.red, kind: "board" }, o); panels.push(p); return p; }
  function startLevel(name, num, x) { const L = { name, num, start: x, end: 0 }; levels.push(L); signs.push({ x: x + 60, num, name }); return L; }

  function build() {
    let x = 0;
    // ----- start -----
    const L0 = startLevel("Start", "", x); signs.pop();
    landmarks.push({ type: "welcome", x: 560 });
    coinRow(700, 5);
    x = 1300; L0.end = x;

    // ----- 1. About me -----
    let L = startLevel("About Me", 1, x);
    x += 320;
    panel(x, 150, 520, "Hi, I'm " + R.name + "!", R.title + "  ·  " + R.tagline + "\n\n" + R.bio, { color: C.red });
    x += 640; coinRow(x - 60, 4);
    pit(x + 40); x += 260;
    landmarks.push({ type: "rockfort", x: x + 40 });
    panel(x + 330, 210, 330, "Hometown", "📍 " + R.location, { color: "#2e86de" });
    x += 760;
    bug(x);
    x += 240;
    panel(x, 230, 340, "Languages I speak", R.languages.join("  ·  "), { color: "#8e44ad" });
    x += 480;
    panel(x, 120, 380, "Things I love", "My hobbies and interests, scattered along the path ahead. Keep scrolling!", { color: "#16a085" });
    x += 120;
    R.hobbies.forEach((h, i) => { props.push({ type: h.icon, label: h.label, x: x + 200 + i * 150 }); if (i === 5) crate(x + 200 + i * 150 + 75 - 35, "", 1); });
    x += 200 + R.hobbies.length * 150 + 60;
    bug(x + 40, 120);
    x += 260; L.end = x;

    // ----- 2. Education -----
    L = startLevel("Education", 2, x);
    x += 300;
    landmarks.push({ type: "college", x: x, w: 620 });
    panel(x + 700, 140, 400, "🎓 " + R.education.degree, R.education.school + "\n" + R.education.years, { color: "#2e86de" });
    x += 1180;
    pit(x); x += 260;
    R.education.awards.forEach((a) => {
      trophies.push({ x: x + 110, icon: "cup" });
      panel(x, a.img ? 60 : 200, 340, "🏆 " + a.title, a.text, { color: "#e67e22", img: a.img, imgH: a.img ? 170 : 0 });
      x += 480;
      bug(x - 40, 100);
      x += 120;
    });
    x += 150; L.end = x;

    // ----- 3. Skills -----
    L = startLevel("Skills", 3, x);
    x += 300;
    R.skills.forEach((grp, gi) => {
      panel(x, 120, 300, "Power-up " + (gi + 1), grp.group, { color: ["#e4572e", "#2e86de", "#16a085"][gi], big: true });
      x += 360;
      grp.items.forEach((it) => { blocks.push({ x: x + 32, y: GROUND - 344, w: 64, h: 64, skill: it, group: grp.group, hit: false, bump: 0, card: 0 }); x += 230; });
      x += 60;
      if (gi < R.skills.length - 1) { crate(x, "", gi + 1); x += 220; }
    });
    x += 100; L.end = x;

    // ----- 4. Work -----
    R.work.forEach((job, ji) => {
      L = startLevel("Work Experience", 4, x);
      x += 300;
      landmarks.push({ type: "office", x, w: 520, logo: "logo" + ji, company: job.company });
      panel(x + 620, 130, 420, job.role, job.company + "\n" + job.dates + "  ·  " + job.location, { color: "#2c3e50" });
      x += 1160;
      job.points.forEach((p, i) => {
        landmarks.push({ type: "flag", x: x - 40, n: i + 1 });
        panel(x, 150, 400, p.title, p.text, { color: ["#e4572e", "#2e86de", "#8e44ad"][i % 3] });
        x += 520;
        if (i === 0) { bug(x, 120); x += 160; }
        if (i === 1) { pit(x); x += 260; }
      });
      panel(x, 250, 300, "Tech I use", "Jump over my tool crates!", { color: "#16a085" });
      x += 380;
      job.tech.forEach((t, i) => { crate(x, t, i % 3 === 2 ? 2 : 1); x += 260; });
      x += 100; L.end = x;
    });

    // ----- 5. Projects (underwater) -----
    L = startLevel("Projects", 5, x);
    x += 300;
    const wx0 = x;
    x += 200;
    R.projects.forEach((p, i) => {
      panel(x, 64 + (i % 2) * 26, 400, p.name, p.desc + "\n\n⚡ Impact: " + p.impact + "\n🧑‍💼 My role: " + p.role, { color: ["#0e7490", "#7c3aed", "#db2777"][i % 3], kind: "float" });
      landmarks.push({ type: "chest", x: x + 200 });
      x += 520;
      coinRow(x - 80, 2, GROUND - 160);
    });
    x += 150;
    WATER = { x0: wx0, x1: x };
    x += 260; L.end = x;

    // ----- 6. Design gallery -----
    L = startLevel("Design Gallery", 6, x);
    x += 300;
    R.galleries.forEach((g, gi) => {
      panel(x, 150, 320, g.title, g.desc + "\n\n👆 Click a frame to enlarge.", { color: ["#d35400", "#8e44ad", "#16a085"][gi % 3] });
      x += 400;
      g.images.forEach((im) => { frames.push({ x, y: 230, w: 300, h: 212, id: im.id, title: im.title }); x += 360; });
      x += 80;
      if (gi < R.galleries.length - 1) { bug(x + 60, 100); x += 260; }
    });
    x += 100; L.end = x;

    // ----- 7. Achievements (night) -----
    L = startLevel("Achievements", 7, x);
    x += 300;
    R.achievements.forEach((a, i) => {
      trophies.push({ x: x + 170, icon: a.icon });
      panel(x, 110 + (i % 2) * 50, 340, a.title, a.issuer + "  ·  " + a.year + "\n" + a.note, { color: ["#f39c12", "#e4572e", "#8e44ad", "#2e86de"][i % 4], kind: "star" });
      x += 460;
      if (i % 3 === 1) { pit(x - 40, 120); x += 200; }
      else if (i % 3 === 2) { bug(x, 90); x += 160; }
    });
    x += 100; L.end = x;

    // ----- 8. Contact -----
    L = startLevel("Contact", 8, x);
    x += 300;
    panel(x, 160, 380, "Let's connect!", "Reach the flag to send me a message.\nYouTube · LinkedIn · GitHub", { color: C.red });
    x += 560;
    coinRow(x - 100, 6);
    FLAG_X = x + 300;
    landmarks.push({ type: "castle", x: FLAG_X + 260 });
    x = FLAG_X + 900;
    L.end = x;
    WORLD_END = FLAG_X + 60;

    // pre-wrap panel text
    panels.forEach(layoutPanel);
  }

  function layoutPanel(p) {
    const pad = 18, inner = p.w - pad * 2;
    p.titleLines = wrap(p.title, `700 ${p.big ? 28 : 22}px ${HEAD}`, inner);
    p.lines = wrap(p.body, `700 17px ${BODY}`, inner);
    p.titleH = p.titleLines.length * (p.big ? 32 : 27) + 18;
    p.h = p.titleH + (p.imgH ? p.imgH + 12 : 0) + p.lines.length * 23 + 18;
  }

  // ---------- state ----------
  const hero = { x: 220, y: GROUND, vx: 0, vy: 0, onGround: true, face: 1, lock: null, squash: 0, phase: 0, swim: 0, rot: 0 };
  let target = 220, idle = 9, started = false, coinCount = 0, time = 0, curLevel = -1, celebrated = false;
  const parts = [];
  const keys = { up: false, down: false };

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
      if (name === "flag") [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.11, 0.18, "square", 0.12));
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
  function frameAt(cx, cy) { const p = toWorld(cx, cy); return frames.find((f) => p.x > f.x && p.x < f.x + f.w && p.y > f.y && p.y < f.y + f.h + 40); }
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
  function warpTo(i) {
    if (!started) beginGame(true);
    const f = $("fade"); f.style.opacity = 1; Snd.sfx("warp");
    setTimeout(() => {
      const x = i === 0 ? 220 : levels[i].start + 140;
      hero.x = target = x; hero.y = GROUND; hero.vx = hero.vy = 0; hero.lock = null; hero.onGround = true;
      camX = x - VW * 0.35; hazards.forEach((h) => { if (h.type === "bug") { h.dead = 0; h.x = h.home; } });
      if (i < levels.length - 1) celebrated = false;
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

  // ---------- update ----------
  function isWater(x) { return WATER && x > WATER.x0 && x < WATER.x1; }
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
    const water = isWater(hero.x);

    // keep resting spots out of hazards
    if (idle > 0.25 && !hero.lock && !water) {
      const hz = hazardAt(target);
      if (hz) target = (target - hz.x0 < hz.x1 - target) ? hz.x0 - 40 : hz.x1 + 40;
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

    if (hero.lock) {
      const L = hero.lock; L.t += dt;
      const k = Math.min(1, L.t / L.T);
      hero.x = lerp(L.x0, L.x1, k);
      hero.vx = (L.x1 - L.x0) / L.T;
    } else {
      const desired = clamp((target - hero.x) * 5, -MAXV, MAXV);
      const dv = desired - hero.vx, a = ACC * dt;
      hero.vx += clamp(dv, -a, a);
      if (Math.abs(target - hero.x) < 2 && Math.abs(hero.vx) < 30) hero.vx = 0;
      hero.x += hero.vx * dt;
      if (Math.abs(hero.vx) > 25) hero.face = Math.sign(hero.vx);

      if (hero.onGround && !water && Math.abs(hero.vx) > 5) {
        const d = Math.sign(hero.vx);
        // hazards ahead
        for (const h of hazards) {
          if (h.type === "bug" && h.dead) continue;
          hazardEdges(h);
          const near = d > 0 ? h.x0 : h.x1, far = d > 0 ? h.x1 : h.x0;
          const dist = (near - hero.x) * d;
          const look = 34 + Math.abs(hero.vx) * 0.06;
          if (dist > -5 && dist < look) {
            if ((target - near) * d > 0) {
              if (h.type === "bug") startJump(980, h.x - d * 4, { stomp: h, d });
              else { const vy0 = Math.max(960, Math.sqrt(2 * G * (h.h + 110))); const x1 = far + d * 45; startJump(vy0, x1); }
              target = d > 0 ? Math.max(target, hero.lock.x1 + (h.type === "bug" ? 120 : 0)) : Math.min(target, hero.lock.x1 - (h.type === "bug" ? 120 : 0));
              target = clamp(target, 120, WORLD_END);
            } else { hero.x = near - d * 26; hero.vx = 0; }
            break;
          }
        }
        // skill blocks
        if (!hero.lock) for (const b of blocks) {
          if (b.hit) continue;
          const run = clamp(Math.abs(hero.vx) * 0.8, 50, 170);
          const dist = (b.x - hero.x) * d;
          if (dist > -10 && dist < run * 0.22 + 6 && (target - b.x) * d > 0) { startJump(1060, hero.x + d * run, { block: b }); break; }
        }
      }
    }
    hero.x = clamp(hero.x, 60, WORLD_END + 200);

    // vertical
    if (water) {
      hero.lock = null; hero.onGround = false;
      const yt = GROUND - 95 + Math.sin(time * 2.2) * 14;
      hero.vy = (yt - hero.y) * 3; hero.y += hero.vy * dt;
      hero.swim += dt * (1 + Math.abs(hero.vx) / 200);
      if (Math.random() < dt * 4) parts.push({ x: hero.x + hero.face * 30, y: hero.y - HERO_H + 30, vx: rand(-10, 10), vy: -60, life: 1.6, t: 0, r: rand(3, 7), bubble: true, g: -20 });
    } else {
      hero.vy += G * dt; hero.y += hero.vy * dt;
      // head bumps
      if (hero.vy < 0) for (const b of blocks) {
        if (Math.abs(hero.x - b.x) < b.w / 2 + 16 && hero.y - HERO_H <= b.y + b.h && hero.y - HERO_H > b.y + b.h - 40) {
          hero.vy = 160; b.bump = 1; Snd.sfx("bump");
          if (!b.hit) { b.hit = true; coinCount++; popText(b.x, b.y - 10, "+1", "#ffd23f"); puff(b.x, b.y, 8, () => ({ color: "#ffd23f", r: rand(3, 6) })); }
        }
      }
      // stomp
      const L = hero.lock;
      if (L && L.stomp && hero.vy > 0 && hero.y > GROUND - L.stomp.h && !L.stomp.dead) {
        L.stomp.dead = 0.001; Snd.sfx("stomp"); coinCount++; popText(L.stomp.x, GROUND - 80, "+1", "#ffd23f");
        puff(L.stomp.x, GROUND - 20, 10);
        hero.y = GROUND - L.stomp.h; startJump(720, L.stomp.x + L.d * 110);
      }
      if (hero.y >= GROUND) {
        if (!hero.onGround) { hero.squash = 1; puff(hero.x, GROUND, 6, () => ({ vy: rand(-80, -20), color: "rgba(255,255,255,.8)" })); }
        hero.y = GROUND; hero.vy = 0; hero.onGround = true; hero.lock = null;
      }
    }
    hero.squash = Math.max(0, hero.squash - dt * 4);
    hero.phase += dt * Math.abs(hero.vx) / 28;
    if (hero.onGround && Math.abs(hero.vx) > 400 && Math.random() < dt * 14) puff(hero.x - hero.face * 30, GROUND - 4, 1, { vx: -hero.face * 60, vy: -40, r: rand(3, 6), life: 0.4 });
    hero.rot = lerp(hero.rot, water ? clamp(hero.vx / 1600, -0.35, 0.35) : hero.onGround ? clamp(hero.vx / 6000, -0.1, 0.1) : clamp(-hero.vy / 6000, -0.15, 0.15) * hero.face, Math.min(1, dt * 10));

    // coins
    for (const c of coins) {
      if (c.taken) continue;
      const hy = hero.y - HERO_H / 2;
      if (Math.abs(c.x - hero.x) < 40 && Math.abs(c.y - hy) < HERO_H / 2 + 20) {
        c.taken = true; coinCount++; Snd.sfx("coin"); puff(c.x, c.y, 5, () => ({ color: "#ffd23f", r: rand(2, 4), g: 0 }));
      }
    }
    blocks.forEach((b) => { b.bump = Math.max(0, b.bump - dt * 5); if (b.hit) b.card = Math.min(1, b.card + dt * 3); });

    // particles
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t > p.life) parts.splice(i, 1); }

    // celebrate at flag
    if (!celebrated && hero.x > FLAG_X - 30) {
      celebrated = true; Snd.sfx("flag");
      for (let k = 0; k < 6; k++) setTimeout(() => firework(FLAG_X + rand(-200, 500), rand(80, 260)), k * 280);
      setTimeout(() => $("contact").classList.remove("hidden"), 1300);
    }

    // camera
    const want = clamp(hero.x - VW * 0.35, -40, WORLD_END + 500 - VW);
    camX += (want - camX) * Math.min(1, dt * 6);

    // HUD
    let li = 0; levels.forEach((L, i) => { if (hero.x >= L.start) li = i; });
    if (li !== curLevel) {
      curLevel = li; const L = levels[li];
      $("hudLevel").textContent = L.num ? `LEVEL ${L.num} · ${L.name.toUpperCase()}` : "START";
      $("menu").querySelectorAll("button").forEach((b, i) => b.classList.toggle("cur", i === li));
      if (L.num && started) { const b = $("banner"); b.classList.add("hidden"); void b.offsetWidth; $("bannerNum").textContent = "LEVEL " + L.num; $("bannerName").textContent = L.name; b.classList.remove("hidden"); }
    }
    Snd.mode = water ? "water" : hero.x > levels[7].start - 200 ? "night" : "land";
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
    const keysSky = [
      [0, "#5c94fc", "#a8d4ff"], [L(4) - 400, "#5c94fc", "#a8d4ff"], [L(4) + 1400, "#ff8a5c", "#ffd08a"],
      [L(5), "#ff8a5c", "#ffd08a"], [L(6) + 300, "#ff6f91", "#ffc46b"], [L(7) - 200, "#3b2a6b", "#c86b8a"],
      [L(7) + 600, "#0b1640", "#23306b"], [1e9, "#0b1640", "#23306b"]
    ];
    for (let i = 0; i < keysSky.length - 1; i++) {
      const a = keysSky[i], b = keysSky[i + 1];
      if (x >= a[0] && x <= b[0]) { const t = (x - a[0]) / Math.max(1, b[0] - a[0]); return [mix(a[1], b[1], t), mix(a[2], b[2], t), i >= 5 ? clamp((x - keysSky[5][0]) / 800, 0, 1) : 0]; }
    }
    return ["#5c94fc", "#a8d4ff", 0];
  }

  // ---------- drawing ----------
  function draw() {
    const midX = camX + VW / 2;
    const [top, bot, night] = skyAt(midX);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);

    ctx.setTransform(DPR * scale, 0, 0, DPR * scale, 0, 0);
    // stars + moon / sun
    if (night > 0) {
      ctx.globalAlpha = night;
      for (let i = 0; i < 90; i++) { const sx = ((i * 137.5 - camX * 0.05) % VW + VW) % VW, sy = (i * 53.3) % (VH * 0.6); ctx.fillStyle = "#fff"; const tw = 1 + Math.sin(time * 3 + i) * 0.6; ctx.fillRect(sx, sy, tw + 1, tw + 1); }
      ctx.fillStyle = "#fff6d0"; ctx.beginPath(); ctx.arc(VW * 0.8, 110, 44, 0, 7); ctx.fill();
      ctx.fillStyle = top; ctx.beginPath(); ctx.arc(VW * 0.8 + 20, 98, 40, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = "rgba(255,240,150,.9)"; ctx.beginPath(); ctx.arc(VW * 0.82, 110 - camY * 0.3, 46, 0, 7); ctx.fill();
    }
    // clouds (parallax)
    for (let i = 0; i < 9; i++) {
      const span = VW + 400, cx = ((i * 420 - camX * 0.15) % span + span) % span - 200, cy = 70 + (i * 71) % 170 - camY * 0.4;
      cloud(cx, cy, 0.7 + (i % 3) * 0.25, night);
    }
    // hills
    hills(0.25, 470, 140, mix("#7fd66b", "#1e3a5a", night * 0.85), 520);
    hills(0.45, 520, 90, mix("#4cb84a", "#16304a", night * 0.85), 360);

    // world
    ctx.setTransform(DPR * scale, 0, 0, DPR * scale, -camX * DPR * scale, -camY * DPR * scale);
    const v0 = camX - 300, v1 = camX + VW + 300;
    if (WATER && WATER.x1 > v0 && WATER.x0 < v1) drawWater();
    landmarks.forEach((l) => { if (l.x + (l.w || 400) > v0 - 300 && l.x < v1 + 300) drawLandmark(l, night); });
    drawGround(v0, v1, night);
    signs.forEach((s) => { if (s.x > v0 && s.x < v1) drawSign(s); });
    props.forEach((p) => { if (p.x > v0 && p.x < v1) drawProp(p); });
    trophies.forEach((t) => { if (t.x > v0 && t.x < v1) drawTrophy(t); });
    frames.forEach((f) => { if (f.x + f.w > v0 && f.x < v1) drawFrame(f); });
    panels.forEach((p) => { if (p.x + p.w > v0 && p.x < v1) drawPanel(p); });
    hazards.forEach((h) => { const hx = h.type === "bug" ? h.x : h.x0; if (hx > v0 - 100 && hx < v1) drawHazard(h, night); });
    blocks.forEach((b) => { if (b.x > v0 && b.x < v1) drawBlock(b); });
    coins.forEach((c) => { if (!c.taken && c.x > v0 && c.x < v1) drawCoin(c); });
    drawFlag();
    drawHero();
    parts.forEach(drawPart);
    if (WATER && WATER.x1 > v0 && WATER.x0 < v1) drawWaterFront();
  }

  function cloud(x, y, s, night) {
    ctx.fillStyle = night ? `rgba(200,210,255,${0.25 * (1 - night) + 0.12})` : "rgba(255,255,255,.95)";
    ctx.beginPath(); ctx.arc(x, y, 26 * s, 0, 7); ctx.arc(x + 30 * s, y - 14 * s, 32 * s, 0, 7); ctx.arc(x + 64 * s, y, 26 * s, 0, 7); ctx.rect(x, y, 64 * s, 26 * s); ctx.fill();
  }
  function hills(par, base, amp, color, period) {
    ctx.fillStyle = color; ctx.beginPath();
    const off = camX * par, y0 = base - camY * (1 - par) * 0.3;
    ctx.moveTo(0, VH);
    for (let sx = 0; sx <= VW + 20; sx += 20) {
      const wx = sx + off, ph = wx / period;
      const y = y0 - Math.max(0, Math.sin(ph * Math.PI)) * amp * (0.6 + 0.4 * Math.sin(Math.floor(ph) * 1.7) ** 2);
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(VW, VH); ctx.fill();
  }

  function drawGround(v0, v1, night) {
    const pits = hazards.filter((h) => h.type === "pit");
    const bottom = camY + VH + 20;
    let segs = [[v0, v1]];
    pits.forEach((p) => { segs = segs.flatMap(([a, b]) => (p.x1 <= a || p.x0 >= b) ? [[a, b]] : [[a, p.x0], [p.x1, b]].filter(([s, e]) => e > s)); });
    pits.forEach((p) => { if (p.x1 > v0 && p.x0 < v1) { ctx.fillStyle = "#1a1030"; ctx.fillRect(p.x0, GROUND + 10, p.x1 - p.x0, bottom - GROUND); } });
    segs.forEach(([a, b]) => {
      const inW = WATER && a < WATER.x1 && b > WATER.x0;
      ctx.fillStyle = mix(C.dirt, "#3a2a40", night * 0.6); ctx.fillRect(a, GROUND, b - a, bottom - GROUND);
      // dirt dots
      ctx.fillStyle = mix(C.dirtDark, "#2a1e30", night * 0.6);
      for (let x = Math.ceil(a / 70) * 70; x < b - 10; x += 70) { ctx.beginPath(); ctx.arc(x + 20, GROUND + 50 + (x % 3) * 18, 9, 0, 7); ctx.arc(x + 48, GROUND + 92 - (x % 2) * 20, 6, 0, 7); ctx.fill(); }
      // grass / sand
      ctx.fillStyle = mix(C.grass, "#2b6a4a", night * 0.7); ctx.fillRect(a, GROUND, b - a, 18);
      ctx.fillStyle = mix(C.grassDark, "#174433", night * 0.7);
      for (let x = Math.ceil(a / 24) * 24; x < b; x += 24) { ctx.beginPath(); ctx.moveTo(x, GROUND + 18); ctx.lineTo(x + 12, GROUND + 28); ctx.lineTo(x + 24, GROUND + 18); ctx.fill(); }
      ctx.fillStyle = C.ink; ctx.fillRect(a, GROUND - 3, b - a, 3);
      if (inW) { const sa = Math.max(a, WATER.x0), sb = Math.min(b, WATER.x1); ctx.fillStyle = "#e8cf8f"; ctx.fillRect(sa, GROUND - 3, sb - sa, 30); ctx.fillStyle = "#d4b46a"; for (let x = Math.ceil(sa / 40) * 40; x < sb; x += 40) { ctx.beginPath(); ctx.arc(x, GROUND + 12, 4, 0, 7); ctx.fill(); } }
    });
  }

  function drawWater() {
    const { x0, x1 } = WATER, top = 34, bottom = GROUND;
    const g = ctx.createLinearGradient(0, top, 0, bottom); g.addColorStop(0, "rgba(40,170,230,.92)"); g.addColorStop(1, "rgba(8,60,140,.95)");
    ctx.fillStyle = g; ctx.fillRect(x0, top, x1 - x0, bottom - top);
    ctx.fillStyle = "rgba(255,255,255,.07)";
    for (let i = 0; i < 8; i++) { const rx = x0 + ((i * 640 + time * 20) % (x1 - x0)); ctx.beginPath(); ctx.moveTo(rx, top); ctx.lineTo(rx + 80, top); ctx.lineTo(rx + 220, bottom); ctx.lineTo(rx + 60, bottom); ctx.fill(); }
    // seaweed + fish
    for (let x = x0 + 80; x < x1 - 40; x += 230) {
      ctx.strokeStyle = "#1f8a4c"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, GROUND);
      for (let k = 1; k <= 5; k++) ctx.lineTo(x + Math.sin(time * 2 + k + x) * 12, GROUND - k * 26); ctx.stroke();
    }
    for (let i = 0; i < 10; i++) {
      const fx = x0 + ((i * 523 + time * (30 + i * 6)) % (x1 - x0)), fy = 180 + (i * 67) % 300 + Math.sin(time + i) * 10;
      ctx.fillStyle = ["#ffb703", "#fb8500", "#ff6b9d", "#8ecae6"][i % 4];
      ctx.beginPath(); ctx.ellipse(fx, fy, 18, 10, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx - 14, fy); ctx.lineTo(fx - 28, fy - 9); ctx.lineTo(fx - 28, fy + 9); ctx.fill();
      ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(fx + 9, fy - 2, 2, 0, 7); ctx.fill();
    }
  }
  function drawWaterFront() {
    const { x0, x1 } = WATER, top = 34;
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.moveTo(x0, top);
    for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, top + Math.sin(x / 40 + time * 3) * 5);
    ctx.lineTo(x1, top + 10); ctx.lineTo(x0, top + 10); ctx.fill();
    // side fades
    [[x0 - 120, x0 + 60, 0], [x1 - 60, x1 + 120, 1]].forEach(([a, b, dir]) => {
      const g = ctx.createLinearGradient(a, 0, b, 0);
      g.addColorStop(dir ? 0 : 1, "rgba(30,120,200,0.5)"); g.addColorStop(dir ? 1 : 0, "rgba(30,120,200,0)");
      ctx.fillStyle = g; ctx.fillRect(a, top, b - a, GROUND - top);
    });
  }

  function drawSign(s) {
    const x = s.x, y = GROUND;
    ctx.fillStyle = "#7a4a1f"; ctx.fillRect(x - 5, y - 150, 10, 150);
    rr(x - 95, y - 225, 190, 90, 12); ctx.fillStyle = "#a8682b"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#ffd23f"; ctx.font = `700 16px ${HEAD}`; ctx.fillText("LEVEL " + s.num, x, y - 195);
    ctx.fillStyle = "#fff"; ctx.font = `700 ${s.name.length > 12 ? 19 : 23}px ${HEAD}`; ctx.fillText(s.name, x, y - 163);
  }

  function drawPanel(p) {
    const bob = p.kind === "float" ? Math.sin(time * 1.5 + p.x) * 6 : 0;
    const x = p.x, y = p.y + bob, w = p.w, h = p.h;
    if (p.kind === "board") { ctx.fillStyle = "#7a4a1f"; ctx.fillRect(x + 40, y + h, 12, GROUND - y - h); ctx.fillRect(x + w - 52, y + h, 12, GROUND - y - h); }
    if (p.kind === "float") { ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 3; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(x + w / 2, y + h); ctx.lineTo(x + w / 2, GROUND - 60); ctx.stroke(); ctx.setLineDash([]); }
    if (p.kind === "star") { ctx.strokeStyle = "rgba(255,230,140,.6)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + w / 2, y + h); ctx.lineTo(x + 170, GROUND - 160); ctx.stroke(); }
    ctx.fillStyle = "rgba(0,0,0,.25)"; rr(x + 6, y + 8, w, h, 16); ctx.fill();
    rr(x, y, w, h, 16); ctx.fillStyle = "#fffdf6"; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = p.color; ctx.fillRect(x, y, w, p.titleH); ctx.restore();
    rr(x, y, w, h, 16); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke();
    ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = `700 ${p.big ? 28 : 22}px ${HEAD}`;
    p.titleLines.forEach((l, i) => ctx.fillText(l, x + 18, y + 9 + (p.big ? 28 : 23) + i * (p.big ? 32 : 27)));
    let ty = y + p.titleH + 10;
    if (p.imgH && IMG[p.img]) { const im = IMG[p.img], iw = Math.min(w - 36, p.imgH * im.width / im.height); ctx.drawImage(im, x + (w - iw) / 2, ty, iw, p.imgH); ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.strokeRect(x + (w - iw) / 2, ty, iw, p.imgH); ty += p.imgH + 12; }
    ctx.fillStyle = "#2b2b3a"; ctx.font = `700 17px ${BODY}`;
    p.lines.forEach((l, i) => ctx.fillText(l, x + 18, ty + 17 + i * 23));
  }

  function drawBlock(b) {
    const y = b.y - Math.sin(b.bump * Math.PI) * 14;
    if (b.hit && b.card > 0) {
      const cw = 196, ch = 74, cx = b.x - cw / 2, cy = b.y - 26 - ch - b.card * 12;
      ctx.globalAlpha = b.card;
      rr(cx, cy, cw, ch, 12); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
      ctx.textAlign = "center"; ctx.fillStyle = C.ink; ctx.font = `700 ${b.skill.name.length > 18 ? 15 : 18}px ${HEAD}`; ctx.fillText(b.skill.name, b.x, cy + 28);
      if (b.skill.level) { for (let i = 0; i < 5; i++) star(b.x - 48 + i * 24, cy + 52, 9, i < b.skill.level ? "#ffcc00" : "#d8d8e0"); }
      else { ctx.fillStyle = "#e4572e"; ctx.font = `700 14px ${HEAD}`; ctx.fillText("⚡ SUPERPOWER", b.x, cy + 56); }
      ctx.globalAlpha = 1;
    }
    rr(b.x - 32, y, 64, 64, 8); ctx.fillStyle = b.hit ? "#b5824a" : "#ffc21a"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke();
    ctx.fillStyle = b.hit ? "#8a5f30" : "#d98e00"; [[8, 8], [48, 8], [8, 48], [48, 48]].forEach(([dx, dy]) => ctx.fillRect(b.x - 32 + dx, y + dy, 7, 7));
    if (!b.hit) { const s = 1 + Math.sin(time * 5 + b.x) * 0.08; star(b.x, y + 33, 16 * s, "#fff"); }
  }
  function star(x, y, r, color) {
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.ink; ctx.stroke();
  }
  function drawCoin(c) {
    const sx = Math.abs(Math.cos(time * 4 + c.x * 0.01)) * 12 + 2;
    ctx.fillStyle = "#ffcc00"; ctx.strokeStyle = "#7a4a00"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, sx, 15, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (sx > 6) { ctx.fillStyle = "#fff3a0"; ctx.fillRect(c.x - 2, c.y - 8, 4, 16); }
  }

  function drawHazard(h, night) {
    if (h.type === "crate") {
      for (let s = 0; s < h.stack; s++) {
        const y = GROUND - 64 * (s + 1);
        ctx.fillStyle = mix("#c98a43", "#5a3d2a", night * 0.5); ctx.fillRect(h.x0, y, 70, 64); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.strokeRect(h.x0, y, 70, 64);
        ctx.strokeStyle = "#8a5a26"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(h.x0 + 6, y + 6); ctx.lineTo(h.x0 + 64, y + 58); ctx.moveTo(h.x0 + 64, y + 6); ctx.lineTo(h.x0 + 6, y + 58); ctx.stroke();
      }
      if (h.label) {
        const ty = GROUND - 64 * h.stack - 14; ctx.font = `700 16px ${HEAD}`; const tw = ctx.measureText(h.label).width + 20;
        rr(h.x0 + 35 - tw / 2, ty - 20, tw, 28, 8); ctx.fillStyle = "#16a085"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(h.label, h.x0 + 35, ty);
      }
    } else if (h.type === "bug") {
      const x = h.x, flat = h.dead ? 0.3 : 1, y = GROUND;
      if (h.dead > 0.8) return;
      ctx.globalAlpha = h.dead ? 1 - h.dead / 0.8 : 1;
      ctx.save(); ctx.translate(x, y); ctx.scale(h.dir, flat);
      const step = Math.sin(time * 14 + x) * 4;
      ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 12, -14); ctx.lineTo(i * 14 + (i === 0 ? step : -step), 0); ctx.stroke(); }
      ctx.fillStyle = "#7b2cbf"; ctx.beginPath(); ctx.ellipse(-4, -24, 26, 20, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#c77dff"; ctx.beginPath(); ctx.ellipse(-8, -30, 10, 6, -0.4, 0, 7); ctx.fill();
      ctx.fillStyle = "#3c096c"; ctx.beginPath(); ctx.arc(20, -28, 13, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(24, -39); ctx.quadraticCurveTo(30, -54, 38, -52); ctx.moveTo(18, -40); ctx.quadraticCurveTo(18, -56, 26, -58); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(25, -30, 5, 0, 7); ctx.fill(); ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(27, -30, 2.5, 0, 7); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
      if (!h.dead) { ctx.fillStyle = "#fff"; ctx.font = `700 12px ${HEAD}`; ctx.textAlign = "center"; ctx.fillText("BUG", x - 4, GROUND - 52); }
    }
  }

  function drawFlag() {
    const x = FLAG_X; if (x < camX - 200 || x > camX + VW + 200) return;
    ctx.fillStyle = "#ddd"; ctx.fillRect(x - 4, GROUND - 400, 8, 400); ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.strokeRect(x - 4, GROUND - 400, 8, 400);
    ctx.fillStyle = "#ffcc00"; ctx.beginPath(); ctx.arc(x, GROUND - 406, 12, 0, 7); ctx.fill(); ctx.stroke();
    const fy = celebrated ? GROUND - 390 : GROUND - 120, wave = Math.sin(time * 6) * 6;
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(x + 4, fy); ctx.lineTo(x + 90, fy + 24 + wave); ctx.lineTo(x + 4, fy + 50); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = `700 16px ${HEAD}`; ctx.textAlign = "left"; ctx.fillText("R", x + 22, fy + 31);
    ctx.fillStyle = "#8a8a99"; ctx.fillRect(x - 24, GROUND - 26, 48, 26);
  }

  function drawHero() {
    const im = IMG.hero; if (!im) return;
    const h = HERO_H, w = h * im.width / im.height;
    const running = hero.onGround && Math.abs(hero.vx) > 30;
    const bob = running ? -Math.abs(Math.sin(hero.phase)) * 9 : hero.onGround ? Math.sin(time * 2.5) * 1.5 : 0;
    const sq = hero.squash, breathe = hero.onGround && !running ? Math.sin(time * 2.5) * 0.015 : 0;
    const sy = 1 - sq * 0.18 + breathe + (!hero.onGround && !isWater(hero.x) ? 0.05 : 0), sx = 1 + sq * 0.15 - breathe;
    // shadow
    if (!isWater(hero.x)) { const k = clamp(1 - (GROUND - hero.y) / 400, 0.3, 1); ctx.fillStyle = `rgba(0,0,0,${0.22 * k})`; ctx.beginPath(); ctx.ellipse(hero.x, GROUND + 2, 34 * k, 7 * k, 0, 0, 7); ctx.fill(); }
    ctx.save();
    ctx.translate(hero.x, hero.y + bob);
    ctx.rotate(hero.rot + (running ? Math.sin(hero.phase * 2) * 0.03 : 0) + (isWater(hero.x) ? Math.sin(hero.swim * 4) * 0.08 : 0));
    ctx.scale(hero.face * sx, sy);
    ctx.drawImage(im, -w / 2, -h, w, h);
    ctx.restore();
  }

  function drawPart(p) {
    const a = 1 - p.t / p.life;
    if (p.text) { ctx.globalAlpha = a; ctx.font = `700 22px ${HEAD}`; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y); ctx.globalAlpha = 1; return; }
    if (p.bubble) { ctx.globalAlpha = a; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x + Math.sin(p.t * 6) * 4, p.y, p.r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; return; }
    ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.glow ? 1 : a + 0.3), 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }

  function drawTrophy(t) {
    const x = t.x, y = GROUND;
    ctx.fillStyle = "#6c6c80"; ctx.fillRect(x - 40, y - 60, 80, 60); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.strokeRect(x - 40, y - 60, 80, 60);
    ctx.fillStyle = "#8b8ba0"; ctx.fillRect(x - 48, y - 72, 96, 14); ctx.strokeRect(x - 48, y - 72, 96, 14);
    const by = y - 72, glint = 0.5 + Math.sin(time * 3 + x) * 0.5;
    ctx.save(); ctx.translate(x, by); ctx.lineWidth = 3; ctx.strokeStyle = C.ink;
    const gold = "#ffcc00";
    switch (t.icon) {
      case "medal": ctx.fillStyle = "#2e86de"; ctx.fillRect(-14, -90, 10, 40); ctx.fillStyle = C.red; ctx.fillRect(4, -90, 10, 40); ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, -36, 22, 0, 7); ctx.fill(); ctx.stroke(); star(0, -36, 11, "#fff3a0"); break;
      case "star": star(0, -40, 34, gold); break;
      case "globe": ctx.fillStyle = "#2e86de"; ctx.beginPath(); ctx.arc(0, -42, 30, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#43b047"; ctx.beginPath(); ctx.ellipse(-8, -48, 12, 9, 0.4, 0, 7); ctx.ellipse(12, -32, 9, 7, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -42, 13, 30, 0, 0, 7); ctx.stroke(); break;
      case "shoe": ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(-30, -6); ctx.lineTo(-26, -40); ctx.lineTo(-4, -40); ctx.lineTo(6, -22); ctx.lineTo(30, -16); ctx.lineTo(32, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.fillRect(-30, -10, 62, 6); break;
      case "bomb": ctx.fillStyle = "#e9c46a"; for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate((i - 2.5) * 0.25); ctx.fillRect(-3, -60, 6, 54); ctx.strokeRect(-3, -60, 6, 54); ctx.restore(); } break;
      case "play": rr(-34, -56, 68, 48, 14); ctx.fillStyle = "#e62117"; ctx.fill(); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(-8, -44); ctx.lineTo(14, -32); ctx.lineTo(-8, -20); ctx.fill(); break;
      default:
        ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(-26, -70); ctx.lineTo(26, -70); ctx.quadraticCurveTo(24, -30, 0, -26); ctx.quadraticCurveTo(-24, -30, -26, -70); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(-28, -56, 10, Math.PI * 0.5, Math.PI * 1.5); ctx.moveTo(28, -66); ctx.arc(28, -56, 10, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
        ctx.fillRect(-5, -27, 10, 14); ctx.fillRect(-16, -13, 32, 10); ctx.strokeRect(-16, -13, 32, 10);
    }
    ctx.globalAlpha = glint * 0.8; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-10, -58, 4, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawFrame(f) {
    const pad = 14;
    ctx.fillStyle = "rgba(255,240,180,.18)"; ctx.beginPath(); ctx.moveTo(f.x + f.w / 2 - 20, 60); ctx.lineTo(f.x - 30, f.y + f.h + 60); ctx.lineTo(f.x + f.w + 30, f.y + f.h + 60); ctx.lineTo(f.x + f.w / 2 + 20, 60); ctx.fill();
    ctx.fillStyle = "#b8860b"; rr(f.x - pad, f.y - pad, f.w + pad * 2, f.h + pad * 2, 6); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke();
    ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 3; ctx.strokeRect(f.x - 6, f.y - 6, f.w + 12, f.h + 12);
    const im = IMG[f.id];
    if (im) { const s = Math.min(f.w / im.width, f.h / im.height), iw = im.width * s, ih = im.height * s; ctx.fillStyle = "#fff"; ctx.fillRect(f.x, f.y, f.w, f.h); ctx.drawImage(im, f.x + (f.w - iw) / 2, f.y + (f.h - ih) / 2, iw, ih); }
    else { ctx.fillStyle = "#eee"; ctx.fillRect(f.x, f.y, f.w, f.h); }
    ctx.font = `700 16px ${HEAD}`; const tw = ctx.measureText(f.title).width + 24;
    rr(f.x + f.w / 2 - tw / 2, f.y + f.h + 24, tw, 30, 8); ctx.fillStyle = "#2b2b3a"; ctx.fill();
    ctx.fillStyle = "#ffd76a"; ctx.textAlign = "center"; ctx.fillText(f.title, f.x + f.w / 2, f.y + f.h + 45);
    ctx.fillStyle = "#7a4a1f"; ctx.fillRect(f.x + f.w / 2 - 6, f.y + f.h + 54, 12, GROUND - f.y - f.h - 54);
  }

  function drawProp(p) {
    const x = p.x, y = GROUND;
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.lineJoin = "round";
    const f = (c) => { ctx.fillStyle = c; ctx.fill(); ctx.stroke(); };
    switch (p.type) {
      case "books": [["#e4572e", 0], ["#2e86de", -20], ["#16a085", -40]].forEach(([c, dy], i) => { rr(-34 + i * 4, dy - 20, 68 - i * 6, 20, 3); f(c); }); break;
      case "skateboard": rr(-44, -22, 88, 10, 5); f("#ff8c1a"); [-28, 28].forEach((dx) => { ctx.beginPath(); ctx.arc(dx, -7, 7, 0, 7); f("#fff"); }); break;
      case "football": ctx.beginPath(); ctx.arc(0, -26, 26, 0, 7); f("#fff"); ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; ctx.lineTo(Math.cos(a) * 10, -26 + Math.sin(a) * 10); } ctx.closePath(); f("#1d1d2b"); break;
      case "strawhat": ctx.beginPath(); ctx.ellipse(0, -10, 46, 12, 0, 0, 7); f("#f4d35e"); ctx.beginPath(); ctx.ellipse(0, -24, 26, 20, 0, Math.PI, 0); ctx.lineTo(26, -14); ctx.lineTo(-26, -14); ctx.closePath(); f("#f4d35e"); ctx.fillStyle = "#d62828"; ctx.fillRect(-26, -22, 52, 8); break;
      case "swords": [-0.5, 0, 0.5].forEach((r, i) => { ctx.save(); ctx.translate(0, -4); ctx.rotate(r); ctx.fillStyle = "#dfe7ee"; ctx.fillRect(-3, -86, 6, 62); ctx.strokeRect(-3, -86, 6, 62); ctx.fillStyle = ["#2a9d8f", "#1d1d2b", "#e63946"][i]; ctx.fillRect(-4, -24, 8, 22); ctx.strokeRect(-4, -24, 8, 22); ctx.fillStyle = "#ffcc00"; ctx.fillRect(-9, -28, 18, 5); ctx.restore(); }); break;
      case "starballs": [[-30, -18], [0, -42], [30, -18]].forEach(([dx, dy], i) => { ctx.beginPath(); ctx.arc(dx, dy, 17, 0, 7); f("#ff9f1c"); for (let k = 0; k <= i; k++) star(dx - (i * 4) + k * 8, dy, 5, "#d62828"); }); break;
      case "dumbbells": ctx.fillStyle = "#888"; ctx.fillRect(-36, -22, 72, 8); ctx.strokeRect(-36, -22, 72, 8); [-36, 26].forEach((dx) => { rr(dx - 4, -38, 14, 40, 4); f("#3a3a4a"); }); break;
      case "joystick": rr(-30, -24, 60, 24, 6); f("#2b2b3a"); ctx.fillStyle = "#888"; ctx.fillRect(-3, -56, 6, 32); ctx.beginPath(); ctx.arc(0, -60, 11, 0, 7); f("#e63946"); ctx.beginPath(); ctx.arc(18, -14, 5, 0, 7); f("#ffcc00"); break;
      case "music": ctx.beginPath(); ctx.arc(0, -40, 28, Math.PI, 0); ctx.lineWidth = 7; ctx.stroke(); ctx.lineWidth = 3; [-30, 30].forEach((dx) => { rr(dx - 9, -44, 18, 30, 7); f("#e4572e"); }); break;
      case "watch": ctx.fillStyle = "#6b4226"; ctx.fillRect(-10, -72, 20, 72); ctx.strokeRect(-10, -72, 20, 72); ctx.beginPath(); ctx.arc(0, -36, 22, 0, 7); f("#ffcc00"); ctx.beginPath(); ctx.arc(0, -36, 16, 0, 7); f("#fff"); ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(0, -48); ctx.moveTo(0, -36); ctx.lineTo(8, -36); ctx.stroke(); break;
      case "drawing": rr(-36, -62, 52, 62, 3); f("#fff"); ctx.beginPath(); ctx.moveTo(-28, -20); ctx.quadraticCurveTo(-14, -50, 4, -30); ctx.stroke(); ctx.save(); ctx.translate(20, -20); ctx.rotate(-0.6); ctx.fillStyle = "#ffcc00"; ctx.fillRect(-5, -44, 10, 40); ctx.strokeRect(-5, -44, 10, 40); ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(0, 8); ctx.lineTo(5, -4); f("#f1c27d"); ctx.restore(); break;
      case "camera": rr(-34, -44, 68, 42, 7); f("#2b2b3a"); ctx.fillRect(-14, -52, 22, 8); ctx.beginPath(); ctx.arc(0, -23, 14, 0, 7); f("#6fa8dc"); ctx.beginPath(); ctx.arc(22, -36, 4, 0, 7); f("#e63946"); break;
    }
    ctx.restore();
    ctx.font = `700 13px ${HEAD}`; const tw = ctx.measureText(p.label).width + 16;
    rr(x - tw / 2, y - 120, tw, 22, 11); ctx.fillStyle = "rgba(29,29,43,.85)"; ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(p.label, x, y - 104);
  }

  function drawLandmark(l, night) {
    const x = l.x, y = GROUND;
    ctx.lineWidth = 4; ctx.strokeStyle = C.ink;
    if (l.type === "welcome") {
      ctx.textAlign = "center"; ctx.font = `700 54px ${HEAD}`; ctx.lineWidth = 8; ctx.strokeText(R.name.toUpperCase(), x, 220); ctx.fillStyle = "#fff"; ctx.fillText(R.name.toUpperCase(), x, 220);
      ctx.font = `700 24px ${HEAD}`; ctx.lineWidth = 6; ctx.strokeText(R.title, x, 262); ctx.fillStyle = "#ffd23f"; ctx.fillText(R.title, x, 262);
      ctx.font = `700 20px ${HEAD}`; ctx.lineWidth = 5; const hint = "Scroll ↓ to start the adventure →"; ctx.strokeText(hint, x, 330); ctx.fillStyle = "#fff"; ctx.fillText(hint, x, 330);
      // palm
      palm(x + 420, night); palm(x - 380, night);
    } else if (l.type === "rockfort") {
      ctx.fillStyle = mix("#8d8a85", "#3c3c4a", night); ctx.beginPath(); ctx.moveTo(x - 60, y); ctx.quadraticCurveTo(x - 40, y - 180, x + 60, y - 230); ctx.quadraticCurveTo(x + 150, y - 250, x + 210, y - 170); ctx.quadraticCurveTo(x + 260, y - 80, x + 300, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.fillRect(x + 90, y - 280, 60, 44); ctx.strokeRect(x + 90, y - 280, 60, 44);
      ctx.fillStyle = "#c0392b"; ctx.fillRect(x + 90, y - 268, 60, 6); ctx.fillRect(x + 90, y - 252, 60, 6);
      ctx.fillStyle = "#f4d35e"; ctx.beginPath(); ctx.moveTo(x + 104, y - 280); ctx.lineTo(x + 120, y - 312); ctx.lineTo(x + 136, y - 280); ctx.fill(); ctx.stroke();
      ctx.font = `700 15px ${HEAD}`; ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.fillText("Trichy Rock Fort", x + 120, y - 40);
      palm(x - 120, night); palm(x + 380, night);
    } else if (l.type === "college") {
      const w = l.w, top = y - 330;
      ctx.fillStyle = mix("#c0503a", "#5a2a2a", night * 0.6); ctx.fillRect(x, top + 60, w, 270); ctx.strokeRect(x, top + 60, w, 270);
      ctx.fillStyle = "#f2e8d5"; ctx.beginPath(); ctx.moveTo(x - 20, top + 64); ctx.lineTo(x + w / 2, top - 10); ctx.lineTo(x + w + 20, top + 64); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 6; i++) { ctx.fillStyle = "#f2e8d5"; ctx.fillRect(x + 40 + i * (w - 100) / 5, top + 150, 20, 180); ctx.strokeRect(x + 40 + i * (w - 100) / 5, top + 150, 20, 180); }
      ctx.fillStyle = "#ffe9a8"; for (let i = 0; i < 5; i++) { ctx.fillRect(x + 70 + i * (w - 100) / 5, top + 175, 46, 60); ctx.strokeRect(x + 70 + i * (w - 100) / 5, top + 175, 46, 60); }
      rr(x + 40, top + 82, w - 80, 46, 8); ctx.fillStyle = "#1d3557"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = `700 20px ${HEAD}`; ctx.textAlign = "center"; ctx.fillText(R.education.school.split(",")[0].toUpperCase(), x + w / 2, top + 112);
      // grad cap
      ctx.save(); ctx.translate(x + w / 2, top + 20); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(0, -16); ctx.lineTo(40, 0); ctx.lineTo(0, 16); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#ffcc00"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, 10); ctx.lineTo(30, 26); ctx.stroke(); ctx.restore();
    } else if (l.type === "office") {
      const w = l.w;
      // skyline behind
      for (let i = 0; i < 9; i++) { const bw = 90 + (i * 37) % 60, bh = 160 + (i * 83) % 200, bx = x - 500 + i * 230; ctx.fillStyle = mix("#6b5b95", "#2a2440", night * 0.7); ctx.fillRect(bx, y - bh, bw, bh); ctx.fillStyle = "rgba(255,230,150,.7)"; for (let r = 0; r < bh / 34 - 1; r++) for (let c = 0; c < bw / 30 - 1; c++) if ((r + c + i) % 3) ctx.fillRect(bx + 12 + c * 30, y - bh + 14 + r * 34, 14, 18); }
      // factory chimneys
      [x + w + 80, x + w + 160].forEach((cx, i) => { ctx.fillStyle = "#7f8c8d"; ctx.fillRect(cx, y - 300 + i * 40, 36, 300 - i * 40); ctx.strokeRect(cx, y - 300 + i * 40, 36, 300 - i * 40); ctx.fillStyle = "rgba(230,230,240,.7)"; ctx.beginPath(); ctx.arc(cx + 18 + Math.sin(time) * 6, y - 330 + i * 40 - (time * 20 % 30), 18, 0, 7); ctx.fill(); });
      ctx.fillStyle = "#ecf0f1"; ctx.fillRect(x, y - 380, w, 380); ctx.strokeRect(x, y - 380, w, 380);
      ctx.fillStyle = "#8ecae6"; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { ctx.fillRect(x + 30 + c * 80, y - 220 + r * 50, 56, 34); }
      rr(x + w / 2 - 110, y - 360, 220, 120, 10); ctx.fillStyle = "#fff"; ctx.fill(); ctx.stroke();
      const lg = IMG[l.logo]; if (lg) { const s = Math.min(200 / lg.width, 104 / lg.height); ctx.drawImage(lg, x + w / 2 - lg.width * s / 2, y - 352, lg.width * s, lg.height * s); }
      ctx.fillStyle = "#2c3e50"; ctx.fillRect(x + w / 2 - 40, y - 70, 80, 70);
    } else if (l.type === "flag") {
      ctx.fillStyle = "#555"; ctx.fillRect(x, y - 120, 6, 120);
      ctx.fillStyle = "#43b047"; ctx.beginPath(); ctx.moveTo(x + 6, y - 120); ctx.lineTo(x + 56, y - 104); ctx.lineTo(x + 6, y - 88); ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = `700 14px ${HEAD}`; ctx.textAlign = "center"; ctx.fillText(l.n, x + 24, y - 99);
    } else if (l.type === "chest") {
      ctx.fillStyle = "#8b5a2b"; rr(x - 40, y - 46, 80, 46, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#a0692f"; ctx.beginPath(); ctx.ellipse(x, y - 46, 40, 16, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffcc00"; ctx.fillRect(x - 6, y - 40, 12, 14); ctx.globalAlpha = 0.5 + Math.sin(time * 3 + x) * 0.3; ctx.beginPath(); ctx.arc(x, y - 60, 22, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    } else if (l.type === "castle") {
      ctx.fillStyle = mix("#c9a27a", "#4a3a4a", night * 0.6); ctx.fillRect(x, y - 260, 420, 260); ctx.strokeRect(x, y - 260, 420, 260);
      for (let i = 0; i < 7; i++) { ctx.fillRect(x + i * 64, y - 290, 36, 30); ctx.strokeRect(x + i * 64, y - 290, 36, 30); }
      ctx.fillRect(x + 140, y - 400, 140, 140); ctx.strokeRect(x + 140, y - 400, 140, 140);
      for (let i = 0; i < 3; i++) { ctx.fillRect(x + 140 + i * 52, y - 426, 36, 26); ctx.strokeRect(x + 140 + i * 52, y - 426, 36, 26); }
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(x + 210, y - 80, 50, Math.PI, 0); ctx.lineTo(x + 260, y); ctx.lineTo(x + 160, y); ctx.fill();
      ctx.fillStyle = "#ffe08a"; ctx.fillRect(x + 190, y - 360, 40, 50); ctx.fillRect(x + 50, y - 190, 40, 50); ctx.fillRect(x + 330, y - 190, 40, 50);
      ctx.fillStyle = "#fff"; ctx.font = `700 22px ${HEAD}`; ctx.textAlign = "center"; ctx.fillText("THANK YOU FOR PLAYING!", x + 210, y - 450);
    }
  }
  function palm(x, night) {
    const y = GROUND;
    ctx.strokeStyle = mix("#8b5a2b", "#3a2a20", night * 0.6); ctx.lineWidth = 14; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 20, y - 120, x - 10, y - 230); ctx.stroke(); ctx.lineCap = "butt";
    ctx.fillStyle = mix("#2fae5a", "#1a4a3a", night * 0.7); ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(time + i) * 0.04; ctx.save(); ctx.translate(x - 10, y - 230); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(55, 0, 60, 13, 0.25, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = "#6b4226"; ctx.beginPath(); ctx.arc(x - 18, y - 222, 9, 0, 7); ctx.arc(x - 2, y - 220, 9, 0, 7); ctx.fill();
  }

  // ---------- loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    requestAnimationFrame(frame);
  }

  Promise.all([...loads, document.fonts ? document.fonts.ready : Promise.resolve()]).then(() => {
    build(); buildMenu();
    camX = hero.x - VW * 0.35;
    requestAnimationFrame((t) => { last = t; frame(t); });
  });
})();
