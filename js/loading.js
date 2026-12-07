// ひらくまでの読み込み画面：島民が、島の準備をしている（名前は、前にひらいたときの島民から）。
// main.js より先に、小さいこのファイルだけで動く（three.js などの読み込みを待たない）。
import { islanderAtlas, FRAME_W, FRAME_H, FRAMES } from './pixelart.js';

const KEY = 'mujintou.loadnames.v2';

export function rememberNames(islanders) {
  try {
    // 島で見るのと同じ姿で描けるように、見た目が決まる項目（id・色・仕事・お店の品物・道具の時代）もいっしょに
    const named = (islanders || []).filter((p) => p && !p.anonymous && p.name && p.name !== '未設定' && p.name.length <= 12)
      .map((p) => ({ id: p.id, name: p.name, color: p.color, job: p.job, items: p.items || null, toolAge: p.toolAge || '' }));
    const pick = [];
    for (let k = 0; k < 40 && named.length; k++) pick.push(named.splice(Math.floor(Math.random() * named.length), 1)[0]);
    localStorage.setItem(KEY, JSON.stringify(pick));
  } catch { /* 保存できなくても困らない */ }
}

function loadNames() {
  try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter((p) => p && p.id && typeof p.name === 'string') : []; } catch { return []; }
}

// {a}・{b} は島民の名前（名前がないときは「島民」）
const LINES = [
  '{a}さんが、島をふくらませています',
  '{a}さんが、ヤシの木に水をやっています',
  '{a}さんと{b}さんが、桟橋を運んでいます',
  '{a}さんが、クジラを起こしています（なかなか起きない）',
  '{a}さんが、貝がらをみがいています',
  '{a}さんが、みんなの名札を書いています',
  '{a}さんが、波の数をかぞえています',
  '{a}さんが、焚き火に息をふきかけています',
  '{a}さんが、砂浜をならしています',
  '{a}さんと{b}さんが、灯台の電球をとりかえています',
  '{a}さんが、クジラの部屋のふとんを干しています',
  '{a}さんが、雲の位置をなおしています',
];
const SHIRTS = ['#e0525c', '#4a8fd6', '#5bb36a', '#f0b43c', '#9a6cd8', '#e8884a', '#3fb3b0'];
const HAIRS = ['#2b2230', '#6b4228', '#c98a3a', '#3a3440', '#8a4a2a', '#d8c08a'];
const SKINS = ['#f3cfa6', '#e0b48a', '#c08a60', '#f6dcc0'];

function start() {
  const box = document.getElementById('loading');
  if (!box || box.hidden || box.dataset.fun) return;
  box.dataset.fun = '1';
  const text = box.querySelector('.loading-text');
  const icon = box.querySelector('.loading-icon');
  const cv = document.createElement('canvas');
  cv.className = 'loading-scene';
  const S = 4; // 1ドット＝4ピクセル（名札の文字はなめらかに）
  cv.width = 80 * S; cv.height = 38 * S;
  cv.setAttribute('aria-hidden', 'true');
  box.classList.add('is-fun');
  if (icon) icon.replaceWith(cv); else box.prepend(cv);
  const g = cv.getContext('2d');
  const names = loadNames();
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const people = [0, 1, 2].map((k) => ({ x: 12 + k * 24, shirt: rnd(SHIRTS), hair: rnd(HAIRS), skin: rnd(SKINS), ph: k * 2, name: '', atlas: null }));
  const atlasOf = (p) => { try { return islanderAtlas(p); } catch { return null; } };
  let line = Math.floor(Math.random() * LINES.length);
  const say = () => {
    const A = names.length ? rnd(names) : null;
    let B = names.length > 1 ? rnd(names) : null;
    if (B === A) B = names.find((n) => n !== A) || null;
    const a = A ? A.name : '島民', b = B ? B.name : '島民';
    const s = LINES[line % LINES.length];
    text.textContent = names.length ? s.replace('{a}', a).replace('{b}', b) : s.replace('{a}さんと{b}さん', '島民たち').replace('{a}さん', '島民');
    // 名札：話題の人を真ん中に。となりは、いっしょの人か、ほかの島民
    const two = s.includes('{b}');
    const others = names.filter((n) => n !== A && n !== B);
    const who = names.length ? [two ? B : rnd(others.length ? others : names), A, rnd(others.length ? others : names)] : [null, null, null];
    // 名前がわかる島民は、島で見るのと同じ姿（islanderAtlas）。はじめての人は、かんたんな島民
    people.forEach((q, k) => { q.name = who[k]?.name || ''; q.atlas = who[k] ? atlasOf(who[k]) : null; q.shirt = rnd(SHIRTS); q.hair = rnd(HAIRS); q.skin = rnd(SKINS); });
    line += 1 + Math.floor(Math.random() * 3);
  };
  let tick = 0;
  const px = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x * S, y * S, w * S, h * S); };
  const draw = () => {
    g.clearRect(0, 0, cv.width, cv.height);
    px('#7cc6ee', 0, 30, 80, 8); // 海
    px('#f2dc9a', 4, 29, 72, 4); // 砂浜
    px('#ffffff', (tick * 2) % 90 - 8, 34, 4, 1); px('#ffffff', ((tick * 2) + 45) % 90 - 8, 36, 3, 1); // 波
    // ヤシの木
    px('#9a6a3a', 72, 18, 2, 11); px('#4caf50', 68, 16, 10, 2); px('#4caf50', 66, 18, 3, 1); px('#4caf50', 76, 18, 3, 1);
    // 遠くでクジラが潮をふく
    px('#3d5a80', 1, 31, 7, 2); if (tick % 8 < 4) { px('#bfe6ff', 3, 27 - (tick % 4), 1, 3); px('#bfe6ff', 2, 26 - (tick % 4), 3, 1); }
    g.font = `700 ${3 * S}px system-ui, sans-serif`;
    g.textAlign = 'center';
    for (const p of people) {
      const up = (tick + p.ph) % 4 < 2 ? 1 : 0; // ぴょこぴょこ
      let x = p.x, y = 16 - up;
      if (p.atlas) {
        // 島と同じ絵（18×24 のコマ）。待つ⇔よろこぶ を交互に
        const f = up ? FRAMES.cheer : FRAMES.idle, Z = 3, w = FRAME_W * Z, h = FRAME_H * Z;
        const cx = (x + 3) * S, bottom = 31 * S;
        g.imageSmoothingEnabled = false;
        g.drawImage(p.atlas, f * FRAME_W, 0, FRAME_W, FRAME_H, cx - w / 2, bottom - h, w, h);
        y = (bottom - h) / S + 2;
      } else {
      px(p.hair, x, y, 6, 2);
      px(p.skin, x, y + 2, 6, 3);
      px('#2b2230', x + 1, y + 3, 1, 1); px('#2b2230', x + 4, y + 3, 1, 1);
      px(p.shirt, x, y + 5, 6, 4);
      if (up) { px(p.skin, x - 1, y + 3, 1, 2); px(p.skin, x + 6, y + 3, 1, 2); } else { px(p.skin, x - 1, y + 5, 1, 2); px(p.skin, x + 6, y + 5, 1, 2); }
      px('#3a3a5a', x + 1, y + 9, 1, 3 + up); px('#3a3a5a', x + 4, y + 9, 1, 3 + up);
      }
      if (p.name) {
        // 名札（頭の上）
        const nm = p.name.length > 6 ? p.name.slice(0, 6) + '…' : p.name;
        const w = Math.min(g.measureText(nm).width + 2 * S, 23 * S), cx = (x + 3) * S, ty = (y - 6) * S;
        g.fillStyle = '#ffffff'; g.fillRect(cx - w / 2, ty, w, 4.4 * S);
        g.strokeStyle = '#2b2230'; g.lineWidth = 2; g.strokeRect(cx - w / 2, ty, w, 4.4 * S);
        g.fillStyle = '#2b2230'; g.fillText(nm, cx, ty + 3.4 * S, 21 * S);
      }
    }
  };
  say();
  draw();
  const timer = setInterval(() => {
    if (box.hidden || box.classList.contains('is-error')) { clearInterval(timer); return; }
    tick++;
    draw();
    if (tick % 6 === 0) say(); // 1.8秒ごとに、ちがう島民
  }, 300);
}

start();
