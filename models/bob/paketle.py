"""Bob betiklerini (models/bob/*.pipe) oyunun okuduğu tek dosyaya çevirir. Kullanım: BOB=/yol/bob python3 models/bob/paketle.py
Bob 2.0: https://github.com/Bndrwe/bob (MIT). Her eşya tek ağ olur; renk, metal, pürüz ve malzeme türü köşelere yazılır."""
import glob, json, os, struct, subprocess, sys, tempfile
import numpy as np
BURA = os.path.dirname(os.path.abspath(__file__)); CIK = os.path.join(BURA, '../../public/gercek/esya'); BOB = os.environ.get('BOB', 'bob')
TUR = {'boya': 0, 'tas': 1, 'ahsap': 2, 'kumas': 3}
def tur(ad):
    if any(k in ad for k in ('wood', 'bark')): return TUR['ahsap']
    if any(k in ad for k in ('concrete', 'limestone', 'marble', 'brick')): return TUR['tas']
    if any(k in ad for k in ('fabric', 'paper', 'bread', 'leaf', 'plastic', 'rubber', 'dark', 'lens', 'lampglass', 'water')): return TUR['kumas']
    return TUR['boya']
def oku(yol):
    b = open(yol, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); ham = b[28 + n:]
    def al(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: 'f4', 5125: 'u4', 5123: 'u2', 5121: 'u1', 5120: 'i1', 5122: 'i2'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride')
        if s and s != k * np.dtype(t).itemsize: return np.stack([np.frombuffer(ham, t, k, o + q * s) for q in range(a['count'])])
        return np.frombuffer(ham, t, a['count'] * k, o).reshape(a['count'], k)
    return j, al, ham
def matris(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    M = np.eye(4); x, y, z, w = n.get('rotation', [0, 0, 0, 1]); R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]); M[:3, :3] = R * np.array(n.get('scale', [1, 1, 1])); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
def seyrelt(p, ix, say):
    """Ağaçta yalnız en iri dalları bırakır."""
    a = np.round(p, 4); _, kim = np.unique(a, axis=0, return_inverse=True); kim = kim.ravel(); ata = np.arange(kim.max() + 1)
    def bul(i):
        while ata[i] != i: ata[i] = ata[ata[i]]; i = ata[i]
        return i
    for t in kim[ix.reshape(-1, 3)]:
        x, y, z = bul(t[0]), bul(t[1]), bul(t[2]); ata[y] = x; ata[bul(z)] = x
    kok = np.array([bul(i) for i in kim[ix.reshape(-1, 3)[:, 0]]]); u, c = np.unique(kok, return_inverse=True); boy = np.zeros(len(u))
    T = ix.reshape(-1, 3); al = np.linalg.norm(np.cross(p[T[:, 1]] - p[T[:, 0]], p[T[:, 2]] - p[T[:, 0]]), axis=1); np.add.at(boy, c, al); return T[np.isin(c, np.argsort(-boy)[:say])].ravel()
def birlestir(yol, yalniz=None, atla=()):
    j, al, _ = oku(yol); P, N, C, M, I = [], [], [], [], []; k = 0
    for n in j['nodes']:
        if 'mesh' not in n or any(n['name'].startswith(a) for a in atla) or yalniz and n['name'] != yalniz: continue
        m = np.eye(4) if yalniz else matris(n)
        for pr in j['meshes'][n['mesh']]['primitives']:
            p = al(pr['attributes']['POSITION']).astype(float); nr = al(pr['attributes']['NORMAL']).astype(float)
            for w, h in zip(j['meshes'][n['mesh']].get('weights', []), pr.get('targets', [])): p = p + w * al(h['POSITION']); nr = nr + w * al(h['NORMAL']) if 'NORMAL' in h else nr  # serilmiş kumaş
            ix = al(pr['indices']).ravel().astype(int); mt = j['materials'][pr['material']] if 'material' in pr else {'name': 'paint'}; q = mt.get('pbrMetallicRoughness', {}); t = tur(mt['name']); metal = q.get('metallicFactor', 0) * (.7 if t == 0 else 1)
            p = p @ m[:3, :3].T + m[:3, 3]; nr = nr @ np.linalg.inv(m[:3, :3]); nr /= np.linalg.norm(nr, axis=1, keepdims=True) + 1e-9
            P.append(p); N.append(nr); I.append(ix + k); k += len(p); C.append(np.tile(np.r_[np.array(q.get('baseColorFactor', [1, 1, 1, 1])[:3]), 1], (len(p), 1))); M.append(np.tile([metal, q.get('roughnessFactor', .8), t / 4, 1], (len(p), 1)))
    return np.concatenate(P), np.concatenate(N), np.concatenate(C), np.concatenate(M), np.concatenate(I)
class Glb:
    def __init__(s): s.b = b''; s.j = {'asset': {'version': '2.0', 'generator': 'Bob 2.0 + paketle.py'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'materials': [{'name': 'bob', 'pbrMetallicRoughness': {}}]}
    def acc(s, d, tip, hedef=34962, norm=False):
        d = np.ascontiguousarray(d); s.b += b'\0' * (-len(s.b) % 4); v = {'buffer': 0, 'byteOffset': len(s.b), 'byteLength': d.nbytes, 'target': hedef}; 
        if hedef == 34962: v['byteStride'] = d.nbytes // len(d)
        s.j['bufferViews'].append(v); s.b += d.tobytes(); a = {'bufferView': len(s.j['bufferViews']) - 1, 'componentType': {'float32': 5126, 'uint16': 5123, 'uint32': 5125, 'int8': 5120, 'uint8': 5121}[str(d.dtype)], 'count': len(d), 'type': tip}
        if norm: a['normalized'] = True
        if tip == 'VEC3' and str(d.dtype) == 'float32': a['min'] = d.min(0).tolist(); a['max'] = d.max(0).tolist()
        s.j['accessors'].append(a); return len(s.j['accessors']) - 1
    def ag(s, ad, p, n, c, m, i):
        i8 = np.zeros((len(n), 4), 'i1'); i8[:, :3] = np.round(n * 127); at = {'POSITION': s.acc(p.astype('f4'), 'VEC3'), 'NORMAL': s.acc(i8, 'VEC3', norm=True), 'COLOR_0': s.acc(np.round(np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype('u1'), 'VEC4', norm=True), '_MR': s.acc(np.round(np.clip(m, 0, 1) * 255).astype('u1'), 'VEC4', norm=True)}
        s.j['meshes'].append({'name': ad, 'primitives': [{'attributes': at, 'indices': s.acc(i.astype('u2' if len(p) < 65536 else 'u4').reshape(-1, 1), 'SCALAR', 34963), 'material': 0}]}); s.j['nodes'].append({'name': ad, 'mesh': len(s.j['meshes']) - 1}); s.j['scenes'][0]['nodes'].append(len(s.j['nodes']) - 1); print(f'{ad:8} {len(i) // 3:6} üçgen, boy {np.round(p.max(0) - p.min(0), 2)}')
    def yaz(s, yol):
        s.b += b'\0' * (-len(s.b) % 4); s.j['buffers'] = [{'byteLength': len(s.b)}]; h = json.dumps(s.j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(yol, 'wb').write(b'glTF' + struct.pack('<II', 2, 28 + len(h) + len(s.b)) + struct.pack('<I', len(h)) + b'JSON' + h + struct.pack('<I', len(s.b)) + b'BIN\0' + s.b); print(yol, os.path.getsize(yol) // 1024, 'KB')
def temiz(n, *d):
    """Kullanılmayan köşeleri atar."""
    i = d[-1]; u, y = np.unique(i, return_inverse=True); return [q[u] for q in d[:-1]] + [y.ravel()]
def main():
    g = Glb(); T = tempfile.mkdtemp()
    for f in sorted(glob.glob(BURA + '/*.pipe')):
        ad = os.path.basename(f)[:-5]; cik = f'{T}/{ad}.glb'; r = subprocess.run([BOB, 'eval', '-q', '--scene', '--out', cik, f], capture_output=True, text=True)
        if r.returncode: sys.exit(f'{ad}: {r.stdout}{r.stderr}')
        if ad == 'duvar':
            g.ag('blok', *birlestir(cik, 'blok_0')); j, al, _ = oku(cik); A = j['animations'][0]; B = [n['name'] for n in j['nodes']]; K = 81; F = 75; yer = np.zeros((F, K, 3)); don = np.zeros((F, K, 4)); don[..., 3] = 1
            for i, n in enumerate(j['nodes']):
                if n['name'].startswith('blok_'): k = int(n['name'][5:]); M = matris(n); yer[:, k] = M[:3, 3]; don[:, k] = n.get('rotation', [0, 0, 0, 1])
            for c in A['channels']:
                ad2 = B[c['target']['node']]; s = A['samplers'][c['sampler']]
                if not ad2.startswith('blok_'): continue
                k = int(ad2[5:]); t = al(s['input']).ravel(); v = al(s['output']).astype(float); ix = np.clip(np.searchsorted(t, np.arange(F) / 30 - 1e-4), 0, len(t) - 1); yol = c['target']['path']
                if yol == 'translation': yer[:, k] = v[ix]
                elif yol == 'rotation': don[:, k] = v[ix]
            o = np.concatenate([np.round(yer * 1000), np.round(don * 32767)], 2).astype('<i2'); open(CIK + '/duvar.bin', 'wb').write(struct.pack('<HH', F, K) + o.tobytes()); print('duvar.bin', o.nbytes // 1024, 'KB, son kare en yüksek', yer[-1, :, 1].max().round(2)); continue
        if ad == 'cam':
            p, n, c, m, i = birlestir(cik, 'govde'); i = seyrelt(p, i, 150); g.ag('camgovde', *temiz(0, p, n, c, m, i)); j, al, ham = oku(cik); im = j['images'][0]; v = j['bufferViews'][im['bufferView']]; open(T + '/igne.png', 'wb').write(ham[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])
            pr = next(q for q in j['meshes'] if q['name'].startswith('leaves'))['primitives'][0]; a = pr['attributes']; L = Glb(); L.j['materials'] = [{'name': 'igne'}]; at = {'POSITION': L.acc(al(a['POSITION']).astype('f4'), 'VEC3'), 'NORMAL': L.acc(np.c_[np.round(al(a['NORMAL']) * 127), np.zeros(len(al(a['NORMAL'])))].astype('i1'), 'VEC3', norm=True), 'TEXCOORD_0': L.acc(al(a['TEXCOORD_0']).astype('f4'), 'VEC2')}
            ix = al(pr['indices']).ravel(); L.j['meshes'] = [{'name': 'igne', 'primitives': [{'attributes': at, 'indices': L.acc(ix.astype('u2').reshape(-1, 1), 'SCALAR', 34963), 'material': 0}]}]; L.j['nodes'] = [{'name': 'igne', 'mesh': 0}]; L.j['scenes'][0]['nodes'] = [0]; L.yaz(CIK + '/igne.glb'); print('iğne', len(ix) // 3)
            from PIL import Image
            q = Image.open(T + '/igne.png').convert('RGBA'); print(q.size); q.thumbnail((512, 512)); q.save(BURA + '/../../public/gercek/doku/igne_renk.webp', quality=82); continue
        g.ag(ad, *birlestir(cik))
    g.yaz(CIK + '/sokak.glb')
if __name__ == '__main__': main()
