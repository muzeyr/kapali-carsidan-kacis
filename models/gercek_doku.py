"""Poly Haven (CC0) doku, gökyüzü ve eşyalarını indirir. Kullanım: python gercek_doku.py <indirme klasörü> <public/gercek>"""
import sys, os, json, io, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
IND, CIK = sys.argv[1], sys.argv[2]
DOKU = ['large_grey_tiles', 'square_cobblestone', 'painted_plaster_wall', 'white_plaster_02', 'marble_01', 'rectangular_facade_tiles', 'painted_metal_shutter', 'rusted_shutter', 'clay_roof_tiles_02', 'red_brick_03', 'wood_shutter', 'sandstone_blocks_08']
ESYA = ['exterior_aircon_unit', 'street_lamp_01', 'metal_trash_can', 'planter_box_01', 'trashbag', 'cardboard_box_01', 'plastic_monobloc_chair_01', 'round_wooden_table_02', 'utility_box_01', 'plastic_crate_02', 'wooden_crate_01']
SILAH = ['machete', 'hatchet', 'baseball_bat', 'service_pistol']
ICMEKAN = ['tea_set_01', 'hanging_industrial_lamp', 'bananas', 'food_apple_01', 'lemon', 'food_pomegranate_01', 'yellow_onion', 'wine_bottles_01', 'GothicCabinet_01', 'vintage_suitcase', 'ArmChair_01', 'CashRegister_01', 'vintage_cabinet_01', 'painted_wooden_chair_01', 'chinese_cabinet', 'wicker_basket_01', 'potted_plant_01']
def al(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'bursa3d'}), timeout=90).read()
def doku(a):
    f = json.loads(al('https://api.polyhaven.com/files/' + a)); o = json.loads(al('https://api.polyhaven.com/info/' + a)); os.makedirs(CIK + '/doku', exist_ok=True)
    for k, e, q in (('Diffuse', 'renk', 82), ('nor_gl', 'normal', 84), ('arm', 'arm', 76)): Image.open(io.BytesIO(al(f[k]['1k']['jpg']['url']))).convert('RGB').save(f'{CIK}/doku/{a}_{e}.webp', quality=q)
    return a, [round(x / 1000, 2) for x in o.get('dimensions', [2000, 2000])[:2]]
def esya(a):
    g = json.loads(al('https://api.polyhaven.com/files/' + a))['gltf']['1k']['gltf']; d = f'{IND}/{a}'; os.makedirs(d, exist_ok=True); open(f'{d}/{a}.gltf', 'wb').write(al(g['url']))
    for y, v in g['include'].items(): os.makedirs(os.path.dirname(f'{d}/{y}'), exist_ok=True); open(f'{d}/{y}', 'wb').write(al(v['url']))
    return a
with ThreadPoolExecutor(6) as p:
    print(dict(p.map(doku, DOKU))); print(len(list(p.map(esya, ESYA + SILAH + ICMEKAN))), 'eşya')
open(CIK + '/gok.hdr', 'wb').write(al('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kloofendal_48d_partly_cloudy_puresky_1k.hdr'))
j = json.loads(al('https://api.polyhaven.com/files/kloofendal_48d_partly_cloudy_puresky'))['tonemapped']['url']; Image.MAX_IMAGE_PIXELS = None
m = Image.open(io.BytesIO(al(j))).convert('RGB').resize((4096, 2048), Image.LANCZOS); m.crop((0, 0, 4096, 1100)).save(CIK + '/gok.webp', quality=84); print('gök', m.size)
