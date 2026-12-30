"""Corner brownies, modelled and path-traced with Blender's Python module (pip install bpy numpy scipy scikit-image).

  python brownie.py base  classic|velvet|matcha|blondie  --out x.png
  python brownie.py top   almond|pistachio|marshmallow|strawberry|cookie|chip|sprinkle|caramel|white|fudge --out dir

"top" writes full.png (on the brownie), bare.png (the same view without it), only.png (the topping alone)
and id.png (which grain every pixel belongs to, or for a sauce, when it is poured). layer.py joins them.
One unit is about 3 cm.
"""
import argparse, math, os, sys
import numpy as np, bpy
from mathutils import Matrix, Vector
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage import measure

A = argparse.ArgumentParser(); A.add_argument('what'); A.add_argument('name'); A.add_argument('--out', required=True)
A.add_argument('--size', type=int, default=1200); A.add_argument('--spp', type=int, default=72); A.add_argument('--h', type=float, default=.0075)
o = A.parse_args(); TAU = math.tau; H = o.h
SX, SY, SZ = 1.12, 1.12, .50                                  # half sizes
BASES = {'classic': ((.150, .056, .024), (.040, .0125, .0055)), 'velvet': ((.330, .030, .024), (.190, .0085, .0080)),
         'matcha': ((.300, .310, .085), (.150, .180, .030)), 'blondie': ((.560, .300, .105), (.560, .310, .110))}

# ---------------------------------------------------------------- the block, as a distance field
ax = lambda s: np.arange(-s - .14, s + .14, H, 'f')
X, Y, Z = ax(SX), ax(SY), ax(SZ); G = np.random.default_rng(5)
def soft(shape, s, seed):                                      # smooth noise, unit variance, grains about s wide
    g = np.random.default_rng(seed); k = max(1, int(s / H / 2.2)); n = g.normal(size=[int(q / k) + 5 for q in shape]).astype('f'); n = nd.gaussian_filter(n, .9)
    n = nd.zoom(n, k, order=1) if k > 1 else n; n = nd.gaussian_filter(n, k * .45); n = n[tuple(slice(0, q) for q in shape)]; return (n - n.mean()) / n.std()
xx, yy = np.meshgrid(X, Y, indexing='ij'); s2 = xx.shape
wx, wy = xx + .06 * soft(s2, .22, 1) + .018 * soft(s2, .05, 2), yy + .06 * soft(s2, .22, 3) + .018 * soft(s2, .05, 4)
seeds = G.uniform(-1.4, 1.4, (46, 2)); dist, own = cKDTree(seeds).query(np.stack([wx, wy], -1), k=2)
gap = dist[..., 1] - dist[..., 0]; some = np.clip(.62 + .55 * soft(s2, .5, 6), 0, 1)      # papery plates; not every seam opens
crack = np.exp(-(gap / .026) ** 2) * some; curl = np.exp(-((gap - .07) / .05) ** 2) * some
plate = G.normal(size=46)[own[..., 0]]; plate = nd.gaussian_filter(plate, .02 / H)
wrinkle = 1 - np.abs(soft(s2, .085, 7)); wrinkle = nd.gaussian_filter(wrinkle, 1); wrinkle *= np.clip(.5 + .6 * soft(s2, .4, 8), 0, 1.2)
top = SZ + .026 * soft(s2, .6, 9) + .010 * plate + .016 * curl - .062 * crack + .0085 * wrinkle + .0022 * soft(s2, .03, 10)
s3 = (len(X), len(Y), len(Z)); R = .075
qx = np.abs(X)[:, None, None] - SX + R; qy = np.abs(Y)[None, :, None] - SY + R
big, mid, fine = soft(s3, .42, 11), soft(s3, .12, 12), soft(s3, .045, 13)
side = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2) + np.minimum(np.maximum(qx, qy), 0) - R
side = side + .020 * big + .011 * mid + .006 * fine
under = Z[None, None, :] - top[:, :, None]                     # how far above the crust
lid = np.exp(-((under + .035) / .035) ** 2); side = side - .014 * lid * (1 + .8 * mid)      # the crust stands out a little past the crumb
r = .05; a, b = side + r, under + r; d = np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) + np.minimum(np.maximum(a, b), 0) - r
d = np.maximum(d, -(Z[None, None, :] + SZ) + .01 * 0)
deep = np.clip((-under - .05) / .06, 0, 1); near = np.clip((side + .16) / .05, 0, 1)
pores = np.maximum((soft(s3, .062, 14) - 1.75) * .030, (soft(s3, .125, 15) + .35 * fine - 2.25) * .055)       # holes left by the bake
d = np.maximum(d, np.where(deep * near > .3, pores, -1)).astype('f')
def surface(f, at=0.):
    V, F, _, _ = measure.marching_cubes(f, at, spacing=(H, H, H)); return V + np.array([X[0], Y[0], Z[0]]), F
d[[0, -1]] = d[:, [0, -1]] = 1; d[..., [0, -1]] = 1
V, F = surface(d)
ix = tuple(np.clip(((V[:, i] - (X, Y, Z)[i][0]) / H).round().astype(int), 0, s3[i] - 1) for i in range(3))
below = np.clip(top[ix[0], ix[1]] - V[:, 2], 0, None); crust = np.exp(-(below / .040) ** 2) * (1 - .88 * crack[ix[0], ix[1]]); inner = np.clip(-side[ix] / .03, 0, 1) * (below > .06)

bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def mesh(name, V, F, attrs=None):
    m = bpy.data.meshes.new(name); m.vertices.add(len(V)); m.vertices.foreach_set('co', np.asarray(V, 'f').ravel()); F = np.asarray(F); k = F.shape[1]
    m.loops.add(F.size); m.loops.foreach_set('vertex_index', F.ravel().astype('i')); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start', np.arange(0, F.size, k, 'i')); m.update(calc_edges=True); m.validate(); m.shade_smooth()
    for k, v in (attrs or {}).items():
        v = np.asarray(v, 'f'); v = np.concatenate([v, np.ones((len(v), 1), 'f')], 1) if v.ndim == 2 else np.stack([v, v, v, np.ones_like(v)], 1)
        m.color_attributes.new(k, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', v.ravel())
    return m
def put(name, m, mat=None):
    ob = bpy.data.objects.new(name, m); S.collection.objects.link(ob)
    if mat and not m.materials: m.materials.append(mat)
    return ob
def material(name, base=(.5, .5, .5), rough=.4, coat=0., sss=0., crad=(1, .4, .2), sscale=.05, bump=(), attr=None, rattr=None, spec=.5, trans=0., crough=.08, ior=1.45):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; I = next(n for n in N if n.type == 'BSDF_PRINCIPLED').inputs
    I['Base Color'].default_value = (*base, 1); I['Roughness'].default_value = rough; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = crough; I['Specular IOR Level'].default_value = spec
    I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = crad; I['Subsurface Scale'].default_value = sscale; I['Transmission Weight'].default_value = trans; I['IOR'].default_value = ior
    co = N.new('ShaderNodeTexCoord').outputs['Object']; prev = None
    for at, key in ((attr, 'Base Color'), (rattr, 'Roughness')):
        if at: q = N.new('ShaderNodeAttribute'); q.attribute_name = at; L.new(q.outputs['Color'], I[key])
    for scale, dist in bump:
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5; L.new(co, n.inputs['Vector'])
        p = N.new('ShaderNodeBump'); p.inputs['Distance'].default_value = dist; L.new(n.outputs[0], p.inputs['Height'])
        if prev: L.new(prev, p.inputs['Normal'])
        prev = p.outputs['Normal']
    if prev: L.new(prev, I['Normal'])
    return m
base = o.name if o.what == 'base' else 'classic'; hi, lo = map(np.array, BASES[base]); g1 = mid[ix]; g2 = big[ix]
col = lo * (1 + .20 * g1[:, None]).clip(.5, 1.6); col = col * (1 - .45 * inner[:, None]); c2 = hi * (1 + .10 * g2[:, None] + .10 * wrinkle[ix[0], ix[1]][:, None]).clip(.6, 1.6)
col = col * (1 - crust[:, None]) + c2 * crust[:, None]
rough = .50 - .10 * np.clip(g1, -1, 1) - .13 * crust
TURN = Matrix.Rotation(math.radians(33), 4, 'Z')
B = put('brownie', mesh('brownie', V, F, {'Col': col, 'Rough': rough}), material('crumb', attr='Col', rattr='Rough', bump=[(38, .010), (120, .004)], sss=.12 if base == 'blondie' else .04, sscale=.04, spec=.45)); B.matrix_world = TURN

# ---------------------------------------------------------------- toppings
P = []                                                          # every grain
def spot(g, reach=.98): return g.uniform(-SX * reach, SX * reach), g.uniform(-SY * reach, SY * reach)
def chunk(seed, size, k=(1, .8, .6), cuts=10, jag=.10):
    import bmesh
    g = np.random.default_rng(seed); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=4, radius=1); planes = [(Vector(g.normal(size=3)).normalized(), g.uniform(.30, .74)) for _ in range(cuts)]
    w = g.normal(size=(9, 3)) * 3.2; ph = g.uniform(0, TAU, 9)
    for x in b.verts:
        for n, e in planes:
            t = x.co.dot(n) - e
            if t > 0: x.co -= n * t * .93
        x.co *= 1 + jag * float(np.sin(w @ np.array(x.co) + ph).mean()) * 1.6
        x.co = Vector(x.co[i] * k[i] for i in range(3)) * size
    m = bpy.data.meshes.new('chunk'); b.to_mesh(m); b.free(); m.shade_smooth(); return m
def lathe(prof, n=40):
    V = [(r * math.cos(a), r * math.sin(a), z) for r, z in prof for a in np.arange(n) / n * TAU]; F = [(i * n + j, i * n + (j + 1) % n, i * n + n + (j + 1) % n, i * n + n + j) for i in range(len(prof) - 1) for j in range(n)]; return np.array(V), np.array(F)
def slab(inside, colour, thick, n=70, dome=0.):                 # a thin slice: unit disc bent to an outline
    V, F, C = [], [], []; rs = [0.02] + list(np.linspace(.08, .94, 13)) + [.975, 1]
    for s in (1, -1):
        o0 = len(V)
        for r in rs:
            for a in np.arange(n) / n * TAU:
                x, y = inside(a, r); z = s * thick * math.sqrt(max(0, 1 - max(0, (r - .86) / .14) ** 2)) + dome * (1 - r * r) * (s > 0); V.append((x, y, z)); C.append(colour(a, r, s))
        for i in range(len(rs) - 1):
            for j in range(n): q = [o0 + i * n + j, o0 + i * n + (j + 1) % n, o0 + (i + 1) * n + (j + 1) % n, o0 + (i + 1) * n + j]; F.append(q[::-s])
    return np.array(V), np.array(F), np.array(C)

def grains(kind):
    g = np.random.default_rng({'almond': 3, 'pistachio': 4, 'marshmallow': 21, 'strawberry': 9, 'cookie': 7, 'chip': 8, 'sprinkle': 12}[kind]); ms = []; n = 0; flat = False
    if kind == 'almond':
        mat = material('almond', attr='Col', rough=.42, sss=.25, crad=(1, .6, .3), sscale=.03, bump=[(60, .003)]); n = 74; flat = True
        for i in range(9):
            L = g.uniform(.17, .215); bend = g.uniform(.01, .035); tw = g.uniform(0, 6)
            V, F, C = slab(lambda a, r: (math.cos(a) * r * L, math.sin(a) * r * L * .58 * (1 - .30 * math.cos(a) * r)), lambda a, r, s: np.array((.78, .55, .29)) * (1 - .10 * math.exp(-(r / .3) ** 2)) if r < .93 else (.26, .105, .035), .009)
            V[:, 2] += bend * (V[:, 0] / L) ** 2 + .008 * np.sin(V[:, 1] / L * 5 + tw); ms.append(mesh('a', V, F, {'Col': C}))
    if kind == 'pistachio':
        n = 230; mats = [material('p%d' % i, c, .55, sss=.3, crad=(.7, 1, .3), sscale=.03, bump=[(45, .006)]) for i, c in enumerate([(.33, .43, .075), (.43, .47, .10), (.24, .34, .05), (.36, .41, .08), (.20, .085, .07)])]
        for i in range(24):
            m = chunk(100 + i, g.choice([.035, .055, .075, .095], p=[.3, .3, .25, .15]), (1, g.uniform(.6, .9), g.uniform(.45, .7)), 11); m.materials.append(mats[i % 5 if i % 5 < 4 or i % 2 else 0]); ms.append(m)
        mat = None
    if kind == 'marshmallow':
        mat = material('m', attr='Col', rough=.62, sss=.7, crad=(1, .85, .7), sscale=.10, bump=[(26, .010), (90, .003)]); n = 34
        for i in range(8):
            r, h = g.uniform(.145, .175), g.uniform(.12, .155); c = .055; pr = [(.001, -h)] + [(r - c + c * math.sin(a), -h + c - c * math.cos(a)) for a in np.linspace(0, math.pi / 2, 8)]; pr += [(r * 1.03, 0)] + [(x, -z) for x, z in pr[::-1]]
            P0 = []; [P0.extend([pr[j]] if j == len(pr) - 1 else [tuple(np.array(pr[j]) * (1 - t) + np.array(pr[j + 1]) * t) for t in np.linspace(0, 1, 6)[:-1]]) for j in range(len(pr))]
            V, F = lathe(P0, 60); w = g.normal(size=(5, 3)) * 9; ph = g.uniform(0, TAU, 5); k = np.sin(V @ w.T + ph).mean(1); V = V * (1 + .05 * k[:, None]); V[:, 0] *= g.uniform(.9, 1.05)
            up = np.array(g.normal(size=3)); up /= np.linalg.norm(up); t = np.clip((V @ up / .17 + .55 * k - .30) * 1.5, 0, 1)[:, None]; tan = np.array((.55, .25, .075)); dark = np.array((.13, .040, .012)); w0 = np.array((.88, .83, .75))
            C = w0 * (1 - t) + tan * t; t2 = np.clip(t * 2.2 - 1.45, 0, 1); C = C * (1 - t2) + dark * t2; ms.append(mesh('m', V, F, {'Col': C}))
    if kind == 'strawberry':
        mat = material('s', attr='Col', rough=.22, coat=.5, sss=.45, crad=(1, .25, .15), sscale=.05, bump=[(30, .006)]); n = 17; flat = True
        for i in range(7):
            L = g.uniform(.27, .34); wd = g.uniform(.80, .92); e = g.uniform(0, TAU)
            def inside(a, r):
                x, y = math.cos(a), math.sin(a); k = 1 + .03 * math.sin(3 * a + e); return x * r * L * wd * (1 - .26 * max(0, -y) ** 1.5) * k, (y * (.86 if y > 0 else 1.18) - .10 * math.exp(-(x / .25) ** 2) * (y > 0)) * r * L * k
            def colour(a, r, s):
                red, pink, pale = np.array((.52, .012, .012)), np.array((.66, .085, .060)), np.array((.86, .52, .40)); t = np.clip((r - .60) / .28, 0, 1); c = pink * (1 - t) + red * t
                q = math.exp(-((r - .22) / .17) ** 2) * .85; c = c * (1 - q) + pale * q; ray = max(0, math.sin(a * 11 + e)) ** 4 * np.clip((r - .25) / .2, 0, 1) * np.clip((.86 - r) / .2, 0, 1) * .5; return c * (1 - ray) + pale * ray
            V, F, C = slab(inside, colour, .034, 110, .008); ms.append(mesh('s', V, F, {'Col': C}))
    if kind == 'cookie':
        n = 125; bk = material('cookie', (.022, .0125, .009), .72, bump=[(40, .012), (130, .004)], spec=.35); cr = material('cream', (.80, .74, .64), .5, sss=.4, crad=(1, .8, .6), sscale=.05, bump=[(30, .008)]); mat = None
        for i in range(26):
            if i < 7:                                           # broken sandwiches, cream still inside
                s = chunk(300 + i, g.uniform(.19, .24), (1, .85, .62), 7, .05); s.materials.append(bk); s.materials.append(cr); zz = np.array([p.center.z for p in s.polygons]); nz = np.array([p.normal.z for p in s.polygons]); t = .036
                for p, z in zip(s.polygons, zz): p.material_index = int(abs(z + .006 * math.sin(p.center.x * 50)) < t)
                ms.append(s)
            else: s = chunk(300 + i, g.choice([.032, .055, .085, .12], p=[.3, .3, .25, .15]), (1, g.uniform(.7, .95), g.uniform(.5, .8)), 9, .14); s.materials.append(cr if i % 7 == 0 else bk); ms.append(s)
    if kind == 'chip':
        mat = material('chip', (.050, .0155, .0068), .26, coat=.25, crough=.2, bump=[(14, .006)]); n = 74
        for i in range(5):
            s = g.uniform(.082, .105); pr = [(.001, 0), (.7, 0), (.93, .03), (1, .12), (.96, .30), (.80, .52), (.55, .74), (.32, .92), (.17, 1.08), (.09, 1.20), (.03, 1.27), (.001, 1.28)]
            q = np.array(pr); tt = np.linspace(0, len(q) - 1, 44); q = np.stack([nd.gaussian_filter1d(np.interp(tt, range(len(q)), q[:, j]), 1.2) for j in (0, 1)], 1); V, F = lathe(q * s, 36); V[:, 2] -= .4 * s; V[:, 0] += (V[:, 2] / s) ** 2 * .06 * s; ms.append(mesh('c', V, F))
    if kind == 'sprinkle':
        n = 240; mat = None; cs = [(.80, .10, .16), (.90, .42, .06), (.92, .70, .12), (.12, .50, .34), (.10, .36, .66), (.86, .30, .46), (.90, .86, .78)]
        for i, c in enumerate(cs):
            L, r = .078, .0185; pr = [(.0005, -L - r)] + [(r * math.sin(a), -L - r * math.cos(a)) for a in np.linspace(.2, math.pi / 2, 7)] + [(r, z) for z in np.linspace(-L * .9, L * .9, 6)] + [(r * math.cos(a), L + r * math.sin(a)) for a in np.linspace(0, 1.4, 7)] + [(.0005, L + r)]
            V, F = lathe(pr, 20); V[:, 0] += .10 * V[:, 2] ** 2 * (i % 3); m = mesh('sp', V[:, [2, 0, 1]], F[:, ::1], None); m.materials.append(material('sp%d' % i, c, .30, coat=.3, sss=.2, sscale=.02)); ms.append(m)
    # let them really fall, and keep where they come to rest
    bpy.ops.rigidbody.world_add(); W = S.rigidbody_world; W.substeps_per_frame = 12; W.solver_iterations = 20; W.collection = bpy.data.collections.new('rb'); W.point_cache.frame_end = 200; S.gravity = (0, 0, -14)
    k = max(1, round(.03 / H)); hx, hy = X[::k], Y[::k]; ins = (np.abs(xx[::k, ::k]) < SX) & (np.abs(yy[::k, ::k]) < SY); hz = np.where(ins, np.minimum(top, SZ + .06)[::k, ::k], -SZ); a, b = hz.shape
    box = put('box', mesh('box', np.stack([*np.meshgrid(hx, hy, indexing='ij'), hz], -1).reshape(-1, 3), np.array([(i * b + j, i * b + b + j, i * b + b + j + 1, i * b + j + 1) for i in range(a - 1) for j in range(b - 1)]))); box.matrix_world = TURN
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -SZ - .5)); gnd = bpy.context.object; gnd.scale = (14, 14, 1)
    def solid(ob, typ, shape):
        W.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; r = ob.rigid_body; r.type = typ; r.collision_shape = shape; r.friction = .9; r.restitution = .05; r.use_margin = True; r.collision_margin = .002; r.linear_damping = .15; r.angular_damping = .45
    solid(box, 'PASSIVE', 'MESH'); solid(gnd, 'PASSIVE', 'BOX')
    done = []
    for i in range(n):
        m = ms[i % len(ms)] if kind != 'cookie' or i > 13 else ms[i % 7]
        if kind == 'cookie' and i > 13: m = ms[7 + i % 19]
        ob = put('g%03d' % i, m, mat); big1 = max(ob.dimensions) / 2
        for _ in range(200):                                    # keep big ones apart
            x, y = spot(g, 1.06 if i % 9 == 0 else .88)
            if all((x - u) ** 2 + (y - v) ** 2 > (.80 * (big1 + w)) ** 2 for u, v, w in done[-(14 if big1 > .12 else 5):]): break
        done.append((x, y, big1)); z = SZ + .12 + (i / n) * (1.3 if big1 < .13 else 2.2); q = Matrix.Rotation(g.uniform(0, TAU), 4, 'Z') @ Matrix.Rotation(g.normal() * (.25 if flat else 2), 4, 'X') @ Matrix.Rotation(g.normal() * (.25 if flat else 2), 4, 'Y')
        ob.matrix_world = TURN @ Matrix.Translation((x, y, z)) @ q; solid(ob, 'ACTIVE', 'CONVEX_HULL'); P.append(ob)
    for f in range(1, 171): S.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); rest = [ob.evaluated_get(dg).matrix_world.copy() for ob in P]
    bpy.ops.rigidbody.world_remove()
    for ob, M in zip(P, rest): ob.matrix_world = M
    for ob in (box, gnd): bpy.data.objects.remove(ob)
    for ob in list(P):
        t = ob.matrix_world.translation
        if t.z < -2 or math.hypot(t.x, t.y) > 2.15 or t.y < -1.95: P.remove(ob); bpy.data.objects.remove(ob)
    P.sort(key=lambda ob: ob.matrix_world.translation.z); print('grains', len(P), 'on the floor', sum(ob.matrix_world.translation.z < 0 for ob in P))

def sauce(kind):
    """A spoon goes to and fro over the block; at the ends the sauce runs over the edge and hangs."""
    g = np.random.default_rng({'caramel': 2, 'white': 5, 'fudge': 9}[kind]); n = {'caramel': 7, 'white': 9, 'fudge': 6}[kind]; w0 = {'caramel': .060, 'white': .043, 'fudge': .072}[kind]; pts = []; T = 0.
    hs = nd.gaussian_filter(np.where((np.abs(xx) < SX - .03) & (np.abs(yy) < SY - .03), top, SZ), .05 / H)
    zt = lambda x, y: hs[np.clip(((x - X[0]) / H).astype(int), 0, s2[0] - 1), np.clip(((y - Y[0]) / H).astype(int), 0, s2[1] - 1)]
    ends = [(-1) ** i for i in range(n)]; xs = np.linspace(-SX * .86, SX * .86, n) + g.normal(size=n) * .03; path = []
    flip = kind == 'white'
    for i in range(n):                                         # strokes across, with loops at the turns
        t = np.linspace(-1, 1, 160) * ends[i]; x = xs[i] + (t * ends[i] + 1) / 2 * (xs[1] - xs[0]) * .9 + .035 * np.sin(t * 3 + i); y = t * SY * .97 + 0; path.append(np.stack([x, y], 1))
    path = np.concatenate(path); path = np.stack([nd.gaussian_filter1d(path[:, i], 7) for i in (0, 1)], 1); path = path[:, ::-1] if flip else path
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]); m = int(L[-1] / (H * .8)); q = np.linspace(0, L[-1], m); path = np.stack([np.interp(q, L, path[:, i]) for i in (0, 1)], 1); tt = q / L[-1] * .80
    wob = nd.gaussian_filter1d(g.normal(size=m), .10 / (H * .8)); wob /= wob.std(); edge = np.max(np.abs(path) / [SX, SY], 1); rad = w0 * (1 + .16 * wob) * (1 + .35 * np.clip((edge - .86) / .1, 0, 1))
    for (x, y), t, r in zip(path, tt, rad): pts.append((x, y, 0, r, t))
    pts = np.array(pts); pts[:, 2] = zt(pts[:, 0], pts[:, 1]) - pts[:, 3] * .30
    out = []                                                    # what runs down the sides
    for sgn, axis in ((-1, 1), (1, 0), (1, 1), (-1, 0)):
        near = np.where((pts[:, axis] * sgn > (SX if axis == 0 else SY) * .84))[0]
        if not len(near): continue
        spots = np.arange(-SX * .9, SX * .92, .165) + g.normal(size=len(np.arange(-SX * .9, SX * .92, .165))) * .035
        for s in spots:
            c = pts[near]; j = near[np.argmin(np.abs(c[:, 1 - axis] - s))]
            if abs(pts[j, 1 - axis] - s) > .06 or g.random() < .10: continue
            r = w0 * g.uniform(.62, .90); ln = g.choice([.22, .40, .62, .82], p=[.25, .3, .3, .15]) * g.uniform(.85, 1.15); e = (SX if axis == 0 else SY); m = int((e * .16 + .1 + ln) / (H * .8)); u = np.linspace(0, 1, m) * (e * .16 + .1 + ln)
            flat = e * .10; over = np.clip(u - flat, 0, None); ang = np.clip(over / .09, 0, 1) * math.pi / 2; p = e * .905 + np.minimum(u, flat) + .075 * np.sin(ang); z = np.full(m, 0.); z -= .075 * (1 - np.cos(ang)) + np.clip(over - .09, 0, None)
            other = s + .014 * np.sin(u * 7 + s * 9); xy = np.zeros((m, 2)); xy[:, axis] = p * sgn; xy[:, 1 - axis] = other; z += SZ + .008
            kk = np.clip(u / u[-1], 0, 1); rr = r * (1 - .30 * np.sin(kk * math.pi) ** 1 ) * (1 + .42 * np.exp(-((kk - 1) * u[-1] / (r * 1.5)) ** 2)) ; z = np.maximum(z, -SZ + .06); out.append(np.stack([xy[:, 0], xy[:, 1], z, rr, pts[j, 4] + .03 + (1 - (1 - kk) ** .6) * .17 * min(1, ln / .5 + .3)], 1))
    A = np.concatenate([pts] + out); A[:, 4] = np.clip(A[:, 4], 0, 1)
    tree = cKDTree(A[:, :3]); f = np.full(s3, .2, 'f'); band = np.where((d > -.09) & (d < .13)); C3 = np.stack([X[band[0]], Y[band[1]], Z[band[2]]], 1); D, I = tree.query(C3, k=6, distance_upper_bound=.16, workers=4)
    ok = np.isfinite(D); I[~ok] = 0; e = np.where(ok, D - A[I, 3], .2); f[band] = e.min(1); solidB = np.minimum(d + .004, .2); f = np.where(d < -.05, np.maximum(f, -.02), f)
    f = nd.gaussian_filter(f, 1.6); V, F = surface(np.pad(f, 0)); dd, I = tree.query(V, workers=4)
    mat = {'caramel': material('c', (.50, .165, .018), .16, coat=.6, sss=.55, crad=(1, .35, .06), sscale=.09, crough=.05), 'white': material('w', (.83, .70, .50), .26, coat=.35, sss=.45, crad=(1, .8, .5), sscale=.07, crough=.12),
           'fudge': material('f', (.040, .0115, .0045), .14, coat=.7, crough=.04, sss=.05)}[kind]
    ob = put('sauce', mesh('sauce', V, F, {'When': A[I, 4]}), mat); ob.matrix_world = TURN; P.append(ob)
    np.save(os.path.join(o.out, 'path.npy'), np.concatenate([pts[::12, :3], pts[::12, 4:5]], 1))

# ---------------------------------------------------------------- the table: same morning window for every picture
floor = put('floor', mesh('floor', [(-20, -20, -SZ), (20, -20, -SZ), (20, 20, -SZ), (-20, 20, -SZ)], [(0, 1, 2, 3)]), material('linen', (.62, .55, .47), .9)); floor.is_shadow_catcher = True; floor.visible_glossy = False
def light(loc, aim, size, power, col, sy=None, gloss=True):
    q = bpy.data.lights.new('l', 'AREA'); q.energy = power; q.color = col; q.size = size
    if sy: q.shape = 'RECTANGLE'; q.size_y = sy
    ob = bpy.data.objects.new('l', q); S.collection.objects.link(ob); ob.location = loc; ob.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); ob.visible_glossy = gloss
light((-3.4, 3.8, 3.4), (0, 0, .1), 2.2, 430, (1, .92, .80), 2.8); light((4.6, -.6, 2.0), (0, 0, 0), .9, 95, (1, .87, .72), 3.2); light((-3.6, -5, 2.6), (0, 0, -.1), 3.4, 150, (1, .95, .88), gloss=False)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; bg = next(n for n in W.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, .94, .86, 1); bg.inputs[1].default_value = .40
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; loc, aim = Vector((0, -10.4, 7.0)), Vector((0, 0, -.06)); co.location = loc; co.rotation_euler = (aim - loc).to_track_quat('-Z', 'Y').to_euler(); cam.sensor_width = 36; cam.lens = 36 * (aim - loc).length / 4.55
S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = o.spp; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.adaptive_threshold = .03; c.max_bounces = 6; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False
S.render.film_transparent = True; S.render.resolution_x = o.size; S.render.resolution_y = round(o.size * .84); S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .55
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
def shoot(p): S.render.filepath = os.path.abspath(p); bpy.ops.render.render(write_still=True)
if o.what == 'base': shoot(o.out); sys.exit()
os.makedirs(o.out, exist_ok=True); sauce(o.name) if o.name in ('caramel', 'white', 'fudge') else grains(o.name)
f = lambda n: os.path.join(o.out, n); shoot(f('full.png'))
if not os.environ.get('LOOK'):
    B.is_holdout = True; floor.hide_render = True; shoot(f('only.png'))
    # flat colours that say which grain it is, or when the sauce gets there
    bpy.context.view_layer.update(); S.view_settings.view_transform = 'Raw'; S.view_settings.look = 'None'; S.view_settings.exposure = 0; c.use_denoising = False; c.samples = 1; S.render.filter_size = .01; bg.inputs[1].default_value = 0
    m = bpy.data.materials.new('flat'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); e = N.new('ShaderNodeEmission'); out = N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0], out.inputs[0])
    if len(P) == 1: q = N.new('ShaderNodeAttribute'); q.attribute_name = 'When'; L.new(q.outputs['Color'], e.inputs[0])
    else: q = N.new('ShaderNodeObjectInfo'); L.new(q.outputs['Color'], e.inputs[0])
    for i, ob in enumerate(P): ob.color = ((i + 1) / 255, 0, 0, 1)
    bpy.context.view_layer.material_override = m; shoot(f('id.png'))
    from bpy_extras.object_utils import world_to_camera_view as see
    if len(P) == 1: q = np.load(f('path.npy')); np.save(f('path.npy'), np.array([(*[(lambda p: (p.x, 1 - p.y))(see(S, co, TURN @ Vector(r[:3])))][0], r[3]) for r in q]))
