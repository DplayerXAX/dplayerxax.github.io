// A Klein-blue creature that lives behind the whole page.
// It breathes, watches the pointer, blinks, falls asleep when ignored, wobbles when poked,
// can be dragged and thrown, and follows the reader from section to section.

import * as THREE from "three";

const NOISE = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}`;

const MAX_POKES = 4;

const bodyMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  uniforms: {
    uTime: { value: 0 },
    uBreath: { value: 1 },
    uExcite: { value: 0 },
    uVel: { value: new THREE.Vector3() },
    uPokes: { value: Array.from({ length: MAX_POKES }, () => new THREE.Vector4(0, 0, 1, -100)) },
  },
  vertexShader: /* glsl */ `
    ${NOISE}
    uniform float uTime, uBreath, uExcite;
    uniform vec3 uVel;
    uniform vec4 uPokes[${MAX_POKES}];
    varying vec3 vPos;
    varying vec3 vNormalW;
    varying float vField;
    void main() {
      vec3 n = normalize(position);
      float t = uTime;
      // Breathing, a slow skin crawl, and extra twitching when excited
      // Liquid: two layers of slowly flowing noise, so the surface sloshes rather than crawls
      float field = snoise(n * 1.5 + vec3(0.0, t * 0.35, t * 0.2));
      float slosh = snoise(n * 2.6 + vec3(t * 0.6, -t * 0.4, 0.0));
      float d = 0.08 * field + 0.04 * slosh + 0.035 * sin(t * 1.4) * uBreath;
      d += 0.05 * uExcite * snoise(n * 4.0 + t * 3.0);
      // Poke waves travel out from where it was touched
      for (int i = 0; i < ${MAX_POKES}; i++) {
        float age = t - uPokes[i].w;
        if (age < 0.0 || age > 2.5) continue;
        float ang = acos(clamp(dot(n, normalize(uPokes[i].xyz)), -1.0, 1.0));
        d += -0.22 * exp(-age * 2.6) * cos(ang * 7.0 - age * 16.0) * exp(-ang * 1.2);
      }
      vec3 p = n * (1.0 + d);
      // Squash and stretch along the velocity
      float sp = length(uVel);
      if (sp > 0.001) {
        vec3 a = uVel / sp;
        float along = dot(p, a);
        p += a * along * min(sp * 0.06, 0.35);
        p -= (p - a * along) * min(sp * 0.025, 0.14);
      }
      vField = field;
      vec4 wp = modelMatrix * vec4(p, 1.0);
      vPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uTime;
    varying vec3 vPos;
    varying float vField;
    void main() {
      vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
      vec3 V = normalize(cameraPosition - vPos);
      bool back = dot(n, V) < 0.0;
      if (back) n = -n;
      vec3 L = normalize(vec3(-0.5, 0.8, 0.6));
      vec3 klein = vec3(0.0, 0.184, 0.655);
      float facing = max(dot(n, V), 0.0);
      float fres = pow(1.0 - facing, 2.2);
      // Translucent liquid: thin and deep blue where you look straight in, denser at the edges
      vec3 col = mix(klein * 1.25, vec3(0.32, 0.5, 1.0), fres);
      col *= 0.75 + 0.35 * max(dot(n, L), 0.0);
      // Faint drifting contour lines inside the liquid
      float c = vField * 6.0 + uTime * 0.25;
      float w = fwidth(c);
      float line = smoothstep(0.5 - w * 1.5, 0.5, abs(fract(c) - 0.5));
      col = mix(col, vec3(0.85, 0.92, 1.0), line * (back ? 0.12 : 0.3));
      // Sharp wet highlight
      vec3 H = normalize(L + V);
      float spec = pow(max(dot(n, H), 0.0), 90.0);
      col += spec * 0.9;
      float alpha = back ? 0.18 : clamp(0.28 + 0.6 * fres + spec, 0.0, 1.0);
      gl_FragColor = vec4(col, alpha);
    }`,
});

export function createCreature(canvas, { say, onPoke } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  // Body
  const creature = new THREE.Group();
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 64), bodyMaterial);
  creature.add(body);

  // The eye: a clear glass cornea over a detailed iris, with a thin rim and a fixed glint
  function irisTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    const cx = 128, r = 124;
    const grad = g.createRadialGradient(cx, cx, 18, cx, cx, r);
    grad.addColorStop(0, "#d9e3ff");
    grad.addColorStop(0.35, "#6f8fff");
    grad.addColorStop(0.75, "#1d3fbf");
    grad.addColorStop(0.95, "#0a1650");
    grad.addColorStop(1, "rgba(10, 22, 80, 0)");
    g.fillStyle = grad;
    g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.fill();
    // Radial fibers
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2 + Math.random() * 0.02;
      const r0 = 30 + Math.random() * 10, r1 = 90 + Math.random() * 30;
      g.strokeStyle = `rgba(255, 255, 255, ${0.08 + Math.random() * 0.18})`;
      g.lineWidth = 0.6 + Math.random() * 0.8;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cx + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * r1, cx + Math.sin(a) * r1);
      g.stroke();
    }
    // Limbal ring
    g.strokeStyle = "rgba(4, 10, 40, 0.9)";
    g.lineWidth = 6;
    g.beginPath(); g.arc(cx, cx, r - 8, 0, Math.PI * 2); g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  const eye = new THREE.Group();
  const eyeball = new THREE.Group();
  const iris = new THREE.Mesh(
    new THREE.CircleGeometry(0.2, 64),
    new THREE.MeshBasicMaterial({ map: irisTexture(), transparent: true })
  );
  iris.position.z = 0.2;
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.065, 48), new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true }));
  pupil.position.z = 0.201;
  eyeball.add(iris, pupil);
  // Faint milky sclera so the eye still reads as a ball against the body
  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 48, 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, depthWrite: false })
  );
  // Glass cornea: transparent in the middle, bright at grazing angles
  const cornea = new THREE.Mesh(
    new THREE.SphereGeometry(0.305, 48, 32),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV;
        void main() {
          float f = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 2.2);
          gl_FragColor = vec4(vec3(0.92, 0.95, 1.0), 0.05 + 0.75 * f);
        }`,
    })
  );
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.006, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
  rim.position.z = 0.02;
  const glint = new THREE.Mesh(new THREE.CircleGeometry(0.028, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
  glint.position.set(0.075, 0.085, 0.29);
  const glint2 = new THREE.Mesh(new THREE.CircleGeometry(0.012, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
  glint2.position.set(-0.05, -0.06, 0.295);
  eye.add(sclera, eyeball, cornea, rim, glint, glint2);
  eye.position.set(0, 0.16, 0.8);
  eye.traverse((o) => (o.renderOrder = 2));
  sclera.renderOrder = 2;
  eyeball.traverse((o) => (o.renderOrder = 3));
  iris.material.depthTest = false; pupil.material.depthTest = false;
  iris.renderOrder = 3; pupil.renderOrder = 4;
  cornea.renderOrder = 5; rim.renderOrder = 5; glint.renderOrder = 6; glint2.renderOrder = 6;
  body.renderOrder = 1;
  creature.add(eye);
  scene.add(creature);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(-3, 4, 5);
  scene.add(sun);

  // ----- State -----
  const state = {
    pos: new THREE.Vector3(2, 0, 0), vel: new THREE.Vector3(), target: new THREE.Vector3(2, 0, 0),
    scale: 1.4, tScale: 1.4,
    pointer: new THREE.Vector2(0, 0), pointerWorld: new THREE.Vector3(),
    lastActive: performance.now(), asleep: false,
    blinkT: 0, nextBlink: 2.5,
    dragging: false, dragOffset: new THREE.Vector3(),
    excite: 0, pokeIdx: 0,
  };

  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const ray = new THREE.Raycaster();
  function pointerToWorld(x, y, out) {
    ray.setFromCamera(new THREE.Vector2(x, y), camera);
    ray.ray.intersectPlane(plane, out);
    return out;
  }
  function hitCreature(x, y) {
    ray.setFromCamera(new THREE.Vector2(x, y), camera);
    const s = new THREE.Sphere(state.pos, state.scale * 1.05);
    const hit = new THREE.Vector3();
    return ray.ray.intersectSphere(s, hit) ? hit : null;
  }

  function wake() {
    state.lastActive = performance.now();
    if (state.asleep) {
      state.asleep = false;
      say && say("!", 900);
    }
  }

  addEventListener("pointermove", (e) => {
    state.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    wake();
  }, { passive: true });

  addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, canvas:not(#world), video, input, dialog, .card")) return;
    const x = (e.clientX / innerWidth) * 2 - 1, y = -(e.clientY / innerHeight) * 2 + 1;
    const hit = hitCreature(x, y);
    if (!hit) return;
    wake();
    poke(hit);
    state.dragging = true;
    document.body.classList.add("grabbing");
    pointerToWorld(x, y, state.pointerWorld);
    state.dragOffset.copy(state.pos).sub(state.pointerWorld);
    e.preventDefault();
  });
  addEventListener("pointerup", () => {
    if (!state.dragging) return;
    state.dragging = false;
    document.body.classList.remove("grabbing");
    say && say(["wheee", "put me down!", "boing", "hehe"][Math.floor(Math.random() * 4)], 1400);
  });

  function poke(worldPoint) {
    const local = creature.worldToLocal(worldPoint.clone()).normalize();
    bodyMaterial.uniforms.uPokes.value[state.pokeIdx].set(local.x, local.y, local.z, bodyMaterial.uniforms.uTime.value);
    state.pokeIdx = (state.pokeIdx + 1) % MAX_POKES;
    state.excite = 1;
    state.vel.add(new THREE.Vector3((Math.random() - 0.5) * 2, 3, 0));
    onPoke && onPoke(local.y);
  }

  // Anchors: each section says where the creature sits (x, y in -1..1 of the viewport) and how big it is
  const anchors = [...document.querySelectorAll("[data-creature]")].map((el) => {
    const [x, y, s] = el.dataset.creature.split(" ").map(Number);
    return { el, x, y, s, line: el.dataset.say || "" };
  });
  let currentSection = null;

  function viewHalf() {
    const h = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    return { w: h * camera.aspect, h };
  }

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);
  resize();

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  const look = new THREE.Vector3();

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const now = performance.now();
    bodyMaterial.uniforms.uTime.value = t;

    // Which section owns the creature: the one nearest the middle of the screen
    let best = null, bestD = Infinity;
    for (const a of anchors) {
      const r = a.el.getBoundingClientRect();
      const d = Math.abs((r.top + r.bottom) / 2 - innerHeight / 2);
      if (r.bottom > 0 && r.top < innerHeight && d < bestD) { best = a; bestD = d; }
    }
    if (best) {
      const half = viewHalf();
      const narrow = innerWidth < 760;
      state.target.set((narrow ? best.x * 0.4 : best.x) * half.w, best.y * half.h, 0);
      state.tScale = best.s * (narrow ? 0.7 : 1);
      if (best !== currentSection) {
        currentSection = best;
        if (best.line && !state.asleep) say && say(best.line, 2600);
      }
    }

    // Movement: springy follow, or held by the pointer
    if (state.dragging) {
      pointerToWorld(state.pointer.x, state.pointer.y, state.pointerWorld);
      tmp.copy(state.pointerWorld).add(state.dragOffset);
      state.vel.copy(tmp).sub(state.pos).divideScalar(Math.max(dt, 0.016));
      state.pos.copy(tmp);
    } else {
      // Lean a little toward the pointer, like it is curious
      pointerToWorld(state.pointer.x, state.pointer.y, state.pointerWorld);
      tmp.copy(state.pointerWorld).sub(state.target).multiplyScalar(0.06);
      const goal = state.target.clone().add(tmp);
      const k = 38, damp = 7;
      state.vel.addScaledVector(goal.sub(state.pos), k * dt);
      state.vel.multiplyScalar(Math.max(0, 1 - damp * dt));
      state.pos.addScaledVector(state.vel, dt);
    }
    state.scale += (state.tScale - state.scale) * 0.06;

    // Sleep after 9 s with no input
    const idle = (now - state.lastActive) / 1000;
    if (!state.asleep && idle > 9) { state.asleep = true; say && say("zzz", 4000); }
    if (state.asleep && Math.floor(t) % 6 === 0 && Math.random() < 0.01) say && say("zzz", 2000);

    state.excite = Math.max(0, state.excite - dt * 1.2);
    bodyMaterial.uniforms.uExcite.value = state.excite;
    bodyMaterial.uniforms.uBreath.value = state.asleep ? 1.8 : 1;
    const localVel = state.vel.clone().divideScalar(state.scale);
    bodyMaterial.uniforms.uVel.value.copy(localVel).clampLength(0, 8);

    creature.position.copy(state.pos);
    const bob = reduced ? 0 : Math.sin(t * (state.asleep ? 0.8 : 1.6)) * 0.06;
    creature.position.y += bob;
    creature.scale.setScalar(state.scale);

    // Body turns toward the pointer; asleep it droops
    look.copy(state.pointerWorld).sub(state.pos);
    const yaw = state.asleep ? 0 : THREE.MathUtils.clamp(look.x * 0.12, -0.6, 0.6);
    const pitch = state.asleep ? 0.35 : THREE.MathUtils.clamp(-look.y * 0.12, -0.5, 0.5);
    creature.rotation.y += (yaw - creature.rotation.y) * 0.08;
    creature.rotation.x += (pitch - creature.rotation.x) * 0.08;
    creature.rotation.z = THREE.MathUtils.clamp(-state.vel.x * 0.03, -0.4, 0.4);

    // The eye tracks the pointer in front of the page
    tmp.set(state.pointerWorld.x, state.pointerWorld.y, 4);
    const eyeWorld = eye.getWorldPosition(new THREE.Vector3());
    const dir = tmp.sub(eyeWorld).normalize();
    const localDir = dir.transformDirection(new THREE.Matrix4().copy(creature.matrixWorld).invert());
    const yawE = Math.atan2(localDir.x, localDir.z), pitchE = Math.asin(THREE.MathUtils.clamp(localDir.y, -1, 1));
    eyeball.rotation.y += (THREE.MathUtils.clamp(yawE, -0.7, 0.7) - eyeball.rotation.y) * 0.25;
    eyeball.rotation.x += (THREE.MathUtils.clamp(-pitchE, -0.6, 0.6) - eyeball.rotation.x) * 0.25;
    // Pupil widens when the pointer is close or when held
    const near = state.dragging ? 1 : THREE.MathUtils.clamp(1 - state.pointerWorld.distanceTo(state.pos) / (state.scale * 3), 0, 1);
    pupil.scale.setScalar(1 + near * 0.6 + (state.dragging ? 0.4 : 0));

    // Blinking; closed while asleep
    state.blinkT += dt;
    let open = 1;
    if (state.asleep) open = 0.06;
    else if (state.blinkT > state.nextBlink) {
      const b = (state.blinkT - state.nextBlink) / 0.16;
      open = b < 1 ? Math.abs(1 - 2 * b) : 1;
      if (b >= 1) { state.blinkT = 0; state.nextBlink = 1.8 + Math.random() * 4; }
    }
    if (state.dragging) open = 1.15;
    eye.scale.y += (Math.max(0.06, open) - eye.scale.y) * 0.5;

    renderer.render(scene, camera);
  }
  frame();

  // Screen position of the top of the head, for the speech bubble
  function headScreen() {
    const p = state.pos.clone().add(new THREE.Vector3(0, state.scale * 1.15, 0)).project(camera);
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
  }

  return {
    headScreen,
    poke(strength = 1) {
      wake();
      const p = state.pos.clone().add(new THREE.Vector3(0, state.scale, state.scale * 0.5));
      poke(p);
      state.excite = Math.min(1, strength);
    },
    glance(x, y) { state.pointer.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); wake(); },
  };
}
