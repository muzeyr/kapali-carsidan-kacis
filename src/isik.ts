// Işık: cam tepe ışıklığından inen soluk gün ışığı, uzakta pus, yan sokaklarda tek tük yanan küre lambalar.
import * as THREE from 'three';
import { EXITS, cz, hall, rooms } from './harita';
import type { Lamp } from './carsi';

const flicker = (l: Lamp, t: number) => (Math.sin(t * 13 + l.x) + Math.sin(t * 5.3 + l.z) > 1.1 ? .15 : .92 + .08 * Math.sin(t * 9 + l.x));

export function buildLight(scene: THREE.Scene, lamps: Lamp[]) {
  scene.background = new THREE.Color('#b0aea1');
  scene.fog = new THREE.Fog('#aaa697', 16, 150);
  scene.add(new THREE.HemisphereLight('#e9e4d4', '#80715c', 2.05));
  const sun = new THREE.DirectionalLight('#fff4dc', 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .035;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 24, bottom: -20, near: 1, far: 60 });
  scene.add(sun, sun.target);
  // Oyuncunun önünü açan yumuşak dolgu: karşıdan gelen yüzler okunur
  const fill = new THREE.DirectionalLight('#f6ead2', 1.1); scene.add(fill, fill.target);
  const gate = new THREE.PointLight('#fff3d4', 260, 40, 1.7); gate.position.set(EXITS[0]?.x ?? 0, 4, EXITS[0]?.z ?? 0); scene.add(gate);
  const pool = Array.from({ length: 4 }, () => { const l = new THREE.PointLight('#ffb870', 0, 11, 1.7); scene.add(l); return l; });

  // Işıklıktan eğik inen huzmeler
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 u; varying float z; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); z=-p.z; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec2 u; varying float z; void main(){ float e=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x); gl_FragColor=vec4(vec3(1.,.95,.82)*e*pow(u.y,1.3)*.085*smoothstep(3.,14.,z),1.); }',
  });
  const beam = new THREE.PlaneGeometry(2.6, 13).rotateX(-.42);
  for (const { r } of rooms.filter(q => q.c === 26 && hall(q.c, q.r) && q.r % 2)) for (const s of [-1, 1]) { const m = new THREE.Mesh(beam, mat); m.position.set(s * (1.4 + (r % 3) * .7), 5.3, cz(r) + s); m.rotation.y = s * .5; scene.add(m); }

  return (p: THREE.Vector3, t: number) => {
    fill.target.position.set(p.x, 1, p.z); fill.position.set(p.x - 5, 7, p.z + 10);
    sun.target.position.set(p.x, 0, p.z - 5); sun.position.set(p.x + 7, 26, p.z - 21); // arkadan ışık: gölgeler oyuncuya uzanır
    const f = scene.getObjectByName('fiskiye'); if (f) { f.scale.set(1 + .04 * Math.sin(t * 7), 1 + .05 * Math.sin(t * 5.3), 1 + .04 * Math.cos(t * 6)); f.rotation.y = t; }
    const gok = scene.getObjectByName('gok'); if (gok) gok.position.set(p.x, -4, p.z);
    const near = lamps.map(l => ({ l, d: l.distanceToSquared(p) })).sort((a, b) => a.d - b.d);
    pool.forEach((light, i) => {
      if (!near[pool.length]) return;
      const { l, d } = near[i], edge = Math.sqrt(near[pool.length].d);
      light.position.copy(l); light.intensity = 16 * Math.min(1, Math.max(0, (edge - Math.sqrt(d)) / 4)) * flicker(l, t);
    });
  };
}
