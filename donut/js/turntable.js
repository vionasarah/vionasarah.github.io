// A path-traced turntable: pre-rendered frames that answer to dragging, arrow keys and scroll.
// The still picture stays in charge until every frame is decoded, so nothing ever flickers.
export class Turntable {
  constructor(el, { frames, src, onReady, onTurn }) {
    Object.assign(this, { el, n: frames, src, onReady, onTurn });
    this.img = el.querySelector('img'); this.canvas = el.querySelector('canvas'); this.ctx = this.canvas.getContext('2d');
    this.held = 0; this.offset = 0; this.pos = 0; this.vel = 0; this.shown = 0; this.pics = null; this.raf = 0;
    this.tick = this.tick.bind(this); this.listen();
  }

  async load() {
    const pics = new Array(this.n); let next = 0, failed = false;
    const worker = async () => {
      while (next < this.n && !failed) {
        const i = next++, p = new Image(); p.src = this.src(i);
        try { await p.decode(); pics[i] = p } catch { failed = true }
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    if (failed) return;                      // the still is a complete experience without the frames
    this.canvas.width = pics[0].naturalWidth; this.canvas.height = pics[0].naturalHeight;
    this.pics = pics; this.onReady?.(); this.wake();
  }

  /** Extra turn from outside (scroll), measured in frames. */
  set scroll(v) { if (v !== this.offset) { this.offset = v; this.wake() } }

  listen() {
    const { el } = this; let x = 0, id = null, t = 0;
    el.addEventListener('pointerdown', e => { if (!this.pics || e.button) return; id = e.pointerId; x = e.clientX; t = e.timeStamp; this.vel = 0; el.setPointerCapture(id); this.dragging = true });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const d = (e.clientX - x) / el.clientWidth * this.n * .62, dt = Math.max(8, e.timeStamp - t); x = e.clientX; t = e.timeStamp;
      this.held += d; this.vel = this.vel * .5 + d / dt * 16 * .5; this.onTurn?.(); this.wake();
    });
    const end = e => { if (e.pointerId === id) { id = null; this.dragging = false; if (e.timeStamp - t > 90) this.vel = 0; this.wake() } };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d || !this.pics) return;
      e.preventDefault(); this.held += d * 2; this.onTurn?.(); this.wake();
    });
  }

  wake() { if (!this.raf && this.pics) this.raf = requestAnimationFrame(this.tick) }

  tick() {
    this.raf = 0;
    if (!this.dragging) { this.held += this.vel; this.vel *= .93; if (Math.abs(this.vel) < .01) this.vel = 0 }
    const goal = this.held + this.offset; this.pos += (goal - this.pos) * .22;
    const still = Math.abs(goal - this.pos) < .02 && !this.vel; if (still) this.pos = goal;
    const i = ((Math.round(this.pos) % this.n) + this.n) % this.n;
    if (i !== this.shown) {
      this.shown = i; const { ctx, canvas } = this;
      if (i) { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(this.pics[i], 0, 0) }
      this.el.classList.toggle('turning', i !== 0);      // the front view is always the sharp still
      const deg = Math.round(i / this.n * 360); this.el.setAttribute('aria-valuenow', deg); this.el.setAttribute('aria-valuetext', deg ? `Turned ${deg} degrees` : 'Front');
    }
    if (!still) this.wake();
  }
}
