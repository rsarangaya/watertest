// The coastal city of the boss version: skyscrapers, mid-rise, houses and a working-looking port.
// Everything is baked into one mesh per 48 m tile (MAT.CITY); the streets are painted by the shader.
'use strict';

function buildCity(inst, meshes, statics) {
  const R = mulberry(77), H = CITY.h, BLOCK = 48;
  const tiles = new Map(), boxes = [], beacons = new Mesh(), conts = new Mesh();
  const tileOf = (x, z) => [Math.floor((x - 24) / BLOCK), Math.floor((z + 254) / BLOCK)];
  const tile = (x, z) => {
    const [ti, tj] = tileOf(x, z), key = ti + '_' + tj;
    if (!tiles.has(key)) tiles.set(key, { m: new Mesh(), ti, tj, top: 12 });
    return tiles.get(key);
  };
  const pick = (a) => a[Math.floor(R() * a.length)];
  const rr = (a, b) => a + R() * (b - a);
  // Every building is its own mesh (so the tsunami can knock it down); the paving, plaza and port kit are baked per tile.
  const blds = [];
  let cur = null;
  const begin = (cx, cz, w, d, h) => { cur = { k: blds.length, cx, cz, w, d, h, m: new Mesh(), boxes: [], state: 'ok', t: 0,
    // flood depth over the plateau that destroys it: houses and sheds go early, concrete mid-rise later, and most towers simply stand
    thr: h < 16 ? rr(2.5, 6) : h < 70 ? (14 + h * 0.25) * rr(0.8, 1.3) : R() < 0.12 ? rr(28, 34) : 999 }; blds.push(cur); };
  const end = () => { cur = null; };
  // axis aligned box from corner to corner; solid ones also block the diver and the boat
  const box = (x0, z0, x1, z1, y0, y1, col, solid = true) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, cy = (y0 + y1) / 2, ax = [(x1 - x0) / 2, 0, 0], ay = [0, (y1 - y0) / 2, 0], az = [0, 0, (z1 - z0) / 2];
    if (cur) cur.m.box([cx - cur.cx, cy - H, cz - cur.cz], ax, ay, az, col);                     // building meshes are built around their own base centre
    else { const t = tile(cx, cz); t.m.box([cx, cy, cz], ax, ay, az, col); t.top = Math.max(t.top, y1); }
    if (solid) { const a = [x0, z0, x1, z1, y0, y1]; boxes.push(a); if (cur) cur.boxes.push(a); }
  };
  // shipping containers go in their own mesh so they get plain painted metal instead of windows
  const cbox = (x0, z0, x1, z1, y0, y1, col, solid = true) => {
    conts.box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2], col);
    if (solid) boxes.push([x0, z0, x1, z1, y0, y1]);
  };
  const beacon = (x, y, z) => { if (cur) { cur.beacon = [x, y, z]; return; } beacons.box([x, y, z], [0.7, 0, 0], [0, 0.7, 0], [0, 0, 0.7], [1, 0.12, 0.08]); };

  // ---- street level: a paved slab per tile, streets come from the shader
  const sx0 = -141.5, sx1 = 141.5, sz0 = -416.5, sz1 = -203.5;
  for (let ti = -3; ti <= 2; ti++) for (let tj = -4; tj <= 0; tj++) {
    const x0 = Math.max(24 + BLOCK * ti, sx0), x1 = Math.min(24 + BLOCK * (ti + 1), sx1);
    const z0 = Math.max(-254 + BLOCK * tj, sz0), z1 = Math.min(-254 + BLOCK * (tj + 1), sz1);
    if (x1 > x0 && z1 > z0) box(x0, z0, x1, z1, H - 0.4, H + 0.06, [1, 1, 1], false);
  }

  // concrete quay wall around the whole plateau (the terrain behind it is a bare cliff); gaps where the piers leave the quay.
  // cut into 28 m pieces so each one lives inside the culling sphere of the tile it is baked into
  {
    const wy0 = -10, wc = [0.58, 0.58, 0.6], a = 1.5, b = 3.2;
    const wall = (x0, z0, x1, z1) => {
      const alongX = x1 - x0 >= z1 - z0, len = alongX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.ceil(len / 28));
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        if (alongX) box(x0 + (x1 - x0) * t0, z0, x0 + (x1 - x0) * t1, z1, wy0, H, wc, false);
        else box(x0, z0 + (z1 - z0) * t0, x1, z0 + (z1 - z0) * t1, wy0, H, wc, false);
      }
    };
    wall(CITY.x0 - b, CITY.z0 - b, CITY.x1 + b, CITY.z0 - a);                                    // south
    wall(CITY.x0 - b, CITY.z0 - a, CITY.x0 - a, CITY.z1 + a);                                    // west
    wall(CITY.x1 + a, CITY.z0 - a, CITY.x1 + b, CITY.z1 + a);                                    // east
    const gaps = CITY.piers.map((p) => [p - CITY.pierW / 2 - 1, p + CITY.pierW / 2 + 1]);
    let x = CITY.x0 - b;
    for (const [g0, g1] of [...gaps, [CITY.x1 + b, CITY.x1 + b]]) { if (g0 > x) wall(x, CITY.z1 + a, g0, CITY.z1 + b); x = g1; }    // north, between the piers
  }
  const GLASS = [[0.22, 0.34, 0.46], [0.18, 0.27, 0.38], [0.26, 0.4, 0.44], [0.14, 0.2, 0.28]];
  const STONE = [[0.7, 0.67, 0.6], [0.62, 0.62, 0.64], [0.78, 0.72, 0.62], [0.55, 0.5, 0.46], [0.8, 0.78, 0.72]];
  const PASTEL = [[0.85, 0.75, 0.6], [0.8, 0.6, 0.55], [0.7, 0.78, 0.65], [0.85, 0.85, 0.78], [0.65, 0.7, 0.8]];

  const skyscraper = (cx, cz, w, h, col) => {
    const pod = Math.min(h * 0.12, 12), podW = w + 8;
    begin(cx, cz, podW, podW, h + 30);
    box(cx - podW / 2, cz - podW / 2, cx + podW / 2, cz + podW / 2, H, H + pod, pick(STONE));       // podium
    const hh = h * 0.68;
    box(cx - w / 2, cz - w / 2, cx + w / 2, cz + w / 2, H + pod, H + hh, col);                         // main shaft
    const w2 = w * rr(0.55, 0.72);
    box(cx - w2 / 2, cz - w2 / 2, cx + w2 / 2, cz + w2 / 2, H + hh, H + h, col);                       // setback crown
    if (h > 95) {
      const sp = rr(14, 30);
      box(cx - 0.6, cz - 0.6, cx + 0.6, cz + 0.6, H + h, H + h + sp, [0.7, 0.7, 0.72], false);       // spire
      beacon(cx, H + h + sp, cz);
    } else if (h > 60) beacon(cx, H + h + 1, cz);
    box(cx - 3, cz - 3, cx + 3, cz + 3, H + h, H + h + 3, [0.5, 0.5, 0.52], false);                   // plant room
    end();
  };
  const midrise = (x0, z0, w, d, h, col) => {
    begin(x0 + w / 2, z0 + d / 2, w, d, h);
    box(x0, z0, x0 + w, z0 + d, H, H + h, col);
    box(x0 + w * 0.3, z0 + d * 0.3, x0 + w * 0.5, z0 + d * 0.5, H + h, H + h + 2.5, [0.5, 0.5, 0.52], false);
    end();
  };
  const house = (x0, z0, w, d, h, col) => {
    begin(x0 + w / 2, z0 + d / 2, w, d, h);
    box(x0, z0, x0 + w, z0 + d, H, H + h, col);
    box(x0 - 0.4, z0 - 0.4, x0 + w + 0.4, z0 + d + 0.4, H + h, H + h + 0.5, [0.45, 0.3, 0.26], false);     // roof slab
    end();
  };
  const tree = (x, z) => {
    box(x - 0.3, z - 0.3, x + 0.3, z + 0.3, H, H + 3, [0.35, 0.25, 0.15], false);
    const s = rr(1.6, 2.6);
    box(x - s, z - s, x + s, z + s, H + 2.5, H + 2.5 + s * 2, [0.2 + R() * 0.1, 0.55 + R() * 0.2, 0.2], false);
  };

  // ---- the blocks
  for (let i = -2; i <= 2; i++) for (let j = 0; j <= 3; j++) {
    const cx = i * BLOCK, cz = -230 - j * BLOCK, x0 = cx - 15, z0 = cz - 15;     // 30 m of buildable ground, streets and pavements around it
    if (j === 0) continue;                                                       // the port row is dressed below
    const downtown = Math.abs(i) <= 1 && j >= 2, core = i === 0 && j >= 2;
    if (i === 0 && j === 1) {                                                    // central plaza
      for (let k = 0; k < 22; k++) tree(cx + rr(-14, 14), cz + rr(-14, 14));
      box(cx - 4, cz - 4, cx + 4, cz + 4, H, H + 0.5, [0.55, 0.6, 0.65], false);
      continue;
    }
    if (downtown) {
      if (R() < 0.3 && !core) { skyscraper(cx - 8, cz, 14, rr(70, 110), pick(GLASS)); skyscraper(cx + 9, cz + 2, 12, rr(60, 100), pick(GLASS)); }
      else skyscraper(cx, cz, rr(18, 24), core ? rr(130, 190) : rr(85, 135), pick(GLASS));
    } else if (Math.abs(i) === 2 && j >= 2) {                                    // residential edge
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) house(x0 + a * 10.5, z0 + b * 10.5, 8.5, 8.5, rr(6, 13), pick(PASTEL));
    } else {                                                                     // mid-rise: four plots
      for (const [ox, oz] of [[0, 0], [16, 0], [0, 16], [16, 16]]) midrise(x0 + ox, z0 + oz, 13, 13, rr(14, 46), R() < 0.5 ? pick(STONE) : pick(GLASS));
    }
  }

  // ---- the port: warehouses, container yard, cranes, quay furniture and a moored ship
  const CONT = [[0.75, 0.2, 0.15], [0.15, 0.35, 0.7], [0.85, 0.6, 0.12], [0.2, 0.55, 0.3], [0.8, 0.8, 0.78], [0.45, 0.2, 0.55], [0.1, 0.5, 0.55]];
  for (const i of [-2, 2]) {                                                     // warehouses at the ends of the row
    const cx = i * BLOCK, cz = -230;
    begin(cx, cz, 34, 28, 11);
    box(cx - 17, cz - 14, cx + 17, cz + 3, H, H + 11, [0.62, 0.64, 0.62]);
    box(cx - 17, cz + 4, cx + 17, cz + 14, H, H + 8, [0.7, 0.62, 0.55]);
    end();
  }
  for (const i of [-1, 0, 1]) {                                                  // container yard
    const cx = i * BLOCK;
    for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) {
      const stack = 1 + Math.floor(R() * 4), x0 = cx - 15 + a * 6.2, z0 = -243 + b * 8.4 + (b > 1 ? 3 : 0);
      for (let s = 0; s < stack; s++) cbox(x0, z0, x0 + 5.8, z0 + 2.45, H + s * 2.6, H + (s + 1) * 2.6, pick(CONT));
    }
  }
  // gantry cranes on the quay edge
  for (const cx of [-72, 0, 72]) {
    const z = CITY.z1 - 5, legs = [cx - 8, cx + 8];
    for (const lx of legs) { cbox(lx - 0.9, z - 5, lx + 0.9, z - 3.2, H, H + 34, [0.9, 0.55, 0.1]); cbox(lx - 0.9, z + 3.2, lx + 0.9, z + 5, H, H + 34, [0.9, 0.55, 0.1]); }
    cbox(cx - 10, z - 5, cx + 10, z + 5, H + 34, H + 36.5, [0.95, 0.6, 0.12], false);                  // portal beam
    cbox(cx - 1.4, z + 5, cx + 1.4, z + 52, H + 36, H + 38.4, [0.95, 0.6, 0.12], false);               // boom over the water
    cbox(cx - 1.4, z - 40, cx + 1.4, z - 5, H + 36, H + 38.4, [0.95, 0.6, 0.12], false);               // backstay
    cbox(cx - 3, z + 8, cx + 3, z + 14, H + 30, H + 36, [0.3, 0.3, 0.32], false);                       // trolley and cab
    beacon(cx, H + 38.8, z + 52);
  }
  // quay bollards, lamp posts and a harbour office
  for (let x = -128; x <= 128; x += 8) if (Math.abs(((x + 4) % 64) - 32) > 14) cbox(x - 0.4, CITY.z1 - 3.6, x + 0.4, CITY.z1 - 2.8, H, H + 0.7, [0.15, 0.15, 0.15], false);
  for (let x = -120; x <= 120; x += 24) { cbox(x - 0.15, -207.5, x + 0.15, -207.2, H, H + 7.5, [0.25, 0.25, 0.27], false); cbox(x - 0.8, -207.9, x + 0.8, -207.2, H + 7.2, H + 7.6, [1, 0.95, 0.8], false); }
  begin(0, -216, 24, 12, 15);
  box(-12, -222, 12, -210, H, H + 9, [0.85, 0.82, 0.75]);
  box(-4, -216, 4, -212, H + 9, H + 15, [0.7, 0.72, 0.75]);
  end();
  // a container ship alongside, between the two eastern piers
  {
    const cx = 64, z0 = -196, z1 = -118, y0 = -3, deck = 3.4;
    cbox(cx - 10, z0, cx + 10, z1, y0, deck, [0.45, 0.1, 0.1]);                 // hull
    cbox(cx - 10.2, z0, cx + 10.2, z1, y0, 0.2, [0.12, 0.1, 0.1], false);       // boot topping
    for (let a = 0; a < 3; a++) for (let b = 0; b < 8; b++) {
      const stack = 1 + Math.floor(R() * 3);
      for (let s = 0; s < stack; s++) cbox(cx - 8.4 + a * 5.7, z0 + 4 + b * 7, cx - 8.4 + a * 5.7 + 5.4, z0 + 4 + b * 7 + 6.2, deck + s * 2.6, deck + (s + 1) * 2.6, pick(CONT), false);
    }
    cbox(cx - 7, z1 - 16, cx + 7, z1 - 2, deck, deck + 15, [0.92, 0.92, 0.9]);       // bridge block
    cbox(cx - 5, z1 - 14, cx + 5, z1 - 8, deck + 15, deck + 19, [0.85, 0.85, 0.85], false);
    cbox(cx - 1.2, z1 - 6, cx + 1.2, z1 - 3, deck + 19, deck + 24, [0.15, 0.15, 0.15], false);   // funnel
  }

  // ---- finalize: one static per tile, with an explicit culling sphere
  const bigChunks = {};
  for (const [key, t] of tiles) {
    const name = 'city_' + key, chunk = 'big:' + key;
    meshes[name] = t.m;
    const cx = 24 + BLOCK * (t.ti + 0.5), cz = -254 + BLOCK * (t.tj + 0.5), cy = t.top / 2;
    bigChunks[chunk] = { c: [cx, cy, cz], half: BLOCK / 2, r: Math.hypot(BLOCK * 0.75, cy) + 6 };
    statics.push({ mesh: name, chunk, data: inst([0, 0, 0], 1, 0, 0, 0, 0, [1, 1, 1], 0, MAT.CITY) });
  }
  // one static per building, with its own culling sphere; rubble piles for the fallen
  for (const b of blds) {
    const name = 'bld' + b.k, chunk = 'big:b' + b.k, half = Math.max(b.w, b.d) / 2;
    meshes[name] = b.m;
    bigChunks[chunk] = { c: [b.cx, H + b.h / 2, b.cz], half: half + 2, r: Math.hypot(half + 6, b.h / 2 + 6) };
    b.inst = inst([b.cx, H, b.cz], 1, 0, 0, 0, 0, [1, 1, 1], 0, MAT.CITY);
    statics.push({ mesh: name, chunk, data: b.inst });
  }
  for (let v = 0; v < 2; v++) {
    const rm = new Mesh(), Rr = mulberry(31 + v);
    for (let k = 0; k < 16; k++) {
      const a = Rr() * 6.28, hx = 0.12 + Rr() * 0.3, hz = 0.12 + Rr() * 0.3, hy = 0.05 + Rr() * 0.17, g = 0.5 + Rr() * 0.25;
      rm.box([(Rr() - 0.5) * 1.6, hy * 0.6, (Rr() - 0.5) * 1.6], [Math.cos(a) * hx, 0, Math.sin(a) * hx], [0, hy, 0], [-Math.sin(a) * hz, 0, Math.cos(a) * hz], [g, g * 0.97, g * 0.92]);
    }
    meshes['rubble' + v] = rm;
  }
  if (beacons.count) {
    meshes.cityLights = beacons;
    bigChunks['big:lights'] = { c: [0, 100, -300], half: 160, r: 260 };
    statics.push({ mesh: 'cityLights', chunk: 'big:lights', data: inst([0, 0, 0], 1, 0, 0, 0, 0, [1, 1, 1], 0, MAT.PAINT, 2.2) });
  }
  if (conts.count) {
    meshes.cityConts = conts;
    bigChunks['big:conts'] = { c: [0, 20, -230], half: 160, r: 260 };
    statics.push({ mesh: 'cityConts', chunk: 'big:conts', data: inst([0, 0, 0], 1, 0, 0, 0, 0, [1, 1, 1], 0, MAT.PAINT) });
  }
  // a car (about 4.2 m long, facing +z) and a pedestrian; traffic.js draws and moves them. The instance tint colours the body or shirt.
  {
    const cm = new Mesh(), W = [1, 1, 1];
    cm.box([0, 0.62, 0], [0.9, 0, 0], [0, 0.3, 0], [0, 0, 2.1], W);
    cm.box([0, 1.15, -0.2], [0.78, 0, 0], [0, 0.28, 0], [0, 0, 1.05], [0.5, 0.58, 0.68]);
    for (const sx of [-0.95, 0.95]) for (const sz of [-1.3, 1.3]) cm.box([sx, 0.34, sz], [0.12, 0, 0], [0, 0.34, 0], [0, 0, 0.34], [0.04, 0.04, 0.04]);
    meshes.car = cm;
    const pm = new Mesh();
    for (const sx of [-0.1, 0.1]) pm.box([sx, 0.42, 0], [0.09, 0, 0], [0, 0.42, 0], [0, 0, 0.11], [0.12, 0.12, 0.18]);
    pm.box([0, 1.15, 0], [0.2, 0, 0], [0, 0.33, 0], [0, 0, 0.12], W);
    pm.box([0, 1.68, 0], [0.12, 0, 0], [0, 0.13, 0], [0, 0, 0.12], [0.95, 0.75, 0.6]);
    meshes.person = pm;
  }
  if (typeof kaijuMeshes === 'function') kaijuMeshes(meshes);
  return { boxes, bigChunks, buildings: blds };
}
