#!/usr/bin/env python3
"""14日目の台本（約51秒）。カメラは激しく（標準）。
  python3 video-tools/ep14/build_story.py
入力：ep14/input/comments.json・ep14/input/islanders.json（無ければ ep13 の名簿＋夕方の漂流者21人で仮に作る）
流れ
  冒頭：島全体で、みんなが暮らしている「ここはフォロワーだけが住む無人島」→「今日は◯人が流れ着いた」（14日目からの決まり文句）
  → リンク（フォロー＆いいねで）→ いいねバー（あと116で「空から、何かがやってくる」）
  → 投票 B 13票 → 絃叶さん「小舟の方が早く行けるだろうし」→ 小舟が組み上がる
  → ryu さん「新しい洞窟とかがあるかも？」→ 探検隊、出航（A の4人は大きな舟の丸太集め・C の2人は灯台の下から火をふって見送り）
  → 航海：島影がどんどん大きく（いまの島より大きい）→ 上陸 → 自分たちのじゃない足あと
  → 次の問い → 締め：あなたの島民はいま何してる？島で名前を検索
"""
import json, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE, 'story'), exist_ok=True)
C = json.load(open(os.environ.get('COMMENTS') or os.path.join(HERE, 'input', 'comments.json'), encoding='utf-8'))
DAY = 14
DRIFT21 = ['riorio082556', 'msa94258', 'miyamiya_1239', 'yanatyaaaaaaaannnnnn', 'akaso810', 'hayato11110725', 'ke.nken8725', 'sunodansatsukun7', 'uzitaiga',
           'i.kouheisub.0387', 'blackcat.0203', 'aka_carrot14', 'ayasora6260', 'nagito_osaki', 'gamisan71', 'neko_inu.aikouka', 'raik.i0814', 'nakanokun38',
           'enanan.0549', 'burosutapureiya6', 'minyato323']
ROSTER_PATH = os.environ.get('ROSTER') or os.path.join(HERE, 'input', 'islanders.json')
if not os.path.exists(ROSTER_PATH):
    # 名簿がまだ無いときの仮：13日目の名簿＋夕方の漂流者21人（名前は ID のまま）。Muse の名簿が届いたら、そちらで作り直す
    R0 = json.load(open(os.path.join(HERE, '..', 'ep13', 'input', 'islanders.json'), encoding='utf-8'))
    have = {p['id'] for p in R0['islanders']}
    cols = ['#d9503f', '#2fa39a', '#e0a13a', '#4a90d9', '#8e6cc8', '#5aa64a']
    names = {c['userId']: c.get('name') for c in C['comments'] if c.get('userId')}
    for k, i in enumerate(DRIFT21):
        if i not in have:
            R0['islanders'].append({'id': i, 'name': names.get(i) or i, 'joinedDay': DAY, 'since': '2026-11-30', 'home': 'beach', 'job': ['探検家', '大工', '料理人', '漁師', '農家'][k % 5], 'color': cols[k % 6]})
    ROSTER_PATH = os.path.join(HERE, 'story', 'roster_fallback.json')
    json.dump(R0, open(ROSTER_PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
ROSTER_PATH = os.path.abspath(ROSTER_PATH)
ROSTER_REL = os.path.relpath(ROSTER_PATH, os.path.join(HERE, 'story'))
R = json.load(open(ROSTER_PATH, encoding='utf-8'))
ROSTER = {p['id']: p for p in R['islanders']}
inr = lambda i: bool(i) and i in ROSTER
LIKES = int(C['post'].get('likesTotal') or 0)
rnd = random.Random(14)

OPTS0 = {'A': '大きな舟をつくって、みんなで渡る', 'B': '小舟で、探検隊だけ先に行く', 'C': 'のろしを上げて、向こうに合図する', 'D': '自由に提案'}
TALLY = {'A': 4, 'B': 13, 'C': 2, 'D': 1}  # tally.md（画面録画で全件補完・確定）
cm = [c for c in C['comments'] if c.get('userId')]
people = {c['userId']: c for c in sorted(cm, key=lambda c: c.get('at') or '')}
def name_of(i):
    n = (people.get(i, {}).get('name') or '').strip() or ROSTER.get(i, {}).get('name') or i
    ok = sum(1 for ch in n if ch.isascii() and ch.isalnum() or '぀' <= ch <= 'ヿ' or '一' <= ch <= '鿿')
    return n if ok >= max(1, len(n) // 2) else i
commenters = {i: (p.get('vote') or '-') for i, p in people.items() if inr(i)}

RYU, ITOKA = 'wolf.ryu.127', '_lto_lxq426'
CREW_ALL = ['moose.85881582', 'rino._.15', 'hukusimasan_vo_ba', 'onyankopunch', 'aosuke_0308', 'kota_chumuri', 'tsuki5747', 'ayu.mu__8890', '3o21_koki', 'gamisan71', 'akrfjmt417', 'raimu.rim']
CREW = [i for i in CREW_ALL if inr(i)]
A_VOTERS = [i for i in ['lx_0ta526', 'koyo21407', 'ousuke_1126', 'yuyuka14'] if inr(i)]
C_VOTERS = [i for i in ['harumakigohan3', 'ryuji_111'] if inr(i)]
arrivals = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY]
n_arrive, n_all = len(arrivals), len(R['islanders'])
special = {RYU, ITOKA} | set(CREW) | set(A_VOTERS) | set(C_VOTERS)
older = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) < DAY and p['id'] not in special]
rnd.shuffle(older)

# ---- 場所（ワールド座標） ----
BC = [236.0, 124.0]
LIGHT = [256.0, 90.0]
SHORE = [286.0, 62.0]                 # 小舟をつくる岸（灯台の北東。ここから海の向こうの島へ）
U = [0.743, -0.669]                   # 海の向こうの島への向き
LAND = [1683.4, -1194.0]              # 向こうの島の浜（js/farisland.js の FAR_LANDING。砂の上面 y=1）
LAND_Y = 0.55                         # 立つ高さ（いまの島の地形の外なので、海面 0.45 からの持ち上げ）
FARC = [1890.0, -1380.0]; RUINS = [1856.4, -1245.6]; VOLC = [1965.6, -1497.6]
TH = math.degrees(math.atan2(U[0], U[1]))  # 小舟の向き（へさきが +z）
LIFE = json.load(open(os.path.join(HERE, 'life_spots.json')))
BEACH = json.load(open(os.path.join(HERE, '..', 'ep7', 'beach_spots.json')))
spots = [list(b) for b in BEACH]
rnd.shuffle(spots)

groups = [{'name': 'south', 'type': 'line', 'spot': [0, 0], 'face': [0, 1], 'members': []}]
acts = [{'who': '*', 't': 0, 'anim': 'idle', 'face': 'front'}]
A = acts.append
HOOK = 3.8
T1, T2, T3, T4 = 7.0, 9.2, 12.0, 14.8
T5, T6, T7, T8 = 20.4, 25.6, 29.2, 35.4
T9, T10, DUR = 41.0, 46.6, 51.5

# ---- 冒頭と締め：島じゅうで、みんなが暮らしている ----
PLACES = [('plaza', ['cheer', 'talk', 'idle']), ('stage', ['cheer', 'idle']), ('dorm', ['sit', 'idle']), ('ranch', ['work', 'idle']), ('cafe', ['eat', 'sit', 'talk']),
          ('shops', ['talk', 'idle', 'cheer']), ('field', ['work']), ('bear', ['idle', 'cheer']), ('hut', ['sit', 'work']), ('work', ['work']),
          ('light', ['idle', 'cheer']), ('cove', ['work', 'sit']), ('forest', ['work', 'idle'])]
life = []
for k, i in enumerate(older[:390]):
    place, anims = PLACES[k % len(PLACES)]
    pts = LIFE[place]
    x, z = pts[(k // len(PLACES)) % len(pts)]
    x += rnd.uniform(-0.8, 0.8); z += rnd.uniform(-0.8, 0.8)
    an = anims[k % len(anims)]
    walk = k % 4 == 0
    life.append(i)
    for t0, t1 in [(0, HOOK), (T10, DUR + 1)]:
        A({'who': i, 't': t0, 'at': [x, z], 'anim': an, 'face': {'at': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)]}, 'hide': False})
        if walk: A({'who': i, 't': t0 + 0.05, 'to': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)], 'dur': 4.0})
        if t1 < DUR: A({'who': i, 't': t1, 'hide': True})

# ---- 漂着（3.8〜7.0） ----
for k, i in enumerate(arrivals[:len(spots)]):
    x, z = spots[k]
    if k % 4 == 0:
        A({'who': i, 't': HOOK, 'at': [x + 12, z + rnd.uniform(-2, 2)], 'anim': 'idle', 'face': {'at': [x - 20, z]}, 'hide': False})
        A({'who': i, 't': HOOK + 0.3 + (k % 5) * 0.15, 'to': [x, z], 'dur': 1.5, 'run': True})
        A({'who': i, 't': HOOK + 2.0, 'anim': 'cheer', 'face': 'front'})
    else:
        A({'who': i, 't': HOOK, 'at': [x, z], 'anim': 'sleep', 'face': 'front', 'hide': False})
        A({'who': i, 't': HOOK + 1.0 + (k % 9) * 0.1, 'anim': 'sit' if k % 3 == 0 else 'sleep'})
        A({'who': i, 't': HOOK + 1.9 + (k % 7) * 0.1, 'anim': 'cheer' if k % 2 else 'idle'})
    if i not in special:
        A({'who': i, 't': T1, 'hide': True})
    A({'who': i, 't': 0, 'hide': True})

# ---- 小舟づくり（14.8〜20.4）：絃叶さんと、探検隊のみんなが岸で ----
BUILD_AT = SHORE
side = [-U[1], U[0]]  # 岸に沿う向き
def shore(k, n, back=9.0):
    s = (k - (n - 1) / 2) * 2.6
    return [round(SHORE[0] - U[0] * back + side[0] * s, 1), round(SHORE[1] - U[1] * back + side[1] * s, 1)]
if inr(ITOKA):
    p = shore(0, 1, 7.0)
    A({'who': ITOKA, 't': T4, 'at': p, 'anim': 'cheer', 'face': {'at': SHORE}, 'hide': False})
    A({'who': ITOKA, 't': T4 + 2.6, 'anim': 'work'})
    A({'who': ITOKA, 't': T4 + 5.2, 'anim': 'cheer'})
    A({'who': ITOKA, 't': T5, 'hide': True})
crew_side = [RYU] + CREW if inr(RYU) else CREW
for k, i in enumerate(crew_side):
    p = shore(k, len(crew_side), 13.0 + (k % 2) * 2.2)
    A({'who': i, 't': T4 + 2.4, 'at': p, 'anim': 'work' if k % 2 else 'cheer', 'face': {'at': SHORE}, 'hide': False})
    A({'who': i, 't': T4 + 5.2, 'anim': 'cheer'})
    A({'who': i, 't': T5, 'hide': True})

# ---- 出航（20.4〜25.6）：小舟に乗った探検隊。へさきに ryu さん ----
SEATS = [[x, z] for z in [4.2, 1.4, -1.4, -4.2] for x in [-1.45, 0.0, 1.45]]
L0 = T5 + 1.6                                   # 岸をはなれる
OUT1 = L0 + 6.0                                 # 沖へ（このあと場面が切りかわる）
FAR0 = [round(LAND[0] + U[0] * -360, 1), round(LAND[1] + U[1] * -360, 1)]
STOP = [round(LAND[0] - U[0] * 18, 1), round(LAND[1] - U[1] * 18, 1)]  # 浜のふち（舟を着ける）
boat_path = [[0, *SHORE], [L0, *SHORE], [OUT1, round(SHORE[0] + U[0] * 520, 1), round(SHORE[1] + U[1] * 520, 1)],
             [T7, *FAR0], [T8 - 0.4, *STOP], [DUR, *STOP]]
riders = ([RYU] if inr(RYU) else []) + CREW
for k, i in enumerate(riders):
    seat = [0.0, 7.6] if (k == 0 and i == RYU) else SEATS[(k - (1 if riders[0] == RYU else 0)) % len(SEATS)]
    A({'who': i, 't': T5, 'boat': True, 'seat': seat, 'anim': 'cheer' if k % 3 == 0 else 'idle', 'hide': False})
    A({'who': i, 't': T6, 'hide': True})
    A({'who': i, 't': T7, 'hide': False, 'anim': 'idle' if k % 2 else 'cheer'})
    A({'who': i, 't': T7 + 4.2, 'anim': 'shock' if k % 3 == 0 else 'cheer'})
    A({'who': i, 't': T8, 'boat': False})

# ---- A の4人：岸で、大きな舟の丸太を集める（25.6〜27.4）／ C の2人：灯台の下から火をふる（27.4〜29.2） ----
LOGS = [round(BC[0] + 14, 1), round(BC[1] - 26, 1)]
for k, i in enumerate(A_VOTERS):
    x, z = LOGS[0] - 5 + k * 3.2, LOGS[1] + 4 + (k % 2) * 1.5
    A({'who': i, 't': T6, 'at': [x, z], 'anim': 'work', 'face': {'at': LOGS}, 'hide': False})
    A({'who': i, 't': T6 + 0.9, 'anim': 'cheer' if k % 2 else 'work'})
    A({'who': i, 't': T6 + 1.8, 'hide': True})
CM = (T6 + T7) / 2 + 0.9
for k, i in enumerate(C_VOTERS):
    x, z = LIGHT[0] + 7 + k * 3.0, LIGHT[1] - 3 - k * 1.5
    A({'who': i, 't': CM, 'at': [x, z], 'anim': 'cheer', 'torch': True, 'face': {'at': [x + U[0] * 30, z + U[1] * 30]}, 'hide': False})
    A({'who': i, 't': T7, 'hide': True})

# ---- 上陸（35.4〜41.0）：浜に飛び降りる ----
for k, i in enumerate(riders):
    s = (k - (len(riders) - 1) / 2) * 2.4
    x = LAND[0] + U[0] * 2 + side[0] * s
    z = LAND[1] + U[1] * 2 + side[1] * s
    A({'who': i, 't': T8, 'at': {'xz': [round(x, 1), round(z, 1)], 'up': LAND_Y}, 'anim': 'cheer', 'face': {'at': [x + U[0] * 30, z + U[1] * 30]}})
    A({'who': i, 't': T8 + 2.6, 'anim': 'shock' if k % 2 else 'idle', 'face': {'at': [LAND[0] + side[0] * 26, LAND[1] + side[1] * 26]}})
    A({'who': i, 't': T9, 'hide': True})

# ---- 小道具 ----
props = [{'type': 'zzz', 'from': {'rel': i, 'up': 1.6}, 't0': HOOK, 't1': HOOK + 0.01, 't2': HOOK + 1.9, 'size': 0.9, 'phase': k * 0.3} for k, i in enumerate(arrivals[1:20:4])]
# 自分たちのものではない足あと：浜に沿って、島の奥へ
marks = []
for k in range(16):
    d = 8 + k * 2.3
    mx = LAND[0] + side[0] * d + U[0] * (-1.5 - k * 0.9)
    mz = LAND[1] + side[1] * d + U[1] * (-1.5 - k * 0.9)
    marks.append([round(mx + (0.5 if k % 2 else -0.5) * U[0], 2), round(mz + (0.5 if k % 2 else -0.5) * U[1], 2), round(math.atan2(side[0] - U[0] * 0.4, side[1] - U[1] * 0.4), 3)])
props3d = [
    {'type': 'build', 'kind': 'boat', 'at': BUILD_AT, 'rot': TH, 't0': T4 + 1.6, 't1': T4 + 4.8, 'show': T4 + 1.4, 'hide': T5},
    {'type': 'boat', 'at': SHORE, 'path': boat_path, 'y': 0.3, 'show': T5, 'hide': DUR + 1},
    {'type': 'logs', 'at': LOGS, 'rot': 35, 'count': 5, 't0': T6, 't1': T6 + 1.4, 'show': T6, 'hide': T6 + 1.8},
    {'type': 'marks', 'at': LAND, 'marks': marks, 'y': 1.0, 't0': T8 + 2.4, 't1': T8 + 4.2, 'size': 1.3, 'show': T8, 'hide': T9},
]

# ---- カメラ ----
W = lambda look, dist, az, pol, up, t, fov=42: {'t': t, 'look': look, 'dist': dist, 'az': az, 'pol': pol, 'up': up, 'frame': 'south', 'fov': fov}
AZ = math.atan2(-U[0], -U[1])          # 島がわから、海の向こうを見る向き
BK = AZ                                # 舟の後ろから
mid = lambda a, b, u: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
OUTP = [SHORE[0] + U[0] * 520, SHORE[1] + U[1] * 520]
def bp(t):  # 舟の位置（カメラの注視点に使う）
    P = boat_path; k = 0
    while k < len(P) - 2 and t > P[k + 1][0]: k += 1
    (ta, xa, za), (tb, xb, zb) = P[k], P[k + 1]
    u = max(0, min(1, (t - ta) / max(0.01, tb - ta)))
    return [xa + (xb - xa) * u, za + (zb - za) * u]
camera = [
    # 冒頭：広場の上を低く駆けぬけ、島じゅうのくらしを見せながら引いていく
    {'from': 0, 'to': HOOK, 'hour': 10.5, 'keys': [W([0, 22], 38, -0.9, 1.05, 2, 0, 50), W([10, 50], 90, 0.0, 0.9, 2, 1.4, 48), W([0, 30], 260, 0.7, 0.7, 0, 2.7, 46), W([20, 30], 520, 1.1, 0.62, 0, HOOK, 46)]},
    # 今日の漂着：空から浜へ急降下
    {'from': HOOK, 'to': T1, 'hour': 7.4, 'shake': [[HOOK + 1.1, HOOK + 1.6, 1.3]], 'keys': [W(BC, 230, -1.2, 0.3, 0, HOOK, 50), W([BC[0] - 4, BC[1]], 60, 0.2, 0.8, 1, HOOK + 1.2, 48), W([BC[0] - 8, BC[1] + 6], 22, 1.1, 1.2, 2, HOOK + 2.4, 40), W([BC[0] - 14, BC[1] - 10], 40, 2.2, 1.0, 2, T1, 46)]},
    {'from': T1, 'to': T2, 'hour': 11, 'keys': [W([15, 40], 950, 0.0, 0.6, 0, T1), W([15, 40], 620, 1.0, 0.9, 0, T2)]},
    {'from': T2, 'to': T3, 'hour': 12, 'keys': [W([0, 0], 520, -0.8, 0.5, 0, T2), W([0, 0], 380, 0.6, 0.85, 0, T3)]},
    {'from': T3, 'to': T4, 'hour': 13, 'keys': [W(SHORE, 180, AZ + 2.6, 0.6, 0, T3), W(SHORE, 120, AZ + 2.2, 0.75, 0, T4)]},
    # 小舟づくり：絃叶さん → 組み上がる舟のまわりを高速で回る
    {'from': T4, 'to': T5, 'hour': 14.0, 'shake': [[T4 + 4.6, T4 + 5.1, 0.8]], 'keys': [
        W(shore(0, 1, 7.0), 12, AZ + 3.0, 1.2, 2, T4, 42), W(SHORE, 34, AZ + 2.4, 0.9, 3, T4 + 2.0, 46), W(SHORE, 30, AZ + 0.9, 0.9, 3, T4 + 4.0, 46), W(SHORE, 40, AZ + 3.4, 1.0, 3, T5, 46)]},
    # 出航：へさきの ryu さん → 後ろから舟を追いかける
    {'from': T5, 'to': T6, 'hour': 14.6, 'keys': [
        W([SHORE[0] + U[0] * 6, SHORE[1] + U[1] * 6], 22, AZ + 2.5, 1.12, 3, T5, 44), W(SHORE, 22, AZ + 1.4, 1.1, 3, L0, 44),
        W(bp(L0 + 2.0), 30, BK + 0.5, 1.22, 4, L0 + 2.0, 46), W(bp(T6), 46, BK + 0.15, 1.3, 5, T6, 46)]},
    # A の丸太 → C の火
    {'from': T6, 'to': CM, 'hour': 15.0, 'keys': [W(LOGS, 22, -0.7, 1.05, 2, T6, 42), W(LOGS, 16, 0.3, 1.15, 2, CM, 40)]},
    {'from': CM, 'to': T7, 'hour': 15.3, 'keys': [W([LIGHT[0] + 9, LIGHT[1] - 5], 30, AZ + 2.4, 1.12, 3, CM, 44), W([LIGHT[0] + 30, LIGHT[1] - 25], 70, AZ + 3.1, 1.3, 8, T7, 46)]},
    # 航海：舟の後ろ低くから → 上へ。島影がどんどん大きく
    {'from': T7, 'to': T8, 'hour': 15.6, 'shake': [[T7 + 0.2, T7 + 0.9, 0.7]], 'keys': [
        W(bp(T7), 22, BK + 0.25, 1.38, 3, T7, 50), W(bp(T7 + 2.0), 30, BK - 0.2, 1.4, 6, T7 + 2.0, 48),
        W(bp(T7 + 4.0), 60, BK, 1.42, 18, T7 + 4.0, 44), W(bp(T8), 80, BK + 0.1, 1.32, 14, T8, 46)]},
    # 上陸 → 足あとに寄る
    {'from': T8, 'to': T9, 'hour': 15.8, 'keys': [
        W([LAND[0], LAND[1]], 26, AZ + 3.14 - 0.4, 1.15, 2.5, T8, 46), W([LAND[0] + side[0] * 12, LAND[1] + side[1] * 12], 18, AZ + 3.14 + 0.5, 1.0, 2.0, T8 + 2.6, 42),
        W([LAND[0] + side[0] * 20, LAND[1] + side[1] * 20], 14, AZ + 3.14 + 0.9, 0.95, 1.6, T8 + 4.4, 40), W([LAND[0] + side[0] * 26, LAND[1] + side[1] * 26], 24, AZ + 3.14 + 1.0, 1.2, 3, T9, 44)]},
    # 次の問い：遺跡の石の顔 → 火山 → 島全体（いまの島より大きい）
    {'from': T9, 'to': T10, 'hour': 16.4, 'keys': [W(RUINS, 70, AZ + 0.6, 1.15, 14, T9, 46), W(VOLC, 160, AZ - 0.3, 1.1, 30, T9 + 2.2, 46), W(FARC, 820, AZ + 0.2, 0.95, 0, T10, 46)]},
    # 締め：島じゅうのくらしを、ゆっくり回る
    {'from': T10, 'to': DUR, 'hour': 16.8, 'keys': [W([0, 30], 120, 0.3, 0.85, 0, T10, 46), W([10, 30], 260, 0.9, 0.7, 0, DUR, 46)]},
]

def star(i, a, b, text):
    return {'who': i, 'from': a, 'to': b, 'bubble': text} if inr(i) else None
stars = [x for x in [
    star(ITOKA, T4 + 0.3, T4 + 2.3, '小舟の方が早く行けるだろうし'),
    star(RYU, T5 + 0.3, T5 + 2.4, '新しい洞窟とかがあるかも？'),
] if x]
ROWS = [{'key': k, 'label': OPTS0[k], 'count': TALLY[k]} for k in OPTS0]
GOALS = [{'at': 600, 'label': '畑が一晩で実る'}, {'at': 750, 'label': '灯台が建つ'}, {'at': 1000, 'label': 'もこもこのひつじが流れ着く'},
         {'at': 1500, 'label': '空から、何かがやってくる'}, {'at': 2000, 'label': '夜の海に、何かが光る'}, {'at': 2500, 'label': '浜に、大きな何かが…'}, {'at': 3000, 'label': '島の運命が、変わる'}]
LB = {'total': LIKES, 'max': 3000, 'goals': [g for g in GOALS if 1500 <= g['at'] <= 2500]}
OPTS = {'A': '浜に、野営地をつくる', 'B': '足あとを、たどる', 'C': 'いったん戻って、みんなに知らせる', 'D': '自由に提案'}
crew_names = [name_of(i) for i in riders]
overlay = {
    'banner': 'コメントで動く無人島　14日目',
    'bannerOff': [[0, T2], [T3, T4], [T8, DUR]],
    'commenters': commenters,
    'names': {**{i: name_of(i) for i in people}, **{i: name_of(i) for i in riders + A_VOTERS + C_VOTERS + [ITOKA]}},
    'titles': [{'text': '14日目', 'from': HOOK + 0.1, 'to': HOOK + 1.9}],
    'tagAll': [[HOOK + 1.9, T1, 0.015]],
    'tagOnly': [{'from': L0 - 0.4, 'to': T6, 'who': riders, 'size': 26},
                {'from': T6 + 0.2, 'to': CM, 'who': A_VOTERS, 'below': True, 'size': 30},
                {'from': CM + 0.2, 'to': T7, 'who': C_VOTERS, 'below': True, 'size': 30},
                {'from': T8 + 0.3, 'to': T8 + 2.4, 'who': riders, 'size': 26}],
    'stars': stars,
    'tally': {'from': T3, 'to': T4, 'title': '昨日の質問　海の向こうに、島影。どうする？', 'grow': [T3 + 0.2, T3 + 1.2], 'winner': 'B', 'winnerAt': T3 + 1.5, 'rows': ROWS},
    'likebars': [{**LB, 'from': T2, 'to': T3, 'from0': max(0, LIKES - 66), 'y': 640}],
    'images': [
        {'file': 'profile.png', 'from': T1, 'to': T2, 'w': 900, 'y': 600, 'tap': [0.24, 0.905], 'tapLabel': 'フォロー＆いいねで…'},
        {'file': 'profile.png', 'from': T10 + 2.4, 'to': DUR, 'w': 760, 'y': 1000, 'tap': [0.37, 0.78], 'tapLabel': 'ここから'},
    ],
    'captions': [
        {'text': 'ここは、フォロワーだけが', 'from': 0.05, 'to': HOOK, 'y': 330, 'size': 66},
        {'text': '住む無人島', 'from': 0.05, 'to': HOOK, 'y': 430, 'size': 86, 'color': [255, 214, 74]},
        {'text': f'今日は、{n_arrive}人が流れ着いた', 'from': HOOK + 0.2, 'to': T1, 'y': 1290, 'size': 66, 'color': [255, 214, 74]},
        {'text': f'島民 {n_all}人', 'from': HOOK + 1.9, 'to': T1, 'y': 1390, 'size': 50},
        {'text': 'あなたも、次の動画で流れ着きます', 'from': T1 + 0.1, 'to': T2, 'y': 1400, 'size': 50, 'color': [255, 214, 74]},
        {'text': f'あと{1500 - LIKES}で…', 'from': T2 + 0.6, 'to': T3, 'y': 1000, 'size': 58, 'color': [255, 214, 74]},
        {'text': '空から、何かがやってくる', 'from': T2 + 1.2, 'to': T3, 'y': 1090, 'size': 52},
        {'text': '探検隊の小舟を、つくる！', 'from': T4 + 2.4, 'to': T4 + 4.9, 'y': 330, 'size': 60, 'color': [255, 214, 74]},
        {'text': '小舟が、できた！', 'from': T4 + 4.9, 'to': T5, 'y': 330, 'size': 76, 'color': [255, 214, 74]},
        {'text': 'Bの探検隊', 'from': T5 + 2.4, 'to': L0 + 1.6, 'y': 330, 'size': 60},
        {'text': '出航！', 'from': L0 + 1.0, 'to': T6, 'y': 330, 'size': 110, 'color': [255, 214, 74]},
        {'text': 'Aの4人は、大きな舟の丸太を集めはじめた', 'from': T6 + 0.1, 'to': CM, 'y': 330, 'size': 44},
        {'text': 'Cの2人は、灯台の下から火をふって見送る', 'from': CM + 0.1, 'to': T7, 'y': 330, 'size': 44},
        {'text': '島影が、どんどん大きく…', 'from': T7 + 0.2, 'to': T7 + 3.6, 'y': 330, 'size': 58},
        {'text': 'いまの島より、大きい！？', 'from': T7 + 3.6, 'to': T8, 'y': 330, 'size': 70, 'color': [255, 214, 74]},
        {'text': '上陸！', 'from': T8 + 0.2, 'to': T8 + 2.4, 'y': 330, 'size': 110, 'color': [255, 214, 74]},
        {'text': '…足あと？', 'from': T8 + 2.6, 'to': T8 + 4.0, 'y': 330, 'size': 80},
        {'text': '自分たちのじゃない…！', 'from': T8 + 4.0, 'to': T9, 'y': 330, 'size': 76, 'color': [255, 214, 74]},
        {'text': '次の質問', 'from': T9 + 0.1, 'to': T10, 'y': 300, 'size': 64, 'color': [255, 214, 74]},
        {'text': '向こうの島で、まず何をする？', 'from': T9 + 0.2, 'to': T10, 'y': 440, 'size': 58},
        {'text': f'A {OPTS["A"]}', 'from': T9 + 0.8, 'to': T10, 'y': 620, 'size': 46},
        {'text': f'B {OPTS["B"]}', 'from': T9 + 1.3, 'to': T10, 'y': 720, 'size': 46},
        {'text': f'C {OPTS["C"]}', 'from': T9 + 1.8, 'to': T10, 'y': 820, 'size': 46},
        {'text': f'D {OPTS["D"]}', 'from': T9 + 2.3, 'to': T10, 'y': 920, 'size': 46},
        {'text': 'A・B・C・Dでコメントしてね', 'from': T9 + 3.0, 'to': T10, 'y': 1100, 'size': 50, 'color': [255, 214, 74]},
        {'text': 'いいと思ったコメントには♥を', 'from': T9 + 3.8, 'to': T10, 'y': 1200, 'size': 44},
        {'text': 'あなたの島民は、', 'from': T10 + 0.1, 'to': DUR, 'y': 330, 'size': 66},
        {'text': 'いま、何をしてる？', 'from': T10 + 0.1, 'to': DUR, 'y': 430, 'size': 76, 'color': [255, 214, 74]},
        {'text': '島をひらいて、自分の名前で検索！', 'from': T10 + 1.0, 'to': DUR, 'y': 560, 'size': 52, 'color': [255, 214, 74]},
        {'text': '探検隊のみんなは、向こうの島にいます', 'from': T10 + 1.6, 'to': DUR, 'y': 650, 'size': 40},
    ],
    'smallTagsMax': 5,
}
narr = [
    {'at': 0.1, 'until': HOOK, 'text': 'ここは、フォロワーだけが住む無人島。'},
    {'at': HOOK + 0.2, 'until': T1, 'text': f'今日は、{n_arrive}人が流れ着いた。'},
    {'at': T1 + 0.1, 'until': T2, 'text': 'フォローといいねで、あなたも。'},
    {'at': T2 + 0.1, 'until': T3, 'text': f'島のいいね、あと{1500 - LIKES}で、空から、何かがやってくる。'},
    {'at': T3 + 0.1, 'until': T4, 'text': '昨日の一番人気は、小舟で探検隊！'},
    {'at': T4 + 0.1, 'until': T5, 'text': '小舟の方が早い。みんなで一気に組み上げる！'},
    {'at': T5 + 0.1, 'until': T6, 'text': 'ビーの探検隊、出航！'},
    {'at': T6 + 0.1, 'until': T7, 'text': '島では、大きな舟の丸太集めと、火をふって見送り。'},
    {'at': T7 + 0.1, 'until': T8, 'text': '島影が、どんどん大きくなる。いまの島より、大きい！？'},
    {'at': T8 + 0.1, 'until': T8 + 2.4, 'text': '上陸！'},
    {'at': T8 + 2.6, 'until': T9, 'text': '…足あと？自分たちのじゃない。'},
    {'at': T9 + 0.2, 'until': T10, 'text': '向こうの島で、まず何をする？エー、ビー、シー、ディーでコメントしてね。'},
    {'at': T10 + 0.1, 'until': DUR, 'text': 'あなたの島民は、いま何してる？島で、名前を検索してみてね。'},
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
    {'id': 'shops-1', 'type': 'shops', 'name': '商店街', 'x': 2.0, 'z': 20.0, 'rot': 0, 'builtDay': 13},
]
cast = list(dict.fromkeys(life + arrivals[:len(spots)] + riders + A_VOTERS + C_VOTERS + ([ITOKA] if inr(ITOKA) else [])))
story = {
    'title': '14日目', 'roster': ROSTER_REL, 'day': DAY, 'fps': 24, 'duration': DUR, 'hour': 10,
    'baseTime': '2026-11-30T09:00:00+09:00', 'base': {'name': '中央の広場', 'x': 0, 'z': 5, 'decidedDay': 2},
    'forestRoad': {'points': [[-74, -22], [-128, -34]], 'need': 300, 'startDay': 4, 'label': '光の場所', 'open': True},
    'toolAge': 'stone', 'clearings': [{'x0': -132, 'x1': -86, 'z0': -62, 'z1': 22, 'day': 6}, {'x0': 29, 'x1': 67, 'z0': -28, 'z1': 8, 'day': 11}, {'x0': -20, 'x1': 32, 'z0': 54, 'z1': 72, 'day': 13}],
    'buildings': EXIST,
    'cast': cast,
    'groups': groups, 'acts': acts, 'props': props, 'props3d': props3d, 'camera': camera,
    'overlay': overlay, 'override': {}, 'farCamp': False, 'cutaway': {'radius': 1.6},
    'audio': {'narration': narr, 'bgm': {'volume': 0.18}, 'speed': 1.15},
    'cover': {'at': T7 + 4.2, 'day': f'{DAY}日目', 'lines': ['海の向こうの島へ、', '出航！']},
}
json.dump(story, open(os.path.join(HERE, 'story', 'ep14.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

today = []
def td(i, spot, anim, text, tool=None):
    if inr(i): today.append({'id': i, 'spot': spot, 'anim': anim, 'text': text, **({'tool': tool} if tool else {})})
td(RYU, 'farShore', 'cheer', '探検隊の隊長。海の向こうの島の浜で、足あとの先をじっと見ている', 'scope')
for i in CREW: td(i, 'farShore', 'idle', '探検隊として、海の向こうの島に上陸した。浜で野営している')
td(ITOKA, 'beach', 'work', '小舟をつくった岸で、次の舟の準備をしている')
for i in A_VOTERS: td(i, 'beach', 'work', '大きな舟をつくるため、浜で丸太を集めている')
for i in C_VOTERS: td(i, 'beach', 'cheer', '灯台の下から、海の向こうの探検隊に火で合図を送っている', 'torch')
pwa = {'day': DAY, 'roster': ROSTER_REL, 'today': today, 'missing': {}}
json.dump(pwa, open(os.path.join(HERE, 'story', 'ep14_pwa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
state = {
    'day': DAY,
    'likes': {'total': LIKES, 'max': 3000, 'goals': GOALS},
    'buildings_add': [],
    'chronicle_add': {'day': DAY, 'title': '探検隊、海の向こうの島へ上陸',
                      'text': f'{n_arrive}人が流れ着き、島民は{n_all}人に。絃叶さんの「小舟の方が早い」で小舟をつくり、Bの探検隊が海の向こうの島へ上陸した。浜には、自分たちのものではない足あとがあった。',
                      'vote': {'question': '海の向こうに、島影。どうする？', 'adopted': OPTS0['B'], 'note': '　'.join(f'{k} {TALLY[k]}件' for k in OPTS0)}},
    'currentVote': {'id': 'vote-014-far', 'status': 'open', 'question': '向こうの島で、まず何をする？',
                    'description': 'A・B・C・D でコメントしてね。コメントが一番多い案を採用します（Dはいいねが多い案から）',
                    'options': [{'key': k, 'label': v} for k, v in OPTS.items()]},
}
json.dump(state, open(os.path.join(HERE, 'story', 'ep14_state.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'arrivals': n_arrive, 'all': n_all, 'likes': LIKES, 'crew': crew_names, 'A': A_VOTERS, 'C': C_VOTERS, 'cast': len(cast), 'roster': ROSTER_REL}, ensure_ascii=False))
