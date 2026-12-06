// ふらっとお出かけ（20日目〜）：島民はときどき、ふだんの暮らしを離れて、元の島と向こうの島を自由に行き来する。
// 20分ごとに、だれが・どこへ行くかが決まる（同じ時刻なら、だれの画面でも同じ）。詳細の「いま」に、クスッとする一言。
// 細部：立つ場所と歩く道は、すべて確かめてから決める（木・岩・石の顔・テント・温泉の岩・建物・クジラの体の下には立たない。
// 木の葉の下も、上から見ると隠れるので立たない）。確かめられない人は、ふだんの暮らしのまま。
import { FAR_CENTER, ONSEN, FAR_LANDING } from './farisland.js';
import { WHALE_DAY, WHALE, WHALE_LEN, along, onBack, backOk, underWhale, roadHalf } from './whale.js';

const SLOT = 20 * 60000;
const RATE = 0.3; // いっぺんに出かけている人の割合
const SPEED = 2.2; // 歩く速さ（1秒に進むマス）
const DWELL = 6; // 1か所にいる秒数
const ON = { x: FAR_CENTER.x + ONSEN.x, z: FAR_CENTER.z + ONSEN.z };
const hs = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const r01 = (a, b) => { let h = Math.imul(a ^ Math.imul(b + 0x9e3779b9, 0x85ebca6b), 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const rngOf = (seed) => { let s = seed >>> 0 || 1; return () => { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 >>> 0; s ^= s + Math.imul(s ^ (s >>> 7), 61); return ((s ^ (s >>> 14)) >>> 0) / 4294967296; }; };
const pick = (arr, v) => arr[Math.floor(v * arr.length) % arr.length];
const meters = (units) => Math.max(10, Math.round((units * 0.8) / 10) * 10); // 島の1マス ≒ 0.8m
const FACE_NAMES = ['まさる', 'ゴロー', 'しずか', 'ジョージ', 'おかか', 'ムー', 'たけし', 'ポチ'];
const PLACE_NAMES = ['なんか広いところ', '第二のなんか広いところ', 'ふしぎの丘', 'おなかすいた坂', 'たぶん東', 'ここ', 'すべりやすい岩', 'ねむくなる木かげ'];

// 行き先。where：'road'（クジラの背中を渡る）・'back'（背中の上）・'head'（向こうの浜、クジラの顔の前）・'tail'（元の島の浜）・
// 'ring'（遺跡の石の顔の輪の中）・'dig'（遺跡の台の上）・'onsenSide'・'onsenIn'・'explore'・'farBeach'。w は選ばれやすさ（せまい所は小さく）
const KINDS = [
  { w: 1.2, where: 'road', dir: 'toFar', text: (u) => `クジラの背中を歩いて、向こうの島へ。あと${meters((1 - u) * WHALE_LEN * 0.94)}m` },
  { w: 1.2, where: 'road', dir: 'toMain', text: (u) => `向こうの島から、クジラの背中を歩いて帰るところ。あと${meters((1 - u) * WHALE_LEN * 0.94)}m` },
  { w: 0.8, where: 'road', dir: 'toFar', text: (u) => `クジラの背中を散歩中。クジラは、たぶん気づいていない（あと${meters((1 - u) * WHALE_LEN * 0.94)}m）` },
  { w: 1, where: 'back', roam: 0, anim: 'sleep', text: () => 'クジラの背中で昼寝中。クジラも昼寝しているかもしれない' },
  { w: 1, where: 'back', edge: true, roam: 0, anim: 'work', text: () => 'クジラの背中のはしで釣りをしている。まだ1匹も釣れていない' },
  { w: 1, where: 'back', roam: 6, anim: 'work', text: (u) => `クジラのフジツボを数えている。いま${12 + Math.floor(u * 300)}個目` },
  { w: 0.8, where: 'head', roam: 4, anim: 'talk', text: () => 'クジラの顔の前で「おはよう」と言っている。返事は、まだない' },
  { w: 1.2, where: 'tail', roam: 3, anim: 'sit', text: () => '元の島から、クジラのしっぽを見上げている。しっぽが、空に向かって立っている' },
  { w: 1.2, where: 'tail', roam: 4, anim: 'idle', text: () => '元の島から、クジラをながめている。大きすぎて、ぜんぶは見えない' },
  { w: 1, where: 'ring', roam: 3, anim: 'idle', face: 'head', text: (u) => `石の顔とにらめっこ中。いまのところ${1 + Math.floor(u * 9)}連敗` },
  { w: 1, where: 'ring', roam: 5, anim: 'talk', face: 'head', text: (u, v) => `石の顔に名前をつけている。${1 + Math.floor(u * 7)}体目は「${pick(FACE_NAMES, (v + u) % 1)}」` },
  { w: 0.2, where: 'dig', roam: 1.2, anim: 'work', text: () => '遺跡のまんなかを、もう一回掘っている。出てくるのは石だけ' },
  { w: 0.25, where: 'onsenSide', roam: 2, anim: 'idle', face: 'onsen', text: (u) => `温泉で卵をゆでている。${1 + Math.floor(u * 20)}分経過。たぶん、もう固い` },
  { w: 0.15, where: 'onsenIn', roam: 1.5, anim: 'idle', text: () => '温泉につかりすぎて、ほっぺが赤い' },
  { w: 1.2, where: 'explore', roam: 9, anim: 'idle', text: () => '向こうの島の奥を探検中。地図は逆さまに持っている' },
  { w: 1.2, where: 'explore', roam: 2, anim: 'talk', text: (u, v) => `まだ名前のない場所に「${pick(PLACE_NAMES, v)}」と名づけた` },
  { w: 1.2, where: 'explore', roam: 10, anim: 'idle', text: () => '見たことのない虫を追いかけている。虫のほうが速い' },
  { w: 1.2, where: 'explore', roam: 2, anim: 'eat', text: () => '向こうの島の木の実を食べて、すっぱい顔をしている' },
  { w: 1.2, where: 'explore', roam: 6, anim: 'idle', text: () => '向こうの島で迷子…本人は「探検中」と言っている' },
  { w: 1, where: 'farBeach', roam: 4, anim: 'cheer', face: 'main', text: () => '向こうの島の浜から、元の島に手をふっている。たぶん見えていない' },
];

export function createAdventures({ islanders, day, mainOk = null }) {
  const seeds = islanders.map((p) => hs(String(p.id)));
  let far = null;
  const farObs = []; // { x, z, r }（テント・温泉の岩・建物）
  let farPts = [], farBeach = [], tailPts = [], headPts = [];
  let ruins = null, heads = [], onsenGy = 1;
  const cache = new Map();

  // ---- 立ってよいか ----
  const inObs = (x, z) => farObs.some((o) => (x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r);
  const inTub = (x, z) => Math.abs(x - ON.x) < 5.6 && Math.abs(z - ON.z) < 4.4;
  const tubInner = (x, z) => Math.abs(x - ON.x) < 3.4 && Math.abs(z - ON.z) < 2.2;
  const onsenRocks = [[-4.6, -2.8], [4.4, -3.0], [-4.8, 2.6], [4.6, 2.9], [0.4, -3.9], [-0.6, 3.9]];
  const nearRock = (x, z) => onsenRocks.some(([rx, rz]) => Math.abs(x - ON.x - rx) < 1.9 && Math.abs(z - ON.z - rz) < 1.9);
  function farOk(x, z) {
    if (!far) return false;
    const h = far.floorAt(x, z);
    if (h < 1 || far.blockedAt(x, z)) return false;
    const b = far.biomeAt(x, z), B = far.BIOME;
    if (b === B.SEA || b === B.LAVA || b === B.ROCK) return false;
    for (const [ox, oz] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (Math.abs(far.floorAt(x + ox, z + oz) - h) > 1) return false; // 段差のきわ
    for (const [ox, oz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (far.biomeAt(x + ox, z + oz) === B.LAVA) return false;
    if (day >= WHALE_DAY && underWhale(x, z)) return false;
    if (inObs(x, z) || inTub(x, z)) return false;
    return true;
  }
  const okOf = {
    back: (x, z) => backOk(x, z),
    road: (x, z) => backOk(x, z),
    head: farOk, ring: farOk, dig: farOk, explore: farOk, farBeach: farOk, onsenSide: farOk,
    onsenIn: (x, z) => tubInner(x, z) && !nearRock(x, z),
    tail: (x, z) => !!mainOk && mainOk(x, z) && !underWhale(x, z),
  };
  const segOk = (a, b, ok) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.6); for (let k = 1; k < n; k++) if (!ok(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n)) return false; return true; };
  function nearestOk(c, ok, maxR) {
    if (ok(c.x, c.z)) return c;
    for (let r = 1.2; r <= maxR; r += 1.2) for (let k = 0; k < 12; k++) { const t = (k / 12) * Math.PI * 2, q = { x: c.x + Math.cos(t) * r, z: c.z + Math.sin(t) * r }; if (ok(q.x, q.z)) return q; }
    return null;
  }
  // その場所のまわりを歩く道（確かめた点を、確かめた直線でつなぐ。最後は最初に戻る）
  function pathAround(c0, roam, ok, rnd) {
    const c = nearestOk(c0, ok, 12);
    if (!c) return null;
    const pts = [c];
    for (let t = 0; t < 30 && roam > 0 && pts.length < 4; t++) {
      const r = roam * (0.4 + 0.6 * Math.sqrt(rnd())), th = rnd() * Math.PI * 2, q = { x: c.x + Math.cos(th) * r, z: c.z + Math.sin(th) * r };
      if (ok(q.x, q.z) && segOk(pts[pts.length - 1], q, ok)) pts.push(q);
    }
    while (pts.length > 1 && !segOk(pts[pts.length - 1], pts[0], ok)) pts.pop();
    // 時間割：着いたら DWELL 秒、次の点へ歩く
    const legs = pts.map((p, n) => { const q = pts[(n + 1) % pts.length]; return { p, q, walk: pts.length > 1 ? Math.hypot(q.x - p.x, q.z - p.z) / SPEED : 0 }; });
    return { legs, cycle: legs.reduce((s, l) => s + DWELL + l.walk, 0) };
  }
  const nearestHead = (x, z) => heads.reduce((b, h) => ((h.x - x) ** 2 + (h.z - z) ** 2 < (b.x - x) ** 2 + (b.z - z) ** 2 ? h : b), heads[0]);

  function make(K, v, rnd) {
    const ok = okOf[K.where];
    if (K.where === 'road') {
      const l = (v - 0.5) * 2;
      return { road: true, l };
    }
    let c = null;
    if (K.where === 'back') { const s = 0.15 + v * 0.7; const P = K.edge ? (v < 0.5 ? -1 : 1) * 36 : (rnd() - 0.5) * 50; c = onBack(s, P); }
    else if (K.where === 'head') c = pick(headPts, v);
    else if (K.where === 'tail') c = pick(tailPts, v);
    else if (K.where === 'ring') { const t = v * Math.PI * 2, r = 12 + rnd() * 12; c = { x: ruins.x + Math.cos(t) * r, z: ruins.z + Math.sin(t) * r }; }
    else if (K.where === 'dig') c = { x: ruins.x + (v - 0.5) * 5, z: ruins.z + (rnd() < 0.5 ? -3.2 : 3.2) };
    else if (K.where === 'onsenSide') { const t = v * Math.PI * 2; c = { x: ON.x + Math.cos(t) * 8, z: ON.z + Math.sin(t) * 7 }; }
    else if (K.where === 'onsenIn') c = { x: ON.x + (v - 0.5) * 4.5, z: ON.z + (rnd() - 0.5) * 2.6 };
    else if (K.where === 'explore') c = pick(farPts, v);
    else if (K.where === 'farBeach') c = pick(farBeach, v);
    if (!c) return null;
    const path = pathAround(c, K.roam || 0, ok, rnd);
    if (!path) return null;
    let look = null;
    if (K.face === 'onsen') look = ON;
    else if (K.face === 'main') look = { x: 0, z: 0 };
    else if (K.where === 'head') look = WHALE.from;
    else if (K.where === 'tail') look = WHALE.to;
    return { path, look, faceHead: K.face === 'head' };
  }

  function at(i, tMs) {
    if (day < WHALE_DAY || !far) return null;
    const p = islanders[i];
    if (!p || p.missing || p.today || p.anonymous) return null;
    const off = ((seeds[i] % 1000) / 1000) * SLOT, k = Math.floor((tMs + off) / SLOT), u = (tMs + off - k * SLOT) / SLOT;
    const key = i * 100003 + k;
    let a = cache.get(key);
    if (a === undefined) {
      a = null;
      if (r01(seeds[i], k) < RATE) {
        const v = r01(seeds[i] + 17, k * 7 + 3), rnd = rngOf(seeds[i] ^ (k * 2654435761));
        const kinds = KINDS.filter((x) => (x.where !== 'tail' || tailPts.length) && (x.where !== 'head' || headPts.length) && (x.where !== 'explore' || farPts.length) && (x.where !== 'farBeach' || farBeach.length));
        let x = r01(seeds[i] + 5, k) * kinds.reduce((t, q) => t + q.w, 0), K = kinds[kinds.length - 1];
        for (const q of kinds) { if (x < q.w) { K = q; break; } x -= q.w; }
        const m = make(K, v, rnd);
        if (m) a = { K, v, ...m };
      }
      if (cache.size > 4000) cache.clear();
      cache.set(key, a);
    }
    if (!a) return null;
    const { K, v } = a;
    if (a.road) {
      // クジラの背中の道（まんなかの、フジツボのない道）を、20分かけて渡る
      const s = K.dir === 'toFar' ? 0.97 - u * 0.94 : 0.03 + u * 0.94;
      const l = a.l * Math.max(0, roadHalf(s) - 0.9);
      const q = onBack(s, l), ahead = onBack(K.dir === 'toFar' ? s - 0.01 : s + 0.01, l);
      return { x: q.x, z: q.z, dx: ahead.x - q.x, dz: ahead.z - q.z, roam: 0, anim: 'walk', walk: true, text: K.text(u, v) };
    }
    // 道の上のどこにいるか
    const t = ((tMs / 1000 + (seeds[i] % 97) * 0.83) % a.path.cycle + a.path.cycle) % a.path.cycle;
    let acc = 0, x = 0, z = 0, dx = 0, dz = 1, walk = false;
    for (const L of a.path.legs) {
      if (t < acc + DWELL) { x = L.p.x; z = L.p.z; dx = L.q.x - L.p.x; dz = L.q.z - L.p.z; break; }
      acc += DWELL;
      if (t < acc + L.walk) { const f = (t - acc) / L.walk; x = L.p.x + (L.q.x - L.p.x) * f; z = L.p.z + (L.q.z - L.p.z) * f; dx = L.q.x - L.p.x; dz = L.q.z - L.p.z; walk = true; break; }
      acc += L.walk;
      x = L.q.x; z = L.q.z;
    }
    if (!walk) {
      const lk = a.faceHead && heads.length ? nearestHead(x, z) : a.look;
      if (lk) { dx = lk.x - x; dz = lk.z - z; }
      if (!dx && !dz) dz = 1;
    }
    return { x, z, dx, dz, roam: 0, anim: walk ? 'walk' : K.anim, walk, text: K.text(u, v), up: K.where === 'onsenIn' ? onsenGy : null };
  }

  return {
    at,
    // 向こうの島ができたら：立てない所を足して、行き先の候補を集めておく
    setFar(f, extraObs = []) {
      far = f;
      farObs.push(...extraObs);
      ruins = f.ruins;
      onsenGy = Math.max(1, f.heightAt(ON.x, ON.z)); // 岩の湯船の底（actors.js の温泉と同じ）
      heads = Array.from({ length: 7 }, (_, n) => { const a = (n / 7) * Math.PI * 2 + 0.3; return { x: ruins.x + Math.cos(a) * 30, z: ruins.z + Math.sin(a) * 30 }; });
      const pts = [];
      for (let x = FAR_CENTER.x - 390; x <= FAR_CENTER.x + 390; x += 14) for (let z = FAR_CENTER.z - 390; z <= FAR_CENTER.z + 390; z += 14) {
        if (!farOk(x, z)) continue;
        if (Math.hypot(x - ruins.x, z - ruins.z) < 36 || Math.hypot(x - ON.x, z - ON.z) < 14) continue; // 遺跡と温泉は、それぞれの行き先で
        pts.push({ x, z });
      }
      farPts = pts.filter((p) => far.biomeAt(p.x, p.z) !== far.BIOME.SAND);
      farBeach = pts.filter((p) => far.biomeAt(p.x, p.z) === far.BIOME.SAND && Math.hypot(p.x - FAR_LANDING.x, p.z - FAR_LANDING.z) < 160);
      headPts = [];
      for (let d = 2070; d <= 2110; d += 3) for (let l = -36; l <= 36; l += 3) { const q = along(d, l); if (farOk(q.x, q.z)) headPts.push(q); }
      tailPts = [];
      if (mainOk) for (let d = 196; d <= 246; d += 2.5) for (let l = -70; l <= 70; l += 2.5) { const q = along(d, l); if (okOf.tail(q.x, q.z)) tailPts.push(q); }
      cache.clear();
    },
  };
}
export { WHALE };
