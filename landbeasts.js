// Garuda (a giant bird that dives), Medusa (a gaze you must not meet) and Tarasque (an armoured beast that rolls up into a wrecking ball).
// Each has its own model, lair, awakening and way to be beaten. Built on the same engine as landbosses.js; loaded after landmodels.js.
'use strict';

const lookingAt = (pt) => { const dx = pt[0] - P.pos[0], dz = pt[2] - P.pos[2], d = Math.hypot(dx, dz) || 1; return (Math.sin(P.yaw) * dx + Math.cos(P.yaw) * dz) / d > 0.3; };

// ================================================================ GARUDA
// the king of birds, perched on a storm-struck spire; origin on the ground between the feet, facing +z
LAND_BOSSES.garuda = {
  intro: 'The king of birds. It dives, throws feathers and beats up gales. When it crashes to the ground, shoot its head.',
  ground: (gr) => [lerp(0.4, 0.34, gr), lerp(0.4, 0.38, gr), lerp(0.46, 0.42, gr)], boulder: [0.5, 0.5, 0.56], rocks: 30, pillars: 8,
  meshes(m) {
    const D = DETAIL; DETAIL = 1;
    const crim = [0.1, 0.022, 0.02], crimL = [0.19, 0.045, 0.035], gold = [0.62, 0.4, 0.06], goldD = [0.34, 0.2, 0.04], dark = [0.05, 0.03, 0.03], beak = [0.9, 0.7, 0.2];
    const body = new Mesh();
    lmLimb(body, [[0, 19, -14], [0, 21, -6], [0, 23, 3], [0, 26.5, 10]], [4.8, 8, 9, 6.6], lmPale(crim, gold, 0.55), 20);
    lmBlob(body, [0, 21.5, 5], [8.6, 8.4, 8], lmPale(crim, gold, 0.9), 3, 0.1);
    lmBlob(body, [0, 22.5, -4], [7.4, 7, 9], crim, 4, 0.1);
    lmLimb(body, [[0, 25, 8], [0, 29, 12], [0, 31.4, 14.6]], [6.2, 5, 4.4], crimL, 14);
    for (const s of [-1, 1]) { lmBlob(body, [s * 5.2, 17.5, -3], [4.4, 5.8, 5.4], crim, 8 + s, 0.12); lmBlob(body, [s * 6.4, 25, 3], [3.6, 3.8, 4.4], crimL, 10 + s, 0.1); }   // thighs and shoulder sockets
    for (let row = 0; row < 4; row++) for (let i = -3; i <= 3; i++) body.fin([[i * 2.4 - 1.5, 25 - row * 2.8, 11 - row * 1.4 + Math.abs(i) * 0.3], [i * 2.5, 20.5 - row * 3, 12.6 - row * 1.5 + Math.abs(i) * 0.3], [i * 2.4 + 1.5, 25 - row * 2.8, 11 - row * 1.4 + Math.abs(i) * 0.3]], row % 2 ? goldD : gold);   // gold breast feathers
    lmFinRow(body, lmSpline([[0, 24.8, -10], [0, 26.6, -2], [0, 28, 6], [0, 31, 12]], 14), 1, () => 2.6, 1, goldD, 0.9);                            // a ridge of dark feathers along the back
    const head = new Mesh();                                    // origin at the top of the neck
    lmBlob(head, [0, 1, 3.2], [3.8, 3.6, 4.6], crimL, 12, 0.07);
    lmLimb(head, [[0, 0.6, 6.4], [0, 0.2, 10], [0, -3.4, 13.4]], [2.8, 2.1, 0.15], beak, 12);                                                       // hooked upper beak
    lmLimb(head, [[0, -1.5, 6], [0, -1.9, 9.6], [0, -1.7, 12]], [1.7, 1.2, 0.3], goldD, 10);
    lmSpike(head, [0, -1.8, 12], [0, 1, 0.1], 2.4, 0.5, beak, 4);
    for (const s of [-1, 1]) {
      lmBlob(head, [s * 2.4, 3, 5.2], [1.9, 1, 2.6], dark, 20 + s, 0.05, 2, 12, 8);                                                                  // heavy brows
      head.fin([[s * 3.2, 0, 1.8], [s * 7, -2.4, -0.4], [s * 3.4, -2.6, 2.8]], goldD);                                                              // cheek feathers
    }
    for (let i = 0; i < 9; i++) { const a = (i - 4) / 4, c = i % 2 ? gold : crimL; head.fin([[a * 2.6 - 1, 4, 1.6], [a * 5.5, 10 - Math.abs(a) * 3, -7 - Math.abs(a) * 1.6], [a * 2.6 + 1, 4, 1.6]], c); }   // a crest swept back like a crown
    const wing = (sg) => {
      const w = new Mesh(), arm = [[0, 0, 0], [9, 3, -1], [19, 2.5, -3], [30, -0.5, -4], [37, -3, -6]].map(([x, y, z]) => [x * sg, y, z]), sp = lmSpline(arm, 24);
      lmLimb(w, arm, [5.4, 4.4, 3.2, 2.2, 1.2], crim, 12, 20);
      for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 15; i++) {
        const t = 0.1 + i / 14 * 0.9, q = sp[Math.floor(t * 23)], len = (layer ? 14 : 24) + (i > 10 ? (i - 10) * 3.2 : 0), out = (i > 10 ? (i - 10) * 2.6 : 0) * sg, col = lmMix(crim, layer ? gold : dark, layer ? 0.7 : 0.25 + i / 14 * 0.5), y = q[1] - layer * 0.5;
        w.fin([[q[0] - 1.6 * sg, y, q[2]], [q[0] + out, y - 1.5, q[2] - len], [q[0] + 1.6 * sg, y, q[2]]], col);
      }
      for (let k = 0; k < 6; k++) { const q = sp[3 + k * 3]; w.fin([[q[0] - 1.4, q[1] + 0.4, q[2] + 1], [q[0], q[1] + 0.2, q[2] - 7 - k * 0.4], [q[0] + 1.4, q[1] + 0.4, q[2] + 1]], gold); }     // gold coverts on the arm
      return w;
    };
    const leg = new Mesh();                                    // hangs from the hip
    lmLimb(leg, [[0, 3, 0], [0, -4, 1.6], [0, -10, -1], [0, -15, 1.4]], [3.8, 2.8, 1.9, 1.7], lmPale(goldD, gold, 0.5), 12);
    lmBlob(leg, [0, -15.8, 2.6], [2.3, 1.1, 3], goldD, 31, 0.05, 2, 12, 8);
    for (const x of [-1.8, 0, 1.8]) lmSpike(leg, [x, -16, 3.4], [0, -0.55, 1], 6.4, 0.85, dark, 5);
    lmSpike(leg, [0, -16, 0.4], [0, -0.5, -1], 4.8, 0.8, dark, 5);
    const tail = new Mesh();                                   // a fan of long feathers, pointing back
    for (let i = 0; i < 9; i++) { const a = (i - 4) / 4; tail.fin([[a * 1.6 - 1.4, 0, 0], [a * 11, -1 + Math.abs(a) * 1.4, -26 + Math.abs(a) * 6], [a * 1.6 + 1.4, 0, 0]], i % 2 ? goldD : crimL); }
    Object.assign(m, { gaBody: body, gaHead: head, gaWingR: wing(1), gaWingL: wing(-1), gaLeg: leg, gaTail: tail });
    DETAIL = D;
  },
  lair(m) {                                                    // a spire of storm-black rock with a nest of bones and branches on top
    const D = DETAIL; DETAIL = 1;
    const rnd = mulberry(911), spire = new Mesh(), ruin = new Mesh();
    const prof = [[-6, 60], [20, 44], [50, 30], [80, 20], [98, 24]];
    lmLathe(spire, prof.map(([y]) => [0, y, 0]), prof.map(([, r]) => r), (t) => lmMix([0.22, 0.22, 0.26], [0.1, 0.1, 0.13], t), 22);
    for (let i = 0; i < 46; i++) { const hh = rnd() * 92, a = rnd() * 6.28, r = lmConeR(prof, hh) * 0.98, s = 4 + rnd() * 6; lmBlob(spire, [Math.cos(a) * r, hh, Math.sin(a) * r], [s, s * 1.3, s], lmMix([0.26, 0.26, 0.3], [0.12, 0.12, 0.15], hh / 92), i, 0.3, 2, 10, 8); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; lmSpike(spire, [Math.cos(a) * 6, 94, Math.sin(a) * 6], [Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5], 22 + rnd() * 16, 4, [0.12, 0.12, 0.15], 6); }
    for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = 6 + rnd() * 16; lmLimb(spire, [[Math.cos(a) * r, 96, Math.sin(a) * r], [Math.cos(a + 0.4) * (r + 4), 101 + rnd() * 3, Math.sin(a + 0.4) * (r + 4)], [Math.cos(a + 0.9) * r, 98 + rnd() * 2, Math.sin(a + 0.9) * r]], [0.8, 0.8, 0.5], [0.4, 0.28, 0.15], 5, 8); }   // the nest
    for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, r = 4 + rnd() * 14; lmBlob(spire, [Math.cos(a) * r, 99 + rnd() * 2, Math.sin(a) * r], [2, 1.5, 2.6], [0.8, 0.76, 0.62], 60 + i, 0.1, 2, 8, 6); }                              // bones in it
    m.garudaLair = spire;
    for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, r = 20 + rnd() * 70, s = 4 + rnd() * 8; lmBlob(ruin, [Math.cos(a) * r, s * 0.4, Math.sin(a) * r], [s, s * 0.7, s], [0.2, 0.2, 0.24], 900 + i, 0.3, 2, 10, 8); }
    m.garudaRuin = ruin;
    DETAIL = D;
  },
  lairMeshes: [['garudaLair', 0, MAT.ROCK]], lairR: 80, lairH: 50, lairSolids: (h, y) => lmSolidsStack(h, y, [52, 40, 30, 22, 16], [18, 38, 58, 78, 98]),
  lairFx(L, inst, push, h, y) {                                 // lightning keeps hitting the spire while it sleeps
    if (L.state !== 'waiting') return;
    const ph = (simTime * 0.33) % 1; if (ph < 0.07) fxBolt(inst, push, [h.x + Math.sin(simTime * 40) * 12, y + 220, h.z], [h.x, y + 100, h.z], [0.75, 0.8, 1.0], Math.floor(simTime * 0.33), 2);
  },
};
const GARUDA = landBoss({
  id: 'garuda', name: 'Garuda', title: 'GARUDA', line: 'The king of birds. It dives and throws feathers. When it crashes to the ground, shoot its head.', win: 'Garuda falls', sub: 'The sky is quiet', max: 170, k: 1.25, status: 'stun',
  alt: 0, fold: 1, orbit: 0, diveFrom: null, diveTo: null, hurtDive: false,
  start() { this.reset(); this.mode = 'hover'; this.wait = 2.5; this.alt = 0; this.fold = 1; this.orbit = Math.random() * 6; this.hurtDive = false; },
  restSink: 98, emergeTime: 6,
  restPose() { this.fold = 1; },
  onEmerge(u, dt) {                                            // wakes on the spire, spreads its wings with a scream, and drops off it in a long dive
    this.fold = u < 0.12 ? 1 : Math.max(0, 1 - (u - 0.12) * 5); this.tilt = Math.sin(u * Math.PI) * 0.7;
    const w = Math.atan2(P.pos[0] - this.x, P.pos[2] - this.z); LB.turn(this, w, 3, dt);
    if (u > 0.1 && Math.random() < dt * 12) LB.burst(this.x, this.y + 6, this.z, [0.9, 0.7, 0.3], 2, 30);
  },
  update(dt) {
    const [dx, dz, dist] = this.toPlayer(), want = Math.atan2(dx, dz), hard = this.hp < 60, g = Math.max(floorY(this.x, this.z), -3);
    this.mt += dt; this.stun = Math.max(0, this.stun - dt); this.fold = 0;
    let tgtAlt = 46, speed = 0;
    if (this.mode === 'hover') {                               // circle you at a distance, high up
      this.orbit += dt * 0.42; const gx = P.pos[0] + Math.cos(this.orbit) * 95, gz = P.pos[2] + Math.sin(this.orbit) * 95, gd = Math.hypot(gx - this.x, gz - this.z);
      LB.turn(this, want, 2.2, dt); speed = Math.min(30, gd * 0.8); LB.move(this, speed, dt, Math.atan2(gx - this.x, gz - this.z)); this.tilt = lerp(this.tilt, 0, 0.1);
      if ((this.wait -= dt) <= 0) { const r = Math.random(); this.mode = r < 0.4 ? 'feathers' : r < 0.6 ? 'gust' : 'dive'; this.mt = 0; roar(r < 0.6 ? 90 : 120, 1.2, 0.3); }
    } else if (this.mode === 'feathers') {                     // rears back and flings a fan of feathers
      LB.turn(this, want, 3, dt); this.tilt = -0.35; tgtAlt = 52;
      if (this.mt > 0.9 && !this.shot) { this.shot = true; const from = this.at(0, 30, 16); for (let i = -2; i <= 2; i++) shoot(this, from, V3.add(P.pos, [i * 11, i * 2, i * -4]), 36, 11, [1.0, 0.7, 0.2]); roar(100, 0.8, 0.25); }
      if (this.mt > 1.8) { this.mode = 'hover'; this.mt = 0; this.shot = false; this.tilt = 0; this.wait = hard ? 1.6 : 2.6; }
    } else if (this.mode === 'gust') {                         // beats its wings so hard a wave of wind runs along the ground
      LB.turn(this, want, 2, dt); tgtAlt = 64;
      if (this.mt > 1.1 && !this.shot) { this.shot = true; LB.ring(this, this.x, this.z, 46, 120, 10, 'slow', [0.8, 0.85, 1.0]); CT.shake = 1; roar(40, 1.4, 0.4); if (dist < 140) P.vel = V3.add(P.vel, V3.scl(V3.norm([-dx, 0.15 * dist, -dz]), 16)); LB.burst(this.x, g + 4, this.z, [0.7, 0.7, 0.75], 30, 80); }
      if (this.mt > 2.1) { this.mode = 'hover'; this.mt = 0; this.shot = false; this.wait = hard ? 1.4 : 2.4; }
    } else if (this.mode === 'dive') {                         // climbs, locks on, and drops on you like a stone
      if (this.mt < 1.3) { LB.turn(this, want, 3.5, dt); tgtAlt = 92; this.tilt = lerp(this.tilt, -0.4, 0.1); this.diveFrom = null; }
      else {
        if (!this.diveFrom) { this.diveFrom = [this.x, this.y, this.z]; this.diveTo = [P.pos[0], g, P.pos[2]]; this.yaw = Math.atan2(P.pos[0] - this.x, P.pos[2] - this.z); this.hurtDive = false; roar(130, 1.0, 0.4); }
        const u = Math.min(1, (this.mt - 1.3) / 0.85), e = u * u * (0.4 + 0.6 * u); this.x = lerp(this.diveFrom[0], this.diveTo[0], e); this.z = lerp(this.diveFrom[2], this.diveTo[2], e); this.y = lerp(this.diveFrom[1], this.diveTo[1] + 1, e); this.tilt = 1.15; speed = 90;
        if (!this.hurtDive && dist < 15 && Math.abs(P.pos[1] - this.y) < 22 && damagePlayer(26, this.at(0, 20, 8), 'stun')) { this.hurtDive = true; P.vel = V3.add(P.vel, V3.scl(V3.norm([dx, 0.4 * dist, dz]), 14)); }
        if (u >= 1) { this.mode = 'land'; this.mt = 0; this.stun = 3.8; this.tilt = 0.25; this.alt = 0; LB.ring(this, this.x, this.z, 38, 80, 16, 'stun', [0.9, 0.8, 0.6]); CT.shake = 1.8; roar(25, 1.8, 0.5); spark([this.x, this.y + 2, this.z], [0.8, 0.75, 0.6], 40); const bd = LB.boulderHit(this.x, this.z, 26); if (bd) LB.crush(bd); toast('<span class="gold">It crashed down: shoot its head!</span>', 2.5); }
      }
    } else if (this.mode === 'land') {                         // dazed on the ground, wings dragging
      this.fold = 0.5; this.tilt = lerp(this.tilt, 0.12, 0.1); tgtAlt = 0; if (this.mt > 3.8) { this.mode = 'hover'; this.mt = 0; this.wait = hard ? 1.2 : 2; this.tilt = 0; }
    }
    if (this.mode !== 'dive' || this.mt < 1.3) { this.alt += (tgtAlt - this.alt) * (1 - Math.exp(-2.4 * dt)); this.y = g + this.alt; }
    this.phase += dt * (this.mode === 'land' ? 1 : 5);
    LB.tick(this, dt); CT.shake = Math.max(CT.shake, Math.min(0.4, 9 / Math.max(dist, 10)) * (this.mode === 'dive' ? 1.2 : 0.15));
  },
  hit(p) {
    const m = this.mode === 'land' ? 3 : 1;
    if (near3(p, this.at(0, 33, 18), 8)) { legendHurt(this, 2.8 * m, p); return true; }
    if (near3(p, this.at(0, 22, 2), 14)) { legendHurt(this, 0.5 * m, p); return true; }
    for (const s of [-1, 1]) if (near3(p, this.at(s * 24, 26, -3), 14)) { legendHurt(this, 0.25 * m, p); return true; }
    return false;
  },
  tip() { return this.mode === 'land' ? 'IT CRASHED: shoot its head now!' : this.mode === 'dive' ? (this.mt < 1.3 ? 'It is climbing to dive on you: be ready to move' : 'DODGE') : this.mode === 'gust' ? 'Gale: jump the wave' : this.mode === 'feathers' ? 'Feathers incoming' : 'Make it dive and miss: it crashes and is helpless'; },
  draw(inst, push) {
    const k = this.k, flash = this.flashTint(), yaw = this.yaw, pt = -this.tilt, root = [this.x, this.y, this.z], dying = this.state === 'dying';
    const flapAmp = this.mode === 'gust' ? 0.9 : this.mode === 'land' ? 0.12 : this.mode === 'dive' && this.mt > 1.3 ? 0.05 : 0.5;
    let fl = (this.fold > 0 ? 0 : Math.sin(simTime * (this.mode === 'gust' ? 8 : 4.6)) * flapAmp + (this.mode === 'dive' && this.mt > 1.3 ? 0.9 : this.mode === 'land' ? -0.45 : 0.1));
    fl = lerp(fl, -1.45, this.fold);
    if (dying) fl = -0.6 + Math.sin(simTime * 12) * 0.1;
    push('gaBody', inst(root, k, yaw, pt, this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
    push('gaHead', inst(this.at(0, 31.4, 14.6), k, yaw, this.headPitch + pt + (this.mode === 'feathers' ? -0.4 : this.mode === 'dive' ? 0.3 : 0), this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
    push('gaWingR', inst(this.at(6.4, 26, 3), k, yaw, pt, fl + this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
    push('gaWingL', inst(this.at(-6.4, 26, 3), k, yaw, pt, -fl + this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
    push('gaTail', inst(this.at(0, 20, -14), k, yaw, pt + 0.2 + Math.sin(simTime * 2) * 0.05, this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
    const tuck = this.mode === 'land' || this.fold > 0.5 ? 0 : this.mode === 'dive' && this.mt > 1.3 ? 0.8 : -0.9;
    for (const s of [-1, 1]) push('gaLeg', inst(this.at(s * 5.4, 18, -3), k, yaw, tuck + pt, this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
    for (const s of [-1, 1]) push('orb', inst(this.at(s * 2.6, 33.6, 19.5), 1.25 * k, 0, 0, 0, 0, this.mode === 'dive' ? [1.0, 0.95, 0.5] : [1.0, 0.55, 0.05], 0, MAT.RELIC, 3.2));
    LB.drawFx(this, inst, push);
  },
  dying(dt) { this.mode = 'land'; this.alt = Math.max(0, this.alt - dt * 40); this.tilt = Math.min(1.2, this.tilt + dt * 0.5); this.roll = Math.min(1.4, Math.pow(this.t / 3.5, 2) * 1.4); this.rings = []; this.y = Math.max(floorY(this.x, this.z), -3) + this.alt; if (Math.random() < dt * 16) spark(this.at(0, 22, 0), [1.0, 0.7, 0.2], 6); },
  ambientFx(dt, r, p) { if (r() < dt * 6) { const w = this.at((r() - 0.5) * 50, 22 + r() * 8, -4 - r() * 8); p(w[0], w[1], w[2], [1.0, 0.75, 0.25]); } },
});

// ================================================================ MEDUSA
// a woman's body on a serpent's coils, with snakes for hair; origin on the ground at the middle of the coils, facing +z
LAND_BOSSES.medusa = {
  intro: 'Medusa. Her gaze turns you to stone: when her eyes glow, look away or get behind rock. Then shoot her face.',
  ground: (gr) => [lerp(0.5, 0.42, gr), lerp(0.52, 0.5, gr), lerp(0.4, 0.3, gr)], boulder: [0.55, 0.58, 0.5], rocks: 34, stones: 14,
  meshes(m) {
    const D = DETAIL; DETAIL = 1;
    const scale = [0.03, 0.1, 0.05], scaleL = [0.09, 0.2, 0.09], skin = [0.2, 0.28, 0.19], skinD = [0.12, 0.18, 0.12], dark = [0.03, 0.06, 0.04], bone = [0.9, 0.88, 0.76], rnd = mulberry(131);
    const coil = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * 6.28 * 1.9 + 0.4; coil.push([Math.sin(a) * lerp(19, 7, t), lerp(5.8, 17, t), Math.cos(a) * lerp(19, 7, t) - 4]); }
    const body = new Mesh();
    lmLimb(body, coil, [6.8, 6.8, 6.4, 6, 5.8, 5.6, 5.4, 5.2, 5.2, 5.2, 5.2, 5.4, 5.6, 5.8, 6], lmPale(scale, scaleL, 0.4), 16, 60);       // the coils
    for (let i = 0; i < 14; i++) { const q = coil[i]; lmBlob(body, [q[0], q[1] - 1.6, q[2]], [5, 4, 5], scaleL, 40 + i, 0.2, 2.6, 10, 8); }          // pale belly plates under the coils
    lmLimb(body, [[0, 15, -3], [0, 21, -1], [0, 28, 1], [0, 35, 2.4]], [7, 6, 5.6, 6.8], skin, 14);                                                   // waist to chest
    lmBlob(body, [0, 36.5, 3], [8.6, 5.6, 6.2], skin, 7, 0.06);                                                                                       // chest
    for (const s of [-1, 1]) { lmBlob(body, [s * 5, 37.5, 5.6], [3.4, 3.2, 3], skin, 8 + s, 0.05); lmBlob(body, [s * 9.4, 38.6, 2.4], [3.4, 3, 3.4], skinD, 10 + s, 0.08); }
    lmLimb(body, [[0, 38, 3], [0, 42, 3.6], [0, 44.4, 4.4]], [3.4, 2.8, 2.6], skin, 12);                                                              // neck
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, r = 5 + (i % 2); body.fin([[Math.cos(a) * r, 36, Math.sin(a) * r * 0.7 + 1], [Math.cos(a) * (r + 3), 28 + (i % 3) * 2, Math.sin(a) * (r + 3) * 0.7 - 1], [Math.cos(a + 0.5) * r, 36, Math.sin(a + 0.5) * r * 0.7 + 1]], scaleL); }   // scaled skirt over the waist
    const arm = new Mesh();
    lmBlob(arm, [0, 0, 0], [3.6, 3.4, 3.6], skinD, 31, 0.06);
    lmLimb(arm, [[0, 0, 0], [0, -7, 1.2], [0, -13, 3.6]], [3, 2.6, 2], skin, 12, 14); lmLimb(arm, [[0, -13, 3.6], [0, -17, 8], [0, -17, 12]], [2, 1.8, 1.5], skin, 10, 14);
    lmBlob(arm, [0, -17, 13], [1.8, 1.5, 2.2], skinD, 33, 0.05, 2.6, 10, 8);
    for (const x of [-1.1, 0, 1.1]) lmSpike(arm, [x, -17.4, 14.4], [0, -0.3, 1], 3.4, 0.4, bone, 5);
    const head = new Mesh();                                    // origin at the base of the neck
    lmBlob(head, [0, 3.4, 1.2], [3.4, 4, 3.6], skin, 12, 0.04);
    lmBlob(head, [0, 1.2, 3.4], [2.6, 2.2, 2.4], skin, 13, 0.04);
    lmBlob(head, [0, -0.2, 3.9], [2.3, 1, 1.6], dark, 14, 0.04, 2, 10, 8);                                                                              // open mouth
    for (const s of [-1, 1]) { lmSpike(head, [s * 0.9, 0.1, 5], [0, -1, 0.3], 2.6, 0.38, bone, 5); lmBlob(head, [s * 1.6, 4.4, 3.8], [1.3, 0.7, 1.3], dark, 20 + s, 0.04, 2, 10, 6); }
    lmLimb(head, [[0, -0.2, 5], [0, -0.4, 7.4], [-0.5, -0.6, 9]], [0.4, 0.3, 0.05], [0.7, 0.1, 0.1], 5, 8); lmLimb(head, [[0, -0.2, 5], [0, -0.4, 7.4], [0.5, -0.6, 9]], [0.4, 0.3, 0.05], [0.7, 0.1, 0.1], 5, 8);   // forked tongue
    const hair = new Mesh();                                    // 16 snakes, each ending in a fanged head
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.28, r = 2.6, c = Math.cos(a), s = Math.sin(a), len = 9 + rnd() * 8, w = (rnd() - 0.5) * 6;
      const pts = [[c * r, 6.4 + s * 0.4, s * r * 0.6 + 1], [c * (r + 3) + w * 0.3, 9.4 + s * 1.2, s * 3 - 1 - len * 0.1], [c * (r + 6) + w, 7 + len * 0.7, s * 4 - 3 - len * 0.2], [c * (r + 8) - w * 0.4, 11 + len * 0.9, s * 5 - 3.5 - len * 0.35]];
      lmLimb(hair, pts, [1.5, 1.2, 1, 0.8], lmMix(scale, scaleL, rnd()), 6, 14);
      const hd = pts[3]; lmBlob(hair, [hd[0], hd[1] + 0.6, hd[2] + 0.4], [1.1, 0.9, 1.6], scaleL, 60 + i, 0.05, 2, 8, 6);
      for (const sx of [-0.4, 0.4]) lmSpike(hair, [hd[0] + sx, hd[1] + 0.2, hd[2] + 1.6], [0, -1, 0.5], 1.5, 0.2, bone, 4);
    }
    const tail = new Mesh();                                    // the end of the tail trails out behind
    lmLimb(tail, [[0, 5.8, -10], [3, 4.4, -22], [-4, 3, -34], [3, 2.2, -45], [0, 2, -54]], [5.6, 4.6, 3.4, 2, 0.3], lmPale(scale, scaleL, 0.4), 12, 24);
    for (let k = 0; k < 5; k++) lmSpike(tail, [0, 3 + (4 - k) * 0.2, -46 - k * 1.4], [(k - 2) * 0.5, 0.6, -1], 4, 0.6, bone, 4);
    Object.assign(m, { mdBody: body, mdArm: arm, mdHead: head, mdHair: hair, mdTail: tail });
    DETAIL = D;
  },
  lair(m) {                                                    // a ruined temple on a stepped platform, ringed with people turned to stone
    const D = DETAIL; DETAIL = 1;
    const rnd = mulberry(912), temple = new Mesh(), ruin = new Mesh(), stone = [0.62, 0.62, 0.56], stoneD = [0.42, 0.42, 0.38];
    for (let s = 0; s < 3; s++) { const h = 6 + s * 5, half = 88 - s * 9; temple.box([0, h / 2 - 1, 0], [half, 0, 0], [0, h / 2 + 1, 0], [0, 0, half], lmMix(stone, stoneD, s / 3)); }   // three wide steps
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * 6.28, x = Math.cos(a) * 62, z = Math.sin(a) * 62, h = 54 + (i % 3) * 6 - (i % 5 === 0 ? 24 : 0);
      lmLimb(temple, [[x, 15, z], [x, 15 + h * 0.5, z], [x, 15 + h, z]], [5.4, 4.8, 5.2], lmMix(stone, stoneD, (i % 4) / 4), 12, 12);
      temple.box([x, 15 + h + 1.5, z], [7, 0, 0], [0, 2, 0], [0, 0, 7], stone);                                                                             // capital
      lmBlob(temple, [x, 17.5, z], [7.4, 3, 7.4], stoneD, 70 + i, 0.05, 2, 12, 6);                                                                           // base
      if (i % 2 === 0 && i % 5 !== 0) { const b = [Math.cos(a + 0.45) * 62, 0, Math.sin(a + 0.45) * 62]; temple.box([(x + b[0]) / 2, 15 + h + 6, (z + b[2]) / 2], [Math.abs(x - b[0]) / 2 + 3, 0, 0], [0, 3, 0], [0, 0, Math.abs(z - b[2]) / 2 + 3], stoneD); }   // broken lintels
    }
    for (let i = 0; i < 16; i++) {                                                                                                                        // statues of the people who looked
      const a = rnd() * 6.28, r = 78 + rnd() * 70, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 11 + rnd() * 3, lean = (rnd() - 0.5) * 0.4;
      lmLimb(temple, [[x, 0, z], [x + lean * 4, h * 0.5, z], [x + lean * 8, h * 0.8, z]], [2.6, 2.4, 2.8], stone, 8, 8);
      lmBlob(temple, [x + lean * 9, h + 1.4, z], [1.7, 1.9, 1.7], stone, 80 + i, 0.05, 2, 10, 8);
      lmLimb(temple, [[x + lean * 8, h * 0.8, z], [x + 3 + lean * 8, h + 3, z + (rnd() - 0.5) * 3]], [1, 0.7], stone, 6, 6);
      temple.box([x, 0.4, z], [3.4, 0, 0], [0, 0.8, 0], [0, 0, 3.4], stoneD);
    }
    m.medusaLair = temple;
    for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = 10 + rnd() * 100, s = 3 + rnd() * 8; lmBlob(ruin, [Math.cos(a) * r, s * 0.3, Math.sin(a) * r], [s, s * 0.6, s], stone, 920 + i, 0.3, 2, 10, 8); }
    for (let i = 0; i < 8; i++) { const a = rnd() * 6.28, r = 40 + rnd() * 50; lmLimb(ruin, [[Math.cos(a) * r, 3, Math.sin(a) * r], [Math.cos(a) * r + 14, 4, Math.sin(a) * r + 6], [Math.cos(a) * r + 32, 4, Math.sin(a) * r + 10]], [5, 5, 5], stone, 10, 8); }   // fallen columns
    m.medusaRuin = ruin;
    DETAIL = D;
  },
  lairMeshes: [['medusaLair', 0, MAT.ROCK]], lairR: 105, lairH: 40, ruin: true,
  lairSolids: (h, y) => [[h.x - 88, h.z - 88, h.x + 88, h.z + 88, y - 1, y + 5], [h.x - 70, h.z - 70, h.x + 70, h.z + 70, y - 1, y + 11], [h.x - 52, h.z - 52, h.x + 52, h.z + 52, y - 1, y + 16]]
    .concat(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.28, x = h.x + Math.cos(a) * 62, z = h.z + Math.sin(a) * 62; return [x - 5, z - 5, x + 5, z + 5, y - 1, y + 70]; })),
};
const MEDUSA = landBoss({
  id: 'medusa', name: 'Medusa', title: 'MEDUSA', line: 'Her gaze turns you to stone. Look away or hide when her eyes glow, then shoot her face.', win: 'Medusa falls', sub: 'The statues crumble', max: 190, k: 1.25, status: 'stun',
  lock: null, dazed: 0, gazeHit: false,
  start() { this.reset(); this.mode = 'slither'; this.wait = 3.5; this.dazed = 0; this.lock = null; },
  restSink: -70, emergeTime: 7,
  onEmerge(u, dt) {                                            // the temple cracks, columns fall, and she coils up out of the floor
    if (u > 0.25) LB.hideLair(this);
    if (u > 0.2 && Math.random() < dt * 25) LB.burst(this.home.x + (Math.random() - 0.5) * 100, floorY(this.home.x, this.home.z) + 20, this.home.z + (Math.random() - 0.5) * 100, [0.65, 0.65, 0.58], 3, 40);
    this.phase += dt * 2;
  },
  eye() { return this.at(0, 47.6, 8.4); },
  update(dt) {
    const [dx, dz, dist] = this.toPlayer(), want = Math.atan2(dx, dz), hard = this.hp < 70;
    this.mt += dt; this.dazed = Math.max(0, this.dazed - dt);
    let speed = 0;
    if (this.mode === 'slither') {                             // keeps its distance, sliding round you
      LB.turn(this, want, 1.3, dt); speed = dist > 120 ? 16 : dist < 55 ? -8 : 5; LB.move(this, speed, dt);
      if ((this.wait -= dt) <= 0) { const r = Math.random(); this.mode = r < 0.42 ? 'gaze' : r < 0.7 ? 'spit' : 'slam'; this.mt = 0; this.shot = false; this.gazeHit = false; roar(this.mode === 'gaze' ? 160 : 60, 1.3, 0.3); }
    } else if (this.mode === 'gaze') {                         // the eyes light up and lock on: when they flash, anyone looking at her is stone
      LB.turn(this, want, 2.2, dt);
      if (this.mt > 2.4 && !this.shot) {
        this.shot = true; const eye = this.eye();
        if (dist < 300 && !LB.blocked(eye, P.pos) && lookingAt([this.x, 0, this.z])) { this.gazeHit = true; damagePlayer(34, eye, 'stun'); toast('<span class="warn">Turned to stone!</span>', 2); }
        else { this.dazed = 3.2; toast('<span class="gold">Her gaze missed: shoot her face!</span>', 2.5); }
        CT.shake = 0.8; roar(60, 1, 0.3);
      }
      if (this.mt > (this.gazeHit ? 3.2 : 3.6)) { this.mode = 'slither'; this.mt = 0; this.wait = hard ? 2.2 : 3.4; }
    } else if (this.mode === 'spit') {                         // her hair spits venom
      LB.turn(this, want, 1.8, dt);
      if (this.mt > 0.9 && !this.shot) { this.shot = true; const h = this.at(0, 56, 4); for (let i = -2; i <= 2; i++) shoot(this, h, V3.add(P.pos, [i * 8, 0, i * -3]), 26, 10, [0.4, 1.0, 0.3]); roar(70, 0.7, 0.2); }
      if (this.mt > 1.8) { this.mode = 'slither'; this.mt = 0; this.wait = hard ? 2 : 3; }
    } else if (this.mode === 'slam') {                         // heaves up on her coils and brings them down: a shockwave, and the ground bursts where you stand
      LB.turn(this, want, 1.5, dt); this.tilt = this.mt < 1 ? -0.25 * (this.mt) : 0;
      if (this.mt > 1.0 && !this.shot) { this.shot = true; LB.ring(this, this.x, this.z, 38, 90, 20, 'stun', [0.5, 0.9, 0.4]); LB.zone(this, P.pos[0], P.pos[2], 14, 1.0, 18, 'slow', [0.4, 1.0, 0.3]); CT.shake = 1.4; roar(30, 1.4, 0.4); }
      if (this.mt > 2.0) { this.mode = 'slither'; this.mt = 0; this.tilt = 0; this.wait = hard ? 2 : 3; }
    }
    LB.groundTo(this, dt); this.phase += Math.abs(speed) * dt / 6 + dt * 0.8; LB.tick(this, dt);
    CT.shake = Math.max(CT.shake, Math.min(0.3, 6 / Math.max(dist, 10)) * (Math.abs(speed) > 6 ? 1 : 0.1));
  },
  hit(p) {
    const m = this.dazed > 0 ? 3 : 1;
    if (near3(p, this.at(0, 47, 6), 7.5)) { legendHurt(this, 2.6 * m, p); return true; }
    for (let i = 0; i < 4; i++) if (near3(p, this.at(Math.sin(i * 1.6) * 6, 62, -3 + Math.cos(i * 1.6) * 3), 4)) { legendHurt(this, 0.8, p); return true; }
    if (near3(p, this.at(0, 36, 3), 11)) { legendHurt(this, 0.5 * m, p); return true; }
    return lbHit(this, p, this.at(0, 10, -3), 20, 0.15, true);
  },
  tip() { return this.mode === 'gaze' ? (this.mt < 2.4 ? 'HER EYES ARE GLOWING: LOOK AWAY or get behind rock!' : 'Stone...') : this.dazed > 0 ? 'Her gaze missed: shoot her face!' : this.mode === 'spit' ? 'Venom: dodge it' : this.mode === 'slam' ? 'She is about to slam: jump the wave' : 'Hide behind rocks when her eyes glow, then shoot her head'; },
  draw(inst, push) {
    const k = this.k, flash = this.flashTint(), yaw = this.yaw, pt = -this.tilt, sw = Math.sin(this.phase), g = this.mode === 'gaze' ? Math.min(1, this.mt / 2.4) : 0;
    push('mdBody', inst([this.x, this.y, this.z], k, yaw, pt, this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
    push('mdTail', inst(this.at(0, 0, -6), k, yaw + sw * 0.35, pt, this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
    const up = this.mode === 'gaze' ? 0.6 + g * 0.4 : this.mode === 'slam' ? 1.4 : 0.15, hd = this.mode === 'gaze' ? 0.18 : 0;
    for (const s of [-1, 1]) push('mdArm', inst(this.at(s * 11.4, 38.4, 2.4), k, yaw, up + pt + (s > 0 ? Math.sin(simTime * 1.5) * 0.06 : 0), this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
    push('mdHead', inst(this.at(0, 44.4, 4.4), k, yaw, hd + this.headPitch + pt + (this.dazed > 0 ? 0.35 : 0), this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
    push('mdHair', inst(this.at(0, 44.4, 4.4), k, yaw + Math.sin(simTime * 2.1) * 0.06, hd + this.headPitch + pt + Math.cos(simTime * 1.7) * 0.05, this.roll + Math.sin(simTime * 2.6) * 0.1, 0, flash, 0, MAT.CREATURE, 0.05));
    const eye = this.eye(), fwd = [Math.sin(yaw), Math.cos(yaw)], side = [fwd[1], -fwd[0]];
    for (const s of [-1, 1]) push('orb', inst([eye[0] + side[0] * s * 1.9 * k, eye[1], eye[2] + side[1] * s * 1.9 * k], (1.1 + g * 1.0) * k, 0, 0, 0, 0, this.mode === 'gaze' && this.mt > 2.4 && !this.dazed ? [1, 1, 0.8] : [0.4, 1.0, 0.25], 0, MAT.RELIC, 3 + g * 3));
    if (this.mode === 'gaze' && this.mt < 2.4 && this.state === 'fight') {                  // a beam of green light shows where she is staring
      const d = V3.norm(V3.sub(P.pos, eye)), len = Math.min(280, V3.len(V3.sub(P.pos, eye)));
      for (let i = 1; i <= 16; i++) push('orb', inst(V3.add(eye, V3.scl(d, len * i / 16)), (0.5 + g * 1.6) * (1 + (i % 2) * 0.3), 0, 0, 0, 0, [0.4, 1.0, 0.3], 0, MAT.RELIC, 1.4 + g * 2));
    }
    LB.drawFx(this, inst, push);
  },
  dying(dt) { this.mode = 'slither'; this.tilt = Math.min(0.9, this.tilt + dt * 0.3); this.roll = Math.min(0.5, this.roll + dt * 0.1); this.rings = []; if (Math.random() < dt * 14) spark(this.at(0, 38, 0), [0.4, 1.0, 0.3], 6); },
  ambientFx(dt, r, p) { if (r() < dt * 7) { const h = this.at((r() - 0.5) * 14, 56 + r() * 10, -4 + (r() - 0.5) * 6); p(h[0], h[1], h[2], [0.4, 1.0, 0.3]); } },
});

// ================================================================ TARASQUE
// a lion-headed beast under a spiked shell, six legs and a stinger tail; it rolls up into a ball. Origin on the ground between the feet, facing +z
LAND_BOSSES.tarasque = {
  intro: 'The Tarasque. Its shell turns every spear. When it rolls into a ball, get clear: when it uncurls, shoot its head and belly.',
  ground: (gr) => [lerp(0.62, 0.5, gr), lerp(0.46, 0.44, gr), lerp(0.28, 0.24, gr)], boulder: [0.6, 0.5, 0.36], rocks: 40,
  meshes(m) {
    const D = DETAIL; DETAIL = 1;
    const shell = [0.09, 0.1, 0.05], shellL = [0.17, 0.17, 0.09], hide = [0.19, 0.15, 0.07], belly = [0.32, 0.26, 0.15], dark = [0.04, 0.03, 0.02], bone = [0.82, 0.76, 0.55], mane = [0.4, 0.15, 0.04], rnd = mulberry(151);
    const body = new Mesh();
    lmBlob(body, [0, 15, 0], [12.4, 8.6, 20], belly, 3, 0.1);
    lmBlob(body, [0, 25, -2], [15.4, 12.6, 22], (n) => lmMix(shell, shellL, smooth(-0.3, 0.8, n[1])), 5, 0.13, 2.2, 36, 22);                   // the shell
    for (let r = 0; r < 6; r++) { const z = 14 - r * 7, h = 12.4 * Math.sqrt(Math.max(0.1, 1 - ((z + 2) / 22) ** 2)), w = 15.4 * Math.sqrt(Math.max(0.1, 1 - ((z + 2) / 22) ** 2)); lmLimb(body, [[-w, 25, z], [-w * 0.6, 25 + h * 0.9, z], [0, 25 + h * 1.02, z], [w * 0.6, 25 + h * 0.9, z], [w, 25, z]], [1.2, 1.4, 1.5, 1.4, 1.2], dark, 6, 18); }   // plate seams
    for (let r = 0; r < 6; r++) for (let c = -2; c <= 2; c++) { const z = 12 - r * 6.4, a = c * 0.42, h = 12 * Math.sqrt(Math.max(0.05, 1 - ((z + 2) / 22) ** 2)), x = Math.sin(a) * 15 * Math.sqrt(Math.max(0.05, 1 - ((z + 2) / 22) ** 2)), y = 25 + Math.cos(a) * h; lmSpike(body, [x, y - 1, z], [Math.sin(a) * 0.9, Math.cos(a), -0.15], 8 + (c === 0 ? 4 : 0) + rnd() * 3, 2.2, bone, 6); }   // spikes all over the shell
    lmLimb(body, [[0, 19, 14], [0, 22, 20], [0, 24, 26]], [8, 6.6, 5.6], hide, 14);                                                                // neck
    for (const s of [-1, 1]) lmBlob(body, [s * 8.4, 17, 17], [5.6, 6.4, 6.4], hide, 20 + s, 0.1);
    const head = new Mesh();                                                                                                                         // origin at the front of the neck
    lmBlob(head, [0, 0, 5], [6.4, 5.8, 7], hide, 12, 0.08);                                                                                         // skull
    lmBlob(head, [0, -2, 11.4], [4.4, 3.2, 5], hide, 14, 0.08);                                                                                     // muzzle
    lmBlob(head, [0, -5, 9.8], [4, 1.6, 5.6], dark, 15, 0.06, 2, 14, 8);                                                                            // lower jaw
    lmBlob(head, [0, -0.6, 15.8], [2, 1.6, 1.3], dark, 17, 0.05, 2, 10, 8);                                                                         // nose
    for (const s of [-1, 1]) {
      lmSpike(head, [s * 2.4, -3.6, 14], [0, -1, 0.1], 6.4, 1, bone); lmSpike(head, [s * 2.6, -5.6, 14.4], [0, 1, 0.1], 4.6, 0.8, bone);
      for (let k = 0; k < 3; k++) lmSpike(head, [s * (0.8 + k * 0.5), -3.4, 15 - k * 1.3], [0, -1, 0], 2.4, 0.4, bone, 4);
      lmBlob(head, [s * 3.8, 3.6, 8.4], [2.4, 1.2, 2.6], dark, 20 + s, 0.05, 2, 10, 8);
      lmSpike(head, [s * 3.4, 4, 3.4], [s * 0.6, 1, -0.3], 9, 1.8, bone, 6);                                                                         // horns
    }
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28, r = 7 + (i % 2) * 1.6; lmSpike(head, [Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.7 + 1, -0.6], [Math.cos(a) * 0.8, Math.sin(a) * 0.8, -0.7], 6 + (i % 3) * 2, 1.5, i % 2 ? mane : [0.4, 0.17, 0.04], 6); }   // a mane of spikes around the head
    const tail = new Mesh();                                                                                                                         // origin where the tail meets the shell, hanging out behind and curling up
    lmLimb(tail, [[0, 0, 0], [0, -2, -10], [0, 0, -20], [0, 8, -28], [0, 18, -27]], [5.6, 4.6, 3.4, 2.4, 1.6], hide, 12, 28);
    for (let i = 0; i < 8; i++) lmSpike(tail, [0, (i < 4 ? 2.5 - i * 0.8 : 4 + (i - 4) * 4), -4 - i * 3.2], [0, 1, -0.4], 3.8, 1, bone, 5);
    lmSpike(tail, [0, 18, -27], [0, 0.7, 0.7], 13, 2.2, [0.85, 0.7, 0.5], 6);                                                                        // the stinger
    const leg = new Mesh();
    lmBlob(leg, [0, 1, 0], [5.4, 5.2, 5.4], hide, 41, 0.1);
    lmLimb(leg, [[0, 3, 0], [0, -4, 2.2], [0, -10, 1], [0, -14.5, 2]], [5, 4.2, 3.2, 3], hide, 12);
    lmBlob(leg, [0, -15.4, 4], [3.6, 1.5, 5], dark, 31, 0.06, 2, 12, 8);
    for (const x of [-1.6, 0, 1.6]) lmSpike(leg, [x, -15.6, 7.6], [0, -0.3, 1], 3.2, 0.8, bone, 5);
    const ball = new Mesh();                                                                                                                         // curled up: a ball of shell and spikes
    lmBlob(ball, [0, 0, 0], [20, 20, 20], (n) => lmMix(shell, shellL, smooth(-0.4, 0.9, n[1])), 61, 0.1, 2.4, 30, 20);
    for (let i = 0; i < 70; i++) { const u = rnd() * 6.28, v = Math.acos(rnd() * 2 - 1), d = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)]; lmSpike(ball, V3.scl(d, 18), d, 8 + rnd() * 5, 2, bone, 5); }
    for (let r = 0; r < 4; r++) { const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.28; pts.push([Math.cos(a) * 20.4, Math.sin(a) * 20.4 * Math.cos(r * 0.8), Math.sin(a) * 20.4 * Math.sin(r * 0.8)]); } ball.tube(pts, pts.map(() => 1), 5, dark); }
    Object.assign(m, { tqBody: body, tqHead: head, tqTail: tail, tqLeg: leg, tqBall: ball });
    DETAIL = D;
  },
  lair(m) {                                                    // a mud mound with the tips of its shell sticking out, and the bones of those who tried
    const D = DETAIL; DETAIL = 1;
    const rnd = mulberry(913), mound = new Mesh(), ruin = new Mesh(), bone = [0.9, 0.84, 0.62];
    lmBlob(mound, [0, 8, 0], [124, 46, 124], (n) => lmMix([0.55, 0.43, 0.27], [0.38, 0.29, 0.17], smooth(0.2, -0.5, n[1])), 95, 0.1, 1.6, 40, 24);
    for (let i = 0; i < 32; i++) { const a = rnd() * 6.28, r = rnd() * 90, y = 46 - r * 0.28, d = [Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35]; lmSpike(mound, [Math.cos(a) * r, y - 8, Math.sin(a) * r], d, 34 + rnd() * 30, 4.6 + rnd() * 3, bone, 6); }
    for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, r = 40 + rnd() * 90; lmBlob(mound, [Math.cos(a) * r, 22 - r * 0.15 + rnd() * 6, Math.sin(a) * r], [3, 2.4, 4], [0.8, 0.76, 0.62], 500 + i, 0.15, 2, 8, 6); lmLimb(mound, [[Math.cos(a) * r, 16, Math.sin(a) * r], [Math.cos(a) * r + 5, 24, Math.sin(a) * r], [Math.cos(a) * r + 11, 17, Math.sin(a) * r + 3]], [0.9, 0.8, 0.5], bone, 5, 8); }   // skulls and bones
    m.tarasqueLair = mound;
    for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = 20 + rnd() * 130, s = 5 + rnd() * 10; lmBlob(ruin, [Math.cos(a) * r, s * 0.3, Math.sin(a) * r], [s, s * 0.6, s], [0.3, 0.23, 0.14], 540 + i, 0.3, 2, 10, 8); }
    for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 20 + rnd() * 100; lmSpike(ruin, [Math.cos(a) * r, 0, Math.sin(a) * r], [rnd() - 0.5, 0.5, rnd() - 0.5], 10 + rnd() * 14, 3 + rnd() * 2, bone, 5); }
    m.tarasqueRuin = ruin;
    DETAIL = D;
  },
  lairMeshes: [['tarasqueLair', 0, MAT.ROCK]], lairR: 140, lairH: 40, ruin: true, lairSolids: (h, y) => lmSolidsStack(h, y, [112, 66], [18, 36]),
};
const TARASQUE = landBoss({
  id: 'tarasque', name: 'Tarasque', title: 'TARASQUE', line: 'Its shell turns every spear. When it rolls into a ball, get clear. When it uncurls, shoot its head.', win: 'Tarasque falls', sub: 'The river is free', max: 250, k: 1.3, status: 'stun',
  lockDir: 0, exposed: 0, ballA: 0, hurtT: 0,
  start() { this.reset(); this.wait = 3; this.exposed = 0; this.ballA = 0; this.hurtT = 0; },
  restSink: -85, emergeTime: 7,
  onEmerge(u, dt) { if (u > 0.3) LB.hideLair(this); this.headPitch = u > 0.8 ? 0.4 : -0.2; this.phase += dt * 2; },
  balled() { return this.mode === 'roll' || (this.mode === 'curl' && this.mt > 1.1); },
  update(dt) {
    const [dx, dz, dist] = this.toPlayer(), want = Math.atan2(dx, dz), hard = this.hp < 100;
    this.mt += dt; this.exposed = Math.max(0, this.exposed - dt); this.hurtT = Math.max(0, this.hurtT - dt);
    let speed = 0;
    if (this.mode === 'walk') {
      LB.turn(this, want, 0.9, dt); speed = dist > 40 ? 10 : 3; LB.move(this, speed, dt);
      if ((this.wait -= dt) <= 0) { const r = Math.random(); this.mode = r < 0.4 ? 'curl' : r < 0.7 ? 'stomp' : 'swipe'; this.mt = 0; this.shot = false; this.wait = hard ? 2.6 : 4; roar(this.mode === 'curl' ? 40 : 60, 1.4, 0.3); }
    } else if (this.mode === 'stomp') {                        // rears on its hind legs and slams down
      LB.turn(this, want, 1.2, dt); this.tilt = this.mt < 1 ? -0.45 * this.mt : this.mt < 1.2 ? -0.45 + (this.mt - 1) * 2.2 : 0;
      if (this.mt >= 1.2 && !this.shot) { this.shot = true; this.tilt = 0; LB.ring(this, this.x, this.z, 36, 85, 20, 'stun'); CT.shake = 1.8; roar(25, 1.8, 0.45); spark([this.x, this.y + 2, this.z], [0.7, 0.6, 0.45], 40); }
      if (this.mt > 2.2) { this.mode = 'walk'; this.mt = 0; this.tilt = 0; }
    } else if (this.mode === 'swipe') {                        // the stinger tail whips round: the ground is marked where it will land
      LB.turn(this, want + Math.PI * 0.5, 1.4, dt);
      if (this.mt > 0.3 && !this.shot) { this.shot = true; LB.zone(this, P.pos[0], P.pos[2], 15, 1.1, 22, 'stun', [1.0, 0.6, 0.2]); const b = V3.add(P.pos, V3.scl(P.vel, 1.1)); LB.zone(this, b[0], b[2], 15, 1.35, 22, 'stun', [1.0, 0.6, 0.2]); }
      if (this.mt > 2.0) { this.mode = 'walk'; this.mt = 0; }
    } else if (this.mode === 'curl') {                         // pulls its head and legs in
      LB.turn(this, want, 2, dt);
      if (this.mt > 1.6) { this.mode = 'roll'; this.mt = 0; this.lockDir = want; Sound.play(0.5, 130, 1); }
    } else if (this.mode === 'roll') {                         // a spiked ball, rolling on at you, slowly steering: it smashes through the rocks
      speed = hard ? 40 : 34; LB.turn(this, want, 0.55, dt); LB.move(this, speed, dt); this.ballA += speed * dt / 20;
      let crashed = false; for (let i = 0; i < 2; i++) { const bd = LB.boulderHit(this.x, this.z, 24); if (bd) { LB.crush(bd); CT.shake = 1.2; crashed = true; } }
      if (dist < 27 && !LB.airborne() && this.hurtT <= 0 && damagePlayer(30, this.at(0, 18, 0), 'stun')) { this.hurtT = 1.2; P.vel = V3.add(P.vel, V3.scl(V3.norm([dx, 0.4 * dist, dz]), 15)); }
      if (this.mt > 3.4 || Math.hypot(this.x, this.z) > 840) { this.mode = 'uncurl'; this.mt = 0; this.exposed = 3; toast('<span class="gold">It uncurled: shoot its head and belly!</span>', 2.5); }
    } else if (this.mode === 'uncurl') {
      this.headPitch = -0.25; if (this.mt > 3) { this.mode = 'walk'; this.mt = 0; this.headPitch = 0; this.wait = 2; }
    }
    LB.groundTo(this, dt); this.phase += speed * dt / 7 + dt * 0.5; LB.tick(this, dt);
    CT.shake = Math.max(CT.shake, Math.min(0.5, 9 / Math.max(dist, 10)) * (speed > 8 ? 1 : 0.15));
  },
  hit(p) {
    if (this.balled()) { spark(p, [0.7, 0.7, 0.4], 4); Sound.tone(700, 0.05, 0.08); return near3(p, this.at(0, 19, 0), 24); }
    if (near3(p, this.at(0, 24, 31), 9)) { legendHurt(this, this.exposed > 0 ? 3.6 : 1, p); return true; }
    if (this.exposed > 0 && near3(p, this.at(0, 12, 2), 14)) { legendHurt(this, 2.6, p); return true; }
    return lbHit(this, p, this.at(0, 24, -2), 20, 0, true);
  },
  tip() { return this.balled() ? 'ROLLING BALL: get out of its path (it crushes rocks)' : this.exposed > 0 ? 'UNCURLED: shoot its head and belly' : this.mode === 'swipe' ? 'The tail is about to land on the marked ground' : this.mode === 'stomp' ? 'Slam: jump the wave' : 'Its shell stops spears. Wait for it to roll, then uncurl'; },
  draw(inst, push) {
    const k = this.k, flash = this.flashTint();
    if (this.balled()) {
      push('tqBall', inst([this.x, this.y + 20 * k, this.z], k, this.yaw, this.ballA, 0, 0, flash, 0, MAT.CREATURE, 0.05));
    } else {
      const yaw = this.yaw, pt = -this.tilt, bob = Math.sin(this.phase * 2) * 0.4 * k, curl = this.mode === 'curl' ? Math.min(1, this.mt / 1.1) : 0;
      push('tqBody', inst([this.x, this.y + bob - curl * 4 * k, this.z], k, yaw, pt, this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
      push('tqTail', inst(this.at(0, 22, -22), k, yaw + (this.mode === 'swipe' ? Math.sin(this.mt * 5) * 0.9 : Math.sin(this.phase * 0.7) * 0.3), pt, this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
      push('tqHead', inst(this.at(0, 24, 26 - curl * 12), k, yaw, this.headPitch + pt + curl * 0.5, this.roll, 0, flash, 0, MAT.CREATURE, 0.05));
      const a = Math.sin(this.phase) * 0.5 * (this.mode === 'walk' ? 1 : 0.1);
      [[-1, 13], [1, 13], [-1, 0], [1, 0], [-1, -13], [1, -13]].forEach(([s, z], i) => push('tqLeg', inst(this.at(s * 11, 15 - curl * 6, z), k, yaw, (i % 3 === 1 ? -a : a) * (s > 0 ? 1 : -1) + pt, this.roll, 0, flash, 0, MAT.CREATURE, 0.05)));
      for (const s of [-1, 1]) push('orb', inst(this.at(s * 3.8, 26.4, 34), 1.1 * k, 0, 0, 0, 0, this.exposed > 0 ? [1.0, 0.9, 0.3] : [1.0, 0.3, 0.05], 0, MAT.RELIC, 3));
    }
    LB.drawFx(this, inst, push);
  },
  dying(dt) { this.mode = 'uncurl'; this.roll = Math.min(1.5, Math.pow(this.t / 3.8, 2) * 1.5); this.rings = []; this.zones = []; if (Math.random() < dt * 12) spark(this.at(0, 18, 0), [0.7, 0.6, 0.35], 6); },
  ambientFx(dt, r, p) { if (this.mode === 'walk' && r() < dt * 7) for (const s of [-1, 1]) { const f = this.at(s * 11, 1, 13); p(f[0], f[1] + 1, f[2], [0.65, 0.5, 0.3]); } },
});

// ---------------------------------------------------------------- finishing the roster
Object.assign(LAND_BOSSES.garuda, { halo: { p: [0, 33, 16], r: 15, len: 12, n: 14, back: 3, col: [1.0, 0.55, 0.1] } });
Object.assign(LAND_BOSSES.medusa, { halo: { p: [0, 50, 5], r: 12, len: 11, n: 12, back: 3, col: [0.4, 1.0, 0.3] } });
Object.assign(LAND_BOSSES.tarasque, { halo: { p: [0, 26, 26], r: 14, len: 11, n: 14, back: 4, col: [1.0, 0.4, 0.06] } });
Object.assign(LAND_BOSSES.cerberus, { halo: { p: [0, 36, 16], r: 22, len: 12, n: 16, back: 4, col: [1.0, 0.3, 0.05] } });
Object.assign(LAND_BOSSES.surtr, { halo: { p: [0, 66, 12], r: 16, len: 14, n: 16, back: 4, col: [1.0, 0.4, 0.04] } });
Object.assign(LAND_BOSSES.balor, { halo: { p: [0, 62, 14], r: 15, len: 12, n: 12, back: 4, col: [0.7, 0.25, 1.0] } });
Object.assign(LAND_BOSSES.gashadokuro, { halo: { p: [0, 66, 18], r: 14, len: 12, n: 14, back: 4, col: [0.55, 0.95, 0.45] } });
for (const id of ['garuda', 'medusa', 'tarasque']) LAND_BOSSES[id].home = LAND_HOMES[id];
if (LANDMAP) for (const L of LEGENDS) if (L.land) L.start();       // every beast is there from the start, asleep at its lair
