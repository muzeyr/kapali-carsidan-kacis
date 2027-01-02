"""40 yıldır duran araçlar: köşeli sedan, hatchback, minibüs, belediye otobüsü. Marka ve logo yok. Jant ve lastik Poly Haven (CC0).
Kullanım: python bursa_araba.py <Poly Haven klasörü> <çıktı klasörü>"""
import bpy, bmesh, sys, math
from mathutils import Vector, Matrix
K, C = sys.argv[-2:]
MAT = {'boya': (.6, .1, .08), 'cam': (.03, .04, .045), 'siyah': (.03, .03, .03), 'krom': (.55, .55, .55), 'far': (.8, .8, .75), 'kirmizi': (.35, .02, .02), 'sari': (.7, .3, .03), 'koltuk': (.12, .09, .07), 'plaka': (.8, .8, .8), 'beyaz': (.75, .74, .7)}
def sifirla():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for a, c in MAT.items(): m = bpy.data.materials.new(a); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*c, 1)
def nesne(ad, v, f, m, bevel=0, seg=2, duz=False, mats=None, fm=None):
    me = bpy.data.meshes.new(ad); me.from_pydata(v, [], f); o = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(o)
    for q in (mats or [m]): me.materials.append(bpy.data.materials[q])
    if fm:
        for p, i in zip(me.polygons, fm): p.material_index = i
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    if bevel: q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = seg; q.limit_method = 'ANGLE'; q.angle_limit = math.radians(25); q.harden_normals = False
    for p in me.polygons: p.use_smooth = True
    return o
def kutu(m, x, y, z, w, d, h, bevel=.01, rx=0, rz=0):
    v = [(a * w / 2, b * d / 2, c * h / 2) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]; o = nesne('k', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bevel); o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X'); return o
def silindir(m, x, y, z, r, h, eks='X', n=20, bevel=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=h); o = bpy.context.object; o.data.materials.append(bpy.data.materials[m]); o.matrix_world = Matrix.Translation((x, y, z)) @ (Matrix.Rotation(math.pi / 2, 4, 'Y') if eks == 'X' else Matrix.Rotation(math.pi / 2, 4, 'X') if eks == 'Y' else Matrix()); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
def uygula(o):
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.convert(target='MESH')
def govde(I, W, ke):
    """I: [y, alt z, üst z, genişlik çarpanı]. Kesit: etekten omza hafif bombeli."""
    v, f = [], []; prof = lambda a, u, w: [(-w * .5 * q, z) for q, z in ((.9, a), (.965, a + .07), (.995, a + (u - a) * .42), (1, a + (u - a) * .6), (.985, a + (u - a) * .66), (.955, u - .035), (.9, u))]
    n = 14
    for y, a, u, w in I: p = prof(a, u, W * w); v += [(x, y, z) for x, z in p] + [(-x, y, z) for x, z in p[::-1]]
    for i in range(len(I) - 1):
        for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    f += [tuple(range(n)), tuple(range((len(I) - 1) * n, len(I) * n))]; o = nesne('govde', v, f, 'boya', .022, 3)
    for y, r in ke: # çamurluk boşlukları
        for s in (-1, 1):
            c = silindir('siyah', s * (W / 2 - .06), y, .31, r, .42, n=36); b = o.modifiers.new('c', 'BOOLEAN'); b.object = c; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; b.material_mode = 'TRANSFER'
    uygula(o)
    for q in [q for q in bpy.data.objects if q.name.startswith('Cylinder')]: bpy.data.objects.remove(q)
    return o
def kabin(T, W, zb, zt, direk):
    """Camlı üst kısım. T: alt ön, alt arka, üst ön, üst arka y; direk: yan direk yerleri (0-1)."""
    ab, bb, at, bt = T; w0, w1 = W * .445, W * .375; v = [(-w0, ab, zb), (w0, ab, zb), (w0, bb, zb), (-w0, bb, zb), (-w1, at, zt), (w1, at, zt), (w1, bt, zt), (-w1, bt, zt)]; nesne('camlar', v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'cam', .01)
    cat = [(x * 1.02, y, z) for x, y, z in v[4:]]; m = (at + bt) / 2; nesne('tavan', cat + [(x, y, z + .045) for x, y, z in cat] , [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (0, 3, 2, 1)], 'boya', .035, 3)
    def cubuk(a, b, w, d, m='boya'):
        a, b = Vector(a), Vector(b); u = b - a; o = kutu(m, 0, 0, 0, w, d, u.length + .02, .008); o.matrix_world = Matrix.Translation((a + b) / 2) @ u.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    for s in (-1, 1):
        A, B, Ct, D = Vector((s * w0, ab, zb)), Vector((s * w0, bb, zb)), Vector((s * w1, at, zt)), Vector((s * w1, bt, zt)); cubuk(A, Ct, .06, .07); cubuk(B, D, .06, .1)
        for t, g in direk: cubuk(A.lerp(B, t), Ct.lerp(D, t), .035, g, 'boya' if g > .05 else 'siyah')
        cubuk(A, B, .05, .035, 'siyah'); cubuk(Ct, D, .05, .045)
    for y0, y1 in ((ab, at), (bb, bt)):
        for z, w, y in ((zb + .02, w0, y0), (zt - .01, w1, y1)): kutu('siyah', 0, y, z, 2 * w, .04, .035, .006)
    for s in (-1, 1): # içeride koltuk ve direksiyon gölgesi
        kutu('koltuk', s * W * .2, ab + (bb - ab) * .36, zb - .02, .46, .13, .62, .05, .18)
    kutu('koltuk', 0, ab + (bb - ab) * .74, zb - .04, W * .72, .14, .5, .05, .2); kutu('siyah', 0, ab + .2, zb + .02, W * .8, .3, .1, .03)
def teker(x, y, r=.3, g=.17, don=0, patlak=.0):
    s = 1 if x > 0 else -1
    for f, ad in ((f'{K}/old_tyre/old_tyre.gltf', 'lastik'), (f'{K}/rusted_wheel_rim_01/rusted_wheel_rim_01.gltf', 'jant')):
        if ad not in HAZIR:
            o0 = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); n = [o for o in bpy.data.objects if o not in o0]; o = [q for q in n if q.type == 'MESH'][0]; uygula(o); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, (800 if ad == 'lastik' else 1100) / len(o.data.polygons)); uygula(o); P = [Vector(c) for c in o.bound_box]; lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]); b = hi - lo; e = min(range(3), key=lambda i: b[i]); q = {0: Matrix(), 1: Matrix.Rotation(math.pi / 2, 4, 'Z'), 2: Matrix.Rotation(math.pi / 2, 4, 'Y')}[e]
            cap = max(b); o.data.transform(q @ Matrix.Translation(-(lo + hi) / 2)); o.data.transform(Matrix.Diagonal((1 / b[e], 1 / cap, 1 / cap, 1))); o.data.materials[0].name = ad; HAZIR[ad] = o.data.copy(); HAZIR[ad].use_fake_user = True
            for m in n: bpy.data.objects.remove(m)
        me = HAZIR[ad].copy(); me.transform(Matrix.Diagonal((g if ad == 'lastik' else g * .9, 2 * r * (1 if ad == 'lastik' else .66), 2 * r * (1 if ad == 'lastik' else .66), 1)))
        if s < 0: me.transform(Matrix.Rotation(math.pi, 4, 'Z'))
        for v in me.vertices:
            if ad == 'lastik' and v.co.z < -r + patlak: v.co.z = -r + patlak; v.co.x *= 1.16
        o = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(o); o.matrix_world = Matrix.Translation((x, y, r - patlak)) @ Matrix.Rotation(don, 4, 'Z')
HAZIR = {}
def dikis(W, y, z0, z1, k=1.0): # kapı aralığı
    for s in (-1, 1): kutu('siyah', s * W * .4945 * k, y, (z0 + z1) / 2, .018, .011, z1 - z0, 0)
def plaka(y, z, s): kutu('plaka', 0, y, z, .5, .015, .11, .004); kutu('siyah', -.18, y + s * .009, z, .04, .003, .06, 0); [kutu('siyah', -.11 + i * .06, y + s * .009, z, .03, .003, .07, 0) for i in range(6)]
def sedan(hatch=False):
    W, L = 1.62, (3.7 if hatch else 4.2); a, b = -L / 2, L / 2; on, ar = a + .68, b - (.62 if hatch else .88)   # a: ön
    I = [(a, .34, .69, .93), (a + .05, .27, .745, .97), (a + .5, .2, .79, 1), (a + 1.18, .19, .845, 1), (0, .18, .87, 1), (b - 1.02, .19, .87, 1), (b - .5, .22, .86, .995), (b - .06, .28, .835, .97), (b, .34, .8, .94)]; govde(I, W, [(on, .345), (ar, .345)])
    kabin((a + 1.12, b - .16, a + 1.66, b - .55) if hatch else (a + 1.15, b - .78, a + 1.68, b - 1.22), W, .855, 1.345, [(.46, .075), (.86, .03)] if not hatch else [(.5, .09)])
    for s in (-1, 1): # farlar, stoplar, sinyal, ayna, kol, çıta, çamurluk ağzı
        kutu('siyah', s * .56, a + .002, .605, .36, .05, .2, .01); kutu('far', s * .55, a - .022, .605, .2, .03, .155, .015) if not hatch else silindir('far', s * .55, a - .02, .605, .085, .03, 'Y'); kutu('sari', s * .72, a - .005, .6, .09, .045, .14, .01); kutu('kirmizi', s * .6, b + .003, .66, .34, .04, .17, .012); kutu('sari', s * .735, b + .006, .66, .08, .045, .17, .01)
        kutu('siyah', s * .87, a + 1.34, .92, .16, .07, .11, .02); kutu('krom', s * .895, a + 1.373, .92, .11, .006, .085, 0)
        for y in ((a + 2.15, b - 1.35) if not hatch else (a + 2.3,)): kutu('krom', s * W * .497, y, .735, .025, .14, .026, .006)
        kutu('siyah', s * W * .503, 0, .5, .014, L * .9, .045, .004)
        for y in (on, ar):
            bpy.ops.mesh.primitive_torus_add(major_radius=.35, minor_radius=.014, major_segments=28, minor_segments=6, rotation=(0, math.pi / 2, 0), location=(s * (W / 2 - .008), y, .31)); o = bpy.context.object; o.data.materials.append(bpy.data.materials['krom' if not hatch else 'siyah']); q = bmesh.new(); q.from_mesh(o.data); bmesh.ops.delete(q, geom=[v for v in q.verts if (o.matrix_world @ v.co).z < .2], context='VERTS'); q.to_mesh(o.data); q.free()
            teker(s * (W / 2 - .12), y, .295, .165, .18 * s if y == on and hatch else 0, .035 if (s > 0) ^ (y == on) else .012)
    for y in ((a + 1.22, a + 2.22, b - 1.16) if not hatch else (a + 1.22, a + 2.42)): dikis(W, y, .27, .85)
    for z0, n in ((.545, 5),): kutu('siyah', 0, a + .003, .605, .74, .05, .2, .01); [kutu('krom', 0, a - .024, .535 + i * .033, .72, .012, .009, 0) for i in range(n)]
    for y, s in ((a - .05, -1), (b + .05, 1)): kutu('krom' if not hatch else 'siyah', 0, y, .42, W * .985, .1, .115, .025); kutu('siyah', 0, y + s * .052, .42, W * .97, .016, .04, .005); plaka(y + s * .066 if s < 0 else b + .012, .43 if s < 0 else .58, s)
    kutu('siyah', 0, a + .62, .795, 1.3, .006, .006, 0); [kutu('siyah', x, a + .85, .838, .006, .9, .006, 0, .05) for x in (-.62, .62)]; [kutu('siyah', x, a + 1.3, .955, .46, .012, .014, .002, -.7, .1) for x in (-.3, .3)]
    kutu('siyah', 0, 0, .2, W * .8, L * .86, .1, .02)
def kutuarac(L, W, H, cam0, cam1, tek, pen, otobus):
    a, b = -L / 2, L / 2; I = [(a, .36, cam0 - .04, .95), (a + .09, .3, cam0, .99), (a + .5, .28, cam0, 1), (b - .3, .28, cam0, 1), (b - .04, .3, cam0, .985), (b, .36, cam0 - .03, .96)]; R = .5 if otobus else .33; r = .47 if otobus else .31
    o = govde(I, W, [(y, R + .05) for y in tek]); w = W * .484; eg = .22 if not otobus else .06
    v = [(-w, a + .03, cam0), (w, a + .03, cam0), (w, b - .03, cam0), (-w, b - .03, cam0), (-w * .96, a + eg, cam1), (w * .96, a + eg, cam1), (w * .96, b - .06, cam1), (-w * .96, b - .06, cam1)]; nesne('camlar', v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'cam', .02)
    k = [(-W * .485, a + eg - .03, cam1 - .04), (W * .485, a + eg - .03, cam1 - .04), (W * .485, b - .02, cam1 - .04), (-W * .485, b - .02, cam1 - .04)]; nesne('tavan', k + [(x * .93, y * .985 + .02, H) for x, y, z in k], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (0, 3, 2, 1)], 'beyaz' if otobus else 'boya', .08, 4)
    for s in (-1, 1):
        for i in range(pen + 1):
            t = i / pen; y0, y1 = a + .04 + (L - .1) * t, a + eg + .01 + (L - eg - .09) * t; A, B = Vector((s * w * 1.006, y0, cam0 - .02)), Vector((s * w * .967, y1, cam1)); u = B - A; o = kutu('boya' if i in (0, 1, pen) or not otobus else 'siyah', 0, 0, 0, .05, .1 if i in (0, pen) else .065, u.length + .03, .01); o.matrix_world = Matrix.Translation((A + B) / 2) @ u.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        kutu('siyah', s * W * .492, 0, cam0 + .005, .03, L * .96, .035, .005); kutu('krom', s * W * .502, 0, cam0 - (.5 if otobus else .34), .014, L * .93, .05, .005)
        if otobus: kutu('beyaz', s * W * .5005, 0, cam0 - .17, .012, L * .97, .22, .003)
        for y in tek: teker(s * (W / 2 - (.2 if otobus else .12)), y, r, .28 if otobus else .18, 0, .04 if s > 0 else .015)
        kutu('far', s * W * .36, a - .012, .68, .3, .03, .17, .02); kutu('sari', s * W * .46, a - .004, .68, .1, .05, .15, .01); kutu('kirmizi', s * W * .43, b + .008, .8, .16, .03, .34, .01); kutu('siyah', s * (W / 2 + .13), a + .12, cam0 + .42, .14, .07, .3 if otobus else .2, .02)
    kutu('siyah', 0, a - .05, .43, W * .97, .12, .2, .03); kutu('siyah', 0, b + .05, .43, W * .97, .12, .2, .03); kutu('siyah', 0, a + .01, .68, W * .46, .04, .16, .01); [kutu('krom', 0, a - .012, .62 + i * .04, W * .44, .01, .01, 0) for i in range(4)]; plaka(a - .115, .44, -1); plaka(b + .115, .44, 1)
    for x in (-.48, .48): kutu('siyah', x * W / 2.2, a + .06, cam0 + .13, .7, .014, .016, .002, -.15, .12)
    kutu('siyah', 0, 0, .33, W * .84, L * .9, .12, .02); n = pen * 2 if otobus else 3
    for i in range(1, n): [kutu('koltuk', s * W * .27, a + L * i / n, cam0 - .02, W * .34, .1, .72, .04, .12) for s in (-1, 1)]
    if otobus: # kapılar, hat tabelası
        for y in (a + 1.35, a + L * .56):
            kutu('siyah', -W * .497, y, 1.2, .035, 1.16, 1.95, .01); [kutu('cam', -W * .508, y + q, 1.25, .02, .46, 1.6, .02) for q in (-.28, .28)]
        kutu('siyah', 0, a + .05, cam1 + .13, W * .7, .06, .26, .02)
    else: dikis(W, a + .95, .4, cam0); dikis(W, a + 2.0, .4, cam0)
def yaz(ad):
    bpy.context.view_layer.update()
    for o in list(bpy.data.objects):
        if o.type == 'MESH': uygula(o)
    for o in bpy.data.objects: # tek UV katmanı, aynı ad
        if o.type != 'MESH': continue
        u = o.data.uv_layers; [u.remove(q) for q in list(u)[1:]]; (u[0] if len(u) else u.new()).name = 'UVMap'
    bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = [o for o in bpy.data.objects if o.type == 'MESH'][0]; bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); me = o.data
    uv = me.uv_layers.active or me.uv_layers.new(); hz = {i for i, m in enumerate(me.materials) if m and m.name.split('.')[0] in ('lastik', 'jant')}
    for p in me.polygons: # küp izdüşümü, 1 birim = 1,3 metre
        if p.material_index in hz: continue
        e = max(range(3), key=lambda i: abs(p.normal[i]))
        for l in p.loop_indices: c = me.vertices[me.loops[l].vertex_index].co / 1.3; uv.data[l].uv = (c.y, c.z) if e == 0 else (c.x, c.z) if e == 1 else (c.x, c.y)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False) if 0 else None; bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(32)); print(ad, len(me.polygons), 'yüz', [round(v, 2) for v in o.dimensions])
    bpy.ops.export_scene.gltf(filepath=f'{C}/{ad}.glb', export_format='GLB', export_yup=True, export_image_format='JPEG', export_jpeg_quality=70, export_tangents=False)
for ad, f in (('sedan', lambda: sedan()), ('hatch', lambda: sedan(True)), ('minibus', lambda: kutuarac(4.9, 1.9, 2.25, 1.18, 1.92, (-1.62, 1.45), 4, False)), ('otobus', lambda: kutuarac(11.2, 2.5, 3.05, 1.5, 2.6, (-3.15, 2.75), 7, True))): sifirla(); HAZIR.clear(); f(); yaz(ad)
