// Step 1: the whole journey in plain clay shapes. Followed material is golden, machinery is grey.
import * as THREE from 'three';
import { clamp, lerp, ramp, step, hash, carry, cameraAt, air, choice, pull, millAngle, poured, pouredOut, cutter, fry, MILL, POUR, CUT, PULL } from './timeline.js';

const TAU = Math.PI * 2, spow = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
const C = { steel: 0xa8a29a, dark: 0x857e76, pale: 0xcfc8bc, wall: 0xcfc6b8, floor: 0xb9afa1, wheat: 0xd2a75a, field: 0xc3a673, flour: 0xf3ecdd, touch: 0xc79a4b };
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
export const LIFT = 1.1, SHEET_Y = 1.05, ATELIER = [50, 1.76, 0];

export const COATS = { ganache: 0x4a2c20, strawberry: 0xc0606a, matcha: 0x8a9a5b, vanilla: 0xf0e3c4 }, CRUMBS = { pistachio: 0x93a35a, almond: 0xe2c796 };
export const TOPPINGS = [['ganache', 'Chocolate ganache'], ['strawberry', 'Strawberry glaze'], ['matcha', 'Matcha cream'], ['vanilla', 'Vanilla cream'], ['pistachio', 'Pistachio crumble'], ['almond', 'Almond flakes']];

export function buildWorld(scene, { portrait, small }) {
  const clay = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: 0, ...o });
  const mats = {}, mat = c => mats[c] ??= clay(c);
  const add = (geo, color, x = 0, y = 0, z = 0, parent = scene, cast = true) => { const m = new THREE.Mesh(geo, color.isMaterial ? color : mat(color)); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m };
  const box = (w, h, d, ...r) => add(new THREE.BoxGeometry(w, h, d), ...r);
  const cyl = (a, b, h, ...r) => add(new THREE.CylinderGeometry(a, b, h, 28), ...r);
  const group = (x = 0, y = 0, z = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g };
  const many = (geo, color, n, parent = scene) => { const m = new THREE.InstancedMesh(geo, color.isMaterial ? color : mat(color), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m };
  const put = (mesh, i, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => mesh.setMatrixAt(i, m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(rx, ry, rz)), s3.set(sx, sy, sz)));

  // ---- light
  const sky = new THREE.HemisphereLight(0xfff8ea, 0x9a8a76, 1.5), sun = new THREE.DirectionalLight(0xfff0d8, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 34 }); scene.add(sky, sun, sun.target);
  scene.fog = new THREE.Fog(0xffffff, 5, 13); scene.background = new THREE.Color();

  // ======== donuts: one deforming quarter, used four times
  const PH = 16, TH = 40;
  function quarterGeo(from = 0, to = TAU, caps = true) {
    const g = new THREE.BufferGeometry(), n = (PH + 1) * (TH + 1), cn = caps ? 2 * (TH + 2) : 0;
    const pos = new Float32Array((n + cn) * 3), nor = new Float32Array((n + cn) * 3), col = new Float32Array((n + cn) * 3).fill(1), idx = [];
    for (let i = 0; i < PH; i++) for (let j = 0; j < TH; j++) { const a = i * (TH + 1) + j, b = a + TH + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
    if (caps) for (let k = 0; k < 2; k++) { const c = n + k * (TH + 2); for (let j = 0; j < TH; j++) k ? idx.push(c, c + 2 + j, c + 1 + j) : idx.push(c, c + 1 + j, c + 2 + j) }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); g.userData = { from, to, caps, key: '', skin: PH * TH * 6 }; return g;
  }
  /** Ro outer, Ri inner, h half height, e corner softness (small is square, 1 is round), span shortens the arc for glaze. */
  function shapeQuarter(g, { Ro, Ri, h, e, grow = 0, span = 1, drip = 0 }, paint) {
    const { from, to, caps } = g.userData, P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color, R = (Ro + Ri) / 2, r = (Ro - Ri) / 2 + grow, H = h + grow;
    const mid = (from + to) / 2, c3 = [1, 1, 1];
    for (let i = 0; i <= PH; i++) {
      const p = i / PH * Math.PI / 2, d = drip * (.5 + .5 * Math.sin(p * 4) * Math.sin(p * 8 + 1));
      for (let j = 0; j <= TH; j++) {
        const t = mid + (j / TH - .5) * ((to - from) * span + 2 * d * span), c = Math.cos(t), s = Math.sin(t), edge = grow && (j === 0 || j === TH) ? -grow * 1.4 : 0;
        const x = R + (r + edge) * spow(c, e), y = (H + edge) * spow(s, e), k = i * (TH + 1) + j; let nx = spow(c, 2 - e) / r, ny = spow(s, 2 - e) / H; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
        P.setXYZ(k, x * Math.cos(p), y, -x * Math.sin(p)); N.setXYZ(k, nx * Math.cos(p), ny, -nx * Math.sin(p));
        if (paint) { paint(s, c3); K.setXYZ(k, ...c3) }
      }
    }
    if (caps) for (let q = 0; q < 2; q++) {
      const p = q * Math.PI / 2, c0 = (PH + 1) * (TH + 1) + q * (TH + 2), n = [q ? -Math.sin(p) : 0, 0, q ? -Math.cos(p) : 1];
      for (let j = -1; j <= TH; j++) { const t = from + Math.max(0, j) / TH * (to - from), x = j < 0 ? R : R + r * spow(Math.cos(t), e), y = j < 0 ? 0 : H * spow(Math.sin(t), e), k = c0 + j + 1; P.setXYZ(k, x * Math.cos(p), y, -x * Math.sin(p)); N.setXYZ(k, ...n); K.setXYZ(k, .97, .88, .7) }
    }
    P.needsUpdate = N.needsUpdate = K.needsUpdate = true;
  }
  const bake = [[0, 0xf0ddb8], [.45, 0xe6bd78], [1, 0xc08345], [1.6, 0x5c3820]].map(([t, h]) => [t, new THREE.Color(h).toArray()]);
  const baked = (a, out) => { let i = 0; while (i < bake.length - 2 && bake[i + 1][0] < a) i++; const t = clamp((a - bake[i][0]) / (bake[i + 1][0] - bake[i][0])); for (let k = 0; k < 3; k++) out[k] = lerp(bake[i][1][k], bake[i + 1][1][k], t); return out };
  const DONE = { Ro: .95, Ri: .24, h: .33, e: 1 }, COAT = [-.12, Math.PI + .12];
  const donutMat = clay(0xffffff, { vertexColors: true, side: THREE.DoubleSide });
  const crumbGeo = { pistachio: new THREE.BoxGeometry(.05, .035, .04), almond: new THREE.SphereGeometry(.085, 10, 6) };
  const surface = (sec, i, seed, lift) => { // a resting place on the top of quarter `sec`
    const p = .1 + hash(i * 3.1 + seed) * (Math.PI / 2 - .2), t = .5 + hash(i * 5.7 + seed) * (Math.PI - 1), R = .595, r = .355 + lift, x = R + r * Math.cos(t);
    return [x * Math.cos(p), (.33 + lift) * Math.sin(t), -x * Math.sin(p), t - Math.PI / 2, p];
  };
  const CRN = { pistachio: 70, almond: 20 };

  // the opening donut, waiting in the haze
  const opening = group(0, 40, 0), oq = quarterGeo(), og = quarterGeo(...COAT, false);
  oq.setDrawRange(0, oq.userData.skin); shapeQuarter(oq, DONE, (s, c) => { const b = 1 - Math.exp(-s * s * 60) * .75; baked(b, c) }); shapeQuarter(og, { ...DONE, grow: .025, drip: .3 });
  for (let i = 0; i < 4; i++) { const g = group(0, 0, 0, opening); g.rotation.y = i * Math.PI / 2; add(oq, donutMat, 0, 0, 0, g); add(og, 0xb79a7c, 0, 0, 0, g) }
  { const c = many(crumbGeo.pistachio, CRUMBS.pistachio, 150, opening); for (let i = 0; i < 150; i++) { const [x, y, z] = surface(0, i, 9, .03), a = 2.6 + (i % 5) * .22; put(c, i, x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a), .7 + hash(i) * .8, undefined, undefined, i, i * 2, i * 3) } }
  const shade = new THREE.ShadowMaterial({ opacity: .28, color: 0x5a3d26 }), floorShade = y => { const m = add(new THREE.CircleGeometry(9, 40), shade, 0, y, 0, scene, false); m.rotation.x = -Math.PI / 2; return m }; floorShade(39.67);

  // ======== the field
  const field = group(), indoors = group();
  { const soil = add(new THREE.CircleGeometry(70, 48), 0xb59a6d, -30, -.02, 0, field, false); soil.rotation.x = -Math.PI / 2 }
  const plantH = 2.7, EAR0 = 3.45;
  {
    const spots = [], cams = []; for (let u = 9.5; u <= 23; u += .5) { const c = cameraAt(u, portrait), a = carry(u); cams.push([...c.pos, ...a]) }
    const N = small ? 1500 : 2600;
    for (let i = 0; spots.length < N && i < 9000; i++) {
      const x = -26 + hash(i) * 34, z = -26 + hash(i + .37) * 38; if (Math.hypot(x, z) < .55) continue;
      let ok = true; for (const [a, b, c, d, e, f] of cams) { const t = clamp(((x - a) * (d - a) + (z - c) * (f - c)) / ((d - a) ** 2 + (f - c) ** 2 || 1), 0, .93), y = lerp(b, e, t); if (y < 4.9 && Math.hypot(x - lerp(a, d, t), z - lerp(c, f, t)) < .3 + .75 * (1 - t)) { ok = false; break } }
      if (ok) spots.push([x, z, hash(i + .71)]);
    }
    const stalk = many(new THREE.CylinderGeometry(.018, .03, 1, 5), C.field, spots.length, field), ear = many(new THREE.CapsuleGeometry(.1, .9, 3, 7), 0xcaa55f, spots.length, field), awn = many(new THREE.ConeGeometry(.2, .9, 6, 1, true), clay(0xd8bd85, { side: THREE.DoubleSide, transparent: true, opacity: .5 }), spots.length, field);
    stalk.castShadow = ear.castShadow = awn.castShadow = !small; awn.castShadow = false;
    spots.forEach(([x, z, h], i) => { const H = 2.15 + h * .75, a = (h - .5) * .22, b = (hash(i + 4.4) - .5) * .2; put(stalk, i, x, H / 2, z, 1, H, 1, a * .4, 0, b * .4); put(ear, i, x - b * .5, H + .5, z + a * .5, 1, 1, 1, a, 0, b); put(awn, i, x - b * 1.1, H + 1.25, z + a * 1.1, 1, -1, 1, a, 0, b) });
  }
  const stem = group(0, 0, 0, field), stemRod = add(new THREE.CylinderGeometry(.026, .038, 1, 8).translate(0, .5, 0), C.wheat, 0, 0, 0, stem);
  for (const [h, r] of [[.9, 1], [1.6, -1]]) { const l = add(new THREE.ConeGeometry(.07, 1.3, 5), C.field, r * .28, h + .4, 0, stem); l.rotation.z = -r * .5; l.scale.z = .25 }

  // ======== the ear: core, husks that open, grains that leave
  const G = 48, ear = group(); add(new THREE.CylinderGeometry(.03, .03, 1.75, 8), C.wheat, 0, -.12, 0, ear);
  const husks = many(new THREE.SphereGeometry(1, 10, 8), 0xdcbf80, G, ear), awns = many(new THREE.CylinderGeometry(.003, .009, 1, 4).translate(0, .5, 0), 0xe0c78f, G, ear), grains = many(new THREE.SphereGeometry(1, 12, 9), C.wheat, G);
  const seat = i => { const row = Math.floor(i / 4), a = (i % 4) * Math.PI / 2 + row * Math.PI / 4; return [Math.cos(a) * .13, (row / 11 - .5) * 1.35, Math.sin(a) * .13, a] };
  const slot = j => { const f = clamp(j / G, -.2, 1), r = .1 + .62 * Math.max(0, f) * Math.sqrt(hash(Math.floor(j) * 0 + 3) + .3); return [16 + Math.cos(j * 2.4) * r, 4.92 + f * .85, Math.sin(j * 2.4) * r] };
  // overhead line that carries it into the mill
  const line = []; for (let u = 19; u <= 26; u += .5) { const c = carry(u); line.push(new THREE.Vector3(c[0], c[1] + 1.05, c[2])) } line.unshift(new THREE.Vector3(-2.4, 5.6, -.2)); line.push(new THREE.Vector3(20, 10.4, -1.5), new THREE.Vector3(24, 11.2, -3));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 90, .025, 6), C.dark); cyl(.07, .09, 5.7, C.dark, -2.4, 2.85, -.2);
  const clip = group(); box(.1, .3, .1, C.dark, 0, .14, 0, clip); const jaw = [-1, 1].map(s => box(.05, .3, .12, C.dark, s * .08, -.12, 0, clip));

  // ======== the building
  { const f = box(60, .1, 34, C.floor, 39.5, -.05, 4, indoors, false); f.receiveShadow = true }
  box(60, 13, .3, C.wall, 39.5, 6.5, -6.5, indoors, false);
  box(.4, 13, 4, C.wall, 9.7, 6.5, -5.2, indoors); box(.4, 3.4, 16, C.wall, 9.7, 11.4, 5, indoors); box(.4, 13, 3, C.wall, 9.7, 6.5, 13, indoors);
  for (let x = 13; x < 48; x += 5.5) { box(2.2, 3.4, .12, 0xe9dfcc, x + 2.4, 6.6, -6.3, indoors, false); box(.35, 13, .35, C.dark, x, 6.5, -6, indoors) }

  // ======== the mill
  const mill = group(16, 0, 0);
  add(new THREE.LatheGeometry([[.34, 0], [.42, .15], [1.25, 1.25], [1.3, 1.55]].map(p => new THREE.Vector2(...p)), 40, .95, TAU - 1.9), clay(C.steel, { side: THREE.DoubleSide }), 0, 4.78, 0, mill);
  add(new THREE.TorusGeometry(1.3, .035, 8, 48), C.dark, 0, 6.33, 0, mill).rotation.x = Math.PI / 2;
  for (const z of [-.95, .95]) { box(2.5, .22, .14, C.dark, 0, 4.72, z, mill).visible = z < 0; box(2.7, .2, .14, C.dark, 0, 3.55, z, mill); for (const x of [-1.25, 1.25]) box(.16, z < 0 ? 4.8 : 3.6, .16, C.dark, x, z < 0 ? 2.4 : 1.8, z, mill) }
  for (const x of [-1.22, 1.22]) for (const z of [-1, 1]) { const s = box(.09, 1.7, .09, C.dark, x, 5.5, z * .7, mill); s.scale.y = 1.05 }
  const rollers = [-1, 1].map(s => { const g = group(s * .53, 4.2, 0, mill); cyl(.48, .48, 1.6, C.steel, 0, 0, 0, g).rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = box(.05, .05, 1.62, i ? C.dark : C.touch, Math.cos(a) * .48, Math.sin(a) * .48, 0, g); b.rotation.z = a } return g });
  const wheel = group(portrait ? 16.3 : 18.1, portrait ? 2.6 : 4.2, 1.35), wheelR = .68; add(new THREE.TorusGeometry(wheelR, .055, 10, 48), C.touch, 0, 0, 0, wheel); for (let i = 0; i < 3; i++) { const b = box(wheelR * 2, .06, .05, C.dark, 0, 0, 0, wheel); b.rotation.z = i * Math.PI / 3 } { const k = cyl(.07, .07, .3, C.touch, 0, wheelR, .17, wheel); k.rotation.x = Math.PI / 2 }
  { const len = portrait ? 1.6 : 2.3, ax = cyl(.05, .05, len, C.dark, wheel.position.x, wheel.position.y, 1.35 - len / 2); ax.rotation.x = Math.PI / 2; box(Math.abs(wheel.position.x - 16.5), .1, .1, C.dark, (wheel.position.x + 16.5) / 2, wheel.position.y, -.95); if (portrait) box(.09, 1.7, .05, C.dark, 16.3, 3.4, -1.05) }
  // the chute into the bowl
  { const g = group(18.75, 2.83, 0); g.rotation.z = -Math.atan2(.75, 5.2); box(5.4, .06, 1, C.steel, 0, 0, 0, g); for (const z of [-.5, .5]) box(5.4, .2, .05, C.steel, 0, .1, z, g); box(.08, 2.1, .08, C.dark, -.2, -1.2, -.45, g); box(.08, 2.1, .08, C.dark, -.2, -1.2, .45, g) }
  const heap = add(new THREE.SphereGeometry(1, 28, 10, 0, TAU, 0, Math.PI / 2), C.flour, 16.35, 3.2, 0);
  const DUST = small ? 420 : 800, dust = many(new THREE.IcosahedronGeometry(1, 0), C.flour, DUST); dust.castShadow = false;

  // ======== bench, bowl, ingredients
  box(10.4, .18, 6, C.pale, 25.4, .86, 0); for (const x of [20.6, 30.2]) for (const z of [-2.7, 2.7]) box(.2, .8, .2, C.dark, x, .4, z);
  add(new THREE.LatheGeometry([[0, .02], [.55, .02], [.6, .1], [.95, .35], [1.18, .8], [1.25, 1.36], [1.31, 1.38], [1.31, 1.34], [1.24, .78], [1, .3], [.62, .04], [.62, 0], [0, 0]].map(p => new THREE.Vector2(...p)), 56), clay(C.steel, { side: THREE.DoubleSide }), 22, .95, 0);
  const homes = portrait ? [[-1.15, -1.95], [0, -2.3], [1.15, -1.95], [-.95, 1.95], [.95, 1.95]] : [[1.3, -1.95], [2.25, -1.1], [2.6, .1], [2.25, 1.25], [1.35, 2.0]];
  const bitOf = [[26, .055, 0xfbf7ee], [3, .17, 0xe0a63c], [4, .13, 0xecd58c], [70, .028, 0xffffff], [44, .024, 0xa98a5c]];
  const NAMES = ['Milk', 'Eggs', 'Butter', 'Sugar', 'Yeast'];
  const jars = homes.map(([x, z], k) => {
    const g = group(22 + x, .95, z), t = group(0, 0, 0, g), two = clay([C.pale, C.steel, C.pale, C.steel, C.pale][k], { side: THREE.DoubleSide }), H = [.8, .3, .16, .5, .42][k], R = [.26, .36, .4, .27, .2][k];
    add(new THREE.CylinderGeometry(R, R * .82, H, 28, 1, true), two, 0, H / 2, 0, t); add(new THREE.CylinderGeometry(R * .82, R * .82, .03, 28), two, 0, .015, 0, t);
    if (k === 0 || k === 3) { const h = add(new THREE.TorusGeometry(H * .25, .03, 8, 20), two, -R, H * .5, 0, t); }
    const fill = k === 1 || k === 2 ? null : add(new THREE.CylinderGeometry(R * .82, R * .78, 1, 24), bitOf[k][2], 0, 0, 0, t); if (fill) fill.geometry.translate(0, .5, 0), fill.position.y = .03;
    const geo = k === 2 ? new THREE.BoxGeometry(1.6, 1.3, 1.6) : new THREE.SphereGeometry(1, k === 1 ? 16 : 7, k === 1 ? 12 : 5);
    return { g, t, H, R, fill, bits: many(geo, bitOf[k][2], bitOf[k][0]), n: bitOf[k][0], size: bitOf[k][1], at: [22 + x, .95, z], dir: Math.atan2(z, -x), hand: new THREE.Vector3(), name: NAMES[k] };
  });
  const milk = add(new THREE.CylinderGeometry(1, 1, .02, 48), 0xfbf7ee, 22, 1.3, 0, scene, false);

  // ---- dough: one surface from flour heap to rolled sheet
  const DU = small ? 48 : 72, DV = small ? 26 : 38, doughGeo = new THREE.BufferGeometry(), doughMat = clay(0xffffff), dough = add(doughGeo, doughMat);
  {
    const idx = []; doughGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DU * (DV + 1) * 3), 3));
    for (let j = 0; j < DV; j++) for (let i = 0; i < DU; i++) { const a = j * DU + i, b = j * DU + (i + 1) % DU; idx.push(a, b, a + DU, b, b + DU, a + DU) } doughGeo.setIndex(idx); doughGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
  }
  let doughKey = '';
  function shapeDough(a, b, e, lump) {
    const key = [a, b, e, lump].map(x => x.toFixed(4)).join(); if (key === doughKey) return; doughKey = key;
    const P = doughGeo.attributes.position; let k = 0;
    for (let j = 0; j <= DV; j++) { const t = Math.PI / 2 - j / DV * Math.PI, c = j && j < DV ? Math.pow(Math.max(0, Math.cos(t)), e) : 0, s = spow(Math.sin(t), e); for (let i = 0; i < DU; i++) { const p = i / DU * TAU, x = Math.cos(p) * c, z = Math.sin(p) * c, n = 1 + lump * (Math.sin(x * 7 + s * 5) * Math.sin(z * 8 - s * 3) + .6 * Math.sin(x * 15 + 2) * Math.sin(z * 13 + s * 11)); P.setXYZ(k++, x * a * n, s * b * n, z * a * n) } }
    P.needsUpdate = true; doughGeo.computeVertexNormals(); const N = doughGeo.attributes.normal, flat = clamp((1 - e) * 1.6); k = 0; // as it flattens, exact normals keep the top level and the rim crisp
    if (flat > 0) for (let j = 0; j <= DV; j++) { const t = Math.PI / 2 - j / DV * Math.PI, r = Math.pow(Math.max(0, Math.cos(t)), 2 - e) / a, y = spow(Math.sin(t), 2 - e) / b, l = Math.hypot(r, y); for (let i = 0; i < DU; i++, k++) { const p = i / DU * TAU; N.setXYZ(k, lerp(N.getX(k), Math.cos(p) * r / l, flat), lerp(N.getY(k), y / l, flat), lerp(N.getZ(k), Math.sin(p) * r / l, flat)) } } N.needsUpdate = true;
  }
  // the mixer rides a rail, so the same hook that kneads the dough lifts it to the bench
  box(16, .14, .3, C.dark, 26, 5.9, 0); for (const x of [18.6, 33.4]) box(.2, 5.9, .2, C.dark, x, 2.95, -1.6).visible = x > 20; for (const x of [20, 33]) box(.14, .14, 1.8, C.dark, x, 5.9, -.8);
  const mixer = group(22, 0, 0), head = group(0, 0, 0, mixer), hook = group(0, 0, 0, head); box(.7, .3, .6, C.steel, 0, 5.72, 0, mixer); cyl(.07, .07, 3, C.steel, 0, 1.9, 0, head); cyl(.3, .34, .4, C.steel, 0, .8, 0, head);
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .6, 0], [.05, .3, 0], [.38, .05, .05], [.34, -.3, .12], [-.05, -.42, .05], [-.25, -.25, -.05]].map(p => new THREE.Vector3(...p))), 40, .065, 10), C.steel, 0, 0, 0, hook);
  const pin = group(28, 0, 0); { const r = cyl(.17, .17, 2.5, C.steel, 0, 0, 0, pin); r.rotation.x = Math.PI / 2; for (const z of [-1.5, 1.5]) cyl(.06, .06, .5, C.dark, 0, 0, z, pin).rotation.x = Math.PI / 2; box(.03, .03, 2.4, C.dark, 0, .17, 0, pin) }

  // ---- sheet with its hole, and the round left behind
  const SHEET = 1.55, sheet = add(new THREE.BufferGeometry(), 0xf0ddb8, 28, .95, 0), plug = add(new THREE.CylinderGeometry(.2, .2, .2, 28), 0xf0ddb8, 28, SHEET_Y, 0), whole = add(new THREE.CylinderGeometry(SHEET, SHEET, .2, 72), 0xf0ddb8, 28, SHEET_Y, 0); let holeKey = '';
  function cutSheet() {
    const key = choice.cut.join(); if (key === holeKey) return; holeKey = key; sheet.geometry.dispose();
    const s = new THREE.Shape(); s.absarc(0, 0, SHEET, 0, TAU); const h = new THREE.Path(); h.absarc(choice.cut[0], -choice.cut[1], .62, 0, TAU, true); s.holes.push(h);
    sheet.geometry = new THREE.ExtrudeGeometry(s, { depth: .2, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2);
  }
  const cut = group(28, 0, 0), touchMat = clay(C.touch, { side: THREE.DoubleSide });
  for (const [r, h] of [[.645, .5], [.2, .5]]) add(new THREE.CylinderGeometry(r, r, h, 48, 1, true), touchMat, 0, .1, 0, cut); add(new THREE.TorusGeometry(.645, .025, 8, 48), touchMat, 0, .35, 0, cut).rotation.x = Math.PI / 2; box(1.29, .05, .12, C.touch, 0, .36, 0, cut); cyl(.05, .05, .45, C.dark, 0, .6, 0, cut); add(new THREE.SphereGeometry(.12, 16, 12), C.dark, 0, .85, 0, cut);

  // ======== belt, fryer, curtain
  const belt = (x0, x1, y) => { box(x1 - x0, .1, 1.7, C.dark, (x0 + x1) / 2, y - .05, 0); for (const z of [-.95, .95]) box(x1 - x0, .16, .08, C.steel, (x0 + x1) / 2, y - .02, z); for (let x = x0 + .3; x < x1; x += 1.8) for (const z of [-.8, .8]) box(.1, y, .1, C.dark, x, y / 2, z); const n = Math.floor((x1 - x0) / .42), slats = many(new THREE.BoxGeometry(.05, .02, 1.66), C.steel, n); slats.castShadow = false; return { slats, n, x0, y } };
  const belts = [belt(30.8, 34.9, 1.47), belt(41, 47.4, 1.47)];
  const slope = (x0, y0, x1, y1) => { const g = group((x0 + x1) / 2, (y0 + y1) / 2, 0), l = Math.hypot(x1 - x0, y1 - y0); g.rotation.z = Math.atan2(y1 - y0, x1 - x0); for (let i = -4; i <= 4; i++) box(l, .03, .03, C.steel, 0, -.02, i * .19, g) }; slope(34.9, 1.45, 35.9, 1.1); slope(38.1, .98, 40.95, 1.6);
  { const T = 35.4, W = 3.3; box(W, .1, 2.8, C.steel, T + W / 2, .4, 0); for (const z of [-1.4, 1.4]) box(W, .95, .08, C.steel, T + W / 2, .85, z); for (const x of [T, T + W]) box(.08, x === T ? .7 : .55, 2.8, C.steel, x, .7, 0); const o = box(W - .1, .72, 2.72, clay(0xb98a45, { transparent: true, opacity: .62, roughness: .3 }), T + W / 2, .8, 0, scene, false); o.renderOrder = 2 }
  const bub = many(new THREE.SphereGeometry(1, 8, 6), 0xf1dcae, 60); bub.castShadow = false;
  box(.9, .5, 2.3, C.steel, 44, 3.45, 0); box(.12, 3.4, .12, C.dark, 44, 1.7, -1.35); box(.12, .12, .5, C.dark, 44, 3.35, -1.2); box(1.6, .3, 2, C.steel, 44, .5, 0);
  const pour = box(.05, 2.5, 1.9, clay(0xf6ecd6, { transparent: true, opacity: .72, roughness: .3 }), 44, 1.95, 0, scene, false); pour.renderOrder = 3;

  // ======== the donut being made
  const donut = group(), spin = group(0, 0, 0, donut), rawGeo = quarterGeo(), baseGeo = quarterGeo(...COAT, false);
  shapeQuarter(baseGeo, { ...DONE, grow: .02, drip: .25 });
  const glazeMat = clay(0xf4e8cf, { roughness: .3, clippingPlanes: [new THREE.Plane(new THREE.Vector3(1, 0, 0), -44)] });
  const quarters = [0, 1, 2, 3].map(i => {
    const g = group(0, 0, 0, spin); g.rotation.y = i * Math.PI / 2; const flip = group(0, 0, 0, g), body = add(rawGeo, donutMat, 0, 0, 0, flip), glaze = add(baseGeo, glazeMat, 0, 0, 0, g);
    const layers = [0, 1].map(k => { const m = add(quarterGeo(...COAT, false), clay(0xffffff, { roughness: .35 }), 0, 0, 0, g); m.visible = false; return m });
    const crumbs = Object.fromEntries(Object.keys(CRUMBS).map(k => { const c = many(crumbGeo[k], CRUMBS[k], CRN[k], g); c.visible = false; return [k, c] }));
    return { g, flip, body, glaze, layers, crumbs, coat: null, under: null, coatT: 1, crumbT: { pistachio: -1, almond: -1 }, lift: 0 };
  });
  const flipper = group(0, 0, 0, scene); let rawKey = '';
  // ---- the table it comes to rest on, and the six dishes
  const tableMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), table = add(new THREE.CylinderGeometry(3.1, 3.1, .08, 72), tableMat, 50, 1.385, 0, scene, false); table.receiveShadow = false; if (portrait) table.scale.z = 1.9;
  { const m = add(new THREE.CircleGeometry(3.1, 72), shade, 50, 1.428, 0, scene, false); m.rotation.x = -Math.PI / 2; if (portrait) m.scale.y = 1.9 }
  const dishAt = portrait ? [[-.88, 1.62], [0, 1.62], [.88, 1.62], [-.88, 2.78], [0, 2.78], [.88, 2.78]] : [[-1.9, -1.25], [-2.15, 0], [-2.0, 1.2], [1.9, -1.25], [2.15, 0], [2.0, 1.2]];
  const pileOf = (id, parent, s) => { const g = group(0, 0, 0, parent), col = COATS[id] ?? CRUMBS[id]; if (COATS[id]) { const b = add(new THREE.SphereGeometry(.24 * s, 24, 14), clay(col, { roughness: .35 }), 0, 0, 0, g); b.scale.y = .55 } else for (let i = 0; i < 26; i++) { const m = add(crumbGeo[id], col, (hash(i) - .5) * .34 * s, hash(i + .3) * .1 * s, (hash(i + .6) - .5) * .34 * s, g); m.rotation.set(i, i * 2, i * 3); if (id === 'almond') m.scale.y = .2 } return g };
  const dishes = TOPPINGS.map(([id], i) => { const g = group(50 + dishAt[i][0], 1.43, dishAt[i][1]); add(new THREE.CylinderGeometry(.33, .24, .16, 32, 1, true), clay(C.pale, { side: THREE.DoubleSide }), 0, .08, 0, g); cyl(.24, .24, .02, C.pale, 0, .01, 0, g); pileOf(id, g, 1).position.y = .13; return g });
  const held = TOPPINGS.map(([id]) => { const g = pileOf(id, scene, .85); g.visible = false; return g });

  const shapes = u => { // ring to donut
    const a = step(u, 77.6, 82), b = step(u, 83.4, 90); return { Ro: lerp(lerp(.62, .78, a), .95, b), Ri: lerp(lerp(.2, .22, a), .24, b), h: lerp(lerp(.1, .19, a), .33, b), e: lerp(lerp(.12, .7, a), 1, b) };
  };
  const studio = { open: 0, yaw: 0, over: -1, hold: -1, hand: new THREE.Vector3(), done: false }, handPull = new THREE.Vector3();
  const tmp = new THREE.Color(), tmp2 = new THREE.Color(), rgb = [1, 1, 1];

  function update(u, time) {
    const c = carry(u), A = air(u);
    scene.fog.color.setRGB(A[0], A[1], A[2], THREE.SRGBColorSpace); scene.background.copy(scene.fog.color); tableMat.color.copy(scene.fog.color); const clear = studio.open * step(u, 98.2, 99.4) * 3; scene.fog.near = A[3] + clear; scene.fog.far = A[4] + clear;
    sun.intensity = lerp(1.7, 2.3, A[5]); sky.intensity = lerp(2.75, 2.2, A[5]); sun.target.position.set(c[0], c[1] - .5, c[2]); sun.position.set(c[0] - 7, c[1] + 13, c[2] + 6);
    opening.visible = u < 9; field.visible = u < 27 && u > 3; indoors.visible = u > 4.5;

    // the ear and its plant
    const P = pull(u), off = step(u, 27.8, 31.5), ex = u < 19 ? 0 : u < 26 ? c[0] : lerp(16, 20, off), ey = u < 19 ? EAR0 + P.lift : u < 26 ? c[1] : lerp(8, 9.35, off), ez = lerp(0, -1.5, off);
    ear.position.set(ex + handPull.x, ey + handPull.y, ez + handPull.z); ear.visible = u > 3 && u < 34; const tilt = -.18 * step(u, 19, 21) * (1 - step(u, 24, 26)); ear.rotation.z = tilt - handPull.x * .35;
    const strain = P.held ? P.lift : 0, wob = P.held ? 0 : Math.sin(P.since * 22) * Math.exp(-P.since * 5) * .16; stemRod.scale.y = plantH + strain + (P.held ? handPull.y : 0); stem.rotation.z = P.held ? -Math.atan2(handPull.x, plantH) : wob; stemRod.scale.x = stemRod.scale.z = 1 - strain * .8;
    const open = step(u, 20, 25), rel = i => 26 + hash(i + .13) * 1.6;
    for (let i = 0; i < G; i++) {
      const [x, y, z, a] = seat(i), o = open * .75, hx = Math.cos(a), hz = Math.sin(a);
      put(husks, i, x + hx * (.05 + o * .13), y, z + hz * (.05 + o * .13), .045, .14, .07, hz * (.25 + o), -a * 0, -hx * (.25 + o)); put(awns, i, x + hx * .06, y + .1, z + hz * .06, 1, .75 + hash(i) * .4, 1, hz * (.16 + o * .7), 0, -hx * (.16 + o * .7));
    } husks.instanceMatrix.needsUpdate = awns.instanceMatrix.needsUpdate = true;
    // grains: on the ear, falling, waiting in the hopper, drawn through the rollers
    const turn = (clamp(u, ...MILL) - MILL[0]) / (MILL[1] - MILL[0]), eaten = turn * (G + 5); grains.visible = u > 3 && u < 44;
    if (grains.visible) {
      const ca = Math.cos(ear.rotation.z), sa = Math.sin(ear.rotation.z), order = i => (i * 29) % G;
      for (let i = 0; i < G; i++) {
        const [sx, sy, sz, a] = seat(i), t0 = rel(i), gx = ear.position.x + sx * ca - sy * sa, gy = ear.position.y + sx * sa + sy * ca, gz = ear.position.z + sz;
        if (u < t0) { put(grains, i, gx, gy, gz, .055, .125, .055, Math.sin(a) * .2, 0, -Math.cos(a) * .2 + ear.rotation.z); continue }
        const t = ramp(u, t0, t0 + 2.7), j = order(i) - eaten, S = slot(Math.max(0, j)), w = t * t, fx = 16 + sx, fy = 8 + sy, mill = clamp(-j / 5);
        let x = lerp(fx, S[0], t), y = lerp(fy, S[1], w), z = lerp(sz, S[2], t), s = 1; if (j < 0) { x = lerp(x, 16, Math.min(1, mill * 2)); y = lerp(4.92, 4.2, mill); s = 1 - ramp(mill, .8, 1) } if (mill >= 1) s = 0;
        put(grains, i, x, y, z, .055 * s * (1 - mill * .4), .125 * s, .06 * s, t * (3 + i % 4), i, t * 5 * (hash(i) - .5) + i * step(t, .5, 1));
      } grains.instanceMatrix.needsUpdate = true;
    }
    // overhead clip: waits above, closes on the ear, leaves with it
    const ck = step(u, 17.6, 19), cx = u < 19 ? 0 : ear.position.x, cy = u < 19 ? 5.8 : ey + 1.05; clip.position.set(cx, cy - .12 * (u < 19 ? ck : 1), u < 19 ? 0 : ez); clip.visible = u > 3 && u < 34; jaw.forEach((j, i) => { j.position.x = (i ? 1 : -1) * lerp(.13, .05, ck); j.rotation.z = (i ? 1 : -1) * lerp(.5, .05, ck) });

    // mill
    const ang = millAngle(u); wheel.rotation.z = -ang; rollers[0].rotation.z = -ang * 1.6; rollers[1].rotation.z = ang * 1.6;
    const made = ramp(turn, .09, 1), gone = ramp(u, 43.3, 47.2), hv = Math.cbrt(Math.max(0, made * (1 - gone))); heap.visible = hv > .02; heap.scale.set(.75 * hv + .02, .5 * hv + .01, .42 * hv + .02); heap.position.set(16.4 + gone * .5, 3.18 - gone * .07, 0); heap.rotation.z = -.144;
    dust.visible = u > 33 && u < 48.5;
    if (dust.visible) {
      for (let i = 0; i < DUST; i++) {
        const f = i / DUST, a = MILL[0] + (.09 + f * .9) * (MILL[1] - MILL[0]), h = hash(i), h2 = hash(i + .5); let t = (u - a) / .9;
        if (t > 0 && t < 1) { put(dust, i, 16 + (h - .5) * (.1 + t * .7), lerp(4.15, 3.3, t * t), (h2 - .5) * 1.1, .02 + h * .02); continue }
        const b = 43.3 + f * 3.5; t = (u - b) / 1.15; if (t <= 0 || t >= 1) { put(dust, i, 0, -9, 0, 0); continue }
        const z = (h2 - .5) * .75, slide = ramp(t, 0, .78), drop = ramp(t, .78, 1); put(dust, i, lerp(lerp(16.5, 21.4, slide * slide * .6 + slide * .4), 22 + (h - .5) * .8, drop), lerp(3.24, 2.56, slide * slide * .6 + slide * .4) - drop * drop * 1.1 + h * .07, z * (1 - drop * .2), .022 + h * .03);
      } dust.instanceMatrix.needsUpdate = true;
    }

    // bowl: every ingredient adds what it adds, in whatever order it came
    const v = poured(u), out = v.map(pouredOut), sum = out.reduce((a, b) => a + b, 0) / 5, flour = ramp(u, 44.2, 47.9), knead = ramp(u, 62.4, 67.2), wet = step(u, 62.4, 64.6), smooth = step(u, 64.6, 67.2);
    const turnA = knead * TAU * 5, hx = c[0]; let a = .9 * Math.cbrt(flour) * lerp(1, 1.04, sum), b = .39 * Math.cbrt(flour) * lerp(1, 1.25, sum), y = 1.1 + b * .85, e = 1, lump = .015 + .07 * wet * (1 - smooth);
    a = lerp(a, .7, smooth); b = lerp(b, .6, smooth); y = lerp(y, 1.68, smooth); const surf = y + b;
    // carried by the hook, set down, rolled flat
    const lifted = step(u, 67.4, 69.3), down = step(u, 69.3, 70.8), roll = step(u, 71, 72.7), x = lerp(22, 28, step(u, 67.9, 70.4)); const sway = Math.sin(step(u, 67.9, 70.4) * Math.PI) * .12;
    if (u > 67.4) { const st = Math.sin(lifted * (1 - down) * Math.PI / 2) * .16; a = lerp(a - st * .5, .78, down); b = lerp(b + st, .5, down); y = lerp(lerp(1.68, 3.15, lifted), .95 + .5, down) }
    if (roll > 0) { a = lerp(.78, SHEET, roll); b = lerp(.5, .1, roll); y = .95 + b; e = lerp(1, .035, roll); lump = .015 * (1 - roll) }
    dough.visible = flour > 0 && u < 73.35; dough.position.set(x, y, 0); dough.rotation.set(0, -turnA * .55, sway); if (dough.visible) shapeDough(a, b, e, lump); doughMat.color.set(C.flour).lerp(tmp.set(0xf0ddb8), clamp(sum * .5 + wet * .5));
    milk.visible = out[0] > .02 && wet < 1; const mr = 1.02 * Math.sqrt(out[0]) * (1 - wet * .4); milk.scale.set(mr, 1, mr); milk.position.y = lerp(1.18, 1.42, out[0]) - wet * .2;
    const stageJars = u > 28 && u < 75;
    jars.forEach((J, k) => {
      J.g.visible = J.bits.visible = stageJars; if (!stageJars) return;
      const go = step(v[k], 0, .26) * (1 - step(v[k], .74, 1)), tip = step(v[k], .2, .36) * (1 - step(v[k], .7, .84)), d = Math.hypot(J.at[0] - 22, J.at[2]), ux = (J.at[0] - 22) / d, uz = J.at[2] / d, r = lerp(d, .78, go), top = lerp(.95, 2.75, step(go, 0, .8));
      J.g.position.set(22 + ux * r + J.hand.x, top + J.hand.y, uz * r + J.hand.z); J.g.rotation.y = J.dir; J.t.rotation.z = -tip * 1.95;
      if (J.fill) { J.fill.scale.y = Math.max(.001, J.H * .8 * (1 - out[k])); J.fill.visible = out[k] < .98 }
      const lip = [22 + ux * (r - .55), top + .1, uz * (r - .55)];
      for (let j = 0; j < J.n; j++) {
        const f = J.n < 5 ? .1 + j / J.n * .6 : j / J.n * .8, t = clamp((ramp(v[k], .3, .74) - f) / .2), h = hash(j * 1.7 + k), an = h * TAU * 3 + j * 2.4 + (k === 1 ? 1 : 0), rr = J.n < 5 ? .32 + .16 * (j % 2) : .72 * Math.sqrt(hash(j + k * 9.1)), tw = turnA * .55, lx = Math.cos(an) * rr, lz = Math.sin(an) * rr;
        const hr = Math.min(.98, rr / Math.max(.2, a)), land = y + b * Math.sqrt(1 - hr * hr) + J.size * (k === 1 ? .35 : .5); let s = J.size, X, Y, Z;
        if (t <= 0) { if (J.fill) s = 0; const ia = j / J.n * TAU, q = J.R * .45, lx0 = Math.cos(ia) * q, ly0 = J.size + .05, th = J.t.rotation.z, wx = lx0 * Math.cos(th) - ly0 * Math.sin(th), wy = lx0 * Math.sin(th) + ly0 * Math.cos(th), ry = J.dir; X = J.g.position.x + wx * Math.cos(ry) + Math.sin(ia) * q * Math.sin(ry); Y = J.g.position.y + wy; Z = J.g.position.z - wx * Math.sin(ry) + Math.sin(ia) * q * Math.cos(ry) }
        else { X = lerp(lip[0], 22 + lx, t); Z = lerp(lip[2], lz, t); Y = lerp(lip[1], land, t * t); if (k === 0 && t >= 1) s = 0 }
        if (wet > 0) { const o = 1 - step(wet, hash(j + .9) * .5, .5 + hash(j + .9) * .5); s *= o; X = 22 + (lx * Math.cos(tw) - lz * Math.sin(tw)); Z = lx * Math.sin(tw) + lz * Math.cos(tw); if (k === 0) s = 0 }
        put(J.bits, j, X, Y, Z, s, k === 1 && t >= 1 ? s * .6 : s, s, k === 2 ? j : 0, k === 2 ? j * 2 : 0, 0);
      } J.bits.instanceMatrix.needsUpdate = true;
    });
    // hook and rail
    const into = step(u, 60.9, 62.5), leave = step(u, 70.7, 71.8), hy = u < 67.4 ? lerp(4.1, 1.85, into) : lerp(y + .17, 4.3, leave); mixer.position.x = lerp(x, 25, step(u, 71.6, 73)); head.position.y = hy; hook.rotation.y = -turnA; head.children[0].scale.y = 1; hook.position.set(Math.cos(turnA * .7) * .18 * wet * (1 - step(u, 66.6, 67.4)), 0, Math.sin(turnA * .7) * .18 * wet * (1 - step(u, 66.6, 67.4)));
    // rolling pin
    const pr = ramp(u, 71, 72.7), px = Math.sin(pr * Math.PI * 3) * .95 * Math.min(1, roll * 2 + .2), pinIn = step(u, 70.6, 71.1) * (1 - step(u, 72.6, 73.1)); pin.visible = pinIn > .01; pin.position.set(28 + px, .95 + 2 * b * Math.sqrt(Math.max(.1, 1 - (px / Math.max(a, 1)) ** 2 * (1 - roll))) + .17 + (1 - pinIn) * 2.6, -(1 - pinIn) * 2.5); pin.rotation.z = -px / .17;

    // sheet, cutter, ring
    const K = cutter(u), sheetOn = u >= 73.35 && u < 84, away = step(u, 77.5, 79.2); const uncut = u < 77.5 && K.down < .6; whole.visible = sheetOn && uncut; sheet.visible = plug.visible = sheetOn && !uncut; if (sheetOn) cutSheet(); plug.position.set(28 + choice.cut[0], SHEET_Y, choice.cut[1]);
    const rx = lerp(28 + choice.cut[0], c[0], u < 77.5 ? 0 : away), rz = lerp(choice.cut[1], 0, away), S = shapes(u), ringY = u < 77.5 ? SHEET_Y : u < 79.2 ? lerp(SHEET_Y, 1.47 + S.h, step(u, 77.5, 78.7)) + Math.sin(away * Math.PI) * .18 : u < 82 ? 1.47 + S.h : u > 91.8 ? c[1] + .04 * (1 - step(u, 91.8, 93)) : lerp(1.47 + S.h, 1.2, step(u, 82, 83.4));
    cut.visible = K.here > .01; cut.position.set(rx, ringY + LIFT * (1 - (u < 77.5 ? K.down : 1)) + (1 - K.here) * 3 + step(u, 79.2, 80) * .5, rz);
    // donut: ring, fried ring, glazed ring, yours
    const F = fry(u), studioOn = step(u, 98.2, 99.4); donut.visible = sheetOn ? !uncut : u >= 84; const floatY = F.inOil * Math.sin(u * 2.2) * .02, hop = Math.sin(F.turn * Math.PI) * .8;
    donut.position.set(rx, ringY + floatY + hop, rz); if (u > 98.4) donut.position.y = 1.76; spin.rotation.y = studio.yaw * studioOn; const fr = Math.PI * F.turn;
    const key = [S.Ro, S.h, S.e, F.first, F.second].map(n => n.toFixed(4)).join(); if (key !== rawKey) { rawKey = key; const lo = baked(F.first, []), hi = baked(F.second, []), pale = baked(.12 * Math.min(1, F.first), []); shapeQuarter(rawGeo, S, (s, o) => { const at = .3 * Math.min(1, F.first), band = Math.exp(-((s - at) ** 2) * 60), side = s < at ? lo : hi; for (let i = 0; i < 3; i++) o[i] = lerp(side[i], pale[i], band) }) }
    donut.rotation.z = F.turn < 1 ? -fr : 0; // turned over: up is now the side that fried first
    rawGeo.setDrawRange(0, studio.open * studioOn > .001 ? Infinity : rawGeo.userData.skin); const glazed = u > 93.6;
    quarters.forEach((Q, i) => {
      const op = studio.open * studioOn, d = op * .24, a = Math.PI / 4; Q.g.position.set(Math.cos(i * Math.PI / 2 + a) * d, Q.lift * .12 * op, -Math.sin(i * Math.PI / 2 + a) * d); Q.body.scale.y = 1;
      Q.glaze.visible = glazed; Q.flip.scale.y = F.turn >= 1 ? -1 : 1;
      Q.layers.forEach((L, k) => { const id = k ? Q.coat : Q.under; L.visible = !!id && studioOn > .02; if (!L.visible) return; L.material.color.set(COATS[id]); const sp = (k ? Q.coatT : 1) * studioOn, kk = sp.toFixed(3); if (L.geometry.userData.key !== kk) { L.geometry.userData.key = kk; shapeQuarter(L.geometry, { ...DONE, grow: .034 + k * .008, span: Math.max(.02, sp), drip: .28 }) } });
      for (const id in Q.crumbs) {
        const M = Q.crumbs[id], T = Q.crumbT[id]; M.visible = T >= 0 && studioOn > 0; if (!M.visible) continue; const n = CRN[id];
        for (let j = 0; j < n; j++) { const [x, y, z, t, p] = surface(i, j, id === 'almond' ? 40 + i : 70 + i * 3, id === 'almond' ? .05 : .06), f = clamp((T - j / n * .5) / .5), rise = (1 - f * f) * 1.3 + (1 - studioOn) * 4, s = .75 + hash(j) * .6; put(M, j, x, y + rise, z, f > 0 ? s : 0, (f > 0 ? s : 0) * (id === 'almond' ? .16 : 1), f > 0 ? s : 0, j + rise, j * 2, id === 'almond' ? -t * .8 : j * 3 + rise) } M.instanceMatrix.needsUpdate = true;
      }
      const glow = studio.over === i ? .22 : 0; Q.body.material = donutMat; Q.glaze.material = glow ? glowMat : glazeMat; Q.layers.forEach(L => { L.material.emissive.set(0xffe2a8); L.material.emissiveIntensity = glow });
    });
    // belts move exactly as far as the donut does
    belts.forEach(B => { const run = ((donut.position.x % .42) + .42) % .42; for (let i = 0; i < B.n; i++) put(B.slats, i, B.x0 + i * .42 + run, B.y + .005, 0, 1); B.slats.instanceMatrix.needsUpdate = true });
    bub.visible = u > 82.5 && u < 93; if (bub.visible) { for (let i = 0; i < 60; i++) { const h = hash(i), an = i * 2.4, w = (time * .9 + h * 5) % 1, r = S.Ro + .03 + h * .16; put(bub, i, 37 + Math.cos(an) * r, 1.17, Math.sin(an) * r, (.018 + h * .03) * Math.sin(w * Math.PI) * F.inOil * (1 - .8 * Math.sin(F.turn * Math.PI))) } bub.instanceMatrix.needsUpdate = true }
    pour.scale.x = 1 + Math.sin(time * 9) * .12; pour.visible = u > 84;
    const dishIn = studio.open * studioOn; dishes.forEach((d, i) => { d.visible = dishIn > .01; d.scale.setScalar(Math.max(.001, step(dishIn, i * .06, .6 + i * .06))) }); held.forEach((h, i) => { h.visible = studio.hold === i; if (h.visible) h.position.copy(studio.hand) });
  }
  const glowMat = clay(0xf4e8cf, { emissive: 0xffe2a8, emissiveIntensity: .3 });
  return { update, jars, wheel, wheelR, ear, cut, donut, dishes, quarters, studio, handPull, homes };
}
