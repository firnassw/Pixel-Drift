"use strict";

/* =========================================================================
   ASCII Animals New Tab
   Animals are procedural shapes sampled onto a coarse cell grid. Solid parts
   become tinted square cells, wispy parts (tentacles, antennae, trails)
   become monospace glyphs.
   ========================================================================= */

// ---------- small math helpers ----------

const TAU = Math.PI * 2;
const sq = (x) => x * x;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const ell = (u, v, cu, cv, ru, rv) => sq((u - cu) / ru) + sq((v - cv) / rv);
const angleDiff = (a, b) => {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};

function hash2(i, j, s) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x, y, s) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf);
  const sy = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s);
  const b = hash2(xi + 1, yi, s);
  const c = hash2(xi, yi + 1, s);
  const d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// ---------- sampler output (reused to avoid allocations) ----------

const out = { r: 0, g: 0, b: 0, a: 1, ch: null, shine: 0 };

function hit(c, a = 1, shine = 0, k = 1) {
  out.r = c[0] * k;
  out.g = c[1] * k;
  out.b = c[2] * k;
  out.a = a;
  out.ch = null;
  out.shine = shine;
  return true;
}

function glyph(chars, c, a = 1, k = 1) {
  out.r = c[0] * k;
  out.g = c[1] * k;
  out.b = c[2] * k;
  out.a = a;
  out.ch = chars;
  out.shine = 0;
  return true;
}

const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
const WHITE = [240, 244, 255];

/* =========================================================================
   Animals
   Each sampler works in sprite units: +u points the way the animal faces,
   v is lateral. `prep` runs once per frame per animal.
   ========================================================================= */

const ANIMALS = [
  {
    id: "koi",
    label: "Koi",
    swatch: [250, 204, 21],
    radius: 13,
    count: 20,
    speed: 4.4,
    turn: 1.1,
    phaseRate: 5,
    mode: "wander",
    feeds: true,
    hint: "Click the water to feed the koi",
    retarget: [2.5, 6],
    direction: 0,
    spread: 0.9,
    trail: { chars: "~-~=", color: [150, 175, 210], life: 1.8, at: [[-10, 0]] },
    variants: [
      { base: [236, 232, 226], patch: [214, 48, 36], thr: 0.5 },
      { base: [236, 232, 226], patch: [205, 45, 35], thr: 0.55, dark: [30, 30, 34] },
      { base: [244, 196, 44], patch: [250, 150, 30], thr: 0.72 },
      { base: [240, 118, 38], patch: [255, 172, 72], thr: 0.68 },
      { base: [214, 220, 228], patch: [176, 186, 202], thr: 0.6 },
    ],
    prep(e, sway) {
      e.amp = 1.3 * (0.35 + sway);
    },
    sample(u, v, e) {
      if (u < -12.6 || u > 8.4) return false;
      const P = e.pal;
      const tw = clamp((8 - u) / 20, 0, 1);
      const vv = v - e.amp * Math.sin(e.phase - u * 0.34) * tw * tw * 1.6;
      const av = Math.abs(vv);
      let hw = 0;
      if (u > 3.6) hw = 3.0 * Math.sqrt(Math.max(0, 1 - sq((u - 3.6) / 4.7)));
      else if (u > -8) hw = 0.75 + 2.25 * Math.pow((u + 8) / 11.6, 1.25);
      if (av < hw) {
        if (u > 5.5 && u < 6.9 && av > hw - 1.15 && av < hw - 0.2) return hit([22, 22, 26]);
        const n = vnoise(u * 0.3 + e.seed * 7, vv * 0.42, e.seed);
        let c = n > P.thr ? P.patch : P.base;
        if (P.dark && vnoise(u * 0.45, vv * 0.5 + 9, e.seed + 3) > 0.68) c = P.dark;
        const k = hw - av < 0.65 ? 0.78 : av < 0.5 ? 1.05 : 1;
        return hit(c, 1, 0.2, k);
      }
      const fin = mix(P.base, WHITE, 0.25);
      if (u > 0.2 && u < 3.4 && ell(u + (av - hw) * 0.45, av, 1.6, hw + 1.1, 1.3, 1.3) < 1) return hit(fin, 0.55);
      if (u <= -7.4) {
        const t = -7.4 - u;
        const fw = 0.55 + t * 0.72;
        if (av < fw && !(t > 3.7 && av < (t - 3.7) * 1.1)) return hit(fin, 0.62);
      }
      return false;
    },
  },
  {
    id: "jellyfish",
    label: "Jellyfish",
    swatch: [217, 70, 239],
    scale: 1.35,
    radius: 17,
    count: 15,
    speed: 3.2,
    turn: 0.6,
    phaseRate: 2.6,
    mode: "flow",
    rippleChars: "°",
    hint: "Tap to make the jellyfish pulse away",
    onScare(e) {
      // start a fresh contraction right away
      e.phase = Math.floor(e.phase / TAU) * TAU + TAU + 0.1;
    },
    direction: 0,
    spread: 0.12,
    trail: { chars: "°.o", color: [220, 120, 210], life: 1.4, at: [[-15, -2], [-15, 2]] },
    variants: [
      { bell: [232, 56, 182], core: [255, 172, 230], arm: [240, 112, 202] },
      { bell: [168, 78, 240], core: [226, 182, 255], arm: [190, 122, 250] },
      { bell: [255, 96, 142], core: [255, 192, 208], arm: [255, 132, 172] },
    ],
    prep(e) {
      const c = Math.pow(Math.max(0, Math.sin(e.phase)), 2);
      e.c = c;
      e.Rw = 5.4 * (1 - 0.2 * c);
      e.H = 4.6 * (1 + 0.18 * c);
      e.speedMod = 0.35 + 1.4 * c;
    },
    wobble(e, t) {
      return 0.18 * Math.sin(t * 0.4 + e.seed * 3);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (u >= -0.5) {
        const d = sq(Math.max(u, 0) / e.H) + sq(v / e.Rw);
        if (d < 1) {
          if (u < 0 && ((Math.floor((v + 40) * 0.8) & 1) === 1)) return false;
          const glow = 1 + 0.35 * e.c;
          if (d < 0.32) return hit(P.core, 0.95, 0.2, glow);
          if (d > 0.78) return hit(P.bell, 0.95, 0, 0.72 * glow);
          return hit(P.bell, 0.95, 0.15, glow);
        }
        return false;
      }
      const depth = -u;
      if (depth > 16) return false;
      const armW = 1.5 + 0.5 * Math.sin(e.phase * 0.8 + depth * 0.6);
      if (depth < 8.5 && av < armW * (1 - depth / 12)) return glyph("$§%&", P.arm, 0.95 - depth * 0.05);
      const pull = 1 - 0.12 * e.c;
      for (let k = -4.3; k <= 4.4; k += 2.15) {
        if (Math.abs(k) < 1) continue;
        const cx = k * pull + 0.9 * Math.sin(e.phase * 0.7 + depth * 0.42 + k) * (depth / 12);
        if (Math.abs(v - cx) < 0.6) return glyph("()|:", P.arm, 0.85 * (1 - depth / 16), 0.8);
      }
      return false;
    },
  },
  {
    id: "rockets",
    label: "Rocket",
    swatch: [249, 115, 22],
    radius: 13,
    count: 15,
    speed: 6.2,
    turn: 0.9,
    phaseRate: 11,
    mode: "flow",
    hint: "Tap to boost the rockets",
    onScare(e) {
      // flare the flame right away
      e.phase = Math.floor(e.phase / TAU) * TAU + Math.PI / 2;
    },
    direction: 55,
    spread: 0.16,
    trail: { chars: "*+.·", color: [255, 160, 80], life: 1.0, at: [[-10, 0]] },
    variants: [
      { body: [238, 240, 244], nose: [224, 49, 49], fin: [224, 49, 49], band: [90, 100, 118], window: [86, 196, 235], flame: [255, 140, 40], flameEdge: [240, 84, 32], core: [255, 220, 120] },
      { body: [244, 236, 226], nose: [240, 110, 50], fin: [240, 110, 50], band: [110, 96, 84], window: [96, 210, 220], flame: [255, 170, 60], flameEdge: [238, 100, 36], core: [255, 232, 150] },
      { body: [232, 238, 246], nose: [196, 40, 70], fin: [196, 40, 70], band: [76, 88, 112], window: [120, 220, 255], flame: [255, 128, 48], flameEdge: [226, 70, 40], core: [255, 214, 110] },
    ],
    prep(e) {
      e.flame = 3.4 + 1.25 * Math.sin(e.phase) + 0.65 * Math.sin(e.phase * 2.7 + e.seed);
    },
    wobble(e, t) {
      return 0.06 * Math.sin(t * 1.4 + e.seed * 3);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (u < -4.6) {
        const d = -4.6 - u;
        if (d >= e.flame) return false;
        const w = 1.95 * (1 - d / e.flame) + 0.25;
        if (av >= w) return false;
        if (av < w * 0.45 && d < e.flame * 0.55) return hit(P.core, 0.95, 0.3);
        return hit(d < e.flame * 0.45 ? P.flame : P.flameEdge, 0.95);
      }
      if (u > -6.2 && u < -1.8 && av > 1.35) {
        const finW = 1.6 + (-1.8 - u) * 0.62;
        if (av < finW) return hit(P.fin, 1, 0.1, av > finW - 0.7 ? 0.75 : 1);
      }
      let hw;
      if (u > 4.2) hw = 2.35 * Math.sqrt(Math.max(0, 1 - sq((u - 4.2) / 4.6)));
      else hw = 2.35 - 0.25 * clamp((-2 - u) / 2.6, 0, 1);
      if (u < -4.6 || av >= hw) return false;
      if (u > 5.9) return hit(P.nose, 1, 0.25, av > hw - 0.6 ? 0.8 : 1);
      if (ell(u, v, 2.4, 0, 1.35, 1.35) < 1) {
        if (ell(u, v, 2.75, -0.35, 0.5, 0.5) < 1) return hit(WHITE, 1, 0.4);
        return hit(P.window, 1, 0.3);
      }
      if (u < -3.4) return hit(P.band, 1, 0, 0.9);
      return hit(P.body, 1, 0.18, av > hw - 0.65 ? 0.72 : v < -0.8 ? 1.06 : 1);
    },
  },
  {
    id: "planets",
    label: "Planet",
    swatch: [139, 92, 246],
    scale: 1.3,
    radius: 12,
    count: 12,
    speed: 2.1,
    turn: 0.35,
    phaseRate: 1.4,
    mode: "flow",
    hint: "Tap to nudge the planets",
    direction: 90,
    spread: 0.22,
    trail: { chars: "·.*", color: [180, 160, 255], life: 1.6, at: [[-11, 0]] },
    variants: [
      { bandA: [139, 92, 246], bandB: [96, 64, 200], cap: [196, 170, 255], spot: [255, 150, 200], ring: [216, 200, 255], ringInner: [170, 150, 240], ringEdge: [140, 120, 210] },
      { bandA: [64, 170, 220], bandB: [40, 110, 190], cap: [170, 230, 250], spot: [120, 255, 210], ring: [190, 230, 250], ringInner: [130, 190, 235], ringEdge: [96, 150, 205] },
      { bandA: [220, 90, 180], bandB: [160, 56, 150], cap: [255, 190, 230], spot: [255, 210, 120], ring: [250, 210, 240], ringInner: [225, 165, 220], ringEdge: [190, 130, 195] },
    ],
    prep(e) {
      e.pulse = 0.5 + 0.5 * Math.sin(e.phase);
    },
    wobble(e, t) {
      return 0.05 * Math.sin(t * 0.35 + e.seed * 2);
    },
    sample(u, v, e) {
      const P = e.pal;
      const ca = Math.cos(-0.32);
      const sa = Math.sin(-0.32);
      const ru = u * ca - v * sa;
      const rv = u * sa + v * ca;
      const ringD = sq(ru / 9.6) + sq(rv / 2.7);
      const d = Math.hypot(u, v);
      const front = v > -0.4;
      if (ringD < 1 && ringD > 0.42 && (d > 5.3 || front)) {
        const band = ringD > 0.8 ? P.ringEdge : ringD < 0.55 ? P.ringInner : P.ring;
        return hit(band, 0.92, 0.12, front && d <= 5.3 ? 0.92 : 1);
      }
      if (d >= 5.3) return false;
      let c = Math.floor((v + 5.3) / 1.75) % 2 ? P.bandA : P.bandB;
      if (v < -3.4) c = P.cap;
      if (ell(u, v, 1.8, 1.6, 1.5, 0.9) < 1) c = P.spot;
      const shade = d > 4.65 ? 0.7 : u < -2 && v < -2 ? 1.12 : 1;
      return hit(c, 1, 0.18, shade * (0.97 + 0.06 * e.pulse));
    },
  },
  {
    id: "ghosts",
    label: "Ghost",
    swatch: [165, 243, 252],
    radius: 10,
    count: 17,
    speed: 3.4,
    turn: 1.0,
    phaseRate: 4.2,
    mode: "flow",
    rippleChars: "o°",
    hint: "Tap to spook the ghosts",
    direction: 90,
    spread: 0.3,
    trail: { chars: "~·", color: [170, 230, 240], life: 1.2, at: [[0, 6]] },
    variants: [
      { body: [240, 248, 255], shade: [150, 220, 235], eye: [24, 34, 52], cheek: [255, 160, 190] },
      { body: [232, 255, 240], shade: [140, 230, 190], eye: [22, 44, 38], cheek: [255, 170, 170] },
      { body: [246, 238, 255], shade: [190, 170, 250], eye: [40, 30, 64], cheek: [255, 150, 205] },
    ],
    prep(e) {
      e.bob = Math.sin(e.phase);
    },
    wobble(e, t) {
      return 0.12 * Math.sin(t * 0.9 + e.seed * 4);
    },
    sample(u, v, e) {
      const P = e.pal;
      const au = Math.abs(u);
      const vv = v - 0.35 * e.bob;
      const wave = 0.85 * Math.sin(u * 1.35 + e.phase * 1.6);
      if (au >= 4.7 || vv <= -4.8 || vv >= 3.7 + wave) return false;
      let hw = 4.7;
      if (vv < -1) hw = 4.7 * Math.sqrt(Math.max(0, 1 - sq((vv + 1) / 3.8)));
      if (au > hw) return false;
      if (ell(au, vv, 1.85, -1.4, 0.62, 1.05) < 1) {
        if (ell(au, vv, 1.62, -1.85, 0.26, 0.4) < 1) return hit(WHITE, 1, 0.3);
        return hit(P.eye);
      }
      if (ell(u, vv, 0, 0.7, 0.5, 0.65) < 1) return hit(P.eye, 0.9);
      if (ell(au, vv, 3.1, 0.2, 0.95, 0.6) < 1) return hit(P.cheek, 0.75);
      const c = mix(P.body, P.shade, clamp((vv + 4.8) / 9, 0, 1) * 0.55);
      return hit(c, 1, 0.22, au > hw - 0.7 ? 0.86 : vv < -3 ? 1.08 : 1);
    },
  },
  {
    id: "donuts",
    label: "Donut",
    swatch: [244, 114, 182],
    scale: 1.1,
    radius: 9,
    count: 15,
    speed: 2.7,
    turn: 0.7,
    phaseRate: 2.2,
    mode: "flow",
    hint: "Tap to bounce the donuts",
    direction: 90,
    spread: 0.4,
    trail: { chars: "·+*", color: [255, 150, 200], life: 1.3, at: [[-7, 0]] },
    variants: [
      { frost: [255, 120, 180], dough: [232, 178, 110], sprinkles: [[255, 255, 255], [80, 200, 255], [255, 220, 80], [120, 255, 170], [180, 120, 255]] },
      { frost: [122, 78, 52], dough: [238, 190, 124], sprinkles: [[255, 255, 255], [255, 150, 200], [255, 220, 80], [140, 220, 255]] },
      { frost: [110, 200, 230], dough: [232, 178, 110], sprinkles: [[255, 255, 255], [255, 120, 180], [255, 230, 120], [150, 255, 190]] },
    ],
    prep(e) {
      e.rot = e.phase * 0.1;
    },
    wobble(e, t) {
      return 0.15 * Math.sin(t * 0.8 + e.seed * 5);
    },
    sample(u, v, e) {
      const P = e.pal;
      const d = Math.hypot(u, v);
      if (d > 6.0 || d < 1.85) return false;
      const ang = Math.atan2(v, u);
      const frostR = 5.05 + 0.55 * Math.sin(ang * 5 + e.seed) + 0.3 * Math.sin(ang * 9 - e.seed * 2);
      if (d >= frostR) return hit(P.dough, 1, 0.1, d > 5.45 ? 0.75 : 1);
      if (d < 2.35) return hit(P.dough, 1, 0, 0.8);
      const ca = Math.cos(e.rot);
      const sa = Math.sin(e.rot);
      const ru = u * ca - v * sa;
      const rv = u * sa + v * ca;
      const h = hash2(Math.floor(ru * 1.15), Math.floor(rv * 1.15), e.seed + 11);
      if (h > 0.86) return hit(P.sprinkles[((h * 997) | 0) % P.sprinkles.length], 1, 0.25);
      return hit(P.frost, 1, 0.25, d > frostR - 0.65 ? 0.78 : u < -2 && v < -2 ? 1.1 : 1);
    },
  },
  {
    id: "moons",
    label: "Moon",
    swatch: [253, 224, 71],
    scale: 1.2,
    radius: 11,
    count: 12,
    speed: 1.9,
    turn: 0.3,
    phaseRate: 1.6,
    mode: "flow",
    hint: "Tap to make the moons glow",
    onScare(e) {
      // jump straight to peak glow
      e.phase = Math.floor(e.phase / TAU) * TAU + Math.PI / 2;
    },
    direction: 90,
    spread: 0.2,
    trail: { chars: "·*", color: [250, 225, 170], life: 1.8, at: [[-8, 1]] },
    variants: [
      { body: [250, 232, 180], crater: [222, 196, 140] },
      { body: [252, 214, 130], crater: [224, 182, 96] },
      { body: [226, 232, 244], crater: [190, 198, 216] },
    ],
    prep(e) {
      e.glow = 0.5 + 0.5 * Math.sin(e.phase);
    },
    wobble(e, t) {
      return 0.05 * Math.sin(t * 0.4 + e.seed * 2);
    },
    sample(u, v, e) {
      const P = e.pal;
      const d = Math.hypot(u, v);
      const cut = Math.hypot(u - 2.9, v + 1.5);
      if (d < 6.0 && cut > 5.05) {
        if (ell(u, v, -2.6, 1.8, 1.05, 1.05) < 1) return hit(P.crater, 1, 0, 0.95);
        if (ell(u, v, -3.6, -1.6, 0.75, 0.75) < 1) return hit(P.crater, 1, 0, 0.95);
        if (ell(u, v, -1.2, 3.6, 0.6, 0.6) < 1) return hit(P.crater, 1, 0, 0.95);
        const edge = cut < 5.75 ? 0.82 : d > 5.35 ? 0.88 : 1.05;
        return hit(P.body, 1, 0.3, edge * (0.96 + 0.1 * e.glow));
      }
      if (d >= 6.0 && d < 7.4 && cut > 5.05) return hit(P.body, 0.1 + 0.08 * e.glow);
      const stars = [[5.6, -4.6], [6.6, 2.6], [-5.2, -5.6]];
      for (const [su, sv] of stars) {
        if (Math.hypot(u - su, v - sv) < 0.85) return glyph("*+", P.body, 0.35 + 0.55 * e.glow);
      }
      return false;
    },
  },

  {
    id: "hotwheels",
    label: "Hot Wheels",
    swatch: [255, 107, 0],
    radius: 17,
    count: 15,
    speed: 13,
    turn: 1.7,
    phaseRate: 16,
    mode: "race",
    flipX: true,
    scale: 1.12,
    hoverShy: true,
    hint: "Tap to boost the Hot Wheels cars",
    direction: 90,
    spread: 0.1,
    trail: { chars: "-=~\u00b7", color: [255, 150, 60], life: 0.9, at: [[-13.5, 1.6]] },
    variants: [
      { body: [255, 107, 0], accent: [30, 90, 220], stripe: [245, 246, 248], glass: [38, 62, 96] },
      { body: [35, 95, 225], accent: [255, 107, 0], stripe: [255, 140, 30], glass: [30, 48, 84] },
      { body: [220, 40, 45], accent: [250, 200, 40], stripe: [245, 246, 248], glass: [44, 40, 66] },
      { body: [20, 178, 172], accent: [24, 42, 84], stripe: [255, 120, 180], glass: [26, 58, 78] },
    ],
    prep(e, sway, t) {
      e.bob = 0.28 * Math.sin(e.phase * 0.3 + e.seed);
      e.flame = 2.7 + 0.85 * Math.sin(e.phase * 1.7 + e.seed) + 3.0 * e.scared;
      // cruising speed surges a little; a tap (scared) is a boost burst
      e.speedMod = (1 + 0.22 * Math.sin(t * 0.45 + e.seed * 1.7)) * (1 + 1.5 * e.scared);
    },
    wobble(e, t) {
      return 0.035 * Math.sin(t * 0.7 + e.seed * 3);
    },
    sample(u, v, e) {
      const P = e.pal;
      const vv = v - e.bob;
      // exhaust flame behind the rear bumper
      if (u < -12.2) {
        const d = -12.2 - u;
        if (d >= e.flame) return false;
        const w = 1.05 * (1 - d / e.flame) + 0.18;
        const fv = Math.abs(vv - 1.55);
        if (fv >= w) return false;
        if (fv < w * 0.42 && d < e.flame * 0.55) return hit([255, 236, 170], 0.95, 0.3);
        return hit(d < e.flame * 0.5 ? [255, 150, 40] : [240, 80, 30], 0.95);
      }
      // rear spoiler wing + strut
      if (u >= -13.2 && u <= -9.6 && vv >= -4.5 && vv <= -3.8) return hit(P.accent, 1, 0.15, vv < -4.25 ? 1.08 : 0.85);
      if (u >= -10.4 && u <= -9.7 && vv > -3.8 && vv < -1.7) return hit([30, 32, 38]);
      // wheels with spinning hubcap spokes; arch cut-out around them
      for (const wx of [8.2, -8.2]) {
        const dx = u - wx;
        const dy = vv - 2.6;
        const d = Math.hypot(dx, dy);
        if (d < 2.55) {
          if (d > 2.15) return hit([24, 24, 28], 1, 0, 0.9);
          if (d > 1.5) return hit([52, 54, 60]);
          if (d < 0.45) return hit([200, 206, 216], 1, 0.25);
          const spoke = Math.abs(Math.sin(2 * (Math.atan2(dy, dx) + e.phase)));
          return hit(spoke < 0.5 ? [196, 202, 212] : [40, 42, 48], 1, 0.15);
        }
        if (d < 3.05 && vv < 2.7) return false;
      }
      if (u < -12 || u > 12.5) return false;
      // sleek wedge silhouette: piecewise top profile, nose low at +u
      let top;
      if (u < -8) top = lerp(-1.3, -2.0, (u + 12) / 4);
      else if (u < -5) top = lerp(-2.0, -4.1, (u + 8) / 3);
      else if (u < -1) top = lerp(-4.1, -4.7, (u + 5) / 4);
      else if (u < 2.5) top = lerp(-4.7, -4.3, (u + 1) / 3.5);
      else if (u < 5) top = lerp(-4.3, -2.7, (u - 2.5) / 2.5);
      else if (u < 8) top = lerp(-2.7, -2.0, (u - 5) / 3);
      else if (u < 11) top = lerp(-2.0, -1.1, (u - 8) / 3);
      else top = lerp(-1.1, 0.4, (u - 11) / 1.5);
      const bot = u > 11 ? lerp(2.3, 1.4, (u - 11) / 1.5) : u < -11 ? lerp(1.8, 2.3, u + 12) : 2.3;
      if (vv < top || vv > bot) return false;
      // glass cabin with a body-colored B-pillar
      if (u > -5.2 && u < 3.2 && vv < -2.05 && vv > top + 0.45) {
        if (u > -0.6 && u < 0.1) return hit(P.body, 1, 0.15);
        return hit(P.glass, 1, 0.35, vv < top + 1.1 ? 1.3 : 1);
      }
      if (ell(u, vv, 11.2, -0.55, 0.95, 0.5) < 1) return hit([255, 240, 180], 1, 0.4);
      if (u < -11.35 && vv > -1.25 && vv < -0.35) return hit([255, 60, 60], 1, 0.3);
      // racing stripe along the flank
      if (vv > -0.95 && vv < -0.15 && u > -11.6 && u < 11.4) return hit(P.stripe, 1, 0.2);
      // number roundel on the door
      if (ell(u, vv, -1.5, 1.05, 1.45, 1.05) < 1) {
        if (ell(u, vv, -1.5, 1.05, 0.62, 0.5) < 1) return hit(P.accent, 1, 0.15);
        return hit([245, 246, 248], 1, 0.15);
      }
      if (u > 10.6 && vv > 1.55) return hit([28, 30, 36]); // front splitter
      const k = vv < top + 0.55 ? 1.14 : vv > 1.7 ? 0.72 : 1;
      return hit(P.body, 1, 0.22, k);
    },
  },
];

const ANIMAL_BY_ID = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));

/* =========================================================================
   Settings
   ========================================================================= */

const STORAGE_KEY = "asciiNewtab.v1";

function defaultTune() {
  return Object.fromEntries(ANIMALS.map((a) => [a.id, { direction: a.direction, spread: a.spread }]));
}

const DEFAULTS = {
  animal: "koi",
  name: "Wahid",
  clock24: false,
  iphoneClock: true,
  shortcuts: true,
  autohide: true,
  hideMenu: false,
  density: 1,
  speed: 1,
  size: 1,
  depth: 0.6,
  sway: 0.5,
  cell: 9,
  trails: true,
  bokeh: true,
  random: false,
  reach: 220,
  scare: 1,
  tune: defaultTune(),
};

let settings = structuredClone(DEFAULTS);

const hasChromeStorage = typeof chrome !== "undefined" && chrome.storage && chrome.storage.sync;

async function loadSettings() {
  let saved = null;
  try {
    if (hasChromeStorage) {
      const res = await chrome.storage.sync.get(STORAGE_KEY);
      saved = res[STORAGE_KEY] || null;
    } else {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    }
  } catch {
    saved = null;
  }
  if (saved && typeof saved === "object") {
    settings = { ...structuredClone(DEFAULTS), ...saved, tune: { ...defaultTune(), ...(saved.tune || {}) } };
  }
  if (!ANIMAL_BY_ID[settings.animal]) settings.animal = DEFAULTS.animal;
}

let saveTimer = 0;
function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      if (hasChromeStorage) chrome.storage.sync.set({ [STORAGE_KEY]: settings });
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* storage is best effort */
    }
  }, 250);
}

/* =========================================================================
   Renderer
   ========================================================================= */

const world = document.getElementById("world");
const bokehCanvas = document.getElementById("bokeh");
const ctx = world.getContext("2d", { alpha: false });
const bctx = bokehCanvas.getContext("2d");

const BG = [13, 16, 22];
const BG_PACKED = (255 << 24) | (BG[2] << 16) | (BG[1] << 8) | BG[0];
const GRID_LINE = "rgba(5, 6, 9, 0.94)";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let drawingStatic = false; // true while composing the reduced-motion still frame

const R = {
  dpr: 1,
  W: 0,
  H: 0,
  cell: 9,
  cols: 0,
  rows: 0,
  line: 1,
  lo: document.createElement("canvas"),
  loCtx: null,
  img: null,
  buf: null,
  blo: document.createElement("canvas"),
  bloCtx: null,
  bimg: null,
  bbuf: null,
  overlay: document.createElement("canvas"),
  occ: null,
  tLife: null,
  tChar: null,
  tCol: null,
  font: "",
};
R.loCtx = R.lo.getContext("2d");
R.bloCtx = R.blo.getContext("2d");

function resize() {
  // Cap the backing-store density: past 1.5x the pixel art gains nothing
  // visible, but every full-canvas pass gets quadratically more expensive.
  R.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  R.W = Math.round(window.innerWidth * R.dpr);
  R.H = Math.round(window.innerHeight * R.dpr);
  R.cell = Math.max(4, Math.round(settings.cell * R.dpr));
  R.line = Math.max(1, Math.round(R.dpr));
  R.cols = Math.ceil(R.W / R.cell) + 1;
  R.rows = Math.ceil(R.H / R.cell) + 1;

  // Resize events fire in bursts while dragging; reallocating every
  // buffer for an unchanged size is pure waste.
  if (R.W === resize._w && R.H === resize._h && R.cell === resize._cell && R.img) return;
  resize._w = R.W;
  resize._h = R.H;
  resize._cell = R.cell;

  for (const c of [world, bokehCanvas]) {
    c.width = R.W;
    c.height = R.H;
  }

  R.lo.width = R.blo.width = R.cols;
  R.lo.height = R.blo.height = R.rows;
  R.img = R.loCtx.createImageData(R.cols, R.rows);
  R.buf = new Uint32Array(R.img.data.buffer);
  R.bimg = R.bloCtx.createImageData(R.cols, R.rows);
  R.bbuf = new Uint32Array(R.bimg.data.buffer);

  const n = R.cols * R.rows;
  R.occ = new Int16Array(n);
  R.tLife = new Float32Array(n);
  R.tChar = new Uint8Array(n);
  R.tCol = new Uint8Array(n * 3);
  if (typeof trailActive !== "undefined") trailActive.clear();

  R.font = `600 ${Math.round(R.cell * 1.02)}px "Geist Mono", ui-monospace, monospace`;
  drawOverlay();
}

function drawOverlay() {
  const o = R.overlay;
  o.width = R.W;
  o.height = R.H;
  const g = o.getContext("2d");
  g.clearRect(0, 0, R.W, R.H);
  g.fillStyle = GRID_LINE;
  for (let i = 0; i <= R.cols; i++) g.fillRect(i * R.cell, 0, R.line, R.H);
  for (let j = 0; j <= R.rows; j++) g.fillRect(0, j * R.cell, R.W, R.line);
  const rg = g.createRadialGradient(R.W / 2, R.H * 0.45, Math.min(R.W, R.H) * 0.2, R.W / 2, R.H * 0.5, Math.hypot(R.W, R.H) * 0.62);
  rg.addColorStop(0, "rgba(0,0,0,0)");
  rg.addColorStop(1, "rgba(0,0,0,0.55)");
  g.fillStyle = rg;
  g.fillRect(0, 0, R.W, R.H);
}

/* ---------- entities ---------- */

let entities = [];
let bokehs = [];
let lastPopSync = -10;
let seedCounter = 1;
let simTime = 0;
let current = DEFAULTS.animal; // the animal shown in this tab (can differ from the saved pick in random mode)
const pointer = { x: -1e9, y: -1e9, active: false };
const foods = []; // koi pellets: { x, y, vx, vy, age, life, tint }
const ripples = []; // tap feedback: { x, y, age, dur, maxR, chars, color }

function scaleFor(e) {
  const far = 1 - settings.depth * 0.62;
  return settings.size * (e.A.scale || 1) * lerp(far, 1.12, e.z) * (e.bokeh ? 1.7 : 1) * (e.mini ? 0.55 : 1);
}

/* Center zone around the clock + greeting + search block. Creatures are
   NOT steered around it (that evacuated the middle of the screen); they
   drift across the whole viewport and pass BEHIND the UI, dimming
   smoothly while inside this tight rect so text stays crisp. Measured
   from the live layout (device px), refreshed as the block changes. */
const keepOut = { x0: 0, y0: 0, x1: 0, y1: 0, ready: false, checkedAt: -1 };

function measureKeepOut() {
  const mast = document.querySelector(".masthead");
  const comp = document.getElementById("composer");
  if (!mast || !comp) return;
  const a = mast.getBoundingClientRect();
  const b = comp.getBoundingClientRect();
  if (!a.width && !b.width) return;
  const pad = 12 * R.dpr;
  keepOut.x0 = Math.min(a.left, b.left) * R.dpr - pad;
  keepOut.y0 = Math.min(a.top, b.top) * R.dpr - pad;
  keepOut.x1 = Math.max(a.right, b.right) * R.dpr + pad;
  keepOut.y1 = Math.max(a.bottom, b.bottom) * R.dpr + pad;
  keepOut.ready = true;
  keepOut.checkedAt = simTime;
}

// Dimming factor for anything drawn at (x, y): 0.30 deep inside the
// center block, easing back to 1 across a soft band outside it. Applied
// per cell in rasterize(), so a sprite crossing the clock is dim behind
// the text and bright outside it — no dead zone, no covered text.
function centerDim(x, y) {
  if (!keepOut.ready) return 1;
  const dx = Math.max(keepOut.x0 - x, 0, x - keepOut.x1);
  const dy = Math.max(keepOut.y0 - y, 0, y - keepOut.y1);
  if (!dx && !dy) return 0.3;
  const t = clamp(Math.hypot(dx, dy) / (120 * R.dpr), 0, 1);
  return 0.3 + 0.7 * (t * t * (3 - 2 * t));
}

function makeEntity(A, opts = {}) {
  const tune = settings.tune[A.id];
  const dirRad = ((tune.direction - 90) * Math.PI) / 180;
  const e = {
    A,
    x: opts.x ?? rand(0, R.W),
    y: opts.y ?? rand(0, R.H),
    z: opts.z ?? (opts.mini ? rand(0, 0.4) : Math.pow(Math.random(), 0.85)),
    mini: !!opts.mini,
    seed: (seedCounter++ * 2654435761) >>> 16,
    pal: pick(A.variants),
    phase: rand(0, TAU),
    rateMul: rand(0.85, 1.15),
    speedMul: rand(0.75, 1.25),
    baseOff: rand(-1, 1),
    heading: 0,
    target: 0,
    retargetAt: 0,
    fade: opts.fade ?? 0,
    leaving: false,
    bokeh: !!opts.bokeh,
    speedMod: 1,
    phaseMod: 1,
    lastTrail: -1,
    trailFlip: 0,
    scared: 0,
    scareX: 0,
    scareY: 0,
  };
  e.heading = e.target = dirRad + (A.mode === "race" ? (e.baseOff >= 0 ? 0 : Math.PI) : A.mode === "flow" ? e.baseOff * Math.PI * tune.spread * 0.35 : rand(-1, 1) * Math.PI * tune.spread);
  if (A.mode === "race") {
    // stagger cars across fixed lanes (including through the center
    // height — they pass behind the clock/search, dimmed)
    const lanes = [0.12, 0.24, 0.36, 0.46, 0.56, 0.68, 0.8, 0.9];
    e.lane = lanes[seedCounter % lanes.length] + rand(-0.03, 0.03);
    if (opts.y === undefined) e.y = e.lane * R.H;
  }
  // spawn uniformly across the full viewport, center included
  return e;
}

function desiredCount(A) {
  const area = (window.innerWidth * window.innerHeight) / (1440 * 900);
  // floor of 8 so no scene ever feels empty, even at low density/small
  // screens; cap keeps the frame budget safe at max density on big screens
  return clamp(Math.round(A.count * settings.density * clamp(area, 0.35, 2.2)), 8, 72);
}

function syncPopulation(initial = false) {
  measureKeepOut();
  const A = ANIMAL_BY_ID[current];
  const live = entities.filter((e) => !e.leaving && e.A === A);
  const want = desiredCount(A);
  // ~45% are smaller, dimmer "mini" creatures in the mid-ground, so the
  // scene feels deep and populated without a wall of full-size sprites
  const wantMini = Math.round(want * 0.45);
  const liveMini = live.filter((e) => e.mini);
  const liveFull = live.filter((e) => !e.mini);
  let needFull = want - wantMini - liveFull.length;
  let needMini = wantMini - liveMini.length;
  while (needFull-- > 0) entities.push(makeEntity(A, { fade: initial ? 1 : 0 }));
  while (needMini-- > 0) entities.push(makeEntity(A, { mini: true, fade: initial ? 1 : 0 }));
  if (needFull < -1) liveFull.slice(needFull + 1).forEach((e) => (e.leaving = true));
  if (needMini < -1) liveMini.slice(needMini + 1).forEach((e) => (e.leaving = true));
  const bWant = settings.bokeh && !reducedMotion.matches ? 2 : 0;
  bokehs = bokehs.filter((b) => b.A === A || b.fade > 0);
  bokehs.forEach((b) => {
    if (b.A !== A) b.leaving = true;
  });
  const liveB = bokehs.filter((b) => !b.leaving);
  for (let i = liveB.length; i < bWant; i++) bokehs.push(makeEntity(A, { bokeh: true, z: 1, fade: initial ? 1 : 0 }));
  liveB.slice(bWant).forEach((b) => (b.leaving = true));
  syncAmbient();
  // reduced-motion draws a still scene: refresh it when the cast changes
  if (reducedMotion.matches && !drawingStatic && R.img) drawStatic();
}

function showAnimal(id) {
  if (!ANIMAL_BY_ID[id] || id === current) return false;
  current = id;
  entities.forEach((e) => (e.leaving = true));
  bokehs.forEach((b) => (b.leaving = true));
  foods.length = 0;
  syncPopulation();
  showHint();
  return true;
}

function switchAnimal(id) {
  if (!showAnimal(id)) return;
  settings.animal = id;
  rememberShown(id);
  saveSettings();
}


/* ---------- ambient ASCII layer ----------
   Drifting glyph particles themed per scene (bubbles, plankton, stars,
   sprinkles, speed lines...) so the page feels alive between creatures.
   Subtle alpha, parallax depths, and they dim (but stay present) inside
   the center zone so clock/search text stays perfectly readable. */

const AMBIENT = {
  koi:       { kind: "rise",   n: 85,  chars: "oO°·o·",  colors: [[150,190,225],[195,225,250],[120,170,215]], alpha: 0.5,  speed: [7, 18], ripples: true },
  jellyfish: { kind: "sink",   n: 95,  chars: "·*·°",    colors: [[225,160,235],[170,205,255],[255,195,235]], alpha: 0.45, speed: [4, 12] },
  rockets:   { kind: "stars",  n: 115, chars: "*+··*",   colors: [[255,240,210],[190,218,255],[255,208,165]], alpha: 0.65, speed: [1.5, 5], shoot: true },
  planets:   { kind: "orbit",  n: 100, chars: "·*+·",    colors: [[205,188,255],[160,205,255],[255,218,242]], alpha: 0.55, speed: [2, 7] },
  ghosts:    { kind: "wisp",   n: 85,  chars: "~∿~·",    colors: [[175,238,242],[205,255,248],[160,212,238]], alpha: 0.42, speed: [5, 13] },
  donuts:    { kind: "fall",   n: 95,  chars: "*+x·*",   colors: [[255,170,205],[170,240,205],[255,232,160],[205,190,255]], alpha: 0.6, speed: [8, 19] },
  moons:     { kind: "stars",  n: 120, chars: "*+··+",   colors: [[255,238,195],[255,250,230],[215,228,255]], alpha: 0.7,  speed: [1, 4] },
  hotwheels: { kind: "streak", n: 75,  chars: "-=-",     colors: [[255,170,90],[240,246,255],[140,220,255]], alpha: 0.5,  speed: [110, 260] },
};

let ambient = [];
let ambientScene = null;
let shootingStars = [];
let nextShootAt = 3;
let nextAmbientRippleAt = 1;
const ambientFonts = new Map();

function ambientTarget() {
  const cfg = AMBIENT[current];
  if (!cfg) return 0;
  const area = clamp((R.W * R.H) / (1920 * 1080), 0.45, 1.15);
  const densityF = 0.45 + 0.55 * settings.density;
  const motionF = reducedMotion.matches ? 0.5 : 1;
  return Math.min(140, Math.round(cfg.n * area * densityF * motionF));
}

function makeAmbientParticle(cfg) {
  const z = Math.random();
  const sp = rand(cfg.speed[0], cfg.speed[1]) * (0.4 + 0.6 * z);
  const p = {
    x: rand(0, R.W),
    y: rand(0, R.H),
    z,
    ch: cfg.chars[(Math.random() * cfg.chars.length) | 0],
    color: pick(cfg.colors),
    phase: rand(0, TAU),
    tw: rand(0.6, 2.2),
    vx: 0,
    vy: 0,
  };
  if (cfg.kind === "rise") { p.vy = -sp; p.vx = rand(-3, 3); }
  else if (cfg.kind === "sink" || cfg.kind === "fall") { p.vy = sp; p.vx = rand(-4, 4); }
  else if (cfg.kind === "streak") {
    p.vx = (Math.random() < 0.5 ? -1 : 1) * sp;
    p.ch = pick(["-", "-", "--", "- -", "="]);
    p.y = rand(0.04, 0.96) * R.H;
  } else if (cfg.kind === "wisp") { p.vx = (Math.random() < 0.5 ? -1 : 1) * sp; }
  else { const a = rand(0, TAU); p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp * 0.6; }
  return p;
}

function syncAmbient() {
  const cfg = AMBIENT[current];
  if (!cfg || !R.W) return;
  if (ambientScene !== current) {
    ambientScene = current;
    ambient = [];
    shootingStars = [];
    nextShootAt = simTime + rand(2.5, 6);
    nextAmbientRippleAt = simTime + rand(0.5, 1.5);
  }
  const want = ambientTarget();
  while (ambient.length < want) ambient.push(makeAmbientParticle(cfg));
  ambient.sort((a, b) => a.z - b.z);
  if (ambient.length > want) ambient.length = want;
  for (const p of ambient) {
    p.x = clamp(p.x, -40, R.W + 40);
    p.y = clamp(p.y, -40, R.H + 40);
  }
}

function stepAmbient(dt, motion) {
  const cfg = AMBIENT[current];
  if (!cfg) return;
  const d = dt * motion * R.dpr;
  const m = 30 * R.dpr;
  for (const p of ambient) {
    const sway = cfg.kind === "rise" || cfg.kind === "fall" || cfg.kind === "sink"
      ? Math.sin(simTime * 0.9 + p.phase) * 7
      : cfg.kind === "wisp" || cfg.kind === "orbit"
        ? Math.sin(simTime * 0.7 + p.phase) * 5
        : 0;
    p.x += (p.vx + (cfg.kind === "wisp" || cfg.kind === "orbit" ? 0 : sway)) * d;
    p.y += (p.vy + (cfg.kind === "wisp" || cfg.kind === "orbit" ? sway : 0)) * d;
    if (p.x < -m) p.x = R.W + m;
    else if (p.x > R.W + m) p.x = -m;
    if (p.y < -m) { p.y = R.H + m; p.x = rand(0, R.W); }
    else if (p.y > R.H + m) { p.y = -m; p.x = rand(0, R.W); }
  }
  // occasional shooting star (rocket scene)
  if (cfg.shoot && simTime >= nextShootAt) {
    nextShootAt = simTime + rand(3.5, 8);
    const dir = Math.random() < 0.5 ? -1 : 1;
    shootingStars.push({
      x: rand(0.15, 0.85) * R.W,
      y: rand(0.03, 0.35) * R.H,
      vx: dir * rand(420, 640),
      vy: rand(170, 280),
      life: rand(0.8, 1.2),
      age: 0,
    });
  }
  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const st = shootingStars[i];
    st.age += dt * motion;
    st.x += st.vx * d;
    st.y += st.vy * d;
    if (st.age > st.life) shootingStars.splice(i, 1);
  }
  // gentle ambient ripples anywhere on the koi pond (dimmed at center)
  if (cfg.ripples && simTime >= nextAmbientRippleAt) {
    nextAmbientRippleAt = simTime + rand(0.9, 1.9);
    addRipple(rand(0.05, 0.95) * R.W, rand(0.05, 0.95) * R.H,
      { dur: 2.4, maxR: rand(3.5, 6), chars: "~", color: [130, 178, 218] });
  }
}

function keepOutFade(x, y) {
  // ambient glyphs stay faintly present in the center, never fully gone
  return 0.35 + 0.65 * centerDim(x, y);
}

function drawAmbient() {
  const cfg = AMBIENT[current];
  if (!cfg) return;
  // checkered-flag strips at the edges for the race scene
  if (current === "hotwheels") {
    const sqSize = R.cell * 1.7;
    ctx.fillStyle = "rgba(240,246,255,0.07)";
    for (let side = 0; side < 2; side++) {
      for (let col = 0; col < 2; col++) {
        for (let row = 0; row * sqSize < R.H; row++) {
          if ((row + col) % 2) continue;
          const x = side ? R.W - (col + 1) * sqSize : col * sqSize;
          ctx.fillRect(x, row * sqSize, sqSize, sqSize);
        }
      }
    }
  }
  const twinkly = cfg.kind === "stars" || cfg.kind === "orbit";
  let lastFont = "";
  for (const p of ambient) {
    const fade = keepOutFade(p.x, p.y);
    if (fade <= 0.01) continue;
    const tw = twinkly
      ? 0.5 + 0.5 * Math.sin(simTime * p.tw + p.phase)
      : 0.8 + 0.2 * Math.sin(simTime * p.tw + p.phase);
    const a = cfg.alpha * (0.42 + 0.58 * p.z) * tw * fade;
    if (a <= 0.01) continue;
    const px = Math.max(6, Math.round(R.cell * (0.9 + 1.1 * p.z)));
    if (px !== lastFont) {
      lastFont = px;
      let f = ambientFonts.get(px);
      if (!f) {
        f = `600 ${px}px "Geist Mono", ui-monospace, monospace`;
        ambientFonts.set(px, f);
      }
      ctx.font = f;
    }
    ctx.fillStyle = rgba(p.color[0], p.color[1], p.color[2], a);
    ctx.fillText(p.ch, p.x, p.y);
  }
  // shooting-star streaks: a short tail of glyphs behind the head
  for (const st of shootingStars) {
    const fade = keepOutFade(st.x, st.y) * clamp(1 - st.age / st.life, 0, 1);
    if (fade <= 0.01) continue;
    const px = Math.round(R.cell * 1.25);
    ctx.font = `600 ${px}px "Geist Mono", ui-monospace, monospace`;
    const sp = Math.hypot(st.vx, st.vy) || 1;
    for (let q = 0; q < 9; q++) {
      const back = q * R.cell * 1.15;
      const x = st.x - (st.vx / sp) * back;
      const y = st.y - (st.vy / sp) * back;
      const a = fade * (0.85 - q * 0.09);
      if (a <= 0.01) continue;
      ctx.fillStyle = rgba(255, 244, 214, a);
      ctx.fillText(q === 0 ? "*" : q < 4 ? "+" : "·", x, y);
    }
  }
}

/* ---------- taps: feeding and startling ---------- */

function tapReach() {
  return settings.reach * R.dpr;
}

function addRipple(x, y, opts = {}) {
  ripples.push({ x, y, age: 0, dur: opts.dur ?? 0.9, maxR: opts.maxR ?? 6, chars: opts.chars ?? "·", color: opts.color ?? [200, 210, 230] });
  if (ripples.length > 24) ripples.shift();
}

function tap(x, y) {
  const A = ANIMAL_BY_ID[current];
  const pale = mix(A.swatch, WHITE, 0.55);
  hideHint();

  if (A.feeds) {
    const n = 6 + ((Math.random() * 4) | 0);
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const r = Math.sqrt(Math.random()) * 2.6 * R.cell;
      const s = rand(0.3, 1.2) * R.cell;
      foods.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: rand(14, 18), tint: rand(0.85, 1.12) });
    }
    while (foods.length > 80) foods.shift();
    addRipple(x, y, { dur: 1.3, maxR: 7, chars: "~", color: [150, 185, 220] });
    if (reducedMotion.matches) drawStatic();
    return;
  }

  const reach = tapReach();
  for (const e of entities) {
    if (e.leaving) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    const d = Math.hypot(dx, dy) || 1;
    const lim = reach + A.radius * scaleFor(e) * R.cell;
    if (d > lim) continue;
    const s = 0.45 + 0.55 * (1 - d / lim);
    e.scared = Math.max(e.scared, s);
    e.scareX = dx / d;
    e.scareY = dy / d;
    if (A.onScare) A.onScare(e);
  }
  addRipple(x, y, { dur: 0.75, maxR: Math.max(4, (reach / R.cell) * 0.45), chars: A.rippleChars || "·", color: pale });
  if (reducedMotion.matches) drawStatic();
}

/* ---------- simulation ---------- */

function step(dt) {
  const motion = reducedMotion.matches ? 0.3 : 1;
  const sp = settings.speed * motion;
  simTime += dt * motion;
  const t = simTime;
  // the center block changes height with clock style / shortcuts / resize
  if (t - keepOut.checkedAt > 0.5) measureKeepOut();
  // guarantee the population: top up if anything ever thinned it out
  if (t - lastPopSync > 2) {
    lastPopSync = t;
    syncPopulation();
  }
  const all = entities.concat(bokehs);
  const reachPx = tapReach();

  // pellets drift apart a little, then sit and slowly dissolve
  for (const f of foods) {
    f.age += dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.vx *= Math.pow(0.12, dt);
    f.vy *= Math.pow(0.12, dt);
  }
  for (let i = foods.length - 1; i >= 0; i--) if (foods[i].age > foods[i].life || foods[i].eaten) foods.splice(i, 1);

  for (const r of ripples) r.age += dt;
  while (ripples.length && ripples[0].age > ripples[0].dur) ripples.shift();

  stepAmbient(dt, motion);

  for (const e of all) {
    const A = e.A;
    const tune = settings.tune[A.id];
    const dirRad = ((tune.direction - 90) * Math.PI) / 180;

    e.fade = e.leaving ? Math.max(0, e.fade - dt / 0.6) : Math.min(1, e.fade + dt / 0.9);
    if (e.scared > 0) e.scared = Math.max(0, e.scared - dt / 1.4);
    const scare = e.scared * settings.scare;

    e.speedMod = 1;
    e.phaseMod = 1;
    A.prep(e, settings.sway, t);
    if (scare > 0) {
      e.speedMod = Math.max(e.speedMod, 0.9);
      e.phaseMod = Math.max(e.phaseMod, 1) * (1 + scare * 1.6);
    }
    e.phase += dt * A.phaseRate * e.rateMul * e.phaseMod * (0.55 + 0.45 * sp);

    // where does it want to go?
    if (A.mode === "race") {
      // toy cars zoom horizontally; baseOff sign picks the lane direction
      e.target = dirRad + (e.baseOff >= 0 ? 0 : Math.PI) + (A.wobble ? A.wobble(e, t) * (0.4 + settings.sway * 1.2) : 0);
    } else if (A.mode === "flow") {
      e.target = dirRad + e.baseOff * Math.PI * tune.spread * 0.35 + (A.wobble ? A.wobble(e, t) * (0.4 + settings.sway * 1.2) : 0);
    } else if (t >= e.retargetAt) {
      e.target = dirRad + rand(-1, 1) * Math.PI * tune.spread;
      e.retargetAt = t + rand(A.retarget[0], A.retarget[1]);
    }

    let dx = Math.cos(e.target);
    let dy = Math.sin(e.target);
    const k = scaleFor(e);
    const reach = A.radius * k * R.cell;
    let boost = 1;
    let turnMul = 1;
    let crowd = 1.6;

    // koi: find the nearest pellet in range and go for it
    if (A.feeds && foods.length && !e.bokeh && !e.leaving) {
      const hx = e.x + Math.cos(e.heading) * 6.5 * k * R.cell;
      const hy = e.y + Math.sin(e.heading) * 6.5 * k * R.cell;
      // close koi rush in; koi further out notice more slowly and drift over
      const sense = reachPx * 2.6;
      let best = null;
      let bestD = sense;
      for (const f of foods) {
        if (f.eaten) continue;
        const d = Math.hypot(f.x - hx, f.y - hy);
        if (d < bestD) {
          bestD = d;
          best = f;
        }
      }
      if (best) {
        const close = clamp(1 - bestD / reachPx, 0, 1);
        const far = bestD > reachPx;
        const fx = (best.x - hx) / (bestD || 1);
        const fy = (best.y - hy) / (bestD || 1);
        const pull = far ? 2.2 : 3 + 5 * close;
        dx += fx * pull;
        dy += fy * pull;
        boost = far ? 3.2 : 3.6 + 3.0 * close;
        turnMul = far ? 2.2 : 2.6 + 3.5 * close;
        crowd = far ? 0.8 : 0.35;
        if (bestD < 3.5 * k * R.cell) boost *= 0.45;
        if (bestD < (1.3 * k + 0.8) * R.cell && best.age > 0.4 && t >= (e.nextBite || 0)) {
          best.eaten = true;
          e.nextBite = t + rand(0.5, 0.9);
          addRipple(best.x, best.y, { dur: 0.7, maxR: 2.5, chars: "°", color: [170, 200, 230] });
          e.retargetAt = t + rand(0.4, 1.4);
        }
      }
    }

    if (!e.bokeh) {
      for (const o of entities) {
        if (o === e || o.leaving || Math.abs(o.z - e.z) > 0.35) continue;
        const ox = e.x - o.x;
        const oy = e.y - o.y;
        const d = Math.hypot(ox, oy);
        const lim = (reach + o.A.radius * scaleFor(o) * R.cell) * 0.75;
        if (d > 0 && d < lim) {
          const w = (1 - d / lim) * crowd;
          dx += (ox / d) * w;
          dy += (oy / d) * w;
        }
      }
    }

    if (scare > 0 && !e.bokeh) {
      dx += e.scareX * 7 * scare;
      dy += e.scareY * 7 * scare;
      boost *= 1 + 2.2 * scare;
      turnMul *= 1 + 4 * scare;
    }

    if (A.hoverShy && pointer.active && !e.bokeh) {
      const px = e.x - pointer.x;
      const py = e.y - pointer.y;
      const d = Math.hypot(px, py);
      const lim = reach + 70 * R.dpr;
      if (d > 0 && d < lim) {
        const w = (1 - d / lim) * 2.5;
        dx += (px / d) * w;
        dy += (py / d) * w;
        boost *= 1 + (1 - d / lim) * 0.9;
        turnMul *= 1.8;
      }
    }

    // no center steering: creatures cross the whole screen and dim
    // behind the clock/search (see centerDim) instead of evacuating it

    // Stay on screen: without this, crowd separation migrates everyone
    // to the dim edges and the page looks empty.
    // Flow/race scenes keep a soft bound on the axis perpendicular to
    // travel (the travel axis still exits and wraps); wanderers get both.
    const horiz = A.mode === "race" || Math.abs(Math.cos(dirRad)) >= Math.abs(Math.sin(dirRad));
    const soft = reach * 0.55;
    if (A.mode === "race" && e.lane !== undefined) {
      // lane-keeping: hold the assigned lane (center lanes included)
      dy += clamp((e.lane * R.H - e.y) / (0.22 * R.H), -1, 1) * 1.5;
    }
    if (A.mode === "wander" || horiz) {
      if (e.y < soft) dy += (1 - e.y / soft) * 2.6;
      else if (e.y > R.H - soft) dy -= (1 - (R.H - e.y) / soft) * 2.6;
    }
    if (A.mode === "wander" || !horiz) {
      if (e.x < soft) dx += (1 - e.x / soft) * 2.6;
      else if (e.x > R.W - soft) dx -= (1 - (R.W - e.x) / soft) * 2.6;
    }
    // a tap boost should feel fast, not eject cars off the page
    if (A.mode === "race") boost = Math.min(boost, 2.1);

    const desired = Math.atan2(dy, dx);
    const turn = A.turn * turnMul * dt;
    e.heading += clamp(angleDiff(desired, e.heading), -turn, turn);
    if (A.mode === "race") {
      // cars swerve around obstacles but stay near-horizontal, never vertical
      const lane = dirRad + (e.baseOff >= 0 ? 0 : Math.PI);
      e.heading = lane + clamp(angleDiff(e.heading, lane), -0.55, 0.55);
    }

    const parallax = e.bokeh ? 0.55 : 0.55 + 0.45 * e.z;
    const v = A.speed * e.speedMul * e.speedMod * sp * parallax * boost * R.cell * k * 0.6;
    e.x += Math.cos(e.heading) * v * dt;
    e.y += Math.sin(e.heading) * v * dt;

    // Wrap promptly: re-enter just off the far edge so the invisible
    // transit is a blink, not seconds. Race cars keep their lane.
    const m = reach * 0.8 + 2 * R.cell;
    if (e.x < -m) {
      e.x = R.W + m;
      e.y = A.mode === "race" && e.lane !== undefined ? e.lane * R.H : rand(0.02, 0.98) * R.H;
    } else if (e.x > R.W + m) {
      e.x = -m;
      e.y = A.mode === "race" && e.lane !== undefined ? e.lane * R.H : rand(0.02, 0.98) * R.H;
    }
    if (e.y < -m) {
      e.y = R.H + m;
      e.x = rand(0.02, 0.98) * R.W;
    } else if (e.y > R.H + m) {
      e.y = -m;
      e.x = rand(0.02, 0.98) * R.W;
    }
  }

  entities = entities.filter((e) => !(e.leaving && e.fade <= 0));
  bokehs = bokehs.filter((e) => !(e.leaving && e.fade <= 0));
}

/* ---------- drawing ---------- */

const glyphs = [];

function rasterize(e, order, buf, transparentBg) {
  const A = e.A;
  const k = scaleFor(e);
  const cx = e.x / R.cell;
  const cy = e.y / R.cell;
  const rad = A.radius * k;
  const i0 = Math.max(0, Math.floor(cx - rad));
  const i1 = Math.min(R.cols - 1, Math.ceil(cx + rad));
  const j0 = Math.max(0, Math.floor(cy - rad));
  const j1 = Math.min(R.rows - 1, Math.ceil(cy + rad));
  if (i0 > i1 || j0 > j1) return;

  const ang = e.heading + (A.facing || 0);
  const cs = Math.cos(ang) / k;
  const sn = Math.sin(ang) / k;
  const flip = A.flipX && Math.cos(e.heading) < 0; // mirror, don't rotate upside-down
  const bright = (e.bokeh ? 1 : lerp(0.55, 1, e.z)) * (e.mini ? 0.78 : 1);
  const fade = e.fade;
  const tick = (simTime * 5) | 0;
  const cols = R.cols;
  const occ = R.occ;

  for (let j = j0; j <= j1; j++) {
    const dy = j + 0.5 - cy;
    for (let i = i0; i <= i1; i++) {
      const dx = i + 0.5 - cx;
      if (dx * dx + dy * dy > rad * rad) continue;
      const u = dx * cs + dy * sn;
      const v = flip ? dx * sn - dy * cs : -dx * sn + dy * cs;
      if (!A.sample(u, v, e)) continue;
      const idx = j * cols + i;
      const a = out.a * fade * centerDim((i + 0.5) * R.cell, (j + 0.5) * R.cell);
      if (a <= 0.01) continue;

      if (out.ch) {
        if (transparentBg) continue;
        const set = out.ch;
        const ch = set.length > 1 ? set[(hash2(i, j, e.seed + tick) * set.length) | 0] : set;
        glyphs.push(i, j, order, out.r * bright, out.g * bright, out.b * bright, a * (0.45 + 0.55 * bright), ch);
        continue;
      }

      const jit = 0.86 + 0.28 * hash2(i, j, e.seed);
      let r = out.r * jit;
      let g = out.g * jit;
      let b = out.b * jit;
      if (out.shine && hash2(i, j, e.seed ^ 77) < out.shine * 0.18) {
        r = lerp(r, 245, 0.65);
        g = lerp(g, 248, 0.65);
        b = lerp(b, 255, 0.65);
      }

      if (transparentBg) {
        const al = clamp(a * 255, 0, 255) | 0;
        buf[idx] = (al << 24) | (clamp(b, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(r, 0, 255);
        continue;
      }

      const p = buf[idx];
      const t = a * bright;
      const pr = p & 255;
      const pg = (p >>> 8) & 255;
      const pb = (p >>> 16) & 255;
      r = clamp(lerp(pr, r, t), 0, 255) | 0;
      g = clamp(lerp(pg, g, t), 0, 255) | 0;
      b = clamp(lerp(pb, b, t), 0, 255) | 0;
      buf[idx] = (255 << 24) | (b << 16) | (g << 8) | r;
      if (a > 0.5) occ[idx] = order;
    }
  }
}

function emitTrails(e, dt) {
  if (!settings.trails || e.bokeh || e.fade < 0.5) return;
  const A = e.A;
  const tr = A.trail;
  const k = scaleFor(e);
  const ang = e.heading + (A.facing || 0);
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  e.trailFlip = (e.trailFlip + 1) % tr.at.length;
  const [tu, tv0] = tr.at[e.trailFlip];
  const tv = A.flipX && Math.cos(e.heading) < 0 ? -tv0 : tv0;
  const wx = e.x / R.cell + (tu * c - tv * s) * k;
  const wy = e.y / R.cell + (tu * s + tv * c) * k;
  const i = Math.floor(wx);
  const j = Math.floor(wy);
  if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) return;
  const idx = j * R.cols + i;
  if (idx === e.lastTrail) return;
  e.lastTrail = idx;
  if (Math.random() > 0.75) return;
  const bright = lerp(0.35, 0.9, e.z);
  R.tLife[idx] = bright;
  R.tChar[idx] = (Math.random() * tr.chars.length) | 0;
  R.tCol[idx * 3] = tr.color[0];
  R.tCol[idx * 3 + 1] = tr.color[1];
  R.tCol[idx * 3 + 2] = tr.color[2];
  trailActive.add(idx);
}

let trailChars = ".";
const trailActive = new Set();

/* Glyph colors repeat a lot frame to frame; cache the rgba() strings
   (alpha quantized to 1/100, visually identical) instead of allocating
   a fresh string for every glyph and trail cell. */
const rgbaCache = new Map();
function rgba(r, g, b, a) {
  const aq = Math.round(a * 100);
  const key = ((r << 24) | (g << 16) | (b << 8) | aq) >>> 0;
  let s = rgbaCache.get(key);
  if (s === undefined) {
    if (rgbaCache.size > 4096) rgbaCache.clear();
    s = `rgba(${r},${g},${b},${(aq / 100).toFixed(2)})`;
    rgbaCache.set(key, s);
  }
  return s;
}

function render(dt) {
  const buf = R.buf;
  buf.fill(BG_PACKED);
  R.occ.fill(-1);
  glyphs.length = 0;

  const sorted = entities.slice().sort((a, b) => a.z - b.z);
  for (let n = 0; n < sorted.length; n++) {
    rasterize(sorted[n], n, buf, false);
    emitTrails(sorted[n], dt);
  }
  drawFood(buf);

  R.loCtx.putImageData(R.img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(R.lo, 0, 0, R.cols * R.cell, R.rows * R.cell);
  ctx.drawImage(R.overlay, 0, 0);

  ctx.font = R.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const half = R.cell / 2 + R.line / 2;

  // ambient ASCII layer (bubbles, stars, sprinkles...) behind everything
  drawAmbient(half);
  ctx.font = R.font;

  // trails fade out underneath the animals
  const A = ANIMAL_BY_ID[current];
  trailChars = A.trail.chars;
  const life = R.tLife;
  const decay = dt / A.trail.life;
  const occ = R.occ;
  for (const idx of trailActive) {
    const l = life[idx];
    if (l <= 0) { trailActive.delete(idx); continue; }
    const nl = l - decay;
    life[idx] = nl;
    if (nl <= 0.02) { trailActive.delete(idx); continue; }
    if (occ[idx] >= 0) continue;
    const i = idx % R.cols;
    const j = (idx / R.cols) | 0;
    ctx.fillStyle = rgba(R.tCol[idx * 3], R.tCol[idx * 3 + 1], R.tCol[idx * 3 + 2], nl * 0.55 * centerDim(i * R.cell, j * R.cell));
    ctx.fillText(trailChars[R.tChar[idx] % trailChars.length], i * R.cell + half, j * R.cell + half);
  }

  for (let g = 0; g < glyphs.length; g += 8) {
    const i = glyphs[g];
    const j = glyphs[g + 1];
    const order = glyphs[g + 2];
    if (occ[j * R.cols + i] > order) continue;
    ctx.fillStyle = rgba(glyphs[g + 3] | 0, glyphs[g + 4] | 0, glyphs[g + 5] | 0, glyphs[g + 6]);
    ctx.fillText(glyphs[g + 7], i * R.cell + half, j * R.cell + half);
  }

  drawRipples(half);

  // out-of-focus foreground animals (skip the full-canvas clear entirely
  // when there is nothing on that layer and nothing was drawn last frame)
  if (bokehs.length) {
    bctx.clearRect(0, 0, R.W, R.H);
    R.bbuf.fill(0);
    for (const b of bokehs) rasterize(b, 0, R.bbuf, true);
    R.bloCtx.putImageData(R.bimg, 0, 0);
    bctx.imageSmoothingEnabled = false;
    bctx.drawImage(R.blo, 0, 0, R.cols * R.cell, R.rows * R.cell);
    render._bokehDrawn = true;
  } else if (render._bokehDrawn) {
    bctx.clearRect(0, 0, R.W, R.H);
    render._bokehDrawn = false;
  }
}

// pellets float on the surface, so they sit above the koi
const FOOD = [204, 126, 58];
function drawFood(buf) {
  const occ = R.occ;
  for (const f of foods) {
    const i = Math.floor(f.x / R.cell);
    const j = Math.floor(f.y / R.cell);
    if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) continue;
    const pop = clamp(f.age / 0.18, 0, 1);
    const a = pop * clamp((f.life - f.age) / 2.5, 0, 1);
    if (a <= 0.02) continue;
    const idx = j * R.cols + i;
    const p = buf[idx];
    const r = clamp(lerp(p & 255, FOOD[0] * f.tint, a), 0, 255) | 0;
    const g = clamp(lerp((p >>> 8) & 255, FOOD[1] * f.tint, a), 0, 255) | 0;
    const b = clamp(lerp((p >>> 16) & 255, FOOD[2] * f.tint, a), 0, 255) | 0;
    buf[idx] = (255 << 24) | (b << 16) | (g << 8) | r;
    occ[idx] = 32000;
  }
}

function drawRipples(half) {
  for (const rp of ripples) {
    const p = clamp(rp.age / rp.dur, 0, 1);
    const radius = 0.6 + rp.maxR * (1 - Math.pow(1 - p, 2.2));
    const alpha = Math.pow(1 - p, 1.3) * 0.8 * centerDim(rp.x, rp.y);
    if (alpha <= 0.02) continue;
    const ci = rp.x / R.cell;
    const cj = rp.y / R.cell;
    const n = Math.max(8, Math.ceil(TAU * radius * 1.15));
    const seen = new Set();
    ctx.fillStyle = rgba(rp.color[0] | 0, rp.color[1] | 0, rp.color[2] | 0, alpha);
    for (let q = 0; q < n; q++) {
      const a = (q / n) * TAU;
      const i = Math.floor(ci + Math.cos(a) * radius);
      const j = Math.floor(cj + Math.sin(a) * radius);
      const key = i * 65536 + j;
      if (seen.has(key) || i < 0 || j < 0 || i >= R.cols || j >= R.rows) continue;
      seen.add(key);
      ctx.fillText(rp.chars[q % rp.chars.length], i * R.cell + half, j * R.cell + half);
    }
  }
}

/* Animation loop, kept deliberately cheap:
   - capped at 30fps (pixel creatures gain nothing from 60/120Hz, and
     this halves/quarters the canvas work on high-refresh displays)
   - fully stopped while the tab is hidden, resumed cleanly on return
     (dt is clamped, so creatures never jump after a pause)
   - with prefers-reduced-motion the scene is drawn once, statically,
     and only redrawn when something actually changes it */
let last = 0;
let rafId = 0;
let loopRunning = false;
const FRAME_MS = 1000 / 30;

function frame(now) {
  rafId = 0;
  if (document.hidden || reducedMotion.matches) {
    loopRunning = false;
    last = 0;
    return;
  }
  rafId = requestAnimationFrame(frame);
  if (last && now - last < FRAME_MS - 1) return; // wait for the next slot
  const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 1 / 30;
  last = now;
  step(dt);
  render(dt);
}

function startLoop() {
  if (loopRunning || document.hidden) return;
  if (reducedMotion.matches) {
    drawStatic();
    return;
  }
  loopRunning = true;
  last = 0;
  rafId = requestAnimationFrame(frame);
}

function stopLoop() {
  loopRunning = false;
  last = 0;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
}

/* One composed still frame for reduced-motion: settle the population
   with a few fixed steps (fades complete, trails appear), then stop. */
function drawStatic() {
  if (drawingStatic || document.hidden) return;
  drawingStatic = true;
  // A still frame has no transitions: drop the outgoing scene and show
  // the incoming one at full strength instead of freezing mid-fade.
  entities = entities.filter((e) => !e.leaving);
  bokehs = bokehs.filter((b) => !b.leaving);
  for (const e of entities) e.fade = 1;
  for (let i = 0; i < 3; i++) step(1 / 30);
  render(1 / 30);
  drawingStatic = false;
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopLoop();
  else startLoop();
});

reducedMotion.addEventListener?.("change", () => {
  stopLoop();
  syncPopulation();
  startLoop();
});

/* =========================================================================
   UI: greeting, clock, search, shortcuts
   ========================================================================= */

const $ = (id) => document.getElementById(id);

function updateClock() {
  const now = new Date();
  const h = now.getHours();
  const name = settings.name.trim();
  let greet;
  if (h < 5 || h >= 22) greet = name ? `Still up, ${name}?` : "Still up?";
  else {
    const part = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
    greet = name ? `${part}, ${name}` : part;
  }
  $("greeting").textContent = greet;

  const date = now.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const time = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: !settings.clock24 });
  $("clock").textContent = `${date} · ${time}`.toUpperCase();

  // iPhone lock-screen style: full date over a huge time with no AM/PM.
  $("lockDate").textContent = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const parts = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: !settings.clock24,
  }).formatToParts(now);
  $("lockTime").textContent = parts
    .filter((p) => p.type === "hour" || p.type === "minute" || p.type === "literal")
    .map((p) => p.value)
    .join("")
    .trim();
}

function applyClockStyle() {
  document.body.classList.toggle("compact-clock", !settings.iphoneClock);
}

function looksLikeUrl(text) {
  if (/\s/.test(text)) return false;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) return true;
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(text)) return true;
  return /^[^\s/]+\.[a-z]{2,}(:\d+)?(\/.*)?$/i.test(text);
}

function setupComposer() {
  const form = $("composer");
  const input = $("query");
  const send = $("send");
  input.addEventListener("input", () => {
    send.disabled = input.value.trim() === "";
  });
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    if (looksLikeUrl(text)) {
      const local = /^(localhost|127\.|\d{1,3}(\.\d{1,3}){3})/i.test(text);
      window.location.href = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `${local ? "http" : "https"}://${text}`;
    } else if (typeof chrome !== "undefined" && chrome.search && chrome.search.query) {
      chrome.search.query({ text, disposition: "CURRENT_TAB" });
    } else {
      window.location.href = `https://www.google.com/search?q=${encodeURIComponent(text)}`;
    }
  });
}

function faviconUrl(pageUrl) {
  if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.getURL) {
    const u = new URL(chrome.runtime.getURL("/_favicon/"));
    u.searchParams.set("pageUrl", pageUrl);
    u.searchParams.set("size", "32");
    return u.toString();
  }
  return "";
}

function shortTitle(site) {
  let host = "";
  try {
    host = new URL(site.url).hostname.replace(/^www\./, "");
  } catch {
    host = site.url;
  }
  const title = (site.title || "").trim();
  if (!title || title.length > 22) return host;
  return title;
}

/* Custom shortcuts: seeded once from chrome.topSites, then the saved list
   (chrome.storage.local "customShortcuts") is the source of truth and is
   managed from the Tweaks panel. Falls back to localStorage outside the
   extension so the page still renders in a plain browser preview. */

const SHORTCUTS_KEY = "customShortcuts";
const SHORTCUTS_MAX = 12;

const FALLBACK_SHORTCUTS = [
  { name: "GitHub", url: "https://github.com/" },
  { name: "YouTube", url: "https://www.youtube.com/" },
  { name: "Gmail", url: "https://mail.google.com/" },
  { name: "Google Drive", url: "https://drive.google.com/" },
];

let customShortcuts = null; // null until loaded/seeded

const hasChromeLocal = typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;

function normalizeUrl(raw) {
  const text = String(raw || "").trim();
  if (!text || /\s/.test(text)) return null;
  let candidate = text;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)) {
    const local = /^(localhost|127\.|\d{1,3}(\.\d{1,3}){3})/i.test(candidate);
    candidate = `${local ? "http" : "https"}://${candidate}`;
  }
  try {
    const u = new URL(candidate);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname.includes(".") && u.hostname !== "localhost") return null;
    return u.href;
  } catch {
    return null;
  }
}

function cleanShortcutList(list) {
  if (!Array.isArray(list)) return null;
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const url = normalizeUrl(item.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const name = String(item.name || "").trim() || shortTitle({ url, title: "" });
    out.push({ name, url });
  }
  return out;
}

function topSiteShortcuts() {
  return new Promise((resolve) => {
    if (typeof chrome === "undefined" || !chrome.topSites || !chrome.topSites.get) {
      resolve(null);
      return;
    }
    try {
      chrome.topSites.get((sites) => {
        const list = cleanShortcutList(
          (sites || []).slice(0, 6).map((site) => ({ name: shortTitle(site), url: site.url })),
        );
        resolve(list && list.length ? list : null);
      });
    } catch {
      resolve(null);
    }
  });
}

async function saveShortcuts() {
  try {
    if (hasChromeLocal) await chrome.storage.local.set({ [SHORTCUTS_KEY]: customShortcuts });
    else localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(customShortcuts));
  } catch {
    /* storage is best effort */
  }
}

async function loadShortcuts() {
  let saved = null;
  try {
    if (hasChromeLocal) {
      const res = await chrome.storage.local.get(SHORTCUTS_KEY);
      saved = res ? res[SHORTCUTS_KEY] : null;
    } else {
      saved = JSON.parse(localStorage.getItem(SHORTCUTS_KEY) || "null");
    }
  } catch {
    saved = null;
  }
  const cleaned = cleanShortcutList(saved);
  if (cleaned) {
    customShortcuts = cleaned;
    return;
  }
  // first run: seed from top sites so the current look is preserved
  customShortcuts = (await topSiteShortcuts()) || structuredClone(FALLBACK_SHORTCUTS);
  await saveShortcuts();
}

function applyShortcutChange() {
  saveShortcuts();
  renderShortcuts();
  renderShortcutList();
}

function addShortcut(name, rawUrl) {
  const url = normalizeUrl(rawUrl);
  if (!url) return "Enter a valid URL, e.g. github.com";
  if ((customShortcuts || []).some((s) => s.url === url)) return "That shortcut is already in the list.";
  const label = String(name || "").trim() || shortTitle({ url, title: "" });
  customShortcuts = [...(customShortcuts || []), { name: label, url }];
  applyShortcutChange();
  return "";
}

function removeShortcut(url) {
  customShortcuts = (customShortcuts || []).filter((s) => s.url !== url);
  applyShortcutChange();
}

async function resetShortcutsToTopSites() {
  customShortcuts = (await topSiteShortcuts()) || structuredClone(FALLBACK_SHORTCUTS);
  applyShortcutChange();
}

function renderShortcuts() {
  const nav = $("shortcuts");
  nav.hidden = !settings.shortcuts;
  if (!settings.shortcuts) return;
  if (!customShortcuts) {
    loadShortcuts().then(() => {
      renderShortcuts();
      renderShortcutList();
    });
    return;
  }
  nav.replaceChildren();
  for (const site of customShortcuts.slice(0, SHORTCUTS_MAX)) {
    const a = document.createElement("a");
    a.className = "shortcut";
    a.href = site.url;
    a.title = site.url;
    const icon = faviconUrl(site.url);
    if (icon) {
      const img = document.createElement("img");
      img.src = icon;
      img.alt = "";
      a.append(img);
    }
    const span = document.createElement("span");
    span.textContent = site.name;
    a.append(span);
    nav.append(a);
  }
}

/* =========================================================================
   UI: animal picker
   ========================================================================= */

/* Pixel-art scene icons (16x16 maps, "." = transparent), shared by the
   dock tiles and the Customize dashboard scene grid. */
const SCENE_ICONS = {
  koi: {
    pal: { K: "#1c2430", W: "#fff7ea", O: "#f26430", R: "#d92b2b", o: "#ffb25e" },
    rows: [
      "................",
      "................",
      ".KK.............",
      "KWWK....KKKK....",
      "KWWWK.KKWWWWKK..",
      ".KWWKWWOWWWWWWK.",
      "..KWWOWWOOWWKKWK",
      "..KWWWWWWWWWWK..",
      ".KWWKWWRRWWWK...",
      "KWWWK.KKRRWKK...",
      "KWWK....KKKK....",
      ".KK.............",
      "................",
      "................",
      "................",
      "................",
    ],
  },
  jellyfish: {
    pal: { K: "#1c2430", P: "#ffd1f2", p: "#ff7ad9", W: "#ffffff", D: "#a21caf" },
    rows: [
      "................",
      ".....KKKKKK.....",
      "...KKPPPPPPKK...",
      "..KPPWWPPPPPPK..",
      ".KPPWPPPPPPpPPK.",
      ".KPPPPPPPPPPpPK.",
      ".KPPKPPPPKPPpPK.",
      "..KKPPPPPPPPKK..",
      "...KpKpKpKpK....",
      "...p.p.p.p.p....",
      "..Kp.p.p.p.pK...",
      "..p.Kp.p.pK.p...",
      "..Kp.p.p.p.pK...",
      "...p.p.p.p.p....",
      "................",
      "................",
    ],
  },
  rockets: {
    pal: { K: "#1c2430", W: "#f8fafc", R: "#e11d48", B: "#38bdf8", O: "#fbbf24", o: "#f97316" },
    rows: [
      ".......KK.......",
      "......KRRK......",
      ".....KRRRRK.....",
      ".....KWWWWK.....",
      "....KWWWWWWK....",
      "....KWBBBBWK....",
      "....KWBWWBWK....",
      "....KWBBBBWK....",
      "....KWWWWWWK....",
      "...KRWWWWWRK....",
      "..KRRKWWKRRK....",
      "..KRK.KKK.KRK...",
      "......KOOK......",
      ".....KOOOOK.....",
      "......KooK......",
      ".......KK.......",
    ],
  },
  planets: {
    pal: { K: "#1c2430", P: "#c4b5fd", p: "#7c3aed", W: "#ede9fe", R: "#fde68a", S: "#f9a8d4" },
    rows: [
      "................",
      "......KKKK......",
      "....KKPPPPKK....",
      "...KPPWWPPpPK...",
      "...KPWPPPPpPK...",
      "..KPPPPSSPPpK...",
      ".KKKPPPPPPPPKKK.",
      "KRRRKppppppKRRRK",
      ".KRRRppppppRRRK.",
      "..KKRppppppRKK..",
      "...KpppppppK....",
      "....KKpppKK.....",
      "......KKKK......",
      "................",
      "................",
      "................",
    ],
  },
  ghosts: {
    pal: { K: "#1c2430", W: "#ffffff", C: "#cffafe", P: "#f9a8d4" },
    rows: [
      "................",
      ".....KKKKKK.....",
      "...KKWWWWWWKK...",
      "..KWWWWWWWWWWK..",
      "..KWWKKWWKKWWK..",
      "..KWWKKWWKKWWK..",
      "..KWWWWWWWWWWK..",
      "..KPWWWKKWWWPK..",
      "..KPPWWKKWWPPK..",
      "..KWWWWWWWWWWK..",
      "..KWCWWCCWWCWK..",
      "..KWK.KCCK.KWK..",
      "..KK...KK...KK..",
      "................",
      "................",
      "................",
    ],
  },
  donuts: {
    pal: { K: "#1c2430", D: "#e8b26e", P: "#ff5fa2", W: "#ffffff", B: "#38bdf8", Y: "#fde047", G: "#4ade80" },
    rows: [
      "................",
      ".....KKKKKK.....",
      "...KKDDDDDDKK...",
      "..KDDPPPPPPDDK..",
      ".KDPPWPPBPPPPDK.",
      ".KPPPPPPPPYPPPK.",
      ".KPBPPKKKKPPGPK.",
      ".KPPPKDDDDKPPPK.",
      ".KYPPKDDDDKPWPK.",
      ".KPPPPKKKKPPPPK.",
      ".KDPPGPPPPBPPDK.",
      "..KDDPPPPPPDDK..",
      "...KKDDDDDDKK...",
      ".....KKKKKK.....",
      "................",
      "................",
    ],
  },
  moons: {
    pal: { K: "#1c2430", M: "#fff3c4", m: "#f5d67b", W: "#ffffff" },
    rows: [
      "........KKKK....",
      "......KKMMMMK...",
      ".....KMMMMmK....",
      "....KMMmMMK.....",
      "...KMMMMK...W...",
      "...KMMmK...WWW..",
      "..KMMMMK....W...",
      "..KMMMK.........",
      "..KMMMMK........",
      "...KMMmMK.......",
      "...KMMMMMK..W...",
      "....KMMmMMK.WWW.",
      ".....KMMMMmK.W..",
      "......KKMMMMK...",
      "........KKKK....",
      "................",
    ],
  },
  hotwheels: {
    pal: { K: "#1c2430", O: "#ff7a1a", B: "#2563eb", W: "#f8fafc", G: "#334155", T: "#111827", H: "#e2e8f0" },
    rows: [
      "................",
      "................",
      "................",
      ".KKK............",
      "KBBBK...KKKK....",
      ".KK.KK.KGGGGK...",
      "...KOKGGGGGGK...",
      "..KOOOOOOOOOKK..",
      ".KOOOOOOOOOOOOK.",
      "KOWWOOOOOOOOOOOK",
      "KKKKKKKKKKKKKKKK",
      ".KTTK......KTTK.",
      "KTHHTK....KTHHTK",
      ".KTTK......KTTK.",
      "..KK........KK..",
      "................",
    ],
  },
};

function sceneIconSVG(id) {
  const def = SCENE_ICONS[id];
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("class", "scene-icon");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("shape-rendering", "crispEdges");
  if (!def) return svg;
  def.rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === "." || !def.pal[ch]) { x++; continue; }
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", x);
      rect.setAttribute("y", y);
      rect.setAttribute("width", end - x);
      rect.setAttribute("height", 1);
      rect.setAttribute("fill", def.pal[ch]);
      svg.append(rect);
      x = end;
    }
  });
  return svg;
}

const SCENE_TIPS = {
  koi: "swimming fish",
  jellyfish: "drifting jellyfish",
  rockets: "flying rockets",
  planets: "ringed planets",
  ghosts: "floating ghosts",
  donuts: "bouncing donuts",
  moons: "glowing moons",
  hotwheels: "race cars",
};

function setupPicker() {
  const picker = $("picker");
  const buttons = ANIMALS.map((A, n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.dataset.value = A.id;
    b.title = `${A.label} \u2014 ${SCENE_TIPS[A.id] || "scene"} (key ${n + 1})`;
    b.setAttribute("aria-label", `${A.label} scene`);
    const icon = document.createElement("span");
    icon.className = "tile-icon";
    icon.style.setProperty("--swatch", `rgb(${A.swatch.join(",")})`);
    icon.setAttribute("aria-hidden", "true");
    icon.append(sceneIconSVG(A.id));
    const label = document.createElement("span");
    label.className = "tile-label";
    label.textContent = A.label;
    const dot = document.createElement("span");
    dot.className = "tile-dot";
    dot.setAttribute("aria-hidden", "true");
    b.append(icon, label, dot);
    b.addEventListener("click", () => {
      switchAnimal(A.id);
      sync();
      if (dockOpen) closeDockSoon();
    });
    picker.append(b);
    return b;
  });

  function sync() {
    buttons.forEach((b) => {
      const on = b.dataset.value === current;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    syncTweaks();
  }

  // macOS-style magnification: tiles swell as the cursor passes over them
  picker.addEventListener("pointermove", (ev) => {
    for (const b of buttons) {
      const r = b.getBoundingClientRect();
      const dx = ev.clientX - (r.left + r.width / 2);
      const scale = 1 + 0.32 * Math.exp(-(dx * dx) / (2 * 72 * 72));
      b.style.transform = `scale(${scale.toFixed(3)})`;
    }
  });
  picker.addEventListener("pointerleave", () => {
    for (const b of buttons) b.style.transform = "";
  });

  picker.addEventListener("keydown", (ev) => {
    const idx = ANIMALS.findIndex((a) => a.id === current);
    let next = -1;
    if (ev.key === "ArrowRight" || ev.key === "ArrowDown") next = (idx + 1) % ANIMALS.length;
    if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") next = (idx - 1 + ANIMALS.length) % ANIMALS.length;
    if (ev.key === "Home") next = 0;
    if (ev.key === "End") next = ANIMALS.length - 1;
    if (next < 0) return;
    ev.preventDefault();
    switchAnimal(ANIMALS[next].id);
    sync();
    buttons[next].focus();
  });

  return sync;
}

/* =========================================================================
   UI: theme button + scene dock + auto-hide chrome
   The scene dock is hidden by default and only appears when the user
   clicks the round palette (theme) button at the bottom right. Picking a
   scene, clicking the theme button again, clicking empty page area, or
   pressing Esc closes it. "Menu hides itself" (settings.autohide) fades
   the theme button (and Customize button) when idle; any mouse move
   brings the theme button back, moving to the top brings Customize back.
   "Keep menu hidden" (settings.hideMenu, H key) hides theme button,
   Customize button, and dock until H is pressed again; T still opens
   Customize. Keys 1-8 switch scenes without opening the dock.
   ========================================================================= */

const AUTOHIDE_DELAY = 3000;
const AUTOHIDE_TOP_ZONE = 90;
let autohideTimer = 0;
let dockCloseTimer = 0;
let chromeHovered = false;
let dockOpen = false;

function setDockOpen(open) {
  dockOpen = !!open && !settings.hideMenu;
  clearTimeout(dockCloseTimer);
  document.body.classList.toggle("dock-open", dockOpen);
  const picker = $("picker");
  const theme = $("themeToggle");
  if (picker) {
    picker.inert = !dockOpen;
    picker.setAttribute("aria-hidden", String(!dockOpen));
  }
  if (theme) theme.setAttribute("aria-expanded", String(dockOpen));
  if (dockOpen) {
    showChrome();
  } else {
    if (picker && picker.contains(document.activeElement)) document.activeElement.blur();
    scheduleChromeHide();
  }
}

function closeDockSoon() {
  clearTimeout(dockCloseTimer);
  dockCloseTimer = setTimeout(() => setDockOpen(false), 600);
}

function chromePinned() {
  // Never fade while hovering, keyboard-focused, dock open, panel open, or
  // the first-run welcome hint is pointing at the palette button.
  // Mouse-click focus does not pin: buttons still fade when idle.
  if (chromeHovered || dockOpen || welcomeVisible) return true;
  const panel = $("tweaks");
  if (panel && !panel.hidden) return true;
  const active = document.activeElement;
  return !!(
    active &&
    active.closest &&
    active.closest(".picker, .tweaks-toggle, .theme-toggle") &&
    active.matches(":focus-visible")
  );
}

function hideChrome() {
  if (settings.hideMenu || !settings.autohide || chromePinned()) return;
  document.body.classList.add("chrome-hidden", "theme-hidden");
}

function scheduleChromeHide() {
  clearTimeout(autohideTimer);
  if (settings.hideMenu || !settings.autohide) return;
  autohideTimer = setTimeout(hideChrome, AUTOHIDE_DELAY);
}

function showChrome() {
  if (settings.hideMenu) return;
  document.body.classList.remove("chrome-hidden", "theme-hidden");
  scheduleChromeHide();
}

function showThemeButton() {
  if (settings.hideMenu) return;
  document.body.classList.remove("theme-hidden");
  scheduleChromeHide();
}

function applyAutoHide() {
  // Permanent hide wins over auto-hide; the Customize panel itself is not
  // part of the chrome, so it can still be opened with the T key.
  document.body.classList.toggle("menu-hidden", !!settings.hideMenu);
  if (settings.hideMenu) {
    setDockOpen(false);
    clearTimeout(autohideTimer);
    document.body.classList.remove("chrome-hidden", "theme-hidden");
    return;
  }
  if (!settings.autohide) {
    clearTimeout(autohideTimer);
    document.body.classList.remove("chrome-hidden", "theme-hidden");
    return;
  }
  scheduleChromeHide();
}

function setupAutoHide() {
  for (const el of [$("picker"), $("tweaksToggle"), $("themeToggle")]) {
    if (!el) continue;
    el.addEventListener("pointerenter", () => {
      chromeHovered = true;
      showChrome();
    });
    el.addEventListener("pointerleave", () => {
      chromeHovered = false;
      scheduleChromeHide();
    });
    el.addEventListener("focusin", showChrome);
    el.addEventListener("focusout", scheduleChromeHide);
  }
  const theme = $("themeToggle");
  if (theme) {
    theme.addEventListener("click", (ev) => {
      setDockOpen(!dockOpen);
      // keyboard users land on the active scene tile
      if (dockOpen && ev.detail === 0) {
        const active = document.querySelector('#picker button[aria-checked="true"]');
        if (active) active.focus();
      }
    });
  }
  window.addEventListener("pointermove", (ev) => {
    if (settings.hideMenu || !settings.autohide) return;
    showThemeButton();
    if (ev.clientY <= AUTOHIDE_TOP_ZONE) showChrome();
  });
  setDockOpen(false);
  applyAutoHide();
}

/* =========================================================================
   UI: tweaks panel
   ========================================================================= */

const CONTROLS = [
  { section: "You" },
  {
    key: "name",
    label: "Your name",
    type: "text",
    placeholder: "e.g. Wahid",
    hint: "Shown in the greeting, like \u201cGood evening, Wahid\u201d. Leave empty for no name.",
  },
  {
    key: "iphoneClock",
    label: "Big iPhone-style clock",
    type: "switch",
    hint: "Large clock like an iPhone lock screen. Turn off for a small clock.",
  },
  {
    key: "clock24",
    label: "24-hour time",
    type: "switch",
    hint: "Show 17:30 instead of 5:30 PM.",
  },
  { section: "Shortcuts" },
  {
    key: "shortcuts",
    label: "Show shortcut buttons",
    type: "switch",
    hint: "Quick links to your favorite sites, under the search bar.",
  },
  { section: "Menu" },
  {
    key: "autohide",
    label: "Menu hides itself",
    type: "switch",
    hint: "The round theme button at the bottom right fades away when you don't use it. Move the mouse to bring it back.",
  },
  {
    key: "hideMenu",
    label: "Keep menu hidden",
    type: "switch",
    hint: "Theme button and menu stay hidden all the time, for a clean page. Press H to bring them back, T for these settings.",
  },
  { section: "Scenes" },
  {
    key: "random",
    label: "Surprise scene each tab",
    type: "switch",
    hint: "A different scene every time you open a new tab.",
  },
  { key: "density", label: "How many creatures", type: "range", min: 0.2, max: 3, step: 0.05, fmt: (v) => `${Math.round(v * 100)}%`, hint: "More creatures and background sparkles, or fewer." },
  { key: "speed", label: "Creature speed", type: "range", min: 0.1, max: 3, step: 0.05, fmt: (v) => `${Math.round(v * 100)}%`, hint: "How fast they move around." },
  { key: "size", label: "Creature size", type: "range", min: 0.5, max: 2.2, step: 0.05, fmt: (v) => `${Math.round(v * 100)}%`, hint: "How big they look." },
  { section: "Fine-tuning" },
  { key: "reach", label: "Click reach", type: "range", min: 80, max: 480, step: 10, fmt: (v) => `${v | 0}px`, hint: "How far a click reaches to feed or startle them." },
  { key: "scare", label: "Startle strength", type: "range", min: 0, max: 2, step: 0.05, fmt: (v) => `${Math.round(v * 50)}%`, hint: "How strongly they jump away when you click." },
  { key: "direction", label: "Swim direction", type: "range", min: 0, max: 359, step: 1, tune: true, fmt: (v) => `${v | 0}\u00b0`, hint: "Main direction they head, for the current scene." },
  { key: "spread", label: "Direction variety", type: "range", min: 0, max: 1, step: 0.01, tune: true, fmt: (v) => `${Math.round(v * 100)}%`, hint: "How much their directions differ from each other." },
  { key: "sway", label: "Wiggle", type: "range", min: 0, max: 1, step: 0.01, fmt: (v) => `${Math.round(v * 100)}%`, hint: "How much they wobble as they move." },
  { key: "depth", label: "Depth effect", type: "range", min: 0, max: 1, step: 0.01, fmt: (v) => `${Math.round(v * 100)}%`, hint: "Blur and fade for creatures that are farther away." },
  { key: "cell", label: "Pixel size", type: "range", min: 6, max: 16, step: 1, fmt: (v) => `${v | 0}px`, hint: "Size of each little square. Smaller = finer detail." },
  { key: "trails", label: "Letter trails", type: "switch", hint: "Leave a trail of tiny letters behind them." },
  { key: "bokeh", label: "Blurry ones in front", type: "switch", hint: "A few big, blurry creatures float in front of the rest." },
];

const controlEls = {};

function getValue(c) {
  return c.tune ? settings.tune[current][c.key] : settings[c.key];
}

function setValue(c, v) {
  if (c.tune) settings.tune[current][c.key] = v;
  else settings[c.key] = v;
  saveSettings();
  onSettingChanged(c.key);
}

function onSettingChanged(key) {
  if (key === "density" || key === "bokeh") syncPopulation();
  if (key === "cell") {
    resize();
  }
  if (key === "name" || key === "clock24") updateClock();
  if (key === "iphoneClock") {
    applyClockStyle();
    updateClock();
  }
  if (key === "shortcuts") renderShortcuts();
  if (key === "autohide" || key === "hideMenu") applyAutoHide();
}

function buildShortcutEditor() {
  const wrap = document.createElement("div");
  wrap.className = "shortcut-editor";

  const list = document.createElement("div");
  list.className = "shortcut-list";
  list.id = "shortcutList";
  wrap.append(list);

  const form = document.createElement("form");
  form.className = "shortcut-add";
  form.autocomplete = "off";

  const nameField = document.createElement("label");
  nameField.className = "shortcut-field shortcut-field-name";
  const nameLabel = document.createElement("span");
  nameLabel.textContent = "Name";
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.id = "shortcutName";
  nameInput.placeholder = "e.g. YouTube";
  nameInput.maxLength = 40;
  nameInput.spellcheck = false;
  nameField.append(nameLabel, nameInput);

  const urlField = document.createElement("label");
  urlField.className = "shortcut-field";
  const urlLabel = document.createElement("span");
  urlLabel.textContent = "Website address";
  const urlInput = document.createElement("input");
  urlInput.type = "text";
  urlInput.id = "shortcutUrl";
  urlInput.placeholder = "e.g. youtube.com";
  urlInput.spellcheck = false;
  urlField.append(urlLabel, urlInput);

  const add = document.createElement("button");
  add.type = "submit";
  add.className = "pill shortcut-add-btn";
  add.textContent = "+ Add shortcut";
  add.title = "Add this site to your shortcuts";

  form.append(nameField, urlField, add);
  wrap.append(form);

  const note = document.createElement("p");
  note.className = "shortcut-note";
  note.id = "shortcutNote";
  note.setAttribute("aria-live", "polite");
  wrap.append(note);

  const actions = document.createElement("div");
  actions.className = "shortcut-actions";
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "pill";
  reset.textContent = "Use my most visited sites";
  reset.title = "Replace your shortcuts with the sites you visit most";
  reset.addEventListener("click", async () => {
    await resetShortcutsToTopSites();
    note.textContent = "Done — shortcuts now show your most visited sites.";
  });
  actions.append(reset);
  wrap.append(actions);

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const error = addShortcut(nameInput.value, urlInput.value);
    note.textContent = error;
    if (!error) {
      nameInput.value = "";
      urlInput.value = "";
      nameInput.focus();
    }
  });

  return wrap;
}

function renderShortcutList() {
  const list = $("shortcutList");
  if (!list) return;
  list.replaceChildren();
  const items = customShortcuts || [];
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "shortcut-empty";
    empty.textContent = "No shortcuts yet \u2014 add your first one below.";
    list.append(empty);
    return;
  }
  for (const site of items) {
    const chip = document.createElement("div");
    chip.className = "shortcut-item";
    chip.title = site.url;

    const icon = faviconUrl(site.url);
    if (icon) {
      const img = document.createElement("img");
      img.src = icon;
      img.alt = "";
      chip.append(img);
    }

    const name = document.createElement("span");
    name.className = "shortcut-item-name";
    name.textContent = site.name;
    chip.append(name);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "shortcut-remove";
    remove.setAttribute("aria-label", `Remove ${site.name}`);
    remove.title = `Remove ${site.name} from shortcuts`;
    remove.innerHTML =
      '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>';
    remove.addEventListener("click", () => removeShortcut(site.url));
    chip.append(remove);

    list.append(chip);
  }
}

// Set by buildTweaks; lets the T key open the panel even while the
// Customize button itself is permanently hidden.
let setTweaksOpen = () => {};

/* Small stroke icons for the dashboard cards (24x24, currentColor). */
const CARD_ICONS = {
  name: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  iphoneClock: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M12 8v4l2.5 1.5"/>',
  clock24: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  shortcuts: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  autohide: '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z"/><circle cx="12" cy="12" r="3"/>',
  hideMenu: '<path d="M4 4l16 16"/><path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c5.5 0 9 6 9 6a17.6 17.6 0 0 1-2.9 3.4M6.6 7.4A16.9 16.9 0 0 0 3 12s3.5 6 9 6c1.6 0 3-.4 4.3-1.1"/>',
  random: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/>',
  density: '<circle cx="7" cy="7" r="2.6"/><circle cx="17" cy="7" r="2.6"/><circle cx="7" cy="17" r="2.6"/><circle cx="17" cy="17" r="2.6"/>',
  speed: '<path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4.5-4.5"/><path d="M3 19h18"/>',
  size: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
  reach: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" stroke-dasharray="3 4"/>',
  scare: '<path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2Z"/>',
  direction: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13 13l-4.5 2.5L11 11l4.5-2.5Z"/>',
  spread: '<path d="M12 21V9"/><path d="M12 9 5 3M12 9l7-6M12 9V3"/>',
  sway: '<path d="M3 8c3-3.5 6-3.5 9 0s6 3.5 9 0"/><path d="M3 16c3-3.5 6-3.5 9 0s6 3.5 9 0"/>',
  depth: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
  cell: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
  trails: '<path d="M4 6h7M4 12h10M4 18h5"/><circle cx="18" cy="12" r="2.6"/>',
  bokeh: '<circle cx="9" cy="9" r="5.5"/><circle cx="16.5" cy="16.5" r="4"/>',
  scenes: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 3.5 3.5L16 13l4 4"/>',
};

function cardIcon(key) {
  const span = document.createElement("span");
  span.className = "card-icon";
  span.setAttribute("aria-hidden", "true");
  span.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${CARD_ICONS[key] || ""}</svg>`;
  return span;
}

function cardTag(section, key) {
  const tag = document.createElement("div");
  tag.className = "card-tag";
  tag.append(cardIcon(key));
  const text = document.createElement("span");
  text.textContent = section;
  tag.append(text);
  return tag;
}

/* Extra search words per setting, so plain words find the right card. */
const SEARCH_WORDS = {
  name: "greeting hello who",
  iphoneClock: "clock time lock screen big",
  clock24: "clock time 24 hour format",
  shortcuts: "shortcut sites links buttons favorites bookmarks",
  autohide: "menu dock hide fade disappear",
  hideMenu: "menu dock hide hidden clean",
  random: "scene surprise random shuffle different",
  density: "how many creatures count amount density",
  speed: "creature speed fast slow",
  size: "creature size big small",
  reach: "click reach tap feed distance",
  scare: "startle jump scare click",
  direction: "direction swim heading angle",
  spread: "direction variety spread angle",
  sway: "wiggle wobble sway movement",
  depth: "depth blur fade far",
  cell: "pixel size squares detail",
  trails: "letter trails text behind",
  bokeh: "blurry front bokeh big",
};

const dashboardCards = []; // { el, text } for the search filter
const sceneTileEls = {};

function registerCard(el, text) {
  el.dataset.search = text.toLowerCase();
  dashboardCards.push(el);
  return el;
}

/* Build one setting card (switch / slider / text) in dashboard style. */
function buildControlCard(c, section) {
  const card = document.createElement("div");
  card.className = "card";
  const id = `tw-${c.key}`;

  const title = document.createElement("label");
  title.className = "card-title";
  title.htmlFor = id;
  title.textContent = c.label;

  const hint = document.createElement("p");
  hint.className = "card-hint";
  hint.textContent = c.hint || "";

  if (c.type === "switch") {
    const row = document.createElement("div");
    row.className = "card-row";
    const grow = document.createElement("div");
    grow.className = "grow";
    grow.append(cardTag(section, c.key), title, hint);
    const b = document.createElement("button");
    b.type = "button";
    b.id = id;
    b.className = "toggle";
    b.setAttribute("role", "switch");
    b.setAttribute("aria-label", c.label);
    b.addEventListener("click", () => {
      setValue(c, !getValue(c));
      paintSwitch(c);
    });
    row.append(grow, b);
    card.append(row);
    controlEls[c.key] = { c, input: b };
  } else if (c.type === "range") {
    const row = document.createElement("div");
    row.className = "card-row";
    const grow = document.createElement("div");
    grow.className = "grow";
    grow.append(cardTag(section, c.key), title);
    const o = document.createElement("output");
    o.htmlFor = id;
    row.append(grow, o);
    const input = document.createElement("input");
    input.type = "range";
    input.id = id;
    input.min = c.min;
    input.max = c.max;
    input.step = c.step;
    input.setAttribute("aria-label", c.label);
    input.addEventListener("input", () => {
      setValue(c, parseFloat(input.value));
      paintRange(c);
    });
    card.append(row, input, hint);
    controlEls[c.key] = { c, input, o };
  } else {
    const input = document.createElement("input");
    input.type = "text";
    input.id = id;
    input.maxLength = 40;
    input.placeholder = c.placeholder || "";
    input.spellcheck = false;
    input.addEventListener("input", () => setValue(c, input.value));
    card.append(cardTag(section, c.key), title, hint, input);
    controlEls[c.key] = { c, input };
  }
  return registerCard(card, `${section} ${c.label} ${c.hint || ""} ${SEARCH_WORDS[c.key] || ""}`);
}

/* Scenes card: visual tile grid + surprise toggle, like the mockup. */
function buildScenesCard(randomControl) {
  const card = document.createElement("div");
  card.className = "card scenes-card";
  const title = document.createElement("h3");
  title.textContent = "Pick a scene";
  const hint = document.createElement("p");
  hint.className = "card-hint";
  hint.textContent = "What drifts behind your search bar. Tap one to try it.";
  card.append(cardTag("Scenes", "scenes"), title, hint);

  const tiles = document.createElement("div");
  tiles.className = "scene-tiles";
  tiles.setAttribute("role", "radiogroup");
  tiles.setAttribute("aria-label", "Scene");
  ANIMALS.forEach((A, n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "scene-tile";
    b.setAttribute("role", "radio");
    b.dataset.value = A.id;
    b.title = `${A.label} \u2014 ${SCENE_TIPS[A.id] || "scene"} (key ${n + 1})`;
    b.setAttribute("aria-label", `${A.label} scene`);
    const icon = document.createElement("span");
    icon.className = "tile-icon";
    icon.style.setProperty("--swatch", `rgb(${A.swatch.join(",")})`);
    icon.setAttribute("aria-hidden", "true");
    icon.append(sceneIconSVG(A.id));
    const name = document.createElement("span");
    name.className = "tile-name";
    name.textContent = A.label;
    const playing = document.createElement("span");
    playing.className = "tile-playing";
    playing.textContent = "\u25B6 PLAYING";
    b.append(icon, name, playing);
    b.addEventListener("click", () => {
      // go through the dock button so dock + dashboard stay in sync
      const dockBtn = document.querySelector(`#picker button[data-value="${A.id}"]`);
      if (dockBtn) dockBtn.click();
      else {
        switchAnimal(A.id);
        syncTweaks();
      }
    });
    tiles.append(b);
    sceneTileEls[A.id] = b;
  });
  card.append(tiles);

  if (randomControl) {
    const row = document.createElement("div");
    row.className = "card-row surprise-row";
    const grow = document.createElement("div");
    grow.className = "grow";
    const t = document.createElement("h3");
    t.textContent = randomControl.label;
    const h = document.createElement("p");
    h.className = "card-hint";
    h.textContent = randomControl.hint || "";
    grow.append(t, h);
    const b = document.createElement("button");
    b.type = "button";
    b.id = `tw-${randomControl.key}`;
    b.className = "toggle";
    b.setAttribute("role", "switch");
    b.setAttribute("aria-label", randomControl.label);
    b.addEventListener("click", () => {
      setValue(randomControl, !getValue(randomControl));
      paintSwitch(randomControl);
    });
    row.append(grow, b);
    card.append(row);
    controlEls[randomControl.key] = { c: randomControl, input: b };
  }

  const sceneWords = ANIMALS.map((a) => `${a.label} ${SCENE_TIPS[a.id] || ""}`).join(" ");
  return registerCard(
    card,
    `scenes pick a scene ${sceneWords} surprise random shuffle ${randomControl ? randomControl.label + " " + (randomControl.hint || "") : ""}`,
  );
}

/* Shortcuts card: show/hide switch + chip manager + add form. */
function buildShortcutsCard(showControl) {
  const card = document.createElement("div");
  card.className = "card span2";
  const row = document.createElement("div");
  row.className = "card-row";
  const grow = document.createElement("div");
  grow.className = "grow";
  const title = document.createElement("h3");
  title.textContent = "Buttons under the search bar";
  const hint = document.createElement("p");
  hint.className = "card-hint";
  hint.textContent = "Sites you open often. Remove with \u00D7, add your own below.";
  grow.append(cardTag("Shortcuts", "shortcuts"), title, hint);
  row.append(grow);

  if (showControl) {
    const wrap = document.createElement("div");
    const label = document.createElement("label");
    label.htmlFor = `tw-${showControl.key}`;
    label.textContent = showControl.label;
    label.style.cssText = "display:block;font-size:13px;font-weight:650;color:rgba(255,255,255,.6);margin-bottom:7px;text-align:right";
    const b = document.createElement("button");
    b.type = "button";
    b.id = `tw-${showControl.key}`;
    b.className = "toggle";
    b.setAttribute("role", "switch");
    b.setAttribute("aria-label", showControl.label);
    b.addEventListener("click", () => {
      setValue(showControl, !getValue(showControl));
      paintSwitch(showControl);
    });
    wrap.append(label, b);
    row.append(wrap);
    controlEls[showControl.key] = { c: showControl, input: b };
  }
  card.append(row, buildShortcutEditor());
  return registerCard(
    card,
    `shortcuts buttons under the search bar sites links favorites add remove ${showControl ? showControl.label + " " + (showControl.hint || "") : ""}`,
  );
}

function buildResetCard(onReset) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "card reset-card";
  card.id = "tweaksReset";
  card.title = "Put all settings back to how they started";
  const icon = document.createElement("span");
  icon.className = "reset-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML =
    '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>';
  const text = document.createElement("span");
  const title = document.createElement("h3");
  title.textContent = "Reset all";
  const hint = document.createElement("p");
  hint.className = "card-hint";
  hint.textContent = "Back to the original settings.";
  text.append(title, hint);
  card.append(icon, text);
  card.addEventListener("click", onReset);
  return registerCard(card, "reset all original settings start over defaults");
}

function buildTweaks() {
  const body = $("tweaksBody");
  const byKey = {};
  let section = "";
  for (const c of CONTROLS) {
    if (c.section) section = c.section;
    else byKey[c.key] = { c, section };
  }

  /* Dashboard order (mockup first, then the rest grouped for scanning):
     Scenes | Your name | iPhone clock | Shortcuts (wide) | 24-hour |
     Menu x2 | creature sliders | fine-tuning | Reset all. */
  const order = [
    "name",
    "iphoneClock",
    "clock24",
    "autohide",
    "hideMenu",
    "density",
    "speed",
    "size",
    "reach",
    "scare",
    "direction",
    "spread",
    "sway",
    "depth",
    "cell",
    "trails",
    "bokeh",
  ];

  body.append(buildScenesCard(byKey.random && byKey.random.c));
  for (const key of order.slice(0, 2)) {
    const item = byKey[key];
    if (item) body.append(buildControlCard(item.c, item.section));
  }
  body.append(buildShortcutsCard(byKey.shortcuts && byKey.shortcuts.c));
  for (const key of order.slice(2)) {
    const item = byKey[key];
    if (item) body.append(buildControlCard(item.c, item.section));
  }
  body.append(
    buildResetCard(() => {
      const keep = { name: settings.name, animal: settings.animal, random: settings.random };
      settings = { ...structuredClone(DEFAULTS), ...keep };
      saveSettings();
      resize();
      syncPopulation();
      applyClockStyle();
      updateClock();
      renderShortcuts();
      syncTweaks();
      applyAutoHide();
    }),
  );

  /* Search-settings filter */
  const search = $("tweaksSearch");
  const noResults = $("tweaksNoResults");
  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    let visible = 0;
    for (const card of dashboardCards) {
      const show = !q || card.dataset.search.includes(q);
      card.hidden = !show;
      if (show) visible++;
    }
    noResults.hidden = visible !== 0;
  });

  const panel = $("tweaks");
  const backdrop = $("tweaksBackdrop");
  const toggle = $("tweaksToggle");
  const setOpen = (open) => {
    panel.hidden = !open;
    backdrop.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) {
      setDockOpen(false);
      syncTweaks();
      showChrome();
      if (search.value) {
        search.value = "";
        search.dispatchEvent(new Event("input", { bubbles: true }));
      }
      search.focus();
    } else {
      if (panel.contains(document.activeElement)) document.activeElement.blur();
      scheduleChromeHide();
    }
  };
  setTweaksOpen = setOpen;
  toggle.addEventListener("click", () => setOpen(panel.hidden));
  backdrop.addEventListener("click", () => setOpen(false));
  $("tweaksClose").addEventListener("click", (ev) => {
    setOpen(false);
    // return focus only for keyboard users, so mouse users don't get a stray focus ring;
    // never focus the button while it is permanently hidden
    if (ev.detail === 0 && !settings.hideMenu) toggle.focus();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !panel.hidden) setOpen(false);
  });
}

function paintRange(c) {
  const { input, o } = controlEls[c.key];
  const v = getValue(c);
  input.value = v;
  o.textContent = c.fmt(v);
  input.style.setProperty("--p", `${((v - c.min) / (c.max - c.min)) * 100}%`);
}

function paintSwitch(c) {
  controlEls[c.key].input.setAttribute("aria-checked", String(!!getValue(c)));
}

function syncSceneTiles() {
  for (const id in sceneTileEls) {
    const on = id === current;
    sceneTileEls[id].classList.toggle("active", on);
    sceneTileEls[id].setAttribute("aria-checked", String(on));
  }
}

function syncTweaks() {
  renderShortcutList();
  syncSceneTiles();
  for (const key in controlEls) {
    const { c, input } = controlEls[key];
    if (c.type === "range") paintRange(c);
    else if (c.type === "switch") paintSwitch(c);
    else if (document.activeElement !== input) input.value = getValue(c);
  }
}


/* =========================================================================
   Boot
   ========================================================================= */

const LAST_SHOWN_KEY = "asciiNewtab.lastShown";

function rememberShown(id) {
  try {
    localStorage.setItem(LAST_SHOWN_KEY, id);
  } catch {
    /* best effort */
  }
}

function chooseAnimalForThisTab() {
  if (!settings.random) return settings.animal;
  let lastShown = null;
  try {
    lastShown = localStorage.getItem(LAST_SHOWN_KEY);
  } catch {
    lastShown = null;
  }
  // never show the same animal twice in a row
  return pick(ANIMALS.filter((a) => a.id !== lastShown)).id;
}

const WELCOME_KEY = "asciiNewtab.welcomeSeen";
let welcomeVisible = false;

function maybeShowWelcome() {
  let seen = false;
  try {
    seen = localStorage.getItem(WELCOME_KEY) === "1";
  } catch {
    seen = true;
  }
  if (seen) return;
  const el = $("welcome");
  if (!el) return;
  welcomeVisible = true;
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add("show"));
  $("welcomeClose").addEventListener("click", dismissWelcome);
}

function dismissWelcome() {
  welcomeVisible = false;
  const el = $("welcome");
  if (el) {
    el.classList.remove("show");
    setTimeout(() => (el.hidden = true), 350);
  }
  try {
    localStorage.setItem(WELCOME_KEY, "1");
  } catch {
    /* best effort */
  }
}

let hintTimer = 0;
function showHint() {
  if (welcomeVisible) return; // don't stack hints on first run
  const el = $("hint");
  if (!el) return;
  el.textContent = ANIMAL_BY_ID[current].hint || "";
  el.classList.add("show");
  clearTimeout(hintTimer);
  hintTimer = setTimeout(hideHint, 3800);
}

function hideHint() {
  const el = $("hint");
  if (el) el.classList.remove("show");
}

function isTyping(el) {
  return el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
}

async function boot() {
  await loadSettings();
  await loadShortcuts();
  try {
    await Promise.all([document.fonts.load('600 12px "Geist Mono"'), document.fonts.load('450 16px "Geist"')]);
  } catch {
    /* fall back to system fonts */
  }

  current = chooseAnimalForThisTab();
  rememberShown(current);
  resize();
  syncPopulation(true);

  buildTweaks();
  const syncPicker = setupPicker();
  syncPicker(false);
  setupAutoHide();
  setupComposer();
  renderShortcuts();
  applyClockStyle();
  updateClock();
  setInterval(updateClock, 1000);
  maybeShowWelcome();
  showHint();

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    // coalesce drag-resize bursts; the canvas CSS stretches meanwhile
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      syncPopulation();
    }, 120);
  });

  // taps on empty space feed or startle the animals
  window.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 || !ev.isPrimary) return;
    if (dockOpen && !ev.target.closest(".picker, .theme-toggle, .tweaks, .tweaks-backdrop, a, button, input, label")) {
      setDockOpen(false);
    }
    if (ev.target.closest(".glass, .tweaks, .tweaks-backdrop, a, button, input, label")) return;
    if (document.activeElement && isTyping(document.activeElement)) document.activeElement.blur();
    tap(ev.clientX * R.dpr, ev.clientY * R.dpr);
  });

  window.addEventListener("pointermove", (ev) => {
    pointer.x = ev.clientX * R.dpr;
    pointer.y = ev.clientY * R.dpr;
    pointer.active = true;
  });
  document.addEventListener("pointerleave", () => (pointer.active = false));
  window.addEventListener("blur", () => (pointer.active = false));

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && dockOpen && $("tweaks").hidden) {
      ev.preventDefault();
      setDockOpen(false);
      return;
    }
    if (isTyping(document.activeElement) || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "/") {
      ev.preventDefault();
      $("query").focus();
      return;
    }
    const k = ev.key.toLowerCase();
    if (k === "h") {
      ev.preventDefault();
      // escape hatch for "Hide menu permanently": H toggles it either way
      settings.hideMenu = !settings.hideMenu;
      saveSettings();
      applyAutoHide();
      if (!settings.hideMenu) showChrome();
      syncTweaks();
      return;
    }
    if (k === "t") {
      ev.preventDefault();
      // open Tweaks even while its button is permanently hidden
      setTweaksOpen($("tweaks").hidden);
      return;
    }
    const n = parseInt(ev.key, 10);
    if (n >= 1 && n <= ANIMALS.length) {
      switchAnimal(ANIMALS[n - 1].id);
      syncPicker();
    }
  });

  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
    // keep multiple open new tabs in step
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[SHORTCUTS_KEY]) {
        const nextList = cleanShortcutList(changes[SHORTCUTS_KEY].newValue);
        if (nextList && JSON.stringify(nextList) !== JSON.stringify(customShortcuts)) {
          customShortcuts = nextList;
          renderShortcuts();
          renderShortcutList();
        }
        return;
      }
      if (area !== "sync" || !changes[STORAGE_KEY]) return;
      const next = changes[STORAGE_KEY].newValue;
      if (!next || JSON.stringify(next) === JSON.stringify(settings)) return;
      const prevAnimal = settings.animal;
      const prevCell = settings.cell;
      settings = { ...structuredClone(DEFAULTS), ...next, tune: { ...defaultTune(), ...(next.tune || {}) } };
      if (settings.cell !== prevCell) resize();
      if (!settings.random && settings.animal !== prevAnimal) showAnimal(settings.animal);
      syncPopulation();
      syncPicker();
      applyClockStyle();
      updateClock();
      renderShortcuts();
      applyAutoHide();
    });
  }

  startLoop();
}

boot();
