// 20日目〜：元の島と向こうの島をつなぐ巨大クジラ（頭は向こうの島の浜、しっぽは元の島の浜）。
// 背中は道になっていて、島民が歩いて行き来する。形は動画（video-tools/ep3/lib/stage.js の whale）と同じ。
export const WHALE_DAY = 20;
const FC = Math.hypot(1890, 1380), UX = 1890 / FC, UZ = -1380 / FC;
export const along = (d, l = 0) => ({ x: UX * d - UZ * l, z: UZ * d + UX * l }); // 元の島の中心からの距離 d・横 l
const HEAD = along(2035), TAIL = along(255);
export const WHALE = { from: HEAD, to: TAIL, W: 60, H: 26 };
const G = (() => { const dx = TAIL.x - HEAD.x, dz = TAIL.z - HEAD.z, L = Math.hypot(dx, dz); return { ax: HEAD.x, az: HEAD.z, ux: dx / L, uz: dz / L, L }; })();
const SEA = 0.45;
function prof(s) {
  if (s < 0.12) { const k = Math.sqrt(Math.max(0, s) / 0.12); return { w: 0.6 + 0.4 * k, h: 0.62 + 0.38 * k }; }
  if (s < 0.7) return { w: 1, h: 1 };
  const k = (s - 0.7) / 0.3; return { w: Math.max(0.14, 1 - 0.86 * k), h: Math.max(0.2, 1 - 0.8 * k) };
}
// 背中の高さ（背中の上でなければ null）
export function whaleTopAt(x, z) {
  const dx = x - G.ax, dz = z - G.az, s = (dx * G.ux + dz * G.uz) / G.L, lat = -dx * G.uz + dz * G.ux;
  if (s < 0 || s > 1) return null;
  const P = prof(s);
  if (Math.abs(lat) > WHALE.W * P.w * 0.8) return null;
  return SEA + WHALE.H * P.h;
}
// 背中の上の点：s（0＝頭・1＝しっぽ）と横 l
export function onBack(s, l = 0) {
  const x = G.ax + G.ux * s * G.L - G.uz * l, z = G.az + G.uz * s * G.L + G.ux * l;
  return { x, z };
}
export const WHALE_LEN = G.L;
// world.addBuildingMesh に渡す形（ローカル座標。+x が頭→しっぽ）
export function whaleBuilding() {
  const W = WHALE.W, H = WHALE.H, boxes = [], N = Math.ceil(G.L / 18), seg = G.L / N;
  const box = (x, y, z, w, h, d, c) => boxes.push({ p: [x, y, z], s: [w, h, d], c });
  let r = 7;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let i = 0; i < N; i++) {
    const sx = (i + 0.5) / N, P = prof(sx), x = sx * G.L, top = H * P.h, w = 2 * W * P.w;
    box(x, (top - 26) / 2, 0, seg + 0.6, top + 26, w, '#3c5a82');
    box(x, top + 0.05, 0, seg + 0.6, 0.3, Math.min(8, w * 0.3), '#7f9cbf'); // 背中の道
    box(x, top * 0.35, 0, seg + 0.6, top * 0.4, w + 1.2, '#dfe6ee'); // おなかの白
    if (rnd() < 0.35) box(x + (rnd() - 0.5) * seg, top + 0.5, (rnd() - 0.5) * w * 0.7, 2.2, 1.2, 2.2, '#d8d2c4'); // フジツボ
  }
  const HL = Math.min(G.L * 0.06, 110);
  box(-HL * 0.12, H * 0.42, 0, HL * 0.3, H * 0.84, 2 * W * 0.7, '#3c5a82');
  box(-HL * 0.25, H * 0.3, 0, HL * 0.12, H * 0.6, 2 * W * 0.5, '#3c5a82');
  for (const sd of [-1, 1]) {
    const side = (x) => sd * (W * prof(x / G.L).w + 1.0), ez = side(HL * 0.6);
    box(HL * 0.55, H * 0.6, ez, H * 0.5, H * 0.5, 2.4, '#ffffff');
    box(HL * 0.6, H * 0.6, ez + sd * 0.5, H * 0.28, H * 0.32, 2.4, '#1c1a2e');
    box(HL * 0.62, H * 0.7, ez + sd * 0.9, H * 0.09, H * 0.09, 2.4, '#ffffff');
    box(HL * 0.25, H * 0.3, side(HL * 0.25) + sd * 0.3, HL * 0.9, H * 0.07, 2.4, '#1c2a3e');
    box(HL * 0.35, H * 0.44, side(HL * 0.35) + sd * 0.6, H * 0.4, H * 0.12, 2.4, '#e88aa0');
    box(HL * 1.6, H * 0.3, sd * (W + H * 0.9), H * 1.6, H * 0.14, H * 1.8, '#3c5a82');
  }
  box(G.L + H * 0.8, H * 0.18, 0, H * 1.6, H * 0.14, W * 3.4, '#3c5a82');
  box(G.L + H * 1.5, H * 0.18, 0, H * 0.4, H * 0.15, W * 0.6, '#2a4060');
  return { id: 'whale', type: 'whale', typeLabel: 'クジラ', name: '島と島をつなぐクジラ', builtDay: WHALE_DAY, note: '小箱の笛で呼ばれた。背中を歩いて、元の島と向こうの島を行き来できる', x: G.ax, y: SEA, z: G.az, rot: (Math.atan2(-G.uz, G.ux) * 180) / Math.PI, boxes, spots: [], far: true };
}
