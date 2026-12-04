// The dive boat: buoyancy on the waves, outboard motor, sail, wake and spray.
// Shares globals with main.js (P, keys, pressed, seaHeight, ripple, particles ...) at run time.
'use strict';

const B = {
  x: 0, z: 0, y: 0, heading: 0, speed: 0, pitch: 0, roll: 0, turn: 0,
  throttle: 0, sail: false, sailSide: 1, sailAngle: 0.5, drive: 0,
  windFrom: -2.2, windSpeed: 7, offWind: Math.PI,
  firstPerson: false, camDist: 10, wrecked: false,
};
const WAKE_MAX = 90, WAKE_LIFE = 10, WAKE_FLOATS = 6;
const wake = [];                                    // trail points behind the stern, newest last
const wakeData = new Float32Array(WAKE_MAX * 24 * WAKE_FLOATS);   // 4 quads per trail segment

// boat-local (x across, z along, +z = bow) to world
const boatPoint = (lx, ly, lz) => [
  B.x + Math.cos(B.heading) * lx + Math.sin(B.heading) * lz,
  B.y + ly + Math.sin(B.pitch) * lz + Math.sin(B.roll) * lx,
  B.z - Math.sin(B.heading) * lx + Math.cos(B.heading) * lz,
];
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function nearBoat() {
  return !B.wrecked && Math.hypot(P.pos[0] - B.x, P.pos[2] - B.z) < 4.5 && P.pos[1] > B.y - 2;
}
function boardBoat() {
  if (B.wrecked) krCallOff(0, 0, '');             // the crew brings a new boat
  P.aboard = true; P.vel = [0, 0, 0]; P.yaw = B.heading; P.pitch = -0.24;
  Sound.play(0.25, 900, 0.7);
  toast('<b class="gold">Aboard</b><br><span>W/S throttle · A/D steer · X sail · V view · E jump in</span>', 5);
}
function leaveBoat() {
  P.aboard = false; B.throttle = 0;
  const p = boatPoint(-2.1, 0, -2.2);
  P.pos = [p[0], seaHeight(p[0], p[2], simTime) - 0.45, p[2]];
  P.vel = [0, -0.5, 0]; P.wasUnder = false;
}

// speed the sail can reach, as a fraction, for the angle between the bow and where the wind comes from
function sailPolar(a) {
  const pts = [[0, 0], [0.6, 0], [0.8, 0.45], [1.2, 0.85], [1.6, 1], [2.3, 0.95], [Math.PI, 0.68]];
  for (let i = 1; i < pts.length; i++) if (a <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (a - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return 0.68;
}
function pointOfSail(a) {
  return a < 0.7 ? 'In irons: turn away from the wind' : a < 1.2 ? 'Close hauled' : a < 1.95 ? 'Beam reach' : a < 2.75 ? 'Broad reach' : 'Running';
}

function updateBoat(dt) {
  if (FFON) return;                                                              // Boss Fights: no boats
  const kb = (a, alt) => (bindDown(a) || keys[alt] ? 1 : 0);
  const helm = P.aboard && started && KR.state !== 'ambush';
  if (started && bindHit('boat') && KR.state !== 'ambush') { if (P.aboard) leaveBoat(); else if (nearBoat() && P.blackout <= 0) boardBoat(); }
  if (helm && bindHit('sail')) { B.sail = !B.sail; Sound.play(0.2, 2200, 0.5); }
  if (helm && bindHit('view')) B.firstPerson = !B.firstPerson;

  const flip = P.st && P.st.confuse > 0 ? -1 : 1;                           // dizzy helmsman
  const gas = helm ? (kb('forward', 'ArrowUp') - kb('back', 'ArrowDown') * 0.45) * flip : 0;
  B.throttle += (gas - B.throttle) * (1 - Math.exp(-3 * dt));
  const rudder = helm ? (kb('right', 'ArrowRight') - kb('left', 'ArrowLeft')) * flip : 0;

  // wind wanders slowly
  B.windFrom = -2.2 + Math.sin(simTime * 0.021) * 0.5;
  B.windSpeed = 7 + Math.sin(simTime * 0.13) * 1.4 + Math.sin(simTime * 0.37) * 0.7;
  const rel = wrapAngle(B.windFrom - B.heading);        // + means the wind is on the local +x side
  B.offWind = Math.abs(rel);
  const side = rel >= 0 ? -1 : 1;                       // the boom swings to leeward
  B.sailSide += (side - B.sailSide) * (1 - Math.exp(-3 * dt));
  B.sailAngle = clamp((B.offWind - 0.5) * 0.55, 0.12, 1.35);
  B.drive = B.sail ? sailPolar(B.offWind) * B.windSpeed / 7 : 0;

  // forces: motor + sail against hull drag
  let accel = B.throttle * 5.6;
  const sailTarget = B.drive * 6.5;
  if (B.sail && B.speed < sailTarget) accel += (sailTarget - B.speed) * 0.45;
  accel -= B.speed * 0.14 + B.speed * Math.abs(B.speed) * 0.034;
  if (B.sail && B.offWind < 0.6) accel -= 0.25;          // head to wind pushes the boat back
  B.speed += accel * dt;

  // a rudder needs water flowing past it
  const flow = clamp(Math.abs(B.speed) / 3, 0.12, 1) * (B.speed < -0.2 ? -1 : 1);
  B.turn += (rudder * flow * 0.75 - B.turn) * (1 - Math.exp(-3 * dt));
  const dh = -B.turn * dt;
  B.heading += dh;
  if (P.aboard) P.yaw += dh;                             // the view turns with the boat
  const ox = B.x, oz = B.z;
  B.x += Math.sin(B.heading) * B.speed * dt;
  B.z += Math.cos(B.heading) * B.speed * dt;
  const bowX = B.x + Math.sin(B.heading) * 2.5, bowZ = B.z + Math.cos(B.heading) * 2.5;
  if ((floorY(bowX, bowZ) > -1.1 && (Math.hypot(B.x - ISLAND.x, B.z - ISLAND.z) < 75 || (OHNO && sdCity(B.x, B.z) < 60))) || (OHNO && solidBoxAt(bowX, bowZ, 0, 3)) || (OHNO && solidBoxAt(B.x, B.z, 0, 3))) {   // beached or against the quay: back off
    B.x = ox; B.z = oz; B.speed *= -0.25;
  }
  const r = Math.hypot(B.x, B.z), limit = PLAY_R - 4;
  if (r > limit) { B.x *= limit / r; B.z *= limit / r; B.speed *= Math.exp(-3 * dt); }

  // float on the actual waves: sample bow, stern and both sides
  const s = Math.sin(B.heading), c = Math.cos(B.heading);
  const sea = (lx, lz) => seaHeight(B.x + c * lx + s * lz, B.z - s * lx + c * lz, simTime);
  const bow = sea(0, 2.4), stern = sea(0, -2.4), px = sea(1.1, 0), nx = sea(-1.1, 0);
  const plane = clamp((B.speed - 3) / 6, 0, 1);
  const heel = B.sail ? side * Math.sin(Math.min(B.offWind, 2.4)) * (B.windSpeed / 7) * 0.2 * (B.offWind > 0.6 ? 1 : 0.2) : 0;
  const follow = 1 - Math.exp(-6 * dt);
  B.y += ((bow + stern + px + nx) / 4 + 0.1 + plane * 0.12 - B.y) * follow;
  B.pitch += (Math.atan((bow - stern) / 4.8) * 0.85 + plane * 0.07 - B.pitch) * follow;
  // positive roll lifts the local +x side; the hull leans away from the wind and out of turns
  B.roll += (Math.atan((px - nx) / 2.2) * 0.7 - heel + B.turn * B.speed * 0.016 - B.roll) * follow;

  if (B.wrecked) { B.speed = 0; wake.length = 0; Sound.boat(0, 0); return; }
  boatEffects(dt);
  boatCollideDiver();
  Sound.boat(Math.abs(B.throttle), Math.abs(B.speed));
}

// the swimming diver can't pass through the hull
function boatCollideDiver() {
  if (P.aboard || P.pos[1] < B.y - 0.75) return;
  const dx = P.pos[0] - B.x, dz = P.pos[2] - B.z, s = Math.sin(B.heading), c = Math.cos(B.heading);
  let lx = c * dx - s * dz, lz = s * dx + c * dz;
  const q = Math.hypot(lx / 1.45, lz / 3.3);
  if (q >= 1 || q < 1e-3) return;
  lx /= q; lz /= q;
  P.pos[0] = B.x + c * lx + s * lz;
  P.pos[2] = B.z - s * lx + c * lz;
}

function boatEffects(dt) {
  const v = Math.abs(B.speed);
  for (const q of wake) q.age += dt;
  while (wake.length && wake[0].age > WAKE_LIFE) wake.shift();
  if (v < 0.6) return;
  const stern = boatPoint(0, 0, -2.9), bow = boatPoint(0, 0, 2.5);
  const last = wake[wake.length - 1];
  if (!last || Math.hypot(stern[0] - last.x, stern[2] - last.z) > 0.8) {
    wake.push({ x: stern[0], z: stern[2], age: 0, strength: clamp((v - 0.6) / 6, 0, 1) });
    if (wake.length > WAKE_MAX - 1) wake.shift();
  }
  // real ripples: the bow pushes water up, the stern leaves a trough
  const f = Math.min(v, 9) * Math.min(dt * 60, 2);
  ripple(bow[0], bow[2], 0.7, 0.0013 * f);
  ripple(stern[0], stern[2], 0.8, -0.0015 * f);
  for (const side of [-1, 1]) { const h = boatPoint(side * 1.15, 0, 0.3); ripple(h[0], h[2], 0.5, 0.0005 * f * (Math.random() * 2)); }

  const fx = Math.sin(B.heading) * B.speed, fz = Math.cos(B.heading) * B.speed;
  // bow spray
  const n = Math.floor(Math.max(0, v - 2.5) * 14 * dt + Math.random());
  for (let i = 0; i < n && particles.length < MAXP; i++) {
    const side = Math.random() < 0.5 ? -1 : 1, p = boatPoint(side * (0.35 + Math.random() * 0.4), 0, 1.7 + Math.random() * 0.8);
    const out = 0.7 + Math.random() * 1.8;
    particles.push({
      p: [p[0], seaHeight(p[0], p[2], simTime) + 0.08, p[2]],
      v: [Math.cos(B.heading) * side * out + fx * 0.55, 0.8 + Math.random() * v * 0.28, -Math.sin(B.heading) * side * out + fz * 0.55],
      s: 0.012 + Math.random() * 0.028, life: 2, age: 0, kind: 1,
    });
  }
  // propeller wash: bubbles below, churned water above
  const motor = Math.abs(B.throttle);
  for (let i = 0; i < Math.floor(motor * 50 * dt + Math.random()) && motor > 0.1; i++) {
    const p = boatPoint((Math.random() - 0.5) * 0.4, 0, -3.3);
    bubble([p[0], seaHeight(p[0], p[2], simTime) - 0.3 - Math.random() * 0.6, p[2]], 0.008 + Math.random() * 0.022, [-fx * 0.2, 0, -fz * 0.2]);
    if (particles.length < MAXP) particles.push({ p: [p[0], seaHeight(p[0], p[2], simTime) + 0.05, p[2]], v: [(Math.random() - 0.5) * 1.5 - fx * 0.1, 0.6 + Math.random() * 1.6, (Math.random() - 0.5) * 1.5 - fz * 0.1], s: 0.012 + Math.random() * 0.03, life: 2, age: 0, kind: 1 });
  }
}

// ribbon spreading at the Kelvin wake angle (about 19.5 degrees) behind the boat
function buildWake() {
  if (wake.length < 2) return 0;
  const stern = boatPoint(0, 0, -2.9);
  const pts = [...wake, { x: stern[0], z: stern[2], age: 0, strength: clamp((Math.abs(B.speed) - 0.6) / 6, 0, 1) }];
  const rows = new Array(pts.length);
  let dist = 0;
  for (let i = pts.length - 1; i >= 0; i--) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)];
    if (i < pts.length - 1) dist += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
    let tx = b.x - a.x, tz = b.z - a.z;
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const half = Math.min(1.2 + dist * 0.354, 11);
    const str = pts[i].strength * (1 - pts[i].age / WAKE_LIFE);
    rows[i] = [-1, -0.5, 0, 0.5, 1].map((u) => [pts[i].x - tz * u * half, pts[i].z + tx * u * half, u * half, half, str, pts[i].age]);
  }
  let o = 0, verts = 0;
  const max = wakeData.length / WAKE_FLOATS;
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < 4; j++) {
    if (verts + 6 > max) return verts;
    for (const v of [rows[i][j], rows[i + 1][j], rows[i][j + 1], rows[i][j + 1], rows[i + 1][j], rows[i + 1][j + 1]]) {
      wakeData.set(v, o); o += WAKE_FLOATS; verts++;
    }
  }
  return verts;
}

// chase camera (or helm view) while aboard; returns the eye position
function boatCamera(f) {
  if (B.firstPerson) return boatPoint(0, 1.75, -1.7);
  const t = [B.x, B.y + 1.5, B.z];
  const eye = V3.sub(t, V3.scl(f, B.camDist));
  eye[1] = Math.max(eye[1], seaHeight(eye[0], eye[2], simTime) + 0.45);
  return eye;
}

function boatInstances(inst, push) {
  if (B.wrecked || FFON) return;
  push('boat', inst([B.x, B.y, B.z], 1, B.heading, B.pitch, B.roll, 0, [1, 1, 1], 0, MAT.PAINT));
  if (B.sail) {
    const m = boatPoint(0, 0, 0.55);
    // aft-pointing boom swung to leeward
    push(B.sailSide >= 0 ? 'sailP' : 'sailN', inst(m, 1, B.heading - B.sailSide * B.sailAngle, B.pitch, B.roll, 0, [1, 1, 1], 0, MAT.PLANT, 0.02));
  }
  if (P.aboard && !B.firstPerson) push('skipper', inst(boatPoint(0, 0.38, -1.9), 1, B.heading, B.pitch, B.roll, 0, [1, 1, 1], 0, MAT.PAINT));
}

function updateBoatHUD() {
  const el = $('boatHud'), tip = $('tip');
  tip.textContent = !started ? '' : P.aboard ? '' : nearBoat() && !FFON ? 'E  ·  climb aboard' : '';
  el.style.display = P.aboard ? 'block' : 'none';
  if (!P.aboard) return;
  // arrow points where the wind is blowing, relative to the view
  const deg = (-(B.windFrom + Math.PI - P.yaw) * 180 / Math.PI).toFixed(0);
  $('knots').textContent = Math.abs(B.speed * 1.944).toFixed(1);
  $('windArrow').style.transform = `rotate(${deg}deg)`;
  $('windTxt').textContent = `wind ${(B.windSpeed * 1.944).toFixed(0)} kn`;
  $('sailTxt').textContent = B.sail ? pointOfSail(B.offWind) : 'Sail down (X)';
}

addEventListener('wheel', (e) => { if (P.aboard) B.camDist = clamp(B.camDist * Math.exp(e.deltaY * 0.001), 6, 22); }, { passive: true });
