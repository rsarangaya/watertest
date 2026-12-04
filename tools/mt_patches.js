// The text edits made to ManeuverTest's source. Each one either replaces a piece of its city/page/network plumbing with a hook into this game,
// or points its monster ("Kaiju") code at this game's beasts. Anything not listed here runs exactly as ManeuverTest wrote it.
module.exports = [
  // the fighter's boxes are collected instead of written to a GPU buffer
  { label: 'push', cut: ['const push = (x, y, z, m, sx, sy, sz, yaw, c, pitch = 0, roll = 0) =>', 'const NAVY'],
    with: "const push = (x, y, z, m, sx, sy, sz, yaw, c, pitch = 0, roll = 0) => { if (tint) c = [c[2] * .8 + .12, c[1] * .45, c[0] * .45]; BOXES.push([x, y, z, m, sx, sy, sz, yaw, c, pitch, roll]); dynCount++; };\n\n" },
  { label: 'no ground slab', find: "  push(0, -1, 0, 2, HALF * BLOCK * 2 + 60, 2, HALF * BLOCK * 2 + 60, 0, [.2,.21,.23]);\n", repl: '' },
  { label: 'no stock monsters drawn', cut: ['function drawBeasts(time) {', 'function raidHud() {'], with: 'function drawBeasts(time) {}\n' },
  // standing on the ground has no give (no sinking); moving along it has a little, so a rise ahead is not a wall
  { label: 'give by axis', find: 'function moveAxis(axis, d) {',
    repl: `function moveAxis(axis, d) { giveNow = axis === 'y' ? 0 : GIVE; try { return moveAxis0(axis, d); } finally { giveNow = GIVE; } }
function moveAxis0(axis, d) {` },
  // walking onto slightly higher ground is a step, not a wall
  { label: 'step up', find: "  P[axis] = from + d;\n  if (!blockedAt(P.x, P.y, P.z)) return false;",
    repl: "  P[axis] = from + d;\n  if (axis !== 'y') { const lift = GROUNDMAX(P.x, P.z) - P.y; if (lift > 0 && lift < .6 && !blockedAt(P.x, P.y + lift, P.z)) { P.y += lift; return false; } }\n  if (!blockedAt(P.x, P.y, P.z)) return false;" },
  // the city's square edge (about 286 m out) is not this map's edge; this game's own boundary (PLAY_R) is
  { label: 'no city wall', find: '  const limit = HALF * BLOCK - 2;', repl: '  const limit = 1e6;' },
  // the monsters are this game's beasts: a blast or a shot lands on whichever weak spot it reaches
  { label: 'beast damage', cut: ['function hurtBeast(m, dmg, mine = true) {', '// choose the monster to stand in as E'],
    with: `function hurtBeast(m, dmg, mine = true, at = null, rad = null) {
  if (!m || m.dead || dmg <= 0) return;
  const p = at || (m === raid.focus ? [E.x, E.y + 1.6, E.z] : [m.x, m.y + Math.min(m.h, 4) * .6, m.z]);
  const got = HK.hurt ? HK.hurt(m.id, dmg, p, rad ?? m.r + 2, !at) : 0;
  m.hurtT = .18;
  if (got > 0) { if (mine) { chargeUlt(dmg / 14); landed(Math.min(dmg, 99), false, p); } hitStop = Math.max(hitStop, .02); sfx(.5, 1500, .1); }
  if (m === raid.focus) { E.hp = m.hp; E.dead = m.dead; }
}
function killBeast(m) {}
// a blast anywhere hurts every monster inside it
function strikeBeasts(x, y, z, r) {
  for (const m of raid.mobs) if (!m.dead && m.inv <= 0) {
    const cy = clamp(y, m.y, m.y + m.h);
    if (Math.hypot(m.x - x, cy - y, m.z - z) < r + m.r) {
      m.inv = .12; if (m === raid.focus) E.inv = .12;
      const dx = x - m.x, dz = z - m.z, dl = Math.hypot(dx, dz) || 1, k = Math.min(dl, m.r) / dl;
      hurtBeast(m, (r >= 7 ? 30 : r >= 5 ? 18 : 8) * (ROSTER[who].deal || 1) * heatBoost(), true, [m.x + dx * k, cy, m.z + dz * k], Math.min(9, r + 2));
    }
  }
}
const mobs = new Map();
function syncMobs() {
  const list = HK.beasts ? HK.beasts() : [];
  raid.mobs = list.map((b) => {
    let m = mobs.get(b.id);
    if (!m) mobs.set(b.id, m = { id: b.id, name: b.name, huge: true, type: 'kaiju', size: 2.4, vx: 0, vy: 0, vz: 0, yaw: 0, stun: 0, inv: 0, hurtT: 0, dazed: 0, ccGuard: 0, flung: false, swing: 0, grounded: true, dead: false, fall: 0, state: 'walk', move: '', t: 0, hp: 1, max: 1, called: false });
    Object.assign(m, { x: b.x, y: b.y, z: b.z, h: b.h, r: b.r, yaw: b.yaw, hp: b.hp, max: b.max, dead: false });
    if (m !== raid.focus) m.inv -= STEP;
    return m;
  });
}
` },
  { label: 'stepRaid', cut: ['function stepRaid(dt) {', 'const waveCall'], with: "function stepRaid(dt) { beastStore(); if (who === 'build') stepBuild(dt); }\n" },
  { label: 'sync monsters each step', find: "  if (gameType === 'kaiju') beastFocus();", repl: "  if (gameType === 'kaiju') { syncMobs(); beastFocus(); }" },
];
