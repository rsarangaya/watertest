// What makes each boss fight its own: status effects (burning, frozen, stunned, dizzy, blinded), the heavy harpoon, Cthulhu's darkness.
// Boss version only. Shares globals with the other scripts at run time.
'use strict';

const STATUS = {
  burn:    { secs: 4,   label: 'BURNING',  hint: 'your air is boiling away', col: '#ff9a4a' },
  slow:    { secs: 4,   label: 'SLOWED',   hint: 'you move at half speed',   col: '#7fd0ff' },
  stun:    { secs: 1.3, label: 'STUNNED',  hint: 'you cannot move or dash',  col: '#ffe14a' },
  confuse: { secs: 5,   label: 'DIZZY',    hint: 'your controls are reversed', col: '#d78bff' },
  blind:   { secs: 3.2, label: 'BLINDED',  hint: 'the dark closes in: use your torch (F)', col: '#c9c9d6' },
};
let bossDark = 0, darkT = 0;                       // 0..1: how far Cthulhu's darkness or a blinding has dimmed the light

function applyStatus(kind) {
  const s = STATUS[kind];
  if (!s || !RAWR || SETTINGS.god) return;
  P.st[kind] = Math.max(P.st[kind], s.secs);
  Sound.tone(kind === 'burn' ? 900 : kind === 'slow' ? 200 : kind === 'stun' ? 1500 : kind === 'confuse' ? 420 : 120, 0.25, 0.3);
}

let statusEl = null, harpEl = null;
if (RAWR) {
  statusEl = document.createElement('div');
  statusEl.style.cssText = 'position:fixed;left:50%;bottom:34%;transform:translateX(-50%);text-align:center;pointer-events:none;text-shadow:0 1px 6px #000;font-size:18px;letter-spacing:.2em;z-index:3';
  document.body.appendChild(statusEl);
  harpEl = document.createElement('div');
  harpEl.className = 'label';
  harpEl.innerHTML = '<span>HARPOON</span><span id="harpTxt">ready</span>';
  const g = document.getElementById('gauges'); if (g) g.appendChild(harpEl);
}

function updateTwists(dt) {
  if (!RAWR) return;
  for (const k in P.st) P.st[k] = Math.max(0, P.st[k] - dt);
  if (P.st.burn > 0 && !SETTINGS.god && started) P.air = Math.max(0, P.air - 6 * dt);
  // Cthulhu puts the lights out: 6 s of dark every 14 s, with a warning; a torch cuts through half of it
  const fight = CT.state === 'fight';
  darkT = fight ? darkT + dt : 0;
  const cyc = darkT % 14, target = fight && cyc > 8 ? 1 : 0;
  if (fight && Math.floor(darkT / 14 + 0.46) !== Math.floor((darkT - dt) / 14 + 0.46) && darkT > 5) toast('<span class="warn">The light is failing…</span><br><span>Light your torch (F)</span>', 3);
  bossDark += (Math.max(target, P.st.blind > 0 ? 1 : 0) - bossDark) * (1 - Math.exp(-2.5 * dt));
  // HUD
  const active = Object.keys(P.st).filter((k) => P.st[k] > 0);
  statusEl.innerHTML = active.map((k) => `<div style="color:${STATUS[k].col}">${STATUS[k].label}<br><span style="font-size:11px;letter-spacing:.08em;opacity:.8">${STATUS[k].hint}</span></div>`).join('');
  const hc = document.getElementById('harpTxt');
  if (hc) hc.textContent = harpCool > 0 ? Math.ceil(harpCool) + ' s' : 'ready (' + keyName(SETTINGS.binds.harpoon) + ')';
}
const darkLight = () => 1 - 0.82 * bossDark * (P.torch ? 0.55 : 1);       // multiplies the scene's exposure
