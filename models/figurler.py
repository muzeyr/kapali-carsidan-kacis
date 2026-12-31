# Zombileri ve oyuncuyu kodla şekillendirir: mesafe alanı -> tek parça gövde -> boyalı doku -> public/models/figurler.glb
# Gerekenler: pip install numpy scipy scikit-image fast-simplification xatlas pillow
# Çalıştır: python3 models/figurler.py [ad ad ...]
import json, struct, sys, io, os
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from skimage.measure import marching_cubes
from PIL import Image
import fast_simplification, xatlas

FAR = .06
ARM = np.radians(35); SH = np.array([.19, 1.425, .012]); UP, FO = .28, .25
adir = lambda s: np.array([s * np.sin(ARM), -np.cos(ARM), 0.])
def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Vol:
    """Aynı ızgarada malzeme başına bir mesafe alanı."""
    def __init__(s, lo, hi, h, rng):
        s.lo, s.h, s.rng = np.array(lo, float), h, rng
        s.n = np.ceil((np.array(hi) - lo) / h).astype(int) + 1
        s.ax = [s.lo[i] + np.arange(s.n[i]) * h for i in range(3)]
        s.f = {}
    def grid(s, sl=None):
        a = s.ax if sl is None else [s.ax[i][sl[i]] for i in range(3)]
        return np.meshgrid(*a, indexing='ij', sparse=True)
    def box(s, lo, hi, pad):
        return tuple(slice(max(0, int((lo[i] - pad - s.lo[i]) / s.h)), max(0, min(s.n[i], int((hi[i] + pad - s.lo[i]) / s.h) + 2))) for i in range(3))
    def field(s, m):
        if m not in s.f: s.f[m] = np.full(s.n, FAR, np.float32)
        return s.f[m]
    def put(s, m, fn, lo, hi, k=.01, sub=False):
        f = s.field(m); sl = s.box(np.array(lo), np.array(hi), FAR if not sub else k * 2 + .01)
        if any(q.stop <= q.start for q in sl): return
        d = fn(*s.grid(sl)); a = f[sl]
        if sub: d = -d; h = np.maximum(k - np.abs(a - d), 0) / k; f[sl] = np.maximum(a, d) + h * h * k / 4
        else: h = np.maximum(k - np.abs(a - d), 0) / k; f[sl] = np.minimum(np.minimum(a, d) - h * h * k / 4, FAR)
    def ell(s, m, c, r, k=.01, sub=False):
        c, r = np.array(c, float), np.array(r, float)
        def fn(x, y, z):
            q = [(x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]]
            k0 = np.sqrt(q[0]**2 + q[1]**2 + q[2]**2); k1 = np.sqrt((q[0] / r[0])**2 + (q[1] / r[1])**2 + (q[2] / r[2])**2)
            return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
        s.put(m, fn, c - r, c + r, k, sub)
    def cap(s, m, a, b, ra, rb=None, k=.01, sub=False, flat=1.):
        a, b = np.array(a, float), np.array(b, float); rb = ra if rb is None else rb; ab = b - a; L = ab @ ab + 1e-9; R = max(ra, rb)
        def fn(x, y, z):
            t = np.clip(((x - a[0]) * ab[0] + (y - a[1]) * ab[1] + (z - a[2]) * ab[2]) / L, 0, 1)
            return np.sqrt((x - a[0] - t * ab[0])**2 + (y - a[1] - t * ab[1])**2 + ((z - a[2] - t * ab[2]) / flat)**2) - (ra + (rb - ra) * t)
        s.put(m, fn, np.minimum(a, b) - R, np.maximum(a, b) + R, k, sub)
    def rbox(s, m, c, r, e=.005, k=.004, sub=False, R=None):
        c, r = np.array(c, float), np.array(r, float); R = np.eye(3) if R is None else R; b = np.abs(R) @ r + e
        def fn(x, y, z):
            p = [x - c[0], y - c[1], z - c[2]]; q = [np.abs(sum(p[j] * R[j, i] for j in range(3))) - (r[i] - e) for i in range(3)]
            return np.sqrt(sum(np.maximum(v, 0)**2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - e
        s.put(m, fn, c - b, c + b, k, sub)
    def noise(s, sigma):
        v = gaussian_filter(s.rng.standard_normal(s.n).astype(np.float32), [q / s.h for q in (sigma if hasattr(sigma, '__len__') else [sigma] * 3)], mode='wrap'); return v / v.std()
    def total(s): return np.minimum.reduce(list(s.f.values()))
    def at(s, v, p, order=1): return map_coordinates(v, ((p - s.lo) / s.h).T, order=order, mode='nearest')

# ---------------------------------------------------------------- kafa (0,0,0 = kafa merkezi)
def head(o, rng):
    v = Vol([-.17, -.34 if o['hair'] == 'long' else -.24, -.155], [.17, .16, .16], .0024, rng)
    z = o['zombie']; w = o.get('jaw', 1.); gaunt = o.get('gaunt', 1.) if z else .15; op = o.get('open', 1.) if z else 0.
    e = lambda *a, **k: v.ell('skin', *a, **k); c = lambda *a, **k: v.cap('skin', *a, **k)
    e([0, .036, .014], [.079, .088, .099]); e([0, -.03, -.022], [.065 * w, .085, .07], k=.03)
    chin = -.112 - .02 * op
    e([0, chin, -.056 + .008 * op], [.03 * w, .021, .026], k=.022)
    for s in (-1, 1):
        c([s * .064 * w, -.045, .008], [s * .022 * w, chin, -.05], .017, .016, k=.02)
        e([s * .044, -.028, -.063], [.021, .014, .02], k=.018)                          # elmacık
        c([s * .046, .016, -.076], [s * .011, .013 - .006 * z, -.091], .011 + .002 * z, .011, k=.012)  # kaş kemiği
        e([s * .058 * w, -.066, -.05], [.017 * gaunt + .002, .034, .03], k=.02, sub=True)      # çökük yanak
        e([s * .032, -.004, -.101], [.022, .017 + .003 * z, .021], k=.012, sub=True)          # göz çukuru
        v.ell('eye', [s * .031, -.004, -.0745], [.0155] * 3)
        c([s * .045, .006 - .003 * z, -.079], [s * .017, .007 - .004 * z, -.087], .0055, k=.004)   # üst kapak
        c([s * .045, -.015, -.077], [s * .019, -.017, -.084], .0045, k=.005)                 # alt kapak
        if z: c([s * .043, -.027, -.081], [s * .018, -.026, -.09], .0028, k=.004, sub=True)   # göz altı torbası
        c([s * .017, -.044, -.106], [s * .036, -.088 - .01 * op, -.078], .0035 if z else .0015, k=.007, sub=True)
        e([s * .083, -.012, .012], [.009, .032, .02], k=.006); e([s * .09, -.01, .008], [.006, .02, .011], k=.006, sub=True)
        c([s * .012, -.13, -.028], [s * .024, -.2, .0], .008, .007, k=.012)                    # boyun kirişi
        e([s * .011, -.043, -.101], [.0085, .007, .01], k=.006)
    c([0, .006, -.087], [0, -.034, -.111], .0075, .0095, k=.012); e([0, -.037, -.111], [.0115, .0095, .012], k=.008)
    for s in (-1, 1): e([s * .006, -.047, -.112], [.0036, .0035, .006], k=.003, sub=True)
    c([0, -.08, .022], [0, -.205, .008], .044 if not o['woman'] else .038, .044, k=.02)
    if z:                                                                                 # açık ağız ve dişler
        my = -.081 - .006 * op; mh = .012 + .016 * op
        c([-.021, my + mh, -.084], [.021, my + mh, -.084], .0085, k=.008); c([-.019, my - mh, -.08], [.019, my - mh, -.08], .0085, k=.008)
        e([0, my, -.094], [.0265, mh + .001, .04], k=.004, sub=True)
        v.ell('dark', [0, my, -.05], [.034, mh + .008, .03])
        for i in range(-3, 4):
            x = i * .0068; zz = -.0905 + (i * .0068)**2 * 22
            if rng.random() > .1: v.rbox('teeth', [x, my + mh - .006 - rng.random() * .0015, zz], [.0031, .0068, .0032], .0018)
            if rng.random() > .16: v.rbox('teeth', [x * .9, my - mh + .006, zz + .003], [.0029, .006, .003], .0018)
        for y in (.05, .062, .075): c([-.034, y, -.082 + (y - .05) * .7], [.034, y + .003, -.082 + (y - .05) * .7], .0022, k=.006, sub=True)
        v.f['skin'] += v.noise(.006) * .0006 + v.noise(.014) * .0011
    else:
        c([-.015, -.079, -.0865], [.015, -.079, -.0865], .0045, k=.01); c([-.012, -.0875, -.085], [.012, -.0875, -.085], .0055, k=.01)
        c([-.021, -.083, -.0925], [.021, -.083, -.0925], .0017, k=.003, sub=True)
        for s in (-1, 1): v.cap('hair', [s * .047, .02, -.083], [s * .017, .019, -.098], .0042, .005)
    # saç: tutam tutam
    st = o['hair']
    if st != 'bald':
        if st != 'thin': v.ell('hair', [0, .046, .022], [.083, .084, .1]); v.ell('hair', [0, -.02, -.085], [.075, .072, .07], k=.012, sub=True)
        n = {'messy': 420, 'short': 420, 'long': 420, 'thin': 170}[st]
        for i in range(n):
            a = rng.uniform(-np.pi, np.pi); t = np.arccos(rng.uniform(-.25 if st in ('long', 'thin') else -.05, 1.))
            if st == 'thin' and (t < 1. or abs(a) < 1.): continue
            if abs(a) < .95 and t > 1.02: continue
            d = np.array([np.sin(a) * np.sin(t), np.cos(t), -np.cos(a) * np.sin(t)]); r = np.array([0, .04, .018]) + d * [.08, .083, .097]
            down = np.array([np.sin(a) * .25, -1, -np.cos(a) * .1 + (.35 if abs(a) > 1.5 else 0)])
            side = np.array([-np.cos(a), 0, -np.sin(a)]) * rng.uniform(-.5, .5)
            L = {'messy': .042, 'short': .03, 'long': .045, 'thin': .045}[st] * rng.uniform(.6, 1.35)
            q = d * (.42 if st == 'messy' else .2) + side * .8 + down * (.62 if st == 'messy' else .95); q /= np.linalg.norm(q); m = r + q * L
            v.cap('hair', r, m, .0082, .0046, k=.003)
            if st == 'long' and t > .85:
                g = m; 
                for j in range(3):
                    h = g + np.array([rng.uniform(-.012, .012) + np.sin(a) * .006, -.058 * rng.uniform(.7, 1.2), rng.uniform(-.008, .012)]); v.cap('hair', g, h, .0066 - j * .0012, .0052 - j * .0012, k=.003); g = h
            elif st != 'thin': v.cap('hair', m, m + (q + down * .7 + side) * L * .42, .0046, .0012, k=.003)
    if o.get('beard'): # kısa, gür sakal ve bıyık
        for s in (-1, 1): v.cap('hair', [s * .068, -.02, -.0], [s * .052, -.085, -.03], .013, .017, k=.012); v.cap('hair', [s * .052, -.085, -.03], [0, -.128, -.058], .018, .024, k=.02); v.cap('hair', [s * .002, -.064, -.099], [s * .026, -.08, -.083], .0068, .0055, k=.006)
        v.ell('hair', [0, -.118, -.066], [.03, .027, .024], k=.012); v.ell('hair', [0, -.082, -.1], [.0165, .0085, .02], k=.004, sub=True)
        for i in range(190):
            t = rng.uniform(-1, 1); r = np.array([t * .062, -.128 + abs(t)**2.2 * .1 + rng.uniform(-.004, .02), -.074 + abs(t)**1.6 * .068]); v.cap('hair', r, r + np.array([t * .008 + rng.uniform(-.004, .004), -.022 * rng.uniform(.6, 1.2), -.006]), .0062, .0014, k=.003)
    if o.get('band'): # alın bandı
        x, y, zz = v.grid(); d = np.maximum(np.abs(np.sqrt((x / .087)**2 + ((zz - .014) / .108)**2) - 1) * .095 - .005, np.abs(y - .052 - zz * .12) - .013); v.f['scarf'] = np.minimum(d, FAR).astype(np.float32)
        for s in (-1, 1): v.cap('scarf', [s * .008, .06, .122], [s * .03, -.03, .145], .009, .006)
    if o.get('cap'):
        v.ell('cap', [0, .075, .012], [.098, .05, .112]); v.ell('cap', [0, .052, -.095], [.07, .008, .05], k=.012); v.ell('cap', [0, .02, .01], [.09, .035, .105], k=.004, sub=True)
    return v

# ---------------------------------------------------------------- el (0,0,0 = bilek, parmaklar -y, avuç -z)
def hand(o, rng, s):
    v = Vol([-.075, -.225, -.1], [.075, .05, .05], .0026, rng); k = 1.08 if not o['woman'] else .97
    if o.get('solelyok') and s < 0: # bilekten kopuk
        v.cap('skin', [0, .06, 0], [0, .004, 0], .026, .0245); v.ell('dark', [0, -.02, 0], [.0195, .013, .0195], k=.004); v.cap('teeth', [.004, -.02, 0], [.006, -.044, .003], .0065, .005); return v
    v.cap('skin', [0, .06, 0], [0, -.02, 0], .025 * k, .021 * k); v.rbox('skin', [0, -.06 * k, -.002], [.037 * k, .042 * k, .013 * k], .012, k=.02)
    curl = .42 if o['zombie'] else .6
    for i in range(4):
        x = (-.029 + i * .0193) * k; p = np.array([x, -.094 * k, -.003]); a = curl * rng.uniform(.4, 1.1); L = [.036, .042, .039, .03][i if s > 0 else 3 - i] * k
        v.ell('skin', [x, -.094 * k, .008], [.0085, .01, .008], k=.008)
        for j in range(3):
            q = p + np.array([(x * .9) * .16, -np.cos(a), -np.sin(a)]) * L * (1 - j * .17); v.cap('skin', p, q, .0098 - j * .0011, .0089 - j * .0011, k=.004); p = q; a += curl * rng.uniform(.6, 1.3)
        if o['zombie']: v.ell('nail', p + [0, -.004, .004], [.0055, .0085, .004])
    t = -s; p = np.array([t * .03 * k, -.035 * k, -.006])
    for q, r in (([t * .055 * k, -.068 * k, -.025], .012), ([t * .062 * k, -.1 * k, -.042], .0095)): v.cap('skin', p, q, r * 1.05, r * .92, k=.008); p = np.array(q)
    if o['zombie']: v.f['skin'] += v.noise(.005) * .0006
    return v

# ---------------------------------------------------------------- gövde ve kıyafet
def torso(v, m, off, hem, woman, collar=1.475):
    w = .92 if woman else 1.
    v.ell(m, [0, 1.32, .004], [.15 * w + off, .18, .104 + off], k=.03)
    v.ell(m, [0, 1.1, 0], [(.112 if woman else .124) + off, .2, .09 + off], k=.05)
    if woman:
        for s in (-1, 1): v.ell(m, [s * .063, 1.3, -.075], [.06 + off, .062 + off * .5, .055 + off], k=.03)
    for s in (-1, 1): v.cap(m, [s * .04, 1.462, .016], [s * (.17 * w), 1.418, .012], .042 + off, .047 + off, k=.03)
    f = v.field(m); x, y, z = v.grid(); g = np.clip(1.22 - y, 0, 1) * .045; q = np.sqrt((x / (.126 * w + off + g))**2 + (z / (.092 + off + g * .8))**2); d = (q - 1) * .1
    d = np.maximum(d, np.maximum(hem - .1 - y, y - 1.24)); k = .035; h = np.maximum(k - np.abs(f - d), 0) / k; f[:] = np.minimum(np.minimum(f, d) - h * h * k / 4, FAR)

def body(o, rng):
    v = Vol([-.62, -.012, -.23], [.62, 1.56, .2], .0052, rng); z = o['zombie']; wo = o['woman']
    x, y, zz = v.grid(); rag = v.noise([.011, .02, .011]) if z else v.noise(.03) * .15
    big, mid = v.noise([.05, .022, .05]), v.noise([.02, .034, .02])
    # ten
    torso(v, 'skin', -.014, 1.12, wo); gb = o.get('gobek', 0)
    if gb: v.ell('skin', [0, 1.075, -.055], [.15 * gb, .16, .125 * gb], k=.05)
    v.f['skin'] = np.maximum(v.f['skin'], (.94 if gb else 1.03) - y).astype(np.float32)
    v.cap('skin', [0, 1.45, .014], [0, 1.56, .012], .044, k=.03)
    for s in (-1, 1):
        d = adir(s); S = SH * [s, 1, 1]; E, W = S + d * UP, S + d * (UP + FO)
        v.cap('skin', S, E, .045, .036, k=.02); v.cap('skin', E, W, .036, .0245, k=.02); v.ell('skin', E + d * .05, [.036, .05, .036], k=.02)
        g = 1. if o.get('skirt') else .8; v.cap('skin', [s * .087, .9, 0], [s * .098, .5, -.006], .07 * g, .047 * g); v.cap('skin', [s * .098, .5, -.006], [s * .104, .08, .004], .046 * g, .032, k=.02)
        if g == 1: v.ell('skin', [s * .1, .36, .022], [.045, .09, .045], k=.02)
        v.ell('skin', [s * .098, .5, -.026], [.028, .035, .025], k=.02)
    # pantolon / etek
    v.ell('pants', [0, .955, 0], [.138, .11, .102], k=.03)
    if o.get('skirt'):
        r = .122 + (.98 - y) * .17; d = np.maximum(np.sqrt(x**2 + (zz * 1.2)**2) - r, np.maximum(o.get('hemline', .46) + rag * .02 - y, y - .98)) * .85
        fold = np.sin(np.arctan2(x, zz) * 13 + big * .8) * np.clip((.98 - y) * .025, 0, .012); v.f['pants'] = np.minimum(v.f['pants'], np.minimum(d - fold, FAR)).astype(np.float32)
    else:
        for s in (-1, 1):
            v.cap('pants', [s * .084, .92, 0], [s * .099, .5, -.004], .078, .056, k=.03); v.cap('pants', [s * .099, .5, -.004], [s * .105, .08, .004], .055, .054, k=.02)
    f = v.f['pants']; crease = np.exp(-((y - .5) / .07)**2) + np.exp(-((y - .14) / .08)**2) * 1.3 + np.exp(-((y - .85) / .07)**2) * .7
    f -= (np.sin((y + np.abs(x) * .6) * 95 + big * 2.2) * .0042 * crease + mid * .0021).astype(np.float32)
    if not o.get('skirt'): f[:] = np.maximum(f, .53 + rag * .012 - y if o.get('sort') else .062 + (rag * .013 if z else 0) - y)
    # gömlek
    torso(v, 'shirt', .006, .93, wo)
    if gb: v.ell('shirt', [0, 1.09, -.057], [.16 * gb, .165, .134 * gb], k=.05)
    sl = o.get('sleeve', .17)
    for s in (-1, 1):
        d = adir(s); S = SH * [s, 1, 1]; v.cap('shirt', S - d * .01, S + d * sl, .054, .053, k=.03)
        t = (x - S[0]) * d[0] + (y - S[1]) * d[1]; f = v.f['shirt']; reg = (x * s > .17); f[:] = np.where(reg, np.maximum(f, t - sl + rag * .011), f)
    f = v.f['shirt']; waist = np.exp(-((y - 1.06) / .1)**2) + .5 * np.exp(-((np.abs(x) - .17) / .05)**2) * np.exp(-((y - 1.36) / .07)**2)
    f -= (np.sin((y - np.abs(x) * .9) * 80 + big * 2.6) * .0038 * waist + mid * .0024).astype(np.float32)
    f[:] = np.maximum(f, (1.03 if gb else .925) + rag * (.016 if z else 0) + big * .006 - y)
    v.ell('shirt', [0, 1.505, -.045], [.062, .05 if not o.get('vneck') else .1, .07], k=.008, sub=True); v.ell('shirt', [0, 1.55, .02], [.07, .06, .07], k=.01, sub=True)
    if o.get('buttons'):
        v.rbox('shirt', [0, 1.18, -.108], [.013, .25, .016], .004, k=.006)
        for i in range(6): v.ell('button', [0, .98 + i * .082, -.128 + abs(i - 3) * .003], [.0065, .0065, .006])
        for s in (-1, 1): v.rbox('shirt', [s * .04, 1.462, -.07], [.028, .03, .009], .004, R=rot(.5, s * .5, s * .55))
        v.rbox('shirt', [.075, 1.3, -.104], [.034, .038, .011], .004, k=.003)
    # ceket
    if o.get('jacket'):
        torso(v, 'jacket', .022, .87, wo); jl = o.get('jsleeve', .46)
        for s in (-1, 1):
            d = adir(s); S = SH * [s, 1, 1]; E = S + d * UP; v.cap('jacket', S - d * .01, E, .063, .056, k=.03)
            if jl > UP: v.cap('jacket', E, S + d * jl, .057, .05, k=.02)
            t = (x - S[0]) * d[0] + (y - S[1]) * d[1]; f = v.f['jacket']; f[:] = np.where(x * s > .19, np.maximum(f, t - jl + rag * .013), f)
            el = np.exp(-((t - UP) / .06)**2) + np.exp(-((t - jl + .05) / .05)**2); f -= np.where(x * s > .19, np.sin(t * 105 + big * 2) * .0044 * el, 0).astype(np.float32)
        f = v.f['jacket']; f -= (np.sin((y - np.abs(x) * .7) * 70 + big * 2.4) * .0036 * np.exp(-((y - 1.04) / .12)**2) + mid * .0024).astype(np.float32)
        f[:] = np.maximum(f, .875 + rag * .014 + big * .007 - y)
        gap = .052 + (1.4 - y) * .055 + big * .004; f[:] = np.where(zz < .01, np.maximum(f, (gap - np.abs(x)) * .9), f)
        v.ell('jacket', [0, 1.55, .01], [.075, .085, .085], k=.01, sub=True)
        for s in (-1, 1):
            v.rbox('jacket', [s * .072, 1.44, -.082], [.027, .06, .008], .005, k=.003, R=rot(.35, s * .45, s * .28))
            v.rbox('jacket', [s * .108, 1.3, -.112], [.03, .034, .012], .004, k=.002, R=rot(0, s * .5, 0)); v.rbox('jacket', [s * .108, 1.327, -.118], [.032, .011, .012], .004, k=.001, R=rot(0, s * .5, 0))
    if o.get('apron'):
        torso(v, 'apron', .02, .7, wo); f = v.f['apron']; r = np.sqrt((x / .175)**2 + (zz / .15)**2); f[:] = np.minimum(f, np.maximum((r - 1) * .13, np.maximum(.56 - y, y - 1.1)))
        f -= (mid * .002).astype(np.float32); f[:] = np.maximum(f, np.maximum(.56 + rag * .015 - y, np.maximum(y - 1.36, np.maximum(zz + .02, np.abs(x) - .125 - np.clip(1.15 - y, 0, .05)))))
        for s in (-1, 1): v.cap('apron', [s * .1, 1.34, -.1], [s * .06, 1.5, -.02], .011)
    if o.get('smith'): # deri askılar sırtta çapraz, geniş kemer, alet çantası, boyunda atkı
        r = np.sqrt((x / .149)**2 + (zz / .119)**2); d = np.maximum(np.abs(r - 1) * .115 - .008, np.abs(y - 1.0) - .026); v.f['strap'] = np.minimum(d, FAR).astype(np.float32)
        for s in (-1, 1):
            P = [[.1, 1.34, -.108], [.088, 1.468, -.01], [.05, 1.36, .118], [-.03, 1.2, .115], [-.09, 1.02, .1]]
            for a, b in zip(P, P[1:]): v.cap('strap', [s * a[0], *a[1:]], [s * b[0], *b[1:]], .017, k=.006)
        v.rbox('strap', [-.155, .93, .03], [.03, .07, .055], .012); v.rbox('buckle', [0, 1.0, -.137], [.022, .02, .006], .003); v.ell('buckle', [0, 1.22, .131], [.017, .017, .008])
        t = np.arctan2(x, zz); rr = np.sqrt((x / .085)**2 + ((zz - .012) / .082)**2); d = np.sqrt(((rr - 1) * .083)**2 + ((y - 1.482 - .012 * np.sin(t * 3)) * .75)**2) - .022 - .003 * np.sin(t * 9 + y * 60); v.f['scarf'] = np.minimum(d, FAR).astype(np.float32)
        v.cap('scarf', [.03, 1.47, -.085], [.055, 1.36, -.122], .02, .024, k=.01)
    if o.get('sadak'): # sırtta eğik ok kuburu, içinde oklar, göğüste çapraz kayış
        a, b = np.array([-.07, 1.02, .148]), np.array([.085, 1.42, .142]); u = (b - a) / np.linalg.norm(b - a)
        v.cap('strap', a, b, .042, .05); v.cap('buckle', b - u * .035, b - u * .02, .054); v.cap('buckle', a + u * .03, a + u * .045, .048)
        for i, (p, q) in enumerate([(-.022, 0), (.02, .012), (0, -.02), (.004, .022), (-.012, .012)]):
            s0 = b + np.array([p, 0, q]); s1 = s0 + u * (.09 + i % 3 * .016); v.cap('lace', s0, s1, .0045); v.ell('scarf', s1, [.011, .024, .011], k=.004)
        for p, q in zip([[.088, 1.462, .02], [.07, 1.38, -.105], [-.03, 1.2, -.13], [-.13, 1.06, -.07]], [[.07, 1.38, -.105], [-.03, 1.2, -.13], [-.13, 1.06, -.07], [-.12, 1.03, .09]]): v.cap('strap', p, q, .015, k=.006)
    if o.get('bag'):
        v.rbox('bag', [0, 1.24, .165], [.125, .175, .062], .045, k=.01); v.rbox('bag', [0, 1.16, .222], [.09, .07, .025], .02, k=.004)
        for s in (-1, 1):
            for a, b in zip([[.085, 1.42, .1], [.088, 1.462, .02], [.088, 1.38, -.09], [.1, 1.2, -.086], [.134, 1.12, .0]], [[.088, 1.462, .02], [.088, 1.38, -.09], [.1, 1.2, -.086], [.134, 1.12, .0], [.1, 1.1, .11]]): v.cap('bag', [s * a[0], *a[1:]], [s * b[0], *b[1:]], .0145, k=.006)
    # ayakkabı
    for i, s in enumerate((-1, 1)):
        if o.get('bare') and i:
            v.ell('skin', [s * .108, .035, -.045], [.04, .033, .1], k=.03)
            for j in range(5): v.ell('skin', [s * (.082 + j * .012), .016, -.142 + j * .006], [.0085, .012, .016], k=.004)
            continue
        v.ell('shoe', [s * .107, .05, -.052], [.047, .046, .118], k=.02); v.ell('shoe', [s * .105, .075, .02], [.046, .058, .055], k=.02); v.rbox('sole', [s * .107, .011, -.05], [.043, .011, .112], .01)
        for j in range(4): v.cap('lace', [s * .107 - .02, .092 - j * .008, -.055 - j * .018], [s * .107 + .02, .094 - j * .008, -.055 - j * .018], .004)
    for m in ('shoe', 'sole', 'skin'): v.f[m] = np.maximum(v.f[m], -y).astype(np.float32)
    # gerçek yırtıklar: kumaşı oy, altındaki ten görünsün
    if z:
        spots = [(-.07, 1.14, -.12, .035, .05), (.1, .52, -.07, .036, .034), (-.1, .7, -.08, .02, .035), (.06, 1.02, -.12, .02, .03)]
        for s in (-1, 1): e = SH * [s, 1, 1] + adir(s) * rng.uniform(.18, .36); spots.append((e[0], e[1], -.05, .025, .032))
        jag = v.noise([.007, .012, .012])
        for (a, b, c, rx, ry) in spots:
            if rng.random() < .25: continue
            d = (np.sqrt(((x - a) / rx)**2 + ((y - b) / ry)**2 + ((zz - c) / .06)**2) - 1) * .03 + jag * .0075
            for m in ('shirt', 'jacket', 'pants', 'apron'):
                if m in v.f and not (m == 'pants' and o.get('skirt')): v.f[m] = np.maximum(v.f[m], np.minimum(-d, FAR)).astype(np.float32)
    return v

def rot(a, b, c):
    ca, sa, cb, sb, cc, sc = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c)
    return np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]]) @ np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]) @ np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]])

# ---------------------------------------------------------------- ağ, doku, boya
def mesh(v, tris):
    F = gaussian_filter(v.total(), .55); F[0], F[-1], F[:, 0], F[:, -1], F[..., 0], F[..., -1] = (FAR,) * 6
    p, t, _, _ = marching_cubes(F, 0.); p = p.astype(np.float32)
    for i in range(12): # kütüphane tek seferde hedefe inmiyor
        if len(t) <= tris * 1.04: break
        n = len(t); p, t = fast_simplification.simplify(p.astype(np.float32), t.astype(np.int32), target_count=tris, agg=5 + i // 3)
        if n - len(t) < 20 and i > 8: break
    a, b, c = p[t].transpose(1, 0, 2); t = t[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-7]
    return p * v.h + v.lo, t.astype(np.uint32), F
def grad(v, F, p):
    e = v.h * 1.2; g = np.stack([v.at(F, p + e * np.eye(3)[i]) - v.at(F, p - e * np.eye(3)[i]) for i in range(3)], 1); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-6)

def paint(o, v, F, p, part):
    C, z = o['c'], o['zombie']; n = grad(v, F, p); names = list(v.f); D = np.stack([v.at(v.f[m], p) for m in names], 1); idx = D.argmin(1); two = np.partition(D, 1, 1) if len(names) > 1 else np.c_[D, D + 1]
    base = np.stack([hexc(C.get(m, {'eye': '#eee9d8' if z else '#f5f1e8', 'teeth': '#cdbd8e', 'dark': '#2a0a0a', 'nail': '#5a4a36', 'button': '#6b6250', 'belt': '#33251a', 'buckle': '#9a8a5c', 'sole': '#241f1b', 'lace': '#8d8370', 'cap': '#4a4a48'}.get(m, '#888888'))) for m in names]); col = base[idx]
    is_ = lambda *m: np.isin(idx, [names.index(q) for q in m if q in names]); N = lambda s: v.at(v.noise(s), p)
    skin, fab = is_('skin'), is_('shirt', 'jacket', 'pants', 'apron', 'cap'); x, y, zz = p.T
    mix = lambda a, c, k: a + (np.asarray(c) - a) * np.clip(k, 0, 1)[:, None]
    if part == 'head':
        N1, N2, N3 = N(.03), N(.011), N(.006)
    elif part == 'hand': N1, N2, N3 = N(.012) * .5, N(.012) * .6, N(.006)
    else: N1, N2, N3 = N(.07), N([.022, .03, .022]), N(.0105)
    col = col * (1 + N2 * .045 + N1 * .035)[:, None]
    if o.get('cubuk') and part == 'body': # çubuklu forma, sırtta numara; yanında çorap
        sh = is_('shirt'); w, g2 = hexc('#ece9dc'), hexc(C['shirt']); col = np.where((sh & (((x + .0275) / .055) % 2 < 1))[:, None], w, col)
        back = sh & (zz > .02) & (np.abs(x) < .095) & (np.abs(y - 1.26) < .105); col = np.where(back[:, None], g2, col); num = np.zeros(len(x), bool); u, q = x, y - 1.26
        R_ = lambda a, b, c, d: (u > a) & (u < b) & (q > c) & (q < d)
        for r_ in [(-.052, -.028, -.075, .075), (-.07, -.05, .035, .058), (.004, .026, -.075, .075), (.004, .072, .053, .075), (.004, .072, -.011, .011), (.004, .072, -.075, -.053), (.05, .072, -.075, .011)]: num |= R_(*r_)
        col = np.where((back & num)[:, None], w, col)
        if o.get('sort'): sock = skin & (y < .37); col = np.where(sock[:, None], np.where((np.abs(y - .335) < .014)[:, None], w, g2), col)
    if o.get('plaid'): # ekose
        m = is_('jacket' if o.get('jacket') else 'shirt'); a, b = np.abs(((x + zz * .6) * 13) % 1 - .5), np.abs((y * 13) % 1 - .5); k = (a < .13) * .34 + (b < .13) * .34; col = np.where(m[:, None], mix(col, hexc('#26211f'), k), col); col = np.where((m & (np.abs(a - .3) < .025))[:, None], mix(col, hexc('#c9b78f'), np.full(len(x), .5)), col)
    if z:
        col = np.where(skin[:, None], mix(col, hexc('#7d8468'), sstep(.3, 1.8, N1) * .55), col); col = np.where(skin[:, None], mix(col, hexc('#7b4a47'), sstep(.9, 2., N2 + .3 * N1) * .6), col)
        vein = np.exp(-(N1 / .06)**2) * (N2 > -.2) * (part != 'hand'); col = np.where(skin[:, None], mix(col, hexc('#5d5866'), vein * .42), col)
        col = np.where(fab[:, None], mix(col, hexc('#4b3a28'), sstep(.4, 1.9, N1 + .5 * N2) * .55), col)
        if part == 'body': col = np.where(fab[:, None], mix(col, hexc('#5b4a36'), sstep(.38, .05, y) * .7), col)
        # kan ve kurumuş leke: keskin kenarlı, aşağı akan
        drip = N([.007, .045, .02]) if part == 'body' else N([.004, .02, .02]) if part == 'head' else N(.012)
        if part == 'body':
            hot = np.exp(-((x + .02) / .1)**2 - ((y - 1.26) / .15)**2) * (zz < 0) * 1.25 + .35 * np.exp(-((np.abs(x) - .3) / .06)**2)
        elif part == 'head': hot = np.exp(-(x / .04)**2 - ((y + .125) / .035)**2) * (zz < -.02) * 1.7 + .5 * np.exp(-((x - .045 * o['side']) / .022)**2 - ((y + .03) / .045)**2) * (zz < 0)
        else: hot = sstep(-.09, -.17, y) * .55
        b = .62 * N2 + .55 * drip + .35 * N1 + hot * 1.7; m = sstep(1.95, 2.08, b) * ~is_('eye'); col = mix(col, hexc('#5e1a14'), m * .88); col = mix(col, hexc('#350f0d'), sstep(2.3, 2.5, b) * m * .8)
    if part == 'head':
        for s in (-1, 1):
            r = np.hypot((x - s * .032) / 1.25, y + .005)
            if z: col = np.where(skin[:, None], mix(col, hexc('#4a2527'), sstep(.031, .014, r) * .85 * (zz < -.03)), col); er = np.hypot(x - s * .0315, y + .003); e = is_('eye') & (x * s > 0); col[e] = mix(col[e], hexc('#a8a898'), sstep(.0062, .0052, er[e]) * .55); col[e] = mix(col[e], hexc('#8a3b33'), sstep(.008, .0145, er[e]) * .6)
            else: er = np.hypot(x - s * .03, y + .004); e = is_('eye') & (x * s > 0); col[e] = mix(col[e], hexc('#4a2c18'), sstep(.0082, .0074, er[e])); col[e] = mix(col[e], hexc('#0c0806'), sstep(.0042, .0036, er[e])); col[e] = mix(col[e], [1, 1, 1], sstep(.0024, .0016, np.hypot(x - s * .03 + .003, y + .001)[e]))
        lip = skin & (zz < -.06) & ((x / .021)**2 + ((y + .0835) / .0095)**2 < 1)
        if z: k = np.exp(-((np.hypot(x / .03, (y + .087) / .036) - 1) / .22)**2); col = np.where(skin[:, None], mix(col, hexc('#5b201d'), k * .8 * (zz < -.06)), col)
        else: col = np.where(lip[:, None], mix(col, hexc('#a5604f'), np.full(len(x), .6)), col)
    # çizgi roman boyası: basamaklı gölge, oyuklarda ve malzeme sınırında mürekkep
    L = np.array([-.35, .75, .62 if part == 'hand' else -.62]); # el sonradan arkaya çevrilir
    L /= np.linalg.norm(L); s = n @ L + N3 * .05; ao = np.clip(v.at(F, p + n * (6 * v.h)) / (6 * v.h), 0, 1)
    s = s - (1 - ao) * .55; tone = .56 + .22 * sstep(-.22, -.14, s) + .22 * sstep(.24, .34, s); tone = tone + .1 * sstep(.8, .86, s)
    col = col * np.stack([tone, tone**1.08 * .99 + .01, tone**.9], 1); G = gaussian_filter(F, 1.); lap = sum(np.gradient(np.gradient(G, v.h, axis=i), v.h, axis=i) for i in range(3)); c = v.at(lap, p)
    a, b = {'head': (-55, -125), 'hand': (-90, -190), 'body': (-32, -75)}[part]; ink = sstep(a, b, c) * .8; w = v.h * (.55 if part == 'body' else .75); ink = np.maximum(ink, sstep(w * 1.6, w * .7, two[:, 1] - two[:, 0]) * .9 * ~is_('dark'))
    if 'hair' in names: h = is_('hair'); ink = np.where(h, np.maximum(ink * .9, sstep(.9, 1.5, N([.003, .02, .003])) * .55), ink)
    if z: ink = np.maximum(ink, sstep(1.4, 1.6, N([.0035, .013, .006]) if part != 'body' else N([.0055, .03, .01])) * .5 * (skin | fab))
    return np.clip(mix(col, hexc('#1a1210'), ink), 0, 1), n

def unwrap(p, t, size):
    at = xatlas.Atlas(); at.add_mesh(p.astype(np.float32), t); po = xatlas.PackOptions(); po.resolution = size; po.padding = 3; po.bilinear = True; co = xatlas.ChartOptions(); co.max_iterations = 2; at.generate(co, po)
    vm, idx, uv = at[0]; return vm, idx, uv
def bake(o, v, F, p, t, uv, size, part):
    img = np.zeros((size, size, 3)); mask = np.zeros((size, size), bool); P = np.zeros((size, size, 3)); q = uv * size - .5
    for tri in t: # her üçgeni doku üzerinde tara
        a, b, c = q[tri]; lo = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int), 0); hi = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int), size - 1)
        X, Y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; w = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; r = 1 - u - w; k = (u > -.03) & (w > -.03) & (r > -.03)
        P[Y[k], X[k]] = u[k][:, None] * p[tri[0]] + w[k][:, None] * p[tri[1]] + r[k][:, None] * p[tri[2]]; mask[Y[k], X[k]] = True
    s = P[mask]
    for _ in range(2): s = s - grad(v, F, s) * np.clip(v.at(F, s), -.008, .008)[:, None]
    img[mask], _ = paint(o, v, F, s, part); i = distance_transform_edt(~mask, return_distances=False, return_indices=True); return img[tuple(i)]

# kemikler: 0 hips 1 chest 2 head 3 armL 4 armR 5 foreL 6 foreR 7 legL 8 legR 9 shinL 10 shinR   (L: x<0)
def weights(p, part, o):
    W = np.zeros((len(p), 11)); x, y, z = p.T
    if part == 'head': h = sstep(1.43, 1.53, y); far = sstep(1.52, 1.4, y); W[:, 2] = np.maximum(h, 1 - far); W[:, 1] = 1 - W[:, 2]; return W
    if part == 'handL': W[:, 5] = 1; return W
    if part == 'handR': W[:, 6] = 1; return W
    ch = sstep(.99, 1.17, y); W[:, 1] = ch; W[:, 0] = 1 - ch
    for i, s in enumerate((-1, 1)):
        S = SH * [s, 1, 1]; d = adir(s); r = p - S; t = r @ d; lat = np.linalg.norm(r - t[:, None] * d, axis=1); a = sstep(-.03, .1, t) * sstep(.14, .085, lat); f = sstep(UP - .055, UP + .055, t); W *= (1 - a)[:, None]; W[:, 3 + i] += a * (1 - f); W[:, 5 + i] += a * f
        side = sstep(-.03, .03, x * s); l = sstep(.95, .8, y) * side; loose = .55 if o.get('skirt') or o.get('apron') else 1.; low = (np.abs(x - s * .1) < .075) & (np.abs(z) < .09) & (y < .5) if loose < 1 else np.ones(len(p), bool); l = l * np.where(low, 1, loose); k = sstep(.56, .44, y); hip = W[:, 0].copy(); W[:, 0] -= hip * l; W[:, 7 + i] += hip * l * (1 - k); W[:, 9 + i] += hip * l * k
    return W / W.sum(1, keepdims=True)

HS = 1.1 # kafa biraz büyük: uzaktan okunsun
def figure(job):
    name, o = job; rng = np.random.default_rng(o['seed']); o['side'] = 1 if o['seed'] % 2 else -1; T = (1536, 1024); tex = np.zeros((T[1], T[0], 3)); near, far = [], []
    parts = [('body', body(o, rng), 9500, 2300, (0, 0, 1024)), ('head', head(o, rng), 6500, 1100, (1024, 0, 512)), ('handL', hand(o, rng, -1), 1300, 160, (1024, 512, 256)), ('handR', hand(o, rng, 1), 1300, 160, (1280, 512, 256))]
    for part, v, hi, lo, (ox, oy, sz) in parts:
        kind = 'hand' if part[:4] == 'hand' else part
        for lod, out in ((hi, near), (lo, far)):
            p, t, F = mesh(v, lod); nrm = grad(v, F, p)
            if lod == hi: vm, idx, uv = unwrap(p, t, sz); tex[oy:oy + sz, ox:ox + sz] = bake(o, v, F, p[vm], idx, uv, sz, kind); P, Nn, I = p[vm], nrm[vm], idx; UV = (uv * sz + [ox, oy]) / T; ref = (P.copy(), UV, Nn)
            else: # uzak ağ: yakın ağın dokusunu paylaşmak için kendi haritasını alır
                vm, idx, uv = unwrap(p, t, sz // 4); fo = {'body': (1024, 768), 'head': (1280, 768), 'handL': (1408, 768), 'handR': (1408, 832)}[part]; sq = sz // 4
                tex[fo[1]:fo[1] + sq, fo[0]:fo[0] + sq] = bake(o, v, F, p[vm], idx, uv, sq, kind); P, Nn, I = p[vm], nrm[vm], idx; UV = (uv * sq + list(fo)) / T
            if part == 'head': P = P * HS + [0, 1.672, .012]
            if kind == 'hand':
                P = P * [1, 1, -1]; Nn = Nn * [1, 1, -1]; I = I[:, ::-1] # avuç arkaya: kol öne uzanınca aşağı bakar
                s = -1 if part == 'handL' else 1; R = np.array([[np.cos(ARM), -s * np.sin(ARM), 0], [s * np.sin(ARM), np.cos(ARM), 0], [0, 0, 1]]); P = P @ R.T + SH * [s, 1, 1] + adir(s) * (UP + FO); Nn = Nn @ R.T
            W = weights(P, part, o); top = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, top, 1); w /= w.sum(1, keepdims=True); out.append((P, Nn, UV, top, w, I))
    pack = lambda L: tuple(np.concatenate([a[i] for a in L]) for i in range(5)) + (np.concatenate([a[5] + sum(len(b[0]) for b in L[:k]) for k, a in enumerate(L)]),)
    b = io.BytesIO(); Image.fromarray((np.clip(tex, 0, 1) * 255).astype(np.uint8)).save(b, 'WEBP', quality=88, method=6); return name, pack(near), pack(far), b.getvalue()

def load():
    d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'veri', 'karakterler'); out = {}
    for f in sorted(os.listdir(d)):
        if f.endswith('.json'):
            k = json.load(open(os.path.join(d, f), encoding='utf-8'))
            if 'yapim' in k: out[f[:-5]] = {**k['yapim'], 'zombie': k['tur'] == 'zombi'} # yapim'i olmayanlar var olan bir gövdenin çeşididir
    return out
FIGURES = load()

def glb(res, path):
    B, views, acc, meshes, mats, texs, imgs, nodes = bytearray(), [], [], [], [], [], [], []
    def view(b, target=None): 
        while len(B) % 4: B.append(0)
        views.append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(b), **({'target': target} if target else {})}); B.extend(b); return len(views) - 1
    def ac(a, ct, ty, tg=34962, norm=False, mm=False): acc.append({'bufferView': view(a.tobytes(), tg), 'componentType': ct, 'count': len(a) if ty != 'SCALAR' else a.size, 'type': ty, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})}); return len(acc) - 1
    for name, near, far, img in res:
        imgs.append({'bufferView': view(img), 'mimeType': 'image/webp'}); texs.append({'extensions': {'EXT_texture_webp': {'source': len(imgs) - 1}}}); mats.append({'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': len(texs) - 1}}})
        for tag, (P, Nn, UV, J, W, I) in (('yakin', near), ('uzak', far)):
            w = np.round(W * 255).astype(int); w[:, 0] += 255 - w.sum(1)
            at = {'POSITION': ac(P.astype('<f4'), 5126, 'VEC3', mm=True), 'NORMAL': ac(Nn.astype('<f4'), 5126, 'VEC3'), 'TEXCOORD_0': ac(UV.astype('<f4'), 5126, 'VEC2'), 'JOINTS_0': ac(J.astype(np.uint8), 5121, 'VEC4'), 'WEIGHTS_0': ac(w.astype(np.uint8), 5121, 'VEC4', norm=True)}
            meshes.append({'name': f'{name}_{tag}', 'primitives': [{'attributes': at, 'indices': ac(I.astype('<u4').ravel(), 5125, 'SCALAR', 34963), 'material': len(mats) - 1}]}); nodes.append({'name': f'{name}_{tag}', 'mesh': len(meshes) - 1})
    while len(B) % 4: B.append(0)
    j = json.dumps({'asset': {'version': '2.0', 'generator': 'figurler.py'}, 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'materials': mats, 'textures': texs, 'images': imgs, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(B)}]}).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B)

if __name__ == '__main__':
    pickd = sys.argv[1:] or list(FIGURES); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'models'); os.makedirs(out, exist_ok=True)
    with ProcessPoolExecutor(2) as ex: res = list(ex.map(figure, [(k, FIGURES[k]) for k in pickd]))
    path = os.path.join(out, 'figurler.glb'); glb(res, path)
    print('TAMAM', os.path.getsize(path) // 1024, 'KB', [(r[0], len(r[1][5]), len(r[2][5])) for r in res])
