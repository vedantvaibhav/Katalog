# Writes `@keyframes wave-out` for src/site.css: going home, the page sheet lifts away from the
# bottom up, so the home comes up from below, as everything else on the site does. Its lower edge
# leads on the left, like wave-in, and is springy: the lean swings past level, back a little,
# and settles, while the edge rises. The easing is built into the steps, so the keyframes run on
# a linear clock. Run it and paste what it prints over the old block:
#
#   python3 gen/wave-out.py
import math

STEPS = 40          # keyframes 0%, 2.5%, ... 100%
COLUMNS = 9         # points along the edge
LEAN = 24.0         # how far the two sides are apart at the most, % of the window's height
HALF = 0.34         # how long one half swing of the lean takes, as a share of the whole
DAMP = 2.2          # how quickly the swing dies away
BULGE = 4.0         # how far the middle of the edge trails the sides at the most, %


def rise(t):
    # off the mark at once, steady through the middle (where the swing can be seen), soft at the top
    return 0.6 * (0.5 - 0.5 * math.cos(math.pi * t)) + 0.4 * (1 - (1 - t) ** 2)


def lean(t):
    # a damped swing: left ahead, then right ahead, then left a touch, then level by the end
    return LEAN * math.exp(-DAMP * t) * math.sin(math.pi * t / HALF) * (1 - t ** 4)


def bulge(t):
    # the middle trails while it moves fastest, and lets go as it lands
    return BULGE * math.sin(math.pi * t) * (1 - t)


def frame(t):
    base = 100 * (1 - rise(t))          # where the edge is, from the top: 100 at the start, 0 at the end
    pts = []
    for i in range(COLUMNS - 1, -1, -1):    # the lower edge runs right to left, after the top two corners
        x = i / (COLUMNS - 1)
        y = base + lean(t) * (x - 0.5) + bulge(t) * math.sin(math.pi * x)
        y = min(100.0, max(0.0, y))
        pts.append(f"{x * 100:g}% {round(y, 2):g}%")
    return "polygon(0% 0%, 100% 0%, " + ", ".join(pts) + ")"


print("@keyframes wave-out {")
for s in range(STEPS + 1):
    t = s / STEPS
    print(f"    {t * 100:g}% {{ clip-path: {frame(t)}; }}")
print("}")
