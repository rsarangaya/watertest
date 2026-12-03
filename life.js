// More sea life (big whales, orcas, whale sharks, deep creatures...) and a green island with farm animals.
// Shares globals with world.js / wildlife.js / main.js at run time. Models are built once and instanced.
'use strict';


// ---------------------------------------------------------------- models (all names start with w_ )
function lifeMeshes() {
  const M = {};
  const dark = [0.12, 0.1, 0.09], pink = [0.95, 0.68, 0.7], cream = [0.96, 0.93, 0.85];
  const hoofLegs = (m, spots, r, top, col) => {
    for (const [x, z] of spots) {
      m.tube([[x, top, z], [x, 0.14, z]], [r, r * 0.8], 6, col);
      m.tube([[x, 0.16, z], [x, 0, z]], [r * 0.85, r * 0.95], 6, dark);
    }
  };
  const eyes = (m, x, y, z, r) => { for (const s of [-1, 1]) { m.ellipsoid([s * x, y, z], [r, r * 1.15, r], [0.03, 0.03, 0.03], 8, 6); m.ellipsoid([s * x * 1.02, y + r * 0.35, z + r * 0.5], [r * 0.35, r * 0.35, r * 0.3], [1, 1, 1], 6, 4); } };

  // farm animals are built in parts so they can graze, look around and walk: a body, a head that pivots at the neck, and a leg (used four times)
  const rel = (o) => (p) => [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
  const P3 = (m, o) => ({ e: (c, r, col, a, b, f) => m.ellipsoid(rel(o)(c), r, col, a, b, f), t: (pts, r, s, col) => m.tube(pts.map(rel(o)), r, s, col) });
  const face = (h, x, y, z, r) => { for (const s of [-1, 1]) { h.e([s * x, y, z], [r, r * 1.15, r], [0.03, 0.03, 0.03], 8, 6); h.e([s * x * 1.02, y + r * 0.35, z + r * 0.5], [r * 0.35, r * 0.35, r * 0.3], [1, 1, 1], 6, 4); } };
  const leg = (len, r, col, hoof) => { const m = new Mesh(); m.tube([[0, 0, 0], [0, -len * 0.8, 0]], [r, r * 0.82], 6, col); m.tube([[0, -len * 0.78, 0], [0, -len, 0]], [r * 0.85, r * 0.95], 6, hoof); return m; };

  // cow: round, patched, big friendly head (coat colour = instance tint)
  const cowBody = new Mesh();
  cowBody.ellipsoid([0, 0.98, -0.05], [0.52, 0.5, 0.88], (n) => (noise3d(n[0] * 1.9 + 7, n[1] * 1.9, n[2] * 1.9) > 0.56 ? [0.12, 0.1, 0.1] : [1, 1, 1]), 22, 16, lumpy(4, 0.1, 3));
  cowBody.ellipsoid([0, 1.02, 0.66], [0.32, 0.3, 0.3], [1, 1, 1], 12, 8);
  cowBody.ellipsoid([0, 0.58, -0.5], [0.14, 0.1, 0.16], pink, 8, 6);
  cowBody.tube([[0, 1.25, -0.9], [0, 0.85, -1.05], [0, 0.45, -1.02]], [0.04, 0.03, 0.025], 6, dark);
  cowBody.ellipsoid([0, 0.4, -1.02], [0.06, 0.1, 0.06], dark, 8, 6);
  M.w_cowBody = cowBody;
  const cowHead = new Mesh(), ch = P3(cowHead, [0, 1.08, 0.8]);
  ch.e([0, 1.08, 0.98], [0.32, 0.3, 0.34], [1, 1, 1], 16, 12);
  ch.e([0, 0.93, 1.3], [0.23, 0.17, 0.15], pink, 12, 8);
  face(ch, 0.2, 1.16, 1.17, 0.055);
  for (const s of [-1, 1]) {
    ch.e([s * 0.36, 1.2, 0.88], [0.14, 0.055, 0.08], [0.2, 0.17, 0.15], 8, 6);
    ch.t([[s * 0.17, 1.32, 0.9], [s * 0.3, 1.45, 0.88]], [0.04, 0.012], 6, cream);
  }
  M.w_cowHead = cowHead;
  M.w_cowLeg = leg(0.7, 0.115, [1, 1, 1], dark);

  // horse: a small, round pony
  const mane = [0.1, 0.08, 0.07];
  const horseBody = new Mesh();
  horseBody.ellipsoid([0, 1.0, -0.05], [0.34, 0.4, 0.74], [1, 1, 1], 20, 14);
  horseBody.tube([[0, 1.28, -0.75], [0, 0.95, -1.05], [0, 0.35, -1.12]], [0.06, 0.1, 0.035], 7, mane);
  M.w_horseBody = horseBody;
  const horseHead = new Mesh(), hh = P3(horseHead, [0, 1.15, 0.5]);
  hh.t([[0, 1.15, 0.5], [0, 1.5, 0.82], [0, 1.72, 0.98]], [0.23, 0.2, 0.17], 8, [1, 1, 1]);
  hh.t([[0, 1.78, 0.98], [0, 1.66, 1.35], [0, 1.58, 1.52]], [0.19, 0.16, 0.1], 8, [1, 1, 1]);
  hh.e([0, 1.57, 1.55], [0.1, 0.09, 0.09], [0.35, 0.28, 0.28], 8, 6);
  face(hh, 0.15, 1.8, 1.22, 0.05);
  for (const s of [-1, 1]) hh.t([[s * 0.09, 1.9, 1.02], [s * 0.11, 2.1, 0.98]], [0.055, 0.012], 6, [1, 1, 1]);
  hh.t([[0, 1.9, 1.0], [0, 1.75, 0.78], [0, 1.45, 0.5], [0, 1.3, 0.25]], [0.07, 0.09, 0.08, 0.04], 6, mane);
  M.w_horseHead = horseHead;
  M.w_horseLeg = leg(0.78, 0.08, [1, 1, 1], dark);

  // sheep: a cloud with a small dark face
  const wool = [0.97, 0.95, 0.9], sheepBody = new Mesh();
  sheepBody.ellipsoid([0, 0.74, 0], [0.46, 0.42, 0.58], wool, 20, 14, lumpy(9, 0.28, 5));
  for (const s of [-1, 1]) sheepBody.ellipsoid([s * 0.26, 0.98, 0.18], [0.24, 0.2, 0.28], wool, 12, 8, lumpy(3, 0.2, 5));
  sheepBody.ellipsoid([0, 0.72, -0.58], [0.13, 0.12, 0.12], wool, 8, 6);
  M.w_sheepBody = sheepBody;
  const sheepHead = new Mesh(), sh2 = P3(sheepHead, [0, 0.8, 0.58]);
  sh2.e([0, 0.78, 0.68], [0.17, 0.2, 0.2], [0.2, 0.17, 0.15], 12, 9);
  sh2.e([0, 0.99, 0.6], [0.2, 0.12, 0.16], wool, 10, 8, lumpy(6, 0.25, 5));
  for (const s of [-1, 1]) {
    sh2.e([s * 0.2, 0.84, 0.62], [0.1, 0.04, 0.06], [0.24, 0.2, 0.18], 8, 6);
    sh2.e([s * 0.1, 0.85, 0.83], [0.035, 0.04, 0.03], [0.95, 0.95, 0.8], 6, 5);
  }
  M.w_sheepHead = sheepHead;
  M.w_sheepLeg = leg(0.42, 0.065, [0.22, 0.19, 0.17], [0.12, 0.1, 0.09]);

  // island plants
  const palm = new Mesh(), trunk = [0.45, 0.33, 0.2];
  palm.tube([[0, 0, 0], [0.25, 1.6, 0.05], [0.5, 3.1, 0.15], [0.6, 4.6, 0.1]], [0.2, 0.15, 0.12, 0.09], 8, trunk);
  for (let k = 0; k < 9; k++) {
    const a = k * 0.7 + 0.3, c = Math.cos(a), s = Math.sin(a), b = [0.6, 4.6, 0.1], g = 0.9 + (k % 3) * 0.1;
    const mid = [b[0] + c * 1.2, b[1] + 0.55, b[2] + s * 1.2], tip = [b[0] + c * 2.5, b[1] - 0.8, b[2] + s * 2.5], sd = [-s * 0.4, 0, c * 0.4];
    palm.fin([b, V3.add(mid, sd), tip, V3.sub(mid, sd)], [0.16 * g, 0.5 * g, 0.13 * g]);
  }
  for (const [x, z] of [[0.7, 0.1], [0.55, 0.25]]) palm.ellipsoid([x, 4.45, z], [0.13, 0.13, 0.13], [0.3, 0.2, 0.1], 8, 6);
  M.w_palm = palm;
  const bush = new Mesh();
  for (const [x, y, z, r] of [[0, 0.4, 0, 0.55], [0.4, 0.3, 0.2, 0.4], [-0.35, 0.3, -0.15, 0.42]]) bush.ellipsoid([x, y, z], [r, r * 0.8, r], [0.2, 0.46, 0.16], 12, 8, lumpy(5, 0.3, 4));
  M.w_bush = bush;
  const flower = new Mesh();
  flower.tube([[0, 0, 0], [0.01, 0.12, 0]], [0.012, 0.01], 4, [0.35, 0.7, 0.25]);
  flower.ellipsoid([0, 0.14, 0], [0.07, 0.035, 0.07], [1.05, 1.05, 1.05], 8, 5);
  flower.ellipsoid([0, 0.16, 0], [0.03, 0.02, 0.03], [1.0, 0.8, 0.1], 6, 4);
  M.w_flower = flower;

  // sea mammals
  M.w_orca = cetaceanMesh({ tall: 0.12, wide: 0.1, back: [0.04, 0.05, 0.07], belly: [0.96, 0.96, 0.96], groove: 1, beak: false, flipper: 0.2, dorsal: 0.17 });
  M.w_humpback = cetaceanMesh({ tall: 0.14, wide: 0.14, back: [0.11, 0.15, 0.21], belly: [0.78, 0.8, 0.82], groove: 0.5, beak: false, flipper: 0.4, dorsal: 0.025 });
  M.w_blue = cetaceanMesh({ tall: 0.1, wide: 0.1, back: [0.16, 0.27, 0.4], belly: [0.72, 0.76, 0.78], groove: 0.6, beak: false, flipper: 0.2, dorsal: 0.015 });
  M.w_seal = cetaceanMesh({ tall: 0.12, wide: 0.12, back: [0.38, 0.35, 0.3], belly: [0.78, 0.74, 0.66], groove: 1, beak: false, flipper: 0.12, dorsal: 0 });
  const otter = new Mesh();                          // floating on its back
  otter.ellipsoid([0, 0.06, 0], [0.17, 0.13, 0.42], (n) => (n[1] > 0.2 ? [0.6, 0.44, 0.3] : [0.35, 0.23, 0.15]), 14, 10);
  otter.ellipsoid([0, 0.13, 0.42], [0.12, 0.1, 0.12], [0.92, 0.82, 0.68], 10, 8);
  eyes(otter, 0.06, 0.2, 0.5, 0.025);
  otter.ellipsoid([0, 0.15, 0.54], [0.03, 0.025, 0.025], [0.02, 0.02, 0.02], 6, 4);
  for (const s of [-1, 1]) {
    otter.ellipsoid([s * 0.09, 0.22, 0.38], [0.035, 0.03, 0.03], [0.4, 0.28, 0.2], 6, 4);
    otter.tube([[s * 0.1, 0.16, 0.2], [s * 0.07, 0.2, 0.34]], [0.04, 0.03], 6, [0.45, 0.32, 0.22]);
    otter.ellipsoid([s * 0.1, 0.05, -0.4], [0.06, 0.02, 0.09], [0.3, 0.2, 0.13], 6, 4);
  }
  otter.tube([[0, 0.04, -0.4], [0, 0.02, -0.7]], [0.07, 0.03], 6, [0.35, 0.23, 0.15]);
  M.w_otter = otter;

  // fish and friends
  M.w_whaleshark = fishMesh({ tall: 0.075, wide: 0.17, nu: 22, nv: 30, back: [0.16, 0.26, 0.36], belly: [0.92, 0.92, 0.88], stripe: false, spots: true });
  const hammer = fishMesh({ tall: 0.1, wide: 0.08, nu: 20, nv: 28, back: [0.36, 0.38, 0.4], belly: [0.85, 0.85, 0.85], stripe: false, shark: true });
  hammer.ellipsoid([0, 0, 0.44], [0.2, 0.02, 0.06], [0.36, 0.38, 0.4], 14, 6);
  for (const s of [-1, 1]) hammer.ellipsoid([s * 0.19, 0, 0.45], [0.018, 0.018, 0.018], [0.03, 0.03, 0.03], 6, 4);
  M.w_hammer = hammer;
  const sun = new Mesh(), sg = [0.55, 0.58, 0.6];
  sun.ellipsoid([0, 0, 0], [0.07, 0.34, 0.4], (n) => (n[1] > 0 ? [0.5, 0.53, 0.56] : [0.82, 0.82, 0.8]), 22, 14);
  sun.fin([[0, 0.22, -0.18], [0, 0.78, -0.4], [0, 0.3, -0.42]], sg);
  sun.fin([[0, -0.22, -0.18], [0, -0.72, -0.4], [0, -0.3, -0.42]], sg);
  sun.fin([[0, 0.26, -0.4], [0, 0.12, -0.56], [0, -0.26, -0.56], [0, -0.26, -0.4]], sg);
  for (const s of [-1, 1]) {
    sun.fin([[s * 0.06, -0.06, 0.12], [s * 0.34, -0.12, 0.04], [s * 0.06, -0.14, 0.0]], sg);
    sun.ellipsoid([s * 0.065, 0.06, 0.3], [0.02, 0.035, 0.035], [0.03, 0.03, 0.03], 6, 5);
  }
  M.w_sunfish = sun;
  const puff = new Mesh();
  puff.ellipsoid([0, 0, 0], [0.2, 0.2, 0.24], (n) => (n[1] < -0.2 ? [0.95, 0.92, 0.8] : noise3d(n[0] * 6, n[1] * 6, n[2] * 6) > 0.68 ? [0.45, 0.32, 0.1] : [0.88, 0.7, 0.3]), 16, 12);
  eyes(puff, 0.13, 0.08, 0.17, 0.055);
  puff.tube([[0, -0.05, 0.22], [0, -0.05, 0.27]], [0.03, 0.02], 6, [0.9, 0.5, 0.4]);
  puff.fin([[0, 0, -0.22], [0, 0.1, -0.38], [0, -0.1, -0.38]], [0.85, 0.65, 0.25]);
  for (const s of [-1, 1]) puff.fin([[s * 0.19, -0.02, 0.04], [s * 0.3, 0.02, -0.02], [s * 0.19, -0.06, -0.04]], [0.85, 0.65, 0.25]);
  M.w_puffer = puff;
  const sh = new Mesh(), orange = [1.0, 0.58, 0.14];
  sh.tube([[0, 0.55, 0.12], [0, 0.45, 0.04], [0, 0.3, 0], [0, 0.12, 0], [0, 0, -0.08], [0, -0.08, -0.2], [0, -0.2, -0.22], [0, -0.25, -0.12]], [0.05, 0.062, 0.066, 0.05, 0.036, 0.026, 0.016, 0.008], 7, orange);
  sh.tube([[0, 0.56, 0.14], [0, 0.55, 0.27]], [0.026, 0.012], 6, orange);
  sh.fin([[0, 0.32, -0.04], [0, 0.42, -0.14], [0, 0.12, -0.07]], [1.0, 0.8, 0.3]);
  sh.ellipsoid([0.04, 0.58, 0.1], [0.012, 0.012, 0.012], [0.02, 0.02, 0.02], 5, 4);
  M.w_seahorse = sh;
  const oct = new Mesh(), oc = [0.86, 0.36, 0.2];
  oct.ellipsoid([0, 0.36, -0.05], [0.26, 0.3, 0.28], oc, 16, 12, lumpy(8, 0.2, 4));
  eyes(oct, 0.17, 0.42, 0.2, 0.06);
  for (let k = 0; k < 8; k++) {
    const a = k * 0.785, c = Math.cos(a), s = Math.sin(a), w = (k % 2 ? 1 : -1) * 0.25;
    oct.tube([[c * 0.15, 0.14, s * 0.15], [c * 0.4 - s * w * 0.2, 0.06, s * 0.4 + c * w * 0.2], [c * 0.6 - s * w, 0.03, s * 0.6 + c * w]], [0.09, 0.055, 0.014], 6, oc);
  }
  M.w_octopus = oct;
  const squid = new Mesh(), sq = [0.75, 0.3, 0.28];
  squid.ellipsoid([0, 0, -0.3], [0.1, 0.1, 0.36], sq, 14, 10);
  squid.fin([[0, 0, -0.18], [0.3, 0, -0.5], [0, 0, -0.68], [-0.3, 0, -0.5]], [0.62, 0.22, 0.22]);
  squid.ellipsoid([0, 0, 0.12], [0.09, 0.09, 0.11], sq, 12, 8);
  for (const s of [-1, 1]) squid.ellipsoid([s * 0.09, 0, 0.12], [0.05, 0.05, 0.05], [1.0, 0.82, 0.25], 8, 6);
  for (let k = 0; k < 8; k++) { const a = k * 0.785, c = Math.cos(a), s = Math.sin(a); squid.tube([[c * 0.04, s * 0.04, 0.18], [c * 0.07, s * 0.07, 0.42], [c * 0.06, s * 0.06, 0.62]], [0.025, 0.018, 0.005], 5, sq); }
  for (const s of [-1, 1]) squid.tube([[s * 0.02, 0.03, 0.18], [s * 0.04, 0.02, 0.6], [s * 0.05, 0.0, 1.0]], [0.012, 0.01, 0.014], 5, [0.85, 0.4, 0.35]);
  M.w_squid = squid;
  const oar = new Mesh();
  oar.tube([[0, 0, -0.5], [0, 0, 0], [0, 0, 0.44]], [0.008, 0.035, 0.02], 8, [0.86, 0.9, 0.92]);
  oar.ellipsoid([0, 0, 0.46], [0.035, 0.05, 0.07], [0.86, 0.9, 0.92], 8, 6);
  for (let z = -0.3; z <= 0.4; z += 0.09) oar.fin([[0, 0.03, z], [0, 0.15, z - 0.03], [0, 0.03, z - 0.1]], [0.9, 0.15, 0.15]);
  M.w_oarfish = oar;
  // reef builders
  const tb = new Mesh();                                       // table coral: a wavy plate on a stalk
  tb.tube([[0, 0, 0], [0, 0.22, 0], [0, 0.38, 0]], [0.1, 0.07, 0.06], 6, [0.7, 0.7, 0.7]);
  tb.surface(26, 5, (u, v) => { const a = u * 6.283, r = (0.15 + v * 0.8) * (1 + 0.13 * Math.sin(a * 7)); return { p: [Math.cos(a) * r, 0.42 + (1 - v) * 0.06 + 0.04 * Math.sin(a * 5 + v * 3), Math.sin(a) * r], c: v > 0.85 ? [1.35, 1.35, 1.35] : [0.9, 0.9, 0.9] }; });
  M.w_table = tb;
  M.w_stag = branchCoral(41);
  const pipe = new Mesh();                                     // organ-pipe coral
  for (let k = 0; k < 8; k++) { const a = k * 2.4, d = k ? 0.12 + (k % 3) * 0.07 : 0, h = 0.5 + (k * 0.37 % 0.6), x = Math.cos(a) * d, z = Math.sin(a) * d; pipe.tube([[x, 0, z], [x, h * 0.6, z], [x, h, z]], [0.07, 0.06, 0.055], 6, [0.8, 0.8, 0.8]); pipe.ellipsoid([x, h, z], [0.05, 0.02, 0.05], [0.15, 0.1, 0.1], 6, 4); }
  M.w_pipe = pipe;
  const clam = new Mesh();                                     // giant clam, mantle showing
  clam.ellipsoid([0, 0.12, 0], [0.5, 0.14, 0.34], [0.5, 0.46, 0.38], 14, 8, lumpy(7, 0.2, 5));
  clam.ellipsoid([0, 0.24, 0], [0.4, 0.05, 0.26], [1.3, 1.3, 1.3], 12, 6);
  for (const s of [-1, 1]) clam.ellipsoid([s * 0.34, 0.26, 0], [0.18, 0.1, 0.34], [0.55, 0.5, 0.42], 8, 6);
  M.w_clam = clam;
  const urch = new Mesh();
  urch.ellipsoid([0, 0.14, 0], [0.14, 0.12, 0.14], [0.5, 0.5, 0.5], 8, 6);
  for (let k = 0; k < 26; k++) { const a = k * 2.4, e = Math.acos(1 - (k + 0.5) / 26 * 1.4), d = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)]; urch.tube([[d[0] * 0.12, 0.14 + d[1] * 0.1, d[2] * 0.12], [d[0] * 0.42, 0.14 + d[1] * 0.38, d[2] * 0.42]], [0.018, 0.0], 4, [0.8, 0.8, 0.8]); }
  M.w_urchin = urch;
  return M;
}

// ---------------------------------------------------------------- the land
const landAt = (x, z, min = 0.9) => floorY(x, z) > min;

// plants, rocks and driftwood for the island (called from the world builder)
function islandDressing(place, inst, R, pick, colliders) {
  const spot = (min, rad = 46) => {
    for (let t = 0; t < 50; t++) {
      const a = R() * 6.283, r = Math.sqrt(R()) * rad, x = ISLAND.x + Math.cos(a) * r, z = ISLAND.z + Math.sin(a) * r;
      if (floorY(x, z) > min) return [x, z];
    }
    return null;
  };
  for (let k = 0; k < 18; k++) {
    const p = spot(0.7); if (!p) continue;
    const y = floorY(p[0], p[1]), s = 0.9 + R() * 0.7, yaw = R() * 6.28;
    place('w_palm', inst([p[0], y - 0.1, p[1]], s, yaw, 0, 0, 0, [0.9 + R() * 0.2, 1, 0.9 + R() * 0.2], 0, MAT.PLANT));
    islandBlockers.push([p[0], p[1], 0.7 * s]);
    for (const h of [0.6, 1.8, 3.0]) colliders.push({ p: [p[0] + Math.sin(yaw) * 0.1, y + h * s, p[1]], r: 0.4 * s });
  }
  for (let k = 0; k < 34; k++) { const p = spot(1.2); if (p) { const bs = 0.8 + R() * 0.9; islandBlockers.push([p[0], p[1], 0.9 * bs]); place('w_bush', inst([p[0], floorY(p[0], p[1]) - 0.05, p[1]], bs, R() * 6.28, 0, 0, 0, [0.8 + R() * 0.4, 1, 0.8], 0, MAT.PLANT)); } }
  const pastel = [[1.0, 0.7, 0.8], [1.0, 0.95, 0.6], [0.8, 0.8, 1.0], [1.0, 0.8, 0.6], [1, 1, 1]];
  for (let k = 0; k < 260; k++) { const p = spot(1.0); if (p) place('w_flower', inst([p[0], floorY(p[0], p[1]), p[1]], 0.9 + R() * 0.7, R() * 6.28, 0, 0, 0, pick(pastel), 0, MAT.PLANT)); }
  for (let k = 0; k < 800; k++) { const p = spot(0.8); if (p) place('grass', inst([p[0], floorY(p[0], p[1]), p[1]], 0.45 + R() * 0.5, R() * 6.28, 0, 0, ANIM.SWAY, [0.75 + R() * 0.3, 1.1, 0.5], R() * 9, MAT.PLANT)); }
  for (let k = 0; k < 26; k++) {
    const p = spot(-0.4, 54); if (!p) continue;
    const s = 0.4 + R() * R() * 1.6, y = floorY(p[0], p[1]) + s * 0.2;
    place(pick(['rock0', 'rock1', 'rock2']), inst([p[0], y, p[1]], s, R() * 6.28, (R() - 0.5) * 0.4, (R() - 0.5) * 0.4, 0, [1, 1, 1], 0, MAT.ROCK));
    islandBlockers.push([p[0], p[1], s * 0.85]);
    if (s > 0.7) colliders.push({ p: [p[0], y, p[1]], r: s * 0.7 });
  }
}

// ---------------------------------------------------------------- the animals
const islandBlockers = [], shore = [];       // things the animals walk around, and the waterline they drink at
const farm = [], restingSeals = [], otters = [], octopi = [], seahorses = [];
function initLife() {
  const R = mulberry(2024);
  const path = (mesh, cx, cz, rx, rz, y, speed, scale, anim, ph, tint = [1, 1, 1]) => animals.push({ mesh, cx, cz, rx, rz, y, speed, scale, anim, tint, ph });
  const clearOf = (cx, cz, r) => Math.hypot(cx - ISLAND.x, cz - ISLAND.z) > r + 70 && (!OHNO || sdCity(cx, cz) > r + 40) && (!RAWR || [ABYSS, TRENCH, STRAIT, ISLE, SIRENS, LEV_AT, TIA_HOME].every((c) => Math.hypot(cx - c.x, cz - c.z) > r + 90));
  // the centre of a ring that runs over deep water, away from the island (and from every lair in the boss game)
  const deepSpot = (rx, rz) => {
    let best = null, bd = 1e9;
    for (let k = 0; k < 90; k++) {
      const a = R() * 6.283, r = Math.sqrt(R()) * (PLAY_R - Math.max(rx, rz) - 25), cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      if (!clearOf(cx, cz, Math.max(rx, rz))) continue;
      let s = 0; for (let i = 0; i < 8; i++) s += floorY(cx + Math.sin(i * 0.785) * rx, cz + Math.cos(i * 0.785) * rz);
      if (s / 8 < bd) { bd = s / 8; best = [cx, cz]; }
    }
    return best || [PLAY_R * 0.5, 0];
  };
  const home = (rx, rz, calmAt) => (!RAWR && calmAt ? [calmAt.x, calmAt.z] : deepSpot(rx, rz));   // in the calm game the abyss and the trench are theirs

  // giants
  for (const [s, r, sp, at, ph] of [[36, 120, 0.011, ABYSS, 0], [30, 150, 0.009, TRENCH, 3]]) { const rr = RAWR ? 55 : r, c = home(rr, rr, at); path('w_blue', c[0], c[1], rr, rr, -26, sp, s, 0, ph); }
  for (let i = 0; i < 3; i++) { const c = deepSpot(70, 60); path('w_humpback', c[0], c[1], 70 + i * 8, 60, -14, 0.022, 13 + i, 0, i * 0.4); }
  for (let g = 0; g < 2; g++) {                      // two orca pods
    const c = deepSpot(55, 45);
    for (let i = 0; i < 4; i++) path('w_orca', c[0], c[1], 55 + i * 3, 45 + i * 2, -5 - i, 0.04, i === 3 ? 4.2 : 6.5, 0, g * 2 + i * 0.12);
  }
  for (let i = 0; i < 3; i++) { const c = deepSpot(60, 50); path('w_whaleshark', c[0], c[1], 60, 50, -7, 0.03, 8 + i * 1.5, ANIM.FISH, i * 2); }
  for (let g = 0; g < 2; g++) { const c = deepSpot(40, 40); for (let i = 0; i < 4; i++) path('w_hammer', c[0], c[1], 40 + i * 4, 40, -12 - i, 0.05, 3.3, ANIM.FISH, g + i * 0.2); }
  for (let i = 0; i < 5; i++) { const c = deepSpot(30, 30); path('w_sunfish', c[0], c[1], 30, 24, -7, 0.035, 2.6, 0, i); }
  for (let i = 0; i < 3; i++) { const c = deepSpot(50, 40); path('manta', c[0], c[1], 50, 40, -9, 0.04, 3.2 + i * 0.6, ANIM.WING, i, [1, 1, 1]); }
  for (let i = 0; i < 6; i++) { const c = deepSpot(40, 40); path('turtle', c[0], c[1], 30, 28, -5, 0.03, 1.4 + i * 0.1, ANIM.WING, i); }

  // the deep
  for (let i = 0; i < 4; i++) { const c = home(28, 28, i % 2 ? ABYSS : TRENCH); path('w_squid', c[0], c[1], 28 + i * 4, 26, -38 - i * 4, 0.05, 7 + i, ANIM.FISH, i, [1, 1, 1]); }
  for (let i = 0; i < 5; i++) { const c = home(35, 35, i % 2 ? TRENCH : ABYSS); path('w_oarfish', c[0], c[1], 35, 30, -30 - i * 3, 0.045, 5.5, ANIM.FISH, i); }
  for (const [cx, cz, n] of [[ABYSS.x, ABYSS.z - 50, 14], [TRENCH.x + 10, TRENCH.z, 10]]) {
    if (RAWR && cx === ABYSS.x) continue;
    for (let i = 0; i < n; i++) animals.push({ jelly: true, cx: cx + (R() - 0.5) * 70, cz: cz + (R() - 0.5) * 70, y: -26 - R() * 24, scale: 1.2 + R() * 1.8, ph: R() * 9, tint: [0.3, 0.8 + R() * 0.2, 1.0] });
  }
  for (let i = 0; i < 7; i++) {                      // glowing lantern fish where it is dark
    const c = i < 4 ? deepSpot(10, 10) : home(10, 10, i % 2 ? ABYSS : TRENCH), n = 30 + (R() * 20 | 0);
    const s = { home: [c[0], Math.min(floorY(c[0], c[1]) + 6 + R() * 8, -12), c[1]], mesh: 'fish', tint: [0.2, 0.95, 0.85], glow: true, list: [], ph: R() * 9 };
    for (let k = 0; k < n; k++) s.list.push({ p: [c[0] + (R() - 0.5) * 5, s.home[1] + (R() - 0.5) * 2, c[1] + (R() - 0.5) * 5], v: [R() - 0.5, 0, R() - 0.5], s: 0.2 + R() * 0.08, ph: R() * 6.28 });
    schools.push(s);
  }

  // open water: big silver shoals, more colour on the reef
  for (let i = 0; i < 8; i++) {
    const a = R() * 6.283, r = 60 + R() * 300, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x - ISLAND.x, z - ISLAND.z) < 80 || floorY(x, z) > -6) continue;
    const s = { home: [x, Math.min(floorY(x, z) + 5 + R() * 6, -4), z], mesh: 'fish', tint: [0.65, 0.75, 0.9], list: [], ph: R() * 9 };
    for (let k = 0; k < 60; k++) s.list.push({ p: [x + (R() - 0.5) * 6, s.home[1] + (R() - 0.5) * 3, z + (R() - 0.5) * 6], v: [R() - 0.5, 0, R() - 0.5], s: 0.5 + R() * 0.2, ph: R() * 6.28 });
    schools.push(s);
  }
  // life on the reefs: bright shoals, a turtle or two, pufferfish
  const vivid = () => [0.5 + R() * 0.5, 0.4 + R() * 0.6, 0.3 + R() * 0.7];
  for (const s of REEF_SITES) {
    const big = s.r > 20;
    for (let k = 0; k < (big ? 4 : 1); k++) {
      const ang = R() * 6.283, d = R() * s.r * 0.6, x = s.x + Math.cos(ang) * d, z = s.z + Math.sin(ang) * d, n = big ? 40 + (R() * 30 | 0) : 20 + (R() * 15 | 0), size = 0.17 + R() * 0.1;
      const sc = { home: [x, Math.min(floorY(x, z) + 2 + R() * 3, -1.8), z], mesh: k === 3 ? 'fish' : 'reefFish', tint: vivid(), list: [], ph: R() * 9 };
      for (let i = 0; i < n; i++) sc.list.push({ p: [x + (R() - 0.5) * 5, sc.home[1] + (R() - 0.5) * 2, z + (R() - 0.5) * 5], v: [R() - 0.5, 0, R() - 0.5], s: size * (0.75 + R() * 0.5), ph: R() * 6.28 });
      schools.push(sc);
    }
    if (big) { path('turtle', s.x, s.z, s.r * 0.8, s.r * 0.7, -4, 0.03, 1.5, ANIM.WING, R() * 6); for (let i = 0; i < 3; i++) path('w_puffer', s.x, s.z, 8 + R() * 8, 8 + R() * 8, -3.5, 0.06, 0.8 + R() * 0.4, ANIM.FISH, i + R() * 3); }
  }
  for (let i = 0; i < 12; i++) path('w_puffer', 2 + (R() - 0.5) * 60, 20 + (R() - 0.5) * 60, 4 + R() * 4, 4 + R() * 4, -3.5 - R() * 2, 0.06, 0.8 + R() * 0.4, ANIM.FISH, i);
  for (let i = 0; i < 9; i++) { const x = -55 + (R() - 0.5) * 36, z = 12 + (R() - 0.5) * 36; seahorses.push({ x, z, y: floorY(x, z) + 1.5 + R() * 3, ph: R() * 9, s: 0.6 + R() * 0.3 }); }
  for (let i = 0; i < 9; i++) { const x = 2 + (R() - 0.5) * 70, z = 20 + (R() - 0.5) * 70; octopi.push({ x, z, r: 2 + R() * 3, sp: 0.05 + R() * 0.05, ph: R() * 9, s: 0.7 + R() * 0.7 }); }

  // the island
  for (let i = 0; i < 14; i++) gulls.push({ r: 6 + R() * 22, h: 5 + R() * 10, w: (R() < 0.5 ? -1 : 1) * (0.12 + R() * 0.2), ph: R() * 6.28, home: true, at: ISLAND });
  path('w_seal', ISLAND.x, ISLAND.z, 64, 62, -1.8, 0.05, 1.6, 0, 0); path('w_seal', ISLAND.x, ISLAND.z, 70, 66, -2.2, 0.045, 1.8, 0, 2); path('w_seal', ISLAND.x, ISLAND.z, 66, 70, -1.6, 0.055, 1.3, 0, 4);
  path('turtle', ISLAND.x, ISLAND.z, 62, 58, -3, 0.03, 1.5, ANIM.WING, 1); path('turtle', ISLAND.x, ISLAND.z, 72, 66, -4, 0.028, 1.2, ANIM.WING, 3);
  pods.push({ x: ISLAND.x + 20, z: ISLAND.z - 70, list: Array.from({ length: 5 }, (_, i) => ({ p: [ISLAND.x + 20 + i * 2, -3, ISLAND.z - 70], yaw: 0, pitch: 0, ph: R() * 9, off: [(i % 2 ? 1 : -1) * (2.2 + i * 0.7), 1.5 - i * 1.3], s: 2.2 + R() * 0.8, was: true })) });
  for (let a = 0; a < 6.283; a += 0.7) {             // seals lounging on the beach, otters floating just off it
    for (let r = 62; r > 0; r -= 0.5) {
      const x = ISLAND.x + Math.cos(a + 0.3) * r, z = ISLAND.z + Math.sin(a + 0.3) * r;
      if (floorY(x, z) > 0.3) { if (R() < 0.7) restingSeals.push({ x, z, yaw: a + 0.3 + 1.57 + (R() - 0.5), s: 1.1 + R() * 0.7, ph: R() * 9 }); break; }
    }
    for (let r = 62; r > 0; r -= 0.5) {
      const x = ISLAND.x + Math.cos(a) * r, z = ISLAND.z + Math.sin(a) * r;
      if (floorY(x, z) > -1.2) { if (R() < 0.55) otters.push({ x: ISLAND.x + Math.cos(a) * (r + 7), z: ISLAND.z + Math.sin(a) * (r + 7), yaw: R() * 6.28, ph: R() * 9 }); break; }
    }
  }
  for (let i = 0; i < 30; i++) {                      // crabs on the beach
    const a = R() * 6.283;
    for (let r = 62; r > 0; r -= 0.5) { const x = ISLAND.x + Math.cos(a) * r, z = ISLAND.z + Math.sin(a) * r; if (floorY(x, z) > 0.1) { crabs.push({ x, z, yaw: R() * 6.28, s: 0.25 + R() * 0.3, ph: R() * 9, go: 0 }); break; } }
  }
  // farm animals: three herds, each with youngsters that follow their mothers
  for (let a = 0; a < 6.283; a += 0.5) {                // places to drink: the waterline around the island
    for (let r = 62; r > 0; r -= 0.5) { const x = ISLAND.x + Math.cos(a) * r, z = ISLAND.z + Math.sin(a) * r; if (floorY(x, z) > 0.9) { shore.push([x, z]); break; } }
  }
  const anchor = () => { for (let t = 0; t < 200; t++) { const a = R() * 6.283, r = Math.sqrt(R()) * 22, x = ISLAND.x + Math.cos(a) * r, z = ISLAND.z + Math.sin(a) * r; if (walkable(x, z)) return [x, z]; } return [ISLAND.x, ISLAND.z]; };
  const herd = (mesh, n, sc, tints, kids) => {
    const [ax, az] = anchor(), mine = [];
    for (let i = 0; i < n + kids; i++) {
      const young = i >= n;
      let x, z, tries = 0;
      do { const a = R() * 6.283, r = 2 + R() * 7; x = ax + Math.cos(a) * r; z = az + Math.sin(a) * r; } while (!walkable(x, z) && ++tries < 30);
      const f = { mesh, x, z, ax, az, yaw: R() * 6.28, y: floorY(x, z), pitch: 0, s: (young ? 0.62 : 1) * (sc + R() * 0.12), tint: tints[i % tints.length], young, mom: young ? mine[(i - n) % n] : null,
        st: 'graze', tmr: R() * 8, tx: x, tz: z, sp: 0, gait: R() * 6, hp: 0, hy: 0, lie: 0, ph: R() * 9, call: 6 + R() * 25, chew: 0 };
      mine.push(f); farm.push(f);
    }
  };
  herd('w_cow', 6, 0.95, [[1, 1, 1], [0.9, 0.6, 0.4], [1, 1, 1], [0.7, 0.55, 0.45]], 2);
  herd('w_sheep', 8, 0.95, [[1, 1, 1], [0.95, 0.92, 0.88], [0.8, 0.78, 0.74]], 3);
  herd('w_horse', 4, 0.85, [[0.55, 0.3, 0.15], [0.9, 0.9, 0.92], [0.2, 0.15, 0.12], [0.7, 0.5, 0.25]], 1);
}

// ---------------------------------------------------------------- animal voices (synthesised: a pitch glide through a throat filter)
const VOICES = {
  moo: { f: [100, 138, 92], t: [0, 0.4, 1.5], lp: [300, 760, 360], vib: 5, vd: 3.5, type: 'sawtooth', dur: 1.7, vol: 1.0 },
  calf: { f: [190, 240, 170], t: [0, 0.3, 0.9], lp: [500, 1100, 600], vib: 6, vd: 6, type: 'sawtooth', dur: 1.0, vol: 0.8 },
  baa: { f: [440, 380, 340], t: [0, 0.2, 0.75], lp: [1400, 1900, 1100], vib: 26, vd: 40, type: 'sawtooth', dur: 0.8, vol: 0.8, trem: 0.5 },
  lamb: { f: [680, 560, 500], t: [0, 0.15, 0.5], lp: [1800, 2400, 1500], vib: 30, vd: 45, type: 'sawtooth', dur: 0.55, vol: 0.7, trem: 0.5 },
  neigh: { f: [520, 1250, 980, 640, 380], t: [0, 0.25, 0.6, 1.0, 1.5], lp: [1500, 3000, 2600, 1800, 900], vib: 9, vd: 22, type: 'sawtooth', dur: 1.6, vol: 0.9 },
  nicker: { f: [260, 300, 240], t: [0, 0.3, 0.8], lp: [700, 900, 600], vib: 24, vd: 14, type: 'sawtooth', dur: 0.9, vol: 0.6, trem: 0.6 },
  bark: { f: [330, 220, 180], t: [0, 0.08, 0.3], lp: [1200, 900, 600], vib: 0, vd: 0, type: 'sawtooth', dur: 0.35, vol: 0.9 },
  gull: { f: [900, 1500, 1100, 1400], t: [0, 0.12, 0.3, 0.55], lp: [3500, 4500, 3500, 3000], vib: 14, vd: 60, type: 'sawtooth', dur: 0.7, vol: 0.5 },
};
function animalVoice(kind, at) {
  const c = Sound.ctx, v = VOICES[kind];
  if (!c || !v) return;
  const d = Math.hypot(at[0] - P.pos[0], at[1] - P.pos[1], at[2] - P.pos[2]);
  if (d > 55) return;
  const under = P.pos[1] < seaHeight(P.pos[0], P.pos[2], simTime) - 0.2;
  const vol = 0.2 * v.vol / (1 + d * d * 0.012) * (under ? 0.25 : 1), t0 = c.currentTime + 0.01, k = 1 + (Math.random() - 0.5) * 0.12;
  const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = v.type; f.type = 'lowpass'; f.Q.value = 2;
  o.frequency.setValueAtTime(v.f[0] * k, t0); f.frequency.setValueAtTime(v.lp[0], t0);
  v.f.forEach((hz, i) => { if (i) { o.frequency.linearRampToValueAtTime(hz * k, t0 + v.t[i]); f.frequency.linearRampToValueAtTime(v.lp[i], t0 + v.t[i]); } });
  if (v.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = v.vib; lg.gain.value = v.vd; l.connect(lg).connect(o.frequency); l.start(t0); l.stop(t0 + v.dur); }
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.07); g.gain.setValueAtTime(vol, t0 + v.dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t0 + v.dur);
  if (v.trem) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 22; lg.gain.value = vol * v.trem; l.connect(lg).connect(g.gain); l.start(t0); l.stop(t0 + v.dur); }
  o.connect(f).connect(g).connect(c.destination); o.start(t0); o.stop(t0 + v.dur + 0.05);
}
function chewSound(at) {                                  // a soft crunch of grass
  const d = Math.hypot(at[0] - P.pos[0], at[2] - P.pos[2]);
  if (d < 14 && Sound.ctx) Sound.play(0.05 / (1 + d * 0.3), 1400, 0.25);
}

// ---------------------------------------------------------------- how the farm animals live
const walkable = (x, z) => {
  const h = floorY(x, z);
  if (h < 0.9 || Math.abs(floorY(x + 1.2, z) - floorY(x - 1.2, z)) > 1.1 || Math.abs(floorY(x, z + 1.2) - floorY(x, z - 1.2)) > 1.1) return false;
  for (const b of islandBlockers) if ((x - b[0]) ** 2 + (z - b[1]) ** 2 < (b[2] + 0.7) ** 2) return false;
  return true;
};
const FARM = {          // body measurements and pace for each kind
  w_cow: { body: 'w_cowBody', head: 'w_cowHead', leg: 'w_cowLeg', neck: [0, 1.08, 0.8], hips: [[0.3, 0.7, 0.55], [-0.3, 0.7, 0.55], [0.3, 0.7, -0.6], [-0.3, 0.7, -0.6]], lie: 0.5, rad: 1.15, walk: 0.55, run: 2.4, down: 0.95 },
  w_horse: { body: 'w_horseBody', head: 'w_horseHead', leg: 'w_horseLeg', neck: [0, 1.15, 0.5], hips: [[0.2, 0.78, 0.5], [-0.2, 0.78, 0.5], [0.2, 0.78, -0.6], [-0.2, 0.78, -0.6]], lie: 0.62, rad: 1.0, walk: 1.1, run: 5.2, down: 1.0 },
  w_sheep: { body: 'w_sheepBody', head: 'w_sheepHead', leg: 'w_sheepLeg', neck: [0, 0.8, 0.58], hips: [[0.2, 0.42, 0.3], [-0.2, 0.42, 0.3], [0.2, 0.42, -0.32], [-0.2, 0.42, -0.32]], lie: 0.28, rad: 0.8, walk: 0.6, run: 2.6, down: 0.95 },
};
function farmGo(f, x, z) { f.tx = x; f.tz = z; }
function farmNear(f, r) {                                   // somewhere on the grass near the herd (or the mother)
  const cx = f.mom ? f.mom.x : f.ax, cz = f.mom ? f.mom.z : f.az;
  for (let t = 0; t < 10; t++) { const x = cx + (Math.random() - 0.5) * 2 * r, z = cz + (Math.random() - 0.5) * 2 * r; if (walkable(x, z)) return [x, z]; }
  return [f.x, f.z];
}
function farmChoose(f) {
  const r = Math.random(), K = f.mesh, mom = f.mom;
  f.sp = 0;
  if (mom && Math.random() < 0.6 && mom.st !== 'trot') {           // youngsters copy their mother or play
    if (mom.st === 'rest') { f.st = 'rest'; f.tmr = 12 + Math.random() * 15; return; }
    if (mom.st === 'graze') { f.st = 'graze'; f.tmr = 5 + Math.random() * 8; return; }
  }
  if (f.young && r < 0.3) { f.st = 'play'; f.tmr = 4 + Math.random() * 4; const [x, z] = farmNear(f, 9); farmGo(f, x, z); return; }
  if (K === 'w_cow') {
    if (r < 0.4) { f.st = 'graze'; f.tmr = 7 + Math.random() * 10; }
    else if (r < 0.62) { f.st = 'walk'; const [x, z] = farmNear(f, 14); farmGo(f, x, z); }
    else if (r < 0.84) { f.st = 'rest'; f.tmr = 16 + Math.random() * 24; }
    else if (r < 0.93) { f.st = 'look'; f.tmr = 3 + Math.random() * 4; if (Math.random() < 0.5) animalVoice('moo', [f.x, f.y + 1, f.z]); }
    else { f.st = 'walk'; f.drink = true; const s = shore[Math.floor(Math.random() * shore.length)]; farmGo(f, s[0], s[1]); }
  } else if (K === 'w_sheep') {
    if (r < 0.55) { f.st = 'graze'; f.tmr = 6 + Math.random() * 12; }
    else if (r < 0.75) { f.st = 'walk'; const [x, z] = farmNear(f, 9); farmGo(f, x, z); }
    else if (r < 0.87) { f.st = 'rest'; f.tmr = 14 + Math.random() * 20; }
    else if (r < 0.96) { f.st = 'look'; f.tmr = 2 + Math.random() * 4; }
    else { f.st = 'trot'; const [x, z] = farmNear(f, 16); farmGo(f, x, z); }   // the flock bolts for no reason
  } else {
    if (r < 0.28) { f.st = 'graze'; f.tmr = 6 + Math.random() * 10; }
    else if (r < 0.5) { f.st = 'walk'; const [x, z] = farmNear(f, 20); farmGo(f, x, z); }
    else if (r < 0.7) { f.st = 'trot'; const [x, z] = farmNear(f, 26); farmGo(f, x, z); if (Math.random() < 0.5) animalVoice('neigh', [f.x, f.y + 2, f.z]); }
    else if (r < 0.82) { f.st = 'look'; f.tmr = 3 + Math.random() * 4; }
    else if (r < 0.9) { f.st = 'rest'; f.tmr = 14 + Math.random() * 14; }
    else { f.st = 'walk'; f.drink = true; const s = shore[Math.floor(Math.random() * shore.length)]; farmGo(f, s[0], s[1]); }
  }
}
function updateLife(dt) {
  if (Math.hypot(P.pos[0] - ISLAND.x, P.pos[2] - ISLAND.z) > 125) return;      // out of sight: asleep
  for (const f of farm) {
    const K = FARM[f.mesh];
    f.tmr -= dt; f.call -= dt;
    const staying = f.st === 'graze' || f.st === 'rest' || f.st === 'look' || f.st === 'drink';
    if (staying) { f.sp += (0 - f.sp) * (1 - Math.exp(-5 * dt)); if (f.tmr <= 0) farmChoose(f); }
    else {                                                                      // walking, trotting or playing towards a spot
      const dx = f.tx - f.x, dz = f.tz - f.z, l = Math.hypot(dx, dz);
      const fast = f.st === 'trot' || f.st === 'play', want = fast ? K.run : K.walk * (f.young ? 1.25 : 1);
      f.sp += (want - f.sp) * (1 - Math.exp(-2.5 * dt));
      f.yaw += wrapAngle(Math.atan2(dx, dz) - f.yaw) * (1 - Math.exp(-(fast ? 3.5 : 2.5) * dt));
      const nx = f.x + Math.sin(f.yaw) * f.sp * dt, nz = f.z + Math.cos(f.yaw) * f.sp * dt;
      if (walkable(nx, nz)) { f.x = nx; f.z = nz; }
      else { f.st = 'look'; f.tmr = 1.5; f.sp = 0; f.drink = false; }
      if (l < (fast ? 2.5 : 1) && !staying) {
        if (f.st === 'play' && f.tmr > 0) { const [x, z] = farmNear(f, 9); farmGo(f, x, z); }
        else if (f.drink) { f.drink = false; f.st = 'drink'; f.tmr = 5 + Math.random() * 5; }
        else farmChoose(f);
      } else if (f.st === 'play' && f.tmr <= 0) farmChoose(f);
      f.gait += f.sp * dt * (fast ? 2.4 : 3.2);
    }
    // keep apart: nobody stands inside anybody else
    for (const g of farm) {
      if (g === f) continue;
      const dx = f.x - g.x, dz = f.z - g.z, d2 = dx * dx + dz * dz, min = (K.rad * f.s + FARM[g.mesh].rad * g.s) * 0.85;
      if (d2 < min * min && d2 > 1e-6) { const d = Math.sqrt(d2), push = (min - d) * 0.5; if (walkable(f.x + dx / d * push, f.z + dz / d * push)) { f.x += dx / d * push; f.z += dz / d * push; } }
    }
    // stand on the slope: height and tilt from the feet
    const fx = Math.sin(f.yaw) * 0.7 * f.s, fz = Math.cos(f.yaw) * 0.7 * f.s, hf = floorY(f.x + fx, f.z + fz), hb = floorY(f.x - fx, f.z - fz);
    f.y += ((hf + hb) / 2 - f.y) * (1 - Math.exp(-12 * dt));
    f.pitch += (Math.atan2(hf - hb, 1.4 * f.s) - f.pitch) * (1 - Math.exp(-8 * dt));
    // pose: lying down, head up or down, looking about
    f.lie += ((f.st === 'rest' ? 1 : 0) - f.lie) * (1 - Math.exp(-1.6 * dt));
    const t = simTime + f.ph, grazing = f.st === 'graze' || f.st === 'drink';
    let hp = 0.05, hy = 0;
    if (grazing) { hp = -K.down + Math.sin(t * 5) * 0.05 * (f.st === 'graze' ? 1 : 0.3); hy = Math.sin(t * 0.4) * 0.25; }
    else if (f.st === 'look') { hp = 0.15; hy = Math.sin(t * 0.9) * 0.8; }
    else if (f.st === 'rest') { hp = -0.15 + Math.sin(t * 3) * 0.04; hy = 0.9; }
    else if (f.sp > 0.3) hp = 0.05 + Math.sin(f.gait * 2) * 0.07 + (f.st === 'trot' ? 0.15 : 0);
    f.hp += (hp - f.hp) * (1 - Math.exp(-4 * dt)); f.hy += (hy - f.hy) * (1 - Math.exp(-3 * dt));
    // sounds and chewing
    if (f.st === 'graze' && (f.chew -= dt) <= 0) { f.chew = 0.55 + Math.random() * 0.3; chewSound([f.x, f.y, f.z]); }
    if (f.call <= 0) {
      f.call = (f.mesh === 'w_sheep' ? 6 : f.mesh === 'w_cow' ? 14 : 18) + Math.random() * 25;
      if (f.st !== 'graze' || Math.random() < 0.3) animalVoice(f.mesh === 'w_cow' ? (f.young ? 'calf' : 'moo') : f.mesh === 'w_sheep' ? (f.young ? 'lamb' : 'baa') : (Math.random() < 0.6 ? 'nicker' : 'neigh'), [f.x, f.y + 1, f.z]);
    }
  }
  if (Math.hypot(P.pos[0] - ISLAND.x, P.pos[2] - ISLAND.z) < 80) {                  // seals bark, gulls cry
    if (restingSeals.length && Math.random() < dt / 9) animalVoice('bark', [restingSeals[Math.floor(Math.random() * restingSeals.length)].x, 1, ISLAND.z]);
    if (Math.random() < dt / 7) animalVoice('gull', [ISLAND.x + (Math.random() - 0.5) * 30, 12, ISLAND.z + (Math.random() - 0.5) * 30]);
  }
}

function lifeInstances(inst, push, vis) {
  const near = (x, z, r) => (x - P.pos[0]) ** 2 + (z - P.pos[2]) ** 2 < r * r;
  const rot = (o, s, pitch, yaw) => {                      // an offset on the animal, turned by its tilt and heading
    const x = o[0] * s, y = o[1] * s, z = o[2] * s, cp = Math.cos(pitch), sp = Math.sin(pitch), y2 = cp * y + sp * z, z2 = -sp * y + cp * z, cy = Math.cos(yaw), sy = Math.sin(yaw);
    return [cy * x + sy * z2, y2, -sy * x + cy * z2];
  };
  for (const f of farm) {
    if (!near(f.x, f.z, 100)) continue;
    const K = FARM[f.mesh], s = f.s, moving = f.sp > 0.2, fast = f.st === 'trot' || f.st === 'play';
    const hop = f.st === 'play' ? Math.abs(Math.sin(simTime * 7 + f.ph)) * 0.35 * s : moving ? Math.abs(Math.sin(f.gait * 2)) * (fast ? 0.1 : 0.03) * s : 0;
    const base = [f.x, f.y + hop - K.lie * s * f.lie, f.z], pitch = f.pitch + (fast ? Math.sin(f.gait * 2) * 0.05 : 0);
    if (!vis(base, 2.5)) continue;
    push(K.body, inst(base, s, f.yaw, pitch, 0, 0, f.tint, 0, MAT.CREATURE, 0.03));
    const nk = V3.add(base, rot(K.neck, s, pitch, f.yaw));
    push(K.head, inst(nk, s, f.yaw + f.hy, pitch + f.hp, 0, 0, f.tint, 0, MAT.CREATURE, 0.03));
    if (f.lie > 0.9) continue;                              // lying down: the legs are tucked under
    const swing = moving ? Math.min(f.sp / (fast ? 2.5 : 0.9), 1) * (fast ? 0.8 : 0.45) : 0;
    for (let i = 0; i < 4; i++) {
      const ph = (i === 0 || i === 3 ? 0 : Math.PI), a = Math.sin(f.gait * 2 + ph) * swing;
      push(K.leg, inst(V3.add(base, rot(K.hips[i], s, pitch, f.yaw)), s, f.yaw, pitch + a, 0, 0, f.tint, 0, MAT.CREATURE, 0.03));
    }
  }
  for (const s of restingSeals) {
    if (!near(s.x, s.z, 90)) continue;
    const p = [s.x, floorY(s.x, s.z) + 0.1, s.z];
    if (vis(p, 2.5)) push('w_seal', inst(p, s.s * (1 + Math.sin(simTime * 1.2 + s.ph) * 0.012), s.yaw, 0, 0, 0, [1, 1, 1], 0, MAT.CREATURE, 0.03));
  }
  for (const o of otters) {
    if (!near(o.x, o.z, 90)) continue;
    const x = o.x + Math.sin(simTime * 0.05 + o.ph) * 3, z = o.z + Math.cos(simTime * 0.04 + o.ph) * 3, y = seaHeight(x, z, simTime) - 0.06;
    if (vis([x, y, z], 1)) push('w_otter', inst([x, y, z], 1.3, o.yaw + Math.sin(simTime * 0.2 + o.ph) * 0.4, 0, Math.sin(simTime * 0.8 + o.ph) * 0.06, 0, [1, 1, 1], 0, MAT.CREATURE, 0.03));
  }
  for (const o of octopi) {
    if (!near(o.x, o.z, 40)) continue;
    const t = simTime * o.sp + o.ph, x = o.x + Math.sin(t) * o.r, z = o.z + Math.cos(t * 0.8) * o.r, p = [x, floorY(x, z), z];
    if (vis(p, 1.5)) push('w_octopus', inst(p, o.s, Math.atan2(Math.cos(t), -Math.sin(t * 0.8) * 0.8), 0, 0, 0, [1, 1, 1], o.ph, MAT.CREATURE, 0.03));
  }
  for (const h of seahorses) {
    if (!near(h.x, h.z, 40)) continue;
    const p = [h.x + Math.sin(simTime * 0.3 + h.ph) * 0.3, h.y + Math.sin(simTime * 0.7 + h.ph) * 0.4, h.z];
    if (vis(p, 0.6)) push('w_seahorse', inst(p, h.s, h.ph + Math.sin(simTime * 0.2 + h.ph) * 0.6, 0, Math.sin(simTime + h.ph) * 0.08, 0, [1, 1, 1], 0, MAT.CREATURE, 0.04));
  }
}

// ---------------------------------------------------------------- coral reefs: fringing the island and scattered across the sea
const REEF_SITES = [];
function findReefSites(R) {
  const lairs = [ABYSS, TRENCH, STRAIT, ISLE, SIRENS, LEV_AT, TIA_HOME];
  for (let a = 0; a < 6.283; a += 0.5) {                       // a fringing reef where the water around the island turns shallow
    for (let r = 84; r > 40; r -= 2) {
      const x = ISLAND.x + Math.cos(a) * r, z = ISLAND.z + Math.sin(a) * r;
      if (floorY(x, z) > -5.5) { if (floorY(x, z) < -1.6) REEF_SITES.push({ x, z, r: 12, d: 1.2 }); break; }
    }
  }
  const sound = (x, z) => { for (let i = 0; i < 6; i++) { const y = floorY(x + Math.cos(i) * 16, z + Math.sin(i) * 16); if (y > -2.5 || y < -14) return false; } return true; };
  for (let t = 0, n = 0; n < 8 && t < 600; t++) {            // big reefs on shallow banks, away from the lairs and each other
    const a = R() * 6.283, r = 60 + R() * 360, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x - ISLAND.x, z - ISLAND.z) < 130 || Math.hypot(x, z - 20) < 75 || lairs.some((c) => Math.hypot(x - c.x, z - c.z) < 120)) continue;
    if (REEF_SITES.some((s) => s.r > 20 && Math.hypot(x - s.x, z - s.z) < 100) || !sound(x, z)) continue;
    REEF_SITES.push({ x, z, r: 24 + R() * 8, d: 1 }); n++;
  }
}
function reefDressing(place, inst, R, pick, bommie, coral, colliders) {
  findReefSites(R);
  const PAL = [[0.85, 0.25, 0.2], [0.95, 0.55, 0.12], [0.75, 0.22, 0.55], [0.35, 0.28, 0.75], [0.9, 0.8, 0.25], [0.25, 0.65, 0.55], [0.9, 0.45, 0.55], [0.3, 0.85, 0.4]];
  for (const s of REEF_SITES) {
    const spot = (rad = s.r) => { for (let t = 0; t < 12; t++) { const a = R() * 6.283, d = Math.sqrt(R()) * rad, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, y = floorY(x, z); if (y < -1.4 && y > -16) return [x, y, z]; } return null; };
    for (let k = 0, n = Math.round(s.r * s.r * 0.12 * s.d); k < n; k++) { const p = spot(); if (p) bommie(p[0], p[2], 0.6 + R() * R() * 2.2); }
    for (let k = 0, n = Math.round(s.r * s.r * 0.75 * s.d); k < n; k++) { const p = spot(); if (p) coral(p[0], p[2]); }
    for (let k = 0, n = Math.round(s.r * 0.8); k < n; k++) {         // table corals: broad plates on short stalks
      const p = spot(); if (!p) continue;
      const sc = 0.9 + R() * 1.9;
      place('w_table', inst([p[0], p[1], p[2]], sc, R() * 6.28, 0, 0, 0, pick(PAL), 0, MAT.PLANT));
      colliders.push({ p: [p[0], p[1] + 0.4 * sc, p[2]], r: 0.8 * sc });
    }
    for (let k = 0, n = Math.round(s.r * 0.9); k < n; k++) { const p = spot(); if (p) place('w_stag', inst([p[0], p[1], p[2]], 1.4 + R() * 1.6, R() * 6.28, 0, 0, 0, pick(PAL), 0, MAT.PLANT)); }
    for (let k = 0, n = Math.round(s.r * 0.9); k < n; k++) { const p = spot(); if (p) place('w_pipe', inst([p[0], p[1], p[2]], 0.8 + R() * 1.2, R() * 6.28, 0, 0, 0, pick(PAL), 0, MAT.PLANT)); }
    for (let k = 0, n = Math.round(s.r * 0.2); k < n; k++) { const p = spot(); if (p) place('w_clam', inst([p[0], p[1], p[2]], 0.8 + R() * 1.1, R() * 6.28, 0, 0, 0, pick([[0.2, 0.5, 1.0], [0.3, 0.9, 0.5], [0.7, 0.3, 0.9], [0.9, 0.6, 0.2]]), 0, MAT.PLANT)); }
    for (let k = 0, n = Math.round(s.r * 1.1); k < n; k++) { const p = spot(); if (p) place('w_urchin', inst([p[0], p[1] + 0.05, p[2]], 0.5 + R() * 0.7, R() * 6.28, 0, 0, 0, [0.35 + R() * 0.2, 0.1, 0.45], 0, MAT.PLANT)); }
  }
}
