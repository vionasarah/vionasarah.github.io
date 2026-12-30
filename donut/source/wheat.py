"""Wheat field at first light, modelled and path-traced with Blender's Python module.

  python wheat.py --out wheat.png --size 2000 1250 --spp 28
  python wheat.py --out wheat-tall.png --size 1080 1920 --spp 28 --portrait

One unit is 10 cm. The camera sits at ear height, with one ear in focus.
"""
import argparse, math, os
import numpy as np
import bpy
from mathutils import Matrix, Vector

A = argparse.ArgumentParser(); A.add_argument('--out', required=True); A.add_argument('--size', type=int, nargs=2, default=[640, 400])
A.add_argument('--spp', type=int, default=32); A.add_argument('--count', type=int, default=9000)
A.add_argument('--portrait', action='store_true', help='the phone composition: one tall ear, centred, with room for words below'); A.add_argument('--layer', choices=['all', 'field', 'ear'], default='all', help='field: without the front ear; ear: the front ear alone, transparent'); o = A.parse_args()
TAU = math.tau
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene

class Mesh:
    def __init__(s): s.V, s.Q, s.C, s.n = [], [], [], 0
    def tube(s, path, radii, cols, na=8, flat=1., ridge=0., side=None):
        """Sweep a ring along a path; radii and cols are per path point."""
        path = np.asarray(path, float); T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
        ref = np.array(side if side is not None else [0, 1, .01], float); X = np.cross(T, ref); X /= np.linalg.norm(X, axis=1, keepdims=True) + 1e-9; Y = np.cross(T, X)
        a = np.arange(na) / na * TAU; rr = 1 + ridge * np.cos(a * 7); k = len(path)
        P = path[:, None] + (X[:, None] * (np.cos(a) * rr)[None, :, None] + Y[:, None] * (np.sin(a) * rr * flat)[None, :, None]) * np.asarray(radii)[:, None, None]
        s.V.append(P.reshape(-1, 3)); s.C.append(np.repeat(np.asarray(cols), na, 0))
        i = np.arange(k - 1)[:, None]; j = np.arange(na)[None]
        s.Q.append(np.stack([i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j], -1).reshape(-1, 4) + s.n); s.n += k * na
    def done(s, name, mat):
        m = bpy.data.meshes.new(name); m.from_pydata(np.concatenate(s.V).tolist(), [], np.concatenate(s.Q).tolist()); m.shade_smooth()
        c = np.concatenate(s.C); m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[c, np.ones(len(c))].astype('f').ravel()); m.materials.append(mat); return m

def straw():
    m = bpy.data.materials.new('straw'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    a = N.new('ShaderNodeAttribute'); a.attribute_name = 'Col'; info = N.new('ShaderNodeObjectInfo'); co = N.new('ShaderNodeTexCoord')
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 16; n.inputs['Detail'].default_value = 5
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2.4, 2.4, .35); L.new(co.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector'])
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; L.new(info.outputs['Random'], ad.inputs[0]); ad.inputs[1].default_value = .35; L.new(n.outputs[0], ad.inputs[2])
    sc = N.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; L.new(a.outputs['Color'], sc.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = 1; mr.inputs['To Min'].default_value = .68; mr.inputs['To Max'].default_value = 1.3
    L.new(ad.outputs[0], mr.inputs['Value']); L.new(mr.outputs[0], sc.inputs['Scale'])
    b = N.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = .48; L.new(sc.outputs[0], b.inputs['Base Color'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = .012; L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    tr = N.new('ShaderNodeBsdfTranslucent'); L.new(sc.outputs[0], tr.inputs['Color']); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .38
    L.new(b.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); out = N.new('ShaderNodeOutputMaterial'); L.new(mx.outputs[0], out.inputs[0]); return m
MAT = straw()
gold, husk, tip, green = map(np.array, ([.64, .43, .16], [.78, .60, .29], [.46, .25, .075], [.40, .36, .12]))

def plant(seed, fine):
    """One stalk with its ear. The ear starts at z=0 so the stalk hangs below it."""
    g = np.random.default_rng(seed); M = Mesh(); nod = g.uniform(.10, .55); H = 1.05 * g.uniform(.85, 1.12)
    ax = lambda t: np.array([nod * .5 * t * t * H, .02 * math.sin(3 * t + seed), H * t * (1 - .10 * nod * t)])
    z = np.linspace(-8, 0, 14); M.tube([[-.03 * k * .2, 0, k] for k in z], np.linspace(.034, .017, 14), [green * .6 + gold * .5] * 14, 8 if fine else 5)
    M.tube([ax(t) for t in np.linspace(0, 1, 12)], np.linspace(.022, .008, 12), [gold] * 12, 6)
    n = 21; na, nl = (18, 20) if fine else (7, 7)
    for i in range(n):
        t = i / (n - 1) * .95; p = ax(t); T = ax(t + .02) - ax(t - .02); T /= np.linalg.norm(T); sd = 1 if i % 2 else -1
        size = (.72 + .5 * math.sin(math.pi * min(1, t * .95 + .16))) * g.uniform(.92, 1.06)
        for f in ((-1, 0, 1) if i < n - 1 else (0,)):
            out = np.array([sd * (.36 if f == 0 else .27), f * .33, 0]); d = T + out * (1 - .35 * t) + g.normal(size=3) * .03; d /= np.linalg.norm(d)
            b = p + np.array([sd * .022, f * .034, 0]); L = .215 * size * (1.06 if f == 0 else 1); q = np.linspace(0, 1, nl)
            bend = T * .05; path = [b + d * L * k + bend * k * k * L * 2 for k in q]
            rad = .050 * size * np.sin(math.pi * np.clip(q * .93 + .07, 0, 1) ** .72) ** .8 + .002
            M.tube(path, rad, [husk * (1 - k) + (gold if k < .8 else tip) * k for k in q], na, flat=.78, ridge=.045 if fine else 0, side=[0, 1, 0] if f == 0 else [1, 0, .01])
            if f == 0 or g.random() < .75:   # the awn, the long bristle that catches the light
                aL = g.uniform(.75, 1.15) * (1.05 - .25 * t); q = np.linspace(0, 1, 12 if fine else 5); dd = d * .7 + T * .5; dd /= np.linalg.norm(dd); cv = out * g.uniform(.0, .28) + g.normal(size=3) * .04
                M.tube([path[-1] - d * .012 + dd * aL * k + cv * aL * k * k for k in q], .0062 * (1 - q * .85), [husk * 1.05] * len(q), 5 if fine else 3)
    if g.random() < .8:                      # a dry leaf blade
        q = np.linspace(0, 1, 16); a = g.uniform(0, TAU); L = g.uniform(2, 3.4); z0 = g.uniform(-3.6, -1.6)
        M.tube([[math.cos(a) * L * .55 * k, math.sin(a) * L * .55 * k, z0 + L * (.75 * k - .95 * k * k)] for k in q], .075 * np.sin(math.pi * np.clip(q * .9 + .1, 0, 1)) ** .7 + .003, [green * (1 - k) + gold * k for k in q], 6, flat=.08)
    return M.done('wheat%d' % seed, MAT)

heroes = [plant(i, True) for i in (3, 5, 8)]; crowd = [plant(20 + i, False) for i in range(9)]
def put(m, x, y, z, rz, k=1., tilt=(0, 0)):
    ob = bpy.data.objects.new('w', m); S.collection.objects.link(ob)
    ob.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(tilt[0], 4, 'X') @ Matrix.Rotation(tilt[1], 4, 'Y') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(k, 4)
rng = np.random.default_rng(4)
if o.layer != 'field': put(heroes[0], .82, 0, 7.72, .25, 1.12, (0, .10))
put(heroes[1], 1.72, .85, 7.42, 2.6, 1.05, (.04, -.07)); put(heroes[2], .10, 1.5, 7.30, 1.1, 1.0, (0, .06))
put(heroes[1], 2.35, -.35, 7.0, .8, 1.05, (0, .1))
if o.layer == 'ear':
    for ob in list(S.collection.objects)[1:]: bpy.data.objects.remove(ob)
    o.count = 0; S.render.film_transparent = True
CAM = Vector((0, -7.2, 8.15)); far = 150
i = 0
while i < o.count:
    y = 2.2 + (far - 2.2) * rng.random() ** 2.1; half = (y + 7.2) * .42 + 1; x = rng.uniform(-half, half)
    lift = .32 * math.sin(x * .11 + y * .05) + .010 * y                       # the ground rolls gently
    put(crowd[rng.integers(9)], x, y, 6.55 + rng.normal() * .28 + lift - (.5 if y < 7 and x < .3 else 0), rng.uniform(0, TAU), rng.uniform(.92, 1.15), (rng.normal() * .07, rng.normal() * .07 + .07)); i += 1

bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 600, 7.7)); far_ob = bpy.context.object; far_ob.hide_render = o.layer == 'ear'; far_ob.scale = (2400, 1060, 1); far_ob.rotation_euler.x = .002
def flat(name, col, scale):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .9; b.inputs['Specular IOR Level'].default_value = .1
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 10; r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65
    r.color_ramp.elements[0].color = (*[c * .6 for c in col], 1); r.color_ramp.elements[1].color = (*col, 1); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color']); return m
far_ob.data.materials.append(flat('field', (.66, .46, .19), 60))
def ridge(y, h, col, seed):                   # hazy tree lines
    g = np.random.default_rng(seed); x = np.linspace(-700, 700, 900); e = sum(g.uniform(.3, 1) / k ** .8 * np.sin(x * .006 * k + g.uniform(0, 7)) for k in range(1, 60)); e = 7.5 + h * (1 + .28 * e)
    V = [(a, y, 0) for a in x] + [(a, y, b) for a, b in zip(x, e)]; n = len(x); m = bpy.data.meshes.new('r'); m.from_pydata(V, [], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)])
    t = bpy.data.materials.new('r'); t.use_nodes = True; N, L = t.node_tree.nodes, t.node_tree.links; N.clear(); em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (*col, 1); out = N.new('ShaderNodeOutputMaterial'); L.new(em.outputs[0], out.inputs[0]); m.materials.append(t)
    S.collection.objects.link(bpy.data.objects.new('r', m))
if o.layer != 'ear': ridge(1000, 52, (.62, .36, .17), 2); ridge(640, 24, (.30, .165, .070), 5)

W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; N, L = W.node_tree.nodes, W.node_tree.links; bg = next(n for n in N if n.type == 'BACKGROUND')
tc = N.new('ShaderNodeTexCoord'); se = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], se.inputs[0]); r = N.new('ShaderNodeValToRGB'); L.new(se.outputs['Z'], r.inputs[0]); L.new(r.outputs[0], bg.inputs[0])
e = r.color_ramp.elements; e[0].position = 0; e[0].color = (1.0, .60, .27, 1); e[1].position = .75; e[1].color = (.26, .33, .42, 1); k = e.new(.10); k.color = (1.0, .78, .50, 1); k = e.new(.30); k.color = (.74, .66, .56, 1); bg.inputs[1].default_value = .95
def sun(el, az, power, col, ang):
    d = bpy.data.lights.new('s', 'SUN'); d.energy = power; d.color = col; d.angle = math.radians(ang); ob = bpy.data.objects.new('s', d); S.collection.objects.link(ob)
    v = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el))); ob.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
sun(math.radians(15), math.radians(-34), 11, (1, .74, .44), 1.2)     # low sun behind the field
sun(math.radians(40), math.radians(150), .55, (1, .86, .7), 40)       # sky fill from the camera side

cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; co.location = CAM
co.rotation_euler = (Vector((0, 0, 8.16)) - CAM).to_track_quat('-Z', 'Y').to_euler(); cam.lens = 62; cam.clip_end = 5000
cam.dof.use_dof = True; cam.dof.focus_distance = 7.25; cam.dof.aperture_fstop = .26
if o.portrait:
    # closer and lower, so the whole ear and its awns stand against the sky
    co.location = (.74, -6.6, 8.0); co.rotation_euler = (Vector((1.0, 0, 7.92)) - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.lens = 68; cam.dof.focus_distance = 6.65
if o.layer == 'ear':       # 300 more pixels of sky above, so the bristles are whole; the bottom edge stays put
    big = max(o.size); o.size[1] += 300; now = max(o.size); cam.lens *= big / now; cam.shift_y = 150 / now
S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = o.spp; c.use_denoising = True; c.adaptive_threshold = .04; c.max_bounces = 6; c.sample_clamp_indirect = 5; c.sample_clamp_direct = 12; c.caustics_reflective = c.caustics_refractive = False
S.render.resolution_x, S.render.resolution_y = o.size; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .6
S.render.filepath = os.path.abspath(o.out); bpy.ops.render.render(write_still=True)
