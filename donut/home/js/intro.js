/* The opening. From the first frame cream is landing on a plain donut: a film rendered in 3D (img/pour), dried
   strawberry falling at its end, then the title, then one bite. The drips are alive, see drips.js. show(t) paints any moment. */
import { dripping } from './drips.js';
const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), ease = t => t * t * (3 - 2 * t);
const root = document.documentElement, FPS = 20, FRAMES = 113, CUT = 5.6, BITE = 6.8, END = 8.1;

export function intro() {
  const star = $('#star'), donut = $('#hDonut'), film = $('#hFilm'), full = $('#hFull'), bite = $('#hBite'), piece = $('#hPiece'), air = $('#hAir'), cap = new Image(), bits = new Image(), small = matchMedia('(max-width:820px)').matches;
  const pen = air.getContext('2d'), roll = film.getContext('2d'), see = (e, o) => { e.style.opacity = o; e.style.visibility = o > 0 ? 'visible' : 'hidden' }, on = (c, y) => { if (root.classList.contains(c) !== y) root.classList.toggle(c, y) };
  cap.src = 'img/cap.webp'; bits.src = 'img/bits.webp';
  const drips = dripping($('#hDrips'), $('#hBehind'), cap), play = root.classList.contains('play'); let motes = [], burst = !play, last = 0, t = play ? 0 : END, over = !play, raf = 0, waited = 0;

  // the film: pictures are asked for in order and let go once shown
  const shots = Array(FRAMES), ready = i => i && i.complete && i.naturalWidth; let asked = 0, shown = -1, dead = false;
  const ask = upTo => { while (asked < Math.min(FRAMES, upTo)) { const i = shots[asked] = new Image(); i.fetchPriority = asked < 12 ? 'high' : 'auto'; i.src = `img/pour/${small ? 's' : 'l'}${String(asked++).padStart(2, '0')}.avif`; i.onerror = () => { dead = true }; i.decode?.().catch(() => {}) } };
  function project(t) {      // two neighbouring frames are mixed, so twenty a second move like sixty
    const f = Math.min(FRAMES - 1, t * FPS), a = Math.floor(f), m = f - a, A = shots[a], B = shots[a + 1]; if (!ready(A) || Math.abs(f - shown) < .02) return; shown = f; const w = film.width, h = film.height;
    roll.globalAlpha = 1; roll.clearRect(0, 0, w, h); roll.drawImage(A, 0, 0, w, h); if (m > .04 && ready(B)) { roll.globalAlpha = m; roll.drawImage(B, 0, 0, w, h) }
  }
  function flying(dt) {      // crumbs knocked loose by the bite
    const w = air.width; pen.clearRect(0, 0, w, air.height); if (!motes.length || !bits.naturalWidth) return; const c = bits.naturalHeight; motes = motes.filter(m => m.y < 1.5);
    for (const m of motes) { m.v += 1.7 * dt; m.x += m.u * dt; m.y += m.v * dt; m.a += m.s * dt; pen.save(); pen.globalAlpha = clamp((1.45 - m.y) * 5); pen.translate(m.x * w, m.y * w); pen.rotate(m.a); pen.drawImage(bits, m.k * c, 0, c, c, -m.z * w, -m.z * w, m.z * 2 * w, m.z * 2 * w); pen.restore() }
  }
  function show(t) {
    see(film, t < CUT + .2 ? 1 : 0); if (t < CUT + .2) project(t);
    see(full, t < BITE ? seg(t, CUT - .1, CUT + .1) : 0); see(bite, t >= BITE ? 1 : 0);
    // the bite: a small tug, the piece comes away, the donut swings back and settles
    const b = t - BITE, away = seg(b, 0, .62), tug = b < 0 ? ease(seg(b, -.34, 0)) : Math.exp(-b * 4.2) * Math.cos(b * 13);
    see(piece, b >= 0 && away < 1 ? 1 - ease(seg(away, .45, 1)) : 0); piece.style.transform = `translate3d(${away * away * 46 + away * 5}%,${-away * 16 + away * away * 6}%,0) rotate(${away * 26}deg)`;
    const float = seg(t, END, END + 2.5), sink = Math.exp(-t * 3.2) * Math.sin(t * 9) * .7;      // it gives a little under the first cream
    donut.style.transform = `translate3d(${tug * 1.5}%,${sink - tug * .9 + Math.sin(t * .9) * .8 * float}%,0) rotate(${tug * 2.4 + Math.sin(t * .62) * .8 * float}deg)`;
    on('guide', t > 7.6);      // the words come by themselves, see the head of the page
  }
  function fit() { const r = star.offsetWidth, d = Math.min(2, devicePixelRatio || 1), px = Math.round(r * Math.min(d, small ? 2 : 1.5)); drips.size(px); air.width = Math.round(r * d); air.height = Math.round(air.width * 1.5); film.width = small ? 640 : 800; film.height = film.width * 1.375; shown = -1; drips.paint() }
  function tick(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (!over) { ask(Math.ceil(t * FPS) + 60); const next = Math.min(FRAMES - 1, Math.ceil((t + dt) * FPS)), hold = (t < CUT && !(ready(shots[next]) && (t > 0 || ready(shots[8])))) || (t < CUT && t + dt >= CUT && !ready(full)) || (t < BITE && t + dt >= BITE && !(ready(bite) && ready(piece)));
      if (hold) waited += dt; else t += dt; if ((dead || waited > 9) && t < CUT) t = CUT + .2;      // a browser without AVIF, or a very slow line: go straight to the finished donut
      if (scrollY > innerHeight * .5) t = Math.max(t, END); if (t > END) { over = true; shots.length = 0 } } else t += dt;
    if (t > CUT + .1) { drips.step(dt); small ? drips.paint(1.14, .14) : drips.paint() } show(t);      // the film lets the strands down, from there they are alive
    if (t >= BITE && !burst) { burst = true; if (t < BITE + .3) for (let i = 0; i < 30; i++) { const a = -1.3 + Math.random() * 2.3, v = .15 + Math.random() * .5; motes.push({ x: .70 + Math.random() * .08, y: .27 + Math.random() * .14, u: Math.cos(a) * v, v: Math.sin(a) * v - .2, a: 6 * Math.random(), s: (Math.random() - .5) * 9, k: 2 + Math.floor(Math.random() * 10), z: .006 + Math.random() * .013 }) } }
    flying(dt); if (scrollY < innerHeight * 1.2) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && scrollY < innerHeight * 1.2) { last = performance.now(); raf = requestAnimationFrame(tick) } };
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { see(film, 0); see(bite, 0); see(piece, 0); fit(); for (let i = 0; i < 260; i++) drips.step(.01); cap.decode().then(() => drips.paint()); return { get t() { return END } } }
  fit(); addEventListener('resize', fit); addEventListener('scroll', wake, { passive: true }); if (play) ask(30); show(t); wake();
  return { get t() { return t }, set t(v) { if (v < t) { over = false; burst = v > BITE } ask(FRAMES); if (shots.length < FRAMES) { asked = 0; shots.length = FRAMES; ask(FRAMES) } t = v; show(v) }, drips };
}
