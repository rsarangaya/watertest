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

  // cow: round, patched, big friendly head (coat colour = instance tint)
  const cow = new Mesh();
  cow.ellipsoid([0, 0.98, -0.05], [0.52, 0.5, 0.88], (n) => (noise3d(n[0] * 1.9 + 7, n[1] * 1.9, n[2] * 1.9) > 0.56 ? [0.12, 0.1, 0.1] : [1, 1, 1]), 22, 16, lumpy(4, 0.1, 3));
  cow.ellipsoid([0, 1.08, 0.98], [0.32, 0.3, 0.34], [1, 1, 1], 16, 12);
  cow.ellipsoid([0, 0.93, 1.3], [0.23, 0.17, 0.15], pink, 12, 8);
  eyes(cow, 0.2, 1.16, 1.17, 0.055);
  for (const s of [-1, 1]) {
    cow.ellipsoid([s * 0.36, 1.2, 0.88], [0.14, 0.055, 0.08], [0.2, 0.17, 0.15], 8, 6);
    cow.tube([[s * 0.17, 1.32, 0.9], [s * 0.3, 1.45, 0.88]], [0.04, 0.012], 6, cream);
  }
  cow.ellipsoid([0, 0.58, -0.5], [0.14, 0.1, 0.16], pink, 8, 6);
  hoofLegs(cow, [[0.3, 0.55], [-0.3, 0.55], [0.3, -0.6], [-0.3, -0.6]], 0.115, 0.7, [1, 1, 1]);
  cow.tube([[0, 1.25, -0.9], [0, 0.85, -1.05], [0, 0.45, -1.02]], [0.04, 0.03, 0.025], 6, dark);
  cow.ellipsoid([0, 0.4, -1.02], [0.06, 0.1, 0.06], dark, 8, 6);
  M.w_cow = cow;

  // horse: a small, round pony
  const horse = new Mesh();
  const mane = [0.1, 0.08, 0.07];
  horse.ellipsoid([0, 1.0, -0.05], [0.34, 0.4, 0.74], [1, 1, 1], 20, 14);
  horse.tube([[0, 1.15, 0.5], [0, 1.5, 0.82], [0, 1.72, 0.98]], [0.23, 0.2, 0.17], 8, [1, 1, 1]);
  horse.tube([[0, 1.78, 0.98], [0, 1.66, 1.35], [0, 1.58, 1.52]], [0.19, 0.16, 0.1], 8, [1, 1, 1]);
  horse.ellipsoid([0, 1.57, 1.55], [0.1, 0.09, 0.09], [0.35, 0.28, 0.28], 8, 6);
  eyes(horse, 0.15, 1.8, 1.22, 0.05);
  for (const s of [-1, 1]) horse.tube([[s * 0.09, 1.9, 1.02], [s * 0.11, 2.1, 0.98]], [0.055, 0.012], 6, [1, 1, 1]);
  horse.tube([[0, 1.9, 1.0], [0, 1.75, 0.78], [0, 1.45, 0.5], [0, 1.3, 0.25]], [0.07, 0.09, 0.08, 0.04], 6, mane);
  horse.tube([[0, 1.28, -0.75], [0, 0.95, -1.05], [0, 0.35, -1.12]], [0.06, 0.1, 0.035], 7, mane);
  hoofLegs(horse, [[0.2, 0.5], [-0.2, 0.5], [0.2, -0.6], [-0.2, -0.6]], 0.075, 0.75, [1, 1, 1]);
  M.w_horse = horse;

  // sheep: a cloud with a small dark face
  const sheep = new Mesh();
  const wool = [0.97, 0.95, 0.9];
  sheep.ellipsoid([0, 0.74, 0], [0.46, 0.42, 0.58], wool, 20, 14, lumpy(9, 0.28, 5));
  for (const s of [-1, 1]) sheep.ellipsoid([s * 0.26, 0.98, 0.18], [0.24, 0.2, 0.28], wool, 12, 8, lumpy(3, 0.2, 5));
  sheep.ellipsoid([0, 0.78, 0.68], [0.17, 0.2, 0.2], [0.2, 0.17, 0.15], 12, 9);
  sheep.ellipsoid([0, 0.99, 0.6], [0.2, 0.12, 0.16], wool, 10, 8, lumpy(6, 0.25, 5));
  for (const s of [-1, 1]) {
    sheep.ellipsoid([s * 0.2, 0.84, 0.62], [0.1, 0.04, 0.06], [0.24, 0.2, 0.18], 8, 6);
    sheep.ellipsoid([s * 0.1, 0.85, 0.83], [0.035, 0.04, 0.03], [0.95, 0.95, 0.8], 6, 5);
  }
  sheep.ellipsoid([0, 0.72, -0.58], [0.13, 0.12, 0.12], wool, 8, 6);
  hoofLegs(sheep, [[0.2, 0.3], [-0.2, 0.3], [0.2, -0.32], [-0.2, -0.32]], 0.06, 0.4, [0.22, 0.19, 0.17]);
  M.w_sheep = sheep;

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
    for (const h of [0.6, 1.8, 3.0]) colliders.push({ p: [p[0] + Math.sin(yaw) * 0.1, y + h * s, p[1]], r: 0.4 * s });
  }
  for (let k = 0; k < 34; k++) { const p = spot(1.2); if (p) place('w_bush', inst([p[0], floorY(p[0], p[1]) - 0.05, p[1]], 0.8 + R() * 0.9, R() * 6.28, 0, 0, 0, [0.8 + R() * 0.4, 1, 0.8], 0, MAT.PLANT)); }
  const pastel = [[1.0, 0.7, 0.8], [1.0, 0.95, 0.6], [0.8, 0.8, 1.0], [1.0, 0.8, 0.6], [1, 1, 1]];
  for (let k = 0; k < 260; k++) { const p = spot(1.0); if (p) place('w_flower', inst([p[0], floorY(p[0], p[1]), p[1]], 0.9 + R() * 0.7, R() * 6.28, 0, 0, 0, pick(pastel), 0, MAT.PLANT)); }
  for (let k = 0; k < 800; k++) { const p = spot(0.8); if (p) place('grass', inst([p[0], floorY(p[0], p[1]), p[1]], 0.45 + R() * 0.5, R() * 6.28, 0, 0, ANIM.SWAY, [0.75 + R() * 0.3, 1.1, 0.5], R() * 9, MAT.PLANT)); }
  for (let k = 0; k < 26; k++) {
    const p = spot(-0.4, 54); if (!p) continue;
    const s = 0.4 + R() * R() * 1.6, y = floorY(p[0], p[1]) + s * 0.2;
    place(pick(['rock0', 'rock1', 'rock2']), inst([p[0], y, p[1]], s, R() * 6.28, (R() - 0.5) * 0.4, (R() - 0.5) * 0.4, 0, [1, 1, 1], 0, MAT.ROCK));
    if (s > 0.7) colliders.push({ p: [p[0], y, p[1]], r: s * 0.7 });
  }
}

// ---------------------------------------------------------------- the animals
const farm = [], restingSeals = [], otters = [], octopi = [], seahorses = [];
function initLife() {
  const R = mulberry(2024);
  const path = (mesh, cx, cz, rx, rz, y, speed, scale, anim, ph, tint = [1, 1, 1]) => animals.push({ mesh, cx, cz, rx, rz, y, speed, scale, anim, tint, ph });
  const clearOf = (cx, cz, r) => Math.hypot(cx - ISLAND.x, cz - ISLAND.z) > r + 70 && (!RAWR || [ABYSS, TRENCH, STRAIT, ISLE, SIRENS, LEV_AT, TIA_HOME].every((c) => Math.hypot(cx - c.x, cz - c.z) > r + 90));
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
  // farm animals graze in three herds
  const anchor = () => { for (let t = 0; t < 200; t++) { const a = R() * 6.283, r = Math.sqrt(R()) * 22, x = ISLAND.x + Math.cos(a) * r, z = ISLAND.z + Math.sin(a) * r; if (landAt(x, z, 1.2)) return [x, z]; } return [ISLAND.x, ISLAND.z]; };
  const herd = (mesh, n, sp, sc, tints, kids) => {
    const [ax, az] = anchor();
    for (let i = 0; i < n + kids; i++) {
      const young = i >= n, a = R() * 6.283, r = R() * 6;
      farm.push({ mesh, x: ax + Math.cos(a) * r, z: az + Math.sin(a) * r, ax, az, yaw: R() * 6.28, y: 0, s: (young ? 0.6 : 1) * (sc + R() * 0.12), tint: tints[i % tints.length], sp: sp * (young ? 1.15 : 1), wait: R() * 5, tx: 0, tz: 0, ph: R() * 9, moo: 5 + R() * 25 });
    }
  };
  herd('w_cow', 6, 0.5, 0.95, [[1, 1, 1], [0.9, 0.6, 0.4], [1, 1, 1], [0.7, 0.55, 0.45]], 2);
  herd('w_sheep', 8, 0.55, 0.95, [[1, 1, 1], [0.95, 0.92, 0.88], [0.8, 0.78, 0.74]], 3);
  herd('w_horse', 4, 1.1, 0.85, [[0.55, 0.3, 0.15], [0.9, 0.9, 0.92], [0.2, 0.15, 0.12], [0.7, 0.5, 0.25]], 1);
  for (const f of farm) f.y = floorY(f.x, f.z);
}

function updateLife(dt) {
  if (Math.hypot(P.pos[0] - ISLAND.x, P.pos[2] - ISLAND.z) > 120) return;      // out of sight: asleep
  for (const f of farm) {
    if (f.wait > 0) f.wait -= dt;
    else {
      const dx = f.tx - f.x, dz = f.tz - f.z, l = Math.hypot(dx, dz);
      if (l < 0.5) {
        f.wait = 2 + Math.random() * 7;
        for (let t = 0; t < 8; t++) { const x = f.ax + (Math.random() - 0.5) * 22, z = f.az + (Math.random() - 0.5) * 22; if (landAt(x, z, 1.0)) { f.tx = x; f.tz = z; break; } }
      } else {
        f.yaw += wrapAngle(Math.atan2(dx, dz) - f.yaw) * (1 - Math.exp(-3 * dt));
        const nx = f.x + Math.sin(f.yaw) * f.sp * dt, nz = f.z + Math.cos(f.yaw) * f.sp * dt;
        if (landAt(nx, nz, 0.9)) { f.x = nx; f.z = nz; f.y = floorY(nx, nz); } else f.wait = 1;
      }
    }
    if (f.mesh !== 'w_horse' && Math.hypot(f.x - P.pos[0], f.z - P.pos[2]) < 22 && (f.moo -= dt) <= 0) {   // a soft moo or baa
      f.moo = 12 + Math.random() * 30;
      const cowish = f.mesh === 'w_cow';
      Sound.tone(cowish ? 115 : 330, cowish ? 0.9 : 0.5, 0.05); if (!cowish) Sound.tone(300, 0.4, 0.04);
    }
  }
}

function lifeInstances(inst, push, vis) {
  const near = (x, z, r) => (x - P.pos[0]) ** 2 + (z - P.pos[2]) ** 2 < r * r;
  for (const f of farm) {
    if (!near(f.x, f.z, 100)) continue;
    const walking = f.wait <= 0, t = simTime * 6 + f.ph;
    const p = [f.x, f.y + (walking ? Math.abs(Math.sin(t)) * 0.05 * f.s : 0), f.z];
    if (vis(p, 2.5)) push(f.mesh, inst(p, f.s, f.yaw, walking ? 0 : 0.08 + Math.sin(simTime * 1.3 + f.ph) * 0.04, walking ? Math.sin(t) * 0.04 : 0, 0, f.tint, 0, MAT.CREATURE, 0.03));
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
