// The cast of "Mike" as lit flat cards in the 3D world (same machinery as the bridge short): every frame each
// character asks for a drawing (key + draw call); the pool keeps one canvas per distinct drawing. Characters are
// yaw-only billboards shaded by cardShade(); standing ones get a soft multiply contact blob. Effects are unlit cards.
import * as THREE from "three";
import { Pen, bodyFront, townsfolk, fxBurst, fxContact, fxShadow, Outfit, Expr, FrontOpts, SideOpts, bodySide, SKINS } from "./toon";
import { drawRooster, fxGurgle, fxDropper, fxBrainCard, RoosterPose } from "./rooster";
import {
  FPS, SHOTS, V3, W, mikeRunZ, TRUCK_Z, smooth, clamp01, S_TOP, MIKE_S, walkX, tripX, axeK, LLOYD_AT, MIL_HOME, FAMILY, YARD_MIKE, TRIP_Z, STAGE_DROP, STATUE,
  STUMP, POST, POST_TOP, LAB, TABLE_TOP, TENT, STAGE, STAGE_TOP, STREET, MikeState,
} from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const FOLK = [0, 1, 2, 3, 4, 5].map((v) => townsfolk(v));
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const SWAPS: Record<number, number[]> = {};
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- crowd by shot ----------------
// ---------------- the people ----------------
const LLOYD: Outfit = { jacket: "#4a6f9e", pants: "#34507a", boots: "#5a3b2a", hat: "cap", cap: "#8a6a4a", skin: SKINS[1] };
const CLARA: Outfit = { jacket: "#c25a7a", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#7a4a2a", dress: "#e3b04f" };
const MIL: Outfit = { jacket: "#6b4a8c", pants: "#3b3f52", boots: "#3a2a20", hat: "bonnet", dress: "#8c6bb0", build: "stout", skin: SKINS[2] };
const SCI = [0, 1, 2].map((v): Outfit => ({ jacket: "#f4f1ea", pants: "#3b3f52", boots: "#2b2d33", hat: "hair", hair: ["#9a9a9a", "#5a3b2a", "#2a201a"][v], skin: SKINS[v] }));
const PHOTOG: Outfit = { jacket: "#8a7a5a", pants: "#4a4a52", boots: "#3a2a20", hat: "cap", cap: "#5a5040", skin: SKINS[0] };
const RUNNER = (v: number): Outfit => ({ jacket: "#f7f3ea", pants: "#f7f3ea", boots: "#f2a33a", hat: "cap", cap: "#e0413c", skin: SKINS[v % 4] });
const modern = (v: number): Outfit => {
  const coats = ["#e2453c", "#3f6fb5", "#2f8a4f", "#f3b33a", "#7b5ac9", "#2f5f6a", "#f08a2c", "#c25a7a"];
  const o: Outfit = { jacket: coats[v % 8], pants: ["#3b5b9a", "#3b3f52", "#c9b48a"][v % 3], boots: ["#f4f1ea", "#2b2d33", "#c0353a"][v % 3],
    hat: v % 3 === 0 ? "cap" : "hair", cap: ["#e2453c", "#3f6fb5", "#2f8a4f"][(v >> 1) % 3], hair: ["#5a3b2a", "#2a201a", "#d9a441", "#8a5a3a"][v % 4], skin: SKINS[v % 4] };
  if (v % 4 === 1) o.dress = ["#5a8fc2", "#d9a441", "#c25a7a"][v % 3];
  return o;
};
const MODERN = Array.from({ length: 8 }, (_, v) => modern(v));
const RUN = [0, 1, 2, 3].map(RUNNER);

const front = (cam: CamInfo, i: number, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, out: Stage, scale = 1) => {
  out.places.push(person(cam, { i, o, okey }, x, y, z, { side: false, mirror: false }, fo, {}, scale));
  blob(out, x, y, z, scale);
};

// ---------------- Mike ----------------
/** Mike's card: soles at y, design 600 x 1000 scaled by s (0.4 = a ~0.5 m rooster); mirror = face -x on screen */
const rooster = (cam: CamInfo, m: NonNullable<MikeState>, t: number, out: Stage, bronze = false) => {
  const s = m.s ?? MIKE_S;
  const d = cam.pos.distanceTo(tmp.set(m.x, m.y + 0.3 * s, m.z)) / s;
  const [w, h, k] = tier(d);
  const light = light2D(cam, !!m.mirror), blink = m.head ? lidAt(t, 501) : 0;
  const o = { head: m.head, pose: m.pose, phase: q(m.phase, 24), light: q(light), blink, bronze };
  out.places.push({ key: `R|${fkey(o)}`, x: m.x, y: m.y, z: m.z, scale: s, mirror: m.mirror, size: [w, h, k], draw: (p) => drawRooster(p, o) });
  if (!bronze && m.y < 0.05) blob(out, m.x, m.y, m.z, s * 1.4);
};
/** which way Mike faces on screen when walking along +-x / +-z (card faces canvas +x) */
const faceMirror = (cam: CamInfo, dx: number, dz: number) => dx * cam.right.x + dz * cam.right.z < 0;
const neckTop = (m: NonNullable<MikeState>): V3 => [m.x + (m.mirror ? -1 : 1) * 168 * SU * (m.s ?? MIKE_S), m.y + 475 * SU * (m.s ?? MIKE_S), m.z];

export const mikeAt = (id: number, t: number, cam: CamInfo): MikeState => {
  const onStump = (head: boolean, pose: RoosterPose = "stand", phase = 0): MikeState => ({ x: STUMP[0], y: S_TOP, z: STUMP[2], head, pose, phase });
  switch (id) {
    case 1: return onStump(true, t > 2.4 ? "stand" : "peck", (t * 0.9) % 1);
    case 2: return onStump(false, t > W.tavuk + 0.5 ? "peck" : "stand", ((t - W.tavuk) * 1.1) % 1);
    case 3: return onStump(true, "stand");
    case 4: return { x: -1.6, y: 0, z: -1.3, head: true, pose: "peck", phase: (t * 0.8) % 1 };
    case 5: return onStump(t < W.indirdi, "stand");
    case 6: {
      const pose: RoosterPose = t < W.horoz ? "sit" : t < W.gaga ? "stand" : t < W.tuy ? "peck" : t < W.ot ? "preen" : "crow";
      return { x: YARD_MIKE[0], y: 0, z: YARD_MIKE[2], head: false, pose, phase: ((t - W.gaga) * 1.6) % 1 };
    }
    case 7: return { x: POST[0], y: POST_TOP, z: POST[2], head: false, pose: t < W.hala - 0.4 ? "crow" : "stand", phase: 0, mirror: true };
    case 8: return { ...onStump(false, "stand")!, mirror: t < W.neyazik };
    case 9: return onStump(false, t > W.beynin ? "peck" : "stand", ((t - W.beynin) * 0.9) % 1);
    case 10: return t < W.aclik ? { x: walkX(t), y: 0, z: 0.9, head: false, pose: "walk", phase: (t * 2.2) % 1, mirror: faceMirror(cam, 1, 0) }
      : { x: walkX(W.aclik), y: 0, z: 0.9, head: false, pose: "peck", phase: ((t - W.aclik) * 1.8) % 1, mirror: faceMirror(cam, 1, 0) };
    case 12: return onStump(false, "stand");
    case 13: return { x: LAB[0], y: TABLE_TOP, z: LAB[2], head: false, pose: t > 53.4 ? "preen" : "stand", phase: 0 };
    case 14: return onStump(false, "crow");
    case 15: return { x: STAGE[0], y: STAGE_TOP, z: STAGE[2], head: false, pose: "stand", phase: 0 };
    case 16: return { x: tripX(t) - 1.75, y: 1.2, z: TRIP_Z, head: false, pose: "stand", phase: 0, mirror: faceMirror(cam, 1, 0) };
    case 19: return { x: STATUE[0], y: STATUE[1], z: STATUE[2], head: false, pose: "statue", phase: 0, s: 0.78 };
    case 20: return { ...runMike(t), head: false, pose: "walk", phase: (t * 3.2) % 1, mirror: faceMirror(cam, 0, 1) };
    default: return null;
  }
};
/** shot 20: Mike sprints along the street with the 5K runners */
export const runMike = (t: number) => ({ x: STREET[0] + 0.9, y: 0, z: STREET[2] + mikeRunZ(t) });

// ---------------- staging per shot ----------------
const lloyd = (cam: CamInfo, t: number, out: Stage, x: number, z: number, fo: FrontOpts) => front(cam, 1, LLOYD, "lloyd", x, 0, z, { blink: lidAt(t, 1), ...fo }, out);
const mil = (cam: CamInfo, t: number, out: Stage, x: number, z: number, fo: FrontOpts) => front(cam, 3, MIL, "mil", x, 0, z, { blink: lidAt(t, 3), ...fo }, out);
const burstAt = (out: Stage, t: number, t0: number, at: V3, size: number, dur = 5) => {
  if (t < t0 || t >= t0 + dur / FPS) return;
  const u = q((t - t0) / (dur / FPS), 30);
  out.fx.push({ key: `burst${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u), x: at[0], y: at[1], z: at[2], w: size, h: size });
};

/** the 5K runners in chicken suits: lanes across the road, running toward +z */
const runners = (cam: CamInfo, t: number, out: Stage, t0: number, n = 12, z0 = -10, x0 = -4, dx = 1.5) => {
  for (let i = 0; i < n; i++) {
    const sp = 2.2 + hh(i, 4) * 0.4, x = STREET[0] + x0 + (i % 6) * dx + (hh(i) - 0.5) * 0.4;
    const z = STREET[2] + z0 - (i >> 1) * 1.6 - hh(i, 2) * 1.5 + sp * (t - t0);
    const phase = q(((t - t0) * sp / 1.0 + hh(i, 5)) % 1, 24);
    const expr: Expr = (["laugh", "grin", "smile", "laugh"] as Expr[])[i % 4];
    front(cam, 300 + i, RUN[i % 4], `run${i % 4}`, x, 0, z, { mode: "march", phase, expr, blink: lidAt(t, 300 + i) }, out);
  }
};
/** present-day townsfolk lining both sidewalks, cheering */
const sidewalks = (cam: CamInfo, t: number, out: Stage, zc = 6) => {
  for (let i = 0; i < 22; i++) {
    const s = i % 2 ? 1 : -1, x = STREET[0] + s * (7.0 + hh(i, 7) * 1.6), z = STREET[2] + zc - 16 + (i >> 1) * 2.6 + hh(i, 8);
    const kid = i % 7 === 3, wave = i % 3 === 0 ? q(Math.sin(t * 8 + i), 30) : undefined;
    front(cam, 400 + i, MODERN[i % 8], `m${i % 8}`, x, 0.15, z, { mode: "stand", expr: (["smile", "grin", "laugh", "smile_closed"] as Expr[])[i % 4], wave, blink: lidAt(t, 400 + i) }, out, kid ? 0.72 : 1);
  }
};

export type Stage = { places: Place[]; fx: FxPlace[] };
/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const m = mikeAt(id, t, cam);
  switch (id) {
    case 1: case 2: {
      const k = axeK(1, t);
      lloyd(cam, t, out, LLOYD_AT[0], LLOYD_AT[2], { mode: "stand", expr: id === 1 ? "stern" : "shock", prop: ["axe", q(k, 30)], facing: 1 });
      burstAt(out, t, W.kesti, [STUMP[0] + 0.1, S_TOP + 0.55, STUMP[2] + 0.1], 0.9);
      break;
    }
    case 3: lloyd(cam, t, out, LLOYD_AT[0], LLOYD_AT[2], { mode: "stand", expr: "neutral", prop: ["axe", 1] }); break;
    case 4: {
      const u = smooth((t - W.lloyd1) / 3.2), x = MIL_HOME[0] + (-5.0 - MIL_HOME[0]) * u, z = MIL_HOME[2] + (-3.9 - MIL_HOME[2]) * u;
      const walking = u > 0.01 && u < 0.99;
      mil(cam, t, out, x, z, { mode: walking ? "stroll" : "stand", phase: q((t * 1.4) % 1, 24), prop: "pie", expr: t > W.boyun - 0.07 ? "grin" : "smile", facing: 1 });
      lloyd(cam, t, out, -1.0, 0.9, { mode: "stand", expr: "nervous", prop: ["axe", 1], facing: -1 });
      break;
    }
    case 5: {
      lloyd(cam, t, out, LLOYD_AT[0], LLOYD_AT[2], { mode: "stand", expr: t < W.indirdi ? "stern" : "nervous", prop: ["axe", q(axeK(5, t), 30)], facing: 1 });
      burstAt(out, t, W.indirdi, [STUMP[0] + 0.1, S_TOP + 0.5, STUMP[2] + 0.1], 1.0);
      mil(cam, t, out, -5.2, -4.4, { mode: "stand", prop: "pie", expr: t > W.kayin + 0.4 ? "lick" : "smile", facing: 1 });
      break;
    }
    case 6:
      if (m && t >= W.agiz - 0.07) {
        const u = q(clamp01((t - W.agiz) / 1.4), 24), nt = neckTop(m);
        out.fx.push({ key: `gurgle${u}`, cw: 260, ch: 260, draw: (p) => fxGurgle(p, u), x: nt[0] + 0.12, y: nt[1] + 0.16, z: nt[2], w: 0.36, h: 0.36 });
      }
      break;
    case 8: {
      const ex: Expr[] = t < W.neyazik ? ["stern", "nervous", "shock"] : ["stern", "dazed", "shock"];
      [LLOYD, CLARA, MIL].forEach((o, i) => front(cam, [1, 2, 3][i], o, ["lloyd", "clara", "mil"][i], FAMILY[i][0], 0, FAMILY[i][2],
        { mode: "stand", expr: ex[i], facing: 0, blink: lidAt(t, i + 1) }, out));
      break;
    }
    case 9: {
      const u = q(((t - W.balta) * 0.8) % 1, 24), cut = t >= W.balta - 0.07;
      out.fx.push({ key: `brain${cut ? u : "x"}`, cw: 600, ch: 500, draw: (p) => fxBrainCard(p, cut ? u : -1), x: 0.16, y: 1.33, z: 0.95, w: 0.6, h: 0.5 });
      break;
    }
    case 12: {
      lloyd(cam, t, out, LLOYD_AT[0], LLOYD_AT[2], { mode: "stand", expr: "smile", prop: "dropper", facing: 1 });
      if (m && t >= W.dogrudan - 0.07) {
        const nt = neckTop(m);
        out.fx.push({ key: "dropper", cw: 260, ch: 180, draw: (p) => fxDropper(p), x: nt[0] - 0.02, y: nt[1] + 0.1, z: nt[2] + 0.02, w: 0.26, h: 0.18, rot: -1.25 });
      }
      break;
    }
    case 13: {
      const spots: [number, number][] = [[-0.82, -0.95], [0.82, -0.9], [0.0, -1.15], [-1.35, 0.15]];
      const ex: Expr[] = ["shock", "nervous", "whistle", "shock"];
      spots.forEach(([dx, dz], i) => front(cam, 20 + i, SCI[i % 3], `sci${i % 3}`, LAB[0] + dx, 0, LAB[2] + dz,
        { mode: "stand", expr: ex[i], prop: "clipboard", facing: dx < 0 ? 1 : -1, blink: lidAt(t, 20 + i) }, out));
      break;
    }
    case 14: {
      front(cam, 30, PHOTOG, "photog", 0.62, 0, -0.3, { mode: "stand", expr: "grin", prop: "camera", facing: -1, blink: lidAt(t, 30) }, out);
      lloyd(cam, t, out, -0.6, -0.75, { mode: "stand", expr: "grin", facing: 1 });
      for (const t0 of [W.life + 0.6, W.life + 1.2]) burstAt(out, t, t0, [0.6, 1.32, -0.12], 0.8, 4);
      break;
    }
    case 15: {
      const sent = t >= 57.25;
      for (let i = 0; i < 9; i++) {
        const x = TENT[0] + 1.75 + (hh(i, 3) - 0.5) * 0.3, z = TENT[2] - 0.2 + i * 1.05;
        const fo: FrontOpts = { mode: "stand", expr: (["grin", "smile", "smile_closed", "laugh"] as Expr[])[i % 4], prop: i === 0 ? "coin" : null, facing: -1, blink: lidAt(t, 40 + i) };
        front(cam, 40 + i, FOLK[i % 6], `f${i % 6}`, x, 0, z, fo, out);
      }
      if (sent) burstAt(out, t, 57.35, [TENT[0] + 1.62, 1.28, TENT[2] - 0.05], 0.4, 7);
      break;
    }
    case 11:
      for (const sd of [-1, 1]) burstAt(out, t, W.kirmak - 0.03, [2.45, 1.25, TRUCK_Z + sd * 0.62], 0.7, 6);
      break;
    case 16: break;
    case 18:
      out.fx.push({ key: "dropperFlat", cw: 260, ch: 180, draw: (p) => fxDropper(p), x: STAGE_DROP[0], y: STAGE_DROP[1] + 0.1, z: STAGE_DROP[2], w: 0.42, h: 0.29, rot: 0.06 });
      break;
    case 19: {
      sidewalks(cam, t, out);
      // chicken-dance contest on the right-hand sidewalk: elbows flapping
      for (let i = 0; i < 6; i++) {
        const x = STREET[0] + 6.6 + (i % 3) * 1.15, z = STREET[2] + 4.6 + (i >> 1) * 0.9 + hh(i, 9) * 0.3;
        const flap = q(Math.sin((t - W.dans) * 9 + i * 0.7), 30), hop = Math.max(0, Math.sin((t - W.dans) * 9 + i * 0.7)) * 0.05;
        front(cam, 500 + i, i % 2 ? RUN[i % 4] : MODERN[(i * 3) % 8], i % 2 ? `run${i % 4}` : `m${(i * 3) % 8}`, x, 0.15 + hop, z,
          { mode: "stand", expr: i % 2 ? "laugh" : "grin", wave: t > W.dans - 0.1 ? flap : undefined, blink: lidAt(t, 500 + i) }, out);
      }
      if (t > W.kosu - 0.3) runners(cam, t, out, W.kosu, 12, 3.5);
      break;
    }
    case 20: runners(cam, t, out, W.mike2, 14, -5.6, -4.6, 0.85); sidewalks(cam, t, out); break;
  }
  if (m) rooster(cam, m, t, out, m.pose === "statue");
  return out;
};
export { FPS };
