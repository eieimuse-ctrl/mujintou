#!/usr/bin/env python3
"""お部屋訪問のくじ：その回のコメントをした島民から1人を選ぶ（次の動画で、その人のクジラの部屋を訪ねる）。
  python3 video-tools/ops/room_visit.py --ep 21                  # video-tools/ep21/input/comments.json と islanders.json で引く
  python3 video-tools/ops/room_visit.py --ep 21 --save           # 引いて、data/visits.json に書く（PWA の部屋に「お部屋訪問」と出る）
  python3 video-tools/ops/room_visit.py --comments 〜.json --islanders 〜.json --day 21

くじに入る人：コメントした人のうち、上陸名簿にいる島民（匿名の島民・名簿外・島のアカウントは入らない）。
  直近 7 回のお部屋訪問で選ばれた人は、しばらく入らない（多くの人に回るように）。
  部屋の飾り・お店の品物・いいねの数は関係しない（だれでも同じ確率）。
引き方（だれでも同じ結果をたしかめられる）：くじに入る人の Instagram ID を並べ（文字の順）、
  「<日目>|<ID,ID,…>」の SHA-256 を数にして、人数で割ったあまりの番号の人。
部屋の番号は js/whalebeds.js と同じ（流れ着いた日 → ID の順に1号室から）。
"""
import hashlib, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
VISITS = os.path.join(REPO, 'data', 'visits.json')
OWNER = {'eiei_mus'}  # 島のアカウント（くじに入れない）
COOLDOWN = 7  # 直近この回数のお部屋訪問で選ばれた人は、くじに入れない


def opt(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv and sys.argv.index(name) + 1 < len(sys.argv) else default


ep = opt('--ep')
comments_path = opt('--comments') or (ep and os.path.join(REPO, 'video-tools', f'ep{ep}', 'input', 'comments.json'))
islanders_path = opt('--islanders') or (ep and os.path.join(REPO, 'video-tools', f'ep{ep}', 'input', 'islanders.json'))
day = int(opt('--day') or ep or 0)
if not comments_path or not islanders_path or not day:
    sys.exit(__doc__)

comments = json.load(open(comments_path, encoding='utf8'))
comments = comments.get('comments', comments) if isinstance(comments, dict) else comments
raw = json.load(open(islanders_path, encoding='utf8'))
raw = raw.get('islanders', raw) if isinstance(raw, dict) else raw


def jday(p):
    try:
        return max(1, int(float(p.get('joinedDay'))))
    except (TypeError, ValueError):
        return 1


# PWA（js/data.js）と同じ：ID が空・重なり・まだ流れ着いていない人（joinedDay > 日目）は名簿に入れない
roster, seen = [], set()
for p in raw:
    if not isinstance(p, dict):
        continue
    pid = str(p.get('id') or '').strip()
    if not pid or pid in seen or jday(p) > day:
        continue
    seen.add(pid)
    roster.append({**p, 'id': pid})
by_id = {p['id']: p for p in roster}
visits = json.load(open(VISITS, encoding='utf8')).get('visits', []) if os.path.exists(VISITS) else []
recent = {v['id'] for v in sorted(visits, key=lambda v: v.get('day', 0))[-COOLDOWN:]}

commenters = sorted({str(c.get('userId', '')).strip() for c in comments if isinstance(c, dict) and c.get('userId')})
skipped = {'名簿外': [], '匿名': [], '島のアカウント': [], '最近えらばれた': []}
cands = []
for uid in commenters:
    p = by_id.get(uid)
    if uid in OWNER: skipped['島のアカウント'].append(uid)
    elif not p: skipped['名簿外'].append(uid)
    elif p.get('anonymous'): skipped['匿名'].append(uid)
    elif uid in recent: skipped['最近えらばれた'].append(uid)
    else: cands.append(uid)
if not cands:
    sys.exit('止めました：くじに入る人がいません')

seed = f"{day}|{','.join(cands)}"
h = hashlib.sha256(seed.encode('utf8')).hexdigest()
win = cands[int(h, 16) % len(cands)]
# 部屋の番号（流れ着いた日 → ID の順）
order = sorted(roster, key=lambda p: (jday(p), p['id']))
room = next(n + 1 for n, p in enumerate(order) if p['id'] == win)
p = by_id[win]

print(f'くじに入った人：{len(cands)}人（コメントした人 {len(commenters)}人）')
for k, v in skipped.items():
    if v: print(f'  入らない（{k}）：{len(v)}人 {", ".join(v[:8])}{" …" if len(v) > 8 else ""}')
print(f'引き方：sha256("{seed[:60]}{"…" if len(seed) > 60 else ""}") = {h[:16]}… → {int(h, 16) % len(cands) + 1}番目')
print(f'お部屋訪問：{room}号室　{p.get("name") or win}（@{win}）')
print(json.dumps({'day': day, 'id': win, 'room': room, 'name': p.get('name') or win, 'candidates': len(cands), 'hash': h}, ensure_ascii=False))

if '--save' in sys.argv:
    visits = [v for v in visits if v.get('day') != day]
    visits.append({'day': day, 'id': win})
    visits.sort(key=lambda v: v['day'])
    with open(VISITS, 'w', encoding='utf8') as f:
        json.dump({'visits': visits}, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(f'書きました：data/visits.json（{len(visits)}回分）')
