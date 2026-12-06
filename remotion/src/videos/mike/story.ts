// Timeline of "Mike the Headless Chicken" (Turkish narration, shorts/mike/voice/words.json, 77.8 s of voice).
// Shots are cut on word onsets (frame = seconds x 30, 0-3 f early); camera grammar from the bridge study:
// slow continuous push-ins, symmetric smootherstep glides, big reframes are cuts, impacts are 7-frame kicks.
import { FARM, STUMP, POST, POST_TOP, LAB, TABLE_TOP, TENT, STAGE, STAGE_TOP, MOTEL, STREET, PLINTH, PLINTH_TOP, ROAD_Z } from "./farm";

export const FPS = 30;
export const TOTAL = 2370;
export const D0 = 0; // ground level (build.ts helpers default to it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const S_TOP = 0.55; // stump top

// ---------------- story beats (seconds) ----------------
export const W = {
  kesti: 4.08, tavuk: 4.7, colorado: 6.34, lloyd1: 8.64, boyun: 11.62, lloyd2: 12.7, yuksek: 13.72, indirdi: 14.14, kayin: 14.76,
  horoz: 17.5, gaga: 18.76, tuy: 19.86, ot: 21.22, agiz: 22.22, ertesi: 23.94, hala: 25.52, neyse: 26.68, neyazik: 31.3, yuz: 31.8,
  tavugun: 33.26, balta: 36.14, beynin: 39.4, kalbi: 41.18, aclik: 42.36, araba: 43.54, kirmak: 44.52, motor: 45.28, sadece: 46.8,
  lloyd3: 48.64, dogrudan: 50.12, bilim: 52.66, life: 54.18, sonra: 55.68, sent: 57.4, mike1: 58.76, gece: 61.1, bogaz: 64.0,
  bugun: 67.58, dans: 70.78, kosu: 72.18, cok: 73.68, mike2: 74.46, kosturarak: 76.84,
};
const F = (s: number) => Math.round(s * FPS) - 2;

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
const cuts = [0, F(W.kesti), F(W.colorado), F(W.lloyd1), F(W.lloyd2), F(W.horoz), F(W.ertesi), F(W.neyse), F(W.tavugun), F(W.kalbi),
  F(W.araba), F(W.lloyd3), F(W.bilim), F(W.life), F(W.sonra), F(W.mike1), F(W.gece), F(W.bogaz), F(W.bugun), F(W.mike2), TOTAL];
const LIGHT: Light[] = ["day", "day", "day", "day", "day", "day", "golden", "day", "day", "day", "day", "day", "day", "day", "day",
  "golden", "golden", "golden", "day", "day"];
export const SHOTS: ShotDef[] = LIGHT.map((light, i) => ({ id: i + 1, a: cuts[i], b: cuts[i + 1], light }));
// sun overrides (degrees from the shot's view axis): sunrise behind Mike on the post, low side light at the motel
SHOTS[6].sunAz = 8; SHOTS[6].sunEl = 6;
SHOTS[16].sunAz = -50; SHOTS[16].sunEl = 5;
SHOTS[17].sunAz = 125; SHOTS[17].sunEl = 14;
export const shotStart = (id: number) => SHOTS[id - 1].a;
/** crossfades (frames) at place/time changes; a white 4-frame flash on the chop */
export const XFADE: Record<number, number> = { 7: 10, 8: 8, 13: 8, 15: 8, 16: 10, 17: 10, 18: 10, 19: 12 };
export const FLASH_AT = F(W.kesti);
/** extra white pops: [frame, strength] (the LIFE camera flash) */
export const POPS: [number, number][] = [[F(W.life) + 18, 0.85], [F(W.life) + 36, 0.6]];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state ----------------
/** where Mike is and what he does in shot id at time t (world coordinates, card scale, facing) */
export type MikeState = { x: number; y: number; z: number; head: boolean; pose: "stand" | "walk" | "peck" | "preen" | "crow" | "flap" | "sit" | "statue"; phase: number; mirror?: boolean; s?: number } | null;
export const MIKE_S = 0.4;
/** Mike's yard walk (shot 10) */
export const walkX = (t: number) => -1.6 + 0.55 * (t - W.kalbi);
/** the truck: x along the road and headlight pop (shot 11) */
export const truckX = (t: number) => (t < W.motor ? 0 : 1.6 * (t - W.motor) ** 1.6);
export const truckPop = (t: number) => clamp01((t - (W.kirmak - 0.05)) / 0.5);
/** road trip (shot 16): truck runs +x past the motel desert */
export const tripX = (t: number) => MOTEL[0] - 40 + 7.5 * (t - W.mike1);
/** shot 20: Mike sprints along the street with the 5K runners */
export const mikeRunZ = (t: number) => -5 + 2.4 * (t - W.mike2);
/** axe: 0 raised high .. 1 struck */
export const axeK = (id: number, t: number) => {
  if (id === 1) return t < W.kesti - 0.2 ? 0.25 - 0.25 * smooth(t / 3.2) : 1;
  if (id === 5) return t < W.indirdi - 0.08 ? 0.3 - 0.3 * smooth((t - W.lloyd2) / 0.9) : 1;
  return 1;
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const at = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];

// stage marks (cast.ts uses the same ones)
export const LLOYD_AT: V3 = [-0.92, 0, 0.12];
export const MIL_HOME: V3 = [-7.6, 0, -8.4]; // farmhouse porch steps
export const FAMILY: V3[] = [[-0.66, 0, 2.45], [0.0, 0, 2.95], [0.66, 0, 2.45]]; // Lloyd, Clara, mother-in-law (deadpan stare)
export const YARD_MIKE: V3 = [0.75, 0, 0.7]; // where the headless Mike gets up (shot 6)
export const TRUCK_Z = ROAD_Z;
export const TRIP_Z = MOTEL[2] + 5;
export const STAGE_DROP: V3 = [STAGE[0] + 0.35, STAGE_TOP + 0.01, STAGE[2] + 0.2];
export const STATUE: V3 = [PLINTH[0], PLINTH_TOP, PLINTH[2]];

const M0: V3 = [STUMP[0], S_TOP, STUMP[2]];
const CAMS: Record<number, Key[]> = {
  // 1 hook: 3/4 wide of Lloyd raising the axe over Mike on the stump, then low CU on Mike (with head) as it comes down
  1: [
    { f: 0, s: (f) => dolly([1.9, 1.35, 4.6], [-0.35, 1.0, 0], pushK(f, 0, 0.0022), { fov: 40 }) },
    { f: 66, cut: true, s: (f) => dolly([0.55, 0.78, 1.55], at(M0, 0.05, 0.32, 0), pushK(f, 66, 0.003, 0.007, 30), { fov: 36, roll: -0.04 }) },
  ],
  // 2 the same CU, Mike headless, unbothered
  2: [{ f: shotStart(2), s: (f) => dolly([0.62, 0.82, 1.7], at(M0, 0.05, 0.3, 0), pushK(f, shotStart(2), 0.0022), { fov: 37, roll: 0.03 }) }],
  // 3 aerial: the little farm under the red mesas ("Fruita")
  3: [{ f: shotStart(3), s: (f) => zoom([9, 9.5, 21], [-1, 1.5, -18], 46, pushK(f, shotStart(3), 0.0025)) }],
  // 4 mother-in-law coming down from the porch with her pie; closer on "boynuna bayılıyordu"
  4: [
    { f: shotStart(4), s: (f) => dolly([-2.6, 1.5, 3.4], [-6.0, 1.15, -5.5], pushK(f, shotStart(4), 0.002), { fov: 42 }) },
    { f: F(W.boyun) - 8, dur: 26, s: (f) => dolly([-3.4, 1.55, 0.6], [-5.0, 1.45, -3.4], pushK(f, F(W.boyun) - 8, 0.002), { fov: 38, roll: 0.03 }) },
  ],
  // 5 low angle: Lloyd lifts the axe high; cut to the mother-in-law licking her lips on "kayınvalidesine"
  5: [
    { f: shotStart(5), s: (f) => dolly([1.5, 0.45, 4.3], [-0.42, 1.2, 0], pushK(f, shotStart(5), 0.002, 0.005, 30), { fov: 42, roll: 0.035 }) },
    { f: F(W.kayin), cut: true, s: (f) => dolly([-3.9, 1.55, -1.0], [-5.2, 1.5, -4.4], pushK(f, F(W.kayin), 0.003), { fov: 36 }) },
  ],
  // 6 action: low on the ground; closer for the preen; heroic up-angle for the crow
  6: [
    { f: shotStart(6), s: (f) => dolly([1.6, 0.42, 2.7], at(YARD_MIKE, -0.05, 0.3, 0), pushK(f, shotStart(6), 0.0025), { fov: 38 }) },
    { f: F(W.tuy), cut: true, s: (f) => dolly([0.2, 0.5, 2.0], at(YARD_MIKE, 0, 0.32, 0), pushK(f, F(W.tuy), 0.003), { fov: 36, roll: 0.03 }) },
    { f: F(W.ot), cut: true, s: (f) => dolly([1.85, 0.14, 2.45], at(YARD_MIKE, 0.05, 0.42, 0), pushK(f, F(W.ot), 0.002, 0.006, 30), { fov: 40, roll: -0.05 }) },
  ],
  // 7 golden sunrise: Mike on the fence post against the sun; closer on "hâlâ kafasızdı"
  7: [
    { f: shotStart(7), s: (f) => dolly([POST[0] + 1.6, 1.0, POST[2] - 4.4], [POST[0], POST_TOP + 0.4, POST[2]], pushK(f, shotStart(7), 0.002), { fov: 42 }) },
    { f: F(W.hala), cut: true, s: (f) => dolly([POST[0] + 0.55, POST_TOP + 0.2, POST[2] - 1.55], [POST[0], POST_TOP + 0.32, POST[2]], pushK(f, F(W.hala), 0.0025), { fov: 36, roll: 0.03 }) },
  ],
  // 8 deadpan: over Mike's shoulder at the family staring; reverse CU of the no-face, punch on "yüzünü"
  8: [
    { f: shotStart(8), s: (f) => dolly([0.4, 1.0, -2.7], [0.0, 1.35, 2.6], pushK(f, shotStart(8), 0.0018), { fov: 40 }) },
    { f: F(W.neyazik), cut: true, s: (f) => dolly([0.5, 0.88, 1.5], at(M0, 0.04, 0.3, 0), pushK(f, F(W.neyazik), 0.002, 0.009, 30), { fov: 36 }) },
  ],
  // 9 the brain card floating over the yard (Mike beside it)
  9: [{ f: shotStart(9), s: (f) => dolly([0.35, 1.05, 3.2], [0.1, 1.05, 0], pushK(f, shotStart(9), 0.0012), { fov: 40 }) }],
  // 10 Mike strolls the yard and pecks: tracking side view
  10: [{ f: shotStart(10), s: (f) => { const x = walkX(Math.min(T(f), W.aclik + 0.25)), k = pushK(f, F(W.aclik), 0.0025); return { pos: [x + 0.12 * k, 0.32 + 0.23 * k, 0.9 + 2.1 * k], look: [x - 0.03, 0.32, 0.9], fov: 38 }; } }],
  // 11 the truck: front 3/4 as the lights pop; wide as it drives off, wobbling
  11: [
    { f: shotStart(11), s: (f) => dolly([8.2, 2.4, TRUCK_Z + 8.4], [1.5, 1.0, TRUCK_Z], pushK(f, shotStart(11), 0.0022), { fov: 38 }) },
    { f: F(W.motor) + 6, cut: true, s: (f) => { const x = truckX(T(f)); return { pos: [x * 0.8 - 1.5, 2.3, TRUCK_Z + 12.5], look: [x + 0.8, 0.9, TRUCK_Z], fov: 44 }; } },
  ],
  // 12 Lloyd with the eyedropper; CU of the dropper at the neck on "doğrudan boynundan"
  12: [
    { f: shotStart(12), s: (f) => dolly([0.55, 1.25, 3.1], [-0.4, 1.1, 0], pushK(f, shotStart(12), 0.002), { fov: 40 }) },
    { f: F(W.dogrudan), cut: true, s: (f) => dolly([0.38, 1.0, 1.05], at(M0, 0.06, 0.42, 0), pushK(f, F(W.dogrudan), 0.0025), { fov: 36, roll: -0.03 }) },
  ],
  // 13 scientists round the lab table
  13: [{ f: shotStart(13), s: (f) => dolly(at(LAB, 0.3, 1.8, 3.1), at(LAB, 0, 1.32, -0.35), pushK(f, shotStart(13), 0.003), { fov: 40 }) }],
  // 14 the LIFE photographer (flash pops)
  14: [{ f: shotStart(14), s: (f) => dolly([0.0, 1.3, 4.3], [0.22, 0.98, 0], pushK(f, shotStart(14), 0.003), { fov: 40, roll: 0.03 }) }],
  // 15 the tent queue; CU of the coin on "yirmi beş sent"
  15: [
    { f: shotStart(15), s: (f) => dolly(at(TENT, 3.0, 1.9, 13), at(TENT, 1.2, 1.2, -4), pushK(f, shotStart(15), 0.002), { fov: 42 }) },
    { f: F(W.sent) - 4, cut: true, s: (f) => dolly(at(TENT, 2.75, 1.25, 1.5), at(TENT, 1.75, 1.15, -0.2), pushK(f, F(W.sent) - 4, 0.003), { fov: 36 }) },
  ],
  // 16 golden road trip across the desert
  16: [{ f: shotStart(16), s: (f) => { const x = tripX(T(f)); return { pos: [x - 5, 2.6, TRIP_Z + 13], look: [x + 1.5, 1.4, TRIP_Z - 4], fov: 42 }; } }],
  // 17 dusk motel and its neon star
  17: [{ f: shotStart(17), s: (f) => zoom(at(MOTEL, 27, 2.0, 22), at(MOTEL, 10, 4.4, -2), 46, pushK(f, shotStart(17), 0.0018)) }],
  // 18 the forgotten dropper on the empty stage
  18: [{ f: shotStart(18), s: (f) => dolly([STAGE_DROP[0] + 0.8, STAGE_TOP + 0.36, STAGE_DROP[2] + 1.35], [STAGE_DROP[0], STAGE_TOP + 0.14, STAGE_DROP[2]], pushK(f, shotStart(18), 0.0025), { fov: 36, roll: -0.03 }) }],
  // 19 present-day Fruita: festival street wide; chicken dancers; 5K runners; the statue on "çok yerinde"
  19: [
    { f: shotStart(19), s: (f) => dolly(at(STREET, 2.6, 3.2, 26), at(STREET, 0, 2.0, -4), pushK(f, shotStart(19), 0.0018), { fov: 44 }) },
    { f: F(W.dans), cut: true, s: (f) => dolly(at(STREET, 5.2, 1.5, 10.5), at(STREET, 7.5, 1.3, 5.8), pushK(f, F(W.dans), 0.0025), { fov: 40, roll: 0.03 }) },
    { f: F(W.kosu), cut: true, s: (f) => dolly(at(STREET, -1.6, 0.9, 9.5), at(STREET, 0.3, 1.0, 2.5), pushK(f, F(W.kosu), 0.002), { fov: 42 }) },
    { f: F(W.cok), cut: true, s: (f) => dolly(at(STATUE, 1.4, 0.15, 3.6), at(STATUE, 0, 0.5, 0), pushK(f, F(W.cok), 0.002, 0.007, 22), { fov: 36 }) },
  ],
  // 20 the callback: Mike running with the runners, then the crane out over the street
  20: [
    { f: shotStart(20), s: (f) => { const z = mikeRunZ(T(f)), k = pushK(f, shotStart(20), 0.002); return { pos: [STREET[0] + 0.9 + 3.4 * k, 0.5, z + 2.6 * k], look: [STREET[0] + 0.85, 0.42, z - 0.2], fov: 40 }; } },
    { f: F(W.kosturarak) - 10, cut: true, s: (f) => { const u = glide((f - (F(W.kosturarak) - 10)) / 70); return { pos: at(STREET, 1.5 + 2 * u, 1.4 + 5.5 * u, 9 + 9 * u), look: at(STREET, 0, 1.0 + 0.6 * u, 0 - 4 * u), fov: 42 }; } },
  ],
};

const KICKS: [number, number][] = [[W.kesti, 1.2], [W.indirdi, 1.0], [W.kirmak, 0.6]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 8 },
  { f: 66, cInf: 16 },
  { f: shotStart(3), cInf: 0 },
  { f: shotStart(4), cInf: 6 },
  { f: F(W.boyun) - 8, dur: 26, cInf: 12 },
  { f: shotStart(5), cInf: 8 },
  { f: F(W.kayin), cInf: 14 },
  { f: shotStart(6), cInf: 16 },
  { f: shotStart(7), cInf: 8 },
  { f: F(W.hala), cInf: 14 },
  { f: shotStart(8), cInf: 10, focus: () => [0, 1.55, 2.6] },
  { f: F(W.neyazik), cInf: 18 },
  { f: shotStart(9), cInf: 12, focus: () => [0, 1.3, 0.9] },
  { f: shotStart(10), cInf: 12 },
  { f: shotStart(11), cInf: 8 },
  { f: F(W.motor) + 6, cInf: 0 },
  { f: shotStart(12), cInf: 12 },
  { f: F(W.dogrudan), cInf: 18 },
  { f: shotStart(13), cInf: 8 },
  { f: shotStart(14), cInf: 10 },
  { f: shotStart(15), cInf: 0 },
  { f: F(W.sent) - 4, cInf: 16 },
  { f: shotStart(16), cInf: 0 },
  { f: shotStart(18), cInf: 14 },
  { f: shotStart(19), cInf: 0 },
  { f: F(W.dans), cInf: 10 },
  { f: F(W.kosu), cInf: 8 },
  { f: F(W.cok), cInf: 14 },
  { f: shotStart(20), cInf: 10 },
  { f: F(W.kosturarak) - 10, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export { FARM, STUMP, POST, POST_TOP, LAB, TABLE_TOP, TENT, STAGE, STAGE_TOP, MOTEL, STREET, PLINTH, PLINTH_TOP };
