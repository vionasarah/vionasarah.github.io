import * as THREE from 'three';
import * as T from './timeline.js';
import { buildWorld, TOPPINGS, COATS, LIFT } from './world.js';

const $ = id => document.getElementById(id), { clamp, lerp, step, choice } = T;
const canvas = $('view'), hint = $('hint'), coarse = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let W = innerWidth, H = canvas.clientHeight; const portrait = () => W / H < 1, small = Math.min(W, H) < 620;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.localClippingEnabled = true; renderer.toneMapping = THREE.NoToneMapping;
let ratio = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);
const camera = new THREE.PerspectiveCamera(36, W / H, .1, 120);
let scene, world, builtPortrait;
function build() { builtPortrait = portrait(); const keep = world; scene = new THREE.Scene(); world = buildWorld(scene, { portrait: builtPortrait, small }); if (keep) { Object.assign(world.studio, keep.studio, { hold: -1 }); world.quarters.forEach((q, i) => { const o = keep.quarters[i]; q.coat = o.coat; q.under = o.under; q.crumbT = o.crumbT }) } }
const PX = small ? 95 : 125, road = $('road'); // scroll distance for one unit of the journey
function size() { W = innerWidth; H = canvas.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H; road.style.height = `calc(100lvh + ${PX * 100}px)`; if (!scene || builtPortrait !== portrait()) build(); if (Math.abs(scrollY - target * PX) > 2 && !first) place(target) }

// ---- position in the journey
let target = 0, u = 0, dir = 1, quietAt = 0, expected = -1, travel = null, first = true, touching = false, drag = null;
const place = x => { target = clamp(x, 0, 100); expected = Math.round(target * PX); scrollTo({ top: expected, behavior: 'instant' }) };
const go = (to, ms) => new Promise(done => { travel?.done(); travel = { from: target, to, ms: calm ? Math.min(ms, 400) : ms, t: 0, done } });
const stop = () => { if (travel) { travel.done(); travel = null } };
history.scrollRestoration = 'manual';
addEventListener('scroll', () => { if (Math.abs(scrollY - expected) < 2 || drag) return; expected = -1; const n = clamp(scrollY / PX, 0, 100); if (n !== target) dir = n > target ? 1 : -1; target = n; stop(); quietAt = performance.now() + 420 }, { passive: true });
for (const e of ['wheel', 'keydown']) addEventListener(e, ev => { if (e === 'wheel' || /Arrow|Page|Home|End| /.test(ev.key)) { if (drag && e === 'wheel') return; stop() } }, { passive: true });

// ---- things you can take hold of. `at` gives the point to reach for; `move` turns the pointer into the state of the object.
const V = new THREE.Vector3(), project = (p) => { V.set(...p).project(camera); return [(V.x + 1) / 2 * W, (1 - V.y) / 2 * H] };
const perPx = p => 2 * camera.position.distanceTo(V.set(...p)) * Math.tan(camera.fov * Math.PI / 360) / H;
const pos = o => [o.position.x, o.position.y, o.position.z], nextJar = () => { const t = (target - T.POUR[0]) / T.POUR_EACH; return clamp(Math.floor(t + .001), 0, 5) };
const settle = () => { const r = T.restFrom(target, dir, true); if (r !== null) go(r, 260 + Math.abs(r - target) * 260) };
const acts = [
  {
    id: 'pull', text: 'Pull the ear up', live: () => target > 12.4 && target < T.PULL[0] + 2.2, at: () => pos(world.ear), radius: .75, below: .95, claims: (dx, dy) => dy < 0,
    start(d) { if (target < T.PULL[0]) place(T.PULL[0]); d.lift = T.pull(target).lift; d.k = perPx(this.at()) },
    move(d) { place(T.pullToU(d.lift + Math.max(0, -d.dy) * d.k * .8)); d.hand = clamp(d.dx * d.k * .7, -.7, .7) },
    end() { settle() }, self: () => go(T.PULL[1], 1900),
  }, {
    id: 'mill', text: 'Turn the wheel', live: () => target > 31.9 && target < T.MILL[1] - .05, at: () => pos(world.wheel), radius: .95, below: 1.0, claims: () => true,
    start(d) { if (target < T.MILL[0]) place(T.MILL[0]); d.c = project(this.at()); d.a = Math.atan2(d.y0 - d.c[1], d.x0 - d.c[0]) },
    move(d) { const c = project(this.at()), a = Math.atan2(d.y - c[1], d.x - c[0]); let s = a - d.a; s -= Math.round(s / (Math.PI * 2)) * Math.PI * 2; d.a = a; if (Math.hypot(d.x - c[0], d.y - c[1]) > 12) place(clamp(target + s / (Math.PI * 5) * (T.MILL[1] - T.MILL[0]), ...T.MILL)) },
    end() { }, self: () => go(Math.min(T.MILL[1], target + 4.2), 2200),
  }, {
    id: 'pour', text: 'Tip an ingredient into the bowl', live: () => target > 47.7 && target < T.POUR[1] - .02, radius: .55, below: .4,
    all() { const i = nextJar(); return choice.order.slice(i) }, at(k = choice.order[nextJar()]) { return pos(world.jars[k].g) }, claims: () => true,
    start(d) {
      let i = nextJar(); const frac = (target - T.POUR[0]) / T.POUR_EACH - i; if (frac > .05) d.k = choice.order[i]; // one already on its way keeps its turn
      choice.order = [...choice.order.slice(0, i), d.k, ...choice.order.slice(i).filter(k => k !== d.k)]; d.i = i; if (frac <= .05) place(T.POUR[0] + i * T.POUR_EACH); d.v = Math.max(0, frac); const J = world.jars[d.k]; d.home = project(J.at); d.to = project([22, 1.7, 0]);
    },
    move(d) { const x = d.to[0] - d.home[0], y = d.to[1] - d.home[1], p = clamp((d.dx * x + d.dy * y) / (x * x + y * y) * 1.6); d.over = p > .85; if (d.v < .3) { d.v = p * .3; place(T.POUR[0] + (d.i + d.v) * T.POUR_EACH) } },
    tick(d, dt) { if (d.over && d.v >= .24 && d.v < .74) { d.v = Math.max(d.v, .3) + dt * .3; place(T.POUR[0] + (d.i + Math.min(d.v, .74)) * T.POUR_EACH) } },
    end(d) { settle() }, self: () => { const i = nextJar(); return go(T.POUR[0] + (i + 1) * T.POUR_EACH, 2200) },
  }, {
    id: 'cut', text: 'Press the cutter down', live: () => target > 72.9 && T.cutter(target).down < .9, at: () => pos(world.cut), radius: .8, below: -1.05, claims: (dx, dy) => dy > 0 || Math.abs(dx) > Math.abs(dy),
    start(d) { if (target < T.CUT[0]) place(T.CUT[0]); d.k = perPx(this.at()); d.c = choice.cut[0]; d.d = T.cutter(target).down },
    move(d) { const press = clamp(d.d + Math.max(0, d.dy * d.k - .06) / LIFT * 1.1); if (press < .02) choice.cut = [clamp(d.c + d.dx * d.k, -.7, .7), 0]; place(T.cutToU(press)) },
    end() { settle() }, self: () => go(T.CUT[1], 1700),
  }, {
    id: 'flip', text: 'Flip it when the edge turns golden', live: () => target > 84.2 && target < Math.min(90, choice.flipAt), at: () => pos(world.donut), radius: .95, below: .95, claims: (dx, dy) => dy < 0,
    start(d) { d.was = choice.flipAt; choice.flipAt = target; d.f = target; d.k = perPx(this.at()) },
    move(d) { d.p = clamp(-d.dy * d.k / 1.5, 0, 1); place(d.f + d.p * T.FLIP) },
    end(d) { if (d.p > .3) go(d.f + T.FLIP, 700 * (1 - d.p) + 120); else if (d.tap) this.self(d); else go(d.f, 200).then(() => { choice.flipAt = d.was }) },
    self(d) { choice.flipAt = d?.f ?? target; return go(choice.flipAt + T.FLIP, 900) },
  }, {
    id: 'spin', text: '', live: () => target > 98.5 && world.studio.hold < 0, at: () => pos(world.donut), radius: 1.2, claims: (dx, dy) => Math.abs(dx) > Math.abs(dy), start(d) { d.yaw = world.studio.yaw }, move(d) { world.studio.yaw = d.yaw + d.dx * .009 }, end() { },
  }];
function reach(x, y) { // nearest live object under the pointer
  let best = null, near = 1; for (const a of acts) { if (!a.live()) continue; for (const k of a.all?.() ?? [undefined]) { const p = a.at(k), [sx, sy] = project(p), r = Math.max(coarse ? 46 : 30, a.radius / perPx(p)), q = Math.hypot(x - sx, y - sy) / r; if (q < near) { near = q; best = { act: a, k } } } } return best;
}
let press = null, look = [0, 0], ptr = [-1, -1];
const begin = p => { if (!p.act || drag) return; stop(); drag = { ...p, dx: 0, dy: 0, x: p.x0, y: p.y0 }; drag.act.start(drag); canvas.classList.add('held') };
const finish = () => { if (drag) { const d = drag; drag = null; d.act.end(d); quietAt = 0 } press = null; canvas.classList.remove('held') };
canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button) return; $('stages').classList.remove('open'); if (world.studio.hold >= 0) { aim(e.clientX, e.clientY); drop(); return }
  const r = reach(e.clientX, e.clientY); press = { ...r, x0: e.clientX, y0: e.clientY, touch: e.pointerType === 'touch' }; if (!press.act) return; if (!press.touch) { canvas.setPointerCapture(e.pointerId); begin(press) }
});
const drive = (x, y) => { if (!drag) return; drag.x = x; drag.y = y; drag.dx = x - drag.x0; drag.dy = y - drag.y0; drag.act.move(drag) };
addEventListener('pointermove', e => { ptr = [e.clientX, e.clientY]; if (e.pointerType === 'mouse') look = [e.clientX / W - .5, e.clientY / H - .5]; if (carrying) return; if (world.studio.hold >= 0) aim(e.clientX, e.clientY); if (drag && !drag.touch) { const all = e.getCoalescedEvents?.() ?? []; for (const c of all.length ? all : [e]) drive(c.clientX, c.clientY) } else if (!drag && e.pointerType === 'mouse') canvas.classList.toggle('near', !!reach(...ptr)) });
addEventListener('pointerup', e => { if (carrying) return; if (drag && !drag.touch) { drag.tap = Math.hypot(drag.dx, drag.dy) < 6; finish() } else if (press?.touch && press.act?.id === 'flip' && !drag && Math.hypot(e.clientX - press.x0, e.clientY - press.y0) < 10) { press.act.self(); press = null } });
// On touch the first movement decides: along the object's own direction it is a grip, otherwise the page scrolls as usual.
canvas.addEventListener('touchstart', e => { touching = true; stop() }, { passive: true });
canvas.addEventListener('touchmove', e => { const t = e.touches[0]; if (!drag && press?.act) { const dx = t.clientX - press.x0, dy = t.clientY - press.y0; if (Math.hypot(dx, dy) < 4) { return } if (press.act.claims(dx, dy) && e.cancelable) { press.x0 = t.clientX; press.y0 = t.clientY; begin(press) } else press = null } if (drag) { if (e.cancelable) e.preventDefault(); drive(t.clientX, t.clientY) } }, { passive: false });
for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { if (e.touches.length) return; touching = false; if (drag?.touch) finish(); quietAt = Math.max(quietAt, performance.now() + 300) });
hint.addEventListener('click', () => { const a = acts.find(a => a.live() && a.text); a?.self() });

// ---- the atelier
const S = () => world.studio, say = $('say'), SEC = ['back right', 'back left', 'front left', 'front right']; let phase = 'rest', carrying = null, openTo = 0;
const setPhase = p => { phase = p; openTo = p === 'play' ? 1 : 0; $('play').hidden = p !== 'rest'; $('finish').hidden = p !== 'play'; $('again').hidden = p !== 'done'; $('dishes').hidden = p !== 'play'; say.textContent = { rest: 'The last part is yours.', play: 'Drag a finish onto any quarter.', done: 'Your masterpiece is ready.' }[p]; if (p !== 'play') { S().hold = S().over = -1 } };
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), cast = (x, y, h) => { ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, camera); plane.constant = -h; return ray.ray.intersectPlane(plane, hit) };
function aim(x, y) { if (cast(x, y, 1.95)) { const dx = hit.x - 50, dz = hit.z, r = Math.hypot(dx, dz); let a = Math.atan2(-dz, dx) - S().yaw; a = (a % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); S().over = r < 1.45 ? Math.floor(a / (Math.PI / 2)) % 4 : -1 } if (cast(x, y, 2.45)) S().hand.copy(hit) }
function apply(sec, i) { const id = TOPPINGS[i][0], q = world.quarters[sec]; if (id in COATS) { if (q.coat === id) return; if (q.coat) q.under = q.coat; q.coat = id; q.coatT = 0 } else q.crumbT[id] = 0; q.lift = 0; say.textContent = '' }
function drop() { const s = S(); if (s.over >= 0 && s.hold >= 0) apply(s.over, s.hold); s.hold = s.over = -1; document.querySelectorAll('#dishes button').forEach(b => b.setAttribute('aria-pressed', false)) }
TOPPINGS.forEach(([id, name], i) => {
  const b = document.createElement('button'); b.innerHTML = `<span>${name}</span>`; b.dataset.id = id; b.setAttribute('aria-pressed', false); $('dishes').append(b); let x0, y0, was;
  b.addEventListener('pointerdown', e => { if (e.button) return; was = S().hold === i; drop(); carrying = b; b.setPointerCapture(e.pointerId); x0 = e.clientX; y0 = e.clientY; S().hold = i; b.setAttribute('aria-pressed', true); aim(x0, y0); e.preventDefault(); b.focus({ preventScroll: true }) });
  b.addEventListener('pointermove', e => { if (carrying === b) aim(e.clientX, e.clientY) });
  b.addEventListener('pointerup', e => { if (carrying !== b) return; carrying = null; if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10 || was) drop(); else say.textContent = 'Now choose a quarter.' });
  b.addEventListener('pointercancel', () => { carrying = null; S().over = -1; drop() });
  b.addEventListener('keydown', e => { const s = S(); if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (s.hold === i) drop(); else { s.hold = i; s.over = 3; b.setAttribute('aria-pressed', true); near() } } else if (s.hold === i && /Arrow/.test(e.key)) { e.preventDefault(); s.over = (s.over + (/Left|Up/.test(e.key) ? 3 : 1)) % 4; near() } else if (e.key === 'Escape') { s.over = -1; drop() } });
  const near = () => { const a = S().over * Math.PI / 2 + Math.PI / 4 + S().yaw; S().hand.set(50 + Math.cos(a) * .85, 2.45, -Math.sin(a) * .85); say.textContent = `${name}, over the ${SEC[S().over]} quarter. Enter to place.` };
});
$('play').onclick = () => { setPhase('play'); if (target < 100) go(100, 500) }; $('finish').onclick = () => setPhase('done');
$('again').onclick = () => { world.quarters.forEach(q => { q.coat = q.under = null; q.crumbT = { pistachio: -1, almond: -1 } }); S().yaw = 0; setPhase('play') };

// ---- words and navigation
const nav = $('stages'), where = $('where'), list = $('list');
const travelTo = x => go(x, 900 + Math.min(4200, Math.abs(x - target) * 75));
T.STAGES.forEach((s, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.textContent = s.name; b.onclick = () => { nav.classList.remove('open'); where.setAttribute('aria-expanded', false); travelTo(s.u) }; li.append(b); list.append(li) });
where.onclick = () => where.setAttribute('aria-expanded', nav.classList.toggle('open')); $('begin').onclick = () => travelTo(T.STAGES[1].u); document.querySelector('.brand').onclick = e => { e.preventDefault(); travelTo(0) };
let stage = -1, lineText = null; const line = $('line'), hero = $('hero');
function words() {
  const k = T.stageAt(u); if (k !== stage) { stage = k; where.textContent = T.STAGES[k].name;[...list.children].forEach((li, i) => i === k ? li.firstChild.setAttribute('aria-current', 'step') : li.firstChild.removeAttribute('aria-current')) }
  const f = 1 - step(u, .8, 3.4); hero.style.opacity = f; hero.style.visibility = f < .01 ? 'hidden' : 'visible';
  const next = [5, 13, 26.5, 46.5, 61, 68, 79, 91.8, 97.5, 101], start = k ? [0, 6, 13, 26.5, 46.5, 61, 68, 79, 91.8, 97.5][k] : 0, text = k ? T.STAGES[k].line : ''; line.style.opacity = k && k < 9 ? Math.min(step(u, start, start + 1), 1 - step(u, next[k] - 1, next[k])) : 0; if (text !== lineText) line.textContent = lineText = text;
  $('atelier').hidden = u < 98.8;
  const a = !drag && !travel && acts.find(a => a.text && a.live()); hint.hidden = !a; if (a) { if (hint.textContent !== a.text) hint.textContent = a.text; let p = a.at(); hint.classList.toggle('over', a.id === 'pour' && portrait()); if (a.id === 'pour') p = portrait() ? [22, 2.9, -1.7] : [22, .95, 1.4]; if (a.id === 'cut') p = [28, .95, 1.75]; const k = a.id === 'pour' || a.id === 'cut' ? 0 : a.below, [x, y] = project([p[0], p[1] - k, p[2]]), w = hint.offsetWidth / 2 + 12; hint.style.transform = `translate(${clamp(x, w, W - w)}px,${clamp(y, 90, innerHeight - 60)}px) translate(-50%,0)` }
  if (u > 98.8 && phase === 'play') [...$('dishes').children].forEach((b, i) => { const [x, y] = project(pos(world.dishes[i])); b.style.transform = `translate(${x}px,${y}px)` });
}

// ---- every frame
let last = 0, slow = 0, frames = 0; const cam = [0, 0];
function frame(now, once) {
  const dt = Math.min(.1, (now - last) / 1000 || .016); last = now;
  if (travel) { const t = travel; t.t += dt * 1000; const p = clamp(t.t / t.ms); place(lerp(t.from, t.to, T.ease(p))); if (p >= 1) { travel = null; t.done() } }
  else if (!drag && !touching && quietAt && now > quietAt) { quietAt = 0; const r = T.restFrom(target, dir, false); if (r !== null) go(r, 200 + Math.abs(r - target) * 330) }
  drag?.act.tick?.(drag, dt); u += (target - u) * (1 - Math.exp(-dt * (drag ? 22 : 9))); if (Math.abs(target - u) < .0008) u = target;
  const s = world.studio, near = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k)); s.open = near(s.open, openTo, 4); if (Math.abs(s.open - openTo) < .001) s.open = openTo;
  world.quarters.forEach((q, i) => { if (q.coatT < 1) q.coatT = Math.min(1, q.coatT + dt * 1.1); for (const k in q.crumbT) if (q.crumbT[k] >= 0) q.crumbT[k] = Math.min(1, q.crumbT[k] + dt * .9); q.lift = near(q.lift, s.over === i ? 1 : 0, 10) });
  const pulled = drag?.act.id === 'pull' ? drag.hand || 0 : 0; world.handPull.x = near(world.handPull.x, pulled, 12);
  draw(now / 1000, dt); words();
  if (++frames > 40 && frames < 400) { slow = slow * .95 + dt * .05; if (slow > .03 && ratio > 1) { ratio = Math.max(1, ratio - .25); slow = .016; frames = 41; size() } }
}
function draw(time, dt = 1) {
  const p = portrait(), c = T.cameraAt(u, p), o = world.studio.open * step(u, 98.2, 99.4), a = T.carry(u); let [x, y, z] = c.pos, [lx, ly, lz] = c.look;
  const back = 1 + o * (p ? .6 : .24); x = a[0] + (x - a[0]) * back; y = a[1] + (y - a[1]) * back; z = a[2] + (z - a[2]) * back; if (p) { lz += o * .95; z += o * .6 }
  if (!calm && !coarse) for (const i of [0, 1]) cam[i] += (look[i] - cam[i]) * (1 - Math.exp(-dt * 4));
  camera.fov = c.fov; camera.position.set(x + cam[0] * .35, y - cam[1] * .22, z); camera.lookAt(lx, ly, lz); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); world.update(u, time); renderer.render(scene, camera);
}
size(); first = false; setPhase('rest'); u = target = clamp(scrollY / PX, 0, 100); addEventListener('resize', size); renderer.setAnimationLoop(frame);
// for review and tests: jump anywhere without waiting
window.journey = { get u() { return u }, get target() { return target }, jump(x) { stop(); quietAt = 0; place(x); u = target }, world: () => world, project, choice, acts, draw, frame, renderer, camera, get phase() { return phase }, busy: () => !!(travel || drag) };
