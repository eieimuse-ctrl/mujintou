// 着せかえ（島のお店・見た目だけ）：自分の島民に、持ち物・小道具・ペットを試着して、その姿のまま買える。
// 試着の絵は島で動いている絵と同じプログラムで描くので、見たとおりの姿で島に出る。
// 「この姿で島を歩かせてみる」は、自分の画面だけで1分ためせる（ほかの人には見えない）。

import { islanderAtlas, islanderLook, FRAME_W, FRAME_H, FRAMES } from './pixelart.js';
import { handAtlas, petAtlas, itemIcon, lanternOffset, OVER_H, OVER_EXTRA, PHASES, PET_W, PET_H, PET_FR, PARROT_FEET, LANTERN } from './petart.js';
import { SHOP, SHOP_ORDER, itemOf, itemLabel, firstVariant, buyUrl, isFree, hasFree } from './shop.js';
import { claimFreeItem } from './data.js';
import { supporterKey } from './config.js';

function el(tag, props = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
    else if (k === 'style') n.setAttribute('style', v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(children)) if (c != null && c !== false) n.append(c);
  return n;
}
const same = (a, b) => (!a && !b) || (a && b && a.id === b.id && a.v === b.v);

// ---- 小さな舞台（島民・持ち物・ペットを動かして描く） ------------------------------------
// opts: { w, h, bg: true/false（砂浜と海の背景）, roam: true（左右に歩く） }
export function createPuppet(canvas, opts = {}) {
  const W = opts.w || 96, H = opts.h || 64;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const st = { person: null, items: null, night: false, atlas: null, over: null, pet: null, sparkle: 0 };
  const groundY = opts.groundY || H - 6;
  const pup = { x: opts.startX || W / 2, facing: 1, frame: FRAMES.idle };
  const pet = { x: pup.x - 14, idle: 0, facing: 1 };
  let raf = 0, last = performance.now();
  const t0 = performance.now();

  function set(person, items, { sparkle = false } = {}) {
    st.person = person;
    st.items = items;
    st.atlas = islanderAtlas({ ...person, items });
    st.over = items?.hand ? handAtlas({ short: islanderShortCached(person) }, items.hand) : null;
    st.pet = items?.pet ? petAtlas(items.pet.id, items.pet.v) : null;
    if (sparkle) st.sparkle = 0.8;
  }

  // 背景
  const stars = Array.from({ length: 26 }, (_, i) => [(i * 37) % W, (i * 23) % Math.floor(H * 0.45), i % 3]);
  function drawBg(t) {
    const horizon = Math.floor(H * 0.52);
    const sea = Math.floor(H * 0.66);
    if (st.night) {
      ctx.fillStyle = '#1c2452'; ctx.fillRect(0, 0, W, horizon);
      ctx.fillStyle = '#2a2f66'; ctx.fillRect(0, horizon - 6, W, 6);
      for (const [x, y, k] of stars) if ((Math.floor(t * 2 + k * 7 + x) % 9) !== 0) { ctx.fillStyle = k ? '#ffffff' : '#fff3b0'; ctx.fillRect(x, y, 1, 1); }
      ctx.fillStyle = '#fff3b0'; ctx.fillRect(W - 16, 6, 5, 5); ctx.fillStyle = '#1c2452'; ctx.fillRect(W - 14, 5, 4, 4); // 三日月
      ctx.fillStyle = '#1d3a6e'; ctx.fillRect(0, horizon, W, sea - horizon);
      ctx.fillStyle = '#4a5a8e';
      for (let x = (Math.floor(t * 6) % 8); x < W; x += 8) ctx.fillRect(x, horizon + 3 + ((x >> 3) % 2) * 3, 3, 1);
      ctx.fillStyle = '#5a5070'; ctx.fillRect(0, sea, W, H - sea);
      ctx.fillStyle = '#6a6080';
      for (let i = 0; i < 30; i++) ctx.fillRect((i * 29) % W, sea + 3 + ((i * 13) % (H - sea - 4)), 1, 1);
    } else {
      ctx.fillStyle = '#8fd6f5'; ctx.fillRect(0, 0, W, horizon);
      ctx.fillStyle = '#b8e8fa'; ctx.fillRect(0, horizon - 8, W, 8);
      ctx.fillStyle = '#ffffff'; // 雲
      const cx = (Math.floor(t * 3) % (W + 30)) - 20;
      ctx.fillRect(cx, 8, 12, 3); ctx.fillRect(cx + 3, 6, 6, 2);
      ctx.fillStyle = '#2a9fd0'; ctx.fillRect(0, horizon, W, sea - horizon);
      ctx.fillStyle = '#7fd4f0';
      for (let x = (Math.floor(t * 6) % 8); x < W; x += 8) ctx.fillRect(x, horizon + 3 + ((x >> 3) % 2) * 3, 3, 1);
      ctx.fillStyle = '#f3e0a2'; ctx.fillRect(0, sea, W, H - sea);
      ctx.fillStyle = '#fff2c4'; ctx.fillRect(0, sea, W, 1);
      ctx.fillStyle = '#e2cc8c';
      for (let i = 0; i < 30; i++) ctx.fillRect((i * 29) % W, sea + 3 + ((i * 13) % (H - sea - 4)), 1, 1);
    }
    // ヤシの木（左）
    const px = 9, py = sea + 6;
    ctx.fillStyle = st.night ? '#5a4632' : '#a9793f';
    for (let y = py - 24; y < py; y++) ctx.fillRect(px + Math.floor((py - y) / 9), y, 2, 1);
    ctx.fillStyle = st.night ? '#2c5a3a' : '#3fae4f';
    const tx = px + 2, ty = py - 25;
    for (const [dx, dy, w] of [[-7, 1, 7], [1, 1, 7], [-5, -1, 4], [2, -1, 5], [-9, 3, 3], [6, 3, 3]]) ctx.fillRect(tx + dx, ty + dy, w, 2);
  }

  function drawFrame(atlas, sx, sy, sw, sh, dx, dy) { ctx.drawImage(atlas, sx, sy, sw, sh, Math.round(dx), Math.round(dy), sw, sh); }

  function step(now) {
    raf = 0;
    if (!canvas.isConnected) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    if (opts.bg !== false) drawBg(t);
    else { // 足もとの小さな砂だまり
      ctx.fillStyle = '#f3e0a2'; ctx.fillRect(4, groundY - 1, W - 8, 4);
      ctx.fillStyle = '#e2cc8c'; ctx.fillRect(8, groundY + 2, W - 16, 2);
    }
    if (!st.atlas) { raf = requestAnimationFrame(step); return; }

    // 島民の動き：左右に歩いて、止まって、ときどき喜ぶ
    const it = st.items || {};
    let frame = FRAMES.idle, moving = false;
    if (opts.roam !== false) {
      const L = opts.roamL ?? W * 0.38, R = opts.roamR ?? W * 0.66;
      const c = t % 9;
      if (c < 2.2) { pup.x = L + (R - L) * (c / 2.2); pup.facing = 1; moving = true; }
      else if (c < 4.5) { pup.x = R; pup.facing = c < 3.4 ? 1 : -1; }
      else if (c < 6.7) { pup.x = R - (R - L) * ((c - 4.5) / 2.2); pup.facing = -1; moving = true; }
      else { pup.x = L; pup.facing = c < 8 ? -1 : 1; }
      if (moving) frame = [FRAMES.walkA, FRAMES.idle, FRAMES.walkB, FRAMES.idle][Math.floor(t * 7) % 4];
      else if ((c > 3.0 && c < 3.7) || (c > 7.4 && c < 8.1) || st.sparkle > 0) frame = Math.floor(t * 4) % 2 ? FRAMES.cheer : FRAMES.idle;
    } else {
      pup.facing = Math.floor(t / 4) % 2 ? -1 : 1;
      if (t % 4 > 3.3 || st.sparkle > 0) frame = Math.floor(t * 4) % 2 ? FRAMES.cheer : FRAMES.idle;
    }
    pup.frame = frame;
    const hop = moving && Math.floor(t * 7) % 2 === 0 ? 1 : frame === FRAMES.cheer ? 1 : 0;
    const ox = pup.x - 9, oy = groundY - 23 - hop;
    const row = pup.facing > 0 ? 0 : 1;

    // ペット（地面）：島民のうしろへついていく
    let parrot = null;
    if (st.pet && it.pet) {
      const kind = it.pet.id;
      if (kind === 'parrot') parrot = kind;
      else {
        const target = pup.x - pup.facing * 15;
        const d = target - pet.x;
        const pm = Math.abs(d) > 1.2;
        if (pm) { pet.x += Math.sign(d) * Math.min(Math.abs(d), (Math.abs(d) * 2.6 + 10) * dt * (kind === 'turtle' ? 0.55 : 1)); pet.idle = 0; pet.facing = d > 0 ? 1 : -1; }
        else { pet.idle += dt; pet.facing = pup.x > pet.x ? 1 : -1; }
        let f = PET_FR.idle, lift = 0;
        const ph = t * 1.0;
        if (pm) { f = Math.floor(t * (kind === 'crab' ? 12 : kind === 'turtle' ? 4 : 9)) % 2 ? PET_FR.walkA : PET_FR.walkB; if (kind === 'chick') lift = Math.floor(t * 11) % 2; }
        else if (kind === 'cat') f = pet.idle > 5 ? PET_FR.spA : pet.idle > 1.2 ? (pet.idle % 4 > 3.2 ? PET_FR.spB : PET_FR.sit) : PET_FR.idle;
        else if (kind === 'dog') { if (frame === FRAMES.cheer) { f = PET_FR.walkA; lift = Math.round(Math.abs(Math.sin(t * 9)) * 3); } else f = Math.floor(t * 7) % 2 ? PET_FR.spA : PET_FR.spB; }
        else if (kind === 'goat') { const c = ph % 3.2; if (c < 0.5) { f = PET_FR.spA; lift = Math.round(Math.sin((c / 0.5) * Math.PI) * 4); } else if (ph % 7 > 5) f = PET_FR.spB; }
        else if (kind === 'crab') f = ph % 8 > 6.8 ? PET_FR.spB : Math.floor(t * 2) % 2 ? PET_FR.spA : PET_FR.idle;
        else if (kind === 'chick') f = frame === FRAMES.cheer ? (Math.floor(t * 10) % 2 ? PET_FR.spB : PET_FR.idle) : ph % 3 < 1.2 ? (Math.floor(t * 6) % 2 ? PET_FR.spA : PET_FR.idle) : PET_FR.idle;
        else if (kind === 'turtle') f = ph % 9 > 7 ? PET_FR.spB : ph % 5 < 1.2 ? PET_FR.spA : PET_FR.idle;
        drawFrame(st.pet, f * PET_W, (pet.facing > 0 ? 0 : 1) * PET_H, PET_W, PET_H, pet.x - 8, groundY - 13 - lift);
      }
    }

    // 夜のランタンの灯り（島民より奥に、ふわっと）
    const lo = it.hand?.id === 'lantern' ? lanternOffset(frame, islanderShortCached(st.person)) : null;
    if (st.night && lo) {
      const gx = pup.x + lo.x * pup.facing, gy = groundY - 1 - hop - lo.y;
      const col = (LANTERN[it.hand.v] || LANTERN.amber).glow;
      const r = 13 + Math.sin(t * 9) * 0.8;
      const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
      gr.addColorStop(0, col + 'cc');
      gr.addColorStop(0.35, col + '55');
      gr.addColorStop(1, col + '00');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(gx - r, gy - r, r * 2, r * 2); ctx.restore();
    }

    drawFrame(st.atlas, frame * FRAME_W, row * FRAME_H, FRAME_W, FRAME_H, ox, oy);
    if (st.over) {
      const ph = it.hand.id === 'pinwheel' ? Math.floor(t * (moving ? 16 : 6)) % PHASES : it.hand.id === 'balloon' ? Math.floor(t * 2.2) % PHASES : 0;
      drawFrame(st.over, (frame * PHASES + ph) * FRAME_W, row * OVER_H, FRAME_W, OVER_H, ox, oy - OVER_EXTRA);
    }
    if (parrot) {
      const cyc = 7, tc = t % cyc;
      if (tc < 2.2) {
        const th = (tc / 2.2) * Math.PI * 2;
        const fx = pup.x + Math.cos(th) * 13, fy = oy - 6 + Math.sin(th * 2) * 3;
        const fr = Math.floor(t * 12) % 2 ? PET_FR.spA : PET_FR.spB;
        drawFrame(st.pet, fr * PET_W, (-Math.sin(th) > 0 ? 0 : 1) * PET_H, PET_W, PET_H, fx - 8, fy - 7);
      } else {
        const short = islanderShortCached(st.person) ? 1 : 0;
        const sx = row === 0 ? ox + 6.5 : ox + 11.5;
        const sy = oy + 11 + short + (frame === FRAMES.sit ? 3 : 0);
        const fr = frame === FRAMES.cheer && Math.floor(t * 12) % 2 ? PET_FR.spA : PET_FR.idle;
        drawFrame(st.pet, fr * PET_W, row * PET_H, PET_W, PET_H, sx - 8, sy - PARROT_FEET);
      }
    }
    // 選んだときのきらきら
    if (st.sparkle > 0) {
      st.sparkle -= dt;
      ctx.fillStyle = '#fff3b0';
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + t * 3, r = 12 + (i % 3) * 3 + (0.8 - st.sparkle) * 10;
        const x = Math.round(pup.x + Math.cos(a) * r), y = Math.round(oy + 10 + Math.sin(a) * r * 0.8);
        ctx.fillRect(x, y, 1, 1); ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
      }
    }
    raf = requestAnimationFrame(step);
  }
  function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }
  function setNight(on) { st.night = !!on; }
  return { set, start, setNight };
}

// 背の低い人か（上半身が1段下がる）。islanderLook と同じ判定
const shortCache = new Map();
function islanderShortCached(p) {
  if (!p) return false;
  if (!shortCache.has(p.id)) shortCache.set(p.id, !!islanderLook(p).short);
  return shortCache.get(p.id);
}

// ---- 島民の詳細に出す「持ち物つきの姿」（動く） ----
export function showcaseCanvas(person) {
  const c = document.createElement('canvas');
  c.className = 'portrait portrait-show';
  const pup = createPuppet(c, { w: 48, h: 50, bg: false, roam: false, startX: person.items?.pet && person.items.pet.id !== 'parrot' ? 19 : 24, groundY: 46 });
  pup.set(person, person.items);
  requestAnimationFrame(() => pup.start());
  return c;
}

// ---- 着せかえの画面 ----
// person: 島民（items があれば持っている物。paidItems：買った物、freeItems：無料でもらった物）。onTry(items): 「この姿で島を歩かせてみる」
// onClaimed(): 無料の品物をもらって、島の姿が変わったとき
export function openWardrobe({ person, onTry, onClaimed }) {
  document.getElementById('wardrobe')?.remove();
  let owned = person.items || {};
  const paidOf = () => person.paidItems || {};
  const freeOf = () => person.freeItems || {};
  let status = ''; // 無料の品物をもらったときのお知らせ
  let busy = false;
  const sel = { hand: owned.hand || null, wear: owned.wear || null, pet: owned.pet || null };
  let cat = 'pet';
  let night = false;
  const key = supporterKey(person.id);

  const canvas = el('canvas', { class: 'wd-canvas', 'aria-label': '試着している姿' });
  const pup = createPuppet(canvas, { w: 96, h: 64, groundY: 58 });
  const nightBtn = el('button', { class: 'wd-night', type: 'button', 'aria-pressed': 'false' });
  const tabs = el('div', { class: 'wd-tabs', role: 'tablist' });
  const items = el('div', { class: 'wd-items' });
  const desc = el('p', { class: 'wd-desc' });
  const vars = el('div', { class: 'wd-vars' });
  const cart = el('div', { class: 'wd-cart' });
  const tryBtn = el('button', { class: 'wd-try', type: 'button' });
  const close = () => { root.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };

  function refreshPuppet(sparkle) { pup.set(person, { ...sel }, { sparkle }); }
  function render() {
    // 種類のタブ
    tabs.replaceChildren(...SHOP_ORDER.map((c) => el('button', { class: 'wd-tab', type: 'button', role: 'tab', 'aria-selected': String(c === cat), on: { click: () => { cat = c; render(); } } }, [
      el('span', { class: 'wd-tab-name', text: SHOP[c].label }), el('span', { class: 'wd-tab-price', text: hasFree(c) ? `${SHOP[c].price}円・無料あり` : `${SHOP[c].price}円` }),
    ])));
    // 品物
    const S = SHOP[cat];
    const btns = [el('button', { class: 'wd-item wd-none', type: 'button', 'aria-pressed': String(!sel[cat]), on: { click: () => { sel[cat] = null; refreshPuppet(false); render(); } } }, [el('span', { class: 'wd-item-icon wd-item-none', text: 'なし' })])];
    for (const [id, it] of Object.entries(S.items)) {
      const on = sel[cat]?.id === id;
      const mine = paidOf()[cat]?.id === id ? paidOf()[cat] : freeOf()[cat]?.id === id ? freeOf()[cat] : null;
      const v = on ? sel[cat].v : mine ? mine.v : firstVariant(cat, id);
      const icon = itemIcon(cat, id, v);
      icon.className = 'wd-icon';
      btns.push(el('button', { class: 'wd-item', type: 'button', 'aria-pressed': String(on), on: { click: () => { sel[cat] = { id, v }; refreshPuppet(true); render(); } } }, [
        icon,
        el('span', { class: 'wd-item-name', text: it.name }),
        it.free ? el('span', { class: 'wd-free', text: '無料' }) : null,
        paidOf()[cat]?.id === id ? el('span', { class: 'wd-owned', text: '持っている' }) : freeOf()[cat]?.id === id ? el('span', { class: 'wd-owned', text: 'もらった' }) : null,
      ]));
    }
    items.replaceChildren(...btns);
    // 説明と色・種類
    const cur = sel[cat];
    const it = cur ? itemOf(cat, cur.id) : null;
    desc.textContent = it ? it.note : `${S.label}は、つけないこともできます`;
    if (it) {
      vars.hidden = false;
      vars.replaceChildren(
        el('span', { class: 'wd-vlabel', text: it.vLabel || '色' }),
        ...Object.entries(it.v).map(([v, [name, sw]]) => {
          const chip = el('button', { class: 'wd-var', type: 'button', 'aria-pressed': String(cur.v === v), on: { click: () => { sel[cat] = { id: cur.id, v }; refreshPuppet(true); render(); } } });
          if (cat === 'pet') { const ic = itemIcon('pet', cur.id, v); ic.className = 'wd-var-pet'; chip.append(ic); }
          else chip.append(el('span', { class: 'wd-swatch', style: sw === 'rainbow' ? 'background:linear-gradient(90deg,#e8475f,#f6d34a,#57b86b,#3f9ae0,#a77ff0)' : `background:${sw}` }));
          chip.append(el('span', { text: name }));
          return chip;
        }),
      );
    } else vars.hidden = true;
    // 買うもの・もらうもの
    const lines = [];
    const paid = paidOf(), free = freeOf();
    for (const c of SHOP_ORDER) {
      const s = sel[c];
      if (!s) continue;
      const label = itemLabel(c, s.id, s.v);
      const nameOf = (x) => itemOf(c, x.id)?.name || '';
      if (isFree(c, s.id)) {
        // 無料の品物：ボタンを押すと、すぐ島に出る
        if (same(s, free[c])) {
          lines.push(el('div', { class: 'wd-line is-owned' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-note', text: paid[c] ? `✓ もらった（島では、買った${nameOf(paid[c])}が出ます）` : '✓ もらった・島に出ています' })]));
          continue;
        }
        if (paid[c]) {
          lines.push(el('div', { class: 'wd-line' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-note', text: `買った${nameOf(paid[c])}があるので、島ではそちらが出ます` })]));
          continue;
        }
        const btn = el('button', { class: 'wd-buy wd-get', type: 'button', text: busy ? 'もらっています…' : '無料でもらう' });
        btn.disabled = busy;
        btn.addEventListener('click', async () => {
          if (busy) return;
          busy = true; status = ''; render();
          const ok = await claimFreeItem(person, c, s.id, s.v);
          busy = false;
          if (ok) { owned = person.items || {}; status = `${label}をもらいました！ 島に出ています`; onClaimed?.(); refreshPuppet(true); }
          else status = 'いまは、もらえませんでした。少しあとで、もう一度ためしてね';
          render();
        });
        lines.push(el('div', { class: 'wd-line' }, [
          el('span', { class: 'wd-line-main' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-sub', text: free[c] ? `いまの${nameOf(free[c])}と入れかわります` : 'すぐ島に出ます（みんなに見えます）' })]),
          btn,
        ]));
        continue;
      }
      if (same(s, paid[c])) { lines.push(el('div', { class: 'wd-line is-owned' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-note', text: '✓ 持っている' })])); continue; }
      if (paid[c] && paid[c].id === s.id) { lines.push(el('div', { class: 'wd-line' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-note', text: '色・種類の変更は、InstagramのDMで（無料）' })])); continue; }
      const url = buyUrl(c, s.id, s.v, key);
      const swap = paid[c] ? `買うと、いまの${nameOf(paid[c])}と入れかわります` : free[c] ? `買うと、無料の${nameOf(free[c])}のかわりに島に出ます` : '';
      lines.push(el('div', { class: 'wd-line' }, [
        el('span', { class: 'wd-line-main' }, [el('span', { class: 'wd-line-name', text: label }), swap ? el('span', { class: 'wd-line-sub', text: swap }) : null]),
        url
          ? el('a', { class: 'wd-buy', href: url, target: '_blank', rel: 'noopener', text: `買う ${SHOP[c].price}円` })
          : el('span', { class: 'wd-buy is-soon', text: `${SHOP[c].price}円・もうすぐ買えます` }),
      ]));
    }
    if (status) lines.push(el('p', { class: 'wd-status', role: 'status', text: status }));
    cart.replaceChildren(...(lines.length ? lines : [el('p', { class: 'wd-empty', text: '上から選ぶと、ここに出ます' })]));
    const any = SHOP_ORDER.some((c) => sel[c]);
    tryBtn.disabled = !any;
    tryBtn.replaceChildren(el('b', { text: 'この姿で、島を歩かせてみる' }), el('span', { text: 'あなたの画面だけ・1分' }));
    nightBtn.textContent = night ? '☀ 昼にもどす' : '🌙 夜にしてみる';
    nightBtn.setAttribute('aria-pressed', String(night));
  }
  nightBtn.addEventListener('click', () => { night = !night; pup.setNight(night); render(); });
  tryBtn.addEventListener('click', () => { const pick = { ...sel }; close(); onTry?.(pick); });

  const root = el('div', { id: 'wardrobe', class: 'wd', role: 'dialog', 'aria-label': `${person.displayName}さんの着せかえ` }, [
    el('div', { class: 'wd-card' }, [
      el('div', { class: 'wd-top' }, [
        el('div', {}, [el('p', { class: 'wd-kicker', text: '島のお店（見た目だけ）' }), el('h3', { class: 'wd-title', text: `${person.displayName}さんの着せかえ` })]),
        el('button', { class: 'wd-close', type: 'button', 'aria-label': 'とじる', text: '×', on: { click: close } }),
      ]),
      el('div', { class: 'wd-stage' }, [canvas, nightBtn]),
      tabs,
      items,
      desc,
      vars,
      el('h4', { class: 'wd-sub', text: 'えらんだもの' }),
      cart,
      tryBtn,
      el('ul', { class: 'wd-notes' }, [
        el('li', { text: '島の物語や投票には影響しません' }),
        el('li', { text: '「無料」の品物は、ボタンを押すとすぐ島に出ます。1つの種類に1つまで（もらいなおすと入れかわります）' }),
        el('li', { text: '支払い確認後、翌日までに反映されます' }),
        el('li', { text: '色や種類は、あとからInstagramのDMで変えられます（無料）' }),
        el('li', { text: 'ほかの人の島民にも贈れます。贈られた人が外してほしいときは、すぐ外します' }),
      ]),
      el('p', { class: 'wd-links' }, [
        el('a', { href: './pages/billing.html', target: '_blank', rel: 'noopener', text: '島の課金について' }), el('span', { text: '・' }),
        el('a', { href: './pages/tokushoho.html', target: '_blank', rel: 'noopener', text: '特定商取引法に基づく表記' }), el('span', { text: '・' }),
        el('a', { href: './pages/refund.html', target: '_blank', rel: 'noopener', text: '返金方針' }),
      ]),
    ]),
  ]);
  root.addEventListener('click', (e) => { if (e.target === root) close(); });
  document.addEventListener('keydown', onKey);
  document.body.append(root);
  refreshPuppet(false);
  render();
  pup.start();
  root.querySelector('.wd-close').focus();
  return { close };
}
