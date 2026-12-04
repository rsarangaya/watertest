// Boss Fights: the Oh No land map and its seven beasts, fought with the fighters from rsarangaya/ManeuverTest (Super City Leveler 5000).
// ManeuverTest's own simulation runs in mt_sim.js (built from its source by tools/build_mt_sim.js): its movement, every move, its effects and its models.
// This file is the glue: it feeds the keyboard and mouse in, points the monsters (ManeuverTest's "Kaiju" mode) at this game's beasts, turns each blow it lands into a
// hit on whatever weak spot it reached (legendHit), and draws the boxes it makes through one box mesh. Nothing here runs unless FFON is true.
'use strict';

let FFON = false, strikeMult = 1;                     // strikeMult: how many spear hits one blow is worth (read by legendHurt)
const FF_PICK = { kind: 'slash' };
const FF_ORDER = ['hero', 'cinder', 'brute', 'halo', 'slash', 'shoot', 'ninja', 'build', 'civ'];
const FF_DMG = 0.05;                                  // spear hits per point of ManeuverTest damage; ultimates take a share of the beast's whole health instead
const F = { kind: 'slash', view: null, dt: 1 / 60, lastPos: null, held: new Set(), popupText: '' };
const ffIn = { m0: false, m1: false, m0p: false, m1p: false, m0r: false, m1r: false };
addEventListener('mousedown', (e) => { if (!FFON || !started || paused || !(locked || dragging)) return; if (e.button === 0) { ffIn.m0 = ffIn.m0p = true; } if (e.button === 2) { ffIn.m1 = ffIn.m1p = true; } });
addEventListener('mouseup', (e) => { if (e.button === 0 && ffIn.m0) { ffIn.m0 = false; ffIn.m0r = true; } if (e.button === 2 && ffIn.m1) { ffIn.m1 = false; ffIn.m1r = true; } });
addEventListener('blur', () => { ffIn.m0 = ffIn.m1 = false; });

// ---------------------------------------------------------------- the box mesh every fighter is drawn with
function fighterMeshes() {
  const m = new Mesh();
  m.box([0, 0, 0], [0.5, 0, 0], [0, 0.5, 0], [0, 0, 0.5], [1, 1, 1]);
  return { mtbox: m };
}

// ---------------------------------------------------------------- what ManeuverTest's code asks of the world
const ffBeastList = () => LEGENDS.filter((L) => L.land && L.state === 'fight' && !(L.emerge > 0));
let ffSparks = 0;
Object.assign(MT_HOOKS, {
  ground: (x, z) => floorY(x, z),
  solid: (x, z, y0, y1, rad) => {
    for (const bd of (W3D.boulders || [])) {                                    // a boulder is round and a standing stone is square; the lairs' stepped boxes are not solid at all
      if (!bd.alive) continue; const b = bd.box, tall = (b[5] - b[4]) > (b[2] - b[0]) * 3;
      if (y1 <= b[4] || y0 >= b[5]) continue;
      if (tall ? (x + rad > b[0] && x - rad < b[2] && z + rad > b[1] && z - rad < b[3]) : Math.hypot(x - bd.x, z - bd.z) < (b[2] - b[0]) * 0.46 + rad) return true;
    }
    return false;
  },
  sfx: (vol, freq, dur) => { if (Sound.ctx) Sound.tone(Math.min(4000, Math.max(60, freq)), Math.min(0.5, vol * 0.4), Math.min(1.5, dur)); },
  dust: (x, y, z, n) => { for (let i = 0; i < Math.min(4, n / 14 | 0); i++) spark([x, y, z], [0.6, 0.55, 0.5], 1); },
  debris: (x, y, z, size, col) => { if (ffSparks++ % 3 === 0) spark([x, y, z], col, 1); },
  // each beast is a tall cylinder to ManeuverTest's code (it aims at, and strikes, whatever part of it is at that height)
  beasts: () => ffBeastList().map((L) => { const k = L.k || 1; return { id: L.id, name: L.name, x: L.x, y: L.y, z: L.z, h: 72 * k, r: 13 * k, yaw: L.yaw, hp: L.hp, max: L.max }; }),
  // a blow lands at a point on the beast: try the point and a ring around it for the weak spot it reached
  hurt: (id, dmg, at, rad, aimed) => {
    const L = LEGENDS.find((l) => l.land && l.id === id); if (!L || L.state !== 'fight' || L.emerge > 0) return 0;
    if (dmg >= 100) { legendHurt(L, L.max * Math.min(0.18, dmg / 3600), at); CT.shake = Math.max(CT.shake, 0.8); return dmg; }       // ultimates
    if (aimed && F.view) {                                                    // a shot or a blow at what the crosshair is on: follow the crosshair into the beast
      const f = forward();
      for (let d = 6; d < 260; d += 3) {
        const p = V3.add(F.view.eye, V3.scl(f, d)); strikeMult = dmg * FF_DMG; const hit = legendHit(p); strikeMult = 1;
        if (hit) { spark(p, [1, 0.8, 0.4], 6); return dmg; }
      }
    }
    const pts = [at];
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; for (const dy of [0, 3, -3]) pts.push([at[0] + Math.cos(a) * rad, at[1] + dy, at[2] + Math.sin(a) * rad]); }
    for (const p of pts) {
      strikeMult = dmg * FF_DMG; const hit = legendHit(p); strikeMult = 1;
      if (hit) { spark(p, [1, 0.8, 0.4], 6); return dmg; }
    }
    return 0;
  },
});

// ---------------------------------------------------------------- starting and running a fight
function startFighter() {
  FFON = true; F.kind = FF_PICK.kind; F.lastPos = null; F.held.clear(); F.popupText = '';
  MT.init(F.kind, [P.pos[0], P.pos[1] - 1.55, P.pos[2]], P.yaw);
  ffHudBuild();
  document.body.classList.add('fighting');
}
function updateFighter(dt) {
  if (!FFON || !started) return;
  F.dt = dt;
  const feet = P.pos[1] - 1.55;
  // anything this game moved (a respawn, a push out of a beast) is adopted by the fighter
  if (F.lastPos && (Math.abs(P.pos[0] - F.lastPos[0]) > 0.02 || Math.abs(P.pos[1] - F.lastPos[1]) > 0.02 || Math.abs(P.pos[2] - F.lastPos[2]) > 0.02)) {
    MT.P.x = MT.P.px = P.pos[0]; MT.P.y = MT.P.py = feet; MT.P.z = MT.P.pz = P.pos[2];
  }
  const alive = P.blackout <= 0 && !P.st.stun;
  const held = new Set(), pressedNow = new Set(), released = new Set();
  if (alive) {
    for (const c in keys) if (keys[c]) held.add(c);
    for (const c in pressed) pressedNow.add(c);
    if (ffIn.m0) held.add('mouse0'); if (ffIn.m1) held.add('mouse2');
    if (ffIn.m0p) pressedNow.add('mouse0'); if (ffIn.m1p) pressedNow.add('mouse2');
    for (const c of F.held) if (!held.has(c)) released.add(c);
    if (ffIn.m0r) released.add('mouse0'); if (ffIn.m1r) released.add('mouse2');
    F.held = held;
  }
  P.yaw = MT.advance(dt, { yaw: P.yaw, pitch: P.pitch, held, pressed: pressedNow, released });
  ffIn.m0p = ffIn.m1p = ffIn.m0r = ffIn.m1r = false;
  P.pos = [MT.P.x, MT.P.y + 1.55, MT.P.z]; P.vel = [0, 0, 0]; F.lastPos = [...P.pos];
  F.view = MT.camera(dt, simTime);
  const pop = MT.popup;                                                         // "PARRY!", "HORIZON CUT" ...
  if (pop.t > 0 && pop.text && pop.text !== F.popupText) { F.popupText = pop.text; toast(`<b class="${pop.gold ? 'gold' : 'warn'}">${pop.text}</b>`, 1.2); } else if (pop.t <= 0) F.popupText = '';
  ffHudTick();
}
const ffCamera = () => F.view ? F.view.eye : [P.pos[0], P.pos[1] + 3, P.pos[2]];
const ffFov = () => (F.view ? F.view.fov : 74);
// a beast's blow on the fighter: ManeuverTest's own rules (parry, brace, dodge frames, armour) decide what is left of it
function ffTaken(amount, from) { return MT.hurt(amount, from[0], from[2]); }

// ---------------------------------------------------------------- drawing: ManeuverTest's boxes, through this game's box mesh
function fighterInstances(inst, push) {
  if (!FFON || !started || P.blackout > 0) return;
  for (const b of MT.frame(F.dt, simTime)) {
    const glow = b[3] === 3;
    push('mtbox', [b[0], b[1], b[2], Math.max(0.004, b[4]), b[7], -b[9], b[10], 0, b[8][0], b[8][1], b[8][2], 0, glow ? MAT.RELIC : MAT.CREATURE, glow ? 1.8 : 0.03, Math.max(0.004, b[5]), Math.max(0.004, b[6])]);
  }
}

// ---------------------------------------------------------------- HUD: the fighter's own move list, cooldowns and ultimate
(function () {
  const css = document.createElement('style');
  css.textContent = `#ffHud { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); display: none; z-index: 3; color: #fff; font: 12px system-ui; pointer-events: none; text-align: center; }
  body.fighting #ffHud { display: block; }
  body.fighting #gauges .label:last-child { display: none; }                    /* no harpoon in Boss Fights */
  #ffMoves { display: flex; gap: 5px; justify-content: center; margin-bottom: 6px; flex-wrap: wrap; max-width: 94vw; }
  .ffm { position: relative; width: 74px; padding: 5px 4px 4px; border: 1px solid rgba(255,255,255,.35); border-radius: 6px; background: rgba(0,0,0,.45); overflow: hidden; line-height: 1.2; }
  .ffm b { display: block; font-size: 13px; } .ffm span { opacity: .8; font-size: 10px; } .ffm i { position: absolute; left: 0; bottom: 0; height: 3px; background: #ffd479; }
  .ffm.cool { opacity: .45; } .ffm.ult.ready { border-color: #ffd479; box-shadow: 0 0 10px #ffd479; }
  #ffBars { width: min(520px, 80vw); margin: 0 auto; } .ffbar { height: 7px; background: rgba(255,255,255,.18); border-radius: 4px; overflow: hidden; margin: 3px 0; } .ffbar div { height: 100%; width: 0; }
  #ffName { letter-spacing: .3em; font-size: 12px; opacity: .85; margin-bottom: 3px; }
  #ffMenu { display: none; } #ffMenu .fcard { text-align: left; font-size: 12px; line-height: 1.5; margin: 8px 0; min-height: 190px; }
  #ffMenu .fgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; } #ffMenu .fgrid button { margin: 0; width: auto; font-size: 13px; padding: 9px 4px; }
  #ffMenu .fgrid button.sel { background: rgba(143,216,255,.3); box-shadow: 0 0 8px #8fd8ff; }
  #ffMenu .mv { display: grid; grid-template-columns: 56px 1fr; gap: 0 8px; } #ffMenu .mv b { color: #ffd479; } #ffMenu .mv span { opacity: .8; font-size: 11px; display: block; }
  #ffMenu .st { display: flex; gap: 10px; opacity: .85; font-size: 11px; margin: 4px 0 6px; }`;
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.id = 'ffHud';
  hud.innerHTML = '<div id="ffName"></div><div id="ffMoves"></div><div id="ffBars"><div class="ffbar"><div id="ffUlt" style="background:linear-gradient(90deg,#c8861e,#ffd479)"></div></div><div class="ffbar" id="ffExtraBar" style="display:none"><div id="ffExtra" style="background:#9be8ff"></div></div></div>';
  document.body.appendChild(hud);
})();
const ffKeyName = (k) => (k === 'mouse0' ? 'LMB' : k === 'mouse2' ? 'RMB' : k.replace(/^Key/, ''));
function ffHudBuild() {
  const d = MT.ROSTER[F.kind];
  $('ffName').textContent = d.name;
  const box = $('ffMoves'); box.innerHTML = '';
  for (const [key, name] of d.moves) {
    const el = document.createElement('div'); el.className = 'ffm' + (key === 'KeyQ' ? ' ult' : ''); el.dataset.k = key;
    el.innerHTML = `<b>${ffKeyName(key)}</b><span>${name.replace(/ \(hold\)/, '')}</span><i></i>`; box.appendChild(el);
  }
  $('ffExtraBar').style.display = ['halo', 'cinder', 'shoot'].includes(F.kind) ? 'block' : 'none';
}
function ffHudTick() {
  const P_ = MT.P, cds = (MT.COOLDOWNS[F.kind] || {});
  for (const el of $('ffMoves').children) {
    const k = el.dataset.k;
    if (k === 'KeyQ') { el.classList.toggle('ready', P_.style >= 100); el.classList.toggle('cool', P_.style < 100); el.lastChild.style.width = P_.style + '%'; continue; }
    const cd = (P_.cds && P_.cds[k]) > 0 ? P_.cds[k] : 0, max = cds[k] || 1;
    el.classList.toggle('cool', cd > 0); el.lastChild.style.width = cd > 0 ? (cd / max * 100) + '%' : '0';
  }
  $('ffUlt').style.width = P_.style + '%';
  if (F.kind === 'halo') { $('ffExtra').style.width = P_.sun + '%'; $('ffExtra').style.background = P_.sun < 25 ? '#c96a20' : '#ffd23a'; }
  if (F.kind === 'cinder') { $('ffExtra').style.width = (P_.empower > 0 ? 100 : P_.heat) + '%'; $('ffExtra').style.background = P_.empower > 0 ? '#fff0b0' : '#ff5a1f'; }
  if (F.kind === 'shoot') { $('ffExtra').style.width = (P_.reload > 0 ? 0 : P_.ammo / 12 * 100) + '%'; $('ffExtra').style.background = P_.reload > 0 ? '#ff8d7a' : '#ffd479'; }
}

// ---------------------------------------------------------------- the menu: pick a fighter
(function () {
  const card = document.getElementById('card'); if (!card) return;
  const box = document.createElement('div'); box.id = 'ffMenu';
  box.innerHTML = `<div style="letter-spacing:.3em;opacity:.7;margin-bottom:4px">BOSS FIGHTS</div><div style="opacity:.7;font-size:12px">Pick a fighter. Seven beasts, one open land.<br>Controls are ManeuverTest's: WASD, Shift, Space (twice), E dash, click and F G T Z X R C moves, Q ultimate (fills as you hit)</div>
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
    FF_PICK.kind = kind; const d = MT.ROSTER[kind];
    for (const b of grid.children) b.classList.toggle('sel', b.dataset.k === kind);
    const bar = (n) => '■'.repeat(n) + '<span style="opacity:.3">' + '■'.repeat(5 - n) + '</span>';
    info.innerHTML = `<div style="font-size:15px;letter-spacing:.15em"><b>${d.name}</b> <span style="opacity:.6;font-size:11px">${d.role}</span></div>
      <div style="opacity:.75;margin:2px 0 4px">${d.desc}</div><div class="st"><span>Power ${bar(d.stats[0])}</span><span>Speed ${bar(d.stats[1])}</span><span>Reach ${bar(d.stats[2])}</span><span>Toughness ${bar(d.stats[3])}</span></div>
      <div class="mv">${d.moves.map(([k, n, t]) => `<b>${ffKeyName(k)}</b><div>${n}<span>${t}</span></div>`).join('')}</div>`;
  }
  for (const k of FF_ORDER) { const b = document.createElement('button'); b.className = 'menuBtn'; b.dataset.k = k; b.textContent = MT.ROSTER[k].name; b.onclick = () => pick(k); grid.appendChild(b); }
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
