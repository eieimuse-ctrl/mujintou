// 20日目〜：元の島と向こうの島をつなぐ巨大クジラ。頭は向こうの島の浜に、しっぽは元の島の浜にのせている。
// 背中は道になっていて、島民が歩いて行き来する（両はしは低く、浜からそのまま乗れる。まんなかは高い）。
// 置き場所：探検隊の野営地や大きな舟から離れた、両方の島の平らな砂浜どうしを結ぶ線（元の島の中心から見て横に -152）。
export const WHALE_DAY = 20;
const FC = Math.hypot(1890, 1380), UX = 1890 / FC, UZ = -1380 / FC;
export const along = (d, l = 0) => ({ x: UX * d - UZ * l, z: UZ * d + UX * l }); // 元の島の中心からの距離 d・横 l
const LANE = -152, HEAD_D = 2010, TAIL_D = 248;
const HEAD = along(HEAD_D, LANE), TAIL = along(TAIL_D, LANE);
export const WHALE = { from: HEAD, to: TAIL, W: 60, H: 26 };
const SEA = 0.45, E = 0.03, RAMP = 0.14, FLUKE = 16; // 両はしの高さ（E）は浜とほぼ同じ。坂の1段は1より低い
const G = (() => { const dx = TAIL.x - HEAD.x, dz = TAIL.z - HEAD.z, L = Math.hypot(dx, dz); return { ax: HEAD.x, az: HEAD.z, ux: dx / L, uz: dz / L, L }; })();
export const WHALE_LEN = G.L;
// 体の形：s は 0＝頭のはし・1＝しっぽのはし。h は高さ（H に対する割合）、w は半分の幅（W に対する割合）
function prof(s) {
  const h = s < RAMP ? E + (1 - E) * (s / RAMP) : s > 1 - RAMP ? E + (1 - E) * ((1 - s) / RAMP) : 1;
  const w = s < 0.12 ? 0.7 + 0.3 * (s / 0.12) : s < 0.7 ? 1 : 1 - 0.65 * ((s - 0.7) / 0.3);
  return { h, w };
}
const NSEG = Math.ceil(G.L / 9), SEG = G.L / NSEG;
const segOf = (s) => Math.min(NSEG - 1, Math.max(0, Math.floor(s * NSEG)));
const segProf = (s) => prof((segOf(s) + 0.5) / NSEG); // 背中は区切りごとに同じ高さ（見た目の箱と合わせる）
export const roadHalf = (s) => Math.min(8, 2 * WHALE.W * segProf(s).w * 0.3) / 2; // 背中の道の半分の幅
const local = (x, z) => { const dx = x - G.ax, dz = z - G.az; return { lx: dx * G.ux + dz * G.uz, lat: -dx * G.uz + dz * G.ux }; };
const world = (lx, lat) => ({ x: G.ax + G.ux * lx - G.uz * lat, z: G.az + G.uz * lx + G.ux * lat });
const SNOUT = 3; // 頭のはしの、浜にのせたあご
const EYES = [-1, 1].map((sd) => ({ lx: 11, lz: sd * 18 })); // 目（頭の上にのっている）
// フジツボ（まんなかの高い所だけ。背中の道の上にはつけない）。見た目とぶつかり判定で同じものを使う
const BARN = (() => {
  let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  const out = [];
  for (let i = 0; i < NSEG; i++) {
    const sx = (i + 0.5) / NSEG, a = rnd(), b = rnd(), c = rnd();
    if (sx < 0.25 || sx > 0.75 || a >= 0.2) continue;
    const P = prof(sx), w = 2 * WHALE.W * P.w, rh = roadHalf(sx), room = w * 0.35 - rh - 2;
    if (room <= 0.5) continue;
    out.push({ lx: sx * G.L + (b - 0.5) * SEG * 0.5, lz: (c < 0.5 ? -1 : 1) * (rh + 1.8 + room * ((c * 2) % 1)), top: WHALE.H * P.h });
  }
  return out;
})();
const topLocal = (lx) => WHALE.H * segProf(Math.max(0, Math.min(1, lx / G.L))).h;
// 歩ける面の高さ（クジラの上でなければ null）：体の上・浜にのせたあご・浜にのせた尾びれ。背中の道は 0.2 高い
export function whaleSurfaceAt(x, z) {
  const { lx, lat } = local(x, z);
  if (lx >= -SNOUT && lx < 0) return Math.abs(lat) <= WHALE.W * 0.62 ? SEA + topLocal(0) : null;
  if (lx >= 0 && lx <= G.L) {
    const s = lx / G.L;
    if (Math.abs(lat) > WHALE.W * segProf(s).w) return null;
    return SEA + topLocal(lx) + (Math.abs(lat) < roadHalf(s) ? 0.2 : 0);
  }
  if (lx > G.L && lx <= G.L + FLUKE) return Math.abs(lat) <= WHALE.W * 0.45 ? SEA + WHALE.H * E : null;
  return null;
}
export const whaleTopAt = whaleSurfaceAt;
// 背中の上で、島民が立ってよい所（はしに寄りすぎない・フジツボに重ならない・両はしの坂はさける）
export function backOk(x, z) {
  const { lx, lat } = local(x, z), s = lx / G.L;
  if (s < RAMP || s > 1 - RAMP) return false;
  if (Math.abs(lat) > WHALE.W * segProf(s).w * 0.72) return false;
  for (const b of BARN) if (Math.abs(b.lx - lx) < 2.6 && Math.abs(b.lz - lat) < 2.6) return false;
  return true;
}
// 陸や海の上で、クジラの体・あご・尾びれに重なる所（margin だけ広げて調べる）
export function underWhale(x, z, margin = 2) {
  const { lx, lat } = local(x, z);
  if (lx < -SNOUT - margin || lx > G.L + FLUKE + margin) return false;
  if (lx < 0) return Math.abs(lat) < WHALE.W * 0.7 + margin;
  if (lx > G.L) return Math.abs(lat) < WHALE.W * 0.45 + margin;
  return Math.abs(lat) < WHALE.W * segProf(lx / G.L).w + 0.6 + margin; // おなかの白い帯が 0.6 はみ出す
}
// 背中の上の点：s（0＝頭・1＝しっぽ）と横 l
export const onBack = (s, l = 0) => world(s * G.L, l);
// 乗り降りの場所：浜の、クジラの外（向こうの島の側＝頭、元の島の側＝しっぽ）。ここから背中の道へまっすぐ乗る
export const BOARD = { far: world(-SNOUT - 9, 0), main: world(G.L + FLUKE + 8, 0) };
// 21日目〜：クジラの中の部屋への入口。口の玄関（あごの上、口の線の左右）と、しっぽの勝手口（浜にのせた尾びれの上の左右）。
// まんなかの背中の道はふさがない。島民はここから、中の自分の部屋へおりていく（js/adventure.js）
const DOOR_TAIL = { lx: G.L + 7, lat: 13 }, DOOR_MOUTH = { lx: -1.4, lat: 12 };
export const DOORS = {
  tail: [-1, 1].map((sd) => ({ ...world(DOOR_TAIL.lx, sd * DOOR_TAIL.lat), y: SEA + WHALE.H * E })),
  mouth: [-1, 1].map((sd) => ({ ...world(DOOR_MOUTH.lx, sd * DOOR_MOUTH.lat), y: SEA + topLocal(0) })),
};
// world.addBuildingMesh に渡す形（ローカル座標。+x が頭→しっぽ）
export function whaleBuilding({ rooms = false } = {}) {
  const W = WHALE.W, H = WHALE.H, boxes = [];
  const box = (x, y, z, w, h, d, c) => boxes.push({ p: [x, y, z], s: [w, h, d], c });
  for (let i = 0; i < NSEG; i++) {
    const sx = (i + 0.5) / NSEG, P = prof(sx), x = sx * G.L, top = H * P.h, w = 2 * W * P.w;
    box(x, (top - 26) / 2, 0, SEG + 0.3, top + 26, w, '#3c5a82');
    box(x, top + 0.05, 0, SEG + 0.3, 0.3, Math.min(8, w * 0.3), '#7f9cbf'); // 背中の道
    box(x, top * 0.35, 0, SEG + 0.3, top * 0.4, w + 1.2, '#dfe6ee'); // おなかの白
  }
  for (const b of BARN) box(b.lx, b.top + 0.5, b.lz, 2.2, 1.2, 2.2, '#d8d2c4'); // フジツボ
  // 頭：浜にあごをのせている。目は頭の上、口は前の面
  const t0 = topLocal(0);
  box(-SNOUT / 2, (t0 - 4) / 2, 0, SNOUT, t0 + 4, 2 * W * 0.62, '#3c5a82');
  box(-SNOUT + 0.6, t0 + 0.04, 0, 0.6, 0.08, 2 * W * 0.46, '#1c2a3e'); // 口（あごの上のふち）
  for (const sd of [-1, 1]) box(4, topLocal(4) + 0.04, sd * W * 0.44, 3, 0.08, 4, '#e88aa0'); // ほっぺ
  for (const e of EYES) {
    const t = topLocal(e.lx);
    box(e.lx, t + 0.7, e.lz, 2.6, 1.4, 2.6, '#ffffff');
    box(e.lx - 0.6, t + 1.0, e.lz, 1.5, 1.0, 1.5, '#1c1a2e');
    box(e.lx - 0.9, t + 1.35, e.lz + 0.3, 0.45, 0.4, 0.45, '#ffffff');
  }
  // むなびれ：海に浮かべている
  for (const sd of [-1, 1]) box(G.L * 0.18, -0.15, sd * (W + H * 0.9), H * 1.6, 0.6, H * 1.8, '#3c5a82');
  // 尾びれ：元の島の浜に、ぺたんとのせている（上も歩ける）
  const tf = H * E;
  box(G.L + FLUKE / 2, (tf - 4) / 2, 0, FLUKE, tf + 4, W * 0.9, '#3c5a82');
  box(G.L + FLUKE - 2, tf + 0.03, 0, 3, 0.1, W * 0.22, '#2a4060');
  if (rooms) {
    // 口の玄関：口の線の左右が開いていて、奥から明かりがもれている
    for (const sd of [-1, 1]) {
      const z = sd * DOOR_MOUTH.lat;
      box(DOOR_MOUTH.lx, t0 + 0.06, z, 2.9, 0.08, 7.4, '#e88aa0'); // くちびる
      box(DOOR_MOUTH.lx, t0 + 0.12, z, 2.3, 0.08, 6.4, '#1c1420');
      box(DOOR_MOUTH.lx + 0.75, t0 + 0.18, z, 0.6, 0.06, 4.6, '#ffcf6a');
    }
    // しっぽの勝手口：尾びれの上の、木の枠の四角い入口（ふたは開けて立ててある）
    for (const sd of [-1, 1]) {
      const z = sd * DOOR_TAIL.lat, x = DOOR_TAIL.lx;
      box(x, tf + 0.1, z, 5.4, 0.2, 5.8, '#8a5a34');
      box(x, tf + 0.24, z, 4.2, 0.08, 4.6, '#141a26');
      box(x - 1.3, tf + 0.3, z, 0.9, 0.06, 3.4, '#ffcf6a');
      box(x + 2.75, tf + 1.7, z, 0.3, 3.0, 4.6, '#a06a3c');
      box(x + 2.6, tf + 1.7, z, 0.06, 0.5, 0.5, '#e0c060'); // ふたの取っ手
    }
  }
  return { id: 'whale', type: 'whale', typeLabel: 'クジラ', name: '島と島をつなぐクジラ', builtDay: WHALE_DAY, note: rooms ? '小箱の笛で呼ばれた。頭は向こうの島、しっぽは元の島の浜にのせている。背中を歩いて行き来できる。中には島民みんなの部屋があって、口の玄関としっぽの勝手口から出入りする' : '小箱の笛で呼ばれた。頭は向こうの島、しっぽは元の島の浜にのせている。背中を歩いて行き来できる', x: G.ax, y: SEA, z: G.az, rot: (Math.atan2(-G.uz, G.ux) * 180) / Math.PI, boxes, spots: [], far: true };
}
// 動画用（video-tools/ep3/lib/stage.js の whale は、from・to をこの値にすると同じ場所）
export const WHALE_ENDS = { head: HEAD, tail: TAIL };
