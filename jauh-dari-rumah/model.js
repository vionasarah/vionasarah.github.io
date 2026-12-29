// MODEL: manusia, figur kayu, rumah, pohon. Semuanya dari bentuk dasar.
import { THREE, Rakit, rakit } from './mesin.js';
export const W = { kayu: '#b9824f', kayuTua: '#6b4329', salju: '#eef4f7', kuning: '#f2b632', merah: '#a8382c', pinus: '#1f4a43', emas: '#ffc94d' };
const r = (a, b) => a + Math.random() * (b - a);

export function orang(o = {}) {
  const kulit = o.kulit || '#c98f63', rambut = o.rambut || '#3a2620', jaket = o.jaket || W.kuning, celana = o.celana || '#2d3a55';
  const g = new THREE.Group(), badan = new THREE.Group(); g.add(badan);
  const lebar = o.tubuh === 'l' ? .3 : .35, atas = o.tubuh === 'l' ? .235 : .2;
  badan.add(rakit(b => {
    b.tabung(atas, lebar, .6, jaket, 0, .66, 0, { n: 16 }).tabung(lebar + .005, lebar + .015, .06, new THREE.Color(jaket).multiplyScalar(.75), 0, .38, 0, { n: 16 });
    b.bola(atas, jaket, 0, .95, 0, { s: [1, .5, 1] });
    for (const y of [.55, .7, .85]) b.bola(.022, '#5b3a1c', 0, y, .335 - y * .12, { n: 6 });
    if (o.syal !== 0) { b.cincin(.19, .075, o.syal || W.merah, 0, .98, 0, { rx: 1.57 }); b.kotak(.13, .34, .05, o.syal || W.merah, .12, .8, .25, { rx: -.12, rz: .08 }); }
    if (o.ransel) { b.kotak(.36, .42, .18, o.ransel, 0, .76, -.3).kotak(.28, .18, .08, '#8d5a34', 0, .67, -.42).kotak(.3, .06, .2, '#5b3a1c', 0, .98, -.3); }
    if (o.celemek) b.tabung(atas + .02, lebar + .02, .5, o.celemek, 0, .63, .012, { n: 16 });
  }));
  const kepala = new THREE.Group(); kepala.position.y = 1.3; badan.add(kepala);
  const h = o.gaya || 'pendek';
  kepala.add(rakit(b => {
    b.bola(.36, kulit, 0, 0, 0, { n: 22 });
    for (const s of [-1, 1]) {
      b.bola(.042, '#1c1412', s * .125, -.02, .335, { n: 9, s: [1, 1.25, .5] });
      b.bola(.013, '#ffffff', s * .125 + .015, .005, .362, { n: 5 });
      b.bola(.05, new THREE.Color(kulit).lerp(new THREE.Color('#e0564b'), .4), s * .205, -.105, .27, { n: 8, s: [1, .6, .4] });
    }
    b.bola(.03, new THREE.Color(kulit).multiplyScalar(.9), 0, -.07, .355, { n: 7 });
    b.cincin(.045, .01, '#7a3a30', 0, -.125, .335, { arc: 3.14, rz: 3.14, n: 8 });
    if (h === 'hijab') {
      b.bola(.415, rambut, 0, .005, -.072, { n: 22 }).tabung(.2, .37, .3, rambut, 0, -.4, 0, { n: 16 }).bola(.15, rambut, .06, -.36, .16, { s: [1.3, .7, 1] });
    } else if (h !== 'botak') {
      b.bola(.405, rambut, 0, .07, -.07, { n: 22 });
      if (h === 'panjang') b.bola(.32, rambut, 0, -.27, -.17, { s: [1.1, 1.35, .62] });
      if (h === 'bob') b.bola(.37, rambut, 0, -.1, -.12, { s: [1.12, .9, .85] });
      if (h === 'kuncir') b.bola(.1, W.merah, 0, .18, -.45, { n: 8 }).bola(.17, rambut, 0, -.06, -.55, { s: [.9, 1.75, .8], rx: .25 });
      if (h === 'ikal') for (let i = 0; i < 16; i++) { const a = i * 2.4, y = .12 + (i % 4) * .085; b.bola(.13, rambut, Math.sin(a) * .3, y, Math.cos(a) * .24 - .07, { n: 8 }); }
      if (h === 'sanggul') b.bola(.17, rambut, 0, .42, -.12, { n: 10 });
    }
    if (o.kacamata) for (const s of [-1, 1]) b.cincin(.085, .012, '#8a6a2a', s * .125, -.02, .35);
    if (o.kumis) b.bola(.07, o.kumis, -.05, -.11, .33, { s: [1.2, .5, .5] }).bola(.07, o.kumis, .05, -.11, .33, { s: [1.2, .5, .5] });
    if (o.topi) b.tabung(.3, .41, .2, o.topi, 0, .33, -.04, { n: 16 }).bola(.3, o.topi, 0, .42, -.04, { s: [1, .5, 1] }).bola(.08, W.salju, 0, .6, -.04);
  }));
  const anggota = (x, y, f) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.add(rakit(f)); badan.add(p); return p; };
  const kaki = [-1, 1].map(s => { const k = anggota(s * .13, .4, b => b.tabung(.085, .085, .3, celana, 0, -.16, 0).kotak(.17, .13, .27, '#4a2c1c', 0, -.33, .04)); g.add(k); return k; });
  const tangan = [-1, 1].map(s => { const t = anggota(s * (atas + .05), .9, b => b.tabung(.075, .09, .36, jaket, 0, -.17, 0).bola(.075, kulit, 0, -.38, 0)); t.rotation.z = s * .22; return t; });
  g.userData = { kepala, tangan, kaki, badan, fase: Math.random() * 6, laju: 0 };
  g.maju = (dt, t) => {
    const u = g.userData; u.fase += dt * (u.laju ? 5 + u.laju * 1.6 : 1.8);
    const a = u.laju ? Math.sin(u.fase) * .75 : 0, l = Math.min(1, dt * 12);
    kaki[0].rotation.x += (a - kaki[0].rotation.x) * l; kaki[1].rotation.x += (-a - kaki[1].rotation.x) * l;
    if (!u.pose) { tangan[0].rotation.x += (-a * .8 - tangan[0].rotation.x) * l; tangan[1].rotation.x += (a * .8 - tangan[1].rotation.x) * l; }
    badan.position.y = u.laju ? Math.abs(Math.cos(u.fase)) * .05 : 0; badan.scale.y = u.laju ? 1 : 1 + Math.sin(u.fase) * .008;
    kepala.rotation.z = u.laju ? Math.sin(u.fase) * .04 : Math.sin(u.fase * .5) * .025;
  };
  return g;
}

// Lima figur kayu Opa Emil
export function kepang(n, warna = W.emas) {
  return rakit(b => { for (let i = 0; i < n; i++) b.bola(.052, warna, i % 2 ? .026 : -.026, -i * .058, 0, { n: 9, s: [1.05, .9, .9], rz: i % 2 ? .6 : -.6 }); b.bola(.035, W.merah, 0, -n * .058, 0, { n: 7 }).tabung(.01, .05, .08, warna, 0, -n * .058 - .05, 0, { n: 7 }); });
}
export function figur(nama) {
  const g = rakit(b => {
    b.tabung(.24, .26, .07, W.kayuTua, 0, .035, 0, { n: 20 });
    const muka = (y, z = 0) => { b.bola(.13, '#e8c39a', 0, y, z, { n: 16 }); for (const s of [-1, 1]) b.bola(.014, '#2a1a12', s * .045, y, z + .125, { n: 6 }).bola(.02, '#d9786a', s * .075, y - .04, z + .1, { n: 6, s: [1, .7, .5] }); };
    if (nama === 'rapunzel') {
      b.tabung(.09, .19, .38, '#6b3f7d', 0, .26, 0, { n: 18 }).tabung(.15, .195, .06, W.emas, 0, .1, 0, { n: 18 }).kotak(.05, .26, .02, '#e9dcc4', 0, .27, .14, { rx: -.25 });
      muka(.56); b.bola(.147, W.emas, 0, .585, -.026, { n: 16 }).bola(.05, W.emas, .13, .5, -.02, { n: 8 }).bola(.04, W.kayu, .15, .44, -.01, { n: 5 });
    }
    if (nama === 'putri') {
      b.kotak(.4, .12, .26, W.kayu, 0, .15, 0).kotak(.05, .34, .28, W.kayuTua, -.2, .24, 0).kotak(.05, .2, .28, W.kayuTua, .2, .17, 0).kotak(.28, .07, .22, '#c65f6d', .05, .24, 0).kotak(.12, .05, .2, W.salju, -.12, .24, 0);
      b.bola(.085, '#e8c39a', -.11, .31, 0).bola(.096, '#7a3e22', -.135, .315, -.01);
    }
    if (nama === 'seruling') {
      b.tabung(.08, .1, .2, W.merah, -.05, .17, 0).tabung(.08, .1, .2, W.kuning, .05, .17, 0).tabung(.09, .13, .24, W.kuning, 0, .36, 0, { n: 16 }).kotak(.13, .22, .22, W.merah, -.065, .36, 0);
      muka(.59); b.tabung(.02, .16, .2, '#2f6b4f', 0, .74, -.02, { n: 14, rx: -.15 }).tabung(.2, .2, .025, '#2f6b4f', 0, .65, -.01, { n: 16 }).kotak(.015, .16, .05, W.salju, .1, .76, -.02, { rz: -.5 });
      for (const s of [-1, 1]) b.tabung(.028, .032, .17, s < 0 ? W.merah : W.kuning, s * .1, .45, .1, { rx: 1.1, rz: -s * .5 });
    }
    if (nama === 'musisi') {
      b.kotak(.34, .16, .16, '#7b8790', 0, .27, 0).kotak(.13, .14, .13, '#7b8790', .21, .4, 0).kotak(.09, .08, .1, '#c9d0d4', .29, .38, 0);
      for (const x of [-.12, .12]) for (const z of [-.05, .05]) b.kotak(.045, .15, .045, '#59646c', x, .13, z);
      for (const z of [-.04, .04]) b.kotak(.03, .13, .03, '#7b8790', .19, .52, z);
      b.kotak(.24, .11, .12, '#a4693a', -.03, .41, 0).kotak(.11, .11, .11, '#a4693a', .1, .5, 0).kotak(.03, .1, .02, '#6b4329', .09, .49, .065);
      b.kotak(.17, .09, .1, '#33302f', -.04, .51, 0).bola(.06, '#33302f', .04, .59, 0, { n: 9 });
      for (const z of [-.03, .03]) b.tabung(0, .02, .05, '#33302f', .04, .655, z, { n: 5 });
    }
    if (nama === 'perantau') {
      b.tabung(.09, .16, .38, '#d8b083', 0, .26, 0, { n: 9, f: 1 }).bola(.13, '#dfba8e', 0, .56, 0, { n: 10 }).kotak(.17, .2, .09, '#c99c6b', 0, .34, -.15);
    }
  });
  if (nama === 'rapunzel') { const k = kepang(6); k.position.set(.155, .47, .02); k.visible = false; g.add(k); g.kepang = k; }
  return g;
}

export function pohon(b, x, z, s = 1, salju = .6) {
  b.di(x, 0, z, r(0, 6), () => {
    b.tabung(.12, .17, .8, W.kayuTua, 0, .4, 0, { n: 6 });
    for (let i = 0; i < 4; i++) {
      const R = 1.15 - i * .25, y = 1.05 + i * .62;
      b.tabung(.05, R, .95, '#24594a', 0, y, 0, { n: 7, f: 1, v: .05, ry: i });
      if (Math.random() < salju + .2) b.tabung(.03, R * .72, .5, W.salju, 0, y + .27, 0, { n: 7, f: 1, ry: i });
    }
  }, s);
}
export function pohonBulat(b, x, z, s = 1, w = '#8a5a34') {
  b.di(x, 0, z, 0, () => { b.tabung(.14, .26, 2.2, W.kayuTua, 0, 1.1, 0, { n: 7 }); for (let i = 0; i < 7; i++) b.batu(r(.6, .85), w, Math.sin(i * 2.4) * .8, 2.6 + (i % 3) * .5, Math.cos(i * 2.4) * .7, { n: 1, v: .1 }); }, s);
}
// Rumah Fachwerk: rangka kayu gelap, dinding terang, atap curam
export function rumah(b, x, z, ry, o = {}) {
  const w = o.w || 4, h = o.h || 4.4, d = o.d || 4, c = o.c || '#e6dccb', a = o.atap || '#8c3f30', k = o.rangka || '#4a2e20', ta = o.ta || w * .85;
  b.di(x, 0, z, ry, () => {
    b.kotak(w + .1, .5, d + .1, '#7d817f', 0, .25, 0).kotak(w, h, d, c, 0, h / 2, 0).segitiga(w, ta, d, c, 0, h, 0);
    const f = d / 2 + .03, L = Math.hypot(w / 2, ta) + .45, sud = Math.atan2(ta, w / 2);
    for (const s of [-1, 1]) {
      const px = s * (w / 4 + .1), py = h + ta / 2 - .05;
      b.kotak(L, .16, d + .6, a, px, py + .06, 0, { rz: -s * sud });
      if (o.salju !== 0) b.kotak(L * .82, .1, d + .5, W.salju, px - s * .1, py + .26, 0, { rz: -s * sud });
    }
    for (let y = .5; y <= h + .01; y += (h - .5) / 2) b.kotak(w + .08, .15, .1, k, 0, y, f);
    const n = o.n || 4; for (let i = 0; i <= n; i++) b.kotak(.14, h - .4, .1, k, -w / 2 + w * i / n, h / 2 + .2, f);
    const t = (h - .5) / 2;
    for (const s of [-1, 1]) b.kotak(.12, Math.hypot(t, w / n), .09, k, s * (w / 2 - w / n / 2), .5 + t / 2, f - .005, { rz: s * Math.atan2(w / n, t) }).kotak(.12, ta * .55, .09, k, s * w * .16, h + ta * .25, f - .005, { rz: s * .5 });
    b.kotak(.14, ta * .85, .1, k, 0, h + ta * .42, f);
    const jendela = (jx, jy, nyala) => { b.kotak(.62, .8, .1, k, jx, jy, f).kotak(.5, .68, .1, nyala ? '#ffc76b' : '#4d6472', jx, jy, f + .03, nyala ? { g: 1.15 } : {}).kotak(.04, .68, .05, '#f4efe6', jx, jy, f + .09).kotak(.5, .04, .05, '#f4efe6', jx, jy, f + .09); if (o.kotakBunga !== 0) b.kotak(.66, .12, .18, a, jx, jy - .46, f + .1).kotak(.6, .07, .15, W.salju, jx, jy - .38, f + .1); };
    for (let i = 0; i < n; i++) { const jx = -w / 2 + w * (i + .5) / n; if (i % 2 === 0 || n < 4) jendela(jx, .5 + t * 1.5, Math.random() < (o.nyala ?? .6)); }
    if (o.pintu !== 0) b.kotak(.85, 1.55, .12, o.pintu || '#2f5d50', w / n / 2, 1.05, f + .02).bola(.05, W.kuning, w / n / 2 + .28, 1, f + .1, { n: 6 });
    if (o.cerobong !== 0) b.kotak(.4, 1.2, .4, '#6f5148', w * .26, h + ta * .75, -d * .2);
  });
}
export function lampuJalan(b, x, z) { b.tabung(.05, .08, 2.6, '#26302f', x, 1.3, z, { n: 7 }).tabung(.16, .1, .3, '#ffd58a', x, 2.75, z, { n: 6, g: 1.3 }).tabung(.02, .22, .16, '#26302f', x, 2.98, z, { n: 6 }); }

// Tokoh kertas bercahaya: beberapa lembar guntingan yang ditumpuk
const garis = t => { const s = new THREE.Shape(); t.forEach(([x, y, cx, cy], i) => i ? (cx === undefined ? s.lineTo(x, y) : s.quadraticCurveTo(cx, cy, x, y)) : s.moveTo(x, y)); return s; };
const bulat = (x, y, rx, ry = rx) => { const s = new THREE.Shape(); s.absellipse(x, y, rx, ry, 0, Math.PI * 2); return s; };
export function siluet(jenis) {
  const g = new THREE.Group(), bahan = [];
  const lembar = (s, warna, z) => { const m = new THREE.MeshBasicMaterial({ color: warna, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false, fog: false }); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .025, bevelEnabled: false, curveSegments: 16 }), m); o.position.z = z; g.add(o); bahan.push(m); };
  if (jenis === 'rapunzel') {
    lembar(garis([[-.2, 1.72], [.27, 1.62, .06, 2.02], [.34, .95, .4, 1.3], [.62, .3, .42, .6], [.5, .22], [.16, .9, .22, .5], [-.2, 1.3]]), '#e39a1f', -.06);
    for (let i = 0; i < 8; i++) lembar(bulat(.3 + i * i * .009 + (i % 2) * .05, 1.28 - i * .145, .1, .1), i % 2 ? '#ffc94d' : '#ffb52e', -.03);
    lembar(garis([[-.13, 1.28], [.13, 1.28], [.17, .85], [.52, 0, .28, .4], [-.52, 0, 0, .1], [-.17, .85, -.28, .4]]), '#8a4fa3', 0);
    lembar(garis([[-.07, .85], [.07, .85], [.2, .06], [-.2, .06]]), '#f3dcc0', .03); lembar(garis([[-.17, .9], [.17, .9], [.17, .83], [-.17, .83]]), '#ffc94d', .06);
    lembar(garis([[-.13, 1.25], [-.45, .95], [-.41, .89], [-.1, 1.1]]), '#a566bf', .04); lembar(bulat(-.44, .91, .05), '#ffdcb8', .05);
    lembar(bulat(0, 1.53, .215, .235), '#ffdcb8', .03);
    lembar(garis([[-.22, 1.54], [.23, 1.5, 0, 2.05], [-.06, 1.68, .16, 1.68], [-.22, 1.54, -.18, 1.64]]), '#ffc94d', .06);
    for (const x of [-.09, .07]) lembar(bulat(x, 1.51, .022, .03), '#4a2438', .07); for (const x of [-.14, .12]) lembar(bulat(x, 1.44, .035, .022), '#f29b84', .07);
  } else {
    const o = jenis === 'opa', A = o ? '#3f8f7a' : '#d4574a', K = '#ffdcb8';
    if (o) { lembar(garis([[-.17, .72], [.17, .72], [.19, 0], [.04, 0], [0, .55], [-.04, 0], [-.19, 0]]), '#5a4a6b', 0); lembar(garis([[-.2, 1.3], [.2, 1.3], [.23, .62], [-.23, .62]]), A, .03); lembar(garis([[.15, 1.27], [.6, 1.14], [.59, 1.04], [.15, 1.1]]), '#54ab93', .06); }
    else { lembar(garis([[-.12, 1.25], [.12, 1.25], [.14, .85], [.46, .16, .22, .5], [-.46, .16, 0, .05], [-.14, .85, -.22, .5]]), A, .03); lembar(garis([[-.1, 1.22], [-.54, 1.14], [-.53, 1.05], [-.1, 1.08]]), '#e8786a', .06); for (const x of [-.12, .1]) lembar(garis([[x - .05, .2], [x + .05, .2], [x + .05, 0], [x - .05, 0]]), '#5a4a6b', 0); }
    if (!o) lembar(bulat(.13, 1.62, .2, .2), '#a8643a', 0);
    lembar(bulat(0, 1.5, .19, .21), K, .03);
    if (o) { lembar(garis([[-.27, 1.64], [.27, 1.64], [.27, 1.69], [.15, 1.71], [.12, 1.88], [-.12, 1.88], [-.15, 1.71], [-.27, 1.69]]), '#5a4a6b', .06); lembar(garis([[-.12, 1.42], [.14, 1.42], [.01, 1.47]]), '#e9e4dc', .07); }
    else lembar(garis([[-.2, 1.52], [.2, 1.5, 0, 1.98], [-.2, 1.52, .02, 1.66]]), '#a8643a', .06);
    for (const x of o ? [.0, .11] : [-.11, 0]) lembar(bulat(x, 1.51, .018, .024), '#3a2030', .07);
  }
  g.pudar = k => bahan.forEach(m => m.opacity = k); return g;
}
