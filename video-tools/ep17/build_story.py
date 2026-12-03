#!/usr/bin/env python3
"""17日目の台本（約57秒）。運用メモ 5.7（物語の原則・追加の決まり・質問の形・豆知識コーナー）に合わせる。
  python3 video-tools/ep17/build_story.py
入力：ep17/input/comments.json・ep17/input/islanders.json（無ければ 16日目の名簿＋今日の漂着の仮の人（名札なし）で映像だけ作る）
流れ
  冒頭（1フレーム目）：大きな舟、完成！（いちばん大きな絵）→ 定型文 → 今日は18人 → リンク
  → 💡豆知識だよ！「木の舟は、なぜ水が入らない？」（黒板の断面図・島民が舟のそばで作業）
     竜骨と肋材 → 外板 → 槙肌（まいはだ） → 水でふくらんで、すき間がふさがる
     出どころ：槙肌＝ヒノキ・マキなどの内皮を砕いて繊維にしたもの。和船の板の継ぎ目に打ちこみ水漏れを防ぐ（国語辞典「槙肌」、和船の造船技術の解説）
              木材は水を吸うと膨らむ（木材の膨潤。木造船は進水後に板がふくらんで継ぎ目が締まる）
  → 出航 → 向こうの島へ → 到着
  → 「着いたら、なにをしたい？」のコメントをほぼ全部：温度を測る（ibu13・AK24）→ 大統領「本島に温泉引こ」・ざーふ「大統領作って何すんの」・つき「みんな平等に仲良く」
     → 温泉宿（コタつむり ほか）→ 更衣室（Rino・はなちゃん）→ 温泉卵（ku.ri・Kaori）→ 湯上り処（かめしゃん）→ みんなで温泉
  → 🐸ま🐸さんが露天風呂を掘ると…大きな壺 →「中身は、なんだろう？」（次の話で開けると、予想が全部入っている）
"""
import json, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE, 'story'), exist_ok=True)
C = json.load(open(os.path.join(HERE, 'input', 'comments.json'), encoding='utf-8'))
DAY = 17
NEW_NAMES = ['尾中洵太', 'かな San', 'Togo✌', '美柚', 'ゆら', 'C.S.', '森', 'りくまな', 'Saori', 'ゆうま', 'みっちー', 'あん', 'shibu-rin', 'dara dara', 'どい', 'm.haruto', '蓮', 'shusu']
ARRIVE_N = len(NEW_NAMES)  # 18（本人から 2026-12-03）
INPUT_ROSTER = os.path.join(HERE, 'input', 'islanders.json')
ROSTER_PWA = os.path.relpath(INPUT_ROSTER, os.path.join(HERE, 'story'))
if os.path.exists(INPUT_ROSTER):
    R = json.load(open(INPUT_ROSTER, encoding='utf-8')); PLACEHOLDER = []
    ALL_N = len(R['islanders'])
else:
    R = json.load(open(os.path.join(HERE, '..', 'ep16', 'input', 'islanders.json'), encoding='utf-8'))
    ALL_N = len(R['islanders']) + ARRIVE_N
    cols = ['#d9503f', '#2fa39a', '#e0a13a', '#4a90d9', '#8e6cc8', '#5aa64a', '#e86aa0']
    PLACEHOLDER = [f'zz17arrive{k:02d}' for k in range(ARRIVE_N)]
    for k, i in enumerate(PLACEHOLDER):
        R['islanders'].append({'id': i, 'name': '', 'joinedDay': DAY, 'since': '2026-12-03', 'home': 'beach', 'job': ['探検家', '大工', '料理人', '漁師', '農家'][k % 5], 'color': cols[k % 7]})
VIDEO_ROSTER = os.path.join(HERE, 'story', 'roster_video.json')
json.dump(R, open(VIDEO_ROSTER, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
ROSTER_REL = os.path.relpath(VIDEO_ROSTER, os.path.join(HERE, 'story'))
ROSTER = {p['id']: p for p in R['islanders']}
inr = lambda i: bool(i) and i in ROSTER
LIKES = int(C['post'].get('likesTotal') or 0)
rnd = random.Random(17)
cm = [c for c in C['comments'] if c.get('userId') and c['userId'] != 'eiei_mus']
people = {c['userId']: c for c in sorted(cm, key=lambda c: c.get('at') or '')}
def name_of(i):
    n = (people.get(i, {}).get('name') or '').strip() or ROSTER.get(i, {}).get('name') or i
    ok = sum(1 for ch in n if ch.isascii() and ch.isalnum() or '぀' <= ch <= 'ヿ' or '一' <= ch <= '鿿')
    return n if ok >= max(1, len(n) // 2) else i

IBU, AK, PRES, ZAF, TSUKI = 'ibu131313', 'akrfjmt417', 'mujintoudaitouryou', 'guernica.0712', 'tsuki5747'
KOTA, RINO, HANA, KURI, KAORI, KAME, GERO = 'kota_chumuri', 'rino._.15', 'gamisan71', 'ku.riku310', 'onyankopunch', 'kamesyan_09', 'marumegane4'
AYUMU = 'ayu.mu__8890'
INN_PEOPLE = [i for i in ['moose.85881582', 'harumakigohan3', 'aosuke_0308', 'yuyuka14', 'wolf.ryu.127', 'sykyu_77', 'fuyutako', 'ok.yuu_320'] if inr(i)]
BATHERS = [i for i in ['ryuji_111', 'squirrel.8193765', 'ko.m06616', 'rio.y0107', 'pa_n1225', 'lx_0ta526', '_a9yk_2sub', '_harutography_', 'inkya_2014', 'shusuke138'] if inr(i)]
NAMED = [i for i in [IBU, AK, PRES, ZAF, TSUKI, KOTA, RINO, HANA, KURI, KAORI, KAME, GERO, AYUMU] if inr(i)]
arrivals = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY]
special = set(NAMED) | set(INN_PEOPLE) | set(BATHERS)
older = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) < DAY and p['id'] not in special]
rnd.shuffle(older)

# ---- 場所 ----
BC = [236.0, 124.0]
U = [0.743, -0.669]; SIDE = [0.669, 0.743]
SHORE = [286.0, 62.0]
TH = math.degrees(math.atan2(U[0], U[1]))
ON = lambda d, s: [round(SHORE[0] + U[0] * d + SIDE[0] * s, 1), round(SHORE[1] + U[1] * d + SIDE[1] * s, 1)]
SHIP = ON(-11, -10)
SH = lambda a, s: [round(SHIP[0] + U[0] * a + SIDE[0] * s, 1), round(SHIP[1] + U[1] * a + SIDE[1] * s, 1)]
LAND = [1683.4, -1194.0]
ON2 = [1890.0 - 0.42 * 420, -1380.0 - 0.2 * 420]     # 向こうの島の温泉
OS = lambda dx, dz: [round(ON2[0] + dx, 1), round(ON2[1] + dz, 1)]
INN = OS(0, -16)                                       # 温泉宿（お湯の北。正面はお湯）
JAR = OS(13, 6)
LIFE = json.load(open(os.path.join(HERE, '..', 'ep14', 'life_spots.json')))
BEACH = json.load(open(os.path.join(HERE, '..', 'ep7', 'beach_spots.json')))
spots = [list(b) for b in BEACH]; rnd.shuffle(spots)

groups = [{'name': 'south', 'type': 'line', 'spot': [0, 0], 'face': [0, 1], 'members': []}]
acts = [{'who': '*', 't': 0, 'anim': 'idle', 'face': 'front'}]
A = acts.append
# ---- 時刻 ----
HOOK, OVER2, T1, T2 = 3.0, 5.4, 7.6, 9.6     # 舟の完成 → 島全体 → 漂着 → リンク
T3 = T2 + 12.4                                # 22.0 豆知識だよ！（〜） → 出航
K1, K2, K3, K4 = T2 + 2.8, T2 + 5.0, T2 + 7.2, T2 + 9.6   # 断面図の4段
V1, V2, T4 = T3 + 2.4, T3 + 4.4, T3 + 6.6     # 出航 → 海 → 到着 → 28.6 温泉
F1, F2, F3, F4, F5, F6, F7, F8, F9 = [T4 + k * 1.9 for k in range(9)]  # 温度 → 大統領 → ざーふ → つき → 温泉宿 → 更衣室 → 温泉卵 → 湯上り処 → みんなで温泉
T5 = F9 + 2.6                                 # 48.3 露天風呂を掘ると…壺
T6 = T5 + 5.0                                 # 53.3 締め
DUR = T6 + 4.6                                # 57.9

# ---- 冒頭：完成した舟のまわりで、みんな大よろこび ----
crowd = older[:90]
for k, i in enumerate(crowd):
    side = 1 if k % 2 else -1
    a = -12 + (k // 2 % 15) * 1.7
    s = side * (8.5 + (k // 30) * 2.0)
    x, z = SH(a, s)
    A({'who': i, 't': 0, 'at': [x, z], 'anim': 'cheer' if k % 3 else 'shock', 'face': {'at': SH(a, 0)}, 'hide': False})
    A({'who': i, 't': HOOK, 'hide': True})
PLACES = [('plaza', ['cheer', 'idle']), ('stage', ['cheer', 'idle']), ('dorm', ['sit', 'idle']), ('ranch', ['work', 'idle']), ('cafe', ['eat', 'sit', 'talk']),
          ('shops', ['talk', 'idle', 'cheer']), ('field', ['work']), ('bear', ['idle', 'cheer']), ('hut', ['sit', 'work']), ('work', ['work']),
          ('light', ['idle', 'cheer']), ('cove', ['work', 'sit']), ('forest', ['work', 'idle'])]
life = older[90:470]
for k, i in enumerate(life):
    place, anims = PLACES[k % len(PLACES)]
    pts = LIFE[place]; x, z = pts[(k // len(PLACES)) % len(pts)]
    x += rnd.uniform(-0.8, 0.8); z += rnd.uniform(-0.8, 0.8)
    A({'who': i, 't': 0, 'hide': True})
    A({'who': i, 't': HOOK, 'at': [x, z], 'anim': anims[k % len(anims)], 'face': {'at': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)]}, 'hide': False})
    A({'who': i, 't': OVER2, 'hide': True})
    A({'who': i, 't': T6, 'at': [x, z], 'anim': anims[k % len(anims)], 'face': {'at': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)]}, 'hide': False})
for k, i in enumerate(arrivals[:len(spots)]):
    x, z = spots[k]
    A({'who': i, 't': 0, 'hide': True})
    A({'who': i, 't': OVER2, 'at': [x, z], 'anim': 'sleep' if k % 3 else 'sit', 'face': 'front', 'hide': False})
    A({'who': i, 't': OVER2 + 0.7 + (k % 7) * 0.1, 'anim': 'cheer' if k % 2 else 'idle'})
    A({'who': i, 't': T1, 'hide': True})

# ---- 豆知識：舟のそばで作業する島民（竜骨・板・槙肌） ----
WORKERS = [i for i in [GERO, AYUMU, RINO, ZAF] if inr(i)] + older[470:486]
for k, i in enumerate(WORKERS):
    side = 1 if k % 2 else -1
    a = -9 + (k // 2) * 2.2
    x, z = SH(a, side * 6.4)
    A({'who': i, 't': T2, 'at': [x, z], 'anim': 'work', 'face': {'at': SH(a, 0)}, 'hide': False})
    A({'who': i, 't': T3, 'hide': True})

# ---- 出航：舟に乗る（へさきに、あゆむさん） ----
SHIP_SEA = [SHIP[0], SHIP[1]]
ship_path = [[0, *SHIP_SEA, 0.95], [T3 + 0.3, *SHIP_SEA, 0.95], [V1, SHIP[0] + U[0] * 40, SHIP[1] + U[1] * 40, 0.4],
             [V2, SHIP[0] + U[0] * 420, SHIP[1] + U[1] * 420, 0.4], [V2 + 0.01, LAND[0] - U[0] * 70, LAND[1] - U[1] * 70, 0.4],
             [T4, LAND[0] - U[0] * 16, LAND[1] - U[1] * 16, 0.4], [DUR, LAND[0] - U[0] * 16, LAND[1] - U[1] * 16, 0.4]]
def spos(t):
    P = ship_path; k = 0
    while k < len(P) - 2 and t > P[k + 1][0]: k += 1
    a, b = P[k], P[k + 1]
    u = max(0, min(1, (t - a[0]) / max(0.01, b[0] - a[0]))); u = u * u * (3 - 2 * u)
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]
deck = older[486:520]
for k, i in enumerate(([AYUMU] if inr(AYUMU) else []) + deck):
    along = 11.0 if k == 0 else -9 + (k % 12) * 1.5
    lat = 0 if k == 0 else (-1.6 if (k // 12) % 2 else 1.6)
    ox, oz = U[0] * along + SIDE[0] * lat, U[1] * along + SIDE[1] * lat
    A({'who': i, 't': T3, 'balloon': True, 'seat': [round(ox, 2), round(oz, 2), 4.3], 'anim': 'cheer', 'face': {'at': [LAND[0] + 300 * U[0], LAND[1] + 300 * U[1]]}, 'hide': False})
    A({'who': i, 't': T4, 'hide': True})

# ---- 向こうの島：温泉のまわり ----
def at(i, t, p, anim, face=None):
    if inr(i): A({'who': i, 't': t, 'at': p, 'anim': anim, 'face': {'at': face or ON2}, 'hide': False})
for i in NAMED + INN_PEOPLE + BATHERS:
    if inr(i): A({'who': i, 't': 0, 'hide': True}) if i not in WORKERS else None
at(IBU, F1, OS(-6.0, 4.6), 'work'); at(AK, F1, OS(-8.0, 5.6), 'idle')
at(PRES, F2, OS(2.0, 7.0), 'cheer', OS(2.0, 20)); at(ZAF, F3, OS(5.0, 8.2), 'shock', OS(2.0, 7.0)); at(TSUKI, F4, OS(-1.4, 8.4), 'cheer', OS(2.0, 7.0))
at(KOTA, F5, OS(-3.0, -8.0), 'cheer', INN)
for k, i in enumerate(INN_PEOPLE): at(i, F5, OS(-9 + k * 2.4, -9.0 + (k % 2) * 1.2), 'work' if k % 2 else 'cheer', INN)
at(RINO, F6, OS(7.0, -4.0), 'cheer'); at(HANA, F6, OS(8.8, -2.6), 'talk')
at(KURI, F7, OS(-6.6, -2.4), 'work'); at(KAORI, F7, OS(-8.4, -1.0), 'cheer')
at(KAME, F8, OS(5.2, -9.6), 'eat', INN)
BATH = [OS(dx, dz) for dx, dz in [(-2.6, -1.4), (-0.8, -1.8), (1.0, -1.6), (2.8, -1.2), (-2.4, 0.6), (-0.6, 1.0), (1.2, 0.8), (3.0, 0.4), (-1.6, 2.2), (0.4, 2.4), (2.2, 2.0), (-3.4, -0.4)]]
bath_people = [i for i in [RINO, HANA, TSUKI, KOTA, PRES, ZAF] + BATHERS if inr(i)][:len(BATH)]
for k, i in enumerate(bath_people):
    A({'who': i, 't': F9, 'at': {'xz': BATH[k], 'up': -0.9}, 'anim': 'cheer' if k % 3 == 0 else 'sit', 'face': 'front', 'hide': False})
for i in [IBU, AK, KURI, KAORI, KAME] + INN_PEOPLE:
    if inr(i) and i not in bath_people: A({'who': i, 't': F9, 'anim': 'cheer', 'face': {'at': ON2}})
at(GERO, T5, OS(10.0, 4.0), 'work', JAR)
for i in NAMED + INN_PEOPLE + BATHERS:
    if inr(i): A({'who': i, 't': T6, 'hide': True})
if inr(GERO): A({'who': GERO, 't': T5 + 2.2, 'anim': 'shock'})

# ---- 小道具 ----
props3d = [
    {'type': 'build', 'kind': 'bigship', 'at': SHIP, 'rot': TH, 't0': -1, 't1': -0.5, 'show': 0, 'hide': T3 + 0.3},
    {'type': 'balloon', 'kind': 'bigshipsea', 'rot': TH, 'at': SHIP, 'path': ship_path, 'show': T3 + 0.3, 'hide': DUR + 1},
    {'type': 'beast', 'at': SH(-14, -11), 'path': [[0, *SH(-14, -11)], [DUR, *SH(-14, -11)]], 'carry': False, 'show': T2, 'hide': T3},
    {'type': 'build', 'kind': 'inn', 'at': INN, 'rot': 0, 't0': F5 + 0.1, 't1': F5 + 1.5, 'show': F5},
    {'type': 'beast', 'at': OS(-11, 3), 'path': [[0, *OS(-11, 3)], [DUR, *OS(-11, 3)]], 'show': F7, 'hide': T6},
    {'type': 'build', 'kind': 'jar', 'at': JAR, 'rot': 0, 't0': T5 + 0.8, 't1': T5 + 2.2, 'show': T5 + 0.7},
]
props = [{'type': 'heart', 'from': {'rel': i, 'up': 3.6}, 't0': F4 + 0.6, 't1': F4 + 0.61, 't2': F5, 'size': 1.0, 'phase': k * 0.4} for k, i in enumerate([TSUKI, PRES, ZAF]) if inr(i)]

# ---- カメラ ----
W = lambda look, dist, az, pol, up, t, fov=44: {'t': t, 'look': look, 'dist': dist, 'az': az, 'pol': pol, 'up': up, 'frame': 'south', 'fov': fov}
AZ = math.atan2(-U[0], -U[1])
def SP(t, dist, az, pol, up, fov=46):
    x, z, y = spos(t)
    return W([round(x, 1), round(z, 1)], dist, az, pol, up, t, fov)
camera = [
    # 1フレーム目：完成した大きな舟を、へさきの下から見上げる
    {'from': 0, 'to': HOOK, 'hour': 10.0, 'shake': [[0, 0.4, 0.8]], 'keys': [W(SH(12, 0), 30, AZ + math.pi - 0.6, 1.85, 8, 0, 60), W(SH(4, 0), 30, AZ + math.pi - 1.2, 1.7, 7, 1.6, 54), W(SH(0, 0), 46, AZ - 2.0, 1.25, 6, HOOK, 50)]},
    {'from': HOOK, 'to': T1, 'hour': 10.5, 'shake': [[OVER2 - 0.1, OVER2 + 0.3, 1.0]], 'keys': [
        W([0, 20], 330, 0.9, 0.62, 0, HOOK, 50), W([20, 30], 470, 1.25, 0.58, 0, OVER2 - 0.15, 48), W(BC, 160, -1.0, 0.45, 0, OVER2, 50), W([BC[0] - 4, BC[1]], 85, -0.2, 0.7, 1, T1, 46)]},
    {'from': T1, 'to': T2, 'hour': 11, 'keys': [W([15, 40], 900, 0.0, 0.6, 0, T1), W([15, 40], 620, 0.9, 0.85, 0, T2)]},
    # 豆知識：舟の横で作業する島民（画面の下）。上は黒板
    {'from': T2, 'to': T3, 'hour': 12, 'keys': [W(SH(-2, 0), 30, AZ - 1.57, 1.05, 13, T2, 46), W(SH(2, 0), 30, AZ - 1.35, 1.05, 13, T3, 46)]},
    # 出航 → 海 → 到着
    {'from': T3, 'to': V1, 'hour': 13, 'shake': [[T3 + 0.3, T3 + 0.8, 0.9]], 'keys': [SP(T3, 50, AZ - 1.9, 1.2, 6), SP(V1, 44, AZ - 2.4, 1.15, 6)]},
    {'from': V1, 'to': V2, 'hour': 13.5, 'keys': [SP(V1 + 0.05, 34, AZ - 0.5, 1.15, 8, 52), SP(V2, 30, AZ + 0.3, 1.2, 8, 52)]},
    {'from': V2, 'to': T4, 'hour': 14, 'keys': [SP(V2 + 0.02, 60, AZ + 0.6, 1.25, 6, 50), SP(T4, 70, AZ + 0.2, 1.2, 6, 50)]},
    # 温泉
    {'from': T4, 'to': F2, 'hour': 14.5, 'keys': [W(OS(-6, 4.6), 13, AZ + 2.4, 1.2, 2.4, T4, 46), W(OS(-6, 4.6), 12, AZ + 2.1, 1.2, 2.4, F2, 46)]},
    {'from': F2, 'to': F5, 'hour': 14.8, 'keys': [W(OS(2.0, 7.6), 14, 0.15, 1.2, 2.4, F2, 46), W(OS(2.0, 7.6), 13, -0.2, 1.2, 2.4, F5, 46)]},
    {'from': F5, 'to': F6, 'hour': 15.0, 'shake': [[F5 + 1.3, F5 + 1.6, 0.8]], 'keys': [W(OS(-1, -12), 30, -1.2, 1.1, 3, F5, 48), W(OS(-1, -12), 27, -1.5, 1.1, 3, F6, 48)]},
    {'from': F6, 'to': F7, 'hour': 15.2, 'keys': [W(OS(8, -3.2), 12, 0.9, 1.2, 2.4, F6, 46), W(OS(8, -3.2), 11, 0.6, 1.2, 2.4, F7, 46)]},
    {'from': F7, 'to': F8, 'hour': 15.4, 'keys': [W(OS(-7.5, -1.6), 16, -0.2, 1.08, 2.4, F7, 46), W(OS(-7.5, -1.6), 15, 0.1, 1.08, 2.4, F8, 46)]},
    {'from': F8, 'to': F9, 'hour': 15.6, 'keys': [W(OS(5.2, -9.6), 15, 0.9, 1.08, 2.4, F8, 46), W(OS(5.2, -9.6), 14, 0.7, 1.08, 2.4, F9, 46)]},
    {'from': F9, 'to': T5, 'hour': 16.0, 'keys': [W(OS(0, 0), 26, 0.3, 1.0, 1.5, F9, 50), W(OS(0, 0), 20, -0.3, 1.05, 1.5, T5, 50)]},
    {'from': T5, 'to': T6, 'hour': 16.6, 'shake': [[T5 + 2.0, T5 + 2.4, 1.0]], 'keys': [W(OS(11, 5), 16, 0.9, 1.15, 2.4, T5, 46), W(JAR, 11, 0.5, 1.2, 2.2, T5 + 2.4, 44), W(JAR, 9, 0.2, 1.22, 2.2, T6, 42)]},
    {'from': T6, 'to': DUR, 'hour': 17.0, 'keys': [W([0, 20], 420, 0.7, 0.7, 0, T6, 46), W([10, 20], 520, 0.9, 0.66, 0, DUR, 46)]},
]
def star(i, a, b, text): return {'who': i, 'from': a, 'to': b, 'bubble': text} if inr(i) else None
stars = [x for x in [
    star(IBU, F1 + 0.1, F2 - 0.05, 'まずは安全第一に、温度を測った方が良さそう🌡️'),
    star(PRES, F2 + 0.1, F3 - 0.05, 'これは本島に温泉引こ！！！'),
    star(ZAF, F3 + 0.1, F4 - 0.05, '大統領作って何すんの'),
    star(TSUKI, F4 + 0.1, F5 - 0.05, 'みんな平等に仲良くしようよ！'),
    star(KOTA, F5 + 0.1, F6 - 0.05, '温泉宿作りたいね♨️温泉大好き❤'),
    star(RINO, F6 + 0.1, F7 - 0.05, '温泉の周りに女子用男子用の更衣室を作りましょ'),
    star(KURI, F7 + 0.1, F8 - 0.05, '温泉卵の特産品作りましょう！'),
    star(KAME, F8 + 0.1, F9 - 0.05, '湯上り処を作って、温泉まんじゅうと冷たい緑茶を用意したいです！'),
    star(GERO, T5 + 0.1, T5 + 2.0, '近辺も温泉あたるかもしれないからほって、いろんな露天風呂作りたい'),
] if x]
GOALS = [{'at': 600, 'label': '畑が一晩で実る'}, {'at': 750, 'label': '灯台が建つ'}, {'at': 1000, 'label': 'もこもこのひつじが流れ着く'},
         {'at': 1500, 'label': '熱気球がやってきた'}, {'at': 2000, 'label': '夜の海に、何かが光る'}, {'at': 2500, 'label': '空に、何かが…'}, {'at': 3000, 'label': '島の運命が、変わる'}]
LOW = 1330
BY = 300  # 黒板の中の文字の高さ
overlay = {
    'banner': 'コメントで動く無人島　17日目',
    'bannerOff': [[0, HOOK], [T2, T3], [T5 + 2.2, DUR]],
    'commenters': {},
    'names': {**{i: name_of(i) for i in people}, **{i: name_of(i) for i in NAMED + INN_PEOPLE + BATHERS if inr(i)}},
    'noTag': PLACEHOLDER,
    'tagCycle': [],
    'titles': [{'text': '17日目', 'from': HOOK + 0.1, 'to': HOOK + 1.6, 'y': 700}],  # 定型文（上）と重ならない高さ
    'tagOnly': [{'from': T2 + 0.4, 'to': T3, 'who': [i for i in WORKERS if i in NAMED], 'size': 26},
                {'from': T4 + 0.1, 'to': F2, 'who': [i for i in [AK] if inr(i)], 'size': 26},
                {'from': F5 + 1.6, 'to': F6, 'who': INN_PEOPLE, 'size': 24},
                {'from': F6 + 0.1, 'to': F7, 'who': [i for i in [HANA] if inr(i)], 'size': 26},
                {'from': F7 + 0.1, 'to': F8, 'who': [i for i in [KAORI] if inr(i)], 'size': 26},
                {'from': F9 + 0.1, 'to': T5, 'who': bath_people, 'size': 24}],
    'stars': stars,
    'boards': [{'from': T2, 'to': T3, 'steps': [K1, K2, K3, K4]}],
    'likebars': [{'total': LIKES, 'max': 3000, 'goals': [g for g in GOALS if 2000 <= g['at'] <= 3000], 'from': T1 + 0.1, 'to': T2, 'from0': 1583, 'y': 1500}],
    'images': [
        {'file': 'profile.png', 'from': T1, 'to': T2, 'w': 900, 'y': 560, 'tap': [0.24, 0.905], 'tapLabel': 'フォロー＆いいねで…'},
        {'file': 'profile.png', 'from': T6 + 0.1, 'to': DUR, 'w': 760, 'y': 1000, 'tap': [0.37, 0.78], 'tapLabel': 'ここから'},
    ],
    'captions': [
        {'text': '大きな舟、', 'from': 0.05, 'to': HOOK, 'y': 250, 'size': 80},
        {'text': '完成！！', 'from': 0.6, 'to': HOOK, 'y': 420, 'size': 130, 'color': [255, 214, 74]},
        {'text': 'ここは、フォロワーだけが', 'from': HOOK + 0.05, 'to': OVER2, 'y': 290, 'size': 66},
        {'text': '住む無人島', 'from': HOOK + 0.05, 'to': OVER2, 'y': 445, 'size': 86, 'color': [255, 214, 74]},
        {'text': f'今日は、{ARRIVE_N if PLACEHOLDER else len(arrivals)}人が流れ着いた', 'from': OVER2, 'to': T1, 'y': 1290, 'size': 66, 'color': [255, 214, 74]},
        {'text': f'島民 {ALL_N}人', 'from': OVER2 + 0.6, 'to': T1, 'y': 1390, 'size': 50},
        {'text': 'あなたも、次の動画で流れ着きます', 'from': T1 + 0.1, 'to': T2, 'y': 1380, 'size': 48, 'color': [255, 214, 74]},
        # 豆知識（黒板の中）
        {'text': '木の舟は、なぜ水が入らない？', 'from': T2 + 0.3, 'to': T3, 'y': BY + 10, 'size': 54, 'color': [255, 255, 255]},
        {'text': '① 竜骨（りゅうこつ）は、船の背骨', 'from': K1, 'to': K2, 'y': BY + 130, 'size': 46, 'color': [255, 214, 74]},
        {'text': '船底を通る太い材木に、肋材を組む', 'from': K1 + 0.3, 'to': K2, 'y': BY + 205, 'size': 40},
        {'text': '② 外板（がいはん）を張る', 'from': K2, 'to': K3, 'y': BY + 130, 'size': 46, 'color': [255, 214, 74]},
        {'text': '肋材の外側に、板を何枚も重ねる', 'from': K2 + 0.3, 'to': K3, 'y': BY + 205, 'size': 40},
        {'text': '③ すき間に「槙肌（まいはだ）」', 'from': K3, 'to': K4, 'y': BY + 130, 'size': 46, 'color': [255, 214, 74]},
        {'text': 'ヒノキなどの木の皮の繊維を打ちこむ', 'from': K3 + 0.3, 'to': K4, 'y': BY + 205, 'size': 40},
        {'text': '④ 水にぬれると、ふくらむ', 'from': K4, 'to': T3, 'y': BY + 130, 'size': 46, 'color': [255, 214, 74]},
        {'text': '木と繊維がふくらんで、すき間がふさがる', 'from': K4 + 0.3, 'to': T3, 'y': BY + 205, 'size': 40},
        {'text': '出航！！', 'from': T3 + 0.3, 'to': V1, 'y': 320, 'size': 120, 'color': [255, 214, 74]},
        {'text': '向こうの島へ', 'from': V1 + 0.1, 'to': V2, 'y': 320, 'size': 70},
        {'text': '到着！', 'from': V2 + 0.4, 'to': T4, 'y': 320, 'size': 110, 'color': [255, 214, 74]},
        {'text': 'みんなの「やりたい」を、ぜんぶ！', 'from': V2 + 0.9, 'to': T4, 'y': LOW, 'size': 50},
        {'text': 'まずは、お湯の温度を確かめる', 'from': F1 + 0.6, 'to': F2, 'y': LOW, 'size': 48, 'color': [255, 214, 74]},
        {'text': '温泉宿、できた！', 'from': F5 + 1.4, 'to': F6, 'y': LOW, 'size': 60, 'color': [255, 214, 74]},
        {'text': '温泉卵も、名物に', 'from': F7 + 0.6, 'to': F8, 'y': LOW, 'size': 52, 'color': [255, 214, 74]},
        {'text': 'みんなで、温泉！', 'from': F9 + 0.1, 'to': T5, 'y': 330, 'size': 90, 'color': [255, 214, 74]},
        {'text': '…掘ったら、何か出てきた！', 'from': T5 + 2.1, 'to': T5 + 3.2, 'y': LOW, 'size': 54},
        {'text': '大きな壺。', 'from': T5 + 3.2, 'to': T6, 'y': 280, 'size': 80},
        {'text': '中身は、なんだろう？', 'from': T5 + 3.4, 'to': T6, 'y': 430, 'size': 90, 'color': [255, 214, 74]},
        {'text': 'コメントしてね', 'from': T5 + 3.8, 'to': T6, 'y': LOW, 'size': 60},
        {'text': 'あなたの島民は、いま何してる？', 'from': T6 + 0.1, 'to': DUR, 'y': 360, 'size': 58},
        {'text': '島をひらいて、自分の名前で検索！', 'from': T6 + 0.2, 'to': DUR, 'y': 460, 'size': 50, 'color': [255, 214, 74]},
    ],
    'smallTagsMax': 5,
}
narr = [
    {'at': 0.15, 'until': HOOK, 'text': '大きな舟、ついに完成！'},
    {'at': HOOK + 0.05, 'until': OVER2 + 0.2, 'text': 'ここは、フォロワーだけが住む無人島。'},
    {'at': OVER2 + 0.25, 'until': T1, 'text': f'今日は、{ARRIVE_N if PLACEHOLDER else len(arrivals)}人が流れ着いた。'},
    {'at': T1 + 0.1, 'until': T2, 'text': 'フォローといいねで、あなたも。'},
    {'at': T2 + 0.2, 'until': K1, 'text': '豆知識だよ！木の舟は、なぜ水が入らない？'},
    {'at': K1 + 0.1, 'until': K2, 'text': '竜骨は、船の背骨。肋材を組む。'},
    {'at': K2 + 0.1, 'until': K3, 'text': '外側に、板を何枚も張る。'},
    {'at': K3 + 0.1, 'until': K4, 'text': 'すき間に、槙肌を打ちこむ。'},
    {'at': K4 + 0.1, 'until': T3, 'text': '水にぬれると、ふくらんで、すき間がふさがる！'},
    {'at': T3 + 0.3, 'until': V1, 'text': '出航！'},
    {'at': V1 + 0.1, 'until': V2, 'text': '向こうの島へ！'},
    {'at': V2 + 0.4, 'until': T4, 'text': '到着！'},
    {'at': F1 + 0.6, 'until': F2, 'text': '温度を確かめる。'},
    {'at': F5 + 0.6, 'until': F6, 'text': '温泉宿、できた！'},
    {'at': F7 + 0.6, 'until': F8, 'text': '温泉卵も、名物に。'},
    {'at': F9 + 0.1, 'until': T5, 'text': 'みんなで、温泉！'},
    {'at': T5 + 2.1, 'until': T5 + 3.3, 'text': '何か出てきた！'},
    {'at': T5 + 3.3, 'until': T6 + 0.1, 'text': '中身は、なんだろう？'},
    {'at': T6 + 0.15, 'until': DUR, 'text': 'あなたの島民は、いま何してる？島で、名前を検索してみてね。'},
]
for n0 in narr:
    need = 0.16 * len([ch for ch in n0['text'] if ch not in '、。！？…「」 ']) + 0.2
    if need > (n0['until'] - n0['at']) * 1.25: print('!! ナレーションが長い:', n0['text'], round(need, 1), 's / 枠', round(n0['until'] - n0['at'], 1))
EXIST = json.load(open(os.path.join(HERE, '..', 'ep16', 'story', 'ep16.json'), encoding='utf-8'))['buildings'] + [
    {'id': 'balloon-1', 'type': 'balloon', 'name': '熱気球', 'x': -4.0, 'z': -2.0, 'rot': 0, 'builtDay': 16},
    {'id': 'pier-1', 'type': 'pier', 'name': '港の桟橋', 'x': round(ON(-8, 12)[0] / 3, 2), 'z': round(ON(-8, 12)[1] / 3, 2), 'rot': round(TH), 'builtDay': 16},
]
cast = list(dict.fromkeys(crowd + life + arrivals[:len(spots)] + WORKERS + deck + NAMED + INN_PEOPLE + BATHERS))
cast = [i for i in cast if inr(i)]
story = {
    'title': '17日目', 'roster': ROSTER_REL, 'day': DAY, 'fps': 24, 'duration': DUR, 'hour': 10,
    'baseTime': '2026-12-03T09:00:00+09:00', 'base': {'name': '中央の広場', 'x': 0, 'z': 5, 'decidedDay': 2},
    'forestRoad': {'points': [[-74, -22], [-128, -34]], 'need': 300, 'startDay': 4, 'label': '光の場所', 'open': True},
    'toolAge': 'stone', 'clearings': [{'x0': -132, 'x1': -86, 'z0': -62, 'z1': 22, 'day': 6}, {'x0': 29, 'x1': 67, 'z0': -28, 'z1': 8, 'day': 11}, {'x0': -20, 'x1': 32, 'z0': 54, 'z1': 72, 'day': 13}, {'x0': 28, 'x1': 52, 'z0': 46, 'z1': 70, 'day': 15}],
    'buildings': EXIST, 'cast': cast,
    'groups': groups, 'acts': acts, 'props': props, 'props3d': props3d, 'camera': camera,
    'overlay': overlay, 'override': {}, 'cutaway': {'radius': 1.6}, 'farSmokeFrom': 0,
    'audio': {'narration': narr, 'bgm': {'volume': 0.18}, 'speed': 1.15},
    'cover': {'at': 1.6, 'day': f'{DAY}日目', 'lines': ['大きな舟、', '完成！！']},
}
json.dump(story, open(os.path.join(HERE, 'story', 'ep17.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
today = []
def td(i, p, anim, text, roam=0, up=None):
    # 向こうの島の温泉のまわり（動画と同じ場所）。roam：そのまわりを自由に歩く半径
    if inr(i) and i not in PLACEHOLDER:
        today.append({'id': i, 'x': p[0], 'z': p[1], 'dx': round(ON2[0] - p[0], 2), 'dz': round(ON2[1] - p[1], 2), 'anim': anim, 'text': text, **({'roam': roam} if roam else {}), **({'up': up} if up is not None else {})})
td(IBU, OS(-6, 4.6), 'work', '向こうの島の温泉で「まずは安全第一」。お湯の温度を測っている', 5)
td(AK, OS(-8, 5.6), 'idle', '温泉が安全か確かめて、入れるように整えている', 5)
td(PRES, OS(2, 8), 'cheer', '温泉のそばで「これは本島に温泉引こ！！！」', 6)
td(ZAF, OS(5, 8.2), 'talk', '温泉のそばで「大統領作って何すんの」', 6)
td(TSUKI, OS(-1.4, 8.4), 'cheer', '「みんな平等に仲良くしようよ！」。温泉宿づくりを言い出した', 6)
td(KOTA, OS(-2, -9), 'cheer', '向こうの島に温泉宿をつくった。温泉大好き', 7)
for k, i in enumerate(INN_PEOPLE): td(i, OS(-8 + k * 2.2, -9.5), 'work', '向こうの島で、温泉宿をつくっている', 7)
td(RINO, OS(8, -3), 'cheer', '温泉のまわりに、女子用・男子用の更衣室をつくった', 4)
td(HANA, OS(9, -2), 'talk', '女子・男子に分かれて、温泉に入ろう！', 4)
td(KURI, OS(-7, -2.4), 'work', '温泉卵を、向こうの島の名物にしている', 3)
td(KAORI, OS(-8.4, -1), 'cheer', '温泉卵と、クマの木彫りをつくっている', 3)
td(KAME, OS(5.2, -9.2), 'eat', '湯上り処で、温泉まんじゅうと冷たい緑茶を用意している')
td(GERO, OS(11, 4), 'work', '露天風呂を掘っていたら、大きな壺を掘り当てた', 3)
BATH_PWA = [(-2.6, -1.4), (-0.8, -1.8), (1.0, -1.6), (2.8, -1.2), (-2.4, 0.6), (-0.6, 1.0), (1.2, 0.8), (3.0, 0.4), (-1.6, 2.0), (0.4, 2.2)]
for k, i in enumerate(BATHERS[:len(BATH_PWA)]): td(i, OS(*BATH_PWA[k]), 'sit', '向こうの島の温泉に入って、まったりしている', 0, 7.4)
pwa = {'day': DAY, 'roster': ROSTER_PWA, 'today': today, 'missing': {}}
json.dump(pwa, open(os.path.join(HERE, 'story', 'ep17_pwa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
state = {
    'day': DAY,
    'likes': {'total': LIKES, 'max': 3000, 'goals': GOALS},
    'buildings_add': [
        {'id': 'bigship-1', 'type': 'bigship', 'island': 'far', 'afloat': True, 'name': '大きな舟', 'x': round((LAND[0] - U[0] * 16) / 3, 2), 'z': round((LAND[1] - U[1] * 16) / 3, 2), 'rot': round(TH), 'builtDay': DAY,
         'note': '造船所でみんなで作った大きな舟。17日目に完成して、島民みんなで向こうの島へ渡った。いまは向こうの島の浜に浮かんでいる。'},
        {'id': 'inn-1', 'type': 'inn', 'island': 'far', 'name': '温泉宿', 'x': round(INN[0] / 3, 2), 'z': round(INN[1] / 3, 2), 'rot': 0, 'builtDay': DAY,
         'note': 'つきさん・コタつむりさんたちの「温泉宿作りたい！」で、向こうの島の温泉のとなりに建てた宿。湯上り処（かめしゃんさん）つき。'},
        {'id': 'jar-1', 'type': 'jar', 'island': 'far', 'name': '大きな壺', 'x': round(JAR[0] / 3, 2), 'z': round(JAR[1] / 3, 2), 'rot': 0, 'builtDay': DAY,
         'note': '🐸ま🐸さんが露天風呂を掘っていて見つけた、大きな壺。中身は、まだだれも知らない。'},
    ],
    'buildings_remove': ['shipyard-1'],
    'chronicle_add': {'day': DAY, 'title': '大きな舟が完成。向こうの島の温泉へ',
                      'text': f'{ARRIVE_N if PLACEHOLDER else len(arrivals)}人が流れ着き、島民は{ALL_N}人に。大きな舟が完成し、みんなで向こうの島へ渡った。温度を確かめ、温泉宿・更衣室・温泉卵・湯上り処をつくって、みんなで温泉に入った。露天風呂を掘ると、大きな壺が出てきた。',
                      'vote': {'question': '向こうの島に着いたら、なにをしたい？', 'adopted': '温泉宿・温度を確かめる・更衣室・温泉卵・湯上り処・露天風呂（みんなの案）', 'note': '自由回答'}},
    'currentVote': {'id': 'vote-017-jar', 'status': 'open', 'question': '大きな壺。中身は、なんだろう？', 'description': '自由にコメントしてね', 'options': []},
}
json.dump(state, open(os.path.join(HERE, 'story', 'ep17_state.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'arrivals': ARRIVE_N if PLACEHOLDER else len(arrivals), 'all': ALL_N, 'likes': LIKES, 'dur': round(DUR, 1), 'cast': len(cast), 'stars': [name_of(s['who']) for s in stars]}, ensure_ascii=False))
