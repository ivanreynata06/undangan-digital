import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* Latar 3D: dua cincin emas saling mengait + debu emas melayang. Mengikuti mouse/sentuh. */
export function mountScene(canvas, accent = '#d4af37') {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; // pantulan logam
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 7;

  const gold = new THREE.MeshStandardMaterial({ color: accent, metalness: 1, roughness: 0.22 });
  const rings = new THREE.Group();
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.16, 48, 160), gold);
  const r2 = r1.clone(); r2.position.x = 1.05; r2.rotation.y = Math.PI / 2.4;
  r1.position.x = -0.55; rings.add(r1, r2); scene.add(rings);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22),
    new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 0.9, roughness: 0, ior: 2.4, thickness: 0.6 }));
  gem.position.set(-0.55, 1.45, 0); rings.add(gem);

  const N = 450, pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) pos[i] = (Math.random() - 0.5) * 16;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: accent, size: 0.035, transparent: true, opacity: 0.8 }));
  scene.add(dust);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mx = 0, my = 0;
  const move = (x, y) => { mx = (x / innerWidth - 0.5) * 2; my = (y / innerHeight - 0.5) * 2; };
  addEventListener('pointermove', (e) => move(e.clientX, e.clientY));
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.position.z = innerWidth < 700 ? 9.5 : 7; camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock();
  (function loop() {
    const t = clock.getElapsedTime();
    if (!still) {
      rings.rotation.y = t * 0.35 + mx * 0.5; rings.rotation.x = Math.sin(t * 0.4) * 0.2 + my * 0.3;
      rings.position.y = Math.sin(t * 0.8) * 0.12 - 0.2;
      gem.rotation.y = t; dust.rotation.y = t * 0.02; dust.position.y = Math.sin(t * 0.3) * 0.2;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  })();
}
