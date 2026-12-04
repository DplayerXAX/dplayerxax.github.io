import { PROJECTS, MORE_GAMES } from "./data.js";
import { createSky } from "./sky.js";
import { initShaderLab } from "./shaderlab.js";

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

const soundBtn = document.getElementById("sound-toggle");
soundBtn.addEventListener("click", () => {
  audio.init();
  audio.enabled = !audio.enabled;
  if (audio.ctx.state === "suspended") audio.ctx.resume();
  soundBtn.textContent = audio.enabled ? "Sound on" : "Sound off";
  soundBtn.setAttribute("aria-pressed", String(audio.enabled));
});

/* ================= Hero: GeoWorld sky ================= */

// Short arpeggios in the spirit of GeoWorld's block arpeggiator
const skyState = document.getElementById("sky-state");
const IDLE_ARP = [261.63, 329.63, 392.0, 523.25];
const COMBAT_ARP = [220.0, 207.65, 174.61, 146.83];
const VICTORY_ARP = [392.0, 493.88, 587.33, 783.99, 987.77];
createSky(document.getElementById("sky"), {
  onToggle(combat) {
    skyState.textContent = combat ? "Combat · Click for idle · Hold for victory" : "Idle · Click for combat · Hold for victory";
    (combat ? COMBAT_ARP : IDLE_ARP).forEach((f, i) => audio.strike(f, BELL, 0.5, i * 0.09));
  },
  onVictory() {
    VICTORY_ARP.forEach((f, i) => audio.strike(f, BELL, 0.45, i * 0.11));
  },
});

initShaderLab();

// Play the WaterCave recording only while it is on screen
const caveVideo = document.querySelector('[data-shader="watercave"] video');
new IntersectionObserver(([e]) => {
  if (e.isIntersecting) { caveVideo.preload = "auto"; caveVideo.play().catch(() => {}); }
  else caveVideo.pause();
}, { threshold: 0.25 }).observe(caveVideo);

/* ================= The Hand ================= */

(function hand() {
  const root = document.getElementById("hand-cards");
  const pad = (n) => String(n).padStart(2, "0");

  root.innerHTML = PROJECTS.map((p, i) => `
    <button class="card down" data-i="${i}" style="z-index:${i + 1}" aria-label="${p.title}: open details">
      <span class="card-inner">
        <span class="face">
          <span class="face-top"><span>No. ${pad(i + 1)}</span><span class="suit">${p.suit}</span></span>
          <span class="window media" data-media="${p.media}"></span>
          <span class="face-title"><span class="ct">${p.title}</span><span class="kind">${p.kind}</span></span>
        </span>
        <span class="back"></span>
      </span>
    </button>`).join("");

  root.querySelectorAll(".window").forEach((el) => loadMedia(el, el.dataset.media));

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
    loadMedia(dlg.querySelector(".dialog-media"), p.media, `${p.media.split("/").pop()} · clip or screenshot`);
    dlg.showModal();
    audio.strike(392, MODES, 0.35);
  });
  dlg.querySelector(".close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => dlg.querySelectorAll("video").forEach((v) => v.pause()));

  document.getElementById("more-games").innerHTML = MORE_GAMES.map((g) =>
    `<li><a href="${g.href}" target="_blank" rel="noopener">${g.title}<small>${g.note}</small></a></li>`).join("");
})();

/* ================= Research: modal synthesis figure ================= */

(function modalFigure() {
  const cv = document.getElementById("modal");
  const ctx = cv.getContext("2d");
  const C = { bg: "#1f2123", grid: "#2b2d2f", gold: "#e6d477", cream: "#fbf6da", dim: "#b5a866" };
  let strikeT = -10, strikeX = 0.5, visible = false;
  const t0 = performance.now();

  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(cv);
  cv.addEventListener("click", (e) => {
    const r = cv.getBoundingClientRect();
    strikeX = Math.min(0.95, Math.max(0.05, (e.clientX - r.left) / r.width));
    strikeT = (performance.now() - t0) / 1000;
    audio.strike(261.63, MODES.map((m, k) => ({ ...m, a: m.a * Math.abs(Math.sin((k + 1) * Math.PI * strikeX)) })), 1);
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
    ctx.font = `600 ${11 * d}px "Josefin Sans", sans-serif`;

    const barY = H * 0.28;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const u = i / 140;
      let y = 0;
      MODES.forEach((m, k) => (y += amps[k] * Math.sin((k + 1) * Math.PI * u) * Math.sin(2 * Math.PI * m.f * 2.2 * age)));
      const px = pad + u * len, py = barY + y * H * 0.09;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = C.gold; ctx.lineWidth = 3 * d; ctx.stroke();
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

/* ================= Scroll reveal ================= */

const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: 0.12 });
document.querySelectorAll(".dossier > *, .section-head, .shader-tile, .research > *, .masthead, .columns > *, .contact-plaque").forEach((el) => {
  el.classList.add("reveal");
  io.observe(el);
});
