/* global THREE */
// The 3D "13" logo shown on the home page: gold ring, three orbits with electrons, and a stacked "13".

const metal = color => new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.28, emissive: color, emissiveIntensity: 0.18 });

function numberTexture(color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.font = '900 300px Arial Black, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText('13', 256, 272);
  return new THREE.CanvasTexture(canvas);
}

export function createLogo() {
  const group = new THREE.Group();
  const orbits = [];

  group.add(new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.07, 16, 160), metal(0xe8c56a)));
  for (let i = 0; i < 3; i++) {
    const tilt = new THREE.Group();
    tilt.rotation.z = (i * Math.PI) / 3;
    const plane = new THREE.Group();
    plane.rotation.x = 1.15;
    const electron = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 24), metal(0xffffff));
    plane.add(new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.055, 12, 160), metal(0x7fa7d6)), electron);
    tilt.add(plane);
    group.add(tilt);
    orbits.push({ electron, offset: i * 2.1 });
  }

  // a thick "13": several flat layers stacked behind a bright front face
  const layer = new THREE.PlaneGeometry(4, 4);
  const sideTexture = numberTexture('#7a5c1e');
  const frontTexture = numberTexture('#ffffff');
  const core = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const material = new THREE.MeshBasicMaterial({ map: i === 13 ? frontTexture : sideTexture, transparent: true, alphaTest: 0.5 });
    const mesh = new THREE.Mesh(layer, material);
    mesh.position.z = (i - 7) * 0.045;
    core.add(mesh);
  }
  group.add(core);

  return { group, core, orbits };
}
