# Akşam gökyüzü: Poly Haven belfast_sunset_puresky (CC0). Kullanım: python gercek_gok.py public/gercek
import io, json, sys, urllib.request
from PIL import Image
CIK, AD = sys.argv[1], 'belfast_sunset_puresky'; al = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})).read()
open(CIK + '/gok-aksam.hdr', 'wb').write(al(f'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/{AD}_1k.hdr')); Image.MAX_IMAGE_PIXELS = None
m = Image.open(io.BytesIO(al(json.loads(al(f'https://api.polyhaven.com/files/{AD}'))['tonemapped']['url']))).convert('RGB').resize((4096, 2048), Image.LANCZOS); m.crop((0, 0, 4096, 1100)).save(CIK + '/gok-aksam.webp', quality=86); print('gök', m.size)
