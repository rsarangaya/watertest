// Extra sea life: dolphins, whales, gulls, rays, crabs and anglerfish.
// Shares globals with world.js / boat.js / main.js at run time.
'use strict';

// ---------------------------------------------------------------- models
// whale or dolphin: length 1, facing +z, flat horizontal tail
function cetaceanMesh(o) {
  const m = new Mesh();
  const prof = (z) => { const t = z + 0.5; return Math.max(0.035, Math.pow(Math.sin(Math.PI * clamp(t * 0.88 + 0.08, 0, 1)), 0.75) * smooth(-0.05, 0.45, t)); };
  m.surface(22, 28, (u, v) => {
    const z = -0.42 + v * 0.9, a = -u * Math.PI * 2, r = prof(z), y = Math.sin(a), x = Math.cos(a);
    const k = smooth(-0.45, 0.2, y);
    const groove = y < -0.35 && Math.abs(Math.sin(u * 90)) > 0.75 ? o.groove : 1;
    const c = [0, 1, 2].map((i) => lerp(o.belly[i] * groove, o.back[i], k));
    if (z > 0.3 && z < 0.33 && y > -0.2 && y < 0.1 && Math.abs(x) > 0.8) return { p: [x * r * o.wide, y * r * o.tall, z], c: [0.02, 0.02, 0.02] };
    return { p: [x * r * o.wide, y * r * o.tall, z], c };
  });
  if (o.beak) m.tube([[0, -0.015, 0.44], [0, -0.025, 0.55]], [0.028, 0.012], 8, o.back);
  for (const s of [-1, 1]) {
    m.fin([[0, 0, -0.4], [s * 0.17, 0, -0.52], [s * 0.02, 0, -0.49]], o.back);
    m.fin([[s * o.wide * 0.8, -o.tall * 0.45, 0.2], [s * (o.wide + o.flipper), -o.tall * 0.9, 0.02], [s * o.wide * 0.85, -o.tall * 0.5, 0.08]], o.back);
  }
  m.fin([[0, o.tall * 0.8, 0], [0, o.tall + o.dorsal, -0.14], [0, o.tall * 0.65, -0.14]], o.back);
  return m;
}
function gullMesh() {            // wingspan 2
  const m = new Mesh();
  m.ellipsoid([0, 0, 0], [0.09, 0.08, 0.28], [1.1, 1.1, 1.1], 10, 8);
  m.tube([[0, 0.02, 0.26], [0, 0.0, 0.37]], [0.025, 0.004], 5, [1.0, 0.65, 0.1]);
  m.fin([[0, 0, -0.22], [0.1, 0, -0.42], [-0.1, 0, -0.42]], [0.9, 0.9, 0.9]);
  for (const s of [-1, 1]) {
    m.fin([[s * 0.06, 0.02, 0.12], [s * 0.55, 0.02, 0.1], [s * 0.55, 0.02, -0.1], [s * 0.06, 0.02, -0.12]], [0.85, 0.87, 0.9]);
    m.fin([[s * 0.55, 0.02, 0.1], [s * 1.0, 0.02, -0.1], [s * 0.55, 0.02, -0.1]], [0.18, 0.2, 0.23]);
  }
  return m;
}
function crabMesh() {
  const m = new Mesh();
  const shell = [0.75, 0.22, 0.08];
  m.ellipsoid([0, 0.2, 0], [0.42, 0.17, 0.3], shell, 14, 8);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) { const z = -0.2 + k * 0.17; m.tube([[s * 0.3, 0.18, z], [s * 0.58, 0.3, z * 1.4], [s * 0.72, 0.0, z * 1.7]], [0.045, 0.032, 0.008], 4, shell); }
    m.tube([[s * 0.25, 0.2, 0.2], [s * 0.48, 0.27, 0.4], [s * 0.34, 0.26, 0.56]], [0.06, 0.07, 0.04], 6, shell);
    m.ellipsoid([s * 0.28, 0.27, 0.6], [0.11, 0.08, 0.13], [0.85, 0.3, 0.1], 8, 6);
    m.ellipsoid([s * 0.11, 0.38, 0.24], [0.04, 0.06, 0.04], [0.03, 0.03, 0.03], 6, 4);
  }
  return m;
}
function anglerMesh() {          // length about 1, facing +z
  const m = new Mesh();
  const dark = [0.12, 0.09, 0.1];
  m.ellipsoid([0, 0, 0], [0.28, 0.34, 0.42], dark, 18, 14, lumpy(41, 0.2, 4));
  m.tube([[0, 0, -0.35], [0, 0, -0.6]], [0.16, 0.03], 8, dark);
  m.fin([[0, 0.02, -0.55], [0, 0.22, -0.8], [0, -0.22, -0.8]], dark);
  for (let k = -3; k <= 3; k++) {
    m.tube([[k * 0.06, -0.14, 0.38], [k * 0.06, -0.02, 0.42]], [0.016, 0.001], 4, [0.9, 0.88, 0.75]);
    m.tube([[k * 0.06, 0.08, 0.39], [k * 0.06, -0.04, 0.43]], [0.014, 0.001], 4, [0.9, 0.88, 0.75]);
  }
  for (const s of [-1, 1]) m.ellipsoid([s * 0.15, 0.15, 0.34], [0.045, 0.045, 0.045], [0.9, 0.95, 0.7], 8, 6);
  m.tube([[0, 0.3, 0.15], [0, 0.55, 0.35], [0, 0.46, 0.6]], [0.018, 0.01, 0.008], 4, dark);
  return m;
}
function wildlifeMeshes() {
  return {
    dolphin: cetaceanMesh({ tall: 0.12, wide: 0.1, back: [0.3, 0.4, 0.5], belly: [0.85, 0.87, 0.9], groove: 1, beak: true, flipper: 0.12, dorsal: 0.09 }),
    whale: cetaceanMesh({ tall: 0.13, wide: 0.13, back: [0.1, 0.14, 0.2], belly: [0.7, 0.72, 0.72], groove: 0.45, beak: false, flipper: 0.26, dorsal: 0.03 }),
    gull: gullMesh(), crab: crabMesh(), angler: anglerMesh(),
  };
}

// ---------------------------------------------------------------- behaviour
const pods = [], gulls = [], whales = [], crabs = [], anglers = [], rays = [];
function initMoreWildlife() {
  const R = mulberry(907);
  // more shoals out in the wider sea
  const shoals = [
    [18, 40, 3, 45, 'reefFish', [1.0, 0.3, 0.5], 0.2], [-30, 30, 3, 50, 'reefFish', [0.2, 0.9, 0.9], 0.2], [90, 90, 9, 80, 'fish', [0.9, 0.8, 0.4], 0.45],
    [-100, -90, 8, 90, 'fish', [0.6, 0.75, 0.95], 0.3], [-185, -130, 5, 60, 'reefFish', [1.0, 0.45, 0.1], 0.28], [70, -140, 7, 70, 'fish', [0.85, 0.9, 0.7], 0.55],
    [-40, 140, 9, 70, 'fish', [0.5, 0.9, 0.8], 0.32], [150, 60, 6, 60, 'reefFish', [0.8, 0.2, 0.9], 0.3],
  ];
  for (const [x, z, h, n, mesh, tint, size] of shoals) {
    const s = { home: [x, Math.min(floorY(x, z) + h, -1.8), z], mesh, tint, list: [], ph: R() * 9 };
    for (let i = 0; i < Math.round(n * 0.7); i++) s.list.push({ p: [x + (R() - 0.5) * 5, s.home[1] + (R() - 0.5) * 2, z + (R() - 0.5) * 5], v: [R() - 0.5, 0, R() - 0.5], s: size * (0.75 + R() * 0.5), ph: R() * 6.28 });
    schools.push(s);
  }
  const path = (mesh, cx, cz, rx, rz, y, speed, scale, anim, ph) => animals.push({ mesh, cx, cz, rx, rz, y, speed, scale, anim, tint: [1, 1, 1], ph });
  path('turtle', -60, 40, 20, 26, -5, 0.035, 1.2, ANIM.WING, 2);
  path('turtle', 70, 70, 24, 18, -7, 0.03, 1.6, ANIM.WING, 5);
  path('shark', TRENCH.x + 5, TRENCH.z + 5, 34, 30, -22, 0.05, 3.0, ANIM.FISH, 1);
  path('shark', 110, -60, 30, 42, -24, 0.04, 3.8, ANIM.FISH, 4);
  path('manta', 30, 85, 34, 26, -11, 0.03, 2.6, ANIM.WING, 3);

  // shoals, turtles and mantas scattered through the outer sea
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4, r = 140 + (i * 97) % 290, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 3 + R() * 6;
    if (Math.hypot(x - ISLAND.x, z - ISLAND.z) < 95) continue;                      // keep clear of the island
    const mesh = i % 3 ? 'fish' : 'reefFish', tint = [0.4 + R() * 0.6, 0.4 + R() * 0.6, 0.3 + R() * 0.7], n = 30 + (R() * 30 | 0), size = 0.22 + R() * 0.2;
    const s = { home: [x, Math.min(floorY(x, z) + h, -1.8), z], mesh, tint, list: [], ph: R() * 9 };
    for (let k = 0; k < n; k++) s.list.push({ p: [x + (R() - 0.5) * 5, s.home[1] + (R() - 0.5) * 2, z + (R() - 0.5) * 5], v: [R() - 0.5, 0, R() - 0.5], s: size * (0.75 + R() * 0.5), ph: R() * 6.28 });
    schools.push(s);
    if (i % 4 === 0) path(i % 8 ? 'turtle' : 'manta', x * 0.9, z * 0.9, 24, 20, -6, 0.035, i % 8 ? 1.4 : 2.6, ANIM.WING, i);
  }

  for (const [x, z, n] of [[0, 25, 5], [-60, -120, 6], [60, 110, 4]]) {
    const pod = { x, z, list: [] };
    for (let i = 0; i < n; i++) pod.list.push({ p: [x + i * 2, -3, z], yaw: 0, pitch: 0, ph: R() * 9, off: [(i % 2 ? 1 : -1) * (2.2 + i * 0.7), 1.5 - i * 1.3], s: 2.2 + R() * 0.8, was: true });
    pods.push(pod);
  }
  for (const [cx, cz, r, y, s, ph] of [[-20, 100, 90, -17, 15, 0], [80, -80, 70, -22, 11, 2.5], [TRENCH.x + 20, TRENCH.z, 55, -15, 13, 4]]) whales.push({ cx, cz, r, y, s, ph });
  for (let i = 0; i < 18; i++) gulls.push({ r: 8 + R() * 30, h: 6 + R() * 14, w: (R() < 0.5 ? -1 : 1) * (0.12 + R() * 0.2), ph: R() * 6.28, home: i < 10 });
  for (let i = 0; i < 90; i++) {
    const a = R() * 6.28, r = Math.sqrt(R()) * (i < 50 ? 40 : 150);
    crabs.push({ x: Math.cos(a) * r, z: 15 + Math.sin(a) * r, yaw: R() * 6.28, s: 0.25 + R() * 0.35, ph: R() * 9, go: 0 });
  }
  for (let i = 0; i < 30; i++) {
    const c = i < 18 ? ABYSS : TRENCH, a = R() * 6.28, r = 14 + R() * 34, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    anglers.push({ x, z, y: Math.max(floorY(x, z) + 2 + R() * 10, -66), s: 0.7 + R() * 1.1, ph: R() * 9 });
  }
  for (let i = 0; i < 12; i++) rays.push({ cx: (R() - 0.5) * 150, cz: (R() - 0.5) * 150, r: 5 + R() * 14, w: 0.04 + R() * 0.06, s: 0.7 + R() * 0.8, ph: R() * 9 });
}

function updateMoreWildlife(dt) {
  const riding = !B.wrecked && Math.abs(B.speed) > 2.5 && KR.state !== 'ambush';
  for (const pod of pods) {
    if (!pod.list.length) continue;
    const ride = riding && Math.hypot(B.x - pod.list[0].p[0], B.z - pod.list[0].p[2]) < 45;   // bow riding
    for (let i = 0; i < pod.list.length; i++) {
      const d = pod.list[i], t = simTime * 0.16 + i * 0.12;
      const leap = Math.sin(simTime * 1.5 + d.ph);
      let to;
      if (ride) to = boatPoint(d.off[0], 0, d.off[1] + 3);
      else to = [pod.x + Math.sin(t) * 24 + d.off[0], 0, pod.z + Math.cos(t) * 24 + d.off[1]];
      const dx = to[0] - d.p[0], dz = to[2] - d.p[2], l = Math.hypot(dx, dz) || 1;
      const step = Math.min(l, (ride ? Math.abs(B.speed) + 2.5 : 5) * dt);
      d.p[0] += dx / l * step; d.p[2] += dz / l * step;
      const want = ride && l < 3 ? B.heading : Math.atan2(dx, dz);
      d.yaw += wrapAngle(want - d.yaw) * (1 - Math.exp(-4 * dt));
      const y = Math.max(-1.6 + leap * 2.6, floorY(d.p[0], d.p[2]) + 0.8);
      d.pitch = Math.cos(simTime * 1.5 + d.ph) * 0.75 + Math.sin(simTime * 6 + d.ph) * 0.06;
      d.p[1] = y;
      const under = y < seaHeight(d.p[0], d.p[2], simTime);
      if (under !== d.was) {
        if (Math.hypot(d.p[0] - P.pos[0], d.p[2] - P.pos[2]) < 40) { splash([d.p[0], y, d.p[2]], 26); ripple(d.p[0], d.p[2], 0.8, -0.05); }
        d.was = under;
      }
    }
  }
  for (const c of crabs) {
    const dx = c.x - P.pos[0], dz = c.z - P.pos[2], near = dx * dx + dz * dz < 9 && P.pos[1] < floorY(c.x, c.z) + 3;
    c.go -= dt;
    if (near) { c.yaw = Math.atan2(dx, dz) + Math.PI / 2; c.go = 0.6; }
    else if (c.go < -3 && Math.random() < dt * 0.4) { c.go = 1 + Math.random(); c.yaw += (Math.random() - 0.5) * 2.5; }
    if (c.go > 0) { const v = (near ? 1.6 : 0.35) * dt; c.x -= Math.cos(c.yaw) * v; c.z += Math.sin(c.yaw) * v; }   // crabs walk sideways
  }
}

function moreWildlifeInstances(inst, push, vis) {
  for (const pod of pods) for (const d of pod.list) if (vis(d.p, 2)) push('dolphin', inst(d.p, d.s, d.yaw, d.pitch, 0, 0, [1, 1, 1], 0, MAT.CREATURE, 0.02));
  for (const w of whales) {
    const t = simTime * 3 / w.r + w.ph;
    const p = [w.cx + Math.sin(t) * w.r, 0, w.cz + Math.cos(t) * w.r];
    p[1] = Math.max(w.y + Math.sin(simTime * 0.09 + w.ph) * 7, floorY(p[0], p[2]) + 3);
    if ((w.p = p) && vis(p, w.s * 0.6)) push('whale', inst(p, w.s, t + Math.PI / 2, Math.sin(simTime * 0.9 + w.ph) * 0.07, 0, 0, [1, 1, 1], 0, MAT.CREATURE, 0.03));
  }
  for (const g of gulls) {                        // half circle the reef, half follow the boat
    const t = simTime * g.w + g.ph, cx = g.at ? g.at.x : g.home ? 0 : B.x, cz = g.at ? g.at.z : g.home ? 10 : B.z;
    const p = [cx + Math.sin(t) * g.r, g.h + Math.sin(simTime * 0.5 + g.ph) * 1.5, cz + Math.cos(t) * g.r];
    if (vis(p, 1)) push('gull', inst(p, 0.7, t + (g.w > 0 ? 1 : -1) * Math.PI / 2, 0, -Math.sign(g.w) * 0.25, ANIM.WING, [1, 1, 1], g.ph * 3, MAT.CREATURE, 0.05));
  }
  for (const c of crabs) {
    if (Math.hypot(c.x - P.pos[0], c.z - P.pos[2]) > 25) { c.p = null; continue; }
    const p = c.p = [c.x, 0, c.z];
    p[1] = floorY(c.x, c.z) + (c.go > 0 ? Math.abs(Math.sin(simTime * 14 + c.ph)) * 0.03 : 0);
    if (vis(p, 0.5)) push('crab', inst(p, c.s, c.yaw, 0, 0, 0, [1, 1, 1], 0, MAT.CREATURE, 0.04));
  }
  for (const a of anglers) {
    const yaw = a.ph + Math.sin(simTime * 0.13 + a.ph) * 1.5;
    const p = [a.x + Math.sin(simTime * 0.11 + a.ph) * 3, a.y + Math.sin(simTime * 0.4 + a.ph) * 0.6, a.z + Math.cos(simTime * 0.09 + a.ph) * 3];
    a.p = p;
    if (!vis(p, 1.5)) continue;
    push('angler', inst(p, a.s, yaw, 0, 0, ANIM.FISH, [1, 1, 1], a.ph, MAT.CREATURE, 0.05));
    push('orb', inst([p[0] + Math.sin(yaw) * 0.62 * a.s, p[1] + 0.44 * a.s, p[2] + Math.cos(yaw) * 0.62 * a.s], 0.07 * a.s, 0, 0, 0, 0, [0.5, 1.0, 0.9], 0, MAT.RELIC, 2));
  }
  for (const r of rays) {
    const t = simTime * r.w + r.ph, x = r.cx + Math.sin(t) * r.r, z = r.cz + Math.cos(t) * r.r;
    if (Math.hypot(x - P.pos[0], z - P.pos[2]) > 40) continue;
    const p = r.p = [x, Math.min(floorY(x, z) + 0.7, -1), z];
    if (vis(p, 1.5)) push('manta', inst(p, r.s, t + Math.PI / 2, 0, 0, ANIM.WING, [3.2, 2.5, 1.7], r.ph, MAT.CREATURE));
  }
}
