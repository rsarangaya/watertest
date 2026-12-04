// Boss Fights: the Oh No land map and its seven beasts, fought with the fighters from rsarangaya/ManeuverTest
// (Super City Leveler 5000). Third person; each fighter keeps its ManeuverTest model, stats and move names, and uses
// them against the beasts. The beasts do not change: they still take damage through their own weak spots (legendHit).
// Not part of any other mode: nothing here runs unless FFON is true (picked from the Boss Fights menu).
//
//   Left / right click  the fighter's two basic attacks      F G T Z X R  the fighter's moves      Q  ultimate
//   Space  jump (a second jump in the air)      V  dodge (the game's own dash, nothing can hurt you while it lasts)
'use strict';

let FFON = false, strikeMult = 1;                     // strikeMult: how many spear hits one fighter hit is worth (read by legendHurt)
const FF_PICK = { kind: 'slash' };

// ---------------------------------------------------------------- the roster: stats from ManeuverTest, moves written for these beasts
const FIGHTERS = {
  slash: { name: 'SLASHYGAL', role: 'Greatsword duelist', speed: 1.02, jump: 1, armor: .62, hp: 1350, camH: 3.1, camD: 8, stats: [5, 3, 4, 4], col: [1, .25, .35], css: '#ff6b7e',
    desc: "She actually got here by mistake. She's a cosplayer that made her own costume, and she's just fken strong for some reason.",
    moves: [['LMB', 'Heavy Cuts', 'Three wide slashes, one per click'], ['RMB', 'Air Dash Cut', 'Slice along your aim; a hit gives the dash back'], ['F', 'Skysplitter', 'Hop, then one long downward slash that cracks the ground'],
      ['X', 'Piercing Stab', 'A thrust that drives far'], ['G', 'Sword Wave', 'A flying crescent'], ['T', 'Rising Cut', 'Launches you skyward, slashing'], ['Z', 'Parry', 'A split second that turns any hit aside'], ['Q', 'Horizon Cut', 'Ultimate: the sky darkens and one huge diagonal cut falls on the beast']] },
  cinder: { name: 'FIREBOI', role: 'Twin-blade ember knight', speed: 1.1, jump: 1, armor: .76, hp: 1200, camH: 4.3, camD: 10, stats: [4, 4, 3, 3], col: [1, .5, .1], css: '#ff9a3c',
    desc: 'Samurai guy that listened to my mixtape. Now he wants to spread it everywhere.',
    moves: [['LMB', 'Twin Fangs', 'Three-cut combo'], ['RMB', 'Ember Dash', 'Cut straight through anything'], ['X', 'Fire Wheel (hold)', 'Spinning blades; you can still move'], ['F', 'Comet Cleave', 'Leap and crash down on your aim'],
      ['G', 'Cross Flare', 'A burning X that flies far'], ['T', 'Phoenix Rise', 'Uppercut that launches you skyward'], ['Z', 'Flicker', 'Blink a short way where you aim'], ['Q', 'Inferno', 'Ultimate: white hot and faster, every hit bursts into fire']] },
  brute: { name: 'TANKBOI', role: 'Colossal beast', speed: .8, jump: 1, armor: .38, hp: 1800, camH: 4.8, camD: 11, stats: [3, 1, 2, 5], col: [.85, .4, .25], css: '#e07a4a',
    desc: 'Big chunky boi. Can get chunkier.',
    moves: [['LMB', 'Hammer Fists', 'Very fast alternating left and right'], ['RMB', 'Bull Rush', 'Barrel forward, shoving everything'], ['Space', 'Titan Leap', 'A huge jump. The landing cracks the ground'], ['Z', 'Titan Kick', 'A front kick that launches'], ['R', 'Tail Whack', 'A full turn that catches everything around him'], ['F', 'Landslide', 'Rip up the ground and send a rolling wall of rubble'],
      ['G', 'Boulder Toss', 'Hurl a boulder'], ['T', 'Thunderclap', 'A ranged shockwave that grows as it flies'], ['X', 'Brace (hold)', 'Blocks most damage while you creep'], ['Q', 'Titan Form', 'Ultimate: bigger, tougher and unstoppable']] },
  halo: { name: 'LIGHTBOT™', role: 'Sun-powered combat drone', speed: 1.15, jump: 1, armor: 1.05, hp: 1050, camH: 3.1, camD: 7.5, stats: [3, 5, 4, 2], col: [1, .85, .3], css: '#ffd447',
    desc: 'A drone with some solar panels went rogue! Oh noo!!',
    moves: [['Space', 'Flight', 'Jump again in the air to take off; you fly where you look. Shift boosts, C descends'], ['LMB', 'Solar Strikes', 'Alternating punches'], ['RMB', 'Sun Gaze (hold)', 'Twin beams that cut what you look at'], ['X', 'Comet Punch', 'Charge, then fly through them'],
      ['F', 'Skyfall', 'Dive onto your aim'], ['T', 'Gale', 'A blast of wind'], ['Z', 'Sonic Burst', 'Shockwave all around you'], ['Q', 'Solar Flare', 'Ultimate: a pillar of light on whatever you aim at']] },
  shoot: { name: 'SHOOTYGAL', role: 'Mercenary gunslinger', speed: 1.22, jump: 1.05, armor: .88, hp: 1100, camH: 3, camD: 7, stats: [4, 5, 5, 2], col: [1, .55, .15], css: '#ffae45',
    desc: 'Pew pew lady. Mercenary for hire.',
    moves: [['LMB', 'Rifle (hold)', 'One precise round at a time; twelve to a magazine'], ['RMB', 'Shotgun', 'Brutal up close, weak at range'], ['R', 'Reload roll', 'Dodge and refill the magazine'], ['G', 'Net', 'Shoves them and stops a charge dead'], ['Z', 'Flash round', 'Whites out their eyes'], ['X', 'Ricochet shot', 'Bounces off up to two walls, turning toward them each time'], ['T', 'Jump pad', 'Launches whoever steps on it, very high'],
      ['F', 'Trip mine', 'Goes off when a beast touches it'], ['Q', 'Railgun', 'Ultimate: superspeed, and each shot goes straight through everything']] },
  ninja: { name: 'NINJABOI', role: 'Shadow-clone trickster', speed: 1.2, jump: 1.05, armor: .8, hp: 1150, camH: 3, camD: 7, stats: [3, 5, 3, 3], col: [.3, .9, 1], css: '#7de8ff',
    desc: 'A secret. You did not see him.',
    moves: [['LMB', 'Taijutsu', 'Punch, kick, kick, and a rising kick that launches'], ['RMB', 'Kunai throw', 'A quick knife where you aim'], ['F', 'Vortex Orb', 'A ball of wind that drives through'], ['G', 'Shuriken fan', 'Five blades in a spread'],
      ['T', 'Shadow Clone', 'Up to two copies that throw knives at the beast. Frail and weak'], ['Z', 'Smoke Step', 'Vanish and come out ahead'], ['Q', 'Tempest Star', 'Ultimate: a giant wind shuriken that bursts into a storm of blades']] },
  build: { name: 'BUILDBOI', role: 'Tech genius', speed: 1, jump: 1, armor: .8, hp: 1100, camH: 3, camD: 7.5, stats: [3, 3, 4, 3], col: [.15, .85, 1], css: '#4fdcff',
    desc: 'Smartest guy in the room. Ask him, he will tell you. Built the cannon himself.',
    moves: [['LMB', 'Pulse Pistol (hold)', 'Hold to fire'], ['RMB', 'Hard-light Wrench', 'A heavy swing. Hit your own turret to repair it and make it fire faster'], ['F', 'Turret', 'Shoots the nearest beast. Two at most'], ['G', 'Shield Generator', 'A dome that soaks damage for anyone inside until it breaks'],
      ['Z', 'Mine', 'Goes off when a beast touches it'], ['R', 'Overclock', 'Turrets fire twice as fast for 6 s'], ['Q', 'Siege Cannon', 'Ultimate: plant, then fire two tower-levelling shells. Half damage taken']] },
  civ: { name: 'CIVILIANBOI', role: 'Normal guy', speed: .7, jump: .75, armor: 1, hp: 1000, camH: 2.6, camD: 6, stats: [1, 2, 1, 1], col: [.9, .7, .4], css: '#e8c987',
    desc: "He's just a normal guy.",
    moves: [['LMB', 'Punches', 'Jab, cross, hook, uppercut'], ['RMB', 'Yell', 'Some choice words'], ['Q', 'Car', 'Ultimate: drive for a while. Running a beast over hurts it']] },
  hero: { name: 'CHAINBOI', role: 'Kusarigama drifter', speed: 1.18, jump: 1, armor: .78, hp: 1100, camH: 2.65, camD: 6, stats: [3, 5, 5, 2], col: [.45, .8, 1], css: '#7ccfff',
    desc: 'Ninja guy, and looks hella fresh.',
    moves: [['LMB', 'Sickle combo', 'Three cuts in one go'], ['RMB', 'Chain (hold)', 'Hooks what you aim at and drags you to it; let go to fly'], ['F', 'Meteor Drop', 'Hurls the ball down and follows it'], ['G', 'Sickle Throw', 'A spinning sickle that goes through'],
      ['Q', 'Reaper Sphere', 'Ultimate: a full sphere of blades']] },
};
const FF_ORDER = ['slash', 'cinder', 'brute', 'halo', 'shoot', 'hero', 'ninja', 'build', 'civ'];

// ---------------------------------------------------------------- the box mesh every fighter is drawn with
function fighterMeshes() {
  const m = new Mesh();
  m.box([0, 0, 0], [0.5, 0, 0], [0, 0.5, 0], [0, 0, 0.5], [1, 1, 1]);
  return { mtbox: m };
}

// ---------------------------------------------------------------- state
const F = {
  kind: 'slash', def: FIGHTERS.slash, act: null, cd: {}, ult: 0, sun: 100, ammo: 12, reload: 0, proj: [], fx: [], pads: [], mines: [], clones: [], turrets: [], dome: null, buff: {}, hurtT: 0, parry: 0, brace: false, kickT: 0,
  yaw: 0, phase: 0, comboN: 0, comboT: 0, airJumps: 1, flying: false, hook: null, grounded: true, wasGrounded: true, titanLand: false, eye: [0, 0, 0], t: 0, iframes: 0, wheel: 0, gaze: 0, dmgMul: 1,
  model: { state: 'idle', move: '', t: 0, n: 0, hits: 0 },
};
const ffIn = { m0: false, m1: false, m0p: false, m1p: false };
addEventListener('mousedown', (e) => { if (!FFON || !started || paused || !(locked || dragging)) return; if (e.button === 0) { ffIn.m0 = ffIn.m0p = true; } if (e.button === 2) { ffIn.m1 = ffIn.m1p = true; } });
addEventListener('mouseup', (e) => { if (e.button === 0) ffIn.m0 = false; if (e.button === 2) ffIn.m1 = false; });
addEventListener('blur', () => { ffIn.m0 = ffIn.m1 = false; });

function startFighter() {
  FFON = true;
  Object.assign(F, { kind: FF_PICK.kind, def: FIGHTERS[FF_PICK.kind], act: null, cd: {}, ult: 0, sun: 100, ammo: 12, reload: 0, proj: [], fx: [], pads: [], mines: [], clones: [], turrets: [], dome: null, buff: {}, hurtT: 0, parry: 0, brace: false, kickT: 0,
    comboN: 0, comboT: 0, airJumps: 1, flying: false, hook: null, titanLand: false, iframes: 0, wheel: 0, gaze: 0, dmgMul: 1, t: 0 });
  F.yaw = P.yaw;
  ffHudBuild();
  document.body.classList.add('fighting');
}

// ---------------------------------------------------------------- small helpers
const feetY = () => P.pos[1] - 1.55;
const chestP = () => [P.pos[0], P.pos[1] - 0.35, P.pos[2]];
const rad = Math.PI / 180;
function ffAimPoint(maxD = 130) {                                   // where the crosshair lands: terrain or boxes first, else a point out in the air
  const f = forward(), e = F.eye;
  for (let d = 8; d <= maxD; d += 4) {
    const q = V3.add(e, V3.scl(f, d));
    if (q[1] < floorY(q[0], q[2]) + 0.3 || solidBoxAt(q[0], q[2], q[1] - 0.4, q[1] + 0.4)) return q;
  }
  return V3.add(e, V3.scl(f, maxD));
}
const ffSolid = (q) => q[1] < floorY(q[0], q[2]) + 0.2 || solidBoxAt(q[0], q[2], q[1] - 0.3, q[1] + 0.3);
const fightingBeasts = () => LEGENDS.filter((L) => L.land && L.state === 'fight' && !(L.emerge > 0));
function nearestBeast(from = P.pos) { let best = null, bd = 1e9; for (const L of fightingBeasts()) { const d = Math.hypot(L.x - from[0], L.z - from[2]); if (d < bd) { bd = d; best = L; } } return best; }

// every hit a fighter lands goes through here: it is worth w spear hits (times the fighter's own boost), and charges the ultimate
function ffStrike(p, w) {
  strikeMult = w * F.dmgMul * (F.buff.inferno > 0 ? 1.4 : 1) * (F.buff.titan > 0 ? 1.35 : 1);
  const hit = legendHit(p);
  strikeMult = 1;
  if (hit) {
    F.ult = Math.min(100, F.ult + w * 1.3);
    CT.shake = Math.max(CT.shake, 0.12 + Math.min(0.5, w * 0.06));
    spark(p, F.def.col, Math.min(30, 6 + w * 3));
    if (F.buff.inferno > 0) spark(p, [1, .35, .05], 14);
    Sound.tone(w > 3 ? 160 : 260, 0.16, 0.14);
  }
  return hit;
}
function ffUltHurt(frac, at) {                                      // an ultimate bypasses weak points: a share of the beast's whole health
  const L = nearestBeast(); if (!L) return false;
  legendHurt(L, L.max * frac * (F.buff.titan > 0 ? 1.2 : 1), at || L.at(0, 35 * (L.k || 1), 0));
  CT.shake = 1.4; return true;
}
// a swing: look for the beast along the aim, a little to each side and above/below, and hit the first thing found
function ffMelee(w, reach = 8, spread = 2.4) {
  const o = chestP(), f = forward(), right = V3.norm(V3.cross(f, [0, 1, 0]));
  for (let d = 2; d <= reach; d += 2) for (const [sx, sy] of [[0, 0], [0, 1], [1, 0], [-1, 0], [0, -1]]) {
    const q = V3.add(V3.add(V3.add(o, V3.scl(f, d)), V3.scl(right, sx * spread)), [0, sy * spread * 0.8, 0]);
    if (ffStrike(q, w)) return true;
  }
  return false;
}
// a burst around a point: one hit on whatever is in it, preferring the highest point (heads)
function ffBlast(c, r, w) {
  for (const dy of [r, r * 0.55, 0]) for (const k of [0, 0.5, 1]) for (let i = 0; i < (k ? 8 : 1); i++) {
    const a = i / 8 * 6.2832; if (ffStrike([c[0] + Math.cos(a) * r * k, c[1] + dy, c[2] + Math.sin(a) * r * k], w)) return true;
  }
  return false;
}
function ffRing(c, r0, r1, life, col, tilt = 0) { F.fx.push({ k: 'ring', p: [...c], r0, r1, t: 0, life, col, tilt }); }
function ffBolt(from, to, col, life = 0.25, width = 1) { F.fx.push({ k: 'beam', a: [...from], b: [...to], t: 0, life, col, width }); }
const VIS = { bolt: 'shot', blade: 'arc', cross: 'cross', sickle: 'sickle', orb: 'shock', boulder: 'rock' };
function ffShoot(o) { const q = Object.assign({ p: chestP(), v: [0, 0, 1], life: 1.5, w: 2, r: 2, kind: 'bolt', col: F.def.col, size: 1, pierce: false, hitT: 0, age: 0, g: 0 }, o); q.vis = q.vis || VIS[q.kind]; F.proj.push(q); }
const shotDir = (from) => V3.norm(V3.sub(ffAimPoint(), from));
const cdReady = (key) => !(F.cd[key] > 0);
const setCd = (key, s) => { F.cd[key] = s; F.cdMax = F.cdMax || {}; F.cdMax[key] = s; };

// ---------------------------------------------------------------- actions: one at a time, with a wind-up, a doing, a recovery and timed events
function begin(o) {
  F.act = Object.assign({ t: 0, wind: 0.1, doing: 0.25, rest: 0.15, anim: 'combo', n: 0, events: [], done: 0, slow: 0.45, owns: false, landed: 0 }, o);
  return F.act;
}
const actState = (a) => (a.t < a.wind ? 'wind' : a.t < a.wind + a.doing ? 'act' : 'rest');
function stepAct(dt) {
  const a = F.act; if (!a) return;
  a.t += dt;
  for (const e of a.events) if (!e.done && a.t >= a.wind + e.t) { e.done = true; e.fn(a); }
  if (a.upd) a.upd(dt, a);
  if (a.t >= a.wind + a.doing + a.rest) { if (a.end) a.end(a); F.act = null; }
}
const ev = (t, fn) => ({ t, fn, done: false });

// the shared pieces of fighters' moves
function dashAction(key, cdSecs, dist, dur, w, anim, o = {}) {
  const dir = o.flat ? V3.norm([forward()[0], 0, forward()[2]]) : forward(), speed = dist / dur;
  setCd(key, cdSecs);
  const hits = [];
  for (let k = 1; k <= 3; k++) hits.push(ev(dur * k / 3.2, () => { if (ffMelee(w, o.reach || 7, o.spread || 3)) { F.landedDash = true; if (o.refund) F.cd[key] = 0.2; } }));
  begin({ anim, wind: o.wind || 0.06, doing: dur, rest: 0.15, owns: true, dir, events: hits, slow: 1, face: true, upd(dt, a) {
    if (a.t > a.wind && a.t < a.wind + dur) { P.vel = V3.scl(a.dir, speed); F.iframes = 0.2; if (Math.random() < dt * 60) spark(P.pos, F.def.col, 1); }
    else if (a.t >= a.wind + dur) { P.vel = V3.scl(P.vel, Math.exp(-6 * dt)); P.vel[1] -= 26 * dt; }
  } });
  Sound.play(0.4, 700, 0.3);
}
function launchAction(key, cdSecs, vy, w, anim, name) {                 // a strike that sends you skyward
  setCd(key, cdSecs);
  begin({ anim, wind: 0.08, doing: 0.3, rest: 0.25, owns: true, slow: 0.6, face: true, events: [ev(0.02, () => { P.vel[1] = vy; P.vel[0] *= 0.4; P.vel[2] *= 0.4; ffMelee(w, 9, 3); ffRing(chestP(), 1, 7, 0.3, F.def.col, 1); Sound.play(0.4, 500, 0.4); })],
    upd(dt, a) { if (a.t > a.wind + 0.02) a.owns = false; } });
}
function slamAction(key, cdSecs, up, fwd, plunge, r, w, anim) {          // hop, plunge, and crash down on landing (also from the air)
  setCd(key, cdSecs);
  const f = forward(), flat = V3.norm([f[0], 0, f[2]]), air = !F.grounded;
  begin({ anim, wind: 0.1, doing: 4, rest: 0.25, owns: true, slow: 1, face: true, phase: air ? 1 : 0, pt: 0, flat,
    upd(dt, a) {
      a.pt += dt;
      if (a.phase === 0) { if (a.pt < 0.03) { P.vel[1] = up; P.vel[0] = a.flat[0] * fwd; P.vel[2] = a.flat[2] * fwd; } else P.vel[1] -= 26 * dt; if (a.pt > 0.42) { a.phase = 1; a.pt = 0; } }
      else {
        if (a.landed) { P.vel[1] -= 26 * dt; return; }
        a.hits = 1; const d = V3.norm([f[0] * 0.5 + a.flat[0] * 0.5, -1, f[2] * 0.5 + a.flat[2] * 0.5]);
        P.vel = [a.flat[0] * 10, plunge, a.flat[2] * 10]; F.iframes = 0.2;
        if (F.grounded && a.pt > 0.08) {
          const c = [P.pos[0] + a.flat[0] * 5, feetY() + 1, P.pos[2] + a.flat[2] * 5];
          ffBlast(c, r, w); ffRing(c, 2, r * 1.6, 0.5, F.def.col); CT.shake = Math.max(CT.shake, 0.9); Sound.play(0.5, 300, 0.5); spark(c, [.6, .55, .5], 40);
          a.doing = a.t - a.wind; a.owns = false; a.landed = 1;
        }
      }
    } });
  F.act.model = 'leap';
}

// ---------------------------------------------------------------- the kits
const KITS = {
  slash: {
    LMB: () => { const n = F.comboN % 3; F.comboN++; begin({ anim: 'combo', n, wind: 0.05, doing: 0.24, rest: 0.1, events: [ev(0.1, () => { ffMelee(n === 2 ? 3.6 : 2.5, 9, 3); P.vel[0] += Math.sin(P.yaw) * 5; P.vel[2] += Math.cos(P.yaw) * 5; ffRing(chestP(), 2, 8, 0.2, F.def.col, n === 2 ? 0 : 1); })], face: true }); Sound.play(0.3, 900, 0.2); },
    RMB: () => { if (!cdReady('RMB')) return; dashAction('RMB', 1.4, 34, 0.28, 3.2, 'dash', { refund: true }); },
    KeyF: () => { if (!cdReady('KeyF')) return; slamAction('KeyF', 3, 16, 12, -64, 13, 6, 'leap'); },
    KeyX: () => { if (!cdReady('KeyX')) return; dashAction('KeyX', 2, 15, 0.2, 4.2, 'stab', { reach: 9 }); },
    KeyG: () => { if (!cdReady('KeyG')) return; setCd('KeyG', 2); begin({ anim: 'wave', wind: 0.1, doing: 0.15, rest: 0.2, face: true, events: [ev(0, () => { const o = chestP(); ffShoot({ p: o, v: V3.scl(shotDir(o), 100), life: 1.6, w: 4.4, r: 4.5, kind: 'blade', size: 5, col: [1, .2, .3] }); Sound.play(0.4, 600, 0.3); })] }); },
    KeyT: () => { if (!cdReady('KeyT')) return; launchAction('KeyT', 4.5, 50, 3.2, 'rise'); },
    KeyZ: () => { if (!cdReady('KeyZ')) return; setCd('KeyZ', 1.5); F.parry = 0.4; begin({ anim: 'parry', wind: 0, doing: 0.4, rest: 0.15, slow: 0.7, face: true }); Sound.tone(900, 0.2, 0.12); },
    KeyQ: () => ult(1.1, 'horizon', () => { const L = nearestBeast(); const c = L ? L.at(0, 30 * (L.k || 1), 0) : ffAimPoint(); ffBolt(V3.add(c, [-50, 80, 0]), V3.add(c, [50, -5, 0]), [1, .15, .2], 0.6, 4); ffUltHurt(0.16, c); toast('<b class="warn">HORIZON CUT</b>', 1.5); }),
  },
  cinder: {
    LMB: () => { begin({ anim: 'combo', wind: 0.12, doing: 0.75, rest: 0.2, face: true, events: [0.1, 0.35, 0.6].map((t) => ev(t, () => { ffMelee(2.7, 9, 3); P.vel[0] += Math.sin(P.yaw) * 4; P.vel[2] += Math.cos(P.yaw) * 4; ffRing(chestP(), 2, 8, 0.2, F.def.col, 1); })) }); Sound.play(0.3, 700, 0.5); },
    RMB: () => { if (!cdReady('RMB')) return; dashAction('RMB', 2, 32, 0.3, 3.4, 'dash', { flat: false }); },
    KeyX: () => { if (!cdReady('KeyX')) return; setCd('KeyX', 3); begin({ anim: 'whirl', wind: 0.2, doing: 1.5, rest: 0.3, slow: 0.9, face: false, upd(dt, a) { if (a.t > a.wind && (a.wt = (a.wt || 0) + dt) > 0.2) { a.wt = 0; ffBlast(chestP(), 9, 1.6); ffRing(chestP(), 2, 9, 0.25, F.def.col, 0); } if (!keys.KeyX && a.t > a.wind + 0.3) a.doing = a.t - a.wind; } }); },
    KeyF: () => { if (!cdReady('KeyF')) return; slamAction('KeyF', 5, 26, 20, -60, 13, 6, 'leap'); },
    KeyG: () => { if (!cdReady('KeyG')) return; setCd('KeyG', 3); begin({ anim: 'wave', wind: 0.2, doing: 0.2, rest: 0.25, face: true, events: [ev(0, () => { const o = chestP(), d = shotDir(o); ffShoot({ p: o, v: V3.scl(d, 75), life: 1.5, w: 4.6, r: 5, kind: 'cross', size: 4, col: [1, .5, .1], pierce: true }); Sound.play(0.4, 400, 0.4); })] }); },
    KeyT: () => { if (!cdReady('KeyT')) return; launchAction('KeyT', 4.5, 50, 3.2, 'rise'); },
    KeyZ: () => { if (!cdReady('KeyZ')) return; setCd('KeyZ', 2); const d = V3.norm(forward()); begin({ anim: 'blink', wind: 0.1, doing: 0.1, rest: 0.1, events: [ev(0, () => { for (let k = 0; k < 8; k++) spark(P.pos, [1, .5, .1], 2); let dist = 22; while (dist > 2 && ffSolid(V3.add(P.pos, V3.scl(d, dist)))) dist -= 2; P.pos = V3.add(P.pos, V3.scl(d, dist)); P.vel = V3.scl(d, 8); F.iframes = 0.3; })] }); },
    KeyQ: () => ult(0.5, 'inferno', () => { F.buff.inferno = 6; toast('<b class="gold">INFERNO</b>', 1.2); }),
  },
  brute: {
    LMB: () => { const n = F.comboN % 2; F.comboN++; begin({ anim: 'combo', n, wind: 0.03, doing: 0.2, rest: 0.04, slow: 0.5, face: true, events: [ev(0.1, () => { ffMelee(2.3, 11, 4); ffRing(chestP(), 2, 10, 0.2, F.def.col, 1); CT.shake = Math.max(CT.shake, 0.2); })] }); Sound.play(0.35, 220, 0.2); },
    RMB: () => { if (!cdReady('RMB')) return; dashAction('RMB', 7, 36, 0.4, 2.6, 'dash', { flat: true, reach: 10, spread: 5 }); },
    KeyF: () => { if (!cdReady('KeyF')) return; setCd('KeyF', 8); begin({ anim: 'wave', wind: 0.3, doing: 0.2, rest: 0.4, slow: 0.3, face: true, events: [ev(0, () => { const o = chestP(), f = forward(), d = V3.norm([f[0], 0, f[2]]); ffShoot({ p: [o[0], feetY() + 2.5, o[2]], v: V3.scl(d, 42), life: 1.9, w: 3.6, r: 8, kind: 'ground', size: 3, pierce: true, col: [.6, .5, .4] }); CT.shake = 0.8; Sound.play(0.5, 150, 0.5); })] }); },
    KeyG: () => { if (!cdReady('KeyG')) return; setCd('KeyG', 6); begin({ anim: 'throw', wind: 0.3, doing: 0.2, rest: 0.35, slow: 0.3, face: true, events: [ev(0, () => { const o = V3.add(chestP(), [0, 3, 0]); ffShoot({ p: o, v: V3.scl(shotDir(o), 60), life: 2.5, w: 6, r: 4.5, kind: 'boulder', size: 2.2, g: 14, col: [.5, .45, .4] }); })] }); },
    KeyT: () => { if (!cdReady('KeyT')) return; setCd('KeyT', 5); begin({ anim: 'clap', wind: 0.45, doing: 0.2, rest: 0.4, slow: 0.3, face: true, events: [ev(0, () => { const o = chestP(); ffShoot({ p: o, v: V3.scl(shotDir(o), 55), life: 1.4, w: 4, r: 3, grow: 9, kind: 'orb', size: 3, col: [1, .8, .5] }); CT.shake = 0.6; Sound.play(0.5, 120, 0.5); })] }); },
    KeyZ: () => { if (!cdReady('KeyZ')) return; setCd('KeyZ', 6); begin({ anim: 'kick', wind: 0.3, doing: 0.2, rest: 0.3, slow: 0.2, face: true, events: [ev(0.07, () => { ffMelee(5.5, 12, 4); ffRing(chestP(), 2, 12, 0.3, F.def.col, 1); CT.shake = Math.max(CT.shake, 0.6); Sound.play(0.5, 150, 0.4); })] }); },
    KeyR: () => { if (!cdReady('KeyR')) return; setCd('KeyR', 5); begin({ anim: 'punch', wind: 0.4, doing: 0.3, rest: 0.3, slow: 0.3, face: true, events: [ev(0.1, () => { ffBlast(chestP(), 9, 4.6); ffRing(chestP(), 2, 12, 0.4, F.def.col); CT.shake = Math.max(CT.shake, 0.7); })] }); },
    KeyX: () => { if (!cdReady('KeyX')) return; begin({ anim: 'brace', wind: 0, doing: 99, rest: 0, slow: 0.4, face: true, upd(dt, a) { F.brace = true; if (!keys.KeyX) { a.doing = 0; a.t = a.wind + 0.0001; a.rest = 0; F.brace = false; setCd('KeyX', 0.4); } }, end() { F.brace = false; } }); },
    KeyQ: () => ult(0.5, 'titan', () => { F.buff.titan = 8; toast('<b class="gold">TITAN FORM</b>', 1.2); CT.shake = 1; }),
  },
  halo: {
    LMB: () => { const n = F.comboN % 2; F.comboN++; begin({ anim: 'combo', n, wind: 0.04, doing: 0.17, rest: 0.05, slow: F.flying ? 1 : 0.5, face: true, events: [ev(0.08, () => { ffMelee(2.2, 9, 3); ffRing(chestP(), 2, 8, 0.2, F.def.col, 1); })] }); Sound.play(0.3, 1100, 0.2); },
    RMB: () => { if (F.sun < 6) return; begin({ anim: 'beam', wind: 0.1, doing: 99, rest: 0.1, slow: 0.7, face: true, upd(dt, a) {
      if (!ffIn.m1 || F.sun < 1) { a.doing = Math.max(0, a.t - a.wind); return; }
      F.sun = Math.max(0, F.sun - 5 * dt); a.bt = (a.bt || 0) + dt;
      const o = chestP(), f = forward(); let end = V3.add(o, V3.scl(f, 90));
      for (let d = 8; d < 130; d += 6) { const q = V3.add(o, V3.scl(f, d)); if (ffSolid(q)) { end = q; break; } }
      F.beam = { a: o, b: end, t: 0.05 };
      if (a.bt > 0.1) { a.bt = 0; for (let d = 8; d < 130; d += 6) if (ffStrike(V3.add(o, V3.scl(f, d)), 0.9)) break; }
    } }); },
    KeyX: () => { if (!cdReady('KeyX')) return; dashAction('KeyX', 5, 40, 0.35, 4.6, 'dash', { wind: 0.4, reach: 9 }); },
    KeyF: () => { if (!cdReady('KeyF')) return; setCd('KeyF', 6); const tgt = ffAimPoint(); begin({ anim: 'dive', wind: 0.2, doing: 4, rest: 0.25, owns: true, slow: 1, face: true, upd(dt, a) {
      if (a.t < a.wind) { P.vel = [0, 4, 0]; return; }
      if (a.landed) { P.vel[1] -= 26 * dt; return; }
      const d = V3.norm(V3.sub(tgt, P.pos)); P.vel = V3.scl(d, 80); F.iframes = 0.2; a.hits = 1;
      if (V3.len(V3.sub(tgt, P.pos)) < 6 || F.grounded) { ffBlast(P.pos, 11, 5.2); ffRing(P.pos, 2, 18, 0.5, F.def.col); CT.shake = 1; Sound.play(0.5, 200, 0.5); a.doing = a.t - a.wind; a.owns = false; a.landed = 1; F.flying = false; }
    } }); },
    KeyT: () => { if (!cdReady('KeyT')) return; setCd('KeyT', 5); begin({ anim: 'gale', wind: 0.2, doing: 0.2, rest: 0.25, face: true, events: [ev(0, () => { const o = chestP(); ffShoot({ p: o, v: V3.scl(shotDir(o), 85), life: 1.3, w: 2.8, r: 6, kind: 'orb', size: 4, col: [.8, .95, 1], pierce: true }); })] }); },
    KeyZ: () => { if (!cdReady('KeyZ')) return; setCd('KeyZ', 7); begin({ anim: 'boom', wind: 0.3, doing: 0.2, rest: 0.3, face: true, events: [ev(0, () => { ffBlast(chestP(), 18, 3.6); ffRing(chestP(), 2, 22, 0.6, [1, .95, .7]); CT.shake = 0.8; Sound.play(0.5, 700, 0.5); })] }); },
    KeyQ: () => ult(0.7, 'flare', () => { const c = ffAimPoint(); F.fx.push({ k: 'pillar', p: c, t: 0, life: 1.2 }); ffRing(c, 3, 25, 0.8, [1, .9, .3]); ffUltHurt(0.17); toast('<b class="gold">SOLAR FLARE</b>', 1.5); }),
  },
  shoot: {
    LMB: () => { if (F.reload > 0 || F.rifleCd > 0) return; if (F.ammo <= 0) { F.reload = 1.4; return; } F.ammo--; F.rifleCd = 0.32; const o = chestP(), d = shotDir(o);
      ffShoot({ p: o, v: V3.scl(d, 190), life: 1.1, w: F.buff.rail > 0 ? 0 : 2.4, r: 1.8, kind: 'bolt', size: 0.5, col: [1, .8, .3] }); Sound.play(0.25, 1800, 0.12); P.vel[0] -= d[0] * 0.5; P.vel[2] -= d[2] * 0.5;
      F.act = null; begin({ anim: '', wind: 0, doing: 0.08, rest: 0.05, slow: 0.9, face: true, gun: 0 }); if (F.ammo <= 0) F.reload = 1.4; },
    RMB: () => { if (!cdReady('RMB')) return; setCd('RMB', 0.9); const o = chestP(), d = shotDir(o), right = V3.norm(V3.cross(d, [0, 1, 0]));
      for (let i = 0; i < 9; i++) ffShoot({ p: o, v: V3.scl(V3.norm(V3.add(d, V3.add(V3.scl(right, (Math.random() - 0.5) * 0.12), [0, (Math.random() - 0.5) * 0.12, 0]))), 150), life: 0.45, w: 0.9, r: 2.2, kind: 'bolt', vis: 'pellet', size: 0.35, col: [1, .6, .2] });
      begin({ anim: 'blast', wind: 0, doing: 0.2, rest: 0.25, slow: 0.7, face: true, gun: 1 }); Sound.play(0.5, 250, 0.3); CT.shake = Math.max(CT.shake, 0.25); P.vel[0] -= d[0] * 3; P.vel[2] -= d[2] * 3; },
    KeyR: () => { if (!cdReady('KeyR')) return; setCd('KeyR', 2.5); const f = forward(), d = V3.norm([f[0], 0, f[2]]); F.ammo = 12; F.reload = 0;
      begin({ anim: 'roll', wind: 0, doing: 0.4, rest: 0.1, owns: true, slow: 1, face: false, upd(dt, a) { if (a.t < a.wind + 0.4) { P.vel[0] = d[0] * 22; P.vel[2] = d[2] * 22; F.iframes = 0.2; } else a.owns = false; } }); Sound.tone(500, 0.2, 0.2); },
    KeyG: () => { if (!cdReady('KeyG')) return; setCd('KeyG', 4); const o = chestP(); ffShoot({ p: o, v: V3.scl(shotDir(o), 110), life: 1.2, w: 1, r: 3, vis: 'net', kind: 'orb', col: [.7, 1, .8], onHit: () => { const L = nearestBeast(); if (L) L.stun = Math.max(L.stun || 0, 1.5); toast('<span class="gold">NETTED</span>', 0.8); } }); begin({ anim: 'netshot', wind: 0.1, doing: 0.2, rest: 0.2, slow: 0.7, face: true, gun: 1 }); },
    KeyZ: () => { if (!cdReady('KeyZ')) return; setCd('KeyZ', 5); const o = chestP(); ffShoot({ p: o, v: V3.scl(shotDir(o), 130), life: 1.2, w: 0.6, r: 2.5, vis: 'flash', kind: 'orb', col: [1, 1, .9], onHit: () => { const L = nearestBeast(); if (L) L.stun = Math.max(L.stun || 0, 0.8); } }); begin({ anim: '', wind: 0, doing: 0.2, rest: 0.2, slow: 0.7, face: true }); },
    KeyX: () => { if (!cdReady('KeyX')) return; setCd('KeyX', 3); const o = chestP(); ffShoot({ p: o, v: V3.scl(shotDir(o), 170), life: 2.2, w: 3.6, r: 2, vis: 'ric', bounce: 2, col: [.4, 1, .9] }); begin({ anim: '', wind: 0, doing: 0.15, rest: 0.2, slow: 0.7, face: true }); Sound.play(0.3, 1500, 0.15); },
    KeyT: () => { if (!cdReady('KeyT')) return; setCd('KeyT', 6); F.pads.push({ x: P.pos[0] + Math.sin(P.yaw) * 2, z: P.pos[2] + Math.cos(P.yaw) * 2, t: 0, cd: 0 }); if (F.pads.length > 2) F.pads.shift(); begin({ anim: 'toss', wind: 0, doing: 0.2, rest: 0.1, face: true }); },
    KeyF: () => { if (!cdReady('KeyF')) return; setCd('KeyF', 5); F.mines.push({ p: [P.pos[0] + Math.sin(P.yaw) * 2, floorY(P.pos[0], P.pos[2]) + 0.4, P.pos[2] + Math.cos(P.yaw) * 2], t: 0, poll: 0 }); if (F.mines.length > 3) F.mines.shift(); begin({ anim: 'toss', wind: 0, doing: 0.2, rest: 0.1, face: true }); },
    KeyQ: () => ult(0.6, 'rail', () => { F.buff.rail = 10; F.ammo = 12; toast('<b class="gold">RAILGUN</b>', 1.2); }),
  },
  ninja: {
    LMB: () => { const n = F.comboN % 4; F.comboN++; begin({ anim: 'combo', n, wind: 0.02, doing: 0.22, rest: 0.05, face: true, events: [ev(0.09, () => { ffMelee(n === 3 ? 3.4 : 2.2, 8.5, 3); if (n === 3) P.vel[1] = Math.max(P.vel[1], 16); P.vel[0] += Math.sin(P.yaw) * 4; P.vel[2] += Math.cos(P.yaw) * 4; ffRing(chestP(), 2, 7, 0.2, F.def.col, 1); })] }); Sound.play(0.3, 1200, 0.2); },
    RMB: () => { if (!cdReady('RMB')) return; setCd('RMB', 0.35); begin({ anim: 'throw', wind: 0.03, doing: 0.15, rest: 0.05, face: true, events: [ev(0, () => { const o = chestP(); ffShoot({ p: o, v: V3.scl(shotDir(o), 165), life: 1.2, w: 1.9, r: 1.6, vis: 'kunai', size: 0.4, col: [.7, .9, 1] }); Sound.play(0.25, 2000, 0.12); })] }); },
    KeyF: () => { if (!cdReady('KeyF')) return; setCd('KeyF', 5); begin({ anim: 'core', wind: 0.3, doing: 0.4, rest: 0.25, face: true, events: [ev(0.05, () => { const o = chestP(); ffShoot({ p: o, v: V3.scl(shotDir(o), 40), life: 2.4, w: 3.6, r: 4, grow: 3, kind: 'orb', vis: 'burst', pierce: true, col: [.55, .9, 1] }); Sound.play(0.4, 400, 0.5); })] }); },
    KeyG: () => { if (!cdReady('KeyG')) return; setCd('KeyG', 3); begin({ anim: 'throw', wind: 0.05, doing: 0.2, rest: 0.1, face: true, events: [ev(0, () => { const o = chestP(), d = shotDir(o), right = V3.norm(V3.cross(d, [0, 1, 0])); for (let i = -2; i <= 2; i++) ffShoot({ p: o, v: V3.scl(V3.norm(V3.add(d, V3.scl(right, i * 0.06))), 150), life: 1.1, w: 1.5, r: 1.6, vis: 'kunai', size: 0.4, col: [.7, .9, 1] }); })] }); },
    KeyT: () => { if (!cdReady('KeyT')) return; setCd('KeyT', 8); begin({ anim: 'core', wind: 0.1, doing: 0.2, rest: 0.1, face: true, events: [ev(0, () => { while (F.clones.length >= 2) F.clones.shift(); F.clones.push({ x: P.pos[0], y: feetY(), z: P.pos[2], yaw: P.yaw, vx: 0, vz: 0, vy: 0, swing: 0, phase: 0, life: 14, side: F.clones.length ? -1 : 1, fire: 0.6 }); spark(P.pos, [.8, .9, 1], 20); })] }); },
    KeyZ: () => { if (!cdReady('KeyZ')) return; setCd('KeyZ', 5); const f = forward(), d = V3.norm([f[0], 0, f[2]]); begin({ anim: '', wind: 0.1, doing: 0.1, rest: 0.1, events: [ev(0, () => { spark(P.pos, [.9, .95, 1], 40); let dist = 16; while (dist > 2 && ffSolid(V3.add(P.pos, V3.scl(d, dist)))) dist -= 2; P.pos = V3.add(P.pos, V3.scl(d, dist)); P.vel = V3.scl(d, 6); F.iframes = 0.4; spark(P.pos, [.9, .95, 1], 40); })] }); },
    KeyQ: () => ult(0.75, 'tempest', () => { const o = chestP(); ffShoot({ p: V3.add(o, [0, 1, 0]), v: V3.scl(shotDir(o), 32), life: 1.4, w: 4.5, r: 6, vis: 'tempest', kind: 'orb', pierce: true, col: [.55, .9, 1] }); ffUltHurt(0.12); toast('<b class="gold">TEMPEST STAR</b>', 1.4); }),
  },
  build: {
    LMB: () => { if (F.rifleCd > 0) return; F.rifleCd = 0.13; F.kickT = 0.1; const o = chestP(); ffShoot({ p: o, v: V3.scl(shotDir(o), 170), life: 1, w: 0.65, r: 1.4, vis: 'pulse', col: [.2, .9, 1] }); Sound.play(0.18, 1500, 0.08); },
    RMB: () => { if (!cdReady('RMB')) return; setCd('RMB', 0.6); begin({ anim: 'wrench', wind: 0.1, doing: 0.4, rest: 0.15, slow: 0.5, face: true, events: [ev(0.18, () => { ffMelee(3.8, 9, 3.5); for (const t of F.turrets) if (Math.hypot(t.x - P.pos[0], t.z - P.pos[2]) < 9) { t.hp = 80; t.boost = 4; spark([t.x, t.y + 1.5, t.z], [.2, .9, 1], 12); } ffRing(chestP(), 2, 8, 0.2, F.def.col, 1); })] }); Sound.play(0.35, 300, 0.3); },
    KeyF: () => { if (!cdReady('KeyF')) return; setCd('KeyF', 3); const x = P.pos[0] + Math.sin(P.yaw) * 3, z = P.pos[2] + Math.cos(P.yaw) * 3; F.turrets.push({ x, y: floorY(x, z), z, yaw: P.yaw, hp: 80, boost: 0, flash: 0, to: null, fireT: 0.5, life: 45 }); while (F.turrets.length > 2) F.turrets.shift(); begin({ anim: '', wind: 0, doing: 0.2, rest: 0.1, face: true }); Sound.tone(500, 0.2, 0.2); },
    KeyG: () => { if (!cdReady('KeyG')) return; setCd('KeyG', 15); F.dome = { x: P.pos[0], y: floorY(P.pos[0], P.pos[2]), z: P.pos[2], hp: 150, life: 20 }; begin({ anim: '', wind: 0, doing: 0.2, rest: 0.1, face: true }); ffRing(chestP(), 1, 11, 0.5, [.2, .9, 1]); Sound.tone(300, 0.3, 0.4); },
    KeyZ: () => { if (!cdReady('KeyZ')) return; setCd('KeyZ', 3); F.mines.push({ p: [P.pos[0] + Math.sin(P.yaw) * 2, floorY(P.pos[0], P.pos[2]) + 0.4, P.pos[2] + Math.cos(P.yaw) * 2], t: 0, poll: 0 }); if (F.mines.length > 3) F.mines.shift(); begin({ anim: '', wind: 0, doing: 0.2, rest: 0.1, face: true }); },
    KeyR: () => { if (!cdReady('KeyR')) return; setCd('KeyR', 18); F.buff.oc = 6; toast('<b class="gold">OVERCLOCK</b>', 1); Sound.tone(900, 0.3, 0.3); },
    KeyQ: () => { if (F.ult < 100 || F.act) return; F.ult = 0; begin({ anim: 'cannon', wind: 1.5, doing: 0.4, rest: 0.6, slow: 0, face: true, events: [ev(0, () => { const o = chestP(), d = shotDir(o); for (const k of [0, 1]) ffShoot({ p: V3.add(o, [0, 2 + k, 0]), v: V3.scl(d, 150), life: 1.4, w: 0, r: 6, kind: 'orb', vis: 'ball', col: [.3, .9, 1] }); ffUltHurt(0.18); ffRing(o, 2, 30, 0.8, [.3, .9, 1]); toast('<b class="gold">SIEGE CANNON</b>', 1.5); })] }); Sound.play(0.5, 120, 1); },
  },
  civ: {
    LMB: () => { const n = F.comboN % 4; F.comboN++; begin({ anim: 'punch', n, wind: 0.02, doing: 0.16, rest: 0.05, slow: 0.6, face: true, events: [ev(0.08, () => { ffMelee(1.3, 7, 2.5); })] }); Sound.play(0.2, 300, 0.1); },
    RMB: () => { if (!cdReady('RMB')) return; setCd('RMB', 3); begin({ anim: '', wind: 0.1, doing: 0.4, rest: 0.1, face: true, events: [ev(0, () => { ffBlast(chestP(), 12, 0.5); ffRing(chestP(), 1, 12, 0.5, [1, .9, .6]); toast('<b>HEY!</b>', 0.8); Sound.play(0.4, 180, 0.4); })] }); },
    KeyQ: () => ult(0.4, '', () => { F.buff.car = 12; toast('<b class="gold">CAR</b>', 1.2); }),
  },
  hero: {
    LMB: () => { begin({ anim: 'combo', wind: 0.1, doing: 0.75, rest: 0.2, face: true, events: [0.12, 0.37, 0.62].map((t) => ev(t, () => { ffMelee(2.5, 9, 3); P.vel[0] += Math.sin(P.yaw) * 4; P.vel[2] += Math.cos(P.yaw) * 4; ffRing(chestP(), 2, 8, 0.2, F.def.col, 1); })) }); Sound.play(0.3, 1000, 0.5); },
    RMB: () => { if (!cdReady('RMB')) return;
      const f = forward(), o = F.eye; let hit = null;
      for (let d = 10; d <= 170; d += 3) { const q = V3.add(o, V3.scl(f, d)); if (ffSolid(q)) { hit = q; break; } for (const L of fightingBeasts()) if (near3(q, L.at(0, 32 * (L.k || 1), 0), 38 * (L.k || 1))) { hit = q; break; } if (hit) break; }
      if (!hit) { toast('<span>Nothing in reach to hook</span>', 1); setCd('RMB', 0.4); return; }
      F.hook = { p: hit }; begin({ anim: 'wave', wind: 0.05, doing: 99, rest: 0.1, owns: true, slow: 1, face: true, upd(dt, a) {
        const d = V3.sub(hit, P.pos), l = V3.len(d);
        if (!ffIn.m1 || l < 6 || a.t > 3) { a.doing = Math.max(0, a.t - a.wind); a.owns = false; F.hook = null; setCd('RMB', 0.8); return; }
        const want = V3.scl(V3.norm(d), 58); P.vel = V3.add(P.vel, V3.scl(V3.sub(want, P.vel), 1 - Math.exp(-6 * dt)));
      }, end() { F.hook = null; } }); Sound.play(0.4, 800, 0.3); },
    KeyF: () => { if (!cdReady('KeyF')) return; slamAction('KeyF', 4, 20, 8, -70, 13, 5.8, 'leap'); },
    KeyG: () => { if (!cdReady('KeyG')) return; setCd('KeyG', 3); begin({ anim: 'wave', wind: 0.1, doing: 0.2, rest: 0.2, face: true, events: [ev(0, () => { const o = chestP(); ffShoot({ p: o, v: V3.scl(shotDir(o), 90), life: 1.2, w: 3.9, r: 3.8, kind: 'sickle', size: 3, col: [.7, .9, 1], pierce: true }); Sound.play(0.4, 800, 0.3); })] }); },
    KeyQ: () => ult(1.3, 'sphere', () => { ffUltHurt(0.13); }, (dt, a) => { a.rt = (a.rt || 0) + dt; if (a.rt > 0.14) { a.rt = 0; ffBlast(chestP(), 14, 2.2); ffRing(chestP(), 3, 14, 0.3, F.def.col, 0); } }),
  },
};
function ult(t, anim, fn, upd) {
  if (F.ult < 100 || F.act) return;
  F.ult = 0; begin({ anim, wind: t * 0.5, doing: t * 0.5, rest: 0.3, slow: 0.2, face: true, events: [ev(0, fn)], upd });
  Sound.play(0.5, 150, 0.8); CT.shake = Math.max(CT.shake, 0.5);
}

// ---------------------------------------------------------------- per-frame: input, actions, projectiles, effects
function updateFighter(dt) {
  if (!FFON || !started) return;
  F.t += dt; F.dt = dt;
  const def = F.def, kit = KITS[F.kind];
  F.grounded = P.pos[1] <= groundEye(P.pos[0], P.pos[1], P.pos[2]) + 0.15;
  for (const k in F.cd) if (F.cd[k] > 0) F.cd[k] -= dt;
  F.hurtT -= dt; F.parry -= dt; F.rifleCd = (F.rifleCd || 0) - dt; F.comboT -= dt; F.iframes -= dt;
  if (F.iframes > 0) P.safe = Math.max(P.safe, 0.1);
  for (const k in F.buff) if (F.buff[k] > 0) F.buff[k] -= dt;
  F.brace = false;
  F.ult = Math.min(100, F.ult + dt * 0.55);
  if (F.reload > 0 && (F.reload -= dt) <= 0) F.ammo = 12;
  if (F.kind === 'halo') F.sun = Math.min(100, F.sun + (F.grounded ? 45 : 0.5) * dt);
  if (F.comboT <= 0) F.comboN = 0;
  if (P.blackout > 0) { F.act = null; F.flying = false; F.hook = null; }

  // landing: Titan Leap's quake; ends flights
  if (F.grounded) { F.airJumps = 1; if (F.flying && P.vel[1] <= 0) F.flying = false; }
  if (F.grounded && !F.wasGrounded && F.titanLand) { F.titanLand = false; ffBlast([P.pos[0], feetY() + 1, P.pos[2]], 14, 3.6); ffRing([P.pos[0], feetY() + 1, P.pos[2]], 2, 22, 0.5, F.def.col); CT.shake = Math.max(CT.shake, 1.1); Sound.play(0.5, 140, 0.5); spark(P.pos, [.6, .55, .5], 30); }
  F.wasGrounded = F.grounded;

  // start a move
  if (!F.act && P.blackout <= 0 && !P.st.stun) {
    const t = pressed;
    if (t.KeyQ && kit.KeyQ) kit.KeyQ();
    else {
      for (const k of ['KeyF', 'KeyG', 'KeyT', 'KeyZ', 'KeyX', 'KeyR']) if (kit[k] && t[k]) { kit[k](); if (F.act) break; }
      if (!F.act && kit.RMB && (ffIn.m1 || ffIn.m1p)) kit.RMB();
      if (!F.act && kit.LMB && (ffIn.m0 || ffIn.m0p)) { F.comboT = 0.9; kit.LMB(); }
    }
  } else if (F.act && !F.act.noCancel && P.blackout <= 0) { /* one move at a time */ }
  stepAct(dt);

  // a shotgun and a rifle can both be held down: the rail gun fires while Q's buff lasts
  if (F.buff.rail > 0 && F.kind === 'shoot' && ffIn.m0 && !(F.railCd > 0)) {
    F.railCd = 0.4; const o = chestP(), f = forward(); let end = V3.add(o, V3.scl(f, 160)), hit = false;
    for (let d = 6; d < 160; d += 3) { const q = V3.add(o, V3.scl(f, d)); if (ffSolid(q)) { end = q; break; } if (!hit && ffStrike(q, 6)) hit = true; }
    ffBolt(o, end, [1, .35, .1], 0.2, 2); Sound.play(0.5, 220, 0.3); CT.shake = Math.max(CT.shake, 0.3);
  }
  F.railCd = (F.railCd || 0) - dt;

  // jump pads and mines
  for (const pd of F.pads) { pd.t += dt; pd.cd -= dt; if (pd.cd <= 0 && Math.hypot(P.pos[0] - pd.x, P.pos[2] - pd.z) < 3 && F.grounded) { P.vel[1] = 58; P.pos[1] += 0.3; pd.cd = 0.6; spark(P.pos, [.4, 1, .9], 20); Sound.play(0.4, 600, 0.3); } }
  for (let i = F.mines.length - 1; i >= 0; i--) { const m = F.mines[i]; m.t += dt; m.poll -= dt;
    if (m.t > 0.8 && m.poll <= 0) { m.poll = 0.2; if (ffStrike(V3.add(m.p, [0, 1.5, 0]), 7) || ffStrike(V3.add(m.p, [0, 6, 0]), 7)) { ffRing(m.p, 1, 16, 0.5, [1, .5, .1]); spark(m.p, [1, .6, .1], 50); CT.shake = 1; Sound.play(0.5, 160, 0.5); F.mines.splice(i, 1); continue; } }
    if (m.t > 40) F.mines.splice(i, 1); }

  // NINJABOI's clones, BUILDBOI's turrets and shield
  for (let i = F.clones.length - 1; i >= 0; i--) {
    const c = F.clones[i]; c.life -= dt; c.swing -= dt; c.fire -= dt;
    const f = forward(), right = V3.norm(V3.cross(f, [0, 1, 0])), tx = P.pos[0] + right[0] * 4 * c.side - f[0] * 3, tz = P.pos[2] + right[2] * 4 * c.side - f[2] * 3, k = 1 - Math.exp(-5 * dt);
    c.vx = (tx - c.x) * 5; c.vz = (tz - c.z) * 5; c.x += (tx - c.x) * k; c.z += (tz - c.z) * k; c.y = floorY(c.x, c.z) + 0.2; c.yaw = P.yaw; c.phase += Math.hypot(c.vx, c.vz) * dt * 0.6;
    if (c.fire <= 0 && fightingBeasts().length) { c.fire = 1.6; c.swing = 0.2; const o = [c.x, c.y + 1.4, c.z]; ffShoot({ p: o, v: V3.scl(shotDir(o), 150), life: 1.2, w: 1.1, r: 1.6, vis: 'kunai', size: 0.4, col: [.7, .9, 1] }); }
    if (c.life <= 0) { spark([c.x, c.y + 1, c.z], [.8, .9, 1], 16); F.clones.splice(i, 1); }
  }
  for (let i = F.turrets.length - 1; i >= 0; i--) {
    const t = F.turrets[i]; t.life -= dt; t.flash -= dt; t.boost -= dt; t.fireT -= dt * ((F.buff.oc > 0 || t.boost > 0) ? 2 : 1);
    const L = nearestBeast([t.x, 0, t.z]);
    if (L) { const tgt = L.head ? L.head() : L.at(0, 40 * (L.k || 1), 0), m = [t.x, t.y + 1.45, t.z], d = V3.sub(tgt, m); t.yaw = Math.atan2(d[0], d[2]);
      if (t.fireT <= 0 && V3.len(d) < 220) { t.fireT = 0.6; t.flash = 0.1; ffShoot({ p: m, v: V3.scl(V3.norm(d), 150), life: 2, w: 0.7, r: 2, vis: 'pulse', col: [.2, .9, 1] }); } }
    if (t.life <= 0) F.turrets.splice(i, 1);
  }
  if (F.dome) { F.dome.life -= dt; if (F.dome.life <= 0 || F.dome.hp <= 0) { spark([F.dome.x, F.dome.y + 4, F.dome.z], [.2, .9, 1], 40); F.dome = null; } }
  F.kickT -= dt;
  if (F.buff.car > 0) { F.carT = (F.carT || 0) - dt; if (F.carT <= 0 && hs0() > 10) { F.carT = 0.4; ffBlast(chestP(), 7, 2.6); } }

  // projectiles
  for (let i = F.proj.length - 1; i >= 0; i--) {
    const q = F.proj[i]; q.age += dt; q.life -= dt; q.hitT -= dt;
    if (q.g) q.v[1] -= q.g * dt;
    let dead = q.life <= 0;
    const r = q.r + (q.grow || 0) * q.age;
    for (let s = 0; s < 3 && !dead; s++) {
      q.p = V3.add(q.p, V3.scl(q.v, dt / 3));
      if (q.kind === 'ground') q.p[1] = floorY(q.p[0], q.p[2]) + 2.5;
      else if (ffSolid(q.p) && q.kind !== 'cross' && q.bounce > 0) { q.bounce--; const L = nearestBeast(q.p), sp = V3.len(q.v); q.p[1] += 1.5; q.v = L ? V3.scl(V3.norm(V3.sub(L.at(0, 30 * (L.k || 1), 0), q.p)), sp) : [q.v[0], Math.abs(q.v[1]), q.v[2]]; q.w *= 1.15; spark(q.p, q.col, 8); }
      else if (ffSolid(q.p) && q.kind !== 'cross') { dead = true; if (q.kind === 'boulder') { ffBlast(q.p, 8, q.w * 0.5); ffRing(q.p, 1, 12, 0.4, q.col); } spark(q.p, q.col, 12); break; }
      if (q.hitT <= 0 && q.w > 0) {
        const side = V3.norm(V3.cross(q.v, [0, 1, 0])); let hit = ffStrike(q.p, q.w);
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!hit) hit = ffStrike(V3.add(q.p, V3.add(V3.scl(side, a * r), [0, b * r, 0])), q.w);
        if (hit && q.onHit) q.onHit(q);
        if (hit) { if (q.pierce) q.hitT = 0.3; else { dead = true; if (q.kind === 'boulder') ffRing(q.p, 1, 12, 0.4, q.col); break; } }
      }
    }
    if (q.kind === 'cross' && ffSolid(q.p) && q.age > 0.6) dead = true;
    if (dead) F.proj.splice(i, 1);
  }
  for (let i = F.fx.length - 1; i >= 0; i--) { const e = F.fx[i]; e.t += dt; if (e.t > e.life) F.fx.splice(i, 1); }
  if (F.beam) { F.beam.t -= dt; if (F.beam.t <= 0) F.beam = null; }

  // the body: which way it faces, how fast its legs go, what it is doing
  const hs = Math.hypot(P.vel[0], P.vel[2]), a = F.act;
  for (const k in F.buff) if (F.buff[k] > 0) F.buff[k] -= 0;
  let want = hs > 1.5 ? Math.atan2(P.vel[0], P.vel[2]) : F.yaw;
  if (a && a.face) want = P.yaw; else if (F.kind === 'shoot' && (ffIn.m0 || ffIn.m1)) want = P.yaw;
  const da = Math.atan2(Math.sin(want - F.yaw), Math.cos(want - F.yaw)); F.yaw += da * (1 - Math.exp(-16 * dt));
  F.phase += (F.grounded ? hs : 0) * dt * 0.6;
  const M = F.model;
  if (a) { const st = actState(a), t0 = st === 'wind' ? a.t : st === 'act' ? a.t - a.wind : a.t - a.wind - a.doing; Object.assign(M, { state: st === 'rest' ? 'idle' : st, move: a.anim, t: t0, n: a.n || 0, hits: a.hits || 0, gun: a.gun || 0 }); }
  else Object.assign(M, { state: 'idle', move: '', t: 0, n: 0, hits: 0, gun: F.kind === 'shoot' ? 0 : 0 });
  if (F.flying) { M.move = 'fly'; }
  ffIn.m0p = ffIn.m1p = false;
  ffHudTick();
}

// movement hooks called from main.js's land movement
const hs0 = () => Math.hypot(P.vel[0], P.vel[2]);
function ffSpeed() {
  const a = F.act, def = F.def;
  return def.speed * (a ? a.slow : 1) * (F.brace ? 0.5 : 1) * (F.buff.inferno > 0 ? 1.3 : 1) * (F.buff.titan > 0 ? 1.2 : 1) * (F.buff.rail > 0 ? 1.7 : 1) * (F.buff.car > 0 ? 4.5 : 1) * (F.act && F.act.anim === 'cannon' ? 0 : 1);
}
const ffOwnsMove = () => (F.act && F.act.owns) || F.flying;
function ffVertical(dt, grounded) {                                                  // true when this fighter, not gravity, decides the vertical speed
  const def = F.def;
  if (F.act && F.act.owns) return true;
  if (F.flying) {
    const f = forward(), right = V3.norm(V3.cross(f, [0, 1, 0]));
    const fb = (bindDown('forward') ? 1 : 0) - (bindDown('back') ? 1 : 0), lr = (bindDown('right') ? 1 : 0) - (bindDown('left') ? 1 : 0), ud = (bindDown('up') ? 1 : 0) - (bindDown('down') ? 1 : 0);
    const boost = bindDown('sprint') && F.sun > 1, sp = (boost ? 60 : 26) * def.speed;
    let want = V3.add(V3.add(V3.scl(f, fb), V3.scl(right, lr * 0.7)), [0, ud * 0.8, 0]); const l = V3.len(want); want = l > 0.01 ? V3.scl(want, sp / Math.max(1, l)) : [0, 0, 0];
    P.vel = V3.add(P.vel, V3.scl(V3.sub(want, P.vel), 1 - Math.exp(-4 * dt)));
    F.sun -= (boost ? 7 : 3) * dt;
    if (F.sun <= 0) { F.sun = 0; F.flying = false; toast('<span>Out of sun: falling</span>', 1.2); }
    if (bindHit('down') && grounded) F.flying = false;
    return true;
  }
  P.vel[1] -= 26 * dt;
  if (bindHit('up')) {
    if (grounded) {
      if (F.kind === 'brute') { const f = forward(), d = V3.norm([f[0], 0, f[2]]); P.vel[1] = 21; P.vel[0] += d[0] * 14; P.vel[2] += d[2] * 14; F.titanLand = true; F.act = null; begin({ anim: 'leap', wind: 0.05, doing: 0.5, rest: 0, slow: 1, face: true }); Sound.play(0.4, 200, 0.4); }
      else P.vel[1] = 8 * def.jump;
    } else if (F.kind === 'halo' && F.sun > 8) { F.flying = true; P.vel[1] = Math.max(P.vel[1], 4); spark(P.pos, [1, .9, .3], 16); Sound.play(0.4, 900, 0.4); }
    else if (F.airJumps > 0 && !(F.act && F.act.owns)) { F.airJumps--; P.vel[1] = 9.5 * def.jump; spark([P.pos[0], feetY(), P.pos[2]], [.8, .85, .9], 10); }
  }
  return true;
}
// damage a fighter takes: their own health and armour, a parry turns it aside, a brace or Titan Form soaks most of it
function ffTaken(amount, from) {
  if (F.parry > 0) { F.parry = 0; F.ult = Math.min(100, F.ult + 12); P.safe = 0.5; CT.shake = 0.6; Sound.tone(1200, 0.3, 0.25); spark(P.pos, [1, .9, .8], 30); toast('<span class="gold">PARRIED</span>', 0.8); return 0; }
  let a = amount * (1100 / F.def.hp) * (F.def.armor / 0.8);
  if (F.brace) a *= 0.2; if (F.buff.titan > 0) a *= 0.5; if (F.buff.rail > 0) a *= 0.8; if (F.act && F.act.anim === 'cannon') a *= 0.5;
  if (F.dome && Math.hypot(P.pos[0] - F.dome.x, P.pos[2] - F.dome.z) < 9) { F.dome.hp -= a * 3; a *= 0.1; }
  F.hurtT = 0.25; return a;
}
function ffCamera(f) {                                                              // over the shoulder, high enough to see a beast's whole body
  const d = F.def.camD * 1.45 * (F.buff.titan > 0 ? 1.25 : 1), right = V3.norm(V3.cross(f, [0, 1, 0]));
  let e = V3.add(V3.add(P.pos, [0, F.def.camH * 0.42 - 0.2, 0]), V3.add(V3.scl(f, -d), V3.scl(right, 0.9)));
  const gy = floorY(e[0], e[2]) + 1.2; if (e[1] < gy) e[1] = gy;
  F.eye = e; return e;
}

// ---------------------------------------------------------------- drawing: the fighter's boxes, and the effects
function fighterInstances(inst, push) {
  if (!FFON || !started) return;
  const M = F.model, put = (boxes) => { for (const b of boxes) {                // ManeuverTest's boxes -> this game's box mesh
    const glow = b[3] === 3;
    push('mtbox', [b[0], b[1], b[2], Math.max(0.004, b[4]), b[7], -b[9], b[10], 0, b[8][0], b[8][1], b[8][2], 0, glow ? MAT.RELIC : MAT.CREATURE, glow ? 1.8 : 0.03, Math.max(0.004, b[5]), Math.max(0.004, b[6])]);
  } };
  MTM.look(P.yaw);
  const v = { x: P.pos[0], y: feetY(), z: P.pos[2], yaw: F.yaw, vx: P.vel[0], vz: P.vel[2], vy: P.vel[1], phase: F.phase, grounded: F.grounded && !F.flying, state: M.state, move: M.move, t: M.t, n: M.n, hits: M.hits, gun: M.gun,
    hurtT: F.hurtT, enraged: F.buff.inferno > 0 || F.buff.titan > 0, flying: F.flying, titan: F.buff.titan > 0 ? 1 : 0, railBeam: F.buff.rail > 0, kick: F.kickT > 0 ? 1 : 0, tilt: 0,
    punch: M.move === 'punch' && M.state === 'act' ? [M.n, M.t] : null, drive: F.buff.car > 0 };
  if (P.blackout <= 0) {
    put(MTM.draw(F.kind, v, simTime, F.dt));
    if (F.buff.car > 0) put(MTM.car(v.x, v.y, v.z, F.yaw, [.75, .1, .08]));
  }
  if (F.clones.length) put(MTM.clones(F.clones, simTime));
  if (F.turrets.length || F.dome || (F.kind === 'shoot' || F.kind === 'build') && F.mines.length) put(MTM.gear(F.turrets, F.mines.map((m) => ({ x: m.p[0], y: m.p[1] - 0.4, z: m.p[2], arm: Math.max(0, 0.8 - m.t) })), F.dome, F.buff.oc > 0, simTime));
  // the chain
  if (F.hook) { const a = chestP(), b = F.hook.p, n = Math.ceil(V3.len(V3.sub(b, a)) / 3); for (let i = 1; i < n; i++) push('orb', inst(V3.add(a, V3.scl(V3.sub(b, a), i / n)), 0.5, 0, 0, 0, 0, [.7, .85, 1], 0, MAT.RELIC, 1.2)); push('orb', inst(b, 1.6, 0, 0, 0, 0, [.8, .9, 1], 0, MAT.RELIC, 2)); }
  if (F.beam) { fxBeam(inst, push, F.beam.a, F.beam.b, 1.1, [1, .85, .3], simTime); }
  for (const e of F.fx) {
    const u = e.t / e.life;
    if (e.k === 'ring') { const r = lerp(e.r0, e.r1, u), n = 28; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; const q = [e.p[0] + Math.cos(a) * r, e.p[1], e.p[2] + Math.sin(a) * r]; if (e.tilt) { const yw = Math.sin(P.yaw), cw = Math.cos(P.yaw); const l = [Math.cos(a) * r, Math.sin(a) * r * 0.6]; q[0] = e.p[0] + cw * l[0] + yw * 3; q[2] = e.p[2] - yw * l[0] + cw * 3; q[1] = e.p[1] + l[1]; } push('orb', inst(q, 0.35 * (1 - u) + 0.1, 0, 0, 0, 0, e.col, 0, MAT.RELIC, 2.2 * (1 - u))); } }
    else if (e.k === 'beam') fxBeam(inst, push, e.a, e.b, e.width * (1 - u), e.col, simTime);
    else if (e.k === 'pillar') put(MTM.pillar(e.p[0], e.p[1] + 150, e.p[1] - 5, e.p[2], simTime));
  }
  for (const q of F.proj) {
    const d = V3.norm(q.v);
    if (q.kind === 'ground') { for (let i = 0; i < 7; i++) { const a = (i - 3) * 1.2, s = V3.norm(V3.cross(d, [0, 1, 0])), p = V3.add(q.p, V3.scl(s, a)); push('rock1', inst([p[0], floorY(p[0], p[2]) + 1 + Math.abs(Math.sin(i * 3 + q.age * 9)) * 1.4, p[2]], 1.9, i * 1.7 + q.age * 5, 0, 0, 0, [1, 1, 1], 0, MAT.ROCK)); } continue; }
    put(MTM.proj({ kind: q.vis, p: q.p, v: q.v, yaw: Math.atan2(d[0], d[2]), age: q.age, life: q.life }, simTime));
  }
  for (const pd of F.pads) { const y = floorY(pd.x, pd.z); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + pd.t; push('orb', inst([pd.x + Math.cos(a) * 1.8, y + 0.3, pd.z + Math.sin(a) * 1.8], 0.5, 0, 0, 0, 0, [.3, 1, .85], 0, MAT.RELIC, 2)); } }
}

// ---------------------------------------------------------------- HUD
(function () {
  const css = document.createElement('style');
  css.textContent = `#ffHud { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); display: none; z-index: 3; color: #fff; font: 12px system-ui; pointer-events: none; text-align: center; }
  body.fighting #ffHud { display: block; }
  body.fighting #gauges .label:last-child { display: none; }                    /* no harpoon in Boss Fights */
  #ffMoves { display: flex; gap: 5px; justify-content: center; margin-bottom: 6px; flex-wrap: wrap; max-width: 92vw; }
  .ffm { position: relative; width: 70px; padding: 5px 4px 4px; border: 1px solid rgba(255,255,255,.35); border-radius: 6px; background: rgba(0,0,0,.45); overflow: hidden; line-height: 1.2; }
  .ffm b { display: block; font-size: 13px; } .ffm span { opacity: .8; font-size: 10px; } .ffm i { position: absolute; left: 0; bottom: 0; height: 3px; background: #ffd479; }
  .ffm.cool { opacity: .45; } .ffm.ult.ready { border-color: #ffd479; box-shadow: 0 0 10px #ffd479; }
  #ffBars { width: min(520px, 80vw); margin: 0 auto; } .ffbar { height: 7px; background: rgba(255,255,255,.18); border-radius: 4px; overflow: hidden; margin: 3px 0; } .ffbar div { height: 100%; width: 0; }
  #ffName { letter-spacing: .3em; font-size: 12px; opacity: .85; margin-bottom: 3px; }
  #ffMenu { display: none; } #ffMenu .fcard { text-align: left; font-size: 12px; line-height: 1.5; margin: 8px 0; min-height: 190px; }
  #ffMenu .fgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; } #ffMenu .fgrid button { margin: 0; width: auto; font-size: 13px; padding: 9px 4px; }
  #ffMenu .fgrid button.sel { background: rgba(143,216,255,.3); box-shadow: 0 0 8px #8fd8ff; }
  #ffMenu .mv { display: grid; grid-template-columns: 52px 1fr; gap: 0 8px; } #ffMenu .mv b { color: #ffd479; } #ffMenu .mv span { opacity: .8; font-size: 11px; display: block; }
  #ffMenu .st { display: flex; gap: 10px; opacity: .85; font-size: 11px; margin: 4px 0 6px; }`;
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.id = 'ffHud';
  hud.innerHTML = '<div id="ffName"></div><div id="ffMoves"></div><div id="ffBars"><div class="ffbar"><div id="ffUlt" style="background:linear-gradient(90deg,#c8861e,#ffd479)"></div></div><div class="ffbar" id="ffExtraBar" style="display:none"><div id="ffExtra" style="background:#9be8ff"></div></div></div>';
  document.body.appendChild(hud);
})();
function ffHudBuild() {
  $('ffName').textContent = F.def.name;
  const box = $('ffMoves'); box.innerHTML = '';
  for (const [key, name] of F.def.moves) {
    const k = key === 'LMB' ? 'LMB' : key === 'RMB' ? 'RMB' : key === 'Space' ? 'Space' : key === 'Q' ? 'Q' : 'Key' + key;
    if (k === 'LMB' || k === 'Space') { /* always on: shown without a bar */ }
    const d = document.createElement('div'); d.className = 'ffm' + (key === 'Q' ? ' ult' : ''); d.dataset.k = k; d.innerHTML = `<b>${key}</b><span>${name.replace(/ \(hold\)/, '')}</span><i></i>`; box.appendChild(d);
  }
  $('ffExtraBar').style.display = F.kind === 'halo' || F.kind === 'shoot' ? 'block' : 'none';
}
function ffHudTick() {
  for (const d of $('ffMoves').children) {
    const k = d.dataset.k, cd = F.cd[k] > 0 ? F.cd[k] : 0, max = (F.cdMax && F.cdMax[k]) || 1;
    if (k === 'Q') { d.classList.toggle('ready', F.ult >= 100); d.classList.toggle('cool', F.ult < 100); d.lastChild.style.width = F.ult + '%'; }
    else { d.classList.toggle('cool', cd > 0); d.lastChild.style.width = cd > 0 ? (cd / max * 100) + '%' : '0'; }
  }
  $('ffUlt').style.width = F.ult + '%';
  if (F.kind === 'halo') { $('ffExtra').style.width = F.sun + '%'; }
  if (F.kind === 'shoot') { $('ffExtra').style.width = (F.reload > 0 ? (1 - F.reload / 1.4) * 100 : F.ammo / 12 * 100) + '%'; $('ffExtra').style.background = F.reload > 0 ? '#ff8d7a' : '#ffd479'; }
}

// ---------------------------------------------------------------- the menu: pick a fighter
(function () {
  const card = document.getElementById('card'); if (!card) return;
  const box = document.createElement('div'); box.id = 'ffMenu';
  box.innerHTML = `<div style="letter-spacing:.3em;opacity:.7;margin-bottom:4px">BOSS FIGHTS</div><div style="opacity:.7;font-size:12px">Pick a fighter. Seven beasts, one open land.<br>WASD move · Shift run · Space jump (twice) · V dodge · click and F G T Z X R keys for moves · Q ultimate (fills as you hit)</div>
    <div class="fgrid" id="ffGrid"></div><div class="fcard" id="ffCard"></div>
    <button class="menuBtn" id="ffGo">Fight</button><button class="menuBtn" id="ffBack">Back</button>`;
  card.appendChild(box);
  const choose = document.createElement('div'); choose.id = 'ffChoose'; choose.style.display = 'none';
  choose.innerHTML = `<div style="letter-spacing:.3em;opacity:.7;margin-bottom:8px">CHOOSE YOUR WAY</div>
    <button class="menuBtn" id="ffSpear">Spear hunt<small>the speargun, one diver</small></button>
    <button class="menuBtn" id="ffFighters">Boss Fights<small>fighters from ManeuverTest</small></button>
    <button class="menuBtn" id="ffChooseBack">Back</button>`;
  card.appendChild(choose);

  const grid = box.querySelector('#ffGrid'), info = box.querySelector('#ffCard');
  function pick(kind) {
    FF_PICK.kind = kind; const d = FIGHTERS[kind];
    for (const b of grid.children) b.classList.toggle('sel', b.dataset.k === kind);
    const bar = (n) => '■'.repeat(n) + '<span style="opacity:.3">' + '■'.repeat(5 - n) + '</span>';
    info.innerHTML = `<div style="font-size:15px;letter-spacing:.15em"><b style="color:${d.css}">${d.name}</b> <span style="opacity:.6;font-size:11px">${d.role}</span></div>
      <div style="opacity:.75;margin:2px 0 4px">${d.desc}</div><div class="st"><span>Power ${bar(d.stats[0])}</span><span>Speed ${bar(d.stats[1])}</span><span>Reach ${bar(d.stats[2])}</span><span>Toughness ${bar(d.stats[3])}</span></div>
      <div class="mv">${d.moves.map(([k, n, t]) => `<b>${k}</b><div>${n}<span>${t}</span></div>`).join('')}</div>`;
  }
  for (const k of FF_ORDER) { const b = document.createElement('button'); b.className = 'menuBtn'; b.dataset.k = k; b.textContent = FIGHTERS[k].name; b.onclick = () => pick(k); grid.appendChild(b); }
  pick(FF_PICK.kind);
  const $$ = (id) => document.getElementById(id);
  $$('ffGo').onclick = () => startGame(null, 'fight');
  $$('ffBack').onclick = () => showPanel(window.BOSS_FIGHTS ? 'main' : 'ffchoose');
  $$('ffSpear').onclick = () => startGame(null, 'land');
  $$('ffFighters').onclick = () => showPanel('fighters');
  $$('ffChooseBack').onclick = () => showPanel('main');

  const showBase = showPanel;
  showPanel = function (which) {                                               // menu.js's panel switcher, taught the two new panels
    showBase(which === 'fighters' || which === 'ffchoose' ? 'none' : which);
    box.style.display = which === 'fighters' ? 'block' : 'none';
    choose.style.display = which === 'ffchoose' ? 'block' : 'none';
  };
  if (window.BOSS_FIGHTS) { const t = document.querySelector('#card h1 .ohno b'); if (t) t.textContent = 'BOSS FIGHTS'; document.title = 'Haj Vacay: Boss Fights'; }
  $m('mNew').onclick = () => { if (LANDMAP) showPanel(window.BOSS_FIGHTS ? 'fighters' : 'ffchoose'); else if (OHNO) showPanel('mode'); else startGame(); };
  const menuBase = menuReady;
  menuReady = function () { menuBase(); if (LANDMAP && window.BOSS_FIGHTS) $m('mNew').textContent = 'New Game · Boss Fights'; };
  if (OHNO && !LANDMAP) {                                                      // the sea page's mode menu gets a third choice
    const b = document.createElement('button'); b.className = 'menuBtn'; b.id = 'mFight'; b.innerHTML = 'Boss Fights<small>fighters against the land beasts</small>';
    b.onclick = () => { allowLeave = true; location.href = location.pathname + '?land&fighters'; };
    const back = $m('mModeBack'); back.parentNode.insertBefore(b, back);
  }
})();
