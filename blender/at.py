# SANCAK - AT: tek parca, kemikli at modeli (govde, boyun, bas, kuyruk, 4 bacak + 4 diz)
# blender -b --factory-startup -P blender/at.py -- <cikti klasoru> [resim]        (one bakan yon +z, oyun ekseni)
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh; from mathutils import Vector as V, Matrix
from kit import reset, stage, shot
A = sys.argv[sys.argv.index('--')+1:]; OUT = A[0]; os.makedirs(OUT, exist_ok=True)
reset(); random.seed(7); TAU = math.tau
B = lambda p: V((p[0], -p[2], p[1])) # oyun -> blender
lerp = lambda a, b, t: a+(b-a)*t
def sm(a, b, x): t = min(1, max(0, (x-a)/(b-a))); return t*t*(3-2*t)
def spline(S, n):
    """istasyonlar arasinda yumusak gecis (Catmull-Rom)"""
    out = []
    for i in range(len(S)-1):
        p0, p1, p2, p3 = S[max(0, i-1)], S[i], S[i+1], S[min(len(S)-1, i+2)]
        for k in range(n):
            t = k/n; out.append([.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3) for a, b, c, d in zip(p0, p1, p2, p3)])
    out.append(list(S[-1])); return out
class Mesh:
    def __init__(s): s.v, s.f = [], []
    def loft(s, R, seg=16, cap=True):
        """R: [(merkez, u, v)] halkalar; u ve v yaricapli eksen vektorleri"""
        b0 = len(s.v)
        for c, u, v in R:
            for i in range(seg): a = i*TAU/seg; s.v.append(c+u*math.cos(a)+v*math.sin(a))
        for j in range(len(R)-1):
            for i in range(seg): k = (i+1) % seg; s.f.append((b0+j*seg+i, b0+j*seg+k, b0+(j+1)*seg+k, b0+(j+1)*seg+i))
        if cap: s.f.append(tuple(b0+i for i in reversed(range(seg)))); s.f.append(tuple(b0+(len(R)-1)*seg+i for i in range(seg)))
    def obj(s, name):
        me = bpy.data.meshes.new(name); me.from_pydata([B(p) for p in s.v], [], s.f); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); return o
def yan(S, x=0, n=5, seg=16):
    """yan gorunuste (z, y, kalinlik, yari en) istasyonlarindan boru: boyun, bas, bacak"""
    P = spline([list(q)+[x] if len(q) == 4 else list(q) for q in S], n); R = []
    for i, (z, y, t, w, xx) in enumerate(P):
        a, b = P[max(0, i-1)], P[min(len(P)-1, i+1)]; d = V((0, b[1]-a[1], b[0]-a[0])).normalized(); R.append((V((xx, y, z)), V((w, 0, 0)), V((0, -d.z, d.y))*t))
    m = Mesh(); m.loft(R, seg); return m

# ================= ANA GOVDE =================
# (z, orta y, yari en, yari boy)
GOV = [(1.0, 1.40, .11, .15), (.92, 1.41, .22, .27), (.74, 1.43, .295, .375), (.5, 1.435, .315, .415), (.22, 1.395, .345, .41), (-.1, 1.385, .365, .40), (-.4, 1.415, .365, .375), (-.65, 1.46, .345, .36), (-.86, 1.45, .275, .32), (-1.0, 1.42, .16, .22)]
def gov(z):
    P = GP; i = min(range(len(P)), key=lambda k: abs(P[k][0]-z)); return P[i]
GP = spline(GOV, 24); parts = []
m = Mesh(); m.loft([(V((0, y, z)), V((w, 0, 0)), V((0, h, 0))) for z, y, w, h in spline(GOV, 5)], 24); parts.append(m)
BOY = [(.62, 1.50, .38, .175), (.79, 1.69, .34, .18), (.90, 1.90, .27, .15), (.985, 2.10, .205, .125), (1.06, 2.27, .165, .105), (1.12, 2.37, .12, .09)]
# kafa: alin cizgisi boyunca s (0 ense, .67 burun ucu); (s, derinlik, yari en, ust cizginin inisi). Yanak derin, burun kut.
KP, KD, KU = V((0, 2.50, 1.19)), V((0, -.69, .724)), V((0, .724, .69))
KAFA = [(-.03, .15, .07, .03), (.03, .26, .108, .008), (.10, .345, .130, -.004), (.19, .395, .140, -.006), (.28, .385, .130, 0), (.36, .300, .106, .006), (.44, .238, .089, .008), (.53, .222, .088, .004), (.61, .232, .099, .002), (.665, .222, .099, .012), (.70, .180, .084, .032), (.716, .110, .054, .062)]
KS = spline([list(q) for q in KAFA], 10)
def ks(s): return KS[min(range(len(KS)), key=lambda k: abs(KS[k][0]-s))]
def kyuz(s, a, off=0.):
    """kafa yuzeyinde nokta: a = 90 alin, 0 yan, -90 cene (derece)"""
    _, D, w, e = ks(s); a = math.radians(a); return KP+KD*s-KU*(D/2+e)+V((math.cos(a)*(w+off), 0, 0))+KU*math.sin(a)*(D/2+off)
def kafa():
    m = Mesh(); f = lambda v: math.copysign(abs(v)**.86, v) # hafif koseli kesit
    R = []; seg = 20; b0 = 0
    for s, D, w, e in spline([list(q) for q in KAFA], 5):
        c = KP+KD*s-KU*(D/2+e)
        for i in range(seg): a = i*TAU/seg; dar = 1-.20*max(0, -math.sin(a))*sm(.05, .3, s); m.v.append(c+V((f(math.cos(a))*w*dar, 0, 0))+KU*f(math.sin(a))*D/2)
        R.append(1)
    n = len(R)
    for j in range(n-1):
        for i in range(seg): k = (i+1) % seg; m.f.append((j*seg+i, j*seg+k, (j+1)*seg+k, (j+1)*seg+i))
    m.f.append(tuple(reversed(range(seg)))); m.f.append(tuple((n-1)*seg+i for i in range(seg))); return m
parts += [yan(BOY, 0, 6, 18), kafa()]
LX, HX = .185, .19
ON = [(.66, 1.50, .20, .10, .20), (.64, 1.24, .165, .105, .205), (.635, 1.02, .115, .088, .195), (.645, .80, .106, .091, LX), (.655, .64, .086, .078, LX), (.666, .54, .094, .085, LX), (.655, .44, .068, .064, LX), (.648, .32, .058, .054, LX), (.646, .20, .072, .066, LX), (.675, .12, .058, .058, LX), (.70, .07, .064, .062, LX)]
AR = [(-.66, 1.55, .24, .12, .19), (-.66, 1.30, .27, .145, .21), (-.63, 1.08, .20, .125, .21), (-.69, .90, .145, .102, .20), (-.80, .74, .106, .083, HX), (-.868, .64, .097, .077, HX), (-.86, .54, .076, .066, HX), (-.835, .38, .062, .056, HX), (-.813, .22, .073, .067, HX), (-.785, .13, .060, .059, HX), (-.76, .07, .065, .063, HX)]
for q in (1, -1): parts += [yan([(a, b, c, d, e*q) for a, b, c, d, e in L_], 0, 4, 12) for L_ in (ON, AR)]
def ay(p, q): return V((p.x*q, p.y, p.z))
def kure(c, r, sx=1, sy=1, sz=1, n=8, seg=12):
    m = Mesh(); m.loft([(V(c)+V((0, 0, math.cos(t)*r*sz)), V((math.sin(t)*r*sx, 0, 0)), V((0, math.sin(t)*r*sy, 0))) for t in [(.08+i*(math.pi-.16)/n) for i in range(n+1)]], seg); return m
for q in (1, -1): # kas hatlari: omuz, gogus, sagri, yanak
    parts += [kure((q*.17, 1.42, .72), .21, .75, 1.25, .8), kure((q*.115, 1.36, .885), .15, .95, 1.2, .7), kure((q*.17, 1.52, -.66), .26, .8, .95, 1.05), kure(ay(kyuz(.235, -34, -.045), q), .145, .46, 1, 1), kure(ay(kyuz(.30, 12, -.03), q), .045, .7, .8, 2.0), kure(ay(kyuz(.165, 44, -.020), q), .056, .85, .72, 1.35), kure(ay(kyuz(.635, 20, -.028), q), .052, .8, 1, 1.1), kure(ay(kyuz(.65, -62, -.03), q), .055, 1.1, .8, 1)]
for m in parts: m.obj('p')
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]; bpy.ops.object.join(); G = bpy.context.object; G.name = 'govde'
def uygula(t, **k):
    m = G.modifiers.new('m', t); [setattr(m, a, b) for a, b in k.items()]; bpy.context.view_layer.objects.active = G; bpy.ops.object.modifier_apply(modifier=m.name)
uygula('REMESH', mode='VOXEL', voxel_size=.017, adaptivity=0); uygula('CORRECTIVE_SMOOTH', factor=.5, iterations=6, use_only_smooth=True); uygula('SMOOTH', factor=.5, iterations=5)
HEDEF = int(os.environ.get('AT_UCGEN', 2100)); n = sum(len(p.vertices)-2 for p in G.data.polygons); uygula('DECIMATE', ratio=HEDEF/n, use_symmetry=True, symmetry_axis='X')
print('## govde', n, '->', sum(len(p.vertices)-2 for p in G.data.polygons))

# ================= PARCALAR: malzeme adlari oyunda renge cevrilir =================
MT = {n: bpy.data.materials.new(n) for n in ('Post', 'Yele', 'Percem', 'Kuyruk', 'Zirh', 'ZirhK', 'Tuy', 'Gogus', 'Toynak', 'Goz', 'Isik', 'Deri', 'Bez', 'Bez2', 'Demir')}
for n, c in dict(Post=(.147, .069, .033), Yele=(.012, .008, .006), Percem=(.012, .008, .006), Kuyruk=(.012, .008, .006), Gogus=(.07, .025, .01), Zirh=(.36, .38, .42), ZirhK=(.55, .36, .09), Tuy=(.03, .11, .39), Toynak=(.05, .035, .025), Goz=(.004, .003, .003), Isik=(.9, .92, .95), Deri=(.07, .025, .01), Bez=(.03, .11, .39), Bez2=(.75, .55, .18), Demir=(.45, .46, .5)).items():
    MT[n].use_nodes = True; b = MT[n].node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = .35 if n in ('Goz', 'Demir', 'Zirh', 'ZirhK') else .75; b.inputs['Metallic'].default_value = .5 if n[:4] == 'Zirh' else 0
G.data.materials.clear(); G.data.materials.append(MT['Post']); OB = [(G, 'Post', None)]
from mathutils.bvhtree import BVHTree; BVH = BVHTree.FromPolygons([v.co.copy() for v in G.data.vertices], [tuple(p.vertices) for p in G.data.polygons])
GRUP = 0 # 0 at, 3-4-5 zirh kademesi
def ek(m, mat, kemik=None, flat=False):
    o = m.obj(mat); o.data.materials.append(MT[mat]); OB.append((o, mat, kemik)); o['grup'] = GRUP; return o
def tup(P, r, seg=4):
    """noktalardan gecen ince kayis / kiris; r: (en, kalinlik) ya da yaricap"""
    P = [V(p) for p in P]; m = Mesh(); R = []
    for i, p in enumerate(P):
        d = (P[min(len(P)-1, i+1)]-P[max(0, i-1)]).normalized(); a = d.cross(V((1, 0, 0)) if abs(d.x) < .8 else V((0, 1, 0))).normalized(); b = d.cross(a); r0 = r if not isinstance(r, list) else r[i]
        R.append((p, a*r0, b*r0))
    m.loft(R, seg); return m
# toynaklar
for q in (1, -1):
    for z, x, b in ((.712, LX, 'OnBilek'), (-.748, HX, 'ArBilek')):
        m = Mesh(); m.loft([(V((q*x, y, z+dz)), V((r*.96, 0, 0)), V((0, 0, r*1.1))) for y, r, dz in ((0, .100, .014), (.09, .076, -.008), (.106, .062, -.01))], 9); ek(m, 'Toynak', b+('S' if q > 0 else 'G'))
# kulaklar, gozler, burun delikleri
for q in (1, -1):
    c0 = ay(kyuz(.015, 58, -.02), q); d = V((q*.20, 1, .10)).normalized(); yv = V((1, 0, -q*.55)).normalized(); on = d.cross(yv).normalized()
    m = Mesh(); m.loft([(c0+d*t_, yv*r_, on*r_*.55) for t_, r_ in ((-.03, .034), (.035, .048), (.10, .042), (.155, .024), (.195, .004))], 7); ek(m, 'Post', 'Bas')
    k_ = on if on.z > 0 else -on; m = Mesh(); m.loft([(c0+d*t_+k_*r_*.34, yv*r_*.60, k_*r_*.28) for t_, r_ in ((.02, .040), (.075, .046), (.13, .032), (.175, .008))], 5); ek(m, 'Goz', 'Bas')
    ek(kure(ay(kyuz(.183, 27, -.010), q), .032, .78, .86, 1.2, 4, 8), 'Goz', 'Bas'); ek(kure(ay(kyuz(.190, 31.5, .013), q), .0075, 1, 1, 1, 2, 5), 'Isik', 'Bas')
    for u_, v_ in ((34, .011), (18, .005)): ek(tup([ay(kyuz(.140, 29, -.004), q), ay(kyuz(.162, u_, .006), q), ay(kyuz(.198, u_-1, .006), q), ay(kyuz(.228, 23, -.004), q)], v_, 5), 'Post', 'Bas') # goz kapaklari
    ek(kure(ay(kyuz(.662, 22, .001), q), .027, .55, 1.2, .85, 2, 6), 'Goz', 'Bas') # burun deligi
    ek(tup([ay(kyuz(.60, -40, .0), q), ay(kyuz(.65, -36, .001), q), ay(kyuz(.695, -26, .001), q)], .006, 3), 'Goz', 'Bas') # agiz cizgisi
# yele: ense cizgisinden bir yana dusen ust uste tutamlar + percem
NB = spline([list(q) for q in BOY], 10); crest = []
for i, (z, y, t, w) in enumerate(NB):
    a, b = NB[max(0, i-1)], NB[min(len(NB)-1, i+1)]; d = V((0, b[1]-a[1], b[0]-a[0])).normalized(); nr = V((0, d.z, -d.y)); nr = nr if nr.y > 0 or nr.z < 0 else -nr; crest.append((V((0, y, z))+nr*t*.93, nr, d, t))
def tutam(p, pts, w0, th, seg=4, tb=.75):
    m = Mesh(); P = spline([list(q) for q in pts], 2); R = []
    for i, q in enumerate(P):
        a, b = V(P[max(0, i-1)]), V(P[min(len(P)-1, i+1)]); d = (b-a).normalized(); u = d.cross(V((1, 0, 0))); u = u.normalized() if u.length > .05 else V((0, 0, 1)); v = d.cross(u); k = i/(len(P)-1); w = w0*(1-.82*k**1.8)*(tb+(1.25-tb)*math.sin(min(1, k*2.2)*math.pi/2)); R.append((V(q), u*w, v*th*(1-.6*k)))
    m.loft(R, seg); return m
N0 = [c for c in crest if 1.86 < c[0].y]; K = 9
for i in range(K):
    p, nr, d, t = N0[round(i*(len(N0)-1)/(K-1))]; ln = .30+.07*math.sin(i*2.6)+(.05 if i < 5 else -.05); wd = .125; hx = .8
    s0 = p+nr*.01; W = lerp(.155, .085, i/(K-1))
    ek(tutam(p, [s0+V((-.02, -.02, 0)), s0+nr*.012+V((.040, 0, 0)), s0+V((W*.95+.012, -.10, .01)), s0+V((W*1.12+.014, -.10-ln*.45, -.01+random.uniform(-.015, .015))), s0+V((W*1.15+.01, -.10-ln, -.035+random.uniform(-.03, .03)))], wd, .015, 4, .45), 'Yele', 'Boyun')
SR = [c for c in crest if 1.80 < c[0].y][::4]+[crest[-1]]; m = Mesh(); m.loft([(p+nr*.012, V((.034, 0, 0)), nr*(.060 if 0 < i < len(SR)-1 else .02)) for i, (p, nr, d, t) in enumerate(SR)], 6); ek(m, 'Yele', 'Boyun')
for x, l in ((-.02, .19), (.022, .15)): ek(tutam(None, [KP+V((x, -.01, -.05)), KP+V((x*1.2, .025, .01)), kyuz(.07, 90, .02)+V((x*1.4, 0, 0)), kyuz(l*.9, 90, .012)+V((x*1.8, 0, 0))], .042, .020), 'Percem', 'Bas')
# kuyruk
for dx, dz, ln, w in ((0, 0, 1.10, .125), (.04, .02, .95, .09), (-.04, .015, 1.0, .09)):
    ek(tutam(None, [(dx*.3, 1.62, -.93), (dx*.5, 1.62, -1.03), (dx, 1.50, -1.145+dz), (dx*1.5, 1.2, -1.19+dz), (dx*1.6, .95, -1.17+dz*1.5), (dx*1.2, 1.6-ln, -1.12+dz*1.6)], w, w*.72, 6), 'Kuyruk', 'Kuyruk')
# eyer ortusu: govdeye saran kumas (kenar seritli)
def orten(z0, z1, a0, a1, off, th, nz=6, na=12, etek=0):
    m = Mesh(); g = []
    for j in range(nz+1):
        z = lerp(z0, z1, j/nz); _, y, w, h = gov(z); row = []
        for i in range(na+1):
            a = lerp(a0, a1, i/na); k = off+(etek*max(0, abs(a)-.9)); row.append(V((math.sin(a)*(w+k), y+math.cos(a)*(h+off), z)))
        g.append(row)
    for lay in (0, 1):
        for row in g:
            for p in row: c = V((0, 1.4, p.z)); m.v.append(p-(p-c).normalized()*th*lay)
    N = na+1; T = (nz+1)*N; f = lambda j, i, l: l*T+j*N+i
    for j in range(nz):
        for i in range(na): m.f.append((f(j, i, 0), f(j, i+1, 0), f(j+1, i+1, 0), f(j+1, i, 0)))
    for j in range(nz): m.f += [(f(j, 0, 0), f(j+1, 0, 0), f(j+1, 0, 1), f(j, 0, 1)), (f(j, na, 0), f(j+1, na, 0), f(j+1, na, 1), f(j, na, 1))]
    for i in range(na): m.f += [(f(0, i, 0), f(0, i+1, 0), f(0, i+1, 1), f(0, i, 1)), (f(nz, i, 0), f(nz, i+1, 0), f(nz, i+1, 1), f(nz, i, 1))]
    return m
ek(orten(-.56, .40, -1.95, 1.95, .035, .02, 4, 12, .02), 'Bez', 'Govde')
for a in (-1.95, 1.95): ek(orten(-.565, .405, a-.07 if a > 0 else a, a if a > 0 else a+.07, .041, .024, 4, 1, .02), 'Bez2', 'Govde')
for z in (-.565, .36): ek(orten(z, z+.045, -1.95, 1.95, .041, .024, 1, 12, .02), 'Bez2', 'Govde')
ek(orten(.10, .17, -math.pi, math.pi, .05, .02, 1, 14), 'Deri', 'Govde') # kolan
# eyer: oturak, on kas, arkalik, yan kanat, uzengi
m = Mesh(); m.loft([(V((0, y, z)), V((w, 0, 0)), V((0, h, 0))) for z, y, w, h in spline([(-.46, 1.90, .10, .04), (-.42, 1.875, .20, .085), (-.30, 1.815, .215, .055), (-.08, 1.80, .19, .045), (.12, 1.825, .165, .055), (.24, 1.875, .12, .09), (.285, 1.90, .06, .05)], 1)], 10); ek(m, 'Deri', 'Govde')
for q in (1, -1):
    a0, a1 = sorted((q*.42, q*1.42)); ek(orten(-.27, .19, a0, a1, .062, .022, 2, 4), 'Deri', 'Govde')
    ek(tup([(q*.415, 1.47, .02), (q*.43, 1.2, .05), (q*.43, 1.02, .06)], .013, 4), 'Deri', 'Govde')
    ek(tup([(q*.43, 1.03, .06), (q*.375, .95, .06), (q*.375, .88, .06), (q*.485, .88, .06), (q*.485, .95, .06), (q*.43, 1.03, .06)], .011, 4), 'Demir', 'Govde')
# goguslugu (gogus kayisi), dizgin, yular
m = Mesh(); R = []
ek(tup([(.355, 1.52, .34), (.362, 1.49, .58), (.335, 1.46, .80), (.215, 1.435, .985), (0, 1.425, 1.05), (-.215, 1.435, .985), (-.335, 1.46, .80), (-.362, 1.49, .58), (-.355, 1.52, .34)], .024, 4), 'Gogus', 'Govde')
def halka(s, off=.012, n=10): return [kyuz(s, k*360/n+18, off) for k in range(n+1)]
ek(tup(halka(.45), .015, 4), 'Deri', 'Bas')
ek(tup([kyuz(.075, a_, .012) for a_ in (-20, 10, 40, 65, 90, 115, 140, 170, 200)], .013, 4), 'Deri', 'Bas') # alin kayisi
for q in (1, -1):
    ek(tup([ay(kyuz(s_, a_, .012), q) for s_, a_ in ((.02, 70), (.075, 25), (.20, -4), (.33, -4), (.45, -6), (.595, -24))], .012, 4), 'Deri', 'Bas')
    g_ = ay(kyuz(.605, -26, .012), q); ek(kure(g_, .027, .5, 1, 1, 2, 8), 'Demir', 'Bas')
    ek(tup([g_, (q*.16, 1.90, 1.36), (q*.185, 1.86, 1.04), (q*.185, 1.92, .72), (q*.07, 1.98, .42), (0, 2.0, .34)], .011, 4), 'Deri', 'Dizgin')

# ================= ZIRH: govdeye isinla oturtulan levhalar =================
def isin(o, h, off):
    """o noktasindan h eksen noktasina: govdeye carptigi yerin off kadar disi"""
    d = (h-o).normalized(); q = BVH.ray_cast(B(o), B(d))[0]; p = V((q.x, q.z, -q.y)) if q else h-d*.1; return p-d*off
def levha(f, nu, nv, kem, kenar=(1, 1, 1, 1), kal=.02, kr=.011, mat='Zirh'):
    """f(u, v) -> (dis nokta, eksen noktasi, bosluk); u ve v 0..1. Kenarlari ice kivrik levha ve pervaz cubugu"""
    g = []
    for j in range(nv+1): g.append([isin(*f(i/nu, j/nv)) for i in range(nu+1)])
    m = Mesh(); N = nu+1; m.v = [p for row in g for p in row]
    for j in range(nv):
        for i in range(nu): m.f.append((j*N+i, j*N+i+1, (j+1)*N+i+1, (j+1)*N+i))
    E = [[(0, i) for i in range(N)], [(j, nu) for j in range(nv+1)], [(nv, i) for i in range(N)], [(j, 0) for j in range(nv+1)]]
    for e in E: # ice donen kenar: levha kalin gorunur
        b0 = len(m.v); e2 = [f(i/nu, j/nv) for j, i in e]; m.v += [g[j][i]+(h-o).normalized()*kal for (j, i), (o, h, _) in zip(e, e2)]
        for k in range(len(e)-1): (a, b), (c, d) = e[k], e[k+1]; m.f.append((a*N+b, c*N+d, b0+k+1, b0+k))
    # yon duzeltme icin yuzleri disa bakacak sekilde ek() icinde degil burada cevir
    ek(m, mat, kem)
    for e, on in zip(E, kenar):
        if on: ek(tup([g[j][i] for j, i in e], kr, 3 if len(e) > 6 else 4), 'ZirhK', kem)
    return g
ara = lambda T, x: next((lerp(a[1], b[1], (x-a[0])/(b[0]-a[0])) for a, b in zip(T, T[1:]) if x <= b[0]), T[-1][1])
# --- kademe 3: alinlik + gogusluk
GRUP = 3
YA = [(.045, 40), (.10, 46), (.175, 46), (.235, 60), (.31, 84), (.42, 82), (.52, 66), (.60, 44)] # goz cevresi acik, yanakta genis
def alin(u, v):
    s = lerp(.045, .60, v); h = ara(YA, s); a = 90+(u*2-1)*h; k = 1-abs(u*2-1); c = KP+KD*s-KU*(ks(s)[1]/2+ks(s)[3]); return kyuz(s, a, .3), c, .026+.014*max(0, k*2-1)
levha(alin, 8, 8, 'Bas')
def gogus(u, v):
    fi = (u*2-1)*1.92; y = lerp(1.60-.03*math.cos(fi*1.6), 1.17+.05*abs(math.sin(fi)), v); c = V((0, y, .60)); return c+V((math.sin(fi)*1.2, .05, math.cos(fi)*1.2)), c, .030+.040*v
levha(gogus, 12, 3, 'Plaka')
q0 = isin(V((0, 1.42, 2)), V((0, 1.42, .6)), .062); ek(kure(q0, .062, 1, 1, .42, 4, 9), 'ZirhK', 'Plaka')
q0 = kyuz(.185, 90, .036); ek(kure(q0, .040, 1, .75, .75, 3, 8), 'ZirhK', 'Bas')
# --- kademe 4: boyunluk (ust uste binen halkalar) + sagri zirhi
GRUP = 4
NN = spline([list(q) for q in BOY], 12)
def boyun(t0, t1, son):
    def f(u, v):
        x = lerp(t0, t1, v)*(len(NN)-1); i = min(len(NN)-2, int(x)); w = x-i; z, y, th, wd = [lerp(p, q, w) for p, q in zip(NN[i], NN[i+1])]; d = V((0, NN[i+1][1]-NN[i][1], NN[i+1][0]-NN[i][0])).normalized(); nr = V((0, d.z, -d.y)); c = V((0, y, z)); a = (u*2-1)*lerp(1.95, 2.2, x/len(NN)); o = c+nr*math.cos(a)*.7+V((math.sin(a)*.7, 0, 0)); return o, c, lerp(.052, .028, v)+(.018 if abs(u-.5) < .01 else 0)
    return f
H_ = 6
for i in range(H_): levha(boyun(.13+i*.83/H_, .13+(i+1.22)*.83/H_, 0), 8, 1, 'Plaka', (1, 0, 0, 0) if i else (1, 0, 0, 0), .016, .009)
def sagri(z0, z1, o0, o1):
    def f(u, v): z = lerp(z0, z1, v); _, y, w, h = gov(z); a = (u*2-1)*1.78; c = V((0, y-.02, z if z > -.8 else lerp(z, -.8, .35))); return c+V((math.sin(a)*1.1, math.cos(a)*1.1, (z-c.z)*3)), c, lerp(o0, o1, v)+.03*max(0, abs(a)-1.1)
    return f
levha(sagri(-.60, -.80, .050, .052), 12, 2, 'Plaka', (1, 1, 0, 1)); levha(sagri(-.765, -.955, .066, .062), 12, 2, 'Plaka', (1, 1, 1, 1))
# --- kademe 5: sorguc (tuy demeti)
GRUP = 5
c0 = kyuz(.055, 90, .03)
for dx, dz, l in ((0, 0, .34), (.035, .01, .29), (-.035, .01, .29)): ek(tutam(None, [c0+V((dx*.2, -.01, 0)), c0+V((dx, l*.45, -.01)), c0+V((dx*1.8, l*.85, -.07-dz)), c0+V((dx*2.2, l*.92, -.17-dz))], .042, .026, 5, .5), 'Tuy', 'Bas')
ek(kure(c0, .034, 1, .7, 1, 3, 7), 'ZirhK', 'Bas')

# ================= RENK, KEMIK, AGIRLIK =================
BONE = {'Govde': ((0, 1.40, 0), None), 'Boyun': ((0, 1.66, .74), 'Govde'), 'Bas': ((0, 2.35, 1.16), 'Boyun'), 'Kuyruk': ((0, 1.60, -1.0), 'Govde')}
for q, s in ((1, 'S'), (-1, 'G')):
    BONE['On'+s] = ((q*LX, 1.12, .64), 'Govde'); BONE['OnBilek'+s] = ((q*LX, .54, .66), 'On'+s); BONE['Ar'+s] = ((q*HX, 1.16, -.66), 'Govde'); BONE['ArBilek'+s] = ((q*HX, .64, -.86), 'Ar'+s)
arm = bpy.data.armatures.new('AtKemik'); ao = bpy.data.objects.new('AtKemik', arm); bpy.context.scene.collection.objects.link(ao); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = ao; ao.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
for n, (p, par) in BONE.items(): e = arm.edit_bones.new(n); e.head = B(p); e.tail = B(p)+V((0, 0, .12)); e.parent = arm.edit_bones[par] if par else None
bpy.ops.object.mode_set(mode='OBJECT')
def agirlik(p, kem):
    x, y, z = p
    if kem == 'Dizgin': k = sm(.45, .95, z); h = sm(1.1, 1.45, z); return {'Govde': 1-k, 'Boyun': k*(1-h), 'Bas': k*h}
    if kem == 'Kuyruk': k = sm(1.62, 1.45, y); return {'Govde': 1-k, 'Kuyruk': k}
    if kem == 'Boyun': k = sm(1.62, 1.95, y); return {'Govde': 1-k, 'Boyun': k}
    if kem and kem != 'Plaka': return {kem: 1}
    s = 'S' if x > 0 else 'G'; w = {}
    if kem: pass
    elif z > .05 and y < 1.5: # on bacak
        k = sm(1.30, .98, y)*sm(.02, .12, abs(x))*sm(.30, .52, z); d = sm(.60, .48, y); w = {'On'+s: k*(1-d), 'OnBilek'+s: k*d}
    elif z < -.05 and y < 1.6:
        k = sm(1.45, 1.02, y)*sm(.02, .13, abs(x))*sm(-.30, -.55, z); d = sm(.71, .58, y); w = {'Ar'+s: k*(1-d), 'ArBilek'+s: k*d}
    f = (z-.62)*.62+(y-1.55)*.78; n = sm(.02, .34, f) if z > .4 else 0 # boyuna gecis (omuzdan enseye)
    h = sm(-.05, .06, (z-1.15)*.97+(y-2.06)*.25)*sm(1.93, 2.05, y)
    r = 1-sum(w.values()); w['Govde'] = r*(1-n); w['Boyun'] = r*n*(1-h); w['Bas'] = r*n*h; return w
def golge(p, n, mat):
    """parca renginin carpani: ayaklar ve burun koyu, karin alti golgeli, sagri ve boyun ustu acik"""
    x, y, z = p
    if mat in ('Yele', 'Percem', 'Kuyruk'): return .85+.3*random.random()
    if mat != 'Post': return 1.
    k = 1+.10*sm(1.55, 1.85, y); k *= lerp(1, .72, sm(1.18, .98, y)*sm(.62, .3, abs(z+.02))); k *= lerp(.34, 1, sm(.42, .92, y)); k *= lerp(1, .40, sm(.50, .64, (V(p)-KP).dot(KD)) if z > 1.3 else 0); k *= lerp(1, .78, sm(-.2, -.95, n.z)); return k
for o, mat, kem in OB:
    me = o.data; me.shade_smooth()
    if mat in ('Toynak', 'Deri', 'Gogus', 'Bez2', 'Demir', 'Zirh', 'ZirhK'): me.set_sharp_from_angle(angle=math.radians(48))
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ca; r0 = golge((0, 0, 0), V((0, 0, 1)), 'Yele') if mat in ('Yele', 'Percem', 'Kuyruk') else None
    for v in me.vertices:
        p = (v.co.x, v.co.z, -v.co.y); g = r0 if r0 else golge(p, v.normal, mat); ca.data[v.index].color = (g, g, g, 1); W = {a: b for a, b in agirlik(p, kem).items() if b > .004}; T = sum(W.values())
        for a, b in W.items(): (o.vertex_groups.get(a) or o.vertex_groups.new(name=a)).add([v.index], b/T, 'REPLACE')
ao.name = 'AtKok'; HEP = []; GR = {k: [o for o, *_ in OB if o.get('grup', 0) == k] for k in (0, 3, 4, 5)}
for g_, ad in ((0, 'At'), (3, 'At_Zirh3'), (4, 'At_Zirh4'), (5, 'At_Zirh5')):
    S_ = GR[g_]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in S_]; X = G if g_ == 0 else S_[0]; bpy.context.view_layer.objects.active = X; bpy.ops.object.join(); X.name = X.data.name = ad
    md = X.modifiers.new('k', 'ARMATURE'); md.object = ao; X.parent = ao; T = {}
    for p in X.data.polygons: n_ = X.data.materials[p.material_index].name; T[n_] = T.get(n_, 0)+len(p.vertices)-2
    U = X.copy(); U.data = X.data.copy(); U.name = U.data.name = ad+'_Uzak'; bpy.context.scene.collection.objects.link(U); m = U.modifiers.new('d', 'DECIMATE'); m.ratio = .27 if g_ == 0 else .36
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = U; U.select_set(True); bpy.ops.object.modifier_move_to_index(modifier='d', index=0); bpy.ops.object.modifier_apply(modifier='d'); U.hide_render = True; HEP += [X, U]
    print('##', ad, sum(T.values()), 'uzak', sum(len(p.vertices)-2 for p in U.data.polygons), T)
bpy.ops.object.select_all(action='DESELECT'); ao.select_set(True); [o.select_set(True) for o in HEP]
bpy.ops.export_scene.gltf(filepath=f'{OUT}/At.glb', export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_animations=False, export_skins=True, export_vertex_color='ACTIVE', export_all_influences=False)
print('## KB', os.path.getsize(f'{OUT}/At.glb')//1024)
if 'resim' in A:
    for m in MT.values(): # onizleme: kose rengi carpani
        nt = m.node_tree; b = nt.nodes['Principled BSDF']; c = b.inputs['Base Color'].default_value[:]; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'; x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[6].default_value = c; nt.links.new(a.outputs[0], x.inputs[7]); nt.links.new(x.outputs[2], b.inputs['Base Color'])
    stage(); shot(f'{OUT}/at_yan.png', (0, 1.2, .15), (1, .06, .05), 6.2, 50, (1100, 850)); shot(f'{OUT}/at_on.png', (0, 1.25, .2), (.75, .25, 1), 6.2, 50, (1100, 850)); shot(f'{OUT}/at_arka.png', (0, 1.25, 0), (-.8, .35, -1), 6.2, 50, (1100, 850)); shot(f'{OUT}/at_bas.png', (0, 2.12, 1.2), (.8, .14, .9), 2.6, 50, (1100, 850)); shot(f'{OUT}/at_basyan.png', (0, 2.12, 1.2), (1, .03, .02), 2.6, 50, (1100, 850))
    for o in HEP: o.hide_render = o.name.endswith('_Uzak') or 'Zirh' in o.name
    shot(f'{OUT}/at_capraz.png', (0, 1.25, .2), (-.75, .2, 1), 6.2, 50, (1100, 850))
    for o in HEP: o.hide_render = o.name.endswith('_Uzak')
    MT['Yele'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0; MT['Percem'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0; MT['Gogus'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0
    for n_, d_, h_, u_ in (('z_yan', (1, .06, .05), (0, 1.25, .15), 6.2), ('z_on', (.75, .25, 1), (0, 1.3, .2), 6.2), ('z_arka', (-.8, .35, -1), (0, 1.3, 0), 6.2), ('z_bas', (.8, .14, .9), (0, 2.05, 1.1), 3)): shot(f'{OUT}/{n_}.png', h_, d_, u_, 50, (1100, 850))
