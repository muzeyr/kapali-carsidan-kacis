// Silahlar: çarşıda bulunur, birkaç vuruş ya da mermi dayanır.
import * as THREE from 'three';

export type Kind = { name: string; short: string; uses: number; reach: number; mode: 'sapla' | 'savur' | 'ates' | 'durt' | 'ok'; len: number; hit: number; id: string; extra?: number; reload?: number; make: () => THREE.Group };
const toon = (color: string) => new THREE.MeshToonMaterial({ color });
const STEEL = toon('#d3d8d6'), EDGE = toon('#f4f6f2'), WOOD = toon('#6b3f22'), BRASS = toon('#c89a3e'), RED = toon('#9c2f28'), BAT = toon('#b98a54'), GUN = toon('#4c5357'), DARK = toon('#25282a'), NAIL = new THREE.ConeGeometry(.0075, .06, 5);
const add = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, y: number, x = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, 0); o.rotation.z = rz; o.castShadow = true; g.add(o); return o; };
const blade = (w: number, l: number, t: number, belly: number) => { // sivri uçlu, hafif kavisli namlu; uç -y yönünde
  const s = new THREE.Shape(); s.moveTo(-w * .5, 0); s.lineTo(w * .5, 0); s.quadraticCurveTo(w * (.6 + belly), -l * .62, -w * .32, -l); s.lineTo(-w * .5, -l * .8); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2);
};
// Hepsinde avuç 0 noktasında, uç -y yönünde
export const WEAPONS: Kind[] = [
  { id: 'bicak', name: 'Bursa bıçağı', short: 'Bıçak', mode: 'sapla', len: .5, hit: .17, uses: 5, reach: 2, make: () => { const g = new THREE.Group(); add(g, blade(.05, .3, .009, .3), STEEL, -.075); add(g, blade(.018, .26, .011, .1), EDGE, -.08, .016); add(g, new THREE.CapsuleGeometry(.018, .1, 3, 8), WOOD, 0); add(g, new THREE.BoxGeometry(.075, .016, .034), BRASS, -.07); add(g, new THREE.SphereGeometry(.021, 8, 6), BRASS, .068); return g; } },
  { id: 'sis', name: 'Kebap şişi', short: 'Şiş', mode: 'sapla', len: .5, hit: .17, uses: 4, reach: 2.7, make: () => { const g = new THREE.Group(); add(g, new THREE.BoxGeometry(.022, .62, .008), STEEL, -.36); add(g, new THREE.ConeGeometry(.0156, .12, 4), EDGE, -.72, 0, Math.PI); add(g, new THREE.CapsuleGeometry(.017, .11, 3, 8), RED, 0); add(g, new THREE.TorusGeometry(.03, .007, 6, 14), STEEL, .1); return g; } },
  { id: 'makas', name: 'Terzi makası', short: 'Makas', mode: 'sapla', len: .5, hit: .17, uses: 3, reach: 1.9, make: () => { const g = new THREE.Group(); for (const s of [-1, 1]) { add(g, blade(.028, .25, .006, .1), s > 0 ? STEEL : EDGE, -.06, s * .006, s * .05); add(g, new THREE.TorusGeometry(.033, .009, 6, 14), WOOD, .05, s * .034); } add(g, new THREE.SphereGeometry(.013, 8, 6), BRASS, -.06); return g; } },
  { id: 'sopa', name: 'Çivili sopa', short: 'Çivili sopa', mode: 'savur', len: .68, hit: .25, uses: 10, reach: 2.3, make: () => {
    const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.021, .02, .3, 10), RED, -.02); add(g, new THREE.CylinderGeometry(.046, .021, .62, 12), BAT, -.47).rotation.x = Math.PI; add(g, new THREE.SphereGeometry(.046, 12, 8), BAT, -.78); add(g, new THREE.SphereGeometry(.03, 10, 6), BAT, .135);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -.5 - (i / 26) * .28, r = .042, n = new THREE.Mesh(NAIL, STEEL); n.position.set(Math.cos(a) * (r + .024), y, Math.sin(a) * (r + .024)); n.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), i % 3 * .15 - .15, Math.sin(a)).normalize()); g.add(n); }
    for (const y of [-.36, -.41]) { const o = add(g, new THREE.TorusGeometry(.036, .006, 5, 14), STEEL, y); o.rotation.x = Math.PI / 2; } return g; } },
  { id: 'tabanca', name: 'Tabanca', short: 'Tabanca', mode: 'ates', len: .36, hit: .06, uses: 8, reach: 24, make: () => { // namlu -y, kabza +z
    const g = new THREE.Group(), b = (m: THREE.Material, w: number, h: number, d: number, y: number, z: number, rx = 0) => { const o = add(g, new THREE.BoxGeometry(w, h, d), m, y); o.position.z = z; o.rotation.x = rx; };
    b(GUN, .034, .21, .042, -.08, -.045); b(DARK, .03, .17, .026, -.06, -.014); b(DARK, .032, .05, .12, .0, .035, -.16); b(WOOD, .036, .044, .09, .003, .04, -.16); b(GUN, .008, .012, .014, -.17, -.072); b(DARK, .01, .05, .008, -.055, .024); return g; } },
  // Kahramanların kendi silahları: yerde bulunmaz, tükenmez
  { id: 'mizrak', name: 'Mızrak', short: 'Mızrak', mode: 'durt', len: .56, hit: .2, uses: 9, reach: 3.7, make: () => { // el 0 noktasında, uç -y yönünde
    const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.017, .019, 1.75, 9), WOOD, -.12); add(g, blade(.075, .3, .014, 0), STEEL, -1.0); add(g, blade(.02, .27, .02, 0), EDGE, -1.0); add(g, new THREE.CylinderGeometry(.026, .02, .09, 9), BRASS, -.97);
    add(g, new THREE.ConeGeometry(.055, .17, 9), RED, -.86); for (const y of [-.12, .3]) add(g, new THREE.CylinderGeometry(.023, .023, .14, 9), RED, y); add(g, new THREE.ConeGeometry(.02, .1, 8), STEEL, .8); return g; } },
  { id: 'balta', name: 'Balta', short: 'Balta', mode: 'savur', len: .84, hit: .33, uses: 9, reach: 2.6, extra: 2, make: () => { // ağzı +x yönünde
    const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-.05, .05); s.lineTo(.06, .055); s.quadraticCurveTo(.13, .07, .2, .15); s.quadraticCurveTo(.25, 0, .2, -.17); s.quadraticCurveTo(.12, -.07, .06, -.055); s.lineTo(-.05, -.05);
    add(g, new THREE.CylinderGeometry(.021, .019, .92, 9), WOOD, -.32); add(g, new THREE.ExtrudeGeometry(s, { depth: .034, bevelEnabled: false }).translate(0, 0, -.017), STEEL, -.7);
    const e = new THREE.Shape(); e.moveTo(.2, .15); e.quadraticCurveTo(.25, 0, .2, -.17); e.lineTo(.18, -.13); e.quadraticCurveTo(.215, 0, .18, .115); add(g, new THREE.ExtrudeGeometry(e, { depth: .04, bevelEnabled: false }).translate(0, 0, -.02), EDGE, -.7);
    add(g, new THREE.CylinderGeometry(.027, .027, .13, 9), RED, 0); add(g, new THREE.SphereGeometry(.028, 9, 7), WOOD, .14); return g; } },
  { id: 'yay', name: 'Yay', short: 'Yay', mode: 'ok', len: .42, hit: .26, uses: 9, reach: 26, reload: .95, make: () => { // sol elde: kollar z ekseninde, ok -y yönüne gider
    const g = new THREE.Group(), v = (y: number, z: number) => new THREE.Vector3(0, y, z);
    for (const k of [-1, 1]) { g.add(Object.assign(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 0), v(-.045, k * .16), v(.02, k * .4), v(.15, k * .57), v(.12, k * .67)]), 18, .0165, 7), WOOD), { castShadow: true })); const t = add(g, new THREE.SphereGeometry(.022, 8, 6), BRASS, .12); t.position.z = k * .67; }
    const h = add(g, new THREE.CylinderGeometry(.025, .025, .15, 9), RED, 0); h.rotation.x = Math.PI / 2;
    for (const k of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(.007, 1, .007), EDGE); t.name = `kiris${k}`; g.add(t); }
    const a = arrow(); a.name = 'ok'; g.add(a); bend(g, 0, true); return g; } },
];
/** Ok: gez 0 noktasında, uç -y yönünde. */
export function arrow() { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.008, .008, .78, 6), BAT, -.39); add(g, new THREE.ConeGeometry(.02, .08, 5), STEEL, -.81, 0, Math.PI); for (const a of [0, 1.05, 2.1]) { const f = add(g, new THREE.BoxGeometry(.055, .12, .003), RED, -.09); f.rotation.y = a; } return g; }
/** Kirişi çeker. pull 0-1, ready: ok takılı mı. */
export function bend(g: THREE.Object3D, pull: number, ready: boolean) {
  const y = .12 + pull * .42; for (const k of [-1, 1]) { const t = g.getObjectByName(`kiris${k}`)!, dy = y - .12, dz = .67; t.position.set(0, (y + .12) / 2, k * dz / 2); t.scale.y = Math.hypot(dy, dz); t.rotation.x = Math.atan2(-k * dz, dy); }
  const a = g.getObjectByName('ok')!; a.visible = ready; a.position.y = y;
}
/** Havadaki oklar. */
export class Arrows {
  private list = Array.from({ length: 6 }, () => ({ mesh: arrow(), v: new THREE.Vector3(), left: 0, hit: null as null | (() => void) })); private next = 0; private down = new THREE.Vector3(0, -1, 0);
  constructor(scene: THREE.Scene) { for (const a of this.list) { a.mesh.visible = false; scene.add(a.mesh); } }
  clear() { for (const a of this.list) { a.left = 0; a.hit = null; a.mesh.visible = false; } }
  fire(from: THREE.Vector3, to: THREE.Vector3, hit: (() => void) | null) { const a = this.list[this.next++ % this.list.length]; a.hit?.(); a.v.copy(to).sub(from); const d = a.v.length(); a.v.multiplyScalar(48 / d); a.left = d / 48; a.hit = hit; a.mesh.position.copy(from); a.mesh.quaternion.setFromUnitVectors(this.down, a.v.clone().normalize()); a.mesh.visible = true; }
  step(dt: number) { for (const a of this.list) if (a.left > 0) { a.left -= dt; a.mesh.position.addScaledVector(a.v, dt); if (a.left <= 0) { a.mesh.visible = false; const h = a.hit; a.hit = null; h?.(); } } }
}

/** Namlu alevi, mermi izi ve kısa ışık. */
export class Shot {
  private flash = new THREE.Mesh(new THREE.OctahedronGeometry(.13, 0), new THREE.MeshBasicMaterial({ color: '#ffe08a' })); private line = new THREE.Mesh(new THREE.BoxGeometry(.018, .018, 1), new THREE.MeshBasicMaterial({ color: '#fff1b8', transparent: true })); private light = new THREE.PointLight('#ffc060', 0, 12, 1.6); private t = 0;
  constructor(scene: THREE.Scene) { this.flash.visible = this.line.visible = false; scene.add(this.flash, this.line, this.light); }
  fire(a: THREE.Vector3, b: THREE.Vector3) { this.t = .09; this.flash.position.copy(a); this.light.position.copy(a); this.line.position.copy(a).add(b).multiplyScalar(.5); this.line.scale.z = a.distanceTo(b); this.line.lookAt(b); }
  update(dt: number) { this.t = Math.max(0, this.t - dt); this.flash.visible = this.t > .03; this.line.visible = this.t > 0; this.flash.rotation.z += 2; this.flash.scale.setScalar(.6 + Math.random() * .9); this.light.intensity = this.t > 0 ? 60 : 0; }
}

/** Vuruş anındaki mürekkep sıçraması ve yerde kalan leke. */
export class Splash {
  private drops: THREE.InstancedMesh; private pools: THREE.InstancedMesh; private p: { x: THREE.Vector3; v: THREE.Vector3; s: number }[] = []; private next = 0; private pool = 0;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3();
  constructor(scene: THREE.Scene) {
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#4a120e' }), 120);
    const g = new THREE.CircleGeometry(1, 22), a = g.attributes.position; for (let i = 1; i < a.count; i++) { const k = .72 + .28 * Math.sin(i * 2.3) * Math.cos(i * 1.1); a.setXY(i, a.getX(i) * k, a.getY(i) * k); } a.setXYZ(a.count - 1, a.getX(1), a.getY(1), 0);
    this.pools = new THREE.InstancedMesh(g.rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3d120e', roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }), 60);
    this.drops.frustumCulled = this.pools.frustumCulled = false; scene.add(this.drops, this.pools);
    for (let i = 0; i < 120; i++) this.p.push({ x: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), s: 0 });
    this.clear();
  }
  clear() { this.m.makeScale(0, 0, 0); for (let i = 0; i < 60; i++) this.pools.setMatrixAt(i, this.m); this.pools.instanceMatrix.needsUpdate = true; for (const d of this.p) d.s = 0; }
  burst(at: THREE.Vector3, dx: number, dz: number) {
    for (let i = 0; i < 22; i++) { const d = this.p[this.next++ % 120]; d.x.copy(at); d.v.set(dx * 2.2 + (Math.random() - .5) * 3, 1 + Math.random() * 2.6, dz * 2.2 + (Math.random() - .5) * 3); d.s = .012 + Math.random() ** 2 * .04; }
  }
  stain(x: number, z: number) { this.m.compose(this.s.set(x, .018, z), this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6), new THREE.Vector3(.36, 1, .3).multiplyScalar(.8 + Math.random() * .5)); this.pools.setMatrixAt(this.pool++ % 60, this.m); this.pools.instanceMatrix.needsUpdate = true; }
  update(dt: number) {
    this.p.forEach((d, i) => { if (d.s) { d.v.y -= 11 * dt; d.x.addScaledVector(d.v, dt); if (d.x.y < .01) d.s = 0; } this.drops.setMatrixAt(i, this.m.compose(d.x, this.q.identity(), this.s.setScalar(d.s))); }); this.drops.instanceMatrix.needsUpdate = true;
  }
}
