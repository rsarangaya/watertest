// Underwater exploration: engine + game. Uses globals from shaders.js and world.js.
'use strict';

const SIM_DT = 1 / 120, CAUST_N = 256, SHADOW_N = 1024, SHADOW_R = 18;
const MAXP = 2500, SNOW_N = 900;
const VIEW_DIST = 60, NEAR_LOD = 9, SMALL_DIST = 28;
const MAX_PIXELS = 1.3e6, FPS_CAP = 60;   // wide / high-DPI screens are upscaled from this
const SUN = V3.norm([0.34, 0.82, 0.46]);
const $ = (id) => document.getElementById(id);
const canvas = $('c');
function fail(msg) { $('err').style.display = 'block'; $('err').textContent = msg; $('start').style.display = 'none'; }

// ---------------------------------------------------------------- ocean waves (shared CPU/GPU)
const WAVES = (() => {
  const R = mulberry(7), list = [];
  for (let i = 0; i < NWAVES - NSTORM; i++) {
    const len = 24 * Math.pow(0.74, i) + 0.25;
    const dir = 0.7 + (R() - 0.5) * (0.7 + i * 0.16);
    const k = 2 * Math.PI / len;
    const amp = len * 0.0042 * (0.75 + R() * 0.5) * (i < 2 ? 0.7 : 1);
    list.push({ x: Math.cos(dir), z: Math.sin(dir), k, amp, om: Math.sqrt(9.81 * k), ph: R() * 6.28, q: 0.65 });
  }
  // hurricane swells: long, tall and wind-driven; amplitude is scaled by the storm level (see waveAmp)
  (OHNO ? [[260, 0.62, 7], [170, 0.8, 4.5], [110, 0.5, 2.5]] : [[260, 0.62, 10.5], [170, 0.8, 6.8], [110, 0.5, 3.8]]).forEach(([len, dir, amp], i) => {
    const k = 2 * Math.PI / len;
    list.push({ x: Math.cos(dir), z: Math.sin(dir), k, amp, om: Math.sqrt(9.81 * k), ph: i * 2.1 + 0.7, q: 0.55, storm: true });
  });
  return list;
})();
// coarse seabed depth map (shared with the water shader) so hurricane troughs never dig through the bottom
const DM_N = OHNO ? 512 : 384, DM_MAX = 63.75, DEPTH_MAP = new Uint8Array(DM_N * DM_N);
for (let j = 0; j < DM_N; j++) for (let i = 0; i < DM_N; i++) {
  const d = -floorY(-WORLD + (i + 0.5) * 2 * WORLD / DM_N, -WORLD + (j + 0.5) * 2 * WORLD / DM_N);
  DEPTH_MAP[j * DM_N + i] = Math.round(Math.min(Math.max(d, 0), DM_MAX) / DM_MAX * 255);
}
function seaDepth(x, z) {
  const u = Math.min(Math.max((x + WORLD) / (2 * WORLD) * DM_N - 0.5, 0), DM_N - 1.001), v = Math.min(Math.max((z + WORLD) / (2 * WORLD) * DM_N - 0.5, 0), DM_N - 1.001);
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, o = j * DM_N + i;
  return (DEPTH_MAP[o] * (1 - fu) * (1 - fv) + DEPTH_MAP[o + 1] * fu * (1 - fv) + DEPTH_MAP[o + DM_N] * (1 - fu) * fv + DEPTH_MAP[o + DM_N + 1] * fu * fv) / 255 * DM_MAX;
}
// the tsunami (boss version): state lives in myths.js; this is the same profile the water shader draws
const TSU = { amp: 0, dx: 0, dz: -1, front: 0, w: 70, speed: 36, state: 'idle', t: 0, next: 40 };
// same profile as tsuProfile in the water shader: returns [height, forward shift]
function tsuProfile(s, depth) {
  const w = TSU.w, sm = (e0, e1, x) => { const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1); return t * t * (3 - 2 * t); };
  let hc = 0, hs = 0;
  for (let k = 0; k < 3; k++) {
    const u = s + (0.8 + k * 2.6) * w, sig = u > 0 ? 0.2 * w : 0.7 * w, a = 1 - 0.3 * k, p = Math.exp(-(u * u) / (sig * sig));
    hc += p * a; hs += p * Math.pow(a, 0.35);
  }
  const dd = (s - 1.3 * w) / (0.9 * w), draw = -0.2 * Math.exp(-dd * dd);
  const body = 0.28 * (1 - sm(-0.8 * w, 0.2 * w, s)) * sm(-11 * w, -7 * w, s);
  const S = TSU.amp * (1.5 + (0.55 - 1.5) * sm(2, 40, depth));
  const Q = 0.18 + (0.55 - 0.18) * sm(1, 10, depth) * (1 - sm(14, 45, depth));
  return [S * (hc + draw + body), Q * S * hs];
}
// the height of the tsunami surface above a world point (the crest is thrown forward, so find which base point lands here)
function tsunamiAt(x, z) {
  if (TSU.amp <= 0) return 0;
  const d = seaDepth(x, z), sw = x * TSU.dx + z * TSU.dz - TSU.front;
  let sb = sw;
  for (let i = 0; i < 4; i++) sb = sw - tsuProfile(sb, d)[1];
  return tsuProfile(sb, d)[0];
}
function troughFloor(h, depth) {
  const L = Math.max(depth * 0.75, 0.8), s = 0.4 * L;
  return h < -s ? -s - (L - s) * Math.tanh((-s - h) / (L - s)) : h;
}
const waveAmp = (w) => w.amp * (w.storm ? swell : seaAmp);
function seaHeight(x, z, t) {
  let bx = x, bz = z, h = 0;
  for (let it = 0; it < 3; it++) {            // invert the Gerstner horizontal displacement
    let dx = 0, dz = 0; h = 0;
    for (const w of WAVES) {
      const ph = (w.x * bx + w.z * bz) * w.k - w.om * t + w.ph;
      const ws = w.storm ? swell : seaAmp, c = Math.cos(ph) * w.q * w.amp;
      dx -= w.x * c * ws; dz -= w.z * c * ws; h += w.amp * ws * Math.sin(ph);
    }
    bx = x - dx; bz = z - dz;
  }
  const d = seaDepth(x, z);
  return troughFloor(h + (TSU.amp > 0 ? tsunamiAt(x, z) : 0), d);
}

// ---------------------------------------------------------------- matrices
const M4 = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s;
    }
    return o;
  },
  persp(fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2), o = new Float32Array(16);
    o[0] = t / asp; o[5] = t; o[10] = f / (n - f); o[11] = -1; o[14] = n * f / (n - f); return o;
  },
  ortho(l, r, b, t, n, f) {
    const o = new Float32Array(16);
    o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = 1 / (n - f);
    o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = n / (n - f); o[15] = 1; return o;
  },
  lookAt(e, c, up) {
    const z = V3.norm(V3.sub(e, c)), x = V3.norm(V3.cross(up, z)), y = V3.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -V3.dot(x, e), -V3.dot(y, e), -V3.dot(z, e), 1]);
  },
  inv(m) {
    const o = new Float32Array(16);
    const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    const det = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return o;
  },
};
function frustumPlanes(m) {
  const row = (i) => [m[i], m[4 + i], m[8 + i], m[12 + i]];
  const r0 = row(0), r1 = row(1), r2 = row(2), r3 = row(3);
  const comb = (a, b, s) => a.map((v, i) => v + s * b[i]);
  return [comb(r3, r0, 1), comb(r3, r0, -1), comb(r3, r1, 1), comb(r3, r1, -1), r2, comb(r3, r2, -1)]
    .map((p) => { const l = Math.hypot(p[0], p[1], p[2]); return p.map((v) => v / l); });
}
const sphereVisible = (planes, c, r) => planes.every((p) => p[0] * c[0] + p[1] * c[1] + p[2] * c[2] + p[3] > -r);

// ---------------------------------------------------------------- input
const keys = {}, pressed = {};
let locked = false, started = false, paused = false, dragging = false;
addEventListener('keydown', (e) => {
  if (RAWR && (!started || paused)) return;            // boss version: menus own the keyboard; nothing reaches the game
  if (RAWR && e.code === 'Escape') { openPause(); return; }
  if (RAWR && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) {      // debug hotkeys (same options as in Settings)
    if (e.code === 'Backquote' || e.key === '`') { SETTINGS.god = !SETTINGS.god; saveSettings(); toast('<span>' + (SETTINGS.god ? 'Invincible' : 'Mortal again') + '</span>', 1.5); return; }
    if (OHNO && (e.code === 'BracketRight' || e.key === ']')) { startTsunami(); return; }       // Oh No: send a tsunami now
    if (['Backslash', 'IntlBackslash', 'Slash'].includes(e.code) || e.key === '\\' || e.key === '/') { SETTINGS.weather = (SETTINGS.weather + 1) % WEATHERS.length; saveSettings(); toast('<span>Weather: ' + WEATHERS[SETTINGS.weather] + '</span>', 1.5); return; }
  }
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true; pressed[e.code] = true;
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function lockMouse() { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* drag-look still works */ } }
function look(dx, dy) {
  P.yaw -= dx * 0.0022;
  P.pitch = clamp(P.pitch - dy * 0.0022, -1.45, 1.45);
}
addEventListener('mousemove', (e) => { if (locked || dragging) look(e.movementX, e.movementY); });
canvas.addEventListener('mousedown', () => { dragging = true; if (!locked) lockMouse(); });
addEventListener('mouseup', () => { dragging = false; });
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (RAWR && !locked && started && !paused) openPause(); });
let ready = false;
if (!RAWR) $('start').addEventListener('click', () => startGame());   // the calm game keeps its click-to-dive card
// menu.js drives these
function startGame(save, mode) {
  if (!ready) return;
  if (save) applySave(save);
  if (mode === 'land') startLandFight();
  if (mode === 'fight') { startLandFight(); startFighter(); }
  started = true; paused = false; $('start').style.display = 'none';
  Sound.init(); Sound.ctx?.resume?.();
  lockMouse();
}
function openPause() {
  if (!RAWR || !started || paused) return;
  paused = true; mouseFire = false;
  for (const k in keys) keys[k] = false;
  Sound.ctx?.suspend?.();
  if (document.pointerLockElement) document.exitPointerLock();
  showMenu('pause');
}
function resumeGame() {
  paused = false; $('start').style.display = 'none';
  Sound.ctx?.resume?.();
  lockMouse();
}

// ---------------------------------------------------------------- procedural audio
const Sound = {
  ctx: null,
  init() {
    if (this.ctx || !window.AudioContext) return;
    this.ctx = new AudioContext();
    const n = this.ctx.sampleRate * 2, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.12; d[i] = last; }
    this.noise = b;
    this.play(0.05, 320, 0, true);
    // motor and hull rush, silent until the boat moves
    const c = this.ctx;
    this.motor = c.createOscillator(); this.motor.type = 'sawtooth'; this.motor.frequency.value = 45;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
    this.motorGain = c.createGain(); this.motorGain.gain.value = 0;
    this.motor.connect(lp).connect(this.motorGain).connect(c.destination); this.motor.start();
    const s = c.createBufferSource(); s.buffer = b; s.loop = true;
    this.rushGain = c.createGain(); this.rushGain.gain.value = 0;
    s.connect(this.rushGain).connect(c.destination); s.start();
  },
  boat(throttle, speed) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, d = Math.hypot(P.pos[0] - B.x, P.pos[1] - B.y, P.pos[2] - B.z), near = 1 / (1 + d * d * 0.02);
    this.motor.frequency.setTargetAtTime(42 + throttle * 50 + speed * 4, t, 0.15);
    this.motorGain.gain.setTargetAtTime(throttle > 0.05 ? (0.025 + throttle * 0.05) * near : 0, t, 0.15);
    this.rushGain.gain.setTargetAtTime(Math.min(speed / 10, 1) * 0.16 * near, t, 0.2);
  },
  play(vol, freq, dur, loop) {
    if (!this.ctx) return;
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = freq;
    s.connect(f).connect(g).connect(c.destination);
    g.gain.value = vol;
    s.start(0, Math.random());
    if (!loop) {
      g.gain.setValueAtTime(0.001, c.currentTime);
      g.gain.linearRampToValueAtTime(vol, c.currentTime + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      s.stop(c.currentTime + dur);
    }
  },
  tone(freq, vol, dur, delay = 0) {
    if (!this.ctx) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay;
    o.frequency.value = freq; o.connect(g).connect(c.destination);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t); o.stop(t + dur);
  },
};

// ---------------------------------------------------------------- diver & game state
const P = {
  pos: [0, -2.2, 3], vel: [0, 0, 0], yaw: 0.06, pitch: -0.18,
  aboard: false, air: 100, torch: false, found: 0, sonar: 0, breath: 1.5, exhaling: 0, bob: 0, blackout: 0, maxDepth: 0, wasUnder: true, siltT: 0, edge: false,
  dashT: 0, dashCool: 0, dashDir: [0, 0, 1], safe: 0, climbT: 0,
  st: { burn: 0, slow: 0, stun: 0, confuse: 0, blind: 0 },      // status effects from boss attacks (twists.js)
};
if (OHNO) { P.pos = [-20, CITY.h + 1.6, CITY.z1 - 6]; P.yaw = 0; P.pitch = -0.12; B.x = -22; B.z = -112; B.heading = 0.1; }   // start on the quay, the boat waits at the pier
// is a point inside a building, the ship or a crane leg (y range y0..y1)?
function solidBoxAt(x, z, y0, y1) {
  for (const b of W3D.boxes) if (x > b[0] && x < b[2] && z > b[1] && z < b[3] && y1 > b[4] && y0 < b[5]) return true;
  return false;
}
let W3D, relics, simTime = 0;
const particles = [], drops = [];
function bubble(p, size, vel) { if (particles.length < MAXP) particles.push({ p: [...p], v: vel || [0, 0.2, 0], s: size, life: 14, age: Math.random() * 10, kind: 0 }); }
function silt(p, n) {
  for (let i = 0; i < n && particles.length < MAXP; i++) particles.push({
    p: [p[0] + (Math.random() - 0.5) * 0.7, p[1] + Math.random() * 0.15, p[2] + (Math.random() - 0.5) * 0.7],
    v: [(Math.random() - 0.5) * 0.4, Math.random() * 0.25, (Math.random() - 0.5) * 0.4], s: 0.06 + Math.random() * 0.16, life: 3 + Math.random() * 3, age: 0, kind: 2,
  });
}
function splash(p, n) {
  for (let i = 0; i < n && particles.length < MAXP; i++) {
    const a = Math.random() * 6.28, s = Math.random() * 2;
    particles.push({ p: [p[0] + Math.cos(a) * 0.4, p[1] + 0.05, p[2] + Math.sin(a) * 0.4], v: [Math.cos(a) * s, 1 + Math.random() * 3.5, Math.sin(a) * s], s: 0.008 + Math.random() * 0.025, life: 2, age: 0, kind: 1 });
  }
}
function ripple(x, z, radius, kick) { if (drops.length < 48) drops.push([x, z, radius, kick]); }
function toast(html, secs = 4) { const m = $('msg'); m.innerHTML = html; m.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => { m.style.opacity = 0; }, secs * 1000); }

const forward = () => [Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), Math.cos(P.yaw) * Math.cos(P.pitch)];

function sonarAndTorch(dt) {
  if (bindHit('torch')) { P.torch = !P.torch; Sound.tone(500, 0.06, 0.08); }
  if (bindHit('sonar') && P.sonar <= 0) { P.sonar = 8; Sound.tone(1250, 0.16, 1.2); Sound.tone(1250, 0.04, 1.2, 0.5); }
  P.sonar -= dt;
}
// short burst of speed; while it lasts nothing can hit the diver
const DASH_TIME = 0.4, DASH_PUSH = 0.22, DASH_SPEED = 20, DASH_COOLDOWN = 1.1;
function updateDash(dt, wish, f) {
  P.dashT -= dt; P.dashCool -= dt;
  if (started && P.blackout <= 0 && (bindHit('dash') || (pressed.Mouse2 && !FFON)) && P.dashCool <= 0 && P.st.stun <= 0) {
    P.dashDir = V3.len(wish) > 0 ? V3.norm(wish) : f;
    P.dashT = DASH_TIME; P.dashCool = DASH_COOLDOWN;
    Sound.play(0.45, 900, 0.45);
  }
  if (P.dashT <= 0) return;
  if (P.dashT > DASH_TIME - DASH_PUSH) P.vel = V3.scl(P.dashDir, DASH_SPEED);
  for (let i = 0; i < 4; i++) bubble([P.pos[0] + P.dashDir[0] * 1.2 + (Math.random() - 0.5) * 1.4, P.pos[1] + P.dashDir[1] * 1.2 - 0.4 + (Math.random() - 0.5), P.pos[2] + P.dashDir[2] * 1.2 + (Math.random() - 0.5) * 1.4], 0.006 + Math.random() * 0.018);
}

// the height the diver's eyes rest at: the seabed or the quay, or the top of a building they have climbed onto
function groundEye(x, eyeY, z) {
  const fl = floorY(x, z);
  let g = fl + 0.45 + 1.1 * smooth(0, 1.2, fl);
  if (OHNO && (LANDMAP || sdCity(x, z) < 12)) for (const b of W3D.boxes) {
    if (x < b[0] || x > b[2] || z < b[1] || z > b[3] || eyeY < b[5] + 0.31) continue;
    g = Math.max(g, b[5] + 1.55);
  }
  return g;
}
function updatePlayer(dt) {
  if (!FFON) sonarAndTorch(dt);
  if (P.aboard) {                     // riding: the diver goes where the boat goes and the tank refills
    P.pos = boatPoint(0, 1.7, -1.8); P.vel = [0, 0, 0]; P.wasUnder = false;
    if (!anyBoss()) P.air = Math.min(100, P.air + dt * 25);
    if (P.air <= 0 && P.blackout <= 0) { P.blackout = 4; toast('<b class="warn">Overwhelmed!</b><br><span>The boat crew pulls you out.</span>', 4); }
    if (P.blackout > 0 && (P.blackout -= dt) <= 0) { P.air = 100; krCallOff(0, 0, ''); boardBoat(); }
    return;
  }
  const f = forward(), right = V3.norm(V3.cross(f, [0, 1, 0]));
  const kb = (a, alt) => (bindDown(a) || (alt && keys[alt]) ? 1 : 0);
  let wish = [0, 0, 0];
  if (started && P.blackout <= 0) {
    const flip = P.st.confuse > 0 ? -1 : 1;                                   // dizzy: left is right and forward is back
    const fb = (kb('forward', 'ArrowUp') - kb('back', 'ArrowDown')) * flip, lr = (kb('right', 'ArrowRight') - kb('left', 'ArrowLeft')) * flip;
    const ud = kb('up') - kb('down');
    wish = P.st.stun > 0 ? [0, 0, 0] : V3.add(V3.add(V3.scl(f, fb), V3.scl(right, lr * 0.7)), [0, ud * 0.8, 0]);
  }
  const sprint = bindDown('sprint');
  const wl = V3.len(wish);
  const surf = seaHeight(P.pos[0], P.pos[2], simTime);
  // on dry land (boss version) the diver walks, runs, jumps and climbs instead of swimming
  const grd = OHNO ? groundEye(P.pos[0], P.pos[1], P.pos[2]) : -1e9;
  const landMode = OHNO && P.blackout <= 0 && grd > surf + 0.9;      // any point over dry ground: walk, fall, jump, climb
  const atSurface = P.pos[1] > surf - 0.35;
  if (landMode && FFON) {
    P.vel = [0, 0, 0];                                                       // Boss Fights: the fighter's own movement (mt_sim.js) places the diver after this frame's physics
  } else if (landMode) {
    updateDash(dt, wish, f);
    const grounded = P.pos[1] <= grd + 0.12;
    const fh = V3.norm([f[0], 0, f[2]]), rh = V3.norm([right[0], 0, right[2]]);
    let tx = 0, tz = 0;
    if (started) {
      const fl2 = P.st.confuse > 0 ? -1 : 1, fb2 = (kb('forward', 'ArrowUp') - kb('back', 'ArrowDown')) * fl2, lr2 = (kb('right', 'ArrowRight') - kb('left', 'ArrowLeft')) * fl2;
      if (P.st.stun <= 0) { tx = fh[0] * fb2 + rh[0] * lr2; tz = fh[2] * fb2 + rh[2] * lr2; }
    }
    const tl = Math.hypot(tx, tz), speed = (sprint ? 15 : 7.5) * (P.st.slow > 0 ? 0.5 : 1), moving = tl > 0.01;
    if (P.dashT <= DASH_TIME - DASH_PUSH) {
      const kk = 1 - Math.exp(-(grounded ? 11 : 3) * dt);
      P.vel[0] += ((moving ? tx / tl * speed : 0) - P.vel[0]) * kk; P.vel[2] += ((moving ? tz / tl * speed : 0) - P.vel[2]) * kk;
    }
    P.bob += dt * (moving && grounded ? (sprint ? 10 : 6.5) : 0);
    if (P.climbT > 0) {                                                     // hands on a wall: climb while pressing into it or rising
      P.climbT -= dt;
      P.vel[1] += ((started && (wl > 0 || bindDown('up')) ? (sprint ? 22 : 14) : 0) - P.vel[1]) * (1 - Math.exp(-14 * dt));
    } else {
      P.vel[1] -= 26 * dt;
      if (grounded && started && bindHit('up')) P.vel[1] = 8;
    }
    P.vel[1] = Math.max(P.vel[1], -45);
    P.pos = V3.add(P.pos, V3.scl(P.vel, dt));
  } else {
    if (wl > 0) {
      const thrust = (sprint ? 6.0 : 3.1) * (0.82 + 0.18 * Math.sin(P.bob * 2.0)) * (P.st.slow > 0 ? 0.5 : 1);   // fin kicks pulse
      P.vel = V3.add(P.vel, V3.scl(wish, thrust / Math.max(wl, 1) * dt));
      P.bob += dt * (sprint ? 7 : 4.5);
    }
    // water drag (linear + quadratic) and near-neutral buoyancy that follows the breathing cycle
    updateDash(dt, wish, f);
    const sp0 = V3.len(P.vel);
    if (P.dashT <= DASH_TIME - DASH_PUSH) P.vel = V3.scl(P.vel, Math.exp(-(0.9 + 0.55 * sp0) * dt));
    P.vel[1] += (atSurface ? 0 : Math.sin(simTime * 1.35) * 0.05 + 0.015) * dt;
    // gentle swell surge in the shallows
    const surge = Math.exp(Math.min(P.pos[1], 0) / 5) * 0.25;
    P.vel[0] += Math.sin(simTime * 0.9) * surge * 0.7 * dt; P.vel[2] += Math.sin(simTime * 0.9) * surge * 0.6 * dt;
    P.pos = V3.add(P.pos, V3.scl(P.vel, dt));

    // surface: float with the head just above the waves unless diving
    const top = surf + 0.22;
    if (P.pos[1] > surf - 0.2 && !bindDown('down') && P.vel[1] > -0.35) {
      P.pos[1] = lerp(P.pos[1], top, 1 - Math.exp(-5 * dt)); P.vel[1] *= Math.exp(-6 * dt);
    }
  }
  const sp = V3.len(P.vel);
  if (!landMode)   P.pos[1] = Math.min(P.pos[1], surf + 0.32);

  // collisions: seabed, rocks, wreck
  const fy = groundEye(P.pos[0], Math.max(P.pos[1], P.pos[1] - P.vel[1] * dt), P.pos[2]);   // on land the eyes sit at standing height; roofs and ledges hold the diver too
  if (P.pos[1] < fy) {
    if (!landMode && (P.vel[1] < -0.25 || sp > 0.7) && P.siltT <= 0) { silt([P.pos[0], fy - 0.4, P.pos[2]], 8); P.siltT = 0.12; }
    P.pos[1] = fy; P.vel[1] = Math.max(0, P.vel[1]);
  } else if (!landMode && P.pos[1] < fy + 0.5 && sp > 1.1 && P.siltT <= 0) { silt([P.pos[0], fy - 0.4, P.pos[2]], 3); P.siltT = 0.1; }
  P.siltT -= dt;
  for (const c of W3D.colliders) {
    const dx = P.pos[0] - c.p[0], dy = P.pos[1] - c.p[1], dz = P.pos[2] - c.p[2], r = c.r + 0.28;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < r * r && d2 > 1e-6) {
      const d = Math.sqrt(d2), n = [dx / d, dy / d, dz / d];
      P.pos = V3.add(P.pos, V3.scl(n, r - d));
      const vn = V3.dot(P.vel, n); if (vn < 0) P.vel = V3.sub(P.vel, V3.scl(n, vn));
    }
  }
  if (OHNO && !FFON && (LANDMAP || sdCity(P.pos[0], P.pos[2]) < 12)) for (let pass = 0; pass < 2; pass++) for (const b of W3D.boxes) {     // two passes so corners settle         // buildings, cranes and the ship are solid
    if (P.pos[0] < b[0] - 0.55 || P.pos[0] > b[2] + 0.55 || P.pos[2] < b[1] - 0.55 || P.pos[2] > b[3] + 0.55 || P.pos[1] < b[4] - 0.6 || P.pos[1] > b[5] + 0.3) continue;
    const dl = P.pos[0] - (b[0] - 0.55), dr = (b[2] + 0.55) - P.pos[0], dn = P.pos[2] - (b[1] - 0.55), df = (b[3] + 0.55) - P.pos[2], mn = Math.min(dl, dr, dn, df);
    if (landMode && (wl > 0 || bindDown('up'))) P.climbT = 0.2;
    if (mn === dl) { P.pos[0] = b[0] - 0.55; P.vel[0] = Math.min(P.vel[0], 0); } else if (mn === dr) { P.pos[0] = b[2] + 0.55; P.vel[0] = Math.max(P.vel[0], 0); }
    else if (mn === dn) { P.pos[2] = b[1] - 0.55; P.vel[2] = Math.min(P.vel[2], 0); } else { P.pos[2] = b[3] + 0.55; P.vel[2] = Math.max(P.vel[2], 0); }
  }
  if (RAWR && anyBoss()) { pushFromBosses(); pushFromBosses(); }     // twice: overlapping parts settle
  const rr = Math.hypot(P.pos[0], P.pos[2]);
  if (rr > PLAY_R) { P.pos[0] *= PLAY_R / rr; P.pos[2] *= PLAY_R / rr; if (!P.edge) toast('<span>Strong current. You can’t swim further out.</span>', 2); P.edge = true; } else P.edge = false;

  // interaction with the surface
  const under = P.pos[1] < surf;
  const near = Math.abs(P.pos[1] - surf);
  if (under !== P.wasUnder) {
    const v = Math.abs(P.vel[1]) + sp * 0.3;
    ripple(P.pos[0], P.pos[2], 0.8, -0.03 - v * 0.03);
    splash([P.pos[0], surf, P.pos[2]], Math.floor(20 + v * 60));
    for (let i = 0; i < 25 + v * 40; i++) bubble([P.pos[0] + (Math.random() - 0.5), surf - Math.random() * 0.7, P.pos[2] + (Math.random() - 0.5)], 0.004 + Math.random() * 0.02);
    Sound.play(0.35, 1400, 0.6);
    P.wasUnder = under;
  }
  if (near < 0.9 && sp > 0.15 && Math.random() < dt * 14) ripple(P.pos[0] - f[0] * Math.random(), P.pos[2] - f[2] * Math.random(), 0.45, (Math.random() - 0.5) * 0.045 * Math.min(sp, 2));
  else if (near < 0.4 && Math.random() < dt * 3) ripple(P.pos[0], P.pos[2], 0.5, (Math.random() - 0.5) * 0.015);

  // breathing and air supply: gas use rises with ambient pressure
  const depth = Math.max(0, surf - P.pos[1]);
  P.maxDepth = Math.max(P.maxDepth, depth);
  if (under && depth > 0.3) {
    if (started && !hasTank()) P.air -= dt * 0.22 * (1 + Math.min(depth, 30) / 15) * (sprint && wl ? 1.6 : 1);
    P.breath -= dt;
    if (P.breath <= 0) { P.breath = sprint && wl ? 2.2 : 3.8; P.exhaling = 1.1; Sound.play(0.22, 700, 1.1); }
    if (P.exhaling > 0) {
      P.exhaling -= dt;
      // exhaust vents either side of the mouth, below the mask
      for (const side of [-1, 1]) if (Math.random() < dt * 55) {
        const m = [P.pos[0] + f[0] * 0.1 + right[0] * 0.3 * side + (Math.random() - 0.5) * 0.08, P.pos[1] - 0.3, P.pos[2] + f[2] * 0.1 + right[2] * 0.3 * side];
        bubble(m, 0.003 + Math.random() * Math.random() * 0.012, [P.vel[0] * 0.5, 0.15, P.vel[2] * 0.5]);
      }
    }
  } else if (P.air < 100 && P.pos[1] > surf - 0.1) {
    P.air = Math.min(100, P.air + dt * (LANDFIGHT ? 3 : 25));                       // on dry land in the Land game this is health: it comes back slowly
    if (P.air === 100 && !LANDFIGHT) toast('<span>Tank refilled</span>', 2);
  }
  if (P.air <= 0 && P.blackout <= 0) { P.air = 0; P.blackout = 4; toast(LANDFIGHT ? '<b class="warn">Knocked out!</b><br><span>You come to back on the street.</span>' : '<b class="warn">Out of air!</b><br><span>The boat crew pulls you up.</span>', 4); }
  if (P.blackout > 0) {
    P.blackout -= dt;
    if (P.blackout <= 0) { P.air = 100; if (LANDFIGHT) { P.pos = landSpawn(); P.vel = [0, 0, 0]; P.safe = 3; } else boardBoat(); }
  }

  // relic pickup
  for (const r of relics) {
    if (r.got || r.locked || V3.len(V3.sub(r.p, P.pos)) >= 1.4) continue;
    r.got = true; P.found++;
    [660, 880, 1320].forEach((fq, i) => Sound.tone(fq, 0.12, 0.7, i * 0.12));
    toast(P.found === relics.length
      ? `<b class="gold">All ${relics.length} relics recovered!</b><br><span>Deepest point ${P.maxDepth.toFixed(1)} m. Free dive as long as you like.</span>`
      : `<b class="gold">Relic recovered</b><br><span>${r.name} · ${P.found} of ${relics.length}</span>`, 5);
  }
}

// ---------------------------------------------------------------- wildlife
const schools = [], animals = [];
function initWildlife() {
  const R = mulberry(55);
  const defs = [
    [8, 24, 3.5, 70, 'reefFish', [1.0, 0.55, 0.08], 0.2], [-6, 14, 2.5, 50, 'reefFish', [0.15, 0.35, 1.0], 0.22],
    [3, 8, 2.0, 40, 'reefFish', [1.0, 0.85, 0.1], 0.18], [2, 28, 4.5, 110, 'fish', [0.8, 0.85, 0.9], 0.24],
    [32, -45, 8, 130, 'fish', [0.75, 0.8, 0.85], 0.3], [26, -40, 3, 35, 'reefFish', [0.9, 0.2, 0.15], 0.3],
    [-55, 14, 6, 80, 'fish', [0.9, 0.7, 0.3], 0.3], [58, -10, 12, 150, 'fish', [0.55, 0.7, 0.9], 0.38],
    [-30, -55, 4, 60, 'reefFish', [0.4, 0.9, 0.7], 0.24], [-12, -10, 3, 90, 'fish', [0.8, 0.85, 0.85], 0.22],
    [-140, 40, 6, 110, 'fish', [0.8, 0.85, 0.9], 0.3], [120, -90, 5, 80, 'reefFish', [1.0, 0.6, 0.2], 0.25],
    [10, ABYSS.z - 58, 7, 90, 'fish', [0.45, 0.6, 0.75], 0.34], [-60, -160, 5, 90, 'reefFish', [0.5, 0.3, 1.0], 0.25],
  ];
  for (const [x, z, h, n, mesh, tint, size] of defs) {
    const s = { home: [x, Math.min(floorY(x, z) + h, -1.8), z], mesh, tint, list: [], ph: R() * 9 };
    for (let i = 0; i < Math.round(n * 0.7); i++) s.list.push({ p: [x + (R() - 0.5) * 5, s.home[1] + (R() - 0.5) * 2, z + (R() - 0.5) * 5], v: [R() - 0.5, 0, R() - 0.5], s: size * (0.75 + R() * 0.5), ph: R() * 6.28 });
    schools.push(s);
  }
  const path = (mesh, cx, cz, rx, rz, y, speed, scale, anim, ph) => animals.push({ mesh, cx, cz, rx, rz, y, speed, scale, anim, tint: [1, 1, 1], ph });
  path('manta', 55, 5, 14, 40, -13, 0.05, 2.4, ANIM.WING, 0);
  path('manta', 8, -20, 30, 22, -5.5, 0.045, 1.8, ANIM.WING, 2);
  path('turtle', 2, 20, 16, 12, -3.6, 0.045, 1.1, ANIM.WING, 1);
  path('turtle', -35, -45, 18, 14, -9, 0.04, 1.4, ANIM.WING, 4);
  path('shark', 32, -45, 22, 17, -12, 0.085, 2.7, ANIM.FISH, 0);
  path('shark', 66, 20, 12, 46, -20, 0.05, 3.4, ANIM.FISH, 3);
  path('manta', -130, 70, 40, 30, -10, 0.025, 3.0, ANIM.WING, 5);
  path('shark', 0, ABYSS.z - 50, 45, 18, -30, 0.045, 4.2, ANIM.FISH, 2);
  for (let i = 0; i < 22; i++) animals.push({ jelly: true, cx: (R() - 0.5) * 70, cz: ABYSS.z - 40 + R() * 60, y: -20 - R() * 35, scale: 0.4 + R() * 0.9, ph: R() * 9, tint: [0.4, 1.0, 0.8] });
  for (let i = 0; i < 26; i++) animals.push({ jelly: true, cx: (i < 14 ? 78 : -45) + (R() - 0.5) * 30, cz: (i < 14 ? 20 : -20) + (R() - 0.5) * 40, y: -4 - R() * (i < 14 ? 18 : 3), scale: 0.3 + R() * 0.5, ph: R() * 9, tint: [R() < 0.5 ? 0.7 : 1, 0.55, 1] });
  initMoreWildlife();
  initLife();
}
function updateWildlife(dt) {
  updateMoreWildlife(dt);
  updateLife(dt);
  for (const s of schools) {
    if (Math.hypot(s.home[0] - P.pos[0], s.home[2] - P.pos[2]) > VIEW_DIST + 20) continue;   // out of sight: not simulated
    const t = simTime * 0.12 + s.ph;
    const c = [s.home[0] + Math.sin(t) * 6 + Math.sin(t * 2.3) * 2, s.home[1] + Math.sin(t * 1.7) * 1.2, s.home[2] + Math.cos(t * 0.8) * 6];
    const L = s.list;
    for (let i = 0; i < L.length; i++) {
      const f = L[i];
      // cohesion + a slow swirl around the school centre
      let ax = (c[0] - f.p[0]) * 0.35 - (f.p[2] - c[2]) * 0.22, ay = (c[1] - f.p[1]) * 0.55, az = (c[2] - f.p[2]) * 0.35 + (f.p[0] - c[0]) * 0.22;
      for (let n = 1; n <= 7; n++) {          // separation + alignment with a few schoolmates
        const o = L[(i + n * 11 + 1) % L.length];
        const dx = f.p[0] - o.p[0], dy = f.p[1] - o.p[1], dz = f.p[2] - o.p[2], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 0.35 && d2 > 1e-5) { const k = 0.35 / d2; ax += dx * k; ay += dy * k; az += dz * k; }
        ax += (o.v[0] - f.v[0]) * 0.08; ay += (o.v[1] - f.v[1]) * 0.08; az += (o.v[2] - f.v[2]) * 0.08;
      }
      const px = f.p[0] - P.pos[0], py = f.p[1] - P.pos[1], pz = f.p[2] - P.pos[2], pd = px * px + py * py + pz * pz;
      if (pd < 7) { const k = (7 - pd) * 1.6 / (Math.sqrt(pd) + 0.2); ax += px * k; ay += py * k * 0.6; az += pz * k; }
      const fl = floorY(f.p[0], f.p[2]) + 0.6;
      if (f.p[1] < fl) ay += (fl - f.p[1]) * 8;
      if (f.p[1] > -1) ay -= (f.p[1] + 1) * 8;
      f.v[0] += ax * dt; f.v[1] += (ay - f.v[1] * 0.8) * dt; f.v[2] += az * dt;
      const sp = V3.len(f.v), target = clamp(sp, 0.5, pd < 7 ? 3.5 : 1.6);
      if (sp > 1e-4) { const k = target / sp; f.v[0] *= k; f.v[1] *= k; f.v[2] *= k; }
      f.p[0] += f.v[0] * dt; f.p[1] += f.v[1] * dt; f.p[2] += f.v[2] * dt;
    }
  }
}

// ---------------------------------------------------------------- particles
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const q = particles[i];
    q.age += dt; q.life -= dt;
    if (q.kind === 0) {                       // bubble: rises faster when bigger, wobbles, expands, pops
      const vt = clamp(0.14 + q.s * 14, 0.14, 0.5), a = 1 - Math.exp(-2.5 * dt);
      q.v[0] += (Math.sin(q.age * 8 + q.s * 900) * vt * 0.5 - q.v[0]) * a;
      q.v[2] += (Math.cos(q.age * 6.7 + q.s * 700) * vt * 0.5 - q.v[2]) * a;
      q.v[1] += (vt - q.v[1]) * a;
      q.s *= 1 + q.v[1] * dt * 0.025;
      q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt;
      if (q.p[1] > -0.4 && q.p[1] > seaHeight(q.p[0], q.p[2], simTime) - q.s) {
        if (Math.random() < 0.3) ripple(q.p[0], q.p[2], 0.25, 0.004 + q.s * 0.35);
        q.life = 0;
      }
    } else if (q.kind === 1) {                // spray
      q.v[1] -= 9.81 * dt;
      q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt;
      if (q.v[1] < 0 && q.p[1] < seaHeight(q.p[0], q.p[2], simTime)) { if (Math.random() < 0.25) ripple(q.p[0], q.p[2], 0.2, -0.006); q.life = 0; }
    } else {                                  // silt settles slowly
      const d = Math.exp(-1.6 * dt);
      q.v[0] *= d; q.v[1] = q.v[1] * d - 0.03 * dt; q.v[2] *= d;
      q.p[0] += q.v[0] * dt; q.p[1] += q.v[1] * dt; q.p[2] += q.v[2] * dt;
      q.s += dt * 0.05;
    }
    if (q.life <= 0) { particles[i] = particles[particles.length - 1]; particles.pop(); }
  }
}

// ---------------------------------------------------------------- HUD
function updateHUD(surf) {
  $('depth').textContent = Math.max(0, surf - P.pos[1]).toFixed(1);
  $('airFill').style.width = P.air + '%';
  $('airFill').className = P.air < 25 ? 'low' : '';
  $('airLbl').textContent = LANDFIGHT ? 'HEALTH' : hasTank() ? 'OXYGEN TANK' : 'AIR';
  $('airTxt').textContent = Math.round(P.air) + '%';
  $('dashTxt').textContent = P.dashCool > 0 ? '\u2026' : 'ready';
  $('relics').textContent = `${P.found} / ${relics.length}`;
  const hd = ((-P.yaw * 180 / Math.PI) % 360 + 360) % 360;
  $('heading').textContent = `${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(hd / 45) % 8]} ${Math.round(hd) % 360}°`;
  // sonar marker on the nearest unrecovered relic
  let best = null, bd = 1e9;
  for (const r of relics) if (!r.got && !r.locked) { const d = V3.len(V3.sub(r.p, P.pos)); if (d < bd) { bd = d; best = r; } }
  placeMark($('mark'), best && best.p, best && P.sonar > 0, '\u25c7');
}
function placeMark(mark, target, show, label) {
  if (show) {
    const f = forward(), right = V3.norm(V3.cross(f, [0, 1, 0])), up = V3.cross(right, f);
    const to = V3.sub(target, P.pos);
    const x = V3.dot(to, right), y = V3.dot(to, up), z = V3.dot(to, f);
    const th = Math.tan(70 * Math.PI / 360), asp = canvas.clientWidth / canvas.clientHeight;
    let nx = x / (Math.max(z, 0.01) * th * asp), ny = y / (Math.max(z, 0.01) * th);
    if (z <= 0 || Math.abs(nx) > 0.9 || Math.abs(ny) > 0.85) {      // off screen: pin to the edge
      const l = Math.max(Math.abs(x), Math.abs(y), 1e-3);
      nx = (x >= 0 || Math.abs(x) > 0.01 ? x / l : 1) * 0.9; ny = y / l * 0.85;
    }
    mark.style.display = 'block';
    mark.style.left = (nx * 0.5 + 0.5) * 100 + '%'; mark.style.top = (0.5 - ny * 0.5) * 100 + '%';
    mark.style.opacity = Math.min(1, P.sonar / 2);
    mark.textContent = `${label} ${V3.len(to).toFixed(0)} m`;
  } else mark.style.display = 'none';
}
function updateExtras() {
  updateLegendMarks();
  const far = (c) => RAWR && P.sonar > 0 && !anyBoss() && Math.hypot(P.pos[0] - c.x, P.pos[2] - c.z) > 40;
  placeMark($('mark4'), [STRAIT.x, 2, STRAIT.z], far(STRAIT) && SC.state === 'waiting', '\u25bc strait');
  placeMark($('mark5'), [ISLE.x, 2, ISLE.z], far(ISLE) && ASP.state === 'asleep', '\u25bc isle');
  placeMark($('mark6'), [ISLAND.x, 6, ISLAND.z], P.sonar > 0 && Math.hypot(P.pos[0] - ISLAND.x, P.pos[2] - ISLAND.z) > 45, '▼ island');
  placeMark($('mark3'), [TRENCH.x, -20, TRENCH.z], P.sonar > 0 && KR.state === 'roam' && Math.hypot(P.pos[0] - TRENCH.x, P.pos[2] - TRENCH.z) > 40, '\u25bc trench');
  placeMark($('mark2'), [ABYSS.x, -60, ABYSS.z], P.sonar > 0 && CT.state === 'dormant' && Math.hypot(P.pos[0] - ABYSS.x, P.pos[2] - ABYSS.z) > 30, '\u25bc abyss');
  $('fade').style.opacity = P.blackout > 0 ? Math.min(1, (4 - P.blackout) / 1.2) : 0;
}

// ---------------------------------------------------------------- GPU selection
async function getGPU() {
  if (!navigator.gpu) throw new Error('WebGPU is not available.\nUse a recent Chrome or Edge with "Use graphics acceleration when available" turned on.');
  // Ask for the discrete GPU. Chrome on Windows currently ignores this hint (crbug 369219127),
  // so play.cmd and the Windows Graphics setting are the reliable ways to pick the card.
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance', forceFallbackAdapter: false });
  if (!adapter) throw new Error('No GPU adapter. Enable hardware acceleration in the browser settings and restart it.');
  const info = adapter.info || {};
  // Never run on a software (CPU) renderer.
  if (info.isFallbackAdapter || adapter.isFallbackAdapter) throw new Error('The browser only offers a software (CPU) renderer.\nTurn on hardware acceleration (chrome://settings/system) and restart the browser.');
  const name = (info.description || `${info.vendor || 'GPU'} ${info.architecture || ''}`).trim();
  const integrated = /intel/i.test(`${info.vendor} ${info.description}`);
  $('gpu').textContent = 'GPU: ' + name;
  $('gpuNote').innerHTML = integrated
    ? `Running on <b>${name}</b> (integrated graphics). For the faster card, start the game with <b>play.cmd</b>, or add Chrome under Windows Settings → System → Display → Graphics and set it to High performance.`
    : `Hardware accelerated on <b>${name}</b>`;
  return { device: await adapter.requestDevice(), integrated };
}

// ---------------------------------------------------------------- renderer
async function main() {
  const { device, integrated } = await getGPU();
  device.addEventListener('uncapturederror', (e) => { console.error(e.error.message); fail('GPU error: ' + e.error.message); });
  device.lost.then((i) => fail('GPU device lost: ' + i.message));
  const ctx = canvas.getContext('webgpu');
  const format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: 'opaque' });

  const U = GPUBufferUsage, T = GPUTextureUsage, VF = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, C = GPUShaderStage.COMPUTE;
  const buf = (size, usage, data) => {
    const b = device.createBuffer({ size: Math.ceil(size / 4) * 4, usage: usage | U.COPY_DST });
    if (data) device.queue.writeBuffer(b, 0, data);
    return b;
  };

  // ---- world geometry
  W3D = buildWorld();
  relics = W3D.relics;
  if (!LANDMAP) initWildlife();                          // no fish on dry land
  initMyths();
  initTraffic();
  if (LANDMAP) landDisableSea();
  const gpuMesh = {};
  const upload = (name, m) => {
    const { v, i } = m.pack();
    return (gpuMesh[name] = { vb: buf(v.byteLength, U.VERTEX, v), ib: buf(i.byteLength, U.INDEX, i), n: i.length });
  };
  for (const [name, m] of Object.entries(W3D.meshes)) upload(name, m);
  // seabed tiles are built the first time they come into view, and dropped again once far behind
  let tiles = [];
  let terrView = VIEW_DIST;                  // how far the seabed is drawn: further when the camera is high above the water
  const trimTiles = (eye) => {
    if (tiles.length <= (OHNO ? 4000 + SETTINGS.view * 12 : 700)) return;
    tiles = tiles.filter((name) => {
      const [cx, cz] = name.slice(7).replace('_far', '').split(',').map(Number);
      if (Math.hypot(cx + CHUNK / 2 - eye[0], cz + CHUNK / 2 - eye[2]) < (OHNO ? 140 + terrView : 120)) return true;
      gpuMesh[name].vb.destroy(); gpuMesh[name].ib.destroy(); delete gpuMesh[name];
      return false;
    });
  };
  let tileBudget = 0;
  const meshFor = (name) => {
    if (gpuMesh[name]) return gpuMesh[name];
    if (tileBudget-- <= 0) return null;                  // not built yet: skipped this frame, drawn once it is
    const [cx, cz] = name.slice(7).replace('_far', '').split(',').map(Number);
    tiles.push(name);
    return upload(name, terrainMesh(cx, cz, name.endsWith('_far') ? 6 : 20));
  };
  // static instances grouped into (chunk, mesh) batches for culling
  const groups = new Map();
  for (const s of W3D.statics) {
    const key = s.chunk + '|' + s.mesh;
    if (!groups.has(key)) groups.set(key, { chunk: s.chunk, mesh: s.mesh, items: [] });
    groups.get(key).items.push(s.data);
  }
  const staticData = new Float32Array(W3D.statics.length * 16);
  const chunks = new Map();
  const SMALL = ['grass', 'anemone', 'star', 'sponge', 'brain', 'fan', 'branch0', 'branch1'];
  let off = 0;
  const idxOf = new Map();                  // static instance -> slot, so a fallen building can be hidden
  for (const g of groups.values()) {
    const first = off;
    if (!chunks.has(g.chunk)) {
      const [i, j] = g.chunk.split(',').map(Number);
      const wreck = g.chunk === 'wreck', big = W3D.bigChunks[g.chunk];
      const cx = wreck ? W3D.wreckPos[0] : (i + 0.5) * CHUNK, cz = wreck ? W3D.wreckPos[2] : (j + 0.5) * CHUNK;
      chunks.set(g.chunk, big ? { ...big, view: 2500, batches: [] } : { c: [cx, floorY(cx, cz) + 4, cz], half: wreck ? 14 : CHUNK / 2, r: wreck ? 18 : 20, batches: [] });
    }
    for (const d of g.items) { staticData.set(d, off * 16); idxOf.set(d, off); off++; }
    chunks.get(g.chunk).batches.push({ mesh: g.mesh, first, count: g.items.length, small: SMALL.includes(g.mesh) || g.mesh === 'grass', casts: g.mesh !== 'grass' && !g.mesh.startsWith('terrain'),
      far: gpuMesh[g.mesh + '_far'] || g.mesh.startsWith('terrain') ? g.mesh + '_far' : g.mesh, ground: g.mesh.startsWith('terrain') });
  }
  const staticBuf = buf(staticData.byteLength, U.VERTEX, staticData);
  const hiddenInst = new Float32Array(16);
  cityHide = (b) => device.queue.writeBuffer(staticBuf, idxOf.get(b.inst) * 64, hiddenInst);
  const MAXDYN = 2800;
  const dynData = new Float32Array(MAXDYN * 16);
  const dynBuf = buf(dynData.byteLength, U.VERTEX);
  const wakeBuf = buf(wakeData.byteLength, U.VERTEX);
  const partData = new Float32Array(MAXP * 8);
  const partBuf = buf(partData.byteLength, U.VERTEX);

  // ---- polar ocean grid and caustic grid
  const NEAR_RINGS = 100, RINGS = NEAR_RINGS + (OHNO ? 90 : 0), SEGS = 192;       // the last 90 rings run on to 3.5 km so the sea reaches the horizon
  const ocean = (() => {
    const v = new Float32Array((RINGS + 1) * (SEGS + 1) * 3), idx = new Uint32Array(RINGS * SEGS * 6);
    let k = 0;
    for (let j = 0; j <= RINGS; j++) {
      const t = Math.min(j, NEAR_RINGS) / NEAR_RINGS, n = Math.max(0, j - NEAR_RINGS), r = 6 * t * t + 2 * t + 392 * Math.pow(t, 3.4) + 13.5 * n + 0.23 * n * n;
      for (let i = 0; i <= SEGS; i++) { const a = i / SEGS * Math.PI * 2; v.set([Math.cos(a), Math.sin(a), r], k); k += 3; }
    }
    k = 0;
    for (let j = 0; j < RINGS; j++) for (let i = 0; i < SEGS; i++) {
      const a = j * (SEGS + 1) + i, b = a + SEGS + 1;
      idx.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6;
    }
    return { vb: buf(v.byteLength, U.VERTEX, v), ib: buf(idx.byteLength, U.INDEX, idx), n: idx.length };
  })();
  const caustIdx = (() => {
    const G = 128, idx = new Uint32Array(G * G * 6);
    let k = 0;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const a = j * (G + 1) + i;
      idx.set([a, a + G + 1, a + 1, a + 1, a + G + 1, a + G + 2], k); k += 6;
    }
    return { ib: buf(idx.byteLength, U.INDEX, idx), n: idx.length };
  })();

  // ---- fixed textures / samplers / uniforms
  const tex = (size, fmt, usage) => device.createTexture({ size, format: fmt, usage });
  const simTex = [0, 1].map(() => tex([SIM_N, SIM_N], 'rgba16float', T.STORAGE_BINDING | T.TEXTURE_BINDING));
  const caustTex = tex([CAUST_N, CAUST_N], 'r16float', T.RENDER_ATTACHMENT | T.TEXTURE_BINDING);
  const shadowTex = tex([SHADOW_N, SHADOW_N], 'depth32float', T.RENDER_ATTACHMENT | T.TEXTURE_BINDING);
  const noiseTex = noiseTexture(device);
  const seabedTex = tex([DM_N, DM_N], 'r8unorm', T.TEXTURE_BINDING | T.COPY_DST);
  device.queue.writeTexture({ texture: seabedTex }, DEPTH_MAP, { bytesPerRow: DM_N }, [DM_N, DM_N]);
  const linSamp = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  const repSamp = device.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat' });
  const shSamp = device.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });
  const FRAME_FLOATS = 68 + NWAVES * 8 + 8;
  const frameData = new Float32Array(FRAME_FLOATS);
  const frameBuf = buf(FRAME_FLOATS * 4, U.UNIFORM);
  let lastSeaAmp = 1;
  WAVES.forEach((w, i) => {
    frameData.set([w.x, w.z, w.k, waveAmp(w)], 68 + i * 4);
    frameData.set([w.om, w.ph, w.q, 0], 68 + NWAVES * 4 + i * 4);
  });
  const SIM_SLOT = 1024, SIM_BYTES = 16 + 48 * 16;
  const simUBO = buf(SIM_SLOT * 3, U.UNIFORM);

  // ---- layouts
  const L = (entries) => device.createBindGroupLayout({ entries });
  const g0Layout = L([
    { binding: 0, visibility: VF, buffer: {} },
    { binding: 1, visibility: VF, texture: {} },
    { binding: 2, visibility: VF, texture: { sampleType: 'depth' } },
    { binding: 3, visibility: VF, sampler: {} },
    { binding: 4, visibility: VF, sampler: { type: 'comparison' } },
    { binding: 5, visibility: VF, texture: {} },
    { binding: 6, visibility: VF, texture: {} },
    { binding: 7, visibility: VF, sampler: {} },
    { binding: 8, visibility: VF, texture: {} },
  ]);
  const frameLayout = L([{ binding: 0, visibility: VF, buffer: {} }]);
  const waterG1 = L([{ binding: 0, visibility: VF, texture: {} }, { binding: 1, visibility: VF, texture: { sampleType: 'depth' } }]);
  const volG1 = L([{ binding: 0, visibility: VF, texture: { sampleType: 'depth' } }]);
  const postLayout = L([
    { binding: 0, visibility: VF, buffer: {} }, { binding: 1, visibility: VF, texture: {} },
    { binding: 2, visibility: VF, texture: {} }, { binding: 3, visibility: VF, sampler: {} },
  ]);
  const simLayout = L([
    { binding: 0, visibility: C, texture: {} },
    { binding: 1, visibility: C, storageTexture: { access: 'write-only', format: 'rgba16float' } },
    { binding: 2, visibility: C, buffer: { hasDynamicOffset: true } },
  ]);
  const PL = (...l) => device.createPipelineLayout({ bindGroupLayouts: l });
  const mod = (code, label) => {
    const m = device.createShaderModule({ code, label });
    m.getCompilationInfo().then((info) => {
      for (const msg of info.messages) if (msg.type === 'error') { console.error(label, msg.lineNum, msg.message); fail(`Shader ${label}:${msg.lineNum}: ${msg.message}`); }
    });
    return m;
  };
  const sceneMod = mod(WGSL_SCENE, 'scene'), waterMod = mod(WGSL_WATER, 'water'), partMod = mod(WGSL_PART, 'particles');
  const caustMod = mod(WGSL_CAUSTICS, 'caustics'), volMod = mod(WGSL_VOL, 'volumetric'), postMod = mod(WGSL_POST, 'post'), simMod = mod(WGSL_SIM, 'sim');
  const HDR = 'rgba16float';
  const meshBuffers = [
    { arrayStride: 40, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'float32x3' }, { shaderLocation: 2, offset: 24, format: 'float32x4' }] },
    { arrayStride: 64, stepMode: 'instance', attributes: [0, 1, 2, 3].map((i) => ({ shaderLocation: 3 + i, offset: i * 16, format: 'float32x4' })) },
  ];
  const depth = (write, cmp = 'less') => ({ format: 'depth32float', depthWriteEnabled: write, depthCompare: cmp });
  const premult = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } };
  const additive = { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } };
  const RP = (d) => device.createRenderPipelineAsync(d);
  const partVB = [{ arrayStride: 32, stepMode: 'instance', attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x4' }, { shaderLocation: 1, offset: 16, format: 'float32x4' }] }];

  const wakeVB = [{ arrayStride: WAKE_FLOATS * 4, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }, { shaderLocation: 1, offset: 8, format: 'float32x4' }] }];
  const [wakePipe, scenePipe, skyPipe, shadowPipe, waterPipe, partPipe, snowPipe, caustPipe, volPipe, postPipe, simPipe] = await Promise.all([
    RP({ layout: PL(g0Layout), vertex: { module: waterMod, entryPoint: 'vsWake', buffers: wakeVB }, fragment: { module: waterMod, entryPoint: 'fsWake', targets: [{ format: HDR, blend: premult }] }, depthStencil: depth(false, 'less-equal') }),
    RP({ layout: PL(g0Layout), vertex: { module: sceneMod, entryPoint: 'vsScene', buffers: meshBuffers }, fragment: { module: sceneMod, entryPoint: 'fsScene', targets: [{ format: HDR }] }, depthStencil: depth(true) }),
    RP({ layout: PL(g0Layout), vertex: { module: sceneMod, entryPoint: 'vsSky' }, fragment: { module: sceneMod, entryPoint: 'fsSky', targets: [{ format: HDR }] }, depthStencil: depth(false, 'less-equal') }),
    RP({ layout: PL(frameLayout), vertex: { module: sceneMod, entryPoint: 'vsShadow', buffers: meshBuffers }, depthStencil: { ...depth(true), depthBias: 2, depthBiasSlopeScale: 2.5 } }),
    RP({ layout: PL(g0Layout, waterG1), vertex: { module: waterMod, entryPoint: 'vsWater', buffers: [{ arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] }] }, fragment: { module: waterMod, entryPoint: 'fsWater', targets: [{ format: HDR }] }, depthStencil: depth(true) }),
    RP({ layout: PL(g0Layout), vertex: { module: partMod, entryPoint: 'vsPart', buffers: partVB }, fragment: { module: partMod, entryPoint: 'fsPart', targets: [{ format: HDR, blend: premult }] }, depthStencil: depth(false) }),
    RP({ layout: PL(g0Layout), vertex: { module: partMod, entryPoint: 'vsSnow' }, fragment: { module: partMod, entryPoint: 'fsPart', targets: [{ format: HDR, blend: premult }] }, depthStencil: depth(false) }),
    RP({ layout: PL(frameLayout), vertex: { module: caustMod, entryPoint: 'vsCaust' }, fragment: { module: caustMod, entryPoint: 'fsCaust', targets: [{ format: 'r16float', blend: additive }] } }),
    RP({ layout: PL(g0Layout, volG1), vertex: { module: volMod, entryPoint: 'vsQuad' }, fragment: { module: volMod, entryPoint: 'fsVol', targets: [{ format: HDR }] } }),
    RP({ layout: PL(postLayout), vertex: { module: postMod, entryPoint: 'vsQuad' }, fragment: { module: postMod, entryPoint: 'fsPost', targets: [{ format }] } }),
    device.createComputePipelineAsync({ layout: PL(simLayout), compute: { module: simMod, entryPoint: 'simMain' } }),
  ]);

  const BG = (layout, res) => device.createBindGroup({ layout, entries: res.map((r, i) => ({ binding: i, resource: r })) });
  const simViews = simTex.map((t) => t.createView());
  const caustView = caustTex.createView(), shadowView = shadowTex.createView(), noiseView = noiseTex.createView();
  const g0 = simViews.map((sv) => BG(g0Layout, [{ buffer: frameBuf }, caustView, shadowView, linSamp, shSamp, sv, noiseView, repSamp, seabedTex.createView()]));
  const frameBG = BG(frameLayout, [{ buffer: frameBuf }]);
  const simBG = [0, 1].map((i) => BG(simLayout, [simViews[i], simViews[1 - i], { buffer: simUBO, size: SIM_BYTES }]));

  // ---- resolution dependent targets, with dynamic render scale
  let Wd = 0, H = 0, sceneTex, hdrTex, depthTex, depthCopy, volTex, views, waterBG, volBG, postBG;
  let scale = integrated ? 0.7 : 1.0, autoScale = true;
  function resize() {
    const base = Math.min(devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / Math.max(1, canvas.clientWidth * canvas.clientHeight)));
    const dpr = base * scale;
    const w = Math.max(2, Math.floor(canvas.clientWidth * dpr)), h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
    if (w === Wd && h === H) return;
    Wd = w; H = h; canvas.width = w; canvas.height = h;
    for (const t of [sceneTex, hdrTex, depthTex, depthCopy, volTex]) t?.destroy();
    sceneTex = tex([w, h], HDR, T.RENDER_ATTACHMENT | T.TEXTURE_BINDING | T.COPY_SRC);
    hdrTex = tex([w, h], HDR, T.RENDER_ATTACHMENT | T.TEXTURE_BINDING | T.COPY_DST);
    depthTex = tex([w, h], 'depth32float', T.RENDER_ATTACHMENT | T.TEXTURE_BINDING | T.COPY_SRC);
    depthCopy = tex([w, h], 'depth32float', T.TEXTURE_BINDING | T.COPY_DST);
    volTex = tex([Math.max(1, w >> 2), Math.max(1, h >> 2)], HDR, T.RENDER_ATTACHMENT | T.TEXTURE_BINDING);
    views = { scene: sceneTex.createView(), hdr: hdrTex.createView(), depth: depthTex.createView(), vol: volTex.createView() };
    waterBG = BG(waterG1, [views.scene, depthCopy.createView()]);
    volBG = BG(volG1, [views.depth]);
    postBG = BG(postLayout, [{ buffer: frameBuf }, views.hdr, views.vol, linSamp]);
  }

  // ---- simulation window bookkeeping
  const simData = new ArrayBuffer(SIM_SLOT * 3), simF = new Float32Array(simData), simU = new Uint32Array(simData), simI = new Int32Array(simData);
  const TEXEL = SIM_SIZE / SIM_N;
  let simCur = 0, simAcc = 0;
  let simCell = [Math.round(P.pos[0] / TEXEL) - SIM_N / 2, Math.round(P.pos[2] / TEXEL) - SIM_N / 2];

  const dynBatches = [];
  function buildDynamic(planes) {
    const inst = W3D.inst;
    const vis = (p, r) => V3.len(V3.sub(p, P.pos)) < VIEW_DIST && sphereVisible(planes, p, r);
    const byMesh = {};
    const push = (m, d) => (byMesh[m] ||= []).push(d);
    for (const s of schools) {
      for (const f of s.list) {
        if (!vis(f.p, 1)) continue;
        const yaw = Math.atan2(f.v[0], f.v[2]), pitch = Math.asin(clamp(f.v[1] / (V3.len(f.v) || 1), -1, 1));
        push(V3.len(V3.sub(f.p, P.pos)) < 10 ? s.mesh : s.mesh + '_far', inst(f.p, f.s, yaw, pitch, 0, ANIM.FISH, s.tint, f.ph, MAT.CREATURE, s.glow ? 0.9 : 0.02));
      }
    }
    for (const a of animals) {
      if (a.jelly) {
        const p = [a.cx + Math.sin(simTime * 0.07 + a.ph) * 2, a.y + Math.sin(simTime * 0.35 + a.ph) * 0.8, a.cz + Math.cos(simTime * 0.05 + a.ph) * 2];
        a.p = p;
        if (vis(p, 1)) push('jelly_far', inst(p, a.scale, 0, 0, 0, ANIM.JELLY, a.tint, a.ph, MAT.PLANT, 0.12));
        continue;
      }
      const t = simTime * a.speed + a.ph;
      const x = a.cx + Math.sin(t) * a.rx, z = a.cz + Math.cos(t) * a.rz;
      const y = Math.max(a.y + Math.sin(t * 2.7) * 1.2, floorY(x, z) + 1.5);
      const yaw = Math.atan2(Math.cos(t) * a.rx, -Math.sin(t) * a.rz);
      a.p = [x, y, z];
      if (vis([x, y, z], a.scale * 1.5)) push(a.mesh, inst([x, y, z], a.scale, yaw, 0, Math.sin(t * 1.3) * 0.08, a.anim, a.tint, a.ph, MAT.CREATURE));
    }
    for (const r of relics) if (!r.got && !r.locked) push('relic', inst([r.p[0], r.p[1] + Math.sin(simTime * 1.5) * 0.08, r.p[2]], 0.62, simTime * 0.8, 0.15, 0, 0, [1, 1, 1], 0, MAT.RELIC, 0.12));
    boatInstances(inst, push);
    bossInstances(inst, push);
    if (FFON) fighterInstances(inst, push);
    krakenInstances(inst, push);
    mythInstances(inst, push);
    moreWildlifeInstances(inst, push, vis);
    lifeInstances(inst, push, vis);
    let n = 0;
    dynBatches.length = 0;
    for (const [mesh, list] of Object.entries(byMesh)) {
      const first = n;
      for (const d of list) { if (n >= MAXDYN) break; dynData.set(d, n * 16); n++; }
      if (n > first) dynBatches.push({ mesh, first, count: n - first });
    }
    device.queue.writeBuffer(dynBuf, 0, dynData, 0, n * 16);
  }

  function drawList(pass, list, instBuf) {
    pass.setVertexBuffer(1, instBuf);
    for (const b of list) {
      const m = meshFor(b.mesh);
      if (!m) continue;
      pass.setVertexBuffer(0, m.vb); pass.setIndexBuffer(m.ib, 'uint32');
      pass.drawIndexed(m.n, b.count, 0, 0, b.first);
    }
  }

  let last = performance.now(), fpsT = 0, fpsN = 0, nextT = 0, frameNo = 0, shadowMat = null;
  function frame(now) {
    // frame limiter: no extra work on high refresh displays, half rate on the title screen
    const step = 1000 / (started ? FPS_CAP : FPS_CAP / 2);
    if (now < nextT - 2) { requestAnimationFrame(frame); return; }
    nextT = Math.max(nextT + step, now);
    frameNo++;
    const rdt = Math.min(Math.max(now - last, 0) / 1000, 1 / 20); last = now;
    fpsT += rdt; fpsN++;
    if (fpsT > 1) {
      const fps = fpsN / fpsT;
      $('fps').textContent = `${Math.round(fps)} fps · ${Wd}×${H}`;
      if (autoScale && !document.hidden) {
        if (started && fps < 45 && scale > 0.55) scale = Math.max(0.55, scale - 0.1);
        else if (started && fps > 56 && scale < 1) scale = Math.min(1, scale + 0.05);
      }
      fpsT = 0; fpsN = 0;
    }
    if (bindHit('resolution') && !FFON) { autoScale = false; scale = scale > 0.9 ? 0.67 : 1; }
    resize();
    const dt = rdt;
    if (!paused) {
      simTime += dt;
      updateBoat(dt);
      updatePlayer(dt);
      if (FFON) updateFighter(dt);
      updateBoss(dt);
      updateKraken(dt);
      updateMyths(dt);
      updateWildlife(dt);
      updateParticles(dt);
    }
    for (const k in pressed) delete pressed[k];

    // camera
    const f = forward();
    const eye = bossCameraShake(P.aboard ? boatCamera(f) : FFON ? ffCamera(f) : [P.pos[0], P.pos[1] + Math.sin(P.bob) * 0.012, P.pos[2]]);
    const camSurf = seaHeight(eye[0], eye[2], simTime);
    if (Math.abs(eye[1] - camSurf) < 0.09) eye[1] = camSurf + (eye[1] > camSurf ? 0.09 : -0.09);
    const under = eye[1] < camSurf;
    const proj = M4.persp((FFON ? ffFov() : 70) * Math.PI / 180, Wd / H, 0.08, OHNO ? 4500 : 600);
    const vp = M4.mul(proj, M4.lookAt(eye, V3.add(eye, f), [0, 1, 0]));
    const planes = frustumPlanes(vp);

    // the shadow map and caustics are refreshed on alternate frames
    const doShadow = frameNo % 2 === 0 || !shadowMat, doCaustics = frameNo % 2 === 1 || frameNo < 3;
    // shadow matrix: light travels along the refracted sun direction, snapped to texels
    const sinI = Math.hypot(SUN[0], SUN[2]), sinT = sinI / 1.333;
    const toSun = [SUN[0] / sinI * sinT, Math.sqrt(1 - sinT * sinT), SUN[2] / sinI * sinT];
    const lv = M4.lookAt(toSun, [0, 0, 0], [0, 0, 1]);
    const sc = V3.add(eye, V3.scl(f, 12));
    const ls = (i) => lv[i] * sc[0] + lv[4 + i] * sc[1] + lv[8 + i] * sc[2] + lv[12 + i];
    const texel = 2 * SHADOW_R / SHADOW_N;
    const lx = Math.round(ls(0) / texel) * texel, ly = Math.round(ls(1) / texel) * texel, lz = -ls(2);
    if (doShadow) shadowMat = M4.mul(M4.ortho(lx - SHADOW_R, lx + SHADOW_R, ly - SHADOW_R, ly + SHADOW_R, lz - 55, lz + 55), lv);

    // ripple window follows the diver in whole texels
    const cell = [Math.round(P.pos[0] / TEXEL) - SIM_N / 2, Math.round(P.pos[2] / TEXEL) - SIM_N / 2];
    simAcc += dt;
    let steps = 0;
    while (simAcc >= SIM_DT && steps < 3) { simAcc -= SIM_DT; steps++; }
    if (steps === 3) simAcc = 0;
    if (steps > 0) {
      const shift = [cell[0] - simCell[0], cell[1] - simCell[1]];
      simCell = cell;
      for (let s = 0; s < steps; s++) {
        const o = s * SIM_SLOT / 4;
        simF[o] = SIM_DT; simU[o + 1] = s === 0 ? drops.length : 0;
        simI[o + 2] = s === 0 ? shift[0] : 0; simI[o + 3] = s === 0 ? shift[1] : 0;
        if (s === 0) drops.forEach((d, i) => simF.set([d[0] / TEXEL - cell[0] - 0.5, d[1] / TEXEL - cell[1] - 0.5, d[2] / TEXEL, d[3]], o + 4 + i * 4));
      }
      drops.length = 0;
      device.queue.writeBuffer(simUBO, 0, simData);
    }

    // frame uniforms
    const depthNow = Math.max(0, camSurf - eye[1]);
    frameData.set([TSU.dx, TSU.dz, TSU.front, TSU.amp, TSU.w, 0, 0, 0], 68 + NWAVES * 8);
    if (seaAmp !== lastSeaAmp) { lastSeaAmp = seaAmp; WAVES.forEach((w, i) => { frameData[68 + i * 4 + 3] = waveAmp(w); }); }
    frameData.set(vp, 0); frameData.set(M4.inv(vp), 16); frameData.set(shadowMat, 32);
    frameData.set([eye[0], eye[1], eye[2], simTime, SUN[0], SUN[1], SUN[2], under ? 1 : 0], 48);
    frameData.set([Wd, H, (under ? 0.6 * (1 + Math.min(depthNow, 75) * 0.012) : 0.62) * stormLight() * (RAWR ? darkLight() : 1), P.torch ? 1 : 0], 56);
    frameData.set([f[0], f[1], f[2], 1 - 0.55 * smooth(35, 55, depthNow), simCell[0] * TEXEL, simCell[1] * TEXEL, camSurf, terrView], 60);
    device.queue.writeBuffer(frameBuf, 0, frameData);

    buildDynamic(planes);
    // particles
    let np = 0;
    for (const q of particles) {
      const fade = Math.min(1, q.life), o = np * 8;
      partData[o] = q.p[0]; partData[o + 1] = q.p[1]; partData[o + 2] = q.p[2]; partData[o + 3] = q.s;
      if (q.kind === 0) partData.set([0.75, 0.92, 1.0, 0.95 * fade], o + 4);
      else if (q.kind === 1) partData.set([0.8, 0.88, 0.95, 1 + 0.8 * fade], o + 4);
      else if (q.col) partData.set([q.col[0], q.col[1], q.col[2], (q.dense ? 2 + 0.75 * fade : 3 + 0.9 * fade)], o + 4);
      else partData.set([0.55, 0.47, 0.32, 2 + 0.22 * fade * Math.min(1, q.age * 4)], o + 4);
      np++;
    }
    if (np) device.queue.writeBuffer(partBuf, 0, partData, 0, np * 8);

    const vs = SETTINGS.view / 520;                       // the View distance setting: how far the seabed and sea floor are drawn
    terrView = LANDMAP ? Math.max(300, SETTINGS.view) : OHNO ? Math.min(SETTINGS.view, Math.max(VIEW_DIST, (60 + 3 * Math.max(0, eye[1] - camSurf)) * vs)) : VIEW_DIST;
    tileBudget = 150;                                     // new seabed tiles built per frame, so a long view never freezes the game
    trimTiles(eye);
    // visible static batches
    const visible = [], ground = [], casters = [];
    const seen = [];                           // only tiles in range are sorted and looked at
    for (const ch of chunks.values()) {
      const d = Math.hypot(Math.max(0, Math.abs(eye[0] - ch.c[0]) - ch.half), Math.max(0, Math.abs(eye[2] - ch.c[2]) - ch.half));
      if (d <= (ch.view || terrView)) seen.push([d, ch]);
    }
    seen.sort((a, b) => a[0] - b[0]);          // front to back, so hidden pixels are rejected early
    for (const [d, ch] of seen) {
      if (doShadow && d < SHADOW_R + 6) for (const b of ch.batches) if (b.casts) casters.push({ mesh: b.far, first: b.first, count: b.count });
      if (d > (ch.view || terrView) || !sphereVisible(planes, ch.c, ch.r)) continue;
      for (const b of ch.batches) {
        if (b.small && d > SMALL_DIST) continue;
        if (!b.ground && !ch.view && d > (LANDMAP ? terrView : VIEW_DIST)) continue;          // only the seabed itself is drawn out that far
        (b.ground ? ground : visible).push({ mesh: d < NEAR_LOD || (b.ground && d < 22) ? b.mesh : b.far, first: b.first, count: b.count });
      }
    }

    const wakeVerts = buildWake();
    if (wakeVerts) device.queue.writeBuffer(wakeBuf, 0, wakeData, 0, wakeVerts * WAKE_FLOATS);
    const enc = device.createCommandEncoder();
    if (steps > 0) {
      const cp = enc.beginComputePass();
      cp.setPipeline(simPipe);
      for (let s = 0; s < steps; s++) { cp.setBindGroup(0, simBG[simCur], [s * SIM_SLOT]); cp.dispatchWorkgroups(SIM_N / 8, SIM_N / 8); simCur = 1 - simCur; }
      cp.end();
    }
    const color = (view, load = 'clear') => ({ view, loadOp: load, storeOp: 'store', clearValue: [0, 0, 0, 0] });
    const ds = (view) => ({ view, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' });
    if (doCaustics) {
      const p = enc.beginRenderPass({ colorAttachments: [color(caustView)] });
      p.setPipeline(caustPipe); p.setBindGroup(0, frameBG); p.setIndexBuffer(caustIdx.ib, 'uint32'); p.drawIndexed(caustIdx.n, 9);
      p.end();
    }
    if (doShadow) {
      const p = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: ds(shadowView) });
      p.setPipeline(shadowPipe); p.setBindGroup(0, frameBG);
      drawList(p, casters, staticBuf); drawList(p, dynBatches.filter((b) => !/fish|jelly|orb|harpoon|angler|crab|gull/i.test(b.mesh)), dynBuf);
      p.end();
    }
    {
      const p = enc.beginRenderPass({ colorAttachments: [color(views.scene)], depthStencilAttachment: ds(views.depth) });
      p.setPipeline(scenePipe); p.setBindGroup(0, g0[simCur]);
      drawList(p, visible, staticBuf); drawList(p, dynBatches, dynBuf); drawList(p, ground, staticBuf);
      p.setPipeline(skyPipe); p.draw(3);
      p.end();
    }
    enc.copyTextureToTexture({ texture: sceneTex }, { texture: hdrTex }, [Wd, H]);
    enc.copyTextureToTexture({ texture: depthTex }, { texture: depthCopy }, [Wd, H]);
    {
      const p = enc.beginRenderPass({ colorAttachments: [color(views.hdr, 'load')], depthStencilAttachment: { view: views.depth, depthLoadOp: 'load', depthStoreOp: 'store' } });
      if (!LANDMAP) {                                                           // the land arena has no sea
        p.setPipeline(waterPipe); p.setBindGroup(0, g0[simCur]); p.setBindGroup(1, waterBG);
        p.setVertexBuffer(0, ocean.vb); p.setIndexBuffer(ocean.ib, 'uint32'); p.drawIndexed(ocean.n);
      }
      if (wakeVerts) { p.setPipeline(wakePipe); p.setVertexBuffer(0, wakeBuf); p.draw(wakeVerts); }
      p.setPipeline(snowPipe); p.setBindGroup(0, g0[simCur]); p.draw(6, SNOW_N);
      if (np) { p.setPipeline(partPipe); p.setVertexBuffer(0, partBuf); p.draw(6, np); }
      p.end();
    }
    {
      const p = enc.beginRenderPass({ colorAttachments: [color(views.vol)] });
      if (under) { p.setPipeline(volPipe); p.setBindGroup(0, g0[simCur]); p.setBindGroup(1, volBG); p.draw(3); }
      p.end();
    }
    {
      const p = enc.beginRenderPass({ colorAttachments: [color(ctx.getCurrentTexture().createView())] });
      p.setPipeline(postPipe); p.setBindGroup(0, postBG); p.draw(3);
      p.end();
    }
    device.queue.submit([enc.finish()]);
    updateHUD(camSurf);
    updateExtras();
    updateBoatHUD();
    updateBossHUD();
      updateKrakenHUD();
      updateMythHUD();
      updateLegendHUD();
    requestAnimationFrame(frame);
  }
  ready = true;
  if (RAWR) menuReady(); else $('startBtn').textContent = 'Click to dive';
  requestAnimationFrame(frame);
}

main().catch((e) => { console.error(e); fail(String(e.message || e)); });
