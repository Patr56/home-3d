"""Run via blender --background --factory-startup --python-exit-code 1 --python make_blend.py"""
from pathlib import Path
import math
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.length_unit = 'METERS'
bpy.ops.import_scene.gltf(filepath=str(root / 'models/home-3d.glb'))
meshes = [obj for obj in scene.objects if obj.type=='MESH']
assert len(meshes) > 10
print('Imported meshes',len(meshes))
# GLB Y-up becomes Z-up in Blender. The local street faces +X.
scene.world = bpy.data.worlds.new('Небо')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes.get('Background')
sky.inputs[0].default_value = (.78,.86,1,1)
sky.inputs[1].default_value = .85
bpy.ops.object.light_add(type='SUN',location=(27,-25,19))
sun = bpy.context.object
sun.name = 'Солнце • условное освещение'
sun.data.energy = 3
sun.data.angle = math.radians(4)
sun.data.color = (1,.87,.70)
sun.rotation_euler = Vector((-20,12,-26)).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(43,-36,19))
cam = bpy.context.object
cam.name = 'Дом с улицы'
target = Vector((11.8,-11.2,2.1))
cam.rotation_euler = (target-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens = 60
scene.camera = cam
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.cycles.use_denoising=True
scene.render.resolution_x=1440
scene.render.resolution_y=900
scene.render.resolution_percentage=100
scene.render.filepath='//home-3d.png'
bpy.ops.object.select_all(action='DESELECT')
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active
   space.overlay.show_overlays=False
   space.shading.color_type='MATERIAL'
   space.shading.show_cavity=True
   view=space.region_3d
   view.view_location=(15,-16,0)
   view.view_rotation=cam.rotation_euler.to_quaternion()
   view.view_distance=49
bpy.ops.wm.save_as_mainfile(filepath=str(root / 'models/home-3d.blend'),compress=True)
