// お店の品物のドット絵：手に持つ物（風船・ランタン・風車）、ペット（ネコ・イヌ・子ヤギ・ヤドカリ・オウム）、お店のアイコン。
// 島民のスプライト（pixelart.js の 18×24）と同じ1ドットの大きさで描く。

import { makeCanvas, outlineRegion, pixelBuffer, INK, FRAME_W, FRAME_H, FRAME_COUNT, FRAMES, RING_PAL, GOGGLE_PAL, CROWN_PAL, SHELL_PAL, HIBISCUS_PAL, ringColor } from './pixelart.js';
const LEAFC = '#4fae4a';

// ---- 手に持つ物：島民のコマに重ねる「上乗せ」のスプライト ----------------------------
// 上に OVER_EXTRA ドットの余白（風船が頭の上に浮かぶぶん）。下の 24 ドットは島民のコマとぴったり重なる。
export const OVER_EXTRA = 20;
export const OVER_H = FRAME_H + OVER_EXTRA;
export const PHASES = 4; // 揺れ・回転のコマ（風船のゆれ、風車の回転）

// コマごとの「前の手」の位置（右向き、16×22 の格子）
const HAND = {
  [FRAMES.idle]: [12, 13], [FRAMES.walkA]: [12, 12], [FRAMES.walkB]: [12, 13], [FRAMES.workA]: [13, 8], [FRAMES.workB]: [14, 12],
  [FRAMES.cheer]: [13, 7], [FRAMES.sit]: [12, 15], [FRAMES.shock]: [14, 9], [FRAMES.eat]: [11, 9],
};
export function handOf(frame, short = false) {
  let [x, y] = HAND[frame] || HAND[FRAMES.idle];
  if (short && y <= 17) y += 1; // 背の低い人は上半身が1段下
  return [x, y];
}
const BUSY = new Set([FRAMES.workA, FRAMES.workB, FRAMES.eat]); // 仕事中・食事中は、ランタンと風車を置いている

export const LANTERN = {
  amber: { glass: '#ffe08a', glow: '#ffb347' },
  sky: { glass: '#d4f6ff', glow: '#6fd8ff' },
  pink: { glass: '#ffd6ee', glow: '#ff7ac8' },
  green: { glass: '#dcffd0', glow: '#7dff8a' },
};
const BALLOON = {
  red: ['#e8475f', '#ff9aa8', '#b8304a'],
  yellow: ['#f6d34a', '#fff3b0', '#c9a21f'],
  sky: ['#5cc8ff', '#d4f6ff', '#2f8fc9'],
  pink: ['#ff8fc8', '#ffd6ee', '#d05a98'],
  purple: ['#a77ff0', '#dccbff', '#7a52c4'],
};
const RAINBOW = ['#e8475f', '#ff9a3c', '#f6d34a', '#57b86b', '#3f9ae0', '#a77ff0', '#e8475f'];
const PIN = {
  red: ['#e8475f', '#ffffff', '#e8475f', '#ffffff'],
  blue: ['#3f7fe0', '#f6d34a', '#3f7fe0', '#f6d34a'],
  green: ['#57b86b', '#ff8fc8', '#57b86b', '#ff8fc8'],
  rainbow: ['#e8475f', '#f6d34a', '#57b86b', '#3f7fe0'],
};
const STRING = '#6a6380';
const WOOD = '#c9a06a';
const IRON = '#5a3d24';

// 風船（たて7×よこ6）。top, x0 は格子の座標
function balloonPixels(put, v, x0, top) {
  const shape = [[1, 4], [0, 5], [0, 5], [0, 5], [0, 5], [0, 5], [1, 4]];
  shape.forEach(([a, b], r) => {
    for (let x = a; x <= b; x++) {
      let c;
      if (v === 'rainbow') c = RAINBOW[r];
      else {
        const [m, light, dark] = BALLOON[v] || BALLOON.red;
        c = m;
        if (x === b && r >= 2) c = dark;
        if ((x === 1 && (r === 1 || r === 2)) || (x === 2 && r === 1)) c = light;
      }
      put(x0 + x, top + r, c);
    }
  });
  put(x0 + 2, top + 7, v === 'rainbow' ? '#a77ff0' : (BALLOON[v] || BALLOON.red)[2]); // 結び目
}
// 線（ふちどりしない）。a→b をなめらかな曲線で
function stringLine(put, ax, ay, bx, by, bend) {
  let px = Math.round(ax), py = Math.round(ay);
  put(px, py, STRING);
  const n = Math.max(2, Math.abs(by - ay) * 2);
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const x = ax + (bx - ax) * u + bend * 4 * u * (1 - u);
    const y = ay + (by - ay) * u;
    const qx = Math.round(x), qy = Math.round(y);
    if (qx !== px || qy !== py) put(qx, qy, STRING);
    px = qx; py = qy;
  }
}
function lanternPixels(put, v, hx, hy) {
  const L = LANTERN[v] || LANTERN.amber;
  put(hx, hy + 1, IRON); // 取っ手
  for (let x = hx - 1; x <= hx + 2; x++) { put(x, hy + 2, IRON); put(x, hy + 6, IRON); }
  for (let y = hy + 3; y <= hy + 5; y++) {
    put(hx - 1, y, IRON); put(hx + 2, y, IRON);
    put(hx, y, L.glass); put(hx + 1, y, y === hy + 3 ? '#ffffff' : L.glass);
  }
}
// ランタンのガラスのまんなか：島民のスプライトの足もと（基準点）から見たドット数（右向き。左向きは x を反転）
export function lanternOffset(frame, short = false) {
  if (BUSY.has(frame)) return null;
  const [hx, hy] = handOf(frame, short);
  return { x: hx - 7, y: 17.5 - hy };
}
function pinwheelPixels(put, v, hx, hy, ph, outlineOnly) {
  const cols = PIN[v] || PIN.red;
  const sx = Math.min(hx + 2, 14);
  const cy = hy - 8;
  if (!outlineOnly) {
    put(hx + 1, hy, WOOD); put(hx + 1, hy - 1, WOOD);
    for (let y = cy + 2; y <= hy - 2; y++) put(sx, y, WOOD);
  }
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (!dx && !dy) { put(sx, cy, '#f6d34a'); continue; }
      const r = Math.hypot(dx, dy);
      if (r > 2.3) continue;
      let a = Math.atan2(dy, dx) / (Math.PI / 2);
      a -= Math.floor(a / 4) * 4;
      const sector = Math.floor(a), frac = a - sector;
      if (frac > 0.78 && r > 1.5) continue; // 羽の切れこみ
      put(sx + dx, cy + dy, cols[(sector + ph) % 4]);
    }
  }
}

// 手に持つ物の上乗せアトラス：横 = コマ × ゆれ（PHASES）、縦 = 右向き・左向き
export function handAtlas(look, hand) {
  const W = FRAME_W, H = OVER_H;
  const B = pixelBuffer(W * FRAME_COUNT * PHASES, H * 2);
  for (let row = 0; row < 2; row++) {
    for (let f = 0; f < FRAME_COUNT; f++) {
      for (let ph = 0; ph < PHASES; ph++) {
        const ox = (f * PHASES + ph) * W, oy = row * H;
        const put = (gx, gy, col) => {
          const fx = row === 0 ? gx + 1 : 16 - gx;
          const fy = gy + 1 + OVER_EXTRA;
          if (fx < 0 || fx >= W || fy < 0 || fy >= H || !col) return;
          B.put(ox + fx, oy + fy, col);
        };
        const [hx, hy] = handOf(f, look?.short);
        let after = null;
        if (hand.id === 'balloon') {
          const bob = [0, -1, -1, 0][ph], sway = [0, 0, 1, 1][ph];
          const x0 = 11 + sway, top = -19 + bob;
          balloonPixels(put, hand.v, x0, top);
          after = () => stringLine(put, x0 + 2, top + 8, hx, hy - 1, sway ? -0.8 : 0.8);
        } else if (hand.id === 'lantern') {
          if (!BUSY.has(f)) lanternPixels(put, hand.v, hx, hy);
        } else if (hand.id === 'pinwheel') {
          if (!BUSY.has(f)) pinwheelPixels(put, hand.v, hx, hy, ph);
        }
        B.outline(ox, oy, W, H);
        if (after) after();
      }
    }
  }
  return B.toCanvas();
}

// ---- ペット ----------------------------------------------------------------
export const PET_W = 16;
export const PET_H = 14;
export const PET_FR = { walkA: 0, walkB: 1, idle: 2, sit: 3, spA: 4, spB: 5 };
export const PET_COUNT = 6;
// オウムが肩にとまる足の位置（コマの上から何ドット目の下か）
export const PARROT_FEET = 12;

const hash2 = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// 文字の格子（14×12、右向き、足は一番下の段）
const CAT_BODY = [
  '..............',
  '..............',
  '...F.....F...F',
  '..F......FFFFF',
  '..F......FEFEF',
  '...F.....FWNWF',
  '...FFFFFFFFFF.',
  '...FFFFFFFFFF.',
  '....FFWWWWFF..',
  '..............',
  '..............',
  '..............',
];
const CAT_SIT = [
  '..............',
  '..............',
  '......F...F...',
  '......FFFFF...',
  '......FEFEF...',
  '......FWNWF...',
  '.....FFFFFFF..',
  '.....FFWWWFF..',
  '.....FFWWWFF..',
  '....FFFWWWFF..',
  '..FFFFFWWWFF..',
  '...FFFFWFWFF..',
];
const CAT_GROOM = CAT_SIT.map((r, y) => (y === 4 ? '......FKFKF...' : y === 5 ? '.....WFWNWF...' : y === 6 ? '.....WFFFFFF..' : r));
const CAT_SLEEP = [
  '..........ZZZZ',
  '............Z.',
  '...........Z..',
  '..........ZZZZ',
  '..............',
  '..............',
  '..............',
  '.........F..F.',
  '...FFFFFFFFFF.',
  '..FFFFFFFKFKF.',
  '..FFFFFFFFWFF.',
  '..DDFFFFFFFFF.',
];
const GOAT_BODY = [
  '..............',
  '.........HH...',
  '..........FFF.',
  '.........DFEFF',
  '..........FFFN',
  '..F.......FW..',
  '..FFFFFFFFFF..',
  '..FFFFFFFFFF..',
  '...FFFFFFFF...',
  '..............',
  '..............',
  '..............',
];
const GOAT_GRAZE = [
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..F...........',
  '..FFFFFFFFFH..',
  '..FFFFFFFFFFH.',
  '...FFFFFFFFFF.',
  '.........DFEFF',
  '..........FFFN',
  '..............',
];
const CRAB = [
  '..............',
  '..............',
  '..............',
  '..............',
  '....SSS.......',
  '...STTTS......',
  '..STSSSTS.....',
  '..STSTSTS.E.E.',
  '..STSSTTS.R.R.',
  '...SSSSSRRRRCC',
  '....SSSRRRRRCC',
  '..............',
];
const CRAB_WAVE = CRAB.map((r, y) => (y === 7 ? '..STSTSTS.E.EC' : y === 8 ? '..STSSTTS.R.CC' : y === 9 ? '...SSSSSRRRR..' : y === 10 ? '....SSSRRRRR..' : r));
const CRAB_HIDE = CRAB.map((r, y) => (y === 7 ? '..STSTSTS.....' : y === 8 ? '..STSSTTS.....' : y === 9 ? '...SSSSSE.....' : y === 10 ? '....SSSS......' : r));
const PARROT = [
  '..............',
  '..............',
  '.......CC.....',
  '......FFFF....',
  '.....FFFEFB...',
  '.....FFFFBB...',
  '.....GFFYY....',
  '....GGFFYY....',
  '....GGFFY.....',
  '....GGGF......',
  '...TT.KK......',
  '..TT..........',
];
const PARROT_UP = [
  '..............',
  '...G..........',
  '...GG..CC.....',
  '....GGFFFF....',
  '.....FFFEFB...',
  '.....FFFFBB...',
  '......FFYY....',
  '......FFYY....',
  '......FFY.....',
  '.....TTF......',
  '...TT.........',
  '..............',
];
const PARROT_DOWN = [
  '..............',
  '..............',
  '.......CC.....',
  '......FFFF....',
  '.....FFFEFB...',
  '.....FFFFBB...',
  '......FFYY....',
  '....GGFFYY....',
  '...GGGFFY.....',
  '..GG.TTF......',
  '...TT.........',
  '..............',
];

// 無料のペット：ヒヨコ・子ガメ
const CHICK = [
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '........FFF...',
  '.......FFFEF..',
  '...FFFFFFFFFB.',
  '..FFFWWFFFFF..',
  '...FFWWFFFF...',
  '....FFFFFF....',
  '..............',
];
const CHICK_PECK = [
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '...FFFFF......',
  '..FFFWWFFFFF..',
  '...FFWWFFFEF..',
  '....FFFFFFFFB.',
  '..............',
];
const CHICK_FLAP = CHICK.map((r, y) => (y === 7 ? '...FWWFFFFFFB.' : y === 8 ? '..FFWWWFFFFF..' : y === 9 ? '...FFFFFFFF...' : r));
const CHICK_SIT = ['..............', '..............', '..............', '..............', '..............', '..............', '........FFF...', '.......FFFEF..', '...FFFFFFFFFB.', '..FFFWWFFFFF..', '...FFWWFFFF...', '....FFFFFF....'];
const TURTLE = [
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '..............',
  '....SSSSS.....',
  '...STSSSTS.HH.',
  '..SSSTTTSSSHHE',
  '..DDDDDDDDDHH.',
  '..............',
];
const TURTLE_UP = TURTLE.map((r, y) => (y === 7 ? '....SSSSS..HH.' : y === 8 ? '...STSSSTS.HHE' : y === 9 ? '..SSSTTTSSSHH.' : r)); // 首をのばす
const TURTLE_HIDE = TURTLE.map((r, y) => (y === 8 ? '...STSSSTS....' : y === 9 ? '..SSSTTTSSS...' : y === 10 ? '..DDDDDDDDD...' : r)); // 甲らにかくれる
const PAL = {
  cat: {
    white: { F: '#f7f3ea', D: '#d6d0c4', W: '#ffffff', E: '#3f6fb5', N: '#f08a9a', K: INK, Z: '#ffffff' },
    black: { F: '#3b3846', D: '#2a2833', W: '#3b3846', E: '#f2d14a', N: '#8a6a7a', K: '#8a86a0', Z: '#ffffff' },
    tora: { F: '#f0a04a', D: '#c66a22', W: '#fff3e0', E: INK, N: '#f08a9a', K: INK, Z: '#ffffff', pat: 'stripe' },
    mike: { F: '#fffaf2', D: '#d6d0c4', W: '#ffffff', E: INK, N: '#f08a9a', K: INK, Z: '#ffffff', pat: 'calico', P: '#f0a04a', Q: '#3b3846' },
    saba: { F: '#a7a7b3', D: '#5f5f6b', W: '#ffffff', E: '#57b86b', N: '#f08a9a', K: INK, Z: '#ffffff', pat: 'stripe' },
    gray: { F: '#8f96a8', D: '#737a8c', W: '#c9cdd8', E: '#7dd36b', N: '#c08a9a', K: INK, Z: '#ffffff' },
  },
  goat: {
    white: { F: '#f7f3ea', D: '#cfc8bb', W: '#ffffff', H: '#b7a58a', E: INK, N: '#e08a9a', L: '#8a7a66' },
    brown: { F: '#b07a4a', D: '#7a4f2c', W: '#e8d5b8', H: '#e0d2b8', E: INK, N: '#5a3d24', L: '#4a3020' },
    black: { F: '#3b3846', D: '#2a2833', W: '#8a86a0', H: '#d8c8a8', E: '#f2d14a', N: '#6a5a6a', L: '#1f1d27' },
    spot: { F: '#f7f3ea', D: '#cfc8bb', W: '#ffffff', H: '#b7a58a', E: INK, N: '#e08a9a', L: '#8a7a66', pat: 'patch', P: '#b07a4a' },
  },
  crab: {
    white: { S: '#f4ecd8', T: '#c9b48a', R: '#ef6a3c', C: '#d9503f', E: INK, L: '#b8431f' },
    pink: { S: '#ffc2d6', T: '#e07a9a', R: '#ef6a3c', C: '#d9503f', E: INK, L: '#b8431f' },
    sky: { S: '#bfefff', T: '#4aa8c9', R: '#ef6a3c', C: '#d9503f', E: INK, L: '#b8431f' },
    stripe: { S: '#ffe08a', T: '#e8643c', R: '#ef6a3c', C: '#d9503f', E: INK, L: '#b8431f', pat: 'shellstripe' },
  },
  chick: {
    yellow: { F: '#f6d34a', W: '#e8b830', E: INK, B: '#f0903a', L: '#f0903a' },
    brown: { F: '#c9945a', W: '#a3713e', E: INK, B: '#f0903a', L: '#e8803a' },
  },
  turtle: {
    green: { S: '#57b86b', T: '#3f8a48', D: '#2f6b38', H: '#a8d878', E: INK },
    brown: { S: '#b07a4a', T: '#8a5a34', D: '#6e4526', H: '#c8d89a', E: INK },
  },
  parrot: {
    red: { F: '#e8475f', G: '#3f7fe0', Y: '#f6d34a', T: '#3f7fe0', B: '#f4efe2', K: '#5a5470', E: INK },
    bluegold: { F: '#3f7fe0', G: '#2f5fb5', Y: '#f6d34a', T: '#2f5fb5', B: '#3b3846', K: '#5a5470', E: INK },
    green: { F: '#57b86b', G: '#2f8a44', Y: '#a8e07a', T: '#3f7fe0', B: '#f4efe2', K: '#5a5470', E: INK, C: '#e8475f' },
    white: { F: '#ffffff', G: '#e2ddd2', Y: '#ffffff', T: '#e2ddd2', B: '#3b3846', K: '#5a5470', E: INK, C: '#f6d34a' },
  },
};

// 犬種：脚の長さ・胴の長さ・耳・しっぽ・毛の色と模様
const DOG = {
  shiba: { legs: 3, x0: 3, x1: 10, ear: 'prick', tail: 'curl', F: '#e0913f', D: '#b86a26', W: '#fff3e0', pat: 'urajiro' },
  kuroshiba: { legs: 3, x0: 3, x1: 10, ear: 'prick', tail: 'curl', F: '#3b3846', D: '#2a2833', W: '#fff3e0', T: '#d08a4a', pat: 'urajiro', tan: true },
  dachs: { legs: 2, x0: 1, x1: 10, ear: 'flop', tail: 'thin', F: '#8a4b25', D: '#5e3216', W: '#a8653a' },
  poodle: { legs: 3, x0: 3, x1: 10, ear: 'fluffy', tail: 'pom', F: '#e8b27a', D: '#c98d55', W: '#f6d3a8', pat: 'curl' },
  corgi: { legs: 2, x0: 2, x1: 10, ear: 'big', tail: 'bob', F: '#e0893a', D: '#b86a26', W: '#ffffff', pat: 'corgi' },
  dalmatian: { legs: 4, x0: 3, x1: 10, ear: 'flop', tail: 'thin', F: '#ffffff', D: '#d6d0c4', W: '#ffffff', pat: 'spots', S: '#2b2833' },
};

// イヌを1コマ描く（put(x, y, 色)）
function drawDog(put, b, fr) {
  const L = b.legs, top = 9 - L, bot = 11 - L; // 胴は top〜bot の3段
  const { x0, x1 } = b;
  const col = (k, x, y) => {
    if (k === 'F') {
      if (b.pat === 'curl' && (x + y) % 2 === 0) return b.D;
      if (b.pat === 'spots' && hash2(x, y, 7) < 0.2) return b.S;
    }
    return b[k] || b.F;
  };
  const P = (x, y, k) => put(x, y, col(k, x, y));
  const sit = fr === PET_FR.sit;
  const wag = fr === PET_FR.spB ? 1 : 0;
  const hy = sit ? top - 1 : top; // 座ると頭が少し上がる（顔は同じ高さ）
  // 胴
  if (sit) {
    for (let y = top + 1; y <= 11; y++) for (let x = x0 + 3; x <= x1; x++) P(x, y, 'F');
    for (let y = 9; y <= 11; y++) for (let x = x0 + 1; x <= x0 + 3; x++) P(x, y, 'F'); // おしり
    P(x0, 11, 'F'); P(x0 - 1, 11, 'F'); // しっぽは地面に
  } else {
    for (let y = top; y <= bot; y++) for (let x = x0; x <= x1; x++) if (!((x === x0) && (y === top || y === bot))) P(x, y, 'F');
    if (b.pat === 'curl') for (let x = x0 + 1; x <= x1 - 1; x++) P(x, top - 1, 'F'); // ふわふわの背中
  }
  // 白いところ（裏白・コーギーの胸）
  if (b.pat === 'urajiro' || b.pat === 'corgi') {
    if (!sit) for (let x = x0 + 2; x <= x1 - 2; x++) P(x, bot, 'W');
    for (let y = hy + 1; y <= (sit ? 11 : bot); y++) { P(x1, y, 'W'); if (b.pat === 'corgi') P(x1 - 1, y, 'W'); }
  }
  // 脚（行：12-L 〜 11。いちばん下は足先）
  if (!sit) {
    const lx = fr === PET_FR.walkA ? [x0, x0 + 3, x1 - 2, x1 + 1] : [x0 + 1, x0 + 2, x1 - 1, x1];
    for (const x of lx) {
      for (let y = 12 - L; y <= 10; y++) P(x, y, b.tan && y === 10 ? 'T' : 'F');
      P(x, 11, b.pat === 'urajiro' || b.pat === 'corgi' ? 'W' : b.pat === 'curl' ? 'W' : 'F');
    }
  } else {
    for (const x of [x1 - 1, x1]) { P(x, 11, 'W'); }
  }
  // 頭（x1-1〜x1+2、hy-3〜hy）と鼻先
  for (let y = hy - 3; y <= hy; y++) for (let x = x1 - 1; x <= x1 + 2; x++) P(x, y, 'F');
  P(x1 + 3, hy - 1, 'F'); P(x1 + 3, hy, b.pat === 'urajiro' || b.pat === 'corgi' ? 'W' : 'F');
  put(x1 + 3, hy - 1, INK); // 鼻
  if (b.pat === 'urajiro' || b.pat === 'corgi') { P(x1 + 2, hy, 'W'); P(x1 + 1, hy, 'W'); }
  put(x1 + 1, hy - 2, INK); // 目
  if (b.tan) put(x1 + 1, hy - 3, b.T); // まゆ
  // 耳
  if (b.ear === 'prick') { P(x1, hy - 4, 'F'); P(x1, hy - 5, 'F'); P(x1 - 1, hy - 4, 'D'); }
  else if (b.ear === 'big') { P(x1 - 1, hy - 4, 'F'); P(x1 - 1, hy - 5, 'F'); P(x1 + 1, hy - 4, 'F'); P(x1 + 1, hy - 5, 'F'); P(x1 + 1, hy - 4, 'W'); }
  else if (b.ear === 'flop') { for (let y = hy - 2; y <= hy; y++) put(x1 - 1, y, b.pat === 'spots' ? b.S : b.D); }
  else if (b.ear === 'fluffy') { P(x1, hy - 4, 'F'); P(x1 + 1, hy - 4, 'F'); for (let y = hy - 2; y <= hy + 1; y++) put(x1 - 1, y, b.D); }
  // しっぽ（spA・spB でふる）
  if (!sit) {
    const t = top;
    if (b.tail === 'curl') {
      const d = wag ? -1 : 0;
      P(x0 + d, t - 1, 'F'); P(x0 - 1 + d, t - 2, 'F'); P(x0 + d, t - 3, 'F'); P(x0 + 1 + d, t - 2, b.pat === 'urajiro' ? 'W' : 'F');
    } else if (b.tail === 'thin') {
      P(x0 - 1, t, 'F'); P(x0 - 2, wag ? t + 1 : t - 1, 'F');
    } else if (b.tail === 'pom') {
      P(x0 - 1, t, 'F'); const px = wag ? x0 - 3 : x0 - 2;
      for (let y = t - 2; y <= t - 1; y++) for (let x = px; x <= px + 1; x++) put(x, y, b.W);
    } else if (b.tail === 'bob') {
      P(x0 - 1, wag ? t : t + 1, 'F');
    }
  }
}

function drawGrid(put, rows, pal, pat) {
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const k = r[x];
      if (k === '.') continue;
      let c = pal[k];
      if (k === 'F' && pat === 'stripe' && ((y >= 6 && x % 3 === 1) || (y === 3 && x === 11))) c = pal.D;
      if (k === 'F' && pat === 'calico') {
        if (x <= 6 && y >= 6) c = pal.P;
        else if ((x >= 11 && y <= 3) || (y <= 5 && x <= 3)) c = pal.Q;
      }
      if (k === 'F' && pat === 'patch' && (hash2(x >> 1, y >> 1, 3) < 0.35)) c = pal.P;
      if (k === 'S' && pat === 'shellstripe' && y % 2 === 0) c = pal.T;
      if (k === 'T' && pat === 'shellstripe') c = pal.S;
      if (c) put(x, y, c);
    }
  });
}
function legs(put, xs, top, bot, color, foot) {
  for (const x of xs) { for (let y = top; y < bot; y++) put(x, y, color); put(x, bot, foot); }
}

// 1コマ描く（右向き）
function drawPet(put, kind, v, fr) {
  if (kind === 'dog') return drawDog(put, DOG[v] || DOG.shiba, fr);
  const pal = PAL[kind]?.[v] || Object.values(PAL[kind] || PAL.cat)[0];
  const pat = pal.pat;
  if (kind === 'cat') {
    if (fr === PET_FR.sit) return drawGrid(put, CAT_SIT, pal, pat);
    if (fr === PET_FR.spA) return drawGrid(put, CAT_SLEEP, pal, pat);
    if (fr === PET_FR.spB) return drawGrid(put, CAT_GROOM, pal, pat);
    drawGrid(put, CAT_BODY, pal, pat);
    const xs = fr === PET_FR.walkA ? [3, 6, 9, 12] : [4, 5, 10, 11];
    return legs(put, xs, 9, 11, pat === 'calico' ? pal.F : pal.F, pal.W);
  }
  if (kind === 'goat') {
    if (fr === PET_FR.spB) { legs(put, [3, 4, 7, 8], 9, 11, pal.F, pal.L); return drawGrid(put, GOAT_GRAZE, pal, pat); }
    drawGrid(put, GOAT_BODY, pal, pat);
    const xs = fr === PET_FR.walkA || fr === PET_FR.spA ? [2, 5, 8, 11] : [3, 4, 9, 10];
    return legs(put, xs, 9, 11, pal.F, pal.L);
  }
  if (kind === 'crab') {
    if (fr === PET_FR.spB) return drawGrid(put, CRAB_HIDE, pal, pat);
    drawGrid(put, fr === PET_FR.spA ? CRAB_WAVE : CRAB, pal, pat);
    const xs = fr === PET_FR.walkA ? [7, 9, 11] : fr === PET_FR.walkB ? [8, 10, 12] : [8, 10, 11];
    for (const x of xs) put(x, 11, pal.L);
    return;
  }
  if (kind === 'parrot') {
    const g = fr === PET_FR.spA ? PARROT_UP : fr === PET_FR.spB ? PARROT_DOWN : PARROT;
    return drawGrid(put, g, pal, pat);
  }
  if (kind === 'chick') {
    if (fr === PET_FR.sit) return drawGrid(put, CHICK_SIT, pal, pat);
    if (fr === PET_FR.spA) { drawGrid(put, CHICK_PECK, pal, pat); return legs(put, [6, 8], 11, 11, pal.L, pal.L); }
    drawGrid(put, fr === PET_FR.spB ? CHICK_FLAP : CHICK, pal, pat);
    const xs = fr === PET_FR.walkA ? [5, 8] : fr === PET_FR.walkB ? [6, 9] : [6, 8];
    return legs(put, xs, 11, 11, pal.L, pal.L);
  }
  if (kind === 'turtle') {
    if (fr === PET_FR.spB) return drawGrid(put, TURTLE_HIDE, pal, pat);
    drawGrid(put, fr === PET_FR.spA ? TURTLE_UP : TURTLE, pal, pat);
    const xs = fr === PET_FR.walkA ? [3, 9] : fr === PET_FR.walkB ? [4, 10] : [3, 10];
    for (const x of xs) put(x, 11, pal.H);
    return;
  }
}

const petCache = new Map();
export function petAtlas(kind, v) {
  const key = `${kind}:${v}`;
  if (petCache.has(key)) return petCache.get(key);
  const B = pixelBuffer(PET_W * PET_COUNT, PET_H * 2);
  for (let row = 0; row < 2; row++) {
    for (let f = 0; f < PET_COUNT; f++) {
      const ox = f * PET_W, oy = row * PET_H;
      const put = (x, y, col) => {
        if (!col || x < 0 || x > 13 || y < 0 || y > 11) return;
        B.put(ox + 1 + (row === 0 ? x : 13 - x), oy + 1 + y, col);
      };
      drawPet(put, kind, v, f);
      B.outline(ox, oy, PET_W, PET_H);
    }
  }
  const c = B.toCanvas();
  petCache.set(key, c);
  return c;
}

// ---- お店のアイコン（小さな canvas。CSS で拡大） ----
export function itemIcon(cat, id, v) {
  if (cat === 'pet') {
    const a = petAtlas(id, v);
    const c = makeCanvas(PET_W, PET_H);
    c.getContext('2d').drawImage(a, PET_FR.idle * PET_W, 0, PET_W, PET_H, 0, 0, PET_W, PET_H);
    return c;
  }
  const W = 16, H = 16;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const put = (x, y, col) => { if (!col || x < 0 || y < 0 || x >= W || y >= H) return; ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); };
  let after = null;
  if (id === 'balloon') {
    balloonPixels(put, v, 4, 1);
    after = () => stringLine(put, 6, 9, 7, 15, 0.8);
  } else if (id === 'lantern') {
    const L = LANTERN[v] || LANTERN.amber;
    for (let x = 4; x <= 11; x++) { put(x, 4, IRON); put(x, 13, IRON); }
    for (let y = 5; y <= 12; y++) { put(4, y, IRON); put(11, y, IRON); for (let x = 5; x <= 10; x++) put(x, y, (x === 6 && y <= 7) ? '#ffffff' : L.glass); }
    for (let x = 7; x <= 8; x++) { put(x, 2, IRON); put(x, 3, IRON); }
    for (let y = 6; y <= 11; y++) put(7, y, L.glow), put(8, y, L.glow);
  } else if (id === 'pinwheel') {
    for (let y = 8; y <= 15; y++) put(8, y, WOOD);
    const cols = PIN[v] || PIN.red;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      if (!dx && !dy) { put(8, 5, '#f6d34a'); continue; }
      const r = Math.hypot(dx, dy); if (r > 4.4) continue;
      let a = Math.atan2(dy, dx) / (Math.PI / 2); a -= Math.floor(a / 4) * 4;
      const sector = Math.floor(a), frac = a - sector;
      if (frac > 0.72 && r > 2) continue;
      put(8 + dx, 5 + dy, cols[sector]);
    }
  } else if (id === 'ring') {
    const rows = ['...XXXXXXXXXX...', '.XXXXX....XXXXX.', 'XXXX........XXXX', 'XXXX........XXXX', '.XXXXX....XXXXX.', '...XXXXXXXXXX...'];
    rows.forEach((r, y) => { for (let x = 0; x < 16; x++) if (r[x] === 'X') put(x, y + 5, ringColor(v, x >> 1, y < 2 ? 0 : y > 3 ? 2 : 1)); });
  } else if (id === 'goggles') {
    const lens = GOGGLE_PAL[v] || GOGGLE_PAL.sky;
    for (let x = 0; x < 16; x++) put(x, 8, '#3a3746');
    for (const x0 of [2, 9]) for (let y = 5; y <= 10; y++) for (let x = x0; x <= x0 + 4; x++) put(x, y, (x === x0 + 1 && y === 6) || (x === x0 + 2 && y === 6) || (x === x0 + 1 && y === 7) ? '#ffffff' : lens);
  } else if (id === 'shell') {
    const [a, b] = SHELL_PAL[v] || SHELL_PAL.white;
    for (let x = 2; x <= 13; x++) put(x, 3 + Math.round(Math.abs(x - 7.5) < 4 ? (4 - Math.abs(x - 7.5)) * 1.1 : 0), '#7a5236'); // ひも
    const fan = ['..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...'];
    fan.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === 'X') put(x + 4, y + 8, (x + y) % 3 === 0 ? b : a); });
    put(8, 7, b);
  } else if (id === 'hibiscus') {
    const [a, b] = HIBISCUS_PAL[v] || HIBISCUS_PAL.red;
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      const r = Math.hypot(dx, dy); if (r > 5.3) continue;
      const ang = Math.atan2(dy, dx), petal = Math.cos(ang * 5);
      if (r > 3.6 + petal * 1.6) continue;
      put(8 + dx, 7 + dy, r < 1.4 ? '#f6d34a' : petal > 0.3 && r > 2.5 ? a : b);
    }
    put(8, 2, '#f6d34a'); put(8, 3, '#e0a020'); put(8, 4, '#e0a020'); // めしべ
    put(2, 13, LEAFC); put(3, 12, LEAFC); put(4, 12, LEAFC); put(13, 13, LEAFC); put(12, 12, LEAFC);
  } else if (id === 'crown') {
    const cols = CROWN_PAL[v] || CROWN_PAL.pink;
    const ring = [[1, 9], [2, 10], [3, 10], [4, 11], [5, 11], [6, 11], [7, 11], [8, 11], [9, 11], [10, 11], [11, 10], [12, 10], [13, 9], [14, 8], [1, 8], [2, 7], [13, 7], [12, 6], [3, 6]];
    ring.forEach(([x, y]) => put(x, y, '#4fae4a'));
    [[2, 8], [5, 10], [8, 10], [11, 10], [13, 8], [4, 6], [8, 5], [11, 6]].forEach(([x, y], k) => {
      const c = cols[k % cols.length];
      put(x, y, c); put(x - 1, y, c); put(x + 1, y, c); put(x, y - 1, c); put(x, y + 1, c); put(x, y, '#f6d34a');
    });
  }
  outlineRegion(ctx, 0, 0, W, H);
  if (after) after();
  return c;
}
export { RING_PAL };
