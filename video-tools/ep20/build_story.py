#!/usr/bin/env python3
"""20日目の台本（約64秒）。運用メモ 5.7 の決まりに合わせる。
  python3 video-tools/ep20/build_story.py
流れ
  冒頭（1フレーム目）：元の島と向こうの島が、巨大クジラの背中でつながっている空撮 → 定型文 → 今日の漂着17人 → リンク
  → 小箱をあけると、予想がぜんぶ：異世界の光（寒天パーティー）・昔の住人の手紙と地図（コタつむり・🐸ま🐸・ふゆたこ・あおすけ）・
     カギ（姫奈）・爆発スイッチ（Ryuji）・ふしぎな玉（なふちぃぃ）・食べ物とふしぎな豆（はると・budoutou2）・犬のおもちゃ（オウスケ）・
     マッチと鉄（ゆゆか・xuejiandaihuku1334）・キッチンと恐竜（OSZJP・ハッピー）・ペットを呼ぶ笛（uroim「一人ひとりのペット」）
  → 笛を吹くと、自分のペットがかけてくる（ヒヨコ・子ガメを連れている6人。島で名前を検索 →「着せかえ・ペット」。「無料」という言葉は出さない）
  → 寒天パーティーさんが浜で思いきり吹くと、海から巨大クジラ。頭は向こうの島、しっぽは元の島。背中が、島と島をつなぐ道になる
  → 豆知識「クジラの潮吹きの正体」
     出どころ：潮吹きは、頭の上の鼻の穴（噴気孔）から吐き出した息。体の中で温まった湿った息が外で冷えて白い霧になり、
     噴気孔のまわりの海水も一緒に飛ぶ。シロナガスクジラの潮は高さ約9メートルになる（NOAA Fisheries「Blue Whale」・
     国立科学博物館の海の哺乳類の解説）
  →「クジラの口の中は、なんだろう？」
"""
import json, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE, 'story'), exist_ok=True)
C = json.load(open(os.path.join(HERE, 'input', 'comments.json'), encoding='utf-8'))
DAY = 20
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
rnd = random.Random(20)
cm = [c for c in C['comments'] if c.get('userId') and c['userId'] != 'eiei_mus']
people = {c['userId']: c for c in cm}
def name_of(i):
    n = (people.get(i, {}).get('name') or '').strip() or ROSTER.get(i, {}).get('name') or i
    ok = sum(1 for ch in n if ch.isascii() and ch.isalnum() or '぀' <= ch <= 'ヿ' or '一' <= ch <= '鿿')
    return n if ok >= max(1, len(n) // 2) else i

KAN, KOTA, MARU, FUYU, AOS, HIME, RYUJI, NAF = 'es7tpk', 'kota_chumuri', 'marumegane4', 'fuyutako', 'aosuke_0308', 'himena9340', 'ryuji_111', 'nahutiiii8'
HARU, OUS, YUYU, OSZ, HAPPY = '_harutography_', 'ousuke_1126', 'yuyuka14', 'elephant.15392941', 'kokonattsu61'
BUDOU, UROIM, XUE = 'budoutou2', 'uroim_yudaodesu', 'xuejiandaihuku1334'   # 名簿に無い（予想だけ名前つき）
PETS = ['himena9340', 'kame___1020', 'marumegane4', 'nagatani2012', 'srso.ren', 'taka.t6218']  # ペットを連れている人（input/free.json）

# ---- 場所 ----
RU = [1856.4, -1245.6]                       # 向こうの島の遺跡（きのう犬が小箱を掘った）
P = lambda dx, dz: [round(RU[0] + dx, 1), round(RU[1] + dz, 1)]
BOX = P(-2.9, 21.4)
B2 = lambda dx, dz: [round(BOX[0] + dx, 1), round(BOX[1] + dz, 1)]
FC = 2340.9; UX, UZ = 1890 / FC, -1380 / FC   # 元の島 → 向こうの島
AL = lambda d, l=0: [round(UX * d - UZ * l, 1), round(UZ * d + UX * l, 1)]
HEAD, TAIL = AL(2035), AL(255)              # クジラ：頭は向こうの島の浜、しっぽは元の島の浜
WHW, WHH = 60, 26
BC = [236.0, 124.0]
LIFE = json.load(open(os.path.join(HERE, '..', 'ep14', 'life_spots.json')))
BEACH = json.load(open(os.path.join(HERE, '..', 'ep7', 'beach_spots.json')))
spots = [list(b) for b in BEACH]; rnd.shuffle(spots)

# 予想のまとまり：(吹き出しの人, いっしょの人, 物 [(dx, dz, 種類, 大きさ)], 字幕, 吹き出し, ナレーション)
BEATS = [
    (KAN, [], [(0, -1.2, 'portal', 1.0)], '異世界への光！？', '異世界に飛ばされる箱', '異世界への光！？'),
    (KOTA, [MARU, FUYU, AOS], [(2.2, 1.0, 'letter', 1.2), (2.7, -0.7, 'map', 1.0)], '昔の住人の、手紙と地図！', '昔の情報が出て来たら良いね😊', '昔の住人の、手紙と地図！'),
    (HIME, [], [(1.3, -2.4, 'key', 1.3)], 'どこかのカギ！', 'どこかのカギだったり🔑', 'どこかのカギ！'),
    (RYUJI, [], [(-0.5, -2.8, 'button', 1.2)], '爆発スイッチ！？（押さない）', 'どこかが爆発するスイッチ💥', '爆発スイッチ！？'),
    (NAF, [], [(-2.3, -1.7, 'orb', 1.2)], 'ふしぎな玉！', '', 'ふしぎな玉！'),
    (HARU, [BUDOU], [(-2.9, 0.1, 'onigiri', 1.1), (-2.5, 1.5, 'seeds', 1.0)], '食べ物と、ふしぎな豆！', '食べ物！', '食べ物と、ふしぎな豆！'),
    (OUS, [], [(-1.2, 2.7, 'bone', 1.3)], '犬のおもちゃ！', '犬のおもちゃ', '犬のおもちゃ！'),
    (YUYU, [XUE], [(0.5, 2.9, 'match', 1.2), (1.8, 2.6, 'iron', 1.0)], 'マッチと、鉄！', 'マッチとか', 'マッチと、鉄！'),
    (OSZ, [HAPPY], [(4.6, 2.8, 'kitchen', 1.0), (4.6, -1.0, 'dino', 1.0)], '小さなキッチンと、恐竜！？', '広いキッチンが欲しい！！', 'キッチンと、恐竜！？'),
    (None, [UROIM], [(0.3, 1.0, 'whistle', 1.3)], 'いちばん底に…笛！', '', 'いちばん底に、笛！'),
]
HOOK, OVER2, T1, T2 = 3.0, 5.4, 7.6, 9.6
STEP = 1.95
R0 = T2
TP = R0 + STEP * len(BEATS) + 0.2           # 笛を吹くと、ペットがかけてくる
TW = TP + 6.3                               # 浜で思いきり吹くと…クジラ
TWU = TW + 4.4                              # 背中が道になる
T3 = TW + 9.4                               # 豆知識
K1, K2, K3, K4 = T3 + 2.9, T3 + 5.2, T3 + 7.5, T3 + 9.8
T4 = T3 + 12.6                              # 口の中は？
T7 = T4 + 5.4
DUR = T7 + 4.4

groups = [{'name': 'south', 'type': 'line', 'spot': [0, 0], 'face': [0, 1], 'members': []}]
acts = [{'who': '*', 't': 0, 'anim': 'idle', 'face': 'front'}]
A = acts.append
PRED = [i for i in dict.fromkeys([b[0] for b in BEATS if b[0]] + [o for b in BEATS for o in b[1]]) if inr(i)]
special = set(PRED) | set(PETS)
arrivals = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY]
older = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) < DAY and p['id'] not in special]
rnd.shuffle(older)

# ---- 冒頭：クジラの背中を歩く島民（空撮なので小さい） ----
walkers = older[:60]
for k, i in enumerate(walkers):
    d = 400 + k * 22 + rnd.uniform(-4, 4); l = rnd.uniform(-10, 10)
    a, b = AL(d, l), AL(d + 30, l)
    A({'who': i, 't': 0, 'at': a, 'hide': False}); A({'who': i, 't': 0, 'to': b, 'dur': 8})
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

# ---- 小箱：予想した人は、物の向こうがわ（カメラから見て箱のうしろ）に立つ ----
for i in PRED: A({'who': i, 't': 0, 'hide': True})
FOCUS = []
for k, (main, others, objs, *_r) in enumerate(BEATS):
    a0 = R0 + k * STEP
    cx = sum(o[0] for o in objs) / len(objs); cz = sum(o[1] for o in objs) / len(objs)
    ang = math.atan2(cx, cz) if (cx, cz) != (0, 0) else 0.0
    who = [w for w in ([main] if main else []) + others if inr(w)]
    for j, w in enumerate(who):
        off = (j - (len(who) - 1) / 2) * 1.4
        bx, bz = -math.sin(ang) * 2.6 + math.cos(ang) * off, -math.cos(ang) * 2.6 - math.sin(ang) * off
        A({'who': w, 't': a0, 'at': B2(bx, bz), 'anim': 'cheer' if j == 0 else ['shock', 'cheer', 'idle'][j % 3], 'face': {'at': B2(cx, cz)}, 'hide': False})
        A({'who': w, 't': a0 + STEP, 'hide': True})
    FOCUS.append((B2(cx, cz), ang))
# ---- 笛を吹くと、ペットがかけてくる ----
PC = B2(0, 10)
KANAT = B2(0, 8.2)
if inr(KAN): A({'who': KAN, 't': TP, 'at': KANAT, 'anim': 'cheer', 'face': {'at': PC}, 'hide': False}); A({'who': KAN, 't': TW, 'hide': True})
for k, i in enumerate([p for p in PETS if inr(p)]):
    ang = -1.2 + k * 0.48
    far, near = B2(math.sin(ang) * 14, math.cos(ang) * 14 + 10), B2(math.sin(ang) * 3.0, math.cos(ang) * 3.0 + 10)
    A({'who': i, 't': TP, 'at': far, 'hide': False}); A({'who': i, 't': TP + 0.1, 'to': near, 'dur': 2.4, 'run': True})
    A({'who': i, 't': TP + 2.6, 'anim': 'cheer', 'face': {'at': KANAT}})
    A({'who': i, 't': TW, 'hide': True})
# ---- 浜で思いきり吹くと…クジラ ----
SHORE = [(d, l) for d in (2072, 2078, 2084, 2090) for l in (-14, -9, -4, 1, 6, 11, 16)]
crowd = [KAN] + PRED[:10] + older[60:80]
for k, i in enumerate([c for c in dict.fromkeys(crowd) if inr(c)][:len(SHORE)]):
    d, l = SHORE[k]
    A({'who': i, 't': TW, 'at': AL(d + rnd.uniform(-1, 1), l + rnd.uniform(-1, 1)), 'anim': 'cheer' if i == KAN else 'idle', 'face': {'at': HEAD}, 'hide': False})
    A({'who': i, 't': TW + 1.2 + (k % 5) * 0.1, 'anim': 'shock'})
    A({'who': i, 't': TW + 3.4, 'anim': 'cheer'})
    A({'who': i, 't': TWU, 'hide': True})
# 背中を歩く（しっぽ側＝元の島から、向こうの島へ）
back = older[80:100] + arrivals[:10]
for k, i in enumerate(back):
    d = 330 + k * 3.2 + rnd.uniform(-1, 1); l = rnd.uniform(-9, 9)
    A({'who': i, 't': TWU, 'at': AL(d, l), 'hide': False}); A({'who': i, 't': TWU, 'to': AL(d + 14, l), 'dur': 5})
    A({'who': i, 't': T3, 'hide': True})
# 豆知識：クジラの頭の前（小さく）／最後：頭の前で見上げる
for k, i in enumerate([KAN, KOTA, HIME, NAF]):
    if inr(i):
        A({'who': i, 't': T3, 'at': AL(2074, -6 + k * 4), 'anim': 'idle', 'face': {'at': HEAD}, 'hide': False})
        A({'who': i, 't': T4, 'anim': 'shock' if k % 2 else 'cheer'})
        A({'who': i, 't': T7, 'hide': True})

# ---- 小道具 ----
props3d = [
    {'type': 'whale', 'at': HEAD, 'from': HEAD, 'to': TAIL, 'W': WHW, 'H': WHH, 't0': -3, 't1': -2, 'spout': [0.2, 2.6], 'show': 0, 'hide': HOOK},
    {'type': 'whale', 'at': HEAD, 'from': HEAD, 'to': TAIL, 'W': WHW, 'H': WHH, 't0': TW + 0.6, 't1': TW + 3.6, 'spout': [TW + 3.0, TW + 6.0], 'show': TW, 'hide': DUR},
    {'type': 'items', 'at': B2(0.3, -1.6), 'from': B2(0.3, -1.6), 'items': [[BOX[0] + 0.3, BOX[1] - 0.2, 'smallbox', 1.2, 0.6], [BOX[0] + 1.6, BOX[1] + 1.0, 'dog', 1.1, 3.2]], 't0': -2, 't1': -1.9, 'show': R0, 'hide': TW},
] + [{'type': 'items', 'at': BOX, 'from': BOX, 'items': [[BOX[0] + o[0], BOX[1] + o[1], o[2], o[3]] for o in b[2]], 't0': R0 + k * STEP, 't1': R0 + k * STEP + 0.3, 'show': R0 + k * STEP, 'hide': TW}
     for k, b in enumerate(BEATS)]

# ---- カメラ ----
W = lambda look, dist, az, pol, up, t, fov=44: {'t': t, 'look': look, 'dist': dist, 'az': az, 'pol': pol, 'up': up, 'frame': 'south', 'fov': fov}
MID = AL(1150)
SIDE = math.atan2(-UZ, UX)                 # 横から
FRONT = math.atan2(UX, UZ)                 # 向こうの島の浜から、頭を見る
FACE = math.atan2(UZ, -UX) + 0.35          # 顔（目）が見える角度
FACEAT = AL(1975)
camera = [
    {'from': 0, 'to': HOOK, 'hour': 13.0, 'keys': [W(MID, 1350, 1.9, 0.75, 0, 0, 50), W(MID, 1550, 1.95, 0.72, 0, HOOK, 50)]},
    {'from': HOOK, 'to': T1, 'hour': 13.2, 'shake': [[OVER2 - 0.1, OVER2 + 0.3, 1.0]], 'keys': [
        W([0, 20], 330, 0.9, 0.62, 0, HOOK, 50), W([20, 30], 470, 1.25, 0.58, 0, OVER2 - 0.15, 48), W(BC, 160, -1.0, 0.45, 0, OVER2, 50), W([BC[0] - 4, BC[1]], 85, -0.2, 0.7, 1, T1, 46)]},
    {'from': T1, 'to': T2, 'hour': 13.4, 'keys': [W([15, 40], 900, 0.0, 0.6, 0, T1), W([15, 40], 620, 0.9, 0.85, 0, T2)]},
]
for k, (tgt, ang) in enumerate(FOCUS):
    a0 = R0 + k * STEP
    camera.append({'from': a0, 'to': a0 + STEP, 'hour': 13.6, 'keys': [W(tgt, 11, ang + 0.25, 0.82, 0.9, a0, 46), W(tgt, 10.2, ang + 0.05, 0.82, 0.9, a0 + STEP, 46)]})
camera += [
    {'from': TP, 'to': TW, 'hour': 13.8, 'keys': [W(B2(0, 10.6), 17, 0.25, 0.72, 0.4, TP, 46), W(B2(0, 10.6), 14.5, 0.15, 0.72, 0.4, TW, 46)]},
    {'from': TW, 'to': TW + 2.6, 'hour': 14.0, 'shake': [[TW + 0.4, TW + 3.0, 1.2]], 'keys': [W(FACEAT, 210, FACE + 0.1, 1.4, 12, TW, 54), W(FACEAT, 200, FACE, 1.42, 12, TW + 2.6, 54)]},
    {'from': TW + 2.6, 'to': TWU, 'hour': 14.0, 'keys': [W(FACEAT, 210, FACE, 1.3, 12, TW + 2.6, 54), W(MID, 1450, SIDE + 0.5, 0.72, 0, TWU, 50)]},
    {'from': TWU, 'to': T3, 'hour': 14.2, 'keys': [W(AL(352, 0), 34, math.atan2(-UX, -UZ) + 0.25, 1.2, 8, TWU, 52), W(AL(362, 0), 30, math.atan2(-UX, -UZ) + 0.15, 1.2, 8, T3, 52)]},
    {'from': T3, 'to': T4, 'hour': 14.4, 'keys': [W(AL(2050, 0), 120, FRONT + 0.3, 1.25, 16, T3, 50), W(AL(2050, 0), 115, FRONT + 0.2, 1.25, 16, T4, 50)]},
    {'from': T4, 'to': T7, 'hour': 16.5, 'keys': [W(FACEAT, 200, FACE, 1.42, 12, T4, 52), W(FACEAT, 170, FACE - 0.05, 1.42, 12, T7, 50)]},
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
    nm = [name_of(w) for w in ([b[0]] if b[0] else []) + b[1]]
    cap_items.append({'text': '・'.join(nm) + ' の予想' + ('「一人ひとりのペット」' if b[0] is None else ''), 'from': a0 + 0.15, 'to': a0 + STEP, 'y': LOW + 92, 'size': 36})
overlay = {
    'banner': 'コメントで動く無人島　20日目',
    'bannerOff': [[0, HOOK], [R0, DUR]],
    'commenters': {},
    'names': {**{i: name_of(i) for i in people if inr(i)}, **{i: name_of(i) for i in PRED + PETS if inr(i)}},
    'noTag': [],
    'tagCycle': [],
    'titles': [{'text': '20日目', 'from': HOOK + 0.1, 'to': HOOK + 1.6, 'y': 700}],
    'tagOnly': [{'from': TP + 2.4, 'to': TW, 'who': [i for i in PETS if inr(i)], 'size': 24}],
    'stars': stars,
    'boards': [{'from': T3, 'to': T4, 'kind': 'whale', 'title': '豆知識', 'steps': [K1, K2, K3, K4]}],
    'likebars': [{'total': LIKES, 'max': 3000, 'goals': [g for g in GOALS if 2000 <= g['at'] <= 3000], 'from': T1 + 0.1, 'to': T2, 'from0': 1795, 'y': 1500}],
    'images': [
        {'file': 'profile.png', 'from': T1, 'to': T2, 'w': 900, 'y': 560, 'tap': [0.24, 0.905], 'tapLabel': 'フォロー＆いいねで…'},
        {'file': 'profile.png', 'from': T7 + 0.1, 'to': DUR, 'w': 760, 'y': 1000, 'tap': [0.37, 0.78], 'tapLabel': 'ここから'},
    ],
    'captions': [
        {'text': '元の島と、向こうの島が', 'from': 0.05, 'to': HOOK, 'y': 290, 'size': 64},
        {'text': 'クジラでつながった！？', 'from': 0.6, 'to': HOOK, 'y': 420, 'size': 80, 'color': [255, 214, 74]},
        {'text': 'ここは、フォロワーだけが', 'from': HOOK + 0.05, 'to': OVER2, 'y': 290, 'size': 66},
        {'text': '住む無人島', 'from': HOOK + 0.05, 'to': OVER2, 'y': 445, 'size': 86, 'color': [255, 214, 74]},
        {'text': f'今日は、{ARRIVE_N}人が流れ着いた', 'from': OVER2, 'to': T1, 'y': 1290, 'size': 60, 'color': [255, 214, 74]},
        {'text': f'島民 {ALL_N}人', 'from': OVER2 + 0.6, 'to': T1, 'y': 1400, 'size': 50},
        {'text': 'あなたも、次の動画で流れ着きます', 'from': T1 + 0.1, 'to': T2, 'y': 1380, 'size': 48, 'color': [255, 214, 74]},
        {'text': 'きのうの小箱をあけると…', 'from': R0 + 0.05, 'to': R0 + STEP, 'y': 1200, 'size': 50},
        *cap_items,
        {'text': '笛を吹くと…', 'from': TP + 0.05, 'to': TP + 1.6, 'y': 290, 'size': 64},
        {'text': '自分のペットがかけてきた！', 'from': TP + 1.6, 'to': TW, 'y': 290, 'size': 62, 'color': [255, 214, 74]},
        {'text': 'ペットを連れて、島を歩ける', 'from': TP + 1.8, 'to': TW, 'y': LOW - 130, 'size': 54, 'color': [255, 214, 74]},
        {'text': '島で、自分の名前を検索', 'from': TP + 3.1, 'to': TW, 'y': LOW, 'size': 66},
        {'text': '→「着せかえ・ペット」', 'from': TP + 3.1, 'to': TW, 'y': LOW + 105, 'size': 66, 'color': [255, 214, 74]},
        {'text': '浜で、思いきり吹くと…', 'from': TW + 0.05, 'to': TW + 1.6, 'y': 290, 'size': 64},
        {'text': '巨大クジラ！？', 'from': TW + 1.6, 'to': TW + 2.6, 'y': 290, 'size': 84, 'color': [255, 214, 74]},
        {'text': '背中が、島と島をつなぐ道に！', 'from': TW + 2.8, 'to': TWU, 'y': 290, 'size': 60, 'color': [255, 214, 74]},
        {'text': '元の島から、歩いて渡れる', 'from': TWU + 0.1, 'to': T3, 'y': 290, 'size': 60},
        # 豆知識（黒板の中）
        {'text': 'クジラの潮吹きの正体は？', 'from': T3 + 0.3, 'to': T4, 'y': BY + 10, 'size': 56, 'color': [255, 255, 255]},
        {'text': '① 海水じゃなくて、吐いた「息」', 'from': K1, 'to': K2, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '② 鼻の穴は、頭のてっぺん', 'from': K2, 'to': K3, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '③ 温かい息が冷えて、白い霧に', 'from': K3, 'to': K4, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '④ シロナガスクジラは高さ約9m', 'from': K4, 'to': T4, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': 'まわりの海水も、いっしょに飛ぶ', 'from': K3 + 0.4, 'to': T4, 'y': BY + 195, 'size': 36},
        {'text': 'クジラの口の中は、', 'from': T4 + 0.1, 'to': T7, 'y': 300, 'size': 66},
        {'text': 'なんだろう？', 'from': T4 + 0.1, 'to': T7, 'y': 420, 'size': 84, 'color': [255, 214, 74]},
        {'text': 'コメントしてね', 'from': T4 + 0.8, 'to': T7, 'y': 1380, 'size': 60},
        {'text': 'あなたの島民は、いま何してる？', 'from': T7 + 0.1, 'to': DUR, 'y': 360, 'size': 58},
        {'text': '島をひらいて、自分の名前で検索！', 'from': T7 + 0.2, 'to': DUR, 'y': 460, 'size': 50, 'color': [255, 214, 74]},
    ],
    'smallTagsMax': 6,
}
narr = [
    {'at': 0.15, 'until': HOOK, 'text': '島と島が、クジラでつながった！？'},
    {'at': HOOK + 0.05, 'until': OVER2 + 0.2, 'text': 'ここは、フォロワーだけが住む無人島。'},
    {'at': OVER2 + 0.25, 'until': T1, 'text': f'今日は、{ARRIVE_N}人が流れ着いた。'},
    {'at': T1 + 0.1, 'until': T2, 'text': 'フォローといいねで、あなたも。'},
] + [{'at': R0 + k * STEP + 0.2, 'until': R0 + (k + 1) * STEP, 'text': b[5]} for k, b in enumerate(BEATS)] + [
    {'at': TP + 0.1, 'until': TP + 1.6, 'text': '笛を吹くと…'},
    {'at': TP + 1.6, 'until': TP + 3.1, 'text': 'ペットがかけてきた！'},
    {'at': TP + 3.2, 'until': TW, 'text': '島で名前を検索すると、ペットを連れて歩けるよ。'},
    {'at': TW + 0.1, 'until': TW + 1.6, 'text': '思いきり吹くと…'},
    {'at': TW + 1.7, 'until': TW + 2.7, 'text': 'クジラ！？'},
    {'at': TW + 2.8, 'until': TWU, 'text': '背中が、道に！'},
    {'at': TWU + 0.1, 'until': T3, 'text': '元の島から、歩いて渡れる。'},
    {'at': T3 + 0.2, 'until': K1, 'text': '豆知識。潮吹きの正体は？'},
    {'at': K1 + 0.1, 'until': K2, 'text': '海水じゃなくて、吐いた息。'},
    {'at': K2 + 0.1, 'until': K3, 'text': '鼻の穴は、頭のてっぺん。'},
    {'at': K3 + 0.1, 'until': K4, 'text': '温かい息が冷えて、白い霧に。'},
    {'at': K4 + 0.1, 'until': T4, 'text': '高さ九メートルになることも。'},
    {'at': T4 + 0.2, 'until': T7, 'text': 'クジラの口の中は、なんだろう？'},
    {'at': T7 + 0.15, 'until': DUR, 'text': 'あなたの島民は、いま何してる？島で、名前を検索してみてね。'},
]
for n0 in narr:
    need = 0.16 * len([ch for ch in n0['text'] if ch not in '、。！？…「」 ']) + 0.2
    if need > (n0['until'] - n0['at']) * 1.25: print('!! ナレーションが長い:', n0['text'], round(need, 1), 's / 枠', round(n0['until'] - n0['at'], 1))
EXIST = json.load(open(os.path.join(HERE, '..', 'ep19', 'story', 'ep19.json'), encoding='utf-8'))['buildings']
cast = [i for i in dict.fromkeys(walkers + life + arrivals[:len(spots)] + PRED + PETS + crowd + back) if inr(i)]
story = {
    'title': '20日目', 'roster': ROSTER_REL, 'day': DAY, 'fps': 24, 'duration': DUR, 'hour': 10,
    'baseTime': '2026-12-06T09:00:00+09:00', 'base': {'name': '中央の広場', 'x': 0, 'z': 5, 'decidedDay': 2},
    'forestRoad': {'points': [[-74, -22], [-128, -34]], 'need': 300, 'startDay': 4, 'label': '光の場所', 'open': True},
    'toolAge': 'stone', 'clearings': [{'x0': -132, 'x1': -86, 'z0': -62, 'z1': 22, 'day': 6}, {'x0': 29, 'x1': 67, 'z0': -28, 'z1': 8, 'day': 11}, {'x0': -20, 'x1': 32, 'z0': 54, 'z1': 72, 'day': 13}, {'x0': 28, 'x1': 52, 'z0': 46, 'z1': 70, 'day': 15}],
    'buildings': EXIST, 'cast': cast,
    'groups': groups, 'acts': acts, 'props': [], 'props3d': props3d, 'camera': camera,
    'overlay': overlay, 'override': {}, 'cutaway': {'radius': 1.6}, 'farSmokeFrom': 0,
    'audio': {'narration': narr, 'bgm': {'volume': 0.18}, 'speed': 1.15},
    'cover': {'at': 1.6, 'day': f'{DAY}日目', 'lines': ['元の島と向こうの島が', 'クジラでつながった！？']},
}
json.dump(story, open(os.path.join(HERE, 'story', 'ep20.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# ---- PWA ----
today = []
def td(i, p, anim, text, roam=3, look=None):
    if inr(i):
        lk = look or BOX
        today.append({'id': i, 'x': p[0], 'z': p[1], 'dx': round(lk[0] - p[0], 2), 'dz': round(lk[1] - p[1], 2), 'anim': anim, 'text': text, **({'roam': roam} if roam else {})})
td(KAN, AL(2078, 0), 'cheer', '笛を思いきり吹いて、巨大クジラを呼んだ', 3, HEAD)
td(KOTA, B2(2, 3), 'talk', '小箱から出てきた、昔の住人の手紙を読んでいる', 2)
td(MARU, B2(3, 1), 'idle', '前の住人の手紙が、ほんとに入っていた', 2)
td(FUYU, B2(3.5, -1), 'work', '小箱の地図を広げている', 2)
td(AOS, B2(4, 0), 'talk', '地図に、向こうの島の火山のことが書いてあった', 2)
td(HIME, B2(1, -4), 'cheer', 'どこかのカギを手に入れた', 2)
td(RYUJI, B2(-1, -4), 'shock', '爆発スイッチ…まだ押していない', 2)
td(NAF, B2(-3.5, -3), 'cheer', 'ふしぎな玉を見つけた', 2)
td(HARU, B2(-4.5, 0), 'eat', '小箱の食べ物を食べている', 2)
td(OUS, B2(-2, 4), 'cheer', '犬に、犬のおもちゃをあげた', 2)
td(YUYU, B2(0.5, 4.5), 'work', 'マッチで火をおこそうとしている', 2)
td(OSZ, B2(6, 4), 'work', '小さなキッチンで、料理をしている', 2)
td(HAPPY, B2(6, -2), 'cheer', '小さな恐竜と、なかよくなった', 3)
for k, i in enumerate(back[:12]):
    if inr(i) and i in [p for p in arrivals]: continue
pwa = {'day': DAY, 'roster': ROSTER_PWA, 'today': today, 'missing': {}}
json.dump(pwa, open(os.path.join(HERE, 'story', 'ep20_pwa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
state = {
    'day': DAY,
    'likes': {'total': LIKES, 'max': 3000, 'goals': GOALS},
    'buildings_add': [],
    'chronicle_add': {'day': DAY, 'title': '小箱の笛で、巨大クジラが島と島をつないだ',
                      'text': '犬が見つけた小箱には、みんなの予想がぜんぶ入っていた。異世界への光・昔の住人の手紙と地図・カギ・爆発スイッチ・ふしぎな玉・食べ物と豆・犬のおもちゃ・マッチと鉄・小さなキッチンと恐竜。いちばん底には笛。吹くと自分のペットがかけてきて、浜で思いきり吹くと、海から巨大クジラが現れた。頭は向こうの島、しっぽは元の島。背中が、島と島をつなぐ道になった。',
                      'vote': {'question': '犬が見つけた小箱。中身は、なんだろう？', 'adopted': '予想ぜんぶ（異世界の光・手紙と地図・カギ・スイッチ・玉・食べ物と豆・犬のおもちゃ・マッチと鉄・キッチンと恐竜・ペットを呼ぶ笛）', 'note': '自由回答'}},
    'currentVote': {'id': 'vote-020-whale', 'status': 'open', 'question': 'クジラの口の中は、なんだろう？', 'description': '自由にコメントしてね', 'options': []},
}
json.dump(state, open(os.path.join(HERE, 'story', 'ep20_state.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'arrive': ARRIVE_N, 'all': ALL_N, 'likes': LIKES, 'dur': round(DUR, 1), 'cast': len(cast), 'TP': round(TP, 1), 'TW': round(TW, 1), 'T3': round(T3, 1), 'T4': round(T4, 1)}, ensure_ascii=False))
