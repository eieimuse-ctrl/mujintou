// 画面のDOM部分：ヘッダー、タブ、島民検索・ランキング（と漂流中の人）、年表、投票カード、詳細パネル。
// データ由来の文字列はすべて textContent で入れる（HTMLとして解釈させない）。

import { NAMETAG_BUY_URL, supporterKey } from './config.js';
import { showAt, showLabel, upcomingMap, nextShowOf, setShowRequests } from './show.js';
import { INSTAGRAM_URL, INSTAGRAM_HANDLE, RELATION_TYPES, DEFAULT_RELATION } from './config.js';
import { iconCanvas, islanderPortrait, hydrateIcons } from './pixelart.js';
import { rankIslanders } from './data.js';
import { LANDING } from './terrain.js';
import { openWardrobe, showcaseCanvas } from './wardrobe.js';
import { SHOP_ORDER, itemLabel } from './shop.js';
import { itemIcon } from './petart.js';
import { bedsOpen, assignBeds } from './whalebeds.js';
import { createWhaleView } from './whaleview.js';
import { drawRoom, drawZ, doorIcon, decorAnimated } from './roomview.js';
import { openRoomDecor } from './roomdecor.js';
import { shellState, onShells } from './shells.js';
import { showDailyShell, openShellCard } from './shellui.js';
import { ROOM_ORDER } from './shop.js';

// 子要素に null / undefined / false が来たら飛ばす。
const present = (c) => c !== null && c !== undefined && c !== false;

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) node.addEventListener(ev, fn);
    else if (k === 'data') Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
}

// 中身をまとめて入れ替える。DOM の append / replaceChildren に null を渡すと
// 文字列 "null" が描かれてしまうので、条件つきの子要素は必ず el() かこれを通す。
function fill(node, children) {
  node.replaceChildren(...[].concat(children).filter(present));
}

const $ = (id) => document.getElementById(id);

function formatDeadline(date) {
  try {
    const f = new Intl.DateTimeFormat('ja-JP', { month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Tokyo' });
    return `${f.format(date)}（日本時間）`;
  } catch {
    return date.toISOString();
  }
}

function formatRemaining(ms) {
  if (ms <= 0) return '';
  const min = Math.floor(ms / 60000);
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  if (d > 0) return `あと${d}日${h}時間`;
  if (h > 0) return `あと${h}時間${m}分`;
  return `あと${Math.max(1, m)}分`;
}

// "2026-11-17" → "11/17"
const monthDay = (ymd) => {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(ymd || '');
  return m ? `${Number(m[1])}/${Number(m[2])}` : '';
};

export function createUI({ onSelectIslander, onSelectDrifter, onCloseDetail, onSheetChange, onRecenter, onLabels, onSound, onTryOn, onItemsChanged, now = () => Date.now() }) {
  const body = document.body;
  const panel = $('panel');
  const sheet = $('sheet');
  const views = {
    islanders: $('view-islanders'),
    chronicle: $('view-chronicle'),
    vote: $('view-vote'),
    detail: $('view-detail'),
    whale: $('view-whale'),
    room: $('view-room'),
  };
  const tabs = [...document.querySelectorAll('#tabs [data-tab]')];
  const desktop = window.matchMedia('(min-width: 900px)');

  let state = null;
  let islanders = [];
  let ranked = [];
  let drifters = []; // 漂流中の人（まだ漂着していない）
  let portraitFor = (p) => islanderPortrait(p);
  let drifterPortraitFor = (p) => islanderPortrait(p);
  let currentView = 'islanders';
  let returnView = null; // 詳細を閉じたときに戻る先（null ならシートを閉じる）
  let selected = -1;
  let selectedDrifter = -1;
  let nowLine = null;
  let nowKey = '';
  let voteTimer = null;
  let bedOrder = []; // 部屋の番号の順に並べた島民の位置（whalebeds.js）
  let lastBuilding = null; // 最後に開いた建物
  // クジラの中（断面図・部屋）を行き来したときの「もどる」先。{ kind: 'detail'|'building'|'whale'|'room', i, b }
  let navStack = [];
  let pendingNav = null; // 部屋から島民の詳細を開くとき、もどる先として積む
  let whaleFocus = -1, roomIndex = -1;
  let live = null; // main.js から：{ presence(i, t), status(i, t), hour() }（島のいまの動き）
  let visitsById = new Map();
  let shellChipWired = false; // お部屋訪問（data/visits.json）：島民ID → 訪問した日（動画の日目）の一覧
  let roomTimer = null;
  let whaleTimer = null; // 断面図の動く光と、いま部屋にいる人の明かり
  const inView = (v) => v === 'detail' || v === 'whale' || v === 'room';

  hydrateIcons();

  // ---- シートとタブ ----------------------------------------------------------
  function isSheetOpen() {
    return desktop.matches || body.dataset.sheet === 'open';
  }

  function setSheet(open) {
    const before = body.dataset.sheet;
    body.dataset.sheet = open ? 'open' : 'closed';
    if (before !== body.dataset.sheet) onSheetChange?.();
  }

  function setView(name, { open = true } = {}) {
    currentView = name;
    panel.dataset.view = name;
    for (const [k, v] of Object.entries(views)) v.hidden = k !== name;
    const tabName = inView(name) ? 'islanders' : name;
    if (name !== 'room' && roomTimer) { clearInterval(roomTimer); roomTimer = null; }
    if (name !== 'whale' && whaleTimer) { clearInterval(whaleTimer); whaleTimer = null; }
    for (const t of tabs) {
      const active = open || desktop.matches ? t.dataset.tab === tabName : t.dataset.tab === 'island';
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    setSheet(open);
    sheet.scrollTop = 0;
  }

  for (const t of tabs) {
    t.addEventListener('click', () => {
      const name = t.dataset.tab;
      navStack = [];
      if (name === 'island') {
        setView(inView(currentView) ? 'islanders' : currentView, { open: false });
        if (selected >= 0 || selectedDrifter >= 0) closeDetail(true);
        return;
      }
      if (inView(currentView) && (selected >= 0 || selectedDrifter >= 0)) {
        selected = -1;
        selectedDrifter = -1;
        onCloseDetail?.();
      }
      setView(name);
    });
  }
  desktop.addEventListener?.('change', () => {
    setView(currentView, { open: body.dataset.sheet === 'open' });
    onSheetChange?.();
  });

  $('recenter').addEventListener('click', () => onRecenter?.());
  // 名札の表示／非表示（端末に覚えておく。保存できない環境でも動くように）
  const LABELS_KEY = 'mujintou.labels';
  let labelsOn = true;
  try { labelsOn = localStorage.getItem(LABELS_KEY) !== 'off'; } catch { /* 保存できない環境 */ }
  const labelsBtn = $('labels-toggle');
  const applyLabels = () => {
    labelsBtn.setAttribute('aria-pressed', String(labelsOn));
    onLabels?.(labelsOn);
  };
  labelsBtn.addEventListener('click', () => {
    labelsOn = !labelsOn;
    try { localStorage.setItem(LABELS_KEY, labelsOn ? 'on' : 'off'); } catch { /* 保存できない環境 */ }
    applyLabels();
    toast(labelsOn ? '名札を表示します' : '名札を消しました（タップした人の名札は出ます）');
  });
  queueMicrotask(applyLabels);
  // 音（端末に覚えておく。ブラウザの決まりで、最初の1回は画面を押してから鳴る）
  const SOUND_KEY = 'mujintou.sound';
  let soundOn = false;
  try { soundOn = localStorage.getItem(SOUND_KEY) === 'on'; } catch { /* 保存できない環境 */ }
  const soundBtn = $('sound-toggle');
  const applySound = (fromTap) => {
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    soundBtn.querySelector('.sound-icon').textContent = soundOn ? '🔊' : '🔇';
    onSound?.(soundOn, fromTap);
  };
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch { /* 保存できない環境 */ }
    applySound(true);
    toast(soundOn ? '音を出します（ステージに近づくと出し物の音）' : '音を消しました');
  });
  queueMicrotask(() => applySound(false));
  $('vote-chip').addEventListener('click', () => setView('vote'));

  // ---- ヘッダー --------------------------------------------------------------
  function renderHeader() {
    $('island-name').textContent = state.islandName;
    document.title = state.islandName;
    $('day-chip').textContent = `${state.day}日目`;
    $('pop-chip').textContent = `島民 ${islanders.length}人`;
    // 漂流中の人がいるときだけ（投票のチップと同じ段の右はし）
    const driftChip = $('drift-chip');
    driftChip.hidden = !drifters.length;
    driftChip.textContent = `漂流中 ${drifters.length}人`;
    body.classList.toggle('has-drifters', drifters.length > 0);
    renderLikes();
  }

  // 島のいいね合計（全投稿）。節目（goals）に目盛り。タップで、次のごほうびまでの数
  function renderLikes() {
    const L = state.likes;
    const bar = $('like-bar');
    bar.hidden = !L;
    if (!L) return;
    bar.querySelector('.like-fill').style.width = `${Math.min(100, (L.total / L.max) * 100)}%`;
    bar.querySelector('.like-num').textContent = `${L.total} / ${L.max}`;
    bar.querySelector('.like-ticks').replaceChildren(...L.goals.filter((g) => g.at < L.max).map((g) => {
      const t = el('span', { class: `like-tick${L.total >= g.at ? ' is-done' : ''}` });
      t.style.left = `calc(${(g.at / L.max) * 100}% - 1px)`;
      return t;
    }));
  }
  $('like-bar').addEventListener('click', () => {
    const L = state.likes;
    if (!L) return;
    const next = L.goals.find((g) => L.total < g.at);
    const done = L.goals.filter((g) => L.total >= g.at).map((g) => g.label);
    toast(next ? `島のいいね合計 ${L.total}。あと${next.at - L.total}で「${next.label}」！（全投稿のいいねの合計）` : `島のいいね合計 ${L.total}。ごほうびは全部達成！`, 5000);
    if (done.length && next) setTimeout(() => toast(`達成：${done.join('、')}`, 3500), 5100);
  });

  // ---- 島民：検索とランキング（上に「漂流中」の人） ----------------------------------
  const searchInput = $('search');
  const listEl = $('islander-list');
  const listMeta = $('list-meta'); // 検索したときの件数（島民と漂流者をあわせて）
  const islanderMeta = $('islander-meta'); // ランキングの見出し
  const driftGroup = $('drifter-group');
  const driftMeta = $('drifter-meta');
  const driftList = $('drifter-list');

  function matches(p, q) {
    if (!q) return true;
    const hay = p.anonymous ? p.displayName : `${p.name}\n${p.id}\n${p.job || ''}`;
    return hay.toLowerCase().includes(q);
  }

  const query = () => searchInput.value.trim().toLowerCase().replace(/^@/, '');

  // 漂流中の人（名前＋「漂流中」チップ＋漂流開始日）。押すと海の上のその人へ寄る
  function renderDrifters(q) {
    const rows = drifters.map((p, index) => ({ p, index })).filter((e) => matches(e.p, q));
    driftGroup.hidden = !rows.length;
    driftList.replaceChildren();
    if (!rows.length) return rows;
    driftMeta.textContent = `漂流中 ${rows.length}人・次の動画で島に漂着します`;
    for (const { p, index } of rows) {
      const since = monthDay(p.since);
      const row = el(
        'button',
        { class: 'islander-row drifter-row', type: 'button', 'aria-label': `${p.displayName}、漂流中${since ? `、${since}から` : ''}。海で探す`, on: { click: () => onSelectDrifter?.(index, { fromList: true }) } },
        [
          el('span', { class: 'portrait-wrap portrait-sea' }, drifterPortraitFor(p, index)),
          el('span', { class: 'who' }, [
            el('span', { class: 'who-name' }, [el('span', { text: p.displayName }), el('span', { class: 'tag tag-drift', text: '漂流中' }), p.sample ? el('span', { class: 'tag tag-sample', text: 'サンプル' }) : null]),
            el('span', { class: 'who-sub', text: p.anonymous ? '沖をただよっている' : `@${p.id}` }),
          ]),
          since ? el('span', { class: 'drift-since' }, [el('span', { text: '漂流開始' }), el('b', { text: since })]) : el('span'),
        ],
      );
      driftList.append(el('li', {}, row));
    }
    return rows;
  }

  // ステージの出演予定（24時間以内）。ステージが建っているときだけ
  const hasStage = () => (state?.buildings || []).some((b) => b.type === 'stage');
  function hmDay(ms) {
    const d = new Date(ms + 9 * 3600000), n = new Date(now() + 9 * 3600000);
    const hm = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
    return d.getUTCDate() === n.getUTCDate() ? hm : `あした ${hm}`;
  }
  function stageNote(s) {
    if (!s) return '';
    return s.start <= now() ? `いまステージに出演中（${s.label}）` : `ステージ出演 ${hmDay(s.start)}〜（${s.label}）`;
  }
  let upCache = { slot: null, map: null };
  function upcoming() {
    const t = now(), slot = Math.floor(t / 900000);
    if (upCache.slot !== slot || upCache.n !== islanders.length) upCache = { slot, n: islanders.length, map: upcomingMap(islanders, state.day, t, 24) };
    return upCache.map;
  }

  function renderList() {
    const q = query();
    const drifting = renderDrifters(q);
    const rows = ranked.filter((e) => matches(e.p, q));
    listEl.replaceChildren();
    listMeta.textContent = q ? `「${searchInput.value.trim()}」の検索結果：${rows.length + drifting.length}人` : '';
    listMeta.hidden = !q;
    // ランキングの見出し。検索中は、漂流者もヒットしたときだけ「島民 N人」で区切る
    islanderMeta.textContent = q ? (drifting.length && rows.length ? `島民 ${rows.length}人` : '') : islanders.length ? `在住日数ランキング（全${islanders.length}人）` : '';
    if (!rows.length) {
      if (q && drifting.length) return; // 漂流者だけヒットした
      const notFound = q && islanders.length + drifters.length > 0;
      listEl.append(
        el('li', { class: 'empty' }, [
          el('p', { class: 'empty-title', text: notFound ? (drifters.length ? 'その名前の島民・漂流者は見つかりませんでした' : 'その名前の島民は見つかりませんでした') : 'まだ島民はいません' }),
          el('p', {
            text: notFound
              ? `まだ島に届いていないのかもしれません。Instagram（@${INSTAGRAM_HANDLE}）をフォローした人は、まず島の沖を漂流し、動画の更新にあわせてこの島に漂着します。`
              : `Instagram（@${INSTAGRAM_HANDLE}）をフォローすると、この島に漂着します。名簿は動画の更新にあわせて反映されます。`,
          }),
        ]),
      );
      return;
    }
    const up = q && hasStage() ? upcoming() : null; // 名前で探したとき：24時間以内の出演予定
    const rowEl = (e) => {
      const p = e.p;
      const rank = el('span', { class: `rank rank-${Math.min(e.rank, 4)}` }, [e.rank <= 3 ? iconCanvas('crown', e.rank === 2 ? { C: '#c3c8d4', L: '#ffffff' } : e.rank === 3 ? { C: '#d08a4e', L: '#f3c9a0' } : undefined) : null, el('span', { text: `${e.rank}位` })]);
      const row = el(
        'button',
        { class: 'islander-row', type: 'button', 'aria-label': `${p.displayName}、${p.job}、在住${p.days}日、${e.rank}位。島で探す`, on: { click: () => onSelectIslander?.(e.index, { fromList: true }) } },
        [
          rank,
          petSlot(p, el('span', { class: 'portrait-wrap' }, portraitFor(p, e.index))),
          el('span', { class: 'who' }, [
            el('span', { class: 'who-name' }, [el('span', { class: p.supporter ? 'name-supporter' : '', text: p.displayName }), p.sample ? el('span', { class: 'tag tag-sample', text: 'サンプル' }) : null]),
            el('span', { class: 'who-sub', text: p.anonymous ? p.job : `@${p.id}・${p.job}` }),
            up && up.has(e.index) ? el('span', { class: 'who-stage', text: `🎤 ${stageNote(up.get(e.index))}` }) : null,
          ]),
          el('span', { class: 'days' }, [el('b', { text: String(p.days) }), el('span', { text: '日' })]),
        ],
      );
      return el('li', {}, row);
    };
    // 千人をこえるので、一覧は見えているぶんだけ作る（下までスクロールすると続きを足す）
    const LIST_CHUNK = 40;
    let shown = 0;
    const more = el('li', { class: 'list-more', 'aria-hidden': 'true' });
    listEl.append(more);
    const near = () => more.isConnected && more.getBoundingClientRect().top < sheet.getBoundingClientRect().bottom + 900;
    const addChunk = () => {
      const frag = document.createDocumentFragment();
      const end = Math.min(rows.length, shown + LIST_CHUNK);
      for (; shown < end; shown++) frag.append(rowEl(rows[shown]));
      more.before(frag);
      if (shown >= rows.length) { listObserver?.disconnect(); listObserver = null; more.remove(); }
    };
    addChunk();
    listObserver?.disconnect();
    listObserver = null;
    if (shown < rows.length && 'IntersectionObserver' in window) {
      listObserver = new IntersectionObserver((entries) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        let guard = 0;
        do addChunk(); while (shown < rows.length && near() && ++guard < 20);
      }, { root: sheet, rootMargin: '0px 0px 900px 0px' });
      listObserver.observe(more);
    } else while (shown < rows.length) addChunk(); // 古い端末は全部
  }
  let listObserver = null;

  searchInput.addEventListener('input', renderList);
  $('search-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const q = query();
    if (!q) return;
    // 一覧の上から順に（漂流中の人 → 島民）
    const d = drifters.findIndex((p) => matches(p, q));
    const hit = d < 0 ? ranked.find((e) => matches(e.p, q)) : null;
    if (d >= 0 || hit) searchInput.blur();
    if (d >= 0) onSelectDrifter?.(d, { fromList: true });
    else if (hit) onSelectIslander?.(hit.index, { fromList: true });
  });

  // ---- 島のいま（拠点と、島民の行動範囲） ----------------------------------------
  // 行動範囲は運営が開け閉めするものではなく、住民の投票で広がるもの。範囲の外は「自然の障壁」として説明する。
  const districtName = (id) => state.districts.find((d) => d.id === id)?.name || id;

  function renderIslandNow() {
    const inside = state.districts.filter((d) => d.inRange);
    const outside = state.districts.filter((d) => !d.inRange);
    const b = state.base;
    fill($('island-now'), [
      el('h3', { class: 'now-title', text: '島のいま' }),
      el('dl', { class: 'now-list' }, [
        el('div', {}, [
          el('dt', { text: '拠点' }),
          el('dd', {}, b ? [el('b', { text: b.name }), b.decidedDay ? el('span', { text: `（${b.decidedDay}日目に住民の投票で決定）` }) : null] : [el('b', { text: 'まだ決まっていない' }), el('span', { text: `（いまは${LANDING.name}が集まり場）` })]),
        ]),
        el('div', {}, [
          el('dt', { text: '行動範囲' }),
          el('dd', {}, [el('b', { text: inside.map((d) => d.name).join('・') || '—' }), ...inside.filter((d) => d.expandedDay).map((d) => el('span', { class: 'now-expanded', text: `${d.name}は${d.expandedDay}日目から` }))]),
        ]),
        state.forestRoad
          ? el('div', {}, [
              el('dt', { text: '森の道づくり' }),
              el('dd', {}, [
                state.forestRoad.open
                  ? el('b', { text: `${state.forestRoad.label}まで開通` })
                  : el('b', { text: `${Math.min(state.forestRoad.count, state.forestRoad.need)}／${state.forestRoad.need}人` }),
                el('span', { text: state.forestRoad.open ? '（松明を持って、みんなで森へ入った）' : state.forestRoad.count >= state.forestRoad.need ? `（${state.forestRoad.label}まで道がつながった）` : `（${state.forestRoad.label}まで、木が${state.forestRoad.need}本。島民1人が1本ずつ切りひらく。あと${state.forestRoad.need - state.forestRoad.count}人）` }),
              ]),
            ])
          : null,
        outside.length
          ? el('div', {}, [
              el('dt', { text: '範囲の外' }),
              el(
                'dd',
                {},
                el(
                  'ul',
                  { class: 'now-barriers' },
                  outside.map((d) => el('li', {}, [el('b', { text: d.name }), el('span', { text: d.barrier })])),
                ),
              ),
            ])
          : null,
      ]),
      el('p', { class: 'now-note', text: outside.length ? `${outside.map((d) => d.name).join('や')}へ行くかどうかは、住民の投票で決まります。` : '島じゅうが、島民の行動範囲になりました。' }),
    ]);
  }

  // ---- 年表 ------------------------------------------------------------------
  function renderChronicle() {
    const root = $('chronicle-list');
    root.replaceChildren();
    if (!state.chronicle.length) {
      root.append(el('li', { class: 'empty' }, el('p', { text: 'まだ出来事がありません。島の出来事は、動画の更新にあわせてここに記録されます。' })));
      return;
    }
    for (const c of state.chronicle) {
      root.append(
        el('li', { class: `chron${c.expands.length ? ' chron-expand' : ''}` }, [
          el('div', { class: 'chron-head' }, [el('span', { class: 'chip chip-day', text: `${c.day}日目` }), c.date ? el('time', { datetime: c.date, text: c.date.replaceAll('-', '/') }) : null]),
          el('h3', { text: c.title }),
          c.text ? el('p', { text: c.text }) : null,
          c.expands.length ? el('p', { class: 'chron-range' }, [el('span', { class: 'chron-range-label', text: '行動範囲が広がった' }), el('b', { text: c.expands.map(districtName).join('・') })]) : null,
          c.vote && (c.vote.question || c.vote.adopted)
            ? el('div', { class: 'chron-vote' }, [
                el('span', { class: 'chron-vote-label' }, [iconCanvas('vote'), el('span', { text: '採用された投票結果' })]),
                c.vote.question ? el('span', { class: 'chron-vote-q', text: c.vote.question }) : null,
                el('strong', { text: c.vote.adopted ? `→ ${c.vote.adopted}` : '' }),
                c.vote.note ? el('span', { class: 'chron-vote-note', text: c.vote.note }) : null,
              ])
            : null,
        ]),
      );
    }
  }

  // ---- 投票カード ------------------------------------------------------------
  function voteStatus(v) {
    const passed = v.deadline && now() > v.deadline.getTime();
    if (v.status === 'closed') return { key: 'closed', label: '終了' };
    if (v.status === 'counting' || passed) return { key: 'counting', label: '集計中' };
    return { key: 'open', label: '受付中' };
  }

  function renderVote() {
    const root = $('vote-card');
    const chip = $('vote-chip');
    root.replaceChildren();
    const v = state.currentVote;
    const dot = document.querySelector('#tabs [data-tab="vote"] .tab-dot');
    if (!v) {
      chip.hidden = true;
      if (dot) dot.hidden = true;
      root.append(el('div', { class: 'empty' }, [el('p', { class: 'empty-title', text: 'いま受付中の投票はありません' }), el('p', { text: '次のお題は、次の動画で発表されます。' })]));
      return;
    }
    const st = voteStatus(v);
    chip.hidden = st.key !== 'open';
    if (dot) dot.hidden = st.key !== 'open';
    $('vote-chip-text').textContent = v.question;

    const remaining = v.deadline ? formatRemaining(v.deadline.getTime() - now()) : '';
    const url = v.postUrl || INSTAGRAM_URL;
    const free = !v.options.length; // 選択肢のないお題＝自由コメント
    // 結果メモ・説明・締切は無いことがあるので fill() で入れる（append だと null が "null" と描かれる）
    fill(root, [
      el('div', { class: 'vote-head' }, [el('span', { class: `chip chip-${st.key}`, text: st.label }), el('span', { class: 'vote-kicker', text: '現在の投票お題' })]),
      el('h3', { class: 'vote-q', text: v.question }),
      v.description ? el('p', { class: 'vote-desc', text: v.description }) : null,
      free ? null : el(
        'ol',
        { class: 'vote-options' },
        v.options.map((o) =>
          el('li', { class: v.result && v.result.key === o.key ? 'is-adopted' : '' }, [
            el('span', { class: 'opt-key', text: o.key }),
            el('span', { class: 'opt-body' }, [el('b', { text: o.label }), o.note ? el('span', { text: o.note }) : null]),
            v.result && v.result.key === o.key ? el('span', { class: 'tag tag-adopted', text: '採用' }) : null,
          ]),
        ),
      ),
      v.deadline
        ? el('p', { class: 'vote-deadline' }, [
            el('span', { class: 'vote-deadline-label', text: '締切' }),
            el('time', { datetime: v.deadline.toISOString(), text: formatDeadline(v.deadline) }),
            st.key === 'open' && remaining ? el('b', { class: 'vote-remaining', text: remaining }) : null,
            st.key === 'counting' ? el('b', { class: 'vote-remaining', text: '締め切りました。結果は次の動画で発表' }) : null,
          ])
        : null,
      v.result?.note ? el('p', { class: 'vote-result-note', text: v.result.note }) : null,
      el('div', { class: 'vote-how' }, [
        el('p', { class: 'vote-how-title', text: '投票はInstagramのコメントで' }),
        el('p', { text: 'このアプリの中では投票できません。次の手順で参加してください。' }),
        // 選択肢あり＝コメントの件数が一番多い案を採用／選択肢なし（自由コメント）＝いいねが一番多いコメントを採用
        el('ol', {}, free
          ? [el('li', { text: `Instagram（@${INSTAGRAM_HANDLE}）の最新の投稿をひらく` }), el('li', { text: '自由に案をコメントする' }), el('li', { text: 'いいなと思うコメントに、いいねする' }), el('li', { text: 'いいねが一番多いコメントが採用されます（同じ数なら、先に書かれたもの）' })]
          : [el('li', { text: `Instagram（@${INSTAGRAM_HANDLE}）の最新の投稿をひらく` }), el('li', { text: `えらんだ案（${v.options.map((o) => o.key).join('・')}）をコメントする` }), el('li', { text: 'コメントが一番多い案が採用されます' })]),
        st.key === 'open' ? el('a', { class: 'btn btn-primary', href: url, target: '_blank', rel: 'noopener noreferrer', text: 'Instagramで投票する' }) : el('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener noreferrer', text: 'Instagramをひらく' }),
      ]),
    ]);
  }

  // ---- 詳細パネル ------------------------------------------------------------
  function detailHeader(titleNode) {
    // クジラの中（断面図・部屋）から来たときは、そこへもどる
    const back = navStack.length
      ? el('button', { class: 'btn btn-small', type: 'button', text: '‹ もどる', on: { click: () => navBack() } })
      : returnView ? el('button', { class: 'btn btn-small', type: 'button', text: '‹ 一覧へ', on: { click: () => closeDetail() } }) : el('span');
    return el('div', { class: 'detail-head' }, [
      back,
      titleNode,
      el('button', { class: 'icon-btn', type: 'button', 'aria-label': '閉じる', on: { click: () => closeDetail(true) } }, iconCanvas('close')),
    ]);
  }

  // 名札を飾る（200円・見た目だけ）。匿名の島民とサンプルには出さない
  // 一覧のアイコンに、ペットを小さく添える
  function petSlot(p, wrap) {
    if (!p.items?.pet) return wrap;
    const ic = itemIcon('pet', p.items.pet.id, p.items.pet.v);
    ic.className = 'pet-badge';
    return el('span', { class: 'portrait-slot' }, [wrap, ic]);
  }
  // 持ち物（お店の品物）の一覧
  const itemsText = (p) => SHOP_ORDER.filter((c) => p.items?.[c]).map((c) => itemLabel(c, p.items[c].id, p.items[c].v)).join('・');
  // 着せかえの入口（試着はだれでも。買うのはその姿のまま）
  function wardrobeBox(p, index) {
    if (p.anonymous || p.sample) return null;
    return el('button', { class: 'wd-open', type: 'button', on: { click: () => openWardrobe({ person: p, onTry: (items) => onTryOn?.(index, items), onClaimed: () => { onItemsChanged?.(index); if (selected === index && currentView === 'detail') showIslander(index); } }) } }, [
      el('span', { class: 'wd-open-icons', 'aria-hidden': 'true' }, [itemIcon('pet', 'chick', 'yellow'), itemIcon('pet', 'cat', 'tora'), itemIcon('pet', 'dog', 'shiba')]),
      el('span', { class: 'wd-open-main' }, [el('b', { text: '着せかえ・ペット' }), el('span', { text: p.items ? '持ち物を見る・ほかも試す' : 'ヒヨコと子ガメは無料。ネコや風船も試せる' })]),
      el('span', { class: 'wd-open-go', 'aria-hidden': 'true', text: '›' }),
    ]);
  }

  function nametagBox(p) {
    if (p.anonymous || p.sample) return null;
    if (p.supporter) return el('div', { class: 'nametag-box is-done' }, [el('p', { class: 'nametag-done', text: 'この島民の名札は、金色に飾られています' })]);
    const url = `${NAMETAG_BUY_URL}?client_reference_id=${encodeURIComponent(supporterKey(p.id))}`;
    return el('div', { class: 'nametag-box' }, [
      el('a', { class: 'nametag-buy', href: url, target: '_blank', rel: 'noopener', text: '名札を飾る（200円）' }),
      el('p', { class: 'nametag-note', text: '島の物語や投票には影響しません' }),
      el('p', { class: 'nametag-note', text: '支払い確認後、翌日までに反映されます' }),
      el('p', { class: 'nametag-links' }, [el('a', { href: './pages/billing.html', target: '_blank', rel: 'noopener', text: '島の課金について' }), el('span', { text: '・' }), el('a', { href: './pages/tokushoho.html', target: '_blank', rel: 'noopener', text: '特定商取引法に基づく表記' }), el('span', { text: '・' }), el('a', { href: './pages/refund.html', target: '_blank', rel: 'noopener', text: '返金方針' })]),
    ]);
  }

  // ---- クジラの中の部屋（21日目〜） ------------------------------------------------
  // いま部屋にいるか（お昼寝中・夜は眠っている）。島のいまの動きと同じ（js/adventure.js）
  const presenceOf = (i, t = now()) => { try { return live?.presence(i, t) || null; } catch { return null; } };
  const isHome = (i, t = now()) => presenceOf(i, t)?.phase === 'inside';
  const roomLabel = (p) => `${p.bed}号室`;
  const whoOf = (p) => (p.anonymous ? p.displayName : `${p.displayName}さん`);
  function homeLine(i, t = now()) {
    const a = presenceOf(i, t);
    if (a && a.phase === 'inside') return a.night ? 'いま部屋で眠っている' : 'いま部屋でお昼寝中';
    if (a && a.bed && (a.phase === 'down' || a.phase === 'toDoor' || a.phase === 'goMain' || a.phase === 'board' || a.phase === 'crossOut')) return 'いま部屋へ帰るところ';
    return 'いまは、おでかけ中';
  }
  // 島民の詳細：自分の部屋への入口
  function bedBox(p, index) {
    if (!state || !bedsOpen(state.day) || !p.bed) return null;
    return el('button', { class: 'bed-open', type: 'button', 'aria-label': `クジラの部屋、${roomLabel(p)}。部屋のなかを見る`, on: { click: () => showRoom(index) } }, [
      el('span', { class: 'bed-open-icon', 'aria-hidden': 'true' }, doorIcon(p.anonymous ? '#cfc6b0' : p.color)),
      el('span', { class: 'bed-open-main' }, [el('b', { text: `クジラの部屋　${roomLabel(p)}` }), el('span', { class: 'bed-home', text: homeLine(index) })]),
      el('span', { class: 'bed-open-go', 'aria-hidden': 'true', text: '›' }),
    ]);
  }

  // もどる先：いまの画面を積む／取り出す
  function currentNav() {
    if (currentView === 'detail') return selected >= 0 ? { kind: 'detail', i: selected } : lastBuilding ? { kind: 'building', b: lastBuilding } : null;
    if (currentView === 'whale') return { kind: 'whale', i: whaleFocus };
    if (currentView === 'room') return { kind: 'room', i: roomIndex };
    return null;
  }
  function pushNav() {
    const n = currentNav();
    if (n) navStack.push(n);
    if (navStack.length > 30) navStack.shift();
  }
  function navBack() {
    const n = navStack.pop();
    if (!n) return closeInside();
    if (n.kind === 'detail') { pendingNav = null; showIslander(n.i, { keepNav: true }); }
    else if (n.kind === 'building') showBuilding(n.b, { keepNav: true });
    else if (n.kind === 'whale') showWhale(n.i, { push: false });
    else if (n.kind === 'room') showRoom(n.i, { push: false });
  }
  function closeInside() {
    navStack = [];
    selected = -1;
    selectedDrifter = -1;
    nowLine = null;
    setView(returnView || 'islanders', { open: false });
    returnView = null;
    onCloseDetail?.();
  }
  function insideHeader(kicker) {
    return el('div', { class: 'detail-head' }, [
      navStack.length ? el('button', { class: 'btn btn-small', type: 'button', text: '‹ もどる', on: { click: () => navBack() } }) : el('span'),
      el('span', { class: 'detail-kicker', text: kicker }),
      el('button', { class: 'icon-btn', type: 'button', 'aria-label': '閉じる', on: { click: () => closeInside() } }, iconCanvas('close')),
    ]);
  }

  // クジラの断面図。focus は光らせる島民の位置（-1 なら光らせない）。部屋をタップすると、その部屋へ
  const whaleView = createWhaleView({ onSelect: (i) => showRoom(i) });
  function showWhale(focus = -1, { push = true } = {}) {
    if (!state || !bedsOpen(state.day)) return;
    if (!inView(currentView)) { navStack = []; returnView = isSheetOpen() ? currentView : null; }
    else if (push) pushNav();
    whaleFocus = focus;
    const n = islanders.length;
    fill(views.whale, [
      insideHeader('クジラの中'),
      el('h3', { class: 'whale-title', text: '島民みんなの部屋' }),
      el('p', { class: 'whale-lead', text: '口から入ると、流れ着いた順に部屋が並んでいます。' }),
      whaleView.info,
      whaleView.scroller,
      el('p', { class: 'whale-ends' }, [el('span', { text: '← 口のほう（1号室）' }), el('span', { text: `しっぽのほう（${n}号室）→` })]),
      el('p', { class: 'muted whale-hint', text: '明かりのついた部屋は、いま部屋にいる人（昼は3割くらいがお昼寝、夜は8割くらいが眠りに帰ってきます）。色の光は、飾った部屋。自分の部屋は、島民の検索 → 詳細の「クジラの部屋」から。' }),
    ]);
    setView('whale');
    whaleView.render(islanders, bedOrder, focus, (i) => isHome(i));
    if (whaleTimer) clearInterval(whaleTimer);
    let wt = 0;
    whaleTimer = setInterval(() => {
      if (currentView !== 'whale') return;
      wt++;
      if (wt % 40 === 0) whaleView.refresh(islanders, bedOrder, (i) => isHome(i)); // 30秒ごとに、明かりをいまにあわせる
      whaleView.tick(wt);
    }, 700);
  }

  // 部屋のなか
  const roomCanvas = document.createElement('canvas');
  roomCanvas.className = 'room-canvas';
  roomCanvas.setAttribute('role', 'img');
  let roomTick = 0;
  let roomBase = { key: '', cv: document.createElement('canvas') }; // 部屋の絵（Zzz 以外）。変わったときだけ描きなおす
  function friendsOf(p) {
    const byId = new Map(islanders.map((q, i) => [q.id, i]));
    return (p.relationships || [])
      .filter((r) => r.type === 'friend' || r.type === 'mutual' || r.type === 'family')
      .map((r) => ({ r, q: islanders[byId.get(r.id)] }))
      .filter((x) => x.q && !x.q.anonymous)
      .sort((a, b) => b.r.affinity - a.r.affinity)
      .slice(0, 3)
      .map((x) => x.q);
  }
  function paintRoom() {
    const p = islanders[roomIndex];
    if (!p) return;
    const a = presenceOf(roomIndex);
    const home = a?.phase === 'inside';
    const hour = live?.hour ? live.hour() : new Date().getHours() + new Date().getMinutes() / 60;
    // 動く飾りがあるときは毎回描く。ないときは、変わったときだけ
    const key = `${roomIndex}|${home}|${Math.floor(hour * 6)}|${JSON.stringify(p.items || null)}|${decorAnimated(p.items) ? roomTick : ''}`;
    if (key !== roomBase.key) { roomBase.key = key; drawRoom(roomBase.cv, { person: p, home, night: !!a?.night, hour, friends: friendsOf(p), tick: decorAnimated(p.items) ? roomTick : null }); }
    roomCanvas.width = roomBase.cv.width; roomCanvas.height = roomBase.cv.height;
    roomCanvas.getContext('2d').drawImage(roomBase.cv, 0, 0);
    if (home) drawZ(roomCanvas, roomTick, hour);
    roomCanvas.setAttribute('aria-label', `${roomLabel(p)}、${whoOf(p)}の部屋。${home ? (a.night ? 'ハンモックで眠っています' : 'ハンモックでお昼寝中です') : 'いまは、おでかけ中で、ハンモックは空です'}`);
    const st = views.room.querySelector('.room-status');
    if (st) {
      const text = home ? a.text : (() => { const s0 = live?.status ? live.status(roomIndex, now()) : null; return s0 && s0.text ? `おでかけ中：${s0.text}` : 'いまは、おでかけ中'; })();
      if (st.textContent !== text) st.textContent = text;
    }
  }
  function showRoom(i, { push = true } = {}) {
    const p = islanders[i];
    if (!p || !state || !bedsOpen(state.day) || !p.bed) return;
    if (!inView(currentView)) { navStack = []; returnView = isSheetOpen() ? currentView : null; }
    else if (push) pushNav();
    roomIndex = i;
    const prev = bedOrder[p.bed - 2], next = bedOrder[p.bed];
    const nb = (j, label) => (j === undefined ? el('span') : el('button', { class: 'btn btn-small', type: 'button', text: label, on: { click: () => showRoom(j, { push: false }) } }));
    const decorNames = ROOM_ORDER.filter((c) => p.items?.[c]).map((c) => itemLabel(c, p.items[c].id, p.items[c].v));
    const visited = visitsById.get(p.id) || [];
    fill(views.room, [
      insideHeader('クジラの部屋'),
      el('h3', { class: 'room-title' }, [el('b', { text: roomLabel(p) }), el('span', { text: `　${whoOf(p)}の部屋` })]),
      visited.length ? el('p', { class: 'room-visit', text: `📹 ${visited.map((d) => `${d}日目`).join('・')}の動画で、お部屋訪問されました` }) : null,
      el('div', { class: 'room-frame' }, roomCanvas),
      el('p', { class: 'room-status', 'aria-live': 'polite' }),
      decorNames.length ? el('p', { class: 'room-decor-names', text: `飾り：${decorNames.join('・')}` }) : null,
      p.anonymous || p.sample ? null : el('button', { class: 'wd-open room-decor-open', type: 'button', on: { click: () => openRoomDecor({ person: p, home: isHome(i), friends: friendsOf(p), hour: live?.hour ? live.hour() : 13, onClaimed: () => { roomBase.key = ''; onItemsChanged?.(i); if (currentView === 'room' && roomIndex === i) showRoom(i, { push: false }); } }) } }, [
        el('span', { class: 'wd-open-main' }, [el('b', { text: '部屋を飾る' }), el('span', { text: '天井・棚・窓に、1つずつ。置いてみるだけでもOK' })]),
        el('span', { class: 'wd-open-go', 'aria-hidden': 'true', text: '›' }),
      ]),
      el('p', { class: 'muted room-note', text: `${p.since ? `${p.since.slice(5).replace('-', '/')}に流れ着いた。` : ''}部屋はみんな同じ広さ。昼は3割くらい、夜は8割くらいの島民が部屋にいます。` }),
      el('div', { class: 'room-nav' }, [nb(prev, `‹ ${p.bed - 1}号室`), el('button', { class: 'btn btn-small', type: 'button', text: 'クジラの中を見る', on: { click: () => showWhale(i) } }), nb(next, `${p.bed + 1}号室 ›`)]),
      el('button', { class: 'btn btn-small room-who', type: 'button', text: `${whoOf(p)}の詳細を見る`, on: { click: () => { pendingNav = { kind: 'room', i }; onSelectIslander?.(i, { fromList: true }); } } }),
    ]);
    setView('room');
    paintRoom();
    if (roomTimer) clearInterval(roomTimer);
    roomTimer = setInterval(() => { if (currentView !== 'room') return; roomTick++; paintRoom(); }, 700);
  }

  function showIslander(index, { fromList = false, keepNav = false } = {}) {
    const p = islanders[index];
    if (!p) return;
    if (!inView(currentView)) returnView = fromList || isSheetOpen() ? currentView : null;
    if (pendingNav) { navStack.push(pendingNav); pendingNav = null; }
    else if (!keepNav) navStack = [];
    selected = index;
    selectedDrifter = -1;
    const root = views.detail;
    nowLine = el('div', { class: 'now-line', 'aria-live': 'polite' });
    nowKey = '';

    const byId = new Map(islanders.map((q, i) => [q.id, i]));
    const rels = p.relationships
      .map((r) => ({ r, j: byId.get(r.id) }))
      .filter((x) => x.j !== undefined)
      .sort((a, b) => b.r.affinity - a.r.affinity);

    fill(root, [
      detailHeader(el('span', { class: 'detail-kicker', text: '島民' })),
      el('div', { class: 'profile' }, [
        p.items ? el('span', { class: 'portrait-wrap portrait-big portrait-show-wrap' }, showcaseCanvas(p)) : el('span', { class: 'portrait-wrap portrait-big' }, portraitFor(p, index)),
        el('div', { class: 'profile-main' }, [
          el('h3', {}, [el('span', { class: p.supporter ? 'name-supporter' : '', text: p.displayName }), p.sample ? el('span', { class: 'tag tag-sample', text: 'サンプル' }) : null]),
          p.anonymous ? null : el('p', { class: 'profile-id', text: `@${p.id}` }),
          nowLine,
        ]),
      ]),
      el('dl', { class: 'facts' }, [
        el('div', {}, [el('dt', { text: '在住' }), el('dd', {}, [el('b', { text: String(p.days) }), el('span', { text: '日' })])]),
        el('div', {}, [el('dt', { text: '仕事' }), el('dd', { text: p.job })]),
        p.items ? el('div', { class: 'facts-items' }, [el('dt', { text: '持ち物' }), el('dd', { text: itemsText(p) })]) : null,
      ]),
      p.since ? el('p', { class: 'since', text: `在住の起点：${p.since.replaceAll('-', '/')}` }) : null,
      hasStage() && nextShowOf(islanders, state.day, index, now(), 24) ? el('p', { class: 'stage-next', text: `🎤 ${stageNote(nextShowOf(islanders, state.day, index, now(), 24))}` }) : null,
      bedBox(p, index),
      wardrobeBox(p, index),
      nametagBox(p),
      el('h4', { class: 'section-title', text: '関係' }),
      rels.length
        ? el(
            'ul',
            { class: 'rel-list' },
            rels.map(({ r, j }) => {
              const type = RELATION_TYPES[r.type] || DEFAULT_RELATION;
              const q = islanders[j];
              return el(
                'li',
                {},
                el('button', { class: 'rel-row', type: 'button', 'aria-label': `${q.displayName}、${type.label}、好感度${r.affinity}。この島民を見る`, on: { click: () => onSelectIslander?.(j, { fromList: returnView !== null }) } }, [
                  el('span', { class: 'portrait-wrap portrait-small' }, portraitFor(q, j)),
                  el('span', { class: 'rel-main' }, [
                    el('span', { class: 'rel-name', text: q.displayName }),
                    el('span', { class: `rel-type rel-${r.type}` }, [iconCanvas(type.icon), el('span', { text: type.label })]),
                  ]),
                  el('span', { class: 'meter', role: 'img', 'aria-label': `好感度 ${r.affinity}` }, [
                    el('span', { class: 'meter-bar' }, el('span', { class: 'meter-fill', style: `width:${r.affinity}%` })),
                    el('span', { class: 'meter-num', text: String(r.affinity) }),
                  ]),
                ]),
              );
            }),
          )
        : el('p', { class: 'muted', text: 'まだ特別な関係はありません。これから育っていきます。' }),
    ]);
    setView('detail');
  }

  // 漂流者の詳細：まだ漂着していないので、在住日数や関係は出さない
  function showDrifter(index, { fromList = false } = {}) {
    const p = drifters[index];
    if (!p) return;
    navStack = [];
    if (!inView(currentView)) returnView = fromList || isSheetOpen() ? currentView : null;
    selected = -1;
    selectedDrifter = index;
    nowLine = null;
    fill(views.detail, [
      detailHeader(el('span', { class: 'detail-kicker', text: '漂流者' })),
      el('div', { class: 'profile' }, [
        el('span', { class: 'portrait-wrap portrait-big portrait-sea' }, drifterPortraitFor(p, index)),
        el('div', { class: 'profile-main' }, [
          el('h3', {}, [el('span', { text: p.displayName }), p.sample ? el('span', { class: 'tag tag-sample', text: 'サンプル' }) : null]),
          p.anonymous ? null : el('p', { class: 'profile-id', text: `@${p.id}` }),
          el('div', { class: 'now-line is-drift' }, [el('span', { class: 'now-tag', text: '🌊 漂流中' }), el('p', { class: 'now-text', text: 'まだ漂着していません。次の動画で島に流れ着きます。' })]),
        ]),
      ]),
      el('dl', { class: 'facts' }, [el('div', {}, [el('dt', { text: '漂流開始' }), el('dd', { text: p.since ? p.since.replaceAll('-', '/') : '—' })])]),
      state && bedsOpen(state.day) ? el('p', { class: 'muted', text: '島に流れ着いたら、クジラの中に、この人の部屋も用意されます。' }) : null,
    ]);
    setView('detail');
  }

  function showBuilding(b, { keepNav = false } = {}) {
    if (!inView(currentView)) returnView = isSheetOpen() ? currentView : null;
    if (!keepNav) navStack = [];
    lastBuilding = b;
    selected = -1;
    selectedDrifter = -1;
    nowLine = null;
    const root = views.detail;
    fill(root, [
      detailHeader(el('span', { class: 'detail-kicker', text: '建物' })),
      el('div', { class: 'profile' }, [
        el('span', { class: 'portrait-wrap portrait-big portrait-building' }, iconCanvas(b.type === 'whale' ? 'whale' : 'home')),
        el('div', { class: 'profile-main' }, [el('h3', { text: b.name }), el('p', { class: 'profile-id', text: b.typeLabel })]),
      ]),
      el('dl', { class: 'facts' }, [el('div', {}, [el('dt', { text: b.type === 'bigcrate' ? '流れ着いた' : b.type === 'cave' ? '見つけた' : b.type === 'whale' ? 'やってきた' : '完成' }), el('dd', { text: b.builtDay ? `${b.builtDay}日目` : '—' })]), el('div', {}, [el('dt', { text: '種類' }), el('dd', { text: b.typeLabel })])]),
      b.note ? el('p', { text: b.note }) : null,
      b.type === 'stage' ? stageTimetable() : null,
      b.type === 'cave' ? el('p', { class: 'muted', text: '入口は暗く、奥は見えない。まだ中には入れない。' }) : null,
      b.type === 'whale' && bedsOpen(state.day)
        ? el('button', { class: 'bed-open', type: 'button', on: { click: () => showWhale(-1) } }, [
            el('span', { class: 'bed-open-icon', 'aria-hidden': 'true' }, doorIcon('#e8743a')),
            el('span', { class: 'bed-open-main' }, [el('b', { text: 'クジラの中を見る' }), el('span', { text: `島民みんな（${islanders.length.toLocaleString('ja-JP')}人）の部屋が並んでいる` })]),
            el('span', { class: 'bed-open-go', 'aria-hidden': 'true', text: '›' }),
          ])
        : b.type === 'whale'
          ? el('p', { class: 'muted', text: '口は、まだ閉じている。中には、なにがあるんだろう？' })
          : null,
    ]);
    setView('detail');
  }

  // ステージの時間割：いまの出し物と、このあと
  function stageTimetable() {
    const t = now();
    const hm = (ms) => { const d = new Date(ms + 9 * 3600000); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
    const rows = [];
    for (let k = 0; k < 8; k++) {
      const s = showAt(islanders, state.day, t, k);
      if (!s) break;
      rows.push(el('li', { class: k === 0 ? 'is-now' : '' }, [el('b', { text: k === 0 ? 'いま' : hm(s.start) }), el('span', { text: showLabel(islanders, s) })]));
    }
    return el('div', { class: 'timetable' }, [el('h4', { class: 'section-title', text: 'ステージの時間割（15分ごと）' }), el('ul', {}, rows)]);
  }

  // ---- 鑑賞モード：ステージをタップ → 客席から舞台を見る。いまの出し物と時間割 ----
  let stageView = null;
  function hmOf(ms) { const d = new Date(ms + 9 * 3600000); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; }
  function enterStageView(b, { onExit, onShow } = {}) {
    exitStageView(true);
    const root = el('div', { id: 'stage-view', role: 'dialog', 'aria-label': `${b.name}を鑑賞中` });
    const close = el('button', { class: 'sv-close', type: 'button', 'aria-label': '鑑賞をやめる', text: '×', on: { click: () => exitStageView() } });
    const top = el('div', { class: 'sv-top' }, [el('span', { class: 'sv-badge', text: '鑑賞中' }), el('span', { class: 'sv-name', text: b.name }), close]);
    const now_ = el('div', { class: 'sv-now' });
    const list = el('ul', { class: 'sv-list' });
    list.hidden = true;
    const toggle = el('button', { class: 'sv-toggle', type: 'button', 'aria-expanded': 'false', text: '時間割をひらく' });
    toggle.addEventListener('click', () => {
      const open = list.hidden;
      list.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? '時間割をとじる' : '時間割をひらく';
    });
    const card = el('div', { class: 'sv-card' }, [now_, toggle, list]);
    root.append(top, card);
    document.getElementById('stage').append(root);
    document.body.dataset.mode = 'stage';
    let slot = null;
    const tick = () => {
      const t = now();
      const s = showAt(islanders, state.day, t);
      if (!s) return;
      const left = Math.max(0, Math.ceil((s.end - t) / 60000));
      if (s.slot !== slot) {
        slot = s.slot;
        const names = s.members.map((i) => islanders[i]?.displayName).filter(Boolean);
        fill(now_, [
          el('p', { class: 'sv-when' }, [el('b', { text: 'いま' }), el('span', { text: `${hmOf(s.start)}〜${hmOf(s.end)}` }), el('span', { class: 'sv-left' })]),
          el('h3', { class: 'sv-title', text: showLabel(islanders, s) }),
          names.length > 1 ? el('p', { class: 'sv-members', text: `出演：${names.map((n) => `${n}さん`).join('・')}` }) : null,
        ]);
        const rows = [];
        for (let k = 1; k < 8; k++) {
          const n = showAt(islanders, state.day, t, k);
          if (n) rows.push(el('li', {}, [el('b', { text: hmOf(n.start) }), el('span', { text: showLabel(islanders, n) })]));
        }
        fill(list, rows);
        onShow?.(s);
      }
      const l = now_.querySelector('.sv-left');
      if (l) l.textContent = `あと${left}分`;
    };
    tick();
    const timer = setInterval(tick, 1000);
    stageView = { root, timer, onExit };
  }
  function exitStageView(silent = false) {
    if (!stageView) return;
    const v = stageView;
    stageView = null;
    clearInterval(v.timer);
    v.root.remove();
    delete document.body.dataset.mode;
    if (!silent) v.onExit?.();
  }

  // ---- 島の謎：見つけた手記のページ ----
  function showNote(r) {
    document.getElementById('note-card')?.remove();
    const close = () => card.remove();
    const card = el('div', { id: 'note-card', role: 'dialog', 'aria-label': '昔の住人の手記' }, [
      el('div', { class: 'note-paper' }, [
        el('p', { class: 'note-kicker', text: `昔の住人の手記　${r.found} / ${r.total}${r.isNew ? '　見つけた！' : ''}` }),
        el('p', { class: 'note-text', text: r.page.t }),
        el('p', { class: 'note-word' }, [el('span', { text: '合言葉' }), el('b', { text: r.page.w })]),
        r.final ? el('div', { class: 'note-final' }, [el('p', { class: 'note-kicker', text: '5枚そろった' }), el('p', { class: 'note-text', text: r.final.t }), el('p', { class: 'note-word' }, [el('span', { text: '最後の合言葉' }), el('b', { text: r.final.w })])]) : null,
        el('p', { class: 'note-ask', text: '見つけたら、合言葉をコメントで報告してね（場所はないしょ）' }),
        el('button', { class: 'note-close', type: 'button', text: 'とじる', on: { click: close } }),
      ]),
    ]);
    card.addEventListener('click', (e) => { if (e.target === card) close(); });
    document.getElementById('stage').append(card);
  }

  function closeDetail(forceClose = false) {
    navStack = [];
    selected = -1;
    selectedDrifter = -1;
    nowLine = null;
    if (currentView === 'detail') {
      if (returnView && !forceClose) setView(returnView);
      else setView(returnView || 'islanders', { open: false });
    }
    returnView = null;
    onCloseDetail?.();
  }

  // ---- そのほか --------------------------------------------------------------
  let toastTimer = null;
  function toast(message, ms = 2600) {
    const t = $('toast');
    t.textContent = message;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), ms);
  }

  function setLoading(text) {
    const l = $('loading');
    if (!text) {
      l.hidden = true;
      return;
    }
    l.hidden = false;
    if (l.dataset.fun && text === '島を読み込み中…') return; // 読み込み画面（loading.js）が島民の様子を出している
    l.querySelector('.loading-text').textContent = text;
  }

  function showStageError(message) {
    const l = $('loading');
    l.hidden = false;
    l.classList.add('is-error');
    l.querySelector('.loading-text').textContent = message;
  }

  function renderData(data, opts = {}) {
    state = data.state;
    setShowRequests(state.stageRequests);
    islanders = data.islanders;
    bedOrder = data.bedOrder || assignBeds(islanders);
    // 貝がら（毎日もらえる）：21日目〜。右上の 🐚 に持っている数。その日はじめてなら「今日の貝がら」
    const sc = $('shell-chip');
    if (sc) {
      const open = bedsOpen(state.day);
      sc.hidden = !open;
      sc.textContent = `🐚 ${shellState().count}`;
      if (open && !shellChipWired) {
        shellChipWired = true;
        sc.addEventListener('click', () => openShellCard());
        onShells((st) => { sc.textContent = `🐚 ${st.count}`; });
        if (!shellState().today) setTimeout(() => { if (!document.getElementById('shell-daily')) showDailyShell({ onCard: () => openShellCard() }); }, 1800);
      }
    }
    visitsById = new Map();
    for (const v of data.visits || []) { const a = visitsById.get(v.id) || []; a.push(v.day); visitsById.set(v.id, a); }
    drifters = data.drifters || [];
    ranked = rankIslanders(islanders);
    if (opts.portraitFor) portraitFor = opts.portraitFor;
    if (opts.drifterPortraitFor) drifterPortraitFor = opts.drifterPortraitFor;
    renderHeader();
    renderList();
    renderIslandNow();
    renderChronicle();
    renderVote();
    if (currentView === 'whale') whaleView.refresh(islanders, bedOrder, (i) => isHome(i));
    if (currentView === 'room') paintRoom();
    $('sample-note').hidden = !(state.sample || islanders.some((p) => p.sample) || drifters.some((p) => p.sample));
    $('updated').textContent = state.updatedAt ? `データ更新：${state.updatedAt.replaceAll('-', '/')}` : '';
    clearInterval(voteTimer);
    voteTimer = setInterval(renderVote, 60000);
  }

  setView('islanders', { open: false });

  return {
    renderData,
    showIslander,
    showDrifter,
    showBuilding,
    showWhale,
    showRoom,
    // main.js から：島のいまの動き（部屋にいるか・いまの一言・空の時刻）
    setLive(fns) { live = fns; },
    enterStageView,
    showNote,
    exitStageView,
    inStageView: () => !!stageView,
    closeDetail,
    setView,
    toast,
    setLoading,
    showStageError,
    isSheetOpen,
    isDesktop: () => desktop.matches,
    selectedIndex: () => selected,
    // 詳細の「いま」：タグ（いま・仕事中）、文、このあとの予定。st は sim.status() の結果
    setNow: (st) => {
      if (!nowLine || !st) return;
      // 「クジラの部屋」の、いま部屋にいるか
      const bh = views.detail.querySelector('.bed-home');
      if (bh && selected >= 0) { const t = homeLine(selected); if (bh.textContent !== t) bh.textContent = t; }
      const key = `${st.label}|${st.text}|${st.next}`;
      if (key === nowKey) return;
      nowKey = key;
      nowLine.classList.toggle('is-missing', !!st.missing);
      fill(nowLine, [
        el('span', { class: 'now-tag', text: st.label ? `いま・${st.label}` : 'いま' }),
        el('p', { class: 'now-text', text: st.text }),
        st.next ? el('p', { class: 'now-next', text: `このあと：${st.next}` }) : null,
      ]);
    },
    // シート＋タブがステージに重なっている高さ（スマホのみ）
    overlapHeight: () => {
      if (desktop.matches) return 0;
      return window.innerHeight - panel.getBoundingClientRect().top;
    },
    expectedOverlap: () => {
      if (desktop.matches) return 0;
      const tabsH = $('tabs').getBoundingClientRect().height;
      return body.dataset.sheet === 'open' ? tabsH + Math.round(window.innerHeight * 0.5) : tabsH;
    },
  };
}
