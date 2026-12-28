import { Turntable } from './turntable.js';

const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const calm = matchMedia('(prefers-reduced-motion:reduce)');

// ---- hero donut
const hint = $('#hint'), net = navigator.connection;
// Every screen gets the full-quality frames. The lighter set is only for slow connections.
const slow = /2g|3g/.test(net?.effectiveType || ''), phone = Math.min(innerWidth, innerHeight) < 700;
export const donut = new Turntable($('#plate'), {
  frames: 48, keep: phone ? 8 : 12,
  src: i => `img/turn${slow ? '-s' : ''}/${String(i).padStart(2, '0')}.webp`,
  onReady: () => { hint.hidden = false },
  onTurn: () => hint.classList.add('gone'),
});
// Frames wait until the page itself has loaded. On data saver or a slow line they wait for the first touch.
const frugal = net?.saveData || /2g/.test(net?.effectiveType || '');
const start = () => { if (!frugal) (window.requestIdleCallback || setTimeout)(() => donut.load()) };
document.readyState === 'complete' ? start() : addEventListener('load', start, { once: true });

// ---- scroll: the donut turns as it leaves, then the camera moves in on the ear of wheat
const origin = $('#origin'), wheat = $('#wheat'); let queued = false;
const onScroll = () => {
  queued = false; if (calm.matches) { wheat.style.transform = ''; donut.scroll = 0; return }
  const vh = innerHeight, y = scrollY;
  if (y < vh * 1.2) donut.scroll = y / vh * 11;
  const p = clamp((y - origin.offsetTop + vh * .5) / (origin.offsetHeight - vh * .5)), e = p * p * (3 - 2 * p);
  wheat.style.transform = `scale(${1 + e * .42})`;
};
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll) } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); onScroll();

// ---- flavors
const parts = document.querySelectorAll('.flavours [data-flavour]');
const pick = k => parts.forEach(el => { const on = el.dataset.flavour === k; el.classList.toggle('on', on); if (el.tagName === 'P') el.hidden = !on; else el.setAttribute('aria-hidden', !on) });
$('.pick').addEventListener('change', e => pick(e.target.value));
pick(document.querySelector('.pick input:checked').value);      // a reload can restore an earlier choice
