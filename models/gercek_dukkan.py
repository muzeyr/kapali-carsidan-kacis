"""Dükkân içlerini Cycles ile çeker; oyunda camın arkasına tek resim olarak konur. Kullanım: python gercek_dukkan.py <esya> <doku klasörü> <çıktı>"""
import bpy, sys, math, random
from mathutils import Vector
E, D, C = sys.argv[1:4]; R = random.Random(3)
def mal(ad, renk=None, doku=None, olcek=1, puruz=.7, isik=0):
    m = bpy.data.materials.new(ad); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = puruz
    if renk: b.inputs['Base Color'].default_value = (*renk, 1)
    if isik: b.inputs['Emission Color'].default_value = (*renk, 1); b.inputs['Emission Strength'].default_value = isik
    if doku:
        t = n.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{D}/{doku}_renk.webp'); t.projection = 'BOX'; c = n.nodes.new('ShaderNodeTexCoord'); k = n.nodes.new('ShaderNodeMapping'); k.inputs['Scale'].default_value = (olcek,) * 3
        n.links.new(c.outputs['Object'], k.inputs[0]); n.links.new(k.outputs[0], t.inputs[0])
        if renk: x = n.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*renk, 1); n.links.new(t.outputs[0], x.inputs[6]); n.links.new(x.outputs[2], b.inputs['Base Color'])
        else: n.links.new(t.outputs[0], b.inputs['Base Color'])
    return m
def kutu(x, y, z, w, d, h, m, pah=.008):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m)
    if pah: b = o.modifiers.new('p', 'BEVEL'); b.width = pah; b.segments = 2
    return o
def esya(ad, x, y, z, don=0, boy=None, egim=0):
    once = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{E}/{ad}/{ad}.gltf'); yeni = [o for o in bpy.data.objects if o not in once]; bpy.context.view_layer.update()
    k = [o.matrix_world @ Vector(c) for o in yeni if o.type == 'MESH' for c in o.bound_box]; lo = Vector(min(v[i] for v in k) for i in range(3)); hi = Vector(max(v[i] for v in k) for i in range(3)); s = boy / (hi.z - lo.z) if boy else 1
    p = bpy.data.objects.new('kok', None); bpy.context.collection.objects.link(p)
    for o in yeni:
        if not o.parent: o.parent = p; o.location -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    p.location = (x, y, z); p.scale = (s,) * 3; p.rotation_euler = (egim, 0, don); return p
def oda(duvar, zemin, isik=(1, .86, .66), guc=90):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 72; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = 1000, 600; s.view_settings.view_transform = 'AgX'; s.view_settings.exposure = .55
    w = mal('duvar', duvar, 'painted_plaster_wall', .5); z = mal('zemin', None, zemin, .5, .35); t = mal('tavan', (.75, .73, .68))
    kutu(0, 2, -.1, 5.2, 4.2, .1, z, 0); kutu(0, 2, 3, 5.2, 4.2, .1, t, 0); kutu(0, 4.05, 0, 5.2, .1, 3, w, 0); kutu(-2.55, 2, 0, .1, 4.2, 3, w, 0); kutu(2.55, 2, 0, .1, 4.2, 3, w, 0)
    for x in (-1.2, 1.2): l = bpy.data.lights.new('l', 'AREA'); l.energy = guc; l.size = .8; l.color = isik; o = bpy.data.objects.new('l', l); o.location = (x, 1.9, 2.85); bpy.context.collection.objects.link(o)
    v = bpy.data.worlds.new('w'); s.world = v; v.use_nodes = True; v.node_tree.nodes['Background'].inputs[0].default_value = (.55, .68, .9, 1); v.node_tree.nodes['Background'].inputs[1].default_value = .5
    c = bpy.data.cameras.new('c'); c.angle = 2 * math.atan(2.5 / 3.4); o = bpy.data.objects.new('c', c); o.location = (0, -3.4, 1.5); o.rotation_euler = (math.pi / 2, 0, 0); bpy.context.collection.objects.link(o); s.camera = o
def raf(x, y, w, kat, m, dip=.4, h=2.3):
    for i in range(kat + 1): kutu(x, y, i * h / kat, w, dip, .03, m)
    for s in (-1, 1): kutu(x + s * w / 2, y, 0, .04, dip, h + .03, m)
def cek(ad): bpy.context.scene.render.filepath = f'{C}/{ad}.png'; bpy.ops.render.render(write_still=True); print('RESIM', ad)

oda((.95, .88, .7), 'square_cobblestone') # çay ocağı
ah = mal('ah', None, 'wood_shutter', 1, .4); kutu(0, 3.2, 0, 4.2, .5, 1.05, ah); kutu(0, 3.2, 1.05, 4.4, .62, .05, mal('mermer', None, 'marble_01', .7, .2)); raf(-.9, 3.85, 2.6, 3, ah, .28, 1.3) ; [setattr(o, 'location', o.location + Vector((0, 0, 1.3))) for o in bpy.data.objects if o.type == 'MESH' and abs(o.location.y - 3.85) < .01]
for x in (-1.9, -1, -.2): esya('wine_bottles_01', x, 3.85, 1.35)
esya('tea_set_01', -.7, 3.15, 1.1, .3); esya('CashRegister_01', 1.4, 3.2, 1.1, 3.1)
for x, y in ((-1.4, 1.5), (1.3, 1.2)):
    esya('round_wooden_table_02', x, y, 0); esya('tea_set_01', x, y, .78 if False else .76, x)
    for a in (.4, 2.5, 4.4): esya('painted_wooden_chair_01', x + .75 * math.cos(a), y + .75 * math.sin(a), 0, a + 1.6 + R.uniform(-.5, .5))
for x in (-1.4, 0, 1.3): esya('hanging_industrial_lamp', x, 1.8, 2.05, boy=.95)
cek('cay')

oda((.86, .93, .84), 'large_grey_tiles', (1, .95, .85), 110) # manav ve bakkal
b = mal('beyaz', (.82, .82, .8), None, 1, .35)
for x in (-1.65, 0, 1.65): raf(x, 3.7, 1.55, 5, b)
for x in (-1.65, 0, 1.65):
    for k in range(1, 5):
        a = x - .68
        while a < x + .62:
            w = R.uniform(.09, .2); h = R.uniform(.18, .34); m = mal('k', tuple(R.choice([(.7, .1, .07), (.85, .6, .08), (.08, .25, .5), (.1, .4, .2), (.85, .82, .75), (.5, .2, .1)]))); kutu(a + w / 2, 3.62, k * .46 + .03, w * .93, .2, h, m, .006); a += w + (.15 if R.random() < .12 else 0)
for i, (x, y, f) in enumerate([(-1.9, 1.5, 'food_apple_01'), (-1.2, 1.5, 'lemon'), (-.5, 1.5, 'food_pomegranate_01'), (.2, 1.5, 'yellow_onion'), (.9, 1.5, 'bananas'), (1.6, 1.5, 'food_apple_01')]):
    esya('wooden_crate_01', x, y + .1, 0, boy=.42); esya('plastic_crate_02', x, y, .42, 0, .26)
    for q in range(14 if f != 'bananas' else 3): esya(f, x + R.uniform(-.2, .2), y + R.uniform(-.13, .13), .58 + R.uniform(0, .1), R.random() * 6)
cek('bakkal')

oda((.62, .5, .42), 'wood_shutter', (1, .78, .5), 75) # antikacı
esya('GothicCabinet_01', -1.5, 3.5, 0); esya('vintage_cabinet_01', .3, 3.6, 0); esya('chinese_cabinet', 1.75, 3.5, 0); esya('ArmChair_01', -1.2, 1.7, 0, .4); esya('vintage_suitcase', 1.4, 1.5, 0, .3); esya('round_wooden_table_02', .3, 1.9, 0); esya('tea_set_01', .3, 1.9, .76); esya('wicker_basket_01', 2, 2.3, 0); esya('potted_plant_01', -2.1, 1, 0)
for x in (-.8, .9): esya('hanging_industrial_lamp', x, 2, 2.05, boy=.95)
cek('antika')

oda((.93, .9, .85), 'large_grey_tiles', (1, .96, .9), 120) # havlucu
for x in (-1.65, 0, 1.65):
    raf(x, 3.7, 1.55, 6, ah if False else mal('r', None, 'wood_shutter', 1, .5), .45, 2.6)
    for k in range(6):
        for j in range(4):
            c = R.choice([(.75, .12, .12), (.9, .87, .8), (.1, .3, .35), (.85, .55, .3), (.3, .45, .6), (.75, .55, .6), (.15, .15, .3)]); n = R.randint(2, 5)
            for q in range(n): kutu(x - .55 + j * .37 + R.uniform(-.008, .008), 3.66, .035 + k * .433 + q * .062, .33, .34, .058, mal('h', tuple(min(1, v * R.uniform(.9, 1.1)) for v in c), None, 1, 1), .025)
t = mal('tz', None, 'wood_shutter', 1, .45)
for x in (-1.3, 1.2):
    kutu(x, 1.6, 0, 1.5, .8, .78, t)
    for j in range(4):
        c = R.choice([(.8, .2, .15), (.92, .9, .84), (.12, .35, .4), (.85, .6, .3)])
        for q in range(R.randint(2, 6)): kutu(x - .55 + j * .37, 1.6, .78 + q * .062, .33, .5, .058, mal('h', c, None, 1, 1), .025)
cek('havlu')
