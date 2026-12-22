"""Builds the 3D nazareno shown in "La vestimenta del nazareno" (/semana-santa).

Every garment is modelled on its own: tunic, cord and tassels, mantle ("pañoleta")
and hood. scripts/nazarenos-anunciadores-3d.py builds the other figures on top of it.
The tunic and the mantle are draped with Blender's cloth simulation over a
mannequin. Units are metres, Z is up and the figure faces -Y.

Blender does not need to be installed; run from an empty working folder:

    uv run --no-project --python 3.13 --with bpy==5.3.1 <repo>/scripts/nazareno-3d.py 1 5
    npx @gltf-transform/cli@4 meshopt nazareno.glb <repo>/public/media/models/nazareno.glb \\
        --level high --quantize-texcoord 16

Arguments are the first and last stage: 1 tunic, 2 cord, 3 mantle, 4 tassels and
hood, 5 export. Stage N starts from stage{N-1}.blend, so later stages can be
repeated without simulating everything again (the full run takes ~4 minutes).
"""
import math
import sys

import time
import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

PI = math.pi
T0 = time.time()
SCENE = None
WORK = '.'
SPARE = {'v': 0.0}


# ---------- helpers ----------
def mesh_object(name, verts, faces, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    me.validate()
    me.update()
    ob = bpy.data.objects.new(name, me)
    SCENE.collection.objects.link(ob)
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return ob


def activate(ob):
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def coords(ob):
    a = np.empty(len(ob.data.vertices) * 3)
    ob.data.vertices.foreach_get('co', a)
    return a.reshape(-1, 3)


def set_coords(ob, a):
    ob.data.vertices.foreach_set('co', np.asarray(a).ravel())
    ob.data.update()


def bake_modifiers(ob):
    """Replace the mesh with its evaluated result and drop the modifiers."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = me
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return ob


def join(name, obs):
    activate(obs[0])
    for o in obs:
        o.select_set(True)
    bpy.ops.object.join()
    obs[0].name = name
    return obs[0]


def lerp_table(z, table):
    zs = [r[0] for r in table]
    return [float(np.interp(z, zs, [r[i] for r in table])) for i in range(1, len(table[0]))]


def smoothstep(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def limb(a, b, ra, rb, n=24):
    """Capsule with different end radii."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    u = d.orthogonal().normalized()
    w = d.cross(u)
    rings = [(a - d * ra * math.cos(t), ra * math.sin(t)) for t in np.linspace(0.05, PI / 2, 6)]
    rings += [(b + d * rb * math.sin(t), rb * math.cos(t)) for t in np.linspace(0, PI / 2 - 0.05, 6)]
    vs, fs = [], []
    for c, r in rings:
        vs += [c + (u * math.cos(k * 2 * PI / n) + w * math.sin(k * 2 * PI / n)) * r for k in range(n)]
    for i in range(len(rings) - 1):
        fs += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    fs += [tuple(reversed(range(n))), tuple(range((len(rings) - 1) * n, len(rings) * n))]
    return mesh_object('limb', vs, fs)


def tube(name, pts, r, sides=8, closed=False):
    """Sweep a circle along a polyline (parallel transport). UV: u around, v along (metres)."""
    pts = [Vector(p) for p in pts]
    n = len(pts)
    vs, fs, uv = [], [], []
    up, dist = None, 0.0
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        up = t.orthogonal().normalized() if up is None else (up - t * up.dot(t)).normalized()
        side = t.cross(up)
        dist += (p - pts[i - 1]).length if i else 0
        rr = r(i / (n - 1)) if callable(r) else r
        for k in range(sides + 1):
            a = 2 * PI * k / sides
            vs.append(p + (up * math.cos(a) + side * math.sin(a)) * rr)
            uv.append((k / sides, dist))
    m = sides + 1
    for i in range(n - 1):
        fs += [(i * m + k, (i + 1) * m + k, (i + 1) * m + k + 1, i * m + k + 1) for k in range(sides)]
    ob = mesh_object(name, vs, fs)
    set_uv(ob, uv)
    return ob


def set_uv(ob, per_vertex):
    layer = ob.data.uv_layers.new(name='UVMap') if not ob.data.uv_layers else ob.data.uv_layers[0]
    idx = np.empty(len(ob.data.loops), dtype=int)
    ob.data.loops.foreach_get('vertex_index', idx)
    layer.data.foreach_set('uv', np.asarray(per_vertex, dtype=float)[idx].ravel())


def collider(ob, thickness=0.004, friction=12):
    ob.modifiers.new('collision', 'COLLISION')
    ob.collision.thickness_outer = thickness
    ob.collision.cloth_friction = friction


def simulate(ob, pins, frames, mass=0.25, bend=0.6, tension=15, dist=0.004, self_col=True, quality=8, damping=1.0, starch=None):
    g = ob.vertex_groups.new(name='pin')
    for i, w in pins.items():
        g.add([i], w, 'REPLACE')
    m = ob.modifiers.new('cloth', 'CLOTH')
    s = m.settings
    s.quality = quality
    s.mass = mass
    s.air_damping = damping
    s.tension_stiffness = s.compression_stiffness = tension
    s.shear_stiffness = 5
    s.bending_stiffness = bend
    s.vertex_group_mass = 'pin'
    s.pin_stiffness = 1
    s.shrink_min = SPARE['v']
    if starch:                            # stiffer area: {vertex: weight}, maximum bending
        area, s.bending_stiffness_max = starch
        v = ob.vertex_groups.new(name='starch')
        for i, w in area.items():
            v.add([i], w, 'REPLACE')
        s.vertex_group_bending = 'starch'
    c = m.collision_settings
    c.distance_min = dist
    c.collision_quality = 4
    c.use_self_collision = self_col
    c.self_distance_min = 0.003
    m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    for f in range(1, frames + 1):
        SCENE.frame_set(f)
        if f % 5 == 0:
            e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            P = np.empty(len(e.vertices) * 3)
            e.vertices.foreach_get('co', P)
            P = P.reshape(-1, 3)
            print(ob.name, f, round(time.time() - T0, 1), P.min(0).round(3), P.max(0).round(3), flush=True)
    bake_modifiers(ob)
    ob.vertex_groups.clear()
    SCENE.frame_set(1)
    return ob


def relax(ob, iterations, factor=0.5):
    """Remove solver noise finer than a real crease."""
    m = ob.modifiers.new('relax', 'SMOOTH')
    m.factor, m.iterations = factor, iterations
    return bake_modifiers(ob)


# ---------- body ----------
SHOULDER, ELBOW, WRIST = (0.176, 0.012, 1.402), (0.262, 0.03, 1.13), (0.285, -0.055, 0.885)
# Pose of each arm (-1 is the figure's right). Other figures replace these.
ARMS = {s: [(p[0] * s, p[1], p[2]) for p in (SHOULDER, ELBOW, WRIST)] for s in (-1, 1)}
HANDS = {}                           # side -> builder of the hand; relaxed by default


def relaxed_hand(s, grow=0.0):
    """Palm and relaxed fingers of a hanging arm."""
    wr = ARMS[s][2]
    parts = [limb(wr, (0.289 * s, -0.078, 0.815), 0.024 + grow, 0.026 + grow),
             limb((0.287 * s, -0.055, 0.815), (0.289 * s, -0.098, 0.805), 0.018 + grow, 0.017 + grow)]
    for dy, ln in [(-0.103, 0.062), (-0.086, 0.074), (-0.069, 0.07), (-0.053, 0.056)]:
        parts.append(limb((0.290 * s, dy, 0.80), (0.283 * s, dy - 0.004, 0.80 - ln), 0.0088 + grow, 0.0072 + grow, 12))
    parts.append(limb((0.284 * s, -0.10, 0.845), (0.272 * s, -0.126, 0.79), 0.0105 + grow, 0.0085 + grow, 12))
    return parts


def along(p, a, b):
    """Position of p along the segment a-b (0 to 1, unclamped) and its distance to the segment."""
    d = b - a
    t = (p - a).dot(d) / d.length_squared
    return t, (p - (a + d * min(1, max(0, t)))).length


def build_body():
    parts = []
    # Torso: loft of ellipses (z, rx, ry, y offset)
    table = [(0.80, 0.13, 0.10, 0), (0.86, 0.165, 0.118, 0), (0.95, 0.166, 0.12, 0), (1.06, 0.142, 0.103, 0),
             (1.18, 0.156, 0.112, 0), (1.30, 0.172, 0.12, 0), (1.38, 0.165, 0.105, 0.005), (1.44, 0.11, 0.08, 0.01), (1.48, 0.06, 0.058, 0.01)]
    n, vs, fs = 48, [], []
    zs = np.linspace(0.80, 1.48, 40)
    for z in zs:
        rx, ry, oy = lerp_table(z, table)
        vs += [(rx * math.cos(a), oy + ry * math.sin(a), z) for a in np.linspace(0, 2 * PI, n, endpoint=False)]
    for i in range(len(zs) - 1):
        fs += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    fs += [tuple(reversed(range(n))), tuple(range((len(zs) - 1) * n, len(zs) * n))]
    parts.append(mesh_object('torso', vs, fs))
    parts.append(limb((0, 0.012, 1.42), (0, -0.004, 1.56), 0.057, 0.052))          # neck
    head = [(1.522, 0.026, 0.030, -0.034), (1.532, 0.040, 0.047, -0.031), (1.55, 0.050, 0.062, -0.027), (1.58, 0.059, 0.076, -0.018),
            (1.62, 0.068, 0.087, -0.009), (1.66, 0.0735, 0.093, -0.003), (1.695, 0.073, 0.092, 0), (1.725, 0.063, 0.080, 0.002),
            (1.745, 0.046, 0.059, 0.003), (1.757, 0.025, 0.033, 0.003), (1.761, 0.008, 0.01, 0.003)]
    n, vs, fs = 40, [], []
    zs = np.linspace(1.522, 1.761, 48)
    for z in zs:
        rx, ry, oy = lerp_table(z, head)
        vs += [(rx * math.cos(a), oy + ry * math.sin(a), z) for a in np.linspace(0, 2 * PI, n, endpoint=False)]
    for i in range(len(zs) - 1):
        fs += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    fs += [tuple(reversed(range(n))), tuple(range((len(zs) - 1) * n, len(zs) * n))]
    parts.append(mesh_object('head', vs, fs))
    for s in (-1, 1):
        sh, el, wr = ARMS[s]
        parts.append(limb((0.03 * s, 0.012, 1.428), sh, 0.040, 0.050))
        parts.append(limb(sh, el, 0.052, 0.039))
        parts.append(limb(el, wr, 0.039, 0.027))
        parts += HANDS.get(s, relaxed_hand)(s)
        parts.append(limb((0.085 * s, 0, 0.86), (0.088 * s, 0.01, 0.47), 0.085, 0.055))
        parts.append(limb((0.088 * s, 0.01, 0.47), (0.09 * s, 0.02, 0.09), 0.052, 0.036))
    body = join('maniqui', parts)
    r = body.modifiers.new('r', 'REMESH')
    r.mode, r.voxel_size = 'VOXEL', 0.0042
    sm = body.modifiers.new('s', 'SMOOTH')
    sm.factor, sm.iterations = 0.5, 12
    return bake_modifiers(body)


def build_shoes():
    obs = []
    for s in (-1, 1):
        n, vs, fs = 28, [], []
        prof = [(0.0, 1.0), (0.012, 1.0), (0.014, 0.95), (0.035, 0.93), (0.055, 0.8), (0.075, 0.55), (0.095, 0.42)]
        for z, k in prof:
            for a in np.linspace(0, 2 * PI, n, endpoint=False):
                y = math.sin(a) * 0.135
                w = 0.047 * (1.0 - 0.22 * smoothstep(-0.02, 0.1, y))
                front = smoothstep(0.02, -0.10, y)
                zz = z * (1 - 0.35 * front * smoothstep(0.02, 0.09, z))
                yy = y * k - 0.035 + (1 - k) * 0.075
                vs.append((0.092 * s + math.cos(a) * w * (0.6 + 0.4 * k) - s * 0.0 + (yy + 0.03) * -0.12 * s, yy, zz))
        for i in range(len(prof) - 1):
            fs += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
        fs += [tuple(reversed(range(n))), tuple(range((len(prof) - 1) * n, len(prof) * n))]
        obs.append(mesh_object('shoe', vs, fs))
    return join('zapatos', obs)


# ---------- tunic ----------
WAIST_Z = 1.065
WAIST = (0.158, 0.118)
HEM_Z = 0.075


def proxy(name, source, voxel=0.013, push=0.0):
    """Light copy of a mesh used only as a cloth collider."""
    ob = source.copy()
    ob.data = source.data.copy()
    ob.name = name
    ob.modifiers.clear()
    SCENE.collection.objects.link(ob)
    r = ob.modifiers.new('r', 'REMESH')
    r.mode, r.voxel_size = 'VOXEL', voxel
    if push:
        d = ob.modifiers.new('d', 'DISPLACE')
        d.strength, d.mid_level = push, 0
    return bake_modifiers(ob)


def build_skirt():
    n = 200
    zs = np.concatenate([np.linspace(WAIST_Z + 0.03, WAIST_Z - 0.05, 7), np.linspace(WAIST_Z - 0.065, HEM_Z, 66)])
    ph = np.random.default_rng(4).uniform(0, 2 * PI, 6)
    vs, fs, uv = [], [], []
    for z in zs:
        d = max(0.0, (WAIST_Z - z) / (WAIST_Z - HEM_Z))
        rx = WAIST[0] + 0.065 * smoothstep(0, 0.35, d) + 0.105 * d
        ry = WAIST[1] + 0.065 * smoothstep(0, 0.35, d) + 0.100 * d
        amp = 0.003 + 0.0095 * smoothstep(0.02, 0.6, d)      # a plain, nearly smooth skirt
        for k in range(n):
            a = 2 * PI * k / n
            # Warped angle: folds bunch irregularly around the waist
            warp = a + 0.10 * math.sin(3 * a + ph[0]) + 0.05 * math.sin(7 * a + ph[1])
            w = math.sin(18 * warp) * (1 - 0.9 * smoothstep(0.05, 0.45, d)) + math.sin(9 * warp + ph[2]) * smoothstep(0.1, 0.7, d)
            vs.append(((rx + amp * w) * math.cos(a), (ry + amp * w) * math.sin(a), z))
            uv.append((k / n * 1.6, z))
    for i in range(len(zs) - 1):
        fs += [(i * n + k, (i + 1) * n + k, (i + 1) * n + (k + 1) % n, i * n + (k + 1) % n) for k in range(n)]
    ob = mesh_object('falda', vs, fs)
    simulate(ob, {i: 1.0 for i in range(7 * n)}, 55, mass=0.3, bend=9.0, tension=25, quality=7)
    relax(ob, 12)
    set_uv(ob, uv)
    return ob


def build_blouse():
    """Blouse and sleeves as one continuous cloth, cut from an inflated upper body."""
    table = [(0.97, 0.160, 0.120, 0), (1.04, 0.158, 0.119, 0), (1.09, 0.174, 0.134, 0), (1.18, 0.190, 0.146, 0), (1.30, 0.194, 0.145, 0),
             (1.38, 0.185, 0.126, 0.005), (1.44, 0.125, 0.094, 0.010), (1.475, 0.072, 0.072, 0.012), (1.53, 0.068, 0.068, 0.006)]
    n, vs, fs = 64, [], []
    zs = np.linspace(0.97, 1.53, 50)
    for z in zs:
        rx, ry, oy = lerp_table(z, table)
        vs += [(rx * math.cos(a), oy + ry * math.sin(a), z) for a in np.linspace(0, 2 * PI, n, endpoint=False)]
    for i in range(len(zs) - 1):
        fs += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    fs += [tuple(reversed(range(n))), tuple(range((len(zs) - 1) * n, len(zs) * n))]
    parts = [mesh_object('b', vs, fs)]
    for s in (-1, 1):
        sh, el, wr = [Vector(p) for p in ARMS[s]]
        d = (wr - el).normalized()
        parts += [limb((0.02 * s, 0.012, 1.424), sh, 0.060, 0.060), limb(sh, el, 0.064, 0.064), limb(el, wr + d * 0.10, 0.062, 0.050)]
    ob = join('blusa', parts)
    r = ob.modifiers.new('r', 'REMESH')
    r.mode, r.voxel_size = 'VOXEL', 0.0085
    sm = ob.modifiers.new('s', 'SMOOTH')
    sm.factor, sm.iterations = 0.5, 10
    bake_modifiers(ob)
    # Open neck, waist and cuffs with clean cuts
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    def near_forearm(c, s, reach):
        el, wr = [Vector(p) for p in ARMS[s][1:]]
        return along(c, el, wr + (wr - el).normalized() * 0.16)[1] < reach

    cuts = [((0, 0, 1.490), (0, 0, 1), lambda c: math.hypot(c.x, c.y) < 0.11),
            ((0, 0, WAIST_Z - 0.035), (0, 0, -1), lambda c: abs(c.x) < 0.205 and not any(near_forearm(c, s, 0.072) for s in (-1, 1)))]
    for s in (-1, 1):
        el, wr = [Vector(p) for p in ARMS[s][1:]]
        d = (wr - el).normalized()
        cuts.append((wr + d * 0.034, d, lambda c, s=s: near_forearm(c, s, 0.085)))
    for co, no, inside in cuts:
        co, no = Vector(co), Vector(no)
        near = [f for f in bm.faces if inside is None or inside(f.calc_center_median())]
        geom = list({e for f in near for e in f.edges}) + near + list({v for f in near for v in f.verts})
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, dist=1e-5)
        bm.faces.ensure_lookup_table()
        kill = [f for f in bm.faces if (f.calc_center_median() - co).dot(no) > 0 and (inside is None or inside(f.calc_center_median()))]
        bmesh.ops.delete(bm, geom=kill, context='FACES')
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0012)
    bm.to_mesh(ob.data)
    bm.free()
    P = coords(ob)
    pins = {}
    for i, (x, y, z) in enumerate(P):
        if z > 1.474 and math.hypot(x, y) < 0.1:
            pins[i] = 1.0
        elif z < WAIST_Z + 0.004 and abs(x) < 0.2:
            pins[i] = 1.0
    # Spare cloth (negative shrink) wrinkles into real folds
    SPARE['v'] = -0.012
    simulate(ob, pins, 60, mass=0.25, bend=16.0, tension=30, quality=7)
    SPARE['v'] = 0
    relax(ob, 14)
    P = coords(ob)
    set_uv(ob, np.stack([np.arctan2(P[:, 1], P[:, 0]) * 0.2 + P[:, 0], P[:, 2]], 1))
    return ob


# ---------- cord ----------
CORD_R = 0.0056
LINE_X = 0.034                       # the tassels hang slightly to one side
TASSEL_Z = [0.915 - 0.166 * i for i in range(5)]


def surface(*names):
    """BVH over the evaluated world geometry of the named objects."""
    vs, fs = [], []
    for k in names:
        o = SCENE.objects[k]
        base = len(vs)
        vs += [o.matrix_world @ v.co for v in o.data.vertices]
        fs += [[base + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(vs, fs)


def front_y(bvh, x, z, default):
    hit = bvh.ray_cast(Vector((x, -1.5, z)), Vector((0, 1, 0)))
    return hit[0].y if hit[0] else default


def taut_loop(bvh, z, n=180):
    """Cross-section of a taut rope around the cloth at height z: its convex hull."""
    pts = []
    for a in np.linspace(0, 2 * PI, n, endpoint=False):
        d = Vector((math.cos(a), math.sin(a), 0))
        # From the inside out, so the sleeves are never taken for the waist
        o, last = Vector((0, 0, z)), None
        while True:
            hit = bvh.ray_cast(o, d, 0.205 - o.xy.length)
            if not hit[0]:
                break
            last = hit[0]
            o = hit[0] + d * 0.0008
        if last:
            pts.append((last.x, last.y))
    pts = sorted(set(pts))

    def half(seq):
        out = []
        for p in seq:
            while len(out) > 1 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0:
                out.pop()
            out.append(p)
        return out[:-1]
    hull = np.array(half(pts) + half(pts[::-1]))
    ang = np.unwrap(np.arctan2(hull[:, 1], hull[:, 0]))
    rad = np.hypot(hull[:, 0], hull[:, 1])
    o = np.argsort(ang)
    grid = np.linspace(0, 2 * PI, n, endpoint=False)
    A = np.concatenate([ang[o] - 2 * PI, ang[o], ang[o] + 2 * PI])
    R = np.interp(grid, A, np.tile(rad[o], 3))
    for _ in range(6):
        R = (np.roll(R, 1) + R + np.roll(R, -1)) / 3
    return R


def build_cord(cloth=('falda', 'blusa')):
    bvh = surface(*cloth)
    turns, n = 7, 90
    z0 = WAIST_Z - 0.046
    pitch = CORD_R * 2.02
    R = np.max([taut_loop(bvh, z0 + pitch * k) for k in range(turns + 1)], axis=0)[::180 // n]
    pts = []
    for i in range(turns * n + 1):
        a = 2 * PI * i / n - PI / 2 + 0.24
        k = int(round((a % (2 * PI)) / (2 * PI) * n)) % n
        t = i / n
        wob = 0.0012 * noise.noise(Vector((math.cos(a) * 1.3, math.sin(a) * 1.3, t * 3)))
        rr = R[k] + CORD_R * 0.9 + abs(wob)
        pts.append((rr * math.cos(a), rr * math.sin(a), z0 + pitch * (t + 0.0) + wob))
    parts = [tube('cordon_vueltas', pts, CORD_R, 7)]
    # Two strands from the neck down to the waist
    ztop, zbot = 1.425, z0 + pitch * turns - 0.004
    line = []
    for q in np.linspace(0, 1, 46):
        z = zbot + (ztop - zbot) * q
        x = -0.020 - 0.052 * q ** 1.3
        line.append(Vector((x, front_y(bvh, x, z, -0.13) - CORD_R * 0.8, z)))
    back = []                          # lies on the shoulders, around the neck band
    for a in np.linspace(PI + 0.62, -0.62, 40):
        x, y = 0.094 * math.cos(a), 0.012 + 0.096 * math.sin(a)
        hit = bvh.ray_cast(Vector((x, y, 1.7)), Vector((0, 0, -1)))
        back.append(Vector((x, y, (hit[0].z if hit[0] else 1.45) + CORD_R * 0.9)))
    right = []
    for q in np.linspace(1, 0, 46):
        z = zbot + (ztop - zbot) * q
        x = 0.030 + 0.042 * q ** 1.3
        right.append(Vector((x, front_y(bvh, x, z, -0.13) - CORD_R * 0.8, z)))
    path = line + back + right
    P = np.array([tuple(p) for p in path])
    for _ in range(5):                 # taut, not glued to every wrinkle
        P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    parts.append(tube('cordon_pecho', P, CORD_R * 0.95, 8))
    # Hitch under the turns, where the hanging line starts
    y = front_y(bvh, LINE_X, z0, -0.13) - CORD_R * 2.6
    hitch = [(LINE_X + 0.021 * math.sin(a) - 0.012, y - 0.004 * math.sin(a * 2), z0 - 0.014 + 0.014 * math.cos(a)) for a in np.linspace(0.2, 2 * PI, 36)]
    parts.append(tube('cordon_lazo', hitch, CORD_R * 0.95, 8))
    join('cordon', parts)


def tassel_line(bvh):
    """Hanging line: vertical, pushed out only where the skirt is in front of it."""
    zs = np.linspace(WAIST_Z - 0.05, TASSEL_Z[-1], 90)
    ys = np.array([min(front_y(bvh, LINE_X + dx, z, -0.13) for dx in (-0.03, 0, 0.03)) for z in zs])
    ys = np.minimum.accumulate(ys)
    for _ in range(30):
        ys[1:-1] = np.minimum(ys[1:-1], (ys[:-2] + ys[2:]) / 2)
    return zs, ys - 0.006


def build_tassels():
    rng = np.random.default_rng(11)
    bvh = surface('falda')
    zs, ys = tassel_line(bvh)
    at = lambda z: float(np.interp(-z, -zs, ys))
    # One tassel: bound yarn head and a loose fringe. The five share this mesh.
    parts = []
    n, prof = 72, [(0.004, 0.0), (0.012, -0.001), (0.021, -0.006), (0.0262, -0.015), (0.0268, -0.025), (0.0235, -0.034), (0.0185, -0.040), (0.0200, -0.046)]
    vs, fs, uv = [], [], []
    for i, (rad, z) in enumerate(prof):
        for k in range(n + 1):
            a = 2 * PI * k / n
            rr = rad * (1 + 0.045 * math.cos(a * 24 + i * 0.25))
            vs.append((rr * math.cos(a), rr * math.sin(a), z))
            uv.append((k / n * 0.17, z))
    for i in range(len(prof) - 1):
        fs += [(i * (n + 1) + k, (i + 1) * (n + 1) + k, (i + 1) * (n + 1) + k + 1, i * (n + 1) + k + 1) for k in range(n)]
    head = mesh_object('t', vs, fs)
    set_uv(head, uv)
    parts.append(head)
    ring = [(0.0198 * math.cos(a), 0.0198 * math.sin(a), -0.0405 + 0.0008 * math.sin(a * 2)) for a in np.linspace(0, 2 * PI, 30)]
    parts.append(tube('t', ring, 0.0022, 6))
    for layer, count, spread, length in ((0, 46, 0.026, 0.080), (1, 62, 0.041, 0.084), (2, 74, 0.053, 0.078)):
        for j in range(count):
            a = 2 * PI * (j + rng.uniform(-0.45, 0.45)) / count
            sp = spread * rng.uniform(0.86, 1.1)
            ln = length * rng.uniform(0.82, 1.12)
            tw = rng.uniform(-0.28, 0.28)
            wav = rng.uniform(0, 6)
            pts = []
            for q in np.linspace(0, 1, 8):
                rad = 0.0165 + (sp - 0.0165) * (1 - (1 - q) ** 2.1)
                b = a + tw * q * q + 0.03 * math.sin(q * 7 + wav)
                pts.append((rad * math.cos(b), rad * math.sin(b), -0.040 + 0.006 * math.sin(q * PI) * (layer == 2) - ln * q ** 1.25))
            parts.append(tube('t', pts, lambda t: 0.0020 - 0.0005 * t, 4))
    base = join('borla_1', parts)
    # Flattened against the skirt
    P = coords(base)
    P[:, 1] = np.where(P[:, 1] > 0, P[:, 1] * 0.45, P[:, 1])
    set_coords(base, P)
    for i, z in enumerate(TASSEL_Z):
        o = base if i == 0 else base.copy()
        if i:
            o.name = f'borla_{i + 1}'
            SCENE.collection.objects.link(o)
        slope = math.atan2(at(z - 0.06) - at(z), 0.06)
        o.location = (LINE_X, at(z) - 0.004, z)
        o.rotation_euler = (slope * 0.8, 0, rng.uniform(-0.12, 0.12))
        k = rng.uniform(0.97, 1.05)
        o.scale = (k * (1 if i % 2 else -1), k, k)
    line = [(LINE_X, at(z) - 0.004, z) for z in np.linspace(WAIST_Z - 0.052, TASSEL_Z[-1] - 0.004, 80)]
    tube('cordon_linea', line, CORD_R * 0.8, 8)


# ---------- capirote ----------
HOOD_TOP = 1.774
EYES = [(s * 0.0315, 1.652) for s in (-1, 1)]


def build_hood():
    """Soft hood: wraps the head, open eye holes, and a front tail that narrows on the chest."""
    M, K = 216, 170
    chest = surface('manto', 'cierre', 'cuello')
    # Head below the crown; the crown itself is half a superellipsoid
    BASE = 1.672
    prof = [(1.40, 0.070, 0.080, -0.012), (1.50, 0.072, 0.084, -0.012), (1.56, 0.0755, 0.091, -0.010), (1.62, 0.0805, 0.099, -0.005), (BASE, 0.082, 0.1015, -0.001)]
    fine = np.linspace(1.40, BASE, 60)
    cols = []
    for c in range(1, 4):
        v = np.interp(fine, [p[0] for p in prof], [p[c] for p in prof])
        for _ in range(60):
            v[1:-1] = (v[:-2] + v[2:]) / 2
        cols.append(v)
    deep = lambda t: 1 - smoothstep(math.radians(5), math.radians(66), abs(t)) ** 0.62

    # The tail hangs taut over the mantle's folds: it follows their outer envelope
    xs, zz = np.linspace(-0.10, 0.10, 41), np.linspace(1.15, 1.56, 70)
    env = np.array([[front_y(chest, x, z, -0.09) for x in xs] for z in zz])
    env = np.min([np.roll(env, d, axis=1) for d in range(-7, 8)], axis=0)
    for _ in range(25):
        env[1:-1] = (env[:-2] + env[2:]) / 2 * 0.6 + env[1:-1] * 0.4
        env[:, 1:-1] = (env[:, :-2] + env[:, 2:]) / 2 * 0.6 + env[:, 1:-1] * 0.4

    def envelope(x, z):
        j, i = np.interp(x, xs, np.arange(41)), np.interp(z, zz, np.arange(70))
        a, b = min(int(i), 68), min(int(j), 39)
        p, q = i - a, j - b
        return env[a, b] * (1 - p) * (1 - q) + env[a + 1, b] * p * (1 - q) + env[a, b + 1] * (1 - p) * q + env[a + 1, b + 1] * p * q

    vs, uv, fs = [], [], []
    TOP = 44                                  # rows on the crown
    for i in range(K + 1):
        for k in range(M + 1):
            th = 2 * PI * k / M - PI          # 0 = front
            hem = 1.514 - 0.010 * math.cos(th) - 0.318 * deep(th)
            if i <= TOP:
                g = max(0.004, i / TOP) * PI / 2
                z = BASE + (HOOD_TOP - BASE) * math.cos(g) ** 0.92
                f = math.sin(g) ** 0.90
                rx, ry, oy = 0.082 * f, 0.1015 * f, -0.001 + 0.004 * (1 - f)
            else:
                z = BASE - (BASE - hem) * (i - TOP) / (K - TOP)
                rx, ry, oy = [float(np.interp(z, fine, c)) for c in cols]
            x, y = rx * math.sin(th), oy - ry * math.cos(th)
            if z < 1.56 and abs(th) < math.radians(82):
                b = smoothstep(1.56, 1.47, z) * smoothstep(math.radians(82), math.radians(56), abs(th))
                x *= 1 + 0.20 * b * smoothstep(1.40, 1.47, z)          # clears the collar
                y = y * (1 - b) + min(y, envelope(x, z) - 0.007) * b
            vs.append((x, y, z))
            uv.append((x if abs(th) < PI / 2 else x + math.copysign(0.2, x), z))
    for i in range(K):
        fs += [(i * (M + 1) + k, i * (M + 1) + k + 1, (i + 1) * (M + 1) + k + 1, (i + 1) * (M + 1) + k) for k in range(M)]
    ob = mesh_object('capirote', vs, fs)
    set_uv(ob, uv)
    flat = np.array(vs)
    theta = np.tile(2 * PI * np.arange(M + 1) / M - PI, K + 1)
    import bmesh
    # Sew the back seam
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    lx = bm.verts.layers.float_vector.new('flat')
    bm.verts.ensure_lookup_table()
    for v, p, t in zip(bm.verts, flat, theta):
        v[lx] = Vector((p[0] if abs(t) < PI / 2 else 9, 0, p[2]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
    bm.to_mesh(ob.data)
    bm.free()
    P = coords(ob)
    relax(ob, 10)
    # Soft vertical folds that start under the chin and open down the tail
    P = coords(ob)
    th = np.arctan2(P[:, 0], -(P[:, 1] - 0.0))
    for i, (x, y, z) in enumerate(P):
        k = smoothstep(1.60, 1.44, z)
        front = smoothstep(1.35, 0.7, abs(th[i]))
        fold = (0.0040 * math.sin(x * 118 + 4.0 * z + 0.6) + 0.0018 * math.sin(x * 215 - 6 * z)) * (0.25 + 0.75 * smoothstep(1.33, 1.42, z))
        nape = 0.0030 * math.sin(th[i] * 11 + 9 * z) * (1 - front)
        head = 0.0012 * noise.noise(Vector((x * 14, y * 14, z * 9)))
        d = k * (front * fold + nape) + head
        n = Vector((x, y * (1 + front), 0)).normalized()
        P[i] += np.array((n.x * d, n.y * d, 0))
    set_coords(ob, P)
    relax(ob, 3)
    # Almond eye holes: snap the nearest vertices to the outline, then open it
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    lx = bm.verts.layers.float_vector['flat']
    A, B = 0.0185, 0.0092

    def almond(x, z, s):
        u = x * math.cos(0.10 * s) + z * math.sin(0.10 * s)
        w = -x * math.sin(0.10 * s) + z * math.cos(0.10 * s)
        return math.hypot(u / A, w / (B * math.sqrt(max(1e-3, 1 - min(1, abs(u / A)) ** 2 * 0.55))))
    for (ex, ez) in EYES:
        s = math.copysign(1, ex)
        val = lambda v: almond(v[lx].x - ex, v[lx].z - ez, s)
        near = [v for v in bm.verts if v[lx].x < 1 and abs(v[lx].x - ex) < 0.04 and abs(v[lx].z - ez) < 0.03]
        inside = {v for v in near if val(v) < 1.12}
        bmesh.ops.delete(bm, geom=list({f for v in inside for f in v.link_faces}), context='FACES')
        rim = [v for v in bm.verts if v[lx].x < 1 and abs(v[lx].x - ex) < 0.04 and abs(v[lx].z - ez) < 0.03 and v.is_boundary]
        # Boundary vertices, in order around the eye, go to evenly spaced points of the outline
        rim.sort(key=lambda v: math.atan2(v[lx].z - ez, (v[lx].x - ex) * B / A))
        dense = []
        for t in np.linspace(-PI, PI, 720, endpoint=False):
            dx, dz = math.cos(t) * A / B, math.sin(t)
            lo, hi = 0.0, 0.05
            for _ in range(24):
                mid = (lo + hi) / 2
                lo, hi = (mid, hi) if almond(dx * mid, dz * mid, s) < 1 else (lo, mid)
            dense.append((ex + dx * lo, ez + dz * lo))
        D = np.array(dense)
        arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([D, D[:1]]), axis=0), axis=1))])
        front = surface('capirote')
        for i, v in enumerate(rim):
            q = i / len(rim) * arc[-1]
            x = float(np.interp(q, arc, np.append(D[:, 0], D[0, 0])))
            z = float(np.interp(q, arc, np.append(D[:, 1], D[0, 1])))
            v.co = Vector((x, front_y(front, x, z, v.co.y), z))
        ring = {w for v in rim for e in v.link_edges for w in [e.other_vert(v)]} - set(rim)
        ring |= {w for v in ring for e in v.link_edges for w in [e.other_vert(v)]} - set(rim)
        for _ in range(8):
            for v in ring:
                v.co = v.co * 0.4 + sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges) * 0.6
    bm.to_mesh(ob.data)
    bm.free()
    # White cross sewn near the end of the tail
    hood = surface('capirote')
    strips = []
    for (x0, x1, z0, z1, lift) in ((-0.0062, 0.0062, 1.222, 1.338, 0.0022), (-0.020, 0.020, 1.297, 1.3085, 0.0024)):
        nx, nz = max(2, round((x1 - x0) / 0.004)), max(2, round((z1 - z0) / 0.004))
        vv, ff = [], []
        for i in range(-1, nx + 2):
            for j in range(-1, nz + 2):
                x = x0 + (x1 - x0) * min(max(i, 0), nx) / nx
                z = z0 + (z1 - z0) * min(max(j, 0), nz) / nz
                edge = i in (-1, nx + 1) or j in (-1, nz + 1)
                vv.append((x, front_y(hood, x, z, front_y(hood, 0, z, -0.16)) + (0.001 if edge else -lift), z))
        m = nz + 3
        for i in range(nx + 2):
            ff += [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for j in range(m - 1)]
        o = mesh_object('cruz_capirote', vv, ff)
        set_uv(o, [(v[0], v[2]) for v in vv])
        strips.append(o)
    join('cruz_capirote', strips)


# ---------- mantle ----------
class Mantle:
    """Square cloth worn as a diamond. (u, v) in [-1, 1] are its flat axes, so
    trims (cross, zip) are laid out flat and mapped onto the draped result."""
    N = 116
    SIDE, LONG = 0.60, 0.69
    FRAMES = 95
    NECK, NECK_Y, NECK_Z = 0.079, 0.012, 1.492

    def flat(self, u, v):
        return (u - v) / 2 * self.SIDE, (u + v) / 2 * self.LONG

    def build(self):
        N = self.N
        vs, uv = [], []
        for i in range(N + 1):
            for j in range(N + 1):
                x, y = self.flat(2 * i / N - 1, 2 * j / N - 1)
                y += self.NECK_Y
                rr = math.hypot(x, y - self.NECK_Y)
                h = 2 * self.SIDE / N
                if self.NECK - h * 0.75 < rr < self.NECK + h * 0.45:
                    x, y = x / rr * self.NECK, self.NECK_Y + (y - self.NECK_Y) / rr * self.NECK
                vs.append((x, y, self.NECK_Z))
                uv.append((x, y))
        fs, hole = [], set()
        for i in range(N):
            for j in range(N):
                f = (i * (N + 1) + j, (i + 1) * (N + 1) + j, (i + 1) * (N + 1) + j + 1, i * (N + 1) + j + 1)
                c = np.mean([vs[k][:2] for k in f], axis=0)
                if math.hypot(c[0], c[1] - self.NECK_Y) < self.NECK - 1e-4:
                    hole.update(f)
                    continue
                fs.append(f)
        ob = mesh_object('manto', vs, fs)
        ring = {k: 1.0 for f in fs for k in f if math.hypot(vs[k][0], vs[k][1] - self.NECK_Y) < self.NECK + 0.002}
        used = {k for f in fs for k in f}
        pins = {k: 1.0 for k in range(len(vs)) if k in ring or k not in used}
        # The back point is starched, so the cross sewn on it hangs flat
        panel = {k: smoothstep(0.17, 0.09, abs(x)) * smoothstep(0.24, 0.34, y - self.NECK_Y) for k, (x, y) in enumerate(uv)}
        panel = {k: w for k, w in panel.items() if w > 0}
        simulate(ob, pins, self.FRAMES, mass=0.24, bend=45.0, tension=30, quality=8, dist=0.006, damping=1.5, starch=(panel, 900.0))
        relax(ob, 5)
        set_uv(ob, uv)
        self.ob = ob
        self.sample()

    def sample(self):
        """Grid positions and normals of the draped cloth, for sewing trims on it."""
        N, ob = self.N, self.ob
        self.P = coords(ob).reshape(N + 1, N + 1, 3)
        du = np.gradient(self.P, axis=0)
        dv = np.gradient(self.P, axis=1)
        nn = np.cross(du, dv)
        self.Nr = nn / np.maximum(np.linalg.norm(nn, axis=2, keepdims=True), 1e-9)

    def at(self, x, y, lift):
        """Point on the draped cloth for flat coordinates (x, y from the neck centre)."""
        a, b = x / self.SIDE * 2, y / self.LONG * 2
        fi, fj = ((a + b) / 2 + 1) / 2 * self.N, ((b - a) / 2 + 1) / 2 * self.N
        i, j = min(max(int(fi), 0), self.N - 1), min(max(int(fj), 0), self.N - 1)
        p, q = fi - i, fj - j
        w = [(i, j, (1 - p) * (1 - q)), (i + 1, j, p * (1 - q)), (i + 1, j + 1, p * q), (i, j + 1, (1 - p) * q)]
        P = sum(self.P[a_, b_] * k for a_, b_, k in w)
        n = sum(self.Nr[a_, b_] * k for a_, b_, k in w)
        return P + n / np.linalg.norm(n) * lift

    def patch(self, name, x0, x1, y0, y1, lift, step=0.006, edge=0.0):
        """Cloth strip following the drape; borders dip in so it reads as sewn on."""
        nx, ny = max(2, round((x1 - x0) / step)), max(2, round((y1 - y0) / step))
        vs, fs, uv = [], [], []
        for i in range(-1, nx + 2):
            for j in range(-1, ny + 2):
                x = x0 + (x1 - x0) * min(max(i, 0), nx) / nx
                y = y0 + (y1 - y0) * min(max(j, 0), ny) / ny
                out = i in (-1, nx + 1) or j in (-1, ny + 1)
                vs.append(self.at(x, y, -0.003 if out else lift))
                uv.append((x, y))
        m = ny + 3
        for i in range(nx + 2):
            fs += [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for j in range(m - 1)]
        ob = mesh_object(name, vs, fs)
        set_uv(ob, uv)
        return ob


def build_mantle():
    m = Mantle()
    m.build()
    # Blue cross, same cloth as the tunic, near the back point
    a = m.patch('cruz_manto', -0.0095, 0.0095, 0.385, 0.565, 0.0022)
    b = m.patch('cruz_manto_b', -0.062, 0.062, 0.437, 0.456, 0.0024)
    join('cruz_manto', [a, b])
    # Front placket with the zip
    m.patch('cierre', -0.011, 0.011, -0.36, -0.082, 0.0016)
    # Stand-up collar, open at the front
    n, rows = 84, 7
    vs, fs, uv = [], [], []
    for i in range(rows):
        q = i / (rows - 1)
        for k in range(n + 1):
            a = -PI / 2 + 0.05 + 0.07 * q + (2 * PI - 0.10 - 0.14 * q) * k / n
            back = 0.5 + 0.5 * math.sin(a)
            r = m.NECK + 0.0005 - 0.006 * q + 0.003 * q * q
            z = m.NECK_Z - 0.005 + (0.040 + 0.008 * back) * q - 0.012 * q * (1 - back) ** 3
            vs.append((r * math.cos(a), m.NECK_Y + r * math.sin(a) - 0.006 * q * (1 - back), z))
            uv.append((a * 0.08, z))
    for i in range(rows - 1):
        fs += [(i * (n + 1) + k, i * (n + 1) + k + 1, (i + 1) * (n + 1) + k + 1, (i + 1) * (n + 1) + k) for k in range(n)]
    c = mesh_object('cuello', vs, fs)
    set_uv(c, uv)
    sol = c.modifiers.new('s', 'SOLIDIFY')
    sol.thickness, sol.offset = 0.0028, 1
    bake_modifiers(c)
    return m


def save(name):
    bpy.ops.wm.save_as_mainfile(filepath=f'{WORK}/{name}.blend', copy=True)


def build_neckband():
    """Blue stand-up band that finishes the tunic's neck, under the mantle's collar."""
    n, rows, vs, fs = 72, 6, [], []
    for i in range(rows):
        q = i / (rows - 1)
        for k in range(n):
            a = 2 * PI * k / n
            r = 0.0735 - 0.0065 * q + 0.004 * (1 - q) ** 2
            vs.append((r * math.cos(a), 0.012 + r * math.sin(a) - 0.004 * q, 1.468 + 0.040 * q + 0.006 * math.sin(a) * q))
    for i in range(rows - 1):
        fs += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    ob = mesh_object('tirilla', vs, fs)
    sol = ob.modifiers.new('s', 'SOLIDIFY')
    sol.thickness, sol.offset = 0.0025, 1
    bake_modifiers(ob)
    P = coords(ob)
    set_uv(ob, np.stack([np.arctan2(P[:, 1], P[:, 0]) * 0.07, P[:, 2]], 1))


def stage1():
    body = build_body()
    build_shoes()
    low = proxy('col_body', body)
    collider(low)
    print('body', len(body.data.vertices), 'collider', len(low.data.vertices), flush=True)
    build_skirt()
    build_blouse()
    build_neckband()


def drop_colliders():
    for o in [o for o in SCENE.objects if o.name.startswith('col_')]:
        bpy.data.objects.remove(o)


def merged_collider(names, thickness, friction, bumps=()):
    """One collider. `bumps` are (points, radius, height): the cloth surface swells
    there, which stands for the cord without stacking contradictory surfaces."""
    from mathutils.kdtree import KDTree
    src = []
    for k in names:
        o = SCENE.objects[k].copy()
        o.data = o.data.copy()
        SCENE.collection.objects.link(o)
        if k == 'maniqui':
            d = o.modifiers.new('d', 'DECIMATE')
            d.ratio = 0.06
            bake_modifiers(o)
        elif bumps:
            P = coords(o)
            out = np.zeros(len(P))
            for pts, radius, height in bumps:
                kd = KDTree(len(pts))
                for i, p in enumerate(pts):
                    kd.insert(Vector(p), i)
                kd.balance()
                for i, p in enumerate(P):
                    out[i] = max(out[i], height * (1 - smoothstep(0.35 * radius, radius, kd.find(Vector(p))[2])))
            axis = P * [1, 1, 0]
            axis /= np.maximum(np.linalg.norm(axis, axis=1, keepdims=True), 1e-6)
            set_coords(o, P + axis * out[:, None])
        src.append(o)
    col = join('col_vestido', src)
    collider(col, thickness, friction)
    print('collider', len(col.data.vertices), flush=True)


def stage2():
    drop_colliders()
    build_cord()


def stage3():
    rope = [tuple(p) for p in coords(SCENE.objects['cordon'])[::6]]
    # The first tassel sits under the front point of the mantle
    zs, ys = tassel_line(surface('falda'))
    tassel = [(LINE_X, float(np.interp(-z, -zs, ys)), z) for z in np.linspace(TASSEL_Z[0] - 0.09, TASSEL_Z[0], 6)]
    merged_collider(['falda', 'blusa', 'maniqui'], 0.005, 6, [(rope, 0.026, 0.012), (tassel, 0.075, 0.034)])
    build_mantle()


def stage4():
    drop_colliders()
    build_tassels()
    build_hood()


# ---------- web export ----------
# Garment -> meshes, and the material (cloth colour) of each mesh
PIECES = {
    'tunica': ['falda', 'blusa', 'tirilla', 'pretina'],
    'capirote': ['capirote', 'cruz_capirote'],
    'cordon': ['cordon', 'cordon_linea', 'borla_1', 'borla_2', 'borla_3', 'borla_4', 'borla_5'],
    'panoleta': ['manto', 'cierre', 'cuello', 'cruz_manto'],
    'maniqui': ['maniqui', 'zapatos'],
}
MATERIAL = {'falda': 'turqui', 'blusa': 'turqui', 'tirilla': 'turqui', 'pretina': 'turqui', 'capirote': 'turqui', 'cruz_manto': 'turqui',
            'cruz_capirote': 'blanco', 'manto': 'blanco', 'cierre': 'blanco', 'cuello': 'blanco', 'maniqui': 'maniqui', 'zapatos': 'zapatos'}
KEEP = {'maniqui': 0.05, 'capirote': 0.26, 'blusa': 0.45, 'falda': 0.55}


def build_waistband():
    """Strip that covers the seam between blouse and skirt, under the cord."""
    cloth = surface('falda', 'blusa')
    R = np.max([taut_loop(cloth, z, 120) for z in np.linspace(1.0, 1.08, 9)], axis=0)
    vs, fs, uv = [], [], []
    rows = [(1.000, -0.012), (1.004, -0.0015), (1.012, 0.0002), (1.040, 0.0004), (1.068, 0.0002), (1.076, -0.0015), (1.080, -0.012)]
    for z, out in rows:
        for k in range(121):
            a = 2 * PI * k / 120
            rr = R[k % 120] + out
            vs.append((rr * math.cos(a), rr * math.sin(a), z))
            uv.append((a * 0.15, z))
    for i in range(len(rows) - 1):
        fs += [(i * 121 + k, i * 121 + k + 1, (i + 1) * 121 + k + 1, (i + 1) * 121 + k) for k in range(120)]
    set_uv(mesh_object('pretina', vs, fs), uv)


def orient(ob):
    """Outward normals. Open cloth has no inside, so it is judged from the body's axis."""
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if ob.name.startswith(('cordon', 'borla')) or ob.get('threads'):
        # Each rope or thread is its own island: outward from the island's own centre line
        seen = set()
        for seed in bm.faces:
            if seed in seen:
                continue
            island, stack = [], [seed]
            seen.add(seed)
            while stack:
                f = stack.pop()
                island.append(f)
                for e in f.edges:
                    for g in e.link_faces:
                        if g not in seen:
                            seen.add(g)
                            stack.append(g)
            # Signed volume tells whether a (nearly closed) tube is inside out
            vol = sum(f.calc_area() * f.normal.dot(f.calc_center_median() - seed.verts[0].co) for f in island)
            if vol < 0:
                bmesh.ops.reverse_faces(bm, faces=island)
    else:
        flux = sum(f.calc_area() * f.normal.dot(f.calc_center_median() - Vector((0, 0.01, 1.2))) for f in bm.faces)
        if flux < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()


def bake_occlusion(ob, bvh, strength=1.0, rays=56, reach=0.22):
    """Ambient occlusion of a garment on itself, stored as vertex colour."""
    rng = np.random.default_rng(2)
    u, v = rng.random(rays), rng.random(rays)
    local = np.stack([np.sqrt(u) * np.cos(2 * PI * v), np.sqrt(u) * np.sin(2 * PI * v), np.sqrt(1 - u)], 1)
    col = ob.data.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')
    for i, vert in enumerate(ob.data.vertices):
        n = (ob.matrix_world.to_3x3() @ vert.normal).normalized()
        t = n.orthogonal().normalized()
        b = n.cross(t)
        o = ob.matrix_world @ vert.co + n * 0.0015
        shade = 0.0
        for x, y, z in local:
            hit = bvh.ray_cast(o, t * x + b * y + n * z, reach)
            if hit[0]:
                shade += 1 - hit[3] / reach
        k = max(0.0, 1 - 1.05 * shade / rays) ** 1.15
        k = 1 - strength * (1 - k)
        col.data[i].color = (k, k, k, 1)
    ob.data.color_attributes.active_color = col


def shared(ob):
    """Tassels are instances: one mesh, several objects."""
    return ob.data.users > 1


def export(filename, pieces, material, keep):
    """Clean the garments, bake their occlusion and write one node per piece."""
    import bmesh
    for ob in [SCENE.objects[k] for names in pieces.values() for k in names]:
        if shared(ob):
            continue
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        bm.to_mesh(ob.data)
        bm.free()
        for a in [a.name for a in ob.data.attributes if a.name == 'flat']:
            ob.data.attributes.remove(ob.data.attributes[a])
        for layer in [] if ob.get('fitted_uv') else ob.data.uv_layers:       # metres -> [0, 1], so the UVs can be quantized
            for d in layer.uv:
                d.vector = d.vector / 20 + Vector((0.5, 0.5))
        if ob.name in keep:
            d = ob.modifiers.new('d', 'DECIMATE')
            d.ratio = keep[ob.name]
            bake_modifiers(ob)
    for piece, names in pieces.items():
        bvh = surface(*names)
        baked = set()
        for k in names:
            ob = SCENE.objects[k]
            if ob.data.name in baked:
                continue
            baked.add(ob.data.name)
            orient(ob)
            bake_occlusion(ob, bvh, 0.55 if piece == 'cordon' else 1.0)
            mat = bpy.data.materials.get(material.get(k, 'cuerda')) or bpy.data.materials.new(material.get(k, 'cuerda'))
            mat.use_backface_culling = False
            ob.data.materials.clear()
            ob.data.materials.append(mat)
            for p in ob.data.polygons:
                p.use_smooth = True
        root = bpy.data.objects.new(f'pieza_{piece}', None)
        SCENE.collection.objects.link(root)
        groups = {}
        for k in names:
            if not shared(SCENE.objects[k]):
                groups.setdefault(material.get(k, 'cuerda'), []).append(SCENE.objects[k])
        instances = [SCENE.objects[k] for k in names if shared(SCENE.objects[k])]
        obs = [join(f'{piece}_{m}', g) for m, g in groups.items()] + instances
        for ob in obs:
            ob.parent = root
        print(piece, sum(len(m.vertices) for m in {o.data for o in obs}), flush=True)
    bpy.ops.export_scene.gltf(filepath=f'{WORK}/{filename}', export_format='GLB', export_yup=True, export_apply=False,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_extras=False)


def stage5():
    drop_colliders()
    build_waistband()
    export('nazareno.glb', PIECES, MATERIAL, KEEP)


STAGES = {'1': stage1, '2': stage2, '3': stage3, '4': stage4, '5': stage5}

if __name__ == '__main__':
    import os
    WORK = os.getcwd()
    first = sys.argv[1] if len(sys.argv) > 1 else '1'
    last = sys.argv[2] if len(sys.argv) > 2 else first
    if first == '1':
        bpy.ops.wm.read_factory_settings(use_empty=True)
    else:
        bpy.ops.wm.open_mainfile(filepath=f'{WORK}/stage{int(first) - 1}.blend')
    SCENE = bpy.context.scene
    for n in range(int(first), int(last) + 1):
        STAGES[str(n)]()
        save(f'stage{n}')
