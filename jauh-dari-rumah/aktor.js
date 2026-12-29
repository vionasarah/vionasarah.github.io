// AKTOR: tokoh anime 3D (format VRM) dan cara mereka bergerak.
import { THREE, G, Rakit, rakit } from './mesin.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from './tokoh/three-vrm.module.min.js';

const muatan = new GLTFLoader(); muatan.register(p => { p.textureLoader = new THREE.TextureLoader(); return new VRMLoaderPlugin(p); });
const kolam = { a: [], c: [] }, induk = {};
const SENDI = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', ...['Shoulder', 'UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot'].flatMap(x => ['left' + x, 'right' + x])];

async function siapkan(k, buf) {
  const g = await muatan.parseAsync(buf.slice(0), ''), v = g.userData.vrm; VRMUtils.rotateVRM0(v);
  const A = { v, k, bahan: [], rambut: [], milik: null, s: {}, tempel: [], mukaNol: 0 };
  let i = 0;
  v.scene.traverse(o => {
    if (!o.isMesh) return; const n = i++; o.frustumCulled = false; o.castShadow = o.receiveShadow = true;
    // Salinan kedua dan seterusnya memakai bentuk dan gambar yang sama supaya hemat memori
    if (induk[k]) { const p = induk[k][n]; if (p) { o.geometry.dispose(); o.geometry = p.geometry; } }
    if (/Hair/.test(o.name) || /Hair/.test(o.parent.name)) A.rambut.push(o);
    for (const m of [o.material].flat()) if (!A.bahan.some(b => b.m === m)) A.bahan.push({ m, c: m.color.clone(), s: m.shadeColorFactor.clone() });
  });
  if (!induk[k]) { const l = []; v.scene.traverse(o => o.isMesh && l.push(o)); induk[k] = l; induk[k].bahan = A.bahan; }
  else A.bahan.forEach((b, j) => { for (const t of ['map', 'shadeMultiplyTexture', 'normalMap', 'matcapTexture', 'emissiveMap', 'outlineWidthMultiplyTexture', 'rimMultiplyTexture', 'shadingShiftTexture']) { const a = induk[k].bahan[j]?.m[t]; if (a && b.m[t] && a !== b.m[t]) { b.m[t].dispose(); b.m[t] = a; } } });
  const h = v.humanoid; A.n = {}; for (const s of SENDI) { const b = h.getNormalizedBoneNode(s); if (b) { A.n[s] = b; A.s[s] = [0, 0, 0]; } }
  A.pinggul = A.n.hips.position.y; A.paha = Math.abs(A.n.leftLowerLeg.position.y); A.betis = Math.abs(A.n.leftFoot.position.y);
  for (const [sisi, t] of [['left', 1], ['right', -1]]) for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (const [r, a] of [['Proximal', .32], ['Intermediate', .42], ['Distal', .25]]) { const b = h.getNormalizedBoneNode(sisi + f + r); if (b) b.rotation.z = t * a; }
  kolam[k].push(A);
}
export async function muatAktor(maju) {
  const daftar = ['a', 'c', 'a', 'a', 'c', 'a', 'c'], buf = {}; let n = 0;
  await Promise.all(['a', 'c'].map(async k => { buf[k] = await (await fetch(`tokoh/${k}.glb`)).arrayBuffer(); }));
  for (const k of daftar) { await siapkan(k, buf[k]); maju(++n / daftar.length); await new Promise(r => setTimeout(r)); }
}
function lepas(A) {
  A.milik = null; A.v.scene.removeFromParent();
  for (const t of A.tempel) { t.removeFromParent(); t.traverse(o => o.isMesh && o.geometry.dispose()); } A.tempel = [];
  for (const r of A.rambut) r.visible = true; for (const b of A.bahan) { b.m.color.copy(b.c); b.m.shadeColorFactor.copy(b.s); }
}
export function lepasSemua() { for (const k in kolam) for (const A of kolam[k]) if (A.milik) lepas(A); }
export const lepasOrang = g => { if (g.aktor?.milik === g) lepas(g.aktor); };

// Tempelkan benda ke tulang. Di dalamnya +Z berarti ke arah depan tokoh, satuannya meter.
function tempel(A, tulang, f) {
  const t = A.v.humanoid.getRawBoneNode(tulang), g = f instanceof THREE.Object3D ? f : rakit(f), p = new THREE.Group();
  p.rotation.y = Math.PI; p.add(g); t.add(p); A.tempel.push(p); g.traverse(o => { o.frustumCulled = false; }); return g;
}
const putar = (titik, n = 40) => new THREE.LatheGeometry(new THREE.SplineCurve(titik.map(p => new THREE.Vector2(...p))).getPoints(22), n);
function lipit(g, n, dalam) { // beri lipatan kain pada rok atau kerudung
  const p = g.attributes.position; let bawah = 1e9, atas = -1e9; for (let i = 0; i < p.count; i++) { bawah = Math.min(bawah, p.getY(i)); atas = Math.max(atas, p.getY(i)); }
  for (let i = 0; i < p.count; i++) { const k = (atas - p.getY(i)) / (atas - bawah), a = Math.atan2(p.getX(i), p.getZ(i)), s = 1 + Math.sin(a * n) * dalam * k; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } g.computeVertexNormals(); return g;
}

// Jilbab: satu lembar kain dari puncak kepala sampai bahu, terbuka mengikuti bentuk wajah
const POLA = [[.204, .002, .002, -.014], [.198, .05, .056, -.014], [.178, .084, .097, -.012], [.142, .106, .125, -.008], [.1, .114, .134, -.005], [.055, .112, .129, -.005], [.012, .102, .114, -.005], [-.02, .088, .1, -.002], [-.045, .078, .092, .002], [-.07, .082, .096, .006], [-.1, .11, .112, .008], [-.13, .145, .132, .01], [-.17, .17, .15, .014], [-.225, .172, .162, .02]];
function jilbab(tepi) {
  const kur = [0, 1, 2, 3].map(i => new THREE.SplineCurve(POLA.map((p, j) => new THREE.Vector2(j, p[i])))), di = (v, a) => { let [y, rx, rz, cz] = kur.map(c => c.getPoint(v).y), k = Math.min(1, Math.max(0, -y - .03) / .12), l = 1 + k * (.035 * Math.sin(a * 5 + y * 26) + .02 * Math.sin(a * 11 - y * 34 + 1)) + .012 * Math.sin(a * 4 + y * 40) * (y < .02 ? 1 : 0); y -= k * k * (.03 * Math.cos(a) + .02 * Math.sin(a * 3 + 1)); return new THREE.Vector3(Math.sin(a) * rx * l, y, cz + Math.cos(a) * rz * l); };
  const buka = y => { const q = 1 - ((y - .037) / .072) ** 2; return q > 0 ? .74 * q ** .42 : 0; };
  if (tepi) { const t = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, y = .037 + Math.cos(a) * .0715; let v = 0; while (v < 1 && kur[0].getPoint(v).y > y) v += .004; t.push(di(v, Math.sign(Math.sin(a)) * buka(y)).multiplyScalar(1.003)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t, true), 90, .0065, 8, true); }
  const m = 60, n = 56, P = [], I = []; for (let i = 0; i <= n; i++) { const v = i / n, u = buka(kur[0].getPoint(v).y); for (let j = 0; j <= m; j++) P.push(...di(v, u + (6.2832 - 2 * u) * j / m).toArray()); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

export function orang(o = {}) {
  const k = o.tubuh === 'l' ? 'c' : 'a', A = kolam[k].find(x => !x.milik) || kolam[k === 'a' ? 'c' : 'a'].find(x => !x.milik);
  const g = new THREE.Group(); g.userData = { laju: 0, kepala: new THREE.Object3D(), fase: Math.random() * 6, w: 0, kedip: 1 + Math.random() * 3, acak: Math.random() * 100, nama: o.nama, ekspresi: o.ekspresi || {}, bungkuk: o.bungkuk || 0 };
  if (!A) { g.maju = () => { }; return g; }
  A.milik = g; g.aktor = A; g.add(A.v.scene); A.v.scene.scale.setScalar((k === 'a' ? 1.1 : 1.02) * (o.tinggi || 1)); A.lompat = true;
  // Imbangi matahari yang kuning supaya kulit dan baju tetap wajar
  const imbang = new THREE.Color(.84, .9, 1.02); for (const b of A.bahan) { b.m.color.copy(b.c).multiply(imbang); b.m.shadeColorFactor.copy(b.s).multiply(imbang); }
  const warna = (pola, c, kali = 1) => { if (!c) return; const w = new THREE.Color(c).multiplyScalar(kali).multiply(imbang); for (const b of A.bahan) if (pola.test(b.m.name)) { b.m.color.copy(b.c).multiply(w); b.m.shadeColorFactor.copy(b.s).multiply(w); } };
  warna(/HAIR/, o.rambut || '#4a3028'); warna(/SKIN/, o.kulit); warna(/Tops/, o.jaket, k === 'c' ? 1.35 : 1); warna(/Bottoms/, o.celana, 1.6); warna(/FaceBrow/, o.alis);
  const kecil = k === 'a', R = kecil ? .098 : .1, atas = kecil ? .075 : .085; // ukuran kepala
  if (o.gaya === 'hijab' && kecil) {
    for (const r of A.rambut) r.visible = false;
    tempel(A, 'head', b => b.geo(jilbab(), o.rambut, 0, 0, 0, { j: 7 }).geo(jilbab(1), o.rambut, 0, 0, 0, { j: 7 }));
  }
  if (o.gaya === 'topi' || o.topi) tempel(A, 'head', b => { const c = o.topi || '#b5443a', y = atas + .035; b.geo(new THREE.SphereGeometry(1, 32, 16, 0, 6.2832, 0, 1.6), c, 0, y, -.012, { s: [R + .034, .112, R + .038], j: 7 }).geo(new THREE.TorusGeometry(R + .024, .021, 12, 40), new THREE.Color(c).multiplyScalar(.82), 0, y - .012, -.012, { rx: 1.45, j: 7, s: [1, 1.04, 1] }).bola(.034, '#f3efe6', 0, y + .124, -.02, { j: 7 }); });
  if (o.syal !== 0 && !(o.gaya === 'hijab' && kecil)) {
    const c = o.syal || '#b23a30'; tempel(A, 'neck', b => {
      b.geo(new THREE.TorusGeometry(kecil ? .066 : .086, .029, 14, 40), c, 0, .012, .002, { rx: 1.42, j: 7 }).geo(new THREE.TorusGeometry(kecil ? .072 : .092, .027, 14, 40), c, 0, -.022, .006, { rx: 1.72, rz: .3, j: 7 });
      b.kotak(.062, .25, .022, c, .035, -.16, kecil ? .128 : .14, { rx: -.1, rz: .07, j: 7 });
    });
  }
  if (o.ransel) tempel(A, 'chest', b => {
    b.kotak(.25, .33, .13, o.ransel, 0, .06, -.185, { b: .05, j: 7 }).kotak(.19, .14, .06, o.ransel, 0, -.02, -.265, { b: .025, j: 7 }).kotak(.23, .06, .14, '#7a4d2e', 0, .215, -.185, { b: .028 });
    const L = kecil ? 1 : 1.22; for (const s of [-1, 1]) b.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.07, .17, -.13], [.078, .2, -.06], [.082, .195, .01], [.086, .13, .075], [.094, .03, .098], [.112, -.05, .06], [.118, -.08, -.03], [.1, -.08, -.13]].map(([x, y, z]) => new THREE.Vector3(s * x * L, y * (kecil ? 1 : 1.1), z * L))), 40, .009, 8), '#7a4d2e', 0, 0, 0, { j: 7 });
  });
  if (o.kacamata) tempel(A, 'head', b => { for (const s of [-1, 1]) b.geo(new THREE.TorusGeometry(.024, .0022, 8, 28), '#9a7430', s * .031, .055, .088).geo(new THREE.CylinderGeometry(.0018, .0018, .09, 6), '#9a7430', s * .064, .06, .046, { rx: 1.57, ry: s * .25 }); b.geo(new THREE.CylinderGeometry(.0018, .0018, .016, 6), '#9a7430', 0, .06, .09, { rz: 1.57 }); });
  if (o.sanggul) tempel(A, 'head', b => b.bola(.052, o.rambut, 0, .15, -.075, { s: [1.1, .9, 1], n: 20 }).geo(new THREE.TorusGeometry(.04, .012, 8, 24), new THREE.Color(o.rambut).multiplyScalar(.85), 0, .128, -.062, { rx: 1.1 }));
  if (o.kumis) tempel(A, 'head', b => { for (const s of [-1, 1]) b.bola(1, o.kumis, s * .015, .008, .088, { s: [.019, .0075, .008], rz: -s * .28, n: 14 }); });
  if (o.rok) tempel(A, 'hips', b => b.geo(lipit(putar([[.115, .13], [.15, .05], [.185, -.1], [.22, -.35], [.255, o.gaun ? -.8 : -.62]], 72), 12, .06), o.rok, 0, 0, 0, { j: 7, s: [1, 1, .86] }));
  if (o.celemek) tempel(A, 'hips', b => b.geo(new THREE.CylinderGeometry(.19, .22, .62, 24, 1, true, -1.05, 2.1), o.celemek, 0, .06, 0, { j: 7, s: [1, 1, .82] }));
  if (o.kepang) { tempel(A, 'head', b => { for (let i = 0; i < 17; i++) { const q = i / 16, x = .085 + .05 * Math.sin(q * 2.6), y = .03 - i * .057, z = .02 + .11 * Math.sin(Math.min(1, q * 2.2) * 1.57); for (const s of [-1, 1]) b.bola(1, i % 2 ? '#f7c64f' : '#eeb23a', x + s * .017, y, z + (i % 2 ? .006 : -.006), { s: [.029, .043, .027], rz: s * .55, n: 14 }); } b.geo(new THREE.TorusGeometry(.022, .009, 8, 20), '#8a4fa3', .1, -.94, .12, { rx: 1.57 }).bola(1, '#f7c64f', .1, -1, .12, { s: [.024, .055, .024] }); }); }
  g.maju = (dt, t) => gerak(g, dt, t); return g;
}

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), batas = (x, a, b) => Math.max(a, Math.min(b, x));
const semilir = (t, a) => Math.sin(t * .7 + a) * .5 + Math.sin(t * 1.13 + a * 2.3) * .3 + Math.sin(t * 1.9 + a * .7) * .2;
export const pelaku = () => { const l = []; for (const k in kolam) for (const A of kolam[k]) if (A.milik?.parent) l.push(A.milik); return l; };

function gerak(g, dt, t) {
  const A = g.aktor, u = g.userData; if (A.milik !== g || !g.visible) return;
  const bicara = G.bicara && G.bicara === u.nama, lari = batas((u.laju - 1.5) / 1.8, 0, 1), a = u.acak, P = {};
  u.w += ((u.laju > .05 ? 1 : 0) - u.w) * Math.min(1, dt * 9); const w = u.w, d = 1 - w;
  const ayun = .3 + .075 * Math.min(u.laju || 1, 3.6), langkah = 4 * (A.paha + A.betis) * A.v.scene.scale.y * Math.sin(ayun) * (1 + .2 * lari);
  if (u.laju) u.fase += dt * 6.283 * u.laju / langkah;
  const p = u.fase, s = Math.sin(p), c = Math.cos(p), napas = Math.sin(t * 1.7 + a), geser = semilir(t * .5, a);
  // Siapa yang ditatap: lawan bicara, atau titik yang ditentukan
  let yaw = semilir(t * .45, a * 1.7) * .22 * d, pit = semilir(t * .4, a * 3) * .06; const q = u.tatap || (G.bicara && lawan(g, u, bicara));
  if (q) { v1.copy(q); g.worldToLocal(v1); const y = Math.atan2(v1.x, v1.z); if (Math.abs(y) < 2.2) { yaw = batas(y, -1.05, 1.05) + semilir(t, a) * .04; pit = batas(-(v1.y - 1.42) / Math.hypot(v1.x, v1.z), -.35, .45); } }
  pit += u.kepala.rotation.x + (bicara ? Math.sin(t * 3.1 + a) * .045 : 0);
  // Gerak jalan: paha, lutut, pergelangan, dan lengan yang berlawanan
  const kaki = f => { const paha = -ayun * Math.sin(f) - .06 * lari, lutut = .1 + (.75 + .55 * lari) * Math.max(0, Math.cos(f + .55)) ** 1.4; return [paha * w - .01 * d, lutut * w + .03 * d]; };
  const [pl, ll] = kaki(p), [pr, lr] = kaki(p + Math.PI);
  P.hips = [.04 * w + .05 * lari * w, -s * .09 * w + geser * .03 * d, c * .035 * w + geser * .022 * d];
  P.spine = [.03 * w + .07 * lari * w + u.bungkuk * .5, s * .06 * w, -geser * .02 * d]; P.chest = [napas * .012 + u.bungkuk * .4 - .02 * d, s * .1 * w + yaw * .12, -c * .02 * w]; P.upperChest = [napas * .01, yaw * .1, 0];
  P.neck = [pit * .4 - u.bungkuk * .4 - .05 * w * lari, yaw * .3, 0]; P.head = [pit * .6 - u.bungkuk * .4, yaw * .48, semilir(t * .6, a * 5) * .045 + (bicara ? Math.sin(t * 2.3) * .04 : 0)];
  P.leftUpperLeg = [pl, .03, .02 + geser * .02 * d]; P.rightUpperLeg = [pr, -.03, -.02 + geser * .02 * d]; P.leftLowerLeg = [ll, 0, 0]; P.rightLowerLeg = [lr, 0, 0];
  P.leftFoot = [-(pl + ll) * .55, .12 * d, 0]; P.rightFoot = [-(pr + lr) * .55, -.12 * d, 0];
  const lengan = (sg, f) => {
    let [x, y, z, siku, puntir] = [.04 * d + Math.sin(f) * (.42 + .16 * lari) * w - .05, 0, -1.27 + .02 * napas, -.2 * d - (.28 + 1.05 * lari) * w, 0];
    if (bicara) { const k = .5 + .5 * Math.sin(t * 1.9 + a + sg * .9), m = sg > 0 ? .55 : 1; x -= (.12 + .3 * k) * m; siku -= (.75 + .5 * k) * m; puntir = .5 * m; z -= .03; }
    if (u.pose === 'pegang') { x = -.42; siku = -1.15; z = -1.32; }
    if (u.pose === 'kaget') { x = -.55; siku = -1.75; z = -1.12; }
    if (u.pose === 'malu') { x = -.3; siku = -.75; z = -1.42; }
    const S = sg > 0 ? 'left' : 'right'; P[S + 'Shoulder'] = [0, 0, sg * (.02 * napas - .04)]; P[S + 'UpperArm'] = [x, sg * y, sg * z]; P[S + 'LowerArm'] = [puntir * -.6, sg * siku, 0]; P[S + 'Hand'] = [0, 0, sg * -.08 + (bicara ? Math.sin(t * 2.7 + sg) * .12 : 0)];
  };
  lengan(1, p); lengan(-1, p + Math.PI);
  const cepat = A.lompat ? 1 : 1 - Math.exp(-dt * (w > .5 ? 22 : 7));
  for (const n in P) { const b = A.n[n], S = A.s[n]; if (!b) continue; for (let i = 0; i < 3; i++) S[i] += (P[n][i] - S[i]) * cepat; b.rotation.set(-S[0], S[1], -S[2]); }
  // Telapak yang paling rendah selalu menapak tanah
  const S = A.s, jang = x => A.paha * Math.cos(S[x + 'UpperLeg'][0]) + A.betis * Math.cos(S[x + 'UpperLeg'][0] + S[x + 'LowerLeg'][0]);
  A.n.hips.position.y = A.pinggul - (A.paha + A.betis - Math.max(jang('left'), jang('right'))) + Math.max(0, Math.sin(p * 2 - .6)) * .035 * lari * w;
  // Mata, mulut, raut
  const E = A.v.expressionManager; u.kedip -= dt; if (u.kedip < -.16) u.kedip = 1.6 + Math.random() * 3.6; E.setValue('blink', u.pejam ?? (u.kedip < 0 ? Math.sin(-u.kedip / .16 * 3.14) : 0));
  const buka = bicara && G.mulut ? .25 + .55 * Math.abs(Math.sin(t * 9.3) * Math.sin(t * 5.1 + 1)) : 0; A.mulut = (A.mulut || 0) + (buka - (A.mulut || 0)) * Math.min(1, dt * 18);
  const f = (Math.sin(t * 6.7) + 1) / 2; E.setValue('aa', A.mulut * f); E.setValue('oh', A.mulut * (1 - f) * .6); E.setValue('ih', A.mulut * (1 - f) * .4);
  A.raut ||= {}; for (const n of ['happy', 'sad', 'relaxed', 'Surprised', 'angry']) { A.raut[n] = (A.raut[n] || 0) + ((u.ekspresi[n] || 0) - (A.raut[n] || 0)) * Math.min(1, dt * 5); E.setValue(n, A.raut[n]); }
  // Dipindah mendadak (ganti adegan): rambut jangan ikut terlempar
  if (u.dulu && u.dulu.distanceTo(g.position) > .6) A.lompat = true; (u.dulu ||= new THREE.Vector3()).copy(g.position);
  if (A.lompat) { A.v.update(0); A.v.scene.updateWorldMatrix(true, true); A.v.springBoneManager?.reset(); A.lompat = false; }
  A.v.update(Math.min(dt, .04));
}
function lawan(g, u, bicara) {
  let pilih = null, j = 7; for (const o of pelaku()) { if (o === g || !o.visible || !o.userData.nama) continue; if (!bicara && o.userData.nama !== G.bicara) continue; const x = o.position.distanceTo(g.position); if (x < j) { j = x; pilih = o; } }
  return pilih && v2.copy(pilih.position).setY(pilih.position.y + 1.42);
}
