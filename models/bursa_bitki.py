"""Sarmaşık, çınar yaprağı ve ot kartlarını ambientCG (CC0) yaprak fotoğraflarından dizer.
Kullanım: python bursa_bitki.py <ambientCG klasörü> <Poly Haven doku klasörü> <public/gercek/doku>"""
import sys, math, random
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ND
A, P, C = sys.argv[1:4]; r = random.Random(7)
def takim(ad, don):
    k = [Image.open(f'{A}/{ad}/{ad}_1K-JPG_{q}.jpg').convert(m) for q, m in (('Color', 'RGB'), ('NormalGL', 'RGB'), ('Opacity', 'L'))]; o = np.array(k[2]) > 90; L, n = ND.label(ND.binary_closing(o, iterations=3)); out = []
    for s in ND.find_objects(L):
        h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
        if h * w < 2500: continue
        b = (s[1].start, s[0].start, s[1].stop, s[0].stop); al = Image.fromarray(np.uint8(np.array(k[2].crop(b)) * (L[s] > 0))); out.append([x.rotate(don, expand=True, resample=Image.BICUBIC) for x in (k[0].crop(b), k[1].crop(b), al)] + [(s[0].start, s[1].start)])
    return sorted(out, key=lambda q: q[3])
IVY, CINAR, OT, OT2 = takim('LeafSet029', -90), takim('LeafSet027', 0), takim('Foliage001', 0), takim('Foliage006', 0)   # sarmaşık ucu aşağı, çınar ve ot yukarı
def normdon(n, a):
    v = np.asarray(n, np.float32) / 127.5 - 1; c, s = math.cos(a), math.sin(a); o = v.copy(); o[..., 0] = v[..., 0] * c - v[..., 1] * s; o[..., 1] = v[..., 0] * s + v[..., 1] * c; return o
class Tuval:
    def __init__(t, w, h, tekrar=False): t.w, t.h, t.tk = w, h, tekrar; t.r = np.zeros((h, w, 3), np.float32); t.n = np.zeros((h, w, 3), np.float32); t.n[..., 2] = 1; t.a = np.zeros((h, w), np.float32); t.d = np.zeros((h, w), np.float32)
    def koy(t, y, x0, y0, boy, aci, renk, ton=None, der=1., eg=(0, 0), golge=.45):
        c, n, a, _ = y; k = boy / max(c.size); g = max(2, round(c.width * k)), max(2, round(c.height * k)); c, n, a = [q.resize(g, Image.LANCZOS) for q in (c, n, a)]; d = math.degrees(aci); n = Image.fromarray(np.uint8(np.clip((normdon(n, aci) + 1) * 127.5, 0, 255))); c, n, a = [q.rotate(d, expand=True, resample=Image.BICUBIC) for q in (c, n, a)]
        c, n, a = np.asarray(c, np.float32) / 255, np.asarray(n, np.float32) / 127.5 - 1, np.asarray(a, np.float32) / 255; h, w = a.shape; L = c @ [.3, .59, .11]
        if ton is not None: c = L[..., None] ** 1.05 * np.array(ton) * 2.1
        c = np.clip(c * renk, 0, 1); n = n + np.array([eg[0], eg[1], 0]); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6; X, Y = int(x0 - w / 2), int(y0 - h / 2)
        go = np.asarray(Image.fromarray(np.uint8(a * 255)).filter(ImageFilter.GaussianBlur(max(2, boy * .05))), np.float32) / 255
        for ox in ((-t.w, 0, t.w) if t.tk else (0,)):
            for oy in ((-t.h, 0, t.h) if t.tk else (0,)):
                x, yy = X + ox, Y + oy; i0, i1, j0, j1 = max(0, yy), min(t.h, yy + h), max(0, x), min(t.w, x + w)
                if i1 <= i0 or j1 <= j0: continue
                u = (slice(i0 - yy, i1 - yy), slice(j0 - x, j1 - x)); v = (slice(i0, i1), slice(j0, j1)); m = a[u][..., None]; f = int(boy * .07); gg = np.roll(go, f, 0)[u][..., None]; t.r[v] *= 1 - golge * gg * (1 - m); t.r[v] = t.r[v] * (1 - m) + c[u] * m; t.n[v] = t.n[v] * (1 - m) + n[u] * m; t.a[v] = np.maximum(t.a[v], a[u]); t.d[v] = t.d[v] * (1 - m[..., 0]) + der * m[..., 0]
    def yaz(t, ad, alfa=True, q=84):
        c = t.r.copy(); m = t.a > .5
        if alfa: # kenarda koyu çizgi kalmasın: en yakın yaprak rengini boşluğa yay
            i = ND.distance_transform_edt(~m, return_distances=False, return_indices=True); c = c[i[0], i[1]]; n = t.n[i[0], i[1]]
        else: n = t.n
        n = n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6); R = Image.fromarray(np.uint8(np.clip(c, 0, 1) * 255))
        if alfa: R.putalpha(Image.fromarray(np.uint8(np.clip(t.a, 0, 1) * 255)))
        R.save(f'{C}/{ad}_renk.webp', quality=q, alpha_quality=80, exact=True); Image.fromarray(np.uint8(np.clip((n + 1) * 127.5, 0, 255))).save(f'{C}/{ad}_normal.webp', quality=82)
ton = lambda k=1.: [k * r.uniform(.72, 1.12) * v for v in (r.uniform(.78, 1.08), 1, r.uniform(.55, 1.))]; ivy = lambda: IVY[r.choice([0, 1, 2, 3, 4, 5, 6, 0, 3, 4, 5, 6, 7, 8] if r.random() < .25 else [0, 1, 3, 4, 5, 6])]
# 1. duvar dokusu: kiremit gibi üst üste, yukarıdan aşağı, dikişsiz. alfa = yaprak yüksekliği
t = Tuval(1024, 1024, True); t.r[:] = (.035, .05, .018); n = 1150
for i in range(n): k = i / n; t.koy(ivy(), r.uniform(0, 1024), r.uniform(0, 1024), r.uniform(62, 112), r.gauss(0, .5), ton(.42 + .62 * k), der=.25 + .75 * k, eg=(r.gauss(0, .3), r.gauss(.12, .3)))
t.a[:] = .15 + .85 * t.d; c = np.clip(t.r, 0, 1); R = Image.fromarray(np.uint8(c * 255)); R.save(f'{C}/sarmasik_duvar_renk.webp', quality=82); nn = t.n / np.linalg.norm(t.n, axis=-1, keepdims=True); Image.fromarray(np.uint8((nn + 1) * 127.5)).save(f'{C}/sarmasik_duvar_normal.webp', quality=80)
# 2. kart: 2 x 2 salkım; üst sıra yuvarlak öbek, alt sıra aşağı sarkan dal
t = Tuval(1024, 1024)
for q in range(4):
    cx, cy = 256 + q % 2 * 512, 256 + q // 2 * 512; n = 62 if q < 2 else 46
    for i in range(n):
        k = i / n
        if q < 2: a = r.uniform(0, 6.28); d = 176 * math.sqrt(r.random()); x, y = cx + math.cos(a) * d, cy - 14 + math.sin(a) * d * .95
        else: v = k if q == 2 else 1 - k; v = (i * .618) % 1; x, y = cx + math.sin(v * 5 + q) * 46 + r.gauss(0, 78 * (1 - v * .75)), cy - 205 + v * 400
        t.koy(ivy(), x, y, r.uniform(74, 116) * (1 if q < 2 else 1.05 - .35 * ((i * .618) % 1)), r.gauss(0, .55), ton(.5 + .58 * k), eg=(r.gauss(0, .35), r.gauss(.1, .3)))
t.yaz('sarmasik_kart')
# 3. sarkan uzun dallar: 4 şerit
t = Tuval(1024, 1024)
for q in range(4):
    cx = 128 + q * 256; n = 74; f = r.uniform(0, 6)
    for i in range(300): v = i / 300; x = cx + math.sin(v * 7 + f) * 26; y = int(v * 1000); t.r[y:y + 5, int(x) - 2:int(x) + 2] = (.16, .11, .06); t.a[y:y + 5, int(x) - 2:int(x) + 2] = 1
    for i in range(n): v = i / n; t.koy(ivy(), cx + math.sin(v * 7 + f) * 26 + r.gauss(0, 30 * (1.15 - v)), 40 + v * 930, r.uniform(66, 104) * (1.05 - .5 * v), r.gauss(0, .6), ton(.62 + .4 * r.random()), eg=(r.gauss(0, .35), r.gauss(.1, .3)))
t.yaz('sarkan')
# 4. çınar dalı: yelpaze
t = Tuval(1024, 1024)
for q in range(4):
    cx, cy = 256 + q % 2 * 512, 256 + q // 2 * 512; n = 54
    for i in range(7):
        a = i * .9 + q; 
        for s in range(90): d = s * 2.1; x, y = int(cx + math.cos(a) * d), int(cy + math.sin(a) * d); t.r[y - 2:y + 2, x - 2:x + 2] = (.22, .17, .1); t.a[y - 2:y + 2, x - 2:x + 2] = 1
    for i in range(n): k = i / n; a = r.uniform(0, 6.28); d = 178 * math.sqrt(r.random()); t.koy(CINAR[[1, 4, 5, 4, 0, 4][r.randrange(6)]], cx + math.cos(a) * d, cy + math.sin(a) * d, r.uniform(96, 150), -a - math.pi / 2 + r.gauss(0, .7), np.ones(3) * (.55 + .55 * k) * r.uniform(.85, 1.1), ton=(r.uniform(.42, .58), r.uniform(.66, .76), r.uniform(.17, .26)), eg=(r.gauss(0, .35), r.gauss(0, .35)))
t.yaz('cinar')
# 5. ot: 4 tutam yan yana
t = Tuval(1024, 512)
for q in range(4):
    cx = 128 + q * 256
    for i in range(34 if q < 3 else 20):
        k = i / 34; L = (OT[:8] if r.random() < .55 else OT2[:10]); y = r.choice(L); a = r.gauss(0, .3); h = r.uniform(.45, .96) * 470 * (.7 if q == 1 else 1); x = cx + r.gauss(0, 26); kuru = r.random() < .22; t.koy(y, x - math.sin(a) * h * .5, 508 - math.cos(a) * h * .5, h, a, np.ones(3) * (.6 + .5 * k), ton=(r.uniform(.66, .8), r.uniform(.6, .68), .33) if kuru else (r.uniform(.4, .55), r.uniform(.66, .76), r.uniform(.14, .24)), golge=.2)
    for m in range(4): t.a[:, max(0, q * 256 - 3):q * 256 + 3] = 0
t.yaz('ot')
for a in ('asphalt_02', 'mossy_cobblestone', 'leafy_grass', 'rusty_metal_02', 'tree_bark_03'):
    for o, q in (('renk', 80), ('normal', 80)): Image.open(f'{P}/{a}_{o}.jpg').convert('RGB').save(f'{C}/{a}_{o}.webp', quality=q)
