"""Bursa merkezini OpenStreetMap'ten oyunun koordinatlarına çevirir: src/gercek/merkez.json
Kullanım: python3 models/bursa_merkez.py harita1.osm harita2.osm ...   (© OpenStreetMap katkıcıları, ODbL)
x güneye metre, s Cumhuriyet Caddesi boyunca doğuya metre. Oyunda z = -s."""
import sys, math, json, base64, heapq, random
import xml.etree.ElementTree as E
import numpy as np
from scipy import ndimage as ND
N, W = {}, {}
for f in sys.argv[1:]:
    for e in E.parse(f).getroot():
        t = {k.get('k'): k.get('v') for k in e.findall('tag')}
        if e.tag == 'node': N[e.get('id')] = (float(e.get('lon')), float(e.get('lat')))
        elif e.tag == 'way': W[e.get('id')] = ([n.get('ref') for n in e.findall('nd')], t)
LAT0, LON0 = 40.1858, 29.0640; KX = 111320 * math.cos(math.radians(LAT0)); KY = 110950; L = math.hypot(285.5, 33.3); DX, DY = 285.5 / L, -33.3 / L
def yer(n): X = (N[n][0] - LON0) * KX + 109.3; Y = (N[n][1] - LAT0) * KY - 12.2; return X * DY - Y * DX, X * DX + Y * DY
X0, X1, S0, S1, Q = -1260, 360, -1240, 470, .5                     # oynanan dikdörtgen ve ızgara adımı
nx, ns = int((X1 - X0) / Q), int((S1 - S0) / Q); SX, SS = np.meshgrid(X0 + (np.arange(nx) + .5) * Q, S0 + (np.arange(ns) + .5) * Q, indexing='ij')
rnd = random.Random(1326)
def cokgen(p):
    a = np.array(p); i0, i1 = [int(np.clip(f((a[:, 0] - X0) / Q), 0, nx)) for f in (lambda v: v.min() - 1, lambda v: v.max() + 2)]; j0, j1 = [int(np.clip(f((a[:, 1] - S0) / Q), 0, ns)) for f in (lambda v: v.min() - 1, lambda v: v.max() + 2)]
    m = np.zeros((max(0, i1 - i0), max(0, j1 - j0)), bool); x, s = SX[i0:i1, j0:j1], SS[i0:i1, j0:j1]
    for (ax, as_), (bx, bs) in zip(p, p[1:] + p[:1]):
        if as_ != bs: m ^= ((as_ > s) != (bs > s)) & (x < (bx - ax) * (s - as_) / (bs - as_) + ax)
    return (slice(i0, i1), slice(j0, j1)), m
def serit(p, r):
    m = np.zeros((nx, ns), bool)
    for (ax, as_), (bx, bs) in zip(p, p[1:]):
        i0, i1 = np.clip([int((min(ax, bx) - r - X0) / Q), int((max(ax, bx) + r - X0) / Q) + 2], 0, nx); j0, j1 = np.clip([int((min(as_, bs) - r - S0) / Q), int((max(as_, bs) + r - S0) / Q) + 2], 0, ns)
        if i1 <= i0 or j1 <= j0: continue
        x, s = SX[i0:i1, j0:j1], SS[i0:i1, j0:j1]; ux, us = bx - ax, bs - as_; q = np.clip(((x - ax) * ux + (s - as_) * us) / (ux * ux + us * us + 1e-9), 0, 1); m[i0:i1, j0:j1] |= np.hypot(x - ax - ux * q, s - as_ - us * q) < r
    return m
# ---- yol ağı ve oynanan yollar
G = {}; BIL = {}
for i, (w, t) in W.items():
    h = t.get('highway')
    if not h or h in ('proposed', 'construction', 'motorway') or any(n not in N for n in w): continue
    for a, b in zip(w, w[1:]):
        d = math.dist(yer(a), yer(b)); G.setdefault(a, []).append((b, d, i)); G.setdefault(b, []).append((a, d, i))
def yakin(x, s, ad=None):
    K = G if not ad else {n for w, t in W.values() if t.get('name') == ad and 'highway' in t for n in w if n in G}; return min(K, key=lambda n: math.dist(yer(n), (x, s)))
def yol(*dur, kacin=()):
    R = []
    for a, b in zip(dur, dur[1:]):
        D = {a: 0}; O = {}; q = [(0, a)]
        while q:
            d, n = heapq.heappop(q)
            if n == b: break
            if d > D[n]: continue
            for m, u, i in G[n]:
                u *= 1 if W[i][1].get('name') not in kacin else 9
                if d + u < D.get(m, 1e9): D[m] = d + u; O[m] = n; heapq.heappush(q, (d + u, m))
        p = [b]
        while p[-1] != a: p.append(O[p[-1]])
        R += [yer(n) for n in p[::-1]]
    c = [R[0]]
    for v in R[1:]:
        if math.dist(v, c[-1]) > 1: c.append(v)
    return [(round(x, 1), round(s, 1)) for x, s in c]
cinar, heykel = yakin(8, 287, '1. İsmail Hakkı Sokak'), yakin(300, 392, 'Atatürk Caddesi')
R1 = yol(cinar, yakin(290, 380, 'Atatürk Caddesi'), heykel); R2 = yol(heykel, yakin(262, 40, 'Atatürk Caddesi'), yakin(240, -185, 'Cemal Nadir Caddesi')); R2b = yol(yakin(240, -185, 'Cemal Nadir Caddesi'), yakin(227, -302, 'Osman Gazi Caddesi'), yakin(-6, -440, 'Osman Gazi Caddesi'))
KULE = (-134, -456); R3 = yol(yakin(-6, -440, 'Osman Gazi Caddesi'), yakin(KULE[0] + 6, KULE[1])); mer = [n for w, t in W.values() if t.get('highway') == 'steps' for n in w if -200 < yer(n)[0] < -150 and -500 < yer(n)[1] < -430]; alt = min(mer, key=lambda n: yer(n)[0])
R4 = yol(yakin(KULE[0] + 6, KULE[1]), alt); SON = yakin(-325, -760, 'Altıparmak Caddesi'); AL0 = yakin(yer(alt)[0] - 40, yer(alt)[1], 'Altıparmak Caddesi'); R5 = [R4[-1]] + yol(AL0, SON); R6 = yol(yakin(8, 182, 'Çömlekçiler Caddesi'), yakin(262, 205, 'Atatürk Caddesi')); R7 = yol(yakin(8, 0, 'Yorgancılar Çarşısı Sokak'), yakin(190, -40, 'Ulucami Caddesi'), yakin(262, -78, 'Atatürk Caddesi')); R8 = yol(yakin(240, -185, 'Cemal Nadir Caddesi'), yakin(90, -297, 'Cemal Nadir Caddesi'), yakin(-250, -494, 'Altıparmak Caddesi'))
ROTA = [(0, 200), (0, 287)] + R1 + R2[1:] + R2b[1:] + R3[1:] + R4[1:] + R5[1:]
# ---- kuzey semtleri: Altıparmak sonu, Çarşamba, Kent Meydanı, Fomara, Doğanbey, Şehreküstü
TD = {}
for i, (w, t) in W.items():
    if t.get('railway') == 'tram' and all(n in N for n in w):
        for a, b in zip(w, w[1:]): d = math.dist(yer(a), yer(b)); TD.setdefault(a, []).append((b, d, i)); TD.setdefault(b, []).append((a, d, i))
def hat(*dur):
    global G
    asil = G; G = TD
    try: k = [min(TD, key=lambda n: math.dist(yer(n), q)) for q in dur]; return yol(*k)
    finally: G = asil
TRAM = hat((-240, -470), (-325, -760), (-399, -1132), (-882, -892), (-1060, -425), (-1062, -204), (-1000, 120)); DURAK = {'altiparmak': (-399, -1132), 'carsamba': (-882, -892), 'osmangazi': (-1060, -425), 'kent': (-1062, -204)}
METRO = (-286, -13)
ROTA2 = yol(SON, yakin(-392, -1100), yakin(-520, -1046), yakin(-757, -960), yakin(-757, -905), yakin(-882, -880), yakin(-905, -745), yakin(-1003, -520), yakin(-1046, -260), yakin(-1000, -330), yakin(-880, -318), yakin(-565, -262), yakin(-571, -200), yakin(-470, -60), yakin(-372, 60), yakin(-284, 30), yakin(-284, -20))
def kuzeyde(x, s): return x < -2 and s > -215 or (x < -185 if s > -450 else x < -222 + (s + 450) * .235 + 14)
SOKAK = []
AGIR = {'trunk': (11, 'asfalt'), 'primary': (8.5, 'asfalt'), 'secondary': (7, 'asfalt'), 'tertiary': (6, 'asfalt'), 'primary_link': (5, 'asfalt'), 'secondary_link': (5, 'asfalt'), 'residential': (4.1, 'sokak'), 'unclassified': (4.1, 'sokak'), 'living_street': (4, 'sokak'), 'pedestrian': (3.4, 'parke')}
for i, (w, t) in sorted(W.items()):
    h = t.get('highway')
    if h not in AGIR or any(n not in N for n in w): continue
    p = [yer(n) for n in w]; parca = []
    for a, b in zip(p, p[1:]):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); ic = kuzeyde(*a) and kuzeyde(*b) and all(X0 + 14 < q[0] < X1 and S0 + 14 < q[1] < S1 - 14 for q in (a, b)) and not (-12 < m[0] < 9 and -60 < m[1] < 350)
        if ic: parca = parca or [a]; parca.append(b)
        elif parca: SOKAK.append(([(round(x, 1), round(q, 1)) for x, q in parca], *AGIR[h])); parca = []
    if parca: SOKAK.append(([(round(x, 1), round(q, 1)) for x, q in parca], *AGIR[h]))
OYUN = [(R1, 3.4, 'parke'), (R2, 10, 'asfalt'), (R2b, 6.5, 'asfalt'), (R3, 4, 'parke'), (R4, 3, 'parke'), (R5, 10.5, 'asfalt'), (R6, 3.2, 'parke'), (R7, 3.2, 'parke'), (R8, 9, 'asfalt')] + SOKAK
# ---- meydanlar
parkT = next([yer(n) for n in w] for w, t in W.values() if t.get('leisure') == 'park' and -200 < np.mean([yer(n)[0] for n in w]) < 0 and -520 < np.mean([yer(n)[1] for n in w]) < -380)
MEYDAN = [[(193, 60), (193, 168), (232, 168), (262, 205), (262, 30), (225, 20), (193, 25)], [(178, -98), (178, 22), (262, 22), (270, -98)], [(284, 352), (284, 425), (348, 425), (348, 352)], parkT]
TUR = [2, 2, 2, 3]
oku = lambda i: [yer(n) for n in W[i][0] if n in N]
for i, t in (('1232429554', 2), ('1326278430', 2), ('221333908', 3)): MEYDAN.append(oku(i)); TUR.append(t)
MEYDAN += [[(-1096, -452), (-1100, -300), (-1082, -196), (-1046, -196), (-1046, -452)], [(-318, -60), (-318, 30), (-262, 30), (-262, -60)], [(-800, -985), (-800, -930), (-722, -930), (-722, -985)]]; TUR += [2, 2, 2]
YESIL = [oku(i) for i, (w, t) in W.items() if (t.get('leisure') in ('park', 'garden', 'pitch') or t.get('landuse') in ('cemetery', 'grass')) and len(w) > 4 and all(n in N for n in w)]
# ---- mevcut cadde: elle dizilmiş binalar
CADDE = [(7, 20.6, a, b) for a, b in ((-44, -3), (3, 70.4), (77, 178), (186, 284), (291, 345))] + [(-21.6, -8, a, b) for a, b in ((-44, 19.2), (25.2, 178), (186, 283), (292, 345))] + [(20, 62, a, b) for a, b in ((-12.5, -3.1), (3.1, 12.5), (61, 70.4), (77, 86.5))] + [(-63, -21, a, b) for a, b in ((10, 19.1), (25.3, 34.5), (168.5, 177.9), (186, 195.5), (273.5, 283), (292, 301.5))] + [(33, 42, -6, 42), (-36, -27, 136, 169)]
dolu = np.zeros((nx, ns), bool); bina = np.zeros((nx, ns), bool)
for a, b, c, d in CADDE: bina |= (SX > a) & (SX < b) & (SS > c) & (SS < d)
# ---- gerçek binalar
AD = {'1541304892': 'fomara', '530852813': 'osmangazi', '1206599851': 'cami', '26434413': 'ulucami', '255187109': 'orhan', '253586064': 'saat', '325992024': 'turbe', '325992025': 'turbe', '1127745416': 'belediye', '26470681': 'zafer', '167271445': 'tayyare'}
B = []
def alan(p): return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2
def dikdortgen(p):
    en = None
    for (ax, as_), (bx, bs) in zip(p, p[1:] + p[:1]):
        l = math.dist((ax, as_), (bx, bs))
        if l < 2: continue
        u = ((bx - ax) / l, (bs - as_) / l); v = (-u[1], u[0]); a = [q[0] * u[0] + q[1] * u[1] for q in p]; b = [q[0] * v[0] + q[1] * v[1] for q in p]; A = (max(a) - min(a)) * (max(b) - min(b))
        if en is None or A < en[0]: en = (A, u, v, min(a), max(a), min(b), max(b))
    return en
for i, (w, t) in sorted(W.items()):
    if 'building' not in t or any(n not in N for n in w) or len(w) < 4: continue
    p = [yer(n) for n in w[:-1]]; cx, cs = np.mean([q[0] for q in p]), np.mean([q[1] for q in p])
    if not (X0 + 5 < cx < X1 - 5 and S0 + 5 < cs < S1 - 5) or (-27 < cx < 30 and -50 < cs < 350) or alan(p) < 25: continue
    ust = t.get('building') == 'roof' or 'Uzun Çarşı' in t.get('name', '') or (t.get('layer', '0') > '0' and i not in AD); ad = AD.get(i) or ('cami' if t.get('building') == 'mosque' or t.get('amenity') == 'place_of_worship' else 'han' if 'Han' in t.get('name', '') or 'Çarşı' in t.get('name', '') else '')
    if ust: continue
    try: kat = float(t.get('building:levels') or (float(t['height']) / 3.1 if 'height' in t else 0))
    except ValueError: kat = 0
    B.append([p, kat, ad, t.get('name', '') if ad else ''])
B.append([[(131, 63), (131, 115), (188, 115), (188, 63)], 2, 'kozahan', 'Koza Han'])
AVM = [(-1217, -428), (-1219, -378), (-1191, -238), (-1108, -300), (-1100, -398)]   # Kent Meydanı AVM: parçalı çizim tek gövdede toplanır
B = [b for b in B if not (-1222 < np.mean([q[0] for q in b[0]]) < -1085 and -432 < np.mean([q[1] for q in b[0]]) < -235)] + [[AVM, 5, 'avm', 'Kent Meydanı AVM']]
oyna = np.zeros((nx, ns), bool)
for p, r, _ in OYUN: oyna |= serit(p, r)
for m in MEYDAN:
    k, q = cokgen(m); oyna[k] |= q
oyna |= (SX > -8) & (SX < 7) & (SS > -30) & (SS < 330)
for s, g in ((0, 6), (73.7, 6.5), (182, 8), (287.5, 7)): oyna |= (SX > 6) & (SX < 24) & (abs(SS - s) < g / 2)
for s, g in ((22.2, 5), (182, 7), (287.5, 8)): oyna |= (SX < -6) & (SX > -70) & (abs(SS - s) < g / 2)
yolm = np.zeros((nx, ns), bool)
GEN = {'primary': 9, 'secondary': 6.5, 'residential': 3.6, 'pedestrian': 3, 'tertiary': 5.5, 'primary_link': 5, 'service': 2.5, 'footway': 1.5, 'steps': 1.8, 'corridor': 0}
for w, t in W.values():
    if t.get('highway') in GEN and GEN[t['highway']] and all(n in N for n in w): yolm |= serit([yer(n) for n in w], GEN[t['highway']])
GERCEK = []; ana = np.zeros((nx, ns), bool)
for r in (R2, R5, R8): ana |= serit(r, 6.5)
for p, r, t in SOKAK:
    if t == 'asfalt' and r > 6: ana |= serit(p, r - 2.5)
for b in B:
    k, q = cokgen(b[0]); a = q.sum()
    if not a or (b[2] in ('', 'han') and (q & ana[k]).sum() > .12 * a) or (q & bina[k]).sum() > .25 * a: continue
    bina[k] |= q; GERCEK.append(b)
for m in YESIL:
    k, q = cokgen(m); yolm[k] |= q
# ---- eksik yerlere bina: yol kenarına dizilir
dur = bina | yolm | oyna; EK = []
ek_yol = [(p, r, 1) for p, r, _ in OYUN] + [([yer(n) for n in w], GEN[t['highway']], 0) for w, t in W.values() if t.get('highway') in ('primary', 'secondary', 'residential', 'pedestrian', 'tertiary') and all(n in N for n in w)]
yas = np.zeros((nx, ns), bool)
for m in MEYDAN:
    k, q = cokgen(m); yas[k] |= q
k, q = cokgen([(-215, -560), (-215, -380), (-60, -318), (190, -318), (190, -360), (20, -425), (20, -520)]); yas[k] |= q   # Tophane yamacı yeşil kalır
for p, r, ana in ek_yol:
    for yan in (1, -1):
        for (ax, as_), (bx, bs) in zip(p, p[1:]):
            l = math.dist((ax, as_), (bx, bs)); d = 0.
            if l < 7: continue
            u = ((bx - ax) / l, (bs - as_) / l); v = (-u[1] * yan, u[0] * yan)
            while d < l - 5:
                w = min(rnd.uniform(8.5, 15.5), max(8.5, l - d)); der = rnd.uniform(10, 12.5); o = r + .25; ok = False
                for g, h in ((w, der), (8.5, 9.), (6.5, 7.5)):
                    q4 = [(ax + u[0] * a + v[0] * b, as_ + u[1] * a + v[1] * b) for a, b in ((d, o), (d + g, o), (d + g, o + h), (d, o + h))]; kk, m = cokgen(q4); a = m.sum()
                    if a and (m & (dur[kk] | yas[kk])).sum() < .025 * a and a > .9 * g * h / Q / Q: dur[kk] |= m; bina[kk] |= m; EK.append([q4, 0, 'ek', '']); d += g + .02; ok = True; break
                if not ok: d += 1.5
# yürünen yerden uzakta kalan binalar hiç görünmez
UZ = ND.distance_transform_edt(~oyna) * Q
gorunur = lambda b: min(UZ[int(np.clip((x - X0) / Q, 0, nx - 1)), int(np.clip((s - S0) / Q, 0, ns - 1))] for x, s in b[0]) < 75
GERCEK = [b for b in GERCEK if gorunur(b) or b[2] not in ('', 'han')]; EK = [b for b in EK if gorunur(b)]
# ---- yükseklik: Tophane tepesi. Yolların yüksekliği bellidir, arası yumuşak dolar.
A = 4; hx, hs = int((X1 - X0) / A) + 1, int((S1 - S0) / A) + 1; HX, HS = np.meshgrid(X0 + np.arange(hx) * A, S0 + np.arange(hs) * A, indexing='ij'); H = np.zeros((hx, hs)); sab = np.zeros((hx, hs), bool); TEPE = 22.
def uzak(p, x, s):
    en = np.full(x.shape, 1e9); bo = np.zeros(x.shape); t = 0
    for (ax, as_), (bx, bs) in zip(p, p[1:]):
        ux, us = bx - ax, bs - as_; l = math.hypot(ux, us); q = np.clip(((x - ax) * ux + (s - as_) * us) / (l * l + 1e-9), 0, 1); d = np.hypot(x - ax - ux * q, s - as_ - us * q); y = d < en; en = np.where(y, d, en); bo = np.where(y, t + q * l, bo); t += l
    return en, bo, t
k, q = cokgen(parkT); pm = np.zeros((nx, ns), bool); pm[k] = q; pm = ND.binary_erosion(pm, iterations=12)[::int(A / Q), ::int(A / Q)]; H[:pm.shape[0], :pm.shape[1]][pm] = TEPE; sab[:pm.shape[0], :pm.shape[1]] |= pm
def koy(p, r, f):
    d, b, t = uzak(p, HX, HS); m = d < r; H[m] = f(b[m] / t); sab[m] = True
i0 = min(range(len(R2b)), key=lambda i: math.dist(R2b[i], (227, -302))); CIK = R2b[i0:]; yum = lambda t: t * t * (3 - 2 * t)
bati = [yer(n) for w, t in W.values() if t.get('name') == 'Hasta Yurdu Caddesi' for n in w if n in N]
d = np.min([np.hypot(HX - a, HS - b) for a, b in bati], 0); H[d < 9] = TEPE; sab[d < 9] = True
koy(CIK, 11, lambda t: TEPE * (.3 * t + .7 * yum(t))); koy(R3, 6, lambda t: TEPE + 0 * t)
ii = max(range(len(R4)), key=lambda i: 0 if R4[i][0] < -165 else i); koy(R4[ii:] + [R5[1]], 7, lambda t: TEPE * np.clip(1 - t / .62, 0, 1))
m = (HX < -236) | (HS < -640) | (HX < -60) & (HS > -330); H[m] = 0; sab |= m
for p, r in ((R2, 16), (R2b[:i0 + 1], 12), (R5[1:], 15), (R8, 14), ([(0, -30), (0, 330)], 30)): koy(p, r, lambda t: 0 * t)
m = (HX > 232) | (HS > -240) | (HS > -285) & (HX > -40); H[m] = 0; sab |= m; sab[0, :] = sab[:, 0] = True
for _ in range(6000):
    K = H.copy(); K[1:-1, 1:-1] = (H[2:, 1:-1] + H[:-2, 1:-1] + H[1:-1, 2:] + H[1:-1, :-2]) / 4; K[sab] = H[sab]
    if abs(K - H).max() < .002: break
    H = K
H = np.clip(ND.gaussian_filter(H, .8), 0, None); H[m] = 0; H[H < .04] = 0
# ---- yazım
g1 = lambda p: [round(v, 1) for q in p for v in q]; al = (SX * 0).astype(bool)
cik = {'kaynak': '© OpenStreetMap katkıcıları (ODbL), 2 Ocak 2027. Eksik binalar yol kenarına üretildi.', 'sinir': [X0, X1, S0, S1], 'rota': g1(ROTA), 'yol': [[g1(p), r, t] for p, r, t in OYUN], 'meydan': [g1(m) for m in MEYDAN], 'mtur': TUR, 'rota2': g1(ROTA2), 'tram': g1(TRAM), 'durak': DURAK, 'metro': METRO, 'yesil': [g1(m) for m in YESIL if any(X0 < a < X1 and S0 < b < S1 for a, b in m)], 'cadde': CADDE, 'kule': KULE,
       'bina': [[g1(b[0]), b[1], b[2], b[3]] for b in GERCEK] + [[g1(b[0]), 0, 'ek', ''] for b in EK], 'yuk': {'adim': A, 'nx': hx, 'ns': hs, 'v': base64.b64encode(np.clip(H * 10, 0, 255).round().astype(np.uint8).tobytes()).decode()},
       'dis': [[g1([yer(n) for n in w]), GEN[t['highway']]] for w, t in W.values() if t.get('highway') in ('primary', 'secondary', 'residential') and all(n in N for n in w) and any(X0 < yer(n)[0] < X1 and S0 < yer(n)[1] < S1 for n in w)]}
json.dump(cik, open('src/gercek/merkez.json', 'w'), ensure_ascii=False, separators=(',', ':'))
T = lambda p: sum(math.dist(a, b) for a, b in zip(p, p[1:])); print('gerçek bina', len(GERCEK), 'eklenen', len(EK), 'rota m', round(T(ROTA)), 'rota2', round(T(ROTA2)), 'tram', round(T(TRAM)), 'sokak', len(SOKAK), round(sum(T(p) for p, _, _ in SOKAK)), 'tepe', H.max(), [round(T(p)) for p, _, _ in OYUN])
if '--resim' or 1:
    from PIL import Image
    im = np.full((nx, ns, 3), 235, np.uint8); im[yolm] = (200, 210, 225); im[oyna] = (150, 220, 150); im[bina] = (190, 160, 130)
    for b in GERCEK:
        k, q = cokgen(b[0]); im[k][q] = (210, 90, 60) if b[2] not in ('', 'han') else (150, 110, 90)
    im[serit(ROTA, 1.5)] = (220, 0, 0); im[serit(ROTA2, 1.8)] = (200, 0, 200); im[serit(TRAM, .8)] = (0, 90, 200); h2 = ND.zoom(H, (nx / hx, ns / hs), order=1)[:nx, :ns]; im[(np.floor(h2 / 4) != np.floor(np.roll(h2, 1, 0) / 4))] = (90, 90, 200); Image.fromarray(im).resize((ns // 2, nx // 2)).save('/tmp/merkez.png')
