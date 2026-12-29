// MAIN: urutan cerita dari awal sampai akhir.
import { THREE, G, tiapFrame, tween, tunggu, kamera, lihat, halus, cahaya, rakit, reduksi, ukur, muatFoto, render } from './mesin.js';
import { $, D, awal, muat, baru, simpan, adaSimpanan, cerita, pilih, kabar, tujuan, tabir, bukaPeta, masuk } from './ui.js';
import * as A from './adegan.js';
import { orang, kepang, siluet, W } from './model.js';
import { muatAktor, lepasOrang } from './aktor.js';
import { CERITA } from './cerita.js';
import * as S from './suara.js';

let pemain, sasaran = null, bebas = false, dekat = null, langkah = 0;
const penanda = new THREE.Group(); penanda.add(rakit(b => b.tabung(.17, 0, .34, W.kuning, 0, 0, 0, { n: 4, g: 1.1 })), cahaya('#ffc94d', 1.3, 0, 0, 0, .5));
const sinar = new THREE.Raycaster(), alas = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v = new THREE.Vector3();

function gantiDunia(d, denganPemain = true) {
  const lama = G.dunia;
  if (lama) lama.adegan.traverse(o => { if (o.isMesh || o.isPoints) o.geometry.dispose(); if (o.isLight) o.dispose?.(); });
  G.dunia = d; G.kunciKamera = false; sasaran = null; d.adegan.add(penanda); penanda.visible = false;
  if (denganPemain) {
    pemain = orang({ ...D.opsi, ransel: '#46586b', ekspresi: { relaxed: .25 } }); d.adegan.add(pemain); d.orang.push(pemain);
    pemain.position.set(d.muncul[0], 0, d.muncul[1]); pemain.rotation.y = d.muncul[2]; ikuti(1);
  }
}
function ikuti(k) {
  const d = G.dunia, p = pemain.position, o = d.geserKamera; let tx = p.x, ty = 1.25, tz = p.z - 1;
  if (d.pusatKamera) { const [x, y, z, a] = d.pusatKamera; tx = x + (p.x - x) * a; ty = y; tz = z + (p.z - z) * a; }
  lihat.t.lerp(v.set(tx, ty, tz), k); lihat.p.lerp(v.set(tx + o[0], ty + o[1], tz + o[2]), k);
}
const main = () => { bebas = true; $('#atas').hidden = false; if (G.kunciKamera) G.kunciKamera = false; };
const henti = () => { bebas = false; sasaran = null; $('#aksi').hidden = true; dekat = null; if (pemain) pemain.userData.laju = 0; };
const hadap = (o, x, z) => { const a = Math.atan2(x - o.position.x, z - o.position.z), b = o.rotation.y, s = Math.atan2(Math.sin(a - b), Math.cos(a - b)); return tween(.3, k => o.rotation.y = b + s * halus(k)); };

tiapFrame.push((dt, t) => {
  const d = G.dunia; if (!d || !pemain || !d.batas) return;
  const buka = bebas && $('#buku').hidden; let x = 0, z = 0;
  if (buka) {
    x = masuk.x; z = masuk.z;
    if (masuk.klik) { sinar.setFromCamera({ x: masuk.klik.x / innerWidth * 2 - 1, y: 1 - masuk.klik.y / innerHeight * 2 }, G.kamera); sasaran = sinar.ray.intersectPlane(alas, new THREE.Vector3()); if (sasaran) sasaran.sisa = 1; masuk.klik = null; }
    if (x || z) sasaran = null;
    else if (sasaran) { x = sasaran.x - pemain.position.x; z = sasaran.z - pemain.position.z; if (Math.hypot(x, z) < .15) { sasaran = null; x = z = 0; } }
  } else masuk.klik = null;
  const n = Math.hypot(x, z), u = pemain.userData;
  if (n > .01) {
    const kuat = sasaran ? 1 : Math.min(1, n), laju = 3.3 * kuat, p = pemain.position, px = p.x, pz = p.z;
    p.x += x / n * laju * dt; p.z += z / n * laju * dt;
    for (const c of d.lingkar) { const a = p.x - c.x, b = p.z - c.z, j = Math.hypot(a, b), R = c.r + .32; if (j < R && j) { p.x = c.x + a / j * R; p.z = c.z + b / j * R; } }
    for (const c of d.kotak) { const a = p.x - c.x, b = p.z - c.z, w = c.w + .3, h = c.d + .3; if (Math.abs(a) < w && Math.abs(b) < h) { if (w - Math.abs(a) < h - Math.abs(b)) p.x = c.x + Math.sign(a) * w; else p.z = c.z + Math.sign(b) * h; } }
    p.x = Math.max(d.batas[0], Math.min(d.batas[1], p.x)); p.z = Math.max(d.batas[2], Math.min(d.batas[3], p.z));
    if (sasaran && Math.hypot(p.x - px, p.z - pz) < laju * dt * .25 && (sasaran.sisa -= dt * 3) < 0) sasaran = null;
    const a = Math.atan2(x, z), s = Math.atan2(Math.sin(a - pemain.rotation.y), Math.cos(a - pemain.rotation.y)); pemain.rotation.y += s * Math.min(1, dt * 12);
    u.laju = laju; if ((langkah += dt * laju) > 1.3) { langkah = 0; S.bunyi('langkah'); }
  } else if (bebas) u.laju = 0;
  if (!G.kunciKamera) ikuti(Math.min(1, dt * 4.5));
  // Benda terdekat yang bisa diperiksa, dan penanda tujuan
  let b = null, jb = 99, tuju = null;
  for (const c of d.titik) { if (c.aktif && !c.aktif()) continue; if (c.utama?.()) tuju = c; const j = Math.hypot(c.x - pemain.position.x, c.z - pemain.position.z); if (j < c.r && j < jb) { b = c; jb = j; } }
  if (!buka) b = null;
  if (b !== dekat || (b && $('#aksi').textContent !== b.teks)) { dekat = b; $('#aksi').hidden = !b; if (b) $('#aksi').textContent = b.teks; }
  penanda.visible = !!tuju && bebas; if (tuju) penanda.position.set(tuju.tx ?? tuju.x, (tuju.y || 2.3) + (reduksi ? 0 : Math.sin(t * 3) * .12), tuju.tz ?? tuju.z); penanda.children[0].rotation.y = t * 1.5;
});
$('#aksi').onclick = async () => { const c = dekat; if (!c || !bebas) return; henti(); S.bunyi('klik'); if (c.hx !== undefined) await hadap(pemain, c.hx, c.hz); await c.aksi(); if (!c.pindah) main(); };
const titik = (x, z, r, teks, aksi, lain = {}) => G.dunia.titik.push({ x, z, r, teks, aksi, hx: x, hz: z, ...lain });
const ngobrol = k => () => cerita(k);

// ---------------- 0. Judul dan pembuatan tokoh ----------------
async function judul() {
  const d = A.pasar(); gantiDunia(d); $('#atas').hidden = true;
  pemain.position.set(1, 0, -1.2); pemain.rotation.y = .1;
  const sempit = innerWidth < 760;
  await kamera(sempit ? [1.9, 2.5, 6.6] : [.9, 2.3, 5.6], sempit ? [1.9, -.1, -3] : [.5, 1.7, -3], 0, 1);
  await tabir(false); S.musik('kos'); $('#judul').hidden = false; $('#bLanjutkan').hidden = !adaSimpanan();
  const lanjut = await new Promise(ok => { $('#bMulai').onclick = () => ok(false); $('#bLanjutkan').onclick = () => ok(true); });
  $('#judul').hidden = true;
  if (lanjut) { muat(); return TAHAP[D.tahap](); }
  baru(); await buat(); simpan('pasar'); await TAHAP.pasar();
}
async function buat() {
  const sempit = innerWidth < 760, f = $('#buat');
  const PIL = {
    tubuh: [['p', 'Perempuan'], ['l', 'Laki-laki']], gaya: [['rambut', 'Rambut saja'], ['topi', 'Topi rajut'], ['hijab', 'Hijab']],
    rambut: [['#4a3028', 'Cokelat tua'], ['#2c2a30', 'Hitam'], ['#8a5532', 'Cokelat'], ['#e3b869', 'Pirang'], ['#5d8f9c', 'Biru laut'], ['#e6b3b3', 'Merah muda']],
    kulit: [['#ffffff', 'Terang'], ['#f6dcc6', 'Kuning langsat'], ['#e3b78f', 'Sawo matang'], ['#bd8660', 'Cokelat'], ['#8a5c40', 'Gelap']],
    jaket: [['#f2b632', 'Kuning'], ['#e0685a', 'Merah'], ['#7fb0dc', 'Biru'], ['#86c08f', 'Hijau'], ['#ffffff', 'Putih']],
  };
  const pasang = () => { const r = pemain.rotation.y, p = pemain.position.clone(); G.dunia.adegan.remove(pemain); G.dunia.orang.splice(G.dunia.orang.indexOf(pemain), 1); lepasOrang(pemain); pemain = orang({ ...D.opsi, ransel: '#46586b', ekspresi: { happy: .4 } }); pemain.position.copy(p); pemain.rotation.y = r; G.dunia.adegan.add(pemain); G.dunia.orang.push(pemain); };
  for (const [k, isi] of Object.entries(PIL)) {
    const s = f.querySelector(`[data-k=${k}]`); s.querySelectorAll('button').forEach(b => b.remove());
    for (const [nilai, nama] of isi) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.v = nilai;
      if (s.classList.contains('warna')) { b.style.background = nilai; b.setAttribute('aria-label', nama); b.title = nama; } else b.textContent = nama;
      b.onclick = () => { D.opsi[k] = nilai; if (k === 'tubuh' && nilai === 'l' && D.opsi.gaya === 'hijab') D.opsi.gaya = 'rambut'; f.querySelector('[data-v=hijab]').hidden = D.opsi.tubuh === 'l'; tanda(); pasang(); S.bunyi('klik'); }; s.append(b);
    }
  }
  const tanda = () => f.querySelectorAll('fieldset button').forEach(b => b.setAttribute('aria-pressed', D.opsi[b.parentNode.dataset.k] === b.dataset.v));
  tanda(); pasang(); f.hidden = false; if (sempit) { G.bagian = .38; ukur(); }
  kamera(sempit ? [1.2, 1.7, 3.6] : [2, 1.9, 4.2], sempit ? [1.2, .92, -1.2] : [2, 1, -1.2], 1, 1);
  await new Promise(ok => f.onsubmit = e => { e.preventDefault(); D.opsi.nama = $('#iNama').value.trim().replace(/[{}|]/g, '') || 'Kira'; ok(); });
  document.activeElement?.blur(); f.hidden = true; G.bagian = 1; ukur();
}

// ---------------- 1. Pasar loak ----------------
async function pasar() {
  await tabir(true); const d = A.pasar(); gantiDunia(d); let tahap = 0; S.musik('pasar'); tujuan('');
  titik(-6, -1.4, 1.9, 'Bicara dengan penjual lampu', async () => { if (!tahap) { await cerita('lampu'); tahap = 1; tujuan('tunggu'); } else await cerita('lampuLagi'); }, { utama: () => !tahap, tx: -6, tz: -4.4, y: 3, hz: -4.4 });
  titik(9, -1.2, 1.9, 'Bicara dengan penjual buku', ngobrol('buku'), { hx: 9.4, hz: -4.5 });
  titik(-4.6, 4.2, 1.5, 'Bicara dengan pengunjung', ngobrol('pengunjung'));
  titik(2.6, -1.6, 1.7, 'Lihat figur kayu', async () => { if (!tahap) return cerita('omaBelum'); await jatuh(d); }, { utama: () => tahap === 1, tx: 2.6, tz: -3, y: 2.5, hz: -3 });
  await tabir(false); await cerita('mulai'); tujuan('lampu'); main();
}
async function jatuh(d) {
  d.titik.find(c => c.teks === 'Lihat figur kayu').pindah = true;
  await tween(.4, k => pemain.position.lerp(v.set(1.5, 0, -1.75), k)); hadap(pemain, 2.4, -3.5);
  await kamera([2.4, 2.8, 3.6], [2.9, 1.15, -3], 1.5);
  await cerita('oma1', { 1: () => kamera([2.5, 1.9, .1], [2.6, 1.05, -3], 1.2), 2: () => kamera([1.9, 2.3, 1.6], [3.5, 1.2, -3.3], 1.4) });
  await cerita('panggil'); S.musik(null); pemain.userData.ekspresi = { Surprised: .9 };
  // Kira berbalik, ranselnya menyapu meja
  kamera([3.7, 2.2, 2.3], [2.3, .7, -2.5], .6);
  const r = pemain.rotation.y; await tween(.32, k => { pemain.rotation.y = r - 3.2 * halus(k); pemain.position.x = 1.5 + k * .45; }); pemain.userData.pose = 'kaget'; d.oma.userData.ekspresi = { Surprised: .7 };
  const f = A.NAMA_FIGUR.map(n => d.figur[n]), mula = f.map(o => o.position.clone()); let bunyi = false;
  const keping = [];
  // Jatuh dengan gravitasi, memantul, berguling, lalu diam
  const F = f.map((o, i) => ({ o, tunda: i * .08, y: mula[i].y, vx: .3 + i * .1, vy: 1.3 + (i % 2) * .4, vz: 1.5 + (i % 3) * .35, r: 0, vr: 5 + i, z: (i - 2) * .5 })); let dulu = 0;
  await tween(2.3, k => { const kini = k * 2.3, dt = kini - dulu; dulu = kini; for (const b of F) { if (kini < b.tunda) continue; const o = b.o; b.vy -= 9.8 * dt; o.position.x += b.vx * dt; o.position.y += b.vy * dt; o.position.z += b.vz * dt; b.r += b.vr * dt;
    const alas = .06 + .12 * Math.abs(Math.sin(Math.min(b.r, 1.57))); if (o.position.y < alas) { o.position.y = alas; if (b.vy < -1 && !bunyi) { bunyi = true; S.bunyi('pecah'); } b.vy = b.vy < -.6 ? -b.vy * .36 : 0; b.vx *= .55; b.vz *= .55; b.vr = b.vy ? b.vr * .5 : 0; if (!b.vy) b.r += (1.57 - b.r) * Math.min(1, dt * 9); }
    o.rotation.set(b.r, 0, b.z * Math.min(1, b.r)); } });
  d.figur.rapunzel.kepang.visible = false;
  // Empat keping terbang pulang ke kotanya
  await tunggu(.25); S.bunyi('terbang');
  const WARNA = { rapunzel: '#ffc94d', putri: '#ff7a8a', seruling: '#7fe0c0', musisi: '#ff9a4d' };
  Object.keys(WARNA).forEach((n, i) => { const c = cahaya(WARNA[n], .9, 0, 0, 0, 1), inti = rakit(b => b.batu(.08, WARNA[n], 0, 0, 0, { g: 1.3 })); const g = new THREE.Group(); g.add(c, inti); g.position.copy(d.figur[n].position).y = .3; g.userData = { a: g.position.clone(), arah: [-.9, -.3, .35, .95][i] }; d.adegan.add(g); keping.push(g); });
  kamera([2.9, 1.6, 4.6], [2.6, 3.2, -3], 1.8);
  await tween(3, k => keping.forEach((g, i) => { const q = Math.max(0, k * 1.25 - i * .06), a = g.userData.a; g.position.set(a.x + Math.sin(q * 7 + i) * .35 * (1 - q) + g.userData.arah * q * q * 13, a.y + q * 1.6 + q * q * 9, a.z - q * q * 6); g.scale.setScalar(1 + q); }));
  keping.forEach(g => d.adegan.remove(g));
  await kamera([3.6, 2.6, 4.2], [3, 1, -2.9], 1.3); await hadap(pemain, 4.55, -3.3);
  pemain.userData.ekspresi = { sad: .8 }; d.oma.userData.ekspresi = { sad: .7 };
  await cerita('jatuh1', { 1: () => { pemain.userData.pose = 'malu'; }, 2: () => { d.oma.userData.kepala.rotation.x = .35; } });
  await kamera([2.7, 2.2, 1.9], [3.6, 1.15, -3], 1.2); d.oma.userData.kepala.rotation.x = 0; d.oma.userData.ekspresi = { sad: .3, relaxed: .3 };
  await cerita('jatuh2', { 3: () => { d.oma.userData.ekspresi = { relaxed: .8 }; } });
  D.barang.push('lampu'); simpan('kos'); await TAHAP.kos();
}

// ---------------- 2. Kamar kos ----------------
function isiKamar(d, dRak) {
  titik(3.4, -1.6, .95, 'Lihat laptop', ngobrol('laptop'), { hz: -2.7 });
  titik(.2, -2.4, 1.1, 'Lihat keluar jendela', ngobrol('jendela'), { hz: -3.4 });
  titik(-1.6, -1.2, .9, 'Lihat kasur', ngobrol('kasur'), { hx: -3 }); titik(-3.1, .3, 1, 'Lihat foto', ngobrol('foto'), { hx: -4 });
}
const DEKAT = [[2.6, 2.05, -.05], [2.6, 1.38, -2.5]];
async function kos() {
  await tabir(true); const d = A.kos(false); gantiDunia(d); S.musik('kos'); tujuan(''); isiKamar(d);
  titik(1.4, -1.5, 1.35, 'Buka kotak di meja', () => periksa(d), { utama: () => true, tx: 2.5, tz: -2.5, y: 2.05, hx: 2.4, hz: -2.6, pindah: true }); d.kardus.visible = true;
  await tabir(false); await cerita('kos'); tujuan('kotak'); main();
}
async function periksa(d) {
  await kamera(...DEKAT, 1.3); await tween(.6, k => d.nyalakan(k)); await cerita('meja');
  tujuan('periksa'); d.kardus.visible = false; pemain.visible = false;
  for (const n of A.NAMA_FIGUR) d.figur[n].visible = true;
  S.bunyi('dapat');
  const NAMA = { rapunzel: 'Rapunzel', putri: 'Putri Tidur', perantau: 'Yang tanpa wajah', seruling: 'Peniup Seruling', musisi: 'Para musisi' }, sudah = new Set();
  while (true) {
    const daftar = A.NAMA_FIGUR.map(n => ({ teks: NAMA[n], nilai: n, kelas: sudah.has(n) ? 'sudah' : '' }));
    if (sudah.has('rapunzel') && sudah.size >= 3) daftar.push({ teks: 'Bandingkan alasnya', nilai: 'pola', kelas: 'utama' });
    const n = await pilih(sudah.size ? 'Periksa yang mana lagi?' : 'Periksa figur yang mana?', daftar); if (n === 'pola') break;
    const f = d.figur[n], a = f.position.clone(), t = new THREE.Vector3(2.6, 1.32, -1.95);
    await tween(.5, k => { f.position.lerpVectors(a, t, halus(k)); f.rotation.y = halus(k) * 6.28; });
    let jalan = true; const goyang = (dt, tt) => { if (jalan) { f.rotation.y = Math.sin(tt * .9) * .7; f.rotation.x = -.1; } }; d.jalan.push(goyang);
    await cerita(n); jalan = false; sudah.add(n); await tween(.4, k => { f.position.lerpVectors(t, a, halus(k)); f.rotation.x *= 1 - k; f.rotation.y *= 1 - k; });
  }
  await cerita('pola', { 1: () => { S.bunyi('bisik'); const h = cahaya('#ffc94d', .1, 2, 1.45, -2.2, .8); d.adegan.add(h); tween(2.5, k => { h.scale.setScalar(.2 + Math.sin(k * 3.14) * 1.1); h.material.opacity = Math.sin(k * 3.14) * .8; }); } });
  tujuan('peta'); while (await bukaPeta() !== 'trendelburg') await pilih('Peta Emil terlipat di meja', [{ teks: 'Buka peta', nilai: 1, kelas: 'utama' }]);
  simpan('kereta'); await TAHAP.kereta();
}

// ---------------- 3. Kereta ----------------
async function kereta() {
  await tabir(true); const d = A.kereta(); gantiDunia(d, false); pemain = null; S.musik('kereta'); tujuan(''); $('#atas').hidden = false;
  await kamera([12, 4.6, 17], [1, 1.6, -2], 0); await tabir(false); kamera([-9, 6, 19], [1, 1.4, -2], 26);
  await cerita('kereta'); simpan('trendelburg'); await TAHAP.trendelburg();
}

// ---------------- 4. Trendelburg ----------------
const PITA = { kuning: '#ffc21f', merah: '#d1392b', biru: '#2f6fc0' }, URUT = ['kuning', 'merah', 'biru'];
async function trendelburg() {
  await tabir(true); D.barang = D.barang.filter(x => !PITA[x]); const d = A.trendelburg(); gantiDunia(d); S.musik('menara'); tujuan('');
  const punya = n => D.barang.includes(n), lengkap = () => URUT.every(punya); let ketemu = false;
  const ambil = (n, kunci) => async () => {
    await cerita(kunci); D.barang.push(n); S.bunyi('dapat'); const g = d.pita[n], a = g.position.clone();
    await tween(.6, k => { g.position.lerpVectors(a, v.set(pemain.position.x, 1.5, pemain.position.z), k * .15); g.position.y = a.y + k * .6; g.scale.setScalar(1 - k * .99); }); g.visible = false;
    kabar(`Pita terkumpul: ${URUT.filter(punya).length} dari 3`); if (lengkap()) { await cerita('pitaLengkap'); tujuan('menara'); }
  };
  titik(8.4, 7.1, 1.9, 'Periksa bangku', ambil('merah', 'pitaMerah'), { aktif: () => !punya('merah'), utama: () => ketemu && !punya('merah'), hx: 8.6, hz: 6.3, y: 2 });
  titik(-4.2, -1.6, 1.9, 'Periksa sumur', ambil('biru', 'pitaBiru'), { aktif: () => !punya('biru'), utama: () => ketemu && punya('merah') && !punya('biru'), hx: -4.4, hz: -2.6, y: 3.2 });
  titik(.5, -8.2, 1.8, 'Periksa pohon tilia', ambil('kuning', 'pitaKuning'), { aktif: () => !punya('kuning'), utama: () => ketemu && punya('merah') && punya('biru') && !punya('kuning'), hz: -9, y: 2.8 });
  titik(2.4, -3, 1.7, 'Bicara dengan penjaga', async () => { hadap(d.penjaga, pemain.position.x, pemain.position.z); await cerita(lengkap() ? 'penjagaPuas' : ketemu ? 'penjagaLagi' : 'penjaga'); ketemu = true; }, { utama: () => !ketemu && !lengkap(), y: 2.6 });
  titik(5, -6.4, 1.8, 'Lihat menara', ngobrol('menaraBelum'), { aktif: () => !lengkap(), hz: -10 });
  titik(5, -6.4, 1.9, 'Mulai mengepang', () => mengepang(d), { aktif: lengkap, utama: lengkap, y: 2.4, hz: -10, pindah: true });
  await kamera([-9, 7, 15], [3, 7, -10], 0); await tabir(false); kamera([-2.5, 5, 17], [4, 8, -10], 5); await cerita('tiba');
  await kamera([pemain.position.x, 10.5, pemain.position.z + 13.2], [pemain.position.x, 1.1, pemain.position.z - .6], 1.2); tujuan('pita'); main();
}
async function mengepang(d) {
  tujuan('kepang'); await tween(.4, k => pemain.position.lerp(v.set(3.9, 0, -5.6), k)); hadap(pemain, 5, -8);
  await kamera([5.2, 4.6, 8.4], [5, 4.2, -8], 1.8); await cerita('kepangMulai');
  const simpul = [], RUAS = 9; let i = 0, salah = 0;
  while (i < RUAS) {
    const p = await pilih(i ? `Pita berikutnya (${i} dari ${RUAS})` : 'Mulai dari pita yang mana?', URUT.slice().sort().map(n => ({ teks: n[0].toUpperCase() + n.slice(1), nilai: n, kelas: 'pita', warna: { kuning: '#8f6500', merah: '#b32d20', biru: '#2560a8' }[n] })));
    if (p === URUT[i % 3]) {
      const g = rakit(b => { for (const s of [-1, 1]) b.bola(.2, PITA[p], s * .1, 0, 0, { s: [1, 1.7, .75], rz: s * .6 }); b.bola(.13, PITA[p], 0, -.28, .05, { n: 9 }); });
      const y = 7.45 - i * .66; g.position.set(5, y, -6.95); d.adegan.add(g); simpul.push(g); i++; S.bunyi('klik'); tween(.35, k => g.scale.setScalar(.3 + .7 * halus(k)));
    } else { S.bunyi('salah'); kabar(CERITA.kepangSalah[salah++ % 3]); const g = simpul.pop(); if (g) { i--; await tween(.45, k => { g.position.x = 5 + k * .8; g.position.y -= k * .12; g.scale.setScalar(1 - k * .99); }); d.adegan.remove(g); } }
  }
  // Pita berubah jadi kepang emas, dan Rapunzel turun
  S.musik(null); await tunggu(.4); S.bunyi('pulih'); d.tali.visible = false;
  const emas = kepang(26); emas.scale.set(4.4, 4.2, 4.4); emas.position.set(5, 7.8, -6.9); d.adegan.add(emas);
  const kilau = [0, 1, 2, 3, 4].map(k => { const c = cahaya('#ffc94d', 2.6, 5, 7.2 - k * 1.4, -6.7, 0); d.adegan.add(c); return c; });
  await tween(1.6, k => { simpul.forEach(g => g.scale.setScalar(Math.max(.01, 1 - k * 1.4))); emas.scale.y = .2 + 4 * halus(k); kilau.forEach((c, j) => c.material.opacity = Math.max(0, k * 5 - j) * .12); d.jendela.material.opacity = .45 + k * .5; });
  simpul.forEach(g => d.adegan.remove(g));
  const rp = orang({ nama: 'Rapunzel', rambut: '#ffd873', jaket: '#c7a2e6', syal: 0, rok: '#8a5fb0', gaun: 1, kepang: 1, tinggi: 1.02, ekspresi: { relaxed: .6 } }), aura = cahaya('#ffb35c', 4, 0, 1, -.25, 0), lampu = new THREE.PointLight('#ffb35c', 0, 12, 1.3); lampu.position.set(0, 1.2, .8); const gr = new THREE.Group(); gr.add(rp, aura, lampu); d.adegan.add(gr); d.orang.push(rp);
  await tween(2.6, k => { gr.position.set(5.4 + Math.sin(k * 6) * .25, 6.9 * (1 - halus(k)) + .15, -6.2 + k * .9); rp.scale.setScalar(Math.min(1, .02 + k * 3)); rp.rotation.y = -1.1 * k; aura.material.opacity = k * .35; lampu.intensity = k * 3.5; });
  d.jalan.push((dt, t) => { gr.position.y = .1 + Math.sin(t * 1.5) * .04; });
  S.musik('menara'); hadap(pemain, 5.4, -5.3); await kamera([6.6, 2.4, .6], [4.7, 1.15, -5.4], 1.5);
  await cerita('rapunzelMuncul');
  const k0 = kepang(6); k0.scale.setScalar(2.2); d.adegan.add(k0); S.bunyi('dapat');
  await tween(1.4, k => { k0.position.set(5.4 - k * 1.4, 1.5 + Math.sin(k * 3) * .7, -5 + k * .1); k0.rotation.y = k * 6; k0.scale.setScalar(2.2 - k * .8); aura.material.opacity = .35 + k * .5; });
  await cerita('dapatKepang'); D.barang = D.barang.filter(x => !PITA[x]).concat('kepang'); simpan('pulang'); await TAHAP.pulang();
}

// ---------------- 5. Pulang dan memperbaiki ----------------
async function pulang() {
  await tabir(true); const d = A.kos(false); gantiDunia(d); pemain.position.set(1.4, 0, -1.6); pemain.visible = false; d.nyalakan(1); S.musik('kos'); tujuan('');
  for (const n of A.NAMA_FIGUR) d.figur[n].visible = n !== 'rapunzel';
  const f = d.figur.rapunzel, T = new THREE.Vector3(2.6, 1.2, -1.9), U = .8; f.visible = true; f.position.copy(T); f.scale.setScalar(U);
  await kamera(...DEKAT, 0); await tabir(false); await cerita('pulang'); tujuan('pasang');
  const k = kepang(6); k.scale.setScalar(U); const di = [2.6 + .155 * U + .28, 1.2 + .47 * U, -1.88]; k.position.set(...di); let putar = 3; k.rotation.z = putar * Math.PI / 4; d.adegan.add(k);
  while (true) {
    const p = await pilih('Cocokkan kepang dengan patahannya', [{ teks: 'Putar', nilai: 'putar' }, { teks: 'Pasang', nilai: 'pasang', kelas: 'utama' }]);
    if (p === 'putar') { const a = k.rotation.z; await tween(.25, q => k.rotation.z = a - halus(q) * Math.PI / 4); putar--; }
    else if (((putar % 8) + 8) % 8 === 0) break; else { S.bunyi('salah'); kabar(CERITA.pasSalah[0]); await tween(.3, q => k.position.x = di[0] + Math.sin(q * 18) * .02); }
  }
  await tween(.6, q => k.position.x = di[0] - .28 * halus(q)); d.adegan.remove(k); f.kepang.visible = true; S.bunyi('pulih');
  const h = cahaya('#ffc94d', 1, 2.6, 1.55, -1.95, 0); d.adegan.add(h); await tween(1.2, q => { h.material.opacity = Math.sin(q * 3.14) * .9; h.scale.setScalar(1 + q * 2.4); f.rotation.y = halus(q) * 6.28; });
  // Kenangan: Emil dan Liesel berdansa di kaki menara
  const dansa = new THREE.Group(), o = siluet('opa'), l = siluet('liesel'), m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-.35, 0], [-.3, 2.1], [-.42, 2.1], [0, 3], [.42, 2.1], [.3, 2.1], [.35, 0]].map(p => new THREE.Vector2(...p)))), new THREE.MeshBasicMaterial({ color: '#ff9a5a', transparent: true, opacity: 0, toneMapped: false }));
  o.position.x = -.5; l.position.x = .52; m.position.set(0, 0, -.5); const pas = new THREE.Group(); pas.add(o, l); dansa.add(pas, m); dansa.scale.setScalar(.42); dansa.position.set(.95, 1.5, -2.6); d.adegan.add(dansa);
  d.jalan.push((dt, t) => { pas.rotation.y = Math.sin(t * .9) * .55; pas.rotation.z = Math.sin(t * 1.8) * .07; pas.position.y = Math.abs(Math.sin(t * 1.8)) * .1; });
  kamera([1.7, 2, .9], [1.6, 1.75, -2.6], 2); await tween(1.6, q => { o.pudar(q); l.pudar(q); m.material.opacity = q * .45; });
  await cerita('kenangan'); await tween(1, q => { o.pudar(1 - q); l.pudar(1 - q); m.material.opacity = .45 * (1 - q); });
  kamera([2.6, 2.9, .9], [2.6, 2.2, -3], 1.8); const a = f.position.clone(); await tween(1.6, q => { f.position.lerpVectors(a, v.set(2.6, 2.6, -3.02), halus(q)); f.position.y += Math.sin(q * 3.14) * .35; f.scale.setScalar(U + q * .05); });
  d.adegan.add(cahaya('#ffb35c', 1.6, 2.6, 2.9, -3, .4)); await cerita('akhir'); simpan('bebas'); tujuan('');
  $('#atas').hidden = true; kamera([1.2, 3.2, 7.5], [.6, 1.3, -2.4], 4); $('#tamat').hidden = false;
}
async function bebasKamar() {
  await tabir(true); $('#tamat').hidden = true; const d = A.kos(true); gantiDunia(d); d.nyalakan(1); S.musik('kos'); isiKamar(d);
  titik(1.4, -1.5, 1.2, 'Buka peta Emil', bukaPeta, { hx: 2.4, hz: -2.6 }); titik(2.9, -.4, .9, 'Lihat rak', ngobrol('rakIsi'), { hz: -3 });
  await tabir(false); tujuan('bebas'); main();
}
const TAHAP = { pasar, kos, kereta, trendelburg, pulang, bebas: bebasKamar };
$('#bBebas').onclick = bebasKamar; $('#bUlang').onclick = async () => { await tabir(true); $('#tamat').hidden = true; baru(); judul(); };
window.permainan = { lihat, render, G, TAHAP, D: () => D, pemain: () => pemain, bebas: () => bebas }; // untuk mencoba-coba dari konsol

try { await document.fonts.load('600 40px Grenze'); } catch { }
try { await Promise.all([muatFoto(), muatAktor(k => $('#muat').style.setProperty('--maju', k))]); $('#muat').remove(); judul(); }
catch (e) { console.error(e); $('#muat').textContent = 'Tokoh gagal dimuat. Periksa koneksi internetmu, lalu muat ulang halaman.'; }
