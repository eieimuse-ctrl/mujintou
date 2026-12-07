// クジラの中の寝床（21日目〜）：島民みんなに1つずつ。数の上限・先着・場所の差・住まいの上下はない。
// 寝床の番号は、流れ着いた日 → Instagram ID の順。新しく流れ着いた人は、うしろに足されるので、前からいる人の番号は変わらない。
// データは持たない（名簿から決まる）。Firebase にも書かない。
export const BED_DAY = 21; // 21日目の動画で「クジラの口の中＝みんなの寝床」が見つかる。それまでは見せない（ネタバレしない）
// 21日目より前に確かめる（運用・オーナー用）：URL に ?beds をつける
const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
export const bedsPreview = !!params && params.has('beds');
export const bedsOpen = (day) => day >= BED_DAY || bedsPreview;

// 島民に寝床の番号（p.bed：1から）をつける。返り値は、寝床の番号の順に並べた島民の位置（order[番号 - 1] = 島民の位置）
export function assignBeds(islanders) {
  const order = islanders.map((_, i) => i);
  order.sort((a, b) => {
    const p = islanders[a], q = islanders[b];
    return p.joinedDay - q.joinedDay || (p.id < q.id ? -1 : p.id > q.id ? 1 : 0);
  });
  order.forEach((i, n) => { islanders[i].bed = n + 1; });
  return order;
}
