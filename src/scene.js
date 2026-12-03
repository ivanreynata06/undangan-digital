import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* Latar 3D: dua cincin + permata + debu berkilau. Warna ikut tema, posisi ikut layout ('side' | 'center'). */
export function mountScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMappingExposure = 0.9;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 7;

  const metal = new THREE.MeshStandardMaterial({ color: '#d9b45b', metalness: 1, roughness: 0.3 });
  const rings = new THREE.Group();
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.15, 48, 160), metal);
  const r2 = r1.clone(); r2.position.x = 1.05; r2.rotation.y = Math.PI / 2.4; r1.position.x = -0.55;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22),
    new THREE.MeshPhysicalMaterial({ color: '#fff', transmission: 0.9, roughness: 0, ior: 2.4, thickness: 0.6 }));
  gem.position.set(-0.55, 1.45, 0);
  rings.add(r1, r2, gem); scene.add(rings);

  const N = 380, pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) pos[i] = (Math.random() - 0.5) * 16;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dustMat = new THREE.PointsMaterial({ color: '#ecd699', size: 0.03, transparent: true, opacity: 0.7 });
  const dust = new THREE.Points(geo, dustMat); scene.add(dust);

  let layout = 'center', mx = 0, my = 0, w = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2; });
  const resize = () => { w = innerWidth; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const cur = { x: 0, y: 0, s: 1 }, clock = new THREE.Clock();
  (function loop() {
    const t = clock.getElapsedTime(), wide = w > 900;
    const tg = layout === 'side'
      ? (wide ? { x: 3.6, y: 1.5, s: 0.55 } : { x: 0, y: 3.4, s: 0.45 })
      : (wide ? { x: 0, y: 0.2, s: 1 } : { x: 0, y: 0.9, s: 0.8 });
    for (const k of ['x', 'y', 's']) cur[k] += (tg[k] - cur[k]) * 0.05;     // gerak halus antar layout
    rings.position.set(cur.x, cur.y + (still ? 0 : Math.sin(t * 0.8) * 0.1), 0); rings.scale.setScalar(cur.s);
    if (!still) { rings.rotation.y = t * 0.3 + mx * 0.4; rings.rotation.x = Math.sin(t * 0.4) * 0.15 + my * 0.25; gem.rotation.y = t; dust.rotation.y = t * 0.015; }
    renderer.render(scene, camera); requestAnimationFrame(loop);
  })();

  return {
    setTheme(t) { metal.color.set(t.metal); dustMat.color.set(t.dust); dustMat.size = t.dustSize; },
    setLayout(l) { layout = l; },
  };
}
