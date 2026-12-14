// WebGL2 port of GeoWorld's ManifoldSkybox.shader.
// Kept: idle and combat states, beat ripple, and the level-clear topaz reaction
// (toned down: no glowing dispersion edges or star rays). Dropped: collapse, damage.
// Material values come from GeoWorld/Assets/Material/skybox/Material_skybox.mat.

const VS = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
out vec4 fragColor;

uniform vec2  uRes;
uniform float uTime, uYaw, uPitch, uFov;
uniform float uBeat, uClear, uCombat, uPitchGlow;

// Material_skybox.mat
const vec3  ZENITH      = vec3(0.6037736);
const vec3  HORIZON     = vec3(0.23064744, 0.5838717, 0.61635214);
const vec3  FOG_COL     = vec3(1.0, 0.9789118, 0.83333325);
const vec3  GRID_COL    = vec3(1.0);
const float GRID_SCALE  = 12.0;
const float GRID_THICK  = 0.03;
const float FOG_START   = 0.94;
const float FOG_DENSITY = 3.5;
const float FOG_STRENGTH= 1.0;
const float HORIZON_SHARP = 1.0;
const float TIME_SPEED  = 0.2;
const float MUSIC       = 0.5;
const float COLOR_SHIFT = 0.9909666;
const float TYPE_HUE    = 0.120000355;
const float HUE_RANGE   = 1.0;

float Hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float Noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  float n000 = Hash3(i), n100 = Hash3(i + vec3(1,0,0));
  float n010 = Hash3(i + vec3(0,1,0)), n110 = Hash3(i + vec3(1,1,0));
  float n001 = Hash3(i + vec3(0,0,1)), n101 = Hash3(i + vec3(1,0,1));
  float n011 = Hash3(i + vec3(0,1,1)), n111 = Hash3(i + vec3(1,1,1));
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
             mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z);
}

float VoronoiEdge(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int x = -1; x <= 1; x++)
  for (int y = -1; y <= 1; y++)
  for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(x, y, z);
    vec3 c = i + g;
    vec3 o = vec3(Hash3(c), Hash3(c + 19.1), Hash3(c + 43.7));
    vec3 r = g + o - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; }
    else if (d < d2) { d2 = d; }
  }
  return sqrt(d2) - sqrt(d1);
}

float StainedGlassFog(vec3 p) {
  float n1 = floor(Noise(p) * 4.0) / 4.0;
  float n2 = floor(Noise(p * 2.0) * 4.0) / 4.0 * 0.5;
  float n3 = floor(Noise(p * 4.0) * 4.0) / 4.0 * 0.25;
  return clamp(n1 + n2 + n3, 0.0, 1.0);
}

float OrderedCellLayer(vec3 p) { return Hash3(floor(p)); }

vec3 StainedGlassPanel(vec3 p) {
  vec3 cellId = floor(p);
  float h1 = Hash3(cellId);
  float h2 = Hash3(cellId + vec3(7.3, 1.7, 4.1));
  float h3 = Hash3(cellId + vec3(0.9, 5.1, 8.6));
  float t = uTime * (0.15 + MUSIC * 0.55);
  float hue = (h1 - 0.5) * 0.5 + sin(t * 0.6 + h1 * 6.2832) * 0.10 + (TYPE_HUE - 0.5) * h2 * 0.6;
  float bri = (0.7 + h2 * 0.8 + sin(t * 0.9 + h2 * 6.2832) * 0.25) * (1.0 + uBeat * 0.55);
  float sat = clamp(h3 * 0.45 + sin(t * 0.5 + h3 * 6.2832) * 0.18, 0.0, 1.0);
  return vec3(hue, bri, sat);
}

vec3 SaturationBoost(vec3 col, float amount) {
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  return luma + (col - luma) * (1.0 + amount);
}

vec3 HsvShift(vec3 rgb, float shift) {
  float c = cos(shift * 6.2832), s = sin(shift * 6.2832);
  // Same literal order as the HLSL float3x3; rgb * m matches mul(m, rgb).
  mat3 m = mat3(
    0.299 + 0.701*c + 0.168*s, 0.587 - 0.587*c + 0.330*s, 0.114 - 0.114*c - 0.497*s,
    0.299 - 0.299*c - 0.328*s, 0.587 + 0.413*c + 0.035*s, 0.114 - 0.114*c + 0.292*s,
    0.299 - 0.300*c + 1.250*s, 0.587 - 0.588*c - 1.050*s, 0.114 + 0.886*c - 0.203*s);
  return clamp(rgb * m, 0.0, 1.0);
}

float SphericalGrid(vec3 dir, float scaleMul) {
  vec3 d = normalize(dir);
  float scale = GRID_SCALE * scaleMul;
  vec2 uvXY = d.xy * scale, uvXZ = d.xz * scale, uvYZ = d.yz * scale;
  vec2 gXY = abs(fract(uvXY - 0.5) - 0.5) / fwidth(uvXY);
  vec2 gXZ = abs(fract(uvXZ - 0.5) - 0.5) / fwidth(uvXZ);
  vec2 gYZ = abs(fract(uvYZ - 0.5) - 0.5) / fwidth(uvYZ);
  float lXY = 1.0 - min(min(gXY.x, gXY.y), 1.0 / GRID_THICK);
  float lXZ = 1.0 - min(min(gXZ.x, gXZ.y), 1.0 / GRID_THICK);
  float lYZ = 1.0 - min(min(gYZ.x, gYZ.y), 1.0 / GRID_THICK);
  vec3 w = pow(abs(d), vec3(6.0));
  w /= (w.x + w.y + w.z + 1e-5);
  return clamp(lXZ * w.y + lXY * w.z + lYZ * w.x, 0.0, 1.0);
}

float PerspectiveFloor(vec3 dir) {
  if (dir.y >= -0.005) return 0.0;
  float t = -1.0 / dir.y;
  vec2 uv = dir.xz * t * GRID_SCALE * 0.25;
  vec2 g = abs(fract(uv - 0.5) - 0.5) / fwidth(uv);
  float ln = 1.0 - min(min(g.x, g.y), 1.0 / GRID_THICK);
  return clamp(ln, 0.0, 1.0) * clamp(-dir.y * 4.0, 0.0, 1.0)
       * clamp(1.0 - exp(-t * 0.15), 0.0, 1.0) * exp(-t * 0.04);
}

float FloatingCubes(vec3 dir) {
  vec3 d = normalize(dir);
  float result = 0.0;
  for (int shell = 0; shell < 3; shell++) {
    float depth = 2.5 + float(shell) * 2.0;
    vec3 p = d * depth + vec3(0.3, 0.1, 0.7) * uTime * TIME_SPEED * 0.15;
    vec3 cellId = floor(p), cellPos = fract(p) - 0.5;
    float rnd = Hash3(cellId + vec3(float(shell), 0, 0));
    if (rnd < 0.74) continue;
    vec3 d3 = abs(cellPos) - (0.18 + rnd * 0.10);
    float sdf = length(max(d3, 0.0)) + min(max(d3.x, max(d3.y, d3.z)), 0.0);
    float edge = clamp(1.0 - abs(sdf) * 22.0, 0.0, 1.0);
    result = max(result, edge * (1.0 - float(shell) * 0.28) * 0.5);
  }
  return result;
}

float BeatRipple(vec3 dir, float pulse) {
  if (pulse < 0.01) return 0.0;
  float horiz = abs(dir.y);
  float wave = sin(horiz * 24.0 - uTime * 6.0) * 0.5 + 0.5;
  float band = smoothstep(0.0, 0.5, horiz) * (1.0 - smoothstep(0.4, 0.9, horiz));
  return wave * band * pulse;
}

float HorizonFog(vec3 dir) {
  float t = abs(normalize(dir).y);
  return clamp(exp(-FOG_DENSITY * max(0.0, t - FOG_START)), 0.0, 1.0);
}

void main() {
  // Camera ray
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 rd = normalize(vec3(uv * uFov, -1.0));
  float cp = cos(uPitch), sp = sin(uPitch), cy = cos(uYaw), sy = sin(uYaw);
  rd.yz = mat2(cp, sp, -sp, cp) * rd.yz;
  rd.xz = mat2(cy, -sy, sy, cy) * rd.xz;
  vec3 dir = normalize(rd);

  float cm = uCombat;
  float cr = uClear;

  // Combat: IFS fold, space fractures
  vec3 foldedDir = dir;
  {
    float rotSpeed = mix(0.0, 0.85, cm);
    for (int k = 0; k < 4; k++) {
      foldedDir = abs(foldedDir);
      if (foldedDir.x < foldedDir.y) foldedDir.xy = foldedDir.yx;
      if (foldedDir.x < foldedDir.z) foldedDir.xz = foldedDir.zx;
      float fk = float(k);
      float ang = uTime * rotSpeed * (0.11 + fk * 0.06) + fk * 0.7854;
      float fca = cos(ang), fsa = sin(ang);
      foldedDir.xy = vec2(fca * foldedDir.x - fsa * foldedDir.y, fsa * foldedDir.x + fca * foldedDir.y);
    }
    foldedDir = normalize(foldedDir);
  }
  vec3 sampleDir = normalize(mix(dir, foldedDir, cm * 0.65));

  // Victory: ordered octahedral kaleidoscope
  if (cr > 0.001) {
    vec3 od = dir;
    for (int ko = 0; ko < 4; ko++) {
      od = abs(od);
      if (od.x < od.y) od.xy = od.yx;
      if (od.x < od.z) od.xz = od.zx;
      if (od.y < od.z) od.yz = od.zy;
      const float a = 0.39269908;
      od.xy = vec2(cos(a) * od.x - sin(a) * od.y, sin(a) * od.x + cos(a) * od.y);
    }
    sampleDir = normalize(mix(sampleDir, normalize(od), cr));
  }

  float beat = uBeat;
  float intensity = 0.4 + MUSIC * 0.6 + cm * 0.15;
  float beatBoost = 1.0 + beat * mix(2.0, 2.5, cm);
  float gridScaleM = 1.0 + beat * 0.04 + cm * 0.08;

  // Base gradient: combat goes to deep indigo
  float up = dir.y * 0.5 + 0.5;
  float t = pow(clamp(up, 0.0, 1.0), 1.0 / HORIZON_SHARP);
  vec3 zen = mix(ZENITH, vec3(0.04, 0.01, 0.20), cm);
  vec3 hor = mix(HORIZON, vec3(0.02, 0.04, 0.22), cm);
  zen = mix(zen, vec3(0.34, 0.21, 0.08), cr * 0.6);
  hor = mix(hor, vec3(0.78, 0.61, 0.28), cr * 0.65);
  vec3 sky = mix(hor, zen * (1.0 + uPitchGlow * 3.5 * up), t);

  // Stained-glass fog
  float timeSpeed = TIME_SPEED * mix(1.0, 2.0, cm);
  vec3 p = sampleDir * 8.0 + uTime * timeSpeed;
  float fogLayer = mix(StainedGlassFog(p), OrderedCellLayer(p), cr);
  float fogStr = FOG_STRENGTH * mix(1.0, 1.25, cm);
  float fog = clamp(HorizonFog(dir) * (0.6 + fogLayer), 0.0, 1.0)
            * smoothstep(0.0, 0.6, 1.0 - up) * fogStr;
  fog *= 1.0 - cr * 0.35;

  vec3 fogCol = mix(FOG_COL, ZENITH, fogLayer);
  fogCol = mix(fogCol, vec3(0.06, 0.02, 0.35), cm * fogLayer * 0.7);
  vec3 panel = StainedGlassPanel(p);
  panel.x *= HUE_RANGE;
  panel.x = mix(panel.x, 0.105 + (panel.x - 0.5) * 0.10, cr);
  panel.y = clamp((panel.y - 0.5) * (1.0 + cr * 1.5) + 0.5 + cr * 0.04, 0.0, 1.0);
  float panelHue = ((COLOR_SHIFT + cm * 0.30) * HUE_RANGE + panel.x) * (1.0 - cr) + panel.x * cr;
  fogCol = HsvShift(fogCol, panelHue);
  fogCol = SaturationBoost(fogCol, panel.z + cm * 0.25 + cr * 0.12);
  fogCol *= panel.y * mix(1.0, 1.12, cm);
  sky = mix(fogCol, sky, 1.0 - fog);

  // Geometry
  float sphereGrid = SphericalGrid(dir, gridScaleM) * (1.0 - fog * 0.55);
  float floorGrid = PerspectiveFloor(dir);
  float cubes = FloatingCubes(dir) * (1.0 - fog * 0.4);
  float ripple = BeatRipple(dir, beat);

  // Combat: second grid at golden-ratio scale, slowly rotating (moire)
  float sphereGrid2 = 0.0;
  if (cm > 0.01) {
    float rotA = uTime * cm * 0.18;
    float gca = cos(rotA), gsa = sin(rotA);
    vec3 rotD = dir;
    rotD.xy = vec2(gca * rotD.x - gsa * rotD.y, gsa * rotD.x + gca * rotD.y);
    rotD.xz = vec2(gca * rotD.x - gsa * rotD.z, gsa * rotD.x + gca * rotD.z);
    sphereGrid2 = SphericalGrid(rotD, gridScaleM * 1.618) * (1.0 - fog * 0.6) * cm;
  }

  vec3 combatGridCol = mix(GRID_COL, vec3(0.08, 0.48, 0.58), cm * 0.55);
  combatGridCol = mix(combatGridCol, vec3(0.97, 0.88, 0.62), cr * 0.7);
  vec3 grid2Col = mix(combatGridCol, vec3(0.12, 0.35, 0.72), cm * 0.35);
  vec3 gridCol = combatGridCol * beatBoost * intensity;
  vec3 floorCol = gridCol * vec3(1.10, 1.00, 0.85);

  vec3 result = sky;
  result = mix(result, gridCol, sphereGrid * mix(0.55, 0.85, cm));
  result = mix(result, grid2Col * beatBoost * intensity, sphereGrid2 * 0.28);
  result = mix(result, floorCol, floorGrid * mix(0.85, 1.10, cm));
  result = mix(result, gridCol * 1.3, cubes * mix(0.40, 0.75, cm));

  // Combat: tilted orbit-trap rings (rift-tear lines)
  if (cm > 0.01) {
    float riftGlow = 0.0;
    for (int ri = 0; ri < 5; ri++) {
      float fri = float(ri);
      float rang = uTime * cm * (0.18 + fri * 0.11) + fri * 1.2566;
      float rca = cos(rang), rsa = sin(rang);
      vec3 r3 = dir;
      r3.xy = vec2(rca * r3.x - rsa * r3.y, rsa * r3.x + rca * r3.y);
      r3.xz = vec2(rca * r3.x - rsa * r3.z, rsa * r3.x + rca * r3.z);
      r3 = normalize(r3);
      float phi = asin(clamp(r3.y, -1.0, 1.0));
      float ringN = 2.0 + fri * 0.5;
      float ringD = abs(fract(phi * ringN / 3.14159 + 0.5) - 0.5) * 2.0;
      riftGlow += pow(max(0.0, 1.0 - ringD * 8.0), 3.0) * exp(-fri * 0.5);
    }
    riftGlow = clamp(riftGlow, 0.0, 1.0) * cm * (0.40 + beat * 0.30);
    result += vec3(0.50, 0.88, 1.00) * riftGlow * 0.30;
  }

  result = HsvShift(result, (COLOR_SHIFT + cm * 0.04) * HUE_RANGE * (1.0 - cr));

  // Combat comfort pass: cooler grey, slightly darker
  float luma = dot(result, vec3(0.299, 0.587, 0.114));
  result = mix(result, luma * vec3(0.80, 0.84, 0.98), cm * 0.45);
  result *= mix(1.0, 0.82, cm);

  // Victory: topaz ramp. Facet edges are darker amber cut lines (no green-gold glow),
  // and the zenith core is a soft warm light without star rays.
  if (cr > 0.001) {
    float crS = cr * cr * (3.0 - 2.0 * cr);
    float oluma = clamp((dot(result, vec3(0.299, 0.587, 0.114)) - 0.5) * 1.7 + 0.5, 0.0, 1.0);
    vec3 deep = vec3(0.48, 0.27, 0.07), body = vec3(0.92, 0.72, 0.28), spec = vec3(1.00, 0.97, 0.86);
    vec3 gemTone = oluma < 0.55 ? mix(deep, body, oluma / 0.55) : mix(body, spec, (oluma - 0.55) / 0.45);
    result = mix(result, mix(result, gemTone, 0.62), crS * 0.8);
    float edge = 1.0 - clamp(VoronoiEdge(sampleDir * 5.5) * 7.0, 0.0, 1.0);
    edge = pow(edge, 2.0) * crS * 0.3;
    result = mix(result, deep * 0.9, edge);
    float coreDot = clamp(dot(dir, vec3(0, 1, 0)), 0.0, 1.0);
    result += vec3(0.80, 0.66, 0.40) * pow(coreDot, 5.0) * 0.25 * crS;
  }

  fragColor = vec4(min(result, vec3(1.0)), 1.0);
}`;

export function createSky(canvas, { onToggle, onVictory } = {}) {
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl) return null;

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
  const U = {};
  ["uRes", "uTime", "uYaw", "uPitch", "uFov", "uBeat", "uClear", "uCombat", "uPitchGlow"].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // Render below device resolution; the sky is soft and the shader is heavy.
  const scale = Math.min(devicePixelRatio || 1, 1.5) * 0.75;
  function resize() {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  const state = { yaw: 0.0, pitch: 0.12, tYaw: 0.0, tPitch: 0.12, beat: 0.1, clear: 0, combat: 0, combatTarget: 0, holding: false, holdT: 0, victoryFired: false };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Look around with the pointer
  const host = canvas.parentElement;
  host.addEventListener("pointermove", (e) => {
    const r = host.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    state.tYaw = x * 0.4;
    state.tPitch = 0.12 - y * 0.3;
  });
  // Click: toggle idle / combat. Hold: victory.
  const HOLD_MS = 380;
  host.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button")) return;
    state.holding = true;
    state.holdT = performance.now();
  });
  addEventListener("pointerup", () => {
    if (!state.holding) return;
    state.holding = false;
    if (performance.now() - state.holdT < HOLD_MS) {
      state.combatTarget = state.combatTarget ? 0 : 1;
      onToggle && onToggle(state.combatTarget === 1);
    }
  });

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);

  const t0 = performance.now();
  let last = t0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible) return;
    const t = reduced ? 8 : (now - t0) / 1000;

    state.yaw += (state.tYaw - state.yaw) * 0.04;
    state.pitch += (state.tPitch - state.pitch) * 0.04;
    state.beat = Math.max(0.1, state.beat - dt * 1.4);
    const wantClear = state.holding && now - state.holdT > HOLD_MS ? 1 : 0;
    if (wantClear && !state.victoryFired) { state.victoryFired = true; onVictory && onVictory(); }
    if (!state.holding) state.victoryFired = false;
    state.clear += (wantClear - state.clear) * (wantClear ? 0.035 : 0.02);
    state.combat += (state.combatTarget - state.combat) * 0.07;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, t);
    gl.uniform1f(U.uYaw, state.yaw);
    gl.uniform1f(U.uPitch, state.pitch);
    gl.uniform1f(U.uFov, 1.25);
    gl.uniform1f(U.uBeat, state.beat);
    gl.uniform1f(U.uClear, state.clear);
    gl.uniform1f(U.uCombat, state.combat);
    gl.uniform1f(U.uPitchGlow, 0.0243044);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(frame);
  return state;
}
