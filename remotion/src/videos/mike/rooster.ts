// Mike the rooster, drawn with the toon Pen in the 600 x 1000 character design space (soles at y = 975), side view
// facing +x (mirror the card to face the other way). A plump cream Wyandotte with a dark green-black tail fan,
// orange legs, plum variable-width ink. "head: false" is the famous version: the neck ends in a rounded, fully
// feathered stump (no gore, no blood: a cartoon, not a crime scene).
import { Pen, INK, shade, mix } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const CREAM = "#f7efdf", CREAM_SH = "#d9c8b4", HACKLE = "#f2d08a", HACKLE_SH = "#d6a95c";
const TAIL = "#24323a", TAIL_HI = "#3f6a5c", LEG = "#f2a33a", COMB = "#e0413c", BEAK = "#f5b630";

export type RoosterPose = "stand" | "walk" | "peck" | "preen" | "crow" | "flap" | "sit" | "statue";
export type RoosterOpts = {
  head?: boolean; pose?: RoosterPose; phase?: number; light?: number; blink?: number; k?: number;
  /** statue: bronze tint for the festival statue */
  bronze?: boolean;
};

const ell = (cx: number, cy: number, rx: number, ry: number, rot = 0, a0 = 0, a1 = 360, n = 40): P2[] => {
  const out: P2[] = [], r = rad(rot);
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    out.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return out;
};
const rotAll = (pts: P2[], a: number, c: P2): P2[] => pts.map(([x, y]) => {
  const s = Math.sin(a), co = Math.cos(a), dx = x - c[0], dy = y - c[1];
  return [c[0] + dx * co - dy * s, c[1] + dx * s + dy * co];
});
/** quadratic feather: base a, tip b, bulge sideways by w */
const feather = (a: P2, b: P2, w: number, n = 14): P2[] => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const L: P2[] = [], R: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, bul = Math.sin(Math.PI * Math.min(1, u * 1.15)) * w * (1 - 0.3 * u), curl = 0.18 * l * u * u;
    const x = a[0] + dx * u + nx * curl, y = a[1] + dy * u + ny * curl;
    L.push([x + nx * bul, y + ny * bul]); R.push([x - nx * bul * 0.55, y - ny * bul * 0.55]);
  }
  return [...L, ...R.reverse()];
};

/** draws Mike; returns nothing. Coordinates: body centre ~ (300, 690), soles at 975 */
export const drawRooster = (p: Pen, o: RoosterOpts = {}) => {
  const pose = o.pose ?? "stand", ph = o.phase ?? 0, light = o.light ?? rad(-120), head = o.head ?? false;
  const bronze = !!o.bronze;
  const col = (c: string) => (bronze ? mix(c, "#9a6a3a", 0.75) : c);
  const W = 9; // ink width
  // ---- pose parameters ----
  let tilt = 0, neckUp = 0, chest = 1, wingUp = 0, bob = 0, legA = 0, legB = 0, sit = 0;
  if (pose === "walk") { const s = Math.sin(ph * Math.PI * 2); legA = 34 * s; legB = -34 * s; bob = 8 * Math.abs(Math.cos(ph * Math.PI * 2)); tilt = 3 * s; }
  if (pose === "peck") { tilt = 20 * Math.max(0, Math.sin(ph * Math.PI * 2)) + 4; }
  if (pose === "preen") { wingUp = 0.75; tilt = -4; neckUp = -0.15; }
  if (pose === "crow") { neckUp = 0.45; chest = 1.1; tilt = -14; }
  if (pose === "flap") { wingUp = 0.5 + 0.5 * Math.sin(ph * Math.PI * 2 * 3); tilt = -6; bob = 6 * Math.sin(ph * Math.PI * 2 * 3); }
  if (pose === "sit") { sit = 1; }
  const cy = 690 - bob + sit * 120, cx = 318;
  const piv: P2 = [cx + 20, cy + 60];
  const R = (pts: P2[]) => rotAll(pts, rad(tilt), piv);
  // ---- legs (behind the body) ----
  if (!sit) {
    for (const [hx, sw, back] of [[cx - 8, legB, true], [cx + 34, legA, false]] as const) {
      const hip: P2 = [hx, cy + 95], knee: P2 = [hx + 8 + sw * 0.5, cy + 185], ank: P2 = [hx + sw, 958];
      const lc = back ? shade(col(LEG), 0.82) : col(LEG);
      p.stroke([hip, knee, ank], 30, INK); p.stroke([hip, knee, ank], 16, lc);
      // three forward toes + one back toe
      for (const [dx, dy] of [[52, 12], [40, 18], [26, 20], [-26, 10]] as const) {
        p.stroke([ank, [ank[0] + dx, ank[1] + dy]], 22, INK);
        p.stroke([ank, [ank[0] + dx, ank[1] + dy]], 10, lc);
      }
    }
  }
  // ---- tail fan (behind the body) ----
  const tb: P2 = [cx - 120, cy - 40];
  const tails: [number, number, number][] = [[-150, 0.95, 46], [-128, 1.05, 50], [-108, 1.1, 54], [-90, 0.95, 46], [-165, 0.8, 38]];
  for (const [a, len, w] of tails) {
    const tip: P2 = [tb[0] + Math.cos(rad(a)) * 250 * len, tb[1] + Math.sin(rad(a)) * 215 * len];
    const pts = R(feather(tb, tip, w));
    p.poly(pts, col(TAIL), W);
    p.stroke(R([[tb[0] + (tip[0] - tb[0]) * 0.15, tb[1] + (tip[1] - tb[1]) * 0.15], [tb[0] + (tip[0] - tb[0]) * 0.8, tb[1] + (tip[1] - tb[1]) * 0.8]]), 5, col(TAIL_HI));
  }
  // ---- neck (base inside the body) ----
  const nb: P2 = [cx + 110, cy - 50];
  const nt: P2 = [cx + 150 + 30 * neckUp, cy - 190 - 70 * neckUp];
  const nw = 62;
  const neck: P2[] = R([
    [nb[0] - nw, nb[1] + 30], [nt[0] - nw * 0.62, nt[1] + 10], ...ell(nt[0], nt[1], nw * 0.62, 34, 0, 180, 360, 16), [nt[0] + nw * 0.7, nt[1] + 14], [nb[0] + nw * 1.05, nb[1] + 40],
  ]);
  // ---- body ----
  const body = R(ell(cx, cy, 175 * chest, 128, -8));
  p.gradFill(body, col(CREAM), col(CREAM_SH), light, 0.3);
  p.poly(body, null, W + 1);
  // hackles (golden neck feathers) over the body join
  p.gradFill(neck, col(HACKLE), col(HACKLE_SH), light, 0.35);
  p.poly(neck, null, W);
  // hackle feather tips spilling onto the body
  for (let i = 0; i < 6; i++) {
    const a: P2 = [nb[0] - 46 + i * 20, nb[1] + 10 + (i % 2) * 8], b: P2 = [a[0] - 12 + i * 2, a[1] + 58 - Math.abs(i - 2.5) * 6];
    p.poly(R(feather(a, b, 13, 8)), col(HACKLE), 5);
  }
  if (!head) {
    // the stump: neck feathers ruffled into a soft rounded top, one stubborn tuft
    const top = R(ell(nt[0], nt[1] - 4, nw * 0.6, 22, -6));
    p.poly(top, col(shade(HACKLE, 1.04)), W - 1);
    const tuft: P2[] = R([[nt[0] - 6, nt[1] - 20], [nt[0] + 4, nt[1] - 58], [nt[0] + 14, nt[1] - 20]]);
    p.poly(tuft, col(HACKLE), 6);
  } else {
    // head: comb, wattle, beak, eye
    const hc: P2 = [nt[0] + 18, nt[1] - 26];
    const comb: P2[] = R([[hc[0] - 40, hc[1] - 30], [hc[0] - 34, hc[1] - 78], [hc[0] - 16, hc[1] - 50], [hc[0] - 2, hc[1] - 92], [hc[0] + 12, hc[1] - 54], [hc[0] + 30, hc[1] - 82], [hc[0] + 36, hc[1] - 32]]);
    p.poly(comb, col(COMB), W);
    const beak: P2[] = R([[hc[0] + 44, hc[1] - 10], [hc[0] + 96, hc[1] + 6], [hc[0] + 44, hc[1] + 22]]);
    p.poly(beak, col(BEAK), W - 1);
    p.poly(R(ell(hc[0], hc[1], 56, 50)), col(CREAM), W);
    p.poly(R(ell(hc[0] + 40, hc[1] + 52, 16, 26, -10)), col(COMB), W - 2);
    const [ex, ey] = R([[hc[0] + 18, hc[1] - 8]])[0];
    if ((o.blink ?? 0) > 0.6) p.stroke([[ex - 12, ey], [ex + 12, ey]], 7);
    else p.dot(ex, ey, 9);
  }
  // ---- wing ----
  const wc: P2 = [cx - 10, cy + 6];
  const wing0 = ell(wc[0], wc[1], 118, 70, -12 - 70 * wingUp);
  const wing = R(rotAll(wing0, rad(-30 * wingUp), [wc[0] + 90, wc[1] - 30]));
  p.gradFill(wing, col(mix(CREAM, CREAM_SH, 0.45)), col(shade(CREAM_SH, 0.9)), light, 0.3);
  p.poly(wing, null, W);
  // wing feather scallops (lacing)
  for (let i = 0; i < 4; i++) {
    const u = (i + 0.5) / 4;
    const pts = R(rotAll(ell(wc[0] - 90 + u * 150, wc[1] + 40 - u * 12, 26, 16, -12, 0, 180, 10), rad(-30 * wingUp), [wc[0] + 90, wc[1] - 30]));
    p.stroke(pts, 5, INK);
  }
  if (sit) {
    // tucked legs: just the toes peeking out
    p.stroke([[cx + 40, cy + 120], [cx + 90, cy + 130]], 20, INK); p.stroke([[cx + 40, cy + 120], [cx + 90, cy + 130]], 9, col(LEG));
  }
};

/** a speech-bubble gurgle: three wobbly circles rising (the crow that came out wrong) */
export const fxGurgle = (p: Pen, u: number) => {
  for (let i = 0; i < 3; i++) {
    const k = Math.max(0, Math.min(1, u * 3 - i * 0.6));
    if (k <= 0) continue;
    const r = (16 + 10 * i) * k;
    p.ell(60 + i * 46, 200 - i * 60 - u * 30, r, r * 0.9, "#eef6ff", 6);
    p.ell(60 + i * 46 - r * 0.3, 200 - i * 60 - u * 30 - r * 0.3, r * 0.25, r * 0.2, "#ffffff", 0);
  }
};

/** an eyedropper: glass tube, rubber bulb */
export const fxDropper = (p: Pen) => {
  p.poly([[40, 70], [190, 70], [190, 110], [40, 110]], "#cfe8f4", 7);
  p.poly([[190, 78], [240, 84], [240, 96], [190, 102]], "#cfe8f4", 6);
  p.poly([[60, 76], [180, 76], [180, 92], [60, 92]], "#f6f3ea", 0); // milk inside
  p.ell(36, 90, 34, 30, "#c0353a", 7);
};

/** the cross-section card: a cartoon chicken head outline with the brain shaded far back and a dashed cut line */
export const fxBrainCard = (p: Pen, u: number) => {
  // card
  p.poly([[20, 20], [580, 20], [580, 480], [20, 480]], "#fbf6e8", 10);
  // head outline (side), facing right
  p.poly(ell(300, 260, 150, 130), "#f7efdf", 9);
  p.poly([[440, 240], [540, 270], [440, 300]], "#f5b630", 8);
  p.poly([[230, 140], [240, 70], [270, 120], [300, 50], [320, 118], [350, 70], [360, 140]], "#e0413c", 8);
  // brain, far back of the skull
  p.poly(ell(225, 255, 70, 58, -10), "#f2a0b4", 7);
  for (let i = 0; i < 3; i++) p.arc(205 + i * 24, 250, 14, 22, 200, 340, 5, "#c06a82");
  p.dot(370, 230, 10);
  if (u < 0) return;
  // the cut line sweeps in front of the brain
  const x = 320 + 0 * u, dash = 18;
  for (let y = 70 + ((u * 60) % (dash * 2)); y < 450; y += dash * 2) p.stroke([[x, y], [x + 10, y + dash]], 9, "#c0353a");
};

export { feather };
