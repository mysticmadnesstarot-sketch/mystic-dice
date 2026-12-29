"""Shared Blender helpers for the journal's 3D art. Everything here is our own modelling. Needs the `bpy` package."""
import bpy, math, random
from mathutils import Vector, noise

def lin(h, a=1):
    h = h.lstrip('#'); h = ''.join(x * 2 for x in h) if len(h) == 3 else h; c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [a]

def fresh(w, h, samples=64, clear=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear()
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = True
    s.cycles.max_bounces = 6; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .03
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.film_transparent = clear
    s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True
    return s

def sky(color, power):
    bg = bpy.context.scene.world.node_tree.nodes['Background']; bg.inputs[0].default_value = lin(color); bg.inputs[1].default_value = power

def sun(rot, power, color='#fff1d8', soft=9):
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = power; d.color = lin(color)[:3]; d.angle = math.radians(soft)
    o = bpy.data.objects.new('sun', d); o.rotation_euler = [math.radians(a) for a in rot]; bpy.context.collection.objects.link(o); return o

def area(at, look, size, power, color='#ffffff'):
    d = bpy.data.lights.new('area', 'AREA'); d.energy = power; d.size = size; d.color = lin(color)[:3]
    o = bpy.data.objects.new('area', d); o.location = at; aim(o, look); bpy.context.collection.objects.link(o); return o

def aim(o, at): o.rotation_euler = (Vector(at) - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler()

def camera(at, look, lens=60, ortho=None):
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); o.location = at; aim(o, look); c.lens = lens
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; return o

_m = {}
def mat(color, rough=.55, coat=.0, metal=0, glow=0, grain=0, scale=8, trans=0, vary=0):
    """grain: how bumpy. vary: how much the color drifts across it."""
    key = (color, rough, coat, metal, glow, grain, scale, trans, vary)
    if key in _m and _m[key] in bpy.data.materials: return bpy.data.materials[_m[key]]
    m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12; b.inputs['Transmission Weight'].default_value = trans
    if glow: b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = glow
    if grain or vary:
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 5
        co = n.nodes.new('ShaderNodeTexCoord'); n.links.new(co.outputs['Object'], t.inputs['Vector'])
        if grain:
            bu = n.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = grain; bu.inputs['Distance'].default_value = .08
            n.links.new(t.outputs[0], bu.inputs['Height']); n.links.new(bu.outputs[0], b.inputs['Normal'])
        if vary:
            h = n.nodes.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value = lin(color)
            r = n.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = 1 - vary; r.inputs[4].default_value = 1 + vary
            n.links.new(t.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], h.inputs['Value']); n.links.new(h.outputs[0], b.inputs['Base Color'])
    _m[key] = m.name; return m

def add(verts, faces, m, at=(0, 0, 0), rot=(0, 0, 0), size=(1, 1, 1), smooth=False, bevel=0, seg=3, sub=0):
    me = bpy.data.meshes.new('x'); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new('x', me); o.location = at; o.rotation_euler = [math.radians(a) for a in rot]; o.scale = size
    bpy.context.collection.objects.link(o); me.materials.append(m)
    if smooth or bevel or sub:
        for p in me.polygons: p.use_smooth = True
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(35); b.harden_normals = True
    if sub: d = o.modifiers.new('s', 'SUBSURF'); d.levels = d.render_levels = sub
    return o

def box(size, m, at=(0, 0, 0), rot=(0, 0, 0), bevel=.05, top=1.0, wob=0, seed=0):
    """Standing on its base. top: how much narrower the top is. wob: how uneven its corners are."""
    x, y, z = size[0] / 2, size[1] / 2, size[2]; r = random.Random(seed); j = lambda: r.uniform(-wob, wob)
    v = [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0)] + [(a * top + j(), b * top + j(), z + j()) for a, b in ((-x, -y), (x, -y), (x, y), (-x, y))]
    return add(v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, at, rot, bevel=bevel)

def lathe(profile, m, at=(0, 0, 0), rot=(0, 0, 0), size=(1, 1, 1), n=40, lump=0, seed=0):
    """profile: (radius, height) from the bottom up."""
    v, f = [], []
    for k, (r, z) in enumerate(profile):
        for i in range(n):
            a = i * math.tau / n; q = r * (1 + lump * noise.noise((math.cos(a) * 1.7 + seed, math.sin(a) * 1.7, z * 1.3)))
            v.append((q * math.cos(a), q * math.sin(a), z))
    for k in range(len(profile) - 1):
        for i in range(n): f.append((k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i))
    f.append(tuple(range(n - 1, -1, -1))); f.append(tuple((len(profile) - 1) * n + i for i in range(n)))
    return add(v, f, m, at, rot, size, smooth=True)

def rod(a, b, r1, r2, m, n=14):
    a, b = Vector(a), Vector(b); d = b - a; q = d.to_track_quat('Z', 'Y').to_euler()
    return lathe([(r1, 0), (r1 * .5 + r2 * .5, d.length / 2), (r2, d.length)], m, a, [math.degrees(x) for x in q], n=n)

def ball(m, at, size=(1, 1, 1), lump=0, seed=0, rot=(0, 0, 0), n=28):
    v, f = [], []
    for k in range(n // 2 + 1):
        t = math.pi * k / (n // 2)
        for i in range(n):
            a = i * math.tau / n; p = Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), -math.cos(t)))
            v.append(p * (1 + lump * noise.noise(p * 1.9 + Vector((seed, 0, 0)))))
    for k in range(n // 2):
        for i in range(n): f.append((k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i))
    o = add(v, f, m, at, rot, size, smooth=True); o.data.validate(); return o

def slab(outline, m, at=(0, 0, 0), rot=(0, 0, 0), size=(1, 1, 1), thick=.3, bevel=.1, seg=5):
    """A flat shape with soft edges, facing the viewer (its face looks down -Y)."""
    n = len(outline); v = [(x, -thick / 2, z) for x, z in outline] + [(x, thick / 2, z) for x, z in outline]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    o = add(v, f, m, at, rot, size, smooth=True, bevel=bevel, seg=seg); o.modifiers['b'].angle_limit = math.radians(50); return o

def puff(outline, m, depth=.4, rot=(0, 0, 0), rings=16):
    """A shape blown up like a balloon."""
    n, v, f = len(outline), [], []
    for side in (-1, 1):
        for q in range(rings): t = q / rings * math.pi / 2; k, y = math.cos(t) ** .8, math.sin(t); v += [(x * k, side * depth * y, z * k) for x, z in outline]
        v.append((0, side * depth, 0))
    for s, o in ((0, 0), (1, rings * n + 1)):
        for q in range(rings - 1):
            for i in range(n): a = [o + q * n + i, o + q * n + (i + 1) % n, o + (q + 1) * n + (i + 1) % n, o + (q + 1) * n + i]; f.append(tuple(a if s else a[::-1]))
        for i in range(n): a = [o + (rings - 1) * n + i, o + (rings - 1) * n + (i + 1) % n, o + rings * n]; f.append(tuple(a if s else a[::-1]))
    return add(v, f, m, (0, 0, 0), rot, smooth=True)

def save(path):
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
