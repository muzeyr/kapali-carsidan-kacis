// Sığınakların görüntüsü: kapanan örme kepenk ve içine girilen eski otobüs.
import * as THREE from 'three';
import { shelters, type Shelter } from './harita';

const toon = (color: string, side: THREE.Side = THREE.FrontSide) => new THREE.MeshToonMaterial({ color, side });
const box = (g: THREE.Object3D, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
export type View = { def: Shelter; update: (closed: number, inside: boolean, camera: THREE.Camera, shake: number) => void };

function grille(scene: THREE.Scene, s: Shelter): View {
  // Baklava örgülü kepenk; göz hizasında kopmuş çubuklar: alet oradan geçer
  const g = new THREE.Group(), roll = new THREE.Group(), steel = toon('#8d938f'), dark = toon('#4b504d'), yaw = s.out.x ? Math.sign(s.out.x) * Math.PI / 2 : s.out.z > 0 ? 0 : Math.PI;
  g.position.set(s.door.x - s.out.x * 1.25, 0, s.door.z - s.out.z * 1.25); g.rotation.y = yaw;
  for (let y = .12; y < 3; y += .22) if (y < 1.25 || y > 1.95) box(roll, y % .44 < .22 ? steel : dark, 4.2, .05, .04, 0, y, 0);
  for (let x = -2; x <= 2.01; x += .4) { box(roll, steel, .035, 1.24, .03, x, .62, 0); box(roll, steel, .035, 1.05, .03, x, 2.48, 0); }
  for (const x of [-2, -1.2, .4, 1.6]) box(roll, dark, .035, .8, .03, x, 1.6, 0, 0, x * .06);
  box(roll, dark, 4.3, .16, .1, 0, .08, 0); box(g, dark, 4.3, .34, .34, 0, 3.0, 0); for (const x of [-2.12, 2.12]) box(g, dark, .09, 3, .14, x, 1.5, 0);
  g.add(roll); scene.add(g);
  return { def: s, update: (k, _i, _c, shake) => { roll.position.y = (1 - k) * 2.75; roll.scale.y = .12 + .88 * k; roll.position.z = shake * Math.sin(performance.now() * .06) * .05; } };
}

function bus(scene: THREE.Scene, s: Shelter): View {
  const g = new THREE.Group(), L = s.hw + .12, W = s.hd + .12, cream = toon('#c9c3ad'), green = toon('#4d7a5c'), rust = toon('#7a4a2e'), black = toon('#1d1e1d'), seat = toon('#54697a'), metal = toon('#6d716c');
  g.position.set(s.x, 0, s.z);
  const sides: { o: THREE.Group; n: THREE.Vector3 }[] = [], face = (n: THREE.Vector3) => { const o = new THREE.Group(); g.add(o); sides.push({ o, n }); return o; };
  for (const e of [-1, 1]) { // uzun yanlar: alt sac, camsız pencereler, üst bant
    const o = face(new THREE.Vector3(0, 0, e)); box(o, cream, L * 2, .62, .08, 0, .98, e * W); box(o, green, L * 2, .36, .09, 0, .56, e * W); box(o, cream, L * 2, .42, .08, 0, 2.56, e * W);
    for (let i = 0; i <= 7; i++) box(o, i % 7 ? metal : cream, .1, 1.1, .08, -L + .05 + i * (L * 2 - .1) / 7, 1.8, e * W);
    for (let i = 0; i < 6; i++) box(o, rust, .3 + (i * 37 % 5) * .1, .12 + (i % 3) * .08, .1, -3.6 + i * 1.45, .7 + (i * 53 % 7) * .07, e * W);
    for (const x of [-2.9, 2.7]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .3, 18).rotateX(Math.PI / 2), black); w.position.set(x, .48, e * (W - .06)); o.add(w); const h = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .34, 12).rotateX(Math.PI / 2), metal); h.position.copy(w.position); o.add(h); }
  }
  for (const e of [-1, 1]) { const o = face(new THREE.Vector3(e, 0, 0)); box(o, cream, .08, .94, W * 2, e * L, .84, 0); box(o, cream, .08, .36, W * 2, e * L, 2.59, 0); for (const z of [-W + .05, 0, W - .05]) box(o, metal, .08, 1.1, .1, e * L, 1.85, z); for (const z of [-.8, .8]) box(o, toon('#d8c98a'), .05, .18, .3, e * (L + .05), .8, z); }
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const q = c.getContext('2d')!; q.fillStyle = '#15160f'; q.fillRect(0, 0, 512, 96); q.fillStyle = '#e8a93a'; q.font = '700 54px monospace'; q.textAlign = 'center'; q.fillText('HEYKEL', 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .3), new THREE.MeshBasicMaterial({ map: t })); sign.position.set(L + .06, 2.58, 0); sign.rotation.y = Math.PI / 2; sides[3].o.add(sign);
  const door = new THREE.Group(); g.add(door); for (const x of [-.36, .36]) box(door, green, .66, 1.9, .06, x, 1.32, 0); door.position.set(s.door.x - s.x, 0, -W - .05); sides[0].o.add(door);
  const roof = new THREE.Group(); g.add(roof); box(roof, cream, L * 2 + .06, .12, W * 2 + .06, 0, 2.82, 0); box(roof, metal, 1.6, .24, 1.2, -1.4, 2.98, 0);
  box(g, toon('#4e4a42'), L * 2, .1, W * 2, 0, s.floor - .05, 0); for (const x of [-3.7, -2.8]) for (const z of [-.72, .72]) { box(g, seat, .5, .12, .62, x, .78, z); box(g, seat, .12, .62, .62, x - .24, 1.1, z); }
  box(g, metal, .5, .7, .7, 3.8, .7, .55); for (const x of [-1.6, .4, 2.4]) box(g, toon('#c9a23e'), .045, 2.4, .045, x, 1.55, .72);
  scene.add(g);
  const v = new THREE.Vector3();
  return { def: s, update: (k, inside, camera, shake) => { roof.visible = !inside; v.copy(camera.position).sub(g.position); for (const f of sides) f.o.visible = !inside || v.dot(f.n) < (f.n.x ? L : W); door.position.x = s.door.x - s.x + (1 - k) * .9; g.rotation.x = shake * Math.sin(performance.now() * .03) * .02; } };
}
export const buildShelters = (scene: THREE.Scene): View[] => shelters.map(s => s.type === 'shop' ? grille(scene, s) : bus(scene, s));
