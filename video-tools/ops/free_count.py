#!/usr/bin/env python3
"""無料の品物（free/）を数える。PWA が開かれているかの目安（Muse・オーナーが使う）。
  python3 video-tools/ops/free_count.py                       # Firebase の free/ を読んで数える
  python3 video-tools/ops/free_count.py --save video-tools/ep19/input/free.json
                                                              # 数えて、録画用に保存もする（12時の取得で）
  python3 video-tools/ops/free_count.py --file 保存したfree.json  # 保存したものを数える
出すもの：もらった島民の数・品物ごとの数・日ごとの数（日本時間）・直近24時間の数・名簿に無い番号の数。
カタログ（品物・色の名前）は js/shop.js、Firebase の場所は js/config.js の RTDB_BASE。
"""
import json, os, re, subprocess, sys, urllib.request
from collections import Counter
from datetime import datetime, timezone, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
JST = timezone(timedelta(hours=9))


def opt(name):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv and sys.argv.index(name) + 1 < len(sys.argv) else None


def rtdb_base():
    s = open(os.path.join(REPO, 'js', 'config.js'), encoding='utf8').read()
    m = re.search(r"RTDB_BASE\s*=\s*'([^']+)'", s)
    if not m:
        sys.exit('止めました：js/config.js に RTDB_BASE がありません')
    return m.group(1)


def catalog():
    js = "import('" + os.path.join(REPO, 'js', 'shop.js') + "').then((m) => console.log(JSON.stringify(m.SHOP)))"
    out = subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True)
    return json.loads(out.stdout.strip()) if out.returncode == 0 and out.stdout.strip() else {}


def label(shop, cat, iid, v):
    it = (shop.get(cat) or {}).get('items', {}).get(iid)
    if not it:
        return f'{iid}（{v}）'
    vn = (it.get('v') or {}).get(v, [v])[0]
    return f"{it['name']}（{vn}）"


src = opt('--file')
if src:
    data = json.load(open(src, encoding='utf8'))
else:
    url = rtdb_base() + '/free.json'
    try:
        with urllib.request.urlopen(url, timeout=15) as r:
            data = json.loads(r.read().decode('utf8'))
    except Exception as e:  # 読めないときは、ルールの .read を確かめる
        sys.exit(f'止めました：{url} を読めませんでした（{e}）。Firebase のルールで free に ".read": true があるか確かめてください')
data = data or {}
if not isinstance(data, dict):
    sys.exit('止めました：free/ の形がちがいます')

save = opt('--save')
if save:
    os.makedirs(os.path.dirname(os.path.abspath(save)), exist_ok=True)
    with open(save, 'w', encoding='utf8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print('保存しました:', save)

shop = catalog()
roster = set()
rp = os.path.join(REPO, 'data', 'islanders.json')
if os.path.exists(rp):
    roster = {str(p.get('id', '')).replace('.', '-') for p in json.load(open(rp, encoding='utf8')).get('islanders', [])}

now = datetime.now(JST)
items, days, people, recent, unknown = Counter(), Counter(), set(), 0, set()
for key, cats in data.items():
    if not isinstance(cats, dict):
        continue
    for cat, e in cats.items():
        if not isinstance(e, dict):
            continue
        people.add(key)
        if roster and key not in roster:
            unknown.add(key)
        items[label(shop, cat, e.get('id'), e.get('v'))] += 1
        try:
            at = datetime.fromisoformat(str(e.get('at', '')).replace('Z', '+00:00')).astimezone(JST)
        except ValueError:
            continue
        days[at.strftime('%m/%d')] += 1
        if now - at <= timedelta(hours=24):
            recent += 1

print(f'無料の品物をもらった島民：{len(people)}人（品物は のべ {sum(items.values())}件）')
print(f'直近24時間：{recent}件')
if roster:
    print(f'名簿に無い番号：{len(unknown)}人' + (f'（{", ".join(sorted(unknown)[:10])}{" …" if len(unknown) > 10 else ""}）' if unknown else ''))
print('品物ごと：')
for name, n in items.most_common():
    print(f'  {name}：{n}')
print('日ごと（日本時間・最後にもらった日）：')
for d in sorted(days):
    print(f'  {d}：{days[d]}件')
