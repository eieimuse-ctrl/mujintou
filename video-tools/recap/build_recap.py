"""おさらい動画（総集編）：これまでの動画から名場面をつなぎ、上に告知（ストーリーでシェア → クジラの操縦士を決める）。
使い方: python3 video-tools/recap/build_recap.py  → video-tools/out/recap.mp4
"""
import os, subprocess
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'out'); B = os.path.join(HERE, '..', 'build', 'recap'); os.makedirs(B, exist_ok=True)
FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
BGM = os.path.join(HERE, '..', 'assets', 'bgm.mp3')
W, H, FPS = 1080, 1920, 24
IW, IH, IX, IY = 648, 1152, 216, 470            # 中の動画（はめこみ）
SEG = 2.6
DEADLINE = '締め切り 12月10日のお昼12時・発表はその日の動画で'
# (回, はじまり秒, 長さ, ラベル)
CLIPS = [
    (21, 0.0, 3.0, None),                        # はじまり（冒頭の絵）
    (21, 5.6, SEG, 'フォロワーだけが住む無人島'),
    (7, 30.4, SEG, '7日目　クマと仲良くなった'),
    (8, 14.2, SEG, '8日目　ステージができた'),
    (9, 8.5, SEG, '9日目　灯台が建った'),
    (11, 30.6, SEG, '11日目　洞窟の奥に、光る目'),
    (12, 26.2, SEG, '12日目　光る目の正体は、金'),
    (13, 37.2, SEG, '13日目　海の向こうに、島影'),
    (14, 35.4, SEG, '14日目　探検隊が、上陸'),
    (16, 40.6, SEG, '16日目　のろしの正体は、温泉'),
    (17, 0.1, SEG, '17日目　大きな舟が完成'),
    (20, 37.0, SEG, '20日目　巨大クジラが、島をつなぐ'),
    (21, 27.3, SEG, '21日目　クジラの中に、みんなの部屋'),
    (21, 37.9, 4.4, '宝箱の中身は…？'),
]

def font(s): return ImageFont.truetype(FONT, s)

def text(d, xy, s, size, fill=(255, 255, 255), stroke=(35, 29, 54), sw=8):
    f = font(size); w = d.textlength(s, font=f)
    d.text((xy[0] - w / 2, xy[1]), s, font=f, fill=fill, stroke_width=sw, stroke_fill=stroke)

def overlay(label, path):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    text(d, (W / 2, 120), 'おさらい動画！', 104, fill=(255, 214, 74))
    text(d, (W / 2, 268), 'この動画をストーリーでシェアして', 58)
    text(d, (W / 2, 350), 'クジラの操縦士を決める！', 66, fill=(255, 214, 74))
    # はめこみの枠
    d.rounded_rectangle((IX - 8, IY - 8, IX + IW + 8, IY + IH + 8), radius=28, outline=(35, 29, 54), width=10)
    if label:
        f = font(46); w = d.textlength(label, font=f)
        x0, y0 = W / 2 - w / 2 - 28, IY + IH - 120
        d.rounded_rectangle((x0, y0, x0 + w + 56, y0 + 78), radius=39, fill=(35, 29, 54, 230))
        d.text((x0 + 28, y0 + 8), label, font=f, fill=(255, 255, 255))
    text(d, (W / 2, IY + IH + 40), 'シェアするときは @eiei_mus をメンション', 44, sw=6)
    text(d, (W / 2, IY + IH + 108), 'メンションしてくれた人から、くじで1人', 44, fill=(255, 214, 74), sw=6)
    text(d, (W / 2, IY + IH + 178), DEADLINE, 40, sw=6)
    im.save(path)

def run(cmd): subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

segs = []
for k, (ep, t0, dur, label) in enumerate(CLIPS):
    png = os.path.join(B, f'ov{k:02d}.png'); overlay(label, png)
    out = os.path.join(B, f'seg{k:02d}.mp4'); segs.append(out)
    src = os.path.join(OUT, f'ep{ep}.mp4')
    fc = (f'[0:v]split[a][b];[a]scale={W}:{H},boxblur=30:2,eq=brightness=-0.12:saturation=0.8,'
          f'colorchannelmixer=rr=1.0:gg=0.86:bb=0.86[bg];[b]scale={IW}:{IH}[in];'
          f'[bg][in]overlay={IX}:{IY}[v1];[v1][1:v]overlay=0:0,format=yuv420p,fps={FPS}[v]')
    run(['ffmpeg', '-y', '-ss', str(t0), '-t', str(dur), '-i', src, '-loop', '1', '-t', str(dur), '-i', png,
         '-filter_complex', fc, '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', out])
lst = os.path.join(B, 'list.txt')
open(lst, 'w').write(''.join(f"file '{s}'\n" for s in segs))
total = sum(c[2] for c in CLIPS)
silent = os.path.join(OUT, 'recap_silent.mp4')
run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', silent])
final = os.path.join(OUT, 'recap.mp4')
run(['ffmpeg', '-y', '-i', silent, '-i', BGM, '-filter_complex', f'[1:a]atrim=0:{total},volume=0.55,afade=t=in:d=0.5,afade=t=out:st={total - 1.5}:d=1.5[a]',
     '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', final])
print('OK', final, round(total, 1), '秒')
