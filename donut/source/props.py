"""The tools between the field and the box: mill, bowl, board and cutter, pan, box, and the painted light.

  python props.py --what mill --out mill.png --spp 48

Every state of one object shares one camera, so the pictures lie exactly over each other.
"""
import argparse, math, os
import numpy as np
import bpy, bmesh
from mathutils import Matrix, Vector

A = argparse.ArgumentParser(); A.add_argument('--what', required=True); A.add_argument('--out', required=True)
A.add_argument('--size', type=int, nargs=2); A.add_argument('--spp', type=int, default=32); A.add_argument('--turns', type=int, default=0, help='wheel: number of frames in one spoke step'); o = A.parse_args()
TAU = math.tau; W = o.what
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; rng = np.random.default_rng(5)

def mat(name, col, rough, metal=0., coat=0., sss=0., trans=0., ior=1.5, bump=(), vary=None, aniso=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); I = b.inputs
    for k, v in {'Base Color': (*col, 1), 'Roughness': rough, 'Metallic': metal, 'Coat Weight': coat, 'Coat Roughness': .06, 'Subsurface Weight': sss, 'Subsurface Scale': .08, 'Transmission Weight': trans, 'IOR': ior, 'Anisotropic': aniso}.items(): I[k].default_value = v
    I['Subsurface Radius'].default_value = (1, .6, .35); co = N.new('ShaderNodeTexCoord').outputs['Object']; prev = None
    def noise(scale, stretch=None):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 7; src = co
        if stretch: p = N.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = stretch; L.new(co, p.inputs[0]); src = p.outputs[0]
        L.new(src, n.inputs['Vector']); return n.outputs[0]
    if vary:
        r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7; r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = vary[1:3]; L.new(noise(vary[0], vary[3] if len(vary) > 3 else None), r.inputs[0])
        x = N.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs[0].default_value = col; L.new(r.outputs[0], x.inputs['Scale']); L.new(x.outputs[0], I['Base Color'])
    for scale, dist, *st in bump:
        p = N.new('ShaderNodeBump'); p.inputs['Distance'].default_value = dist; L.new(noise(scale, st[0] if st else None), p.inputs['Height'])
        if prev: L.new(prev, p.inputs['Normal'])
        prev = p.outputs[0]
    if prev: L.new(prev, I['Normal'])
    return m
brass = mat('brass', (.80, .50, .17), .24, 1, bump=[(5, .010)], vary=(3, .82, 1.1)); steel = mat('steel', (.62, .60, .57), .26, 1, bump=[(9, .006, (1, 30, 30))])
enamel = mat('enamel', (.030, .075, .056), .30, coat=.8, bump=[(2.2, .004)], vary=(2, .88, 1.14)); wood = mat('wood', (.36, .165, .062), .45, coat=.15, bump=[(4, .02, (1.2, 14, 14))], vary=(3, .55, 1.35, (1, 11, 11)))
dark = mat('dark', (.012, .010, .008), .8); clay = mat('ceramic', (.80, .72, .60), .22, coat=.6, vary=(38, .93, 1.05), bump=[(2, .02)])
flour = mat('flour', (.88, .82, .71), .95, sss=.3, bump=[(5, .05), (30, .02), (130, .006)]); dough = mat('dough', (.74, .47, .19), .50, sss=.25, coat=.10, bump=[(4, .035), (22, .008)], vary=(4, .92, 1.06))
copper = mat('copper', (.80, .32, .16), .22, 1, bump=[(8, .008)], vary=(4, .75, 1.12))

def add(m, mt, loc=(0, 0, 0), rot=None, k=None, bevel=0.):
    m.materials.append(mt); m.shade_smooth(); ob = bpy.data.objects.new(m.name, m); S.collection.objects.link(ob); M = Matrix.Translation(loc)
    if rot: M = M @ Matrix.Rotation(rot[0], 4, rot[1])
    if k: M = M @ Matrix.Diagonal((*k, 1))
    ob.matrix_world = M
    if bevel:
        b = ob.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 5; b.harden_normals = True
    return ob
def mesh(V, Q): m = bpy.data.meshes.new('m'); m.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, q)) for q in Q]); return m
def box(w, d, h, mt, loc, bevel=.03, rot=None):
    x, y, z = w / 2, d / 2, h / 2; V = [(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)]
    return add(mesh(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]), mt, loc, rot, bevel=bevel)
def lathe(P, mt, loc=(0, 0, 0), rot=None, n=160, k=None, smooth=12):   # P: (radius, height), softened corners
    P = np.array(P, float)
    if smooth:
        Q = [P[0]]
        for i in range(1, len(P) - 1):
            a, b, c = P[i - 1:i + 2]; r = min(.03, np.linalg.norm(b - a) * .4, np.linalg.norm(c - b) * .4); s = b + (a - b) / np.linalg.norm(a - b) * r; e = b + (c - b) / np.linalg.norm(c - b) * r
            Q += [(1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e for t in np.linspace(0, 1, 6)]
        P = np.array(Q + [P[-1]])
    a = np.arange(n) / n * TAU; V = np.stack([P[:, None, 0] * np.cos(a), P[:, None, 0] * np.sin(a), np.repeat(P[:, None, 1], n, 1)], -1).reshape(-1, 3); i = np.arange(len(P) - 1)[:, None]; j = np.arange(n)[None]
    return add(mesh(V, np.stack([i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j], -1).reshape(-1, 4)), mt, loc, rot, k)
def torus(R, r, mt, loc=(0, 0, 0), rot=None, k=None, f=None):
    u, v = np.meshgrid(np.arange(200) / 200 * TAU, np.arange(64) / 64 * TAU, indexing='ij'); q = r * (1 + (f(u, v) if f else 0)); x = R + q * np.cos(v); V = np.stack([x * np.cos(u), x * np.sin(u), q * np.sin(v)], -1).reshape(-1, 3)
    i, j = np.arange(200)[:, None], np.arange(64)[None]; return add(mesh(V, np.stack([i * 64 + j, (i + 1) % 200 * 64 + j, (i + 1) % 200 * 64 + (j + 1) % 64, i * 64 + (j + 1) % 64], -1).reshape(-1, 4)), mt, loc, rot, k)
def relief(f, R, mt, loc=(0, 0, 0), n=520):                  # a round height field
    r = np.linspace(0, 1, n // 2) * R; a = np.arange(n) / n * TAU; rr, aa = np.meshgrid(r, a, indexing='ij'); X, Y = rr * np.cos(aa), rr * np.sin(aa); V = np.stack([X, Y, f(X, Y, rr, aa)], -1).reshape(-1, 3); i = np.arange(len(r) - 1)[:, None]; j = np.arange(n)[None]
    return add(mesh(V, np.stack([i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n], -1).reshape(-1, 4)), mt, loc)
def wob(seed, n=9, k=5):
    g = np.random.default_rng(seed); a, b, p = g.uniform(-k, k, n), g.uniform(-k, k, n), g.uniform(0, TAU, n); return lambda x, y: sum(np.cos(a[i] * x + b[i] * y + p[i]) for i in range(n)) / n ** .5
def kernels(P, seed=1, size=.052):      # wheat grains lying every way
    g = np.random.default_rng(seed); u, v = np.meshgrid(np.arange(14) / 14 * TAU, np.linspace(0, math.pi, 10), indexing='ij'); E = np.stack([np.cos(u) * np.sin(v) * .46, np.sin(u) * np.sin(v) * .46, np.cos(v)], -1); E[..., 1] += .30 * np.exp(-(E[..., 0] / .13) ** 2) * (E[..., 1] < 0) * np.sin(v); E = E.reshape(-1, 3)
    i, j = np.arange(14)[:, None], np.arange(9)[None]; F = np.stack([i * 10 + j, i * 10 + j + 1, (i + 1) % 14 * 10 + j + 1, (i + 1) % 14 * 10 + j], -1).reshape(-1, 4); V, Q = [], []
    for k, q in enumerate(P): R = np.array(Matrix.Rotation(g.uniform(0, TAU), 3, 'Z') @ Matrix.Rotation(g.uniform(.6, 2.4), 3, 'X') @ Matrix.Rotation(g.uniform(0, TAU), 3, 'Z')); V.append(E @ R.T * size * g.uniform(.85, 1.15) + q); Q.append(F + k * len(E))
    return add(mesh(np.concatenate(V), np.concatenate(Q)), mat('grain', (.50, .235, .055), .40, coat=.25, sss=.1, vary=(9, .7, 1.3)))
puff = lambda u, v: .05 * np.cos(2 * u + 1) * .4 + .03 * np.cos(3 * u + v) + .02 * np.cos(5 * u - 2 * v)

floor = None; size, elev, dist, lens, aim = (900, 900), 0, 14, 90, (0, 0, 0)
if W in ('mill', 'wheel'):
    size, elev, aim, lens = (1000, 1200), 5, (.24, 0, .08), 146; hub = (1.02, -.86, -.12)
    if W == 'mill':
        # body with a window onto the rollers
        for x in (-.86, .86): box(.42, 1.3, 1.9, enamel, (x, 0, -.12), .07)
        box(1.5, 1.3, .44, enamel, (0, 0, .61), .06); box(1.5, 1.3, .36, enamel, (0, 0, -.89), .06); box(1.4, .1, 1.3, mat('inside', (.10, .062, .036), .7), (0, .5, -.1), 0); box(2.34, 1.42, .10, brass, (0, 0, .87), .03); box(2.34, 1.42, .10, brass, (0, 0, -1.10), .03)
        for x in (-.33, .33):
            lathe([(0, -.6), (.315, -.6), (.315, .6), (0, .6)], steel, (x, 0, -.12), (math.pi / 2, 'X'))
            lathe([(0, 0), (.09, 0), (.09, .06), (0, .06)], brass, (x, -.6, -.12), (math.pi / 2, 'X'))
        lathe([(.20, 0), (.24, .06), (.40, .10), (1.02, .92), (1.10, .95), (1.10, 1.0), (1.0, 1.0), (.36, .14)], brass, (0, 0, .92), k=(1, .72, 1))
        lathe([(.16, -.62), (.30, -.10), (.42, 0), (.38, 0), (.27, -.10), (.13, -.60)], brass, (0, 0, -1.15), k=(1, .7, 1))
        lathe([(0, 0), (.15, 0), (.15, .4), (0, .4)], brass, (hub[0], -.45, hub[2]), (math.pi / 2, 'X'))
        for x in (-.33, .33):
            torus(.225, .012, brass, (x, -.602, -.12), (math.pi / 2, 'X'))
            for k in range(6): lathe([(0, .03), (.018, .026), (.024, 0)], brass, (x + .165 * math.cos(k * TAU / 6 + .3), -.6, -.12 + .165 * math.sin(k * TAU / 6 + .3)), (math.pi / 2, 'X'), 24, smooth=0)
        for x in (-.665, .665): box(.05, .05, 1.15, brass, (x, -.655, -.16), .014)      # a brass frame round the window
        for z in (.40, -.72): box(1.38, .05, .05, brass, (0, -.655, z), .014)
        g = np.random.default_rng(4); a, q = g.uniform(0, TAU, 1500), np.sqrt(g.uniform(0, 1, 1500)); kernels(np.stack([q * np.cos(a) * .99, q * np.sin(a) * .70, 1.86 + .20 * (1 - q ** 2) + g.uniform(-.02, .02, 1500)], -1))
        m = 70; z = g.uniform(.02, .42, m); kernels(np.stack([g.normal(size=m) * (.03 + .16 * np.clip(z, 0, 1)), g.uniform(-.55, .1, m), z], -1), 2, .046)
        lathe([(0, 0), (.62, 0), (.64, .012), (.62, .026), (0, .026)], brass, (0, -.648, .61), (math.pi / 2, 'X'), k=(1, .23, 1))      # maker's plate
        t = bpy.data.curves.new('name', 'FONT'); t.body = 'HALM'; t.align_x = t.align_y = 'CENTER'; t.size = .25; t.extrude = .008; t.offset = .0055; t.space_character = 1.3
        try: t.font = bpy.data.fonts.load(os.environ.get('PLATE') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../fonts/imbue.woff2'))
        except Exception as e: print('plate font', e)
        t.materials.append(mat('ink', (.03, .05, .035), .5)); tx = bpy.data.objects.new('name', t); S.collection.objects.link(tx); tx.location = (0, -.682, .605); tx.rotation_euler.x = math.pi / 2
        for x, z in [(sx * x, z) for sx in (-1, 1) for x in (1.0, .72) for z in (.6, -.85)] + [(1.0, .25), (-1.0, .25), (-1.0, -.5)]: lathe([(0, .05), (.03, .045), (.045, 0)], brass, (x, -.655, z), (math.pi / 2, 'X'), 32, smooth=0)
    else:
        size = (1000, 1200); spin = bpy.data.objects.new('spin', None); S.collection.objects.link(spin); spin.location = hub
        torus(.70, .052, brass, hub, (math.pi / 2, 'X')); lathe([(0, 0), (.15, 0), (.17, .05), (.13, .13), (.06, .15), (0, .15)], brass, (hub[0], hub[1] + .05, hub[2]), (math.pi / 2, 'X'), 64)
        for i in range(6): lathe([(.045, .1), (.026, .35), (.036, .68)], brass, hub, (i * TAU / 6, 'Y'), 32, smooth=0)
        for ob in list(S.collection.objects)[1:]: ob.parent = spin; ob.matrix_parent_inverse = Matrix.Translation(-Vector(hub))
elif W in ('bowl', 'bowl-flour', 'bowl-dough'):
    size, elev, aim, lens, floor = (1100, 900), 24, (.12, 0, .44), 116, 0
    lathe([(0, .02), (.44, .02), (.46, 0), (.52, 0), (.56, .08), (.98, .42), (1.25, .92), (1.30, 1.06), (1.26, 1.10), (1.21, 1.05), (1.12, .86), (.86, .42), (.40, .14), (0, .10)], clay); lathe([(.40, -.004), (.445, .016), (.462, -.004), (.525, -.004), (.545, .040), (.530, .044)], mat('raw', (.42, .22, .12), .85, bump=[(40, .004)]))
    if W == 'bowl-flour': w = wob(2); relief(lambda x, y, r, a: .72 + .46 * np.exp(-(r / .52) ** 1.6) + .018 * w(3 * x, 3 * y) - .1 * r, 1.075, flour)
    if W == 'bowl-dough': w = wob(3); relief(lambda x, y, r, a: .66 + .62 * np.sqrt(np.clip(1 - (r / 1.0) ** 2, 0, 1)) + .016 * w(2 * x, 2 * y), 1.0, dough)
elif W in ('board', 'slab', 'slab-cut', 'cutter', 'ring'):
    size, elev, aim, lens, floor = (1300, 1000), 34, (0, 0, .16), 104, -.16
    if W in ('board', 'slab', 'slab-cut'):
        lathe([(0, -.16), (1.93, -.16), (1.98, -.12), (1.98, -.03), (1.94, 0), (0, 0)], wood, k=(1.06, .86, 1)); w, e = wob(4), wob(6, 6, 3); cut = W == 'slab-cut'
        def f(x, y, r, a):
            R = 1.52 + .045 * np.cos(2 * a + 1) + .03 * np.cos(3 * a); t = np.clip((R - r) / .14, 0, 1); z = .20 * np.sqrt(1 - (1 - t) ** 2) + .010 * w(2 * x, 2 * y) * t
            if cut: z = np.where((r > .27) & (r < .86), .004, z)
            return np.where(r > R, -.01, z)
        if W != 'board': relief(f, 1.62, dough, n=900)
        g = np.random.default_rng(8); V, Q = [], []
        import itertools
        for i in range(16000):
            a = g.uniform(0, TAU); r = 1.50 + abs(g.normal()) * (.17 + .06 * math.cos(2 * a + 2) + .05 * math.cos(5 * a)); r = min(r, 1.98 - .02 * g.random()); s = .0022 + .0045 * g.random() ** 3; x, y = r * math.cos(a), r * math.sin(a) * .87; b = len(V); V += [(x - s, y - s, .002), (x + s, y - s, .002), (x + s, y + s, .002), (x - s, y + s, .002), (x, y, s)]; Q += [(b, b + 1, b + 4), (b + 1, b + 2, b + 4), (b + 2, b + 3, b + 4), (b + 3, b, b + 4)]
        m = bpy.data.meshes.new('dust'); m.from_pydata(V, [], Q); add(m, flour)
    if W == 'cutter':
        floor = None; lathe([(.86, 0), (.86, .56), (.885, .58), (.885, .55), (.872, .53), (.872, 0)], brass, n=240); lathe([(.255, 0), (.255, .56), (.27, .56), (.27, 0)], brass)
        for i in range(3): box(.62, .07, .035, brass, (math.cos(i * TAU / 3 + .5) * .56, math.sin(i * TAU / 3 + .5) * .56, .55), .012, (i * TAU / 3 + .5, 'Z'))
        lathe([(.03, .5), (.03, .74), (.09, .78), (.16, .90), (.15, 1.02), (.09, 1.09), (0, 1.11)], wood, n=80)
        lathe([(0, .54), (.27, .54), (.27, .57), (0, .58)], brass)
    if W == 'ring': floor = None; torus(.565, .285, dough, (0, 0, .10), k=(1, 1, .42), f=puff)
elif W in ('pan', 'pan-raw', 'pan-gold'):
    size, elev, aim, lens, floor = (1300, 1050), 40, (0, 0, -.10), 96, -.62
    lathe([(0, -.6), (1.56, -.6), (1.66, -.52), (1.78, .30), (1.84, .33), (1.84, .37), (1.76, .37), (1.70, .28), (1.58, -.46), (0, -.52)], copper, n=240)
    for sx in (-1, 1): torus(.30, .055, brass, (sx * 1.98, 0, .18), (math.pi / 2 * .75, 'X'), (.8, 1, 1))
    w = wob(12, 14, 9); hot = W != 'pan'; oil = mat('oil', (.80, .34, .035), .04, coat=1, trans=.55, ior=1.47, vary=(2, .8, 1.1))
    relief(lambda x, y, r, a: .02 + (.0035 if hot else .002) * w(.8 * x, .8 * y), 1.69, oil)
    if hot:
        gold = W == 'pan-gold'; skin = mat('skin', (.50, .195, .045), .5, sss=.2, coat=.15, bump=[(6, .03), (30, .01)], vary=(5, .65, 1.35)) if gold else dough
        torus(.62, .36 if gold else .33, skin, (0, 0, .13), k=(1, 1, .72), f=puff)
        if gold: torus(.62, .366, mat('line', (.80, .52, .22), .5, sss=.2), (0, 0, .10), k=(1.004, 1.004, .16), f=puff)
        foam = mat('foam', (.95, .60, .20), .08, coat=1, sss=.35); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=1); iv = np.array([x.co[:] for x in b.verts]); it = np.array([[x.index for x in q.verts] for q in b.faces]); b.free(); g = np.random.default_rng(3); V, Q = [], []
        for i in range(6500 if gold else 4600):
            a = g.uniform(0, TAU); inner = g.random() < .22; r = (.25 - abs(g.normal()) * .05) if inner else (.98 if gold else .955) + abs(g.normal()) * (.085 + .045 * math.cos(3 * a) + .03 * math.cos(7 * a + 1)); s = .006 + .024 * g.random() ** 2.6
            V.append(iv * s + (r * math.cos(a), r * math.sin(a), .03)); Q.append(it + i * len(iv))
        add(mesh(np.concatenate(V), np.concatenate(Q)), foam)
elif W in ('ball', 'butter', 'egg'):
    size, elev, dist, lens = (600, 600), 24, 14, 190
    if W == 'ball': w = wob(3); u, v = np.meshgrid(np.arange(160) / 160 * TAU, np.linspace(0, math.pi, 90), indexing='ij'); d = np.stack([np.cos(u) * np.sin(v), np.sin(u) * np.sin(v), np.cos(v) * .74], -1); q = .95 * (1 + .022 * w(2 * d[..., 0] + d[..., 2], 2 * d[..., 1])); V = (d * q[..., None]).reshape(-1, 3); i, j = np.arange(160)[:, None], np.arange(89)[None]; add(mesh(V, np.stack([i * 90 + j, i * 90 + j + 1, (i + 1) % 160 * 90 + j + 1, (i + 1) % 160 * 90 + j], -1).reshape(-1, 4)), dough)
    if W == 'butter': box(1.25, .72, .62, mat('butter', (.90, .62, .17), .34, sss=.4, coat=.25, bump=[(3, .02)]), (0, 0, 0), .06, (.5, 'Z')).matrix_world @= Matrix.Rotation(.35, 4, 'X')
    if W == 'egg':
        lathe([(0, -.86)] + [(.62 * math.sin(a) * (1 - .13 * math.cos(a)), -.80 * math.cos(a)) for a in np.linspace(.08, math.pi - .08, 60)] + [(0, .86 * .94)], mat('shell', (.72, .42, .25), .55, sss=.15, bump=[(60, .002)], vary=(30, .94, 1.05)), rot=(.5, 'Y'), smooth=0)
elif W in ('pour', 'milk'):
    size, elev, aim, lens = (500, 1000), 6, (0, 0, 0), 232
    ganache = mat('glaze', *(((.80, .15, .235), .10) if W == 'pour' else ((.88, .84, .76), .16)), coat=.7, sss=.25); z = np.linspace(2.2, -2.2, 120); a = np.arange(96) / 96 * TAU; wd = .20 + .26 * np.clip((z + 2.2) / 4.4, 0, 1) ** 1.6 + .012 * np.sin(z * 5)
    V = np.stack([wd[:, None] * np.cos(a) * (1 + .05 * np.cos(5 * a)) + .02 * np.sin(z * 2)[:, None], wd[:, None] * np.sin(a) * .55 * (1 + .10 * np.cos(7 * a)), np.repeat(z[:, None], 96, 1)], -1).reshape(-1, 3); i, j = np.arange(119)[:, None], np.arange(96)[None]
    add(mesh(V, np.stack([i * 96 + j, i * 96 + (j + 1) % 96, (i + 1) * 96 + (j + 1) % 96, (i + 1) * 96 + j], -1).reshape(-1, 4)), ganache)
elif W == 'box':
    size, elev, aim, lens, dist, floor = (1500, 1040), 89.9, (0, 0, 0), 118, 15.5, 0
    card = mat('card', (.055, .018, .012), .55, bump=[(60, .003)], vary=(2, .9, 1.1)); paper = mat('paper', (.86, .72, .60), .75, bump=[(50, .003)])
    c, t, h = 1.06, .045, .62; X, Y = 3 * c, 2 * c
    box(X + 2 * t, Y + 2 * t, .05, paper, (0, 0, .025), 0)
    e = t * .75; foil = mat('foil', (.86, .58, .26), .22, 1)
    for y in (-Y / 2, Y / 2): box(X + 4 * e, 2 * e, h, card, (0, y, h / 2), .006); box(X + 4 * e - .035, .020, .012, foil, (0, y, h + .003), .003)      # a foil line on the rim
    for x in (-X / 2, X / 2): box(2 * e, Y - 2 * e, h, card, (x, 0, h / 2), .001); box(.020, Y, .012, foil, (x, 0, h + .003), .003)
    box(X, .022, h * .62, paper, (0, 0, h * .31), .004)
    for x in (-c / 2, c / 2): box(.022, Y, h * .62, paper, (x, 0, h * .31), .004)
elif W.startswith('light'):
    size, elev, aim, lens, dist = (1600, 1000), 89.9, (0, 0, 0), 50, 14
    wall = mat('plaster', (.80, .80, .80), .95, bump=[(1.1, .10), (4, .035), (28, .006)]); bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.data.materials.append(wall)
    def blade(P, w, z): n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); Nn = np.stack([-T[:, 1], T[:, 0]], 1); q = np.linspace(0, 1, n); k = (w * np.sin(math.pi * q ** .8) ** .8)[:, None]; add(mesh([(*p, z) for p in np.concatenate([P + Nn * k, P - Nn * k])], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]), dark)
    g = np.random.default_rng(int(W[-1])); kind = W[-1]
    if kind in '13':
        for x in np.arange(-9, 9.1, 3.0): box(.24, .1, 24, dark, (x, 0, 3.4), 0, (math.pi / 2, 'X'))
        for y in np.arange(-9, 9.1, 3.6): box(24, .24, .1, dark, (0, y, 3.4), 0)
    for i in range({'1': 16, '2': 30, '3': 9}[kind]):       # wheat or olive branches outside the window
        x0, y0, a = g.uniform(-8, 8), g.uniform(-9, -4), g.normal() * .28; L = g.uniform(6, 11); t = np.linspace(0, 1, 40); lean = g.normal() * .9; P = np.stack([x0 + L * (math.sin(a) * t + lean * .3 * t * t), y0 + L * math.cos(a) * t], 1); z = g.uniform(1.4, 3.2); blade(P, .035, z)
        for j in range(26 if kind != '2' else 20):
            if kind != '2': q = .70 + .30 * j / 26; ll, sp, ww = .62, .30, .085
            else: q = .15 + .85 * j / 20; ll, sp, ww = g.uniform(.8, 1.3), .95, .17
            i0 = min(38, int(q * 39)); d = P[i0 + 1] - P[i0]; th = math.atan2(d[1], d[0]) + (sp if j % 2 else -sp) + g.normal() * .1; s = np.linspace(0, 1, 12)[:, None]; blade(P[i0] + s * ll * np.array([math.cos(th), math.sin(th)]) , ww, z)

def lamp(loc, power, s, col, sy=None, gloss=True):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = power; d.color = col; d.size = s
    if sy: d.shape = 'RECTANGLE'; d.size_y = sy
    ob = bpy.data.objects.new('l', d); S.collection.objects.link(ob); ob.location = loc; ob.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); ob.visible_glossy = gloss
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, .93, .84, 1); bg.inputs[1].default_value = .42
if W.startswith('light'):
    d = bpy.data.lights.new('s', 'SUN'); d.energy = 3.2; d.angle = math.radians(3.6); ob = bpy.data.objects.new('s', d); S.collection.objects.link(ob); ob.rotation_euler = Vector((-.62, .42, 1)).to_track_quat('Z', 'Y').to_euler(); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .55
    for x in S.collection.objects:
        if x.data and x.name != 'Plane' and x.type == 'MESH': x.visible_camera = False
else:
    top = W == 'box'; lamp((-3.6, 3.4 if not W in ('mill', 'wheel', 'pour', 'milk') else -2.6, 4.6), 420, 2.0, (1, .90, .77), 2.6); lamp((4.6, .2, 2.4), 120, .8, (1, .84, .66), 3.4); lamp((-1.2, -5.5, 3.4), 110, 4, (1, .95, .88), gloss=W in ('mill', 'wheel', 'cutter'))
if floor is not None:
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, floor)); f = bpy.context.object; f.is_shadow_catcher = True; f.visible_glossy = False; f.data.materials.append(mat('linen', (.86, .80, .70), .9))
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; e = math.radians(elev); co.location = Vector(aim) + Vector((0, -math.cos(e), math.sin(e))) * dist
co.rotation_euler = (Vector(aim) - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.lens = lens; cam.sensor_fit = 'HORIZONTAL'
S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = o.spp; c.use_denoising = True; c.adaptive_threshold = .03; c.max_bounces = 8; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False
S.render.film_transparent = True; S.render.use_persistent_data = True; S.render.resolution_x, S.render.resolution_y = o.size or size
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
def shoot(p): S.render.filepath = os.path.abspath(p); bpy.ops.render.render(write_still=True)
if o.turns:
    os.makedirs(o.out, exist_ok=True)
    for i in range(o.turns): spin.rotation_euler.y = i / o.turns * TAU / 6; shoot(os.path.join(o.out, '%02d.png' % i))
else: shoot(o.out)
if W in ('mill', 'wheel'):
    from bpy_extras.object_utils import world_to_camera_view as see
    print('HUB', [round(v, 4) for v in see(S, co, Vector((1.02, -.86, -.12)))[:2]], 'RIM', [round(v, 4) for v in see(S, co, Vector((1.72, -.86, -.12)))[:2]])
