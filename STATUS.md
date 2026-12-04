# Haj Vacay: status and plans

Vanilla JavaScript and WebGPU (no libraries, no build step, no asset files; all models and audio are generated in code). One codebase, four pages:

- **Relaxed (Haj Vacay):** https://rsarangaya.github.io/watertest/  (calm sea, no monsters)
- **Boss fights (On Roids):** https://rsarangaya.github.io/watertest/rawr/  (sea bosses, plus the storm and hurricane that build after three kills)
- **Oh No (sea):** https://rsarangaya.github.io/watertest/rawr/ohno/  (the boss version plus a coastal city, port, people and cars, a bigger map, a tsunami that destroys the city, FOV slider, climbing and running)
- **Oh No: Land:** https://rsarangaya.github.io/watertest/rawr/ohno/?land  (no sea: one open land map, seven beasts asleep at their lairs)
- **Boss Fights:** https://rsarangaya.github.io/watertest/rawr/bossfights/  (the same land map and seven beasts, fought third person with the fighters from rsarangaya/ManeuverTest)

New Game on Oh No asks Sea or Land. Rawr and the calm game are kept as they were.

## What is built

### Both versions
- Swimming and sailing with wave physics, a rideable boat, a dash, wildlife, an island with animals, coral reefs, eight golden amphorae.

### Boss version (rawr)
- Ten sea bosses, each with its own lair, a monster list on Tab, a main menu with keybinds and weather settings, and the storm and hurricane.

### Oh No (sea)
- A raised coastal city with skyscrapers, a port, traffic and people kept on the streets. Buildings only fall to the tsunami, which builds, crashes and floods the city. Climb walls, run, and a view-distance slider.

### Oh No: Land (seven beasts, one map)
Each beast sleeps in its own lair and wakes when you walk up to it. Tab lists them and Q marks them.
- **Cerberus:** three heads with their own health (bite, fire, venom, howl). Comes out of a hell gate.
- **Surtr:** a fire giant. Sword slams, meteors, lava. His sword sticks in the ground and exposes his heart. Rises out of a volcano.
- **Balor:** a giant whose deadly eye opens: hide behind the stones, shoot the eye. Lies chained on an altar.
- **Gashadokuro:** a skeleton that collapses and rises again twice. Climbs out of a bone pit.
- **Garuda:** a giant bird on a storm spire. Dives, throws feathers, beats up gales. After a missed dive he crashes and his head is open.
- **Medusa:** a gaze you must look away from or hide from. Temple lair. Missing makes her dazed; spits venom, slams her coils.
- **Tarasque:** a spiked shell that stops spears. Stomps, tail lashes, rolls into a ball that crushes rocks; open when it uncurls. Mud mound lair.
- Every beast has a glowing ring of blades behind its head and its own ambient effects (sparks, wisps, dust).
- Fenrir and Behemoth were cut because they were too similar to Cerberus.

## Boss Fights (new mode)
Same land map and beasts; the mechanics and characters come from ManeuverTest. Pick a fighter, then wake a beast by walking up to its lair. Reach it with the fighter's mobility, hit its weak points, fill the Q ultimate.
- **Fighters:** SLASHYGAL, FIREBOI, TANKBOI, LIGHTBOT™, SHOOTYGAL, CHAINBOI, NINJABOI, BUILDBOI and CIVILIANBOI. Their models are ManeuverTest's own box models (`fighter_models.js`, drawn through one box mesh), with its health, speed, armour and move names.
- **Moves** (`bossfights.js`): each fighter has two click attacks, four or five key moves and an ultimate, written for the beasts rather than copied from the duel code (that code is tied to its voxel city and its one rival). Everything goes through the beasts' own weak-spot tests, so armour, eyes and heads behave as before. Ultimates take a share of the beast's whole health.
- **Getting up there:** the beasts are 70 m tall, so each fighter has a way up: Rising Cut and Phoenix Rise launch, Chain hooks onto the beast, LIGHTBOT flies, SHOOTYGAL's jump pad throws you 60 m, TANKBOI's Titan Leap, everyone double jumps and dodges with V.
- **Not ported:** CHAINBOI's topple, orbit and wrecking ball, TANKBOI's grab, LIGHTBOT's grab, SHOOTYGAL's scope, SLASHYGAL's blade surf, ManeuverTest's wall running and kusarigama swing, its duel and Kaiju-raid modes. Multiplayer is not included.
- The spear hunt still works: New Game on the Land page asks Spear hunt or Boss Fights.

## Not verified yet
- Boss Fights was run headlessly: every move of every fighter was fired at Surtr with no errors, and damage numbers were checked, but nothing has been played by hand. Difficulty, move timing, camera distance and the fighters' damage balance are untested by feel.
- No hand playtest of the land fights. Wake-up, every attack mode and death were run headlessly with no errors, and each beast was seen in a screenshot, but difficulty, timing and spear hit areas are untested by feel.
- The test browser pane is hidden and throttled, so the game never ran in real time there. Frame rate is unmeasured on the real graphics card.
- Haze makes beasts look paler at distance than their raw colours.
- The animal sounds were never heard.

## Plans
1. Playtest the land fights and tune difficulty, attack timing, hit areas and wake-up distances.
2. More menace and detail on the older four beasts (Cerberus, Surtr, Balor, Gashadokuro) if the playtest says they still feel tame next to the new three.
3. Kaiju battle (idea, not started): a horn at the centre of the map summons two monsters and you finish the winner.
4. Polish: give Scylla and the Sirens a new look, and make Bakunawa more distinct.

## Running locally
`node server.js`, then open http://localhost:8080 (boss version at /rawr/, Oh No at /rawr/ohno/, Land at /rawr/ohno/?land). On Windows, `play.cmd` does this and asks Chrome for the high-performance GPU.

## Files
`shaders.js` rendering, `world.js` terrain and the world builder, `main.js` game loop and player, `boat.js`, `boss.js` and `kraken.js` (Cthulhu, Kraken, speargun), `legends.js` and `myths.js` (the other sea bosses), `fx.js` (effects), `city.js` and `traffic.js` (Oh No city), `twists.js` (statuses), `menu.js` and `settings.js`, and for Land: `landbosses.js` (engine, Cerberus, Surtr, Balor, Gashadokuro, arena), `landmodels.js` (detailed models and lairs), `landbeasts.js` (Garuda, Medusa, Tarasque). Boss Fights: `bossfights.js` (fighters, moves, menu, HUD) and `fighter_models.js` (ManeuverTest's models).
