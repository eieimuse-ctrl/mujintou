// 島民の表示：ドット絵スプライト、足もとの影、吹き出し、頭上の名前ラベル（DOM）。
// 吹き出しはアイコン（会話・ハート・音符・いなずま）がスプライト、セリフ（文字）が名前ラベルの上の DOM。
// 名前ラベルとセリフは、カメラの距離に応じて出し分ける（zoom.js）。
// 漂流者（drift.js）も同じスプライトで、沖の海に腰から下を沈めて描く（名前ラベルの出し方と上限は島民と共通）。

import { BUILDING_TYPES } from './buildings.js';
import { whaleSurfaceAt, underWhale, WHALE_DAY } from './whale.js';
import { createAdventures } from './adventure.js';
import { addFarIsland, FAR_LANDING, FAR_CENTER } from './farisland.js';
import * as THREE from '../lib/three.module.js';
import { islanderAtlas, islanderLook, bubbleCanvas, FRAME_W, FRAME_H, FRAME_COUNT, FRAMES, BUBBLE_W, BUBBLE_H } from './pixelart.js';
import { handAtlas, lanternOffset, OVER_H, PHASES, petAtlas, PET_W, PET_H, PET_FR, PET_COUNT, PARROT_FEET, LANTERN } from './petart.js';
import { itemLabel } from './shop.js';
import { hashStr } from './rng.js';
import { MAX_LABELS } from './config.js';
import { nameLabelLook } from './zoom.js';
import { SEA_Y } from './terrain.js';
import { driftPose } from './drift.js';
import { beastPose, BEAST_BOXES } from './beast.js';
import { showAt } from './show.js';
import { SHEEP_BOXES, sheepPose } from './sheep.js';
// 海の向こうの島（13日目〜）：灯台（256, 90）から、日がのぼる方角（北東）へ約2200
export const FAR_ISLAND = { x: 1890, z: -1380 };

const SPRITE_H = 3.9; // スプライト1コマの高さ（ワールド単位）
const SPRITE_W = (SPRITE_H * FRAME_W) / FRAME_H;
const MIN_PX = 30; // 引いて見ても、これより小さくはしない（画面上の高さ）
const CROWD_PX = 13; // 選んでいない人は、引いたときこの高さ（px）まで小さくなる（全体表示で島民が島を覆わないように）
const WATERLINE = 0.4; // 漂流者のスプライトは、下からこの割合が水面の下
const DRIFT_VISIBLE = 1 - WATERLINE;

// 手に持つ松明（ドット絵：棒と火）
// ギター（弾き語り・ギター演奏の出し物で、舞台の人が抱える）。ななめに持つ
function guitarCanvas() {
  const rows = [
    '........kk',
    '.......kbk',
    '......kbk.',
    '..oo.kbk..',
    '.oOOokk...',
    'oOOkOo....',
    'oOkOOo....',
    'oOOOOo....',
    '.oOOo.....',
    '..oo......',
  ];
  const pal = { o: '#7a3f1c', O: '#d9893a', k: '#2a1d14', b: '#b98952' };
  const c = document.createElement('canvas');
  c.width = rows[0].length;
  c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}

// 洞窟の奥の光る目（11日目〜）
function eyesCanvas() {
  const rows = ['YY....YY', 'YY....YY'];
  const c = document.createElement('canvas');
  c.width = rows[0].length;
  c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'Y') { g.fillStyle = '#ffe14a'; g.fillRect(x, y, 1, 1); } }));
  return c;
}

// 洞窟の金（12日目〜、光る目の正体）と、奥の壁の絵（昔の住人の、海の向こうの島と舟）
function goldCanvas() {
  const rows = ['..kkk...', '.kYWYk..', 'kYYYYYk.', 'kYOYYYOk', '.kOOYOk.', '..kkkk..'];
  const pal = { k: '#5a3d0a', Y: '#ffd23a', W: '#fff7c0', O: '#d89a12' };
  const c = document.createElement('canvas'); c.width = 8; c.height = 6;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}
function muralCanvas() {
  const rows = [
    'pppppppppppppppppppppp', 'p....y...........y...p', 'p...yyy.........yyy..p', 'p....y....~~~....y...p', 'p.........~w~........p', 'p..k...k..~~~...k.k..p',
    'p.kkk.kkk......kk.kk.p', 'p..k...k.......k...k.p', 'p.k.k.k.k.....k.k.k.kp', 'p.~~~~~~~bbbbb~~~~~~.p', 'p.~~~~~~bbbbbbb~~~~~.p', 'p~~~~~~~~~~~~~~~~~~~~p', 'pppppppppppppppppppppp',
  ];
  const pal = { p: '#6b5a44', y: '#f2c230', k: '#e8e0cc', '~': '#5fb4dd', w: '#ffffff', b: '#c98a4a', '.': '#3d342a' };
  const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}

function torchCanvas() {
  const rows = [
    '..y..',
    '.yoy.',
    'yooOy',
    'yoOOy',
    '.oOo.',
    '..k..',
    '..b..',
    '..b..',
    '..b..',
    '..b..',
    '..b..',
  ];
  const pal = { y: '#ffd04a', o: '#ff8a1e', O: '#fff3b0', k: '#3a2a1c', b: '#7a4f2c' };
  const c = document.createElement('canvas');
  c.width = rows[0].length;
  c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}

// 焚き火の炎（ドット絵）
function flameCanvas() {
  const rows = ['...y....', '..yoy...', '.yoOoy..', 'yoOOOoy.', 'yoOOOoy.', '.ooOoo..', 'kbkbkbk.'];
  const pal = { y: '#ffd04a', o: '#ff8a1e', O: '#fff3b0', k: '#3a2a1c', b: '#7a4f2c' };
  const c = document.createElement('canvas');
  c.width = rows[0].length;
  c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}

// 光のにじみ（中心が明るい橙の円。加算で重ねる）
function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,200,110,1)');
  gr.addColorStop(0.3, 'rgba(255,150,50,0.5)');
  gr.addColorStop(1, 'rgba(255,120,30,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 「？」の吹き出し（白地・濃い枠のドット絵）
function questionCanvas() {
  const rows = [
    '..kkkkkkkk..',
    '.kwwwwwwwwk.',
    'kwwwkkkkwwwk',
    'kwwkkwwkkwwk',
    'kwwwwwwkkwwk',
    'kwwwwwkkwwwk',
    'kwwwwkkwwwwk',
    'kwwwwkkwwwwk',
    'kwwwwwwwwwwk',
    'kwwwwkkwwwwk',
    '.kwwwkkwwwk.',
    '..kkkwwkkk..',
    '....kwk.....',
    '.....k......',
  ];
  const c = document.createElement('canvas');
  c.width = rows[0].length;
  c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch === '.') return;
    g.fillStyle = ch === 'k' ? '#231d36' : '#ffffff';
    g.fillRect(x, y, 1, 1);
  }));
  return c;
}

// 白い光のにじみ（色は material.color でつける。ランタンの灯り）
function whiteGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.22, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function pixelTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// drifters: 漂流者（data.js の正規化済み）、drifts: その場所と揺れ方（drift.js の layoutDrifters。drifters と同じ並び）
export function createActors({ scene, islanders, sim, labelLayer, drifters = [], drifts = [], heightAt = null, torchPosts = [], torchEvery = 5, mysteries = [], beast = null, sheep = null, caves = [], caveOpened = false, farIsland = false, stages = [], day = 1, night = null, onFar = null, mainMap = null }) {
  let featured = null; // 鑑賞モード：舞台の出演者は名札を必ず出す
  let labelsOn = true; // 名札の表示（ボタンで消せる。消していても、選んだ人の名札は出す）
  const bubbleTex = {};
  for (const icon of ['talk', 'heart', 'note', 'bolt']) bubbleTex[icon] = pixelTexture(bubbleCanvas(icon));

  const shadowGeo = new THREE.CircleGeometry(0.85, 10);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#1b1630', transparent: true, opacity: 0.26, depthWrite: false });
  const ringGeo = new THREE.RingGeometry(1.25, 1.6, 20);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.95, depthWrite: false, fog: false }));
  ring.visible = false;
  ring.renderOrder = 4;
  scene.add(ring);

  const actors = islanders.map((person, i) => {
    const atlas = islanderAtlas(person);
    const tex = pixelTexture(atlas);
    tex.repeat.set(1 / FRAME_COUNT, 0.5);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, alphaTest: 0.5, transparent: false }));
    sprite.center.set(0.5, 1 / FRAME_H);
    sprite.scale.set(SPRITE_W, SPRITE_H, 1);
    sprite.renderOrder = 1;

    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.renderOrder = 3;

    const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex.talk, alphaTest: 0.5, transparent: false, depthTest: false }));
    bubble.center.set(0.35, 0);
    bubble.visible = false;
    bubble.renderOrder = 5;

    scene.add(shadow, sprite, bubble);

    const label = document.createElement('div');
    label.className = person.supporter ? 'label is-supporter' : 'label'; // 名札の飾り（見た目だけ）
    label.style.display = 'none';
    const name = document.createElement('span');
    name.textContent = person.displayName;
    label.appendChild(name);
    labelLayer.appendChild(label);

    return {
      person,
      index: i,
      atlas,
      tex,
      sprite,
      shadow,
      bubble,
      label,
      speech: null, // セリフの吹き出し（初めて話すときに作る）
      speechText: '',
      line: '',
      seed: hashStr(String(person.id)),
      short: islanderLook(person).short,
      pos: new THREE.Vector3(),
      y: null,
      facing: 1,
      scale: 1,
      screen: { x: 0, y: 0, r: 0, visible: false },
      look: { show: false, opacity: 0, size: 0 },
      labelShown: false,
      labelSize: 0,
      labelOpacity: -1,
    };
  });

  // ---- お店の品物（見た目だけ）：手に持つ物・小道具・ペット（shop.js / petart.js） ----------------
  // items は { hand, wear, pet }。undefined なら本人の持ち物（person.items）に戻す。試着（setTryOn）は自分の画面だけ
  const whiteGlow = whiteGlowTexture();
  function applyItems(a, items) {
    const p = items === undefined ? a.person : { ...a.person, items };
    const it = p.items || null;
    const wearKey = it?.wear ? `${it.wear.id}:${it.wear.v}` : '';
    if (wearKey !== (a.wearKey || '')) {
      a.atlas = islanderAtlas(p);
      a.tex.image = a.atlas;
      a.tex.needsUpdate = true;
      a.wearKey = wearKey;
    }
    const handKey = it?.hand ? `${it.hand.id}:${it.hand.v}` : '';
    if (handKey !== (a.handKey || '')) {
      if (a.over) { scene.remove(a.over.sp); a.over.tex.dispose(); a.over.sp.material.dispose(); a.over = null; }
      if (a.glow) { scene.remove(a.glow); a.glow.material.dispose(); a.glow = null; }
      if (it?.hand) {
        const tex = pixelTexture(handAtlas({ short: a.short }, it.hand));
        tex.repeat.set(1 / (FRAME_COUNT * PHASES), 0.5);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, alphaTest: 0.5, transparent: false }));
        sp.center.set(0.5, 1 / OVER_H);
        sp.renderOrder = 2;
        sp.visible = false;
        scene.add(sp);
        a.over = { sp, tex, id: it.hand.id, v: it.hand.v };
        if (it.hand.id === 'lantern') {
          const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: whiteGlow, color: (LANTERN[it.hand.v] || LANTERN.amber).glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
          g.renderOrder = 4;
          g.visible = false;
          scene.add(g);
          a.glow = g;
        }
      }
      a.handKey = handKey;
    }
    const petKey = it?.pet ? `${it.pet.id}:${it.pet.v}` : '';
    if (petKey !== (a.petKey || '')) {
      if (a.pet) { scene.remove(a.pet.sp, a.pet.sh); a.pet.tex.dispose(); a.pet.sp.material.dispose(); a.pet = null; }
      if (it?.pet) {
        const tex = pixelTexture(petAtlas(it.pet.id, it.pet.v));
        tex.repeat.set(1 / PET_COUNT, 0.5);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, alphaTest: 0.5, transparent: false }));
        sp.center.set(0.5, 1 / PET_H);
        sp.renderOrder = 1;
        sp.visible = false;
        const sh = new THREE.Mesh(shadowGeo, shadowMat);
        sh.renderOrder = 3;
        sh.visible = false;
        scene.add(sp, sh);
        a.pet = { sp, sh, tex, kind: it.pet.id, v: it.pet.v, label: itemLabel('pet', it.pet.id, it.pet.v), x: 0, z: 0, init: false, idle: 0, facing: 1, screen: { visible: false, x: 0, y: 0, r: 0 } };
      }
      a.petKey = petKey;
    }
  }
  for (const a of actors) if (a.person.items) applyItems(a, undefined);
  function hideItems(a) {
    if (a.over) a.over.sp.visible = false;
    if (a.glow) a.glow.visible = false;
    if (a.pet) { a.pet.sp.visible = a.pet.sh.visible = false; a.pet.screen.visible = false; }
  }

  // ---- 漂流者：沖の海にただよう（腰から下は水の中。まわりに白い波紋） ----------------
  const rippleGeo = new THREE.RingGeometry(1.15, 1.55, 20);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false });
  const castaways = drifters.map((person, j) => {
    const atlas = islanderAtlas({ id: person.id, color: person.color, job: '' });
    const tex = pixelTexture(atlas);
    tex.repeat.set(1 / FRAME_COUNT, 0.5);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, alphaTest: 0.5, transparent: false }));
    sprite.center.set(0.5, WATERLINE); // 水面の線をスプライトの基準点にする
    sprite.scale.set(SPRITE_W, SPRITE_H, 1);
    sprite.renderOrder = 1;
    const ripple = new THREE.Mesh(rippleGeo, rippleMat);
    ripple.renderOrder = 3;
    sprite.visible = ripple.visible = !!drifts[j];
    scene.add(sprite, ripple);

    const label = document.createElement('div');
    label.className = 'label is-drifter';
    label.style.display = 'none';
    const name = document.createElement('span');
    name.textContent = person.displayName;
    label.appendChild(name);
    labelLayer.appendChild(label);

    return {
      drifter: true,
      person,
      index: j,
      drift: drifts[j],
      pose: {},
      atlas,
      tex,
      sprite,
      ripple,
      label,
      seed: hashStr(String(person.id)),
      pos: new THREE.Vector3(),
      facing: 1,
      scale: 1,
      screen: { x: 0, y: 0, r: 0, visible: false },
      look: { show: false, opacity: 0, size: 0 },
      labelShown: false,
      labelSize: 0,
      labelOpacity: -1,
    };
  });
  const everyone = [...actors, ...castaways];
  const islSet = new Set(actors);

  // ---- 行方不明（data.js の missing）：森の奥に浮かぶ「？」と、そこへ続く足跡 ----
  let far = null; // 海の向こうの島（ensureFar で作る）
  const groundAt0 = (x, z) => (x > 1000 && far ? Math.max(0.45, far.floorAt(x, z)) : Math.max(0.45, (heightAt && heightAt(x, z)) || 0)); // 向こうの島では、その地面（遺跡の台の上は台の高さ）
  // 20日目〜：クジラの背中の上なら、背中の高さ
  const groundAt = (x, z) => { const g = groundAt0(x, z); if (!far || day < WHALE_DAY) return g; const w = whaleSurfaceAt(x, z); return w != null && w > g ? w : g; };
  // ステージの出番がある人は、その前後にお出かけしない
  const busyAt = (i, t) => { if (!stageB) return false; const sh = showAt(islanders, day, t); return !!sh && sh.members.includes(i); };
  const DEPTH_VIEW = 3.4; // 部屋にいる人を選んだとき、カメラが見る高さ（入口の少し上）
  const advs = createAdventures({ islanders, day, sim, mainMap, busyAt, showMembers: (t) => (stageB ? showAt(islanders, day, t)?.members || [] : []) });
  const qTex = pixelTexture(questionCanvas());
  const stepGeo = new THREE.CircleGeometry(0.42, 8);
  stepGeo.rotateX(-Math.PI / 2);
  const stepMat = new THREE.MeshBasicMaterial({ color: '#3a2a1c', transparent: true, opacity: 0.55, depthWrite: false });
  const missingMarks = [];
  for (const a of actors) {
    const m = a.person.missing;
    if (!m) continue;
    const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, alphaTest: 0.5, transparent: false, depthTest: false, fog: false }));
    q.center.set(0.5, 0);
    q.renderOrder = 6;
    const gy = groundAt(m.x, m.z);
    scene.add(q);
    // 足跡：森の入口から奥へ（左右交互）
    const sx = m.x + 46, sz = m.z + 8;
    const steps = [];
    for (let k = 0; k < 14; k++) {
      const u = k / 13;
      const x = sx + (m.x - sx) * u, z = sz + (m.z - sz) * u;
      const len = Math.hypot(m.x - sx, m.z - sz) || 1;
      const side = k % 2 ? 0.5 : -0.5;
      const fx = x + (-(m.z - sz) / len) * side, fz = z + ((m.x - sx) / len) * side;
      const st = new THREE.Mesh(stepGeo, stepMat);
      st.position.set(fx, groundAt(fx, fz) + 0.06, fz);
      st.scale.set(0.7, 1, 1.15);
      st.renderOrder = 3;
      scene.add(st);
      steps.push(st);
    }
    // 森の奥の焚き火（行方不明の人が焚いている火）：炎と、遠くからも見える光のにじみ
    const fx = m.x + 2.2, fz = m.z + 1.6, fy = groundAt(fx, fz);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: pixelTexture(flameCanvas()), alphaTest: 0.5, transparent: false, fog: false }));
    flame.center.set(0.5, 0);
    flame.position.set(fx, fy, fz);
    flame.renderOrder = 5;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }));
    glow.position.set(fx, fy + 1.4, fz);
    glow.renderOrder = 4;
    scene.add(flame, glow);
    missingMarks.push({ a, q, gy, m, flame, glow, fy });
  }

  // ---- 森の獣（state.beast）：畑のまわりをうろつき、近くの島民を追いかけまわす ----
  const FLEE_R = 14; // これより近い島民は、獣の前を逃げる
  let beastObj = null;
  if (beast) {
    // ボクセルのクマ：箱を組んだ立体。脚（leg）は歩くと上下する
    const g = new THREE.Group();
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const mats = new Map();
    const legs = [];
    for (const bx of BEAST_BOXES) {
      if (!mats.has(bx.c)) mats.set(bx.c, new THREE.MeshLambertMaterial({ color: bx.c }));
      const m = new THREE.Mesh(unit, mats.get(bx.c));
      m.position.set(...bx.p);
      m.scale.set(...bx.s);
      if (bx.leg != null) legs.push({ m, y: bx.p[1], leg: bx.leg });
      g.add(m);
    }
    const sh = new THREE.Mesh(shadowGeo, shadowMat);
    sh.renderOrder = 1;
    scene.add(g, sh);
    beastObj = { b: beast, g, sh, legs, now: null, screen: null };
  }

  // ---- 洞窟の奥の光る目：入口の暗がりで、ときどきまばたき。タップで説明 ----
  const eyesTex = pixelTexture(eyesCanvas());
  const goldTex = pixelTexture(goldCanvas());
  const muralTex = pixelTexture(muralCanvas());
  const caveEyes = caves.map((b) => {
    const r = ((b.rot || 0) * Math.PI) / 180;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: caveOpened ? goldTex : eyesTex, alphaTest: 0.5, transparent: false, fog: false }));
    sp.renderOrder = 3;
    scene.add(sp);
    let mural = null;
    if (caveOpened) {
      mural = new THREE.Sprite(new THREE.SpriteMaterial({ map: muralTex, alphaTest: 0.5, transparent: false, fog: false }));
      mural.renderOrder = 3;
      mural.position.set(b.x + Math.sin(r) * 3.3, (b.y || 0) + 2.15, b.z + Math.cos(r) * 3.3);
      mural.scale.set(2.6, 1.53, 1);
      scene.add(mural);
    }
    return { b, sp, mural, x: b.x + Math.sin(r) * 3.5, z: b.z + Math.cos(r) * 3.5, y: (b.y || 0) + 1.9, screen: null };
  });

  // ---- 海の向こうの島影（13日目〜）：灯台のむこう、日がのぼる方角の水平線に、うっすら ----
  let farSmoke = null; // 向こうの島ののろし（15日目〜）
  const farEnabled = !!farIsland && day >= 14;
  // 14日目〜：探検隊が上陸した、いまの島と同じつくりの大きな島（js/farisland.js）。
  // 作るのに時間がかかるので、島をひらいたあと（ensureFar）に作る。動画の録画（?freeze）はすぐ作る
  function ensureFar() {
    if (far || !farEnabled) return far;
    far = addFarIsland(scene, { skip: day >= WHALE_DAY ? (x, z) => underWhale(x, z, 4) : null });
    let farObs = [];
    if (onFar) try { farObs = onFar(far) || []; } catch (e) { console.warn(e); }
    {
      // 探検隊の野営地（テント・焚き火）のあたりにも立たない
      const th = Math.atan2(FAR_LANDING.dx, FAR_LANDING.dz), cx = 5.5, cz = 8.5;
      farObs.push({ x: FAR_LANDING.x + cx * Math.cos(th) + cz * Math.sin(th), z: FAR_LANDING.z - cx * Math.sin(th) + cz * Math.cos(th), r: 15 });
    }
    try { advs.setFar(far, farObs); } catch (e) { console.warn(e); }
    // 探検隊の野営地（小舟・テント・焚き火・だれかの足あと）。上陸した浜に
    const L = FAR_LANDING, c = new THREE.Group();
    c.name = 'farCamp';
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const sol = new Map();
    const mk = (x, y, z, w, h, d, col, basic) => {
      const key = col + (basic ? 'b' : '');
      if (!sol.has(key)) sol.set(key, basic ? new THREE.MeshBasicMaterial({ color: col }) : new THREE.MeshLambertMaterial({ color: col }));
      const bx = new THREE.Mesh(unit, sol.get(key)); bx.position.set(x, y, z); bx.scale.set(w, h, d); c.add(bx); return bx;
    };
    // 向き：+z が島の奥（北東）。x が浜に沿う方向
    for (const [x, z, col] of [[-7, 10, '#e9dfc6'], [6, 12, '#d9503f'], [18, 9, '#4a90d9']]) { mk(x, L.y + 1.2, z, 4.2, 2.4, 3.6, col); mk(x, L.y + 2.6, z, 2.6, 0.6, 3.7, col); } // テント
    mk(0, L.y + 0.3, 4, 2.2, 0.4, 2.2, '#5b5f68'); mk(0, L.y + 0.9, 4, 0.9, 1.1, 0.9, '#ff9a2e', true); mk(0, L.y + 1.6, 4, 0.5, 0.6, 0.5, '#ffe08a', true); // 焚き火
    for (let k = 0; k < 12; k++) mk(-14 - k * 2.4, L.y + 0.03, 6 + k * 1.6 + (k % 2) * 0.6, 0.35, 0.08, 0.6, '#6e5a3c'); // だれかの足あと（浜に沿って、ジャングルの方へ）
    c.position.set(L.x, 0, L.z);
    c.rotation.y = Math.atan2(L.dx, L.dz);
    scene.add(c);
    if (day < 15) { // 15日目に、探検隊は小舟で帰ってきた
      const bd = BUILDING_TYPES.boat();
      const bg = new THREE.Group();
      bg.name = 'farCamp';
      for (const b of bd.boxes) { if (!sol.has(b.c)) sol.set(b.c, new THREE.MeshLambertMaterial({ color: b.c })); const bx = new THREE.Mesh(unit, sol.get(b.c)); bx.position.set(...b.p); bx.scale.set(...b.s); bg.add(bx); }
      bg.position.set(L.x - L.dx * 16, 0.1, L.z - L.dz * 16);
      bg.rotation.y = Math.atan2(L.dx, L.dz);
      scene.add(bg);
    }
    if (day >= 15) {
      // だれもいないはずの向こうの島の、ジャングルの奥から上がる「のろし」（15日目〜）
      const sx = FAR_CENTER.x - 0.42 * 420, sz = FAR_CENTER.z - 0.2 * 420;
      const gy = Math.max(1, far.heightAt(sx, sz));
      const g = new THREE.Group();
      g.name = 'farSmoke';
      const puffs = [];
      // 16日目〜：熱気球から見ると、のろしは温泉の湯気だった（白い湯気と、岩に囲まれたお湯）
      const steam = day >= 16;
      for (let k = 0; k < 12; k++) {
        const m = new THREE.Mesh(unit, new THREE.MeshLambertMaterial({ color: steam ? (k % 2 ? '#f6f3ec' : '#e2ded6') : k % 2 ? '#b4aebd' : '#9a94a4', transparent: true, opacity: 0.9, depthWrite: false }));
        g.add(m);
        puffs.push(m);
      }
      const bx = (x, y, z, w, h, d, c, basic) => { const f = new THREE.Mesh(unit, basic ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c })); f.position.set(x, y, z); f.scale.set(w, h, d); g.add(f); };
      if (!steam) for (const [w, h, c] of [[2.2, 1.4, '#ff8a2a'], [1.2, 2.2, '#ffd27a']]) bx(0, gy + h / 2, 0, w, h, w, c, true);
      else {
        bx(0, gy - 0.6, 0, 10, 2.0, 7.6, '#6e6a73'); // 岩の湯船
        bx(0, gy + 0.45, 0, 7.6, 0.3, 5.2, '#62cfd8', true); bx(-1.4, gy + 0.62, 0.9, 2.6, 0.05, 1.3, '#bff3f3', true); // お湯
        for (const [x, z, w, d, h] of [[-4.6, -2.8, 1.8, 1.6, 1.4], [4.4, -3.0, 2.0, 1.4, 1.2], [-4.8, 2.6, 1.6, 1.8, 1.1], [4.6, 2.9, 1.8, 1.6, 1.5], [0.4, -3.9, 2.4, 1.0, 1.0], [-0.6, 3.9, 2.2, 1.0, 1.2]]) bx(x, gy + h / 2 + 0.1, z, w, h, d, '#8a8692'); // まわりの岩
      }
      g.position.set(sx, 0, sz);
      scene.add(g);
      farSmoke = { g, puffs, gy };
    }
    return far;
  }
  if (farEnabled && typeof location !== 'undefined' && /[?&]freeze\b/.test(location.search)) ensureFar();
  if (farEnabled) {
    // （はじまりの島から見える島影は、ensureFar で本物の島になる）
  } else if (farIsland) {
    // 13日目：灯台のむこう、水平線にうっすら見える島影
    const g = new THREE.Group();
    const m = (c) => new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: 0.8 });
    const unit = new THREE.BoxGeometry(1, 1, 1);
    for (const [x, y, z, w, h, d, c] of [
      [0, 3, 0, 1100, 8, 760, '#b9b08f'], [-40, 14, -20, 960, 22, 640, '#7f9e86'], [-120, 34, -60, 560, 36, 420, '#6f8f7c'],
      [180, 28, 80, 380, 30, 300, '#76957f'], [-200, 70, -110, 240, 70, 220, '#64817a'], [-230, 115, -130, 110, 50, 100, '#5b7672'],
      [260, 50, -160, 200, 34, 180, '#6c8a7b'],
    ]) {
      const bx = new THREE.Mesh(unit, m(c)); bx.position.set(x, y, z); bx.scale.set(w, h, d); g.add(bx);
    }
    g.position.set(FAR_ISLAND.x, 0, FAR_ISLAND.z);
    g.rotation.y = 0.5;
    scene.add(g);
  }

  // ---- もこもこのひつじ（ボクセル）：群れで草を食べる。タップで説明 ----
  const flock = [];
  if (sheep) {
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const mats = new Map();
    for (let k = 0; k < sheep.count; k++) {
      const g = new THREE.Group();
      const legs = [];
      for (const bx of SHEEP_BOXES) {
        if (!mats.has(bx.c)) mats.set(bx.c, new THREE.MeshLambertMaterial({ color: bx.c }));
        const m = new THREE.Mesh(unit, mats.get(bx.c));
        m.position.set(...bx.p);
        m.scale.set(...bx.s);
        if (bx.leg != null) legs.push({ m, y: bx.p[1], leg: bx.leg });
        g.add(m);
      }
      const sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.renderOrder = 1;
      scene.add(g, sh);
      flock.push({ k, g, sh, legs, screen: null });
    }
  }

  // ---- なぞの物（流れ着いた木箱など）：上に「？」を浮かべる。タップでその建物の詳細 ----
  const mysteryMarks = mysteries.map((b) => {
    const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, alphaTest: 0.5, transparent: false, depthTest: false, fog: false }));
    q.center.set(0.5, 0);
    q.renderOrder = 6;
    // 森の「？」と同じく、遠くからも分かるよう光のにじみを重ねる
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }));
    glow.renderOrder = 4;
    scene.add(q, glow);
    return { b, q, glow, top: (b.y || 0) + (b.height || 5), screen: null };
  });


  // ---- 火の番：森の道の見張り場所（torchPosts）ごとに、島民が1人、松明を手に持って立つ ----
  // 見張り場所 p は火の番の番号 p*torchEvery+1 〜 (p+1)*torchEvery の人たちが受け持ち、1時間ごとに交代する
  const torchTex = pixelTexture(torchCanvas());
  const torchSprites = new Map();
  const guitarTex = pixelTexture(guitarCanvas());
  const guitarSprites = new Map();
  const HOUR = 3600000;
  function dutyOf(i, tMs) {
    const p = actors[i]?.person;
    if (!p || !p.torchNo || p.missing || p.today || !torchPosts.length) return null;
    const post = Math.floor((p.torchNo - 1) / torchEvery);
    if (post >= torchPosts.length) return null;
    const members = actors.filter((a) => a.person.torchNo && Math.floor((a.person.torchNo - 1) / torchEvery) === post && !a.person.missing && !a.person.today);
    if (!members.length) return null;
    const on = members[Math.floor(tMs / HOUR) % members.length];
    if (on.index !== i) return null;
    return { post: torchPosts[post], from: post * torchEvery + 1, to: post * torchEvery + torchEvery };
  }
  const dutyCache = { t: -1, map: new Map() };
  function dutyNow(i, tMs) {
    const slot = Math.floor(tMs / HOUR);
    if (dutyCache.t !== slot) {
      dutyCache.t = slot;
      dutyCache.map.clear();
      for (const a of actors) { const d = dutyOf(a.index, tMs); if (d) dutyCache.map.set(a.index, d); }
    }
    return dutyCache.map.get(i) || null;
  }
  const dutyState = {};
  function dutyPose(d) {
    dutyState.x = d.post.x;
    dutyState.z = d.post.z;
    dutyState.y = groundAt(d.post.x, d.post.z);
    dutyState.dx = -128 - d.post.x; // 森の奥（光の場所）の方を向く
    dutyState.dz = -34 - d.post.z;
    dutyState.anim = 'idle';
    dutyState.frame = null;
    dutyState.bubble = null;
    dutyState.line = '';
    return dutyState;
  }

  // きょうの行動：その場所でその動きを続ける（ときどき向きを変える程度）
  const todayState = {};
  // きょうの行動：roam があれば、その場所のまわりを自由に歩く（立ち止まって行動 → 次の場所へ歩く、をくり返す）
  const h01 = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  function roamAt(a, td, tMs) {
    const SEG = 9, WALK = 3.5, t = tMs / 1000 + (a.seed % 97) * 0.83, k = Math.floor(t / SEG), u = t - k * SEG;
    const pt = (n) => { const r = td.roam * Math.sqrt(h01(a.seed * 7.1 + n * 3.7)), th = h01(a.seed * 3.3 + n * 5.9) * Math.PI * 2; return [td.x + Math.cos(th) * r, td.z + Math.sin(th) * r]; };
    const [x0, z0] = pt(k), [x1, z1] = pt(k + 1);
    if (u < SEG - WALK) return { x: x0, z: z0, dx: x1 - x0, dz: z1 - z0, walk: false };
    const f = (u - (SEG - WALK)) / WALK;
    return { x: x0 + (x1 - x0) * f, z: z0 + (z1 - z0) * f, dx: x1 - x0, dz: z1 - z0, walk: true };
  }
  function todayPose(a, td, tMs = 0) {
    const r = td.roam > 0 ? roamAt(a, td, tMs) : null;
    todayState.x = r ? r.x : td.x;
    todayState.z = r ? r.z : td.z;
    todayState.y = td.up != null ? td.up : groundAt(todayState.x, todayState.z);
    todayState.dx = r ? r.dx : td.dx;
    todayState.dz = r ? r.dz : td.dz;
    todayState.anim = r && r.walk ? 'walk' : td.anim;
    todayState.frame = null;
    todayState.bubble = null;
    todayState.line = '';
    return todayState;
  }

  // ステージの出し物：いまの出演者を舞台の上に（15分ごとに代わる。show.js）
  const stageB = stages.find((b) => b.stageSpots) || null;
  let showCache = null;
  const stagePos = {};
  function showPose(a, k, tMs) {
    const sp = stageB.stageSpots[k % stageB.stageSpots.length];
    const act = showCache.act;
    const t = tMs / 1000;
    stagePos.x = sp.x; stagePos.z = sp.z; stagePos.y = sp.y;
    // 体のゆれ：ダンスは左右へ少し動く
    if (act === 'dance') { stagePos.x += Math.sin(t * 3 + k) * 0.5; }
    stagePos.dx = sp.f.x - sp.x; stagePos.dz = sp.f.z - sp.z;
    stagePos.anim = act === 'dance' ? 'cheer' : act === 'cook' ? 'work' : 'talk';
    stagePos.frame = null;
    stagePos.bubble = act === 'sing' ? 'note' : act === 'talk' ? 'talk' : null;
    stagePos.line = '';
    stagePos.guitar = act === 'sing' && /ギター|弾き語り/.test(showCache.label || '') && k === 0; // 主役がギターを抱える
    return stagePos;
  }

  const right = new THREE.Vector3();
  const v = new THREE.Vector3();
  const order = [];
  const toCam = new THREE.Vector3();

  // ペットが立つ地面（向こうの島の上なら、その島の高さ。飼い主と大きくちがうときは飼い主の高さ）
  function petGround(x, z, ownerY) {
    const gy = far && Math.abs(x - FAR_CENTER.x) < 420 && Math.abs(z - FAR_CENTER.z) < 420 ? Math.max(0.45, far.floorAt(x, z), (day >= WHALE_DAY && whaleSurfaceAt(x, z)) || 0) : groundAt(x, z);
    return Math.abs(gy - ownerY) < 3 ? gy : ownerY;
  }

  // 手に持つ物（上乗せスプライト）とランタンの灯り、ペット
  function updateItems(a, s, frame, k, busyHands, t, dt, camera, viewport, pxPerUnit) {
    const pxW = (SPRITE_H / FRAME_H) * k; // 1ドットの大きさ（ワールド）
    const visible = a.sprite.visible && a.y > -50;
    toCam.subVectors(camera.position, a.sprite.position).normalize();
    if (a.over) {
      const show = visible && s.anim !== 'sleep' && !busyHands;
      a.over.sp.visible = show;
      if (show) {
        const walking = s.anim === 'walk' || s.anim === 'run';
        const ph = a.over.id === 'pinwheel' ? Math.floor(t * (walking ? 16 : 6)) % PHASES : a.over.id === 'balloon' ? Math.floor(t * 2.2 + (a.seed % 5)) % PHASES : 0;
        a.over.tex.offset.set((frame * PHASES + ph) / (FRAME_COUNT * PHASES), a.facing > 0 ? 0.5 : 0);
        a.over.sp.position.copy(a.sprite.position).addScaledVector(toCam, 0.12 * k);
        a.over.sp.scale.set(SPRITE_W * k, (SPRITE_H * k * OVER_H) / FRAME_H, 1);
      }
      if (a.glow) {
        const nl = night ? night() : 0;
        const off = show && nl > 0.04 ? lanternOffset(frame, a.short) : null;
        a.glow.visible = !!off;
        if (off) {
          const G = 5.4 * k * (1 + 0.07 * Math.sin(t * 11 + a.seed) + 0.04 * Math.sin(t * 23));
          a.glow.position.copy(a.sprite.position).addScaledVector(toCam, 0.3 * k);
          a.glow.center.set(0.5 - (off.x * a.facing * pxW) / G, 0.5 - (off.y * pxW) / G);
          a.glow.scale.set(G, G, 1);
          a.glow.material.opacity = Math.min(1, nl * 0.95) * Math.min(1, 2.4 / k); // 引いたときは控えめに（島じゅうが光の玉にならないように）
        }
      }
    }
    if (a.pet) updatePet(a, a.pet, s, frame, k, pxW, visible, t, dt, camera, viewport, pxPerUnit);
  }

  function updatePet(a, P, s, frame, k, pxW, visible, t, dt, camera, viewport, pxPerUnit) {
    P.sp.visible = visible;
    P.sh.visible = visible && P.kind !== 'parrot';
    P.screen.visible = false;
    if (!visible) return;
    const ph = t + (a.seed % 1000) / 300;
    if (P.kind === 'parrot') {
      // 肩にとまる。ときどき頭の上をひとまわり飛ぶ
      const cyc = 16 + (a.seed % 9);
      const tc = (t + (a.seed % 13)) % cyc;
      let f;
      if (tc < 2.8 && s.anim !== 'sleep') {
        const th = (tc / 2.8) * Math.PI * 2 + (a.seed % 6);
        const r = 1.8 * k;
        const sd = -Math.sin(th) * right.x + Math.cos(th) * right.z;
        P.facing = sd > 0 ? 1 : -1;
        f = Math.floor(t * 12) % 2 ? PET_FR.spA : PET_FR.spB;
        P.sp.center.set(0.5, 0.5);
        P.sp.position.set(s.x + Math.cos(th) * r, a.y + (SPRITE_H * 0.95 + 0.35 * Math.sin(th * 2)) * k, s.z + Math.sin(th) * r);
      } else {
        P.facing = a.facing;
        const flap = (s.anim === 'cheer' && Math.floor(ph * 6) % 2 === 0) || ph % 5 < 0.35;
        f = flap ? (Math.floor(t * 12) % 2 ? PET_FR.spA : PET_FR.spB) : PET_FR.idle;
        const oy = 12 - (a.short ? 1 : 0) - (frame === FRAMES.sit ? 3 : 0); // 肩の高さ（ドット）
        const ox = -2.5 * a.facing; // 背中がわの肩
        P.sp.center.set(0.5 - ox / PET_W, (PET_H - PARROT_FEET) / PET_H - oy / PET_H);
        P.sp.position.copy(a.sprite.position).addScaledVector(toCam, 0.25 * k);
      }
      P.sp.scale.set(PET_W * pxW, PET_H * pxW, 1);
      P.tex.offset.set(f / PET_COUNT, P.facing > 0 ? 0.5 : 0);
      return;
    }
    // 地面を歩くペット：飼い主の少しうしろ、横にずれた所へついていく
    const L = Math.hypot(s.dx, s.dz) || 1, fx = s.dx / L, fz = s.dz / L;
    const side = a.seed % 2 ? 1 : -1;
    const tx = s.x - fx * 2.0 * k - fz * 1.2 * k * side;
    const tz = s.z - fz * 2.0 * k + fx * 1.2 * k * side;
    let ex = tx - P.x, ez = tz - P.z, d = Math.hypot(ex, ez);
    if (!P.init || d > 30 * k) { P.x = tx; P.z = tz; P.init = true; ex = ez = d = 0; }
    const moving = d > 0.45 * k;
    if (moving) {
      const step = Math.min(d, Math.max(6 * k, d * 3.2) * dt * (P.kind === 'turtle' ? 0.55 : 1)); // 子ガメは、のんびり
      P.x += (ex / d) * step;
      P.z += (ez / d) * step;
      P.idle = 0;
    } else P.idle += dt;
    const dirx = moving ? ex : s.x - P.x, dirz = moving ? ez : s.z - P.z;
    const sd = dirx * right.x + dirz * right.z;
    if (Math.abs(sd) > 0.05 * Math.hypot(dirx, dirz)) P.facing = sd > 0 ? 1 : -1;
    let f = PET_FR.idle, lift = 0;
    if (moving) {
      f = Math.floor(ph * (P.kind === 'crab' ? 12 : P.kind === 'turtle' ? 4 : 9)) % 2 ? PET_FR.walkA : PET_FR.walkB;
      if (P.kind === 'chick') lift = Math.abs(Math.sin(ph * 11)) * 0.35; // ぴょこぴょこ
    }
    else if (P.kind === 'cat') {
      if (s.anim === 'sleep' || P.idle > 9) f = PET_FR.spA;
      else if (P.idle > 1.6) f = P.idle % 7 > 5.8 ? PET_FR.spB : PET_FR.sit;
    } else if (P.kind === 'dog') {
      if (s.anim === 'cheer' || s.anim === 'shock') { f = PET_FR.walkA; lift = Math.abs(Math.sin(ph * 7)) * 0.8; }
      else if (P.idle > 6 && P.idle % 14 > 8) f = PET_FR.sit;
      else f = Math.floor(ph * 7) % 2 ? PET_FR.spA : PET_FR.spB; // しっぽをふる
    } else if (P.kind === 'goat') {
      const c = ph % 4.2;
      if (c < 0.5) { f = PET_FR.spA; lift = Math.sin((c / 0.5) * Math.PI) * 1.2; }
      else if (ph % 9 > 6) f = PET_FR.spB; // 草を食べる
    } else if (P.kind === 'crab') {
      f = ph % 11 > 9 ? PET_FR.spB : Math.floor(ph * 2) % 2 ? PET_FR.spA : PET_FR.idle;
    } else if (P.kind === 'chick') {
      if (s.anim === 'sleep' || P.idle > 12) f = PET_FR.sit;
      else if (s.anim === 'cheer') f = Math.floor(ph * 10) % 2 ? PET_FR.spB : PET_FR.idle; // ぱたぱた
      else f = ph % 3 < 1.2 ? (Math.floor(ph * 6) % 2 ? PET_FR.spA : PET_FR.idle) : PET_FR.idle; // 地面をつつく
    } else if (P.kind === 'turtle') {
      f = ph % 13 > 10 ? PET_FR.spB : ph % 6 < 1.4 ? PET_FR.spA : PET_FR.idle; // 首をのばす・甲らにかくれる
    }
    const y = petGround(P.x, P.z, a.y);
    P.sp.center.set(0.5, 1 / PET_H);
    P.sp.position.set(P.x, y + lift * k, P.z);
    P.sp.scale.set(PET_W * pxW, PET_H * pxW, 1);
    P.tex.offset.set(f / PET_COUNT, P.facing > 0 ? 0.5 : 0);
    P.sh.position.set(P.x, y + 0.06, P.z);
    P.sh.scale.setScalar(0.6 * k);
    v.set(P.x, y + PET_H * pxW * 0.45, P.z).project(camera);
    P.screen.visible = v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    P.screen.x = (v.x * 0.5 + 0.5) * viewport.w;
    P.screen.y = (-v.y * 0.5 + 0.5) * viewport.h;
    P.screen.r = Math.max(14, PET_H * pxW * pxPerUnit * 0.6);
  }

  // viewport: { w, h }（CSSピクセル）、zoomDist: カメラから注視点までの距離（ラベルの段階表示に使う）
  // selected: 選択中の島民の番号、selectedDrifter: 選択中の漂流者の番号（どちらも無ければ -1）
  function update(tMs, dt, camera, viewport, selected, zoomDist, selectedDrifter = -1) {
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    const pxPerUnitAt1 = viewport.h / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const t = tMs / 1000;
    for (const a of actors) a.selected = a.index === selected;
    for (const a of castaways) a.selected = a.index === selectedDrifter;

    // 動画の録画用：globalThis.__stagePose(i, tMs) があれば、その演技（台本）で動かす。null を返した人はふだんの暮らし。
    const stagePose = typeof globalThis.__stagePose === 'function' ? globalThis.__stagePose : null;
    const stageDrift = typeof globalThis.__stageDrift === 'function' ? globalThis.__stageDrift : null;
    if (stageB && !stagePose && (!showCache || tMs >= showCache.end || tMs < showCache.start)) showCache = showAt(islanders, day, tMs);
    // 獣の位置（台本で録画中は出さない。動画では小道具として描く）
    let bz = beastObj && !stagePose ? beastPose(beastObj.b, tMs) : null;
    // 歌の時間は、仲良しのクマが客席の横で聴いている（歌が好き。島の謎の5枚目）
    if (bz && beastObj.b.friendly && stageB && showCache && showCache.act === 'sing' && !showCache.request) {
      const r = ((stageB.rot || 0) * Math.PI) / 180, fx = Math.sin(r), fz = Math.cos(r);
      const x = stageB.x + fx * 7 + fz * 3.2, z = stageB.z + fz * 7 - fx * 3.2;
      bz = { x, z, dx: stageB.x - x, dz: stageB.z - z, still: true, listening: true };
    }
    if (beastObj) beastObj.now = bz;
    for (const a of actors) {
      if (a.person.missing && !stagePose) {
        // 姿は消して、選んだときのカメラは森の奥の「？」へ
        const m = a.person.missing;
        a.sprite.visible = a.shadow.visible = a.bubble.visible = false;
        hideItems(a);
        a.pos.set(m.x, groundAt(m.x, m.z) + 9, m.z); // カメラは「？」の少し下を見る
        a.screen.visible = false;
        a.line = '';
        continue;
      }
      a.sprite.visible = a.shadow.visible = true;
      const onStage = !stagePose && stageB && showCache ? showCache.members.indexOf(a.index) : -1;
      const td = !stagePose && onStage < 0 && a.person.today;
      const adv = !stagePose && !td && onStage < 0 && advs.at(a.index, tMs);
      if (adv && adv.hidden) {
        // クジラの中の自分の部屋にいる：島には姿・影・持ち物・ペット・名札を出さない（選んだときのカメラは入口を見る）
        a.sprite.visible = a.shadow.visible = a.bubble.visible = false;
        hideItems(a);
        const ts0 = torchSprites.get(a.index), gs0 = guitarSprites.get(a.index);
        if (ts0) ts0.visible = false;
        if (gs0) gs0.visible = false;
        a.pos.set(adv.x, adv.up + DEPTH_VIEW, adv.z);
        a.y = null;
        a.screen.visible = false;
        a.line = '';
        continue;
      }
      const duty = !stagePose && !td && !adv && dutyNow(a.index, tMs);
      let s = (stagePose && stagePose(a.index, tMs)) || (onStage >= 0 ? showPose(a, onStage, tMs) : td ? todayPose(a, td, tMs) : adv ? todayPose(a, adv, tMs) : duty ? dutyPose(duty) : sim.stateAt(a.index, tMs));
      if (bz && s && !beastObj.b.friendly) {
        // 獣に近づかれた人は、獣から離れる向きへ逃げる。離れたら、ふだんの暮らしに戻る（近いほど強く押しやられる）
        const ex = s.x - bz.x, ez = s.z - bz.z, d = Math.hypot(ex, ez);
        if (d < FLEE_R) {
          const ux = d > 0.01 ? ex / d : 1, uz = d > 0.01 ? ez / d : 0;
          const lat = ((a.seed % 7) - 3) * 0.12; // 人ごとに少し斜めへ
          const fx = ux * Math.cos(lat) - uz * Math.sin(lat), fz = ux * Math.sin(lat) + uz * Math.cos(lat);
          const w = Math.min(1, (FLEE_R - d) / (FLEE_R * 0.5));
          const tx = bz.x + fx * (FLEE_R + 4), tz = bz.z + fz * (FLEE_R + 4);
          const p = { x: s.x + (tx - s.x) * w, z: s.z + (tz - s.z) * w };
          s = { ...s, x: p.x, z: p.z, y: groundAt(p.x, p.z), dx: fx, dz: fz, anim: w > 0.15 ? 'run' : 'shock', bubble: null };
        }
      }
      // 手に持つ松明（火の番のとき、または台本で torch: true のとき）
      const holdTorch = !!duty || !!(s && s.torch);
      let ts = torchSprites.get(a.index);
      if (holdTorch && !ts) {
        ts = new THREE.Sprite(new THREE.SpriteMaterial({ map: torchTex, alphaTest: 0.5, transparent: false, fog: false }));
        ts.center.set(0.5, 0);
        ts.renderOrder = 2;
        scene.add(ts);
        torchSprites.set(a.index, ts);
      }
      if (ts) ts.visible = holdTorch;
      const holdGuitar = !!(s && s.guitar);
      let gs = guitarSprites.get(a.index);
      if (holdGuitar && !gs) {
        gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: guitarTex, alphaTest: 0.5, transparent: false, fog: false }));
        gs.center.set(0.5, 0.5);
        gs.renderOrder = 3;
        scene.add(gs);
        guitarSprites.set(a.index, gs);
      }
      if (gs) gs.visible = holdGuitar;

      // 高さは段差でカクッとしないよう、少しなめらかに追いかける
      if (a.y === null || Math.abs(a.y - s.y) > 3) a.y = s.y;
      else a.y += (s.y - a.y) * Math.min(1, dt * 14);

      // 画面上の左右どちらを向くか
      const side = s.dx * right.x + s.dz * right.z;
      if (Math.abs(side) > 0.05 * Math.hypot(s.dx, s.dz)) a.facing = side > 0 ? 1 : -1;

      // コマ選び
      let frame = FRAMES.idle;
      let hop = 0;
      const ph = t + (a.seed % 1000) / 500;
      if (s.anim === 'walk') {
        frame = [FRAMES.walkA, FRAMES.idle, FRAMES.walkB, FRAMES.idle][Math.floor(ph * 7) % 4];
        hop = Math.floor(ph * 7) % 2 === 0 ? 0.12 : 0;
      } else if (s.anim === 'work') {
        frame = Math.floor(ph * 2.4) % 2 ? FRAMES.workB : FRAMES.workA;
      } else if (s.anim === 'cheer') {
        const c = Math.floor(ph * 2.6) % 3;
        frame = c === 0 ? FRAMES.cheer : FRAMES.idle;
        hop = c === 0 ? 0.3 : 0;
      } else if (s.anim === 'talk') {
        hop = s.bubble && Math.floor(ph * 4) % 2 ? 0.14 : 0;
      } else if (s.anim === 'sleep') {
        frame = FRAMES.idle;
      } else if (s.anim === 'sit') {
        frame = FRAMES.sit;
      } else if (s.anim === 'shock') {
        frame = FRAMES.shock;
        hop = Math.floor(ph * 6) % 2 ? 0.18 : 0;
      } else if (s.anim === 'eat') {
        frame = Math.floor(ph * 2) % 2 ? FRAMES.eat : FRAMES.idle;
      } else if (s.anim === 'run') {
        frame = [FRAMES.walkA, FRAMES.walkB][Math.floor(ph * 12) % 2];
        hop = Math.floor(ph * 12) % 2 ? 0.2 : 0;
      }
      if (s.frame != null && FRAMES[s.frame] != null) frame = FRAMES[s.frame];
      a.tex.offset.set(frame / FRAME_COUNT, a.facing > 0 ? 0.5 : 0);
      // 寝ている：横にたおす（足もとを軸に90度）
      a.sprite.material.rotation = s.anim === 'sleep' ? (a.facing > 0 ? Math.PI / 2 : -Math.PI / 2) : 0;

      a.pos.set(s.x, a.y, s.z);
      const dist = camera.position.distanceTo(a.pos);
      const pxPerUnit = pxPerUnitAt1 / Math.max(1, dist);
      const minPx = a.index === selected ? MIN_PX + 8 : MIN_PX;
      const k = Math.max(1, (a.index === selected ? minPx : CROWD_PX) / (SPRITE_H * pxPerUnit));
      a.scale = k;

      a.sprite.position.set(s.x, a.y + hop * k, s.z);
      a.sprite.scale.set(SPRITE_W * k, SPRITE_H * k, 1);
      a.shadow.position.set(s.x, a.y + 0.07, s.z);
      a.shadow.scale.setScalar(k);
      if (gs && gs.visible) {
        // 胸の前に抱える。向きに合わせて左右反転、かき鳴らす小さなゆれ
        const side = a.facing > 0 ? 1 : -1;
        gs.position.set(s.x + right.x * side * 0.1 * k, a.y + 1.0 * k + Math.abs(Math.sin(t * 9)) * 0.04 * k, s.z + right.z * side * 0.1 * k);
        gs.scale.set(1.7 * k * side, 1.7 * k, 1);
      }
      if (ts && ts.visible) {
        const side = a.facing > 0 ? 1 : -1;
        ts.position.set(s.x + right.x * side * 0.62 * k, a.y + 1.15 * k, s.z + right.z * side * 0.62 * k);
        const fl = 1 + 0.08 * Math.sin(t * 13 + a.seed);
        ts.scale.set(0.55 * k, 1.9 * k * fl, 1);
      }
      if (a.over || a.pet) updateItems(a, s, frame, k, holdTorch || holdGuitar, t, dt, camera, viewport, pxPerUnit);
      if (adv && adv.sink > 0) {
        // 部屋の入口の穴へおりている（出てきている）：ペットは先に中へ。影と名札は、体がしずむと消える
        if (a.pet) { a.pet.sp.visible = a.pet.sh.visible = false; a.pet.screen.visible = false; }
        if (adv.sink > 0.15) a.shadow.visible = false;
      }

      // セリフ（'line'）は DOM の吹き出しで、名前ラベルの上に出す。それ以外はアイコンのスプライト。
      const quiet = featured && featured.size && !featured.has(a.index); // 鑑賞中は客席の吹き出しを消す
      const iconBubble = s.bubble && s.bubble !== 'line' && !quiet;
      a.line = s.bubble === 'line' && !quiet ? s.line : '';
      if (iconBubble) {
        a.bubble.visible = true;
        a.bubble.material.map = bubbleTex[s.bubble] || bubbleTex.talk;
        const bh = 2.3 * k;
        a.bubble.scale.set((bh * BUBBLE_W) / BUBBLE_H, bh, 1);
        a.bubble.position.set(s.x, a.y + (SPRITE_H + 0.2) * k, s.z);
      } else {
        a.bubble.visible = false;
      }

      // 画面座標（タップ判定とラベル用）
      v.set(s.x, a.y + SPRITE_H * k * 0.5, s.z).project(camera);
      const onScreen = v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
      a.screen.visible = onScreen && !(adv && adv.sink > 0.55);
      a.screen.x = (v.x * 0.5 + 0.5) * viewport.w;
      a.screen.y = (-v.y * 0.5 + 0.5) * viewport.h;
      a.screen.r = Math.max(20, SPRITE_H * k * pxPerUnit * 0.6);
      a.screen.dist = dist;
      a.screen.top = a.screen.y - SPRITE_H * k * pxPerUnit * (iconBubble ? 1.15 : 0.56);
    }

    // 漂流者：位置と揺れは drift.js（データ × 時刻の純関数）。ときどき島に向かって手をふる
    for (const a of castaways) {
      if (!a.drift && !stageDrift) continue;
      const staged = stageDrift && stageDrift(a.index, tMs, a.drift);
      if (!staged && !a.drift) continue;
      const s = staged || driftPose(a.drift, tMs, a.pose);
      if (staged) a.sprite.visible = a.ripple.visible = !s.hide;
      const side = s.dx * right.x + s.dz * right.z;
      if (Math.abs(side) > 0.05 * Math.hypot(s.dx, s.dz)) a.facing = side > 0 ? 1 : -1;
      const frame = s.wave && Math.floor((t + (a.seed % 1000) / 500) * 2.6) % 2 === 0 ? FRAMES.cheer : FRAMES.idle;
      a.tex.offset.set(frame / FRAME_COUNT, a.facing > 0 ? 0.5 : 0);

      a.pos.set(s.x, s.y, s.z);
      const dist = camera.position.distanceTo(a.pos);
      const pxPerUnit = pxPerUnitAt1 / Math.max(1, dist);
      const minPx = a.selected ? MIN_PX + 8 : MIN_PX;
      // 引いたときの大きさは島民とほぼ同じ（下が水に沈むぶん、少しだけ大きめ）
      const k = Math.max(1, (a.selected ? minPx : CROWD_PX * 1.1) / (SPRITE_H * 0.8 * pxPerUnit));
      a.scale = k;
      // 波の上下は、引いて大きく描いているときも見えるように大きさに合わせる（島民の跳ねと同じ扱い）
      const waterline = SEA_Y + (s.y - SEA_Y) * k;
      a.sprite.position.set(s.x, waterline, s.z);
      a.sprite.scale.set(SPRITE_W * k, SPRITE_H * k, 1);
      a.ripple.position.set(s.x, SEA_Y + 0.04, s.z);
      a.ripple.scale.setScalar(k * (1 + 0.08 * Math.sin(t * (a.drift?.bobSpeed ?? 1.3) + (a.drift?.bobPhase ?? a.seed % 7))));

      const above = SPRITE_H * k * DRIFT_VISIBLE; // 水の上に出ている高さ
      v.set(s.x, waterline + above * 0.5, s.z).project(camera);
      a.screen.visible = v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
      a.screen.x = (v.x * 0.5 + 0.5) * viewport.w;
      a.screen.y = (-v.y * 0.5 + 0.5) * viewport.h;
      a.screen.r = Math.max(20, above * pxPerUnit * 0.6);
      a.screen.dist = dist;
      a.screen.top = a.screen.y - above * pxPerUnit * 0.56;
    }

    if (beastObj) {
      const B = beastObj;
      B.g.visible = B.sh.visible = !!bz;
      if (bz) {
        const y = groundAt(bz.x, bz.z);
        v.set(bz.x, y, bz.z);
        const dist = camera.position.distanceTo(v);
        // 引いたときは島民と同じく少し大きく描く（島民の約1.3倍の高さを保つ）
        const k = Math.max(1, (CROWD_PX * 1.3) / (4.1 * (pxPerUnitAt1 / Math.max(1, dist))));
        const step = bz.still ? 0 : Math.floor(t * 8) % 2;
        B.g.position.set(bz.x, y - 0.05 + step * 0.12 * k, bz.z);
        B.g.rotation.y = Math.atan2(-bz.dz, bz.dx); // 頭（+x）を進む向きへ
        B.g.scale.setScalar(k);
        for (const L of B.legs) L.m.position.y = L.y + (L.leg === step ? 0.35 : 0);
        B.sh.position.set(bz.x, y + 0.07, bz.z);
        B.sh.scale.setScalar(k * 2.6);
        v.set(bz.x, y + 2.2 * k, bz.z).project(camera);
        B.screen = { visible: v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1, x: (v.x * 0.5 + 0.5) * viewport.w, y: (-v.y * 0.5 + 0.5) * viewport.h, r: Math.max(30, 2.6 * k * (pxPerUnitAt1 / Math.max(1, dist))) };
      }
    }
    if (farSmoke) {
      // のろし：下から湧いて、ふくらみながら風に流され、うすくなって消える
      const n = farSmoke.puffs.length;
      farSmoke.puffs.forEach((m, k) => {
        const u = (t * 0.07 + k / n) % 1;
        const sz = 6 + u * 30;
        m.position.set(u * u * 34 + Math.sin(t * 0.7 + k) * 1.5, farSmoke.gy + 3 + u * 130, Math.sin(k * 2.1) * 2 * u);
        m.scale.set(sz, sz * 0.8, sz);
        m.material.opacity = 0.95 * (1 - u * 0.85) * Math.min(1, u * 8);
      });
    }
    for (const E of caveEyes) {
      const blink = !caveOpened && ((t % 5.3) < 0.18 || ((t + 1.7) % 7.1) < 0.14); // ときどき、まばたき（金になってからは光り続ける）
      E.sp.visible = !stagePose && !blink;
      if (E.mural) E.mural.visible = !stagePose;
      if (caveOpened) {
        E.sp.position.set(E.x, E.y - 1.1, E.z);
        const tw = 1 + 0.06 * Math.sin(t * 5);
        E.sp.scale.set(1.0 * tw, 0.75 * tw, 1);
      } else {
        E.sp.position.set(E.x, E.y, E.z);
        E.sp.scale.set(1.3, 0.33, 1);
      }
      v.set(E.x, E.y, E.z).project(camera);
      E.screen = { visible: v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1, x: (v.x * 0.5 + 0.5) * viewport.w, y: (-v.y * 0.5 + 0.5) * viewport.h };
    }
    // ひつじ：群れの中で歩いては草を食べる（録画中は出さない。動画では小道具で描く）
    for (const S of flock) {
      S.g.visible = S.sh.visible = !stagePose;
      if (stagePose) continue;
      const q = sheepPose(sheep, S.k, tMs);
      const y = groundAt(q.x, q.z);
      v.set(q.x, y, q.z);
      const dist = camera.position.distanceTo(v);
      const k = Math.max(1, (CROWD_PX * 0.9) / (2.8 * (pxPerUnitAt1 / Math.max(1, dist))));
      const step = q.still ? 0 : Math.floor(t * 7 + S.k) % 2;
      S.g.position.set(q.x, y - 0.05 + step * 0.08 * k, q.z);
      if (Math.hypot(q.dx, q.dz) > 0.01) S.g.rotation.y = Math.atan2(-q.dz, q.dx);
      S.g.scale.setScalar(k);
      for (const L of S.legs) L.m.position.y = L.y + (L.leg === step ? 0.22 : 0);
      S.sh.position.set(q.x, y + 0.07, q.z);
      S.sh.scale.setScalar(k * 1.8);
      v.set(q.x, y + 1.6 * k, q.z).project(camera);
      S.screen = { visible: v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1, x: (v.x * 0.5 + 0.5) * viewport.w, y: (-v.y * 0.5 + 0.5) * viewport.h, r: Math.max(24, 1.8 * k * (pxPerUnitAt1 / Math.max(1, dist))) };
    }
    for (const mk of mysteryMarks) {
      v.set(mk.b.x, mk.top, mk.b.z);
      const dist = camera.position.distanceTo(v);
      const k = Math.max(1, (MIN_PX + 14) / ((SPRITE_H * pxPerUnitAt1) / Math.max(1, dist)));
      mk.q.visible = !stagePose;
      mk.q.position.set(mk.b.x, mk.top + 2.5 + 0.6 * k + Math.sin(t * 2.2) * 0.4 * k, mk.b.z);
      mk.q.scale.set(3.2 * k * 0.86, 3.2 * k, 1);
      mk.glow.visible = !stagePose;
      mk.glow.position.set(mk.b.x, mk.top - 1.5, mk.b.z);
      const gk = Math.min(34, Math.max(20, dist * 0.14)) * (1 + 0.06 * Math.sin(t * 3)); // 引いても大きくしすぎない
      mk.glow.scale.set(gk, gk, 1);
      v.set(mk.b.x, mk.top + 2.5 + 2.2 * k, mk.b.z).project(camera);
      mk.screen = { visible: v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1, x: (v.x * 0.5 + 0.5) * viewport.w, y: (-v.y * 0.5 + 0.5) * viewport.h };
    }
    for (const mk of missingMarks) {
      const dist = camera.position.distanceTo(mk.a.pos);
      v.set(mk.m.x, mk.gy + 11.5, mk.m.z).project(camera);
      mk.screen = { visible: v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1, x: (v.x * 0.5 + 0.5) * viewport.w, y: (-v.y * 0.5 + 0.5) * viewport.h };
      const k = Math.max(1, (MIN_PX + 10) / ((SPRITE_H * pxPerUnitAt1) / Math.max(1, dist)));
      mk.q.visible = !stagePose;
      mk.flame.visible = mk.glow.visible = !stagePose;
      const fk = Math.max(1, (MIN_PX * 0.7) / ((2.2 * pxPerUnitAt1) / Math.max(1, dist)));
      mk.flame.scale.set(1.5 * fk, 1.9 * fk * (1 + 0.1 * Math.sin(t * 15)), 1);
      const gk = Math.max(26, dist * 0.17) * (1 + 0.06 * Math.sin(t * 9));
      mk.glow.scale.set(gk, gk, 1);
      mk.q.position.set(mk.m.x, mk.gy + 10.5 + Math.sin(t * 2.2) * 0.4 * k, mk.m.z);
      mk.q.scale.set(2.2 * k * 0.86, 2.2 * k, 1);
    }

    // ラベル：ズームの段階で出し分け（引きの全体表示では出さない）、
    // 出すものが多いときはカメラに近い順に上限（MAX_LABELS）まで（島民と漂流者をあわせて数える）
    order.length = 0;
    for (const a of everyone) {
      nameLabelLook(zoomDist ?? a.screen.dist, a.screen.dist, viewport.h, a.selected, a.look);
      if (a.screen.visible && a.look.show) order.push(a);
    }
    let allowed = null;
    if (order.length > MAX_LABELS) {
      order.sort((p, q) => p.screen.dist - q.screen.dist);
      allowed = new Set(order.slice(0, MAX_LABELS));
    }
    for (const a of everyone) {
      const show = a.screen.visible && a.look.show && (a.selected || (featured && featured.has(a.index) && islSet.has(a)) || (labelsOn && (!featured || !featured.size) && (!allowed || allowed.has(a))));
      if (show !== a.labelShown) {
        a.label.style.display = show ? '' : 'none';
        a.labelShown = show;
      }
      if (!show) continue;
      if (a.labelSize !== a.look.size) {
        a.label.style.fontSize = `${a.look.size}px`;
        a.labelSize = a.look.size;
      }
      if (a.labelOpacity !== a.look.opacity) {
        a.label.style.opacity = String(a.look.opacity);
        a.labelOpacity = a.look.opacity;
      }
      a.label.style.transform = `translate(${Math.round(a.screen.x)}px, ${Math.round(a.screen.top)}px) translate(-50%, -100%)`;
      a.label.classList.toggle('is-selected', a.selected);

      // セリフの吹き出し（名前ラベルの上）
      if (a.line) {
        if (!a.speech) {
          a.speech = document.createElement('span');
          a.speech.className = 'speech';
          a.speech.hidden = true;
          a.label.appendChild(a.speech);
        }
        if (a.speechText !== a.line) {
          a.speech.textContent = a.line;
          a.speechText = a.line;
        }
      }
      if (a.speech && a.speech.hidden !== !a.line) {
        a.speech.hidden = !a.line;
        a.label.classList.toggle('is-talking', !!a.line);
      }
    }

    // 選択中の足もとの輪（漂流者は水面に）
    const sel = actors[selected] || (castaways[selectedDrifter]?.drift ? castaways[selectedDrifter] : null);
    if (sel) {
      ring.visible = true;
      const pulse = 1 + 0.12 * Math.sin(t * 5);
      ring.position.set(sel.pos.x, sel.drifter ? SEA_Y + 0.08 : sel.pos.y + 0.1, sel.pos.z);
      ring.scale.setScalar(sel.scale * pulse);
    } else {
      ring.visible = false;
    }
  }

  // タップ位置（ステージ内のCSSピクセル）にいちばん近い人。戻り値：{ kind: 'islander' | 'drifter', index } か null
  function pick(x, y) {
    // 客席の横で歌を聴いているクマは、まわりの島民より先に選べる
    if (beastObj?.now?.listening && beastObj.screen?.visible && Math.hypot(beastObj.screen.x - x, beastObj.screen.y - y) < beastObj.screen.r) return { kind: 'beast', beast: beastObj.b };
    let best = null;
    let bestD = Infinity;
    for (const a of everyone) {
      if (!a.screen.visible || (a.drifter && !a.drift && !a.sprite.visible)) continue;
      const d = Math.hypot(a.screen.x - x, a.screen.y - y);
      if (d <= a.screen.r + 8 && d < bestD) {
        bestD = d;
        best = a;
      }
    }
    // ペット：飼い主より近くをタップしたら、ペットとして返す（飼い主が開く）
    for (const a of actors) {
      const P = a.pet;
      if (!P || !P.screen.visible) continue;
      const d = Math.hypot(P.screen.x - x, P.screen.y - y);
      if (d <= P.screen.r + 6 && d < bestD) return { kind: 'pet', index: a.index, label: P.label };
    }
    if (best) return { kind: best.drifter ? 'drifter' : 'islander', index: best.index };
    // 森の奥の「？」をタップ → 行方不明の人を開く（動画では名前を出さず、ここで明かす）
    for (const mk of missingMarks) {
      if (mk.screen && mk.screen.visible && Math.hypot(mk.screen.x - x, mk.screen.y - y) < 44) return { kind: 'islander', index: mk.a.index };
    }
    if (beastObj?.now && beastObj.screen?.visible && Math.hypot(beastObj.screen.x - x, beastObj.screen.y - y) < beastObj.screen.r) return { kind: 'beast', beast: beastObj.b };
    for (const E of caveEyes) if (E.screen?.visible && Math.hypot(E.screen.x - x, E.screen.y - y) < 40) return { kind: 'eyes', opened: caveOpened };
    for (const S of flock) if (S.screen?.visible && Math.hypot(S.screen.x - x, S.screen.y - y) < S.screen.r) return { kind: 'sheep', sheep };
    for (const mk of mysteryMarks) {
      if (mk.screen && mk.screen.visible && Math.hypot(mk.screen.x - x, mk.screen.y - y) < 44) return { kind: 'building', building: mk.b };
    }
    return null;
  }

  // タップ位置に近い島民の番号（漂流者は含めない。以前からの呼び出し口）
  function pickAt(x, y) {
    let best = -1;
    let bestD = Infinity;
    for (const a of actors) {
      if (!a.screen.visible) continue;
      const d = Math.hypot(a.screen.x - x, a.screen.y - y);
      if (d <= a.screen.r + 8 && d < bestD) {
        bestD = d;
        best = a.index;
      }
    }
    return best;
  }

  return {
    // 試着：自分の画面だけで、その島民に品物を持たせる（null で本人の持ち物に戻す）
    setTryOn: (i, items) => { const a = actors[i]; if (a) applyItems(a, items ? items : undefined); },
    get far() { return far; }, // 海の向こうの島（14日目〜。ensureFar で作る）
    farEnabled,
    ensureFar,
    setLabels: (on) => { labelsOn = !!on; },
    setFeatured: (list) => { featured = list ? new Set(list) : null; },
    actors,
    castaways,
    update,
    pick,
    pickAt,
    positionOf: (i) => actors[i]?.pos,
    beastPosition: () => beastObj?.now,
    showNow: () => showCache,
    dutyOf: (i, tMs) => dutyNow(i, tMs),
    adventureOf: (i, tMs) => advs.at(i, tMs),
    atlasOf: (i) => actors[i]?.atlas,
    drifterPositionOf: (j) => castaways[j]?.pos,
    drifterAtlasOf: (j) => castaways[j]?.atlas,
  };
}
