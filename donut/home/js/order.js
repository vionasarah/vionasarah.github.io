/* Ordering. The button that follows the visitor leads to the box; once something is in it, it opens the order.
   The order is written out as a WhatsApp message. SHOP is the shop's number with country code, digits only;
   while it is empty WhatsApp asks who to send it to. */
import { called } from './mix.js';
const SHOP = '', $ = s => document.querySelector(s);

export function ordering(full) {
  const pill = $('#order'), button = $('#orderBox'), sheet = $('#sheet'), list = $('#orderList'), send = $('#send'), who = $('#who'), say = $('#boxSay'); let atBox = false, atEnd = false;
  const box = () => full.filter(Boolean), lines = () => { const n = new Map(); for (const d of box()) { const parts = [...new Set(d.map(q => called([q])))], k = parts.length > 1 ? 'own mix: ' + parts.join(' / ').toLowerCase() : parts[0]; n.set(k, (n.get(k) || 0) + 1) } return [...n].map(([k, c]) => [c, k[0].toUpperCase() + k.slice(1)]) };
  const link = () => { const name = who.value.trim(); send.href = `https://wa.me/${SHOP}?text=` + encodeURIComponent(`Hello Halm, I would like to order:\n${lines().map(([c, k]) => `${c} x ${k}`).join('\n')}${name ? `\nName: ${name}` : ''}`) };
  function paint() {
    const n = box().length; button.setAttribute('aria-disabled', !n); button.textContent = n ? `Order ${n} donut${n > 1 ? 's' : ''}` : 'Order now'; pill.textContent = n ? `Order (${n})` : 'Order now'; pill.classList.toggle('away', (atBox && !n) || atEnd);
  }
  function open() {
    if (!box().length) { say.textContent = 'Choose a base first, then you can order.'; return }
    list.replaceChildren(...lines().map(([c, k]) => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = c; li.append(b, k); return li })); link(); sheet.showModal();
  }
  pill.onclick = e => { if (box().length) { e.preventDefault(); open() } }; button.onclick = open; who.oninput = link; $('#keep').onclick = () => sheet.close(); sheet.onclick = e => { if (e.target === sheet) sheet.close() };
  new IntersectionObserver(([e]) => { atBox = e.isIntersecting; paint() }, { rootMargin: '-35% 0px -35% 0px' }).observe($('#box')); new IntersectionObserver(([e]) => pill.classList.toggle('pale', e.isIntersecting), { rootMargin: '-14% 0px -85% 0px' }).observe($('#fry')); new IntersectionObserver(([e]) => { atEnd = e.isIntersecting; paint() }, { rootMargin: '0px 0px -30% 0px' }).observe($('footer .btn')); paint(); return paint;
}
