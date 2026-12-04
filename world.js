// Procedural world: seabed, reef, kelp, wreck, creatures. Everything is generated in code.
'use strict';

const ISLAND = { x: -140, z: -50 };      // the green island with the farm animals
// the coastal city (boss version only): a flat plateau south of the home reef, with a port on its north coast
const CITY = { x0: -140, x1: 140, z0: -415, z1: -205, h: CITY_TOP, piers: [-96, -32, 32, 96], pierLen: 100, pierW: 10 };
const sdCity = (x, z) => {                 // signed distance to the city rectangle, negative inside
  const dx = Math.max(CITY.x0 - x, x - CITY.x1), dz = Math.max(CITY.z0 - z, z - CITY.z1);
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
};
const PLAY_R = 460 * MAPK;           // diver boundary radius
const CHUNK = 16;
let DETAIL = 0.7, FAR = false;   // mesh tessellation; far copies are built with FAR set
const MAT = { SAND: 0, ROCK: 1, PLANT: 2, CREATURE: 3, WRECK: 4, RELIC: 5, PAINT: 6, CITY: 7 };
const ANIM = { NONE: 0, SWAY: 1, FISH: 2, WING: 3, JELLY: 5 };

const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  scl: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// deterministic RNG so the world is the same every visit
function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash3i(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise3d(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const c = (i, j, k) => hash3i(xi + i, yi + j, zi + k);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), fx), lerp(c(0, 1, 0), c(1, 1, 0), fx), fy),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), fx), lerp(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}
function fbm(x, z, oct = 4) {
  let s = 0, a = 0.5;
  for (let i = 0; i < oct; i++) { s += a * noise3d(x, i * 7.31, z); x *= 2.03; z *= 2.03; a *= 0.5; }
  return s;
}

// ---------------------------------------------------------------- seabed height (y, negative = below sea)
function floorY(x, z) {
  if (LANDMAP) return 2.6 + (fbm(x * 0.012, z * 0.012, 3) - 0.5) * 0.9;        // the land arena: flat, with the faintest swell so it does not look like a plane
  let d = 8.5 + (fbm(x * 0.028, z * 0.028) - 0.5) * 8 + (fbm(x * 0.11, z * 0.11, 3) - 0.5) * 1.8;
  d -= 3.2 * Math.exp(-((x - 2) ** 2 + (z - 20) ** 2) / 420);        // shallow reef garden
  d += 6.5 * Math.exp(-((x + 55) ** 2 + (z - 12) ** 2) / 900);       // kelp basin
  d += 9.5 * Math.exp(-((x - 32) ** 2 + (z + 46) ** 2) / 800);       // wreck hollow
  d += 6 * Math.exp(-((x + 32) ** 2 + (z + 55) ** 2) / 700);         // arches
  const drop = smooth(48, 70, x + (fbm(z * 0.05, 3.1) - 0.5) * 22 + z * 0.15);
  d += drop * (22 + (fbm(x * 0.06, z * 0.06) - 0.5) * 12);           // the drop-off
  const r = Math.hypot(x, z);
  // rolling outer banks and canyons beyond the home reef
  const outer = smooth(95, 150, r);
  d += outer * ((fbm(x * 0.017 + 5, z * 0.017) - 0.45) * 26);
  d += smooth(WORLD - 24, WORLD, r) * 10;
  // each lair gets the depth its monster needs
  const basin = (c, depth, inner, outerR) => { const k = 1 - smooth(inner, outerR, Math.hypot(x - c.x, z - c.z)); if (k > 0) d = lerp(d, depth + (fbm(x * 0.13, z * 0.13, 2) - 0.4) * 2.5, k); };
  basin(STRAIT, 10, 30, 60); basin(SIRENS, 12, 24, 55); basin(ISLE, 32, 45, 80); basin(LEV_AT, 36, 40, 80); basin(TIA_HOME, 30, 45, 80);
  // the abyss: a great pit with a flat floor where the sunken city lies
  const ad = Math.hypot(x - ABYSS.x, z - ABYSS.z) + (fbm(x * 0.06, z * 0.06 + 9, 3) - 0.5) * 14;
  d += (1 - smooth(34, 100, ad)) * 55;
  d = lerp(d, ABYSS.depth + (fbm(x * 0.2, z * 0.2, 2) - 0.4) * 0.8, 1 - smooth(30, 50, ad));
  // the trench the Kraken prowls
  const kd = Math.hypot(x - TRENCH.x, z - TRENCH.z) + (fbm(x * 0.07 + 4, z * 0.07, 3) - 0.5) * 18;
  d = lerp(d, TRENCH.depth + (fbm(x * 0.15, z * 0.15, 2) - 0.4) * 3, 1 - smooth(24, 72, kd));
  let base = -Math.max(d, 3.0);
  if (OHNO) base = cityTerrain(x, z, base);
  if (Math.abs(x - ISLAND.x) > 70 || Math.abs(z - ISLAND.z) > 70) return base;
  const id = Math.hypot(x - ISLAND.x, z - ISLAND.z) + (fbm(x * 0.07 + 3, z * 0.07 + 8, 3) - 0.5) * 14;
  const ik = 1 - smooth(22, 60, id);
  if (ik <= 0) return base;
  return lerp(base, Math.max(2.2, 3 + (fbm(x * 0.05 + 5, z * 0.05, 3) - 0.3) * 7), ik);
}
// city plateau with a steep quay wall, plus the piers that reach out from the north coast
function cityTerrain(x, z, base) {
  const sd = sdCity(x, z);
  if (sd > 60) return base;
  let y = lerp(base, CITY.h, 1 - smooth(1.5, 3, sd));          // a near-vertical quay wall; city.js faces it with concrete
  if (z > CITY.z1 - 6 && z < CITY.z1 + CITY.pierLen + 4) for (const px of CITY.piers) {
    const dd = Math.max(Math.abs(x - px) - CITY.pierW / 2, z - (CITY.z1 + CITY.pierLen));
    if (dd < 2) y = lerp(y, lerp(CITY.h, 3, smooth(CITY.z1 + 2, CITY.z1 + 88, z)), 1 - smooth(0, 1.2, dd));   // each pier ramps down from the quay to a low landing
  }
  return y;
}
function floorNormal(x, z) {
  const e = 0.5;
  return V3.norm([floorY(x - e, z) - floorY(x + e, z), 2 * e, floorY(x, z - e) - floorY(x, z + e)]);
}

// ---------------------------------------------------------------- mesh builder
class Mesh {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  get count() { return this.p.length / 3; }
  vert(p, n, c, w = 0) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2], w); return this.count - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // grid of (nu+1)x(nv+1) vertices from fn(u,v) -> {p, c, w}; normals derived from neighbours
  surface(nu, nv, fn) {
    nu = Math.max(3, Math.round(nu * DETAIL));
    const base = this.count, pts = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(fn(i / nu, j / nv, i, j));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i;
      this.quad(a, a + 1, a + nu + 2, a + nu + 1);
    }
    for (const q of pts) this.vert(q.p, [0, 0, 0], q.c, q.w || 0);
    const first = this.i.length - nu * nv * 6;
    this.computeNormals(first, base);
    // weld seam normals when the u direction closes on itself
    for (let j = 0; j <= nv; j++) {
      const a = base + j * (nu + 1), b = a + nu;
      if (Math.hypot(this.p[a * 3] - this.p[b * 3], this.p[a * 3 + 1] - this.p[b * 3 + 1], this.p[a * 3 + 2] - this.p[b * 3 + 2]) < 1e-4)
        for (let k = 0; k < 3; k++) this.n[a * 3 + k] = this.n[b * 3 + k] = (this.n[a * 3 + k] + this.n[b * 3 + k]) / 2;
    }
  }
  computeNormals(firstIndex, firstVert) {
    const P = this.p, N = this.n;
    for (let t = firstIndex; t < this.i.length; t += 3) {
      const [a, b, c] = [this.i[t], this.i[t + 1], this.i[t + 2]];
      const pa = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]];
      const f = V3.cross(V3.sub([P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], pa), V3.sub([P[c * 3], P[c * 3 + 1], P[c * 3 + 2]], pa));
      for (const v of [a, b, c]) { N[v * 3] += f[0]; N[v * 3 + 1] += f[1]; N[v * 3 + 2] += f[2]; }
    }
    for (let v = firstVert; v < this.count; v++) {
      const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1;
      N[v * 3] /= l; N[v * 3 + 1] /= l; N[v * 3 + 2] /= l;
    }
  }
  tube(path, radii, sides, color, weights) {
    const rings = path.length;
    this.surface(sides, rings - 1, (u, v, i, j) => {
      const t = V3.norm(V3.sub(path[Math.min(j + 1, rings - 1)], path[Math.max(j - 1, 0)]));
      const ref = Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
      const a = V3.norm(V3.cross(ref, t)), b = V3.cross(t, a);
      const ang = -u * Math.PI * 2, r = radii[j];
      return {
        p: V3.add(path[j], V3.add(V3.scl(a, Math.cos(ang) * r), V3.scl(b, Math.sin(ang) * r))),
        c: typeof color === 'function' ? color(j / (rings - 1)) : color,
        w: weights ? weights[j] : 0,
      };
    });
  }
  ellipsoid(c, r, color, nu = 14, nv = 10, disp = null, w = 0) {
    nv = Math.max(3, Math.round(nv * DETAIL));
    this.surface(nu, nv, (u, v) => {
      const th = (1 - v) * Math.PI, ph = u * Math.PI * 2;
      const n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
      const k = disp ? disp(n) : 1;
      return { p: [c[0] + n[0] * r[0] * k, c[1] + n[1] * r[1] * k, c[2] + n[2] * r[2] * k], c: typeof color === 'function' ? color(n, k) : color, w };
    });
  }
  // flat-shaded box with arbitrary axes
  box(c, ax, ay, az, color) {
    const faces = [[ax, ay, az], [V3.scl(ax, -1), az, ay], [ay, az, ax], [V3.scl(ay, -1), ax, az], [az, ax, ay], [V3.scl(az, -1), ay, ax]];
    for (const [n, a, b] of faces) {
      const nn = V3.norm(n);
      const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => this.vert(V3.add(V3.add(c, n), V3.add(V3.scl(a, s), V3.scl(b, t))), nn, color));
      this.quad(k[0], k[1], k[2], k[3]);
    }
  }
  // thin double-sided blade (fins, leaves)
  fin(pts, color, w = 0) {
    const n = V3.norm(V3.cross(V3.sub(pts[1], pts[0]), V3.sub(pts[pts.length - 1], pts[0])));
    const ids = pts.map((p) => this.vert(p, n, color, w));
    for (let i = 1; i < ids.length - 1; i++) this.tri(ids[0], ids[i], ids[i + 1]);
  }
  pack() {
    const v = new Float32Array(this.count * 10);
    for (let k = 0; k < this.count; k++) {
      v.set([this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2], this.n[k * 3], this.n[k * 3 + 1], this.n[k * 3 + 2],
        this.c[k * 4], this.c[k * 4 + 1], this.c[k * 4 + 2], this.c[k * 4 + 3]], k * 10);
    }
    return { v, i: new Uint32Array(this.i) };
  }
}

// ---------------------------------------------------------------- terrain chunks
function terrainMesh(cx, cz, N) {
  const m = new Mesh();
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = cx + i / N * CHUNK, z = cz + j / N * CHUNK;
    const y = floorY(x, z), k = 1 - smooth(28, 58, -y) * 0.62, g = smooth(0.4, 1.8, y);   // grass above the beach
    let col = [k * (1 - g * 0.45), k * (1 + g * 0.45), k * (1.05 - g * 0.6)];
    if (LANDMAP) { const gr = smooth(0.35, 0.65, fbm(x * 0.02, z * 0.02, 3)); col = [lerp(0.72, 0.32, gr), lerp(0.56, 0.78, gr), lerp(0.36, 0.22, gr)]; }          // patches of dry earth and grass
    const cc = OHNO ? 1 - smooth(10, 16, sdCity(x, z)) : 0;                       // concrete quays and verges around the city
    const sdc = OHNO ? sdCity(x, z) : 99, cp = sdc < 60 ? Math.max(cc, smooth(0.2, 1.5, y)) : cc;     // piers are concrete too
    if (cp > 0) col = col.map((c, i) => lerp(c, [0.62, 0.62, 0.64][i] * k, cp));
    m.vert([x, y, z], floorNormal(x, z), col);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i;
    m.quad(a, a + N + 1, a + N + 2, a + 1);
  }
  // skirts hide the cracks between neighbouring levels of detail
  for (const edge of [(i) => i, (i) => N * (N + 1) + i, (i) => i * (N + 1), (i) => i * (N + 1) + N]) {
    const low = [];
    for (let i = 0; i <= N; i++) {
      const v = edge(i), p = m.p.slice(v * 3, v * 3 + 3);
      low.push(m.vert([p[0], p[1] - 1.2, p[2]], m.n.slice(v * 3, v * 3 + 3), m.c.slice(v * 4, v * 4 + 3)));
    }
    for (let i = 0; i < N; i++) m.quad(edge(i), edge(i + 1), low[i + 1], low[i]);
  }
  return m;
}

// ---------------------------------------------------------------- prop meshes (unit sized)
function rockMesh(seed) {
  const m = new Mesh();
  m.ellipsoid([0, 0, 0], [1, 0.75, 1], [1, 1, 1], 22, 16, (n) => {
    const a = noise3d(n[0] * 1.7 + seed, n[1] * 1.7, n[2] * 1.7), b = noise3d(n[0] * 4.5, n[1] * 4.5 + seed, n[2] * 4.5);
    return 0.62 + a * 0.62 + (b - 0.5) * 0.28;
  });
  return m;
}
function branchCoral(seed) {
  const m = new Mesh(), R = mulberry(seed);
  const grow = (p, dir, r, depth) => {
    const L = 0.22 + R() * 0.14;
    const mid = V3.add(V3.add(p, V3.scl(dir, L * 0.5)), [(R() - 0.5) * 0.07, 0.02, (R() - 0.5) * 0.07]);
    const end = V3.add(mid, V3.scl(V3.norm([dir[0], dir[1] + 0.45, dir[2]]), L * 0.5));
    const tip = depth <= 0;
    m.tube(FAR ? [p, end] : [p, mid, end], FAR ? [r, tip ? r * 0.55 : r * 0.7] : [r, r * 0.85, tip ? r * 0.55 : r * 0.7], 6, (t) => (tip ? [1 + t * 0.5, 1 + t * 0.5, 1 + t * 0.5] : [1, 1, 1]), null);
    if (tip) return;
    const n = 2 + (R() < 0.35 ? 1 : 0);
    for (let k = 0; k < n; k++) grow(end, V3.norm([dir[0] + (R() - 0.5) * 1.7, dir[1] + R() * 0.4, dir[2] + (R() - 0.5) * 1.7]), r * 0.73, depth - 1);
  };
  for (let k = 0; k < 3; k++) grow([0, -0.05, 0], V3.norm([(R() - 0.5), 0.9, (R() - 0.5)]), 0.11, 3);
  return m;
}
function brainCoral() {
  const m = new Mesh();
  m.ellipsoid([0, 0.15, 0], [0.55, 0.42, 0.55], (n) => {
    const g = Math.sin(noise3d(n[0] * 3.2, n[1] * 3.2, n[2] * 3.2) * 38);
    const s = 0.65 + 0.55 * smooth(-0.3, 0.6, g); return [s, s, s];
  }, 48, 30, (n) => 1 + 0.035 * Math.sin(noise3d(n[0] * 3.2, n[1] * 3.2, n[2] * 3.2) * 38));
  return m;
}
function fanCoral(seed) {
  const m = new Mesh(), R = mulberry(seed);
  const grow = (p, ang, r, depth) => {
    const L = 0.17 + R() * 0.08;
    const e = [p[0] + Math.sin(ang) * L, p[1] + Math.cos(ang) * L, p[2] + (R() - 0.5) * 0.04];
    if (!FAR || depth > 0) m.tube([p, e], [r, r * (FAR && depth === 1 ? 1.1 : 0.75)], 4, [1, 1, 1], [clamp(p[1], 0, 1) * 0.5, clamp(e[1], 0, 1) * 0.5]);
    if (depth > 0) { grow(e, ang - 0.25 - R() * 0.4, r * 0.75, depth - 1); grow(e, ang + 0.25 + R() * 0.4, r * 0.75, depth - 1); if (R() < 0.4) grow(e, ang + (R() - 0.5) * 0.2, r * 0.6, depth - 1); }
  };
  grow([0, -0.05, 0], 0, 0.035, 5);
  return m;
}
function tubeSponge(seed) {
  const m = new Mesh(), R = mulberry(seed);
  for (let k = 0; k < 6; k++) {
    const x = (R() - 0.5) * 0.45, z = (R() - 0.5) * 0.45, h = 0.3 + R() * 0.6, r = 0.05 + R() * 0.05;
    const lean = [(R() - 0.5) * 0.2, 0, (R() - 0.5) * 0.2];
    const path = [0, 0.35, 0.7, 0.95, 1].map((t) => [x + lean[0] * t, h * t - 0.05, z + lean[2] * t]);
    m.tube(path, [r * 0.7, r, r * 1.1, r * 1.3, r * 1.15], 10, (t) => [0.7 + t * 0.5, 0.7 + t * 0.5, 0.7 + t * 0.5]);
    m.tube([path[4], [path[4][0], path[4][1] - h * 0.3, path[4][2]]], [r * 1.1, r * 0.6], 10, [0.18, 0.18, 0.18]);
  }
  return m;
}
function anemone(seed) {
  const m = new Mesh(), R = mulberry(seed);
  m.ellipsoid([0, 0.04, 0], [0.2, 0.12, 0.2], [0.5, 0.35, 0.35], 12, 8);
  for (let k = 0; k < (FAR ? 18 : 40); k++) {
    const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 0.17, h = 0.2 + R() * 0.18;
    const s = [Math.cos(a) * rr, 0.1, Math.sin(a) * rr];
    const e = [s[0] * 2.1, 0.1 + h, s[2] * 2.1];
    const mid = [(s[0] + e[0]) / 2, 0.1 + h * 0.65, (s[2] + e[2]) / 2];
    m.tube([s, mid, e], FAR ? [0.03, 0.022, 0.024] : [0.019, 0.015, 0.017], 5, (t) => [1, 0.8 + t * 0.4, 0.9 + t * 0.3], [0.1, 0.5, 1]);
  }
  return m;
}
function starfish() {
  const m = new Mesh();
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2;
    const p = [0, 0.3, 0.65, 1].map((t) => [Math.cos(a) * t * 0.5, 0.05 - t * 0.03, Math.sin(a) * t * 0.5]);
    m.tube(p, [0.1, 0.07, 0.045, 0.012], 7, [1, 1, 1]);
  }
  return m;
}
function kelp(seed) {           // unit height, scaled per instance
  const m = new Mesh(), R = mulberry(seed), SEG = 22;
  const path = [], rad = [], w = [];
  for (let j = 0; j <= SEG; j++) {
    const t = j / SEG;
    path.push([Math.sin(t * 7 + seed) * 0.025, t, Math.cos(t * 5 + seed) * 0.025]); rad.push(0.006 * (1.2 - t * 0.6)); w.push(t);
  }
  m.tube(path, rad, 5, [0.5, 0.45, 0.15], w);
  for (let k = 2; k < SEG; k++) {
    const p = path[k], a = k * 2.4 + R(), t = k / SEG;
    const d = [Math.cos(a), 0, Math.sin(a)], s = [-d[2], 0, d[0]];
    const L = 0.09 + R() * 0.05;
    const at = (u, side) => [p[0] + d[0] * L * u + s[0] * side, p[1] + u * 0.055 + Math.sin(u * 9 + k) * 0.004, p[2] + d[2] * L * u + s[2] * side];
    const col = [0.75 + R() * 0.3, 0.7 + R() * 0.2, 0.18];
    m.fin([at(0, 0), at(0.3, 0.014), at(0.7, 0.016), at(1, 0), at(0.7, -0.012), at(0.3, -0.011)], col, t);
  }
  return m;
}
function seagrass(seed) {
  const m = new Mesh(), R = mulberry(seed);
  for (let k = 0; k < (FAR ? 10 : 20); k++) {
    const x = (R() - 0.5) * 0.9, z = (R() - 0.5) * 0.9, h = 0.25 + R() * 0.45, a = R() * 6.28, wd = FAR ? 0.022 : 0.015;
    const s = [Math.cos(a) * wd, 0, Math.sin(a) * wd], lean = [(R() - 0.5) * 0.25, 0, (R() - 0.5) * 0.25];
    const base = m.count, n = V3.norm([-s[2], 0.3, s[0]]);
    const segs = FAR ? 1 : 3;
    for (let j = 0; j <= segs; j++) {
      const t = j / segs, c = [x + lean[0] * t * t, h * t - 0.03, z + lean[2] * t * t], f = 1 - t * t * 0.8;
      const col = [0.22 + t * 0.2, 0.42 + t * 0.22, 0.1];
      m.vert(V3.add(c, V3.scl(s, f)), n, col, t); m.vert(V3.sub(c, V3.scl(s, f)), n, col, t);
    }
    for (let j = 0; j < segs; j++) { const q = base + j * 2; m.quad(q, q + 1, q + 3, q + 2); }
  }
  return m;
}
// streamlined fish body, length 1, facing +z, countershaded
function fishMesh(opt = {}) {
  const m = new Mesh();
  const o = Object.assign({ tall: 0.17, wide: 0.065, nu: 12, nv: 16, back: [0.55, 0.65, 0.8], belly: [1.25, 1.25, 1.2], stripe: true, shark: false }, opt);
  const prof = (z) => { const t = z + 0.5; return Math.max(0.04, Math.pow(Math.sin(Math.PI * clamp(t * 0.9 + 0.04, 0, 1)), 0.8) * smooth(-0.08, 0.35, t)); };
  m.surface(o.nu, o.nv, (u, v) => {
    const z = -0.38 + v * 0.88, a = -u * Math.PI * 2, r = prof(z);
    const y = Math.sin(a), x = Math.cos(a);
    const k = smooth(-0.55, 0.55, y);
    let c = [lerp(o.belly[0], o.back[0], k), lerp(o.belly[1], o.back[1], k), lerp(o.belly[2], o.back[2], k)];
    if (o.spots && y > -0.2 && noise3d(x * 5 + 3, z * 16, y * 5) > 0.72) c = [0.92, 0.92, 0.85];
    if (o.stripe && Math.abs(y) < 0.2) c = [c[0] * 1.25, c[1] * 1.2, c[2] * 0.8];
    if (z > 0.3 && z < 0.37 && y > 0.05 && y < 0.55 && Math.abs(x) > 0.6) c = [0.03, 0.03, 0.04];
    return { p: [x * r * o.wide, y * r * o.tall, z], c };
  });
  const fc = o.back;
  m.fin([[0, 0.01, -0.36], [0, o.tall * (o.shark ? 1.9 : 1.05), -0.55 - (o.shark ? 0.06 : 0)], [0, 0, -0.45], [0, -o.tall * (o.shark ? 0.9 : 1.05), -0.55]], fc);
  m.fin([[0, o.tall * 0.8, 0.12], [0, o.tall * (o.shark ? 2.1 : 1.45), -0.06], [0, o.tall * 0.55, -0.12]], fc);
  m.fin([[0, -o.tall * 0.7, -0.08], [0, -o.tall * 1.2, -0.24], [0, -o.tall * 0.4, -0.24]], fc);
  for (const s of [-1, 1]) m.fin([[s * o.wide * 0.8, -o.tall * 0.35, 0.2], [s * (o.wide + (o.shark ? 0.2 : 0.07)), -o.tall * (o.shark ? 0.9 : 0.55), 0.02], [s * o.wide * 0.7, -o.tall * 0.4, 0.06]], fc);
  return m;
}
function mantaMesh() {          // wingspan 2 (x), facing +z
  const m = new Mesh();
  for (const side of [1, -1]) {   // top and bottom skins
    m.surface(30, 14, (u, v) => {
      const x = u * 2 - 1, ax = Math.abs(x);
      const lead = 0.42 - Math.pow(ax, 1.5) * 0.55, trail = -0.34 + Math.pow(ax, 0.7) * 0.2 - ax * 0.1;
      const z = lerp(trail, Math.max(lead, trail + 0.005), v);
      const th = 0.12 * Math.pow(Math.max(0, 1 - ax * 1.25), 1.6) * Math.sin(Math.PI * clamp(v, 0.02, 0.98)) + 0.006 * (1 - ax);
      const dark = side > 0 ? (noise3d(x * 5, v * 5, 1) > 0.72 && ax < 0.5 ? [0.35, 0.37, 0.42] : [0.07, 0.09, 0.13]) : [0.85, 0.87, 0.88];
      return { p: [side > 0 ? x : x, th * side, z], c: dark };
    });
  }
  m.tube([[0, 0, -0.3], [0, 0, -0.7], [0, 0, -1.1]], [0.025, 0.012, 0.003], 6, [0.07, 0.09, 0.12]);
  for (const s of [-1, 1]) m.tube([[s * 0.09, 0, 0.38], [s * 0.12, -0.01, 0.52], [s * 0.1, -0.03, 0.6]], [0.035, 0.022, 0.008], 6, [0.1, 0.12, 0.16]);
  return m;
}
function turtleMesh() {
  const m = new Mesh();
  m.ellipsoid([0, 0.03, 0], [0.34, 0.17, 0.44], (n) => {
    const p = Math.abs(Math.sin(n[0] * 9) * Math.sin(n[2] * 7.5));
    return n[1] > -0.1 ? (p < 0.12 ? [0.45, 0.38, 0.16] : [0.17 + p * 0.1, 0.2 + p * 0.06, 0.07]) : [0.75, 0.68, 0.4];
  }, 32, 20);
  m.ellipsoid([0, 0.05, 0.53], [0.1, 0.09, 0.14], (n) => (Math.abs(n[0]) > 0.82 && n[1] > 0.1 ? [0.02, 0.02, 0.02] : [0.35, 0.4, 0.22]));
  const skin = [0.3, 0.36, 0.2];
  for (const s of [-1, 1]) {
    m.surface(8, 3, (u, v) => ({ p: [s * (0.25 + u * 0.62), 0.0, lerp(0.16 - u * 0.28, 0.32 - u * u * 0.42, v)], c: noise3d(u * 14, v * 6, 2) > 0.6 ? [0.55, 0.55, 0.3] : skin }));
    m.surface(4, 2, (u, v) => ({ p: [s * (0.22 + u * 0.22), -0.02, lerp(-0.42 - u * 0.14, -0.28 - u * 0.2, v)], c: skin }));
  }
  return m;
}
function jellyMesh() {
  const m = new Mesh();
  m.surface(24, 10, (u, v) => {
    const th = (1 - v) * Math.PI * 0.56, ph = u * Math.PI * 2;
    const s = 0.75 + 0.3 * (Math.floor(u * 16) % 2) * (1 - v);
    return { p: [Math.sin(th) * Math.cos(ph) * 0.3, Math.cos(th) * 0.24, Math.sin(th) * Math.sin(ph) * 0.3], c: [s, s * 0.75, s] };
  });
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * 6.283;
    const pts = [0, 1, 2, 3, 4, 5].map((j) => [Math.cos(a) * 0.24 + Math.sin(j * 2 + k) * 0.03, -j * 0.17, Math.sin(a) * 0.24 + Math.cos(j * 1.7 + k) * 0.03]);
    m.tube(pts, [0.007, 0.006, 0.005, 0.004, 0.003, 0.002], 4, [0.9, 0.7, 0.95]);
  }
  return m;
}
function relicMesh() {           // golden amphora
  const m = new Mesh();
  const prof = [[0, 0.01], [0.06, 0.12], [0.2, 0.2], [0.38, 0.23], [0.55, 0.18], [0.68, 0.08], [0.82, 0.07], [0.9, 0.12], [0.93, 0.09]];
  m.surface(20, prof.length - 1, (u, v, i, j) => {
    const [y, r] = prof[j], a = -u * Math.PI * 2;
    const band = j === 3 || j === 7 ? 0.55 : 1;
    return { p: [Math.cos(a) * r, y - 0.45, Math.sin(a) * r], c: [1.0 * band, 0.68 * band, 0.18 * band] };
  });
  for (const s of [-1, 1]) m.tube([[s * 0.08, 0.36, 0], [s * 0.2, 0.37, 0], [s * 0.24, 0.22, 0], [s * 0.2, 0.08, 0]], [0.022, 0.022, 0.022, 0.022], 7, [1, 0.7, 0.2]);
  return m;
}
function boatMesh() {            // sailing dive boat, length 6 along z
  const m = new Mesh();
  m.surface(24, 16, (u, v) => {
    const z = -3 + v * 6, a = Math.PI + u * Math.PI;
    const w = 1.25 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, v - 0.4) / 0.6, 2)), 0.6) + 0.02;
    return { p: [Math.cos(a) * w, 0.35 + Math.sin(a) * 0.75 * (0.4 + 0.6 * Math.min(1, w)), z], c: Math.sin(a) < -0.45 ? [0.45, 0.05, 0.03] : [0.85, 0.85, 0.82] };
  });
  m.box([0, 0.34, -0.7], [1.2, 0, 0], [0, 0.05, 0], [0, 0, 2.2], [0.5, 0.35, 0.2]);
  m.box([0, 0.34, 1.9], [0.7, 0, 0], [0, 0.045, 0], [0, 0, 0.45], [0.5, 0.35, 0.2]);
  for (const s of [-1, 1]) m.box([s * 1.17, 0.46, -0.9], [0.07, 0, 0], [0, 0.11, 0], [0, 0, 2.05], [0.85, 0.85, 0.82]);
  m.box([0, 0.7, -1.1], [0.35, 0, 0], [0, 0.33, 0], [0, 0, 0.14], [0.9, 0.9, 0.88]);          // helm console
  m.tube([[-0.18, 1.14, -1.27], [0, 1.28, -1.27], [0.18, 1.14, -1.27], [0, 1.0, -1.27], [-0.18, 1.14, -1.27]], [0.025, 0.025, 0.025, 0.025, 0.025], 6, [0.12, 0.1, 0.08]);
  m.box([0, 0.55, -2.45], [0.8, 0, 0], [0, 0.17, 0], [0, 0, 0.22], [0.55, 0.38, 0.2]);        // stern bench
  m.box([0, 0.5, -3.18], [0.2, 0, 0], [0, 0.27, 0], [0, 0, 0.17], [0.07, 0.08, 0.1]);         // outboard
  m.tube([[0, 0.25, -3.18], [0, -0.55, -3.25]], [0.07, 0.07], 6, [0.2, 0.2, 0.22]);
  m.tube([[0, 0.35, 0.55], [0, 3.5, 0.55], [0, 6.2, 0.55]], [0.075, 0.06, 0.04], 8, [0.75, 0.76, 0.78]);   // mast
  m.tube([[0, 1.55, 0.55], [0, 1.55, -0.1]], [0.04, 0.04], 6, [0.75, 0.76, 0.78]);
  for (const s of [-1, 1]) m.tube([[s * 1.15, 0.35, 0.4], [0, 5.9, 0.55]], [0.012, 0.012], 4, [0.35, 0.36, 0.38]);
  m.tube([[0, 0.35, 2.85], [0, 5.9, 0.55]], [0.012, 0.012], 4, [0.35, 0.36, 0.38]);
  for (const s of [-1, 1]) m.tube([[s * 1.15, 0.35, -2.8], [s * 1.2, 0.85, -2.8], [s * 1.2, 0.85, -1.6]], [0.03, 0.03, 0.03], 6, [0.7, 0.72, 0.75]);
  m.tube([[0, -0.2, -2.6], [0, -1.0, -2.75]], [0.05, 0.05], 6, [0.2, 0.2, 0.22]);
  // dive ladder
  for (const s of [0.4, 0.9]) m.tube([[s, 0.5, -3.05], [s, -1.1, -3.3]], [0.025, 0.025], 6, [0.75, 0.77, 0.8]);
  for (let k = 0; k < 5; k++) m.box([0.65, 0.2 - k * 0.3, -3.1 - k * 0.047], [0.25, 0, 0], [0, 0.015, 0], [0, 0, 0.05], [0.75, 0.77, 0.8]);
  return m;
}

// mainsail with a belly, hinged at the mast (origin), boom pointing aft
function sailMesh(side) {
  const m = new Mesh();
  m.surface(14, 12, (u, v) => {
    const chord = 2.5 * (1 - v * 0.94), y = 1.55 + v * 4.5;
    const belly = Math.sin(Math.PI * Math.min(u * 1.05, 1)) * 0.34 * (1 - v * 0.7) * side;
    const stripe = v > 0.55 && v < 0.68;
    return { p: [belly, y, -u * chord], c: stripe ? [0.8, 0.16, 0.08] : [1.05, 1.02, 0.92] };
  });
  m.tube([[0, 1.5, 0], [0, 1.5, -2.55]], [0.045, 0.045], 6, [0.75, 0.76, 0.78]);
  return m;
}
function skipperMesh() {
  const m = new Mesh();
  const suit = [0.05, 0.07, 0.12], skin = [0.75, 0.5, 0.36];
  for (const s of [-1, 1]) {
    m.tube([[s * 0.13, 0, 0], [s * 0.12, 0.8, 0]], [0.08, 0.1], 7, suit);
    m.tube([[s * 0.23, 1.32, 0], [s * 0.27, 1.05, 0.2], [s * 0.15, 0.82, 0.58]], [0.07, 0.055, 0.045], 6, suit);
  }
  m.ellipsoid([0, 1.1, 0], [0.22, 0.36, 0.14], suit, 14, 10);
  m.ellipsoid([0, 1.62, 0.02], [0.12, 0.14, 0.12], skin, 12, 9);
  m.ellipsoid([0, 1.68, 0], [0.13, 0.1, 0.13], [0.85, 0.2, 0.1], 12, 8);
  m.tube([[0, 0.95, -0.2], [0, 1.45, -0.2]], [0.09, 0.09], 8, [0.8, 0.7, 0.1]);
  return m;
}

// ---------------------------------------------------------------- shipwreck (built in local space, +z = bow)
function wreckMesh(colliders, toWorld) {
  const m = new Mesh(), R = mulberry(99);
  const wood = [0.30, 0.19, 0.10], wood2 = [0.22, 0.15, 0.09], metal = [0.16, 0.18, 0.17];
  const L = 13;
  const beam = (z) => 3.2 * Math.pow(Math.max(0.03, 1 - Math.pow(Math.max(0, z / L), 2.2)), 0.7) * (z < -9 ? 1 - (-9 - z) * 0.07 : 1);
  const hull = (z, a) => [Math.cos(a) * beam(z), 3.1 - Math.sin(a) * 3.1 + Math.pow(Math.max(0, z / L), 3) * 1.2, z];
  const addCol = (p, r) => colliders.push({ p: toWorld(p), r });
  // planked hull with a breach on one side and broken planks
  const NZ = 26, NA = 18;
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NA; j++) {
    const z0 = -L + i * 2 * L / NZ, z1 = z0 + 2 * L / NZ * 0.985;
    const a0 = j / NA * Math.PI, a1 = (j + 0.9) / NA * Math.PI;
    const breach = Math.hypot((z0 + 1) / 3.4, (j - 3.5) / 4) < 1 + (R() - 0.5) * 0.5;
    if (breach || R() < 0.035) continue;
    const c = hull(z0, (a0 + a1) / 2), shade = 0.75 + R() * 0.5;
    const e1 = V3.scl(V3.sub(hull(z1, (a0 + a1) / 2), c), 0.5), mid = V3.add(c, e1);
    const e2 = V3.scl(V3.sub(hull((z0 + z1) / 2, a1), hull((z0 + z1) / 2, a0)), 0.5);
    const nrm = V3.scl(V3.norm(V3.cross(e1, e2)), 0.07);
    m.box(mid, e1, nrm, e2, [wood[0] * shade, wood[1] * shade, wood[2] * shade]);
    addCol(mid, 0.55);
  }
  for (let i = 0; i <= 12; i++) {           // ribs and deck beams
    const z = -L + 0.6 + i * 2 * L / 13;
    const path = [], rad = [];
    for (let j = 0; j <= 12; j++) { const p = hull(z, j / 12 * Math.PI); path.push([p[0] * 0.95, p[1] * 0.97 + 0.08, p[2]]); rad.push(0.12); }
    m.tube(path, rad, 6, wood2);
    if (i % 2 === 0) m.box([0, 3.0, z], [beam(z), 0, 0], [0, 0.1, 0], [0, 0, 0.14], wood2);
  }
  for (let i = 0; i < 40; i++) for (let k = -5; k <= 5; k++) {   // deck, mostly intact fore and aft
    const z = -L + 0.4 + i * 0.65, x = k * 0.58;
    if (Math.abs(x) > beam(z) - 0.25 || (z > -5 && z < 3.5 && R() < 0.85) || R() < 0.12) continue;
    const s = 0.7 + R() * 0.5, p = [x, 3.12 + Math.pow(Math.max(0, z / L), 3) * 1.1, z];
    m.box(p, [0.26, 0, 0], [0, 0.06, 0], [0, 0, 0.31], [wood[0] * s, wood[1] * s, wood[2] * s]);
    addCol(p, 0.42);
  }
  // stern cabin
  for (const [c, h] of [[[-2.1, 4.1, -9.5], [0.1, 1, 2.2]], [[2.1, 4.1, -9.5], [0.1, 1, 2.2]], [[0, 4.1, -11.8], [2.2, 1, 0.1]], [[-1.4, 4.1, -7.3], [0.7, 1, 0.1]], [[1.4, 4.1, -7.3], [0.7, 1, 0.1]], [[0, 5.2, -9.8], [2.35, 0.1, 2.1]]]) {
    m.box(c, [h[0], 0, 0], [0, h[1], 0], [0, 0, h[2]], wood);
    const nx = Math.ceil(h[0] / 0.6), ny = Math.ceil(h[1] / 0.6), nz = Math.ceil(h[2] / 0.6);
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) for (let d = 0; d < nz; d++)
      addCol([c[0] - h[0] + (a + 0.5) * 2 * h[0] / nx, c[1] - h[1] + (b + 0.5) * 2 * h[1] / ny, c[2] - h[2] + (d + 0.5) * 2 * h[2] / nz], 0.4);
  }
  for (const z of [3.5, -4]) {              // standing and fallen masts
    const top = z > 0 ? [0.2, 11.5, z + 0.5] : [4.8, 3.6, z - 6];
    const path = [0, 0.25, 0.5, 0.75, 1].map((t) => [lerp(0, top[0], t), lerp(z > 0 ? 0.5 : 3.2, top[1], t), lerp(z, top[2], t)]);
    m.tube(path, [0.3, 0.27, 0.23, 0.18, 0.12], 10, wood2);
    for (let k = 0; k <= 16; k++) { const t = k / 16; addCol([lerp(path[0][0], top[0], t), lerp(path[0][1], top[1], t), lerp(z, top[2], t)], 0.3); }
    if (z > 0) m.tube([[-2.8, 9.2, z + 0.4], [2.8, 9.0, z + 0.4]], [0.1, 0.1], 7, wood2);
  }
  for (let k = 0; k < 7; k++) {             // barrels
    const p = [(R() - 0.5) * 3, 0.75, -6 + R() * 11];
    m.tube([p, [p[0], p[1] + 0.2, p[2]], [p[0], p[1] + 0.55, p[2]], [p[0], p[1] + 0.75, p[2]]], [0.3, 0.38, 0.38, 0.3], 12, wood);
    for (const h of [0.15, 0.6]) m.tube([[p[0], p[1] + h, p[2]], [p[0], p[1] + h + 0.07, p[2]]], [0.395, 0.395], 12, metal);
    addCol([p[0], p[1] + 0.4, p[2]], 0.4);
  }
  for (const s of [-1, 1]) for (const z of [-6, 5.5]) {  // cannons
    const p = [s * (beam(z) - 0.9), 3.5, z];
    m.tube([p, [p[0] + s * 0.8, 3.55, z], [p[0] + s * 1.6, 3.6, z]], [0.27, 0.2, 0.16], 12, metal);
    m.box([p[0] + s * 0.3, 3.28, z], [0.4, 0, 0], [0, 0.14, 0], [0, 0, 0.3], wood2);
  }
  return m;
}

// ---------------------------------------------------------------- noise texture with mip chain
function noiseTexture(device) {
  const S = 256;
  let data = new Uint8Array(S * S * 4);
  const vn = (x, y, per, seed) => {          // periodic value noise
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const h = (i, j) => hash3i(((i % per) + per) % per, ((j % per) + per) % per, seed);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), fx), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), fx), fy);
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let c = 0; c < 4; c++) {
    let s = 0, a = 0.5, per = 8;
    for (let o = 0; o < 5; o++) { s += a * vn(x / S * per, y / S * per, per, c * 11 + o); a *= 0.55; per *= 2; }
    data[(y * S + x) * 4 + c] = clamp((s - 0.5) * 1.35 + 0.5, 0, 1) * 255;
  }
  const mips = 9;
  const tex = device.createTexture({ size: [S, S], format: 'rgba8unorm', mipLevelCount: mips, usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
  for (let level = 0, w = S; level < mips; level++, w >>= 1) {
    device.queue.writeTexture({ texture: tex, mipLevel: level }, data, { bytesPerRow: w * 4 }, [w, w]);
    const h = w >> 1;
    if (!h) break;
    const next = new Uint8Array(h * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let c = 0; c < 4; c++) {
      const i = (y * 2 * w + x * 2) * 4 + c;
      next[(y * h + x) * 4 + c] = (data[i] + data[i + 4] + data[i + w * 4] + data[i + w * 4 + 4]) / 4;
    }
    data = next;
  }
  return tex;
}

// ---------------------------------------------------------------- assemble the world
function buildWorld() {
  const R = mulberry(2024);
  const meshes = {};              // name -> Mesh
  const statics = [];             // {mesh, chunk, inst:[16 floats]}
  const colliders = [];           // spheres {p, r}
  const inst = (pos, scale, yaw = 0, pitch = 0, roll = 0, anim = 0, tint = [1, 1, 1], phase = 0, mat = 0, emi = 0) =>
    [pos[0], pos[1], pos[2], scale, yaw, pitch, roll, anim, tint[0], tint[1], tint[2], phase, mat, emi, 0, 0];
  const chunkKey = (x, z) => `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
  let onIsland = false;           // the sea's scatter keeps off the island; its own dressing is let through
  const nearIsland = (x, z) => Math.hypot(x - ISLAND.x, z - ISLAND.z) < 70;
  const place = (mesh, data) => { if (!onIsland && nearIsland(data[0], data[2])) return; if (OHNO && sdCity(data[0], data[2]) < 52) return; statics.push({ mesh, chunk: chunkKey(data[0], data[2]), data }); };

  for (let cx = -WORLD; cx < WORLD; cx += CHUNK) for (let cz = -WORLD; cz < WORLD; cz += CHUNK) {
    const name = `terrain${cx},${cz}`;
    statics.push({ mesh: name, chunk: chunkKey(cx + 1, cz + 1), data: inst([0, 0, 0], 1, 0, 0, 0, 0, [1, 1, 1], 0, MAT.SAND) });
  }
  const props = () => ({
    rock0: rockMesh(1), rock1: rockMesh(13), rock2: rockMesh(29),
    branch0: branchCoral(5), branch1: branchCoral(17), brain: brainCoral(), fan: fanCoral(8), sponge: tubeSponge(3),
    anemone: anemone(4), star: starfish(), ...bossMeshes(), ...krakenMeshes(), ...wildlifeMeshes(), ...lifeMeshes(), ...fxMeshes(), ...mythMeshes(), ...legendMeshes(), kelp0: kelp(1), kelp1: kelp(4), grass: seagrass(6),
    fish: fishMesh(), reefFish: fishMesh({ tall: 0.27, stripe: false, back: [0.9, 0.9, 0.9], belly: [1.2, 1.2, 1.2] }),
    shark: fishMesh({ tall: 0.105, wide: 0.085, nu: 20, nv: 30, back: [0.22, 0.27, 0.32], belly: [0.82, 0.84, 0.84], stripe: false, shark: true }),
    manta: mantaMesh(), turtle: turtleMesh(), jelly: jellyMesh(), relic: relicMesh(), boat: boatMesh(), sailP: sailMesh(1), sailN: sailMesh(-1), skipper: skipperMesh(),
  });
  Object.assign(meshes, props());
  DETAIL = 0.4; FAR = true;
  for (const [name, m] of Object.entries(props())) if (!name.startsWith('w_') && !['relic', 'boat', 'cthBody', 'cthWingL', 'cthWingR', 'cthSeg', 'orb', 'cthEye', 'harpoon', 'monolith', 'runes', 'cthGlow', 'krBody', 'krSeg', 'plank', 'dolphin', 'whale', 'gull', 'crab', 'angler', 'isle', 'aspHead', 'aspFlipper', 'bakHead', 'bakSeg', 'scHead', 'scSeg', 'siren', 'cetCrown', 'tiaBody', 'sailP', 'sailN', 'skipper', 'manta', 'shark', 'turtle'].includes(name)) meshes[name + '_far'] = m;
  DETAIL = 0.7; FAR = false;
  if (LANDMAP) {                                              // a bare arena: just ground and some boulders to take cover behind or climb
    const Rl = mulberry(909), boxes = [];
    if (typeof kaijuMeshes === 'function') kaijuMeshes(meshes);
    for (let k = 0; k < 34; k++) {
      const a = Rl() * 6.283, d = 45 + Math.sqrt(Rl()) * 330, x = Math.cos(a) * d, z = Math.sin(a) * d, r = 5 + Rl() * 9, y = floorY(x, z);
      statics.push({ mesh: 'rock' + Math.floor(Rl() * 3), chunk: chunkKey(x, z), data: inst([x, y + r * 0.2, z], r * 1.15, Rl() * 6.28, 0, 0, 0, [0.9, 0.88, 0.84], 0, MAT.ROCK) });
      const s = r * 0.8; boxes.push([x - s, z - s, x + s, z + s, y - 1, y + r * 0.8]);
    }
    return { meshes, statics, colliders, relics: [], inst, wreckPos: [0, 0, 0], boxes, bigChunks: {}, buildings: [] };
  }

  const pick = (a) => a[Math.floor(R() * a.length)];
  const rock = (x, z, s, sink = 0.25, solid = true) => {
    const y = floorY(x, z) + s * (0.45 - sink);
    if (!onIsland && nearIsland(x, z)) return y;
    if (OHNO && sdCity(x, z) < 52) return y;
    place(pick(['rock0', 'rock1', 'rock2']), inst([x, y, z], s, R() * 6.28, (R() - 0.5) * 0.4, (R() - 0.5) * 0.4, 0, [1, 1, 1], 0, MAT.ROCK));
    if (solid && s > 0.45) colliders.push({ p: [x, y, z], r: s * 0.78 });
    return y;
  };
  const CORAL = [[0.85, 0.25, 0.20], [0.95, 0.55, 0.12], [0.75, 0.22, 0.55], [0.35, 0.28, 0.75], [0.9, 0.8, 0.25], [0.25, 0.65, 0.55], [0.9, 0.45, 0.55], [0.8, 0.72, 0.5]];
  const coral = (x, z, y) => {
    const t = R();
    const col = pick(CORAL);
    if (y === undefined) y = floorY(x, z);
    if (t < 0.36) place(pick(['branch0', 'branch1']), inst([x, y, z], 0.5 + R() * 0.9, R() * 6.28, 0, 0, 0, col, 0, MAT.PLANT));
    else if (t < 0.5) place('brain', inst([x, y - 0.05, z], 0.45 + R() * 0.9, R() * 6.28, 0, 0, 0, pick([[0.75, 0.62, 0.25], [0.45, 0.65, 0.3], [0.65, 0.42, 0.3]]), 0, MAT.PLANT));
    else if (t < 0.68) place('fan', inst([x, y, z], 0.7 + R() * 1.1, R() * 6.28, 0, 0, ANIM.SWAY, col, R() * 9, MAT.PLANT));
    else if (t < 0.82) place('sponge', inst([x, y, z], 0.5 + R() * 0.9, R() * 6.28, 0, 0, 0, col, 0, MAT.PLANT));
    else if (t < 0.95) place('anemone', inst([x, y, z], 0.6 + R() * 0.8, R() * 6.28, 0, 0, ANIM.SWAY, col, R() * 9, MAT.PLANT));
    else place('star', inst([x, y + 0.02, z], 0.3 + R() * 0.4, R() * 6.28, 0, 0, 0, pick(CORAL), 0, MAT.PLANT));
  };
  // reef bommies: rock mounds crowned with coral
  const bommie = (x, z, s) => {
    const y = rock(x, z, s, 0.3);
    for (let k = 0; k < 8 + s * 5; k++) {
      const a = R() * 6.28, rr = R() * s * 1.25;
      const cx = x + Math.cos(a) * rr, cz = z + Math.sin(a) * rr;
      const top = y + Math.sqrt(Math.max(0, 1 - (rr / (s * 1.15)) ** 2)) * s * 0.65;
      coral(cx, cz, Math.max(floorY(cx, cz), rr < s ? top - 0.08 : floorY(cx, cz)));
    }
  };
  for (let k = 0; k < 34; k++) { const a = R() * 6.28, rr = Math.sqrt(R()) * 24; bommie(2 + Math.cos(a) * rr, 20 + Math.sin(a) * rr, 0.6 + R() * 1.3); }
  for (let k = 0; k < 40; k++) bommie((R() - 0.5) * 180, (R() - 0.5) * 180, 0.7 + R() * 1.6);
  for (let k = 0; k < 45; k++) { const z = -90 + R() * 180, x = 46 + R() * 22; bommie(x, z, 0.8 + R() * 2); }  // drop-off wall
  for (let k = 0; k < 800; k++) coral(2 + (R() - 0.5) * 55, 20 + (R() - 0.5) * 55);
  for (let k = 0; k < 600; k++) coral((R() - 0.5) * 200, (R() - 0.5) * 200);
  for (let k = 0; k < 1300; k++) rock((R() - 0.5) * 236, (R() - 0.5) * 236, 0.08 + R() * R() * 0.7, 0.2);
  for (let k = 0; k < 90; k++) rock((R() - 0.5) * 220, (R() - 0.5) * 220, 1 + R() * R() * 3, 0.3);
  // kelp forest
  for (let k = 0; k < 520; k++) {
    const x = -55 + (R() - 0.5) * 52 * (0.4 + R()), z = 12 + (R() - 0.5) * 52 * (0.4 + R());
    const y = floorY(x, z), h = Math.max(3, (-y - 0.6) * (0.55 + R() * 0.45));
    place(pick(['kelp0', 'kelp1']), inst([x, y - 0.1, z], h, R() * 6.28, 0, 0, ANIM.SWAY, [0.7 + R() * 0.3, 0.75, 0.5], R() * 9, MAT.PLANT));
  }
  // seagrass meadows
  for (let k = 0; k < 2600; k++) {
    const x = (R() - 0.5) * 220, z = (R() - 0.5) * 220;
    if (fbm(x * 0.045 + 11, z * 0.045) < 0.52 || x > 46) continue;
    place('grass', inst([x, floorY(x, z), z], 0.7 + R() * 0.8, R() * 6.28, 0, 0, ANIM.SWAY, [1, 1, 1], R() * 9, MAT.PLANT));
  }
  // rock arches
  for (const [ax, az, yaw, span] of [[-32, -55, 0.5, 6], [-24, -66, -0.9, 4.2], [60, 24, 1.4, 5]]) {
    for (let k = 0; k <= 12; k++) {
      const a = k / 12 * Math.PI;
      const off = Math.cos(a) * span;
      const x = ax + Math.cos(yaw) * off, z = az - Math.sin(yaw) * off;
      const y = floorY(ax, az) + Math.sin(a) * span * 0.95;
      const s = 1.25 + Math.abs(Math.cos(a)) * 0.8;
      place(pick(['rock0', 'rock1', 'rock2']), inst([x, y, z], s, R() * 6.28, R() * 0.6, R() * 0.6, 0, [1, 1, 1], 0, MAT.ROCK));
      colliders.push({ p: [x, y, z], r: s * 0.75 });
      if (R() < 0.8) coral(x, z, y + s * 0.55);
    }
  }
  // outer reaches: more reef, rock and meadow
  const outside = () => { const a = R() * 6.28, r = 95 + Math.sqrt(R()) * (PLAY_R - 101); return [Math.cos(a) * r, Math.sin(a) * r]; };
  const inCity = (x, z) => Math.hypot(x - ABYSS.x, z - ABYSS.z) < 34;
  for (let k = 0; k < (OHNO ? 800 : 340); k++) { const [x, z] = outside(); if (!inCity(x, z) && floorY(x, z) > -30) bommie(x, z, 0.8 + R() * 2); }
  for (let k = 0; k < (OHNO ? 14000 : 6500); k++) { const [x, z] = outside(); if (!inCity(x, z)) rock(x, z, 0.15 + R() * R() * 2.6, 0.25); }
  for (let k = 0; k < (OHNO ? 24000 : 11000); k++) {
    const [x, z] = outside(), y = floorY(x, z);
    if (y > -22 && fbm(x * 0.045 + 11, z * 0.045) > 0.5) place('grass', inst([x, y, z], 0.8 + R(), R() * 6.28, 0, 0, ANIM.SWAY, [1, 1, 1], R() * 9, MAT.PLANT));
  }
  // the sunken city
  const stone = (x, z, h, yaw, tilt, lit) => {
    const y = floorY(x, z) - 0.4;
    place('monolith', inst([x, y, z], h, yaw, tilt, (R() - 0.5) * 0.12, 0, [1, 1, 1], 0, MAT.ROCK));
    if (lit) place('runes', inst([x, y, z], h, yaw, tilt, 0, 0, [0.25, 1.0, 0.55], 0, MAT.RELIC, 0.9));
    for (let k = 0.5; k < h; k += 1.2) colliders.push({ p: [x, y + k, z], r: h * 0.11 });
  };
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * 6.283 + 0.26, x = ABYSS.x + Math.cos(a) * 27, z = ABYSS.z + Math.sin(a) * 27;
    stone(x, z, 9 + R() * 5, Math.atan2(ABYSS.x - x, ABYSS.z - z), 0, true);
  }
  for (let k = 0; k < 46; k++) {
    const a = R() * 6.283, r = 31 + R() * 16;
    stone(ABYSS.x + Math.cos(a) * r, ABYSS.z + Math.sin(a) * r, 2 + R() * 7, R() * 6.28, (R() - 0.5) * 0.8, R() < 0.3);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) stone(ABYSS.x + s * 7, ABYSS.z - 58 + k * 6.5, 3.5 + k * 0.5, s * -1.57, 0, true);   // processional way

  // the strait: two stacks of rock breaking the surface
  for (const side of [-1, 1]) for (let k = 0; k < 5; k++) {
    const x = STRAIT.x - 10 + k * 5, z = STRAIT.z + side * 22 + (R() - 0.5) * 2;
    for (let y = floorY(x, z); y < 9 + R() * 4; y += 4) {
      const s = 6 + R() * 1.5;
      place(pick(['rock0', 'rock1', 'rock2']), inst([x + (R() - 0.5) * 2, y, z + (R() - 0.5) * 2], s, R() * 6.28, (R() - 0.5) * 0.4, (R() - 0.5) * 0.4, 0, [1, 1, 1], 0, MAT.ROCK));
      colliders.push({ p: [x, y, z], r: s * 0.75 });
    }
  }
  // the sirens' rocks
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5, x = SIRENS.x + Math.cos(a) * 7, z = SIRENS.z + Math.sin(a) * 7;
    for (let y = floorY(x, z); y < 2; y += 2.6) {
      const s = 2.6 + R();
      place(pick(['rock0', 'rock1', 'rock2']), inst([x + (R() - 0.5), Math.min(y, 1.4), z + (R() - 0.5)], s, R() * 6.28, (R() - 0.5) * 0.3, (R() - 0.5) * 0.3, 0, [1, 1, 1], 0, MAT.ROCK));
      colliders.push({ p: [x, Math.min(y, 1.4), z], r: s * 0.75 });
    }
  }
  onIsland = true; islandDressing(place, inst, R, pick, colliders); reefDressing(place, inst, R, pick, bommie, coral, colliders); onIsland = false;
  // shipwreck
  const wp = [30, floorY(30, -45) - 0.5, -45], wyaw = 0.75;
  const toWorld = (p) => [wp[0] + Math.cos(wyaw) * p[0] + Math.sin(wyaw) * p[2], wp[1] + p[1], wp[2] - Math.sin(wyaw) * p[0] + Math.cos(wyaw) * p[2]];
  meshes.wreck = wreckMesh(colliders, toWorld);
  statics.push({ mesh: 'wreck', chunk: 'wreck', data: inst(wp, 1, wyaw, 0, 0, 0, [1, 1, 1], 0, MAT.WRECK) });

  // relics: where to look
  const on = (x, z, h = 0.5) => [x, floorY(x, z) + h, z];
  const relics = [
    { name: 'Reef garden', p: on(8, 29, 1.0) },
    { name: 'Kelp forest', p: on(-58, 16) },
    { name: 'Wreck hold', p: toWorld([0, 1.3, -1.5]) },
    { name: 'Captain’s cabin', p: toWorld([0.4, 3.7, -9.8]) },
    { name: 'Great arch', p: on(-32, -55) },
    { name: 'Wall ledge', p: on(55, -8, 2.2) },
    { name: 'The deep', p: on(86, 34) },
    { name: 'Far meadow', p: on(-20, 70) },
  ];
  const city = OHNO ? buildCity(inst, meshes, statics) : null;
  return { meshes, statics, colliders, relics, inst, wreckPos: wp, boxes: city ? city.boxes : [], bigChunks: city ? city.bigChunks : {}, buildings: city ? city.buildings : [] };
}
