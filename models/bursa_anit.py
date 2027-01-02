"""Heykel Meydanı'ndaki atlı anıt: kendi modelimiz at + Rocketbox insan gövdesi (MIT), tek parça tunç. Yüz benzerliği yoktur.
Kullanım: python bursa_anit.py <insan.glb> <çıktı.glb>"""
import bpy, sys, math
from mathutils import Vector, Matrix
IN, C = sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
# At: eksenler boyunca elips halkalar; gövde, boyun, baş ve bacaklar ayrı borular, sonra tek kabukta birleşir. -y ön.
def boru(N, n=18):
    """N: [merkez, yarıçap yan, yarıçap dik]"""
    v, f = [], []; C = [Vector(q[0]) for q in N]
    for i, (c, a, b) in enumerate(N):
        t = (C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]).normalized(); x = Vector((1, 0, 0)); x = (x - t * x.dot(t)).normalized(); y = t.cross(x); v += [Vector(c) + x * (a * math.cos(k * 2 * math.pi / n)) + y * (b * math.sin(k * 2 * math.pi / n)) for k in range(n)]
    for i in range(len(N) - 1): f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    f += [tuple(range(n))[::-1], tuple(range((len(N) - 1) * n, len(N) * n))]; me = bpy.data.meshes.new('b'); me.from_pydata(v, [], f); o = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(o); return o
par = [boru([((0, -.98, 1.24), .06, .1), ((0, -.9, 1.25), .17, .25), ((0, -.7, 1.24), .25, .34), ((0, -.42, 1.2), .29, .36), ((0, -.1, 1.17), .31, .345), ((0, .22, 1.19), .31, .33), ((0, .5, 1.24), .3, .33), ((0, .74, 1.27), .26, .3), ((0, .92, 1.26), .17, .22), ((0, 1.0, 1.25), .06, .1)]),
  boru([((0, -.6, 1.34), .17, .33), ((0, -.82, 1.55), .135, .27), ((0, -.97, 1.76), .11, .2), ((0, -1.06, 1.93), .095, .15), ((0, -1.1, 2.02), .07, .1)]),
  boru([((0, -1.0, 2.06), .06, .06), ((0, -1.07, 2.04), .1, .125), ((0, -1.18, 1.95), .105, .135), ((0, -1.3, 1.82), .085, .1), ((0, -1.41, 1.69), .065, .075), ((0, -1.48, 1.61), .062, .066), ((0, -1.51, 1.57), .03, .035)]),
  boru([((0, .93, 1.36), .05, .05), ((0, 1.06, 1.34), .06, .06), ((0, 1.16, 1.12), .08, .08), ((0, 1.2, .8), .085, .09), ((0, 1.18, .5), .05, .06), ((0, 1.16, .36), .015, .02)]),
  boru([((0, -.55, 1.66), .02, .09), ((0, -.76, 1.84), .03, .09), ((0, -.94, 2.02), .03, .07), ((0, -1.04, 2.13), .02, .04)])]
for s in (-1, 1):
    par.append(boru([((s * .05, -1.04, 2.08), .03, .025), ((s * .065, -1.03, 2.16), .025, .02), ((s * .06, -1.05, 2.23), .006, .006)], 8))
    a = .0 if s > 0 else .2; par.append(boru([((s * .16, .62, 1.24), .13, .26), ((s * .18, .62, .98), .12, .2), ((s * .18, .66 + a * .4, .76), .075, .11), ((s * .17, .8 + a * .7, .56), .052, .07), ((s * .17, .78 + a, .36), .04, .046), ((s * .17, .74 + a, .16), .048, .052), ((s * .17, .7 + a, .08), .05, .06), ((s * .17, .67 + a, .0), .075, .09)], 12))
par.append(boru([((.17, -.7, 1.18), .1, .2), ((.18, -.72, .92), .075, .11), ((.17, -.72, .68), .055, .062), ((.17, -.72, .6), .058, .062), ((.17, -.72, .38), .038, .042), ((.17, -.73, .16), .048, .05), ((.17, -.77, .08), .05, .055), ((.17, -.8, .0), .075, .09)], 12))
par.append(boru([((-.17, -.72, 1.18), .1, .2), ((-.18, -.9, .98), .075, .11), ((-.17, -1.1, .84), .055, .062), ((-.17, -1.15, .8), .058, .062), ((-.17, -1.06, .6), .038, .042), ((-.17, -.98, .44), .046, .05), ((-.17, -1.0, .36), .05, .055), ((-.17, -1.03, .29), .07, .085)], 12))
par.append(boru([((0, -.06, 1.535), .2, .03), ((0, .1, 1.515), .3, .05), ((0, .34, 1.54), .24, .045)], 14)); sirt = 1.5; at = par[0]
o0 = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=IN); n = [o for o in bpy.data.objects if o not in o0]; A = [o for o in n if o.type == 'ARMATURE'][0]; ins = [o for o in n if o.type == 'MESH' and o.parent == A or o.type == 'MESH' and o.modifiers]
if A.animation_data: A.animation_data_clear()
B = {b.name: b for b in A.pose.bones}; print(len(B), sorted(B)[:6])
def nok(a): a = a.replace('_', ' '); return A.matrix_world @ B[a].head
def cevir(a, c, yon):
    a = a.replace('_', ' '); bpy.context.view_layer.update(); d = (nok(c) - nok(a)).normalized(); q = d.rotation_difference(Vector(yon).normalized()); M = A.matrix_world @ B[a].matrix; h = nok(a); B[a].matrix = A.matrix_world.inverted() @ (Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ M); bpy.context.view_layer.update()
on = -1 if (nok('Bip01_L_Toe0') - nok('Bip01_L_Foot')).y < 0 else 1; print('ön', on, 'sol x', round(nok('Bip01_L_Thigh').x, 2))
for T in 'LR':
    s = 1 if nok(f'Bip01_{T}_Thigh').x > 0 else -1; cevir(f'Bip01_{T}_Thigh', f'Bip01_{T}_Calf', (s * .62, on * .72, -.42)); cevir(f'Bip01_{T}_Calf', f'Bip01_{T}_Foot', (-s * .1, -on * .22, -1)); cevir(f'Bip01_{T}_Foot', f'Bip01_{T}_Toe0', (s * .15, on * 1, -.12))
    cevir(f'Bip01_{T}_UpperArm', f'Bip01_{T}_Forearm', (s * .28, on * .22, -1)); cevir(f'Bip01_{T}_Forearm', f'Bip01_{T}_Hand', (-s * .45, on * 1, .02))
P0 = nok('Bip01_Pelvis'); S = 1.12; bpy.context.view_layer.update(); D = bpy.context.evaluated_depsgraph_get(); 
for o in ins:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(D)); me.transform(o.matrix_world); me.transform(Matrix.Translation((0, .1, sirt + .1)) @ Matrix.Rotation(0 if on < 0 else math.pi, 4, 'Z') @ Matrix.Scale(S, 4) @ Matrix.Translation(-P0)); q = bpy.data.objects.new('binici', me); bpy.context.scene.collection.objects.link(q); par.append(q)
for o in list(bpy.data.objects):
    if o not in par: bpy.data.objects.remove(o)
m = bpy.data.materials.new('tunc'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.10, .085, .05, 1); b.inputs['Metallic'].default_value = .85; b.inputs['Roughness'].default_value = .48
bpy.ops.object.select_all(action='DESELECT')
for o in par: o.select_set(True); o.data.materials.clear(); o.data.materials.append(m)
bpy.context.view_layer.objects.active = at; bpy.ops.object.join(); o = at
for v in ('UV',): [o.data.uv_layers.remove(u) for u in list(o.data.uv_layers)]
[o.data.color_attributes.remove(c) for c in list(o.data.color_attributes)]
r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .016; r.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = 5; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .09; bpy.ops.object.convert(target='MESH'); print('yüz', len(o.data.polygons)); bpy.ops.object.shade_smooth()
bpy.ops.export_scene.gltf(filepath=C, export_format='GLB', export_yup=True)
if 1:
    s = bpy.context.scene; c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera = c; c.location = (5, -5.2, 2.2); c.rotation_euler = (math.radians(85), 0, math.radians(44)); l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = 5; l.rotation_euler = (.8, .5, 0); s.collection.objects.link(l); w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .75, .8, 1); s.render.engine = 'CYCLES'; s.cycles.samples = 16; s.render.resolution_x = s.render.resolution_y = 600; s.render.filepath = '/tmp/anit.png'; bpy.ops.render.render(write_still=True)
