// Home hero: a three.js potted plant that grows in, turns slowly and leans toward the pointer.
// Loaded on demand by tilt.ts, so only the home page on wide screens downloads three.js.
import {
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
} from 'three';

// Site palette, see @theme in global.css.
const FLAME = 0xcf3a1f;
const SOIL = 0x17201b;
// Lighter than the SVG greens: the hero background is dark green and lighting darkens them.
const LEAF = [0x3f9b68, 0x5fbf88];
const STEM = 0x2b7d53;

// Lean from upright (radians), stem length, leaf size. Azimuth is spread by the golden angle.
const FRONDS = [
  [0.12, 1.5, 1.7],
  [0.4, 1.3, 1.6],
  [0.55, 1.2, 1.5],
  [0.75, 1.0, 1.45],
  [0.9, 0.9, 1.35],
  [0.65, 1.1, 1.5],
  [1.05, 0.7, 1.25],
  [0.3, 1.4, 1.55],
  [0.85, 0.8, 1.3],
  [1.15, 0.6, 1.2],
];
const GOLDEN_ANGLE = 2.4;

/** A flat grid bent into a leaf: pointed at both ends, cupped across, drooping at the tip. */
function leafGeometry() {
  const geometry = new PlaneGeometry(1, 1, 4, 10).translate(0, 0.5, 0);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const x = position.getX(i) * 0.75 * Math.sin(Math.PI * y) ** 0.8;
    position.setXYZ(i, x, y, x * x * 1.6 - y * y * 0.45);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function buildPlant() {
  const matte = (color: number) => new MeshStandardMaterial({ color, roughness: 0.75, side: DoubleSide });
  const plant = new Group();

  const pot = new Mesh(new CylinderGeometry(0.8, 0.55, 1, 40), matte(FLAME));
  pot.position.y = 0.5;
  const rim = new Mesh(new CylinderGeometry(0.88, 0.88, 0.2, 40), matte(FLAME));
  rim.position.y = 1.05;
  const soil = new Mesh(new CircleGeometry(0.84, 40), matte(SOIL));
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 1.16;
  plant.add(pot, rim, soil);

  const leaf = leafGeometry();
  const stemMaterial = matte(STEM);
  const leafMaterials = LEAF.map(matte);
  const growing: Group[] = [];

  // A stalk leaning out of the pot; "top" is added at its tip.
  const stalk = (index: number, lean: number, length: number, top: Mesh | Group) => {
    const group = new Group();
    const stem = new Mesh(new CylinderGeometry(0.02, 0.035, length, 6).translate(0, length / 2, 0), stemMaterial);
    top.position.y = length;
    group.add(stem, top);
    group.position.y = 1.16;
    // Lean first, then turn around the pot.
    group.rotation.set(-lean, index * GOLDEN_ANGLE, 0, 'YXZ');
    growing.push(group);
    plant.add(group);
  };

  FRONDS.forEach(([lean, length, size], index) => {
    const blade = new Mesh(leaf, leafMaterials[index % 2]);
    blade.scale.setScalar(size);
    stalk(index, lean, length, blade);
  });

  return { plant, growing };
}

export function mountHeroPlant(hero: HTMLElement) {
  // The visitor may have left the page while three.js was downloading.
  if (!hero.isConnected || hero.querySelector('.hero-3d')) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'hero-plant hero-3d';
  canvas.setAttribute('aria-hidden', 'true');

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    // No WebGL: the SVG plant stays.
    return;
  }
  hero.prepend(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 3 / 4, 0.1, 50);
  camera.position.set(0, 3.3, 9.6);
  camera.lookAt(0, 2.3, 0);
  const sun = new DirectionalLight(0xffffff, 2.8);
  sun.position.set(-3, 6, 5);
  scene.add(new HemisphereLight(0xffffff, 0x3f9b68, 3), sun);

  const { plant, growing } = buildPlant();
  scene.add(plant);

  const resize = () => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight || 3 / 4;
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  // Pointer position over the hero, -1..1; the plant eases toward it.
  const pointer = { x: 0, y: 0 };
  hero.addEventListener('pointermove', (event) => {
    const box = hero.getBoundingClientRect();
    pointer.x = ((event.clientX - box.left) / box.width) * 2 - 1;
    pointer.y = ((event.clientY - box.top) / box.height) * 2 - 1;
  });
  hero.addEventListener('pointerleave', () => (pointer.x = pointer.y = 0));

  let last = performance.now();
  let age = 0;
  let spin = 0;
  let lookX = 0;
  let lookY = 0;
  const frame = (now: number) => {
    // Capped so a background tab does not jump ahead when it returns.
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    age += dt;
    spin += dt * 0.25;
    lookX = MathUtils.damp(lookX, pointer.x, 4, dt);
    lookY = MathUtils.damp(lookY, pointer.y, 4, dt);
    plant.rotation.set(lookY * 0.12, spin + lookX * 0.7, 0);
    // Stalks grow one after another, then sway a little.
    growing.forEach((group, index) => {
      group.scale.setScalar(MathUtils.smootherstep(age - index * 0.12, 0, 1.1) || 0.001);
      group.rotation.z = Math.sin(age * 1.3 + index) * 0.03;
    });
    renderer.render(scene, camera);
  };

  // Draw only while the hero is on screen.
  const viewObserver = new IntersectionObserver(([entry]) => {
    last = performance.now();
    renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
  });
  viewObserver.observe(hero);
  hero.classList.add('has-3d');

  // View transitions swap the page without a reload, so free the WebGL context by hand.
  document.addEventListener(
    'astro:before-swap',
    () => {
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      renderer.dispose();
    },
    { once: true },
  );
}
