// Main menu, pause menu and settings screen. Shares globals with main.js / settings.js at run time.
'use strict';

const $m = (id) => document.getElementById(id);
let settingsFrom = 'main', listening = null;

function showPanel(which) {                      // which: main | pause | settings | mode | beast
  const bm = $m('beastMenu'); if (bm) bm.style.display = which === 'beast' ? 'block' : 'none';
  const mm = $m('modeMenu'); if (mm) mm.style.display = which === 'mode' ? 'block' : 'none';
  $m('mainMenu').style.display = which === 'main' ? 'block' : 'none';
  $m('pauseMenu').style.display = which === 'pause' ? 'block' : 'none';
  $m('settings').style.display = which === 'settings' ? 'block' : 'none';
}
function showMenu(which) { $m('start').style.display = 'flex'; showPanel(which); if (which === 'pause') { $m('pSave').textContent = 'Save Game'; $m('pLoad').textContent = 'Load Game'; } }
function hideMenu() { $m('start').style.display = 'none'; cancelListen(); }

function refreshLoad() {
  const s = readSave();
  $m('mLoad').disabled = !ready || !s;
  $m('mLoad').innerHTML = 'Load Game' + (s ? `<small>${new Date(s.when).toLocaleString()}</small>` : '');
}
function menuReady() {
  $m('mNew').disabled = false; $m('mNew').textContent = LANDMAP ? 'Fight ' + LAND_NAMES[LANDBOSS] : 'New Game';
  if (LANDMAP) { $m('mSwitch').style.display = 'block'; $m('mChange').style.display = 'block'; }
  refreshLoad();
}

// ---------------------------------------------------------------- settings screen
function cancelListen() { if (listening) { listening = null; renderSettings(); } }
function renderSettings() {
  $m('sWeather').textContent = WEATHERS[SETTINGS.weather];
  $m('sTsunami').textContent = TSUNAMI_MODES[SETTINGS.tsunami];
  $m('sView').value = SETTINGS.view; $m('viewVal').textContent = SETTINGS.view + ' m';
  for (const [id, key] of [['sOneShot', 'oneShot'], ['sGod', 'god']]) {
    $m(id).textContent = SETTINGS[key] ? 'On' : 'Off'; $m(id).className = SETTINGS[key] ? 'on' : '';
  }
  $m('binds').innerHTML = '';
  for (const a of Object.keys(DEFAULT_BINDS)) {
    const row = document.createElement('div'); row.className = 'row' + (a === 'fire' || a === 'monsters' || a === 'harpoon' ? ' rawr' : '');
    const btn = document.createElement('button');
    btn.textContent = listening === a ? 'Press a key…' : keyName(SETTINGS.binds[a]);
    if (listening === a) btn.className = 'listen';
    btn.onclick = () => { listening = a; renderSettings(); };
    row.innerHTML = `<span>${BIND_LABELS[a]}</span>`; row.appendChild(btn);
    $m('binds').appendChild(row);
  }
}
// capture the next key for a rebind before anything else sees it
addEventListener('keydown', (e) => {
  if (!listening) return;
  e.preventDefault(); e.stopPropagation();
  if (e.code !== 'Escape') { SETTINGS.binds[listening] = e.code; saveSettings(); }
  listening = null; renderSettings();
}, true);

function openSettings(from) { settingsFrom = from; renderSettings(); showPanel('settings'); }
$m('mSettings').onclick = () => openSettings('main');
$m('pSettings').onclick = () => openSettings('pause');
$m('sBack').onclick = () => { cancelListen(); showPanel(settingsFrom); };
$m('sWeather').onclick = () => { SETTINGS.weather = (SETTINGS.weather + 1) % WEATHERS.length; saveSettings(); renderSettings(); };
$m('sTsunami').onclick = () => { SETTINGS.tsunami = (SETTINGS.tsunami + 1) % TSUNAMI_MODES.length; saveSettings(); renderSettings(); };
$m('sTsunamiNow').onclick = () => { $m('sTsunamiNow').textContent = !started ? 'Start a game first' : startTsunami() ? 'Incoming!' : 'Already coming'; setTimeout(() => { $m('sTsunamiNow').textContent = 'Go'; }, 1600); };
$m('sView').oninput = () => { SETTINGS.view = +$m('sView').value; $m('viewVal').textContent = SETTINGS.view + ' m'; saveSettings(); };
$m('sOneShot').onclick = () => { SETTINGS.oneShot = !SETTINGS.oneShot; saveSettings(); renderSettings(); };
$m('sGod').onclick = () => { SETTINGS.god = !SETTINGS.god; saveSettings(); renderSettings(); };
$m('sReset').onclick = () => { Object.assign(SETTINGS.binds, DEFAULT_BINDS); saveSettings(); listening = null; renderSettings(); };

// ---------------------------------------------------------------- main and pause menus
$m('mNew').onclick = () => { if (LANDMAP) startGame(null, 'land'); else if (OHNO) showPanel('mode'); else startGame(); };         // Oh No asks: Sea or Land; the land page starts the land fight
$m('mSwitch').onclick = () => { allowLeave = true; location.href = location.pathname; };
$m('mChange').onclick = () => showPanel('beast');
$m('mSea').onclick = () => startGame();
$m('mLand').onclick = () => showPanel('beast');
for (const b of document.querySelectorAll('.beast')) b.onclick = () => { allowLeave = true; location.href = location.pathname + '?land=' + b.dataset.beast; };       // each beast has its own arena, so it is a page load
$m('mBeastBack').onclick = () => showPanel(LANDMAP ? 'main' : 'mode');
$m('mModeBack').onclick = () => showPanel('main');
$m('mLoad').onclick = () => { const s = readSave(); if (s) startGame(s); };
$m('mExit').onclick = () => {
  allowLeave = true; window.close();                                // browsers only allow this for tabs a script opened
  setTimeout(() => { document.body.innerHTML = '<div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#02121c;color:#dff4ff;font:16px system-ui;letter-spacing:.1em">Thanks for playing. You can close this tab.</div>'; }, 250);
};
$m('pResume').onclick = () => resumeGame();
$m('pSave').onclick = () => { $m('pSave').textContent = saveGame() ? 'Saved ✓' : 'Could not save'; };
$m('pLoad').onclick = () => { const s = readSave(); if (!s) { $m('pLoad').textContent = 'No save yet'; return; } applySave(s); resumeGame(); };
$m('pQuit').onclick = () => { allowLeave = true; location.reload(); };

// ---------------------------------------------------------------- accidental close guard
// Browsers never let a page intercept Ctrl+W itself, but they will ask "Leave site?" if the page requests it.
let allowLeave = false;
addEventListener('beforeunload', (e) => { if (RAWR && started && !allowLeave) { e.preventDefault(); e.returnValue = ''; } });
