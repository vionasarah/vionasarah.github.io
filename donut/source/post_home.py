"""Renders to web files for the landing page: python post_home.py <renders folder> ../home/img"""
import glob, os, sys
import numpy as np
from PIL import Image
from post import cutout, grade, SHADOW
IN, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
def have(n): return os.path.exists(f'{IN}/{n}.png') and os.path.getsize(f'{IN}/{n}.png') > 0
def save(i, n, w, q, aq=88): i.resize((w, round(w * i.height / i.width)), Image.LANCZOS).save(f'{OUT}/{n}.webp', quality=q, alpha_quality=aq, method=6)
raw = lambda n: Image.open(f'{IN}/{n}.png').convert('RGBA')

for n in ('h-bare', 'h-glaze', 'h-full', 'h-bite'):      # the opening, every state from the same camera
    if have(n): save(raw(n), n, 1400, 84); save(raw(n), n + '-s', 800, 82)
for k, seed in enumerate((3, 5, 8), 1):      # clouds: cropped, warmed where the sun is, a little rose in the shade
    if have(f'cloud{seed}'):
        i = raw(f'cloud{seed}'); i = i.crop((int(i.width * .299), 0, i.width, i.height)) if seed == 5 else i; i = i.crop(i.getchannel('A').point(lambda v: 255 * (v > 5)).getbbox()); a = np.asarray(i).astype(float); L = a[..., :3].mean(-1, keepdims=True) / 255; u = np.clip((L - .55) / .38, 0, 1); u = u * u * (3 - 2 * u)
        a[..., :3] = np.array([214, 196, 208]) * (1 - u) + np.array([255, 250, 242]) * u; a[..., 3] = np.clip(a[..., 3] * 1.02 - 3, 0, 255); save(Image.fromarray(a.astype('uint8')), f'cloud{k}', 1200, 80)
def patches(w, h, c, k, seed=4):      # which of k handfuls each little patch belongs to
    g = np.random.default_rng(seed); J = g.random((h // c + 4, w // c + 4, 2)); K = g.integers(0, k, J.shape[:2]); yy, xx = np.mgrid[:h, :w]; own = np.zeros((h, w), int); near = np.full((h, w), 1e9)
    for dy in range(3):
        for dx in range(3): cy, cx = yy // c + dy, xx // c + dx; d = (xx - (cx - 1 + J[cy, cx, 0]) * c) ** 2 + (yy - (cy - 1 + J[cy, cx, 1]) * c) ** 2; own = np.where(d < near, K[cy, cx], own); near = np.minimum(d, near)
    return own
def falls(src, out, w, h, c, q):      # crumbs that land in four falls
    a = np.array(raw(src).resize((w, h), Image.LANCZOS)); own = patches(w, h, c, 4)
    for k in range(4): b = a.copy(); b[own != k] = 0; Image.fromarray(b).save(f'{OUT}/{out}{k}.webp', quality=q, alpha_quality=85, method=6)
if have('h-crumbs'):
    falls('h-crumbs', 'h-crumbs', 900, 900, 10, 76); own = patches(500, 500, 34, 3)
    for k in range(3): m = np.zeros((500, 500, 4), 'uint8'); m[own == k] = 255; Image.fromarray(m).save(f'{OUT}/toss{k}.webp', lossless=True)
if have('hero'):
    a = np.array(raw('hero')); h = a.shape[0]; row = a[-1, :, 3] > 8           # drop anything the lower edge cuts through
    if row.any():
        x0, x1 = np.where(row)[0][[0, -1]]; y = h - 1
        while y > 0 and (a[y, x0 - 4:x1 + 5, 3] > 8).any(): y -= 1
        a[y:, max(0, x0 - 40):x1 + 41] = 0
    i = Image.fromarray(a); save(i, 'hero', 1700, 86); save(i, 'hero-s', 900, 82)
WIDE = dict(mill=900, bowl=1000, board=1200, pan=1200, fried=1000, box=1400)
for n in ['mill', 'bowl', 'bowl-flour', 'bowl-dough', 'board', 'slab', 'slab-cut', 'pan', 'pan-raw', 'pan-gold', 'fried', 'glazed', 'box']:
    if have(n): save(cutout(f'{IN}/{n}.png'), n, WIDE.get(n) or WIDE.get(n.split('-')[0]) or dict(slab=1200, glazed=1000)[n.split('-')[0]], 82)
for n, w in dict(cutter=1200, ring=1200, ball=600, butter=360, egg=360, milk=300, pour=400).items():
    if have(n): save(raw(n), n, w, 84)
for p in glob.glob(IN + '/over-*.png') + glob.glob(IN + '/plain-*.png') + glob.glob(IN + '/top-*.png'):
    n = os.path.basename(p)[:-4]
    if os.path.getsize(p): save(raw(n) if n.startswith('top') else cutout(p), n, 560 if n.startswith('over') else 1000, 82)
for n in ('chocolate', 'matcha'):      # in the box these two are glaze only
    if have('plain-' + n): save(cutout(f'{IN}/plain-{n}.png'), 'over-' + n, 560, 84)
for n in ('field', 'field-tall'):
    if have(n): save(grade(f'{IN}/{n}.png'), n, 1800 if n == 'field' else 900, 80)
for n in ('ear', 'ear-tall'):
    if have(n): save(raw(n), n, 1800 if n == 'ear' else 900, 84)
for n in ('light1', 'light2', 'light3'):      # only the shadows matter: the brightest plaster becomes white
    if have(n): a = np.asarray(raw(n).convert('L')).astype(float); a = np.clip(a / np.percentile(a, 90), 0, 1) ** 1.25; Image.fromarray((a * 255).astype('uint8')).resize((1400, 875), Image.LANCZOS).save(f'{OUT}/{n}.webp', quality=62, method=6)
fr = sorted(glob.glob(IN + '/wheel/*.png'))
if len(fr) == 10:
    ims = [Image.open(p).convert('RGBA') for p in fr]; w, h = ims[0].size; a = np.max([np.asarray(i)[..., 3] for i in ims], 0) > 8; ys, xs = np.where(a); cx, cy = (xs[0:].min() + xs.max()) / 2, (ys.min() + ys.max()) / 2; s = max(xs.max() - xs.min(), ys.max() - ys.min()) + 8; b = tuple(int(round(v)) for v in (cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2))
    sheet = Image.new('RGBA', (4400, 440)); [sheet.paste(i.crop(b).resize((440, 440), Image.LANCZOS), (k * 440, 0)) for k, i in enumerate(ims)]; sheet.save(f'{OUT}/wheel.webp', quality=82, method=6)
    print('WHEEL x,y,s of 1000x1200:', [round(v * 1000 / w) for v in (b[0], b[1], s)])
