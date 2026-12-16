# The printed things on the hero's products: labels, a dial, a strap, a phone's screen
# (build_props.py wraps them on). Brand names are invented. Run from the repo root with the
# system python3 (PIL):   python3 gen/props/make_textures.py
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'tex')
os.makedirs(OUT, exist_ok=True)

F = '/System/Library/Fonts/'
S = '/System/Library/Fonts/Supplemental/'
def avenir(px, w='bold'):
    return ImageFont.truetype(F + 'Avenir Next.ttc', px, index={'bold': 0, 'demi': 2, 'medium': 5, 'regular': 7, 'heavy': 8}[w])
def futura(px, w='bold'):
    return ImageFont.truetype(S + 'Futura.ttc', px, index={'medium': 0, 'bold': 2, 'cond': 4}[w])
def didot(px, w='regular'):
    return ImageFont.truetype(S + 'Didot.ttc', px, index={'regular': 0, 'italic': 1, 'bold': 2}[w])
def helv(px, w='regular'):
    return ImageFont.truetype(F + 'HelveticaNeue.ttc', px, index={'regular': 0, 'bold': 1, 'medium': 10, 'light': 7}[w])

INK, GREEN, DEEP, LIME, CREAM = '#151515', '#22c55e', '#0f5b33', '#c8f25a', '#f7f2e7'


def centre(d, cx, y, text, font, fill, spacing=0):
    if spacing:
        w = sum(d.textlength(ch, font=font) for ch in text) + spacing * (len(text) - 1)
        x = cx - w / 2
        for ch in text:
            d.text((x, y), ch, font=font, fill=fill)
            x += d.textlength(ch, font=font) + spacing
        return
    w = d.textlength(text, font=font)
    d.text((cx - w / 2, y), text, font=font, fill=fill)


def protein():
    # wraps once round the tub; the front is the middle (u = 0.5)
    W, H = 3200, 520
    im = Image.new('RGB', (W, H), DEEP)
    d = ImageDraw.Draw(im)
    d.rectangle((0, H - 70, W, H - 52), fill=LIME)
    d.rectangle((0, 34, W, 44), fill=LIME)
    cx = W / 2
    centre(d, cx, 66, 'FORMA', futura(66, 'bold'), LIME, spacing=14)
    centre(d, cx, 150, 'WHEY', futura(150, 'cond'), '#ffffff', spacing=4)
    centre(d, cx, 318, 'ISOLATE', avenir(48, 'demi'), '#ffffff', spacing=12)
    d.rounded_rectangle((cx - 190, 384, cx + 190, 438), 27, fill=LIME)
    centre(d, cx, 390, 'Double Chocolate', avenir(34, 'demi'), DEEP)
    # the sides: a badge and the small print
    for sx in (cx - 560, cx + 560):
        d.ellipse((sx - 92, 150, sx + 92, 334), outline=LIME, width=6)
        centre(d, sx, 178, '25 g', futura(56, 'bold'), '#ffffff')
        centre(d, sx, 250, 'PROTEIN', avenir(26, 'demi'), LIME, spacing=4)
        centre(d, sx, 282, 'per scoop', avenir(22, 'regular'), '#d9f2e2')
    centre(d, cx - 560, 380, '2 LB (907 g)', avenir(30, 'demi'), '#ffffff')
    centre(d, cx + 560, 380, '30 servings', avenir(30, 'demi'), '#ffffff')
    for i, line in enumerate(['Nutrition per 30 g scoop', 'Energy 112 kcal  ·  Protein 25 g', 'Carbohydrate 2 g  ·  Fat 0.5 g', 'Made with grass-fed whey']):
        centre(d, cx + 1150, 150 + i * 44, line, avenir(26, 'regular'), '#cfe9d8')
    im.save(os.path.join(OUT, 'protein.png'))


def serum():
    W, H = 1600, 440
    im = Image.new('RGB', (W, H), CREAM)
    d = ImageDraw.Draw(im)
    cx = W / 2
    centre(d, cx, 30, 'DEW LAB', avenir(40, 'demi'), INK, spacing=16)
    d.line((cx - 60, 100, cx + 60, 100), fill=GREEN, width=4)
    centre(d, cx, 120, 'Vitamin C', didot(96, 'regular'), INK)
    centre(d, cx, 236, '15% + FERULIC', avenir(40, 'demi'), '#15803d', spacing=6)
    centre(d, cx, 300, 'brightening serum', didot(44, 'italic'), '#444444')
    centre(d, cx, 372, '30 ml  ·  1 fl oz', avenir(30, 'medium'), '#555555')
    im.save(os.path.join(OUT, 'serum.png'))


def perfume():
    W, H = 900, 520
    im = Image.new('RGB', (W, H), '#d7b26a')
    d = ImageDraw.Draw(im)
    # brushed gold: fine streaks
    import random
    rnd = random.Random(3)
    for y in range(H):
        v = rnd.randint(-10, 10)
        d.line((0, y, W, y), fill=(215 + v, 178 + v, 106 + v // 2))
    d.rectangle((18, 18, W - 18, H - 18), outline='#8a6a2c', width=4)
    d.rectangle((34, 34, W - 34, H - 34), outline='#8a6a2c', width=2)
    cx = W / 2
    centre(d, cx, 92, 'ORÉE', didot(170, 'regular'), '#3b2a10', spacing=18)
    centre(d, cx, 300, 'EAU DE PARFUM', avenir(44, 'demi'), '#3b2a10', spacing=12)
    centre(d, cx, 378, '50 ml  ·  1.7 fl oz', avenir(34, 'medium'), '#5a4320')
    im.save(os.path.join(OUT, 'perfume.png'))


def dial():
    import math
    N = 1400
    im = Image.new('RGB', (N, N), '#f4f1ea')
    d = ImageDraw.Draw(im)
    c = N / 2
    # a soft sunburst
    for a in range(0, 360, 2):
        r = math.radians(a)
        v = 6 if a % 4 == 0 else -4
        d.line((c, c, c + c * math.cos(r), c + c * math.sin(r)), fill=(244 + v // 2, 241 + v // 2, 234 + v // 2), width=3)
    # minute track
    for m in range(60):
        r = math.radians(m * 6 - 90)
        r0, r1 = c * 0.92, c * (0.86 if m % 5 == 0 else 0.895)
        d.line((c + r0 * math.cos(r), c + r0 * math.sin(r), c + r1 * math.cos(r), c + r1 * math.sin(r)), fill=INK, width=10 if m % 5 == 0 else 4)
    nf = futura(108, 'medium')
    for h in range(1, 13):
        if h == 6:          # the small seconds sit there
            continue
        r = math.radians(h * 30 - 90)
        x, y = c + c * 0.71 * math.cos(r), c + c * 0.71 * math.sin(r)
        t = str(h)
        w = d.textlength(t, font=nf)
        d.text((x - w / 2, y - 66), t, font=nf, fill=INK)
    centre(d, c, c - 300, 'MERIDIAN', avenir(54, 'demi'), INK, spacing=10)
    centre(d, c, c - 230, 'AUTOMATIC', avenir(30, 'medium'), '#15803d', spacing=8)
    centre(d, c, c + 190, '100 M', avenir(30, 'medium'), '#555555', spacing=6)
    # small seconds
    sx, sy, sr = c, c + 400, 120
    d.ellipse((sx - sr, sy - sr, sx + sr, sy + sr), fill='#ebe7dd', outline='#c9c3b5', width=3)
    for m in range(12):
        r = math.radians(m * 30 - 90)
        d.line((sx + sr * 0.8 * math.cos(r), sy + sr * 0.8 * math.sin(r), sx + sr * 0.95 * math.cos(r), sy + sr * 0.95 * math.sin(r)), fill=INK, width=4)
    im.save(os.path.join(OUT, 'dial.png'))


def strap(holes):
    W, H = 320, 1600
    im = Image.new('RGB', (W, H), '#7a4a2c')
    import random
    rnd = random.Random(7 if holes else 8)
    px = im.load()
    for y in range(H):        # grain
        for x in range(W):
            v = rnd.randint(-9, 9)
            r, g, b = px[x, y]
            px[x, y] = (r + v, g + v, b + v)
    im = im.filter(ImageFilter.GaussianBlur(0.8))
    d = ImageDraw.Draw(im)
    for x in (34, W - 34):     # stitching
        for y in range(16, H - 16, 30):
            d.line((x, y, x, y + 16), fill='#efe3cc', width=6)
    d.rectangle((0, 0, 8, H), fill='#4e2c18')
    d.rectangle((W - 8, 0, W, H), fill='#4e2c18')
    if holes:
        for i in range(6):
            y = int(H * 0.45) + i * 110
            d.ellipse((W / 2 - 18, y - 18, W / 2 + 18, y + 18), fill='#2a170c')
    im.save(os.path.join(OUT, 'strap-holes.png' if holes else 'strap.png'))


def screen():
    W, H = 1080, 2340
    im = Image.new('RGB', (W, H), '#ffffff')
    d = ImageDraw.Draw(im)
    # status bar
    d.text((84, 52), '9:41', font=helv(52, 'bold'), fill=INK)
    for i in range(4):
        h = 14 + i * 8
        d.rounded_rectangle((812 + i * 22, 96 - h, 826 + i * 22, 96), 3, fill=INK)
    d.rounded_rectangle((920, 62, 1000, 98), 10, outline=INK, width=4)
    d.rounded_rectangle((926, 68, 984, 92), 6, fill=INK)
    d.rounded_rectangle((1004, 74, 1010, 86), 2, fill=INK)
    # the shop's bar
    centre(d, W / 2, 168, 'DEW LAB', avenir(46, 'demi'), INK, spacing=10)
    d.line((84, 190, 128, 190), fill=INK, width=5); d.line((84, 208, 128, 208), fill=INK, width=5); d.line((84, 226, 128, 226), fill=INK, width=5)
    d.ellipse((948, 178, 996, 226), outline=INK, width=5)
    # the photo
    d.rounded_rectangle((48, 280, W - 48, 1240), 44, fill='#eef6d6')
    try:
        p = Image.open(os.path.join(HERE, '..', '..', 'public', 'wardrobe', 'props', 'serum.webp')).convert('RGBA')
        p = p.resize((int(p.width * 1.02), int(p.height * 1.02)))
        im.paste(p, (int(W / 2 - p.width / 2), 300), p)
    except FileNotFoundError:
        pass
    for i in range(4):
        d.ellipse((W / 2 - 54 + i * 32, 1200, W / 2 - 40 + i * 32, 1214), fill=INK if i == 0 else '#b8c3a0')
    # thumbnails
    for i, col in enumerate(['#eef6d6', '#e4dcff', '#fbf0a4', '#ffd6ec']):
        x = 48 + i * 252
        d.rounded_rectangle((x, 1280, x + 228, 1460), 26, fill=col, outline=GREEN if i == 0 else None, width=6)
    # the words
    d.text((60, 1510), 'Vitamin C Serum', font=avenir(76, 'demi'), fill=INK)
    d.text((60, 1610), '15% + Ferulic  ·  30 ml', font=avenir(42, 'medium'), fill='#666666')
    for i in range(5):
        x = 64 + i * 52
        d.polygon([(x + 20, 1690), (x + 26, 1708), (x + 44, 1708), (x + 30, 1720), (x + 36, 1738), (x + 20, 1727), (x + 4, 1738), (x + 10, 1720), (x - 4, 1708), (x + 14, 1708)], fill='#f5b400')
    d.text((340, 1690), '4.9  ·  2,184 reviews', font=avenir(38, 'medium'), fill='#666666')
    d.text((60, 1790), '$39', font=avenir(96, 'bold'), fill=INK)
    d.text((270, 1826), '$48', font=avenir(48, 'medium'), fill='#999999')
    d.line((268, 1858, 366, 1858), fill='#999999', width=4)
    d.rounded_rectangle((60, 1960, W - 60, 2110), 75, fill=GREEN)
    centre(d, W / 2, 1998, 'Add to cart', avenir(58, 'demi'), '#ffffff')
    d.rounded_rectangle((W / 2 - 180, 2270, W / 2 + 180, 2284), 7, fill=INK)
    im.save(os.path.join(OUT, 'screen.png'))


protein(); serum(); perfume(); dial(); strap(False); strap(True); screen()
print('ok', sorted(os.listdir(OUT)))
