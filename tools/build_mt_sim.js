// Builds mt_sim.js from ManeuverTest's index.html (rsarangaya/ManeuverTest): its own movement, moves, effects and models, run inside this game.
//   node tools/build_mt_sim.js path/to/ManeuverTest/index.html
// tools/mt_patches.js lists the text edits made to that source; tools/mt_head.js and mt_tail.js are the shims around it.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(process.argv[2], 'utf8').replace(/\r/g, '').split('\n');
const L = (a, b) => src.slice(a - 1, b).join('\n');                       // 1-based inclusive
const RANGES = [[125, 138], [334, 5933], [5963, 6380], [6388, 6422]];
let body = RANGES.map(([a, b]) => L(a, b)).join('\n');
let bad = 0;
for (const p of require('./mt_patches.js')) {
  if (p.cut) {                                                            // replace from one marker up to (not including) another
    const a = body.indexOf(p.cut[0]); const b = a < 0 ? -1 : body.indexOf(p.cut[1], a + p.cut[0].length);
    if (a < 0 || b < 0) { console.error('CUT FAILED: ' + p.label); bad++; continue; }
    body = body.slice(0, a) + p.with + body.slice(b);
  } else {
    const n = body.split(p.find).length - 1;
    if (n < 1 || (p.all !== true && n !== 1 && !p.first)) { console.error('PATCH FAILED (' + n + ' matches): ' + p.label); bad++; continue; }
    body = p.all ? body.split(p.find).join(p.repl) : body.replace(p.find, () => p.repl);
  }
}
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
fs.writeFileSync(path.join(__dirname, '..', 'mt_sim.js'), read('mt_head.js') + '\n' + body + '\n' + read('mt_tail.js'));
console.log('built mt_sim.js,', body.length, 'chars,', bad, 'failed patches');
process.exitCode = bad ? 1 : 0;
