# the blog: its two posts as printed cards, standing in the night
import math

def build(L, scale, samples):
    L.scene(samples=samples, scale=scale, tilt=0, world=0.5)
    L.area((-6, 6, 7), 640, size=4)
    L.area((8, 3, 2), 300, size=1, sy=6, shape='RECTANGLE', target=(0, -2, 0))
    L.catcher(-1.2)
    w, h = 5.6, 5.6 * 630 / 1200
    edge = L.mat('edge', L.rgb('#e9e9ee'), rough=.5)
    for tex, x, ry, rz, z in (('card-garden.png', -2.94, 0, 0, .25), ('card-grab.png', 2.94, 0, 0, .25)):
        body = L.slab(w, h, .16, .07, .022, edge)
        top = L.face(w - .02, h - .02, .15, L.screen_mat(L.TEX + '/' + tex, gloss=.015), z=.003)
        L.group([body, top], loc=(x, -1.3, z), rot=(0, ry, rz))
