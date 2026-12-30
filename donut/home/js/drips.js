/* Cream that drips by itself. Every drip is a thread of thick liquid cut into slices: the weight below stretches
   a slice, stickiness resists, surface tension keeps the end round. It swells, sags, draws out, parts and falls,
   and the stub is pulled back up. No two are alike. Colour comes from cap.webp, a ball of the same cream rendered
   in the same light: the way a point on the drip faces decides which point of the ball it shows. */
const rand = (a, b) => a + Math.random() * (b - a), PART = .15;

class Drip {
  constructor(o) { Object.assign(this, { rate: 2.1, G: 2.2, MU: 1.8, ST: .55, wait: 0, len: 1 }, o); this.fell = []; this.seed() }
  seed() { const n = 16; this.h = Array(n).fill(.36 / n); this.vol = this.h.map((h, i) => { const u = (i + 1) / n; return Math.PI * (1 - (1 - u) ** 2) * h * .95 }); this.feed = 0; this.snap = 0 }
  step(dt) {
    for (const f of this.fell) { f.v += 34 * dt; f.y += f.v * dt; const big = f.vol.reduce((m, v, i) => Math.max(m, Math.sqrt(v / f.h[i] / Math.PI)), 0); f.h = f.h.map((h, i) => { const r = Math.sqrt(f.vol[i] / h / Math.PI); return r < big * .6 ? h * Math.exp(-9 * dt) : h }) }
    this.fell = this.fell.filter(f => f.y * this.w + this.y < 1.7); if (this.wait > 0) { this.wait -= dt; return }
    const { h, vol, G, MU, ST } = this, n = h.length; let W = 0, z = 0, big = 0; const r = vol.map((v, i) => Math.sqrt(v / h[i] / Math.PI)); for (let i = 0; i < n >> 1; i++) big = Math.max(big, r[i]); this.snap = Math.max(0, this.snap - dt);
    let thin = 9, at = -1;
    for (let i = 0; i < n; i++) {
      const A = Math.PI * r[i] ** 2; W += vol[i] * G; let e = (W - vol[i] * G / 2 - Math.PI * ST * r[i]) / (3 * MU * A); z += h[i];
      if (z < 1.15 * big) e = Math.min(e, .15) * .15; if (this.snap && r[i] < .55) e = -7; h[i] *= Math.exp(Math.max(-8, Math.min(30, e)) * dt);
      if (z > 2 * big && i < n - 3 && r[i] < thin) { thin = r[i]; at = i }
    }
    this.feed += this.rate * dt; if (this.feed > .05) { vol.push(this.feed); h.push(this.feed / Math.PI); this.feed = 0 }
    if (thin < PART && !this.snap) {      // it parts: the end falls, the stub springs back and slowly fills again
      const top = h.slice(at).reduce((a, b) => a + b, 0), len = h.slice(0, at).reduce((a, b) => a + b, 0); this.fell.push({ y: top + len, v: 5, h: h.splice(0, at), vol: vol.splice(0, at) }); this.snap = .5; this.rate = rand(.4, .95);
    }
  }
  bodies() { return [{ end: this.wait > 0 ? 0 : this.h.reduce((a, b) => a + b, 0), h: this.h, vol: this.vol, root: true }, ...this.fell.map(f => ({ end: f.y, h: f.h, vol: f.vol }))].filter(b => b.end) }
  paint(c, W, cap, floor, fade) {
    const N = cap.naturalWidth, w = this.w * W, x = this.x * W;
    for (const b of this.bodies()) {
      const end = this.y * W + b.end * w, n = b.h.length, r = b.vol.map((v, i) => Math.sqrt(v / b.h[i] / Math.PI)); let big = 0, V = 0, z = 0, q = 0; for (let i = 0; i < n && V < 4.4; i++) { big = Math.max(big, r[i]); if (r[i] < .6 * big || (i > 3 && z > 2.1 * q)) break; V += b.vol[i]; z += b.h[i]; q = Math.cbrt(V * 3 / 4 / Math.PI) }
      const R = Math.max(q, r[0] * 1.05) * w, mid = end - R;      // surface tension gathers the end into a ball
      const len = b.h.reduce((a, x) => a + x, 0) * w, top = end - len, rows = Math.max(2, Math.ceil(end - top)), neck = new Float32Array(rows + 1); let k = 0; z = 0;
      for (let y = 0; y <= rows; y++) { while (k < n - 1 && z + b.h[k] * w < y) z += b.h[k++] * w; neck[y] = r[k] * w }      // y counts up from the tip
      for (let pass = 0; pass < 3; pass++) { const g = Math.max(1, Math.round(w * .28)), a = neck.slice(); let sum = 0; for (let y = -g; y <= g; y++) sum += a[Math.max(0, Math.min(rows, y))]; for (let y = 0; y <= rows; y++) { neck[y] = sum / (2 * g + 1); sum += a[Math.min(rows, y + g + 1)] - a[Math.max(0, y - g)] } }
      const shape = y => { const d = end - y, ball = R * R - (y - mid) ** 2, up = mid - y; const e = Math.min(1, Math.max(0, up / (R * 1.2))); let a = neck[Math.max(0, Math.min(rows, Math.round(d)))] * e * (2 - e); if (!b.root) a *= Math.sqrt(Math.max(0, Math.min(1, (y - top) / (R * .9)))); const q = ball > 0 ? Math.sqrt(ball) : 0, m = Math.max(a, q), h = Math.max(0, 1 - Math.abs(a - q) / (R * .5)); return up > 0 ? m + h * h * R * .07 : m };
      const from = Math.min(top, mid - R); let r0 = shape(end + 1), r1 = shape(end), y = end;
      for (; y > from; y--) {
        const r2 = shape(y - 1), s = (r0 - r2) / 2, ny = Math.max(-.985, Math.min(.985, -s / Math.hypot(1, s))), hw = Math.sqrt(1 - ny * ny) * N / 2;
        if (r1 > .3) { c.globalAlpha = Math.max(0, Math.min(1, (b.root ? (y - top) / (w * .9) : 1), (floor - y / W) / fade)); c.drawImage(cap, N / 2 - hw, (1 + ny) * (N - 1) / 2, 2 * hw, 1, x - r1, y, 2 * r1, 1.3) }
        r0 = r1; r1 = r2;
      }
    }
    c.globalAlpha = 1;
  }
}

/* front: drips off the outer edge. inside: drips off the edge of the hole; the ring hides them as they pass
   behind it, so they are painted twice, once in the hole and once on the sheet behind the donut. */
export function dripping(front, back, cap) {
  const F = front.getContext('2d'), B = back.getContext('2d'), HOLE = [.501, .3775, .0835, .0615];
  // x, y and size of the ends of the rendered strands (donut.py --cap prints them), then the wait and how fast each one runs
  const outer = [[.3514, .8070, .0196, .25, 2.3], [.6614, .8293, .0190, .9, 2.0], [.4632, .7854, .0200, 1.7, 1.8], [.5492, .9552, .0214, 2.6, 1.0], [.7317, .7031, .0190, 1.3, 1.7], [.3203, .6572, .0156, 2.2, 1.4], [.5048, .7338, .0184, 3.4, 1.2], [.6291, .6822, .0156, 4.1, 1.0], [.4201, .7134, .0152, 5.0, .9]].map(([x, y, w, wait, rate]) => new Drip({ x, y: y - w * .7, w, wait, rate }));
  const inner = [[.4602, .3780, .0130, .6, 1.8], [.5094, .3826, .0130, 2.0, 1.4]].map(([x, y, w, wait, rate]) => new Drip({ x, y: y - w * .7, w, wait, rate })), all = [...outer, ...inner];
  let owed = 0;
  return {
    size(px) { front.width = back.width = px; front.height = back.height = Math.round(px * 1.7) },
    step(dt) { owed += Math.min(dt, .05); while (owed > 0) { for (const d of all) d.step(1 / 200); owed -= 1 / 200 } },
    paint(floor = 1.6, fade = .12) {
      const W = front.width; F.clearRect(0, 0, W, front.height); B.clearRect(0, 0, W, back.height); if (!cap.naturalWidth) return;
      for (const d of outer) d.paint(F, W, cap, floor, fade); for (const d of inner) d.paint(B, W, cap, floor, fade);
      F.save(); F.beginPath(); F.rect((HOLE[0] - HOLE[2]) * W, 0, HOLE[2] * 2 * W, HOLE[1] * W); F.ellipse(HOLE[0] * W, HOLE[1] * W, HOLE[2] * W, HOLE[3] * W, 0, 0, 7); F.clip(); for (const d of inner) d.paint(F, W, cap, floor, fade); F.restore();
    }
  };
}
