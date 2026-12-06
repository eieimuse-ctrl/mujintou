// 海の向こうの島（14日目〜）：いまの島と同じつくり（ボクセルの地形＋木や岩）で、いまの島より大きい。
// いまの島に無いもの：火山（火口に溶岩）・ジャングル・桃色の花の森・大きな石の顔の遺跡・水晶・白い砂浜。
// 探検隊が上陸した浜は、いまの島（南西）に向いている。
// 島の中の座標（farX, farZ）＝ワールド座標 − FAR_CENTER。

import * as THREE from '../lib/three.module.js';
import { makeFastNoise2D, hash3, hash01 } from './rng.js';
import { terrainAtlas, voxelTexture, ATLAS_ROWS } from './pixelart.js';

export const FAR_CENTER = { x: 1890, z: -1380 };
// ジャングルの奥の温泉（島の中心からの位置）。15日目に「のろし」に見えたのは、この湯気（16日目に熱気球から分かった）
export const ONSEN = { x: -0.42 * 420, z: -0.2 * 420 };
export const FAR_SEED = 20261130;
const N = 420; // マス数（いまの島は 384）
const CELL = 2;
const HALF = (N * CELL) / 2;
const MIN_Y = -5;
const MAX_Y = 70;
// 上陸した浜（ワールド座標）。y は砂の高さ。dx, dz は浜から島の奥（北東）へ向かう向き
export const FAR_LANDING = { x: 1683.4, z: -1194.0, y: 1, dx: 0.743, dz: -0.669 };

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (du, dv, s) => Math.exp(-(du * du + dv * dv) / (s * s));
const lobe = (a, a0, w) => { let d = a - a0; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return Math.exp(-(d * d) / (w * w)); };

// 場所（島の正規化座標 u, v）
const VOLCANO = [0.18, -0.28];
const JUNGLE = [-0.42, -0.2];
const BLOSSOM = [0.45, 0.18];
const RUINS = [-0.08, 0.32];
const BEACH = [-0.6, 0.54]; // いまの島の方（南西）

const B = { SEA: 0, SAND: 1, GRASS: 2, JUNGLE: 3, BLOSSOM: 4, ASH: 5, LAVA: 6, RUIN: 7, ROCK: 8 };

function rawHeight(u, v, nz) {
  const r = Math.hypot(u, v);
  if (r > 1.25) return MIN_Y - 4;
  const a = Math.atan2(v, u);
  const wBeach = gauss(u - BEACH[0], v - BEACH[1], 0.3);
  const coast = 0.8 + 0.07 * Math.sin(a * 2 + 0.6) + 0.04 * Math.sin(a * 6 + 2.1) + 0.09 * nz.fbm(u * 2 + 40, v * 2 + 40, 3) + 0.05 * nz.fbm(u * 7 + 70, v * 7 + 70, 3) * (1 - 0.7 * wBeach)
    + 0.12 * lobe(a, -0.4, 0.18) - 0.1 * lobe(a, 1.6, 0.12) + 0.08 * lobe(a, -2.2, 0.16) + 0.04 * wBeach;
  const e = 1 - r / coast;
  let h;
  if (e <= 0) return e * 36;
  const inland = smooth(0.03, 0.2, e);
  h = 0.6 + 4 * smooth(0, 0.3, e) + 2 * e + (2.6 * nz.fbm(u * 3, v * 3, 4) + 1.2 * nz.fbm(u * 9 + 5, v * 9 + 5, 3)) * inland;
  // 火山：すそ野の広い円すい。てっぺんに火口
  const dv = Math.hypot(u - VOLCANO[0], v - VOLCANO[1]);
  h += (52 * Math.exp(-dv / 0.17) + 6 * nz.fbm(u * 6 + 9, v * 6 + 9, 2) * smooth(0.4, 0.1, dv)) * inland;
  h -= 22 * smooth(0.06, 0.02, dv); // 火口
  // ジャングル：起伏の多い丘
  const wJ = gauss(u - JUNGLE[0], v - JUNGLE[1], 0.32);
  h += (4 * nz.fbm(u * 8 + 3, v * 8 + 3, 3) + 6 * gauss(u - JUNGLE[0] - 0.08, v - JUNGLE[1] + 0.1, 0.12)) * wJ * inland;
  // 遺跡の台地：平らにならした高台
  const wR = smooth(0.2, 0.12, Math.hypot(u - RUINS[0], v - RUINS[1]));
  h = lerp(h, 9, wR * inland);
  // 花の森：なだらかな丘
  const wF = gauss(u - BLOSSOM[0], v - BLOSSOM[1], 0.25);
  h = lerp(h, 5 + 2 * nz.fbm(u * 5 + 20, v * 5 + 20, 2), wF * 0.7 * inland);
  // 浜（いまの島の方）は低く平ら
  h = lerp(h, Math.min(h, 0.9 + e * 5), Math.min(1, wBeach * 1.3));
  // 東の崖
  h += 5 * smooth(0.1, 0.5, nz.fbm(u * 3 + 300, v * 3 + 300, 2) + u * 0.6 - 0.4) * smooth(0, 0.04, e) * (1 - wBeach);
  return h;
}

export function generateFarTerrain(seed = FAR_SEED) {
  const nz = makeFastNoise2D(seed);
  const h = new Int8Array(N * N);
  const biome = new Uint8Array(N * N);
  const idx = (i, j) => j * N + i;
  for (let j = 0; j < N; j++) {
    const v = ((j - N / 2 + 0.5) * CELL) / HALF;
    for (let i = 0; i < N; i++) {
      const u = ((i - N / 2 + 0.5) * CELL) / HALF;
      h[idx(i, j)] = clamp(Math.round(rawHeight(u, v, nz)), MIN_Y, MAX_Y);
    }
  }
  const at = (i, j) => (i >= 0 && j >= 0 && i < N && j < N ? h[idx(i, j)] : MIN_Y);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const k = idx(i, j), y = h[k];
      if (y < 1) { biome[k] = B.SEA; continue; }
      const u = ((i - N / 2 + 0.5) * CELL) / HALF, v = ((j - N / 2 + 0.5) * CELL) / HALF;
      const sp = hash3(i, j, seed + 5);
      const steep = Math.max(Math.abs(at(i + 1, j) - y), Math.abs(at(i - 1, j) - y), Math.abs(at(i, j + 1) - y), Math.abs(at(i, j - 1) - y));
      const dv = Math.hypot(u - VOLCANO[0], v - VOLCANO[1]);
      let b = B.GRASS;
      if (y <= 2 && (gauss(u - BEACH[0], v - BEACH[1], 0.34) > 0.25 || y === 1)) b = B.SAND;
      else if (dv < 0.045 && y <= 40) b = B.LAVA;
      else if (dv < 0.2 + 0.03 * (sp - 0.5) && y >= 14) b = B.ASH;
      else if (steep >= 3) b = B.ROCK;
      else if (Math.hypot(u - RUINS[0], v - RUINS[1]) < 0.15 + 0.02 * sp) b = B.RUIN;
      else if (gauss(u - JUNGLE[0], v - JUNGLE[1], 0.3) > 0.35 + 0.1 * (sp - 0.5)) b = B.JUNGLE;
      else if (gauss(u - BLOSSOM[0], v - BLOSSOM[1], 0.24) > 0.35 + 0.1 * (sp - 0.5)) b = B.BLOSSOM;
      biome[k] = b;
    }
  }
  const heightAt = (wx, wz) => {
    const i = clamp(Math.floor((wx - FAR_CENTER.x) / CELL + N / 2), 0, N - 1), j = clamp(Math.floor((wz - FAR_CENTER.z) / CELL + N / 2), 0, N - 1);
    return h[idx(i, j)];
  };
  return { N, CELL, HALF, seed, nz, h, biome, idx, at, heightAt };
}

const COL = {
  [B.SAND]: ['#fbf1d6', '#f6ead0', '#fff6e0'],
  [B.GRASS]: ['#5fbf5a', '#57b553', '#68c763'],
  [B.JUNGLE]: ['#2e8a5c', '#2a8055', '#339463'],
  [B.BLOSSOM]: ['#9bd06a', '#93c862', '#a5d874'],
  [B.ASH]: ['#5b5560', '#524c57', '#655f6a'],
  [B.LAVA]: ['#ff6a1f', '#ff8a2a', '#ff5a14'],
  [B.RUIN]: ['#c9bfa6', '#c1b79d', '#d1c8b0'],
  [B.ROCK]: ['#8f8c98', '#86838f', '#99969f'],
};
const SEABED = { 0: '#f3ecc4', '-1': '#a7dccb', '-2': '#62bccb', '-3': '#3b93c6', '-4': '#2a78b6' };

function nearestTex(canvas, repeat) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// シーンに島を置く。返り値の group は、動画などで見え方を変えたいときに使う
export function addFarIsland(scene, { skip = null } = {}) {
  const T = generateFarTerrain();
  const { h, biome, idx, at, seed } = T;
  const group = new THREE.Group();
  group.name = 'farIsland';
  group.position.set(FAR_CENTER.x, 0, FAR_CENTER.z);
  const tmp = new THREE.Color();
  const atlas = nearestTex(terrainAtlas(), false);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: atlas });
  const lavaMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const TT = 0.25;
  const sides = [
    { di: 1, dj: 0, n: [1, 0, 0], c: [[1, 1], [1, 0]] },
    { di: -1, dj: 0, n: [-1, 0, 0], c: [[0, 0], [0, 1]] },
    { di: 0, dj: 1, n: [0, 0, 1], c: [[0, 1], [1, 1]] },
    { di: 0, dj: -1, n: [0, 0, -1], c: [[1, 0], [0, 0]] },
  ];
  const CH = 70;
  for (let j0 = 0; j0 < N; j0 += CH) for (let i0 = 0; i0 < N; i0 += CH) {
    const G = [{ pos: [], nor: [], col: [], uv: [], index: [] }, { pos: [], nor: [], col: [], uv: [], index: [] }];
    for (let j = j0; j < Math.min(N, j0 + CH); j++) for (let i = i0; i < Math.min(N, i0 + CH); i++) {
      const k = idx(i, j), y = h[k];
      if (y <= MIN_Y) continue;
      const b = biome[k], vv = Math.floor(hash01(i, j, seed + 21) * 3);
      const lava = b === B.LAVA;
      const g = G[lava ? 1 : 0];
      const top = y < 1 ? SEABED[Math.max(-4, y)] : COL[b][vv];
      const wall = y < 1 ? top : b === B.SAND ? '#ddc99a' : b === B.ASH || b === B.LAVA ? '#3f3a44' : b === B.ROCK || b === B.RUIN ? '#74717c' : '#8a5f3a';
      const row = y < 1 || b === B.SAND ? ATLAS_ROWS.sand : b === B.ASH || b === B.ROCK || b === B.RUIN ? ATLAS_ROWS.rock : ATLAS_ROWS.grass;
      const u0 = Math.floor(hash01(i, j, seed + 22) * 4) * TT, v0 = 1 - (row + 1) * TT;
      const x0 = (i - N / 2) * CELL, z0 = (j - N / 2) * CELL, x1 = x0 + CELL, z1 = z0 + CELL;
      const push = (hex, mul) => { tmp.set(hex).multiplyScalar(mul); for (let n = 0; n < 4; n++) g.col.push(tmp.r, tmp.g, tmp.b); };
      const quad = () => { const s = g.pos.length / 3 - 4; g.index.push(s, s + 1, s + 2, s, s + 2, s + 3); };
      g.pos.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0);
      for (let n = 0; n < 4; n++) g.nor.push(0, 1, 0);
      g.uv.push(u0, v0, u0 + TT, v0, u0 + TT, v0 + TT, u0, v0 + TT);
      push(top, 1); quad();
      const wv0 = 1 - ((y >= 1 && row !== ATLAS_ROWS.rock ? ATLAS_ROWS.dirt : row) + 1) * TT;
      for (const s of sides) {
        const ny = Math.max(MIN_Y, at(i + s.di, j + s.dj));
        if (ny >= y) continue;
        for (let tp = y; tp > ny; tp--) {
          const ax = x0 + s.c[0][0] * CELL, az = z0 + s.c[0][1] * CELL, bx = x0 + s.c[1][0] * CELL, bz = z0 + s.c[1][1] * CELL;
          g.pos.push(ax, tp - 1, az, bx, tp - 1, bz, bx, tp, bz, ax, tp, az);
          for (let n = 0; n < 4; n++) g.nor.push(...s.n);
          const half = (tp & 1) * (TT / 2);
          g.uv.push(u0, wv0 + half, u0 + TT, wv0 + half, u0 + TT, wv0 + half + TT / 2, u0, wv0 + half + TT / 2);
          push(wall, tp === y ? 1 : 0.86); quad();
        }
      }
    }
    G.forEach((g, n) => {
      if (!g.index.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
      geo.setIndex(g.index);
      geo.computeBoundingSphere();
      group.add(new THREE.Mesh(geo, n ? lavaMat : mat));
    });
  }

  // ---- 木・花・遺跡・水晶（InstancedMesh） ----
  const boxes = [];
  const vox = (x, y, z, w, hh, d, c) => boxes.push([x, y, z, w, hh, d, c]);
  const deco = (i, j, y, b, roll, r2, r3) => {
    const x = (i - N / 2 + 0.5) * CELL + (r2 - 0.5) * 0.8, z = (j - N / 2 + 0.5) * CELL + (r3 - 0.5) * 0.8;
    if (skip && skip(FAR_CENTER.x + x, FAR_CENTER.z + z)) return; // 20日目〜：クジラの頭をのせた浜には、木や岩を置かない
    if ((x - ONSEN.x) ** 2 + (z - ONSEN.z) ** 2 < 700) return; // ジャングルの奥の温泉のまわりは、ひらけている（17日目〜 温泉宿）
    const s = 0.8 + r2 * 0.6, va = Math.floor(r3 * 4);
    if (b === B.JUNGLE) {
      if (roll < 0.17) { // 大きなジャングルの木（つたが垂れる）
        const H = (3.5 + r3 * 2.5) * s;
        vox(x, y + H / 2, z, 0.9 * s, H, 0.9 * s, '#5a3a22');
        vox(x, y + H + 0.9 * s, z, 4.2 * s, 1.8 * s, 4.2 * s, ['#1f6b43', '#24784a', '#1b5f3c', '#2a8452'][va]);
        vox(x + 0.3 * s, y + H + 2.2 * s, z - 0.2 * s, 2.6 * s, 1.1 * s, 2.6 * s, '#3a9a5a');
        if (va % 2) vox(x + 1.6 * s, y + H - 0.4 * s, z, 0.2, 2.2 * s, 0.2, '#3f8a3a');
      } else if (roll < 0.24) { vox(x, y + 0.5, z, 1.6, 1.0, 0.5, '#3c9a4c'); vox(x, y + 0.9, z, 0.5, 1.0, 1.6, '#2f8a44'); } // しだ
      else if (roll < 0.25) { vox(x, y + 0.35, z, 0.5, 0.5, 0.5, '#ff4f7a'); } // 赤い花
    } else if (b === B.BLOSSOM) {
      if (roll < 0.11) { // 桃色の花の木
        vox(x, y + 1.2 * s, z, 0.6 * s, 2.4 * s, 0.6 * s, '#6b4426');
        vox(x, y + 3.0 * s, z, 3.2 * s, 1.6 * s, 3.2 * s, ['#f6a5c0', '#f39ab8', '#f9b8cd', '#ef8fb0'][va]);
        vox(x + 0.2 * s, y + 4.2 * s, z - 0.1 * s, 2.1 * s, 1.0 * s, 2.1 * s, '#fcd0de');
      } else if (roll < 0.3) { vox(x, y + 0.2, z, 0.14, 0.4, 0.14, '#3d9a3f'); vox(x, y + 0.5, z, 0.42, 0.3, 0.42, ['#ff8fb0', '#ffc2d6', '#e58cff', '#fff6e0'][va]); }
    } else if (b === B.GRASS) {
      if (roll < 0.02) { vox(x, y + 1.1 * s, z, 0.7 * s, 2.2 * s, 0.7 * s, '#7a4f2c'); vox(x, y + 2.9 * s, z, 3 * s, 1.7 * s, 3 * s, '#3a963a'); vox(x + 0.2 * s, y + 4.2 * s, z, 2 * s, 1.2 * s, 2 * s, '#5cbc4a'); }
      else if (roll < 0.06) { vox(x, y + 0.2, z, 0.14, 0.4, 0.14, '#3d9a3f'); vox(x, y + 0.5, z, 0.42, 0.3, 0.42, ['#fff6e0', '#ffd84a', '#ff8fb0', '#8fd0ff'][va]); }
    } else if (b === B.ASH) {
      if (roll < 0.02) { vox(x, y + 0.5 * s, z, 1.5 * s, 1.0 * s, 1.3 * s, '#36313a'); }
      else if (roll < 0.03) { // 水晶
        vox(x, y + 1.0 * s, z, 0.6 * s, 2.0 * s, 0.6 * s, '#8ff2ff'); vox(x + 0.5 * s, y + 0.6 * s, z + 0.3 * s, 0.45 * s, 1.2 * s, 0.45 * s, '#c8fbff');
      }
    } else if (b === B.SAND) {
      if (roll < 0.014) { // ヤシ
        vox(x, y + 1.5, z, 0.6, 3.0, 0.6, '#a9793f'); vox(x + 0.4, y + 3.6, z, 0.5, 1.6, 0.5, '#946733');
        for (const [ax, az] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) vox(x + 0.4 + ax * 1.3, y + 4.4, z + az * 1.3, ax ? 2.0 : 0.7, 0.3, az ? 2.0 : 0.7, '#46b956');
      } else if (roll < 0.03) vox(x, y + 0.1, z, 0.4, 0.2, 0.4, va % 2 ? '#fff3e6' : '#7fd4ff');
    } else if (b === B.ROCK) {
      if (roll < 0.06) vox(x, y + 0.45 * s, z, 1.4 * s, 0.9 * s, 1.2 * s, '#7d7a86');
    }
  };
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    const k = idx(i, j), y = h[k];
    if (y < 1) continue;
    deco(i, j, y, biome[k], hash3(i, j, seed + 11), hash3(i, j, seed + 12), hash3(i, j, seed + 13));
  }
  // 遺跡：大きな石の顔が輪になって並ぶ。まんなかに石のアーチ
  const ru = { x: RUINS[0] * HALF, z: RUINS[1] * HALF };
  const ry = 9;
  for (let n = 0; n < 7; n++) {
    const a = (n / 7) * Math.PI * 2 + 0.3, x = ru.x + Math.cos(a) * 30, z = ru.z + Math.sin(a) * 30;
    const S = '#8c8a83', D = '#6f6d67';
    vox(x, ry + 2, z, 4, 4, 4, D);              // 台
    vox(x, ry + 8, z, 5, 8, 4.4, S);            // 頭
    vox(x, ry + 12.6, z, 5.4, 1.4, 4.8, D);     // 額
    const fx = -Math.cos(a), fz = -Math.sin(a); // 輪の内側を向く
    vox(x + fx * 2.3, ry + 9.2, z + fz * 2.3, 1.2 + Math.abs(fz) * 2.6, 2.2, 1.2 + Math.abs(fx) * 2.6, D); // 眉と目のくぼみ
    vox(x + fx * 2.5, ry + 7.2, z + fz * 2.5, 1.0, 2.4, 1.0, S);  // 鼻
    vox(x + fx * 2.3, ry + 5.2, z + fz * 2.3, 0.6 + Math.abs(fz) * 2.0, 0.5, 0.6 + Math.abs(fx) * 2.0, D); // 口
  }
  for (const s of [-1, 1]) vox(ru.x + s * 6, ry + 6, ru.z, 2.4, 12, 2.4, '#a19d92');
  vox(ru.x, ry + 12.8, ru.z, 15, 2.2, 2.8, '#a19d92');
  vox(ru.x, ry + 0.3, ru.z, 9, 0.6, 9, '#b8b09c');
  // 火口の上の煙
  const vo = { x: VOLCANO[0] * HALF, z: VOLCANO[1] * HALF };
  for (let n = 0; n < 6; n++) vox(vo.x + Math.sin(n * 1.7) * 3, 44 + n * 5, vo.z + Math.cos(n * 2.3) * 3, 7 + n * 2, 3.5, 7 + n * 2, n % 2 ? '#e7e3ea' : '#d6d1da');
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const vt = nearestTex(voxelTexture(), true);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: vt }), boxes.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  boxes.forEach((b, n) => { p.set(b[0], b[1], b[2]); sc.set(b[3], b[4], b[5]); m4.compose(p, q, sc); im.setMatrixAt(n, m4); im.setColorAt(n, tmp.set(b[6])); });
  im.instanceMatrix.needsUpdate = true;
  im.instanceColor.needsUpdate = true;
  im.computeBoundingSphere();
  im.name = 'farDeco';
  group.add(im);
  scene.add(group);
  // 島民が立てない所（1マス＝1）。solid＝通り抜けられない物（幹・しだ・岩・水晶・ヤシ・石の顔・柱）、
  // cover＝頭の上をおおう物（木の葉・ヤシの葉・アーチ）：歩いて下を通るのはよいが、立ち止まると上から見て隠れる。
  // 小さな花や貝は踏めるので入れない。遺跡のまんなかの台（9×9）は、上に立てる床（floorAt）
  const ON = N * CELL, solid = new Uint8Array(ON * ON), cover = new Uint8Array(ON * ON);
  for (const b of boxes) {
    const [x, y, z, w, hh, d] = b;
    if (hh < 0.55 && w < 0.6 && d < 0.6) continue;               // 花・貝
    if (hh <= 0.6 && w >= 8) continue;                            // 遺跡の台
    const gx = FAR_CENTER.x + x, gz = FAR_CENTER.z + z, ground = T.heightAt(gx, gz), bottom = y - hh / 2;
    if (bottom > ground + 12) continue;                           // 火口の煙
    const g = bottom > ground + 1.5 ? cover : solid;
    const x0 = Math.max(0, Math.floor(x - w / 2 - 0.7 + HALF)), x1 = Math.min(ON - 1, Math.floor(x + w / 2 + 0.7 + HALF));
    const z0 = Math.max(0, Math.floor(z - d / 2 - 0.7 + HALF)), z1 = Math.min(ON - 1, Math.floor(z + d / 2 + 0.7 + HALF));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) g[j * ON + i] = 1;
  }
  const gidx = (wx, wz) => { const i = Math.floor(wx - FAR_CENTER.x + HALF), j = Math.floor(wz - FAR_CENTER.z + HALF); return i < 0 || j < 0 || i >= ON || j >= ON ? -1 : j * ON + i; };
  const solidAt = (wx, wz) => { const k = gidx(wx, wz); return k < 0 || solid[k] === 1; };
  const coverAt = (wx, wz) => { const k = gidx(wx, wz); return k >= 0 && cover[k] === 1; };
  const blockedAt = (wx, wz) => solidAt(wx, wz) || coverAt(wx, wz);
  const RX = FAR_CENTER.x + ru.x, RZ = FAR_CENTER.z + ru.z;
  const floorAt = (wx, wz) => (Math.abs(wx - RX) < 4.5 && Math.abs(wz - RZ) < 4.5 ? ry + 0.6 : T.heightAt(wx, wz));
  const biomeAt = (wx, wz) => { const i = clamp(Math.floor((wx - FAR_CENTER.x) / CELL + N / 2), 0, N - 1), j = clamp(Math.floor((wz - FAR_CENTER.z) / CELL + N / 2), 0, N - 1); return T.biome[T.idx(i, j)]; };
  return { group, terrain: T, heightAt: T.heightAt, floorAt, blockedAt, solidAt, coverAt, biomeAt, BIOME: B, ruins: { x: RX, z: RZ, y: ry }, volcano: { x: FAR_CENTER.x + vo.x, z: FAR_CENTER.z + vo.z } };
}
