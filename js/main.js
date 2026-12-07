// 起動処理：データ読み込み → 島の生成 → 描画ループ。

import { createSound } from './sound.js';
import { whaleBuilding, WHALE_DAY, underWhale } from './whale.js';
import { bedsOpen } from './whalebeds.js';
import { rememberNames } from './loading.js';
import { reveal } from './secrets.js';
import { openCave } from './cave.js';
import { loadData } from './data.js';
import { createUI } from './ui.js';
import { generateTerrain, generateDeco, buildNav, DISTRICT_INDEX, DISTRICTS, HALF, POND, TERRAIN_SEED } from './terrain.js';
import { resolveBuildings, BUILDING_TYPES } from './buildings.js';
import { createPathfinder } from './pathfind.js';
import { createSim, resolveHub } from './sim.js';
import { showDistrictLabels } from './zoom.js';
import { layoutDrifters } from './drift.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.has('debug');
const DEMO = params.has('demo'); // ?demo … data/demo/ の「育った島」のデモデータを表示

// 時計。?t=（エポックms か ISO日時）で開始時刻を、?freeze で停止を指定できる（確認用）。
const clock = (() => {
  let offset = 0;
  const frozen = params.has('freeze');
  if (params.has('t')) {
    const raw = params.get('t');
    const t = /^\d+$/.test(raw) ? Number(raw) : Date.parse(raw);
    if (Number.isFinite(t)) offset = t - Date.now();
  }
  const start = Date.now();
  return { now: () => (frozen ? start + offset : Date.now() + offset) };
})();

const sound = createSound();
const ui = createUI({
  now: clock.now,
  onSelectIslander: (index, opts) => selectIslander(index, opts),
  onSelectDrifter: (index, opts) => selectDrifter(index, opts),
  onCloseDetail: () => deselect(),
  onSheetChange: () => syncViewShift(),
  onRecenter: () => {
    ui.closeDetail(true);
    app?.orbit.overview();
  },
  onTryOn: (index, items) => tryOn(index, items),
  // 無料の品物をもらったとき：島のその人の姿をすぐ変える（試着中なら試着をおえる）
  onItemsChanged: (index) => { if (tryState?.index === index) endTry(true); app?.actors.setTryOn(index, null); },
  onSound: (on, fromTap) => {
    if (!on) return sound.disable();
    if (fromTap) return sound.enable();
    // 前回「音あり」だった：最初に画面を押したときに鳴らし始める
    const start = () => { if (ui && document.getElementById('sound-toggle').getAttribute('aria-pressed') === 'true') sound.enable(); };
    window.addEventListener('pointerdown', start, { once: true, capture: true });
  },
  onLabels: (on) => {
    labelsPref = on;
    labelsActors?.setLabels(on);
  },
});
let labelsPref = true; // 名札の表示（ui のボタンが決める）
let labelsActors = null;

let app = null; // 3D一式（生成に失敗しても一覧・年表・投票は使える）
let selected = -1; // 選択中の島民
let selectedDrifter = -1; // 選択中の漂流者

// 着せかえの試着：自分の画面だけで、その島民に品物を持たせて1分歩かせる（ほかの人には見えない）
let tryState = null;
function endTry(silent = false) {
  if (!tryState) return;
  clearInterval(tryState.timer);
  app?.actors.setTryOn(tryState.index, null);
  tryState.pill.remove();
  tryState = null;
  if (!silent) ui.toast('試着をおわりました。島に出るのは、買ったあとの姿です', 3200);
}
function tryOn(index, items) {
  if (!app) return;
  endTry(true);
  app.actors.setTryOn(index, items);
  ui.closeDetail(true);
  selected = index;
  selectedDrifter = -1;
  app.orbit.followTarget(() => app.actors.positionOf(index), 26);
  syncViewShift();
  let left = 60;
  const time = document.createElement('b');
  const back = document.createElement('button');
  back.type = 'button';
  back.textContent = 'もどす';
  back.addEventListener('click', () => endTry());
  const pill = document.createElement('div');
  pill.id = 'try-pill';
  pill.setAttribute('role', 'status');
  pill.append('試着中（あなたの画面だけ）', time, back);
  const show = () => { time.textContent = `0:${String(left).padStart(2, '0')}`; };
  show();
  document.getElementById('stage').append(pill);
  tryState = { index, pill, timer: setInterval(() => { left -= 1; show(); if (left <= 0) endTry(); }, 1000) };
}

function selectIslander(index, opts = {}) {
  selected = index;
  selectedDrifter = -1;
  ui.showIslander(index, opts);
  if (app) {
    app.orbit.followTarget(() => app.actors.positionOf(index), 46);
    syncViewShift();
  }
}

function selectDrifter(index, opts = {}) {
  selected = -1;
  selectedDrifter = index;
  ui.showDrifter(index, opts);
  if (app) {
    app.orbit.followTarget(() => app.actors.drifterPositionOf(index), 46);
    syncViewShift();
  }
}

function deselect() {
  selected = -1;
  selectedDrifter = -1;
  app?.orbit.stopFollow();
  syncViewShift();
}

function syncViewShift() {
  if (!app) return;
  // シートが下から重なるぶん、島の中心を上へずらす
  requestAnimationFrame(() => {
    const overlap = ui.expectedOverlap();
    const hud = document.getElementById('hud').getBoundingClientRect().height;
    app.orbit.setViewShift(Math.max(0, (overlap - hud) / 2));
  });
}

async function boot() {
  ui.setLoading('島を読み込み中…');
  let data;
  try {
    data = await loadData({ demo: DEMO });
    if (!DEMO) rememberNames(data.islanders); // 次にひらくときの読み込み画面に出る島民
  } catch (err) {
    console.error(err);
    ui.showStageError('島のデータを読み込めませんでした。通信状況を確認して、もう一度ひらいてください。');
    return;
  }
  ui.renderData(data);

  try {
    app = await buildIsland(data);
  } catch (err) {
    console.error(err);
    ui.showStageError('この端末では島の3D表示を開始できませんでした。島民・年表・投票は下のタブから見られます。');
    return;
  }
  // 3D側で作ったスプライトを一覧のアイコンにも使い回す
  const portraitOf = (atlas) => {
    const c = document.createElement('canvas');
    c.width = 18;
    c.height = 24;
    c.className = 'portrait';
    if (atlas) c.getContext('2d').drawImage(atlas, 0, 0, 18, 24, 0, 0, 18, 24);
    return c;
  };
  ui.renderData(data, {
    portraitFor: (p, index) => portraitOf(app.actors.atlasOf(index)),
    drifterPortraitFor: (p, index) => portraitOf(app.actors.drifterAtlasOf(index)),
  });
  ui.setLoading('');
  syncViewShift();
  // 海の向こうの島は、島が見えてから少しあとに作る（ひらく時間を短くするため）
  setTimeout(() => app?.actors.ensureFar?.(), 1500);
  if (params.has('who')) {
    // 島民でも漂流者でも、その人を選んだ状態で開く
    const who = params.get('who');
    const i = data.islanders.findIndex((p) => p.id === who);
    const j = data.drifters.findIndex((p) => p.id === who);
    if (i >= 0) selectIslander(i, { fromList: false });
    else if (j >= 0) selectDrifter(j, { fromList: false });
  }
}

async function buildIsland({ state, islanders, drifters = [] }) {
  const THREE = await import('../lib/three.module.js');
  const { createWorld } = await import('./world.js');
  const { createActors } = await import('./actors.js');
  const { createOrbit } = await import('./camera.js');

  const stage = document.getElementById('stage');
  const canvas = document.getElementById('scene');
  const labelLayer = document.getElementById('labels');

  // 島の生成（すべて決定的）。拠点（広場）は最初の投票で決まるまで無い。
  let base = state.base;
  let terrain = generateTerrain(TERRAIN_SEED, { base });
  if (base && terrain.heightAt(base.x, base.z) < 1) {
    console.warn('state.json の base が島の外（海）を指しているので、拠点は未決定として表示します。', base);
    base = null;
    terrain = generateTerrain();
  }
  // 島民の集まり場：拠点が決まっていれば拠点、まだなら漂着した砂浜
  const hub = resolveHub(base);
  const built = resolveBuildings(state.buildings.filter((b) => b.island !== 'far'), terrain);
  const farBuildings = state.buildings.filter((b) => b.island === 'far');
  const hubCell = terrain.cellOf(hub.x, hub.z);
  for (let dj = -2; dj <= 2; dj++) {
    for (let di = -2; di <= 2; di++) if (terrain.inGrid(hubCell.i + di, hubCell.j + dj)) built.reserved.add(terrain.idx(hubCell.i + di, hubCell.j + dj));
  }
  if (hub.isBase) built.blocked.add(terrain.idx(hubCell.i, hubCell.j)); // たき火のマス
  const { cells: roadCells, torches } = forestRoadCells(state.forestRoad, terrain);
  for (const k of roadCells) built.reserved.add(k);
  // 切りひらいた土地（森を切った場所）：木を生やさない。ふちは少しぎざぎざにする
  for (const c of state.clearings || []) {
    const a = terrain.cellOf(c.x0 - 6, c.z0 - 6), b = terrain.cellOf(c.x1 + 6, c.z1 + 6);
    for (let j = a.j; j <= b.j; j++) for (let i = a.i; i <= b.i; i++) {
      if (!terrain.inGrid(i, j)) continue;
      const p = terrain.cellCenter(i, j);
      const m = 4 * Math.sin(p.z * 0.21 + p.x * 0.05) + 2.5 * Math.sin(p.x * 0.37); // ふちのゆらぎ
      if (p.x > c.x0 - m && p.x < c.x1 + m && p.z > c.z0 - m && p.z < c.z1 + m) built.reserved.add(terrain.idx(i, j));
    }
  }
  // 20日目〜：クジラのしっぽをのせた浜には、木や岩を置かない（体に重なるため）。島民のふだんの道も、そこは通らない
  if (state.day >= WHALE_DAY) {
    for (let j = 1; j < terrain.N - 1; j++) for (let i = 1; i < terrain.N - 1; i++) {
      const p = terrain.cellCenter(i, j);
      if (p.x < -60 || p.z > 0) continue; // しっぽは元の島の南東（x 60〜200、z -330〜-180 のあたり）だけ
      if (underWhale(p.x, p.z, 4)) built.reserved.add(terrain.idx(i, j));
      if (underWhale(p.x, p.z, 1.5)) built.blocked.add(terrain.idx(i, j));
    }
  }
  const deco = generateDeco(terrain, (i, j) => built.reserved.has(terrain.idx(i, j)));
  // 島民の行動範囲の外（森・高原などの自然の障壁の向こう）。集まり場のある地区は必ず範囲に入れる。
  const hubDistrict = terrain.district[terrain.idx(hubCell.i, hubCell.j)];
  const outOfRange = new Set(
    state.districts
      .filter((d) => !d.inRange)
      .map((d) => DISTRICT_INDEX[d.id])
      .filter((n) => n !== hubDistrict),
  );
  const nav = buildNav(terrain, { blocked: built.blocked, decks: built.decks, outOfRange, deco, origin: { x: hub.x, z: hub.z } });
  const pathfinder = createPathfinder(terrain, nav);
  const sim = createSim({ terrain, nav, pathfinder, islanders, buildings: built.list, hub, outOfRange });
  // 獣の通り道：行動範囲の地区をめぐる輪（島民と同じ歩ける道を通る。時刻だけで位置が決まる）
  let beastRoute = null;
  if (state.beast && !state.beast.friendly) { // 仲良くなったクマは、家のまわりでのんびり（通り道は作らない）
    const marks = [];
    state.districts.filter((d) => d.inRange).forEach((d) => {
      const D = DISTRICTS[DISTRICT_INDEX[d.id]];
      for (const [du, dv] of [[0, 0], [0.12, 0.08], [-0.1, -0.06]]) marks.push(nav.snap((D.u + du) * HALF, (D.v + dv) * HALF));
    });
    marks.push(nav.snap(state.beast.x, state.beast.z));
    // 近い順につないで輪にする
    const order = [marks.pop()];
    while (marks.length) {
      const p = order[order.length - 1];
      let bi = 0;
      marks.forEach((q, i) => { if (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(marks[bi].x - p.x, marks[bi].z - p.z)) bi = i; });
      order.push(marks.splice(bi, 1)[0]);
    }
    const pts = [];
    for (let i = 0; i < order.length; i++) {
      const seg = pathfinder.findPath(order[i], order[(i + 1) % order.length]);
      for (const p of seg.pts) if (!pts.length || Math.hypot(p.x - pts[pts.length - 1].x, p.z - pts[pts.length - 1].z) > 0.01) pts.push({ x: p.x, z: p.z });
    }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    if (pts.length > 1) beastRoute = { pts, cum, len: cum[cum.length - 1] };
  }

  // 漂流者は漂着地点の沖の海に（sim とは別。浅瀬の岩はよける）
  const drifts = layoutDrifters(drifters, terrain, { avoid: deco.filter((d) => d.kind === 'searock'), avoidAt: state.day >= WHALE_DAY ? (x, z) => underWhale(x, z, 8) : null });

  const trailCells = sim.trails();
  for (const k of roadCells) trailCells.add(k);
  const world = createWorld({ canvas, terrain, deco, buildings: built.list, hub, trailCells, torches });
  const stageB = built.list.find((b) => b.type === 'stage') || null;
  // 20日目〜：島と島をつなぐクジラ（21日目〜：中に島民みんなの部屋）。軽いので、向こうの島（重い）を待たずに、島といっしょに出す
  if (state.day >= WHALE_DAY) world.addBuildingMesh(whaleBuilding({ rooms: bedsOpen(state.day) }));
  // 海の向こうの島の建物（温泉宿・大きな壺・浮かぶ大きな舟）。向こうの島ができたときに置く
  function placeFarBuildings(far) {
    for (const src of farBuildings) {
      const make = BUILDING_TYPES[src.type];
      if (!make) continue;
      const def = make(src);
      const y = src.afloat ? 0 : Math.max(1, far.heightAt(src.x, src.z));
      world.addBuildingMesh({ id: src.id, type: src.type, typeLabel: def.label, name: src.name || def.label, builtDay: src.builtDay, note: src.note || '', x: src.x, y, z: src.z, rot: src.rot, boxes: def.boxes, spots: [], far: true });
    }
    // 島民が立たない所（建物のまわり）：お出かけ（adventure.js）が使う
    return farBuildings.map((src) => { const make = BUILDING_TYPES[src.type]; if (!make) return null; const def = make(src); const r = def.boxes.reduce((m, b) => Math.max(m, Math.hypot(Math.abs(b.p[0]) + b.s[0] / 2, Math.abs(b.p[2]) + b.s[2] / 2)), 0); return { x: src.x, z: src.z, r: r + 0.8 }; }).filter(Boolean);
  }
  // 元の島の地図（お出かけの島民が歩く道と、立つ場所を決めるのに使う。adventure.js）
  //   solid：通り抜けられない（木・ヤシ・松の幹のマス、岩、建物の敷地）。cover：木の葉の下（歩いて通るのはよいが、立ち止まらない）
  const mainMap = (() => {
    const NN = terrain.N, solid = new Uint8Array(NN * NN), cover = new Uint8Array(NN * NN);
    for (const k of built.blocked) solid[k] = 1;
    for (const d of deco) {
      if (!d.blocks) continue;
      solid[terrain.idx(d.i, d.j)] = 1;
      if (d.kind !== 'tree' && d.kind !== 'palm' && d.kind !== 'pine') continue;
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) if (terrain.inGrid(d.i + di, d.j + dj)) { const c = terrain.cellCenter(d.i + di, d.j + dj); if (Math.hypot(c.x - d.x, c.z - d.z) < 2.9) cover[terrain.idx(d.i + di, d.j + dj)] = 1; }
    }
    return { N: NN, CELL: terrain.CELL || 2, HALF: (NN * (terrain.CELL || 2)) / 2, heightAt: (x, z) => terrain.heightAt(x, z), idx: (i, j) => terrain.idx(i, j), solid, cover, isDeck: (x, z) => nav.yAt(x, z) - terrain.heightAt(x, z) > 0.3 };
  })();
  const actors = createActors({ scene: world.scene, islanders, sim, labelLayer, drifters, drifts, heightAt: (x, z) => terrain.heightAt(x, z), torchPosts: [], torchEvery: 5, mysteries: built.list.filter((b) => b.type === 'bigcrate'), beast: state.beast && { ...state.beast, route: beastRoute }, sheep: state.sheep, caves: state.day >= 11 ? built.list.filter((b) => b.type === 'cave') : [], caveOpened: state.day >= 12, farIsland: state.day >= 13, stages: built.list.filter((b) => b.type === 'stage'), day: state.day, night: () => world.night(), onFar: (far) => placeFarBuildings(far), mainMap });
  sim.setShow(() => actors.showNow());
  actors.setLabels(labelsPref);
  labelsActors = actors;

  // 地区ラベル。拠点が決まったら、拠点のある地区は拠点の名前を拠点の位置に出す。
  const districtLabels = world.districtAnchors.map((a) => {
    const info = state.districts.find((d) => d.id === a.id);
    const node = document.createElement('div');
    node.className = 'dlabel';
    let pos = a.pos;
    let name = info?.name || a.name;
    let lift = false;
    if (hub.isBase && a.index === hubDistrict) {
      name = hub.label;
      pos = new THREE.Vector3(hub.x, Math.max(1, terrain.heightAt(hub.x, hub.z)) + 4, hub.z);
      lift = true; // 拠点の真上に浮かべる（広場に集まった島民を隠さない）
    } else if (a.id === 'beach' && drifts.length) {
      lift = true; // 沖の漂流者を隠さないよう、砂浜の地区名は上に浮かべる
    }
    node.textContent = name;
    labelLayer.append(node);
    return { node, pos, lift, shown: null };
  });

  let viewport = { w: 1, h: 1 };
  const orbit = createOrbit({
    camera: world.camera,
    dom: canvas,
    islandRadius: HALF * 0.8,
    onTap: (x, y) => handleTap(x, y),
  });

  // 島の切りかえ（14日目〜）：はじまりの島 ⇄ 海の向こうの島。「全体」もいま見ている島を映す
  if (actors.farEnabled) {
    const { FAR_CENTER } = await import('./farisland.js');
    orbit.addCenter({ x: FAR_CENTER.x, z: FAR_CENTER.z, r: 1.15 });
    const btn = document.getElementById('island-switch');
    let onFar = false;
    const show = () => { btn.querySelector('.island-switch-text').textContent = onFar ? 'はじまりの島へ' : '向こうの島へ'; btn.setAttribute('aria-pressed', String(onFar)); };
    btn.hidden = false;
    show();
    btn.addEventListener('click', () => {
      actors.ensureFar(); // まだ作っていなければ、ここで作る
      onFar = !onFar;
      orbit.setHome(onFar ? 1 : 0);
      ui.closeDetail(true);
      orbit.overview();
      show();
    });
  }

  // 鑑賞モード：客席の正面から舞台を見る（自動で回らない）。出演者の名札を出す
  function enterStage(b) {
    selected = -1;
    selectedDrifter = -1;
    if (ui.selectedIndex() >= 0 || document.getElementById('panel').dataset.view === 'detail') ui.closeDetail(true);
    const r = ((b.rot || 0) * Math.PI) / 180;
    orbit.setAutoOrbit(false);
    orbit.setViewShift(0);
    orbit.view({ x: b.x + Math.sin(r) * 1.5, y: b.y + 3, z: b.z + Math.cos(r) * 1.5 }, { dist: 34, az: r, pol: 0.88 });
    ui.enterStageView(b, {
      onShow: (s) => actors.setFeatured(s.members),
      onExit: () => {
        actors.setFeatured(null);
        orbit.setAutoOrbit(true);
        orbit.focus({ x: b.x, y: b.y + 2, z: b.z }, 58);
        syncViewShift();
      },
    });
  }

  // ---- 島の謎（昔の住人の手記）：その物をタップした人にだけ。ヒントは出さない ----
  const ISLET = { x: 0.9 * HALF, z: -0.18 * HALF }; // 東の沖の小島
  const PEAK = (() => {
    const hi = DISTRICTS.findIndex((d) => d.id === 'highland');
    let best = null;
    for (let k = 0; k < terrain.h.length; k++) if (terrain.district[k] === hi && (!best || terrain.h[k] > best.h)) best = { k, h: terrain.h[k] };
    if (!best) return null;
    const i = best.k % terrain.N, j = Math.floor(best.k / terrain.N);
    return terrain.cellCenter(i, j);
  })();
  const jstHour = () => new Date(clock.now() + 9 * 3600000).getUTCHours();
  let ruinTaps = { n: 0, t: 0 };
  function secretAt(p) {
    if (!p) return -1;
    const near = (q, r) => q && Math.hypot(p.x - q.x, p.z - q.z) < r;
    if (near(ISLET, 24)) return 0;
    const hr = jstHour();
    if (near(POND, 26) && (hr >= 20 || hr < 4)) return 1;
    if (near(PEAK, 12)) return 3;
    return -1;
  }
  function ruinTap() {
    const t = performance.now();
    ruinTaps = t - ruinTaps.t < 4000 ? { n: ruinTaps.n + 1, t } : { n: 1, t };
    if (ruinTaps.n >= 3) { ruinTaps = { n: 0, t: 0 }; return true; }
    return false;
  }
  function showSecret(n) {
    ui.showNote(reveal(n));
  }

  // 洞窟の謎解き（12日目〜）：洞窟の中に入る
  function enterCave() {
    if (ui.selectedIndex() >= 0 || document.getElementById('panel').dataset.view === 'detail') ui.closeDetail(true);
    document.body.dataset.mode = 'cave';
    openCave({ onClose: () => { delete document.body.dataset.mode; } });
  }

  function handleTap(x, y) {
    const hit = actors.pick(x, y);
    if (hit && hit.kind === 'eyes') {
      if (hit.opened) return enterCave();
      ui.toast('洞窟の奥で、何かの目が光っている……', 4200);
      return;
    }
    if (hit && hit.kind === 'pet') {
      selectIslander(hit.index, { fromList: false });
      ui.toast(`${islanders[hit.index].displayName}さんの${hit.label}`, 2600);
      return;
    }
    if (hit && hit.kind === 'sheep') {
      ui.toast(hit.sheep.text, 4200);
      return;
    }
    if (hit && hit.kind === 'beast') {
      if (ui.inStageView() && actors.beastPosition()?.listening) return showSecret(4); // 鑑賞中、歌を聴いているクマ
      ui.toast(hit.beast.text, 4200);
      return;
    }
    if (ui.inStageView() || document.body.dataset.mode === 'cave') return; // 鑑賞中・洞窟の中は × でもどる
    const tb = hit && hit.kind === 'building' ? hit.building : null;
    if (tb && tb.type === 'stage') return enterStage(tb);
    if (tb && tb.type === 'cave' && state.day >= 12) return enterCave();
    if (tb && tb.type === 'ruins' && ruinTap()) return showSecret(2);
    if (hit && hit.kind === 'building') {
      selected = -1;
      selectedDrifter = -1;
      ui.showBuilding(hit.building);
      orbit.focus({ x: hit.building.x, y: hit.building.y + 2, z: hit.building.z }, 58);
      syncViewShift();
      return;
    }
    if (hit) {
      if (hit.kind === 'drifter') selectDrifter(hit.index, { fromList: false });
      else selectIslander(hit.index, { fromList: false });
      return;
    }
    const nx = (x / viewport.w) * 2 - 1;
    const ny = -(y / viewport.h) * 2 + 1;
    const p = world.pick(nx, ny);
    if (!p) return;
    if (p.type === 'building' && p.building.type === 'stage') return enterStage(p.building);
    if (p.type === 'building' && p.building.type === 'cave' && state.day >= 12) return enterCave();
    if (p.type === 'building' && p.building.type === 'ruins' && ruinTap()) return showSecret(2);
    if (p.type === 'building') {
      selected = -1;
      selectedDrifter = -1;
      ui.showBuilding(p.building);
      orbit.focus({ x: p.building.x, y: p.building.y + 2, z: p.building.z }, 58);
      syncViewShift();
      return;
    }
    const sn = secretAt(p.point);
    if (sn >= 0) return showSecret(sn);
    if (ui.selectedIndex() >= 0 || document.getElementById('panel').dataset.view === 'detail') ui.closeDetail();
    if (p.point.y > 0.6) orbit.focus({ x: p.point.x, y: Math.max(1, p.point.y), z: p.point.z }, Math.min(orbit.goal.dist, 90));
    if (DEBUG) {
      const c = terrain.cellOf(p.point.x, p.point.z);
      const k = terrain.idx(c.i, c.j);
      const d = terrain.district[k];
      ui.toast(`x: ${Math.round(p.point.x)} / z: ${Math.round(p.point.z)} / 高さ: ${terrain.h[k]} / ${d < DISTRICTS.length ? DISTRICTS[d].name : '海'}`, 6000);
    }
  }

  function resize() {
    const r = stage.getBoundingClientRect();
    viewport = { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
    world.resize(viewport.w, viewport.h);
    orbit.setSize(viewport.w, viewport.h);
  }
  resize();
  new ResizeObserver(resize).observe(stage);
  orbit.overview(true);

  // 時刻に合わせた空（?hour=12 のように固定もできる）
  const fixedHour = params.has('hour') ? Number(params.get('hour')) : null;
  const applySky = () => {
    const d = new Date(clock.now());
    const hour = Number.isFinite(fixedHour) && fixedHour !== null ? fixedHour : d.getHours() + d.getMinutes() / 60;
    const sky = world.setTimeOfDay(hour);
    document.documentElement.style.setProperty('--sky', `#${sky.getHexString()}`);
  };
  applySky();
  setInterval(applySky, 60000);

  // 島民のいまの一言（詳細の「いま」・クジラの部屋の「おでかけ中」）
  const stName = built.list.find((b) => b.type === 'stage')?.name || 'ステージ';
  const hmS = (ms) => { const d = new Date(ms + 9 * 3600000); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
  function statusOf(i, t) {
    const lost = islanders[i]?.missing;
    const td = islanders[i]?.today;
    const adv = actors.adventureOf(i, t);
    const sh = actors.showNow();
    const onStage = !lost && sh && sh.members.includes(i) && sh.start <= t && t < sh.end ? sh : null;
    if (onStage) return { label: 'ステージ', text: onStage.lead === i ? `${stName}で${onStage.label}を披露している` : `${stName}で、${islanders[onStage.lead].displayName}さんと一緒に${onStage.label}に出ている`, next: `${hmS(onStage.end)}まで（15分ごとに交代）` };
    if (lost) return { label: '行方不明', text: lost.text, next: '', missing: true };
    if (td) return { label: 'きょうの行動', text: td.text, next: '次の動画まで続けています' };
    if (adv) return { label: adv.phase === 'inside' ? (adv.night ? '部屋で眠っている' : '部屋でお昼寝') : 'いま', text: adv.text, next: adv.phase === 'inside' ? '起きたら、また島へ' : '気が向いたら、またどこかへ' };
    return sim.status(i, t);
  }
  ui.setLive({
    presence: (i, t) => actors.adventureOf(i, t),
    status: (i, t) => statusOf(i, t),
    hour: () => { const d = new Date(clock.now()); return Number.isFinite(fixedHour) && fixedHour !== null ? fixedHour : d.getHours() + d.getMinutes() / 60; },
  });

  const v = new THREE.Vector3();
  let last = performance.now();
  let lastNow = 0;
  function frame(nowPerf) {
    const dt = Math.min(0.1, (nowPerf - last) / 1000);
    last = nowPerf;
    const t = clock.now();

    orbit.update(dt);
    world.update(t);
    actors.update(t, dt, world.camera, viewport, selected, orbit.state.dist, selectedDrifter);
    if (stageB) {
      const tg = orbit.state.target;
      sound.update({ night: world.night(), show: actors.showNow(), stageDist: Math.hypot(tg.x - stageB.x, tg.z - stageB.z) + Math.max(0, orbit.state.dist - 60) * 0.5, viewing: ui.inStageView() });
    } else sound.update({ night: world.night() });

    // 地区名は引いたときだけ、島民名は寄ったときだけ（段階は zoom.js）
    const far = showDistrictLabels(orbit.state.dist, viewport.h);
    for (const d of districtLabels) {
      v.copy(d.pos).project(world.camera);
      const show = far && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      if (show !== d.shown) {
        d.node.classList.toggle('is-on', show);
        d.shown = show;
      }
      if (show) d.node.style.transform = `translate(${Math.round((v.x * 0.5 + 0.5) * viewport.w)}px, ${Math.round((-v.y * 0.5 + 0.5) * viewport.h)}px) translate(-50%, ${d.lift ? 'calc(-100% - 12px)' : '-50%'})`;
    }

    if (selected >= 0 && nowPerf - lastNow > 500) {
      lastNow = nowPerf;
      ui.setNow(statusOf(selected, t));
    }

    world.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const api = { world, actors, orbit, sim, terrain, nav, clock, hub, drifts, enterStage, ui };
  if (DEBUG) window.__island = api;
  return api;
}

// 森の道づくり：森の入口から光の場所へ、島民の数 ÷ need の長さだけ道を切りひらく（その幅のマスは木が無く、道の色になる）
function forestRoadCells(road, terrain) {
  const cells = new Set();
  const torches = [];
  if (!road) return { cells, torches };
  const pts = road.points;
  const seg = [];
  let total = 0;
  for (let n = 0; n < pts.length - 1; n++) {
    const len = Math.hypot(pts[n + 1][0] - pts[n][0], pts[n + 1][1] - pts[n][1]);
    seg.push(len);
    total += len;
  }
  const reach = road.open ? total : total * Math.min(1, road.count / road.need);
  const half = road.width / 2;
  let walked = 0;
  for (let n = 0; n < seg.length && walked < reach; n++) {
    const [x0, z0] = pts[n];
    const [x1, z1] = pts[n + 1];
    for (let s = 0; s <= seg[n] && walked + s <= reach; s += 0.5) {
      const u = s / seg[n];
      const x = x0 + (x1 - x0) * u;
      const z = z0 + (z1 - z0) * u;
      const c = terrain.cellOf(x, z);
      for (let dj = -2; dj <= 2; dj++) {
        for (let di = -2; di <= 2; di++) {
          if (!terrain.inGrid(c.i + di, c.j + dj)) continue;
          const cc = terrain.cellCenter(c.i + di, c.j + dj);
          if (Math.hypot(cc.x - x, cc.z - z) <= half) cells.add(terrain.idx(c.i + di, c.j + dj));
        }
      }
    }
    walked += seg[n];
  }
  // 松明：道に沿って1本ごとに1つ（＝火の番が1人）。左右交互に、道のふちへ
  const step = total / road.need;
  const lit = Math.min(road.count, road.need);
  // 道が短いので、見た目の松明は5人に1つ（火の番は1本に1人。番号は詳細に出る）
  const EVERY = 5;
  for (let k = 0; k < lit; k += EVERY) {
    let d = (k + 0.5) * step;
    let n = 0;
    while (n < seg.length - 1 && d > seg[n]) { d -= seg[n]; n++; }
    const [x0, z0] = pts[n];
    const [x1, z1] = pts[n + 1];
    const u = Math.min(1, d / seg[n]);
    const nx = -(z1 - z0) / seg[n], nz = (x1 - x0) / seg[n];
    const side = (k / EVERY) % 2 ? 1 : -1;
    const x = x0 + (x1 - x0) * u + nx * side * (half + 0.4);
    const z = z0 + (z1 - z0) * u + nz * side * (half + 0.4);
    torches.push({ x, z, y: Math.max(1, terrain.heightAt(x, z)), n: k + 1 });
  }
  return { cells, torches };
}

boot();

// Service Worker（http/https で配信されているときだけ）
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !params.has('nosw')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then(applyUpdatesWhenHidden)
      .catch((err) => console.warn('Service Worker を登録できませんでした', err));
  });
}

// 新しい版のプログラムが届いていたら、画面が裏に回ったとき（アプリを閉じた・切り替えた）に
// 入れ替えて読み直す。島を見ている最中に勝手に読み直すことはしない。
function applyUpdatesWhenHidden(reg) {
  let reloading = false;
  let lastCheck = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      // 開きっぱなしの端末でも、ときどき新しい版を確かめる
      if (Date.now() - lastCheck > 3600 * 1000) {
        lastCheck = Date.now();
        reg.update().catch(() => {});
      }
      return;
    }
    if (reg.waiting && navigator.serviceWorker.controller) {
      reloading = true;
      reg.waiting.postMessage('skipWaiting');
    }
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) location.reload();
  });
}
