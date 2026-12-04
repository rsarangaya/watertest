// The land fights (Oh No, "Land" game): six creatures from myth, each with its own arena and its own way to be beaten.
//   Fenrir      a wolf that charges: lure the charge into the boulders and it is stunned
//   Cerberus    three heads, each killed on its own; they bite, breathe fire, spit and howl
//   Surtr       a fire giant: sword slams, meteors and lava eruptions; the heart opens when the sword sticks
//   Balor       a giant with one deadly eye: shoot it while it is open, hide behind the standing stones from its gaze
//   Behemoth    a colossal beast that smashes the boulders you hide behind and throws them
//   Gashadokuro a giant skeleton that collapses into bones and rises again
// All six live on one open land map (rawr/ohno/?land), each asleep at its own lair: walk up to one and it wakes. They run on the same boss engine as the sea legends (legend() in legends.js).
'use strict';

let LANDFIGHT = false, landT = 0, LAND_WON = false;                  // true in a Land game; landT counts the quiet before the creature arrives
const landSpawn = () => [0, groundEye(0, 99, 0), 0];
const LAND_HOMES = (() => { const o = {}; ['fenrir', 'cerberus', 'surtr', 'behemoth', 'gashadokuro', 'balor'].forEach((id, i) => { const a = i * Math.PI / 3; o[id] = { x: Math.round(Math.sin(a) * 540), z: Math.round(Math.cos(a) * 540) }; }); return o; })();   // six lairs round the edge of the map, 60 degrees apart
const LAND_NAMES = { fenrir: 'FENRIR', cerberus: 'CERBERUS', surtr: 'SURTR', balor: 'BALOR', behemoth: 'BEHEMOTH', gashadokuro: 'GASHADOKURO' };

// the land arena has no sea: every sea monster is already "beaten" so none of them wakes
function landDisableSea() {
  CT.defeated = true; resetBoss(); KR.defeated = true; KR.state = 'dead'; KR.t = 99; SC.state = 'dead'; ASP.state = 'dead'; BK.state = 'dead';
  for (const L of LEGENDS) if (!L.land) L.state = 'dead';
}
function startLandFight() {
  LANDFIGHT = true; landT = 0;
  P.pos = landSpawn(); P.vel = [0, 0, 0]; P.yaw = 0; P.pitch = 0.05; P.air = 100;
  const lbl = document.getElementById('airLbl'); if (lbl) lbl.textContent = 'HEALTH';
  toast('<b class="warn">LAND</b><br><span>Six beasts sleep at the edges of this land. Walk up to one to wake it. Tab lists them, Q marks them.</span>', 8);
}
function updateLandFight(dt) {
  if (!OHNO || !LANDFIGHT || !started) return;
  landT += dt;
  if (!LAND_WON && LEGENDS.filter((L) => L.land).every((L) => L.state === 'dead' || L.state === 'dying')) { LAND_WON = true; toast('<b class="gold">All six beasts are dead</b><br><span>The land is yours</span>', 9); }
}

// ---------------------------------------------------------------- toolkit shared by every fight
const LB = {
  low() { const g = groundEye(P.pos[0], P.pos[1], P.pos[2]); return g < floorY(P.pos[0], P.pos[2]) + 2.4 && P.pos[1] - g < 0.55; },   // on the ground: not up on a boulder, not in mid-air
  airborne() { return P.pos[1] - groundEye(P.pos[0], P.pos[1], P.pos[2]) > 0.55; },
  blocked(a, b) { const d = V3.sub(b, a); for (let i = 1; i <= 26; i++) { const q = V3.add(a, V3.scl(d, i / 26)); if (solidBoxAt(q[0], q[2], q[1] - 0.5, q[1] + 0.5)) return true; } return false; },
  at(L, lx, ly, lz) {                              // a point on the creature (local, scaled) in world coordinates, with its fall-over tilt and roll
    const k = L.k || 1; lx *= k; ly *= k; lz *= k;
    const ct = Math.cos(L.tilt), st = Math.sin(L.tilt), y2 = ly * ct - lz * st, z2 = lz * ct + ly * st;
    const cr = Math.cos(L.roll || 0), sr = Math.sin(L.roll || 0), x3 = lx * cr - y2 * sr, y3 = lx * sr + y2 * cr, s = Math.sin(L.yaw), c = Math.cos(L.yaw);
    return [L.x + c * x3 + s * z2, L.y + y3, L.z - s * x3 + c * z2];
  },
  groundTo(L, dt) { L.y += (Math.max(floorY(L.x, L.z), -3) + (L.sink || 0) - L.y) * (1 - Math.exp(-3 * dt)); },
  burst(x, y, z, col, n, spread = 40) { for (let i = 0; i < n; i++) spark([x + (Math.random() - 0.5) * spread, y + Math.random() * spread * 0.5, z + (Math.random() - 0.5) * spread], col, 4); },
  hideLair(L) {                                    // the lair comes apart: its meshes vanish, a heap of rubble stays
    if (L.lairGone) return; L.lairGone = true;
    for (const bx of (W3D.lairBoxes && W3D.lairBoxes[L.id]) || []) { bx[0] = bx[1] = 1e9; bx[2] = bx[3] = 1e9 + 1; }
    for (const d of (W3D.lairs && W3D.lairs[L.id]) || []) if (cityHide) cityHide({ inst: d });
    roar(35, 3, 0.5); CT.shake = 2; LB.burst(L.home.x, floorY(L.home.x, L.home.z) + 5, L.home.z, [0.6, 0.55, 0.5], 60, 90);
  },
  turn(L, want, rate, dt) { const da = Math.atan2(Math.sin(want - L.yaw), Math.cos(want - L.yaw)); L.yaw += Math.max(-rate * dt, Math.min(rate * dt, da)); },
  move(L, speed, dt, dir = L.yaw) { L.x += Math.sin(dir) * speed * dt; L.z += Math.cos(dir) * speed * dt; },
  ring(L, x, z, v, max, dmg, status, col = [0.9, 0.85, 0.7]) { L.rings.push({ x, z, r: 0, v, max, dmg, status, hit: false, col }); },
  zone(L, x, z, r, delay, dmg, status, col, stay = 0) { L.zones.push({ x, z, r, t: 0, delay, dmg, status, col, done: false, stay }); },
  tick(L, dt) {
    for (let i = L.rings.length - 1; i >= 0; i--) {                                 // shockwaves along the ground: jump them or be up on a boulder
      const q = L.rings[i]; q.r += q.v * dt;
      const d = Math.hypot(P.pos[0] - q.x, P.pos[2] - q.z);
      if (!q.hit && LB.low() && !LB.airborne() && Math.abs(d - q.r) < 3.4) { q.hit = true; damagePlayer(q.dmg, [q.x, P.pos[1], q.z], q.status); }
      if (q.r > q.max) L.rings.splice(i, 1);
    }
    for (let i = L.zones.length - 1; i >= 0; i--) {                                 // marked circles on the ground: they burst a moment after the warning
      const z = L.zones[i]; z.t += dt;
      if (!z.done && z.t >= z.delay) {
        z.done = true; spark([z.x, floorY(z.x, z.z) + 2, z.z], z.col, 36); CT.shake = Math.max(CT.shake, 0.5);
        if (Math.hypot(P.pos[0] - z.x, P.pos[2] - z.z) < z.r && LB.low() && !LB.airborne()) damagePlayer(z.dmg, [z.x, P.pos[1], z.z], z.status);
      }
      if (z.done && z.stay > 0) {
        if (Math.random() < dt * 14) spark([z.x + (Math.random() - 0.5) * z.r, floorY(z.x, z.z) + 1, z.z + (Math.random() - 0.5) * z.r], z.col, 2);
        if (z.t - z.delay < z.stay && Math.hypot(P.pos[0] - z.x, P.pos[2] - z.z) < z.r && LB.low()) damagePlayer(z.dmg * 0.5, [z.x, P.pos[1], z.z], z.status);
      }
      if (z.t > z.delay + Math.max(0.4, z.stay)) L.zones.splice(i, 1);
    }
  },
  drawFx(L, inst, push) {
    for (const q of L.rings) for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2, x = q.x + Math.cos(a) * q.r, z = q.z + Math.sin(a) * q.r;
      push('orb', inst([x, floorY(x, z) + 0.8, z], 1.5, 0, 0, 0, 0, q.col, 0, MAT.RELIC, 1.3));
    }
    for (const z of L.zones) {
      const y = floorY(z.x, z.z) + 0.5, k = z.done ? 0 : Math.min(1, z.t / z.delay);
      if (!z.done) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; push('orb', inst([z.x + Math.cos(a) * z.r, y, z.z + Math.sin(a) * z.r], 0.7 + k * 0.5, 0, 0, 0, 0, z.col, 0, MAT.RELIC, 1.2 + k * 1.4)); }
      else if (z.stay > 0 && z.t - z.delay < z.stay) for (let i = 0; i < 8; i++) { const a = i + z.t * 3; push('orb', inst([z.x + Math.cos(a) * z.r * 0.6, y + 1 + Math.sin(a * 2) * 1.5, z.z + Math.sin(a) * z.r * 0.6], 1.8, 0, 0, 0, 0, z.col, 0, MAT.RELIC, 2)); }
    }
  },
  crush(bd) {                                      // a boulder smashed: it stops being cover
    if (!bd.alive) return; bd.alive = false;
    bd.box[0] = bd.box[1] = 1e9; bd.box[2] = bd.box[3] = 1e9 + 1;
    if (cityHide) cityHide({ inst: bd.data });
    spark([bd.x, floorY(bd.x, bd.z) + bd.r * 0.5, bd.z], [0.6, 0.55, 0.5], 40);
    roar(60, 0.8, 0.2);
  },
  boulderHit(x, z, pad) { for (const bd of (W3D.boulders || [])) if (bd.alive && Math.hypot(bd.x - x, bd.z - z) < bd.r * 0.9 + pad) return bd; return null; },
  nearestBoulder(x, z, minD) { let best = null, bd2 = 1e9; for (const bd of (W3D.boulders || [])) { const d = Math.hypot(bd.x - x, bd.z - z); if (bd.alive && d > minD && d < bd2) { bd2 = d; best = bd; } } return best; },
};

LB.ambient = function (L, dt) {                      // each beast leaks its own menace: frost, embers, fire, wisps, dust
  const r = Math.random, p = (a, b, c, col, n = 1) => spark([a, b, c], col, n);
  if (L.id === 'fenrir') { if (r() < dt * 9) { const m = L.hpt(0, -1, 12); p(m[0], m[1], m[2], [0.85, 0.93, 1.0]); } }
  else if (L.id === 'cerberus') { if (r() < dt * 12) { const b = L.at((r() - 0.5) * 14, 26, (r() - 0.5) * 20); p(b[0], b[1], b[2], [1.0, 0.4, 0.08]); } }
  else if (L.id === 'surtr') { if (r() < dt * 22) { const b = L.at((r() - 0.5) * 24, 20 + r() * 40, (r() - 0.3) * 14); p(b[0], b[1], b[2], [1.0, 0.45, 0.1]); } }
  else if (L.id === 'balor') { if (r() < dt * 8) { const e = L.eyePos(); p(e[0] + (r() - 0.5) * 6, e[1] + r() * 5, e[2] + (r() - 0.5) * 6, [0.7, 0.3, 1.0]); } }
  else if (L.id === 'behemoth') { if (L.mode === 'charge' || L.mode === 'walk') for (const s of [-1, 1]) if (r() < dt * 7) { const f = L.at(s * 6.5, 0, 9); p(f[0], f[1] + 1, f[2], [0.7, 0.62, 0.45]); } }
  else if (L.id === 'gashadokuro') { if (r() < dt * 10) { const e = L.at((r() - 0.5) * 8, 64, 21); p(e[0], e[1], e[2], [0.55, 0.9, 0.5]); } }
};
function lairDraw(L, inst, push) {                  // the parts of a lair that move or glow: the portal, the chains, the ruin it leaves
  const h = L.home, y = floorY(h.x, h.z), yaw = Math.atan2(-h.x, -h.z), cfg = LAND_BOSSES[L.id];
  if (L.lairGone && cfg.ruin) push(L.id + 'Ruin', inst([h.x, y, h.z], 1, yaw, 0, 0, 0, [1, 1, 1], 0, MAT.ROCK));
  if (L.id === 'cerberus') {
    const open = L.state === 'waiting' ? 0.25 : L.emerge > 0 ? Math.min(1, L.emergeT / 1.5) : Math.max(0, 1 - (L.t - 0) / 6);
    if (open > 0.02) push('cerberusPortal', inst([h.x, y + 50, h.z], 0.6 + 0.4 * open + Math.sin(simTime * 3) * 0.02, yaw, 0, 0, 0, [1, 0.5 + 0.4 * open, 0.1], simTime, MAT.RELIC, 0.5 + 1.8 * open));
  }
  if (L.id === 'balor' && !L.chainsBroken) push('balorChains', inst([h.x, y + 5, h.z], 1, yaw, 0, 0, 0, [0.5, 0.5, 0.55], 0, MAT.ROCK, 0.1));
  if (L.id === 'balor' && L.emerge > 0) for (let i = 0; i < 3; i++) { const a = L.home, b = [a.x + Math.sin(simTime * 3 + i * 2) * 120, 40, a.z + Math.cos(simTime * 3 + i * 2) * 120]; fxBolt(inst, push, [b[0], 60 + Math.random() * 20, b[2]], [a.x, y + 6, a.z], [0.7, 0.35, 1.0], i + Math.floor(simTime * 8), 2); }
}

// ---------------------------------------------------------------- base class for a land boss
function landBoss(def) {
  const drawFn = def.draw, startFn = def.start, updateFn = def.update, hitFn = def.hit;
  def.draw = function (inst, push) { if (!LANDMAP || this.state === 'dead') return; drawFn.call(this, inst, push); lairDraw(this, inst, push); };   // a beast is drawn whether it sleeps or fights; never on the sea map, never once dead
  def.start = function () {
    startFn.call(this); const fight = this.state === 'fight', first = fight && this.emergeTime && !this.lairGone;
    this.emerge = first ? this.emergeTime : 0; this.emergeT = 0; this.chainsBroken = !first && fight;
    this.sink = first || !fight ? (this.lairGone ? 0 : this.restSink || 0) : 0; if (!this.sink && !first) this.sink = 0;
    if (this.restPose && (first || (!fight && !this.lairGone))) this.restPose();
    this.y = Math.max(floorY(this.x, this.z), -3) + this.sink;
  };
  def.update = function (dt) {
    if (this.emerge > 0) { this.emergeStep(dt); LB.tick(this, dt); return; }
    updateFn.call(this, dt); LB.ambient(this, dt);
  };
  def.hit = function (p) { return this.emerge > 0 ? near3(p, this.at(0, 30, 0), 50 * (this.k || 1)) : hitFn.call(this, p); };       // spears glance off while it is still rising
  return legend(Object.assign({
    land: true, home: LAND_HOMES[def.id], range: 340, mark: [def.name.toLowerCase(), 50], x: 0, y: 2.6, z: 330, yaw: Math.PI, tilt: 0, roll: 0, k: 1, phase: 0, mode: 'walk', mt: 0, wait: 5,
    rings: [], zones: [], stun: 0, headPitch: 0, crouch: 0,
    trigger() { return OHNO && LANDMAP && flatDist(P.pos, this.home.x, this.home.z) < Math.max(130, ((LAND_BOSSES[def.id] || {}).lairR || 0) * 0.95); },          // walk up to it and it wakes
    reset() { Object.assign(this, { x: this.home.x, y: floorY(this.home.x, this.home.z), z: this.home.z, yaw: Math.atan2(-this.home.x, -this.home.z), tilt: 0, roll: 0, phase: 0, mode: 'walk', mt: 0, wait: 5, rings: [], zones: [], stun: 0, headPitch: 0, crouch: 0 }); },
    sink: 0, emerge: 0, emergeT: 0, lairGone: false, chainsBroken: false,
    at(lx, ly, lz) { return LB.at(this, lx, ly, lz); },
    emergeStep(dt) {                               // it bursts out of its lair: rising, shaking the ground, throwing dust; nothing can hurt it yet and it cannot hurt you
      this.emergeT += dt; const u = Math.min(1, this.emergeT / this.emergeTime), g = Math.max(floorY(this.x, this.z), -3);
      this.sink = lerp(this.restSink || 0, 0, smooth(0.08, 1, u)); this.y = g + this.sink;
      CT.shake = Math.max(CT.shake, 0.4 + 0.6 * (1 - u));
      if (Math.random() < dt * 22) spark([this.x + (Math.random() - 0.5) * 50, g + 2 + Math.random() * 10, this.z + (Math.random() - 0.5) * 50], [0.6, 0.55, 0.5], 3);
      if (this.onEmerge) this.onEmerge(u, dt);
      if (u >= 1) { this.emerge = 0; this.sink = 0; this.wait = 1.8; this.mt = 0; CT.shake = 1.6; roar(30, 3, 0.55); }
    },
    toPlayer() { const dx = P.pos[0] - this.x, dz = P.pos[2] - this.z; return [dx, dz, Math.hypot(dx, dz)]; },
    flashTint() { return this.flash > 0 ? [3, 1.6, 1.2] : [1, 1, 1]; },
  }, def));
}
const lbHit = (L, p, center, r, dmg, spark_ = true) => {
  if (!near3(p, center, r)) return false;
  if (dmg > 0) legendHurt(L, dmg, p); else if (spark_) { spark(p, [0.3, 0.35, 0.3], 4); Sound.tone(500, 0.06, 0.06); }
  return true;
};

// ---------------------------------------------------------------- models
// A bipedal giant, 70 m tall at k = 1 (Surtr and Balor), built so every limb starts inside the torso and stays joined while it swings.
function giantMeshes(pre, o, meshes) {
  const skin = o.skin, back = o.back, dark = o.dark;
  const body = new Mesh();
  body.tube([[0, 27, -5], [0, 33, -2], [0, 41, 1], [0, 48, 4], [0, 55, 8], [0, 59, 11]], [7.5, 10, 11, 10.5, 7, 4.8], 14, (t) => (t < 0.5 ? skin : back));
  body.ellipsoid([0, 30, -1], [9.2, 7.5, 10], skin, 16, 10);
  body.ellipsoid([0, 49, 3], [11, 10.5, 9.5], back, 16, 11);
  if (o.belly) body.ellipsoid([0, 38, 7], [o.belly, o.belly * 1.05, o.belly * 0.85], skin, 14, 9);
  const arm = new Mesh();
  arm.tube([[0, 2, 0], [0, -4, 1.5], [0, -9, 4.5], [0, -11, 10], [0, -10, 14]], [4.2, 3.3, 2.8, 2.2, 1.8], 9, skin);
  arm.ellipsoid([0, -10.5, 14.5], [2.4, 2.2, 2.6], dark, 8, 6);
  const leg = new Mesh();
  leg.tube([[0, 3, 0], [0, -6, 1.5], [0, -14, 3], [0, -21, 1], [0, -25.5, 1.5]], [7, 6, 4.8, 3.6, 3.2], 10, skin);
  leg.ellipsoid([0, -26.5, 6], [4.2, 2, 7], dark, 12, 8);
  Object.assign(meshes, { [pre + 'Body']: body, [pre + 'Arm']: arm, [pre + 'Leg']: leg });
  return { body, arm, leg };
}
function giantDraw(L, pre, inst, push, o = {}) {
  const yaw = L.yaw, pt = -L.tilt, flash = L.flashTint(), k = L.k, root = [L.x, L.y + Math.sin(L.phase * 2) * 0.5 * k, L.z];
  push(pre + 'Body', inst(root, k, yaw, pt, L.roll, 0, flash, 0, MAT.CREATURE, o.emi || 0.05));
  for (const s of [-1, 1]) {
    push(pre + 'Leg', inst(L.at(s * 7, 28, 0), k, yaw, L.legAngle(s) + pt, L.roll, 0, flash, 0, MAT.CREATURE, 0.05));
    const armA = s === (o.heldSide || 0) ? L.armHeld : -L.legAngle(s) * 0.8;
    push(o.armMesh && s === o.heldSide ? o.armMesh : pre + 'Arm', inst(L.at(s * 10, 50, 3), k, yaw, armA + pt, L.roll, 0, flash, 0, MAT.CREATURE, 0.05));
  }
  if (L.state === 'fight' || L.state === 'dying') push(pre + 'Head', inst(L.at(0, 59, 11), k, yaw, L.headPitch + pt, L.roll, 0, flash, 0, MAT.CREATURE, 0.05));
}
const giantLeg = (L, side) => {
  if (L.mode === 'stomp' && side === L.liftSide) return 1.05 * L.lift - 0.12 * (1 - L.lift);
  const a = Math.sin(L.phase) * 0.55 * (L.mode === 'walk' ? 1 : 0.15); return side > 0 ? a : -a;
};

// four-legged beasts (Fenrir, Cerberus, Behemoth): origin on the ground between the feet, facing +z
function quadLegs(meshes, pre, len, thick, skin, dark) {
  const leg = new Mesh();
  leg.tube([[0, 2, 0], [0, -len * 0.33, 1], [0, -len * 0.7, -1], [0, -len, 0.5]], [thick, thick * 0.82, thick * 0.6, thick * 0.5], 9, skin);
  leg.ellipsoid([0, -len - 0.8, 2.2], [thick * 0.7, 1, thick * 1.1], dark, 9, 6);
  meshes[pre + 'Leg'] = leg;
}
function quadDraw(L, pre, inst, push, o) {
  const yaw = L.yaw, pt = -L.tilt, flash = L.flashTint(), k = L.k, bob = Math.sin(L.phase * 2) * 0.4 * k - L.crouch * 3.5 * k, root = [L.x, L.y + bob, L.z];
  push(pre + 'Body', inst(root, k, yaw, pt - L.crouch * 0.12, L.roll, 0, flash, 0, MAT.CREATURE, 0.05));
  push(pre + 'Tail', inst(L.at(0, o.tailY, o.tailZ), k, yaw + Math.sin(L.phase * 0.7) * 0.4, pt, L.roll, 0, flash, 0, MAT.CREATURE, 0.05));
  const a = Math.sin(L.phase) * 0.6 * (L.mode === 'walk' || L.mode === 'stalk' || L.mode === 'charge' ? 1 : 0.1);
  [[-1, o.fz, a], [1, o.fz, -a], [-1, o.hz, -a], [1, o.hz, a]].forEach(([s, z, ang], i) => push(pre + 'Leg', inst(L.at(s * o.legX, i < 2 ? o.fy : o.hy, z), k, yaw, ang + pt, L.roll, 0, flash, 0, MAT.CREATURE, 0.05)));
}

const LAND_BOSSES = {};                            // per creature: intro line, arena colours, props, mesh builder

// ================================================================ FENRIR
LAND_BOSSES.fenrir = {
  intro: 'A wolf the size of a hill. Dodge the charge so it hits a boulder: stunned, its head is open.',
  ground: (gr) => [lerp(1.35, 1.7, gr), lerp(1.7, 2.0, gr), lerp(2.6, 3.0, gr)], boulder: [0.8, 0.9, 1.05],
  meshes(m) {
    const fur = [0.2, 0.21, 0.24], pale = [0.45, 0.47, 0.5], dark = [0.06, 0.06, 0.08], ivory = [0.9, 0.88, 0.8];
    const body = new Mesh();
    body.tube([[0, 17, -12], [0, 19, -4], [0, 21, 5], [0, 21.5, 11], [0, 24.5, 15]], [6, 7.6, 7.6, 6.4, 4.4], 12, fur);
    body.ellipsoid([0, 18, 6], [7.4, 7, 6.2], fur, 12, 9); body.ellipsoid([0, 17.5, -9], [6.6, 6.4, 6.6], fur, 12, 9);
    for (let i = 0; i < 9; i++) body.fin([[0, 21 + (i < 4 ? i * 0.3 : 0), 11 - i * 2.8], [0, 27.5 - i * 0.4, 8.6 - i * 2.8], [0, 21, 6.6 - i * 2.8]], pale);
    const tail = new Mesh(); tail.tube([[0, 0, 0], [0, 2, -8], [0, 0, -16], [0, -3, -22]], [2.8, 2.6, 1.6, 0.2], 8, fur);
    const head = new Mesh();
    head.ellipsoid([0, 0, 3.5], [3.9, 3.5, 5], fur, 12, 9); head.ellipsoid([0, -0.9, 8.5], [2.3, 2, 5], fur, 10, 8); head.ellipsoid([0, -2.4, 8], [2, 0.9, 5], dark, 10, 6);
    for (const s of [-1, 1]) {
      head.tube([[s * 2, 3, 2], [s * 2.6, 6.8, 0.6]], [1.5, 0.05], 5, fur);
      for (let k = 0; k < 4; k++) { head.tube([[s * 1.2, -1.1, 12 - k * 1.5], [s * 1.2, -3.6, 12.2 - k * 1.5]], [0.5, 0.03], 4, ivory); head.tube([[s * 1.3, -1.8, 11.5 - k * 1.5], [s * 1.3, 0.2, 11.6 - k * 1.5]], [0.4, 0.03], 4, ivory); }
    }
    Object.assign(m, { fBody: body, fTail: tail, fHead: head }); quadLegs(m, 'f', 18.5, 3.4, fur, dark);
  },
};
const FENRIR = landBoss({
  id: 'fenrir', name: 'Fenrir', title: 'FENRIR', line: 'The wolf that swallows the sun. Dodge its charge into a boulder, then shoot its head.', win: 'Fenrir falls', sub: 'The chain holds no more', max: 150, status: 'slow',
  lockDir: 0, leapFrom: null, leapTo: null,
  start() { this.reset(); this.mode = 'stalk'; this.wait = 3; this.orbit = Math.random() * 6; },
  hpt(lx, ly, lz) { const cp = Math.cos(this.headPitch), sp = Math.sin(this.headPitch); return this.at(lx, 24.5 + cp * ly + sp * lz, 15 - sp * ly + cp * lz); },
  update(dt) {
    const [dx, dz, dist] = this.toPlayer(), want = Math.atan2(dx, dz), hard = this.hp < 60;
    this.mt += dt; this.stun = Math.max(0, this.stun - dt);
    let speed = 0;
    if (this.mode === 'stalk') {                      // circle at a distance, always facing you
      this.orbit += dt * 0.5; const gx = P.pos[0] + Math.cos(this.orbit) * 80, gz = P.pos[2] + Math.sin(this.orbit) * 80;
      const gl = Math.atan2(gx - this.x, gz - this.z); LB.turn(this, dist < 55 ? want : gl, 2.5, dt); speed = dist < 55 ? 6 : 17; LB.move(this, speed, dt);
      if ((this.wait -= dt) <= 0) { const r = Math.random(); this.mode = r < 0.5 ? 'windup' : r < 0.75 && dist < 170 ? 'pounce' : 'howl'; this.mt = 0; this.lockDir = want; roar(this.mode === 'howl' ? 30 : 70, 1.4, 0.3); if (this.mode === 'pounce') { this.leapFrom = [this.x, this.z]; this.leapTo = [P.pos[0], P.pos[2]]; } }
    } else if (this.mode === 'windup') {              // crouches and fixes its eyes on you, then runs in a straight line
      this.crouch = Math.min(1, this.mt / 0.8); LB.turn(this, this.lockDir, 5, dt);
      if (this.mt > (hard ? 0.8 : 1.15)) { this.mode = 'charge'; this.mt = 0; this.crouch = 0; this.lockDir = this.yaw; Sound.play(0.5, 200, 1); }
    } else if (this.mode === 'charge') {
      speed = hard ? 50 : 42; LB.move(this, speed, dt, this.lockDir);
      const bd = LB.boulderHit(this.x, this.z, 7);
      if (bd) { LB.crush(bd); this.mode = 'crash'; this.mt = 0; this.stun = 3.6; CT.shake = 1.6; roar(25, 2, 0.5); toast('<span class="gold">It smashed into the rocks: shoot its head!</span>', 2.5); }
      else if (dist < 9 && !LB.airborne() && damagePlayer(26, this.at(0, 4, 8), 'stun')) P.vel = V3.add(P.vel, V3.scl(V3.norm([Math.sin(this.lockDir), 0.3, Math.cos(this.lockDir)]), 14));
      else if (this.mt > 2.4 || Math.hypot(this.x, this.z) > 440) { this.mode = 'recover'; this.mt = 0; }
    } else if (this.mode === 'crash') {
      this.crouch = 0.5; if (this.mt > 3.6) { this.mode = 'stalk'; this.mt = 0; this.wait = 2.5; this.crouch = 0; }
    } else if (this.mode === 'recover') {
      LB.turn(this, want, 3, dt); speed = 8; LB.move(this, speed, dt); if (this.mt > 1.4) { this.mode = 'stalk'; this.mt = 0; this.wait = hard ? 1.5 : 2.5; }
    } else if (this.mode === 'howl') {                // a howl that sends a frost wave across the ground
      this.headPitch = 0.7; LB.turn(this, want, 3, dt);
      if (this.mt > 1.1 && !this.howled) { this.howled = true; LB.ring(this, this.x, this.z, 42, 100, 12, 'slow', [0.7, 0.9, 1.0]); CT.shake = 1; roar(35, 1.8, 0.4); }
      if (this.mt > 1.9) { this.mode = 'stalk'; this.mt = 0; this.wait = 2.5; this.howled = false; this.headPitch = 0; }
    } else if (this.mode === 'pounce') {              // leaps over you and lands with a shockwave
      this.crouch = this.mt < 0.6 ? this.mt / 0.6 : 0;
      if (this.mt > 0.6) {
        const u = Math.min(1, (this.mt - 0.6) / 1.4); this.x = lerp(this.leapFrom[0], this.leapTo[0], u); this.z = lerp(this.leapFrom[1], this.leapTo[1], u);
        this.y = Math.max(floorY(this.x, this.z), -3) + Math.sin(u * Math.PI) * 24; this.yaw = Math.atan2(this.leapTo[0] - this.leapFrom[0], this.leapTo[1] - this.leapFrom[1]);
        if (u >= 1) { LB.ring(this, this.x, this.z, 38, 70, 20, 'stun'); CT.shake = 1.6; roar(28, 1.5, 0.4); spark([this.x, this.y + 2, this.z], [0.8, 0.8, 0.9], 40); this.mode = 'stalk'; this.mt = 0; this.wait = 2.5; }
      }
    }
    if (this.mode !== 'pounce') LB.groundTo(this, dt);
    this.phase += speed * dt / 7;
    LB.tick(this, dt);
    CT.shake = Math.max(CT.shake, Math.min(0.45, 8 / Math.max(dist, 10)) * (speed > 10 ? 1 : 0.15));
  },
  hit(p) {
    const m = this.stun > 0 ? 3 : 1;
    if (near3(p, this.hpt(0, 1, 5.5), 7)) { legendHurt(this, 3 * m, p); return true; }
    if (near3(p, this.at(0, 23, 11), 6)) { legendHurt(this, 0.8, p); return true; }
    return lbHit(this, p, this.at(0, 19, 0), 11, 0.3 * m, true);
  },
  tip() { return this.stun > 0 ? 'STUNNED: shoot its head now!' : this.mode === 'windup' ? 'It is lining up a charge: step aside, near a boulder' : this.mode === 'charge' ? 'DODGE' : this.mode === 'howl' ? 'Frost wave: jump it' : 'Make it charge into a boulder to stun it'; },
  draw(inst, push) {
    quadDraw(this, 'f', inst, push, { legX: 5, fy: 18, fz: 8, hy: 17, hz: -9, tailY: 19, tailZ: -14 });
    push('fHead', inst(this.hpt(0, 0, 0), this.k, this.yaw, this.headPitch - this.tilt, this.roll, 0, this.flashTint(), 0, MAT.CREATURE, 0.05));
    for (const s of [-1, 1]) push('orb', inst(this.hpt(s * 2.1, 1.3, 6), 0.9, 0, 0, 0, 0, this.mode === 'windup' || this.mode === 'charge' ? [1.0, 0.85, 0.2] : [0.9, 0.2, 0.1], 0, MAT.RELIC, 2.6));
    LB.drawFx(this, inst, push);
  },
  dying(dt) { this.roll = Math.min(1.5, Math.pow(this.t / 3.5, 2) * 1.5); this.mode = 'crash'; this.rings = []; if (Math.random() < dt * 14) spark(this.at(0, 15, 0), [0.7, 0.8, 1], 6); },
});

// ================================================================ BEHEMOTH
LAND_BOSSES.behemoth = {
  intro: 'The beast of the earth. It smashes the rocks you hide behind. When it rears, shoot its belly.',
  ground: (gr) => [lerp(0.95, 0.6, gr), lerp(0.8, 0.95, gr), lerp(0.45, 0.3, gr)], boulder: [0.85, 0.75, 0.6], rocks: 44,
  meshes(m) {
    const hide = [0.34, 0.29, 0.25], dark = [0.12, 0.1, 0.09], ivory = [0.88, 0.84, 0.7], belly = [0.5, 0.42, 0.34];
    const body = new Mesh();
    body.tube([[0, 20, -15], [0, 23, -5], [0, 25, 7], [0, 24, 16]], [9, 11.5, 11.5, 9], 14, hide);
    body.ellipsoid([0, 17, 2], [9.5, 8, 13], belly, 14, 9); body.ellipsoid([0, 31, 1], [6.5, 5, 8], hide, 12, 8);
    const tail = new Mesh(); tail.tube([[0, 0, 0], [0, -1, -6], [0, -4, -11]], [3, 2, 0.6], 8, hide);
    const head = new Mesh();
    head.ellipsoid([0, 0, 6], [6.2, 5.6, 8], hide, 14, 10); head.ellipsoid([0, -2.6, 13], [5.4, 3.8, 5.8], hide, 12, 9); head.ellipsoid([0, -4.6, 11], [4.6, 1.4, 6.5], dark, 10, 7);
    for (const s of [-1, 1]) {
      head.tube([[s * 4.2, -3.6, 15], [s * 5.6, -8, 16.5], [s * 4.8, -9.8, 20]], [1.4, 1, 0.1], 6, ivory);               // tusks
      head.tube([[s * 3.4, 4.2, 3], [s * 7.2, 9, 0.5], [s * 6.4, 13, 3.4]], [1.9, 1.3, 0.1], 7, ivory);                   // horns
      head.ellipsoid([s * 2.2, -2, 17.4], [0.9, 0.7, 0.6], dark, 6, 5);                                                     // nostrils
    }
    Object.assign(m, { bhBody: body, bhTail: tail, bhHead: head }); quadLegs(m, 'bh', 20, 5.6, hide, dark);
  },
};
const BEHEMOTH = landBoss({
  id: 'behemoth', name: 'Behemoth', title: 'BEHEMOTH', line: 'It breaks the rocks you hide behind. Dodge the charge; when it rears up, shoot its belly.', win: 'Behemoth falls', sub: 'The ground is still', max: 230, status: 'stun',
  lockDir: 0, exposed: false, tired: 0,
  start() { this.reset(); this.wait = 3; this.exposed = false; },
  hpt(lx, ly, lz) { const cp = Math.cos(this.headPitch), sp = Math.sin(this.headPitch); return this.at(lx, 24 + cp * ly + sp * lz, 17 - sp * ly + cp * lz); },
  update(dt) {
    const [dx, dz, dist] = this.toPlayer(), want = Math.atan2(dx, dz), hard = this.hp < 90;
    this.mt += dt; this.tired = Math.max(0, this.tired - dt);
    let speed = 0;
    if (this.mode === 'walk') {
      LB.turn(this, want, 0.9, dt); speed = dist > 30 ? 9 : 3; LB.move(this, speed, dt);
      if ((this.wait -= dt) <= 0) { const r = Math.random(); this.mode = r < 0.38 ? 'windup' : r < 0.7 ? 'rear' : 'throw'; this.mt = 0; this.lockDir = want; this.wait = (hard ? 3 : 4.5) + Math.random() * 1.5; this.thrown = false; roar(this.mode === 'rear' ? 35 : 60, 1.6, 0.3); }
    } else if (this.mode === 'windup') {               // scrapes the ground, then charges flat out through whatever is in the way
      this.crouch = Math.min(0.7, this.mt / 1); LB.turn(this, this.lockDir, 3, dt);
      if (this.mt > 1.5) { this.mode = 'charge'; this.mt = 0; this.crouch = 0; this.lockDir = this.yaw; Sound.play(0.5, 150, 1); }
    } else if (this.mode === 'charge') {
      speed = hard ? 38 : 31; LB.move(this, speed, dt, this.lockDir);
      for (let i = 0; i < 2; i++) { const bd = LB.boulderHit(this.x, this.z, 11); if (bd) { LB.crush(bd); CT.shake = 1.2; } }
      if (dist < 13 && !LB.airborne() && damagePlayer(24, this.at(0, 5, 12), 'stun')) P.vel = V3.add(P.vel, V3.scl(V3.norm([Math.sin(this.lockDir), 0.3, Math.cos(this.lockDir)]), 13));
      if (this.mt > 2.8 || Math.hypot(this.x, this.z) > 430) { this.mode = 'tired'; this.mt = 0; this.tired = 2.4; toast('<span class="gold">It is winded: shoot its head!</span>', 2); }
    } else if (this.mode === 'tired') {
      this.headPitch = -0.35; if (this.mt > 2.4) { this.mode = 'walk'; this.mt = 0; this.headPitch = 0; }
    } else if (this.mode === 'rear') {                  // rears up: the belly is bare, then it comes down hard
      LB.turn(this, want, 1.2, dt);
      this.tilt = this.mt < 1.5 ? -0.55 * Math.min(1, this.mt / 0.8) : this.mt < 1.75 ? -0.55 + (this.mt - 1.5) * 2.2 : 0; this.exposed = this.mt > 0.5 && this.mt < 1.6;
      if (this.mt >= 1.75 && !this.slammed) { this.slammed = true; this.tilt = 0; this.exposed = false; LB.ring(this, this.x, this.z, 36, 80, 22, 'stun'); CT.shake = 1.8; roar(25, 1.8, 0.45); spark([this.x, this.y + 2, this.z], [0.7, 0.6, 0.5], 40); }
      if (this.mt > 2.4) { this.mode = 'walk'; this.mt = 0; this.slammed = false; this.tilt = 0; }
    } else if (this.mode === 'throw') {                 // rips up the nearest boulder and hurls it
      LB.turn(this, want, 1.6, dt); this.headPitch = this.mt < 1.2 ? -0.6 : 0.3;
      if (this.mt > 1.2 && !this.thrown) {
        this.thrown = true; const bd = LB.nearestBoulder(this.x, this.z, 40);
        if (bd) { LB.crush(bd); const from = this.hpt(0, -3, 14); shoot(this, V3.add(from, [0, 6, 0]), V3.add(P.pos, V3.scl(P.vel, 0.5)), 34, 26, [0.7, 0.62, 0.5]); roar(55, 1, 0.3); }
      }
      if (this.mt > 2.1) { this.mode = 'walk'; this.mt = 0; this.headPitch = 0; }
    }
    LB.groundTo(this, dt); this.phase += speed * dt / 8; LB.tick(this, dt);
    CT.shake = Math.max(CT.shake, Math.min(0.5, 8 / Math.max(dist, 10)) * (speed > 8 ? 1 : 0.15));
  },
  hit(p) {
    if (near3(p, this.hpt(0, -1, 9), 8)) { legendHurt(this, this.tired > 0 ? 4 : 1.1, p); return true; }
    if (this.exposed && near3(p, this.at(0, 15, 5), 11)) { legendHurt(this, 3.4, p); return true; }
    return lbHit(this, p, this.at(0, 22, 0), 13, 0, true);
  },
  tip() { return this.exposed ? 'REARED UP: shoot the belly' : this.tired > 0 ? 'Winded: shoot its head' : this.mode === 'windup' ? 'It is going to charge: it will smash anything in the way' : this.mode === 'throw' ? 'It is throwing a boulder' : 'Its hide is thick. Wait for it to rear up or tire'; },
  draw(inst, push) {
    quadDraw(this, 'bh', inst, push, { legX: 6.5, fy: 19, fz: 9, hy: 18, hz: -10, tailY: 20, tailZ: -15 });
    push('bhHead', inst(this.hpt(0, 0, 0), this.k, this.yaw, this.headPitch - this.tilt, this.roll, 0, this.flashTint(), 0, MAT.CREATURE, 0.05));
    for (const s of [-1, 1]) push('orb', inst(this.hpt(s * 3.6, 2.4, 11.5), 0.8, 0, 0, 0, 0, [1.0, 0.45, 0.1], 0, MAT.RELIC, 2.4));
    LB.drawFx(this, inst, push);
  },
  dying(dt) { this.roll = Math.min(1.5, Math.pow(this.t / 3.8, 2) * 1.5); this.mode = 'tired'; this.rings = []; if (Math.random() < dt * 12) spark(this.at(0, 15, 0), [0.7, 0.55, 0.4], 6); },
});

// ================================================================ CERBERUS
LAND_BOSSES.cerberus = {
  intro: 'Three heads, one guard dog of hell. Kill each head: they bite, spit fire, breathe fire and howl.',
  ground: (gr) => [lerp(0.13, 0.2, gr), lerp(0.09, 0.12, gr), lerp(0.08, 0.1, gr)], boulder: [0.35, 0.22, 0.2], pillars: 18,
  meshes(m) {
    const fur = [0.1, 0.07, 0.07], dark = [0.04, 0.03, 0.03], ivory = [0.9, 0.86, 0.74], ember = [0.5, 0.12, 0.04];
    const body = new Mesh();
    body.tube([[0, 16, -12], [0, 19, -4], [0, 22, 5], [0, 24, 12]], [6.4, 8.2, 8.4, 6.6], 12, fur);
    body.ellipsoid([0, 18, 6], [8.2, 7.6, 6.8], fur, 12, 9); body.ellipsoid([0, 17, -8], [7, 7, 7], fur, 12, 9);
    for (let i = 0; i < 8; i++) body.fin([[0, 21, 9 - i * 2.8], [0, 26 - i * 0.3, 7.2 - i * 2.8], [0, 20.5, 5.4 - i * 2.8]], ember);
    const tail = new Mesh(); tail.tube([[0, 0, 0], [0, 3, -7], [0, 7, -12], [0, 11, -14]], [2.2, 1.7, 1.1, 0.2], 8, fur);
    const head = new Mesh();                                // origin at the top of the neck, faces +z
    head.ellipsoid([0, 0, 3.2], [3.8, 3.4, 4.6], fur, 12, 9); head.ellipsoid([0, -0.9, 7.6], [2.3, 1.9, 4.6], fur, 10, 8); head.ellipsoid([0, -2.3, 7], [2.1, 0.9, 4.6], dark, 10, 6);
    for (const s of [-1, 1]) {
      head.tube([[s * 2.2, 2.8, 1.5], [s * 3.8, 5.6, -0.5]], [1.4, 0.05], 5, fur);
      for (let k = 0; k < 4; k++) { head.tube([[s * 1.2, -1.2, 10.4 - k * 1.4], [s * 1.2, -3.6, 10.6 - k * 1.4]], [0.45, 0.03], 4, ivory); head.tube([[s * 1.2, -1.6, 10 - k * 1.4], [s * 1.2, 0.2, 10.1 - k * 1.4]], [0.38, 0.03], 4, ivory); }
    }
    head.ellipsoid([0, -1.2, 8.4], [1.7, 0.5, 3.6], [0.55, 0.1, 0.06], 8, 5);
    const seg = new Mesh(); seg.ellipsoid([0, 0, 0], [1, 1, 1], fur, 8, 6);
    Object.assign(m, { cBody: body, cTail: tail, cHead: head, cSeg: seg }); quadLegs(m, 'c', 17, 3.8, fur, dark);
  },
};
const CERBERUS = landBoss({
  id: 'cerberus', name: 'Cerberus', title: 'CERBERUS', line: 'Three heads. Kill them one at a time: bite, fire, fireball, howl.', win: 'Cerberus falls', sub: 'The gates are open', max: 135, status: 'burn',
  hd: null, stompIn: 6, k: 1,
  start() { this.reset(); this.hd = [0, 1, 2].map((i) => ({ hp: 45, mode: 'idle', t: 0, wait: 2 + i * 1.3, ext: 0, dead: false, aim: [0, 0, 1] })); this.stompIn = 6; },
  base(i) { return this.at([-12, 0, 12][i], [26, 30, 26][i], [14, 20, 14][i]); },
  headPos(i) {                                            // the head extends toward the player when it bites
    const b = this.base(i), h = this.hd[i], d = V3.norm(V3.sub(P.pos, b)); if (h.dead) return V3.add(b, [0, -9, 4]);
    return V3.add(b, V3.scl(d, h.ext * 26));
  },
  aliveCount() { return this.hd.filter((h) => !h.dead).length; },
  update(dt) {
    const [dx, dz, dist] = this.toPlayer(), want = Math.atan2(dx, dz), enraged = this.aliveCount() < 3 ? 0.65 : 1;
    LB.turn(this, want, 0.8, dt);
    const speed = dist > 38 ? 5.5 : 1.2; LB.move(this, speed, dt); LB.groundTo(this, dt); this.phase += speed * dt / 7;
    if ((this.stompIn -= dt) <= 0) { this.stompIn = 8 * enraged; LB.ring(this, this.x, this.z, 36, 70, 18, 'stun'); CT.shake = 1.2; roar(35, 1, 0.3); }
    this.hd.forEach((h, i) => {
      h.t += dt; if (h.dead) { h.ext = lerp(h.ext, 0, 0.1); return; }
      const b = this.base(i);
      if (h.mode === 'idle') { h.ext = lerp(h.ext, 0.05, 0.1); if ((h.wait -= dt) <= 0) { h.mode = i === 1 ? (Math.random() < 0.55 ? 'fire' : 'bite') : i === 0 ? (Math.random() < 0.5 ? 'howl' : 'bite') : (Math.random() < 0.6 ? 'spit' : 'bite'); h.t = 0; h.aim = V3.norm(V3.sub(P.pos, b)); roar(70, 0.8, 0.15); } }
      else if (h.mode === 'bite') {
        h.ext = h.t < 0.8 ? lerp(h.ext, -0.25, 0.15) : h.t < 1.15 ? Math.min(1, h.ext + dt * 5) : lerp(h.ext, 0, 0.1);
        if (h.t > 0.8 && h.t < 1.3 && near3(this.headPos(i), P.pos, 7.5)) damagePlayer(14, this.headPos(i), 'slow');
        if (h.t > 1.8) { h.mode = 'idle'; h.wait = (2.6 + Math.random() * 2) * enraged; }
      } else if (h.mode === 'fire') {                    // the middle head breathes a cone of fire that follows you
        h.ext = lerp(h.ext, 0.15, 0.1); const mouth = this.headPos(i);
        if (h.t > 0.9) {
          const want2 = V3.norm(V3.sub(P.pos, mouth)); h.aim = V3.norm(V3.add(h.aim, V3.scl(V3.sub(want2, h.aim), 1 - Math.exp(-1.1 * dt))));
          const to = V3.sub(P.pos, mouth), l = V3.len(to) || 1;
          if (l < 75 && V3.dot(to, h.aim) / l > 0.97 && !LB.blocked(mouth, P.pos)) damagePlayer(10, mouth, 'burn');
          for (const bd of (W3D.boulders || [])) if (bd.alive && Math.random() < dt * 0.4 && V3.len(V3.sub([bd.x, mouth[1], bd.z], mouth)) < 70 && V3.dot(V3.norm(V3.sub([bd.x, mouth[1], bd.z], mouth)), h.aim) > 0.985) LB.crush(bd);
        }
        if (h.t > 3.2) { h.mode = 'idle'; h.wait = (3 + Math.random() * 2) * enraged; }
      } else if (h.mode === 'spit') {
        h.ext = lerp(h.ext, 0.3, 0.1);
        if (h.t > 0.7 && !h.shot) { h.shot = true; const mouth = this.headPos(i); shoot(this, mouth, V3.add(P.pos, V3.scl(P.vel, 0.4)), 24, 13, [1.0, 0.5, 0.1]); shoot(this, mouth, V3.add(P.pos, [10, 0, 0]), 22, 13, [1.0, 0.5, 0.1]); }
        if (h.t > 1.4) { h.mode = 'idle'; h.shot = false; h.wait = (2.4 + Math.random() * 1.6) * enraged; }
      } else if (h.mode === 'howl') {
        h.ext = lerp(h.ext, 0, 0.1);
        if (h.t > 0.9 && !h.shot) { h.shot = true; LB.ring(this, this.x, this.z, 40, 80, 9, 'confuse', [0.8, 0.5, 1.0]); CT.shake = 0.9; roar(40, 1.5, 0.35); }
        if (h.t > 1.7) { h.mode = 'idle'; h.shot = false; h.wait = (3 + Math.random() * 2) * enraged; }
      }
    });
    LB.tick(this, dt);
    CT.shake = Math.max(CT.shake, Math.min(0.4, 8 / Math.max(dist, 10)) * (speed > 3 ? 1 : 0.15));
  },
  hit(p) {
    for (let i = 0; i < 3; i++) {
      const h = this.hd[i]; if (!near3(p, this.headPos(i), 7)) continue;
      if (h.dead) return true;
      const real = 2.6 * (heavyNow ? 4 : 1); h.hp -= real; legendHurt(this, 2.6, p);
      if (h.hp <= 0) { h.dead = true; roar(90, 1.5, 0.3); spark(this.headPos(i), [1.0, 0.5, 0.2], 40); toast(`<span class="gold">A head falls (${this.aliveCount()} left)</span>`, 2.5); }
      return true;
    }
    return lbHit(this, p, this.at(0, 19, 2), 12, 0, true);
  },
  tip() { return `Three heads to kill (${this.aliveCount()} left). The middle head breathes fire: take cover`; },
  draw(inst, push) {
    quadDraw(this, 'c', inst, push, { legX: 6, fy: 17, fz: 8, hy: 16, hz: -9, tailY: 17, tailZ: -13 });
    push('cEmber', inst([this.x, this.y + Math.sin(this.phase * 2) * 0.4, this.z], this.k, this.yaw, -this.tilt, this.roll, 0, [1.0, 0.35, 0.06], 0, MAT.RELIC, 1.5 + Math.sin(simTime * 3) * 0.4));
    this.hd.forEach((h, i) => {
      const b = this.base(i), hp = this.headPos(i), d = V3.norm(V3.sub(h.dead ? V3.add(b, [0, -12, 14]) : P.pos, hp)), yaw = Math.atan2(d[0], d[2]), pitch = Math.asin(clamp(d[1], -1, 1));
      const sh = V3.add(this.at([-5, 0, 5][i], 22, 9), [0, 0, 0]);
      for (let s = 0; s <= 14; s++) { const t = s / 14, q = V3.add(V3.add(sh, V3.scl(V3.sub(b, sh), t)), V3.add(V3.scl(V3.sub(hp, b), t * t), [0, Math.sin(t * Math.PI) * 2.2, 0])); push('cSeg', inst(q, 3.4 - t * 0.9, 0, 0, 0, 0, this.flashTint(), 0, MAT.CREATURE, 0.05)); }
      push('cHead', inst(hp, 1.15, yaw, pitch, 0, 0, h.dead ? [0.4, 0.4, 0.4] : this.flashTint(), 0, MAT.CREATURE, 0.05));
      if (!h.dead) for (const s of [-1, 1]) push('orb', inst(V3.add(hp, V3.add(V3.scl([Math.cos(yaw), 0, -Math.sin(yaw)], s * 2.4), [0, 2.2, 0])), 0.8, 0, 0, 0, 0, h.mode === 'idle' ? [1.0, 0.25, 0.05] : [1.0, 0.8, 0.2], 0, MAT.RELIC, 2.6));
      if (!h.dead && h.mode === 'fire' && h.t > 0.9) for (let k = 1; k <= 22; k++) push('orb', inst(V3.add(hp, V3.scl(h.aim, k * 3.3)), 0.9 + k * 0.1, 0, 0, 0, 0, [1.0, 0.7 - k * 0.015, 0.1], 0, MAT.RELIC, 2.6));
      if (!h.dead && h.mode === 'fire' && h.t <= 0.9) push('orb', inst(hp, 1 + h.t * 2, 0, 0, 0, 0, [1.0, 0.6, 0.1], 0, MAT.RELIC, 2.8));
    });
    LB.drawFx(this, inst, push);
  },
  dying(dt) { this.roll = Math.min(1.5, Math.pow(this.t / 3.5, 2) * 1.5); for (const h of this.hd) h.dead = true; this.rings = []; if (Math.random() < dt * 14) spark(this.at(0, 15, 0), [1.0, 0.5, 0.15], 6); },
});

// ================================================================ SURTR
LAND_BOSSES.surtr = {
  intro: 'The fire giant of Muspelheim. Dodge the meteors and lava; when its sword sticks in the ground, shoot the heart.',
  ground: (gr) => [lerp(0.28, 1.9, smooth(0.6, 0.72, gr)), lerp(0.2, 0.55, smooth(0.6, 0.72, gr)), lerp(0.18, 0.12, smooth(0.6, 0.72, gr))], boulder: [0.18, 0.16, 0.16],
  meshes(m) {
    const o = { skin: [0.2, 0.07, 0.05], back: [0.12, 0.04, 0.04], dark: [0.06, 0.03, 0.03] };
    const g = giantMeshes('s', o, m);
    const head = new Mesh();
    head.ellipsoid([0, 1.2, 4], [4.8, 4.2, 5.8], o.skin, 14, 10); head.ellipsoid([0, 0.2, 9.4], [3.2, 2.5, 5], o.skin, 12, 9); head.ellipsoid([0, -1.8, 8], [3.3, 1.2, 6.5], o.dark, 12, 8);
    for (const s of [-1, 1]) {
      head.tube([[s * 3, 4.4, 1.5], [s * 5.4, 8, -1.5], [s * 4.2, 12.5, -3.5]], [1.3, 0.8, 0.05], 6, [0.1, 0.05, 0.05]);
      for (let k = 0; k < 5; k++) head.tube([[s * (1.2 + k * 0.1), -0.4, 12.5 - k * 1.8], [s * (1.2 + k * 0.1), -3.2, 12.7 - k * 1.8]], [0.5, 0.03], 4, [0.85, 0.7, 0.4]);
    }
    const flame = new Mesh();                              // hair and beard of fire, drawn glowing
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI - Math.PI * 0.1; flame.tube([[Math.cos(a) * 3, 3 + Math.sin(a) * 2, 0.5], [Math.cos(a) * 5, 8 + Math.sin(a) * 4 + k % 3, -2.5], [Math.cos(a) * 4, 14 + (k % 3) * 2, -5]], [1.6, 1, 0.05], 6, [1, 1, 1]); }
    for (let k = 0; k < 4; k++) flame.tube([[(k - 1.5) * 1.1, -2.5, 9], [(k - 1.5) * 1.5, -7, 8], [(k - 1.5) * 1.2, -11, 6]], [1.2, 0.8, 0.05], 5, [1, 1, 1]);
    const armR = new Mesh();
    armR.tube([[0, 2, 0], [0, -4, 1.5], [0, -9, 4.5], [0, -11, 10], [0, -10, 14]], [4.2, 3.3, 2.8, 2.2, 1.8], 9, o.skin); armR.ellipsoid([0, -10.5, 14.5], [2.4, 2.2, 2.6], o.dark, 8, 6);
    const blade = new Mesh();                              // a sword as tall as the giant, held point-up in the fist
    blade.box([0, 28, 14.5], [1.7, 0, 0], [0, 40, 0], [0, 0, 0.6], [1, 1, 1]); blade.box([0, -8, 14.5], [5, 0, 0], [0, 1, 0], [0, 0, 1.2], [0.6, 0.5, 0.3]);
    Object.assign(m, { sHead: head, sFlame: flame, sArmR: armR, sBlade: blade });
  },
};
const SURTR = landBoss({
  id: 'surtr', name: 'Surtr', title: 'SURTR', line: 'The fire giant. Meteors and lava rain down. When his sword sticks in the earth, shoot his heart.', win: 'Surtr falls', sub: 'The fire goes out', max: 210, k: 1.25, status: 'burn',
  waves: [], stuck: 0, armHeld: 0.25, lift: 0, liftSide: 1, legAngle(s) { return giantLeg(this, s); },
  start() { this.reset(); this.waves = []; this.stuck = 0; this.armHeld = 0.25; this.wait = 5; },
  head() { return this.at(0, 62, 13); },
  update(dt) {
    const [dx, dz, dist] = this.toPlayer(), want = Math.atan2(dx, dz), hard = this.hp < 65;
    this.mt += dt; this.stuck = Math.max(0, this.stuck - dt);
    let speed = 0, armT = 0.25;
    if (this.mode === 'walk') {
      LB.turn(this, want, 0.55, dt); speed = dist > 60 ? (hard ? 9 : 6.5) : 1.5; LB.move(this, speed, dt);
      if (hard && speed > 3 && (this.trail = (this.trail || 0) - dt) <= 0) { this.trail = 2.6; LB.zone(this, this.x, this.z, 11, 0.5, 10, 'burn', [1.0, 0.4, 0.1], 7); }
      if ((this.wait -= dt) <= 0) { const r = Math.random(); this.mode = r < 0.34 ? 'slam' : r < 0.62 ? 'meteor' : r < 0.84 ? 'geyser' : 'stomp'; this.mt = 0; this.wait = (hard ? 2.8 : 4.4) + Math.random() * 1.5; this.did = false; if (this.mode === 'stomp') { this.liftSide = Math.random() < 0.5 ? -1 : 1; this.lift = 0; this.slammed = false; } roar(this.mode === 'meteor' ? 45 : 60, 1.5, 0.3); }
    } else if (this.mode === 'slam') {                  // sword up, then down: a wall of fire races out along the ground and the blade sticks in the earth
      LB.turn(this, want, 0.9, dt); armT = this.mt < 1.4 ? -0.95 : 1.9;
      if (this.mt >= 1.6 && !this.did) { this.did = true; this.stuck = 2.6; CT.shake = 1.8; roar(30, 2, 0.5); const t = this.at(0, 0, 52); spark([t[0], this.y + 3, t[2]], [1.0, 0.5, 0.1], 60); this.waves.push({ x: t[0], z: t[2], dx: Math.sin(this.yaw), dz: Math.cos(this.yaw), d: 0, hit: false }); toast('<span class="gold">The sword is stuck: shoot his heart!</span>', 2.5); }
      if (this.mt > 4.4) { this.mode = 'walk'; this.mt = 0; }
    } else if (this.mode === 'meteor') {
      armT = -0.5; LB.turn(this, want, 0.8, dt);
      if (this.mt > 0.8 && !this.did) { this.did = true; const n = hard ? 11 : 8; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 3 + Math.random() * 30; LB.zone(this, P.pos[0] + Math.cos(a) * r, P.pos[2] + Math.sin(a) * r, 8.5, 1.5 + Math.random() * 0.5, 18, 'burn', [1.0, 0.45, 0.1], 1.4); } LB.zone(this, P.pos[0] + P.vel[0] * 1.2, P.pos[2] + P.vel[2] * 1.2, 8.5, 1.9, 18, 'burn', [1.0, 0.45, 0.1], 1.4); }
      if (this.mt > 3.4) { this.mode = 'walk'; this.mt = 0; }
    } else if (this.mode === 'geyser') {                // lava bursts out of the ground all around
      armT = 0.9;
      if (!this.did) { this.did = true; for (let i = 0; i < 15; i++) { const a = Math.random() * 6.28, r = 6 + Math.random() * 64; LB.zone(this, P.pos[0] + Math.cos(a) * r, P.pos[2] + Math.sin(a) * r, 9, 1.2 + Math.random() * 0.9, 16, 'burn', [1.0, 0.35, 0.05], 2.2); } }
      if (this.mt > 3.2) { this.mode = 'walk'; this.mt = 0; }
    } else if (this.mode === 'stomp') {
      this.lift = this.mt < 0.9 ? smooth(0, 0.9, this.mt) : Math.max(0, 1 - (this.mt - 0.9) * 6);
      if (this.mt >= 0.9 && !this.slammed) { this.slammed = true; const f = this.at(this.liftSide * 7, 28 - 27 * Math.cos(0.1), 4); LB.ring(this, f[0], f[2], 40, 75, 18, 'stun'); CT.shake = 1.6; roar(28, 1.5, 0.4); }
      if (this.mt > 1.9) { this.mode = 'walk'; this.mt = 0; }
    }
    this.armHeld += (armT - this.armHeld) * (1 - Math.exp(-(armT > 1 ? 14 : 4) * dt));
    for (let i = this.waves.length - 1; i >= 0; i--) {   // the fire wall: a line of flame running from the blade
      const w = this.waves[i]; w.d += 52 * dt;
      const rx = P.pos[0] - w.x, rz = P.pos[2] - w.z, along = rx * w.dx + rz * w.dz, lat = Math.abs(rx * w.dz - rz * w.dx);
      if (!w.hit && Math.abs(along - w.d) < 7 && lat < 8 && LB.low() && !LB.airborne()) { w.hit = true; damagePlayer(22, [w.x + w.dx * w.d, P.pos[1], w.z + w.dz * w.d], 'burn'); }
      if (Math.random() < dt * 25) spark([w.x + w.dx * w.d + (Math.random() - 0.5) * 12, floorY(w.x, w.z) + 2, w.z + w.dz * w.d], [1.0, 0.45, 0.1], 3);
      if (w.d > 140) this.waves.splice(i, 1);
    }
    LB.groundTo(this, dt); this.phase += speed * dt / 9; LB.tick(this, dt);
    CT.shake = Math.max(CT.shake, Math.min(0.5, 8 / Math.max(dist, 10)) * (speed > 3 ? Math.abs(Math.sin(this.phase * 2)) : 0.2));
  },
  hit(p) {
    if (near3(p, this.head(), 9)) { legendHurt(this, 2.4, p); return true; }
    if (near3(p, this.at(0, 47, 7), 10)) { legendHurt(this, this.stuck > 0 ? 3.6 : 0.8, p); return true; }
    for (const s of [-1, 1]) if (near3(p, this.at(s * 7, 13, 2), 8)) { legendHurt(this, 0.4, p); return true; }
    return lbHit(this, p, this.at(0, 36, 0), 12, 0, true);
  },
  tip() { return this.stuck > 0 ? 'SWORD STUCK: shoot the heart in his chest!' : this.mode === 'meteor' ? 'METEORS: keep moving' : this.mode === 'geyser' ? 'Lava erupting: watch the glowing circles' : this.mode === 'slam' ? 'A wall of fire: jump it, or run to the side' : 'Dodge the fire. Hit his head, or his heart when it opens'; },
  draw(inst, push) {
    giantDraw(this, 's', inst, push, { heldSide: 1, armMesh: 'sArmR' });
    const k = this.k, yaw = this.yaw, pt = -this.tilt, armJ = this.at(10, 50, 3);
    push('sCracks', inst([this.x, this.y + Math.sin(this.phase * 2) * 0.5 * k, this.z], k, yaw, pt, this.roll, 0, [1.0, 0.4, 0.08], 0, MAT.RELIC, this.stuck > 0 ? 2.6 : 1.5));
    push('sBlade', inst(armJ, k, yaw, this.armHeld + pt, this.roll, 0, [1.0, 0.5, 0.15], 0, MAT.RELIC, this.stuck > 0 ? 3 : 2));
    push('sFlame', inst(this.at(0, 59, 11), k, yaw, this.headPitch + pt, this.roll, 0, [1.0, 0.3, 0.05], 0, MAT.RELIC, 1.3));
    for (const s of [-1, 1]) push('orb', inst(this.at(s * 2.8, 62.6, 20), 1.1 * k, 0, 0, 0, 0, [1.0, 0.8, 0.2], 0, MAT.RELIC, 2.8));
    push('orb', inst(this.at(0, 47, 9), (this.stuck > 0 ? 3.2 : 1.7) * k, 0, 0, 0, 0, [1.0, 0.25, 0.1], 0, MAT.RELIC, this.stuck > 0 ? 3 : 1.4));
    for (const w of this.waves) for (let i = -8; i <= 8; i++) push('orb', inst([w.x + w.dx * w.d - w.dz * i * 1.1, floorY(w.x, w.z) + 2 + Math.sin(i + simTime * 12) * 1.2, w.z + w.dz * w.d + w.dx * i * 1.1], 3.2, 0, 0, 0, 0, [1.0, 0.5, 0.1], 0, MAT.RELIC, 2.6));
    LB.drawFx(this, inst, push);
  },
  dying(dt) { this.tilt = Math.min(1.5, Math.pow(this.t / 4.5, 2) * 1.5); this.mode = 'walk'; this.rings = []; this.waves = []; if (Math.random() < dt * 24) spark(this.at(0, 30 + Math.random() * 30, 5), [1.0, 0.4, 0.1], 8); },
});

// ================================================================ BALOR
LAND_BOSSES.balor = {
  intro: 'Balor of the Evil Eye. Its gaze kills: keep a standing stone between you and it, and shoot the eye when it opens.',
  ground: (gr) => [lerp(0.55, 0.38, gr), lerp(0.7, 0.85, gr), lerp(0.4, 0.3, gr)], boulder: [0.55, 0.57, 0.52], stones: 34,
  meshes(m) {
    const o = { skin: [0.26, 0.3, 0.22], back: [0.2, 0.23, 0.17], dark: [0.1, 0.12, 0.09], belly: 12 };
    giantMeshes('b', o, m);
    const head = new Mesh();
    head.ellipsoid([0, 1, 5.5], [6.6, 5.6, 6.4], o.skin, 14, 10); head.ellipsoid([0, -2.4, 9.5], [4.6, 2.2, 4.6], o.dark, 12, 8);
    head.ellipsoid([0, 2.6, 10.4], [3.6, 3.2, 1.6], [0.05, 0.05, 0.05], 10, 8);            // the great eye socket
    head.tube([[-6, 4, 6], [0, 6.4, 10], [6, 4, 6]], [1.1, 1.3, 1.1], 7, o.back);          // brow
    for (const s of [-1, 1]) head.tube([[s * 5.6, 0, 6], [s * 8.4, 3, 5], [s * 7.2, -1, 3]], [1.6, 1.3, 1], 6, o.skin);   // ears
    const club = new Mesh();
    club.tube([[0, -9, 14], [0, 10, 14], [0, 28, 14], [0, 40, 14]], [1.5, 2.2, 4.4, 5.6], 9, [0.32, 0.22, 0.12]);
    for (let k = 0; k < 8; k++) { const a = k * 0.8; club.tube([[Math.cos(a) * 5, 30 + (k % 3) * 3, 14 + Math.sin(a) * 5], [Math.cos(a) * 7.4, 30 + (k % 3) * 3, 14 + Math.sin(a) * 7.4]], [0.8, 0.05], 4, [0.7, 0.7, 0.65]); }
    Object.assign(m, { bHead: head, bClub: club });
  },
};
const BALOR = landBoss({
  id: 'balor', name: 'Balor', title: 'BALOR', line: 'The giant of the Evil Eye. Hide behind the standing stones from its gaze; shoot the eye when it opens.', win: 'Balor falls', sub: 'The eye is shut for good', max: 175, k: 0.85, status: 'stun',
  eye: 0, lift: 0, liftSide: 1, armHeld: 0.25, gaze: null, dazed: 0, legAngle(s) { return giantLeg(this, s); },
  start() { this.reset(); this.eye = 0; this.gaze = null; this.dazed = 0; this.wait = 4; this.armHeld = 0.25; },
  hpt(lx, ly, lz) { return this.at(lx, 59 + ly, 11 + lz); },
  eyePos() { return this.hpt(0, 2.6, 11.4); },
  update(dt) {
    const [dx, dz, dist] = this.toPlayer(), want = Math.atan2(dx, dz), hard = this.hp < 70;
    this.mt += dt; this.dazed = Math.max(0, this.dazed - dt);
    let speed = 0, armT = 0.25, eyeT = 0;
    if (this.dazed > 0) { this.headPitch = -0.5; eyeT = 0; }
    else {
      this.headPitch += (0 - this.headPitch) * (1 - Math.exp(-4 * dt));
      if (this.mode === 'walk') {
        LB.turn(this, want, 0.55, dt); speed = dist > 45 ? 5.2 : 1.2; LB.move(this, speed, dt);
        if ((this.wait -= dt) <= 0) { this.mode = Math.random() < 0.55 ? 'gaze' : 'smash'; this.mt = 0; this.gaze = null; this.wait = (hard ? 3 : 4.5) + Math.random() * 1.5; this.slammed = false; roar(this.mode === 'gaze' ? 80 : 50, 1.4, 0.3); }
      } else if (this.mode === 'gaze') {                  // the eye opens, glows, and then sweeps the ground with a killing stare
        LB.turn(this, want, 1.2, dt); eyeT = this.mt > 0.4 ? 1 : 0;
        if (this.mt > 1.4) {
          if (!this.gaze) { const n = dist || 1, side = [-dz / n, dx / n]; this.gaze = { from: [P.pos[0] - side[0] * 30, P.pos[2] - side[1] * 30], side, t0: this.mt }; }
          const g = this.gaze, u = Math.min(1, (this.mt - g.t0) / 2.4); g.tx = g.from[0] + g.side[0] * 60 * u; g.tz = g.from[1] + g.side[1] * 60 * u;
          const e = this.eyePos(), tgt = [g.tx, floorY(g.tx, g.tz) + 1, g.tz];
          for (let i = 0; i < 3; i++) spark([g.tx + (Math.random() - 0.5) * 3, tgt[1] + Math.random() * 2, g.tz + (Math.random() - 0.5) * 3], [0.9, 0.2, 1.0], 2);
          const ab = V3.sub(tgt, e), t = clamp(V3.dot(V3.sub(P.pos, e), ab) / V3.dot(ab, ab), 0, 1), cl = V3.add(e, V3.scl(ab, t));
          if (V3.len(V3.sub(P.pos, cl)) < 3.4 && !LB.blocked(e, P.pos)) damagePlayer(24, e, 'stun');
          if (u >= 1) { this.mode = 'walk'; this.mt = 0; this.gaze = null; }
        }
      } else if (this.mode === 'smash') {                 // the club comes down: a shockwave
        LB.turn(this, want, 0.9, dt); armT = this.mt < 1.3 ? -0.9 : 1.9;
        if (this.mt >= 1.45 && !this.slammed) { this.slammed = true; const t = this.at(0, 0, 44); LB.ring(this, t[0], t[2], 38, 75, 20, 'stun'); spark([t[0], this.y + 2, t[2]], [0.7, 0.65, 0.55], 40); CT.shake = 1.6; roar(28, 1.5, 0.45); const bd = LB.boulderHit(t[0], t[2], 14); if (bd) LB.crush(bd); }
        if (this.mt > 3) { this.mode = 'walk'; this.mt = 0; }
      }
    }
    this.eye += (eyeT - this.eye) * (1 - Math.exp(-6 * dt)); this.armHeld += (armT - this.armHeld) * (1 - Math.exp(-(armT > 1 ? 14 : 4) * dt));
    LB.groundTo(this, dt); this.phase += speed * dt / 8; LB.tick(this, dt);
    CT.shake = Math.max(CT.shake, Math.min(0.4, 7 / Math.max(dist, 10)) * (speed > 3 ? Math.abs(Math.sin(this.phase * 2)) : 0.2));
  },
  hit(p) {
    if (near3(p, this.eyePos(), 4.6 * this.k)) {
      if (this.eye > 0.6) { legendHurt(this, 5, p); this.dazed = 2.8; this.mode = 'walk'; this.gaze = null; this.mt = 0; roar(90, 1.2, 0.4); toast('<span class="gold">Struck in the eye!</span>', 1.5); }
      else { spark(p, [0.3, 0.3, 0.3], 4); Sound.tone(500, 0.06, 0.06); }
      return true;
    }
    if (near3(p, this.hpt(0, 1, 5), 8 * this.k)) { legendHurt(this, this.dazed > 0 ? 1.6 : 0.5, p); return true; }
    if (near3(p, this.at(0, 44, 5), 11)) { legendHurt(this, this.dazed > 0 ? 0.9 : 0.3, p); return true; }
    return lbHit(this, p, this.at(0, 20, 0), 12, 0, true);
  },
  tip() { return this.dazed > 0 ? 'DAZED: shoot it while it reels' : this.mode === 'gaze' && this.gaze ? 'THE GAZE: get behind a standing stone' : this.mode === 'gaze' ? 'The eye is opening: take cover, then shoot it' : this.mode === 'smash' ? 'Club coming down: jump the shockwave' : 'Wait for the eye to open, then shoot it'; },
  draw(inst, push) {
    giantDraw(this, 'b', inst, push, { heldSide: 1 });
    const k = this.k, pt = -this.tilt;
    push('bClub', inst(this.at(10, 50, 3), k, this.yaw, this.armHeld + pt, this.roll, 0, this.flashTint(), 0, MAT.CREATURE, 0.05));
    const e = this.eyePos(), open = this.eye;
    push('orb', inst(e, (0.5 + open * 3.2) * k, 0, 0, 0, 0, open > 0.3 ? [0.9, 0.2, 1.0] : [0.2, 0.2, 0.2], 0, MAT.RELIC, open > 0.3 ? 2.8 : 0.1));
    if (this.mode === 'gaze' && this.gaze && this.gaze.tx !== undefined) { const t = [this.gaze.tx, floorY(this.gaze.tx, this.gaze.tz) + 1, this.gaze.tz], ab = V3.sub(t, e); for (let i = 0; i <= 26; i++) push('orb', inst(V3.add(e, V3.scl(ab, i / 26)), 1.2 + Math.sin(i * 2 + simTime * 30) * 0.2, 0, 0, 0, 0, [0.85, 0.25, 1.0], 0, MAT.RELIC, 2.6)); }
    LB.drawFx(this, inst, push);
  },
  dying(dt) { this.tilt = Math.min(1.5, Math.pow(this.t / 4.5, 2) * 1.5); this.mode = 'walk'; this.rings = []; this.eye = 0; if (Math.random() < dt * 20) spark(this.at(0, 30 + Math.random() * 20, 4), [0.7, 0.3, 1.0], 8); },
});

// ================================================================ GASHADOKURO
LAND_BOSSES.gashadokuro = {
  intro: 'The skeleton made of the unburied dead. It falls apart and rises again; shoot the skull.',
  ground: (gr) => [lerp(0.5, 0.42, gr), lerp(0.5, 0.55, gr), lerp(0.55, 0.5, gr)], boulder: [0.55, 0.55, 0.58], graves: 46,
  meshes(m) {
    const bone = [0.82, 0.78, 0.66], dark = [0.06, 0.05, 0.05];
    const body = new Mesh();
    body.tube([[0, 27, -3], [0, 40, 0], [0, 52, 5], [0, 59, 9]], [2.4, 2.3, 2.2, 2], 8, bone);
    body.ellipsoid([0, 28, -2], [8.5, 3.4, 5.4], bone, 12, 8);
    for (let i = 0; i < 7; i++) { const y = 36 + i * 3.1, z = i * 0.45, w = 8.8 - Math.abs(i - 3) * 0.9; for (const s of [-1, 1]) body.tube([[0, y, z - 2], [s * w * 0.55, y + 0.5, z + 1.2], [s * w, y, z + 4.5], [s * w * 0.7, y - 1.6, z + 8.5], [0, y - 2, z + 10.5]], [0.85, 0.8, 0.75, 0.7, 0.65], 6, bone); }
    body.tube([[0, 51, 10.5], [0, 36, 12]], [1.3, 1.1], 6, bone); body.tube([[-11.5, 53, 6], [11.5, 53, 6]], [1.5, 1.5], 7, bone);
    const head = new Mesh();
    head.ellipsoid([0, 1.5, 5], [5.2, 5, 6], bone, 14, 10); head.ellipsoid([0, -2.7, 7], [3.9, 1.2, 5.2], bone, 10, 7);
    for (const s of [-1, 1]) head.ellipsoid([s * 2.2, 2.4, 9.6], [1.4, 1.6, 0.9], dark, 8, 6);
    head.ellipsoid([0, 0.3, 10.6], [0.7, 1, 0.6], dark, 6, 5);
    for (let k = 0; k < 6; k++) { head.tube([[(k - 2.5) * 0.9, -1.4, 10.4], [(k - 2.5) * 0.9, -3.2, 10.6]], [0.4, 0.04], 4, [0.95, 0.92, 0.8]); head.tube([[(k - 2.5) * 0.9, -1.8, 10], [(k - 2.5) * 0.9, -0.6, 10.1]], [0.35, 0.04], 4, [0.95, 0.92, 0.8]); }
    const arm = new Mesh();
    arm.tube([[0, 2, 0], [0, -8, 2], [0, -17, 5], [0, -25, 9]], [1.9, 1.6, 1.4, 1.2], 7, bone);
    for (let f = 0; f < 5; f++) arm.tube([[(f - 2) * 1.1, -25, 9], [(f - 2) * 1.4, -30, 12]], [0.55, 0.05], 4, bone);
    const leg = new Mesh();
    leg.tube([[0, 3, 0], [0, -14, 2], [0, -28, 1]], [2.6, 2.1, 1.8], 8, bone); leg.ellipsoid([0, -28.8, 5], [3, 1.2, 6], bone, 9, 6);
    Object.assign(m, { gBody: body, gHead: head, gArm: arm, gLeg: leg });
  },
};
const GASHA = landBoss({
  id: 'gashadokuro', name: 'Gashadokuro', title: 'GASHADOKURO', line: 'A skeleton of the unburied. It crumbles and rises again: keep shooting the skull.', win: 'Gashadokuro falls', sub: 'The dead rest', max: 200, k: 1.3, status: 'confuse',
  curses: [], lift: 0, liftSide: 1, armHeld: 0.25, stage: 0, boneT: 0, legAngle(s) { return giantLeg(this, s); },
  start() { this.reset(); this.curses = []; this.k = 1.3; this.stage = 0; this.armHeld = 0.25; this.wait = 4; },
  head() { return this.at(0, 62, 12); },
  update(dt) {
    const [dx, dz, dist] = this.toPlayer(), want = Math.atan2(dx, dz), hard = this.hp < 70;
    this.mt += dt;
    let speed = 0, armT = 0.25;
    if (this.mode === 'bones') {                       // it falls apart into a heap, raining splinters, then pulls itself together
      this.boneT += dt; const u = this.boneT;
      this.k = u < 1.2 ? lerp(1.3, 0.5, smooth(0, 1.2, u)) : u < 3.6 ? 0.5 : lerp(0.5, 1.3, smooth(3.6, 5, u));
      if (u < 3.6 && (this.rainT = (this.rainT || 0) - dt) <= 0) { this.rainT = 0.45; const a = Math.random() * 6.28, r = Math.random() * 22; LB.zone(this, P.pos[0] + Math.cos(a) * r, P.pos[2] + Math.sin(a) * r, 6.5, 1.0, 12, 'slow', [0.9, 0.88, 0.75], 0); }
      if (u > 5) { this.mode = 'walk'; this.mt = 0; this.k = 1.3; this.wait = 1.5; toast('<span class="warn">It rises again…</span>', 2); }
    } else {
      if (this.stage === 0 && this.hp < this.max * 0.66) { this.stage = 1; this.mode = 'bones'; this.boneT = 0; roar(40, 2, 0.4); CT.shake = 1.4; toast('<b class="warn">It crumbles!</b>', 2); }
      else if (this.stage === 1 && this.hp < this.max * 0.33) { this.stage = 2; this.mode = 'bones'; this.boneT = 0; roar(40, 2, 0.4); CT.shake = 1.4; toast('<b class="warn">It crumbles again!</b>', 2); }
      else if (this.mode === 'walk') {
        LB.turn(this, want, 0.6, dt); speed = dist > 42 ? (hard ? 8 : 5.5) : 1.4; LB.move(this, speed, dt);
        if ((this.wait -= dt) <= 0) { const r = Math.random(); this.mode = r < 0.45 ? 'smash' : r < 0.8 ? 'curse' : 'stomp'; this.mt = 0; this.wait = (hard ? 3 : 4.6) + Math.random() * 1.4; this.did = false; if (this.mode === 'stomp') { this.liftSide = Math.random() < 0.5 ? -1 : 1; this.lift = 0; this.slammed = false; } roar(70, 1.2, 0.25); }
      } else if (this.mode === 'smash') {              // a fist the size of a house: the target is marked, then it lands
        LB.turn(this, want, 0.8, dt); armT = this.mt < 1.2 ? -0.9 : 1.9;
        if (this.mt > 0.3 && !this.did) { this.did = true; const t = [P.pos[0] + P.vel[0] * 0.7, P.pos[2] + P.vel[2] * 0.7]; LB.zone(this, t[0], t[1], 15, 1.1, 24, 'stun', [0.9, 0.85, 0.7]); this.fist = t; }
        if (this.mt > 1.5 && !this.slammed) { this.slammed = true; if (this.fist) { LB.ring(this, this.fist[0], this.fist[1], 30, 45, 10, 'stun'); } CT.shake = 1.5; }
        if (this.mt > 3) { this.mode = 'walk'; this.mt = 0; this.slammed = false; }
      } else if (this.mode === 'curse') {              // the skull exhales slow black orbs that seek you out: outrun them or break them with a spear
        LB.turn(this, want, 1, dt);
        if (this.mt > 0.9 && !this.did) { this.did = true; const m = this.at(0, 60, 22); for (let i = -1; i <= 1; i++) this.curses.push({ p: [m[0], m[1], m[2]], v: V3.scl(V3.norm([Math.sin(this.yaw + i * 0.35), -0.15, Math.cos(this.yaw + i * 0.35)]), 14), life: 8 }); roar(90, 1.2, 0.3); }
        if (this.mt > 1.8) { this.mode = 'walk'; this.mt = 0; }
      } else if (this.mode === 'stomp') {
        this.lift = this.mt < 0.9 ? smooth(0, 0.9, this.mt) : Math.max(0, 1 - (this.mt - 0.9) * 6);
        if (this.mt >= 0.9 && !this.slammed) { this.slammed = true; const f = this.at(this.liftSide * 7, 4, 4); LB.ring(this, f[0], f[2], 38, 70, 16, 'stun'); CT.shake = 1.5; }
        if (this.mt > 1.9) { this.mode = 'walk'; this.mt = 0; }
      }
    }
    this.armHeld += (armT - this.armHeld) * (1 - Math.exp(-(armT > 1 ? 14 : 4) * dt));
    for (let i = this.curses.length - 1; i >= 0; i--) {
      const c = this.curses[i]; c.life -= dt;
      const want2 = V3.norm(V3.sub(V3.add(P.pos, [0, -0.4, 0]), c.p)), v = V3.norm(V3.add(c.v, V3.scl(V3.sub(want2, V3.norm(c.v)), 1.3 * dt)));
      c.v = V3.scl(v, 14); c.p = V3.add(c.p, V3.scl(c.v, dt));
      if (near3(c.p, P.pos, 2.1) && damagePlayer(14, c.p, 'confuse')) c.life = 0;
      if (c.life <= 0) this.curses.splice(i, 1);
    }
    LB.groundTo(this, dt); this.phase += speed * dt / 9; LB.tick(this, dt);
    CT.shake = Math.max(CT.shake, Math.min(0.4, 7 / Math.max(dist, 10)) * (speed > 3 ? Math.abs(Math.sin(this.phase * 2)) : 0.2));
  },
  hit(p) {
    for (const c of this.curses) if (near3(p, c.p, 2.6)) { c.life = 0; spark(c.p, [0.6, 0.3, 0.9], 20); return true; }      // a spear breaks a curse
    if (this.mode === 'bones') { spark(p, [0.8, 0.78, 0.66], 4); Sound.tone(400, 0.05, 0.05); return near3(p, this.at(0, 25, 0), 22); }
    const k = this.k / 1.3;
    if (near3(p, this.head(), 10 * k)) { legendHurt(this, 2.6, p); return true; }
    if (near3(p, this.at(0, 46, 6), 13 * k)) { legendHurt(this, 0.8, p); return true; }
    for (const s of [-1, 1]) if (near3(p, this.at(s * 7, 14, 2), 8 * k)) { legendHurt(this, 0.35, p); return true; }
    return false;
  },
  tip() { return this.mode === 'bones' ? 'It has collapsed: take cover from the falling bone' : this.mode === 'smash' ? 'A FIST is coming down on the circle: move' : this.mode === 'curse' ? 'Black orbs home in on you: shoot them or outrun them' : 'Shoot the skull. It will collapse and rise again twice'; },
  draw(inst, push) {
    giantDraw(this, 'g', inst, push, {});
    for (const s of [-1, 1]) push('orb', inst(this.at(s * 2.2, 64, 21), 1 * this.k, 0, 0, 0, 0, [0.7, 0.3, 1.0], 0, MAT.RELIC, 2.8));
    for (const c of this.curses) for (let i = 0; i < 4; i++) push('orb', inst(V3.add(c.p, [Math.sin(simTime * 9 + i * 1.6) * 0.8, Math.cos(simTime * 7 + i) * 0.8, Math.sin(simTime * 8 + i * 2) * 0.8]), 1.4 - i * 0.2, 0, 0, 0, 0, [0.3, 0.05, 0.5], 0, MAT.RELIC, 2.2));
    LB.drawFx(this, inst, push);
  },
  dying(dt) { this.mode = 'bones'; this.k = Math.max(0.35, this.k - dt * 0.3); this.curses = []; this.rings = []; this.armHeld = 0.2; if (Math.random() < dt * 20) spark(this.at(0, 20, 0), [0.85, 0.82, 0.7], 6); },
});

// ---------------------------------------------------------------- how each beast comes out of its lair
const fwdOf = (L) => [Math.sin(L.yaw), Math.cos(L.yaw)];
Object.assign(SURTR, { restSink: -105, emergeTime: 9,
  onEmerge(u, dt) {                                // the volcano shakes, lava floods the crater, the peak blows apart and he climbs out of it
    if (u > 0.22) LB.hideLair(this);
    if (u > 0.2 && Math.random() < dt * 30) LB.burst(this.home.x, floorY(this.home.x, this.home.z) + 60, this.home.z, [1.0, 0.45, 0.1], 3, 70);
    this.headPitch = u > 0.85 ? 0.45 : 0;
  } });
Object.assign(BEHEMOTH, { restSink: -85, emergeTime: 7,
  onEmerge(u, dt) { if (u > 0.3) LB.hideLair(this); this.headPitch = u > 0.8 ? 0.4 : -0.2; } });
Object.assign(GASHA, { restSink: -95, emergeTime: 8,
  onEmerge(u, dt) { if (u > 0.2) LB.hideLair(this); if (Math.random() < dt * 25) LB.burst(this.home.x, floorY(this.home.x, this.home.z) + 4, this.home.z, [0.85, 0.82, 0.7], 2, 80); } });
Object.assign(FENRIR, { restSink: 0, emergeTime: 5,
  restPose() { this.crouch = 0.9; },
  onEmerge(u, dt) {                                // sealed in ice: it cracks, shatters, and the wolf comes out howling
    this.crouch = u < 0.55 ? 0.9 : Math.max(0, 0.9 - (u - 0.55) * 4); this.headPitch = u > 0.7 ? 0.7 : 0;
    if (u > 0.55 && !this.lairGone) { LB.hideLair(this); LB.burst(this.home.x, floorY(this.home.x, this.home.z) + 10, this.home.z, [0.75, 0.9, 1.0], 70, 90); }
    if (u >= 0.98) { this.crouch = 0; this.headPitch = 0; }
  } });
Object.assign(CERBERUS, { restSink: 0, emergeTime: 6,
  restPose() { const f = fwdOf(this); this.x = this.home.x - f[0] * 74; this.z = this.home.z - f[1] * 74; },
  onEmerge(u, dt) { const f = fwdOf(this), t = smooth(0.15, 1, u); this.x = this.home.x + f[0] * (-74 + 120 * t); this.z = this.home.z + f[1] * (-74 + 120 * t); this.phase += dt * 3; if (u > 0.2 && Math.random() < dt * 20) LB.burst(this.home.x, floorY(this.home.x, this.home.z) + 20, this.home.z, [1.0, 0.4, 0.08], 3, 50); } });
Object.assign(BALOR, { restSink: 5, emergeTime: 6,
  restPose() { this.tilt = -1.45; this.chainsBroken = false; },
  onEmerge(u, dt) {                                // lying chained on the altar: the chains snap, the stones spit lightning, and it hauls itself upright
    if (u > 0.12 && !this.chainsBroken) { this.chainsBroken = true; spark(this.at(0, 8, -20), [0.8, 0.8, 0.9], 50); roar(80, 2, 0.4); }
    this.tilt = lerp(-1.45, 0, smooth(0.2, 1, u)); this.eye = u > 0.7 ? 1 : 0;
  } });

// ---------------------------------------------------------------- arena and meshes for the chosen creature
for (const id in LAND_BOSSES) LAND_BOSSES[id].home = LAND_HOMES[id];
function landBossMeshes(meshes) { for (const id in LAND_BOSSES) { LAND_BOSSES[id].meshes(meshes); if (LAND_BOSSES[id].lair) LAND_BOSSES[id].lair(meshes); } }
// ground colour: each beast's region fades into its own colours, the middle of the map is plain grass and earth
function landGround(x, z, gr) {
  const neutral = [lerp(0.78, 0.45, gr), lerp(0.68, 0.9, gr), lerp(0.42, 0.28, gr)];
  let sum = 0, c = [0, 0, 0];
  for (const id in LAND_BOSSES) { const h = LAND_BOSSES[id].home, w = 1 - smooth(170, 360, Math.hypot(x - h.x, z - h.z)); if (w > 0) { const g = LAND_BOSSES[id].ground(gr); c[0] += g[0] * w; c[1] += g[1] * w; c[2] += g[2] * w; sum += w; } }
  if (sum > 1) return [c[0] / sum, c[1] / sum, c[2] / sum];
  return [c[0] + neutral[0] * (1 - sum), c[1] + neutral[1] * (1 - sum), c[2] + neutral[2] * (1 - sum)];
}
function landRows() { return Object.keys(LAND_BOSSES).map((id) => { const L = LEGENDS.find((l) => l.land && l.id === id); return [L.name, 'its lair', L.home, L.state === 'dead' || L.state === 'dying', L.state === 'fight']; }); }
function landArena(inst, statics, chunkKey) {
  const Rl = mulberry(909), boxes = [], boulders = [], bigChunks = {}, lairs = {}, lairBoxes = {};
  const add = (mesh, x, z, scale, half, hgt, tint, lift = 0) => {
    const y = floorY(x, z), data = inst([x, y + lift, z], scale, Rl() * 6.28, 0, 0, 0, tint, 0, MAT.ROCK), box = [x - half, z - half, x + half, z + half, y - 1, y + hgt];
    statics.push({ mesh, chunk: chunkKey(x, z), data }); boxes.push(box); boulders.push({ x, z, r: half * 1.2, box, data, alive: true });
  };
  const spot = (cx, cz, min, max) => { const a = Rl() * 6.283, d = min + Math.sqrt(Rl()) * (max - min); return [cx + Math.cos(a) * d, cz + Math.sin(a) * d]; };
  for (let k = 0; k < 18; k++) { const [x, z] = spot(0, 0, 40, 300), r = 4 + Rl() * 8; add('rock' + Math.floor(Rl() * 3), x, z, r * 1.15, r * 0.8, r * 0.8, [0.6, 0.55, 0.48], r * 0.2); }       // a few boulders in the middle of the map
  for (const id in LAND_BOSSES) {                                      // each lair is dressed for its beast, with cover to fight from
    const cfg = LAND_BOSSES[id], h = cfg.home;
    for (let k = 0; k < (cfg.rocks || 26); k++) { const [x, z] = spot(h.x, h.z, 40, 300), r = 5 + Rl() * 9; add('rock' + Math.floor(Rl() * 3), x, z, r * 1.15, r * 0.8, r * 0.8, cfg.boulder, r * 0.2); }
    for (let k = 0; k < (cfg.stones || 0); k++) { const [x, z] = spot(h.x, h.z, 50, 300), hh = 16 + Rl() * 16; add('monolith', x, z, hh, hh * 0.13, hh * 0.95, [0.62, 0.64, 0.6]); }
    for (let k = 0; k < (cfg.pillars || 0); k++) { const [x, z] = spot(h.x, h.z, 50, 300), hh = 22 + Rl() * 16; add('monolith', x, z, hh, hh * 0.13, hh * 0.95, [0.22, 0.14, 0.12]); }
    for (let k = 0; k < (cfg.graves || 0); k++) { const [x, z] = spot(h.x, h.z, 30, 320), hh = 3.5 + Rl() * 3.5; statics.push({ mesh: 'monolith', chunk: chunkKey(x, z), data: inst([x, floorY(x, z) - 0.2, z], hh, Rl() * 6.28, (Rl() - 0.5) * 0.3, 0, 0, [0.5, 0.5, 0.52], 0, MAT.ROCK) }); }
  }
  for (const id in LAND_BOSSES) {                                      // the lair itself: a volcano, a mound, a block of ice, a gate, an altar, a bone pit
    const cfg = LAND_BOSSES[id], h = cfg.home, y = floorY(h.x, h.z), yaw = Math.atan2(-h.x, -h.z);
    if (!cfg.lairMeshes) continue;
    lairs[id] = []; lairBoxes[id] = [];
    cfg.lairMeshes.forEach(([mesh, emi, mat]) => { const data = inst([h.x, y, h.z], 1, yaw, 0, 0, 0, [1, 1, 1], 0, mat === undefined ? MAT.ROCK : mat, emi || 0); statics.push({ mesh, chunk: 'big:lair_' + id, data }); lairs[id].push(data); });
    bigChunks['big:lair_' + id] = { c: [h.x, y + (cfg.lairH || 50), h.z], half: (cfg.lairR || 150), r: (cfg.lairR || 150) * 1.5 };
    for (const b of (cfg.lairSolids ? cfg.lairSolids(h, y, yaw) : [])) { boxes.push(b); lairBoxes[id].push(b); }
  }
  return { boxes, boulders, bigChunks, lairs, lairBoxes };
}

// the beasts are there from the start, asleep at their lairs
if (LANDMAP) for (const L of LEGENDS) if (L.land) L.start();
