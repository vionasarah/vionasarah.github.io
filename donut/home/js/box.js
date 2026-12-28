import { pie } from './mix.js';
const $ = s => document.querySelector(s), MENU = [['drip', 'Chocolate'], ['strawberry', 'Strawberry'], ['matcha', 'Matcha'], ['vanilla', 'Vanilla'], ['pistachio', 'Pistachio'], ['almond', 'Almond']];
const COLS = [27.6, 50, 72.4], ROWS = [33.8, 66.2], NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const make = d => { const e = document.createElement('div'); e.className = 'in'; if (d.plan) e.append(pie(d.plan)); else { const i = new Image(); i.src = `img/over-${d.id}.webp`; i.alt = ''; e.append(i) } return e };

export function boxer() {
  const slots = [], full = Array(6).fill(null), say = $('#boxSay'), empty = $('#empty');
  for (let i = 0; i < 6; i++) { const b = document.createElement('button'); b.className = 'slot'; b.style.left = COLS[i % 3] + '%'; b.style.top = ROWS[i / 3 | 0] + '%'; b.onclick = () => take(i); $('#slots').append(b); slots.push(b) }
  const tell = extra => {
    const n = full.filter(Boolean).length, left = 6 - n; empty.hidden = !n; say.textContent = extra || (left ? `${NUM[left]} place${left > 1 ? 's' : ''} free.` : 'Your box is full.');
    slots.forEach((b, i) => { b.disabled = !full[i]; b.setAttribute('aria-label', full[i] ? `Take ${full[i].name} out of the box` : `Place ${i + 1}, empty`) });
  };
  const take = i => { const e = slots[i].firstChild; if (!full[i] || !e) return; full[i] = null; tell(); e.animate([{}, { transform: 'translateY(-60%) scale(1.15) rotate(20deg)', opacity: 0 }], { duration: 380, easing: 'ease-in' }).finished.finally(() => e.remove()) };
  function add(d, from) {
    const i = full.indexOf(null); if (i < 0) return tell('Your box is full. Take one out to swap it.'); full[i] = d; const e = make(d); slots[i].replaceChildren(e); tell();
    const to = e.getBoundingClientRect(); if (!from || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const f = from, x = f.left + f.width / 2 - to.left - to.width / 2, y = f.top + f.height / 2 - to.top - to.height / 2, k = f.width / to.width; e.style.zIndex = 9; slots[i].style.zIndex = 9;
    e.animate([{ transform: `translate(${x}px,${y}px) scale(${k})` }, { transform: `translate(${x * .45}px,${y * .45 - 90}px) scale(${Math.max(1.35, k)}) rotate(-24deg)`, offset: .55 }, { transform: 'none' }], { duration: 820, easing: 'cubic-bezier(.45,.05,.3,1)' }).finished.finally(() => { slots[i].style.zIndex = '' });
  }
  MENU.forEach(([id, name]) => { const li = document.createElement('li'), b = document.createElement('button'); b.className = 'pick'; b.innerHTML = `<img src="img/over-${id}.webp" alt="" width="800" height="800"><span>${name}</span>`; b.setAttribute('aria-label', `Add ${name} to the box`); b.onclick = () => add({ id, name }, b.firstChild.getBoundingClientRect()); li.append(b); $('#counter').append(li) });
  empty.onclick = () => { full.forEach((d, i) => d && take(i)) }; tell(); return { add, full };
}
