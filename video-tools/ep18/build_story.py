#!/usr/bin/env python3
"""18日目の台本（約58秒）。運用メモ 5.7（物語の原則・追加の決まり・質問の形・豆知識コーナー・字幕を重ねない）に合わせる。
  python3 video-tools/ep18/build_story.py      （ARRIVE=人数 で、今日の漂着の人数を差しかえ）
流れ
  冒頭（1フレーム目）：大きな壺を開けると…（いちばん大きな絵）→ 定型文 → 今日の漂着 → リンク
  → 予想が、ぜんぶ入ってた！：宝の地図（ぷねやゆ）＝前の住人の手がかり（🐸ま🐸）・卵（ざーふ）・鉄（ibu13）・お宝（サクサク）・植物の種（つき）・お酒（コタつむり）・蛇（7）
  → 豆知識「温泉卵は、なぜ白身がとろとろ？」
     出どころ：卵白は約60℃で固まりはじめ約80℃で完全に固まる。卵黄は65〜70℃で固まる。70℃前後のお湯に約30分（農林水産省 東海農政局「米粉で温泉卵」資料、信州大学の実験資料、日本調理科学会誌 52(5)）
  → じんさん「ちょっと置いてかれたっておーい」→ 熱気球でお迎え
  → 夜：コタつむりさんのお酒で、温泉宿で宴会（大人はお酒）
  → 地図の×印 →「×印には、なにがある？」（次の話で掘ると、予想が全部出てくる）
"""
import json, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE, 'story'), exist_ok=True)
C = json.load(open(os.path.join(HERE, 'input', 'comments.json'), encoding='utf-8'))
DAY = 18
ARRIVE_N = int(os.environ.get('ARRIVE', '118') or 0)  # 今日の漂着：data/drifters.json のうち名簿に無い118人（本人 2026-12-04）
INPUT_ROSTER = os.path.join(HERE, 'input', 'islanders.json')
ROSTER_PWA = os.path.relpath(INPUT_ROSTER, os.path.join(HERE, 'story'))
if os.path.exists(INPUT_ROSTER):
    R = json.load(open(INPUT_ROSTER, encoding='utf-8')); PLACEHOLDER = []
    ARRIVE_N = sum(1 for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY)
else:
    R = json.load(open(os.path.join(HERE, '..', 'ep17', 'story', 'roster_video.json'), encoding='utf-8'))
    cols = ['#d9503f', '#2fa39a', '#e0a13a', '#4a90d9', '#8e6cc8', '#5aa64a', '#e86aa0']
    PLACEHOLDER = [p['id'] for p in R['islanders'] if p['id'].startswith('zz')]
    new = [f'zz18arrive{k:02d}' for k in range(max(ARRIVE_N, 20))]
    PLACEHOLDER += new
    for k, i in enumerate(new):
        R['islanders'].append({'id': i, 'name': '', 'joinedDay': DAY, 'since': '2026-12-04', 'home': 'beach', 'job': ['探検家', '大工', '料理人', '漁師', '農家'][k % 5], 'color': cols[k % 7]})
ALL_N = len([p for p in R['islanders'] if int(p.get('joinedDay', 0)) < DAY]) + ARRIVE_N
VIDEO_ROSTER = os.path.join(HERE, 'story', 'roster_video.json')
json.dump(R, open(VIDEO_ROSTER, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
ROSTER_REL = os.path.relpath(VIDEO_ROSTER, os.path.join(HERE, 'story'))
ROSTER = {p['id']: p for p in R['islanders']}
inr = lambda i: bool(i) and i in ROSTER
LIKES = int(C['post'].get('likesTotal') or 0)
rnd = random.Random(18)
cm = [c for c in C['comments'] if c.get('userId') and c['userId'] != 'eiei_mus']
people = {c['userId']: c for c in sorted(cm, key=lambda c: c.get('at') or '')}
def name_of(i):
    n = (people.get(i, {}).get('name') or '').strip() or ROSTER.get(i, {}).get('name') or i
    ok = sum(1 for ch in n if ch.isascii() and ch.isalnum() or '぀' <= ch <= 'ヿ' or '一' <= ch <= '鿿')
    return n if ok >= max(1, len(n) // 2) else i

PUNE, GERO, ZAF, IBU, KOTA, SAKU, SEVEN, JIN, TSUKI = 'puneyayu', 'marumegane4', 'guernica.0712', 'ibu131313', 'kota_chumuri', 'moose.85881582', 'squirrel.8193765', 'jinsta129', 'tsuki5747'
KAORI = 'onyankopunch'
NAMED = [i for i in [PUNE, GERO, ZAF, IBU, KOTA, SAKU, SEVEN, TSUKI, KAORI] if inr(i)]
arrivals = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY][:max(ARRIVE_N, 20)]
special = set(NAMED) | {JIN}
older = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) < DAY and p['id'] not in special and p['id'] not in PLACEHOLDER]
rnd.shuffle(older)

# ---- 場所 ----
BC = [236.0, 124.0]
U = [0.743, -0.669]; SIDE = [0.669, 0.743]
SHORE = [286.0, 62.0]
ON2 = [1890.0 - 0.42 * 420, -1380.0 - 0.2 * 420]
OS = lambda dx, dz: [round(ON2[0] + dx, 1), round(ON2[1] + dz, 1)]
INN = OS(0, -16)
JAR = OS(13, 6)
JA = lambda dx, dz: [round(JAR[0] + dx, 1), round(JAR[1] + dz, 1)]
LIFE = json.load(open(os.path.join(HERE, '..', 'ep14', 'life_spots.json')))
BEACH = json.load(open(os.path.join(HERE, '..', 'ep7', 'beach_spots.json')))
spots = [list(b) for b in BEACH]; rnd.shuffle(spots)
BAL = [-12.0, -6.0]
JIN_AT = [round(SHORE[0] - U[0] * 8, 1), round(SHORE[1] - U[1] * 8, 1)]  # はじまりの島の浜（舟が出ていった所）

groups = [{'name': 'south', 'type': 'line', 'spot': [0, 0], 'face': [0, 1], 'members': []}]
acts = [{'who': '*', 't': 0, 'anim': 'idle', 'face': 'front'}]
A = acts.append
# ---- 時刻 ----
HOOK, OVER2, T1, T2 = 3.0, 5.4, 7.6, 9.6
ITEMS = [  # 壺から出てくる順（コメントした人・中身・位置）
    (PUNE, 'map', JA(-3.0, 3.2), '宝の地図やー'),
    (GERO, 'map', None, '中身は前の住人の手がかりか何かとかがいいな。'),
    (ZAF, 'egg', JA(3.2, 3.0), '個人的に卵に見えた🥚'),
    (IBU, 'iron', JA(-4.2, -0.5), '鉄などが入ってて欲しい！この街をどんどん強化しよう！'),
    (SAKU, 'gold', JA(4.4, -0.8), '中にはたくさんのお宝が！'),
    (TSUKI, 'seeds', JA(-2.4, -3.6), '植物の種とかだといいな'),
    (KOTA, 'sake', JA(2.6, -3.6), '壺の中にはお酒が入っていた🍶皆で宴会だぁ🤗💓'),
    (SEVEN, 'snake', JA(0.4, 4.4), '中に蛇入ってそう🐍'),
]
STEP = 1.9
R0 = T2                                          # 9.6 予想が、ぜんぶ
T3 = R0 + STEP * len(ITEMS) + 0.6                # 25.4 豆知識
K1, K2, K3, K4 = T3 + 2.9, T3 + 5.2, T3 + 7.5, T3 + 9.8
T4 = T3 + 12.6                                   # 38.0 じんさん
T5 = T4 + 5.0                                    # 43.0 宴会
T6 = T5 + 4.6                                    # 47.6 地図の×印 → 質問
T7 = T6 + 6.4                                    # 54.0 締め
DUR = T7 + 4.6                                   # 58.6

# ---- 冒頭：壺のまわりに集まる ----
ring = older[:30] + NAMED
for k, i in enumerate(ring):
    ang = 2 * math.pi * k / len(ring) + 0.3
    r = 9.0 + (k % 3) * 1.8
    x, z = JAR[0] + math.cos(ang) * r, JAR[1] + math.sin(ang) * r
    A({'who': i, 't': 0, 'at': [round(x, 1), round(z, 1)], 'anim': 'shock' if k % 3 == 0 else 'cheer', 'face': {'at': JAR}, 'hide': False})
    if i not in NAMED: A({'who': i, 't': HOOK, 'hide': True})
    A({'who': i, 't': T3, 'hide': True})
for i in NAMED: A({'who': i, 't': HOOK, 'hide': True}); A({'who': i, 't': R0, 'hide': False})
PLACES = [('plaza', ['cheer', 'idle']), ('stage', ['cheer', 'idle']), ('dorm', ['sit', 'idle']), ('ranch', ['work', 'idle']), ('cafe', ['eat', 'sit', 'talk']),
          ('shops', ['talk', 'idle', 'cheer']), ('field', ['work']), ('bear', ['idle', 'cheer']), ('hut', ['sit', 'work']), ('work', ['work']),
          ('light', ['idle', 'cheer']), ('cove', ['work', 'sit']), ('forest', ['work', 'idle'])]
life = older[60:420]
for k, i in enumerate(life):
    place, anims = PLACES[k % len(PLACES)]
    pts = LIFE[place]; x, z = pts[(k // len(PLACES)) % len(pts)]
    x += rnd.uniform(-0.8, 0.8); z += rnd.uniform(-0.8, 0.8)
    A({'who': i, 't': 0, 'hide': True})
    A({'who': i, 't': HOOK, 'at': [x, z], 'anim': anims[k % len(anims)], 'face': {'at': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)]}, 'hide': False})
    A({'who': i, 't': OVER2, 'hide': True})
    A({'who': i, 't': T7, 'at': [x, z], 'anim': anims[k % len(anims)], 'face': {'at': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)]}, 'hide': False})
for k, i in enumerate(arrivals[:len(spots)]):
    x, z = spots[k]
    A({'who': i, 't': 0, 'hide': True})
    A({'who': i, 't': OVER2, 'at': [x, z], 'anim': 'sleep' if k % 3 else 'sit', 'face': 'front', 'hide': False})
    A({'who': i, 't': OVER2 + 0.7 + (k % 7) * 0.1, 'anim': 'cheer' if k % 2 else 'idle'})
    A({'who': i, 't': T1, 'hide': True})

# ---- 予想が、ぜんぶ：出てきた物の前に、予想した人 ----
POS = {}
for k, (who, kind, at, _) in enumerate(ITEMS):
    a0 = R0 + k * STEP
    if at is None: at = ITEMS[0][2]
    x, z = at[0] + (at[0] - JAR[0]) * 0.35, at[1] + (at[1] - JAR[1]) * 0.35
    POS[who] = [round(x, 1), round(z, 1)]
    if inr(who):
        if who == GERO: x, z = x + 1.4, z + 1.0; POS[who] = [round(x, 1), round(z, 1)]
        A({'who': who, 't': a0, 'at': POS[who], 'anim': 'cheer', 'face': {'at': at}, 'hide': False})
if inr(SEVEN): A({'who': SEVEN, 't': R0 + STEP * 7 + 0.5, 'anim': 'shock'})
for i in NAMED: A({'who': i, 't': T3, 'hide': True})

# ---- 豆知識：温泉の湯に卵を入れる（ざーふさん・Kaoriさん） ----
for k, (i, p) in enumerate([(ZAF, OS(-4.6, 3.4)), (KAORI, OS(-2.6, 4.2)), (older[420], OS(-6.4, 2.4)), (older[421], OS(-0.8, 4.4))]):
    if inr(i): A({'who': i, 't': T3, 'at': p, 'anim': 'work', 'face': {'at': ON2}, 'hide': False}); A({'who': i, 't': T4, 'hide': True})

# ---- じんさん：はじまりの島の浜にひとり → 熱気球がお迎え ----
if inr(JIN):
    A({'who': JIN, 't': 0, 'hide': True})
    A({'who': JIN, 't': T4, 'at': JIN_AT, 'anim': 'cheer', 'face': {'at': [JIN_AT[0] + U[0] * 30, JIN_AT[1] + U[1] * 30]}, 'hide': False})
    A({'who': JIN, 't': T4 + 3.3, 'anim': 'shock'})
    A({'who': JIN, 't': T5, 'hide': True})
balloon_path = [[0, JIN_AT[0] - U[0] * 40, JIN_AT[1] - U[1] * 40, 70.0], [T4 + 2.2, JIN_AT[0] - U[0] * 40, JIN_AT[1] - U[1] * 40, 70.0],
                [T4 + 4.4, JIN_AT[0] + SIDE[0] * 4, JIN_AT[1] + SIDE[1] * 4, 3.0], [DUR, JIN_AT[0] + SIDE[0] * 4, JIN_AT[1] + SIDE[1] * 4, 3.0]]

# ---- 夜：温泉宿で宴会 ----
party = ([JIN] if inr(JIN) else []) + NAMED + older[430:470]
for k, i in enumerate(party):
    ang = math.pi * (0.1 + 0.8 * (k % 14) / 13)
    r = 4.5 + (k // 14) * 2.0
    x, z = INN[0] + math.cos(ang) * r * 1.4, INN[1] + 6.5 + math.sin(ang) * r
    A({'who': i, 't': T5, 'at': [round(x, 1), round(z, 1)], 'anim': ['eat', 'cheer', 'talk'][k % 3], 'face': {'at': [INN[0], INN[1] + 8]}, 'hide': False})
    A({'who': i, 't': T6, 'hide': True})

# ---- 小道具 ----
props3d = [
    {'type': 'build', 'kind': 'jar', 'at': JAR, 'rot': 0, 't0': -1, 't1': -0.5, 'show': 0, 'hide': T3},
    {'type': 'items', 'at': JAR, 'from': JAR, 'items': [[at[0], at[1], kind] for _, kind, at, _ in ITEMS if at], 't0': 0.9, 't1': 0.9 + 0.25 * 7, 'snakeAt': R0 + STEP * 7 + 0.4, 'show': 0, 'hide': T3},
    {'type': 'build', 'kind': 'inn', 'at': INN, 'rot': 0, 't0': -1, 't1': -0.5, 'show': 0},
    {'type': 'balloon', 'at': JIN_AT, 'path': balloon_path, 'show': T4, 'hide': T5},
]
props = [{'type': 'heart', 'from': {'rel': i, 'up': 3.6}, 't0': T5 + 0.6, 't1': T5 + 0.61, 't2': T6, 'size': 1.0, 'phase': k * 0.4} for k, i in enumerate(party[:6]) if inr(i)]

# ---- カメラ ----
W = lambda look, dist, az, pol, up, t, fov=44: {'t': t, 'look': look, 'dist': dist, 'az': az, 'pol': pol, 'up': up, 'frame': 'south', 'fov': fov}
AZ = math.atan2(-U[0], -U[1])
camera = [
    # 1フレーム目：壺のふたが開いて、中身がとび出す
    {'from': 0, 'to': HOOK, 'hour': 13.0, 'shake': [[0.8, 1.3, 1.0]], 'keys': [W(JAR, 9, 0.5, 1.25, 2.6, 0, 52), W(JAR, 13, 0.1, 1.1, 2.6, 1.6, 54), W(JAR, 17, -0.3, 1.0, 2.0, HOOK, 54)]},
    {'from': HOOK, 'to': T1, 'hour': 13.2, 'shake': [[OVER2 - 0.1, OVER2 + 0.3, 1.0]], 'keys': [
        W([0, 20], 330, 0.9, 0.62, 0, HOOK, 50), W([20, 30], 470, 1.25, 0.58, 0, OVER2 - 0.15, 48), W(BC, 160, -1.0, 0.45, 0, OVER2, 50), W([BC[0] - 4, BC[1]], 85, -0.2, 0.7, 1, T1, 46)]},
    {'from': T1, 'to': T2, 'hour': 13.4, 'keys': [W([15, 40], 900, 0.0, 0.6, 0, T1), W([15, 40], 620, 0.9, 0.85, 0, T2)]},
]
for k, (who, kind, at, _) in enumerate(ITEMS):
    a0 = R0 + k * STEP
    tgt = at or ITEMS[0][2]
    mid = [round((tgt[0] + POS[who][0]) / 2, 1), round((tgt[1] + POS[who][1]) / 2, 1)]
    az = math.atan2(mid[0] - JAR[0], mid[1] - JAR[1])
    camera.append({'from': a0, 'to': a0 + STEP, 'hour': 13.6, 'keys': [W(mid, 12, az + 0.3, 0.9, 1.2, a0, 46), W(mid, 11, az + 0.05, 0.92, 1.2, a0 + STEP, 46)]})
camera[-1]['to'] = T3
camera[-1]['keys'][-1]['t'] = T3
camera += [
    {'from': T3, 'to': T4, 'hour': 14.0, 'keys': [W(OS(-4.0, 3.6), 22, -1.35, 1.05, 10, T3, 46), W(OS(-3.6, 3.6), 22, -1.6, 1.05, 10, T4, 46)]},
    {'from': T4, 'to': T5, 'hour': 15.0, 'keys': [W(JIN_AT, 12, AZ + math.pi + 0.3, 1.25, 3.0, T4, 46), W(JIN_AT, 13, AZ + math.pi + 0.1, 1.2, 4.0, T4 + 2.6, 50), W([JIN_AT[0] + SIDE[0] * 2, JIN_AT[1] + SIDE[1] * 2], 30, AZ + math.pi - 0.6, 1.05, 6.0, T5, 54)]},
    {'from': T5, 'to': T6, 'hour': 20.5, 'keys': [W([INN[0], INN[1] + 9], 24, 0.3, 1.1, 3.0, T5, 50), W([INN[0], INN[1] + 9], 20, -0.2, 1.12, 3.0, T6, 50)]},
    {'from': T6, 'to': T7, 'hour': 21.0, 'keys': [W(JA(-3.0, 3.2), 9, 0.2, 0.7, 1.0, T6, 44), W(JA(-3.0, 3.2), 8, 0.0, 0.65, 1.0, T7, 44)]},
    {'from': T7, 'to': DUR, 'hour': 17.0, 'keys': [W([0, 20], 420, 0.7, 0.7, 0, T7, 46), W([10, 20], 520, 0.9, 0.66, 0, DUR, 46)]},
]
def star(i, a, b, text): return {'who': i, 'from': a, 'to': b, 'bubble': text} if inr(i) else None
stars = [x for x in [star(who, R0 + k * STEP + 0.1, R0 + (k + 1) * STEP - 0.05, text) for k, (who, kind, at, text) in enumerate(ITEMS)] +
         [star(JIN, T4 + 0.2, T4 + 2.4, 'ちょっと置いてかれたっておーい')] if x]
LABEL = {'map': '宝の地図！', 'egg': '大きな卵！', 'iron': '鉄！', 'gold': 'お宝！', 'seeds': '植物の種！', 'sake': 'お酒！', 'snake': '…蛇！？'}
GOALS = [{'at': 600, 'label': '畑が一晩で実る'}, {'at': 750, 'label': '灯台が建つ'}, {'at': 1000, 'label': 'もこもこのひつじが流れ着く'},
         {'at': 1500, 'label': '熱気球がやってきた'}, {'at': 2000, 'label': '夜の海に、何かが光る'}, {'at': 2500, 'label': '空に、何かが…'}, {'at': 3000, 'label': '島の運命が、変わる'}]
LOW = 1330
BY = 300
cap_items = []
for k, (who, kind, at, _) in enumerate(ITEMS):
    a0 = R0 + k * STEP
    text = '前の住人の、手がかり！' if (who == GERO) else LABEL[kind]
    cap_items.append({'text': text, 'from': a0 + 0.2, 'to': a0 + STEP, 'y': LOW, 'size': 66, 'color': [255, 214, 74]})
arr_txt = f'今日は、{ARRIVE_N}人が流れ着いた' if ARRIVE_N else '今日も、新しい島民が流れ着いた'
overlay = {
    'banner': 'コメントで動く無人島　18日目',
    'bannerOff': [[0, HOOK], [T3, T4], [T6, DUR]],
    'commenters': {},
    'names': {**{i: name_of(i) for i in people}, **{i: name_of(i) for i in NAMED + [JIN] if inr(i)}},
    'noTag': PLACEHOLDER,
    'tagCycle': [],
    'titles': [{'text': '18日目', 'from': HOOK + 0.1, 'to': HOOK + 1.6, 'y': 700}],
    'tagOnly': [{'from': T3 + 0.4, 'to': T4, 'who': [i for i in [ZAF, KAORI] if inr(i)], 'size': 26}, {'from': T5 + 0.3, 'to': T6, 'who': [i for i in party[:10] if inr(i)], 'size': 24}],
    'stars': stars,
    'boards': [{'from': T3, 'to': T4, 'kind': 'egg', 'title': '豆知識', 'steps': [K1, K2, K3, K4]}],
    'papers': [{'from': T6, 'to': T7}],
    'likebars': [{'total': LIKES, 'max': 3000, 'goals': [g for g in GOALS if 2000 <= g['at'] <= 3000], 'from': T1 + 0.1, 'to': T2, 'from0': 1671, 'y': 1500}],
    'images': [
        {'file': 'profile.png', 'from': T1, 'to': T2, 'w': 900, 'y': 560, 'tap': [0.24, 0.905], 'tapLabel': 'フォロー＆いいねで…'},
        {'file': 'profile.png', 'from': T7 + 0.1, 'to': DUR, 'w': 760, 'y': 1000, 'tap': [0.37, 0.78], 'tapLabel': 'ここから'},
    ],
    'captions': [
        {'text': '壺を開けると…', 'from': 0.05, 'to': 1.1, 'y': 300, 'size': 70},
        {'text': '予想が、ぜんぶ入ってた！', 'from': 1.1, 'to': HOOK, 'y': 300, 'size': 72, 'color': [255, 214, 74]},
        {'text': 'ここは、フォロワーだけが', 'from': HOOK + 0.05, 'to': OVER2, 'y': 290, 'size': 66},
        {'text': '住む無人島', 'from': HOOK + 0.05, 'to': OVER2, 'y': 445, 'size': 86, 'color': [255, 214, 74]},
        {'text': arr_txt, 'from': OVER2, 'to': T1, 'y': 1290, 'size': 60, 'color': [255, 214, 74]},
        *([{'text': f'島民 {ALL_N}人', 'from': OVER2 + 0.6, 'to': T1, 'y': 1400, 'size': 50}] if ARRIVE_N else []),
        {'text': 'あなたも、次の動画で流れ着きます', 'from': T1 + 0.1, 'to': T2, 'y': 1380, 'size': 48, 'color': [255, 214, 74]},
        {'text': 'みんなの予想、ぜんぶ入ってた！', 'from': R0 + 0.1, 'to': R0 + STEP, 'y': 290, 'size': 56},
        *cap_items,
        # 豆知識（黒板の中。断面図は下の方）
        {'text': '温泉卵は、なぜ白身がとろとろ？', 'from': T3 + 0.3, 'to': T4, 'y': BY + 10, 'size': 52, 'color': [255, 255, 255]},
        {'text': '① 白身と黄身は、固まる温度がちがう', 'from': K1, 'to': K2, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '② 白身：約60℃で固まりはじめ、約80℃で固まる', 'from': K2, 'to': K3, 'y': BY + 125, 'size': 40, 'color': [255, 214, 74]},
        {'text': '③ 黄身：65〜70℃で固まる', 'from': K3, 'to': K4, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '④ 70℃前後のお湯に約30分', 'from': K4, 'to': T4, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '黄身は固まり、白身はとろとろ＝温泉卵', 'from': K4 + 0.4, 'to': T4, 'y': BY + 195, 'size': 40},
        {'text': 'そのころ、はじまりの島では…', 'from': T4 + 0.05, 'to': T4 + 2.3, 'y': 290, 'size': 52},
        {'text': '熱気球で、お迎え！', 'from': T4 + 3.3, 'to': T5, 'y': LOW, 'size': 64, 'color': [255, 214, 74]},
        {'text': 'その夜は、温泉宿で宴会！', 'from': T5 + 0.1, 'to': T6, 'y': 300, 'size': 62, 'color': [255, 214, 74]},
        {'text': '（お酒は、大人だけ）', 'from': T5 + 1.0, 'to': T6, 'y': LOW, 'size': 40},
        {'text': '宝の地図に、×印…', 'from': T6 + 0.1, 'to': T7, 'y': 300, 'size': 64},
        {'text': '×印には、なにがある？', 'from': T6 + 1.2, 'to': T7, 'y': 420, 'size': 80, 'color': [255, 214, 74]},
        {'text': 'コメントしてね', 'from': T6 + 1.8, 'to': T7, 'y': 1380, 'size': 60},
        {'text': 'あなたの島民は、いま何してる？', 'from': T7 + 0.1, 'to': DUR, 'y': 360, 'size': 58},
        {'text': '島をひらいて、自分の名前で検索！', 'from': T7 + 0.2, 'to': DUR, 'y': 460, 'size': 50, 'color': [255, 214, 74]},
    ],
    'smallTagsMax': 5,
}
narr = [
    {'at': 0.15, 'until': HOOK, 'text': '壺を開けると…ぜんぶ入ってた！'},
    {'at': HOOK + 0.05, 'until': OVER2 + 0.2, 'text': 'ここは、フォロワーだけが住む無人島。'},
    {'at': OVER2 + 0.25, 'until': T1, 'text': f'今日は、{ARRIVE_N}人が流れ着いた。' if ARRIVE_N else '今日も、仲間が流れ着いた。'},
    {'at': T1 + 0.1, 'until': T2, 'text': 'フォローといいねで、あなたも。'},
] + [{'at': R0 + k * STEP + 0.25, 'until': R0 + (k + 1) * STEP, 'text': ('前の住人の、手がかり！' if who == GERO else LABEL[kind])} for k, (who, kind, at, _) in enumerate(ITEMS)] + [
    {'at': T3 + 0.2, 'until': K1, 'text': '豆知識。温泉卵は、なぜ白身がとろとろ？'},
    {'at': K1 + 0.1, 'until': K2, 'text': '白身と黄身は、固まる温度がちがう。'},
    {'at': K2 + 0.1, 'until': K3, 'text': '白身は、80℃くらいで固まる。'},
    {'at': K3 + 0.1, 'until': K4, 'text': '黄身は、70℃くらいで固まる。'},
    {'at': K4 + 0.1, 'until': T4, 'text': 'だから70℃のお湯で、黄身だけ固まる！'},
    {'at': T4 + 2.5, 'until': T5, 'text': '熱気球で、お迎え！'},
    {'at': T5 + 0.2, 'until': T6, 'text': 'その夜は、温泉宿で宴会！'},
    {'at': T6 + 0.2, 'until': T7, 'text': '宝の地図の×印には、なにがある？'},
    {'at': T7 + 0.15, 'until': DUR, 'text': 'あなたの島民は、いま何してる？島で、名前を検索してみてね。'},
]
for n0 in narr:
    need = 0.16 * len([ch for ch in n0['text'] if ch not in '、。！？…「」 ']) + 0.2
    if need > (n0['until'] - n0['at']) * 1.25: print('!! ナレーションが長い:', n0['text'], round(need, 1), 's / 枠', round(n0['until'] - n0['at'], 1))
EXIST = json.load(open(os.path.join(HERE, '..', 'ep17', 'story', 'ep17.json'), encoding='utf-8'))['buildings']
cast = list(dict.fromkeys(ring + life + arrivals[:len(spots)] + party + [JIN, KAORI, older[420], older[421]]))
cast = [i for i in cast if inr(i)]
story = {
    'title': '18日目', 'roster': ROSTER_REL, 'day': DAY, 'fps': 24, 'duration': DUR, 'hour': 10,
    'baseTime': '2026-12-04T09:00:00+09:00', 'base': {'name': '中央の広場', 'x': 0, 'z': 5, 'decidedDay': 2},
    'forestRoad': {'points': [[-74, -22], [-128, -34]], 'need': 300, 'startDay': 4, 'label': '光の場所', 'open': True},
    'toolAge': 'stone', 'clearings': [{'x0': -132, 'x1': -86, 'z0': -62, 'z1': 22, 'day': 6}, {'x0': 29, 'x1': 67, 'z0': -28, 'z1': 8, 'day': 11}, {'x0': -20, 'x1': 32, 'z0': 54, 'z1': 72, 'day': 13}, {'x0': 28, 'x1': 52, 'z0': 46, 'z1': 70, 'day': 15}],
    'buildings': EXIST, 'cast': cast,
    'groups': groups, 'acts': acts, 'props': props, 'props3d': props3d, 'camera': camera,
    'overlay': overlay, 'override': {}, 'cutaway': {'radius': 1.6}, 'farSmokeFrom': 0,
    'audio': {'narration': narr, 'bgm': {'volume': 0.18}, 'speed': 1.15},
    'cover': {'at': 1.6, 'day': f'{DAY}日目', 'lines': ['壺を開けると…', '予想が、ぜんぶ入ってた！']},
}
json.dump(story, open(os.path.join(HERE, 'story', 'ep18.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# ---- PWA ----
today = []
def td(i, p, anim, text, roam=0):
    if inr(i) and i not in PLACEHOLDER:
        today.append({'id': i, 'x': p[0], 'z': p[1], 'dx': round(JAR[0] - p[0], 2), 'dz': round(JAR[1] - p[1], 2), 'anim': anim, 'text': text, **({'roam': roam} if roam else {})})
td(PUNE, JA(-4, 4), 'cheer', '壺から出てきた宝の地図を見ている。「宝の地図やー」', 3)
td(GERO, JA(-2, 5), 'talk', '宝の地図は、前の住人の手がかりかも', 3)
td(ZAF, OS(-4.6, 3.4), 'work', '壺から出てきた大きな卵で、温泉卵をつくっている', 3)
td(IBU, JA(-5, -1), 'work', '壺から出てきた鉄で、道具を強くしようとしている', 3)
td(SAKU, JA(5, -1), 'cheer', '壺から出てきたお宝に、大よろこび', 3)
td(TSUKI, JA(-3, -5), 'work', '壺から出てきた植物の種を、向こうの島に植えている', 4)
td(KOTA, OS(0, -8), 'cheer', '壺から出てきたお酒で、温泉宿の宴会をひらいた', 5)
td(SEVEN, JA(2, 6), 'shock', '壺から本当に蛇が出てきて、びっくり', 4)
td(JIN, OS(2, -8), 'cheer', '置いていかれたけど、熱気球で向こうの島に来た。宴会に合流', 5)
pwa = {'day': DAY, 'roster': ROSTER_PWA, 'today': today, 'missing': {}}
json.dump(pwa, open(os.path.join(HERE, 'story', 'ep18_pwa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
state = {
    'day': DAY,
    'likes': {'total': LIKES, 'max': 3000, 'goals': GOALS},
    'buildings_add': [],
    'chronicle_add': {'day': DAY, 'title': '壺の中身は、みんなの予想ぜんぶ',
                      'text': '大きな壺を開けると、宝の地図・大きな卵・鉄・お宝・植物の種・お酒・蛇…みんなの予想がぜんぶ入っていた。地図は、前の住人の手がかりかもしれない。置いていかれたじんさんを熱気球で迎えに行き、夜は温泉宿で宴会。宝の地図には、×印がついていた。',
                      'vote': {'question': '大きな壺。中身は、なんだろう？', 'adopted': '宝の地図・卵・鉄・お宝・植物の種・お酒・蛇（予想ぜんぶ）', 'note': '自由回答'}},
    'currentVote': {'id': 'vote-018-x', 'status': 'open', 'question': '宝の地図の×印には、なにがある？', 'description': '自由にコメントしてね', 'options': []},
}
json.dump(state, open(os.path.join(HERE, 'story', 'ep18_state.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'arrive': ARRIVE_N, 'all': ALL_N, 'likes': LIKES, 'dur': round(DUR, 1), 'cast': len(cast), 'stars': [name_of(s['who']) for s in stars], 'missing': [i for i in [PUNE, GERO, ZAF, IBU, KOTA, SAKU, SEVEN, JIN, TSUKI, KAORI] if not inr(i)]}, ensure_ascii=False))
