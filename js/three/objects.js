/* global THREE */
// Floating science objects for the background. THREE comes from the CDN script in each page.

export const PALETTE = { blue: 0x7fa7d6, ice: 0xa9c6e8, gold: 0xd9b45b, pale: 0xf0d58c, navy: 0x2a4f86 };

const glow = color => new THREE.MeshStandardMaterial({
  color, emissive: color, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.35, transparent: true, opacity: 0.5
});
const wire = color => new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.35 });
const ball = (radius, color) => new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 18), glow(color));

function atom() {
  const group = new THREE.Group();
  group.add(ball(0.35, PALETTE.pale));
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.03, 8, 70), glow(PALETTE.ice));
    ring.rotation.set(1.2, i * 1.05, 0);
    group.add(ring);
  }
  return group;
}

function molecule() {
  const group = new THREE.Group();
  group.add(ball(0.42, PALETTE.blue));
  const up = new THREE.Vector3(0, 1, 0);
  [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].forEach(direction => {
    const end = new THREE.Vector3(...direction).multiplyScalar(0.65);
    const tip = ball(0.24, PALETTE.ice);
    tip.position.copy(end);
    const bond = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, end.length(), 8), glow(0xffffff));
    bond.position.copy(end).multiplyScalar(0.5);
    bond.quaternion.setFromUnitVectors(up, end.clone().normalize());
    group.add(bond, tip);
  });
  return group;
}

function dna() {
  const group = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const y = i * 0.22 - 2;
    const angle = i * 0.55;
    const x = Math.cos(angle) * 0.7;
    const z = Math.sin(angle) * 0.7;
    const a = ball(0.12, PALETTE.gold);
    const b = ball(0.12, PALETTE.ice);
    a.position.set(x, y, z);
    b.position.set(-x, y, -z);
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), glow(0xffffff));
    rung.position.y = y;
    rung.rotation.set(0, -angle, Math.PI / 2);
    group.add(a, b, rung);
  }
  return group;
}

function flask() {
  const group = new THREE.Group();
  const profile = [[0, -1], [1, -1], [0.28, 0.35], [0.28, 1.1], [0.4, 1.18]].map(([x, y]) => new THREE.Vector2(x, y));
  group.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 20), wire(PALETTE.ice)));
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 0.6, 20), glow(PALETTE.gold));
  liquid.position.y = -0.65;
  group.add(liquid);
  return group;
}

function planet() {
  const group = new THREE.Group();
  group.add(ball(0.8, PALETTE.navy));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.08, 2, 80), glow(PALETTE.pale));
  ring.rotation.x = 1.25;
  group.add(ring);
  return group;
}

const crystal = () => new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), wire(PALETTE.pale));

/** A glowing piece of text (code symbol) drawn on a canvas and shown as a sprite. */
function symbol(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.font = '700 72px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillText(text, 128, 64);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, opacity: 0.45, depthWrite: false }));
  sprite.scale.set(2.4, 1.2, 1);
  return sprite;
}

/** Factories in display order; the scene calls each one to build an object. */
export const floatingFactories = [
  atom, () => symbol('</>', '#a9c6e8'), dna, planet, () => symbol('∑', '#f0d58c'), molecule,
  flask, () => symbol('{ }', '#7fa7d6'), crystal, () => symbol('π', '#d9b45b'), atom, () => symbol('01', '#a9c6e8')
];
