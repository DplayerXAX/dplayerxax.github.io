// WebGL port of GeoWorld's TitleConstructivist.shader: paper, drifting ink grid,
// a sweeping signal-red band, gold stripes and scattered ink / blue blocks.
// The cursor tilts and parallaxes the field, as _Mouse did in the title screen.

const VS = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FS = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
const vec3 PAPER = vec3(0.949, 0.937, 0.902);
const vec3 INK = vec3(0.086, 0.086, 0.086);
const vec3 SIGNAL = vec3(0.886, 0.141, 0.106);
const vec3 GOLD = vec3(0.910, 0.698, 0.227);
const vec3 BLUE = vec3(0.169, 0.424, 0.690);
const float SPEED = 1.0, DENSITY = 14.0;

vec2 rot(vec2 p, float a) { float s = sin(a), c = cos(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

void main() {
  float t = uTime * SPEED;
  vec2 uv = gl_FragCoord.xy / uRes - 0.5;
  uv.x *= uRes.x / max(1.0, uRes.y);

  vec2 m = uMouse - 0.5;
  float ang = 0.15 + t * 0.03 + m.x * 0.25;
  vec2 p = rot(uv + m * 0.10, ang);

  vec3 col = PAPER;

  // Thin drifting grid (ink)
  vec2 g = abs(fract(p * DENSITY + vec2(t * 0.05, -t * 0.04)) - 0.5);
  float grid = smoothstep(0.47, 0.5, max(g.x, g.y));
  col = mix(col, INK, grid * 0.12);

  // Big diagonal signal band sweeping across
  float band = sin((p.x * 2.2 + p.y * 0.6) * 3.14159 + t * 0.6);
  col = mix(col, SIGNAL, smoothstep(0.86, 0.93, band));

  // Gold stripes on a second angle
  vec2 q = rot(uv, -0.6 + m.y * 0.2);
  float gold = fract(q.x * 6.0 - t * 0.15);
  col = mix(col, GOLD, step(0.92, gold) * 0.9);

  // Scattered ink / blue rectangles
  vec2 cp = p * 5.0 + vec2(t * 0.02, 0.0);
  float h = hash(floor(cp));
  vec2 f = fract(cp);
  float box = step(0.15, f.x) * step(f.x, 0.5) * step(0.55, f.y) * step(f.y, 0.85);
  float blueSel = step(0.93, h);
  float inkSel = clamp(step(0.86, h) - blueSel, 0.0, 1.0);
  col = mix(col, BLUE, box * blueSel * 0.85);
  col = mix(col, INK, box * inkSel * 0.5);

  gl_FragColor = vec4(col, 1.0);
}`;

export function createPoster(canvas) {
  const gl = canvas.getContext("webgl", { antialias: true });
  if (!gl) return;
  const mk = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, mk(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FS));
  gl.bindAttribLocation(prog, 0, "p");
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const uRes = gl.getUniformLocation(prog, "uRes");
  const uTime = gl.getUniformLocation(prog, "uTime");
  const uMouse = gl.getUniformLocation(prog, "uMouse");

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const dpr = Math.min(devicePixelRatio || 1, 2);
  new ResizeObserver(() => {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
  }).observe(canvas);

  const mouse = { x: 0.5, y: 0.5, sx: 0.5, sy: 0.5 };
  addEventListener("pointermove", (e) => {
    mouse.x = e.clientX / innerWidth;
    mouse.y = 1 - e.clientY / innerHeight;
  });

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t0 = performance.now();
  (function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    mouse.sx += (mouse.x - mouse.sx) * 0.06;
    mouse.sy += (mouse.y - mouse.sy) * 0.06;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, reduced ? 6 : (performance.now() - t0) / 1000);
    gl.uniform2f(uMouse, mouse.sx, mouse.sy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  })();
}
