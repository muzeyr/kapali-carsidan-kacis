"""Binilen araçlar: motosiklet, bisiklet, elektrikli skuter. Marka yoktur, biçimler bizim.
Yüzeyler işaretli uzaklık alanından (SDF) çıkar: kapsül, kutu ve elipsler yumuşak birleşir, marching cubes ağ yapar, Blender sadeleştirir.
Kullanım: python models/binek.py <çıktı klasörü>   (bpy, numpy, scikit-image)
Eksen: y yukarı, +z ileri, ölçü metre, teker yere değer. Dönen parçalar ayrı düğümdür ve ekseni kendi başlangıcındadır."""
import sys, os, math, numpy as np, bpy
from skimage.measure import marching_cubes
OUT = sys.argv[-1]; A = np.array
RENK = {'boya': ((.48, .02, .02), .28, .1), 'siyah': ((.018, .018, .02), .62, 0), 'krom': ((.72, .72, .74), .2, .95), 'motor': ((.3, .3, .31), .42, .8), 'lastik': ((.022, .022, .024), .92, 0), 'far': ((1, .93, .75), .08, 0), 'stop': ((.55, .01, .01), .2, 0), 'ahsap': ((.2, .08, .03), .6, 0), 'beyaz': ((.75, .74, .7), .3, .1)}
# ---- uzaklık alanları; p: (...,3)
def kap(a, b, r, r2=None):
    a, b = A(a, float), A(b, float); r2 = r if r2 is None else r2; return (lambda p: (lambda t: np.linalg.norm(p - a - t[..., None] * (b - a), axis=-1) - (r + (r2 - r) * t))(np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)), np.minimum(a, b) - max(r, r2), np.maximum(a, b) + max(r, r2))
def don(p, c, e): # x ekseni çevresinde e radyan
    q = p - A(c, float); k, s = math.cos(e), math.sin(e); return np.stack([q[..., 0], q[..., 1] * k + q[..., 2] * s, -q[..., 1] * s + q[..., 2] * k], -1)
def elips(c, r, e=0):
    r = A(r, float); m = max(r); return (lambda p: (lambda q: (lambda k0, k1: k0 * (k0 - 1) / np.maximum(k1, 1e-6))(np.linalg.norm(q / r, axis=-1), np.linalg.norm(q / r ** 2, axis=-1)))(don(p, c, e)), A(c) - m, A(c) + m)
def kutu(c, b, yum=.01, e=0):
    b = A(b, float) / 2; m = np.linalg.norm(b); return (lambda p: (lambda q: np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - yum)(np.abs(don(p, c, e)) - b + yum), A(c) - m, A(c) + m)
def simit(c, R, r, kes=None): # x ekseninde dönen halka; kes(p): kalan kısım
    c = A(c, float)
    def f(p):
        q = p - c; d = np.hypot(np.hypot(q[..., 1], q[..., 2]) - R, q[..., 0]) - r; return d if kes is None else np.maximum(d, kes(q))
    return f, c - R - r, c + R + r
def disk(c, R, g, yum=.004):
    c = A(c, float)
    def f(p): q = p - c; d = np.stack([np.hypot(q[..., 1], q[..., 2]) - R + yum, np.abs(q[..., 0]) - g / 2 + yum], -1); return np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0) - yum
    return f, c - max(R, g), c + max(R, g)
def camur(c, R, gen, kal, a0, a1, egri=.5): # çamurluk: halka yayı; açı z'den y'ye
    c = A(c, float)
    def f(p):
        q = p - c; rr = np.hypot(q[..., 1], q[..., 2]); d = np.abs(rr - R + egri * q[..., 0] ** 2 / gen) - kal / 2; w = np.abs(q[..., 0]) - gen / 2; a = np.arctan2(q[..., 1], q[..., 2]); m = (a0 + a1) / 2; u = (np.abs(np.arctan2(np.sin(a - m), np.cos(a - m))) - (a1 - a0) / 2) * R; k = np.stack([d, w, u], -1); return np.linalg.norm(np.maximum(k, 0), axis=-1) + np.minimum(k.max(-1), 0) - .003
    return f, c - R - .03, c + R + .03
def bir(k, *s): # yumuşak birleşim
    def f(p):
        d = s[0][0](p)
        for q in s[1:]: e = q[0](p); h = np.clip(.5 + .5 * (e - d) / k, 0, 1); d = e * (1 - h) + d * h - k * h * (1 - h)
        return d
    return f, np.min([q[1] for q in s], 0), np.max([q[2] for q in s], 0)
def cikar(a, b, k=.006): return lambda p: (lambda x, y: (lambda h: x * (1 - h) - y * h + k * h * (1 - h))(np.clip(.5 - .5 * (x + y) / k, 0, 1)))(a[0](p), b[0](p)), a[1], a[2]
iki = lambda f: [f(1), f(-1)]
def ag(s, h, oran):
    a, b = s[1] - 3 * h, s[2] + 3 * h; n = np.ceil((b - a) / h).astype(int) + 1; X = np.stack(np.meshgrid(*[a[i] + np.arange(n[i]) * h for i in range(3)], indexing='ij'), -1).astype(np.float32); D = np.concatenate([s[0](X[i:i + 16]) for i in range(0, n[0], 16)]); v, f, _, _ = marching_cubes(D, 0, spacing=(h, h, h)); return v + a, f[:, ::-1], oran
def boru_ag(a, b, r, n=5):
    a, b = A(a, float), A(b, float); d = (b - a) / np.linalg.norm(b - a); x = np.cross(d, [1, 0, 0]); x = x if np.linalg.norm(x) > .1 else np.cross(d, [0, 1, 0]); x /= np.linalg.norm(x); y = np.cross(d, x); v = [c + r * (math.cos(t) * x + math.sin(t) * y) for c in (a, b) for t in [i * 2 * math.pi / n for i in range(n)]]; return A(v), A([t for i in range(n) for t in ([i, n + (i + 1) % n, n + i], [i, (i + 1) % n, n + (i + 1) % n])]), 1
def parca(ad, L, kok=(0, 0, 0), ust=None):
    o = bpy.data.objects.new(ad, None); bpy.context.collection.objects.link(o); o.location = kok; o.parent = ust
    for mal, v, f, oran in L:
        m = bpy.data.meshes.new(mal); m.from_pydata((v - A(kok)).tolist() if ust is None else (v - A(kok)).tolist(), [], f.tolist()); m.update(); g = bpy.data.objects.new(f'{ad}_{mal}', m); bpy.context.collection.objects.link(g); g.parent = o
        if mal not in bpy.data.materials:
            q = bpy.data.materials.new(mal); q.use_nodes = True; b = q.node_tree.nodes['Principled BSDF']; r = RENK[mal]; b.inputs['Base Color'].default_value = (*r[0], 1); b.inputs['Roughness'].default_value = r[1]; b.inputs['Metallic'].default_value = r[2]
        m.materials.append(bpy.data.materials[mal]); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
        if oran < 1: d = g.modifiers.new('d', 'DECIMATE'); d.ratio = oran
    return o
S = lambda mal, s, h=.006, oran=.12: (mal, *ag(s, h, oran))
def grup(mal, L): # hazır ağları tek parçada toplar
    v, f, n = [], [], 0
    for a, b, _ in L: v.append(a); f.append(b + n); n += len(a)
    return mal, np.concatenate(v), np.concatenate(f), 1
def teker(c, R, r, jant, tel, tasarim):
    L = [S('lastik', simit(c, R - r, r), .005 if r > .03 else .004, .1)]; c = A(c, float)
    if tasarim == 'kollu': L.append(S('siyah', bir(.012, simit(c, R - 2 * r - .002, .012), disk(c, .05, .07), *[kap(c + [0, .04 * math.sin(a), .04 * math.cos(a)], c + [0, (R - 2 * r) * math.sin(a + .12), (R - 2 * r) * math.cos(a + .12)], .013, .009) for a in [i * 2 * math.pi / 7 for i in range(7)]]), .005, .12)); L.append(S('krom', disk(c + [.05, 0, 0], R * .42, .005, .002), .004, .06))
    else: L.append(S('krom', simit(c, R - 2 * r, jant), .004, .08)); L.append(S('krom', disk(c, .018 if R > .3 else .03, .07), .004, .2)); L.append(grup('krom', [boru_ag(c + [.03 * (-1) ** i, .016 * math.sin(a), .016 * math.cos(a)], c + [0, (R - 2 * r) * math.sin(a + .25 * (-1) ** (i // 2)), (R - 2 * r) * math.cos(a + .25 * (-1) ** (i // 2))], .0011, 4) for i in range(tel) for a in [i * 2 * math.pi / tel]]))
    return L
def yaz(ad): bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, ad + '.glb'), export_yup=False, export_apply=True, export_texcoords=False, export_animations=False)
def sifir(): bpy.ops.wm.read_factory_settings(use_empty=True)

def motor():
    sifir(); AR, ON, R = (0, .31, -.69), (0, .31, .73), .31; D = A([0, .78, .5]); egim = (A([0, 1.0, .41]) - A(ON)); egim = egim / np.linalg.norm(egim)
    kasa = bir(.02, kap(D, (0, .7, .1), .024), kap((0, .7, .1), (0, .72, -.35), .02), *iki(lambda x: kap((x * .03, .74, .46), (x * .14, .3, .22), .018)), *iki(lambda x: kap((x * .14, .3, .22), (x * .15, .27, -.2), .018)), *iki(lambda x: kap((x * .15, .27, -.2), (x * .13, .7, -.3), .018)), *iki(lambda x: kap((x * .13, .7, -.3), (x * .1, .74, -.78), .015)), *iki(lambda x: kap((x * .13, .34, -.2), (x * .1, .31, -.69), .022)))
    amor = [S('krom', bir(.004, *iki(lambda x: kap((x * .13, .36, -.64), (x * .13, .68, -.5), .012))), .005, .15), S('siyah', bir(.002, *[simit((x * .13, .44 + i * .024, -.605 + i * .0105), .0, .03) for x in (1, -1) for i in range(8)]), .006, .15)]
    depo = bir(.07, elips((0, .87, .2), (.135, .12, .27), .12), elips((0, .84, .02), (.1, .09, .16), .1), *iki(lambda x: elips((x * .075, .86, .27), (.085, .1, .17), .1))); depo = cikar(cikar(cikar(depo, kutu((0, .71, .1), (.1, .2, .9), .02)), elips((.19, .84, .0), (.085, .12, .2))), elips((-.19, .84, .0), (.085, .12, .2)))
    sele = bir(.05, elips((0, .81, -.22), (.145, .055, .24), -.02), elips((0, .855, -.5), (.12, .05, .24), .06)); kuyruk = bir(.04, elips((0, .79, -.72), (.085, .05, .17), .25), elips((0, .74, -.35), (.13, .05, .3), .05))
    yan = bir(.02, *iki(lambda x: elips((x * .135, .6, -.17), (.03, .1, .15), .2)))
    silindir = bir(.004, *[kutu((0, .47 + i * .022, .1 + i * .006), (.25 if i < 8 else .2, .011, .19), .005, .25) for i in range(10)], kutu((0, .57, .13), (.15, .24, .13), .03, .25)); krank = bir(.03, kutu((0, .36, .05), (.25, .2, .36), .06), elips((.14, .37, -.02), (.05, .1, .12)), elips((-.14, .37, .1), (.05, .095, .1)), elips((0, .33, -.1), (.12, .09, .13)))
    egz = bir(.015, kap((.06, .55, .21), (.1, .46, .33), .021), kap((.1, .46, .33), (.13, .27, .24), .021), kap((.13, .27, .24), (.16, .25, -.15), .021), kap((.16, .25, -.15), (.18, .32, -.5), .032, .046), kap((.18, .32, -.5), (.185, .36, -.78), .046, .04))
    ayak = bir(.006, *iki(lambda x: kap((x * .12, .33, -.06), (x * .27, .33, -.06), .012)), *iki(lambda x: kap((x * .12, .4, -.42), (x * .24, .4, -.42), .01)))
    camA = camur(AR, R + .04, .15, .006, math.radians(70), math.radians(165)); stop = elips((0, .78, -.89), (.05, .022, .02)); plaka = kutu((0, .6, -.93), (.2, .12, .006), .003, -.3)
    G = parca('govde', [S('siyah', kasa), *amor, S('boya', depo, .005, .1), S('siyah', sele, .006, .1), S('boya', kuyruk, .006, .12), S('boya', yan, .006, .15), S('motor', silindir, .005, .16), S('motor', krank, .006, .12), S('krom', egz, .005, .12), S('krom', ayak, .006, .2), S('boya', camA, .0045, .07), S('stop', stop, .005, .3), S('beyaz', plaka, .004, .05), S('krom', bir(.01, elips((0, .985, .2), (.03, .012, .03))), .004, .3)])
    # gidon takımı: çatal ekseninde döner
    k = A([0, .9, .45]); c1 = lambda x: (x * .095, .31, .73); c2 = lambda x: tuple(A([x * .095, 0, 0]) + A(ON) + egim * .78)
    cat = bir(.004, *iki(lambda x: kap(c1(x), tuple(A(c1(x)) + egim * .36), .026)), *iki(lambda x: kap(c1(x), c2(x), .019))); tab = bir(.02, *[kutu(tuple(A(ON) + egim * q), (.24, .035, .07), .012, .4) for q in (.56, .74)], kap(tuple(A(ON) + egim * .52), tuple(A(ON) + egim * .78), .028))
    u = A(ON) + egim * .78; gid = bir(.02, *iki(lambda x: kap(tuple(u + [x * .05, .0, 0]), tuple(u + [x * .09, .085, -.02]), .011)), *iki(lambda x: kap(tuple(u + [x * .09, .085, -.02]), tuple(u + [x * .24, .1, -.05]), .011)), *iki(lambda x: kap(tuple(u + [x * .24, .1, -.05]), tuple(u + [x * .38, .085, -.12]), .011)), kap(tuple(u + [.09, .085, -.02]), tuple(u + [-.09, .085, -.02]), .009))
    elc = bir(.002, *iki(lambda x: kap(tuple(u + [x * .255, .1, -.056]), tuple(u + [x * .38, .085, -.12]), .018)), *iki(lambda x: kap(tuple(u + [x * .23, .09, -.03]), tuple(u + [x * .37, .07, -.045]), .005)), *iki(lambda x: kap(tuple(u + [x * .17, .1, -.04]), tuple(u + [x * .22, .25, -.02]), .006)), *iki(lambda x: elips(tuple(u + [x * .225, .28, -.02]), (.055, .036, .012), .15))); gos = bir(.01, *iki(lambda x: disk((0, 0, 0), .01, .01)) [:1], *iki(lambda x: kap(tuple(u + [x * .05, .05, .045]), tuple(u + [x * .05, .08, .015]), .043)))
    farK = bir(.02, elips((0, .865, .6), (.1, .1, .11)), kap((0, .865, .5), (0, .865, .6), .07)); farK = cikar(farK, kutu((0, .865, .75), (.3, .3, .14), .002)); cam = cikar(elips((0, .865, .655), (.088, .088, .045)), kutu((0, .865, .59), (.3, .3, .12), .002)); kmr = camur(ON, R + .035, .13, .006, math.radians(25), math.radians(150))
    g = parca('gidon', [S('krom', cat, .005, .1), S('siyah', tab, .006, .15), S('krom', gid, .004, .12), S('siyah', elc, .004, .12), S('siyah', gos, .005, .15), S('siyah', farK, .005, .1), S('far', cam, .005, .15), S('boya', kmr, .0045, .07)], k, G)
    parca('onteker', teker(ON, R, .052, 0, 0, 'kollu'), ON, None); parca('arkateker', teker(AR, R, .064, 0, 0, 'kollu'), AR, None); yaz('motor')

def bisiklet():
    sifir(); AR, ON, R = (0, .345, -.55), (0, .345, .56), .345; BB = (0, .29, -.1); SE = (0, .78, -.27); H1, H2 = (0, .83, .3), (0, .66, .355)
    kasa = bir(.012, kap(BB, SE, .016), kap(BB, H2, .018), kap((0, .7, -.245), H1, .015), kap(H1, H2, .019), *iki(lambda x: kap((x * .02, .29, -.12), (x * .06, .345, -.55), .009)), *iki(lambda x: kap((x * .015, .69, -.24), (x * .06, .345, -.55), .008)), disk(BB, .026, .075))
    sele = bir(.03, elips((0, .93, -.33), (.085, .03, .1)), elips((0, .935, -.19), (.028, .022, .12))); boru = bir(.004, kap(SE, (0, .91, -.3), .013), *iki(lambda x: kap((x * .025, .905, -.36), (x * .02, .9, -.2), .005)))
    bagaj = bir(.006, *[kap((x, .735, -.35), (x, .735, -.78), .006) for x in (-.06, 0, .06)], *[kap((-.06, .735, z), (.06, .735, z), .005) for z in (-.4, -.55, -.7, -.78)], *iki(lambda x: kap((x * .07, .345, -.55), (x * .06, .735, -.66), .006))); camA = camur(AR, R + .018, .055, .004, math.radians(60), math.radians(205), .8)
    zincir = bir(.002, kap((.05, .29 + .085, -.1), (.05, .345 + .032, -.55), .005), kap((.05, .29 - .085, -.1), (.05, .345 - .032, -.55), .005)); dis = disk((.05, .345, -.55), .032, .012)
    G = parca('govde', [S('boya', kasa, .0045, .1), S('ahsap', sele, .005, .15), S('krom', boru, .0045, .15), S('siyah', bagaj, .0045, .12), S('boya', camA, .004, .06), S('siyah', zincir, .004, .12), S('krom', dis, .004, .2), S('stop', elips((0, .715, -.79), (.03, .022, .014)), .004, .3)])
    eg = A(H1) - A(H2); eg = eg / np.linalg.norm(eg); t = A(H1) + eg * .1; cat = bir(.01, *iki(lambda x: kap((x * .05, .345, .56), (x * .045, .62, .395), .009, .013)), kap((.045, .62, .395), (-.045, .62, .395), .013), kap((0, .62, .395), tuple(t), .013))
    gid = bir(.015, kap(tuple(t), tuple(t + [0, .05, .05]), .013), kap(tuple(t + [-.1, .05, .05]), tuple(t + [.1, .05, .05]), .011), *iki(lambda x: kap(tuple(t + [x * .1, .05, .05]), tuple(t + [x * .24, .1, .0]), .011)), *iki(lambda x: kap(tuple(t + [x * .24, .1, .0]), tuple(t + [x * .29, .1, -.15]), .011))); elc = bir(.002, *iki(lambda x: kap(tuple(t + [x * .263, .1, -.065]), tuple(t + [x * .29, .1, -.16]), .016)))
    sepet = grup('ahsap', [boru_ag((-.17 + i * .0378, .78, .5), (-.17 + i * .0378, .99, .48), .0035, 4) for i in range(10)] + [boru_ag((-.17 + i * .0378, .78, .76), (-.17 + i * .0378, .99, .79), .0035, 4) for i in range(10)] + [boru_ag((x, .78, .5 + i * .0325), (x * 1.08, .99, .48 + i * .0385), .0035, 4) for x in (-.17, .17) for i in range(9)] + [boru_ag(a, b, .005, 5) for y, z0, z1, e in ((.78, .5, .76, 1), (.85, .493, .77, 1.02), (.92, .487, .78, 1.05), (.99, .48, .79, 1.08)) for a, b in (((-.17 * e, y, z0), (.17 * e, y, z0)), ((-.17 * e, y, z1), (.17 * e, y, z1)), ((-.17 * e, y, z0), (-.17 * e, y, z1)), ((.17 * e, y, z0), (.17 * e, y, z1)))] + [boru_ag((-.17, .78, .5 + i * .037), (.17, .78, .5 + i * .037), .003, 4) for i in range(8)])
    parca('gidon', [S('boya', cat, .0045, .1), S('krom', gid, .004, .12), S('ahsap', elc, .004, .15), sepet, S('boya', camur(ON, R + .018, .055, .004, math.radians(25), math.radians(165), .8), .004, .06), S('far', elips((0, .72, .46), (.035, .035, .03)), .005, .3)], H1, G)
    parca('onteker', teker(ON, R, .019, .011, 32, 'telli'), ON); parca('arkateker', teker(AR, R, .019, .011, 32, 'telli'), AR)
    kr = bir(.006, kap((.06, .29, -.1), (.075, .29 - .165, -.1), .01), kap((-.06, .29, -.1), (-.075, .29 + .165, -.1), .01)); halka = cikar(disk((.05, .29, -.1), .088, .008), simit((.05, .29, -.1), .055, .018)); parca('krank', [S('krom', kr, .004, .15), S('krom', halka, .004, .12), S('siyah', kutu((.125, .125, -.1), (.09, .018, .08), .006), .005, .2), S('siyah', kutu((-.125, .455, -.1), (.09, .018, .08), .006), .005, .2)], BB); yaz('bisiklet')

def skuter():
    sifir(); AR, ON, R = (0, .125, -.5), (0, .125, .5), .125; K = A([0, .2, .42]); U = A([0, 1.12, .28])
    tab = bir(.03, kutu((0, .17, -.05), (.2, .05, .68), .02), kap((0, .17, .28), tuple(K), .035), *iki(lambda x: kap((x * .05, .17, -.36), (x * .05, .125, -.5), .018))); ust = kutu((0, .2, -.06), (.17, .01, .6), .004)
    cA = camur(AR, R + .02, .085, .006, math.radians(60), math.radians(170), .6); G = parca('govde', [S('beyaz', tab, .005, .08), S('siyah', ust, .004, .05), S('siyah', cA, .0045, .1), S('stop', kutu((0, .225, -.615), (.05, .02, .012), .005), .004, .3), S('boya', bir(.003, *iki(lambda x: kutu((x * .101, .17, -.05), (.006, .02, .5), .002))), .004, .08)])
    gov = bir(.02, kap(tuple(K), tuple(U), .024, .02), *iki(lambda x: kap((x * .055, .125, .5), (x * .055, .24, .455), .014)), kap((.055, .24, .455), (-.055, .24, .455), .02), kap((0, .24, .455), tuple(K + [0, .1, -.01]), .03)); gid = bir(.008, kap(tuple(U + [-.24, .01, -.02]), tuple(U + [.24, .01, -.02]), .013)); elc = bir(.002, *iki(lambda x: kap(tuple(U + [x * .14, .01, -.02]), tuple(U + [x * .25, .01, -.02]), .018)), *iki(lambda x: kap(tuple(U + [x * .12, 0, .01]), tuple(U + [x * .22, -.01, .03]), .005)), elips(tuple(U + [0, .02, -.01]), (.05, .018, .04)))
    parca('gidon', [S('beyaz', gov, .005, .08), S('siyah', bir(.004, gid, elc), .0045, .12), S('far', elips(tuple(U + [0, -.09, .035]), (.024, .03, .02)), .004, .3), S('siyah', camur(ON, R + .02, .085, .006, math.radians(35), math.radians(140), .6), .0045, .1)], K, G)
    for n, c in (('onteker', ON), ('arkateker', AR)): parca(n, [S('lastik', simit(c, R - .026, .026), .004, .1), S('siyah', bir(.01, disk(c, .074, .04, .01), disk(c, .03, .09)), .004, .1)], c)
    yaz('skuter')
for f in (motor, bisiklet, skuter): f(); print(f.__name__, sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
