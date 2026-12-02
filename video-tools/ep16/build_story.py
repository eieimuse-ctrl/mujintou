#!/usr/bin/env python3
"""16日目の台本（約44秒）。物語の原則（docs/OPERATIONS.md 5.7）に合わせて作る。
  python3 video-tools/ep16/build_story.py
入力：ep16/input/comments.json・ep16/input/islanders.json（無ければ 15日目の名簿＋今日の漂着の仮の人（名札なし）で映像だけ作る）
流れ（のろし・向こうの島 編の2段目「返事が来る」）
  冒頭（1フレーム目）：空から巨大な熱気球が降りてくる ＝ きのうの影の正体（いいね1500のご褒美）
  → 島全体「ここはフォロワーだけが住む無人島」→「今日は◯人が流れ着いた」→ リンク → 投票 A 14票
  → 造船所：大きな舟づくり、はじまる（A）。ざーふさん「熊も連れてこうや🐻」でクマが丸太を運ぶ。Rino さん・あゆむさん・Kaiko/kosuke さん
  → 大統領さん「大統領選しませんか？」・ちゅらさん（仲良し）
  → 熱気球で空へ（ぱんさん）→ 向こうの島が、はっきり見える → にゃーーﾝさん「住人とかが見つかるのだろうか」
  → 「おーい！」→ 向こうの島から、キラッ、キラッ…返事だ！ → 望遠鏡で見ると、野営地のそばに…人が、いる！
  → 次の質問 → 締め：謎は1つだけ「あの人は、だれ？」・自分の名前で検索
"""
import json, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE, 'story'), exist_ok=True)
C = json.load(open(os.environ.get('COMMENTS') or os.path.join(HERE, 'input', 'comments.json'), encoding='utf-8'))
DAY = 16
ARRIVE_N = 27  # 今日の漂着（tally.md：上陸待ち27人）。名簿が届いたら、名簿の joinedDay=16 の人数を使う
ALL_N = 1403 + ARRIVE_N  # tally.md：島民1,403人（16:19 の live 値）＋今日の漂着。名簿が届いたら名簿の人数
INPUT_ROSTER = os.path.join(HERE, 'input', 'islanders.json')
ROSTER_PWA = os.path.relpath(INPUT_ROSTER, os.path.join(HERE, 'story'))  # PWA は必ず本物の名簿で（運用が置く）
if os.path.exists(os.environ.get('ROSTER') or INPUT_ROSTER):
    R = json.load(open(os.environ.get('ROSTER') or INPUT_ROSTER, encoding='utf-8'))
    PLACEHOLDER = []
else:
    # 名簿がまだ無いとき：15日目の名簿（動画用）に、今日の漂着ぶんの「仮の人」を足す（映像の遠景だけ。名札は出さない。PWA には入れない）
    R = json.load(open(os.path.join(HERE, '..', 'ep15', 'story', 'roster_video.json'), encoding='utf-8'))
    cols = ['#d9503f', '#2fa39a', '#e0a13a', '#4a90d9', '#8e6cc8', '#5aa64a', '#e86aa0']
    PLACEHOLDER = [p['id'] for p in R['islanders'] if p['id'].startswith('zz15arrive')]
    new = [f'zz16arrive{k:02d}' for k in range(ARRIVE_N)]
    PLACEHOLDER += new
    for k, i in enumerate(new):
        R['islanders'].append({'id': i, 'name': '', 'joinedDay': DAY, 'since': '2026-12-02', 'home': 'beach', 'job': ['探検家', '大工', '料理人', '漁師', '農家'][k % 5], 'color': cols[k % 7]})
VIDEO_ROSTER = os.path.join(HERE, 'story', 'roster_video.json')
json.dump(R, open(VIDEO_ROSTER, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
ROSTER_REL = os.path.relpath(VIDEO_ROSTER, os.path.join(HERE, 'story'))
ROSTER = {p['id']: p for p in R['islanders']}
inr = lambda i: bool(i) and i in ROSTER
LIKES = int(C['post'].get('likesTotal') or 0)
rnd = random.Random(16)

OPTS0 = {'A': '大きな舟をつくって、みんなで向かう', 'B': 'のろしを上げて、返事をする', 'C': '無線をつくって、呼びかけてみる', 'D': '自由に提案'}
TALLY = {'A': 14, 'B': 3, 'C': 5, 'D': 2}  # tally.md（スクショで全36件に補完・確定）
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

ZAF, PRES, CHURA, NYA = 'guernica.0712', 'mujintoudaitouryou', 'goatl.oll', 'leop_ard5722'
RINO, AYUMU, KAIKO = 'rino._.15', 'ayu.mu__8890', 'pqew314kaiko'
PAN, YUYU, HARU, NIKI = 'pa_n1225', 'yuyuka14', 'harumakigohan3', 'vienna.niki.osaka'
RIDERS = [i for i in [NYA, PAN, YUYU, HARU] if inr(i)]
SHIPMEN = [i for i in [ZAF, RINO, AYUMU, KAIKO] if inr(i)]
arrivals = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY]
n_arrive = len(arrivals) if not PLACEHOLDER else ARRIVE_N
n_all = len(R['islanders']) if not PLACEHOLDER else ALL_N
special = set(RIDERS) | set(SHIPMEN) | {PRES, CHURA, NIKI}
older = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) < DAY and p['id'] not in special and p['id'] not in PLACEHOLDER]
rnd.shuffle(older)

# ---- 場所（ワールド座標） ----
BC = [236.0, 124.0]                    # 漂着の浜
U = [0.743, -0.669]                    # 海の向こうの島への向き
SIDE = [0.669, 0.743]                  # 岸に沿う向き
SHORE = [286.0, 62.0]
BAL = [-12.0, -6.0]                    # 熱気球をつなぐ広場の杭（地面の高さ 4）
BAL_Y = 4.0
SHIP = [round(SHORE[0] + U[0] * -11 + SIDE[0] * -10, 1), round(SHORE[1] + U[1] * -11 + SIDE[1] * -10, 1)]  # 造船所（へさきは海へ）
TH = math.degrees(math.atan2(U[0], U[1]))
LAND = [1683.4, -1194.0]               # 向こうの島の浜（FAR_LANDING）・野営地
FIG = [1686.6, -1200.9]                # 野営地のそばの人影（焚き火と赤いテントの間）
FAR = [1890.0, -1380.0]
LIFE = json.load(open(os.path.join(HERE, '..', 'ep14', 'life_spots.json')))
BEACH = json.load(open(os.path.join(HERE, '..', 'ep7', 'beach_spots.json')))
spots = [list(b) for b in BEACH]
rnd.shuffle(spots)

groups = [{'name': 'south', 'type': 'line', 'spot': [0, 0], 'face': [0, 1], 'members': []}]
acts = [{'who': '*', 't': 0, 'anim': 'idle', 'face': 'front'}]
A = acts.append
HOOK, T1, T2, T3 = 2.8, 5.4, 7.4, 9.6
T4, T5, T6, T7 = 15.6, 18.0, 22.0, 26.5
T8, T9, DUR = 31.0, 38.0, 44.0
OVER2 = 4.0  # 島全体 → 漂着の浜へ

# ---- 島じゅうで、みんなが暮らしている（冒頭〜漂着の前・締め） ----
PLACES = [('plaza', ['cheer', 'idle']), ('stage', ['cheer', 'idle']), ('dorm', ['sit', 'idle']), ('ranch', ['work', 'idle']), ('cafe', ['eat', 'sit', 'talk']),
          ('shops', ['talk', 'idle', 'cheer']), ('field', ['work']), ('bear', ['idle', 'cheer']), ('hut', ['sit', 'work']), ('work', ['work']),
          ('light', ['idle', 'cheer']), ('cove', ['work', 'sit']), ('forest', ['work', 'idle'])]
life = older[:380]
for k, i in enumerate(life):
    place, anims = PLACES[k % len(PLACES)]
    pts = LIFE[place]
    x, z = pts[(k // len(PLACES)) % len(pts)]
    x += rnd.uniform(-0.8, 0.8); z += rnd.uniform(-0.8, 0.8)
    if place == 'plaza' and math.hypot(x - BAL[0], z - BAL[1]) < 5: x += 6
    up = place in ('plaza', 'stage', 'cafe', 'shops', 'dorm')  # 広場のまわりは、空の熱気球を見上げる
    A({'who': i, 't': 0, 'at': [x, z], 'anim': 'cheer' if up and k % 2 else ('shock' if up else anims[k % len(anims)]), 'face': {'at': [BAL[0], BAL[1]]} if up else {'at': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)]}, 'hide': False})
    A({'who': i, 't': OVER2, 'hide': True})
    A({'who': i, 't': T9, 'at': [x, z], 'anim': anims[k % len(anims)], 'face': {'at': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)]}, 'hide': False})
    if k % 4 == 0: A({'who': i, 't': T9 + 0.05, 'to': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)], 'dur': 4.0})

# ---- 冒頭：広場で見上げる人たち（カメラと熱気球の間） ----
LOOKUP = older[520:612]
for k, i in enumerate(LOOKUP):
    x = -18 + (k % 23) * 1.6 + rnd.uniform(-0.4, 0.4)
    z = 2.5 + (k // 23) * 1.8 + rnd.uniform(-0.3, 0.3)
    A({'who': i, 't': 0, 'at': [round(x, 1), round(z, 1)], 'anim': 'cheer' if k % 3 else 'shock', 'face': {'at': [BAL[0] + 8, BAL[1] - 14]}, 'hide': False})
    A({'who': i, 't': OVER2, 'hide': True})

# ---- 漂着（4.0〜5.4）：浜いっぱいに ----
for k, i in enumerate(arrivals[:len(spots)]):
    x, z = spots[k]
    A({'who': i, 't': 0, 'hide': True})
    A({'who': i, 't': OVER2, 'at': [x, z], 'anim': 'sleep' if k % 3 else 'sit', 'face': 'front', 'hide': False})
    A({'who': i, 't': OVER2 + 0.5 + (k % 7) * 0.08, 'anim': 'cheer' if k % 2 else 'idle'})
    A({'who': i, 't': T1, 'hide': True})

# ---- 造船所（9.6〜15.6）：大きな舟づくり、はじまる。クマが丸太を運ぶ ----
SH = lambda a, s: [round(SHIP[0] + U[0] * a + SIDE[0] * s, 1), round(SHIP[1] + U[1] * a + SIDE[1] * s, 1)]
ship_people = older[380:420]
for k, i in enumerate(ship_people):
    side = 1 if k % 2 else -1
    a = -11 + (k // 2 % 10) * 2.4
    s = side * (8.8 + (k // 20) * 2.4)
    x, z = SH(a, s)
    A({'who': i, 't': T3, 'at': [x, z], 'anim': 'work' if k % 3 else 'cheer', 'face': {'at': SH(a, 0)}, 'hide': False})
    A({'who': i, 't': T3 + 3.0 + (k % 5) * 0.15, 'anim': 'cheer' if k % 4 == 0 else 'work'})
    A({'who': i, 't': T4, 'hide': True})
SHIP_POS = {ZAF: SH(-15.0, -4.5), RINO: SH(-2.0, 7.0), AYUMU: SH(10.5, 0.0), KAIKO: SH(9.0, -7.2)}
for i in SHIPMEN:
    x, z = SHIP_POS[i]
    A({'who': i, 't': T3, 'at': [x, z], 'anim': 'cheer' if i in (ZAF, AYUMU) else 'work', 'face': {'at': SH(0, 0)} if i != AYUMU else {'at': SH(40, 0)}, 'hide': False, **({'at': {'xz': [x, z], 'up': 2.2}} if i == AYUMU else {})})
    A({'who': i, 't': T4, 'hide': True})
BEAR_PATH = [[0, *SH(-30, -16)], [T3, *SH(-30, -16)], [T3 + 3.6, *SH(-12, -12)], [T3 + 4.4, *SH(-12, -12)], [T4, *SH(-4, -11)], [DUR, *SH(-4, -11)]]

# ---- 大統領選（15.6〜18.0）：熱気球の前で ----
if inr(PRES):
    A({'who': PRES, 't': T4, 'at': {'xz': [BAL[0] + 2.2, BAL[1] + 5.2], 'up': 1.25}, 'anim': 'cheer', 'face': 'front', 'hide': False})
    A({'who': PRES, 't': T5, 'hide': True})
if inr(CHURA):
    A({'who': CHURA, 't': T4, 'at': [BAL[0] + 5.6, BAL[1] + 6.4], 'anim': 'idle', 'face': {'at': [BAL[0] + 2.2, BAL[1] + 5.2]}, 'hide': False})
    A({'who': CHURA, 't': T4 + 1.2, 'anim': 'cheer'})
    A({'who': CHURA, 't': T5, 'hide': True})
plaza_crowd = older[450:520]
for k, i in enumerate(plaza_crowd):
    ang = math.pi * (1.05 + 0.9 * (k % 14) / 13)
    r = 7.0 + (k // 14) * 2.0
    x, z = BAL[0] + 3 + math.cos(ang) * r, BAL[1] + 5 + math.sin(ang) * r
    A({'who': i, 't': T4, 'at': [round(x, 1), round(z, 1)], 'anim': 'idle', 'face': {'at': [BAL[0] + 2, BAL[1] + 5]}, 'hide': False})
    A({'who': i, 't': T4 + 1.4 + (k % 5) * 0.1, 'anim': 'cheer' if k % 3 else 'shock'})
    A({'who': i, 't': T5 + 1.0 + (k % 4) * 0.1, 'anim': 'cheer', 'face': {'at': BAL}})
    A({'who': i, 't': T6, 'hide': True})

# ---- 熱気球で空へ（18.0〜26.5） ----
LIFT = T5 + 0.9
RISE, SEE, WAVE = LIFT + 1.0, LIFT + 2.5, LIFT + 4.5  # 上がる → 向こうの島が見える → 手をふる → 望遠で返事
SEATS = [[-0.75, -0.55], [0.75, -0.55], [-0.75, 0.6], [0.75, 0.6]]
DIRF = [FAR[0] - BAL[0], FAR[1] - BAL[1]]
LF = math.hypot(*DIRF); DIRF = [DIRF[0] / LF, DIRF[1] / LF]
for k, i in enumerate(RIDERS):
    sx, sz = SEATS[k % 4]
    A({'who': i, 't': T5, 'at': [round(BAL[0] + 3 + k * 1.5, 1), round(BAL[1] + 6.5, 1)], 'anim': 'cheer', 'face': {'at': BAL}, 'hide': False})
    A({'who': i, 't': T5 + 0.15 + k * 0.12, 'balloon': True, 'seat': [sx, sz], 'anim': 'cheer', 'face': {'at': [BAL[0] + DIRF[0] * 400, BAL[1] + DIRF[1] * 400]}})
    A({'who': i, 't': RISE, 'anim': 'idle'})
    A({'who': i, 't': SEE + 1.1 + k * 0.1, 'anim': 'cheer'})  # おーい！
    A({'who': i, 't': T7, 'hide': True})
balloon_path = [[0, BAL[0] + 12, BAL[1] - 15, 24.0], [HOOK, BAL[0] + 5, BAL[1] - 6, 15.0], [T1, BAL[0], BAL[1], 14.0],
                [T4, BAL[0], BAL[1], 10.0], [T4 + 1.4, BAL[0], BAL[1], BAL_Y], [LIFT, BAL[0], BAL[1], BAL_Y],
                [SEE - 0.3, BAL[0] + DIRF[0] * 6, BAL[1] + DIRF[1] * 6, 92.0], [T9, BAL[0] + DIRF[0] * 12, BAL[1] + DIRF[1] * 12, 100.0], [DUR, BAL[0] + DIRF[0] * 14, BAL[1] + DIRF[1] * 14, 102.0]]
def bpos(t):
    P = balloon_path; k = 0
    while k < len(P) - 2 and t > P[k + 1][0]: k += 1
    a, b = P[k], P[k + 1]
    u = max(0, min(1, (t - a[0]) / max(0.01, b[0] - a[0]))); u = u * u * (3 - 2 * u)
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]

# ---- 小道具 ----
props = [{'type': 'zzz', 'from': {'rel': i, 'up': 1.6}, 't0': OVER2, 't1': OVER2 + 0.01, 't2': OVER2 + 1.0, 'size': 0.9, 'phase': k * 0.3} for k, i in enumerate(arrivals[1:20:4])]
if inr(PRES) and inr(CHURA):
    props += [{'type': 'heart', 'from': {'rel': i, 'up': 3.6}, 't0': T4 + 1.4, 't1': T4 + 1.41, 't2': T5, 'size': 1.0, 'phase': k * 0.4} for k, i in enumerate([PRES, CHURA])]
props3d = [
    {'type': 'balloon', 'at': BAL, 'path': balloon_path, 'show': 0, 'hide': DUR + 1},
    {'type': 'build', 'kind': 'shipyard', 'at': SHIP, 'rot': TH, 't0': T3 + 0.4, 't1': T3 + 3.4, 'show': T3 + 0.3},
    {'type': 'beast', 'at': BEAR_PATH[0][1:], 'path': BEAR_PATH, 'carry': True, 'show': T3, 'hide': T4},
    {'type': 'logs', 'at': [BAL[0] + 2.2, BAL[1] + 5.2], 'rot': 90, 'count': 2, 't0': T4 - 0.2, 't1': T4 - 0.1, 'show': T4 - 0.2, 'hide': T5},
    {'type': 'flash', 'at': FIG, 'far': True, 'up': 3.2, 'screen': 0.09, 'blinks': [[WAVE + 0.5, 0.45], [WAVE + 1.1, 0.45], [WAVE + 1.7, 0.6], [T9 + 0.3, 0.4]], 'show': WAVE},
    {'type': 'figure', 'at': FIG, 'far': True, 'up': 0.0, 'wave': 5, 'show': T7},
]

# ---- カメラ ----
W = lambda look, dist, az, pol, up, t, fov=42: {'t': t, 'look': look, 'dist': dist, 'az': az, 'pol': pol, 'up': up, 'frame': 'south', 'fov': fov}
AZ = math.atan2(-U[0], -U[1])          # 向こうの島を、手前（海がわ）から見る
AZF = math.atan2(-DIRF[0], -DIRF[1])   # 熱気球のうしろから、向こうの島の方を見る
def HK(t, az):
    # 広場の低い所（地面＋1.5）から、降りてくる熱気球を見上げる。手前に見上げる人たち
    # 注視点は、カメラから熱気球への線の上の 10 先（島民は注視点の近くだけ描かれるため）
    x, z, y = bpos(t)
    ty = y + 9.0
    d = (ty - (BAL_Y + 1.5)) / -math.cos(2.2)
    sp, cp = math.sin(2.2), math.cos(2.2)
    cx, cz, cy = x + d * sp * math.sin(az), z + d * sp * math.cos(az), ty + d * cp
    dh = math.hypot(x - cx, z - cz); hx, hz = (x - cx) / dh, (z - cz) / dh
    ev = math.atan2(ty - cy, dh) - 0.21  # 熱気球が画面の上の方に来るよう、少し下を向く（手前の人たちが映る）
    lx, lz, ly = cx + 10 * math.cos(ev) * hx, cz + 10 * math.cos(ev) * hz, cy + 10 * math.sin(ev)
    return W({'xz': [round(lx, 2), round(lz, 2)], 'y': round(ly, 2)}, 10.0, az, math.pi / 2 + ev, 0, t, 58)
def CB(t, dy, dist, az, pol, fov=46, tk=None):
    # 熱気球（かごの底から dy 上）を見る。カメラの注視点の高さは「地面＋up」なので、広場の地面（約4）を引く
    x, z, y = bpos(t)
    return W([round(x, 1), round(z, 1)], dist, az, pol, round(y + dy - BAL_Y, 1), t if tk is None else tk, fov)
camera = [
    # 1フレーム目：真下から、巨大な熱気球が降りてくる（いちばん大きな絵）
    {'from': 0, 'to': HOOK, 'hour': 10.5, 'shake': [[0.0, 0.5, 0.8], [HOOK - 0.5, HOOK, 1.0]], 'keys': [
        *[HK(t, az) for t, az in [(0, 0.45), (1.4, 0.15), (HOOK, -0.1)]]]},
    # 島全体：熱気球ごしに、みんなが暮らす島 → 漂着の浜へ急降下
    {'from': HOOK, 'to': T1, 'hour': 10.8, 'shake': [[OVER2 - 0.1, OVER2 + 0.3, 1.0]], 'keys': [
        W([0, 20], 330, 0.9, 0.62, 0, HOOK, 50), W([20, 30], 470, 1.25, 0.58, 0, OVER2 - 0.15, 48),
        W(BC, 160, -1.0, 0.45, 0, OVER2, 50), W([BC[0] - 4, BC[1]], 85, -0.2, 0.7, 1, T1, 46)]},
    {'from': T1, 'to': T2, 'hour': 11, 'keys': [W([15, 40], 900, 0.0, 0.6, 0, T1), W([15, 40], 620, 0.9, 0.85, 0, T2)]},
    {'from': T2, 'to': T3, 'hour': 12, 'keys': [W([0, 0], 520, -0.8, 0.5, 0, T2), W([0, 0], 380, 0.6, 0.85, 0, T3)]},
    # 造船所：舟の骨組みが組み上がる → クマ → ざーふさん → へさきのあゆむさん
    {'from': T3, 'to': T4, 'hour': 13.0, 'shake': [[T3 + 3.2, T3 + 3.6, 0.9]], 'keys': [
        W(SH(0, 0), 70, AZ - 1.2, 0.85, 3, T3, 50), W(SH(0, 0), 36, AZ - 0.6, 1.0, 3, T3 + 2.0, 48),
        W(SH(-13, -9), 26, AZ - 1.7, 1.12, 2.6, T3 + 3.4, 44), W(SH(-12, -8), 22, AZ - 2.1, 1.15, 2.4, T3 + 4.6, 44),
        W(SH(3, 0), 30, AZ - 2.7, 1.02, 3.4, T4, 46)]},
    # 大統領選：熱気球の前
    {'from': T4, 'to': T5, 'hour': 14.0, 'keys': [W([BAL[0] + 3.2, BAL[1] + 5.6], 12, 0.25, 1.22, 2.2, T4, 44), W([BAL[0] + 3.6, BAL[1] + 5.6], 11, -0.25, 1.22, 2.2, T5, 44)]},
    # 熱気球で空へ：乗りこむ → 下から、上がっていく
    {'from': T5, 'to': RISE, 'hour': 15.0, 'keys': [
        CB(T5, 6.0, 40, AZF + 2.6, 1.3, 50), CB(LIFT, 6.0, 36, AZF + 2.3, 1.3, 50), CB(RISE, 1.6, 36, AZF + 1.0, 2.0, 62)]},
    # 空の上から望遠で：向こうの島が、はっきり見える
    {'from': RISE, 'to': SEE, 'hour': 15.2, 'keys': [W(FIG, 2600, AZF, 1.536, 8, RISE, 17), W(FIG, 2300, AZF, 1.534, 8, SEE, 14)]},
    # かごの中の顔（向こうの島の方から）：にゃーーﾝさん → おーい！
    {'from': SEE, 'to': WAVE, 'hour': 15.3, 'keys': [CB(SEE, 2.6, 9, AZF + math.pi + 0.25, 1.42, 50), CB(WAVE, 2.6, 8, AZF + math.pi - 0.15, 1.45, 50)]},
    # 望遠：キラッ、キラッ…返事だ
    {'from': WAVE, 'to': T7, 'hour': 15.4, 'shake': [[T7 - 0.9, T7 - 0.3, 1.0]], 'keys': [W(FIG, 2100, AZF, 1.535, 8, WAVE, 12), W(FIG, 1700, AZF, 1.53, 6, T7, 8)]},
    # 望遠鏡：野営地のそばに、人が…！
    {'from': T7, 'to': T8, 'hour': 15.6, 'keys': [W([LAND[0] + U[0] * 6, LAND[1] + U[1] * 6], 80, AZ + 0.25, 1.38, 4, T7, 30), W(FIG, 40, AZ + 0.12, 1.42, 3, T7 + 2.0, 26), W(FIG, 32, AZ - 0.05, 1.44, 3, T8, 26)]},
    # 次の問い：夕方、広場の上の熱気球と、向こうの島
    {'from': T8, 'to': T9, 'hour': 17.6, 'keys': [CB(T8, 6, 60, AZF + 0.5, 1.2, 50), CB(T9, 6, 80, AZF + 0.2, 1.25, 50)]},
    # 締め：もう一度、手をふる人影（謎は1つだけ）→ 島へ
    {'from': T9, 'to': DUR, 'hour': 17.0, 'keys': [W(FIG, 36, AZ + 0.2, 1.44, 3, T9, 26), W(FIG, 30, AZ - 0.1, 1.45, 3, T9 + 2.4, 26),
                                                     W([0, 20], 420, 0.7, 0.7, 0, T9 + 2.45, 46), W([10, 20], 520, 0.9, 0.66, 0, DUR, 46)]},
]

def star(i, a, b, text):
    return {'who': i, 'from': a, 'to': b, 'bubble': text} if inr(i) else None
stars = [x for x in [
    star(ZAF, T3 + 3.3, T3 + 4.7, '船でみんなで向かおう!熊も連れてこうや🐻'),
    star(RINO, T3 + 1.0, T3 + 2.4, '作ってくれた大舟でみんなと行けばどんな事があっても怖くない💪✨'),
    star(AYUMU, T3 + 4.7, T4, '僕船操縦します'),
    star(PRES, T4 + 0.1, T4 + 1.3, '大統領選しませんか？？？？？'),
    star(CHURA, T4 + 1.3, T5, '大統領なりたいのが見え見えで草'),
    star(PAN, T5 + 0.2, LIFT + 0.2, '私も行きます！'),
    star(NYA, SEE + 0.05, SEE + 1.1, '向こうの島の住人とかが見つかるのだろうか、、？'),
] if x]
ROWS = [{'key': k, 'label': OPTS0[k], 'count': TALLY[k]} for k in OPTS0]
GOALS = [{'at': 600, 'label': '畑が一晩で実る'}, {'at': 750, 'label': '灯台が建つ'}, {'at': 1000, 'label': 'もこもこのひつじが流れ着く'},
         {'at': 1500, 'label': '熱気球がやってきた'}, {'at': 2000, 'label': '夜の海に、何かが光る'}, {'at': 2500, 'label': '浜に、大きな何かが…'}, {'at': 3000, 'label': '島の運命が、変わる'}]
LB = {'total': LIKES, 'max': 3000, 'goals': [{**g, 'label': '空から、何かがやってくる'} if g['at'] == 1500 else g for g in GOALS if 1500 <= g['at'] <= 2500]}  # 動画のバーは、正体を言う前なので予告の文のまま
OPTS = {'A': '熱気球で、近くまで飛んでいく', 'B': '少人数の小舟で、あいさつに行く', 'C': '石の顔を浜にならべて、敵じゃないと伝える', 'D': '自由に提案'}
Q = '向こうの島に、だれかいる。どうする？'
overlay = {
    'banner': 'コメントで動く無人島　16日目',
    'bannerOff': [[0, HOOK], [T2, T3], [RISE, SEE], [WAVE, T8], [T9, DUR]],
    'commenters': commenters,
    'names': {**{i: name_of(i) for i in people}, **{i: name_of(i) for i in SHIPMEN + RIDERS + [PRES, CHURA] if inr(i)}},
    'noTag': PLACEHOLDER,
    'titles': [{'text': '16日目', 'from': HOOK + 0.1, 'to': HOOK + 1.6}],
    'tagOnly': [{'from': T5 + 0.3, 'to': LIFT + 1.0, 'who': RIDERS, 'size': 26}],
    'stars': stars,
    'tally': {'from': T2, 'to': T3, 'title': '昨日の質問　向こうの島から、のろし。どうする？', 'grow': [T2 + 0.2, T2 + 1.1], 'winner': 'A', 'winnerAt': T2 + 1.3, 'rows': ROWS},
    'likebars': [{**LB, 'from': 0.35, 'to': HOOK, 'from0': 1478, 'y': 1430}],
    'scope': [[T7, T8], [T9, T9 + 2.4]],
    'images': [
        {'file': 'profile.png', 'from': T1, 'to': T2, 'w': 900, 'y': 600, 'tap': [0.24, 0.905], 'tapLabel': 'フォロー＆いいねで…'},
        {'file': 'profile.png', 'from': T9 + 2.5, 'to': DUR, 'w': 760, 'y': 1000, 'tap': [0.37, 0.78], 'tapLabel': 'ここから'},
    ],
    'captions': [
        {'text': 'きのうの影の正体は…', 'from': 0.05, 'to': 1.2, 'y': 300, 'size': 66},
        {'text': '熱気球！！', 'from': 1.2, 'to': HOOK, 'y': 300, 'size': 130, 'color': [255, 214, 74]},
        {'text': 'ここは、フォロワーだけが', 'from': HOOK + 0.05, 'to': OVER2, 'y': 330, 'size': 66},
        {'text': '住む無人島', 'from': HOOK + 0.05, 'to': OVER2, 'y': 430, 'size': 86, 'color': [255, 214, 74]},
        {'text': f'今日は、{n_arrive}人が流れ着いた', 'from': OVER2, 'to': T1, 'y': 1290, 'size': 66, 'color': [255, 214, 74]},
        {'text': f'島民 {n_all}人', 'from': OVER2 + 0.5, 'to': T1, 'y': 1390, 'size': 50},
        {'text': 'あなたも、次の動画で流れ着きます', 'from': T1 + 0.1, 'to': T2, 'y': 1400, 'size': 50, 'color': [255, 214, 74]},
        {'text': '大きな舟づくり、はじまる！', 'from': T3 + 0.2, 'to': T3 + 3.3, 'y': 330, 'size': 66, 'color': [255, 214, 74]},
        {'text': 'クマも、手伝う！', 'from': T3 + 3.4, 'to': T3 + 4.7, 'y': 330, 'size': 72, 'color': [255, 214, 74]},
        {'text': '完成したら、みんなで向こうの島へ', 'from': T3 + 4.8, 'to': T4, 'y': 1300, 'size': 46},
        {'text': '熱気球で、空から見てみよう！', 'from': LIFT, 'to': RISE, 'y': 330, 'size': 56, 'color': [255, 214, 74]},
        {'text': '向こうの島が、はっきり見える！', 'from': RISE + 0.05, 'to': SEE, 'y': 330, 'size': 54, 'color': [255, 214, 74]},
        {'text': 'おーい！！', 'from': SEE + 1.15, 'to': WAVE, 'y': 330, 'size': 110, 'color': [255, 214, 74]},
        {'text': 'キラッ', 'from': WAVE + 0.5, 'to': WAVE + 1.0, 'y': 1250, 'size': 70},
        {'text': 'キラッ', 'from': WAVE + 1.1, 'to': WAVE + 1.6, 'y': 1150, 'size': 70},
        {'text': '…返事だ！！', 'from': WAVE + 1.9, 'to': T7, 'y': 330, 'size': 110, 'color': [255, 214, 74]},
        {'text': '望遠鏡で、のぞくと…', 'from': T7 + 0.1, 'to': T7 + 1.8, 'y': 300, 'size': 56},
        {'text': '野営地のそばに', 'from': T7 + 1.9, 'to': T8, 'y': 270, 'size': 54},
        {'text': '人が、いる！！', 'from': T7 + 2.3, 'to': T8, 'y': 380, 'size': 110, 'color': [255, 214, 74]},
        {'text': '次の質問', 'from': T8 + 0.1, 'to': T9, 'y': 300, 'size': 64, 'color': [255, 214, 74]},
        {'text': '向こうの島に、だれかいる。', 'from': T8 + 0.2, 'to': T9, 'y': 420, 'size': 56},
        {'text': 'どうする？', 'from': T8 + 0.2, 'to': T9, 'y': 510, 'size': 70},
        {'text': f'A {OPTS["A"]}', 'from': T8 + 0.8, 'to': T9, 'y': 680, 'size': 44},
        {'text': f'B {OPTS["B"]}', 'from': T8 + 1.3, 'to': T9, 'y': 780, 'size': 44},
        {'text': f'C {OPTS["C"]}', 'from': T8 + 1.8, 'to': T9, 'y': 880, 'size': 40},
        {'text': f'D {OPTS["D"]}', 'from': T8 + 2.3, 'to': T9, 'y': 980, 'size': 44},
        {'text': '（Bは きのこの山さん・かめしゃんさん、Cは 滉太さんのアイデア）', 'from': T8 + 2.0, 'to': T9, 'y': 1050, 'size': 28},
        {'text': 'A・B・C・Dでコメントしてね', 'from': T8 + 3.0, 'to': T9, 'y': 1180, 'size': 50, 'color': [255, 214, 74]},
        {'text': 'いいと思ったコメントには♥を', 'from': T8 + 3.8, 'to': T9, 'y': 1280, 'size': 44},
        {'text': 'あの人は、だれ？', 'from': T9 + 0.1, 'to': T9 + 2.4, 'y': 330, 'size': 100, 'color': [255, 214, 74]},
        {'text': 'あなたの島民は、いま何してる？', 'from': T9 + 2.5, 'to': DUR, 'y': 360, 'size': 58},
        {'text': '島をひらいて、自分の名前で検索！', 'from': T9 + 2.6, 'to': DUR, 'y': 460, 'size': 50, 'color': [255, 214, 74]},
    ],
    'smallTagsMax': 5,
}
narr = [
    {'at': 0.1, 'until': HOOK, 'text': 'きのうの影の正体は…熱気球！'},
    {'at': HOOK + 0.05, 'until': OVER2, 'text': 'ここは、フォロワーだけが住む無人島。'},
    {'at': OVER2, 'until': T1, 'text': f'今日は、{n_arrive}人が流れ着いた。'},
    {'at': T1 + 0.1, 'until': T2, 'text': 'フォローといいねで、あなたも。'},
    {'at': T2 + 0.1, 'until': T3, 'text': '昨日の一番人気は、大きな舟をつくって、みんなで向かう！'},
    {'at': T3 + 0.2, 'until': T4, 'text': '大きな舟づくり、はじまる！クマも手伝う！'},
    {'at': T4 + 0.1, 'until': T5, 'text': '大統領選…しませんか？'},
    {'at': T5 + 0.2, 'until': SEE, 'text': '熱気球で、空から見てみよう。向こうの島が、はっきり見える！'},
    {'at': SEE + 1.15, 'until': T7, 'text': 'おーい！…キラッ、キラッ。返事だ！'},
    {'at': T7 + 0.1, 'until': T8, 'text': '望遠鏡でのぞくと…野営地のそばに、人がいる！'},
    {'at': T8 + 0.2, 'until': T9, 'text': '向こうの島に、だれかいる。どうする？エー、ビー、シー、ディーでコメントしてね。'},
    {'at': T9 + 0.1, 'until': T9 + 2.4, 'text': 'あの人は、だれ？'},
    {'at': T9 + 2.5, 'until': DUR, 'text': 'あなたの島民は、いま何してる？島で、名前を検索してみてね。'},
]
EXIST = json.load(open(os.path.join(HERE, '..', 'ep15', 'story', 'ep15.json'), encoding='utf-8'))['buildings'] + [
    {'id': 'hall-1', 'type': 'hall', 'name': 'みんなの集会所', 'x': 13.33, 'z': 18.67, 'rot': 0, 'builtDay': 15},
    {'id': 'treasures-1', 'type': 'treasures', 'name': '向こうの島のおみやげ', 'x': 13.33, 'z': 22.67, 'rot': 0, 'builtDay': 15},
    {'id': 'boat-1', 'type': 'boat', 'name': '探検隊の小舟', 'x': round((SHORE[0] - U[0] * 6) / 3, 2), 'z': round((SHORE[1] - U[1] * 6) / 3, 2), 'rot': round(TH), 'builtDay': 15},
]
cast = list(dict.fromkeys(life + LOOKUP + arrivals[:len(spots)] + ship_people + plaza_crowd + SHIPMEN + RIDERS + [x for x in [PRES, CHURA] if inr(x)]))
story = {
    'title': '16日目', 'roster': ROSTER_REL, 'day': DAY, 'fps': 24, 'duration': DUR, 'hour': 10,
    'baseTime': '2026-12-02T09:00:00+09:00', 'base': {'name': '中央の広場', 'x': 0, 'z': 5, 'decidedDay': 2},
    'forestRoad': {'points': [[-74, -22], [-128, -34]], 'need': 300, 'startDay': 4, 'label': '光の場所', 'open': True},
    'toolAge': 'stone', 'clearings': [{'x0': -132, 'x1': -86, 'z0': -62, 'z1': 22, 'day': 6}, {'x0': 29, 'x1': 67, 'z0': -28, 'z1': 8, 'day': 11}, {'x0': -20, 'x1': 32, 'z0': 54, 'z1': 72, 'day': 13}, {'x0': 28, 'x1': 52, 'z0': 46, 'z1': 70, 'day': 15}],
    'buildings': EXIST,
    'cast': cast,
    'groups': groups, 'acts': acts, 'props': props, 'props3d': props3d, 'camera': camera,
    'overlay': overlay, 'override': {}, 'cutaway': {'radius': 1.6}, 'farSmokeFrom': 0,
    'audio': {'narration': narr, 'bgm': {'volume': 0.18}, 'speed': 1.15},
    'cover': {'at': 1.6, 'day': f'{DAY}日目', 'lines': ['きのうの影の正体は…', '熱気球！！']},
}
json.dump(story, open(os.path.join(HERE, 'story', 'ep16.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

today = []
def td(i, spot, anim, text, tool=None):
    if inr(i) and i not in PLACEHOLDER: today.append({'id': i, 'spot': spot, 'anim': anim, 'text': text, **({'tool': tool} if tool else {})})
td(ZAF, 'shipyard', 'work', 'クマといっしょに、大きな舟の丸太を運んでいる。「熊も連れてこうや🐻」')
td(RINO, 'shipyard', 'work', 'みんなで向こうの島へ行く大舟を、造船所で組み立てている')
td(AYUMU, 'shipyard', 'cheer', '大きな舟ができたら、操縦する。へさきで待っている')
td(KAIKO, 'shipyard', 'work', '造船所のとなりに、本格的な港をつくる計画を立てている')
td(PAN, 'balloon', 'cheer', '熱気球で空へ。向こうの島から返ってきた「キラッ」を見た')
td(NYA, 'balloon', 'talk', '熱気球から、向こうの島の人影を見つけた。住人かもしれない')
td(YUYU, 'balloon', 'cheer', '熱気球に乗って、向こうの島に人がいるのを確かめた')
td(HARU, 'balloon', 'talk', '熱気球から帰ってきて、向こうの島の人の話をしている')
td(PRES, 'plaza', 'cheer', '熱気球の前で「大統領選しませんか？？？？？」と呼びかけている')
td(CHURA, 'plaza', 'talk', '大統領のとなりで「大統領なりたいのが見え見えで草」とツッコんでいる（仲良し）')
pwa = {'day': DAY, 'roster': ROSTER_PWA, 'today': today, 'missing': {}}
json.dump(pwa, open(os.path.join(HERE, 'story', 'ep16_pwa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
state = {
    'day': DAY,
    'likes': {'total': LIKES, 'max': 3000, 'goals': GOALS},
    'buildings_add': [
        {'id': 'balloon-1', 'type': 'balloon', 'name': '熱気球', 'x': round(BAL[0] / 3, 2), 'z': round(BAL[1] / 3, 2), 'rot': 0, 'builtDay': DAY,
         'note': '島のいいねが1500をこえて、空からやってきた熱気球（13〜15日目の空の影の正体）。広場の上にロープでつないである。乗ると、海の向こうの島がはっきり見える。'},
        {'id': 'shipyard-1', 'type': 'shipyard', 'name': '造船所', 'x': round(SHIP[0] / 3, 2), 'z': round(SHIP[1] / 3, 2), 'rot': round(TH), 'builtDay': DAY,
         'note': '投票 A「大きな舟をつくって、みんなで向かう」で始まった、島民みんなで渡る大きな舟づくり。ざーふさんの「熊も連れてこうや」で、クマも丸太を運んでいる。'},
    ],
    'chronicle_add': {'day': DAY, 'title': '熱気球がやってきた。大きな舟づくり。向こうの島から、返事',
                      'text': f'{n_arrive}人が流れ着き、島民は{n_all}人に。空の影の正体は、島のいいね1500でやってきた熱気球だった。浜では、みんなで渡る大きな舟づくりが始まった。熱気球で空へ上がり「おーい」と手をふると、向こうの島からキラッと光が返ってきた。望遠鏡でのぞくと、探検隊の野営地のそばに、人がいた。',
                      'vote': {'question': '向こうの島から、のろし。どうする？', 'adopted': OPTS0['A'], 'note': '　'.join(f'{k} {TALLY[k]}件' for k in OPTS0)}},
    'currentVote': {'id': 'vote-016-someone', 'status': 'open', 'question': Q,
                    'description': 'A・B・C・D でコメントしてね。コメントが一番多い案を採用します（Dはいいねが多い案から）',
                    'options': [{'key': k, 'label': v} for k, v in OPTS.items()]},
}
json.dump(state, open(os.path.join(HERE, 'story', 'ep16_state.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'arrivals': n_arrive, 'all': n_all, 'likes': LIKES, 'ship': SHIP, 'riders': [name_of(i) for i in RIDERS], 'shipmen': [name_of(i) for i in SHIPMEN], 'cast': len(cast), 'placeholder': len(PLACEHOLDER), 'stars': len(stars)}, ensure_ascii=False))
