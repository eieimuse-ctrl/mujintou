#!/usr/bin/env python3
"""19日目の台本（約52秒）。運用メモ 5.7（物語の原則・追加の決まり・質問の形・豆知識コーナー・字幕を重ねない）に合わせる。
  python3 video-tools/ep19/build_story.py
流れ
  冒頭（1フレーム目）：宝の地図の×印＝向こうの島の石の顔の遺跡のまんなか。掘ると、予想がぜんぶとび出す → 定型文 → 今日の漂着 → リンク
  → 予想が、ぜんぶ出てきた！：ライオン（ざーふ）・村の跡（コタつむり・姫奈・ぷねやゆ）・巨大な遺跡と石碑（Rino・つき・あやｻﾌﾞ）・
     動物の広場（サクサク）・宝箱に金銀財宝（Ryuji・koko・ゆゆか・しょーたろー）・ダイヤと卵（ryu・オウスケ）・
     家具・チーズ・ニワトリ（uroim・budou・2512_ ＝名簿に無いので、予想だけ名前つき）・ほんとに×の記号（ゆきくん♂）
  → 豆知識「金は、なぜさびない？」
     出どころ：金はイオン化傾向がきわめて小さく、空気中の酸素や水と反応しない（さびない）。鉄は酸素と水で酸化してさびる。
     ツタンカーメンの黄金のマスク（紀元前1323年ごろ＝約3300年前）は今も金色。金を溶かすのは王水（濃塩酸と濃硝酸を3:1）など
     （化学の教科書の金属のイオン化傾向・田中貴金属工業「金の性質」・エジプト考古学博物館の収蔵品解説）
  → なふちぃぃさん「犬がほりほりしてそう」→ 犬がほりほり → 小箱が出てくる →「小箱の中身は、なんだろう？」
  bell.moka9876 さん（「島に入れますか？」）は、固定コメントで「フォローすると、次の動画で流れ着きます」と答える
"""
import json, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE, 'story'), exist_ok=True)
C = json.load(open(os.path.join(HERE, 'input', 'comments.json'), encoding='utf-8'))
DAY = 19
R = json.load(open(os.path.join(HERE, 'input', 'islanders.json'), encoding='utf-8'))
PLACEHOLDER = []
ARRIVE_N = sum(1 for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY)
ALL_N = len(R['islanders'])
ROSTER_PWA = os.path.relpath(os.path.join(HERE, 'input', 'islanders.json'), os.path.join(HERE, 'story'))
VIDEO_ROSTER = os.path.join(HERE, 'story', 'roster_video.json')
json.dump(R, open(VIDEO_ROSTER, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
ROSTER_REL = os.path.relpath(VIDEO_ROSTER, os.path.join(HERE, 'story'))
ROSTER = {p['id']: p for p in R['islanders']}
inr = lambda i: bool(i) and i in ROSTER
LIKES = int(C['post'].get('likesTotal') or 0)
rnd = random.Random(19)
cm = [c for c in C['comments'] if c.get('userId') and c['userId'] != 'eiei_mus']
people = {c['userId']: c for c in cm}
def name_of(i):
    n = (people.get(i, {}).get('name') or '').strip() or ROSTER.get(i, {}).get('name') or i
    ok = sum(1 for ch in n if ch.isascii() and ch.isalnum() or '぀' <= ch <= 'ヿ' or '一' <= ch <= '鿿')
    return n if ok >= max(1, len(n) // 2) else i

ZAF, KOTA, HIME, PUNE, RINO, TSUKI, AYA, SAKU = 'guernica.0712', 'kota_chumuri', 'himena9340', 'puneyayu', 'rino._.15', 'tsuki5747', '_a9yk_2sub', 'moose.85881582'
RYUJI, KOKO, YUYU, SHO, RYU, OUS, NAF, YUKI = 'ryuji_111', 'koko.550818', 'yuyuka14', 'shutr0_0', 'wolf.ryu.127', 'ousuke_1126', 'nahutiiii8', 'yukikun4126'
OUTS = ['uroim_yudaodesu', 'budoutou2', '2512_mkh']  # 名簿に無い（予想だけ、名前つきで入れる）

# ---- 場所：向こうの島の、石の顔の遺跡（輪の半径30・まんなかに石のアーチと台） ----
RU = [1856.4, -1245.6]
P = lambda dx, dz: [round(RU[0] + dx, 1), round(RU[1] + dz, 1)]
DIG = P(0, 0)
BC = [236.0, 124.0]
LIFE = json.load(open(os.path.join(HERE, '..', 'ep14', 'life_spots.json')))
BEACH = json.load(open(os.path.join(HERE, '..', 'ep7', 'beach_spots.json')))
spots = [list(b) for b in BEACH]; rnd.shuffle(spots)

# 予想のまとまり：(いちばん上の人, いっしょの人, 物 [(dx, dz, 種類, 大きさ)], 字幕, 吹き出し, ナレーション)
BEATS = [
    (ZAF, [], [(0, 15, 'lion', 1.3, -1.5708)], 'ライオン！', 'ライオンがいて欲しい🦁', 'ライオン！'),
    (KOTA, [HIME, PUNE], [], '昔の住人の、村の跡！', '昔の住人の家の跡、ロマンだよね', '昔の住人の、村の跡！'),
    (RINO, [TSUKI, AYA], [(15, -11, 'stele', 1.3)], '巨大な遺跡と、石碑！', 'エジプトみたいな巨大な遺跡！', '巨大な遺跡と、石碑！'),
    (SAKU, [], [(15, 5.5, 'deer', 1.1), (18, 9, 'bear', 1), (13, 9.5, 'boar', 1)], '鹿・熊・イノシシの広場！', '鹿や熊、イノシシがいる広場！', '動物の広場！'),
    (RYUJI, [KOKO, YUYU, SHO], [(-6, -13, 'chest', 1.2), (-9.5, -15, 'goldbar', 1), (-3, -16, 'gold', 1)], '宝箱に、金銀財宝！', '金銀財宝💎', '宝箱に、金銀財宝！'),
    (RYU, [OUS], [(-15, -5, 'diamond', 1.4), (-17, -9, 'egg', 1), (-13.5, -9.5, 'egg', 0.8)], 'ダイヤと、動物の卵！', 'ダイヤモンドとか入ってたらすごい！', 'ダイヤと、動物の卵！'),
    (None, OUTS, [(5, -17, 'table', 1), (3, -15, 'chair', 1), (8, -14.5, 'cheese', 1), (2, -21, 'hen', 1), (6, -22, 'hen', 1), (10, -20, 'hen', 1)], '家具・チーズ・ニワトリ！', '', '家具に、チーズに、ニワトリ！'),
    (YUKI, [], [], 'ほんとに、×の記号！', 'ホントにバッテンの記号があった😅', 'ほんとに、×の記号！'),
]
VILLAGE = [P(-17, 9), P(-11, 19)]
STELE_LOOK = P(15, -11)
XAT = DIG

groups = [{'name': 'south', 'type': 'line', 'spot': [0, 0], 'face': [0, 1], 'members': []}]
acts = [{'who': '*', 't': 0, 'anim': 'idle', 'face': 'front'}]
A = acts.append
HOOK, OVER2, T1, T2 = 3.0, 5.4, 7.6, 9.6
STEP = 2.2
R0 = T2
T3 = R0 + STEP * len(BEATS) + 0.6               # 豆知識
K1, K2, K3, K4 = T3 + 2.9, T3 + 5.2, T3 + 7.5, T3 + 9.8
T4 = T3 + 12.6                                  # 犬がほりほり
T7 = T4 + 7.4                                   # 締め
DUR = T7 + 4.6

PRED = [b[0] for b in BEATS if b[0]] + [o for b in BEATS for o in b[1] if inr(o)] + [NAF]
PRED = [i for i in dict.fromkeys(PRED) if inr(i)]
special = set(PRED)
arrivals = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) == DAY]
older = [p['id'] for p in R['islanders'] if int(p.get('joinedDay', 0)) < DAY and p['id'] not in special]
rnd.shuffle(older)

# ---- 冒頭：×印のまわりに集まる（石の顔の輪の内側） ----
ring = older[:30] + PRED
for k, i in enumerate(ring):
    ang = 2 * math.pi * k / len(ring) + 0.3
    r = 10.0 + (k % 3) * 2.2
    x, z = DIG[0] + math.cos(ang) * r, DIG[1] + math.sin(ang) * r
    A({'who': i, 't': 0, 'at': [round(x, 1), round(z, 1)], 'anim': 'shock' if k % 3 == 0 else 'cheer', 'face': {'at': DIG}, 'hide': False})
    A({'who': i, 't': HOOK, 'hide': True})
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
FOCUS = []
for k, (main, others, objs, *_rest) in enumerate(BEATS):
    a0 = R0 + k * STEP
    if objs:
        cx = sum(o[0] for o in objs) / len(objs); cz = sum(o[1] for o in objs) / len(objs)
    elif main == KOTA:
        cx, cz = -14, 14
    else:
        cx, cz = 0, 0
    tgt = P(cx, cz)
    d = math.hypot(cx, cz) or 1
    ux, uz = cx / d, cz / d
    base = [tgt[0] - ux * 3.2, tgt[1] - uz * 3.2]  # 物の、輪のまんなか側に立つ
    who = [w for w in [main] + others if inr(w)]
    for j, w in enumerate(who):
        off = (j - (len(who) - 1) / 2) * 1.5
        p = [round(base[0] - uz * off, 1), round(base[1] + ux * off, 1)]
        A({'who': w, 't': a0, 'at': p, 'anim': 'cheer' if j == 0 else ['shock', 'cheer', 'idle'][j % 3], 'face': {'at': tgt}, 'hide': False})
    FOCUS.append((tgt, [base[0], base[1]]))
for i in PRED: A({'who': i, 't': T3, 'hide': True})

# ---- 豆知識：宝箱の金を見ている（Ryuji・koko・ゆゆか・しょーたろー） ----
GOLDSEE = [RYUJI, KOKO, YUYU, SHO]
for k, i in enumerate(GOLDSEE):
    if inr(i): A({'who': i, 't': T3, 'at': P(-8 + k * 1.6, -9.5), 'anim': ['cheer', 'shock', 'cheer', 'idle'][k], 'face': {'at': P(-6, -13)}, 'hide': False}); A({'who': i, 't': T4, 'hide': True})

# ---- 犬がほりほり → 小箱（なふちぃぃさん・ゆきくん♂・ざーふさん） ----
DOGAT = P(-5, 23)
HOLE = P(-3.2, 23)
for k, (i, dx) in enumerate([(NAF, -2.4), (ZAF, 0.6), (YUKI, 2.2)]):
    if inr(i):
        A({'who': i, 't': T4, 'at': P(-4.0 + dx, 19.2), 'anim': 'idle' if k else 'cheer', 'face': {'at': HOLE}, 'hide': False})
        A({'who': i, 't': T4 + 3.0, 'anim': 'shock'})
        A({'who': i, 't': T7, 'hide': True})

# ---- 小道具 ----
ALLOBJ = [[RU[0] + o[0], RU[1] + o[1], o[2], o[3], (o[4] if len(o) > 4 else 0)] for b in BEATS for o in b[2]]
props3d = [
    {'type': 'items', 'at': XAT, 'from': XAT, 'items': [[XAT[0], XAT[1], 'xmark', 1.1]], 'lift': 0.65, 't0': -2, 't1': -1.9, 'show': 0, 'hide': R0 + STEP * 7 + STEP},
    {'type': 'items', 'at': DIG, 'from': DIG, 'items': ALLOBJ, 't0': 0.8, 't1': 0.8 + 0.09 * len(ALLOBJ), 'show': 0, 'hide': T4},
    *[{'type': 'build', 'kind': 'ruins', 'at': v, 'rot': 20 * k, 't0': R0 + STEP - 0.2 + k * 0.3, 't1': R0 + STEP + 0.6 + k * 0.3, 'show': R0 + STEP - 0.2, 'hide': T3} for k, v in enumerate(VILLAGE)],
    {'type': 'items', 'at': DOGAT, 'from': DOGAT, 'items': [[DOGAT[0], DOGAT[1], 'dog', 1.1, 0], [HOLE[0], HOLE[1], 'hole', 1]], 't0': -2, 't1': -1.9, 'show': T4, 'hide': DUR},
    {'type': 'items', 'at': HOLE, 'from': HOLE, 'items': [[HOLE[0] + 0.3, HOLE[1] - 1.6, 'smallbox', 1.2, 0.6]], 't0': T4 + 2.8, 't1': T4 + 2.85, 'show': T4 + 2.8, 'hide': DUR},
]
props = []

# ---- カメラ ----
W = lambda look, dist, az, pol, up, t, fov=44: {'t': t, 'look': look, 'dist': dist, 'az': az, 'pol': pol, 'up': up, 'frame': 'south', 'fov': fov}
camera = [
    # 1フレーム目：×印を掘ると、いろんな物がとび出す
    {'from': 0, 'to': HOOK, 'hour': 13.0, 'shake': [[0.7, 1.2, 1.0]], 'keys': [W(DIG, 11, 0.4, 1.2, 3.0, 0, 52), W(DIG, 16, 0.1, 1.05, 3.0, 1.6, 56), W(DIG, 22, -0.3, 0.95, 3.0, HOOK, 56)]},
    {'from': HOOK, 'to': T1, 'hour': 13.2, 'shake': [[OVER2 - 0.1, OVER2 + 0.3, 1.0]], 'keys': [
        W([0, 20], 330, 0.9, 0.62, 0, HOOK, 50), W([20, 30], 470, 1.25, 0.58, 0, OVER2 - 0.15, 48), W(BC, 160, -1.0, 0.45, 0, OVER2, 50), W([BC[0] - 4, BC[1]], 85, -0.2, 0.7, 1, T1, 46)]},
    {'from': T1, 'to': T2, 'hour': 13.4, 'keys': [W([15, 40], 900, 0.0, 0.6, 0, T1), W([15, 40], 620, 0.9, 0.85, 0, T2)]},
]
for k, (tgt, stand) in enumerate(FOCUS):
    a0 = R0 + k * STEP
    main = BEATS[k][0]
    mid = [round(tgt[0] * 0.7 + stand[0] * 0.3, 1), round(tgt[1] * 0.7 + stand[1] * 0.3, 1)]
    az = math.atan2(mid[0] - DIG[0], mid[1] - DIG[1]) if (mid[0], mid[1]) != tuple(DIG) else 0.0
    if main == YUKI:      # ×の記号：真上から
        camera.append({'from': a0, 'to': a0 + STEP, 'hour': 13.6, 'keys': [W(DIG, 12, 0.2, 0.35, 0.8, a0, 46), W(DIG, 10, 0.3, 0.3, 0.8, a0 + STEP, 46)]})
    elif main == RINO:    # 石碑と、うしろの石の顔
        camera.append({'from': a0, 'to': a0 + STEP, 'hour': 13.6, 'keys': [W(mid, 17, az + 0.35, 0.95, 2.4, a0, 50), W(mid, 15, az + 0.15, 0.95, 2.4, a0 + STEP, 50)]})
    elif main == SAKU:
        camera.append({'from': a0, 'to': a0 + STEP, 'hour': 13.6, 'keys': [W(mid, 19, az + 0.25, 0.95, 1.2, a0, 50), W(mid, 18, az + 0.05, 0.95, 1.2, a0 + STEP, 50)]})
    elif main == ZAF:
        camera.append({'from': a0, 'to': a0 + STEP, 'hour': 13.6, 'keys': [W(mid, 16, az + 0.3, 0.95, 1.8, a0, 48), W(mid, 15, az + 0.1, 0.95, 1.8, a0 + STEP, 48)]})
    elif main == KOTA:
        camera.append({'from': a0, 'to': a0 + STEP, 'hour': 13.6, 'keys': [W(mid, 18, az + 0.4, 0.95, 2.0, a0, 48), W(mid, 16, az + 0.15, 0.95, 2.0, a0 + STEP, 48)]})
    else:
        camera.append({'from': a0, 'to': a0 + STEP, 'hour': 13.6, 'keys': [W(mid, 14, az + 0.3, 0.92, 1.2, a0, 46), W(mid, 13, az + 0.05, 0.92, 1.2, a0 + STEP, 46)]})
camera[-1]['to'] = T3
camera[-1]['keys'][-1]['t'] = T3
GOLDLOOK = P(-6.5, -11.5)
camera += [
    {'from': T3, 'to': T4, 'hour': 14.0, 'keys': [W(GOLDLOOK, 20, math.atan2(-6.5, -11.5) + math.pi + 0.2, 1.05, 9.0, T3, 46), W(GOLDLOOK, 20, math.atan2(-6.5, -11.5) + math.pi, 1.05, 9.0, T4, 46)]},
    {'from': T4, 'to': T7, 'hour': 15.5, 'keys': [W(P(-4, 21.5), 15, 0.5, 1.0, 1.6, T4, 50), W(P(-3.6, 21.8), 12.5, 0.3, 0.98, 1.4, T4 + 3.2, 48), W(P(-3.4, 21.8), 11.5, 0.2, 0.95, 1.3, T7, 46)]},
    {'from': T7, 'to': DUR, 'hour': 17.0, 'keys': [W([0, 20], 420, 0.7, 0.7, 0, T7, 46), W([10, 20], 520, 0.9, 0.66, 0, DUR, 46)]},
]
def star(i, a, b, text): return {'who': i, 'from': a, 'to': b, 'bubble': text} if inr(i) and text else None
stars = [x for x in [star(b[0], R0 + k * STEP + 0.1, R0 + (k + 1) * STEP - 0.05, b[4]) for k, b in enumerate(BEATS)] +
         [star(NAF, T4 + 0.2, T4 + 2.6, '犬がほりほりしてそう🐕')] if x]
GOALS = [{'at': 600, 'label': '畑が一晩で実る'}, {'at': 750, 'label': '灯台が建つ'}, {'at': 1000, 'label': 'もこもこのひつじが流れ着く'},
         {'at': 1500, 'label': '熱気球がやってきた'}, {'at': 2000, 'label': '夜の海に、何かが光る'}, {'at': 2500, 'label': '空に、何かが…'}, {'at': 3000, 'label': '島の運命が、変わる'}]
LOW = 1330
BY = 300
cap_items = []
for k, b in enumerate(BEATS):
    a0 = R0 + k * STEP
    cap_items.append({'text': b[3], 'from': a0 + 0.2, 'to': a0 + STEP, 'y': LOW, 'size': 62, 'color': [255, 214, 74]})
    nm = [name_of(w) for w in ([b[0]] if b[0] else []) + b[1]]
    cap_items.append({'text': '・'.join(nm) + ' の予想', 'from': a0 + 0.2, 'to': a0 + STEP, 'y': LOW + 95, 'size': 38})
arr_txt = f'今日は、{ARRIVE_N}人が流れ着いた'
overlay = {
    'banner': 'コメントで動く無人島　19日目',
    'bannerOff': [[0, HOOK], [T3, DUR]],
    'commenters': {},
    'names': {**{i: name_of(i) for i in people if inr(i)}, **{i: name_of(i) for i in PRED}},
    'noTag': PLACEHOLDER,
    'tagCycle': [],
    'titles': [{'text': '19日目', 'from': HOOK + 0.1, 'to': HOOK + 1.6, 'y': 700}],
    'tagOnly': [{'from': T3 + 0.4, 'to': T4, 'who': [i for i in GOLDSEE if inr(i)], 'size': 26}],
    'stars': stars,
    'boards': [{'from': T3, 'to': T4, 'kind': 'gold', 'title': '豆知識', 'steps': [K1, K2, K3, K4]}],
    'likebars': [{'total': LIKES, 'max': 3000, 'goals': [g for g in GOALS if 2000 <= g['at'] <= 3000], 'from': T1 + 0.1, 'to': T2, 'from0': 1720, 'y': 1500}],
    'images': [
        {'file': 'profile.png', 'from': T1, 'to': T2, 'w': 900, 'y': 560, 'tap': [0.24, 0.905], 'tapLabel': 'フォロー＆いいねで…'},
        {'file': 'profile.png', 'from': T7 + 0.1, 'to': DUR, 'w': 760, 'y': 1000, 'tap': [0.37, 0.78], 'tapLabel': 'ここから'},
    ],
    'captions': [
        {'text': '×印を掘ると…', 'from': 0.05, 'to': 1.1, 'y': 300, 'size': 70},
        {'text': '予想が、ぜんぶ出てきた！', 'from': 1.1, 'to': HOOK, 'y': 300, 'size': 72, 'color': [255, 214, 74]},
        {'text': 'ここは、フォロワーだけが', 'from': HOOK + 0.05, 'to': OVER2, 'y': 290, 'size': 66},
        {'text': '住む無人島', 'from': HOOK + 0.05, 'to': OVER2, 'y': 445, 'size': 86, 'color': [255, 214, 74]},
        {'text': arr_txt, 'from': OVER2, 'to': T1, 'y': 1290, 'size': 60, 'color': [255, 214, 74]},
        {'text': f'島民 {ALL_N}人', 'from': OVER2 + 0.6, 'to': T1, 'y': 1400, 'size': 50},
        {'text': 'あなたも、次の動画で流れ着きます', 'from': T1 + 0.1, 'to': T2, 'y': 1380, 'size': 48, 'color': [255, 214, 74]},
        {'text': 'みんなの予想、ぜんぶ出てきた！', 'from': R0 + 0.1, 'to': R0 + STEP, 'y': 290, 'size': 56},
        *cap_items,
        # 豆知識（黒板の中）
        {'text': '金は、なぜさびない？', 'from': T3 + 0.3, 'to': T4, 'y': BY + 10, 'size': 56, 'color': [255, 255, 255]},
        {'text': '① 鉄は、空気（酸素）と水でさびる', 'from': K1, 'to': K2, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '② 金は、酸素とも水とも反応しない', 'from': K2, 'to': K3, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '③ 黄金のマスクは、約3300年前のもの', 'from': K3, 'to': K4, 'y': BY + 125, 'size': 42, 'color': [255, 214, 74]},
        {'text': '④ 金を溶かすのは「王水」くらい', 'from': K4, 'to': T4, 'y': BY + 125, 'size': 44, 'color': [255, 214, 74]},
        {'text': '濃塩酸と濃硝酸を3:1で混ぜた液', 'from': K4 + 0.4, 'to': T4, 'y': BY + 195, 'size': 38},
        {'text': 'だから宝は、何千年たっても金色', 'from': K4 + 0.4, 'to': T4, 'y': 1180, 'size': 46, 'color': [255, 255, 255]},
        {'text': '犬がほりほり…', 'from': T4 + 0.1, 'to': T4 + 2.8, 'y': LOW, 'size': 62},
        {'text': '小箱が出てきた！', 'from': T4 + 2.9, 'to': T4 + 4.0, 'y': 300, 'size': 66, 'color': [255, 214, 74]},
        {'text': '小箱の中身は、', 'from': T4 + 4.0, 'to': T7, 'y': 300, 'size': 66},
        {'text': 'なんだろう？', 'from': T4 + 4.0, 'to': T7, 'y': 420, 'size': 84, 'color': [255, 214, 74]},
        {'text': 'コメントしてね', 'from': T4 + 4.6, 'to': T7, 'y': 1380, 'size': 60},
        {'text': 'あなたの島民は、いま何してる？', 'from': T7 + 0.1, 'to': DUR, 'y': 360, 'size': 58},
        {'text': '島をひらいて、自分の名前で検索！', 'from': T7 + 0.2, 'to': DUR, 'y': 460, 'size': 50, 'color': [255, 214, 74]},
    ],
    'smallTagsMax': 5,
}
narr = [
    {'at': 0.15, 'until': HOOK, 'text': '×印を掘ると…ぜんぶ出てきた！'},
    {'at': HOOK + 0.05, 'until': OVER2 + 0.2, 'text': 'ここは、フォロワーだけが住む無人島。'},
    {'at': OVER2 + 0.25, 'until': T1, 'text': f'今日は、{ARRIVE_N}人が流れ着いた。'},
    {'at': T1 + 0.1, 'until': T2, 'text': 'フォローといいねで、あなたも。'},
] + [{'at': R0 + k * STEP + 0.25, 'until': R0 + (k + 1) * STEP, 'text': b[5]} for k, b in enumerate(BEATS)] + [
    {'at': T3 + 0.2, 'until': K1, 'text': '豆知識。金は、なぜさびない？'},
    {'at': K1 + 0.1, 'until': K2, 'text': '鉄は、空気と水でさびる。'},
    {'at': K2 + 0.1, 'until': K3, 'text': '金は、空気とも水とも反応しない。'},
    {'at': K3 + 0.1, 'until': K4, 'text': '黄金のマスクは、三千年も金色。'},
    {'at': K4 + 0.1, 'until': T4, 'text': '溶かせるのは、王水くらい。'},
    {'at': T4 + 0.3, 'until': T4 + 2.8, 'text': '犬がほりほり…'},
    {'at': T4 + 2.9, 'until': T4 + 4.0, 'text': '小箱が出てきた！'},
    {'at': T4 + 4.1, 'until': T7, 'text': '小箱の中身は、なんだろう？'},
    {'at': T7 + 0.15, 'until': DUR, 'text': 'あなたの島民は、いま何してる？島で、名前を検索してみてね。'},
]
for n0 in narr:
    need = 0.16 * len([ch for ch in n0['text'] if ch not in '、。！？…「」 ']) + 0.2
    if need > (n0['until'] - n0['at']) * 1.25: print('!! ナレーションが長い:', n0['text'], round(need, 1), 's / 枠', round(n0['until'] - n0['at'], 1))
EXIST = json.load(open(os.path.join(HERE, '..', 'ep18', 'story', 'ep18.json'), encoding='utf-8'))['buildings']
cast = list(dict.fromkeys(ring + life + arrivals[:len(spots)] + PRED))
cast = [i for i in cast if inr(i)]
story = {
    'title': '19日目', 'roster': ROSTER_REL, 'day': DAY, 'fps': 24, 'duration': DUR, 'hour': 10,
    'baseTime': '2026-12-05T09:00:00+09:00', 'base': {'name': '中央の広場', 'x': 0, 'z': 5, 'decidedDay': 2},
    'forestRoad': {'points': [[-74, -22], [-128, -34]], 'need': 300, 'startDay': 4, 'label': '光の場所', 'open': True},
    'toolAge': 'stone', 'clearings': [{'x0': -132, 'x1': -86, 'z0': -62, 'z1': 22, 'day': 6}, {'x0': 29, 'x1': 67, 'z0': -28, 'z1': 8, 'day': 11}, {'x0': -20, 'x1': 32, 'z0': 54, 'z1': 72, 'day': 13}, {'x0': 28, 'x1': 52, 'z0': 46, 'z1': 70, 'day': 15}],
    'buildings': EXIST, 'cast': cast,
    'groups': groups, 'acts': acts, 'props': props, 'props3d': props3d, 'camera': camera,
    'overlay': overlay, 'override': {}, 'cutaway': {'radius': 1.6}, 'farSmokeFrom': 0,
    'audio': {'narration': narr, 'bgm': {'volume': 0.18}, 'speed': 1.15},
    'cover': {'at': 1.6, 'day': f'{DAY}日目', 'lines': ['×印を掘ると…', '予想が、ぜんぶ出てきた！']},
}
json.dump(story, open(os.path.join(HERE, 'story', 'ep19.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# ---- PWA：遺跡のまわりで、それぞれの見つけた物のそば ----
today = []
def td(i, p, anim, text, roam=3, look=None):
    if inr(i):
        lk = look or DIG
        today.append({'id': i, 'x': p[0], 'z': p[1], 'dx': round(lk[0] - p[0], 2), 'dz': round(lk[1] - p[1], 2), 'anim': anim, 'text': text, **({'roam': roam} if roam else {})})
td(ZAF, P(-3, 12), 'cheer', '×印から出てきたライオンと、なかよくなった', 3, P(0, 15))
td(KOTA, P(-12, 6), 'talk', '×印の近くで見つかった、昔の住人の村の跡を調べている', 4, VILLAGE[0])
td(HIME, P(-9, 15), 'idle', '昔あった村の跡を見て回っている', 4, VILLAGE[1])
td(PUNE, P(-14, 12), 'talk', '歴史のある村の跡に、ロマンを感じている', 4, VILLAGE[0])
td(RINO, P(10, -8), 'cheer', '石の顔の巨大な遺跡に、大よろこび', 4, STELE_LOOK)
td(TSUKI, P(12, -6), 'work', '昔の住人の石碑を読み解こうとしている', 3, STELE_LOOK)
td(AYA, P(9, -12), 'talk', '石碑から、島の歴史を調べている', 3, STELE_LOOK)
td(SAKU, P(11, 6), 'cheer', '鹿や熊、イノシシのいる動物の広場を見つけた', 4, P(17, 8))
td(RYUJI, P(-5, -9), 'cheer', '宝箱の金銀財宝を数えている', 3, P(-6, -13))
td(KOKO, P(-8, -10), 'shock', '金塊がたくさんで、びっくり', 3, P(-9.5, -15))
td(YUYU, P(-3, -11), 'cheer', '金を見つけて、大よろこび', 3, P(-3, -16))
td(SHO, P(-6.5, -10), 'idle', '予想どおり、宝箱が出てきた', 3, P(-6, -13))
td(RYU, P(-11, -4), 'work', 'ダイヤと動物の卵を見つけた。卵をあたためている', 3, P(-16, -8))
td(OUS, P(-12, -7), 'eat', '動物の卵は…温泉卵にしようとしている', 3, P(-17, -9))
td(YUKI, P(1.5, 2.5), 'shock', '×印のところに、ほんとに×の記号があった', 2, DIG)
td(NAF, P(-6.5, 19.5), 'cheer', '犬がほりほりして、小箱を見つけた', 3, HOLE)
pwa = {'day': DAY, 'roster': ROSTER_PWA, 'today': today, 'missing': {}}
json.dump(pwa, open(os.path.join(HERE, 'story', 'ep19_pwa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
state = {
    'day': DAY,
    'likes': {'total': LIKES, 'max': 3000, 'goals': GOALS},
    'buildings_add': [],
    'chronicle_add': {'day': DAY, 'title': '×印の下には、みんなの予想ぜんぶ',
                      'text': '宝の地図の×印は、向こうの島の石の顔の遺跡のまんなかだった。掘ると、ライオン・昔の住人の村の跡・石碑・鹿や熊やイノシシ・宝箱の金銀財宝・ダイヤと卵・家具・チーズ・ニワトリ…みんなの予想がぜんぶ出てきた。ほんとに×の記号もあった。そのあと、犬がほりほりして、小さな箱を見つけた。',
                      'vote': {'question': '宝の地図の×印には、なにがある？', 'adopted': 'ライオン・村の跡・遺跡と石碑・動物の広場・金銀財宝・ダイヤと卵・家具・チーズ・ニワトリ・×の記号・犬（予想ぜんぶ）', 'note': '自由回答'}},
    'currentVote': {'id': 'vote-019-box', 'status': 'open', 'question': '犬が見つけた小箱。中身は、なんだろう？', 'description': '自由にコメントしてね', 'options': []},
}
json.dump(state, open(os.path.join(HERE, 'story', 'ep19_state.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({'arrive': ARRIVE_N, 'all': ALL_N, 'likes': LIKES, 'dur': round(DUR, 1), 'cast': len(cast), 'stars': [name_of(s['who']) for s in stars], 'pwa': len(today)}, ensure_ascii=False))
