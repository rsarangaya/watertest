// Settings (keybinds, weather, one-shot, invincible) and the save slot. Shares globals with the other scripts at run time.
'use strict';

const SETTINGS_KEY = OHNO ? 'hajvacay.ohno.settings.v1' : 'hajvacay.settings.v1', SAVE_KEY = OHNO ? 'hajvacay.ohno.save.v1' : 'hajvacay.save.v1';
const DEFAULT_BINDS = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', up: 'Space', down: 'KeyC', sprint: 'ShiftLeft',
  torch: 'KeyF', sonar: 'KeyQ', dash: 'KeyV', fire: 'KeyR', boat: 'KeyE', sail: 'KeyX', view: 'KeyV', monsters: 'Tab', resolution: 'KeyG', harpoon: 'KeyH',
};
const BIND_LABELS = {
  forward: 'Swim / throttle forward', back: 'Swim / throttle back', left: 'Swim / steer left', right: 'Swim / steer right', up: 'Rise', down: 'Sink', sprint: 'Run (swimming: fin harder)',
  torch: 'Torch', sonar: 'Sonar ping', dash: 'Dash', fire: 'Speargun (also left click)', boat: 'Board / leave boat', sail: 'Sail', view: 'Boat camera', monsters: 'Monster list (hold)', resolution: 'Resolution', harpoon: 'Heavy harpoon (slow reload)',
};
const WEATHERS = ['Auto', 'Storm', 'Hurricane', 'Clear'];     // SETTINGS.weather indexes this; Auto means no override

const TSUNAMI_MODES = ['Auto (after 3 kills)', 'Off', 'Frequent'];
const SETTINGS = { binds: { ...DEFAULT_BINDS }, weather: 0, oneShot: false, god: false, tsunami: 0, view: 520 };
if (RAWR) try {       // the calm game always uses the default keys and no debug options
  const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
  Object.assign(SETTINGS.binds, s.binds || {});
  if (Number.isInteger(s.weather) && s.weather >= 0 && s.weather < WEATHERS.length) SETTINGS.weather = s.weather;
  SETTINGS.oneShot = !!s.oneShot; SETTINGS.god = !!s.god;
  if (Number.isFinite(s.view)) SETTINGS.view = Math.min(1500, Math.max(150, s.view));
  if (Number.isInteger(s.tsunami) && s.tsunami >= 0 && s.tsunami < TSUNAMI_MODES.length) SETTINGS.tsunami = s.tsunami;
} catch { /* defaults */ }
const saveSettings = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS)); } catch { /* private mode */ } };

// is the key bound to this action held / just pressed (shift counts either side)
const bindDown = (a) => { const c = SETTINGS.binds[a]; return !!(keys[c] || (c === 'ShiftLeft' && keys.ShiftRight) || (c === 'ShiftRight' && keys.ShiftLeft)); };
const bindHit = (a) => { const c = SETTINGS.binds[a]; return !!(pressed[c] || (c === 'ShiftLeft' && pressed.ShiftRight) || (c === 'ShiftRight' && pressed.ShiftLeft)); };
const KEY_NAMES = { ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', AltRight: 'Right Alt', Backquote: '`', Backslash: '\\',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
const keyName = (c) => KEY_NAMES[c] || c.replace(/^Key/, '').replace(/^Digit/, '');

// ---------------------------------------------------------------- save slot
function saveGame() {
  const dead = (L) => L.state === 'dead' || L.state === 'dying';
  const data = {
    when: Date.now(),
    pos: [...P.pos], yaw: P.yaw, pitch: P.pitch, air: P.air, found: P.found, maxDepth: P.maxDepth, aboard: P.aboard,
    boat: [B.x, B.z, B.heading],
    relics: relics.map((r) => ({ n: r.name, g: !!r.got, l: !!r.locked, s: !!r.sinking, p: [...r.p] })),
    down: W3D.buildings.filter((b) => b.state !== 'ok').map((b) => b.k),
    beaten: { ct: !!CT.defeated, kr: !!KR.defeated, sc: SC.state === 'dead', asp: dead(ASP), bk: dead(BK), legends: LEGENDS.map(dead) },
  };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); return true; } catch { return false; }
}
function readSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; } }
function applySave(s) {
  P.pos = [...s.pos]; P.vel = [0, 0, 0]; P.yaw = s.yaw; P.pitch = s.pitch; P.air = s.air; P.found = s.found; P.maxDepth = s.maxDepth || 0;
  for (const q of s.relics) {
    const r = relics.find((x) => x.name === q.n);
    if (r) { r.got = q.g; r.locked = q.l; r.sinking = q.s; r.p = [...q.p]; }
  }
  const b = s.beaten;
  CT.defeated = b.ct; resetBoss();
  if (b.kr) { KR.defeated = true; KR.state = 'dead'; KR.t = 99; }
  if (b.sc) SC.state = 'dead';
  if (b.asp) ASP.state = 'dead';
  if (b.bk) BK.state = 'dead';
  LEGENDS.forEach((L, i) => { if (b.legends[i]) L.state = 'dead'; });
  [B.x, B.z, B.heading] = s.boat; B.speed = 0; B.throttle = 0; B.wrecked = false; P.aboard = false;
  if (s.aboard) { boardBoat(); P.yaw = s.yaw; P.pitch = s.pitch; }
  for (const k of s.down || []) { const b = W3D.buildings[k]; if (b) { b.state = 'rubble'; for (const a of b.boxes) { a[0] = a[1] = 1e9; a[2] = a[3] = 1e9 + 1; } if (cityHide) cityHide(b); } }
  calmT = 20;
}
