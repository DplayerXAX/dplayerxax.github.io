// ShaderLab coursework, ported from Unity URP HLSL to WebGL2.
// Each tile is a full-screen fragment shader with its own small canvas.

const VS = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const HEAD = `#version 300 es
precision highp float;
out vec4 fragColor;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;   // 0..1, y up; (-1,-1) when the pointer is away
#define TAU 6.283185307
`;

// Image-effect helpers: sample a photo with cover fit, like a blit source
const IMAGE = `
uniform sampler2D uImg;
uniform vec2 uImgSize;
vec2 coverUV(vec2 uv) {
  float a = uRes.x / uRes.y, b = uImgSize.x / uImgSize.y;
  vec2 s = a > b ? vec2(1.0, b / a) : vec2(a / b, 1.0);
  return (uv - 0.5) * s + 0.5;
}
vec3 readFrame(vec2 uv) {
  vec2 inset = 0.5 / uRes;
  return texture(uImg, coverUV(clamp(uv, inset, 1.0 - inset))).rgb;
}
`;


/* ---------- Week 2: fake 3D cylinders, drawn in 2D ---------- */
const CYLINDERS = HEAD + `
float ellipse(vec2 uv, vec2 offset, vec2 size) {
  vec2 d = (uv - offset) / size;
  return smoothstep(0.0, 0.005, 1.0 - length(d));
}
vec2 rot(vec2 v, float a) { float s = sin(a), c = cos(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y * 5.2;
  float xRot = uTime, zRot = uTime;
  uv = rot(uv, zRot);

  float r = 0.77, hN = 1.0;
  float h = hN * cos(xRot);
  float a = r, b = r * abs(sin(xRot));
  vec4 color = vec4(0.0, 0.0, 0.0, 1.0);

  for (int j = -1; j < 2; j++) {
    for (int i = -1; i < 2; i++) {
      float dw = (abs(sin(uTime)) * 0.2 + 2.8) * a * float(i);
      float dh = (abs(cos(uTime)) * 0.2 + 2.0) * hN * float(j);
      vec2 q = uv - vec2(dw, dh);
      if (abs(i + j) == 1) q = q.yx;
      float shape = cos(abs(q.x) * 2.0 * cos(q.x));
      bool wrap = abs(q.y) < abs(h) && abs(q.x) < r;
      float top = ellipse(q, vec2(0.0, h), vec2(a, b));
      float bottom = ellipse(q, vec2(0.0, -h), vec2(a, b));
      bool inside = wrap || top > 0.0 || bottom > 0.0;
      float expose = sin(xRot) > 0.0 ? top : bottom;
      // Side of the cylinder
      if (inside) color = vec4(0.961, 0.922, 0.867, 1.0) * shape;
      // The cap that faces the viewer
      if (expose > 0.0) {
        vec3 capColor = sin(xRot) > 0.0 ? vec3(0.949, 0.463, 0.369) : vec3(0.192, 0.357, 0.549);
        float exposeness = 0.25 + 0.75 * abs(sin(xRot));
        color = vec4(capColor * exposeness, 1.0);
      }
    }
  }
  fragColor = vec4(clamp(color.rgb, 0.0, 1.0), 1.0);
}`;

/* ---------- Week 3: clock planet (hour = sun, minute = moon, second = comet) ---------- */
const CLOCK = HEAD + `
uniform float uHour, uMinute, uSecond;
const vec3 DEEP = vec3(0.02, 0.04, 0.09), WATER = vec3(0.08, 0.48, 0.58), SHALLOW = vec3(0.40, 0.82, 0.84);
const vec3 FOAM = vec3(0.93, 0.97, 0.98), EARTH = vec3(0.20, 0.52, 0.72);
const vec3 NIGHT = vec3(0.30, 0.38, 0.68), DAWN = vec3(1.00, 0.52, 0.32), NOON = vec3(1.00, 0.95, 0.76), DUSK = vec3(0.98, 0.40, 0.24);
const float FLOW_WARP = 0.8, FLOW_SPEED = 1.0, TWIST = 1.0, NEBULA = 0.6, BG_STARS = 0.6;

vec2 rot(vec2 v, float a) { float s = sin(a), c = cos(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
vec2 hand(float f, float r) { float a = TAU * 0.25 - f * TAU; return vec2(cos(a), sin(a)) * r; }
vec2 twist(vec2 uv, vec2 center, float r, float power) {
  vec2 d = uv - center;
  float reach = r * 3.0;
  float k = power * TWIST * exp(-dot(d, d) / (reach * reach));
  return rot(d, k) + center;
}
float star(vec2 p, float size) {
  p /= size;
  float core = clamp(1.0 - length(p), 0.0, 1.0);
  float rays = clamp(1.0 - abs(p.x * p.y) * 6.0, 0.0, 1.0) * clamp(1.0 - length(p) * 0.35, 0.0, 1.0);
  return pow(core, 3.0) + rays * 0.6;
}
float starfield(vec2 uv, float t) {
  uv *= 7.0;
  vec2 id = floor(uv), f = fract(uv) - 0.5;
  float r = 0.5 + 0.25 * (sin(id.x * 5.0 + id.y * 9.0) + sin(id.x * 10.0 - id.y * 4.0));
  vec2 off = vec2(sin(id.x * 13.0 + id.y * 4.0), sin(id.y * 7.0 - id.x * 4.0)) * 0.25;
  float s = star(f - off, 0.03 + 0.04 * r) * step(0.7, r);
  return s * (0.6 + 0.4 * sin(t * 2.0 + r * 40.0));
}
float clockStars(vec2 uv, float now, float t, out float lit) {
  float slice = TAU / 60.0;
  float a = atan(uv.x, uv.y);
  if (a < 0.0) a += TAU;
  float index = mod(floor(a / slice + 0.5), 60.0);
  vec2 local = rot(uv, index * slice);
  float size = 0.035;
  if (mod(index, 5.0) < 0.5) size *= 1.5;
  float fade = 1.0 - smoothstep(0.0, 4.0, now - index / 60.0 * 2.0);
  lit = index <= now ? 1.0 : fade;
  return star(local - vec2(0.0, 1.8), size) * (0.7 + 0.3 * sin(t * 3.0 + index * 2.3));
}
float liquid(vec2 uv, float t) {
  vec2 q = uv * 2.0;
  t *= FLOW_SPEED;
  for (int k = 1; k < 5; k++) {
    float fk = float(k);
    q.x += FLOW_WARP / fk * sin(fk * q.y + t + fk);
    q.y += FLOW_WARP / fk * cos(fk * q.x - t + fk);
  }
  return sin(q.x + q.y) * 0.5 + 0.5;
}
float sphere(vec2 uv, vec2 center, float r, vec3 c, vec2 dir, float soft, out vec3 co) {
  vec2 d = (uv - center) / r;
  float len = length(d);
  float mask = smoothstep(1.0, 1.0 - soft, len);
  vec3 n = vec3(d, sqrt(clamp(1.0 - len * len, 0.0, 1.0)));
  vec3 L = normalize(vec3(dir * 0.9, 0.45));
  float lit = smoothstep(-0.1, 0.4, dot(n, L));
  co = c * (0.2 + 0.8 * lit);
  co += co * pow(clamp(len, 0.0, 1.0), 6.0) * (0.2 + 0.8 * lit);
  return mask;
}
vec3 sunColor(float h) {
  vec3 c = NIGHT;
  c = mix(c, DAWN, smoothstep(4.0, 7.0, h));
  c = mix(c, NOON, smoothstep(7.0, 11.0, h));
  c = mix(c, DUSK, smoothstep(15.0, 18.0, h));
  c = mix(c, NIGHT, smoothstep(18.0, 21.0, h));
  return c;
}
vec3 pool(vec2 uv, vec2 bg, float m, float t, out float inside) {
  float a = atan(uv.x, uv.y) / TAU;
  if (a < 0.0) a += 1.0;
  float show = m - a;
  float circle = 1.0 - length(uv);
  float aaC = fwidth(circle);
  float inCircle = smoothstep(-aaC, aaC, circle);
  float soft = 0.05;
  float shown = smoothstep(-soft, soft, show) * smoothstep(0.0, soft, a);
  float v = liquid(bg, t);
  vec3 c = mix(WATER, SHALLOW, floor(v * 4.0) / 4.0);
  float x = v * 10.0;
  float dist = 0.5 - abs(fract(x) - 0.5);
  c = mix(c, FOAM, smoothstep(fwidth(x) * 1.5, 0.0, dist) * 0.8);
  inside = inCircle * mix(0.12, 1.0, shown);
  return c;
}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y * 4.4;
  float t = uTime;
  float sec = uSecond / 60.0;
  float mn = (uMinute + sec) / 60.0;
  float hr = mod(uHour + mn, 12.0) / 12.0;

  vec2 pS = hand(sec, 0.6), pM = hand(mn, 1.0), sunPos = hand(hr, 1.5);
  vec3 sunC = sunColor(uHour + uMinute / 60.0);

  vec2 bg = uv;
  bg = twist(bg, vec2(0.0), 0.25, -0.8);
  bg = twist(bg, pS, 0.09, -2.0);
  bg = twist(bg, pM, 0.16, -1.4);

  float neb = liquid(bg * 0.5, t * 0.3);
  vec3 space = DEEP + WATER * neb * neb * NEBULA * 0.3;
  space += FOAM * starfield(bg, t) * BG_STARS;

  float inside;
  vec3 liq = pool(uv, bg, mn, t, inside);
  vec3 color = mix(space, liq, inside);
  color *= mix(vec3(1.0), sunC, 0.25);

  float passed;
  float cs = clockStars(uv, uSecond, t, passed);
  color += mix(FOAM * 0.12, FOAM, passed) * cs;

  vec3 c0, c1, c2;
  float earth = sphere(uv, vec2(0.0), 0.25, EARTH, normalize(sunPos), 0.06, c0);
  float s1 = sphere(uv, pM, 0.16, SHALLOW, normalize(sunPos - pM), 0.08, c1);
  float s2 = sphere(uv, pS, 0.09, FOAM, normalize(sunPos - pS), 0.10, c2);
  color = mix(color, c0, earth);
  color = mix(color, c1, s1);
  color = mix(color, c2, s2);

  float d = length((uv - sunPos) / 0.2);
  float sun = smoothstep(1.02, 0.94, d);
  float glow = pow(clamp(1.0 - d * 0.2, 0.0, 1.0), 3.0);
  float up = clamp(sin((uHour + uMinute / 60.0 - 6.0) / 24.0 * TAU), 0.0, 1.0);
  color = mix(color, sunC, sun);
  color += sunC * glow * (0.25 + 0.75 * up);
  fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

/* ---------- Week 4: underwater light (god rays, caustics, bubbles) ---------- */
const UNDERWATER = HEAD + `
const vec3 DEEP = vec3(0.02, 0.08, 0.18), SHALLOW = vec3(0.05, 0.35, 0.45), FOG = vec3(0.08, 0.25, 0.32);
const vec3 RAY = vec3(0.65, 0.95, 0.98), CAUSTIC = vec3(0.8, 0.98, 1.0), BUBBLE = vec3(0.85, 1.0, 1.0);
const float RAY_FREQ = 10.0, RAY_TH = 0.45, RAY_SOFT = 0.2, RAY_SPEED = 0.1, RAY_INT = 1.8, RAY_LEN = 1.8, CONE = 1.5;
const float C_SCALE = 12.0, C_SPEED = 0.8, C_INT = 1.2, C_POW = 4.0;
const float B_SCALE = 10.0, B_DENS = 0.2, B_SIZE = 0.25, B_SPEED = 0.08, B_WOB = 0.15, B_WOB_SPEED = 2.5, B_DRIFT = 0.4, B_INT = 1.2, B_AMB = 0.4;

float rand(vec2 uv) { return fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453123); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float a = rand(i), b = rand(i + vec2(1, 0)), c = rand(i + vec2(0, 1)), d = rand(i + vec2(1, 1));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int k = 0; k < 4; k++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
  return v;
}
float caustics(vec2 uv, float t) {
  vec2 p = uv * C_SCALE;
  float s = t * C_SPEED;
  vec2 p1 = p + vec2(sin(p.y * 1.2 + s), cos(p.x * 1.2 + s * 0.8));
  vec2 p2 = p * 1.3 - vec2(cos(p.y * 0.8 - s * 0.9), sin(p.x * 0.8 - s));
  float c = 1.0 - abs(noise(p1) - noise(p2));
  return pow(clamp(c, 0.0, 1.0), C_POW);
}
float bubbleShape(vec2 q, float size) {
  float len = length(q);
  float disk = smoothstep(size, size * 0.9, len);
  float rim = disk * smoothstep(size * 0.6, size, len);
  float hl = smoothstep(size * 0.3, size * 0.08, length(q - vec2(-0.35, 0.35) * size));
  return rim * 0.8 + hl + disk * 0.15;
}
float bubble(vec2 uv, float scale, float sizeMul, float speedMul, float t, float seed) {
  vec2 p = uv * scale;
  float baseCol = floor(p.x);
  float result = 0.0;
  for (int x = -1; x <= 1; x++) {
    float colId = baseCol + float(x);
    float colRand = rand(vec2(colId, seed));
    float speed = mix(0.6, 1.4, colRand) * speedMul;
    float scroll = t * B_SPEED * scale * speed + colRand * 37.0;
    float py = p.y - scroll;
    float baseRow = floor(py);
    for (int y = -1; y <= 1; y++) {
      vec2 cell = vec2(colId, baseRow + float(y));
      float r = rand(cell + seed);
      float exists = step(1.0 - B_DENS, r);
      float sizeT = clamp(colRand * 0.6 + rand(cell + seed + 9.7) * 0.4, 0.0, 1.0);
      float size = B_SIZE * sizeMul * mix(0.4, 1.0, sizeT);
      float cy = 0.5 + (rand(cell + seed + 4.3) - 0.5) * 0.5;
      float centerY = (cell.y + cy + scroll) / scale;
      float phase = t * B_WOB_SPEED * mix(0.7, 1.3, r) + r * TAU;
      float amp = B_WOB * mix(0.5, 1.5, sizeT);
      float wobble = (sin(phase) + 0.3 * sin(phase * 2.3 + 1.7)) * amp;
      float drift = (noise(vec2(colId * 0.37 + seed, centerY * 1.5 - t * 0.1)) - 0.5) * B_DRIFT;
      float cx = colId + 0.5 + (rand(cell + seed + 2.1) - 0.5) * 0.4 + wobble + drift;
      vec2 q = vec2(p.x - cx, py - (cell.y + cy));
      q.y *= 1.0 + 0.25 * sizeT + 0.08 * sin(t * 4.0 + r * 10.0);
      float fade = smoothstep(-0.05, 0.1, centerY) * smoothstep(1.0, 0.9, centerY);
      result = max(result, bubbleShape(q, size) * exists * fade);
    }
  }
  return result;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float t = uTime;
  vec2 lightPos = uMouse.x >= 0.0 ? vec2(uMouse.x, 1.2) : vec2(0.3 + 0.15 * sin(t * 0.2), 1.2);

  vec3 water = mix(DEEP, SHALLOW, pow(clamp(uv.y, 0.0, 1.0), 0.8));
  vec2 d = uv - lightPos;
  float dist = length(d);
  float ang = atan(d.x, -d.y);
  float rays = smoothstep(RAY_TH - RAY_SOFT, RAY_TH + RAY_SOFT, fbm(vec2(ang * RAY_FREQ, t * RAY_SPEED)));
  float falloff = clamp(1.0 - dist / RAY_LEN, 0.0, 1.0);
  float cone = smoothstep(CONE, 0.0, abs(ang));
  float ripple = noise(vec2(dist * 5.0 - t * 0.8, ang * 2.0));
  float beam = rays * falloff * cone * (0.7 + 0.3 * ripple);

  float c = caustics(uv, t) * C_INT * smoothstep(0.0, 0.7, uv.y);
  float b1 = bubble(uv, B_SCALE, 1.0, 1.0, t, 0.0);
  float b2 = bubble(uv, B_SCALE * 1.8, 0.9, 0.75, t, 17.3) * 0.6;
  float b3 = bubble(uv, B_SCALE * 3.0, 0.8, 0.5, t, 31.7) * 0.35;
  float b = max(b1, max(b2, b3)) * (beam + B_AMB) * B_INT;
  float fog = fbm(uv * 2.5 + vec2(t * 0.02, t * 0.01));

  vec3 col = water;
  col = mix(col, FOG, fog * 0.3 * (1.0 - uv.y));
  col += CAUSTIC * c;
  col += RAY * beam * RAY_INT * (1.0 + c * 0.5);
  col += BUBBLE * b;
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;


/* ---------- Week 13: ray-marched ocean (adapted from afl_ext, MIT) ---------- */
const OCEAN = HEAD + `
const float DRAG_MULT = 0.38, WATER_DEPTH = 1.0, CAMERA_HEIGHT = 1.5;
#define ITERATIONS_RAYMARCH 12
#define ITERATIONS_NORMAL 36
uniform vec2 uLook;

vec2 wavedx(vec2 position, vec2 direction, float frequency, float timeshift) {
  float x = dot(direction, position) * frequency + timeshift;
  float wave = exp(sin(x) - 1.0);
  float dx = wave * cos(x);
  return vec2(wave, -dx);
}
float getwaves(vec2 position, int iterations) {
  float wavePhaseShift = length(position) * 0.1;
  float iter = 0.0, frequency = 1.0, timeMultiplier = 2.0, weight = 1.0;
  float sumOfValues = 0.0, sumOfWeights = 0.0;
  for (int i = 0; i < iterations; i++) {
    vec2 p = vec2(sin(iter), cos(iter));
    vec2 res = wavedx(position, p, frequency, uTime * timeMultiplier + wavePhaseShift);
    position += p * res.y * weight * DRAG_MULT;
    sumOfValues += res.x * weight;
    sumOfWeights += weight;
    weight = mix(weight, 0.0, 0.2);
    frequency *= 1.18;
    timeMultiplier *= 1.07;
    iter += 1232.399963;
  }
  return sumOfValues / sumOfWeights;
}
float raymarchwater(vec3 camera, vec3 start, vec3 end, float depth) {
  vec3 pos = start;
  vec3 dir = normalize(end - start);
  for (int i = 0; i < 64; i++) {
    float height = getwaves(pos.xz, ITERATIONS_RAYMARCH) * depth - depth;
    if (height + 0.01 > pos.y) return distance(pos, camera);
    pos += dir * (pos.y - height);
  }
  return distance(start, camera);
}
vec3 getNormal(vec2 pos, float e, float depth) {
  vec2 ex = vec2(e, 0.0);
  float H = getwaves(pos, ITERATIONS_NORMAL) * depth;
  vec3 a = vec3(pos.x, H, pos.y);
  vec3 b = vec3(pos.x - e, getwaves(pos - ex.xy, ITERATIONS_NORMAL) * depth, pos.y);
  vec3 c = vec3(pos.x, getwaves(pos + ex.yx, ITERATIONS_NORMAL) * depth, pos.y + e);
  return normalize(cross(a - b, a - c));
}
// Same literal order as the HLSL float3x3, so v * m matches mul(m, v)
mat3 rotAxisAngle(vec3 axis, float angle) {
  float s = sin(angle), c = cos(angle), oc = 1.0 - c;
  return mat3(
    oc * axis.x * axis.x + c,          oc * axis.x * axis.y + axis.z * s, oc * axis.z * axis.x - axis.y * s,
    oc * axis.x * axis.y - axis.z * s, oc * axis.y * axis.y + c,          oc * axis.y * axis.z + axis.x * s,
    oc * axis.z * axis.x + axis.y * s, oc * axis.y * axis.z - axis.x * s, oc * axis.z * axis.z + c);
}
vec3 getRay(vec2 fragCoord) {
  vec2 uv = (fragCoord / uRes * 2.0 - 1.0) * vec2(uRes.x / uRes.y, 1.0);
  vec3 proj = normalize(vec3(uv.x, uv.y, 1.5));
  float yaw = 3.0 * ((uLook.x + 0.5) * 2.0 - 1.0);
  float pitch = 0.5 + 1.5 * (uLook.y * 2.0 - 1.0);
  mat3 rotY = rotAxisAngle(vec3(0.0, -1.0, 0.0), yaw);
  mat3 rotX = rotAxisAngle(vec3(1.0, 0.0, 0.0), pitch);
  return (proj * rotX) * rotY;
}
float intersectPlane(vec3 origin, vec3 direction, vec3 point, vec3 normal) {
  return clamp(dot(point - origin, normal) / dot(direction, normal), -1.0, 9991999.0);
}
vec3 extra_cheap_atmosphere(vec3 raydir, vec3 sundir) {
  float special_trick = 1.0 / (raydir.y + 0.1);
  float special_trick2 = 1.0 / (sundir.y * 11.0 + 1.0);
  float raysundt = pow(abs(dot(sundir, raydir)), 2.0);
  float sundt = pow(max(0.0, dot(sundir, raydir)), 8.0);
  float mymie = sundt * special_trick * 0.2;
  vec3 atmosphere = vec3(5.5, 13.0, 22.4);
  vec3 suncolor = mix(vec3(1.0), max(vec3(0.0), 1.0 - atmosphere / 22.4), special_trick2);
  vec3 bluesky = atmosphere / 22.4 * suncolor;
  vec3 bluesky2 = max(vec3(0.0), bluesky - atmosphere * 0.002 * (special_trick - 6.0 * sundir.y * sundir.y));
  bluesky2 *= special_trick * (0.24 + raysundt * 0.24);
  return bluesky2 * (1.0 + pow(1.0 - raydir.y, 3.0));
}
vec3 getSunDirection() {
  return normalize(vec3(-0.0773502691896258, 0.5 + sin(uTime * 0.2 + 2.6) * 0.45, 0.5773502691896258));
}
vec3 getAtmosphere(vec3 dir) { return extra_cheap_atmosphere(dir, getSunDirection()) * 0.5; }
float getSun(vec3 dir) { return pow(max(0.0, dot(dir, getSunDirection())), 720.0) * 210.0; }
vec3 aces_tonemap(vec3 color) {
  mat3 m1 = mat3(0.59719, 0.35458, 0.04823, 0.07600, 0.90834, 0.01566, 0.02840, 0.13383, 0.83777);
  mat3 m2 = mat3(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602);
  vec3 v = color * m1;
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return pow(clamp((a / b) * m2, 0.0, 1.0), vec3(1.0 / 2.2));
}
void main() {
  vec3 ray = getRay(gl_FragCoord.xy);
  if (ray.y >= 0.0) {
    vec3 C = getAtmosphere(ray) + getSun(ray);
    fragColor = vec4(aces_tonemap(C * 2.0), 1.0);
    return;
  }
  vec3 waterPlaneHigh = vec3(0.0), waterPlaneLow = vec3(0.0, -WATER_DEPTH, 0.0), planeNormal = vec3(0.0, 1.0, 0.0);
  vec3 origin = vec3(uTime * 0.2, CAMERA_HEIGHT, 1.0);
  float highPlaneHit = intersectPlane(origin, ray, waterPlaneHigh, planeNormal);
  float lowPlaneHit = intersectPlane(origin, ray, waterPlaneLow, planeNormal);
  vec3 highHitPos = origin + ray * highPlaneHit;
  vec3 lowHitPos = origin + ray * lowPlaneHit;
  float dist = raymarchwater(origin, highHitPos, lowHitPos, WATER_DEPTH);
  vec3 waterHitPos = origin + ray * dist;
  vec3 N = getNormal(waterHitPos.xz, 0.01, WATER_DEPTH);
  N = mix(N, vec3(0.0, 1.0, 0.0), 0.8 * min(1.0, sqrt(dist * 0.01) * 1.1));
  float fresnel = 0.04 + (1.0 - 0.04) * pow(1.0 - max(0.0, dot(-N, ray)), 5.0);
  vec3 R = normalize(reflect(ray, N));
  R.y = abs(R.y);
  vec3 reflection = getAtmosphere(R) + getSun(R);
  vec3 scattering = vec3(0.0293, 0.0698, 0.1717) * 0.1 * (0.2 + (waterHitPos.y + WATER_DEPTH) / WATER_DEPTH);
  vec3 C = fresnel * reflection + scattering;
  fragColor = vec4(aces_tonemap(C * 2.0), 1.0);
}`;

/* ---------- Week 10: Tidal Dream (image effect) ---------- */
const TIDAL = HEAD + IMAGE + `
const float STRENGTH = 0.85, WAVE_SIZE = 4.0, REFRACTION = 0.014, SPEED = 0.35, DISPERSION = 0.22, GLOW = 0.28;
const vec3 WATER_COLOR = vec3(0.46, 0.87, 0.91);
uniform float uTide;
float randomCorner(vec2 cell) { return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453); }
float smoothNoise(vec2 p) {
  vec2 cell = floor(p), f = fract(p);
  vec2 blend = f * f * (3.0 - 2.0 * f);
  float bottom = mix(randomCorner(cell), randomCorner(cell + vec2(1, 0)), blend.x);
  float top = mix(randomCorner(cell + vec2(0, 1)), randomCorner(cell + 1.0), blend.x);
  return mix(bottom, top, blend.y);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 original = readFrame(uv);
  float time = uTime * SPEED;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);

  float shoreline = uTide + 0.025 * sin(p.x * 7.0 + time) + 0.012 * sin(p.x * 15.0 - time * 1.3);
  float below = shoreline - uv.y;
  float water = smoothstep(-0.018, 0.018, below);
  float meniscus = 1.0 - smoothstep(0.0, 0.012, abs(below));

  vec2 flow = p * WAVE_SIZE + vec2(time * 0.35, -time * 0.23);
  vec2 bend = vec2(smoothNoise(flow), smoothNoise(flow + vec2(8.2, 3.7))) - 0.5;
  bend += 0.18 * vec2(sin(p.y * 25.0 + time * 1.8), sin(p.x * 18.0 - time));
  float edgeFade = smoothstep(0.0, 0.06, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
  vec2 offset = bend * REFRACTION * water * edgeFade;
  offset.x /= aspect;
  offset.y += meniscus * 0.004 * edgeFade;

  vec2 split = offset * DISPERSION;
  vec3 refracted;
  refracted.r = readFrame(uv + offset + split).r;
  refracted.g = readFrame(uv + offset).g;
  refracted.b = readFrame(uv + offset - split).b;

  float depthFade = clamp(below * 1.8, 0.0, 1.0);
  refracted *= mix(vec3(1.0), WATER_COLOR, 0.22 + depthFade * 0.28);
  float ribbonField = sin(p.x * 22.0 + bend.x * 6.0 + time) + sin(p.y * 27.0 + bend.y * 6.0 - time * 1.2);
  float ribbons = pow(clamp(1.0 - abs(ribbonField) * 2.5, 0.0, 1.0), 3.0);
  refracted += ribbons * GLOW * 0.16 * vec3(0.55, 0.9, 1.0);

  vec3 result = mix(original, refracted, water * STRENGTH);
  result += meniscus * STRENGTH * 0.11 * vec3(0.55, 0.95, 1.0);
  fragColor = vec4(result, 1.0);
}`;

/* ---------- Week 10: Color Reframe (image effect) ---------- */
const REFRAME = HEAD + IMAGE + `
const float STRENGTH = 1.0, GRID_ROWS = 4.0, COLOR_SHIFT = 0.2, CHANNEL_OFFSET = 0.004, SPEED = 0.22;
const float BORDERS = 0.018, REFRACTION = 0.009, EDGE_LIGHT = 0.3;
uniform float uReorder;
float tileRandom(vec2 cell) { return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 original = readFrame(uv);
  float time = uTime * SPEED;
  float aspect = uRes.x / uRes.y;

  float rows = max(2.0, floor(GRID_ROWS));
  float columns = max(2.0, floor(rows * aspect));
  vec2 grid = vec2(columns, rows);
  vec2 cell = min(floor(uv * grid), grid - 1.0);
  vec2 localUV = fract(uv * grid);
  float random = tileRandom(cell);

  float cycle = floor(time), phase = fract(time);
  float dissolve = smoothstep(0.12, 0.42, phase) * (1.0 - smoothstep(0.7, 0.98, phase));
  float centerX = (cell.x + 0.5) / columns;
  float selected = step(0.48, random) * step(0.12, abs(centerX - 0.5));
  float direction = step(0.5, tileRandom(cell + cycle + 9.0)) * 2.0 - 1.0;

  vec2 sourceCell = cell;
  sourceCell.x = fract((cell.x + direction) / columns) * columns;
  vec2 movedUV = (sourceCell + localUV) / grid;
  float reassembly = selected * uReorder * dissolve;

  vec2 tilt = vec2(tileRandom(cell + vec2(3, 7)), tileRandom(cell + vec2(11, 2))) - 0.5;
  vec2 curve = sin(localUV * 6.28318) * 0.15;
  vec2 offset = (tilt + curve) * REFRACTION;
  offset.x /= aspect;
  vec2 glassUV = uv + offset;
  movedUV += offset;

  vec2 split = vec2(direction / aspect, 0.25 * sin(time * 2.0 + cell.y)) * CHANNEL_OFFSET * (0.25 + reassembly);
  vec3 glass = vec3(readFrame(glassUV + split).r, readFrame(glassUV).g, readFrame(glassUV - split).b);
  vec3 moved = vec3(readFrame(movedUV + split).r, readFrame(movedUV).g, readFrame(movedUV - split).b);
  vec3 color = mix(glass, moved, reassembly);

  vec3 palette = mix(color.gbr, color.brg, step(0.5, random));
  float colorMask = 0.3 + 0.7 * (0.5 + 0.5 * sin(cell.x * 1.4 + cell.y * 0.8 + time));
  color = mix(color, palette, COLOR_SHIFT * colorMask);

  vec3 rose = vec3(1.0, 0.42, 0.65), turquoise = vec3(0.35, 0.9, 1.0), amber = vec3(1.0, 0.78, 0.3);
  float choice = tileRandom(cell + vec2(17, 5));
  vec3 tint = mix(rose, turquoise, step(0.333, choice));
  tint = mix(tint, amber, step(0.666, choice));
  float glassTint = 0.5 - 0.5 * cos(time * 6.28318);
  color *= mix(vec3(1.0), tint, glassTint);

  vec2 edge = min(localUV, 1.0 - localUV);
  float edgeDistance = min(edge.x, edge.y);
  float aa = max(max(fwidth(localUV.x), fwidth(localUV.y)), 0.00001);
  float seam = 1.0 - smoothstep(BORDERS, BORDERS + aa, edgeDistance);
  float bevel = (1.0 - smoothstep(BORDERS + aa, BORDERS + aa + 0.035, edgeDistance)) * (1.0 - seam);
  float light = clamp((1.0 - localUV.x) * 0.6 + localUV.y * 0.4, 0.0, 1.0);
  color += bevel * light * EDGE_LIGHT * vec3(0.75, 0.9, 1.0);
  color = mix(color, vec3(0.035, 0.04, 0.055), seam);
  fragColor = vec4(mix(original, color, STRENGTH), 1.0);
}`;

/* ---------- Tile runner ---------- */

function loadImage(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

async function runTile(canvas, src, { image, uniforms, scale: resScale = 1 } = {}) {
  if (!canvas) return;
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl) return;
  const mk = (type, s) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, s);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    return sh;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, mk(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, src));
  gl.bindAttribLocation(prog, 0, "p");
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const loc = (n) => gl.getUniformLocation(prog, n);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  if (image) {
    const img = await loadImage(image);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(loc("uImg"), 0);
    gl.uniform2f(loc("uImgSize"), img.width, img.height);
  }

  const scale = Math.min(devicePixelRatio || 1, 1.5) * resScale;
  new ResizeObserver(() => {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
  }).observe(canvas);

  const mouse = { x: -1, y: -1, sx: -1, sy: -1 };
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width;
    mouse.y = 1 - (e.clientY - r.top) / r.height;
    if (mouse.sx < 0) { mouse.sx = mouse.x; mouse.sy = mouse.y; }
  });
  canvas.addEventListener("pointerleave", () => { mouse.x = mouse.y = -1; });

  let visible = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t0 = performance.now();

  (function frame() {
    requestAnimationFrame(frame);
    if (!visible || canvas.width < 2) return;
    const t = reduced ? 4 : (performance.now() - t0) / 1000;
    // Ease the pointer so effects glide instead of snapping
    if (mouse.x >= 0) {
      mouse.sx += (mouse.x - mouse.sx) * 0.12;
      mouse.sy += (mouse.y - mouse.sy) * 0.12;
    } else { mouse.sx = mouse.sy = -1; }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(loc("uRes"), canvas.width, canvas.height);
    gl.uniform1f(loc("uTime"), t);
    gl.uniform2f(loc("uMouse"), mouse.sx, mouse.sy);
    if (uniforms) uniforms(gl, loc, mouse, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  })();
}

export function initShaderLab() {
  const tile = (id) => document.querySelector(`[data-shader="${id}"] canvas`);

  runTile(tile("cylinders"), CYLINDERS);
  runTile(tile("ocean"), OCEAN, {
    scale: 0.75,
    uniforms(gl, loc, m) {
      // Original material defaults: _Mouse = (0, 0.27). Hover turns the camera a little.
      const x = m.sx >= 0 ? (m.sx - 0.5) * 0.25 : 0;
      const y = m.sy >= 0 ? 0.27 + (m.sy - 0.5) * 0.08 : 0.27;
      gl.uniform2f(loc("uLook"), x, y);
    },
  });
  runTile(tile("clock"), CLOCK, {
    uniforms(gl, loc) {
      const d = new Date();
      gl.uniform1f(loc("uHour"), d.getHours());
      gl.uniform1f(loc("uMinute"), d.getMinutes());
      gl.uniform1f(loc("uSecond"), d.getSeconds() + d.getMilliseconds() / 1000);
    },
  });
  runTile(tile("underwater"), UNDERWATER);
  runTile(tile("tidal"), TIDAL, {
    image: "assets/shaderlab/geoworld-village.jpg",
    uniforms(gl, loc, m, t) {
      gl.uniform1f(loc("uTide"), m.sy >= 0 ? m.sy : 0.55 + 0.08 * Math.sin(t * 0.4));
    },
  });
  runTile(tile("reframe"), REFRAME, {
    image: "assets/projects/espionage.jpg",
    uniforms(gl, loc, m) {
      gl.uniform1f(loc("uReorder"), m.sx >= 0 ? 0.85 : 0.15);
    },
  });
}
