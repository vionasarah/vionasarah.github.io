/* The opening: a plain donut, strawberry cream poured over it, dried berries, the title, one bite.
   show(t) paints any moment, so the whole thing is one clock. */
const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), ease = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3;
const root = document.documentElement, END = 7.2, BITE = 5.9;
// where each strand of cream hangs in the picture: across, tip, start time
const STRANDS = [[.309, .72, .50], [.373, .86, .34], [.459, .74, .56], [.539, .98, .26], [.620, .74, .52], [.679, .80, .40], [.733, .66, .58], [.800, .60, .5], [.245, .62, .56]];

export function intro() {
  const star = $('#star'), donut = $('#hDonut'), bare = $('#hBare'), glaze = $('#hGlaze'), crumbs = [...$('#hCrumbs').children], full = $('#hFull'), bite = $('#hBite'), pour = $('#hPour'), air = $('#hAir');
  const pen = air.getContext('2d'), wet = glaze.getContext('2d'), pic = new Image(), bits = new Image(), small = matchMedia('(max-width:820px),(max-aspect-ratio:1/1)').matches;
  const see = (e, o) => { e.style.opacity = o; e.style.visibility = o > 0 ? 'visible' : 'hidden' };
  const at = c => root.classList.contains(c), on = (c, y) => { if (at(c) !== y) root.classList.toggle(c, y) };
  bits.src = 'img/bits.webp';
  let motes = [], burst = false, last = 0, t = 0, over = false, raf = 0;

  function cream(p) {      // the cream runs down with a rounded front, and each strand at its own pace
    const w = glaze.width, a = ease(seg(p, 0, .62)); wet.clearRect(0, 0, w, w); if (p <= 0) return; wet.save();
    if (p < 1) {
      wet.beginPath(); wet.moveTo(0, 0);
      for (let i = 0; i <= 80; i++) { const x = i / 80, d = (x - .5) / .34; wet.lineTo(x * w, (.10 + .60 * a - .42 * d * d * (1 - a) + (1 - a * .7) * (.018 * Math.sin(x * 34 + 1) + .013 * Math.sin(x * 57))) * w) }
      wet.lineTo(w, 0); wet.closePath();
      for (const [x, tip, from] of STRANDS) { const y = .50 + (tip - .50) * out(seg(p, from, from + .42)), r = .034; if (p > from) { wet.moveTo((x - r) * w, .45 * w); wet.lineTo((x - r) * w, (y - r) * w); wet.arc(x * w, (y - r) * w, r * w, Math.PI, 0, true); wet.lineTo((x + r) * w, .45 * w); wet.closePath() } }
      wet.clip('nonzero');
    }
    wet.drawImage(pic, 0, 0, w, w); wet.restore();
  }
  const mote = (o) => motes.push({ a: Math.random() * 6, s: (Math.random() - .5) * 9, k: 2 + Math.floor(Math.random() * 10), z: .010 + Math.random() * .014, ...o });
  function flying(dt, now) {      // loose crumbs and falling drops
    const w = air.width, g = 1.5; pen.clearRect(0, 0, w, air.height); if (!bits.naturalWidth) return; const c = bits.naturalHeight;
    motes = motes.filter(m => m.y < 1.32);
    for (const m of motes) { if (m.wait > 0) { m.wait -= dt; continue } m.v += g * dt; m.x += (m.u || 0) * dt; m.y += m.v * dt; m.a += m.s * dt; pen.save(); pen.globalAlpha = clamp((1.3 - m.y) * 5); pen.translate(m.x * w, m.y * w); if (m.k) pen.rotate(m.a); pen.drawImage(bits, m.k * c, 0, c, c, -m.z * w, -m.z * w, m.z * 2 * w, m.z * 2 * w); pen.restore() }
  }
  let nextDrop = 0;
  function drip(now) { if (now < nextDrop) return; const s = STRANDS[[3, 1, 5, 3, 0][Math.floor(Math.random() * 5)]]; mote({ k: 0, x: s[0], y: s[1] - .035, v: .02, s: 0, z: .030 }); nextDrop = now + 1300 + Math.random() * 1500 }

  function show(t) {
    const fall = seg(t, .55, .95), stop = seg(t, 2.5, 2.95), p = seg(t, .9, 3.3), k = seg(t, 2.9, 4.5);
    see(bare, t < 3.4 ? 1 : 0); see(glaze, p > 0 && t < 4.9 ? 1 : 0); if (t < 4.9) cream(p);
    see(pour, fall > 0 && stop < 1 ? 1 : 0); pour.style.clipPath = `inset(${ease(stop) * 100}% 0 ${(1 - fall * fall) * 100}% 0)`; pour.style.transform = `scale(${1 - .82 * ease(stop)},1)`;      // it thins to a thread as it ends
   
    crumbs.forEach((e, i) => { const u = seg(k, i * .2, i * .2 + .4); see(e, t < 4.9 ? clamp(u * 5) : 0); e.style.transform = `translate3d(0,${-(1 - u * u) * 62}%,0) scale(1,${1 + 1.5 * (1 - u)})` });
    see(full, t < BITE ? seg(t, 4.5, 4.8) : 0); see(bite, t >= BITE ? 1 : 0);
    const b = t - BITE, jolt = b < 0 ? .5 * -seg(b, -.28, -.02) : Math.exp(-b * 5) * Math.cos(b * 17), land = k > 0 && k < 1 ? Math.sin(k * 40) * .15 : 0, float = Math.sin(t * 1.1) * seg(t, 6, 8);
    donut.style.transform = `translate3d(${-jolt * 2.2}%,${jolt * 1.6 + land + float * .9}%,0) rotate(${-jolt * 3.2 + float * .7}deg) scale(${1 + (b < 0 ? -jolt * .05 : 0)})`;
    on('one', t > 4.35); on('two', t > 4.8); on('rest', t > 5.25); on('guide', t > 6.7);
  }
  function fit() { const r = star.offsetWidth, d = Math.min(2, devicePixelRatio || 1); air.width = Math.round(r * Math.min(d, 1.5)); air.height = Math.round(air.width * 1.3); pour.style.height = r * .26 + star.offsetTop + 40 + 'px' }
  const need = [[0, [bare]], [.5, [pic, pour]], [2.85, crumbs], [4.5, [full]], [BITE - .05, [bite]]], ready = i => i.complete && i.naturalWidth;
  function tick(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const hold = need.find(([w, is]) => t <= w && t + dt > w && !is.every(ready)); if (!hold) t += dt;
    if (!over && scrollY > innerHeight * .5) t = Math.max(t, END);      // already gone on: be finished when they come back
    show(t);
    if (t > 3 && t < 4.4 && Math.random() < dt * 34) mote({ x: .12 + Math.random() * .78, y: -.05, v: .3 });
    if (t >= BITE && !burst) { burst = true; if (t < BITE + .3) for (let i = 0; i < 26; i++) { const a = -1.2 + Math.random() * 2.2; mote({ x: .755 + Math.random() * .05, y: .25 + Math.random() * .1, u: Math.cos(a) * (.15 + Math.random() * .4), v: Math.sin(a) * .5 - .25, z: .007 + Math.random() * .015 }) } }
    if (t > 3.4) drip(now); flying(dt, now); if (t > END) over = true;
    if (scrollY < innerHeight * 1.2) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && scrollY < innerHeight * 1.2) { last = performance.now(); raf = requestAnimationFrame(tick) } };
  if (!at('play')) { see(bare, 0); see(bite, 0); see(glaze, 0); return { get t() { return END } } }      // reduced motion, or arriving further down: the finished donut, still
  glaze.width = glaze.height = small ? 800 : 1300; pic.src = small ? 'img/h-glaze-s.webp' : 'img/h-glaze.webp';
  fit(); addEventListener('resize', fit); addEventListener('scroll', wake, { passive: true }); show(0); wake();
  return { get t() { return t }, set t(v) { t = v; burst = v > BITE; show(v) } };
}
