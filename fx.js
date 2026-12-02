// Boss attack effects (spikes, blades, bolts, beams, vortexes) and the serpent models that tell the big snakes apart.
// Everything is a handful of instanced shapes. Shares globals with myths.js / legends.js / boss.js at run time.
'use strict';

// ---------------------------------------------------------------- models (names start with w_ so they get no far version)
function fxMeshes() {
  const M = {};
  const one = [1, 1, 1];
  // building blocks, all along +z with length 1 and tinted by the instance
  const spike = new Mesh(); spike.tube([[0, 0, 0], [0, 0, 0.5], [0, 0, 1]], [0.17, 0.09, 0.0], 6, one); M.w_spike = spike;
  const shard = new Mesh(); shard.tube([[0, 0, -0.5], [0, 0, -0.1], [0, 0, 0.5]], [0.0, 0.1, 0.0], 5, one); M.w_shard = shard;
  const beam = new Mesh(); beam.tube([[0, 0, -0.5], [0, 0, -0.38], [0, 0, 0.38], [0, 0, 0.5]], [0.04, 0.11, 0.11, 0.04], 7, one); M.w_beam = beam;
  const blade = new Mesh();                         // a curved wall of water, bright at its rim, leading with its middle
  for (const [back, dim] of [[0, 1], [-0.22, 0.55]]) blade.surface(22, 6, (u, v) => {
    const x = (u * 2 - 1) * 1.1, k = Math.sqrt(Math.max(0, 1 - (x / 1.1) ** 2)), h = 0.62 * k * (1 - back * 0.5), y = (v - 0.5) * 2 * h;
    const edge = Math.max(Math.abs(v - 0.5) * 2, Math.abs(u * 2 - 1)), b = (0.3 + 1.5 * Math.pow(edge, 2.2)) * dim;
    return { p: [x, y, 0.3 - 0.5 * x * x + back], c: [b, b, b] };
  });
  M.w_blade = blade;
  const chev = new Mesh();                          // a flat arrowhead on the water, pointing +z
  chev.fin([[0, 0, 0.5], [0.55, 0, -0.35], [0.28, 0, -0.35], [0, 0, 0.12], [-0.28, 0, -0.35], [-0.55, 0, -0.35]], one);
  M.w_chev = chev;

  // ---- Leviathan: an armoured sea dragon, charcoal plates and ember seams
  const ember = [1.0, 0.42, 0.08], ivory = [0.88, 0.84, 0.7];
  const plate = (n) => (noise3d(n[0] * 6, n[1] * 6, n[2] * 6) > 0.6 ? [0.42, 0.2, 0.12] : [0.13, 0.08, 0.07]);
  const lh = new Mesh();
  lh.ellipsoid([0, 0.1, 0], [1.5, 1.2, 2.2], plate, 22, 16);
  lh.ellipsoid([0, 0.2, 2.7], [1.1, 0.6, 1.8], plate, 18, 12);
  lh.ellipsoid([0, -0.85, 2.2], [0.95, 0.3, 1.9], [0.2, 0.12, 0.1], 14, 10);
  lh.tube([[0, 1.3, -0.6], [0, 1.25, 0.6], [0, 0.95, 1.7]], [0.07, 0.07, 0.05], 5, ember);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      lh.tube([[s * (1.0 - k * 0.1), 0.8 + k * 0.1, 0.3 - k * 0.7], [s * (1.8 - k * 0.2), 1.5 + k * 0.1, -1.0 - k * 0.7], [s * (2.0 - k * 0.3), 1.6, -2.4 - k * 0.8]], [0.34 - k * 0.07, 0.2, 0.0], 6, plate);
    }
    lh.ellipsoid([s * 0.75, 0.75, 1.5], [0.5, 0.18, 0.55], [0.1, 0.06, 0.05], 10, 6);              // heavy brow
    for (let k = 0; k < 6; k++) {
      lh.tube([[s * (0.7 - k * 0.04), 0.35, 2.0 + k * 0.4], [s * (0.68 - k * 0.04), -0.35, 2.05 + k * 0.4]], [0.12, 0.0], 5, ivory);
      lh.tube([[s * (0.6 - k * 0.04), -0.75, 1.7 + k * 0.38], [s * (0.6 - k * 0.04), -0.1, 1.75 + k * 0.38]], [0.1, 0.0], 5, ivory);
    }
    lh.tube([[s * 1.1, -0.5, 1.6], [s * 1.7, -1.1, 1.9]], [0.2, 0.0], 5, plate);                    // cheek spikes
  }
  lh.tube([[0, -1.05, 3.0], [0, -1.7, 3.5]], [0.2, 0.0], 5, plate);
  M.w_levHead = lh;
  const ls = new Mesh();
  ls.ellipsoid([0, 0, 0], [0.62, 0.62, 1], (n) => (n[1] < -0.45 ? [0.5, 0.35, 0.22] : plate(n)), 12, 10);
  for (let k = -1; k <= 1; k++) ls.tube([[0, 0.5, k * 0.45], [0, 1.45, k * 0.45 - 0.35]], [0.17, 0.0], 5, plate);
  for (const s of [-1, 1]) ls.tube([[s * 0.5, 0.15, 0.1], [s * 1.2, 0.4, -0.3]], [0.12, 0.0], 5, plate);
  ls.tube([[0, 0.62, -0.3], [0, 0.6, 0.4]], [0.05, 0.05], 5, ember);
  M.w_levSeg = ls;

  // ---- Jormungandr: a hooded world serpent, gold-banded green, with a cobra's frill
  const gold = [0.95, 0.75, 0.2], hood = [0.1, 0.4, 0.2];
  const jh = new Mesh();
  jh.ellipsoid([0, 0, 0], [1.1, 0.95, 1.9], (n) => (noise3d(n[0] * 8, n[1] * 8, n[2] * 8) > 0.66 ? [0.3, 0.6, 0.2] : [0.1, 0.26, 0.1]), 22, 16);
  jh.ellipsoid([0, -0.1, 2.0], [0.8, 0.5, 1.4], [0.12, 0.3, 0.12], 16, 10);
  jh.ellipsoid([0, -0.65, 1.7], [0.6, 0.22, 1.3], [0.75, 0.7, 0.4], 12, 8);
  for (const s of [-1, 1]) {
    jh.fin([[s * 0.8, 0.5, -0.1], [s * 3.2, 2.5, -1.3], [s * 4.6, 0.9, -1.9], [s * 4.2, -1.2, -1.8], [s * 2.6, -2.0, -1.2], [s * 0.8, -0.5, -0.1]], hood);
    for (const [x, y] of [[3.2, 2.4], [4.4, 0.9], [4.0, -1.1], [2.6, -1.9]]) jh.tube([[s * 0.9, 0.0, -0.15], [s * x, y, -1.3]], [0.1, 0.0], 5, gold);   // frill ribs
    jh.tube([[s * 0.35, -0.2, 2.4], [s * 0.4, -1.9, 2.55]], [0.14, 0.0], 5, ivory);                                                         // fangs
    jh.tube([[s * 0.5, 0.55, 1.5], [s * 1.2, 1.4, 0.7], [s * 1.6, 1.9, -0.3]], [0.16, 0.1, 0.0], 5, gold);                                   // brow crest
  }
  jh.tube([[0, -0.4, 2.9], [0, -0.45, 4.3]], [0.05, 0.04], 5, [0.9, 0.1, 0.15]);                                                             // forked tongue
  jh.tube([[0, -0.45, 4.3], [0.4, -0.45, 5.0]], [0.04, 0.0], 5, [0.9, 0.1, 0.15]);
  jh.tube([[0, -0.45, 4.3], [-0.4, -0.45, 5.0]], [0.04, 0.0], 5, [0.9, 0.1, 0.15]);
  M.w_jorHead = jh;
  const js = new Mesh();
  js.ellipsoid([0, 0, 0], [0.64, 0.64, 1], (n) => (n[1] < -0.5 ? [0.8, 0.75, 0.45] : Math.abs(Math.sin(n[2] * 4.2)) > 0.72 ? gold : [0.1, 0.28, 0.1]), 14, 10);
  M.w_jorSeg = js;

  // ---- Tiamat: purple-black heads with great ram horns and barbed necks
  const th = new Mesh(), hide = (n) => (noise3d(n[0] * 7, n[1] * 7, n[2] * 7) > 0.64 ? [0.45, 0.15, 0.4] : [0.22, 0.07, 0.2]);
  th.ellipsoid([0, 0, 0], [0.7, 0.6, 1.0], hide, 16, 12);
  th.ellipsoid([0, -0.05, 1.1], [0.45, 0.32, 0.8], hide, 12, 8);
  th.ellipsoid([0, -0.42, 0.9], [0.38, 0.14, 0.7], [0.15, 0.05, 0.14], 10, 6);
  for (const s of [-1, 1]) {
    th.tube([[s * 0.45, 0.35, -0.2], [s * 1.2, 0.75, -0.5], [s * 1.65, 0.15, -0.15], [s * 1.3, -0.45, 0.3]], [0.26, 0.2, 0.12, 0.0], 7, [0.75, 0.68, 0.5]);   // ram horns
    th.tube([[s * 0.2, 0.55, -0.4], [s * 0.35, 1.2, -1.0]], [0.12, 0.0], 5, hide);
    for (let k = 0; k < 3; k++) th.tube([[s * (0.2 - k * 0.04), -0.1, 0.9 + k * 0.3], [s * (0.2 - k * 0.04), -0.55, 0.95 + k * 0.3]], [0.07, 0.0], 5, ivory);
  }
  th.tube([[0, 0.5, -0.5], [0, 1.2, -1.2]], [0.14, 0.0], 5, hide);
  M.w_tiaHead = th;
  const ts = new Mesh();
  ts.ellipsoid([0, 0, 0], [0.6, 0.6, 1], hide, 10, 8);
  ts.tube([[0, 0.5, 0.2], [0, 1.2, -0.3]], [0.16, 0.0], 5, [0.75, 0.68, 0.5]);
  for (const s of [-1, 1]) ts.tube([[s * 0.45, 0.2, -0.1], [s * 1.0, 0.55, -0.5]], [0.1, 0.0], 5, [0.75, 0.68, 0.5]);
  M.w_tiaSeg = ts;
  return M;
}

// ---------------------------------------------------------------- effect helpers (all take the usual inst / push)
const FX_UP = [0, 1, 0];
const fxAt = (inst, push, mesh, p, size, dir, col, emi, roll = 0) => { const [y, pt] = dirAngles(dir); push(mesh, inst(p, size, y, pt, roll, 0, col, 0, MAT.RELIC, emi)); };
const fxHash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const fxMix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// a burst of spikes from the ground: growth 0..1
function fxSpikes(inst, push, c, radius, n, height, growth, col) {
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + fxHash(i) * 0.6, r = radius * (0.25 + fxHash(i + 40) * 0.75), k = 0.5 + fxHash(i + 80) * 0.5;
    const out = [Math.cos(a), 0, Math.sin(a)];
    fxAt(inst, push, 'w_spike', V3.add(c, V3.scl(out, r)), height * k * growth, V3.norm(V3.add(FX_UP, V3.scl(out, 0.35))), col, 1.8);
  }
}
// a crown of spikes with a crack of light inside: marks where a blow will land
function fxCrown(inst, push, c, radius, growth, col) {
  fxSpikes(inst, push, c, radius, 16, 4.2, growth, col);
  for (let i = 0; i < 6; i++) fxAt(inst, push, 'w_spike', V3.add(c, [Math.cos(i * 1.047) * radius * 0.4, 0, Math.sin(i * 1.047) * radius * 0.4]), 1.5 * growth, FX_UP, fxMix(col, [1, 1, 1], 0.5), 2.6);
}
// a jagged line of lightning from top to bottom, with a fork
function fxBolt(inst, push, top, bot, col, seed, thick = 1) {
  const n = 14;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, j = Math.sin(t * Math.PI) * 1.6;
    pts.push([lerp(top[0], bot[0], t) + (fxHash(seed + i) - 0.5) * j * 2, lerp(top[1], bot[1], t), lerp(top[2], bot[2], t) + (fxHash(seed + i + 50) - 0.5) * j * 2]);
  }
  const seg = (a, b, w, c, e) => { const d = V3.sub(b, a), l = V3.len(d) || 1; fxAt(inst, push, 'w_shard', V3.scl(V3.add(a, b), 0.5), Math.max(l * 1.15, w * 5), d, c, e); };
  for (let i = 0; i < n; i++) { seg(pts[i], pts[i + 1], thick, col, 3); seg(pts[i], pts[i + 1], thick * 0.4, [1, 1, 1], 4); }
  const f = pts[5];
  let q = f;
  for (let i = 1; i <= 4; i++) { const nq = [q[0] + (fxHash(seed + 99) - 0.3) * 2.6, q[1] - 2 - fxHash(seed + i) * 1.5, q[2] + (fxHash(seed + 77) - 0.5) * 2.6]; seg(q, nq, thick * 0.6, col, 3); q = nq; }
}
// a thick beam: coloured glow around a white core, crackling
function fxBeam(inst, push, a, b, width, col, t) {
  const d = V3.sub(b, a), len = V3.len(d) || 1, dir = V3.scl(d, 1 / len), side = V3.norm(V3.cross(dir, FX_UP)), up = V3.cross(side, dir);
  for (const [w, c, e] of [[width, col, 2.0], [width * 0.45, [1, 0.95, 0.9], 3.6]]) {
    const L = w * 4.6, n = Math.ceil(len / L);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, wob = Math.sin(i * 1.7 - t * 30) * w * 0.22, wob2 = Math.cos(i * 2.3 - t * 26) * w * 0.22;
      const p = V3.add(V3.add(a, V3.scl(d, u)), V3.add(V3.scl(side, wob), V3.scl(up, wob2)));
      fxAt(inst, push, 'w_beam', p, L * 1.3, dir, c, e);
    }
  }
}
// arrowheads marching down a lane: where something is about to charge
function fxLane(inst, push, from, dir, len, t, col) {
  const n = Math.floor(len / 3.4);
  for (let i = 1; i <= n; i++) {
    const k = i / n, pulse = Math.max(0, Math.sin(t * 9 - i * 0.9));
    fxAt(inst, push, 'w_chev', V3.add(from, V3.scl(dir, i * 3.4)), 1.5 + pulse * 0.9, dir, fxMix([0.5, 0.05, 0.03], col, pulse), 1.2 + pulse * 2 - k * 0.5);
  }
}
// a standing crescent travelling along dir
function fxBlade(inst, push, c, dir, size, col, roll = 0) { fxAt(inst, push, 'w_blade', c, size, dir, col, 2.2, roll); }
// a spinning fan of crescents, a saw blade of water
function fxBladeFan(inst, push, c, dir, radius, n, rot, col) {
  const u = V3.norm(V3.cross(dir, FX_UP)), v = V3.cross(u, dir);
  for (let k = 0; k < n; k++) {
    const a = rot + k / n * 6.283, p = V3.add(c, V3.add(V3.scl(u, Math.cos(a) * radius), V3.scl(v, Math.sin(a) * radius)));
    fxAt(inst, push, 'w_blade', p, 2 + radius * 0.35, dir, col, 2.4, a + 1.57);
  }
}
// a comet: bright head, shard body, trailing sparks
function fxShot(inst, push, p, v, col, size) {
  const d = V3.norm(v);
  fxAt(inst, push, 'w_shard', V3.sub(p, V3.scl(d, size * 0.9)), size * 3.4, d, col, 2.0);
  fxAt(inst, push, 'w_spike', V3.sub(p, V3.scl(d, size * 1.8)), size * 2.6, V3.scl(d, -1), fxMix(col, [0.2, 0.05, 0.05], 0.5), 1.2);
  push('orb', inst(p, size * 0.5, 0, 0, 0, 0, [1, 0.95, 0.9], 0, MAT.RELIC, 3.2));
}
// shards streaming in towards a point: something is being pulled in
function fxVortex(inst, push, c, from, t, col, radius = 20, n = 30) {
  const axis = V3.norm(V3.sub(from, c)), u = V3.norm(V3.cross(axis, FX_UP)), v = V3.cross(u, axis);
  for (let i = 0; i < n; i++) {
    const f = (i / n + t * 0.55) % 1, r = radius * (1 - f) + 0.8, a = i * 2.4 + t * 4 + f * 5, h = f * radius * 0.7;
    const p = V3.add(V3.add(c, V3.scl(axis, h)), V3.add(V3.scl(u, Math.cos(a) * r), V3.scl(v, Math.sin(a) * r)));
    fxAt(inst, push, 'w_shard', p, 0.9 + (1 - f) * 0.8, V3.sub(c, p), fxMix(col, [1, 1, 1], f * 0.4), 1.6 + f);
  }
}
// spines bursting out of a spreading shell, aimed away from its centre; only the part facing `toward`
function fxShell(inst, push, c, toward, radius, spread, col, n = 56) {
  const axis = V3.norm(V3.sub(toward, c)), u = V3.norm(V3.cross(axis, FX_UP)), v = V3.cross(u, axis);
  for (let i = 0; i < n; i++) {
    const a = i * 2.399, k = Math.sqrt((i + 0.5) / n) * spread, dir = V3.norm(V3.add(V3.scl(axis, Math.cos(k)), V3.add(V3.scl(u, Math.sin(k) * Math.cos(a)), V3.scl(v, Math.sin(k) * Math.sin(a)))));
    fxAt(inst, push, 'w_spike', V3.add(c, V3.scl(dir, radius)), 1.4 + radius * 0.07, dir, col, 2.0);
  }
}
// spikes radiating from a point: where a beam or bolt lands
function fxStar(inst, push, c, size, col, t) {
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + t * 6, b = fxHash(i) * 2 - 1, d = V3.norm([Math.cos(a), b, Math.sin(a)]);
    fxAt(inst, push, 'w_spike', c, size * (0.6 + fxHash(i + 5) * 0.8 + Math.sin(t * 22 + i) * 0.15), d, col, 3);
  }
}
// embers drifting off a monster: cheap menace
function fxAura(p, col, rate = 0.5) {
  if (Math.random() < rate) spark([p[0] + (Math.random() - 0.5) * 4, p[1] + (Math.random() - 0.5) * 3, p[2] + (Math.random() - 0.5) * 4], col, 1);
}
