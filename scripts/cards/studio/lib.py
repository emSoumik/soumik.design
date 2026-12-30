# the one studio every card is shot in. 1 unit = 100px of the 1200×630 card, origin at its middle,
# a long lens from straight ahead, a soft key from the upper left. run through studio.py
import bpy, bmesh, math, os, sys, json, random
from mathutils import Vector, Matrix, noise

ROOT = os.getcwd()
TEX = os.environ.get('CARD_TEX', '/tmp/card-tex')

def at(px, py, z=0.0):
    return Vector(((px - 600) / 100, (315 - py) / 100, z))

def lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def rgb(h, a=1.0):
    h = h.lstrip('#')
    return tuple(lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (a,)

def scene(samples=64, scale=1.0, tilt=0.0, transparent=True, world=0.55, exposure=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'METAL'
    s.cycles.device = 'GPU'
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.filter_width = 1.3
    s.cycles.transparent_max_bounces = 24
    s.render.resolution_x = int(2400 * scale)
    s.render.resolution_y = int(1260 * scale)
    s.render.film_transparent = transparent
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.render.image_settings.color_depth = '8'
    s.view_settings.view_transform = 'Standard'
    s.view_settings.exposure = exposure
    w = bpy.data.worlds.new('w'); s.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (1, 1, 1, 1)
    bg.inputs['Strength'].default_value = world
    cam = bpy.data.cameras.new('c'); cam.lens = 135; cam.sensor_width = 36; cam.sensor_fit = 'HORIZONTAL'
    c = bpy.data.objects.new('c', cam); s.collection.objects.link(c); s.camera = c
    d = 12 * 135 / 36
    t = math.radians(tilt)
    c.location = (0, -d * math.sin(t), d * math.cos(t))
    c.rotation_euler = (t, 0, 0)
    return s

def add(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob

def area(pos, power, size=4.0, color=(1, 1, 1), target=(0, 0, 0), shape='SQUARE', sy=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = color
    if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    o = add(bpy.data.objects.new('a', l)); o.location = pos
    o.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    return o

def key(power=900, size=5.0, pos=(-7, 6, 9)):
    return area(pos, power, size)

def mat(name='m', color=(0.8, 0.8, 0.8, 1), rough=0.5, metal=0.0, **extra):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    for k, v in extra.items():
        p.inputs[k.replace('_', ' ')].default_value = v
    return m

def image(path, non_color=False):
    img = bpy.data.images.load(path if os.path.isabs(path) else os.path.join(ROOT, path))
    if non_color: img.colorspace_settings.name = 'Non-Color'
    return img

def screen_mat(path, emit=1.0, gloss=0.08):
    """a lit display: shows its picture true, with a thin glass reflection over it"""
    m = bpy.data.materials.new('screen'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = image(path); tx.extension = 'EXTEND'; tx.interpolation = 'Cubic'
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = emit
    gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.04
    gl.inputs['Color'].default_value = (gloss, gloss, gloss, 1)
    ad = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(tx.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs[0], ad.inputs[0]); nt.links.new(gl.outputs[0], ad.inputs[1])
    nt.links.new(ad.outputs[0], out.inputs['Surface'])
    return m

def tex_mat(path, rough=0.6, coat=0.0):
    m = mat(rough=rough)
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = image(path); tx.extension = 'EXTEND'; tx.interpolation = 'Cubic'
    nt.links.new(tx.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Coat Weight'].default_value = coat
    return m

def mesh(name, verts, faces, uvs=None, m=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if uvs:
        lay = me.uv_layers.new()
        i = 0
        for f in faces:
            for v in f:
                lay.data[i].uv = uvs[v]; i += 1
    if m: me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return add(bpy.data.objects.new(name, me))

def grid(w, h, nx, ny, fz=None, m=None, name='g'):
    """a sheet w×h in the xy plane, centred, displaced by fz(x, y, u, v)"""
    verts, uvs, faces = [], [], []
    for j in range(ny + 1):
        v = j / ny
        for i in range(nx + 1):
            u = i / nx
            x, y = (u - .5) * w, (v - .5) * h
            z = fz(x, y, u, v) if fz else 0.0
            if isinstance(z, tuple): x, y, z = z
            verts.append((x, y, z)); uvs.append((u, v))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    return mesh(name, verts, faces, uvs, m)

def outline(w, h, r, n=24, power=2.0):
    """a rounded rectangle's edge, counter-clockwise; power > 2 gives the continuous 'squircle' corner"""
    pts = []
    for cx, cy, a0 in ((w/2 - r, h/2 - r, 0), (-w/2 + r, h/2 - r, 90), (-w/2 + r, -h/2 + r, 180), (w/2 - r, -h/2 + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            c, s = math.cos(a), math.sin(a)
            pts.append((cx + r * math.copysign(abs(c) ** (2 / power), c), cy + r * math.copysign(abs(s) ** (2 / power), s)))
    return pts

def slab(w, h, r, depth, bevel, m=None, power=2.0, name='slab', seg=8):
    """a rounded slab: front face at z=0, back at z=-depth, edges rolled by bevel. uvs span its w×h"""
    rings = []  # (inset, z)
    for k in range(seg + 1):
        a = math.pi / 2 * k / seg
        rings.append((bevel * (1 - math.sin(a)), -bevel * (1 - math.cos(a))))
    for k in range(seg + 1):
        a = math.pi / 2 * (1 - k / seg)
        rings.append((bevel * (1 - math.sin(a)), -depth + bevel * (1 - math.cos(a))))
    verts, uvs, faces = [], [], []
    n = None
    for inset, z in rings:
        pts = outline(w - 2 * inset, h - 2 * inset, max(r - inset, 0.001), power=power)
        n = len(pts)
        for x, y in pts:
            verts.append((x, y, z)); uvs.append((x / w + .5, y / h + .5))
    faces.append(tuple(range(n)))
    for i in range(len(rings) - 1):
        for k in range(n):
            a, b = i * n + k, i * n + (k + 1) % n
            faces.append((a, a + n, b + n, b))
    faces.append(tuple(reversed(range((len(rings) - 1) * n, len(rings) * n))))
    o = mesh(name, verts, faces, uvs, m, smooth=True)
    o.data.set_sharp_from_angle(angle=math.radians(50))
    return o

def face(w, h, r, m, z=0.002, power=2.0, name='face'):
    """a flat rounded face carrying a picture"""
    pts = outline(w, h, r, power=power)
    return mesh(name, [(x, y, z) for x, y in pts], [tuple(range(len(pts)))], [(x / w + .5, y / h + .5) for x, y in pts], m, smooth=False)

def group(objs, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0, name='grp'):
    e = add(bpy.data.objects.new(name, None))
    for o in objs:
        o.parent = e
    e.location = loc; e.rotation_euler = tuple(math.radians(a) for a in rot); e.scale = (scale,) * 3
    return e

def curve(points, radius, m, name='c', res=3, taper=None, cyclic=False):
    """a round thread through points; taper(t) scales its radius along the way"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = radius; cu.bevel_resolution = res; cu.resolution_u = 6; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1)
    for i, (bp, p) in enumerate(zip(sp.bezier_points, points)):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
        if taper: bp.radius = taper(i / (len(points) - 1))
    sp.use_cyclic_u = cyclic
    if m: cu.materials.append(m)
    return add(bpy.data.objects.new(name, cu))

def catcher(z=0.0, size=60):
    o = mesh('floor', [(-size, -size, z), (size, -size, z), (size, size, z), (-size, size, z)], [(0, 1, 2, 3)], smooth=False)
    o.is_shadow_catcher = True
    return o

def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
