import { mixer } from './mix.js';
import { boxer } from './box.js';
import { intro } from './intro.js';

const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mixv = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t), seg = (s, a, b) => clamp((s - a) / (b - a));
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const el = Object.fromEntries(['star', 'scene', 'ear', 'head', 'earGrab', 'millbox', 'wheel', 'wheelGrab', 'bowl', 'bowlFlour', 'bowlDough', 'egg', 'butter', 'milk', 'ball', 'slab', 'slabWhole', 'slabCut', 'ring', 'cutter', 'cutGrab', 'pan', 'panRaw', 'panGold', 'panGrab', 'glaze', 'fried', 'stage', 'flour'].map(k => [k, $('#' + k)]));
const say = { field: $('#field'), mill: $('#mill'), dough: $('#dough') };
const set = (e, t, o) => { e.style.transform = t; if (o !== undefined) { e.style.opacity = o; e.style.visibility = o <= 0 ? 'hidden' : 'visible' } };
const show = (e, o) => { e.style.opacity = o; e.style.visibility = o <= 0 ? 'hidden' : 'visible' };

/* What the visitor has done. Each value runs 0..1 beside the scroll, and the further of the two wins,
   so nothing ever waits for the visitor and scrolling back always undoes it. */
const did = { pull: 0, cut: 0, flip: 0 }, drag = { x: 0, y: 0 }; let turn = 0, speed = 0;

/* ---- layout: where everything rests, in page coordinates ---- */
let V, R, off, G, T, shy = [];      // V: a screen as the layout counts it (--u); R: the real one; off: how far V sits below its top
const box = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height } };
const spot = (b, fx, fy) => ({ x: b.x + b.w * fx, y: b.y + b.h * fy });
const unit = document.body.appendChild(Object.assign(document.createElement('i'), { style: 'position:absolute;visibility:hidden;width:0;height:calc(100*var(--u))' }));
function layout() {
  R = innerHeight; V = parseFloat(getComputedStyle(unit).height) || R; off = (R - V) / 2; const W = document.documentElement.clientWidth, tall = matchMedia('(max-width:820px)').matches;
  const sc = box(el.scene), iw = tall ? 1080 : 2000, ih = tall ? 1920 : 1250, k = Math.max(sc.w / iw, sc.h / ih), f = box(say.field);
  const ex = tall ? { x: .47, base: .556, len: .60, sky: 300 / 1600 } : { x: .722, base: .677, len: .82, sky: 300 / 1125 };   // where the ear stands in its picture
  const e = { w: iw * k, h: ih * k }; e.x = sc.x + (sc.w - e.w) / 2; e.y = sc.y + (sc.h - e.h) / 2;
  const up = ex.sky * e.h; Object.assign(el.ear.style, { left: e.x + 'px', top: e.y - up - f.y + 'px', width: e.w + 'px', height: e.h + up + 'px' });
  el.ear.style.clipPath = tall ? `inset(${f.y - e.y + up}px -100% -300% -100%)` : ''; const H = e.h + up, base = (up + ex.base * e.h) / H, mid = (up + (ex.base - ex.len * .45) * e.h) / H; el.ear.style.setProperty('--cut', base * 100 + '%');
  const foot = ((tall ? box(say.field.querySelector('.words h2')).y - .01 * V : f.y + f.h) - (e.y - up)) / H * 100, melt = `linear-gradient(#000 ${foot - (tall ? .12 : .30) * V / H * 100}%,transparent ${foot - .04 * V / H * 100}%)`; Object.assign(el.ear.querySelector('.stalk').style, { maskImage: melt, webkitMaskImage: melt });
  el.head.style.clipPath = `inset(0 0 ${100 - base * 100}% 0)`; el.ear.querySelector('.stalk').style.clipPath = `inset(${base * 100}% 0 0 0)`; el.head.style.transformOrigin = `${ex.x * 100}% ${mid * 100}%`;
  Object.assign(el.earGrab.style, { left: ex.x * 100 - (tall ? 16 : 6) + '%', width: (tall ? 32 : 12) + '%', top: (mid - .12) * 100 + '%', height: (base - mid + .16) * 100 + '%' });
  const mill = box(el.millbox), bowl = box(el.bowl), slab = box(el.slab), pan = box(el.pan), glaze = box(el.glaze), stage = box(el.stage);
  Object.assign(el.wheelGrab.style, { left: '50%', top: '37%', width: '48%', height: '40%' }); Object.assign(el.cutGrab.style, { left: '26%', top: '4%', width: '48%', height: '62%' }); Object.assign(el.panGrab.style, { left: '26%', top: '24%', width: '48%', height: '46%' });
  G = { W, tall, f, ear: { x: e.x + ex.x * e.w, y: e.y - up + mid * H, len: ex.len * e.h }, mouth: spot(mill, .43, .13), chute: spot(mill, .43, .945), hub: spot(mill, .7404, .5704), mill, bowl, mound: spot(bowl, .472, .43), slab, cut: spot(slab, .5, .505), pan, oil: spot(pan, .5, .462), glaze, plate: spot(glaze, .5, .5), stage, mid: spot(stage, .5, .5), dough: box(say.dough) };
  /* The timetable, in scroll pixels: "when this point stands at that height of the screen". */
  const at = (p, h) => p.y - off - h * V; let last = -1e9; const run = (...n) => n.map(x => last = Math.round(Math.max(last + 40, x)));
  const [e0, e1, f1, i0, i1, d1, b0, b1, s1, c1, r0, r1, l0, l1, q0, q1, m0, m1] = run(f.y + .12 * V - off, at(G.mouth, .4), at(G.mound, .72), at(G.mound, .62), at(G.mound, .44), at(G.mound, .37), at(G.mound, .33), at(G.cut, .74), at(G.cut, .64), at(G.cut, .5), at(G.cut, .46), at(G.oil, .56), at(G.oil, .5), at(G.oil, .4), at(G.oil, .34), at(G.plate, .62), at(G.plate, .36), at(G.mid, .52));
  shy = [...document.querySelectorAll('.field .words>*,.mill .words>*,.dough .words>*,.fry .words>*,.aside,.mix .words>*')].map(e => ({ e, o: 1, ...box(e) }));
  T = { e0, e1, f1, i0, i1, d1, b0, b1, s1, c1, r0, r1, l0, l1, q0, q1, m0, m1 };
  const c = el.flour, top = G.chute.y - 10, h = Math.max(60, G.mound.y - top + 30); G.fx = Math.min(G.chute.x, G.mound.x) - 130; G.fw = Math.abs(G.chute.x - G.mound.x) + 260; G.ft = top; G.fh = h;
  Object.assign(c.style, { transform: `translate(${G.fx}px,${top}px)`, width: G.fw + 'px', height: h + 'px' }); c.width = G.fw; c.height = h;
  pos = scrollY; draw();
}

/* ---- the whole page as a function of the scroll ---- */
const carry = (a, b, t, lift = 0) => ({ x: mixv(a.x, b.x, ease(t)), y: mixv(a.y, b.y, t) - lift * Math.sin(Math.PI * t) });
let flourOn = 0, busy = false, pos = scrollY, then = 0;
function draw() {
  if (!G) return; const s = pos, t = T;
  if (!calm.matches && s < V * 1.6) el.star.style.transform = `translate3d(0,${s * .10}px,0) rotate(${s / V * 5}deg)`;

  // the ear: pulled, then it falls into the hopper
  const a = seg(s, t.e0, t.e1), p = Math.max(did.pull, clamp(a * 8)), loose = 1 - clamp(a * 3), q = carry(G.ear, G.mouth, a);
  const k = mixv(1, .62 * G.mill.w / G.ear.len, ease(clamp(a * 1.25))), turnE = ease(clamp((a - .12) / .7)) * 168;
  set(el.head, `translate3d(${q.x - G.ear.x + drag.x * loose}px,${q.y - G.ear.y + (drag.y - did.pull * 26) * loose}px,0) rotate(${turnE + drag.x * .06 * loose}deg) scale(${k})`, 1 - seg(a, .9, 1));
  if (a === 0 && s < Math.max(24, G.f.y - off - V * .9)) did.pull = 0;

  // the wheel turns with the page and with the hand
  wheelTo(turn + (s + off - G.mill.y) / V * 2.6);
  const g = seg(s, Math.max(t.e1 - .05 * V, G.chute.y - off - V * .98), t.f1); flourOn = a > .88 ? g : 0; stir();

  // the bowl
  const wide = G.tall ? Math.min(170, .22 * G.W) : Math.min(170, .12 * G.W);
  show(el.bowlFlour, seg(s, t.f1 - .1 * V, t.i0)); const kn = seg(s, t.i1, t.d1); const gone = seg(s, t.b0, t.b0 + .05 * V); show(el.bowlDough, kn * (1 - gone)); if (gone) show(el.bowlFlour, 0);
  [[el.egg, 0, -.16, 1.1], [el.butter, .18, .15, -1.4], [el.milk, .3, 0, 0]].forEach(([e, from, dx, spin]) => {
    const u = seg(s, t.i0 + from * (t.i1 - t.i0), t.i0 + (from + .7) * (t.i1 - t.i0)), milk = e === el.milk, w = milk ? wide * .72 : wide, h = milk ? w * 2 : w;
    const y = mixv(G.mound.y - .62 * V, G.mound.y - (milk ? h * .42 : 0), u * u) - G.dough.y;
    set(e, `translate3d(${G.mound.x + dx * G.bowl.w - w / 2}px,${y - h / 2}px,0) rotate(${spin * (1 - u) * 60}deg) scale(${milk ? 1 : 1 - .35 * u})`, Math.min(seg(u, 0, .12), 1 - seg(u, .88, 1)));
  });
  // the ball of dough goes to the board and is rolled out
  const b = seg(s, t.b0, t.b1), bw = G.tall ? Math.min(420, .52 * G.W) : Math.min(420, .30 * G.W), bp = carry({ x: G.mound.x, y: G.mound.y }, G.cut, b, G.tall ? 0 : .06 * V), bs = .60 * G.bowl.w / bw, roll = seg(s, t.b1, t.s1);
  set(el.ball, `translate3d(${bp.x - bw / 2}px,${bp.y - G.dough.y - bw / 2}px,0) scale(${mixv(bs, .62 * G.slab.w / bw, b)},${mixv(bs, .62 * G.slab.w / bw, b) * (1 - .72 * roll)})`, b > 0 ? 1 - seg(roll, .55, 1) : 0);
  const cut = Math.max(did.cut, seg(s, t.s1, t.c1 + .02 * V)), rr = 12 + 34 * ease(roll), hard = `radial-gradient(ellipse ${rr}% ${rr * .92}% at 50% 50%,#000 97%,transparent)`;
  show(el.slabWhole, roll > 0 && cut < .5 ? 1 : 0); el.slabWhole.style.webkitMaskImage = el.slabWhole.style.maskImage = roll < 1 ? hard : 'none'; show(el.slabCut, roll > 0 && cut >= .5 ? 1 : 0);
  const cy = cut < .5 ? 1 - ease(cut * 2) : ease(cut * 2 - 1); set(el.cutter, `translate3d(0,${-cy * G.slab.h * .30 + (cut < .5 ? drag.c || 0 : 0)}px,0)`, seg(s, t.s1 - .08 * V, t.s1 + .01 * V) * (1 - seg(s, t.r0 + .1 * V, t.r0 + .22 * V)));
  if (s < t.b0) did.cut = 0;

  // the ring goes into the oil, is flipped, and comes out gold
  const r = seg(s, t.r0, t.r1), rp = carry(G.cut, G.oil, r, G.tall ? 0 : .08 * V), rk = mixv(1, (.181 * G.pan.w) / (.175 * G.slab.w), r), flip = Math.max(did.flip, seg(s, t.l0, t.l1)), air = flip > 0 && flip < 1, hop = -Math.sin(Math.PI * flip) * .20 * G.pan.w, flat = Math.max(.05, Math.abs(Math.cos(Math.PI * flip)));
  const inOil = r >= 1; set(el.ring, inOil ? `translate3d(${G.oil.x - G.cut.x}px,${G.oil.y - G.cut.y + hop}px,0) scale(${rk},${rk * flat})` : `translate3d(${rp.x - G.cut.x}px,${rp.y - G.cut.y - Math.min(1, r * 9) * 6}px,0) scale(${rk})`, cut >= .5 && (!inOil || (air && flip < .5)) ? 1 : 0);
  show(el.panRaw, inOil && flip === 0 ? 1 : 0); if (s < t.r0) did.flip = 0;
  const o = seg(s, t.q0, t.q1), fk = (.187 * G.pan.w) / (.37 * G.glaze.w), fp = carry(G.oil, G.plate, o, G.tall ? 0 : .06 * V), up = air && flip >= .5;
  show(el.panGold, inOil && flip === 1 && o === 0 ? 1 : 0);
  set(el.fried, up ? `translate3d(${G.oil.x - G.plate.x}px,${G.oil.y - G.plate.y + hop}px,0) scale(${fk},${fk * flat})` : `translate3d(${fp.x - G.plate.x}px,${fp.y - G.plate.y}px,0) scale(${mixv(fk, 1, ease(o))})`, up || (o > 0 && s < t.m0) ? 1 : 0);

  // plain and golden, it goes on to the mixer
  const m = seg(s, t.m0, t.m1), mp = carry(G.plate, G.mid, clamp(m / .8), 0), mz = mixv(1, (.377 * G.stage.w) / (.37 * G.glaze.w), ease(clamp(m / .8))), tip = 1 + .30 * seg(m, .55, .95);
  if (m > 0) set(el.fried, `translate3d(${mp.x - G.plate.x}px,${mp.y - G.plate.y}px,0) scale(${mz},${mz * tip})`, 1 - seg(m, .82, .98));
  show(el.stage, seg(m, .78, .90));

  // words step aside for whatever is on its way past them, and come back once it has gone by
  const out = []; const by = (x, y, w, h) => out.push([x - w, y - h, x + w, y + h]);
  if (a > 0 && a < 1) by(q.x, q.y, G.ear.len * k * .14, G.ear.len * k * .5);
  if (b > 0 && b < 1) { const z = bw * mixv(bs, .62 * G.slab.w / bw, b) * .5; by(bp.x, bp.y, z, z * .8) }
  if (r > 0 && r < 1) { const z = .175 * G.slab.w * rk; by(rp.x, rp.y, z, z * .8) }
  if (o > 0 && o < 1) { const z = .37 * G.glaze.w * mixv(fk, 1, ease(o)); by(fp.x, fp.y, z, z * .8) }
  if (m > 0 && m < .9) { const z = .37 * G.glaze.w * mz; by(mp.x, mp.y, z, z * .9) }
  for (const w of shy) {
    const gap = Math.min(...out.map(([x0, y0, x1, y1]) => Math.max(w.x - x1, x0 - w.x - w.w, w.y - y1, y0 - w.y - w.h)), V), n = w.e.contains(document.activeElement) ? 1 : clamp((gap - .005 * V) / (.06 * V));
    if (n !== w.o) { w.o = n; w.e.style.opacity = n === 1 ? '' : n }
  }
}
/* Things have weight: they follow the scroll a moment later and come to rest softly. */
const step = now => { const gap = scrollY - pos, dt = Math.min(.05, (now - then) / 1000 || .016); then = now; pos = calm.matches || Math.abs(gap) < .4 || Math.abs(gap) > V * 1.5 ? scrollY : pos + gap * (1 - Math.exp(-dt * 11)); draw(); if (pos !== scrollY) requestAnimationFrame(step); else busy = false };
const ask = () => { if (!busy) { busy = true; then = 0; requestAnimationFrame(step) } };
addEventListener('scroll', ask, { passive: true }); let wait; const again = () => { clearTimeout(wait); wait = setTimeout(layout, 120) };
addEventListener('resize', again); addEventListener('load', layout); document.fonts?.ready.then(layout); new ResizeObserver(again).observe($('#top'));

/* ---- the wheel: ten pictures cover one spoke, then they repeat ---- */
const strip = new Image(); strip.src = 'img/wheel.webp'; strip.onload = () => { shown = 1e9; ask() }; let shown = 1e9;
const body = el.millbox.querySelector('img'), ROLLS = [[327.7, 676.0, 1], [527.2, 676.0, -1]], ROLL = 93.7;
function wheelTo(a) {
  const n = 10, step = Math.PI / 3, i = Math.floor((((a % step) + step) % step) / step * n) % n; if (Math.abs(a - shown) < .004 || !strip.naturalWidth) return; shown = a;
  const x = el.wheel.getContext('2d'), z = strip.naturalHeight; x.clearRect(0, 0, 1000, 1200);
  if (body.complete && body.naturalWidth) for (const [cx, cy, d] of ROLLS) {      // the rollers turn against each other, geared down
    const k = body.naturalWidth / 1000, r = ROLL; x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.translate(cx, cy); x.rotate(a * .5 * d); x.drawImage(body, (cx - r) * k, (cy - r) * k, 2 * r * k, 2 * r * k, -r, -r, 2 * r, 2 * r); x.restore();
  }
  x.drawImage(strip, i * z, 0, z, z, WHEEL.x, WHEEL.y, WHEEL.s, WHEEL.s);
}
const WHEEL = { x: 503, y: 446, s: 473 };

/* ---- flour: grains fall from the chute to the bowl ---- */
const pen = el.flour.getContext('2d'), grains = Array.from({ length: 420 }, () => ({ t: Math.random(), v: .7 + Math.random() * .6, r: (Math.random() + Math.random() - 1), z: .5 + Math.random() ** 3 * 2.6 })); let clock = 0, falling = false;
function stir() { if (!falling && flourOn > 0) { falling = true; clock = performance.now(); requestAnimationFrame(fall) } else if (flourOn <= 0 && !falling) pen.clearRect(0, 0, G.fw, G.fh) }
function fall(now) {
  const dt = Math.min(.05, (now - clock) / 1000); clock = now; speed *= Math.exp(-dt * 2.5); pen.clearRect(0, 0, G.fw, G.fh);
  const y0 = scrollY - G.ft, seen = flourOn > 0 && y0 < G.fh && y0 + R > 0; if (!seen) { falling = false; return }
  const end = scrollY > T.d1 ? 0 : flourOn, x = t => mixv(G.chute.x, G.mound.x, t * t * (3 - 2 * t)) - G.fx, Y = t => 10 + (G.fh - 40) * t, thick = 1 + Math.min(1.6, Math.abs(speed) * .5), w = G.mill.w * .030 * thick, n = 40;
  if (end > 0) {
    for (const [m, al] of [[1.9, .07], [1.55, .08], [1.25, .14], [.95, .30], [.6, .6]]) { pen.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n * end; pen.lineTo(x(t) - w * m * (1 + .5 * t) * (1 + .12 * Math.sin(t * 30 - now * .012)), Y(t)) } for (let i = n; i >= 0; i--) { const t = i / n * end; pen.lineTo(x(t) + w * m * (1 + .5 * t) * (1 + .12 * Math.sin(t * 26 - now * .013 + 2)), Y(t)) } pen.fillStyle = m > 1.2 ? `rgba(196,152,104,${al})` : `rgba(255,253,247,${al})`; pen.fill() }
    for (const g of grains) { pen.fillStyle = g.z > 1.2 ? '#fffdf6' : '#e2c49c'; g.t += dt * g.v * (.5 + g.t * 1.5) * (calm.matches ? 0 : 1); if (g.t > 1) g.t = 0; if (g.t > end) continue; const s = g.r * w * (3 + 5 * g.t) * thick; pen.globalAlpha = .75 * (1 - Math.abs(g.r) * .7); pen.fillRect(x(g.t) + s, Y(g.t), g.z, g.z * 1.6) } pen.globalAlpha = 1;
    if (end < .98) { const y = Y(end), c = pen.createLinearGradient(0, y - V * .16, 0, y); c.addColorStop(0, 'rgba(0,0,0,0)'); c.addColorStop(1, '#000'); pen.globalCompositeOperation = 'destination-out'; pen.fillStyle = c; pen.fillRect(0, y - V * .16, G.fw, V * .16 + 40); pen.globalCompositeOperation = 'source-over' }      // its front is loose, not cut
    if (end >= .98) for (let i = 0; i < 5; i++) { const q = (now * .0004 + i / 5) % 1, R = w * (3 + 9 * q), c = pen.createRadialGradient(x(1) + Math.sin(i * 4) * w * 3, Y(1) - q * 18, 0, x(1) + Math.sin(i * 4) * w * 3, Y(1) - q * 18, R); c.addColorStop(0, `rgba(255,252,244,${.34 * (1 - q)})`); c.addColorStop(1, 'rgba(255,252,244,0)'); pen.fillStyle = c; pen.fillRect(0, 0, G.fw, G.fh) }
  }
  requestAnimationFrame(fall);
}

/* ---- hands ---- */
const tween = (ms, f, end) => { const t0 = performance.now(); const go = n => { const t = clamp((n - t0) / ms); f(t); draw(); t < 1 ? requestAnimationFrame(go) : end?.() }; requestAnimationFrame(go) };
const travel = y => { if (y > scrollY) scrollTo({ top: y, behavior: calm.matches ? 'auto' : 'smooth' }) };
function grab(e, { down, move, up, tap }) {
  e.addEventListener('pointerdown', v => {
    if (v.button) return; let x = v.clientX, y = v.clientY, far = 0; if (down?.(v) === false) return; e.setPointerCapture(v.pointerId);
    const mv = w => { far = Math.max(far, Math.hypot(w.clientX - x, w.clientY - y)); move?.(w.clientX - x, w.clientY - y, w); draw() };
    const done = w => { e.removeEventListener('pointermove', mv); e.removeEventListener('pointerup', done); e.removeEventListener('pointercancel', done); w.type === 'pointerup' && far < 6 && tap ? tap() : up?.(w) };
    e.addEventListener('pointermove', mv); e.addEventListener('pointerup', done); e.addEventListener('pointercancel', done);
  });
}
const settle = () => { const { x, y } = drag; tween(420, t => { const k = Math.exp(-5 * t) * Math.cos(t * 13) * (1 - t); drag.x = x * k; drag.y = y * k }) };
const pluck = () => { if (did.pull) return travel(T.e1); tween(420, t => { did.pull = ease(t) }, () => { travel(T.e1); }) };
grab(el.earGrab, {
  move(x, y) { const d = Math.hypot(x, y), k = did.pull ? 1 : Math.min(1, 34 / (d + 34) + .12); drag.x = x * k; drag.y = y * k; if (!did.pull && d > 110) did.pull = 1 },
  up() { if (did.pull) { const { x, y } = drag; tween(700, t => { drag.x = x * (1 - ease(t)); drag.y = y * (1 - ease(t)) }); travel(T.e1) } else settle() }, tap: pluck,
});
$('#doPull').onclick = pluck;
let was = 0; const angle = v => Math.atan2(v.clientY + scrollY - G.hub.y, v.clientX - G.hub.x);
grab(el.wheelGrab, { down(v) { was = angle(v) }, move(_, __, v) { const a = angle(v); let d = a - was; d = Math.atan2(Math.sin(d), Math.cos(d)); was = a; turn += d; speed += d * 1.6; stir() }, tap: () => spin() });
const spin = () => { const a = turn; tween(1600, t => { const n = a + 7 * (1 - (1 - t) ** 3); speed += (n - turn) * 1.2; turn = n }) }; $('#doTurn').onclick = spin;
const press = () => { if (did.cut) return travel(T.r1); const go = () => tween(1100, t => { did.cut = t; drag.c = 0 }, () => travel(T.r1)); if (scrollY < T.s1 - 4) { travel(T.s1); const t0 = Date.now(); const w = setInterval(() => { if (Math.abs(scrollY - T.s1) < 4 || Date.now() - t0 > 1800) { clearInterval(w); go() } }, 60) } else go() };
grab(el.cutGrab, { move(_, y) { if (!did.cut) drag.c = clamp(y, 0, G.slab.h * .30) }, up() { if (did.cut) return; if (drag.c > G.slab.h * .2) { const f = drag.c / (G.slab.h * .30); drag.c = 0; did.cut = .5 * f; const a = did.cut; tween(800, t => { did.cut = mixv(a, 1, t) }, () => travel(T.r1)) } else { const c = drag.c; tween(250, t => { drag.c = c * (1 - t) }) } }, tap: press });
$('#doCut').onclick = press;
const flipIt = () => { const go = () => { if (did.flip) return; tween(900, t => { did.flip = t }) }; if (scrollY < T.r1) { travel(T.r1 + 4); const t0 = Date.now(), w = setInterval(() => { if (scrollY >= T.r1 || Date.now() - t0 > 1800) { clearInterval(w); go() } }, 60) } else go() };
el.panGrab.addEventListener('click', flipIt); $('#doFlip').onclick = flipIt;

/* The bar: open at the top, gone while the page moves on, back when it is scrolled up. */
const bar = $('#bar'); let mark = scrollY;
const heed = () => { const y = scrollY, low = y > innerHeight * .5; bar.classList.toggle('low', low); if (!low) { bar.classList.remove('gone'); mark = y } else if (Math.abs(y - mark) > 8) { bar.classList.toggle('gone', y > mark); mark = y } };
addEventListener('scroll', heed, { passive: true }); heed();

/* A heading rises into place once, when it is reached. */
if (!calm.matches && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('up'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('main h2,footer h2').forEach(h => { const i = document.createElement('span'); i.append(...h.childNodes); h.append(i); h.classList.add('rise'); io.observe(h) });
}
const counter = boxer(), mix = mixer({ pack: counter.add }), opening = intro(); layout();
window.halm = { mix, opening, did, T: () => T, G: () => G, drag, counter };
