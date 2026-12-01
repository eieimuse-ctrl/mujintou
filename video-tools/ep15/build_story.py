#!/usr/bin/env python3
"""15日目の台本（約51秒）。カメラは激しく（標準）。
  python3 video-tools/ep15/build_story.py
入力：ep15/input/comments.json・ep15/input/islanders.json（無ければ 14日目の名簿＋今日の漂着の仮の人（名札なし）で映像だけ作る）
流れ
  冒頭：島全体で、みんなが暮らしている「ここはフォロワーだけが住む無人島」→「今日は◯人が流れ着いた」
  → リンク → いいねバー（あと22で「空から、何かがやってくる」）→ 投票 C 14票
  → 向こうの浜：コタつむりさん「まず、戻って皆に知らせよう！」・サクサクさん（A）が野営地を残す → 小舟で出発
  → はじまりの島：Ryuji さんが帆を見つける → みんなが浜へ走る → 探検隊、帰還（つきさん・はなちゃんさん）
  → あおすけさん（D）「前の島にないものを集めて持って帰ろう！」：おみやげ（光る石・桃色の花・黒い石・石の顔）
  → あやｻﾌﾞさん「集会みたいな所を作って…」：みんなの集会所が建つ → 話し合い（ryu さん・🐸ま🐸さん・ibu13さん）
  → 夕方、ゆりさん「トランシーバーみたいなのを作りたいね！」→ 向こうの島から…のろし！？
  → 次の問い → 締め：島の上を大きな影が横切る（あと22いいね）・自分の名前で検索
"""
import json, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE, 'story'), exist_ok=True)
C = json.load(open(os.environ.get('COMMENTS') or os.path.join(HERE, 'input', 'comments.json'), encoding='utf-8'))
DAY = 15
ARRIVE_N = 35  # 今日の漂着（12時の集計：漂流者35人）。名簿が届いたら、名簿の joinedDay=15 の人数を使う
INPUT_ROSTER = os.path.join(HERE, 'input', 'islanders.json')
ROSTER_PWA = os.path.relpath(INPUT_ROSTER, os.path.join(HERE, 'story'))  # PWA は必ず本物の名簿で（運用が置く）
if os.path.exists(os.environ.get('ROSTER') or INPUT_ROSTER):
    R = json.load(open(os.environ.get('ROSTER') or INPUT_ROSTER, encoding='utf-8'))
    PLACEHOLDER = []
else:
    # 名簿がまだ無いとき：14日目の名簿に、今日の漂着ぶんの「仮の人」を足す（映像の遠景だけ。名札は出さない。PWA には入れない）
    R = json.load(open(os.path.join(HERE, '..', 'ep14', 'story', 'roster_fallback.json'), encoding='utf-8'))
    cols = ['#d9503f', '#2fa39a', '#e0a13a', '#4a90d9', '#8e6cc8', '#5aa64a', '#e86aa0']
    PLACEHOLDER = [f'zz15arrive{k:02d}' for k in range(ARRIVE_N)]
    for k, i in enumerate(PLACEHOLDER):
        R['islanders'].append({'id': i, 'name': '', 'joinedDay': DAY, 'since': '2026-12-01', 'home': 'beach', 'job': ['探検家', '大工', '料理人', '漁師', '農家'][k % 5], 'color': cols[k % 7]})
VIDEO_ROSTER = os.path.join(HERE, 'story', 'roster_video.json')
json.dump(R, open(VIDEO_ROSTER, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
ROSTER_REL = os.path.relpath(VIDEO_ROSTER, os.path.join(HERE, 'story'))
ROSTER = {p['id']: p for p in R['islanders']}
inr = lambda i: bool(i) and i in ROSTER
LIKES = int(C['post'].get('likesTotal') or 0)
LEFT = 1500 - LIKES
rnd = random.Random(15)

OPTS0 = {'A': '浜に、野営地をつくる', 'B': '足あとを、たどる', 'C': 'いったん戻って、みんなに知らせる', 'D': '自由に提案'}
TALLY = {'A': 4, 'B': 1, 'C': 14, 'D': 2}  # tally.md（画面録画で全件補完・確定）
cm = [c for c in C['comments'] if c.get('userId') and c['userId'] != 'eiei_mus']
people = {c['userId']: c for c in sorted(cm, key=lambda c: c.get('at') or '')}
def name_of(i):
    n = (people.get(i, {}).get('name') or '').strip() or ROSTER.get(i, {}).get('name') or i
    ok = sum(1 for ch in n if ch.isascii() and ch.isalnum() or '぀' <= ch <= 'ヿ' or '一' <= ch <= '鿿')
    return n if ok >= max(1, len(n) // 2) else i
votes = {}
for c in sorted(cm, key=lambda c: c.get('at') or ''):
    if c.get('vote'): votes[c['userId']] = c['vote']
commenters = {i: v for i, v in votes.items() if inr(i)}

KOTA, SAKU, AYUMU, RYUJI, AOSUKE, AYA = 'kota_chumuri', 'moose.85881582', 'ayu.mu__8890', 'ryuji_111', 'aosuke_0308', '_a9yk_2sub'
TSUKI, HANA, RYU, GERO, IBU, YURI = 'tsuki5747', 'gamisan71', 'wolf.ryu.127', 'marumegane4', 'ibu131313', 'yuridazo68'
CREW = [i for i in [RYU, KOTA, SAKU, 'rino._.15', 'hukusimasan_vo_ba', 'onyankopunch', AOSUKE, TSUKI, AYUMU, '3o21_koki', HANA, 'akrfjmt417'] if inr(i)]
arrivals = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY]
n_arrive, n_all = len(arrivals), len(R['islanders'])
special = set(CREW) | {RYUJI, AYA, GERO, IBU, YURI}
older = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) < DAY and p['id'] not in special]
rnd.shuffle(older)

# ---- 場所（ワールド座標） ----
BC = [236.0, 124.0]
LIGHT = [256.0, 90.0]
SHORE = [286.0, 62.0]                  # はじまりの島の、小舟をつけた岸
U = [0.743, -0.669]                    # 海の向こうの島への向き
SIDE = [0.669, 0.743]                  # 岸に沿う向き
LAND = [1683.4, -1194.0]               # 向こうの島の浜（js/farisland.js の FAR_LANDING）
LAND_Y = 0.55
FAR_STOP = [round(LAND[0] - U[0] * 18, 1), round(LAND[1] - U[1] * 18, 1)]
SMOKE = [1890.0 - 0.42 * 420, -1380.0 - 0.2 * 420]  # のろし（js/actors.js）
HALL = [40.0, 56.0]                    # みんなの集会所（正面 +z）
TH = math.degrees(math.atan2(U[0], U[1]))
LIFE = json.load(open(os.path.join(HERE, '..', 'ep14', 'life_spots.json')))
SP = json.load(open(os.path.join(HERE, 'spots.json')))
TREAS = SP['treas'][:2]
BEACH = json.load(open(os.path.join(HERE, '..', 'ep7', 'beach_spots.json')))
spots = [list(b) for b in BEACH]
rnd.shuffle(spots)

groups = [{'name': 'south', 'type': 'line', 'spot': [0, 0], 'face': [0, 1], 'members': []}]
acts = [{'who': '*', 't': 0, 'anim': 'idle', 'face': 'front'}]
A = acts.append
HOOK, T1, T2, T3, T4 = 3.4, 6.4, 8.6, 11.2, 13.8
T5, T6, T7, T8 = 17.6, 22.2, 26.6, 29.6
T9, T10, T11, T12 = 33.2, 35.0, 39.4, 45.0
DUR = 51.0

# ---- 冒頭と締め：島じゅうで、みんなが暮らしている ----
PLACES = [('plaza', ['cheer', 'talk', 'idle']), ('stage', ['cheer', 'idle']), ('dorm', ['sit', 'idle']), ('ranch', ['work', 'idle']), ('cafe', ['eat', 'sit', 'talk']),
          ('shops', ['talk', 'idle', 'cheer']), ('field', ['work']), ('bear', ['idle', 'cheer']), ('hut', ['sit', 'work']), ('work', ['work']),
          ('light', ['idle', 'cheer']), ('cove', ['work', 'sit']), ('forest', ['work', 'idle'])]
life = older[:380]
for k, i in enumerate(life):
    place, anims = PLACES[k % len(PLACES)]
    pts = LIFE[place]
    x, z = pts[(k // len(PLACES)) % len(pts)]
    x += rnd.uniform(-0.8, 0.8); z += rnd.uniform(-0.8, 0.8)
    an = anims[k % len(anims)]
    walk = k % 4 == 0
    for t0, t1 in [(0, HOOK), (T12, DUR + 1)]:
        A({'who': i, 't': t0, 'at': [x, z], 'anim': an, 'face': {'at': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)]}, 'hide': False})
        if walk: A({'who': i, 't': t0 + 0.05, 'to': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)], 'dur': 4.0})
        if t1 < DUR: A({'who': i, 't': t1, 'hide': True})

# ---- 漂着（3.4〜6.4）：空から、浜いっぱいに ----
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
    A({'who': i, 't': T1, 'hide': True})
    A({'who': i, 't': 0, 'hide': True})

# ---- 向こうの浜（13.8〜17.6）：コタつむりさん、サクサクさん（野営地）→ 小舟で出発 ----
SEATS = [[x, z] for z in [4.2, 1.4, -1.4, -4.2] for x in [-1.45, 0.0, 1.45]]
BOARD = T4 + 2.8
def far_line(k, n, back=3.0):
    s = (k - (n - 1) / 2) * 2.4
    return [round(LAND[0] + U[0] * back + SIDE[0] * s, 1), round(LAND[1] + U[1] * back + SIDE[1] * s, 1)]
for k, i in enumerate(CREW):
    x, z = far_line(k, len(CREW))
    A({'who': i, 't': T4, 'at': {'xz': [x, z], 'up': LAND_Y}, 'anim': 'cheer' if i == KOTA else 'idle', 'face': {'at': [x - U[0] * 30, z - U[1] * 30]}, 'hide': False})
    if i == SAKU: A({'who': i, 't': T4 + 1.8, 'anim': 'work', 'face': {'at': [x + U[0] * 20 + SIDE[0] * 20, z + U[1] * 20 + SIDE[1] * 20]}})
    A({'who': i, 't': BOARD, 'boat': True, 'seat': [0.0, 7.6] if i == RYU else SEATS[(k - 1) % len(SEATS)], 'anim': 'cheer' if k % 3 == 0 else 'idle'})
    A({'who': i, 't': T5, 'hide': True})
# 帰り道（はじまりの島へ）：沖から岸へ
HOME_FROM = [round(SHORE[0] + U[0] * 230, 1), round(SHORE[1] + U[1] * 230, 1)]
LANDED = T5 + 2.4
boat_path = [[0, *FAR_STOP], [BOARD + 0.4, *FAR_STOP], [T5, round(FAR_STOP[0] - U[0] * 60, 1), round(FAR_STOP[1] - U[1] * 60, 1)],
             [T5 + 0.01, *HOME_FROM], [LANDED, *SHORE], [DUR, *SHORE]]
HANA_AT = None
# 岸に着いたら、飛びおりる
for k, i in enumerate(CREW):
    s = (k - (len(CREW) - 1) / 2) * 2.2
    x = SHORE[0] - U[0] * 7 + SIDE[0] * s
    z = SHORE[1] - U[1] * 7 + SIDE[1] * s
    A({'who': i, 't': T5, 'boat': True, 'seat': [0.0, 7.6] if i == RYU else SEATS[(k - 1) % len(SEATS)], 'anim': 'cheer', 'hide': False})
    A({'who': i, 't': LANDED, 'boat': False, 'at': [round(x, 1), round(z, 1)], 'anim': 'cheer', 'face': {'at': [x - U[0] * 20, z - U[1] * 20]}})
    if i == HANA: HANA_AT = [round(x, 1), round(z, 1)]
    A({'who': i, 't': T6, 'hide': True})

# ---- はじまりの島：Ryuji さんが帆を見つけ、みんなが浜へ走る（17.6〜22.2） ----
LOOK = [round(SHORE[0] - U[0] * 5 - SIDE[0] * 15, 1), round(SHORE[1] - U[1] * 5 - SIDE[1] * 15, 1)]  # Ryuji さんが立つ岸（みんなより前）
crowd = older[380:460]
WAIT = SP['wait']; SHORE_PTS = SP['shore']
for k, i in enumerate(crowd):
    x0, z0 = WAIT[k % len(WAIT)]
    x1, z1 = SHORE_PTS[k % len(SHORE_PTS)]
    x1 -= U[0] * 3; z1 -= U[1] * 3
    A({'who': i, 't': T5, 'at': [x0, z0], 'anim': 'idle', 'face': {'at': [x0 + U[0] * 30, z0 + U[1] * 30]}, 'hide': False})
    A({'who': i, 't': T5 + 1.0 + (k % 7) * 0.08, 'to': [round(x1 - U[0] * (k % 3) * 2.4, 1), round(z1 - U[1] * (k % 3) * 2.4, 1)], 'dur': 1.4, 'run': True})
    A({'who': i, 't': T5 + 2.6, 'anim': 'cheer', 'face': {'at': SHORE}})
    A({'who': i, 't': T6, 'at': [round(TREAS[0] - U[0] * (7.5 + (k % 4) * 2.2) + SIDE[0] * ((k % 11) - 5) * 2.2, 1), round(TREAS[1] - U[1] * (7.5 + (k % 4) * 2.2) + SIDE[1] * ((k % 11) - 5) * 2.2, 1)], 'anim': 'idle', 'face': {'at': TREAS}})
    A({'who': i, 't': T6 + 2.6, 'anim': 'shock' if k % 3 == 0 else 'cheer'})
    A({'who': i, 't': T7, 'hide': True})
if inr(RYUJI):
    A({'who': RYUJI, 't': T5, 'at': LOOK, 'anim': 'idle', 'face': {'at': [LOOK[0] + U[0] * 40, LOOK[1] + U[1] * 40]}, 'hide': False})
    A({'who': RYUJI, 't': T5 + 0.4, 'anim': 'cheer'})
    A({'who': RYUJI, 't': T5 + 1.6, 'hide': True})

# ---- おみやげ（22.2〜26.6）：あおすけさん、台にならべる ----
for k, i in enumerate(CREW):
    s = (k - (len(CREW) - 1) / 2) * 1.9
    x = TREAS[0] - U[0] * (3.0 + (k % 2) * 1.6) + SIDE[0] * s
    z = TREAS[1] - U[1] * (3.0 + (k % 2) * 1.6) + SIDE[1] * s
    A({'who': i, 't': T6, 'at': [round(x, 1), round(z, 1)], 'anim': 'cheer' if i == AOSUKE else 'idle', 'face': {'at': [x + U[0] * 20, z + U[1] * 20]}, 'hide': False})
    A({'who': i, 't': T7, 'hide': True})

# ---- 集会所（26.6〜33.2）：あやｻﾌﾞさん → 建つ → 話し合い ----
hall_people = older[460:520]
rows = [HALL[1] - 1.6, HALL[1] + 1.0, HALL[1] + 3.6]
for k, i in enumerate(hall_people):
    if k < 27:
        x = HALL[0] - 5.2 + (k % 9) * 1.3
        z = rows[(k // 9) % 3]
        an = 'sit'
    else:
        x = HALL[0] - 9 + ((k - 27) % 11) * 1.8
        z = HALL[1] + 9 + ((k - 27) // 11) * 2.2
        an = 'idle'
    A({'who': i, 't': T7, 'at': [round(x + 14, 1), round(z + 12, 1)], 'anim': 'walk', 'face': {'at': HALL}, 'hide': False})
    A({'who': i, 't': T7 + 0.2, 'to': [round(x, 1), round(z, 1)], 'dur': 2.6, 'run': k % 2 == 0})
    A({'who': i, 't': T7 + 3.0, 'anim': an, 'face': {'at': [HALL[0], HALL[1] - 6]}})
    A({'who': i, 't': T8 + 0.6 + (k % 5) * 0.4, 'anim': 'cheer' if k % 4 == 0 else an})
    A({'who': i, 't': T10, 'hide': True})
if inr(AYA):
    A({'who': AYA, 't': T7, 'at': [HALL[0] - 4, HALL[1] + 10], 'anim': 'cheer', 'face': 'front', 'hide': False})
    A({'who': AYA, 't': T7 + 1.6, 'to': [HALL[0] - 3, HALL[1] + 6.5], 'dur': 1.2})
    A({'who': AYA, 't': T10, 'hide': True})
PODIUM = [HALL[0], HALL[1] - 3.4]
for k, i in enumerate([RYU, GERO, IBU]):
    if not inr(i): continue
    if i == RYU: A({'who': i, 't': T8, 'at': PODIUM, 'anim': 'cheer', 'face': {'at': [HALL[0], HALL[1] + 10]}, 'hide': False})
    else: A({'who': i, 't': T8, 'at': [HALL[0] - 4 + k * 5, HALL[1] + 4.8], 'anim': 'idle', 'face': {'at': PODIUM}, 'hide': False})
    A({'who': i, 't': T8 + 1.2 * k + 0.2, 'anim': 'cheer'})
    A({'who': i, 't': T10, 'hide': True})
# 夕方：ゆりさんが集会所の前から、海の向こうを見る
DUSK = [HALL[0] + 3, HALL[1] + 11]
if inr(YURI):
    A({'who': YURI, 't': T9, 'at': DUSK, 'anim': 'cheer', 'face': 'front', 'hide': False})
    A({'who': YURI, 't': T9 + 1.3, 'anim': 'idle', 'face': {'at': [DUSK[0] + U[0] * 40, DUSK[1] + U[1] * 40]}})
    A({'who': YURI, 't': T10 + 2.4, 'anim': 'shock', 'face': {'at': [DUSK[0] + U[0] * 40, DUSK[1] + U[1] * 40]}})
    A({'who': YURI, 't': T11, 'hide': True})

# ---- 小道具 ----
props = [{'type': 'zzz', 'from': {'rel': i, 'up': 1.6}, 't0': HOOK, 't1': HOOK + 0.01, 't2': HOOK + 1.9, 'size': 0.9, 'phase': k * 0.3} for k, i in enumerate(arrivals[1:20:4])]
props += [{'type': 'heart', 'from': {'rel': i, 'up': 3.6}, 't0': LANDED + 0.2, 't1': LANDED + 0.21, 't2': T6, 'size': 1.0, 'phase': k * 0.4} for k, i in enumerate(CREW[::3])]
for k in range(6):
    props.append({'type': 'gold', 'from': {'xz': [HALL[0] - 8 + k * 3, HALL[1] + 12], 'up': 2.0}, 'to': [HALL[0] - 6 + k * 2.4, HALL[1]], 't0': T7 + 1.0 + k * 0.12, 't1': T7 + 2.2 + k * 0.12, 't2': T7 + 2.2 + k * 0.12, 'arc': 5, 'size': 0.6})
props3d = [
    {'type': 'boat', 'at': FAR_STOP, 'path': boat_path, 'y': 0.3, 'show': T4, 'hide': DUR + 1},
    {'type': 'build', 'kind': 'treasures', 'at': TREAS, 'rot': TH, 't0': T6 + 1.0, 't1': T6 + 2.6, 'show': T6 + 0.9, 'hide': T7},
    {'type': 'build', 'kind': 'hall', 'at': HALL, 'rot': 0, 't0': T7 + 1.2, 't1': T7 + 2.9, 'show': T7 + 1.1},
    {'type': 'shadow', 'at': [-210, 170], 'path': [[0, -210, 170], [T12 + 0.4, -210, 170], [T12 + 3.8, 210, -150], [DUR, 210, -150]], 'w': 64, 'd': 44, 'wing': True, 'y': 14, 'opacity': 0.5, 'color': '#120f24', 'show': T12 + 0.4, 'hide': T12 + 3.8},
]

# ---- カメラ ----
W = lambda look, dist, az, pol, up, t, fov=42: {'t': t, 'look': look, 'dist': dist, 'az': az, 'pol': pol, 'up': up, 'frame': 'south', 'fov': fov}
AZ = math.atan2(-U[0], -U[1])          # 島がわから、海の向こうを見る向き（カメラは島がわ）
SEA = AZ + math.pi                      # 海がわから、島を見る向き
def bp(t):
    P = boat_path; k = 0
    while k < len(P) - 2 and t > P[k + 1][0]: k += 1
    (ta, xa, za), (tb, xb, zb) = P[k], P[k + 1]
    u = max(0, min(1, (t - ta) / max(0.01, tb - ta)))
    return [xa + (xb - xa) * u, za + (zb - za) * u]
dsm = [SMOKE[0] - DUSK[0], SMOKE[1] - DUSK[1]]
AZS = math.atan2(-dsm[0], -dsm[1])     # 集会所がわから、のろしを見る向き
camera = [
    {'from': 0, 'to': HOOK, 'hour': 10.5, 'keys': [W([0, 22], 38, -0.9, 1.05, 2, 0, 50), W([10, 50], 90, 0.0, 0.9, 2, 1.3, 48), W([0, 30], 260, 0.7, 0.7, 0, 2.5, 46), W([20, 30], 520, 1.1, 0.62, 0, HOOK, 46)]},
    # 今日の漂着：浜いっぱいを空から（引きの画。名札は出さない）
    {'from': HOOK, 'to': T1, 'hour': 7.4, 'shake': [[HOOK + 1.0, HOOK + 1.5, 1.2]], 'keys': [W(BC, 260, -1.2, 0.3, 0, HOOK, 50), W([BC[0] - 4, BC[1]], 120, 0.1, 0.62, 1, HOOK + 1.5, 48), W([BC[0] - 8, BC[1] + 4], 90, 0.9, 0.78, 1, T1, 46)]},
    {'from': T1, 'to': T2, 'hour': 11, 'keys': [W([15, 40], 950, 0.0, 0.6, 0, T1), W([15, 40], 620, 1.0, 0.9, 0, T2)]},
    {'from': T2, 'to': T3, 'hour': 12, 'keys': [W([0, 0], 520, -0.8, 0.5, 0, T2), W([0, 0], 380, 0.6, 0.85, 0, T3)]},
    {'from': T3, 'to': T4, 'hour': 12.5, 'keys': [W(HALL, 200, 0.4, 0.62, 0, T3), W(HALL, 150, -0.2, 0.75, 0, T4)]},
    # 向こうの浜：朝。コタつむりさんに寄る → 小舟へ
    {'from': T4, 'to': T5, 'hour': 7.0, 'keys': [
        W(far_line(CREW.index(KOTA) if KOTA in CREW else 0, len(CREW)), 17, SEA + 0.2, 1.17, 2.0, T4, 42), W(far_line(2, len(CREW)), 24, SEA - 0.5, 1.12, 2.0, T4 + 1.9, 44),
        W(FAR_STOP, 30, SEA + 0.9, 1.15, 2, BOARD + 0.4, 46), W(bp(T5), 46, SEA + 0.4, 1.3, 4, T5, 46)]},
    # はじまりの島：灯台の下の Ryuji さん → 帆 → みんなが走る → 着く
    {'from': T5, 'to': T6, 'hour': 8.2, 'shake': [[LANDED - 0.1, LANDED + 0.4, 1.0]], 'keys': [
        W(LOOK, 12, SEA + 0.35, 1.2, 2.2, T5, 42), W(LOOK, 11, SEA + 0.2, 1.2, 2.2, T5 + 0.8, 42),
        W(bp(T5 + 1.3), 110, AZ, 1.48, 8, T5 + 1.3, 30),
        W([SHORE[0] - U[0] * 10, SHORE[1] - U[1] * 10], 40, AZ + 0.9, 1.2, 3, T5 + 2.1, 46), W([SHORE[0] - U[0] * 7, SHORE[1] - U[1] * 7], 26, SEA - 0.3, 1.18, 2, LANDED + 0.9, 44), W(HANA_AT, 15, AZ + 0.3, 0.98, 1.6, T6, 44)]},
    # おみやげ：台に寄って、ぐるっと
    {'from': T6, 'to': T7, 'hour': 9.5, 'keys': [W(TREAS, 22, SEA + 0.3, 1.16, 2.4, T6, 44), W(TREAS, 13, SEA - 0.2, 1.22, 1.8, T6 + 2.4, 40), W(TREAS, 16, SEA - 0.8, 1.15, 2.0, T7, 42)]},
    # 集会所：組み上がる → 中の話し合い
    {'from': T7, 'to': T8, 'hour': 13.0, 'shake': [[T7 + 2.8, T7 + 3.2, 0.8]], 'keys': [W([HALL[0] - 3, HALL[1] + 6.5], 12, 0.3, 1.2, 2, T7, 42), W(HALL, 44, -0.8, 0.95, 3, T7 + 1.6, 46), W(HALL, 40, 0.9, 0.95, 3, T8, 46)]},
    {'from': T8, 'to': T9, 'hour': 15.0, 'keys': [W(PODIUM, 13, math.pi - 0.55, 1.44, 1.6, T8, 46), W([HALL[0] - 1, HALL[1] + 3.6], 17, math.pi + 0.3, 1.42, 1.6, T8 + 1.3, 48), W([HALL[0] + 3, HALL[1] + 3.6], 17, math.pi - 0.25, 1.42, 1.6, T9, 48)]},
    # 夕方：ゆりさん → 向こうの島を望遠で → のろしへ寄る
    {'from': T9, 'to': T10, 'hour': 17.4, 'keys': [W(DUSK, 14, 0.2, 1.2, 2.0, T9, 42), W(DUSK, 16, AZ + 0.6, 1.25, 2.4, T10, 44)]},
    {'from': T10, 'to': T11, 'hour': 17.6, 'shake': [[T10 + 2.4, T10 + 3.0, 1.2]], 'keys': [
        W(SMOKE, 1900, AZS, 1.5, 60, T10, 12), W(SMOKE, 1500, AZS, 1.48, 60, T10 + 1.8, 12),
        W(SMOKE, 300, AZS + 0.2, 1.38, 70, T10 + 2.6, 40), W(SMOKE, 220, AZS - 0.15, 1.3, 70, T11, 44)]},
    # 次の問い：夕方の集会所
    {'from': T11, 'to': T12, 'hour': 17.9, 'keys': [W(HALL, 70, 0.6, 1.0, 4, T11, 46), W(HALL, 110, 0.2, 0.9, 4, T12, 46)]},
    # 締め：島の上を、大きな影が横切る
    {'from': T12, 'to': DUR, 'hour': 16.8, 'shake': [[T12 + 1.4, T12 + 2.6, 0.8]], 'keys': [W([0, 30], 420, 0.6, 0.7, 0, T12, 46), W([10, 20], 520, 0.9, 0.66, 0, T12 + 3.0, 46), W([10, 20], 560, 1.0, 0.66, 0, DUR, 46)]},
]

def star(i, a, b, text):
    return {'who': i, 'from': a, 'to': b, 'bubble': text} if inr(i) else None
stars = [x for x in [
    star(KOTA, T4 + 0.2, T4 + 1.9, 'まず、戻って皆に知らせよう！準備が足りないからまず、戻ろう！！！！'),
    star(SAKU, T4 + 1.9, BOARD + 0.1, '島を探索するためにとりあえず拠点が必要！'),
    star(TSUKI, LANDED + 0.1, LANDED + 1.2, 'みんなにこんなに大切なことを伝えないと！！！'),
    star(HANA, LANDED + 1.2, T6, 'はなちゃんて私ですか？'),
    star(AOSUKE, T6 + 0.2, T6 + 2.4, 'とりあえず前の島にないものを集めて持って帰ろう！'),
    star(AYA, T7 + 0.1, T7 + 1.6, '集会みたいな所を作ってそこでどうするか話し合う'),
    star(RYU, T8 + 0.1, T8 + 1.3, 'なにがあったか伝えて備えよう！'),
    star(GERO, T8 + 1.3, T8 + 2.4, '色んな人の意見募りたい'),
    star(IBU, T8 + 2.4, T9, '探検隊だけじゃ何が起こるかわからないから、みんなで行こう！'),
    star(YURI, T9 + 0.1, T10, '新しい島と今の島とやり取りできるようなトランシーバーみたいなのを作りたいね！'),
] if x]
ROWS = [{'key': k, 'label': OPTS0[k], 'count': TALLY[k]} for k in OPTS0]
GOALS = [{'at': 600, 'label': '畑が一晩で実る'}, {'at': 750, 'label': '灯台が建つ'}, {'at': 1000, 'label': 'もこもこのひつじが流れ着く'},
         {'at': 1500, 'label': '空から、何かがやってくる'}, {'at': 2000, 'label': '夜の海に、何かが光る'}, {'at': 2500, 'label': '浜に、大きな何かが…'}, {'at': 3000, 'label': '島の運命が、変わる'}]
LB = {'total': LIKES, 'max': 3000, 'goals': [g for g in GOALS if 1500 <= g['at'] <= 2500]}
OPTS = {'A': '大きな舟をつくって、みんなで向かう', 'B': 'のろしを上げて、返事をする', 'C': '無線をつくって、呼びかけてみる', 'D': '自由に提案'}
overlay = {
    'banner': 'コメントで動く無人島　15日目',
    'bannerOff': [[0, T2], [T3, T4], [T10, DUR]],
    'commenters': commenters,
    'names': {**{i: name_of(i) for i in people}, **{i: name_of(i) for i in CREW + [RYUJI, AYA, GERO, IBU, YURI] if inr(i)}},
    'noTag': PLACEHOLDER,
    'titles': [{'text': '15日目', 'from': HOOK + 0.1, 'to': HOOK + 1.8}],
    'tagOnly': [{'from': T5 + 2.6, 'to': LANDED, 'who': CREW, 'size': 26},
                {'from': T7 + 3.0, 'to': T8, 'who': hall_people[:12], 'size': 24}],
    'stars': stars,
    'tally': {'from': T3, 'to': T4, 'title': '昨日の質問　向こうの島で、まず何をする？', 'grow': [T3 + 0.2, T3 + 1.2], 'winner': 'C', 'winnerAt': T3 + 1.5, 'rows': ROWS},
    'likebars': [{**LB, 'from': T2, 'to': T3, 'from0': max(0, LIKES - 94), 'y': 640}],
    'images': [
        {'file': 'profile.png', 'from': T1, 'to': T2, 'w': 900, 'y': 600, 'tap': [0.24, 0.905], 'tapLabel': 'フォロー＆いいねで…'},
        {'file': 'profile.png', 'from': T12 + 3.8, 'to': DUR, 'w': 760, 'y': 1000, 'tap': [0.37, 0.78], 'tapLabel': 'ここから'},
    ],
    'captions': [
        {'text': 'ここは、フォロワーだけが', 'from': 0.05, 'to': HOOK, 'y': 330, 'size': 66},
        {'text': '住む無人島', 'from': 0.05, 'to': HOOK, 'y': 430, 'size': 86, 'color': [255, 214, 74]},
        {'text': f'今日は、{n_arrive}人が流れ着いた', 'from': HOOK + 0.2, 'to': T1, 'y': 1290, 'size': 66, 'color': [255, 214, 74]},
        {'text': f'島民 {n_all}人', 'from': HOOK + 1.8, 'to': T1, 'y': 1390, 'size': 50},
        {'text': 'あなたも、次の動画で流れ着きます', 'from': T1 + 0.1, 'to': T2, 'y': 1400, 'size': 50, 'color': [255, 214, 74]},
        {'text': f'あと{LEFT}で…！', 'from': T2 + 0.5, 'to': T3, 'y': 1000, 'size': 70, 'color': [255, 214, 74]},
        {'text': '空から、何かがやってくる', 'from': T2 + 1.1, 'to': T3, 'y': 1100, 'size': 52},
        {'text': '向こうの島の朝', 'from': T4 + 0.1, 'to': T4 + 1.9, 'y': 1300, 'size': 50},
        {'text': 'Aのサクサクさんは、次のために野営地を残す', 'from': T4 + 1.9, 'to': BOARD + 0.1, 'y': 330, 'size': 40},
        {'text': 'いったん、帰ろう！', 'from': BOARD + 0.1, 'to': T5, 'y': 330, 'size': 72, 'color': [255, 214, 74]},
        {'text': 'あの帆は…！', 'from': T5 + 0.2, 'to': T5 + 1.6, 'y': 330, 'size': 72},
        {'text': '探検隊が、帰ってきた！', 'from': T5 + 1.6, 'to': LANDED + 1.2, 'y': 330, 'size': 70, 'color': [255, 214, 74]},
        {'text': 'そう、あなたです！', 'from': LANDED + 1.5, 'to': T6, 'y': 1300, 'size': 54, 'color': [255, 214, 74]},
        {'text': '向こうの島の、おみやげ！', 'from': T6 + 2.4, 'to': T7, 'y': 330, 'size': 64, 'color': [255, 214, 74]},
        {'text': '光る石・桃色の花・黒い石・石の顔', 'from': T6 + 2.7, 'to': T7, 'y': 1300, 'size': 44},
        {'text': 'みんなの集会所が、できた！', 'from': T7 + 2.9, 'to': T8, 'y': 330, 'size': 64, 'color': [255, 214, 74]},
        {'text': '話し合い、はじまる', 'from': T8 + 0.1, 'to': T9, 'y': 1300, 'size': 54},
        {'text': 'その夕方', 'from': T9 + 0.1, 'to': T9 + 1.0, 'y': 330, 'size': 56},
        {'text': 'だれもいないはずの、向こうの島から…', 'from': T10 + 0.1, 'to': T10 + 2.5, 'y': 330, 'size': 46},
        {'text': 'のろし！？', 'from': T10 + 2.5, 'to': T11, 'y': 330, 'size': 120, 'color': [255, 214, 74]},
        {'text': '次の質問', 'from': T11 + 0.1, 'to': T12, 'y': 300, 'size': 64, 'color': [255, 214, 74]},
        {'text': '向こうの島から、のろし。', 'from': T11 + 0.2, 'to': T12, 'y': 420, 'size': 56},
        {'text': 'どうする？', 'from': T11 + 0.2, 'to': T12, 'y': 510, 'size': 70},
        {'text': f'A {OPTS["A"]}', 'from': T11 + 0.8, 'to': T12, 'y': 680, 'size': 44},
        {'text': f'B {OPTS["B"]}', 'from': T11 + 1.3, 'to': T12, 'y': 780, 'size': 44},
        {'text': f'C {OPTS["C"]}', 'from': T11 + 1.8, 'to': T12, 'y': 880, 'size': 44},
        {'text': f'D {OPTS["D"]}', 'from': T11 + 2.3, 'to': T12, 'y': 980, 'size': 44},
        {'text': '（Cは、ゆりさんのアイデア）', 'from': T11 + 2.0, 'to': T12, 'y': 1050, 'size': 32},
        {'text': 'A・B・C・Dでコメントしてね', 'from': T11 + 3.0, 'to': T12, 'y': 1180, 'size': 50, 'color': [255, 214, 74]},
        {'text': 'いいと思ったコメントには♥を', 'from': T11 + 3.8, 'to': T12, 'y': 1280, 'size': 44},
        {'text': '…いまの影は？', 'from': T12 + 1.6, 'to': T12 + 3.8, 'y': 330, 'size': 80, 'color': [255, 214, 74]},
        {'text': f'あと{LEFT}いいねで、空から…', 'from': T12 + 2.4, 'to': T12 + 3.8, 'y': 450, 'size': 52},
        {'text': 'あなたの島民は、いま何してる？', 'from': T12 + 3.8, 'to': DUR, 'y': 360, 'size': 58},
        {'text': '島をひらいて、自分の名前で検索！', 'from': T12 + 3.9, 'to': DUR, 'y': 460, 'size': 50, 'color': [255, 214, 74]},
    ],
    'smallTagsMax': 5,
}
narr = [
    {'at': 0.1, 'until': HOOK, 'text': 'ここは、フォロワーだけが住む無人島。'},
    {'at': HOOK + 0.2, 'until': T1, 'text': f'今日は、{n_arrive}人が流れ着いた。'},
    {'at': T1 + 0.1, 'until': T2, 'text': 'フォローといいねで、あなたも。'},
    {'at': T2 + 0.1, 'until': T3, 'text': f'島のいいね、あと{LEFT}！空から、何かがやってくる。'},
    {'at': T3 + 0.1, 'until': T4, 'text': '昨日の一番人気は、いったん戻って、みんなに知らせる！'},
    {'at': T4 + 0.1, 'until': T5, 'text': '準備が足りない。野営地を残して、いったん帰ろう！'},
    {'at': T5 + 0.1, 'until': T6, 'text': 'あの帆は…探検隊が、帰ってきた！'},
    {'at': T6 + 0.1, 'until': T7, 'text': '向こうの島から、前の島にないものを持って帰った。'},
    {'at': T7 + 0.1, 'until': T8, 'text': 'みんなで話し合う、集会所ができた！'},
    {'at': T8 + 0.1, 'until': T9, 'text': '伝えて、備えて、みんなで行こう。'},
    {'at': T9 + 0.1, 'until': T10, 'text': 'その夕方。'},
    {'at': T10 + 0.1, 'until': T11, 'text': 'だれもいないはずの、向こうの島から…のろし！？'},
    {'at': T11 + 0.2, 'until': T12, 'text': '向こうの島から、のろし。どうする？エー、ビー、シー、ディーでコメントしてね。'},
    {'at': T12 + 1.2, 'until': T12 + 3.8, 'text': f'いまの影は…？あと{LEFT}いいね。'},
    {'at': T12 + 3.9, 'until': DUR, 'text': 'あなたの島民は、いま何してる？島で、名前を検索してみてね。'},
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
cast = list(dict.fromkeys(life + arrivals[:len(spots)] + CREW + crowd + hall_people + [x for x in [RYUJI, AYA, GERO, IBU, YURI] if inr(x)]))
story = {
    'title': '15日目', 'roster': ROSTER_REL, 'day': DAY, 'fps': 24, 'duration': DUR, 'hour': 10,
    'baseTime': '2026-12-01T09:00:00+09:00', 'base': {'name': '中央の広場', 'x': 0, 'z': 5, 'decidedDay': 2},
    'forestRoad': {'points': [[-74, -22], [-128, -34]], 'need': 300, 'startDay': 4, 'label': '光の場所', 'open': True},
    'toolAge': 'stone', 'clearings': [{'x0': -132, 'x1': -86, 'z0': -62, 'z1': 22, 'day': 6}, {'x0': 29, 'x1': 67, 'z0': -28, 'z1': 8, 'day': 11}, {'x0': -20, 'x1': 32, 'z0': 54, 'z1': 72, 'day': 13}, {'x0': 28, 'x1': 52, 'z0': 46, 'z1': 70, 'day': 15}],
    'buildings': EXIST,
    'cast': cast,
    'groups': groups, 'acts': acts, 'props': props, 'props3d': props3d, 'camera': camera,
    'overlay': overlay, 'override': {}, 'cutaway': {'radius': 1.6}, 'farSmokeFrom': T10,
    'audio': {'narration': narr, 'bgm': {'volume': 0.18}, 'speed': 1.15},
    'cover': {'at': T10 + 3.2, 'day': f'{DAY}日目', 'lines': ['向こうの島から、', 'のろし！？']},
}
json.dump(story, open(os.path.join(HERE, 'story', 'ep15.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

today = []
def td(i, spot, anim, text, tool=None):
    if inr(i) and i not in PLACEHOLDER: today.append({'id': i, 'spot': spot, 'anim': anim, 'text': text, **({'tool': tool} if tool else {})})
td(RYU, 'hall', 'cheer', '集会所の台に立って、向こうの島で見たことをみんなに伝えている')
td(KOTA, 'hall', 'talk', '「まず戻ろう」と言った探検隊。集会所で、次の準備を考えている')
td(AOSUKE, 'hall', 'cheer', '向こうの島から持ち帰ったおみやげを、集会所の前に並べている')
td(SAKU, 'hall', 'talk', '向こうの浜に野営地を残してきた。集会所で、次の拠点の話をしている')
td(TSUKI, 'hall', 'talk', '向こうの島のことを、みんなに伝えてまわっている')
td(HANA, 'hall', 'cheer', '探検隊のはなちゃん。集会所で、向こうの島の話をしている')
for i in CREW:
    if i not in (RYU, KOTA, AOSUKE, SAKU, TSUKI, HANA): td(i, 'hall', 'talk', '探検から帰ってきて、集会所で向こうの島の話をしている')
td(AYA, 'hall', 'cheer', '自分の案でできた集会所で、話し合いを進めている')
td(GERO, 'hall', 'talk', '集会所で、いろんな人の意見を聞いている')
td(IBU, 'hall', 'talk', '「みんなで行こう」と、集会所で話している')
td(YURI, 'beach', 'idle', '灯台の下から、向こうの島ののろしを見つめている。無線を作りたい')
td(RYUJI, 'beach', 'work', '灯台の下で、望遠鏡で向こうの島の足あとの先をさがしている', 'scope')
pwa = {'day': DAY, 'roster': ROSTER_PWA, 'today': today, 'missing': {}}
json.dump(pwa, open(os.path.join(HERE, 'story', 'ep15_pwa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
state = {
    'day': DAY,
    'likes': {'total': LIKES, 'max': 3000, 'goals': GOALS},
    'buildings_add': [
        {'id': 'hall-1', 'type': 'hall', 'name': 'みんなの集会所', 'x': round(HALL[0] / 3, 2), 'z': round(HALL[1] / 3, 2), 'rot': 0, 'builtDay': DAY,
         'note': 'あやｻﾌﾞさんの「集会みたいな所を作って、そこでどうするか話し合う」でできた集会所。向こうの島から帰ってきた探検隊が、見たことをみんなに伝えた。'},
        {'id': 'treasures-1', 'type': 'treasures', 'name': '向こうの島のおみやげ', 'x': round(HALL[0] / 3, 2), 'z': round((HALL[1] + 12) / 3, 2), 'rot': 0, 'builtDay': DAY,
         'note': 'あおすけさんの「前の島にないものを集めて持って帰ろう！」。光る石・桃色の花の枝・黒い石・小さな石の顔。どれも、はじまりの島には無いもの。'},
        {'id': 'boat-1', 'type': 'boat', 'name': '探検隊の小舟', 'x': round((SHORE[0] - U[0] * 6) / 3, 2), 'z': round((SHORE[1] - U[1] * 6) / 3, 2), 'rot': round(TH), 'builtDay': DAY,
         'note': '絃叶さんの「小舟の方が早く行けるだろうし」でできた小舟。探検隊を乗せて、海の向こうの島から帰ってきた。'},
    ],
    'chronicle_add': {'day': DAY, 'title': '探検隊が帰り、集会所ができた。向こうの島から、のろし',
                      'text': f'{n_arrive}人が流れ着き、島民は{n_all}人に。探検隊は向こうの浜に野営地を残して帰ってきて、おみやげを持ち帰った。みんなで話し合う集会所ができた夕方、だれもいないはずの向こうの島から、のろしが上がった。',
                      'vote': {'question': '向こうの島で、まず何をする？', 'adopted': OPTS0['C'], 'note': '　'.join(f'{k} {TALLY[k]}件' for k in OPTS0)}},
    'currentVote': {'id': 'vote-015-smoke', 'status': 'open', 'question': '向こうの島から、のろし。どうする？',
                    'description': 'A・B・C・D でコメントしてね。コメントが一番多い案を採用します（Dはいいねが多い案から）',
                    'options': [{'key': k, 'label': v} for k, v in OPTS.items()]},
}
json.dump(state, open(os.path.join(HERE, 'story', 'ep15_state.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'arrivals': n_arrive, 'all': n_all, 'likes': LIKES, 'left': LEFT, 'crew': [name_of(i) for i in CREW], 'cast': len(cast), 'placeholder': len(PLACEHOLDER), 'stars': len(stars)}, ensure_ascii=False))
