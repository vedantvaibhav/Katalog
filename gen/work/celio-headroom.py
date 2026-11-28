# More room above the heads in the Celio picture: the dark backdrop is carried on upwards.
# The new strip is the picture's own top rows smoothed out (its tone), plus the backdrop's own
# texture lifted from an empty corner of the picture (its grain), so the join does not show.
import site, sys
site.addsitedir(site.getusersitepackages())
from PIL import Image, ImageFilter, ImageChops, ImageOps
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
W, H = im.size
extra = int(H * 0.2)
tone = im.crop((0, 0, W, 8)).resize((W, extra), Image.BICUBIC).filter(ImageFilter.GaussianBlur(30))
# darker towards the top, as the picture's own corners are
shade = Image.linear_gradient('L').resize((W, extra)).point(lambda v: int(205 + 50 * v / 255))
tone = ImageChops.multiply(tone, Image.merge('RGB', (shade, shade, shade)))
# the backdrop's texture: an empty patch, less its own tone, tiled mirror-wise so it has no seams
pw, ph = int(W * 0.3), min(extra, int(H * 0.2))
patch = im.crop((0, 0, pw, ph))
grain = ImageChops.subtract(patch, patch.filter(ImageFilter.GaussianBlur(18)), 1, 128)
tile = Image.new('RGB', (pw * 2, ph * 2))
tile.paste(grain, (0, 0)); tile.paste(ImageOps.mirror(grain), (pw, 0))
tile.paste(ImageOps.flip(grain), (0, ph)); tile.paste(ImageOps.flip(ImageOps.mirror(grain)), (pw, ph))
texture = Image.new('RGB', (W, extra))
for x in range(0, W, pw * 2):
    for y in range(0, extra, ph * 2):
        # the row that meets the picture is the patch's own top row, mirrored: the texture runs on
        texture.paste(tile, (x, extra - ph * 2 - y if extra - ph * 2 - y >= 0 else 0))
texture.paste(ImageOps.flip(tile.crop((0, 0, pw * 2, ph))).crop((0, 0, pw * 2, ph)), (0, extra - ph))
texture.paste(ImageOps.flip(tile.crop((0, 0, pw * 2, ph))), (pw * 2, extra - ph))
strip = ImageChops.add(tone, texture, 1, -128)
canvas = Image.new('RGB', (W, H + extra))
canvas.paste(strip, (0, 0))
canvas.paste(im, (0, extra))
canvas = canvas.resize((1600, round(1600 * (H + extra) / W)), Image.LANCZOS)
canvas.save(out, quality=86, optimize=True, progressive=True)
print(canvas.size)
