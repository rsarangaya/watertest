// ---- the way bossfights.js drives it ----
const SYNC = { acc: 0 };
function init(kind, pos, yaw) {
  who = kind; foe = 'beast'; gameType = 'kaiju'; mode = 'play';
  resetPlayer(); resetEnemy(); waves = []; slides = []; rubble = []; flames = []; blasts = []; impacts.length = 0; thrown.length = 0; history = []; popup.t = 0; hitStop = 0; truce.t = 0;
  P.look = randomLook(); E.look = randomLook(); mobs.clear(); keys.clear(); pressed.clear(); released.clear();
  startRaid(); raid.phase = 'fight'; fighting = true; E.dead = true;
  P.hp = 100; P.x = P.px = pos[0]; P.z = P.pz = pos[2]; P.y = P.py = Math.max(pos[1], GROUND(pos[0], pos[2])); P.yaw = yaw; cam.yaw = yaw; cam.pitch = -.05; cam.pos = [pos[0], pos[1] + 5, pos[2]]; cam.dist = ROSTER[kind].camD;
  SYNC.acc = 0;
}
// one frame of input in, as many fixed steps as that frame holds
function advance(dt, inp) {
  cam.yaw = inp.yaw; cam.pitch = inp.pitch;
  keys.clear(); for (const k of inp.held) keys.add(k);
  for (const k of inp.pressed) pressed.add(k);
  for (const k of inp.released) released.add(k);
  SYNC.acc += (hitStop > 0 ? .12 : 1) * dt; hitStop -= dt;
  let n = 0;
  while (SYNC.acc >= STEP && n++ < 14) { step(STEP); SYNC.acc -= STEP; }
  if (n >= 14) SYNC.acc = 0;
  P.hp = 100; truce.t = 0; fighting = true;
  return cam.yaw;
}
// the fighter and all their effects as boxes: [x, y, z, material, sx, sy, sz, yaw, [r, g, b], pitch, roll]
function frame(dt, time) {
  fxDt = Math.min(dt, .1); BOXES = []; dynCount = 0;
  const a = SYNC.acc / STEP, real = [P.x, P.y, P.z];
  P.x = P.px + (real[0] - P.px) * a; P.y = P.py + (real[1] - P.py) * a; P.z = P.pz + (real[2] - P.pz) * a;
  drawnAt[0] = P.x; drawnAt[1] = P.y; drawnAt[2] = P.z;
  buildDynamic(time);
  [P.x, P.y, P.z] = real;
  return BOXES;
}
function camera(dt, time) { updateCamera(Math.min(dt, .1), time, 1.78); return VIEW; }
// something of the beasts' hit me: ManeuverTest's own rules (parry, brace, dodge frames, armour) decide how much of it lands
function hurt(amount, fx, fz) { P.hp = 100; const landed = hurtPlayer(amount, fx, fz, 16); const loss = Math.max(0, 100 - P.hp); P.hp = 100; return landed ? loss : 0; }
return { init, advance, frame, camera, hurt, P, E, cam, ROSTER, COOLDOWNS, raid, get popup() { return popup; }, get waves() { return waves; }, get thrown() { return thrown; }, get blasts() { return blasts; }, keys, pressed, released, get who() { return who; }, get view() { return VIEW; }, STEP, perkOf: perk, get gameType() { return gameType; } };
})();
