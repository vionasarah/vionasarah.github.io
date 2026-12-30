/* Ordering. The button in the bar leads to the box; once something is in it, it opens the order.
   This is a sample shop: placing the order only says so, nothing leaves the page. */
import { called, money, price } from './mix.js';
const $ = s => document.querySelector(s);

export function ordering(full) {
  const pill = $('#order'), button = $('#orderBox'), sheet = $('#sheet'), form = $('#orderForm'), thanks = $('#thanks'), list = $('#orderList'), who = $('#who'), say = $('#boxSay');
  const box = () => full.filter(Boolean), lines = () => { const n = new Map(); for (const d of box()) { const parts = [...new Set(d.map(q => called([q])))], k = parts.length > 1 ? 'own mix: ' + parts.join(' / ').toLowerCase() : parts[0]; const at = n.get(k) || [0, 0]; n.set(k, [at[0] + 1, at[1] + price(d)]) } return [...n].map(([k, [c, sum]]) => [c, k[0].toUpperCase() + k.slice(1), sum]) }, total = () => box().reduce((a, d) => a + price(d), 0);
  function paint() {
    const n = box().length; button.setAttribute('aria-disabled', !n); button.textContent = n ? `Order ${n} for ${money(total())}` : 'Order now'; pill.textContent = n ? `Order (${n})` : 'Order now';
  }
  function open() {
    if (!box().length) { say.textContent = 'Choose a base first, then you can order.'; return }
    list.replaceChildren(...lines().map(([c, k, sum]) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), m = document.createElement('span'); b.textContent = c; s.textContent = k; m.textContent = money(sum); m.className = 'cost'; li.append(b, s, m); return li })); $('#total').textContent = money(total()); form.hidden = false; thanks.hidden = true; sheet.setAttribute('aria-labelledby', 'sheetTitle'); sheet.showModal();
  }
  pill.onclick = e => { if (box().length) { e.preventDefault(); open() } }; button.onclick = open; $('#keep').onclick = $('#back').onclick = () => sheet.close(); sheet.onclick = e => { if (e.target === sheet) sheet.close() };
  form.onsubmit = e => { e.preventDefault(); const name = who.value.trim(), title = $('#thanksTitle'); title.textContent = name ? `Thank you, ${name}` : 'Thank you'; form.hidden = true; thanks.hidden = false; sheet.setAttribute('aria-labelledby', 'thanksTitle'); title.focus() };
  paint(); return paint;
}
