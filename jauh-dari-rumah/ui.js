// UI: dialog, pilihan, peta, buku catatan, dan kontrol (keyboard, mouse, sentuh).
import { G } from './mesin.js';
import { CERITA, TUJUAN } from './cerita.js';
import * as S from './suara.js';
export const $ = s => document.querySelector(s);

// Simpanan
const KUNCI = 'jauh-dari-rumah';
export const awal = () => ({ tahap: 'pasar', kata: {}, barang: [], opsi: { nama: 'Kira', tubuh: 'p', gaya: 'rambut', rambut: '#4a3028', kulit: '#f6dcc6', jaket: '#f2b632' } });
export let D = awal();
export const adaSimpanan = () => { try { return JSON.parse(localStorage.getItem(KUNCI)); } catch { return null; } };
export function muat() { D = Object.assign(awal(), adaSimpanan()); if (!['rambut', 'topi', 'hijab'].includes(D.opsi.gaya)) D.opsi = { ...awal().opsi, nama: D.opsi.nama, tubuh: D.opsi.tubuh, jaket: D.opsi.jaket }; }
export function baru() { D = awal(); }
export function simpan(tahap) { if (tahap) D.tahap = tahap; try { localStorage.setItem(KUNCI, JSON.stringify(D)); } catch { } }

// Dialog
const kotak = $('#dialog'), isi = kotak.querySelector('p');
let teruskan = null;
const aman = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export async function kata(siapa, teks) {
  const nama = s => s.replaceAll('{nama}', D.opsi.nama);
  siapa = nama(siapa); teks = nama(teks);
  const arti = []; let n = 0;
  const bungkus = s => aman(s).split(/(\s+)/).map(w => w.trim() ? `<span style="animation-delay:${(n++ * .045).toFixed(2)}s">${w}</span>` : w).join('');
  isi.innerHTML = teks.split(/(\{[^}]+\})/).map(b => {
    const m = b.match(/^\{(.+)\|(.+)\}$/); if (!m) return bungkus(b);
    D.kata[m[1]] = m[2]; arti.push(`${m[1]} = ${m[2]}`); return `<em>${bungkus(m[1])}</em>`;
  }).join('');
  kotak.querySelector('b').textContent = siapa; kotak.querySelector('small').textContent = arti.join(', ');
  kotak.classList.toggle('kisah', !siapa); kotak.classList.remove('tuntas'); kotak.hidden = false; G.geserMau = .1; G.bicara = siapa; G.mulut = true;
  const jam = setTimeout(() => { kotak.classList.add('tuntas'); G.mulut = false; }, n * 90 + 500);
  await new Promise(ok => teruskan = () => {
    if (!kotak.classList.contains('tuntas')) { clearTimeout(jam); kotak.classList.add('tuntas'); G.mulut = false; return; }
    teruskan = null; S.bunyi('klik'); ok();
  });
}
export async function cerita(kunci, saat = {}) {
  let i = 0;
  for (const [siapa, teks] of CERITA[kunci]) { saat[i]?.(); await kata(siapa, teks); i++; }
  kotak.hidden = true; G.geserMau = 0; G.bicara = null;
}
kotak.onclick = () => teruskan?.();

export function pilih(judul, daftar) {
  const p = $('#pilihan'); p.innerHTML = ''; p.hidden = false; G.geserMau = .06;
  const h = document.createElement('h3'); h.textContent = judul; p.append(h);
  return new Promise(ok => daftar.forEach(d => {
    const b = document.createElement('button'); b.textContent = d.teks; b.className = d.kelas || ''; if (d.warna) b.style.background = d.warna;
    b.onclick = () => { p.hidden = true; G.geserMau = 0; S.bunyi('klik'); ok(d.nilai); }; p.append(b);
  }));
}
let jamKabar;
export function kabar(t) { const k = $('#kabar'); k.textContent = t; k.classList.add('ada'); clearTimeout(jamKabar); jamKabar = setTimeout(() => k.classList.remove('ada'), 2600); }
export function tujuan(k) { $('#tujuan').textContent = TUJUAN[k] || ''; }
export const tabir = async (tutup, ms = 600) => { $('#tabir').style.opacity = tutup ? 1 : 0; await new Promise(r => setTimeout(r, ms / G.laju)); };

// Peta Emil: selembar kertas hijau dengan sungai Weser
export function bukaPeta() {
  S.bunyi('peta');
  const el = $('#peta'), l = el.firstElementChild, selesai = D.barang.includes('kepang');
  const air = y => 66 + Math.sin(y / 72) * 24, KOTA = [[116, 120], [128, 236], [214, 352], [96, 420], [112, 524]];
  let alur = `M${air(0)} 0`; for (let y = 15; y <= 600; y += 15) alur += `L${air(y).toFixed(1)} ${y}`;
  let h = ''; const acak = i => (Math.sin(i * 91.7) + 1) / 2;
  for (let i = 0; i < 90; i++) {
    const x = acak(i) * 400, y = 60 + acak(i + 200) * 530; const sungai = air(y);
    if (Math.abs(x - sungai) < 24 || (y < 80 && x < 270) || KOTA.some(([a, b]) => x > a - 26 && x < a + 180 && y > b - 26 && y < b + 42)) continue;
    const s = 6 + acak(i + 50) * 8; h += `<path d="M${x} ${y - s * 1.9}l${s} ${s * 1.9}h${-2 * s}z" fill="${i % 3 ? '#1f4a43' : '#397566'}"/>`;
  }
  l.innerHTML = `<svg viewBox="0 0 400 600" preserveAspectRatio="none" aria-hidden="true">${h}
  <path d="${alur}" fill="none" stroke="#7fb4c4" stroke-width="13" stroke-linecap="round"/>
  <path d="M112 524Q80 470 96 420C120 360 180 390 214 352C250 300 160 280 128 236C96 190 150 170 116 120" fill="none" stroke="#f2b632" stroke-width="4" stroke-dasharray="3 10" stroke-linecap="round"/>
  <path d="M133 0V600M267 0V600M0 200H400M0 400H400" stroke="#15253a" stroke-opacity=".16" stroke-width="2"/></svg>
  <button class="kecil tutup">Tutup</button>`;
  return new Promise(ok => {
    const pin = (nama, ket, x, y, kls, f) => { const b = document.createElement('button'); b.className = 'kota ' + kls; b.style.cssText = `left:${x / 4}%;top:${y / 6}%`; b.innerHTML = `<span>${nama}<small>${ket}</small></span>`; b.onclick = f; l.append(b); };
    const tutup = v => { el.hidden = true; ok(v); };
    const nanti = () => kabar('Kota ini dibuka di versi berikutnya.');
    pin('Bremen', 'Para musisi', 116, 120, '', nanti); pin('Hameln', 'Peniup Seruling', 128, 236, '', nanti); pin('Sababurg', 'Putri Tidur', 214, 352, '', nanti);
    pin('Trendelburg', selesai ? 'Rapunzel sudah pulang' : 'Pergi ke Rapunzel', 96, 420, selesai ? 'selesai' : 'buka', () => selesai ? kabar('Rapunzel sudah pulang.') : tutup('trendelburg'));
    pin('Kassel', 'Kamar kosmu', 112, 524, 'selesai', () => kabar('Kamu sedang di sini.'));
    l.querySelector('.tutup').onclick = () => tutup(null); el.hidden = false;
  });
}
$('#bCatatan').onclick = () => {
  const b = $('#buku').firstElementChild, w = Object.entries(D.kata);
  const PITA = { kuning: 'Pita kuning, satu simpul', merah: 'Pita merah, dua simpul', biru: 'Pita biru, tiga simpul', kepang: 'Kepang Rapunzel', lampu: 'Lampu meja dari Herr Yılmaz' };
  b.innerHTML = `<button class="kecil tutup">Tutup</button><h2>Catatan</h2><h3>Barang</h3>${D.barang.map(x => `<p>${PITA[x] || x}</p>`).join('') || '<p>Belum ada. Dekati benda yang ditandai cahaya kuning.</p>'}
  <h3>Kata Jerman</h3>${w.length ? `<dl>${w.map(([a, c]) => `<dt>${aman(a)}</dt><dd>${aman(c)}</dd>`).join('')}</dl>` : '<p>Kata baru muncul di sini saat kamu mengobrol.</p>'}
  <h3>Cara bermain</h3><p>Laptop: panah atau WASD untuk berjalan, E untuk memeriksa.</p><p>HP: geser jari di layar untuk berjalan, lalu ketuk tombol kuning.</p>`;
  $('#buku').hidden = false; b.querySelector('.tutup').onclick = () => $('#buku').hidden = true; b.querySelector('.tutup').focus();
};
const labelSuara = () => $('#bSuara').textContent = S.bersuara() ? 'Suara nyala' : 'Suara mati';
$('#bSuara').onclick = () => { S.tukar(); labelSuara(); }; labelSuara();
addEventListener('pointerdown', S.hidupkan, true); addEventListener('keydown', S.hidupkan, true);

// Kontrol gerak
export const masuk = { x: 0, z: 0, klik: null };
const tombol = new Set(), ARAH = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const hitung = () => { masuk.x = masuk.z = 0; for (const k of tombol) { masuk.x += ARAH[k][0]; masuk.z += ARAH[k][1]; } };
addEventListener('keydown', e => {
  if (e.target.matches('input')) return;
  if (e.code === 'Escape') { $('#buku').hidden = true; if (!$('#peta').hidden) $('#peta .tutup').click(); }
  if (ARAH[e.code]) { tombol.add(e.code); hitung(); e.preventDefault(); }
  if (['KeyE', 'Enter', 'Space'].includes(e.code) && !e.repeat) {
    if (!kotak.hidden) { e.preventDefault(); teruskan?.(); }
    else if (!e.target.matches('button') && !$('#aksi').hidden) { e.preventDefault(); $('#aksi').click(); }
  }
});
addEventListener('keyup', e => { tombol.delete(e.code); hitung(); });
addEventListener('blur', () => { tombol.clear(); hitung(); });
const kv = $('#kanvas'), tk = $('#tongkat'); let jari = null;
kv.addEventListener('pointerdown', e => {
  if (!kotak.hidden) return teruskan?.();
  if (e.pointerType === 'mouse') { masuk.klik = { x: e.clientX, y: e.clientY }; return; }
  if (jari) return;
  jari = { id: e.pointerId, x: e.clientX, y: e.clientY }; kv.setPointerCapture(e.pointerId);
  if (!$('#atas').hidden) { tk.style.left = jari.x + 'px'; tk.style.top = jari.y + 'px'; tk.hidden = false; tk.firstElementChild.style.translate = '0 0'; }
});
kv.addEventListener('pointermove', e => {
  if (jari?.id !== e.pointerId) return;
  let x = (e.clientX - jari.x) / 46, z = (e.clientY - jari.y) / 46; const p = Math.hypot(x, z); if (p > 1) { x /= p; z /= p; }
  tk.firstElementChild.style.translate = `${x * 36}px ${z * 36}px`; masuk.x = p > .2 ? x : 0; masuk.z = p > .2 ? z : 0;
});
const lepas = e => { if (jari?.id === e.pointerId) { jari = null; tk.hidden = true; masuk.x = masuk.z = 0; } };
kv.addEventListener('pointerup', lepas); kv.addEventListener('pointercancel', lepas);
