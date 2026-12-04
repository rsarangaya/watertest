// Fighter models for Boss Fights: ported from rsarangaya/ManeuverTest (the Super City Leveler 5000 box models).
// Everything is wrapped so none of its names collide with this game's. A fighter is drawn as a pile of boxes:
// MTM.draw(kind, state, time) returns [[x, y, z, material, sx, sy, sz, yaw, [r, g, b], pitch, roll], ...].
const MTM = (() => {
'use strict';
let tint = false, remoteDrawing = false, waves = [], foe = '', who = 'hero', gameType = 'duel';
let out = [];
const push = (x, y, z, m, sx, sy, sz, yaw, c, pitch = 0, roll = 0) => { out.push([x, y, z, m, sx, sy, sz, yaw, c, pitch, roll]); };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rr = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, k) => a + (b - a) * k;
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
let heroBlank0; const P = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, grounded: true, wall: null, charge: -1, act: null, cm: null, h: 2, slide: false, phase: 0, holding: null, mantle: null,
  chain: null, glide: false, dive: false, slashT: 0, slashSide: 1, punch: 0, cross: null, storm: null, spin: null, orbit: null, meteor: null, kick: null, guill: null, whirl: null, carving: null, dash: 0 };
const MAX_FALL = 1;
const crossTip = () => [0, 0, 0];
const W = .45, H = 2, LOW = 1.15, CF = { a: .18, b: .36, up: .52, hit: .64, end: .86 };
const MOVES = {
  clone:   { wind: .3,  act: .2,  rest: .3,  label: 'SHADOW CLONE' },
  tempest: { wind: .9,  act: .3,  rest: .8,  label: 'TEMPEST STAR' },
  yell:    { wind: .15, act: .4, rest: .3,  label: 'YELL' },
  car:     { wind: .8,  act: 3.5, rest: 1.2, label: 'CAR' },
  combo:  { wind: .28, act: .75, rest: .55, label: 'TWIN FANGS' },
  dash:   { wind: .5,  act: .35, rest: .6,  label: 'EMBER DASH' },
  wave:   { wind: .5,  act: .3,  rest: .45, label: 'CROSS FLARE' },
  whirl:  { wind: .45, act: 1.5, rest: .9,  label: 'FIRE WHEEL' },
  leap:   { wind: .4,  act: 1.3, rest: .85, label: 'COMET CLEAVE' },
  blink:  { wind: .22, act: .1,  rest: .05, label: 'FLICKER' },
  rise:   { wind: .3,  act: .35, rest: .15, label: 'PHOENIX RISE' },
  inferno: { wind: .5, act: .3,  rest: .2,  label: 'INFERNO' },
  titan:  { wind: .5,  act: .3,  rest: .2,  label: 'TITAN FORM' },
  cross:  { wind: .3,  act: .7,  rest: .55, label: 'CROSSFALL' },
  sphere: { wind: .8,  act: 1.0, rest: 1.0, label: 'SPHERE' },
  clap:   { wind: .45, act: .25, rest: .55, label: 'THUNDERCLAP' },
  horizon: { wind: 1.0, act: .3, rest: 1.0, label: 'HORIZON CUT' },
  blast:   { wind: .35, act: .15, rest: .6, label: 'SHOTGUN' },
  netshot: { wind: .45, act: .2,  rest: .55, label: 'NET' },
  rail:    { wind: .9,  act: 1.0, rest: .8,  label: 'RAILGUN' },
};
const ease01 = v => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); };
let clock = 0;
const cam = { yaw: 0 };
let fxLog = null; const noteFx = () => {}, quietly = f => f(), debris = () => {};
const SLASH_CUT = 15, SLASH_BIG = 26, PARRY_TIME = .35, PARRY_COOLDOWN = 1.5, JUGGLE_TIME = 1.5, HORIZON_WIND = .9, HORIZON_REACH = 60;
const MUAY_TIME = .46, MUAY_HIT = .19, MUAY_PCT = 12;      // the middle kick, on E: a hidden move, not in his list
const SWITCH_TIME = .62, SWITCH_HIT = .36, SWITCH_PCT = 15;  // the switch kick, on Z: also hidden
const AI_PUNCH = .1875, PUNCH_TIME = .28, PUNCH_ULT = 5, CAR_TIME = 10, CAR_SPEED = 32, CAR_HIT = 50;
const HEAT_HIT = 9, HEAT_HOLD = 2.5, HEAT_FADE = 18, OVERHEAT = 1.7, OVERHEAT_TIME = 1.8, VENT_TIME = 1.2;
// his ultimate: five seconds white hot, faster, and every hit bursts into fire and leaves the ground burning
const INFERNO_TIME = 5, INFERNO_RUSH = 1.3, INFERNO_HIT = 1.25;   // less than a full overheat: it lasts much longer
const TITAN_TIME = 6, TITAN_SCALE = 1.3, TITAN_HIT = 1.3, TITAN_RUSH = 1.25, TITAN_STOMP = 14, TITAN_STEP = .45;
const TAIL_REACH = 7, TAIL_GROW = 5;          // Tail Whack: 7 m tapped, 12 m fully charged. Wide, but you can get out of it
const RUSH_COOLDOWN = 7, RUSH_STUN = .8, STAMPEDE_MAX = 1.2, RUSH_SPEED = 64, STAMPEDE_SPEED = 46;
const GAZE_WIDTH = 2;                      // how close to them the stare has to pass to burn
const GAZE_ASSIST = .07, GAZE_PULL = .4;    // aim assist, not auto aim: within about 4 degrees of the crosshair the beam leans a little toward them
const SUN_FLY = 3, SUN_BOOST = 4, SUN_GAZE = 5, SUN_REFILL = 45, SUN_MIN = 25;
const FLARE_FALL = 220, FLARE_WIDE = 12;
function drawSunPillar(x, top, low, z, time, wide = FLARE_WIDE) {
  const mid = (top + low) / 2, tall = Math.max(.1, top - low), pulse = 1 + Math.sin(time * 40) * .12;
  push(x, mid, z, 3, 2 * pulse, tall, 2 * pulse, time * 6, [1, 1, .85]);
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * 6.283 + time * 3, r = wide * (i % 2 ? .8 : .5);
    push(x + Math.sin(a) * r, mid, z + Math.cos(a) * r, 3, .45 * pulse, tall, .45 * pulse, a, i % 3 ? SUN : [1, .95, .6]);
  }
  if (low <= 0) for (let i = 0; i < 48; i++) {               // splashed across the ground
    const a = i / 48 * 6.283, r = 6 + (time * 30 + i % 3 * 6) % 18;
    push(x + Math.sin(a) * r, .5, z + Math.cos(a) * r, 3, r * .13, 1, 1, a, i % 2 ? SUN : [1, 1, .85]);
  }
}
const SUN = [1, .8, .22], IVORY = [.9, .88, .8], GILT = [.93, .68, .16], SLATE = [.12, .15, .2], CELL = [.05, .12, .36];
function drawHalo(v, time) {
  const S = 1.2, m = v.move, on = v.state === 'wind' || v.state === 'act', act = v.state === 'act', t = v.t || 0;
  const hs = Math.hypot(v.vx || 0, v.vz || 0), vy = v.vy || 0, air = v.flying || !v.grounded;
  const speed = Math.hypot(hs, vy), bob = Math.sin(time * 2.6) * (air ? .08 : .05), rush = clamp(speed / 30, 0, 1);
  // hand = [swing (negative is forward), sweep, elbow bend], as if it still had an arm
  let aL = [.12, -.42, -.5], aR = [.12, .42, -.5], lean = air ? clamp(Math.atan2(hs, vy), 0, 1.5) * rush : clamp(hs / 14, 0, 1) * .25, twist = 0;
  if (on && m === 'combo') {
    const n = v.n ?? ((t / .25 | 0) % 2), k = clamp(act ? (v.n === undefined ? t % .25 : t) / .08 : 0, 0, 1);
    const punch = side => [.5 - 2.05 * k, side * (.4 - .5 * k), -2.1 + 2.1 * k], guard = side => [-.8, side * .35, -1.9];
    if (n === 0) { aR = punch(1); aL = guard(-1); twist = .7 - 1.5 * k; } else { aL = punch(-1); aR = guard(1); twist = -.7 + 1.5 * k; }
  }
  if (m === 'charge' || v.state === 'wind' && (m === 'dash' || m === 'wave' || m === 'clap')) { aR = [.9, .5, -1.7]; aL = [-1.3, -.3, -.5]; twist = .75; }
  if (on && (m === 'punch' || m === 'dash' && act)) { aR = [-3.0, .05, 0]; aL = [.7, -.35, -.5]; lean = Math.max(lean, 1.2); }
  if (m === 'beam' || on && m === 'wave' && act) { aR = [.35, .8, -.7]; aL = [.35, -.8, -.7]; lean = .12; }
  if (on && (m === 'dive' || m === 'leap')) { aR = [-3.0, .08, 0]; aL = [-3.0, -.08, 0]; lean = v.hits ? .8 : 2.1; }
  if (on && m === 'gale') { aR = [-.4, .9, -.4]; aL = [-.4, -.9, -.4]; lean = act ? .45 : -.3; }
  const burst = on && (m === 'boom' || m === 'flare' || m === 'sphere');
  if (burst) { aR = [-1.55, 1.5, -.1]; aL = [-1.55, -1.5, -.1]; lean = -.25; }
  if (m === 'throw') { const k = clamp(t / .18, 0, 1); aR = aL = [-3.2 + 2.2 * k, 0, -.2]; lean += .5 * k; }
  if (v.carry) { aR = [-3.05, -.1, -.2]; aL = [-3.05, .1, -.2]; lean = Math.min(lean, .35); }
  if (v.state === 'rest') { lean = .25; aL = [-.2, -.55, -.5]; aR = [-.2, .55, -.5]; }

  const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cl = Math.cos(lean), sl = Math.sin(lean), flash = v.hurtT > 0;
  let tw = twist;
  const world = (x, y, z) => {
    const x1 = x * Math.cos(tw) + z * Math.sin(tw), z1 = z * Math.cos(tw) - x * Math.sin(tw);
    const yy = y - 1.4, y2 = yy * cl - z1 * sl + 1.4, z2 = yy * sl + z1 * cl;
    return [v.x + (x1 * cy + z2 * sy) * S, v.y + (y2 + bob) * S, v.z + (z2 * cy - x1 * sy) * S];
  };
  const box = (x, y, z, bw, bh, bd, col, mat = 0, pitch = 0, turn = 0) => { const p = world(x, y, z); push(p[0], p[1], p[2], flash ? 3 : mat, bw * S, bh * S, bd * S, v.yaw + tw + turn, flash ? [1, .9, .75] : col, pitch + lean); };
  const glow = m === 'beam' || m === 'wave' && on || burst, pulse = 1 + Math.sin(time * 6) * .08;

  // the core: an armoured shell round a dark frame
  box(0, 1.5, 0, .66, .56, .62, SLATE);
  box(0, 1.84, -.02, .6, .16, .56, IVORY); box(0, 1.96, -.04, .36, .1, .36, IVORY);
  box(0, 1.17, -.02, .52, .14, .48, IVORY); box(0, 1.05, -.04, .28, .12, .28, STEEL);
  for (const side of [-1, 1]) {
    box(side * .39, 1.52, -.02, .16, .46, .46, IVORY);
    box(side * .48, 1.52, -.02, .06, .24, .24, GILT);
    box(side * .27, 1.72, .27, .2, .1, .12, IVORY, 0, .35, side * .25);     // brow plates over the lens
  }
  box(0, 1.93, .12, .1, .05, .5, GILT);
  // the lens
  box(0, 1.5, .33, .44, .44, .08, STEEL); box(0, 1.5, .37, .34, .34, .06, SLATE);
  const eye = (glow ? .3 : .21) * pulse;
  box(0, 1.5, .41, eye, eye, .05, SUN, 3); box(0, 1.5, .44, eye * .45, eye * .45, .04, [1, 1, .9], 3);
  for (const side of [-1, 1]) box(side * .25, 1.28, .31, .07, .05, .04, SUN, 3);
  // antennae
  for (const [x, tall] of [[-.18, .42], [.12, .26]]) {
    box(x, 1.98 + tall / 2, -.18, .035, tall, .035, STEEL, 0, -.25);
    box(x, 2 + tall, -.18 - tall * .13, .08, .08, .08, SUN, 3);
  }
  // solar wings: two panels a side, swept back at speed and spread wide to burst
  const back = burst ? -.15 : .25 + rush * .75 + Math.sin(time * 3) * .04;
  for (const side of [-1, 1]) for (const [high, droop, long] of [[1.82, .2, .82], [1.3, -.22, .62]]) {
    const reach = d => [side * (.46 + Math.cos(back) * d), high + droop * d, -.28 - Math.sin(back) * d];
    const [bx, by, bz] = reach(.22);
    box(bx, by, bz, .32, .07, .07, STEEL, 0, 0, side * back);
    for (let i = 0; i < 3; i++) {
      const [px, py, pz] = reach(.42 + i * long / 3);
      box(px, py, pz, long / 3 - .03, .36 - i * .05, .045, CELL, 0, 0, side * back);
      box(px, py + .19 - i * .025, pz, long / 3, .035, .06, GILT, 0, 0, side * back);
    }
    const [tx, ty, tz] = reach(.34 + long);
    box(tx, ty, tz, .07, .12, .08, SUN, 3, 0, side * back);
  }
  // the ring of light turning behind it
  for (let i = 0; i < 20; i++) {
    const r = burst ? 1.05 : .68, q = i / 20 * 6.283 + time * (glow ? 4 : 1.2);
    box(Math.cos(q) * r, 1.52 + Math.sin(q) * r, -.46, .1, .1, .05, i % 4 ? GILT : SUN, 3);
  }
  // thrusters underneath
  for (const side of [-1, 1]) {
    box(side * .27, 1.02, -.14, .18, .2, .18, SLATE); box(side * .27, .91, -.14, .22, .05, .22, GILT);
    const jet = (.18 + rush * .55 + (air ? .12 : 0)) * (.85 + Math.random() * .3);
    box(side * .27, .88 - jet / 2, -.14, .12, jet, .12, SUN, 3); box(side * .27, .88 - jet * .8, -.14, .06, jet * .7, .06, [1, 1, .9], 3);
  }
  // hands, each held to the core by a thread of light
  tw = twist * 1.3;
  for (const [side, [a, sweep, bend]] of [[-1, aL], [1, aR]]) {
    const sx = side * .66, cs = Math.cos(sweep), sn = Math.sin(sweep), top = 1.62, f = a + bend;
    const ey = top - Math.cos(a) * .44, ez = -Math.sin(a) * .44, hy = ey - Math.cos(f) * .46, hz = ez - Math.sin(f) * .46;
    const put = (x, y, z, bw, bh, bd, col, mat = 0) => box(sx + x * cs + z * sn, y, z * cs - x * sn, bw, bh, bd, col, mat, f, sweep);
    for (let i = 1; i < 4; i++) { const k = i / 4; box(side * .5 * (1 - k) + (sx + hz * sn) * k, 1.52 * (1 - k) + hy * k, hz * cs * k, .05, .05, .05, SUN, 3); }
    put(0, hy, hz, .27, .27, .27, IVORY);
    put(side * .15, hy, hz, .06, .18, .18, GILT);
    const dy = -Math.cos(f) * .2, dz = -Math.sin(f) * .2;               // claws point the way the arm would
    for (const x of [-.09, .09]) put(x, hy + dy, hz + dz, .07, .2, .09, STEEL);
    put(0, hy + dy * .75, hz + dz * .75, .08, .08, .08, SUN, 3);
  }
  if (v.enraged) for (let i = 0; i < 7; i++) { const q = time * 4 + i * .9; push(v.x + Math.sin(q) * 1.7, v.y + .6 + (time * 2 + i * .55) % 2.6, v.z + Math.cos(q) * 1.7, 3, .12, .12, .12, q, SUN, q); }
}

const HALO_VIEW = { combo: 'combo', charge: 'charge', punch: 'punch', beam: 'beam', dive: 'dive', gale: 'gale', boom: 'boom', flare: 'flare', throw: 'throw' };
const FIRE = { CHAR: [.1,.075,.075], ASH: [.27,.22,.2], BONE: [.8,.74,.62], EMBER: [1,.34,.05], CORE: [1,.72,.22] };
const FROST = { CHAR: [.07,.09,.13], ASH: [.22,.27,.36], BONE: [.75,.84,.92], EMBER: [.2,.62,1], CORE: [.75,.95,1] };
const EMBER = FIRE.EMBER, CORE = FIRE.CORE;
let flames = [], fxDt = 0;
const BLAZE = { fire: [[1, .78, .2], [1, .48, .05], [.7, .12, .02]], frost: [[.9, .98, 1], [.32, .72, 1], [.1, .26, .85]] };
function flame(x, y, z, vx, vy, vz, size, life, pal) {
  if (fxLog) noteFx('f', x, y, z, vx, vy, vz, size, life);
  if (flames.length < 900) flames.push({ x, y, z, vx, vy, vz, size, life, max: life, col: pal === FROST ? BLAZE.frost : BLAZE.fire });
}
const often = rate => { const n = rate * fxDt; return (n | 0) + (Math.random() < n % 1 ? 1 : 0); };
// a ring of fire bursting from the ground, with embers that linger
function erupt(x, y, z, r, pal) {
  if (fxLog) noteFx('e', x, y, z, r);
  quietly(() => {
  for (let i = 0; i < 90; i++) {
    const a = rr(0, 6.283), d = i < 55 ? r * rr(.75, 1) : r * rr(0, .6);
    flame(x + Math.sin(a) * d, y + rr(0, 1), z + Math.cos(a) * d, Math.sin(a) * rr(0, 5), rr(6, 22), Math.cos(a) * rr(0, 5), rr(.5, 1.3), rr(.3, .75), pal);
  }
  for (let i = 0; i < 40; i++) { const a = rr(0, 6.283), d = r * Math.sqrt(Math.random()); flame(x + Math.sin(a) * d, y + .2, z + Math.cos(a) * d, 0, rr(.3, 1.2), 0, rr(.4, .9), rr(.8, 1.8), pal); }
  });
}
function drawFlames() {
  for (let i = flames.length - 1; i >= 0; i--) {
    const f = flames[i];
    if ((f.life -= fxDt) <= 0) { flames.splice(i, 1); continue; }
    f.x += f.vx * fxDt; f.y += f.vy * fxDt; f.z += f.vz * fxDt; f.vy += 5 * fxDt;
    const k = f.life / f.max, size = f.size * (.3 + .7 * k);
    push(f.x, f.y, f.z, 3, size, size * 1.35, size, f.x * 3 + f.life * 6, f.col[k > .62 ? 0 : k > .3 ? 1 : 2], f.life * 5);
  }
}
// what is burning on him right now, depending on what he is doing
function knightFire(K, time, ex, ey, ez, blades, pal) {
  if (!fxDt) return;
  for (const p of blades) for (let n = often(16); n > 0; n--) flame(p[0] + rr(-.12, .12), p[1], p[2] + rr(-.12, .12), rr(-.5, .5), rr(1.5, 4), rr(-.5, .5), rr(.18, .42), rr(.16, .4), pal);
  for (let n = often(K.enraged ? 60 : 18); n > 0; n--) flame(ex + rr(-.9, .9), ey + rr(2.1, 2.7), ez + rr(-.5, .5), 0, rr(1, 3.5), 0, rr(.16, .34), rr(.25, .6), pal);
  const hs = Math.hypot(K.vx, K.vz), act = K.state === 'act', m = K.move, fx = Math.sin(K.yaw), fz = Math.cos(K.yaw);
  if (hs > 14) for (let n = often(60); n > 0; n--) flame(ex + rr(-.6, .6), ey + rr(.1, .7), ez + rr(-.6, .6), -K.vx * .1, rr(.5, 2), -K.vz * .1, rr(.3, .6), rr(.2, .45), pal);
  if (K.state === 'wind') for (const p of blades) for (let n = often(20); n > 0; n--) flame(p[0], p[1], p[2], rr(-2, 2), rr(3, 7), rr(-2, 2), rr(.3, .55), rr(.2, .35), pal);
  if (!act) return;
  const burst = (rate, make) => { for (let n = often(rate); n > 0; n--) make(); };
  if (m === 'combo') burst(240, () => { const a = K.yaw + rr(-1.1, 1.1), r = rr(2.6, 4.2); flame(ex + Math.sin(a) * r, ey + rr(1.2, 2.8), ez + Math.cos(a) * r, fx * 5, rr(0, 3), fz * 5, rr(.3, .7), rr(.12, .3), pal); });
  if (m === 'dash') burst(420, () => flame(ex + rr(-1, 1), ey + rr(.2, 2.8), ez + rr(-1, 1), rr(-2, 2), rr(0, 3), rr(-2, 2), rr(.5, 1.1), rr(.25, .7), pal));
  if (m === 'whirl') burst(170, () => { const a = rr(0, 6.283), r = rr(3.4, 4.8); flame(ex + Math.sin(a) * r, ey + rr(.8, 2.6), ez + Math.cos(a) * r, Math.cos(a) * 10, rr(1, 5), -Math.sin(a) * 10, rr(.18, .45), rr(.18, .38), pal); });
  if (m === 'leap') burst(260, () => flame(ex + rr(-1.2, 1.2), ey + rr(0, 3), ez + rr(-1.2, 1.2), 0, rr(2, 9), 0, rr(.5, 1.1), rr(.2, .55), pal));
  if (m === 'rise') burst(280, () => { const a = time * 14 + rr(0, 1), h = rr(0, 4); flame(ex + Math.sin(a + h) * 2, ey + h, ez + Math.cos(a + h) * 2, 0, rr(6, 14), 0, rr(.4, .9), rr(.2, .5), pal); });
  if (m === 'wave') burst(160, () => flame(ex + fx * 1.5 + rr(-1.5, 1.5), ey + rr(1.8, 4), ez + fz * 1.5 + rr(-1.5, 1.5), 0, rr(3, 9), 0, rr(.4, .8), rr(.2, .5), pal));
}

function drawKnight(K, time, ex, ey, ez, pal) {
  const blades = [];
  const { CHAR, ASH, BONE, EMBER, CORE } = pal;
  const hs = Math.hypot(K.vx, K.vz), k = K.state === 'idle' ? 0 : clamp(K.t / (MOVES[K.move][K.state === 'wind' ? 'wind' : K.state === 'act' ? 'act' : 'rest']), 0, 1);
  // arm: [forward/back angle, sideways sweep]
  let aL = [.35, -.35], aR = [.35, .35], lean = .1 + clamp(hs / 40, 0, .4), crouch = 0, twist = 0;
  const w = Math.sin(K.phase);
  let lL = K.grounded ? w * clamp(hs / 14, 0, 1) : -.8, lR = K.grounded ? -lL : .35;
  const st = K.state, mv = K.move;
  if (mv === 'rise' && st === 'act') { aR = [-3.0, .35]; aL = [-2.6, -.35]; lean = -.25; lL = -1; lR = .4; }
  else if (mv === 'inferno' && st !== 'idle' && st !== 'rest') { aR = [-3.1, .5]; aL = [-3.1, -.5]; lean = -.3; }
  else if (st === 'wind') {
    crouch = .25 * k; lL = -.8; lR = .5;
    if (mv === 'combo') { aR = [-1.6, 1.8 * k]; aL = [-1.1, -.9]; twist = .6 * k; }
    if (mv === 'dash') { aR = [1.2 * k, .5]; aL = [1.2 * k, -.5]; lean = .8 * k; }
    if (mv === 'wave') { aR = [-3.0 * k, .6]; aL = [-3.0 * k, -.6]; lean = -.25 * k; }
    if (mv === 'whirl') { aR = [-1.55, 1.6 * k]; aL = [-1.55, -1.6 * k]; }
    if (mv === 'leap') { aR = [.8, .6]; aL = [.8, -.6]; crouch = .6 * k; }
    if (mv === 'blink') { aR = [-1.2, -.8]; aL = [-1.2, .8]; }
  } else if (st === 'act') {
    if (mv === 'combo') {
      const n = Math.min(2, K.t / .25 | 0), s = clamp((K.t % .25) / .13, 0, 1);
      if (n === 0) { aR = [-1.5, 1.8 - 3.2 * s]; aL = [-1, -.8]; twist = .7 - 1.4 * s; }
      if (n === 1) { aL = [-1.5, -1.8 + 3.2 * s]; aR = [-1, .8]; twist = -.7 + 1.4 * s; }
      if (n === 2) { aR = [-3.2 + 2.8 * s, -.5 * s]; aL = [-3.2 + 2.8 * s, .5 * s]; lean = -.2 + .8 * s; crouch = .25 * s; }
      lL = -.7; lR = .5;
    }
    if (mv === 'dash') { aR = [1.4, 1.1]; aL = [1.4, -1.1]; lean = 1.25; lL = .5; lR = .9; }
    if (mv === 'wave') { aR = [-.5, -.9]; aL = [-.5, .9]; lean = .55; }
    if (mv === 'whirl') { aR = [-1.55, 1.57]; aL = [-1.55, -1.57]; lean = .25; lL = -.4; lR = .4; }
    if (mv === 'leap') { aR = K.hits ? [-.2, .2] : [-3.1, .25]; aL = K.hits ? [-.2, -.2] : [-3.1, -.25]; lean = K.hits ? .9 : .2; crouch = K.hits ? .55 : 0; lL = -1; lR = K.hits ? .8 : .2; }
  } else if (st === 'rest') { aR = [.1, .5]; aL = [.1, -.5]; lean = .45; crouch = .2; }

  const yaw = K.yaw, cy = Math.cos(yaw), sy = Math.sin(yaw), cl = Math.cos(lean), sl = Math.sin(lean), S = 1.35;
  let tw = 0;
  const world = (x, y, z) => {
    const x1 = x * Math.cos(tw) + z * Math.sin(tw), z1 = z * Math.cos(tw) - x * Math.sin(tw);
    const yy = y - 1, y2 = yy * cl - z1 * sl + 1, z2 = yy * sl + z1 * cl;
    return [ex + (x1 * cy + z2 * sy) * S, ey + y2 * S, ez + (z2 * cy - x1 * sy) * S];
  };
  const flash = K.hurtT > 0, glowing = st === 'wind' && Math.sin(time * 38) > 0;
  const box = (x, y, z, wd, h, d, col, m = 0, pitch = 0, turn = 0) => {
    const p = world(x, y, z);
    push(p[0], p[1], p[2], flash ? 3 : m, wd * S, h * S, d * S, yaw + tw + turn, flash ? [1, .8, .7] : col, pitch + lean);
  };
  const c = crouch;
  for (const [side, a] of [[-1, lL], [1, lR]]) {
    const bend = .25 + c * 2, ky = 1 - c - Math.cos(a) * .5, kz = -Math.sin(a) * .5, fy = ky - Math.cos(a + bend) * .48, fz = kz - Math.sin(a + bend) * .48;
    box(side * .22, (1 - c + ky) / 2, kz / 2, .27, .52, .3, CHAR, 0, a);
    box(side * .22, (ky + fy) / 2, (kz + fz) / 2, .24, .5, .26, ASH, 0, a + bend);
    box(side * .22, ky, kz + .14, .24, .22, .12, BONE, 0, a);
    box(side * .22, fy + .08, fz + .08, .3, .18, .38, CHAR);
  }
  box(0, 1.05 - c, 0, .56, .2, .34, ASH);
  box(0, .86 - c, .19, .22, .38, .05, EMBER);                       // war sash
  tw = twist;
  box(0, 1.3 - c, 0, .54, .32, .34, CHAR);
  box(0, 1.64 - c, 0, .86, .42, .46, ASH);
  box(0, 1.6 - c, .24, .09, .34, .03, CORE, 3);
  box(-.17, 1.7 - c, .24, .22, .05, .03, EMBER, 3);
  box( .17, 1.7 - c, .24, .22, .05, .03, EMBER, 3);
  box(0, 1.34 - c, .18, .3, .05, .03, EMBER, 3);
  box(0, 2.07 - c, 0, .36, .38, .38, CHAR);
  box(0, 1.98 - c, .2, .28, .14, .04, BONE);
  for (const side of [-1, 1]) {
    box(side * .09, 2.11 - c, .2, .1, .045, .03, K.enraged ? CORE : EMBER, 3);
    box(side * .23, 2.32 - c, 0, .1, .26, .12, BONE);
    box(side * .31, 2.52 - c, -.07, .075, .24, .08, BONE, 0, -.5);
    box(side * .55, 1.83 - c, 0, .36, .22, .5, CHAR);
    box(side * .66, 1.98 - c, 0, .1, .2, .1, BONE);
    box(side * .56, 1.7 - c, 0, .3, .05, .42, EMBER, 3);
  }
  // arms and swords
  for (const [side, [a, sweep]] of [[-1, aL], [1, aR]]) {
    const sx = side * .56, cs = Math.cos(sweep), sn = Math.sin(sweep);
    const arm = (y, z) => [sx + z * sn, y, z * cs];
    const put = (y, z, wd, h, d, col, m, pitch) => { const q = arm(y, z); box(q[0], q[1], q[2], wd, h, d, col, m, pitch, sweep); };
    const top = 1.7 - c, ey2 = top - Math.cos(a) * .44, ez2 = -Math.sin(a) * .44, s2 = a - .2;
    const hy = ey2 - Math.cos(s2) * .44, hz = ez2 - Math.sin(s2) * .44;
    put((top + ey2) / 2, ez2 / 2, .22, .46, .24, CHAR, 0, a);
    put((ey2 + hy) / 2, (ez2 + hz) / 2, .25, .44, .27, ASH, 0, s2);
    put(hy, hz, .2, .18, .2, CHAR, 0, s2);
    // blade continues along the forearm
    const dy = -Math.cos(s2), dz = -Math.sin(s2);
    const along = (dist, wd, thick, len, col, m) => put(hy + dy * dist, hz + dz * dist, wd, thick, len, col, m, Math.atan2(-dy, dz));
    along(.12, .3, .1, .08, BONE, 0);
    along(.82, .075, .18, 1.35, CHAR, 0);
    along(.82, .1, .05, 1.3, glowing || K.enraged ? CORE : EMBER, 3);
    along(1.62, .06, .1, .3, CORE, 3);
    for (const dist of [.5, 1.05, 1.65]) { const q = arm(hy + dy * dist, hz + dz * dist); blades.push(world(...q)); }
  }
  tw = 0;
  knightFire(K, time, ex, ey, ez, blades, pal);
  if (K.enraged) for (let i = 0; i < 7; i++) {                       // embers circling him
    const a = time * 4 + i * .9;
    push(ex + Math.sin(a) * 1.7, ey + 1 + (time * 2 + i * .55) % 3, ez + Math.cos(a) * 1.7, 3, .14, .14, .14, a, EMBER, a);
  }
}
const GALCOAT = [.13, .11, .17], GALRED = [.82, .07, .2], GALHAIR = [.93, .9, .96], GALSKIN = [.85, .62, .48], BLADE = [.78, .82, .88], EDGE = [.95, .98, 1], HILT = [.2, .16, .14];
// a box stretched from a to b
function beamBox(a, b, w, h, col, mat = 0) {
  const d = sub(b, a), l = Math.hypot(...d) || 1;
  push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, mat, w, h, l, Math.atan2(d[0], d[2]), col, -Math.asin(clamp(d[1] / l, -1, 1)));
}
// a box whose own x, y and z lie along the three given directions
function boxAlong(p, x, y, z, w, h, d, c, mat = 0) {
  push(p[0], p[1], p[2], mat, w, h, d, Math.atan2(-x[2], x[0]), c, Math.atan2(-z[1], y[1]), Math.asin(clamp(x[1], -1, 1)));
}
const BLADE_LEN = 5, BLADE_TALL = .96, TIP = .75;
const OBSIDIAN = [.045, .045, .065], SILVER = [.84, .86, .9], BRASS = [.86, .66, .22], RUNE = [1, .12, .28];
// Her greatsword: black slab, silver bevel on top, slanted point, long banded grip.
// u runs along the blade from the hand, k across it (positive is away from the bevel, the cutting edge)
// edge turns the bevel about the blade: 0 up, π down, ±π/2 to either side
function drawGreatsword(h, a, rise, col, edge = 0) {
  const cr = Math.cos(rise), dir = [Math.sin(a) * cr, Math.sin(rise), Math.cos(a) * cr];
  const flat = Math.sin(rise), ce = Math.cos(edge), se = Math.sin(edge), aside = [Math.cos(a), 0, -Math.sin(a)];
  const down = [flat * Math.sin(a), -cr, flat * Math.cos(a)].map((p, i) => p * ce - aside[i] * se), up = down.map(p => -p);
  const beam = (p, q, wide, tall, c, mat = 0) => {              // a box from p to q, turned with the blade
    const d = sub(q, p), l = Math.hypot(...d) || 1, z = d.map(n => n / l), y = norm(up.map((n, i) => n - z[i] * dot(up, z)));
    boxAlong(p.map((n, i) => (n + q[i]) / 2), cross(y, z), y, z, wide, tall, l, c, mat);
  };
  const along = d => h.map((p, i) => p + dir[i] * d);
  const at = (u, k) => along(u).map((p, i) => p + down[i] * k);
  const bar = (u0, u1, k, wide, tall, c, mat = 0) => beam(at(u0, k), at(u1, k), wide, tall, col(c), mat);
  const side = cross(up, dir), tiltY = up.map((p, i) => (p + dir[i]) * .707), tiltZ = dir.map((p, i) => (p - up[i]) * .707);
  const gem = (u, k, wide, size) => boxAlong(at(u, k), side, tiltY, tiltZ, wide, size, size, col(RUNE), 3);
  // grip and pommel
  bar(-.95, .2, 0, .13, .13, OBSIDIAN);
  for (let u = -.82; u < .1; u += .22) bar(u, u + .05, 0, .17, .17, SILVER);
  bar(-1.07, -.92, 0, .22, .22, SILVER); gem(-1, 0, .25, .1);
  // guard: a heavy silver block with brass trim, a red stone and two fins reaching up the blade
  bar(.18, .58, 0, .34, 1.04, SILVER);
  for (const k of [-.55, .55]) bar(.14, .62, k, .38, .09, BRASS);
  gem(.38, 0, .38, .24);
  for (const k of [-.45, .45]) beam(at(.55, k), at(1.05, k * 1.2), .2, .13, col(BRASS));
  // blade
  const end = BLADE_LEN - TIP;
  bar(.55, end, .13, .14, BLADE_TALL - .26, OBSIDIAN);
  bar(.55, end, -.35, .12, .26, SILVER);                       // the bevel
  bar(.55, end, .45, .15, .06, SILVER);                        // thin line along the underside
  for (let i = 0; i < 10; i++) {                               // the point: slivers that shorten from the top down
    const u = end + TIP * i / 10, top = -.48 + BLADE_TALL * (i + .5) / 10;
    bar(u, u + TIP / 10, (top + .48) / 2, .13, .48 - top, OBSIDIAN);
  }
  beam(at(end, -.38), at(BLADE_LEN, .42), .15, .17, col(SILVER));     // the slanted edge of the point
  // her mark: a lit crimson channel and three runes
  bar(1.2, end - .35, .16, .17, .035, RUNE, 3);
  for (const u of [1.35, 1.75, 2.15]) gem(u, .16, .18, .13);
  return { dir, along };
}
// Poses ease out of sudden jumps instead of snapping, while fast swings still play at full speed:
// a change bigger than any swing makes in one frame becomes an offset that fades away. One memory per fighter on screen.
const POSE_MEM = {};
const poseKey = v => v.poseKey || (remoteDrawing ? 'them' : 'foe');
function settle(key, pose, rate = 18) {
  const mem = POSE_MEM[key] ||= {}, dt = Math.min(fxDt || 0, .1), fade = Math.exp(-rate * dt), jump = Math.max(.25, 50 * dt), out = {};
  for (const name in pose) {
    const want = [].concat(pose[name]), m = mem[name] ||= { last: want.slice(), off: want.map(() => 0) };
    const shown = want.map((w, i) => {
      let d = w - m.last[i];
      if (name === 'turn' || name === 'edge') d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) > jump) m.off[i] -= d;
      m.off[i] *= fade; m.last[i] = w;
      return w + m.off[i];
    });
    out[name] = Array.isArray(pose[name]) ? shown : shown[0];
  }
  return out;
}
function drawGal(v, time) {
  const st = v.state, mv = v.move, on = st === 'wind' || st === 'act', t = v.t || 0;
  const hs = Math.hypot(v.vx || 0, v.vz || 0), air = !v.grounded, run = !on && v.grounded && hs > 1.5;
  const yaw = v.yaw, sy = Math.sin(yaw), cy = Math.cos(yaw), w = Math.sin(v.phase || 0);
  const flash = v.hurtT > 0, col = c => flash ? [1, .9, .8] : c;
  const lean = run ? clamp(hs / 31, 0, 1) * .35 : 0;
  const at = (side, up, fwd) => [v.x + side * cy + (fwd + up * lean) * sy, v.y + up, v.z - side * sy + (fwd + up * lean) * cy];
  const box = (side, up, fwd, bw, bh, bd, c, mat = 0, pitch = 0) => { const p = at(side, up, fwd); push(p[0], p[1], p[2], flash ? 3 : mat, bw, bh, bd, yaw, col(c), pitch + lean * .6); };
  const stride = run ? w * .45 : air ? .3 : 0;
  for (const side of [-1, 1]) {                                // long legs, tall boots
    const swing = side * stride;
    beamBox(at(side * .17, 1.15, 0), at(side * .19, .62, swing * .5 + (air ? .25 : 0)), .2, .22, col(GALCOAT));
    beamBox(at(side * .19, .62, swing * .5 + (air ? .25 : 0)), at(side * .2, .08 + (run ? Math.max(0, -side * Math.cos(v.phase)) * .3 : air ? .2 : 0), swing), .2, .2, col(HILT));
  }
  box(0, 1.22, 0, .5, .2, .3, HILT);
  box(0, 1.42, 0, .36, .26, .24, GALCOAT);
  box(0, 1.72, .01, .56, .4, .32, GALCOAT); box(0, 1.74, .18, .12, .34, .03, GALRED);
  for (const side of [-1, 1]) beamBox(at(side * .22, 1.18, -.1), at(side * .36, .55 + (air || run ? .3 : 0), -.35 - (run ? .45 : 0)), .24, .05, col(GALRED));   // coat tails
  box(0, 1.98, 0, .46, .1, .36, GALRED);
  box(0, 2.2, 0, .3, .32, .3, GALSKIN);
  box(0, 2.4, -.02, .36, .13, .36, GALHAIR); box(0, 2.22, -.17, .34, .3, .08, GALHAIR);
  box(-.08, 2.22, .155, .08, .04, .02, GALRED, 3); box(.08, 2.22, .155, .08, .04, .02, GALRED, 3);
  const sway = Math.sin(time * 5) * .08, back = .25 + clamp(hs / 20, 0, 1) * .55;
  beamBox(at(0, 2.42, -.18), at(sway, 2.05 + clamp(hs / 25, 0, 1) * .3, -.25 - back), .17, .17, col(GALHAIR));
  beamBox(at(sway, 2.05 + clamp(hs / 25, 0, 1) * .3, -.25 - back), at(sway * 2, 1.55 + clamp(hs / 25, 0, 1) * .6, -.3 - back * 1.8), .11, .11, col(GALHAIR));

  // seconds since Horizon Cut's blow landed (negative while she is still drawing it back)
  const since = v.since ?? (st === 'act' ? t : st === 'rest' ? .3 + t : -1);
  // where the sword is: hand position, and which way the blade points (turn, rise)
  let hand = [.55, 1.3, .2], turn = Math.PI * .62, rise = -.27, edge = 0;
  const lead = (dTurn, dRise) => Math.atan2(dTurn, dRise);    // bevel first into a swing going this way
  const ease = (a, b, k) => a + (b - a) * clamp(k, 0, 1);
  if (run) { hand = [.55, 1.2, -.15]; turn = Math.PI * .94; rise = -.27; }                 // dragged behind
  if (on && mv === 'combo') {
    const n = v.n ?? ((t / .25 | 0) % 3), k = (v.n === undefined ? t % .25 : t) / .1;
    hand = [.2, 1.55, .55];
    edge = n === 2 ? lead(0, -1) : lead(n ? 1 : -1, 0);
    if (n === 2) { turn = 0; const tt = k * .1; rise = tt < .05 ? ease(.2, 1.5, tt / .05) : ease(1.5, -.45, (tt - .05) / .07); }   // lift, then chop through the hit at .07
    else { turn = n ? ease(-1.9, 1.7, k) : ease(1.9, -1.7, k); rise = n ? .15 : -.05; }
    if (st === 'wind') { turn = 2; rise = .6; }
  } else if (on && mv === 'stab') { hand = [.25, 1.6, ease(-.1, 1.1, (t - .06) / .08)]; turn = 0; rise = 0; edge = lead(0, -1); }
  else if (on && (mv === 'draw' || mv === 'dash' || mv === 'wave' || mv === 'cross')) { hand = [.15, 1.55, .5]; turn = ease(2.3, -2.1, t / .12); rise = .05; edge = lead(-1, 0); }
  else if (on && (mv === 'split' || mv === 'leap')) { hand = [0, 2, .4]; turn = 0; rise = ease(1.45, -1.25, (t - .1) / .15); edge = lead(0, -1); }
  else if (on && mv === 'rise') { hand = [.2, 1.5, .5]; turn = 0; rise = ease(-1, 1.45, t / .25); }
  else if (mv === 'parry' && on) { hand = [-.15, 1.4, .55]; turn = 1.35; rise = .55; }
  else if (on && mv === 'horizon') { hand = [.65, 2.05, .2]; turn = ease(2.6, -2.2, since / .12); rise = ease(1, -.55, since / .12); edge = lead(-4.8, -1.55); }
  else if (air) { hand = [.5, 1.5, 0]; turn = Math.PI * .8; rise = .35; }
  if (v.surf) { hand = [.1, .62, -.2]; turn = 0; rise = 0; }
  ({ hand, turn, rise, edge } = settle(poseKey(v), { hand, turn, rise, edge }));

  const h = at(...hand), a = yaw + turn;
  // never into the ground: the whole blade, point and lower edge included, is tipped up until it clears
  const floor = v.grounded ? v.y : 0;
  while (rise < 1.5 && h[1] - floor + Math.sin(rise) * BLADE_LEN - .55 * Math.cos(rise) < .04) rise += .02;
  const { dir, along } = drawGreatsword(h, a, rise, col, edge);
  for (const side of [-1, 1]) beamBox(at(side * .38, 1.86, 0), side > 0 ? h : [h[0] - dir[0] * .3, h[1] - dir[1] * .3, h[2] - dir[2] * .3], .15, .15, col(GALCOAT));
  const len = BLADE_LEN;
  if (run && fxDt && Math.random() < fxDt * 45) { const p = along(len); quietly(() => debris(p[0], v.y + .15, p[2], rr(.07, .14), [1, .75, .3], rr(-4, 4), rr(2, 8), rr(-4, 4), rr(.15, .35))); }
  if (mv === 'horizon' && on && since < 0) {               // the warning: the slanted cut to come, high on one side
    for (let d = 6; d < HORIZON_REACH; d += 6) beamBox(at(4, 7, d), at(-4, .3, d), .16, .16, GALRED, 3);
    for (const [side, up] of [[4, 7], [0, 3.65], [-4, .3]]) for (let d = 3; d < HORIZON_REACH; d += 3) {
      const p = at(side, up, d);
      push(p[0], p[1], p[2], 3, side ? .14 : .22, side ? .14 : .22, side ? 1.4 : 2.2, yaw, GALRED);
    }
  }
  if (mv === 'horizon' && since >= 0 && since < .45) {      // the diagonal streak
    const k = 1 - since / .45;
    beamBox(at(9, 11, 7), at(-9, .2, 7), 1.1 * k, 1.1 * k, GALRED, 3);
    beamBox(at(9, 11, 6.8), at(-9, .2, 6.8), .35 * k, .35 * k, [1, .9, .9], 3);
  }
  if (v.enraged) for (let i = 0; i < 6; i++) { const q = time * 5 + i * 1.05; push(v.x + Math.sin(q) * 1.1, v.y + .4 + (time * 2 + i * .45) % 2.4, v.z + Math.cos(q) * 1.1, 3, .1, .1, .1, q, GALRED, q); }
}
const ORANGE = [1, .5, .08], GUNMETAL = [.17, .18, .22];
const JACKET = [.13, .15, .11], BLACKOPS = [.055, .055, .07], LEATHER = [.4, .25, .12], FUR = [.82, .78, .68], MERCSKIN = [.88, .66, .52],
  VIOLET = [.5, .1, .82], VIOLET2 = [.74, .26, .96], LIME = [.5, 1, .25];
function drawGunner(v, time) {
  const m = v.move, hs = Math.hypot(v.vx || 0, v.vz || 0), air = !v.grounded, run = v.grounded && hs > 1.5;
  const yaw = v.yaw, sy = Math.sin(yaw), cy = Math.cos(yaw), w = Math.sin(v.phase || 0), flash = v.hurtT > 0, col = c => flash ? [1, .9, .8] : c;
  const roll = m === 'roll', low = roll ? .8 : 0, lean = run ? clamp(hs / 31, 0, 1) * .4 : 0;
  const at = (side, up, fwd) => [v.x + side * cy + (fwd + up * lean) * sy, v.y + up, v.z - side * sy + (fwd + up * lean) * cy];
  const box = (side, up, fwd, bw, bh, bd, c, mat = 0) => { const p = at(side, up, fwd); push(p[0], p[1], p[2], flash ? 3 : mat, bw, bh, bd, yaw, col(c), lean * .6); };
  const limb = (a, b, wide, deep, c, mat = 0) => beamBox(a, b, wide, deep, col(c), mat);
  const stride = run ? w * .5 : air ? .3 : 0, blow = clamp(hs / 22, 0, 1);
  for (const side of [-1, 1]) {                              // bare thighs, strapped; knee armour; heavy boots
    const f = side * stride, k = at(side * .17, .62 - low * .4, f * .5 + (air || roll ? .3 : 0));
    const foot = at(side * .19, .12 + (run ? Math.max(0, -side * Math.cos(v.phase)) * .35 : air ? .25 : 0), f);
    const hip = at(side * .15, 1.12 - low, 0), thigh = hip.map((p, i) => (p + k[i]) / 2);
    limb(hip, thigh, .22, .24, BLACKOPS); limb(thigh, k, .17, .19, side < 0 ? MERCSKIN : BLACKOPS); limb(k, foot, .22, .24, BLACKOPS);
    push(...thigh, 0, .25, .07, .27, yaw, col(LEATHER));
    push(k[0] + sy * .12, k[1], k[2] + cy * .12, 0, .2, .2, .08, yaw, col(GUNMETAL));
    push(foot[0] + sy * .05, foot[1], foot[2] + cy * .05, 0, .27, .2, .4, yaw, col(BLACKOPS));
    push(foot[0] + sy * .05, foot[1] - .09, foot[2] + cy * .05, 0, .29, .05, .42, yaw, col(ORANGE));
  }
  limb(at(.3, 1.12 - low, .02), at(.33, .72 - low, .06), .09, .16, GUNMETAL);   // sidearm on the thigh
  box(.31, 1.15 - low, 0, .1, .14, .14, LEATHER);
  // shorts, loaded belt, bare midriff
  box(0, 1.2 - low, 0, .46, .16, .3, BLACKOPS);
  box(0, 1.3 - low, 0, .5, .07, .33, LEATHER); box(0, 1.3 - low, .18, .1, .08, .02, SILVER);
  for (const side of [-1, 1]) box(side * .17, 1.24 - low, -.19, .13, .15, .1, LEATHER);
  box(0, 1.46 - low, 0, .3, .26, .21, MERCSKIN);
  // cropped combat jacket with a fur collar
  box(0, 1.75 - low, 0, .54, .36, .32, JACKET);
  box(0, 1.76 - low, .17, .16, .34, .02, BLACKOPS);
  for (const side of [-1, 1]) box(side * .1, 1.8 - low, .18, .05, .28, .02, ORANGE);
  box(0, 1.97 - low, -.04, .56, .11, .36, FUR);
  box(0, 1.77 - low, -.17, .2, .2, .02, ORANGE); box(0, 1.77 - low, -.185, .08, .08, .02, BLACKOPS);   // company mark
  limb(at(-.27, 1.93 - low, .17), at(.24, 1.38 - low, .18), .09, .05, LEATHER);   // bandolier
  for (let i = 0; i < 5; i++) box(-.2 + i * .1, 1.855 - low - i * .108, .215, .045, .1, .035, BRASS);
  box(-.4, 1.93 - low, 0, .26, .17, .38, GUNMETAL); box(-.46, 1.82 - low, 0, .16, .1, .34, BLACKOPS);   // one heavy pauldron
  box(-.4, 2.025 - low, 0, .27, .03, .12, ORANGE, 3);
  // torn coat tail off one hip, streaming
  for (const [side, len] of [[.08, .75], [.24, .55]])
    limb(at(side, 1.28 - low, -.19), at(side * 1.7, 1.28 - low - len * (1 - blow * .6), -.28 - blow * .6), .17, .04, JACKET);
  // head: spiked violet fringe, long twin tails, a targeting lens over one eye
  box(0, 2.18 - low, 0, .3, .32, .3, MERCSKIN);
  box(0, 2.37 - low, -.02, .38, .13, .38, VIOLET); box(0, 2.24 - low, -.15, .36, .3, .1, VIOLET);
  for (const [x, drop] of [[-.13, .13], [-.04, .08], [.05, .15], [.14, .09]]) box(x, 2.35 - low - drop / 2, .17, .08, drop, .05, VIOLET2);
  for (const side of [-1, 1]) box(side * .17, 2.14 - low, .08, .06, .38, .09, VIOLET);
  box(-.075, 2.2 - low, .156, .07, .04, .015, LIME, 3);
  box(.08, 2.2 - low, .17, .14, .1, .04, BLACKOPS); box(.08, 2.2 - low, .195, .08, .055, .015, RUNE, 3);
  box(.18, 2.2 - low, 0, .06, .13, .13, GUNMETAL); limb(at(.2, 2.24 - low, -.02), at(.27, 2.56 - low, -.14), .03, .03, GUNMETAL);
  for (const side of [-1, 1]) {
    const sway = Math.sin(time * 4 + side) * .07;
    const tie = at(side * .22, 2.38 - low, -.1), mid = at(side * (.4 + sway), 2.02 - low + blow * .3, -.24 - blow * .5);
    const end = at(side * (.42 + sway * 2), 1.45 - low + blow * .65, -.28 - blow);
    box(side * .22, 2.38 - low, -.1, .12, .1, .12, ORANGE);
    limb(tie, mid, .17, .17, VIOLET); limb(mid, end, .12, .12, VIOLET2);
  }
  // the long scarf, her silhouette from behind
  box(0, 2.01 - low, .02, .38, .1, .36, ORANGE);
  for (const [side, len] of [[-.1, 1], [.12, .75]]) {
    let from = at(side, 2.01 - low, -.2);
    for (let i = 1; i <= 3; i++) {
      const k = i / 3 * len, flap = Math.sin(time * (7 + blow * 6) - i * 1.4 + side * 9) * .07 * i;
      const to = at(side * (1 + i * .7) + flap, 2.01 - low - k * (1 - blow * .85) + flap * .5, -.2 - k * (.35 + blow * 1.1));
      limb(from, to, .17 - i * .025, .04, ORANGE); from = to;
    }
  }
  const long = v.gun === 1;
  if (!long) {                                               // shotgun across her back
    beamBox(at(-.18, 1.4 - low, -.22), at(.2, 2 - low, -.23), .08, .1, col(GUNMETAL));
    beamBox(at(-.28, 1.25 - low, -.22), at(-.18, 1.4 - low, -.22), .09, .14, col(ORANGE));
  }
  if (long) {                                                // rifle slung on her back
    beamBox(at(.26, 1.08 - low, -.25), at(-.3, 2.35 - low, -.26), .12, .16, col(GUNMETAL));
    beamBox(at(.36, .9 - low, -.25), at(.26, 1.08 - low, -.25), .13, .2, col(JACKET));
  }
  {
    const hand = at(.32, 1.58 - low, .32);
    for (const side of [-1, 1]) {                            // sleeves to the elbow, then fingerless gloves
      const top = at(side * .33, 1.88 - low, 0), grip = side > 0 ? hand : at(.3, 1.6 - low, v.gun === 1 ? .72 : 1.0), elbow = top.map((p, i) => (p + grip[i]) / 2);
      limb(top, elbow, .16, .16, JACKET); limb(elbow, grip, .11, .11, MERCSKIN);
      push(...grip, flash ? 3 : 0, .13, .13, .13, yaw, col(BLACKOPS));
    }
    if (long) {                                              // pump shotgun: stock, receiver, barrel
      beamBox(at(.32, 1.52 - low, 0), at(.32, 1.6 - low, .32), .09, .17, col(ORANGE));
      beamBox(at(.32, 1.62 - low, .28), at(.32, 1.62 - low, .62), .11, .14, col(GUNMETAL));
      beamBox(at(.32, 1.65 - low, .6), at(.32, 1.65 - low, 1.12), .07, .07, col(SILVER));
      beamBox(at(.32, 1.57 - low, .66), at(.32, 1.57 - low, .9), .1, .08, col(ORANGE));
    } else {                                                 // a big rifle: stock, long body, magazine, barrel and brake, scope
      beamBox(at(.32, 1.5 - low, -.32), at(.32, 1.63 - low, .3), .13, .24, col(BLACKOPS));
      box(.32, 1.79 - low, .72, .16, .04, .7, VIOLET2, 3);
      beamBox(at(.32, 1.66 - low, .26), at(.32, 1.66 - low, 1.12), .16, .22, col(GUNMETAL));
      beamBox(at(.32, 1.56 - low, .62), at(.32, 1.24 - low, .7), .11, .18, col(ORANGE));
      beamBox(at(.32, 1.69 - low, 1.1), at(.32, 1.69 - low, 2.05), .08, .08, col(SILVER));
      box(.32, 1.69 - low, 2.1, .16, .16, .18, GUNMETAL);
      beamBox(at(.32, 1.88 - low, .36), at(.32, 1.88 - low, .98), .13, .13, col(SILVER));
      box(.32, 1.88 - low, 1.01, .1, .1, .03, RUNE, 3);
    }
    if (m === 'toss') box(-.45, 2, .6, .22, .22, .22, ORANGE, 3);
  }
  if (v.railBeam?.to) {                                       // the railgun's laser, fading
    const b = v.railBeam, d = sub(b.to, b.from), l = Math.hypot(...d) || 1, k = clamp((b.t || 0) / RAIL_FLASH, 0, 1);
    const yw = Math.atan2(d[0], d[2]), pitch = -Math.asin(clamp(d[1] / l, -1, 1)), mid = b.from.map((x, i) => x + d[i] / 2);
    const r = b.w || RAIL_WIDTH, u = d.map(x => x / l), sl = Math.hypot(u[0], u[2]) || 1;
    const side = [u[2] / sl, 0, -u[0] / sl], up = [side[1] * u[2] - side[2] * u[1], side[2] * u[0] - side[0] * u[2], side[0] * u[1] - side[1] * u[0]];
    push(...mid, 3, .5 + .6 * k, .5 + .6 * k, l, yw, [1, 1, 1], pitch);                      // white-hot core
    push(...mid, 3, r * .35 * k + .3, r * .35 * k + .3, l, yw, [.35, .85, 1], pitch);       // cyan glow
    const skip = Math.min(r + 1, l / 2), sm = b.from.map((x, i) => x + u[i] * (skip + (l - skip) / 2));   // the outer ring starts clear of her
    for (let i = 0; i < 10; i++) {                           // a ring of strands, as wide as it hits
      const a = i / 10 * 6.283 + (b.t || 0) * 9, o = side.map((s, j) => (s * Math.cos(a) + up[j] * Math.sin(a)) * r * (.8 + .2 * k));
      push(sm[0] + o[0], sm[1] + o[1], sm[2] + o[2], 3, .14, .14, l - skip, yw, [.5, 1, 1], pitch);
    }
  }
}
function drawGadgets(pad_, trap, time) {
  if (pad_ && Number.isFinite(pad_.x)) {
    push(pad_.x, pad_.y + .1, pad_.z, 0, 2.8, .2, 2.8, 0, GUNMETAL);
    for (let i = 0; i < 4; i++) { const k = (time * 1.6 + i / 4) % 1; push(pad_.x, pad_.y + .22 + k * 1.2, pad_.z, 3, 2 * (1 - k), .07, 2 * (1 - k), i, ORANGE); }
  }
  if (trap && Number.isFinite(trap.x)) {
    push(trap.x, trap.y + .12, trap.z, 0, .7, .24, .7, .8, GUNMETAL);
    push(trap.x, trap.y + .3, trap.z, 3, .2, .14, .2, 0, Math.sin(time * 9) > 0 ? RUNE : ORANGE);
    for (const side of [-1, 1]) push(trap.x + side * 1.4, trap.y + .22, trap.z, 3, 2.4, .04, .04, 0, RUNE);
  }
}
function drawHeroAs(v, time) {
  const saved = Object.assign({}, P), mine = pose, myButt = butt, myRest = rest;
  altPose = altPose || Object.assign({}, pose);
  pose = altPose;
  Object.assign(P, heroBlank, { x: v.x, y: v.y, z: v.z, yaw: v.yaw, vx: v.vx || 0, vy: v.vy || 0, vz: v.vz || 0, phase: v.phase || 0, grounded: v.grounded });
  const m = v.move, on = v.state === 'wind' || v.state === 'act', t = v.t || 0, act = v.state === 'act';
  let tip = null, ball = null;
  if (on && m === 'combo') { const n = act ? Math.min(2, t / .25 | 0) : 0; P.act = { name: ['forehand', 'backhand', 'chop'][n], t: act ? t % .25 : .01, dur: .25 }; }
  if (on && m === 'wave') { P.act = { name: 'throw', t: act ? t : .01, dur: .3 }; const w = waves.find(w => w.kind === 'sickle' && !w.mine); if (w) tip = w.p; }
  if (on && m === 'dash') P.dash = act ? 1 : 0;
  if (on && m === 'leap') P.act = { name: v.hits ? 'slam' : 'hurl', t: v.hits ? .2 : .02, dur: .34 };
  if (on && m === 'sphere') P.storm = {};
  if (on && m === 'cross') { P.cross = { t: act ? Math.min(CF.end, t * 1.25) : .01, yaw: v.yaw }; tip = crossTip(1); ball = crossTip(-1); }
  const away = !!tip, { hand, grip } = buildCharacter(time, away);
  if (away) {
    const d = sub(tip, hand), l = Math.hypot(...d) || 1, u = d.map(n => n / l);
    const origin = tip.map((n, i) => n - u[i] * Math.min(l, 1.8));
    butt = drawSickle(origin, Math.atan2(u[0], u[2]), -Math.asin(clamp(u[1], -1, 1)), 1.6);
    drawLinks(hand, butt, 0, .9, .17);
  } else drawLinks(butt, grip, .45, .13, .035);
  if (ball) { drawLinks(grip, ball, 0, .9, .17); drawBall(ball, v.yaw); } else { drawLinks(grip, rest, 0, .13, .035); drawBall(rest, v.yaw); }
  Object.assign(P, saved);
  pose = mine; butt = myButt; rest = myRest;
}

// TANKBOI: a hulking beast on all fours with enormous forelimbs and an armoured tail
const HIDE = [.6,.25,.17], HIDE2 = [.5,.2,.14], CANVAS = [.17,.18,.16], GAUNT = [.27,.28,.32], RIVET = [.65,.66,.7], AMBER = [1,.68,.12], MANE = [.9,.87,.78];
// a pose through its keys: [[u, value], ...] with an ease between each pair; values are numbers or arrays
function keyed(u, keys) {
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) {
    const [a, from] = keys[i - 1], [b, to] = keys[i], m = (u - a) / (b - a), e = m * m * (3 - 2 * m);
    return Array.isArray(from) ? from.map((x, j) => x + (to[j] - x) * e) : from + (to - from) * e;
  }
  return keys[keys.length - 1][1];
}
function drawBrute(v, time) {
  const hs = Math.hypot(v.vx || 0, v.vz || 0), run = clamp(hs / 14, 0, 1), m = v.move, st = v.state, t = v.t || 0, S = 1.5 * (v.titan > 0 ? TITAN_SCALE : 1);
  const on = st === 'wind' || st === 'act', act = st === 'act', k = clamp(t / .2, 0, 1), breathe = Math.sin(time * 2.4) * .025;
  const w = Math.sin(v.phase || 0);
  // arm = [swing (negative is forward), sweep, elbow bend]
  let aL = [.02 + w * run * .75, -.12, -.12], aR = [.02 - w * run * .75, .12, -.12];     // front legs, knuckles down
  let lean = 0, crouch = .08 - breathe, twist = 0, lL = v.grounded ? -w * run * .8 : -.9, lR = v.grounded ? w * run * .8 : .3;
  let kneeL, kneeR;
  if (on && m === 'combo') {                                  // guard, haul the fist back, drive it through, hold, recover
    const n = v.n ?? ((t / .2 | 0) % 2), side = n ? -1 : 1, u = act ? clamp((v.n === undefined ? t % .2 : t) / .17, 0, 1) : .26;
    // the punching arm [swing, sweep, elbow] and the body [twist, lean, crouch]
    const [sw, sp, el, tw2, ln, cr] = keyed(u, [[0, [-.75, side * .35, -1.9, 0, .2, .14]], [.26, [.8, side * .75, -2.4, side * .4, .1, .24]], [.42, [-1.6, -side * .15, 0, -side * .85, .55, .1]],
      [.7, [-1.5, -side * .1, -.1, -side * .75, .48, .12]], [1, [-.75, side * .35, -1.9, 0, .2, .14]]]);
    const guard = [-.75, -side * .35, -1.9];
    if (n === 0) { aR = [sw, sp, el]; aL = guard; lL = -.8; lR = .6; } else { aL = [sw, sp, el]; aR = guard; lL = .6; lR = -.8; }
    twist = tw2; lean = ln; crouch = cr;
  }
  if (m === 'rip') {
    if (t < .18) { aR = [-.35, -.2, -.1]; aL = [-.35, .2, -.1]; lean = 1.05; crouch = .58; }
    else { const k2 = clamp((t - .18) / .1, 0, 1); aR = [-.35 - 2.7 * k2, -.2, -.2]; aL = [-.35 - 2.7 * k2, .2, -.2]; lean = 1.05 - 1.5 * k2; crouch = .58 - .55 * k2; }
    lL = -1.0; lR = .6;
  }
  if (m === 'kickwind') { aR = [-.9, .6, -1.5]; aL = [-.9, -.6, -1.5]; lean = .15; crouch = .2; lL = -.15; lR = 1.15; kneeR = 1.9; }
  if (m === 'kick') { const k2 = clamp(t / .07, 0, 1); aR = [.8, .6, -.7]; aL = [.8, -.6, -.7]; lean = .1 - .65 * k2; crouch = 0; lL = .25; lR = 1.1 - 2.9 * k2; kneeR = 1.9 * (1 - k2); }
  if (m === 'ragdoll') { const w2 = v.swing || 0; aR = [-3.0 + w2 * 1.3, -.2, -.15]; aL = [-3.0 + w2 * 1.3, .2, -.15]; lean = w2 * .42; crouch = Math.abs(w2) * .16; lL = -.6; lR = .5; }
  if (m === 'charge' || (st === 'wind' && (m === 'clap' || m === 'wave'))) { aR = [.9, .5, -1.6]; aL = [-1.1, -.4, -1]; twist = .8; crouch = .22; lL = -.7; lR = .6; }
  if (on && m === 'punch') { aR = [-1.5, -.1, -.05]; aL = [.8, -.5, -1.3]; twist = -.9 * k; lean = .55; lL = -.9; lR = .8; }
  if (on && m === 'dash') { lean = .95; aR = [-.5, .5, -2]; aL = [-1.2, -.2, -1.8]; twist = -.35; lL = Math.sin(time * 30) * .9; lR = -lL; }
  if (on && (m === 'leap' || m === 'slam')) { const down = v.hits; aR = aL = [down ? -.5 : -3.2, 0, -.3]; lean = down ? .9 : -.15; crouch = down ? .45 : 0; lL = -1; lR = down ? .8 : .1; }
  if (m === 'wave' && act || m === 'throw') { aR = aL = [-3.2 + 2.4 * k, 0, -.2]; lean = -.3 + .9 * k; }
  if (m === 'clap' && act) { aR = [-1.55, -.35, -.1]; aL = [-1.55, .35, -.1]; lean = .4; }
  if (m === 'coil') { aR = [1.15, .45, -.5]; aL = [1.15, -.45, -.5]; lean = .75; crouch = .56; lL = -1.1; lR = -.7; }
  if (m === 'fly') {
    const falling = clamp(-(v.vy || 0) / 35 + .5, 0, 1);
    aR = [.9 - 4.0 * falling, .45 * (1 - falling), -.4]; aL = [.9 - 4.0 * falling, -.45 * (1 - falling), -.4];
    lean = .75 - .9 * falling; crouch = .1; lL = -1.1 + .5 * falling; lR = .5 - 1.1 * falling;
  }
  if (m === 'land') { aR = [-.45, -.1, -.1]; aL = [.8, -.65, -1.1]; lean = .95; crouch = .55; lL = -1.2; lR = .7; twist = -.25; }
  if (v.carry && m !== 'ragdoll') { aR = [-3.0, -.12, -.25]; aL = [-3.0, .12, -.25]; lean = Math.min(lean, .15); twist = 0; }
  if (m === 'brace') { aR = [-1.35, -.5, -1.9]; aL = [-1.35, .5, -1.9]; lean = .35; crouch = .3; twist = 0; }
  if (st === 'rest') { lean = .5; crouch = .2; aL = [-.3, -.4, -.3]; aR = [-.3, .4, -.3]; }

  // how far the front end is reared up off the ground, in radians
  let rear = 0;
  const up = m === 'ragdoll' || v.carry || m === 'throw' || m === 'wave' && act || on && (m === 'leap' || m === 'slam') && !v.hits;
  if (up) rear = .85;
  else if (m === 'kickwind' || m === 'kick') rear = .6;
  else if (m === 'rip' && t > .18) rear = .6 * clamp((t - .18) / .1, 0, 1);
  else if (m === 'clap' || m === 'brace') rear = .45;
  else if (m === 'fly') rear = .3;
  else if (on && (m === 'dash' || m === 'combo')) rear = m === 'combo' ? .28 : -.08;
  if (m === 'charge') { crouch = .3; twist = .5; aL = [-.3, -.35, -.4]; aR = [-.3, .35, -.4]; }
  // Tail Whack: a full turn with the tail flung out straight
  const whack = on && m === 'punch', spin = whack ? 6.283 * (1 - (1 - clamp(t / .3, 0, 1)) ** 2) : 0;
  if (whack) { crouch = .25; rear = 0; twist = 0; aL = [-.2, -.5, -.3]; aR = [-.2, .5, -.3]; }
  ({ aL, aR, lean, crouch, twist, rear, lL, lR } = settle(poseKey(v), { aL, aR, lean, crouch, twist, rear, lL, lR }));
  const face = v.yaw + spin + (m === 'charge' ? -.9 * clamp(t / .5, 0, 1) : 0);

  const cy = Math.cos(face), sy = Math.sin(face), flash = v.hurtT > 0;
  let tw = 0, front = 0;                                     // front: whether a part tips up with the forequarters
  const world = (x, y, z) => {
    const x1 = x * Math.cos(tw) + z * Math.sin(tw), z1 = z * Math.cos(tw) - x * Math.sin(tw);
    const tip = -rear * front - lean * .25, ct = Math.cos(tip), st_ = Math.sin(tip), yy = y - 1.15, zz = z1 + .7;
    const y2 = yy * ct - zz * st_ + 1.15, z2 = yy * st_ + zz * ct - .7;
    return [v.x + (x1 * cy + z2 * sy) * S, v.y + y2 * S, v.z + (z2 * cy - x1 * sy) * S];
  };
  const box = (x, y, z, bw, bh, bd, col, mat = 0, pitch = 0, turn = 0) => { const p = world(x, y, z); push(p[0], p[1], p[2], flash ? 3 : mat, bw * S, bh * S, bd * S, face + tw + turn, flash ? [1, .85, .7] : col, pitch - rear * front - lean * .25); };
  const c = crouch * .6, health = v.plates ?? (v.max ? v.hp / v.max : 1);

  // hind legs
  for (const [side, a, knee] of [[-1, lL, kneeL], [1, lR, kneeR]]) {
    const bend = knee ?? .5 + crouch * 1.6, ky = 1.12 - c - Math.cos(a - .35) * .52, kz = -.72 - Math.sin(a - .35) * .52;
    const fy = Math.max(.1, ky - Math.cos(a - .35 + bend) * .52), fz = kz - Math.sin(a - .35 + bend) * .52;
    box(side * .5, (1.12 - c + ky) / 2, (-.72 + kz) / 2, .56, .68, .64, CANVAS, 0, a - .35);
    box(side * .52, (ky + fy) / 2, (kz + fz) / 2, .44, .56, .48, HIDE2, 0, a - .35 + bend);
    box(side * .48, ky, kz + .2, .28, .24, .14, GAUNT, 0, a);
    box(side * .49, fy, fz + .14, .44, .2, .6, CANVAS);
  }
  // hips and belt
  box(0, 1.18 - c, -.72, 1.0, .6, .7, CANVAS);
  box(0, 1.22 - c, -.4, .92, .62, .14, GAUNT);

  // the tail: segment by segment from the hips, ending in an iron club
  {
    const wind = m === 'charge' ? clamp(t / .5, 0, 1) : 0, sway = Math.sin(time * 2.6) * .12 + w * run * .25;
    let at = [0, 1.28 - c, -1.0];
    for (let i = 0; i < 8; i++) {
      const k = (i + 1) / 8, len = whack ? .46 : .3;
      // resting it curls up and over; winding up it coils aside; whacking it is straight and level
      const climb = whack ? -.05 : m === 'brace' ? -.2 : -.15 + k * 1.5 - run * .5 * k - wind * .6 * k;
      const swing = whack ? .06 * i : sway * k * 2 + wind * 1.9 * k;
      const next = [at[0] + Math.sin(swing) * Math.cos(climb) * len, Math.max(.15, at[1] + Math.sin(climb) * len), at[2] - Math.cos(swing) * Math.cos(climb) * len];
      const thick = .42 - i * .028;
      box((at[0] + next[0]) / 2, (at[1] + next[1]) / 2, (at[2] + next[2]) / 2, thick, thick, len * 1.12, i % 2 ? HIDE : HIDE2, 0, climb, -swing);
      if (health > .33 && i % 2 === 0) box((at[0] + next[0]) / 2, (at[1] + next[1]) / 2 + thick * .55, (at[2] + next[2]) / 2, .1, .16, .16, MANE, 0, climb, -swing);
      at = next;
    }
    box(at[0], at[1], at[2], .56, .5, .56, GAUNT, 0, 0, time * (whack ? 20 : 0));
    box(at[0], at[1], at[2], .66, .12, .66, RIVET, 0, 0, time * (whack ? 20 : 0));
    for (const [dx, dy, dz] of [[.34, 0, 0], [-.34, 0, 0], [0, .32, 0], [0, 0, -.34]]) box(at[0] + dx, at[1] + dy, at[2] + dz, .14, .14, .14, MANE, 0, .78);
    if (wind >= 1) box(at[0], at[1] + .42, at[2], .18, .18, .18, AMBER, 3, time * 8);
    if (whack) for (let i = 1; i < 14; i++) {                // the arc it cuts
      const q = -i * .2, r = 4.3, ang = face + 3.14159 + q;
      push(v.x + Math.sin(ang) * r * 1.2, v.y + 1.8, v.z + Math.cos(ang) * r * 1.2, 3, 1.1, .35 * (1 - i / 14), .18, ang, AMBER);
    }
  }

  // barrel chest and shoulders, sloping down to the hips
  front = .5; tw = twist * .5;
  box(0, 1.34 - c, -.22, .78, .6, .66, HIDE2);
  for (const side of [-1, 1]) for (let r = 0; r < 3; r++) box(side * .2, 1.06 - c + r * .02, -.42 + r * .22, .3, .1, .16, HIDE);
  front = 1; tw = twist;
  box(0, 1.6 - c, .32, 1.62, .86, .92, HIDE);
  box(-.38, 1.44 - c, .8, .72, .52, .18, HIDE2); box(.38, 1.44 - c, .8, .72, .52, .18, HIDE2);    // pecs
  box(0, 2.08 - c, .18, 1.24, .4, .72, HIDE2);                               // traps
  box(0, 1.9 - c, -.18, 1.08, .44, .62, HIDE);                               // the hump of his back
  for (let i = 0; i < 6; i++) box(0, 2.14 - c - i * .1, .42 - i * .24, .14, .2, .18, MANE, 0, -.3);   // mane down the spine
  if (health > .33) for (const side of [-1, 1]) box(side * .34, 1.54 - c, .82, .5, .36, .08, RIVET);    // chest plates
  if (health > .66) box(0, 2.14 - c, .2, .9, .08, .56, GAUNT);                // back plate
  box(.2, 1.5 - c, .85, .05, .4, .02, MANE);                                   // old scar
  // head, carried low and forward: heavy brow, burning eyes, tusks
  box(0, 1.9 - c, .98, .5, .44, .46, HIDE);
  box(0, 1.76 - c, 1.28, .38, .24, .26, HIDE2);                               // muzzle
  box(0, 2.06 - c, 1.2, .54, .11, .12, HIDE2);
  for (const side of [-1, 1]) {
    box(side * .13, 1.96 - c, 1.215, .11, .055, .02, AMBER, 3);
    box(side * .17, 1.7 - c, 1.4, .07, .2, .07, MANE, 0, -.4);
    box(side * .26, 2.18 - c, .84, .1, .26, .1, MANE, 0, -.7);
  }
  for (const [side, [a, sweep, bend]] of [[-1, aL], [1, aR]]) {
    const sx = side * 1.0, cs = Math.cos(sweep), sn = Math.sin(sweep);
    const put = (y, z, bw, bh, bd, col, mat, pitch) => box(sx + z * sn, y, .45 + z * cs, bw, bh, bd, col, mat, pitch, sweep);
    const top = 1.68 - c, ey = top - Math.cos(a) * .6, ez = -Math.sin(a) * .6, f = a + bend, hy = ey - Math.cos(f) * .62, hz = ez - Math.sin(f) * .62;
    box(sx, top + .06, .42, .86, .76, .8, HIDE);                              // shoulder: a great round deltoid
    if (health > .66) box(side * 1.42, top + .1, .42, .14, .56, .66, RIVET);
    box(side * 1.16, top + .44, .42, .5, .12, .58, GAUNT); box(side * 1.2, top + .56, .42, .12, .18, .12, RIVET);
    put((top + ey) / 2, ez / 2, .6, .64, .6, HIDE2, 0, a);
    put((top + ey) / 2 - Math.cos(a) * .04, ez / 2 + .2, .5, .44, .4, HIDE, 0, a);   // biceps
    put((ey + hy) / 2, (ez + hz) / 2, .62, .6, .64, HIDE, 0, f);
    put(ey + (hy - ey) * .62, ez + (hz - ez) * .62, .7, .38, .72, GAUNT, 0, f);
    put(ey + (hy - ey) * .5, ez + (hz - ez) * .5, .74, .07, .76, RIVET, 0, f);
    put(hy - Math.cos(f) * .1, hz - Math.sin(f) * .1, .72, .42, .76, GAUNT, 0, f);
    put(hy - Math.cos(f) * .28, hz - Math.sin(f) * .28, .62, .09, .62, RIVET, 0, f);
  }
  const titan = v.titan > 0, embers = titan ? 18 : v.enraged ? 6 : 0, ring = 2.6 * S / 1.5;   // Titan Form: a storm of embers
  for (let i = 0; i < embers; i++) { const a = time * 3 + i * 6.283 / embers; push(v.x + Math.sin(a) * ring, v.y + .6 + (time * 2.5 + i * .6) % (3.4 * S / 1.5), v.z + Math.cos(a) * ring, 3, titan ? .26 : .16, titan ? .8 : .5, titan ? .26 : .16, a, AMBER); }
}
// you, when playing him: translate the player's current move into the same poses
const NAVY = [.13,.19,.34], PLATE = [.4,.46,.58], BLACK = [.06,.07,.1], SKIN = [.7,.5,.4];
const HAIR = [.86,.89,.96], BLUE = [.12,.38,.95], GLOW = [.3,.78,1];
const STEEL = [.68,.7,.73], IRON = [.34,.36,.4], DARKSTEEL = [.2,.22,.26];

let pose = { twist: 0, swL: 0, swR: 0, roll: 0, wrist: 0, lean: 0, drop: 0, crouch: 0, aL: 0, aR: 0, eL: 0, eR: 0, lL: 0, lR: 0, kL: 0, kR: 0, tail: 0, t: 0 };
let butt = [0, 1, 0], rest = [0, .5, 0];
let altPose = null, heroBlank = Object.assign({}, P);

// the pose we want this frame: arm/leg angles (negative = forward), elbows and knees
// one-shot attack poses. k runs 0 → 1: a fast strike, then the follow-through settles
function strikePose(g, name, k, hs) {
  const t = clamp((k - .08) / .45, 0, 1), s = t * t * (3 - 2 * t), mix = (a, b) => a + (b - a) * s;
  const planted = P.grounded && hs < 14;
  if (planted) { g.lL = -.55; g.kL = .65; g.lR = .45; g.kR = .35; g.crouch = .1; }
  if (name === 'forehand' || name === 'backhand') {
    const from = name === 'forehand' ? -1 : 1;                 // which side the cut starts on
    g.aR = -1.5; g.eR = mix(-.9, -.05); g.swR = mix(from * 1.7, -from * 1.5); g.twist = mix(from * .95, -from * .85);
    g.aL = mix(-.9, .4); g.eL = -.7; g.swL = mix(-.2, -1.1); g.lean = mix(.1, .38); g.roll = mix(-from * .18, from * .18);
    g.wrist = 1.45;
  } else if (name === 'chop') {
    g.aR = mix(-3.35, -.35); g.eR = mix(-.8, -.05); g.aL = mix(-2.7, .3); g.eL = -.5; g.swR = mix(.5, -.35);
    g.twist = mix(.55, -.45); g.lean = mix(-.3, .7); g.crouch = mix(0, .24); g.wrist = mix(.2, 1.2);
    if (planted) { g.kL = mix(.4, 1.3); g.kR = mix(.3, .9); g.lL = mix(-.3, -.95); }
  } else if (name === 'throw') {
    g.aR = mix(-3.4, -1.3); g.eR = mix(-1.5, 0); g.swR = mix(.9, -.3); g.twist = mix(1.0, -.7);
    g.aL = mix(-1.5, .8); g.swL = mix(-.1, -.8); g.eL = -.4; g.lean = mix(-.28, .48);
  } else if (name === 'slam') {
    g.aR = mix(-3.2, -.45); g.aL = mix(-3.2, -.45); g.eR = g.eL = -.15; g.lean = mix(-.2, .85); g.crouch = mix(0, .42);
    g.lL = -1.15; g.kL = mix(.8, 1.95); g.lR = mix(0, .35); g.kR = mix(.5, 1.7); g.wrist = 1.2;
  } else if (name === 'yank') {
    g.aR = mix(-1.7, -.7); g.aL = mix(-1.7, -.5); g.eR = mix(-.1, -1.6); g.eL = mix(-.1, -1.7); g.swR = -.35; g.swL = .35;
    g.lean = mix(.4, -.65); g.twist = mix(-.2, .55); g.crouch = .22; g.lL = -.95; g.kL = .45; g.lR = .4; g.kR = 1.15;
  } else if (name === 'pull') {
    g.aR = mix(-1.55, -.5); g.eR = mix(0, -2.0); g.swR = mix(-.4, .5); g.twist = mix(-.6, .75); g.aL = -1.1; g.lean = mix(.35, -.2);
  } else if (name === 'hurl') {
    g.aR = mix(-3.5, -.7); g.aL = mix(-3.5, -.7); g.eR = g.eL = mix(-.9, 0); g.lean = mix(-.45, .75); g.twist = mix(.5, -.35);
    g.lL = mix(-.2, -.9); g.kL = mix(.3, 1.0); g.lR = mix(.1, .75);
  }
}

function targetPose(time) {
  const hs = Math.hypot(P.vx, P.vz), run = clamp(hs / 14, 0, 1);
  const g = { lean: P.grounded ? clamp(hs / 31, 0, 1) * .42 : .12, drop: 0, crouch: 0,
    twist: 0, swL: 0, swR: 0, roll: 0, wrist: 0, aL: .08, aR: -.25, eL: -.25, eR: -.55, lL: -.06, lR: .06, kL: .08, kR: .08,
    tail: clamp(hs / 28, 0, 1) * 1.05 + clamp(-P.vy / 45, 0, 1) * 1.4 + .1 };
  if (P.grounded && hs < 1) { const b = Math.sin(time * 2) * .02; g.crouch = .03 + b; g.lL = -.16; g.lR = .14; g.kL = .2; g.kR = .12; }
  if (P.grounded && hs >= 1 || P.wall) {
    const k = P.wall ? 1 : run, w = Math.sin(P.phase), w2 = Math.cos(P.phase);
    g.lL = w * k; g.lR = -w * k;
    g.kL = .15 + Math.max(0, -w2) * 1.5 * k; g.kR = .15 + Math.max(0, w2) * 1.5 * k;
    g.aL = -w * .9 * k; g.aR = w * .55 * k - .1; g.eL = g.eR = -.9 * k - .2;
    if (hs > 22) { g.aL = 1.15; g.aR = 1.0; g.eL = g.eR = -.25; }      // full sprint: arms swept back
    if (P.wall) g.lean = .24;
  } else if (!P.grounded) { g.lL = -.95; g.kL = 1.5; g.lR = .3; g.kR = .7; g.aL = -.7; g.aR = .8; g.eL = -.8; g.eR = -.5; g.lean = .1 + clamp(hs / 55, 0, .75); g.twist = clamp(P.vy / 90, -.3, .3); }
  if (P.charge >= 0 || (P.h < H && P.grounded && !P.slide)) {
    g.crouch = .26 + Math.max(0, P.charge) * .16; g.lL = -1.1; g.kL = 1.7; g.lR = -.2; g.kR = 1.7; g.lean = .35;
  }
  if (P.glide) { g.lean = 1.35; g.lL = .1; g.lR = -.1; g.kL = g.kR = .15; g.aL = g.aR = -.2; g.eL = g.eR = 0; g.tail = .3; }
  if (P.dive) { g.lean = 2.7; g.lL = .15; g.lR = .4; g.kL = .1; g.kR = .9; g.aL = g.aR = -2.9; g.eL = g.eR = -.1; g.tail = .2; }
  if (P.dash) { g.lean = 1.2; g.aL = g.aR = 1.35; g.eL = g.eR = 0; g.tail = .3; }
  if (P.slide) { g.lean = -1.1; g.drop = .62; g.lL = -.25; g.kL = .1; g.lR = .15; g.kR = 1.3; g.aL = .7; g.aR = 1.3; g.eL = g.eR = -.2; }
  if (P.mantle) { g.lean = .55; g.aL = g.aR = -2.6; g.eL = g.eR = -.3; g.lL = -1.2; g.kL = 1.8; g.lR = .2; }
  if (P.carving) { g.aR = -2.8; g.eR = -.1; g.aL = -.9; g.lean = .1; g.lL = -.8; g.kL = 1.4; g.lR = -.2; g.kR = .9; }
  if (P.kick) { g.lean = -1.25; g.lL = -.2; g.kL = 0; g.lR = .5; g.kR = 1.6; g.aL = 1.1; g.aR = .9; g.swL = -.7; g.twist = .5; g.tail = 1.4; }
  if (P.meteor) {
    if (P.meteor.t < .09) { g.lean = -.35; g.aL = -3.2; g.aR = -2.6; g.twist = -.6; g.lL = -1.1; g.kL = 1.8; g.lR = -.5; g.kR = 1.6; }
    else { g.lean = .75; g.aL = -.1; g.eL = 0; g.aR = 1.3; g.swR = .6; g.lL = -1.2; g.kL = 1.7; g.lR = -.6; g.kR = 1.5; g.tail = 2.6; }
  }
  if (P.orbit) {
    const o = P.orbit, side = (o.cx - P.x) * Math.cos(P.yaw) - (o.cz - P.z) * Math.sin(P.yaw);
    g.roll = side > 0 ? -.75 : .75; g.aR = -1.6; g.eR = -.1; g.swR = side > 0 ? 1.4 : -1.4; g.aL = .9; g.lean = .35;
    g.lL = -.8; g.kL = 1.2; g.lR = .5; g.kR = .6; g.tail = 1.3;
  }
  // hanging from the chain: the body lines up with it and the legs lag the swing
  if (P.chain?.attached && !P.grounded) {
    const a = P.chain.a, d = [a[0] - P.x, a[1] - P.y - 1, a[2] - P.z];
    const ahead = d[0] * Math.sin(P.yaw) + d[2] * Math.cos(P.yaw), side = d[0] * Math.cos(P.yaw) - d[2] * Math.sin(P.yaw);
    const up = Math.max(d[1], 6), lag = clamp(P.vy / 30, -1, 1);
    g.lean = clamp(Math.atan2(ahead, up), -1.4, 1.4);
    g.roll = clamp(-Math.atan2(side, up), -1.1, 1.1);
    g.aR = -3.05; g.eR = 0; g.swR = 0; g.aL = .35 + lag * .5; g.eL = -.4; g.swL = -.6; g.twist = .3;
    g.lL = -.35 - lag * .85; g.lR = .15 - lag * .7; g.kL = .5 + Math.max(0, lag) * .9; g.kR = 1.0 - lag * .4;
    g.tail = clamp(hs / 30, .3, 1.7);
    if (P.chain.sling) { g.aL = -2.4; g.lL = -1.3; g.kL = 1.9; g.lR = -.9; g.kR = 1.7; g.twist = 0; }
    if (P.chain.zip) { g.aL = 1.2; g.lL = .3; g.lR = .55; g.kL = .4; g.kR = .9; }
  } else if (P.chain) { g.aR = -2.6; g.twist = .35; g.lean = -.1; }
  if (P.storm) {                                       // floating, limbs flung wide
    const w = Math.sin(clock * 18) * .12;
    g.aR = -1.6; g.aL = -1.6; g.eR = g.eL = 0; g.swR = 1.5 + w; g.swL = 1.5 - w; g.wrist = 1.5;
    g.lean = -.3; g.roll = w; g.twist = 0; g.crouch = 0; g.lL = -.9; g.kL = 1.5; g.lR = .15; g.kR = .7; g.tail = 1.7;
  }
  if (P.cross) {
    const t = P.cross.t, f = (from, to) => ease01((t - from) / (to - from));
    g.wrist = 1.45; g.eR = g.eL = -.05; g.crouch = .14; g.lL = -.55; g.kL = .7; g.lR = .45; g.kR = .4; g.tail = .9;
    if (t < CF.a) {
      const k = f(0, CF.a);
      g.aR = -1.55; g.swR = lerp(2.0, -.5, k); g.twist = lerp(.95, -.7, k); g.aL = -1.2; g.swL = lerp(.3, 1.8, k); g.lean = .3; g.roll = lerp(-.2, .2, k);
    } else if (t < CF.b) {
      const k = f(CF.a, CF.b);
      g.aL = -1.55; g.swL = lerp(1.9, -.5, k); g.twist = lerp(-.75, .75, k); g.aR = -1.3; g.swR = lerp(-.5, .6, k); g.lean = .3; g.roll = lerp(.2, -.2, k);
    } else if (t < CF.up) {
      const k = f(CF.b, CF.up);
      g.aR = lerp(-1.4, -3.35, k); g.aL = lerp(-1.4, -3.35, k); g.swR = lerp(.6, .25, k); g.swL = lerp(-.4, .25, k);
      g.twist = 0; g.lean = lerp(.2, -.5, k); g.crouch = lerp(.14, 0, k);
      if (!P.grounded) { g.lL = -1.1; g.kL = 1.8; g.lR = -.6; g.kR = 1.6; }
    } else {
      const k = f(CF.up, CF.hit);
      g.aR = g.aL = lerp(-3.35, -.35, k); g.swR = g.swL = .1; g.twist = 0; g.lean = lerp(-.5, .95, k);
      g.crouch = lerp(0, .46, k); g.lL = -1.2; g.kL = lerp(.8, 2.0, k); g.lR = .3; g.kR = lerp(.5, 1.7, k); g.wrist = 1.2;
    }
  }
  if (P.spin) { g.aR = -1.55; g.eR = 0; g.swR = 1.25; g.wrist = 1.5; g.aL = -1.2; g.eL = -.5; g.swL = -1.1; g.lean = .32; g.roll = .2; g.crouch = .18; g.lL = -.7; g.kL = .8; g.lR = .45; g.kR = .5; g.tail = 1.35; g.twist = 0; }
  if (P.guill) { g.aR = -3.0; g.eR = -.3; g.aL = -2.7; g.lean = .5; g.twist = .3; g.lL = -.9; g.kL = 1.3; g.lR = .5; g.kR = .8; g.tail = 2.4; }
  if (P.whirl) {
    const a = P.whirl.a;
    g.aR = -2.85; g.aL = -2.5; g.swR = Math.sin(a) * .6; g.swL = Math.sin(a) * .4; g.twist = Math.sin(a) * .5;
    g.roll = Math.cos(a) * .22; g.lean = Math.sin(a) * .18; g.crouch = .14; g.lL = -.5; g.kL = .6; g.lR = .4; g.kR = .5;
  }
  if (P.act) strikePose(g, P.act.name, P.act.t / P.act.dur, hs);
  if (P.holding && !P.whirl && !P.act) { g.aL = g.aR = -2.9; g.eL = g.eR = -.2; }
  return g;
}

function buildCharacter(time, thrownOut) {
  const g = targetPose(time), dt = clamp(time - pose.t, 0, .05);
  pose.t = time;
  const k = 1 - Math.exp(-(P.act || P.cross || P.storm || P.spin ? 55 : 18) * dt);   // snappy attacks, smooth movement
  for (const key in g) pose[key] += (g[key] - pose[key]) * k;
  const { lean, drop, crouch, roll } = pose;
  const cr = Math.cos(roll), sr = Math.sin(roll);
  let tw = 0;                                        // upper-body twist, 0 while drawing hips and legs

  const cy = Math.cos(P.yaw), sy = Math.sin(P.yaw), cl = Math.cos(lean), sl = Math.sin(lean);
  // local point → world: twist the upper body, lean and roll about the hips, then yaw
  const world = (x, y, z) => {
    const x1 = x * Math.cos(tw) + z * Math.sin(tw), z1 = z * Math.cos(tw) - x * Math.sin(tw);
    const yy = y - 1, y2 = yy * cl - z1 * sl, z2 = yy * sl + z1 * cl;
    const x3 = x1 * cr - y2 * sr, y3 = x1 * sr + y2 * cr + 1;
    return [P.x + x3 * cy + z2 * sy, P.y + y3 - drop, P.z - x3 * sy + z2 * cy];
  };
  const box = (x, y, z, w, h, d, c, m = 0, pitch = 0, turn = 0) => { const p = world(x, y, z); push(p[0], p[1], p[2], m, w, h, d, P.yaw + tw + turn, c, pitch + lean, roll); };
  // a bone hanging from (x, y, z) swung by angle a; returns its far end
  const bone = (x, y, z, a, len, w, d, c) => {
    box(x, y - Math.cos(a) * len / 2, z - Math.sin(a) * len / 2, w, len, d, c, 0, a);
    return [x, y - Math.cos(a) * len, z - Math.sin(a) * len];
  };
  const c = crouch;

  // legs: thigh, shin, boot, knee plate
  for (const [side, a, bend] of [[-1, pose.lL, pose.kL], [1, pose.lR, pose.kR]]) {
    const knee = bone(side * .17, 1.0 - c, 0, a, .5, .23, .25, BLACK);
    const foot = bone(knee[0], knee[1], knee[2], a + bend, .48, .2, .21, NAVY);
    box(knee[0], knee[1], knee[2] + .1, .2, .2, .1, PLATE, 0, a + bend);
    const s = a + bend;
    box(foot[0], foot[1] + .13 * Math.cos(s), foot[2] + .13 * Math.sin(s), .25, .26, .27, BLACK, 0, s);
    box(foot[0], foot[1] + .03, foot[2] + .11, .23, .12, .22, PLATE, 0, s);
  }

  // hips stay square, everything above twists
  box(0, 1.09 - c, 0, .46, .2, .27, BLACK);
  box(0, 1.01 - c, 0, .52, .11, .32, DARKSTEEL);
  box(0, 1.01 - c, .17, .14, .12, .04, STEEL);
  tw = pose.twist * .45;
  box(0, 1.29 - c, 0, .48, .24, .29, NAVY);
  tw = pose.twist;
  box(0, 1.54 - c, 0, .66, .3, .36, NAVY);
  box(-.15, 1.56 - c, .19, .27, .22, .05, PLATE);
  box( .15, 1.56 - c, .19, .27, .22, .05, PLATE);
  box(0, 1.47 - c, .22, .07, .09, .03, GLOW, 3);
  box(0, 1.55 - c, -.21, .12, .42, .07, BLUE);
  box(0, 1.72 - c, 0, .46, .1, .34, BLACK);                           // high collar
  box(-.19, 1.79 - c, .03, .07, .17, .3, NAVY);
  box( .19, 1.79 - c, .03, .07, .17, .3, NAVY);
  box(0, 1.8 - c, -.15, .36, .2, .07, NAVY);

  // head: half mask, glowing eyes, swept-back silver hair
  box(0, 1.93 - c, 0, .31, .33, .31, SKIN);
  box(0, 1.84 - c, .02, .33, .16, .31, BLACK);
  box(-.08, 1.955 - c, .16, .09, .035, .02, GLOW, 3);
  box( .08, 1.955 - c, .16, .09, .035, .02, GLOW, 3);
  box(0, 2.11 - c, -.02, .36, .12, .36, HAIR);
  box(0, 1.97 - c, -.17, .35, .26, .08, HAIR);
  const flow = clamp(Math.hypot(P.vx, P.vy, P.vz) / 45, 0, 1);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * .085, wob = Math.sin(time * 9 + i * 2.1) * .08 * flow;
    box(x, 2.15 - c - Math.abs(i - 2) * .025, -.2 - flow * .06, .08, .08, .3 + (i % 2) * .1, HAIR, 0, .35 - flow * .5 + wob);
  }
  box(.05, 2.08 - c, .17, .2, .1, .05, HAIR, 0, .25);                 // fringe

  // arms: layered shoulder on the left, bracers on both
  let handL, handR;
  for (const [side, a, bend, sweep] of [[-1, pose.aL, pose.eL, -pose.swL], [1, pose.aR, pose.eR, pose.swR]]) {
    const sx = side * .43, cs = Math.cos(sweep), sn = Math.sin(sweep);
    const around = (ox, y, z) => [sx + ox * cs + z * sn, y, z * cs - ox * sn];   // rotate about the shoulder
    const put = (ox, y, z, w, h, d, col, m, pitch) => { const q = around(ox, y, z); box(q[0], q[1], q[2], w, h, d, col, m, pitch, sweep); };
    const top = 1.65 - c, s = a + bend;
    const ey = top - Math.cos(a) * .4, ez = -Math.sin(a) * .4, hy = ey - Math.cos(s) * .4, hz = ez - Math.sin(s) * .4;
    const my = (ey + hy) / 2, mz = (ez + hz) / 2;
    put(0, (top + ey) / 2, ez / 2, .18, .4, .19, NAVY, 0, a);
    put(0, my, mz, .16, .4, .17, BLACK, 0, s);
    put(side * .02, my, mz, .2, .27, .21, PLATE, 0, s);
    put(side * .125, my, mz, .015, .2, .05, GLOW, 3, s);
    put(0, hy, hz, .16, .15, .16, BLACK, 0, s);
    const hand = around(0, hy, hz);
    if (side < 0) handL = hand; else handR = hand;
  }
  box(-.46, 1.7 - c, 0, .3, .15, .38, PLATE);
  box(-.52, 1.6 - c, 0, .2, .13, .34, DARKSTEEL);
  box(-.52, 1.79 - c, 0, .12, .07, .28, BLUE);

  const hand = world(...handR), grip = world(...handL), upper = tw;
  tw = 0;
  // split coat tails that lift with speed
  for (const side of [-1, 1]) {
    const a = pose.tail + Math.sin(time * 11 + side) * .13 * flow;
    const mid = bone(side * .17, 1.02 - c, -.18, a, .38, .27, .045, NAVY);
    const end = bone(mid[0] + side * .03, mid[1], mid[2], a + .22 * flow + .05, .4, .24, .04, NAVY);
    box(end[0], end[1], end[2], .25, .05, .055, BLUE, 0, a);
  }

  if (!thrownOut) {   // in hand, angled out from the body so the blade reads from behind
    const busy = P.act || P.cross || P.storm || P.spin || P.punch > 0;
    const yw = P.yaw + upper + pose.swR + (busy ? 0 : .8);
    butt = drawSickle(hand, yw, pose.aR + pose.eR * .5 + lean + pose.wrist, 1.2, roll);
  }
  const sway = Math.sin(time * 3) * .06 - clamp(P.vy * .006, -.2, .2);
  rest = [grip[0] - P.vx * .006 + sway * cy, grip[1] - .42, grip[2] - P.vz * .006 - sway * sy];
  return { hand, grip };
}

// grip point h, heading yw, tilt A (positive = blade end down), scale K; returns the pommel
function drawSickle(h, yw, A, K, roll = 0) {
  const ca = Math.cos(A), sa = Math.sin(A);
  const at = (y, z) => {
    const forward = (y * sa + z * ca) * K;
    const up = (y * ca - z * sa) * K, side = -up * Math.sin(roll);
    return [h[0] + forward * Math.sin(yw) + side * Math.cos(yw), h[1] + up * Math.cos(roll), h[2] + forward * Math.cos(yw) - side * Math.sin(yw)];
  };
  const part = (y, z, w, ht, d, col, own = 0, m = 0) => { const q = at(y, z); push(q[0], q[1], q[2], m, w * K, ht * K, d * K, yw, col, own + A, roll); };
  part(0, .02, .1, .1, .42, BLACK);                 // grip
  part(0, .45, .11, .11, .46, BLUE);                // lacquered shaft
  part(0, .22, .13, .13, .05, STEEL);
  part(0, .69, .13, .13, .05, STEEL);
  part(0, -.22, .13, .13, .07, STEEL);              // pommel, where the chain starts
  part(0, .83, .14, .24, .24, DARKSTEEL);           // head
  part(0, .83, .17, .11, .11, STEEL);               // pivot disc
  part(.06, 1.07, .055, .27, .34, DARKSTEEL, .12);  // curved blade
  part(-.04, 1.34, .05, .24, .3, IRON, .6);
  part(-.24, 1.51, .045, .18, .3, IRON, 1.05);
  part(-.49, 1.58, .035, .1, .28, STEEL, 1.45);
  part(-.07, 1.06, .062, .035, .34, STEEL, .12);    // honed inner edge
  part(-.14, 1.28, .057, .035, .28, STEEL, .6);
  part(-.29, 1.43, .052, .03, .28, STEEL, 1.05);

  return at(0, -.28);
}

// weighted ball gripped by a three-pronged claw; the claw is what catches on walls
function drawBall(p, yaw, pitch = 0) {
  const [x, y, z] = p;
  push(x, y, z, 0, .34, .25, .25, yaw, DARKSTEEL, pitch);
  push(x, y, z, 0, .25, .34, .25, yaw, DARKSTEEL, pitch);
  push(x, y, z, 0, .25, .25, .34, yaw, DARKSTEEL, pitch);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  for (const [ox, oz] of [[.18, 0], [-.1, .15], [-.1, -.15]]) {
    const wx = x + ox * cy + oz * sy, wz = z - ox * sy + oz * cy;
    push(wx, y + .06, wz, 0, .06, .3, .06, yaw, STEEL);
    push(x + (wx - x) * .7, y + .2, z + (wz - z) * .7, 0, .08, .07, .08, yaw, STEEL);
  }
  push(x, y + .25, z, 0, .14, .1, .14, yaw, STEEL);
}

// hollow links (two rails each), every other one turned 90 degrees
function drawLinks(from, to, sag, spacing, wide) {
  const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], len = Math.hypot(...d);
  if (len < .05) return;
  const n = Math.min(130, Math.ceil(len / spacing)), seg = len / n;
  let prev = from;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const next = [from[0] + d[0] * t, from[1] + d[1] * t - Math.sin(Math.PI * t) * sag, from[2] + d[2] * t];
    const e = [next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]], l = Math.hypot(...e) || 1;
    const yaw = Math.atan2(e[0], e[2]), pitch = -Math.asin(clamp(e[1] / l, -1, 1));
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const flat = i & 1, off = flat ? [cy, 0, -sy] : [sp * sy, cp, sp * cy];
    for (const side of [-wide, wide])
      push((prev[0] + next[0]) / 2 + off[0] * side, (prev[1] + next[1]) / 2 + off[1] * side, (prev[2] + next[2]) / 2 + off[2] * side,
           0, wide * .55, wide * .55, l * 1.25, yaw, flat ? STEEL : IRON, pitch);
    prev = next;
  }
}

function drawSlashArc() {
  const k = 1 - P.slashT / .14;
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    if (P.act?.name === 'chop') {
      if (t > k * 1.5 || t < k * 1.5 - .7) continue;
      const e = 1.9 - t * 2.4, reach = 2.9 * Math.cos(e);
      push(P.x + Math.sin(P.yaw) * reach, P.y + 1.5 + Math.sin(e) * 2.6, P.z + Math.cos(P.yaw) * reach, 3, .08, .1 + .5 * Math.sin(Math.PI * t), .45, P.yaw, GLOW, -e);
      continue;
    }
    const a = P.yaw + (t - .5) * 2.2 * P.slashSide;
    if (t > k * 1.5 || t < k * 1.5 - .7) continue;
    push(P.x + Math.sin(a) * 3, P.y + 1.5 + (.5 - t) * 1.4, P.z + Math.cos(a) * 3, 3,
         .6, .03 + .1 * Math.sin(Math.PI * t), .08, a, GLOW);
  }
}

const RIVET_DMG = 11, RIVET_GAP = .18, WRENCH_DMG = 18, TURRETS = 2, TURRET_HP = 80, TURRET_DMG = 8, TURRET_RATE = .6, TURRET_RANGE = 45;
const DOME_R = 9, DOME_HP = 150, DOME_LIFE = 20, DOME_CD = 15, OC_TIME = 6, OC_CD = 18, MINES = 3, MINE_BACK = 8, MINE_DMG = 80, MINE_R = 8;
const CANNON_BUILD = 1.5, CANNON_DMG = 550, SHELL_BLAST = 20;
const SUIT = [.07, .09, .14], PANEL = [.86, .89, .94], TECH = [.15, .85, 1], STEELGREY = [.5, .55, .63], GUNMETAL2 = [.14, .16, .21], GLINT = [.9, 1, 1], DEEPTECH = [.08, .38, .95], INVSKIN = [.8, .58, .42], INVHAIR = [.1, .07, .06], SILVERED = [.7, .72, .76];
const WRENCH_KEYS = [[0, [0, 0, .5, 1.35, .35, .5, 2.2, .7]], [.28, [-.12, .08, .62, 2.3, -.1, .5, 3.3, -.55]], [.45, [.24, .12, -.2, 1.45, .95, -.15, .95, 2.05]],
  [.72, [.2, .1, -.25, 1.4, .9, -.2, .9, 2]], [1, [0, 0, .5, 1.35, .35, .5, 2.2, .7]]];
function drawBuilder(v, time) {
  const m = v.move, hs = Math.hypot(v.vx || 0, v.vz || 0), run = v.grounded && hs > 1.5, planted = m === 'cannon', wk = m === 'wrench' ? keyed(clamp((v.t || 0) / .35, 0, 1), WRENCH_KEYS) : null, rc = v.kick || 0, low = planted ? .35 : wk ? wk[1] : 0;
  const yaw = v.yaw, sy = Math.sin(yaw), cy = Math.cos(yaw), flash = v.hurtT > 0, col = c => flash ? [1, .9, .8] : c;
  const lunge = wk ? wk[0] : -rc * .07;                      // weight shifts into the swing, and the shot pushes him back a touch
  const at = (side, up, fwd) => [v.x + side * cy + (fwd + lunge) * sy, v.y + up, v.z - side * sy + (fwd + lunge) * cy];
  const box = (side, up, fwd, w, h, d, c, mat = 0, pitch = 0) => { const p = at(side, up, fwd); push(p[0], p[1], p[2], mat, w, h, d, yaw, col(c), pitch); };
  const limb = (a, b, w, h, c, mat = 0) => beamBox(a, b, w, h, col(c), mat);
  for (const side of [-1, 1]) {                              // slim legs, lit seams, white boots
    const swing = run ? Math.sin(v.phase) * side * .5 : v.grounded ? planted ? side * .35 : 0 : .25;
    const hip = at(side * .15, .98 - low, 0), foot = at(side * .18, .14 + (run ? Math.max(0, -side * Math.cos(v.phase)) * .3 : 0), swing);
    limb(hip, foot, .2, .22, SUIT); limb(at(side * .27, .95 - low, 0), at(side * .29, .3, swing), .035, .05, TECH, 3);
    box(side * .18, .12, swing + .07, .24, .24, .4, PANEL);
  }
  box(0, 1.34 - low, 0, .5, .74, .3, SUIT); box(0, 1.52 - low, .02, .62, .3, .34, SUIT);                   // tapered torso
  box(0, 1.5 - low, .2, .3, .22, .04, PANEL); box(0, 1.5 - low, .23, .1, .1, .02, TECH, 3);                // chest plate and core
  for (const side of [-1, 1]) { box(side * .17, 1.24 - low, .16, .035, .38, .02, TECH, 3); box(side * .38, 1.66 - low, 0, .22, .14, .34, PANEL); }
  box(0, .98 - low, 0, .52, .1, .33, STEELGREY); box(0, .98 - low, .17, .14, .07, .02, TECH, 3);
  const hover = Math.sin(time * 3) * .05;                    // the pack hangs just off his back
  box(0, 1.46 - low + hover, -.38, .34, .4, .14, PANEL); box(0, 1.46 - low + hover, -.46, .12, .2, .02, TECH, 3);
  for (const side of [-1, 1]) box(side * .34, 1.56 - low - hover, -.4, .16, .32, .08, STEELGREY);
  box(0, 1.9 - low, 0, .34, .36, .34, INVSKIN);
  box(0, 1.93 - low, .18, .36, .09, .03, TECH, 3);                                                         // visor
  box(0, 1.76 - low, .16, .14, .09, .04, INVHAIR);                                                         // trim beard
  box(0, 2.1 - low, -.02, .38, .12, .38, INVHAIR); box(.05, 2.18 - low, .08, .26, .09, .22, INVHAIR);       // swept-up hair
  box(0, 1.95 - low, -.18, .36, .24, .06, INVHAIR);
  for (const side of [-1, 1]) box(side * .185, 1.98 - low, -.03, .02, .18, .22, SILVERED);
  for (const side of [-1, 1]) {
    const top = at(side * .38, 1.62 - low, 0);
    let hand = planted ? at(side * .38, 1.55 - low, .6) : side > 0 ? at(-.4, 1.34 - low + rc * .05, .52 - rc * .16) : at(.42, 1.02 - low, run ? -Math.sin(v.phase) * .3 : .08);
    if (side < 0 && wk) hand = at(wk[2], wk[3] - low * .5, wk[4]);
    const elbow = top.map((p, i) => p + (hand[i] - p) * .55);
    limb(top, elbow, .15, .15, SUIT); limb(elbow, hand, .19, .19, PANEL); push(...hand, 3, .13, .13, .13, yaw, col(TECH));   // gauntlets
    if (side < 0 && wk) {                                    // a spanner made of light
      const tip = at(wk[5], wk[6] - low * .5, wk[7]);
      limb(hand, tip, .09, .09, TECH, 3); push(...tip, 3, .38, .38, .1, yaw, col(TECH)); push(...tip, 0, .18, .18, .14, yaw, col(SUIT));
    }
  }
  if (!planted) {                                            // pulse pistol
    box(-.4, 1.37 - low + rc * .05, .72 - rc * .16, .14, .18, .4, PANEL); box(-.4, 1.39 - low + rc * .05, 1.0 - rc * .16, .08, .08, .2, TECH, 3); box(-.4, 1.22 - low + rc * .05, .64 - rc * .16, .09, .18, .11, GUNMETAL2);
    if (rc > .55) { const f = at(-.4, 1.39 - low + rc * .05, 1.2 - rc * .16); push(f[0], f[1], f[2], 3, .55 * rc, .55 * rc, .55 * rc, time * 40, GLINT, time * 30); }
    return;
  }
  // the cannon assembles itself piece by piece
  const k = clamp((v.t || 0) / CANNON_BUILD, 0, 1), aimed = v.tilt || 0, tilt = Math.max(aimed, -.45), cp = Math.cos(tilt);
  const drop = i => (1 - clamp(k * 6 - i, 0, 1)) * 8;        // each part flies in from above
  const part = (i, a, b, w, h, c, mat = 0) => { if (k * 6 > i) beamBox([a[0], a[1] + drop(i), a[2]], [b[0], b[1] + drop(i), b[2]], w, h, col(c), mat); };
  for (const side of [-1, 1]) {
    part(0, at(side * .5, .25, -.2), at(side * 2.1, .12, -1.5), .4, .3, GUNMETAL2);
    part(0, at(side * .5, .25, .4), at(side * 2.1, .12, 1.7), .4, .3, GUNMETAL2);
    part(1, at(side * .85, .3, .1), at(side * .75, 2.3, .3), .35, .8, PANEL);
  }
  const barrel = d => at(0, 2.45 + Math.sin(tilt) * d, .3 + cp * d);
  part(2, barrel(-1), barrel(1.4), 1.2, 1.1, GUNMETAL2);
  part(3, barrel(1.4), barrel(3.8), .8, .8, PANEL);
  for (const d of [1.5, 2.6, 3.7]) part(4, barrel(d), barrel(d + .22), 1.05, 1.05, TECH, 3);
  part(5, barrel(-1.3), barrel(-1), .8, .8, TECH, 3);
  if (k < 1) return;
  push(...barrel(4.15), 3, .7 + Math.sin(time * 12) * .2, .7, .7, time * 5, TECH, time * 7);
  for (let d = 7; d < 60; d += 3) {                           // where the shell is going
    const p = at(0, 2.45 + Math.sin(aimed) * d, .3 + Math.cos(aimed) * d);
    if (p[1] > v.y - 40 && p[1] > .2) push(p[0], p[1], p[2], 3, .22, .22, 1.1, yaw, TECH, -aimed);
  }
}
function drawGear(turrets, mines, dome, overclocked, time) {
  for (const t of (turrets || []).slice(0, TURRETS)) {
    if (!t || !Number.isFinite(t.x)) continue;
    const s = Math.sin(t.yaw), c = Math.cos(t.yaw), hot = overclocked || t.boost > 0;
    for (let i = 0; i < 3; i++) { const a = t.yaw + i * 2.094; beamBox([t.x, t.y + 1, t.z], [t.x + Math.sin(a) * .8, t.y, t.z + Math.cos(a) * .8], .16, .16, GUNMETAL2); }
    push(t.x, t.y + 1.45, t.z, 0, .8, .62, .95, t.yaw, PANEL);
    push(t.x, t.y + 1.45, t.z, 3, .84, .09, .99, t.yaw, hot ? GLINT : TECH);
    push(t.x - s * .2, t.y + 1.86, t.z - c * .2, 3, .22, .18, .22, time * (hot ? 14 : 3), hot ? GLINT : TECH);
    for (const side of [-.2, .2]) push(t.x + s * .8 + c * side, t.y + 1.45, t.z + c * .8 - s * side, hot ? 3 : 0, .14, .14, .75, t.yaw, hot ? GLINT : STEELGREY);
    push(t.x, t.y + 2.2, t.z, 3, 1.1 * clamp(t.hp / TURRET_HP, 0, 1), .1, .08, cam.yaw, TECH);
    if (t.flash > 0 && Array.isArray(t.to)) beamBox([t.x + s * 1.2, t.y + 1.45, t.z + c * 1.2], t.to, .12, .12, TECH, 3);
  }
  for (const n of (mines || []).slice(0, MINES)) {
    if (!n || !Number.isFinite(n.x)) continue;
    push(n.x, n.y + .14, n.z, 0, .95, .26, .95, .78, GUNMETAL2); push(n.x, n.y + .14, n.z, 0, .95, .24, .95, 0, PANEL);
    push(n.x, n.y + .34, n.z, 3, .22, .16, .22, 0, n.arm > 0 ? STEELGREY : Math.sin(time * 9) > 0 ? GLINT : TECH);
  }
  if (!dome || !Number.isFinite(dome.x)) return;
  const weak = clamp(dome.hp / DOME_HP, .15, 1);
  for (let i = 0; i < 40; i++) {                             // the rim on the ground
    const a = i / 40 * 6.2832;
    push(dome.x + Math.sin(a) * DOME_R, dome.y + .15, dome.z + Math.cos(a) * DOME_R, 3, 1.3, .2, .2, a, TECH);
  }
  for (let i = 0; i < 90; i++) {                             // a lattice of small plates, thinner as it weakens
    const up = (i + .5) / 90, ring = Math.sqrt(1 - up * up), a = i * 2.39996 + time * .4, size = .24 * weak + .08;
    push(dome.x + Math.sin(a) * ring * DOME_R, dome.y + up * DOME_R, dome.z + Math.cos(a) * ring * DOME_R, 3, size, size * .5, .08, a, i % 9 ? TECH : GLINT, -Math.asin(up));
  }
}
const INDIGO = [.1, .11, .24], TEAL = [.08, .45, .46], SCARF = [.8, .1, .12], NSKIN = [.8, .6, .46], NHAIR = [.05, .05, .07], WIND = [.55, .9, 1];
function drawStar(p, size, spin, col) {
  for (let i = 0; i < 2; i++) push(p[0], p[1], p[2], 3, size * 2, size * .09, size * .3, spin + i * Math.PI / 2, col);
  push(p[0], p[1], p[2], 3, size * .8, size * .14, size * .8, spin + .785, [1, 1, 1]);
}
function drawOrb(p, r, time) {
  push(p[0], p[1], p[2], 3, r, r, r, time * 14, [.9, 1, 1], time * 11);
  for (let i = 0; i < 10; i++) { const a = time * 16 + i * .628, up = Math.sin(a * 1.7 + i) * r; push(p[0] + Math.sin(a) * r, p[1] + up, p[2] + Math.cos(a) * r, 3, r * .55, r * .14, r * .14, a + 1.57, WIND); }
}
function drawNinja(v, time) {
  const on = v.state === 'wind' || v.state === 'act', mv = on ? v.move : '', t = v.t || 0, hs = Math.hypot(v.vx || 0, v.vz || 0);
  const run = v.grounded && hs > 1.5, air = !v.grounded, w = Math.sin(v.phase || 0), flash = v.hurtT > 0, col = c => flash ? [1, .9, .8] : c;
  const lean = run ? clamp(hs / 31, 0, 1) * .45 : 0, yaw = v.yaw, sy = Math.sin(yaw), cy = Math.cos(yaw);
  const at = (side, up, fwd) => [v.x + side * cy + (fwd + up * lean) * sy, v.y + up, v.z - side * sy + (fwd + up * lean) * cy];
  const box = (side, up, fwd, bw, bh, bd, c, mat = 0) => { const p = at(side, up, fwd); push(p[0], p[1], p[2], flash ? 3 : mat, bw, bh, bd, yaw, col(c), lean * .6); };
  const limb = (a, b, wide, c) => beamBox(a, b, wide, wide, col(c));
  const kick = mv === 'combo' ? Math.sin(clamp(t / KICK_TIME, 0, 1) * Math.PI) : 0, n = v.n || 0;
  const stride = run ? w * .55 : air ? .3 : 0;
  for (const side of [-1, 1]) {                                // legs; the second and third blows are kicks, the fourth rises
    const kicking = kick && (n === 1 && side < 0 || n === 2 && side > 0 || n === 3 && side < 0);
    let knee = at(side * .17, .6, side * stride * .5 + (air ? .25 : 0)), foot = at(side * .19, .08 + (run ? Math.max(0, -side * Math.cos(v.phase)) * .3 : air ? .25 : 0), side * stride);
    if (kicking) { const high = n === 3 ? 2.2 : n === 2 ? 1.7 : 1.1; knee = at(side * .15, .6 + (high - .6) * kick * .6, .55 * kick); foot = at(side * .1, .08 + (high - .08) * kick, 1.35 * kick); }
    limb(at(side * .15, 1.08, 0), knee, .22, INDIGO); limb(knee, foot, .19, INDIGO);
    push(...foot, 0, .24, .16, .36, yaw, col(NHAIR));
  }
  box(0, 1.14, 0, .48, .16, .3, TEAL);
  box(0, 1.5, 0, .5, .56, .3, INDIGO); box(0, 1.5, .16, .12, .5, .03, TEAL);
  box(0, 1.84, 0, .42, .14, .36, SCARF);
  box(0, 2.07, 0, .3, .32, .3, NSKIN);
  box(0, 1.98, .02, .32, .15, .32, INDIGO);                    // mask
  box(0, 2.28, -.02, .36, .14, .36, NHAIR); box(.08, 2.37, -.06, .14, .1, .18, NHAIR); box(0, 2.2, -.16, .34, .22, .08, NHAIR);
  const trail = clamp(hs / 20, 0, 1);
  for (const side of [-1, 1]) limb(at(side * .1, 1.84, -.2), at(side * .22 + Math.sin(time * 6 + side) * .1, 1.5 + trail * .4, -.55 - trail * .7), .09, SCARF);
  let hands = [at(.4, 1.12, run ? w * .35 : .05), at(-.4, 1.12, run ? -w * .35 : .05)];       // left, right
  if (mv === 'combo') hands = [at(.2, 1.55, .3), at(-.2, 1.55, .3)];
  if (kick && n === 0) hands[0] = at(.14, 1.65, .3 + .75 * kick);
  if (mv === 'throw') hands[1] = at(-.2, 1.65, .85);
  if (mv === 'core') hands[1] = at(-.35, 1.35, t < .3 ? .35 : .95);
  if (mv === 'tempest') hands = t < .7 ? [at(.3, 2.75, 0), at(-.3, 2.75, 0)] : [at(.3, 1.7, .8), at(-.2, 1.5, .9)];
  hands.forEach((h, i) => { const sh = at(i ? -.32 : .32, 1.72, 0); limb(sh, h, .15, INDIGO); push(...h, 0, .17, .17, .17, yaw, col(NSKIN)); });
  if (mv === 'core') drawOrb(hands[1], .2 + Math.min(t, .3) * 1.4, time);
  if (mv === 'tempest' && t < .7) { drawStar(at(0, 3.5, 0), .3 + t * 2, time * 22, WIND); drawOrb(at(0, 3.5, 0), .3 + t * .5, time); }
}
function drawClones(list, time) {
  for (const c of (list || []).slice(0, CLONES)) drawNinja({ ...c, grounded: Math.abs(c.vy) < 2, state: c.swing > 0 ? 'act' : 'idle', move: 'combo', t: .2 - c.swing, n: 0, hurtT: 0 }, time);
}
function drawNinjaPlayer(time) {
  const m = P.cm;
  drawNinja({ x: P.x, y: P.y, z: P.z, yaw: P.yaw, vx: P.vx, vz: P.vz, phase: P.phase, grounded: P.grounded || !!P.wall, hurtT: P.hurtT - .2,
    state: m ? 'act' : 'idle', move: m ? m.name === 'punch' ? 'combo' : m.name : '', t: m ? m.t : 0, n: m?.n }, time);
  drawClones(P.clones, time);
}

function drawCiv(v, time) {
  const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw), look = v.look || [1, 0];
  const part = (side, up, fwd, w, h, d, col, pitch = 0, m = 0) => push(v.x + side * cy + fwd * sy, v.y + up, v.z - side * sy + fwd * cy, m, w, h, d, v.yaw, col, pitch);
  const shirt = v.shirt || SHIRTS[look[0]] || SHIRTS[1], skin = v.skin || SKINS[look[1]] || SKINS[0];
  if (v.drive) {                                              // one of the street's cars, with him inside
    carShape((side, up, fwd, w, h, d, col, m) => part(side, up, fwd, w, h, d, col, 0, m), CAR_COLORS[v.drive.c ?? look[0]] || CAR_COLORS[0], false, true);
    return;
  }
  if (v.kick != null) return kickBody(v, shirt, skin, v.kick);
  if (v.sw != null) return switchBody(v, shirt, skin, v.sw);
  const speed = Math.hypot(v.vx || 0, v.vz || 0), run = speed > 8;
  let swing = v.grounded === false ? .5 : speed > .5 ? Math.sin(v.phase * 5) * (run ? .9 : .45) : 0;
  if (v.punch && !swing) swing = -.3;                          // standing still: a boxer's stance, left foot forward
  person(part, shirt, skin, swing, run, true, v.punch && (() => punchBody(v, shirt, skin, ...v.punch)));
}
// Each punch as the fist and elbow of the arm that throws it, [across, up, forward] (+across is their left),
// plus how far the shoulders turn and the knees dip: wound up, landed. It starts and ends on guard.
const GUARD = s => ({ f: [s * .16, 1.46, .34], e: [s * .34, 1.12, .12] });
const PUNCH_POSES = [
  { side: 1,  wind: { f: [.18, 1.48, .26],  e: [.36, 1.2, 0],     turn: .15, dip: 0 },   hit: { f: [.06, 1.52, .95],   e: [.18, 1.46, .55],  turn: -.35, dip: 0 } },     // jab: straight out
  { side: -1, wind: { f: [-.22, 1.46, .18], e: [-.42, 1.25, -.2], turn: -.35, dip: 0 },  hit: { f: [.1, 1.5, 1.05],    e: [-.1, 1.46, .62],  turn: .75, dip: .04 } },    // cross: rear hand, hips through
  { side: 1,  wind: { f: [.78, 1.48, .2],   e: [.68, 1.46, -.18], turn: .55, dip: .04 }, hit: { f: [-.28, 1.5, .55],   e: [.3, 1.48, .55],   turn: -.8, dip: .04 } },    // hook: elbow up, swung round
  { side: -1, wind: { f: [-.3, .82, .22],   e: [-.4, .95, -.18],  turn: -.4, dip: .22 }, hit: { f: [-.04, 1.98, .5],   e: [-.2, 1.5, .46],   turn: .5, dip: -.08 } },   // uppercut: from the knees, up under the chin
];
function punchBody(v, shirt, skin, n, t) {
  const p = PUNCH_POSES[n] || PUNCH_POSES[0], u = clamp(t / PUNCH_TIME, 0, 1);
  const guard = { ...GUARD(p.side), turn: 0, dip: 0 };
  const keys = [[0, guard], [.2, p.wind], [.42, p.hit], [.65, p.hit], [1, guard]];
  const i = keys.findIndex(k => k[0] >= u && k[0] > 0), [a, from] = keys[i - 1], [b, to] = keys[i], m = (u - a) / (b - a);
  const mix = (x, y) => x + (y - x) * m, at = key => from[key].map((x, j) => mix(x, to[key][j]));
  const turn = mix(from.turn, to.turn), dip = mix(from.dip, to.dip), ct = Math.cos(turn), st = Math.sin(turn);
  const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw);
  const world = (side, up, fwd) => [v.x + side * cy + fwd * sy, v.y + up - dip, v.z - side * sy + fwd * cy];
  const body = (up, w, h, d, col) => push(...world(0, up, 0), 0, w, h, d, v.yaw + turn, col);
  const limb = (a, b, thick, col) => {                         // a box from one point to another, in body space
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1;
    push(...world((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), 0, thick, thick, l, v.yaw + Math.atan2(d[0], d[2]), col, -Math.asin(d[1] / l));
  };
  body(1.12, .52, .74, .3, shirt); body(1.66, .32, .34, .32, skin);
  for (const side of [1, -1]) {
    const pose = side === p.side ? { f: at('f'), e: at('e') } : GUARD(side);
    const shoulder = [side * .32 * ct, 1.4, -side * .32 * st];
    // the guard hand rides with the shoulders; the punching one goes where the punch goes
    const ride = q => side === p.side ? q : [q[0] * ct + q[2] * st, q[1], q[2] * ct - q[0] * st];
    const e = ride(pose.e), f = ride(pose.f);
    limb(shoulder, e, .15, shirt); limb(e, f, .13, skin);
    push(...world(...f), 0, .2, .2, .2, v.yaw + turn, skin);
  }
}
// Muay thai middle kick with the rear (right) leg, in the same keyed manner as the punches. Points are [across, up, forward], +across their left.
// Each key: knee, foot, then the swinging rear hand's elbow and fist, then shoulders' turn, lean back, and hip height.
const MUAY_KEYS = [
  [0,   [-.15, .5, .08,  -.17, .1, -.05,   -.34, 1.12, .12,  -.16, 1.46, .34,   0, 0, 0]],
  [.24, [-.4, 1.0, .3,   -.62, .95, -.22,  -.4, 1.25, .0,   -.28, 1.62, .2,    -.5, -.06, .03]],
  [.42, [-.05, 1.02, .55, .3, 1.05, 1.08,  -.5, 1.22, -.25, -.42, 1.0, -.5,     1.0, .3, -.02]],
  [.66, [-.05, 1.0, .5,   .25, 1.02, 1.0,  -.48, 1.2, -.22, -.4, 1.05, -.45,    .9, .28, -.02]],
  [1,   [-.15, .5, .08,  -.17, .1, -.05,   -.34, 1.12, .12,  -.16, 1.46, .34,   0, 0, 0]],
];
// the joints and the torso of a CIVILIANBOI mid-kick; poses are given in body space [across, up, forward]
function civRig(v, shirt, skin, turn, lean, dip) {
  const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw), ct = Math.cos(turn), st = Math.sin(turn);
  const world = (side, up, fwd) => [v.x + side * cy + fwd * sy, v.y + up, v.z - side * sy + fwd * cy];
  const limb = (a, b, thick, col) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, m = world((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    push(...m, 0, thick, thick, l, v.yaw + Math.atan2(d[0], d[2]), col, -Math.asin(d[1] / l));
  };
  const shoe = (p, knee) => push(...world(p[0], p[1], p[2] + .08), 0, .2, .14, .34, p[1] < .2 ? v.yaw : v.yaw + Math.atan2(p[0] - knee[0], p[2] - knee[2]), [.12, .12, .14]);
  return {
    ct, st, world, limb,
    leg(side, knee, foot) { limb([side * .13, .9 + dip, 0], knee, .2, TROUSERS); limb(knee, foot, .19, TROUSERS); shoe(foot, knee); },
    torso() {
      const body = (up, w, h, d, col, yaw, back) => push(...world(0, up - dip * .5, -back), 0, w, h, d, yaw, col, -lean * .6);
      body(1.12, .52, .74, .3, shirt, v.yaw + turn * .8, lean * .12); body(1.66, .32, .34, .32, skin, v.yaw + turn * .6, lean * .22);
    },
    arm(side, e, f) {
      limb([side * .32 * ct, 1.4, -side * .32 * st], e, .15, shirt); limb(e, f, .13, skin); push(...world(f[0], f[1], f[2]), 0, .2, .2, .2, v.yaw + turn, skin);
    },
  };
}
function kickBody(v, shirt, skin, t) {
  const k = keyed(clamp(t / MUAY_TIME, 0, 1), MUAY_KEYS), pt = k.slice(0, 3), foot = k.slice(3, 6), turn = k[12], rig = civRig(v, shirt, skin, turn, k[13], k[14]), { ct, st } = rig;
  rig.leg(1, [.14, .5, 0], [.15, .06, 0]);                                                            // the standing leg, pivoting
  rig.leg(-1, pt, foot); rig.torso();
  rig.arm(-1, k.slice(6, 9), k.slice(9, 12));                                                          // the rear hand swings back for balance
  rig.arm(1, [.34 * ct + .12 * st, 1.12, .12 * ct - .34 * st], [.16 * ct + .34 * st, 1.46, .34 * ct - .16 * st]);   // the lead hand stays up
}
// Switch kick: a quick hop that swaps the feet, then the new rear (left) leg comes round. Each key:
// right knee, right foot, left knee, left foot, right elbow, right fist, left elbow, left fist, turn, lean back, hip height.
const GUARD_STANCE = [-.15, .5, -.1, -.17, .07, -.22,   .15, .5, .12, .17, .07, .22,   -.34, 1.12, .12, -.16, 1.46, .34,   .34, 1.12, .12, .16, 1.46, .34,   0, 0, 0];
const SWITCH_KEYS = [
  [0,   GUARD_STANCE],
  [.14, [-.14, .65, .12, -.14, .3, .05,   .14, .65, .1, .14, .28, .02,   -.34, 1.15, .1, -.16, 1.48, .3,   .34, 1.15, .1, .16, 1.48, .3,   -.2, 0, .12]],
  [.28, [-.15, .5, .12, -.17, .07, .22,   .15, .5, -.1, .17, .07, -.22,   -.34, 1.12, .12, -.16, 1.46, .34,   .34, 1.12, .12, .16, 1.46, .34,   .1, 0, -.05]],
  [.46, [-.15, .5, .05, -.15, .07, .02,   .4, 1.0, .3, .62, .95, -.22,   -.34, 1.12, .12, -.16, 1.46, .34,   .4, 1.25, 0, .28, 1.62, .2,   .5, -.06, .03]],
  [.62, [-.15, .5, .05, -.15, .07, .02,   .05, 1.02, .55, -.3, 1.05, 1.08,   -.34, 1.12, .12, -.16, 1.46, .34,   .5, 1.22, -.25, .42, 1.0, -.5,   -1.0, .3, -.02]],
  [.8,  [-.15, .5, .05, -.15, .07, .02,   .05, 1.0, .5, -.25, 1.02, 1.0,   -.34, 1.12, .12, -.16, 1.46, .34,   .48, 1.2, -.22, .4, 1.05, -.45,   -.9, .28, -.02]],
  [1,   GUARD_STANCE],
];
function switchBody(v, shirt, skin, t) {
  const k = keyed(clamp(t / SWITCH_TIME, 0, 1), SWITCH_KEYS), at = i => k.slice(i, i + 3), rig = civRig(v, shirt, skin, k[24], k[25], k[26]);
  rig.leg(-1, at(0), at(3)); rig.leg(1, at(6), at(9)); rig.torso();
  rig.arm(-1, at(12), at(15)); rig.arm(1, at(18), at(21));
}
const CAR_COLORS = [[.75,.1,.08],[.1,.3,.7],[.85,.85,.82],[.09,.09,.1],[.9,.65,.05],[.15,.45,.3],[.5,.52,.56]];
const SHIRTS = [[.8,.25,.2],[.2,.45,.8],[.9,.8,.3],[.3,.65,.4],[.75,.75,.78],[.55,.3,.65],[.9,.5,.2],[.15,.17,.22]];
const SKINS = [[.85,.65,.5],[.65,.45,.32],[.4,.27,.19],[.93,.75,.6]];
let lifeCount = 0;
const GLASS = [.08,.12,.18], TYRE = [.03,.03,.035], LAMP = [1,.93,.7], TAIL = [.9,.08,.05], TROUSERS = [.13,.15,.2];
function carShape(part, paint, wrecked, detail) {
  part(0, .8, 0, 2.1, .7, 4.4, paint);
  part(0, 1.43, -.3, 1.9, .6, 2.2, wrecked ? paint : GLASS);
  part(0, 1.76, -.3, 1.95, .1, 2.0, paint);
  if (!detail) return;
  part(0, .38, 1.45, 2.3, .72, .8, TYRE); part(0, .38, -1.45, 2.3, .72, .8, TYRE);
  if (!wrecked) { part(0, .85, 2.21, 1.7, .2, .06, LAMP, 3); part(0, .85, -2.21, 1.7, .2, .06, TAIL, 3); }
}
// a person standing up; punch = [arm side, how far out, how high]
function person(part, shirt, skin, swing, run, limbs, upper) {
  if (limbs) for (const side of [-.13, .13]) {
    const a = side < 0 ? swing : -swing;
    part(side, .75 - Math.cos(a) * .37, -Math.sin(a) * .37, .2, .75, .22, TROUSERS, a);
    if (upper) continue;
    const arm = run ? -2.7 + a * .3 : -a * .7;                // arms in the air when fleeing
    part(side * 2.6, 1.42 - Math.cos(arm) * .3, -Math.sin(arm) * .3, .13, .6, .14, shirt, arm);
  } else part(0, .37, 0, .4, .74, .24, TROUSERS);
  if (upper) return upper();
  part(0, 1.12, 0, .52, .74, .3, shirt);
  part(0, 1.66, 0, .32, .34, .32, skin);
}

// ───────────────────────── audio (synthesised) ─────────────────────────
let ac = null, noise = null, lastSfx = 0;
const KICKS = [8, 8, 10, 16], KICK_TIME = .22, CLONES = 2, CLONE_HP = 3, CLONE_LIFE = 14, CLONE_HIT = 4;
function drawWaves(time) {
  for (const w of waves) if (w.kind === 'beam') {
    const pitch = -Math.asin(clamp(w.v[1] / 62, -1, 1));
    push(...w.p, 3, .55, .55, 6, w.yaw, SUN, pitch); push(...w.p, 3, .25, .25, 7.5, w.yaw, [1, 1, .9], pitch);
  } else if (w.kind === 'shock') {
    const r = 2.6 + w.age * 7.5, sx = Math.cos(w.yaw), sz = -Math.sin(w.yaw), fx = Math.sin(w.yaw), fz = Math.cos(w.yaw);
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 22; i++) {     // rings of compressed air
      const a = i / 22 * 6.283, rad = r * (1 - ring * .24), back = ring * 3, side = Math.cos(a) * rad, up = Math.sin(a) * rad;
      const y = w.p[1] + up - fz * 0 - back * w.v[1] / 78;
      if (y > 0) push(w.p[0] + sx * side - fx * back, y, w.p[2] + sz * side - fz * back, 3, rad * .24, .3 - ring * .07, .3 - ring * .07, w.yaw, ring ? [.5, .72, .95] : [.92, .97, 1], 0, a + 1.5708);
    }
  }
  else if (w.kind === 'pulse') {
    const pitch = -Math.asin(clamp(w.v[1] / (Math.hypot(...w.v) || 1), -1, 1));
    push(...w.p, 3, .24, .24, 1.5, w.yaw, TECH, pitch); push(...w.p, 3, .1, .1, 2, w.yaw, GLINT, pitch);
  }
  else if (w.kind === 'shot' || w.kind === 'ric' || w.kind === 'pellet') {
    const pitch = -Math.asin(clamp(w.v[1] / (Math.hypot(...w.v) || 1), -1, 1)), c = w.kind === 'ric' ? [.4, 1, .9] : [1, .85, .35];
    push(...w.p, 3, .16, .16, w.kind === 'pellet' ? .6 : 1.8, w.yaw, c, pitch);
  }
  else if (w.kind === 'net') {
    const sx = Math.cos(w.yaw), sz = -Math.sin(w.yaw), spread = Math.min(2.4, .6 + (w.age || 0) * 8);
    for (let i = -3; i <= 3; i++) {
      const o = i / 3 * spread;
      push(w.p[0] + sx * o, w.p[1], w.p[2] + sz * o, 3, .09, spread * 2, .09, w.yaw, [.7, 1, .8]);
      push(w.p[0], w.p[1] + o, w.p[2], 3, spread * 2, .09, .09, w.yaw, [.7, 1, .8]);
    }
  }
  else if (w.kind === 'flash') push(...w.p, 3, .5, .5, .5, w.life * 20, [1, 1, .9], w.life * 14);
  else if (w.kind === 'ball') {
    const speed = Math.hypot(...w.v) || 1, d = w.v.map(v => v / speed), back = k => w.p.map((v, i) => v - d[i] * k);
    push(...w.p, 3, 2.6, 2.6, 2.6, time * 11, GLINT, time * 8); push(...w.p, 3, 3.4, .5, 3.4, time * 14, TECH); push(...w.p, 3, .5, 3.4, 3.4, time * 9, TECH);
    const tail = Math.min(26, (w.age || 0) * speed);
    for (let i = 0; i < 9; i++) { const k = tail * (i + .5) / 9, size = 2 * (1 - i / 10); push(...back(k), 3, size, size, size, i + time * 6, [.5 - i * .05, .95 - i * .06, 1], i * 2); }
  }
  else if (w.kind === 'arc') {                                // a pale crescent
    for (let i = -4; i <= 4; i++) {
      const a = i * .24, side = Math.sin(a) * 3.2, up = i * .22, back = (1 - Math.cos(a)) * 3.2;
      push(w.p[0] + Math.cos(w.yaw) * side - Math.sin(w.yaw) * back, w.p[1] + up, w.p[2] - Math.sin(w.yaw) * side - Math.cos(w.yaw) * back,
           3, .9, .16, .3, w.yaw + a, i % 2 ? [.75, .9, 1] : [1, 1, 1], 0, .27);
    }
  }
  else if (w.kind === 'kunai') {
    const pitch = -Math.asin(clamp(w.v[1] / (Math.hypot(...w.v) || 1), -1, 1));
    push(...w.p, 0, .12, .06, .7, w.yaw, [.7, .73, .8], pitch); push(...w.p, 3, .05, .05, 2.2, w.yaw, [.8, .9, 1], pitch);
  }
  else if (w.kind === 'tempest') { drawStar(w.p, 2.4, time * 24, WIND); drawOrb(w.p, .8, time); }
  else if (w.kind === 'burst') {
    const r = Math.min(9, 2 + (w.age || 0) * 22);
    drawOrb(w.p, r * .45, time);
    for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + .5) / 26, ring = Math.sqrt(1 - y * y), a = i * 2.39996 + time * 9; drawStar([w.p[0] + Math.sin(a) * ring * r, w.p[1] + y * r, w.p[2] + Math.cos(a) * ring * r], .7, a * 3, WIND); }
  }
  else if (w.kind === 'rock') push(...w.p, 0, 2.4, 2.1, 2.3, w.life * 9, [.4, .34, .3], w.life * 7);
  else if (w.kind === 'sickle') { if (foe !== 'hero') drawSickle(w.p, w.life * 22, 1.57, 1.8); }
  else for (const roll of [.75, -.75]) {          // a burning X in flight
    const pitch = -Math.asin(clamp(w.v[1] / 62, -1, 1));
    push(...w.p, 3, 4.6, .24, .35, w.yaw, EMBER, pitch, roll);
    push(...w.p, 3, 3.6, .1, .45, w.yaw, CORE, pitch, roll);
  }
}
function draw(kind, v, time, dt) {
  clock = time; fxDt = Math.min(dt || 0, 0.1);
  out = [];
  if (kind === 'slash') drawGal(v, time);
  else if (kind === 'cinder') drawKnight(v, time, v.x, v.y, v.z, FIRE);
  else if (kind === 'shoot') drawGunner({ ...v, gun: v.gun || 0, move: v.move || '', t: v.t || 0 }, time);
  else if (kind === 'halo') drawHalo(v, time);
  else if (kind === 'brute') drawBrute(v, time);
  else if (kind === 'ninja') drawNinja(v, time);
  else if (kind === 'civ') drawCiv(v, time);
  else if (kind === 'build') drawBuilder(v, time);
  else drawHeroAs(v, time);
  drawFlames();                                               // FIREBOI's fire lives in a shared list that is drawn after everyone
  return out;
}
// a flying effect, drawn the way ManeuverTest draws it: w = { kind, p, v, yaw, age, life }
const proj = (w, time) => { out = []; waves = [w]; drawWaves(time); waves = []; return out; };
const gear = (turrets, mines, dome, oc, time) => { out = []; drawGear(turrets, mines, dome, oc, time); return out; };
const pillar = (x, top, low, z, time) => { out = []; drawSunPillar(x, top, low, z, time); return out; };
const clones = (list, time) => { out = []; drawClones(list, time); return out; };
const car = (x, y, z, yaw, col) => { out = []; carShape((sx, sy, sz, w, h, d, c, m, pitch) => push(x + sx * Math.cos(yaw) + sz * Math.sin(yaw), y + sy, z - sx * Math.sin(yaw) + sz * Math.cos(yaw), m || 0, w, h, d, yaw, c, pitch || 0), col, false, 1); return out; };
const look = (y) => { cam.yaw = y; };
return { look, draw, proj, gear, pillar, clones, car };
})();
