// ふらっとお出かけ（20日目〜）：島民はときどき、ふだんの暮らしを離れて、クジラの背中を歩いて向こうの島まで出かける。
// 途中で消えたり現れたりしない（テレポートしない）ように、出かける人はいつも歩いて移動する：
//   いつもの場所 →（元の島を歩く）→ クジラのしっぽ →（背中の道を歩く）→ クジラの頭 →（向こうの島を歩く）→ 行き先で過ごす
//   → 同じ道を歩いて帰る → ふだんの暮らしの、いまの場所まで歩いて、そこから続ける
// 歩く道は、島ごとの地図（木の幹・岩・建物・テント・温泉の岩・クジラの体は通らない。段差は1まで。木の葉の下はなるべく通らない）で、
// 乗り場からの最短の道を前もって探しておく。立ち止まる場所は、木の葉の下や物の陰にならない所だけ（上から見て隠れないように）。
// クジラに乗る時刻と降りる時刻は決まっている（だれの画面でも同じ）。家から乗り場までは、その時いる場所から、乗る時刻に着くように歩く。
import { FAR_CENTER, ONSEN } from './farisland.js';
import { SIM } from './config.js';
import { WHALE_DAY, WHALE, WHALE_LEN, onBack, backOk, underWhale, roadHalf, BOARD } from './whale.js';

const MIN = 60000;
const WIN = 100 * MIN; // 1人ずつ、100分ごとに「出かけるか」が決まる
const PTRIP = 0.6;
const V = SIM.walkSpeed; // ふだんと同じ歩く速さ（1秒に進むマス）
const DWELL = 6; // 行き先で、1か所に立ち止まる秒数
const ON = { x: FAR_CENTER.x + ONSEN.x, z: FAR_CENTER.z + ONSEN.z };
const hs = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const r01 = (a, b) => { let h = Math.imul(a ^ Math.imul(b + 0x9e3779b9, 0x85ebca6b), 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const rngOf = (seed) => { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0; s ^= s + Math.imul(s ^ (s >>> 7), 61); return ((s ^ (s >>> 14)) >>> 0) / 4294967296; }; };
const pick = (arr, v) => arr[Math.floor(v * arr.length) % arr.length];
const meters = (units) => Math.max(10, Math.round((units * 0.8) / 10) * 10); // 島の1マス ≒ 0.8m
const FACE_NAMES = ['まさる', 'ゴロー', 'しずか', 'ジョージ', 'おかか', 'ムー', 'たけし', 'ポチ'];
const PLACE_NAMES = ['なんか広いところ', '第二のなんか広いところ', 'ふしぎの丘', 'おなかすいた坂', 'たぶん東', 'ここ', 'すべりやすい岩', 'ねむくなる木かげ'];

// 行き先。where：'back'（クジラの背中の上）・'head'（向こうの浜、クジラの顔の前）・'tail'（元の島、しっぽの見える浜）・
// 'ring'（遺跡の石の顔の輪の中）・'dig'（遺跡の台の上）・'onsenSide'・'onsenIn'・'explore'・'farBeach'。w は選ばれやすさ
const KINDS = [
  { w: 1, where: 'back', name: 'クジラの背中のまんなか', roam: 0, anim: 'sleep', text: () => 'クジラの背中で昼寝中。クジラも昼寝しているかもしれない' },
  { w: 1, where: 'back', name: 'クジラの背中のはし', edge: true, roam: 0, anim: 'work', text: () => 'クジラの背中のはしで釣りをしている。まだ1匹も釣れていない' },
  { w: 1, where: 'back', name: 'クジラの背中のまんなか', roam: 6, anim: 'work', text: (u) => `クジラのフジツボを数えている。いま${12 + Math.floor(u * 300)}個目` },
  { w: 1, where: 'head', name: 'クジラの顔の前', roam: 4, anim: 'talk', text: () => 'クジラの顔の前で「おはよう」と言っている。返事は、まだない' },
  { w: 1.2, where: 'tail', name: 'しっぽの見える浜', roam: 3, anim: 'sit', text: () => '元の島の浜で、クジラのしっぽをながめている。しっぽの上を、だれかが歩いていく' },
  { w: 1.2, where: 'tail', name: 'しっぽの見える浜', roam: 4, anim: 'idle', text: () => '元の島の浜から、クジラを見上げている。大きすぎて、ぜんぶは見えない' },
  { w: 1, where: 'ring', name: '遺跡', roam: 3, anim: 'idle', face: 'head', text: (u) => `石の顔とにらめっこ中。いまのところ${1 + Math.floor(u * 9)}連敗` },
  { w: 1, where: 'ring', name: '遺跡', roam: 5, anim: 'talk', face: 'head', text: (u, v) => `石の顔に名前をつけている。${1 + Math.floor(u * 7)}体目は「${pick(FACE_NAMES, (v + u) % 1)}」` },
  { w: 0.2, where: 'dig', name: '遺跡', roam: 1.2, anim: 'work', text: () => '遺跡のまんなかを、もう一回掘っている。出てくるのは石だけ' },
  { w: 0.25, where: 'onsenSide', name: '温泉', roam: 2, anim: 'idle', face: 'onsen', text: (u) => `温泉で卵をゆでている。${1 + Math.floor(u * 20)}分経過。たぶん、もう固い` },
  { w: 0.15, where: 'onsenIn', name: '温泉', roam: 1.5, anim: 'idle', text: () => '温泉につかりすぎて、ほっぺが赤い' },
  { w: 1.2, where: 'explore', name: '向こうの島の奥', roam: 9, anim: 'idle', text: () => '向こうの島の奥を探検中。地図は逆さまに持っている' },
  { w: 1.2, where: 'explore', name: '向こうの島の奥', roam: 2, anim: 'talk', text: (u, v) => `まだ名前のない場所に「${pick(PLACE_NAMES, v)}」と名づけた` },
  { w: 1.2, where: 'explore', name: '向こうの島の奥', roam: 10, anim: 'idle', text: () => '見たことのない虫を追いかけている。虫のほうが速い' },
  { w: 1.2, where: 'explore', name: '向こうの島の奥', roam: 2, anim: 'eat', text: () => '向こうの島の木の実を食べて、すっぱい顔をしている' },
  { w: 1.2, where: 'explore', name: '向こうの島の奥', roam: 6, anim: 'idle', text: () => '向こうの島で迷子…本人は「探検中」と言っている' },
  { w: 1, where: 'farBeach', name: '向こうの島の浜', roam: 4, anim: 'cheer', face: 'main', text: () => '向こうの島の浜から、元の島に手をふっている。たぶん見えていない' },
];

// ---- 島の地図（2マスの格子）：歩けるマス・段差・木の葉の下。乗り場からの最短の道（ダイクストラ）を前もって探す ----
export function makeMap({ N, CELL, cx, cz, walkable, cover, height }) {
  const NN = N * N, half = (N * CELL) / 2;
  const ok = new Uint8Array(NN), hy = new Float32Array(NN), cv = new Uint8Array(NN);
  const center = (k) => ({ x: cx - half + ((k % N) + 0.5) * CELL, z: cz - half + (Math.floor(k / N) + 0.5) * CELL });
  for (let k = 0; k < NN; k++) { const c = center(k); hy[k] = height(c.x, c.z); ok[k] = walkable(c.x, c.z) ? 1 : 0; cv[k] = ok[k] && cover(c.x, c.z) ? 1 : 0; }
  const cellOf = (x, z) => { const i = Math.floor((x - cx + half) / CELL), j = Math.floor((z - cz + half) / CELL); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
  const parent = new Int32Array(NN).fill(-1), plen = new Float64Array(NN).fill(Infinity);
  // 乗り場 src から、すべての歩けるマスへ（木の葉の下は3倍の重み＝なるべく通らない）
  function grow(src) {
    const s = cellOf(src.x, src.z);
    if (s < 0 || !ok[s]) return false;
    const dist = new Float64Array(NN).fill(Infinity); // Float32 だと丸めで同じ道を何度もたどってしまう
    let hk = new Float64Array(1 << 16), hv = new Int32Array(1 << 16), n = 0;
    const push = (d, k) => {
      if (n === hk.length) { const a = new Float64Array(n * 2), b = new Int32Array(n * 2); a.set(hk); b.set(hv); hk = a; hv = b; }
      let i = n++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= d) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = d; hv[i] = k;
    };
    const pop = () => {
      const k = hv[0]; n--; const d = hk[n], v = hv[n]; let i = 0;
      for (;;) { const l = 2 * i + 1; if (l >= n) break; const m = l + 1 < n && hk[l + 1] < hk[l] ? l + 1 : l; if (hk[m] >= d) break; hk[i] = hk[m]; hv[i] = hv[m]; i = m; }
      hk[i] = d; hv[i] = v; return k;
    };
    dist[s] = 0; plen[s] = 0; push(0, s);
    const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
    while (n) {
      const dk = hk[0], k = pop();
      if (dk > dist[k]) continue;
      const i = k % N, j = (k - i) / N;
      for (const [di, dj, w] of D8) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        const m = nj * N + ni;
        if (!ok[m] || Math.abs(hy[m] - hy[k]) > 1) continue;
        if (di && dj && (!ok[j * N + ni] || !ok[nj * N + i])) continue; // 角をかすめない
        const nd = dk + w * CELL * (cv[m] ? 3 : 1);
        if (nd < dist[m]) { dist[m] = nd; parent[m] = k; plen[m] = plen[k] + w * CELL; push(nd, m); }
      }
    }
    return true;
  }
  // 歩ける直線か（0.5マスごとに、歩けるマスで、段差が1以下）
  function lineOk(a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(d / 0.5));
    let prev = cellOf(a.x, a.z);
    if (prev < 0 || !ok[prev]) return false;
    for (let s = 1; s <= n; s++) {
      const k = cellOf(a.x + ((b.x - a.x) * s) / n, a.z + ((b.z - a.z) * s) / n);
      if (k < 0 || !ok[k] || Math.abs(hy[k] - hy[prev]) > 1) return false;
      prev = k;
    }
    return true;
  }
  // 近くの、乗り場まで歩いて行けるマス（まっすぐ行けるもの）
  function nearestReach(x, z, maxR = 8) {
    const c = cellOf(x, z);
    if (c < 0) return -1;
    if (ok[c] && plen[c] < Infinity) return c;
    let best = -1, bd = Infinity;
    const R = Math.ceil(maxR / CELL), i0 = c % N, j0 = (c - i0) / N;
    for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
      const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const k = j * N + i; if (!ok[k] || plen[k] === Infinity) continue;
      const q = center(k), dd = Math.hypot(q.x - x, q.z - z);
      if (dd < bd && dd <= maxR && lineOk({ x: q.x + (x - q.x) * 0.999, z: q.z + (z - q.z) * 0.999 }, q)) { bd = dd; best = k; }
    }
    return best;
  }
  // (x, z) から乗り場 src までの道（なめらかにした折れ線）
  function pathTo(x, z, src) {
    const c = nearestReach(x, z);
    if (c < 0) return null;
    const raw = [{ x, z }];
    for (let k = c; k >= 0; k = parent[k]) raw.push(center(k));
    raw.push({ x: src.x, z: src.z });
    const pts = [raw[0]];
    for (let i = 0; i < raw.length - 1;) {
      let j = Math.min(raw.length - 1, i + 14);
      while (j > i + 1 && !lineOk(raw[i], raw[j])) j--;
      pts.push(raw[j]); i = j;
    }
    return poly(pts);
  }
  const reachLen = (x, z) => { const c = nearestReach(x, z); if (c < 0) return Infinity; const q = center(c); return plen[c] + Math.hypot(q.x - x, q.z - z); };
  return { grow, pathTo, reachLen, lineOk, okAt: (x, z) => { const k = cellOf(x, z); return k >= 0 && ok[k] === 1; } };
}
// 折れ線：点と、累積の長さ
function poly(pts) { const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)); return { pts, acc, len: acc[acc.length - 1] }; }
function pointOn(P, s) {
  const { pts, acc } = P;
  if (pts.length < 2 || s <= 0) { const b = pts[1] || pts[0]; return { x: pts[0].x, z: pts[0].z, dx: b.x - pts[0].x, dz: b.z - pts[0].z }; }
  let i = 1; while (i < pts.length - 1 && acc[i] < s) i++;
  const a = pts[i - 1], b = pts[i], f = Math.min(1, (s - acc[i - 1]) / Math.max(1e-6, acc[i] - acc[i - 1]));
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, dx: b.x - a.x, dz: b.z - a.z };
}
const rev = (P) => poly([...P.pts].reverse());
const sOf = (q) => ((q.x - WHALE.from.x) * (WHALE.to.x - WHALE.from.x) + (q.z - WHALE.from.z) * (WHALE.to.z - WHALE.from.z)) / (WHALE_LEN * WHALE_LEN);

export function createAdventures({ islanders, day, sim = null, mainMap = null, busyAt = null }) {
  const seeds = islanders.map((p) => hs(String(p.id)));
  let far = null, ready = false;
  const farObs = [];
  let farPts = [], farBeach = [], tailPts = [], headPts = [];
  let ruins = null, heads = [], onsenGy = 1;
  let M = null, F = null; // 元の島・向こうの島の地図
  const trips = new Map(); // 島民 → { k, T }

  // ---- 歩いてよい・立ってよい ----
  const inObs = (x, z) => farObs.some((o) => (x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r);
  const inTub = (x, z) => Math.abs(x - ON.x) < 5.6 && Math.abs(z - ON.z) < 4.4;
  const tubInner = (x, z) => Math.abs(x - ON.x) < 3.4 && Math.abs(z - ON.z) < 2.2;
  const onsenRocks = [[-4.6, -2.8], [4.4, -3.0], [-4.8, 2.6], [4.6, 2.9], [0.4, -3.9], [-0.6, 3.9]];
  const nearRock = (x, z) => onsenRocks.some(([rx, rz]) => Math.abs(x - ON.x - rx) < 1.9 && Math.abs(z - ON.z - rz) < 1.9);
  function farWalk(x, z) {
    const h = far.floorAt(x, z), b = far.biomeAt(x, z), B = far.BIOME;
    if (h < 1 || b === B.SEA || b === B.LAVA || far.solidAt(x, z)) return false;
    return !underWhale(x, z, 1.2) && !inObs(x, z) && !inTub(x, z);
  }
  function farOk(x, z) {
    if (!farWalk(x, z) || far.coverAt(x, z) || far.biomeAt(x, z) === far.BIOME.ROCK || underWhale(x, z, 2)) return false;
    const h = far.floorAt(x, z);
    for (const [ox, oz] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (Math.abs(far.floorAt(x + ox, z + oz) - h) > 1) return false; // 段差のきわ
    for (const [ox, oz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (far.biomeAt(x + ox, z + oz) === far.BIOME.LAVA) return false;
    return F.okAt(x, z);
  }
  const mainCell = (x, z) => { const i = Math.floor((x + mainMap.HALF) / mainMap.CELL), j = Math.floor((z + mainMap.HALF) / mainMap.CELL); return i < 1 || j < 1 || i >= mainMap.N - 1 || j >= mainMap.N - 1 ? -1 : mainMap.idx(i, j); };
  const mainWalk = (x, z) => { const k = mainCell(x, z); return k >= 0 && !mainMap.solid[k] && mainMap.heightAt(x, z) >= 1 && !underWhale(x, z, 1.2); };
  function mainOk(x, z) {
    const k = mainCell(x, z);
    if (k < 0 || !mainWalk(x, z) || mainMap.cover[k] || underWhale(x, z, 2)) return false;
    const h = mainMap.heightAt(x, z);
    for (const [ox, oz] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (Math.abs(mainMap.heightAt(x + ox, z + oz) - h) > 1) return false;
    return M.okAt(x, z);
  }
  const okOf = { back: backOk, head: farOk, ring: farOk, dig: farOk, explore: farOk, farBeach: farOk, onsenSide: farOk, onsenIn: (x, z) => tubInner(x, z) && !nearRock(x, z), tail: mainOk };
  const segOk = (a, b, ok) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.6); for (let k = 1; k < n; k++) if (!ok(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n)) return false; return true; };
  function nearestOk(c, ok, maxR) {
    if (ok(c.x, c.z)) return c;
    for (let r = 1.2; r <= maxR; r += 1.2) for (let k = 0; k < 12; k++) { const t = (k / 12) * Math.PI * 2, q = { x: c.x + Math.cos(t) * r, z: c.z + Math.sin(t) * r }; if (ok(q.x, q.z)) return q; }
    return null;
  }
  // 行き先のまわりを歩く道（確かめた点を、確かめた直線でつなぐ。最後は最初に戻る）
  function pathAround(c, roam, ok, rnd) {
    const pts = [c];
    for (let t = 0; t < 30 && roam > 0 && pts.length < 4; t++) {
      const r = roam * (0.4 + 0.6 * Math.sqrt(rnd())), th = rnd() * Math.PI * 2, q = { x: c.x + Math.cos(th) * r, z: c.z + Math.sin(th) * r };
      if (ok(q.x, q.z) && segOk(pts[pts.length - 1], q, ok)) pts.push(q);
    }
    while (pts.length > 1 && !segOk(pts[pts.length - 1], pts[0], ok)) pts.pop();
    const legs = pts.map((p, n) => { const q = pts[(n + 1) % pts.length]; return { p, q, walk: pts.length > 1 ? Math.hypot(q.x - p.x, q.z - p.z) / V : 0 }; });
    return { legs, cycle: legs.reduce((s, l) => s + DWELL + l.walk, 0) };
  }
  const nearestHead = (x, z) => heads.reduce((b, h) => ((h.x - x) ** 2 + (h.z - z) ** 2 < (b.x - x) ** 2 + (b.z - z) ** 2 ? h : b), heads[0]);

  // ---- 行き先を決める（そこまで歩いて行けること） ----
  function chooseDest(K, v, rnd) {
    const ok = okOf[K.where];
    let c = null;
    if (K.where === 'back') c = onBack(0.2 + v * 0.6, K.edge ? (v < 0.5 ? -1 : 1) * 36 : (rnd() - 0.5) * 46);
    else if (K.where === 'head') c = pick(headPts, v);
    else if (K.where === 'tail') c = pick(tailPts, v);
    else if (K.where === 'ring') { const t = v * Math.PI * 2, r = 12 + rnd() * 12; c = { x: ruins.x + Math.cos(t) * r, z: ruins.z + Math.sin(t) * r }; }
    else if (K.where === 'dig') c = { x: ruins.x + (v - 0.5) * 5, z: ruins.z + (rnd() < 0.5 ? -3.2 : 3.2) };
    else if (K.where === 'onsenSide') { const t = v * Math.PI * 2; c = { x: ON.x + Math.cos(t) * 8, z: ON.z + Math.sin(t) * 7 }; }
    else if (K.where === 'onsenIn') c = { x: ON.x + (v - 0.5) * 4.5, z: ON.z + (rnd() - 0.5) * 2.6 };
    else if (K.where === 'explore') c = pick(farPts, v);
    else if (K.where === 'farBeach') c = pick(farBeach, v);
    if (!c) return null;
    c = nearestOk(c, ok, 12);
    if (!c) return null;
    if (K.where === 'tail') return M.lineOk(BOARD.main, c) ? { c, gate: c, island: 'main' } : null;
    if (K.where === 'back') return { c, gate: onBack(sOf(c), 0), island: 'whale' };
    // 向こうの島：入口まで地図の道で歩ける。湯船の中は、湯船の外の口から入る
    let gate = c;
    if (K.where === 'onsenIn') { gate = { x: ON.x + (c.x < ON.x ? -1 : 1) * 7.2, z: ON.z }; if (!F.okAt(gate.x, gate.z)) return null; }
    return F.reachLen(gate.x, gate.z) < Infinity ? { c, gate, island: 'far' } : null;
  }

  // ---- 1回のお出かけ。元の島の乗り場に着く時刻（tBoard）から、戻る時刻（tBack）までの道のりは決まっている ----
  function planTrip(i, k) {
    if (r01(seeds[i], k) >= PTRIP) return null;
    const w0 = k * WIN - (seeds[i] % 1000) * 6000;
    const v = r01(seeds[i] + 17, k * 7 + 3), rnd = rngOf(seeds[i] ^ Math.imul(k, 2654435761));
    const kinds = KINDS.filter((x) => (x.where !== 'tail' || tailPts.length) && (x.where !== 'head' || headPts.length) && (x.where !== 'explore' || farPts.length) && (x.where !== 'farBeach' || farBeach.length));
    let x = r01(seeds[i] + 5, k) * kinds.reduce((t, q) => t + q.w, 0), K = kinds[kinds.length - 1];
    for (const q of kinds) { if (x < q.w) { K = q; break; } x -= q.w; }
    const D = chooseDest(K, v, rnd);
    if (!D) return null;
    const lr = (rnd() - 0.5) * 2; // 背中の道の上の、左右の位置
    const road = (s) => onBack(s, lr * Math.max(0, roadHalf(Math.min(1, Math.max(0, s))) - 0.9));
    const tBoard = w0 + 6 * MIN + r01(seeds[i] + 9, k) * 24 * MIN;
    const out = []; // 行き（秒）
    let r = 0;
    const add = (kind, P, phase, extra = {}) => { const d = kind === 'far' ? extra.len / V : P.len / V; out.push({ kind, P, phase, r0: r, r1: r + d, ...extra }); r += d; };
    if (D.island === 'main') add('walk', poly([BOARD.main, D.c]), 'goTail');
    else {
      add('walk', poly([BOARD.main, road(0.999)]), 'board');
      if (D.island === 'whale') {
        const sg = Math.max(0.15, Math.min(0.85, sOf(D.gate)));
        if (!segOk(road(sg), D.c, backOk)) return null;
        add('walk', poly([road(0.999), road(sg)]), 'crossOut', { s0: 0.999, s1: sg });
        add('walk', poly([road(sg), D.c]), 'goBack');
      } else {
        add('walk', poly([road(0.999), road(0.001)]), 'crossOut', { s0: 0.999, s1: 0.001 });
        add('walk', poly([road(0.001), BOARD.far]), 'unboard');
        add('far', null, 'goFar', { to: D.gate, len: F.reachLen(D.gate.x, D.gate.z) });
        if (D.gate !== D.c) add('walk', poly([D.gate, D.c]), 'goFar');
      }
    }
    const O = r; // 行きにかかる秒
    // 行き先で過ごす（帰りに乗り場へ戻るのが、次の窓の8分前までになるように）
    let stay = Math.min(12 * 60 + r01(seeds[i] + 11, k) * 14 * 60, (w0 + WIN - 8 * MIN - tBoard) / 1000 - 2 * O);
    if (stay < 180) return null;
    // 行き先のまわりを歩く道。過ごす時間は、その道をちょうど何周かした長さにする（最後は入口の点に戻って、そこから帰る）
    let roam = pathAround(D.c, K.roam || 0, okOf[K.where], rnd);
    if (roam.cycle > stay) roam = { legs: [{ p: D.c, q: D.c, walk: 0 }], cycle: DWELL };
    stay = Math.floor(stay / roam.cycle) * roam.cycle;
    const legs = out.map((l) => ({ ...l }));
    legs.push({ kind: 'stay', phase: 'stay', r0: r, r1: r + stay }); r += stay;
    const BACK = { board: 'downMain', crossOut: 'crossBack', unboard: 'upFar', goFar: 'backFar', goBack: 'backBack', goTail: 'backTail' };
    for (const l of [...out].reverse()) {
      const d = l.r1 - l.r0;
      legs.push(l.kind === 'far' ? { kind: 'far', to: l.to, rev: true, phase: 'backFar', r0: r, r1: r + d } : { kind: 'walk', P: rev(l.P), phase: BACK[l.phase], s0: l.s1, s1: l.s0, r0: r, r1: r + d });
      r += d;
    }
    for (const l of legs) { l.t0 = tBoard + l.r0 * 1000; l.t1 = tBoard + l.r1 * 1000; }
    const tBack = tBoard + r * 1000;
    const stayLeg = legs.find((l) => l.kind === 'stay');
    if (busyAt) for (let q = tBoard - 6 * MIN; q <= tBack + 6 * MIN; q += 5 * MIN) if (busyAt(i, q)) return null; // ステージの出番とは重ねない
    return { K, v, D, rnd, legs, tBoard, tBack, stayAt: { t0: stayLeg.t0, t1: stayLeg.t1 }, dep: null, home: null, done: false, roam, nextCheck: 0 };
  }

  // 元の島で、いまの場所 → 乗り場（ちょうど乗る時刻に着くように、いまいる場所から歩きだす）
  function departPose(i, T, tMs) {
    if (!T.dep) {
      if (tMs < T.tBoard - 6 * MIN || tMs < T.nextCheck) return null; // まだ家で過ごしている
      T.nextCheck = tMs + 400;
      const s = sim.stateAt(i, tMs);
      const need = mainMap.isDeck(s.x, s.z) ? Infinity : (M.reachLen(s.x, s.z) / V) * 1000;
      if (!(need < Infinity)) { if (tMs > T.tBoard - 60000) T.done = true; return null; } // 桟橋の上などで歩きだせない → 今回は出かけない
      if (tMs < T.tBoard - need - 300) return null;
      const P = M.pathTo(s.x, s.z, BOARD.main);
      if (!P) { T.done = true; return null; }
      const remain = T.tBoard - tMs, natural = (P.len / V) * 1000;
      // ふつうはちょうど間に合う。ページを開いたのが歩いている途中なら、その途中から
      T.dep = remain >= natural * 0.85 ? { P, t0: tMs, t1: T.tBoard } : { P, t0: T.tBoard - natural, t1: T.tBoard };
    }
    const d = T.dep, f = Math.max(0, Math.min(1, (tMs - d.t0) / (d.t1 - d.t0)));
    const q = pointOn(d.P, f * d.P.len);
    return { x: q.x, z: q.z, dx: q.dx, dz: q.dz, walk: true, phase: 'goMain' };
  }
  // 帰ってきた：乗り場 → ふだんの暮らしの場所（ずれていたら、歩いて追いついてから、ふだんの暮らしに戻す）
  function homePose(i, T, tMs) {
    if (!T.home) {
      let P = null;
      for (let dt = 60000; dt <= 300000 && !P; dt += 60000) { const s = sim.stateAt(i, T.tBack + dt); if (!mainMap.isDeck(s.x, s.z)) P = M.pathTo(s.x, s.z, BOARD.main); }
      if (!P) P = poly([BOARD.main, BOARD.main]);
      P = rev(P);
      T.home = { P, t0: T.tBack, t1: T.tBack + (P.len / V) * 1000, last: null };
    }
    const h = T.home;
    if (tMs < h.t1) { const q = pointOn(h.P, ((tMs - h.t0) / Math.max(1, h.t1 - h.t0)) * h.P.len); h.last = { x: q.x, z: q.z, t: tMs }; return { x: q.x, z: q.z, dx: q.dx, dz: q.dz, walk: true, phase: 'home' }; }
    const s = sim.stateAt(i, tMs), p = h.last || h.P.pts[h.P.pts.length - 1], lt = h.last ? h.last.t : h.t1;
    const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz), step = (V * Math.max(0, tMs - lt)) / 1000;
    if (d <= Math.max(0.25, step) || tMs - h.t1 > 90000) { T.done = true; return null; }
    const x = p.x + (dx * step) / d, z = p.z + (dz * step) / d;
    h.last = { x, z, t: tMs };
    return { x, z, dx, dz, walk: true, phase: 'home' };
  }
  const farPaths = new Map(); // 向こうの島の乗り場から、行き先の入口までの道（同じ行き先は使いまわす）
  function farPath(to) {
    const key = `${to.x.toFixed(1)},${to.z.toFixed(1)}`;
    if (!farPaths.has(key)) { const P = F.pathTo(to.x, to.z, BOARD.far); if (farPaths.size > 3000) farPaths.clear(); farPaths.set(key, P ? rev(P) : null); }
    return farPaths.get(key);
  }
  function stayPose(T, tMs) {
    const R = T.roam, t = Math.min((tMs - T.stayAt.t0) / 1000, (T.stayAt.t1 - T.stayAt.t0) / 1000 - 0.001) % R.cycle;
    let acc = 0, x = R.legs[0].p.x, z = R.legs[0].p.z, dx = 0, dz = 1, walk = false;
    for (const L of R.legs) {
      if (t < acc + DWELL) { x = L.p.x; z = L.p.z; dx = L.q.x - L.p.x; dz = L.q.z - L.p.z; break; }
      acc += DWELL;
      if (t < acc + L.walk) { const f = (t - acc) / L.walk; x = L.p.x + (L.q.x - L.p.x) * f; z = L.p.z + (L.q.z - L.p.z) * f; dx = L.q.x - L.p.x; dz = L.q.z - L.p.z; walk = true; break; }
      acc += L.walk; x = L.q.x; z = L.q.z;
    }
    if (!walk) {
      const K = T.K, lk = K.face === 'head' && heads.length ? nearestHead(x, z) : K.face === 'onsen' ? ON : K.face === 'main' ? { x: 0, z: 0 } : K.where === 'head' ? WHALE.from : K.where === 'tail' ? WHALE.to : null;
      if (lk) { dx = lk.x - x; dz = lk.z - z; }
    }
    return { x, z, dx, dz, walk, phase: 'stay', up: T.K.where === 'onsenIn' ? onsenGy : null };
  }

  function at(i, tMs) {
    if (!ready || day < WHALE_DAY) return null;
    const p = islanders[i];
    if (!p || p.missing || p.today || p.anonymous) return null;
    const k = Math.floor((tMs + (seeds[i] % 1000) * 6000) / WIN);
    let e = trips.get(i);
    if (!e || e.k !== k) { e = { k, T: planTrip(i, k) }; trips.set(i, e); }
    const T = e.T;
    if (!T || T.done) return null;
    let pose = null, leg = null;
    if (tMs < T.tBoard) pose = departPose(i, T, tMs);
    else if (tMs >= T.tBack) pose = homePose(i, T, tMs);
    else {
      let lo = 0, hi = T.legs.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (T.legs[m].t1 <= tMs) lo = m + 1; else hi = m; }
      leg = T.legs[lo];
      const f = Math.max(0, Math.min(1, (tMs - leg.t0) / Math.max(1, leg.t1 - leg.t0)));
      if (leg.kind === 'walk') { const q = pointOn(leg.P, f * leg.P.len); pose = { x: q.x, z: q.z, dx: q.dx, dz: q.dz, walk: true, phase: leg.phase, f }; }
      else if (leg.kind === 'far') {
        const P = farPath(leg.to);
        if (!P) { T.done = true; return null; }
        const q = pointOn(P, (leg.rev ? 1 - f : f) * P.len);
        pose = { x: q.x, z: q.z, dx: leg.rev ? -q.dx : q.dx, dz: leg.rev ? -q.dz : q.dz, walk: true, phase: leg.phase };
      } else pose = stayPose(T, tMs);
    }
    if (!pose) return null;
    const u = Math.max(0, Math.min(1, (tMs - T.stayAt.t0) / (T.stayAt.t1 - T.stayAt.t0)));
    return { x: pose.x, z: pose.z, dx: pose.dx || 0, dz: pose.dz || (pose.dx ? 0 : 1), roam: 0, anim: pose.walk ? 'walk' : T.K.anim, walk: !!pose.walk, text: textOf(T, pose, leg, u), up: pose.up ?? null };
  }
  // 詳細の「いま」の一言
  function textOf(T, pose, leg, u) {
    const name = T.K.name, left = () => meters(Math.abs((leg.s1 - leg.s0) * (1 - pose.f)) * WHALE_LEN);
    switch (pose.phase) {
      case 'goMain': return T.D.island === 'main' ? 'クジラを見に、元の島の南の浜へ向かっている' : `クジラのしっぽへ向かっている。行き先は「${name}」`;
      case 'goTail': return 'クジラのしっぽの見える浜に、もうすぐ着く';
      case 'board': return `クジラのしっぽから、背中にのぼるところ。行き先は「${name}」`;
      case 'crossOut': return `クジラの背中を歩いて、${name}へ。あと${left()}m`;
      case 'goBack': return `${name}に着くところ`;
      case 'unboard': return 'クジラの頭から、向こうの島の浜へおりるところ';
      case 'goFar': return `向こうの島に着いた。${name}へ歩いている`;
      case 'stay': return T.K.text(u, T.v);
      case 'backFar': return `${name}からの帰り道。クジラの頭が見えてきた`;
      case 'upFar': return 'クジラの頭から、背中にのぼるところ。元の島へ帰る';
      case 'backBack': return 'クジラの背中の道へもどるところ。元の島へ帰る';
      case 'crossBack': return `クジラの背中を歩いて、元の島へ帰るところ。あと${left()}m`;
      case 'downMain': return 'クジラのしっぽから、元の島の浜へおりるところ';
      case 'backTail': return '浜から、いつもの場所へ戻るところ';
      case 'home': return '元の島に帰ってきた。いつもの場所へ戻るところ';
      default: return T.K.text(u, T.v);
    }
  }

  return {
    at,
    // 向こうの島ができたら：地図を作り、乗り場からの道を探し、行き先の候補を集める
    setFar(f, extraObs = []) {
      if (day < WHALE_DAY || !mainMap || !sim) return;
      far = f;
      farObs.push(...extraObs);
      ruins = f.ruins;
      onsenGy = Math.max(1, f.heightAt(ON.x, ON.z));
      heads = Array.from({ length: 7 }, (_, n) => { const a = (n / 7) * Math.PI * 2 + 0.3; return { x: ruins.x + Math.cos(a) * 30, z: ruins.z + Math.sin(a) * 30 }; });
      F = makeMap({ N: 420, CELL: 2, cx: FAR_CENTER.x, cz: FAR_CENTER.z, walkable: farWalk, cover: (x, z) => f.coverAt(x, z), height: (x, z) => f.floorAt(x, z) });
      M = makeMap({ N: mainMap.N, CELL: mainMap.CELL, cx: 0, cz: 0, walkable: mainWalk, cover: (x, z) => { const k = mainCell(x, z); return k >= 0 && mainMap.cover[k] === 1; }, height: (x, z) => mainMap.heightAt(x, z) });
      if (!F.grow(BOARD.far) || !M.grow(BOARD.main)) { console.warn('お出かけ：乗り場から道が引けない'); return; }
      const pts = [];
      for (let x = FAR_CENTER.x - 390; x <= FAR_CENTER.x + 390; x += 14) for (let z = FAR_CENTER.z - 390; z <= FAR_CENTER.z + 390; z += 14) {
        if (!farOk(x, z) || !(F.reachLen(x, z) < Infinity)) continue;
        if (Math.hypot(x - ruins.x, z - ruins.z) < 36 || Math.hypot(x - ON.x, z - ON.z) < 14) continue; // 遺跡と温泉は、それぞれの行き先で
        pts.push({ x, z });
      }
      farPts = pts.filter((q) => far.biomeAt(q.x, q.z) !== far.BIOME.SAND);
      farBeach = pts.filter((q) => far.biomeAt(q.x, q.z) === far.BIOME.SAND);
      const ux = (WHALE.to.x - WHALE.from.x) / WHALE_LEN, uz = (WHALE.to.z - WHALE.from.z) / WHALE_LEN; // 頭→しっぽの向き
      headPts = [];
      for (let a = 14; a <= 40; a += 3) for (let l = -30; l <= 30; l += 3) { const q = { x: WHALE.from.x - ux * a - uz * l, z: WHALE.from.z - uz * a + ux * l }; if (farOk(q.x, q.z) && F.reachLen(q.x, q.z) < Infinity) headPts.push(q); }
      tailPts = [];
      for (let a = 30; a <= 84; a += 3) for (let l = -60; l <= 60; l += 3) { const q = { x: WHALE.to.x + ux * a - uz * l, z: WHALE.to.z + uz * a + ux * l }; if (mainOk(q.x, q.z) && M.lineOk(BOARD.main, q)) tailPts.push(q); }
      trips.clear();
      ready = true;
    },
  };
}
export { WHALE };
