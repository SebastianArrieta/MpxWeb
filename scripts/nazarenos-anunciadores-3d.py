"""Builds the nazarenos that announce the pasos: trumpeter, bell ringer and matraca player.

They wear the same tunic, cord and mantle ("pañoleta") as the bearer, so this
script reuses the garments and the cloth simulation of nazareno-3d.py with other
arm poses, and adds what is theirs: the gathered hood, the purple sash, the two
white bands, the gloves and the instrument.

The embroidery is not modelled: sash, bands and banner carry UVs in
[0, 1] and the web viewer draws their emblems (src/three/bordados.ts).

Run from an empty folder, one per figure:

    uv run --no-project --python 3.13 --with bpy==5.3.1 <repo>/scripts/nazarenos-anunciadores-3d.py trompetero 1 5
    npx @gltf-transform/cli@4 meshopt trompetero.glb <repo>/public/media/models/nazareno-trompetero.glb \\
        --level high --quantize-texcoord 16

Figures: trompetero, campanero, matraquero. Stages: 1 tunic, 2 cord, 3 mantle,
4 the rest of the garments and the instrument, 5 export.
"""
import importlib.util
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector, noise

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location('nazareno', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nazareno-3d.py'))
B = importlib.util.module_from_spec(spec)
spec.loader.exec_module(B)
PI = math.pi
V = Vector
ROLE = ''


# ---------- poses ----------
def bend_arm(s, wrist, pole):
    """Shoulder, elbow and wrist of an arm that reaches `wrist`; the elbow points to `pole`."""
    sh, wrist, pole = V((B.SHOULDER[0] * s, *B.SHOULDER[1:])), V(wrist), V(pole)
    upper = (V(B.ELBOW) - V(B.SHOULDER)).length
    fore = (V(B.WRIST) - V(B.ELBOW)).length
    d = wrist - sh
    reach = min(d.length, (upper + fore) * 0.998)
    d.normalize()
    k = (upper ** 2 - fore ** 2 + reach ** 2) / (2 * reach)
    side = (pole - d * pole.dot(d)).normalized()
    elbow = sh + d * k + side * math.sqrt(max(0, upper ** 2 - k ** 2))
    return [tuple(sh), tuple(elbow), tuple(sh + d * reach)]


# The trumpet starts at the lips and points forward, slightly up
MOUTH = V((0, -0.100, 1.578))
AIM = V((0, -math.cos(0.15), math.sin(0.15)))
RISE = V((0, math.sin(0.15), math.cos(0.15)))

# side -> (grip centre, axis towards the thumb, wrist, elbow pole, grip radius)
GRIPS = {
    'trompetero': {1: (MOUTH + AIM * 0.185 + V((-0.009, 0, 0)), -AIM, V((0.052, 0.022, -0.072)), (0.75, 0.15, -1), 0.015),
                   -1: (MOUTH + AIM * 0.315 + V((-0.009, 0, 0)), -AIM, V((-0.052, 0.022, -0.072)), (-0.75, 0.15, -1), 0.015)},
    'campanero': {-1: (V((-0.292, -0.272, 1.115)), V((-0.16, -0.10, 1)).normalized(), V((0.004, 0.088, -0.006)), (-0.25, 0.3, -1), 0.013)},
    'matraquero': {-1: (V((-0.300, -0.240, 0.850)), V((1, 0, 0)), V((0.002, 0.012, 0.088)), (-0.5, 0.6, 0), 0.015)},
}


def fist(s, grip, grow=0.0):
    """Closed hand around a cylinder: wrist, palm on its outer side and four fingers wrapped over it."""
    G, axis, to_wrist, _, r = grip
    W = V(B.ARMS[s][2])
    w = to_wrist - axis * to_wrist.dot(axis)
    w.normalize()
    q = axis.cross(w) * -s
    at = lambda deg, rad, along: G + (q * math.cos(math.radians(deg)) - w * math.sin(math.radians(deg))) * rad + axis * along
    parts = []
    for i, (off, size) in enumerate([(0.030, 1.0), (0.010, 1.04), (-0.010, 1.0), (-0.029, 0.9)]):
        thick = 0.0098 * size
        knuckle = at(28, r + thick + 0.004, off)
        parts.append(B.limb(W + axis * off * 0.45, knuckle, 0.0165 + grow, 0.0115 * size + grow, 14))
        arc = [at(a, r + thick * 0.95, off * (1 + 0.04 * j)) for j, a in enumerate((28, 78, 128, 178, 222))]
        for a, b in zip(arc, arc[1:]):
            parts.append(B.limb(a, b, thick + grow, thick * 0.96 + grow, 12))
    parts.append(B.limb(W, at(-25, r + 0.012, 0.020), 0.021 + grow, 0.017 + grow, 14))
    thumb = [at(-40, r + 0.013, 0.026), at(-85, r + 0.012, 0.042), at(-140, r + 0.011, 0.047), at(-178, r + 0.012, 0.043)]
    for a, b in zip(thumb, thumb[1:]):
        parts.append(B.limb(a, b, 0.0112 + grow, 0.0102 + grow, 12))
    return parts


def pose():
    for s, grip in GRIPS[ROLE].items():
        B.ARMS[s] = bend_arm(s, grip[0] + grip[2], grip[3])
        B.HANDS[s] = lambda side, g=grip: fist(side, g)
    B.LINE_X = 0.0                             # the tassels hang between the two bands


# ---------- cloth ----------
def trimmed(name, source):
    """Copy of a garment without the forearms, which may cross in front of the chest."""
    import bmesh
    ob = source.copy()
    ob.data = source.data.copy()
    ob.name = name
    B.SCENE.collection.objects.link(ob)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    kill = []
    for f in bm.faces:
        c = f.calc_center_median()
        for s in (-1, 1):
            el, wr = [V(p) for p in B.ARMS[s][1:]]
            t, dist = B.along(c, el, wr + (wr - el).normalized() * 0.18)
            if t > 0.1 and dist < 0.088:
                kill.append(f)
                break
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    bm.to_mesh(ob.data)
    bm.free()
    return ob


def stage1():
    pose()
    B.stage1()


def stage2():
    pose()
    B.drop_colliders()
    trimmed('blusa_torso', B.SCENE.objects['blusa'])
    B.build_cord(('falda', 'blusa_torso'))
    bpy.data.objects.remove(B.SCENE.objects['blusa_torso'])


def raise_forearm(s, first, last):
    """Forearm collider that starts pointing outwards and swings to its pose, so the
    mantle ends behind arms that are lifted in front of the chest."""
    el, wr = [V(p) for p in B.ARMS[s][1:]]
    end = (wr - el).normalized()
    start = V((0.86 * s, -0.42, -0.30)).normalized()
    length = (wr - el).length
    ob = B.join(f'col_antebrazo_{s}', [B.limb((0, 0, 0), start * length, 0.064, 0.052), B.limb(start * length, start * (length + 0.10), 0.05, 0.045)])
    ob.location = el
    ob.rotation_mode = 'QUATERNION'
    ob.keyframe_insert('rotation_quaternion', frame=1)
    swing = start.rotation_difference(end)
    steps = 16
    for i in range(steps + 1):
        q = B.smoothstep(0, 1, i / steps)
        ob.rotation_quaternion = Matrix.Identity(3).to_quaternion().slerp(swing, q)
        ob.keyframe_insert('rotation_quaternion', frame=first + (last - first) * i / steps)
    B.SCENE.frame_set(1)
    B.collider(ob, 0.005, 3)


def stage3():
    pose()
    rope = [tuple(p) for p in B.coords(B.SCENE.objects['cordon'])[::6]]
    zs, ys = B.tassel_line(B.surface('falda'))
    tassel = [(B.LINE_X, float(np.interp(-z, -zs, ys)), z) for z in np.linspace(B.TASSEL_Z[0] - 0.09, B.TASSEL_Z[0], 6)]
    names = ['falda', 'blusa', 'maniqui']
    raised = ROLE == 'trompetero'
    if raised:
        trimmed('col_blusa', B.SCENE.objects['blusa'])
        trimmed('col_maniqui', B.SCENE.objects['maniqui'])
        names = ['falda', 'col_blusa', 'col_maniqui']
        for s in (-1, 1):
            raise_forearm(s, 50, 95)
        B.Mantle.FRAMES = 135
    B.merged_collider(names, 0.005, 6, [(rope, 0.026, 0.012), (tassel, 0.075, 0.034)])
    for name in names:
        if name.startswith('col_'):
            bpy.data.objects.remove(B.SCENE.objects[name])
    B.build_mantle()


# ---------- laying ribbons on the cloth ----------
def fitted(ob, uv):
    """UVs that already span [0, 1]: the viewer draws the embroidery on them."""
    B.set_uv(ob, uv)
    ob['fitted_uv'] = True
    return ob


def sheet(name, P, uv, thickness=0.0016, closed=False):
    """Mesh from a grid of points (rows, columns, 3); `closed` joins the last row to the first."""
    rows, cols = P.shape[:2]
    fs = [(i * cols + k, i * cols + k + 1, (i + 1) % rows * cols + k + 1, (i + 1) % rows * cols + k) for i in range(rows - (not closed)) for k in range(cols - 1)]
    ob = fitted(B.mesh_object(name, P.reshape(-1, 3), fs), uv.reshape(-1, 2))
    if thickness:
        m = ob.modifiers.new('s', 'SOLIDIFY')
        m.thickness, m.offset = thickness, 0
        B.bake_modifiers(ob)
    return ob


def rest_on(P, bvh, lift, centre, rounds=60, reach=0.35, closed=False):
    """Pushes a grid out until it rests on the cloth, bridging the folds under it."""
    def pad(a):
        return np.pad(np.pad(a, ((1, 1), (0, 0)), mode='wrap' if closed else 'edge'), ((0, 0), (1, 1)), mode='edge')
    C = np.array([tuple(centre(V(p))) for p in P.reshape(-1, 3)]).reshape(P.shape)
    D = P - C
    D /= np.linalg.norm(D, axis=2, keepdims=True)
    ground = np.zeros(P.shape[:2])
    for i in range(P.shape[0]):
        for j in range(P.shape[1]):
            o = V(C[i, j]) + V(D[i, j]) * reach
            hit = bvh.ray_cast(o, -V(D[i, j]), reach)
            ground[i, j] = (hit[0] - V(C[i, j])).length if hit[0] else np.nan
    ok = ~np.isnan(ground)
    ground[~ok] = np.interp(np.flatnonzero(~ok.ravel()), np.flatnonzero(ok.ravel()), ground[ok])
    e = pad(ground)                     # folds may rise between two samples
    ground = np.max([e[1 + a:e.shape[0] - 1 + a, 1 + b:e.shape[1] - 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)], 0) + lift
    r = ground.copy()
    for _ in range(rounds):
        e = pad(r)
        r = np.maximum((e[:-2, 1:-1] + e[2:, 1:-1] + e[1:-1, :-2] + e[1:-1, 2:]) / 4, ground)
    e = pad(r)
    r = (e[:-2, 1:-1] + e[2:, 1:-1] + e[1:-1, :-2] + e[1:-1, 2:]) / 4 * 0.5 + r * 0.5
    return C + D * r[..., None]


def tassel_mesh():
    """Small gold tassel hanging from the origin."""
    rng = np.random.default_rng(5)
    prof = [(0.0022, 0.0), (0.0060, -0.002), (0.0078, -0.008), (0.0066, -0.014), (0.0050, -0.017), (0.0068, -0.021), (0.0085, -0.045), (0.0088, -0.064)]
    n, vs, fs, uv = 14, [], [], []
    for r, z in prof:
        for k in range(n + 1):
            a = 2 * PI * k / n
            vs.append((r * math.cos(a), r * math.sin(a), z))
            uv.append((k / n * 0.05, z))
    for i in range(len(prof) - 1):
        fs += [(i * (n + 1) + k, (i + 1) * (n + 1) + k, (i + 1) * (n + 1) + k + 1, i * (n + 1) + k + 1) for k in range(n)]
    core = B.mesh_object('t', vs, fs)
    B.set_uv(core, uv)
    parts = [core]
    for j in range(34):
        a = 2 * PI * (j + rng.uniform(-0.4, 0.4)) / 34
        end, ln, tw = rng.uniform(0.0105, 0.0150), rng.uniform(0.050, 0.060), rng.uniform(-0.3, 0.3)
        pts = [((0.0058 + (end - 0.0058) * q ** 0.8) * math.cos(a + tw * q), (0.0058 + (end - 0.0058) * q ** 0.8) * math.sin(a + tw * q), -0.0165 - ln * q) for q in (0, 0.3, 0.65, 1)]
        parts.append(B.tube('t', pts, 0.0011, 3))
    return B.join('fleco_base', parts)


class Tassels:
    """Instances of the gold tassel; each figure uses one shared mesh."""
    def __init__(self):
        self.base = tassel_mesh()
        self.names, self.cords = [], []
        self.rng = np.random.default_rng(9)

    def hang(self, top, down, cord=0.02, size=1.0):
        top, down = V(top), V(down).normalized()
        start = top + down * cord
        self.cords.append(B.tube('fleco_cordon', [top, top.lerp(start, 0.5), start + down * 0.003], 0.0015, 5))
        ob = self.base if not self.names else self.base.copy()
        if self.names:
            B.SCENE.collection.objects.link(ob)
        ob.name = f'fleco_{ROLE}_{len(self.names) + 1}'
        ob.location = start
        ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = V((0, 0, -1)).rotation_difference(down)
        k = size * self.rng.uniform(0.95, 1.06)
        ob.scale = (k, k, k)
        self.names.append(ob.name)
        return ob.name


# ---------- gathered hood ----------
def build_cap():
    """The capirote lifted off the face: a soft cap, flat on top with two corners, and its tail behind."""
    n, rows = 120, 46
    vs, fs, uv = [], [], []
    for i in range(rows + 1):
        q = i / rows
        for k in range(n + 1):
            th = 2 * PI * k / n - PI                       # 0 = front
            brim = 1.668 - 0.066 * B.smoothstep(0.7, 2.7, abs(th))
            z = brim + (1.800 - brim) * q
            close = (1 - q ** 4.5) ** 0.5
            rx = 0.0835 + 0.008 * q ** 1.5
            ry = 0.1040 * close
            sx = math.sin(th)
            x = rx * math.copysign(abs(sx) ** (1 - 0.35 * q), sx)
            y = -0.001 - ry * math.cos(th) + 0.012 * q * q
            z -= 0.016 * q ** 6 * (1 - (abs(x) / rx) ** 2) + 0.010 * q ** 3 * (abs(x) / rx) ** 6
            vs.append((x, y, z))
            uv.append((th * 0.09, z))
    m = n + 1
    for i in range(rows):
        fs += [(i * m + k, i * m + k + 1, (i + 1) * m + k + 1, (i + 1) * m + k) for k in range(n)]
    ob = B.mesh_object('capirote', vs, fs)
    B.set_uv(ob, uv)
    import bmesh                                          # sew the nape and the top seam
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4)
    bm.to_mesh(ob.data)
    bm.free()
    P = B.coords(ob)
    for i, (x, y, z) in enumerate(P):
        th = math.atan2(x, -y)
        # Diagonal creases from the brim to the corners, and a rolled edge
        crease = 0.0034 * math.sin(abs(th) * 7 + z * 62) * B.smoothstep(1.62, 1.70, z)
        soft = 0.0060 * noise.noise(V((x * 13, y * 13, z * 11)))
        fold = 0.0030 * B.smoothstep(0.020, 0.0, abs(z - (1.679 - 0.066 * B.smoothstep(0.7, 2.7, abs(th)))))
        out = V((x, y, 0)).normalized() * (crease + soft + fold)
        P[i] += np.array((out.x, out.y, 0.4 * soft))
    B.set_coords(ob, P)
    B.relax(ob, 4)
    # Tail: what covers the face when the hood is down, now hanging at the nape
    cols, rws = 34, 40
    T, tuv = np.zeros((rws, cols, 3)), np.zeros((rws, cols, 2))
    for i in range(rws):
        q = i / (rws - 1)
        half = 0.062 * (1 - q) ** 0.75 + 0.006
        for k in range(cols):
            u = 2 * k / (cols - 1) - 1
            x = half * u
            y = 0.098 + 0.026 * B.smoothstep(0, 0.35, q) - 0.028 * u * u * (1 - q) + 0.0055 * math.sin(u * 9 + q * 3) * B.smoothstep(0, 0.3, q)
            T[i, k] = (x + 0.012 * q * q, y, 1.655 - 0.215 * q)
            tuv[i, k] = (x, 1.655 - 0.215 * q)
    tail = sheet('capirote_cola', T, tuv, 0.0022)
    del tail['fitted_uv']


# ---------- sash ----------
SASH_W = 0.074
# Half of the ribbon, from the middle of the back, over the shoulder, to the tip on the chest
SASH_PATH = [(-0.130, 0.215, 1.170), (-0.020, 0.205, 1.262), (0.070, 0.180, 1.335), (0.135, 0.135, 1.405), (0.172, 0.085, 1.450), (0.186, 0.045, 1.466),
             (0.190, -0.010, 1.455), (0.172, -0.075, 1.405), (0.135, -0.135, 1.330), (0.070, -0.175, 1.222), (-0.020, -0.195, 1.080), (-0.150, -0.200, 0.875)]


def chest_centre(p):
    return V((p.x * 0.55, 0.012, min(1.335, p.z - 0.02)))


def roll_down(cloth, start, lean, length, lift=0.005, steps=8):
    """Path of a cord that falls from `start` lying on the cloth."""
    path, step = [V(start)], length / steps
    for _ in range(steps):
        p = path[-1] + (V((0, 0, -1)) + lean * 0.5).normalized() * step
        near, normal, _, _ = cloth.find_nearest(p)
        out = (near - chest_centre(near)).normalized()
        if (p - near).dot(out) < lift:
            p = near + out * lift
        path.append(path[-1] + (p - path[-1]).normalized() * step)
    return path


def build_sash(tassels):
    """Purple ribbon that goes all the way round over the mantle, in a V on the chest and on the back."""
    cloth = B.surface('manto', 'cierre')
    keys = np.array(SASH_PATH)
    t = np.linspace(0, 1, len(keys))
    fine = np.linspace(0, 1, 250)
    C = np.stack([np.interp(fine, t, keys[:, c]) for c in range(3)], 1)
    for _ in range(60):
        C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
    rows, cols = 122, 13
    halves = []
    for s in (-1, 1):
        lines = []
        for j in range(cols):
            w = (j / (cols - 1) - 0.5) * SASH_W
            line = []
            for i in range(len(C)):
                d = V(C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]).normalized()
                normal = (V(C[i]) - chest_centre(V(C[i]))).normalized()
                line.append(np.array(V(C[i]) + normal.cross(d).normalized() * w))
            line = np.array(line)
            inside = np.flatnonzero(line[:, 0] > 0)            # both halves meet at the middle
            first, last = inside[0], inside[-1]
            ends = [a + (b - a) * a[0] / (a[0] - b[0]) for a, b in ((line[first], line[first - 1]), (line[last], line[last + 1]))]
            line = np.vstack([ends[0], line[first:last + 1], ends[1]])
            arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
            g = np.linspace(0, arc[-1], rows)
            lines.append(np.stack([np.interp(g, arc, line[:, c]) for c in range(3)], 1))
        P = np.stack(lines, 1)
        P[..., 0] *= s
        halves.append(P)
    # One closed grid, so the ribbon is smoothed as a whole
    whole = np.concatenate([halves[0], halves[1][::-1][1:-1]], 0)
    whole = rest_on(whole, cloth, 0.0045, chest_centre, 70, closed=True)
    # Emblems are spread by the real length of each half, so lifted arms do not stretch some of them
    middle = whole[:, cols // 2]
    halfway = [np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]) for line in (middle[:rows], np.concatenate([middle[:1], middle[rows - 1:][::-1]]))]
    along = np.concatenate([halfway[0] / halfway[0][-1], (halfway[1] / halfway[1][-1])[::-1][1:-1]])
    uv = np.zeros((*whole.shape[:2], 2))
    uv[..., 0] = along[:, None]
    uv[..., 1] = np.linspace(0, 1, cols)[None]
    sheet('cinta', whole, uv, 0.0022, closed=True)
    names = []
    # The lowest corner of the V
    tip = min((whole[rows - 1, 0], whole[rows - 1, -1]), key=lambda p: p[2])
    names.append(tassels.hang(tip + np.array((0, -0.002, 0.001)), (0, -0.06, -1), 0.055, 1.1))
    # A bow with two tassels on each shoulder
    knots = []
    top = int(np.argmin(np.abs(middle[:rows, 1] - 0.04)))
    for s, row in ((-1, top), (1, len(whole) - top)):
        edge = max((whole[row, 0], whole[row, -1]), key=lambda p: abs(p[0]))
        k = V(whole[row, cols // 2]).lerp(V(edge), 0.45)
        out = (k - chest_centre(k)).normalized()
        k += out * 0.004
        for j, side in enumerate((-1, 1)):
            loop = [k + V((s * 0.010 * math.sin(a) * side, -0.017 * math.sin(a) * side * 0.8, 0)) + out * (0.010 * math.sin(a / 2)) + V((0, 0, 0.012 * (1 - math.cos(a)))) for a in np.linspace(0, 2 * PI, 22)]
            knots.append(B.tube('fleco_lazo', loop, 0.0017, 5))
            path = roll_down(cloth, k, V((s * 0.5, side * 0.35 - 0.2, 0)), 0.024 + 0.012 * j)
            knots.append(B.tube('fleco_lazo', path, 0.0015, 5))
            end = roll_down(cloth, path[-1], V((s * 0.2, side * 0.1, 0)), 0.060, 0.013)[-1]
            names.append(tassels.hang(path[-1], end - path[-1], 0.002))
    return names, knots


# ---------- bands ----------
BAND_W, BAND_TOP, BAND_END, BAND_TIP = 0.135, 1.030, 0.325, 0.055
BAND_GAP = 0.056                                # from the middle to the inner edge


def build_bands(tassels):
    """Two white bands that hang from the waist to the shins, one at each side of the tassels."""
    bvh = B.surface('falda')
    n = 360
    zs = np.linspace(BAND_TOP, BAND_END - BAND_TIP - 0.06, 90)
    R = np.zeros((len(zs), n))
    for i, z in enumerate(zs):
        for k in range(n):
            d = V((math.cos(2 * PI * k / n), math.sin(2 * PI * k / n), 0))
            hit = bvh.ray_cast(V((0, 0, z)) + d * 0.7, -d, 0.7)
            R[i, k] = hit[0].xy.length if hit[0] else 0.15
    # Taut over the folds of the skirt, and never swinging back towards the legs
    R = np.max([np.roll(R, j, 1) for j in range(-9, 10)], 0)
    for _ in range(30):
        R = (np.roll(R, 1, 1) + R + np.roll(R, -1, 1)) / 3
    R = np.maximum.accumulate(R, 0)
    for _ in range(12):
        R[1:-1] = (R[:-2] + R[1:-1] + R[2:]) / 3

    def on_skirt(z, a, lift):
        i = np.interp(-z, -zs, np.arange(len(zs)))
        k = (a % (2 * PI)) / (2 * PI) * n
        i0, k0 = min(int(i), len(zs) - 2), int(k) % n
        p, q = i - i0, k - int(k)
        r = (R[i0, k0] * (1 - q) + R[i0, (k0 + 1) % n] * q) * (1 - p) + (R[i0 + 1, k0] * (1 - q) + R[i0 + 1, (k0 + 1) % n] * q) * p + lift
        return np.array((r * math.cos(a), r * math.sin(a), z))

    names, rows, cols = [], 84, 19
    length = BAND_TOP - BAND_END + BAND_TIP
    for s in (-1, 1):
        P, uv = np.zeros((rows, cols, 3)), np.zeros((rows, cols, 2))
        for j in range(cols):
            w = j / (cols - 1)
            end = BAND_END - BAND_TIP * (1 - abs(2 * w - 1))
            for i in range(rows):
                z = BAND_TOP + (end - BAND_TOP) * i / (rows - 1)
                # Walk along the skirt from the inner edge, so the width stays constant
                a = -PI / 2
                r = np.linalg.norm(on_skirt(z, a, 0)[:2])
                a += s * (math.asin(BAND_GAP / r) + w * BAND_W / np.linalg.norm(on_skirt(z, a + s * 0.4, 0)[:2]))
                q = (BAND_TOP - z) / length
                sway = 0.0035 * math.sin(q * 5 + s) * math.sin(w * PI) * q
                P[i, j] = on_skirt(z, a, 0.0055 + sway)
                uv[i, j] = (w if s > 0 else 1 - w, 1 - q)
        sheet(f'banda_{s}', P, uv, 0.0024)
        for j in (0, cols // 2, cols - 1):
            top = P[-1, j]
            flat = V((top[0], top[1], 0)).normalized()
            slope = (V(P[-1, j]) - V(P[-8, j])).normalized()
            names.append(tassels.hang(V(top) + flat * 0.002, slope + flat * 0.10, 0.016, 1.12))
    return names


# ---------- gloves ----------
def build_gloves():
    obs = []
    for s in (-1, 1):
        el, wr = [V(p) for p in B.ARMS[s][1:]]
        back = (el - wr).normalized()
        grip = GRIPS[ROLE].get(s)
        parts = fist(s, grip, 0.0024) if grip else B.relaxed_hand(s, 0.0026)
        parts += [B.limb(wr, wr + back * 0.050, 0.0300, 0.0345), B.limb(wr + back * 0.046, wr + back * 0.050, 0.0362, 0.0362)]
        ob = B.join('guante', parts)
        r = ob.modifiers.new('r', 'REMESH')
        r.mode, r.voxel_size = 'VOXEL', 0.0026
        m = ob.modifiers.new('s', 'SMOOTH')
        m.factor, m.iterations = 0.5, 4
        obs.append(B.bake_modifiers(ob))
    ob = B.join('guantes', obs)
    P = B.coords(ob)
    B.set_uv(ob, P[:, [0, 2]])


# ---------- instruments ----------
def lathe(name, prof, n=72, uv_scale=1.0):
    vs, fs, uv = [], [], []
    dist = 0.0
    for i, (r, z) in enumerate(prof):
        dist += math.dist(prof[i - 1], prof[i]) if i else 0
        for k in range(n + 1):
            a = 2 * PI * k / n
            vs.append((r * math.cos(a), r * math.sin(a), z))
            uv.append((k / n * 0.2, dist * uv_scale))
    m = n + 1
    for i in range(len(prof) - 1):
        fs += [(i * m + k, i * m + k + 1, (i + 1) * m + k + 1, (i + 1) * m + k) for k in range(n)]
    ob = B.mesh_object(name, vs, fs)
    B.set_uv(ob, uv)
    return ob


def ring(name, centre, axis, radius, r, n=40):
    centre, axis = V(centre), V(axis).normalized()
    u = axis.orthogonal().normalized()
    w = axis.cross(u)
    return B.tube(name, [centre + (u * math.cos(a) + w * math.sin(a)) * radius for a in np.linspace(0, 2 * PI, n + 1)], r, 8)


def build_trumpet():
    """Folded cavalry trumpet, played, with the purple banner tied to its lower tube."""
    at = lambda along, down=0.0, side=0.0: MOUTH + AIM * along - RISE * down + V((side, 0, 0))
    bow, side = 0.034, -0.019
    line = [at(q) for q in np.linspace(0.012, 0.485, 24)]
    line += [at(0.485 + bow * math.sin(a), bow * (1 - math.cos(a)), side * 0.5 * a / PI) for a in np.linspace(0, PI, 18)[1:]]
    line += [at(q, 2 * bow, side * 0.5) for q in np.linspace(0.485, 0.105, 22)[1:]]
    line += [at(0.105 - bow * math.sin(a), bow * (1 + math.cos(a)), side * (0.5 + 0.5 * a / PI)) for a in np.linspace(0, PI, 18)[1:]]
    line += [at(q, 0, side) for q in np.linspace(0.105, 0.40, 12)[1:]]
    parts = [B.tube('t', line, 0.0060, 14)]
    # Bell: flares outwards and folds back, so it has an inside
    flare = lambda q: 0.0064 + 0.052 * max(0.0, (q - 0.40) / 0.30) ** 2.9 + 0.006 * max(0.0, (q - 0.40) / 0.30)
    qs = np.linspace(0.39, 0.70, 44)
    prof = [(flare(q), q) for q in qs] + [(flare(0.70) + 0.0012, 0.7012), (flare(0.70), 0.7022)] + [(max(0.003, flare(q) - 0.0012), q) for q in qs[::-1][:36]]
    bell = lathe('t', prof, 64)
    # Local z follows the tube
    F = Matrix((V((1, 0, 0)), -RISE, AIM)).transposed().to_4x4()
    bell.data.transform(Matrix.Translation(at(0, 0, side)) @ F)
    parts.append(bell)
    cup = lathe('t', [(0.0060, 0.060), (0.0062, 0.030), (0.0078, 0.020), (0.0112, 0.010), (0.0125, 0.002), (0.0120, 0.0), (0.0095, 0.001), (0.0030, 0.010)], 32)
    cup.data.transform(Matrix.Translation(at(0)) @ F)
    parts.append(cup)
    for q, d, sd in ((0.075, 0, 0), (0.44, 0, 0), (0.15, 2 * bow, side * 0.5), (0.44, 2 * bow, side * 0.5), (0.135, 0, side), (0.37, 0, side)):
        parts.append(ring('t', at(q, d, sd), AIM, 0.0062, 0.0021, 24))
    for q in (0.47, 0.42):                                       # braces between the tubes
        parts.append(B.tube('t', [at(q, d, side * (1 - 0.5 * d / (2 * bow))) for d in np.linspace(0.004, 2 * bow - 0.004, 9)], 0.0022, 8))
    B.join('trompeta', parts)

    # Banner: hangs plumb from two bows, widens and ends in two points
    a0, a1, low = 0.150, 0.420, 2 * bow
    rows, cols = 34, 44
    P, uv = np.zeros((rows, cols, 3)), np.zeros((rows, cols, 2))
    depth = lambda u: 0.150 + 0.050 * abs(2 * u - 1)
    for j in range(cols):
        u = j / (cols - 1)
        for i in range(rows):
            q = i / (rows - 1)
            top = at(a0 + (a1 - a0) * u, low, side * 0.5)
            spread = (u - 0.5) * 0.020 * q
            wave = (0.011 * math.sin(u * 8.5 + 0.6) + 0.004 * math.sin(u * 17 + q * 3)) * q ** 0.8
            P[i, j] = top + V((wave, 0, 0)) + AIM * spread + V((0, 0, -0.012 - depth(u) * q - 0.004 * math.sin(u * PI)))
            uv[i, j] = (u, 1 - depth(u) * q / 0.200)
    sheet('estandarte', P, uv, 0.0020)
    rng = np.random.default_rng(3)
    fringe = []
    count = 96
    for j in range(count):
        u = (j + 0.5) / count * (cols - 1)
        k = min(int(u), cols - 2)
        p = V(P[-1, k] * (1 - u + k) + P[-1, k + 1] * (u - k))
        ln, dx, dy = 0.040 * rng.uniform(0.92, 1.05), rng.uniform(-0.002, 0.002), rng.uniform(-0.002, 0.002)
        fringe.append(B.tube('estandarte_fleco', [p + V((0, 0, 0.004)), p + V((dx * 0.4, dy * 0.4, -ln * 0.5)), p + V((dx, dy, -ln))], 0.0017, 4))
    B.join('estandarte_fleco', fringe)
    ties = []
    for q in (a0 + 0.006, a1 - 0.006):
        c = at(q, low, side * 0.5)
        ties.append(ring('estandarte_lazo', c, AIM, 0.0085, 0.0030, 20))
        for s in (-1, 1):
            loop = [c + V((s * (0.011 + 0.010 * (1 - math.cos(a))), 0.008 * math.sin(a), 0.004 - 0.006 * (1 - math.cos(a)))) for a in np.linspace(0, 2 * PI, 20)]
            ties.append(B.tube('estandarte_lazo', loop, 0.0026, 6))
    B.join('estandarte_lazo', ties)
    return ['trompeta', 'estandarte', 'estandarte_fleco', 'estandarte_lazo']


def build_bell():
    G, axis = GRIPS[ROLE][-1][:2]
    # Local z is the handle, with the grip at the origin
    F = Matrix.Translation(G) @ V((0, 0, 1)).rotation_difference(axis).to_matrix().to_4x4()
    handle = lathe('campana_mango', [(0.0, 0.066), (0.008, 0.065), (0.0125, 0.058), (0.0130, 0.050), (0.0095, 0.042), (0.0115, 0.020), (0.0125, 0.0), (0.0115, -0.022),
                                     (0.0090, -0.040), (0.0120, -0.047), (0.0125, -0.053), (0.0085, -0.058), (0.0, -0.058)], 40)
    top = -0.058
    outer = [(0.0, 0.0), (0.010, -0.001), (0.013, -0.006), (0.022, -0.009), (0.031, -0.015), (0.0365, -0.025), (0.0390, -0.040), (0.0415, -0.060), (0.0455, -0.080),
             (0.0520, -0.098), (0.0600, -0.112), (0.0680, -0.122), (0.0705, -0.127), (0.0690, -0.130)]
    inner = [(0.0650, -0.128), (0.0560, -0.112), (0.0470, -0.095), (0.0400, -0.075), (0.0360, -0.045), (0.0330, -0.026), (0.0200, -0.016), (0.0, -0.014)]
    grooves = []
    for (r0, z0), (r1, z1) in zip(outer, outer[1:]):
        for q in np.linspace(0, 1, 6, endpoint=False):
            z = z0 + (z1 - z0) * q
            bead = sum(0.0011 * math.exp(-((z + c) / 0.0013) ** 2) for c in (0.030, 0.036, 0.094, 0.100, 0.119))
            grooves.append((r0 + (r1 - r0) * q + bead, z + top))
    body = lathe('campana', grooves + [(r, z + top) for r, z in inner], 80)
    clapper = lathe('campana_badajo', [(0.0, -0.020 + top), (0.0030, -0.021 + top), (0.0030, -0.100 + top), (0.0100, -0.108 + top), (0.0135, -0.118 + top), (0.0100, -0.128 + top), (0.0, -0.132 + top)], 24)
    for ob in (handle, body, clapper):
        ob.data.transform(F)
    return ['campana', 'campana_mango', 'campana_badajo']


def build_matraca():
    """Wooden board with a cut handle and two brass knockers; the back carries a carved cross."""
    G = GRIPS[ROLE][-1][0]
    W, H, D = 0.232, 0.405, 0.022
    curve = bpy.data.curves.new('m', 'CURVE')
    curve.dimensions, curve.fill_mode = '2D', 'BOTH'
    curve.extrude, curve.bevel_depth, curve.bevel_resolution = D / 2 - 0.004, 0.004, 3
    curve.offset = -0.004

    def rounded(x0, x1, z0, z1, radii):
        pts = []
        for (cx, cz, a), r in zip([(x1, z1, 0), (x0, z1, 90), (x0, z0, 180), (x1, z0, 270)], radii):
            sx, sz = (1 if cx == x1 else -1), (1 if cz == z1 else -1)
            pts += [(cx - sx * r + r * math.cos(math.radians(a + t)), cz - sz * r + r * math.sin(math.radians(a + t))) for t in np.linspace(0, 90, 10)]
        return pts
    # The grip bar is the origin: the slot opens right under it
    outline = rounded(-W / 2, W / 2, 0.017 - H, 0.017, (0.062, 0.062, 0.014, 0.014))
    slot = rounded(-0.068, 0.068, -0.062, -0.015, (0.018, 0.018, 0.016, 0.016))
    for pts in (outline, slot):
        sp = curve.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        for p, (x, z) in zip(sp.points, pts):
            p.co = (x, z, 0, 1)
        sp.use_cyclic_u = True
    tmp = bpy.data.objects.new('m', curve)
    B.SCENE.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    board = bpy.data.objects.new('matraca', me)
    B.SCENE.collection.objects.link(board)
    P = B.coords(board)
    B.set_coords(board, np.stack([P[:, 0], P[:, 2], P[:, 1]], 1))    # stands up, front towards -Y
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(board.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(board.data)
    bm.free()
    P = B.coords(board)
    fitted(board, np.stack([P[:, 0] / W + 0.5, (P[:, 2] - 0.017) / H + 1], 1))

    brass = []
    front = -D / 2

    def plate(cx, cz, turn):
        """Four-lobed knocker plate with its hanging S-shaped ring."""
        n, vs, fs = 96, [], []
        shape = lambda a: 0.0215 + 0.0125 * abs(math.cos(2 * a)) ** 1.6 + 0.0085 * max(0, math.cos(2 * a)) ** 8
        for k, h in ((1.0, 0.0), (1.0, 0.0022), (0.90, 0.0038), (0.45, 0.0046), (0.02, 0.0050)):
            for i in range(n):
                a = 2 * PI * i / n
                r = shape(a) * k * (1.28 if abs(math.sin(a)) > 0.7 else 1.0 + 0.28 * B.smoothstep(0.4, 0.7, abs(math.sin(a))))
                vs.append((r * math.cos(a), front - h, r * math.sin(a)))
        for j in range(4):
            fs += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
        parts = [B.mesh_object('b', vs, fs)]
        for sx, sz in ((0, 0.031), (0, -0.031)):
            nail = lathe('b', [(0.0, 0.0085), (0.0035, 0.0078), (0.0052, 0.005), (0.0055, 0.0030)], 16)
            nail.data.transform(Matrix.Translation((sx, front, sz)) @ Matrix.Rotation(PI / 2, 4, 'X'))
            parts.append(nail)
        parts.append(ring('b', (0, front - 0.008, 0.004), (1, 0, 0), 0.0065, 0.0026, 20))
        s_shape = []
        for q in np.linspace(0, 1, 46):
            a = -0.6 + q * 5.6
            r = 0.0175 - 0.0035 * q
            s_shape.append((0.020 + r * math.cos(a + PI), front - 0.0125 - 0.003 * math.sin(q * PI), -0.004 + r * math.sin(a + PI)))
        parts.append(B.tube('b', s_shape, lambda t: 0.0034 - 0.0010 * abs(2 * t - 1) ** 3, 10))
        ob = B.join('b', parts)
        ob.data.transform(Matrix.Translation((cx, 0, cz)) @ Matrix.Rotation(turn, 4, 'Y'))
        return ob
    brass += [plate(-0.018, -0.140, 0.10), plate(0.022, -0.300, -0.08)]
    for x, z in ((0.062, -0.140), (-0.075, -0.112), (-0.062, -0.300), (0.085, -0.318)):
        screw = lathe('b', [(0.0, 0.0042), (0.0055, 0.0036), (0.0088, 0.0016), (0.0092, 0.0)], 24)
        screw.data.transform(Matrix.Translation((x, front, z)) @ Matrix.Rotation(PI / 2, 4, 'X'))
        brass.append(screw)
    knockers = B.join('matraca_aldabas', brass)
    B.set_uv(knockers, B.coords(knockers)[:, [0, 2]])

    # Carved roundel at the back: two rings and a cross of flared arms
    rel, back, c = [], D / 2, V((0, 0, -0.215))
    for r, t in ((0.088, 0.0036), (0.076, 0.0024)):
        rel.append(ring('m', c + V((0, back, 0)), (0, 1, 0), r, t, 72))
    for k in range(4):
        a = k * PI / 2
        arm = [(0.010, 0.008), (0.040, 0.013), (0.066, 0.030), (0.066, -0.030), (0.040, -0.013), (0.010, -0.008)]
        R = lambda x, z: (x * math.cos(a) - z * math.sin(a), x * math.sin(a) + z * math.cos(a))
        vs = [(*R(x, z), h) for h in (0.0, 0.0040) for x, z in arm]
        vs = [(x, back + h, c.z + z) for x, z, h in vs]
        fs = [(5, 4, 3, 2, 1, 0), (6, 7, 8, 9, 10, 11)] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)]
        rel.append(B.mesh_object('m', vs, fs, smooth=False))
    carved = B.join('matraca_talla', rel)
    P = B.coords(carved)
    fitted(carved, np.stack([P[:, 0] / W + 0.5, (P[:, 2] - 0.017) / H + 1], 1))
    for ob in (board, knockers, carved):
        ob.data.transform(Matrix.Translation(G) @ Matrix.Rotation(0.05, 4, 'Y'))
    return ['matraca', 'matraca_talla', 'matraca_aldabas']


INSTRUMENT = {'trompetero': ('trompeta', build_trumpet), 'campanero': ('campana', build_bell), 'matraquero': ('matraca', build_matraca)}


def stage4():
    pose()
    B.drop_colliders()
    B.build_tassels()
    build_cap()
    tassels = Tassels()
    sash, knots = build_sash(tassels)
    cut = len(tassels.cords)
    B.join('cinta_cordones', tassels.cords[:cut] + knots)
    bands = build_bands(tassels)
    B.join('bandas_cordones', tassels.cords[cut:])
    build_gloves()
    INSTRUMENT[ROLE][1]()
    B.SCENE['flecos'] = {'cinta': sash, 'bandas': bands}
    # Made of loose tubes, so each one is oriented on its own
    for ob in B.SCENE.objects:
        if ob.name.startswith(('fleco', 'cinta_cordones', 'bandas_cordones', 'trompeta', 'estandarte_')):
            ob['threads'] = True


MATERIAL = {**B.MATERIAL, 'capirote_cola': 'turqui', 'cinta': 'cinta', 'cinta_cordones': 'dorado', 'banda_-1': 'banda', 'banda_1': 'banda', 'bandas_cordones': 'dorado',
            'guantes': 'blanco',
            'trompeta': 'plata', 'estandarte': 'estandarte', 'estandarte_fleco': 'dorado', 'estandarte_lazo': 'morado',
            'campana': 'bronce', 'campana_badajo': 'hierro', 'campana_mango': 'madera', 'matraca': 'tabla', 'matraca_talla': 'tabla', 'matraca_aldabas': 'laton'}
KEEP = {'maniqui': 0.05, 'blusa': 0.45, 'falda': 0.55, 'guantes': 0.22}


def stage5():
    pose()
    B.build_waistband()
    flecos = B.SCENE['flecos'].to_dict()
    material = {**MATERIAL, **{k: 'dorado' for names in flecos.values() for k in names}}
    tool, _ = INSTRUMENT[ROLE]
    pieces = {
        'tunica': B.PIECES['tunica'],
        'capirote': ['capirote', 'capirote_cola'],
        'panoleta': B.PIECES['panoleta'],
        'cinta': ['cinta', 'cinta_cordones', *flecos['cinta']],
        'bandas': ['banda_-1', 'banda_1', 'bandas_cordones', *flecos['bandas']],
        'cordon': B.PIECES['cordon'],
        'guantes': ['guantes'],
        tool: [o.name for o in B.SCENE.objects if o.type == 'MESH' and o.name.split('_')[0] in (tool, 'estandarte')],
        'maniqui': B.PIECES['maniqui'],
    }
    B.export(f'{ROLE}.glb', pieces, material, KEEP)


STAGES = {'1': stage1, '2': stage2, '3': stage3, '4': stage4, '5': stage5}

if __name__ == '__main__':
    B.WORK = os.getcwd()
    ROLE = sys.argv[1]
    first, last = int(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else int(sys.argv[2])
    if first == 1:
        bpy.ops.wm.read_factory_settings(use_empty=True)
    else:
        bpy.ops.wm.open_mainfile(filepath=f'{B.WORK}/stage{first - 1}.blend')
    B.SCENE = bpy.context.scene
    for n in range(first, last + 1):
        STAGES[str(n)]()
        B.save(f'stage{n}')
