// クジラの部屋の絵を PNG にする（お部屋訪問の動画用）。PWA と同じ絵（js/roomview.js）を、その回の名簿・品物で描く。
//   node video-tools/ops/room_png.mjs --ep 21 --id marumegane4 --out video-tools/ep21/story/room.png [--hour 13] [--away] [--scale 9]
//   --hour：丸窓の外の時刻（夜は 22 など）。--away：本人がいない部屋（ふつうは、お昼寝中で本人がいる）。--tick：Zzz・動く飾りのコマ
// 名簿は video-tools/epN/input/islanders.json、品物は input/items.json と input/free.json（12時に保存したもの。無ければ品物なし）。
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
const arg = (k, d = null) => { const i = process.argv.indexOf(k); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const ep = arg('--ep'), id = arg('--id') || '', out = arg('--out');
if (!ep || !out || (!id && !process.argv.includes('--whale'))) { console.log('使い方：node video-tools/ops/room_png.mjs --ep 21 --id <InstagramID> --out <PNG> [--hour 13] [--away] [--scale 9] [--tick 0]'); process.exit(1); }
const input = path.join(REPO, 'video-tools', `ep${ep}`, 'input');
const readJson = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
const roster = readJson(path.join(input, 'islanders.json'));
if (!roster) { console.log(`止めました：${input}/islanders.json がありません`); process.exit(1); }
const items = readJson(path.join(input, 'items.json'));
const free = readJson(path.join(input, 'free.json'));
const opts = { id, day: Number(ep), hour: Number(arg('--hour', '13')), home: !process.argv.includes('--away'), scale: Number(arg('--scale', '9')), tick: Number(arg('--tick', '0')), whale: process.argv.includes('--whale'), lit: Number(arg('--lit', '0.3')) };
// --whale：クジラの断面図（みんなの部屋）を PNG に。--id の部屋を光らせる（--id - なら光らせない）。--lit：明かりのついた部屋の割合（動画用の見本）

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const base = path.join(process.env.HOME, '.cache/puppeteer/chrome-headless-shell');
  if (fs.existsSync(base)) for (const v of fs.readdirSync(base).sort().reverse()) { const p = path.join(base, v, 'chrome-headless-shell-linux64/chrome-headless-shell'); if (fs.existsSync(p)) return p; }
  return '/usr/bin/google-chrome';
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (u === '/__room.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!DOCTYPE html><meta charset="utf-8"><body></body>'); }
  const f = path.join(REPO, u);
  if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
const browser = await puppeteer.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('pageerror:', String(e).slice(0, 300)));
  await page.goto(`http://127.0.0.1:${PORT}/__room.html`, { waitUntil: 'load' });
  const res = await page.evaluate(async ({ roster, items, free, opts }) => {
    const shop = await import('/js/shop.js');
    const { supporterKey } = await import('/js/config.js');
    const { assignBeds } = await import('/js/whalebeds.js');
    const { drawRoom } = await import('/js/roomview.js');
    // PWA（js/data.js）と同じ名簿の決まり：ID が空・重なり・まだ流れ着いていない人は入れない
    const raw = Array.isArray(roster) ? roster : roster.islanders || [];
    const seen = new Set(), list = [];
    for (const p of raw) {
      const pid = String(p?.id || '').trim(), jd = Math.max(1, Math.floor(Number(p?.joinedDay) || 1));
      if (!pid || seen.has(pid) || jd > opts.day) continue;
      seen.add(pid);
      list.push({ ...p, id: pid, joinedDay: jd, displayName: p.anonymous ? '匿名の島民' : p.name || pid, relationships: p.relationships || [] });
    }
    const order = assignBeds(list);
    if (opts.whale) {
      const { createWhaleView } = await import('/js/whaleview.js');
      const wv = createWhaleView({});
      document.body.append(wv.scroller);
      let h = 0;
      const lit = (i) => { const s = String(list[i].id); let x = 2166136261; for (let k = 0; k < s.length; k++) x = Math.imul(x ^ s.charCodeAt(k), 16777619) >>> 0; return (x % 1000) / 1000 < opts.lit; };
      const fi = list.findIndex((p) => p.id === opts.id);
      wv.render(list, order, fi, lit);
      const cv = wv.scroller.querySelector('canvas');
      const big = document.createElement('canvas');
      big.width = cv.width * opts.scale; big.height = cv.height * opts.scale;
      const g = big.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, big.width, big.height);
      return { png: big.toDataURL('image/png'), room: fi >= 0 ? list[fi].bed : 0, name: `クジラの断面図（${list.length}室）`, w: big.width, h: big.height, items: null };
    }
    const person = list.find((p) => p.id === opts.id);
    if (!person) return { error: '名簿にいません' };
    if (!person.anonymous) {
      const key = supporterKey(person.id);
      const it = shop.mergeItems(shop.normalizeItems(items?.[key]), shop.normalizeItems(free?.[key], { freeOnly: true }));
      if (it) person.items = it;
    }
    const byId = new Map(list.map((q) => [q.id, q]));
    const friends = person.relationships.filter((r) => r.type === 'friend' || r.type === 'mutual' || r.type === 'family').map((r) => ({ r, q: byId.get(r.id) })).filter((x) => x.q && !x.q.anonymous).sort((a, b) => b.r.affinity - a.r.affinity).slice(0, 3).map((x) => x.q);
    const cv = document.createElement('canvas');
    drawRoom(cv, { person, home: opts.home, hour: opts.hour, friends, tick: opts.tick });
    const big = document.createElement('canvas');
    big.width = cv.width * opts.scale; big.height = cv.height * opts.scale;
    const g = big.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(cv, 0, 0, big.width, big.height);
    return { png: big.toDataURL('image/png'), room: person.bed, name: person.displayName, w: big.width, h: big.height, items: person.items || null };
  }, { roster, items, free, opts });
  if (res.error) { console.log(`止めました：${opts.id} が${res.error}`); process.exitCode = 1; }
  else {
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, Buffer.from(res.png.split(',')[1], 'base64'));
    console.log(`書きました：${out}（${res.room}号室　${res.name}、${res.w}×${res.h}${res.items ? `、品物 ${Object.keys(res.items).join('・')}` : ''}）`);
  }
} finally {
  await browser.close();
  server.close();
}
