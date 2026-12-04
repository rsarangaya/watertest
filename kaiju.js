// The land fight (Oh No, "Land" game): a 70 m monster comes ashore through the harbour and walks into the city after you.
// It stomps (a shockwave along the streets: climb a building or jump), breathes a sweeping beam (hide behind buildings),
// crushes whatever it walks through, and its glowing head is the weak point. Runs on the same engine as the sea legends.
'use strict';

const KAIJU_NAME = 'THE BEAST';                    // placeholder: the real creature is still to be chosen
let LANDFIGHT = false, landT = 0;                  // true in a Land game; landT counts the quiet before it arrives

const landSpawn = () => [0, groundEye(0, 99, 0), 0];
// the land arena has no sea: every sea monster is already "beaten" so none of them wakes, and nothing counts toward the hurricane
function landDisableSea() {
  CT.defeated = true; resetBoss(); KR.defeated = true; KR.state = 'dead'; KR.t = 99; SC.state = 'dead'; ASP.state = 'dead'; BK.state = 'dead';
  for (const L of LEGENDS) if (L !== KAIJU) L.state = 'dead';
}
function startLandFight() {                        // New Game > Land: out on open ground, the quiet before it arrives
  LANDFIGHT = true; landT = 0;
  P.pos = landSpawn(); P.vel = [0, 0, 0]; P.yaw = 0; P.pitch = 0.05; P.air = 100;
  const lbl = document.getElementById('airLbl'); if (lbl) lbl.textContent = 'HEALTH';
  toast('<b class="warn">LAND</b><br><span>Something is coming across the plain. Find a boulder to take cover behind.</span>', 6);
}
function updateLandFight(dt) {
  if (!OHNO || !LANDFIGHT || !started) return;
  landT += dt;
  if (landT > 4 && landT - dt <= 4) { roar(28, 3, 0.35); CT.shake = 1; toast('<span>The ground is shaking…</span>', 4); }
}

function kaijuMeshes(meshes) {
  // One connected body: every limb starts inside the torso, so the joints always overlap while the limbs swing.
  const skin = [0.09, 0.15, 0.1], back = [0.05, 0.09, 0.06], dark = [0.035, 0.06, 0.045], horn = [0.82, 0.76, 0.58], gum = [0.45, 0.12, 0.1];
  const body = new Mesh();                          // origin on the ground between the feet, facing +z, 70 m tall
  body.tube([[0, 27, -6], [0, 33, -3], [0, 41, 1], [0, 48, 5], [0, 55, 10], [0, 59, 14]], [7, 9, 10, 9.5, 6.4, 4.4], 14, (t) => (t < 0.5 ? skin : back));   // pelvis, belly, chest, neck in one smooth piece
  body.ellipsoid([0, 30, -2], [8.8, 7.5, 10], skin, 16, 10);                                 // hips: fills out the base of the tail and the tops of the legs
  body.ellipsoid([0, 49, 3.5], [10, 10, 9.5], back, 16, 11);                                // shoulders and upper back
  body.ellipsoid([0, 40, 7.5], [6.5, 7.5, 5.5], [0.14, 0.21, 0.14], 14, 9);                       // a slightly paler belly that blends into the body
  const spines = new Mesh();                        // glowing dorsal plates, drawn separately so they can glow
  for (let k = 0; k < 11; k++) {
    const y = 56 - k * 2.5, z = 2 - k * 2.6 + (k > 6 ? -(k - 6) * 1.2 : 0), h = 7.5 - Math.abs(k - 3) * 0.55;
    spines.tube([[0, y - 1.5, z + 1.5], [0, y + h * 0.5, z - 0.8], [0, y + h, z - 2.6]], [1.9, 1.1, 0.05], 5, [1, 1, 1]);
  }
  const tail = new Mesh();                          // origin inside the hips
  tail.tube([[0, 0, 4], [0, -1, -6], [0, -3, -16], [0, -6, -27], [0, -8.5, -38], [0, -9, -48]], [7, 6.2, 4.8, 3.1, 1.5, 0.2], 10, skin);
  const head = new Mesh();                          // origin inside the top of the neck
  head.ellipsoid([0, 1.2, 4], [4.6, 3.9, 5.5], skin, 14, 10);                                // skull
  head.ellipsoid([0, 0.2, 9.5], [3.1, 2.4, 5], skin, 12, 9);                                 // snout
  head.ellipsoid([0, -1.7, 8], [3.2, 1.2, 6.5], dark, 12, 8);                                // lower jaw
  for (const s of [-1, 1]) {
    head.ellipsoid([s * 2.6, 3.6, 7.3], [1.3, 0.8, 1.7], back, 8, 6);                        // brow ridges over the eyes
    head.tube([[s * 3, 4.2, 1.5], [s * 5, 7.4, -1.2], [s * 4.4, 10, -3.8]], [1.2, 0.7, 0.05], 6, horn);   // swept-back horns
    for (let k = 0; k < 5; k++) {
      head.tube([[s * (1.2 + k * 0.1), -0.4, 12.5 - k * 1.8], [s * (1.2 + k * 0.1), -3.2, 12.7 - k * 1.8]], [0.5, 0.03], 4, horn);      // teeth, upper
      head.tube([[s * (1.3 + k * 0.1), -1.2, 12 - k * 1.8], [s * (1.3 + k * 0.1), 1.2, 12.1 - k * 1.8]], [0.4, 0.03], 4, horn);          // and lower
    }
  }
  head.ellipsoid([0, -0.9, 9.8], [2.5, 0.5, 4.6], gum, 10, 6);                               // the mouth: dark red inside the teeth
  const arm = new Mesh();                           // origin inside the shoulder
  arm.tube([[0, 2, 0], [0, -4, 1.5], [0, -9, 4.5], [0, -11, 10], [0, -10, 14]], [3.6, 2.9, 2.5, 2, 1.6], 9, skin);
  for (const s of [-1, 0, 1]) arm.tube([[s * 1, -10, 14], [s * 1.4, -11.4, 18]], [0.6, 0.03], 4, horn);
  const leg = new Mesh();                           // origin inside the hip
  leg.tube([[0, 3, 0], [0, -6, 1.5], [0, -14, 3], [0, -21, 1], [0, -25.5, 1.5]], [6.6, 5.8, 4.7, 3.5, 3.1], 10, skin);
  leg.ellipsoid([0, -26.5, 6.5], [4, 2, 7.5], dark, 12, 8);                                // foot
  for (const s of [-1, 0, 1]) leg.tube([[s * 2.1, -27, 13], [s * 2.4, -27.4, 17]], [0.8, 0.03], 4, horn);
  Object.assign(meshes, { kBody: body, kSpines: spines, kTail: tail, kHead: head, kArm: arm, kLeg: leg });
}

const KG_ARMS = 2;
const KAIJU = legend({
  land: true, name: KAIJU_NAME, title: KAIJU_NAME, line: 'It is coming for you. Shoot its glowing head. Hide behind the boulders from the beam, jump the shockwave.', win: KAIJU_NAME + ' falls', sub: 'The land is yours',
  home: { x: 0, z: -300 }, range: 1e9, max: 170,
  x: 0, y: -3, z: -130, yaw: Math.PI, phase: 0, tilt: 0, mode: 'walk', mt: 0, wait: 5, headPitch: 0, ring: null, beam: null, lift: 0, liftSide: 1,
  trigger: () => OHNO && LANDFIGHT && landT > 12,
  start() {
    Object.assign(this, { x: 0, y: LANDMAP ? 2.6 : -3, z: LANDMAP ? 330 : -120, yaw: Math.PI, phase: 0, tilt: 0, mode: 'walk', mt: 0, wait: 6, headPitch: 0, ring: null, beam: null, lift: 0 });
    TSU.state = 'idle'; TSU.amp = 0;                // the sea is quiet: this is the monster's day
  },
  at(lx, ly, lz) {                                  // a point on the monster in world coordinates (it tilts forward when it dies)
    const ct = Math.cos(this.tilt), st = Math.sin(this.tilt), y2 = ly * ct - lz * st, z2 = lz * ct + ly * st, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    return [this.x + c * lx + s * z2, this.y + y2, this.z - s * lx + c * z2];
  },
  legAngle(side) {
    if (this.mode === 'stomp' && side === this.liftSide) return 1.05 * this.lift - 0.12 * (1 - this.lift);
    const a = Math.sin(this.phase) * 0.55 * (this.mode === 'walk' ? 1 : 0.15);
    return side > 0 ? a : -a;
  },
  foot(side) { const a = this.legAngle(side); return this.at(side * 7, 28 - 27 * Math.cos(a), 27 * Math.sin(a) + 4); },
  hpt(lx, ly, lz) {
    lx *= 1.35; ly *= 1.35; lz *= 1.35;                                  // a point on the head: local to the neck joint, turned by the head pitch
    const cp = Math.cos(this.headPitch), sp = Math.sin(this.headPitch);
    return this.at(lx, 59 + cp * ly + sp * lz, 13 - sp * ly + cp * lz);
  },
  head() { return this.hpt(0, 1.5, 6); },
  mouth() { return this.hpt(0, -1, 14); },
  update(dt) {
    const hard = this.hp < 60, toP = [P.pos[0] - this.x, P.pos[2] - this.z], dist = Math.hypot(toP[0], toP[1]);
    this.mt += dt;
    // walk after the player; slow while it breathes, planted while it stomps
    const want = Math.atan2(toP[0], toP[1]), da = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)), turn = (hard ? 0.9 : 0.6) * dt;
    this.yaw += clamp(da, -turn, turn);
    const speed = this.mode === 'walk' ? (dist > 24 ? (hard ? 10 : 7) : 2.5) : this.mode === 'beam' ? 1.2 : 0;
    this.x += Math.sin(this.yaw) * speed * dt; this.z += Math.cos(this.yaw) * speed * dt;
    this.phase += speed * dt / 8;
    const g = Math.max(floorY(this.x, this.z), -3);
    this.y += (g - this.y) * (1 - Math.exp(-3 * dt));
    this.headPitch += (((this.mode === 'beam') ? -0.45 : 0) - this.headPitch) * (1 - Math.exp(-4 * dt));
    // crush what it walks through; the beam and stomps take the tall ones
    for (const b of W3D.buildings) if (b.state === 'ok' && b.h < 80 && Math.hypot(b.cx - this.x, b.cz - this.z) < 15 + Math.max(b.w, b.d) * 0.5) collapseBuilding(b);
    for (const s of [-1, 1]) {                       // a foot coming down on you
      const f = this.foot(s);
      if (near3(f, P.pos, 4.5) && f[1] < P.pos[1] + 6) damagePlayer(24, f, 'stun');
    }
    if ((this.wait -= dt) <= 0 && this.mode === 'walk') {
      const roll = Math.random();
      this.mode = dist > 30 && roll < 0.55 ? 'beam' : 'stomp'; this.mt = 0; this.wait = (hard ? 3 : 5) + Math.random() * 2;
      if (this.mode === 'stomp') { this.liftSide = Math.random() < 0.5 ? -1 : 1; this.lift = 0; this.slammed = false; }
      roar(this.mode === 'beam' ? 40 : 55, 1.6, 0.3);
    }
    if (this.mode === 'stomp') {
      this.lift = this.mt < 0.9 ? smooth(0, 0.9, this.mt) : Math.max(0, 1 - (this.mt - 0.9) * 6);
      if (this.mt >= 0.9 && !this.slammed) {
        this.slammed = true; const f = this.foot(this.liftSide);
        this.ring = { x: f[0], z: f[2], r: 0, hit: false }; CT.shake = 1.4; roar(30, 1.5, 0.4);
        spark([f[0], CITY.h + 2, f[2]], [0.6, 0.55, 0.5], 40);
        for (const b of W3D.buildings) if (b.state === 'ok' && b.h < 80 && Math.hypot(b.cx - f[0], b.cz - f[2]) < 22) collapseBuilding(b);
      }
      if (this.mt > 1.9) { this.mode = 'walk'; this.mt = 0; }
    }
    if (this.ring) {                                  // the shockwave runs along the streets: jump it, or be up on a roof
      const r = this.ring; r.r += 38 * dt;
      const d = Math.hypot(P.pos[0] - r.x, P.pos[2] - r.z), low = groundEye(P.pos[0], P.pos[1], P.pos[2]) < CITY.h + 2.5, airborne = P.pos[1] - groundEye(P.pos[0], P.pos[1], P.pos[2]) > 0.55;
      if (!r.hit && low && !airborne && Math.abs(d - r.r) < 3.2) { r.hit = true; damagePlayer(20, [r.x, P.pos[1], r.z], 'stun'); }
      if (r.r > 60) this.ring = null;
    }
    if (this.mode === 'beam') {
      if (this.mt < 1.4) { this.beam = null; }
      else {
        if (!this.beam) {                             // the beam rakes across the street from one side of you to the other
          const n = Math.hypot(toP[0], toP[1]) || 1, side = [-toP[1] / n, toP[0] / n];
          this.beam = { from: [P.pos[0] - side[0] * 26, P.pos[2] - side[1] * 26], side, k: 0, t0: this.mt, mid: [P.pos[0], P.pos[2]] };
        }
        const b = this.beam, u = clamp((this.mt - b.t0) / 2.6, 0, 1);
        b.tx = b.from[0] + b.side[0] * 52 * u; b.tz = b.from[1] + b.side[1] * 52 * u;
        const m = this.mouth(), ty = CITY.h + 1;
        for (let i = 0; i < 4; i++) spark([b.tx + (Math.random() - 0.5) * 3, ty + Math.random() * 3, b.tz + (Math.random() - 0.5) * 3], [1.0, 0.55, 0.12], 2);
        for (const bd of W3D.buildings) if (bd.state === 'ok' && Math.hypot(bd.cx - b.tx, bd.cz - b.tz) < Math.max(bd.w, bd.d) * 0.5 + 6) collapseBuilding(bd);
        const a = m, c = [b.tx, ty, b.tz], ab = V3.sub(c, a), t = clamp(V3.dot(V3.sub(P.pos, a), ab) / V3.dot(ab, ab), 0, 1), closest = V3.add(a, V3.scl(ab, t));
        let blocked = false;
        for (let i = 1; i <= 30 && !blocked; i++) { const q = V3.add(a, V3.scl(ab, i / 30)); blocked = solidBoxAt(q[0], q[2], q[1] - 0.4, q[1] + 0.4); }
        if (!blocked && V3.len(V3.sub(P.pos, closest)) < 3.2) damagePlayer(14, a, 'burn');
        if (u >= 1) { this.mode = 'walk'; this.mt = 0; this.beam = null; }
      }
    }
    CT.shake = Math.max(CT.shake, Math.min(0.5, 6 / Math.max(dist, 8)) * (speed > 3 ? Math.abs(Math.sin(this.phase * 2)) : 0.2));
  },
  hit(p) {
    const h = this.head();
    if (near3(p, h, 7.5)) { legendHurt(this, 3, p); return true; }
    if (near3(p, this.at(0, 46, 5), 8)) { legendHurt(this, 1.2, p); return true; }
    for (const s of [-1, 1]) {
      const f = this.foot(s), k = this.at(s * 7, 14, 2);
      if (near3(p, f, 5) || near3(p, k, 6)) { legendHurt(this, 0.6, p); return true; }
    }
    if (near3(p, this.at(0, 36, 0), 10)) { spark(p, [0.3, 0.4, 0.3], 4); Sound.tone(500, 0.06, 0.06); return true; }   // armoured belly: the spear glances off
    return false;
  },
  tip() {
    return this.mode === 'beam' && this.beam ? 'FIRE BEAM: get behind a building' : this.mode === 'beam' ? 'It is charging its breath: take cover' : this.mode === 'stomp' ? 'A STOMP: jump the shockwave, or climb a building' : 'Shoot the glowing head. Its legs and chest take a little too';
  },
  draw(inst, push) {
    if (this.state !== 'fight' && this.state !== 'dying') return;
    const yaw = this.yaw, pt = -this.tilt, bob = Math.sin(this.phase * 2) * 0.5, flash = this.flash > 0 ? [3, 1.6, 1.2] : [1, 1, 1];
    const root = [this.x, this.y + bob, this.z];
    push('kBody', inst(root, 1, yaw, pt, 0, 0, flash, 0, MAT.CREATURE, 0.05));
    push('kSpines', inst(root, 1, yaw, pt, 0, 0, [1.0, 0.42, 0.1], 0, MAT.RELIC, this.mode === 'beam' ? 2.4 : 1.1));
    push('kTail', inst(this.at(0, 34, -10), 1, yaw + Math.sin(this.phase * 0.5) * 0.35, pt, 0, 0, flash, 0, MAT.CREATURE, 0.05));
    push('kHead', inst(this.at(0, 59, 13), 1.35, yaw, this.headPitch + pt, 0, 0, flash, 0, MAT.CREATURE, 0.05));
    for (const s of [-1, 1]) {
      push('kLeg', inst(this.at(s * 7, 28, 0), 1, yaw, this.legAngle(s) + pt, 0, 0, flash, 0, MAT.CREATURE, 0.05));
      push('kArm', inst(this.at(s * 10, 50, 3), 1, yaw, -this.legAngle(s) * 0.8 + pt, 0, 0, flash, 0, MAT.CREATURE, 0.05));
      push('orb', inst(this.hpt(s * 2.6, 3.6, 7.6), 1.15, 0, 0, 0, 0, this.mode === 'beam' ? [1.0, 0.7, 0.1] : [1.0, 0.1, 0.05], 0, MAT.RELIC, 2.8));
    }
    if (this.mode === 'beam') {
      const m = this.mouth();
      push('orb', inst(m, this.beam ? 2.2 : 0.8 + this.mt * 1.6, 0, 0, 0, 0, [1.0, 0.55, 0.1], 0, MAT.RELIC, 2.8));
      if (this.beam) {
        const c = [this.beam.tx, CITY.h + 1, this.beam.tz], ab = V3.sub(c, m);
        for (let i = 0; i <= 26; i++) push('orb', inst(V3.add(m, V3.scl(ab, i / 26)), 1.6 - i * 0.02 + Math.sin(i * 2 + simTime * 30) * 0.2, 0, 0, 0, 0, [1.0, 0.7 - i * 0.012, 0.15], 0, MAT.RELIC, 2.6));
      }
    }
    if (this.ring) for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2;
      push('orb', inst([this.ring.x + Math.cos(a) * this.ring.r, CITY.h + 0.6, this.ring.z + Math.sin(a) * this.ring.r], 1.4, 0, 0, 0, 0, [0.9, 0.85, 0.7], 0, MAT.RELIC, 1.3));
    }
  },
  dying(dt) {                                        // it topples forward onto the city
    this.tilt = Math.min(1.5, Math.pow(this.t / 4.5, 2) * 1.5);
    this.mode = 'walk'; this.ring = null; this.beam = null;
    if (Math.random() < dt * 20) spark(this.at(0, 40 + Math.random() * 20, Math.random() * 10), [1.0, 0.5, 0.15], 8);
    if (this.t > 4.4 && !this.crashed) {
      this.crashed = true; CT.shake = 2; roar(24, 3.5, 0.5);
      for (const b of W3D.buildings) if (b.state === 'ok' && Math.hypot(b.cx - this.x, b.cz - this.z) < 60 && b.h < 120) collapseBuilding(b);
    }
  },
});
