// MODEL: manusia, figur kayu, rumah, pohon. Semuanya dari bentuk dasar.
import { THREE, Rakit, rakit, matDahan } from './mesin.js';
export { orang } from './aktor.js';
export const W = { kayu: '#b9824f', kayuTua: '#6b4329', salju: '#eef4f7', kuning: '#f2b632', merah: '#a8382c', pinus: '#1f4a43', emas: '#ffc94d' };
const r = (a, b) => a + Math.random() * (b - a);

// Lima figur kayu Opa Emil
export function kepang(n, warna = W.emas) {
  return rakit(b => { for (let i = 0; i < n; i++) b.bola(.052, warna, i % 2 ? .026 : -.026, -i * .058, 0, { n: 9, s: [1.05, .9, .9], rz: i % 2 ? .6 : -.6 }); b.bola(.035, W.merah, 0, -n * .058, 0, { n: 7 }).tabung(.01, .05, .08, warna, 0, -n * .058 - .05, 0, { n: 7 }); });
}
export function figur(nama) {
  const g = rakit(b => { b.polos = true;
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

// Cemara: batang bertekstur dan dahan dari foto, semuanya digambar sekaligus supaya ringan
let daftarPohon = []; const M4 = new THREE.Matrix4();
export const mulaiPohon = () => { daftarPohon = []; };
export function pohon(b, x, z, s = 1, _, jarang = 0) { b.di(x, 0, z, r(0, 6), () => { b.tabung(.03, .16, 3.6, '#5a4636', 0, 1.8, 0, { j: 1 }); daftarPohon.push([b.m.clone(), jarang]); }, s); }
export function tanamPohon(semuaJarang) { // pohon jauh dipisah: dahannya lebih sedikit dan tidak membuat bayangan
  return [0, 1].flatMap(j => tanam(daftarPohon.filter(p => +(semuaJarang || p[1]) === j), j));
}
function tanam(daftarPohon, semuaJarang) {
  if (!daftarPohon.length) return [];
  const g = new THREE.PlaneGeometry(1, 1, 3, 2), p = g.attributes.position; // pangkal dahan di x = 0, melengkung turun
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + .5, y = p.getY(i); p.setXYZ(i, x, -.2 * x * x - Math.abs(y) * .3 * x, y); } g.computeVertexNormals();
  const D = [], q = new THREE.Quaternion(), e = new THREE.Euler(), w = new THREE.Color(), C = [];
  for (const [m, jr] of daftarPohon) for (let t = 0, T = jr || semuaJarang ? 9 : 20, lebar = T > 12 ? 1.05 : 1.7; t <= T; t++) { const k = t / T, n = (T > 12 ? 13 : 7) - (k * (T > 12 ? 7 : 3) | 0), R = 1.5 * (1 - k) ** .85 + .2, y = .38 + k * 3.05; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + t * 1.3 + r(-.2, .2), l = R * r(.85, 1.12); e.set(r(-.25, .25), a, .12 + k * .75 + r(-.08, .08), 'YXZ'); D.push(m.clone().multiply(M4.clone().compose(new THREE.Vector3(0, y + r(-.06, .06), 0), q.setFromEuler(e), new THREE.Vector3(l, l, l * lebar + .2)))); C.push(.62 + .4 * k + r(-.1, .1)); } }
  const I = new THREE.InstancedMesh(g, matDahan, D.length); D.forEach((m, i) => { I.setMatrixAt(i, m); I.setColorAt(i, w.setScalar(C[i])); }); I.castShadow = I.receiveShadow = !semuaJarang; I.frustumCulled = false;
  I.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: matDahan.map, alphaTest: .4, side: THREE.DoubleSide }); return [I];
}
// Pohon tanpa daun: dahan bercabang terus sampai ranting, salju menempel di atasnya
export function pohonGundul(b, x, z, s = 1) {
  const atas = new THREE.Vector3(0, 1, 0);
  const cabang = (p, a, l, t, n) => { const u = p.clone().addScaledVector(a, l), q = new THREE.Quaternion().setFromUnitVectors(atas, a), e = new THREE.Euler().setFromQuaternion(q), m = p.clone().add(u).multiplyScalar(.5); b.tabung(t * .7, t, l * 1.04, '#4d4038', m.x, m.y, m.z, { rx: e.x, ry: e.y, rz: e.z, j: 1, n: 14 });
    if (n < 4 && Math.abs(a.y) < .85) b.bola(1, W.salju, m.x, m.y + t * .75, m.z, { s: [t * .8 + Math.abs(a.x) * l * .36, t * .4, t * .8 + Math.abs(a.z) * l * .36], n: 12, j: 4 });
    if (n) for (let i = 0; i < (n > 3 ? 4 : 3); i++) { const w = i * 6.283 / (n > 3 ? 4 : 3) + r(0, 1.5), d = a.clone().multiplyScalar(1).add(new THREE.Vector3(Math.cos(w), r(-.1, .35), Math.sin(w)).multiplyScalar(n > 3 ? .75 : .68)).normalize(); cabang(u.clone().addScaledVector(a, -l * r(0, .25)), d, l * r(.6, .78), t * .6, n - 1); } };
  b.di(x, 0, z, 0, () => cabang(new THREE.Vector3(), atas.clone(), 1.35, .19, 4), s);
}
// Rumah Fachwerk: rangka kayu gelap, dinding terang, atap curam
export function rumah(b, x, z, ry, o = {}) {
  const w = o.w || 4, h = o.h || 4.4, d = o.d || 4, c = o.c || '#e6dccb', a = o.atap || '#8c3f30', k = o.rangka || '#4a2e20', ta = o.ta || w * .85;
  b.di(x, 0, z, ry, () => {
    b.kotak(w + .1, .5, d + .1, '#8f8880', 0, .25, 0, { j: 3 }).kotak(w, h, d, c, 0, h / 2, 0, { j: 2 }).segitiga(w, ta, d, c, 0, h, 0, { j: 2 });
    const f = d / 2 + .03, L = Math.hypot(w / 2, ta) + .45, sud = Math.atan2(ta, w / 2);
    for (const s of [-1, 1]) {
      const px = s * (w / 4 + .1), py = h + ta / 2 - .05;
      b.kotak(L, .16, d + .6, a, px, py + .06, 0, { rz: -s * sud, j: 5, sisi: s });
      if (o.salju !== 0) b.kotak(L * .82, .1, d + .5, W.salju, px - s * .1, py + .26, 0, { rz: -s * sud });
    }
    const n = o.n || 4, lt = o.lantai || 2, t = (h - .5) / lt, bw = w / n;
    for (let l = 0; l <= lt; l++) b.kotak(w + .08, .17, .1, k, 0, .5 + l * t, f).kotak(w + .1, .06, .16, k, 0, .5 + l * t + .1, f);
    for (let i = 0; i <= n; i++) b.kotak(.15, h - .4, .1, k, -w / 2 + bw * i, h / 2 + .2, f);
    for (let l = 0; l < lt; l++) for (const q of [-1, 1]) b.kotak(.12, Math.hypot(t, bw), .09, k, q * (w / 2 - bw / 2), .5 + t * (l + .5), f - .005, { rz: (l % 2 ? -q : q) * Math.atan2(bw, t) });
    for (let l = 1; l < lt; l++) for (let i = 1; i < n - 1; i++) b.kotak(bw, .1, .08, k, -w / 2 + bw * (i + .5), .5 + t * l + t * .27, f - .01);
    for (const [y, q] of [[.3, .7], [.58, .42]]) b.kotak(w * q, .14, .1, k, 0, h + ta * y, f); for (const q of [-1, 1]) b.kotak(.13, ta * .3, .09, k, q * w * .2, h + ta * .15, f - .005).kotak(.13, ta * .3, .09, k, q * w * .11, h + ta * .44, f - .005);
    b.kotak(.14, ta * .85, .1, k, 0, h + ta * .42, f);
    const jendela = (jx, jy, nyala) => { const P = '#ece5d8'; b.kotak(.74, .1, .16, k, jx, jy + .44, f + .02).kotak(.74, .08, .2, k, jx, jy - .43, f + .04); for (const q of [-1, 1]) b.kotak(.07, .82, .12, P, jx + q * .3, jy, f + .02); b.kotak(.56, .06, .12, P, jx, jy + .37, f + .02).kotak(.56, .06, .12, P, jx, jy - .37, f + .02);
      b.kotak(.56, .72, .02, nyala ? '#ffb45a' : '#1d2a33', jx, jy, f - .015, nyala ? { g: .9 } : { j: 10 }).kotak(.045, .7, .07, P, jx, jy, f + .02).kotak(.54, .035, .06, P, jx, jy + .1, f + .02);
      for (const q of [-1, 1]) b.kotak(.3, .84, .045, o.pintu || '#2f5d50', jx + q * .5, jy, f + .03, { j: 8 }); if (o.kotakBunga !== 0) b.kotak(.7, .15, .18, '#6b4a35', jx, jy - .55, f + .12, { j: 1 }).bola(1, W.salju, jx, jy - .47, f + .12, { s: [.34, .05, .1] }); };
    const pi = o.pi ?? 1; for (let l = 0; l < lt; l++) for (let i = 1; i < n - 1; i++) if (l || i !== pi) jendela(-w / 2 + bw * (i + .5), .5 + t * l + t * .62, Math.random() < .16); jendela(0, h + ta * .16 + .18, false);
    if (o.pintu !== 0) b.kotak(1.05, 1.8, .12, k, (-w / 2 + bw * (pi + .5)), .95, f + .01).kotak(.86, 1.64, .1, o.pintu || '#2f5d50', (-w / 2 + bw * (pi + .5)), .95, f + .05, { j: 8 }).kotak(.5, .4, .04, '#1d2a33', (-w / 2 + bw * (pi + .5)), 1.42, f + .1, { j: 10 }).bola(.04, '#c99a45', (-w / 2 + bw * (pi + .5)) + .3, .95, f + .14, { j: 11 }).kotak(1.2, .16, .5, '#8a8078', (-w / 2 + bw * (pi + .5)), .06, f + .3, { j: 3 });
    if (o.cerobong !== 0) b.kotak(.4, 1.2, .4, '#6f5148', w * .26, h + ta * .75, -d * .2);
  });
}
export function lampuJalan(b, x, z) { const B = '#20282a'; b.tabung(.045, .06, 2.4, B, x, 1.4, z, { j: 11 }).tabung(.1, .14, .5, B, x, .25, z, { j: 11 }).bola(.09, B, x, .55, z, { j: 11 }).tabung(.13, .08, .06, B, x, 2.6, z, { j: 11 }).tabung(.17, .11, .34, '#ffc877', x, 2.8, z, { g: 1.1 }).tabung(.03, .24, .16, B, x, 3.03, z, { j: 11 }).bola(.04, B, x, 3.14, z, { j: 11 }); for (let i = 0; i < 4; i++) b.tabung(.01, .01, .36, B, x + Math.sin(i * 1.571 + .785) * .145, 2.8, z + Math.cos(i * 1.571 + .785) * .145, { j: 11 }); }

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
