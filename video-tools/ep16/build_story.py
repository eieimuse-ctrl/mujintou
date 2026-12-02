#!/usr/bin/env python3
"""16日目の台本（約52秒・作り直し）。物語の原則（docs/OPERATIONS.md 5.7）に合わせる。
  python3 video-tools/ep16/build_story.py
入力：ep16/input/comments.json・ep16/input/islanders.json（無ければ 15日目の名簿＋今日の漂着の仮の人（名札なし）で映像だけ作る）
作り直しの方針（2026-12-02 本人）
  ・テンポに余裕を：ナレーションは短く、1文ごとに読み終わる長さの間をとる。吹き出しは1人ずつ（約1.8秒）
  ・文字を重ねない：吹き出しの出ている間は、字幕を下に。入れ替わる小さな名札は出さない
  ・「自由に発言 → ほとんど採用」が伸びる：今日のコメントを、少数派の案までできるだけ画面で実現する。次の質問は自由な予想
流れ（のろし・向こうの島 編の2段目「返事が来る」）
  冒頭：空から巨大な熱気球（きのうの影の正体・いいね1500）→ 定型文 → 漂着 → リンク → 投票 A
  → A：造船所で大きな舟づくり（🐸ま🐸さん・Kaiko/kosukeさんの港・ざーふさんのクマ・あゆむさん）
  → 大統領さん「大統領選しませんか？」・ちゅらさん（仲良し）
  → B・C・D：コタつむりさんの「のろしで返事」・滉太さんの「石の顔を並べて、敵意がないと伝える」→ 返事は…来ない
  → 熱気球で、少人数で確かめに（かめしゃんさん・きのこの山さんの案。ぱんさん・サクサクさん「火事かもしれない」）
  → 熱気球から、はっきり見える：のろしの正体は、ジャングルの奥の温泉の湯気（島はフォロワーだけ。ほかの人は出さない）
  → 次の質問（自由）「向こうの島に着いたら、なにをしたい？」→ みんなの案を次の話に入れる → 自分の名前で検索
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
GERO, KAIKO, AYUMU = 'marumegane4', 'pqew314kaiko', 'ayu.mu__8890'
KOTA, KOTA2 = 'kota_chumuri', 'lx_0ta526'          # のろし（B コタつむりさん）・石の顔（D 滉太さん）
PAN, KAME, KINO, SAKU = 'pa_n1225', 'kamesyan_09', 'chocolatecookie1212', 'moose.85881582'
RIDERS = [i for i in [PAN, KAME, KINO, SAKU, NYA] if inr(i)]  # 熱気球で、少人数で先に確かめに行く（かめしゃんさん・きのこの山さんの案）
SHIPMEN = [i for i in [GERO, KAIKO, ZAF, AYUMU] if inr(i)]
A_VOTERS = [i for i in ['gamisan71', 'yuyuka14', 'harumakigohan3', '_harutography_', 'rino._.15', 'ibu131313', 'es7tpk', 'vienna.niki.osaka', 'sykyu_77'] if inr(i)]  # 造船所で働く（小さな名札）
SIGNALERS = [i for i in ['wolf.ryu.127', 'hyuga_0619', '_a9yk_2sub', 'squirrel.8193765', 'puneyayu', 'kaseiya0601'] if inr(i)]  # B・C・D の人（浜で、のろしと石の顔）
arrivals = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY]
n_arrive = len(arrivals) if not PLACEHOLDER else ARRIVE_N
n_all = len(R['islanders']) if not PLACEHOLDER else ALL_N
special = set(RIDERS) | set(SHIPMEN) | set(A_VOTERS) | set(SIGNALERS) | {PRES, CHURA, KOTA, KOTA2}
older = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) < DAY and p['id'] not in special and p['id'] not in PLACEHOLDER]
rnd.shuffle(older)

# ---- 場所（ワールド座標） ----
BC = [236.0, 124.0]                    # 漂着の浜
U = [0.743, -0.669]                    # 海の向こうの島への向き
SIDE = [0.669, 0.743]                  # 岸に沿う向き
SHORE = [286.0, 62.0]
BAL = [-12.0, -6.0]                    # 熱気球をつなぐ広場の杭（地面の高さ 4）
BAL_Y = 4.0
TH = math.degrees(math.atan2(U[0], U[1]))
ON = lambda d, s: [round(SHORE[0] + U[0] * d + SIDE[0] * s, 1), round(SHORE[1] + U[1] * d + SIDE[1] * s, 1)]  # 岸から d（海へ＋）、岸に沿って s
SHIP = ON(-11, -10)                    # 造船所（へさきは海へ）
SH = lambda a, s: [round(SHIP[0] + U[0] * a + SIDE[0] * s, 1), round(SHIP[1] + U[1] * a + SIDE[1] * s, 1)]
PIER = ON(-8, 12)                      # 港の桟橋（Kaiko/kosuke さん）。海へのびる
BEACON = ON(-5, 5)                     # 浜ののろし（コタつむりさん）
HEADS = [ON(-2.5, s) for s in (-1, 1.5, 4, 6.5, 9)]  # 石の顔の列（滉太さん）。顔は海の向こうへ
LAND = [1683.4, -1194.0]               # 向こうの島の浜（FAR_LANDING）・野営地
ONSEN = [1890.0 - 0.42 * 420, -1380.0 - 0.2 * 420]  # 向こうの島の温泉（15日目の「のろし」は、この湯気）。地面の高さ 約8
FAR = [1890.0, -1380.0]
LIFE = json.load(open(os.path.join(HERE, '..', 'ep14', 'life_spots.json')))
BEACH = json.load(open(os.path.join(HERE, '..', 'ep7', 'beach_spots.json')))
spots = [list(b) for b in BEACH]
rnd.shuffle(spots)

groups = [{'name': 'south', 'type': 'line', 'spot': [0, 0], 'face': [0, 1], 'members': []}]
acts = [{'who': '*', 't': 0, 'anim': 'idle', 'face': 'front'}]
A = acts.append
# ---- 時刻（ナレーションが読み終わる長さの間をとる） ----
HOOK, OVER2, T1, T2 = 2.9, 5.2, 7.6, 9.6          # 熱気球 → 島全体 → 漂着 → リンク（8秒以内）
T3 = 12.2                                          # 投票 → 造船所
S1, S2, S3, S4 = T3 + 2.0, T3 + 3.9, T3 + 5.8, T3 + 7.7   # 🐸ま🐸 → Kaiko → ざーふ（クマ）→ あゆむ
T4 = T3 + 9.4                                      # 21.0 大統領選
T5 = T4 + 3.6                                      # 24.6 浜：のろし・石の顔
G1, G2 = T5 + 2.0, T5 + 4.0                        # 滉太さん → 向こうの島を見る
T6 = G2 + 2.8                                      # 32.0 熱気球で、確かめに
T7 = T6 + 6.8                                      # 38.8 望遠：のろしの正体
T8 = T7 + 4.6                                      # 43.4 次の質問（自由）
T9 = T8 + 7.0                                      # 50.4 締め
DUR = T9 + 4.6                                     # 55.0

# ---- 冒頭：広場で見上げる人たち（カメラと熱気球の間） ----
LOOKUP = older[520:612]
for k, i in enumerate(LOOKUP):
    x = -18 + (k % 23) * 1.6 + rnd.uniform(-0.4, 0.4)
    z = 2.5 + (k // 23) * 1.8 + rnd.uniform(-0.3, 0.3)
    A({'who': i, 't': 0, 'at': [round(x, 1), round(z, 1)], 'anim': 'cheer' if k % 3 else 'shock', 'face': {'at': [BAL[0] + 8, BAL[1] - 14]}, 'hide': False})
    A({'who': i, 't': HOOK, 'hide': True})

# ---- 島じゅうで、みんなが暮らしている（島全体・締め） ----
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
    A({'who': i, 't': 0, 'hide': True})
    A({'who': i, 't': HOOK, 'at': [x, z], 'anim': anims[k % len(anims)], 'face': {'at': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)]}, 'hide': False})
    A({'who': i, 't': OVER2, 'hide': True})
    A({'who': i, 't': T9, 'at': [x, z], 'anim': anims[k % len(anims)], 'face': {'at': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)]}, 'hide': False})
    if k % 4 == 0: A({'who': i, 't': T9 + 0.05, 'to': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)], 'dur': 4.0})

# ---- 漂着：浜いっぱいに ----
for k, i in enumerate(arrivals[:len(spots)]):
    x, z = spots[k]
    A({'who': i, 't': 0, 'hide': True})
    A({'who': i, 't': OVER2, 'at': [x, z], 'anim': 'sleep' if k % 3 else 'sit', 'face': 'front', 'hide': False})
    A({'who': i, 't': OVER2 + 0.7 + (k % 7) * 0.1, 'anim': 'cheer' if k % 2 else 'idle'})
    A({'who': i, 't': T1, 'hide': True})

# ---- 造船所：大きな舟づくり（A）。港・クマ・へさき ----
ship_people = older[380:420]
for k, i in enumerate(ship_people + A_VOTERS):
    side = 1 if k % 2 else -1
    a = -11 + (k // 2 % 10) * 2.4
    s = side * (8.8 + (k // 20) * 2.4)
    x, z = SH(a, s)
    A({'who': i, 't': T3, 'at': [x, z], 'anim': 'work' if k % 3 else 'cheer', 'face': {'at': SH(a, 0)}, 'hide': False})
    A({'who': i, 't': T4, 'hide': True})
SHIP_POS = {GERO: SH(-6.0, -14.5), KAIKO: [round(PIER[0] - SIDE[0] * 3.2 - U[0] * 1.5, 1), round(PIER[1] - SIDE[1] * 3.2 - U[1] * 1.5, 1)], ZAF: SH(-15.0, -4.5), AYUMU: SH(10.5, 0.0)}
for i in SHIPMEN:
    x, z = SHIP_POS[i]
    face = {'at': SH(40, 0)} if i == AYUMU else ({'at': [PIER[0] + U[0] * 10, PIER[1] + U[1] * 10]} if i == KAIKO else {'at': SH(0, 0)})
    A({'who': i, 't': T3, 'at': {'xz': [x, z], 'up': 2.2} if i == AYUMU else [x, z], 'anim': 'cheer', 'face': face, 'hide': False})
    A({'who': i, 't': T4, 'hide': True})
BEAR_PATH = [[0, *SH(-24, -14)], [S3 - 1.0, *SH(-24, -14)], [S3 + 0.8, *SH(-14, -10)], [T4, *SH(-8, -10)], [DUR, *SH(-8, -10)]]

# ---- 大統領選：熱気球の前 ----
if inr(PRES):
    A({'who': PRES, 't': T4, 'at': {'xz': [BAL[0] + 2.2, BAL[1] + 5.2], 'up': 1.25}, 'anim': 'cheer', 'face': 'front', 'hide': False})
    A({'who': PRES, 't': T5, 'hide': True})
if inr(CHURA):
    A({'who': CHURA, 't': T4, 'at': [BAL[0] + 5.6, BAL[1] + 6.4], 'anim': 'idle', 'face': {'at': [BAL[0] + 2.2, BAL[1] + 5.2]}, 'hide': False})
    A({'who': CHURA, 't': T4 + 1.8, 'anim': 'cheer'})
    A({'who': CHURA, 't': T5, 'hide': True})
plaza_crowd = older[450:520]
for k, i in enumerate(plaza_crowd):
    ang = math.pi * (1.05 + 0.9 * (k % 14) / 13)
    r = 7.0 + (k // 14) * 2.0
    x, z = BAL[0] + 3 + math.cos(ang) * r, BAL[1] + 5 + math.sin(ang) * r
    A({'who': i, 't': T4, 'at': [round(x, 1), round(z, 1)], 'anim': 'idle', 'face': {'at': [BAL[0] + 2, BAL[1] + 5]}, 'hide': False})
    A({'who': i, 't': T4 + 1.8 + (k % 5) * 0.1, 'anim': 'cheer' if k % 3 else 'shock'})
    A({'who': i, 't': T6, 'anim': 'cheer', 'face': {'at': BAL}})
    A({'who': i, 't': T6 + 2.2, 'hide': True})

# ---- 浜：のろし（B）と石の顔（D）。C の人も「まずは、やりとり」 ----
SEAF = lambda x, z: {'at': [x + U[0] * 40, z + U[1] * 40]}
KOTA_AT = ON(-6.5, 7.2)
KOTA2_AT = ON(-4.8, 3.0)
if inr(KOTA):
    A({'who': KOTA, 't': T5, 'at': KOTA_AT, 'anim': 'cheer', 'face': {'at': BEACON}, 'hide': False})
    A({'who': KOTA, 't': T5 + 1.2, 'anim': 'idle', 'face': SEAF(*KOTA_AT)})
    A({'who': KOTA, 't': T6, 'hide': True})
if inr(KOTA2):
    A({'who': KOTA2, 't': T5, 'at': KOTA2_AT, 'anim': 'work', 'face': SEAF(*KOTA2_AT), 'hide': False})
    A({'who': KOTA2, 't': G2, 'anim': 'idle'})
    A({'who': KOTA2, 't': T6, 'hide': True})
beach_crowd = SIGNALERS + older[420:450]
for k, i in enumerate(beach_crowd):
    d = -9.0 - (k // 13) * 2.2
    s = -9 + (k % 13) * 1.5 + rnd.uniform(-0.3, 0.3)
    x, z = ON(d, s)
    A({'who': i, 't': T5, 'at': [x, z], 'anim': 'idle', 'face': SEAF(x, z), 'hide': False})
    A({'who': i, 't': G2 + 1.5 + (k % 5) * 0.08, 'anim': 'idle' if k % 3 else 'shock'})
    A({'who': i, 't': T6, 'hide': True})

# ---- 熱気球で空へ ----
SEATS = [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.65], [0.8, 0.65], [0.0, 0.0]]
DIRF = [FAR[0] - BAL[0], FAR[1] - BAL[1]]
LF = math.hypot(*DIRF); DIRF = [DIRF[0] / LF, DIRF[1] / LF]
LIFT = T6 + 1.2
for k, i in enumerate(RIDERS):
    sx, sz = SEATS[k % 5]
    A({'who': i, 't': T6, 'at': [round(BAL[0] + 3 + k * 1.5, 1), round(BAL[1] + 6.5, 1)], 'anim': 'cheer', 'face': {'at': BAL}, 'hide': False})
    A({'who': i, 't': T6 + 0.2 + k * 0.15, 'balloon': True, 'seat': [sx, sz], 'anim': 'cheer', 'face': {'at': [BAL[0] + DIRF[0] * 400, BAL[1] + DIRF[1] * 400]}})
    A({'who': i, 't': LIFT + 1.4, 'anim': 'idle'})
    A({'who': i, 't': T7 - 0.2, 'anim': 'shock' if k % 2 else 'cheer'})
    A({'who': i, 't': T7, 'hide': True})
balloon_path = [[0, BAL[0] + 12, BAL[1] - 15, 24.0], [HOOK, BAL[0] + 5, BAL[1] - 6, 15.0], [OVER2, BAL[0], BAL[1], 14.0],
                [T4, BAL[0], BAL[1], 10.0], [T4 + 1.4, BAL[0], BAL[1], BAL_Y], [LIFT, BAL[0], BAL[1], BAL_Y],
                [LIFT + 2.2, BAL[0] + DIRF[0] * 6, BAL[1] + DIRF[1] * 6, 92.0], [T9, BAL[0] + DIRF[0] * 12, BAL[1] + DIRF[1] * 12, 100.0], [DUR, BAL[0] + DIRF[0] * 14, BAL[1] + DIRF[1] * 14, 102.0]]
def bpos(t):
    P = balloon_path; k = 0
    while k < len(P) - 2 and t > P[k + 1][0]: k += 1
    a, b = P[k], P[k + 1]
    u = max(0, min(1, (t - a[0]) / max(0.01, b[0] - a[0]))); u = u * u * (3 - 2 * u)
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]

# ---- 小道具 ----
props = [{'type': 'zzz', 'from': {'rel': i, 'up': 1.6}, 't0': OVER2, 't1': OVER2 + 0.01, 't2': OVER2 + 1.2, 'size': 0.9, 'phase': k * 0.3} for k, i in enumerate(arrivals[1:20:4])]
if inr(PRES) and inr(CHURA):
    props += [{'type': 'heart', 'from': {'rel': i, 'up': 3.6}, 't0': T4 + 2.0, 't1': T4 + 2.01, 't2': T5, 'size': 1.0, 'phase': k * 0.4} for k, i in enumerate([PRES, CHURA])]
props3d = [
    {'type': 'balloon', 'at': BAL, 'path': balloon_path, 'show': 0, 'hide': DUR + 1},
    {'type': 'build', 'kind': 'shipyard', 'at': SHIP, 'rot': TH, 't0': T3 + 0.3, 't1': T3 + 3.2, 'show': T3 + 0.2},
    {'type': 'build', 'kind': 'pier', 'at': PIER, 'rot': TH, 't0': S2, 't1': S2 + 1.6, 'show': S2 - 0.05},
    {'type': 'beast', 'at': BEAR_PATH[0][1:], 'path': BEAR_PATH, 'carry': True, 'show': T3, 'hide': T4},
    {'type': 'logs', 'at': [BAL[0] + 2.2, BAL[1] + 5.2], 'rot': 90, 'count': 2, 't0': T4 - 0.2, 't1': T4 - 0.1, 'show': T4 - 0.2, 'hide': T5},
    {'type': 'smoke', 'at': BEACON, 't0': T5 + 0.9, 'h': 20, 'wind': 3, 'show': T5, 'hide': T6},
    {'type': 'heads', 'at': HEADS[0], 'heads': HEADS, 'rot': TH, 't0': G1 + 0.3, 't1': G1 + 1.6, 'show': T5, 'hide': T9},
]

# ---- カメラ ----
W = lambda look, dist, az, pol, up, t, fov=42: {'t': t, 'look': look, 'dist': dist, 'az': az, 'pol': pol, 'up': up, 'frame': 'south', 'fov': fov}
AZ = math.atan2(-U[0], -U[1])          # 向こうの島を、手前（海がわ）から見る
AZF = math.atan2(-DIRF[0], -DIRF[1])   # 熱気球のうしろから、向こうの島の方を見る
def CAM(tx, tz, ty, cx, cz, cy, t, fov=46):
    # 注視点（tx, ty, tz）とカメラの位置（cx, cy, cz）から、キーを作る
    dx, dy, dz = cx - tx, cy - ty, cz - tz
    d = math.sqrt(dx * dx + dy * dy + dz * dz)
    return W({'xz': [round(tx, 2), round(tz, 2)], 'y': round(ty, 2)}, round(d, 2), math.atan2(dx, dz), math.acos(dy / d), 0, t, fov)
def HK(t, az):
    # 広場の低い所（地面＋1.5）から、降りてくる熱気球を見上げる。手前に見上げる人たち（注視点はカメラの10先）
    x, z, y = bpos(t)
    ty = y + 9.0
    d = (ty - (BAL_Y + 1.5)) / -math.cos(2.2)
    sp, cp = math.sin(2.2), math.cos(2.2)
    cx, cz, cy = x + d * sp * math.sin(az), z + d * sp * math.cos(az), ty + d * cp
    dh = math.hypot(x - cx, z - cz); hx, hz = (x - cx) / dh, (z - cz) / dh
    ev = math.atan2(ty - cy, dh) - 0.21
    lx, lz, ly = cx + 10 * math.cos(ev) * hx, cz + 10 * math.cos(ev) * hz, cy + 10 * math.sin(ev)
    return W({'xz': [round(lx, 2), round(lz, 2)], 'y': round(ly, 2)}, 10.0, az, math.pi / 2 + ev, 0, t, 58)
def CB(t, dy, dist, az, pol, fov=46):
    x, z, y = bpos(t)
    return W([round(x, 1), round(z, 1)], dist, az, pol, round(y + dy - BAL_Y, 1), t, fov)
def NEAR(P, t, side, back, h, look_up=2.4, fov=44, ground=1.0):
    # 人 P を、海がわ（back>0）や横（side）から映す
    cx = P[0] + U[0] * back + SIDE[0] * side
    cz = P[1] + U[1] * back + SIDE[1] * side
    return CAM(P[0], P[1], ground + look_up, cx, cz, ground + h, t, fov)
# 浜から向こうの島へ（のろしの煙が手前に入る位置から）
CB0 = [BEACON[0] - U[0] * 22 - SIDE[0] * 3.0, BEACON[1] - U[1] * 22 - SIDE[1] * 3.0]
camera = [
    # 1フレーム目：降りてくる巨大な熱気球を、広場から見上げる（いちばん大きな絵）
    {'from': 0, 'to': HOOK, 'hour': 10.5, 'shake': [[0.0, 0.5, 0.8], [HOOK - 0.5, HOOK, 1.0]], 'keys': [*[HK(t, az) for t, az in [(0, 0.45), (1.4, 0.15), (HOOK, -0.1)]]]},
    # 島全体：熱気球ごしに、みんなが暮らす島 → 漂着の浜へ急降下
    {'from': HOOK, 'to': T1, 'hour': 10.8, 'shake': [[OVER2 - 0.1, OVER2 + 0.3, 1.0]], 'keys': [
        W([0, 20], 330, 0.9, 0.62, 0, HOOK, 50), W([20, 30], 470, 1.25, 0.58, 0, OVER2 - 0.15, 48),
        W(BC, 160, -1.0, 0.45, 0, OVER2, 50), W([BC[0] - 4, BC[1]], 85, -0.2, 0.7, 1, T1, 46)]},
    {'from': T1, 'to': T2, 'hour': 11, 'keys': [W([15, 40], 900, 0.0, 0.6, 0, T1), W([15, 40], 620, 0.9, 0.85, 0, T2)]},
    {'from': T2, 'to': T3, 'hour': 12, 'keys': [W([0, 0], 520, -0.8, 0.5, 0, T2), W([0, 0], 380, 0.6, 0.85, 0, T3)]},
    # 造船所：組み上がる → 🐸ま🐸さん → 港（Kaiko/kosuke さん）→ クマ（ざーふさん）→ へさき（あゆむさん）
    {'from': T3, 'to': S1, 'hour': 13.0, 'shake': [[T3 + 3.0, T3 + 3.4, 0.9]], 'keys': [W(SH(0, 0), 70, AZ - 1.2, 0.85, 3, T3, 50), W(SH(0, 0), 40, AZ - 0.7, 0.98, 3, S1, 48)]},
    {'from': S1, 'to': S2, 'hour': 13.2, 'keys': [NEAR(SHIP_POS[GERO], S1, -9, -1, 5.0), NEAR(SHIP_POS[GERO], S2, -8, -3, 4.6)]},
    {'from': S2, 'to': S3, 'hour': 13.4, 'keys': [NEAR(SHIP_POS[KAIKO], S2, -9, -5, 5.5, fov=48), NEAR(SHIP_POS[KAIKO], S3, -8, -7, 5.0, fov=48)]},
    {'from': S3, 'to': S4, 'hour': 13.6, 'shake': [[S3 + 1.1, S3 + 1.4, 0.7]], 'keys': [W(SH(-13, -8), 24, AZ - 1.7, 1.12, 2.6, S3, 46), W(SH(-12, -8), 21, AZ - 2.0, 1.15, 2.4, S4, 46)]},
    {'from': S4, 'to': T4, 'hour': 13.8, 'keys': [NEAR(SHIP_POS[AYUMU], S4, 7.5, 6, 6.5, look_up=4.6, fov=46), NEAR(SHIP_POS[AYUMU], T4, 6.5, 4.5, 6.0, look_up=4.6, fov=46)]},
    # 大統領選：熱気球の前
    {'from': T4, 'to': T5, 'hour': 14.0, 'keys': [W([BAL[0] + 3.4, BAL[1] + 5.6], 13, 0.25, 1.2, 2.3, T4, 44), W([BAL[0] + 3.8, BAL[1] + 5.6], 12, -0.2, 1.2, 2.3, T5, 44)]},
    # 浜：コタつむりさんの、のろし → 滉太さんの石の顔 → 向こうの島へ（返事は来ない）
    {'from': T5, 'to': G1, 'hour': 14.6, 'keys': [NEAR(KOTA_AT, T5, 2.5, 11, 4.0, fov=50), NEAR(KOTA_AT, G1, 6.0, 10, 5.5, look_up=4.0, fov=52)]},
    {'from': G1, 'to': G2, 'hour': 14.8, 'keys': [NEAR(KOTA2_AT, G1, -4, 9.5, 2.6, look_up=1.6, fov=48), NEAR(KOTA2_AT, G2, 3, 9.0, 2.8, look_up=1.6, fov=48)]},
    {'from': G2, 'to': T6, 'hour': 15.0, 'keys': [CAM(ONSEN[0], ONSEN[1], 40.0, CB0[0], CB0[1], 7.0, G2, 50), CAM(ONSEN[0], ONSEN[1], 40.0, CB0[0], CB0[1], 7.0, T6, 22)]},
    # 熱気球で、確かめに：乗りこむ → 下から → かごの顔（かめしゃんさん・サクサクさん）
    {'from': T6, 'to': LIFT + 1.6, 'hour': 15.2, 'keys': [CB(T6, 6.0, 40, AZF + 2.6, 1.3, 50), CB(LIFT, 6.0, 36, AZF + 2.3, 1.3, 50), CB(LIFT + 1.6, 1.6, 36, AZF + 1.0, 2.0, 62)]},
    {'from': LIFT + 1.6, 'to': T7, 'hour': 15.3, 'keys': [CB(LIFT + 2.2, 2.6, 9, AZF + math.pi + 0.25, 1.42, 50), CB(T7, 2.6, 8, AZF + math.pi - 0.15, 1.45, 50)]},
    # 望遠：熱気球から、ジャングルの奥へ → 湯気の下に、お湯（温泉）
    {'from': T7, 'to': T8, 'hour': 15.6, 'keys': [
        CAM(ONSEN[0], ONSEN[1], 34.0, ONSEN[0] - DIRF[0] * 700, ONSEN[1] - DIRF[1] * 700, 96.0, T7, 14),
        CAM(ONSEN[0], ONSEN[1], 12.0, ONSEN[0] - DIRF[0] * 95, ONSEN[1] - DIRF[1] * 95, 62.0, T7 + 2.6, 28),
        CAM(ONSEN[0], ONSEN[1], 9.0, ONSEN[0] - DIRF[0] * 52, ONSEN[1] - DIRF[1] * 52, 40.0, T8, 30)]},
    # 次の質問：夕方の浜。石の顔の列と、海の向こうの島
    {'from': T8, 'to': T9, 'hour': 17.4, 'keys': [CAM(HEADS[2][0] + U[0] * 30, HEADS[2][1] + U[1] * 30, 6.0, HEADS[2][0] - U[0] * 16 + SIDE[0] * 4, HEADS[2][1] - U[1] * 16 + SIDE[1] * 4, 8.0, T8, 54),
                                                 CAM(HEADS[2][0] + U[0] * 30, HEADS[2][1] + U[1] * 30, 6.0, HEADS[2][0] - U[0] * 19 - SIDE[0] * 3, HEADS[2][1] - U[1] * 19 - SIDE[1] * 3, 9.0, T9, 54)]},
    # 締め：島へ（自分の名前で検索）
    {'from': T9, 'to': DUR, 'hour': 17.0, 'keys': [W([0, 20], 420, 0.7, 0.7, 0, T9, 46), W([10, 20], 520, 0.9, 0.66, 0, DUR, 46)]},
]

def star(i, a, b, text):
    return {'who': i, 'from': a, 'to': b, 'bubble': text} if inr(i) else None
stars = [x for x in [
    star(GERO, S1 + 0.1, S2 - 0.05, '爆速でみんなで巨大船作って行ってみる'),
    star(KAIKO, S2 + 0.1, S3 - 0.05, '本格的な港作りたい'),
    star(ZAF, S3 + 0.1, S4 - 0.05, '船でみんなで向かおう!熊も連れてこうや🐻'),
    star(AYUMU, S4 + 0.1, T4 - 0.05, '僕船操縦します'),
    star(PRES, T4 + 0.1, T4 + 1.8, '大統領選しませんか？？？？？'),
    star(CHURA, T4 + 1.85, T5 - 0.05, '大統領なりたいのが見え見えで草'),
    star(KOTA, T5 + 0.1, G1 - 0.05, 'のろしをあげて返事をするのも良いかも'),
    star(KOTA2, G1 + 0.1, G2 - 0.05, '石の顔を海岸に並べて、敵意がないことを伝える'),
    star(PAN, T6 + 0.1, LIFT + 0.2, '私も行きます！'),
    star(KAME, LIFT + 1.7, LIFT + 3.6, '探検隊として先行して僕が確認にいきます！'),
    star(SAKU, LIFT + 3.65, T7 - 0.05, 'もしかしたら火事かもしれないし…'),
] if x]
ROWS = [{'key': k, 'label': OPTS0[k], 'count': TALLY[k]} for k in OPTS0]
GOALS = [{'at': 600, 'label': '畑が一晩で実る'}, {'at': 750, 'label': '灯台が建つ'}, {'at': 1000, 'label': 'もこもこのひつじが流れ着く'},
         {'at': 1500, 'label': '熱気球がやってきた'}, {'at': 2000, 'label': '夜の海に、何かが光る'}, {'at': 2500, 'label': '浜に、大きな何かが…'}, {'at': 3000, 'label': '島の運命が、変わる'}]
LB = {'total': LIKES, 'max': 3000, 'goals': [{**g, 'label': '空から、何かがやってくる'} if g['at'] == 1500 else g for g in GOALS if 1500 <= g['at'] <= 2500]}  # 動画のバーは、正体を言う前なので予告の文のまま
Q = '向こうの島に着いたら、なにをしたい？'
LOW = 1330  # 吹き出しの出ている間の字幕（下）
overlay = {
    'banner': 'コメントで動く無人島　16日目',
    'bannerOff': [[0, HOOK], [T2, T3], [G2, T6], [T7, DUR]],
    'commenters': commenters,
    'names': {**{i: name_of(i) for i in people}, **{i: name_of(i) for i in SHIPMEN + RIDERS + A_VOTERS + SIGNALERS + [PRES, CHURA, KOTA, KOTA2] if inr(i)}},
    'noTag': PLACEHOLDER,
    'tagCycle': [],
    'titles': [{'text': '16日目', 'from': HOOK + 0.1, 'to': HOOK + 1.6}],
    'tagOnly': [{'from': T3 + 0.6, 'to': S1 - 0.1, 'who': A_VOTERS, 'size': 24},
                {'from': T5 + 0.1, 'to': G1 - 0.1, 'who': [i for i in SIGNALERS if inr(i)], 'size': 24}],
    'stars': stars,
    'tally': {'from': T2, 'to': T3, 'title': '昨日の質問　向こうの島から、のろし。どうする？', 'grow': [T2 + 0.2, T2 + 1.1], 'winner': 'A', 'winnerAt': T2 + 1.3, 'rows': ROWS},
    'likebars': [{**LB, 'from': 0.35, 'to': HOOK, 'from0': 1478, 'y': 1430}],
    'scope': [[T7 + 0.0, T8]],
    'images': [
        {'file': 'profile.png', 'from': T1, 'to': T2, 'w': 900, 'y': 600, 'tap': [0.24, 0.905], 'tapLabel': 'フォロー＆いいねで…'},
        {'file': 'profile.png', 'from': T9 + 0.1, 'to': DUR, 'w': 760, 'y': 1000, 'tap': [0.37, 0.78], 'tapLabel': 'ここから'},
    ],
    'captions': [
        {'text': 'きのうの影の正体は…', 'from': 0.05, 'to': 1.4, 'y': 300, 'size': 66},
        {'text': '熱気球！！', 'from': 1.4, 'to': HOOK, 'y': 300, 'size': 130, 'color': [255, 214, 74]},
        {'text': 'ここは、フォロワーだけが', 'from': HOOK + 0.05, 'to': OVER2, 'y': 330, 'size': 66},
        {'text': '住む無人島', 'from': HOOK + 0.05, 'to': OVER2, 'y': 430, 'size': 86, 'color': [255, 214, 74]},
        {'text': f'今日は、{n_arrive}人が流れ着いた', 'from': OVER2, 'to': T1, 'y': 1290, 'size': 66, 'color': [255, 214, 74]},
        {'text': f'島民 {n_all}人', 'from': OVER2 + 0.6, 'to': T1, 'y': 1390, 'size': 50},
        {'text': 'あなたも、次の動画で流れ着きます', 'from': T1 + 0.1, 'to': T2, 'y': 1400, 'size': 50, 'color': [255, 214, 74]},
        {'text': '大きな舟づくり、はじまる！', 'from': T3 + 0.2, 'to': S1, 'y': 330, 'size': 66, 'color': [255, 214, 74]},
        {'text': '港も、つくりはじめた', 'from': S2 + 1.0, 'to': S3, 'y': LOW, 'size': 54, 'color': [255, 214, 74]},
        {'text': 'クマも、丸太を運ぶ！', 'from': S3 + 0.8, 'to': S4, 'y': LOW, 'size': 54, 'color': [255, 214, 74]},
        {'text': 'ふたりは、仲良しに', 'from': T4 + 2.2, 'to': T5, 'y': LOW, 'size': 50, 'color': [255, 214, 74]},
        {'text': 'まずは、のろしで返事！', 'from': T5 + 1.0, 'to': G1, 'y': LOW, 'size': 56, 'color': [255, 214, 74]},
        {'text': '「敵じゃないよ」', 'from': G1 + 1.0, 'to': G2, 'y': LOW, 'size': 60, 'color': [255, 214, 74]},
        {'text': '向こうの島から、返事は…？', 'from': G2 + 0.1, 'to': G2 + 1.5, 'y': 330, 'size': 56},
        {'text': '…来ない', 'from': G2 + 1.6, 'to': T6, 'y': 330, 'size': 90, 'color': [255, 214, 74]},
        {'text': '熱気球で、確かめに行こう！', 'from': T6 + 0.2, 'to': LIFT + 1.6, 'y': LOW, 'size': 54, 'color': [255, 214, 74]},
        {'text': '熱気球からなら、はっきり見える', 'from': T7 + 0.1, 'to': T7 + 1.4, 'y': 300, 'size': 50},
        {'text': 'のろしの正体は…', 'from': T7 + 1.5, 'to': T7 + 2.7, 'y': 300, 'size': 64},
        {'text': '温泉の湯気！！', 'from': T7 + 2.7, 'to': T8, 'y': 300, 'size': 110, 'color': [255, 214, 74]},
        {'text': '向こうの島に、温泉があった', 'from': T7 + 3.2, 'to': T8, 'y': 1560 - 180, 'size': 50},
        {'text': '次の質問', 'from': T8 + 0.1, 'to': T9, 'y': 300, 'size': 64, 'color': [255, 214, 74]},
        {'text': '向こうの島に着いたら、', 'from': T8 + 0.3, 'to': T9, 'y': 430, 'size': 64},
        {'text': 'なにをしたい？', 'from': T8 + 0.3, 'to': T9, 'y': 530, 'size': 80},
        {'text': '自由にコメントしてね', 'from': T8 + 1.8, 'to': T9, 'y': 700, 'size': 56, 'color': [255, 214, 74]},
        {'text': 'みんなのコメントを、次の話で島に入れます！', 'from': T8 + 3.2, 'to': T9, 'y': 830, 'size': 44},
        {'text': 'いいと思ったコメントには♥を', 'from': T8 + 4.6, 'to': T9, 'y': 950, 'size': 44},
        {'text': 'あなたの島民は、いま何してる？', 'from': T9 + 0.1, 'to': DUR, 'y': 360, 'size': 58},
        {'text': '島をひらいて、自分の名前で検索！', 'from': T9 + 0.2, 'to': DUR, 'y': 460, 'size': 50, 'color': [255, 214, 74]},
    ],
    'smallTagsMax': 5,
}
# ナレーション：短く。どの文も、次の文の前に読み終わる長さの間（1文字およそ0.16秒）
narr = [
    {'at': 0.15, 'until': HOOK - 0.1, 'text': 'きのうの影は…熱気球！'},
    {'at': HOOK + 0.05, 'until': OVER2 + 0.2, 'text': 'ここは、フォロワーだけが住む無人島。'},
    {'at': OVER2 + 0.25, 'until': T1, 'text': f'今日は、{n_arrive}人が流れ着いた。'},
    {'at': T1 + 0.1, 'until': T2, 'text': 'フォローといいねで、あなたも。'},
    {'at': T2 + 0.3, 'until': T3, 'text': '昨日の一番人気は、A！'},
    {'at': T3 + 0.2, 'until': S1, 'text': '大きな舟づくり、はじまる！'},
    {'at': S2 + 1.0, 'until': S3, 'text': '港も、つくる！'},
    {'at': S3 + 0.8, 'until': S4, 'text': 'クマも、手伝う！'},
    {'at': T4 + 0.3, 'until': T4 + 1.8, 'text': '…大統領選？'},
    {'at': T5 + 0.3, 'until': G1, 'text': 'まずは、のろしで返事。'},
    {'at': G1 + 0.4, 'until': G2, 'text': '石の顔で、敵じゃないよ。'},
    {'at': G2 + 0.2, 'until': T6, 'text': '返事は…来ない。'},
    {'at': T6 + 0.3, 'until': LIFT + 1.6, 'text': '熱気球で、確かめに行こう！'},
    {'at': T7 + 0.2, 'until': T7 + 2.6, 'text': 'はっきり見える。のろしの正体は…'},
    {'at': T7 + 2.7, 'until': T8, 'text': '温泉の湯気だ！'},
    {'at': T8 + 0.3, 'until': T8 + 3.4, 'text': '向こうの島に着いたら、なにをしたい？'},
    {'at': T8 + 3.5, 'until': T9, 'text': '自由にコメントしてね。次の話で、島に入れます！'},
    {'at': T9 + 0.15, 'until': DUR, 'text': 'あなたの島民は、いま何してる？島で、名前を検索してみてね。'},
]
for n0 in narr:
    need = 0.16 * len([ch for ch in n0['text'] if ch not in '、。！？…「」 ']) + 0.2
    if need > (n0['until'] - n0['at']) * 1.25: print('!! ナレーションが長い:', n0['text'], round(need, 1), 's / 枠', round(n0['until'] - n0['at'], 1))
EXIST = json.load(open(os.path.join(HERE, '..', 'ep15', 'story', 'ep15.json'), encoding='utf-8'))['buildings'] + [
    {'id': 'hall-1', 'type': 'hall', 'name': 'みんなの集会所', 'x': 13.33, 'z': 18.67, 'rot': 0, 'builtDay': 15},
    {'id': 'treasures-1', 'type': 'treasures', 'name': '向こうの島のおみやげ', 'x': 13.33, 'z': 22.67, 'rot': 0, 'builtDay': 15},
]  # 小舟（boat-1）は、のろし・石の顔の場面の手前をふさぐので、動画では出さない
cast = list(dict.fromkeys(life + LOOKUP + arrivals[:len(spots)] + ship_people + A_VOTERS + plaza_crowd + beach_crowd + SHIPMEN + RIDERS + [x for x in [PRES, CHURA, KOTA, KOTA2] if inr(x)]))
cast = [i for i in cast if inr(i)]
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
td(GERO, 'shipyard', 'work', '「爆速でみんなで巨大船作って行ってみる」。造船所で、大きな舟を組み立てている')
td(KAIKO, 'shipyard', 'work', '「本格的な港作りたい」。造船所のとなりに、港の桟橋をつくりはじめた')
td(ZAF, 'shipyard', 'work', 'クマといっしょに、大きな舟の丸太を運んでいる。「熊も連れてこうや🐻」')
td(AYUMU, 'shipyard', 'cheer', '大きな舟ができたら、操縦する。へさきで待っている')
for i in A_VOTERS: td(i, 'shipyard', 'work', 'みんなで向こうの島へ行く大きな舟を、造船所で組み立てている')
td(KOTA, 'beach', 'idle', '浜でのろしを上げて、向こうの島に返事をした')
td(KOTA2, 'beach', 'cheer', '石の顔を浜にならべて「敵じゃないよ」と伝えた')
for i in SIGNALERS: td(i, 'beach', 'idle', '浜で、のろしと石の顔で返事をした。まずは、やりとりから')
td(PAN, 'balloon', 'cheer', '熱気球で向こうの島へ。のろしの正体は、温泉の湯気だった')
td(KAME, 'balloon', 'cheer', '「探検隊として先行して僕が確認にいきます！」。熱気球で、向こうの島の温泉を見つけた')
td(KINO, 'balloon', 'talk', '「少人数で行くのはどうですか？」。熱気球の少人数で、先に確かめてきた')
td(SAKU, 'balloon', 'talk', '「火事かもしれない」と思ったら、温泉の湯気だった')
td(NYA, 'balloon', 'cheer', '熱気球から、向こうの島をはっきり見た。温泉があった')
td(PRES, 'plaza', 'cheer', '熱気球の前で「大統領選しませんか？？？？？」と呼びかけている')
td(CHURA, 'plaza', 'talk', '大統領のとなりで「大統領なりたいのが見え見えで草」とツッコんでいる（仲良し）')
pwa = {'day': DAY, 'roster': ROSTER_PWA, 'today': today, 'missing': {}}
json.dump(pwa, open(os.path.join(HERE, 'story', 'ep16_pwa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
state = {
    'day': DAY,
    'likes': {'total': LIKES, 'max': 3000, 'goals': GOALS},
    'buildings_add': [
        {'id': 'balloon-1', 'type': 'balloon', 'name': '熱気球', 'x': round(BAL[0] / 3, 2), 'z': round(BAL[1] / 3, 2), 'rot': 0, 'builtDay': DAY,
         'note': '島のいいねが1500をこえて、空からやってきた熱気球（15日目の空の影の正体）。広場の上にロープでつないである。乗ると、海の向こうの島がはっきり見える。'},
        {'id': 'shipyard-1', 'type': 'shipyard', 'name': '造船所', 'x': round(SHIP[0] / 3, 2), 'z': round(SHIP[1] / 3, 2), 'rot': round(TH), 'builtDay': DAY,
         'note': '投票 A「大きな舟をつくって、みんなで向かう」で始まった、島民みんなで渡る大きな舟づくり。🐸ま🐸さんの「爆速で巨大船」、ざーふさんの「熊も連れてこうや」で、クマも丸太を運んでいる。'},
        {'id': 'pier-1', 'type': 'pier', 'name': '港の桟橋', 'x': round(PIER[0] / 3, 2), 'z': round(PIER[1] / 3, 2), 'rot': round(TH), 'builtDay': DAY,
         'note': 'Kaiko/kosuke さんの「本格的な港作りたい」で、造船所のとなりにつくりはじめた港の、最初の桟橋。'},
    ],
    'chronicle_add': {'day': DAY, 'title': '熱気球がやってきた。大きな舟づくり。のろしの正体は、温泉の湯気',
                      'text': f'{n_arrive}人が流れ着き、島民は{n_all}人に。空の影の正体は、島のいいね1500でやってきた熱気球だった。浜では大きな舟づくりと港づくりが始まった。のろしを上げ、石の顔を浜にならべて返事をしたが、返事は来ない。熱気球で確かめに行くと、向こうの島の「のろし」は、ジャングルの奥の温泉の湯気だった。',
                      'vote': {'question': '向こうの島から、のろし。どうする？', 'adopted': OPTS0['A'], 'note': '　'.join(f'{k} {TALLY[k]}件' for k in OPTS0) + '（B・C・D の案も、のろし・石の顔・やりとりとして実現）'}},
    'currentVote': {'id': 'vote-016-onsen', 'status': 'open', 'question': Q,
                    'description': '自由にコメントしてね。みんなの案を、次の話で島に入れます',
                    'options': []},
}
json.dump(state, open(os.path.join(HERE, 'story', 'ep16_state.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'arrivals': n_arrive, 'all': n_all, 'likes': LIKES, 'dur': DUR, 'ship': SHIP, 'pier': PIER, 'cast': len(cast), 'placeholder': len(PLACEHOLDER), 'stars': len(stars), 'stars_who': [name_of(s['who']) for s in stars]}, ensure_ascii=False))
