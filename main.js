import { PROJECTS, MORE_GAMES } from "./data.js?v=12";
import { createSky } from "./sky.js?v=12";
import { createCreature } from "./creature.js?v=12";
import { createTrace } from "./trace.js?v=12";
import { initShaderLab } from "./shaderlab.js?v=12";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const DPR = Math.min(devicePixelRatio || 1, 2);

/* ================= Media loader ================= */
// Tries <base>.mp4, .webp, .jpg, .png. Falls back to a labeled placeholder.

const EXTS = ["mp4", "webp", "jpg", "png"];

function tryVideo(src) {
  return new Promise((res, rej) => {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, autoplay: true, preload: "metadata" });
    v.onloadeddata = () => res(v);
    v.onerror = rej;
    v.src = src;
  });
}
function tryImage(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.decoding = "async";
    i.src = src;
  });
}

async function loadMedia(el, base, label) {
  el.querySelectorAll("img, video").forEach((n) => n.remove());
  el.classList.remove("placeholder");
  for (const ext of EXTS) {
    try {
      const node = await (ext === "mp4" ? tryVideo(`${base}.${ext}`) : tryImage(`${base}.${ext}`));
      node.alt = "";
      el.appendChild(node);
      if (node.play) node.play().catch(() => {});
      return true;
    } catch (_) { /* try next */ }
  }
  el.classList.add("placeholder");
  el.dataset.label = label || base.split("/").pop();
  return false;
}

// Remote cover first (itch.io), then local media
async function loadCover(el, p, label) {
  if (p.cover) {
    try {
      const img = await tryImage(p.cover);
      el.querySelectorAll("img, video").forEach((n) => n.remove());
      el.classList.remove("placeholder");
      img.alt = "";
      el.appendChild(img);
      return true;
    } catch (_) { /* fall through */ }
  }
  return loadMedia(el, p.media, label);
}

document.querySelectorAll(".media[data-media]").forEach((el) => loadMedia(el, el.dataset.media, el.dataset.label));

/* ================= Audio ================= */

const audio = {
  ctx: null, out: null, enabled: false,
  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.out = this.ctx.createGain();
    this.out.gain.value = 0.22;
    this.out.connect(this.ctx.createDynamicsCompressor()).connect(this.ctx.destination);
  },
  // Sum of exponentially decaying partials
  strike(f0, modes, strength = 1, when = 0) {
    if (!this.enabled) return;
    const t = this.ctx.currentTime + when;
    for (const m of modes) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.frequency.value = f0 * m.f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(m.a * 0.5 * strength, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4 / m.d);
      o.connect(g).connect(this.out);
      o.start(t);
      o.stop(t + 2.5 / m.d);
    }
  },
};

// Free-bar modes: frequency ratio, amplitude, damping
const MODES = [
  { f: 1.0, d: 1.1, a: 1.0 },
  { f: 2.756, d: 1.8, a: 0.6 },
  { f: 5.404, d: 2.8, a: 0.4 },
  { f: 8.933, d: 4.2, a: 0.25 },
];
const BELL = [{ f: 1, d: 2.2, a: 0.8 }, { f: 2, d: 3, a: 0.25 }, { f: 3.01, d: 4, a: 0.12 }];

// Background music: quiet, looping, only while sound is on
const music = new Audio("assets/audio/mining-island.mp3");
music.loop = true;
music.volume = 0.12;

const soundBtn = document.getElementById("sound-toggle");
soundBtn.addEventListener("click", () => {
  audio.init();
  audio.enabled = !audio.enabled;
  if (audio.ctx.state === "suspended") audio.ctx.resume();
  soundBtn.textContent = audio.enabled ? "Sound on" : "Sound off";
  if (audio.enabled) music.play().catch(() => {}); else music.pause();
  soundBtn.setAttribute("aria-pressed", String(audio.enabled));
});

/* ================= Hero: GeoWorld sky ================= */

// ManifoldSkybox now lives in the shader grid; click toggles combat, hold for victory
const IDLE_ARP = [261.63, 329.63, 392.0, 523.25];
const COMBAT_ARP = [220.0, 207.65, 174.61, 146.83];
const VICTORY_ARP = [392.0, 493.88, 587.33, 783.99, 987.77];
createSky(document.getElementById("sky"), {
  onToggle(combat) { (combat ? COMBAT_ARP : IDLE_ARP).forEach((f, i) => audio.strike(f, BELL, 0.5, i * 0.09)); },
  onVictory() { VICTORY_ARP.forEach((f, i) => audio.strike(f, BELL, 0.45, i * 0.11)); },
});

/* ================= The creature ================= */

const bubble = document.getElementById("bubble");
let bubbleTimer = 0, creature = null;
function say(text, ms = 1800) {
  bubble.textContent = text;
  bubble.classList.add("on");
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => bubble.classList.remove("on"), ms);
}
creature = createCreature(document.getElementById("world"), {
  say,
  onPoke(height) {
    // It sings a little when touched: higher where you poke higher
    const f = 220 * Math.pow(2, (height + 1) * 0.75);
    audio.strike(f, MODES, 0.7);
    say(["hey!", "ow", "hehe", "again?", "boing", "that tickles", "!!"][Math.floor(Math.random() * 7)], 1200);
  },
});
(function followBubble() {
  requestAnimationFrame(followBubble);
  const p = creature.headScreen();
  bubble.style.left = `${p.x}px`;
  bubble.style.top = `${p.y}px`;
})();

// First words depend on the visitor's own clock and how often they've come
let visits = 1;
try { visits = Number(localStorage.getItem("ykh-visits") || 0) + 1; localStorage.setItem("ykh-visits", visits); } catch (_) {}
const hour = new Date().getHours();
const hello = hour < 5 ? "it's late. hi." : hour < 12 ? "good morning :)" : hour < 18 ? "oh, hi!" : "good evening.";
setTimeout(() => say(visits > 1 ? `you're back! visit #${visits}` : hello, 2600), 900);

/* ================= Visitor traces ================= */

const visitNote = document.getElementById("visit-note");
const trace = createTrace(document.getElementById("trace"), {
  onMark(n, x, y) {
    creature.glance(x, y);
    audio.strike(660 + Math.random() * 300, BELL, 0.15);
    if (n === 1) say("you left a mark. it'll stay.", 2200);
    else if (n % 10 === 0) say(`Now you have ${n} marks on the web.`, 2200);
    updateNote();
  },
});
function updateNote() {
  const n = trace.count();
  visitNote.textContent = `Visit #${visits}` + (n ? ` · you've left ${n} mark${n > 1 ? "s" : ""} on this page` : "");
}
updateNote();
document.getElementById("clear-marks").addEventListener("click", () => { trace.clear(); updateNote(); say("clean again", 1400); });

initShaderLab();

// Videos in the shader grid play only while on screen
document.querySelectorAll(".lazy-video").forEach((v) => {
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); }
    else v.pause();
  }, { threshold: 0.25 }).observe(v);
});

/* ================= The Hand ================= */

(function hand() {
  const root = document.getElementById("hand-cards");
  const pad = (n) => String(n).padStart(2, "0");
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

  root.innerHTML = PROJECTS.map((p, i) => `
    <button class="card down" data-i="${i}" style="z-index:${i + 1}" aria-label="${p.title}: open details">
      <span class="card-inner">
        <span class="face">
          <span class="face-top"><span class="no">${pad(i + 1)}</span><span class="yr">${p.year}</span></span>
          <span class="window media" data-media="${p.media}"></span>
          <span class="face-title"><span class="ct">${p.title}</span><span class="kind">${p.kind}</span></span>
        </span>
        <span class="back"></span>
      </span>
    </button>`).join("");

  root.querySelectorAll(".window").forEach((el, i) => loadCover(el, PROJECTS[i]));

  const cards = [...root.querySelectorAll(".card")];
  let dealt = false;
  function layout() {
    const n = cards.length, w = root.clientWidth;
    const reach = Math.min(w * 0.36, 500);
    cards.forEach((c, i) => {
      const t = n > 1 ? i / (n - 1) - 0.5 : 0;
      c.style.setProperty("--x", dealt ? `${t * 2 * reach}px` : "0px");
      c.style.setProperty("--y", dealt ? `${t * t * 150}px` : "70px");
      c.style.setProperty("--r", dealt ? `${t * Math.min(44, 6 * n)}deg` : `${(i - n / 2) * 1.5}deg`);
      c.style.setProperty("--delay", dealt ? `${i * 0.06}s` : "0s");
      c.style.setProperty("--flip-delay", `${0.45 + i * 0.08}s`);
    });
  }
  layout();
  addEventListener("resize", layout);
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    dealt = true;
    layout();
    cards.forEach((c, i) => {
      c.classList.remove("down");
      setTimeout(() => audio.strike(523.25 * (1 + i * 0.06), BELL, 0.12), 450 + i * 80);
    });
    obs.disconnect();
  }, { threshold: 0.3 }).observe(root);

  // Detail dialog
  const dlg = document.getElementById("card-dialog");
  const $ = (id) => document.getElementById(id);
  root.addEventListener("click", (e) => {
    const c = e.target.closest(".card");
    if (!c) return;
    const p = PROJECTS[+c.dataset.i];
    $("d-kind").textContent = p.kind;
    $("d-title").textContent = p.title;
    $("d-summary").textContent = p.summary;
    $("d-roles").textContent = p.roles.join(" · ");
    $("d-tools").textContent = p.tools.join(" · ");
    $("d-year").textContent = p.year;
    $("d-links").innerHTML = "";
    p.links.forEach((l) => {
      const a = document.createElement("a");
      a.href = l.href; a.target = "_blank"; a.rel = "noopener"; a.textContent = l.label;
      $("d-links").appendChild(a);
    });
    loadCover(dlg.querySelector(".dialog-media"), p, `${p.media.split("/").pop()} · clip or screenshot`);
    dlg.showModal();
    say(["good choice", "ooh, that one", "I like this one"][Math.floor(Math.random() * 3)], 1600);
    audio.strike(392, MODES, 0.35);
  });
  dlg.querySelector(".close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => dlg.querySelectorAll("video").forEach((v) => v.pause()));

  document.getElementById("more-games").innerHTML = MORE_GAMES.map((g) =>
    `<li><a href="${g.href}" target="_blank" rel="noopener"><img src="${g.img}" alt="" loading="lazy" /><span>${g.title}</span><small>${g.note}</small></a></li>`).join("");
})();

/* ================= Research: modal synthesis figure ================= */

(function modalFigure() {
  const cv = document.getElementById("modal");
  const ctx = cv.getContext("2d");
  const C = { bg: "#151515", grid: "rgba(243,242,238,0.06)", gold: "#f3f2ee", cream: "#3c6eff", dim: "#9a9a95" };
  let strikeT = -10, strikeX = 0.5, visible = false;
  const t0 = performance.now();

  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(cv);
  cv.addEventListener("click", (e) => {
    const r = cv.getBoundingClientRect();
    strikeX = Math.min(0.95, Math.max(0.05, (e.clientX - r.left) / r.width));
    strikeT = (performance.now() - t0) / 1000;
    audio.strike(261.63, MODES.map((m, k) => ({ ...m, a: m.a * Math.abs(Math.sin((k + 1) * Math.PI * strikeX)) })), 1);
    creature && creature.poke(0.8);
  });

  function size() {
    const r = cv.getBoundingClientRect();
    cv.width = Math.max(1, r.width * DPR);
    cv.height = Math.max(1, r.height * DPR);
  }
  new ResizeObserver(size).observe(cv);

  function draw() {
    requestAnimationFrame(draw);
    if (!visible) return;
    const now = (performance.now() - t0) / 1000;
    if (now - strikeT > 3.4 && !reducedMotion) { strikeT = now; strikeX = 0.2 + Math.random() * 0.6; }
    const age = now - strikeT;
    const W = cv.width, H = cv.height, d = DPR;
    // Strike position decides how strongly each mode is excited
    const amps = MODES.map((m, k) => m.a * Math.abs(Math.sin((k + 1) * Math.PI * strikeX)) * Math.exp(-m.d * age));

    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 28 * d) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 28 * d) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const pad = W * 0.09, len = W - pad * 2;
    ctx.font = `500 ${11 * d}px "IBM Plex Mono", monospace`;

    const barY = H * 0.28;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const u = i / 140;
      let y = 0;
      MODES.forEach((m, k) => (y += amps[k] * Math.sin((k + 1) * Math.PI * u) * Math.sin(2 * Math.PI * m.f * 2.2 * age)));
      const px = pad + u * len, py = barY + y * H * 0.09;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = C.gold; ctx.lineWidth = 1.5 * d; ctx.stroke();
    if (age < 0.5) {
      ctx.fillStyle = C.cream;
      ctx.beginPath(); ctx.arc(pad + strikeX * len, barY - 18 * d, 4 * d * (1 - age * 1.6), 0, 7); ctx.fill();
    }

    const bw = len / MODES.length, baseY = H * 0.64;
    MODES.forEach((m, k) => {
      const bh = amps[k] * H * 0.2, bx = pad + k * bw + bw * 0.28;
      ctx.fillStyle = C.cream; ctx.fillRect(bx, baseY - bh, bw * 0.44, bh);
      ctx.fillStyle = C.dim; ctx.fillText(`MODE ${k + 1}  ×${m.f.toFixed(2)}`, bx - bw * 0.08, baseY + 18 * d);
    });

    const wy = H * 0.84;
    ctx.beginPath();
    for (let i = 0; i <= 420; i++) {
      const tt = (i / 420) * 1.3;
      let s = 0;
      if (tt <= age) MODES.forEach((m, k) => (s += m.a * Math.abs(Math.sin((k + 1) * Math.PI * strikeX)) * Math.exp(-m.d * tt) * Math.sin(2 * Math.PI * m.f * 9 * tt)));
      const px = pad + (i / 420) * len, py = wy - s * H * 0.05;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = C.gold; ctx.lineWidth = 1.4 * d; ctx.stroke();
    ctx.fillStyle = C.dim;
    ctx.fillText("s(t) = Σ aᵢ e^(−dᵢt) sin(2πfᵢt)", pad, H - 14 * d);
  }
  draw();
})();

/* ================= Experience: photos follow the pointer ================= */

(function experiencePhotos() {
  const float = document.querySelector(".xp-float");
  if (!float) return;
  const pos = { x: 0, y: 0, tx: 0, ty: 0 };
  let cycle = 0, timer = 0;
  document.querySelectorAll(".xp li[data-imgs]").forEach((li) => {
    const imgs = li.dataset.imgs.split(" ");
    // Inline thumbnails for touch screens
    const strip = document.createElement("div");
    strip.className = "xp-thumbs";
    strip.innerHTML = imgs.map((s) => `<img src="${s}" alt="" loading="lazy" />`).join("");
    li.querySelector("div").appendChild(strip);
    li.addEventListener("pointerenter", (e) => {
      pos.x = pos.tx = e.clientX; pos.y = pos.ty = e.clientY;
      cycle = 0;
      float.style.backgroundImage = `url(${imgs[0]})`;
      float.classList.add("on");
      clearInterval(timer);
      if (imgs.length > 1) timer = setInterval(() => { cycle = (cycle + 1) % imgs.length; float.style.backgroundImage = `url(${imgs[cycle]})`; }, 1400);
    });
    li.addEventListener("pointerleave", () => { float.classList.remove("on"); clearInterval(timer); });
  });
  addEventListener("pointermove", (e) => { pos.tx = e.clientX; pos.ty = e.clientY; }, { passive: true });
  (function loop() {
    requestAnimationFrame(loop);
    const dx = pos.tx - pos.x;
    pos.x += dx * 0.12; pos.y += (pos.ty - pos.y) * 0.12;
    float.style.transform = `translate(${pos.x + 24}px, ${pos.y - 110}px) rotate(${Math.max(-12, Math.min(12, dx * 0.08))}deg)`;
  })();
})();

/* ================= Scroll reveal ================= */

const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: 0.12 });
document.querySelectorAll(".about > *, .section-head, .research > *, .xp li, .toolkit, .contact-title, .shader-tile").forEach((el) => {
  el.classList.add("reveal");
  io.observe(el);
});
