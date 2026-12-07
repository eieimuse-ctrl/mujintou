// 貝がら（デイリーボーナス。21日目〜）：島をひらいた日（日本時間）ごとに1つもらえる。この端末に貯まる。
// お金では買えない。使い道は「貝がらの飾り」（js/shop.js の shells: N の品物）との交換だけ（有料の飾りとは交換できない）。
// 来た日数はスタンプで数える。休んでも減らない（連続でなくてよい）。端末をかえると、貯まった貝がらは引きつげない。
const KEY = 'mujintou.shells.v1';
export const jstDate = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && Number.isFinite(v.n)) {
      return { n: Math.max(0, Math.floor(v.n)), days: Array.isArray(v.days) ? v.days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-400) : [], spent: Math.max(0, Math.floor(v.spent || 0)) };
    }
  } catch { /* 読めないときは、はじめから */ }
  return { n: 0, days: [], spent: 0 };
}
function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
let listeners = [];
const emit = () => { const st = shellState(); for (const f of listeners) try { f(st); } catch { /* 表示の失敗は無視 */ } };
export const onShells = (f) => { listeners.push(f); return () => { listeners = listeners.filter((x) => x !== f); }; };

// いまの貝がら：count（持っている数）・visits（来た日数）・today（今日の分をもうもらったか）
export function shellState() {
  const s = load();
  return { count: s.n, visits: s.days.length, today: s.days.includes(jstDate()), days: s.days };
}
// 今日の分をもらう（1日1回）。もらえたら新しい状態、もうもらっていたら null
export function claimToday() {
  const s = load();
  const d = jstDate();
  if (s.days.includes(d)) return null;
  s.days.push(d);
  s.n += 1;
  if (!save(s)) return null;
  emit();
  return shellState();
}
// 交換で使う（足りなければ false）
export function spendShells(k) {
  const s = load();
  if (!(k > 0) || s.n < k) return false;
  s.n -= k;
  s.spent += k;
  if (!save(s)) return false;
  emit();
  return true;
}
