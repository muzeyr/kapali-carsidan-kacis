# Poly Haven service_pistol bir parça takımıdır: yalnız birleşik tabancayı (gövde, sürgü, horoz, tetik) çıkarır.
# Kullanım: python gercek_tabanca.py <service_pistol.gltf> <tabanca.glb>
import sys, bpy
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=sys.argv[1]); al = []
for o in list(bpy.data.objects):
    if o.type != 'MESH': continue
    if not o.name.endswith('_a'): bpy.data.objects.remove(o); continue
    o.data.transform(o.matrix_world); o.matrix_world.identity(); al.append(o)
for o in al: o.select_set(True)
bpy.context.view_layer.objects.active = al[0]; bpy.ops.object.join(); bpy.context.object.name = 'tabanca'; bpy.ops.export_scene.gltf(filepath=sys.argv[2], export_format='GLB')
