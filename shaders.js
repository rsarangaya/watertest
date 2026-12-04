// WGSL shaders for the underwater exploration game. Classic script: defines globals.
'use strict';

const MAPK = OHNO ? 2 : 1;           // the boss version's map is twice as wide, so the lairs sit far from the city
const WORLD = 480 * MAPK;            // the seabed spans [-WORLD, WORLD]
const CITY_TOP = 22;                   // height of the city plateau above the sea (world.js CITY.h)
const NSTORM = 3, NWAVES = 12 + NSTORM;     // the last NSTORM waves are the huge hurricane swells, silent in normal weather
const SIM_N = 256, SIM_SIZE = 32;     // interactive ripple window (texels, metres)
const CTILE = 7;                       // caustic tile size (m)

const WGSL_COMMON = /* wgsl */`
struct Frame {
  viewProj: mat4x4f,
  invViewProj: mat4x4f,
  shadowMat: mat4x4f,
  camPos: vec3f, time: f32,
  sunDir: vec3f, camUnder: f32,
  res: vec2f, exposure: f32, torch: f32,
  camFwd: vec3f, pad0: f32,
  simOrigin: vec2f, camSurf: f32, pad1: f32,
  waveA: array<vec4f, ${NWAVES}>,   // dir.x, dir.z, k, amplitude
  waveB: array<vec4f, ${NWAVES}>,   // omega, phase, steepness, -
  tsuA: vec4f,                      // tsunami: direction.xy, front position along it, amplitude (0 = none)
  tsuB: vec4f,                      // width, -, -, -
};
const PI: f32 = 3.14159265;
const IOR: f32 = 1.333;
const CTILE: f32 = ${CTILE}.0;
const SIM_SIZE: f32 = ${SIM_SIZE}.0;
// Wavelength dependent attenuation of clear tropical sea water (1/m).
const KVIEW: vec3f = vec3f(0.17, 0.056, 0.043);   // along the view ray
const KDOWN: vec3f = vec3f(0.19, 0.038, 0.026);   // sunlight travelling down
const SUNC: vec3f = vec3f(1.0, 0.95, 0.86) * 2.6;
const WATERC: vec3f = vec3f(0.006, 0.125, 0.215);

fn refrSun(s: vec3f) -> vec3f { return refract(-s, vec3f(0.0, 1.0, 0.0), 1.0 / IOR); }
fn downLight(depth: f32) -> vec3f { return exp(-KDOWN * max(depth, 0.0)); }
// radiance of an infinitely long path of water seen along rd from the given depth
fn waterCol(rd: vec3f, depth: f32, sun: vec3f) -> vec3f {
  let d = max(depth - rd.y * 9.0, 0.0);
  var c = WATERC * downLight(d) * (1.0 + 0.9 * max(rd.y, 0.0) - 0.45 * max(-rd.y, 0.0));
  let s = max(dot(rd, -refrSun(sun)), 0.0);
  c += vec3f(0.05, 0.20, 0.24) * pow(s, 6.0) * downLight(d) * 0.7;
  return c;
}
fn skyColor(d: vec3f, sun: vec3f, disk: f32, t: f32, noiseT: texture_2d<f32>, rs: sampler) -> vec3f {
  let up = max(d.y, 0.0);
  var c = mix(vec3f(0.60, 0.74, 0.90), vec3f(0.10, 0.27, 0.66), pow(up, 0.55));
  let s = max(dot(d, sun), 0.0);
  c += vec3f(1.0, 0.82, 0.6) * (pow(s, 6.0) * 0.16 + pow(s, 64.0) * 0.5);
  let cp = d.xz / (up + 0.12) * 0.11 + vec2f(t * 0.0012, t * 0.0007);
  let n = textureSampleLevel(noiseT, rs, cp, 0.0).r * 0.7 + textureSampleLevel(noiseT, rs, cp * 3.1, 0.0).g * 0.3;
  let cl = smoothstep(0.52, 0.78, n) * smoothstep(0.0, 0.25, d.y);
  c = mix(c, vec3f(1.0, 0.98, 0.95) * (0.9 + 0.6 * s * s * s), cl * 0.9);
  c += vec3f(1.0, 0.94, 0.82) * smoothstep(0.99955, 0.99975, s) * 60.0 * disk;
  return c;
}
`;

// Bind group 0 shared by every render pass that does lighting.
const WGSL_G0 = /* wgsl */`
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var caustTex: texture_2d<f32>;
@group(0) @binding(2) var shadowMap: texture_depth_2d;
@group(0) @binding(3) var linSamp: sampler;
@group(0) @binding(4) var shSamp: sampler_comparison;
@group(0) @binding(5) var simTex: texture_2d<f32>;
@group(0) @binding(6) var noiseTex: texture_2d<f32>;
@group(0) @binding(7) var repSamp: sampler;
@group(0) @binding(8) var depthMap: texture_2d<f32>;   // seabed depth, 0..63.75 m over the 960 m world (r8unorm)

fn shadowAt(p: vec3f) -> f32 {
  let s = F.shadowMat * vec4f(p, 1.0);
  let uv = s.xy * vec2f(0.5, -0.5) + 0.5;
  if (any(uv < vec2f(0.0)) || any(uv > vec2f(1.0)) || s.z > 1.0) { return 1.0; }
  return textureSampleCompareLevel(shadowMap, shSamp, uv, s.z - 0.002);   // hardware 2x2 filtered
}
// caustic irradiance multiplier: trace back along the refracted sun to the surface
fn causticAt(p: vec3f) -> f32 {
  let s = refrSun(F.sunDir);
  let q = p.xz + s.xz / s.y * (-p.y);
  let a = textureSampleLevel(caustTex, repSamp, q / CTILE, 0.0).r;
  let b = textureSampleLevel(caustTex, repSamp, q.yx / (CTILE * 1.37) + vec2f(0.31, 0.67), 0.0).r;
  let c = pow(max(min(a, b) * 0.4 + a * 0.55 + b * 0.12, 0.0), 1.5);
  let depth = max(-p.y, 0.0);
  let fade = smoothstep(0.0, 1.5, depth) * exp(-max(depth - 7.0, 0.0) / 14.0);
  return mix(1.0, c * 1.1 + 0.08, fade);
}
fn torchLight(p: vec3f, n: vec3f) -> vec3f {
  if (F.torch < 0.5) { return vec3f(0.0); }
  let L = p - (F.camPos + vec3f(0.0, -0.18, 0.0));
  let d = length(L);
  let l = L / d;
  let cone = smoothstep(0.84, 0.97, dot(l, F.camFwd));
  return vec3f(1.0, 0.93, 0.82) * 6.0 * cone * max(dot(n, -l), 0.0) / (1.0 + d * d * 0.11) * exp(-KVIEW * d);
}
fn applyFog(col: vec3f, p: vec3f) -> vec3f {
  let v = p - F.camPos;
  let dist = length(v);
  let rd = v / max(dist, 1e-4);
  let cu = F.camUnder > 0.5;
  var L = 0.0;
  if (cu) { L = dist; if (p.y > 0.0) { L = dist * clamp(-F.camPos.y / max(p.y - F.camPos.y, 1e-3), 0.0, 1.0); } }
  else if (p.y < 0.0) { L = dist * (-p.y) / max(F.camPos.y - p.y, 1e-3); }
  if (L <= 0.0) { return col; }
  let T = exp(-KVIEW * L * F.pad0);   // pad0: the abyss water is clearer
  return col * T + waterCol(rd, max(-F.camPos.y, 0.0), F.sunDir) * (1.0 - T);
}
`;

// ---------------------------------------------------------------- opaque geometry
// materials: 0 seabed, 1 rock, 2 plant/coral, 3 creature, 4 wreck wood/metal, 5 relic, 6 boat paint
const WGSL_SCENE = WGSL_COMMON + WGSL_G0 + /* wgsl */`
struct VIn {
  @location(0) p: vec3f, @location(1) n: vec3f, @location(2) c: vec4f,
  @location(3) i0: vec4f,   // position, scale
  @location(4) i1: vec4f,   // yaw, pitch, roll, animation
  @location(5) i2: vec4f,   // tint, phase
  @location(6) i3: vec4f,   // material, emissive, -, -
};
struct VOut {
  @builtin(position) pos: vec4f,
  @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) col: vec3f,
  @location(3) @interpolate(flat) mat: f32, @location(4) @interpolate(flat) emi: f32,
};
fn rotate(v: vec3f, r: vec3f) -> vec3f {
  let cz = cos(r.z); let sz = sin(r.z);
  var q = vec3f(cz * v.x - sz * v.y, sz * v.x + cz * v.y, v.z);
  let cp = cos(r.y); let sp = sin(r.y);
  q = vec3f(q.x, cp * q.y + sp * q.z, -sp * q.y + cp * q.z);
  let cy = cos(r.x); let sy = sin(r.x);
  return vec3f(cy * q.x + sy * q.z, q.y, -sy * q.x + cy * q.z);
}
fn transform(v: VIn) -> VOut {
  var p = v.p;
  let anim = v.i1.w;
  let ph = v.i2.w;
  let t = F.time;
  if (anim > 1.5 && anim < 2.5) {            // fish: travelling body wave
    let tail = clamp(0.35 - p.z, 0.0, 1.0);
    p.x += sin(p.z * 6.0 + t * 9.0 + ph) * tail * tail * 0.13;
  } else if (anim > 2.5 && anim < 3.5) {     // wing / flipper stroke
    let w = abs(p.x);
    p.y += sin(t * 2.1 + ph - w * 2.2) * w * w * 0.55;
  } else if (anim > 4.5) {                   // jellyfish pulse
    let k = sin(t * 2.4 + ph + p.y * 2.0);
    p.x *= 1.0 + 0.18 * k; p.z *= 1.0 + 0.18 * k;
    p.x += sin(t * 1.7 + p.y * 3.0 + ph) * max(-p.y, 0.0) * 0.12;
  }
  let sc3 = select(vec3f(v.i0.w), vec3f(v.i0.w, v.i3.z, v.i3.w), v.i3.z > 0.0);   // boxes (Boss Fights fighters) carry a scale per axis
  var w = rotate(p * sc3, v.i1.xyz) + v.i0.xyz;
  if (anim > 0.5 && anim < 1.5) {            // surge sway for plants
    let amp = v.c.a * v.c.a * 0.09 * v.i0.w;
    let a = t * 1.1 + v.i0.x * 0.21 + v.i0.z * 0.17 + v.c.a * 2.2 + ph * 0.2;
    w.x += (sin(a) + 0.35 * sin(a * 2.3)) * amp;
    w.z += cos(a * 0.83) * amp * 0.7;
  }
  var o: VOut;
  o.pos = F.viewProj * vec4f(w, 1.0);
  o.wp = w;
  o.n = rotate(v.n, v.i1.xyz);
  o.col = v.c.rgb * v.i2.rgb;
  o.mat = v.i3.x; o.emi = v.i3.y;
  return o;
}
@vertex fn vsScene(v: VIn) -> VOut { return transform(v); }
@vertex fn vsShadow(v: VIn) -> @builtin(position) vec4f {
  var o = transform(v);
  return F.shadowMat * vec4f(o.wp, 1.0);
}

fn noise3(p: vec3f, lod: f32) -> vec4f {
  let a = textureSampleLevel(noiseTex, repSamp, p.xz, lod);
  let b = textureSampleLevel(noiseTex, repSamp, p.xy + vec2f(0.37, 0.11), lod);
  let c = textureSampleLevel(noiseTex, repSamp, p.zy + vec2f(0.71, 0.53), lod);
  return (a + b + c) / 3.0;
}

// flat ground only needs the top-down projection: a third of the texture reads
fn noiseP(p: vec3f, lod: f32, flatGround: bool) -> vec4f {
  if (flatGround) { return textureSampleLevel(noiseTex, repSamp, p.xz, lod); }
  return noise3(p, lod);
}
@fragment fn fsScene(in: VOut) -> @location(0) vec4f {
  let wp = in.wp;
  let V = normalize(F.camPos - wp);
  let dist = distance(F.camPos, wp);
  var n = normalize(in.n);
  let mat = in.mat;
  if (mat > 1.5 && mat < 2.5 && dot(n, V) < 0.0) { n = -n; }
  var alb = in.col;
  var spec = 0.03; var gloss = 12.0; var trans = 0.0; var wem = vec3f(0.0);
  let lod = max(log2(dist * 0.12), 0.0);
  if (mat < 1.5) {
    let fg = mat < 0.5 && n.y > 0.97;
    let big = noiseP(wp * 0.045, lod - 1.0, fg);
    let med = noiseP(wp * 0.31, lod, fg);
    let fine = noiseP(wp * 1.9, lod + 1.0, fg);
    var rock = vec3f(0.17, 0.15, 0.12) * (0.55 + 0.9 * med.g) * (0.7 + 0.6 * fine.r);
    rock = mix(rock, vec3f(0.07, 0.13, 0.05), smoothstep(0.46, 0.66, big.b) * smoothstep(0.1, 0.8, n.y));
    rock = mix(rock, vec3f(0.30, 0.10, 0.16), smoothstep(0.62, 0.72, med.a));         // encrusting coralline algae
    rock = mix(rock, vec3f(0.45, 0.30, 0.08), smoothstep(0.66, 0.74, med.b) * 0.8);
    let bump = noiseP(wp * 0.9, lod, fg).rgb - 0.5;
    if (mat < 0.5) {
      // wind-rippled sand, ripples fade on slopes
      let flatness = smoothstep(0.80, 0.97, n.y);
      let warp = (big.r - 0.5) * 9.0 + (med.r - 0.5) * 2.5;
      let ph = (wp.x * 0.86 + wp.z * 0.5) * 17.0 + warp * 2.0;
      let rip = sin(ph);
      let ripFade = exp(-dist * 0.05) * flatness;
      var sand = vec3f(0.58, 0.48, 0.32) * (0.82 + 0.36 * big.g) * (0.87 + 0.26 * fine.g) * (1.0 + 0.07 * rip * ripFade);
      ${LANDMAP ? '' : 'sand = mix(sand, vec3f(0.9, 0.86, 0.74), smoothstep(0.68, 0.76, fine.b));'}      // shell grit (not on the land arena)
      sand = mix(sand, sand * vec3f(0.5, 0.55, 0.4), smoothstep(0.58, 0.72, textureSampleLevel(noiseTex, repSamp, wp.xz * 0.09, lod).a));
      alb = mix(rock, sand * in.col, flatness);
      n = normalize(n + vec3f(0.86, 0.0, 0.5) * cos(ph) * 0.22 * ripFade + bump * mix(0.9, 0.12, flatness));
    } else {
      alb = rock * in.col * 1.5;
      n = normalize(n + bump * 1.1 + (noise3(wp * 3.7, lod + 1.0).rgb - 0.5) * 0.7);
    }
  } else if (mat < 2.5) {
    alb *= 0.75 + 0.5 * noise3(wp * 2.6, lod).g;
    trans = 0.35;
  } else if (mat < 3.5) {
    spec = 0.35; gloss = 50.0;
    alb *= 0.88 + 0.24 * noise3(wp * 5.0, lod).r;
  } else if (mat < 4.5) {
    let a = noise3(wp * 0.55, lod); let b = noise3(wp * 2.4, lod);
    let grain = textureSampleLevel(noiseTex, repSamp, vec2f(wp.x * 0.15, (wp.y + wp.z) * 1.6), lod).g;
    alb *= 0.55 + 0.9 * grain;
    alb = mix(alb, vec3f(0.30, 0.11, 0.035), smoothstep(0.50, 0.66, a.r));              // rust
    alb = mix(alb, vec3f(0.10, 0.17, 0.07), smoothstep(0.52, 0.68, b.g) * max(n.y, 0.2)); // growth
    alb = mix(alb, vec3f(0.55, 0.52, 0.42), smoothstep(0.69, 0.74, b.b));               // barnacles
    n = normalize(n + (b.rgb - 0.5) * 0.8);
  } else if (mat < 5.5) {
    spec = 1.4; gloss = 90.0;
  } else if (mat < 6.5) {
    spec = 0.25; gloss = 40.0;
  } else {
    // the city: asphalt streets and plazas, concrete roofs, windowed facades
    let gn = noiseP(wp * 1.3, lod, true).g;
    if (n.y > 0.9) {
      if (wp.y < ${CITY_TOP}.25) {
        let fx = abs(fract((wp.x - 24.0) / 48.0 + 0.5) - 0.5) * 48.0;      // distance to the nearest north-south street centre line
        let fz = abs(fract((wp.z + 254.0) / 48.0 + 0.5) - 0.5) * 48.0;     // and east-west
        let rd = min(fx, fz);
        if (rd < 6.0) {
          alb = vec3f(0.055, 0.055, 0.06) * (0.8 + 0.4 * gn);
          let dash = select(step(0.5, fract(wp.x / 7.0)) * step(fz, 0.22) * step(6.0, fx), step(0.5, fract(wp.z / 7.0)) * step(fx, 0.22) * step(6.0, fz), fx < fz);
          alb = mix(alb, vec3f(0.75, 0.7, 0.35), dash);
          spec = 0.12;
        } else if (rd < 9.0) {
          alb = vec3f(0.46, 0.45, 0.43) * (0.9 + 0.2 * gn);
        } else {
          let tl = min(fract(wp.x / 3.0), fract(wp.z / 3.0));
          alb = vec3f(0.36, 0.36, 0.37) * (0.85 + 0.15 * smoothstep(0.0, 0.04, tl)) * (0.9 + 0.2 * gn);
        }
      } else {
        alb = in.col * 0.8 * (0.75 + 0.5 * gn);
      }
    } else {
      let hw = abs(n.x) * wp.z + abs(n.z) * wp.x;                          // position along the wall
      let fl = wp.y / 3.4;
      let cell = floor(vec2f(hw / 3.0, fl));
      let fw = vec2f(fract(hw / 3.0), fract(fl));
      let win = step(0.14, fw.x) * step(fw.x, 0.86) * step(0.2, fw.y) * step(fw.y, 0.84) * step(${CITY_TOP}.0 + 1.8, wp.y);
      let rnd = fract(sin(dot(cell, vec2f(12.9898, 78.233))) * 43758.5453);
      let glass = mix(vec3f(0.04, 0.09, 0.13), vec3f(0.30, 0.42, 0.52), rnd * 0.55);
      alb = mix(in.col * (0.8 + 0.4 * gn), glass, win);
      let lit = step(0.9, rnd) * win;
      wem = vec3f(1.0, 0.8, 0.45) * lit * 0.35;
      spec = mix(0.08, 1.4, win); gloss = mix(20.0, 90.0, win);
    }
  }

  let depth = max(-wp.y, 0.0);
  var sunL = F.sunDir;
  var sunC = SUNC;
  var amb = mix(vec3f(0.22, 0.2, 0.17), vec3f(0.42, 0.55, 0.78), n.y * 0.5 + 0.5);
  if (wp.y < 0.0) {
    sunL = -refrSun(F.sunDir);
    sunC = SUNC * downLight(depth / sunL.y) * causticAt(wp);
    amb = mix(vec3f(0.18, 0.26, 0.26), vec3f(0.45, 0.80, 0.95), n.y * 0.5 + 0.5) * downLight(depth);
  }
  let sh = shadowAt(wp + n * 0.05);
  let ndl = dot(n, sunL);
  let diff = max(ndl, 0.0) + trans * max(-ndl, 0.0);
  let h = normalize(sunL + V);
  var col = alb * (sunC * diff * sh + amb + torchLight(wp, n));
  col += sunC * pow(max(dot(n, h), 0.0), gloss) * spec * sh * max(ndl, 0.0);
  col += (amb * 0.5) * spec * pow(1.0 - max(dot(n, V), 0.0), 3.0);
  col += in.col * in.emi * (0.6 + 0.4 * sin(F.time * 3.0 + wp.x)) + wem;
  // eerie rim light picks creatures and ruins out of the dark
  let deep = smoothstep(35.0, 55.0, depth);
  if (mat > 0.5) { col += vec3f(0.03, 0.26, 0.17) * pow(1.0 - abs(dot(n, V)), 2.5) * deep * select(0.35, 1.0, mat > 1.5); }
  col += alb * vec3f(0.12, 0.3, 0.26) * deep * (0.35 + 0.35 * n.y);
  // seen from above the water, the seabed fades into deep water before the edge of what is drawn, so there is no visible rim
  if (mat < 0.5 && F.camUnder < 0.5 && F.pad1 > 70.0) { col = mix(col, ${LANDMAP ? 'vec3f(0.55, 0.69, 0.84)' : 'WATERC * 0.7'}, smoothstep(${LANDMAP ? '0.5' : '0.12'} * F.pad1, ${LANDMAP ? '0.97' : '0.6'} * F.pad1, dist)); }
  return vec4f(applyFog(col, wp), 1.0);
}

struct SkyOut { @builtin(position) pos: vec4f, @location(0) ndc: vec2f };
@vertex fn vsSky(@builtin(vertex_index) vi: u32) -> SkyOut {
  let x = f32((vi << 1u) & 2u) * 2.0 - 1.0;
  let y = f32(vi & 2u) * 2.0 - 1.0;
  var o: SkyOut; o.pos = vec4f(x, y, 1.0, 1.0); o.ndc = vec2f(x, y); return o;
}
@fragment fn fsSky(in: SkyOut) -> @location(0) vec4f {
  let w = F.invViewProj * vec4f(in.ndc, 1.0, 1.0);
  let d = normalize(w.xyz / w.w - F.camPos);
  var col: vec3f;
  if (F.camUnder > 0.5) { col = waterCol(d, max(-F.camPos.y, 0.0), F.sunDir); }
  else if (d.y > -0.06) { col = skyColor(d, F.sunDir, 1.0, F.time, noiseTex, repSamp); }
  else { col = ${OHNO ? 'vec3f(0.55, 0.69, 0.84)' : 'WATERC * 0.8'}; }       // beyond the last ring of sea: the same haze the far water fades to, so there are no dark seams at the horizon
  return vec4f(col, 1.0);
}
`;

// ---------------------------------------------------------------- ocean surface
const WGSL_WATER = WGSL_COMMON + WGSL_G0 + /* wgsl */`
@group(1) @binding(0) var sceneTex: texture_2d<f32>;
@group(1) @binding(1) var depthTex: texture_depth_2d;
struct WOut { @builtin(position) pos: vec4f, @location(0) wp: vec3f, @location(1) base: vec2f };

// hurricane troughs level off before they reach the seabed (never lower than 75% of the local depth); identical above -0.4 L, so calm weather is unchanged
fn troughFloor(h: f32, depth: f32) -> f32 {
  let L = max(depth * 0.75, 0.8); let s = 0.4 * L;
  return select(h, -s - (L - s) * tanh((-s - h) / (L - s)), h < -s);
}
// The tsunami: the sea draws back ahead of the front, then a train of three steep-faced crests arrives. Each crest has a gentle back and a near-vertical front,
// and the crest is thrown forward over its own face (the horizontal shift): in shallow water the shift grows until the lip overhangs and the wave crashes down.
// Returns (height, forward shift in metres, dheight/ds, dshift/ds). Matches tsuProfile in main.js.
fn tsuProfile(s: f32, depth: f32) -> vec4f {
  let w = F.tsuB.x;
  var hc = 0.0; var dhc = 0.0; var hs = 0.0; var dhs = 0.0;
  for (var k = 0; k < 3; k++) {
    let u = s + (0.8 + f32(k) * 2.6) * w;                         // distance ahead of this crest's peak
    let sig = select(0.7 * w, 0.2 * w, u > 0.0);                  // a narrow peak: a back that rises quickly and a near-vertical face
    let a = 1.0 - 0.3 * f32(k);
    let p = exp(-(u * u) / (sig * sig));
    let dp = p * (-2.0 * u / (sig * sig));
    hc += p * a; dhc += dp * a;
    let sa = pow(a, 0.35);                                        // every crest is thrown forward far enough to overturn, the later ones a little less
    hs += p * sa; dhs += dp * sa;
  }
  let dd = (s - 1.3 * w) / (0.9 * w);
  let draw = -0.2 * exp(-dd * dd); let ddraw = draw * (-2.0 * dd / (0.9 * w));
  // the thick body of water that follows the first crest: the level stays high for a long way behind it
  let body = 0.28 * (1.0 - smoothstep(-0.8 * w, 0.2 * w, s)) * smoothstep(-11.0 * w, -7.0 * w, s);
  let S = F.tsuA.w * mix(1.5, 0.55, smoothstep(2.0, 40.0, depth));        // the wave heaps up as the water shoals
  // overhang: none in deep water, plunging in the shoaling zone, easing into a surging bore once it is over the land
  let Q = mix(0.18, 0.55, smoothstep(1.0, 10.0, depth) * (1.0 - smoothstep(14.0, 45.0, depth)));
  return vec4f(S * (hc + draw + body), Q * S * hs, S * (dhc + ddraw), Q * S * dhs);
}
fn displace(base: vec2f, spacing: f32) -> vec3f {
  var p = vec3f(base.x, 0.0, base.y);
  for (var i = 0; i < ${NWAVES}; i++) {
    let A = F.waveA[i]; let B = F.waveB[i];
    let fade = clamp(6.2832 / A.z / (spacing * 3.0) - 0.7, 0.0, 1.0);
    let ph = dot(A.xy, base) * A.z - B.x * F.time + B.y;
    let c = cos(ph) * B.z * A.w * fade;
    p.x -= A.x * c; p.z -= A.y * c;
    p.y += A.w * sin(ph) * fade;
  }
  let dm = textureSampleLevel(depthMap, linSamp, (base + vec2f(${WORLD}.0)) / ${WORLD * 2}.0, 0.0).x * 63.75;
  var th = 0.0;
  if (F.tsuA.w > 0.0) {
    let tp = tsuProfile(dot(base, F.tsuA.xy) - F.tsuA.z, dm);
    th = tp.x; p.x += F.tsuA.x * tp.y; p.z += F.tsuA.y * tp.y;
  }
  p.y = troughFloor(p.y + th, dm);
  let suv = (base - F.simOrigin) / SIM_SIZE;
  if (all(suv > vec2f(0.0)) && all(suv < vec2f(1.0))) { p.y += textureSampleLevel(simTex, linSamp, suv, 0.0).x; }
  return p;
}
@vertex fn vsWater(@location(0) g: vec3f) -> WOut {
  // camera-centred polar grid: g = (cos, sin, radius)
  let base = F.camPos.xz + g.xy * g.z;
  let p = displace(base, 0.09 + g.z * 0.032);
  var o: WOut;
  o.pos = F.viewProj * vec4f(p, 1.0);
  o.wp = p; o.base = base;
  return o;
}
fn surfaceNormal(base: vec2f, dist: f32) -> vec3f {
  var g = vec2f(0.0);
  for (var i = 0; i < ${NWAVES}; i++) {
    let A = F.waveA[i]; let B = F.waveB[i];
    let fade = clamp(6.2832 / A.z / (dist * 0.006) - 0.5, 0.0, 1.0);
    let ph = dot(A.xy, base) * A.z - B.x * F.time + B.y;
    g += A.xy * (A.w * A.z * cos(ph) * fade);
  }
  if (F.tsuA.w > 0.0) {
    let dm = textureSampleLevel(depthMap, linSamp, (base + vec2f(${WORLD}.0)) / ${WORLD * 2}.0, 0.0).x * 63.75;
    let tp = tsuProfile(dot(base, F.tsuA.xy) - F.tsuA.z, dm);
    g += F.tsuA.xy * (tp.z / max(1.0 + tp.w, 0.1));              // the slope of the displaced surface
  }
  // fine capillary ripples from two drifting noise layers
  let lod = max(log2(dist * 0.25), 0.0);
  let t = F.time;
  let a = textureSampleLevel(noiseTex, repSamp, base * 0.17 + vec2f(t * 0.021, t * 0.013), lod).rg;
  let b = textureSampleLevel(noiseTex, repSamp, base.yx * 0.43 - vec2f(t * 0.037, -t * 0.029), lod).ba;
  g += ((a - 0.5) * 0.30 + (b - 0.5) * 0.22) * exp(-dist * 0.012);
  // interactive ripples
  let suv = (base - F.simOrigin) / SIM_SIZE;
  if (all(suv > vec2f(0.01)) && all(suv < vec2f(0.99))) {
    let e = 1.0 / ${SIM_N}.0;
    let dx = SIM_SIZE / ${SIM_N}.0 * 2.0;
    g.x += (textureSampleLevel(simTex, linSamp, suv + vec2f(e, 0.0), 0.0).x - textureSampleLevel(simTex, linSamp, suv - vec2f(e, 0.0), 0.0).x) / dx;
    g.y += (textureSampleLevel(simTex, linSamp, suv + vec2f(0.0, e), 0.0).x - textureSampleLevel(simTex, linSamp, suv - vec2f(0.0, e), 0.0).x) / dx;
  }
  return normalize(vec3f(-g.x, 1.0, -g.y));
}
fn project(p: vec3f) -> vec3f {
  let c = F.viewProj * vec4f(p, 1.0);
  let n = c.xyz / c.w;
  return vec3f(n.x * 0.5 + 0.5, 0.5 - n.y * 0.5, select(n.z, 2.0, c.w <= 0.0));
}
fn onScreen(u: vec3f) -> bool { return all(u.xy > vec2f(0.002)) && all(u.xy < vec2f(0.998)) && u.z < 1.0; }
fn depthAt(uv: vec2f) -> f32 { return textureLoad(depthTex, vec2i(clamp(uv, vec2f(0.0), vec2f(0.9999)) * F.res), 0); }

@fragment fn fsWater(in: WOut) -> @location(0) vec4f {
  let dist = distance(F.camPos, in.wp);
  var n = surfaceNormal(in.base, dist);
  let v = normalize(F.camPos - in.wp);
  let suv = in.pos.xy / F.res;
  var col: vec3f;
  if (F.camUnder < 0.5) {
    if (dot(n, v) < 0.04) { n = normalize(n + v * (0.04 - dot(n, v))); }
    let cosv = max(dot(n, v), 0.0);
    let fr = 0.02 + 0.98 * pow(1.0 - cosv, 5.0);
    var r = reflect(-v, n); r.y = abs(r.y);
    let refl = skyColor(r, F.sunDir, 0.0, F.time, noiseTex, repSamp);
    var ruv = suv + n.xz * 0.04 / (1.0 + dist * 0.15);
    if (depthAt(ruv) < in.pos.z) { ruv = suv; }
    var refr = textureSampleLevel(sceneTex, linSamp, ruv, 0.0).rgb;
    if (depthAt(ruv) >= 1.0) { refr = WATERC * 0.8; }
    ${OHNO ? 'refr = mix(refr, WATERC * 0.8, smoothstep(50.0, 240.0, dist));' : ''}       // far seabed seen through the water melts into deep blue instead of a beige haze
    let hv = normalize(v + F.sunDir);
    let ndh = max(dot(n, hv), 0.0);
    let al = 0.006;
    let dd = ndh * ndh * (al - 1.0) + 1.0;
    let spec = SUNC * min(al / (PI * dd * dd) * 0.006 / max(cosv, 0.08), 60.0);
    col = mix(refr, refl, fr) + spec;
    if (F.tsuA.w > 0.0) {                                                    // white water: the breaking face, the curling lip and the churned wash behind
      let dm = textureSampleLevel(depthMap, linSamp, (in.base + vec2f(${WORLD}.0)) / ${WORLD * 2}.0, 0.0).x * 63.75;
      let tp = tsuProfile(dot(in.base, F.tsuA.xy) - F.tsuA.z, dm);
      let nz = textureSampleLevel(noiseTex, repSamp, in.base * 0.11 + vec2f(F.time * 0.05, 0.0), 0.0).g;
      let wash = smoothstep(10.0, 40.0, tp.x) * 0.22;
      var foam = clamp(smoothstep(0.9, 2.0, -tp.z) * 0.95 + smoothstep(-0.2, -0.9, tp.w) * 0.8 + wash, 0.0, 1.0);
      foam = clamp(foam * (0.55 + 0.9 * nz), 0.0, 1.0);
      col = mix(col, vec3f(0.02, 0.2, 0.22), clamp(abs(tp.z) * 0.35, 0.0, 0.7));         // looking into the steep face: dark green-blue water
      col = mix(col, vec3f(0.93, 0.97, 1.0) * (0.85 + 0.25 * max(dot(n, F.sunDir), 0.0)), foam * 0.85);      // bright white-blue foam, never beige
    }
    col = mix(col, vec3f(0.55, 0.69, 0.84), smoothstep(${OHNO ? 700 : 120}.0, ${OHNO ? 3400 : 390}.0, dist));
  } else {
    let nb = -n;
    var cosi = dot(nb, v);
    var nn = nb;
    if (cosi < 0.03) { nn = normalize(nb + v * (0.03 - cosi)); cosi = 0.03; }
    let k = 1.0 - IOR * IOR * (1.0 - cosi * cosi);
    // total internal reflection: march the reflected ray against the depth buffer
    let r = reflect(-v, nn);
    var refl = waterCol(r, max(-in.wp.y, 0.0), F.sunDir);
    var s = 0.4;
    for (var i = 0; i < 7; i++) {
      let q = in.wp + r * s;
      let u = project(q);
      if (!onScreen(u)) { break; }
      let d = depthAt(u.xy);
      if (d < u.z && d < 1.0) {
        let sp = F.invViewProj * vec4f(u.x * 2.0 - 1.0, 1.0 - u.y * 2.0, d, 1.0);
        let hit = sp.xyz / sp.w;
        if (distance(hit, q) < s * 0.6) {
          let c = textureSampleLevel(sceneTex, linSamp, u.xy, 0.0).rgb;
          refl = mix(refl, c, exp(-s * 0.06));
          break;
        }
      }
      s *= 1.8;
    }
    var R = 1.0;
    var refr = vec3f(0.0);
    if (k > 0.0) {                       // Snell's window
      let t = refract(-v, nn, IOR);
      R = 0.02 + 0.98 * pow(1.0 - sqrt(k), 5.0);
      refr = skyColor(t, F.sunDir, 1.0, F.time, noiseTex, repSamp);
      let u = project(in.wp + t * 6.0);
      if (onScreen(u)) {
        let d = depthAt(u.xy);
        if (d < 1.0) {
          let sp = F.invViewProj * vec4f(u.x * 2.0 - 1.0, 1.0 - u.y * 2.0, d, 1.0);
          if (sp.y / sp.w > 0.05) { refr = textureSampleLevel(sceneTex, linSamp, u.xy, 0.0).rgb; }
        }
      }
    }
    col = mix(refr, refl, R);
    let T = exp(-KVIEW * dist);
    col = col * T + waterCol(-v, max(-F.camPos.y, 0.0), F.sunDir) * (1.0 - T);
  }
  return vec4f(col, 1.0);
}


// foam trail: churned wash down the middle, two diverging crests at the edges
struct KOut { @builtin(position) pos: vec4f, @location(0) wp: vec3f, @location(1) a: vec4f };  // lateral, half width, strength, age
@vertex fn vsWake(@location(0) xz: vec2f, @location(1) a: vec4f) -> KOut {
  var p = displace(xz, 0.09 + distance(xz, F.camPos.xz) * 0.032);
  p.y += 0.025 + distance(xz, F.camPos.xz) * 0.002;
  var o: KOut; o.pos = F.viewProj * vec4f(p, 1.0); o.wp = p; o.a = a; return o;
}
@fragment fn fsWake(in: KOut) -> @location(0) vec4f {
  let lat = abs(in.a.x); let half = in.a.y; let age = in.a.w;
  let t = F.time;
  let n1 = textureSample(noiseTex, repSamp, in.wp.xz * 0.23 + vec2f(t * 0.013, 0.0)).r;
  let n2 = textureSample(noiseTex, repSamp, in.wp.xz * 0.81 - vec2f(0.0, t * 0.031)).g;
  let n = n1 * 0.6 + n2 * 0.4;
  let wash = (1.0 - smoothstep(0.35, 0.9 + age * 0.22, lat)) * exp(-age * 0.32);
  let edge = lat / half;
  let arms = smoothstep(0.66, 0.86, edge) * (1.0 - smoothstep(0.88, 1.0, edge)) * exp(-age * 0.14) * 1.25;
  var a = clamp((wash * 0.95 + arms) * smoothstep(0.38, 0.68, n + wash * 0.12), 0.0, 1.0) * in.a.z * 0.88;
  if (F.camUnder > 0.5) { a *= 0.3; }
  var col = (SUNC * max(F.sunDir.y, 0.0) * 0.85 + vec3f(0.4, 0.5, 0.65)) * (0.7 + 0.5 * n2);
  col = mix(col, vec3f(0.55, 0.69, 0.84), smoothstep(120.0, 390.0, distance(F.camPos, in.wp)));
  return vec4f(col * a, a);
}
`;

// ---------------------------------------------------------------- particles
const WGSL_PART = WGSL_COMMON + WGSL_G0 + /* wgsl */`
struct POut {
  @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) wp: vec3f,
  @location(2) col: vec4f, @location(3) @interpolate(flat) kind: f32,
};
const CORNERS = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                                vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
fn billboard(c: vec3f, size: f32, corner: vec2f) -> vec3f {
  let tc = normalize(F.camPos - c);
  var r = cross(vec3f(0.0, 1.0, 0.0), tc);
  if (dot(r, r) < 1e-5) { r = vec3f(1.0, 0.0, 0.0); }
  r = normalize(r);
  return c + (r * corner.x + cross(tc, r) * corner.y) * size;
}
@vertex fn vsPart(@builtin(vertex_index) vi: u32, @location(0) ps: vec4f, @location(1) col: vec4f) -> POut {
  var corners = CORNERS;
  let c = corners[vi];
  var o: POut;
  o.wp = billboard(ps.xyz, ps.w, c);
  o.pos = F.viewProj * vec4f(o.wp, 1.0);
  o.uv = c; o.col = col; o.kind = floor(col.a);
  o.col.a = fract(col.a);
  return o;
}
// "marine snow": stateless motes wrapped in a box around the camera
@vertex fn vsSnow(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> POut {
  var corners = CORNERS;
  let h = fract(sin(vec3f(f32(ii)) * vec3f(12.9898, 78.233, 37.719)) * 43758.5453);
  let drift = vec3f(sin(F.time * 0.21 + h.z * 6.0) * 0.4 + F.time * 0.03, -F.time * 0.025, cos(F.time * 0.17 + h.x * 6.0) * 0.4);
  let size3 = 14.0;
  let rel = fract((h * size3 + drift - F.camPos) / size3) * size3 - size3 * 0.5;
  let center = F.camPos + rel;
  var o: POut;
  let size = 0.004 + 0.008 * fract(h.x * 91.7);
  var a = 0.55 * smoothstep(7.0, 3.0, length(rel)) * smoothstep(0.25, 0.9, length(rel));
  if (center.y > -0.1 || F.camUnder < 0.5) { a = 0.0; }
  o.wp = billboard(center, size, corners[vi]);
  o.pos = F.viewProj * vec4f(o.wp, 1.0);
  o.uv = corners[vi]; o.kind = 2.0; o.col = vec4f(0.75, 0.85, 0.8, a);
  return o;
}
@fragment fn fsPart(in: POut) -> @location(0) vec4f {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let depth = max(-in.wp.y, 0.0);
  var light = downLight(depth) * 1.5 + vec3f(0.04);
  if (F.torch > 0.5) {
    let L = in.wp - F.camPos; let d = length(L);
    light += vec3f(2.5) * smoothstep(0.84, 0.97, dot(L / d, F.camFwd)) / (1.0 + d * d * 0.3);
  }
  var a: f32; var col: vec3f;
  if (in.kind < 0.5) {          // bubble: bright rim + highlight, mirror-like interior
    let r = sqrt(r2);
    let hl = smoothstep(0.32, 0.0, length(in.uv - vec2f(-0.3, 0.42)));
    a = (smoothstep(0.5, 0.93, r) * 0.7 + 0.07 + hl) * smoothstep(1.0, 0.9, r) * in.col.a;
    col = in.col.rgb * light * (0.7 + 0.5 * in.uv.y) + hl * 2.0 * light;
  } else if (in.kind < 1.5) {   // spray above water
    a = (1.0 - r2) * in.col.a; col = in.col.rgb * 2.0;
  } else if (in.kind > 2.5) {   // glowing sparks, visible in the dark
    a = (1.0 - r2) * in.col.a; col = in.col.rgb * 2.5;
  } else {                      // silt and snow
    a = (1.0 - r2) * (1.0 - r2) * in.col.a; col = in.col.rgb * light;
  }
  a = clamp(a, 0.0, 1.0) * smoothstep(0.12, 0.8, distance(in.wp, F.camPos));
  if (F.camUnder > 0.5) { a *= exp(-distance(in.wp, F.camPos) * 0.07); }
  return vec4f(col * a, a);
}
`;

// ---------------------------------------------------------------- caustics (seamless tile)
const WGSL_CAUSTICS = WGSL_COMMON + /* wgsl */`
@group(0) @binding(0) var<uniform> F: Frame;
struct COut { @builtin(position) pos: vec4f, @location(0) o: vec2f, @location(1) n: vec2f };
const GRID: u32 = 128u;
@vertex fn vsCaust(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> COut {
  let cell = vec2u(vi % (GRID + 1u), vi / (GRID + 1u));
  let xz = vec2f(cell) / f32(GRID) * CTILE;
  // wave vectors are integer multiples of 2pi/CTILE so the pattern tiles exactly
  var W = array<vec2f, 11>(vec2f(5.0, 2.0), vec2f(-3.0, 6.0), vec2f(8.0, -3.0), vec2f(2.0, 9.0), vec2f(-9.0, -5.0),
    vec2f(12.0, 4.0), vec2f(-5.0, 13.0), vec2f(7.0, -14.0), vec2f(-17.0, 3.0), vec2f(11.0, 16.0), vec2f(-3.0, -4.0));
  var h = 0.0; var g = vec2f(0.0);
  for (var i = 0; i < 11; i++) {
    let k = W[i] * (2.0 * PI / CTILE);
    let kl = length(k);
    let om = sqrt(9.81 * kl);
    let amp = 0.21 / (kl * kl) * (1.0 + 0.25 * sin(f32(i) * 7.0));
    let ph = dot(k, xz) - om * F.time * 0.8 + f32(i) * 2.399;
    h += amp * sin(ph);
    g += k * amp * cos(ph);
  }
  let n = normalize(vec3f(-g.x, 1.0, -g.y));
  let r = refract(vec3f(0.0, -1.0, 0.0), n, 1.0 / IOR);
  let q = xz + r.xz * ((4.5 + h) / -r.y);
  let off = vec2f(f32(ii % 3u), f32(ii / 3u)) - 1.0;
  let uv = q / CTILE + off;
  var o: COut;
  o.pos = vec4f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, 0.0, 1.0);
  o.o = xz; o.n = q;
  return o;
}
@fragment fn fsCaust(in: COut) -> @location(0) vec4f {
  // light density = original area / refracted area (energy conservation)
  let a = dpdx(in.o); let b = dpdy(in.o);
  let c = dpdx(in.n); let d = dpdy(in.n);
  let oa = abs(a.x * b.y - a.y * b.x);
  let na = abs(c.x * d.y - c.y * d.x);
  return vec4f(min(oa / max(na, 1e-9), 8.0), 0.0, 0.0, 0.0);
}
`;

// ---------------------------------------------------------------- light shafts (half res)
const WGSL_QUAD = /* wgsl */`
struct QOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex fn vsQuad(@builtin(vertex_index) vi: u32) -> QOut {
  let x = f32((vi << 1u) & 2u) * 2.0 - 1.0;
  let y = f32(vi & 2u) * 2.0 - 1.0;
  var o: QOut; o.pos = vec4f(x, y, 0.0, 1.0); o.uv = vec2f(x * 0.5 + 0.5, 0.5 - y * 0.5); return o;
}
fn ign(p: vec2f) -> f32 { return fract(52.9829189 * fract(dot(p, vec2f(0.06711056, 0.00583715)))); }
`;

const WGSL_VOL = WGSL_COMMON + WGSL_G0 + WGSL_QUAD + /* wgsl */`
@group(1) @binding(0) var depthTex: texture_depth_2d;
@fragment fn fsVol(in: QOut) -> @location(0) vec4f {
  if (F.camUnder < 0.5) { return vec4f(0.0); }
  let d = textureLoad(depthTex, vec2i(in.uv * F.res), 0);
  let w = F.invViewProj * vec4f(in.uv.x * 2.0 - 1.0, 1.0 - in.uv.y * 2.0, d, 1.0);
  let wp = w.xyz / w.w;
  let rd = normalize(wp - F.camPos);
  var tmax = min(distance(wp, F.camPos), 32.0);
  if (rd.y > 0.0) { tmax = min(tmax, -F.camPos.y / rd.y); }
  let s = refrSun(F.sunDir);
  let STEPS = 10;
  let dt = tmax / f32(STEPS);
  let jit = ign(in.pos.xy + vec2f(fract(F.time * 7.3) * 64.0, 0.0));
  var shafts = 0.0;
  var tint = vec3f(0.0);
  var beam = 0.0;
  for (var i = 0; i < STEPS; i++) {
    let t = (f32(i) + jit) * dt;
    let p = F.camPos + rd * t;
    let depth = max(-p.y, 0.0);
    let q = p.xz + s.xz / s.y * (-p.y);
    let a = textureSampleLevel(caustTex, repSamp, q / (CTILE * 3.1), 0.0).r;
    let b = textureSampleLevel(caustTex, repSamp, q.yx / (CTILE * 1.9) + vec2f(0.4, 0.2), 0.0).r;
    let lightv = pow(min(a, b), 1.6);
    tint += lightv * shadowAt(p) * downLight(depth) * exp(-t * 0.075) * dt;
    if (F.torch > 0.5) {
      let L = p - (F.camPos + vec3f(0.0, -0.18, 0.0));
      let l = length(L);
      beam += smoothstep(0.90, 0.985, dot(L / max(l, 1e-3), F.camFwd)) / (1.0 + l * l * 0.5) * exp(-l * 0.12) * dt;
    }
  }
  let g = 0.5;
  let ct = dot(rd, -s);
  let phase = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * ct, 1.5);
  var col = vec3f(0.30, 0.85, 1.0) * tint * phase * 0.016;
  col += vec3f(0.55, 0.75, 0.72) * beam * 0.045;
  return vec4f(col, 1.0);
}
`;

const WGSL_POST = WGSL_COMMON + WGSL_QUAD + /* wgsl */`
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var hdrTex: texture_2d<f32>;
@group(0) @binding(2) var volTex: texture_2d<f32>;
@group(0) @binding(3) var linSamp: sampler;
fn tone(c: vec3f) -> vec3f {
  let x = c * F.exposure;
  return pow(clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2));
}
fn fetch(uv: vec2f) -> vec3f { return tone(textureSampleLevel(hdrTex, linSamp, uv, 0.0).rgb); }
fn luma(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }
@fragment fn fsPost(in: QOut) -> @location(0) vec4f {
  let under = F.camUnder > 0.5;
  var uv = in.uv;
  if (under) { uv += vec2f(sin(uv.y * 21.0 + F.time * 1.7), cos(uv.x * 17.0 + F.time * 1.4)) * 0.0012; }
  let px = 1.0 / F.res;
  // lightweight edge anti-aliasing: blur along high-contrast edges only
  var c = fetch(uv);
  let nw = luma(fetch(uv + vec2f(-0.6, -0.6) * px)); let ne = luma(fetch(uv + vec2f(0.6, -0.6) * px));
  let sw = luma(fetch(uv + vec2f(-0.6, 0.6) * px));  let se = luma(fetch(uv + vec2f(0.6, 0.6) * px));
  let range = max(max(nw, ne), max(sw, se)) - min(min(nw, ne), min(sw, se));
  if (range > 0.08) {
    var dir = vec2f(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
    dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + 0.03), vec2f(-3.0), vec2f(3.0)) * px;
    c = mix(c, 0.5 * (fetch(uv + dir * 0.17) + fetch(uv - dir * 0.17)), 0.75);
  }
  // light shafts, softly upsampled
  let o = px * 3.0;
  var v = textureSampleLevel(volTex, linSamp, uv + vec2f(-o.x, -o.y), 0.0).rgb;
  v += textureSampleLevel(volTex, linSamp, uv + vec2f(o.x, -o.y), 0.0).rgb;
  v += textureSampleLevel(volTex, linSamp, uv + vec2f(-o.x, o.y), 0.0).rgb;
  v += textureSampleLevel(volTex, linSamp, uv + vec2f(o.x, o.y), 0.0).rgb;
  c = 1.0 - (1.0 - c) * (1.0 - clamp(v * 0.25 * F.exposure, vec3f(0.0), vec3f(1.0)));
  // dive mask
  let q = in.uv - 0.5;
  if (under) {
    c *= 1.0 - smoothstep(0.42, 0.80, length(q * vec2f(1.0, 1.15))) * 0.7;
  } else { c *= 1.0 - dot(q, q) * 0.3; }
  c += (ign(in.pos.xy) - 0.5) / 255.0;
  return vec4f(c, 1.0);
}
`;

// ---------------------------------------------------------------- compute: scrolling ripple simulation
const WGSL_SIM = /* wgsl */`
struct SimP { dt: f32, n: u32, shift: vec2i, drops: array<vec4f, 48> };  // x, z (texels), radius, height kick
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var dst: texture_storage_2d<rgba16float, write>;
@group(0) @binding(2) var<uniform> P: SimP;
const N: i32 = ${SIM_N};
const DX: f32 = ${SIM_SIZE}.0 / ${SIM_N}.0;
fn ld(p: vec2i) -> vec2f {
  if (any(p < vec2i(0)) || any(p >= vec2i(N))) { return vec2f(0.0); }
  return textureLoad(src, p, 0).xy;
}
@compute @workgroup_size(8, 8) fn simMain(@builtin(global_invocation_id) gid: vec3u) {
  let ip = vec2i(gid.xy);
  let sp = ip + P.shift;              // window follows the diver
  let c = ld(sp);
  let l = ld(sp + vec2i(-1, 0)).x; let r = ld(sp + vec2i(1, 0)).x;
  let u = ld(sp + vec2i(0, -1)).x; let d = ld(sp + vec2i(0, 1)).x;
  var v = c.y + (l + r + u + d - 4.0 * c.x) / (DX * DX) * 1.8 * P.dt;
  let edge = f32(min(min(ip.x, N - 1 - ip.x), min(ip.y, N - 1 - ip.y)));
  v *= exp(-(0.5 + (1.0 - smoothstep(0.0, 20.0, edge)) * 8.0) * P.dt);
  var h = c.x + v * P.dt;
  h *= 1.0 - 0.15 * P.dt;
  for (var i = 0u; i < P.n; i++) {
    let D = P.drops[i];
    let q = distance(vec2f(ip), D.xy) / max(D.z, 1.0);
    if (q < 1.0) { h += D.w * (0.5 + 0.5 * cos(q * 3.14159265)); }
  }
  textureStore(dst, ip, vec4f(clamp(h, -0.4, 0.4), v, 0.0, 0.0));
}
`;
