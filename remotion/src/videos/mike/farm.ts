// Static sets of the Mike short, all in one world (ground y = 0), far enough apart that no camera sees two at once:
//   FARM   (0, 0)      Olsen farmyard: farmhouse, red barn, chopping stump, rail fence, trees, red mesas behind
//   LAB    (0, 120)    university courtyard: brick hall, a table with a white cloth (the scientists' look)
//   TENT   (120, 0)    striped sideshow tent, ticket booth, bunting, a little stage
//   MOTEL  (400, 400)   desert roadside motel at dusk: long low block, doors, neon star sign, road
//   STREET (-140, 0)   present-day Fruita main street: brick shops, bunting, the statue plinth, runners' road
// The pickup truck (explanation beat) is dynamic and lives in world.ts.
import * as THREE from "three";
import { Batch, V, boxGeo, lam, quad, tri, house } from "./build";
import { ctex, rng, grassHD, roofHD, stoneHD, beam } from "./paint";
import { NOINK } from "./ink";

export type V3 = [number, number, number];
export const FARM: V3 = [0, 0, 0];
export const STUMP: V3 = [0, 0, 0];
export const POST: V3 = [24 - 8 * 48 / 18, 0, 5.2]; // the fence post Mike stands on at sunrise (top at 1.25 m)
export const POST_TOP = 1.25;
export const LAB: V3 = [0, 0, 120];
export const TABLE: V3 = [0, 0, 120];
export const TABLE_TOP = 0.92;
export const TENT: V3 = [120, 0, 0];
export const STAGE: V3 = [114.2, 0, -2.6];
export const STAGE_TOP = 0.7;
export const MOTEL: V3 = [400, 0, 400];
export const STREET: V3 = [-140, 0, 0];
export const PLINTH: V3 = [-140, 0, -6];
export const PLINTH_TOP = 1.6;
export const ROAD_Z = 22; // the farm road (truck beat) runs along x at z = 22

const UB = new THREE.BoxGeometry(1, 1, 1);
const box = (b: Batch, mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, yaw = 0, at: V3 = [0, 0, 0]) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(at[0], at[1], at[2]);
  b.add(UB, mat, m.multiply(new THREE.Matrix4().compose(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), new THREE.Quaternion(), V(x1 - x0, y1 - y0, z1 - z0))));
};
const cyl = (b: Batch, mat: THREE.Material, x: number, y: number, z: number, r: number, h: number, seg = 12, r2 = r) =>
  b.add(new THREE.CylinderGeometry(r2, r, h, seg).translate(0, h / 2, 0), mat, new THREE.Matrix4().makeTranslation(x, y, z));

// ---------------- painted textures ----------------
const clapboard = (key: string, base: string, line: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    g.fillStyle = line; g.fillRect(0, y + 28, 512, 4);
    g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(0, y, 512, 6);
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.03})`; g.fillRect(r() * 512, y + 6, 40 + r() * 90, 20); }
  }
});
const barnBoards = () => ctex("barnBoards", 512, 512, (g, r) => {
  g.fillStyle = "#b8392f"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 42) {
    g.fillStyle = "#7d221d"; g.fillRect(x, 0, 4, 512);
    for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(255,220,200,${0.03 + r() * 0.04})`; g.fillRect(x + 6 + r() * 24, r() * 512, 3, 40 + r() * 120); }
  }
});
const dirtTex = () => ctex("yardDirt", 512, 512, (g, r) => {
  g.fillStyle = "#d9b98a"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? "rgba(140,100,60,0.12)" : "rgba(255,240,210,0.15)"; const s = 2 + r() * 6; g.fillRect(r() * 512, r() * 512, s, s * 0.6); }
});
const asphalt = (old: boolean) => ctex(old ? "roadOld" : "roadNew", 512, 512, (g, r) => {
  g.fillStyle = old ? "#9c8a72" : "#4b4d55"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 700; k++) { g.fillStyle = `rgba(${old ? "70,55,40" : "20,20,25"},${0.08 + r() * 0.1})`; g.fillRect(r() * 512, r() * 512, 3, 3); }
  if (!old) { g.fillStyle = "#f2d35a"; for (let x = 0; x < 512; x += 128) g.fillRect(x, 248, 70, 14); }
});
const stripes = () => ctex("tentStripes", 512, 256, (g) => {
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f6efe0" : "#d23b3b"; g.fillRect(i * 32, 0, 32, 256); }
});
const mesaTex = () => ctex("mesaRock", 1024, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#d4653c"); gr.addColorStop(0.55, "#b9502f"); gr.addColorStop(1, "#9c4430");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let y = 40; y < 512; y += 38 + r() * 30) { g.fillStyle = `rgba(90,40,30,${0.18 + r() * 0.1})`; g.fillRect(0, y, 1024, 5 + r() * 6); }
  for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(70,30,25,0.18)"; const x = r() * 1024; g.fillRect(x, 0, 4 + r() * 6, 512); }
});
const motelFront = () => ctex("motelFront", 1024, 256, (g) => {
  g.fillStyle = "#e9d6b0"; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 8; i++) {
    const x = 24 + i * 126;
    g.fillStyle = ["#2f6a8a", "#3d7a5a", "#a24a3a", "#2f6a8a"][i % 4]; g.fillRect(x, 70, 44, 170);
    g.fillStyle = "#f3e7c9"; g.fillRect(x + 56, 96, 48, 52);
    g.fillStyle = i === 5 ? "#ffd27a" : "#5d6f86"; g.fillRect(x + 60, 100, 40, 44);
    g.fillStyle = "#c9b48c"; g.fillRect(x + 54, 148, 52, 6);
  }
  g.fillStyle = "#b85a3c"; g.fillRect(0, 0, 1024, 26);
});
const shopFront = (key: string, wall: string, awning: string) => ctex(key, 512, 512, (g) => {
  g.fillStyle = wall; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 0; y < 512; y += 16) g.fillRect(0, y, 512, 2);
  // upper windows
  for (const x of [70, 220, 370]) { g.fillStyle = "#f3e7c9"; g.fillRect(x - 6, 70, 84, 120); g.fillStyle = "#6f86a8"; g.fillRect(x, 76, 72, 108); }
  // shop window + door
  g.fillStyle = "#f3e7c9"; g.fillRect(30, 300, 452, 212);
  g.fillStyle = "#8fb4d4"; g.fillRect(44, 330, 290, 170); g.fillStyle = "#5a3b2a"; g.fillRect(360, 320, 100, 192);
  // awning
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? "#f6efe0" : awning; g.fillRect(i * 43, 262, 43, 46); }
});
const neonStar = () => ctex("neonStar", 256, 256, (g) => {
  g.fillStyle = "rgba(0,0,0,0)"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.lineJoin = "round";
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 46 : 110; g.lineTo(128 + rr * Math.cos(a), 128 + rr * Math.sin(a)); }
  g.closePath(); g.stroke();
});

// ---------------- pieces ----------------
/** a rounded storybook tree: trunk + clustered spheres */
export const tree = (b: Batch, x: number, z: number, s = 1, seed = 1) => {
  const r = rng(seed), trunk = lam("trunk", () => ({ color: "#7a5236" }));
  const leaf = [lam("leafA", () => ({ color: "#5fa24a" })), lam("leafB", () => ({ color: "#4f9442" })), lam("leafC", () => ({ color: "#6fb455" }))];
  cyl(b, trunk, x, 0, z, 0.28 * s, 2.6 * s, 8, 0.2 * s);
  for (let i = 0; i < 6; i++) {
    const a = r() * 6.28, d = (0.6 + r() * 0.9) * s, y = (3.0 + r() * 1.6) * s, rr = (1.1 + r() * 0.8) * s;
    b.add(new THREE.SphereGeometry(rr, 16, 12), leaf[i % 3], new THREE.Matrix4().makeTranslation(x + Math.cos(a) * d, y, z + Math.sin(a) * d));
  }
};
/** a bushy shrub */
export const bush = (b: Batch, x: number, z: number, s = 1, seed = 2) => {
  const r = rng(seed), leaf = lam("leafB", () => ({ color: "#4f9442" }));
  for (let i = 0; i < 4; i++) b.add(new THREE.SphereGeometry((0.45 + r() * 0.3) * s, 14, 10), leaf, new THREE.Matrix4().makeTranslation(x + (r() - 0.5) * s, (0.35 + r() * 0.2) * s, z + (r() - 0.5) * s));
};
/** red mesa (Colorado National Monument) as a stepped, slightly tapered block */
const mesa = (b: Batch, x: number, z: number, w: number, d: number, h: number) => {
  // butte: a sloped talus skirt under a steep cliff band with a flat cap; 9-sided, jittered, squashed to w x d
  const m = lam("mesa", () => ({ map: mesaTex() }));
  const top = lam("mesaTop", () => ({ color: "#b5774a" }));
  const seed = Math.abs(Math.round(x * 7 + z * 13));
  const jit = (g: THREE.BufferGeometry) => {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.12 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 5 + seed * 0.7);
      p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  };
  const sc = new THREE.Matrix4().makeScale(1, 1, d / w);
  const talus = jit(new THREE.CylinderGeometry(0.4 * w, 0.55 * w, 0.32 * h, 9, 1, true).translate(0, 0.16 * h, 0));
  const cliff = jit(new THREE.CylinderGeometry(0.33 * w, 0.37 * w, 0.68 * h, 9, 1, false).translate(0, 0.32 * h + 0.34 * h, 0));
  const place = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(sc);
  b.add(talus, m, place.clone());
  b.add(cliff, m, place.clone());
  const cap = jit(new THREE.CircleGeometry(0.33 * w, 9).rotateX(-Math.PI / 2).translate(0, h + 0.05, 0));
  b.add(cap, top, place.clone());
};
const fenceLine = (b: Batch, x0: number, z0: number, x1: number, z1: number, posts = 2.6) => {
  const wood = lam("fenceWood", () => ({ map: beam(), color: "#d6b48a" }));
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / posts)), yaw = Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u;
    box(b, wood, -0.09, 0.09, 0, 1.25, -0.09, 0.09, 0, [x, 0, z]);
  }
  for (const y of [0.55, 1.0]) {
    const m = new THREE.Matrix4().makeRotationY(-yaw).setPosition((x0 + x1) / 2, y, (z0 + z1) / 2);
    b.add(UB, wood, m.multiply(new THREE.Matrix4().makeScale(len, 0.1, 0.06)));
  }
};
/** big red barn with white trim, gable roof (ridge along local z), doors facing +z */
const barn = (b: Batch, x: number, z: number, yaw: number) => {
  const at: V3 = [x, 0, z], w = 10, d = 13, h = 5.2, rh = 3.6;
  const boards = lam("barnBoards", () => ({ map: barnBoards() })), trim = lam("trimWhite", () => ({ color: "#f4efe4" }));
  const roof = lam("barnRoof", () => ({ map: roofHD("#6d6f78", true), side: THREE.DoubleSide }));
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const hw = w / 2, hd = d / 2;
  b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd), 2.5, 1.2), boards, m);
  b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd), 2.5, 1.2), boards, m);
  b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd), 3, 1.2), boards, m);
  b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd), 3, 1.2), boards, m);
  b.add(tri(V(-hw, h, hd), V(hw, h, hd), V(0, h + rh, hd)), boards, m);
  b.add(tri(V(hw, h, -hd), V(-hw, h, -hd), V(0, h + rh, -hd)), boards, m);
  const o = 0.4;
  b.add(quad(V(hw + o, h - 0.3, hd + o), V(hw + o, h - 0.3, -hd - o), V(0, h + rh, -hd - o), V(0, h + rh, hd + o), 3, 2), roof, m);
  b.add(quad(V(-hw - o, h - 0.3, -hd - o), V(-hw - o, h - 0.3, hd + o), V(0, h + rh, hd + o), V(0, h + rh, -hd - o), 3, 2), roof, m);
  // big double door with white X braces, hay loft door
  box(b, lam("barnDoor", () => ({ color: "#a2322a" })), -2.2, 2.2, 0, 3.6, hd, hd + 0.08, yaw, at);
  for (const s of [-1, 1]) {
    box(b, trim, s * 2.2 - 0.12, s * 2.2 + 0.12, 0, 3.7, hd + 0.08, hd + 0.16, yaw, at);
    const c = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
    for (const a of [0.68, -0.68]) b.add(UB, trim, c.clone().multiply(new THREE.Matrix4().compose(V(s * 1.1, 1.8, hd + 0.13), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a), V(2.6, 0.18, 0.06))));
  }
  box(b, trim, -2.3, 2.3, 3.6, 3.84, hd + 0.08, hd + 0.16, yaw, at);
  box(b, lam("barnDoor", () => ({ color: "#a2322a" })), -0.9, 0.9, 5.4, 7.0, hd + 0.02, hd + 0.1, yaw, at);
  for (const [x0, x1, y0, y1] of [[-1.0, 1.0, 5.3, 5.45], [-1.0, 1.0, 7.0, 7.15], [-1.0, -0.86, 5.3, 7.15], [0.86, 1.0, 5.3, 7.15]])
    box(b, trim, x0, x1, y0, y1, hd + 0.1, hd + 0.18, yaw, at);
  // corner trims
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(b, trim, sx * hw - 0.12, sx * hw + 0.12, 0, h, sz * hd - 0.12, sz * hd + 0.12, yaw, at);
};
/** white clapboard farmhouse with a porch, front facing +z */
const farmhouse = (b: Batch, x: number, z: number, yaw: number) => {
  const at: V3 = [x, 0, z], w = 9, d = 7.5, h = 5.6, rh = 2.8;
  const wall = lam("clapWhite", () => ({ map: clapboard("clapWhite", "#f1ead9", "#cbbfa8") }));
  const roof = lam("houseRoof", () => ({ map: roofHD("#5f7a8c", true), side: THREE.DoubleSide }));
  const trim = lam("trimWhite", () => ({ color: "#f4efe4" })), dark = lam("winDark", () => ({ color: "#4e6683" }));
  const shutter = lam("shutterGreen", () => ({ color: "#2f6a43" }));
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const hw = w / 2, hd = d / 2;
  b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd), 2, 1.2), wall, m);
  b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd), 2, 1.2), wall, m);
  b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd), 1.6, 1.2), wall, m);
  b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd), 1.6, 1.2), wall, m);
  b.add(tri(V(-hw, h, -hd), V(-hw, h, hd), V(-hw, h + rh, 0)), wall, m);
  b.add(tri(V(hw, h, hd), V(hw, h, -hd), V(hw, h + rh, 0)), wall, m);
  const o = 0.45;
  b.add(quad(V(-hw - o, h - 0.25, hd + o), V(hw + o, h - 0.25, hd + o), V(hw + o, h + rh, 0), V(-hw - o, h + rh, 0), 3, 2), roof, m);
  b.add(quad(V(hw + o, h - 0.25, -hd - o), V(-hw - o, h - 0.25, -hd - o), V(-hw - o, h + rh, 0), V(hw + o, h + rh, 0), 3, 2), roof, m);
  // windows (2 up, 2 down + door), shutters
  for (const [wx, wy] of [[-2.6, 3.4], [2.6, 3.4], [-2.6, 0.9], [2.6, 0.9], [0, 3.4]] as const) {
    box(b, trim, wx - 0.62, wx + 0.62, wy - 0.12, wy + 1.52, hd, hd + 0.06, yaw, at);
    box(b, dark, wx - 0.5, wx + 0.5, wy, wy + 1.4, hd + 0.06, hd + 0.08, yaw, at);
    for (const s of [-1, 1]) box(b, shutter, wx + s * 0.62, wx + s * 1.0, wy, wy + 1.4, hd, hd + 0.08, yaw, at);
  }
  box(b, lam("doorRed", () => ({ color: "#8c3b3a" })), -0.55, 0.55, 0, 2.2, hd, hd + 0.08, yaw, at);
  // porch: floor, posts, roof
  const porch = lam("porchWood", () => ({ color: "#cfb490" }));
  box(b, porch, -hw, hw, 0, 0.35, hd, hd + 2.2, yaw, at);
  for (const px of [-hw + 0.2, -1.4, 1.4, hw - 0.2]) box(b, trim, px - 0.1, px + 0.1, 0.35, 2.7, hd + 2.0, hd + 2.2, yaw, at);
  const pr = lam("porchRoof", () => ({ color: "#5f7a8c", side: THREE.DoubleSide }));
  b.add(quad(V(-hw - 0.2, 2.7, hd + 2.4), V(hw + 0.2, 2.7, hd + 2.4), V(hw + 0.2, 3.3, hd), V(-hw - 0.2, 3.3, hd)), pr, m);
  // chimney
  box(b, lam("chimBrick", () => ({ color: "#a8553e" })), 2.2, 3.0, h, h + rh + 1.2, -1.2, -0.4, yaw, at);
};
/** striped sideshow tent: cylinder wall + cone roof, flag on top, entrance flaps facing +z */
const tent = (b: Batch, x: number, z: number) => {
  const st = lam("tentStripes", () => ({ map: stripes(), side: THREE.DoubleSide }));
  const R = 6.5, H = 3.2, RH = 4.8;
  b.add(new THREE.CylinderGeometry(R, R, H, 32, 1, true).translate(0, H / 2, 0), st, new THREE.Matrix4().makeTranslation(x, 0, z));
  b.add(new THREE.ConeGeometry(R + 0.4, RH, 32, 1, true).translate(0, H + RH / 2, 0), st, new THREE.Matrix4().makeTranslation(x, 0, z));
  const pole = lam("polePaint", () => ({ color: "#f2d35a" }));
  cyl(b, pole, x, H + RH - 0.2, z, 0.08, 1.6, 8);
  b.add(new THREE.PlaneGeometry(0.9, 0.55), lam("pennantRed", () => ({ color: "#d23b3b", side: THREE.DoubleSide })), new THREE.Matrix4().makeTranslation(x + 0.47, H + RH + 1.1, z));
  // dark entrance + scalloped valance
  b.add(quad(V(x - 1.4, 0.02, z + R + 0.05), V(x + 1.4, 0.02, z + R + 0.05), V(x + 1.4, 2.6, z + R + 0.05), V(x - 1.4, 2.6, z + R + 0.05)), lam("tentDark", () => ({ color: "#3a2a3a" })));
  // ticket booth
  const booth = lam("boothBlue", () => ({ color: "#3f6fb5" })), trim = lam("trimWhite", () => ({ color: "#f4efe4" }));
  box(b, booth, -0.9, 0.9, 0, 2.3, -0.8, 0.8, 0, [x + 5.5, 0, z + 8]);
  box(b, trim, -1.0, 1.0, 2.3, 2.5, -0.9, 0.9, 0, [x + 5.5, 0, z + 8]);
  box(b, lam("winDark", () => ({ color: "#4e6683" })), -0.6, 0.6, 1.1, 1.9, 0.8, 0.84, 0, [x + 5.5, 0, z + 8]);
  // stage (front-left of the tent), facing +z
  const deck = lam("stageWood", () => ({ map: beam(), color: "#c99a66" }));
  box(b, deck, -2.4, 2.4, 0, STAGE_TOP, -1.4, 1.4, 0, STAGE);
  box(b, lam("stageSkirt", () => ({ color: "#8c2f3a" })), -2.42, 2.42, 0, STAGE_TOP - 0.05, 1.4, 1.44, 0, STAGE);
  for (const s of [-1, 1]) cyl(b, pole, STAGE[0] + s * 2.3, STAGE_TOP, STAGE[2] - 1.3, 0.07, 2.8, 8);
  box(b, lam("curtain", () => ({ color: "#6e2c4a" })), -2.3, 2.3, STAGE_TOP, STAGE_TOP + 2.8, -1.36, -1.3, 0, STAGE);
};

/** everything static: called once by world.ts */
export const buildSets = (root: THREE.Object3D) => {
  const b = new Batch();
  // ---- ground: grass everywhere, dirt yard round the stump, roads ----
  const grass = lam("grassHD", () => ({ map: grassHD() }));
  b.add(quad(V(-900, 0, 900), V(900, 0, 900), V(900, 0, -900), V(-900, 0, -900), 450, 450), grass);
  const yard = new THREE.CircleGeometry(9, 40); yard.rotateX(-Math.PI / 2);
  b.add(yard, lam("yardDirt", () => ({ map: dirtTex() })), new THREE.Matrix4().makeTranslation(0, 0.012, 0));
  const road = lam("roadOld", () => ({ map: asphalt(true) }));
  b.add(quad(V(-300, 0.015, ROAD_Z + 2.6), V(300, 0.015, ROAD_Z + 2.6), V(300, 0.015, ROAD_Z - 2.6), V(-300, 0.015, ROAD_Z - 2.6), 120, 1), road);
  // ---- FARM ----
  farmhouse(b, -9.5, -13, 0.25);
  barn(b, 13.5, -15, -0.3);
  const stumpM = lam("stumpBark", () => ({ color: "#8a5a3c" })), ring = lam("stumpTop", () => ({ color: "#e3c493" }));
  cyl(b, stumpM, STUMP[0], 0, STUMP[2], 0.42, 0.55, 14, 0.38);
  b.add(new THREE.CircleGeometry(0.38, 20).rotateX(-Math.PI / 2), ring, new THREE.Matrix4().makeTranslation(STUMP[0], 0.552, STUMP[2]));
  fenceLine(b, -24, 5.2, 24, 5.2);
  fenceLine(b, -24, 5.2, -24, -30);
  fenceLine(b, 24, 5.2, 24, -30);
  // hay bales, water trough, a cart wheel
  const hay = lam("hay", () => ({ color: "#e2c26a" }));
  for (const [hx, hz] of [[7.5, -6.5], [8.6, -7.2], [8.0, -6.8]] as const) b.add(new THREE.CylinderGeometry(0.6, 0.6, 1.1, 18).rotateZ(Math.PI / 2), hay, new THREE.Matrix4().makeTranslation(hx, hx === 8.0 ? 1.65 : 0.6, hz));
  box(b, lam("trough", () => ({ color: "#7d848c" })), -1, 1, 0, 0.55, -0.35, 0.35, 0.3, [5.6, 0, -3.8]);
  for (const [tx, tz, s, sd] of [[-20, -24, 1.3, 3], [-16, -28, 1.1, 4], [22, -30, 1.4, 5], [28, -10, 1.2, 6], [-28, -6, 1.25, 7], [-30, 14, 1.1, 8], [30, 16, 1.3, 9], [-8, 30, 1.2, 10], [12, 34, 1.4, 11], [-36, -40, 1.5, 12], [40, -36, 1.4, 13]] as const)
    tree(b, tx, tz, s, sd);
  for (const [bx, bz] of [[-13, -7.5], [-6, -7.6], [4, -9], [18, -6]] as const) bush(b, bx, bz, 1, bx * 7);
  // red mesas on the horizon (behind the farm, toward -z, and to the side)
  for (const [mx, mz, w, d, h] of [[-58, -100, 70, 45, 22], [52, -118, 90, 55, 27], [0, -150, 110, 60, 34], [-120, -135, 80, 60, 26], [130, -85, 70, 50, 20]] as const) mesa(b, mx, mz, w, d, h);
  // ---- LAB: brick hall + table ----
  const hall = lam("hallBrick", () => ({ map: stoneHD("hallBrick", ["#b5603f", "#a9553a", "#bf6a48", "#9e4f36"], "#e6d3b8") }));
  box(b, hall, -14, 14, 0, 9, -6, 0, 0, [LAB[0], 0, LAB[2] - 6]);
  for (let i = 0; i < 6; i++) {
    const wx = -11 + i * 4.4;
    for (const wy of [1.4, 5.2]) box(b, lam("winDark", () => ({ color: "#4e6683" })), wx - 0.8, wx + 0.8, wy, wy + 2.2, 0, 0.06, 0, [LAB[0], 0, LAB[2] - 6]);
  }
  box(b, lam("trimStone", () => ({ color: "#efe3c8" })), -14.3, 14.3, 9, 9.6, -6.3, 0.3, 0, [LAB[0], 0, LAB[2] - 6]);
  const cloth = lam("tableCloth", () => ({ color: "#f4f1ea" }));
  box(b, cloth, -1.1, 1.1, 0, TABLE_TOP, -0.6, 0.6, 0, TABLE);
  box(b, lam("labPaving", () => ({ color: "#cfc6b6" })), -16, 16, 0, 0.03, -6, 10, 0, LAB);
  tree(b, LAB[0] - 10, LAB[2] + 6, 1.1, 21); tree(b, LAB[0] + 11, LAB[2] + 5, 1.2, 22);
  // ---- TENT ----
  tent(b, TENT[0], TENT[2] - 14);
  const ground = lam("fairDirt", () => ({ map: dirtTex() }));
  const fair = new THREE.CircleGeometry(22, 40); fair.rotateX(-Math.PI / 2);
  b.add(fair, ground, new THREE.Matrix4().makeTranslation(TENT[0], 0.012, TENT[2]));
  for (const [tx, tz, s, sd] of [[-16, -20, 1.2, 31], [17, -22, 1.4, 32], [-20, 6, 1.1, 33], [21, 8, 1.3, 34]] as const) tree(b, TENT[0] + tx, TENT[2] + tz, s, sd);
  // ---- MOTEL ----
  const mf = lam("motelFront", () => ({ map: motelFront() })), mw = lam("motelWall", () => ({ color: "#e9d6b0" }));
  const mm = new THREE.Matrix4().makeTranslation(MOTEL[0], 0, MOTEL[2] - 8);
  b.add(quad(V(-16, 0, 4), V(16, 0, 4), V(16, 3.6, 4), V(-16, 3.6, 4)), mf, mm);
  box(b, mw, -16, 16, 0, 3.58, -4, 3.98, 0, [MOTEL[0], 0, MOTEL[2] - 8]);
  box(b, lam("motelRoof", () => ({ color: "#b85a3c" })), -16.6, 16.6, 3.6, 3.95, -4.6, 6.2, 0, [MOTEL[0], 0, MOTEL[2] - 8]);
  for (let i = 0; i < 9; i++) box(b, lam("trimWhite", () => ({ color: "#f4efe4" })), -16 + i * 4 - 0.08, -16 + i * 4 + 0.08, 0, 3.6, 5.9, 6.06, 0, [MOTEL[0], 0, MOTEL[2] - 8]);
  const desert = lam("desertSand", () => ({ color: "#d9b07a" }));
  b.add(quad(V(MOTEL[0] - 300, 0.01, MOTEL[2] + 60), V(MOTEL[0] + 300, 0.01, MOTEL[2] + 60), V(MOTEL[0] + 300, 0.01, MOTEL[2] - 300), V(MOTEL[0] - 300, 0.01, MOTEL[2] - 300), 60, 60), desert);
  b.add(quad(V(MOTEL[0] - 300, 0.02, MOTEL[2] + 8), V(MOTEL[0] + 300, 0.02, MOTEL[2] + 8), V(MOTEL[0] + 300, 0.02, MOTEL[2] + 2), V(MOTEL[0] - 300, 0.02, MOTEL[2] + 2), 100, 1), lam("roadNew", () => ({ map: asphalt(false) })));
  // sign pole
  cyl(b, lam("signPole", () => ({ color: "#5a5f68" })), MOTEL[0] + 18, 0, MOTEL[2] + 0.5, 0.15, 7.5, 10);
  // saguaro-ish cacti and desert buttes
  const cactus = lam("cactus", () => ({ color: "#5e8f4a" }));
  for (const [cx0, cz0, s] of [[-24, 12, 1], [26, -12, 1.2], [-34, -18, 0.9], [44, 14, 1.1], [-60, -25, 1.3], [70, -30, 1.0]] as const) {
    const cx = MOTEL[0] + cx0, cz = MOTEL[2] + cz0;
    cyl(b, cactus, cx, 0, cz, 0.35 * s, 4 * s, 10);
    for (const sd of [-1, 1]) { cyl(b, cactus, cx + sd * 0.8 * s, 1.6 * s, cz, 0.22 * s, 1.6 * s, 8); box(b, cactus, -0.8 * s, 0, 1.5 * s, 1.8 * s, -0.15 * s, 0.15 * s, sd > 0 ? Math.PI : 0, [cx, 0, cz]); }
  }
  for (const [mx, mz, w, d, h] of [[-70, -150, 80, 55, 26], [75, -175, 100, 65, 32], [-10, -230, 120, 70, 38]] as const) mesa(b, MOTEL[0] + mx, MOTEL[2] + mz, w, d, h);
  // ---- STREET (present day) ----
  const sr = lam("roadNew", () => ({ map: asphalt(false) }));
  b.add(quad(V(STREET[0] - 6, 0.02, STREET[2] + 200), V(STREET[0] + 6, 0.02, STREET[2] + 200), V(STREET[0] + 6, 0.02, STREET[2] - 200), V(STREET[0] - 6, 0.02, STREET[2] - 200), 2, 40), sr);
  const walk = lam("sidewalk", () => ({ color: "#d9d2c4" }));
  for (const s of [-1, 1]) box(b, walk, -3, 3, 0, 0.15, -200, 200, 0, [STREET[0] + s * 9, 0, STREET[2]]);
  const shops: [string, string][] = [["#b5603f", "#2f6a43"], ["#d8a95f", "#c0353a"], ["#a9553a", "#3f6fb5"], ["#cc9a6c", "#8c3b4a"], ["#e2c49a", "#2f5f6a"], ["#b85a3c", "#d9a441"]];
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
    const z = STREET[2] - 60 + i * 12, [wall, aw] = shops[(i + (s > 0 ? 3 : 0)) % 6], h = 7 + ((i * 3) % 3);
    const front = lam(`shop${i}${s}`, () => ({ map: shopFront(`shop${i}${s}`, wall, aw) }));
    const sideM = lam(`shopSide${wall}`, () => ({ color: wall }));
    const x = STREET[0] + s * 18;
    box(b, sideM, -6, 6, 0, h, -5.9, 5.9, 0, [x, 0, z]);
    const fx = x - s * 6.02;
    b.add(s < 0 ? quad(V(fx, 0, z + 5.9), V(fx, 0, z - 5.9), V(fx, h, z - 5.9), V(fx, h, z + 5.9)) : quad(V(fx, 0, z - 5.9), V(fx, 0, z + 5.9), V(fx, h, z + 5.9), V(fx, h, z - 5.9)), front);
    box(b, lam("cornice", () => ({ color: "#efe3c8" })), -6.2, 6.2, h, h + 0.5, -6, 6, 0, [x, 0, z]);
  }
  // plinth for the statue (in the middle of a small plaza at the street's end)
  const plz = lam("plaza", () => ({ color: "#cfc6b6" }));
  const pc = new THREE.CircleGeometry(5, 32); pc.rotateX(-Math.PI / 2);
  b.add(pc, plz, new THREE.Matrix4().makeTranslation(PLINTH[0], 0.03, PLINTH[2]));
  box(b, lam("plinthStone", () => ({ map: stoneHD("plinthStone") })), -0.8, 0.8, 0, PLINTH_TOP, -0.8, 0.8, 0, PLINTH);
  box(b, lam("trimStone", () => ({ color: "#efe3c8" })), -0.95, 0.95, PLINTH_TOP - 0.15, PLINTH_TOP, -0.95, 0.95, 0, PLINTH);
  for (const [tx, tz] of [[-8, -14], [8, -14]] as const) tree(b, STREET[0] + tx, STREET[2] + tz, 1.1, tx + 50);
  b.build(root);

  // ---- unlit / glowing bits (not batched) ----
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: neonStar(), transparent: true, color: new THREE.Color(3.2, 0.9, 1.4), depthWrite: false, fog: false }));
  neon.position.set(MOTEL[0] + 18, 8.6, MOTEL[2] + 0.6); neon.layers.set(NOINK);
  root.add(neon);
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 0.3), lam("signBoard", () => ({ color: "#2f3a5a" })));
  board.position.set(MOTEL[0] + 18, 8.6, MOTEL[2] + 0.35); board.castShadow = true;
  root.add(board);
  // bunting over the fair and the street: little triangles on strings
  const pennant = new THREE.BufferGeometry();
  pennant.setAttribute("position", new THREE.Float32BufferAttribute([-0.18, 0, 0, 0.18, 0, 0, 0, -0.42, 0], 3));
  pennant.computeVertexNormals();
  const runs: [V3, V3, number][] = [
    [[TENT[0] - 8, 4.2, TENT[2] + 3], [TENT[0] + 8, 4.2, TENT[2] + 3], 1.4],
    [[STREET[0] - 12, 6.2, STREET[2] - 20], [STREET[0] + 12, 6.2, STREET[2] - 20], 1.6],
    [[STREET[0] - 12, 6.2, STREET[2] - 2], [STREET[0] + 12, 6.2, STREET[2] - 2], 1.6],
    [[STREET[0] - 12, 6.2, STREET[2] + 16], [STREET[0] + 12, 6.2, STREET[2] + 16], 1.6],
  ];
  const cols = ["#d23b3b", "#f3d35a", "#3f6fb5", "#f7f1e1", "#2f8a4f"].map((c) => new THREE.Color(c));
  let n = 0;
  for (const [a, c, sag] of runs) n += Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2]) / 0.7);
  const im = new THREE.InstancedMesh(pennant, lam("pennant", () => ({ side: THREE.DoubleSide })), n);
  let k = 0;
  const m4 = new THREE.Matrix4();
  for (const [a, c, sag] of runs) {
    const cnt = Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2]) / 0.7);
    for (let i = 0; i < cnt; i++) {
      const u = (i + 0.5) / cnt;
      m4.makeRotationY(Math.atan2(-(c[2] - a[2]), c[0] - a[0])).setPosition(a[0] + (c[0] - a[0]) * u, a[1] - sag * 4 * u * (1 - u), a[2] + (c[2] - a[2]) * u);
      im.setMatrixAt(k, m4); im.setColorAt(k, cols[k % 5]); k++;
    }
  }
  im.castShadow = true;
  root.add(im);
};

/** the 1940s pickup truck as a posable group: body, cab, fenders, two headlights that can pop off, four wheels */
export class Truck {
  g = new THREE.Group();
  lights: THREE.Mesh[] = [];
  wheels: THREE.Mesh[] = [];
  constructor(parent: THREE.Object3D) {
    const paint = lam("truckPaint", () => ({ color: "#3f7fb0" })), dark = lam("truckDark", () => ({ color: "#2b2d33" }));
    const chrome = lam("truckChrome", () => ({ color: "#d9dde0" })), glass = lam("truckGlass", () => ({ color: "#9cc3e0" }));
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; this.g.add(m); return m;
    };
    // the truck points along local +x
    add(new THREE.BoxGeometry(1.9, 0.75, 1.55), paint, 1.35, 0.95, 0);        // hood
    add(new THREE.BoxGeometry(1.25, 1.35, 1.65), paint, 0.0, 1.25, 0);        // cab
    add(new THREE.BoxGeometry(1.1, 0.55, 1.6), glass, 0.05, 1.62, 0);         // windows band
    add(new THREE.BoxGeometry(1.3, 0.12, 1.7), paint, 0.0, 1.98, 0);          // roof lip
    add(new THREE.BoxGeometry(2.2, 0.6, 1.75), paint, -1.75, 0.85, 0);        // bed
    add(new THREE.BoxGeometry(2.1, 0.08, 1.6), dark, -1.75, 1.16, 0);         // bed floor
    add(new THREE.BoxGeometry(0.12, 0.7, 1.5), chrome, 2.32, 0.85, 0);        // grille
    add(new THREE.BoxGeometry(4.9, 0.14, 1.9), dark, 0.05, 0.55, 0);          // running boards / chassis
    add(new THREE.BoxGeometry(0.16, 0.16, 1.95), chrome, 2.46, 0.5, 0);       // front bumper
    add(new THREE.BoxGeometry(0.14, 0.14, 1.85), chrome, -2.9, 0.55, 0);      // rear bumper
    for (const s of [-1, 1]) {
      const fender = new THREE.CylinderGeometry(0.62, 0.62, 0.32, 16, 1, false, 0, Math.PI); fender.rotateX(Math.PI / 2); fender.rotateZ(-Math.PI / 2);
      add(fender.clone(), paint, 1.45, 0.55, s * 0.85);
      add(fender.clone(), paint, -1.75, 0.55, s * 0.85);
      const hl = add(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 16).rotateZ(Math.PI / 2), chrome, 2.25, 1.22, s * 0.62);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.4) }));
      lens.position.set(0.09, 0, 0); hl.add(lens);
      this.lights.push(hl);
    }
    for (const [x, z] of [[1.45, 0.82], [1.45, -0.82], [-1.75, 0.82], [-1.75, -0.82]] as const) {
      const w = add(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 18).rotateX(Math.PI / 2), dark, x, 0.42, z);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 12).rotateX(Math.PI / 2), chrome); w.add(hub);
      this.wheels.push(w);
    }
    parent.add(this.g);
  }
  /** x along the road, wobble 0..1 (how drunk the steering is), pop 0..1 (headlights flying off), t seconds */
  pose(x: number, z: number, yaw: number, pop: number, t: number, wobble: number) {
    this.g.position.set(x, 0.02 * Math.sin(t * 20), z);
    this.g.rotation.set(0, yaw + wobble * 0.18 * Math.sin(t * 3.1), 0.012 * Math.sin(t * 17));
    this.lights.forEach((l, i) => {
      const s = i ? 1 : -1, u = Math.min(1, pop);
      const air = u > 0 ? u : 0;
      l.position.set(2.25 + 1.6 * air, 1.22 + 2.2 * air - 3.6 * air * air, s * (0.62 + 1.2 * air));
      l.rotation.set(air * 6 * s, 0, air * 4);
      l.visible = air < 0.98;
    });
    this.wheels.forEach((w) => { w.rotation.z = -x / 0.42; });
  }
}
