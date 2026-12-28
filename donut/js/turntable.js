// A path-traced turntable: pre-rendered frames that answer to dragging, arrow keys and scroll.
//
// Loading: frames arrive coarse to fine (every 4th, then every 2nd, then the rest), so the donut
// can be turned early and only gets smoother. Memory: files are kept compressed; only the few
// frames around the current angle are decoded, and the furthest one is released first.
export class Turntable {
  constructor(el, { frames, src, keep = 10, onReady, onTurn }) {
    Object.assign(this, { el, n: frames, src, keep, onReady, onTurn });
    this.canvas = el.querySelector('canvas'); this.ctx = this.canvas.getContext('2d');
    this.files = new Array(frames); this.bitmaps = new Map(); this.pending = new Set();
    this.held = 0; this.offset = 0; this.pos = 0; this.vel = 0; this.dir = 1; this.shown = 0; this.raf = 0;
    this.ready = this.complete = false; this.tick = this.tick.bind(this); this.listen();
  }

  load() { return this.loading ??= this.fetchAll() }

  async fetchAll() {
    const all = [...Array(this.n).keys()], passes = [all.filter(i => i % 4 === 0), all.filter(i => i % 4 === 2), all.filter(i => i % 2)];
    for (const [k, list] of passes.entries()) {
      const queue = [...list];
      await Promise.all(Array.from({ length: 4 }, async () => {
        for (let i; (i = queue.shift()) !== undefined;) {
          try { const r = await fetch(this.src(i), { priority: 'low' }); if (r.ok) this.files[i] = await r.blob() } catch { /* the nearest frame stands in */ }
        }
      }));
      if (!k) { if (!this.files.some(Boolean)) return; this.ready = true; this.onReady?.() }
      this.wake();
    }
    this.complete = true; this.wake();
  }

  /** Extra turn from outside (scroll), measured in frames. */
  set scroll(v) { if (v !== this.offset) { this.offset = v; this.wake() } }

  wrap(i) { return ((Math.round(i) % this.n) + this.n) % this.n }
  gap(a, b) { const d = Math.abs(a - b) % this.n; return Math.min(d, this.n - d) }

  /** Closest frame to i for which has(frame) is true. */
  nearest(i, has) { for (let d = 0; d <= this.n / 2; d++) for (const j of [this.wrap(i + d * this.dir), this.wrap(i - d * this.dir)]) if (has(j)) return j; return -1 }

  async decode(i) {
    if (this.bitmaps.has(i) || this.pending.has(i) || !this.files[i]) return;
    this.pending.add(i);
    try { this.bitmaps.set(i, await createImageBitmap(this.files[i])) } catch { this.files[i] = undefined }
    this.pending.delete(i);
    while (this.bitmaps.size > this.keep) {
      const here = this.wrap(this.pos), far = [...this.bitmaps.keys()].reduce((a, b) => this.gap(b, here) > this.gap(a, here) ? b : a);
      this.bitmaps.get(far).close(); this.bitmaps.delete(far);
    }
    this.wake();
  }

  listen() {
    const { el } = this; let x = 0, id = null, t = 0;
    el.addEventListener('pointerdown', e => {
      if (e.button) return; this.load();
      id = e.pointerId; x = e.clientX; t = e.timeStamp; this.vel = 0; el.setPointerCapture(id); this.dragging = true;
    });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const d = (e.clientX - x) / el.clientWidth * this.n * .62, dt = Math.max(8, e.timeStamp - t); x = e.clientX; t = e.timeStamp;
      this.held += d; this.vel = this.vel * .5 + d / dt * 16 * .5; if (this.ready) this.onTurn?.(); this.wake();
    });
    const end = e => { if (e.pointerId === id) { id = null; this.dragging = false; if (e.timeStamp - t > 90) this.vel = 0; this.wake() } };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return;
      e.preventDefault(); this.load(); this.held += d * 2; this.onTurn?.(); this.wake();
    });
  }

  wake() { if (!this.raf && this.ready) this.raf = requestAnimationFrame(this.tick) }

  tick() {
    this.raf = 0;
    if (!this.dragging) { this.held += this.vel; this.vel *= .93; if (Math.abs(this.vel) < .01) this.vel = 0 }
    const goal = this.held + (this.complete ? this.offset : 0), step = (goal - this.pos) * .22;
    if (Math.abs(step) > .01) this.dir = Math.sign(step);
    this.pos += step; const still = Math.abs(goal - this.pos) < .02 && !this.vel; if (still) this.pos = goal;

    const want = this.nearest(this.wrap(this.pos), j => j === 0 || this.files[j]);
    if (want !== 0 || !still) for (const k of [0, 1, 2, 3, -1]) this.decode(this.wrap(want + k * this.dir));   // look ahead in the direction of travel
    this.show(this.nearest(want, j => j === 0 || this.bitmaps.has(j)));
    if (!still) this.wake();
  }

  show(i) {
    if (i === this.shown) return; this.shown = i;
    if (i) {
      const b = this.bitmaps.get(i), { canvas, ctx } = this;
      if (canvas.width !== b.width) { canvas.width = b.width; canvas.height = b.height }
      ctx.clearRect(0, 0, b.width, b.height); ctx.drawImage(b, 0, 0);
    }
    this.el.classList.toggle('turning', i !== 0);        // the front view is always the sharp still
    const deg = Math.round(i / this.n * 360); this.el.setAttribute('aria-valuenow', deg); this.el.setAttribute('aria-valuetext', deg ? `Turned ${deg} degrees` : 'Front');
  }
}
