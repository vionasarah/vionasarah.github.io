/* Four quarters. Each holds one glaze and, if wanted, one topping. */
export const FIN = [
  { id: 'drip', name: 'Strawberry', kind: 'glaze' }, { id: 'chocolate', name: 'Chocolate', kind: 'glaze' }, { id: 'matcha', name: 'Matcha', kind: 'glaze' }, { id: 'vanilla', name: 'Vanilla', kind: 'glaze' },
  { id: 'pistachio', name: 'Pistachio', kind: 'top' }, { id: 'almond', name: 'Almond', kind: 'top' }];
const NAME = { berry: 'strawberry crumbs', ...Object.fromEntries(FIN.map(f => [f.id, f.name])) };
const WHERE = ['top right', 'bottom right', 'bottom left', 'top left'], $ = s => document.querySelector(s);
const wedge = i => { const a = i * 90; return `conic-gradient(from ${a}deg at 50% 50%,#000 0,#000 90deg,transparent 90deg)` };
const img = (src, alt = '') => { const e = new Image(); e.src = src; e.alt = alt; e.draggable = false; return e };

export function pie(plan) {
  const p = document.createElement('div'); p.className = 'pie';
  p.append(img('img/plain-drip.webp'));      // lies under the four quarters, so no gap shows between them
  plan.forEach((q, i) => { const d = document.createElement('div'); d.className = 'q'; d.style.maskImage = d.style.webkitMaskImage = wedge(i); d.append(img(`img/plain-${q.glaze}.webp`)); if (q.top) d.append(img(`img/top-${q.top}.webp`)); p.append(d) });
  return p;
}

export function mixer({ pack }) {
  const stage = $('#stage'), shelf = $('#shelf'), say = $('#mixSay'), finish = $('#finish'); let plan, held = null, done = false;
  const base = document.createElement('div'); stage.append(base); const hits = [];
  WHERE.forEach((w, i) => { const b = document.createElement('button'); b.className = 'hit'; b.style[i === 0 || i === 3 ? 'top' : 'bottom'] = '8%'; b.style[i < 2 ? 'right' : 'left'] = '8%'; b.onclick = () => held ? put(i, held) : tell('Pick a finish first, then a quarter.'); stage.append(b); hits.push(b) });
  const tell = t => { say.textContent = t };
  const name = id => NAME[id];
  const label = () => hits.forEach((b, i) => b.setAttribute('aria-label', `${WHERE[i]} quarter: ${name(plan[i].glaze)}${plan[i].top ? ' with ' + name(plan[i].top) : ''}`));
  const reset = () => { plan = WHERE.map(() => ({ glaze: 'drip', top: 'berry' })); done = false; finish.textContent = 'Finish my donut'; stage.classList.remove('done'); base.replaceChildren(pie(plan)); label(); tell('Pick a finish to begin.') };
  async function put(i, f, at) {
    if (done) { done = false; finish.textContent = 'Finish my donut'; stage.classList.remove('done') }
    // the crumbs belong to the strawberry glaze: they come and go with it
    if (f.kind === 'glaze') { plan[i].glaze = f.id; if (f.id === 'drip') plan[i].top = 'berry'; else if (plan[i].top === 'berry') plan[i].top = null } else plan[i].top = plan[i].top === f.id ? null : f.id;
    const q = base.querySelectorAll('.q')[i], old = [...q.children], add = [img(`img/plain-${plan[i].glaze}.webp`)]; if (plan[i].top) add.push(img(`img/top-${plan[i].top}.webp`));
    label(); tell(`${f.name} ${f.kind === 'top' && !plan[i].top ? 'taken off' : 'on'} the ${WHERE[i]} quarter.`);
    await Promise.all(add.map(e => e.decode().catch(() => { }))); if (!old.every(e => e.isConnected)) return; q.append(...add);
    const [x, y] = at || [i < 2 ? 70 : 30, i === 0 || i === 3 ? 30 : 70];
    const a = add.map(e => e.animate([{ clipPath: `circle(0% at ${x}% ${y}%)` }, { clipPath: `circle(80% at ${x}% ${y}%)` }], { duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 750, easing: 'cubic-bezier(.3,.6,.3,1)' }).finished); await Promise.allSettled(a); old.forEach(e => e.remove());
  }
  const hold = f => { held = f; shelf.querySelectorAll('.fin').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === f?.id)); if (f) tell(`${f.name} in hand. Now choose a quarter.`) };
  FIN.forEach(f => {
    const b = document.createElement('button'), pic = `url(img/${f.kind === 'glaze' && f.id !== 'drip' ? 'plain' : 'over'}-${f.id}.webp)`; b.className = 'fin'; b.dataset.id = f.id; b.setAttribute('aria-pressed', false); b.innerHTML = `<i></i><span>${f.name}</span>`; Object.assign(b.firstChild.style, { backgroundImage: pic, backgroundSize: '380%', backgroundPosition: '24% 62%' });
    b.onclick = e => { if (e.detail === 0 || !b.moved) hold(held === f ? null : f); b.moved = false };
    b.addEventListener('pointerdown', v => {
      if (v.button) return; b.moved = false; b.setPointerCapture(v.pointerId); let g;
      const over = w => { const r = stage.getBoundingClientRect(), x = (w.clientX - r.left) / r.width, y = (w.clientY - r.top) / r.height, d = Math.hypot(x - .5, y - .5); return d < .42 ? [x > .5 ? (y < .5 ? 0 : 1) : (y > .5 ? 2 : 3), x * 100, y * 100] : null };
      const mv = w => { if (!g && Math.hypot(w.clientX - v.clientX, w.clientY - v.clientY) > 7) { b.moved = true; g = document.createElement('div'); g.className = 'ghost'; g.style.cssText = b.firstChild.style.cssText; document.body.append(g) } if (g) { g.style.left = w.clientX + 'px'; g.style.top = w.clientY + 'px'; const o = over(w); hits.forEach((h, i) => h.classList.toggle('over', o?.[0] === i)) } };
      const up = w => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); hits.forEach(h => h.classList.remove('over')); if (g) { g.remove(); const o = w.type === 'pointerup' && over(w); if (o) put(o[0], f, [o[1], o[2]]) } };
      b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    });
    shelf.append(b);
  });
  finish.onclick = () => {
    if (!done) { done = true; hold(null); stage.classList.add('done'); tell('Your masterpiece is ready.'); finish.textContent = 'Put it in my box'; return }
    const from = stage.getBoundingClientRect(); document.querySelector('#box').scrollIntoView(); const copy = plan.map(q => ({ ...q })); setTimeout(() => pack({ name: 'Your own mix', plan: copy }, from), matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 650);
  };
  $('#again').onclick = () => { hold(null); reset() }; reset();
}
