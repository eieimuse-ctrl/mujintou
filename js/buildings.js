// 建物の定義（箱の組み合わせ）と、state.json の buildings を島の上に配置する処理。
// Three.js には依存しない。描画側は boxes を、シミュレーション側は spots / 敷地を使う。
//
// ローカル座標：+z が「正面」。rot（度）は上から見た回転で、0=南向き / 90=東向き / 180=北向き / 270=西向き。

import { N, CELL } from './terrain.js';

const WOOD = '#8f5f38';
const WOOD_DARK = '#5e3d24';
const WOOD_LIGHT = '#b98952';
const WALL = '#e2c391';
const THATCH_A = '#d8b052';
const THATCH_B = '#b98c3a';
const SOIL = '#6a4427';
const SOIL_LIGHT = '#82552f';
const LEAF_A = '#4fae4a';
const LEAF_B = '#86cc4e';
const GLASS = '#8fdcec';
const RED = '#d9503f';
const WHITE = '#f4efe2';

const box = (x, y, z, w, h, d, c) => ({ p: [x, y, z], s: [w, h, d], c });

function hut() {
  const b = [];
  b.push(box(0, 0.2, 0, 5.6, 0.4, 5.6, WOOD_DARK));
  b.push(box(0, 1.7, 0, 4.6, 2.6, 4.6, WALL));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.push(box(sx * 2.3, 1.75, sz * 2.3, 0.55, 2.7, 0.55, WOOD));
  b.push(box(0, 1.35, 2.32, 1.2, 1.9, 0.12, WOOD_DARK)); // 扉
  b.push(box(0.35, 1.3, 2.4, 0.15, 0.15, 0.1, THATCH_A)); // 取っ手
  b.push(box(1.45, 1.95, 2.32, 0.8, 0.8, 0.12, GLASS));
  b.push(box(2.32, 1.95, -0.2, 0.12, 0.8, 1.0, GLASS));
  b.push(box(-2.32, 1.95, 0.4, 0.12, 0.8, 1.0, GLASS));
  // 段々のかやぶき屋根
  const roof = [
    [6.2, THATCH_B],
    [5.2, THATCH_A],
    [4.0, THATCH_B],
    [2.8, THATCH_A],
    [1.4, THATCH_B],
  ];
  roof.forEach(([w, c], n) => b.push(box(0, 3.3 + n * 0.6, 0, w, 0.6, w, c)));
  // 軒先のたきぎ
  b.push(box(-1.7, 0.65, 2.75, 1.0, 0.5, 0.5, WOOD));
  b.push(box(-1.7, 1.05, 2.75, 0.7, 0.35, 0.5, WOOD_LIGHT));
  return {
    label: '小屋',
    boxes: b,
    height: 6.4,
    footprint: { x0: -3.1, x1: 3.1, z0: -3.1, z1: 3.1 },
    spots: [
      { x: 0.6, z: 4.6, fx: 0, fz: 0, jobs: ['料理人', '大工'], label: '小屋' },
      { x: 4.6, z: 0.4, fx: 0, fz: 0.4, jobs: ['大工'], label: '小屋' },
      { x: -4.6, z: -0.4, fx: 0, fz: -0.4, jobs: ['大工'], label: '小屋' },
    ],
  };
}

function field() {
  const b = [];
  b.push(box(0, 0.15, 0, 9.4, 0.3, 7.4, SOIL));
  const rows = [-2.55, -0.85, 0.85, 2.55];
  rows.forEach((z, r) => {
    b.push(box(0, 0.42, z, 8.4, 0.25, 0.85, SOIL_LIGHT));
    for (let n = 0; n < 6; n++) {
      const x = -3.5 + n * 1.4;
      const tall = (n + r) % 3 === 0;
      b.push(box(x, 0.8 + (tall ? 0.15 : 0), z, 0.55, 0.5 + (tall ? 0.3 : 0), 0.55, (n + r) % 2 ? LEAF_A : LEAF_B));
      if ((n * 3 + r) % 4 === 0) b.push(box(x + 0.2, 1.0, z + 0.15, 0.3, 0.3, 0.3, RED));
    }
  });
  // 柵（正面は開けておく）
  for (const x of [-4.7, 0, 4.7]) b.push(box(x, 0.6, -3.7, 0.3, 1.2, 0.3, WOOD_LIGHT));
  for (const x of [-4.7, 4.7]) for (const z of [0, 3.7]) b.push(box(x, 0.6, z, 0.3, 1.2, 0.3, WOOD_LIGHT));
  b.push(box(0, 0.85, -3.7, 9.4, 0.18, 0.18, WOOD_LIGHT));
  for (const x of [-4.7, 4.7]) b.push(box(x, 0.85, 0, 0.18, 0.18, 7.4, WOOD_LIGHT));
  // かかし
  b.push(box(3.4, 1.3, -2.9, 0.22, 2.4, 0.22, WOOD));
  b.push(box(3.4, 1.9, -2.9, 1.8, 0.22, 0.22, WOOD));
  b.push(box(3.4, 2.75, -2.9, 0.75, 0.6, 0.6, WALL));
  b.push(box(3.4, 3.15, -2.9, 1.3, 0.2, 1.1, THATCH_A));
  return {
    label: '畑',
    boxes: b,
    height: 3.4,
    footprint: { x0: -4.9, x1: 4.9, z0: -3.9, z1: 3.9 },
    spots: [
      { x: -2.2, z: 5.0, fx: -2.2, fz: 0, jobs: ['農家'], label: '畑' },
      { x: 2.4, z: 5.0, fx: 2.4, fz: 0, jobs: ['農家'], label: '畑' },
      { x: 6.2, z: -0.6, fx: 0, fz: -0.6, jobs: ['農家'], label: '畑' },
    ],
  };
}

export const PIER_DECK_Y = 1.35;
function pier() {
  const L = 18;
  const b = [];
  const top = PIER_DECK_Y;
  for (let z = -2; z < L; z++) {
    b.push(box(0, top - 0.14, z + 0.5, 2.7, 0.28, 0.92, z % 2 ? WOOD_LIGHT : WOOD));
  }
  for (let z = 1; z <= L; z += 4.25) {
    for (const sx of [-1, 1]) b.push(box(sx * 1.35, (top - 4) / 2 + 0.35, z, 0.45, top + 4.7, 0.45, WOOD_DARK));
  }
  // 係留ぐい と ロープ
  b.push(box(-1.35, top + 0.7, L - 0.2, 0.5, 0.5, 0.5, WHITE));
  // 小舟
  const bz = L - 6;
  b.push(box(2.9, 0.55, bz, 1.7, 0.7, 4.2, RED));
  b.push(box(2.9, 0.62, bz + 2.5, 1.1, 0.56, 0.9, RED));
  b.push(box(2.9, 0.93, bz, 1.2, 0.12, 3.6, WOOD_LIGHT));
  b.push(box(2.9, 1.05, bz - 0.6, 1.5, 0.14, 0.4, WOOD));
  return {
    label: '桟橋',
    boxes: b,
    height: 2.4,
    absoluteY: true,
    snapToCell: true,
    deck: { x0: -0.95, x1: 0.95, z0: -2.2, z1: L, y: top },
    spots: [
      { x: 0, z: L - 0.9, fx: 0, fz: L + 6, jobs: ['漁師'], label: '桟橋', spread: 0 },
      { x: 0, z: L - 5, fx: -6, fz: L - 5, jobs: ['漁師'], label: '桟橋', spread: 0 },
      { x: 0, z: L - 9, fx: 6, fz: L - 9, jobs: ['漁師'], label: '桟橋', spread: 0 },
    ],
  };
}

function watchtower() {
  const b = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.push(box(sx * 1.35, 3.3, sz * 1.35, 0.42, 6.6, 0.42, WOOD));
  for (const s of [-1, 1]) {
    b.push(box(0, 2.3, s * 1.35, 2.7, 0.24, 0.24, WOOD_DARK));
    b.push(box(s * 1.35, 4.3, 0, 0.24, 0.24, 2.7, WOOD_DARK));
  }
  b.push(box(0, 6.7, 0, 3.8, 0.4, 3.8, WOOD_LIGHT));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.push(box(sx * 1.7, 8.0, sz * 1.7, 0.28, 2.3, 0.28, WOOD));
  for (const s of [-1, 1]) {
    b.push(box(0, 7.8, s * 1.7, 3.6, 0.2, 0.2, WOOD_DARK));
    b.push(box(s * 1.7, 7.8, 0, 0.2, 0.2, 3.6, WOOD_DARK));
  }
  b.push(box(0, 9.3, 0, 4.6, 0.45, 4.6, THATCH_B));
  b.push(box(0, 9.75, 0, 3.2, 0.45, 3.2, THATCH_A));
  b.push(box(0, 10.15, 0, 1.6, 0.4, 1.6, THATCH_B));
  // はしご
  for (const sx of [-0.45, 0.45]) b.push(box(sx, 3.3, 1.75, 0.16, 6.6, 0.16, WOOD_LIGHT));
  for (let y = 0.7; y < 6.5; y += 0.85) b.push(box(0, y, 1.75, 0.9, 0.14, 0.14, WOOD_LIGHT));
  // 旗
  b.push(box(1.7, 11.0, -1.7, 0.16, 2.4, 0.16, WOOD_DARK));
  b.push(box(2.35, 11.7, -1.7, 1.2, 0.7, 0.1, RED));
  return {
    label: '見張り台',
    boxes: b,
    height: 12.2,
    footprint: { x0: -2.1, x1: 2.1, z0: -2.1, z1: 2.3 },
    spots: [
      { x: 0, z: 3.8, fx: 0, fz: 0, jobs: ['探検家'], label: '見張り台' },
      { x: 3.8, z: 0, fx: 9, fz: 0, jobs: ['探検家'], label: '見張り台' },
    ],
  };
}

// 未対応の type は立て札で代用する（データの打ち間違いで島が壊れないように）
function signpost() {
  return {
    label: '立て札',
    boxes: [box(0, 0.9, 0, 0.3, 1.8, 0.3, WOOD), box(0, 1.9, 0.05, 1.8, 1.0, 0.2, WOOD_LIGHT), box(0, 1.9, 0.17, 1.2, 0.2, 0.05, WOOD_DARK)],
    height: 2.6,
    footprint: { x0: -0.6, x1: 0.6, z0: -0.6, z1: 0.6 },
    spots: [{ x: 0, z: 2.4, fx: 0, fz: 0, jobs: [], label: '立て札' }],
  };
}

// 砂と石の蒸留装置：石のかまど＋海水の鍋＋竹の管＋受けのつぼ
function still() {
  const b = [];
  const STONE = '#8d8f97', STONE_D = '#6f717a', SAND = '#e3cf96', POT = '#5a5f6b', WATER = '#7fc3e6', BAMBOO = '#a7b35a';
  b.push(box(0, 0.15, 0, 3.2, 0.3, 2.4, SAND));
  for (const [x, z] of [[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.7], [0.9, 0.7], [0, -0.85], [0, 0.85], [-1.05, 0], [1.05, 0]]) b.push(box(x, 0.55, z, 0.55, 0.6, 0.55, (x + z) % 2 ? STONE : STONE_D));
  b.push(box(0, 0.5, 0, 0.9, 0.3, 0.9, '#e4572e')); // 火
  b.push(box(0, 1.15, 0, 1.5, 0.7, 1.5, POT));
  b.push(box(0, 1.52, 0, 1.2, 0.06, 1.2, WATER));
  b.push(box(0, 1.75, 0, 1.6, 0.12, 1.6, POT)); // ふた
  b.push(box(1.05, 1.85, 0, 1.3, 0.16, 0.16, BAMBOO)); // 管
  b.push(box(1.75, 1.2, 0, 0.16, 1.2, 0.16, BAMBOO));
  b.push(box(1.75, 0.45, 0, 0.7, 0.6, 0.7, '#b07a44')); // 受けのつぼ
  b.push(box(1.75, 0.77, 0, 0.5, 0.05, 0.5, WATER));
  return {
    label: '蒸留装置',
    boxes: b,
    height: 2.2,
    footprint: { x0: -1.7, x1: 2.2, z0: -1.3, z1: 1.3 },
    spots: [
      { x: 0, z: 2.3, fx: 0, fz: 0, jobs: ['料理人', '大工'], label: '蒸留装置' },
      { x: 2.6, z: 1.4, fx: 1.75, fz: 0, jobs: ['料理人'], label: '蒸留装置' },
    ],
  };
}

// 昔の住人の跡：くずれた小屋（柱と崩れた屋根）、炭になった焚き火、石の道具
function ruins() {
  const b = [];
  const OLD = '#6e5a44', OLD_D = '#4f4032', MOSS = '#4f7a3a', ASH = '#3b3631', STONE = '#8d8f97';
  b.push(box(0, 0.15, 0, 6.0, 0.3, 5.0, OLD_D));
  for (const [x, z, h] of [[-2.6, -2.1, 2.6], [2.6, -2.1, 1.6], [-2.6, 2.1, 1.1], [2.6, 2.1, 2.2]]) b.push(box(x, 0.3 + h / 2, z, 0.5, h, 0.5, OLD));
  b.push(box(-0.6, 2.4, -1.2, 4.6, 0.3, 2.6, OLD)); // 傾いた屋根の残り
  b.push(box(1.4, 0.55, 1.0, 2.6, 0.5, 1.2, OLD_D)); // 崩れた屋根
  b.push(box(-2.2, 0.45, -0.2, 1.2, 0.3, 1.2, MOSS));
  b.push(box(1.0, 0.6, -0.9, 0.8, 0.12, 0.8, MOSS));
  // 炭になった焚き火
  for (const [x, z] of [[-0.6, 3.6], [0.6, 3.6], [0, 3.0], [0, 4.2]]) b.push(box(x, 0.35, z, 0.5, 0.4, 0.5, STONE));
  b.push(box(0, 0.4, 3.6, 0.7, 0.2, 0.7, ASH));
  // 石の道具（石斧・石のナイフ）
  b.push(box(2.8, 0.42, 3.4, 0.9, 0.12, 0.16, OLD));
  b.push(box(3.25, 0.45, 3.4, 0.35, 0.28, 0.3, STONE));
  b.push(box(2.6, 0.4, 3.9, 0.6, 0.08, 0.2, STONE));
  return {
    label: '昔の住人の跡',
    boxes: b,
    height: 3.0,
    footprint: { x0: -3.1, x1: 3.1, z0: -2.6, z1: 2.6 },
    spots: [
      { x: 0, z: 5.2, fx: 0, fz: 3.6, jobs: ['探検家'], label: '昔の住人の跡' },
      { x: 3.6, z: 4.6, fx: 2.8, fz: 3.4, jobs: ['大工', '探検家'], label: '昔の住人の跡' },
    ],
  };
}


// 石の作業場：昔の住人の跡をまねて、石を割って道具を作る場所（5日目）
function workshop() {
  const b = [];
  const STONE = '#8d8f97', STONE_D = '#6f717a', CHIP = '#b4b6bd';
  b.push(box(0, 0.12, 0, 5.4, 0.24, 4.2, '#7a6248'));
  // 日よけ（4本柱＋葉っぱの屋根）
  for (const [x, z] of [[-2.3, -1.7], [2.3, -1.7], [-2.3, 1.7], [2.3, 1.7]]) b.push(box(x, 1.6, z, 0.34, 3.0, 0.34, WOOD));
  b.push(box(0, 3.2, 0, 5.6, 0.3, 4.4, THATCH_B));
  b.push(box(0, 3.5, 0, 4.2, 0.3, 3.0, THATCH_A));
  // 作業台と、割る前の大きな石
  b.push(box(-0.8, 0.75, -0.6, 2.4, 0.3, 1.2, WOOD_LIGHT));
  for (const [x, z] of [[-1.8, -1.0], [0.2, -1.0], [-1.8, -0.2], [0.2, -0.2]]) b.push(box(x, 0.42, z, 0.24, 0.6, 0.24, WOOD_DARK));
  b.push(box(1.6, 0.6, 0.6, 1.3, 1.0, 1.1, STONE));
  b.push(box(1.4, 1.2, 0.5, 0.8, 0.4, 0.7, STONE_D));
  b.push(box(-1.6, 0.4, 1.2, 0.9, 0.5, 0.8, STONE_D));
  // 台の上の石器（石斧・石の銛・石のくわ）
  b.push(box(-1.4, 0.98, -0.6, 0.8, 0.1, 0.14, WOOD));
  b.push(box(-1.0, 1.0, -0.6, 0.3, 0.22, 0.26, STONE));
  b.push(box(-0.3, 0.97, -0.4, 1.0, 0.08, 0.1, WOOD));
  b.push(box(0.25, 0.98, -0.4, 0.26, 0.12, 0.12, CHIP));
  b.push(box(-0.6, 0.97, -0.9, 0.12, 0.08, 0.7, WOOD));
  b.push(box(-0.6, 0.99, -1.2, 0.4, 0.1, 0.16, STONE_D));
  for (const [x, z] of [[0.9, 1.4], [1.2, 1.7], [2.3, 1.0], [0.6, 0.0]]) b.push(box(x, 0.3, z, 0.22, 0.1, 0.2, CHIP));
  return {
    label: '石の作業場',
    boxes: b,
    height: 3.8,
    footprint: { x0: -2.7, x1: 2.7, z0: -2.1, z1: 2.1 },
    spots: [
      { x: -0.8, z: 2.6, fx: -0.8, fz: -0.6, jobs: ['大工', '探検家', '漁師', '農家', '料理人'], label: '石の作業場' },
      { x: 2.4, z: 2.8, fx: 1.6, fz: 0.6, jobs: ['大工'], label: '石の作業場' },
    ],
  };
}

// 大きな木箱：海から流れ着いた。中身はまだ分からない（6日目の動画で開ける）
function bigcrate() {
  const b = [];
  const PLANK = '#a8794a', PLANK_D = '#7d5634', BAND = '#5b5f68', ROPE = '#d8c08a', WEED = '#3f7d4e', SHELL = '#efe3cf';
  const W = 6.4, H = 5.2, D = 5.2;
  for (let k = 0; k < 4; k++) b.push(box(0, 0.65 + k * 1.3, 0, W, 1.22, D, k % 2 ? PLANK : PLANK_D));
  // 角の補強と金具の帯
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.push(box(sx * (W / 2 - 0.15), H / 2, sz * (D / 2 - 0.15), 0.5, H + 0.1, 0.5, PLANK_D));
  for (const y of [1.0, H - 1.0]) b.push(box(0, y, 0, W + 0.12, 0.28, D + 0.12, BAND));
  b.push(box(0, H + 0.05, 0, W - 0.2, 0.14, D - 0.2, PLANK));
  // ロープ（上で十字）
  b.push(box(0, H + 0.2, 0, 0.26, 0.2, D + 0.3, ROPE));
  b.push(box(0, H + 0.2, 0, W + 0.3, 0.2, 0.26, ROPE));
  b.push(box(0, H / 2, D / 2 + 0.1, 0.26, H, 0.12, ROPE));
  // 海藻と貝がら（長く海をただよっていた）
  for (const [x, y, z, w, h] of [[-2.2, 0.4, D / 2 + 0.08, 1.4, 0.7], [1.8, 0.3, D / 2 + 0.08, 0.9, 0.5], [W / 2 + 0.08, 0.5, 1.2, 0.1, 0.9]]) b.push(box(x, y, z, w, h, 0.12, WEED));
  for (const [x, y, z] of [[1.2, 1.6, D / 2 + 0.1], [-1.0, 2.4, D / 2 + 0.1], [2.4, 3.3, D / 2 + 0.1]]) b.push(box(x, y, z, 0.32, 0.26, 0.1, SHELL));
  // 「？」の焼き印
  b.push(box(-1.6, 3.4, D / 2 + 0.09, 0.7, 0.16, 0.06, '#3b2a1c'));
  b.push(box(-1.3, 3.15, D / 2 + 0.09, 0.16, 0.4, 0.06, '#3b2a1c'));
  b.push(box(-1.6, 2.85, D / 2 + 0.09, 0.16, 0.3, 0.06, '#3b2a1c'));
  b.push(box(-1.6, 2.45, D / 2 + 0.09, 0.16, 0.16, 0.06, '#3b2a1c'));
  return {
    label: '大きな木箱',
    boxes: b,
    height: H + 0.4,
    footprint: { x0: -W / 2 - 0.2, x1: W / 2 + 0.2, z0: -D / 2 - 0.2, z1: D / 2 + 0.2 },
    spots: [
      { x: 0, z: D / 2 + 1.8, fx: 0, fz: 0, jobs: ['探検家'], label: '大きな木箱' },
    ],
  };
}

// 大きな畑（6日目）：木箱の種と苗を植えた。growth 0=植えたばかり・1=芽が伸びた・2=実った（data.js が日数から決める）
//   列ごとに作物がちがう：小麦・大豆・さつまいも・綿・果物の苗
function bigfield(src = {}) {
  const g = Math.max(0, Math.min(2, Number(src.growth ?? 2)));
  const W = 26, D = 18;
  const b = [];
  b.push(box(0, 0.15, 0, W, 0.3, D, SOIL));
  const crops = [
    { leaf: '#86cc4e', ripe: '#e8c24a', tall: 1.4 }, // 小麦
    { leaf: '#5fb04a', ripe: '#c9b46a', tall: 0.8 }, // 大豆
    { leaf: '#4f9e3e', ripe: '#b0486a', tall: 0.5 }, // さつまいも
    { leaf: '#7cbf5a', ripe: '#f4efe2', tall: 1.0 }, // 綿
    { leaf: '#3f8f3a', ripe: '#e8504a', tall: 2.2 }, // 果物の苗
  ];
  const rows = 8;
  for (let r = 0; r < rows; r++) {
    const z = -D / 2 + 1.6 + r * ((D - 3.2) / (rows - 1));
    b.push(box(0, 0.4, z, W - 2.4, 0.22, 0.9, SOIL_LIGHT));
    const c = crops[r % crops.length];
    for (let n = 0; n < 11; n++) {
      const x = -W / 2 + 2.2 + n * ((W - 4.4) / 10);
      if (g === 0) {
        b.push(box(x, 0.6, z, 0.3, 0.22, 0.3, LEAF_B)); // 植えたばかりの芽
        continue;
      }
      const h = c.tall * (g === 1 ? 0.5 : 1) * (0.85 + ((n * 7 + r * 3) % 4) * 0.08);
      b.push(box(x, 0.5 + h / 2, z, 0.6, h, 0.6, c.leaf));
      if (g === 2 && (n + r) % 2 === 0) b.push(box(x + 0.18, 0.5 + h * 0.8, z + 0.2, 0.34, 0.34, 0.34, c.ripe));
    }
  }
  // 柵
  for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 6) for (const z of [-D / 2, D / 2]) b.push(box(x, 0.6, z, 0.3, 1.2, 0.3, WOOD_LIGHT));
  for (let z = -D / 2 + D / 4; z < D / 2; z += D / 4) for (const x of [-W / 2, W / 2]) b.push(box(x, 0.6, z, 0.3, 1.2, 0.3, WOOD_LIGHT));
  for (const z of [-D / 2]) b.push(box(0, 0.85, z, W, 0.18, 0.18, WOOD_LIGHT));
  for (const x of [-W / 2, W / 2]) b.push(box(x, 0.85, 0, 0.18, 0.18, D, WOOD_LIGHT));
  // かかし
  b.push(box(W / 2 - 2, 1.3, -D / 2 + 1.5, 0.22, 2.4, 0.22, WOOD));
  b.push(box(W / 2 - 2, 1.9, -D / 2 + 1.5, 1.8, 0.22, 0.22, WOOD));
  b.push(box(W / 2 - 2, 2.75, -D / 2 + 1.5, 0.75, 0.6, 0.6, WALL));
  b.push(box(W / 2 - 2, 3.15, -D / 2 + 1.5, 1.3, 0.2, 1.1, THATCH_A));
  return {
    label: '大きな畑',
    boxes: b,
    height: 3.4,
    footprint: { x0: -W / 2 - 0.2, x1: W / 2 + 0.2, z0: -D / 2 - 0.2, z1: D / 2 + 0.2 },
    spots: [
      { x: -6, z: D / 2 + 1.6, fx: -6, fz: 0, jobs: ['農家'], label: '大きな畑' },
      { x: 2, z: D / 2 + 1.6, fx: 2, fz: 0, jobs: ['農家'], label: '大きな畑' },
      { x: 9, z: D / 2 + 1.6, fx: 9, fz: 0, jobs: ['農家', '料理人'], label: '大きな畑' },
      { x: -W / 2 - 1.6, z: 0, fx: 0, fz: 0, jobs: ['農家'], label: '大きな畑' },
    ],
  };
}

// クマの家（7日目）：丸太を組んだ大きな小屋。入口が広く、中に干し草
function bearhouse() {
  const b = [];
  const W = 8, D = 6.5, H = 4.2, LOG = '#7a4f2c', LOG2 = '#8f5f38', HAY = '#e3c86a';
  b.push(box(0, 0.15, 0, W, 0.3, D, '#6b5232'));
  for (let k = 0; k < 5; k++) {
    const y = 0.5 + k * 0.8, c = k % 2 ? LOG : LOG2;
    b.push(box(0, y, -D / 2 + 0.35, W, 0.7, 0.7, c)); // 奥
    b.push(box(-W / 2 + 0.35, y, 0, 0.7, 0.7, D, c), box(W / 2 - 0.35, y, 0, 0.7, 0.7, D, c)); // 左右
    if (k >= 3) b.push(box(0, y, D / 2 - 0.35, W, 0.7, 0.7, c)); // 入口の上（下は開いている）
    else for (const s of [-1, 1]) b.push(box(s * (W / 2 - 1.1), y, D / 2 - 0.35, 1.5, 0.7, 0.7, c));
  }
  b.push(box(0, H + 0.4, 0, W + 1, 0.5, D + 1, THATCH_B), box(0, H + 0.9, 0, W - 1, 0.5, D - 1, THATCH_A), box(0, H + 1.3, 0, W - 3.5, 0.4, D - 3, THATCH_B));
  b.push(box(0, 0.45, -0.6, W - 2, 0.3, D - 2.6, HAY));
  // 入口の上の看板（クマの顔）
  b.push(box(0, H - 0.2, D / 2 + 0.05, 1.6, 1.0, 0.12, WOOD_LIGHT), box(-0.5, H + 0.25, D / 2 + 0.07, 0.35, 0.35, 0.1, '#2e2622'), box(0.5, H + 0.25, D / 2 + 0.07, 0.35, 0.35, 0.1, '#2e2622'), box(0, H - 0.25, D / 2 + 0.08, 0.7, 0.45, 0.1, '#2e2622'));
  return {
    label: 'クマの家',
    boxes: b,
    height: H + 1.6,
    footprint: { x0: -W / 2 - 0.3, x1: W / 2 + 0.3, z0: -D / 2 - 0.3, z1: D / 2 + 0.3 },
    spots: [{ x: 2.5, z: D / 2 + 2.2, fx: 0, fz: 0, jobs: ['料理人', '探検家'], label: 'クマの家' }],
  };
}

// 灯台（9日目〜、島のいいね750で建った）：浜の先に立つ、白と赤のしま模様の塔。夜は上の灯がともる
function lighthouse() {
  const b = [];
  const STONE = '#9a9ca3', STONE_D = '#7b7d85';
  b.push(box(0, 0.6, 0, 6.2, 1.2, 6.2, STONE_D), box(0, 1.5, 0, 5.2, 0.6, 5.2, STONE));
  // 塔：下ほど太い。白と赤を交互に
  const H = 14, N = 7;
  for (let k = 0; k < N; k++) {
    const w = 3.8 - k * 0.22, y = 1.8 + (k + 0.5) * (H / N);
    b.push(box(0, y, 0, w, H / N + 0.02, w, k % 2 ? RED : WHITE));
  }
  b.push(box(0, 2.6, 2.0, 1.1, 1.6, 0.2, WOOD_DARK)); // 戸口
  for (const y of [7, 11]) b.push(box(0, y, 1.6, 0.6, 0.8, 0.2, GLASS)); // 窓
  // 回廊と手すり
  const top = 1.8 + H;
  b.push(box(0, top + 0.15, 0, 4.4, 0.3, 4.4, '#4b4f58'));
  for (const s of [-1, 1]) b.push(box(0, top + 0.7, s * 2.1, 4.4, 0.12, 0.12, '#4b4f58'), box(s * 2.1, top + 0.7, 0, 0.12, 0.12, 4.4, '#4b4f58'));
  // 灯室（ガラス）と屋根
  b.push(box(0, top + 1.3, 0, 2.4, 2.0, 2.4, GLASS));
  b.push(box(0, top + 2.5, 0, 2.9, 0.4, 2.9, RED), box(0, top + 2.95, 0, 1.9, 0.5, 1.9, RED), box(0, top + 3.4, 0, 0.6, 0.5, 0.6, '#4b4f58'));
  return {
    label: '灯台',
    boxes: b,
    height: top + 3.8,
    footprint: { x0: -3.3, x1: 3.3, z0: -3.3, z1: 3.3 },
    fires: [{ x: 0, y: top + 1.0, z: 0 }], // 夜にともる灯
    spots: [{ x: 0, z: 5.5, fx: 0, fz: 0, jobs: ['漁師', '探検家'], label: '灯台の下', spread: 1.5 }],
  };
}

// 洞窟（9日目に見つかった）：高原の奥、クマの家族のすみかの先。岩山に暗い入口（正面は +z）。まだ中には入れない
function cave() {
  const b = [];
  const R1 = '#8d8f97', R2 = '#767880', R3 = '#a3a5ac', DARK = '#15131c';
  // 岩山：段々に積んだ岩（でこぼこに）
  const rocks = [
    [0, 1.4, -1.0, 11, 2.8, 8, R2], [-3.2, 3.6, -1.6, 4.6, 2.2, 6, R1], [3.0, 3.4, -1.4, 5.0, 2.0, 6.4, R1],
    [0, 4.6, -2.0, 6.4, 2.4, 5.4, R2], [-1.2, 6.4, -2.4, 4.2, 1.8, 4.0, R1], [1.8, 6.0, -2.2, 3.0, 1.6, 3.6, R3],
    [0.4, 7.7, -2.6, 2.6, 1.2, 2.6, R2], [-4.8, 1.0, 2.2, 2.0, 2.0, 2.2, R3], [4.6, 0.8, 2.4, 2.4, 1.6, 2.0, R1],
  ];
  for (const [x, y, z, w, h, d, c] of rocks) b.push(box(x, y, z, w, h, d, c));
  // 入口：暗い穴と、まわりの縁石
  b.push(box(0, 1.8, 3.02, 3.4, 3.6, 0.1, DARK), box(0, 1.8, 2.6, 3.0, 3.2, 0.9, DARK));
  b.push(box(-2.0, 1.9, 3.05, 0.7, 3.8, 0.5, R3), box(2.0, 1.9, 3.05, 0.7, 3.8, 0.5, R3), box(0, 3.95, 3.05, 4.7, 0.6, 0.5, R3));
  // 入口の前に転がる石
  b.push(box(-1.2, 0.3, 4.4, 0.8, 0.6, 0.7, R1), box(1.5, 0.25, 4.9, 0.6, 0.5, 0.6, R2));
  return {
    label: '洞窟',
    boxes: b,
    height: 8.4,
    footprint: { x0: -5.8, x1: 5.8, z0: -5.0, z1: 4.0 },
    spots: [{ x: 0, z: 8.5, fx: 0, fz: 0, jobs: ['探検家'], label: '洞窟の入口', spread: 1.2 }],
  };
}

// みんなの宿舎（10日目〜）：雨や嵐が来る前に、みんなで建てた長い木の家。正面は +z
function dorm() {
  const b = [];
  const W = 16, D = 7, H = 3.6;
  b.push(box(0, 0.3, 0, W + 0.8, 0.6, D + 0.8, '#7b7d85')); // 石の土台
  b.push(box(0, 0.6 + H / 2, 0, W, H, D, WALL));
  for (const x of [-W / 2, -W / 4, 0, W / 4, W / 2]) b.push(box(x, 0.6 + H / 2, D / 2 + 0.05, 0.35, H, 0.2, WOOD_DARK)); // 柱
  b.push(box(0, 0.6 + H - 0.15, D / 2 + 0.06, W, 0.3, 0.2, WOOD_DARK));
  // 戸口と窓
  for (const x of [-5.5, 0, 5.5]) b.push(box(x, 1.55, D / 2 + 0.08, 1.2, 1.9, 0.12, WOOD));
  for (const x of [-7.2, -3.0, 3.0, 7.2]) b.push(box(x, 2.6, D / 2 + 0.08, 1.0, 0.8, 0.12, GLASS));
  // 屋根（かやぶきを段々に）
  const y0 = 0.6 + H;
  b.push(box(0, y0 + 0.3, 0, W + 1.6, 0.6, D + 1.8, THATCH_B), box(0, y0 + 0.9, 0, W + 1.0, 0.6, D + 0.4, THATCH_A), box(0, y0 + 1.5, 0, W + 0.4, 0.6, D - 1.4, THATCH_B), box(0, y0 + 2.05, 0, W - 0.2, 0.5, D - 3.4, THATCH_A));
  b.push(box(5.6, y0 + 2.4, -1.2, 0.8, 1.6, 0.8, '#8d8f97')); // 煙突
  return {
    label: 'みんなの宿舎',
    boxes: b,
    height: y0 + 3.2,
    footprint: { x0: -W / 2 - 0.9, x1: W / 2 + 0.9, z0: -D / 2 - 0.9, z1: D / 2 + 1.2 },
    spots: [
      { x: -5.5, z: D / 2 + 2.2, fx: 0, fz: 0, jobs: ['大工', '島民'], label: 'みんなの宿舎の前', spread: 1.2 },
      { x: 5.5, z: D / 2 + 2.2, fx: 0, fz: 0, jobs: ['料理人', '農家'], label: 'みんなの宿舎の前', spread: 1.2 },
    ],
  };
}

// 牧場（11日目〜）：ひつじの群れを囲う木の柵と、小さな赤い納屋。入口（+z）は開いている
function ranch() {
  const b = [];
  const W = 34, D = 28, GATE = 5;
  const FENCE = '#a8794a', POST = '#7a4f2c';
  const rail = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (const y of [0.7, 1.4]) b.push(box(cx, y, cz, alongX ? len : 0.16, 0.16, alongX ? 0.16 : len, FENCE));
  };
  rail(-W / 2, -D / 2, W / 2, -D / 2); // 奥
  rail(-W / 2, -D / 2, -W / 2, D / 2); rail(W / 2, -D / 2, W / 2, D / 2); // 左右
  rail(-W / 2, D / 2, -GATE / 2, D / 2); rail(GATE / 2, D / 2, W / 2, D / 2); // 手前（まん中が入口）
  const posts = [];
  for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 8) posts.push([x, -D / 2]);
  for (let z = -D / 2 + D / 7; z < D / 2; z += D / 7) posts.push([-W / 2, z], [W / 2, z]);
  for (let x = -W / 2; x <= -GATE / 2 + 0.01; x += (W - GATE) / 6) posts.push([x, D / 2]);
  for (let x = GATE / 2; x <= W / 2 + 0.01; x += (W - GATE) / 6) posts.push([x, D / 2]);
  for (const [x, z] of posts) b.push(box(x, 0.9, z, 0.32, 1.8, 0.32, POST));
  // 納屋（奥の左）
  const bx0 = -W / 2 + 6, bz0 = -D / 2 + 5;
  b.push(box(bx0, 1.6, bz0, 6, 3.2, 5, '#c2452f'), box(bx0, 1.3, bz0 + 2.52, 2.2, 2.6, 0.06, '#f4efe2'), box(bx0, 1.3, bz0 + 2.56, 1.8, 2.2, 0.06, '#8f3a28'));
  b.push(box(bx0, 3.6, bz0, 6.6, 0.8, 5.6, '#5e3d24'), box(bx0, 4.25, bz0, 4.6, 0.5, 5.6, '#5e3d24'));
  // 干し草と水桶
  for (const [x, z] of [[bx0 + 5, bz0 + 1], [bx0 + 5, bz0 - 1.2], [bx0 + 6.4, bz0]]) b.push(box(x, 0.5, z, 1.4, 1.0, 1.0, '#e2c56a'));
  b.push(box(W / 2 - 5, 0.45, -2, 3.2, 0.9, 1.1, '#7a4f2c'), box(W / 2 - 5, 0.8, -2, 2.8, 0.1, 0.8, '#5fb4dd'));
  return {
    label: '牧場',
    boxes: b,
    height: 5,
    footprint: { x0: -W / 2 + 2.8, x1: -W / 2 + 9.2, z0: -D / 2 + 2.3, z1: -D / 2 + 7.7 }, // 納屋だけ
    reserve: { x0: -W / 2 - 1, x1: W / 2 + 1, z0: -D / 2 - 1, z1: D / 2 + 1 }, // 柵の中は木を置かない（歩ける）
    spots: [
      { x: 0, z: D / 2 + 2.5, fx: 0, fz: 0, jobs: ['農家', '島民'], label: '牧場の入口', spread: 2 },
      { x: W / 2 + 2, z: 0, fx: 0, fz: 0, jobs: ['農家'], label: '牧場の柵のそば', spread: 2 },
    ],
  };
}

// カフェ（12日目〜）：きのこの山さんのカフェ。しま模様のひさしと、外のテーブル。正面は +z
function cafe() {
  const b = [];
  const W = 8, D = 6, H = 3.4;
  b.push(box(0, 0.2, 0, W + 0.6, 0.4, D + 0.6, '#9a9ca3'));
  b.push(box(0, 0.4 + H / 2, 0, W, H, D, '#f4e3c3'));
  b.push(box(-1.6, 1.45, D / 2 + 0.06, 1.2, 2.1, 0.12, WOOD), box(1.8, 2.0, D / 2 + 0.06, 2.4, 1.2, 0.12, GLASS));
  for (let k = 0; k < 8; k++) b.push(box(-W / 2 + 0.5 + k, H + 0.15, D / 2 + 0.9, 1.0, 0.18, 1.8, k % 2 ? '#ffffff' : '#d9503f')); // ひさし
  b.push(box(0, 0.4 + H + 0.3, 0, W + 0.4, 0.6, D + 0.4, '#7a4f2c'), box(0, 0.4 + H + 0.9, 0, W - 1, 0.5, D - 1.4, '#8f5f38'));
  b.push(box(0, H + 1.6, D / 2 + 0.2, 3.6, 0.9, 0.15, '#5e3d24'), box(0, H + 1.6, D / 2 + 0.3, 3.0, 0.5, 0.1, '#f2c230')); // 看板
  for (const x of [-2.6, 2.6]) { // 外のテーブルと傘
    b.push(box(x, 0.75, D / 2 + 3.6, 1.4, 0.15, 1.4, WOOD_LIGHT), box(x, 0.4, D / 2 + 3.6, 0.2, 0.8, 0.2, WOOD_DARK));
    b.push(box(x, 1.9, D / 2 + 3.6, 0.12, 2.2, 0.12, '#f4efe2'), box(x, 3.0, D / 2 + 3.6, 2.4, 0.2, 2.4, x < 0 ? '#5fb4dd' : '#86cc4e'));
  }
  return {
    label: 'カフェ',
    boxes: b,
    height: H + 2.4,
    footprint: { x0: -W / 2 - 0.4, x1: W / 2 + 0.4, z0: -D / 2 - 0.4, z1: D / 2 + 1.0 },
    spots: [
      { x: 0, z: D / 2 + 5.5, fx: 0, fz: 0, jobs: ['料理人', '島民'], label: 'カフェの前', spread: 1.6 },
    ],
  };
}

// 洞窟の中（動画の撮影用のセット。島には置かない）：床・奥の壁・左右の壁・天井。正面（+z）が開いている
function caveroom() {
  const b = [];
  const W = 18, D = 20, H = 9;
  const R1 = '#86786a', R2 = '#6c6157', R3 = '#9a8b7a';
  b.push(box(0, 0.2, 0, W, 0.4, D, R2));
  for (let k = 0; k < 6; k++) b.push(box(-W / 2 + 1.5 + k * 3, 0.45 + (k % 2) * 0.1, -D / 2 + 3 + (k % 3) * 4, 2.2, 0.3, 1.6, R3)); // 床の石
  b.push(box(0, H / 2, -D / 2, W + 2, H, 1.2, R1));
  for (const s of [-1, 1]) {
    b.push(box(s * (W / 2 + 0.5), H / 2, 0, 1.2, H, D, R1));
    for (let k = 0; k < 4; k++) b.push(box(s * (W / 2 - 0.4), 1.2 + k * 2.1, -D / 2 + 3 + k * 4.2, 1.0, 1.4, 2.6, k % 2 ? R3 : R2)); // でこぼこ
  }
  b.push(box(0, H + 0.6, -3, W + 2, 1.2, D - 6, R2)); // 天井（手前は開いている）
  for (const x of [-5, -1, 3, 6]) b.push(box(x, H - 0.6, -2 + (x % 3), 0.8, 1.4 + Math.abs(x % 2), 0.8, R1)); // つらら石
  return { label: '洞窟の中', boxes: b, height: H + 1.2, footprint: null, spots: [] };
}

// 商店街（13日目〜）：金を元手に建てた、色ちがいのひさしの小さなお店の並び。正面は +z
function shops() {
  const b = [];
  const SHOPS = [['#d9503f', '#f2c230'], ['#3f8fd6', '#ffffff'], ['#3f9a45', '#f4efe2'], ['#e8902a', '#5e3d24'], ['#9c5bc4', '#f2c230']];
  const Wd = 6.4, D = 5, H = 3.2, gap = 1.2, N = SHOPS.length;
  const x0 = -((Wd + gap) * N - gap) / 2 + Wd / 2;
  SHOPS.forEach(([a, c], k) => {
    const x = x0 + k * (Wd + gap);
    b.push(box(x, 0.2, 0, Wd + 0.4, 0.4, D + 0.4, '#9a9ca3'));
    b.push(box(x, 0.4 + H / 2, -0.4, Wd, H, D - 0.8, k % 2 ? '#f4e3c3' : '#e8d3ae'));
    for (let j = 0; j < 6; j++) b.push(box(x - Wd / 2 + 0.55 + j * 1.06, H + 0.2, D / 2 + 0.2, 1.06, 0.18, 1.6, j % 2 ? c : a)); // ひさし
    b.push(box(x, 1.1, D / 2 + 0.6, Wd - 1.0, 0.9, 1.0, WOOD)); // 売り台
    for (let j = 0; j < 4; j++) b.push(box(x - 2.0 + j * 1.3, 1.7, D / 2 + 0.6, 0.6, 0.35, 0.6, ['#f2c230', '#86cc4e', '#d9503f', '#e8c39e'][(j + k) % 4])); // 品物
    b.push(box(x, 0.4 + H + 0.35, -0.4, Wd + 0.3, 0.5, D - 0.4, '#7a4f2c'));
    b.push(box(x, H + 1.25, D / 2 - 0.6, 3.0, 0.8, 0.15, '#5e3d24'), box(x, H + 1.25, D / 2 - 0.5, 2.4, 0.4, 0.1, a)); // 看板
  });
  // 通りの石だたみ
  b.push(box(0, 0.05, D / 2 + 3.2, (Wd + gap) * N, 0.1, 3.4, '#b9ada0'));
  return {
    label: '商店街',
    boxes: b,
    height: H + 1.8,
    footprint: { x0: -((Wd + gap) * N) / 2 - 0.4, x1: ((Wd + gap) * N) / 2 + 0.4, z0: -D / 2 - 0.4, z1: D / 2 + 1.2 },
    spots: [
      { x: -10, z: D / 2 + 3.4, fx: 0, fz: 0, jobs: ['料理人', '農家', '島民'], label: '商店街', spread: 2 },
      { x: 10, z: D / 2 + 3.4, fx: 0, fz: 0, jobs: ['漁師', '大工', '探検家'], label: '商店街', spread: 2 },
    ],
  };
}

// ステージ（8日目〜）：木の野外ステージ。手前の左右に火の台（かがり火）。舞台の上で15分ごとに出し物（show.js）
function stage() {
  const b = [];
  const W = 9, D = 6, TOP = 1.05;
  b.push(box(0, 0.5, 0, W, 1, D, WOOD));
  for (let x = -4; x <= 4; x += 1) b.push(box(x, 1.02, 0, 0.9, 0.06, D, x % 2 ? WOOD_LIGHT : WOOD));
  b.push(box(0, 3.4, -2.8, W, 4.8, 0.4, WOOD_LIGHT), box(0, 5.9, -2.8, 9.6, 0.4, 0.6, WOOD_DARK));
  for (const x of [-4.4, 4.4]) b.push(box(x, 3, -2.8, 0.5, 6, 0.5, WOOD_DARK));
  b.push(box(0, 5.3, -2.55, 6, 0.9, 0.1, RED), box(0, 5.3, -2.5, 4.6, 0.3, 0.1, '#f0c040'));
  for (const x of [-1.2, 0, 1.2]) b.push(box(x, 0.25, 3.4, 0.9, 0.5, 0.9, WOOD_LIGHT));
  b.push(box(0, 0.25, 3.9, 2.8, 0.5, 0.6, WOOD));
  // かがり火の台（石の台に鉄のかご）
  for (const x of [-4.9, 4.9]) b.push(box(x, 0.6, 3.2, 1.0, 1.2, 1.0, '#8d8f97'), box(x, 1.45, 3.2, 1.2, 0.5, 1.2, '#4b4f58'));
  return {
    label: 'ステージ',
    boxes: b,
    height: 6.2,
    footprint: { x0: -W / 2 - 0.9, x1: W / 2 + 0.9, z0: -D / 2 - 0.2, z1: D / 2 + 1.4 },
    fires: [{ x: -4.9, y: 1.75, z: 3.2 }, { x: 4.9, y: 1.75, z: 3.2 }],
    stageTop: TOP,
    stageSpots: [[0, 0.4], [-1.6, 0.2], [1.6, 0.2], [-3.0, -0.2], [3.0, -0.2], [0, -1.4]], // 舞台の上の立ち位置（ローカル）
    spots: [
      { x: 0, z: D / 2 + 7, fx: 0, fz: 0, jobs: ['料理人', '大工', '漁師', '農家', '探検家', '島民'], label: 'ステージの客席', spread: 5, audience: true },
    ],
  };
}

// 探検隊の小舟（14日目）：帆が1枚の、13人が乗れる舟。正面（へさき）は +z。y=0 が水面のあたり
function boat() {
  const b = [];
  const H1 = '#8a5a34', H2 = '#a8794a';
  b.push(box(0, 0.35, 0, 4.6, 0.7, 13.0, H1));                 // 船底
  for (const s of [-1, 1]) b.push(box(s * 2.55, 1.0, 0, 0.45, 1.5, 13.0, H2), box(s * 2.55, 1.8, 0, 0.6, 0.16, 13.2, WOOD_DARK)); // 舷とふち
  b.push(box(0, 1.0, -6.6, 5.5, 1.5, 0.45, H2));                // とも
  b.push(box(0, 1.0, 7.2, 3.8, 1.5, 1.6, H2), box(0, 1.15, 8.5, 2.2, 1.3, 1.2, H2), box(0, 1.35, 9.5, 0.9, 1.1, 0.9, H1)); // へさき
  b.push(box(0, 0.86, 0, 4.6, 0.14, 12.8, WOOD_LIGHT));          // 床板
  for (const z of [-4.2, -1.4, 1.4, 4.2]) b.push(box(0, 1.25, z, 4.6, 0.18, 0.7, WOOD));  // こしかけ
  b.push(box(0, 5.0, 2.8, 0.35, 8.4, 0.35, WOOD_DARK));          // 帆柱
  b.push(box(0, 5.6, 2.55, 5.2, 5.4, 0.12, '#f4efe0'), box(0, 5.6, 2.52, 5.2, 0.5, 0.12, RED)); // 帆
  b.push(box(0.5, 9.4, 2.8, 1.0, 0.6, 0.1, RED));                // 旗
  return { label: '小舟', boxes: b, height: 9.8, footprint: { x0: -2.9, x1: 2.9, z0: -6.9, z1: 10 }, spots: [] };
}

// みんなの集会所（15日目）：四方が開いた大きな屋根の下で、みんなで話し合う。正面は +z
function hall() {
  const b = [];
  const W = 16, D = 12, H = 4.6;
  const ROOF = ['#c0502e', '#d9623a'];
  b.push(box(0, 0.25, 0, W + 1.2, 0.5, D + 1.2, '#9a9ca3'), box(0, 0.55, 0, W, 0.12, D, WOOD_LIGHT));
  for (const x of [-W / 2, 0, W / 2]) for (const z of [-D / 2, D / 2]) b.push(box(x, 0.6 + H / 2, z, 0.7, H, 0.7, WOOD_DARK)); // 柱
  for (const z of [-D / 2, 0, D / 2]) for (const x of [-W / 2, W / 2]) b.push(box(x, 0.6 + H / 2, z, 0.7, H, 0.7, WOOD_DARK));
  // 屋根（段々）
  [[W + 2.4, D + 2.4], [W + 0.4, D - 0.8], [W - 2.4, D - 4.4], [W - 5.6, D - 8]].forEach(([w, d], k) => b.push(box(0, 0.6 + H + 0.3 + k * 0.62, 0, w, 0.62, d, ROOF[k % 2])));
  b.push(box(0, 0.6 + H + 3.0, 0, 0.25, 2.6, 0.25, WOOD_DARK), box(0.9, 0.6 + H + 3.9, 0, 1.6, 0.9, 0.12, '#f2c230')); // 旗
  // 正面の飾りの小旗
  const FL = ['#e8475f', '#f6d34a', '#57b86b', '#3f7fe0', '#ff8fc8'];
  for (let k = 0; k < 15; k++) b.push(box(-W / 2 + 0.6 + k * ((W - 1.2) / 14), 0.6 + H - 0.35 - (k % 2) * 0.18, D / 2 + 1.25, 0.6, 0.55, 0.08, FL[k % FL.length]));
  // 中のベンチと、話す人の台
  for (const z of [-1.6, 1.0, 3.6]) b.push(box(0, 1.05, z, W - 5, 0.22, 0.9, WOOD), box(-(W - 5) / 2 + 0.4, 0.8, z, 0.3, 0.5, 0.8, WOOD_DARK), box((W - 5) / 2 - 0.4, 0.8, z, 0.3, 0.5, 0.8, WOOD_DARK));
  b.push(box(0, 1.2, -D / 2 + 1.6, 2.4, 1.2, 1.2, WOOD_DARK), box(0, 1.9, -D / 2 + 1.6, 2.6, 0.18, 1.4, WOOD_LIGHT));
  b.push(box(0, 0.6 + H - 0.9, -D / 2 + 0.2, 6, 1.4, 0.15, '#f4efe2'), box(0, 0.6 + H - 0.9, -D / 2 + 0.28, 5.4, 0.9, 0.1, '#3f7fe0')); // 奥の掲示（地図）
  return {
    label: '集会所',
    boxes: b,
    height: H + 5,
    footprint: { x0: -W / 2 - 0.6, x1: W / 2 + 0.6, z0: -D / 2 - 0.6, z1: D / 2 + 0.6 },
    fires: [{ x: -W / 2 - 1.6, y: 0.5, z: D / 2 + 1.6 }, { x: W / 2 + 1.6, y: 0.5, z: D / 2 + 1.6 }],
    spots: [
      { x: 0, z: 1.0, fx: 0, fz: -D / 2, jobs: ['島民', '探検家', '大工', '料理人', '漁師', '農家'], label: '集会所の中', spread: 3.2 },
      { x: 0, z: D / 2 + 3.5, fx: 0, fz: 0, jobs: ['島民', '探検家'], label: '集会所の前', spread: 2.4 },
    ],
  };
}

// 向こうの島のおみやげ（15日目）：光る石・桃色の花の枝・黒い石・小さな石の顔を、台にならべる
function treasures() {
  const b = [];
  b.push(box(0, 0.9, 0, 6.4, 0.24, 2.4, WOOD_LIGHT));
  for (const x of [-2.8, 2.8]) for (const z of [-0.9, 0.9]) b.push(box(x, 0.45, z, 0.3, 0.9, 0.3, WOOD_DARK));
  // 光る石（水晶）
  b.push(box(-2.2, 1.6, 0, 0.6, 1.2, 0.6, '#8ff2ff'), box(-1.75, 1.35, 0.25, 0.42, 0.75, 0.42, '#c8fbff'), box(-2.6, 1.3, -0.2, 0.36, 0.6, 0.36, '#5fd8f0'));
  // 桃色の花の枝（花びん）
  b.push(box(-0.6, 1.4, 0, 0.7, 0.8, 0.7, '#e9dfc6'), box(-0.6, 2.3, 0, 0.14, 1.2, 0.14, '#6b4426'));
  for (const [x, y, z] of [[-0.9, 2.8, 0], [-0.3, 3.0, 0.1], [-0.6, 3.3, -0.1], [-1.0, 2.5, 0.2], [-0.2, 2.6, -0.2]]) b.push(box(x, y, z, 0.5, 0.4, 0.5, '#f6a5c0'));
  // 黒い石（火山の石。ひびが光る）
  b.push(box(0.9, 1.35, 0, 1.1, 0.7, 0.9, '#36313a'), box(0.9, 1.72, 0.1, 0.7, 0.06, 0.06, '#ff8a2a'), box(1.1, 1.5, 0.46, 0.06, 0.4, 0.04, '#ff6a1f'));
  // 小さな石の顔
  b.push(box(2.3, 1.55, 0, 0.8, 1.1, 0.7, '#8c8a83'), box(2.3, 2.2, 0, 0.9, 0.2, 0.8, '#6f6d67'), box(2.3, 1.75, 0.36, 0.5, 0.16, 0.04, '#5a5853'), box(2.3, 1.5, 0.38, 0.14, 0.3, 0.06, '#6f6d67'));
  // 立て札
  b.push(box(0, 0.8, 1.9, 0.15, 1.6, 0.15, WOOD_DARK), box(0, 1.7, 1.95, 1.8, 0.7, 0.12, '#f4efe2'));
  return { label: 'おみやげ', boxes: b, height: 3.6, footprint: { x0: -3.4, x1: 3.4, z0: -1.4, z1: 2.2 }, spots: [{ x: 0, z: 3.6, fx: 0, fz: 0, jobs: ['島民', '探検家'], label: 'おみやげの前', spread: 2 }] };
}


// 熱気球（16日目・いいね1500のご褒美）：広場の上に、ロープでつないで浮かべる。fly: true は動画で飛ばす形（ロープなし、かごの底が原点）
function balloon({ fly = false } = {}) {
  const b = [];
  const Y = fly ? 0 : 7.0; // かごの底の高さ
  if (!fly) {
    b.push(box(0, 0.12, 0, 4.2, 0.24, 2.6, WOOD_LIGHT), box(0, 0.12, 0, 2.6, 0.24, 4.2, WOOD_LIGHT)); // 発着の板
    b.push(box(0, 0.5, 0, 0.6, 0.8, 0.6, WOOD_DARK), box(0, Y / 2, 0, 0.14, Y, 0.14, '#d8c08a')); // 杭と、つなぎのロープ
    for (const [x, z] of [[-1.9, 1.9], [1.9, -1.9]]) b.push(box(x, 0.35, z, 0.7, 0.5, 0.7, '#9a9ca3')); // 重しの石
  }
  // かご
  b.push(box(0, Y + 0.8, 0, 3.4, 1.6, 3.4, '#a8794a'), box(0, Y + 0.8, 0, 3.46, 0.26, 3.46, '#8a5a34'), box(0, Y + 1.66, 0, 3.7, 0.22, 3.7, '#6e4a2c'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.push(box(sx * 1.55, Y + 3.0, sz * 1.55, 0.1, 2.6, 0.1, '#d8c08a')); // ロープ
  b.push(box(0, Y + 3.1, 0, 0.9, 0.5, 0.9, '#5b5f68'), box(0, Y + 3.6, 0, 0.45, 0.6, 0.45, '#ffb040'), box(0, Y + 3.9, 0, 0.25, 0.4, 0.25, '#ffe27a')); // バーナーと炎
  // 球皮：横じまの帯と、四方の縦じま
  const R = [1.5, 2.6, 3.5, 4.3, 4.9, 5.3, 5.55, 5.6, 5.5, 5.2, 4.7, 4.0, 3.0, 1.8];
  const BAND = ['#e8475f', '#e8475f', '#f6d34a', '#f6d34a', '#fff7e8', '#fff7e8', '#3f9fe0', '#3f9fe0', '#e8475f', '#e8475f', '#f6d34a', '#fff7e8', '#3f9fe0', '#e8475f'];
  const y0 = Y + 4.3;
  R.forEach((r, k) => {
    const y = y0 + k + 0.5, c = BAND[k], st = c === '#fff7e8' ? '#e8475f' : '#fff7e8';
    b.push(box(0, y, 0, 2 * r, 1.02, 2 * r * 0.62, c), box(0, y, 0, 2 * r * 0.62, 1.02, 2 * r, c), box(0, y, 0, 2 * r * 0.86, 1.02, 2 * r * 0.86, c));
    if (r > 2.5) for (const [x, z, w, d] of [[r - 0.02, 0, 0.1, 1.0], [-r + 0.02, 0, 0.1, 1.0], [0, r - 0.02, 1.0, 0.1], [0, -r + 0.02, 1.0, 0.1]]) b.push(box(x, y, z, w, 1.02, d, st));
  });
  b.push(box(0, y0 + R.length + 0.2, 0, 2.2, 0.4, 2.2, '#e8475f'), box(0, y0 + R.length + 0.5, 0, 1.0, 0.3, 1.0, '#c0392f'));
  return {
    label: '熱気球', boxes: b, height: y0 + R.length + 0.7,
    footprint: fly ? { x0: -1.8, x1: 1.8, z0: -1.8, z1: 1.8 } : { x0: -2.2, x1: 2.2, z0: -2.2, z1: 2.2 },
    spots: fly ? [] : [{ x: 0, z: 3.6, fx: 0, fz: 0, jobs: ['島民', '探検家'], label: '熱気球の下' }],
  };
}

// 造船所（16日目）：みんなで渡る大きな舟を、浜で組み立てている途中。へさき（+z）は海の方
function shipyard() {
  const b = [];
  const L = 26;
  for (let z = -11; z <= 11; z += 4) b.push(box(0, 0.45, z, 3.0, 0.9, 1.0, WOOD_DARK)); // 船台
  b.push(box(0, 1.3, 0, 1.0, 0.8, L - 2, WOOD)); // 竜骨
  b.push(box(0, 2.0, L / 2 - 0.3, 0.9, 1.2, 1.8, WOOD), box(0, 4.4, L / 2 + 0.4, 0.9, 4.6, 0.9, WOOD), box(0, 7.0, L / 2 + 0.8, 0.7, 1.4, 0.7, WOOD_DARK)); // へさきの柱
  b.push(box(0, 4.0, -L / 2 + 0.4, 0.9, 5.4, 0.9, WOOD), box(0, 6.9, -L / 2 + 0.4, 2.6, 0.5, 0.7, WOOD_DARK)); // ともの柱
  const half = (z) => 1.0 + 3.6 * (1 - (z / (L / 2 + 1)) ** 2); // 舟の幅（半分）
  for (let z = -10; z <= 10; z += 2.5) {
    const w = half(z);
    b.push(box(0, 1.85, z, 2 * (w - 0.7), 0.35, 0.5, WOOD_LIGHT)); // 肋材の底
    for (const s of [-1, 1]) b.push(box(s * (w - 0.55), 2.35, z, 1.3, 0.9, 0.5, WOOD_LIGHT), box(s * w, 4.6, z, 0.5, 3.8, 0.5, WOOD_LIGHT)); // 肋材（曲がり）
  }
  const wm = half(0);
  for (const s of [-1, 1]) {
    b.push(box(s * wm, 6.6, -1.5, 0.45, 0.4, 17, WOOD_DARK)); // ふちの材（途中まで）
    b.push(box(s * (wm - 0.2), 2.6, -1.5, 0.22, 1.2, 16, '#c79a62'), box(s * (wm - 0.08), 3.7, -2.5, 0.22, 1.0, 12, '#b98952'), box(s * (wm - 0.04), 4.7, -4, 0.22, 0.9, 7, '#c79a62')); // 張りかけの板
    for (const z of [-10, -4, 2, 8]) b.push(box(s * (wm + 2.3), 3.6, z, 0.35, 7.2, 0.35, WOOD_DARK)); // 足場の柱
    b.push(box(s * (wm + 2.3), 5.2, -1, 1.5, 0.25, 20, WOOD)); // 足場の板
  }
  b.push(box(-9, 0.5, -7, 1.8, 1.0, 4.2, WOOD_LIGHT), box(-9, 1.2, -7, 1.8, 0.4, 3.6, '#c79a62')); // 板の山
  for (let k = 0; k < 3; k++) b.push(box(9.2, 0.4 + k * 0.62, -8 + (k % 2) * 0.3, 1.0, 0.6, 5.0, k % 2 ? '#8a5a34' : '#7a4f2c')); // 丸太
  b.push(box(-8.4, 1.3, 9.5, 0.3, 2.6, 0.3, WOOD_DARK), box(-8.4, 2.5, 9.5, 2.6, 1.0, 0.15, WHITE), box(-8.4, 2.5, 9.6, 2.2, 0.32, 0.1, RED)); // 看板
  b.push(box(0.5, 8.0, L / 2 + 0.8, 1.1, 0.7, 0.1, RED)); // へさきの旗
  return {
    label: '造船所', boxes: b, height: 8.4,
    footprint: { x0: -10, x1: 10, z0: -L / 2 - 1, z1: L / 2 + 1.4 },
    spots: [{ x: 8, z: 2, fx: 0, fz: 2, jobs: ['大工', '島民', '探検家', '漁師'], label: '造船所', spread: 3.5 }, { x: -8, z: -2, fx: 0, fz: -2, jobs: ['大工', '島民', '農家', '料理人'], label: '造船所', spread: 3.5 }],
  };
}


// 大きな舟（17日目に完成）：島民みんなで渡る帆船。へさき（+z）は海の方。原点は船底
function bigship({ afloat = false } = {}) {
  const b = [];
  const L = 26, Y = afloat ? -0.6 : 1.0; // 浜では船台の上
  if (!afloat) for (let z = -11; z <= 11; z += 4) b.push(box(0, 0.45, z, 3.0, 0.9, 1.0, WOOD_DARK));
  const half = (z) => 1.0 + 3.6 * (1 - (z / (L / 2 + 1)) ** 2);
  b.push(box(0, Y + 0.3, 0, 1.0, 0.8, L - 2, WOOD)); // 竜骨
  for (let z = -12; z <= 12; z += 2) { // 船体（板を張った外板）
    const w = half(z);
    b.push(box(0, Y + 1.0, z, 2 * (w - 0.9), 1.0, 2.05, '#9c6b3c'));
    b.push(box(0, Y + 2.2, z, 2 * (w - 0.3), 1.4, 2.05, '#b07a45'));
    b.push(box(0, Y + 3.7, z, 2 * w, 1.6, 2.05, z % 4 ? '#c38a50' : '#b07a45'));
    b.push(box(0, Y + 3.0, z, 2 * w + 0.08, 0.18, 2.06, '#6e4a2c')); // すき間に詰めた槙肌の線
  }
  b.push(box(0, Y + 4.6, 0, 2 * half(0) - 0.6, 0.3, L - 3, '#d8b07a')); // 甲板
  for (const s of [-1, 1]) b.push(box(s * half(0), Y + 5.0, -1, 0.45, 0.6, L - 6, WOOD_DARK)); // ふち
  b.push(box(0, Y + 3.8, L / 2 + 0.4, 0.9, 5.0, 1.4, WOOD), box(0, Y + 6.6, L / 2 + 1.1, 0.7, 1.4, 0.7, WOOD_DARK)); // へさき
  b.push(box(0, Y + 4.4, -L / 2 + 0.6, 2.8, 4.0, 1.2, '#9c6b3c'), box(0, Y + 6.8, -L / 2 + 1.6, 4.4, 1.0, 3.2, '#b07a45')); // とも（船尾の小屋）
  for (const [z, H] of [[4, 15], [-5, 12]]) { // 帆柱と帆
    b.push(box(0, Y + 4.6 + H / 2, z, 0.6, H, 0.6, WOOD_DARK), box(0, Y + 4.6 + H - 1.5, z, 7.4, 0.35, 0.35, WOOD_DARK));
    b.push(box(0, Y + 4.6 + H * 0.55, z + 0.3, 7.0, H * 0.6, 0.15, WHITE), box(0, Y + 4.6 + H * 0.55, z + 0.38, 7.0, 1.0, 0.1, RED));
  }
  b.push(box(0.3, Y + 4.6 + 15 + 0.6, 4, 0.1, 1.0, 1.8, RED)); // 旗
  return {
    label: '大きな舟', boxes: b, height: Y + 21,
    footprint: { x0: -6, x1: 6, z0: -L / 2 - 1, z1: L / 2 + 2 },
    spots: [{ x: 7.5, z: 0, fx: 0, fz: 0, jobs: ['大工', '島民', '探検家', '漁師'], label: '大きな舟', spread: 4 }],
  };
}
// 温泉宿（17日目）：向こうの島の温泉のとなり。瓦屋根・のれん・湯上り処の縁台
function inn() {
  const b = [];
  b.push(box(0, 0.3, 0, 14, 0.6, 9, '#8a8692'), box(0, 2.2, 0, 12, 3.2, 7, '#e8dcc0'), box(0, 2.2, 3.52, 12.02, 3.2, 0.05, '#d4c4a0'));
  for (const x of [-5.8, -2, 2, 5.8]) b.push(box(x, 2.2, 3.56, 0.4, 3.2, 0.12, '#6e4a2c'));
  b.push(box(0, 4.2, 0, 13.6, 0.6, 8.6, '#4a5560'), box(0, 4.8, 0, 11.4, 0.6, 6.4, '#4a5560'), box(0, 5.4, 0, 8.6, 0.6, 4.0, '#3e4852'), box(0, 5.8, 0, 6, 0.3, 1.2, '#3e4852')); // 瓦屋根
  b.push(box(0, 2.8, 3.62, 3.0, 1.4, 0.08, '#2b4f8a'), box(-0.5, 2.8, 3.66, 0.12, 1.4, 0.05, '#e8dcc0')); // のれん
  b.push(box(0, 1.5, 3.62, 2.6, 2.4, 0.06, '#3a2a1c')); // 入口
  b.push(box(5.2, 0.8, 6.0, 3.4, 0.3, 1.4, '#c0392f'), box(5.2, 0.4, 6.0, 0.3, 0.8, 1.2, WOOD_DARK)); // 湯上り処の縁台（赤い毛氈）
  b.push(box(-6.4, 3.6, 4.2, 0.3, 1.6, 0.3, WOOD_DARK), box(-6.4, 4.7, 4.2, 1.6, 0.9, 0.12, '#f6efe0'), box(-6.4, 4.7, 4.28, 0.5, 0.5, 0.05, RED)); // ♨の看板
  return { label: '温泉宿', boxes: b, height: 6, footprint: { x0: -7, x1: 7, z0: -4.5, z1: 7 }, spots: [{ x: 0, z: 6, fx: 0, fz: 0, jobs: ['島民'], label: '温泉宿の前', spread: 3 }] };
}

// 大きな壺（17日目、温泉のそばで掘り出した）
function jar() {
  const b = [];
  const R = [[0.2, 1.6], [0.6, 2.2], [1.1, 2.6], [1.6, 2.7], [2.1, 2.5], [2.6, 2.0], [3.0, 1.4], [3.3, 1.1]];
  for (const [y, w] of R) b.push(box(0, y + 0.25, 0, w, 0.5, w, '#a0623a'), box(0, y + 0.25, 0, w * 0.75, 0.52, w * 1.02, '#b8744a'));
  b.push(box(0, 1.9, 0, 2.72, 0.2, 2.72, '#e8c88a')); // 帯
  b.push(box(0, 3.75, 0, 1.6, 0.3, 1.6, '#6e4a2c'), box(0, 4.0, 0, 0.5, 0.3, 0.5, '#6e4a2c')); // ふた
  return { label: '大きな壺', boxes: b, height: 4.2, footprint: { x0: -1.5, x1: 1.5, z0: -1.5, z1: 1.5 }, spots: [] };
}

export const BUILDING_TYPES = { jar, bigship, inn, balloon, shipyard, hall, treasures, boat,  hut, field, pier, watchtower, still, ruins, workshop, bigcrate, bigfield, bearhouse, stage, lighthouse, cave, dorm, ranch, cafe, caveroom, shops };
export const BUILDING_LABELS = { jar: '大きな壺', bigship: '大きな舟', inn: '温泉宿', balloon: '熱気球', shipyard: '造船所', hall: '集会所', treasures: 'おみやげ', boat: '小舟',  hut: '小屋', field: '畑', pier: '桟橋', watchtower: '見張り台', still: '蒸留装置', ruins: '昔の住人の跡', workshop: '石の作業場', bigcrate: '大きな木箱', bigfield: '大きな畑', bearhouse: 'クマの家', stage: 'ステージ', lighthouse: '灯台', cave: '洞窟', dorm: 'みんなの宿舎', ranch: '牧場', cafe: 'カフェ', caveroom: '洞窟の中', shops: '商店街' };

// 広場のたき火（建物データではなく、島に最初からある）
export function campfireBoxes() {
  const STONE = '#8d8f98';
  const STONE_D = '#6f7079';
  const b = [];
  const ring = [
    [-0.9, 0],
    [0.9, 0],
    [0, -0.9],
    [0, 0.9],
    [-0.65, -0.65],
    [0.65, -0.65],
    [-0.65, 0.65],
    [0.65, 0.65],
  ];
  ring.forEach(([x, z], n) => b.push(box(x, 0.2, z, 0.5, 0.4, 0.5, n % 2 ? STONE : STONE_D)));
  b.push(box(0, 0.25, 0, 1.2, 0.25, 0.3, WOOD_DARK));
  b.push(box(0, 0.3, 0, 0.3, 0.25, 1.2, WOOD));
  // 丸太のいす
  b.push(box(-3.0, 0.3, 0.6, 0.7, 0.6, 2.2, WOOD));
  b.push(box(2.9, 0.3, -0.8, 0.7, 0.6, 2.2, WOOD));
  b.push(box(0.4, 0.3, 3.1, 2.2, 0.6, 0.7, WOOD));
  return b;
}

const rad = (deg) => (deg * Math.PI) / 180;

// state.json の buildings を解決する。
// 戻り値：{ list, blocked:Set, reserved:Set, decks:Map }
export function resolveBuildings(defs, terrain) {
  const { idx, cellOf, cellCenter, inGrid, h } = terrain;
  const list = [];
  const blocked = new Set();
  const reserved = new Set();
  const decks = new Map();

  (defs || []).forEach((src, n) => {
    const make = BUILDING_TYPES[src.type] || signpost;
    const def = make(src);
    let x = Number(src.x) || 0;
    let z = Number(src.z) || 0;
    const rot = Number(src.rot) || 0;
    if (def.snapToCell) {
      const c = cellOf(x, z);
      const cc = cellCenter(c.i, c.j);
      x = cc.x;
      z = cc.z;
    }
    const sin = Math.sin(rad(rot));
    const cos = Math.cos(rad(rot));
    const toWorld = (lx, lz) => ({ x: x + lx * cos + lz * sin, z: z - lx * sin + lz * cos });
    const toLocal = (wx, wz) => {
      const dx = wx - x;
      const dz = wz - z;
      return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
    };

    // 周辺のマスを走査して、敷地・床・地面の高さを求める
    const c0 = cellOf(x, z);
    const R = 14;
    let baseY = -Infinity;
    const foot = [];
    for (let dj = -R; dj <= R; dj++) {
      for (let di = -R; di <= R; di++) {
        const i = c0.i + di;
        const j = c0.j + dj;
        if (!inGrid(i, j)) continue;
        const cc = cellCenter(i, j);
        const l = toLocal(cc.x, cc.z);
        const k = idx(i, j);
        const f = def.footprint;
        if (f) {
          if (l.x >= f.x0 && l.x <= f.x1 && l.z >= f.z0 && l.z <= f.z1) {
            blocked.add(k);
            foot.push(k);
            baseY = Math.max(baseY, h[k]);
          }
          const m = 2.2; // 木や岩を置かない余白
          if (l.x >= f.x0 - m && l.x <= f.x1 + m && l.z >= f.z0 - m && l.z <= f.z1 + m + 2.5) reserved.add(k);
        }
        const rv = def.reserve; // 木や岩を置かないだけの広い囲い（牧場の柵の中など。歩ける）
        if (rv && l.x >= rv.x0 && l.x <= rv.x1 && l.z >= rv.z0 && l.z <= rv.z1) reserved.add(k);
        const d = def.deck;
        if (d) {
          if (l.x >= d.x0 && l.x <= d.x1 && l.z >= d.z0 && l.z <= d.z1) {
            if (h[k] < d.y + 0.5) decks.set(k, d.y);
          }
          if (l.x >= d.x0 - 4 && l.x <= d.x1 + 5 && l.z >= d.z0 - 3 && l.z <= d.z1 + 3) reserved.add(k);
        }
      }
    }
    if (def.absoluteY) {
      baseY = 0;
    } else if (!foot.length) {
      baseY = Math.max(1, h[idx(c0.i, c0.j)]);
    } else {
      // 敷地は整地する（高さの中央値にそろえる）。開拓で地面がならされる、という扱い。
      const hs = foot.map((k) => h[k]).sort((a, b) => a - b);
      baseY = Math.max(1, hs[Math.floor((hs.length - 1) / 2)]);
      for (const k of foot) h[k] = baseY;
    }

    const spots = def.spots.map((s) => {
      const p = toWorld(s.x, s.z);
      const f = toWorld(s.fx, s.fz);
      return { x: p.x, z: p.z, fx: f.x, fz: f.z, jobs: s.jobs, label: src.name || s.label, spread: s.spread ?? 0.9, building: src.id || `b${n}`, audience: !!s.audience };
    });

    list.push({
      id: src.id || `b${n}`,
      type: BUILDING_TYPES[src.type] ? src.type : 'unknown',
      typeLabel: def.label,
      name: src.name || def.label,
      builtDay: src.builtDay ?? null,
      note: src.note || '',
      x,
      z,
      y: baseY,
      rot,
      height: def.height,
      boxes: def.boxes,
      foundation: !def.absoluteY, // 斜面でも浮かないよう、土台を下へ伸ばす
      footprintLocal: def.footprint || null,
      spots,
      fires: (def.fires || []).map((f) => ({ ...toWorld(f.x, f.z), y: baseY + f.y })),
      stageSpots: def.stageSpots ? def.stageSpots.map(([lx, lz]) => ({ ...toWorld(lx, lz), y: baseY + def.stageTop, f: toWorld(lx, lz + 6) })) : null,
    });
  });

  return { list, blocked, reserved, decks };
}

export { N, CELL };
