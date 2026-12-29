// ADEGAN: tempat-tempat yang bisa dikunjungi. Tiap fungsi mengembalikan satu dunia.
import { THREE, Rakit, rakit, cahaya, papan, salju, langit as LANGIT, pantulan, foto, matPadat } from './mesin.js';
import { lepasSemua } from './aktor.js';
import { W, orang, figur, kepang, pohon, pohonGundul, rumah, lampuJalan, mulaiPohon, tanamPohon } from './model.js';
export const NAMA_FIGUR = ['rapunzel', 'putri', 'perantau', 'seruling', 'musisi'];

const simpanan = {};
function dasar({ langit, kabut, matahari, kuat, arah, ambien, kuatA, tanah = '#7d8a86', luas = 17, atas, foto: nama, putar = 0, env = 1 }) {
  lepasSemua(); const adegan = new THREE.Scene(); adegan.background = new THREE.Color(langit); adegan.fog = new THREE.Fog(langit, ...kabut); foto.basah.value = nama ? 1 : 0;
  adegan.environment = simpanan[(nama || 'awan') + putar] ||= pantulan(nama || 'awan', putar); adegan.environmentIntensity = env;
  if (nama) { const b = LANGIT[nama]; b.material.uniforms.putar.value = putar; adegan.add(b); }
  adegan.add(new THREE.HemisphereLight(ambien, tanah, kuatA));
  const s = new THREE.DirectionalLight(matahari, kuat); s.position.set(...arah); s.castShadow = true;
  s.shadow.radius = 2.2; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0006; s.shadow.normalBias = .04;
  Object.assign(s.shadow.camera, { left: -luas, right: luas, top: luas, bottom: -luas, near: 1, far: 70 }); adegan.add(s, s.target);
  mulaiPohon(); return { adegan, matahari: s, lingkar: [], kotak: [], titik: [], orang: [], jalan: [], geserKamera: [0, 3.5, 7.4],
    tambah(...o) { adegan.add(...o); return o[0]; },
    warga(op, x, z, ry, tabrak = .5) { const p = orang(op); p.position.set(x, 0, z); p.rotation.y = ry; adegan.add(p); this.orang.push(p); if (tabrak) this.lingkar.push({ x, z, r: tabrak }); return p; },
    maju(dt, t) { if (!this.tumbuh) { this.tumbuh = 1; for (const p of tanamPohon()) adegan.add(p); } for (const p of this.orang) p.maju(dt, t); for (const f of this.jalan) f(dt, t); } };
}
// Tanah: jalan(x, z) mengembalikan 0 (salju) sampai 1 (batu jalan)
function lantai(w, d, jalan, x = 0, z = 0) {
  const g = new THREE.PlaneGeometry(w, d, w * 1.4 | 0, d * 1.4 | 0); g.rotateX(-Math.PI / 2); g.translate(x, 0, z);
  const p = g.attributes.position, n = p.count, L = new Float32Array(n * 4), c = new Float32Array(n * 3).fill(1);
  for (let i = 0; i < n; i++) { const X = p.getX(i), Z = p.getZ(i); let k = 0; for (const [a, b] of [[0, 0], [.35, 0], [-.35, 0], [0, .35], [0, -.35]]) k += jalan(X + a, Z + b) / 5; p.setY(i, (1 - k) * (.03 + .05 * Math.sin(X * 1.3) * Math.cos(Z * 1.1))); L[i * 4] = X; L[i * 4 + 1] = Z; L[i * 4 + 2] = k; L[i * 4 + 3] = 9; }
  g.setAttribute('aLok', new THREE.BufferAttribute(L, 4)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, matPadat); m.receiveShadow = true; return m;
}
function lapak(b, x, z, ry, awning, isi) {
  b.di(x, 0, z, ry, () => {
    b.kotak(3, .1, 1.3, W.kayu, 0, .95, 0).kotak(3.04, .5, 1.34, awning || '#46586b', 0, .7, 0, { j: 7 });
    for (const s of [-1, 1]) for (const d of [-.55, .55]) b.kotak(.08, .95, .08, W.kayuTua, s * 1.42, .47, d);
    if (awning) {
      for (const s of [-1, 1]) b.tabung(.035, .035, 2.7, '#cfd6d8', s * 1.55, 1.35, -.6, { n: 6 }).tabung(.035, .035, 2.3, '#cfd6d8', s * 1.55, 1.15, .75, { n: 6 });
      for (let i = 0; i < 8; i++) { const lebar = 3.44 / 8, X = -1.72 + lebar * (i + .5), g = new THREE.PlaneGeometry(lebar, 2.1, 3, 14), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const k = .5 - p.getY(q) / 2.1, atas = Math.min(1, k / .86), jatuh = Math.max(0, k - .86) * 2.1, x = p.getX(q); p.setXYZ(q, x, 2.74 - atas * .5 - Math.sin(atas * 3.14) * .07 * (1 - Math.abs((X + x) / 1.8) * .4) - jatuh * (.8 + .25 * Math.cos(x / lebar * 6.28)), -.78 + atas * 1.72 + Math.sin(X * 7 + x * 9) * .015); } g.computeVertexNormals(); b.geo(g, i % 2 ? '#ece6da' : awning, X, 0, 0, { j: 7 }); }
    }
    isi?.(b);
  });
}
const acak = (a, b) => a + Math.random() * (b - a), ambil = a => a[Math.random() * a.length | 0];
const barang = b => { for (let i = 0; i < 9; i++) { const x = -1.25 + i * .31, z = acak(-.35, .35); [() => b.tabung(.08, .13, .3, ambil(['#5e8c91', '#b5634a', '#e4d9c3']), x, 1.15, z), () => b.kotak(.24, .2, .2, ambil([W.kayuTua, '#7a8f6b', '#3d5a80']), x, 1.1, z, { ry: acak(-.4, .4) }), () => b.bola(.11, '#c9a24a', x, 1.11, z, { n: 8 }), () => b.tabung(.14, .14, .03, '#dfe5e6', x, 1.13, z, { rx: 1.1 })][Math.random() * 4 | 0](); } };

export function pasar() {
  const d = dasar({ langit: '#c6d3de', foto: 'awan', putar: .1, kabut: [24, 95], matahari: '#ffc98a', kuat: 5, arah: [-13, 11, 17], ambien: '#bcd3ee', kuatA: .4, env: .8 });
  d.tambah(lantai(70, 60, (x, z) => { const tepi = Math.max(Math.abs(x) - 12.5, -z - 7.4, z - 9.5); return tepi > .8 ? 0 : tepi > -1 ? .42 : .8; }));
  d.tambah(rakit(b => {
    const C = ['#e8dcc6', '#d9b98c', '#c9d4c5', '#e3c7b4', '#e9e3d6', '#c4cdd6'], A = ['#8c3f30', '#6f4a3c', '#58606b'];
    [[-18.4, 6.4, 7.8, 3], [-11.4, 7.2, 8.6, 3], [-3.7, 7.8, 8.1, 3], [3.8, 6.8, 9, 3], [11, 7.2, 7.9, 3], [18, 6.6, 8.6, 3]].forEach(([x, w, h, l], i) => rumah(b, x, -13, 0, { w, h, d: 7, lantai: l, n: 6, ta: w * .72, pi: 1 + i % 3, c: ['#ddd3bf', '#d8c39d', '#dcd9cd', '#cfc3ae', '#d9cdb4', '#d3d2c6'][i], atap: ['#6e3b2e', '#5b4038', '#6a4032', '#4d4a4a', '#70402f', '#5b4038'][i], rangka: ['#33251d', '#2c211b', '#3a2a20'][i % 3], pintu: ['#37493f', '#5a2f28', '#34424f'][i % 3] }));
    [-8, -3, 2].forEach((z, i) => { rumah(b, -18.5, z, 1.57, { w: 4.9, h: 7.6, lantai: 3, n: 5, ta: 3.7, c: C[(i + 2) % 6], atap: A[i % 3] }); rumah(b, 18.5, z, -1.57, { w: 4.9, h: 7.9, lantai: 3, n: 5, ta: 3.7, c: C[(i + 4) % 6], atap: A[(i + 1) % 3] }); });
    // Menara gereja di kejauhan
    b.kotak(3, 15, 3, '#a8a79f', -7, 7.5, -22).tabung(0, 2.3, 6, '#4f6b62', -7, 18, -22, { n: 4, ry: .785 });
    lapak(b, -6, -3, 0, '#3f5f58', () => { for (let i = 0; i < 6; i++) { const x = -1.2 + i * .48; b.tabung(.02, .02, .3, '#c9a24a', x, 1.18, 0, { n: 5 }).tabung(.09, .17, .2, ambil(['#e6c15a', '#c4553f', '#7fa89a']), x, 1.42, 0, { n: 9, ...(i % 2 ? { g: 1.05 } : {}) }).tabung(.09, .1, .04, '#8a6a2a', x, 1.02, 0); } });
    lapak(b, 9.2, -3, -.25, '#7d3a32', () => { for (let i = 0; i < 26; i++) b.kotak(.085, acak(.26, .38), .27, ambil(['#7a3a30', '#2f5d50', '#3d4f73', '#b98a3c', '#5b4a3a']), -1.3 + i * .1, 1.18, -.2); b.kotak(.5, .06, .36, '#efe6d0', .2, 1.03, .35, { ry: .2 }); });
    lapak(b, -11, 2, 1.2, '#3d5a80', barang); lapak(b, 11.4, 3.2, -1.2, '#b98a3c', barang); lapak(b, -6.2, 6, 3.14, null, barang); lapak(b, 6.6, 6.4, 3.14, null, barang);
    // Meja Emil: kayu polos, taplak hijau, tanpa tenda
    b.di(2.6, 0, -3, 0, () => { b.kotak(2.7, .1, 1.1, W.kayuTua, 0, .95, 0).kotak(2.2, .02, 1.14, '#1f4a43', 0, 1.01, 0, { j: 7 }).kotak(2.2, .42, .02, '#1f4a43', 0, .8, .57, { j: 7 }); for (const s of [-1, 1]) for (const z of [-.45, .45]) b.kotak(.09, .95, .09, W.kayuTua, s * 1.2, .47, z); });
    for (const [x, z] of [[-1.6, -6], [13.2, -6.5], [-13, -6.5]]) lampuJalan(b, x, z);
    pohon(b, 6.4, -7, 1.35, 1); pohon(b, -9.6, -7.2, 1.2, 1);
    for (const [x, y] of [[6.4, 1], [6, 1.6], [6.9, 1.5], [6.4, 2.4], [6.1, 2.9], [6.6, 3.3]]) b.bola(.07, '#ffd58a', x, y, -6.1 - y * .18, { n: 6, g: 1.4 });
  }));
  for (const [x, z] of [[-1.6, -6], [13.2, -6.5], [-13, -6.5]]) d.tambah(cahaya('#ffb75e', 3, x, 2.75, z, .5));
  const tanda = papan('Unverkäuflich', 1.1, .3, '#f2b632', '#2a1d08', 84); tanda.position.set(2.6, .82, -2.41); d.tambah(tanda);
  d.figur = {}; NAMA_FIGUR.forEach((n, i) => { const f = figur(n); f.scale.setScalar(.92); f.position.set(1.7 + i * .45, 1.02, -2.95 + (i % 2) * .12); if (f.kepang) f.kepang.visible = true; d.figur[n] = f; d.tambah(f); });
  d.oma = d.warga({ nama: 'Oma Liesel', gaya: 'rambut', sanggul: 1, rambut: '#e4e4e6', kulit: '#fbe6d8', jaket: '#8fa3bd', syal: '#cfc3ae', kacamata: 1, rok: '#46506b', tinggi: .95, bungkuk: .16, ekspresi: { relaxed: .5 } }, 4.55, -3.3, -.55);
  d.yilmaz = d.warga({ nama: 'Herr Yılmaz', tubuh: 'l', rambut: '#5a5452', kulit: '#e9c3a0', jaket: '#7fa06a', syal: '#d98f3c', kumis: '#4a4442', celemek: '#8a5a34', ekspresi: { happy: .35 } }, -6, -4.4, 0, 0);
  d.warga({ nama: 'Penjual buku', rambut: '#b5532d', kulit: '#fbe6d8', jaket: '#b98496', syal: '#e8dcc6', kacamata: 1, rok: '#5a4038', ekspresi: { relaxed: .4 } }, 9.4, -4.5, -.2, 0);
  d.warga({ nama: 'Pengunjung', tubuh: 'l', rambut: '#8a8f92', kulit: '#fbe6d8', jaket: '#8c9bb8', topi: '#46586b', syal: '#7a3a4a' }, -4.6, 4.2, 3.6);
  const lewat = orang({ topi: '#e6e2d8', rambut: '#6b4a2c', jaket: '#5fb0a4', syal: '#f2b632' }); d.tambah(lewat); d.orang.push(lewat); lewat.userData.laju = 1.15;
  d.jalan.push((dt, t) => { const q = (t * 1.15 + 6) % 40, maju = q < 20; lewat.position.set(maju ? q - 10 : 30 - q, 0, -7.7); const m = maju ? 1.57 : -1.57; lewat.rotation.y += (m - lewat.rotation.y) * Math.min(1, dt * 4); });
  const sj = salju(260, 34); d.tambah(sj); d.jalan.push(sj.userData.maju);
  d.kotak.push({ x: -6, z: -3.4, w: 1.75, d: 1.4 }, { x: 9.2, z: -3.4, w: 1.8, d: 1.5 }, { x: -11.2, z: 2, w: 1.2, d: 1.8 }, { x: 11.6, z: 3.2, w: 1.2, d: 1.8 }, { x: -6.2, z: 6, w: 1.6, d: .8 }, { x: 6.6, z: 6.4, w: 1.6, d: .8 }, { x: 2.6, z: -3.5, w: 1.5, d: 1.2 });
  d.lingkar.push({ x: -1.6, z: -6, r: .3 }, { x: 6.4, z: -7, r: 1 }, { x: -9.6, z: -7.2, r: 1 });
  d.batas = [-13, 13, -7.2, 8.6]; d.muncul = [-.6, 6, Math.PI]; return d;
}

export function kos(isiRak) {
  const d = dasar({ langit: '#0f1b2c', env: .22, kabut: [20, 50], matahari: '#7f9fd0', kuat: 1.1, arah: [-5, 12, 9], ambien: '#a9b8d6', kuatA: 1.5, tanah: '#3b2c28', luas: 8 });
  d.tambah(rakit(b => {
    for (let i = 0; i < 16; i++) b.kotak(.49, .1, 6.6, '#9a6b42', -3.75 + i * .5, -.05, 0, { v: .08 });
    b.kotak(8.3, 4.2, .2, '#b9c4bd', 0, 2.1, -3.4, { j: 2 }).kotak(.2, 4.2, 6.8, '#aebab4', -4.15, 2.1, 0, { j: 2 }).kotak(8, .16, .06, '#eef0ee', 0, .1, -3.27).kotak(.06, .16, 6.6, '#eef0ee', -4.02, .1, 0);
    // Jendela
    b.kotak(2.1, 1.8, .12, '#f1f3f1', .2, 2.35, -3.28).kotak(1.9, 1.6, .1, '#2b4468', .2, 2.35, -3.24, { g: .9 }).kotak(.07, 1.6, .06, '#f1f3f1', .2, 2.35, -3.17).kotak(2.3, .09, .35, '#f1f3f1', .2, 1.42, -3.15).kotak(1.8, .1, .1, W.salju, .2, 1.6, -3.17);
    for (const [x, y] of [[-.4, 1.9], [-.15, 2.05], [.7, 1.95], [.95, 2.15], [.5, 2.25]]) b.kotak(.1, .13, .02, '#ffc76b', x, y, -3.17, { g: 1.2 });
    for (const s of [-1, 1]) for (let q = 0; q < 6; q++) b.tabung(.045, .06, 2.3, W.merah, .2 + s * (1.08 + q * .085), 2.3, -3.2 + (q % 2) * .05, { j: 7 });
    // Kasur
    b.kotak(2, .35, 3.1, W.kayuTua, -3, .25, -1.6).kotak(1.9, .3, 3, '#dfe2e0', -3, .52, -1.6, { j: 7, b: .1 }).kotak(1.98, .3, 2.1, '#3d5a80', -3, .66, -1.05, { j: 7, b: .14 }).kotak(1.98, .3, .4, '#e6e6e0', -3, .68, -2.05, { j: 7, b: .14 }).bola(1, '#eceae4', -3, .8, -2.68, { s: [.62, .17, .33], j: 7 }).kotak(2.05, .9, .12, W.kayuTua, -3, .6, -3.2);
    // Meja belajar dan kursi
    b.kotak(2.5, .1, 1.15, W.kayu, 2.6, 1.05, -2.65).kotak(.7, .9, 1, '#a87443', 3.4, .52, -2.65).kotak(.09, 1, 1, W.kayuTua, 1.45, .5, -2.65);
    b.kotak(.75, .1, .7, '#2f5d50', 2.25, .62, -1.25, { j: 7 }).kotak(.7, .7, .08, '#2f5d50', 2.25, 1.05, -.92, { j: 7 }); for (const x of [-.3, .3]) for (const z of [-.28, .28]) b.kotak(.06, .6, .06, W.kayuTua, 2.25 + x, .3, -1.25 + z);
    b.kotak(.75, .04, .5, '#6d757a', 3.35, 1.12, -2.5, { ry: -.3, j: 11 }).kotak(.75, .5, .04, '#6d757a', 3.42, 1.38, -2.75, { j: 11, ry: -.3, rx: -.2 }).kotak(.68, .43, .03, '#7fc4c9', 3.41, 1.385, -2.722, { ry: -.3, rx: -.2, g: .8 });
    // Rak dinding
    b.kotak(2.5, .1, .5, W.kayu, 2.6, 2.55, -3.05); for (const s of [-1, 1]) b.kotak(.07, .3, .35, W.kayuTua, 2.6 + s, 2.38, -3.12);
    // Dapur mungil, pemanas, karpet, tumpukan kardus
    b.kotak(1, 1, 1.9, '#dfe4e3', -3.5, .5, 1.9, { j: 0 }).kotak(1.06, .08, 1.96, '#3c454a', -3.5, 1.04, 1.9, { j: 0 }).tabung(.16, .19, .26, W.merah, -3.5, 1.22, 1.5).cincin(.1, .02, '#222', -3.5, 1.38, 1.5).tabung(.1, .09, .16, W.kuning, -3.3, 1.16, 2.3);
    for (let i = 0; i < 9; i++) b.kotak(.13, .75, .12, '#eef0ee', -.45 + i * .16, .55, -3.18);
    b.tabung(1.35, 1.35, .03, '#7a3a4a', .1, .02, .2, { n: 48, j: 7 }).tabung(1.1, 1.1, .035, '#c98a6a', .1, .021, .2, { n: 48, j: 7 }).tabung(.7, .7, .04, '#7a3a4a', .1, .022, .2, { n: 48, j: 7 });
    b.kotak(.9, .6, .7, '#b08a5e', 3.4, .3, 1.9, { ry: .2, j: 0 }).kotak(.6, .45, .55, '#bd986c', 3.35, .82, 1.9, { ry: -.2, j: 0 });
    // Foto keluarga
    b.kotak(.05, .62, .8, W.kayuTua, -4.02, 2.2, .3).kotak(.05, .5, .68, '#dbe7e4', -4, 2.2, .3); for (let i = 0; i < 4; i++) b.kotak(.03, .22, .1, [W.kuning, W.merah, '#3d5a80', '#2f5d50'][i], -3.97, 2.08, .1 + i * .13).bola(.05, '#c98f63', -3.97, 2.25, .1 + i * .13, { n: 7 });
  }));
  // Lampu dari Herr Yılmaz
  d.lampu = new THREE.Group(); d.lampu.position.set(1.65, 1.1, -2.85); d.lampu.add(rakit(b => b.tabung(.13, .16, .05, '#8a6a2a', 0, .02, 0).tabung(.025, .025, .5, '#c9a24a', 0, .27, 0, { n: 7 }).tabung(.13, .28, .3, '#ffcf77', 0, .6, 0, { n: 14, g: 1.05 })));
  const sinar = new THREE.PointLight('#ffb35c', 0, 9, 1.4); sinar.position.set(0, .75, .45); const hal = cahaya('#ffb35c', 2.6, 0, .6, .1, 0); d.lampu.add(sinar, hal); d.lampu.visible = false; d.tambah(d.lampu);
  const kamar = new THREE.PointLight('#ffb878', 9, 14, 1.4); kamar.position.set(-1.5, 3.6, .5); d.tambah(kamar);
  const isi = new THREE.PointLight('#ffd9ae', 0, 5, 1.2); isi.position.set(2.9, 2.5, -.3); d.tambah(isi);
  d.nyalakan = k => { d.lampu.visible = k > 0; sinar.intensity = 3.2 * k; isi.intensity = 3.4 * k; hal.material.opacity = .32 * k; };
  d.figur = {}; d.kardus = rakit(b => { b.kotak(1.1, .4, .6, '#a87443', 0, .2, 0).kotak(1.02, .02, .52, '#5b3a1c', 0, .4, 0); }); d.kardus.position.set(2.5, 1.1, -2.55); d.kardus.visible = false; d.tambah(d.kardus);
  NAMA_FIGUR.forEach((n, i) => { const f = figur(n); f.scale.setScalar(.62); f.position.set(2 + i * .3, 1.1, -2.42 + (i % 2) * .08); f.visible = false; d.figur[n] = f; d.tambah(f); });
  if (isiRak) { const f = d.figur.rapunzel; f.visible = true; f.kepang.visible = true; f.scale.setScalar(.85); f.position.set(2.6, 2.6, -3.02); d.tambah(cahaya('#ffb35c', 1.6, 2.6, 2.9, -3, .4)); }
  d.kotak.push({ x: -3, z: -1.6, w: 1.1, d: 1.7 }, { x: 2.6, z: -2.7, w: 1.4, d: .75 }, { x: 2.25, z: -1.2, w: .45, d: .45 }, { x: -3.5, z: 1.9, w: .6, d: 1.05 }, { x: 3.4, z: 1.9, w: .6, d: .5 });
  d.batas = [-3.7, 3.7, -2.75, 2.9]; d.muncul = [0, 1.9, Math.PI]; d.geserKamera = [0, 3.7, 8.6]; d.pusatKamera = [.1, 1.3, -.9, .35]; return d;
}

export function kereta() {
  const d = dasar({ langit: '#c9d6e0', foto: 'awan', putar: .3, env: .75, kabut: [26, 80], matahari: '#ffd9a4', kuat: 4.6, arah: [9, 10, 16], ambien: '#bcd3ee', kuatA: .5, luas: 20 });
  d.tambah(lantai(120, 80, (x, z) => Math.abs(z) < 1.4 ? .7 : 0, 0, -12));
  d.tambah(rakit(b => { b.kotak(160, .15, 2.2, '#77716a', 0, .05, 0, { j: 3 }).kotak(160, .1, .1, '#8a8f92', 0, .22, -.5, { j: 11 }).kotak(160, .1, .1, '#8a8f92', 0, .22, .5, { j: 11 }); for (let i = -40; i < 40; i++) b.kotak(.24, .08, 1.7, '#4a3a2e', i * .8, .15, 0, { j: 1 }); }));
  const kr = rakit(b => {
    for (let k = 0; k < 3; k++) { const x = (k - 1) * 6.3; b.kotak(6.1, 1.9, 1.8, W.merah, x, 1.55, 0, { b: .16 }).kotak(6.12, .2, 1.82, '#e4e6e4', x, .84, 0, { j: 0 }).kotak(5.9, .3, 1.5, '#5b6970', x, 2.6, 0, { j: 0, b: .12 }).kotak(5.8, .5, 1.6, '#2f3a42', x, .5, 0, { j: 0 }).kotak(5.7, .86, .03, '#16222b', x, 1.8, .9, { j: 10 }); for (let i = 0; i < 5; i++) b.kotak(.8, .75, .05, '#ffe0a3', x - 2.2 + i * 1.1, 1.8, .91, { g: 1 }); for (const w of [-2, -1.2, 1.2, 2]) b.tabung(.3, .3, .1, '#20282d', x + w, .42, .72, { rx: 1.57 }); }
    b.kotak(1.1, 1.75, 1.76, W.merah, 9.6, 1.47, 0, { b: .3 }).kotak(.1, .66, 1.3, '#16222b', 10.12, 1.75, 0, { j: 10, b: .04 }).bola(.12, '#fff2c4', 10.12, 1.05, .5, { g: 1.5, n: 8 }).bola(.12, '#fff2c4', 10.12, 1.05, -.5, { g: 1.5, n: 8 });
  }); d.tambah(kr);
  const kira = d.kira = null, latar = [];
  for (let k = 0; k < 4; k++) {
    const g = rakit(b => {
      for (let i = 0; i < 17; i++) pohon(b, acak(-20, 20), acak(-26, -4), acak(.8, 1.7), .8);
      for (let i = 0; i < 4; i++) pohon(b, acak(-20, 20), acak(5, 7), acak(.6, .9), .8);
      for (let i = 0; i < 2; i++) rumah(b, -12 + i * 20 + acak(-3, 3), -13, acak(-.4, .4), { w: 3.6, h: 3, atap: ambil(['#8c3f30', '#6f4a3c']), c: ambil(['#e8dcc6', '#d9b98c']) });
      for (let i = 0; i < 3; i++) b.bola(acak(8, 13), '#d9e5ea', -18 + i * 15, -8, -44, { s: [1.7, 1, .6], n: 24, j: 4 });
    }); for (const p of tanamPohon(1)) g.add(p); mulaiPohon(); g.position.x = k * 40 - 60; d.tambah(g); latar.push(g);
  }
  d.jalan.push((dt, t) => { for (const g of latar) { g.position.x -= dt * 11; if (g.position.x < -80) g.position.x += 160; } kr.position.y = Math.sin(t * 9) * .015; });
  const sj = salju(200, 40); d.tambah(sj); d.jalan.push(sj.userData.maju); return d;
}

export function trendelburg() {
  const d = dasar({ langit: '#d9c9bd', foto: 'senja', putar: .38, env: .8, kabut: [30, 90], matahari: '#ffbb7c', kuat: 4.6, arah: [-15, 10, 14], ambien: '#c3cfe6', kuatA: .55, tanah: '#8a8494', luas: 21 });
  const jalur = (x, z) => Math.abs(x - Math.sin(z * .3) * .6) < 1.3 && z > -7 || (z < -5.5 && z > -8 && x > 0 && x < 6) || Math.hypot(x, z + 2.5) < 2.6;
  d.tambah(lantai(90, 80, (x, z) => jalur(x, z) ? .78 : 0));
  d.tambah(rakit(b => {
    const S = ['#a39a90', '#938a82', '#b0a698'];
    // Menara Rapunzel
    b.di(5, 0, -10, 0, () => {
      b.tabung(2.5, 2.75, 12, '#b3a796', 0, 6, 0, { n: 48, j: 3 });
      b.tabung(2.95, 2.6, .6, '#8d857c', 0, 12.1, 0, { n: 22 }).tabung(0, 3.2, 4.6, '#8a4a3a', 0, 14.7, 0, { n: 48, j: 5 }).bola(.16, W.kuning, 0, 17.1, 0);
      b.kotak(1.15, 1.7, .3, '#6f675f', 0, 8.6, 2.5).kotak(.8, 1.3, .3, '#ffb45a', 0, 8.55, 2.56, { g: .95 }).kotak(.06, 1.3, .1, '#4a2e20', 0, 8.55, 2.72).kotak(1.35, .18, .55, W.salju, 0, 7.72, 2.65);
      b.kotak(1.2, 2.1, .3, '#5a4033', -1.1, 1.05, 2.5, { ry: -.42, j: 8 }).kotak(.4, .8, .2, '#1d2a33', 1.4, 4.6, 2.2, { ry: .55, j: 10 });
      b.kotak(.5, .5, .3, '#5c5550', .5, 1.3, 2.62).cincin(.15, .035, '#c9a24a', .5, 1.3, 2.82);
    });
    rumah(b, -7, -11, .12, { w: 7, h: 4.6, d: 5, n: 6, ta: 4.6, c: '#e8dcc6', nyala: .8 }); rumah(b, -11.8, -4.5, 1.4, { w: 5, h: 3.4, d: 4, c: '#d9c0a0', atap: '#6f4a3c' });
    // Tembok halaman
    const tembok = (x1, z1, x2, z2, h = 1) => { const L = Math.hypot(x2 - x1, z2 - z1), ry = Math.atan2(x2 - x1, z2 - z1), x = (x1 + x2) / 2, z = (z1 + z2) / 2; b.kotak(.62, h, L, S[2], x, h / 2, z, { ry, j: 3, b: .03 }).kotak(.76, .12, L, S[1], x, h + .04, z, { ry, j: 3 }).kotak(.66, .13, L - .1, W.salju, x, h + .13, z, { ry, j: 4, b: .06 }); };
    tembok(-13, 2, -2.2, 2); tembok(2.2, 2, 13, 2); tembok(13, 2, 13, -13); tembok(-13.4, 2, -13.4, -13); tembok(-13, -14.5, 13, -14.5, 2);
    for (const s of [-1, 1]) b.tabung(.5, .58, 1.5, '#9c9389', s * 2.4, .75, 2, { n: 12 }).tabung(.6, .6, .14, '#7c4438', s * 2.4, 1.55, 2, { n: 12 }).bola(.36, W.salju, s * 2.4, 1.62, 2, { s: [1.3, .6, 1.3] });
    // Sumur
    b.di(-4.6, 0, -2.6, 0, () => { for (let i = 0; i < 12; i++) { const a = i * .5236; b.kotak(.52, .8, .3, ambil(S), Math.sin(a) * .85, .4, Math.cos(a) * .85, { ry: a }); } b.tabung(.75, .75, .05, '#22384a', 0, .55, 0); for (const s of [-1, 1]) b.kotak(.12, 2.1, .12, W.kayuTua, s * .9, 1.05, 0); b.segitiga(2.4, .7, 1.4, '#7c4438', 0, 2.05, 0, { j: 8 }).tabung(.06, .06, 1.8, W.kayuTua, 0, 1.7, 0, { rz: 1.57 }).tabung(.17, .13, .26, W.kayu, 0, 1.15, 0); });
    // Pohon tilia di halaman, gundul karena musim dingin
    pohonGundul(b, -.2, -9.8, 1.5); b.kotak(.12, .12, 1.8, W.kayuTua, .5, 2.1, -9, { rx: .15, ry: .5 });
    // Bangku E + L
    b.di(8, 0, 6.3, -.25, () => { b.kotak(2, .1, .55, W.kayu, 0, .55, 0).kotak(2, .5, .08, W.kayu, 0, .95, -.28, { rx: -.12 }); for (const s of [-1, 1]) b.kotak(.1, .55, .5, '#46525c', s * .8, .27, 0); b.kotak(1.1, .05, .4, W.salju, -.35, .62, 0); });
    // Halte bus
    b.di(-3.4, 0, 11.4, 0, () => b.tabung(.05, .05, 2.6, '#5b6970', 0, 1.3, 0, { n: 7 }).tabung(.36, .36, .06, '#2f7d4f', 0, 2.5, 0, { rx: 1.57, n: 20 }).tabung(.28, .28, .08, W.kuning, 0, 2.5, 0, { rx: 1.57, n: 20 }));
    for (let i = 0; i < 48; i++) { const a = i / 48 * 6.28, R = acak(17, 29), x = Math.sin(a) * R * 1.05, z = Math.cos(a) * R * .9 - 3; if (z > 11 && Math.abs(x) < 15) continue; if (z > 1 && Math.abs(x) < 14) continue; pohon(b, x, z, acak(1.5, 2.6), 0, 1); }
    for (const [x, z, s] of [[-7.5, 5.2, 1.1], [-10.5, 7.5, 1.4], [-6, 9.5, 1], [12.5, 8.5, 1.3], [3.8, 9.6, .8]]) pohon(b, x, z, s, 1);
    for (let i = 0; i < 24; i++) b.batu(acak(.15, .4), ambil(S), acak(-13, 13), .08, acak(3.5, 11), { v: .1 });
    for (let i = 0; i < 6; i++) b.bola(acak(9, 12), '#aeb8c6', -45 + i * 18, -6.5, -52, { s: [1.8, 1, .5], n: 24, j: 4 });
  }));
  const L = d.jendela = cahaya('#ffb35c', 5, 5, 8.6, -6.9, .45); d.tambah(L);
  d.tali = rakit(b => b.tabung(.03, .03, 6, '#8a7350', 0, -3, 0, { n: 6 })); d.tali.position.set(5.0, 7.7, -7.0); d.tambah(d.tali);
  const pita = (w, x, y, z, ry = 0) => { const g = rakit(b => { b.cincin(.12, .035, w, -.1, 0, 0).cincin(.12, .035, w, .1, 0, 0).kotak(.07, .5, .03, w, -.07, -.28, .02, { rz: -.2 }).kotak(.07, .45, .03, w, .08, -.26, .02, { rz: .25 }).bola(.06, w, 0, 0, .03, { n: 7 }); }); g.position.set(x, y, z); g.rotation.y = ry; d.tambah(g); return g; };
  d.pita = { merah: pita('#d1392b', 8.95, 1.1, 6.3), biru: pita('#2f6fc0', -3.7, 1.5, -2.45), kuning: pita('#ffc21f', .75, 1.95, -8.15) };
  d.penjaga = d.warga({ nama: 'Frau Brandt', rambut: '#8a5a34', jaket: '#c9756a', syal: '#e8dcc6', topi: '#2f5d50', rok: '#4a4038', ekspresi: { happy: .3 } }, 2.4, -3, -.4);
  const sapu = rakit(b => b.tabung(.03, .03, 1.5, W.kayu, 0, .85, 0, { n: 6 }).tabung(.05, .2, .4, '#b98a3c', 0, .2, 0, { n: 8 })); sapu.position.set(.42, 0, .25); sapu.rotation.x = -.15; d.penjaga.add(sapu);
  const sj = salju(280, 40, '#fff6ea'); d.tambah(sj); d.jalan.push(sj.userData.maju);
  d.kotak.push({ x: -7.6, z: 2, w: 5.8, d: .5 }, { x: 7.6, z: 2, w: 5.8, d: .5 }, { x: -7, z: -11, w: 3.9, d: 2.9 }, { x: -11.8, z: -4.5, w: 2.3, d: 2.8 }, { x: 8, z: 6.1, w: 1.1, d: .45 });
  d.lingkar.push({ x: 5, z: -10, r: 3 }, { x: -4.6, z: -2.6, r: 1.15 }, { x: -.2, z: -9.8, r: .55 }, { x: -2.4, z: 2, r: .65 }, { x: 2.4, z: 2, r: .65 }, { x: -7.5, z: 5.2, r: .9 }, { x: -10.5, z: 7.5, r: 1.1 }, { x: -6, z: 9.5, r: .8 }, { x: 3.8, z: 9.6, r: .7 }, { x: 12.5, z: 8.5, r: 1 }, { x: -3.4, z: 11.4, r: .25 });
  d.batas = [-12.4, 12.4, -13.4, 11.2]; d.muncul = [-1.6, 10.3, Math.PI]; d.geserKamera = [0, 3.9, 8.4]; return d;
}
