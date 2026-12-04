// Detailed models for the six land creatures. A small toolkit (splines with muscle-like radius profiles, lumpy skin, colour gradients,
// fur, spikes, bone) and one builder per creature. Joint positions and mesh names match what landbosses.js animates.
'use strict';

const lmMix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function lmSpline(pts, n) {                         // Catmull-Rom through the points, n samples
  const out = [], m = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) * m, k = Math.min(m - 1, Math.floor(t)), u = t - k, p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(m, k + 2)];
    out.push([0, 1, 2].map((a) => 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * u + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * u * u + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * u * u * u)));
  }
  return out;
}
function lmRadii(keys, n) {                         // smooth radius profile through the key radii
  const out = [], m = keys.length - 1;
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * m, k = Math.min(m - 1, Math.floor(t)), u = t - k; out.push(lerp(keys[k], keys[k + 1], u * u * (3 - 2 * u))); }
  return out;
}
const lmLimb = (mesh, pts, radii, color, sides = 16, n = 28) => mesh.tube(lmSpline(pts, n), lmRadii(radii, n), sides, typeof color === 'function' ? color([0, 0.3, 0]) : color);      // tubes take one colour (a gradient function is for blobs)
const lmBlob = (mesh, c, r, color, seed = 1, amp = 0.14, freq = 2.6, nu = 26, nv = 18) => mesh.ellipsoid(c, r, color, nu, nv, lumpy(seed, amp, freq));
const lmSpike = (mesh, base, dir, len, r, color, sides = 6) => { const d = V3.norm(dir); mesh.tube([base, V3.add(base, V3.scl(d, len * 0.5)), V3.add(base, V3.scl(d, len))], [r, r * 0.55, 0.04], sides, color); };
const lmPale = (top, under, k = 0.9) => (n) => lmMix(top, under, smooth(0.15, -0.6, n[1]) * k);        // paler underside
const lmOnEllipsoid = (c, r, u, v, k = 1.03) => [c[0] + Math.sin(v) * Math.cos(u) * r[0] * k, c[1] + Math.cos(v) * r[1] * k, c[2] + Math.sin(v) * Math.sin(u) * r[2] * k];
// a jagged glowing crack drawn on the surface of an ellipsoid
function lmCrack(mesh, c, r, u0, v0, steps, rnd, width = 0.4, k = 1.025) {
  const pts = []; let u = u0, v = v0;
  for (let i = 0; i < steps; i++) { pts.push(lmOnEllipsoid(c, r, u, v, k)); u += (rnd() - 0.5) * 0.5; v += 0.13 + (rnd() - 0.4) * 0.1; }
  mesh.tube(pts, pts.map((_, i) => width * (1 - i / steps * 0.7)), 4, [1, 1, 1]);
}
function lmFinRow(mesh, spine, up, h, step, color, thick = 0.7) {     // a row of fur / spines along a path of points
  for (let i = 0; i < spine.length - 1; i += step) {
    const a = spine[i], b = spine[Math.min(spine.length - 1, i + 1)], hh = h(i / (spine.length - 1));
    for (const s of [-thick, thick]) mesh.fin([[a[0] + s, a[1], a[2]], [a[0] + s * 0.6 + (b[0] - a[0]) * 0.5, a[1] + up * hh, a[2] + (b[2] - a[2]) * 0.5 - 1.2], [b[0] + s, b[1], b[2]]], color);
  }
}

// ---------------------------------------------------------------- quadruped pieces
function lmClaw(m, c, s) { lmSpike(m, c, [0, -0.5, 1], 1.8 * s, 0.38 * s, [0.9, 0.88, 0.8], 5); }

LAND_BOSSES.fenrir.meshes = (m) => {
  const D = DETAIL; DETAIL = 1;
  const fur = [0.1, 0.1, 0.12], furL = [0.24, 0.25, 0.28], pale = [0.5, 0.52, 0.56], dark = [0.04, 0.04, 0.05], ivory = [0.93, 0.91, 0.84];
  const body = new Mesh();
  lmLimb(body, [[0, 18.5, -12.5], [0, 19.5, -6], [0, 21, 2], [0, 22.2, 9], [0, 24, 13.5]], [5.2, 7.4, 8.4, 7.9, 5.2], lmPale(fur, furL), 20);
  lmBlob(body, [0, 18.8, 6.5], [7.4, 7.6, 6.8], lmPale(fur, furL), 3, 0.1);
  for (const s of [-1, 1]) {
    lmBlob(body, [s * 3.3, 17.8, -9.5], [4.8, 6.4, 6.9], fur, 5 + s, 0.12);                    // haunches
    lmBlob(body, [s * 4.6, 22.6, 7.4], [3.5, 3.9, 4.6], fur, 8 + s, 0.12);                      // shoulder blades
  }
  const spine = lmSpline([[0, 22.6, -9], [0, 24, -2], [0, 25.4, 5], [0, 27, 10.5], [0, 27.5, 14.5]], 18);
  lmFinRow(body, spine, 1, (t) => 2.4 + Math.sin(t * Math.PI) * 2.6, 1, pale);                    // a standing ridge of fur from tail to neck
  lmLimb(body, [[0, 21.5, 9], [0, 23.6, 12], [0, 25.6, 15.2]], [5.6, 4.8, 4.2], fur, 14);        // neck
  for (let i = 0; i < 9; i++) { const a = i / 8 * 2 - 1; lmSpike(body, [a * 3.6, 22.2 - Math.abs(a) * 2.2, 12.5], [a * 0.5, -0.6, 0.5], 4.4, 0.8, furL, 5); }   // chest ruff
  const tail = new Mesh();
  lmLimb(tail, [[0, 0, 0], [0, 2.5, -7], [0, 2.2, -14], [0, -1, -20], [0, -4.5, -24.5]], [2.6, 3.8, 3.5, 2.2, 0.4], fur, 12);
  lmFinRow(tail, lmSpline([[0, 2.5, -4], [0, 3.2, -10], [0, 1.6, -17], [0, -2, -22]], 10), 1, () => 1.6, 1, furL, 1.4);
  const head = new Mesh();
  lmBlob(head, [0, 0.4, 3.4], [3.9, 3.5, 4.5], fur, 12, 0.08);                                      // skull
  lmLimb(head, [[0, 0.9, 5.6], [0, 0.2, 9], [0, -0.2, 12.2]], [2.9, 2.2, 1.5], lmPale(furL, pale), 14);   // muzzle
  lmBlob(head, [0, 0.3, 12.7], [1.2, 0.95, 0.9], dark, 3, 0.05, 2, 12, 9);                          // nose
  lmLimb(head, [[0, -1.5, 4.6], [0, -2.5, 8.4], [0, -2.3, 11.6]], [2.1, 1.5, 0.9], pale, 12);       // lower jaw
  for (const s of [-1, 1]) {
    head.fin([[s * 1.7, 3, 1.4], [s * 2.7, 8, -0.3], [s * 3.5, 3.4, -1.2]], fur); head.fin([[s * 1.9, 3, 1.1], [s * 2.6, 6.8, -0.1], [s * 3.1, 3.5, -0.8]], dark);   // ears
    head.fin([[s * 3.4, -0.2, 2.4], [s * 6.2, -2.4, 0.6], [s * 3.8, -2.6, 3.4]], furL);                                                                              // cheek fur
    lmBlob(head, [s * 2.4, 2.6, 6.3], [1.5, 0.9, 2], fur, 20 + s, 0.05, 2, 12, 8);                                                                                  // brow
    lmSpike(head, [s * 1.35, -0.6, 10.2], [0, -1, 0.15], 4, 0.6, ivory); lmSpike(head, [s * 1.45, -2.4, 10.4], [0, 1, 0.1], 3.2, 0.5, ivory);                              // fangs
    for (let k = 0; k < 3; k++) lmSpike(head, [s * (0.6 + k * 0.4), -0.5, 11.6 - k * 1.2], [0, -1, 0], 1.6, 0.34, ivory, 4);
  }
  Object.assign(m, { fBody: body, fTail: tail, fHead: head });
  const leg = new Mesh();
  lmLimb(leg, [[0, 3.5, 0.2], [0, -4.5, 1.4], [0, -10.5, -2.2], [0, -15.5, 1.4], [0, -18.6, 2.3]], [4.3, 3.8, 2.4, 1.7, 1.7], lmPale(fur, furL, 0.5), 14);      // thigh, a hock that bends back, a long pastern
  lmBlob(leg, [0, -19.4, 3.8], [2.3, 1.2, 3.5], dark, 31, 0.06, 2, 14, 9);
  for (const x of [-1.1, 0, 1.1]) { lmBlob(leg, [x, -19.4, 6.4], [0.8, 0.7, 0.9], dark, 4, 0.04, 2, 8, 6); lmClaw(leg, [x, -19.6, 7.2], 1.2); }
  m.fLeg = leg;
  DETAIL = D;
};

LAND_BOSSES.cerberus.meshes = (m) => {
  const D = DETAIL; DETAIL = 1;
  const fur = [0.09, 0.07, 0.07], furL = [0.2, 0.15, 0.14], dark = [0.03, 0.025, 0.025], ivory = [0.92, 0.88, 0.76], ember = [0.5, 0.1, 0.03];
  const body = new Mesh(), glow = new Mesh(), rnd = mulberry(77);
  lmLimb(body, [[0, 16.5, -12], [0, 18.5, -5], [0, 21, 3], [0, 22.5, 9], [0, 23.5, 12.5]], [6.2, 8.4, 9.4, 8.6, 6.4], lmPale(fur, furL, 0.5), 20);
  lmBlob(body, [0, 18.2, 6.2], [8.4, 8, 7.2], lmPale(fur, furL, 0.5), 3, 0.14);
  for (const s of [-1, 1]) { lmBlob(body, [s * 3.6, 17.5, -8.5], [5.2, 6.8, 7.2], fur, 5 + s, 0.14); lmBlob(body, [s * 5.4, 22.2, 7], [3.8, 4.2, 4.8], fur, 8 + s, 0.14); }
  for (let i = 0; i < 12; i++) { const z = 10 - i * 2.2, y = 24.8 - (i > 4 ? (i - 4) * 0.5 : 0); lmSpike(body, [0, y, z], [0, 1, -0.35], 5.4 - Math.abs(i - 4) * 0.28, 1.1, dark); lmSpike(glow, [0, y + 0.6, z], [0, 1, -0.35], 3.8 - Math.abs(i - 4) * 0.2, 0.55, [1, 1, 1]); }   // dorsal spines, glowing inside
  for (let k = 0; k < 16; k++) { lmCrack(glow, [0, 18.2, 6.2], [8.4, 8, 7.2], rnd() * 6.28, 0.5 + rnd() * 1.8, 6, rnd, 0.4, 1.12); lmCrack(glow, [0, 17, -9], [7.2, 7, 7.4], rnd() * 6.28, 0.5 + rnd() * 1.8, 5, rnd, 0.4, 1.12); }   // cracks in the hide, lit from within
  const tail = new Mesh(); lmLimb(tail, [[0, 0, 0], [0, 3, -7], [0, 7, -12], [0, 11, -14]], [2.4, 2, 1.2, 0.2], fur, 10);
  const head = new Mesh();
  lmBlob(head, [0, 0.2, 3.1], [3.9, 3.5, 4.4], fur, 12, 0.1);
  lmLimb(head, [[0, 0.7, 5.2], [0, 0.0, 8.2], [0, -0.3, 10.8]], [3.0, 2.4, 1.8], lmPale(fur, furL, 0.4), 14);
  lmBlob(head, [0, 0.1, 11.2], [1.4, 1.1, 1.0], dark, 3, 0.05, 2, 12, 9);
  lmLimb(head, [[0, -1.6, 4.2], [0, -2.5, 7.6], [0, -2.3, 10.2]], [2.2, 1.6, 1.0], dark, 12);
  head.ellipsoid([0, -1.3, 7.4], [1.8, 0.6, 3.2], [0.6, 0.1, 0.05], 10, 6);
  for (const s of [-1, 1]) {
    lmSpike(head, [s * 2.4, 2.8, 1.4], [s * 0.7, 1, -0.5], 6, 0.95, dark); lmSpike(head, [s * 3.2, 2.2, 3.4], [s * 0.9, 0.7, -0.3], 3.6, 0.65, dark);   // horns
    head.fin([[s * 3.2, -0.2, 2.2], [s * 5.8, -2.2, 0.6], [s * 3.6, -2.4, 3.2]], furL);
    lmBlob(head, [s * 2.3, 2.3, 5.6], [1.5, 0.9, 1.8], dark, 20 + s, 0.05, 2, 12, 8);
    lmSpike(head, [s * 1.3, -0.6, 9.4], [0, -1, 0.1], 3.8, 0.55, ivory); lmSpike(head, [s * 1.4, -2.3, 9.6], [0, 1, 0.1], 3, 0.45, ivory);
    for (let k = 0; k < 3; k++) lmSpike(head, [s * (0.6 + k * 0.4), -0.5, 10.4 - k * 1.1], [0, -1, 0], 1.5, 0.32, ivory, 4);
  }
  const seg = new Mesh(); lmBlob(seg, [0, 0, 0], [1, 1, 1], fur, 4, 0.12, 3, 14, 10);
  Object.assign(m, { cBody: body, cEmber: glow, cTail: tail, cHead: head, cSeg: seg });
  const leg = new Mesh();
  lmLimb(leg, [[0, 3, 0], [0, -4, 1.4], [0, -9.5, -1.6], [0, -13.5, 1.2], [0, -16.4, 2]], [4.5, 4, 2.6, 1.9, 1.9], fur, 14);
  lmBlob(leg, [0, -17.2, 3.4], [2.5, 1.2, 3.6], dark, 31, 0.06, 2, 14, 9);
  for (const x of [-1.2, 0, 1.2]) lmClaw(leg, [x, -17.2, 6.6], 1.4);
  m.cLeg = leg;
  DETAIL = D;
};

LAND_BOSSES.behemoth.meshes = (m) => {
  const D = DETAIL; DETAIL = 1;
  const hide = [0.25, 0.21, 0.18], hideD = [0.16, 0.13, 0.11], belly = [0.42, 0.34, 0.28], dark = [0.08, 0.06, 0.05], ivory = [0.9, 0.86, 0.72];
  const body = new Mesh();
  lmLimb(body, [[0, 21, -15], [0, 23.5, -6], [0, 25.5, 4], [0, 25, 13]], [9, 12, 12.6, 10], lmPale(hide, belly, 0.7), 22);
  lmBlob(body, [0, 17.5, 2], [10.8, 9.2, 13.5], lmPale(hide, belly, 1), 3, 0.26, 2.2);
  lmBlob(body, [0, 32, 1], [6.8, 5.6, 8.6], hide, 6, 0.3, 2.4);                                      // the hump
  for (const s of [-1, 1]) { lmBlob(body, [s * 8, 24, 8], [4.6, 6.6, 6.4], hide, 9 + s, 0.3, 2.4); lmBlob(body, [s * 7.6, 22, -9], [5.4, 7, 7.4], hide, 13 + s, 0.3, 2.4); }
  for (let i = 0; i < 6; i++) lmLimb(body, [[-9.5, 28 - i * 1.5, 12 - i * 4], [0, 31.5 - i * 1.5, 12.5 - i * 4], [9.5, 28 - i * 1.5, 12 - i * 4]], [0.7, 0.9, 0.7], hideD, 6, 14);   // skin folds
  const tail = new Mesh(); lmLimb(tail, [[0, 0, 0], [0, -1, -6], [0, -4, -11]], [3, 2, 0.8], hide, 10);
  for (let k = 0; k < 8; k++) tail.fin([[0, -4, -10.5], [(k - 3.5) * 0.7, -8 - (k % 3), -13], [0, -4.4, -11]], dark);
  const head = new Mesh();
  lmBlob(head, [0, 0, 6], [6.4, 5.8, 8.2], hide, 12, 0.2, 2.6);
  lmBlob(head, [0, -2.8, 13.4], [5.7, 4, 5.6], hide, 14, 0.18, 2.6);
  lmBlob(head, [0, -5.2, 11], [5, 1.6, 6.6], dark, 15, 0.1, 2, 16, 10);                               // the great lower jaw
  for (const s of [-1, 1]) {
    lmLimb(head, [[s * 4.4, -3.6, 15], [s * 6.2, -8.6, 16.8], [s * 5.4, -10.8, 21.4]], [1.5, 1.2, 0.2], ivory, 10);          // tusks
    lmLimb(head, [[s * 3.4, 4.4, 3], [s * 7.6, 9.4, 0.4], [s * 6.8, 13.8, 3.8]], [2, 1.4, 0.15], ivory, 10);                     // horns
    lmBlob(head, [s * 2.4, -2.1, 17.8], [1, 0.8, 0.7], dark, 5, 0.05, 2, 8, 6);
    head.fin([[s * 5.6, 3.6, 1], [s * 9.4, 5.6, -1.2], [s * 6.2, 1, -1.4]], hideD);                                                   // ears
    lmBlob(head, [s * 3.8, 3, 8.8], [1.8, 1.2, 2.2], hideD, 17 + s, 0.1, 2, 12, 8);
  }
  Object.assign(m, { bhBody: body, bhTail: tail, bhHead: head });
  const leg = new Mesh();
  lmLimb(leg, [[0, 4.5, 0], [0, -5, 1], [0, -13, 0], [0, -20, 0.4]], [6.8, 6.2, 5.2, 5.4], lmPale(hide, hideD, 0.6), 16);
  lmBlob(leg, [0, -21, 2], [5.6, 1.7, 6.4], dark, 31, 0.08, 2, 16, 10);
  for (const x of [-2.4, 0, 2.4]) lmBlob(leg, [x, -21, 7.4], [1.5, 1, 1.4], ivory, 4, 0.05, 2, 8, 6);
  m.bhLeg = leg;
  DETAIL = D;
};

// ---------------------------------------------------------------- giants (joints: hips +-7,28 / shoulders +-10,50,3 / neck top 0,59,11)
function lmGiant(m, pre, o) {
  const skin = o.skin, skinL = o.skinL || o.skin, back = o.back, dark = o.dark;
  const body = new Mesh(), rnd = mulberry(o.seed || 5);
  lmBlob(body, [0, 29, -1], [9.6, 7.2, 9.6], skin, 2, 0.16);                                           // pelvis
  lmBlob(body, [0, 38.5, 1.4], [o.gut ? 12.5 : 8.6, o.gut ? 12.5 : 9.2, o.gut ? 11 : 7.8], lmPale(skin, skinL, 0.8), 3, o.gut ? 0.3 : 0.18);   // belly
  lmBlob(body, [0, 49, o.hunch ? 2 : 3.5], [12.6, 10.6, 9.6], back, 4, 0.16);                          // chest
  for (const s of [-1, 1]) {
    lmBlob(body, [s * 5.6, 48, 9], [5.8, 4.8, 4.2], skin, 6 + s, 0.14);                                // pectorals
    lmBlob(body, [s * 11.5, 52.5, 3], [5.6, 5.2, 5.4], back, 8 + s, 0.14);                             // shoulders
    lmBlob(body, [s * 6, 50, -4], [6, 6.4, 4], back, 10 + s, 0.16);                                    // back muscle
  }
  lmLimb(body, [[0, 53, 5], [0, 58, 9], [0, 59.6, 11.6]], [6.8, 5.2, 4.6], skin, 16);                  // thick neck
  if (o.belt) { lmLimb(body, [[-9.6, 33, 4], [0, 33, 10.2], [9.6, 33, 4]], [1.5, 1.7, 1.5], o.belt, 8, 16); }
  if (o.extraBody) o.extraBody(body, rnd);
  const arm = new Mesh();
  lmBlob(arm, [0, 0.5, 0], [5.6, 5.2, 5.6], back, 31, 0.1);
  lmLimb(arm, [[0, 1, 0], [0, -6, 1.2], [0, -11, 3.8]], [4.8, 4.5, 3.6], skin, 14, 18);              // upper arm
  lmLimb(arm, [[0, -11, 3.8], [0, -13, 9], [0, -12, 14.5]], [3.6, 3.2, 2.7], skin, 12, 18);          // forearm
  lmBlob(arm, [0, -12, 15.6], [2.9, 2.7, 3.3], dark, 33, 0.1, 2.6, 14, 10);
  for (const x of [-1.6, -0.5, 0.6, 1.7]) lmSpike(arm, [x, -12.6, 17.2], [0, -0.4, 1], 2.6, 0.55, o.claw || dark, 5);
  const leg = new Mesh();
  lmBlob(leg, [0, 1, 0], [7.6, 7, 7.6], skin, 41, 0.12);
  lmLimb(leg, [[0, 3.5, 0], [0, -6, 2.2], [0, -14, 3.2], [0, -21, -0.3], [0, -25.5, 1.2]], [7.4, 6.6, 5.4, 4.2, 3.8], lmPale(skin, skinL, 0.4), 16);
  lmBlob(leg, [0, -26.7, 5.5], [4.9, 2.4, 7.6], dark, 43, 0.1, 2.6, 16, 10);
  for (const x of [-2.4, 0, 2.4]) lmSpike(leg, [x, -27, 12], [0, -0.1, 1], 2.4, 0.8, o.claw || dark, 5);
  Object.assign(m, { [pre + 'Body']: body, [pre + 'Arm']: arm, [pre + 'Leg']: leg });
  return { body, arm, leg };
}

LAND_BOSSES.surtr.meshes = (m) => {
  const D = DETAIL; DETAIL = 1;
  const o = { skin: [0.12, 0.04, 0.03], skinL: [0.19, 0.065, 0.045], back: [0.075, 0.028, 0.026], dark: [0.04, 0.025, 0.025], belt: [0.08, 0.07, 0.07], claw: [0.85, 0.7, 0.4], seed: 11 };
  const glow = new Mesh(), rnd = mulberry(23);
  o.extraBody = (body) => {
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) body.fin([[s * 8, 34 - k * 1.6, 3 + k * 0.4], [s * 12, 29 - k * 3.4, 6 + k * 1.6], [s * 6.4, 33 - k * 1.6, 8]], [0.1, 0.09, 0.09]);   // armoured skirt plates
    lmBlob(body, [0, 33, 8.4], [3, 2.4, 1.4], [0.7, 0.4, 0.1], 5, 0.1, 2, 10, 8);                                                                      // belt buckle
  };
  lmGiant(m, 's', o);
  const chest = [[0, 49, 3.5], [12.6, 10.6, 9.6]], belly = [[0, 38.5, 1.4], [8.6, 9.2, 7.8]], pelvis = [[0, 29, -1], [9.6, 7.2, 9.6]];
  for (let k = 0; k < 18; k++) lmCrack(glow, ...(k % 3 === 0 ? pelvis : k % 3 === 1 ? belly : chest), rnd() * 6.28, 0.4 + rnd() * 1.9, 8, rnd, 0.55, 1.12);        // lava cracks through the skin
  for (const s of [-1, 1]) { lmCrack(glow, [s * 11.5, 52.5, 3], [5.6, 5.2, 5.4], rnd() * 6.28, 0.6 + rnd(), 5, rnd, 0.45, 1.12); lmCrack(glow, [s * 7, 14, 2], [6.6, 14, 6.4], rnd() * 6.28, 0.6 + rnd(), 6, rnd, 0.5, 1.1); }
  m.sCracks = glow;
  const head = new Mesh(), skin = o.skin;
  lmBlob(head, [0, 1.2, 4], [5, 4.4, 5.8], skin, 12, 0.1);                                             // skull
  lmBlob(head, [0, 0.4, 9.4], [3.6, 2.8, 4.8], skin, 14, 0.1);                                         // muzzle
  lmBlob(head, [0, -2, 8], [3.5, 1.4, 6.6], o.dark, 15, 0.08, 2, 16, 10);                              // jaw
  lmBlob(head, [0, 1.8, 11.6], [1.3, 1.2, 1.2], skin, 16, 0.1, 2, 10, 8);                              // nose
  for (const s of [-1, 1]) {
    lmBlob(head, [s * 2.4, 2.8, 8], [2.2, 1.2, 2.6], o.back, 20 + s, 0.1, 2, 12, 8);                    // heavy brow
    lmLimb(head, [[s * 3, 4.4, 1.5], [s * 5.8, 8.4, -1.5], [s * 4.4, 13.4, -3.6]], [1.5, 1, 0.1], [0.1, 0.05, 0.05], 8);   // horns
    lmSpike(head, [s * 2, -1.4, 11.4], [s * 0.2, 1, 0.3], 4.4, 0.7, [0.88, 0.72, 0.42]);                 // tusks
  }
  m.sHead = head;
  const flame = new Mesh();
  for (let k = 0; k < 11; k++) { const a = k / 10 * Math.PI * 1.1 - Math.PI * 0.05, h = 5 + (k % 3) * 2; lmLimb(flame, [[Math.cos(a) * 3.4, 3 + Math.sin(a) * 2.4, 0.4], [Math.cos(a) * 5.4, 8 + Math.sin(a) * 4 + k % 2, -2.6], [Math.cos(a) * 4, 14 + h * 0.4, -5.4]], [1.9, 1.1, 0.05], [1, 1, 1], 7, 12); }
  for (let k = 0; k < 6; k++) lmLimb(flame, [[(k - 2.5) * 0.9, -2.8, 9], [(k - 2.5) * 1.5, -7.6, 8.6], [(k - 2.5) * 1.1, -12.5, 6.6]], [1.3, 0.9, 0.05], [1, 1, 1], 6, 12);
  m.sFlame = flame;
  const armR = new Mesh();
  lmBlob(armR, [0, 0.5, 0], [5.6, 5.2, 5.6], o.back, 31, 0.1);
  lmLimb(armR, [[0, 1, 0], [0, -6, 1.2], [0, -11, 3.8]], [4.8, 4.5, 3.6], skin, 14, 18); lmLimb(armR, [[0, -11, 3.8], [0, -13, 9], [0, -12, 14.5]], [3.6, 3.2, 2.7], skin, 12, 18);
  lmBlob(armR, [0, -12, 15.6], [3, 2.8, 3.4], o.dark, 33, 0.1, 2.6, 14, 10);
  m.sArmR = armR;
  const blade = new Mesh();                                                                              // a sword as tall as the giant, held point-up
  blade.box([0, 29, 15.6], [1.9, 0, 0], [0, 40.5, 0], [0, 0, 0.55], [1, 1, 1]);
  blade.box([0, 29, 15.6], [0.7, 0, 0], [0, 40, 0], [0, 0, 0.8], [1, 1, 1]);
  blade.box([0, -9, 15.6], [6.4, 0, 0], [0, 1.1, 0], [0, 0, 1.4], [0.65, 0.5, 0.25]); blade.box([0, -12.4, 15.6], [1.1, 0, 0], [0, 3.6, 0], [0, 0, 1.1], [0.35, 0.2, 0.1]);
  m.sBlade = blade;
  DETAIL = D;
};

LAND_BOSSES.balor.meshes = (m) => {
  const D = DETAIL; DETAIL = 1;
  const o = { skin: [0.17, 0.2, 0.13], skinL: [0.28, 0.3, 0.2], back: [0.12, 0.15, 0.1], dark: [0.06, 0.08, 0.05], gut: true, hunch: true, belt: [0.3, 0.2, 0.12], claw: [0.7, 0.68, 0.55], seed: 31 };
  o.extraBody = (body, rnd) => { for (let k = 0; k < 26; k++) { const u = rnd() * 6.28, v = 0.5 + rnd() * 2, c = rnd() < 0.5 ? [[0, 38.5, 1.4], [12.5, 12.5, 11]] : [[0, 49, 2], [12.6, 10.6, 9.6]]; lmBlob(body, lmOnEllipsoid(c[0], c[1], u, v, 0.97), [0.9 + rnd(), 0.9 + rnd() * 0.6, 0.9 + rnd()], [0.32, 0.34, 0.24], k, 0.2, 3, 8, 6); }    // warts
    for (let k = 0; k < 6; k++) lmLimb(body, [[-9, 36 - k * 1.2, 7 + k * 0.8], [0, 34 - k * 1.2, 12.5 + k * 0.6], [9, 36 - k * 1.2, 7 + k * 0.8]], [0.5, 0.7, 0.5], o.back, 6, 12); };      // folds of the belly
  lmGiant(m, 'b', o);
  const head = new Mesh();
  lmBlob(head, [0, 1, 5.5], [6.9, 6, 6.8], o.skin, 12, 0.16);                                            // a heavy skull
  lmBlob(head, [0, -2.8, 8.6], [5, 2.6, 5.6], o.dark, 13, 0.12, 2, 16, 10);                              // underslung jaw
  lmBlob(head, [0, 2.8, 10.6], [3.9, 3.4, 1.8], [0.04, 0.04, 0.04], 14, 0.05, 2, 14, 10);               // the great eye socket
  lmBlob(head, [0, 0.8, 12], [1.6, 1.2, 1.2], o.skin, 15, 0.15, 2, 10, 8);                              // nose
  lmLimb(head, [[-6.6, 4.2, 6], [0, 6.8, 10.4], [6.6, 4.2, 6]], [1.2, 1.5, 1.2], o.back, 8, 20);       // brow ridge
  for (const s of [-1, 1]) {
    lmLimb(head, [[s * 6.2, 0.4, 5.8], [s * 9.4, 3.6, 5], [s * 8.2, -1, 2.8]], [1.8, 1.4, 0.8], o.skin, 8, 14);   // big ears
    lmSpike(head, [s * 3, -3, 11.6], [s * 0.1, 1, 0.2], 5, 0.9, [0.82, 0.78, 0.6]);                                // tusks
    for (let k = 0; k < 4; k++) lmSpike(head, [s * (0.8 + k * 0.7), 5.6 + k * 0.1, 3 - k * 1.1], [0, 1, -0.2], 2.6, 0.5, o.back, 4);   // bristles
  }
  m.bHead = head;
  const club = new Mesh();
  lmLimb(club, [[0, -9, 15.6], [0, 10, 15.6], [0, 28, 15.6], [0, 40, 15.6]], [1.5, 2.3, 4.6, 5.8], [0.34, 0.23, 0.13], 12, 22);
  for (let k = 0; k < 16; k++) { const a = k * 0.8, y = 28 + (k % 4) * 3; lmSpike(club, [Math.cos(a) * 5, y, 15.6 + Math.sin(a) * 5], [Math.cos(a), 0.15, Math.sin(a)], 3.2, 0.75, [0.72, 0.7, 0.64]); }
  m.bClub = club;
  DETAIL = D;
};

LAND_BOSSES.gashadokuro.meshes = (m) => {
  const D = DETAIL; DETAIL = 1;
  const bone = [0.64, 0.6, 0.48], boneD = [0.46, 0.42, 0.33], dark = [0.04, 0.03, 0.03], tooth = [0.92, 0.88, 0.74];
  const body = new Mesh();
  const spine = lmSpline([[0, 27, -3], [0, 34, -2.5], [0, 42, 0.5], [0, 50, 4.5], [0, 56, 8.5], [0, 59.4, 11]], 26);
  spine.forEach((p, i) => { lmBlob(body, p, [2.9, 2.2, 2.9], i % 2 ? bone : boneD, 70 + i, 0.18, 3, 12, 9); if (i < 22) lmSpike(body, [p[0], p[1], p[2] - 2.2], [0, 0.2, -1], 2, 0.7, boneD, 5); });    // vertebrae with their spines
  lmBlob(body, [0, 28, -2], [9.4, 4, 6], bone, 80, 0.16);                                                                           // pelvis
  for (const s of [-1, 1]) lmBlob(body, [s * 8, 30, -2], [3.4, 6, 5.4], boneD, 82 + s, 0.16);                                         // iliac wings
  for (let i = 0; i < 10; i++) {                                                                                                     // ribs
    const y = 55 - i * 2.8, z = 7 - i * 0.2, w = 9.4 - Math.abs(i - 2.4) * 0.8 - i * 0.2;
    for (const s of [-1, 1]) lmLimb(body, [[s * 1.4, y, z - 1.4], [s * w * 0.55, y + 0.4, z + 1.8], [s * w, y - 0.4, z + 5.4], [s * w * 0.72, y - 2, z + 9.4], [s * 1.6, y - 2.4, z + 11.4]], [0.95, 0.9, 0.85, 0.75, 0.6], bone, 8, 20);
  }
  lmLimb(body, [[0, 54.5, 11.8], [0, 46, 13], [0, 38, 12.8]], [1.6, 1.4, 1.1], bone, 8, 14);                                         // sternum
  for (const s of [-1, 1]) { lmLimb(body, [[s * 1, 54.4, 7], [s * 6, 55.4, 7], [s * 12, 53.6, 4.6]], [1.3, 1.3, 1.5], bone, 8, 14); lmBlob(body, [s * 11.8, 53, 3.8], [2.6, 2.4, 2.6], boneD, 90 + s, 0.2, 3, 12, 9); lmBlob(body, [s * 8, 50, -3], [4.4, 6.4, 1.2], boneD, 92 + s, 0.18, 2.6, 14, 10); }   // collarbones, shoulder joints, shoulder blades
  const head = new Mesh();
  lmBlob(head, [0, 2, 5], [5.4, 5.2, 6], bone, 12, 0.08);                                                                            // cranium
  lmBlob(head, [0, -0.8, 9.2], [3.6, 2.6, 3.4], bone, 14, 0.06);                                                                     // upper jaw
  for (const s of [-1, 1]) {
    lmBlob(head, [s * 2.3, 2.3, 9.8], [1.7, 1.9, 1.1], dark, 20 + s, 0.04, 2, 12, 9);                                                // eye sockets
    lmBlob(head, [s * 4.2, -0.4, 7.2], [1.3, 1.1, 1.7], boneD, 22 + s, 0.1, 2, 10, 8);                                               // cheekbones
  }
  lmBlob(head, [0, 0.2, 11], [0.8, 1.2, 0.7], dark, 24, 0.04, 2, 8, 6);                                                              // nasal cavity
  lmLimb(head, [[-4, -2.6, 3.4], [-3.4, -3.4, 7.2], [0, -3.8, 9.4], [3.4, -3.4, 7.2], [4, -2.6, 3.4]], [0.9, 1.1, 1.3, 1.1, 0.9], boneD, 8, 24);   // jaw bone
  for (let k = 0; k < 8; k++) { const x = (k - 3.5) * 0.78; lmSpike(head, [x, -1.5, 11.2 - Math.abs(x) * 0.4], [0, -1, 0], 2, 0.42, tooth, 4); lmSpike(head, [x, -3.2, 10.2 - Math.abs(x) * 0.5], [0, 1, 0], 1.6, 0.38, tooth, 4); }
  m.gBody = body; m.gHead = head;
  const arm = new Mesh();
  lmBlob(arm, [0, 0.5, 0], [3.2, 3, 3.2], boneD, 100, 0.16, 3, 14, 10);
  lmLimb(arm, [[0, 1, 0], [0, -9, 2], [0, -15, 4]], [1.9, 1.6, 1.8], bone, 10, 18); lmBlob(arm, [0, -15.4, 4.2], [2.4, 2.2, 2.4], boneD, 101, 0.16, 3, 12, 9);
  lmLimb(arm, [[0, -15.4, 4.2], [0, -21, 6.6], [0, -25, 9]], [1.5, 1.2, 1.1], bone, 10, 16);
  for (let f = 0; f < 5; f++) { const x = (f - 2) * 1.15; lmLimb(arm, [[x, -25.2, 9.2], [x * 1.2, -28.4, 11.2], [x * 1.3, -31, 13]], [0.55, 0.45, 0.15], bone, 5, 10); lmBlob(arm, [x * 1.2, -28.2, 11], [0.6, 0.6, 0.6], boneD, f, 0.1, 2, 6, 5); }
  m.gArm = arm;
  const leg = new Mesh();
  lmBlob(leg, [0, 1.4, 0], [3.2, 3.2, 3.2], boneD, 110, 0.16, 3, 14, 10);
  lmLimb(leg, [[0, 2, 0], [0, -8, 1.4], [0, -15, 2.2]], [2.6, 1.9, 2.2], bone, 10, 20); lmBlob(leg, [0, -15.8, 2.4], [2.8, 2.4, 2.8], boneD, 111, 0.16, 3, 12, 9);
  lmLimb(leg, [[0, -15.8, 2.4], [0, -22, 1.6], [0, -28, 1.2]], [1.8, 1.4, 1.6], bone, 10, 20);
  lmBlob(leg, [0, -28.8, 4.6], [2.8, 1.2, 5.6], bone, 112, 0.12, 2.6, 14, 8);
  for (const x of [-1.4, 0, 1.4]) lmSpike(leg, [x, -29, 9.2], [0, -0.1, 1], 2.4, 0.5, boneD, 4);
  m.gLeg = leg;
  DETAIL = D;
};

// ---------------------------------------------------------------- lairs: where each beast sleeps (static scenery, built facing +z toward the middle of the map)
function lmLathe(mesh, pts, radii, colorT, sides = 30, n = 40) { mesh.tube(lmSpline(pts, n), lmRadii(radii, n), sides, colorT); }
const lmConeR = (prof, h) => { for (let i = 0; i < prof.length - 1; i++) if (h <= prof[i + 1][0]) return lerp(prof[i][1], prof[i + 1][1], (h - prof[i][0]) / (prof[i + 1][0] - prof[i][0])); return prof[prof.length - 1][1]; };
const lmSolidsStack = (h, y, halves, tops) => halves.map((hf, i) => [h.x - hf, h.z - hf, h.x + hf, h.z + hf, y - 1, y + tops[i]]);

LAND_BOSSES.surtr.lair = (m) => {                          // a volcano with a lava lake in its crater; he is inside
  const D = DETAIL; DETAIL = 1;
  const rnd = mulberry(901), mount = new Mesh(), glow = new Mesh(), ruin = new Mesh();
  const prof = [[-6, 178], [18, 152], [45, 108], [70, 70], [92, 42], [102, 46]];
  lmLathe(mount, prof.map(([y]) => [0, y, 0]), prof.map(([, r]) => r), (t) => lmMix([0.36, 0.3, 0.25], [0.18, 0.14, 0.12], t), 34);
  for (let i = 0; i < 90; i++) { const hh = rnd() * 92, a = rnd() * 6.28, r = lmConeR(prof, hh) * (0.96 + rnd() * 0.06), s = 4 + rnd() * 6; lmBlob(mount, [Math.cos(a) * r, hh, Math.sin(a) * r], [s, s * 0.7, s], lmMix([0.3, 0.24, 0.2], [0.16, 0.12, 0.11], hh / 92), i, 0.3, 2, 12, 9); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28, s = 7 + rnd() * 9; lmBlob(mount, [Math.cos(a) * 47, 100 + rnd() * 6, Math.sin(a) * 47], [s, s * 1.2, s], [0.07, 0.05, 0.05], 200 + i, 0.3, 2, 12, 9); }
  lmBlob(glow, [0, 98, 0], [40, 3, 40], [1, 0.2, 0.02], 7, 0.04, 2, 24, 8);                              // the lava lake
  for (let s = 0; s < 10; s++) { const a = s / 10 * 6.28 + rnd() * 0.4, pts = [96, 74, 50, 26, 3].map((hh, i) => [Math.cos(a + i * 0.12) * (lmConeR(prof, hh) + 1.5), hh, Math.sin(a + i * 0.12) * (lmConeR(prof, hh) + 1.5)]); lmLimb(glow, pts, [3.6, 3, 2.5, 2, 1.2], [1, 0.2, 0.02], 6, 16); }
  m.surtrLair = mount; m.surtrLairGlow = glow;
  for (let i = 0; i < 34; i++) { const a = rnd() * 6.28, r = 30 + rnd() * 120, s = 6 + rnd() * 13; lmBlob(ruin, [Math.cos(a) * r, s * 0.4, Math.sin(a) * r], [s, s * 0.7, s], [0.09, 0.07, 0.07], 300 + i, 0.3, 2, 12, 9); }
  m.surtrRuin = ruin;
  DETAIL = D;
};
Object.assign(LAND_BOSSES.surtr, { lairMeshes: [['surtrLair', 0, MAT.ROCK], ['surtrLairGlow', 1.9, MAT.RELIC]], lairR: 190, lairH: 55, ruin: true,
  lairSolids: (h, y) => lmSolidsStack(h, y, [147, 125, 92, 63, 40], [14, 34, 54, 74, 94]) });

LAND_BOSSES.behemoth.lair = (m) => {                       // a grassy hill with two tusks sticking out of it
  const D = DETAIL; DETAIL = 1;
  const rnd = mulberry(902), mound = new Mesh(), ruin = new Mesh();
  lmBlob(mound, [0, 8, 0], [128, 50, 128], (n) => lmMix([0.3, 0.26, 0.15], [0.2, 0.17, 0.1], smooth(0.2, -0.5, n[1])), 91, 0.12, 1.5, 40, 24);
  lmBlob(mound, [0, 36, -6], [60, 26, 66], [0.28, 0.24, 0.14], 92, 0.2, 2, 28, 16);
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = 30 + rnd() * 90, s = 6 + rnd() * 10; lmBlob(mound, [Math.cos(a) * r, 40 - r * 0.3 + rnd() * 6, Math.sin(a) * r], [s, s * 0.7, s], [0.34, 0.3, 0.26], 400 + i, 0.3, 2, 12, 9); }
  for (const s of [-1, 1]) { lmLimb(mound, [[s * 16, 30, 62], [s * 22, 52, 82], [s * 20, 72, 98]], [6.5, 4.4, 0.4], [0.9, 0.86, 0.72], 12, 20); lmLimb(mound, [[s * 34, 54, 20], [s * 52, 84, 8], [s * 46, 108, 22]], [7, 5, 0.4], [0.88, 0.84, 0.7], 12, 20); }   // tusk tips and horn tips
  m.behemothLair = mound;
  for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = 20 + rnd() * 140, s = 5 + rnd() * 12; lmBlob(ruin, [Math.cos(a) * r, s * 0.3, Math.sin(a) * r], [s, s * 0.6, s], [0.27, 0.22, 0.14], 500 + i, 0.3, 2, 12, 9); }
  m.behemothRuin = ruin;
  DETAIL = D;
};
Object.assign(LAND_BOSSES.behemoth, { lairMeshes: [['behemothLair', 0, MAT.ROCK]], lairR: 150, lairH: 40, ruin: true, lairSolids: (h, y) => lmSolidsStack(h, y, [118, 70], [20, 40]) });

LAND_BOSSES.fenrir.lair = (m) => {                         // a mountain-sized block of blue ice, spiked with shards, with the wolf frozen inside
  const D = DETAIL; DETAIL = 1;
  const rnd = mulberry(903), ice = new Mesh(), ruin = new Mesh(), c0 = [0.62, 0.8, 0.95], c1 = [0.82, 0.92, 1.0];
  lmBlob(ice, [0, 24, 0], [66, 50, 66], (n) => lmMix(c0, c1, smooth(-0.4, 0.8, n[1])), 93, 0.14, 1.8, 36, 22);
  for (let i = 0; i < 34; i++) { const a = rnd() * 6.28, r = 40 + rnd() * 34, len = 22 + rnd() * 34; lmSpike(ice, [Math.cos(a) * r, 2, Math.sin(a) * r], [Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5], len, 4 + rnd() * 3.5, lmMix(c0, c1, rnd()), 6); }
  for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, r = rnd() * 30; lmSpike(ice, [Math.cos(a) * r, 60 + rnd() * 8, Math.sin(a) * r], [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3], 18 + rnd() * 24, 4 + rnd() * 3, c1, 6); }
  m.fenrirLair = ice;
  for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, r = 15 + rnd() * 80; lmSpike(ruin, [Math.cos(a) * r, 0, Math.sin(a) * r], [rnd() - 0.5, 0.35 + rnd() * 0.3, rnd() - 0.5], 8 + rnd() * 18, 3 + rnd() * 3, lmMix(c0, c1, rnd()), 5); }
  m.fenrirRuin = ruin;
  DETAIL = D;
};
Object.assign(LAND_BOSSES.fenrir, { lairMeshes: [['fenrirLair', 0.12, MAT.PAINT]], lairR: 90, lairH: 40, ruin: true, lairSolids: (h, y) => lmSolidsStack(h, y, [58, 34], [26, 46]) });

LAND_BOSSES.cerberus.lair = (m) => {                       // a hell gate: two obsidian towers, a spiked arch, and a portal of fire
  const D = DETAIL; DETAIL = 1;
  const rnd = mulberry(904), gate = new Mesh(), rock = [0.08, 0.06, 0.06], portal = new Mesh();
  for (const s of [-1, 1]) {
    lmLimb(gate, [[s * 46, -4, 0], [s * 46, 40, 0], [s * 44, 78, 0], [s * 46, 104, 0]], [11, 9, 8.2, 9.4], rock, 14, 22);
    for (let k = 0; k < 9; k++) lmSpike(gate, [s * 46 + Math.cos(k * 0.7) * 8, 14 + k * 10, Math.sin(k * 0.7) * 8], [Math.cos(k * 0.7), 0.2, Math.sin(k * 0.7)], 10 + (k % 3) * 3, 2, rock, 5);
  }
  lmLimb(gate, [[-46, 104, 0], [-35, 122, 0], [0, 132, 0], [35, 122, 0], [46, 104, 0]], [8, 7, 7, 7, 8], rock, 12, 26);
  for (let k = 0; k < 9; k++) lmSpike(gate, [(k - 4) * 9, 128 - Math.abs(k - 4) * 2.2, 0], [0, 1, 0], 12 + (k === 4 ? 14 : 0), 2.6, rock, 5);
  lmBlob(gate, [0, 138, 0], [7, 6, 6], [0.7, 0.66, 0.55], 5, 0.06, 2, 14, 10);                               // a skull over the keystone
  for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 20 + rnd() * 90, s = 4 + rnd() * 8; lmBlob(gate, [Math.cos(a) * r, s * 0.3, 20 + Math.sin(a) * r], [s, s * 0.7, s], rock, 600 + i, 0.3, 2, 10, 8); }
  m.cerberusLair = gate;
  lmBlob(portal, [0, 0, 0], [44, 54, 1.8], [0.8, 0.1, 0.01], 9, 0.03, 2, 30, 20);
  const ring = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * 6.2832; ring.push([Math.cos(a) * 47, Math.sin(a) * 57, 0]); } portal.tube(ring, ring.map(() => 2.6), 6, [1, 0.3, 0.05]);
  m.cerberusPortal = portal;
  DETAIL = D;
};
Object.assign(LAND_BOSSES.cerberus, { lairMeshes: [['cerberusLair', 0, MAT.ROCK]], lairR: 130, lairH: 60,
  lairSolids: (h, y, yaw) => [-1, 1].map((s) => { const px = h.x + Math.cos(yaw) * 46 * s, pz = h.z - Math.sin(yaw) * 46 * s; return [px - 9, pz - 9, px + 9, pz + 9, y - 1, y + 104]; }) });

LAND_BOSSES.balor.lair = (m) => {                          // a stone altar in a ring of stones; he lies chained on it
  const D = DETAIL; DETAIL = 1;
  const slab = new Mesh(), chains = new Mesh(), stone = [0.42, 0.42, 0.4];
  slab.box([0, 2.5, -30], [18, 0, 0], [0, 2.5, 0], [0, 0, 40], stone); slab.box([0, 0.5, -30], [22, 0, 0], [0, 1, 0], [0, 0, 44], [0.3, 0.3, 0.28]);
  for (let k = 0; k < 8; k++) slab.box([(k % 2 ? 1 : -1) * 20, 8, -6 - k * 8], [1.2, 0, 0], [0, 5, 0], [0, 0, 1.2], [0.5, 0.2, 0.7]);        // glowing runes down the sides
  m.balorLair = slab;
  for (const z of [-10, -26, -42]) { lmLimb(chains, [[-17, 0, z], [-13, 14, z], [0, 20, z], [13, 14, z], [17, 0, z]], [1.4, 1.4, 1.4, 1.4, 1.4], [1, 1, 1], 6, 22); for (let l = 0; l < 10; l++) lmBlob(chains, [-16 + l * 3.2, 14 + Math.sin(l * 0.6) * 4, z], [1.6, 1.2, 0.5], [1, 1, 1], l, 0.05, 2, 8, 6); }
  m.balorChains = chains;
  DETAIL = D;
};
Object.assign(LAND_BOSSES.balor, { lairMeshes: [['balorLair', 0.3, MAT.ROCK]], lairR: 60, lairH: 10,
  lairSolids: (h, y, yaw) => [[h.x - Math.sin(yaw) * 30 - 30, h.z - Math.cos(yaw) * 30 - 30, h.x - Math.sin(yaw) * 30 + 30, h.z - Math.cos(yaw) * 30 + 30, y - 1, y + 5]] });

LAND_BOSSES.gashadokuro.lair = (m) => {                    // a mass grave: a pit of bones, with the dead heaped round it
  const D = DETAIL; DETAIL = 1;
  const rnd = mulberry(905), pit = new Mesh(), ruin = new Mesh(), bone = [0.72, 0.68, 0.55], boneD = [0.5, 0.46, 0.36];
  lmBlob(pit, [0, 2, 0], [78, 7, 78], [0.16, 0.13, 0.1], 94, 0.2, 2, 28, 12);
  for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, r = rnd() * 64, len = 8 + rnd() * 26; lmSpike(pit, [Math.cos(a) * r, 4, Math.sin(a) * r], [rnd() - 0.5, 1, rnd() - 0.5], len, 1.4 + rnd() * 1.6, rnd() < 0.5 ? bone : boneD, 5); }
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = rnd() * 60; lmBlob(pit, [Math.cos(a) * r, 5 + rnd() * 6, Math.sin(a) * r], [3.6, 3.2, 4], bone, 700 + i, 0.1, 2, 12, 9); lmBlob(pit, [Math.cos(a) * r, 5 + rnd() * 6, Math.sin(a) * r + 3.4], [1.6, 1.2, 1], [0.05, 0.04, 0.04], 800 + i, 0.05, 2, 8, 6); }
  for (let i = 0; i < 18; i++) { const a = rnd() * 6.28, r = 10 + rnd() * 60, y0 = 3 + rnd() * 4; lmLimb(pit, [[Math.cos(a) * r, y0, Math.sin(a) * r], [Math.cos(a) * r + 4, y0 + 9, Math.sin(a) * r], [Math.cos(a) * r + 9, y0 + 3, Math.sin(a) * r + 2]], [0.9, 0.8, 0.5], bone, 6, 10); }
  m.gashadokuroLair = pit;
  for (let i = 0; i < 24; i++) { const a = rnd() * 6.28, r = 10 + rnd() * 90; lmSpike(ruin, [Math.cos(a) * r, 1, Math.sin(a) * r], [rnd() - 0.5, 0.4, rnd() - 0.5], 6 + rnd() * 12, 1.2 + rnd(), bone, 5); }
  m.gashadokuroRuin = ruin;
  DETAIL = D;
};
Object.assign(LAND_BOSSES.gashadokuro, { lairMeshes: [['gashadokuroLair', 0, MAT.ROCK]], lairR: 100, lairH: 20, ruin: true });
