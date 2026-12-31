// Binilen arabalar: basit ama akıcı bir sürüş. Duvara, tezgâha ve otobüse çarpar, zombileri ezer.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

export type Surus = { gaz: number; yon: number; fren: boolean };
export const TEPE = 17;
export class Araba {
  v = 0; hp = 100; teker = 0; readonly govde: RAPIER.RigidBody; x: number; z: number; yaw: number; sars = 0;
  constructor(private dunya: RAPIER.World, readonly mesh: THREE.Object3D, readonly ilk: { x: number; z: number; yaw: number }) {
    this.x = ilk.x; this.z = ilk.z; this.yaw = ilk.yaw; this.govde = dunya.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()); dunya.createCollider(RAPIER.ColliderDesc.cuboid(.86, .75, 2.1).setFriction(.2), this.govde); this.yerlestir(true);
  }
  sifirla() { Object.assign(this, { x: this.ilk.x, z: this.ilk.z, yaw: this.ilk.yaw, v: 0, hp: 100, sars: 0 }); this.yerlestir(true); }
  get bozuk() { return this.hp <= 0; }
  ileri() { return { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) }; }
  yerlestir(hemen = false) {
    const p = { x: this.x, y: .8, z: this.z }, q = { x: 0, y: Math.sin(this.yaw / 2), z: 0, w: Math.cos(this.yaw / 2) }; if (hemen) { this.govde.setTranslation(p, true); this.govde.setRotation(q, true); } else { this.govde.setNextKinematicTranslation(p); this.govde.setNextKinematicRotation(q); }
    this.mesh.position.set(this.x, 0, this.z); this.mesh.rotation.set(0, this.yaw, 0);
  }
  /** Gövdenin herhangi bir yeri engele değiyor mu? */
  carpar(x: number, z: number, yaw: number, engel: (x: number, z: number) => boolean) { if (this.serbest) return engel(x, z); const s = Math.sin(yaw), c = Math.cos(yaw); for (const u of [-2.05, -.9, .9, 2.05]) for (const w of [-.86, .86]) if (engel(x - s * u + c * w, z - c * u - s * w)) return true; return false; }
  private serbest = false;
  /** Bir adım. Çarpma hızını döndürür (0: çarpmadı). */
  adim(dt: number, s: Surus, engel: (x: number, z: number) => boolean) {
    this.serbest = false; this.serbest = this.carpar(this.x, this.z, this.yaw, engel); // sıkıştıysa çıkmasına izin ver
    const tepe = TEPE * (this.hp < 35 ? .65 : 1); let a = 0; if (s.gaz > 0) a = this.v < 0 ? 24 : 11 * (1 - this.v / tepe); else if (s.gaz < 0) a = this.v > 0 ? -24 : -9 * (1 + this.v / 6); a -= this.v * .35; if (s.fren) a -= Math.sign(this.v) * 22; this.v += a * dt; if (!s.gaz && Math.abs(this.v) < .15) this.v = 0;
    const tut = Math.min(1, Math.abs(this.v) / 5) * (1.9 - Math.abs(this.v) * .045), yeni = this.yaw + s.yon * tut * Math.sign(this.v || 1) * dt; let vurus = 0;
    const yan = { x: Math.cos(this.yaw), z: -Math.sin(this.yaw) }, dene = (x: number, z: number, y: number) => { if (this.carpar(x, z, y, engel)) return false; this.x = x; this.z = z; this.yaw = y; return true; };
    if (yeni !== this.yaw && !dene(this.x, this.z, yeni)) for (const k of [.06, -.06, .14, -.14]) if (dene(this.x + yan.x * k, this.z + yan.z * k, yeni)) break;
    const f = this.ileri(), dx = f.x * this.v * dt, dz = f.z * this.v * dt;
    if (!this.carpar(this.x + dx, this.z + dz, this.yaw, engel)) { this.x += dx; this.z += dz; }
    else { const h = Math.abs(this.v); let siyrildi = false; if (h > .3) for (const [k, y] of [[.08, 0], [-.08, 0], [.08, -.035], [-.08, .035], [.16, -.06], [-.16, .06]]) if (dene(this.x + dx + yan.x * k, this.z + dz + yan.z * k, this.yaw + y * Math.sign(this.v))) { siyrildi = true; this.v *= .985; vurus = h > 9 ? 2 : 0; break; } // köşeyi sıyırıp geçer
      if (siyrildi) { /* yolda */ } else if (!this.carpar(this.x + dx, this.z, this.yaw, engel)) { this.x += dx; vurus = Math.abs(f.z) * h; } else if (!this.carpar(this.x, this.z + dz, this.yaw, engel)) { this.z += dz; vurus = Math.abs(f.x) * h; } else vurus = h; if (!siyrildi) this.v *= vurus > h * .6 ? -.22 : .985; if (vurus > 6) this.hp -= (vurus - 4) * 1.1; }
    this.sars = Math.max(0, this.sars - dt * 3); this.teker += this.v * dt; this.yerlestir(); return vurus;
  }
}
