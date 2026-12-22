# SANCAK - EVLER
# blender -b --factory-startup -P blender/evler.py -- <cikti klasoru> <eski ev modellerinin klasoru> [resim]
# 1) Eski uc evin catisi: yan sacaklar duvarla hizalanir (evler yan yana yapisabilir), kagit gibi ucgen kalkan yerine catiya tam oturan kalin kalkan duvari.
# 2) Iki yeni tas ev: House_Stone_Leanto (yan sundurmali), House_Stone_Dormer (cati pencereli)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import bmesh
A = sys.argv[sys.argv.index('--')+1:]; OUT, SRC = A[0], A[1]; os.makedirs(OUT, exist_ok=True)
reset(); L = []

def duzelt(key, roofs, gables):
    """roofs: (y ekseni Blender) [(malzeme, eksen, [eski kutu parcasi secici], lo, hi)]: cati ve mahya parcalari eksen boyunca lo..hi'ye kirpilir
    gables: [(malzeme, eksen, yer, a0, a1, y0, tepe_a, tepe_y)] eski ucgen silinir, kalin kalkan konur"""
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, key+'.glb')); obs = [o for o in bpy.context.selected_objects]
    ms = [o for o in obs if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True); bpy.context.view_layer.objects.active = o
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; mw = o.matrix_world.copy(); o.parent = None; o.data.transform(mw); o.matrix_world = Matrix.Identity(4)
    for q in obs:
        try:
            if q != o and q.name in bpy.data.objects: bpy.data.objects.remove(q, do_unlink=True)
        except ReferenceError: pass
    me = o.data; bm = bmesh.new(); bm.from_mesh(me); names = [m.name.split('.')[0] for m in me.materials]
    # bagli parcalar (ayni yerdeki koseler bir sayilir)
    key_, par = {}, list(range(len(bm.verts))); bm.verts.ensure_lookup_table()
    def f(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for v in bm.verts:
        q = tuple(round(c, 3) for c in v.co)
        if q in key_: par[f(v.index)] = f(key_[q])
        else: key_[q] = v.index
    for e in bm.edges: par[f(e.verts[0].index)] = f(e.verts[1].index)
    G = {}
    for v in bm.verts: G.setdefault(f(v.index), []).append(v)
    kill = []
    for vs in G.values():
        nm = names[vs[0].link_faces[0].material_index] if vs[0].link_faces else ''
        lo = [min(v.co[a] for v in vs) for a in range(3)]; hi = [max(v.co[a] for v in vs) for a in range(3)]; nf = len({q for v in vs for q in v.link_faces})
        for (ax, l0, h0, zmin, l1, h1) in roofs: # l0..h0 araligina yakin, zmin ustundeki cati levhasi / mahya
            if ('Roof' in nm or 'Wood' in nm) and lo[2] > zmin and hi[ax]-lo[ax] > 3.0 and abs(lo[ax]-l0) < .14 and abs(hi[ax]-h0) < .14:
                for v in vs:
                    if abs(v.co[ax]-lo[ax]) < .02: v.co[ax] = l1
                    elif abs(v.co[ax]-hi[ax]) < .02: v.co[ax] = h1
        if nf <= 2 and ('Wall' in nm) and lo[2] > 3: kill += list({q for v in vs for q in v.link_faces}) # tek yuzlu kalkan ucgeni
    bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(me); bm.free()
    mats = {n: m for n, m in zip(names, me.materials)}; k = Kit(mats, .455)
    for mt, ax, at, dr, a0, a1, y0, am, ay in gables: # at: duvar yuzu, dr: disari yon, kalinlik .3; a: catinin acildigi yon
        g = lambda a, y, d: (at-dr*d, y, -a) if ax == 0 else (a, y, -(at-dr*d))
        k.solid(mt, [[g(a0, y0, d), g(a1, y0, d), g(am, ay, d)] for d in (0, .3)]+[[g(*p, 0), g(*q, 0), g(*q, .3), g(*p, .3)] for p, q in (((a0, y0), (a1, y0)), ((a1, y0), (am, ay)), ((am, ay), (a0, y0)))])
    n = k.build(key+'_k'); bpy.ops.object.select_all(action='DESELECT'); n.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); o.name = me.name = key
    print('##', key, 'silinen ucgen', len(kill), 'yuz', len(me.polygons), [round(v, 2) for v in o.dimensions]); return o
# cati alt yuzu olcusu: House_Single levhasi y -3.33..0.11, z 3.40..5.75 -> kalkan duvari sacakta 3.45+ ve tepede catinin icine 6 cm girer
def kalkan(mt, at, dr, w0, w1, y0, ys, yt, ax=0): return (mt, ax, at, dr, w0, w1, y0, (w0+w1)/2, yt)
L.append(duzelt('House_Single', [(0, -3.82, 3.82, 3.3, -3.49, 3.49)], [('Mat_Stone_Wall', 0, 3.4*s, s, -3.08, 3.08, 3.42, 0, 5.62) for s in (1, -1)]))
L.append(duzelt('House_Row_3x', [(0, -9.02, -2.58, 3.2, -8.69, -3.32), (0, 2.58, 9.02, 3.2, 3.32, 8.69), (0, -3.73, 3.73, 6.3, -3.42, 3.42)],
    [('Mat_Stone_Wall', 0, -8.6, -1, -3.08, 3.28, 3.42, .1, 5.70), ('Mat_Plaster_Wall', 0, 8.6, 1, -2.88, 3.28, 3.32, .2, 5.52)]+[('Mat_Plaster_Wall', 0, 3.31*s, s, -3.49, 3.49, 6.47, 0, 8.98) for s in (1, -1)]))
L.append(duzelt('House_L_2Story', [(0, -5.63, 5.63, 6.3, -5.34, 5.34), (1, -5.63, .43, 6.0, -5.33, .43)],
    [('Mat_Plaster_Wall', 0, 5.21*s, s, -1.69, 4.89, 6.47, 1.6, 8.83) for s in (1, -1)]+[('Mat_Plaster_Wall', 1, -5.21, -1, -5.49, .69, 6.17, -2.4, 8.38)]))

# han, lonca, demirci ve kisla: yalniz kalkan duvari (catilari oldugu gibi kalir)
def genel(key, yer, w, y0, ay, c=0., mt='Mat_Plaster_Wall'): return duzelt(key, [], [(mt, 0, x, s, -c-w-.3, -c+w+.3, y0-.03, -c, ay+.05) for x, s in yer])
KAMU = []
for key in ('City_Tavern', 'City_Guildhall', 'City_Blacksmith', 'City_Barracks'):
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, key+'.glb')); T3 = []
    for o in list(bpy.context.selected_objects):
        if o.type == 'MESH':
            for p in o.data.polygons:
                m = o.data.materials[p.material_index].name.split('.')[0]; vs = [o.matrix_world @ o.data.vertices[i].co for i in p.vertices]
                if len(vs) == 3 and p.area > 2 and 'Wall' in m and max(v.x for v in vs)-min(v.x for v in vs) < .01:
                    z = sorted(v.z for v in vs); ys = sorted((v.z, v.y) for v in vs)
                    if abs(z[0]-z[1]) < .01 and z[2]-z[1] > .5 and abs(ys[2][1]-(ys[0][1]+ys[1][1])/2) < .02: T3.append((vs[0].x, abs(ys[0][1]-ys[1][1])/2, z[0], z[2], ys[2][1]))
        bpy.data.objects.remove(o, do_unlink=True)
    KAMU.append(genel(key, [(t[0]+(.02 if t[0] > 0 or key != 'City_Blacksmith' and t[0] > 0 else -.02), 1 if t[0] == max(q[0] for q in T3) else -1) for t in T3], *T3[0][1:4], c=T3[0][4])); print('##', key, T3)
# ================= YENI EVLER =================
M = donor('City_Barracks', ['Mat_Stone_Trim', 'Mat_Wood_Timber', 'Mat_Wood_Dark', 'Mat_Roof_Slate', 'Mat_Iron_Dark'])
M.update({n: m for o in L for m in o.data.materials for n in [m.name.split('.')[0]] if n in ('Mat_Stone_Wall', 'Mat_Plaster_Wall', 'Mat_Window_Dark', 'Mat_Ivy_Stem', 'Mat_Ivy_Visual', 'Mat_Ivy_Light')})
S, PL, T, WD, DK, SL, GL, IR = 'Mat_Stone_Wall', 'Mat_Plaster_Wall', 'Mat_Stone_Trim', 'Mat_Wood_Timber', 'Mat_Wood_Dark', 'Mat_Roof_Slate', 'Mat_Window_Dark', 'Mat_Iron_Dark'
rnd = random.Random(3)
def pencere(k, x, y, z, w, h, ry=0, nx=2, ny=3, sove=True):
    with k.at(x, y, z, ry):
        k.box(GL, 0, 0, .0, w, h, .05, skip='kbtlr')
        for q in (-1, 1): k.box(WD, q*(w/2-.03), 0, .03, .08, h, .08, skip='k')
        for q in (-1, 1): k.box(WD, 0, q*(h/2-.03), .03, w, .08, .08, skip='k')
        for a in range(1, nx): k.box(WD, -w/2+a*w/nx, 0, .035, .045, h, .04, skip='ktb')
        for a in range(1, ny): k.box(WD, 0, -h/2+a*h/ny, .035, w, .045, .04, skip='klr')
        if sove:
            k.box(WD, 0, h/2+.12, .02, w+.5, .2, .16, skip='k'); k.box(T, 0, -h/2-.1, .05, w+.34, .14, .24, skip='k')
def kapi(k, x, y, z, w, h, ry=0):
    with k.at(x, y, z, ry):
        n = 5
        for a in range(n): k.box(DK, -w/2+(a+.5)*w/n, h/2, .02, w/n-.025, h, .08+.015*(a % 2), skip='kb')
        for q in (.3, .76): k.box(IR, -.06, h*q, .09, w*.86, .07, .03, skip='k')
        k.box(IR, w*.34, h*.5, .1, .07, .16, .05, skip='k')
        for q in (-1, 1): k.box(WD, q*(w/2+.09), h/2, .04, .18, h, .2, skip='kb')
        k.box(WD, 0, h+.11, .05, w+.62, .24, .24, skip='k'); k.box(T, 0, .06, .35, w+.6, .12, .72, skip='kb')
def baca(k, x, z, y0, y1, w=.95, d=.8):
    k.bx(T, x-w/2, x+w/2, y0, y1, z-d/2, z+d/2, skip='b'); k.box(T, x, y1+.06, z, w+.24, .16, d+.24); k.box(T, x, y1+.2, z, w+.06, .14, d+.06, skip='b')
    for q in (-.22, .22): k.prism(DK, [(a+x+q*w/.95, b+z) for a, b in ngon(.13, 6)], y1+.26, y1+.52, top=GL)
def sarmasik(k, x, y, z, w, h, ry, n):
    with k.at(x, y, z, ry):
        for s_ in (-.22, .1): k.beam('Mat_Ivy_Stem', (w*s_, 0, .03), (w*(s_+.25), h*.75, .03), .05)
        for a in range(n):
            t = rnd.random()**.8; r = rnd.uniform(.13, .26)*(1.1-.35*t); px = rnd.gauss(0, .30)*w*(1-.35*t)+w*.1*t; py = t*h
            c = (px, py, .06); p = [(px+r*math.cos(b)*rnd.uniform(.8, 1.2), py+r*math.sin(b)*rnd.uniform(.8, 1.2), .05) for b in [q*TAU/6 for q in range(6)]]; tip = (px, py, .05+r*.75)
            m = 'Mat_Ivy_Light' if rnd.random() < .35 else 'Mat_Ivy_Visual'
            for b in range(6): k.face(m, [p[b], p[(b+1) % 6], tip], (px, py, -.2))
def govde(k, x0, x1, z0, z1, h, rise, hs, sac=.32, t=.16):
    """tas govde + besik cati (mahya x boyunca), kalkanlar catiya tam oturur, yan sacak yok; hs ustu sivali ve ahsap karkasli"""
    zc = (z0+z1)/2; hw = (z1-z0)/2; sl = rise/hw
    k.bx(T, x0-.08, x1+.08, 0, .42, z0-.08, z1+.08, skip='b')
    for q in (z0, z1):
        k.face(S, [(x0, .42, q), (x1, .42, q), (x1, hs, q), (x0, hs, q)], (0, 1, zc))
        if hs < h: k.face(PL, [(x0, hs, q), (x1, hs, q), (x1, h, q), (x0, h, q)], (0, 1, zc))
    for x in (x0, x1):
        d = .03 if x == x1 else -.03; k.face(S, [(x, .42, z0), (x, .42, z1), (x, hs, z1), (x, hs, z0)], ((x0+x1)/2, 1, zc)); k.face(PL, ([(x, hs, z0), (x, hs, z1)] if hs < h else [])+[(x, h, z1), (x, h+rise, zc), (x, h, z0)], ((x0+x1)/2, 1, zc))
        for y in {hs, h}: k.box(DK, x+d*.5, y, zc, .09, .2, z1-z0, skip='')
        k.box(DK, x+d*.5, (h+h+rise)/2, zc, .09, rise-.1, .16)
        for q in (-1, 1): k.beam(DK, (x+d*.4, h+.12, zc+q*.08), (x+d*.4, h+rise*.44, zc+q*hw*.52), .09, .14)
    e = t*1.05
    for q in (-1, 1):
        k.slab(SL, [(x0-.09, h+rise+e, zc), (x1+.09, h+rise+e, zc), (x1+.09, h-sac*sl+e, zc+q*(hw+sac)), (x0-.09, h-sac*sl+e, zc+q*(hw+sac))], t, DK)
        k.box(DK, (x0+x1)/2, h-.02, zc+q*(hw+.05), x1-x0, .16, .1)
    k.box(T, (x0+x1)/2, h+rise+e+.02, zc, x1-x0+.18, .16, .3)
def kose(k, x, z, y0, y1, sx, sz): # kose taslari
    y = y0; a = 0
    while y < y1-.2:
        w, d = ((.55, .34), (.34, .55))[a % 2]; k.box(T, x-sx*(w/2-.05), y+.19, z-sz*(d/2-.05), w, .36, d, skip='tb'); y += .38; a += 1

# --- 1: yan sundurmali tas ev (11.2 x 6.4 m) ---
k = Kit(M, .455); X0, X1, Z = -1.9, 5.6, 3.1; H = 5.0
HS = 2.95; govde(k, X0, X1, -Z, Z, H, 2.7, HS)
for x in (X0+.09, .15, 3.62, X1-.09): # ust kat karkasi
    for q in (-1, 1): k.box(DK, x, (HS+H)/2, q*(Z+.03), .18, H-HS, .12, skip='tb')
for q in (-1, 1): k.box(DK, (X0+X1)/2, 3.42, q*(Z+.02), X1-X0, .12, .08)
# sundurma: dis duvari alcak, catisi evin yan duvarina yaslanir, on ve arka yuzu kirik (uc yana egimli)
x0 = -5.6; h0, h1 = 2.7, 4.75; z0 = 2.95
k.bx(T, x0-.08, X0, 0, .42, -z0-.08, z0+.08, skip='b')
k.face(S, [(x0, .42, -z0), (x0, .42, z0), (x0, h0, z0), (x0, h0, -z0)], (0, 1, 0))
for q in (-1, 1): k.face(S, [(x0, .42, q*z0), (X0, .42, q*z0), (X0, h0, q*z0), (x0, h0, q*z0)], (-3, 1, 0))
o = .3; e = .17; a, b, zi = x0-o, X0+.02, 1.35; yl = h0-.18+e; yh = h1+e
R1 = [(a, yl, -z0-o), (a, yl, z0+o), (b, yh, zi), (b, yh, -zi)]; k.face(SL, R1, (-3, 0, 0))
for q in (-1, 1): k.face(SL, [(a, yl, q*(z0+o)), (b, yl, q*(z0+o)), (b, yh, q*zi)], (-3, 0, 0))
k.bx(DK, a, X0, yl-.16, yl, -z0-o, z0+o, skip='tr')
for q in (-1, 1): k.beam(T, (a, yl+.03, q*(z0+o)), (b, yh+.03, q*zi), .2, .1)
baca(k, X0+.55, -.9, H+.6, 9.2, 1.15, 1.0)
kapi(k, 4.5, .12, Z, 1.05, 2.15); pencere(k, 2.0, 1.75, Z+.01, 1.5, 1.25, nx=4, ny=3); pencere(k, -.6, 1.75, Z+.01, 1.0, 1.1, nx=3, ny=3); pencere(k, 2.0, 4.05, Z+.01, 1.35, 1.0, nx=4, ny=3); pencere(k, 4.5, 4.05, Z+.01, .9, 1.0, nx=2, ny=3)
pencere(k, -3.8, 1.65, z0+.01, 1.25, .95, nx=4, ny=3); pencere(k, x0-.01, 1.65, .2, 1.3, .95, -math.pi/2, nx=4, ny=3)
for q in (-1, 1): k.box(DK, (X0+X1)/2, HS, q*(Z+.04), X1-X0, .22, .16)
for x, y in ((1.2, 1.75), (3.9, 1.75), (1.2, 4.05), (3.9, 4.05)): pencere(k, x, y, -Z-.01, 1.0, 1.0, math.pi, nx=3, ny=3)
pencere(k, X1+.01, 5.9, 0, .8, .9, math.pi/2); kose(k, X1, Z, .42, HS-.1, 1, 1); kose(k, X1, -Z, .42, HS-.1, 1, -1)
kose(k, x0, z0, .42, h0-.3, -1, 1); kose(k, x0, -z0, .42, h0-.3, -1, -1)
sarmasik(k, -2.0, .3, z0+.17, 1.3, 3.6, 0, 30); sarmasik(k, .7, .3, Z, .9, 1.6, 0, 9); sarmasik(k, x0, .3, -1.6, 1.2, 2.0, -math.pi/2, 14)
L.append(k.build('House_Stone_Leanto')); print('## leanto ucgen', k.tri)

# --- 2: cati pencereli iki katli tas ev (10 x 6.6 m + arkada kiler) ---
k = Kit(M, .455); X, Z, H, RS = 5.0, 3.1, 4.7, 3.5
govde(k, -X, X, -Z, Z, H, RS, H); sl = RS/Z
for x in (-2.35, 1.35): # on yuzde duvardan yukselen cati pencereleri
    w, yt, r = 1.05, 6.15, 1.15; zb = -.2; E = [(x-w, yt), (x+w, yt), (x, yt+r)]
    k.face(PL, [(x-w, H-.35, Z+.02), (x+w, H-.35, Z+.02), (x+w, yt, Z+.02), (x, yt+r, Z+.02), (x-w, yt, Z+.02)], (x, 5, 0)); k.box(DK, x, H-.3, Z+.04, 2*w+.1, .16, .12)
    for q in (-1, 1): k.box(DK, x+q*(w-.06), (H-.3+yt)/2, Z+.03, .13, yt-H+.3, .1, skip='tb')
    for q in (-1, 1):
        zr = lambda y: Z-(y-H)/sl
        k.face(PL, [(x+q*w, H-.35, Z+.02), (x+q*w, yt, Z+.02), (x+q*w, yt, zr(yt)-.1), (x+q*w, H-.1, Z-.1)], (x, 5, 1))
        ov = .2; y1 = yt-ov*r/w; k.slab(SL, [(x, yt+r+.15, Z+.22), (x, yt+r+.15, zr(yt+r)-.35), (x+q*(w+ov), y1+.15, zr(y1)-.35), (x+q*(w+ov), y1+.15, Z+.22)], .13, DK)
    k.box(T, x, yt+r+.16, (Z+.24+zr(yt+r)-.3)/2, .22, .12, Z+.24-zr(yt+r)+.3); pencere(k, x, 5.45, Z+.03, .95, 1.35, nx=3, ny=4)
baca(k, -X+.55, 0, H+RS-.9, H+RS+1.35, .95, 1.1); baca(k, X-.55, 0, H+RS-.9, H+RS+1.35, .95, 1.1)
kapi(k, -.5, .12, Z, 1.15, 2.2); kapi(k, 3.5, .12, Z, 1.0, 2.05); pencere(k, -3.1, 1.85, Z+.01, 1.1, 1.35, nx=3, ny=4); pencere(k, 1.6, 1.85, Z+.01, .95, 1.35, nx=3, ny=4)
for q in (-1, 1): # kapi sundurmasi: payandali kucuk besik cati
    px = -.5+q*1.0; k.slab(SL, [(-.5, 3.62, Z-.02), (-.5, 3.62, Z+1.25), (-.5+q*1.25, 2.72, Z+1.25), (-.5+q*1.25, 2.72, Z-.02)], .1, DK)
    k.beam(WD, (px, 2.68, Z), (px, 2.68, Z+1.15), .13); k.beam(WD, (px, 1.75, Z+.06), (px, 2.62, Z+.98), .12); k.box(WD, px, 2.2, Z+.05, .14, 1.1, .12)
    k.beam(WD, (-.5, 3.46, Z+1.16), (-.5+q*1.12, 2.66, Z+1.16), .1)
k.beam(WD, (-1.5, 2.68, Z+1.12), (.5, 2.68, Z+1.12), .12)
for x in (-2.8, 0, 2.8): pencere(k, x, 1.85, -Z-.01, 1.0, 1.2, math.pi, nx=3, ny=3)
for q in (-1, 1): pencere(k, q*(X+.01), H+1.2, 0, .85, 1.0, q*math.pi/2, nx=2, ny=3); pencere(k, q*(X+.01), 1.85, .9, .95, 1.2, q*math.pi/2, nx=2, ny=3)
for sx in (-1, 1):
    for sz in (-1, 1): kose(k, sx*X, sz*Z, .42, H-.2, sx, sz)
sarmasik(k, -1.75, .3, Z, .8, 4.6, 0, 26); sarmasik(k, 2.6, .3, Z, .7, 4.0, 0, 20); sarmasik(k, -4.5, .3, Z, .8, 2.2, 0, 12); sarmasik(k, X, .3, -1.7, 1.3, 3.8, math.pi/2, 24)
L.append(k.build('House_Stone_Dormer')); print('## dormer ucgen', k.tri)
for o in L+KAMU: export([o], f'{OUT}/{o.name}.glb'); print('##', o.name, os.path.getsize(f'{OUT}/{o.name}.glb')//1024, 'KB', [round(v, 2) for v in o.dimensions])
if 'resim' in A:
    stage(); by = {o.name: o for o in L}
    def koy(n, x, z=0, ry=0): c = by[n].copy(); c.location = (x, -z, 0); c.rotation_euler = (0, 0, ry); bpy.context.scene.collection.objects.link(c); return c
    for o in L+KAMU: o.hide_render = True
    by.update({o.name: o for o in KAMU}); c = [koy(o.name, i*21-31.5) for i, o in enumerate(KAMU)]
    for o in c: o.hide_render = False
    shot(f'{OUT}/ev_kamu.png', (0, 4, 0), (-1, .28, .8), 62, 42, (1700, 760))
    for o in c: bpy.data.objects.remove(o)
    c = [koy('House_Stone_Leanto', -7), koy('House_Stone_Dormer', 7)]
    for o in c: o.hide_render = False
    shot(f'{OUT}/ev_yeni.png', (0, 3.6, 0), (-.35, .42, 1), 30, 40, (1500, 800)); shot(f'{OUT}/ev_yeni_arka.png', (0, 3.6, 0), (.5, .5, -1), 30, 40, (1500, 800))
    for o in c: bpy.data.objects.remove(o)
    x = 0; c = []
    for n, w in (('House_Stone_Leanto', 11.4), ('House_Single', 7.0), ('House_Stone_Dormer', 10.2), ('House_Single', 7.0), ('House_Row_3x', 17.4), ('House_Single', 7.0)): c.append(koy(n, x+w/2)); c[-1].hide_render = False; x += w
    shot(f'{OUT}/ev_bitisik.png', (x/2, 3.5, 0), (.22, .5, 1), 66, 42, (1700, 700)); shot(f'{OUT}/ev_kalkan.png', (3.2, 4, 0), (-1, .12, .35), 13, 34, (1000, 760))
