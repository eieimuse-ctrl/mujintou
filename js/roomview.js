// クジラの中の、島民ひとりひとりの部屋（21日目〜）。ドット絵で、部屋のなかを見せる。
// どの部屋も同じ広さ・同じつくり（ちがうのは、扉の番号と名前、ハンモックとじゅうたんの色＝その島民の色、壁の写真＝仲良しの島民）。
// 本人がいるのは、島でお昼寝しに部屋へ帰っているときと、夜に眠っているときだけ（島のいまの動きと同じ。js/adventure.js）。
// そのときは、ハンモックで眠っていて、ペットもそばで眠り、持っている小道具は棚に置いてある。いないときは、空のハンモック。
import { islanderPortrait, makeCanvas } from './pixelart.js';
import { petAtlas, PET_FR, PET_W, PET_H, itemIcon } from './petart.js';

export const RW = 116, RH = 76; // 部屋の絵の大きさ（ドット）
const C = {
  out: '#2c4466', rib: '#6b4a2b', rib2: '#8a5a34', wall: '#efd9a8', plank: '#e2c58c', floor: '#b88a52', seam: '#a3773f', edge: '#8a6236',
  rope: '#6b4a2b', brass: '#c9a86a', brassDark: '#8a6a3a', door: '#a06a3c', doorDark: '#6b4a2b', knob: '#e0c060', plate: '#fbf2d8',
  lamp: '#ffd36a', ink: '#231d36', z: '#5d7fc0', glass: '#8fd0ea', bottle: '#7cc4b8', paper: '#fff6dc', frameBg: '#cfe8f5',
};
// 丸窓の外：時刻の空（js/world.js の空の色と同じ流れ）
const SKY = [[0, '#1c2452'], [4.5, '#1c2452'], [6, '#f6b88a'], [8, '#8fd6f5'], [16, '#8fd6f5'], [17.8, '#f5a56e'], [19.3, '#2a2f66'], [24, '#1c2452']];
const SEA = [[0, '#18305a'], [4.5, '#18305a'], [6, '#5a86a8'], [8, '#3aa7e0'], [16, '#3aa7e0'], [17.8, '#4f7fb0'], [19.3, '#1d3566'], [24, '#18305a']];
const mix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, k) => Math.round(v + (B[k] - v) * t)).join(',')})`;
};
const at = (tbl, h) => {
  for (let k = 0; k < tbl.length - 1; k++) if (h <= tbl[k + 1][0]) return mix(tbl[k][1], tbl[k + 1][1], (h - tbl[k][0]) / Math.max(1e-6, tbl[k + 1][0] - tbl[k][0]));
  return tbl[tbl.length - 1][1];
};
const isNight = (h) => h >= 19.3 || h < 5.2;
// 部屋の内側（樽のようにまるい天井）
const inside = (x, y) => ((x - 58) / 75) ** 2 + ((y - 74) / 71) ** 2 <= 1 && y < RH;
const lighter = (hex, t) => mix(hex, '#ffffff', t);

// hammock：布の上のふち（前）と下のふち
const HX0 = 15, HX1 = 47, HY = 44;
const sag = (x, d) => HY + Math.round(d * Math.sin(((x - HX0) / (HX1 - HX0)) * Math.PI));

// 部屋の飾り（天井・棚・窓。js/shop.js の ceil・shelf・window）。動くもの・光るものがあると、絵を毎回描きなおす
const ANIM = { ceil: ['jelly', 'bulbs', 'mobile'], shelf: ['goldfish', 'globe'], window: ['chime', 'fish', 'beads'] };
export const decorAnimated = (items) => !!items && Object.entries(ANIM).some(([c, ids]) => items[c] && ids.includes(items[c].id));
const RAINBOW = ['#ff5a5a', '#ffd34a', '#57d36b', '#4fb2ff', '#c08aff'];
// 飾り1つを描く。g：2D コンテキスト、x0・y0：置き場所のもと（場所ごと）、night：夜（光るもの）
function drawDecor(g, cat, it, { x0, y0, tick = 0, night = false, glass = null, avoid = null }) {
  const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x0 + x, y0 + y, 1, 1); };
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x0 + x, y0 + y, w, h); };
  const glow = (cx, cy, r, col) => {
    const gl = g.createRadialGradient(x0 + cx, y0 + cy, 0.5, x0 + cx, y0 + cy, r);
    gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gl; g.fillRect(x0 + cx - r, y0 + cy - r, r * 2, r * 2);
  };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const v = it.v;
  if (cat === 'ceil') {
    // x0・y0：天井のつり下げ点（ひもの上のはし）
    if (it.id === 'chochin') {
      const col = v === 'red' ? '#e8475f' : '#fff4dc', dark = v === 'red' ? '#a82a3c' : '#d9c79a';
      if (night) glow(0, 9, 14, rgba(v === 'red' ? '#ff8a6a' : '#ffe6a0', 0.55));
      R(0, 0, 1, 4, C.rope);
      R(-1, 4, 3, 1, C.ink); R(-1, 14, 3, 1, C.ink);
      const rows = [3, 5, 7, 7, 7, 7, 5, 3, 3];
      rows.forEach((w, k) => R(-Math.floor(w / 2), 5 + k, w, 1, k % 2 ? dark : col));
      if (night) R(-1, 8, 3, 3, '#fff2c0');
    } else if (it.id === 'jelly') {
      const col = (SHOP_COL.jelly[v] || '#7fe3ff'), bob = [0, 1, 2, 1][tick % 4];
      if (night) glow(0, 9 + bob, 16, rgba(col, 0.6));
      R(0, 0, 1, 5 + bob, 'rgba(255,255,255,0.6)');
      const dome = [5, 7, 9, 9, 9];
      dome.forEach((w, k) => R(-Math.floor(w / 2), 5 + bob + k, w, 1, k === 0 ? '#ffffff' : col));
      P(-2, 7 + bob, '#ffffff'); P(-3, 8 + bob, '#ffffff');
      for (let k = 0; k < 4; k++) { const tx = -3 + k * 2; for (let t = 0; t < 4; t++) P(tx + ((t + tick + k) % 2), 10 + bob + t, rgba(col, 0.85)); }
    } else if (it.id === 'mobile') {
      // 貝がらのモビール：横の棒から、3本のひもに貝がら。ゆらゆら
      const col = v === 'pink' ? '#ffc2d6' : '#f4ecd8', line = '#7a5a3a';
      R(0, 0, 1, 4, C.rope); R(-6, 4, 13, 1, '#8a5a34');
      [[-5, 9], [0, 12], [5, 8]].forEach(([dx, len], k) => {
        const sw = [0, 1, 0, -1][(tick + k) % 4];
        for (let y = 5; y < 5 + len; y++) P(dx + (y > 5 + len / 2 ? sw : 0), y, 'rgba(255,255,255,0.7)');
        const bx = dx + sw - 1, by = 5 + len;
        R(bx, by, 3, 2, col); P(bx + 1, by - 1, col); P(bx - 1, by + 1, line); P(bx + 3, by + 1, line); R(bx, by + 2, 3, 1, line); P(bx + 1, by + 1, line);
      });
    } else if (it.id === 'star') {
      const col = v === 'silver' ? '#dfe6f0' : '#ffd34a', dark = v === 'silver' ? '#9aa4b8' : '#c9961e';
      if (night) glow(0, 9, 13, rgba(col, 0.55));
      R(0, 0, 1, 5, C.rope);
      const rows = [[0, 1], [0, 1], [-3, 7], [-2, 5], [-1, 3], [-2, 5], [-3, 2], [2, 2]];
      rows.forEach(([x, w], k) => R(x, 5 + k, w, 1, k === 0 ? dark : col));
      if (night && tick % 2) { P(-4, 4, '#ffffff'); P(4, 12, '#ffffff'); }
    }
    return;
  }
  if (cat === 'bulbs') {
    // 色つき電球：天井の内側の肋骨にそって（x0・y0 は使わない。g の座標そのまま）。壁の写真にはかからない
    let k = 0;
    for (let x = 12; x <= 104; x += 7, k++) {
      const u = (x - 58) / 66, y = Math.round(74 - 62 * Math.sqrt(1 - u * u)) + 1;
      if ((avoid || []).some(([ax, ay, aw, ah]) => x + 2 > ax - 1 && x < ax + aw + 1 && y + 2 > ay - 1 && y - 1 < ay + ah)) continue;
      const col = v === 'warm' ? '#ffcf6a' : RAINBOW[k % RAINBOW.length];
      const on = !night || (k + tick) % 3 !== 0;
      if (night && on) { const gl = g.createRadialGradient(x + 1, y + 1, 0.5, x + 1, y + 1, 5); gl.addColorStop(0, rgba(col, 0.6)); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.fillRect(x - 4, y - 4, 10, 10); }
      g.fillStyle = C.ink; g.fillRect(x, y - 1, 2, 1);
      g.fillStyle = on ? col : rgba(col, 0.45); g.fillRect(x, y, 2, 2);
    }
    return;
  }
  if (cat === 'shelf') {
    // x0：置く場所の左はし、y0：棚の上（ものの底）
    if (it.id === 'shell') {
      // 巻き貝（ふちどりつき）
      const col = v === 'pink' ? '#ffc2d6' : '#f4ecd8', mark = v === 'pink' ? '#d68aa4' : '#c9b98f', line = '#7a5a3a';
      const rows = ['....X....', '...XXX...', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', '.XXXXXXXX', '..XXXXXX.'];
      const on = (x, y) => y >= 0 && y < rows.length && rows[y][x] === 'X';
      for (let y = -1; y <= rows.length; y++) for (let x = -1; x <= 9; x++) {
        if (on(x, y)) continue;
        if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) P(1 + x, -8 + y, line);
      }
      rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'X') P(1 + x, -8 + y, col); }));
      P(5, -6, mark); P(4, -5, mark); P(6, -4, mark); P(3, -3, mark); P(7, -3, mark); P(5, -2, mark);
    } else if (it.id === 'shelllamp') {
      // 貝がらのランプ：大きな二枚貝のかさ。夜は光る
      const col = v === 'sky' ? '#9fe0ff' : '#ffcf6a';
      if (night) glow(5, -6, 12, rgba(col, 0.6));
      R(3, -2, 5, 2, '#8a5a34'); R(5, -5, 1, 3, '#6b4a2b');
      const rows = [[1, 9], [0, 11], [0, 11], [1, 9], [3, 5]];
      rows.forEach(([x, w], k) => R(x, -10 + k, w, 1, k === 4 ? '#e8d8c0' : '#fff4e6'));
      for (let k = 0; k < 5; k++) P(1 + k * 2, -9, '#d9c4a8');
      R(3, -6, 5, 1, night ? col : '#f3e2bc');
    } else if (it.id === 'ship') {
      R(0, -7, 12, 7, 'rgba(160,220,210,0.55)'); R(0, -7, 12, 1, '#9fd8cc'); R(0, -1, 12, 1, '#9fd8cc'); R(-1, -6, 1, 5, '#9fd8cc');
      R(12, -5, 2, 3, '#8a5a34');
      R(3, -2, 6, 1, '#8a4b25'); R(4, -1, 4, 1, '#8a4b25');
      R(5, -6, 1, 4, '#5e3d24');
      const sail = v === 'red' ? '#e8475f' : '#ffffff';
      R(3, -5, 2, 3, sail); R(6, -5, 2, 2, sail);
    } else if (it.id === 'goldfish') {
      const fish = v === 'black' ? '#3b3846' : '#ff6a3d';
      R(1, -8, 9, 1, '#cfeefa'); R(0, -7, 11, 6, 'rgba(140,210,240,0.55)'); R(1, -1, 9, 1, 'rgba(140,210,240,0.8)');
      R(0, -7, 1, 6, '#cfeefa'); R(10, -7, 1, 6, '#cfeefa');
      P(2, -2, '#57b86b'); P(2, -3, '#57b86b'); P(8, -2, '#57b86b');
      const fx = [2, 3, 4, 5, 6, 5, 4, 3][tick % 8], dir = (tick % 8) < 4 ? 1 : -1;
      R(fx, -5, 3, 2, fish); P(dir > 0 ? fx - 1 : fx + 3, -5, fish); P(dir > 0 ? fx - 1 : fx + 3, -4, fish);
      P(dir > 0 ? fx + 2 : fx, -5, '#ffffff');
      if (tick % 3 === 0) P(fx + 1, -7, '#ffffff');
    } else if (it.id === 'globe') {
      R(1, -2, 8, 2, '#8a5a34'); R(2, -3, 6, 1, '#6b4a2b');
      R(2, -9, 6, 6, 'rgba(190,230,255,0.65)'); R(3, -10, 4, 1, 'rgba(190,230,255,0.65)'); R(1, -8, 1, 4, 'rgba(190,230,255,0.65)'); R(8, -8, 1, 4, 'rgba(190,230,255,0.65)');
      R(3, -4, 4, 1, '#f0dc9c'); P(5, -5, '#3fae4f'); P(4, -6, '#3fae4f'); P(6, -6, '#3fae4f');
      const flake = v === 'star' ? '#ffd34a' : '#ffffff';
      for (let k = 0; k < 4; k++) P(2 + ((k * 2 + tick) % 6), -9 + ((k * 3 + tick) % 5), flake);
      P(3, -9, '#ffffff');
    }
    return;
  }
  if (cat === 'window') {
    // x0・y0：丸窓のまんなか。glass(x, y)：丸窓のガラスの内側か
    if (it.id === 'pot') {
      const pot = v === 'blue' ? '#5c8fd0' : '#b07a4a', dark = v === 'blue' ? '#3d6aa8' : '#8a5a34';
      R(-8, 12, 17, 1, '#8a5a34');
      R(-3, 8, 7, 1, dark); R(-3, 9, 7, 2, pot); R(-2, 11, 5, 1, pot);
      P(0, 7, '#3fae4f'); P(0, 6, '#3fae4f'); P(-1, 5, '#57d36b'); P(-2, 4, '#57d36b'); P(1, 5, '#57d36b'); P(2, 4, '#57d36b'); P(0, 4, '#3fae4f');
    } else if (it.id === 'curtain') {
      const col = v === 'check' ? '#e8475f' : (SHOP_COL.curtain[v] || '#e8475f');
      const pat = (x, y) => (v === 'check' ? ((x >> 1) + (y >> 1)) % 2 === 0 ? '#ffffff' : col : (x + y) % 5 === 0 ? 'rgba(255,255,255,0.35)' : col);
      R(-13, -13, 27, 2, '#8a5a34');
      for (let y = -11; y <= 9; y++) {
        const wL = y < 3 ? 4 : 3, wR = wL;
        for (let x = 0; x < wL; x++) P(-13 + x + (y > 2 ? 1 : 0), y, pat(x, y));
        for (let x = 0; x < wR; x++) P(10 + x - (y > 2 ? 1 : 0), y, pat(x, y));
      }
      R(-12, 3, 4, 1, '#ffd34a'); R(9, 3, 4, 1, '#ffd34a');
    } else if (it.id === 'beads') {
      // 貝がらののれん：丸窓の左右に、貝がらをつないだひも
      const col = v === 'pink' ? '#ffc2d6' : '#f4ecd8', alt = v === 'pink' ? '#ffffff' : '#ffc2d6';
      R(-14, -13, 29, 1, '#8a5a34');
      for (const [x0b, k0] of [[-13, 0], [-11, 1], [11, 0], [13, 1]]) {
        const sw = [0, 1, 0, -1][(tick + k0) % 4];
        for (let k = 0; k < 6; k++) { const y = -11 + k * 3; P(x0b + (k > 2 ? sw : 0), y, 'rgba(255,255,255,0.6)'); R(x0b - 1 + (k > 2 ? sw : 0), y + 1, 2, 2, k % 2 ? alt : col); }
      }
    } else if (it.id === 'chime') {
      const col = v === 'red' ? '#ff8a8a' : '#9fe0ff';
      const sw = [0, 1, 0, -1][tick % 4];
      R(-12, -14, 1, 4, C.rope);
      R(-14, -10, 5, 1, '#ffffff'); R(-15, -9, 7, 3, col); P(-13, -8, '#ffffff');
      R(-12, -6, 1, 2, C.rope);
      R(-13 + sw, -4, 3, 5, '#fff6dc'); P(-12 + sw, -2, col);
    } else if (it.id === 'fish') {
      const col = v === 'yellow' ? '#f6d34a' : '#3f7fe0';
      const ph = tick % 12;
      if (ph < 9 && glass) {
        const bx = -12 + ph * 3;
        for (const [ox, oy] of [[0, 2], [4, 4], [2, 6]]) {
          const fx = bx + ox, fy = oy - 1;
          for (const [dx, dy, c] of [[0, 0, col], [1, 0, col], [2, 0, col], [1, -1, col], [-1, -1, col], [-1, 1, col], [2, 0, '#ffffff']]) {
            const X = fx + dx, Y = fy + dy;
            if (glass(X, Y) && Y >= 1) P(X, Y, dx === 2 && c === '#ffffff' ? '#ffffff' : c);
          }
        }
      }
    }
  }
}
// 色の名前（js/shop.js の v と同じ）
const SHOP_COL = {
  jelly: { sky: '#7fe3ff', pink: '#ff9ad8', purple: '#b59cff' },
  curtain: { red: '#e8475f', sky: '#5cc8ff', yellow: '#f6d34a' },
};
// お店のアイコン（16×16）
export function decorIcon(cat, id, v) {
  const c = makeCanvas(16, 16);
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const it = { id, v };
  if (cat === 'ceil' && id === 'bulbs') {
    const cols = v === 'warm' ? ['#ffcf6a'] : RAINBOW;
    g.fillStyle = C.ink; g.fillRect(0, 4, 16, 1);
    for (let k = 0; k < 4; k++) { g.fillStyle = cols[k % cols.length]; g.fillRect(1 + k * 4, 6, 2, 3); }
  } else if (cat === 'ceil') drawDecor(g, 'ceil', it, { x0: 8, y0: -1, night: false });
  else if (cat === 'shelf') drawDecor(g, 'shelf', it, { x0: 2, y0: 14 });
  else if (cat === 'window') {
    if (id === 'fish') { const glass = () => true; drawDecor(g, 'window', it, { x0: 8, y0: 5, tick: 4, glass }); }
    else if (id === 'curtain') {
      const col = v === 'check' ? '#e8475f' : (SHOP_COL.curtain[v] || '#e8475f');
      g.fillStyle = '#c9a86a'; g.fillRect(3, 2, 10, 12); g.fillStyle = '#8fd0ea'; g.fillRect(4, 3, 8, 10);
      g.fillStyle = '#8a5a34'; g.fillRect(1, 1, 14, 1);
      for (let y = 2; y < 14; y++) for (let x = 0; x < 4; x++) {
        g.fillStyle = v === 'check' ? (((x >> 1) + (y >> 1)) % 2 === 0 ? '#ffffff' : col) : col;
        g.fillRect(1 + x, y, 1, 1); g.fillRect(11 + x, y, 1, 1);
      }
    }
    else if (id === 'chime') drawDecor(g, 'window', it, { x0: 20, y0: 14 });
    else if (id === 'beads') {
      const col = v === 'pink' ? '#ffc2d6' : '#f4ecd8', alt = v === 'pink' ? '#ffffff' : '#ffc2d6';
      g.fillStyle = '#c9a86a'; g.fillRect(4, 3, 8, 11); g.fillStyle = '#8fd0ea'; g.fillRect(5, 4, 6, 9);
      g.fillStyle = '#8a5a34'; g.fillRect(0, 1, 16, 1);
      for (const x of [1, 13]) for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? alt : col; g.fillRect(x, 3 + k * 3, 2, 2); }
    }
    else drawDecor(g, 'window', it, { x0: 8, y0: 2 });
  }
  return c;
}

export function drawRoom(cv, { person, items: itemsOverride = undefined, home, night, hour, friends = [], tick = 0 }) {
  const items = itemsOverride !== undefined ? itemsOverride : person.items || null;
  cv.width = RW; cv.height = RH;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const c0 = person.anonymous ? '#cfc6b0' : person.color || '#4a90d9';
  const color = /^#[0-9a-f]{6}$/i.test(c0) ? c0 : '#4a90d9';
  // 外側（クジラの体の内側の壁）と、部屋
  rect(0, 0, RW, RH, C.out);
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) if (inside(x, y)) px(x, y, y >= 62 ? C.floor : (y % 5 === 0 ? C.plank : C.wall));
  for (let x = 0; x < RW; x += 9) for (let y = 63; y < RH; y++) if (inside(x, y)) px(x, y, C.seam);
  for (let x = 0; x < RW; x++) if (inside(x, 62)) px(x, 62, C.edge);
  // 肋骨（まるい天井にそって2本。外側は太く、内側は細い線）
  for (let x = 0; x < RW; x++) for (let y = 0; y < RH; y++) if (inside(x, y) && (!inside(x, y - 1) || !inside(x, y - 2))) px(x, y, C.rib);
  let py = null;
  for (let x = 0; x < RW; x++) {
    const u = (x - 58) / 66;
    if (Math.abs(u) >= 1) { py = null; continue; }
    const y = Math.round(74 - 62 * Math.sqrt(1 - u * u));
    const y0 = py === null ? y : Math.min(y, py + 1), y1 = py === null ? y : Math.max(y, py - 1);
    for (let yy = Math.min(y0, y1); yy <= Math.max(y0, y1); yy++) if (yy < 62 && inside(x, yy)) px(x, yy, C.rib2);
    py = y;
  }
  // じゅうたん（その島民の色）
  for (let x = 14; x <= 52; x++) for (let y = 65; y <= 69; y++) px(x, y, (x + y) % 4 === 0 ? lighter(color, 0.15) : lighter(color, 0.35));
  // 壁の写真（仲良しの島民。いなければ島の絵）
  const frames = friends.length ? friends.slice(0, 3) : [null];
  frames.forEach((f, k) => {
    const fx = 18 + k * 15, fy = 16;
    rect(fx, fy, 13, 14, C.rib);
    rect(fx + 1, fy + 1, 11, 12, C.frameBg);
    if (f) {
      const pc = islanderPortrait(f);
      g.drawImage(pc, 3, 1, 11, 12, fx + 1, fy + 1, 11, 12);
    } else {
      rect(fx + 1, fy + 8, 11, 5, '#3aa7e0');
      rect(fx + 4, fy + 6, 5, 2, '#f0dc9c');
      rect(fx + 6, fy + 3, 1, 3, '#8f5f38');
      rect(fx + 4, fy + 2, 5, 2, '#3fae4f');
    }
  });
  // 丸窓：いまの空と海
  const wx = 84, wy = 30, R = 9;
  for (let y = -R - 2; y <= R + 2; y++) for (let x = -R - 2; x <= R + 2; x++) {
    const d = Math.hypot(x, y);
    if (d <= R) px(wx + x, wy + y, y < 1 ? at(SKY, hour) : at(SEA, hour));
    else if (d <= R + 1.2) px(wx + x, wy + y, C.brass);
    else if (d <= R + 2.2) px(wx + x, wy + y, C.brassDark);
  }
  if (isNight(hour)) { px(wx - 4, wy - 5, '#fff7c0'); px(wx + 3, wy - 3, '#ffffff'); px(wx - 1, wy - 7, '#ffffff'); rect(wx + 2, wy - 7, 3, 3, '#fff3b0'); px(wx + 2, wy - 7, at(SKY, hour)); }
  else { rect(wx - 5, wy - 5, 5, 2, '#ffffff'); rect(wx - 4, wy - 6, 3, 1, '#ffffff'); }
  for (let k = 0; k < 4; k++) px(wx - 6 + k, wy + 4 - k, 'rgba(255,255,255,0.55)'); // ガラスの光
  // 扉と名札
  rect(97, 35, 13, 27, C.doorDark);
  rect(98, 36, 11, 26, C.door);
  for (let y = 38; y < 61; y += 6) rect(98, y, 11, 1, C.doorDark);
  rect(100, 40, 7, 4, C.plate);
  rect(101, 41, 5, 1, C.ink);
  rect(99, 50, 2, 2, C.knob);
  // 棚と、流れ着いたときのビン（みんな、ビンといっしょに流れ着いた）
  rect(56, 55, 37, 2, C.rib2);
  rect(58, 57, 1, 3, C.rib);
  rect(90, 57, 1, 3, C.rib);
  rect(58, 48, 4, 7, C.bottle);
  rect(59, 46, 2, 2, C.bottle);
  rect(59, 45, 2, 1, '#8a5a34');
  rect(59, 50, 2, 3, C.paper);
  px(58, 49, '#ffffff');
  // 持ち物の小道具：部屋にいるときは、棚に置いてある（風船は天井へ）
  const hand = items?.hand;
  if (home && hand) {
    const ic = itemIcon('hand', hand.id, hand.v);
    if (hand.id === 'balloon') { g.drawImage(ic, 4, 26); rect(10, 41, 1, 3, C.rope); }
    else g.drawImage(ic, 62, 39);
  }
  // 窓と棚の飾り
  const nightNow = isNight(hour);
  const glass = (x, y) => Math.hypot(x, y) <= R - 0.5;
  if (items?.window) drawDecor(g, 'window', items.window, { x0: wx, y0: wy, tick, night: nightNow, glass });
  if (items?.shelf) drawDecor(g, 'shelf', items.shelf, { x0: 79, y0: 55, tick, night: nightNow });
  // 天井：飾りがあればそれ、なければ、つり下げの灯り
  const ceil = items?.ceil;
  if (!ceil) {
    rect(66, 1, 1, 7, C.rope);
    rect(64, 8, 5, 6, C.rib);
    rect(65, 9, 3, 4, home || isNight(hour) ? C.lamp : '#e9d8a0');
  }
  // ハンモック：うしろのロープと布のうら
  for (let k = 0; k <= 6; k++) { px(11 + Math.round(k * 0.6), 35 + k + Math.round(k * 0.4), C.rope); px(51 - Math.round(k * 0.6), 35 + k + Math.round(k * 0.4), C.rope); }
  rect(10, 33, 2, 2, C.rib); rect(51, 33, 2, 2, C.rib);
  const back = (x) => sag(x, 4) - 1, front = (x) => sag(x, 3) + 3, bottom = (x) => sag(x, 9);
  for (let x = HX0; x <= HX1; x++) for (let y = back(x); y < front(x); y++) px(x, y, mix(color, '#231d36', 0.35));
  // 本人：ハンモックで眠っている（顔は上、頭は左のまくらの上）
  if (home) {
    rect(16, 41, 6, 3, '#ffffff');
    const pc = islanderPortrait(person);
    g.save();
    g.translate(31, 45);
    g.rotate(-Math.PI / 2);
    g.drawImage(pc, -9, -12);
    g.restore();
  }
  // 布の前（からだの下半分をつつむ）
  for (let x = HX0; x <= HX1; x++) {
    for (let y = front(x); y <= bottom(x); y++) px(x, y, y === bottom(x) ? mix(color, '#231d36', 0.45) : y === front(x) ? lighter(color, 0.3) : color);
  }
  for (let x = HX0 + 3; x < HX1; x += 6) px(x, front(x) + 2, lighter(color, 0.45));
  // ペット：本人のそば（床）で眠っている
  const pet = items?.pet;
  if (home && pet) {
    const a = petAtlas(pet.id, pet.v);
    g.drawImage(a, PET_FR.spA * PET_W, 0, PET_W, PET_H, 30, 51, PET_W, PET_H);
  }
  // 夜は部屋が暗い（灯りのまわりだけ明るい）
  if (isNight(hour)) {
    g.fillStyle = 'rgba(16,20,56,0.38)';
    g.fillRect(0, 0, RW, RH);
    if (!ceil) {
      const gl = g.createRadialGradient(66, 11, 1, 66, 11, 26);
      gl.addColorStop(0, 'rgba(255,214,120,0.55)');
      gl.addColorStop(1, 'rgba(255,214,120,0)');
      g.fillStyle = gl;
      g.fillRect(36, 0, 60, 40);
      rect(65, 9, 3, 4, C.lamp);
    }
  }
  // 天井の飾り（夜は光る。暗くしたあとに描く）
  if (ceil) {
    if (ceil.id === 'bulbs') drawDecor(g, 'bulbs', ceil, { x0: 0, y0: 0, tick, night: isNight(hour), avoid: frames.map((f, k) => [18 + k * 15, 16, 13, 14]) });
    else drawDecor(g, 'ceil', ceil, { x0: 66, y0: 1, tick, night: isNight(hour) });
    if (!isNight(hour) && ceil.id !== 'bulbs') { /* 昼は、ふつうに見える */ }
  }
  if (home && tick !== null) drawZ(cv, tick, hour);
  return cv;
}
// Zzz（頭から左上へ、ゆっくり上る）。部屋の絵の上に重ねて描く
export function drawZ(cv, tick, hour) {
  const g = cv.getContext('2d');
  const col = isNight(hour) ? '#bcd0ff' : C.z;
  g.fillStyle = col;
  [[13, 31, 3], [7, 25, 4], [12, 19, 3]].forEach(([x, y, s], k) => {
    const yy = y - ((tick + k) % 3);
    for (let i = 0; i < s; i++) { g.fillRect(x + i, yy, 1, 1); g.fillRect(x + i, yy + s - 1, 1, 1); g.fillRect(x + s - 1 - i, yy + i, 1, 1); }
  });
}

// 島民の詳細などに出す、小さな部屋のアイコン（扉）
export function doorIcon(color = '#4a90d9') {
  const c = makeCanvas(12, 14);
  const g = c.getContext('2d');
  g.fillStyle = C.doorDark; g.fillRect(1, 0, 10, 14);
  g.fillStyle = C.door; g.fillRect(2, 1, 8, 13);
  g.fillStyle = C.plate; g.fillRect(4, 3, 4, 2);
  g.fillStyle = color; g.fillRect(4, 3, 4, 1);
  g.fillStyle = C.knob; g.fillRect(3, 8, 1, 1);
  return c;
}
