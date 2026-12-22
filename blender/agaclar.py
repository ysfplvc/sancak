# SANCAK - AGACLAR VE CALI
# blender -b --factory-startup -P blender/agaclar.py -- <cikti klasoru> [resim]
# Renk dokuda degil kosede (vertex color): ustler acik, altlar koyu, her yuz biraz farkli. Iki malzeme: Mat_Bark, Mat_Leaf.
# *_Uzak: sehrin disindaki uzak agaclar icin cok az ucgenli kopya. Dip y=0; govde ilk 2,2 m'de acik (gorusu kapatmasin).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh
A = sys.argv[sys.argv.index('--')+1:]; OUT = A[0]; os.makedirs(OUT, exist_ok=True)
reset(); BARK, LEAF = plain('Mat_Bark', (1, 1, 1)), plain('Mat_Leaf', (1, 1, 1))
def lin(c): return tuple(((v/255+.055)/1.055)**2.4 if v/255 > .04045 else v/255/12.92 for v in ((c >> 16) & 255, (c >> 8) & 255, c & 255))
def mix(a, b, t): t = max(0, min(1, t)); return tuple(p+(q-p)*t for p, q in zip(a, b))
class Agac:
    def __init__(s, seed): s.r = random.Random(seed); s.F = []; s.C = [] # F: (mal, [3 nokta], renk); C: yaprak topaklari
    def tri(s, m, P, col): s.F.append((m, [V(p) for p in P], col))
    def dal(s, p, q, r0, r1, n=6, c=0x6b4f34, c2=0x8a6a47): # egri ucli govde/dal
        p, q = V(p), V(q); d = (q-p).normalized(); a = d.cross(V((0, 0, 1)) if abs(d.z) < .9 else V((1, 0, 0))).normalized(); b = d.cross(a); A0, B0 = lin(c), lin(c2)
        R = lambda o, r: [o+(a*math.cos(i*TAU/n)+b*math.sin(i*TAU/n))*r*(1+(.12 if i % 2 else -.05)) for i in range(n)]
        P, Q = R(p, r0), R(q, r1)
        for i in range(n):
            j = (i+1) % n; k = mix(A0, B0, s.r.random()); s.yon(BARK, [P[i], P[j], Q[j]], (p+q)/2, k); s.yon(BARK, [P[i], Q[j], Q[i]], (p+q)/2, k)
    def yon(s, m, P, c, col):
        P = [V(p) for p in P]; n = (P[1]-P[0]).cross(P[2]-P[0])
        if n.dot(sum(P, V((0, 0, 0)))/3-V(c)) < 0: P.reverse()
        s.F.append((m, P, col))
    def topak(s, c, r, sy=.8, sub=2, noise=.2): s.C.append((V(c), r, sy, sub, noise))
    def yaprak(s, lo, hi, y0, y1, jit=.1):
        lo, hi = lin(lo), lin(hi)
        for ci, (c, r, sy, sub, noise) in enumerate(s.C):
            bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); rot = Matrix.Rotation(s.r.random()*6, 3, 'Y')
            for v in bm.verts:
                k = r*(1+(s.r.random()-.5)*2*noise); p = rot @ v.co; v.co = V((p.x*k, p.y*k*sy*(.82 if p.y < 0 else 1), p.z*k))+c
            for f in bm.faces:
                P = [v.co.copy() for v in f.verts]; m = sum(P, V((0, 0, 0)))/3
                if any(j != ci and (((m-q[0])*V((1, 1/q[2], 1)) if 0 else V((m.x-q[0].x, (m.y-q[0].y)/q[2], m.z-q[0].z))).length < q[1]*.8) for j, q in enumerate(s.C)): continue # baska topagin icinde
                n = (P[1]-P[0]).cross(P[2]-P[0]).normalized(); t = .55*(m.y-y0)/(y1-y0)+.45*(n.y*.5+.5)+(s.r.random()-.5)*jit*2
                s.yon(LEAF, P, c, mix(lo, hi, t))
            bm.free()
    def etek(s, y, r, h, n, lo, hi, off=(0, 0), sark=.18): # cam eteği: disli kenarli koni
        lo, hi = lin(lo), lin(hi); t = V((off[0], y+h, off[1])); a0 = s.r.random()*6; E = []
        for i in range(n*2):
            k = r*(1 if i % 2 == 0 else .72)*(1+(s.r.random()-.5)*.16); a = a0+i*math.pi/n; E.append(V((off[0]+math.cos(a)*k, y-(sark if i % 2 == 0 else -.05)*r*(.8+s.r.random()*.4), off[1]+math.sin(a)*k)))
        c = V((off[0], y+h*.2, off[1])); alt = V((off[0], y+h*.28, off[1]))
        for i in range(n*2):
            j = (i+1) % (n*2); s.yon(LEAF, [E[i], E[j], t], c, mix(lo, hi, .45+(.3 if i % 2 else 0)+(s.r.random()-.5)*.3)); s.F.append((LEAF, [E[j], E[i], alt], mix(lo, hi, -.1)))
    def build(s, name):
        me = bpy.data.meshes.new(name); ms = [BARK, LEAF]; vs, fs = [], []
        for m, P, c in s.F: k = len(vs); vs += [(p.x, -p.z, p.y) for p in P]; fs.append((k, k+1, k+2))
        me.from_pydata(vs, [], fs); [me.materials.append(m) for m in ms]; ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        for i, (m, P, c) in enumerate(s.F):
            me.polygons[i].material_index = ms.index(m)
            for q in range(3): ca.data[i*3+q].color = (*c, 1)
        me.color_attributes.active_color = ca; me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); print('##', name, len(s.F), 'ucgen'); return o
L = []
def mese(name, seed, uzak=0):
    a = Agac(seed); r = a.r; a.dal((0, -.1, 0), (.12, 2.3, .05), .36, .23); a.dal((.12, 2.3, .05), (-.1, 4.1, -.05), .23, .1, 5)
    if not uzak:
        for i in range(4): t = i*TAU/4+.5; a.dal((.1, 2.1+i*.18, 0), (math.cos(t)*1.35, 3.5+i*.12, math.sin(t)*1.35), .12, .05, 4)
        for i in range(5): t = i*TAU/5+.3; a.topak((math.cos(t)*1.45, 3.65+(i % 2)*.45, math.sin(t)*1.4), 1.25+r.random()*.25)
        a.topak((.1, 5.15, 0), 1.55); a.topak((-.7, 4.7, .75), 1.2); a.topak((0, 4.0, 0), 1.5)
    else: a.topak((0, 4.2, 0), 2.2, .75, 2, .22); a.topak((.9, 4.9, .5), 1.4, .8, 1)
    a.yaprak(0x33502a, 0x8a9c48, 2.6, 6.4); L.append(a.build(name))
def kayin(name, seed, uzak=0):
    a = Agac(seed); r = a.r; a.dal((0, -.1, 0), (.15, 3.2, .1), .2, .13, 6, 0xb9b2a2, 0xe4dfd2); a.dal((.15, 3.2, .1), (0, 6.2, 0), .13, .04, 5, 0xb9b2a2, 0xe4dfd2)
    if not uzak:
        for i in range(3): t = i*TAU/3; a.dal((.1, 2.7+i*.5, .05), (math.cos(t)*.9, 3.8+i*.5, math.sin(t)*.9), .06, .03, 4, 0xa39b8a, 0xd8d2c4)
        for i in range(6): t = i*2.4; a.topak((math.cos(t)*.75, 3.5+i*.52, math.sin(t)*.75), 1.02-i*.05, 1.0)
        a.topak((0, 6.75, 0), .72, 1.15)
    else: a.topak((0, 4.6, 0), 1.35, 1.5, 2, .2)
    a.yaprak(0x4f6b30, 0xaab356, 2.8, 7.4); L.append(a.build(name))
def kavak(name, seed, uzak=0):
    a = Agac(seed); a.dal((0, -.1, 0), (0, 3.0, 0), .24, .16)
    if not uzak:
        for i, (y, q) in enumerate(((3.3, .95), (4.7, 1.05), (6.2, .92), (7.7, .62))): a.topak(((i % 2-.5)*.3, y, ((i+1) % 2-.5)*.26), q, 1.75, 2, .15)
    else: a.topak((0, 5.2, 0), 1.05, 3.1, 2, .16)
    a.yaprak(0x3a5629, 0x7f9643, 2, 9); L.append(a.build(name))
def cam(name, seed, uzak=0):
    a = Agac(seed); r = a.r; a.dal((0, -.1, 0), (0, 2.2, 0), .27, .2, 6, 0x5a4330, 0x755a40); n = 3 if uzak else 6; H = 8.2
    if not uzak: a.dal((0, 2.2, 0), (0, 6.5, 0), .2, .05, 5, 0x5a4330, 0x755a40)
    for i in range(n):
        t = i/(n-1); y = 1.75+t*(H-3.4); R = 1.95*(1-t)**.85+.5; a.etek(y, R, (H-1.75)/n*(1.25 if uzak else 1.75)+.35, 5 if uzak else 8, 0x26422b, 0x5d7d48, ((r.random()-.5)*.12, (r.random()-.5)*.12))
    L.append(a.build(name))
def meyve(name, seed):
    a = Agac(seed); r = a.r; a.dal((0, -.1, 0), (.18, 1.7, -.08), .2, .15); a.dal((.18, 1.7, -.08), (-.55, 2.8, .2), .12, .05, 5); a.dal((.18, 1.7, -.08), (.8, 2.8, -.3), .11, .05, 5)
    for i in range(4): t = i*TAU/4+.8; a.topak((math.cos(t)*.9+.1, 2.85+(i % 2)*.25, math.sin(t)*.85), .92+r.random()*.15)
    a.topak((.1, 3.6, 0), 1.05); a.yaprak(0x3f5c2c, 0x93a54a, 2, 4.6)
    for i in range(46): # elmalar
        c, q, sy = a.C[r.randrange(5)][:3]; t, y = r.random()*TAU, r.random()*1.1-.6; k = math.sqrt(max(0, 1-y*y)); p = c+V((math.cos(t)*k*q, y*q*sy, math.sin(t)*k*q))*1.05; h = .13
        if any((V((p.x-g[0].x, (p.y-g[0].y)/g[2], p.z-g[0].z))).length < g[1]*.95 for g in a.C if g[0] != c): continue
        D = [V((h, 0, 0)), V((0, 0, h)), V((-h, 0, 0)), V((0, 0, -h))]
        for j in range(4):
            for u in (h, -h): a.yon(BARK, [p+D[j], p+D[(j+1) % 4], p+V((0, u, 0))], p, lin(0xb5392c if j % 2 else 0xc9503a))
    L.append(a.build(name))
def cali(name, seed):
    a = Agac(seed); r = a.r
    for i in range(3): t = i*TAU/3; a.topak((math.cos(t)*.5, .42+(i == 0)*.15, math.sin(t)*.42), .62+r.random()*.14, .85)
    a.yaprak(0x34502a, 0x86974a, -.1, 1.3); L.append(a.build(name))
mese('Agac_Mese', 3); mese('Agac_Mese2', 11); kayin('Agac_Kayin', 5); kavak('Agac_Kavak', 7); cam('Agac_Cam', 9); meyve('Agac_Meyve', 13); cali('Agac_Cali', 15)
mese('Agac_Mese_Uzak', 21, 1); kavak('Agac_Kavak_Uzak', 23, 1); cam('Agac_Cam_Uzak', 25, 1); kayin('Agac_Kayin_Uzak', 27, 1)
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]
bpy.ops.export_scene.gltf(filepath=f'{OUT}/Prop_Agaclar.glb', export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
print('## dosya', os.path.getsize(f'{OUT}/Prop_Agaclar.glb')//1024, 'KB')
if 'resim' in A:
    stage()
    for m in (BARK, LEAF):
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); c = nt.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; nt.links.new(c.outputs[0], b.inputs['Base Color'])
    x = -22
    for o in L: o.location = (x, 0, 0); x += 4.6
    shot(f'{OUT}/agaclar.png', (0, 4, 0), (.12, .22, 1), 62, 38, (1900, 620))
