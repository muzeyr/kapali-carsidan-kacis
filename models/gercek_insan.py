"""Microsoft Rocketbox (MIT) insanlarını oyuna hazırlar: zombi makyajı, yüz kemiklerini sadeleştirme, ortak hareket dosyası.
Gerekenler: pip install bpy pillow numpy ve Microsoft-Rocketbox deposu.
Kullanım: python gercek_insan.py <rocketbox klasörü> <çıktı klasörü>"""
import sys, glob, os, re
import bpy, numpy as np
from mathutils import Matrix, Quaternion, Vector
from PIL import Image, ImageDraw, ImageFilter, ImageFont
ROK, CIK = sys.argv[1], sys.argv[2]
KAHRAMAN = 'Male_Adult_06'
ZOMBI = ['Male_Adult_02', 'Male_Adult_03', 'Male_Adult_08', 'Male_Adult_13', 'Male_Adult_20', 'Business_Male_02', 'Female_Adult_05', 'Female_Adult_09', 'Female_Adult_15']
HAREKET = {'yuru': 'xy/m_walk_neutral', 'kos': 'xy/m_run_neutral', 'dur': 'static/m_idle_neutral_01', 'z_sarhos': 'xy/m_walk_drunk', 'z_ezik': 'xy/m_walk_bruised', 'z_yarali': 'xy/f_walk_injured', 'z_kos': 'xy/m_run_injured', 'z_dur': 'static/m_idle_drunk_01'}
ROL = {'itfaiyeci': 'Fire_Male_06', 'doktor': 'Medical_Female_02'}
TARAFTAR = ['Sports_Male_02', 'Sports_Male_03']
AZAMI = 240  # uzun bekleme hareketlerinin kırpıldığı kare
N = 1024

def gurultu(r, n, kat=5):
    a = np.zeros((n, n))
    for k in range(kat):
        s = 4 * 2 ** k; a += np.asarray(Image.fromarray((r.random((s, s)) * 255).astype('uint8')).resize((n, n), Image.BICUBIC)) / 255 / 2 ** k
    a -= a.min(); return a / a.max()

def leke(yy, xx, x, y, rx, ry): return np.exp(-(((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2))

def sicrat(alan, g): return np.clip((alan + (g - .62) * 1.5 - .5) * 5, 0, .9) * (alan > .06)

def boya(a, tur, r):
    """a: 0-1 renk dizisi. Zombi teni, göz çukuru, kan ve kir."""
    yy, xx = np.mgrid[0:N, 0:N] / N; R, G, B = a[..., 0], a[..., 1], a[..., 2]; g1, g2 = gurultu(r, N), gurultu(r, N, 6); g3 = np.asarray(Image.fromarray((r.random((90, 60)) * 255).astype('uint8')).resize((N, N), Image.BICUBIC)) / 255 * .6 + g2 * .7
    luma = (.3 * R + .59 * G + .11 * B)[..., None]
    ten = np.clip((R - B - .1) * 9, 0, 1) * np.clip((R - G - .03) * 16, 0, 1) * np.clip((G - B + .01) * 30, 0, 1) * np.clip((R - .32) * 8, 0, 1)
    ten = np.asarray(Image.fromarray((ten * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))) / 255
    if tur == 'head': ten = np.maximum(ten, .9 * leke(yy, xx, .5, .33, .2, .17) ** .5 * (luma[..., 0] > .2))
    olu = np.clip(luma * np.array([.86, .93, .78]) * 1.02, 0, 1) * (1 - .3 * g1[..., None] * np.array([.7, .8, .5])); t = ten[..., None] * .86
    a = a * (1 - t) + olu * t
    damar = np.clip(1 - np.abs(g2 - .5) * 42, 0, 1) * ten; a *= 1 - .3 * damar[..., None] * np.array([1, .8, .7])
    kan = np.zeros((N, N))
    if tur == 'head':
        for gx in (.408, .566): a *= 1 - (.72 * leke(yy, xx, gx, .283, .05, .042))[..., None] * np.array([.85, 1, .95])
        kan = sicrat(leke(yy, xx, .5, .425, .07, .045) * 1.1 + leke(yy, xx, .5 + r.uniform(-.03, .03), .5, .045, .11) * .9, g3)
        for _ in range(2): kan += sicrat(leke(yy, xx, r.uniform(.3, .7), r.uniform(.2, .42), .05, .05) * .8, g3)
        goz = leke(yy, xx, .263, .93, .034, .034)[..., None] > .37; a = np.where(goz, a * .25 + np.array([.7, .72, .6]) * .7, a)
    else:
        a = a * .72 + luma * .2; a *= 1 - .42 * np.clip(g1 * 1.7 - .6, 0, 1)[..., None] * np.array([.8, .95, 1.1])
        for _ in range(7): q = r.uniform(.04, .11); kan += sicrat(leke(yy, xx, r.uniform(.33, .67), r.uniform(.1, .8), q, q * 1.6) * r.uniform(.6, 1), g3)
        for _ in range(8): kan += sicrat(leke(yy, xx, r.random(), r.random(), .05, .06) * .75, g3)
    k = np.clip(kan, 0, .93)[..., None]; return np.clip(a * (1 - k) + np.array([.2, .022, .016]) * (.6 + .6 * g1[..., None]) * k, 0, 1)

def yazi(im, t, x, y, boy, renk, don=180):
    """Dokunun x, y noktasına (0-1) ortalı yazı basar; sırt ve göğüs UV'de baş aşağı durduğu için döndürülür."""
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(boy * N)); g = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(g); d.text((N / 2, N / 2), t, font=f, fill=renk, anchor='mm'); g = g.rotate(don); im.paste(g, (int((x - .5) * N), int((y - .5) * N)), g)

def forma(a, no):
    """Arması ve reklamı olmayan yeşil beyaz çubuklu forma. Kumaş kıvrımı normal haritasından gelir."""
    yy, xx = np.mgrid[0:N, 0:N] / N; Y, B = np.array([.03, .33, .13]), np.array([.9, .9, .87]); govde = (((xx > .345) & (xx < .665) & (yy > .06) & (yy < .93)) | ((xx > .255) & (xx < .745) & (yy > .29) & (yy < .62)))
    cub = (np.floor((xx - .5) / .042 + .5) % 2 == 0)[..., None]; a = np.where(govde[..., None], np.where(cub, Y, B), a); yaka = np.hypot(xx - .5, (yy - .478) * 1.1); a = np.where((yaka < .062)[..., None], Y, a); a = np.where((yaka < .036)[..., None], .03, a)
    yan = (xx < .3) | (xx > .7); sort = yan & (yy < .212); a = np.where(sort[..., None], Y * .95, a); corap = ((xx < .262) | (xx > .738)) & (yy > .305) & (yy < .575); a = np.where(corap[..., None], np.where(((yy > .36) & (yy < .44))[..., None], B, Y), a)
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')); d = ImageDraw.Draw(im); d.rounded_rectangle([.405 * N, .17 * N, .595 * N, .345 * N], 18, fill=(8, 74, 32)); yazi(im, no, .5, .262, .15, (240, 240, 235)); return np.asarray(im) / 255

def ac(f):
    bpy.ops.import_scene.fbx(filepath=f); return [o for o in bpy.context.selected_objects]

def temizle(): bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps = 30

def insan(ad, tohum, on=None, parmak=False):
    """FBX'i açar, ölçeği metreye çevirir, yüz kemiklerini başa bağlar (çene kalır)."""
    d = glob.glob(f'{ROK}/Assets/Avatars/*/{ad}')[0]; temizle(); ac(f'{d}/Export/{ad}.fbx')
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); mesh = next(o for o in bpy.data.objects if o.type == 'MESH')
    for o in list(bpy.data.objects):
        if o not in (arm, mesh): bpy.data.objects.remove(o)
    arm.animation_data_clear(); bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); mesh.select_set(True); bpy.context.view_layer.objects.active = arm
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    tut = lambda n: not re.search(r'Eye|Lip|Mouth|Masseter|Caninus|Cheek|Nose|brow|Tongue' + ('' if parmak else r'|Finger\d\d'), n)
    vg = mesh.vertex_groups
    def hedef(n):
        b = arm.data.bones[n].parent
        while b and not tut(b.name): b = b.parent
        return b.name
    at = [g.name for g in vg if g.name in arm.data.bones and not tut(g.name)]; es = {n: hedef(n) for n in at}; idx = {g.index: g.name for g in vg}
    for v in mesh.data.vertices:
        for n, w in [(idx[g.group], g.weight) for g in v.groups]:
            if n in es and w: (vg.get(es[n]) or vg.new(name=es[n])).add([v.index], w, 'ADD')
    for n in at: vg.remove(vg[n])
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for b in list(arm.data.edit_bones):
        if not tut(b.name): arm.data.edit_bones.remove(b)
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.name = 'insan'; mesh.name = 'govde'
    if tohum is not None or True:
        for m in mesh.data.materials:
            tur = next((t for t in ('body', 'head', 'helmet', 'stetoskop', 'opacity') if t in m.name), 'body'); f = glob.glob(f'{d}/Textures/*{tur}_color.tga')[0]; r = np.random.default_rng((tohum or 0) * 7 + len(tur))
            im = Image.open(f); saydam = tur == 'opacity'; n = 512 if saydam else N
            a = np.asarray(im.convert('RGBA' if saydam else 'RGB').resize((n, n), Image.LANCZOS)) / 255
            if on and tur == 'body': a = on(a)
            if tohum is not None and not saydam: a = boya(a, tur, r)
            yol = f'/tmp/{ad}_{tur}.png'; Image.fromarray((a * 255).astype('uint8')).save(yol)
            m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0], o.inputs[0])
            b.inputs['Roughness'].default_value = .62 if tur == 'head' else .85; b.inputs['Metallic'].default_value = 0
            x = nt.nodes.new('ShaderNodeTexImage'); x.image = bpy.data.images.load(yol); nt.links.new(x.outputs[0], b.inputs['Base Color']); m.name = tur
            if saydam: nt.links.new(x.outputs[1], b.inputs['Alpha'])
            else:
                fn = glob.glob(f'{d}/Textures/*{tur}_normal.tga')
                if fn:
                    yn = f'/tmp/{ad}_{tur}_n.png'; Image.open(fn[0]).convert('RGB').resize((N, N) if tohum is None else (512, 512), Image.LANCZOS).save(yn)
                    y = nt.nodes.new('ShaderNodeTexImage'); y.image = bpy.data.images.load(yn); y.image.colorspace_settings.name = 'Non-Color'; q = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(y.outputs[0], q.inputs['Color']); nt.links.new(q.outputs[0], b.inputs['Normal'])
    return arm, mesh

def yaz(ad, anim): bpy.ops.export_scene.gltf(filepath=f'{CIK}/{ad}.glb', export_format='GLB', export_animations=anim, export_image_format='WEBP', export_image_quality=80, export_skins=True, export_def_bones=False, export_animation_mode='ACTIONS', export_morph=False, export_optimize_animation_size=True)

def hareketler():
    arm, mesh = insan(KAHRAMAN, None); bpy.data.objects.remove(mesh); kemik = []
    def dal(b): kemik.append(b.name); [dal(c) for c in b.children]
    for b in arm.data.bones:
        if not b.parent: dal(b)
    rest = {b.name: b.matrix_local.copy() for b in arm.data.bones}; par = {b.name: b.parent.name if b.parent else None for b in arm.data.bones}; arm.animation_data_create(); hiz = {}
    for ad, yol in HAREKET.items():
        k, dosya = yol.split('/'); once = set(bpy.data.objects); ac(f'{ROK}/Assets/Animations/all_animations_max_motextr_{k}/{dosya}.max.fbx')
        yeni = [o for o in bpy.data.objects if o not in once]; kay = next(o for o in yeni if o.type == 'ARMATURE'); son = int(kay.animation_data.action.frame_range[1]); son = min(son, AZAMI)
        kareler = []
        for f in range(1, son + 1):
            bpy.context.scene.frame_set(f); W = {n: (kay.matrix_world @ kay.pose.bones[n].matrix) for n in kemik if n in kay.pose.bones}; kareler.append({n: (m.to_translation(), m.to_quaternion()) for n, m in W.items()})
        kok = kemik[0]; p0, p1 = kareler[0][kok][0], kareler[-1][kok][0]; yol_v = (p1 - p0) if k == 'xy' else Vector(); yol_v.z = 0; hiz[ad] = round(yol_v.length / ((son - 1) / 30), 3)
        don = Matrix.Rotation(-np.arctan2(yol_v.x, -yol_v.y), 4, 'Z').to_quaternion() if yol_v.length > .2 else Quaternion()
        for o in yeni: bpy.data.objects.remove(o)
        act = bpy.data.actions.new(ad); arm.animation_data.action = act
        for i, K in enumerate(kareler):
            poz = {}; t = i / max(1, son - 1)
            for n in kemik:
                rl = (rest[par[n]].inverted() @ rest[n]) if par[n] else rest[n]; ana = poz[par[n]] if par[n] else Matrix()
                if n in K: q = don @ K[n][1]
                else: q = (ana @ rl).to_quaternion()
                if n == kok: l = K[n][0] - p0 - yol_v * t; l = don @ Vector((l.x, l.y, 0)); l.z = K[n][0].z
                else: l = (ana @ rl).to_translation()
                poz[n] = Matrix.Translation(l) @ q.to_matrix().to_4x4(); bas = (ana @ rl).inverted() @ poz[n]; pb = arm.pose.bones[n]; pb.rotation_mode = 'QUATERNION'; yeniq = bas.to_quaternion()
                if i and yeniq.dot(pb.rotation_quaternion) < 0: yeniq.negate()
                pb.rotation_quaternion = yeniq; pb.keyframe_insert('rotation_quaternion', frame=i)
                if n == kok: pb.location = bas.to_translation(); pb.keyframe_insert('location', frame=i)
        act.use_fake_user = True; print('HAREKET', ad, son, 'hız', hiz[ad])
    for a in list(bpy.data.actions):
        if a.name not in HAREKET: bpy.data.actions.remove(a)
    yaz('hareket', True)

def itfaiye(a):
    im = Image.fromarray((a * 255).astype('uint8')); ImageDraw.Draw(im).rectangle([.425 * N, .225 * N, .575 * N, .29 * N], fill=(24, 24, 24)); yazi(im, 'İTFAİYE', .5, .257, .032, (245, 245, 240)); return np.asarray(im) / 255

if __name__ == '__main__':
    istenen = sys.argv[3:]; iste = lambda a: not istenen or a in istenen
    if iste('hareket'): hareketler()
    if iste('kahraman'): insan(KAHRAMAN, None, parmak=True); yaz('kahraman', False)
    for ad, z in ROL.items():
        if iste(ad): insan(z, None, itfaiye if ad == 'itfaiyeci' else None, True); yaz(ad, False)
    for i, z in enumerate(ZOMBI):
        if iste(f'zombi{i + 1}'): insan(z, i + 1); yaz(f'zombi{i + 1}', False)
    for i, z in enumerate(TARAFTAR):
        if iste(f'taraftar{i + 1}'): insan(z, 20 + i, lambda a, n=('16', '9')[i]: forma(a, n), True); yaz(f'taraftar{i + 1}', False)
