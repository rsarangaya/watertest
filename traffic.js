// Cars and pedestrians for the city (Oh No only). Cars follow the street grid, people walk the pavements:
// neither can leave them, so nobody walks or drives into the sea. When the tsunami warning sounds they flee, people shelter in the towers,
// and anything the flood reaches is carried away.
'use strict';

const ROADX = [-120, -72, -24, 24, 72, 120], ROADZ = [-254, -302, -350, -398];     // street centre lines (the quay road is left out: it ends at the wall)
const CARS = [], PEOPLE = [];
const trng = mulberry(5), tr = (a, b) => a + trng() * (b - a);
const CAR_TINTS = [[0.8, 0.1, 0.1], [0.1, 0.25, 0.7], [0.9, 0.9, 0.9], [0.12, 0.12, 0.14], [0.85, 0.7, 0.1], [0.15, 0.5, 0.25], [0.55, 0.55, 0.6], [0.9, 0.45, 0.1]];
const PERSON_TINTS = [[1, 1, 1], [0.9, 0.55, 0.45], [0.55, 0.7, 0.95], [0.6, 0.85, 0.55], [0.95, 0.85, 0.5], [0.8, 0.6, 0.85], [0.35, 0.35, 0.4]];
const pavementHalf = 17;                                                      // pavements run round each block, 17 m from its centre

function roadNeighbours(ix, iz) {
  const n = [];
  if (ix > 0) n.push([ix - 1, iz]); if (ix < ROADX.length - 1) n.push([ix + 1, iz]);
  if (iz > 0) n.push([ix, iz - 1]); if (iz < ROADZ.length - 1) n.push([ix, iz + 1]);
  return n;
}
const nodeXZ = (n) => [ROADX[n[0]], ROADZ[n[1]]];

function initTraffic() {
  if (!OHNO) return;
  for (let i = 0; i < 44; i++) {
    const a = [Math.floor(trng() * ROADX.length), Math.floor(trng() * ROADZ.length)], nb = roadNeighbours(...a), b = nb[Math.floor(trng() * nb.length)];
    CARS.push({ a, b, t: trng(), v: 0, cruise: tr(6, 10), tint: CAR_TINTS[i % CAR_TINTS.length], x: 0, z: 0, yaw: 0, swept: 0, state: 'drive', init: false });
  }
  const loopPerson = (bx, bz) => PEOPLE.push({ kind: 'loop', bx, bz, u: tr(0, 8 * pavementHalf), dir: trng() < 0.5 ? 1 : -1, speed: tr(1.2, 1.7), wait: 0, tint: PERSON_TINTS[Math.floor(trng() * PERSON_TINTS.length)], x: 0, z: 0, yaw: 0, state: 'walk', swept: 0 });
  for (let i = -2; i <= 2; i++) for (let j = 1; j <= 3; j++) {
    if (i === 0 && j === 1) continue;                                          // the plaza has its own wanderers
    for (let k = 0; k < 4; k++) loopPerson(i * 48, -230 - 48 * j);
  }
  for (let k = 0; k < 12; k++) PEOPLE.push({ kind: 'plaza', x: tr(-12, 12), z: -278 + tr(-12, 12), tx: 0, tz: -278, speed: tr(1.1, 1.6), wait: 0, tint: PERSON_TINTS[k % PERSON_TINTS.length], yaw: 0, state: 'walk', swept: 0, t: 0 });
  for (let k = 0; k < 16; k++) PEOPLE.push({ kind: 'quay', x: tr(-115, 115), z: -208.5, dir: trng() < 0.5 ? 1 : -1, speed: tr(1.2, 1.6), wait: 0, tint: PERSON_TINTS[k % PERSON_TINTS.length], yaw: 0, state: 'walk', swept: 0 });
}

// position and heading along a block's pavement loop
function loopPos(p) {
  const h = pavementHalf, L = 8 * h, u = ((p.u % L) + L) % L, s = u / (2 * h);
  const side = Math.floor(s), f = (s - side) * 2 * h - h;
  let x, z, dx, dz;
  if (side === 0) { x = f; z = -h; dx = 1; dz = 0; } else if (side === 1) { x = h; z = f; dx = 0; dz = 1; } else if (side === 2) { x = -f; z = h; dx = -1; dz = 0; } else { x = -h; z = -f; dx = 0; dz = -1; }
  return [p.bx + x, p.bz + z, dx * p.dir, dz * p.dir];
}

function updateTraffic(dt) {
  if (!OHNO || !W3D || !started) return;
  const warn = TSU.state === 'warning' || TSU.state === 'running';
  const flood = (x, z) => (TSU.state === 'running' ? tsunamiAt(x, z) - CITY.h : 0);
  const swept = (o, x, z, dt2, spin) => {                                       // carried along by the flood, then gone
    o.state = 'swept'; o.swept += dt2;
    const d = Math.min(Math.max(flood(x, z), 0), 25), v = 3 + d * 0.5, nx = x + TSU.dx * v * dt2, nz = z + TSU.dz * v * dt2;
    if (!solidBoxAt(nx, nz, CITY.h, CITY.h + 1.5)) { o.x = nx; o.z = nz; }
    o.yaw += dt2 * spin;
  };

  for (const c of CARS) {
    if (c.gone) continue;
    const A = nodeXZ(c.a), B = nodeXZ(c.b), len = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
    if (!c.init) { c.x = A[0] + dx * len * c.t - dz * 3; c.z = A[1] + dz * len * c.t + dx * 3; c.yaw = Math.atan2(dx, dz); c.init = true; }
    if (c.state === 'swept' || flood(c.x, c.z) > 0.5) { swept(c, c.x, c.z, dt, 0.9); if (c.swept > 9) c.gone = true; continue; }
    // keep a gap to the car ahead in the same lane
    let ahead = 1e9;
    for (const o of CARS) if (o !== c && !o.gone && o.state === 'drive' && o.a[0] === c.a[0] && o.a[1] === c.a[1] && o.b[0] === c.b[0] && o.b[1] === c.b[1] && o.t > c.t) ahead = Math.min(ahead, (o.t - c.t) * len);
    const cruise = warn ? c.cruise * 1.6 : c.cruise;
    const target = ahead < 9 ? 0 : ahead < 18 ? cruise * 0.4 : cruise;
    c.v += (target - c.v) * Math.min(1, 3 * dt);
    c.t += c.v * dt / len;
    if (c.t >= 1) {                                                              // at the junction: pick the next street (running from the coast when the warning is on)
      const nb = roadNeighbours(...c.b).filter((n) => !(n[0] === c.a[0] && n[1] === c.a[1]));
      const opts = nb.length ? nb : [c.a];
      let next = opts[Math.floor(trng() * opts.length)];
      if (warn) { const south = opts.filter((n) => ROADZ[n[1]] < ROADZ[c.b[1]]); if (south.length) next = south[Math.floor(trng() * south.length)]; }
      c.a = c.b; c.b = next; c.t = 0;
    }
    const A2 = nodeXZ(c.a), B2 = nodeXZ(c.b), l2 = Math.hypot(B2[0] - A2[0], B2[1] - A2[1]), ux = (B2[0] - A2[0]) / l2, uz = (B2[1] - A2[1]) / l2;
    const tx = A2[0] + ux * l2 * c.t - uz * 3, tz = A2[1] + uz * l2 * c.t + ux * 3, k = 1 - Math.exp(-7 * dt);
    c.x += (tx - c.x) * k; c.z += (tz - c.z) * k;
    let dy = tz - c.z, dxx = tx - c.x, ang = Math.atan2(ux, uz), da = Math.atan2(Math.sin(ang - c.yaw), Math.cos(ang - c.yaw));
    c.yaw += da * Math.min(1, 6 * dt);
  }

  for (const p of PEOPLE) {
    if (p.gone) continue;
    if (p.kind === 'loop' && !p.init) { const q = loopPos(p); p.x = q[0]; p.z = q[1]; p.init = true; }
    if (p.state === 'swept' || flood(p.x, p.z) > 0.7) { swept(p, p.x, p.z, dt, 2.5); if (p.swept > 3) p.gone = true; continue; }
    if (warn && trng() < dt * 0.1) { p.gone = true; continue; }                  // most make it into the towers
    const run = warn ? 2.6 : 1;
    if (p.wait > 0) { p.wait -= dt; continue; }
    if (p.kind === 'loop') {
      p.u += p.dir * p.speed * run * dt;
      const q = loopPos(p); p.x = q[0]; p.z = q[1]; p.yaw = Math.atan2(q[2], q[3]);
      if (!warn && trng() < dt * 0.02) p.wait = tr(2, 6);
    } else if (p.kind === 'quay') {
      p.x += p.dir * p.speed * run * dt;
      if (p.x > 120 || p.x < -120) { p.dir = -p.dir; p.x = Math.min(120, Math.max(-120, p.x)); }
      p.yaw = Math.atan2(p.dir, 0);
      if (!warn && trng() < dt * 0.02) p.wait = tr(2, 6);
    } else {                                                                      // plaza: wander between random spots in the square
      if (Math.hypot(p.tx - p.x, p.tz - p.z) < 0.8 || p.tx === 0) { p.tx = tr(-13, 13); p.tz = -278 + tr(-13, 13); p.wait = tr(0, 4); continue; }
      const d = Math.hypot(p.tx - p.x, p.tz - p.z), ux = (p.tx - p.x) / d, uz = (p.tz - p.z) / d;
      p.x += ux * p.speed * run * dt; p.z += uz * p.speed * run * dt; p.yaw = Math.atan2(ux, uz);
    }
  }
}

function trafficInstances(inst, push) {
  if (!OHNO) return;
  const y = CITY.h + 0.06, near = (o) => Math.abs(o.x - P.pos[0]) < 700 && Math.abs(o.z - P.pos[2]) < 700;
  for (const c of CARS) {
    if (c.gone || !c.init || !near(c)) continue;
    const sw = c.state === 'swept', t = c.swept;
    push('car', inst([c.x, sw ? y + 0.3 + Math.sin(t * 3 + c.x) * 0.4 : y, c.z], 1, c.yaw, sw ? Math.sin(t * 2.2) * 0.5 : 0, sw ? Math.sin(t * 1.7 + 1) * 0.7 : 0, 0, c.tint, 0, MAT.PAINT));
  }
  for (const p of PEOPLE) {
    if (p.gone || !near(p) || (p.kind === 'loop' && !p.init)) continue;
    const moving = p.state === 'walk' && p.wait <= 0, bob = moving ? Math.abs(Math.sin(simTime * 7 + p.x)) * 0.07 : 0;
    push('person', inst([p.x, y + bob, p.z], 1, p.yaw, p.state === 'swept' ? 1.2 : 0, p.state === 'swept' ? Math.sin(p.swept * 4) * 0.8 : 0, 0, p.tint, 0, MAT.PAINT));
  }
}
