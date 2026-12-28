/* Ordering. The button that follows the visitor leads to the box; once something is in it, it opens the order.
   The order is written out as a WhatsApp message. This is a sample shop: SHOWN is a made-up number that is only shown.
   For a real one put its number in SHOP, with country code, digits only; while that is empty WhatsApp asks who to send to. */
import { called, money, price } from './mix.js';
const SHOP = '', SHOWN = '+1 (212) 555-01xx', $ = s => document.querySelector(s);

export function ordering(full) {
  const pill = $('#order'), button = $('#orderBox'), sheet = $('#sheet'), list = $('#orderList'), send = $('#send'), who = $('#who'), say = $('#boxSay'); let atBox = false, atEnd = false;
  const box = () => full.filter(Boolean), lines = () => { const n = new Map(); for (const d of box()) { const parts = [...new Set(d.map(q => called([q])))], k = parts.length > 1 ? 'own mix: ' + parts.join(' / ').toLowerCase() : parts[0]; const at = n.get(k) || [0, 0]; n.set(k, [at[0] + 1, at[1] + price(d)]) } return [...n].map(([k, [c, sum]]) => [c, k[0].toUpperCase() + k.slice(1), sum]) }, total = () => box().reduce((a, d) => a + price(d), 0);
  const link = () => { const name = who.value.trim(); send.href = `https://wa.me/${SHOP}?text=` + encodeURIComponent(`Hello Halm, I would like to order:\n${lines().map(([c, k, sum]) => `${c} x ${k}, ${money(sum)}`).join('\n')}\nTotal: ${money(total())}${name ? `\nName: ${name}` : ''}`) };
  function paint() {
    const n = box().length; button.setAttribute('aria-disabled', !n); button.textContent = n ? `Order ${n} for ${money(total())}` : 'Order now'; pill.textContent = n ? `Order (${n})` : 'Order now'; pill.classList.toggle('away', (atBox && !n) || atEnd);
  }
  function open() {
    if (!box().length) { say.textContent = 'Choose a base first, then you can order.'; return }
    list.replaceChildren(...lines().map(([c, k, sum]) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), m = document.createElement('span'); b.textContent = c; s.textContent = k; m.textContent = money(sum); m.className = 'cost'; li.append(b, s, m); return li })); $('#total').textContent = money(total()); link(); sheet.showModal();
  }
  pill.onclick = e => { if (box().length) { e.preventDefault(); open() } }; button.onclick = open; who.oninput = link; $('#keep').onclick = () => sheet.close(); sheet.onclick = e => { if (e.target === sheet) sheet.close() };
  new IntersectionObserver(([e]) => { atBox = e.isIntersecting; paint() }, { rootMargin: '-35% 0px -35% 0px' }).observe($('#box')); new IntersectionObserver(([e]) => pill.classList.toggle('pale', e.isIntersecting), { rootMargin: '-14% 0px -85% 0px' }).observe($('#fry')); new IntersectionObserver(([e]) => { atEnd = e.isIntersecting; paint() }, { rootMargin: '0px 0px -30% 0px' }).observe($('footer .btn')); paint(); document.querySelectorAll('.shop').forEach(e => { e.textContent = SHOWN }); return paint;
}
