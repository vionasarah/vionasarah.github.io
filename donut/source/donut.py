"""Halm donut, modelled and path-traced with Blender's Python module (pip install bpy numpy).

  python donut.py --flavour chocolate --out hero.png --size 1400 1200 --spp 96
  python donut.py --flavour chocolate --out frames/ --size 1200 1000 --frames 0 60 --total 60

One unit is about 4 cm. The transparent background keeps the contact shadow, so the
picture can sit on any light page colour.
"""
import argparse, math, os, sys
import numpy as np
import bpy
from mathutils import Matrix, Vector

A = argparse.ArgumentParser()
A.add_argument('--flavour', default='chocolate')
A.add_argument('--out', required=True)
A.add_argument('--size', type=int, nargs=2, default=[700, 600])
A.add_argument('--spp', type=int, default=48)
A.add_argument('--cam', default='hero', choices=['hero', 'top', 'macro', 'over', 'drip'])
A.add_argument('--angle', type=float, default=0)
A.add_argument('--frames', type=int, nargs=2)
A.add_argument('--total', type=int, default=60)
A.add_argument('--topping', default='chopped', choices=['slices', 'berry', 'pistachio', 'almond', 'white', 'dark', 'chopped'], help='what covers the drip donut')
A.add_argument('--even', action='store_true', help='toppings all round, for quarters that can be mixed')
A.add_argument('--bare', action='store_true', help='no glaze yet')
A.add_argument('--plain', action='store_true', help='glaze only')
A.add_argument('--only-toppings', action='store_true', help='toppings alone, to lay over another glaze')
A.add_argument('--still', action='store_true', help='drip view: nothing in the air, for layers that will be animated')
A.add_argument('--film', type=int, nargs='+', help='drip view: these frames of the pour, 20 a second, as OUT/000.png; the picture is 3/8 taller upwards')
A.add_argument('--cap', action='store_true', help='drip view: a ball of the cream in the same light, which the page uses to shade its drips; prints where the lips are')
A.add_argument('--bite', action='store_true', help='one bite taken out of the upper right')
A.add_argument('--glb', action='store_true', help='export the model instead of rendering')
o = A.parse_args()
TAU = math.tau

# glaze colour (linear), roughness, coat, subsurface, thickness, toppings [(kind, count, spread)]
FLAVOURS = {
 'chocolate':  dict(c=(.021, .0062, .0026), r=.21, coat=.35, sss=0,  t=.052, top=[('pistachio', 900, 'crescent'), ('dust', 1500, 'crescent'), ('gold', 9, 'crescent')]),
 'strawberry': dict(c=(.50, .072, .082),    r=.19, coat=.6, sss=.25, t=.050, top=[('berry', 420, 'crescent'), ('berrydust', 900, 'crescent')]),
 'matcha':     dict(c=(.175, .225, .050),   r=.34, coat=.15, sss=.25, t=.054, top=[('matcha', 1500, 'crescent')]),
 'vanilla':    dict(c=(.80, .66, .43),      r=.20, coat=.5, sss=.35, t=.052, top=[('seed', 520, 'all')]),
 'pistachio':  dict(c=(.46, .47, .17),      r=.26, coat=.35, sss=.25, t=.050, top=[('pistachio', 2600, 'all'), ('dust', 2500, 'all')]),
 'almond':     dict(c=(.40, .165, .045),    r=.17, coat=.7, sss=.2, t=.050, top=[('almond', 120, 'all'), ('sugar', 160, 'all')]),
}
FLAVOURS['drip'] = dict(c=(.80, .15, .235), r=.10, coat=1, sss=.2, t=.080, top={
    'chopped': [('chopped', 430, 'all'), ('pistachio', 330, 'all'), ('dust', 900, 'all')],
    'slices': [('slice', 30, 'all'), ('white', 420, 'all'), ('berrydust', 700, 'all')], 'berry': [('berry', 1900, 'all'), ('white', 300, 'all'), ('berrydust', 2600, 'all')],
    'white': [('white', 1500, 'all'), ('whitedust', 900, 'all')], 'dark': [('dark', 1500, 'all'), ('darkdust', 1500, 'all')],
    'pistachio': [('pistachio', 1900, 'all'), ('dust', 2600, 'all'), ('berry', 160, 'all')], 'almond': [('almond', 150, 'all'), ('white', 160, 'all'), ('berrydust', 500, 'all')]}[o.topping])
F = FLAVOURS[o.flavour]
if o.even: F['top'] = [(k, int(n * 1.7) if w == 'crescent' else n, 'all') for k, n, w in F['top'] if k != 'gold']
if o.plain or o.bare: F['top'] = []
DRIP = o.cam == 'drip'
TILT = Matrix.Rotation(math.radians(-9), 4, 'Y') @ Matrix.Rotation(math.radians(52), 4, 'X') if DRIP else Matrix.Identity(4)

# ---------------------------------------------------------------- shape
def waves(seed, n, ku, kv, falloff=1.):
    g = np.random.default_rng(seed); k = g.integers(-ku, ku + 1, n); m = g.integers(-kv, kv + 1, n)
    p = g.uniform(0, TAU, n); a = 1 / (1 + np.hypot(k, m)) ** falloff; a[(k == 0) & (m == 0)] = 0; a /= np.sqrt((a ** 2).sum())
    return lambda u, v: sum(a[i] * np.cos(k[i] * u + m[i] * v + p[i]) for i in range(n))
puff, dimple = waves(3, 14, 4, 2), waves(8, 60, 22, 9, .7)
hole = waves(5, 6, 4, 0)

def dough(u, v):
    s, c = np.sin(v), np.cos(v)
    sq = lambda x, p: np.sign(x) * np.abs(x) ** p
    r = 1.02 + .018 * hole(u, 0 * u)
    a = .59 * (1 + .026 * puff(u, v)); b = np.where(s > 0, .45, .38) * (1 + .03 * puff(u + 1, v))
    waist = 1 - .035 * np.exp(-((((v + .1 + math.pi) % TAU) - math.pi) / .16) ** 2)   # the pale proof line sits slightly in
    rad = r + a * waist * sq(c, .93) + .0035 * dimple(u, v); z = b * sq(s, .92) + .0035 * dimple(u, v) * s
    return np.stack([rad * np.cos(u), rad * np.sin(u), z], -1)

def normal(u, v, f=dough, e=1e-3):
    n = np.cross(f(u + e, v) - f(u - e, v), f(u, v + e) - f(u, v - e)); return n / np.linalg.norm(n, axis=-1, keepdims=True)

drip1, drip2 = waves(21, 9, 9, 0, .5), waves(33, 9, 7, 0, .6)
def edges(u):
    z = 0 * u; d = drip1(u, z)
    lo, hi = .30 - .20 * d - .16 * np.clip(d, 0, None) ** 2, math.pi - .20 + .13 * drip2(u, z)
    if DRIP:      # generous: it runs over the near edge until hardly any crust shows, and down the wall of the hole
        near = np.exp(-(((u - 4.71 + math.pi) % TAU - math.pi) / 1.15) ** 4); wall = np.exp(-(((u - 1.5 + math.pi) % TAU - math.pi) / .95) ** 4)
        lo = lo * (1 - near) + near * (-.34 - .10 * d); hi = hi + wall * .34
    return lo, hi
level = waves(44, 10, 5, 3)
def glaze(u, s, lift=0.):
    lo, hi = edges(u); v = lo + (hi - lo) * s; q = np.abs(2 * s - 1)
    h = F['t'] * (1 - q ** 14) ** .5 * (1 + .10 * level(u, v)) + .012 * np.exp(-((s - .045) / .04) ** 2) * (s > 0)
    h = h * np.clip(s / .012, 0, 1) ** .5 * np.clip((1 - s) / .012, 0, 1) ** .5
    return dough(u, v) + normal(u, v) * (h - .006 + lift)[..., None]

def grid(name, P, closed_v):
    nu, nv = P.shape[:2]; i = np.arange(nu)[:, None]; j = np.arange(nv if closed_v else nv - 1)[None]
    q = np.stack([i * nv + j, (i + 1) % nu * nv + j, (i + 1) % nu * nv + (j + 1) % nv, i * nv + (j + 1) % nv], -1).reshape(-1, 4)
    m = bpy.data.meshes.new(name); m.from_pydata(P.reshape(-1, 3).tolist(), [], q.tolist()); m.shade_smooth()
    ob = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(ob); return ob

# ---------------------------------------------------------------- materials
def material(name, base, rough, coat=0., sss=0., bump=None, metal=0., spec=.5, attr=None, vary=None, crad=(1, .45, .2), sscale=.06, trans=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); I = b.inputs
    I['Base Color'].default_value = (*base, 1); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal
    I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .05; I['Specular IOR Level'].default_value = spec
    I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = crad; I['Subsurface Scale'].default_value = sscale
    I['Transmission Weight'].default_value = trans
    co = N.new('ShaderNodeTexCoord').outputs['Object']; col = None
    if attr:
        a = N.new('ShaderNodeAttribute'); a.attribute_name = attr; col = a.outputs['Color']
    if vary:   # (scale, dark multiplier, light multiplier)
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = vary[0]; n.inputs['Detail'].default_value = 8; L.new(co, n.inputs['Vector'])
        r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7
        r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = vary[1:]; L.new(n.outputs['Fac'], r.inputs['Value'])
        x = N.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs[0].default_value = base
        if col: L.new(col, x.inputs[0])
        L.new(r.outputs['Result'], x.inputs['Scale']); col = x.outputs['Vector']
    if col: L.new(col, I['Base Color'])
    prev = None
    for kind, scale, dist in bump or []:
        n = N.new('ShaderNodeTexVoronoi' if kind == 'v' else 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; L.new(co, n.inputs['Vector'])
        if kind == 'n': n.inputs['Detail'].default_value = 6
        p = N.new('ShaderNodeBump'); p.inputs['Distance'].default_value = dist; p.inputs['Strength'].default_value = 1
        L.new(n.outputs[0], p.inputs['Height'])
        if prev: L.new(prev, p.inputs['Normal'])
        prev = p.outputs['Normal']
    if prev: L.new(prev, I['Normal'])
    return m

# ---------------------------------------------------------------- build
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; rng = np.random.default_rng(11)
turn = bpy.data.objects.new('turntable', None); S.collection.objects.link(turn)

NU, NV = 900, 260
u, v = np.meshgrid(np.arange(NU) / NU * TAU, np.arange(NV) / NV * TAU, indexing='ij')
D = grid('dough', dough(u, v), True)
w = (v + math.pi) % TAU - math.pi; mott = waves(71, 40, 16, 8, .6)(u, v)
line = np.exp(-np.abs((w + .10 + .05 * puff(u, v)) / .17) ** 2.4)                        # pale band where the two fried halves meet
inner = np.exp(-np.abs((np.abs(w) - math.pi) / .5) ** 2) * .55
line = np.clip(np.maximum(line, inner) + .05 * mott, 0, 1)[..., None]
deep = np.clip(.5 + .5 * np.abs(np.sin(v)) + .12 * mott, 0, 1)[..., None]
gold, brown, pale = np.array([.50, .185, .040]), np.array([.27, .076, .014]), np.array([.80, .50, .20])
C = (gold + (brown - gold) * deep) * (1 - line) + pale * line
at = D.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([C, np.ones_like(line)], -1).astype('f').ravel())
D.data.materials.append(material('dough', (.5, .2, .05), .66 if o.bare else .52, coat=0 if o.bare else .12, sss=.22, attr='Col', vary=(6, .78, 1.28),
    bump=[('n', 6, .045), ('n', 26, .014), ('n', 120, .005)]))

NS = 220; t = np.linspace(0, 1, NS); s = (1 - np.cos(math.pi * t)) / 2; s = .5 * s + .5 * t
ug, sg = np.meshgrid(np.arange(NU) / NU * TAU, s, indexing='ij')
LIPS = []
def dripping():     # a closed glaze shell with strands that really leave its edge, fused into one surface
    import bmesh
    top = glaze(ug, sg); lo, hi = edges(ug); under = dough(ug, lo + (hi - lo) * sg) - normal(ug, lo + (hi - lo) * sg) * .035
    ob = grid('glaze', np.concatenate([top, under[:, ::-1]], 1), True)
    g = np.array(TILT.to_3x3().inverted() @ Vector((0, 0, -1))); q = np.random.default_rng(6); path = []
    outer = [(3.44, .12), (3.68, .38), (3.95, .16), (4.08, .82), (4.32, .24), (4.46, .56), (4.59, .30), (4.73, 1.42), (4.86, .34), (4.98, .16), (5.10, .98), (5.24, .30), (5.42, .66), (5.54, .20), (5.67, .36), (5.82, .42)]
    inner_ = [(1.08, .10), (1.38, .30), (1.66, .16), (1.95, .22)]
    for (u0, L), side in [(d, 0) for d in outer] + [(d, 1) for d in inner_]:
        lo, hi = (float(x[0]) for x in edges(np.array([u0]))); vs = np.linspace(q.uniform(.30, .60), -1.5, 120) if not side else np.linspace(hi - .30, hi + 1.4, 120)
        P, n = dough(np.full(120, u0), vs), normal(np.full(120, u0), vs); end = int(np.argmax(n @ g)); m = max(3, end); sink = np.clip(np.arange(120) / m, 0, 1) ** .8; P = P + n * (-.075 + .110 * sink)[:, None]      # it rises out of the glaze instead of sitting on it
        w = q.uniform(.92, 1.10) * (.080 + .046 * min(L, .8) ** .7) if not side else .082; A = [(P[i], w * (1.50 - .42 * i / m) * min(1, .45 + i / 22)) for i in range(0, m, 2)]
        base = P[m - 1]; k = int(L / .010); LIPS.append((base + g * L, w, side, base, L, n[m - 1]))
        for i in range(k):
            t = i / k; neck = .46 + .66 * math.exp(-t * L / .13); bulb = 1.02 * math.exp(-((1 - t) * L / .085) ** 2)
            A.append((base + g * (t * L) + np.array([1, 0, 0]) * .010 * math.sin(t * 4 + u0), w * max(neck * (1 - .22 * t), bulb)))
        path += A
    for (x, z, sz) in [] if o.still or o.film or o.cap else [(-.02, -3.12, .088), (-.60, -2.66, .066), (.50, -2.42, .052)]:   # drops already falling
        c = np.array(TILT.to_3x3().inverted() @ Vector((x, -.62, z))); path += [(c - g * (i * .012), sz * max(.10, 1 - (i / 17) ** 1.25)) for i in range(17)]
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=1); iv = np.array([x.co[:] for x in b.verts]); it = np.array([[x.index for x in f.verts] for f in b.faces]); b.free()
    c, rad = np.array([x[0] for x in path]), np.array([x[1] for x in path]); V = (c[:, None] + iv[None] * rad[:, None, None]).reshape(-1, 3); T = (it[None] + np.arange(len(c))[:, None, None] * len(iv)).reshape(-1, 3)
    n0 = len(ob.data.vertices); m = bpy.data.meshes.new('glaze'); m.from_pydata([x.co[:] for x in ob.data.vertices] + V.tolist(), [], [tuple(f.vertices) for f in ob.data.polygons] + (T + n0).tolist()); ob.data = m; bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    m = ob.modifiers.new('fuse', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0115; m.use_smooth_shade = True
    m = ob.modifiers.new('melt', 'SMOOTH'); m.factor = .5; m.iterations = 15; return ob
G = dripping() if DRIP else grid('glaze', glaze(ug, sg), False)
smooth = o.flavour in ('drip', 'chocolate', 'strawberry', 'almond', 'vanilla')
G.data.materials.append(material('glaze', F['c'], F['r'], coat=F['coat'], sss=F['sss'], crad=(1, .6, .4),
    vary=(5, .93, 1.07) if smooth else (26, .84, 1.12), bump=[('n', 2.2, .010 if DRIP else .035)] + ([] if smooth else [('n', 60, .004)])))

def crumb(seed, size, squash=.75, rough=.32, cuts=10):
    import bmesh
    g = np.random.default_rng(seed); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=3, radius=1)
    planes = [(Vector(g.normal(size=3)).normalized(), g.uniform(.28, .72)) for _ in range(cuts)]   # knife cuts
    k = Vector((1, g.uniform(.6, .95), g.uniform(squash * .7, squash)))
    for x in b.verts:
        for n, d in planes:
            e = x.co.dot(n) - d
            if e > 0: x.co -= n * e
        x.co = Vector(x.co[i] * k[i] * (1 + g.normal() * rough * .12) for i in range(3)) * size
    m = bpy.data.meshes.new('crumb'); b.to_mesh(m); b.free(); return m

def flake(seed, L=.15):     # a sliced almond: thin ivory oval with a brown skin edge
    g = np.random.default_rng(seed); nr, na = 14, 48; V, Q, col = [], [], []
    for side in (1, -1):
        for i in range(nr):
            r = (i / (nr - 1)) ** .8
            for j in range(na):
                a = j / na * TAU; x = math.cos(a); y = math.sin(a) * .56 * (1 - .30 * x)
                z = side * .0065 * math.sqrt(max(0, 1 - r ** 6)) + .018 * (x * r) ** 2 + .006 * math.sin(3 * r * x + seed)
                V.append((x * r * L, y * r * L, z)); e = max(0, (r - .90) / .1)
                col.append([.80 * (1 - e) + .20 * e, .60 * (1 - e) + .075 * e, .34 * (1 - e) + .022 * e, 1])
        o0 = len(V) - nr * na
        for i in range(nr - 1):
            for j in range(na):
                q = [o0 + i * na + j, o0 + i * na + (j + 1) % na, o0 + (i + 1) * na + (j + 1) % na, o0 + (i + 1) * na + j]; Q.append(q[::-side])
    m = bpy.data.meshes.new('flake'); m.from_pydata(V, [], Q); m.shade_smooth()
    m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.array(col, 'f').ravel()); return m

def leaf(seed):             # torn gold leaf
    g = np.random.default_rng(seed); n = 15; k = g.uniform(0, TAU, 6); V = []
    for i in range(n):
        for j in range(n):
            x, y = i / (n - 1) * 2 - 1, j / (n - 1) * 2 - 1
            V.append((x * .085 + .016 * math.sin(5 * y + k[0]), y * .06 + .016 * math.sin(6 * x + k[1]), .012 * math.sin(3 * x + k[2]) * math.cos(4 * y + k[3]) + .004 * math.sin(9 * x + 6 * y + k[4])))
    m = bpy.data.meshes.new('leaf'); m.from_pydata(V, [], [(i * n + j, i * n + n + j, i * n + n + j + 1, i * n + j + 1) for i in range(n - 1) for j in range(n - 1)]); m.shade_smooth(); return m

def strand(seed, L=.078, R=.0205):
    g = np.random.default_rng(seed); q = np.linspace(-1, 1, 17); L = L * g.uniform(.85, 1.15); bend = g.normal() * .006; V = []
    for t in q:
        e = L + R; x = e * math.sin(t * math.pi / 2); rr = R * math.sqrt(max(0, 1 - (max(0, abs(x) - L) / R) ** 2)) + 1e-4
        V += [(x, rr * math.cos(a) + bend * (x / L) ** 2, rr * math.sin(a)) for a in np.arange(12) / 12 * TAU]
    m = bpy.data.meshes.new('strand'); m.from_pydata(V, [], [(i * 12 + j, i * 12 + (j + 1) % 12, i * 12 + 12 + (j + 1) % 12, i * 12 + 12 + j) for i in range(16) for j in range(12)]); m.shade_smooth(); return m

def slice_(seed, L=.215):     # a slice cut lengthways through a strawberry
    g = np.random.default_rng(seed); nr, na = 22, 72; V, Q, col = [], [], []; red, flesh, core = np.array([.62, .012, .018]), np.array([.80, .085, .075]), np.array([.93, .62, .50]); w = g.uniform(.86, 1.05)
    for side in (1, -1):
        for i in range(nr):
            t = i / (nr - 1)
            for j in range(na):
                a = j / na * TAU; c, d = math.cos(a), math.sin(a); R = 1 - .16 * max(0, d) ** 6 + .02 * math.sin(3 * a + seed); x = R * c * w * (.80 - .24 * -min(0, d) * abs(d)) * (1 - .22 * (d < 0) * d * d); y = R * d * (1.12 if d < 0 else .82)
                z = side * .021 * math.sqrt(max(0, 1 - t ** 8)) + .012 * math.sin(2.2 * x * t + seed) - .03 * (x * t) ** 2
                V.append((x * t * L, y * t * L, z)); k = np.clip((t - .30) / .22, 0, 1); e = np.clip((t - .86) / .08, 0, 1); vein = .5 + .5 * math.cos(a * 18); c0 = core * (1 - k) + flesh * k; c0 = c0 * (1 - .28 * vein * (k > .2) * (1 - e)) + core * .20 * vein * (k > .2) * (1 - e); col.append([*(c0 * (1 - e) + red * e), 1])
        o0 = len(V) - nr * na
        for i in range(nr - 1):
            for j in range(na): q = [o0 + i * na + j, o0 + i * na + (j + 1) % na, o0 + (i + 1) * na + (j + 1) % na, o0 + (i + 1) * na + j]; Q.append(q[::-side])
    top = (nr - 1) * na; Q += [(top + j, top + nr * na + j, top + nr * na + (j + 1) % na, top + (j + 1) % na) for j in range(na)]
    m = bpy.data.meshes.new('slice'); m.from_pydata(V, [], Q); m.shade_smooth(); m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.array(col, 'f').ravel()); return m

def kinds(k):
    M = material; f = [('n', 18, .010)]
    if k in ('pistachio', 'chopped'):      # chopped: larger bits, so each one reads from afar
        ms = [M('pist%d' % i, c, .6, sss=.2, vary=(11, .75, 1.25), bump=f) for i, c in enumerate([(.33, .37, .075), (.22, .28, .045), (.50, .47, .16), (.17, .070, .050)])]
        return [(crumb(i, (.040 + .006 * (i % 4)) * (1.5 if k == 'chopped' else 1), .8), ms[[0, 1, 2, 0, 1, 2, 0, 3][i % 8]]) for i in range(32)], (.35, 1.3), .35
    if k == 'slice': return [(slice_(i), M('slice', (.7, .05, .05), .22, coat=.6, sss=.35, attr='Col', bump=[('n', 30, .004)])) for i in range(8)], (.80, 1.12), 0
    if k == 'white': return [(crumb(360 + i, .040 + .010 * (i % 3), .4, .3, 14), M('white', (.90, .80, .62), .42, sss=.3, bump=f)) for i in range(20)], (.35, 1.35), .3
    if k == 'mesis':                     # sugar strands: short rounded rods in six colours
        ms = [M('mesis%d' % i, c, .30, sss=.15, coat=.35) for i, c in enumerate([(.86, .80, .68), (.92, .50, .035), (.86, .17, .035), (.70, .012, .045), (.055, .36, .33), (.20, .40, .065), (.36, .11, .42)])]
        return [(strand(i), ms[i % 7]) for i in range(28)], (.88, 1.12), 0
    if k == 'dark':
        ms = [M('dark%d' % i, c, .45, coat=.15, bump=f) for i, c in enumerate([(.045, .016, .007), (.022, .008, .004), (.085, .032, .014)])]
        return [(crumb(400 + i, .040 + .008 * (i % 3), .5, .5, 13), ms[i % 3]) for i in range(20)], (.35, 1.35), .3
    if k in ('whitedust', 'darkdust'): return [(crumb(440 + i, .012), M(k, (.90, .80, .62) if k == 'whitedust' else (.05, .018, .008), .7)) for i in range(8)], (.3, 1.1), .3
    if k == 'dust': return [(crumb(200 + i, .012), M('dust%d' % (i % 2), [(.40, .45, .11), (.30, .36, .07)][i % 2], .8)) for i in range(8)], (.3, 1.1), .3
    if k == 'berry':
        ms = [M('berry%d' % i, c, .62, sss=.2, vary=(20, .7, 1.3), bump=f) for i, c in enumerate([(.46, .018, .028), (.60, .06, .07), (.33, .008, .018)])]
        return [(crumb(40 + i, .044, .6, .8), ms[i % 3]) for i in range(18)], (.3, 1.3), .3
    if k == 'berrydust': return [(crumb(220 + i, .012), M('bd%d' % (i % 2), [(.42, .02, .03), (.60, .10, .10)][i % 2], .8)) for i in range(8)], (.3, 1.1), .3
    if k == 'matcha':
        ms = [M('mat%d' % i, c, .9, vary=(20, .8, 1.2), bump=f) for i, c in enumerate([(.17, .25, .035), (.72, .66, .46)])]
        return [(crumb(70 + i, .026, .8, .9), ms[i % 3 == 0]) for i in range(18)], (.25, 1.3), .3
    if k == 'seed': return [(crumb(90 + i, .0085), M('seed', (.03, .013, .006), .6)) for i in range(6)], (.5, 1.2), -.2
    if k == 'sugar': return [(crumb(100 + i, .017), M('sugar', (.95, .9, .82), .15, trans=.7)) for i in range(6)], (.5, 1.2), .3
    if k == 'almond': return [(flake(i), M('almond', (.8, .6, .34), .5, sss=.25, attr='Col', vary=(24, .9, 1.08), bump=[('n', 40, .004)])) for i in range(10)], (.75, 1.15), 0
    if k == 'gold': return [(leaf(i), M('gold', (.95, .60, .20), .28, metal=1, bump=[('n', 14, .012)])) for i in range(6)], (.6, 1.3), 0

for kind, count, spread in F['top']:
    protos, (s0, s1), sink = kinds(kind); placed = 0; pts = []
    for m, mat in protos: m.materials.append(mat)
    a = rng.uniform(0, TAU, count * 40); q = rng.uniform(.06, .90, count * 40)
    if spread == 'crescent':               # a hand-scattered sweep over one side that thins out
        d = np.abs((a - 4.05 + math.pi) % TAU - math.pi); lane = .42 + .10 * np.sin(a * 2)
        ok = rng.random(len(a)) < np.exp(-(d / .9) ** 4) * np.exp(-((q - lane) / .17) ** 2); a, q = a[ok], q[ok]
    a, q = a[:count * 3], q[:count * 3]; PP, NN = glaze(a, q), normal(a, q, glaze)
    for P, n in zip(PP, NN):
        if placed == count: break
        n = Vector(n)
        if kind == 'mesis':
            if any((Vector(P) - x).length < .062 for x in pts): continue
            pts.append(Vector(P))
        if kind == 'slice':
            if any((Vector(P) - x).length < .36 for x in pts): continue
            pts.append(Vector(P))
        if kind == 'almond':               # flakes rarely overlap
            if any((Vector(P) - x).length < .115 for x in pts) and rng.random() > .02: continue
            pts.append(Vector(P))
        m, _ = protos[rng.integers(len(protos))]; ob = bpy.data.objects.new(kind, m); S.collection.objects.link(ob); k = rng.uniform(s0, s1)
        size = max(m.vertices[0].co.length, .01)
        if kind == 'slice': tilt = Matrix.Rotation(rng.normal() * .13, 4, 'X') @ Matrix.Rotation(rng.normal() * .13, 4, 'Y'); up = .030
        elif kind == 'mesis': tilt = Matrix.Rotation(rng.normal() * .13, 4, 'Y'); up = .012
        elif kind in ('almond', 'gold'):
            tilt = Matrix.Rotation(rng.normal() * (.30 if kind == 'almond' else .35), 4, 'X') @ Matrix.Rotation(rng.normal() * .16, 4, 'Y'); up = .014 if kind == 'almond' else .016
            if kind == 'gold': up += .035
        else:
            tilt = Matrix.Rotation(rng.uniform(0, TAU), 4, Vector(rng.normal(size=3)).normalized()); up = size * k * sink + (.02 * rng.random() if kind == 'pistachio' and spread == 'all' else 0)
        ob.matrix_world = Matrix.Translation(Vector(P) + n * up) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(rng.uniform(0, TAU), 4, 'Z') @ tilt @ Matrix.Scale(k, 4)
        ob.parent = turn; placed += 1
D.parent = G.parent = turn; G.hide_render = o.bare
if DRIP and not o.still and not o.film:      # toppings that have let go
    pool = [(m, a, k) for k, n in {'slices': (('slice', 8), ('white', 12)), 'berry': (('berry', 18), ('white', 5)), 'pistachio': (('pistachio', 30), ('berry', 5)), 'almond': (('almond', 10), ('white', 6), ('berry', 5)), 'chopped': (('chopped', 18), ('pistachio', 8))}[o.topping] for m, a in kinds(k)[0][:n]]
    for m, a, k in pool:
        if not m.materials: m.materials.append(a)
    from bpy_extras.object_utils import world_to_camera_view as see
    for i in range(230):
        m, a, k = pool[rng.integers(len(pool))]; ob = bpy.data.objects.new('loose', m); S.collection.objects.link(ob); x = rng.normal() * 2.2; near = rng.random() < .16
        z = -.7 - abs(rng.normal()) * 1.5 if rng.random() < .66 else rng.uniform(-.4, 2.2); x += np.sign(x) * (.9 if z > -.9 else 0)
        ob.matrix_world = Matrix.Translation((x, rng.uniform(-3.4, -2.2) if near else rng.uniform(-1.5, .9), z)) @ Matrix.Rotation(rng.uniform(0, TAU), 4, Vector(rng.normal(size=3)).normalized()) @ Matrix.Scale(rng.uniform(.8, 1.7) * (.62 if k in ('almond', 'slice') else 1) * (.55 if k == 'gold' else 1), 4)
if o.bite:      # a big clean bite, right through to the hole: even tooth marks, soft crumb inside
    AT = math.radians(10); q = np.random.default_rng(2); C0 = Matrix.Rotation(AT, 4, 'Z') @ Vector((1.12, 0, 0)); teeth = [(C0.copy(), .70)]
    for i in range(12):
        a = AT + i * TAU / 12 + q.uniform(-.03, .03); teeth.append((C0 + Vector((math.cos(a), math.sin(a), 0)) * .62, .245 * q.uniform(.95, 1.05)))
    import bmesh
    M_IN = material('crumb', (.90, .62, .27), .85, sss=.45, sscale=.05, vary=(7, .80, 1.18), bump=[('v', 11, .060), ('v', 27, .030), ('n', 60, .012)])
    b = bmesh.new()
    for c, R in teeth:      # tall rounded columns, leaning a little so the cut face catches light
        g = bmesh.ops.create_cone(b, segments=48, radius1=R, radius2=R, depth=2.0, cap_ends=True)['verts']
        for x in g: z = x.co.z; x.co = C0 + (Vector((x.co.x, x.co.y, 0)) + c - C0) * (1 + (z - .42) * .24) + Vector((0, 0, z))      # narrower underneath, so the crumb faces the light
    m = bpy.data.meshes.new('bite'); b.to_mesh(m); b.free(); K = bpy.data.objects.new('bite', m); S.collection.objects.link(K); K.data.materials.append(M_IN)
    k = K.modifiers.new('fuse', 'REMESH'); k.mode = 'VOXEL'; k.voxel_size = .02
    k = K.modifiers.new('melt', 'SMOOTH'); k.iterations = 5
    tx = bpy.data.textures.new('tear', 'CLOUDS'); tx.noise_scale = .10; tx.noise_depth = 3
    k = K.modifiers.new('tear', 'DISPLACE'); k.texture = tx; k.strength = .045; k.mid_level = .5
    K.hide_render = True; K.parent = turn
    for ob in (D, G):
        k = ob.modifiers.new('bite', 'BOOLEAN'); k.operation = 'DIFFERENCE'; k.solver = 'EXACT'; k.object = K; k.material_mode = 'TRANSFER' if ob is D else 'INDEX'
    for ob in [x for x in S.collection.objects if x.parent == turn and x not in (D, G, K)]:
        p = ob.matrix_world.translation
        if any((Vector((p.x, p.y, 0)) - Vector((c.x, c.y, 0))).length < R * 1.08 + .015 for c, R in teeth): bpy.data.objects.remove(ob)
if o.only_toppings: D.is_holdout = G.is_holdout = True

if o.glb:
    bpy.ops.export_scene.gltf(filepath=o.out, export_draco_mesh_compression_enable=False); sys.exit()

# ---------------------------------------------------------------- studio
low = min(x.co.z for x in D.data.vertices)
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, low + .012)); floor = bpy.context.object; floor.is_shadow_catcher = True; floor.visible_glossy = False; floor.hide_render = DRIP or o.only_toppings
floor.data.materials.append(material('linen', (.86, .80, .70), .9))
def light(loc, aim, size, power, col, sy=None):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = power; d.color = col; d.size = size
    if sy: d.shape = 'RECTANGLE'; d.size_y = sy
    ob = bpy.data.objects.new('l', d); S.collection.objects.link(ob); ob.location = loc
    ob.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return ob
light((-3.6, 3.4, 3.7), (0, 0, 0), 2.0, 330, (1, .90, .77), 2.6)       # low morning window, behind and to the left
light((4.6, .6, 2.2), (0, 0, .1), .7, 60, (1, .84, .66), 3.2)          # warm strip that draws the right edge
light((-1.5, -5, 3.4), (0, 0, 0), 4, 42, (1, .95, .88)).visible_glossy = False                # white card by the camera
if DRIP: light((1.2, -7, 5.5), (0, 0, -.5), 5, 300, (1, .93, .84)).visible_glossy = False; light((-4.6, -3.2, 2.4), (0, 0, -.5), 1.1, 150, (1, .92, .82), 3.0)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True
bg = next(n for n in W.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, .93, .84, 1); bg.inputs[1].default_value = .42

WT = W.node_tree; lp = WT.nodes.new('ShaderNodeLightPath'); mr = WT.nodes.new('ShaderNodeMapRange')
mr.inputs['To Min'].default_value = .42; mr.inputs['To Max'].default_value = .07
WT.links.new(lp.outputs['Is Glossy Ray'], mr.inputs['Value']); WT.links.new(mr.outputs['Result'], bg.inputs[1])
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co
loc, aim, lens = {'hero': ((0, -8.6, 5.3), (.10, 0, -.16), 84), 'top': ((0, -3.2, 9.6), (0, 0, 0), 92), 'macro': ((.5, -4.2, 2.3), (.35, -.7, .1), 100),
    'over': ((0, -.001, 14), (0, 0, 0), 118), 'drip': ((0, -13, .9), (0, 0, -.62), 92)}[o.cam]
if DRIP: cam.lens = 76
co.location = loc; co.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cam.lens = lens; cam.sensor_fit = 'HORIZONTAL'
cam.dof.use_dof = True; cam.dof.focus_distance = (Vector((0, -1.0, .3)) - Vector(loc)).length; cam.dof.aperture_fstop = {'macro': .3, 'over': 4, 'drip': .55}.get(o.cam, .8)

if DRIP:   # nothing is cut by the edge of the picture
    S.render.resolution_x, S.render.resolution_y = o.size; bpy.context.view_layer.update()
    for ob in [x for x in S.collection.objects if x.name.startswith('loose')]:
        p = see(S, co, ob.matrix_world.translation)
        if not (.05 < p.x < .95 and .05 < p.y < .95): bpy.data.objects.remove(ob)
S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = o.spp; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
c.adaptive_threshold = .03; c.max_bounces = 7; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False
S.render.film_transparent = True; S.render.use_persistent_data = True
S.render.resolution_x, S.render.resolution_y = o.size
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
def shoot(path, deg):
    turn.matrix_world = TILT @ Matrix.Rotation(math.radians(deg), 4, 'Z'); S.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
def film(frames):
    """The pour as real geometry. Cream lands on the far side of the ring, runs round both ways as a thick
    front and closes at the near side; then the berries come down one by one and stay where they land."""
    S.render.resolution_y = round(S.render.resolution_x * 1.375); cam.sensor_fit = 'HORIZONTAL'; cam.shift_y = .1875      # same donut, more room above it
    turn.matrix_world = TILT; bpy.context.view_layer.update(); T3 = np.array(TILT.to_3x3())
    ev = G.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); n = len(ev.vertices); P = np.empty(n * 3, 'f'); ev.vertices.foreach_get('co', P); P = P.reshape(-1, 3).astype(float); faces = [tuple(f.vertices) for f in ev.polygons]
    me = bpy.data.meshes.new('film'); me.from_pydata(P.tolist(), [], faces); me.shade_smooth(); me.materials.append(G.data.materials[0]); G.modifiers.clear(); G.data = me
    R0 = float(np.hypot(D_P[..., 0], D_P[..., 1]).max() + np.hypot(D_P[..., 0], D_P[..., 1]).min()) / 2; a = float(D_P[..., 2].max() - D_P[..., 2].min()) / 2
    uu, q = np.arctan2(P[:, 1], P[:, 0]) % TAU, np.hypot(P[:, 0], P[:, 1]) - R0; vv = np.arctan2(P[:, 2], q); nn = normal(uu, vv); base = dough(uu, vv) - nn * .05
    U0, V0 = math.pi / 2, 1.45; du = (uu - U0 + math.pi) % TAU - math.pi; dv = (vv - V0 + math.pi) % TAU - math.pi
    down = np.array(TILT.to_3x3().inverted() @ Vector((0, 0, -1))); hangs = []      # which points hang from which lip, and how far down
    for tip, w, side, root, L, out in LIPS:
        rel = P - root; along = rel @ down; off = np.linalg.norm(rel - along[:, None] * down, axis=1); own = np.where((along > 0) & (along < L + .16) & (off < w * 1.5))[0]; hangs.append((own, along[own], P[own].copy(), root, L, out))
    d = np.sqrt((R0 * du * .86) ** 2 + (a * dv * 1.15) ** 2) + .24 * waves(5, 6, 5, 0, .3)(uu, 0 * uu) + .10 * waves(8, 11, 9, 2, .4)(uu, vv); d -= d.min()
    for own, along, *_ in hangs: d[own] = np.median(d[own][along < .06])
    far = float(d.max()) + .25
    hit = np.array(dough(np.array([U0]), np.array([V0]))[0]) @ T3.T; g = np.random.default_rng(4)
    bits = [x for x in S.collection.objects if x.parent == turn and x not in (D, G)]; fall = []
    for x in bits: M = x.matrix_world.copy(); x.parent = None; x.matrix_world = M; fall.append([x, M, 2.25 + 1.95 * g.beta(1.5, 1.7), Vector(g.normal(size=3)).normalized(), g.uniform(3, 9), False])
    for i in range(70):      # some miss and fall past
        x = bits[int(g.integers(len(bits)))]; y = bpy.data.objects.new('miss', x.data); S.collection.objects.link(y); X = float(g.choice([-1, 1]) * g.uniform(.1, 2.3)); fall.append([y, Matrix.Translation((X, g.uniform(-1.6, .8), -4)) @ Matrix.Scale(g.uniform(.8, 1.3), 4), 2.75 + 2.0 * g.random(), Vector(g.normal(size=3)).normalized(), g.uniform(3, 9), True])
    col = bpy.data.objects.new('stream', bpy.data.meshes.new('stream')); S.collection.objects.link(col); S.render.use_motion_blur = True; S.render.motion_blur_shutter = .24
    def place(f, t):
        x, M, land, ax, sp, miss = f; w = land - t; side = ax.x * .7 * max(w, 0); h = 8 * w * w if w > 0 else 0
        return Matrix.Translation(M.translation + Vector((side, 0, h))) @ Matrix.Rotation(sp * max(w, 0) * 2, 4, ax) @ Matrix.Translation(-M.translation) @ M
    for i in frames:
        path = os.path.join(o.out, '%03d.png' % i)
        if os.path.exists(path): continue
        t = i / 20; k = min(1, t / 2.8); run = .42 + (far - .42) * (1 - (1 - k) ** 1.55); on = 1 - np.clip((t - 1.75) / .45, 0, 1)
        x = (run - d) / .17; h = np.sqrt(np.clip(x, 0, 1) * (2 - np.clip(x, 0, 1))); lip = np.exp(-((x - .9) / .75) ** 2) * (x > 0) * .034 * (1 - k ** 5)
        mound = .085 * np.exp(-(d / .26) ** 2) * on + .012 * np.sin(d * 16 - t * 15) * np.exp(-d / .33) * on * (d < 1.2)
        Q = base + (P - base) * h[:, None] + nn * (lip + mound * h)[:, None]
        for j, (own, along, P0, root, L, out) in enumerate(hangs):      # a strand is let down from its lip: slow to start, the end keeps its bead, the thread behind it stretches
            at = 2.8 * (1 - max(0, 1 - (d[own[0]] + .3 - .42) / (far - .42)) ** (1 / 1.55)); u = np.clip((t - at - .08 * (j % 3)) / min(5.45 - at, 1.5 + 1.1 * L), 0, 1); u = u * u * (3 - 2 * u); u = 1 - (1 - u) ** 1.25; l = L * u; bead = min(.17, L * .6)
            now = np.where(along > L - bead, along - (L - l), along * max(0, l - bead) / max(1e-6, L - bead)); seen = min(1, h[own[0]]); now = np.where(now < 0, now * .2, now)
            Q[own] = root - out * .16 * (1 - seen) + (P0 - root - along[:, None] * down) * (seen * (.80 + .20 * u)) + now[:, None] * down * seen
        me.vertices.foreach_set('co', Q.astype('f').ravel()); me.update()
        # the stream: a rope of cream, thinning as it ends, its tail falling last
        z = np.concatenate([np.linspace(-.30, .5, 30), np.linspace(.53, 6.2, 90)]); tail = 6.2 - max(0, t - 1.75) ** 2 * 11 - max(0, t - 1.75) * 4; V = []; hide = tail < .12
        thin = 1 - .55 * np.clip((t - 1.5) / .8, 0, 1)
        for zz in z:
            r = (.098 + .016 * math.sin(zz * 2.3 + t * 9)) * thin * (1 + .10 * math.exp(-zz)) + .055 * math.exp(-max(zz, 0) / .14); e = (tail - zz) / .3
            r *= math.sqrt(max(0, 1 - (1 - min(1, max(0, e))) ** 2)); cx = .030 * math.sin(zz * 1.6 - t * 7) * min(1, max(0, zz) * 2); V += [(hit[0] + cx + r * math.cos(b), hit[1] + r * math.sin(b), hit[2] + .015 + min(zz, max(tail, 0))) for b in np.arange(40) / 40 * TAU]
        m2 = bpy.data.meshes.new('stream'); m2.from_pydata(V, [], [(j * 40 + b, j * 40 + (b + 1) % 40, j * 40 + 40 + (b + 1) % 40, j * 40 + 40 + b) for j in range(len(z) - 1) for b in range(40)]); m2.shade_smooth(); m2.materials.append(me.materials[0]); old = col.data; col.data = m2; bpy.data.meshes.remove(old); col.hide_render = hide
        S.frame_set(1); moving = []
        for f in fall:
            x, M, land, ax, sp, miss = f; w = land - t; x.hide_render = w > .85 or (miss and w < 0)
            if x.hide_render: continue
            x.matrix_world = place(f, t)
            if w > 0:
                for fr in (0, 2): x.matrix_world = place(f, t + (fr - 1) / 20); x.keyframe_insert('location', frame=fr)
                moving.append(x)
        S.frame_set(1); S.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
        for x in moving: x.animation_data_clear()
if o.cap:
    from bpy_extras.object_utils import world_to_camera_view as see
    S.render.resolution_x = S.render.resolution_y = 1000; bpy.context.view_layer.update(); at = lambda p: see(S, co, p)
    for b, w, side, *_ in LIPS: p = TILT @ Vector(b); a = at(p); print('LIP %.4f %.4f %.4f' % (a.x, 1 - a.y, abs(at(p + Vector((w, 0, 0))).x - a.x)))
    for x in list(S.collection.objects):
        if x.type == 'MESH': x.hide_render = True
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=.35, location=(0, -1.1, -1.1)); b = bpy.context.object; bpy.ops.object.shade_smooth(); b.data.materials.append(G.data.materials[0])
    co.rotation_euler = (b.location - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.dof.use_dof = False; cam.lens = 76 * 4.3; S.render.resolution_x, S.render.resolution_y = o.size; S.render.filepath = os.path.abspath(o.out); bpy.ops.render.render(write_still=True)
elif o.film:
    os.makedirs(o.out, exist_ok=True); D_P = dough(u, v); film(o.film if len(o.film) != 2 else range(*o.film))
elif o.frames:
    os.makedirs(o.out, exist_ok=True)
    for i in range(*o.frames):
        p = os.path.join(o.out, '%03d.png' % i)
        if not os.path.exists(p): shoot(p, o.angle + 360 * i / o.total)
else: shoot(o.out, o.angle)
