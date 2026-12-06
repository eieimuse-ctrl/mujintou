// ふらっとお出かけ（20日目〜）：島民はときどき、ふだんの暮らしを離れて、元の島と向こうの島を自由に行き来する。
// 20分ごとに、だれが・どこへ行くかが決まる（同じ時刻なら、だれの画面でも同じ）。詳細の「いま」に、クスッとする一言。
import { FAR_CENTER, ONSEN, FAR_LANDING } from './farisland.js';
import { WHALE_DAY, WHALE, WHALE_LEN, along, onBack } from './whale.js';

const SLOT = 20 * 60000;
const RATE = 0.3; // いっぺんに出かけている人の割合
const RUINS = { x: FAR_CENTER.x - 0.08 * 420, z: FAR_CENTER.z + 0.32 * 420 };
const ON = { x: FAR_CENTER.x + ONSEN.x, z: FAR_CENTER.z + ONSEN.z };
const hs = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const r01 = (a, b) => { let h = Math.imul(a ^ Math.imul(b + 0x9e3779b9, 0x85ebca6b), 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const pick = (arr, v) => arr[Math.floor(v * arr.length) % arr.length];
const meters = (units) => Math.max(10, Math.round((units * 0.8) / 10) * 10); // 島の1マス ≒ 0.8m
const FACE_NAMES = ['まさる', 'ゴロー', 'しずか', 'ジョージ', 'おかか', 'ムー', 'たけし', 'ポチ'];
const PLACE_NAMES = ['なんか広いところ', '第二のなんか広いところ', 'ふしぎの丘', 'おなかすいた坂', 'たぶん東', 'ここ', 'すべりやすい岩', 'ねむくなる木かげ'];

// 行き先：need（'whale'＝クジラがいる日・'far'＝向こうの島）、at（位置）、roam、anim、text(u, v)
const KINDS = [
  { need: 'whale', move: 'toFar', anim: 'walk', text: (u) => `クジラの背中を歩いて、向こうの島へ。あと${meters((1 - u) * WHALE_LEN)}m` },
  { need: 'whale', move: 'toMain', anim: 'walk', text: (u) => `向こうの島から、クジラの背中を歩いて帰るところ。あと${meters((1 - u) * WHALE_LEN)}m` },
  { need: 'whale', move: 'toFar', anim: 'walk', text: (u) => `クジラの背中を散歩中。クジラは、たぶん気づいていない（あと${meters((1 - u) * WHALE_LEN)}m）` },
  { need: 'whale', at: (v) => onBack(0.2 + v * 0.6, (v - 0.5) * 30), roam: 0, anim: 'sleep', text: () => 'クジラの背中で昼寝中。クジラも昼寝しているかもしれない' },
  { need: 'whale', at: (v) => onBack(0.25 + v * 0.5, v < 0.5 ? -40 : 40), roam: 0, anim: 'work', text: () => 'クジラの背中のはしで釣りをしている。まだ1匹も釣れていない' },
  { need: 'whale', at: (v) => onBack(0.15 + v * 0.7, (v - 0.5) * 50), roam: 4, anim: 'work', text: (u) => `クジラのフジツボを数えている。いま${12 + Math.floor(u * 300)}個目` },
  { need: 'whale', at: (v) => along(2078 + v * 10, (v - 0.5) * 24), roam: 0, anim: 'talk', text: () => 'クジラの顔の前で「おはよう」と言っている。返事は、まだない' },
  { need: 'whale', at: (v) => along(236, (v - 0.5) * 26), roam: 2, anim: 'sit', text: () => 'クジラのしっぽの近くに、こっそり座っている' },
  { need: 'whale', at: (v) => along(236, (v - 0.5) * 30), roam: 3, anim: 'idle', text: () => '元の島の浜から、クジラをながめている。大きすぎて、ぜんぶは見えない' },
  { need: 'far', at: () => RUINS, roam: 18, anim: 'idle', text: (u) => `石の顔とにらめっこ中。いまのところ${1 + Math.floor(u * 9)}連敗` },
  { need: 'far', at: () => RUINS, roam: 20, anim: 'talk', text: (u, v) => `石の顔に名前をつけている。${1 + Math.floor(u * 12)}体目は「${pick(FACE_NAMES, (v + u) % 1)}」` },
  { need: 'far', at: () => RUINS, roam: 2.5, anim: 'work', text: () => '×印のところを、もう一回掘っている。出てくるのは石だけ' },
  { need: 'far', at: () => ON, roam: 6, anim: 'idle', text: (u) => `温泉で卵をゆでている。${1 + Math.floor(u * 20)}分経過。たぶん、もう固い` },
  { need: 'far', at: () => ON, roam: 3, anim: 'sit', text: () => '温泉につかりすぎて、ほっぺが赤い' },
  { need: 'far', explore: true, roam: 9, anim: 'idle', text: () => '向こうの島の奥を探検中。地図は逆さまに持っている' },
  { need: 'far', explore: true, roam: 2, anim: 'talk', text: (u, v) => `まだ名前のない場所に「${pick(PLACE_NAMES, v)}」と名づけた` },
  { need: 'far', explore: true, roam: 10, anim: 'idle', text: () => '見たことのない虫を追いかけている。虫のほうが速い' },
  { need: 'far', explore: true, roam: 2, anim: 'eat', text: () => '向こうの島の木の実を食べて、すっぱい顔をしている' },
  { need: 'far', explore: true, roam: 6, anim: 'idle', text: () => '向こうの島で迷子…本人は「探検中」と言っている' },
  { need: 'far', at: () => ({ x: FAR_LANDING.x + 6, z: FAR_LANDING.z + 4 }), roam: 5, anim: 'cheer', text: () => '向こうの島の浜から、元の島に手をふっている。たぶん見えていない' },
];

export function createAdventures({ islanders, day }) {
  const seeds = islanders.map((p) => hs(String(p.id)));
  let farPoints = [];
  let farReady = false;
  const cache = new Map();
  function at(i, tMs) {
    if (day < WHALE_DAY || !farReady) return null;
    const p = islanders[i];
    if (!p || p.missing || p.today || p.anonymous) return null;
    const off = (seeds[i] % 1000) / 1000 * SLOT, k = Math.floor((tMs + off) / SLOT), u = (tMs + off - k * SLOT) / SLOT;
    const key = i * 100003 + k;
    let a = cache.get(key);
    if (a === undefined) {
      a = null;
      if (r01(seeds[i], k) < RATE) {
        const v = r01(seeds[i] + 17, k * 7 + 3);
        const kinds = KINDS.filter((x) => !x.explore || farPoints.length);
        const K = kinds[Math.floor(r01(seeds[i] + 5, k) * kinds.length)];
        let pos = null;
        if (K.explore) pos = farPoints[Math.floor(v * farPoints.length) % farPoints.length];
        else if (K.at) pos = K.at(v);
        a = { K, v, pos };
      }
      if (cache.size > 4000) cache.clear();
      cache.set(key, a);
    }
    if (!a) return null;
    const { K, v } = a;
    let x, z, dx = 0, dz = 1, roam = K.roam || 0, walk = false;
    if (K.move) {
      const s = K.move === 'toFar' ? 0.97 - u * 0.94 : 0.03 + u * 0.94;
      const l = (v - 0.5) * 14;
      ({ x, z } = onBack(s, l));
      const ahead = onBack(K.move === 'toFar' ? s - 0.01 : s + 0.01, l);
      dx = ahead.x - x; dz = ahead.z - z; roam = 0; walk = true;
    } else {
      ({ x, z } = a.pos);
      dx = Math.cos(v * 6.28); dz = Math.sin(v * 6.28);
    }
    return { x, z, dx, dz, roam, walk, anim: walk ? 'walk' : K.anim, text: K.text(u, v) };
  }
  return {
    at,
    // 向こうの島ができたら、歩ける場所（陸の上で、急すぎない所）を集めておく
    setFar(far) {
      const pts = [];
      for (let x = FAR_CENTER.x - 380; x <= FAR_CENTER.x + 380; x += 22) for (let z = FAR_CENTER.z - 380; z <= FAR_CENTER.z + 380; z += 22) {
        const h = far.heightAt(x, z);
        if (h > 1.5 && h < 26 && Math.abs(far.heightAt(x + 3, z) - h) < 2.5 && Math.abs(far.heightAt(x, z + 3) - h) < 2.5) pts.push({ x, z });
      }
      farPoints = pts;
      farReady = true;
      cache.clear();
    },
  };
}
export { WHALE };
