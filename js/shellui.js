// 貝がら（デイリーボーナス）の画面：今日の貝がらを受けとる小窓と、貝がらカード（持っている数・来た日・交換できる飾り）。
import { shellState, claimToday, jstDate } from './shells.js';
import { SHOP, ROOM_ORDER } from './shop.js';
import { decorIcon } from './roomview.js';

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
const shellPic = (cls = 'sh-pic') => { const c = decorIcon('shelf', 'shell', 'white'); c.className = cls; c.setAttribute('aria-hidden', 'true'); return c; };
// 交換できる貝がらの飾り
const shellItems = () => ROOM_ORDER.flatMap((cat) => Object.entries(SHOP[cat].items).filter(([, it]) => it.shells).map(([id, it]) => ({ cat, id, it })));

function modal(id, label, body) {
  document.getElementById(id)?.remove();
  const close = () => { root.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const root = el('div', { id, class: 'wd sh', role: 'dialog', 'aria-label': label }, [el('div', { class: 'wd-card sh-card' }, body(close))]);
  root.addEventListener('click', (e) => { if (e.target === root) close(); });
  document.addEventListener('keydown', onKey);
  document.body.append(root);
  root.querySelector('button')?.focus();
  return { close };
}

// 今日の貝がら（その日はじめて島をひらいたとき）
export function showDailyShell({ onCard } = {}) {
  if (shellState().today) return null;
  return modal('shell-daily', '今日の貝がら', (close) => {
    const out = el('div', { class: 'sh-daily' });
    const draw = (got) => {
      const st = shellState();
      out.replaceChildren(...[
        el('p', { class: 'wd-kicker', text: '今日の貝がら' }),
        el('div', { class: `sh-big${got ? ' is-got' : ''}` }, [shellPic('sh-pic sh-pic-big'), got ? el('span', { class: 'sh-plus', text: '+1' }) : null]),
        got
          ? el('p', { class: 'sh-count' }, [el('b', { text: `${st.count}こ` }), el('span', { text: `（来た日 ${st.visits}日）` })])
          : el('p', { class: 'sh-lead', text: '島をひらいた日は、貝がらが1つもらえます' }),
        got ? el('p', { class: 'sh-lead', text: '貯めた貝がらは、部屋の「貝がらの飾り」と交換できます' }) : null,
        got
          ? el('div', { class: 'sh-actions' }, [
              el('button', { class: 'btn btn-small', type: 'button', text: '交換できる飾りを見る', on: { click: () => { close(); onCard?.(); } } }),
              el('button', { class: 'btn btn-small', type: 'button', text: 'とじる', on: { click: close } }),
            ])
          : el('button', { class: 'wd-buy wd-get sh-take', type: 'button', text: '受けとる', on: { click: () => { claimToday(); draw(true); } } }),
      ].filter(present)); // null を渡すと「null」と出るので、はずす
    };
    draw(false);
    return [out];
  });
}

// 貝がらカード（右上の 🐚 から）
export function openShellCard() {
  return modal('shell-card', '貝がら', (close) => {
    const st = shellState();
    // この7日（日本時間）に来たか
    const week = Array.from({ length: 7 }, (_, k) => jstDate(Date.now() - (6 - k) * 86400e3));
    const wd = ['日', '月', '火', '水', '木', '金', '土'];
    return [
      el('div', { class: 'wd-top' }, [
        el('div', {}, [el('p', { class: 'wd-kicker', text: '毎日もらえる' }), el('h3', { class: 'wd-title', text: '貝がら' })]),
        el('button', { class: 'wd-close', type: 'button', 'aria-label': 'とじる', text: '×', on: { click: close } }),
      ]),
      el('div', { class: 'sh-sum' }, [shellPic('sh-pic sh-pic-mid'), el('p', { class: 'sh-count' }, [el('b', { text: `${st.count}こ` }), el('span', { text: `来た日 ${st.visits}日` })])]),
      el('div', { class: 'sh-week', 'aria-label': 'この7日に来た日' }, week.map((d) => {
        const on = st.days.includes(d), w = new Date(`${d}T00:00:00+09:00`).getUTCDay();
        return el('span', { class: `sh-day${on ? ' is-on' : ''}` }, [el('span', { class: 'sh-wd', text: wd[(w + 1) % 7] }), on ? shellPic('sh-pic sh-pic-day') : el('span', { class: 'sh-dot', text: '·' })]);
      })),
      el('h4', { class: 'wd-sub', text: '交換できる飾り' }),
      el('ul', { class: 'sh-items' }, shellItems().map(({ cat, id, it }) => {
        const ic = decorIcon(cat, id, Object.keys(it.v)[0]);
        ic.className = 'wd-icon';
        return el('li', { class: 'sh-item' }, [ic, el('span', { class: 'sh-item-name' }, [el('b', { text: it.name }), el('span', { text: `${SHOP[cat].label}の飾り` })]), el('span', { class: `sh-cost${st.count >= it.shells ? ' is-ok' : ''}`, text: `貝がら${it.shells}こ` })]);
      })),
      el('p', { class: 'muted sh-how', text: '交換は、島民の詳細の「クジラの部屋」→「部屋を飾る」から。' }),
      el('ul', { class: 'wd-notes' }, [
        el('li', { text: '島をひらいた日（日本時間）ごとに1つ。休んでも減りません' }),
        el('li', { text: '貝がらは、お金では買えません。交換できるのは貝がらの飾りだけです' }),
        el('li', { text: 'この端末に貯まります（端末をかえると、引きつげません）' }),
      ]),
    ];
  });
}
