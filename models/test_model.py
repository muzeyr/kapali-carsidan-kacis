# Blender -> GLB zincirini dener. Çalıştır: npm run model:test
import bpy, os

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.5))
o = bpy.context.object
o.name = "test"
b = o.modifiers.new("bevel", "BEVEL")
b.width, b.segments = 0.08, 4
m = bpy.data.materials.new("test")
m.use_nodes = True
m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.05, 0.25, 0.15, 1)
o.data.materials.append(m)
out = os.path.abspath("public/models/test.glb")
os.makedirs(os.path.dirname(out), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=out, export_apply=True)
print("TAMAM", out)
