/* A donut is a plan of four quarters, each with a base and, if wanted, one topping.
   Tapping dresses the whole donut; dragging dresses one quarter. */
export const BASES = [['bare', 'Plain'], ['drip', 'Strawberry'], ['chocolate', 'Chocolate'], ['matcha', 'Matcha'], ['vanilla', 'Vanilla']].map(([id, name]) => ({ id, name, kind: 'base' }));
export const TOPS = [['berry', 'Dried berry'], ['pistachio', 'Pistachio'], ['almond', 'Almond'], ['white', 'White choc'], ['dark', 'Dark choc']].map(([id, name]) => ({ id, name, kind: 'top' }));
const NAME = Object.fromEntries([...BASES, ...TOPS].map(f => [f.id, f.name])), WHERE = ['top right', 'bottom right', 'bottom left', 'top left'], $ = s => document.querySelector(s);
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const whole = (base, top = null) => WHERE.map(() => ({ base, top }));
export const called = plan => { const s = [...new Set(plan.map(q => NAME[q.base] + (q.top ? ' with ' + NAME[q.top].toLowerCase() : '')))]; return s.length > 1 ? 'Your own mix' : s[0] };
/* Sample prices in dollars, the cents left as xx. A plain donut, one with cream, and what a topping adds. */
export const PLAIN = 2, CREAM = 3, TOPPING = 1;
export const money = n => `$${n}.xx`, price = plan => Math.max(...plan.map(q => (q.base === 'bare' ? PLAIN : CREAM) + (q.top ? TOPPING : 0)));
const same = (plan, k) => plan.every(q => q[k] === plan[0][k]);
const wedge = i => `conic-gradient(from ${i * 90}deg at 50% 50%,#000 0,#000 90deg,transparent 90deg)`;
const img = src => { const e = new Image(); e.src = src; e.alt = ''; e.draggable = false; return e }, mask = (e, m) => { e.style.mask = e.style.webkitMask = m; return e };

export function pie(plan) {
  const p = document.createElement('div'); p.className = 'pie'; p.append(img(`img/plain-${plan[0].base}.webp`));      // also lies under the quarters, so no gap shows
  if (!same(plan, 'base')) plan.forEach((q, i) => p.append(mask(img(`img/plain-${q.base}.webp`), wedge(i))));
  if (same(plan, 'top')) { if (plan[0].top) p.append(img(`img/top-${plan[0].top}.webp`)) } else plan.forEach((q, i) => q.top && p.append(mask(img(`img/top-${q.top}.webp`), wedge(i))));
  return p;
}
export const swatch = f => { const i = document.createElement('i'); i.style.backgroundImage = f.kind === 'base' ? `url(img/plain-${f.id}.webp)` : `url(img/top-${f.id}.webp),url(img/plain-${f.id === 'berry' ? 'drip' : f.id === 'dark' ? 'vanilla' : f.id === 'white' ? 'chocolate' : 'bare'}.webp)`; return i };

/* The topping leaves its dish and lands on the donut in three handfuls. */
export async function fly(id, from, home, quarter) {
  if (calm()) return; const to = home.getBoundingClientRect(), x = from.left + from.width / 2 - to.left - to.width / 2, y = from.top + from.height / 2 - to.top - to.height / 2, k = Math.max(.12, from.width / to.width * .9);
  const set = [0, 1, 2].map(n => { const w = document.createElement('div'); w.className = 'toss'; const e = mask(img(`img/top-${id}.webp`), `url(img/toss${n}.webp) center/100% 100%`); w.append(e); return quarter === undefined ? w : mask(w, wedge(quarter)) });
  await set[0].firstChild.decode().catch(() => { }); home.append(...set);
  await Promise.allSettled(set.map((w, n) => w.firstChild.animate([{ transform: `translate(${x}px,${y}px) scale(${k}) rotate(${n * 40}deg)`, opacity: 1 }, { transform: `translate(${x * .4}px,${y * .4 - to.height * .32}px) scale(${.75 + n * .1}) rotate(${n * 14 - 10}deg)`, offset: .55 }, { transform: 'none', opacity: 1 }], { duration: 720, delay: n * 110, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' }).finished)); return () => set.forEach(w => w.remove());
}

export function mixer({ pack }) {
  const stage = $('#stage'), say = $('#mixSay'), finish = $('#finish'), base = document.createElement('div'); let plan, done = false; stage.append(base); stage.setAttribute('role', 'img');
  const marks = WHERE.map((w, i) => { const b = document.createElement('div'); b.className = 'mark'; b.style[i === 0 || i === 3 ? 'top' : 'bottom'] = '8%'; b.style[i < 2 ? 'right' : 'left'] = '8%'; stage.append(b); return b });
  const tell = t => { say.textContent = t; stage.setAttribute('aria-label', called(plan)); document.querySelectorAll('#mix .fin').forEach(b => b.setAttribute('aria-pressed', plan.every(q => q.base === b.dataset.id || q.top === b.dataset.id))) };
  const reset = () => { plan = whole('bare'); undo(); base.replaceChildren(pie(plan)); tell('Start with a base.') };
  const undo = () => { done = false; finish.textContent = 'Finish my donut'; stage.classList.remove('done') };
  const settle = () => base.replaceChildren(pie(plan));
  async function put(f, from, i, at) {
    undo(); const which = i === undefined ? [0, 1, 2, 3] : [i], place = i === undefined ? 'whole donut' : WHERE[i] + ' quarter', off = f.kind === 'top' && which.every(n => plan[n].top === f.id);
    which.forEach(n => { if (f.kind === 'base') plan[n].base = f.id; else plan[n].top = off ? null : f.id });
    tell(off ? `${f.name} taken off.` : f.kind === 'base' ? `${f.name} base. Now choose a topping.` : `${f.name} on the ${place}.`);
    if (f.kind === 'base') {
      const p = pie(plan); await Promise.all([...p.children].map(e => e.decode().catch(() => { }))); base.append(p); const [x, y] = at || [50, 20];
      await p.animate([{ clipPath: `circle(0% at ${x}% ${y}%)` }, { clipPath: `circle(100% at ${x}% ${y}%)` }], { duration: calm() ? 0 : 850, easing: 'cubic-bezier(.3,.6,.3,1)' }).finished.catch(() => { }); if (p.isConnected) while (p.previousSibling) p.previousSibling.remove();
    } else if (off || at) { settle() } else { const clear = await fly(f.id, from, base); settle(); clear?.() }
  }
  for (const [box, list] of [['#mixBases', BASES], ['#mixTops', TOPS]]) list.forEach(f => {
    const b = document.createElement('button'); b.className = 'fin is-' + f.kind; b.dataset.id = f.id; b.append(swatch(f), Object.assign(document.createElement('span'), { textContent: f.name }));
    b.onclick = () => { if (!b.moved) put(f, b.firstChild.getBoundingClientRect()); b.moved = false };
    b.addEventListener('pointerdown', v => {
      if (v.button) return; b.moved = false; let g;
      const over = w => { const r = stage.getBoundingClientRect(), x = (w.clientX - r.left) / r.width, y = (w.clientY - r.top) / r.height; return Math.hypot(x - .5, y - .5) < .42 ? [x > .5 ? (y < .5 ? 0 : 1) : (y > .5 ? 2 : 3), x * 100, y * 100] : null };
      const mv = w => { if (!g && Math.hypot(w.clientX - v.clientX, w.clientY - v.clientY) > 9) { b.moved = true; b.setPointerCapture(v.pointerId); g = swatch(f); g.className = 'ghost is-' + f.kind; document.body.append(g) } if (g) { g.style.left = w.clientX + 'px'; g.style.top = w.clientY + 'px'; const o = over(w); marks.forEach((h, i) => h.classList.toggle('over', o?.[0] === i)) } };
      const up = w => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); marks.forEach(h => h.classList.remove('over')); if (g) { g.remove(); const o = w.type === 'pointerup' && over(w); if (o) put(f, null, o[0], [o[1], o[2]]); setTimeout(() => { b.moved = false }) } };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
    const li = document.createElement('li'); li.append(b); $(box).append(li);
  });
  finish.onclick = () => {
    if (!done) { done = true; stage.classList.add('done'); tell('Your masterpiece is ready.'); finish.textContent = 'Put it in my box'; return }
    const from = stage.getBoundingClientRect(), copy = plan.map(q => ({ ...q })); $('#box').scrollIntoView(); setTimeout(() => pack(copy, from, true), calm() ? 0 : 650);
  };
  $('#again').onclick = reset; reset(); return { get plan() { return plan } };
}
