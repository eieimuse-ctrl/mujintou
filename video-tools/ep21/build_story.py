#!/usr/bin/env python3
"""21日目の台本（約70秒）。運用メモ 5.7 の決まりに合わせる。
  python3 video-tools/ep21/build_story.py
流れ
  冒頭（1フレーム目）：クジラの断面図（島民みんなの部屋）＋「クジラの口の中に、島民みんなの部屋！？」→ 定型文 → 今日の漂着67人 → リンク
  → クジラの口の中には、予想がぜんぶ（向こうの島の浜、クジラの口の前に並べる）：
     宝箱（小林侑正）・ミニチュアの町（🐸ま🐸・1556178m）・温泉（Ryuji）・テーマパーク（つき）・骨→魚の骨（姫奈）・小さな島（オウスケ）・
     食材（OSZJP）・のどにボールプール（うみ）・人魚と魚人の王国のお城（yudaidesu）・沈没船と最新型の船（ふゆたこ・ぱん）・ちっちゃい竜（sota21）・
     飼い主の名札「島民みんな」（ibu13）・操縦席と…（Rino・ざーふ・はると・コタつむり）
  → 口の奥には、島民みんなの部屋（1人1部屋・1668室。昔の住人の部屋が空いていた）→ 部屋でお昼寝もする（Rino の部屋）・飾れる
  → 豆知識「クジラの口の中には、歯がない？」
     出どころ：ヒゲクジラには歯がなく、上あごから「くじらひげ（ひげ板）」が生えている。くじらひげは、人のつめや髪と同じケラチン
     （PBS Nature「Ocean Giants: Whale Fact Sheet」）。大きな口で海水ごと飲みこみ、大きな舌で海水を押し出して、ひげ板でこす。
     シロナガスクジラの舌は、ゾウ1頭分の重さになることも（National Geographic「Blue Whale」）
  → お部屋訪問：コメントした人から、くじで1人（video-tools/ops/room_visit.py → 1603号室 ぱんさん）
  →「宝箱の中身は、なんだろう？」
"""
import json, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE, 'story'), exist_ok=True)
C = json.load(open(os.path.join(HERE, 'input', 'comments.json'), encoding='utf-8'))
DAY = 21
R = json.load(open(os.path.join(HERE, 'input', 'islanders.json'), encoding='utf-8'))
ARRIVE_N = sum(1 for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY)
ALL_N = len(R['islanders'])
ROSTER_PWA = os.path.relpath(os.path.join(HERE, 'input', 'islanders.json'), os.path.join(HERE, 'story'))
VIDEO_ROSTER = os.path.join(HERE, 'story', 'roster_video.json')
json.dump(R, open(VIDEO_ROSTER, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
ROSTER_REL = os.path.relpath(VIDEO_ROSTER, os.path.join(HERE, 'story'))
ROSTER = {p['id']: p for p in R['islanders']}
inr = lambda i: bool(i) and i in ROSTER
LIKES = int(C['post'].get('likesTotal') or 0)
rnd = random.Random(21)
cm = [c for c in C['comments'] if c.get('userId') and c['userId'] != 'eiei_mus']
people = {c['userId']: c for c in cm}
NAMEFIX = {'2512_mkh': 'ぱん'}  # 名簿の名前が「未設定」。コメントで「私ぱんです！」
def name_of(i):
    if i in NAMEFIX: return NAMEFIX[i]
    n = (people.get(i, {}).get('name') or '').strip() or ROSTER.get(i, {}).get('name') or i
    ok = sum(1 for ch in n if ch.isascii() and ch.isalnum() or '぀' <= ch <= 'ヿ' or '一' <= ch <= '鿿')
    return n if ok >= max(1, len(n) // 2) else i

TOTE, MARU, M15, RYUJI, TSUKI, HIME, OUS, OSZ = 'totetumonaihito', 'marumegane4', '1556178m', 'ryuji_111', 'tsuki5747', 'himena9340', 'ousuke_1126', 'elephant.15392941'
UMI, UROIM, FUYU, PAN, BUDOU, IBU = 'ririna6478', 'uroim_yudaodesu', 'fuyutako', '2512_mkh', 'budoutou2', 'ibu131313'
RINO, ZAAF, HARU, KOTA = 'rino._.15', 'guernica.0712', '_harutography_', 'kota_chumuri'
VISIT = json.load(open(os.path.join(HERE, '..', '..', 'data', 'visits.json'), encoding='utf-8'))['visits']
VISIT = next(v for v in VISIT if v['day'] == DAY)['id']   # お部屋訪問（くじ）
ORDER = sorted(R['islanders'], key=lambda p: (max(1, int(p.get('joinedDay') or 1)), p['id']))
ROOM = {p['id']: k + 1 for k, p in enumerate(ORDER)}

# ---- 場所：クジラ（js/whale.js と同じ）。頭は向こうの島の浜、しっぽは元の島の浜 ----
FC = 2340.9; UX, UZ = 1890 / FC, -1380 / FC
AL = lambda d, l=0: [round(UX * d - UZ * l, 1), round(UZ * d + UX * l, 1)]
LANE, HEADD, TAILD = -152, 2010, 248
HEAD, TAIL = AL(HEADD, LANE), AL(TAILD, LANE)
MC = AL(2027, LANE)                          # 口の前（向こうの島の浜）：予想を並べる所
B2 = lambda dx, dz: [round(MC[0] + dx, 1), round(MC[1] + dz, 1)]
BC = [236.0, 124.0]
LIFE = json.load(open(os.path.join(HERE, '..', 'ep14', 'life_spots.json')))
BEACH = json.load(open(os.path.join(HERE, '..', 'ep7', 'beach_spots.json')))
spots = [list(b) for b in BEACH]; rnd.shuffle(spots)

# 予想のまとまり：(吹き出しの人, いっしょの人, 物 [種類…], 字幕, 吹き出し, ナレーション)
BEATS = [
    (TOTE, [], ['chestc'], '宝箱！', '宝がある!!', '宝箱！'),
    (MARU, [M15], ['minitown'], 'ミニチュアの、小人の町！', '小人族のまち', 'ミニチュアの町！'),
    (RYUJI, [], ['spa'], '温泉！', '温泉♨️', '温泉！'),
    (TSUKI, [], ['park'], 'テーマパーク！', 'テーマパークがある！', 'テーマパーク！'),
    (HIME, [], ['fishbone'], '誰かの骨…？ 魚の骨でした', '誰かの骨🦴😱', '誰かの骨…魚の骨！'),
    (OUS, [], ['islet'], '小さな島！', '小さな島', '小さな島！'),
    (OSZ, [], ['foods'], 'たくさんの食材！', '沢山の食材！', 'たくさんの食材！'),
    (UMI, [], ['ballpool'], 'のどに、ボールプール！', '喉にボールプール', 'のどに、ボールプール！'),
    (UROIM, [], ['castle'], '人魚と魚人の王国の、お城！', '人魚と魚人の王国', '王国の、お城！'),
    (FUYU, [PAN], ['wreck', 'newship'], '沈没船と、最新型の船！', '沈没船とか？', '沈没船と、最新型の船！'),
    (BUDOU, [], ['dragon'], 'ちっちゃい竜！', 'ちっちゃいのがいたらいいな', 'ちっちゃい竜！'),
    (IBU, [], ['collar'], 'クジラの飼い主の名札！？', 'クジラを飼ってる人が中に！？', '飼い主の名札！？'),
    (RINO, [ZAAF, HARU, KOTA], ['cockpit'], 'いちばん奥に、操縦席と…', '口の中には、みんなが暮らせる場所！', 'いちばん奥に、操縦席と…'),
]
NB = len(BEATS)
# 物の置き場所：口の前の輪（半径 RING）。2つあるときは、となりに並べる
RING = 5.6
def spot_of(k, j, n):
    a = math.pi * 0.15 + 2 * math.pi * k / NB
    off = (j - (n - 1) / 2) * 1.5
    return [round(math.sin(a) * RING + math.cos(a) * off, 2), round(math.cos(a) * RING - math.sin(a) * off, 2)], a
HOOK, OVER2, T1, T2 = 3.0, 5.4, 7.6, 9.6
STEP = 1.95
R0 = T2
TR = R0 + STEP * NB + 0.1                   # 口の奥には、島民みんなの部屋
TR2 = TR + 3.4                              # 部屋でお昼寝も・飾れる
T3 = TR2 + 3.6                              # 豆知識
K1, K2, K3, K4 = T3 + 2.7, T3 + 5.0, T3 + 7.3, T3 + 9.6
TV = T3 + 12.4                              # お部屋訪問
T4 = TV + 5.0                               # 宝箱の中身は？
T7 = T4 + 5.2
DUR = T7 + 4.4

groups = [{'name': 'south', 'type': 'line', 'spot': [0, 0], 'face': [0, 1], 'members': []}]
acts = [{'who': '*', 't': 0, 'anim': 'idle', 'face': 'front'}]
A = acts.append
PRED = [i for i in dict.fromkeys([b[0] for b in BEATS] + [o for b in BEATS for o in b[1]]) if inr(i)]
special = set(PRED) | {VISIT}
arrivals = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY]
older = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) < DAY and p['id'] not in special]
rnd.shuffle(older)

# ---- 冒頭：クジラの背中を歩く島民（空撮なので小さい） ----
walkers = older[:60]
for k, i in enumerate(walkers):
    d = 420 + k * 22 + rnd.uniform(-4, 4); l = LANE + rnd.uniform(-3, 3)
    A({'who': i, 't': 0, 'at': AL(d, l), 'hide': False}); A({'who': i, 't': 0, 'to': AL(d + 30, l), 'dur': 8})
    A({'who': i, 't': HOOK, 'hide': True})
# ふだんの島（定型文の空撮）
PLACES = [('plaza', ['cheer', 'idle']), ('stage', ['cheer', 'idle']), ('dorm', ['sit', 'idle']), ('ranch', ['work', 'idle']), ('cafe', ['eat', 'sit', 'talk']),
          ('shops', ['talk', 'idle', 'cheer']), ('field', ['work']), ('bear', ['idle', 'cheer']), ('hut', ['sit', 'work']), ('work', ['work']),
          ('light', ['idle', 'cheer']), ('cove', ['work', 'sit']), ('forest', ['work', 'idle'])]
life = older[100:440]
for k, i in enumerate(life):
    place, anims = PLACES[k % len(PLACES)]
    pts = LIFE[place]; x, z = pts[(k // len(PLACES)) % len(pts)]
    x += rnd.uniform(-0.8, 0.8); z += rnd.uniform(-0.8, 0.8)
    A({'who': i, 't': 0, 'hide': True})
    A({'who': i, 't': HOOK, 'at': [x, z], 'anim': anims[k % len(anims)], 'face': {'at': [x + rnd.uniform(-5, 5), z + rnd.uniform(-5, 5)]}, 'hide': False})
    A({'who': i, 't': OVER2, 'hide': True})
for k, i in enumerate(arrivals[:len(spots)]):
    x, z = spots[k]
    A({'who': i, 't': 0, 'hide': True})
    A({'who': i, 't': OVER2, 'at': [x, z], 'anim': 'sleep' if k % 3 else 'sit', 'face': 'front', 'hide': False})
    A({'who': i, 't': OVER2 + 0.7 + (k % 7) * 0.1, 'anim': 'cheer' if k % 2 else 'idle'})
    A({'who': i, 't': T1, 'hide': True})

# ---- 口の前の予想：予想した人は、物の向こうがわ（輪のまんなか寄り）に立つ ----
for i in PRED + [VISIT]:
    if inr(i): A({'who': i, 't': 0, 'hide': True})
FOCUS, ITEMS = [], []
for k, (main, others, kinds, *_r) in enumerate(BEATS):
    a0 = R0 + k * STEP
    pos = [spot_of(k, j, len(kinds)) for j in range(len(kinds))]
    cx = sum(p[0][0] for p in pos) / len(pos); cz = sum(p[0][1] for p in pos) / len(pos)
    ang = pos[0][1]
    ITEMS.append([(p[0], kd) for p, kd in zip(pos, kinds)])
    who = [w for w in [main] + others if inr(w)]
    for j, w in enumerate(who):
        off = (j - (len(who) - 1) / 2) * 1.3
        bx, bz = math.sin(ang) * (RING + 1.9) + math.cos(ang) * off, math.cos(ang) * (RING + 1.9) - math.sin(ang) * off  # 物のうしろ（輪の外）
        A({'who': w, 't': a0, 'at': B2(bx, bz), 'anim': 'cheer' if j == 0 else ['shock', 'cheer', 'idle'][j % 3], 'face': {'at': B2(cx, cz)}, 'hide': False})
        A({'who': w, 't': a0 + STEP + (0.1 if k == NB - 1 else 0), 'hide': True})
    FOCUS.append((B2(cx, cz), ang))
# ---- 最後の問い：宝箱のまわりに、予想した人 ----
CH = FOCUS[0][0]
for k, i in enumerate([TOTE, RINO, MARU, HIME, OUS]):
    if inr(i):
        a = FOCUS[0][1] + (k - 2) * 0.42
        p = [CH[0] + math.sin(a) * 2.2, CH[1] + math.cos(a) * 2.2]
        A({'who': i, 't': T4, 'at': p, 'anim': 'shock' if k % 2 else 'cheer', 'face': {'at': CH}, 'hide': False})
        A({'who': i, 't': T7, 'hide': True})

# ---- 小道具：予想の物（出てきたら、最後まで残る） ----
props3d = [{'type': 'items', 'at': MC, 'from': MC, 'items': [[MC[0] + p[0], MC[1] + p[1], kd, 1.15, round(FOCUS[k][1] + math.pi, 2)] for p, kd in ITEMS[k]],
            't0': R0 + k * STEP, 't1': R0 + k * STEP + 0.3, 'show': R0 + k * STEP, 'hide': DUR} for k in range(NB)]

# ---- カメラ ----
W = lambda look, dist, az, pol, up, t, fov=44: {'t': t, 'look': look, 'dist': dist, 'az': az, 'pol': pol, 'up': up, 'frame': 'south', 'fov': fov}
MID = AL(1130, LANE)
SIDE = math.atan2(-UZ, UX)
FACE = math.atan2(UZ, -UX) + 0.35            # 頭を前から（目と口が見える）
FACEAT = AL(2000, LANE)
camera = [
    {'from': 0, 'to': HOOK, 'hour': 13.0, 'keys': [W(MID, 1350, 1.9, 0.75, 0, 0, 50), W(MID, 1500, 1.95, 0.72, 0, HOOK, 50)]},
    {'from': HOOK, 'to': T1, 'hour': 13.2, 'shake': [[OVER2 - 0.1, OVER2 + 0.3, 1.0]], 'keys': [
        W([0, 20], 330, 0.9, 0.62, 0, HOOK, 50), W([20, 30], 470, 1.25, 0.58, 0, OVER2 - 0.15, 48), W(BC, 160, -1.0, 0.45, 0, OVER2, 50), W([BC[0] - 4, BC[1]], 85, -0.2, 0.7, 1, T1, 46)]},
    {'from': T1, 'to': T2, 'hour': 13.4, 'keys': [W([15, 40], 900, 0.0, 0.6, 0, T1), W([15, 40], 620, 0.9, 0.85, 0, T2)]},
]
for k, (tgt, ang) in enumerate(FOCUS):
    a0 = R0 + k * STEP
    camera.append({'from': a0, 'to': a0 + STEP, 'hour': 13.6, 'keys': [W(tgt, 10.5, ang + math.pi + 0.25, 0.82, 0.8, a0, 46), W(tgt, 9.8, ang + math.pi + 0.05, 0.82, 0.8, a0 + STEP, 46)]})
camera += [
    {'from': TR, 'to': T3, 'hour': 14.0, 'keys': [W(FACEAT, 140, FACE + 0.15, 1.3, 8, TR, 52), W(FACEAT, 120, FACE, 1.3, 8, T3, 52)]},
    {'from': T3, 'to': TV, 'hour': 14.2, 'keys': [W(FACEAT, 120, FACE, 1.3, 8, T3, 52), W(FACEAT, 110, FACE - 0.1, 1.3, 8, TV, 52)]},
    {'from': TV, 'to': T4, 'hour': 14.4, 'keys': [W(MID, 1450, SIDE + 0.5, 0.72, 0, TV, 50), W(MID, 1500, SIDE + 0.55, 0.72, 0, T4, 50)]},
    {'from': T4, 'to': T7, 'hour': 16.5, 'keys': [W(CH, 9.5, FOCUS[0][1] + math.pi + 0.3, 0.8, 0.6, T4, 46), W(CH, 8.5, FOCUS[0][1] + math.pi + 0.1, 0.8, 0.6, T7, 46)]},
    {'from': T7, 'to': DUR, 'hour': 17.0, 'keys': [W(MID, 1500, SIDE + 0.5, 0.72, 0, T7, 50), W(MID, 1600, SIDE + 0.6, 0.7, 0, DUR, 50)]},
]
def star(i, a, b, text): return {'who': i, 'from': a, 'to': b, 'bubble': text} if inr(i) and text else None
stars = [x for x in [star(b[0], R0 + k * STEP + 0.1, R0 + (k + 1) * STEP - 0.05, b[4]) for k, b in enumerate(BEATS)] if x]
GOALS = [{'at': 600, 'label': '畑が一晩で実る'}, {'at': 750, 'label': '灯台が建つ'}, {'at': 1000, 'label': 'もこもこのひつじが流れ着く'},
         {'at': 1500, 'label': '熱気球がやってきた'}, {'at': 2000, 'label': '夜の海に、何かが光る'}, {'at': 2500, 'label': '空に、何かが…'}, {'at': 3000, 'label': '島の運命が、変わる'}]
LOW = 1330
BY = 300
cap_items = []
for k, b in enumerate(BEATS):
    a0 = R0 + k * STEP
    cap_items.append({'text': b[3], 'from': a0 + 0.15, 'to': a0 + STEP, 'y': LOW, 'size': 60, 'color': [255, 214, 74]})
    nm = [name_of(w) for w in [b[0]] + b[1]]
    cap_items.append({'text': '・'.join(nm) + ' の予想', 'from': a0 + 0.15, 'to': a0 + STEP, 'y': LOW + 92, 'size': 36})
IBUK = [k for k, b in enumerate(BEATS) if b[0] == IBU][0]
vp = ROSTER.get(VISIT, {})
overlay = {
    'banner': 'コメントで動く無人島　21日目',
    'bannerOff': [[0, HOOK], [R0, DUR]],
    'commenters': {},
    'names': {**{i: name_of(i) for i in people if inr(i)}, **{i: name_of(i) for i in PRED if inr(i)}},
    'noTag': [],
    'tagCycle': [],
    'titles': [{'text': '21日目', 'from': HOOK + 0.1, 'to': HOOK + 1.6, 'y': 700}],
    'stars': stars,
    'boards': [{'from': T3, 'to': TV, 'kind': 'mouth', 'title': '豆知識', 'steps': [K1, K2, K3, K4]}],
    'likebars': [{'total': LIKES, 'max': 3000, 'goals': [g for g in GOALS if 2000 <= g['at'] <= 3000], 'from': T1 + 0.1, 'to': T2, 'from0': 1900, 'y': 1500}],
    'images': [
        {'file': 'whale_rooms_hook.png', 'from': -1, 'to': HOOK, 'w': 1040, 'y': 560},
        {'file': 'profile.png', 'from': T1, 'to': T2, 'w': 900, 'y': 560, 'tap': [0.24, 0.905], 'tapLabel': 'フォロー＆いいねで…'},
        {'file': 'whale_rooms.png', 'from': TR, 'to': TR2, 'w': 1040, 'y': 620},
        {'file': 'room_rino.png', 'from': TR2, 'to': T3, 'w': 880, 'y': 520},
        {'file': 'room_visit.png', 'from': TV, 'to': T4, 'w': 880, 'y': 520},
        {'file': 'profile.png', 'from': T7 + 0.1, 'to': DUR, 'w': 760, 'y': 1000, 'tap': [0.37, 0.78], 'tapLabel': 'ここから'},
    ],
    'captions': [
        {'text': 'クジラの口の中に…', 'from': 0.05, 'to': HOOK, 'y': 290, 'size': 66},
        {'text': '島民みんなの部屋！？', 'from': 0.05, 'to': HOOK, 'y': 420, 'size': 84, 'color': [255, 214, 74]},
        {'text': 'ここは、フォロワーだけが', 'from': HOOK + 0.05, 'to': OVER2, 'y': 290, 'size': 66},
        {'text': '住む無人島', 'from': HOOK + 0.05, 'to': OVER2, 'y': 445, 'size': 86, 'color': [255, 214, 74]},
        {'text': f'今日は、{ARRIVE_N}人が流れ着いた', 'from': OVER2, 'to': T1, 'y': 1290, 'size': 60, 'color': [255, 214, 74]},
        {'text': f'島民 {ALL_N}人', 'from': OVER2 + 0.6, 'to': T1, 'y': 1400, 'size': 50},
        {'text': 'あなたも、次の動画で流れ着きます', 'from': T1 + 0.1, 'to': T2, 'y': 1380, 'size': 48, 'color': [255, 214, 74]},
        {'text': 'クジラの口の中には…', 'from': R0 + 0.05, 'to': R0 + STEP, 'y': 1200, 'size': 50},
        *cap_items,
        {'text': '書いてあったのは「島民みんな」', 'from': R0 + IBUK * STEP + 0.7, 'to': R0 + (IBUK + 1) * STEP, 'y': 1200, 'size': 50},
        {'text': '口の奥には、島民みんなの部屋！', 'from': TR + 0.05, 'to': TR2, 'y': 300, 'size': 62, 'color': [255, 214, 74]},
        {'text': f'1人1部屋・{ALL_N}室', 'from': TR + 0.5, 'to': TR2, 'y': 1050, 'size': 66},
        {'text': '昔の住人の部屋が、空いていた', 'from': TR + 1.4, 'to': TR2, 'y': 1160, 'size': 46},
        {'text': '部屋で、お昼寝もする', 'from': TR2 + 0.05, 'to': T3, 'y': 300, 'size': 62, 'color': [255, 214, 74]},
        {'text': f'{ROOM.get(RINO)}号室　{name_of(RINO)}さんの部屋', 'from': TR2 + 0.2, 'to': T3, 'y': 1110, 'size': 48},
        {'text': '天井・棚・窓に、飾りも置ける', 'from': TR2 + 1.2, 'to': T3, 'y': 1220, 'size': 50, 'color': [255, 214, 74]},
        # 豆知識（黒板の中）
        {'text': 'クジラの口の中には、歯がない！？', 'from': T3 + 0.3, 'to': TV, 'y': BY + 10, 'size': 52, 'color': [255, 255, 255]},
        {'text': '① 歯のかわりに「くじらひげ」', 'from': K1, 'to': K2, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '② つめや髪の毛と、同じ材料', 'from': K2, 'to': K3, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '③ 海水ごと飲んで、ひげでこす', 'from': K3, 'to': K4, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '④ シロナガスクジラの舌は、ゾウ1頭分', 'from': K4, 'to': TV, 'y': BY + 125, 'size': 42, 'color': [255, 214, 74]},
        {'text': 'お部屋訪問', 'from': TV + 0.05, 'to': T4, 'y': 290, 'size': 76, 'color': [255, 214, 74]},
        {'text': 'コメントした人から、くじで1人', 'from': TV + 0.05, 'to': T4, 'y': 400, 'size': 48},
        {'text': f'{ROOM.get(VISIT)}号室　{name_of(VISIT)}さんの部屋', 'from': TV + 0.6, 'to': T4, 'y': 1110, 'size': 52},
        {'text': '流れ着いたばかりで、お昼寝中', 'from': TV + 1.4, 'to': T4, 'y': 1220, 'size': 46, 'color': [255, 214, 74]},
        {'text': '宝箱の中身は、', 'from': T4 + 0.1, 'to': T7, 'y': 300, 'size': 66},
        {'text': 'なんだろう？', 'from': T4 + 0.1, 'to': T7, 'y': 420, 'size': 84, 'color': [255, 214, 74]},
        {'text': 'コメントしてね', 'from': T4 + 0.8, 'to': T7, 'y': 1380, 'size': 60},
        {'text': 'あなたの部屋は、何号室？', 'from': T7 + 0.1, 'to': DUR, 'y': 360, 'size': 58},
        {'text': '島をひらいて、自分の名前で検索！', 'from': T7 + 0.2, 'to': DUR, 'y': 460, 'size': 50, 'color': [255, 214, 74]},
    ],
    'smallTagsMax': 6,
}
narr = [
    {'at': 0.15, 'until': HOOK, 'text': 'クジラの口の中に、みんなの部屋！？'},
    {'at': HOOK + 0.05, 'until': OVER2 + 0.2, 'text': 'ここは、フォロワーだけが住む無人島。'},
    {'at': OVER2 + 0.25, 'until': T1, 'text': f'今日は、{ARRIVE_N}人が流れ着いた。'},
    {'at': T1 + 0.1, 'until': T2, 'text': 'フォローといいねで、あなたも。'},
] + [{'at': R0 + k * STEP + 0.2, 'until': R0 + (k + 1) * STEP, 'text': b[5]} for k, b in enumerate(BEATS)] + [
    {'at': TR + 0.1, 'until': TR2, 'text': '口の奥には、島民みんなの部屋！'},
    {'at': TR2 + 0.1, 'until': T3, 'text': '部屋で、お昼寝もするよ。'},
    {'at': T3 + 0.2, 'until': K1, 'text': '豆知識。クジラの口の中には？'},
    {'at': K1 + 0.1, 'until': K2, 'text': '歯のかわりに、くじらひげ。'},
    {'at': K2 + 0.1, 'until': K3, 'text': 'つめや髪と、同じ材料。'},
    {'at': K3 + 0.1, 'until': K4, 'text': '海水ごと飲んで、ひげでこす。'},
    {'at': K4 + 0.1, 'until': TV, 'text': '舌は、ゾウ一頭分の重さ。'},
    {'at': TV + 0.1, 'until': TV + 2.2, 'text': 'お部屋訪問！'},
    {'at': TV + 2.3, 'until': T4, 'text': f'{name_of(VISIT)}さんの部屋。'},
    {'at': T4 + 0.2, 'until': T7, 'text': '宝箱の中身は、なんだろう？'},
    {'at': T7 + 0.15, 'until': DUR, 'text': 'あなたの部屋は何号室？島で、名前を検索してね。'},
]
for n0 in narr:
    need = 0.16 * len([ch for ch in n0['text'] if ch not in '、。！？…「」 ']) + 0.2
    if need > (n0['until'] - n0['at']) * 1.25: print('!! ナレーションが長い:', n0['text'], round(need, 1), 's / 枠', round(n0['until'] - n0['at'], 1))
EXIST = json.load(open(os.path.join(HERE, '..', 'ep20', 'story', 'ep20.json'), encoding='utf-8'))['buildings']
cast = [i for i in dict.fromkeys(walkers + life + arrivals[:len(spots)] + PRED) if inr(i)]
story = {
    'title': '21日目', 'roster': ROSTER_REL, 'day': DAY, 'fps': 24, 'duration': DUR, 'hour': 10,
    'baseTime': '2026-12-07T09:00:00+09:00', 'base': {'name': '中央の広場', 'x': 0, 'z': 5, 'decidedDay': 2},
    'forestRoad': {'points': [[-74, -22], [-128, -34]], 'need': 300, 'startDay': 4, 'label': '光の場所', 'open': True},
    'toolAge': 'stone', 'clearings': [{'x0': -132, 'x1': -86, 'z0': -62, 'z1': 22, 'day': 6}, {'x0': 29, 'x1': 67, 'z0': -28, 'z1': 8, 'day': 11}, {'x0': -20, 'x1': 32, 'z0': 54, 'z1': 72, 'day': 13}, {'x0': 28, 'x1': 52, 'z0': 46, 'z1': 70, 'day': 15}],
    'buildings': EXIST, 'cast': cast,
    'groups': groups, 'acts': acts, 'props': [], 'props3d': props3d, 'camera': camera,
    'overlay': overlay, 'override': {}, 'cutaway': {'radius': 1.6}, 'farSmokeFrom': 0,
    'audio': {'narration': narr, 'bgm': {'volume': 0.18}, 'speed': 1.15},
    'cover': {'at': 1.6, 'day': f'{DAY}日目', 'lines': ['クジラの口の中に', '島民みんなの部屋！？']},
}
json.dump(story, open(os.path.join(HERE, 'story', 'ep21.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# ---- PWA：きょうの行動（口の前で、予想の物といっしょに） ----
today = []
def td(i, p, anim, text, roam=2, look=None):
    if inr(i):
        lk = look or MC
        today.append({'id': i, 'x': p[0], 'z': p[1], 'dx': round(lk[0] - p[0], 2), 'dz': round(lk[1] - p[1], 2), 'anim': anim, 'text': text, **({'roam': roam} if roam else {})})
TEXTS = {
    TOTE: ('cheer', 'クジラの口から出てきた宝箱の前で、中身を想像している'),
    MARU: ('idle', 'ミニチュアの町をのぞきこんでいる。小人は、まだ見つからない'),
    RYUJI: ('sit', 'クジラの口の中の温泉に、つかっている'),
    TSUKI: ('cheer', 'クジラの中のテーマパークで、はしゃいでいる'),
    HIME: ('shock', '骨だと思ったら、魚の骨だった。ほっとしている'),
    OUS: ('idle', 'クジラの口から出てきた、小さな島をながめている'),
    OSZ: ('work', 'たくさんの食材で、料理を考えている'),
    UMI: ('cheer', '流れ着いてすぐ、のどのボールプールで遊んでいる'),
    UROIM: ('idle', '人魚と魚人の王国の、お城を見上げている'),
    FUYU: ('work', '沈没船の中を調べている'),
    PAN: ('cheer', '最新型の船に乗ってみたい。部屋がお部屋訪問された'),
    BUDOU: ('idle', 'ちっちゃい竜と、にらめっこしている'),
    IBU: ('cheer', '飼い主の名札に「島民みんな」と書いてあった'),
    RINO: ('cheer', 'クジラの口のいちばん奥で、操縦席を見つけた'),
    ZAAF: ('cheer', 'Rinoさんと、操縦席をのぞいている'),
    HARU: ('cheer', '操縦席の前で、拍手している'),
    KOTA: ('talk', '昔の住人の部屋のことを、みんなに話している'),
}
for k, (main, others, kinds, *_r) in enumerate(BEATS):
    tgt, ang = FOCUS[k]
    for j, w in enumerate([main] + others):
        if w in TEXTS:
            a = ang + (j - len(others) / 2) * 0.22
            td(w, B2(math.sin(a) * (RING + 2.2), math.cos(a) * (RING + 2.2)), TEXTS[w][0], TEXTS[w][1], 2, tgt)
pwa = {'day': DAY, 'roster': ROSTER_PWA, 'today': today, 'missing': {}}
json.dump(pwa, open(os.path.join(HERE, 'story', 'ep21_pwa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
state = {
    'day': DAY,
    'likes': {'total': LIKES, 'max': 3000, 'goals': GOALS},
    'buildings_add': [],
    'chronicle_add': {'day': DAY, 'title': 'クジラの口の奥に、島民みんなの部屋があった',
                      'text': 'クジラの口の中には、みんなの予想がぜんぶあった。宝箱・ミニチュアの町・温泉・テーマパーク・魚の骨・小さな島・たくさんの食材・のどのボールプール・人魚と魚人の王国のお城・沈没船と最新型の船・ちっちゃい竜・「島民みんな」と書かれた飼い主の名札。いちばん奥には操縦席と、昔の住人が残した部屋がならんでいて、島民みんなの部屋になった（1人1部屋）。島民は、昼はお昼寝に、夜は眠りに帰ってくる。',
                      'vote': {'question': 'クジラの口の中は、なんだろう？', 'adopted': '予想ぜんぶ（宝箱・小人の町・温泉・テーマパーク・骨・小さな島・食材・ボールプール・王国のお城・沈没船と最新型の船・ちっちゃい竜・飼い主・みんなが暮らせる場所と操縦席）', 'note': '自由回答'}},
    'currentVote': {'id': 'vote-021-chest', 'status': 'open', 'question': '宝箱の中身は、なんだろう？', 'description': '自由にコメントしてね', 'options': []},
}
json.dump(state, open(os.path.join(HERE, 'story', 'ep21_state.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'arrive': ARRIVE_N, 'all': ALL_N, 'likes': LIKES, 'dur': round(DUR, 1), 'cast': len(cast), 'TR': round(TR, 1), 'T3': round(T3, 1), 'TV': round(TV, 1), 'T4': round(T4, 1), 'visit': [VISIT, ROOM.get(VISIT)], 'rino': ROOM.get(RINO)}, ensure_ascii=False))
