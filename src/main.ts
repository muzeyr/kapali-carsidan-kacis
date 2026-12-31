// Kapalı Çarşı'dan kaçış: oyun döngüsü, oyuncu, zombiler, kamera, ekran.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { arabaDolu, COLS, EXITS, Field, ROWS, START, cellAt, cx, cz, debris, gecitler, isShop, kapidan, katAt, katlar, open, props, rng, sees, shelters, solid, stalls, streetName, startX, streets, trace } from './harita';
import { bolum, bolumAdi, type Grup, kahraman, kahramanSec, karakterler } from './bolum';
import { openEditor } from './duzenle';
import { Gorevler, Verenler, esya, evNo, type Baglam } from './gorev';
import { openGallery, portreler } from './galeri';
import { buildShelters } from './siginak';
import { drawMini } from './mini';
import { Araba } from './araba';
import { buildBazaar, parca } from './carsi';
import { buildLight } from './isik';
import { Ink } from './cizim';
import { Crowd, HERO, Rig, ZOMBIES, loadFigures, type Look } from './karakter';
import { Arrows, Shot, Splash, WEAPONS, bend } from './silah';
import { motor, pauseAudio, sfx, startAudio, toggleMute } from './ses';

const params = new URLSearchParams(location.search), TEST = params.has('test');
// ---- ayarlar ------------------------------------------------------------------------
const STEP = 1 / 60, WALK = 4.4, SPRINT = 7, JUMP = 7.2, GRAVITY = 20;
let LIVES = 4; // kozalar ve yan görevler artırır
const STAMINA_USE = .22, STAMINA_GAIN = .16, SHOVE_COST = .22, SHOVE_WAIT = 1.2;
const ROAMERS = Number(params.get('zombi') ?? bolum.gezen), GROUPS = [...shelters.map(h => h.group), ...bolum.gruplar.map(g => ({ x: cx(g.c), z: cz(g.r), rx: g.rx, rz: g.rz, n: g.sayi }))], BIG = Boolean(bolum.gorevler?.length), RESERVE = BIG ? 30 : 12, WAVE = 10, BAG = 5;
// Büyük bölümde yalnız ilk grup baştan hazırdır, ötekiler oyuncu yaklaşınca çağrılır.
const STATIC = GROUPS.map((g, i) => BIG && i ? 0 : g.n);
const SIGHT = 15, HEAR = 9, FORGET = 7;

await RAPIER.init();
const figures = await loadFigures();
const $ = (id: string) => document.getElementById(id)!;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .15, 220);
const ink = new Ink(renderer);
const updateLight = buildLight(scene, buildBazaar(scene));

// ---- fizik: sabit çarşı ------------------------------------------------------------
const world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 }); world.timestep = STEP;
const fixed = (hx: number, hy: number, hz: number, x: number, y: number, z: number) =>
  world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(.3));
fixed(COLS * 3 + 6, .5, ROWS * 3 + 6, cx((COLS - 1) / 2), -.5, cz(ROWS / 2));
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!open(c, r) && !isShop(c, r)) { const h = debris(c, r) ? 1.2 : 4; fixed(3, h, 3, cx(c), h, cz(r)); }
for (const p of props) fixed(p.w / 2, p.h / 2, p.d / 2, p.x, p.h / 2, p.z);
for (const s of stalls) fixed(s.w / 2, .43, s.d / 2, s.x, .43, s.z);

for (const h of shelters) {
  const t = h.type === 'bus' ? .06 : .15, H = 1.6; // dört duvar: biri kepenk ya da kapı
  fixed(h.hw + t * 2, H, t, h.x, H, h.z - h.hd - t); fixed(h.hw + t * 2, H, t, h.x, H, h.z + h.hd + t); fixed(t, H, h.hd, h.x - h.hw - t, H, h.z); fixed(t, H, h.hd, h.x + h.hw + t, H, h.z);
  if (h.floor) fixed(h.hw, h.floor / 2, h.hd, h.x, h.floor / 2, h.z);
}
const nearShelter = (x: number, z: number, d: number) => shelters.some(h => Math.hypot(h.door.x - x, h.door.z - z) < d || (h.type === 'bus' && Math.abs(x - h.x) < h.hw + 1 && Math.abs(z - h.z) < h.hd + 1));

// ---- devrilebilen kasalar ----------------------------------------------------------
const crateSpots: THREE.Vector3[] = [];
{
  const rnd = rng(77);
  for (const { c, r } of streets) if (r > 0 && r < START.r && rnd() < (BIG ? .13 : .3)) {
    const x = cx(c) + (rnd() - .5) * 3.4, z = cz(r) + (rnd() - .5) * 3.4;
    if (stalls.some(s => Math.abs(s.x - x) < s.w / 2 + .5 && Math.abs(s.z - z) < s.d / 2 + .5)) continue;
    if (nearShelter(x, z, 4) || props.some(p => Math.abs(p.x - x) < p.w / 2 + .6 && Math.abs(p.z - z) < p.d / 2 + .6)) continue;
    crateSpots.push(new THREE.Vector3(x, .27, z), new THREE.Vector3(x + .05, .8, z + .04));
  }
}
const crateMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.52, .52, .52), new THREE.MeshStandardMaterial({ roughness: .8 }), crateSpots.length);
crateMesh.castShadow = crateMesh.receiveShadow = true; crateMesh.frustumCulled = false; scene.add(crateMesh);
const crates = crateSpots.map((p, i) => {
  crateMesh.setColorAt(i, new THREE.Color(['#8d7350', '#75603f', '#9a8260'][i % 3]));
  const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setLinearDamping(.4).setAngularDamping(.6));
  world.createCollider(RAPIER.ColliderDesc.cuboid(.26, .26, .26).setDensity(.35), b);
  return b;
});

// ---- oyuncu ve zombiler --------------------------------------------------------------
const body = (mass: number) => {
  const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().lockRotations().setCanSleep(false));
  world.createCollider(RAPIER.ColliderDesc.capsule(.55, .3).setFriction(0).setMass(mass), b);
  return b;
};
const FOOT = .85; // kapsül merkezinin ayaktan yüksekliği
const player = { body: body(60), rig: new Rig(), yaw: 0, lives: LIVES, stamina: 1, tired: false, safe: 0, shoveWait: 0, shoveT: 1, grounded: true, speed: 0, pos: new THREE.Vector3(), weapon: -1, inv: WEAPONS.map(() => 0), stabT: 9, stabWait: 0, target: null as Zombie | null, kills: 0, bag: [] as number[], erzak: 0, eat: 0 };

type Zombie = { body: RAPIER.RigidBody; rig: Rig; yaw: number; speed: number; alert: number; stun: number; attack: number; home: THREE.Vector3; aim: { x: number; z: number }; think: number; moan: number; seed: number; pos: THREE.Vector3; hold: number; size: THREE.Vector3; dead: number; fall: number; sid: number; gait: number; who: typeof cast[number]; hp: number; yer: number; patron: string };
const cast = Object.values(karakterler).filter(k => k.tur === 'zombi' && k.oran > 0 && figures.has(k.govde));
let hero = karakterler[kahraman()], own = 0;
let playerCrowd: Crowd;
function setHero(id: string) { // başlangıç ekranında seçilen kahraman ve kendi silahı
  hero = karakterler[id]; own = Math.max(0, WEAPONS.findIndex(w => w.id === hero.silah)); playerCrowd?.dispose();
  playerCrowd = new Crowd(scene, [player.rig], [{ kind: figures.has(hero.govde) ? hero.govde : HERO, tint: hero.ton }], figures);
}
setHero(kahraman());
const kit = () => WEAPONS.map((_, i) => i === own ? Infinity : 0), slots = () => player.bag;
const zombies: Zombie[] = [], looks: Look[] = [];
{
  const rnd = rng(5), pick = (a: string[]) => a[Math.floor(rnd() * a.length)];
  for (let i = 0; i < ROAMERS + STATIC.reduce((a, n) => a + n, 0) + RESERVE; i++) {
    zombies.push({ body: body(45), rig: new Rig(), yaw: 0, speed: 0, alert: 0, stun: 0, attack: 0, home: new THREE.Vector3(), aim: { x: 0, z: 0 }, think: 0, moan: 0, seed: rnd() * 10, pos: new THREE.Vector3(), hold: 0, size: new THREE.Vector3(1, 1, 1), dead: 0, fall: 1, sid: -1, gait: rnd(), who: cast[0], hp: 1, yer: -1, patron: '' });
    const total = cast.reduce((a, k) => a + k.oran, 0); let q = i < cast.length ? -1 : rnd() * total; const who = q < 0 ? cast[i] : cast.find(k => (q -= k.oran) < 0) ?? cast[0]; // ilk sırada herkes bir kez çıkar
    zombies[i].who = who; zombies[i].size.set(who.en, who.boy * (.95 + rnd() * .1), who.en).multiplyScalar(.97 + rnd() * .07);
    looks.push({ kind: who.govde, tint: new THREE.Color(pick(['#ffffff', '#e9e2d2', '#dfe6e2', '#f2ddd0', '#cfcabb'])).multiply(new THREE.Color(who.ton)) });
  }
  for (const [id, k] of Object.entries(karakterler)) if (k.patron && figures.has(k.govde)) { zombies.push({ ...zombies[0], body: body(140), rig: new Rig(), home: new THREE.Vector3(), aim: { x: 0, z: 0 }, pos: new THREE.Vector3(), size: new THREE.Vector3(k.en, k.boy, k.en), who: k, patron: id, dead: 99, seed: 3 }); looks.push({ kind: k.govde, tint: k.ton }); }
}
const zombieCrowd = new Crowd(scene, zombies.map(z => z.rig), looks, figures);

// ---- sivri aletler -----------------------------------------------------------------
const PICKUPS = BIG ? 40 : 18, LOOT = BIG ? [3, 4, 1, 6, 3, 7, 0, 4, 5, 2] : [3, 0, 1, 4, 2, 3, 0, 4, 1];
const splash = new Splash(scene);
const shot = new Shot(scene), arrows = new Arrows(scene);
const weaponNow = () => WEAPONS[player.weapon], busy = () => player.weapon >= 0 && player.stabT < weaponNow().len;
function choose(k: number) { if (k >= 0 && k !== player.weapon && player.inv[k] > 0 && !busy()) { player.weapon = k; player.stabT = 9; sfx.click(); } }
function nextWeapon(step: number) { const b = player.bag; if (b.length > 1) choose(b[(b.indexOf(player.weapon) + step + b.length) % b.length]); }
function take(k: number, n: number) { // en çok BAG silah taşınır
  if (!player.bag.includes(k)) { if (player.bag.length >= BAG) return false; player.bag.push(k); } if (Number.isFinite(player.inv[k])) player.inv[k] = Math.min(WEAPONS[k].uses * 2, player.inv[k] + n); return true;
}
function drop() { const k = player.weapon; if (k === own || k < 0 || busy()) { notice('Kendi silahını bırakamazsın'); return; } player.inv[k] = 0; player.bag = player.bag.filter(q => q !== k); player.weapon = own; notice(`${WEAPONS[k].name} bırakıldı`); sfx.click(); }
function eat() { if (!player.erzak || player.eat > 0) return; if (player.lives >= LIVES) { notice('Canın tam'); return; } player.erzak--; player.lives++; player.eat = 1; sfx.pick(); notice('Erzak yedin, bir can kazandın'); }
const far = (k = player.weapon) => k >= 0 && (WEAPONS[k].mode === 'ates' || WEAPONS[k].mode === 'ok');
const inHand = WEAPONS.map(w => { const g = w.make(); g.matrixAutoUpdate = false; g.visible = false; scene.add(g); return g; });
const grip = new THREE.Matrix4().compose(new THREE.Vector3(0, -.335, -.012), new THREE.Quaternion().setFromEuler(new THREE.Euler(.42, 0, 0)), new THREE.Vector3(1.25, 1.25, 1.25));
const gripGun = new THREE.Matrix4().compose(new THREE.Vector3(0, -.345, -.01), new THREE.Quaternion(), new THREE.Vector3(1.25, 1.25, 1.25));
const turn = new THREE.Matrix4();
const ring = new THREE.RingGeometry(.34, .44, 28).rotateX(-Math.PI / 2), ringMat = new THREE.MeshBasicMaterial({ color: '#f0b429', transparent: true, opacity: .9 });
const pickups = Array.from({ length: PICKUPS }, (_, i) => {
  const kind = LOOT[i % LOOT.length], group = new THREE.Group(), tool = WEAPONS[kind].make(), halo = new THREE.Mesh(ring, ringMat);
  tool.scale.setScalar(WEAPONS[kind].id === 'mizrak' ? .85 : WEAPONS[kind].id === 'yay' || WEAPONS[kind].id === 'balta' ? 1.2 : WEAPONS[kind].mode === 'savur' ? 1.35 : WEAPONS[kind].mode === 'ates' ? 2.4 : 1.9); tool.position.y = 1.15; halo.position.y = .03; group.add(tool, halo); scene.add(group);
  return { kind, group, tool, on: true };
});
function placePickups() {
  const taken: { x: number; z: number }[] = [], spots = streets.filter(s => Math.hypot(cx(s.c) - startX, cz(s.r)) > 9).sort((a, b) => toExit.at(cx(b.c), cz(b.r)) - toExit.at(cx(a.c), cz(a.r)));
  pickups.forEach((p, i) => {
    let x = startX + 1.2, z = -5; // ilki hemen başta: hareketi öğretir
    if (i) for (let k = 0; k < 60; k++) { const s = spots[Math.floor((i - 1 + rnd()) / (PICKUPS - 1) * spots.length)]; x = cx(s.c) + (rnd() - .5) * 3.6; z = cz(s.r) + (rnd() - .5) * 3.6; if (!blockedAt(x, z) && !taken.some(t => Math.hypot(t.x - x, t.z - z) < 7)) break; }
    taken.push({ x, z }); p.on = true; p.group.visible = true; p.group.position.set(x, 0, z);
  });
}
// ---- görevler ve erzak ----------------------------------------------------------------
const missions = new Gorevler(scene, figures, bolum.gorevler ?? []), yanlar = bolum.yanGorevler ?? [], yan = new Gorevler(scene, figures, []), verenler = new Verenler(scene, figures, yanlar), SUPPLIES = BIG ? 14 : 4;
const supplies = Array.from({ length: SUPPLIES }, () => { const g = esya('erzak'); scene.add(g); return { g, on: true }; });
function placeSupplies() { const spots = streets.filter(s => Math.hypot(cx(s.c) - startX, cz(s.r)) > 20).sort((a, b) => toExit.at(cx(b.c), cz(b.r)) - toExit.at(cx(a.c), cz(a.r))); supplies.forEach((p, i) => { let x = 0, z = 0; for (let k = 0; k < 60; k++) { const s = spots[Math.floor((i + rnd()) / SUPPLIES * spots.length)]; x = cx(s.c) + (rnd() - .5) * 4; z = cz(s.r) + (rnd() - .5) * 4; if (!blockedAt(x, z)) break; } p.on = p.g.visible = true; p.g.position.set(x, 0, z); }); }
const kozalar = (bolum.kozalar ?? []).map(k => { const g = esya('koza'); g.position.set(cx(k.c), 0, cz(k.r)); scene.add(g); return { g, on: true }; });
const kozaSay = () => kozalar.filter(k => !k.on).length, yanBitti = new Set<number>(); let yanNo = -1;
/** Şu an izlenen görev: yan görev alındıysa o. */
const izle = () => yanNo >= 0 ? yan : missions;
// ---- arabalar ------------------------------------------------------------------------
const arabalar = (bolum.arabalar ?? []).map((a, i) => { const m = parca.araba(a.renk ?? ['#c9a227', '#4f7a8c', '#a63d33', '#6a7a4a'][i % 4]); scene.add(m); return new Araba(world, m, { x: cx(a.c), z: cz(a.r), yaw: a.yon ? Math.PI / 2 : 0 }); });
let surulen: Araba | null = null, ezilen = 0, takili = 0;
const yakinAraba = () => surulen || inside >= 0 ? null : arabalar.find(a => !a.bozuk && Math.hypot(a.x - player.pos.x, a.z - player.pos.z) < 2.9) ?? null;
const arabaEngel = (x: number, z: number) => solid(x, z) || props.some(b => Math.abs(b.x - x) < b.w / 2 && Math.abs(b.z - z) < b.d / 2) || stalls.some(b => Math.abs(b.x - x) < b.w / 2 && Math.abs(b.z - z) < b.d / 2) || shelters.some(h => h.type === 'bus' && Math.abs(x - h.x) < h.hw + .1 && Math.abs(z - h.z) < h.hd + .1);
function bin(a: Araba) { surulen = a; a.v = 0; player.body.setEnabled(false); camYaw = a.yaw; sfx.door(); notice('W gaz, S fren, Boşluk el freni, K korna, E in'); }
function in_() { const a = surulen; if (!a) return; const f = a.ileri(); let x = a.x, z = a.z; for (const [u, w] of [[0, -1.7], [0, 1.7], [-3, 0], [3, 0], [0, -2.4], [0, 2.4]]) { const qx = a.x + f.x * u - f.z * w, qz = a.z + f.z * u + f.x * w; if (!arabaEngel(qx, qz) && !solid(qx, qz)) { x = qx; z = qz; break; } } surulen = null; a.v = 0; player.body.setEnabled(true); place(player.body, x, z); player.pos.set(x, 0, z); player.safe = 1; sfx.door(); motor(null); }
function stepAraba(g: { gaz: number; yon: number; fren: boolean }) {
  const a = surulen!; let h = a.adim(STEP, g, arabaEngel);
  for (const o of arabalar) if (o !== a) { const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz); if (d > 3.3 || d < .01) continue; const it = (3.3 - d) * .5, x = o.x + dx / d * it, z = o.z + dz / d * it; if (!o.carpar(x, z, o.yaw, arabaEngel)) { o.x = x; o.z = z; o.yaw += (dx * a.ileri().z - dz * a.ileri().x) / d * it * .25; o.yerlestir(); } else { a.x -= dx / d * it; a.z -= dz / d * it; if (a.carpar(a.x, a.z, a.yaw, arabaEngel)) { a.x += dx / d * it; a.z += dz / d * it; } } if (Math.abs(a.v) > 6) h = Math.max(h, 6); a.v *= .96; } // park etmiş arabayı iter if (h > 5) { sfx.crash(); shake = Math.min(.5, h * .03); for (const z of zombies) if (!z.dead && z.pos.distanceTo(player.pos) < 24) z.alert = FORGET; }
  player.pos.set(a.x, 0, a.z); player.body.setTranslation({ x: a.x, y: FOOT, z: a.z }, true); player.yaw = a.yaw; player.speed = Math.abs(a.v); const f = a.ileri(), hiz = Math.abs(a.v);
  for (const z of zombies) { if (z.dead) continue; const dx = z.pos.x - a.x, dz = z.pos.z - a.z, u = dx * f.x + dz * f.z, w = Math.abs(dx * f.z - dz * f.x); if (Math.abs(u) > 2.6 || w > 1.35) continue;
    if (hiz > 5) { const s = Math.sign(a.v); if (z.patron) { z.stun = 1; z.hp--; } else z.hp = 1; kill(z, f.x * s, f.z * s); slow = 0; if (z.dead) ezilen++; a.v *= .95; a.hp -= z.patron ? 9 : .9; sfx.smash(); z.pos.x += f.x * s * 1.5; z.pos.z += f.z * s * 1.5; if (solid(z.pos.x, z.pos.z)) { z.pos.x -= f.x * s * 1.5; z.pos.z -= f.z * s * 1.5; } } else z.stun = Math.max(z.stun, .1); }
  if (hiz > 7 && tick % 20 === 0) for (const z of zombies) if (!z.dead && z.alert <= 0 && z.pos.distanceTo(player.pos) < 20) z.alert = 3;
  if (a.bozuk) { notice('Araba dağıldı. Kaç!'); sfx.crash(); shake = .5; in_(); }
}
// ---- telsiz, görev kartı, kayıt noktası ------------------------------------------------
let telsizT = 0, kartT = 0; const konusma: { kim: string; soz: string }[] = [];
const telsiz = (h?: { kim: string; soz: string }) => { if (h) konusma.push(h); };
function kart(ust: string, ad: string, alt = '') { $('kart').replaceChildren(...[ust, ad, alt].map((t, i) => { const e = document.createElement(i === 1 ? 'b' : 'span'); e.textContent = t; return e; })); kartT = 3.6; }
type Kayit = { i: number; x: number; z: number; bag: number[]; inv: (number | null)[]; erzak: number; can: number; koza: number[]; yan: number[] };
let kayit: Kayit | null = null; if (BIG && !TEST) try { const k = JSON.parse(localStorage.getItem(`kayit:${bolumAdi}`) ?? 'null') as Kayit | null; if (k && k.i > 0 && k.i < missions.liste.length && k.bag.every(q => WEAPONS[q])) kayit = k; } catch { /* kayıt yok */ }
function kaydet() { if (!BIG) return; const k = katAt(player.pos.x, player.pos.z), p = k ? gecitler.find(g => g.bina === k.bina && !g.kat)!.a : inside >= 0 ? shelters[inside].door : player.pos; kayit = { i: missions.i, x: p.x, z: p.z, bag: [...player.bag], inv: player.inv.map(q => Number.isFinite(q) ? q : null), erzak: player.erzak, can: LIVES, koza: kozalar.flatMap((q, i) => q.on ? [] : [i]), yan: [...yanBitti] }; if (!TEST) try { localStorage.setItem(`kayit:${bolumAdi}`, JSON.stringify(kayit)); } catch { /* kayıt kapalı */ } }
function kayitSil() { kayit = null; try { localStorage.removeItem(`kayit:${bolumAdi}`); } catch { /* kayıt kapalı */ } }
function yukle(k: Kayit) {
  LIVES = k.can; player.lives = LIVES; player.erzak = Math.max(1, k.erzak); player.bag = k.bag.filter(q => q === own || k.inv[q] !== null); if (!player.bag.includes(own)) player.bag.unshift(own); player.inv = WEAPONS.map((_, i) => i === own ? Infinity : player.bag.includes(i) ? k.inv[i] ?? 0 : 0); player.weapon = own;
  k.koza.forEach(i => { if (kozalar[i]) kozalar[i].on = kozalar[i].g.visible = false; }); k.yan.forEach(i => yanBitti.add(i)); missions.liste.forEach((g, i) => { if (i < k.i && g.tur === 'siginak') { missions.i = i; const s = missions.siginak; if (s >= 0) { state[s].state = 'clear'; wake.add(s); for (const z of zombies) if (z.sid === s) { z.sid = -1; z.dead = 99; z.body.setEnabled(false); z.pos.set(0, -20, 0); } } } });
  let [x, z] = [k.x, k.z]; for (let n = 0; blockedAt(x, z) && !nearShelter(x, z, 2) && n < 200; n++) { x = k.x + (rnd() - .5) * 8; z = k.z + (rnd() - .5) * 8; } place(player.body, x, z); player.pos.set(x, 0, z); player.safe = 2.5; missions.git(k.i, { rnd, engel: blockedAt }); goalAt = { x: 1e9, z: 0 }; toPlayer.update(x, z);
  for (const q of zombies) if (!q.dead && q.pos.distanceTo(player.pos) < 16) { q.dead = 99; q.body.setEnabled(false); q.pos.set(0, -20, 0); } pickGoal();
}
function gecitAc(g: typeof gecitler[number], iceri: boolean) { const h = iceri ? g.b : g.a; place(player.body, h.x, h.z); player.pos.set(h.x, 0, h.z); camYaw = player.yaw = iceri ? g.by : g.kat ? g.ay : g.ay + Math.PI; camPitch = .16; player.safe = 1.2; sfx.door(); $('perde').animate([{ opacity: 1 }, { opacity: 1, offset: .35 }, { opacity: 0 }], 420); missions.isinla(h); yan.isinla(h); toPlayer.update(h.x, h.z); goalAt = { x: 1e9, z: 0 }; pickGoal(); if (iceri) { const k = katAt(h.x, h.z)!; notice(`${k.ad}, ${k.kat + 1}. kat`); } }
const yakinGecit = () => { for (const g of gecitler) for (const ic of [true, false]) { const p = ic ? g.a : g.b; if (Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < 1.9) return { g, ic }; } return null; };
const temizKat = new Set<number>(); let doluEv = -1; // temizlenen katlar ölünce yeniden dolmaz
function katBak() { if (doluEv < 0) return; katlar.forEach((k, i) => { if (k.bina !== doluEv || temizKat.has(i) || zombies.some(z => !z.dead && z.yer === doluEv && Math.abs(z.pos.z - k.z) < 10)) return; temizKat.add(i); player.lives = Math.min(LIVES, player.lives + 1); notice(`${k.kat + 1}. kat temiz. Bir can kazandın`); sfx.clear(); }); }
let sonT = 0, tren: THREE.Group | null = null; const trenProp = props.find(p => p.t === 'tram' && EXITS.some(e => e.tram && Math.hypot(e.x - p.x, e.z - p.z) < 8)); if (trenProp) { tren = parca.tramvay(); scene.add(tren); }
const wake = new Set<number>();
/** Grubu yerine getirir: uzakta kalan ya da ölmüş zombiler yeniden kullanılır. */
function summon(g: { x: number; z: number; rx: number; rz: number; n: number }, sid = -1, yer = -1, alert = 0) {
  const far = (z: Zombie) => z.pos.distanceTo(player.pos), pool = zombies.filter(z => !z.patron && z.yer < 0).filter(z => z.dead > 3 || (!z.dead && z.alert <= 0 && far(z) > 45 && (z.sid < 0 || state[z.sid].state !== 'idle'))).sort((a, b) => Number(b.dead > 3) - Number(a.dead > 3) || far(b) - far(a)).slice(0, g.n);
  for (const z of pool) { let x = 0, y = 0, n = 0; do { x = g.x + (rnd() - .5) * 2 * g.rx; y = g.z + (rnd() - .5) * 2 * g.rz; } while ((blockedAt(x, y) || Math.hypot(x - player.pos.x, y - player.pos.z) < 11) && n++ < 120); if (n < 120) { revive(z, x, y, sid, alert); z.yer = yer; } }
}
function revive(z: Zombie, x: number, y: number, sid: number, alert = 0) { z.body.setEnabled(true); place(z.body, x, y); z.pos.set(x, 0, y); z.home.set(x, 0, y); Object.assign(z, { dead: 0, yer: -1, sid, alert, stun: 0, attack: 0, hold: 0, hp: z.who.can, speed: z.who.hiz[0] + rnd() * (z.who.hiz[1] - z.who.hiz[0]) }); }
function populate() { // geride kalan zombiler ilerideki sokaklara taşınır, kalabalık hep oyuncunun çevresindedir
  if (!BIG) return; GROUPS.forEach((g, i) => { if (i && !wake.has(i) && Math.hypot(g.x - player.pos.x, g.z - player.pos.z) < 70) { wake.add(i); if (i >= shelters.length || state[i].state === 'idle') summon(g, i < shelters.length ? i : -1); } });
  let moved = 0; if (katAt(player.pos.x, player.pos.z)) return; for (const z of zombies) { if (moved > 3) break; if (z.patron || z.yer >= 0) continue; const d = z.pos.distanceTo(player.pos), old = z.sid >= 0 && state[z.sid].state !== 'idle' && state[z.sid].state !== 'active'; if (z.dead ? z.dead < 8 || z.dead > 90 : (z.sid >= 0 && !old) || z.alert > 0 || d < 88) continue;
    for (let k = 0; k < 14; k++) { const s = streets[Math.floor(rnd() * streets.length)], x = cx(s.c) + (rnd() - .5) * 4.4, y = cz(s.r) + (rnd() - .5) * 4.4, q = Math.hypot(x - player.pos.x, y - player.pos.z); if (q < 38 || q > 80 || blockedAt(x, y) || sees(x, y, player.pos.x, player.pos.z)) continue; revive(z, x, y, -1); moved++; break; } }
}
// ---- sığınaklar ----------------------------------------------------------------------
const views = buildShelters(scene);
const state = shelters.map(def => ({ def, state: 'idle' as 'idle' | 'active' | 'clear' | 'broken', hp: 100, wave: 0, since: 0, shut: 0, jolt: 0 }));
let inside = -1, goal = -2, goalField = new Field(), path: { x: number; z: number }[] = [];
const nearDoor = () => inside >= 0 ? -1 : state.findIndex(h => h.state !== 'broken' && Math.hypot(h.def.door.x - player.pos.x, h.def.door.z - player.pos.z) < 2.3);
const crew = (i: number) => zombies.filter(z => !z.dead && z.sid === i && (state[i].since < 35 || z.pos.distanceTo(player.pos) < 14));
function arm() { for (const k of [3, 4]) if (player.bag.length < 3 && !player.bag.includes(k)) take(k, 0); for (const k of player.bag) player.inv[k] = Math.max(player.inv[k], k === 4 ? 4 : WEAPONS[k].uses); if (player.weapon < 0) player.weapon = own; sfx.pick(); }
function enter(i: number) {
  const h = state[i], d = h.def; inside = i; h.hp = 100; player.body.setTranslation({ x: d.inside.x, y: FOOT + d.floor, z: d.inside.z }, true); player.body.setLinvel({ x: 0, y: 0, z: 0 }, true); player.pos.set(d.inside.x, d.floor, d.inside.z);
  camYaw = player.yaw = Math.atan2(-d.out.x, -d.out.z); camPitch = .12; sfx.shutter(true); arm();
  if (h.state === 'idle') { h.state = 'active'; h.wave = 1; h.since = 0; notice(d.type === 'bus' ? 'Kapı kapandı. Camdan görünen kafaları vur!' : 'Kepenk indi. Aralıktan kafalarını vur!'); for (const z of zombies) if (!z.dead && z.sid < 0 && z.pos.distanceTo(player.pos) < 22) z.sid = i; }
  toPlayer.update(d.door.x, d.door.z); for (const z of zombies) if (z.sid === i) z.alert = FORGET;
}
function leave(broken = false) {
  const h = state[inside], d = h.def; inside = -1; sfx.shutter(false); place(player.body, d.door.x, d.door.z); player.pos.set(d.door.x, 0, d.door.z); player.safe = 1.6;
  for (const z of zombies) { const dx = z.pos.x - player.pos.x, dz = z.pos.z - player.pos.z, l = Math.hypot(dx, dz) || 1; if (!z.dead && l < 3.4) { z.stun = broken ? 2.2 : 1.4; z.body.setLinvel({ x: dx / l * 9, y: 2, z: dz / l * 9 }, true); } }
  if (broken) { h.state = 'broken'; notice(d.type === 'bus' ? 'Kapıyı kırdılar. Kaç!' : 'Kepengi kırdılar. Kaç!'); shake = .5; }
}
/** Zombi sığınağın duvarına dayandı mı? */
const atBarrier = (z: Zombie) => { const d = shelters[inside], ax = Math.abs(z.pos.x - d.x) - d.hw, az = Math.abs(z.pos.z - d.z) - d.hd; return d.type === 'bus' ? ax < .75 && az < .75 : (z.pos.x - d.door.x) * d.out.x + (z.pos.z - d.door.z) * d.out.z < .1 && Math.hypot(z.pos.x - d.door.x, z.pos.z - d.door.z) < 2.6; };
function wave(i: number) { // ölüler ve yedekler, görünmeyen bir köşeden yeni grup olarak döner
  const h = state[i], pool = zombies.filter(z => z.dead > 3 && !z.patron).sort((a, b) => b.pos.distanceTo(player.pos) - a.pos.distanceTo(player.pos)).slice(0, WAVE), d = h.def.door;
  const from = streets.filter(s => { const t = toPlayer.at(cx(s.c), cz(s.r)); return t > 24 && t < 46 && !sees(cx(s.c), cz(s.r), d.x, d.z); }), far = from.length ? from : streets.filter(s => { const t = toPlayer.at(cx(s.c), cz(s.r)); return t > 34 && t < 60; });
  const at = far[Math.floor(rnd() * far.length)];
  for (const z of pool) { let x = 0, y = 0, n = 0; do { x = cx(at.c) + (rnd() - .5) * 5; y = cz(at.r) + (rnd() - .5) * 5; } while (blockedAt(x, y) && n++ < 40); z.body.setEnabled(true); place(z.body, x, y); z.pos.set(x, 0, y); z.home.copy(z.pos); Object.assign(z, { dead: 0, sid: i, alert: FORGET, stun: 0, attack: 0, hp: z.who.can, speed: z.who.hiz[0] + rnd() * (z.who.hiz[1] - z.who.hiz[0]) }); }
}
function stepShelter() {
  for (const h of state) h.jolt = Math.max(0, h.jolt - STEP * 3);
  if (inside < 0) return;
  const h = state[inside]; h.since += STEP; player.stamina = Math.min(1, player.stamina + STEP * .25);
  if (player.weapon < 0) arm();
  if (h.state !== 'active' || tick % 30) return;
  const left = crew(inside).length;
  const stuck = h.since > 30 && left <= 3; // ulaşılamayan son birkaçı oyuncuyu kilitlemesin
  if (h.wave === 1 && (left <= 2 || h.since > 75)) { h.wave = 2; h.since = 0; wave(inside); notice('Yeni bir grup geliyor!'); sfx.alarm(); }
  else if (h.wave === 2 && (!left || stuck)) { h.state = 'clear'; player.lives = Math.min(LIVES, player.lives + 1); notice('Temizlendi, bir can kazandın. E ile çık'); sfx.clear(); }
}
let goalAt = { x: 0, z: 0 };
function pickGoal() { // sıradaki sığınak ya da çıkış
  if (BIG) { const m = izle(), ham = m.hedef(player.pos) ?? player.pos, h = kapidan(player.pos, ham); goal = m === missions ? missions.siginak : -1; if (h.x !== goalAt.x || h.z !== goalAt.z) { goalAt = { x: h.x, z: h.z }; goalField.update(h.x, h.z); } path = trace(goalField, player.pos.x, player.pos.z); return; }
  const here = toExit.at(player.pos.x, player.pos.z); let g = state.findIndex(h => (h.state === 'idle' || h.state === 'active') && here > toExit.at(h.def.door.x, h.def.door.z) - 10);
  if (g !== goal) { goal = g; if (g < 0) goalField.update(EXITS[0].x, EXITS[0].z, EXITS.slice(1)); else goalField.update(shelters[g].door.x, shelters[g].door.z); }
  path = trace(goalField, player.pos.x, player.pos.z);
}

function kill(z: Zombie, dx: number, dz: number) {
  if (--z.hp > 0) { z.stun = 1.1; splash.burst(tmp.set(z.pos.x, z.pos.y + 1.62 * z.size.y, z.pos.z), dx, dz); sfx.stab(); shake = .1; return; } // iri olanlar birkaç vuruş ister
  if (z.patron) { notice(`${z.who.ad} devrildi!`); shake = .4; }
  z.dead = .001; z.alert = 0; z.attack = 0; z.body.setEnabled(false); z.yaw = Math.atan2(dx, dz); z.fall = rnd() < .75 ? 1 : -1; player.kills++;
  splash.burst(tmp.set(z.pos.x, z.pos.y + 1.62 * z.size.y, z.pos.z), dx, dz); sfx.stab(); shake = .16; slow = .13;
  for (const o of zombies) if (!o.dead && o.pos.distanceTo(z.pos) < 2) o.stun = Math.max(o.stun, .45);
}

// ---- durum -------------------------------------------------------------------------
type Mode = 'edit' | 'menu' | 'play' | 'pause' | 'win' | 'lose';
let mode: Mode = 'menu', time = 0, seed = Number(params.get('seed') ?? 1), rnd = rng(seed), shake = 0, heart = 0, lastFoot = 0;
let slow = 0;
let camYaw = 0, camPitch = .2, camDist = 4.6, mouseIdle = 9, bot = false;
const toExit = new Field().update(EXITS[0].x, EXITS[0].z, EXITS.slice(1)), toPlayer = new Field();
let bestText = ''; try { bestText = localStorage.getItem('carsi-en-iyi') ?? ''; } catch { /* kayıt kapalı */ }

const blockedAt = (x: number, z: number) => solid(x, z) || nearShelter(x, z, 2) || props.some(b => Math.abs(b.x - x) < b.w / 2 + .5 && Math.abs(b.z - z) < b.d / 2 + .5) || stalls.some(b => Math.abs(b.x - x) < b.w / 2 + .4 && Math.abs(b.z - z) < b.d / 2 + .4);
function place(b: RAPIER.RigidBody, x: number, z: number) { b.setTranslation({ x, y: FOOT, z }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); }
function reset() {
  rnd = rng(seed); time = 0; shake = 0; camYaw = 0; camPitch = .2; heart = 0;
  if (surulen) { surulen = null; player.body.setEnabled(true); } motor(null); for (const a of arabalar) a.sifirla(); ezilen = 0; LIVES = 4; yanNo = -1; yan.liste = []; yan.git(0, { rnd, engel: blockedAt }); yanBitti.clear(); for (const k of kozalar) k.on = k.g.visible = true; konusma.length = 0; telsizT = 0; sonT = 0; if (tren && trenProp) tren.position.set(trenProp.x, 0, trenProp.z);
  Object.assign(player, { yaw: 0, lives: LIVES, stamina: 1, tired: false, safe: 0, shoveWait: 0, shoveT: 1, speed: 0, weapon: own, inv: kit(), bag: [own], erzak: BIG ? 1 : 0, eat: 0, stabT: 9, stabWait: 0, target: null, kills: 0 }); wake.clear(); arrows.clear();
  inside = -1; for (const h of state) Object.assign(h, { state: 'idle', hp: 100, wave: 0, since: 0 }); goal = -2;
  splash.clear(); slow = 0;
  place(player.body, startX, 0); player.pos.set(startX, 0, 0);
  const spots = streets.filter(s => Math.hypot(cx(s.c) - startX, cz(s.r)) > 26 && (!BIG || Math.hypot(cx(s.c) - startX, cz(s.r)) < 170) && !EXITS.some(e => Math.hypot(cx(s.c) - e.x, cz(s.r) - e.z) < 14));
  let i = -1;
  for (const z of zombies) {
    i++; z.yer = -1; if (z.patron) { z.dead = 99; z.body.setEnabled(false); z.pos.set(0, -20, 0); continue; } z.body.setEnabled(true); z.dead = 0; let k = i - ROAMERS, sid = -1; if (k >= 0) { sid = 0; while (sid < GROUPS.length && k >= STATIC[sid]) k -= STATIC[sid++]; }
    Object.assign(z, { yaw: rnd() * 6.28, hp: z.who.can, speed: z.who.hiz[0] + rnd() * (z.who.hiz[1] - z.who.hiz[0]), alert: 0, stun: 0, attack: 0, hold: 0, think: rnd() * 2, moan: 1 + rnd() * 6, sid: sid >= shelters.length ? -1 : sid });
    if (sid >= GROUPS.length) { z.dead = 99; z.body.setEnabled(false); z.pos.set(0, -20, 0); continue; } // yedekler: sonraki dalgada gelir
    let x = 0, y = 0, tries = 0;
    do { if (sid < 0) { const s = spots[Math.floor(rnd() * spots.length)]; x = cx(s.c) + (rnd() - .5) * 4.4; y = cz(s.r) + (rnd() - .5) * 4.4; } else { const g = GROUPS[sid]; x = g.x + (rnd() - .5) * 2 * g.rx; y = g.z + (rnd() - .5) * 2 * g.rz; } } while (blockedAt(x, y) && tries++ < 400);
    if (tries > 400) { x = startX; y = -30; }
    place(z.body, x, y); z.home.set(x, 0, y); z.pos.set(x, 0, y);
  }
  crates.forEach((b, i) => { const p = crateSpots[i]; b.setTranslation(p, true); b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); });
  toPlayer.update(player.pos.x, player.pos.z); placePickups(); placeSupplies(); missions.git(0, { rnd, engel: blockedAt }); goalAt = { x: 1e9, z: 0 }; pickGoal();
}

/** Açılış ekranı: kalabalık hol boyunca oyuncuya doğru gelir. */
function poster() {
  const r = rng(12), spots = [[-1.15, -2.3], [1.2, -2.5], [-2.7, -3.4], [2.9, -3.3], [.1, -4.4], [-1.6, -5.6], [1.9, -5.4], [3.9, -5.6]];
  zombies.forEach((z, i) => {
    let [x, y] = spots[i] ?? [0, 0];
    if (i >= spots.length) do { x = (r() - .5) * 9; y = -6.5 - (i - spots.length) * .75 - r(); } while (x < .8 && y < -13.5 && y > -22.5);
    z.pos.set(x, 0, y); z.body.setTranslation({ x, y: FOOT, z: y }, true); z.yaw = Math.PI + x * .06 + (r() - .5) * .5; z.alert = r() < .7 ? 1 : 0; z.rig.phase = r() * 6;
  });
}

// ---- girdi -------------------------------------------------------------------------
const keys = new Set<string>(); let wantShove = false, wantJump = false, wantStab = false, wantUse = false;
const held = (...c: string[]) => Number(c.some(k => keys.has(k)));
addEventListener('keydown', e => {
  if (mode === 'edit' || document.body.dataset.ekran) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (surulen && e.code === 'KeyK' && mode === 'play') { sfx.horn(); for (const z of zombies) if (!z.dead && z.pos.distanceTo(player.pos) < 45) z.alert = FORGET; return; }
  if (e.code === 'KeyF' || e.code === 'KeyK') wantShove = true;
  if (e.code === 'KeyJ') { if (player.weapon >= 0) wantStab = true; else wantShove = true; }
  if (e.code === 'KeyE') wantUse = true;
  if (e.code === 'KeyQ') nextWeapon(1);
  if (e.code === 'KeyH' && mode === 'play') eat();
  if (e.code === 'KeyX' && mode === 'play') drop();
  if (/^Digit[1-5]$/.test(e.code)) choose(slots()[Number(e.code[5]) - 1] ?? -1);
  if (e.code === 'Space') wantJump = true;
  if (e.code === 'KeyM') $('mute').textContent = toggleMute() ? 'Ses kapalı (M)' : 'Ses açık (M)';
  if (e.code === 'Escape' && mode === 'play') setMode('pause');
  if (e.code === 'KeyB') { edit(); return; }
  if (e.code === 'Enter' && mode !== 'play') { e.preventDefault(); begin(); }
});
addEventListener('wheel', e => { if (mode === 'play' && Math.abs(e.deltaY) > 8 && performance.now() > wheelAt) { wheelAt = performance.now() + 220; nextWeapon(Math.sign(e.deltaY)); } }, { passive: true });
let wheelAt = 0;
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (mode === 'play' && !TEST) setMode('pause'); });
addEventListener('mousemove', e => {
  if (mode !== 'play' || document.pointerLockElement !== renderer.domElement) return;
  camYaw -= e.movementX * .0024; camPitch = THREE.MathUtils.clamp(camPitch + e.movementY * .0018, -.1, .7); mouseIdle = 0;
});
renderer.domElement.addEventListener('mousedown', () => {
  if (mode !== 'play') return;
  if (!document.pointerLockElement) lock(); else if (player.weapon >= 0) wantStab = true; else wantShove = true;
});
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'play' && !TEST) setMode('pause'); });
function lock() { if (!TEST) void Promise.resolve(renderer.domElement.requestPointerLock()).catch(() => { /* fare kilidi olmadan da oynanır */ }); }

// ---- ekran -------------------------------------------------------------------------
const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
function setMode(m: Mode) {
  mode = m; document.body.dataset.mode = m;
  if (m !== 'play') { keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); }
  if (m === 'pause') pauseAudio();
  const text = {
    menu: [bolum.ad, bolum.metin, kayit ? `Devam et: ${missions.liste[kayit.i].ad}` : 'Koşmaya başla'],
    pause: ['Mola', 'Zombiler de bekliyor.', 'Devam et'],
    win: [BIG ? 'Kaçtınız!' : 'Çıktın!', `Süren ${clock(time)}. Kalan canın ${player.lives}, indirdiğin zombi ${player.kills}.${bestText ? ` En iyi süren ${clock(Number(bestText))}.` : ''}`, 'Yeniden koş'],
    lose: ['Yakalandın', BIG ? `${missions.simdi?.ad ?? ''} görevinde düştün. İndirdiğin zombi: ${player.kills}.` : `Çıkışa ${Math.round(toExit.at(player.pos.x, player.pos.z))} metre kalmıştı. İndirdiğin zombi: ${player.kills}.`, BIG && kayit?.i ? 'Görevin başından' : 'Tekrar dene'],
    play: ['', '', ''], edit: ['', '', ''],
  }[m];
  $('title').textContent = text[0]; $('text').textContent = text[1]; $('go').textContent = text[2];
  $('bastan').hidden = !(kayit?.i && (m === 'menu' || m === 'lose' || m === 'pause'));
  if (m !== 'play') motor(null); if (m !== 'play' && !TEST) $('go').focus();
}
function begin() {
  startAudio();
  if (mode !== 'pause') { const k = mode === 'win' ? null : kayit; if (mode !== 'menu') seed++; if (!k?.i) temizKat.clear(); doluEv = -1; reset(); if (k?.i) yukle(k); }
  setMode('play'); lock();
}
$('go').onclick = begin; $('bastan').onclick = () => { kayitSil(); mode = 'menu'; begin(); };
let editor: { update: (dt: number) => void } | null = null;
function edit() { // oyunu durdurup bulunduğun yerde düzenleme
  const at = mode === 'menu' ? { x: startX, z: -6 } : { x: player.pos.x, z: player.pos.z }; if (inside >= 0) return; pauseAudio(); setMode('edit');
  editor = openEditor(scene, camera, renderer.domElement, at, () => { editor = null; setMode('pause'); });
}
// ---- kahraman seçimi
{
  const ids = Object.keys(karakterler).filter(k => karakterler[k].tur === 'oyuncu').sort((a, b) => Number(!!karakterler[a].yakinda) - Number(!!karakterler[b].yakinda) || Number(b === 'oyuncu') - Number(a === 'oyuncu')), resim = portreler(figures, ids.map(k => karakterler[k])); let now = kahraman();
  const cards = ids.map((id, i) => { const k = karakterler[id], b = document.createElement('button'), im = document.createElement('img'), ad = document.createElement('span'); im.src = resim[i]; im.alt = ''; ad.textContent = k.ad; b.append(im, ad); b.type = 'button'; b.disabled = !!k.yakinda; if (k.yakinda) { const y = document.createElement('small'); y.textContent = 'Yakında'; b.append(y); }
    b.onclick = () => { now = id; kahramanSec(id); setHero(id); reset(); show(); sfx.click(); }; return b; });
  const show = () => { cards.forEach((c, i) => c.setAttribute('aria-pressed', String(ids[i] === now))); $('ozet').textContent = karakterler[now].ozet ?? ''; }; $('kahramanlar').append(...cards); show();
}
$('duzenle').onclick = edit; $('karakterler').onclick = () => openGallery(figures);
let noticeT = 0;
function notice(t: string) { $('notice').textContent = t; noticeT = 3; }

// ---- kurallar ----------------------------------------------------------------------
const dir = { x: 0, z: 0 }, turnTo = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

function botInput() { // otomatik oyuncu: denge ölçümü için
  goalField.toward(player.pos.x, player.pos.z, dir);
  const g = izle().simdi; if (g?.tur === 'savun' && izle().suruyor) { const y = izle().yer(g), a = player.pos.x - y.x, b = player.pos.z - y.z, l = Math.hypot(a, b) || 1; dir.x = -b / l + a / l * (5 - l) * .3; dir.z = a / l + b / l * (5 - l) * .3; const n = Math.hypot(dir.x, dir.z); dir.x /= n; dir.z /= n; } // bölgede dönerek dövüşür
  if (player.inv[3] > 0 && player.weapon === own && !busy() && zombies.filter(q => !q.dead && q.pos.distanceTo(player.pos) < 3).length > 1) choose(3);
  let x = dir.x, z = dir.z, block = false;
  for (const e of zombies) {
    const dx = player.pos.x - e.pos.x, dz = player.pos.z - e.pos.z, d = Math.hypot(dx, dz);
    if (e.dead || d > 4.5 || e.stun > 0) continue;
    const ahead = -(dx * dir.x + dz * dir.z) / d;
    if (ahead > .2) { const side = Math.sign(dx * -dir.z + dz * dir.x) || 1; x += -dir.z * side * 1.1 / d; z += dir.x * side * 1.1 / d; }
    if (d < (far() ? 4.5 : 2) && ahead > -.2) block = true;
  }
  return { x, z, sprint: !player.tired, shove: block && (player.weapon < 0 || (!!weaponNow().reload && player.stabWait > 0)), stab: block && player.weapon >= 0, jump: false };
}

let wantTalk = false;
const side = { get pos() { return player.pos; }, yakin: (x: number, z: number, d: number) => zombies.filter(q => !q.dead && Math.hypot(q.pos.x - x, q.pos.z - z) < d && sees(q.pos.x, q.pos.z, x, z)).length };
function stepPlayer() {
  const p = player, v = p.body.linvel();
  let mx = 0, mz = 0, sprint = false, shove = wantShove, jump = wantJump, stab = wantStab;
  if (bot) { const b = botInput(); ({ sprint, shove, jump, stab } = b); mx = b.x; mz = b.z; camYaw = turnTo(camYaw, Math.atan2(-mx, -mz), .05); }
  else {
    const f = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown'), s = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
    mx = -Math.sin(camYaw) * f + Math.cos(camYaw) * s; mz = -Math.cos(camYaw) * f - Math.sin(camYaw) * s;
    sprint = Boolean(held('ShiftLeft', 'ShiftRight'));
    mouseIdle += STEP;
    if (mouseIdle > .9 && s && f >= 0) camYaw -= s * 1.9 * STEP; // fare yoksa kamera dönüşü izler
  }
  const use = wantUse || (bot && (inside >= 0 ? state[inside].state === 'clear' : nearDoor() >= 0 && state[nearDoor()].state === 'idle' && (!BIG || goal === nearDoor())));
  wantShove = wantJump = wantStab = wantUse = false;
  const ask = missions.soru(p.pos, side.yakin) || yan.soru(p.pos, side.yakin), gorev = izle().simdi; wantTalk = use || (bot && ask.startsWith('E')); const gc = surulen ? null : yakinGecit(), gecer = gc && (use || (bot && Math.hypot(goalAt.x - (gc.ic ? gc.g.a.x : gc.g.b.x), goalAt.z - (gc.ic ? gc.g.a.z : gc.g.b.z)) < .1));
  if (surulen) {
    if (use || (bot && gorev && !['surus', 'ez'].includes(gorev.tur) && Math.abs(surulen.v) < 6)) { in_(); return; }
    let gaz = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown'), yon = held('KeyA', 'ArrowLeft') - held('KeyD', 'ArrowRight'), fren = Boolean(held('Space'));
    if (bot) { const av = gorev?.tur === 'ez' ? zombies.filter(z => !z.dead && sees(z.pos.x, z.pos.z, p.pos.x, p.pos.z)).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0] : null; if (av) { dir.x = av.pos.x - p.pos.x; dir.z = av.pos.z - p.pos.z; } else { const u = path[Math.min(path.length - 1, 5)]; if (u) { dir.x = u.x - p.pos.x; dir.z = u.z - p.pos.z; } } const f = Math.atan2(-dir.x, -dir.z) - surulen.yaw, e = Math.atan2(Math.sin(f), Math.cos(f)); takili = takili < 0 ? takili + STEP : Math.abs(surulen.v) < .9 ? takili + STEP : 0; if (takili > .9) takili = -1.5; const geri = takili < 0; gaz = geri ? -1 : surulen.v > (Math.abs(e) > .5 ? 5 : 12) ? 0 : 1; yon = THREE.MathUtils.clamp(e * 2.5, -1, 1) * (geri ? -1 : 1); fren = false; if (camYaw) camYaw = turnTo(camYaw, surulen.yaw, .1); }
    wantShove = wantJump = wantStab = wantUse = false; stepAraba({ gaz, yon, fren }); mouseIdle += STEP; if (surulen && mouseIdle > .6) camYaw = turnTo(camYaw, surulen.yaw + (surulen.v < -1 ? Math.PI : 0), .06); return;
  }
  const ar = yakinAraba(), kisi = yanNo < 0 && !bot ? verenler.kisiler.find(k => !yanBitti.has(k.no) && Math.hypot(k.x - p.pos.x, k.z - p.pos.z) < 2.6) : undefined;
  if (ask) { /* E tuşu göreve gider */ } else if (use && kisi) { const g = yanlar[kisi.no]; yanNo = kisi.no; yan.liste = [g]; yan.git(0, { rnd, engel: blockedAt }); kart('YAN GÖREV', g.ad, g.metin); sfx.mission(); goalAt = { x: 1e9, z: 0 }; }
  else if (gecer) { gecitAc(gc.g, gc.ic); return; } else if (ar && (use || (bot && gorev && ['surus', 'ez'].includes(gorev.tur)))) { bin(ar); return; } else if (use) { const d = nearDoor(); if (inside >= 0) { leave(); return; } if (d >= 0) { enter(d); return; } }
  if (inside >= 0) { shove = jump = false; if (bot) { mx = mz = 0; const t = zombies.filter(z => !z.dead).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0]; stab = !!t && t.pos.distanceTo(p.pos) < (far() ? 9 : Math.max(2.2, WEAPONS[p.weapon].reach - .3)); if (t) { p.yaw = Math.atan2(p.pos.x - t.pos.x, p.pos.z - t.pos.z); if (!stab && atBarrier(t)) { mx = t.pos.x - p.pos.x; mz = t.pos.z - p.pos.z; } } } }
  const l = Math.hypot(mx, mz), moving = l > .1;
  if (moving) { mx /= l; mz /= l; }
  const run = sprint && moving && !p.tired;
  p.stamina = THREE.MathUtils.clamp(p.stamina + (run ? -STAMINA_USE : STAMINA_GAIN * (moving ? 1 : 1.7)) * STEP, 0, 1);
  if (p.stamina === 0) p.tired = true; if (p.stamina > .3) p.tired = false;
  p.speed += ((moving ? (run ? SPRINT : WALK) : 0) - p.speed) * .16;
  const hit = world.castRay(new RAPIER.Ray(p.body.translation(), { x: 0, y: -1, z: 0 }), FOOT + .12, true, undefined, undefined, undefined, p.body);
  p.grounded = hit !== null;
  const up = p.grounded && jump && v.y < .5;
  if (up) sfx.jump();
  const k = p.grounded ? .28 : .08;
  p.body.setLinvel({ x: v.x + (mx * p.speed - v.x) * k, y: up ? JUMP : v.y, z: v.z + (mz * p.speed - v.z) * k }, true);
  if (moving) p.yaw = turnTo(p.yaw, Math.atan2(-mx, -mz), .22);

  // sivri alet: al, sapla
  p.eat = Math.max(0, p.eat - STEP); if (bot && p.lives < 3) eat();
  for (const k of supplies) if (k.on && Math.hypot(k.g.position.x - p.pos.x, k.g.position.z - p.pos.z) < 1.2) { k.on = k.g.visible = false; p.erzak++; sfx.pick(); notice('Erzak buldun. H: ye, can kazan'); }
  if (inside < 0 && !busy()) for (const k of pickups) if (k.on && p.inv[k.kind] < WEAPONS[k.kind].uses * 2 && Math.hypot(k.group.position.x - p.pos.x, k.group.position.z - p.pos.z) < 1) {
    const w = WEAPONS[k.kind], ok = take(k.kind, w.uses); if (!ok) { if (noticeT <= 0) notice(`${BAG} silah taşıyorsun. X: elindekini bırak`); break; } k.on = k.group.visible = false; sfx.pick(); notice(`${w.name} (${p.bag.indexOf(k.kind) + 1})`); break;
  }
  p.stabWait = Math.max(0, p.stabWait - STEP);
  if (stab && p.weapon >= 0 && !p.stabWait) {
    const w = weaponNow(), gun = far(), reach = w.reach + (inside >= 0 && !gun ? .35 : 0), yaw = bot ? p.yaw : camYaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw); let best = 99;
    p.target = null; p.stabT = 0; p.stabWait = w.len + .06 + (w.reload ?? 0); if (!gun) sfx.swing();
    for (const z of zombies) {
      if (z.dead) continue; const dx = z.pos.x - p.pos.x, dz = z.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1, front = (dx * fx + dz * fz) / d; if (d > reach) continue;
      const cost = gun ? (1 - front) * 60 + d * .25 : d - front; if (!(gun ? front > .93 || (d < 2.5 && front > .5) : front > .1 || d < 1.3) || cost >= best) continue;
      if (inside >= 0 ? gun && (dx * shelters[inside].out.x + dz * shelters[inside].out.z) / d < .35 && shelters[inside].type === 'shop' : !sees(p.pos.x, p.pos.z, z.pos.x, z.pos.z)) continue;
      best = cost; p.target = z;
    }
    if (p.target && !gun) { p.target.stun = Math.max(p.target.stun, w.len); p.target.attack = 0; p.safe = Math.max(p.safe, .4); } else if (!p.target) p.yaw = yaw;
  }
  if (busy()) {
    const w = weaponNow(), before = p.stabT; p.stabT += STEP; const z = p.target, now = before < w.hit && p.stabT >= w.hit;
    if (z && !z.dead) {
      const dx = z.pos.x - p.pos.x, dz = z.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; p.yaw = turnTo(p.yaw, Math.atan2(-dx, -dz), .5);
      if (!far()) { z.yaw = turnTo(z.yaw, Math.atan2(dx, dz), .3); const want = w.mode === 'durt' ? 2.3 : w.mode === 'savur' || p.weapon === 1 ? 1.25 : .85, pull = THREE.MathUtils.clamp((d - want) * 9, w.mode === 'durt' ? -1 : -3, 8); p.body.setLinvel({ x: dx / d * pull, y: v.y, z: dz / d * pull }, true); }
      if (now && w.mode !== 'ok' && d < w.reach + (inside >= 0 ? .7 : .3)) {
        kill(z, dx / d, dz / d);
        if (w.mode === 'savur') { // sopa yanındakileri de savurur, birini daha indirebilir
          sfx.smash(); let extra = w.extra ?? 1; for (const o of zombies) { if (o.dead) continue; const ox = o.pos.x - p.pos.x, oz = o.pos.z - p.pos.z, l = Math.hypot(ox, oz) || 1; if (l > w.reach + .2 || (ox * dx + oz * dz) / (l * d) < (w.extra ? .1 : .35)) continue; if (extra-- > 0) kill(o, ox / l, oz / l); else { o.stun = 1.5; if (inside < 0) o.body.setLinvel({ x: ox / l * 7, y: 1.5, z: oz / l * 7 }, true); } }
        }
        if (w.mode !== 'ates') p.inv[p.weapon]--;
      }
    }
    if (now && w.mode === 'ates') { // ses çevredekileri uyandırır
      p.inv[p.weapon]--; sfx.gun(); shake = Math.max(shake, .14); for (const o of zombies) if (!o.dead && o.pos.distanceTo(p.pos) < 26) o.alert = FORGET;
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), side = .24; tmp.set(p.pos.x + fx * .95 - fz * side, p.pos.y + 1.5, p.pos.z + fz * .95 + fx * side);
      shot.fire(tmp, z ? new THREE.Vector3(z.pos.x, 1.62 * z.size.y, z.pos.z) : new THREE.Vector3(tmp.x + fx * 18, 1.5, tmp.z + fz * 18));
    }
    if (now && w.mode === 'ok') { // sessizdir, kimseyi uyandırmaz; ok yolda biraz zaman alır
      p.inv[p.weapon]--;      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw); tmp.set(p.pos.x + fx * .8, p.pos.y + 1.5, p.pos.z + fz * .8); sfx.swing();
      arrows.fire(tmp, z ? new THREE.Vector3(z.pos.x, z.pos.y + 1.6 * z.size.y, z.pos.z) : new THREE.Vector3(tmp.x + fx * 26, 1.2, tmp.z + fz * 26), z ? () => { if (!z.dead) { if (z.hp > 1) z.hp--;  const l = Math.hypot(z.pos.x - p.pos.x, z.pos.z - p.pos.z) || 1; const ux = (z.pos.x - p.pos.x) / l, uz = (z.pos.z - p.pos.z) / l, zx = z.pos.x, zz = z.pos.z; kill(z, ux, uz); for (const o of zombies) { const ox = o.pos.x - zx, oz = o.pos.z - zz, m = Math.hypot(ox, oz); if (o === z || o.dead || m > 6 || (ox * ux + oz * uz) / (m || 1) < .8) continue; kill(o, ux, uz); break; } } } : null); // ok arkadakini de deler
    }
    if (now && p.inv[p.weapon] <= 0) { notice(w.mode === 'ates' ? 'Mermi bitti' : w.mode === 'ok' ? 'Oklar bitti' : `${w.name} kırıldı`); if (w.mode !== 'ates') sfx.snap(); }
  } else if (p.weapon >= 0 && p.inv[p.weapon] <= 0) { p.bag = p.bag.filter(q => q !== p.weapon); p.weapon = own; }
  arrows.step(STEP);

  p.safe = Math.max(0, p.safe - STEP); p.shoveWait = Math.max(0, p.shoveWait - STEP); p.shoveT = Math.min(1, p.shoveT + STEP * 2.6);
  if (shove && !p.shoveWait && p.stamina > .08) {
    p.shoveWait = SHOVE_WAIT; p.shoveT = 0; p.stamina = Math.max(0, p.stamina - SHOVE_COST); sfx.shove();
    if (!bot) p.yaw = camYaw;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    for (const z of zombies) {
      if (z.dead) continue;
      const dx = z.pos.x - p.pos.x, dz = z.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
      if (d < 2.7 && (d < 1 || (dx * fx + dz * fz) / d > .25)) { z.stun = 1.7; z.attack = 0; z.alert = FORGET; z.body.setLinvel({ x: dx / d * 9, y: 2, z: dz / d * 9 }, true); }
    }
    for (const c of crates) { const q = c.translation(), dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 2.4 && (dx * fx + dz * fz) / d > .2) c.applyImpulse({ x: dx / d * .35, y: .12, z: dz / d * .35 }, true); }
  }
}

function stepZombie(z: Zombie) {
  if (z.dead) { const was = z.dead; z.dead += STEP; if (z.dead < 90 && was < .75 && z.dead >= .75) splash.stain(z.pos.x + Math.sin(z.yaw) * 1.55 * z.fall, z.pos.z + Math.cos(z.yaw) * 1.55 * z.fall); return; }
  const p = player.pos, dx = p.x - z.pos.x, dz = p.z - z.pos.z, d = Math.hypot(dx, dz), v = z.body.linvel();
  z.stun = Math.max(0, z.stun - STEP); z.moan -= STEP; z.think -= STEP;
  if (z.think <= 0) {
    z.think = .3 + rnd() * .2;
    const calm = z.sid >= 0 && state[z.sid].state === 'idle' ? .62 : 1; // toplu grup uyuşuk: yaklaşana dek uyanmaz
    if (inside >= 0) { if (z.alert > 0 || z.sid === inside || d < 16) z.alert = z.sid === inside || d < 24 ? FORGET : z.alert; }
    else if ((d < SIGHT * calm && sees(z.pos.x, z.pos.z, p.x, p.z) && (z.alert > 0 || d < 7 || (dx * -Math.sin(z.yaw) + dz * -Math.cos(z.yaw)) / d > -.1)) || (d < HEAR * calm && player.speed > 5.5)) z.alert = FORGET;
    if (z.alert > 0) { if (d < 3 && sees(z.pos.x, z.pos.z, p.x, p.z)) { z.aim.x = dx / d; z.aim.z = dz / d; } }
    else if (rnd() < .18) {
      const a = rnd() * 6.28, hx = z.home.x - z.pos.x, hz = z.home.z - z.pos.z, h = Math.hypot(hx, hz);
      z.aim.x = h > 4 ? hx / h : Math.cos(a); z.aim.z = h > 4 ? hz / h : Math.sin(a); z.hold = 1 + rnd() * 2.5;
    }
  }
  z.alert = Math.max(0, z.alert - STEP); z.hold = Math.max(0, z.hold - STEP);
  if (z.moan < 0) {
    z.moan = 2.5 + rnd() * 6;
    if (d < 18) sfx.moan((1 - d / 18) ** 1.5, THREE.MathUtils.clamp((dx * -Math.cos(camYaw) + dz * Math.sin(camYaw)) / 8, -1, 1));
  }
  if (!katAt(z.pos.x, z.pos.z) !== !katAt(p.x, p.z)) z.alert = 0;
  if (z.stun > 0) { z.body.setLinvel({ x: v.x * .93, y: v.y, z: v.z * .93 }, true); return; }

  let speed = 0;
  if (z.alert > 0 && inside >= 0) { // sığınağı kuşat
    const h = shelters[inside], near = d < 3.6 || Math.hypot(z.pos.x - h.door.x, z.pos.z - h.door.z) < 2.4 || (h.type === 'bus' && Math.abs(z.pos.x - h.x) < h.hw + 1.6 && Math.abs(z.pos.z - h.z) < h.hd + 2.2); if (near) { z.aim.x = dx / d; z.aim.z = dz / d; } else toPlayer.toward(z.pos.x, z.pos.z, z.aim);
    speed = z.speed;
  } else if (z.alert > 0) {
    if (d < 1.4 && sees(z.pos.x, z.pos.z, p.x, p.z)) { z.aim.x = dx / d; z.aim.z = dz / d; }
    else if (d >= 3 || !sees(z.pos.x, z.pos.z, p.x, p.z)) toPlayer.toward(z.pos.x, z.pos.z, z.aim);
    speed = z.speed;
  } else if (z.hold > 0) speed = .7;

  if (z.attack > 0) {
    z.attack -= STEP; speed *= .55;
    if (z.attack <= 0) {
      if (surulen) { if (d < 3) { surulen.hp -= z.patron ? 7 : 2.2; surulen.sars = 1; sfx.bang(); } }
      else if (inside >= 0) { if (atBarrier(z)) { const h = state[inside]; h.hp -= .34; h.jolt = 1; sfx.bang(); if (h.hp <= 0) leave(true); } }
      else if (d < (z.patron ? 2.1 : 1.5) && Math.abs(player.body.translation().y - z.body.translation().y) < 1.3 && !player.safe) {
        player.lives--; player.safe = 1.3; shake = .35; sfx.hit();
        const pv = player.body.linvel(); player.body.setLinvel({ x: pv.x + dx / d * 5, y: 2.5, z: pv.z + dz / d * 5 }, true);
        for (const o of zombies) if (!o.dead && o.pos.distanceTo(p) < 2.2) o.stun = Math.max(o.stun, .9);
        if (player.lives <= 0) { sfx.lose(); setMode('lose'); }
      }
      z.stun = Math.max(z.stun, .5);
    }
  } else if (z.alert > 0 && (inside >= 0 ? atBarrier(z) : d < (surulen ? 2.5 : z.patron ? 2 : 1.45))) z.attack = inside >= 0 ? .4 + rnd() * .4 : .26;

  z.body.setLinvel({ x: v.x + (z.aim.x * speed - v.x) * .12, y: v.y, z: v.z + (z.aim.z * speed - v.z) * .12 }, true);
  if (speed) z.yaw = turnTo(z.yaw, Math.atan2(-z.aim.x, -z.aim.z), .12);
}

let tick = 0;
function step() {
  if (mode !== 'play') return;
  if (sonT) { sonT += STEP; tick++; if (tren) tren.position.z -= Math.min(14, sonT * sonT * 1.1) * STEP; if (sonT > 6) { sfx.win(); kayitSil(); setMode('win'); } return; }
  time += STEP; tick++; noticeT = Math.max(0, noticeT - STEP);
  if (tick % 12 === 0) { arabaDolu(arabalar.filter(a => a !== surulen)); if (inside < 0) toPlayer.update(player.pos.x, player.pos.z); else toPlayer.update(shelters[inside].door.x, shelters[inside].door.z); }
  if (tick % 15 === 0) pickGoal();
  if (tick % 30 === 7) populate(); if (tick % 30 === 20) katBak();
  stepPlayer(); stepShelter();
  if (sonT) return; const bag: Baglam = {
    pos: player.pos, use: wantTalk, rnd, bitti: i => i < 0 || state[i].state === 'clear' || state[i].state === 'broken', engel: blockedAt, yakin: side.yakin, arabada: surulen !== null, ezilen, yaz: notice, telsiz,
    araba: () => { let a = arabalar.filter(q => !q.bozuk); if (!a.length) { arabalar.forEach(q => q.sifirla()); a = arabalar; } const q = a.sort((m, n) => Math.hypot(m.x - player.pos.x, m.z - player.pos.z) - Math.hypot(n.x - player.pos.x, n.z - player.pos.z))[0]; return q ? { x: q.x, z: q.z } : null; },
    av: () => { let en = null as Zombie | null, u = 1e9; for (const z of zombies) { if (z.dead || z.yer >= 0) continue; const d = z.pos.distanceTo(player.pos); if (d > 6 && d < u && !katAt(z.pos.x, z.pos.z)) { u = d; en = z; } } return en ? { x: Math.round(en.pos.x / 6) * 6, z: Math.round(en.pos.z / 6) * 6 } : null; },
    binada: no => zombies.filter(z => !z.dead && z.yer === no).map(z => z.pos), doldur: no => { arm(); doluEv = no; const n = bolum.binalar![no].zombi; for (const k of katlar) if (k.bina === no && !temizKat.has(katlar.indexOf(k))) summon({ x: k.x + 2, z: k.z, rx: 11, rz: 7, n }, -1, no); },
    patron: { getir: (id, x, z) => { arm(); const q = zombies.find(o => o.patron === id); if (q) { let a = x, b = z; for (let n = 0; blockedAt(a, b) && n < 80; n++) { a = x + (rnd() - .5) * 8; b = z + (rnd() - .5) * 8; } revive(q, a, b, -1); } }, nerede: id => { const q = zombies.find(o => o.patron === id); return q && !q.dead ? q.pos : null; } },
    cagir: (g: Grup) => summon({ x: cx(g.c), z: cz(g.r), rx: g.rx, rz: g.rz, n: g.sayi }),
    silahla: arm, dalga: (x, z, n) => { const l = streets.filter(q => { const d = Math.hypot(cx(q.c) - x, cz(q.r) - z); return d > 20 && d < 42 && toPlayer.at(cx(q.c), cz(q.r)) < 60; }); if (l.length) { const q = l[Math.floor(rnd() * l.length)]; summon({ x: cx(q.c), z: cz(q.r), rx: 3, rz: 3, n }, -1, -1, 30); sfx.alarm(); } },
    odul: (t, g, o) => { if (t === 'erzak') { player.erzak++; sfx.pick(); notice('Erzak aldın. H: ye, can kazan'); return; }
      const y = yanNo >= 0 && yan.liste[0] === g; let alt = ''; if (o?.can) { LIVES += o.can; player.lives = LIVES; alt = `En fazla canın ${LIVES} oldu`; } else if (g!.tur === 'kurtar') { player.lives = Math.min(LIVES, player.lives + 1); alt = 'Bir can kazandın'; } if (o?.erzak) { player.erzak += o.erzak; alt = `${o.erzak} erzak kazandın`; } if (o?.silah) { const k = WEAPONS.findIndex(w => w.id === o.silah); if (take(k, WEAPONS[k].uses)) alt = `${WEAPONS[k].name} kazandın`; else { player.erzak += 2; alt = '2 erzak kazandın'; } }
      kart(y ? 'YAN GÖREV TAMAM' : 'GÖREV TAMAM', g!.ad, alt); sfx.mission(); if (y) { yanBitti.add(yanNo); yanNo = -1; } goalAt = { x: 1e9, z: 0 }; kaydet(); },
  };
  missions.adim(STEP, bag); if (yanNo >= 0) yan.adim(STEP, bag);
  for (const k of kozalar) if (k.on && Math.hypot(k.g.position.x - player.pos.x, k.g.position.z - player.pos.z) < 1.5) { k.on = k.g.visible = false; const n = kozaSay(); sfx.pick(); if (n % 5 === 0) { LIVES++; player.lives = LIVES; kart('SAKLI KOZALAR', `${n} koza buldun`, `En fazla canın ${LIVES} oldu`); sfx.mission(); } else notice(`Saklı koza: ${n} / ${kozalar.length}`); }
  for (const z of zombies) { stepZombie(z); if (mode as Mode === 'lose') break; }
  world.step();
  const q = player.body.translation(); player.pos.set(q.x, Math.max(0, q.y - FOOT), q.z);
  for (const z of zombies) { if (z.dead) continue; const t = z.body.translation(); z.pos.set(t.x, Math.max(0, t.y - FOOT), t.z); }
  if (player.lives === 1 && (heart -= STEP) < 0) { heart = .85; sfx.heart(); }
  if (mode as Mode === 'play' && missions.kacis && (!BIG || (!surulen && yanNo < 0 && (bot || wantTalk))) && EXITS.some(e => Math.abs(e.x - q.x) < 3 && Math.abs(e.z - q.z) < (e.tram ? 9 : 6.2))) {
    if (!bestText || time < Number(bestText)) { bestText = String(time); try { localStorage.setItem('carsi-en-iyi', bestText); } catch { /* kayıt kapalı */ } }
    if (tren && BIG) { if (surulen) in_(); sonT = .001; sfx.mission(); player.body.setEnabled(true); } else { sfx.win(); setMode('win'); }
  }
}

// ---- canlandırma ve çizim ------------------------------------------------------------
function animate(dt: number) {
  const p = player, v = p.body.linvel(), s = Math.hypot(v.x, v.z), r = p.rig, moving = mode === 'play' ? s : 0;
  r.phase += moving * dt * (moving > 5 ? 1.75 : 2.1);
  const amp = THREE.MathUtils.clamp(moving / 7, 0, 1);
  r.stride(amp * .95, amp * amp * .42, amp * .9);
  if (moving < .3) { const b = Math.sin(performanceT * 2.6) * .02; r.j.chest.rotation.x = b; }
  if (!p.grounded) { r.j.legL.rotation.x = .9; r.j.shinL.rotation.x = -1.2; r.j.legR.rotation.x = -.3; r.j.shinR.rotation.x = -.6; }
  if (p.shoveT < 1) { const k = Math.sin(Math.min(1, p.shoveT * 1.6) * Math.PI); for (const a of ['armL', 'armR'] as const) r.j[a].rotation.x = THREE.MathUtils.lerp(r.j[a].rotation.x, 1.55, k); r.j.foreL.rotation.x = r.j.foreR.rotation.x = 1.2 * (1 - k); }
  if (busy()) {
    const w = weaponNow(), t = p.stabT, L = THREE.MathUtils.lerp, S = THREE.MathUtils.smoothstep, k = S(t, 0, w.hit * .6) * (1 - S(t, w.len * .66, w.len)), h = S(t, w.hit * .65, w.hit);
    if (w.mode === 'sapla') { // başının üstünden öne sapla
      r.j.armR.rotation.x = L(r.j.armR.rotation.x, L(2.75, 1.72, h), k); r.j.armR.rotation.z = L(.12, -.12, k); r.j.foreR.rotation.x = L(r.j.foreR.rotation.x, L(1.5, .12, h), k);
      r.j.armL.rotation.x = L(r.j.armL.rotation.x, 1.35, k); r.j.foreL.rotation.x = L(r.j.foreL.rotation.x, .5, k); r.j.chest.rotation.x = L(r.j.chest.rotation.x, L(.18, -.3, h), k); r.j.chest.rotation.y = L(r.j.chest.rotation.y, L(-.45, .4, h), k);
    } else if (w.mode === 'savur') { // iki elle omuzdan savur
      r.j.armR.rotation.x = L(r.j.armR.rotation.x, L(2.5, 1.35, h), k); r.j.armR.rotation.z = L(.12, L(.35, -.45, h), k); r.j.foreR.rotation.x = L(r.j.foreR.rotation.x, L(1.7, .15, h), k);
      r.j.armL.rotation.x = L(r.j.armL.rotation.x, L(2.2, 1.35, h), k); r.j.armL.rotation.z = L(-.12, L(.75, .5, h), k); r.j.foreL.rotation.x = L(r.j.foreL.rotation.x, L(1.8, .35, h), k); r.j.chest.rotation.x = L(r.j.chest.rotation.x, L(.24, -.42, h), k); r.j.chest.rotation.y = L(r.j.chest.rotation.y, L(-.95, .75, h), k);
    } else if (w.mode === 'durt') { // iki elle öne dürt
      r.j.armR.rotation.x = L(r.j.armR.rotation.x, L(.35, 1.5, h), k); r.j.armR.rotation.z = L(.12, -.05, k); r.j.foreR.rotation.x = L(r.j.foreR.rotation.x, L(1.25, .1, h), k);
      r.j.armL.rotation.set(L(r.j.armL.rotation.x, L(1.1, 1.5, h), k), 0, L(-.12, .5, k)); r.j.foreL.rotation.x = L(r.j.foreL.rotation.x, L(.7, .25, h), k); r.j.chest.rotation.x = L(r.j.chest.rotation.x, L(.05, -.3, h), k); r.j.chest.rotation.y = L(r.j.chest.rotation.y, L(-.6, .35, h), k);
    } else if (w.mode === 'ok') { // kirişi yanağa kadar çek, bırak
      const pull = S(t, 0, w.hit * .85) * Number(t < w.hit); r.j.armL.rotation.set(1.5, 0, .12); r.j.foreL.rotation.x = .06; r.j.armR.rotation.set(1.5, 0, L(.1, -.75, pull)); r.j.foreR.rotation.x = L(.35, 2.1, pull); r.j.chest.rotation.y = L(.1, -.5, pull);
    } else { const kick = Math.exp(-Math.max(0, t - w.hit) * 16) * Number(t >= w.hit); r.j.armR.rotation.x = 1.55 + kick * .38; r.j.armR.rotation.z = -.05; r.j.foreR.rotation.x = .02 + kick * .2; r.j.armL.rotation.set(1.4, 0, .55); r.j.foreL.rotation.x = .35; r.j.chest.rotation.y = .08; }
  } else if (WEAPONS[p.weapon]?.mode === 'ok') { // yeni oku sırttan al, kirişe tak
    const w = weaponNow(), q = p.stabWait > 0 ? 1 - Math.min(1, p.stabWait / w.reload!) : 1, L = THREE.MathUtils.lerp, S = THREE.MathUtils.smoothstep; r.j.armL.rotation.set(q < 1 ? 1.15 : .75, 0, .1); r.j.foreL.rotation.x = .35;
    if (q < 1) { const b = S(q, 0, .3) * (1 - S(q, .42, .7)); r.j.armR.rotation.set(L(1.0, 2.7, b), 0, L(-.35, .25, b)); r.j.foreR.rotation.x = L(.9, 2.2, b); }
  } else if (WEAPONS[p.weapon]?.mode === 'durt') { r.j.armR.rotation.x = r.j.armR.rotation.x * .4 + .25; r.j.foreR.rotation.x = 1.15;
  } else if (p.weapon === 4) { r.j.armR.rotation.set(1.05, 0, -.02); r.j.foreR.rotation.x = .5; r.j.armL.rotation.set(1.0, 0, .5); r.j.foreL.rotation.x = .7; } else if (p.weapon >= 0) { r.j.foreR.rotation.x = Math.max(r.j.foreR.rotation.x, .95); }
  if (mode === 'lose') { r.j.chest.rotation.x = -.8; r.j.legL.rotation.x = r.j.legR.rotation.x = 1.2; r.j.shinL.rotation.x = r.j.shinR.rotation.x = -2.3; r.j.hips.position.y = .52; }
  if (mode === 'menu') r.root.scale.setScalar(.001); else r.root.scale.set(hero.en, hero.boy, hero.en); if (surulen || sonT) r.root.scale.setScalar(.001); r.root.position.copy(p.pos); r.root.rotation.y = p.yaw; for (const a of arabalar) { const m = a.mesh; m.rotation.z = a.sars * Math.sin(performanceT * 40) * .03; m.position.y = a === surulen ? Math.abs(Math.sin(performanceT * 18)) * .012 : a.bozuk ? -.12 : 0; } if (surulen) motor(surulen.v);
  const foot = Math.floor(r.phase / Math.PI);
  if (foot !== lastFoot) { lastFoot = foot; if (p.grounded && moving > 1) sfx.step(moving > 5.5); }

  for (const z of zombies) {
    const zv = z.body.linvel(), zs = Math.hypot(zv.x, zv.z), g = z.rig, j = g.j, t = performanceT + z.seed * 7;
    g.phase += (mode === 'menu' ? .9 : Math.min(zs, 5) * 2.3) * dt;
    g.stride(mode === 'menu' ? .26 : THREE.MathUtils.clamp(zs / 6, .04, .62), z.alert > 0 ? .3 : .16, .1);
    // Çökük duruş: baş düşük ve yana yatık, omuzlar eğri, bir bacak sürüklenir
    const w = Math.sin(z.seed * 9), side = w > 0 ? 1 : -1, hunt = z.stun > 0 ? 0 : z.attack > 0 ? 1.7 : z.alert > 0 ? 1.15 : 0;
    j.legL.rotation.x = j.legL.rotation.x * .55 + .1; j.shinL.rotation.x -= .12; j.shinR.rotation.x -= .06;
    j.armL.rotation.set((hunt ? hunt * (side > 0 ? 1.05 : .55) : .1) + Math.sin(t * 1.7) * .1, 0, -.1 - .05 * Math.sin(t * .9)); j.armR.rotation.set((hunt ? hunt * (side > 0 ? .5 : 1.05) : .04) + Math.sin(t * 1.4 + 1) * .12, 0, .1);
    j.foreL.rotation.x = hunt ? .25 : .18 + .1 * w; j.foreR.rotation.x = hunt ? .45 : .32;
    j.hips.rotation.z = Math.sin(g.phase) * .07; j.chest.rotation.x -= hunt ? .12 : .2; j.chest.rotation.z = Math.sin(g.phase) * .1 + .13 * side;
    const lean = z.gait < .35 ? .34 : z.gait < .6 ? .16 : 0, limp = z.gait > .7 ? .16 : .05; // kimi iki büklüm, kimi topallıyor
    j.chest.rotation.x -= lean; j.hips.rotation.z += Math.max(0, Math.sin(g.phase)) * limp; j.hips.position.y -= Math.max(0, Math.sin(g.phase)) * limp * .35; if (z.gait > .7) { j.legR.rotation.x *= .45; j.shinR.rotation.x = -.05; }
    j.head.rotation.set(hunt ? .32 + lean * .8 : -.38 + .1 * Math.sin(t * .6), Math.sin(t * .7) * .3, .28 * side + Math.sin(t * 1.1) * .05);
    if (z.stun > 0) { j.chest.rotation.x = Math.min(.55, z.stun); j.head.rotation.x = .4; }
    g.root.scale.copy(z.dead > 90 ? tmp.setScalar(.001) : z.size).multiplyScalar(z.pos.distanceTo(tmp.set(camera.position.x, z.pos.y, camera.position.z)) < 1.7 && mode !== 'menu' ? .001 : 1); // kameranın önünü kapatmasın
    g.root.position.copy(z.pos); g.root.rotation.set(0, z.yaw, 0);
    if (z.dead) { // önce dizler çözülür, sonra devrilir
      const t = z.dead, k = THREE.MathUtils.smoothstep(t, 0, .3), f = Math.min(1, Math.max(0, t - .1) / .55) ** 2, bump = t > .65 ? Math.exp(-(t - .65) * 9) * Math.sin((t - .65) * 22) * .06 : 0, s = Math.sin(z.seed * 9), L = THREE.MathUtils.lerp;
      g.root.rotation.x = z.fall * (f * Math.PI / 2 - bump); g.root.position.y = f * .13; const bend = k * (1 - f * .75);
      j.hips.rotation.set(0, 0, 0); j.hips.position.y = .95 - bend * .22; j.legL.rotation.x = bend * .9 + f * .12; j.shinL.rotation.x = -bend * 1.7 - f * .2; j.legR.rotation.x = bend * .7; j.shinR.rotation.x = -bend * 1.5 - .05;
      j.chest.rotation.set(L(-.1, 0, f), 0, s * .12 * k); j.head.rotation.set(L(.75, .1, f) * k, s * .7 * f, .2 * s);
      j.armL.rotation.set(L(.5, -.05, f), 0, -L(.3, 1.1 + s * .3, f)); j.armR.rotation.set(L(.7, -.05, f), 0, L(.3, .8 - s * .3, f)); j.foreL.rotation.x = .3 * (1 - f); j.foreR.rotation.x = .4 * (1 - f);
    }
  }
  const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  crates.forEach((b, i) => crateMesh.setMatrixAt(i, m.compose(tmp.copy(b.translation()), quat.copy(b.rotation()), one)));
  crateMesh.instanceMatrix.needsUpdate = true;
}
const tmp = new THREE.Vector3(), quat = new THREE.Quaternion(), look = new THREE.Vector3();
let performanceT = 0;

function draw(dt: number) {
  if (mode === 'edit' && editor) { performanceT += dt; editor.update(dt); camera.updateMatrixWorld(); playerCrowd.update(camera); zombieCrowd.update(camera); updateLight(tmp.set(camera.position.x, 0, camera.position.z - 6).clone(), performanceT); ink.render(scene, camera); return; }
  performanceT += dt; shake = Math.max(0, shake - dt);
  animate(dt);
  const hx = player.pos.x + Math.cos(camYaw) * .45, hz = player.pos.z - Math.sin(camYaw) * .45, bx = Math.sin(camYaw), bz = Math.cos(camYaw);
  const far0 = surulen ? 7.6 + Math.abs(surulen.v) * .12 : 4.4; let want = far0;
  for (let d = .4; d <= far0 + .4; d += .15) if ([-.3, 0, .3].some(o => solid(hx + bx * d + bz * o, hz + bz * d - bx * o))) { want = Math.max(.7, d - .45); break; }
  camDist += (want - camDist) * (want < camDist ? 1 : Math.min(1, dt * 4));
  const h = Math.cos(camPitch) * camDist;
  look.set(hx, player.pos.y + 1.55, hz);
  camera.position.set(hx + bx * h, Math.min(surulen ? 6 : katAt(player.pos.x, player.pos.z) ? 3.15 : 4.4, look.y + Math.sin(surulen ? camPitch + .12 : camPitch) * camDist + .1), hz + bz * h);
  if ([[1.7, 0], [-1.7, 0], [0, 1.7], [0, -1.7]].some(([x, z]) => solid(camera.position.x + x, camera.position.z + z)) && inside < 0 && !katAt(player.pos.x, player.pos.z)) camera.position.y = Math.min(camera.position.y, 2.5); // tentelerin altında kal
  if (shake) camera.position.add(tmp.set(Math.sin(shake * 90), Math.cos(shake * 77), 0).multiplyScalar(shake * .25));
  camera.lookAt(look.x - bx * 3, look.y - .1, look.z - bz * 3);
  if (inside >= 0 && mode !== 'menu') { // odanın içinden, omuz üstü
    const d = shelters[inside], bus = d.type === 'bus', max = bus ? 3.3 : 3.2; let k = max; for (let q = .5; q <= max; q += .1) if (bus ? solid(hx + bx * (q + .45), hz + bz * (q + .45)) : Math.abs(hx + bx * q - d.x) > d.hw - .12 || Math.abs(hz + bz * q - d.z) > d.hd - .12) { k = Math.max(1.25, q - .1); break; }
    camDist = k; const y = player.pos.y + 1.62 + (bus ? .75 : .32) + Math.sin(camPitch) * k * .6; camera.position.set(hx + bx * k, y, hz + bz * k); if (!bus) { camera.position.x = THREE.MathUtils.clamp(camera.position.x, d.x - d.hw + .25, d.x + d.hw - .25); camera.position.z = THREE.MathUtils.clamp(camera.position.z, d.z - d.hd + .25, d.z + d.hd - .25); } if (shake) camera.position.y += Math.sin(shake * 90) * shake * .12; camera.lookAt(hx - bx * 2.4, player.pos.y + 1.45 - camPitch * .6, hz - bz * 2.4);
  }
  if (mode === 'menu') { const s = Math.sin(performanceT * .3); camera.position.set(startX + s * .25, 1.62, .55); camera.lookAt(startX + s * .1, 1.5, -6); }
  if (sonT && tren && trenProp) { camera.position.set(trenProp.x + 5.6, 2.1 + sonT * .25, trenProp.z + 15); camera.lookAt(tren.position.x, 1.9, Math.max(tren.position.z, trenProp.z - 60)); }
  const fov = surulen ? 64 + Math.abs(surulen.v) * .9 : 62 + Math.max(0, player.speed - WALK) * 2.6;
  if (Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }
  state.forEach((h, i) => { h.shut += ((i === inside ? 1 : h.state === 'broken' ? .12 : 0) - h.shut) * Math.min(1, dt * 11); views[i].update(h.shut, i === inside, camera, h.jolt); });
  camera.updateMatrixWorld(); playerCrowd.update(camera); zombieCrowd.update(camera); splash.update(dt); shot.update(dt); { const g = inside >= 0 || mode === 'menu' || surulen !== null || sonT > 0; missions.ciz(dt, performanceT, camera, g); if (yanNo >= 0) yan.ciz(dt, performanceT, camera, g); verenler.ciz(performanceT, camera, player.pos, n => n !== yanNo && !yanBitti.has(n) && mode !== 'menu'); }
  for (const k of kozalar) if (k.on) { const m = k.g.getObjectByName('tur')!; m.rotation.y = performanceT; m.position.y = .8 + Math.sin(performanceT * 2) * .08; }
  for (const k of supplies) if (k.on) { const m = k.g.getObjectByName('tur')!; k.g.visible = mode !== 'menu'; m.rotation.y = performanceT * 1.4; }
  inHand.forEach((g, i) => {
    g.visible = i === player.weapon && mode !== 'menu' && !surulen && !sonT; if (!g.visible) return; const w = WEAPONS[i], S = THREE.MathUtils.smoothstep, t = player.stabT;
    if (w.mode === 'ok') { const q = player.stabWait > 0 && !busy() ? 1 - player.stabWait / w.reload! : 1; bend(g, busy() && t < w.hit ? S(t, 0, w.hit * .85) : 0, busy() ? t < w.hit : q > .72); g.matrix.multiplyMatrices(player.rig.j.foreL.matrixWorld, gripGun); return; }
    if (w.mode === 'durt') { const k = busy() ? S(t, 0, w.hit * .5) * (1 - S(t, w.len * .7, w.len)) : 0; turn.makeRotationX(THREE.MathUtils.lerp(1.75, -.02, k)); g.matrix.multiplyMatrices(player.rig.j.foreR.matrixWorld, turn.setPosition(0, -.335, -.012)); return; }
    g.matrix.multiplyMatrices(player.rig.j.foreR.matrixWorld, i === 4 ? gripGun : grip);
  });
  for (const k of pickups) if (k.on) { k.group.visible = mode !== 'menu'; k.tool.rotation.set(0, performanceT * 1.8 + k.kind, .5); k.tool.position.y = 1.15 + Math.sin(performanceT * 2.4 + k.kind) * .07; }
  updateLight(player.pos, performanceT);
  hud(dt);
  ink.render(scene, camera);
}
let hudLives = -1, hudArm = '', miniT = 0;
const mini = $('mini') as HTMLCanvasElement;
function hud(dt: number) {
  if (hudLives !== player.lives) { hudLives = player.lives; $('lives').replaceChildren(...Array.from({ length: LIVES }, (_, i) => { const e = document.createElement('i'); if (i < hudLives) e.className = 'on'; return e; })); $('lives').setAttribute('aria-label', `Can: ${hudLives} / ${LIVES}`); }
  const h = inside >= 0 ? state[inside] : null, door = nearDoor(), word = (i: number) => shelters[i].type === 'bus' ? 'kapıyı kapat' : 'kepengi indir';
  $('goal').textContent = h ? h.state === 'clear' ? 'Temiz. Dışarı çık ve yola devam et' : `${h.wave}. grup: ${crew(inside).length} zombi kaldı` : BIG ? `${izle().metin()}${izle().hedef(player.pos) ? ` · ${kapidan(player.pos, izle().hedef(player.pos)!) !== izle().hedef(player.pos) && katAt(player.pos.x, player.pos.z) ? 'geçide ' : ''}${Math.round(Math.min(999, goalField.at(player.pos.x, player.pos.z)))} m` : ''}` : goal < 0 ? `Çıkışa koş: ${EXITS[0].ad}` : `${shelters[goal].type === 'bus' ? 'Otobüse' : `${shelters[goal].name} dükkânına`} sığın · ${Math.round(goalField.at(player.pos.x, player.pos.z))} m`;
  $('street').textContent = streetName(player.pos.x, player.pos.z); $('hp').hidden = !h; if (h) $('hpname').textContent = h.def.type === 'bus' ? 'Kapının dayanıklılığı' : 'Kepengin dayanıklılığı'; if (h) $('hpbar').style.transform = `scaleX(${Math.max(0, h.hp / 100)})`;
  $('gorevno').textContent = BIG ? yanNo >= 0 ? `Yan görev: ${yan.liste[0]?.ad ?? ''}` : `Görev ${Math.min(missions.i + 1, missions.liste.length)} / ${missions.liste.length}` : ''; $('erzak').textContent = `Erzak: ${player.erzak}${player.erzak ? ' (H: ye, can kazan)' : ''}`;
  const ask = missions.soru(player.pos, side.yakin) || yan.soru(player.pos, side.yakin), gc = surulen ? null : yakinGecit(), ar = yakinAraba(), kisi = yanNo < 0 ? verenler.kisiler.find(k => !yanBitti.has(k.no) && Math.hypot(k.x - player.pos.x, k.z - player.pos.z) < 2.6) : undefined;
  document.body.toggleAttribute('data-son', sonT > 0); $('araba').hidden = !surulen; if (surulen) { $('hiz').textContent = String(Math.round(Math.abs(surulen.v) * 3.6)); $('ahp').style.transform = `scaleX(${Math.max(0, surulen.hp / 100)})`; }
  $('koza').textContent = kozalar.length ? `Koza: ${kozaSay()} / ${kozalar.length}` : '';
  if (telsizT > 0) { telsizT -= dt; if (telsizT <= 0) $('telsiz').hidden = true; } else if (konusma.length && mode === 'play') { const k = konusma.shift()!; $('telsiz').replaceChildren(Object.assign(document.createElement('b'), { textContent: k.kim }), ` ${k.soz}`); $('telsiz').hidden = false; telsizT = 2.4 + k.soz.length * .055; sfx.radio(); }
  kartT = Math.max(0, kartT - dt); $('kart').style.opacity = String(Math.min(1, kartT * 1.6));
  const kalk = BIG && missions.kacis && yanNo < 0 && EXITS.some(e => Math.abs(e.x - player.pos.x) < 3 && Math.abs(e.z - player.pos.z) < 9);
  $('prompt').textContent = sonT || surulen ? '' : kalk ? "E: İpekböceği'ne bin" : ask ? ask : kisi ? `E: ${karakterler[yanlar[kisi.no].veren.kisi].ad} ile konuş` : gc ? gc.ic ? gc.g.kat ? `E: ${gc.g.kat + 1}. kata çık` : `E: ${katlar.find(k => k.bina === gc.g.bina)!.ad} içine gir` : gc.g.kat ? 'E: aşağı in' : 'E: dışarı çık' : ar && inside < 0 ? 'E: arabaya bin' : h ? h.state === 'clear' ? 'E: çık' : '' : door >= 0 ? `E: içeri gir ve ${word(door)}` : ''; $('prompt').hidden = !$('prompt').textContent;
  if ((miniT -= dt) < 0) { miniT = .06; drawMini(mini, player.pos, camYaw, zombies.filter(z => !z.dead).map(z => z.pos), path, BIG ? goalAt : goal < 0 ? path[path.length - 1] ?? null : shelters[goal].door, state.map(s => ({ x: s.def.door.x, z: s.def.door.z, state: s.state })), [...izle().noktalar(), ...kozalar.filter(k => k.on && k.g.position.distanceTo(player.pos) < 45).map(k => k.g.position), ...supplies.filter(k => k.on).map(k => k.g.position)]); }
  const loading = weaponNow()?.reload && player.stabWait > 0, arm = `${player.weapon} ${player.inv} ${player.kills} ${loading}`;
  if (arm !== hudArm) {
    hudArm = arm; const w = weaponNow(); $('tool').textContent = w ? loading ? 'Ok takılıyor…' : Number.isFinite(player.inv[player.weapon]) ? `${w.name} · ${player.inv[player.weapon]} ${w.mode === 'ates' ? 'mermi' : 'vuruş'}` : `${w.name} · bitmez` : 'Elin boş';
    $('slots').replaceChildren(...slots().map((i, n0) => { const q = WEAPONS[i]; const e = document.createElement('span'), n = document.createElement('b'); n.textContent = String(n0 + 1); e.append(n, player.inv[i] ? q.short : '·'); e.className = i === player.weapon ? 'now' : player.inv[i] ? 'have' : ''; return e; }));
    $('hint').textContent = w ? `J: ${w.mode === 'ates' ? 'ateş et' : w.mode === 'ok' ? 'ok at' : 'vur'}, K: it, Q: değiştir, X: bırak` : 'K: it. Yerdeki silahları topla'; $('kills').textContent = `İndirdiğin zombi: ${player.kills}`; $('aim').hidden = !far();
  }
  $('bar').style.transform = `scaleX(${player.stamina})`; $('bar').className = player.tired ? 'tired' : '';
  $('time').textContent = clock(time); { const q = inside >= 0 ? shelters[inside].door : player.pos; const u = toExit.at(q.x, q.z); $('dist').textContent = Number.isFinite(u) ? `${Math.round(u)} m` : katAt(q.x, q.z) ? 'Bina içi' : '…'; }
  $('hurt').style.opacity = String(Math.max(player.safe > .5 ? (player.safe - .5) : 0, player.lives === 1 && mode === 'play' ? .35 + Math.sin(performanceT * 7) * .1 : 0));
  $('notice').style.opacity = String(Math.min(1, noticeT * 2));
}
function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); ink.resize(); }
addEventListener('resize', resize);

// ---- otomatik kontrol (tools/shot.mjs): ?test açıkken zaman yalnızca advance() ile ilerler ----
const game = {
  advance: (s: number, render = true) => { for (let i = 0; i < Math.round(s / STEP) && mode === 'play'; i++) step(); if (render) draw(1 / 60); },
  kare: (s: number) => { for (let i = 0; i < Math.round(s / STEP) && mode === 'play'; i++) step(); draw(s); }, botla: (v: boolean) => { bot = v; },
  start: (n: number, useBot: boolean) => { temizKat.clear(); doluEv = -1; kayit = null; seed = n; bot = useBot; reset(); setMode('play'); },
  state: () => ({ mode, time: +time.toFixed(1), x: +player.pos.x.toFixed(2), y: +player.pos.y.toFixed(2), z: +player.pos.z.toFixed(2), lives: player.lives, dist: Math.round(toExit.at(player.pos.x, player.pos.z)), chasing: zombies.filter(z => z.alert > 0).length, kills: player.kills, weapon: player.weapon, inv: player.inv.join(), inside, goal, yan: yanNo, gorev: missions.i, arabada: surulen ? +surulen.v.toFixed(1) : null, ezilen, kat: katAt(player.pos.x, player.pos.z)?.kat ?? -1, hedef: goalAt, erzak: player.erzak, hp: inside >= 0 ? Math.round(state[inside].hp) : 0, states: state.map(h => h.state).join(), inWall: [...(inside < 0 ? [player] : []), ...zombies.filter(z => !z.dead)].filter(o => solid(o.pos.x, o.pos.z)).length, calls: ink.calls, tris: ink.tris }),
  look: (off: number) => { bot = false; camYaw += off; },
  lineup: () => { [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => { const z = zombies[i]; z.pos.set(-2.4 + (i % 4) * 1.6 + (i > 3 ? .8 : 0), 0, -3 - (i > 3 ? 1.6 : 0)); z.body.setTranslation({ x: z.pos.x, y: FOOT, z: z.pos.z }, true); z.yaw = Math.PI + (i % 3 - 1) * .5; }); player.pos.x = 30; draw(1 / 60); camera.position.set(-.3, 1.55, -.9); camera.lookAt(-.2, 1.25, -3); camera.updateMatrixWorld(); zombieCrowd.update(camera); updateLight(new THREE.Vector3(0, 0, -2), 1); ink.render(scene, camera); },
  info: () => inside >= 0 ? `w${state[inside].wave} ${state[inside].since.toFixed(0)}s kalan${crew(inside).length} silah${player.weapon}/${player.inv} ` + crew(inside).map(z => [(z.pos.x - player.pos.x).toFixed(1), (z.pos.z - player.pos.z).toFixed(1), z.stun.toFixed(1)].join()).join(' ') : '',
  kurtardi: () => missions.simdi?.tur === 'kurtar' && missions.suruyor, patronYakin: (d: number) => zombies.some(z => z.patron && !z.dead && z.pos.distanceTo(player.pos) < d),
  devam: () => begin(), can: (n: number) => { player.lives = n; },
  bin: (i: number) => { const a = arabalar[i]; player.pos.set(a.x, 0, a.z); bin(a); }, kat: (n: number) => { const g = gecitler[n]; gecitAc(g, true); }, bagla: (x: number, z: number, yaw: number) => { place(player.body, x, z); player.pos.set(x, 0, z); camYaw = player.yaw = yaw; }, son: () => { sonT = .001; }, yanAl: (i: number) => { yanNo = i; yan.liste = [yanlar[i]]; yan.git(0, { rnd, engel: blockedAt }); goalAt = { x: 1e9, z: 0 }; }, kayitVar: () => kayit?.i ?? -1,
  gorev: (i: number) => { missions.git(i, { rnd, engel: blockedAt }); goalAt = { x: 1e9, z: 0 }; pickGoal(); draw(1 / 60); },
  give: (k: number) => { player.inv = WEAPONS.map(w => w.uses); player.bag = [own, k].filter((q, n, a) => a.indexOf(q) === n); player.weapon = k; player.stabWait = 0; player.stabT = 9; },
  enter: (i: number) => { enter(i); draw(1 / 60); }, tidy: () => { for (const z of zombies) if (z.sid === 0 && !z.dead) kill(z, 0, 1); },
  kahraman: () => { player.bag = [own]; player.weapon = own; player.inv = kit(); player.stabWait = 0; },
  duel: () => { reset(); const z = zombies[1]; z.body.setTranslation({ x: 0, y: FOOT, z: -2 }, true); z.pos.set(0, 0, -2); player.weapon = 0; player.inv = [5, 4, 3, 10, 8, 0, 0, 0]; player.lives = 4; bot = false; camYaw = -.75; },
  goto: (c: number, r: number, yaw = 0) => { const x = cx(c); place(player.body, x, cz(r)); player.pos.set(x, 0, cz(r)); camYaw = player.yaw = yaw; camDist = 4.4; draw(1 / 60); },
};
Object.assign(window, { game });

resize(); reset(); if (START.c === 26) poster(); setMode('menu');
$('src').textContent = bolum.kaynak ?? '';
if (sessionStorage.getItem('duzenle')) edit();
if (TEST) draw(1 / 60);
else {
  let last = performance.now(), acc = 0;
  renderer.setAnimationLoop(now => {
    const dt = Math.min((now - last) / 1000, .1); last = now; slow = Math.max(0, slow - dt); acc += slow > 0 ? dt * .12 : dt; // vuruş anında kısa ağır çekim
    while (acc >= STEP) { step(); acc -= STEP; }
    draw(dt);
  });
}
