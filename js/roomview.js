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

export function drawRoom(cv, { person, home, night, hour, friends = [], tick = 0 }) {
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
  rect(58, 55, 30, 2, C.rib2);
  rect(60, 57, 1, 3, C.rib);
  rect(85, 57, 1, 3, C.rib);
  rect(62, 48, 4, 7, C.bottle);
  rect(63, 46, 2, 2, C.bottle);
  rect(63, 45, 2, 1, '#8a5a34');
  rect(63, 50, 2, 3, C.paper);
  px(62, 49, '#ffffff');
  // 持ち物の小道具：部屋にいるときは、棚に置いてある（風船は天井へ）
  const hand = person.items?.hand;
  if (home && hand) {
    const ic = itemIcon('hand', hand.id, hand.v);
    if (hand.id === 'balloon') { g.drawImage(ic, 4, 26); rect(10, 41, 1, 3, C.rope); }
    else g.drawImage(ic, 68, 39);
  }
  // つり下げの灯り
  rect(66, 1, 1, 7, C.rope);
  rect(64, 8, 5, 6, C.rib);
  rect(65, 9, 3, 4, home || isNight(hour) ? C.lamp : '#e9d8a0');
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
  const pet = person.items?.pet;
  if (home && pet) {
    const a = petAtlas(pet.id, pet.v);
    g.drawImage(a, PET_FR.spA * PET_W, 0, PET_W, PET_H, 30, 51, PET_W, PET_H);
  }
  // 夜は部屋が暗い（灯りのまわりだけ明るい）
  if (isNight(hour)) {
    g.fillStyle = 'rgba(16,20,56,0.38)';
    g.fillRect(0, 0, RW, RH);
    const gl = g.createRadialGradient(66, 11, 1, 66, 11, 26);
    gl.addColorStop(0, 'rgba(255,214,120,0.55)');
    gl.addColorStop(1, 'rgba(255,214,120,0)');
    g.fillStyle = gl;
    g.fillRect(36, 0, 60, 40);
    rect(65, 9, 3, 4, C.lamp);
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
