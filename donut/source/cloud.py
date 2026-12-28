"""One cumulus cloud as a transparent picture: python cloud.py --seed 1 --out cloud.png
A real volume: overlapping balls give the body, layered noise tears its edge, a low sun lights it."""
import argparse, math, os
import numpy as np, bpy
from mathutils import Vector
A = argparse.ArgumentParser(); A.add_argument('--seed', type=int, default=1); A.add_argument('--out', required=True); A.add_argument('--size', type=int, nargs=2, default=[1400, 760]); A.add_argument('--spp', type=int, default=48); A.add_argument('--wisp', action='store_true')
o = A.parse_args(); q = np.random.default_rng(o.seed)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
bpy.ops.mesh.primitive_cube_add(size=1); B = bpy.context.object; B.scale = (9, 4, 4.6); bpy.ops.object.transform_apply(scale=True)
m = bpy.data.materials.new('cloud'); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; N.clear()
out = N.new('ShaderNodeOutputMaterial'); vol = N.new('ShaderNodeVolumePrincipled'); L.new(vol.outputs[0], out.inputs['Volume'])
vol.inputs['Color'].default_value = (.985, .985, .99, 1); vol.inputs['Anisotropy'].default_value = .35
co = N.new('ShaderNodeTexCoord').outputs['Object']
def math_(op, a, b=None, c=None):
    n = N.new('ShaderNodeMath'); n.operation = op
    for i, x in enumerate((a, b, c)):
        if x is None: continue
        if isinstance(x, (int, float)): n.inputs[i].default_value = x
        else: L.new(x, n.inputs[i])
    return n.outputs[0]
body = None; balls = []
n = 9 if o.wisp else 15
for i in range(n):      # a flat base with towers above it
    x = q.uniform(-2.9, 2.9); k = 1 - (abs(x) / 3.4) ** 1.6; r = (q.uniform(.45, .80) if o.wisp else q.uniform(.6, 1.05)) * (.55 + .55 * k); z = -1.0 + r * .55 + (0 if o.wisp else q.uniform(0, 1.5) * k); y = q.uniform(-.6, .6)
    balls.append((x, y, z, r))
for x, y, z, r in balls:
    d = N.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; L.new(co, d.inputs[0]); d.inputs[1].default_value = (x, y, z)
    s = math_('SUBTRACT', r, d.outputs['Value']); body = s if body is None else math_('SMOOTH_MAX', body, s, .25)
def noise(scale, detail):
    e = N.new('ShaderNodeTexNoise'); e.inputs['Scale'].default_value = scale; e.inputs['Detail'].default_value = detail; e.inputs['Roughness'].default_value = .62; L.new(co, e.inputs['Vector']); return math_('SUBTRACT', e.outputs[0], .5)
body = math_('ADD', body, math_('MULTIPLY', noise(1.5, 9), 1.5 if o.wisp else 1.25)); body = math_('ADD', body, math_('MULTIPLY', noise(4.2, 7), .62))
sep = N.new('ShaderNodeSeparateXYZ'); L.new(co, sep.inputs[0]); body = math_('SUBTRACT', body, math_('MULTIPLY', math_('MAXIMUM', math_('SUBTRACT', -.95, sep.outputs[2]), 0), 1.6))
r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs['From Min'].default_value = 0; r.inputs['From Max'].default_value = .42 if o.wisp else .30; r.inputs['To Max'].default_value = 3.2 if o.wisp else 14; L.new(body, r.inputs['Value']); L.new(r.outputs[0], vol.inputs['Density'])
B.data.materials.append(m)
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 15; sun.angle = .05; sun.color = (1, .84, .68); so = bpy.data.objects.new('s', sun); S.collection.objects.link(so); so.rotation_euler = Vector((.80, .42, -.62)).to_track_quat('-Z', 'Y').to_euler()
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; bg = next(n for n in W.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.80, .82, 1, 1); bg.inputs[1].default_value = 1.25
cam = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', cam); S.collection.objects.link(c); S.camera = c; c.location = (0, -17, -.6); c.rotation_euler = (Vector((0, 0, .1)) - c.location).to_track_quat('-Z', 'Y').to_euler(); cam.lens = 66
S.render.engine = 'CYCLES'; y = S.cycles; y.device = 'CPU'; y.samples = o.spp; y.use_denoising = True; y.volume_bounces = 9; y.max_bounces = 10
for k, v in (('volume_step_rate', 2.0), ('volume_max_steps', 256)):
    if hasattr(y, k): setattr(y, k, v)
S.render.film_transparent = True; S.render.resolution_x, S.render.resolution_y = o.size; S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .75
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = os.path.abspath(o.out); bpy.ops.render.render(write_still=True)
