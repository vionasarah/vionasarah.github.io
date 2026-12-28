/* The opening: a plain donut, strawberry cream poured over it, dried berries, the title, one bite.
   show(t) paints any moment, so the whole thing is one clock. */
const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), ease = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3;
const root = document.documentElement, END = 9, BITE = 7.6;
// each strand of cream in the picture: across, where it leaves the donut, where it ends, when it starts, how long it takes
const STRANDS = [[.309, .632, .714, 3.0, 2.6], [.374, .672, .852, 2.5, 3.6], [.458, .685, .729, 3.2, 2.2], [.540, .692, .977, 2.2, 4.1], [.620, .668, .736, 3.1, 2.5], [.679, .642, .787, 2.7, 3.2]];
const HALF = .0225, TIP = .046, CAP = .018;      // half a strand's width, and the height of the bead at its end

export function intro() {
  const star = $('#star'), donut = $('#hDonut'), bare = $('#hBare'), glaze = $('#hGlaze'), crumbs = [...$('#hCrumbs').children], full = $('#hFull'), bite = $('#hBite'), pour = $('#hPour'), air = $('#hAir');
  const pen = air.getContext('2d'), wet = glaze.getContext('2d'), pic = new Image(), bits = new Image(), small = matchMedia('(max-width:820px),(max-aspect-ratio:1/1)').matches;
  const see = (e, o) => { e.style.opacity = o; e.style.visibility = o > 0 ? 'visible' : 'hidden' };
  const at = c => root.classList.contains(c), on = (c, y) => { if (at(c) !== y) root.classList.toggle(c, y) };
  bits.src = 'img/bits.webp';
  let motes = [], burst = false, last = 0, t = 0, over = false, raf = 0;

  /* Cream is thick: it spreads quickly under the pour, then ever more slowly, with a rounded lip.
     A strand keeps the bead at its end whole and only its neck grows longer. */
  const slow = x => 1 - (1 - x) ** 2.1;
  function front(x, p) { const d = (x - .5) / .34, v = 1.22 - .42 * d * d + .10 * Math.sin(x * 23 + 1) + .055 * Math.sin(x * 47 + 2); return .10 + .62 * clamp(slow(p) * v + p ** 4 * .7) - .36 * d * d * (1 - slow(p)) }
  function cream(t) {
    const w = glaze.width, p = seg(t, 1.05, 4.1); wet.clearRect(0, 0, w, w); if (p <= 0) return; if (t > 6.45) { wet.drawImage(pic, 0, 0, w, w); return }
    const line = dy => { for (let i = 0; i <= 90; i++) { const x = .1 + i / 90 * .8; wet[i ? 'lineTo' : 'moveTo'](x * w, (front(x, p) + dy) * w) } }, area = dy => { wet.beginPath(); line(dy); wet.lineTo(.9 * w, 0); wet.lineTo(.1 * w, 0); wet.closePath() };
    const hole = () => { wet.beginPath(); wet.ellipse(.498 * w, .350 * w, .077 * w, .058 * w, 0, 0, 7) }, outside = () => { hole(); wet.rect(0, 0, w, w); wet.clip('evenodd') };
    wet.save(); outside(); area(0); wet.clip(); wet.drawImage(pic, 0, 0, w, w); wet.restore();
    const h = seg(t, 1.45, 3.4); if (h > 0) {      // inside the ring it creeps over the edge as three round drops
      wet.save(); hole(); wet.clip(); wet.beginPath(); for (let i = 0; i <= 60; i++) { const x = .41 + i / 60 * .18; wet[i ? 'lineTo' : 'moveTo'](x * w, (.285 + .15 * slow(h) + .014 * Math.cos((x - .465) / .0315 * 6.283)) * w) } wet.lineTo(.59 * w, 0); wet.lineTo(.41 * w, 0); wet.closePath(); wet.clip(); wet.drawImage(pic, 0, 0, w, w); wet.restore();
    }
    if (p < 1) {      // the lip: a darker underside, a line of light above it, a soft shadow on the crust
      wet.save(); outside(); const f = 1 - p ** 3; wet.lineJoin = 'round'; wet.globalCompositeOperation = 'source-atop'; wet.beginPath(); for (const [dy, wide, ink] of [[0, .030, `rgba(150,44,70,${.13 * f})`], [0, .018, `rgba(140,38,62,${.16 * f})`], [0, .008, `rgba(120,28,52,${.18 * f})`], [-.024, .016, `rgba(255,226,232,${.09 * f})`], [-.024, .008, `rgba(255,236,240,${.13 * f})`]]) { wet.beginPath(); line(dy); wet.lineWidth = wide * w; wet.strokeStyle = ink; wet.stroke() }      // soft, in several passes: a rounded edge, not a drawn line
     
      wet.globalCompositeOperation = 'destination-over'; wet.save(); wet.beginPath(); wet.ellipse(.502 * w, .372 * w, .318 * w, .262 * w, .1, 0, 7); wet.ellipse(.498 * w, .362 * w, .080 * w, .060 * w, 0, 0, 7); wet.clip('evenodd'); area(.012); wet.fillStyle = `rgba(60,18,6,${.34 * f})`; wet.fill(); wet.restore(); wet.restore();
    }
    for (const [x, neck, tip] of STRANDS) {      // take each strand out, leaving a round stub
      wet.save(); wet.beginPath(); wet.moveTo((x - HALF) * w, (neck - CAP) * w); wet.ellipse(x * w, (neck - CAP) * w, HALF * w, CAP * w, 0, Math.PI, 0, true); wet.lineTo((x + HALF) * w, (tip + .012) * w); wet.lineTo((x - HALF) * w, (tip + .012) * w); wet.closePath(); wet.clip(); wet.clearRect(0, 0, w, w); wet.restore();
    }
    wet.globalCompositeOperation = 'destination-over';
    const n = pic.naturalWidth, slice = (x, y0, y1, to0, to1) => to1 > to0 && wet.drawImage(pic, (x - HALF) * n, y0 * n, HALF * 2 * n, (y1 - y0) * n, (x - HALF) * w, to0 * w, HALF * 2 * w, (to1 - to0) * w + 1);
    for (const [x, neck, tip, from, long] of STRANDS) { const u = seg(t, from, from + long); if (u <= 0) continue; const end = neck - .004 + (tip - neck + .004) * slow(u) * ease(clamp(u * 5)); slice(x, tip - TIP, tip + .006, end - TIP, end + .006); slice(x, neck - CAP, tip - TIP, neck - CAP, end - TIP) }
    wet.globalCompositeOperation = 'source-over';
  }
  const mote = (o) => motes.push({ a: Math.random() * 6, s: (Math.random() - .5) * 9, k: 2 + Math.floor(Math.random() * 10), z: .010 + Math.random() * .014, ...o });
  function flying(dt, now) {      // loose crumbs and falling drops
    const w = air.width, g = 1.5; pen.clearRect(0, 0, w, air.height); if (!bits.naturalWidth) return; const c = bits.naturalHeight;
    motes = motes.filter(m => m.y < 1.32);
    for (const m of motes) {
      if (m.hang > 0) { m.hang -= dt; const u = 1 - clamp(m.hang / m.full); m.y = m.from + .030 * u * u; m.z = .013 + .013 * ease(u); m.tall = 1 + .25 * u * u }      // a drop swells and stretches before it lets go
      else { m.v += g * (m.k ? 1 : 1.5) * dt; m.x += (m.u || 0) * dt; m.y += m.v * dt; m.a += m.s * dt }
      pen.save(); pen.globalAlpha = clamp((1.3 - m.y) * 5); pen.translate(m.x * w, m.y * w); if (m.k) pen.rotate(m.a); else pen.scale(1, m.tall); pen.drawImage(bits, m.k * c, 0, c, c, -m.z * w, -m.z * w, m.z * 2 * w, m.z * 2 * w); pen.restore();
    }
  }
  let nextDrop = 0;
  function drip(now) { if (now < nextDrop) return; const s = STRANDS[[3, 1, 5, 3, 0][Math.floor(Math.random() * 5)]]; mote({ k: 0, x: s[0], y: s[2] - .012, from: s[2] - .012, v: .02, s: 0, z: .013, hang: 1.5, full: 1.5, tall: 1 }); nextDrop = now + 2600 + Math.random() * 2200 }

  function show(t) {
    const fall = seg(t, .5, 1.1), stop = seg(t, 2.7, 3.5), k = seg(t, 3.4, 5.3);
    see(bare, t < 6.6 ? 1 : 0); see(glaze, t > 1.05 && t < 6.9 ? 1 : 0); if (t < 6.9) cream(t);
    see(pour, fall > 0 && stop < 1 ? 1 : 0); pour.style.clipPath = `inset(${ease(stop) * 100}% 0 ${(1 - fall * fall) * 100}% 0)`; pour.style.opacity = 1 - seg(t, 2.8, 3.05); pour.style.transform = `scale(${(1 - .84 * ease(stop)) * (1 + .05 * Math.sin(t * 5))},1)`;      // it thins to a thread as it ends
   
    crumbs.forEach((e, i) => { const u = seg(k, i * .2, i * .2 + .4); see(e, t < 6.9 ? clamp(u * 5) : 0); e.style.transform = `translate3d(0,${-(1 - u * u) * 62}%,0) scale(1,${1 + 1.5 * (1 - u)})` });
    see(full, t < BITE ? seg(t, 6.5, 6.8) : 0); see(bite, t >= BITE ? 1 : 0);
    const b = t - BITE, jolt = b < 0 ? .5 * -seg(b, -.28, -.02) : Math.exp(-b * 5) * Math.cos(b * 17), land = k > 0 && k < 1 ? Math.sin(k * 40) * .15 : 0, float = Math.sin(t * 1.1) * seg(t, 8, 10);
    donut.style.transform = `translate3d(${-jolt * 2.2}%,${jolt * 1.6 + land + float * .9}%,0) rotate(${-jolt * 3.2 + float * .7}deg) scale(${1 + (b < 0 ? -jolt * .05 : 0)})`;
    on('one', t > 5.0); on('two', t > 5.45); on('rest', t > 5.95); on('guide', t > 8.5);
  }
  function fit() { const r = star.offsetWidth, d = Math.min(2, devicePixelRatio || 1); air.width = Math.round(r * Math.min(d, 1.5)); air.height = Math.round(air.width * 1.3); pour.style.height = r * .26 + star.offsetTop + 40 + 'px' }
  const need = [[0, [bare]], [.5, [pic, pour]], [3.35, crumbs], [6.45, [full]], [BITE - .05, [bite]]], ready = i => i.complete && i.naturalWidth;
  function tick(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const hold = need.find(([w, is]) => t <= w && t + dt > w && !is.every(ready)); if (!hold) t += dt;
    if (!over && scrollY > innerHeight * .5) t = Math.max(t, END);      // already gone on: be finished when they come back
    show(t);
    if (t > 3.5 && t < 5.2 && Math.random() < dt * 34) mote({ x: .12 + Math.random() * .78, y: -.05, v: .3 });
    if (t >= BITE && !burst) { burst = true; if (t < BITE + .3) for (let i = 0; i < 26; i++) { const a = -1.2 + Math.random() * 2.2; mote({ x: .755 + Math.random() * .05, y: .25 + Math.random() * .1, u: Math.cos(a) * (.15 + Math.random() * .4), v: Math.sin(a) * .5 - .25, z: .007 + Math.random() * .015 }) } }
    if (t > 6.9) drip(now); flying(dt, now); if (t > END) over = true;
    if (scrollY < innerHeight * 1.2) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && scrollY < innerHeight * 1.2) { last = performance.now(); raf = requestAnimationFrame(tick) } };
  if (!at('play')) { see(bare, 0); see(bite, 0); see(glaze, 0); return { get t() { return END } } }      // reduced motion, or arriving further down: the finished donut, still
  glaze.width = glaze.height = small ? 800 : 1300; pic.src = small ? 'img/h-glaze-s.webp' : 'img/h-glaze.webp';
  fit(); addEventListener('resize', fit); addEventListener('scroll', wake, { passive: true }); show(0); wake();
  return { get t() { return t }, set t(v) { t = v; burst = v > BITE; show(v) } };
}
