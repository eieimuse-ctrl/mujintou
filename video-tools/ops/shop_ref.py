#!/usr/bin/env python3
"""Stripe の client_reference_id から、Firebase に書く場所と中身を出す（島のお店の反映用。Muse が使う）。
  python3 video-tools/ops/shop_ref.py PET-dog-shiba_aoto-0820 [--since 2026-12-01T10:00:00+09:00]
    → items/aoto-0820/pet  {"id": "dog", "v": "shiba", "since": "..."}
  python3 video-tools/ops/shop_ref.py aoto-0820
    → supporters/aoto-0820  {"item": "nametag", "since": "..."}（名札：島民番号だけのもの）
カタログ（品物・色の一覧）は js/shop.js。無い品物・色は止める（書かない）。
Firebase への書きこみは、いつもの方法で（PUT で path に中身を入れる）。
"""
import json, os, re, subprocess, sys
from datetime import datetime, timezone, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
if not args:
    sys.exit(__doc__)
ref = args[0].strip()
since = None
if '--since' in sys.argv:
    since = sys.argv[sys.argv.index('--since') + 1]
since = since or datetime.now(timezone(timedelta(hours=9))).isoformat(timespec='seconds')

if re.fullmatch(r'[a-z0-9_-]+', ref):
    print(json.dumps({'path': f'supporters/{ref}', 'value': {'item': 'nametag', 'since': since}}, ensure_ascii=False))
    sys.exit(0)

js = "import('" + os.path.join(REPO, 'js', 'shop.js') + "').then((m) => console.log(JSON.stringify(m.parseItemRef(process.argv[1]))))"
out = subprocess.run(['node', '--input-type=module', '-e', js, ref], capture_output=True, text=True)
if out.returncode != 0:
    sys.exit('止めました：カタログを読めませんでした ' + out.stderr.strip())
r = json.loads(out.stdout.strip() or 'null')
if not r:
    sys.exit(f'止めました：品物・色がカタログにありません（{ref}）')
print(json.dumps({'path': f"items/{r['key']}/{r['cat']}", 'value': {'id': r['id'], 'v': r['v'], 'since': since}}, ensure_ascii=False))
