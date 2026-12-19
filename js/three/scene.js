/* global THREE */
import { $ } from '../utils/dom.js';
import { prefersReducedMotion as calm } from '../utils/motion.js';
import { PALETTE, floatingFactories } from './objects.js';
import { createLogo } from './logo.js';

const VIEW_DISTANCE = 16;
const VIEW_HEIGHT = 2 * Math.tan((25 * Math.PI) / 180) * VIEW_DISTANCE; // screen height in 3D units

/** Background 3D scene: colored stars, floating science objects and (home page only) the 3D logo. */
export function initScene() {
  if (!window.THREE) return; // CDN blocked or offline: the CSS background still works

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: $('#bg'), alpha: true, antialias: true });
  } catch (error) {
    return; // no WebGL support
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.z = VIEW_DISTANCE;

  const small = innerWidth < 760;

  // ---------- stars ----------
  // The field extends downward so stars scroll continuously (the old `% 3` made the whole field snap back every 1500px)
  const FIELD_HEIGHT = 36;
  const SCROLL_EXTRA = 30;
  const FIELD_TOTAL = FIELD_HEIGHT + SCROLL_EXTRA;
  const starCount = Math.round((small ? 700 : 1600) * (FIELD_TOTAL / FIELD_HEIGHT));
  const starColors = [PALETTE.blue, PALETTE.ice, PALETTE.pale, PALETTE.gold];
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  for (let k = 0; k < starCount; k++) {
    positions.set([(Math.random() - 0.5) * 50, FIELD_HEIGHT / 2 - Math.random() * FIELD_TOTAL, -Math.random() * 20], k * 3);
    const color = new THREE.Color(k % 3 ? 0xffffff : starColors[k % 4]);
    colors.set([color.r, color.g, color.b], k * 3);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false }));
  scene.add(stars, new THREE.AmbientLight(0xffffff, 0.55));
  const lamp = new THREE.DirectionalLight(0xffffff, 0.9);
  lamp.position.set(4, 6, 10);
  scene.add(lamp);

  // ---------- floating science objects ----------
  const floating = floatingFactories.slice(0, small ? 8 : 12).map((make, i) => {
    const object = make();
    scene.add(object);
    return { object, side: i % 2 ? 1 : -1, y: i * 2.7, x: 0.72 + (i % 3) * 0.1, speed: 0.25 + (i % 4) * 0.08 };
  });
  $('.space')?.classList.add('with3d'); // hides the flat CSS symbols, the 3D ones replace them

  // ---------- 3D logo (home page) ----------
  let stage = $('#stage');
  let logo = null;
  if (stage) {
    logo = createLogo();
    scene.add(logo.group);
    document.body.classList.add('has3d');
  }

  let mouseX = 0;
  let mouseY = 0;
  let sizedWidth = 0;
  let sizedHeight = 0;
  const resize = () => {
    // Mobile browsers fire resize while scrolling as the address bar hides. Re-allocating the canvas then
    // causes jank and shifts the objects, so a small height-only change is ignored.
    const widthChanged = innerWidth !== sizedWidth;
    if (!widthChanged && Math.abs(innerHeight - sizedHeight) < 160) return;
    sizedWidth = innerWidth;
    sizedHeight = innerHeight;
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  addEventListener('pointermove', event => { mouseX = event.clientX / innerWidth - 0.5; mouseY = event.clientY / innerHeight - 0.5; });
  resize();

  function frame(now) {
    const t = calm ? 0 : now * 0.001;
    stars.rotation.z = t * 0.01;
    stars.position.set(-mouseX * 1.2, Math.min(scrollY * 0.002, SCROLL_EXTRA) + mouseY * 0.8, 0);

    // objects float along the screen edges, drift with the scroll and re-enter from the bottom
    const halfWidth = (VIEW_HEIGHT * camera.aspect) / 2;
    const span = floating.length * 2.7;
    floating.forEach((item, i) => {
      const y = ((item.y + scrollY * 0.006 + t * item.speed) % span) - span / 2;
      item.object.position.set(item.side * halfWidth * item.x + Math.sin(t * 0.5 + i) * 0.4 - mouseX * 1.5, y, -3);
      item.object.scale.setScalar(small ? 0.55 : 0.9);
      if (item.object.isSprite) {
        item.object.scale.set(small ? 1.5 : 2.4, small ? 0.75 : 1.2, 1);
      } else {
        item.object.rotation.x = t * item.speed;
        item.object.rotation.y = t * item.speed * 1.4;
      }
    });

    if (logo) {
      stage = $('#stage') || stage; // the element is replaced on a language switch
      // the logo follows the #stage box, so it fits phones and laptops alike
      const box = stage.getBoundingClientRect();
      logo.group.position.y = (0.5 - (box.top + box.height / 2) / innerHeight) * VIEW_HEIGHT;
      logo.group.scale.setScalar(((box.height / innerHeight) * VIEW_HEIGHT) / 9);
      logo.group.rotation.y = Math.sin(t * 0.7) * 0.35 + mouseX * 0.7;
      logo.group.rotation.x = mouseY * 0.4;
      logo.core.rotation.y = Math.sin(t * 1.1) * 0.45;
      logo.orbits.forEach(orbit => {
        const angle = t * 1.6 + orbit.offset;
        orbit.electron.position.set(Math.cos(angle) * 3.5, Math.sin(angle) * 3.5, 0);
      });
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
