// The abyss boss: Cthulhu. Models, behaviour, speargun and fight HUD.
// Shares globals with world.js / main.js at run time.
'use strict';

const ABYSS = { x: 0, z: 170, depth: 72 };
const VENTS = [[-14, 160], [14, 160], [-18, 180], [18, 180]];

// ---------------------------------------------------------------- models
function lumpy(seed, amp, freq) { return (n) => 1 + (noise3d(n[0] * freq + seed, n[1] * freq, n[2] * freq) - 0.5) * amp; }
function bossMeshes() {
  const hide = (n, k) => { const s = 0.55 + noise3d(n[0] * 6, n[1] * 6, n[2] * 6) * 0.8; return [0.13 * s, 0.3 * s, 0.21 * s]; };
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
  return { cthBody: body, cthWingL: wing(1), cthWingR: wing(-1), cthSeg: seg, orb, cthEye: eye, harpoon, monolith, runes };
}

// ---------------------------------------------------------------- state
const BOSS_X = 0, BOSS_Z = 180;
const CT = { state: 'dormant', t: 0, hp: 100, yaw: Math.PI, rise: 0, tentacles: [], attackIn: 4, inkIn: 7, flash: 0, shake: 0, defeated: false, phase: 1 };
const spears = [], inks = [];
let spearCool = 0, hurt = 0, mouseFire = false;

function resetBoss() {
  Object.assign(CT, { state: CT.defeated ? 'dead' : 'dormant', t: 0, hp: 100, rise: 0, attackIn: 3, inkIn: 8, flash: 0, shake: 0, phase: 1 });
  // roots are boss-local; idle is where the tip rests
  CT.tentacles = [[-3.6, 7.5, -1.5, -11, 13, 3], [3.6, 7.5, -1.5, 11, 13, 3], [-3, 3, -1, -12, 3, 7], [3, 3, -1, 12, 3, 7]].map((a, i) => ({
    root: [a[0], a[1], a[2]], idle: [a[3], a[4], a[5]], hp: 3, len: 1, mode: 'idle', t: 0, target: [0, 0, 0], tip: null, pts: [], hit: false, ph: i * 1.7, flash: 0,
  }));
  inks.length = 0;
}
resetBoss();

const bossBase = () => [BOSS_X, floorY(BOSS_X, BOSS_Z) - 20 * (1 - CT.rise), BOSS_Z];
function bossWorld(l) {
  const b = bossBase(), s = Math.sin(CT.yaw), c = Math.cos(CT.yaw);
  return [b[0] + c * l[0] + s * l[2], b[1] + l[1], b[2] - s * l[0] + c * l[2]];
}
const eyePos = (s) => bossWorld([s * 1.35, 13.65, 3.05]);

function damagePlayer(amount, from) {
  if (P.blackout > 0) return;
  P.air = Math.max(0, P.air - amount);
  hurt = 1; CT.shake = Math.max(CT.shake, 0.5);
  const away = V3.norm(V3.sub(P.pos, from));
  P.vel = V3.add(P.vel, V3.scl(away, 7));
  Sound.play(0.5, 500, 0.5);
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

function updateSpears(dt) {
  spearCool -= dt;
  const underwater = P.pos[1] < seaHeight(P.pos[0], P.pos[2], simTime) - 0.3;
  if (started && !P.aboard && underwater && P.blackout <= 0 && (mouseFire || keys.KeyR) && spearCool <= 0) {
    spearCool = 0.42;
    const f = forward(), right = V3.norm(V3.cross(f, [0, 1, 0]));
    const p = V3.add(V3.add(P.pos, V3.scl(right, 0.22)), [0, -0.18, 0]);
    // converge on the point under the crosshair
    const aim = V3.norm(V3.sub(V3.add(P.pos, V3.scl(f, 18)), p));
    spears.push({ p, v: V3.scl(aim, 34), life: 2.2 });
    Sound.play(0.18, 2600, 0.15);
  }
  for (let i = spears.length - 1; i >= 0; i--) {
    const s = spears[i];
    s.life -= dt;
    s.v = V3.scl(s.v, Math.exp(-0.35 * dt));
    const steps = 4;
    for (let k = 0; k < steps && s.life > 0; k++) {
      s.p = V3.add(s.p, V3.scl(s.v, dt / steps));
      if (spearHit(s.p)) s.life = 0;
      else if (s.p[1] < floorY(s.p[0], s.p[2])) { silt(s.p, 3); s.life = 0; }
    }
    if (Math.random() < dt * 25) bubble(s.p, 0.006);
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
  if (CT.state !== 'fight') return false;
  const near = (q, r) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 < r * r;
  for (const t of CT.tentacles) {
    if (t.hp <= 0 || !t.tip || !near(t.tip, 1.5)) continue;
    t.hp--; t.flash = 0.25;
    spark(t.tip, [0.4, 1.0, 0.45], 18); Sound.tone(180, 0.2, 0.25);
    if (t.hp <= 0) {
      spark(t.tip, [0.3, 0.8, 0.4], 60); roar(95, 1.1, 0.14); CT.shake = 0.6;
      if (CT.phase === 1 && CT.tentacles.every((x) => x.hp <= 0)) {
        CT.phase = 2; roar(60, 2.6, 0.22);
        toast('<b class="warn">Its eyes open</b><br><span>Shoot the eyes</span>', 4);
      }
    }
    return true;
  }
  for (const s of [-1, 1]) {
    if (!near(eyePos(s), CT.phase > 1 ? 1.25 : 0.9)) continue;
    if (CT.phase === 1) { Sound.tone(90, 0.1, 0.1); return true; }
    CT.hp = Math.max(0, CT.hp - 4); CT.flash = 0.2;
    spark(eyePos(s), [1.0, 0.8, 0.2], 24); Sound.tone(260, 0.22, 0.2);
    if (CT.phase === 2 && CT.hp <= 40) {
      CT.phase = 3; roar(70, 2.4, 0.25); CT.shake = 1;
      for (const t of CT.tentacles.slice(0, 2)) { t.hp = 2; t.mode = 'idle'; t.t = 0; }
      toast('<b class="warn">It rages</b><br><span>Two tentacles grow back</span>', 4);
    }
    if (CT.hp <= 0) {
      CT.state = 'dying'; CT.t = 0; CT.defeated = true; roar(50, 5, 0.3); inks.length = 0;
      toast('<b class="gold">Cthulhu sinks back into slumber</b><br><span>The deep is yours</span>', 8);
    }
    return true;
  }
  // everything else is hide: the spear glances off
  for (const [l, r] of [[[0, 3.2, -0.5], 3.4], [[0, 7.8, -0.4], 3.6], [[0, 11.4, 0], 2.2], [[0, 14.4, -0.2], 3.1]]) {
    if (near(bossWorld(l), r)) { spark(p, [0.2, 0.3, 0.25], 4); return true; }
  }
  return false;
}

// ---------------------------------------------------------------- behaviour
const bez = (a, b, c, d, t) => {
  const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1, 2].map((i) => k[0] * a[i] + k[1] * b[i] + k[2] * c[i] + k[3] * d[i]);
};
const SEGS_T = 20, REACH = 24;

function updateTentacle(t, dt) {
  t.t += dt; t.flash -= dt;
  const rate = CT.phase === 3 ? 1.35 : 1;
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
      if (V3.len(V3.sub(t.pts[i], P.pos)) < 1.9 - i / SEGS_T * 0.7) { t.hit = true; damagePlayer(14, t.pts[i]); break; }
    }
  }
}

function updateBoss(dt) {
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
    if (started && !P.aboard && dist < 34 && P.pos[1] < -52) {
      CT.state = 'waking'; CT.t = 0; P.torch = true; roar(55, 5, 0.28);
      toast('<b class="warn">Something stirs beneath the city</b><br><span>Torch on. Hold the left button (or R) to fire your speargun.</span>', 6);
    }
    return;
  }
  if (CT.state === 'dead') return;
  CT.t += dt;
  const want = Math.atan2(P.pos[0] - BOSS_X, P.pos[2] - BOSS_Z);
  if (CT.state !== 'dying') CT.yaw += wrapAngle(want - CT.yaw) * (1 - Math.exp(-0.8 * dt));
  if (CT.state === 'waking') {
    CT.rise = clamp(CT.t / 6, 0, 1);
    CT.rise *= CT.rise * (3 - 2 * CT.rise);
    CT.shake = Math.max(CT.shake, 0.4);
    if (Math.random() < dt * 30) silt([BOSS_X + (Math.random() - 0.5) * 14, floorY(BOSS_X, BOSS_Z) + 0.5, BOSS_Z + (Math.random() - 0.5) * 12], 4);
    if (CT.t >= 6) { CT.state = 'fight'; CT.t = 0; toast('<b class="warn">CTHULHU WAKES</b><br><span>Shoot the glowing sacs on its tentacles. Refill at the bubble vents.</span>', 5); }
  } else if (CT.state === 'dying') {
    CT.rise = Math.max(0, 1 - CT.t / 7);
    CT.shake = Math.max(CT.shake, 0.5);
    if (Math.random() < dt * 20) spark(bossWorld([(Math.random() - 0.5) * 8, 4 + Math.random() * 12, 2]), [0.4, 1.0, 0.5], 6);
    if (CT.t > 7) CT.state = 'dead';
  }
  for (const t of CT.tentacles) updateTentacle(t, dt);

  if (CT.state !== 'fight') return;
  // choose a tentacle to lash out
  CT.attackIn -= dt;
  if (CT.attackIn <= 0) {
    const free = CT.tentacles.filter((t) => t.hp > 0 && t.mode === 'idle');
    if (free.length) {
      const t = free[Math.floor(Math.random() * free.length)];
      const root = bossWorld(t.root), lead = V3.add(P.pos, V3.scl(P.vel, 0.4)), d = V3.sub(lead, root), l = V3.len(d);
      t.target = V3.add(root, V3.scl(d, Math.min(1.08, REACH / l)));
      t.mode = 'windup'; t.t = 0;
    }
    CT.attackIn = [2.6, 2.4, 1.5][CT.phase - 1] + Math.random() * 0.8;
  }
  // ink: slow dark blobs that can be out-swum
  CT.inkIn -= dt;
  if (CT.inkIn <= 0) {
    CT.inkIn = [8, 4.2, 3][CT.phase - 1];
    const m = bossWorld([0, 12.2, 3.8]);
    for (let k = 0; k < (CT.phase === 3 ? 3 : 1); k++) {
      const aim = V3.add(P.pos, [(Math.random() - 0.5) * k * 5, (Math.random() - 0.5) * k * 3, (Math.random() - 0.5) * k * 5]);
      inks.push({ p: [...m], v: V3.scl(V3.norm(V3.sub(aim, m)), 9), life: 5 });
    }
    roar(120, 0.7, 0.08);
  }
  for (let i = inks.length - 1; i >= 0; i--) {
    const q = inks[i];
    q.life -= dt; q.p = V3.add(q.p, V3.scl(q.v, dt));
    if (particles.length < MAXP) particles.push({ p: [...q.p], v: [0, 0, 0], s: 0.35, life: 0.9, age: 1, kind: 2, col: [0.01, 0.0, 0.02], dense: true });
    if (V3.len(V3.sub(q.p, P.pos)) < 1.3) {
      damagePlayer(9, q.p);
      for (let k = 0; k < 45 && particles.length < MAXP; k++) particles.push({ p: [P.pos[0] + (Math.random() - 0.5) * 3, P.pos[1] + (Math.random() - 0.5) * 2, P.pos[2] + (Math.random() - 0.5) * 3], v: [0, 0, 0], s: 0.3 + Math.random() * 0.4, life: 2 + Math.random(), age: 1, kind: 2, col: [0.01, 0.0, 0.02], dense: true });
      q.life = 0;
    }
    if (q.life <= 0) inks.splice(i, 1);
  }
  // the body is solid
  for (const [l, r] of [[[0, 3.2, -0.5], 3.8], [[0, 7.8, -0.4], 4], [[0, 11.4, 0], 2.7], [[0, 14.4, -0.2], 3.6]]) {
    const c = bossWorld(l), d = V3.sub(P.pos, c), len = V3.len(d);
    if (len < r) P.pos = V3.add(c, V3.scl(d, r / (len || 1)));
  }
}

// ---------------------------------------------------------------- drawing
function bossInstances(inst, push) {
  for (const s of spears) {
    const d = V3.norm(s.v);
    push('harpoon', inst(s.p, 1, Math.atan2(d[0], d[2]), Math.asin(clamp(d[1], -1, 1)), 0, 0, [1, 1, 1], 0, MAT.CREATURE, 0.5));
  }
  for (const q of inks) push('orb', inst(q.p, 0.55, 0, 0, 0, 0, [0.03, 0.01, 0.05], 0, MAT.CREATURE, 0));
  // vent glow
  for (const [vx, vz] of VENTS) if (Math.hypot(P.pos[0] - vx, P.pos[2] - vz) < 55) push('orb', inst([vx, floorY(vx, vz), vz], 0.7, 0, 0, 0, 0, [0.35, 0.8, 1.0], 0, MAT.RELIC, 0.5));
  if (CT.state === 'dormant' || CT.state === 'dead' || Math.hypot(P.pos[0] - BOSS_X, P.pos[2] - BOSS_Z) > 90) return;
  const tint = CT.flash > 0 ? [3, 2, 1.6] : [1, 1, 1];
  push('cthBody', inst(bossBase(), 1, CT.yaw, 0, Math.sin(simTime * 0.6) * 0.015, 0, tint, 0, MAT.CREATURE, 0.12));
  for (const s of [1, -1]) push(s > 0 ? 'cthWingL' : 'cthWingR', inst(bossWorld([s * 3, 9.5, -2]), 11, CT.yaw, 0, s * Math.sin(simTime * 0.9) * 0.12, ANIM.WING, [1, 1, 1], 1.3, MAT.PLANT, 0.1));
  const open = CT.phase > 1;
  for (const s of [-1, 1]) push('cthEye', inst(eyePos(s), open ? 0.8 : 0.55, CT.yaw, open ? 0 : 0.5, s * 0.22, 0, open ? [1.0, 0.72, 0.08] : [0.35, 0.12, 0.03], 0, MAT.CREATURE, open ? 1.6 : 0.35));
  const chain = (pts, r0, r1, emi) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], d = V3.sub(b, a), l = V3.len(d) || 1;
      const size = Math.max(lerp(r0, r1, i / (pts.length - 1)) * 1.6, l * 0.75);
      push('cthSeg', inst([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], size, Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / l, -1, 1)), 0, 0, [1, 1, 1], 0, MAT.CREATURE, emi));
    }
  };
  for (const t of CT.tentacles) {
    if (!t.tip) continue;
    chain(t.pts, 1.1, 0.28, 0.1);
    if (t.hp <= 0) continue;
    const charging = t.mode === 'windup';
    const col = t.flash > 0 ? [1, 1, 1] : charging ? [1.0, 0.18, 0.08] : [0.35, 1.0, 0.4];
    push('orb', inst(t.tip, 0.7 + Math.sin(simTime * (charging ? 18 : 3) + t.ph) * 0.1, 0, 0, 0, 0, col, 0, MAT.RELIC, charging ? 1.6 : 0.9));
  }
  // writhing face tentacles
  for (let k = 0; k < 9; k++) {
    const x = (k - 4) * 0.46, len = 5.4 - Math.abs(k - 4) * 0.45;
    const pts = [];
    for (let i = 0; i <= 9; i++) {
      const u = i / 9;
      pts.push(bossWorld([x * (1 + u * 0.8) + Math.sin(simTime * 1.7 + k * 1.3 + u * 5) * u * 0.8, 12.5 - u * len, 3.0 + Math.sin(u * 3) * 1.3 + Math.cos(simTime * 1.3 + k + u * 4) * u * 0.7]));
    }
    chain(pts, 0.42, 0.09, 0.12);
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
  $('bossFill').style.width = CT.hp + '%';
  $('bossTip').textContent = CT.phase === 1 ? 'Sever the tentacles: shoot the glowing sacs' : 'Shoot the eyes';
  $('cross').style.display = started && !P.aboard && P.pos[1] < -1 ? 'block' : 'none';
  $('hurt').style.opacity = hurt * 0.8;
}
