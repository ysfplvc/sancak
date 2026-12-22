# SANCAK - ortak Blender araclari (sehir-yapilari.py kullanir)
# Butun olculer OYUN ekseninde yazilir: x sag, y YUKARI, z on (modelin yuzu +z). Blender'a (x, -z, y) olarak cevrilir.
import bpy, math, os, random
import numpy as np
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); AS = os.path.join(os.path.dirname(HERE), 'assets')
V = Vector; UP = V((0, 1, 0)); TAU = math.tau
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def donor(key, names):
    """hazir modelden malzeme (doku) al: {ad: malzeme}"""
    old = set(bpy.data.objects); om = set(bpy.data.materials)
    bpy.ops.import_scene.gltf(filepath=os.path.join(AS, key+'.glb'))
    out = {}
    for m in set(bpy.data.materials)-om:
        b = m.name.split('.')[0]
        if b in names: m.use_fake_user = True; out[b] = m
    for o in set(bpy.data.objects)-old: bpy.data.objects.remove(o, do_unlink=True)
    return out
def plain(name, col, rough=.9, metal=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
def textured(name, img, rough=.92, nrm=None):
    m = plain(name, (1, 1, 1), rough); nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.links.new(t.outputs[0], b.inputs['Base Color'])
    if nrm:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = nrm; n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs['Normal'])
    return m
# ---- cokgen yardimcilari (x, z duzlemi) ----
def halfpoly(E, m=0.):
    """[(nx, nz, c)] yarim duzlemlerinin sirali kesisimi: cokgen (kenar i: kose i -> i+1)"""
    n = len(E); P = []
    for i in range(n):
        a, b = E[i-1], E[i]; d = a[0]*b[1]-a[1]*b[0]; c1, c2 = a[2]+m, b[2]+m
        P.append(((c1*b[1]-c2*a[1])/d, (a[0]*c2-b[0]*c1)/d))
    return P
def clip(P, nx, nz, c): # n.p <= c kalir
    out = []
    for i in range(len(P)):
        a, b = P[i], P[(i+1) % len(P)]; da = a[0]*nx+a[1]*nz-c; db = b[0]*nx+b[1]*nz-c
        if da <= 1e-9: out.append(a)
        if (da < -1e-9 and db > 1e-9) or (da > 1e-9 and db < -1e-9): t = da/(da-db); out.append((a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t))
    return out
def area(P): return abs(sum(P[i-1][0]*P[i][1]-P[i][0]*P[i-1][1] for i in range(len(P))))/2 if len(P) > 2 else 0
def ngon(r, n, rot=0.): return [(r*math.cos(rot+i*TAU/n), r*math.sin(rot+i*TAU/n)) for i in range(n)]

class Kit:
    def __init__(s, mats, dens=.455): s.m = mats; s.d = dens; s.F = []; s.S = [Matrix.Identity(4)]
    # yerel eksen: with k.at(x, y, z, ry): ...   (ry oyundaki gibi: yuzu +z olan parca doner)
    def at(s, x=0, y=0, z=0, ry=0., sx=1.):
        k = s
        class C:
            def __enter__(c): k.S.append(k.S[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Diagonal((sx, 1, 1, 1)))
            def __exit__(c, *a): k.S.pop()
        return C()
    def face(s, mat, pts, ctr=None, grain=None):
        """ctr: disbukey govdenin ici (yuz ondan disari bakar)"""
        M = s.S[-1]; P = [M @ V(p) for p in pts]
        n = V((0, 0, 0))
        for i in range(1, len(P)-1): n += (P[i]-P[0]).cross(P[i+1]-P[0])
        if n.length < 1e-9: return
        n.normalize()
        if ctr is not None:
            if n.dot(sum(P, V((0, 0, 0)))/len(P)-M @ V(ctr)) < 0: P.reverse(); n = -n
        if grain is not None:
            b = (M.to_3x3() @ V(grain)).normalized(); b = b-n*b.dot(n)
            if b.length < .3: b = UP-n*n.y if abs(n.y) < .9 else V((0, 0, 1))
            b.normalize(); t = b.cross(n)
        elif abs(n.y) > .95: t = V((1, 0, 0)); b = V((0, 0, -1))
        else: t = UP.cross(n).normalized(); b = n.cross(t)
        s.F.append((mat, P, [(p.dot(t)*s.d, p.dot(b)*s.d) for p in P]))
    def solid(s, mat, faces, grain=None):
        a = [V(p) for f in faces for p in f]; c = sum(a, V((0, 0, 0)))/len(a)
        for f in faces: s.face(mat, f, c, grain)
    def box(s, mat, cx, cy, cz, sx, sy, sz, ry=0., rz=0., rx=0., grain='auto', skip=''):
        M = Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X')
        x, y, z = sx/2, sy/2, sz/2; g = None
        if grain == 'auto':
            if 'Wood' in mat: g = max(((sx, (1, 0, 0)), (sy, (0, 1, 0)), (sz, (0, 0, 1))))[1]
        elif grain: g = grain
        q = {'t': [(-x, y, -z), (x, y, -z), (x, y, z), (-x, y, z)], 'b': [(-x, -y, -z), (x, -y, -z), (x, -y, z), (-x, -y, z)], 'f': [(-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)],
             'k': [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z)], 'l': [(-x, -y, -z), (-x, -y, z), (-x, y, z), (-x, y, -z)], 'r': [(x, -y, -z), (x, -y, z), (x, y, z), (x, y, -z)]}
        s.S.append(s.S[-1] @ M)
        for k, f in q.items():
            if k not in skip: s.face(mat, f, (0, 0, 0), g)
        s.S.pop()
    def bx(s, mat, x0, x1, y0, y1, z0, z1, **k): s.box(mat, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, x1-x0, y1-y0, z1-z0, **k)
    def prism(s, mat, P, y0, y1, P1=None, top=None, bot=None, sides=True):
        """dikey prizma (P1: ust cokgen -> kesik piramit). top/bot: malzeme ya da None"""
        Q = P1 or P; n = len(P); c = (sum(p[0] for p in P)/n, (y0+y1)/2, sum(p[1] for p in P)/n)
        if sides:
            for i in range(n): j = (i+1) % n; s.face(mat, [(P[i][0], y0, P[i][1]), (P[j][0], y0, P[j][1]), (Q[j][0], y1, Q[j][1]), (Q[i][0], y1, Q[i][1])], c)
        if top: s.face(top, [(p[0], y1, p[1]) for p in Q], c)
        if bot: s.face(bot, [(p[0], y0, p[1]) for p in P], c)
    def ring(s, mat, E, m0, m1, y0, y1, bot=True):
        """cokgen cevresinde halka: m0 (ic) .. m1 (dis) kaymasi"""
        A, B = halfpoly(E, m0), halfpoly(E, m1); n = len(A)
        for i in range(n):
            j = (i+1) % n; q = [A[i], B[i], B[j], A[j]]; c = (sum(p[0] for p in q)/4, (y0+y1)/2, sum(p[1] for p in q)/4)
            for a, b in ((0, 3), (1, 2)): s.face(mat, [(q[a][0], y0, q[a][1]), (q[b][0], y0, q[b][1]), (q[b][0], y1, q[b][1]), (q[a][0], y1, q[a][1])], c)
            s.face(mat, [(p[0], y1, p[1]) for p in q], c)
            if bot: s.face(mat, [(p[0], y0, p[1]) for p in q], c)
    def beam(s, mat, p, q, w, h=None):
        p, q = V(p), V(q); d = q-p; L = d.length; h = h or w; d.normalize(); a = d.cross(UP) if abs(d.y) < .98 else V((1, 0, 0)); a.normalize(); b = a.cross(d)
        o = [a*w/2+b*h/2, -a*w/2+b*h/2, -a*w/2-b*h/2, a*w/2-b*h/2]; A = [p+k for k in o]; B = [q+k for k in o]; c = (p+q)/2
        for f in [A, B]+[[A[i], A[(i+1) % 4], B[(i+1) % 4], B[i]] for i in range(4)]: s.face(mat, f, c, d)
    def slab(s, mat, q, t, under=None):
        """cati levhasi: q ust yuzun 4 kosesi, t kalinlik (asagi)"""
        q = [V(p) for p in q]; n = (q[1]-q[0]).cross(q[2]-q[0]).normalized(); n = n if n.y > 0 else -n; b = [p-n*t for p in q]; c = sum(q+b, V((0, 0, 0)))/8
        s.face(mat, q, c); s.face(under or mat, b, c)
        for i in range(4): j = (i+1) % 4; s.face(under or mat, [q[i], q[j], b[j], b[i]], c)
    def crenel(s, wall, cap, E, m0, m1, y, ph=.55, mh=.85, mw=1.0, gap=.8, skip=()):
        """korkuluk ve mazgallar: cokgen kenarlari boyunca"""
        s.ring(wall, E, m0, m1, y, y+ph, bot=False); P = halfpoly(E, m1); n = len(P); th = m1-m0
        for i in range(n):
            if i in skip: continue
            a, b = P[i], P[(i+1) % n]; L = math.hypot(b[0]-a[0], b[1]-a[1]); d = ((b[0]-a[0])/L, (b[1]-a[1])/L); e = E[i]
            k = max(1, round((L+gap)/(mw+gap))); w = mw
            if k > 1 and (L-k*w)/(k-1) < .45: k -= 1
            if k == 1: w = min(mw, L*.5) # kisa kenar: ortada tek mazgal, bosluklar koselerde
            g = (L-k*w)/(k-1) if k > 1 else 0
            ry = math.atan2(e[0], e[1])
            for j in range(k):
                t = w/2+j*(w+g) if k > 1 else L/2; x = a[0]+d[0]*t-e[0]*th/2; z = a[1]+d[1]*t-e[1]*th/2
                s.box(wall, x, y+ph+mh/2, z, w, mh, th, ry=ry, skip='bt'); s.box(cap, x, y+ph+mh+.06, z, w+.14, .14, th+.14, ry=ry)
    def build(s, name):
        me = bpy.data.meshes.new(name); vs, fs, uv, mi, used = [], [], [], [], []
        for mat, P, U in s.F:
            if mat not in used: used.append(mat)
            o = len(vs); vs += [(p.x, -p.z, p.y) for p in P]; fs.append(list(range(o, o+len(P)))); uv += U; mi.append(used.index(mat))
        me.from_pydata(vs, [], fs); l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.array(uv, np.float32).ravel())
        for m in used: me.materials.append(s.m[m])
        me.polygons.foreach_set('material_index', mi); me.update()
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); s.tri = sum(len(f)-2 for f in fs); return o

def export(objs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_image_format='AUTO', export_animations=False)
def stage():
    sc = bpy.context.scene; en = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]; sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in en else 'BLENDER_EEVEE_NEXT'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.60, .72, .88, 1); b.inputs[1].default_value = .75
    l = bpy.data.lights.new('gunes', 'SUN'); l.energy = 3.4; l.color = (1, .95, .86); l.angle = .02; o = bpy.data.objects.new('gunes', l); o.rotation_euler = (.85, .12, .55); sc.collection.objects.link(o)
    c = bpy.data.cameras.new('kam'); co = bpy.data.objects.new('kam', c); sc.collection.objects.link(co); sc.camera = co; sc.view_settings.view_transform = 'Standard'
    me = bpy.data.meshes.new('cim'); me.from_pydata([(-200, -200, 0), (200, -200, 0), (200, 200, 0), (-200, 200, 0)], [], [(0, 1, 2, 3)]); me.materials.append(plain('cim', (.24, .33, .11))); g = bpy.data.objects.new('cim', me); sc.collection.objects.link(g)
def shot(path, tgt, d, dist, lens=40, res=(1000, 760)):
    """tgt, d oyun ekseninde"""
    sc = bpy.context.scene; c = sc.camera; t = V((tgt[0], -tgt[2], tgt[1])); v = V((d[0], -d[2], d[1])).normalized(); c.location = t+v*dist; c.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = lens; c.data.clip_end = 900
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
