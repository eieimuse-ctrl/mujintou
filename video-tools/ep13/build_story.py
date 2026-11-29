#!/usr/bin/env python3
"""13日目の台本（約55秒）。カメラは激しく（標準）。
  python3 video-tools/ep13/build_story.py
入力：ep13/input/comments.json・ep13/input/islanders.json（1342人・今日の漂着137人）
流れ
  フック：にぎやかな商店街を駆け抜ける「島に、商店街ができた！」
  → 137人の大漂着（島民1342人）→ リンク → いいねバー（次は1500で「空から、何かがやってくる」）
  → 投票 C 10票 → 大統領さん「商店街作って島に活気を！」→ 金を元手に商店街（パン屋 もちさん・八百屋 コタつむりさん・寿司屋 あやかさん・野菜市場 ゆきとさん・武器屋 深井さん）
  → 謎：洞窟の謎を解いた人が現れた（コタつむりさん）
  → ざーふさん「海の向こうの島へレッツゴーや」：夕方の灯台から、霧の向こうに島影
  → 次の問い「海の向こうに、島影。どうする？」
"""
import json, os, re, math, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE, 'story'), exist_ok=True)
C = json.load(open(os.environ.get('COMMENTS') or os.path.join(HERE, 'input', 'comments.json'), encoding='utf-8'))
ROSTER_PATH = os.path.abspath(os.environ.get('ROSTER') or os.path.join(HERE, 'input', 'islanders.json'))
ROSTER_REL = os.path.relpath(ROSTER_PATH, os.path.join(HERE, 'story'))
R = json.load(open(ROSTER_PATH, encoding='utf-8'))
ROSTER = {p['id']: p for p in R['islanders']}
DAY = 13
inr = lambda i: bool(i) and i in ROSTER
LIKES = int(C['post'].get('likesTotal') or 0)
rnd = random.Random(13)

OPTS0 = {'A': '舟をつくって、海の向こうの島へ', 'B': '洞窟を掘りすすめて、島の地下へ', 'C': '金で、お店が並ぶ通りをつくる', 'D': '自由に提案'}
TALLY = {'A': 2, 'B': 3, 'C': 10, 'D': 1}  # tally.md（画面録画で全件補完・確定）
cm = [c for c in C['comments'] if c.get('userId') and c.get('status') != 'none']
people = {c['userId']: c for c in sorted(cm, key=lambda c: c.get('at') or '')}
def name_of(i):
    n = (people.get(i, {}).get('name') or '').strip() or ROSTER.get(i, {}).get('name') or i
    ok = sum(1 for ch in n if ch.isascii() and ch.isalnum() or '぀' <= ch <= 'ヿ' or '一' <= ch <= '鿿')
    return n if ok >= max(1, len(n) // 2) else i
commenters = {i: (p.get('vote') or '-') for i, p in people.items() if inr(i)}

DAITO, ZAF, KOTA = 'mujintoudaitouryou', 'guernica.0712', 'kota_chumuri'
OWNERS = [('moti_sukonbu', 'パン屋'), (KOTA, '八百屋'), ('airu0728000', '寿司屋'), ('yukito.1002', '野菜市場'), ('fukaimone2011.629', '武器屋')]
OWNERS = [(i, s) for i, s in OWNERS if inr(i)]
arrivals = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY]
n_arrive, n_all = len(arrivals), len(R['islanders'])
special = {DAITO, ZAF, KOTA} | {i for i, _ in OWNERS}
older = [p for p in R['islanders'] if int(p.get('joinedDay', 0)) < DAY and p['id'] not in special]
shoppers = [p['id'] for p in older][:40]

# ---- 場所（ワールド座標） ----
BC = [236.0, 124.0]
SHOP = [6.0, 60.0]                    # 商店街（正面 +z。お店は x に5軒）
SHOPX = [SHOP[0] + (-15.2 + k * 7.6) for k in range(5)]
LIGHT = [256.0, 90.0]                 # 灯台
FAR = [1890.0, -1380.0]               # 海の向こうの島影（いまの島と同じかそれ以上の大きさ。js/actors.js の FAR_ISLAND）

BEACH = json.load(open(os.path.join(HERE, '..', 'ep7', 'beach_spots.json')))
spots = [list(b) for b in BEACH]
for layer in range(2):
    for b in BEACH:
        spots.append([round(b[0] + rnd.uniform(-3.0, 3.0), 1), round(b[1] + rnd.uniform(-3.0, 3.0), 1)])
rnd.shuffle(spots)

groups = [{'name': 'south', 'type': 'line', 'spot': [0, 0], 'face': [0, 1], 'members': []}]
acts = [{'who': '*', 't': 0, 'anim': 'idle', 'face': 'front'}]
A = acts.append
HOOK = 2.4
T1, T2, T3, T4 = 6.8, 8.8, 12.8, 15.6
T5, T6, T7, T8 = 28.0, 32.0, 40.0, 52.0
DUR = 55.0

# 商店街のにぎわい（フックと、完成のあと）
for k, i in enumerate(shoppers):
    x = SHOP[0] - 18 + (k % 10) * 4 + rnd.uniform(-1, 1)
    z = SHOP[1] + 6 + (k // 10) * 2.2 + rnd.uniform(-0.6, 0.6)
    A({'who': i, 't': 0, 'at': [x, z], 'anim': 'walk' if k % 3 else 'cheer', 'face': {'at': [x + (8 if k % 2 else -8), z]}, 'hide': False})
    A({'who': i, 't': 0.05, 'to': [x + (6 if k % 2 else -6), z + rnd.uniform(-1, 1)], 'dur': 2.4})
    A({'who': i, 't': HOOK, 'hide': True})
    A({'who': i, 't': T4 + 9.0, 'at': [x, z], 'anim': 'cheer' if k % 2 else 'idle', 'face': {'at': [SHOPX[k % 5], SHOP[1]]}, 'hide': False})
    A({'who': i, 't': T4 + 9.1, 'to': [x + (3 if k % 2 else -3), z], 'dur': 3.0})
    A({'who': i, 't': T5, 'hide': True})
# お店の人（フックと、完成のあと）：それぞれのお店の前
for k, (i, shop) in enumerate(OWNERS):
    A({'who': i, 't': 0, 'at': [SHOPX[k], SHOP[1] + 4.2], 'anim': 'cheer', 'face': 'front', 'hide': False})
    A({'who': i, 't': HOOK, 'hide': True})
    A({'who': i, 't': T4 + 7.4, 'at': [SHOPX[k], SHOP[1] + 4.2], 'anim': 'cheer', 'face': 'front', 'hide': False})
    A({'who': i, 't': T5, 'hide': True})
if inr(DAITO):
    A({'who': DAITO, 't': T4, 'at': [SHOP[0], SHOP[1] + 9], 'anim': 'cheer', 'face': 'front', 'hide': False})
    A({'who': DAITO, 't': T4 + 7.2, 'hide': True})

# 漂着（2.4〜6.8）
for k, i in enumerate(arrivals[:len(spots)]):
    x, z = spots[k]
    if k % 5 == 0:
        A({'who': i, 't': HOOK, 'at': [x + 13, z + rnd.uniform(-2, 2)], 'anim': 'idle', 'face': {'at': [x - 20, z]}, 'hide': False})
        A({'who': i, 't': HOOK + 0.3 + (k % 7) * 0.15, 'to': [x, z], 'dur': 1.5, 'run': True})
        A({'who': i, 't': HOOK + 2.2, 'anim': 'cheer', 'face': 'front'})
    else:
        A({'who': i, 't': HOOK, 'at': [x, z], 'anim': 'sleep', 'face': 'front', 'hide': False})
        A({'who': i, 't': HOOK + 1.0 + (k % 11) * 0.09, 'anim': 'sit' if k % 3 == 0 else 'sleep'})
        A({'who': i, 't': HOOK + 2.0 + (k % 13) * 0.07, 'anim': 'cheer' if k % 2 else 'idle'})
    A({'who': i, 't': T1, 'hide': True})
    A({'who': i, 't': 0, 'hide': True})

# 謎：コタつむりさん（28〜32）
if inr(KOTA):
    A({'who': KOTA, 't': T5, 'at': [92.0, -146.0], 'anim': 'cheer', 'face': 'front', 'hide': False})
    A({'who': KOTA, 't': T6, 'hide': True})
# ざーふさん：灯台の下から海を見る（32〜40）
LOOK = [LIGHT[0] + 6, LIGHT[1] - 4]
if inr(ZAF):
    A({'who': ZAF, 't': T6, 'at': LOOK, 'anim': 'idle', 'face': {'at': FAR}, 'hide': False})
    A({'who': ZAF, 't': T6 + 4.0, 'anim': 'cheer', 'face': {'at': FAR}})
    A({'who': ZAF, 't': T7, 'hide': True})
# 最初の状態は t=0 に
for a in acts:
    pass

AZ = math.atan2(-(FAR[0] - LIGHT[0]), -(FAR[1] - LIGHT[1]))  # カメラが島がわから海の向こうを見る向き
W = lambda look, dist, az, pol, up, t, fov=42: {'t': t, 'look': look, 'dist': dist, 'az': az, 'pol': pol, 'up': up, 'frame': 'south', 'fov': fov}
SC = [SHOP[0], SHOP[1] + 4]
camera = [
    # フック：商店街を端から端まで、低く駆け抜ける
    {'from': 0, 'to': HOOK, 'hour': 16.5, 'keys': [W([SHOP[0] - 18, SHOP[1] + 4], 14, 1.2, 1.2, 2.5, 0, 48), W([SHOP[0], SHOP[1] + 4], 16, 0.4, 1.18, 2.5, 1.2, 46), W([SHOP[0] + 18, SHOP[1] + 4], 14, -0.5, 1.15, 2.5, HOOK, 46)]},
    {'from': HOOK, 'to': T1, 'hour': 7.4, 'shake': [[HOOK + 1.2, HOOK + 1.8, 1.4]], 'keys': [W([BC[0], BC[1]], 230, -1.2, 0.25, 0, HOOK, 50), W([BC[0] - 4, BC[1]], 70, 0.2, 0.75, 1, HOOK + 1.4, 48), W([BC[0] - 8, BC[1] + 6], 22, 1.1, 1.22, 2, HOOK + 2.9, 40), W([BC[0] - 14, BC[1] - 10], 40, 2.4, 1.0, 2, T1, 46)]},
    {'from': T1, 'to': T2, 'hour': 11, 'keys': [W([15, 40], 950, 0.0, 0.6, 0, T1), W([15, 40], 620, 1.0, 0.9, 0, T2)]},
    {'from': T2, 'to': T3, 'hour': 12, 'keys': [W([0, 0], 520, -0.8, 0.5, 0, T2), W([0, 0], 380, 0.6, 0.85, 0, T3)]},
    {'from': T3, 'to': T4, 'hour': 12, 'keys': [W(SHOP, 160, 0.3, 0.55, 0, T3), W(SHOP, 110, -0.3, 0.75, 0, T4)]},
    # 商店街づくり：大統領さん → 組み上がる店を高速で回りこむ → 完成、お店の人
    {'from': T4, 'to': T5, 'hour': 15.0, 'shake': [[T4 + 6.8, T4 + 7.4, 0.8]], 'keys': [
        W([SHOP[0], SHOP[1] + 9], 14, -0.6, 1.2, 2, T4, 42), W(SC, 40, -1.0, 0.85, 2, T4 + 2.6, 46), W(SC, 38, 0.9, 0.85, 2, T4 + 5.4, 46),
        W(SC, 46, 0.0, 0.95, 2, T4 + 7.4, 48), W([SHOPX[0], SHOP[1] + 4], 16, 0.3, 1.15, 2.5, T4 + 9.0, 42), W([SHOPX[4], SHOP[1] + 4], 16, -0.3, 1.15, 2.5, T5, 42)]},
    # 謎：洞窟の前のコタつむりさん
    {'from': T5, 'to': T6, 'hour': 17.6, 'keys': [W([92, -146], 26, -0.8, 1.0, 1.6, T5, 44), W([92, -146], 12, -0.1, 1.26, 1.6, T5 + 2.0, 36), W([92, -146], 30, 0.6, 1.05, 2, T6, 44)]},
    # ざーふさん：背中ごしに海の向こう → 島影へ寄る（カメラは島がわ、海の向こうを向く）
    {'from': T6, 'to': T7, 'hour': 17.9, 'keys': [W(LOOK, 10, AZ + 0.5, 1.25, 2, T6, 44), W([LOOK[0] + 14, LOOK[1] - 12], 22, AZ, 1.36, 3, T6 + 3.2, 44), W([LOOK[0] + 60, LOOK[1] - 55], 60, AZ, 1.46, 8, T6 + 5.4, 40), W([LOOK[0] + 120, LOOK[1] - 110], 90, AZ, 1.48, 14, T7, 34)]},
    # 次の問い：灯台ごしに、大きな島影
    {'from': T7, 'to': T8, 'hour': 18.2, 'keys': [W([LIGHT[0] + 30, LIGHT[1] - 25], 70, AZ + 0.3, 1.32, 14, T7, 46), W([LIGHT[0] + 90, LIGHT[1] - 80], 110, AZ, 1.4, 16, T8, 44)]},
    {'from': T8, 'to': DUR, 'hour': 18.5, 'keys': [W([15, 40], 700, 0.8, 0.85, 0, T8), W([15, 40], 780, 1.0, 0.85, 0, DUR)]},
]

props = [{'type': 'zzz', 'from': {'rel': i, 'up': 1.6}, 't0': HOOK, 't1': HOOK + 0.01, 't2': HOOK + 2.0, 'size': 0.9, 'phase': k * 0.3} for k, i in enumerate(arrivals[1:40:5])]
for k in range(6):
    props.append({'type': 'gold', 'from': {'xz': [SHOP[0] - 6 + k * 2.2, SHOP[1] + 12], 'up': 2.0}, 'to': [SHOPX[k % 5], SHOP[1]], 't0': T4 + 1.0 + k * 0.15, 't1': T4 + 2.4 + k * 0.15, 't2': T4 + 2.4 + k * 0.15, 'arc': 5, 'size': 0.6})
props3d = [
    {'type': 'build', 'kind': 'shops', 'at': SHOP, 'rot': 0, 't0': T4 + 2.4, 't1': T4 + 7.0, 'show': T4 + 2.2},
    {'type': 'build', 'kind': 'shops', 'at': SHOP, 'rot': 0, 't0': 0, 't1': 0.01, 'show': 0, 'hide': HOOK},
]

def star(i, a, b, text):
    return {'who': i, 'from': a, 'to': b, 'bubble': text} if inr(i) else None
stars = [x for x in [
    star(DAITO, T4 + 0.3, T4 + 2.4, '商店街作って、島に活気を！'),
    star(KOTA, T5 + 0.3, T5 + 2.6, '洞窟の謎、ぜんぶ解いた👀'),
    star(ZAF, T6 + 0.4, T6 + 3.0, 'しゃあ！海の向こうの島へレッツゴーや'),
] if x]
ROWS = [{'key': k, 'label': OPTS0[k], 'count': TALLY[k]} for k in OPTS0]
GOALS = [{'at': 600, 'label': '畑が一晩で実る'}, {'at': 750, 'label': '灯台が建つ'}, {'at': 1000, 'label': 'もこもこのひつじが流れ着く'},
         {'at': 1500, 'label': '空から、何かがやってくる'}, {'at': 2000, 'label': '夜の海に、何かが光る'}, {'at': 2500, 'label': '浜に、大きな何かが…'}, {'at': 3000, 'label': '島の運命が、変わる'}]
LB = {'total': LIKES, 'max': 3000, 'goals': [g for g in GOALS if 1500 <= g['at'] <= 2500]}  # 動画のバーには、次の3つだけ（入りきらないので）
OPTS = {'A': '大きな舟をつくって、みんなで渡る', 'B': '小舟で、探検隊だけ先に行く', 'C': 'のろしを上げて、向こうに合図する', 'D': '自由に提案'}
overlay = {
    'banner': 'コメントで動く無人島　13日目',
    'bannerOff': [[0, T2], [T3, T4], [T6, DUR]],
    'commenters': commenters,
    'names': {**{i: name_of(i) for i in people}, **{i: name_of(i) for i in [DAITO, ZAF, KOTA] + [o for o, _ in OWNERS]}},
    'titles': [{'text': '13日目', 'from': HOOK + 0.1, 'to': HOOK + 2.2}],
    'tagAll': [[HOOK + 2.0, T1, 0.015]],
    'tagOnly': [{'from': T4 + 7.6, 'to': T5, 'who': [o for o, _ in OWNERS], 'below': True, 'size': 30}],
    'stars': stars,
    'tally': {'from': T3, 'to': T4, 'title': '昨日の質問　壁の絵の、海の向こうの島。どうする？', 'grow': [T3 + 0.2, T3 + 1.2], 'winner': 'C', 'winnerAt': T3 + 1.5, 'rows': ROWS},
    'likebars': [{**LB, 'from': T2, 'to': T3, 'from0': max(0, LIKES - 110), 'y': 640}, {**LB, 'from': T8 + 0.1, 'to': DUR, 'from0': LIKES, 'y': 380}],
    'images': [
        {'file': 'profile.png', 'from': T1, 'to': T2, 'w': 900, 'y': 600, 'tap': [0.24, 0.905], 'tapLabel': 'フォロー＆いいねで…'},
        {'file': 'profile.png', 'from': T8 + 0.1, 'to': DUR, 'w': 900, 'y': 980, 'tap': [0.37, 0.78], 'tapLabel': 'ここから'},
    ],
    'captions': [
        {'text': '島に、商店街ができた！', 'from': 0.05, 'to': HOOK, 'y': 400, 'size': 76, 'color': [255, 214, 74]},
        {'text': f'{n_arrive}人が、流れ着いた！', 'from': HOOK + 0.3, 'to': HOOK + 2.2, 'y': 1290, 'size': 72},
        {'text': f'島民、{n_all}人に！', 'from': HOOK + 2.2, 'to': T1, 'y': 1290, 'size': 72, 'color': [255, 214, 74]},
        {'text': 'あなたも、次の動画で流れ着きます', 'from': T1 + 0.1, 'to': T2, 'y': 1400, 'size': 50, 'color': [255, 214, 74]},
        {'text': f'あと{1500 - LIKES}で…', 'from': T2 + 0.6, 'to': T3, 'y': 1000, 'size': 58, 'color': [255, 214, 74]},
        {'text': '空から、何かがやってくる', 'from': T2 + 1.2, 'to': T3, 'y': 1090, 'size': 52},
        {'text': '金を元手に、みんなで商店街をつくる！', 'from': T4 + 2.5, 'to': T4 + 7.2, 'y': 330, 'size': 50, 'color': [255, 214, 74]},
        {'text': '商店街が、できた！', 'from': T4 + 7.3, 'to': T4 + 9.0, 'y': 330, 'size': 74, 'color': [255, 214, 74]},
        {'text': 'お店をやりたいと言ってくれた人の、お店', 'from': T4 + 9.0, 'to': T5, 'y': 330, 'size': 44},
        {'text': '　'.join(f'{s} {name_of(i)}さん' for i, s in OWNERS[:3]), 'from': T4 + 9.2, 'to': T5, 'y': 1300, 'size': 36},
        {'text': '　'.join(f'{s} {name_of(i)}さん' for i, s in OWNERS[3:]), 'from': T4 + 9.2, 'to': T5, 'y': 1370, 'size': 36},
        {'text': '洞窟の謎を、解いた人が現れた', 'from': T5 + 2.6, 'to': T6, 'y': 360, 'size': 52, 'color': [255, 214, 74]},
        {'text': 'その夕方、灯台の下で…', 'from': T6 + 0.1, 'to': T6 + 3.2, 'y': 1300, 'size': 46},
        {'text': '霧の向こうに…', 'from': T6 + 3.2, 'to': T6 + 5.4, 'y': 360, 'size': 62},
        {'text': '島影！？', 'from': T6 + 5.4, 'to': T7, 'y': 360, 'size': 96, 'color': [255, 214, 74]},
        {'text': '洞窟の地図のとおり、日がのぼる方角', 'from': T6 + 5.8, 'to': T7, 'y': 1300, 'size': 42},
        {'text': '次の質問', 'from': T7 + 0.1, 'to': T8, 'y': 300, 'size': 64, 'color': [255, 214, 74]},
        {'text': '海の向こうに、島影。', 'from': T7 + 0.2, 'to': T8, 'y': 430, 'size': 60},
        {'text': 'どうする？', 'from': T7 + 0.2, 'to': T8, 'y': 525, 'size': 70},
        {'text': f'A {OPTS["A"]}', 'from': T7 + 1.0, 'to': T8, 'y': 700, 'size': 44},
        {'text': f'B {OPTS["B"]}', 'from': T7 + 1.6, 'to': T8, 'y': 800, 'size': 44},
        {'text': f'C {OPTS["C"]}', 'from': T7 + 2.2, 'to': T8, 'y': 900, 'size': 44},
        {'text': f'D {OPTS["D"]}', 'from': T7 + 2.8, 'to': T8, 'y': 1000, 'size': 44},
        {'text': 'A・B・C・Dでコメントしてね', 'from': T7 + 3.6, 'to': T8, 'y': 1180, 'size': 50, 'color': [255, 214, 74]},
        {'text': 'いいと思ったコメントには♥を', 'from': T7 + 4.6, 'to': T8, 'y': 1280, 'size': 44},
        {'text': f'あと{1500 - LIKES}で、空から何かが…', 'from': T8 + 0.2, 'to': DUR, 'y': 720, 'size': 44, 'color': [255, 214, 74]},
    ],
    'smallTagsMax': 5,
}
narr = [
    {'at': 0.1, 'until': HOOK, 'text': '島に、商店街ができた！'},
    {'at': HOOK + 0.2, 'until': T1, 'text': f'{n_arrive}人が流れ着いて、島民は{n_all}人！'},
    {'at': T1 + 0.1, 'until': T2, 'text': 'フォローといいねで、あなたも。'},
    {'at': T2 + 0.1, 'until': T3, 'text': f'島のいいね、あと{1500 - LIKES}で、空から、何かがやってくる。'},
    {'at': T3 + 0.1, 'until': T4, 'text': '昨日の一番人気は、お店が並ぶ通り！'},
    {'at': T4 + 0.1, 'until': T4 + 7.2, 'text': '大統領さんの声で、金を元手に、みんなで商店街をつくる！'},
    {'at': T4 + 7.3, 'until': T5, 'text': 'できた！お店をやりたいと言ってくれた人の、お店です。'},
    {'at': T5 + 0.1, 'until': T6, 'text': '洞窟の謎を、解いた人が現れた。'},
    {'at': T6 + 0.1, 'until': T6 + 5.3, 'text': 'その夕方、灯台の下で、霧の向こうに…'},
    {'at': T6 + 5.4, 'until': T7, 'text': '島影！？'},
    {'at': T7 + 0.2, 'until': T8, 'text': '海の向こうに、島影。どうする？エー、ビー、シー、ディーでコメントしてね。'},
    {'at': T8 + 0.2, 'until': DUR, 'text': '空から、何かが来るまで、あと少し。'},
]
EXIST = [
    {'id': 'ruins-1', 'type': 'ruins', 'name': '昔の住人の跡', 'x': -44.7, 'z': -12.7, 'rot': 0, 'builtDay': 1},
    {'id': 'hut-1', 'type': 'hut', 'name': 'はじまりの小屋', 'x': -20, 'z': -5, 'rot': 20, 'builtDay': 4},
    {'id': 'workshop-1', 'type': 'workshop', 'name': '石の作業場', 'x': -40.3, 'z': -9.0, 'rot': 10, 'builtDay': 5},
    {'id': 'bigfield-1', 'type': 'bigfield', 'name': '巨大な畑', 'x': -36.67, 'z': -17.0, 'rot': 0, 'builtDay': 6},
    {'id': 'bearhouse-1', 'type': 'bearhouse', 'name': 'クマの家', 'x': -29.33, 'z': -12.0, 'rot': 0, 'builtDay': 7},
    {'id': 'stage-1', 'type': 'stage', 'name': 'みんなのステージ', 'x': 7.33, 'z': 11.33, 'rot': 0, 'builtDay': 8},
    {'id': 'lighthouse-1', 'type': 'lighthouse', 'name': '灯台', 'x': 85.33, 'z': 30.0, 'rot': 0, 'builtDay': 9},
    {'id': 'cave-1', 'type': 'cave', 'name': '洞窟', 'x': 30.67, 'z': -52.0, 'rot': 0, 'builtDay': 9},
    {'id': 'dorm-1', 'type': 'dorm', 'name': 'みんなの宿舎', 'x': -8.0, 'z': 11.33, 'rot': 0, 'builtDay': 10},
    {'id': 'ranch-1', 'type': 'ranch', 'name': '牧場', 'x': 16.0, 'z': -4.0, 'rot': 0, 'builtDay': 11},
    {'id': 'cafe-1', 'type': 'cafe', 'name': 'きのこの山カフェ', 'x': 0.0, 'z': 14.0, 'rot': 0, 'builtDay': 12},
]
story = {
    'title': '13日目', 'roster': ROSTER_REL, 'day': DAY, 'fps': 24, 'duration': DUR, 'hour': 10,
    'baseTime': '2026-11-29T09:00:00+09:00', 'base': {'name': '中央の広場', 'x': 0, 'z': 5, 'decidedDay': 2},
    'forestRoad': {'points': [[-74, -22], [-128, -34]], 'need': 300, 'startDay': 4, 'label': '光の場所', 'open': True},
    'toolAge': 'stone', 'clearings': [{'x0': -132, 'x1': -86, 'z0': -62, 'z1': 22, 'day': 6}, {'x0': 29, 'x1': 67, 'z0': -28, 'z1': 8, 'day': 11}, {'x0': -20, 'x1': 32, 'z0': 54, 'z1': 72, 'day': 13}],
    'buildings': EXIST,
    'cast': list(dict.fromkeys(arrivals[:len(spots)] + shoppers + [i for i, _ in OWNERS] + [x for x in [DAITO, KOTA, ZAF] if inr(x)])),
    'groups': groups, 'acts': acts, 'props': props, 'props3d': props3d, 'camera': camera,
    'overlay': overlay, 'override': {}, 'cutaway': {'radius': 1.6},
    'audio': {'narration': narr, 'bgm': {'volume': 0.18}, 'speed': 1.15},
    'cover': {'at': T4 + 8.0, 'day': f'{DAY}日目', 'lines': ['島に、', '商店街ができた！']},
}
json.dump(story, open(os.path.join(HERE, 'story', 'ep13.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

today = []
def td(i, spot, anim, text, tool=None):
    if inr(i): today.append({'id': i, 'spot': spot, 'anim': anim, 'text': text, **({'tool': tool} if tool else {})})
for i, shop in OWNERS: td(i, 'plaza', 'work', f'商店街の{shop}で、お店に立っている', 'ladle')
td(DAITO, 'plaza', 'cheer', '自分の声でできた商店街を、うれしそうに歩いている')
td(ZAF, 'beach', 'idle', '灯台の下から、海の向こうの島影をじっと見ている')
pwa = {'day': DAY, 'roster': ROSTER_REL, 'today': today, 'missing': {}}
json.dump(pwa, open(os.path.join(HERE, 'story', 'ep13_pwa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
state = {
    'day': DAY,
    'likes': {'total': LIKES, 'max': 3000, 'goals': GOALS},
    'buildings_add': [{'id': 'shops-1', 'type': 'shops', 'name': '商店街', 'x': round(SHOP[0] / 3, 2), 'z': round(SHOP[1] / 3, 2), 'rot': 0, 'builtDay': DAY,
                       'note': '洞窟の金を元手に、みんなの投票（C 10票）でできた商店街。大統領さんの「商店街作って島に活気を！」。' + '・'.join(f'{s}（{name_of(i)}さん）' for i, s in OWNERS)}],
    'chronicle_add': {'day': DAY, 'title': '商店街ができ、海の向こうに島影',
                      'text': f'{n_arrive}人が流れ着き、島民は{n_all}人に。洞窟の金を元手に商店街ができた。夕方、ざーふさんが灯台の下から、霧の向こうに島影を見つけた。',
                      'vote': {'question': '壁の絵には、海の向こうの島。どうする？', 'adopted': OPTS0['C'], 'note': '　'.join(f'{k} {TALLY[k]}件' for k in OPTS0)}},
    'currentVote': {'id': 'vote-013-sea', 'status': 'open', 'question': '海の向こうに、島影。どうする？',
                    'description': 'A・B・C・D でコメントしてね。コメントが一番多い案を採用します（Dはいいねが多い案から）',
                    'options': [{'key': k, 'label': v} for k, v in OPTS.items()]},
}
json.dump(state, open(os.path.join(HERE, 'story', 'ep13_state.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'arrivals': n_arrive, 'all': n_all, 'likes': LIKES, 'owners': [(name_of(i), s) for i, s in OWNERS], 'cast': len(story['cast'])}, ensure_ascii=False))
