// ep3 録画用：ページの中で台本（story JSON）を解釈して、島民・小道具・カメラを1コマずつ決める。
// rig.mjs が page.evaluate でこのファイルの中身を流し込む。サイトのコードには手を入れない（actors.js の __stagePose フックだけ使う）。
// すべてのコマは「台本 × フィルム時刻」の純関数（途中で止めても同じコマから再開できる）。
(() => {
  const a = window.__island;
  const T = a.terrain;
  const cam = a.world.camera;
  const yAt = (x, z) => (x > 1000 && a.actors && a.actors.far ? Math.max(0.45, a.actors.far.heightAt(x, z)) : Math.max(0.45, T.heightAt(x, z) || 0)); // 向こうの島では、その地面
  const V3 = cam.position.constructor;
  const tmp = new V3();

  // ---- 補間（カメラは ep2 と同じ pchip） ----
  function pchip(ts, ys, t) {
    const n = ts.length;
    if (n === 1 || t <= ts[0]) return ys[0];
    if (t >= ts[n - 1]) return ys[n - 1];
    const h = [], d = [];
    for (let i = 0; i < n - 1; i++) { h.push(ts[i + 1] - ts[i]); d.push((ys[i + 1] - ys[i]) / h[i]); }
    const m = new Array(n).fill(0);
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] > 0) { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
    }
    let i = 0;
    while (t > ts[i + 1]) i++;
    const s = (t - ts[i]) / h[i], s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h[i] * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h[i] * m[i + 1];
  }
  // 舟の位置：path を時刻で補間（同じ時刻を2つ並べると、そこで場面が切りかわって跳ぶ）
  const boatPose = (pr, t) => {
    const P = pr.path; let k = 0; while (k < P.length - 2 && t > P[k + 1][0]) k++;
    const [ta, xa, za] = P[k], [tb, xb, zb] = P[Math.min(k + 1, P.length - 1)];
    const u = Math.max(0, Math.min(1, (t - ta) / Math.max(0.01, tb - ta)));
    const L = P[P.length - 1], F = P[0];
    let dx = xb - xa, dz = zb - za; if (!dx && !dz) { dx = L[1] - F[1]; dz = L[2] - F[2]; }
    return { x: xa + (xb - xa) * u, z: za + (zb - za) * u, y: (pr.y ?? 0.1) + Math.sin(t * 2.1) * 0.18, th: Math.atan2(dx, dz) };
  };
  const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  // 熱気球：path: [[t, x, z, y], …]（y を省くと地面）。ゆっくり揺れる
  const balloonPose = (pr, t) => {
    const P = pr.path; let k = 0; while (k < P.length - 2 && t > P[k + 1][0]) k++;
    const A = P[k], B = P[Math.min(k + 1, P.length - 1)];
    const u = ease((t - A[0]) / Math.max(0.01, B[0] - A[0]));
    const ya = A[3] ?? yAt(A[1], A[2]), yb = B[3] ?? yAt(B[1], B[2]);
    const air = Math.min(1, Math.max(0, (ya + (yb - ya) * u - yAt(A[1], A[2])) / 3)); // 地面にいる間は揺れない
    return { x: A[1] + (B[1] - A[1]) * u + Math.sin(t * 0.9) * 0.25 * air, y: ya + (yb - ya) * u + Math.sin(t * 1.3) * 0.3 * air, z: A[2] + (B[2] - A[2]) * u + Math.cos(t * 0.8) * 0.25 * air };
  };
  // 20日目：巨大クジラ（from＝頭・to＝しっぽ。W＝半分の幅・H＝海から背中まで）。t0〜t1 で海から浮かぶ
  const whaleGeo = (pr) => { const [ax, az] = pr.from, [bx, bz] = pr.to; const L = Math.hypot(bx - ax, bz - az); return { ax, az, ux: (bx - ax) / L, uz: (bz - az) / L, L }; };
  const whaleProf = (s) => {
    if (s < 0.12) { const k = Math.sqrt(Math.max(0, s) / 0.12); return { w: 0.6 + 0.4 * k, h: 0.62 + 0.38 * k }; }
    if (s < 0.7) return { w: 1, h: 1 };
    const k = (s - 0.7) / 0.3; return { w: Math.max(0.14, 1 - 0.86 * k), h: Math.max(0.2, 1 - 0.8 * k) };
  };
  const whaleRise = (pr, t) => { const u = Math.max(0, Math.min(1, (t - (pr.t0 ?? 0)) / Math.max(0.01, (pr.t1 ?? 0) - (pr.t0 ?? 0)))); return -(pr.H + 24) * Math.pow(1 - u, 3); };
  const whaleTop = (pr, x, z, t) => {
    const G = whaleGeo(pr), dx = x - G.ax, dz = z - G.az;
    const s = (dx * G.ux + dz * G.uz) / G.L, lat = -dx * G.uz + dz * G.ux;
    if (s < 0 || s > 1) return null;
    const P = whaleProf(s);
    if (Math.abs(lat) > pr.W * P.w * 0.8) return null;
    return 0.45 + pr.H * P.h + whaleRise(pr, t);
  };
  const hash01 = (s, k) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };

  let S = null; // 解釈ずみの台本

  function setup(story) {
    const people = a.actors.actors.map((x) => x.person);
    const idx = new Map(people.map((p, i) => [p.id, i]));
    const castAll = [...new Set([...(story.cast || []), ...(story.groups || []).flatMap((g) => g.members || [])])];
    const cast = castAll.filter((id) => idx.has(id));

    // ---- 置き場所（groups）：shore＝岸に沿って、line＝陸で横一列、ring＝輪になって ----
    // 互換：story.place（shore 1つ）だけなら、cast 全員をその1群に入れる
    const groupsIn = story.groups || [{ name: 'main', ...story.place, members: story.cast }];
    const seaDir = (x, z) => {
      let wx = 0, wz = 0;
      for (let k = 0; k < 72; k++) { const g = (k / 72) * Math.PI * 2, cx = Math.sin(g), cz = Math.cos(g); if (T.heightAt(x + cx * 8, z + cz * 8) < 1) { wx += cx; wz += cz; } }
      const l = Math.hypot(wx, wz) || 1;
      return { x: wx / l, z: wz / l };
    };
    const G = new Map();
    const slot = new Map(); // id → {x, z, g}（最初に入っている群＝その人の持ち場）
    const gslot = new Map(); // 群の名前 → (id → {x, z, g})：その群の中での各人の場所（集合のとき使う）
    for (const gi of groupsIn) {
      const sp = { x: gi.spot[0], z: gi.spot[1] };
      let F; // 群の「前」＝人が向く方向
      if (gi.type === 'shore' || !gi.type) F = seaDir(sp.x, sp.z);
      else if (Array.isArray(gi.face)) { const l = Math.hypot(gi.face[0], gi.face[1]) || 1; F = { x: gi.face[0] / l, z: gi.face[1] / l }; }
      else F = { x: 0, z: 1 };
      const Tg = { x: -F.z, z: F.x };
      const g = { name: gi.name, type: gi.type || 'shore', sp, F, Tg, gap: gi.gap ?? 2.4, back: gi.back ?? 1.4 };
      g.at = (al, n = 0) => {
        let bx = sp.x + Tg.x * al, bz = sp.z + Tg.z * al;
        if (g.type === 'shore') {
          let last = -30;
          for (let s2 = -30; s2 <= 30; s2 += 0.25) if (T.heightAt(bx + F.x * s2, bz + F.z * s2) >= 1) last = s2;
          bx += F.x * (last - g.back); bz += F.z * (last - g.back);
        }
        return { x: bx - F.x * n, z: bz - F.z * n };
      };
      G.set(g.name, g);
      const mem = (gi.members || []).filter((id) => idx.has(id));
      const gs = new Map(); gslot.set(g.name, gs);
      mem.forEach((id, k) => {
        const jitter = (hash01(id, 3) - 0.5) * (gi.jitter ?? 0.5);
        let p;
        if (g.type === 'ring') {
          // 輪：内側から 8, 14, 20 … 人ずつ
          let r = 0, cap = 8, kk = k, ring = 0;
          while (kk >= cap) { kk -= cap; ring++; cap += 6; }
          r = (gi.radius ?? 5) + ring * (gi.gap ?? 2.6);
          const ang = (2 * Math.PI * kk) / cap + ring * 0.4;
          p = { x: sp.x + Math.sin(ang) * r + jitter, z: sp.z + Math.cos(ang) * r };
        } else {
          const side = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2);
          const row = gi.rows ? Math.floor(Math.abs(side) / gi.rows) : 0;
          p = g.at(side * g.gap + jitter, row * (gi.rowGap ?? 2.2));
        }
        gs.set(id, { x: p.x, z: p.z, g });
        if (!slot.has(id)) slot.set(id, { x: p.x, z: p.z, g });
      });
    }
    const firstG = G.values().next().value;
    // 相対位置 {rel: ID か 'g:群の名前', t: 群の横方向, n: 群の奥(+)／前(-), up}
    // t を渡すと、rel の人の「その時刻にいる場所」を基準にする（場面ごとに持ち場が変わるため）
    const resolve = (r, t) => {
      if (!r) return null;
      if (Array.isArray(r)) return { x: r[0], z: r[1], y: yAt(r[0], r[1]) };
      if (Array.isArray(r.xz)) return { x: r.xz[0], z: r.xz[1], y: r.y ?? yAt(r.xz[0], r.xz[1]) + (r.up || 0) }; // 地面からの高さつきの位置（y を書けば、その高さ）
      let base, g;
      if (typeof r.rel === 'string' && r.rel.startsWith('g:')) { g = G.get(r.rel.slice(2)) || firstG; base = g.at(0); }
      else if (slot.has(r.rel) && t != null && keys.has(r.rel)) { const s2 = stateOf(r.rel, t); g = s2.g || firstG; base = s2; }
      else if (slot.has(r.rel)) { const s2 = slot.get(r.rel); g = s2.g; base = s2; }
      else { g = firstG; base = g.sp; }
      const x = base.x + g.Tg.x * (r.t || 0) - g.F.x * (r.n || 0);
      const z = base.z + g.Tg.z * (r.t || 0) - g.F.z * (r.n || 0);
      return { x, z, y: yAt(x, z) + (r.up || 0), g };
    };
    const groupOf = (r) => (r && r.rel && String(r.rel).startsWith('g:') ? G.get(String(r.rel).slice(2)) : slot.get(r?.rel)?.g) || firstG;

    // ---- 島民の台本：人ごとのキーを時刻順に ----
    const keys = new Map(cast.map((id) => [id, []]));
    const whoList = (w, act) => {
      let list = w === '*' ? cast.slice() : Array.isArray(w) ? w : [w];
      if (act.except) list = list.filter((id) => !act.except.includes(id));
      if (act.pick != null) list = list.filter((id) => hash01(id, act.seed || 7) < act.pick);
      return list.filter((id) => keys.has(id));
    };
    for (const act of story.acts) for (const id of whoList(act.who, act)) keys.get(id).push(act);
    for (const [, ks] of keys) ks.sort((p, q) => p.t - q.t);

    // 人ごとの状態（その時刻までのキーを積み上げる）
    const stateOf = (id, t) => {
      const home = slot.get(id) || { x: 0, z: 0, g: firstG };
      const st = { pos: home, anim: 'idle', frame: null, hide: !slot.has(id), face: 'front', move: null, moveAnim: 'walk', g: home.g, torch: false };
      for (const k of keys.get(id)) {
        if (k.t > t) break;
        const at = k.at && k.at.slot ? gslot.get(k.at.slot)?.get(id) : null;
        const to = k.to && k.to.slot ? gslot.get(k.to.slot)?.get(id) : null;
        if (at) { st.pos = at; st.g = at.g; st.move = null; }
        else if (k.at) { const q = resolve(k.at, k.t); st.pos = q; st.lift = k.at.up || 0; st.g = q.g || groupOf(k.at); st.move = null; }
        if (to) { st.move = { from: moving(st, k.t), to, t0: k.t, t1: k.t + (k.dur || 1) }; st.g = to.g; st.lift = 0; st.moveAnim = k.run ? 'run' : 'walk'; }
        else if (k.to) { const q = resolve(k.to, k.t); st.move = { from: k.from ? resolve(k.from, k.t) : moving(st, k.t), to: q, t0: k.t, t1: k.t + (k.dur || 1) }; st.g = q.g || groupOf(k.to); st.lift = 0; st.moveAnim = k.run ? 'run' : 'walk'; }
        if (k.anim) { st.anim = k.anim; st.frame = null; }
        if (k.frame !== undefined) st.frame = k.frame;
        if (k.hide !== undefined) st.hide = k.hide;
        if (k.torch !== undefined) st.torch = k.torch;
        if (k.boat !== undefined) st.boat = k.boat; // 舟に乗る（true のあいだ、位置は舟の上の seat）
        if (k.seat) st.seat = k.seat;
        if (k.balloon !== undefined) st.balloon = k.balloon; // 熱気球に乗る（true のあいだ、位置はかごの中の seat）
        if (k.ride !== undefined) st.ride = k.ride; // クマの背中に乗る（true のあいだ、位置はクマの上）
        if (k.face) st.face = k.face;
      }
      let p = st.pos, walking = false;
      if (st.move) {
        const u = (t - st.move.t0) / (st.move.t1 - st.move.t0);
        if (u < 1) { const e = Math.max(0, u); p = { x: st.move.from.x + (st.move.to.x - st.move.from.x) * e, z: st.move.from.z + (st.move.to.z - st.move.from.z) * e }; walking = true; }
        else p = st.move.to;
      }
      const g = st.g || firstG;
      let dx = g.F.x, dz = g.F.z;
      if (walking) { dx = st.move.to.x - st.move.from.x; dz = st.move.to.z - st.move.from.z; }
      else if (st.face === 'back' || st.face === 'land') { dx = -g.F.x; dz = -g.F.z; }
      else if (st.face && st.face.to && slot.has(st.face.to)) { const q = posAt(st.face.to, t); dx = q.x - p.x; dz = q.z - p.z; }
      else if (st.face && st.face.at) { const q = resolve(st.face.at, t); dx = q.x - p.x; dz = q.z - p.z; }
      else if (st.face === 'left') { dx = -g.Tg.x; dz = -g.Tg.z; }
      else if (st.face === 'right') { dx = g.Tg.x; dz = g.Tg.z; }
      return { x: p.x, z: p.z, g, dx, dz, anim: walking ? st.moveAnim : st.anim, frame: walking ? null : st.frame, hide: st.hide, torch: st.torch, ride: st.ride, boat: st.boat, balloon: st.balloon, seat: st.seat, lift: walking ? 0 : st.lift || 0 };
    };
    const posAt = (id, t) => { const s = stateOf(id, t); return { x: s.x, z: s.z }; };
    function moving(st, t) {
      if (!st.move) return st.pos;
      const u = Math.min(1, Math.max(0, (t - st.move.t0) / (st.move.t1 - st.move.t0)));
      return { x: st.move.from.x + (st.move.to.x - st.move.from.x) * u, z: st.move.from.z + (st.move.to.z - st.move.from.z) * u };
    }

    // ---- 小道具（ドット絵のスプライト） ----
    const proto = a.actors.actors[0].sprite;
    const SpriteC = proto.constructor, MatC = proto.material.constructor, TexC = proto.material.map.constructor;
    const scene = a.world.scene;
    const pixel = (rows, pal) => {
      const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length;
      const g = c.getContext('2d');
      rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
      const t = new TexC(c); t.magFilter = t.minFilter = 1003; t.generateMipmaps = false; t.colorSpace = 'srgb';
      return { tex: t, w: c.width, h: c.height };
    };
    const ART = {
      fish: pixel([
        '....kkkk....',
        '..kkbbbbk.kk',
        '.kbbwbbbbkbk',
        'kbkbbbbbbbbk',
        '.kbbbbbbbkbk',
        '..kkbbbbk.kk',
        '....kkkk....',
      ], { k: '#231d36', b: '#7fb7e0', w: '#ffffff' }),
      fruit: pixel([
        '...gg...',
        '..gg....',
        '.rrrrr..',
        'rrwrrrr.',
        'rrrrrrr.',
        'rrrrrrr.',
        '.rrrrr..',
        '..rrr...',
      ], { g: '#3f8f3a', r: '#d94a5a', w: '#ffd0d6' }),
      crate: pixel([
        'kkkkkkkkkk',
        'kbbbbbbbbk',
        'kbkbbbbkbk',
        'kbbkbbkbbk',
        'kbbbkkbbbk',
        'kbbkbbkbbk',
        'kbkbbbbkbk',
        'kbbbbbbbbk',
        'kkkkkkkkkk',
      ], { k: '#4a2f1b', b: '#b07a44' }),
      question: pixel([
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
      ], { k: '#231d36', w: '#ffffff' }),
      flame: pixel([
        '...y....',
        '..yoy...',
        '.yoOoy..',
        'yoOOOoy.',
        'yoOOOoy.',
        '.ooOoo..',
        'kbkbkbk.',
      ], { y: '#ffd04a', o: '#ff8a1e', O: '#fff3b0', k: '#3a2a1c', b: '#7a4f2c' }),
      gold: pixel([
        '..kkk...',
        '.kYWYk..',
        'kYYYYYk.',
        'kYOYYYOk',
        '.kOOYOk.',
        '..kkkk..',
      ], { k: '#5a3d0a', Y: '#ffd23a', W: '#fff7c0', O: '#d89a12' }),
      mural: pixel([
        'pppppppppppppppppppppp',
        'p....y...........y...p',
        'p...yyy.........yyy..p',
        'p....y....~~~....y...p',
        'p.........~w~........p',
        'p..k...k..~~~...k.k..p',
        'p.kkk.kkk......kk.kk.p',
        'p..k...k.......k...k.p',
        'p.k.k.k.k.....k.k.k.kp',
        'p.~~~~~~~bbbbb~~~~~~.p',
        'p.~~~~~~bbbbbbb~~~~~.p',
        'p~~~~~~~~~~~~~~~~~~~~p',
        'pppppppppppppppppppppp',
      ], { p: '#6b5a44', y: '#f2c230', k: '#e8e0cc', '~': '#5fb4dd', w: '#ffffff', b: '#c98a4a', '.': '#3d342a' }),
      guitar: pixel([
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
      ], { o: '#7a3f1c', O: '#d9893a', k: '#2a1d14', b: '#b98952' }),
      heart: pixel([
        '.kk.kk.',
        'kRRkRRk',
        'kRWRRRk',
        'kRRRRRk',
        '.kRRRk.',
        '..kRk..',
        '...k...',
      ], { k: '#5a1424', R: '#ff5a7a', W: '#ffd0da' }),
      eyes: pixel([
        'YY....YY',
        'YY....YY',
      ], { Y: '#ffe14a' }),
      sprout: pixel([
        '.g...g.',
        'ggg.ggg',
        '.gg.gg.',
        '...g...',
        '...g...',
        '.bbbbb.',
        '.bBBBb.',
        '.bbbbb.',
      ], { g: '#5fbf4a', b: '#8a5a34', B: '#6a4427' }),
      sack: pixel([
        '..kkk..',
        '.kSSSk.',
        '.kkSkk.',
        'kSSSSSk',
        'kSSgSSk',
        'kSgggSk',
        'kSSSSSk',
        '.kkkkk.',
      ], { k: '#6b5232', S: '#e3cf96', g: '#5fbf4a' }),
      axe: pixel([
        '.MMM.',
        'MMMMw',
        'MMM.w',
        '....w',
        '....w',
        '....w',
        '....w',
        '....w',
      ], { M: '#8a8c94', w: '#b98952' }),
      hoe: pixel([
        'MMMM.',
        'MMMM.',
        '...w.',
        '...w.',
        '...w.',
        '...w.',
        '...w.',
        '...w.',
      ], { M: '#8a8c94', w: '#b98952' }),
      rod: pixel([
        '.....w',
        '....w.',
        '...w.s',
        '..w..s',
        '.w...s',
        'w....F',
      ], { w: '#b98952', s: '#f4efe2', F: '#e8504a' }),
      saw: pixel([
        'wwMMMMMMM',
        'wwMMMMMMM',
        '..MvMvMvM',
      ], { w: '#8f5f38', M: '#b9bcc7', v: '#8a8c94' }),
      zzz: pixel([
        'kkkkk....',
        '...k.....',
        '..k..kkkk',
        '.k.....k.',
        'kkkkk.k..',
        '.....kkkk',
      ], { k: '#ffffff' }),
      splash: pixel([
        '.w...w...w.',
        '..w.www.w..',
        'w..wwwww..w',
        '.wwwwwwwww.',
      ], { w: '#ffffff' }),
    };
    if (window.__BEAST) ART.beast = pixel(window.__BEAST.frames[0], window.__BEAST.pal);
    const props = (story.props || []).map((pr) => {
      let art = ART[pr.type];
      if (pr.flip) { // 左右反転（獣が左へ走るときなど）
        const t2 = art.tex.clone(); t2.repeat.set(-1, 1); t2.offset.set(1, 0); t2.wrapS = 1000; t2.needsUpdate = true;
        art = { ...art, tex: t2 };
      }
      const sp2 = new SpriteC(new MatC({ map: art.tex, alphaTest: 0.5, transparent: false, depthTest: !['splash', 'question', 'zzz', 'heart', 'eyes', 'hoe', 'rod', 'saw', 'axe', 'gold', 'mural'].includes(pr.type), fog: !['question', 'flame', 'eyes'].includes(pr.type) }));
      const hgt = pr.size || 1.4;
      sp2.scale.set((hgt * art.w) / art.h, hgt, 1);
      sp2.center.set(0.5, 0);
      sp2.renderOrder = 6;
      sp2.visible = false;
      scene.add(sp2);
      return { pr, sp: sp2 };
    });
    const propAt = (P, t) => {
      const pr = P.pr;
      if (t < pr.t0 || t > (pr.t2 ?? pr.t1)) { P.sp.visible = false; return null; }
      const A = P.A || (P.A = resolve(pr.from, pr.t0)), B = P.B || (P.B = resolve(pr.to || pr.from, pr.t0));
      const u = ease((t - pr.t0) / Math.max(0.01, pr.t1 - pr.t0));
      const arc = (pr.arc || 0) * 4 * u * (1 - u);
      const x = A.x + (B.x - A.x) * u, z = A.z + (B.z - A.z) * u, y = A.y + (B.y - A.y) * u + arc;
      const wob = pr.type === 'fish' ? Math.sin(t * 30) * 0.08 : pr.type === 'beast' ? (Math.floor(t * 9) % 2) * 0.25 : pr.type === 'heart' ? Math.abs(Math.sin(t * 5 + (pr.phase || 0))) * 0.35 : pr.type === 'zzz' ? ((t * 0.8 + (pr.phase || 0)) % 1) * 1.2 : 0;
      if (pr.type === 'flame') P.sp.scale.set(P.sp.scale.x, (pr.size || 1.4) * (1 + 0.1 * Math.sin(t * 17)), 1);
      P.sp.position.set(x, y + wob, z);
      P.sp.visible = true;
      return { x, y, z };
    };

    // ---- カメラ：ショットごとにキー（look は相対位置）。az は「海側から見る」を0にした角度 ----
    const shots = story.camera.map((sh) => ({
      from: sh.from, to: sh.to, hour: sh.hour ?? story.hour ?? 10, shake: sh.shake || null,
      keys: sh.keys.map((k) => {
        const L = resolve(k.look, k.t);
        const g = k.frame ? G.get(k.frame) : L.g || firstG;
        const baseAz = Math.atan2(g.F.x, g.F.z);
        return { t: k.t, tx: L.x, ty: L.y + (k.up ?? 2), tz: L.z, dist: Math.log(k.dist), az: baseAz + (k.az || 0), pol: k.pol ?? 1.28, fov: k.fov ?? 40 };
      }),
    }));
    const camAt = (t) => {
      const sh = shots.find((s) => t >= s.from && t < s.to) || shots[shots.length - 1];
      const ts = sh.keys.map((k) => k.t), o = { hour: sh.hour };
      for (const f of ['tx', 'ty', 'tz', 'dist', 'az', 'pol', 'fov']) o[f] = pchip(ts, sh.keys.map((k) => k[f]), t);
      o.dist = Math.exp(o.dist);
      // 手ぶれ：shake: [[開始, 終わり, 強さ], …]（クマが飛び出す・木が倒れるなど）。強さはだんだん弱まる
      for (const [a, b, amp] of sh.shake || []) {
        if (t < a || t > b) continue;
        const e = amp * (1 - (t - a) / Math.max(0.01, b - a)) * Math.min(1, o.dist / 20);
        o.tx += e * Math.sin(t * 41); o.ty += e * 0.6 * Math.sin(t * 53 + 1); o.tz += e * Math.cos(t * 47);
      }
      return o;
    };

    // ---- 3D の小道具：tree（切られて倒れる木）・build（建物が下から組み上がる） ----
    let IM = null, GR = null;
    scene.traverse((o) => { if (!IM && o.isInstancedMesh) IM = o; if (!GR && o.isGroup) GR = o; });
    const BoxG = IM.geometry.constructor, LamM = IM.material.constructor, MeshC = Object.getPrototypeOf(IM.constructor.prototype).constructor, GroupC = GR.constructor;
    const unit = new BoxG(1, 1, 1);
    const mats = new Map();
    const mat = (c) => { if (!mats.has(c)) mats.set(c, new LamM({ color: c })); return mats.get(c); };
    const boxMesh = (x, y, z, w, h, d, c) => { const m = new MeshC(unit, mat(c)); m.position.set(x, y, z); m.scale.set(w, h, d); return m; };
    if (story.farCamp === false) scene.traverse((o) => { if (o.name === 'farCamp') o.visible = false; }); // 動画では、上陸する前の野営地を出さない
    const solids = [];
    for (const pr of story.props3d || []) {
      const g = new GroupC();
      const P0 = resolve(pr.at, pr.t0 || 0);
      g.position.set(P0.x, yAt(P0.x, P0.z) - 0.1, P0.z);
      g.rotation.y = ((pr.rot || 0) * Math.PI) / 180;
      const parts = [];
      if (pr.type === 'tree') {
        const s0 = pr.size || 1.25;
        const pivot = new GroupC(); // 根元で倒す
        pivot.add(boxMesh(0, 1.1 * s0, 0, 0.7 * s0, 2.2 * s0, 0.7 * s0, '#7a4f2c'));
        pivot.add(boxMesh(0, 2.9 * s0, 0, 3.0 * s0, 1.7 * s0, 3.0 * s0, '#3a963a'));
        pivot.add(boxMesh(0.2 * s0, 4.2 * s0, -0.15 * s0, 2.0 * s0, 1.2 * s0, 2.0 * s0, '#5cbc4a'));
        g.add(pivot);
        const stump = boxMesh(0, 0.25 * s0, 0, 0.75 * s0, 0.5 * s0, 0.75 * s0, '#8a5a34');
        stump.visible = false;
        g.add(stump);
        parts.push(pivot, stump);
      } else if (pr.type === 'build') {
        const def = (window.__BUILD_DEFS || {})[pr.kind || 'hut'];
        const order = def.boxes.map((b, i) => ({ b, i })).sort((p, q) => p.b.p[1] - p.b.p[1] || p.i - q.i).sort((p, q) => p.b.p[1] - q.b.p[1]);
        for (const { b } of order) {
          const m = boxMesh(b.p[0], b.p[1], b.p[2], b.s[0], b.s[1], b.s[2], b.c);
          m.userData.full = [b.s[0], b.s[1], b.s[2]];
          m.visible = false;
          g.add(m);
          parts.push(m);
        }
      } else if (pr.type === 'beast') {
        // ボクセルのクマ（PWA と同じ形）。path: [[t, x, z], …] を走る
        const inner = new GroupC();
        for (const b of (pr.model === 'sheep' ? window.__SHEEP : window.__BEAST).boxes) {
          const m = boxMesh(b.p[0], b.p[1], b.p[2], b.s[0], b.s[1], b.s[2], b.c);
          if (b.leg != null) m.userData.leg = b.leg, m.userData.y = b.p[1];
          inner.add(m);
        }
        if (pr.carry) inner.add(boxMesh(-0.2, 4.55, 0, 0.9, 0.9, 5.4, '#8a5a34'), boxMesh(-0.2, 4.55, 2.72, 0.94, 0.94, 0.08, '#d9b27a'), boxMesh(-0.2, 4.55, -2.72, 0.94, 0.94, 0.08, '#d9b27a')); // 背中に丸太
        inner.scale.setScalar(pr.size || 1);
        g.add(inner);
        parts.push(inner);
      } else if (pr.type === 'crateopen') {
        // 木箱が開く：手前（-z）の板が下のふちを軸にパタリと倒れ、中の種と苗が見える
        const Wc = 6.4, Hc = 5.2, Dc = 5.2, PL = '#a8794a', PD = '#7d5634', BA = '#5b5f68', RO = '#d8c08a';
        const body = new GroupC(), panel = new GroupC(), stuff = new GroupC();
        const wall = (x, y, z, w, h, d) => { for (let k = 0; k < 4; k++) body.add(boxMesh(x, (k + 0.5) * (h / 4), z, w, h / 4 - 0.04, d, k % 2 ? PL : PD)); };
        body.add(boxMesh(0, 0.15, 0, Wc, 0.3, Dc, PD)); // 底
        wall(0, 0, Dc / 2 - 0.2, Wc, Hc, 0.4); // 奥
        wall(-Wc / 2 + 0.2, 0, 0, 0.4, Hc, Dc); wall(Wc / 2 - 0.2, 0, 0, 0.4, Hc, Dc); // 左右
        body.add(boxMesh(0, Hc + 0.1, 0.4, Wc, 0.3, Dc - 0.8, PL), boxMesh(0, Hc + 0.3, 0.4, 0.26, 0.2, Dc - 0.6, RO)); // ふた
        for (const y of [1.0, Hc - 1.0]) body.add(boxMesh(0, y, Dc / 2, Wc + 0.1, 0.28, 0.12, BA));
        // 手前の板：下のふち（z=-Dc/2, y=0）を軸に回す
        for (let k = 0; k < 4; k++) panel.add(boxMesh(0, (k + 0.5) * (Hc / 4), 0, Wc - 0.8, Hc / 4 - 0.04, 0.4, k % 2 ? PL : PD));
        for (const y of [1.0, Hc - 1.0]) panel.add(boxMesh(0, y, -0.25, Wc - 0.7, 0.28, 0.12, BA));
        panel.add(boxMesh(0, Hc / 2, -0.26, 0.26, Hc, 0.1, RO));
        panel.position.set(0, 0, -Dc / 2 + 0.2);
        // 中身：苗の山と、種の袋
        const SG = ['#5fbf4a', '#86cc4e', '#3f8f3a'], SK = '#e3cf96';
        for (let k = 0; k < 26; k++) {
          const x = -2.4 + (k % 6) * 0.95, z = -1.6 + Math.floor(k / 6) * 0.8, h = 0.6 + ((k * 7) % 5) * 0.35;
          stuff.add(boxMesh(x, 0.3 + h / 2, z, 0.7, h, 0.6, k % 4 === 0 ? SK : SG[k % 3]));
        }
        g.add(body, panel, stuff);
        parts.push(body, panel, stuff);
      } else if (pr.type === 'float') {
        // 海から流れ着く物（建物の形をそのまま使う）。from（海）→ at（浜）へ t0〜t1 で寄ってくる
        const def = (window.__BUILD_DEFS || {})[pr.kind || 'bigcrate'];
        const inner = new GroupC();
        for (const b of def.boxes) inner.add(boxMesh(b.p[0], b.p[1], b.p[2], b.s[0], b.s[1], b.s[2], b.c));
        g.add(inner);
        parts.push(inner);
        const F = resolve(pr.from || pr.at, pr.t0 || 0); pr._f = [F.x, F.z]; pr._a = [P0.x, P0.z];
      } else if (pr.type === 'whale') {
        const G = whaleGeo(pr), body = new GroupC(), spout = new GroupC();
        const N = Math.ceil(G.L / 18), seg = G.L / N, W = pr.W, H = pr.H, rr = (k) => hash01('whale', k);
        for (let i = 0; i < N; i++) {
          const sx = (i + 0.5) / N, P = whaleProf(sx), x = sx * G.L, top = H * P.h, w = 2 * W * P.w;
          body.add(boxMesh(x, (top - 26) / 2, 0, seg + 0.6, top + 26, w, '#3c5a82'));
          body.add(boxMesh(x, top + 0.05, 0, seg + 0.6, 0.3, Math.min(8, w * 0.3), '#7f9cbf'));       // 背中の道
          body.add(boxMesh(x, top * 0.35, 0, seg + 0.6, top * 0.4, w + 1.2, '#dfe6ee'));               // おなかの白
          if (rr(i) < 0.35) body.add(boxMesh(x + (rr(i + 99) - 0.5) * seg, top + 0.5, (rr(i + 7) - 0.5) * w * 0.7, 2.2, 1.2, 2.2, '#d8d2c4')); // フジツボ
        }
        const HL = Math.min(G.L * 0.06, 110);                                                             // 頭の長さ
        body.add(boxMesh(-HL * 0.12, H * 0.42, 0, HL * 0.3, H * 0.84, 2 * W * 0.7, '#3c5a82'));          // 鼻先
        body.add(boxMesh(-HL * 0.25, H * 0.3, 0, HL * 0.12, H * 0.6, 2 * W * 0.5, '#3c5a82'));
        for (const sd of [-1, 1]) {
          const side = (x) => sd * (W * whaleProf(x / G.L).w + 1.0), ez = side(HL * 0.6);
          body.add(boxMesh(HL * 0.55, H * 0.6, ez, H * 0.5, H * 0.5, 2.4, '#ffffff'));                   // 目
          body.add(boxMesh(HL * 0.6, H * 0.6, ez + sd * 0.5, H * 0.28, H * 0.32, 2.4, '#1c1a2e'));
          body.add(boxMesh(HL * 0.62, H * 0.7, ez + sd * 0.9, H * 0.09, H * 0.09, 2.4, '#ffffff'));
          body.add(boxMesh(HL * 0.25, H * 0.3, side(HL * 0.25) + sd * 0.3, HL * 0.9, H * 0.07, 2.4, '#1c2a3e'));     // 口
          body.add(boxMesh(HL * 0.8, H * 0.28, side(HL * 0.8) + sd * 0.3, H * 0.1, H * 0.12, 2.4, '#1c2a3e'));
          body.add(boxMesh(HL * 0.35, H * 0.44, side(HL * 0.35) + sd * 0.6, H * 0.4, H * 0.12, 2.4, '#e88aa0'));       // ほっぺ
          body.add(boxMesh(HL * 1.6, H * 0.3, sd * (W + H * 0.9), H * 1.6, H * 0.14, H * 1.8, '#3c5a82'));  // むなびれ
        }
        // 尾びれは空に向けて立てる（PWA の js/whale.js と同じ。寝かせると浜をおおってしまう）
        body.add(boxMesh(G.L + H * 0.12, H * 0.6, 0, H * 0.4, H * 1.0, W * 0.4, '#3c5a82'));
        body.add(boxMesh(G.L + H * 0.3, H * 1.4, 0, H * 0.26, H * 0.6, W * 1.3, '#3c5a82'));                 // 尾びれ
        body.add(boxMesh(G.L + H * 0.3, H * 1.75, 0, H * 0.28, H * 0.16, W * 0.3, '#2a4060'));
        for (let k = 0; k < 7; k++) spout.add(boxMesh(HL * 0.9 + (k % 2) * 1.5, H + 3 + k * H * 0.32, (k % 3 - 1) * 2, H * (0.3 - k * 0.02), H * 0.34, H * (0.3 - k * 0.02), k % 2 ? '#e8f6ff' : '#ffffff'));
        for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) spout.add(boxMesh(HL * 0.9, H + 3 + H * 2.2 - k * H * 0.25, sd * (H * 0.25 + k * H * 0.22), H * 0.2, H * 0.2, H * 0.2, '#ffffff'));
        g.add(body); g.add(spout);
        parts.push(body, spout);
      } else if (pr.type === 'boat') {
        // 舟（buildings.js の形）。path: [[t, x, z], …] を水の上で進む。乗る人は acts の boat: true と seat: [横, 前]
        const def = (window.__BUILD_DEFS || {})[pr.kind || 'boat'];
        const inner = new GroupC();
        for (const b of def.boxes) inner.add(boxMesh(b.p[0], b.p[1], b.p[2], b.s[0], b.s[1], b.s[2], b.c));
        inner.scale.setScalar(pr.size || 1);
        g.add(inner);
        parts.push(inner);
      } else if (pr.type === 'balloon') {
        // 熱気球（buildings.js の balloon({ fly: true })）。乗る人は acts の balloon: true と seat: [x, z]
        const def = (window.__BUILD_DEFS || {})[pr.kind || 'balloonfly'];
        const inner = new GroupC();
        for (const b of def.boxes) inner.add(boxMesh(b.p[0], b.p[1], b.p[2], b.s[0], b.s[1], b.s[2], b.c));
        inner.scale.setScalar(pr.size || 1);
        if (pr.rot) inner.rotation.y = (pr.rot * Math.PI) / 180;
        g.add(inner);
        parts.push(inner);
      } else if (pr.type === 'flash' || pr.type === 'figure') {
        // flash：遠くで光る合図（キラッ）。blinks: [[t, 長さ], …]。screen：画面の高さに対する大きさ
        // figure：影絵の人（手をふる）。far: true なら向こうの島の地面に立つ
        let SpC = null;
        scene.traverse((o) => { if (!SpC && o.isSprite) SpC = o; });
        const cv = document.createElement('canvas');
        if (pr.type === 'flash') {
          cv.width = cv.height = 64;
          const x2 = cv.getContext('2d'), gr = x2.createRadialGradient(32, 32, 0, 32, 32, 32);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,250,210,1)'); gr.addColorStop(0.45, 'rgba(255,220,120,0.45)'); gr.addColorStop(1, 'rgba(255,200,80,0)');
          x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
          x2.fillStyle = 'rgba(255,255,255,0.95)'; x2.fillRect(30, 0, 4, 64); x2.fillRect(0, 30, 64, 4);
        } else {
          cv.width = 36; cv.height = 24;
          const x2 = cv.getContext('2d'), px = (x, y, w, h, c) => { x2.fillStyle = c; x2.fillRect(x, y, w, h); };
          for (const f of [0, 1]) {
            const o = f * 18, C = pr.color || '#1d1828';
            px(o + 3, 5, 12, 1, C); px(o + 6, 2, 6, 3, C); // 麦わら帽子のかげ
            px(o + 6, 6, 6, 4, C); px(o + 7, 10, 4, 1, C); // 頭
            px(o + 5, 11, 8, 6, C); // 体
            px(o + 6, 17, 2, 6, C); px(o + 10, 17, 2, 6, C); // 脚
            px(o + 3, 11, 2, 5, C); // 下ろした腕
            if (f === 0) { px(o + 13, 4, 2, 8, C); px(o + 13, 3, 3, 2, C); } else { px(o + 13, 10, 2, 2, C); px(o + 15, 6, 2, 5, C); px(o + 15, 5, 2, 1, C); } // ふる腕
          }
        }
        const tex = new SpC.material.map.constructor(cv);
        tex.magFilter = 1003; tex.minFilter = 1003; tex.needsUpdate = true;
        if (SpC.material.map.colorSpace) tex.colorSpace = SpC.material.map.colorSpace;
        if (pr.type === 'figure') { tex.repeat.set(0.5, 1); }
        const m = new SpC.material.constructor({ map: tex, transparent: true, depthWrite: false, depthTest: pr.type === 'figure', ...(pr.type === 'flash' ? { blending: 2 } : {}) });
        const sp = new SpC.constructor(m);
        sp.renderOrder = 9;
        sp.center.set(0.5, pr.type === 'figure' ? 0 : 0.5);
        g.position.set(P0.x, 0, P0.z);
        const far = a.actors.far;
        const gy = pr.far && far ? Math.max(0.45, far.heightAt(P0.x, P0.z)) : yAt(P0.x, P0.z);
        sp.position.set(0, gy + (pr.up || 0), 0);
        if (pr.type === 'figure') sp.scale.set(2.9 * (pr.size || 1), 3.9 * (pr.size || 1), 1);
        g.add(sp); parts.push(sp);
      } else if (pr.type === 'smoke') {
        // 浜ののろし：焚き火と、立ちのぼる煙（t0 で火がつく）
        g.add(boxMesh(0, 0.25, 0, 2.2, 0.5, 2.2, '#5b5f68'), boxMesh(0, 0.8, 0, 1.4, 0.8, 1.4, '#7a4f2c'));
        const fire = boxMesh(0, 1.5, 0, 0.9, 1.2, 0.9, '#ff9a2e'), core = boxMesh(0, 1.8, 0, 0.5, 0.9, 0.5, '#ffe08a');
        g.add(fire, core); parts.push(fire, core);
        for (let k = 0; k < 14; k++) { const m = boxMesh(0, 0, 0, 1, 1, 1, k % 2 ? '#b4aebd' : '#9a94a4'); m.userData.k = k; g.add(m); parts.push(m); }
      } else if (pr.type === 'items') {
        // 壺の中身：items: [[x, z, 種類], …] を t0〜t1 で順にとび出させる（map・egg・iron・gold・seeds・sake・snake）
        g.position.set(0, 0, 0); g.rotation.y = 0;
        const K = {
          map: [[0, 0.06, 0, 1.6, 0.1, 1.2, '#e2c88c'], [0.3, 0.12, 0.1, 0.4, 0.04, 0.08, '#c0392f'], [0.3, 0.12, 0.1, 0.08, 0.04, 0.4, '#c0392f']],
          egg: [[0, 0.5, 0, 0.8, 1.0, 0.8, '#f7f2e6'], [0, 0.6, 0, 0.95, 0.6, 0.95, '#f7f2e6'], [0, 1.05, 0, 0.5, 0.2, 0.5, '#f7f2e6']],
          iron: [[0, 0.2, 0, 1.2, 0.4, 0.5, '#8d939c'], [0.1, 0.6, 0.05, 1.0, 0.4, 0.45, '#a9afb8'], [-0.1, 1.0, 0, 0.8, 0.35, 0.4, '#7c828b']],
          gold: [[0, 0.15, 0, 1.4, 0.3, 1.2, '#e8b830'], [0.1, 0.4, 0, 0.9, 0.25, 0.8, '#f6d34a'], [-0.3, 0.6, 0.2, 0.3, 0.3, 0.3, '#3fb8e0'], [0.3, 0.6, -0.1, 0.25, 0.25, 0.25, '#e0405a']],
          seeds: [[0, 0.4, 0, 0.9, 0.8, 0.8, '#b98952'], [0, 0.85, 0, 0.5, 0.2, 0.5, '#8a5a34'], [0.5, 0.06, 0.4, 0.12, 0.08, 0.12, '#5a3a22'], [-0.4, 0.06, 0.5, 0.12, 0.08, 0.12, '#5a3a22']],
          sake: [[0, 0.5, 0, 0.6, 1.0, 0.6, '#f4f1ea'], [0, 1.1, 0, 0.3, 0.3, 0.3, '#f4f1ea'], [0, 0.55, 0, 0.62, 0.2, 0.62, '#2b4f8a']],
          snake: [[0, 0.15, 0, 0.3, 0.3, 0.3, '#4f9a3a'], [0.35, 0.12, 0.05, 0.3, 0.24, 0.3, '#5aa64a'], [0.7, 0.1, 0, 0.3, 0.2, 0.3, '#4f9a3a'], [1.05, 0.08, -0.05, 0.28, 0.16, 0.28, '#5aa64a'], [-0.2, 0.2, 0, 0.16, 0.1, 0.32, '#e0405a']],
        };
        // 19日目：×印の中身（lion・chest・goldbar・diamond・stele・deer・bear・boar・chair・table・cheese・hen・xmark・dog・smallbox・hole）
        const legs = (xs, zs, h, c, w = 0.2) => xs.flatMap((lx) => zs.map((lz) => [lx, h / 2, lz, w, h, w, c]));
        Object.assign(K, {
          lion: [[0, 0.75, 0, 1.8, 0.8, 0.9, '#d9a441'], ...legs([-0.65, 0.65], [-0.3, 0.3], 0.5, '#c48f33', 0.26), [0.95, 1.25, 0, 0.55, 1.25, 1.25, '#8a5420'], [1.15, 1.25, 0, 0.6, 0.7, 0.7, '#e0b050'], [1.47, 1.12, 0, 0.06, 0.18, 0.24, '#3a2a1a'], [1.46, 1.4, 0.17, 0.04, 0.12, 0.1, '#231d36'], [1.46, 1.4, -0.17, 0.04, 0.12, 0.1, '#231d36'], [-1.1, 1.0, 0, 0.5, 0.12, 0.12, '#c48f33'], [-1.38, 1.0, 0, 0.2, 0.24, 0.24, '#8a5420']],
          chest: [[0, 0.4, 0, 1.4, 0.8, 0.9, '#8a5a34'], [-0.5, 0.41, 0, 0.12, 0.82, 0.92, '#e8b830'], [0.5, 0.41, 0, 0.12, 0.82, 0.92, '#e8b830'], [0, 0.82, 0, 1.25, 0.1, 0.75, '#f6d34a'], [-0.3, 0.92, 0.1, 0.2, 0.2, 0.2, '#3fb8e0'], [0.25, 0.92, -0.1, 0.2, 0.2, 0.2, '#e0405a'], [0, 1.15, -0.5, 1.4, 0.6, 0.12, '#7a4f2c']],
          goldbar: [[0, 0.12, -0.26, 0.9, 0.24, 0.45, '#e8b830'], [0, 0.12, 0.26, 0.9, 0.24, 0.45, '#e8b830'], [0, 0.36, 0, 0.9, 0.24, 0.45, '#f6d34a'], [0.4, 0.06, 0.6, 0.3, 0.12, 0.3, '#f6d34a']],
          diamond: [[0, 0.15, 0, 0.3, 0.2, 0.3, '#6fd0f0'], [0, 0.35, 0, 0.6, 0.25, 0.6, '#9fe6ff'], [0, 0.55, 0, 0.42, 0.16, 0.42, '#dff8ff']],
          stele: [[0, 0.1, 0, 1.4, 0.2, 0.8, '#6f6d67'], [0, 1.1, 0, 1.0, 2.0, 0.4, '#8c8a83'], [0.51, 1.6, 0, 0.02, 0.08, 0.28, '#4a4842'], [0.51, 1.3, 0, 0.02, 0.08, 0.28, '#4a4842'], [0.51, 1.0, 0, 0.02, 0.08, 0.28, '#4a4842'], [0.51, 0.7, 0, 0.02, 0.08, 0.2, '#4a4842']],
          deer: [[0, 0.95, 0, 1.2, 0.5, 0.45, '#a8703a'], ...legs([-0.45, 0.45], [-0.15, 0.15], 0.72, '#8a5a2c', 0.14), [0.55, 1.3, 0, 0.24, 0.5, 0.24, '#a8703a'], [0.78, 1.55, 0, 0.45, 0.28, 0.28, '#a8703a'], [0.66, 1.9, 0.12, 0.06, 0.45, 0.06, '#e8d8b0'], [0.66, 1.9, -0.12, 0.06, 0.45, 0.06, '#e8d8b0'], [0.2, 1.08, 0.23, 0.1, 0.1, 0.02, '#f4ecd8'], [-0.2, 1.0, 0.23, 0.1, 0.1, 0.02, '#f4ecd8']],
          bear: [[0, 0.8, 0, 1.4, 0.95, 0.9, '#5a3a24'], ...legs([-0.45, 0.45], [-0.28, 0.28], 0.4, '#4a2e1c', 0.3), [0.85, 1.15, 0, 0.6, 0.6, 0.6, '#5a3a24'], [1.2, 1.05, 0, 0.18, 0.25, 0.3, '#c9a07a'], [0.75, 1.5, 0.22, 0.16, 0.16, 0.1, '#4a2e1c'], [0.75, 1.5, -0.22, 0.16, 0.16, 0.1, '#4a2e1c']],
          boar: [[0, 0.55, 0, 1.2, 0.65, 0.7, '#6e5a48'], ...legs([-0.4, 0.4], [-0.22, 0.22], 0.28, '#4e3e30', 0.2), [0.7, 0.55, 0, 0.4, 0.45, 0.48, '#6e5a48'], [0.95, 0.5, 0, 0.12, 0.22, 0.26, '#d9a0a0'], [0.92, 0.42, 0.18, 0.1, 0.2, 0.05, '#f4f1ea'], [0.92, 0.42, -0.18, 0.1, 0.2, 0.05, '#f4f1ea'], [0, 0.92, 0, 1.0, 0.1, 0.12, '#3e3026']],
          chair: [[0, 0.5, 0, 0.6, 0.1, 0.6, '#b07a45'], [-0.25, 0.95, 0, 0.1, 0.8, 0.6, '#b07a45'], ...legs([-0.25, 0.25], [-0.25, 0.25], 0.45, '#8a5a34', 0.08)],
          table: [[0, 0.78, 0, 1.3, 0.12, 0.8, '#c08a50'], ...legs([-0.55, 0.55], [-0.32, 0.32], 0.72, '#8a5a34', 0.1)],
          cheese: [[0, 0.22, 0, 0.9, 0.44, 0.6, '#f6c42a'], [0.2, 0.3, 0.31, 0.14, 0.14, 0.02, '#e0a020'], [-0.2, 0.15, 0.31, 0.1, 0.1, 0.02, '#e0a020'], [0.46, 0.25, 0, 0.02, 0.12, 0.14, '#e0a020']],
          hen: [[0, 0.45, 0, 0.6, 0.45, 0.45, '#ffffff'], [0.3, 0.8, 0, 0.3, 0.3, 0.3, '#ffffff'], [0.3, 1.0, 0, 0.16, 0.12, 0.08, '#e0405a'], [0.5, 0.78, 0, 0.12, 0.08, 0.1, '#f6a12a'], [-0.32, 0.6, 0, 0.12, 0.3, 0.3, '#e8e4dc'], ...legs([0], [-0.1, 0.1], 0.22, '#f6a12a', 0.06)],
          xmark: [-3, -2, -1, 0, 1, 2, 3].flatMap((k) => [[k * 0.4, 0.05, k * 0.4, 0.5, 0.1, 0.5, '#c0392f'], [k * 0.4, 0.05, -k * 0.4, 0.5, 0.1, 0.5, '#c0392f']]),
          dog: [[0, 0.5, 0, 0.9, 0.42, 0.4, '#c9945a'], ...legs([-0.32, 0.32], [-0.12, 0.12], 0.32, '#b07a45', 0.12), [0.5, 0.78, 0, 0.42, 0.36, 0.36, '#c9945a'], [0.74, 0.72, 0, 0.12, 0.14, 0.18, '#3a2a1a'], [0.42, 1.0, 0.13, 0.12, 0.16, 0.08, '#8a5a34'], [0.42, 1.0, -0.13, 0.12, 0.16, 0.08, '#8a5a34'], [-0.52, 0.8, 0, 0.1, 0.35, 0.1, '#c9945a']],
          smallbox: [[0, 0.25, 0, 0.6, 0.5, 0.45, '#6e4a2a'], [0, 0.26, 0, 0.62, 0.08, 0.47, '#e8b830'], [0.31, 0.3, 0, 0.04, 0.18, 0.14, '#e8b830']],
          letter: [[0, 0.04, 0, 0.9, 0.06, 0.65, '#f3e6c4'], [0, 0.08, 0, 0.5, 0.03, 0.05, '#b08a5a'], [0, 0.08, 0.15, 0.6, 0.03, 0.05, '#b08a5a'], [0.3, 0.09, -0.2, 0.16, 0.05, 0.16, '#c0392f']],
          key: [[0, 0.06, 0, 0.9, 0.1, 0.12, '#e8b830'], [-0.5, 0.06, 0, 0.36, 0.1, 0.36, '#e8b830'], [-0.5, 0.07, 0, 0.14, 0.11, 0.14, '#7a5a1a'], [0.36, 0.06, 0.12, 0.1, 0.1, 0.16, '#e8b830'], [0.2, 0.06, 0.12, 0.1, 0.1, 0.12, '#e8b830']],
          button: [[0, 0.15, 0, 0.8, 0.3, 0.8, '#3a3a44'], [0, 0.38, 0, 0.46, 0.18, 0.46, '#e0302a'], [0.3, 0.31, 0.3, 0.12, 0.02, 0.12, '#f6d34a']],
          orb: [[0, 0.4, 0, 0.6, 0.6, 0.6, '#9a6ae8'], [0, 0.4, 0, 0.72, 0.4, 0.4, '#b48af0'], [0, 0.4, 0, 0.4, 0.72, 0.4, '#b48af0'], [0.12, 0.56, 0.2, 0.14, 0.14, 0.14, '#ffffff']],
          onigiri: [[0, 0.25, 0, 0.7, 0.5, 0.35, '#ffffff'], [0, 0.55, 0, 0.4, 0.2, 0.35, '#ffffff'], [0, 0.18, 0, 0.36, 0.34, 0.37, '#1f3a2a']],
          bone: [[0, 0.1, 0, 0.9, 0.16, 0.18, '#f4efe2'], [-0.48, 0.1, 0.1, 0.2, 0.2, 0.2, '#f4efe2'], [-0.48, 0.1, -0.1, 0.2, 0.2, 0.2, '#f4efe2'], [0.48, 0.1, 0.1, 0.2, 0.2, 0.2, '#f4efe2'], [0.48, 0.1, -0.1, 0.2, 0.2, 0.2, '#f4efe2']],
          match: [[0, 0.12, 0, 0.7, 0.24, 0.5, '#d9a441'], [0, 0.25, 0, 0.5, 0.02, 0.36, '#c0392f'], [0.5, 0.05, 0.3, 0.6, 0.05, 0.05, '#e8d8b0'], [0.82, 0.06, 0.3, 0.1, 0.08, 0.08, '#c0392f']],
          kitchen: [[0, 0.45, 0, 1.4, 0.9, 0.7, '#e8e4dc'], [-0.35, 0.92, 0, 0.42, 0.05, 0.42, '#2a2a30'], [0.3, 0.92, 0, 0.42, 0.05, 0.42, '#2a2a30'], [0.3, 1.05, 0, 0.36, 0.2, 0.36, '#9aa4ae'], [0, 0.45, 0.36, 1.2, 0.05, 0.02, '#9aa4ae']],
          dino: [[0, 0.6, 0, 1.0, 0.55, 0.5, '#5fae4a'], ...legs([-0.3, 0.3], [-0.15, 0.15], 0.35, '#4a8e3a', 0.18), [0.55, 1.0, 0, 0.3, 0.6, 0.3, '#5fae4a'], [0.75, 1.3, 0, 0.5, 0.3, 0.32, '#5fae4a'], [0.95, 1.36, 0.1, 0.06, 0.08, 0.06, '#231d36'], [-0.7, 0.62, 0, 0.6, 0.22, 0.22, '#5fae4a'], [0, 0.92, 0, 0.6, 0.12, 0.08, '#f6a12a']],
          whistle: [[0, 0.15, 0, 0.7, 0.3, 0.3, '#c8ccd4'], [0.45, 0.2, 0, 0.3, 0.38, 0.38, '#c8ccd4'], [-0.1, 0.32, 0, 0.16, 0.06, 0.2, '#3a3a44'], [-0.42, 0.15, 0, 0.16, 0.1, 0.1, '#e0405a']],
          portal: [[0, 0.04, 0, 2.6, 0.08, 0.3, '#9a6ae8'], [0, 0.04, 0, 0.3, 0.08, 2.6, '#9a6ae8'], [0.9, 0.05, 0.9, 0.5, 0.1, 0.5, '#c8a8ff'], [-0.9, 0.05, -0.9, 0.5, 0.1, 0.5, '#c8a8ff'], [0.9, 0.05, -0.9, 0.5, 0.1, 0.5, '#c8a8ff'], [-0.9, 0.05, 0.9, 0.5, 0.1, 0.5, '#c8a8ff']],
          hole: [[0, 0.03, 0, 1.4, 0.06, 1.4, '#4a3424'], [0.9, 0.15, 0.3, 0.5, 0.3, 0.5, '#7a5a3c'], [-0.8, 0.12, -0.4, 0.4, 0.24, 0.4, '#7a5a3c']],
        });
        // 21日目：クジラの口の中（前は +z。カメラのほうを向ける）
        const ring = (r, n, y, s, c, flat = false) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return flat ? [Math.cos(a) * r, y, Math.sin(a) * r, s, s * 0.8, s, c] : [Math.cos(a) * r, y + Math.sin(a) * r, 0, s, s, s * 0.6, c]; });
        Object.assign(K, {
          chestc: [[0, 0.4, 0, 1.4, 0.8, 0.9, '#8a5a34'], [-0.5, 0.41, 0, 0.12, 0.82, 0.92, '#e8b830'], [0.5, 0.41, 0, 0.12, 0.82, 0.92, '#e8b830'], [0, 0.95, 0, 1.44, 0.32, 0.94, '#7a4f2c'], [0, 1.12, 0, 1.3, 0.06, 0.8, '#e8b830'], [0, 0.72, 0.46, 0.26, 0.3, 0.06, '#f6d34a'], [0, 0.68, 0.49, 0.08, 0.12, 0.02, '#231d36']],
          minitown: [[0, 0.03, 0, 2.2, 0.06, 1.6, '#c9b48a'], [-0.6, 0.25, -0.3, 0.4, 0.4, 0.4, '#f4ecd8'], [-0.6, 0.52, -0.3, 0.46, 0.16, 0.46, '#c0392f'], [0.1, 0.3, -0.4, 0.4, 0.5, 0.4, '#e8d8b0'], [0.1, 0.62, -0.4, 0.46, 0.16, 0.46, '#3f7fe0'],
            [0.7, 0.22, -0.2, 0.36, 0.36, 0.36, '#f4ecd8'], [0.7, 0.47, -0.2, 0.42, 0.14, 0.42, '#57b86b'], [-0.2, 0.2, 0.35, 0.34, 0.34, 0.34, '#fff4dc'], [-0.2, 0.43, 0.35, 0.4, 0.14, 0.4, '#e8b830'], [0.55, 0.38, 0.4, 0.18, 0.7, 0.18, '#d8d2c4'], [0.55, 0.78, 0.4, 0.26, 0.12, 0.26, '#c0392f'], [0, 0.07, 0, 2.0, 0.02, 0.18, '#8a8478']],
          spa: [...ring(0.85, 10, 0.18, 0.34, '#8d939c', true), [0, 0.14, 0, 1.4, 0.12, 1.4, '#5cc8e8'], [0.2, 0.7, 0, 0.3, 0.3, 0.3, '#f4f4f4'], [-0.25, 1.0, 0.1, 0.36, 0.36, 0.36, '#ffffff'], [0.05, 1.35, -0.1, 0.3, 0.3, 0.3, '#f4f4f4']],
          park: [[0, 0.1, 0, 1.6, 0.2, 0.8, '#8a5a34'], [-0.5, 0.9, 0, 0.12, 1.6, 0.12, '#c8ccd4'], [0.5, 0.9, 0, 0.12, 1.6, 0.12, '#c8ccd4'], ...ring(0.8, 12, 1.7, 0.18, '#e0405a'),
            ...[0, 1, 2, 3, 4, 5].map((k) => { const a = (k / 6) * Math.PI * 2; return [Math.cos(a) * 0.8, 1.7 + Math.sin(a) * 0.8 - 0.18, 0.1, 0.26, 0.22, 0.26, ['#f6d34a', '#3fb8e0', '#57b86b'][k % 3]]; }), [0, 1.7, 0, 0.2, 0.2, 0.3, '#f6d34a']],
          fishbone: [[0, 0.06, 0, 1.6, 0.08, 0.1, '#f4f1ea'], ...[-0.5, -0.25, 0, 0.25, 0.5].flatMap((x) => [[x, 0.06, 0.2, 0.06, 0.06, 0.34, '#f4f1ea'], [x, 0.06, -0.2, 0.06, 0.06, 0.34, '#f4f1ea']]), [0.95, 0.12, 0, 0.42, 0.24, 0.36, '#f4f1ea'], [1.08, 0.18, 0.1, 0.08, 0.06, 0.06, '#231d36'], [-0.95, 0.06, 0.2, 0.3, 0.06, 0.18, '#f4f1ea'], [-0.95, 0.06, -0.2, 0.3, 0.06, 0.18, '#f4f1ea']],
          islet: [[0, 0.08, 0, 1.8, 0.16, 1.4, '#3aa7e0'], [0, 0.22, 0, 1.2, 0.2, 0.9, '#f0dc9c'], [0, 0.38, 0, 0.7, 0.16, 0.5, '#e8cc84'], [0.1, 0.9, 0, 0.12, 1.0, 0.12, '#8f5f38'], [0.1, 1.42, 0, 0.9, 0.08, 0.24, '#3fae4f'], [0.1, 1.42, 0, 0.24, 0.08, 0.9, '#3fae4f'], [0.1, 1.5, 0, 0.3, 0.12, 0.3, '#57d36b']],
          foods: [[0, 0.1, 0, 1.6, 0.2, 1.0, '#b07a45'], [-0.45, 0.35, -0.1, 0.6, 0.24, 0.24, '#7fb0e0'], [-0.15, 0.37, -0.1, 0.12, 0.2, 0.3, '#5f8fc0'], [0.35, 0.38, -0.15, 0.4, 0.36, 0.4, '#5fae4a'], [0.35, 0.5, -0.15, 0.3, 0.2, 0.3, '#8fd06a'],
            [-0.3, 0.3, 0.3, 0.5, 0.12, 0.12, '#f08a2e'], [0.05, 0.3, 0.3, 0.12, 0.12, 0.12, '#3fae4f'], [0.5, 0.32, 0.3, 0.36, 0.2, 0.28, '#d9534f'], [0.62, 0.32, 0.3, 0.1, 0.1, 0.1, '#f4ecd8']],
          ballpool: [[0, 0.25, 0, 1.6, 0.5, 1.2, '#3f7fe0'], [0, 0.26, 0, 1.4, 0.46, 1.0, '#ffffff'], ...Array.from({ length: 20 }, (_, k) => [((k * 37) % 13) / 13 * 1.2 - 0.6, 0.5 + (k % 3) * 0.06, ((k * 17) % 9) / 9 * 0.8 - 0.4, 0.22, 0.22, 0.22, ['#e0405a', '#f6d34a', '#3fb8e0', '#57b86b', '#b06ae8'][k % 5]])],
          castle: [[0, 0.4, 0, 1.4, 0.8, 1.0, '#7fc4d8'], [-0.6, 0.7, 0.4, 0.34, 1.4, 0.34, '#6aaec8'], [0.6, 0.7, 0.4, 0.34, 1.4, 0.34, '#6aaec8'], [0, 1.0, -0.2, 0.5, 1.6, 0.5, '#8fd0e0'], [0, 1.9, -0.2, 0.06, 0.4, 0.06, '#5a3a22'], [0.15, 2.0, -0.2, 0.26, 0.16, 0.04, '#e0405a'],
            [-0.6, 1.5, 0.4, 0.42, 0.2, 0.42, '#3f7fe0'], [0.6, 1.5, 0.4, 0.42, 0.2, 0.42, '#3f7fe0'], [0, 0.3, 0.51, 0.36, 0.5, 0.04, '#2c4466'], [-0.3, 0.12, 0.7, 0.2, 0.06, 0.2, '#f4c2d6']],
          wreck: [[0, 0.3, 0, 1.8, 0.4, 0.7, '#6e4a2a'], [0.2, 0.6, 0, 1.2, 0.3, 0.6, '#7a5a3c'], [-0.75, 0.55, 0, 0.3, 0.5, 0.62, '#5a3a22'], [0.2, 1.1, 0, 0.1, 1.2, 0.1, '#5a3a22'], [0.32, 1.45, 0, 0.3, 0.5, 0.04, '#d8d2c4'], [0.6, 0.62, 0.32, 0.4, 0.2, 0.04, '#3a2a1a'], [0.95, 0.12, 0, 0.3, 0.24, 0.5, '#5fae4a']],
          newship: [[0, 0.25, 0, 1.9, 0.4, 0.7, '#f4f6fa'], [0.85, 0.2, 0, 0.4, 0.3, 0.5, '#f4f6fa'], [0, 0.32, 0.36, 1.8, 0.1, 0.02, '#3f7fe0'], [-0.2, 0.62, 0, 0.9, 0.36, 0.56, '#e8eef6'], [-0.2, 0.68, 0.29, 0.7, 0.14, 0.02, '#2c4466'], [-0.45, 0.95, 0, 0.16, 0.3, 0.16, '#e0405a'], [-0.95, 0.3, 0, 0.12, 0.3, 0.3, '#8d939c']],
          dragon: [[0, 0.35, 0, 0.6, 0.4, 0.4, '#5fae4a'], ...legs([-0.18, 0.18], [-0.12, 0.12], 0.2, '#4a8e3a', 0.12), [0.05, 0.75, 0.12, 0.28, 0.4, 0.28, '#5fae4a'], [0.05, 0.98, 0.25, 0.24, 0.2, 0.3, '#6fc45a'], [0.0, 1.02, 0.4, 0.06, 0.06, 0.02, '#231d36'], [0.12, 1.02, 0.4, 0.06, 0.06, 0.02, '#231d36'],
            [-0.32, 0.62, -0.05, 0.4, 0.04, 0.3, '#8fd06a'], [0.38, 0.62, -0.05, 0.4, 0.04, 0.3, '#8fd06a'], [0, 0.28, -0.38, 0.14, 0.14, 0.4, '#5fae4a'], [0, 0.18, -0.6, 0.1, 0.1, 0.2, '#4a8e3a']],
          collar: [...ring(0.75, 14, 0.12, 0.2, '#e0405a', true), [0, 0.12, 0.75, 0.24, 0.26, 0.2, '#e8b830'], [0, 0.0, 1.05, 0.5, 0.12, 0.42, '#f4ecd8'], [0, 0.04, 1.05, 0.36, 0.06, 0.06, '#231d36'], [0, 0.04, 1.15, 0.28, 0.06, 0.06, '#231d36']],
          cockpit: [[0, 0.35, -0.2, 1.4, 0.7, 0.5, '#3a4a5c'], [0, 0.72, -0.12, 1.3, 0.06, 0.4, '#5a6a7c'], [-0.4, 0.78, -0.12, 0.14, 0.06, 0.14, '#e0405a'], [0, 0.78, -0.12, 0.14, 0.06, 0.14, '#f6d34a'], [0.4, 0.78, -0.12, 0.14, 0.06, 0.14, '#57d36b'],
            [0, 1.05, 0.1, 0.08, 0.6, 0.08, '#8a5a34'], ...ring(0.36, 10, 1.3, 0.1, '#b07a45').map((b) => [b[0], b[1], 0.16, b[3], b[4], b[5], b[6]]), [0, 0.3, 0.75, 0.6, 0.1, 0.5, '#c0392f'], [0, 0.55, 1.0, 0.6, 0.5, 0.08, '#c0392f'], ...legs([-0.22, 0.22], [0.55, 0.95], 0.25, '#5a3a22', 0.08)],
        });
        for (const [x, z, kind, sz, ry] of pr.items) {
          const m = new GroupC();
          for (const [bx, by, bz, w, h, d, c] of K[kind] || K.gold) m.add(boxMesh(bx, by, bz, w, h, d, c));
          m.userData = { x, z, kind, y: yAt(x, z) + (pr.lift || 0), ry: ry || 0 };
          m.position.set(x, m.userData.y, z); m.scale.setScalar((pr.size || 1.4) * (sz || 1)); m.visible = false;
          g.add(m); parts.push(m);
        }
      } else if (pr.type === 'heads') {
        // 石の顔を、浜に一列にならべる：heads: [[x, z], …] を t0〜t1 で順に（顔は rot の向き）
        g.position.set(0, 0, 0); g.rotation.y = 0;
        for (const [x, z] of pr.heads) {
          const m = new GroupC();
          m.add(boxMesh(0, 0.8, 0, 1.0, 1.6, 0.8, '#8d8a86'), boxMesh(0, 1.55, 0.05, 1.1, 0.25, 0.9, '#77736f'));
          m.add(boxMesh(-0.25, 1.15, 0.41, 0.22, 0.14, 0.04, '#2a2624'), boxMesh(0.25, 1.15, 0.41, 0.22, 0.14, 0.04, '#2a2624'), boxMesh(0, 0.9, 0.45, 0.18, 0.4, 0.12, '#77736f'), boxMesh(0, 0.5, 0.41, 0.4, 0.1, 0.04, '#2a2624'));
          m.position.set(x, yAt(x, z) - 0.05, z); m.rotation.y = ((pr.rot || 0) * Math.PI) / 180; m.scale.setScalar(pr.size || 1); m.visible = false;
          g.add(m); parts.push(m);
        }
      } else if (pr.type === 'marks') {
        // 足あと：marks: [[x, z], …] を t0〜t1 で順に見せる。y を書けば、その高さ（地形の無い所）
        g.position.set(0, 0, 0); g.rotation.y = 0;
        for (const [x, z, r] of pr.marks) {
          const y = (pr.y ?? yAt(x, z)) + 0.04;
          const m = new GroupC();
          m.add(boxMesh(-0.25, 0, 0, 0.32, 0.08, 0.55, pr.color || '#6e5a3c'), boxMesh(0.25, 0, 0.45, 0.32, 0.08, 0.55, pr.color || '#6e5a3c'));
          m.position.set(x, y, z); m.rotation.y = r || 0; m.scale.setScalar(pr.size || 1); m.visible = false;
          g.add(m); parts.push(m);
        }
      } else if (pr.type === 'shadow') {
        // 空を何かが横切る影：だ円（ドット風に段々）。地形や人の上にも重なる（雲の影のように）
        let BasicM = null;
        scene.traverse((o) => { if (!BasicM && o.isMesh && o.material && o.material.isMeshBasicMaterial) BasicM = o.material.constructor; });
        const mat = new BasicM({ color: pr.color || '#0b0a14', transparent: true, opacity: pr.opacity ?? 0.38, depthTest: false, depthWrite: false });
        const rows = [0.5, 0.78, 0.94, 1, 1, 0.94, 0.78, 0.5];
        const W0 = pr.w || 40, D0 = pr.d || 26;
        rows.forEach((f, k) => { const m = new MeshC(unit, mat); m.position.set(0, 0, -D0 / 2 + (k + 0.5) * (D0 / rows.length)); m.scale.set(W0 * f, 0.05, D0 / rows.length + 0.02); m.renderOrder = 7; g.add(m); });
        if (pr.wing) for (const sgn of [-1, 1]) { const m = new MeshC(unit, mat); m.position.set(sgn * W0 * 0.75, 0, D0 * 0.05); m.scale.set(W0 * 0.7, 0.05, D0 * 0.32); m.renderOrder = 7; g.add(m); }
        g.position.y = pr.y ?? 12;
        parts.push(g);
      } else if (pr.type === 'logs') {
        for (let k = 0; k < (pr.count || 3); k++) {
          const m = boxMesh(0, 0.35 + k * 0.62, (k % 2) * 0.3, 3.6, 0.6, 0.6, k % 2 ? '#8a5a34' : '#7a4f2c');
          m.visible = false; g.add(m); parts.push(m);
        }
      }
      scene.add(g);
      solids.push({ pr, g, parts, y0: g.position.y });
    }
    const solidAt = (Q, t) => {
      const pr = Q.pr;
      Q.g.visible = t >= (pr.show ?? 0) && t <= (pr.hide ?? 1e9);
      if (pr.type === 'tree') {
        const [pivot, stump] = Q.parts;
        // 切る間は小刻みに揺れ、t0〜t1 で倒れ、そのあとは横たわる
        let ang = 0, shake = 0;
        if (t >= pr.t0 && t < pr.t1) { const u = (t - pr.t0) / (pr.t1 - pr.t0); ang = (Math.PI / 2) * u * u; }
        else if (t >= pr.t1) ang = Math.PI / 2 - 0.04 * Math.max(0, 1 - (t - pr.t1) * 4) * Math.sin((t - pr.t1) * 30);
        if (pr.chop != null && t >= pr.chop && t < pr.t0) shake = 0.05 * Math.sin(t * 40);
        pivot.rotation.z = -(ang + shake);
        stump.visible = t >= pr.t0;
        pivot.visible = t <= (pr.t2 ?? 1e9);
      } else if (pr.type === 'build') {
        const n = Q.parts.length, u = Math.max(0, Math.min(1, (t - pr.t0) / (pr.t1 - pr.t0)));
        Q.parts.forEach((m, k) => {
          const st = k / n, e = Math.max(0, Math.min(1, (u - st) * n / 2.5));
          m.visible = e > 0;
          const f = m.userData.full, pop = e < 1 ? 0.6 + 0.4 * e : 1;
          m.scale.set(f[0] * pop, f[1] * e, f[2] * pop);
        });
      } else if (pr.type === 'beast') {
        const P = pr.path, n = P.length;
        let k = 0; while (k < n - 2 && t > P[k + 1][0]) k++;
        const [ta, xa, za] = P[k], [tb, xb, zb] = P[Math.min(k + 1, n - 1)];
        const u = Math.max(0, Math.min(1, (t - ta) / Math.max(0.01, tb - ta)));
        const x = xa + (xb - xa) * u, z = za + (zb - za) * u;
        const moving = u > 0 && u < 1 && (xb !== xa || zb !== za);
        const step = moving ? Math.floor(t * 8) % 2 : 0;
        Q.g.position.set(x, yAt(x, z) - 0.05 + step * 0.12 + (pr.lift || 0), z); // lift：舞台の上など、地面より高い所に立つ
        if (xb !== xa || zb !== za) Q.g.rotation.y = Math.atan2(-(zb - za), xb - xa);
        Q.parts[0].children.forEach((m) => { if (m.userData.leg != null) m.position.y = m.userData.y + (m.userData.leg === step ? 0.35 : 0); });
        // 立ち上がる（吠える）：rear: [[開始, 終わり], …]。後ろ脚を軸に前を起こす
        let up = 0;
        for (const [a, b] of pr.rear || []) if (t >= a && t <= b) up = Math.max(up, Math.sin(Math.PI * Math.min(1, (t - a) / Math.max(0.01, b - a))));
        Q.parts[0].rotation.z = up * 0.95;
        Q.parts[0].position.x = -up * 1.2;
      } else if (pr.type === 'crateopen') {
        // パタリ：ためてから一気に倒れ、地面で少し跳ねる
        const panel = Q.parts[1], u = Math.max(0, t - pr.t0);
        let a = 0;
        if (t >= pr.t0 - 0.5 && t < pr.t0) a = 0.05 * Math.sin((t - pr.t0) * 40); // ガタガタ
        else if (u > 0) { const f = Math.min(1, u / 0.45); a = (Math.PI / 2) * f * f; if (u > 0.45) a = Math.PI / 2 - 0.12 * Math.abs(Math.sin((u - 0.45) * 14)) * Math.max(0, 1 - (u - 0.45) * 2.5); }
        panel.rotation.x = -a;
        Q.g.position.y = Q.y0 + (t >= pr.t0 - 0.5 && t < pr.t0 ? 0.08 * Math.abs(Math.sin(t * 33)) : 0);
      } else if (pr.type === 'float') {
        const u = Math.max(0, Math.min(1, (t - pr.t0) / Math.max(0.01, pr.t1 - pr.t0)));
        const e = 1 - (1 - u) * (1 - u);
        const x = pr._f[0] + (pr._a[0] - pr._f[0]) * e, z = pr._f[1] + (pr._a[1] - pr._f[1]) * e;
        const wet = 1 - u; // 海の上では沈み、揺れる。浜に着くと止まる
        Q.g.position.set(x, yAt(x, z) - 0.1 - (pr.sink ?? 1.6) * wet + Math.sin(t * 2.2) * 0.35 * wet, z);
        Q.parts[0].rotation.z = Math.sin(t * 1.7) * 0.08 * wet;
        Q.parts[0].rotation.x = Math.sin(t * 1.3 + 1) * 0.06 * wet;
      } else if (pr.type === 'whale') {
        const G = whaleGeo(pr);
        Q.g.position.set(G.ax, 0.45 + whaleRise(pr, t) + Math.sin(t * 0.8) * 0.3, G.az);
        Q.g.rotation.y = Math.atan2(-G.uz, G.ux);
        const sp = pr.spout || [];
        const on = sp.length && t >= sp[0] && t <= sp[1], u = on ? Math.min(1, (t - sp[0]) / 0.5) * Math.min(1, (sp[1] - t) / 0.6) : 0;
        Q.parts[1].visible = u > 0.01; Q.parts[1].scale.set(1, Math.max(0.01, u), 1);
      } else if (pr.type === 'boat') {
        const b = boatPose(pr, t);
        Q.g.position.set(b.x, b.y, b.z);
        Q.g.rotation.y = b.th;
        Q.parts[0].rotation.z = Math.sin(t * 1.7) * 0.05;
        Q.parts[0].rotation.x = Math.sin(t * 1.2 + 1) * 0.035;
      } else if (pr.type === 'balloon') {
        const b = balloonPose(pr, t);
        Q.g.position.set(b.x, b.y, b.z);
        Q.parts[0].rotation.z = Math.sin(t * 0.7) * 0.02;
      } else if (pr.type === 'flash') {
        let on = 0;
        for (const [a0, d0] of pr.blinks || []) if (t >= a0 && t <= a0 + d0) on = Math.max(on, Math.sin(Math.PI * (t - a0) / d0));
        const sp = Q.parts[0], fovR = (cam.fov * Math.PI) / 180, dist = cam.position.distanceTo(sp.getWorldPosition(tmp));
        const sz = (pr.screen || 0.08) * 2 * Math.tan(fovR / 2) * dist * on * (1 + 0.15 * Math.sin(t * 40));
        sp.scale.set(sz, sz, 1); sp.visible = on > 0.02;
        sp.material.rotation = t * 1.5;
      } else if (pr.type === 'figure') {
        const sp = Q.parts[0], f = Math.floor(t * (pr.wave || 5)) % 2;
        sp.material.map.offset.set(f * 0.5, 0);
      } else if (pr.type === 'smoke') {
        const lit = t >= pr.t0, [fire, core, ...puffs] = Q.parts;
        fire.visible = core.visible = lit;
        fire.scale.y = 1.2 * (0.85 + 0.25 * Math.abs(Math.sin(t * 9)));
        for (const m of puffs) {
          const k = m.userData.k, age = t - pr.t0 - k * 0.14;
          m.visible = lit && age > 0;
          if (!m.visible) continue;
          const u = ((age * 0.42) + 0) % 1, H = pr.h || 18;
          const sc = (0.9 + u * 3.0) * (1 - Math.max(0, u - 0.85) / 0.15 * 0.9);
          m.position.set(Math.sin(k * 1.7 + t) * 0.4 + u * u * (pr.wind || 3), 2.2 + u * H, Math.cos(k * 2.3) * 0.4);
          m.scale.set(sc, sc * 0.8, sc);
        }
      } else if (pr.type === 'items') {
        const n = Q.parts.length, [jx, jz] = pr.from || pr.at;
        Q.parts.forEach((m, k) => {
          const a0 = pr.t0 + (k * (pr.t1 - pr.t0)) / n, e = Math.min(1, Math.max(0, (t - a0) / 0.6)), U0 = m.userData;
          m.visible = t >= a0;
          const jy = yAt(jx, jz) + 3.6;
          m.position.set(jx + (U0.x - jx) * e, U0.y + (jy - U0.y) * (1 - e) + Math.sin(e * Math.PI) * 2.5, jz + (U0.z - jz) * e);
          m.rotation.y = (1 - e) * 6 + U0.ry;
          if (U0.kind === 'snake' && pr.snakeAt != null && t > pr.snakeAt) { const w = t - pr.snakeAt; m.position.x += w * 2.2; m.position.z += Math.sin(w * 6) * 0.4; m.rotation.y = Math.sin(w * 8) * 0.4; }
        });
      } else if (pr.type === 'heads') {
        const n = Q.parts.length;
        Q.parts.forEach((m, k) => { const a0 = pr.t0 + (k * (pr.t1 - pr.t0)) / n; m.visible = t >= a0; const e = Math.min(1, (t - a0) / 0.25); m.scale.setScalar((pr.size || 1) * (e < 1 ? 0.5 + 0.5 * e + 0.15 * Math.sin(e * Math.PI) : 1)); });
      } else if (pr.type === 'marks') {
        const n = Q.parts.length;
        Q.parts.forEach((m, k) => { m.visible = t >= pr.t0 + (k * (pr.t1 - pr.t0)) / n; });
      } else if (pr.type === 'shadow') {
        const b = boatPose(pr, t);
        Q.g.position.set(b.x, pr.y ?? 12, b.z);
        Q.g.rotation.y = b.th;
      } else if (pr.type === 'logs') {
        Q.parts.forEach((m, k) => { m.visible = t >= pr.t0 + k * ((pr.t1 - pr.t0) / Q.parts.length); });
      }
    };

    // ---- 手前の木を消す（カットアウェイ）：カメラと、映したい人（注視点・画面に入る島民）を結ぶ線のそばにある木や岩を、そのコマだけ見えなくする ----
    const deco = [];
    scene.traverse((o) => {
      if (!o.isInstancedMesh || o.count < 1) return;
      const arr = o.instanceMatrix.array;
      const pos = new Float32Array(o.count * 3);
      const ext = new Float32Array(o.count); // 箱の半径（いちばん長い辺の半分）。葉のような大きな箱も、ふちまで含めて判定する
      for (let i = 0; i < o.count; i++) {
        const b = i * 16;
        pos[i * 3] = arr[b + 12]; pos[i * 3 + 1] = arr[b + 13]; pos[i * 3 + 2] = arr[b + 14];
        const sx = Math.hypot(arr[b], arr[b + 1], arr[b + 2]), sy = Math.hypot(arr[b + 4], arr[b + 5], arr[b + 6]), sz = Math.hypot(arr[b + 8], arr[b + 9], arr[b + 10]);
        ext[i] = 0.5 * Math.hypot(sx, sy, sz);
      }
      deco.push({ o, orig: new Float32Array(arr), pos, ext, hidden: [] });
    });
    const CUT_R = story.cutaway?.radius ?? 1.6; // 線からの余白（箱の大きさは別に足す）
    const cutaway = (camPos, targets) => {
      if (story.cutaway === false) return;
      const segs = targets.map((q) => { const dx = q.x - camPos.x, dy = q.y - camPos.y, dz = q.z - camPos.z; const L = Math.hypot(dx, dy, dz) || 1; return { dx: dx / L, dy: dy / L, dz: dz / L, L }; });
      for (const D of deco) {
        const arr = D.o.instanceMatrix.array;
        let dirty = false;
        for (const i of D.hidden) { arr.set(D.orig.subarray(i * 16, i * 16 + 16), i * 16); dirty = true; }
        D.hidden = [];
        const P = D.pos, E = D.ext, n = D.o.count;
        for (let i = 0; i < n; i++) {
          const px = P[i * 3] - camPos.x, py = P[i * 3 + 1] - camPos.y, pz = P[i * 3 + 2] - camPos.z;
          const e = E[i];
          for (const g of segs) {
            const along = px * g.dx + py * g.dy + pz * g.dz;
            // 箱の手前のふちが人より手前にあれば対象（中心が少し後ろでも、ふちが顔にかぶるため）。完全に人の後ろの箱は残す
            if (along + e < 0.3 || along - e > g.L - 0.3) continue;
            const ox = px - g.dx * along, oy = py - g.dy * along, oz = pz - g.dz * along;
            const r = CUT_R + e;
            if (ox * ox + oy * oy + oz * oz < r * r) {
              for (let k = 0; k < 16; k++) arr[i * 16 + k] = 0;
              D.hidden.push(i); dirty = true; break;
            }
          }
        }
        if (dirty) D.o.instanceMatrix.needsUpdate = true;
      }
    };

    S = { cast, idx, stateOf, props, propAt, camAt, story, solids, solidAt, cutaway, farSmoke: scene.getObjectByName('farSmoke') };
    // クマ（props3d の beast）の位置と向き：道すじ path を時刻で補間
    const beastPr = (story.props3d || []).find((p) => p.type === 'beast' && p.model !== 'sheep');
    const boatPr = (story.props3d || []).find((p) => p.type === 'boat');
    const balloonPr = (story.props3d || []).find((p) => p.type === 'balloon');
    const whalePrs = (story.props3d || []).filter((p) => p.type === 'whale');
    const beastAt = (t) => {
      const P = beastPr.path; let k = 0; while (k < P.length - 2 && t > P[k + 1][0]) k++;
      const [ta, xa, za] = P[k], [tb, xb, zb] = P[Math.min(k + 1, P.length - 1)];
      const u = Math.max(0, Math.min(1, (t - ta) / Math.max(0.01, tb - ta)));
      return { x: xa + (xb - xa) * u, z: za + (zb - za) * u, dx: xb - xa, dz: zb - za };
    };
    globalThis.__stagePose = (i) => {
      const id = people[i].id;
      if (!keys.has(id)) return { x: 0, y: -80, z: 0, dx: 0, dz: 1, anim: 'idle' };
      const s = stateOf(id, window.__filmT || 0);
      if (s.hide) return { x: s.x, y: -80, z: s.z, dx: 0, dz: 1, anim: 'idle' };
      if (s.boat && boatPr) {
        const t = window.__filmT || 0, b = boatPose(boatPr, t), c = Math.cos(b.th), sn = Math.sin(b.th), [sx, sz] = s.seat || [0, 0];
        return { x: b.x + sx * c + sz * sn, y: b.y + 0.95, z: b.z - sx * sn + sz * c, dx: sn, dz: c, anim: s.anim, frame: s.frame, bubble: null, line: '', torch: s.torch };
      }
      if (s.balloon && balloonPr) {
        const b = balloonPose(balloonPr, window.__filmT || 0), [sx, sz] = s.seat || [0, 0];
        return { x: b.x + sx, y: b.y + (s.seat && s.seat[2] != null ? s.seat[2] : 0.3), z: b.z + sz, dx: s.dx, dz: s.dz, anim: s.anim, frame: s.frame, bubble: null, line: '', torch: false };
      }
      if (s.ride && beastPr) {
        const t = window.__filmT || 0, b = beastAt(t), step = Math.floor(t * 8) % 2 && (b.dx || b.dz) ? 0.12 : 0;
        return { x: b.x, y: yAt(b.x, b.z) + 3.75 + step, z: b.z, dx: b.dx || s.dx, dz: b.dz || s.dz, anim: s.anim, frame: s.frame, bubble: null, line: '', torch: false };
      }
      let gy = yAt(s.x, s.z);
      { const ft = window.__filmT || 0; for (const wp of whalePrs) if (ft >= (wp.show ?? 0) && ft <= (wp.hide ?? 1e9)) { const w = whaleTop(wp, s.x, s.z, ft); if (w != null) gy = Math.max(gy, w); } }
      return { x: s.x, y: gy + (s.lift || 0), z: s.z, dx: s.dx, dz: s.dz, anim: s.anim, frame: s.frame, bubble: null, line: '', torch: s.torch };
    };
    return { cast, missing: castAll.filter((id) => !idx.has(id)), n: cast.length, groups: [...G.keys()] };
  }

  // 1コマ：カメラを置き、島民と小道具を動かして描く。名札用に各人の頭と足の画面位置を返す
  async function frame(t, vw, vh, q) {
    window.__filmT = t;
    const c = S.camAt(t);
    const sp = Math.sin(c.pol);
    cam.position.set(c.tx + c.dist * sp * Math.sin(c.az), c.ty + c.dist * Math.cos(c.pol), c.tz + c.dist * sp * Math.cos(c.az));
    if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
    cam.lookAt(c.tx, c.ty, c.tz);
    cam.updateMatrixWorld();
    const tMs = window.__BASE_T + t * 1000;
    a.world.update(tMs);
    a.world.setTimeOfDay(c.hour);
    for (const x of a.actors.actors) x.y = null;
    a.actors.update(tMs, 1 / 24, cam, { w: vw, h: vh }, -1, c.dist, -1);
    for (const P of S.props) S.propAt(P, t);
    for (const Q of S.solids) S.solidAt(Q, t);
    if (S.farSmoke && S.story.farSmokeFrom != null) S.farSmoke.visible = t >= S.story.farSmokeFrom; // のろしは台本の時刻から
    {
      const tg = [{ x: c.tx, y: c.ty, z: c.tz }];
      for (const x of a.actors.actors) {
        const q = x.sprite.position;
        if (q.y < -50 || !x.sprite.visible) continue;
        const k = x.scale || 1, hy = q.y + 3.0 * k;
        tmp.set(q.x, hy, q.z).project(cam);
        if (tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05 && cam.position.distanceTo(q) < 60) { tg.push({ x: q.x, y: hy, z: q.z }); tg.push({ x: q.x, y: q.y + 1.2 * k, z: q.z }); }
        if (tg.length > 32) break;
      }
      S.cutaway(cam.position, tg);
    }
    a.world.render();
    const proj = (x, y, z) => { tmp.set(x, y, z).project(cam); return [+(tmp.x * 0.5 + 0.5).toFixed(4), +(-tmp.y * 0.5 + 0.5).toFixed(4), tmp.z < 1]; };
    const people = {};
    for (const x of a.actors.actors) {
      const id = x.person.id;
      if (!S.cast.includes(id)) continue;
      const q2 = x.sprite.position, k = x.scale || 1;
      if (q2.y < -50) continue;
      const hd = proj(q2.x, q2.y + 3.9 * k, q2.z), ft = proj(q2.x, q2.y, q2.z);
      const on = hd[2] && ft[0] > -0.05 && ft[0] < 1.05 && hd[1] < 1.05 && ft[1] > -0.05;
      if (on) people[id] = { hx: hd[0], hy: hd[1], fx: ft[0], fy: ft[1], d: +cam.position.distanceTo(q2).toFixed(1) };
    }
    // 名前を付けた小道具（label）も、画面の位置を書き出す（合成で注釈を付ける。id は prop:<label>）
    for (const P of S.props) {
      if (!P.pr.label || !P.sp.visible) continue;
      const q3 = P.sp.position, hh = P.sp.scale.y;
      const hd = proj(q3.x, q3.y + hh, q3.z), ft = proj(q3.x, q3.y, q3.z);
      if (hd[2] && ft[0] > -0.05 && ft[0] < 1.05 && ft[1] > -0.05 && hd[1] < 1.05) people['prop:' + P.pr.label] = { hx: hd[0], hy: hd[1], fx: ft[0], fy: ft[1], d: +cam.position.distanceTo(q3).toFixed(1), prop: true };
    }
    const src = a.world.renderer.domElement;
    if (!window.__cv) { window.__cv = document.createElement('canvas'); window.__cv.width = src.width; window.__cv.height = src.height; }
    const cv = window.__cv;
    cv.getContext('2d').drawImage(src, 0, 0);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', q));
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    for (let k = 0; k < buf.length; k += 32768) bin += String.fromCharCode(...buf.subarray(k, k + 32768));
    return { b64: btoa(bin), people };
  }

  window.__ep3 = { setup, frame };
})();
