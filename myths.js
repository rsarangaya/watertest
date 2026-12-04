// Aspidochelone (the island that is not), Scylla & Charybdis (the strait) and Bakunawa (the storm serpent),
// plus hunting wildlife and the amphorae the monsters guard.
// Shares globals with world.js / boat.js / boss.js / kraken.js / wildlife.js / main.js at run time.
'use strict';

const STRAIT = { x: -320 * MAPK, z: 0 };
const ISLE = { x: 226 * MAPK, z: 226 * MAPK };
const WRATH_LIMIT = 15;

// ---------------------------------------------------------------- models
function mythMeshes() {
  // the "island": a turtle shell with sand, scrub and palms on its crown; origin at sea level
  const isle = new Mesh();
  isle.surface(48, 26, (u, v) => {
    const a = u * Math.PI * 2, t = v * 2 - 1;                // -1 belly, 0 rim, +1 crown
    const r = 16 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 2.2)));
    const y = t > 0 ? -2 + t * 5.6 : -2 + t * 4;
    const lumps = (noise3d(Math.cos(a) * 5, t * 6, Math.sin(a) * 5) - 0.5) * 1.3;
    const plate = Math.abs(Math.sin(a * 9) * Math.sin(t * 11));
    let c = plate < 0.12 ? [0.09, 0.08, 0.04] : [0.22, 0.2, 0.09];
    if (y > 0.2) c = noise3d(Math.cos(a) * 9, y, Math.sin(a) * 9) > 0.52 ? [0.16, 0.38, 0.1] : [0.78, 0.66, 0.4];
    return { p: [Math.cos(a) * (r + lumps * (r > 1 ? 1 : 0)), y + lumps * 0.4, Math.sin(a) * (r * 1.15)], c };
  });
  for (const [x, z, h, lean] of [[-4, 2, 6.5, 1.4], [3, -3, 8, -1.8], [6, 5, 5, 1.1], [-7, -6, 5.5, -1]]) {
    const base = [x, 2.3, z], top = [x + lean, 2.3 + h, z + lean * 0.4];
    isle.tube([base, [x + lean * 0.3, 2.3 + h * 0.55, z], top], [0.38, 0.27, 0.18], 7, [0.35, 0.24, 0.12]);
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * 6.283, d = [Math.cos(a), Math.sin(a)], side = [-d[1] * 0.45, d[0] * 0.45];
      const mid = [top[0] + d[0] * 1.8, top[1] + 0.5, top[2] + d[1] * 1.8], end = [top[0] + d[0] * 3.6, top[1] - 1, top[2] + d[1] * 3.6];
      isle.fin([top, [mid[0] + side[0], mid[1], mid[2] + side[1]], end, [mid[0] - side[0], mid[1], mid[2] - side[1]]], [0.12, 0.42, 0.09]);
    }
  }
  const hide = (n) => { const s = 0.75 + noise3d(n[0] * 8, n[1] * 8, n[2] * 8) * 0.6; return [0.22 * s, 0.26 * s, 0.13 * s]; };
  const head = new Mesh();                         // origin at the base of the neck, facing +z
  head.tube([[0, 0, -3], [0, -0.2, 1], [0, 0, 3.5]], [2.6, 2.1, 1.9], 16, [0.2, 0.23, 0.12]);
  head.ellipsoid([0, 0.2, 5.2], [2.5, 2.1, 3], hide, 24, 18, lumpy(51, 0.15, 3));
  head.tube([[0, -0.2, 7.2], [0, -0.5, 8.3], [0, -1.5, 8.7]], [0.9, 0.45, 0.02], 8, [0.45, 0.38, 0.2]);   // hooked beak
  const flipper = new Mesh();                      // unit length towards +x
  flipper.surface(16, 8, (u, v) => {
    const a = v * Math.PI * 2, w = 0.2 * Math.sin(Math.PI * clamp(u * 0.85 + 0.12, 0, 1));
    return { p: [u, Math.sin(a) * 0.035 * (1 - u), Math.cos(a) * w - u * u * 0.22], c: noise3d(u * 16, v * 8, 3) > 0.6 ? [0.45, 0.45, 0.22] : [0.2, 0.25, 0.12] };
  });

  // Bakunawa
  const bakHead = new Mesh();                      // facing +z
  const scale = (n) => { const s = 0.7 + noise3d(n[0] * 9, n[1] * 9, n[2] * 9) * 0.7; return [0.07 * s, 0.1 * s, 0.34 * s]; };
  bakHead.ellipsoid([0, 0.2, 0], [1.7, 1.4, 2.1], scale, 24, 18);
  bakHead.ellipsoid([0, 0.5, 2.3], [1.1, 0.55, 1.8], scale, 18, 12);      // upper jaw
  bakHead.ellipsoid([0, -0.9, 1.9], [0.9, 0.35, 1.6], scale, 16, 10);     // lower jaw
  const ivory = [0.85, 0.8, 0.65];
  for (const s of [-1, 1]) {
    bakHead.tube([[s * 0.9, 1.2, -0.4], [s * 1.8, 2.5, -1.8], [s * 1.9, 2.7, -3.6]], [0.4, 0.22, 0.02], 7, ivory);
    bakHead.tube([[s * 0.7, 0.2, 3.7], [s * 2.2, -0.2, 3.9], [s * 3.2, -1.2, 2.6]], [0.09, 0.06, 0.01], 5, [0.9, 0.7, 0.2]);   // whiskers
    bakHead.fin([[s * 1.4, 0.2, -0.5], [s * 3.6, 1.4, -2.2], [s * 3.0, 0, -2.4], [s * 3.5, -1.0, -2.2], [s * 1.2, -0.5, -1]], [0.75, 0.5, 0.1]);
    for (let k = 0; k < 5; k++) {
      bakHead.tube([[s * (0.75 - k * 0.07), 0.15, 1.4 + k * 0.5], [s * (0.72 - k * 0.07), -0.55, 1.45 + k * 0.5]], [0.13, 0.01], 5, ivory);
      bakHead.tube([[s * (0.65 - k * 0.06), -0.7, 1.4 + k * 0.45], [s * (0.65 - k * 0.06), -0.1, 1.45 + k * 0.45]], [0.1, 0.01], 5, ivory);
    }
  }
  const bakSeg = new Mesh();
  bakSeg.ellipsoid([0, 0, 0], [0.62, 0.62, 1], (n) => (n[1] < -0.45 ? [0.7, 0.55, 0.2] : [0.07, 0.1, 0.36]), 12, 10);
  bakSeg.fin([[0, 0.55, 0.5], [0, 1.25, -0.4], [0, 0.55, -0.55]], [0.75, 0.5, 0.1]);

  // Scylla: one long-jawed head; the necks reuse segments
  const scHead = new Mesh();
  const pale = [0.36, 0.33, 0.24];
  scHead.ellipsoid([0, 0, 0], [0.75, 0.65, 0.95], pale, 16, 12);
  scHead.tube([[0, 0.15, 0.5], [0, 0.2, 1.4], [0, 0.05, 2.1]], [0.5, 0.3, 0.1], 9, pale);
  scHead.tube([[0, -0.3, 0.4], [0, -0.65, 1.2], [0, -0.65, 1.9]], [0.35, 0.2, 0.07], 8, pale);
  for (const s of [-1, 1]) {
    scHead.tube([[s * 0.5, 0.4, -0.2], [s * 0.95, 1.0, -0.9]], [0.2, 0.01], 5, [0.15, 0.13, 0.1]);
    for (let k = 0; k < 4; k++) scHead.tube([[s * (0.3 - k * 0.04), -0.02, 0.9 + k * 0.32], [s * (0.28 - k * 0.04), -0.42, 0.95 + k * 0.32]], [0.07, 0.005], 4, ivory);
  }
  const scSeg = new Mesh();
  scSeg.ellipsoid([0, 0, 0], [0.6, 0.6, 1], (n) => (n[1] < -0.5 ? [0.5, 0.42, 0.28] : [0.3, 0.28, 0.2]), 10, 8);
  return { isle, aspHead: head, aspFlipper: flipper, bakHead, bakSeg, scHead, scSeg };
}

// ---------------------------------------------------------------- shared helpers
let hurr = 0, swell = 0, seaAmp = 1, wrath = 0, stormNow = 0, flashNow = 0, wrathWait = 0, noBoat = 0;
const corpses = [];

function wreckBoat() {
  if (B.wrecked) return;
  const at = boatPoint(0, 0, 0), sea = seaHeight(at[0], at[2], simTime), aboard = P.aboard;
  B.wrecked = true; B.speed = 0;
  splash([at[0], sea, at[2]], 350);
  for (let i = 0; i < 5; i++) ripple(at[0] + (Math.random() - 0.5) * 5, at[2] + (Math.random() - 0.5) * 5, 1.5, -0.1);
  for (let i = 0; i < 36; i++) KR.debris.push({
    p: [at[0] + (Math.random() - 0.5) * 4, sea + Math.random(), at[2] + (Math.random() - 0.5) * 6],
    v: [(Math.random() - 0.5) * 8, 2 + Math.random() * 6, (Math.random() - 0.5) * 8],
    yaw: Math.random() * 6.3, pitch: 0, spin: (Math.random() - 0.5) * 5, s: 0.5 + Math.random(), life: 25 + Math.random() * 20,
  });
  if (aboard) { P.aboard = false; P.pos = [at[0] + 3, sea - 3, at[2]]; P.vel = [3, -3, 0]; P.wasUnder = true; P.safe = 1.5; }
  CT.shake = 1.2; Sound.play(0.7, 600, 1.4);
}
function beginFight(title, line) {
  P.air = 100; P.safe = 1.5; P.torch = true; CT.shake = 1;
  roar(60, 3, 0.3);
  toast(`<b class="warn">${title}</b><br><span>${line}</span>`, 6);
}
const near3 = (p, q, r) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 < r * r;
const flatDist = (a, x, z) => Math.hypot(a[0] - x, a[2] - z);
// a chain of segments along points, thick at the start
function chainInst(inst, push, mesh, pts, r0, r1, tint, emi) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], d = V3.sub(b, a), l = V3.len(d) || 1;
    const size = Math.max(lerp(r0, r1, i / (pts.length - 1)) * 1.55, l * 0.9);
    push(mesh, inst([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], size, Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / l, -1, 1)), 0, 0, tint, 0, MAT.CREATURE, emi));
  }
}
const dirAngles = (d) => { const n = V3.norm(d); return [Math.atan2(n[0], n[2]), Math.asin(clamp(n[1], -1, 1))]; };
function ring(inst, push, c, u, v, r, n, size, col) {
  for (let i = 0; i < n; i++) {
    const th = i / n * Math.PI * 2;
    push('orb', inst(V3.add(c, V3.add(V3.scl(u, Math.cos(th) * r), V3.scl(v, Math.sin(th) * r))), size, 0, 0, 0, 0, col, 0, MAT.RELIC, 1.6));
  }
}

// ---------------------------------------------------------------- Aspidochelone
const ASP = { state: 'asleep', t: 0, hp: 100, p: [ISLE.x, 0, ISLE.z], yaw: -2.4, orbit: 0, special: null, wait: 5, headT: 0, head: 1, flash: 0, stir: 0 };
const aspFwd = () => [Math.sin(ASP.yaw), 0, Math.cos(ASP.yaw)];
const aspHeadBase = () => V3.add(V3.add(ASP.p, V3.scl(aspFwd(), 12 + ASP.head * 5.5)), [0, -4.5, 0]);
const aspHeadPos = () => V3.add(aspHeadBase(), V3.scl(aspFwd(), 5));
function aspReset() {
  Object.assign(ASP, { state: ASP.state === 'dead' ? 'dead' : 'asleep', t: 0, hp: 100, p: [ISLE.x, 0, ISLE.z], yaw: -2.4, special: null, wait: 5, head: 1, headT: 0, stir: 0 });
}
function updateAsp(dt) {
  ASP.flash -= dt;
  if (ASP.state === 'dead') return;
  const away = flatDist(P.pos, ASP.p[0], ASP.p[2]);
  if (ASP.state === 'asleep') {
    ASP.p[1] = Math.sin(simTime * 0.35) * 0.18;
    if (!RAWR) ASP.yaw = -2.4 + Math.sin(simTime * 0.03) * 0.5;       // calm game: a gentle old giant
    // the island is solid to boat and diver
    const bd = Math.hypot(B.x - ASP.p[0], B.z - ASP.p[2]);
    if (!B.wrecked && bd < 20 && bd > 0.1) { B.x = ASP.p[0] + (B.x - ASP.p[0]) / bd * 20; B.z = ASP.p[2] + (B.z - ASP.p[2]) / bd * 20; B.speed *= Math.exp(-4 * dt); }
    if (!P.aboard && away < 17 && P.pos[1] > ASP.p[1] - 6.5) {
      const k = 17 / (away || 1);
      P.pos[0] = ASP.p[0] + (P.pos[0] - ASP.p[0]) * k; P.pos[2] = ASP.p[2] + (P.pos[2] - ASP.p[2]) * k;
    }
    if (!RAWR || !canStart()) return;
    const touching = started && ((P.aboard && bd < 23) || (!P.aboard && away < 21 && P.pos[1] > -9));
    if (touching) { if (ASP.stir === 0) toast('<span>An island, here? The ground seems to be breathing…</span>', 4); ASP.stir += dt; } else ASP.stir = Math.max(0, ASP.stir - dt);
    if (ASP.stir > 3.5) { ASP.state = 'diving'; ASP.t = 0; roar(40, 4, 0.35); }
    return;
  }
  if (P.blackout > 0 || (ASP.state === 'fight' && away > 120)) { aspReset(); return; }
  ASP.t += dt;
  if (ASP.state === 'diving') {
    CT.shake = Math.max(CT.shake, 0.8);
    ASP.p[1] = Math.max(-18, -ASP.t * ASP.t * 1.4);
    for (let i = 0; i < 6; i++) bubble([ASP.p[0] + (Math.random() - 0.5) * 32, -Math.random() * 5, ASP.p[2] + (Math.random() - 0.5) * 32], 0.05 + Math.random() * 0.12);
    ripple(P.pos[0] + (Math.random() - 0.5) * 20, P.pos[2] + (Math.random() - 0.5) * 20, 1.5, 0.06);
    if (ASP.t > 1.2 && !B.wrecked && Math.hypot(B.x - ASP.p[0], B.z - ASP.p[2]) < 32) wreckBoat();
    if (ASP.t > 3.6) {
      ASP.state = 'fight'; ASP.t = 0; ASP.orbit = Math.atan2(ASP.p[2] - P.pos[2], ASP.p[0] - P.pos[0]);
      if (P.aboard) leaveBoat();
      if (P.pos[1] > -3) P.pos[1] = -6;
      beginFight('ASPIDOCHELONE', 'Shoot its head. It hides in its shell: wait it out.');
    }
    return;
  }
  if (ASP.state === 'dying') {
    ASP.p[1] = Math.max(ASP.p[1] - dt * 3, floorY(ASP.p[0], ASP.p[2]) + 6);
    ASP.head = Math.max(0.2, ASP.head - dt * 0.3);
    if (Math.random() < dt * 25) spark(V3.add(ASP.p, [(Math.random() - 0.5) * 28, Math.random() * 5, (Math.random() - 0.5) * 28]), [0.8, 0.9, 0.4], 5);
    if (ASP.t > 8) ASP.state = 'dead';
    return;
  }
  // head out to look for prey, then pulled in
  ASP.headT += dt;
  const out = ASP.special?.kind !== 'ram' && ASP.headT % 11 < 7.5;
  ASP.head = clamp(ASP.head + (out ? dt : -dt) * 1.4, 0, 1);
  const to = V3.sub(P.pos, ASP.p), want = Math.atan2(to[0], to[2]);
  let s = ASP.special;
  const floor = floorY(ASP.p[0], ASP.p[2]) + 6, level = clamp(P.pos[1] + 4.5, floor, Math.max(floor, -7));
  if (!s) {
    ASP.yaw += wrapAngle(want - ASP.yaw) * (1 - Math.exp(-1.1 * dt));
    ASP.orbit += dt * 0.14;
    const goal = [P.pos[0] + Math.cos(ASP.orbit) * 30, level, P.pos[2] + Math.sin(ASP.orbit) * 30];
    const d = V3.sub(goal, ASP.p), l = V3.len(d) || 1;
    ASP.p = V3.add(ASP.p, V3.scl(d, Math.min(1, 5 * dt / l)));
    if ((ASP.wait -= dt) <= 0) {
      s = ASP.special = { kind: Math.random() < 0.55 ? 'wave' : 'ram', t: 0, live: false, r: 0, hit: false, dir: aspFwd() };
      roar(s.kind === 'wave' ? 70 : 50, 1.8, 0.25);
    }
  } else {
    s.t += dt;
    const rage = ASP.hp < 50;
    if (!s.live) {
      ASP.yaw += wrapAngle(want - ASP.yaw) * (1 - Math.exp(-2.5 * dt));
      if (s.t >= 1.4) { s.live = true; s.t = 0; s.dir = V3.norm(to); Sound.play(0.6, 400, 1.2); }
    } else if (s.kind === 'wave') {
      const before = s.r; s.r += (rage ? 19 : 14) * dt;
      const d = V3.len(to);
      if (!s.hit && d >= before - 0.8 && d < s.r + 0.8) { s.hit = true; if (damagePlayer(15, ASP.p, 'slow')) P.vel = V3.add(P.vel, V3.scl(V3.norm(to), 10)); }
      if (s.t >= 3.2) { ASP.special = null; ASP.wait = rage ? 2.5 : 4.5; }
    } else {
      ASP.p = V3.add(ASP.p, V3.scl(s.dir, (rage ? 24 : 18) * dt));
      ASP.p[1] = Math.max(ASP.p[1], floorY(ASP.p[0], ASP.p[2]) + 5);
      for (let i = 0; i < 4; i++) bubble(V3.add(ASP.p, [(Math.random() - 0.5) * 26, Math.random() * 4, (Math.random() - 0.5) * 26]), 0.04 + Math.random() * 0.08);
      if (!s.hit && flatDist(P.pos, ASP.p[0], ASP.p[2]) < 16 && Math.abs(P.pos[1] - ASP.p[1]) < 6 && damagePlayer(22, ASP.p, 'stun')) { s.hit = true; P.vel = V3.add(P.vel, V3.scl(s.dir, 16)); }
      if (s.t >= 2) { ASP.special = null; ASP.wait = rage ? 3 : 5; ASP.orbit = Math.atan2(ASP.p[2] - P.pos[2], ASP.p[0] - P.pos[0]); }
    }
  }
  // the shell is solid
  const r = flatDist(P.pos, ASP.p[0], ASP.p[2]), dy = P.pos[1] - (ASP.p[1] - 2);
  const q = Math.hypot(r / 16.5, dy / (dy > 0 ? 6 : 4.5));
  if (q < 1 && q > 0.01) P.pos = [ASP.p[0] + (P.pos[0] - ASP.p[0]) / q, ASP.p[1] - 2 + dy / q, ASP.p[2] + (P.pos[2] - ASP.p[2]) / q];
}
function aspHit(p) {
  if (ASP.state !== 'fight') return false;
  if (ASP.head > 0.6 && near3(p, aspHeadPos(), 3.4)) {
    ASP.hp = Math.max(0, ASP.hp - (SETTINGS.oneShot ? 1000 : heavyNow ? 8 : 2)); ASP.flash = 0.15;
    spark(p, [1.0, 0.8, 0.3], 20); Sound.tone(220, 0.2, 0.2);
    if (ASP.hp <= 0) {
      ASP.state = 'dying'; ASP.t = 0; ASP.special = null; roar(35, 5, 0.35);
      if (B.wrecked) { B.wrecked = false; B.x = P.pos[0] + 6; B.z = P.pos[2] + 6; B.speed = 0; }
      toast('<b class="gold">The island sinks for good</b><br><span>Something golden drifts from its shell</span>', 7);
    }
    return true;
  }
  if (flatDist(p, ASP.p[0], ASP.p[2]) < 16 && p[1] < ASP.p[1] + 4 && p[1] > ASP.p[1] - 6) { spark(p, [0.3, 0.28, 0.12], 4); Sound.tone(80, 0.08, 0.1); return true; }
  return false;
}
function aspDraw(inst, push) {
  if (ASP.state === 'dead' || flatDist(P.pos, ASP.p[0], ASP.p[2]) > (P.pos[1] < -1 ? 75 : 170)) return;
  const tint = ASP.flash > 0 ? [3, 2.4, 1.6] : [1, 1, 1], f = aspFwd();
  push('isle', inst(ASP.p, 1, ASP.yaw, 0, 0, 0, [1, 1, 1], 0, MAT.CREATURE, 0.04));
  const hb = aspHeadBase();
  push('aspHead', inst(hb, 1, ASP.yaw, Math.sin(simTime * 0.7) * 0.05, 0, 0, tint, 0, MAT.CREATURE, 0.08));
  const right = [f[2], 0, -f[0]];
  const awake = ASP.state !== 'asleep';
  for (const s of [-1, 1]) {
    const eye = V3.add(V3.add(hb, V3.scl(f, 6)), V3.add(V3.scl(right, s * 2.15), [0, 0.8, 0]));
    push('cthEye', inst(eye, 0.65, ASP.yaw + s * 1.1, 0, 0, 0, awake ? [1.0, 0.35, 0.04] : [0.5, 0.75, 0.3], 0, MAT.CREATURE, awake ? 1.8 : 0.4));
    for (const [along, len, back] of [[8, 13, 0.35], [-10, 9, 0.9]]) {
      const root = V3.add(V3.add(ASP.p, V3.scl(f, along)), V3.add(V3.scl(right, s * 12), [0, -4, 0]));
      const stroke = Math.sin(simTime * (awake ? 2.2 : 0.7) + (along > 0 ? 0 : 2));
      const yaw = ASP.yaw + (s > 0 ? back : Math.PI - back);
      push('aspFlipper', inst(root, len, yaw, 0, stroke * 0.35 - 0.15, 0, [1, 1, 1], 0, MAT.CREATURE, 0.06));
    }
  }
  const sp = ASP.special;
  if (sp?.kind === 'wave' && ASP.state === 'fight') {
    const d = V3.norm(V3.sub(P.pos, ASP.p)), u = V3.norm(V3.cross(d, [0, 1, 0])), v = V3.cross(u, d);
    const r = sp.live ? sp.r : 16, c = V3.add(ASP.p, V3.scl(d, r));
    fxBlade(inst, push, c, d, sp.live ? 4 + r * 0.28 : 7 + Math.sin(simTime * 18), [0.6, 0.9, 1.0]);
    if (sp.live) fxBlade(inst, push, V3.sub(c, V3.scl(d, 3.5)), d, 3 + r * 0.2, [0.3, 0.6, 1.0]);
  }
}

// ---------------------------------------------------------------- Scylla & Charybdis
const SC = { state: 'waiting', t: 0, heads: [], attack: 2, flash: 0 };
const SC_FACE = STRAIT.z + 15, POOL = [STRAIT.x, STRAIT.z - 7], POOL_R = 15, SC_SEGS = 16;
for (let i = 0; i < 6; i++) SC.heads.push({ root: [STRAIT.x - 7.5 + i * 3, i % 2 ? 7 : 2.5, SC_FACE + 2], hp: 5, mode: 'idle', t: 0, target: [0, 0, 0], tip: null, pts: [], ph: i * 1.3, flash: 0, hit: false });
function scReset() {
  SC.state = SC.state === 'dead' ? 'dead' : 'waiting'; SC.t = 0; SC.attack = 2;
  for (const h of SC.heads) Object.assign(h, { hp: 5, mode: 'idle', t: 0 });
}
const scAlive = () => SC.heads.filter((h) => h.hp > 0);
function updateScylla(dt) {
  if (!RAWR || SC.state === 'dead') return;
  const d = flatDist(P.pos, STRAIT.x, STRAIT.z);
  if (SC.state === 'waiting') {
    if (started && canStart() && Math.abs(P.pos[0] - STRAIT.x) < 17 && Math.abs(P.pos[2] - STRAIT.z) < 15 && P.pos[1] > -14) {
      SC.state = 'fight'; SC.t = 0; SC.attack = 3;
      beginFight('SCYLLA & CHARYBDIS', 'Shoot the six heads (you can fire from the boat). Stay out of the whirlpool.');
    }
  } else if (P.blackout > 0 || d > 75) { scReset(); return; }
  if (d > 90) return;
  const fighting = SC.state === 'fight';
  if (fighting) {
    SC.t += dt;
    // Charybdis: drags everything round and down
    const pull = (x, z) => {
      const dx = POOL[0] - x, dz = POOL[1] - z, l = Math.hypot(dx, dz) || 0.1, k = Math.max(0, 1 - l / POOL_R);
      return [(dx / l * 4.5 - dz / l * 7) * k, (dz / l * 4.5 + dx / l * 7) * k, l];
    };
    if (!B.wrecked) {
      const [vx, vz, l] = pull(B.x, B.z);
      B.x += vx * dt; B.z += vz * dt;
      if (l < 3.5) { wreckBoat(); toast('<b class="warn">Charybdis swallows the boat</b>', 3); }
    }
    if (!P.aboard && P.pos[1] > -16 && P.dashT <= 0) {
      const [vx, vz, l] = pull(P.pos[0], P.pos[2]);
      P.vel[0] += vx * dt * 1.3; P.vel[2] += vz * dt * 1.3;
      if (l < 6) P.vel[1] -= (6 - l) * dt;
      if (l < 3 && damagePlayer(10, [POOL[0], P.pos[1] - 2, POOL[1]])) P.vel = [8, 0, 0];
    }
    for (let i = 0; i < 5; i++) {
      const r = 1 + Math.random() * POOL_R, a = -simTime * 2.2 + i * 1.26 + r * 0.45, x = POOL[0] + Math.cos(a) * r, z = POOL[1] + Math.sin(a) * r;
      const y = seaHeight(x, z, simTime);
      if (particles.length < MAXP) particles.push({ p: [x, y + 0.1, z], v: [0, 0.2, 0], s: 0.07, life: 0.8, age: 0, kind: 1 });
      bubble([x, -Math.random() * (POOL_R - r) - 0.3, z], 0.03 + Math.random() * 0.06, [0, -0.3, 0]);
      if (Math.random() < 0.15) ripple(x, z, 0.9, -0.05);
    }
  }
  // Scylla's heads
  const prey = P.aboard ? boatPoint(0, 1.2, 0) : P.pos;
  const ease = (x) => { const y = clamp(x, 0, 1); return y * y * (3 - 2 * y); };
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  for (const h of SC.heads) {
    h.t += dt; h.flash -= dt;
    const idle = [h.root[0] + Math.sin(simTime * 0.8 + h.ph) * 2.2, h.root[1] + 2 + Math.sin(simTime * 1.1 + h.ph) * 1.5, SC_FACE - 4 + Math.cos(simTime * 0.9 + h.ph) * 1.5];
    let tip = idle;
    if (h.hp <= 0) tip = [h.root[0], h.root[1] - 6, SC_FACE - 1];            // hangs limp
    else if (h.mode === 'windup') {
      tip = mix(idle, [idle[0], idle[1] + 4, SC_FACE], ease(h.t / 1.1)); h.back = tip;
      if (h.t >= 1.1) { h.mode = 'strike'; h.t = 0; h.hit = false; Sound.play(0.3, 1000, 0.4); }
    } else if (h.mode === 'strike') {
      tip = mix(h.back, h.target, Math.pow(clamp(h.t / 0.45, 0, 1), 2));
      if (h.t >= 1) { h.mode = 'recover'; h.t = 0; }
    } else if (h.mode === 'recover') {
      tip = mix(h.target, idle, ease(h.t / 1.4));
      if (h.t >= 1.4) { h.mode = 'idle'; h.t = 0; }
    }
    const c1 = V3.add(h.root, [Math.sin(simTime + h.ph) * 2, 3.5, -4]), c2 = V3.add(tip, [Math.cos(simTime * 1.4 + h.ph) * 2, 3, 3]);
    h.pts.length = 0;
    for (let i = 0; i <= SC_SEGS; i++) h.pts.push(bez(h.root, c1, c2, tip, i / SC_SEGS));
    h.tip = h.pts[SC_SEGS];
    if (fighting && h.mode === 'strike' && !h.hit && h.hp > 0 && near3(h.tip, prey, P.aboard ? 2.8 : 2) && damagePlayer(P.aboard ? 11 : 13, h.tip, 'slow')) h.hit = true;
  }
  if (!fighting) return;
  if ((SC.attack -= dt) <= 0) {
    const free = scAlive().filter((h) => h.mode === 'idle' && V3.len(V3.sub(prey, h.root)) < 30);
    const n = scAlive().length <= 3 ? 1 : 2;
    for (let k = 0; k < n && free.length; k++) {
      const h = free.splice(Math.floor(Math.random() * free.length), 1)[0];
      h.target = V3.add(prey, [Math.sin(B.heading) * (P.aboard ? B.speed * 0.6 : 0), 0, Math.cos(B.heading) * (P.aboard ? B.speed * 0.6 : 0)]);
      h.mode = 'windup'; h.t = -k * 0.35;
    }
    SC.attack = 0.9 + scAlive().length * 0.2 + Math.random() * 0.5;
  }
  // beaten on deck: the boat goes down and the crew has to fetch you
  if (P.aboard && P.air <= 0) { wreckBoat(); P.air = 0; }
}
function scHit(p) {
  if (SC.state !== 'fight') return false;
  for (const h of SC.heads) {
    if (h.hp <= 0 || !h.tip || !near3(p, h.tip, 1.7)) continue;
    h.hp -= heavyNow ? 4 : 1; h.flash = 0.2;
    if (SETTINGS.oneShot) for (const x of SC.heads) x.hp = 0; spark(h.tip, [1.0, 0.5, 0.2], 20); Sound.tone(200, 0.2, 0.2);
    if (h.hp <= 0) {
      roar(150, 1, 0.2); spark(h.tip, [0.8, 0.2, 0.1], 50);
      if (!scAlive().length) {
        SC.state = 'dead'; roar(50, 4, 0.3);
        toast('<b class="gold">The strait is quiet</b><br><span>An amphora sinks beneath the cliffs</span>', 7);
      }
    }
    return true;
  }
  return false;
}
function scDraw(inst, push) {
  if (!RAWR || flatDist(P.pos, STRAIT.x, STRAIT.z) > 90) return;
  for (const h of SC.heads) {
    if (!h.tip) continue;
    const tint = h.flash > 0 ? [3, 2, 1.5] : [1, 1, 1];
    chainInst(inst, push, 'scSeg', h.pts, 1.1, 0.6, tint, 0.08);
    const [yaw, pitch] = dirAngles(h.hp <= 0 ? [0, -1, -0.2] : V3.sub(h.mode === 'strike' ? h.target : P.pos, h.tip));
    push('scHead', inst(h.tip, 1.15, yaw, pitch, 0, 0, tint, 0, MAT.CREATURE, 0.1));
    if (h.hp > 0) for (const s of [-1, 1]) push('orb', inst(V3.add(h.tip, [Math.cos(yaw) * s * 0.65, 0.4, -Math.sin(yaw) * s * 0.65]), h.mode === 'windup' ? 0.35 : 0.2, 0, 0, 0, 0, h.mode === 'windup' ? [1, 0.1, 0.05] : [1.0, 0.8, 0.2], 0, MAT.RELIC, 2));
  }
}

// ---------------------------------------------------------------- Bakunawa
const BK = { state: 'asleep', t: 0, hp: 100, p: [0, -30, 0], dir: [0, 1, 0], trail: [], mode: 'circle', mt: 0, wait: 5, orbit: 0, bolt: null, boltWait: 4, flash: 0, hit: false };
const BK_SEGS = 46, BK_GAP = 1.15;
function bkReset() {
  if (BK.state !== 'dead') BK.state = 'asleep';
  Object.assign(BK, { t: 0, hp: 100, bolt: null, trail: [] });
  wrath = Math.min(wrath, 6);
}
const bkSeg = (i) => BK.trail[Math.min(BK.trail.length - 1, i * 2)] || BK.p;
function bkStart() {
  if (!B.wrecked && flatDist([B.x, 0, B.z], P.pos[0], P.pos[2]) < 30) wreckBoat();
  if (P.aboard) leaveBoat();
  P.pos[1] = Math.min(P.pos[1], -5);
  const a = Math.random() * 6.28;
  Object.assign(BK, { state: 'fight', t: 0, hp: 100, p: [P.pos[0] + Math.cos(a) * 26, Math.min(P.pos[1] - 12, -14), P.pos[2] + Math.sin(a) * 26], dir: [0, 0.5, 1], mode: 'circle', mt: 0, wait: 6, boltWait: 5, orbit: a, bolt: null, trail: [] });
  for (let i = 0; i < BK_SEGS * 2; i++) BK.trail.push([BK.p[0], BK.p[1] - i * 0.5, BK.p[2]]);
  beginFight('BAKUNAWA', 'You have taken too much from the sea.<br>Shoot its head and glowing scales.');
}
function updateBakunawa(dt) {
  BK.flash -= dt;
  if (!RAWR) return;
  if (BK.state === 'asleep') {
    if (wrath >= WRATH_LIMIT && canStart() && clearWater() && started && P.blackout <= 0) {
      if (wrathWait === 0) { roar(55, 4, 0.3); toast('<b class="warn">The sky turns black</b><br><span>Something is coming for you</span>', 4); }
      if ((wrathWait += dt) > 5) { wrathWait = 0; bkStart(); }
    }
    return;
  }
  if (BK.state === 'dead') return;
  if (P.blackout > 0) { bkReset(); return; }
  BK.t += dt; BK.mt += dt;
  const rage = BK.hp < 50, toP = V3.sub(P.pos, BK.p);
  let want, speed = rage ? 15 : 12, turn = 2.4;
  if (BK.state === 'dying') {
    want = [BK.dir[0], -1, BK.dir[2]]; speed = 5;
    if (Math.random() < dt * 30) spark(bkSeg(Math.floor(Math.random() * BK_SEGS)), [0.4, 0.5, 1.0], 6);
    if (BK.t > 7) BK.state = 'dead';
  } else if (BK.mode === 'circle' || BK.mode === 'coil') {
    const coil = BK.mode === 'coil';
    const radius = coil ? Math.max(3.5, 13 - BK.mt * 2.4) : 20;
    BK.orbit += dt * speed / Math.max(radius, 6);
    want = V3.sub([P.pos[0] + Math.cos(BK.orbit) * radius, clamp(P.pos[1] + (coil ? 0 : Math.sin(BK.t * 0.8) * 6), floorY(BK.p[0], BK.p[2]) + 2.5, -3), P.pos[2] + Math.sin(BK.orbit) * radius], BK.p);
    turn = coil ? 5 : 2.4;
    if (coil) {
      speed = 19;
      if (BK.mt > 4.2) {                           // the coil snaps shut
        let close = 0;
        for (let i = 0; i < BK_SEGS; i += 2) if (near3(bkSeg(i), P.pos, 9)) close++;
        if (close >= 3) damagePlayer(20, V3.add(P.pos, [1, 0, 0]), 'stun');
        BK.mode = 'circle'; BK.mt = 0; BK.wait = rage ? 3 : 5;
      }
    } else if ((BK.wait -= dt) <= 0) {
      BK.mode = Math.random() < 0.6 ? 'aim' : 'coil'; BK.mt = 0; roar(BK.mode === 'aim' ? 130 : 80, 1.4, 0.25);
    }
  } else if (BK.mode === 'aim') {
    want = toP; speed = 4; turn = 4;
    if (BK.mt > 1.2) { BK.mode = 'lunge'; BK.mt = 0; BK.hit = false; BK.dir = V3.norm(toP); Sound.play(0.6, 700, 1); }
  } else {                                        // lunge: straight through
    want = BK.dir; speed = rage ? 34 : 27;
    if (!BK.hit && near3(BK.p, P.pos, 3.2) && damagePlayer(20, BK.p, 'stun')) { BK.hit = true; P.vel = V3.add(P.vel, V3.scl(BK.dir, 12)); }
    if (BK.mt > 1.3) { BK.mode = 'circle'; BK.mt = 0; BK.wait = rage ? 2.5 : 4.5; BK.orbit = Math.atan2(BK.p[2] - P.pos[2], BK.p[0] - P.pos[0]); }
  }
  BK.dir = V3.norm(V3.add(BK.dir, V3.scl(V3.sub(V3.norm(want), BK.dir), 1 - Math.exp(-turn * dt))));
  BK.p = V3.add(BK.p, V3.scl(BK.dir, speed * dt));
  if (BK.state !== 'dying') BK.p[1] = clamp(BK.p[1], floorY(BK.p[0], BK.p[2]) + 1.8, -2);
  // body follows the head's path
  while (BK.trail.length && V3.len(V3.sub(BK.p, BK.trail[0])) > BK_GAP / 2) {
    BK.trail.unshift(V3.add(BK.trail[0], V3.scl(V3.norm(V3.sub(BK.p, BK.trail[0])), BK_GAP / 2)));
    if (BK.trail.length > BK_SEGS * 2) BK.trail.pop();
  }
  if (BK.state !== 'fight') return;
  // lightning: a marked column, then the strike
  let q = BK.bolt;
  if (!q && (BK.boltWait -= dt) <= 0) q = BK.bolt = { x: P.pos[0] + P.vel[0] * 0.6, z: P.pos[2] + P.vel[2] * 0.6, t: 0, hit: false };
  if (q) {
    q.t += dt;
    if (q.t > 1.3 && !q.hit) {
      q.hit = true; flashNow = 1; CT.shake = 0.9; Sound.play(0.7, 3000, 0.5); roar(40, 1.2, 0.3);
      if (Math.hypot(P.pos[0] - q.x, P.pos[2] - q.z) < 3.2) damagePlayer(18, [q.x, P.pos[1] + 2, q.z], 'stun');
    }
    if (q.t > 1.7) { BK.bolt = null; BK.boltWait = (rage ? 1.6 : 3.5) + Math.random() * 1.5; }
  }
}
function bkHit(p) {
  if (BK.state !== 'fight') return false;
  let dmg = 0;
  if (near3(p, V3.add(BK.p, V3.scl(BK.dir, 1)), 2.3)) dmg = 3;
  else for (let i = 2; i < BK_SEGS; i++) if (near3(p, bkSeg(i), 1.3)) { dmg = i % 7 === 3 ? 2 : 0.5; break; }
  if (!dmg) return false;
  if (SETTINGS.oneShot) dmg = 1000;
  if (heavyNow) dmg *= 4;
  BK.hp = Math.max(0, BK.hp - dmg); BK.flash = 0.15;
  spark(p, dmg >= 2 ? [1.0, 0.8, 0.3] : [0.3, 0.4, 0.9], dmg >= 2 ? 22 : 6); Sound.tone(dmg >= 2 ? 300 : 150, 0.18, 0.18);
  if (BK.hp <= 0) {
    BK.state = 'dying'; BK.t = 0; BK.bolt = null; roar(45, 5, 0.35); wrath = 0;
    if (B.wrecked) { B.wrecked = false; B.x = P.pos[0] + 6; B.z = P.pos[2] + 6; B.speed = 0; }
    toast('<b class="gold">Bakunawa gives back the sky</b><br><span>It lets fall what it swallowed</span>', 7);
  }
  return true;
}
function bkDraw(inst, push) {
  if (BK.state !== 'fight' && BK.state !== 'dying') return;
  const tint = BK.flash > 0 ? [3, 3, 2] : [1, 1, 1];
  const [yaw, pitch] = dirAngles(BK.dir);
  push('bakHead', inst(BK.p, 1.15, yaw, pitch, 0, 0, tint, 0, MAT.CREATURE, 0.25));
  const angry = BK.mode === 'aim' || BK.mode === 'lunge';
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  for (const s of [-1, 1]) push('orb', inst(V3.add(V3.add(BK.p, V3.scl(BK.dir, 1.9)), V3.add(V3.scl(right, s * 1.25), [0, 1.0, 0])), angry ? 0.5 : 0.36, 0, 0, 0, 0, angry ? [1, 0.1, 0.05] : [1.0, 0.85, 0.2], 0, MAT.RELIC, 2.4));
  const pts = [BK.p];
  for (let i = 1; i < BK_SEGS; i++) pts.push(bkSeg(i));
  chainInst(inst, push, 'bakSeg', pts, 1.7, 0.3, tint, 0.2);
  if (BK.mode === 'aim') fxLane(inst, push, V3.add(BK.p, V3.scl(BK.dir, 3)), BK.dir, 44, simTime, [1.0, 0.8, 0.2]);
  fxAura(BK.p, [0.5, 0.7, 1.0], 0.3);
  for (let i = 3; i < BK_SEGS - 3; i += 7) push('orb', inst(V3.add(bkSeg(i), [0, lerp(1.25, 0.4, i / BK_SEGS), 0]), 0.45, 0, 0, 0, 0, [1.0, 0.75, 0.15], 0, MAT.RELIC, 1.6));
  const q = BK.bolt;
  if (!q) return;
  if (!q.hit) {
    fxCrown(inst, push, [q.x, Math.min(P.pos[1], -0.3) - 1.5, q.z], 3.2, clamp(q.t / 1.3, 0.1, 1), [0.7, 0.85, 1.0]);
  } else {
    fxBolt(inst, push, [q.x, 14, q.z], [q.x, P.pos[1] - 6, q.z], [0.7, 0.85, 1.0], 3, 1.5);
    fxStar(inst, push, [q.x, P.pos[1] - 6, q.z], 2.2, [0.7, 0.85, 1.0], simTime);
  }
}
// storm that builds with the player's body count
function updateStorm(dt) {
  if (FFON) { stormNow = hurr = swell = flashNow = 0; seaAmp = 1; return; }           // Boss Fights: no storm, no big swells
  const target = !RAWR ? 0 : BK.state === 'fight' || wrathWait > 0 ? 1 : BK.state === 'dead' ? 0 : clamp(wrath / WRATH_LIMIT, 0, 1) * 0.4;
  const wx = SETTINGS.weather > 0 ? [[1, 0], [1, 1], [0, 0]][SETTINGS.weather - 1] : null;   // debug override: clear / storm / hurricane
  stormNow += ((wx ? wx[0] : target) - stormNow) * (1 - Math.exp(-0.8 * dt));
  // after 3 boss kills the sea turns into a category 5 hurricane
  hurr += ((wx ? wx[1] : RAWR && !LANDMAP && victories() >= 3 ? 1 : 0) - hurr) * (1 - Math.exp(-0.35 * dt));
  swell = Math.max(hurr, stormNow * 0.7);                        // the big swells: full in a hurricane, most of that in a plain storm
  seaAmp = 1 + hurr * 0.4 + stormNow * 2.2;       // the small waves choppier; the big swells are their own waves (main.js)
  flashNow = Math.max(0, flashNow - dt * 4);
  if (stormNow > 0.6 || hurr > 0.3) {
    if (Math.random() < dt * (0.25 + hurr * 1.6)) { flashNow = 0.7 + hurr * 0.3; Sound.play(0.35 + hurr * 0.3, 250, 2); }
    const drops = 6 + Math.round(hurr * 18);
    for (let i = 0; i < drops && particles.length < MAXP; i++) {     // rain, driven sideways by the wind
      const x = P.pos[0] + (Math.random() - 0.5) * 28, z = P.pos[2] + (Math.random() - 0.5) * 28;
      particles.push({ p: [x, 6 + Math.random() * 6, z], v: [1.5 + hurr * 16, -13 - hurr * 6, hurr * 5], s: 0.018, life: 0.9, age: 0, kind: 1 });
    }
  }
}
// ---------------------------------------------------------------- tsunami (boss version): warning, drawdown, three crests rolling south over the city
function startTsunami() {
  if (!OHNO || LANDMAP || TSU.state !== 'idle') return false;
  const a = -0.12 + (Math.random() - 0.5) * 0.2, l = Math.hypot(a, 1);
  TSU.dx = a / l; TSU.dz = -1 / l; TSU.state = 'warning'; TSU.t = 0; TSU.hit = false;
  return true;
}
function updateTsunami(dt) {
  if (!OHNO) return;
  const mode = SETTINGS.tsunami;                                   // 0 auto (once the hurricane is up), 1 off, 2 frequent
  if (TSU.state === 'idle') {
    TSU.amp = 0;
    if (started && !paused && mode !== 1 && (mode === 2 || hurr > 0.7) && !LANDFIGHT && (TSU.next -= dt) <= 0) startTsunami();
    return;
  }
  TSU.t += dt;
  if (TSU.state === 'warning') {
    const left = 25 - TSU.t;
    if (Math.floor(TSU.t * 0.4) !== Math.floor((TSU.t - dt) * 0.4)) {
      Sound.tone(520, 0.9, 0.35); Sound.tone(780, 0.9, 0.35, 0.9);
      toast('<b class="warn">TSUNAMI WARNING</b><br><span>The wave reaches the coast in about ' + Math.max(1, Math.ceil(left + 20)) + ' s. Take the boat out to sea!</span>', 4);
    }
    if (left <= 0) { TSU.state = 'running'; TSU.t = 0; TSU.amp = 52; }
    return;
  }
  const start = 520 * TSU.dz;                                       // the front begins beyond the northern edge of the world
  TSU.front = start + TSU.speed * TSU.t;
  if (!TSU.hit && TSU.front > -205 * TSU.dz) { TSU.hit = true; roar(35, 5, 0.4); CT.shake = Math.max(CT.shake, 1.2); toast('<b class="warn">IT HITS</b>', 3); }
  // each breaking crest throws spray off its lip; where the first meets the quay wall it explodes upward
  {
    const tx = -TSU.dz, tz = TSU.dx, lat = P.pos[0] * tx + P.pos[2] * tz, along = P.pos[0] * TSU.dx + P.pos[2] * TSU.dz;
    let nearest = 1e9;
    for (let k = 0; k < 3; k++) {
      const crestF = TSU.front - (0.8 + 2.6 * k) * TSU.w, gap = crestF - along;
      nearest = Math.min(nearest, Math.abs(gap));
      const prox = Math.min(Math.max(1 - Math.abs(gap) / 450, 0), 1) * (1 - 0.25 * k);
      if (prox <= 0) continue;
      const n = Math.round(14 * Math.min(dt * 60, 3) * prox);
      for (let i = 0; i < n && particles.length < MAXP; i++) {
        const lo = lat + (Math.random() - 0.5) * 320, x0 = lo * tx + crestF * TSU.dx, z0 = lo * tz + crestF * TSU.dz;
        const pr = tsuProfile(-(0.8 + 2.6 * k) * TSU.w, seaDepth(x0, z0));
        const cf = crestF + pr[1], x = lo * tx + cf * TSU.dx, z = lo * tz + cf * TSU.dz;
        const lip = Math.random() < 0.5, sp = lip ? 14 + Math.random() * 18 : 6 + Math.random() * 12;        // the lip throws water out and down, the back sheds it upward
        particles.push({ p: [x, pr[0] * (lip ? 0.85 + Math.random() * 0.15 : 0.5 + Math.random() * 0.4), z], v: [TSU.dx * sp + (Math.random() - 0.5) * 5, lip ? -2 + Math.random() * 6 : 6 + Math.random() * 16, TSU.dz * sp + (Math.random() - 0.5) * 5], s: 0.2 + Math.random() * 0.45, life: 1.7, age: 0, kind: 1 });
      }
    }
    const prox = Math.min(Math.max(1 - nearest / 450, 0), 1);
    if (prox > 0) {
      CT.shake = Math.max(CT.shake, prox * prox * 0.8);                     // the ground trembles as it nears
      if (Math.floor(TSU.t * 0.35) !== Math.floor((TSU.t - dt) * 0.35)) roar(22 + Math.random() * 8, 3.2, 0.1 + prox * 0.25);
    }
    const wallF = (CITY.z1 + 2) * TSU.dz, hit = Math.abs(TSU.front - 0.8 * TSU.w - wallF);       // the first crest reaches the quay wall
    if (hit < 45) {
      const n = Math.round(40 * Math.min(dt * 60, 3));
      for (let i = 0; i < n && particles.length < MAXP; i++) {
        const sp = 8 + Math.random() * 22, x = Math.min(Math.max(P.pos[0] + (Math.random() - 0.5) * 420, CITY.x0), CITY.x1), z = CITY.z1 + 2 + (Math.random() - 0.5) * 6;
        particles.push({ p: [x, CITY.h * (0.2 + Math.random() * 0.8), z], v: [TSU.dx * sp + (Math.random() - 0.5) * 10, 18 + Math.random() * 40, TSU.dz * sp + (Math.random() - 0.5) * 8], s: 0.3 + Math.random() * 0.6, life: 2.2, age: 0, kind: 1 });
      }
    }
  }
  // the flood carries the diver and the boat along
  const push = (x, z) => Math.min(Math.max(tsunamiAt(x, z), 0), 30) * 0.7;
  const pb = push(B.x, B.z);
  if (pb > 1.5) { const nx = B.x + TSU.dx * pb * dt, nz = B.z + TSU.dz * pb * dt; if (!solidBoxAt(nx, nz, 0, 3)) { B.x = nx; B.z = nz; } }
  if (!P.aboard) {
    const pp = push(P.pos[0], P.pos[2]);
    if (pp > 1.5 && P.pos[1] < seaHeight(P.pos[0], P.pos[2], simTime)) { P.pos[0] += TSU.dx * pp * dt; P.pos[2] += TSU.dz * pp * dt; }
  }
  if (TSU.front > -415 * TSU.dz + 6.5 * TSU.w) {          // the last crest has passed the far side of the city
    TSU.state = 'idle'; TSU.amp = 0; TSU.next = SETTINGS.tsunami === 2 ? 90 : 170;
    toast('<span>The sea settles.</span>', 4);
  }
}
// ---------------------------------------------------------------- the city only ever falls to the tsunami
let cityHide = null;                         // main.js: hides a building's static copy once it starts to fall
const DUST = [0.62, 0.57, 0.5];
function collapseBuilding(b) {
  b.state = 'falling'; b.t = 0; b.kind = b.h < 16 ? 'washed' : 'crumble';
  b.dur = b.kind === 'washed' ? 1.8 : 3.5 + b.h * 0.05;
  for (const a of b.boxes) { a[0] = a[1] = 1e9; a[2] = a[3] = 1e9 + 1; }          // no longer solid
  if (cityHide) cityHide(b);
  spark([b.cx, CITY.h + 4, b.cz], DUST, 36);
  if (Math.hypot(P.pos[0] - b.cx, P.pos[2] - b.cz) < 380) roar(26 + Math.random() * 16, 2.2, 0.05 + Math.min(b.h / 500, 0.2));
}
function updateBuildings(dt) {
  if (!OHNO || !W3D) return;
  const running = TSU.state === 'running';
  for (const b of W3D.buildings) {
    if (b.state === 'ok') {
      if (!running) continue;
      const s = b.cx * TSU.dx + b.cz * TSU.dz - TSU.front;
      if (s > 40 || s < -1600) continue;
      if (tsunamiAt(b.cx, b.cz) - CITY.h > b.thr) collapseBuilding(b);        // thresholds are flood depth over the plateau
    } else if (b.state === 'falling') {
      b.t += dt;
      if (b.t > b.dur) { b.state = 'rubble'; spark([b.cx, CITY.h + 2, b.cz], DUST, 26); }
      else if (Math.random() < dt * 8) spark([b.cx + (Math.random() - 0.5) * b.w, CITY.h + 2 + Math.random() * 6, b.cz + (Math.random() - 0.5) * b.d], DUST, 3);
    }
  }
}
function cityInstances(inst, push) {
  if (!OHNO || !W3D) return;
  trafficInstances(inst, push);
  for (const b of W3D.buildings) {
    if (b.state === 'ok') { if (b.beacon) push('orb', inst(b.beacon, 0.9, 0, 0, 0, 0, [1, 0.12, 0.08], 0, MAT.RELIC, 2.2)); continue; }
    let rubble = 1;
    if (b.state === 'falling') {
      const u = b.t / b.dur;
      if (b.kind === 'washed') {                                          // light buildings break up and are swept along with the flood
        const drift = 18 * u * u, sink = b.h * 0.5 * smooth(0.25, 1, u), wob = Math.sin(b.t * 11 + b.k) * 0.07 * u;
        push('bld' + b.k, inst([b.cx + TSU.dx * drift, CITY.h - sink, b.cz + TSU.dz * drift], 1, 0, wob, -wob, 0, [1, 1, 1], 0, MAT.CITY));
        rubble = smooth(0.4, 1, u);
      } else {                                                            // heavier ones lose their floors and pancake in place, shaking and shedding dust
        const sink = b.h * smooth(0.1, 1, u), sh = (1 - u) * 0.5;
        push('bld' + b.k, inst([b.cx + Math.sin(b.t * 23 + b.k) * sh, CITY.h - sink, b.cz + Math.cos(b.t * 19 + b.k) * sh], 1, 0, 0, 0, 0, [1, 1, 1], 0, MAT.CITY));
        rubble = smooth(0.5, 1, u);
      }
    }
    if (rubble > 0.02) push('rubble' + (b.k % 2), inst([b.cx, CITY.h + 0.02, b.cz], Math.max(b.w, b.d) / 2 * rubble, b.k * 1.7, 0, 0, 0, [1, 1, 1], 0, MAT.ROCK));
  }
}
const stormLight = () => (1 - 0.55 * Math.max(stormNow, hurr * 1.1)) * (1 + flashNow * 2.2);

// ---------------------------------------------------------------- hunting wildlife (boss version only)
function kill(mesh, p, size, worth) {
  corpses.push({ mesh, p: [...p], s: size, yaw: Math.random() * 6.3, t: 0 });
  for (let i = 0; i < 16 && particles.length < MAXP; i++) particles.push({
    p: [p[0] + (Math.random() - 0.5) * 0.5, p[1] + (Math.random() - 0.5) * 0.5, p[2] + (Math.random() - 0.5) * 0.5],
    v: [(Math.random() - 0.5), (Math.random() - 0.5) * 0.5, (Math.random() - 0.5)], s: 0.12 + Math.random() * 0.2, life: 2 + Math.random(), age: 1, kind: 2, col: [0.18, 0.0, 0.0], dense: true,
  });
  Sound.tone(120, 0.15, 0.15);
  if (BK.state !== 'asleep' || anyBoss()) return;     // stray spears in a fight are forgiven
  const before = wrath;
  wrath += worth;
  if (before < 5 && wrath >= 5 && wrath < WRATH_LIMIT) toast('<span>The water grows uneasy.</span>', 3);
  else if (before < 10 && wrath >= 10 && wrath < WRATH_LIMIT) toast('<b class="warn">Clouds gather. Stop killing.</b>', 3);
}
function wildlifeHit(p) {
  for (const s of schools) {
    if (Math.abs(p[0] - s.home[0]) > 30 || Math.abs(p[2] - s.home[2]) > 30) continue;
    const i = s.list.findIndex((f) => near3(p, f.p, 0.3 + f.s));
    if (i >= 0) { const f = s.list.splice(i, 1)[0]; kill(s.mesh, f.p, f.s, 1); return true; }
  }
  // bigger animals take several spears
  const tryList = (list, mesh, radius, hp, size, worth) => {
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.p || !near3(p, a.p, radius(a))) continue;
      a.hurt = (a.hurt || 0) + 1;
      if (a.hurt >= hp(a)) { list.splice(i, 1); kill(mesh(a), a.p, size(a), worth(a)); } else spark(a.p, [0.4, 0.02, 0.02], 8);
      return true;
    }
    return false;
  };
  const big = (a) => a.mesh === 'turtle' || a.mesh === 'manta' || a.mesh === 'shark';
  if (tryList(animals, (a) => (a.jelly ? 'jelly' : a.mesh), (a) => (a.jelly ? a.scale * 0.5 + 0.2 : a.scale * 0.6), (a) => (big(a) ? 3 : 1), (a) => a.scale, (a) => (a.jelly ? 1 : 4))) return true;
  for (const pod of pods) if (tryList(pod.list, () => 'dolphin', () => 1.1, () => 2, (d) => d.s, () => 5)) return true;
  return tryList(whales, () => 'whale', (w) => w.s * 0.22, () => 10, (w) => w.s, () => WRATH_LIMIT)
    || tryList(crabs, () => 'crab', () => 0.6, () => 1, (c) => c.s, () => 1)
    || tryList(anglers, () => 'angler', (a) => a.s * 0.6, () => 1, (a) => a.s, () => 1)
    || tryList(rays, () => 'manta', (r) => r.s, () => 2, (r) => r.s, () => 3);
}

// ---------------------------------------------------------------- guarded amphorae
const hoards = [
  { relic: 'Great arch', done: () => SC.state === 'dead', at: () => [STRAIT.x, 0, STRAIT.z + 3] },
  { relic: 'Captain’s cabin', done: () => KR.defeated, at: () => [KR.p[0], KR.p[1], KR.p[2]] },
  { relic: 'The deep', done: () => CT.defeated, at: () => [ABYSS.x, floorY(ABYSS.x, ABYSS.z - 6) + 6, ABYSS.z - 6] },
  { relic: 'Far meadow', done: () => ASP.state === 'dying' || ASP.state === 'dead', at: () => [P.pos[0] + 3, P.pos[1], P.pos[2] + 3] },
  { relic: 'Wall ledge', done: () => BK.state === 'dying' || BK.state === 'dead', at: () => [P.pos[0] - 3, P.pos[1], P.pos[2] - 3] },
];
function initMyths() {
  if (!RAWR) return;
  for (const h of hoards) { const r = relics.find((x) => x.name === h.relic); if (r) { r.locked = true; h.r = r; } }
}
function updateHoards(dt) {
  if (!RAWR) return;
  for (const h of hoards) {
    const r = h.r;
    if (!r || r.got) continue;
    if (r.locked) { if (h.done()) { r.locked = false; r.p = h.at(); r.sinking = true; } continue; }
    if (!r.sinking) continue;
    const rest = floorY(r.p[0], r.p[2]) + 1;
    r.p[1] = Math.max(rest, r.p[1] - dt * 1.1);
    if (r.p[1] <= rest) r.sinking = false;
    if (Math.random() < dt * 8) spark(r.p, [1.0, 0.8, 0.25], 1);
  }
}

// ---------------------------------------------------------------- hooks
const mythActive = () => ASP.state === 'diving' || ASP.state === 'fight' || ASP.state === 'dying' || SC.state === 'fight' || BK.state === 'fight' || BK.state === 'dying' || legendActive();
const anyBoss = () => mythActive() || krBusy() || KR.state === 'dying' || CT.state === 'waking' || CT.state === 'fight' || CT.state === 'dying';
// roaming monsters only appear well away from every lair; and nothing starts straight after a fight
const clearWater = () => [ABYSS, TRENCH, STRAIT, ISLE, SIRENS, LEV_AT, TIA_HOME].every((c) => Math.hypot(P.pos[0] - c.x, P.pos[2] - c.z) > 130);
let calmT = 999;
const canStart = () => !anyBoss() && calmT > 12;
const mythHit = (p) => aspHit(p) || scHit(p) || bkHit(p) || legendHit(p);

// ---------------------------------------------------------------- solid bodies: nobody swims into a monster
// Each body is a few ellipsoids matching its mesh (centre, three unit axes, radii). The swimmer is pushed back out
// to the surface and loses the part of its speed that points inward.
const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
function pushFromEllipsoid(c, ax, rad) {
  const d = V3.sub(P.pos, c);
  if (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] > (Math.max(rad[0], rad[1], rad[2]) + 0.6) ** 2) return;
  const R = rad.map((r) => r * 1.1 + 0.3);                     // the mesh is lumpy, and the swimmer has a width
  const q = [0, 1, 2].map((i) => V3.dot(d, ax[i]) / R[i]), l = Math.hypot(q[0], q[1], q[2]);
  if (l >= 1) return;
  if (l < 1e-4) { P.pos = V3.add(P.pos, [0, R[1], 0]); return; }
  let np = c, n = [0, 0, 0];
  for (let i = 0; i < 3; i++) { np = V3.add(np, V3.scl(ax[i], q[i] / l * R[i])); n = V3.add(n, V3.scl(ax[i], q[i] / R[i])); }
  P.pos = np;
  n = V3.norm(n); const vn = V3.dot(P.vel, n);
  if (vn < 0) P.vel = V3.sub(P.vel, V3.scl(n, vn));
}
function pushFromBosses() {
  if (!RAWR || P.aboard) return;
  const ball = (c, r) => pushFromEllipsoid(c, AXES, [r, r, r]);
  if (CT.state === 'waking' || CT.state === 'fight' || CT.state === 'dying') {
    const s = Math.sin(CT.yaw), c = Math.cos(CT.yaw), ax = [[c, 0, -s], [0, 1, 0], [s, 0, c]], k = CT_SCALE;
    const part = (l, r) => pushFromEllipsoid(bossWorld(l), ax, [r[0] * k, r[1] * k, r[2] * k]);
    part([0, 3.2, -0.5], [3.4, 4.2, 2.6]); part([0, 7.8, -0.4], [4.3, 3.2, 2.5]); part([0, 11.4, 0], [2.3, 2.2, 2.2]);
    part([0, 14.4, -0.2], [3.3, 3.5, 3.2]); part([0, 12.9, 2.0], [2.2, 1.3, 1.5]);
    for (const sd of [-1, 1]) {
      part([sd * 4.2, 8.8, -0.3], [1.7, 1.5, 1.5]);
      for (const [x, y, z, r] of [[4.4, 8.8, -0.2, 1.35], [6.2, 6.2, 0.6, 0.95], [6.6, 3.8, 2.8, 0.75], [6.0, 2.2, 4.8, 0.55]]) part([sd * x, y, z], [r, r, r]);
    }
  }
  if (KR.state !== 'dead' && KR.state !== 'roam') {
    const ax = krBasis();
    for (const [l, r] of [[[0, 0, -0.4], [2.3, 2.1, 2.7]], [[0, 0.4, -6.4], [3.0, 2.7, 5.6]], [[0, 0.3, -11.4], [1.2, 1.1, 2.4]]]) pushFromEllipsoid(krW(l), ax, r);
  }
  if (ASP.state !== 'dead' && ASP.head > 0.3) ball(aspHeadPos(), 3);
  if (SC.state === 'fight') for (const h of SC.heads) if (h.hp > 0 && h.tip) ball(h.tip, 1.1);
  if (BK.state === 'fight' || BK.state === 'dying') {
    const f = BK.dir, r = V3.norm([f[2], 0, -f[0]]);
    pushFromEllipsoid(BK.p, [r, V3.cross(f, r), f], [1.7 * 1.15, 1.4 * 1.15, 2.1 * 1.15]);
    for (let i = 3; i < BK_SEGS; i++) ball(bkSeg(i), 1.2);
  }
  if (LEV.state === 'fight' || LEV.state === 'dying') { ball(LEV.p, 3); for (let i = 2; i < LEV.segs; i++) ball(serpentSeg(LEV, i), 1.8); }
  if (JOR.state === 'fight') ball(JOR.p, 4.2);
  if (TIA.state === 'fight') {
    const b = TIA.base(), yaw = TIA.yaw || 0, s = Math.sin(yaw), c = Math.cos(yaw), ax = [[c, 0, -s], [0, 1, 0], [s, 0, c]];
    pushFromEllipsoid(V3.add(b, [-s, 4, -c]), ax, [4.2, 4.8, 3.6]); pushFromEllipsoid(b.map((v, i) => (i === 1 ? v + 8.5 : v)), ax, [3.2, 2.6, 2.6]);
    for (const n of TIA.necks) if (n.hp > 0) for (const p of n.pts) ball(p, 1.0);
  }
}

function updateMyths(dt) {
  if (SETTINGS.god) { P.air = 100; if (P.blackout > 0) P.blackout = 0; }
  calmT = anyBoss() ? 0 : calmT + dt;
  // the boat runs aground on the cliffs of the strait rather than passing through them
  const off = B.z - STRAIT.z;
  if (Math.abs(B.x - STRAIT.x) < 17 && Math.abs(off) > 13 && Math.abs(off) < 31) { B.z = STRAIT.z + Math.sign(off) * (Math.abs(off) < 22 ? 13 : 31); B.speed *= Math.exp(-3 * dt); }
  updateAsp(dt);
  updateScylla(dt);
  updateBakunawa(dt);
  updateStorm(dt);
  updateTsunami(dt);
  updateBuildings(dt);
  updateTraffic(dt);
  updateTwists(dt);
  updateLandFight(dt);
  updateLegends(dt);
  // got away with the boat sunk: the crew sends another
  noBoat = B.wrecked && !anyBoss() && P.blackout <= 0 ? noBoat + dt : 0;
  if (noBoat > 5) { noBoat = 0; B.wrecked = false; B.x = P.pos[0] + 5; B.z = P.pos[2] + 5; B.speed = 0; B.throttle = 0; B.sail = false; toast('<span>A new boat waits above you.</span>', 4); }
  updateHoards(dt);
  for (let i = corpses.length - 1; i >= 0; i--) {
    const c = corpses[i];
    c.t += dt; c.p[1] = Math.max(c.p[1] - dt * 0.5, floorY(c.p[0], c.p[2]) + 0.2);
    if (c.t > 7) corpses.splice(i, 1);
  }
}
function mythInstances(inst, push) {
  cityInstances(inst, push);
  aspDraw(inst, push);
  scDraw(inst, push);
  bkDraw(inst, push);
  legendInstances(inst, push);
  for (const c of corpses) if (V3.len(V3.sub(c.p, P.pos)) < 50) push(c.mesh, inst(c.p, c.s * (c.t > 5 ? (7 - c.t) / 2 : 1), c.yaw, 0, Math.min(c.t * 2.5, Math.PI), 0, [0.7, 0.7, 0.7], 0, MAT.CREATURE));
}
function updateMythHUD() {
  let name = '', hp = 0, tip = '';
  if (ASP.state === 'fight') {
    name = 'ASPIDOCHELONE'; hp = ASP.hp;
    tip = ASP.special ? (ASP.special.kind === 'wave' ? 'A wall of water: dash through it' : 'It means to ram you: dash aside') : ASP.head > 0.6 ? 'Shoot its head' : 'It hides in its shell';
  } else if (SC.state === 'fight') {
    name = 'SCYLLA'; hp = SC.heads.reduce((a, h) => a + h.hp, 0) / 30 * 100;
    tip = 'Shoot the heads. Keep clear of the whirlpool';
    $('cross').style.display = 'block';
  } else if (BK.state === 'fight') {
    name = 'BAKUNAWA'; hp = BK.hp;
    tip = BK.bolt && !BK.bolt.hit ? 'Lightning: get out of the spikes' : BK.mode === 'coil' ? 'It is coiling: dash out' : BK.mode === 'aim' ? 'It is about to lunge' : 'Shoot the head and the glowing scales';
  } else return;
  $('boss').style.display = 'block';
  $('bossName').textContent = name;
  $('bossFill').style.width = hp + '%';
  $('bossTip').textContent = tip;
}

// ---------------------------------------------------------------- bestiary: hold Tab to see every monster and where it lives
if (RAWR) {
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);display:none;pointer-events:none;background:rgba(2,18,28,.82);border:1px solid rgba(160,220,255,.25);border-radius:10px;padding:16px 22px;font-size:14px;line-height:1.75;min-width:430px;text-shadow:0 1px 6px #000;z-index:5';
  document.body.appendChild(panel);
  const where = (c) => {                                   // compass: +x is west, +z is north
    const e = -(c.x - P.pos[0]), n = c.z - P.pos[2], d = Math.round(Math.hypot(e, n));
    const names = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
    return `${d} m ${names[Math.round((Math.atan2(e, n) / (Math.PI / 4) + 8)) % 8]}`;
  };
  const dead = (L) => L.state === 'dead' || L.state === 'dying';
  const rows = () => LANDMAP ? landRows() : [
    ['Cthulhu', 'the abyss', ABYSS, CT.defeated, CT.state === 'fight' || CT.state === 'waking'],
    ['The Kraken', 'the trench', TRENCH, KR.defeated, KR.state === 'fight' || KR.state === 'ambush'],
    ['Scylla & Charybdis', 'the strait', STRAIT, SC.state === 'dead', SC.state === 'fight'],
    ['Aspidochelone', 'the isle', ISLE, dead(ASP), ASP.state === 'fight'],
    ['The Sirens', 'the singing rocks', SIRENS, dead(SIR), SIR.state === 'fight'],
    ['Leviathan', 'the cold deep', LEV_AT, dead(LEV), LEV.state === 'fight'],
    ['Bakunawa', 'comes when too many animals are killed', null, dead(BK), BK.state === 'fight'],
    ['Jörmungandr', 'the edge of the world', null, dead(JOR), JOR.state === 'fight'],
    ['Cetus', 'hunts those who take three amphorae', null, dead(CET), CET.state === 'fight'],
    ['Tiamat', 'wakes after four victories', TIA_HOME, dead(TIA), TIA.state === 'fight'],
  ];
  const show = () => {
    const r = rows(), won = r.filter((x) => x[3]).length;
    panel.innerHTML = `<div style="letter-spacing:.14em;font-size:12px;opacity:.7;margin-bottom:6px">MONSTERS · ${won} / ${r.length} BEATEN</div>` + r.map(([name, home, at, done, live]) =>
      `<div style="display:flex;justify-content:space-between;gap:28px"><span>${done ? '<b style="color:#ffd479">✓</b>' : live ? '<b style="color:#ff7a6b">!</b>' : '·'} ${name}</span>` +
      `<span style="opacity:.75">${done ? 'beaten' : live ? 'fighting now' : at ? `${home}, ${where(at)}` : home}</span></div>`).join('');
    panel.style.display = 'block';
  };
  // debug hotkeys (backtick, backslash) are in main.js; all debug options are also in the menu settings
  addEventListener('keydown', (e) => { if (e.code === SETTINGS.binds.monsters) { e.preventDefault(); if (!e.repeat && started && !paused) show(); } });
  addEventListener('keyup', (e) => { if (e.code === SETTINGS.binds.monsters) panel.style.display = 'none'; });
  addEventListener('blur', () => { panel.style.display = 'none'; });
}
