/* One donut at a time: a base drops into the next place, then its topping flies onto it. */
import { ordering } from './order.js';
import { BASES, TOPS, pie, swatch, fly, whole, called, calm, money, PLAIN, CREAM, TOPPING } from './mix.js';
const $ = s => document.querySelector(s), COLS = [27.6, 50, 72.4], ROWS = [33.8, 66.2], NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];

export function boxer() {
  const slots = [], full = Array(6).fill(null), say = $('#boxSay'), empty = $('#empty'), tops = []; let now = -1, count = () => {};      // now: the donut waiting for a topping
  for (let i = 0; i < 6; i++) { const b = document.createElement('button'); b.className = 'slot'; b.style.left = COLS[i % 3] + '%'; b.style.top = ROWS[i / 3 | 0] + '%'; b.onclick = () => take(i); $('#slots').append(b); slots.push(b) }
  const left = () => { const n = 6 - full.filter(Boolean).length; return n ? `${NUM[n]} place${n > 1 ? 's' : ''} free.` : 'Your box is full.' };
  const tell = text => {
    say.textContent = text || left(); count(); empty.hidden = !full.some(Boolean); tops.forEach(b => b.setAttribute('aria-disabled', now < 0));
    slots.forEach((b, i) => { b.disabled = !full[i]; b.classList.toggle('now', i === now); b.setAttribute('aria-label', full[i] ? `Take ${called(full[i])} out of the box` : `Place ${i + 1}, empty`) });
  };
  const take = i => { const e = slots[i].firstChild; if (!full[i] || !e) return; full[i] = null; if (now === i) now = -1; tell(); e.animate([{}, { transform: 'translateY(-60%) scale(1.15) rotate(20deg)', opacity: 0 }], { duration: 380, easing: 'ease-in' }).finished.finally(() => e.remove()) };
  function add(plan, from, ready) {
    const i = full.indexOf(null); if (i < 0) return tell('Your box is full. Take one out to swap it.');
    full[i] = plan; now = ready ? -1 : i; const e = document.createElement('div'); e.className = 'in'; e.append(pie(plan)); slots[i].replaceChildren(e); tell(ready ? '' : 'Now its topping.');
    const to = e.getBoundingClientRect(); if (!from || calm()) return;
    const x = from.left + from.width / 2 - to.left - to.width / 2, y = from.top + from.height / 2 - to.top - to.height / 2, k = from.width / to.width; slots[i].style.zIndex = 9;
    e.animate([{ transform: `translate(${x}px,${y}px) scale(${k})` }, { transform: `translate(${x * .45}px,${y * .45 - 90}px) scale(${Math.max(1.35, k)}) rotate(-24deg)`, offset: .55 }, { transform: 'none' }], { duration: 820, easing: 'cubic-bezier(.45,.05,.3,1)' }).finished.finally(() => { slots[i].style.zIndex = '' });
  }
  async function top(f, from) {
    if (now < 0) return tell(full.includes(null) ? 'Choose a base first.' : left());
    const i = now, plan = whole(full[i][0].base, f.id), e = slots[i].firstChild; full[i] = plan; tell(full.includes(null) ? left() + ' Next base?' : left()); slots[i].style.zIndex = 9;
    const clear = await fly(f.id, from, e); if (full[i] === plan) e.replaceChildren(pie(plan)); else clear?.(); slots[i].style.zIndex = '';
  }
  for (const [list, home] of [[BASES, '#boxBases'], [TOPS, '#boxTops']]) list.forEach(f => {
    const li = document.createElement('li'), b = document.createElement('button'), i = swatch(f); b.className = 'pick is-' + f.kind; b.dataset.id = f.id; b.append(i, Object.assign(document.createElement('span'), { textContent: f.name })); if (f.kind === 'base') b.append(Object.assign(document.createElement('small'), { textContent: money(f.id === 'bare' ? PLAIN : CREAM) }));
    b.onclick = () => f.kind === 'base' ? add(whole(f.id), i.getBoundingClientRect()) : top(f, i.getBoundingClientRect()); if (f.kind === 'top') tops.push(b); li.append(b); $(home).append(li);
  });
  $('#topCost').textContent = `+ ${money(TOPPING)}`; empty.onclick = () => { full.forEach((d, i) => d && take(i)) }; count = ordering(full); tell(); return { add, full, get now() { return now } };
}
