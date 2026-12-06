// 島のお店（見た目だけ）：持ち物・小道具・ペット。投票・コメントの採用・ステージの出番には一切関係しない。
// 品物と色・種類の一覧（カタログ）。DOM を使わないので Node からも読める（運用の video-tools/ops/shop_ref.py が使う）。
//
// 買い方：試着画面で選ぶ → 品物の種類ごとの Stripe 購入リンクを
//   client_reference_id = <種類（大文字）>-<品物>-<色>_<島民番号>（例 PET-dog-shiba_aoto-0820）で開く。
//   島民番号は config.js の supporterKey（Instagram ID の「.」を「-」に）。ID は小文字だけなので、大文字の頭で名札（島民番号だけ）と見分けられる。
// 反映：運用（Muse）が Firebase の items/<島民番号>/<種類> = { "id": "dog", "v": "shiba", "since": "<ISO日時>" } を書く。PWA は読むだけ。
//
// 無料の品物（free: true）：試着画面の「無料でもらう」で、PWA が Firebase の free/<島民番号>/<種類> = { id, v, at } を書く（すぐ島に出る）。
//   1つの種類に1つまで（もらいなおすと入れかわる）。同じ種類で買った品物があれば、島ではそちらが出る。
//   書けるのは無料の品物と色だけ（Firebase のルール：docs/OPERATIONS.md）。もらった数で、島がひらかれているかが分かる。

export const SHOP_ORDER = ['hand', 'wear', 'pet'];

export const SHOP = {
  hand: {
    label: '持ち物',
    price: 200,
    items: {
      balloon: { name: '風船', note: 'ふわふわ浮かんで、遠くからでも見つけやすい', v: { red: ['赤', '#e8475f'], yellow: ['黄', '#f6d34a'], sky: ['水色', '#5cc8ff'], pink: ['桃', '#ff8fc8'], purple: ['紫', '#a77ff0'], rainbow: ['にじ', 'rainbow'] } },
      lantern: { name: 'ランタン', note: '夜になると、手もとがぽうっと灯る', vLabel: '灯りの色', v: { amber: ['だいだい', '#ffb347'], sky: ['水色', '#6fd8ff'], pink: ['桃', '#ff7ac8'], green: ['緑', '#7dff8a'] } },
      pinwheel: { name: '風車', note: '歩くと、くるくる速く回る', v: { red: ['赤と白', '#e8475f'], blue: ['青と黄', '#3f7fe0'], green: ['緑と桃', '#57b86b'], rainbow: ['にじ', 'rainbow'] } },
    },
  },
  wear: {
    label: '小道具',
    price: 300,
    items: {
      shell: { name: '貝がらのネックレス', free: true, note: '浜でひろった貝がらを、ひもに通した', vLabel: '貝', v: { white: ['白い貝', '#f4ecd8'], pink: ['桃色の貝', '#ffc2d6'], sky: ['水色の貝', '#bfefff'] } },
      hibiscus: { name: 'ハイビスカス', free: true, note: '南の島の花を、髪にさす', v: { red: ['赤', '#e8475f'], pink: ['桃', '#ff8fc8'], yellow: ['黄', '#f6d34a'] } },
      ring: { name: '浮き輪', note: 'いつでも泳げる', v: { red: ['赤と白', '#e8475f'], sky: ['水色', '#5cc8ff'], yellow: ['黄', '#f6d34a'], donut: ['ドーナツ', '#ff9ac8'], melon: ['スイカ', '#3f9a45'] } },
      goggles: { name: 'ゴーグル', note: '探検の気分', vLabel: 'レンズ', v: { sky: ['水色', '#5cc8ff'], yellow: ['黄', '#f6d34a'], pink: ['桃', '#ff8fc8'], black: ['黒', '#4a4656'] } },
      crown: { name: '花かんむり', note: '頭に花がさく', v: { pink: ['桃', '#ff8fc8'], white: ['白', '#ffffff'], yellow: ['黄', '#f6d34a'], blue: ['青', '#5cc8ff'], rainbow: ['にじ', 'rainbow'] } },
    },
  },
  pet: {
    label: 'ペット',
    price: 500,
    items: {
      chick: { name: 'ヒヨコ', free: true, note: 'ぴょこぴょこ、ついてくる。止まると地面をつつく', v: { yellow: ['黄', '#f6d34a'], brown: ['茶', '#c9945a'] } },
      turtle: { name: '子ガメ', free: true, note: 'のんびり、ついてくる。ときどき甲らにかくれる', vLabel: '甲ら', v: { green: ['緑', '#57b86b'], brown: ['茶', '#b07a4a'] } },
      cat: { name: 'ネコ', note: 'のんびり屋。止まると座って、そのうち丸くなって眠る', v: { white: ['白', '#f7f3ea'], black: ['黒', '#3b3846'], tora: ['茶トラ', '#f0a04a'], mike: ['三毛', 'mike'], saba: ['サバトラ', '#a7a7b3'], gray: ['灰', '#8f96a8'] } },
      dog: { name: 'イヌ', note: 'いつもうれしそう。しっぽをふって、ついてくる', vLabel: '犬種', v: { shiba: ['柴', '#e0913f'], kuroshiba: ['黒柴', '#3b3846'], dachs: ['ダックス', '#8a4b25'], poodle: ['プードル', '#e8b27a'], corgi: ['コーギー', '#e0893a'], dalmatian: ['ダルメシアン', '#ffffff'] } },
      goat: { name: '子ヤギ', note: 'ときどき、ぴょんと跳ねる', v: { white: ['白', '#f7f3ea'], brown: ['茶', '#b07a4a'], black: ['黒', '#3b3846'], spot: ['ぶち', 'spot'] } },
      crab: { name: 'ヤドカリ', note: 'はさみをふりながら、よこ歩き。ときどき貝にかくれる', vLabel: '貝', v: { white: ['白い貝', '#f4ecd8'], pink: ['桃色の貝', '#ffc2d6'], sky: ['水色の貝', '#bfefff'], stripe: ['しましまの貝', '#ffe08a'] } },
      parrot: { name: 'オウム', note: '肩にのって、ときどき頭の上をひとまわり飛ぶ', v: { red: ['赤', '#e8475f'], bluegold: ['青と黄', '#3f7fe0'], green: ['緑', '#57b86b'], white: ['白', '#ffffff'] } },
    },
  },
};

// 品物の種類ごとの Stripe 購入リンク（オーナーが Stripe で作って入れる。空のあいだは「もうすぐ買えます」）
export const SHOP_LINKS = {
  hand: 'https://buy.stripe.com/bJe3cv3uf16RgL0ebmcQU01', // 持ち物 200円
  wear: 'https://buy.stripe.com/00w4gz4yjeXH1Q6d7icQU02', // 小道具 300円
  pet: 'https://buy.stripe.com/dRmdR97KveXHgL0gjucQU03', // ペット 500円
};

export const itemOf = (cat, id) => SHOP[cat]?.items?.[id] || null;
export const isFree = (cat, id) => !!itemOf(cat, id)?.free;
export const hasFree = (cat) => Object.values(SHOP[cat]?.items || {}).some((it) => it.free);
export const variantName = (cat, id, v) => itemOf(cat, id)?.v?.[v]?.[0] || '';
export const itemLabel = (cat, id, v) => {
  const it = itemOf(cat, id);
  if (!it) return '';
  const vn = variantName(cat, id, v);
  return vn ? `${it.name}（${vn}）` : it.name;
};
export const firstVariant = (cat, id) => Object.keys(itemOf(cat, id)?.v || {})[0] || '';

// 購入リンクに付ける client_reference_id（Stripe：英数字・-・_ で200文字まで）
export const itemRef = (cat, id, v, key) => `${cat.toUpperCase()}-${id}-${v}_${key}`;
export function parseItemRef(ref) {
  const m = /^(HAND|WEAR|PET)-([a-z]+)-([a-z]+)_([a-z0-9_-]+)$/.exec(String(ref || ''));
  if (!m) return null;
  const cat = m[1].toLowerCase(), id = m[2], v = m[3];
  if (!itemOf(cat, id) || !itemOf(cat, id).v[v]) return null;
  return { cat, id, v, key: m[4] };
}
export const buyUrl = (cat, id, v, key) => (SHOP_LINKS[cat] ? `${SHOP_LINKS[cat]}?client_reference_id=${encodeURIComponent(itemRef(cat, id, v, key))}` : '');

// Firebase の items/<島民番号> を、カタログにある品物だけに整える（無い色は最初の色に）。freeOnly：無料の品物だけ（free/ 用）
export function normalizeItems(raw, { freeOnly = false } = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  for (const cat of SHOP_ORDER) {
    const x = raw[cat];
    if (!x || typeof x !== 'object') continue;
    const id = String(x.id || '');
    const it = itemOf(cat, id);
    if (!it || (freeOnly && !it.free)) continue;
    const v = it.v[String(x.v || '')] ? String(x.v) : firstVariant(cat, id);
    out[cat] = { id, v };
  }
  return Object.keys(out).length ? out : null;
}

// 島に出る品物：種類ごとに、買った品物があればそれ、なければ無料でもらった品物
export function mergeItems(paid, free) {
  const out = {};
  for (const cat of SHOP_ORDER) { const x = paid?.[cat] || free?.[cat]; if (x) out[cat] = x; }
  return Object.keys(out).length ? out : null;
}
