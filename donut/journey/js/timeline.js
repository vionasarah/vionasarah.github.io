// The spine of the journey. Everything in the world is a pure function of u (0 to 100) and the
// visitor's choices, so scrolling back undoes the journey exactly the way it was made.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (u, a, b) => clamp((u - a) / (b - a));
export const ease = t => t * t * (3 - 2 * t);
export const step = (u, a, b) => ease(ramp(u, a, b));
export const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) };

/** Smooth, never overshooting curve through [u, ...values] keys. */
export function track(keys) {
  const n = keys.length, dim = keys[0].length - 1, T = keys.map(() => new Array(dim).fill(0));
  for (let d = 1; d <= dim; d++) for (let i = 1; i < n - 1; i++) {
    const h0 = keys[i][0] - keys[i - 1][0], h1 = keys[i + 1][0] - keys[i][0];
    const a = (keys[i][d] - keys[i - 1][d]) / h0, b = (keys[i + 1][d] - keys[i][d]) / h1;
    T[i][d - 1] = a * b <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b);
  }
  return (u, out = []) => {
    let i = 0; if (u <= keys[0][0]) return keys[0].slice(1); if (u >= keys[n - 1][0]) return keys[n - 1].slice(1);
    while (keys[i + 1][0] < u) i++;
    const h = keys[i + 1][0] - keys[i][0], t = (u - keys[i][0]) / h, t2 = t * t, t3 = t2 * t;
    for (let d = 0; d < dim; d++) out[d] = (2 * t3 - 3 * t2 + 1) * keys[i][d + 1] + (t3 - 2 * t2 + t) * h * T[i][d] + (3 * t2 - 2 * t3) * keys[i + 1][d + 1] + (t3 - t2) * h * T[i + 1][d];
    return out;
  };
}

// ---- moments the visitor can take over
export const PULL = [14, 19], MILL = [32.5, 43], POUR = [48, 61], CUT = [73.5, 77.5], FRY = [83.5, 92], FLIP = 1.5, SNAP = .45;
export const POUR_EACH = (POUR[1] - POUR[0]) / 5;

export const STAGES = [
  { id: 'opening', name: 'Opening', u: 0 }, { id: 'field', name: 'Field', u: 11, line: 'It starts in a field.' },
  { id: 'harvest', name: 'Harvest', u: 14, line: 'One ear, ready.' }, { id: 'mill', name: 'Mill', u: 33, line: 'The same grains, into steel.' },
  { id: 'bowl', name: 'Bowl', u: 48, line: 'Flour meets everything else.' }, { id: 'mixer', name: 'Mixer', u: 64.5, line: 'Worked until it stretches.' },
  { id: 'shaping', name: 'Shaping', u: 73.7, line: 'Rolled, then cut.' }, { id: 'fryer', name: 'Fryer', u: 85, line: 'One side, then the other.' },
  { id: 'glazing', name: 'Glazing', u: 94.3, line: 'Under the curtain.' }, { id: 'atelier', name: 'Atelier', u: 100, line: 'The last part is yours.' },
];
export const stageAt = u => { let k = 0; const from = [0, 6, 13, 26.5, 46.5, 61, 68, 79, 91.8, 97.5]; from.forEach((f, i) => { if (u >= f) k = i }); return k };

/** The material being followed. The camera is always aimed relative to this point. */
export const carry = track([
  [0, 0, 40, 0], [4, 0, 40, 0], [9.5, 0, 6, 0], [12, 0, 3.6, 0], [14, 0, 3.45, 0], [19, 0, 4.75, 0], [22.5, 8.6, 5.3, 0], [26, 16, 8, 0], [28, 16, 7.4, 0], [30, 16, 5.9, 0],
  [32.4, 16, 4.2, 0], [43, 16, 4.2, 0], [44.6, 17.6, 3.15, 0], [46.6, 21.3, 2.5, 0], [48, 22, 1.9, 0], [61, 22, 1.9, 0], [67.6, 22, 1.95, 0], [69.4, 25, 2.9, 0], [70.8, 28, 1.3, 0], [73.5, 28, 1.1, 0],
  [77.5, 28, 1.2, 0], [79.2, 30.6, 1.65, 0], [82, 34, 1.65, 0], [83.5, 37, 1.16, 0], [91.8, 37, 1.16, 0], [93, 39.4, 2.05, 0], [94, 41.6, 1.8, 0], [96.5, 47, 1.8, 0], [98.4, 50, 1.76, 0], [100, 50, 1.76, 0]]);

// ---- two separately composed camera paths: [u, offset from the material xyz, aim offset xyz]
const LAND = track([
  [0, 0, 2.7, 3.7, 0, -.08, 0], [4, 0, 2.7, 3.9, 0, -.1, 0], [6.5, -1.5, -6, 11, 0, -14, 0], [9.5, -4, 6.5, 13, 0, -1, 0], [12, -2.6, .9, 6.6, 0, .1, 0], [14, .5, .5, 4.6, -.5, 0, 0], [19, .4, .5, 5.2, -.4, 0, 0],
  [22.5, -3, .9, 6.2, 1.2, .1, 0], [26, -1.4, 1.7, 6.2, .3, -.5, 0], [29, -.6, 2, 5.4, .1, -.3, 0], [32.4, .9, 1, 5.5, .9, -.1, 0], [43, .9, 1, 5.5, .9, -.1, 0], [44.8, 1.6, 1.4, 5.2, .7, -.2, 0], [46.6, -.6, 2.4, 5, .1, -.3, 0], [48, 0, 3.4, 5.9, 0, .1, -.2], [61, 0, 3.4, 5.9, 0, .1, -.2],
  [65, .9, 1.9, 4.7, 0, .15, 0], [69.2, -.6, 1.5, 5.6, .8, -.3, 0], [72, 0, 3.2, 5.2, 0, 0, 0], [75, 0, 2.9, 4.8, 0, .25, 0], [77.5, -.2, 2.2, 4.4, .1, .1, 0], [80.5, -1.8, 1.2, 4.2, .4, 0, 0], [84, -.2, 1.9, 4, .1, .1, 0], [92, .2, 1.9, 3.9, 0, .15, 0], [94.6, 1.7, 1.2, 4.2, .5, .25, 0], [97, .8, 2, 4.2, .1, 0, 0], [99, 0, 2.7, 3.7, 0, -.08, 0], [100, 0, 2.7, 3.7, 0, -.08, 0]]);
const PORT = track([
  [0, 0, 3.1, 4.4, 0, .1, 0], [4, 0, 3.1, 4.5, 0, .1, 0], [6.5, -1, -6, 13, 0, -14, 0], [9.5, -2, 9, 14, 0, -1.5, 0], [12, -1.2, .8, 6.6, 0, .3, 0], [14, .2, .5, 4.5, 0, .1, 0], [19, .2, .5, 5, 0, -.1, 0],
  [22.5, -2.4, 1, 6.6, .4, 0, 0], [26, -.7, 1.8, 7, .1, -.9, 0], [29, -.2, 2, 6.4, 0, -.7, 0], [32.4, .2, .8, 6.8, .1, -1.35, 0], [43, .2, .8, 6.8, .1, -1.35, 0], [44.8, .8, 1.9, 6.2, .2, -.2, 0], [46.6, -.3, 3.4, 6.2, 0, -.3, 0], [48, 0, 5.4, 6.7, 0, -.35, .1], [61, 0, 5.4, 6.7, 0, -.35, .1],
  [65, .4, 2.5, 5.4, 0, .3, 0], [69.2, -.4, 2.4, 7, .3, -.2, 0], [72, 0, 5.4, 6.6, 0, 0, 0], [75, 0, 4, 5.8, 0, .5, 0], [77.5, 0, 3, 5, 0, .2, 0], [80.5, -.9, 2, 5.2, .1, 0, 0], [84, 0, 2.7, 4.8, 0, .1, 0], [92, .1, 2.6, 4.7, 0, .2, 0], [94.6, .8, 2, 5.4, .2, .3, 0], [97, .4, 2.7, 5, 0, 0, 0], [99, 0, 3.1, 4.4, 0, .1, 0], [100, 0, 3.1, 4.4, 0, .1, 0]]);
export const cameraAt = (u, portrait) => { const c = carry(u), o = (portrait ? PORT : LAND)(u); return { pos: [c[0] + o[0], c[1] + o[1], c[2] + o[2]], look: [c[0] + o[3], c[1] + o[4], c[2] + o[5]], fov: portrait ? 46 : 36 } };

// ---- light and air: background rgb, haze start, haze end, daylight
export const air = track([
  [0, .953, .922, .863, 5, 13, 1], [4, .953, .922, .863, 5, 13, 1], [7, .953, .922, .863, 5, 30, 1], [10, .945, .898, .82, 14, 62, 1], [19, .94, .885, .79, 14, 62, 1],
  [24, .80, .735, .65, 14, 52, .6], [30, .69, .63, .56, 12, 44, .3], [90, .71, .645, .565, 12, 40, .3], [96, .88, .83, .755, 8, 26, .7], [99, .953, .922, .863, 5, 15, 1], [100, .953, .922, .863, 5, 15, 1]]);

// ---- the visitor's choices, and how they shape each stage
export const choice = { cut: [0, 0], flipAt: 87.2, order: [0, 1, 2, 3, 4] };

export const pull = u => {
  const w = ramp(u, ...PULL), held = w < SNAP;
  return { w, held, lift: held ? w / SNAP * .35 : .35 + (w - SNAP) / (1 - SNAP) * .95, since: Math.max(0, w - SNAP) / (1 - SNAP) };
};
export const pullToU = lift => PULL[0] + (PULL[1] - PULL[0]) * clamp(lift < .35 ? lift / .35 * SNAP : SNAP + (lift - .35) / .95 * (1 - SNAP));
export const millAngle = u => (clamp(u, ...MILL) - MILL[0]) / (MILL[1] - MILL[0]) * Math.PI * 2 * 2.5;
/** How far each of the five ingredients has gone, 0 on the shelf to 1 returned empty. */
export const poured = u => { const t = clamp((u - POUR[0]) / POUR_EACH, 0, 5), v = []; choice.order.forEach((k, i) => { v[k] = clamp(t - i) }); return v };
export const pouredOut = v => ramp(v, .26, .74);
/** Cutter depth: it arrives, goes down through the dough, then carries the ring away inside it. */
export const cutter = u => { const w = ramp(u, ...CUT); return { w, down: step(w, .2, .55), here: step(u, 72.5, 73.5) * (1 - step(u, 79.4, 80.8)) } };
export const cutToU = d => { let a = .2, b = .55; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; step(m, .2, .55) < d ? a = m : b = m } return CUT[0] + a * (CUT[1] - CUT[0]) };
/** Each side cooks only while it is down in the oil, so the moment of the flip decides both colours. */
export const fry = u => {
  const f = choice.flipAt, full = 3.6;
  return { turn: ramp(u, f, f + FLIP), first: clamp((Math.min(u, f) - FRY[0]) / full, 0, 1.6), second: clamp((Math.min(u, FRY[1]) - f - FLIP) / full, 0, 1.6), inOil: step(u, 82.9, 83.6) * (1 - step(u, 91.9, 92.5)) };
};

/** Places where the world would look frozen mid-action. If the visitor stops inside one it finishes by itself:
 *  after scrolling, always onward in the direction of travel (never a trap); after letting go of an object, by how far it got. */
export function restFrom(u, dir, letGo) {
  const spans = [[...PULL, SNAP], [26.6, 32.4], [68, 70.8], [70.8, 73.3], [CUT[0], CUT[1], .4], [82, 83.5], [choice.flipAt, choice.flipAt + FLIP, .4]];
  for (let i = 0; i < 5; i++) spans.push([POUR[0] + i * POUR_EACH, POUR[0] + (i + 1) * POUR_EACH, .3]);
  for (const [a, b, turnBack] of spans) if (u > a + .01 && u < b - .01) return letGo && turnBack ? ((u - a) / (b - a) < turnBack ? a : b) : dir < 0 ? a : b;
  return null;
}
