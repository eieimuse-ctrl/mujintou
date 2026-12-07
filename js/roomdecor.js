// 部屋を飾る（21日目〜）：クジラの部屋の天井・棚・窓に、1つずつ。見た目だけ（部屋の広さ・場所・番号・眠る時間・物語は変わらない）。
// えらぶと、その場で部屋の絵に置いてみられる（試し置き。あなたの画面だけ）。無料の飾りは「無料でもらう」ですぐ部屋に出る。
// ほかは Stripe の購入リンクへ（client_reference_id = CEIL-jelly-pink_<島民番号> など。反映は運用：docs/OPERATIONS.md）。
// 飾りは部屋のなかにだけ出る。クジラの断面図では、どの部屋も同じに見える。
import { SHOP, ROOM_ORDER, itemOf, itemLabel, firstVariant, buyUrl, isFree, hasFree, shellCost } from './shop.js';
import { shellState, spendShells } from './shells.js';
import { supporterKey } from './config.js';
import { claimFreeItem } from './data.js';
import { drawRoom, decorIcon, decorAnimated } from './roomview.js';

const present = (c) => c !== null && c !== undefined && c !== false;
function el(tag, props = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
    else if (v !== null && v !== undefined && v !== false) n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of [].concat(children).filter(present)) n.append(typeof c === 'string' ? document.createTextNode(c) : c);
  return n;
}
const same = (a, b) => !!a && !!b && a.id === b.id && a.v === b.v;

// person：島民。home：いま部屋にいるか。friends：壁の写真の島民。onClaimed()：無料の飾りをもらったとき
export function openRoomDecor({ person, home = false, friends = [], hour = 13, onClaimed }) {
  document.getElementById('room-decor')?.remove();
  const paidOf = () => person.paidItems || {};
  const freeOf = () => person.freeItems || {};
  const owned = person.items || {};
  const sel = Object.fromEntries(ROOM_ORDER.map((c) => [c, owned[c] || null]));
  let cat = 'ceil';
  let night = hour >= 19.3 || hour < 5.2;
  let status = '';
  let busy = false;
  let tick = 0;
  const key = supporterKey(person.id);

  const canvas = el('canvas', { class: 'rd-canvas', role: 'img', 'aria-label': '飾りを置いてみた部屋' });
  const nightBtn = el('button', { class: 'wd-night', type: 'button' });
  const tabs = el('div', { class: 'wd-tabs', role: 'tablist' });
  const items = el('div', { class: 'wd-items' });
  const desc = el('p', { class: 'wd-desc' });
  const vars = el('div', { class: 'wd-vars' });
  const cart = el('div', { class: 'wd-cart' });
  let timer = null;
  const close = () => { clearInterval(timer); root.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };

  const preview = () => ({ ...(person.items || {}), ...Object.fromEntries(ROOM_ORDER.map((c) => [c, sel[c]])) });
  function paint() {
    const it = preview();
    for (const c of ROOM_ORDER) if (!it[c]) delete it[c];
    drawRoom(canvas, { person, items: it, home, hour: night ? 22 : 13, friends, tick });
  }
  function render() {
    tabs.replaceChildren(...ROOM_ORDER.map((c) => el('button', { class: 'wd-tab', type: 'button', role: 'tab', 'aria-selected': String(c === cat), on: { click: () => { cat = c; render(); } } }, [
      el('span', { class: 'wd-tab-name', text: SHOP[c].label }), el('span', { class: 'wd-tab-price', text: hasFree(c) ? `${SHOP[c].price}円・無料あり` : `${SHOP[c].price}円` }),
    ])));
    const S = SHOP[cat];
    const btns = [el('button', { class: 'wd-item wd-none', type: 'button', 'aria-pressed': String(!sel[cat]), on: { click: () => { sel[cat] = null; paint(); render(); } } }, [el('span', { class: 'wd-item-icon wd-item-none', text: 'なし' })])];
    for (const [id, it] of Object.entries(S.items)) {
      const on = sel[cat]?.id === id;
      const mine = paidOf()[cat]?.id === id ? paidOf()[cat] : freeOf()[cat]?.id === id ? freeOf()[cat] : null;
      const v = on ? sel[cat].v : mine ? mine.v : firstVariant(cat, id);
      const icon = decorIcon(cat, id, v);
      icon.className = 'wd-icon';
      btns.push(el('button', { class: 'wd-item', type: 'button', 'aria-pressed': String(on), on: { click: () => { sel[cat] = { id, v }; paint(); render(); } } }, [
        icon,
        el('span', { class: 'wd-item-name', text: it.name }),
        it.shells ? el('span', { class: 'wd-free wd-shell', text: `貝がら${it.shells}` }) : it.free ? el('span', { class: 'wd-free', text: '無料' }) : null,
        paidOf()[cat]?.id === id ? el('span', { class: 'wd-owned', text: '持っている' }) : freeOf()[cat]?.id === id ? el('span', { class: 'wd-owned', text: 'もらった' }) : null,
      ]));
    }
    items.replaceChildren(...btns);
    const cur = sel[cat];
    const it = cur ? itemOf(cat, cur.id) : null;
    desc.textContent = it ? it.note : `${S.label}は、飾らないこともできます`;
    if (it) {
      vars.hidden = false;
      vars.replaceChildren(
        el('span', { class: 'wd-vlabel', text: it.vLabel || '色' }),
        ...Object.entries(it.v).map(([v, [name, sw]]) => {
          const chip = el('button', { class: 'wd-var', type: 'button', 'aria-pressed': String(cur.v === v), on: { click: () => { sel[cat] = { id: cur.id, v }; paint(); render(); } } });
          chip.append(el('span', { class: 'wd-swatch', style: sw === 'rainbow' ? 'background:linear-gradient(90deg,#e8475f,#f6d34a,#57b86b,#3f9ae0,#a77ff0)' : sw === 'check' ? 'background:repeating-conic-gradient(#e8475f 0 25%,#fff 0 50%) 0 0/8px 8px' : `background:${sw}` }));
          chip.append(el('span', { text: name }));
          return chip;
        }),
      );
    } else vars.hidden = true;
    // もらうもの・買うもの
    const lines = [];
    const paid = paidOf(), free = freeOf();
    for (const c of ROOM_ORDER) {
      const s = sel[c];
      if (!s) continue;
      const label = `${SHOP[c].label}：${itemLabel(c, s.id, s.v)}`;
      const nameOf = (x) => itemOf(c, x.id)?.name || '';
      const cost = shellCost(c, s.id);
      if (cost) {
        // 貝がらの飾り：貝がらと交換（同じ飾りの色をかえるだけなら、貝がらはいらない）
        if (same(s, free[c])) { lines.push(el('div', { class: 'wd-line is-owned' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-note', text: paid[c] ? `✓ 交換した（部屋では、買った${nameOf(paid[c])}が出ます）` : '✓ 交換した・部屋に出ています' })])); continue; }
        if (paid[c]) { lines.push(el('div', { class: 'wd-line' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-note', text: `買った${nameOf(paid[c])}があるので、部屋ではそちらが出ます` })])); continue; }
        const recolor = free[c]?.id === s.id;
        const have = shellState().count;
        const can = recolor || have >= cost;
        const btn = el('button', { class: 'wd-buy wd-get', type: 'button', text: busy ? '交換しています…' : recolor ? '色をかえる' : can ? `貝がら${cost}こで交換` : `貝がらが、あと${cost - have}こ` });
        btn.disabled = busy || !can;
        btn.addEventListener('click', async () => {
          if (busy || !(recolor || shellState().count >= cost)) return;
          busy = true; status = ''; render();
          const ok = await claimFreeItem(person, c, s.id, s.v);
          busy = false;
          if (ok) {
            if (!recolor) spendShells(cost);
            status = `${itemLabel(c, s.id, s.v)}と交換しました！ 部屋に出ています`;
            onClaimed?.();
          } else status = 'いまは、交換できませんでした（貝がらは減っていません）。少しあとで、もう一度ためしてね';
          paint(); render();
        });
        lines.push(el('div', { class: 'wd-line' }, [
          el('span', { class: 'wd-line-main' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-sub', text: recolor ? 'いまの飾りの色をかえます' : free[c] ? `いまの${nameOf(free[c])}と入れかわります` : `持っている貝がら：${have}こ` })]),
          btn,
        ]));
        continue;
      }
      if (isFree(c, s.id)) {
        if (same(s, free[c])) { lines.push(el('div', { class: 'wd-line is-owned' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-note', text: paid[c] ? `✓ もらった（部屋では、買った${nameOf(paid[c])}が出ます）` : '✓ もらった・部屋に出ています' })])); continue; }
        if (paid[c]) { lines.push(el('div', { class: 'wd-line' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-note', text: `買った${nameOf(paid[c])}があるので、部屋ではそちらが出ます` })])); continue; }
        const btn = el('button', { class: 'wd-buy wd-get', type: 'button', text: busy ? 'もらっています…' : '無料でもらう' });
        btn.disabled = busy;
        btn.addEventListener('click', async () => {
          if (busy) return;
          busy = true; status = ''; render();
          const ok = await claimFreeItem(person, c, s.id, s.v);
          busy = false;
          if (ok) { status = `${itemLabel(c, s.id, s.v)}をもらいました！ 部屋に出ています`; onClaimed?.(); }
          else status = 'いまは、もらえませんでした。少しあとで、もう一度ためしてね';
          paint(); render();
        });
        lines.push(el('div', { class: 'wd-line' }, [
          el('span', { class: 'wd-line-main' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-sub', text: free[c] ? `いまの${nameOf(free[c])}と入れかわります` : 'すぐ部屋に出ます（みんなに見えます）' })]),
          btn,
        ]));
        continue;
      }
      if (same(s, paid[c])) { lines.push(el('div', { class: 'wd-line is-owned' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-note', text: '✓ 持っている' })])); continue; }
      if (paid[c] && paid[c].id === s.id) { lines.push(el('div', { class: 'wd-line' }, [el('span', { class: 'wd-line-name', text: label }), el('span', { class: 'wd-line-note', text: '色の変更は、InstagramのDMで（無料）' })])); continue; }
      const url = buyUrl(c, s.id, s.v, key);
      const swap = paid[c] ? `買うと、いまの${nameOf(paid[c])}と入れかわります` : free[c] ? `買うと、無料の${nameOf(free[c])}のかわりに部屋に出ます` : '';
      lines.push(el('div', { class: 'wd-line' }, [
        el('span', { class: 'wd-line-main' }, [el('span', { class: 'wd-line-name', text: label }), swap ? el('span', { class: 'wd-line-sub', text: swap }) : null]),
        url ? el('a', { class: 'wd-buy', href: url, target: '_blank', rel: 'noopener', text: `買う ${SHOP[c].price}円` }) : el('span', { class: 'wd-buy is-soon', text: `${SHOP[c].price}円・もうすぐ買えます` }),
      ]));
    }
    if (status) lines.push(el('p', { class: 'wd-status', role: 'status', text: status }));
    cart.replaceChildren(...(lines.length ? lines : [el('p', { class: 'wd-empty', text: '上から選ぶと、ここに出ます' })]));
    const bal = root?.querySelector('.rd-shells');
    if (bal) bal.textContent = `🐚 ${shellState().count}`;
    nightBtn.textContent = night ? '☀ 昼にもどす' : '🌙 夜にしてみる';
    nightBtn.setAttribute('aria-pressed', String(night));
  }
  nightBtn.addEventListener('click', () => { night = !night; paint(); render(); });

  const who = person.anonymous ? person.displayName : `${person.displayName}さん`;
  const root = el('div', { id: 'room-decor', class: 'wd', role: 'dialog', 'aria-label': `${who}の部屋を飾る` }, [
    el('div', { class: 'wd-card' }, [
      el('div', { class: 'wd-top' }, [
        el('div', {}, [el('p', { class: 'wd-kicker', text: '島のお店（見た目だけ）' }), el('h3', { class: 'wd-title', text: `${person.bed}号室を飾る` })]),
        el('span', { class: 'rd-shells', 'aria-label': '持っている貝がら', text: `🐚 ${shellState().count}` }),
        el('button', { class: 'wd-close', type: 'button', 'aria-label': 'とじる', text: '×', on: { click: close } }),
      ]),
      el('div', { class: 'wd-stage rd-stage' }, [canvas, nightBtn]),
      tabs,
      items,
      desc,
      vars,
      el('h4', { class: 'wd-sub', text: 'えらんだもの' }),
      cart,
      el('ul', { class: 'wd-notes' }, [
        el('li', { text: '島の物語や投票には影響しません' }),
        el('li', { text: '部屋の広さや場所は、みんな同じです。飾った部屋は、クジラの断面図で光ります（無料の飾りでも光ります）' }),
        el('li', { text: '「貝がら」の飾りは、毎日もらえる貝がらと交換します（お金では買えません）' }),
        el('li', { text: '「無料」の飾りは、ボタンを押すとすぐ部屋に出ます。1つの場所に1つまで（もらいなおすと入れかわります）' }),
        el('li', { text: '支払い確認後、翌日までに反映されます' }),
        el('li', { text: '色は、あとからInstagramのDMで変えられます（無料）' }),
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
  paint();
  render();
  timer = setInterval(() => { if (decorAnimated(preview()) || home) { tick++; paint(); } }, 700);
  root.querySelector('.wd-close').focus();
  return { close };
}
