// MESIN: alat dasar untuk menyusun benda 3D, menggerakkan kamera, dan mengatur waktu.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };

export const reduksi = matchMedia('(prefers-reduced-motion:reduce)').matches;
const matPadat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86 });
const matNyala = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const cache = {};
const bentuk = (k, f) => cache[k] ||= f();

// Rakit: kumpulkan banyak bentuk kecil, lalu lebur jadi satu mesh supaya ringan di HP.
export class Rakit {
  constructor() { this.padat = []; this.nyala = []; this.m = new THREE.Matrix4(); }
  geo(g, warna, x = 0, y = 0, z = 0, o = {}) {
    g = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const s = o.s || [1, 1, 1];
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)),
      new THREE.Vector3(...(Array.isArray(s) ? s : [s, s, s])));
    g.applyMatrix4(m.premultiply(this.m));
    if (o.f) g.computeVertexNormals();
    const c = new THREE.Color(warna), n = g.attributes.position.count, a = new Float32Array(n * 3);
    if (o.v) c.offsetHSL(0, 0, (Math.random() - .5) * o.v);
    if (o.g) c.multiplyScalar(o.g);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (o.g ? this.nyala : this.padat).push(g);
    return this;
  }
  kotak(w, h, d, c, x, y, z, o) { return this.geo(new THREE.BoxGeometry(w, h, d), c, x, y, z, o); }
  tabung(a, b, h, c, x, y, z, o = {}) { return this.geo(new THREE.CylinderGeometry(a, b, h, o.n || 12), c, x, y, z, o); }
  bola(r, c, x, y, z, o = {}) { return this.geo(new THREE.SphereGeometry(r, o.n || 14, (o.n || 14) * .7 | 0), c, x, y, z, o); }
  batu(r, c, x, y, z, o = {}) { return this.geo(new THREE.IcosahedronGeometry(r, o.n || 0), c, x, y, z, { f: 1, ...o }); }
  cincin(r, t, c, x, y, z, o = {}) { return this.geo(new THREE.TorusGeometry(r, t, 7, o.n || 16, o.arc || 6.2832), c, x, y, z, o); }
  segitiga(w, h, d, c, x, y, z, o) {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
    return this.geo(g, c, x, y, z, o);
  }
  di(x, y, z, ry, f, s = 1) {
    const lama = this.m.clone();
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s)));
    f(this); this.m = lama; return this;
  }
  jadi(bayang = true) {
    const g = new THREE.Group();
    if (this.padat.length) {
      const m = new THREE.Mesh(mergeGeometries(this.padat), matPadat);
      m.castShadow = bayang; m.receiveShadow = true; g.add(m);
    }
    if (this.nyala.length) g.add(new THREE.Mesh(mergeGeometries(this.nyala), matNyala));
    return g;
  }
}
export const rakit = f => { const r = new Rakit(); f(r); return r.jadi(); };

// Titik cahaya lembut
const texCahaya = bentuk('t', () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(.25, '#ffffff99'); g.addColorStop(1, '#fff0');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
});
export function cahaya(warna, ukuran, x, y, z, kuat = .7) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texCahaya, color: warna, opacity: kuat, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(ukuran); s.position.set(x, y, z); return s;
}
export function papan(teks, w, h, latar, tinta, font = 90) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512 * h / w | 0; const x = c.getContext('2d');
  x.fillStyle = latar; x.fillRect(0, 0, 512, c.height); x.fillStyle = tinta;
  x.font = `600 ${font}px Grenze, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(teks, 256, c.height / 2, 480);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .9 }));
}
export function salju(n, luas, warna = '#fff', ukuran = .09) {
  const p = new Float32Array(n * 3), g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) p.set([(Math.random() - .5) * luas, Math.random() * 14, (Math.random() - .5) * luas], i * 3);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: texCahaya, color: warna, size: ukuran * 2, transparent: true, depthWrite: false, opacity: .9 }));
  m.frustumCulled = false;
  m.userData.maju = (dt, t) => {
    if (reduksi) return;
    for (let i = 0; i < n; i++) {
      p[i * 3 + 1] -= dt * (.5 + (i % 7) * .09); p[i * 3] += Math.sin(t + i) * dt * .25;
      if (p[i * 3 + 1] < 0) p[i * 3 + 1] = 14;
    }
    g.attributes.position.needsUpdate = true;
  };
  return m;
}

// PANGGUNG: kanvas, kamera, dan putaran waktu
const kanvas = document.getElementById('kanvas');
export const G = { laju: 1, t: 0, dunia: null, kamera: new THREE.PerspectiveCamera(32, 1, .1, 160), geser: 0, geserMau: 0, kunciKamera: false, bagian: 1 };
export const render = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' });
render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap;
render.toneMapping = THREE.ACESFilmicToneMapping; render.toneMappingExposure = 1.08;
let rasio = Math.min(devicePixelRatio, 2);
// G.bagian = berapa bagian tinggi layar yang dipakai kanvas (1 = penuh)
export function ukur() {
  const w = innerWidth, h = innerHeight * G.bagian | 0, a = w / h; kanvas.style.height = G.bagian < 1 ? h + 'px' : '';
  render.setPixelRatio(rasio); render.setSize(w, h, false);
  G.kamera.aspect = a;
  G.kamera.fov = a >= 1.05 ? 32 : Math.min(52, 2 * Math.atan(Math.tan(.29) / a) * 57.3);
  G.kamera.updateProjectionMatrix();
}
addEventListener('resize', ukur); ukur();

const gerak = new Set();
export const halus = k => k * k * (3 - 2 * k);
export const tween = (detik, f) => new Promise(ok => gerak.add({ d: detik, k: 0, f, ok }));
export const tunggu = d => tween(d, () => { });
export const lihat = { p: new THREE.Vector3(), t: new THREE.Vector3() };
// Pindahkan kamera secara sinematik: dari posisi p, menatap titik t
export async function kamera(p, t, detik = 1.4, mundur = innerWidth / innerHeight < .8 ? 1.42 : 1) {
  G.kunciKamera = true; p = p.map((v, i) => t[i] + (v - t[i]) * mundur); // layar tegak: kamera mundur sedikit
  const p0 = lihat.p.clone(), t0 = lihat.t.clone(), p1 = new THREE.Vector3(...p), t1 = new THREE.Vector3(...t);
  if (!detik) { lihat.p.copy(p1); lihat.t.copy(t1); return; }
  await tween(detik, k => { lihat.p.lerpVectors(p0, p1, halus(k)); lihat.t.lerpVectors(t0, t1, halus(k)); });
}
let lalu = 0, lambat = 0;
export const tiapFrame = [];
function putar(ms) {
  requestAnimationFrame(putar);
  const asli = (ms - lalu) / 1000; lalu = ms;
  if (document.hidden) return;
  // Kalau HP kewalahan, turunkan ketajaman pelan-pelan
  if (asli > .03 && asli < .3) { if (++lambat > 50 && rasio > 1) { rasio = Math.max(1, rasio - .25); lambat = 0; ukur(); } } else lambat = Math.max(0, lambat - .5);
  const dt = Math.min(asli, .05) * G.laju; G.t += dt;
  for (const g of [...gerak]) { g.k = Math.min(1, g.k + Math.min(asli, .25) * G.laju / g.d); g.f(g.k); if (g.k >= 1) { gerak.delete(g); g.ok(); } }
  for (const f of tiapFrame) f(dt, G.t);
  if (!G.dunia) return;
  G.dunia.maju?.(dt, G.t);
  G.geser += (G.geserMau - G.geser) * Math.min(1, dt * 5);
  G.kamera.position.copy(lihat.p); G.kamera.lookAt(lihat.t);
  const w = innerWidth, h = innerHeight * G.bagian | 0; G.kamera.setViewOffset(w, h, 0, h * G.geser, w, h);
  render.render(G.dunia.adegan, G.kamera);
}
requestAnimationFrame(putar);
