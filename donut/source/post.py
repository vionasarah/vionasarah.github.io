"""Turn renders into web files: python post.py <renders folder> ../img

Expects hero.png, f-<flavour>.png, wheat.png and frames/000.png... Missing ones are skipped.
"""
import glob, os, sys
import numpy as np
from PIL import Image, ImageFilter

IN, OUT = (sys.argv[1:3] + ['', ''])[:2]
SHADOW = np.array([74, 40, 18.])       # shadows on ivory read as warm brown, never grey

def cutout(path, SHADOW=SHADOW):
    a = np.asarray(Image.open(path).convert('RGBA')).astype(float); al = a[..., 3:] / 255
    k = np.clip((1 - al) / .06, 0, 1) * np.clip(1 - a[..., :3].max(-1, keepdims=True) / 60, 0, 1); a[..., :3] += (SHADOW - a[..., :3]) * k
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]              # let the shadow melt away before the picture edge
    r = (np.abs(x / w - .5) * 2) ** 2.6 + (np.abs(y / h - .5) * 2) ** 2.6; f = np.clip((1 - r ** (1 / 2.6)) / .30, 0, 1); f = f * f * (3 - 2 * f)
    a[..., 3] = np.where(a[..., 3] < 250, a[..., 3] * f, a[..., 3]); return Image.fromarray(a.clip(0, 255).astype('uint8'))

def grade(path):                       # lens bloom, low-sun flare, a little contrast and grain
    i = Image.open(path).convert('RGB'); w, h = i.size; a = np.asarray(i).astype(float) / 255
    hi = Image.fromarray((np.clip((a - .62) / .38, 0, 1) * a * 255).astype('uint8'))
    b = sum(np.asarray(hi.filter(ImageFilter.GaussianBlur(w * r))).astype(float) / 255 * .35 for r in (.006, .03))
    y, x = np.mgrid[0:h, 0:w]; fl = np.exp(-((x / w - .10) / .55) ** 2 - ((y / h - .20) / .42) ** 2)[..., None] * np.array([1, .72, .40]) * .20
    a = 1 - (1 - a) * (1 - np.clip(b, 0, 1)) * (1 - fl); a += .10 * (a - .5) * (1 - np.abs(2 * a - 1)) * 2
    a += np.random.default_rng(1).normal(0, .008, (h, w, 1)); return Image.fromarray((a.clip(0, 1) * 255).astype('uint8'))

def calm(i, w):                        # denoise only the soft shadow: a third lighter, with no banding
    i = i.resize((w, round(w * i.height / i.width)), Image.LANCZOS); a = np.asarray(i).astype(float).copy(); al = a[..., 3]
    solid = np.asarray(Image.fromarray(((al >= 236) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) / 255.
    g = np.exp(-np.arange(-18, 19) ** 2 / (2 * (w / 140) ** 2)); g /= g.sum(); one = lambda v: np.convolve(np.pad(v, 18, 'edge'), g, 'valid')
    blur = lambda x: np.apply_along_axis(one, 1, np.apply_along_axis(one, 0, x))
    soft = blur(al * (1 - solid)) / np.maximum(blur(1 - solid), 1e-3); out = solid < .5
    a[..., 3] = np.where(out, soft, al); a[out, :3] = SHADOW; a[a[..., 3] < 2] = [*SHADOW, 0]
    return Image.fromarray(a.round().clip(0, 255).astype('uint8'))

def save(i, name, w, q, aq=85):
    p = os.path.join(OUT, name + '.webp'); os.makedirs(os.path.dirname(p), exist_ok=True)
    i.resize((w, round(w * i.height / i.width)), Image.LANCZOS).save(p, quality=q, alpha_quality=aq, method=6)

if __name__ == '__main__':
    if os.path.exists(IN + '/hero.png'):
        i = cutout(IN + '/hero.png'); save(i, 'hero', 1800, 86); save(i, 'hero-s', 900, 82)
        c = Image.new('RGBA', (1200, 630), (243, 235, 220, 255)); k = i.resize((840, round(840 * i.height / i.width)), Image.LANCZOS)
        c.alpha_composite(k, (180, (630 - k.height) // 2) if k.height <= 630 else (180, 0), (0, max(0, (k.height - 630) // 2))); c.convert('RGB').save(OUT + '/card.jpg', quality=88)
    for p in glob.glob(IN + '/f-*.png'):
        n = os.path.basename(p)[2:-4]; i = cutout(p); save(i, n, 1100, 84); save(i, n + '-s', 640, 80)
    if os.path.exists(IN + '/wheat.png'):
        i = grade(IN + '/wheat.png'); save(i, 'wheat', 2000, 80); save(i, 'wheat-s', 1100, 78)
    if os.path.exists(IN + '/wheat-tall.png'):
        i = grade(IN + '/wheat-tall.png'); save(i, 'wheat-tall', 1080, 82); save(i, 'wheat-tall-s', 720, 80)
    for p in sorted(glob.glob(IN + '/frames/*.png')):
        n = os.path.basename(p)[1:3]; i = cutout(p); save(calm(i, 1000), 'turn/' + n, 1000, 80, 100); save(calm(i, 760), 'turn-s/' + n, 760, 60, 100)
