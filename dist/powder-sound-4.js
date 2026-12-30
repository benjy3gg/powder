/* Powder sound, v2.
   Snow, ice, wind, the engine start and the rider come from real recordings, see samples/CREDITS.txt. The running engine is modelled.
   Every sound is prepared once in an AudioBuffer when sound is switched on, then played by the browser's own audio nodes.
   A riding frame only moves a few dozen gain and pitch values, so nothing heavy runs on the game's thread.

   const snd = await PowderSound.create({base:'./samples/', onProgress:p=>{}});
   const sled = snd.sled({engine:'twin'}); sled.start();
   each frame:  sled.update({thr,v,ground,slip,brake,turn,depth,hold,ice,wet,wind,snowfall}, dt);
   events:      snd.play('landHard', .8);   sled.shout('oof', .8);                                       */
(function (root) {
'use strict';
const SR = 44100, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const secs = s => new Float32Array(Math.round(s * SR));

/* ---------- 1. Small signal tools ---------- */
// Audio EQ Cookbook biquads. loop=true runs the data twice and keeps the second pass, so a loop stays free of clicks.
function biquad(x, type, f, q = .707, db = 0, loop = false) {
  const w = TAU * clamp(f, 10, SR * .47) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (db / 40);
  let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; }
  else if (type === 'hp') { b1 = -1 - c; b0 = b2 = -b1 / 2; }
  else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; } // peak
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let pass = loop ? 0 : 1; pass < 2; pass++) for (let i = 0; i < x.length; i++) {
    const v = x[i], o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o;
  }
  return y;
}
const noise = (n, R) => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = R() * 2 - 1; return x; };
const mix = (a, b, g = 1, at = 0) => { const o = Math.round(at * SR); for (let i = 0; i < b.length && i + o < a.length; i++) a[i + o] += b[i] * g; return a; };
const mixLoop = (a, b, g, o) => { for (let i = 0; i < b.length; i++) a[(o + i) % a.length] += b[i] * g; };
const peakTo = (x, p) => { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= p / m; return x; };
// loops are levelled by what a phone speaker can play: energy above about 200 Hz counts, deep bass hardly
const levelTo = (x, r) => { const h = biquad(x, 'hp', 200, .7, 0, true); let s = 0; for (const v of h) s += v * v; const g = r / Math.sqrt(s / x.length + 1e-12); for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
const drive = (x, k) => { const n = Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / n; return x; };
const fadeOut = (x, s = .02) => { const n = Math.min(x.length, Math.round(s * SR)); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x; };
// a burst of filtered noise: attack, then an exponential fall
function puff(dur, type, f, q, att, dec, R) { const x = noise(Math.round(dur * SR), R); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] *= Math.min(1, t / att) * Math.exp(-Math.max(0, t - att) / dec); } return biquad(x, type, f, q); }
// a falling thump, the body of most impacts
function thump(dur, f0, f1, sweep, dec) { const x = secs(dur); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; p += TAU * (f1 + (f0 - f1) * Math.exp(-t / sweep)) / SR; x[i] = Math.sin(p) * Math.exp(-t / dec) * Math.min(1, t / .0015); } return fadeOut(drive(x, 2), dur * .35); }
// a struck object: [frequency, level, decay in s] per mode
function modal(dur, modes, R, spread = .03) { const x = secs(dur); for (const [f, g, d] of modes) { const w = TAU * f * (1 + (R() - .5) * 2 * spread) / SR, a = g * (.75 + R() * .5), p0 = R() * .6; for (let i = 0; i < x.length; i++) { const e = Math.exp(-i / SR / d); if (e < 1e-4) break; x[i] += Math.sin(w * i + p0) * a * e * Math.min(1, i / 30); } } return fadeOut(x, dur * .3); }
// Even out a recording's own swells, so any piece of it can stand beside any other.
function even(x) { const n = x.length, w = Math.round(.06 * SR), y = new Float32Array(n); let s = 0, all = 0; for (const v of x) all += v * v; all = Math.sqrt(all / n); for (let i = -w; i < n; i++) { if (i + w < n) s += x[i + w] ** 2; if (i - w >= 0) s -= x[i - w] ** 2; if (i >= 0) y[i] = x[i] * Math.min(3, all / (Math.sqrt(Math.max(0, s) / (2 * w)) + 1e-5)); } return y; }
/* An endless surface out of a few seconds of recording: long, soft-edged pieces from random places, four deep. No piece starts or ends audibly,
   nothing repeats in a pattern, and there are no single clicks. The snowboard game SNOW built its ice and its turns the same way. */
function weave(srcs, dur, R, len = .45, deep = 4) {
  const n = Math.round(dur * SR), x = new Float32Array(n); if (!srcs?.length) return noise(n, R); const S = srcs.map(even), count = Math.round(dur / len * deep);
  for (let k = 0; k < count; k++) { const s = S[Math.floor(R() * S.length)], m = Math.min(Math.round(len * (.75 + R() * .5) * SR), s.length), from = Math.floor(R() * (s.length - m)), o = Math.floor((k + R() * .5) / count * n); for (let i = 0; i < m; i++) x[(o + i) % n] += s[from + i] * Math.sin(Math.PI * i / m); }
  return x;
}
// one push of snow: a piece of the woven surface with its own swell and fall
function swash(srcs, dur, att, dec, type, f, q, R) { const x = weave(srcs, dur, R, Math.min(.3, dur * .6)); let m = 0; for (const v of x) m += v * v; const g = .3 / Math.sqrt(m / x.length + 1e-9); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] *= g * smooth(0, att, t) * Math.exp(-Math.max(0, t - att) / dec); } return fadeOut(biquad(x, type, f, q), dur * .25); }

/* ---------- 2. Engine ---------- */
// The firing order in turns of the crank, and the exhaust that follows it. Pulses go down a pipe whose two cones send part
// of each pulse back, which is what gives a two-stroke its ring. The pipe is tuned to the speed where the clutch holds it.
const ENGINES = {
  twin:   { name: 'Two-stroke twin', cycle: 1, fire: [0, .5], uneven: [1, .86], idle: 1550, engage: 3900, peak: 7950, cut: 8700,
            points: [1500, 2300, 3300, 4500, 5900, 7300, 8600], pipe: [[88, -.46, .55], [151, .34, .5]], pulse: .055, air: .30, tone: [[190, 1, 3], [620, 1.2, 5], [1350, 1, 4], [2700, 1, 6]], rattle: .09 },
  triple: { name: 'Four-stroke triple', cycle: 2, fire: [0, .667, 1.333], uneven: [1, .8, .92], idle: 1350, engage: 3000, peak: 8100, cut: 8800,
            points: [1300, 2100, 3100, 4300, 5700, 7200, 8600], pipe: [[131, -.38, .4], [239, .34, .35]], pulse: .10, air: .20, tone: [[140, 1, 4], [410, 1.2, 6], [950, 1.3, 7], [2100, 1.2, 6]], rattle: .06 },
  // one big cylinder that fires every second turn, as in a sport quad or a motocross bike. It comes with its own speed from the gearbox (`rev`)
  single: { name: 'Four-stroke single', cycle: 2, fire: [0], uneven: [1], idle: 1700, engage: 2600, peak: 9200, cut: 9900,
            points: [1600, 2500, 3600, 4900, 6400, 8000, 9700], pipe: [[203, -.44, .42], [331, .30, .38]], pulse: .075, air: .26, tone: [[95, 1, 5], [280, 1.1, 5], [760, 1.2, 6], [1900, 1.1, 5]], rattle: .10 },
};
const REVS = 64;
function engineLoop(E, rpm, load, seed) {
  const n = Math.round(REVS * SR * 60 / rpm), P = n / REVS, R = rng(seed), exc = new Float32Array(n), slow = 1 - smooth(1800, 4200, rpm);
  const rough = lerp(.34, .05, load) * lerp(.7, 1.25, slow), wander = lerp(.012, .003, load);
  let last = 1;
  for (let c = 0; c < REVS / E.cycle; c++) E.fire.forEach((ph, k) => {
    let a = E.uneven[k] * (1 + (R() - .5) * 2 * rough), miss = R(); const j = (R() - .5) * 2 * wander;
    if (load < .5 && miss < .16) a *= .25;            // closed throttle: some charges hardly burn, the next one burns hard
    else if (load < .5 && last < .5) a *= 1.35;
    last = a;
    const t0 = Math.round(((c * E.cycle + ph + j + 1) % REVS) * P), rise = SR * lerp(.00028, .00011, load), fall = P * E.pulse + SR * .00032, m = Math.min(n, Math.ceil(fall * 7));
    for (let i = 0; i < m; i++) { const e = (1 - Math.exp(-i / rise)) * Math.exp(-i / fall); exc[(t0 + i) % n] += a * e * (1 + E.air * (R() * 2 - 1) * (1 + load)); }
    // intake gulp half a turn later, and the piston and bearings
    const t1 = Math.round(t0 + P * .5); for (let i = 0; i < m; i++) exc[(t1 + i) % n] -= a * .28 * Math.exp(-i / fall) * (1 - Math.exp(-i / (rise * 3))) * (1 + .5 * (R() * 2 - 1));
  });
  // down the pipe
  const L = 512, d = new Float32Array(L), [p1, p2] = E.pipe, out = new Float32Array(n); let l1 = 0, l2 = 0, dc = 0, prev = 0, w = 0;
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n; i++) {
    l1 += (d[(w - p1[0] + L) & 511] - l1) * p1[2]; l2 += (d[(w - p2[0] + L) & 511] - l2) * p2[2];
    let y = exc[i] + p1[1] * l1 + p2[1] * l2; dc += (y - dc) * .002; y = Math.tanh((y - dc) * lerp(.8, 1.35, load)); d[w] = y; w = (w + 1) & 511;
    out[i] = (y - prev * .8) * 1.4 + y * .28; prev = y;
  }
  let x = out; for (const [f, q, g] of E.tone) x = biquad(x, 'peak', f, q, g, true);
  x = biquad(x, 'lp', lerp(2600, 7200, load) * lerp(1, .8, slow), .6, 0, true);
  levelTo(x, .15);
  // clatter of a cold machine: strongest at idle, where nothing else hides it
  const cl = new Float32Array(n), R2 = rng(seed + 9); for (let k = 0; k < REVS * 2; k++) { const o = Math.round((k * .5 + .2 + R2() * .05) * P), a = .4 + R2() * .8; for (let i = 0; i < 260; i++) cl[(o + i) % n] += (R2() * 2 - 1) * a * Math.exp(-i / 55); }
  const c2 = levelTo(biquad(biquad(cl, 'bp', 1900, .6, 0, true), 'lp', 4200, .7, 0, true), .15 * E.rattle * lerp(1, .45, load) * lerp(.6, 1.1, slow));
  mix(x, c2); return biquad(x, 'hp', 45, .7, 0, true);
}

/* ---------- 3. Track, skis and snow ---------- */
const LUG = .073, LUGS = 96; // metres between rows of lugs, rows in one loop (two turns of the track)
function trackLoop(v, seed) {
  const n = Math.round(LUGS * LUG / v * SR), P = n / LUGS, R = rng(seed), x = new Float32Array(n), own = Array.from({ length: LUGS / 2 }, () => [.6 + R() * .8, R()]);
  for (let k = 0; k < LUGS; k++) {
    const [a, b] = own[k % own.length], o = Math.round((k + (b - .5) * .12) * P), m = Math.min(n, Math.round(SR * .022)); // the rubber slaps the snow
    for (let i = 0; i < m; i++) { const t = i / SR; x[(o + i) % n] += a * ((R() * 2 - 1) * Math.exp(-t / .0045) * 1.1 + .45 * Math.sin(TAU * 165 * t) * Math.exp(-t / .006)); }
  }
  let y = biquad(biquad(x, 'peak', 480, 1, 6, true), 'lp', 2600, .6, 0, true);
  y = biquad(y, 'hp', 70, .7, 0, true); levelTo(y, .14);
  const wh = 2 * TAU * LUGS * 3 / 2 / n; for (let i = 0; i < n; i++) y[i] += (Math.sin(wh * i) + .4 * Math.sin(wh * 2 * i)) * .008; // chain case
  return y;
}
const SNOW = {
  hard(R, rec) { const x = levelTo(biquad(biquad(weave(rec.snow, 5, R), 'peak', 2600, .7, 4, true), 'hp', 110, .6, 0, true), .15); mix(x, levelTo(biquad(biquad(weave(rec.paper, 5, R, .4), 'hp', 900, .6, 0, true), 'lp', 6500, .6, 0, true), .15), .30); return levelTo(x, .15); },
  powder(R, rec) { const x = biquad(biquad(weave(rec.snow, 6, R, .7), 'lp', 1150, .5, 0, true), 'peak', 230, .7, 4, true); swell(x, R, .20, 9); return levelTo(x, .15); },
  ice(R, rec) { const x = levelTo(biquad(weave(rec.skate, 5, R, .4), 'peak', 3200, .8, 3, true), .15); mix(x, levelTo(biquad(weave(rec.snow, 5, R), 'lp', 900, .6, 0, true), .15), .35); return levelTo(x, .15); },
  wet(R, rec) { const x = biquad(biquad(weave(rec.snow, 6, R, .5), 'lp', 2100, .6, 0, true), 'peak', 420, .9, 6, true); swell(x, R, .30, 26); return levelTo(x, .15); },
  spray(R, rec) { const x = levelTo(biquad(biquad(weave(rec.paper, 5, R, .35), 'hp', 1300, .6, 0, true), 'lp', 7000, .6, 0, true), .15); mix(x, levelTo(biquad(weave(rec.snow, 5, R), 'hp', 700, .6, 0, true), .15), .7); return levelTo(x, .15); },
  wind(R, rec) { return levelTo(biquad(weave(rec.wind, 12, R, 2.6), 'hp', 70, .6, 0, true), .15); },
  whistle(R, rec) { const z = weave(rec.wind, 8, R, 2), x = biquad(z, 'bp', 640, 3.5, 0, true); mix(x, biquad(z, 'bp', 980, 5, 0, true), 1.2); return levelTo(x, .15); },
  // Falling snow has almost no sound of its own. What is left is a hush, with flakes patting softly on the helmet.
  flakes(R, rec) { const n = 8 * SR, x = levelTo(biquad(biquad(weave(rec.wind, 8, R, 2), 'hp', 350, .6, 0, true), 'lp', 1500, .6, 0, true), .10), p = new Float32Array(n);
    for (let k = 0; k < 360; k++) { const o = Math.floor(R() * n), m = Math.floor((.012 + R() * .03) * SR), a = .15 + R() ** 2; let l = 0; for (let i = 0; i < m; i++) { l += (R() * 2 - 1 - l) * .09; p[(o + i) % n] += l * a * Math.sin(Math.PI * i / m) ** 2; } } mix(x, levelTo(biquad(biquad(p, 'lp', 620, .6, 0, true), 'lp', 900, .6, 0, true), .035)); return x; },
  // Rain in a forest, a recording, with drops that knock on the helmet
  rain(R, rec) { const n = 9 * SR, x = levelTo(weave(rec.rain, 9, R, 2.4), .13), p = new Float32Array(x.length);
    for (let k = 0; k < 520; k++) { const o = Math.floor(R() * x.length), m = Math.floor((.004 + R() * .008) * SR), a = .1 + R() ** 3; let l = 0; for (let i = 0; i < m; i++) { l += (R() * 2 - 1 - l) * .22; p[(o + i) % x.length] += l * a * Math.exp(-i / m * 4); } } mix(x, levelTo(biquad(biquad(p, 'lp', 1500, .6, 0, true), 'hp', 180, .6, 0, true), .035)); return x; },
};
// slow, uneven swelling that still closes into a loop
function swell(x, R, depth, fast) { const w = []; for (let k = 0; k < 6; k++) w.push([1 + Math.floor(R() * fast), R() * 6]); for (let i = 0; i < x.length; i++) { let m = 1; for (const [f, p] of w) m += depth * .5 * Math.sin(TAU * f * i / x.length + p); x[i] *= Math.max(.2, m); } return x; }

/* ---------- 4. Impacts ---------- */
const recAt = (rec, name, i) => rec[name]?.[i % rec[name].length];
// a recording played slower, so lower and longer
const slow = (d, q) => { if (!d) return []; const n = Math.floor((d.length - 1) / q), x = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i * q, k = Math.floor(p), f = p - k; x[i] = d[k] * (1 - f) + d[k + 1] * f; } return x; };
/* A bike comes down on two soft tyres and rattles: one wheel, then the other, both short and dull, and over them the chain slapping its
   stay a few times and the small parts shaking. Shaped after a recording of a mountain bike dropped on a trail: most of it between 500 Hz
   and 4 kHz, 10 dB down after a twentieth of a second, the rattle gone after a third. */
function bikeDown(R, rec, i, hard) {
  const x = secs(.75), gap = .035 + R() * .04, [c1, c2, lat] = rec.rattle || [], tyre = (g, at) => { const d = slow(rec.land?.[(i + (at > 0 ? 1 : 0)) % 2], 1.15 + R() * .15); for (let k = 0; k < d.length; k++) d[k] *= Math.exp(-k / SR / .05); mix(x, biquad(biquad(d, 'hp', 110, .7), 'lp', 1500, .6), g, at); mix(x, puff(.12, 'bp', 700, .7, .002, .016, R), g * .5, at); };
  tyre(1, 0); tyre(.65, gap); mix(x, swash(rec.snow, .3, .005, .05, 'bp', 1500, .4, R), 1.1, .004);
  // each slap: a dry tap and a pinch of chain, too short to ring
  let t = .014, g = .62 * hard; for (let k = 0; k < 9; k++) { const c = R() < .5 ? c1 : c2, d = c ? slow(c.subarray(Math.round((.02 + R() * .12) * SR)), .5 + R() * .3) : []; for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, i / 40) * Math.exp(-i / SR / .010);
    mix(x, biquad(d, 'lp', 5200, .6), g * .38, t); mix(x, biquad(slow(lat, .7 + R() * .6), 'bp', 2100, .4), g * (.8 + R() * .7), t + R() * .006); t += .008 + R() * R() * .055; g *= .68 + R() * .14; }
  return x;
}
const HITS = {
  landSoft: { n: 3, level: .62, make(R, rec, i) { const x = secs(.95); mix(x, slow(rec.land?.[i % 2], .8), 1.1); mix(x, puff(.4, 'bp', 340, .6, .008, .06, R), .8); mix(x, swash(rec.snow, .9, .02, .2, 'lp', 2400, .6, R), 1.7, .01); mix(x, recAt(rec, 'step', i) || [], .5, .02); return x; } },
  landHard: { n: 3, level: .66, make(R, rec, i) { const x = secs(.9), lat = rec.rattle?.[2]; mix(x, slow(rec.land?.[i % 2], .86 + R() * .1), 1.3); mix(x, puff(.3, 'bp', 520, .6, .003, .04, R), 1.1); mix(x, swash(rec.snow, .6, .008, .12, 'hp', 260, .6, R), 1.3, .01);
    mix(x, modal(.25, [[186, .30, .03], [334, .24, .024], [612, .14, .018]], R, .08), .7); // the running boards and the hood, well damped
    mix(x, biquad(slow(lat, .62), 'lp', 2600, .6), .30, .012); mix(x, biquad(slow(lat, .7), 'lp', 2200, .6), .14, .10 + R() * .03); // springs and links take the load, then settle
    return x; } },
  bottomOut: { n: 3, level: .42, make(R, rec) { const x = secs(.6), lat = rec.rattle?.[2]; mix(x, modal(.3, [[242, .4, .035], [431, .34, .03], [806, .18, .02]], R, .07), .8); mix(x, puff(.12, 'bp', 900, .6, .001, .016, R), 1); mix(x, biquad(slow(lat, .5), 'lp', 2400, .6), .5); mix(x, biquad(slow(lat, .56), 'lp', 2000, .6), .2, .08 + R() * .02); return x; } },
  skiSlap: { n: 4, level: .6, make(R, rec) { const x = secs(.4); mix(x, modal(.2, [[310, .5, .018], [720, .35, .013], [1480, .18, .009]], R, .09), .9); mix(x, swash(rec.skate, .35, .004, .07, 'hp', 400, .6, R), 1.3); mix(x, puff(.08, 'hp', 2500, .7, .0008, .008, R), .9); mix(x, thump(.12, 210, 110, .02, .025), .15); return x; } },
  treeHit: { n: 3, level: 1, make(R, rec, i) { const x = secs(1.9); mix(x, thump(.4, 210, 70, .03, .08), .7); mix(x, modal(.4, [[196, .6, .07], [402, .7, .05], [748, .35, .03], [1370, .2, .02]], R, .08), 1); mix(x, puff(.1, 'bp', 1800, .6, .001, .014, R), 1.8);
    const t = recAt(rec, 'twig', i), t2 = recAt(rec, 'twig', i + 1); if (t) { mix(x, t, .75, .03); mix(x, t2, .5, .16 + R() * .1); }
    mix(x, swash(rec.paper, .9, .05, .2, 'hp', 1500, .6, R), .7, .04); // needles, then the snow comes off the tree
    for (let k = 0; k < 3; k++) mix(x, swash(rec.snow, .6, .03, .12, 'lp', 900 + R() * 300, .6, R), 1.4 - k * .3, .42 + k * .2 + R() * .08); return drive(x, 1.5); } },
  sledHit: { n: 3, level: .95, make(R) { const x = secs(1); mix(x, thump(.3, 240, 90, .025, .06), .6); mix(x, modal(.5, [[263, .5, .05], [522, .45, .04], [838, .35, .035], [1490, .25, .025]], R, .1), 1); // hood
    mix(x, modal(.9, [[702, .22, .20], [1187, .18, .22], [1963, .12, .16], [3120, .07, .10]], R, .08), .6); for (let k = 0; k < 4; k++) mix(x, puff(.05, 'bp', 2200 + R() * 2400, 1, .0008, .007, R), .9 * R(), .02 + R() * .13); return drive(x, 1.6); } },
  snowHit: { n: 3, level: .75, make(R, rec, i) { const x = secs(.8); mix(x, swash(rec.snow, .75, .008, .16, 'hp', 120, .6, R), 2.4); mix(x, thump(.2, 130, 70, .03, .05), .55); const s = recAt(rec, 'step', i); if (s) mix(x, s, .7); return drive(x, 1.2); } },
  crust: { n: 4, level: .6, make(R, rec, i) { const x = secs(.9), a = recAt(rec, 'step', i), b = recAt(rec, 'ice', i); if (a) mix(x, a, 1); if (b) mix(x, biquad(b.slice(0, Math.round(.55 * SR)), 'hp', 350, .7), .55, .03); mix(x, swash(rec.snow, .4, .005, .08, 'hp', 500, .6, R), .8); return x; } },
  slab: { n: 2, level: .95, make(R, rec) { const x = secs(2.8); mix(x, puff(.12, 'bp', 1500, .6, .0008, .015, R), 1.6); mix(x, thump(.9, 92, 34, .10, .22), 1.2, .01); mix(x, puff(1, 'lp', 260, .6, .02, .22, R), 2, .01); mix(x, swash(rec.snow, 2.6, .4, .6, 'lp', 2600, .5, R), 2.2, .12); return drive(x, 1.4); } },
  shed: { n: 3, level: .55, make(R, rec) { const x = secs(1.5); mix(x, swash(rec.paper, .6, .1, .15, 'hp', 1400, .6, R), .5); for (let k = 0; k < 4; k++) mix(x, swash(rec.snow, .55, .03, .08 + R() * .06, 'lp', 1000 + R() * 700, .6, R), .9 + R() * .7, .1 + k * .17 + R() * .08); return drive(x, 1.2); } },
  blast: { n: 2, level: 1, make(R, rec) { const x = secs(4.2); mix(x, puff(.2, 'hp', 900, .6, .0004, .018, R), 2.2); mix(x, thump(1.4, 130, 27, .12, .32), 1.7); mix(x, thump(.5, 240, 70, .05, .09), .9); mix(x, puff(1.6, 'lp', 900, .5, .004, .24, R), 3.4); mix(x, puff(.8, 'bp', 620, .6, .003, .13, R), 2.4); mix(x, puff(2.2, 'lp', 260, .6, .05, .6, R), 2.2); drive(x, 2.2);
    const dry = biquad(x.slice(0, Math.round(1.4 * SR)), 'lp', 520, .6); for (const [t, g] of [[.62, .28], [1.05, .20], [1.7, .13], [2.5, .07]]) mix(x, dry, g, t + R() * .05); // the valley answers
    mix(x, swash(rec.snow, 2.6, .7, .5, 'bp', 1200, .4, R), .8, .8); return x; } },
  pop: { n: 4, level: .55, make(R) { const x = secs(.22); mix(x, thump(.15, 330 + R() * 160, 120, .012, .022), 1); mix(x, puff(.12, 'bp', 900 + R() * 700, .8, .0006, .014, R), 1.5); return drive(x, 2); } },
  starter: { n: 1, level: .85, make: (R, rec) => rec.start?.[0] ? biquad(rec.start[0].slice(), 'hp', 60, .7) : secs(.1) },
  bikeLand: { n: 5, level: .34, make: (R, rec, i) => bikeDown(R, rec, i, .75) },
  bikeDrop: { n: 4, level: .50, make: (R, rec, i) => bikeDown(R, rec, i, 1.15) },
};

/* ---------- 5. Rider ---------- */
// One recorded voice, taken into the helmet. [recording, pitch] per take
const VOICES = {
  hup: { level: .5, takes: [[5, 1.14], [4, 1.05]] }, hnf: { level: .55, takes: [[4, .94], [5, 1]] }, ugh: { level: .7, takes: [[5, .9], [3, .92]] }, oof: { level: .8, takes: [[2, .95], [2, 1.02]] },
  argh: { level: .85, takes: [[1, .97], [3, 1]] }, whoa: { level: .7, takes: [[6, .92], [7, .9], [8, .95]] }, woohoo: { level: .75, takes: [[9, .84]] },
};
function helmet(d, pitch) {
  const x = new Float32Array(Math.floor(d.length / pitch) + Math.round(.05 * SR)); for (let i = 0; i < x.length; i++) { const p = i * pitch, k = Math.floor(p); x[i] = (d[k] || 0) * (1 - p + k) + (d[k + 1] || 0) * (p - k); }
  let y = biquad(biquad(biquad(x, 'hp', 130, .7), 'peak', 480, 1.2, 3), 'lp', 5200, .6); const c = y.slice(); mix(y, c, .22, .0011); return fadeOut(peakTo(y, .8), .05);
}

/* ---------- 6. Race cues ---------- */
const bell = (dur, f, dec, R, g = 1) => { const x = secs(dur); for (const [m, a, d] of [[1, 1, 1], [2.005, .45, .6], [3.01, .22, .4], [5.4, .10, .18]]) for (let i = 0; i < x.length; i++) x[i] += Math.sin(TAU * f * m * i / SR) * a * g * Math.exp(-i / SR / (dec * d)) * Math.min(1, i / 60); return x; };
const CUES = {
  count: { n: 1, level: .4, make: R => bell(.35, 587, .09, R) },
  go: { n: 1, level: .5, make: R => mix(mix(secs(.9), bell(.9, 1175, .26, R), .8), bell(.9, 880, .22, R), .5) },
  gate: { n: 1, level: .35, make: R => mix(mix(secs(.6), bell(.5, 880, .12, R)), bell(.5, 1319, .14, R), .8, .07) },
  lap: { n: 1, level: .45, make: R => [587, 880, 1175].reduce((x, f, i) => mix(x, bell(.9, f, .2, R), .75, i * .095), secs(1.2)) },
  best: { n: 1, level: .5, make: R => [587, 740, 880, 1175, 1480].reduce((x, f, i) => mix(x, bell(1.1, f, .28, R), .65, i * .085), secs(1.6)) },
  tap: { n: 1, level: .3, make: R => mix(secs(.08), modal(.07, [[1250, .6, .010], [2300, .3, .006]], R, 0)) },
};

/* ---------- 7. Player ---------- */
const TAKES = { snow: 2, paper: 3, skate: 3, wind: 1, step: 5, ice: 2, start: 1, twig: 2, breath: 2, rider: 9, land: 2, rattle: 3, rain: 1 };
/* Everything that has to be drawn once, as [name, how]. Pure arithmetic on the recordings, so a background thread can do it. */
const TV = [4, 11, 25], ALL = 'all';
function recipes(what, rec) {
  const L = [], eng = id => ENGINES[id].points.forEach((r, i) => [0, 1].forEach(load => L.push([`bank/${id}/${i}/${load}`, () => engineLoop(ENGINES[id], r, load, 11 + load * 50)])));
  for (const id of what) if (id !== ALL) eng(id); if (!what.includes(ALL)) return L;
  TV.forEach((v, i) => L.push([`track/${i}`, () => trackLoop(v, 5)]));
  Object.entries(SNOW).forEach(([k, f], i) => L.push([`loop/${k}`, () => f(rng(100 + i), rec)]));
  for (const set of [HITS, CUES]) Object.entries(set).forEach(([k, h], j) => { for (let i = 0; i < h.n; i++) L.push([`hit/${k}/${i}`, () => fadeOut(peakTo(h.make(rng(300 + j * 17 + i * 101), rec, i), .9))]); });
  Object.entries(VOICES).forEach(([k, h]) => h.takes.forEach(([n, p], i) => { const d = rec.rider?.[n - 1]; if (d) L.push([`hit/${k}/${i}`, () => helmet(d, p)]); }));
  (rec.breath || []).forEach((d, i) => L.push([`hit/breath/${i}`, () => fadeOut(peakTo(biquad(d.slice(), 'lp', 3600, .7), .8))]));
  return L;
}
// the same file again, running as the background thread
if (typeof document === 'undefined' && typeof root.importScripts === 'function') root.onmessage = e => { for (const [k, f] of recipes(e.data.what, e.data.rec)) { const x = f(); root.postMessage([k, x], [x.buffer]); } root.postMessage(null); };

async function create({ base = 'samples/', context, onProgress = () => {}, engines = ['twin'], worker = '' } = {}) {
  const C = context || new (root.AudioContext || root.webkitAudioContext)({ latencyHint: 'interactive' });
  const rec = {}, bufs = {}, loops = {}, banks = {};
  await Promise.all(Object.entries(TAKES).map(async ([k, n]) => { rec[k] = []; for (let i = 0; i < n; i++) try { const r = await fetch(`${base}${k}-${i + 1}.mp3`); if (!r.ok) continue; const b = await C.decodeAudioData(await r.arrayBuffer()), d = b.getChannelData(0); const x = b.sampleRate === SR ? d : resample(d, b.sampleRate); for (let j = 0; j < 220; j++) x[j] *= j / 220; rec[k][i] = fadeOut(x, k === 'step' || k === 'ice' ? .12 : .01); } catch { /* the drawn parts carry the sound alone */ } }));
  const toBuf = x => { const b = C.createBuffer(1, x.length, SR); b.copyToChannel(x, 0); return b; };
  function put(key, x) {
    const [kind, a, i, load] = key.split('/'), b = toBuf(x);
    if (kind === 'bank') ((banks[a] ||= [])[i] ||= {})[load] = b; else if (kind === 'track') (banks.track ||= [])[a] = b; else if (kind === 'loop') loops[a] = b; else (bufs[a] ||= [])[i] = b;
  }
  /* Drawing takes a second or two. It runs in a background thread, so a ride goes on undisturbed. Where that is not allowed,
     the rest is done here in slices of about 14 ms. */
  async function draw(what) {
    const L = recipes(what, rec), done = new Set(), tell = () => onProgress(done.size / L.length);
    if (worker && typeof Worker !== 'undefined') try {
      const q = await fetch(worker); if (!q.ok) throw new Error(worker);
      const url = URL.createObjectURL(new Blob([await q.text()], { type: 'text/javascript' })), w = new Worker(url);
      try { await new Promise((ok, no) => {
        let t; const wait = () => { clearTimeout(t); t = setTimeout(() => no(new Error('no answer')), 10000); }; wait();
        w.onerror = e => { clearTimeout(t); e.preventDefault?.(); no(new Error('worker')); };
        w.onmessage = e => { if (!e.data) { clearTimeout(t); return ok(); } wait(); put(...e.data); done.add(e.data[0]); tell(); };
        w.postMessage({ what, rec });
      }); } finally { w.terminate(); URL.revokeObjectURL(url); }
    } catch (e) { console.info('sounds are drawn on the main thread', e.message); }
    let t = performance.now(); for (const [k, f] of L) { if (done.has(k)) continue; put(k, f()); done.add(k); if (performance.now() - t > 14) { tell(); await new Promise(r => setTimeout(r)); t = performance.now(); } }
  }
  const drawing = {}, need = id => drawing[id] ||= draw([id]), first = draw([...engines, ALL]);
  for (const id of engines) drawing[id] = first;
  await first;

  const LEVEL = { breath: .35 }; for (const s of [HITS, CUES, VOICES]) for (const k in s) LEVEL[k] = s[k].level;
  const master = C.createGain(), lim = C.createDynamicsCompressor(), bus = {};
  master.gain.value = .9; lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .16; master.connect(lim).connect(C.destination);
  const duck = C.createGain(); duck.connect(master); // the machine steps back for a moment under a big hit
  for (const k of ['engine', 'track', 'snow', 'wind', 'hits', 'rider', 'cues']) { bus[k] = C.createGain(); bus[k].connect(k === 'engine' || k === 'track' || k === 'snow' ? duck : master); }
  const MIX = { engine: .50, track: .34, snow: .62, wind: .6, hits: 1.25, rider: .95, cues: .8 }; // the balance between the groups
  const volume = (k, v = 1) => bus[k].gain.setTargetAtTime(MIX[k] * v, C.currentTime, .03); for (const k in MIX) bus[k].gain.value = MIX[k];
  const busOf = k => k in VOICES || k === 'breath' ? bus.rider : k in CUES ? bus.cues : k === 'pop' || k === 'starter' ? bus.engine : bus.hits;
  const lastOf = {};
  function play(name, g = 1, { rate = 1, pan = 0, delay = 0, variant } = {}) {
    const set = bufs[name]; if (!set?.length) return null;
    let i = variant ?? Math.floor(Math.random() * set.length); if (variant == null && set.length > 1 && i === lastOf[name]) i = (i + 1) % set.length; lastOf[name] = i;
    const t = C.currentTime + delay, s = C.createBufferSource(), a = C.createGain(); s.buffer = set[i]; s.playbackRate.value = rate * (name in CUES ? 1 : 1 + (Math.random() - .5) * .08); a.gain.value = clamp(g, 0, 1.5) * LEVEL[name];
    if (pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = pan; s.connect(a).connect(p).connect(busOf(name)); } else s.connect(a).connect(busOf(name));
    if (name in HITS && LEVEL[name] > .85 && g > .5) { duck.gain.setTargetAtTime(.45, t, .006); duck.gain.setTargetAtTime(1, t + .12, .16); }
    s.start(t); return { stop() { a.gain.setTargetAtTime(0, C.currentTime, .02); s.stop(C.currentTime + .12); }, length: set[i].duration, variant: i };
  }
  const loop = (buffer, out, t) => { const s = C.createBufferSource(), g = C.createGain(); s.buffer = buffer; s.loop = true; g.gain.value = 0; s.connect(g).connect(out); s.start(t); return { s, g }; };
  // Loops of the same machine recorded at different speeds. All hold the same number of turns and start together, so they stay in step
  // while the pitch moves, and two neighbours can be blended without a hollow, phasing sound.
  function bank(points, buffers, out) {
    const t0 = C.currentTime + .03, L = buffers.map((b, i) => Object.assign(loop(b, out, t0), { at: points[i] }));
    return { L, set(x, level, t, k) { let i = 0; while (i < points.length - 2 && x > points[i + 1]) i++; const q = clamp((x - points[i]) / (points[i + 1] - points[i]), 0, 1); L.forEach((l, j) => { l.s.playbackRate.setTargetAtTime(Math.max(.05, x / l.at), t, k); l.g.gain.setTargetAtTime(level * (j === i ? 1 - q : j === i + 1 ? q : 0), t, .03); }); }, stop() { for (const l of L) l.s.stop(); } };
  }
  function sled({ engine = 'twin', to = bus, mine = to === bus } = {}) {
    const bus = to; // somebody else's machine is given gains of its own, and no voice
    let E, on = false, rpm = 0, load = 0, cut = 0, thrWas = 0, popT = 0, breathT = mine ? 3 : 1e9, hush = 0, clock = 0, on0, off0, flare = 0, bump = 0;
    const eOut = C.createGain(), eLp = C.createBiquadFilter(), tOut = C.createGain(), tLp = C.createBiquadFilter(), now = C.currentTime + .03; eLp.type = tLp.type = 'lowpass'; eLp.frequency.value = 1500; eLp.Q.value = .5; tLp.frequency.value = 2500; eOut.gain.value = 0; eOut.connect(eLp).connect(bus.engine); tOut.connect(tLp).connect(bus.track);
    const sLp = C.createBiquadFilter(); sLp.type = 'lowpass'; sLp.Q.value = .4; sLp.frequency.value = 2000; sLp.connect(bus.snow);
    const trk = bank(TV, banks.track, tOut), sn = {}; for (const k of ['hard', 'powder', 'ice', 'wet', 'spray']) sn[k] = loop(loops[k], sLp, now);
    const wLp = C.createBiquadFilter(); wLp.type = 'lowpass'; wLp.frequency.value = 400; wLp.connect(bus.wind); const wd = { wind: loop(loops.wind, wLp, now), whistle: loop(loops.whistle, bus.wind, now), flakes: loop(loops.flakes, bus.wind, now), rain: loop(loops.rain, bus.wind, now) };
    function use(id) { on0?.stop(); off0?.stop(); E = ENGINES[id]; const B = banks[id]; on0 = bank(E.points, B.map(b => b[1]), eOut); off0 = bank(E.points, B.map(b => b[0]), eOut); }
    use(engine); let want = engine, gone = false;
    const api = {
      get rpm() { return on ? rpm : 0; }, get load() { return load; }, get peak() { return E.cut; }, get running() { return on; },
      async engine(id) { want = id; await need(id); if (want === id && !gone) use(id); },
      start(now) { if (on) return; if (now) { on = true; rpm = now === true ? E.idle : now; return; } play('starter', 1); setTimeout(() => { on = true; rpm = Math.min(3900, E.engage * 1.3); }, 1950); },
      stop() { on = false; },
      shout(name, g = 1, opt) { hush = .9; breathT = 2.5; return play(name, g, opt); },
      update(s, dt) {
        const t = C.currentTime, { thr = 0, v = 0, ground = 1, slip = 0, brake = 0, turn = 0, depth = 0, hold = 1, ice = 0, wet = 0, wind = 0, snowfall = 0, rain = 0 } = s, av = Math.abs(v), r = clamp(av / 27, 0, 1); clock += dt; bump += ((Math.random() * 2 - 1) * 3 - bump) * Math.min(1, dt * 5) * r; const B = clamp(bump * 1.6, -1, 1); // the ground is never quite even
        /* The drive belt. It lets go at idle, bites near `engage`, and at full gas holds the engine at its best speed while the sled catches up:
           the note jumps up and stays, and only the track keeps climbing. Off the gas the belt lets the engine fall with the sled. */
        let want = E.idle * (1 + .03 * Math.sin(clock * 5.1) + .02 * Math.sin(clock * 13.7)); if (flare > 0) { flare -= dt; want = E.idle * 1.9; }
        if (thr > .04) want = lerp(E.engage * .82, E.peak * lerp(.87, 1, r), Math.pow(thr, .6)) * (1 + bump * .022); else if (av > 3.5) want = Math.max(want, lerp(E.engage * .62, E.engage * 1.12, r));
        if (ground < .4 && thr > .15) want = E.cut * 1.04; // nothing to push against
        if (s.rev) { want = s.rev; rpm += (want - rpm) * Math.min(1, dt * 26); } else rpm += (want - rpm) * Math.min(1, dt * (want > rpm ? (ground < .4 ? 11 : 6.5) : 2.6)); if (rpm > E.cut) { rpm = E.cut * .985; cut = .045; } cut -= dt;
        const pull = cut > 0 ? .1 : thr * (s.shift ? .15 : 1) * (ground < .4 ? .55 : 1); load += (pull - load) * Math.min(1, dt * 14);
        if (mine && thrWas > .5 && thr < .15 && rpm > 5200) popT = .9; if (popT > 0) { popT -= dt; if (Math.random() < dt * 7) play('pop', (.25 + Math.random() * .6) * (rpm / 8000)); } thrWas += (thr - thrWas) * Math.min(1, dt * 12);
        const lv = on ? lerp(.42, 1, smooth(1000, 7500, rpm)) * lerp(.62, 1, load) * (1 + B * .10) : 0; eOut.gain.setTargetAtTime(lv, t, on ? .09 : .18);
        on0.set(rpm, Math.sqrt(load), t, .025); off0.set(rpm, Math.sqrt(1 - load), t, .025); eLp.frequency.setTargetAtTime(1100 + load * 5200 + rpm * .25, t, .05);
        const spin = clamp(av + slip * 5, 0, 34), deep = smooth(.03, .30, depth); trk.set(Math.max(1.2, spin), (s.board ? 0 : .75) * smooth(.6, 14, spin) * lerp(1, .75, ground) * (1 - B * .16), t, .04); tLp.frequency.setTargetAtTime(lerp(3400, 900, deep * ground) * (ground < .4 ? 1.3 : 1), t, .08);
        sLp.frequency.setTargetAtTime(1300 + 9000 * r * r + 3500 * r, t, .08); const G = ground * Math.pow(r, .8) * (1 + B * .22), soft = 1 - hold, rate = .78 + r * .3, S = (k, g, q = rate) => { sn[k].g.gain.setTargetAtTime(g, t, .06); sn[k].s.playbackRate.setTargetAtTime(q, t, .1); };
        S('hard', G * hold * (1 - ice) * .85); S('powder', G * soft * (1 - wet * .75) * (1 - ice) * 1.15, .8 + r * .35); S('ice', G * ice * .6, .8 + r * .35); S('wet', G * wet * Math.max(.35, soft) * (1 - ice) * 1.0);
        S('spray', ground * clamp(slip * .55 + Math.abs(turn) * r * .8 + brake * r * .9, 0, 1.1) * lerp(.55, .8, soft) * (1 - wet * .4), .85 + r * .3);
        const air = clamp((wind + av * .5) / 24, 0, 1.2), gust = .75 + .25 * Math.sin(clock * .9) * Math.sin(clock * .37 + 1); wd.wind.g.gain.setTargetAtTime(air * air * .95 * gust, t, .25); wLp.frequency.setTargetAtTime(260 + air * 900, t, .2);
        wd.whistle.g.gain.setTargetAtTime(smooth(10, 22, wind) * .12 * gust * gust, t, .4); wd.whistle.s.playbackRate.setTargetAtTime(.75 + gust * .35 + wind * .008, t, .5); wd.flakes.g.gain.setTargetAtTime(clamp(snowfall, 0, 1) * lerp(.55, .35, r), t, .4); wd.flakes.s.playbackRate.setTargetAtTime(.9 + r * .3, t, .3);
        hush -= dt; breathT -= dt; if (breathT < 0 && hush < 0) { breathT = 1.7 + Math.random() * 1.2 - r * .5; if (av < 9) play('breath', .55 * (1 - av / 12), { rate: .8 + Math.random() * .1 }); }
      },
      dispose() { gone = true; on0.stop(); off0.stop(); trk.stop(); for (const k in sn) sn[k].s.stop(); for (const k in wd) wd[k].s.stop(); eLp.disconnect(); tLp.disconnect(); sLp.disconnect(); wLp.disconnect(); },
    };
    return api;
  }
  /* The e-bike: chain and cranks, the ticking hub and the whine of a small motor, all from recordings, over the same snow and wind.
     Its recordings are fetched the first time somebody gets on the bike. */
  let bikeRec; const seal = (x, s) => { const m = Math.round(s * SR), n = x.length - m, y = x.slice(0, n); for (let i = 0; i < m; i++) { const q = i / m; y[i] = x[i] * Math.sqrt(q) + x[n + i] * Math.sqrt(1 - q); } return y; }; // end faded into start
  const bikeLoops = () => bikeRec ||= Promise.all([4, 2, 3].map(async i => { const r = await fetch(`${base}bike-${i}.mp3`); if (!r.ok) throw new Error('bike-' + i); const b = await C.decodeAudioData(await r.arrayBuffer()), d = b.getChannelData(0), x = (b.sampleRate === SR ? d.slice() : resample(d, b.sampleRate)).slice(2400, -1200); return toBuf(levelTo(seal(x, i === 2 ? .25 : .5), .15)); }));
  function bike({ to = bus, mine = to === bus } = {}) {
    const bus = to;
    let gone = false, parts = null, hush = 0, breathT = mine ? 2 : 1e9, clock = 0, bump = 0; const now = C.currentTime + .03, sLp = C.createBiquadFilter(), wLp = C.createBiquadFilter(), mLp = C.createBiquadFilter();
    for (const f of [sLp, wLp, mLp]) { f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = 2000; } sLp.connect(bus.snow); wLp.connect(bus.wind); mLp.connect(bus.engine);
    const sn = {}; for (const k of ['hard', 'powder', 'ice', 'wet', 'spray']) sn[k] = loop(loops[k], sLp, now); const wd = { wind: loop(loops.wind, wLp, now), flakes: loop(loops.flakes, bus.wind, now), rain: loop(loops.rain, bus.wind, now) };
    bikeLoops().then(([chain, hub, motor]) => { if (!gone) { const t = C.currentTime + .03; parts = { chain: loop(chain, bus.engine, t), hub: loop(hub, bus.engine, t), motor: loop(motor, mLp, t) }; } }).catch(e => { bikeRec = null; console.info('bike sounds', e.message); });
    return {
      get rpm() { return 0; }, get load() { return 0; }, get running() { return true; }, get parts() { return parts; }, engine() {}, start() {}, stop() {},
      shout(name, g = 1, opt) { hush = .9; breathT = 2.5; return play(name, g, opt); },
      update(s, dt) {
        const t = C.currentTime, { v = 0, ground = 1, slip = 0, brake = 0, turn = 0, depth = 0, hold = 1, ice = 0, wet = 0, wind = 0, snowfall = 0, rain = 0, cad = 0, watt = 0, pedal = 0 } = s, av = Math.abs(v), r = clamp(av / 14, 0, 1); clock += dt; bump += ((Math.random() * 2 - 1) * 3 - bump) * Math.min(1, dt * 6) * r;
        const set = (p, g, q, k = .05) => { p.g.gain.setTargetAtTime(Math.max(0, g), t, k); if (q) p.s.playbackRate.setTargetAtTime(clamp(q, .3, 2.6), t, .06); };
        if (parts) { const turnS = smooth(1, 6, cad), w = clamp(watt / 720, 0, 1);
          set(parts.chain, pedal ? turnS * (.075 + .035 * w) : 0, .75 + cad / 9 * .3); set(parts.hub, pedal ? 0 : smooth(.8, 5, av) * .55, av / 6, .03); set(parts.motor, turnS * (.02 + .13 * Math.sqrt(clamp(watt / 1800, 0, 1))) * (pedal ? 1 : 0), .55 + cad / 9 * .42 + bump * .004, .07); mLp.frequency.setTargetAtTime(1400 + 4200 * w, t, .08); }
        const G = ground * Math.pow(r, .8) * (1 + clamp(bump * 1.6, -1, 1) * .25), soft = 1 - hold, S = (k, g, q = .95 + r * .35) => set(sn[k], g, q, .06); sLp.frequency.setTargetAtTime(1700 + 5200 * r + smooth(.02, .2, depth) * -500, t, .08);
        S('hard', G * hold * (1 - ice) * .55); S('powder', G * soft * (1 - wet * .75) * (1 - ice) * .85); S('ice', G * ice * .4); S('wet', G * wet * Math.max(.35, soft) * (1 - ice) * .7); S('spray', ground * clamp(slip * .4 + Math.abs(turn) * r * .30 + brake * r * .8, 0, 1) * .6);
        const air = clamp((wind + av * .75) / 24, 0, 1.2), gust = .75 + .25 * Math.sin(clock * .9) * Math.sin(clock * .37 + 1); set(wd.wind, air * air * .95 * gust, 0, .25); wLp.frequency.setTargetAtTime(260 + air * 900, t, .2); set(wd.flakes, clamp(snowfall, 0, 1) * lerp(.55, .35, r), 0, .4); set(wd.rain, rain > .01 ? .25 + clamp(rain, 0, 1) * 1.05 : 0, .92 + rain * .16, .5);
        hush -= dt; breathT -= dt; if (breathT < 0 && hush < 0) { breathT = 1.5 + Math.random() - (pedal ? .4 : 0); if (av < 9 || pedal) play('breath', .6 * (1 - av / 22), { rate: .85 + Math.random() * .1 }); }
      },
      dispose() { gone = true; for (const o of [sn, wd, parts || {}]) for (const k in o) o[k].s.stop(); for (const f of [sLp, wLp, mLp]) f.disconnect(); },
    };
  }
  return { C, bus, MIX, volume, master, play, sled, bike, bufs, loops, banks, loop, engine: need };
}
function resample(d, from) { const n = Math.floor(d.length * SR / from), x = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i * from / SR, k = Math.floor(p), f = p - k; x[i] = d[k] * (1 - f) + (d[k + 1] || 0) * f; } return x; }
root.PowderSound = { create, recipes, ENGINES, HITS, VOICES, CUES, SNOW };
})(typeof self !== 'undefined' ? self : globalThis);
