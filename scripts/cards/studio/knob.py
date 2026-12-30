# the essay: a chat box, and where the send button was, a knob you can take hold of
import math, bpy
from mathutils import Vector

def build(L, scale, samples):
    L.scene(samples=samples, scale=scale, tilt=34, world=0.6)
    L.area((-6, 3, 8), 700, size=2.6)
    L.area((7, -2, 4), 140, size=2.0)
    L.catcher(0)
    # everything sits low in the frame, under the headline
    y = -1.78
    white = L.mat('white', L.rgb('#f7f7f8'), rough=.34, Coat_Weight=.25)
    L.slab(7.2, 1.42, .71, .30, .09, white).location = (-.25, y, .30)
    red = L.mat('red', L.rgb('#e5321d'), rough=.27, Coat_Weight=.6, Coat_Roughness=.08)
    steel = L.mat('steel', L.rgb('#e9eaee'), rough=.22, metal=1.0)
    kx, R = 3.05, .86

    def disc(r, h, z, bev, m, knurl=0, n=360):
        verts, faces = [], []
        prof = [(r - bev, 0.0)] + [(r - bev + bev * math.sin(a), bev - bev * math.cos(a)) for a in [math.pi / 2 * k / 8 for k in range(1, 9)]] \
             + [(r - bev + bev * math.cos(a), h - bev + bev * math.sin(a)) for a in [math.pi / 2 * k / 8 for k in range(0, 9)]] + [(r * .55, h + .012), (0.001, h + .016)]
        for i, (pr, pz) in enumerate(prof):
            for k in range(n):
                a = math.tau * k / n
                q = pr + (knurl * (abs(math.sin(a * 36)) ** .6 - .5) if knurl and 8 <= i <= 10 else 0)
                verts.append((q * math.cos(a), q * math.sin(a), pz))
        for i in range(len(prof) - 1):
            for k in range(n):
                a, b = i * n + k, i * n + (k + 1) % n
                faces.append((a, b, b + n, a + n))
        faces.append(tuple(range((len(prof) - 1) * n, len(prof) * n)))
        o = L.mesh('disc', verts, faces, m=m); o.location = (kx, y, z); o.data.set_sharp_from_angle(angle=math.radians(46))
        return o

    disc(R + .1, .16, .28, .05, steel)
    disc(R, .78, .40, .09, red, knurl=.045)
    disc(R * .76, .10, 1.19, .05, red)
    # the pointer, and the scale it turns against
    a = math.radians(128)
    dot = L.curve([Vector((kx + math.cos(a) * R * t, y + math.sin(a) * R * t, 1.315)) for t in (.3, .46, .62)], .042, white)
    ink = L.mat('ink', L.rgb('#1b1b1e'), rough=.5)
    for i in range(25):
        q = math.radians(225 - i * 11.25)
        if math.cos(q) < -.35: continue
        big = i % 4 == 0
        r0, r1 = R + .24, R + (.44 if big else .34)
        L.curve([Vector((kx + math.cos(q) * r0, y + math.sin(q) * r0, .015)), Vector((kx + math.cos(q) * r1, y + math.sin(q) * r1, .015))],
                .018 if big else .011, red if i == 8 else ink)
    # the words in the box, lying on its face
    f = L.face(4.6, .8, .02, None, name='ask')
    m = bpy.data.materials.new('ask'); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = L.image(L.TEX + '/ask.png')
    nt.links.new(tx.outputs['Color'], p.inputs['Base Color']); nt.links.new(tx.outputs['Alpha'], p.inputs['Alpha'])
    p.inputs['Roughness'].default_value = .6
    f.data.materials.clear(); f.data.materials.append(m); f.location = (-1.0, y, .303)
