// The Kraken: prowls the south-east trench, smashes the boat of anyone who sails over it, then hunts them.
// Shares globals with world.js / boat.js / boss.js / main.js at run time.
'use strict';

const TRENCH = { x: -226 * MAPK, z: -226 * MAPK, depth: 46 };

// ---------------------------------------------------------------- models
function krakenMeshes() {
  const flesh = (n) => { const s = 0.7 + noise3d(n[0] * 7, n[1] * 7, n[2] * 7) * 0.7; return [0.42 * s, 0.07 * s, 0.07 * s]; };
  const body = new Mesh();                        // origin between the eyes, arms towards +z, mantle towards -z
  body.ellipsoid([0, 0, -0.4], [2.3, 2.1, 2.7], flesh, 30, 22, lumpy(21, 0.2, 3));
  body.ellipsoid([0, 0.4, -6.4], [3.0, 2.7, 5.6], flesh, 36, 28, lumpy(33, 0.16, 3));
  body.ellipsoid([0, 0.3, -11.4], [1.2, 1.1, 2.4], flesh, 20, 16);
  for (const s of [-1, 1]) {
    body.fin([[s * 1.0, 0.3, -8.5], [s * 5.4, 0.3, -11.2], [s * 0.5, 0.3, -13.6]], [0.36, 0.06, 0.07]);   // tail fins
    body.ellipsoid([s * 1.8, 1.45, 0.4], [1.2, 0.45, 1.1], flesh, 14, 10);                                // heavy brows
    for (let k = 0; k < 5; k++) body.tube([[s * (0.6 + k * 0.25), 2.0, -1 - k * 1.7], [s * (0.9 + k * 0.3), 3.6 - k * 0.1, -2.2 - k * 1.8]], [0.28, 0.01], 6, [0.55, 0.45, 0.34]);
  }
  for (const [y, tip] of [[0.55, -0.35], [-1.0, 0.25]]) body.tube([[0, y, 2.0], [0, y * 0.7, 3.0], [0, y * 0.7 + tip, 3.5]], [0.6, 0.3, 0.02], 8, [0.07, 0.05, 0.04]);  // beak
  for (let k = 0; k < 7; k++) { const z = -3.2 - k * 1.2, y = 0.4 + 2.7 * Math.sqrt(Math.max(0, 1 - ((z + 6.4) / 5.6) ** 2)); body.tube([[0, y - 0.2, z], [0, y + 1.0 - k * 0.05, z - 0.6]], [0.32, 0.0], 6, [0.55, 0.45, 0.34]); }   // spines down the mantle
  const seg = new Mesh();
  for (const s of [-1, 1]) seg.tube([[s * 0.35, -0.3, 0.2], [s * 0.85, -0.65, -0.25]], [0.12, 0.0], 5, [0.85, 0.7, 0.6]);   // hooks
  seg.ellipsoid([0, 0, 0], [0.62, 0.62, 1], (n) => (n[1] < -0.5 && Math.abs(Math.sin(n[2] * 8)) > 0.55 ? [0.8, 0.62, 0.55] : [0.4, 0.07, 0.07]), 12, 10);
  const plank = new Mesh();
  plank.box([0, 0, 0], [0.11, 0, 0], [0, 0.035, 0], [0, 0, 0.7], [0.55, 0.36, 0.18]);
  return { krBody: body, krSeg: seg, plank };
}

// ---------------------------------------------------------------- state
const KR = {
  state: 'roam', t: 0, hp: 100, p: [TRENCH.x + 26, -30, TRENCH.z], f: [0, 0, 1], arms: [], attackIn: 3, special: null, specialIn: 6,
  grab: null, orbit: 0, flash: 0, linger: 0, defeated: false, debris: [],
};
const KR_ARMS = 8, KR_SEGS = 28, KR_REACH = 24;
for (let i = 0; i < KR_ARMS; i++) {
  const a = i / KR_ARMS * Math.PI * 2 + 0.39;
  KR.arms.push({ a, mode: 'idle', t: 0, target: [0, 0, 0], back: [0, 0, 0], pts: [], ph: i * 1.9, hits: 0 });
}
if (!RAWR) Object.assign(KR, { defeated: true, state: 'dead', t: 99 });
const krBusy = () => KR.state === 'fight' || KR.state === 'ambush';

function krBasis() {
  const f = KR.f, r = V3.norm([f[2], 0, -f[0]]);
  return [r, V3.cross(f, r), f];
}
function krW(l) {
  const [r, u, f] = krBasis();
  return [0, 1, 2].map((i) => KR.p[i] + r[i] * l[0] + u[i] * l[1] + f[i] * l[2]);
}
const krEye = (s) => krW([s * 2.15, 0.55, 0.7]);
const krTurn = (dir, rate, dt) => { KR.f = V3.norm(V3.add(KR.f, V3.scl(V3.sub(V3.norm(dir), KR.f), 1 - Math.exp(-rate * dt)))); };
function krMove(to, speed, dt) {
  const d = V3.sub(to, KR.p), l = V3.len(d);
  if (l > 0.01) KR.p = V3.add(KR.p, V3.scl(d, Math.min(1, speed * dt / l)));
}

// put a fresh boat on the water and call off the hunt
function krCallOff(x, z, message) {
  B.wrecked = false; B.x = x; B.z = z; B.speed = 0; B.throttle = 0; B.sail = false;
  KR.state = KR.defeated ? 'dead' : 'roam'; KR.t = KR.defeated ? 99 : 0; KR.hp = 100; KR.grab = null; KR.special = null; KR.linger = -30;
  KR.p = [TRENCH.x + 26, -30, TRENCH.z];
  for (const a of KR.arms) { a.mode = 'idle'; a.t = 0; }
  if (message) toast(message, 5);
}

function smashBoat() {
  KR.state = 'fight'; KR.t = 0; KR.attackIn = 3.5; KR.specialIn = 7;
  B.wrecked = true; B.speed = 0;
  const at = boatPoint(0, 0, 0), sea = seaHeight(at[0], at[2], simTime);
  splash([at[0], sea, at[2]], 400);
  for (let i = 0; i < 6; i++) ripple(at[0] + (Math.random() - 0.5) * 6, at[2] + (Math.random() - 0.5) * 6, 1.6, -0.12);
  KR.debris = [];
  for (let i = 0; i < 40; i++) KR.debris.push({
    p: [at[0] + (Math.random() - 0.5) * 4, sea + Math.random(), at[2] + (Math.random() - 0.5) * 6],
    v: [(Math.random() - 0.5) * 9, 2 + Math.random() * 7, (Math.random() - 0.5) * 9],
    yaw: Math.random() * 6.3, pitch: 0, spin: (Math.random() - 0.5) * 5, s: 0.5 + Math.random() * 1.1, life: 25 + Math.random() * 20,
  });
  P.aboard = false; P.air = 100; P.safe = 2; P.torch = true; P.wasUnder = true;
  P.pos = [at[0] + 3, sea - 4, at[2]]; P.vel = [3, -3, 0];
  P.yaw = Math.atan2(KR.p[0] - P.pos[0], KR.p[2] - P.pos[2]); P.pitch = -0.3;
  for (let i = 0; i < 90; i++) bubble([P.pos[0] + (Math.random() - 0.5) * 6, P.pos[1] + Math.random() * 3, P.pos[2] + (Math.random() - 0.5) * 6], 0.01 + Math.random() * 0.06);
  CT.shake = 1.4; hurt = 1; roar(75, 3, 0.35); Sound.play(0.7, 600, 1.6);
  toast('<b class="warn">THE KRAKEN</b><br><span>Shoot its eyes. Dash (right click or V) to break its grip.</span>', 6);
}

// ---------------------------------------------------------------- speargun
function krakenHit(p) {
  if (KR.state !== 'fight') return false;
  const near = (q, r) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 < r * r;
  let dmg = 0, at = null;
  for (const s of [-1, 1]) if (near(krEye(s), 1.5)) { dmg = 3; at = krEye(s); }
  if (!dmg) for (const [l, r] of [[[0, 0, -0.4], 2.5], [[0, 0.4, -4.5], 2.8], [[0, 0.4, -8], 2.6]]) if (near(krW(l), r)) { dmg = 0.8; at = p; break; }
  if (dmg) {
    if (SETTINGS.oneShot) dmg = 1000;
    if (heavyNow) dmg *= 4;
    KR.hp = Math.max(0, KR.hp - dmg); KR.flash = 0.15;
    spark(at, dmg > 1 ? [1.0, 0.75, 0.2] : [0.7, 0.15, 0.15], dmg > 1 ? 24 : 8); Sound.tone(dmg > 1 ? 280 : 150, 0.18, 0.18);
    if (KR.hp <= 0) {
      KR.state = 'dying'; KR.t = 0; KR.defeated = true; KR.grab = null; KR.special = null; roar(45, 4.5, 0.32);
      toast('<b class="gold">The Kraken is slain</b><br><span>A new boat is on its way to you.</span>', 7);
    }
    return true;
  }
  if (KR.grab) for (const q of KR.grab.pts) if (near(q, 1.3)) {   // shooting the arm that holds you loosens it
    spark(p, [0.7, 0.15, 0.15], 14); Sound.tone(180, 0.2, 0.2);
    KR.grab.struggle = (KR.grab.struggle || 0) + (heavyNow ? 9 : 3);      // a spear into the arm helps, a harpoon frees you outright
    if (KR.grab.struggle >= GRAB_NEEDED) krRelease();
    return true;
  }
  return false;
}
function krRelease() {
  if (!KR.grab) return;
  KR.grab.mode = 'recover'; KR.grab.t = 0; KR.grab = null; P.safe = 1;
}

// ---------------------------------------------------------------- arms
function krArm(a, dt) {
  a.t += dt;
  const out = [Math.cos(a.a), Math.sin(a.a)];
  const roam = KR.state === 'roam';
  const root = krW([out[0] * 1.2, -1.1 + out[1] * 0.8, 1.6]);
  const w = simTime * 1.6 + a.ph;
  const limp = KR.state === 'dying' || KR.state === 'dead';
  const spread = roam ? 2.2 : 9;
  const length = roam ? 13 : 5;
  const idle = krW([out[0] * spread + Math.sin(w) * 1.8, (roam ? out[1] * spread : -4.5 + out[1] * 3.5) + Math.cos(w * 0.8) * 1.6, length + Math.sin(w * 0.6) * 1.5]);
  if (limp) idle[1] += 6;
  let tip = idle;
  const ease = (x) => { const y = clamp(x, 0, 1); return y * y * (3 - 2 * y); };
  const mix = (m, n, k) => [lerp(m[0], n[0], k), lerp(m[1], n[1], k), lerp(m[2], n[2], k)];
  const rate = KR.hp < 50 ? 1.4 : 1;
  if (a.mode === 'windup') {
    const back = krW([out[0] * 9, out[1] * 9 + 3, 1]);
    tip = mix(idle, back, ease(a.t * rate)); a.back = tip;
    if (a.t * rate >= 1) { a.mode = 'strike'; a.t = 0; Sound.play(0.3, 800, 0.5); }
  } else if (a.mode === 'strike') {
    tip = mix(a.back, a.target, Math.pow(clamp(a.t * rate / 0.45, 0, 1), 2));
    if (a.t * rate >= 0.85) { a.mode = 'recover'; a.t = 0; }
  } else if (a.mode === 'recover') {
    tip = mix(a.target, idle, ease((a.t - 0.2) / 1.2));
    if (a.t >= 1.5) { a.mode = 'idle'; a.t = 0; }
  } else if (a.mode === 'hold') {                  // reels its catch towards the beak
    tip = mix(a.back, krW([0, -0.6, 3.8]), ease(a.t / 2.8));
  }
  const c1 = krW([out[0] * (roam ? 3 : 5), -1.1 + out[1] * (roam ? 3 : 1.5) - (roam ? 0 : 2.5), 4.5]);
  const c2 = V3.add(tip, [Math.sin(w * 1.3) * 2.5, (a.mode === 'idle' ? -0.5 : 2.5) + Math.cos(w) * 1.5, Math.cos(w * 1.1) * 2.5]);
  a.pts.length = 0;
  for (let i = 0; i <= KR_SEGS; i++) {
    const p = bez(root, c1, c2, tip, i / KR_SEGS);
    const wig = Math.sin(i * 0.75 - simTime * 4 + a.ph) * 0.5 * Math.sin(Math.PI * i / KR_SEGS);
    a.pts.push([p[0] + wig, p[1] + wig * 0.6, p[2] - wig]);
  }
  if (a.mode === 'strike' && !KR.grab && P.dashT <= 0 && P.safe <= 0 && P.blackout <= 0) {
    for (let i = 12; i <= KR_SEGS; i++) {
      if (V3.len(V3.sub(a.pts[i], P.pos)) < 1.8) {
        a.mode = 'hold'; a.t = 0; a.back = [...P.pos]; a.hits = 0; a.struggle = 0; a.tick = 0.6; KR.grab = a;
        hurt = 0.8; CT.shake = 0.8; Sound.play(0.5, 400, 0.7);
        break;
      }
    }
  }
}

const GRAB_NEEDED = 12;
function krGrabbed(dt) {
  const a = KR.grab;
  if (!a) return;
  if (P.blackout > 0) { krRelease(); return; }
  // struggle: mash the movement keys (a dash helps too) to wrench free before it drags you to the beak
  const mash = bindHit('forward') + bindHit('back') + bindHit('left') + bindHit('right') + (P.dashT > 0 ? 2 : 0);
  a.struggle = (a.struggle || 0) + mash;
  if (a.struggle >= GRAB_NEEDED) { krRelease(); return; }
  P.pos = [...a.pts[KR_SEGS]]; P.vel = [0, 0, 0];
  CT.shake = Math.max(CT.shake, 0.3 + 0.3 * Math.sin(simTime * 18));
  if ((a.tick -= dt) <= 0) { a.tick = 0.6; P.air = Math.max(0, P.air - 4); hurt = 0.7; Sound.play(0.3, 300, 0.4); }
  if (a.t >= 3.4) {                                // into the beak
    krRelease(); P.safe = 0;
    damagePlayer(18, krW([0, 0, 0])); P.vel = V3.add(P.vel, V3.scl(KR.f, 12)); CT.shake = 1.2;
  }
}

// ---------------------------------------------------------------- behaviour
const KR_SPECIALS = { charge: 'It rears back to ram you: dash aside', ink: 'It vanishes into its ink: keep moving' };

function updateKraken(dt) {
  KR.flash -= dt;
  for (let i = KR.debris.length - 1; i >= 0; i--) {
    const d = KR.debris[i], sea = seaHeight(d.p[0], d.p[2], simTime);
    d.life -= dt;
    if (d.p[1] > sea) d.v[1] -= 9.8 * dt;
    else {                                         // float a while, then waterlogged
      d.v[0] *= Math.exp(-2 * dt); d.v[2] *= Math.exp(-2 * dt); d.v[1] *= Math.exp(-3 * dt);
      d.v[1] += (d.life > 22 ? (sea - d.p[1]) * 8 : -0.8) * dt; d.spin *= Math.exp(-dt);
    }
    d.p = V3.add(d.p, V3.scl(d.v, dt)); d.yaw += d.spin * dt; d.pitch += d.spin * dt * 0.4;
    if (d.life <= 0) KR.debris.splice(i, 1);
  }

  // picked up by the crew after running out of air
  if (B.wrecked && P.aboard) krCallOff(0, 0, '');

  const away = Math.hypot(P.pos[0] - TRENCH.x, P.pos[2] - TRENCH.z);
  if (KR.state === 'roam' || (KR.state === 'dead' && KR.t < 12)) {
    if (KR.state === 'dead') { KR.t += dt; KR.p[1] -= dt * 1.5; }
    else {
      const a = simTime * 0.09, y = -30 + Math.sin(simTime * 0.23) * 5;
      const to = [TRENCH.x + Math.cos(a) * 26, y, TRENCH.z + Math.sin(a) * 26];
      krTurn(V3.sub(KR.p, to), 1.2, dt);            // squid style: mantle first, arms trailing
      krMove(to, 7, dt);
      // the ambush: someone sailing or motoring peacefully overhead
      const sailing = started && P.aboard && !B.wrecked && Math.abs(B.speed) > 0.8 && Math.hypot(B.x - TRENCH.x, B.z - TRENCH.z) < 55;
      KR.linger = sailing ? KR.linger + dt : Math.min(KR.linger + dt * 0.5, 0);
      if (!KR.defeated && canStart() && KR.linger > 4) {
        KR.state = 'ambush'; KR.t = 0; KR.p = [B.x, -24, B.z - 9]; KR.f = [0, 1, 0.01];
        roar(60, 4, 0.2);
        toast('<span>The water goes still. Something huge is rising beneath you…</span>', 4);
      }
    }
  } else if (KR.state === 'ambush') {
    KR.t += dt;
    B.speed *= Math.exp(-1.6 * dt);
    const k = KR.t / 5;
    krMove([B.x, -12, B.z - 8], 4.5, dt);
    krTurn([0.01, 0.5, 1], 0.8, dt);
    CT.shake = Math.max(CT.shake, 0.15 + k * 0.9);
    B.roll += Math.sin(simTime * 9) * 0.05 * k; B.y += Math.sin(simTime * 13) * 0.05 * k;
    if (Math.random() < dt * 90 * k) { const x = B.x + (Math.random() - 0.5) * 10, z = B.z + (Math.random() - 0.5) * 12; bubble([x, -1 - Math.random() * 3, z], 0.04 + Math.random() * 0.1); ripple(x, z, 0.7, 0.02); }
    if (KR.t >= 5) { KR.p = [B.x - 2, -13, B.z - 14]; smashBoat(); }
  } else if (KR.state === 'fight') {
    KR.t += dt;
    if (away > 105) { krCallOff(P.pos[0] + 4, P.pos[2] + 4, '<span>The Kraken loses interest. A new boat waits above.</span>'); return; }
    const eyeDir = V3.sub(P.pos, KR.p), rage = KR.hp < 50;
    let s = KR.special;
    if (!s) {
      KR.orbit += dt * (rage ? 0.5 : 0.32);
      const to = [P.pos[0] + Math.cos(KR.orbit) * 17, 0, P.pos[2] + Math.sin(KR.orbit) * 17];
      to[1] = clamp(P.pos[1] - 1, floorY(to[0], to[2]) + 6, -7);
      krMove(to, rage ? 10 : 7, dt);
      krTurn(eyeDir, 2.5, dt);
      KR.specialIn -= dt;
      if (KR.specialIn <= 0 && !KR.grab) {
        s = KR.special = { kind: Math.random() < 0.65 ? 'charge' : 'ink', t: 0, live: false, hit: false, dir: [0, 0, 1] };
        roar(s.kind === 'charge' ? 110 : 70, 1.6, 0.22);
      }
      KR.attackIn -= dt;
      if (KR.attackIn <= 0 && !KR.grab) {
        const free = KR.arms.filter((a) => a.mode === 'idle');
        for (let k = 0; k < (rage ? 3 : 2) && free.length; k++) {
          const a = free.splice(Math.floor(Math.random() * free.length), 1)[0];
          const lead = V3.add(P.pos, V3.scl(P.vel, 0.3 + k * 0.45)), d = V3.sub(lead, KR.p), l = V3.len(d);
          a.target = V3.add(KR.p, V3.scl(d, Math.min(1.1, KR_REACH / l)));
          a.mode = 'windup'; a.t = -k * 0.3;
        }
        KR.attackIn = (rage ? 1.7 : 2.6) + Math.random();
      }
    } else if (s.kind === 'charge') {
      s.t += dt;
      if (!s.live) {                               // warning: backs off, lining up
        krMove(V3.sub(KR.p, V3.scl(V3.norm(eyeDir), 5)), 5, dt);
        krTurn(eyeDir, 4, dt);
        if (s.t >= 1.3) { s.live = true; s.t = 0; s.dir = V3.norm(eyeDir); Sound.play(0.6, 500, 1); }
      } else {
        KR.p = V3.add(KR.p, V3.scl(s.dir, (rage ? 30 : 24) * dt));
        KR.p[1] = clamp(KR.p[1], floorY(KR.p[0], KR.p[2]) + 4, -4);
        for (let i = 0; i < 5; i++) bubble(krW([(Math.random() - 0.5) * 6, (Math.random() - 0.5) * 5, -9]), 0.02 + Math.random() * 0.07);
        if (!s.hit && V3.len(V3.sub(krW([0, 0, 1]), P.pos)) < 3.6 && damagePlayer(20, KR.p, 'stun')) { s.hit = true; P.vel = V3.add(P.vel, V3.scl(s.dir, 14)); CT.shake = 1.2; }
        if (s.t >= 1.2) { KR.special = null; KR.specialIn = rage ? 4 : 7; KR.orbit = Math.atan2(KR.p[2] - P.pos[2], KR.p[0] - P.pos[0]); }
      }
    } else {                                       // ink: a black cloud, then it reappears on the other side
      if (s.t === 0) {
        for (let i = 0; i < 260 && particles.length < MAXP; i++) {
          const k = Math.random(), q = [0, 1, 2].map((j) => lerp(KR.p[j], P.pos[j], k) + (Math.random() - 0.5) * 9);
          particles.push({ p: q, v: [(Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.6], s: 0.5 + Math.random() * 0.9, life: 2.5 + Math.random() * 2, age: 1, kind: 2, col: [0.01, 0.0, 0.015], dense: true });
        }
        KR.orbit += Math.PI * (0.7 + Math.random() * 0.6);
      }
      s.t += dt;
      krMove([P.pos[0] + Math.cos(KR.orbit) * 17, clamp(P.pos[1], -40, -7), P.pos[2] + Math.sin(KR.orbit) * 17], 22, dt);
      krTurn(eyeDir, 4, dt);
      if (s.t >= 2) { KR.special = { kind: 'charge', t: 0.5, live: false, hit: false, dir: [0, 0, 1] }; }
    }
    // the head is solid
    const d = V3.sub(P.pos, KR.p), l = V3.len(d);
    if (l < 2.8 && !KR.grab) P.pos = V3.add(KR.p, V3.scl(d, 2.8 / (l || 1)));
  } else if (KR.state === 'dying') {
    KR.t += dt;
    KR.p[1] = Math.max(KR.p[1] - dt * 2.2, floorY(KR.p[0], KR.p[2]) + 2);
    krTurn([KR.f[0], -0.7, KR.f[2]], 0.5, dt);
    if (Math.random() < dt * 25) spark(krW([(Math.random() - 0.5) * 5, (Math.random() - 0.5) * 4, -Math.random() * 9]), [0.9, 0.2, 0.15], 6);
    if (KR.t > 6) { KR.state = 'dead'; KR.t = 0; B.wrecked = false; B.x = P.pos[0] + 5; B.z = P.pos[2] + 5; B.speed = 0; B.sail = false; }
  }

  if (KR.state === 'dead' && KR.t >= 12) return;
  if (Math.hypot(P.pos[0] - KR.p[0], P.pos[2] - KR.p[2]) < 80) {
    for (const a of KR.arms) {
      if (KR.state === 'ambush') {                 // arms break the surface and curl over the deck
        const up = clamp((KR.t - 1.2 - a.ph * 0.08) / 2.2, 0, 1), crush = clamp((KR.t - 4.3) / 0.6, 0, 1);
        const ring = [B.x + Math.cos(a.a) * 4.2, 0, B.z + Math.sin(a.a) * 5.2];
        const root = krW([Math.cos(a.a) * 1.3, Math.sin(a.a) * 1.2, 1.6]);
        const top = [lerp(ring[0], B.x, crush), lerp(-8, 6.5, up) - crush * 5.5, lerp(ring[2], B.z, crush)];
        const c1 = [ring[0] + Math.cos(a.a) * 3, -6, ring[2] + Math.sin(a.a) * 3];
        const c2 = [ring[0] + Math.cos(a.a) * 2.5, top[1] + 2.5, ring[2] + Math.sin(a.a) * 2.5];
        a.pts.length = 0;
        for (let i = 0; i <= KR_SEGS; i++) {
          const p = bez(root, c1, c2, top, i / KR_SEGS), wig = Math.sin(i * 0.7 - simTime * 4 + a.ph) * 0.3;
          a.pts.push([p[0] + wig, p[1], p[2] - wig]);
        }
      } else krArm(a, dt);
    }
    if (KR.state === 'fight') krGrabbed(dt);
  }
}

// ---------------------------------------------------------------- drawing
function krakenInstances(inst, push) {
  for (const d of KR.debris) if (V3.len(V3.sub(d.p, P.pos)) < 70) push('plank', inst(d.p, d.s, d.yaw, Math.sin(d.pitch) * 0.6, d.pitch * 0.3, 0, [1, 1, 1], 0, MAT.WRECK));
  if (KR.state === 'dead' && KR.t >= 12) return;
  if (Math.hypot(P.pos[0] - KR.p[0], P.pos[2] - KR.p[2]) > 75) return;
  const f = KR.f, yaw = Math.atan2(f[0], f[2]), pitch = Math.asin(clamp(f[1], -1, 1));
  const tint = KR.flash > 0 ? [5, 2.5, 2] : [2.6, 1, 1];     // extra red survives the water
  push('krBody', inst(KR.p, 1, yaw, pitch, 0, 0, tint, 0, MAT.CREATURE, 0.5));
  const angry = KR.special?.kind === 'charge';
  if (angry && !KR.special.live) fxLane(inst, push, krW([0, 0, 3]), V3.norm(V3.sub(P.pos, KR.p)), 40, simTime, [1.0, 0.85, 0.15]);
  if (KR.state === 'fight') fxAura(KR.p, [1.0, 0.2, 0.1], 0.3);
  for (const s of [-1, 1]) push('cthEye', inst(krEye(s), angry ? 1.6 : 1.3, yaw + s * 0.75, pitch, 0, 0, angry ? [1.0, 0.1, 0.05] : [1.0, 0.55, 0.05], 0, MAT.CREATURE, angry ? 2.6 : 1.5));
  for (const a of KR.arms) {
    const pts = a.pts;
    const glow = a.mode === 'windup' ? 0.9 : a.mode === 'hold' ? 0.5 : 0.3;
    for (let i = 0; i + 1 < pts.length; i++) {
      const p = pts[i], q = pts[i + 1], d = V3.sub(q, p), l = V3.len(d) || 1;
      const size = Math.max(lerp(1.15, 0.2, i / (pts.length - 1)) * 1.5, l * 0.95);
      push('krSeg', inst([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], size, Math.atan2(d[0], d[2]), Math.asin(clamp(d[1] / l, -1, 1)), 0, 0, tint, 0, MAT.CREATURE, glow));
    }
  }
}

function updateKrakenHUD() {
  if (KR.state !== 'fight') return;
  $('boss').style.display = 'block';
  $('bossName').textContent = 'THE KRAKEN';
  $('bossFill').style.width = KR.hp + '%';
  $('bossTip').textContent = KR.grab ? 'IT HAS YOU: MASH the movement keys! ' + Math.min(GRAB_NEEDED, Math.round(KR.grab.struggle || 0)) + ' / ' + GRAB_NEEDED : KR.special ? KR_SPECIALS[KR.special.kind] : 'Shoot the eyes. Do not let an arm catch you';
}
