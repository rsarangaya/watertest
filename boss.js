// The abyss boss: Cthulhu. Models, behaviour, speargun and fight HUD.
// Shares globals with world.js / main.js at run time.
'use strict';

const ABYSS = { x: 0, z: 320 * MAPK, depth: 72 };
const VENTS = [[-14, -10], [14, -10], [-18, 10], [18, 10]].map(([x, z]) => [ABYSS.x + x, ABYSS.z + z]);

// ---------------------------------------------------------------- models
function lumpy(seed, amp, freq) { return (n) => 1 + (noise3d(n[0] * freq + seed, n[1] * freq, n[2] * freq) - 0.5) * amp; }
function bossMeshes() {
  const hide = (n, k) => { const s = 0.55 + noise3d(n[0] * 6, n[1] * 6, n[2] * 6) * 0.8; return [0.11 * s, 0.22 * s, 0.16 * s]; };
  const body = new Mesh();                         // origin on the seabed, facing +z
  body.ellipsoid([0, 3.2, -0.5], [3.4, 4.2, 2.6], hide, 34, 26, lumpy(1, 0.35, 3));       // belly
  body.ellipsoid([0, 7.8, -0.4], [4.3, 3.2, 2.5], hide, 34, 24, lumpy(7, 0.3, 3.5));      // chest
  body.ellipsoid([0, 11.4, 0], [2.3, 2.2, 2.2], hide, 28, 20, lumpy(3, 0.2, 4));          // neck
  body.ellipsoid([0, 14.4, -0.2], [3.3, 3.5, 3.2], hide, 40, 30, lumpy(11, 0.22, 4));     // bulbous head
  body.ellipsoid([0, 12.9, 2.0], [2.2, 1.3, 1.5], hide, 24, 16, lumpy(5, 0.2, 4));        // muzzle
  for (const s of [-1, 1]) {
    body.ellipsoid([s * 1.35, 14.15, 2.55], [1.15, 0.42, 0.75], hide, 16, 10);            // brow ridges
    body.ellipsoid([s * 4.2, 8.8, -0.3], [1.7, 1.5, 1.5], hide, 18, 14, lumpy(2, 0.3, 4));
    const arm = [[s * 4.4, 8.8, -0.2], [s * 6.2, 6.2, 0.6], [s * 6.6, 3.8, 2.8], [s * 6.0, 2.2, 4.8]];
    body.tube(arm, [1.35, 0.95, 0.75, 0.55], 12, [0.09, 0.22, 0.15]);
    for (let c = -1.5; c <= 1.5; c++) {
      const h = [s * 6.0 + c * 0.35, 2.2, 4.8];
      body.tube([h, [h[0] + c * 0.35, 1.7, 5.9], [h[0] + c * 0.55, 0.5, 6.5]], [0.3, 0.2, 0.02], 7, [0.2, 0.24, 0.17]);
    }
  }
  for (let k = 0; k < 9; k++) {                    // ridge of spines down the back
    const y = 17.2 - k * 1.35, z = -2.0 - Math.sin(k / 8 * Math.PI) * 1.2;
    body.tube([[0, y, z], [0, y + 0.5, z - 1.5 + k * 0.05]], [0.35, 0.02], 6, [0.25, 0.3, 0.2]);
  }
  const bone = [0.5, 0.47, 0.34], horn = [0.09, 0.1, 0.08];
  for (const s of [-1, 1]) {
    body.tube([[s * 2.1, 16.4, 0.2], [s * 4.2, 18.2, -0.4], [s * 4.8, 20.4, 0.6], [s * 4.1, 21.8, 2.0]], [0.85, 0.55, 0.3, 0.03], 9, horn);   // great horns
    body.tube([[s * 1.0, 17.3, -0.4], [s * 1.7, 19.4, -1.4], [s * 1.5, 20.6, -1.2]], [0.45, 0.25, 0.02], 7, horn);
    for (let k = 0; k < 3; k++) body.tube([[s * (4.4 + k * 0.4), 9.8 - k * 0.5, -0.4], [s * (5.9 + k * 0.7), 11.8 - k * 0.6, -1.2]], [0.45, 0.02], 6, bone);
    for (let k = 0; k < 4; k++) body.tube([[s * (0.25 + k * 0.4), 11.9, 3.0 - k * 0.22], [s * (0.25 + k * 0.42), 10.7 + k * 0.1, 3.5 - k * 0.25]], [0.17, 0.01], 6, bone);   // fangs
    for (let c = -1.5; c <= 1.5; c++) body.tube([[s * 6.0 + c * 0.9, 0.7, 6.4], [s * 6.0 + c * 1.1, 0.1, 7.6]], [0.17, 0.01], 5, bone);          // claws
  }
  // parts that burn from inside: extra eyes and splits in the hide
  const glow = new Mesh(), lit = [1, 1, 1];
  for (const s of [-1, 1]) {
    for (const [x, y, z, r] of [[2.2, 14.9, 2.5, 0.3], [2.5, 13.8, 2.15, 0.22], [0.75, 15.5, 3.0, 0.24]]) glow.ellipsoid([s * x, y, z], [r, r * 0.6, r * 0.7], lit, 8, 6);
    glow.tube([[s * 0.3, 9.6, 2.35], [s * 1.5, 8.6, 2.2], [s * 1.2, 7.2, 2.3], [s * 2.4, 6.0, 1.85]], [0.07, 0.17, 0.11, 0.02], 5, lit);
    glow.tube([[s * 1.5, 8.6, 2.2], [s * 2.8, 9.3, 1.75]], [0.11, 0.02], 5, lit);
    glow.tube([[s * 1.2, 7.2, 2.3], [s * 0.4, 5.4, 2.2], [s * 1.1, 4.0, 2.45]], [0.09, 0.13, 0.02], 5, lit);
    glow.tube([[s * 5.4, 7.3, 1.1], [s * 6.9, 5.2, 2.0], [s * 7.0, 4.0, 3.4]], [0.04, 0.12, 0.03], 5, lit);
  }
  glow.ellipsoid([0, 11.5, 3.05], [0.75, 0.35, 0.3], lit, 10, 8);     // throat

  const wing = (s) => {
    const m = new Mesh();                          // unit wing, hinge at the origin
    const tips = [[0.35, 1.0], [0.75, 0.78], [1.0, 0.38], [0.92, -0.15], [0.55, -0.3]];
    const elbow = [s * 0.28, 0.42, -0.1];
    m.tube([[0, 0, 0], elbow], [0.055, 0.035], 6, [0.08, 0.18, 0.13]);
    tips.forEach(([x, y], i) => {
      m.tube([elbow, [s * x, y, -0.28]], [0.028, 0.006], 5, [0.1, 0.22, 0.15]);
      const next = tips[i + 1] || [0.05, -0.2];
      const mid = [s * (x + next[0]) * 0.43, (y + next[1]) * 0.43, -0.22];
      m.fin([elbow, [s * x, y, -0.28], mid, [s * next[0], next[1], i < 4 ? -0.28 : -0.05]], [0.06, 0.15, 0.13]);
    });
    return m;
  };
  const seg = new Mesh();
  seg.ellipsoid([0, 0, 0], [0.62, 0.62, 1], (n) => (n[1] < -0.55 && Math.abs(Math.sin(n[2] * 9)) > 0.6 ? [0.55, 0.45, 0.4] : [0.11, 0.27, 0.19]), 12, 10);
  const orb = new Mesh();
  orb.ellipsoid([0, 0, 0], [1, 1, 1], [1, 1, 1], 14, 10);
  const eye = new Mesh();
  eye.ellipsoid([0, 0, 0], [1, 0.62, 0.55], (n) => (Math.abs(n[0]) < 0.14 && n[2] > 0.5 ? [0.05, 0.0, 0.0] : [1, 1, 1]), 28, 18);
  const harpoon = new Mesh();
  harpoon.tube([[0, 0, -0.7], [0, 0, 0.45]], [0.022, 0.022], 6, [0.8, 0.82, 0.85]);
  harpoon.tube([[0, 0, 0.45], [0, 0, 0.75]], [0.07, 0.003], 6, [0.9, 0.9, 0.95]);
  for (const s of [-1, 1]) harpoon.fin([[0, 0, -0.7], [s * 0.09, 0, -0.78], [0, 0, -0.5]], [1.0, 0.35, 0.1]);
  const monolith = new Mesh();                     // unit height, leaning stone slab
  monolith.surface(8, 6, (u, v) => {
    const a = -u * Math.PI * 2 + Math.PI / 4, w = (0.17 - v * 0.06) * (v > 0.96 ? 0.3 : 1);
    const sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    return { p: [Math.cos(a) * sq * w + v * v * 0.05, v, Math.sin(a) * sq * w * 0.55], c: [0.3, 0.4, 0.36] };
  });
  const runes = new Mesh();
  for (let k = 0; k < 6; k++) {
    const y = 0.22 + k * 0.11, z = (0.17 - y * 0.06) * 0.56, x = y * y * 0.05;
    runes.box([x + (k % 2 ? 0.03 : -0.03), y, z], [0.045 - (k % 3) * 0.008, 0, 0], [0, 0.007, 0], [0, 0, 0.004], [1, 1, 1]);
    runes.box([x + (k % 3 - 1) * 0.04, y + 0.035, z], [0.006, 0, 0], [0, 0.028, 0], [0, 0, 0.004], [1, 1, 1]);
  }
  return { cthGlow: glow, cthBody: body, cthWingL: wing(1), cthWingR: wing(-1), cthSeg: seg, orb, cthEye: eye, harpoon, monolith, runes };
}

// ---------------------------------------------------------------- state
const BOSS_X = ABYSS.x, BOSS_Z = ABYSS.z + 10, CT_SCALE = 1.4;
const CT = { state: 'dormant', t: 0, hp: 100, yaw: Math.PI, rise: 0, tentacles: [], attackIn: 4, specialIn: 5, special: null, last: '', flash: 0, shake: 0, defeated: false, phase: 1 };
const spears = [], inks = [];
let spearCool = 0, hurt = 0, mouseFire = false, heavyNow = false, harpCool = 0;     // heavyNow: the spear being resolved is the heavy harpoon

// the oxygen tank is worn for the whole fight: breathing is free, only hits drain it
function hasTank() { return !RAWR || CT.state === 'waking' || CT.state === 'fight' || CT.state === 'dying' || KR.state === 'fight' || KR.state === 'dying' || mythActive(); }

function resetBoss() {
  Object.assign(CT, { state: CT.defeated ? 'dead' : 'dormant', t: 0, hp: 100, rise: 0, attackIn: 2, specialIn: 3, special: null, last: '', flash: 0, shake: 0, phase: 1 });
  // roots are boss-local; idle is where the tip rests
  CT.tentacles = [[-3.6, 7.5, -1.5, -11, 13, 3], [3.6, 7.5, -1.5, 11, 13, 3], [-3, 3, -1, -12, 3, 7], [3, 3, -1, 12, 3, 7]].map((a, i) => ({
    root: [a[0], a[1], a[2]], idle: [a[3], a[4], a[5]], hp: 3, regrow: 0, len: 1, mode: 'idle', t: 0, target: [0, 0, 0], tip: null, pts: [], hit: false, ph: i * 1.7, flash: 0,
  }));
  inks.length = 0;
}
CT.defeated = !RAWR;
resetBoss();

const bossBase = () => [BOSS_X, floorY(BOSS_X, BOSS_Z) - 30 * (1 - CT.rise), BOSS_Z];
function bossWorld(l) {
  const b = bossBase(), s = Math.sin(CT.yaw) * CT_SCALE, c = Math.cos(CT.yaw) * CT_SCALE;
  return [b[0] + c * l[0] + s * l[2], b[1] + l[1] * CT_SCALE, b[2] - s * l[0] + c * l[2]];
}
const eyePos = (s) => bossWorld([s * 1.35, 13.65, 3.05]);

// returns false when the hit is dodged (dashing, or just been hit)
function damagePlayer(amount, from, status) {
  if (SETTINGS.god || P.blackout > 0 || P.dashT > 0 || P.safe > 0) return false;
  if (FFON) { amount = ffTaken(amount, from); if (amount <= 0) return false; }
  P.safe = 0.7;
  P.air = Math.max(0, P.air - amount);
  hurt = 1; CT.shake = Math.max(CT.shake, 0.5);
  const away = V3.norm(V3.sub(P.pos, from));
  P.vel = V3.add(P.vel, V3.scl(away, 7));
  Sound.play(0.5, 500, 0.5);
  if (status && typeof applyStatus === 'function') applyStatus(status);
  return true;
}

function roar(freq, dur, vol) {
  if (!Sound.ctx) return;
  const c = Sound.ctx, t = c.currentTime;
  for (const detune of [1, 1.013, 0.502]) {
    const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(freq * detune * 1.5, t); o.frequency.exponentialRampToValueAtTime(freq * detune * 0.6, t + dur);
    f.type = 'lowpass'; f.frequency.value = 260;
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f).connect(g).connect(c.destination); o.start(t); o.stop(t + dur);
  }
}

// ---------------------------------------------------------------- speargun
addEventListener('mousedown', (e) => { if (e.button === 0 && locked) mouseFire = true; });
addEventListener('mouseup', (e) => { if (e.button === 0) mouseFire = false; });
addEventListener('mousedown', (e) => { if (e.button === 2 && started) pressed.Mouse2 = true; });
addEventListener('contextmenu', (e) => e.preventDefault());

function updateSpears(dt) {
  spearCool -= dt;
  const underwater = P.pos[1] < seaHeight(P.pos[0], P.pos[2], simTime) - 0.3;
  const deck = P.aboard;                      // fire from the helm, or swim and fire above or below the surface
  if (RAWR && !FFON && started && P.blackout <= 0 && (mouseFire || bindDown('fire')) && spearCool <= 0) {
    spearCool = 0.42;
    const f = forward(), right = V3.norm(V3.cross(f, [0, 1, 0]));
    const p = deck ? boatPoint(0, 2.1, 1.2) : V3.add(V3.add(P.pos, V3.scl(right, 0.22)), [0, -0.18, 0]);
    // converge on the point under the crosshair
    const aim = V3.norm(V3.sub(deck ? V3.add(boatCamera(f), V3.scl(f, B.camDist + 14)) : V3.add(P.pos, V3.scl(f, 18)), p));
    spears.push({ p, v: V3.scl(aim, 34), life: 2.2 });
    Sound.play(0.18, 2600, 0.15);
  }
  harpCool -= dt;
  if (RAWR && !FFON && started && P.blackout <= 0 && bindHit('harpoon') && harpCool <= 0) {      // the heavy harpoon: slow to reload, four times the damage, and it bites through armour
    harpCool = 4;
    const f = forward(), right = V3.norm(V3.cross(f, [0, 1, 0]));
    const p = deck ? boatPoint(0, 2.1, 1.2) : V3.add(V3.add(P.pos, V3.scl(right, 0.22)), [0, -0.18, 0]);
    const aim = V3.norm(V3.sub(deck ? V3.add(boatCamera(f), V3.scl(f, B.camDist + 14)) : V3.add(P.pos, V3.scl(f, 18)), p));
    spears.push({ p, v: V3.scl(aim, 52), life: 3, heavy: true });
    Sound.play(0.4, 700, 0.35); CT.shake = Math.max(CT.shake, 0.25);
  }
  for (let i = spears.length - 1; i >= 0; i--) {
    const s = spears[i];
    s.life -= dt;
    s.v = V3.scl(s.v, Math.exp(-0.35 * dt));
    if (s.p[1] > seaHeight(s.p[0], s.p[2], simTime)) s.v[1] -= 6 * dt;       // in the air a spear drops
    const steps = 4;
    for (let k = 0; k < steps && s.life > 0; k++) {
      s.p = V3.add(s.p, V3.scl(s.v, dt / steps));
      heavyNow = !!s.heavy;
      const hitSomething = spearHit(s.p);
      heavyNow = false;
      if (hitSomething) s.life = 0;
      else if (s.p[1] < floorY(s.p[0], s.p[2])) { silt(s.p, 3); s.life = 0; }
    }
    if (s.p[1] < -0.2 && Math.random() < dt * 25) bubble(s.p, 0.006);
    if (s.life <= 0) spears.splice(i, 1);
  }
}

function spark(p, col, n) {
  for (let i = 0; i < n && particles.length < MAXP; i++) particles.push({
    p: [...p], v: [(Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5],
    s: 0.05 + Math.random() * 0.12, life: 0.5 + Math.random() * 0.9, age: 1, kind: 2, col,
  });
}

function spearHit(p) {
  if (krakenHit(p) || mythHit(p) || (RAWR && wildlifeHit(p))) return true;
  if (CT.state !== 'fight') return false;
  const near = (q, r) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 < r * r;
  for (const t of CT.tentacles) {
    if (t.hp <= 0 || !t.tip || !near(t.tip, 1.9)) continue;
    t.hp--; t.flash = 0.25;
    if (SETTINGS.oneShot) { hurtBoss(1000); return true; }
    spark(t.tip, [0.4, 1.0, 0.45], 18); Sound.tone(180, 0.2, 0.25);
    if (t.hp <= 0) {                 // severing hurts it and buys a breather until the limb grows back
      spark(t.tip, [0.3, 0.8, 0.4], 60); roar(95, 1.1, 0.14); CT.shake = 0.6;
      t.regrow = CT.phase === 3 ? 12 : 20;
      hurtBoss(4);
    }
    return true;
  }
  for (const s of [-1, 1]) {
    if (!near(eyePos(s), 1.6)) continue;
    CT.flash = 0.2;
    spark(eyePos(s), [1.0, 0.8, 0.2], 24); Sound.tone(260, 0.22, 0.2);
    hurtBoss(1.5);
    return true;
  }
  // everything else is hide: the spear glances off
  for (const [l, r] of [[[0, 3.2, -0.5], 3.4], [[0, 7.8, -0.4], 3.6], [[0, 11.4, 0], 2.2], [[0, 14.4, -0.2], 3.1]]) {
    if (near(bossWorld(l), r * CT_SCALE)) { spark(p, [0.2, 0.3, 0.25], 4); return true; }
  }
  return false;
}

function hurtBoss(amount) {
  if (heavyNow) amount *= 4;
  CT.hp = Math.max(0, CT.hp - amount);
  if (CT.hp <= 0) {
    CT.state = 'dying'; CT.t = 0; CT.defeated = true; CT.special = null; inks.length = 0; roar(50, 5, 0.3);
    toast('<b class="gold">Cthulhu sinks back into slumber</b><br><span>The deep is yours</span>', 8);
  } else if (CT.phase === 1 && CT.hp <= 66) {
    CT.phase = 2; roar(60, 2.6, 0.24); CT.shake = 1;
    toast('<b class="warn">It grows furious</b><br><span>Tentacles strike in pairs, ink hunts you</span>', 4);
  } else if (CT.phase === 2 && CT.hp <= 33) {
    CT.phase = 3; roar(45, 3, 0.3); CT.shake = 1.2;
    for (const t of CT.tentacles) { t.hp = Math.max(t.hp, 2); t.mode = 'idle'; t.t = 0; }
    toast('<b class="warn">It rages</b><br><span>Every tentacle grows back</span>', 4);
  }
}

// ---------------------------------------------------------------- special attacks
// each has a warning (wind) before it can hurt, then runs for `run` seconds
const SPECIALS = {
  beam:   { wind: 1.1, run: 2.4, tip: 'Its eyes burn red: dash out of the gaze' },
  scream: { wind: 1.2, run: 3.2, tip: 'It draws breath: dash through the spines' },
  inhale: { wind: 0.8, run: 3.8, tip: 'It is pulling you in: dash away' },
  volley: { wind: 0.6, run: 0.1, tip: 'Ink volley: keep moving' },
};
const mouthPos = () => bossWorld([0, 12.2, 3.8]);
const beamEnd = (from, aim) => V3.add(from, V3.scl(V3.norm(V3.sub(aim, from)), 48));
function segDist(p, a, b) {
  const ab = V3.sub(b, a), t = clamp(V3.dot(V3.sub(p, a), ab) / V3.dot(ab, ab), 0, 1);
  return V3.len(V3.sub(p, V3.add(a, V3.scl(ab, t))));
}
function inkShot(from, aim) { inks.push({ p: [...from], v: V3.scl(V3.norm(V3.sub(aim, from)), 10), life: 5 }); }

function updateSpecials(dt) {
  let a = CT.special;
  if (!a) {
    CT.specialIn -= dt;
    if (CT.specialIn > 0) return;
    const pool = Object.keys(SPECIALS).filter((k) => k !== CT.last);
    const kind = pool[Math.floor(Math.random() * pool.length)];
    CT.last = kind;
    a = CT.special = { kind, t: 0, live: false, r: 0, hit: false, aim: V3.add(P.pos, [0, -5, 0]) };
    roar({ beam: 150, scream: 80, inhale: 55, volley: 120 }[kind], SPECIALS[kind].wind + 0.4, 0.16);
  }
  const def = SPECIALS[a.kind], mouth = mouthPos();
  a.t += dt;
  if (!a.live && a.t >= def.wind) {
    a.live = true; a.t = 0;
    if (a.kind === 'scream') { roar(190, 1.6, 0.28); CT.shake = 1; }
    if (a.kind === 'volley') {
      const n = CT.phase === 3 ? 9 : CT.phase === 2 ? 7 : 5;
      const side = V3.norm(V3.cross(V3.sub(P.pos, mouth), [0, 1, 0]));
      for (let k = 0; k < n; k++) inkShot(mouth, V3.add(V3.add(P.pos, V3.scl(side, (k - (n - 1) / 2) * 3.2)), [0, (Math.random() - 0.5) * 4, 0]));
    }
  }
  if (a.kind === 'beam') {            // the gaze creeps after the diver
    const d = V3.sub(P.pos, a.aim), l = V3.len(d), step = (a.live ? [2.8, 3.4, 4.2][CT.phase - 1] : 1.5) * dt;
    a.aim = V3.add(a.aim, V3.scl(d, Math.min(1, step / (l || 1))));
    if (a.live) for (const s of [-1, 1]) {
      const e = eyePos(s);
      if (segDist(P.pos, e, beamEnd(e, a.aim)) < 0.9) { damagePlayer(11, e, 'burn'); break; }
    }
  } else if (a.kind === 'scream' && a.live) {   // a shell of force expanding from the mouth
    const before = a.r;
    a.r += (CT.phase === 3 ? 17 : 13) * dt;
    const d = V3.len(V3.sub(P.pos, mouth));
    if (!a.hit && d >= before - 0.6 && d < a.r + 0.6) {
      a.hit = true;                              // one chance: dash as it arrives
      if (damagePlayer(13, mouth, 'confuse')) P.vel = V3.add(P.vel, V3.scl(V3.norm(V3.sub(P.pos, mouth)), 8));
    }
  } else if (a.kind === 'inhale' && a.live) {
    const d = V3.sub(mouth, P.pos), l = V3.len(d) || 1;
    if (l < 40 && P.dashT <= 0) P.vel = V3.add(P.vel, V3.scl(d, [13, 16, 19][CT.phase - 1] * dt / l));
    for (let i = 0; i < 3 && particles.length < MAXP; i++) {
      const q = V3.add(mouth, V3.scl([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], 26));
      particles.push({ p: q, v: V3.scl(V3.sub(mouth, q), 1.4), s: 0.1, life: 0.7, age: 1, kind: 2, col: [0.25, 0.6, 0.45] });
    }
    if (l < 7.5 && !a.hit && damagePlayer(20, mouth, 'stun')) { a.hit = true; P.vel = V3.scl(d, -14 / l); CT.shake = 1; a.t = def.run; }
  }
  if (a.live && a.t >= def.run) { CT.special = null; CT.specialIn = [3.4, 2.4, 1.4][CT.phase - 1] + Math.random(); }
}

// ---------------------------------------------------------------- behaviour
const bez = (a, b, c, d, t) => {
  const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1, 2].map((i) => k[0] * a[i] + k[1] * b[i] + k[2] * c[i] + k[3] * d[i]);
};
const SEGS_T = 20, REACH = 31;

function updateTentacle(t, dt) {
  t.t += dt; t.flash -= dt;
  const rate = [1.2, 1.4, 1.7][CT.phase - 1];
  const root = bossWorld(t.root);
  const sway = [Math.sin(simTime * 0.8 + t.ph) * 1.8, Math.sin(simTime * 1.1 + t.ph * 2) * 1.6, Math.cos(simTime * 0.7 + t.ph) * 1.8];
  const idle = V3.add(bossWorld(t.idle), sway);
  idle[1] = Math.max(idle[1], floorY(idle[0], idle[2]) + 1.2);
  let tip = idle;
  const ease = (x) => { const y = clamp(x, 0, 1); return y * y * (3 - 2 * y); };
  if (t.mode === 'windup') {             // rears back and glows: time to move
    const back = V3.add(V3.add(root, V3.scl(V3.sub(root, t.target), 0.3)), [0, 9, 0]);
    const w = ease(t.t * rate / 1.3);
    tip = [0, 1, 2].map((i) => lerp(idle[i], back[i], w));
    t.back = tip;
    if (t.t * rate >= 1.3) { t.mode = 'strike'; t.t = 0; t.hit = false; Sound.play(0.35, 900, 0.5); }
  } else if (t.mode === 'strike') {
    const w = Math.pow(clamp(t.t * rate / 0.45, 0, 1), 2);
    tip = [0, 1, 2].map((i) => lerp(t.back[i], t.target[i], w));
    if (t.t * rate >= 0.8) { t.mode = 'recover'; t.t = 0; if (t.target[1] < floorY(t.target[0], t.target[2]) + 2) { silt(t.target, 30); CT.shake = 0.45; } }
  } else if (t.mode === 'recover') {     // slow to pull back: the best moment to shoot the sac
    const w = ease((t.t - 0.7) / 1.4);
    tip = [0, 1, 2].map((i) => lerp(t.target[i], idle[i], w));
    if (t.t >= 2.1) { t.mode = 'idle'; t.t = 0; }
  }
  t.len += ((t.hp > 0 ? 1 : 0.3) - t.len) * (1 - Math.exp(-2 * dt));
  const c1 = V3.add(root, V3.add(bossWorld([t.root[0] * 2.2, t.root[1] + 3, t.root[2] - 2]).map((v, i) => v - bossWorld(t.root)[i]), V3.scl(sway, 0.8)));
  const c2 = V3.add(tip, [-sway[2] * 1.5, t.mode === 'strike' ? 4 : 2.5 + sway[1], sway[0] * 1.5]);
  t.pts.length = 0;
  for (let i = 0; i <= SEGS_T; i++) {
    const p = bez(root, c1, c2, tip, i / SEGS_T * t.len);
    const wig = Math.sin(i * 0.7 - simTime * 3 + t.ph) * 0.35 * Math.sin(Math.PI * i / SEGS_T);
    t.pts.push([p[0] + wig, p[1] + wig * 0.5, p[2] - wig]);
  }
  t.tip = t.pts[SEGS_T];
  if (t.mode === 'strike' && !t.hit && t.hp > 0) {
    for (let i = 7; i <= SEGS_T; i++) {
      if (V3.len(V3.sub(t.pts[i], P.pos)) < 2.3 - i / SEGS_T * 0.8) { t.hit = true; damagePlayer(14, t.pts[i], 'slow'); break; }
    }
  }
}

function updateBoss(dt) {
  P.safe -= dt;
  hurt = Math.max(0, hurt - dt * 1.8);
  CT.shake = Math.max(0, CT.shake - dt * 0.9);
  CT.flash -= dt;
  updateSpears(dt);
  const dist = Math.hypot(P.pos[0] - ABYSS.x, P.pos[2] - ABYSS.z);

  // air vents on the seabed of the sunken city
  for (const [vx, vz] of VENTS) {
    if (Math.hypot(P.pos[0] - vx, P.pos[2] - vz) > 45) continue;
    const y = floorY(vx, vz);
    if (Math.random() < dt * 22) bubble([vx + (Math.random() - 0.5) * 0.8, y + 0.2, vz + (Math.random() - 0.5) * 0.8], 0.02 + Math.random() * 0.05, [0, 0.5, 0]);
    if (Math.hypot(P.pos[0] - vx, P.pos[2] - vz) < 2.2 && P.pos[1] < y + 9 && P.air > 0) P.air = Math.min(100, P.air + dt * 22);
  }

  if ((CT.state === 'fight' || CT.state === 'waking') && (P.blackout > 0 || dist > 85 || P.aboard)) { resetBoss(); return; }

  if (CT.state === 'dormant') {
    if (started && !P.aboard && canStart() && dist < 34 && P.pos[1] < -52) {
      CT.state = 'waking'; CT.t = 0; P.torch = true; P.air = 100; roar(55, 5, 0.28);
      toast('<b class="warn">Something stirs beneath the city</b><br><span>Torch on. Hold the left button (or R) to fire your speargun.</span>', 6);
    }
    return;
  }
  if (CT.state === 'dead') return;
  CT.t += dt;
  const want = Math.atan2(P.pos[0] - BOSS_X, P.pos[2] - BOSS_Z);
  if (CT.state !== 'dying') CT.yaw += wrapAngle(want - CT.yaw) * (1 - Math.exp(-(CT.special?.kind === 'beam' ? 0.5 : 1.8) * dt));
  if (CT.state === 'waking') {
    CT.rise = clamp(CT.t / 6, 0, 1);
    CT.rise *= CT.rise * (3 - 2 * CT.rise);
    CT.shake = Math.max(CT.shake, 0.4);
    if (Math.random() < dt * 30) silt([BOSS_X + (Math.random() - 0.5) * 14, floorY(BOSS_X, BOSS_Z) + 0.5, BOSS_Z + (Math.random() - 0.5) * 12], 4);
    if (CT.t >= 6) { CT.state = 'fight'; CT.t = 0; toast('<b class="warn">CTHULHU WAKES</b><br><span>Shoot its eyes. Dash with right click or V to dodge.<br>Oxygen tank on: bubble vents repair damage.</span>', 5); }
  } else if (CT.state === 'dying') {
    CT.rise = Math.max(0, 1 - CT.t / 7);
    CT.shake = Math.max(CT.shake, 0.5);
    if (Math.random() < dt * 20) spark(bossWorld([(Math.random() - 0.5) * 8, 4 + Math.random() * 12, 2]), [0.4, 1.0, 0.5], 6);
    if (CT.t > 7) CT.state = 'dead';
  }
  for (const t of CT.tentacles) updateTentacle(t, dt);

  if (CT.state !== 'fight') return;
  if ((CT.beat = (CT.beat || 0) - dt) <= 0) {
    CT.beat = [1.5, 1.1, 0.75][CT.phase - 1];
    Sound.tone(48, 0.5, 0.25); Sound.tone(40, 0.4, 0.3, 0.2); CT.shake = Math.max(CT.shake, 0.12 * CT.phase);
  }
  if (Math.random() < dt * 10 * CT.phase && particles.length < MAXP) particles.push({ p: bossWorld([(Math.random() - 0.5) * 11, Math.random() * 14, -2 - Math.random() * 2]), v: [0, 0.7, 0], s: 0.7 + Math.random(), life: 2.5, age: 1, kind: 2, col: [0.01, 0.01, 0.015], dense: true });
  // severed limbs grow back
  for (const t of CT.tentacles) if (t.hp <= 0 && (t.regrow -= dt) <= 0) { t.hp = 2; t.mode = 'idle'; t.t = 0; }
  // lash out; from the second phase, often two at once
  CT.attackIn -= dt;
  if (CT.attackIn <= 0) {
    const free = CT.tentacles.filter((t) => t.hp > 0 && t.mode === 'idle');
    const n = CT.phase === 1 ? 1 : CT.phase === 2 ? (Math.random() < 0.5 ? 2 : 1) : 2;
    for (let k = 0; k < n && free.length; k++) {
      const t = free.splice(Math.floor(Math.random() * free.length), 1)[0];
      const root = bossWorld(t.root), lead = V3.add(P.pos, V3.scl(P.vel, 0.4 + k * 0.5)), d = V3.sub(lead, root), l = V3.len(d);
      t.target = V3.add(root, V3.scl(d, Math.min(1.08, REACH / l)));
      t.mode = 'windup'; t.t = -k * 0.25;
    }
    CT.attackIn = [1.8, 1.5, 1.0][CT.phase - 1] + Math.random() * 0.6;
  }
  updateSpecials(dt);
  for (let i = inks.length - 1; i >= 0; i--) {
    const q = inks[i];
    q.life -= dt;
    if (CT.phase > 1 && q.life > 3) q.v = V3.scl(V3.norm(V3.add(q.v, V3.scl(V3.norm(V3.sub(P.pos, q.p)), 9 * dt))), 10);
    q.p = V3.add(q.p, V3.scl(q.v, dt));
    if (particles.length < MAXP) particles.push({ p: [...q.p], v: [0, 0, 0], s: 0.35, life: 0.9, age: 1, kind: 2, col: [0.01, 0.0, 0.02], dense: true });
    if (V3.len(V3.sub(q.p, P.pos)) < 1.3 && damagePlayer(9, q.p, 'blind')) {
      for (let k = 0; k < 45 && particles.length < MAXP; k++) particles.push({ p: [P.pos[0] + (Math.random() - 0.5) * 3, P.pos[1] + (Math.random() - 0.5) * 2, P.pos[2] + (Math.random() - 0.5) * 3], v: [0, 0, 0], s: 0.3 + Math.random() * 0.4, life: 2 + Math.random(), age: 1, kind: 2, col: [0.01, 0.0, 0.02], dense: true });
      q.life = 0;
    }
    if (q.life <= 0) inks.splice(i, 1);
  }
  // the body is solid
  for (const [l, r] of [[[0, 3.2, -0.5], 3.8], [[0, 7.8, -0.4], 4], [[0, 11.4, 0], 2.7], [[0, 14.4, -0.2], 3.6]]) {
    const c = bossWorld(l), d = V3.sub(P.pos, c), len = V3.len(d);
    if (len < r * CT_SCALE) P.pos = V3.add(c, V3.scl(d, r * CT_SCALE / (len || 1)));
  }
}

// ---------------------------------------------------------------- drawing
function bossInstances(inst, push) {
  for (const s of spears) {
    const d = V3.norm(s.v);
    push('harpoon', inst(s.p, s.heavy ? 2.2 : 1, Math.atan2(d[0], d[2]), Math.asin(clamp(d[1], -1, 1)), 0, 0, s.heavy ? [1.6, 1.1, 0.5] : [1, 1, 1], 0, MAT.CREATURE, s.heavy ? 1.4 : 0.5));
  }
  for (const q of inks) fxShot(inst, push, q.p, q.v, [0.5, 0.12, 0.8], 0.55);
  // vent glow
  for (const [vx, vz] of VENTS) if (Math.hypot(P.pos[0] - vx, P.pos[2] - vz) < 55) push('orb', inst([vx, floorY(vx, vz), vz], 0.7, 0, 0, 0, 0, [0.35, 0.8, 1.0], 0, MAT.RELIC, 0.5));
  if (CT.state === 'dormant' || CT.state === 'dead' || Math.hypot(P.pos[0] - BOSS_X, P.pos[2] - BOSS_Z) > 90) return;
  const tint = CT.flash > 0 ? [3, 2, 1.6] : [1, 1, 1];
  push('cthBody', inst(bossBase(), CT_SCALE, CT.yaw, 0, Math.sin(simTime * 0.6) * 0.015, 0, tint, 0, MAT.CREATURE, 0.12));
  const heat = [[0.35, 1.0, 0.45], [1.0, 0.55, 0.05], [1.0, 0.08, 0.04]][CT.phase - 1];
  push('cthGlow', inst(bossBase(), CT_SCALE, CT.yaw, 0, Math.sin(simTime * 0.6) * 0.015, 0, heat, 0, MAT.RELIC, 1.1 + 0.9 * Math.max(0, Math.sin(simTime * (1 + CT.phase * 1.6))) ** 3));
  for (const s of [1, -1]) push(s > 0 ? 'cthWingL' : 'cthWingR', inst(bossWorld([s * 3, 9.5, -2]), 19, CT.yaw, 0, s * Math.sin(simTime * 0.9) * 0.12, ANIM.WING, [1, 1, 1], 1.3, MAT.PLANT, 0.1));
  const a = CT.special, gaze = a?.kind === 'beam';
  for (const s of [-1, 1]) push('cthEye', inst(eyePos(s), gaze ? 1.4 : 1.15, CT.yaw, 0, s * 0.22, 0, gaze ? [1.0, 0.12, 0.04] : [1.0, 0.72, 0.08], 0, MAT.CREATURE, gaze ? 2.4 : 1.6));
  if (gaze) for (const s of [-1, 1]) {
    // thin dotted sight line while charging, solid beam once live
    const e = eyePos(s), end = beamEnd(e, a.aim);
    if (a.live) { fxBeam(inst, push, e, end, 0.75, [1.0, 0.15, 0.06], simTime); fxStar(inst, push, end, 3.2, [1.0, 0.45, 0.1], simTime); }
    else { fxBeam(inst, push, e, end, 0.1, [1.0, 0.2, 0.08], simTime); fxVortex(inst, push, e, end, simTime, [1.0, 0.3, 0.1], 4, 10); }
  }
  if (a?.kind === 'scream') {
    const m = mouthPos();
    if (a.live) fxShell(inst, push, m, P.pos, a.r, 0.95, [0.4, 1.0, 0.7], 64);
    else fxVortex(inst, push, m, P.pos, simTime, [0.4, 1.0, 0.7], 7, 16);
  }
  if (a?.kind === 'inhale' && a.live) fxVortex(inst, push, mouthPos(), P.pos, simTime, [0.3, 0.9, 0.6], 26, 36);
  if (CT.state === 'fight') fxAura(bossWorld([0, 10, 0]), heat, 0.4);
  const chain = (pts, r0, r1, emi) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], d = V3.sub(b, a), l = V3.len(d) || 1;
      const size = Math.max(lerp(r0, r1, i / (pts.length - 1)) * 1.6, l * 0.75);
      push('cthSeg', inst([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], size, Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / l, -1, 1)), 0, 0, [1, 1, 1], 0, MAT.CREATURE, emi));
    }
  };
  for (const t of CT.tentacles) {
    if (!t.tip) continue;
    chain(t.pts, 1.55, 0.35, 0.1);
    if (t.hp <= 0) continue;
    const charging = t.mode === 'windup';
    const col = t.flash > 0 ? [1, 1, 1] : charging ? [1.0, 0.18, 0.08] : [0.35, 1.0, 0.4];
    push('orb', inst(t.tip, 0.95 + Math.sin(simTime * (charging ? 18 : 3) + t.ph) * 0.1, 0, 0, 0, 0, col, 0, MAT.RELIC, charging ? 1.6 : 0.9));
  }
  // writhing face tentacles
  for (let k = 0; k < 11; k++) {
    const x = (k - 5) * 0.42, len = 7.6 - Math.abs(k - 5) * 0.55;
    const pts = [];
    for (let i = 0; i <= 9; i++) {
      const u = i / 9;
      pts.push(bossWorld([x * (1 + u * 0.8) + Math.sin(simTime * 1.7 + k * 1.3 + u * 5) * u * 0.8, 12.5 - u * len, 3.0 + Math.sin(u * 3) * 1.3 + Math.cos(simTime * 1.3 + k + u * 4) * u * 0.7]));
    }
    chain(pts, 0.66, 0.1, 0.12);
  }
}

function bossCameraShake(eye) {
  if (CT.shake <= 0) return eye;
  const a = CT.shake * 0.12;
  return [eye[0] + (Math.random() - 0.5) * a, eye[1] + (Math.random() - 0.5) * a, eye[2] + (Math.random() - 0.5) * a];
}

function updateBossHUD() {
  const fighting = CT.state === 'fight';
  $('boss').style.display = fighting ? 'block' : 'none';
  $('bossName').textContent = 'CTHULHU';
  $('bossFill').style.width = CT.hp + '%';
  $('bossTip').textContent = CT.special ? SPECIALS[CT.special.kind].tip : 'Shoot the eyes. Severing a tentacle hurts it too';
  $('cross').style.display = RAWR && started ? 'block' : 'none';
  $('hurt').style.opacity = hurt * 0.8;
}
