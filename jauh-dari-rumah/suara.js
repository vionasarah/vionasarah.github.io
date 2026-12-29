// SUARA: semua bunyi dibuat langsung oleh browser, tanpa file audio.
let bisu; try { bisu = localStorage.getItem('jdr-bisu'); } catch { }
let ac, induk, gema, nyala = bisu !== '1', lagu = null, jam;
const hz = n => 440 * 2 ** ((n - 69) / 12);
export function hidupkan() {
  if (ac) return ac.resume();
  try { ac = new (window.AudioContext || webkitAudioContext)(); } catch { return; }
  induk = ac.createGain(); induk.gain.value = nyala ? .5 : 0; induk.connect(ac.destination);
  gema = ac.createDelay(1); gema.delayTime.value = .34; const fb = ac.createGain(); fb.gain.value = .32;
  gema.connect(fb).connect(gema); fb.connect(induk);
  jam = setInterval(jadwal, 120);
}
export const bersuara = () => nyala;
export function tukar() { nyala = !nyala; try { localStorage.setItem('jdr-bisu', nyala ? '' : '1'); } catch { } if (induk) induk.gain.setTargetAtTime(nyala ? .5 : 0, ac.currentTime, .1); return nyala; }
function nada(n, t, lama, keras, tipe = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = tipe; o.frequency.value = hz(n);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(keras, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + lama);
  o.connect(g); g.connect(induk); g.connect(gema); o.start(t); o.stop(t + lama);
}
function desis(lama, f, keras, q = 1, tipe = 'bandpass') {
  const b = ac.createBuffer(1, ac.sampleRate * lama, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; l.type = tipe; l.frequency.value = f; l.Q.value = q; g.gain.value = keras;
  s.connect(l).connect(g).connect(induk); s.start();
}
// Melodi kotak musik, birama tiga. Angka = nada (60 = C), 0 = diam.
const MELODI = {
  pasar: { d: .3, n: [67, 0, 71, 74, 0, 71, 72, 0, 69, 67, 0, 0, 64, 0, 67, 72, 0, 71, 69, 0, 66, 67, 0, 0], b: [43, 48, 48, 43, 40, 48, 50, 43] },
  kos: { d: .42, n: [64, 0, 0, 67, 0, 71, 69, 0, 0, 0, 0, 0, 64, 0, 66, 67, 0, 64, 62, 0, 0, 0, 0, 0], b: [40, 45, 45, 45, 40, 48, 47, 47] },
  kereta: { d: .22, n: [67, 69, 71, 74, 0, 71, 72, 71, 69, 71, 0, 67, 64, 67, 69, 71, 0, 69, 67, 64, 66, 67, 0, 0], b: [43, 43, 48, 43, 48, 43, 50, 43] },
  menara: { d: .36, n: [69, 0, 72, 76, 0, 74, 72, 0, 71, 69, 0, 0, 65, 0, 69, 72, 0, 71, 68, 0, 71, 69, 0, 0], b: [45, 41, 43, 45, 41, 41, 40, 45] },
};
let i = 0, nanti = 0;
export function musik(nama) { if (lagu !== nama) { lagu = nama; i = 0; } }
function jadwal() {
  if (!lagu || ac.state !== 'running' || document.hidden) return;
  if (nanti < ac.currentTime) nanti = ac.currentTime + .05;
  const m = MELODI[lagu];
  while (nanti < ac.currentTime + .4) {
    const k = i % 24, putaran = (i / 24 | 0) % 4;
    if (m.n[k] && putaran !== 3) nada(m.n[k] + 12, nanti, 1.6, .09);
    if (k % 3 === 0) nada(m.b[k / 3], nanti, 1.8, .11, 'triangle');
    else if (putaran > 0) nada(m.b[k / 3 | 0] + (k % 3 === 1 ? 12 : 19), nanti, .7, .03, 'triangle');
    i++; nanti += m.d;
  }
}
export function bunyi(x) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime;
  if (x === 'langkah') desis(.07, 500, .13, .8);
  if (x === 'klik') nada(79, t, .12, .05, 'triangle');
  if (x === 'pecah') { for (let j = 0; j < 6; j++) setTimeout(() => desis(.12, 900 + Math.random() * 1500, .7, 5), j * 85); }
  if (x === 'terbang') for (let j = 0; j < 14; j++) nada(72 + [0, 2, 4, 7, 9][j % 5] + (j / 5 | 0) * 12, t + j * .07, 1, .05);
  if (x === 'dapat') [76, 79, 83, 88].forEach((n, j) => nada(n, t + j * .09, 1, .08));
  if (x === 'salah') { nada(55, t, .3, .1, 'triangle'); nada(54, t + .12, .4, .1, 'triangle'); }
  if (x === 'bisik') { desis(1.2, 2600, .12, 3); nada(88, t, 2, .025); }
  if (x === 'pulih') [60, 64, 67, 72, 76, 79, 84].forEach((n, j) => nada(n, t + j * .13, 2.6, .08));
  if (x === 'peta') desis(.35, 3000, .15, .6);
}
