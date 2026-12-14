// Fine-line impossible architecture, drawn like an Escher print.
// A Penrose triangle built from real cubes along +x, +y, +z: seen orthographically along (1,1,1)
// the last cube lands exactly on the first, so the triangle "closes". Moving the pointer turns
// the camera off the diagonal and the illusion comes apart.
// Faces are paper with screen-space hatching by light; edges are thin ink lines.

import * as THREE from "three";

const PAPER = new THREE.Color("#efebe2");
const INK = new THREE.Color("#111111");

const hatchMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uPaper: { value: PAPER },
    uInk: { value: INK },
    uSpacing: { value: 5.0 },
  },
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
  vertexShader: /* glsl */ `
    varying vec3 vN;
    void main() {
      vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uPaper, uInk;
    uniform float uSpacing;
    varying vec3 vN;
    float hatch(vec2 fc, float ang, float amount) {
      vec2 d = vec2(cos(ang), sin(ang));
      float v = abs(fract(dot(fc, d) / uSpacing) - 0.5) * 2.0;  // 0 at line center
      float w = amount * 0.5;
      return (1.0 - smoothstep(w, w + 0.2, v)) * step(0.03, amount);
    }
    void main() {
      vec3 n = normalize(vN);
      vec3 L = normalize(vec3(0.2, 1.0, 0.55));
      float tone = 0.2 + 0.8 * max(dot(n, L), 0.0);
      vec3 an = abs(n);
      // Each face direction gets its own engraving angle
      float ang = an.x > an.y && an.x > an.z ? 0.785 : (an.z > an.y ? -0.785 : 0.0);
      float dark = 1.0 - tone;
      float ink = hatch(gl_FragCoord.xy, ang, smoothstep(0.15, 0.9, dark));
      if (dark > 0.55) ink = max(ink, hatch(gl_FragCoord.xy, ang + 1.571, smoothstep(0.55, 1.0, dark)));
      gl_FragColor = vec4(mix(uPaper, uInk, ink * 0.85), 1.0);
    }`,
});
const lineMaterial = new THREE.LineBasicMaterial({ color: INK });

function solid(geo, pos, parent) {
  const mesh = new THREE.Mesh(geo, hatchMaterial);
  mesh.position.copy(pos);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMaterial);
  mesh.add(edges);
  parent.add(mesh);
  return mesh;
}

export function createArchitecture(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  hatchMaterial.uniforms.uSpacing.value = 5.0 * renderer.getPixelRatio();

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 100);
  const world = new THREE.Group();
  scene.add(world);

  // Penrose triangle: n cubes per leg
  const n = 5;
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const tri = new THREE.Group();
  for (let i = 0; i <= n; i++) solid(cube, new THREE.Vector3(i, 0, 0), tri);
  for (let j = 1; j <= n; j++) solid(cube, new THREE.Vector3(n, j, 0), tri);
  for (let k = 1; k <= n; k++) solid(cube, new THREE.Vector3(n, n, k), tri);
  world.add(tri);

  // A staircase climbing toward the triangle
  const stairs = new THREE.Group();
  for (let s = 0; s < 7; s++) {
    const h = (s + 1) * 0.35;
    solid(new THREE.BoxGeometry(0.6, h, 1.6), new THREE.Vector3(-2.6 + s * 0.6, h / 2 - 3.2, 3.2), stairs);
  }
  world.add(stairs);

  // An arch, freestanding
  const arch = new THREE.Group();
  solid(new THREE.BoxGeometry(0.5, 2.6, 0.5), new THREE.Vector3(0, 1.3, 0), arch);
  solid(new THREE.BoxGeometry(0.5, 2.6, 0.5), new THREE.Vector3(1.8, 1.3, 0), arch);
  solid(new THREE.BoxGeometry(2.3, 0.5, 0.5), new THREE.Vector3(0.9, 2.85, 0), arch);
  arch.position.set(-4.2, -2.4, -2.5);
  world.add(arch);

  // Floating blocks
  const floaters = [];
  [[-1.5, 6.5, -2.5, 0.7], [7.5, 2.0, 4.5, 0.5], [3.0, -1.5, 7.5, 0.6], [-3.5, 2.0, 6.0, 0.4]].forEach(([x, y, z, s]) => {
    const m = solid(new THREE.BoxGeometry(s, s, s), new THREE.Vector3(x, y, z), world);
    floaters.push({ m, y, phase: Math.random() * 6.28, spin: 0.2 + Math.random() * 0.3 });
  });

  // Wire sphere of meridians and parallels
  const sphere = new THREE.Group();
  const pts = [];
  const R = 1.1;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI;
    for (let i = 0; i < 48; i++) {
      const t0 = (i / 48) * Math.PI * 2, t1 = ((i + 1) / 48) * Math.PI * 2;
      const p = (t) => new THREE.Vector3(Math.cos(t) * Math.cos(a) * R, Math.sin(t) * R, Math.cos(t) * Math.sin(a) * R);
      pts.push(p(t0), p(t1));
    }
  }
  for (let k = 1; k < 6; k++) {
    const y = Math.cos((k / 6) * Math.PI) * R, r = Math.sin((k / 6) * Math.PI) * R;
    for (let i = 0; i < 48; i++) {
      const t0 = (i / 48) * Math.PI * 2, t1 = ((i + 1) / 48) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(t0) * r, y, Math.sin(t0) * r), new THREE.Vector3(Math.cos(t1) * r, y, Math.sin(t1) * r));
    }
  }
  sphere.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineMaterial));
  sphere.position.set(8.5, 7.5, -1);
  world.add(sphere);

  // Center the composition on the triangle
  world.position.set(-n / 2, -n / 2, -n / 2);

  // Camera looks exactly down the (1,1,1) diagonal at rest
  const diag = new THREE.Vector3(1, 1, 1).normalize();
  const view = { yaw: 0, pitch: 0, tYaw: 0, tPitch: 0 };
  addEventListener("pointermove", (e) => {
    view.tYaw = (e.clientX / innerWidth - 0.5) * 0.9;
    view.tPitch = (e.clientY / innerHeight - 0.5) * 0.5;
  });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    const zoom = w < 700 ? 8.0 : 7.6;
    const aspect = w / h;
    camera.left = -zoom * aspect; camera.right = zoom * aspect;
    camera.top = zoom; camera.bottom = -zoom;
    // Shift the drawing right on wide screens so the title has room
    camera.left -= w > 900 ? zoom * aspect * 0.35 : 0;
    camera.right -= w > 900 ? zoom * aspect * 0.35 : 0;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const up = new THREE.Vector3(0, 1, 0);
  const t0 = performance.now();

  (function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = (performance.now() - t0) / 1000;
    view.yaw += (view.tYaw - view.yaw) * 0.05;
    view.pitch += (view.tPitch - view.pitch) * 0.05;

    const dir = diag.clone().applyAxisAngle(up, view.yaw);
    const side = new THREE.Vector3().crossVectors(dir, up).normalize();
    dir.applyAxisAngle(side, view.pitch);
    camera.position.copy(dir.multiplyScalar(30));
    camera.lookAt(0, 0, 0);

    if (!reduced) {
      floaters.forEach((f) => {
        f.m.position.y = f.y + Math.sin(t * 0.6 + f.phase) * 0.35;
        f.m.rotation.y = t * f.spin;
        f.m.rotation.x = t * f.spin * 0.6;
      });
      sphere.rotation.y = t * 0.15;
    }
    renderer.render(scene, camera);
  })();
}
