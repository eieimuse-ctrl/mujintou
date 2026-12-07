// クジラの断面図（21日目〜）：クジラを横から切った絵。口から入ると、島民みんなの部屋が流れ着いた順に並ぶ。
// 部屋のハンモックは、その島民の色。いま部屋にいる人（お昼寝中・夜は眠っている）の部屋は明かりがついている。
// 部屋をタップすると、その部屋のなか（js/roomview.js）へ。部屋はどれも同じ形・同じ大きさ（場所による差はつけない）。
// 飾った部屋は光る（無料の飾りでも光る。天井の灯りの色で光り、クラゲはゆらぎ、星はまたたき、電球は虹色に光る）。
const ROWS = 8; // 縦に並ぶ部屋の数
const CW = 8, CH = 9; // 部屋1つのマス（ドット）
const HEAD = 62, TAIL = 70; // 頭・しっぽの長さ（ドット）
const TOP = 24; // 大広間の上のふち
const HALL_H = ROWS * CH + 4;
const H = TOP + HALL_H + 26; // 絵の高さ
const SCALE = 2; // 表示の倍率（ドット絵をくっきり）
const PAD = 4; // 大広間の左右のすき間

// 飾りの光の色（天井の飾り。天井になく、棚・窓だけのときは、あたたかい色）
const GLOW = {
  chochin: { white: '#ffd98a', red: '#ff8a6a' }, jelly: { sky: '#7fe3ff', pink: '#ff9ad8', purple: '#b59cff' }, star: { gold: '#ffd34a', silver: '#e6ecf6' },
  mobile: { white: '#ffffff', pink: '#ffc2d6' }, bulbs: { color: '#ffe08a', warm: '#ffcf6a' },
};
const RAIN = ['#ff5a5a', '#ffd34a', '#57d36b', '#4fb2ff', '#c08aff'];
const hexMix = (a, b, t) => {
  const p = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const A = p(a), B = p(b);
  return `#${A.map((v, k) => Math.round(v + (B[k] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};
function glowOf(items) {
  if (!items) return null;
  const ce = items.ceil;
  if (ce) return { color: GLOW[ce.id]?.[ce.v] || '#ffe6a0', kind: ce.id };
  if (items.shelf || items.window) return { color: '#ffe6a0', kind: 'warm' };
  return null;
}
const C = {
  ink: '#231d36', body: '#3c5a82', bodyHi: '#4f71a0', wall: '#5a7aa6', belly: '#dfe6ee', bellyLine: '#b9c6d6',
  room: '#efd9a8', plank: '#e2c58c', beam: '#8a5a34', beamDark: '#6b4a2b', floor: '#b88a52', lamp: '#ffd36a', glow: '#fff1c2',
  rope: '#6b4a2b', eye: '#ffffff', pupil: '#1c1a2e', mouth: '#1c2a3e', cheek: '#e88aa0', anon: '#cfc6b0',
  roomOn: '#fff3bd', roomOff: '#b99f70', wallLine: '#7a5230', head: '#f6c9a0',
};

// 小さなハンモックの絵（島民の詳細のボタン用）
export function hammockIcon(color = '#4a90d9') {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 10;
  const g = c.getContext('2d');
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 3; y++) { px(1, y, C.rope); px(14, y, C.rope); }
  g.fillStyle = color;
  g.fillRect(2, 3, 2, 1); g.fillRect(12, 3, 2, 1); g.fillRect(2, 4, 12, 2); g.fillRect(4, 6, 8, 2);
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(4, 7, 8, 1);
  px(5, 4, '#ffffff'); px(6, 4, '#ffffff');
  return c;
}

export function createWhaleView({ onSelect }) {
  let islanders = [];
  let order = [];
  let home = () => false; // その島民が、いま部屋にいるか
  let cols = 1, W = 0;
  let current = -1; // 光らせている島民
  const canvas = document.createElement('canvas');
  canvas.className = 'whale-canvas';
  canvas.setAttribute('role', 'img');
  const marker = document.createElement('span');
  marker.className = 'bed-marker';
  marker.hidden = true;
  const scroller = document.createElement('div');
  scroller.className = 'whale-scroll';
  const stage = document.createElement('div');
  stage.className = 'whale-stage';
  stage.append(canvas, marker);
  scroller.append(stage);
  const info = document.createElement('div');
  info.className = 'bed-info';
  info.setAttribute('aria-live', 'polite');

  const hallX = HEAD;
  const bedXY = (n) => { const k = n - 1; return { x: hallX + PAD + Math.floor(k / ROWS) * CW, y: TOP + 2 + (k % ROWS) * CH }; };

  // 体の上下のふち（x ごと）。頭は丸く、しっぽは細くなって尾びれ
  function outline(x) {
    const mid = H / 2 + 2;
    if (x < HEAD) {
      const t = x / HEAD, r = Math.sqrt(1 - (1 - t) * (1 - t)); // 丸い頭
      return { top: Math.round(8 + (mid - 14) * (1 - r)), bot: Math.round(H - 6 - (mid - 30) * (1 - r) * 0.5) };
    }
    if (x < W - TAIL) return { top: 8, bot: H - 6 };
    const t = (x - (W - TAIL)) / (TAIL - 18), e = t * t * (3 - 2 * t); // なめらかに細く
    if (t <= 1) return { top: Math.round(8 + (mid - 14) * e), bot: Math.round(H - 6 - (H - 6 - mid - 8) * e) };
    return null; // 尾びれ（別に描く）
  }

  function draw() {
    const n = islanders.length;
    cols = Math.max(1, Math.ceil(n / ROWS));
    W = HEAD + PAD * 2 + cols * CW + TAIL;
    canvas.width = W; canvas.height = H;
    canvas.style.width = `${W * SCALE}px`; canvas.style.height = `${H * SCALE}px`;
    stage.style.width = `${W * SCALE}px`; stage.style.height = `${H * SCALE}px`;
    canvas.setAttribute('aria-label', `クジラの断面図。島民みんなの部屋 ${n}室が、流れ着いた順に並んでいます`);
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, W, H);
    const fill = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    // 体（ふちを黒で）
    for (let x = 0; x < W; x++) {
      const o = outline(x);
      if (!o) continue;
      fill(x, o.top - 1, 1, o.bot - o.top + 2, C.ink);
    }
    for (let x = 1; x < W - 1; x++) {
      const o = outline(x);
      if (!o) continue;
      fill(x, o.top, 1, o.bot - o.top, C.body);
      fill(x, o.top, 1, 2, C.bodyHi); // 背中の光
      const bt = Math.max(o.top + 4, o.bot - 9); // おなかの白
      fill(x, bt, 1, o.bot - bt, C.belly);
      if (x % 6 === 0 && x < W - TAIL) fill(x, bt + 2, 1, o.bot - bt - 3, C.bellyLine);
    }
    // 尾びれ（上下にひらく）
    const tx = W - 18, ty = Math.round(H / 2 + 2);
    for (let i = 0; i < 18; i++) {
      const up = Math.round(3 + i * 0.9), dn = Math.round(2 + i * 0.6);
      fill(tx + i, ty - up - 1, 1, up + dn + 2, C.ink);
      if (i < 17) fill(tx + i, ty - up, 1, up + dn, C.body);
    }
    // 頭：目・口・ほっぺ・潮をふく穴
    fill(20, 38, 5, 5, C.pupil); fill(21, 39, 2, 2, C.eye); // つやのある目
    for (let i = 0; i < 26; i++) fill(4 + i, H - 26 + Math.round(Math.sin((i / 25) * Math.PI) * 3), 1, 1, C.mouth);
    fill(30, 48, 4, 2, C.cheek);
    fill(HEAD - 18, 8, 4, 2, C.ink);
    // 大広間（切り口）：壁の厚み → 部屋
    const rx = hallX, rw = W - TAIL - hallX, ry = TOP, rh = HALL_H;
    fill(rx - 3, ry - 3, rw + 6, rh + 6, C.ink);
    fill(rx - 2, ry - 2, rw + 4, rh + 4, C.wall);
    fill(rx, ry, rw, rh, C.room);
    for (let y = ry + 5; y < ry + rh - 3; y += 6) fill(rx, y, rw, 1, C.plank); // 板の壁
    fill(rx, ry, rw, 2, C.beam); // 天井のはり
    fill(rx, ry + rh - 3, rw, 3, C.floor); // 床
    // 口から大広間への入口
    fill(rx - 3, ry + rh - 20, 3, 17, C.ink); fill(rx - 2, ry + rh - 19, 2, 16, C.beamDark);
    // 部屋：かべで区切った同じ大きさのマス。ハンモックの布はその島民の色（匿名の島民は生成り）。
    // いま部屋にいる人の部屋は明かりがつき、ハンモックで眠っている
    let homeCount = 0;
    anim = [];
    for (let b = 1; b <= n; b++) {
      const i = order[b - 1], p = islanders[i];
      const { x, y } = bedXY(b);
      const on = home(i);
      if (on) homeCount++;
      const gl = glowOf(p.items);
      fill(x, y, CW - 1, CH - 1, gl ? hexMix(on ? C.roomOn : C.roomOff, gl.color, on ? 0.3 : 0.45) : on ? C.roomOn : C.roomOff);
      if (gl) {
        // 飾った部屋：光のふち（いちばん上は天井の灯り。電球は虹色）
        fill(x, y, 1, CH - 1, gl.color); fill(x + CW - 2, y, 1, CH - 1, gl.color); fill(x, y + CH - 2, CW - 1, 1, gl.color);
        if (gl.kind === 'bulbs') for (let k = 0; k < CW - 1; k++) fill(x + k, y, 1, 1, RAIN[k % RAIN.length]);
        else fill(x, y, CW - 1, 1, gl.color);
        if (gl.kind === 'jelly' || gl.kind === 'star' || gl.kind === 'bulbs') anim.push({ x, y, kind: gl.kind, color: gl.color });
      }
      fill(x + CW - 1, y, 1, CH, C.wallLine);
      fill(x, y + CH - 1, CW, 1, C.wallLine);
      const col = p.anonymous ? C.anon : p.color || '#4a90d9';
      fill(x + 1, y + 2, 1, 2, C.rope); fill(x + 5, y + 2, 1, 2, C.rope);
      fill(x + 1, y + 4, 5, 1, col);
      fill(x + 2, y + 5, 3, 1, col);
      if (on) fill(x + 2, y + 3, 2, 1, C.head);
    }
    homeNow = homeCount;
  }
  let homeNow = 0;
  let anim = []; // 動く光（クラゲ・星・電球）の部屋
  // 動く光：クラゲはゆらぎ、星はまたたき、電球は色がめぐる
  function tickLights(n) {
    const g = canvas.getContext('2d');
    for (const a of anim) {
      if (a.kind === 'bulbs') for (let k = 0; k < CW - 1; k++) { g.fillStyle = RAIN[(k + n) % RAIN.length]; g.fillRect(a.x + k, a.y, 1, 1); }
      else if (a.kind === 'jelly') { g.fillStyle = n % 2 ? hexMix(a.color, '#ffffff', 0.6) : a.color; g.fillRect(a.x, a.y, CW - 1, 1); g.fillRect(a.x, a.y, 1, CH - 1); g.fillRect(a.x + CW - 2, a.y, 1, CH - 1); g.fillRect(a.x, a.y + CH - 2, CW - 1, 1); }
      else if (a.kind === 'star') { g.fillStyle = (n + a.x) % 3 === 0 ? '#ffffff' : a.color; g.fillRect(a.x + 3, a.y, 1, 1); }
    }
  }

  function placeMarker(i) {
    current = i;
    const p = islanders[i];
    if (!p || !p.bed) { marker.hidden = true; return; }
    const { x, y } = bedXY(p.bed);
    marker.hidden = false;
    marker.style.left = `${(x - 1) * SCALE}px`;
    marker.style.top = `${(y - 1) * SCALE}px`;
    marker.style.width = `${(CW + 1) * SCALE}px`;
    marker.style.height = `${(CH + 1) * SCALE}px`;
  }
  function showInfo() {
    info.replaceChildren();
    const t = document.createElement('p');
    t.className = 'bed-info-text';
    const b = document.createElement('b');
    b.textContent = `${homeNow.toLocaleString('ja-JP')}人`;
    t.append(document.createTextNode('いま部屋にいるのは '), b, document.createTextNode('（明かりのついた部屋）。部屋をタップすると、なかが見られます'));
    info.append(t);
  }
  function scrollTo(i, smooth) {
    const p = islanders[i];
    if (!p || !p.bed) return;
    const { x } = bedXY(p.bed);
    const left = Math.max(0, x * SCALE - scroller.clientWidth / 2);
    scroller.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
  }
  // タップした寝床
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const lx = ((e.clientX - r.left) / r.width) * W, ly = ((e.clientY - r.top) / r.height) * H;
    const c = Math.floor((lx - (hallX + PAD)) / CW), row = Math.floor((ly - (TOP + 3)) / CH);
    if (c < 0 || row < 0 || row >= ROWS) return;
    const bed = c * ROWS + row + 1;
    if (bed > order.length) return;
    const i = order[bed - 1];
    placeMarker(i);
    onSelect?.(i);
  });

  return {
    scroller,
    info,
    // focus：光らせる島民の位置（-1 なら光らせない）
    render(list, ord, focus = -1, isHome = null) {
      islanders = list;
      order = ord;
      if (isHome) home = isHome;
      draw();
      showInfo();
      if (focus >= 0) { placeMarker(focus); requestAnimationFrame(() => scrollTo(focus, false)); }
      else { marker.hidden = true; current = -1; scroller.scrollLeft = 0; }
    },
    refresh(list, ord, isHome = null) {
      islanders = list;
      order = ord;
      if (isHome) home = isHome;
      draw();
      showInfo();
      if (current >= 0) placeMarker(current);
    },
    count: () => islanders.length,
    tick: (n) => tickLights(n),
  };
}
