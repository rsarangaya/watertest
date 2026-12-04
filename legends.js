// The Sirens, Leviathan, Jormungandr, Cetus and Tiamat, all run by one small boss engine.
// Shares globals with world.js / boat.js / boss.js / kraken.js / myths.js / main.js at run time.
'use strict';

const SIRENS = { x: -226 * MAPK, z: 226 * MAPK };
const LEV_AT = { x: 226 * MAPK, z: -226 * MAPK };

// ---------------------------------------------------------------- models (serpents and Cetus reuse existing ones)
function legendMeshes() {
  const siren = new Mesh();                        // perched, facing +z, origin at the seat
  const skin = [0.75, 0.55, 0.45], plume = [0.12, 0.3, 0.34], hair = [0.5, 0.06, 0.05];
  siren.tube([[0, 0, 0], [0, 0.6, 0.05], [0, 1.15, 0]], [0.28, 0.17, 0.24], 9, skin);
  siren.ellipsoid([0, 1.52, 0.02], [0.2, 0.24, 0.2], skin, 12, 10);
  siren.ellipsoid([0, 1.6, -0.1], [0.28, 0.3, 0.22], hair, 12, 8);
  siren.tube([[0, 1.6, -0.2], [0, 0.9, -0.42], [0.1, 0.3, -0.5]], [0.2, 0.17, 0.02], 7, hair);
  siren.tube([[0, 0.05, 0], [0.1, -0.2, 0.7], [0.5, -0.5, 1.0], [0.9, -1.1, 0.9]], [0.27, 0.18, 0.11, 0.02], 9, plume);
  for (const s of [-1, 1]) {
    siren.fin([[s * 0.2, 1.05, -0.12], [s * 1.7, 2.1, -0.5], [s * 2.0, 1.3, -0.55], [s * 1.5, 0.75, -0.5], [s * 1.0, 0.4, -0.4], [s * 0.2, 0.45, -0.15]], plume);
    siren.tube([[s * 0.24, 1.08, 0], [s * 0.5, 0.75, 0.25], [s * 0.4, 1.0, 0.55]], [0.07, 0.05, 0.035], 6, skin);
    siren.ellipsoid([s * 0.07, 1.55, 0.19], [0.035, 0.02, 0.02], [0.02, 0.02, 0.02], 6, 4);
  }
  const cetCrown = new Mesh();                     // horns, fangs and a spined mane fitted over the whale (length 1)
  const ivory = [0.8, 0.74, 0.55];
  for (const s of [-1, 1]) {
    cetCrown.tube([[s * 0.07, 0.08, 0.25], [s * 0.17, 0.2, 0.2], [s * 0.16, 0.27, 0.32]], [0.025, 0.014, 0.001], 6, ivory);
    for (let k = 0; k < 7; k++) cetCrown.tube([[s * (0.062 - k * 0.003), -0.045, 0.28 + k * 0.025], [s * (0.07 - k * 0.003), -0.095, 0.29 + k * 0.025]], [0.009, 0.0005], 4, ivory);
  }
  for (let k = 0; k < 8; k++) cetCrown.fin([[0, 0.1, 0.18 - k * 0.07], [0, 0.22 - k * 0.012, 0.12 - k * 0.07], [0, 0.1, 0.12 - k * 0.07]], [0.5, 0.15, 0.1]);
  const tiaBody = new Mesh();                      // origin on the seabed, facing +z
  const hide = (n) => { const s = 0.7 + noise3d(n[0] * 8, n[1] * 8, n[2] * 8) * 0.7; return [0.2 * s, 0.08 * s, 0.3 * s]; };
  tiaBody.ellipsoid([0, 4, -1], [4.2, 4.8, 3.6], hide, 30, 22, lumpy(61, 0.3, 3));
  tiaBody.ellipsoid([0, 8.5, 0], [3.2, 2.6, 2.6], hide, 24, 18, lumpy(63, 0.22, 3.5));
  for (const s of [-1, 1]) {
    tiaBody.fin([[s * 2.5, 8, -2], [s * 11, 15, -4], [s * 13, 9, -4], [s * 9, 6, -3.5], [s * 7, 2, -3], [s * 2.5, 4, -2]], [0.16, 0.05, 0.22]);
    for (let k = 0; k < 4; k++) tiaBody.tube([[s * (1.5 + k * 0.7), 10 - k * 1.3, -1], [s * (2.6 + k * 0.9), 12.4 - k * 1.3, -2]], [0.4, 0.02], 6, ivory);
  }
  return { siren, cetCrown, tiaBody };
}

// ---------------------------------------------------------------- engine
const LEGENDS = [];
function legend(o) { const L = Object.assign({ state: 'waiting', t: 0, hp: o.max, rearm: 0, shots: [] }, o); LEGENDS.push(L); return L; }
const legendActive = () => LEGENDS.some((L) => L.state === 'fight' || L.state === 'dying');
const victories = () => [CT.defeated, KR.defeated, SC.state === 'dead', ASP.state === 'dead' || ASP.state === 'dying', BK.state === 'dead' || BK.state === 'dying',
  ...LEGENDS.filter((L) => L !== TIA && !L.land).map((L) => L.state === 'dead' || L.state === 'dying')].filter(Boolean).length;

function legendReset(L) { L.state = 'waiting'; if (L.land) L.start(); L.hp = L.max; L.shots.length = 0; L.bolt = null; L.rearm = L.omen === undefined ? 8 : 45; if (L.omen !== undefined) L.omen = 0; }
function legendHurt(L, dmg, at) {
  L.hp = Math.max(0, L.hp - (SETTINGS.oneShot ? 1e4 : dmg * (heavyNow ? 4 : 1) * strikeMult)); L.flash = 0.15;
  spark(at, dmg >= 2 ? [1.0, 0.8, 0.3] : [0.6, 0.3, 0.8], dmg >= 2 ? 22 : 7); Sound.tone(dmg >= 2 ? 300 : 150, 0.18, 0.18);
  if (L.hp > 0) return;
  L.state = 'dying'; L.t = 0; L.shots.length = 0; roar(45, 4.5, 0.32);
  toast(`<b class="gold">${L.win}</b><br><span>${L.sub || victories() + ' monsters of the deep beaten'}</span>`, 7);
  if (B.wrecked) { B.wrecked = false; B.x = P.pos[0] + 6; B.z = P.pos[2] + 6; B.speed = 0; }
}
function updateLegends(dt) {
  if (!RAWR) return;
  for (const L of LEGENDS) {
    L.flash = (L.flash || 0) - dt; L.rearm -= dt;
    if (L.state === 'dead') continue;
    if (L.state === 'waiting') {
      if (!started || !canStart() || P.blackout > 0 || L.rearm > 0 || !L.trigger(dt)) continue;
      L.state = 'fight'; L.t = 0; L.hp = L.max; L.shots.length = 0;
      L.start();
      beginFight(L.title, L.line);
    } else if (L.state === 'fight') {
      if (P.blackout > 0) { legendReset(L); continue; }
      if (flatDist(P.pos, L.home.x, L.home.z) > L.range) { legendReset(L); toast(`<span>You escaped ${L.name}.</span>`, 4); continue; }
      L.t += dt;
      L.update(dt);
      updateShots(L, dt);
    } else {
      L.t += dt;
      L.dying?.(dt);
      if (L.t > 6) L.state = 'dead';
    }
  }
}
// slow glowing projectiles (venom, shrieks) that can be dodged or swum around
function shoot(L, from, to, speed, dmg, col) { L.shots.push({ p: [...from], v: V3.scl(V3.norm(V3.sub(to, from)), speed), life: 4.5, dmg, col, status: L.status }); }
function updateShots(L, dt) {
  for (let i = L.shots.length - 1; i >= 0; i--) {
    const q = L.shots[i];
    q.life -= dt; q.p = V3.add(q.p, V3.scl(q.v, dt));
    if (near3(q.p, P.pos, 1.3) && damagePlayer(q.dmg, q.p, q.status)) q.life = 0;
    if (q.life <= 0) L.shots.splice(i, 1);
  }
}
const legendHit = (p) => LEGENDS.some((L) => L.state === 'fight' && L.hit(p));
function legendInstances(inst, push) {
  if (!RAWR) return;
  for (const L of LEGENDS) {
    if (L.state === 'dead') continue;
    L.draw(inst, push);
    for (const q of L.shots) fxShot(inst, push, q.p, q.v, q.col, 0.5);
  }
}
function updateLegendHUD() {
  if (anyBoss() && P.aboard) $('cross').style.display = 'block';        // the speargun works from the deck in a fight
  const L = LEGENDS.find((x) => x.state === 'fight');
  if (!L) return;
  $('boss').style.display = 'block';
  $('bossName').textContent = L.title;
  $('bossFill').style.width = L.hp / L.max * 100 + '%';
  $('bossTip').textContent = L.tip();
}
const marks = new Map();
function updateLegendMarks() {
  for (const L of LEGENDS) {
    if (!L.mark) continue;
    let el = marks.get(L);
    if (!el) { el = document.createElement('div'); el.className = 'hud'; el.style.cssText = 'display:none;transform:translate(-50%,-50%);color:#ff8d7a;font-size:15px;white-space:nowrap'; document.body.appendChild(el); marks.set(L, el); }
    const show = RAWR && (!L.land || LANDMAP) && P.sonar > 0 && L.state === 'waiting' && !anyBoss() && flatDist(P.pos, L.home.x, L.home.z) > 40;
    placeMark(el, [L.home.x, L.mark[1], L.home.z], show, '▼ ' + L.mark[0]);
  }
}

// ---------------------------------------------------------------- serpents (a head with a body that follows its path)
function serpentInit(S, p, segs, gap) {
  Object.assign(S, { p: [...p], dir: [0, 1, 0], segs, gap, trail: [] });
  for (let i = 0; i < segs * 2; i++) S.trail.push([p[0], p[1] - i * gap * 0.45, p[2]]);
}
const serpentSeg = (S, i) => S.trail[Math.min(S.trail.length - 1, i * 2)] || S.p;
function serpentStep(S, want, speed, turn, dt) {
  S.dir = V3.norm(V3.add(S.dir, V3.scl(V3.sub(V3.norm(want), S.dir), 1 - Math.exp(-turn * dt))));
  S.p = V3.add(S.p, V3.scl(S.dir, speed * dt));
  const half = S.gap / 2;
  while (V3.len(V3.sub(S.p, S.trail[0])) > half) {
    S.trail.unshift(V3.add(S.trail[0], V3.scl(V3.norm(V3.sub(S.p, S.trail[0])), half)));
    if (S.trail.length > S.segs * 2) S.trail.pop();
  }
}
function serpentDraw(S, inst, push, size, r0, tint, eyeCol, mesh = { head: 'bakHead', seg: 'bakSeg' }) {
  const [yaw, pitch] = dirAngles(S.dir);
  push(mesh.head, inst(S.p, size, yaw, pitch, 0, 0, tint, 0, MAT.CREATURE, 0.25));
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  for (const s of [-1, 1]) push('orb', inst(V3.add(V3.add(S.p, V3.scl(S.dir, 1.7 * size)), V3.add(V3.scl(right, s * 1.1 * size), [0, 0.9 * size, 0])), 0.32 * size, 0, 0, 0, 0, eyeCol, 0, MAT.RELIC, 2.4));
  const pts = [S.p];
  for (let i = 1; i < S.segs; i++) pts.push(serpentSeg(S, i));
  chainInst(inst, push, mesh.seg, pts, r0, r0 * 0.2, tint, 0.18);
}
const serpentDie = (L) => (dt) => {
  serpentStep(L, [L.dir[0], -1, L.dir[2]], 5, 2, dt);
  if (Math.random() < dt * 30) spark(serpentSeg(L, Math.floor(Math.random() * L.segs)), [0.6, 0.9, 0.4], 6);
};

// ---------------------------------------------------------------- the Sirens: sing the boat onto the rocks
const siren = (i) => { const a = i * 2.094 + 0.5; return [SIRENS.x + Math.cos(a) * 7, 3.4, SIRENS.z + Math.sin(a) * 7]; };
const SIR = legend({
  name: 'the Sirens', title: 'THE SIRENS', line: 'Their song drags you in. Shoot all three, from the deck or the water.', win: 'The song stops',
  status: 'confuse', home: SIRENS, range: 85, max: 21, mark: ['song', 3], heads: [7, 7, 7], note: 0, shriek: 0,
  trigger: () => flatDist(P.pos, SIRENS.x, SIRENS.z) < 44 && P.pos[1] > -20,
  start() { this.heads = [7, 7, 7]; this.note = 0; this.shriek = 4; },
  update(dt) {
    if ((this.note -= dt) <= 0) {                  // the song itself
      this.note = 0.55;
      const tune = [523, 622, 698, 784, 698, 622];
      Sound.tone(tune[Math.floor(this.t / 0.55) % tune.length], 0.07, 0.9);
    }
    const pull = (x, z) => { const dx = SIRENS.x - x, dz = SIRENS.z - z, l = Math.hypot(dx, dz) || 1, k = l < 55 ? 1 : 0; return [dx / l * k, dz / l * k, l]; };
    const singing = this.heads.filter((h) => h > 0).length;
    if (!B.wrecked) {
      const [x, z, l] = pull(B.x, B.z);
      B.x += x * singing * 0.8 * dt; B.z += z * singing * 0.8 * dt;
      if (l < 10) { wreckBoat(); toast('<b class="warn">On the rocks!</b>', 3); }
    }
    if (!P.aboard && P.dashT <= 0) { const [x, z, l] = pull(P.pos[0], P.pos[2]); if (l > 9) { P.vel[0] += x * singing * 0.9 * dt; P.vel[2] += z * singing * 0.9 * dt; } }
    if ((this.shriek -= dt) <= 0) {                // shrieks fly at whoever is listening
      this.shriek = 1.2 + singing * 0.5;
      const alive = [0, 1, 2].filter((i) => this.heads[i] > 0), i = alive[Math.floor(Math.random() * alive.length)];
      const from = V3.add(siren(i), [0, 1.5, 0]), aim = P.aboard ? boatPoint(0, 1.4, 0) : P.pos;
      for (const s of [-1, 0, 1]) shoot(this, from, V3.add(aim, [s * 3, 0, s * 2]), 13, 9, [1.0, 0.5, 0.9]);
      Sound.tone(1400, 0.08, 0.6); Sound.tone(1900, 0.05, 0.5);
    }
    if (P.aboard && P.air <= 0) wreckBoat();
  },
  hit(p) {
    for (let i = 0; i < 3; i++) {
      if (this.heads[i] <= 0 || !near3(p, V3.add(siren(i), [0, 1.0, 0]), 1.6)) continue;
      this.heads[i]--; legendHurt(this, 1, p);
      return true;
    }
    return false;
  },
  tip: () => 'Shoot the singers. Do not drift onto the rocks',
  draw(inst, push) {
    if (flatDist(P.pos, SIRENS.x, SIRENS.z) > (P.pos[1] < -1 ? 55 : 130)) return;
    for (let i = 0; i < 3; i++) {
      if (this.state === 'fight' && this.heads[i] <= 0) continue;
      if (this.state !== 'waiting' && this.state !== 'fight') continue;
      const p = siren(i);
      p[1] += Math.sin(simTime * 1.6 + i * 2) * 0.15;
      push('siren', inst(p, 1.5, Math.atan2(P.pos[0] - p[0], P.pos[2] - p[2]), 0, 0, 0, [1, 1, 1], 0, MAT.CREATURE, this.state === 'fight' ? 0.35 : 0.1));
    }
  },
});

// ---------------------------------------------------------------- Leviathan: armoured except when it opens its jaws
const LEV = legend({
  name: 'Leviathan', title: 'LEVIATHAN', line: 'Its scales turn every spear. Strike when its jaws glow.', win: 'Leviathan is broken',
  home: LEV_AT, range: 90, max: 100, mark: ['leviathan', -15], mode: 'circle', mt: 0, wait: 5, orbit: 0, aim: [0, 0, 1], struck: false,
  trigger: () => !P.aboard && flatDist(P.pos, LEV_AT.x, LEV_AT.z) < 32 && P.pos[1] < -15,
  start() {
    serpentInit(this, [P.pos[0] + 24, Math.min(P.pos[1] - 6, -18), P.pos[2] + 6], 50, 1.8);
    Object.assign(this, { mode: 'circle', mt: 0, wait: 4, orbit: 0 });
  },
  mouth() { return V3.add(this.p, V3.scl(this.dir, 4.2)); },
  update(dt) {
    this.mt += dt;
    const to = V3.sub(P.pos, this.p), rage = this.hp < 50, floor = floorY(this.p[0], this.p[2]) + 3.5;
    if (this.mode === 'circle') {
      this.orbit += dt * 0.55;
      const goal = [P.pos[0] + Math.cos(this.orbit) * 24, clamp(P.pos[1] + Math.sin(this.t * 0.7) * 5, floor, -5), P.pos[2] + Math.sin(this.orbit) * 24];
      serpentStep(this, V3.sub(goal, this.p), 13, 2.2, dt);
      if ((this.wait -= dt) <= 0) { this.mode = Math.random() < 0.65 ? 'gape' : 'lunge'; this.mt = 0; this.struck = false; this.aim = V3.norm(to); roar(this.mode === 'gape' ? 55 : 110, 1.5, 0.28); }
    } else if (this.mode === 'gape' || this.mode === 'breath') {
      serpentStep(this, to, 1.2, 3, dt);           // holds almost still, jaws open
      this.aim = V3.norm(V3.add(this.aim, V3.scl(V3.sub(V3.norm(V3.sub(P.pos, this.mouth())), this.aim), 1 - Math.exp(-(this.mode === 'gape' ? 3 : rage ? 0.9 : 0.55) * dt))));
      if (this.mode === 'gape' && this.mt > 1.5) { this.mode = 'breath'; this.mt = 0; Sound.play(0.6, 1200, 2.4); }
      else if (this.mode === 'breath') {
        const m = this.mouth(), d = V3.sub(P.pos, m), l = V3.len(d) || 1;
        if (l < 30 && V3.dot(d, this.aim) / l > 0.975) damagePlayer(10, m, 'burn');
        for (let i = 0; i < 4; i++) bubble(V3.add(m, V3.scl(this.aim, Math.random() * 26)), 0.05 + Math.random() * 0.1, V3.scl(this.aim, 6));
        if (this.mt > 2.4) { this.mode = 'circle'; this.mt = 0; this.wait = rage ? 2.5 : 4; this.orbit = Math.atan2(this.p[2] - P.pos[2], this.p[0] - P.pos[0]); }
      }
    } else {                                       // lunge
      if (this.mt < 1) { serpentStep(this, to, 3, 5, dt); this.aim = V3.norm(to); }
      else {
        serpentStep(this, this.aim, rage ? 34 : 26, 6, dt);
        if (!this.struck && near3(this.p, P.pos, 4) && damagePlayer(22, this.p)) { this.struck = true; P.vel = V3.add(P.vel, V3.scl(this.dir, 12)); }
        if (this.mt > 2.2) { this.mode = 'circle'; this.mt = 0; this.wait = rage ? 2 : 4; this.orbit = Math.atan2(this.p[2] - P.pos[2], this.p[0] - P.pos[0]); }
      }
    }
    this.p[1] = clamp(this.p[1], floorY(this.p[0], this.p[2]) + 3, -4);
  },
  hit(p) {
    const open = this.mode === 'gape' || this.mode === 'breath';
    if (open && near3(p, V3.add(this.p, V3.scl(this.dir, 2.2)), 3.4)) { legendHurt(this, 4, p); return true; }
    let touched = near3(p, this.p, 3);
    for (let i = 2; i < this.segs && !touched; i++) touched = near3(p, serpentSeg(this, i), 1.8);
    if (touched && heavyNow) { legendHurt(this, 0.75, p); Sound.tone(300, 0.2, 0.25); }                 // a harpoon cracks the armour
    else if (touched) { spark(p, [0.5, 0.5, 0.55], 5); Sound.tone(700, 0.06, 0.06); }
    return touched;
  },
  tip() { return this.mode === 'breath' ? 'Boiling breath: get out of its path, then shoot the jaws' : this.mode === 'gape' ? 'Its jaws open: shoot now' : this.mode === 'lunge' ? 'It lunges: dash aside' : 'Armoured. Wait for the jaws to open'; },
  draw(inst, push) {
    if (this.state !== 'fight' && this.state !== 'dying') return;
    serpentDraw(this, inst, push, 1.8, 2.6, this.flash > 0 ? [12, 8, 5] : [2.4, 2.6, 3.6], this.mode === 'circle' ? [1.0, 0.7, 0.1] : [1.0, 0.1, 0.05], { head: 'w_levHead', seg: 'w_levSeg' });
    fxAura(this.p, [1.0, 0.45, 0.1], 0.35);
    if (this.state === 'fight' && this.mode === 'lunge' && this.mt < 1) fxLane(inst, push, this.mouth(), this.aim, 36, simTime, [1.0, 0.85, 0.15]);
    if (this.state === 'fight' && (this.mode === 'gape' || this.mode === 'breath')) {
      const m = this.mouth();
      push('orb', inst(m, this.mode === 'gape' ? 0.4 + this.mt * 0.7 : 1.5, 0, 0, 0, 0, [1.0, 0.45, 0.1], 0, MAT.RELIC, 2.5));
      if (this.mode === 'gape') fxVortex(inst, push, m, V3.add(m, this.aim), simTime, [1.0, 0.5, 0.12], 6, 16);
      if (this.mode === 'breath') for (let i = 1; i < 26; i++) {      // a tongue of flame: long licks that fan out and cool
        const k = i / 26, w = Math.sin(i * 1.3 - simTime * 22) * (0.2 + k * 1.6), side = V3.norm(V3.cross(this.aim, [0, 1, 0]));
        fxAt(inst, push, 'w_shard', V3.add(V3.add(m, V3.scl(this.aim, i * 1.05)), V3.scl(side, w)), 1.4 + k * 3.8, V3.add(this.aim, V3.scl(side, w * 0.15)), fxMix([1.0, 1.0, 0.7], [1.0, 0.7, 0.1], k), 3.0 - k * 0.8);
      }
    }
  },
  dying(dt) { serpentDie(this)(dt); },
});

// ---------------------------------------------------------------- Jormungandr: the serpent that rings the world
const JOR = legend({
  name: 'Jörmungandr', title: 'JÖRMUNGANDR', line: 'You reached the edge of the world. Shoot its head, hardest when it rests.', win: 'The World Serpent loosens its coil',
  home: { x: 0, z: 0 }, range: 80, max: 160, mode: 'rear', mt: 0, p: [0, 0, 0], mark0: [0, 0, 0], spit: 3, angle: 0, struck: false,
  trigger: () => Math.hypot(P.pos[0], P.pos[2]) > PLAY_R - 16,
  start() {
    const r = Math.hypot(P.pos[0], P.pos[2]);
    this.home = { x: P.pos[0] * (1 - 22 / r), z: P.pos[2] * (1 - 22 / r) };
    this.angle = Math.atan2(P.pos[2], P.pos[0]);
    this.p = [Math.cos(this.angle) * (PLAY_R - 4), -12, Math.sin(this.angle) * (PLAY_R - 4)];
    Object.assign(this, { mode: 'rear', mt: 0, spit: 3 });
  },
  base() { return [Math.cos(this.angle) * (PLAY_R + 6), -14, Math.sin(this.angle) * (PLAY_R + 6)]; },
  update(dt) {
    this.mt += dt;
    const rage = this.hp < 80, move = (to, k) => { this.p = V3.add(this.p, V3.scl(V3.sub(to, this.p), 1 - Math.exp(-k * dt))); };
    const prey = P.aboard ? boatPoint(0, 1, 0) : P.pos;
    if (this.mode === 'rear') {                    // towers over the prey while a ring marks the spot
      move([lerp(this.base()[0], prey[0], 0.35), clamp(prey[1] + 11, -2, 12), lerp(this.base()[2], prey[2], 0.35)], 2);
      if (this.mt < 1.2) this.mark0 = [...prey];
      if (this.mt > 1.9) { this.mode = 'slam'; this.mt = 0; this.struck = false; Sound.play(0.5, 700, 0.8); }
    } else if (this.mode === 'slam') {
      move(this.mark0, 9);
      if (!this.struck && this.mt > 0.3) {
        this.struck = true; CT.shake = 1; roar(40, 1.2, 0.3);
        if (V3.len(V3.sub(P.pos, this.mark0)) < 5.5) damagePlayer(20, this.mark0, 'slow');
        if (this.mark0[1] > -2) { splash(this.mark0, 150); ripple(this.mark0[0], this.mark0[2], 2, -0.15); if (P.aboard) wreckBoat(); }
        for (let i = 0; i < 60; i++) bubble(V3.add(this.mark0, [(Math.random() - 0.5) * 8, -Math.random() * 3, (Math.random() - 0.5) * 8]), 0.05 + Math.random() * 0.1);
      }
      if (this.mt > 0.6) { this.mode = 'rest'; this.mt = 0; }
    } else {
      this.p[1] += Math.sin(simTime * 3) * 0.3 * dt;
      if (this.mt > (rage ? 2.2 : 3.2)) { this.mode = 'rear'; this.mt = 0; }
    }
    if ((this.spit -= dt) <= 0 && this.mode === 'rear') {
      this.spit = rage ? 1.6 : 3.2;
      for (let s = -2; s <= 2; s++) shoot(this, this.p, V3.add(P.pos, [s * 3.5, Math.abs(s) - 1, -s * 2.5]), 12, 9, [0.5, 1.0, 0.1]);
    }
  },
  hit(p) {
    if (!near3(p, this.p, 4.2)) return false;
    legendHurt(this, this.mode === 'rest' ? 4 : 1.5, p);
    return true;
  },
  tip() { return this.mode === 'rear' ? 'It rears to strike: move off the spikes' : this.mode === 'rest' ? 'Its head rests: shoot now' : 'Brace'; },
  draw(inst, push) {
    // its coils show along the rim of the world whenever you are out that far
    const r = Math.hypot(P.pos[0], P.pos[2]), fighting = this.state !== 'waiting';
    if (!fighting && r < PLAY_R - 80) return;
    const a0 = fighting ? this.angle : Math.atan2(P.pos[2], P.pos[0]), sink = this.state === 'dying' ? this.t * 3 : 0;
    const coil = [];
    for (let i = -22; i <= 22; i++) {
      const a = a0 + i * 3.8 / PLAY_R, along = a * PLAY_R;
      coil.push([Math.cos(a) * (PLAY_R + 9), -3 + Math.sin(along * 0.17 - simTime * 0.7) * 6 - sink, Math.sin(a) * (PLAY_R + 9)]);
    }
    chainInst(inst, push, 'w_jorSeg', coil, 4.2, 4.2, [1.4, 2.6, 1.2], 0.14);
    if (!fighting) return;
    const base = this.base(), head = [this.p[0], this.p[1] - sink, this.p[2]], neck = [];
    const c1 = [base[0], 10, base[2]], c2 = V3.add(head, [(base[0] - head[0]) * 0.4, 9, (base[2] - head[2]) * 0.4]);
    for (let i = 0; i <= 22; i++) neck.push(bez(base, c1, c2, head, i / 22));
    const tint = this.flash > 0 ? [5, 6, 3] : [1.4, 2.6, 1.2];
    chainInst(inst, push, 'w_jorSeg', neck, 3.4, 2.2, tint, 0.16);
    const [yaw, pitch] = dirAngles(V3.sub(this.mode === 'slam' ? this.mark0 : P.pos, head));
    push('w_jorHead', inst(head, 1.6, yaw, pitch, 0, 0, tint, 0, MAT.CREATURE, 0.25));
    fxAura(head, [0.5, 1.0, 0.2], 0.3);
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)], f = V3.norm(V3.sub(P.pos, head));
    for (const s of [-1, 1]) push('orb', inst(V3.add(V3.add(head, V3.scl(f, 4)), V3.add(V3.scl(right, s * 2.6), [0, 2.2, 0])), 0.8, 0, 0, 0, 0, this.mode === 'rear' ? [1, 0.1, 0.05] : [0.8, 1.0, 0.1], 0, MAT.RELIC, 2.4));
    if (this.mode === 'rear') fxCrown(inst, push, this.mark0, 5.2, clamp(this.mt / 1.9, 0.15, 1), [0.7, 1.0, 0.2]);
    if (this.mode === 'slam') fxCrown(inst, push, this.mark0, 5.2, 1, [1.0, 0.9, 0.3]);
  },
});

// ---------------------------------------------------------------- Cetus: sent for whoever robs the sea of its gold
const CET = legend({
  name: 'Cetus', title: 'CETUS', line: 'The gods want their gold back. Shoot its head.', win: 'Cetus founders',
  home: { x: 0, z: 0 }, range: 95, max: 150, p: [0, 0, 0], yaw: 0, mode: 'circle', mt: 0, wait: 5, orbit: 0, dir: [0, 0, 1], struck: false, r: 0, omen: 0,
  trigger(dt) {
    if (P.found < 3 || !clearWater()) return false;
    if (this.omen === 0) toast('<span>You have taken three amphorae. Far off, something bellows.</span>', 5);
    return (this.omen += dt) > 7;
  },
  start() {
    this.home = { x: P.pos[0], z: P.pos[2] };
    this.p = [P.pos[0] + 36, Math.max(floorY(P.pos[0] + 36, P.pos[2]) + 4, -9), P.pos[2]];
    Object.assign(this, { yaw: -Math.PI / 2, mode: 'circle', mt: 0, wait: 4, orbit: 0, omen: 1 });
  },
  fwd() { return [Math.sin(this.yaw), 0, Math.cos(this.yaw)]; },
  head() { return V3.add(this.p, V3.scl(this.fwd(), 8.5)); },
  update(dt) {
    this.mt += dt;
    const to = V3.sub(P.pos, this.p), want = Math.atan2(to[0], to[2]), rage = this.hp < 75;
    const level = clamp(P.pos[1] - 1, floorY(this.p[0], this.p[2]) + 3.5, -2.5);
    this.home.x = lerp(this.home.x, this.p[0], 0.2 * dt); this.home.z = lerp(this.home.z, this.p[2], 0.2 * dt);
    const turn = (k) => { this.yaw += wrapAngle(want - this.yaw) * (1 - Math.exp(-k * dt)); };
    const circle = () => { this.mode = 'circle'; this.mt = 0; this.wait = rage ? 2.5 : 4.5; this.orbit = Math.atan2(this.p[2] - P.pos[2], this.p[0] - P.pos[0]); };
    if (this.mode === 'circle') {
      this.orbit += dt * 0.4;
      const goal = [P.pos[0] + Math.cos(this.orbit) * 26, level, P.pos[2] + Math.sin(this.orbit) * 26];
      const d = V3.sub(goal, this.p), l = V3.len(d) || 1;
      this.p = V3.add(this.p, V3.scl(d, Math.min(1, 11 * dt / l)));
      turn(2);
      if ((this.wait -= dt) <= 0) { this.mode = ['charge', 'wave', 'gulp'][Math.floor(Math.random() * 3)]; this.mt = 0; this.struck = false; this.r = 0; roar(this.mode === 'gulp' ? 40 : 70, 1.6, 0.3); }
    } else if (this.mode === 'charge') {
      if (this.mt < 1.4) { turn(3.5); this.dir = V3.norm(to); }
      else {
        this.p = V3.add(this.p, V3.scl(this.dir, (rage ? 30 : 23) * dt));
        for (let i = 0; i < 4; i++) bubble(V3.add(this.p, [(Math.random() - 0.5) * 7, Math.random() * 3, (Math.random() - 0.5) * 7]), 0.05 + Math.random() * 0.1);
        if (!this.struck && near3(this.head(), P.pos, 5) && damagePlayer(24, this.p, 'stun')) { this.struck = true; P.vel = V3.add(P.vel, V3.scl(this.dir, 14)); if (P.aboard) wreckBoat(); }
        if (!B.wrecked && Math.hypot(this.head()[0] - B.x, this.head()[2] - B.z) < 5 && this.p[1] > -7) wreckBoat();
        if (this.mt > 2.8) circle();
      }
    } else if (this.mode === 'wave') {
      turn(1.5);
      if (this.mt > 1.2) {
        const before = this.r; this.r += (rage ? 20 : 15) * dt;
        const d = V3.len(to);
        if (!this.struck && d >= before - 0.8 && d < this.r + 0.8) { this.struck = true; if (damagePlayer(15, this.p, 'slow')) P.vel = V3.add(P.vel, V3.scl(V3.norm(to), 10)); }
        if (this.r > 45) circle();
      }
    } else {                                       // gulp
      turn(2.5);
      const m = this.head(), d = V3.sub(m, P.pos), l = V3.len(d) || 1;
      if (this.mt > 0.9) {
        if (!P.aboard && l < 40 && P.dashT <= 0) P.vel = V3.add(P.vel, V3.scl(d, (rage ? 18 : 14) * dt / l));
        for (let i = 0; i < 3 && particles.length < MAXP; i++) { const q = V3.add(m, [(Math.random() - 0.5) * 24, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 24]); particles.push({ p: q, v: V3.scl(V3.sub(m, q), 1.4), s: 0.12, life: 0.7, age: 1, kind: 2, col: [0.7, 0.8, 0.9] }); }
        if (!this.struck && l < 5.5 && damagePlayer(24, m)) { this.struck = true; P.vel = V3.scl(d, -15 / l); }
      }
      if (this.mt > 4.4 || this.struck) circle();
    }
    this.p[1] = clamp(this.p[1] + (level - this.p[1]) * (this.mode === 'charge' ? 0 : 1 - Math.exp(-dt)), floorY(this.p[0], this.p[2]) + 3, -2);
    // too big to swim through
    const f = this.fwd(), rel = V3.sub(P.pos, this.p), along = clamp(V3.dot(rel, f), -8, 8), c = V3.add(this.p, V3.scl(f, along)), off = V3.sub(P.pos, c), ol = V3.len(off);
    if (ol < 3.4 && !P.aboard) P.pos = V3.add(c, V3.scl(off, 3.4 / (ol || 1)));
  },
  hit(p) {
    if (near3(p, this.head(), 4.6)) { legendHurt(this, 2, p); return true; }
    const f = this.fwd();
    for (let a = -9; a <= 4; a += 3) if (near3(p, V3.add(this.p, V3.scl(f, a)), 3.2)) { legendHurt(this, 0.5, p); return true; }
    return false;
  },
  tip() { return { circle: 'Shoot the head', charge: 'It charges: dash aside', wave: 'A tail-wave: dash through it', gulp: 'It swallows the sea: dash away' }[this.mode]; },
  draw(inst, push) {
    if (this.state !== 'fight' && this.state !== 'dying') return;
    const p = this.state === 'dying' ? V3.add(this.p, [0, -this.t * 2.5, 0]) : this.p, roll = this.state === 'dying' ? Math.min(this.t, 2.5) : 0;
    const tint = this.flash > 0 ? [8, 5, 4] : [3.6, 0.9, 0.7], pitch = Math.sin(simTime * 1.4) * 0.06;
    push('whale', inst(p, 24, this.yaw, pitch, roll, 0, tint, 0, MAT.CREATURE, 0.14));
    push('cetCrown', inst(p, 24, this.yaw, pitch, roll, 0, [1, 1, 1], 0, MAT.CREATURE, 0.3));
    const f = this.fwd(), right = [f[2], 0, -f[0]];
    for (const s of [-1, 1]) push('orb', inst(V3.add(V3.add(p, V3.scl(f, 7.4)), V3.add(V3.scl(right, s * 2.7), [0, -0.1, 0])), 0.55, 0, 0, 0, 0, this.mode === 'circle' ? [1.0, 0.75, 0.1] : [1, 0.1, 0.05], 0, MAT.RELIC, 2.6));
    if (this.mode === 'wave' && this.mt > 1.2 && this.state === 'fight') {
      const d = V3.norm(V3.sub(P.pos, this.p)), u = V3.norm(V3.cross(d, [0, 1, 0])), v = V3.cross(u, d);
      const c = V3.add(this.p, V3.scl(d, this.r));
      fxBlade(inst, push, c, d, 4 + this.r * 0.3, [0.6, 0.9, 1.0]);
      fxBlade(inst, push, V3.sub(c, V3.scl(d, 3)), d, 3 + this.r * 0.22, [0.3, 0.6, 1.0]);
    }
    if (this.state === 'fight' && this.mode === 'charge' && this.mt < 1.4) fxLane(inst, push, this.head(), this.dir, 40, simTime, [1.0, 0.75, 0.1]);
    if (this.state === 'fight' && this.mode === 'gulp' && this.mt > 0.9) fxVortex(inst, push, this.head(), P.pos, simTime, [0.5, 0.85, 1.0], 24, 30);
    fxAura(this.p, [0.5, 0.85, 1.0], 0.3);
  },
});

// ---------------------------------------------------------------- Tiamat: mother of monsters, rises when her children fall
const TIA_STATUS = ['burn', 'slow', 'stun', 'confuse', 'blind'];       // her five heads: fire, frost, storm, madness, the dark
const TIA_HOME = { x: 320 * MAPK, z: 0 };               // deep water past the drop-off
const TIA = legend({
  name: 'Tiamat', title: 'TIAMAT', line: 'You have slain her children. Take her five heads, then her heart.', win: 'Tiamat falls. The sea is yours',
  home: TIA_HOME, range: 85, max: 130, mark: ['tiamat', -14], necks: [], rise: 0, attack: 3, ringT: 6, r: 0, bolt: null, boltT: 5, omen: 0, struck: false,
  trigger(dt) {
    if (victories() < 4 || flatDist(P.pos, TIA_HOME.x, TIA_HOME.z) > 45) return false;
    if (this.omen === 0) toast('<b class="warn">The sea boils</b><br><span>Their mother has noticed</span>', 4);
    return (this.omen += dt) > 8;
  },
  start() {
    this.rise = 0; this.attack = 5; this.ringT = 8; this.boltT = 7; this.r = 0; this.bolt = null;
    this.necks = [-2, -1, 0, 1, 2].map((k) => ({ k, hp: 20, mode: 'idle', t: 0, target: [0, 0, 0], tip: [0, 0, 0], back: [0, 0, 0], pts: [], struck: false }));
  },
  base() { return [TIA_HOME.x, Math.max(floorY(TIA_HOME.x, TIA_HOME.z), -21) - 14 * (1 - this.rise), TIA_HOME.z]; },
  update(dt) {
    this.rise = Math.min(1, this.rise + dt / 4);
    if (this.rise < 1) CT.shake = Math.max(CT.shake, 0.5);
    const b = this.base(), alive = this.necks.filter((n) => n.hp > 0), rage = alive.length <= 2;
    const yaw = (this.yaw = Math.atan2(P.pos[0] - b[0], P.pos[2] - b[2]));
    const right = [Math.cos(yaw), 0, -Math.sin(yaw)], f = [Math.sin(yaw), 0, Math.cos(yaw)];
    const prey = P.aboard ? boatPoint(0, 1.2, 0) : P.pos;
    const ease = (x) => { const y = clamp(x, 0, 1); return y * y * (3 - 2 * y); };
    const mix = (a, c, k) => [lerp(a[0], c[0], k), lerp(a[1], c[1], k), lerp(a[2], c[2], k)];
    for (const n of this.necks) {
      n.t += dt;
      const root = V3.add(b, V3.add(V3.scl(right, n.k * 1.3), [0, 9, 0]));
      const idle = V3.add(root, V3.add(V3.scl(right, n.k * 3.5 + Math.sin(simTime + n.k) * 1.5), V3.add(V3.scl(f, 6 + Math.cos(simTime * 0.8 + n.k * 2)), [0, 4 - Math.abs(n.k) + Math.sin(simTime * 1.3 + n.k) * 1.2, 0])));
      let tip = idle;
      if (n.hp <= 0) tip = V3.add(root, V3.add(V3.scl(right, n.k * 4), [0, -8, 0]));
      else if (n.mode === 'windup') {
        tip = mix(idle, V3.add(idle, [-f[0] * 4, 4, -f[2] * 4]), ease(n.t)); n.back = tip;
        if (n.t >= 1) { n.mode = 'strike'; n.t = 0; n.struck = false; Sound.play(0.3, 900, 0.4); }
      } else if (n.mode === 'strike') {
        tip = mix(n.back, n.target, Math.pow(clamp(n.t / 0.45, 0, 1), 2));
        if (n.t >= 1) { n.mode = 'recover'; n.t = 0; }
      } else if (n.mode === 'recover') { tip = mix(n.target, idle, ease(n.t / 1.4)); if (n.t >= 1.4) n.mode = 'idle'; }
      const c1 = V3.add(root, [f[0] * 2, 6, f[2] * 2]), c2 = V3.add(tip, [-f[0] * 4, 4, -f[2] * 4]);
      n.pts.length = 0;
      for (let i = 0; i <= 16; i++) n.pts.push(bez(root, c1, c2, tip, i / 16));
      n.tip = n.pts[16];
      if (n.mode === 'strike' && !n.struck && n.hp > 0 && near3(n.tip, prey, 2.8) && damagePlayer(15, n.tip, TIA_STATUS[n.k + 2])) n.struck = true;
    }
    if (this.rise < 1) return;
    if ((this.attack -= dt) <= 0) {
      const free = alive.filter((n) => n.mode === 'idle' && V3.len(V3.sub(prey, this.base())) < 36);
      for (let k = 0; k < 2 && free.length; k++) {
        const n = free.splice(Math.floor(Math.random() * free.length), 1)[0];
        n.target = [...prey]; n.mode = 'windup'; n.t = -k * 0.4;
      }
      this.attack = rage ? 1.4 : 2.4;
    }
    // a ring of force from the heart
    if (this.r === 0 && (this.ringT -= dt) <= 0) { this.r = 0.1; this.struck = false; roar(60, 1.8, 0.3); }
    if (this.r > 0) {
      const before = this.r; this.r += 13 * dt;
      const h = V3.add(b, [0, 7, 0]), d = V3.len(V3.sub(P.pos, h));
      if (!this.struck && d >= before - 0.8 && d < this.r + 0.8) { this.struck = true; damagePlayer(14, h, 'burn'); }
      if (this.r > 50) { this.r = 0; this.ringT = rage ? 4 : 8; }
    }
    // lightning
    if (!this.bolt && (this.boltT -= dt) <= 0) this.bolt = { x: P.pos[0], z: P.pos[2], t: 0, hit: false };
    const q = this.bolt;
    if (q) {
      q.t += dt;
      if (q.t > 1.3 && !q.hit) { q.hit = true; flashNow = 1; Sound.play(0.6, 3000, 0.5); if (Math.hypot(P.pos[0] - q.x, P.pos[2] - q.z) < 3.2) damagePlayer(17, [q.x, P.pos[1] + 2, q.z]); }
      if (q.t > 1.7) { this.bolt = null; this.boltT = rage ? 2.5 : 5; }
    }
    if (P.aboard && P.air <= 0) wreckBoat();
  },
  hit(p) {
    for (const n of this.necks) {
      if (n.hp <= 0 || !near3(p, n.tip, 2.2)) continue;
      const dmg = Math.min(2, n.hp);
      n.hp -= dmg;
      if (n.hp <= 0) { roar(130, 1, 0.22); spark(n.tip, [0.8, 0.2, 0.5], 50); }
      legendHurt(this, dmg, p);
      return true;
    }
    const heads = this.necks.some((n) => n.hp > 0);
    const b = this.base();
    for (const [y, r] of [[4, 4.6], [8.5, 3.2]]) {
      if (!near3(p, V3.add(b, [0, y, 0]), r)) continue;
      if (heads) { spark(p, [0.4, 0.3, 0.5], 4); return true; }     // the heart is guarded while a head lives
      legendHurt(this, 2, p);
      return true;
    }
    return false;
  },
  tip() { return this.bolt && !this.bolt.hit ? 'Lightning: leave the spikes' : this.r > 0 ? 'Dash through the blades' : this.necks.some((n) => n.hp > 0) ? 'Take her heads' : 'Her heart is bare: shoot her body'; },
  draw(inst, push) {
    if (this.state !== 'fight' && this.state !== 'dying') return;
    const sink = this.state === 'dying' ? this.t * 3 : 0, b = V3.add(this.base(), [0, -sink, 0]), yaw = this.yaw || 0;
    push('tiaBody', inst(b, 1, yaw, 0, 0, 0, this.flash > 0 ? [3, 2, 2] : [1, 1, 1], 0, MAT.CREATURE, 0.18));
    const heads = this.necks.some((n) => n.hp > 0);
    const front = V3.add(b, [Math.sin(yaw) * 3.4, 6.5, Math.cos(yaw) * 3.4]);
    push('orb', inst(front, heads ? 0.8 : 1.6 + Math.sin(simTime * 6) * 0.25, 0, 0, 0, 0, heads ? [0.4, 0.1, 0.3] : [1.0, 0.2, 0.6], 0, MAT.RELIC, heads ? 0.8 : 2.6));
    for (const n of this.necks) {
      if (n.pts.length < 2) continue;
      const tint = [4.5, 1.1, 1.3], pts = sink ? n.pts.map((p) => [p[0], p[1] - sink, p[2]]) : n.pts, tip = pts[pts.length - 1];
      chainInst(inst, push, 'w_tiaSeg', pts, 1.4, 0.8, tint, 0.14);
      const [hy, hp] = dirAngles(n.hp <= 0 ? [0, -1, 0] : V3.sub(n.mode === 'strike' ? n.target : P.pos, tip));
      push('w_tiaHead', inst(tip, 1.0, hy, hp, 0, 0, tint, 0, MAT.CREATURE, 0.2));
      if (n.hp > 0) push('orb', inst(V3.add(tip, [0, 1.2, 0]), n.mode === 'windup' ? 0.55 : 0.28, 0, 0, 0, 0, n.mode === 'windup' ? [1, 0.1, 0.05] : [1.0, 0.7, 0.2], 0, MAT.RELIC, 2.2));
    }
    if (this.state !== 'fight') return;
    if (this.r > 0) {
      const h = V3.add(b, [0, 7, 0]), d = V3.norm(V3.sub(P.pos, h)), u = V3.norm(V3.cross(d, [0, 1, 0])), v = V3.cross(u, d);
      fxBladeFan(inst, push, V3.add(h, V3.scl(d, this.r)), d, 2 + this.r * 0.28, 8, simTime * 3, [1.0, 0.4, 0.8]);
    }
    const q = this.bolt;
    if (q && !q.hit) fxCrown(inst, push, [q.x, Math.min(P.pos[1], -0.3) - 1.5, q.z], 3.2, clamp(q.t / 1.3, 0.1, 1), [0.8, 0.6, 1.0]);
    else if (q) { fxBolt(inst, push, [q.x, 14, q.z], [q.x, P.pos[1] - 6, q.z], [0.75, 0.7, 1.0], 11, 1.5); fxStar(inst, push, [q.x, P.pos[1] - 6, q.z], 2.2, [0.8, 0.7, 1.0], simTime); }
    fxAura(V3.add(b, [0, 8, 0]), [1.0, 0.3, 0.7], 0.3);
  },
});
