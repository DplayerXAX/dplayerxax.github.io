// Visitors leave a trace: the pointer draws a fading line, and a click on empty space
// leaves an ink mark that stays (saved in this browser), so the page remembers who was here.

const KEY = "ykh-marks-v1";
const MAX_MARKS = 240;

export function createTrace(canvas, { onMark } = {}) {
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let marks = [];
  try { marks = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (_) { marks = []; }
  const trail = [];

  function resize() {
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
  }
  addEventListener("resize", resize);
  resize();

  addEventListener("pointermove", (e) => {
    trail.push({ x: e.clientX, y: e.clientY + scrollY, t: performance.now() });
    if (trail.length > 80) trail.shift();
  }, { passive: true });

  addEventListener("click", (e) => {
    if (e.target.closest("a, button, canvas, video, img, dialog, .card, input, figure, h1, h2, h3, p, dd, dt, li")) return;
    const m = {
      x: e.clientX / innerWidth, // relative x so marks survive a resize
      y: e.clientY + scrollY,
      r: 3 + Math.random() * 4,
      s: Math.floor(Math.random() * 1e6),
      t: Date.now(),
    };
    marks.push(m);
    if (marks.length > MAX_MARKS) marks.shift();
    try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch (_) {}
    onMark && onMark(marks.length, e.clientX, e.clientY);
  });

  // Irregular ink blot from a seed
  function blot(x, y, r, seed, age) {
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    ctx.beginPath();
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * (0.75 + rnd() * 0.5);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    // A couple of splatter drops
    for (let k = 0; k < 3; k++) {
      const a = rnd() * Math.PI * 2, d = r * (1.6 + rnd() * 1.6);
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.18 * (0.5 + rnd()), 0, 7);
      ctx.fill();
    }
  }

  (function frame() {
    requestAnimationFrame(frame);
    const now = performance.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);

    // Ink marks, placed in document space
    ctx.fillStyle = "#002fa7";
    for (const m of marks) {
      const y = m.y - scrollY;
      if (y < -40 || y > innerHeight + 40) continue;
      blot(m.x * innerWidth, y, m.r, m.s, 0);
    }

    // Pointer trail, fading over 0.9 s
    const live = trail.filter((p) => now - p.t < 900);
    trail.length = 0;
    trail.push(...live);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 1; i < live.length; i++) {
      const a = 1 - (now - live[i].t) / 900;
      ctx.strokeStyle = `rgba(60, 110, 255, ${a * 0.9})`;
      ctx.lineWidth = 1 + a * 1.5;
      ctx.beginPath();
      ctx.moveTo(live[i - 1].x, live[i - 1].y - scrollY);
      ctx.lineTo(live[i].x, live[i].y - scrollY);
      ctx.stroke();
    }
  })();

  return { count: () => marks.length, clear() { marks = []; try { localStorage.removeItem(KEY); } catch (_) {} } };
}
