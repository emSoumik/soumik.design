# the garden post: its sunflower cross-stitched on white linen, one petal tip to go, the needle still in hand
import math, random
from mathutils import Vector

HEAD = ['.....P.P.....', '...P.PPP.P...', '..PPPpppPPP..', '.PPPpCCcpPPP.', '..PpCCCCcpP..', '.PpCCmCCCcpP.', 'PPpCCCCmCcpPP',
        '.PpcCmCCCcpP.', '..PpcCCCmpP..', '.PPPpcccpPPP.', '..PPPpppPPP..', '...P.PPP.P...', '.....P.P.....']
STEM = ['......g......', '......g......', '..LL..g......', '..dLL.g..LL..', '...dLLg.LLd..', '.....dgLLd...', '......g......']
PAL = {'P': '#ffc52e', 'p': '#ee9a12', 'm': '#a9713a', 'C': '#80501f', 'c': '#5f3615', 'g': '#1f7a37', 'L': '#35a64b', 'd': '#146029'}

def build(L, scale, samples, cover=False):
    s = L.scene(samples=samples, scale=scale, transparent=False, world=0.42)
    cx, cy, wide, tall = 0, 0, 12.6, 6.9
    if cover:  # the blog's cover (cover.py): no words, 4:3, the flower in the middle with room to be cropped
        mid = L.at(882, 332); cx, cy, wide, tall = mid.x, mid.y, 11.6, 8.8
        s.render.resolution_y = int(1800 * scale)
        s.camera.location = (cx, cy, 10.67 * 135 / 36)
        L.area((cx - 16, cy + 11, 10), 4200, 4.0, target=(cx, cy, 0))
    else:
        L.key(power=4200, size=4.0, pos=(-16, 11, 10))
    random.seed(4)

    # linen: warp and weft, each thread its own thickness, going over and under
    linen = [L.mat('l%d' % i, L.rgb(c), rough=0.85, Sheen_Weight=0.4) for i, c in enumerate(['#f3f2ef', '#f7f6f3', '#efeeea', '#f5f4f1'])]
    pitch = 0.062
    for axis in (0, 1):
        span, run = (wide, tall) if axis == 0 else (tall, wide)
        n, m = int(span / pitch), int(run / pitch) + 1
        for i in range(n):
            a = -span / 2 + i * pitch
            fat = random.uniform(0.8, 1.1)
            pts = []
            for k in range(m):
                b = -run / 2 + k * pitch
                slub = .006 * math.sin(k * .09 + i * 1.7) + .004 * math.sin(k * .23 + i)
                z = -0.07 + 0.016 * (1 if (i + k + axis) % 2 else -1)
                j = a + random.uniform(-.006, .006) + slub
                pts.append((cx + j, cy + b, z) if axis == 0 else (cx + b, cy + j, z))
            L.curve(pts, pitch * 0.53 * fat, random.choice(linen), res=2, taper=lambda t: 1 + random.uniform(-.14, .14))
    L.mesh('back', [(cx + x, cy + y, -.10) for x, y in ((-7, -5), (7, -5), (7, 5), (-7, 5))], [(0, 1, 2, 3)], m=linen[2], smooth=False)

    silk = {}
    def thread(k, shade):
        if (k, shade) not in silk:
            c = L.rgb(PAL[k]); f = [0.82, 1.0, 1.16][shade]
            silk[k, shade] = L.mat('s', tuple(min(1, v * f) for v in c[:3]) + (1,), rough=0.34, Sheen_Weight=0.25, Coat_Weight=0.15, Coat_Roughness=0.3)
        return silk[k, shade]

    cell = 0.268
    ox, oy = L.at(868, 0).x - 6.5 * cell, L.at(0, 66).y
    missing = {(10, 1), (11, 2), (12, 2), (10, 2)}  # the last petal tip isn't sewn yet

    def arm(x0, y0, x1, y1, z, k):
        d = Vector((x1 - x0, y1 - y0, 0)); side = Vector((-d.y, d.x, 0)).normalized()
        for s in (-1, 0, 1):
            o = side * (s * 0.034 + random.uniform(-.007, .007))
            a, b = Vector((x0, y0, -.05)) + o * .5, Vector((x1, y1, -.05)) + o * .5
            up = z + random.uniform(-.008, .008) - abs(s) * .01
            pts = [a, a.lerp(b, .2) + o * .6 + Vector((0, 0, up + .05)), a.lerp(b, .5) + o * .9 + Vector((0, 0, up + .08)),
                   a.lerp(b, .8) + o * .6 + Vector((0, 0, up + .05)), b]
            L.curve(pts, 0.022, thread(k, random.randrange(3)), res=3)

    for j, row in enumerate(HEAD + STEM):
        for i, k in enumerate(row):
            if k == '.' or (i, j) in missing:
                continue
            x, y = ox + i * cell, oy - j * cell
            g = cell * .04
            arm(x + g, y - cell + g, x + cell - g, y - g, 0.005, k)
            if (i, j) != (9, 1):  # half a stitch: only the first leg down
                arm(x + g, y - g, x + cell - g, y - cell + g, 0.04, k)

    # the needle, resting, its thread running back to the half stitch
    steel = L.mat('steel', L.rgb('#d9dce2'), rough=0.16, metal=1.0)
    a, b = Vector((*L.at(1010, 100).xy, .24)), Vector((*L.at(1140, 232).xy, .06))
    n = [a.lerp(b, t) for t in (0, .06, .5, .92, 1)]
    L.curve(n, 0.046, steel, res=6, taper=lambda t: [.75, 1.05, 1, .6, .02][round(t * 4)])
    eye = [a.lerp(b, .065) + Vector((.048 * math.cos(q), .048 * math.sin(q), .045)) for q in [i / 8 * math.tau for i in range(8)]]
    L.curve(eye, 0.009, L.mat('hole', (0.02, 0.02, 0.02, 1), rough=.6), cyclic=True)
    start = Vector((ox + 9.5 * cell, oy - 1.5 * cell, .08))
    tail = [start, Vector((*L.at(958, 38).xy, .16)), Vector((*L.at(1012, 34).xy, .1)), a.lerp(b, .065) + Vector((0, 0, .02)),
            Vector((*L.at(1000, 150).xy, -.02)), Vector((*L.at(1040, 196).xy, -.035))]
    for s in (-1, 1):
        L.curve([p + Vector((s * .011, s * .006, 0)) for p in tail], 0.012, thread('P', 1 if s > 0 else 0), res=4)
