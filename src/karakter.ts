// Zombiler ve oyuncu: figurler.glb içindeki gövdeler, iskelet, çizgi roman gölgesi ve konturu.
// Gövdeler models/figurler.py ile üretilir.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

type Joint = 'hips' | 'chest' | 'head' | 'armL' | 'armR' | 'foreL' | 'foreR' | 'legL' | 'legR' | 'shinL' | 'shinR';
export type Look = { kind: string; tint: THREE.ColorRepresentation };
export const ZOMBIES = ['haki', 'gomlek', 'murdum', 'kel', 'yasli', 'etekli', 'kot', 'usta', 'hirka', 'ekose', 'uzunsac'];
export const HERO = 'oyuncu';

// Sıra, figurler.py içindeki kemik numaralarıyla aynı olmalı
const JOINTS: [Joint, Joint | null, number, number, number][] = [
  ['hips', null, 0, .95, 0], ['chest', 'hips', 0, .1, 0], ['head', 'chest', 0, .45, .02],
  ['armL', 'chest', -.19, .375, .012], ['armR', 'chest', .19, .375, .012], ['foreL', 'armL', 0, -.28, 0], ['foreR', 'armR', 0, -.28, 0],
  ['legL', 'hips', -.09, -.03, 0], ['legR', 'hips', .09, -.03, 0], ['shinL', 'legL', -.008, -.42, 0], ['shinR', 'legR', .008, -.42, 0],
];
const BIND_ARM = THREE.MathUtils.degToRad(35);

export class Rig {
  root = new THREE.Object3D();
  j = {} as Record<Joint, THREE.Bone>;
  bones: THREE.Bone[] = [];
  skeleton: THREE.Skeleton;
  phase = 0;
  constructor() {
    this.root.rotation.order = 'YXZ';
    for (const [name, parent, x, y, z] of JOINTS) { const b = new THREE.Bone(); b.position.set(x, y, z); (parent ? this.j[parent] : this.root).add(b); this.j[name] = b; this.bones.push(b); }
    this.j.armL.rotation.z = -BIND_ARM; this.j.armR.rotation.z = BIND_ARM;
    this.root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(this.bones);
  }
  /** Yürüme ve koşma. amp: adım açısı, lean: öne eğilme. */
  stride(amp: number, lean: number, armAmp = amp) {
    const { j, phase } = this, s = Math.sin(phase);
    j.legL.rotation.x = s * amp + lean * .25; j.legR.rotation.x = -s * amp + lean * .25;
    j.shinL.rotation.x = -Math.max(.06, Math.cos(phase) * amp * 1.5 + amp * .35); j.shinR.rotation.x = -Math.max(.06, -Math.cos(phase) * amp * 1.5 + amp * .35);
    j.hips.position.y = .95 + Math.abs(Math.cos(phase)) * amp * .07 - amp * .05;
    j.hips.rotation.set(-lean * .3, s * amp * .16, 0); j.chest.rotation.set(-lean * .7, -s * amp * .3, 0); j.head.rotation.set(lean * .75, 0, 0);
    j.armL.rotation.set(-s * armAmp, 0, -.12); j.armR.rotation.set(s * armAmp, 0, .12);
    j.foreL.rotation.x = j.foreR.rotation.x = .25 + armAmp * 1.25;
  }
}

export type Figure = { near: THREE.BufferGeometry; far: THREE.BufferGeometry; map: THREE.Texture };
export async function loadFigures(url = import.meta.env.BASE_URL + 'models/figurler.glb') {
  const packed = (globalThis as { __GLB?: string }).__GLB, loader = new GLTFLoader(); // tek parça sürümde dosya sayfanın içinde gelir
  const gltf = packed ? await loader.parseAsync(Uint8Array.from(atob(packed), c => c.charCodeAt(0)).buffer, '') : await loader.loadAsync(url), out = new Map<string, Figure>();
  gltf.scene.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    const [kind, lod] = o.name.split('_'), f = out.get(kind) ?? {} as Figure;
    f.map = (o.material as THREE.MeshStandardMaterial).map!; f.map.anisotropy = 4; f[lod === 'yakin' ? 'near' : 'far'] = o.geometry; out.set(kind, f);
  });
  return out;
}

// Dört basamaklı gölge: çizim hissi buradan gelir
const ramp = new THREE.DataTexture(new Uint8Array([105, 160, 215, 255]), 4, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const INK = new THREE.MeshBasicMaterial({ color: '#0d0808', side: THREE.BackSide });
// Kontur kalınlığı uzaklıkla artar ki ekranda aynı kalsın
INK.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * inkWidth;').replace('#include <common>', '#include <common>\nuniform float inkWidth;'); s.uniforms.inkWidth = { value: .0045 }; };

export class Crowd {
  private items: { rig: Rig; near: THREE.SkinnedMesh; ink: THREE.SkinnedMesh; far: THREE.SkinnedMesh }[];
  constructor(scene: THREE.Scene, rigs: Rig[], looks: Look[], figures: Map<string, Figure>) {
    this.items = rigs.map((rig, i) => {
      const f = figures.get(looks[i].kind)!, mat = new THREE.MeshToonMaterial({ map: f.map, gradientMap: ramp, color: looks[i].tint });
      const make = (g: THREE.BufferGeometry, m: THREE.Material, shadow: boolean) => {
        const mesh = new THREE.SkinnedMesh(g, m); mesh.bind(rig.skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = shadow; scene.add(mesh); return mesh;
      };
      return { rig, near: make(f.near, mat, true), ink: make(f.near, INK, false), far: make(f.far, mat, true) };
    });
  }
  dispose() { for (const i of this.items) for (const m of [i.near, i.ink, i.far]) { m.removeFromParent(); if (m.material !== INK) (m.material as THREE.Material).dispose(); } }
  private view = new THREE.Vector3(); private to = new THREE.Vector3();
  update(camera: THREE.Camera) {
    camera.getWorldDirection(this.view);
    for (const { rig, near, ink, far } of this.items) {
      const d = this.to.subVectors(rig.root.position, camera.position).length(), seen = rig.root.scale.y > .1 && d < 95 && (d < 5 || this.to.dot(this.view) > 0), close = d < 13;
      near.visible = ink.visible = seen && close; far.visible = seen && !close;
      if (seen) rig.root.updateMatrixWorld(true);
    }
  }
}
