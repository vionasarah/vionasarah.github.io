// MESIN: alat dasar untuk menyusun benda 3D, menggerakkan kamera, dan mengatur waktu.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };

export const reduksi = matchMedia('(prefers-reduced-motion:reduce)').matches;
// Permukaan dari foto asli, disusun jadi delapan lapis: kayu, plester, batu, salju, genteng, batu jalan, kain, papan
const kecil = Math.min(screen.width, screen.height) < 600, N = kecil ? 512 : 1024, LAPIS = 8;
const kosong = () => { const t = new THREE.DataArrayTexture(new Uint8Array(4 * LAPIS).fill(128), 1, 1, LAPIS); t.needsUpdate = true; return t; };
const foto = { warna: { value: kosong() }, relief: { value: kosong() }, basah: { value: 0 } }; export { foto };
const gambar = async f => { const i = new Image(); i.src = 'foto/' + f + '.webp'; await i.decode(); return i; };
async function susun(f) {
  const i = await gambar(f), c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(N * N * 4 * LAPIS);
  for (let l = 0; l < LAPIS; l++) { x.setTransform(1, 0, 0, -1, 0, N); x.drawImage(i, 0, l * 1024, 1024, 1024, 0, 0, N, N); d.set(x.getImageData(0, 0, N, N).data, l * N * N * 4); }
  const t = new THREE.DataArrayTexture(d, N, N, LAPIS); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = kecil ? 4 : 8; t.needsUpdate = true; return t;
}
const matPadat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
// aLok = (u, v dalam meter, campuran salju/batu, jenis). Jenis: 0 cat polos, 1-8 = lapis foto + 1, 9 tanah luar, 10 kaca, 11 logam
matPadat.onBeforeCompile = s => {
  Object.assign(s.uniforms, { tWarna: foto.warna, tRelief: foto.relief, basah: foto.basah });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLok; varying vec4 vLok; varying vec3 vDun;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLok = aLok; vDun = (modelMatrix * vec4(position, 1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
  precision highp sampler2DArray; uniform sampler2DArray tWarna, tRelief; uniform float basah; varying vec4 vLok; varying vec3 vDun; vec2 miring = vec2(0.); vec2 uvF; float kasar = .8, metal = 0.;
  float ac(vec2 p) { p = fract(p * vec2(.1031, .11369)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x * 7.3); }
  float ds(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(ac(i), ac(i + vec2(1,0)), f.x), mix(ac(i + vec2(0,1)), ac(i + 1.), f.x), f.y); }
  float fb(vec2 p) { return ds(p) * .55 + ds(p * 2.13 + 3.) * .3 + ds(p * 4.7 + 7.) * .15; }
  vec3 foW(vec2 u, float l) { return pow(texture(tWarna, vec3(u, l)).rgb, vec3(2.2)) * 2.5; }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
  { float j = floor(vLok.w + .5); uvF = vLok.xy;
    if (j > .5 && j < 8.5) { float l = j - 1.; vec2 sk = j < 1.5 ? vec2(.55, .8) : j < 2.5 ? vec2(.36) : j < 3.5 ? vec2(.5) : j < 4.5 ? vec2(.4) : j < 5.5 ? vec2(.62) : j < 6.5 ? vec2(.78) : j < 7.5 ? vec2(1.8) : vec2(.6);
      uvF = vLok.xy * sk; vec3 w = foW(uvF, l); vec3 r = texture(tRelief, vec3(uvF, l)).rgb; miring = (r.xy * 2. - 1.) * (j == 2. ? 1.5 : j == 1. ? .8 : 1.15); kasar = r.z;
      if (j == 1.) w = mix(vec3(1.), w, .75); if (j == 2.) { w = mix(vec3(1.), w, .8); float b = fb(vDun.xz * .5 + vDun.y * .37); w *= .9 + .2 * b; w *= mix(vec3(.62, .58, .52), vec3(1.), smoothstep(-.1, 1.3 + b, vDun.y)); kasar = .93; }
      if (j == 5.) w *= .75 + .5 * fb(vDun.xz * .7 + vDun.y); if (j == 4.) { kasar = .62; w = mix(vec3(1.), w, .6); }
      diffuseColor.rgb *= w; }
    else if (j == 9.) { vec2 q = vDun.xz; float g = fb(q * .55), h = fb(q * 5.); uvF = q * .72; vec3 wb = foW(uvF, 5.), rb = texture(tRelief, vec3(uvF, 5.)).rgb; vec3 ws = foW(q * .33, 3.), rs = texture(tRelief, vec3(q * .33, 3.)).rgb;
      float lm = dot(wb, vec3(.33)); wb = mix(vec3(lm), wb, .35); float nat = 1. - smoothstep(.0, .5, length(rb.xy * 2. - 1.));
      vec3 btu = mix(vec3(.19, .185, .18), vec3(.33, .3, .27), fb(floor(uvF * 8.) * 3.7 + .5)) * wb * (.7 + .6 * fb(q * .9));
      float gen = smoothstep(.5, .72, fb(q * .42 + 11.)) * basah; btu *= mix(1., .5, gen);
      float m = smoothstep(.4, .56, vLok.z + (g - .5) * .9 + (h - .5) * .25 + (nat - .5) * .22);
      diffuseColor.rgb = mix(vec3(.8, .85, .92) * mix(vec3(1.), ws, .5), btu, m); miring = mix((rs.xy * 2. - 1.) * 1.1 + (vec2(ds(q * 9.), ds(q * 9. + 5.)) - .5) * .35, (rb.xy * 2. - 1.) * mix(1.25, .12, gen), m); kasar = mix(.66, mix(.62, .07, gen), m); }
    else if (j == 10.) { kasar = .06; metal = .35; miring = (vec2(ds(vDun.xy * 2.), ds(vDun.xy * 2. + 9.)) - .5) * .03; }
    else if (j == 11.) { kasar = .3; metal = .95; } else kasar = .55; }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kasar;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (vLok.w > .5) { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(uvF), s1 = dFdy(uvF); vec3 q1p = cross(q1, normal), q0p = cross(normal, q0); vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float dd = max(dot(T, T), dot(B, B)); float sc = dd == 0. ? 0. : inversesqrt(dd) * faceDirection; normal = normalize(T * sc * miring.x + B * sc * miring.y + normal); }`);
};
// Dahan cemara: foto dahan asli, disusun ribuan sekaligus
export const matDahan = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, alphaTest: .3, roughness: .85, color: '#a9c0a0' });
matDahan.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vD; float a3(vec3 p) { return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); } float d3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(a3(i),a3(i+vec3(1,0,0)),f.x),mix(a3(i+vec3(0,1,0)),a3(i+vec3(1,1,0)),f.x),f.y),mix(mix(a3(i+vec3(0,0,1)),a3(i+vec3(1,0,1)),f.x),mix(a3(i+vec3(0,1,1)),a3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
    .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n{ float s = smoothstep(.5, .72, d3(vD * 4.5) * 1.05) * (gl_FrontFacing ? 1. : .35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .96), s * .9); }'); };
export const langit = {};
export async function muatFoto() {
  const [w, r, c] = await Promise.all([susun('warna'), susun('relief'), gambar('cemara'), ...['awan', 'senja'].map(async n => {
    const t = new THREE.Texture(await gambar(n)); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    // Bola langit: separuh atas dari foto, di bawah cakrawala warna salju
    const bola = new THREE.Mesh(new THREE.SphereGeometry(85, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: t }, putar: { value: 0 }, kuat: { value: 1 }, bawah: { value: new THREE.Color('#8d8a88') } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}',
      fragmentShader: 'varying vec3 p;uniform sampler2D t;uniform float putar,kuat;uniform vec3 bawah;void main(){vec3 d=normalize(p);float a=atan(d.x,-d.z)/6.28318+.5+putar;float e=acos(clamp(d.y,-1.,1.))/3.14159*1024./532.;vec3 c=textureGrad(t,vec2(a,1.-min(e,.955)),vec2(.0008,0.),vec2(0.,.0015)).rgb;c=mix(c,bawah,smoothstep(.0,-.12,d.y));gl_FragColor=vec4(c*kuat,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    t.wrapS = THREE.RepeatWrapping; bola.renderOrder = -1; bola.frustumCulled = false; langit[n] = bola;
  })]);
  foto.warna.value = w; foto.relief.value = r; const t = new THREE.Texture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; matDahan.map = t; matDahan.needsUpdate = true;
}
export function pantulan(nama, putar) { // pantulan langit di kaca, genangan, dan logam
  const s = new THREE.Scene(), b = langit[nama].clone(); b.material = b.material.clone(); b.material.uniforms.putar.value = putar; b.material.uniforms.t.value = langit[nama].material.uniforms.t.value; b.material.toneMapped = false; s.add(b);
  const p = new THREE.PMREMGenerator(render), t = p.fromScene(s, 0, .1, 400).texture; p.dispose(); return t;
}
const hsl = {};
function jenis(c, o) { // tebak permukaan dari warnanya, kecuali ditentukan lewat o.j
  if (o.j !== undefined) return o.j; if (o.g) return 0; c.getHSL(hsl, THREE.SRGBColorSpace);
  if (hsl.l > .9 && hsl.h > .4) return 4; if (hsl.s < .13 && hsl.l > .3 && hsl.l < .74) return 3; if (hsl.h > .035 && hsl.h < .1 && hsl.s > .22 && hsl.l < .56) return 1; return 0;
}
const matNyala = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const cache = {};
const bentuk = (k, f) => cache[k] ||= f();

// Rakit: kumpulkan banyak bentuk kecil, lalu lebur jadi satu mesh supaya ringan di HP.
export class Rakit {
  constructor() { this.padat = []; this.nyala = []; this.m = new THREE.Matrix4(); }
  geo(g, warna, x = 0, y = 0, z = 0, o = {}) {
    g = g.index ? g.toNonIndexed() : g.clone(); g.computeBoundingBox(); const uk = g.boundingBox.getSize(new THREE.Vector3()).toArray(), as = [0, 1, 2].sort((a, b) => uk[b] - uk[a]), asli = g.attributes.position.array.slice();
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
    const L = new Float32Array(n * 4), J = (j => this.polos && (j === 3 || j === 4) ? 0 : j)(jenis(new THREE.Color(warna), o)), a0 = J === 1 ? Math.random() * 9 : 0, b0 = J === 1 ? Math.random() * 9 : 0;
    for (let i = 0; i < n; i += 3) { // tempelkan foto dari sisi yang paling menghadap
      const P = [0, 1, 2].map(j => [0, 1, 2].map(m => asli[(i + j) * 3 + m] * s[m])), e1 = P[1].map((v, m) => v - P[0][m]), e2 = P[2].map((v, m) => v - P[0][m]), nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]].map(Math.abs);
      const m = nn[0] > nn[1] && nn[0] > nn[2] ? 0 : nn[1] > nn[2] ? 1 : 2; let [U, V] = m === 0 ? [2, 1] : m === 1 ? [0, 2] : [0, 1]; if ((J === 1 || J === 8) && uk[V] * s[V] > uk[U] * s[U]) [U, V] = [V, U]; if (J === 5) [U, V] = [2, 0];
      if (o.bulat && m !== 1) { let w0; for (let j = 0; j < 3; j++) { const q = (i + j) * 4, p = P[j]; let w = Math.atan2(asli[(i + j) * 3], asli[(i + j) * 3 + 2]); if (Math.hypot(p[0], p[2]) < .01) w = w0 ?? Math.atan2(P[1][0] + P[2][0], P[1][2] + P[2][2]); w0 ??= w; if (w - w0 > 3.2) w -= 6.2832; if (w - w0 < -3.2) w += 6.2832; L[q] = w * o.bulat; L[q + 1] = p[1]; L[q + 3] = J; } continue; }
      for (let j = 0; j < 3; j++) { const q = (i + j) * 4; L[q] = P[j][U] + a0; L[q + 1] = P[j][V] * (J === 5 ? -(o.sisi || 1) : 1) + b0; L[q + 3] = J; }
    }
    g.setAttribute('aLok', new THREE.BufferAttribute(L, 4));
    (o.g ? this.nyala : this.padat).push(g);
    return this;
  }
  kotak(w, h, d, c, x, y, z, o) { const k = Math.min(w, h, d), b = o?.b ?? Math.min(.05, k * .28); return this.geo(k > .035 && !o?.g ? new RoundedBoxGeometry(w, h, d, o?.b ? 4 : 1, b) : new THREE.BoxGeometry(w, h, d), c, x, y, z, o); }
  tabung(a, b, h, c, x, y, z, o = {}) { return this.geo(new THREE.CylinderGeometry(a, b, h, o.n === 4 ? 4 : Math.max(o.n || 26, 14)), c, x, y, z, Math.max(a, b) > .4 && o.n !== 4 ? { bulat: Math.max(a, b), ...o } : o); }
  bola(r, c, x, y, z, o = {}) { return this.geo(new THREE.SphereGeometry(r, Math.max(o.n || 24, 12), Math.max(o.n || 24, 12) * .7 | 0), c, x, y, z, o); }
  batu(r, c, x, y, z, o = {}) { // gumpalan halus yang tidak rata
    const g = new THREE.SphereGeometry(r, 18, 13), p = g.attributes.position, a = x * 3.1 + z * 1.7; for (let i = 0; i < p.count; i++) { const X = p.getX(i) / r, Y = p.getY(i) / r, Z = p.getZ(i) / r, k = 1 + .13 * Math.sin(X * 3.1 + a) * Math.cos(Z * 3.7 + a) + .09 * Math.sin(Y * 5.3 + X * 4 + a * 2); p.setXYZ(i, X * r * k, Y * r * k * (o.n ? 1 : .72), Z * r * k); } g.computeVertexNormals();
    return this.geo(g, c, x, y, z, o); }
  cincin(r, t, c, x, y, z, o = {}) { return this.geo(new THREE.TorusGeometry(r, t, 12, Math.max(o.n || 30, 24), o.arc || 6.2832), c, x, y, z, o); }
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
export { matPadat };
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
render.toneMapping = THREE.ACESFilmicToneMapping; render.toneMappingExposure = .88;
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
