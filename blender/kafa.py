# SANCAK - KAFA: orta yuzeyli (mid-poly) 9 kafa, dokusuz, kose renkli (temel ag: Blender Studio Human Base Meshes "Head - Planar", CC0)
# blender -b --factory-startup -P blender/kafa.py -- <paket.blend> <cikti.glb>    (z yukari, yuz -y; oyun dosyasini kisi.py uretir ve buradaki kur() islevini kullanir)
import bpy, bmesh, sys, math, random
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
F, D = sys.argv[-2:]; TAU = math.tau
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
COL = bpy.context.scene.collection; lerp = lambda a, b, t: a+(b-a)*t; ga = lambda x, s: np.exp(-(x/s)**2)
def sm(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def egri(L, x):
    if x <= L[0][0]: return L[0][1]
    for a, b in zip(L, L[1:]):
        if x <= b[0]: return lerp(a[1], b[1], (x-a[0])/(b[0]-a[0]))
    return L[-1][1]
KISI = [dict(ad='Koylu', ten=(.86, .62, .45), sac=(.36, .215, .125), kz=.0012, cene=.07, bgen=.20, kas=.0040, sacb='dagin', sakal='kisa'),
        dict(ad='Genc', ten=(.94, .72, .55), sac=(.58, .38, .19), cene=.02, cik=.002, kk=.0054, kas=.0022, burun=-.002, bgen=.06, boy=-.004, kz=.0032, sacb='kisa', sakal=None),
        dict(ad='Ihtiyar', ten=(.84, .60, .46), sac=(.62, .60, .57), cene=-.03, kas=.0050, kk=.0066, elm=.0035, burun=.0070, bgen=.30, yanak=-.0060, boy=.004, sacb='kel', sakal='uzun', yas=1),
        dict(ad='Savasci', ten=(.70, .46, .30), sac=(.185, .150, .130), cene=.12, kas=.0055, kk=.0068, elm=.0040, bgen=.24, kemer=.0040, yanak=-.0035, cik=.005, sacb='geri', sakal='biyik', yara=1),
        dict(ad='Sovalye', ten=(.89, .66, .50), sac=(.50, .26, .12), kz=.0022, cene=.0, kas=.0032, elm=.0030, burun=.0045, kemer=.0030, yanak=-.0035, boy=.006, sacb='uzun', sakal='orta'),
        # yuz sekilleri; en: yukseklige gore genislik carpani
        dict(ad='Oval', ten=(.90, .68, .51), sac=(.36, .215, .125), en=[(-.090, 1.10), (-.070, 1.02), (-.045, .985), (-.015, 1.), (.02, 1.), (.10, .98)], boy=.002, kas=.0016, kz=.0040, burun=-.0005, bgen=.04, sacb='dagin', sakal=None),
        dict(ad='Yuvarlak', ten=(.95, .73, .57), sac=(.50, .26, .12), en=[(-.090, 1.12), (-.070, 1.19), (-.045, 1.20), (-.015, 1.15), (.02, 1.06), (.05, 1.03), (.10, 1.)], boy=-.011, yanak=.0050, kas=.0010, kz=.0050, burun=-.0015, bgen=.10, sacb='kel', sakal='kisa'),
        dict(ad='Kare', ten=(.80, .56, .39), sac=(.185, .150, .130), en=[(-.090, 1.38), (-.070, 1.31), (-.045, 1.22), (-.015, 1.09), (.02, 1.03), (.10, 1.03)], boy=-.003, cik=.003, kas=.0034, kk=.0067, kz=.0030, bgen=.20, sacb='kisa', sakal='biyik'),
        dict(ad='Uzun', ten=(.87, .64, .49), sac=(.58, .38, .19), en=[(-.090, 1.02), (-.070, .97), (-.045, .95), (-.015, .95), (.02, .965), (.10, .95)], boy=.018, aln=.012, kx=.955, kas=.0022, kz=.0040, burun=.0025, kemer=.0015, sacb='geri', sakal='orta')]
if 'sade' in sys.argv: KISI = [dict(k, sacb='kisa', sakal=None, sac=(.36, .215, .125)) for k in KISI[5:]] # yuz sekli karsilastirmasi
KARISIK = [(0, 3, 1, 0), (1, 0, 0, 2), (2, 1, 3, 3), (3, 4, 2, 4), (4, 2, 0, 1), (0, 1, 3, 4), (1, 4, None, 3), (2, 3, 1, 1), (3, 0, 0, 0), (4, 0, 2, 2)] # yuz, sac, sakal, renk
if 'karisik' in sys.argv: # ayni parcalardan yeni kisiler
    SC = ['dagin', 'kisa', 'kel', 'geri', 'uzun']; SK = ['kisa', 'orta', 'uzun', 'biyik']; RN = [(.36, .215, .125), (.58, .38, .19), (.62, .60, .57), (.185, .150, .130), (.50, .26, .12)]
    KISI = [dict(KISI[y], sacb=SC[s], sakal=None if k is None else SK[k], sac=RN[r]) for y, s, k, r in KARISIK]
# ---------------------------------------------------------------- temel ag: 318 kose; konumlar puruzsuzlestirilmis ayrintili halden
with bpy.data.libraries.load(F) as (a, b): b.objects = ['Head - Planar']
o0 = b.objects[0]; COL.objects.link(o0); o0.location = (0, 0, 0)
def al(lv): m = o0.modifiers[0]; m.levels = m.render_levels = lv; d = bpy.context.evaluated_depsgraph_get(); d.update(); return bpy.data.meshes.new_from_object(o0.evaluated_get(d), depsgraph=d)
def duz(P, e, w, n):
    c = np.maximum(np.bincount(e.ravel(), minlength=len(P)), 1)[:, None]; w = w[:, None]*.5
    for _ in range(n): S = np.stack([np.bincount(e[:, 0], P[e[:, 1], k], len(P))+np.bincount(e[:, 1], P[e[:, 0], k], len(P)) for k in range(3)], 1); P = P+(S/c-P)*w
    return P
m0 = al(0); E0 = [tuple(e.vertices) for e in m0.edges]; N0 = len(m0.vertices); m3 = al(3); P3 = np.array([v.co for v in m3.vertices]); E3 = np.array([e.vertices for e in m3.edges]); F3 = [tuple(p.vertices) for p in m3.polygons]; F0 = [tuple(p.vertices) for p in al(0).polygons]; bpy.data.objects.remove(o0)
KUL = lambda P: sm(.066, .071, np.abs(P[:, 0]))*sm(.008, .016, P[:, 1])*sm(.066, .060, P[:, 1])*sm(-.032, -.024, P[:, 2])*sm(.042, .036, P[:, 2])
x, y, z = P3.T; a = np.abs(x); on = sm(.02, -.01, y); yz = np.clip(1.6*ga(a-.034, .022)*ga(z-.021, .016)*on+1.4*ga(a, .032)*ga(z+.045, .012)*on+ga(a, .020)*sm(-.03, -.022, z)*sm(.03, .01, z)*on+1.5*KUL(P3), 0, 1)
P3 = duz(P3, E3, 1-yz*.97, 14); KS3 = duz(P3, E3, KUL(P3), 160) # KS3: kulaksiz
def bicim(P, K): # yuz hatlari kisiye gore
    g = lambda k: K.get(k, 0); P = P.copy(); x, y, z = P.T.copy(); a = np.abs(x); s = np.sign(x); on = sm(.03, -.03, y)
    P[:, 0] *= 1+g('cene')*sm(.005, -.06, z)*sm(.09, .02, y); P[:, 1] -= g('cik')*on*ga(z+.080, .018)*ga(x, .03)
    P[:, 0] += s*g('elm')*on*ga(a-.058, .020)*ga(z-.004, .016); P[:, 1] -= .6*g('elm')*on*ga(a-.050, .018)*ga(z-.002, .014)
    P[:, 0] += s*g('yanak')*on*ga(a-.052, .018)*ga(z+.036, .018); P[:, 1] -= g('yanak')*on*ga(a-.040, .016)*ga(z+.034, .018)
    k = on*sm(.062, .048, a)*ga(z-.041, .0095)*(1-.85*ga(x, .014)); P[:, 1] -= .0030*on*ga(x, .012)*ga(z-.027, .011)-(0 if K.get('en') else .0016)*on*ga(x, .013)*ga(z-.046, .009); P[:, 1] -= (g('kas')+.0015)*k; P[:, 2] -= (.002+.8*g('kas'))*k*sm(.050, .012, a)
    b = ga(x, .013)*sm(-.026, -.014, z)*sm(.040, .020, z)*on; P[:, 1] -= g('burun')*b*sm(.030, -.010, z)+g('kemer')*ga(x, .009)*ga(z-.008, .010)*on
    P[:, 0] += x*(.16+g('bgen'))*ga(z+.014, .013)*ga(x, .022)*sm(-.040, -.055, y); P[:, 2] -= .5*g('burun')*ga(z+.016, .010)*ga(x, .016)*sm(-.045, -.06, y)
    if K.get('en'): L = K['en']; P[:, 0] *= 1+(np.interp(z, [q[0] for q in L], [q[1] for q in L])-1)*sm(.085, .035, y)
    P[:, 2] += g('aln')*sm(.045, .115, z)
    P[:, 2] -= g('boy')*uza(K, z)*sm(.07, .0, y); return P
uza = lambda K, z: .5*sm(.010, -.028, z)+.5*sm(-.056, -.084, z) if K.get('en') else sm(.01, -.07, z) # yuz uzarken agiz gerilmesin
kay = lambda K, z: K.get('boy', 0)*float(uza(K, z)) # yuz boyuyla birlikte asagi kayma
def ince(P): # cene ve yanak cevresinde yalniz koseli duran kenarlari ikiye bol (yeni kose puruzsuz yuzeyden gelir)
    KI = list(range(N0)); B = {}
    for i, (a, b) in enumerate(E0):
        o = N0+i*7+3; m = P3[o] # 3. duzeyde her kenarin ortadaki kosesi
        if m[2] < -.020 and m[1] < .050 and not (abs(m[0]) < .026 and m[2] > -.062) and np.linalg.norm(P[o]-(P[a]+P[b])/2) > .0011: B[frozenset((a, b))] = len(KI); KI.append(o)
    G = []
    for q in F0:
        n = len(q); h = [B.get(frozenset((q[i], q[(i+1) % n]))) for i in range(n)]; k = [i for i in range(n) if h[i] is not None]
        if n == 4 and len(k) == 2 and k[1]-k[0] == 2: i, j = k; G += [(h[i], q[i+1], q[j], h[j]), (h[j], q[(j+1) % 4], q[i], h[i])]
        else: G.append(tuple(t for i in range(n) for t in ((q[i],) if h[i] is None else (q[i], h[i]))))
    return KI, G
# ---------------------------------------------------------------- ag yardimcilari: her parca (kose, yuz, malzeme, renk carpani)
MK = V((0, .035, .035)); TEPE = V((0, .060, .1365)); rn = random.uniform
class Ag:
    def __init__(s): s.v = []; s.f = []; s.m = []; s.c = []; s.p = []; s.ad = 'yuz' # ad: su an eklenen parca
    def ek(s, v, f, m, c=1.):
        b = len(s.v); s.v += [V(p) for p in v]
        for i, q in enumerate(f): s.f.append(tuple(b+j for j in q)); s.m.append(m if isinstance(m, str) else m[i]); k = c[i] if isinstance(c, list) else c; s.c.append(k if isinstance(k, tuple) else (k, k, k)); s.p.append(s.ad)
def kama(A, P, N, en, kal, c=1., dip=.55): # sac/sakal parcasi: sirti cikintili, ucu sivri takoz
    n = len(P); v = []; f = []
    for i in range(n-1):
        t = i/(n-1); d = (P[i+1]-P[max(0, i-1)]).normalized(); y = d.cross(N[i]).normalized(); m = y.cross(d); w = en*(dip+(1-dip)*math.sin(min(1, t*1.9)*math.pi/2))*(1-t**2.4); k = kal*(1-t**2.2)*(.6+.4*min(1, t*2.5)); v += [P[i]-y*w, P[i]+m*k, P[i]+y*w, P[i]-m*k*.6]
    v.append(P[-1]); u = len(v)-1
    for i in range(n-2):
        for j in range(4): f.append((i*4+j, (i+1)*4+j, (i+1)*4+(j+1) % 4, i*4+(j+1) % 4))
    f += [((n-2)*4+j, u, (n-2)*4+(j+1) % 4) for j in range(4)]+[(0, 1, 2, 3)]; A.ek(v, f, 'Sac', c)
def yol(T, kok, akis, boy, h0, h1, n=5, yer=0.):
    q, m, _, _ = T.find_nearest(kok); p = q+m*h0; P = [p]; N = [m]; ds = boy/((n-1)*4); d = None
    for i in range(1, (n-1)*4+1):
        t = i/((n-1)*4); w = V(akis(p, m)).normalized(); w = (w*(1-yer*t)+V((0, 0, -yer*t))).normalized(); d = w if d is None else (d*.6+w*.4).normalized(); p = p+d*ds; q, m2, _, _ = T.find_nearest(p); u = (p-q).dot(m2); h = lerp(h0, h1, min(1, t*1.6))
        if u < h: p = p+m2*(h-u)
        elif yer < .5 or p.z > .05: p = p-m2*(u-h)*.95
        m = m2
        if i % 4 == 0: P.append(p); N.append(m)
    return P, N
def kabuk(A, T, alt, na, nr, off, sirt, zig, a0=-180, a1=180, ust=None, dus=1., ic=.006, dar=1., ay=0., c=1., aln=0.): # taranmis sac kabugu: sutunlar bir disarida bir iceride, alt kenar sivri uclu
    tam = a1-a0 > 359; ns = na if tam else na+1; G = []
    for i in range(ns):
        az = lerp(a0, a1, i/na); ab = abs((az+180) % 360-180); tk = i % 2; zb = egri(alt, ab)+aln*float(sm(70, 35, ab))-zig*(tk*2-1)*(.7+.6*rn(0, 1)); Q = []
        z0 = None if ust is None else egri(ust, ab)
        for j in range(61): # yogun kesit: tepeden asagi
            th = math.radians(lerp(0, 160, j/60)); s = math.radians(az); d = V((math.sin(th)*math.sin(s), -math.sin(th)*math.cos(s), math.cos(th))); q = T.ray_cast(MK+d*.4, -d)[0]
            if q is None: continue
            if Q and dus and q.z < .045: # yanaktan/enseden iceri girmesin: asagi dusen sac
                r = math.hypot(q.x-MK.x, q.y-MK.y); R0 = math.hypot(Q[-1].x-MK.x, Q[-1].y-MK.y)*lerp(1, dus, .15)
                if r < R0: q = V((MK.x+math.sin(s)*R0, MK.y-math.cos(s)*R0, min(q.z, Q[-1].z-.004)))
            if z0 is not None and q.z > z0: continue
            if q.z < zb:
                if Q: k = (Q[-1].z-zb)/max(1e-5, Q[-1].z-q.z); Q.append(Q[-1].lerp(q, min(1, k)))
                break
            Q.append(q)
        while Q and Q[-1].z > zb+.004 and dus: Q.append(V((Q[-1].x, Q[-1].y, Q[-1].z-.006)))
        L = [0]
        for p, q in zip(Q, Q[1:]): L.append(L[-1]+(q-p).length)
        R = []
        for j in range(nr+1):
            u = L[-1]*(j/nr if z0 is not None else lerp(.10, 1, j/nr)); k = max(i for i in range(len(L)) if L[i] <= u+1e-9); k = min(k, len(Q)-2); p = Q[k].lerp(Q[k+1], (u-L[k])/max(1e-6, L[k+1]-L[k])); t = j/nr
            m = (p-MK); m.z *= float(sm(-.0, .06, p.z)); m.normalize(); h = off*float(sm(-.7, .30, t))*(1 if j < nr else .75)+sirt*(tk*2-1)*float(sm(0, .35, t)); h -= ay*float(ga(p.x, .012))*float(sm(.06, .10, p.z)); q = p+m*h
            k = lerp(1, dar, float(sm(.45, 1, t))); q = V((MK.x+(q.x-MK.x)*k, MK.y+(q.y-MK.y)*k, q.z)) # uca dogru daralma
            R.append(q)
        G.append(R)
    v = [p for R in G for p in R]; w = nr+1; f = [(i*w+j, i*w+j+1, ((i+1) % ns)*w+j+1, ((i+1) % ns)*w+j) for i in range(na) for j in range(nr)]; fc = [c*(1.10 if i % 2 else .88) for i in range(na) for j in range(nr)]
    if ust is None: v.append(sum((R[0] for R in G), V())/ns+V((0, 0, off*.30))); f += [(i*w, ((i+1) % ns)*w, len(v)-1) for i in range(na)]; fc += [c]*na
    b = len(v); v += [R[-1]+(V((MK.x, MK.y, R[-1].z))-R[-1]).normalized()*(ic+off)+V((0, 0, .008)) for R in G]; f += [(i*w+nr, b+i, b+(i+1) % ns, ((i+1) % ns)*w+nr) for i in range(na)]; fc += [.7*c]*na # alt kenar kalinligi
    if not tam:
        for i, s in ((0, 1), (na, -1)): # yan kenari kapat
            b = len(v); v += [p+(MK-p).normalized()*(off+.004) for p in G[i]]; f += [(i*w+j, b+j, b+j+1, i*w+j+1)[::s] for j in range(nr)]; fc += [.8*c]*nr
    if ust is not None: b = len(v); v += [R[0]-(R[0]-MK).normalized()*(off+.004) for R in G]; f += [(i*w, ((i+1) % ns)*w, b+(i+1) % ns, b+i) for i in range(na)]; fc += [c]*na
    A.ek(v, f, 'Sac', fc)
SINIR = [(0, .094), (22, .096), (40, .090), (54, .070), (66, .040), (74, .010), (84, .012), (92, .036), (108, .038), (118, .008), (138, -.020), (180, -.028)]
def sakal(A, T, ust, uz, na, nr, off, sirt, zig, a=78, K={}): # yuz cizgisinden cene altina; uz: cenenin altina sarkma (aciya gore)
    C = V((0, .030, -.030)); G = []
    for i in range(na+1):
        az = lerp(-a, a, i/na); ab = abs(az); tk = i % 2; s = math.radians(az); h = V((math.sin(s), -math.cos(s), 0)); zt = egri(ust, ab); zb = egri([(0, -.090), (30, -.082), (50, -.062), (70, -.030), (80, -.014)], ab); zt -= kay(K, zt); zb -= kay(K, zb); R = []
        for j in range(nr+1):
            t = j/nr; zz = lerp(zt, zb, min(1, t*1.25)); q = T.ray_cast(V((C.x, C.y, zz))+h*.3, -h)[0] or R[-1]; k = float(sm(-.05, .45, t))
            p = q+h*(off*k*lerp(.45, 1, float(sm(80, 40, ab)))+sirt*(tk*2-1)*k-.0012*(j == 0)); asag = egri(uz, ab)+zig*(tk*2-1)
            if t > .8: p = V((p.x*(1-.35*(t-.8)*5*min(1, asag/.05)), p.y+.004, zb-max(.002, asag)*(t-.8)*5))
            R.append(p)
        G.append(R)
    w = nr+1; v = [p for R in G for p in R]; f = [(i*w+j, i*w+j+1, (i+1)*w+j+1, (i+1)*w+j) for i in range(na) for j in range(nr)]; fc = [1.10 if i % 2 else .88 for i in range(na) for j in range(nr)]
    b = len(v); v += [V((R[-1].x*.75, R[-1].y+.022, R[-1].z+.012+.3*max(0, -R[-1].z-.10))) for R in G]; f += [(i*w+nr, b+i, b+i+1, (i+1)*w+nr) for i in range(na)]; fc += [.65]*na; A.ek(v, f, 'Sac', fc)
def biyik(A, T, uz, en, kal, K):
    for s in (-1, 1):
        N = [(.0005, -.0290), (.010, -.0315), (.021, -.0385), (.0285, -.0500), (.0305, -.0500-uz)]; P = []; M = []
        for i, (x, z) in enumerate(N): q = T.ray_cast(V((s*x, -.3, max(-.082, z)-kay(K, z))), V((0, 1, 0)))[0]; P.append(V((s*x, q.y-.0030, z-kay(K, z)))); M.append(V((s*x*8, -1, .1)).normalized())
        kama(A, P, M, en, kal, 1.12, .75)
# ---------------------------------------------------------------- kisi kur
def kur(no, K):
    random.seed(11+no); A = Ag(); Pb = bicim(P3, K); Pk = bicim(KS3, K); T3 = BVHTree.FromPolygons([V(p) for p in Pb], F3); TK = BVHTree.FromPolygons([V(p) for p in Pk], F3); S = K['sacb']; dz = K.get('boy', 0)
    KI, FI = ince(Pb); v = (Pk if S in ('dagin', 'uzun') else Pb)[KI]; v = [V((p[0]*(1-.10*float(KUL(q[None])[0])*(S in ('dagin', 'uzun'))), p[1], p[2])) for p, q in zip(v, P3[KI])]; LT = BVHTree.FromPolygons(v, FI); LS = BVHTree.FromPolygons(v[:N0], F0); c = [] # LS: sakal bolunmemis agdan olculur
    for q in FI: # yuz boyasi: dudak, yanak, sakal golgesi
        m = sum((V(P3[KI[i]]) for i in q), V())/len(q); x = abs(m.x); k = [1., 1., 1.]
        if x < .0205 and m.y < -.045 and -.0545 < m.z < -.0375 and not (x > .010 and m.z < -.0490): k = ([.80, .56, .56] if m.z > -.0455 else [.88, .62, .61]) if K.get('fem') else [.89, .745, .71] if m.z > -.0455 else [.84, .70, .665]
        elif K.get('sakal') is None and m.z < -.03 and m.y < .02: k = [.96, .94, .93]
        c.append(tuple(k))
    A.ek(v, FI, 'Ten', c)
    n = 10; R = [(-.010, .052, .049, .050), (-.060, .057, .050, .050), (-.105, .064, .052, .051), (-.128, .068, .062, .056), (-.146, .070, .080, .062)] # boyun
    A.ek([(rx*math.sin(i*TAU/n), cy-ry*math.cos(i*TAU/n), z) for z, cy, rx, ry in R for i in range(n)], [(j*n+i, (j+1)*n+i, (j+1)*n+(i+1) % n, j*n+(i+1) % n) for j in range(len(R)-1) for i in range(n)]+[tuple(range((len(R)-1)*n, len(R)*n))[::-1]], 'Ten', .97)
    yb = lambda T, x, z: T.ray_cast(V((x, -.3, z)), V((0, 1, 0)))[0].y
    for s in (-1, 1): # goz: ak, bebek, isik, ust kapak
        EX, EZ = .0330, .0205; O = [(-.0155, -.0020), (-.0085, .0040), (.0, .0058), (.0085, .0046), (.0150, .0006), (.0085, -.0042), (.0, -.0056), (-.0085, -.0044)]
        g = lambda dx, dz_, o: V((s*(EX+dx), min(yb(LT, s*(EX+dx), EZ+dz_), -.0405+18*dx*dx)-o-(.0011 if K.get('en') else 0), EZ+dz_)); say = lambda L, r: L if s > 0 else [q[::-1] for q in L]
        A.ek([g(*p, .0002) for p in O]+[g(0, 0, .0022)], say([(i, (i+1) % 8, 8) for i in range(8)], 0), 'Ak')
        ir = [(.0054*math.cos(i*TAU/8+.39), .0054*math.sin(i*TAU/8+.39)-.0002) for i in range(8)]; A.ek([g(a, min(b, .0040), .0030) for a, b in ir], say([tuple(range(8))[::-1]], 0) if 0 else say([tuple(range(8))], 0), 'Goz')
        A.ek([g(a-.0014*s, b+.0018, .0036) for a, b in ((-.0011, -.0011), (.0011, -.0011), (.0011, .0011), (-.0011, .0011))], say([(0, 1, 2, 3)], 0), 'Isik')
        U = O[:5]; sark = .0010+.30*K['kas']; kv = [g(a, b-sark*(1 if 0 < i < 4 else .3), .0036 if 0 < i < 4 else .0008) for i, (a, b) in enumerate(U)]+[g(a*.98, b+.0058, .0004) for a, b in U]; A.ek(kv, say([(i, i+1, i+6, i+5) for i in range(4)], 0), 'Ten', .60 if K.get('fem') else .84)
        KB = [(.0110, .0358-.9*K['kas']+K.get('kz', 0)*.8), (.0250, .0412-.8*K['kas']+K.get('kz', 0)*.6), (.0400, .0444-.7*K['kas']), (.0540, .0392-.5*K['kas'])]; KB = [(x*K.get('kx', 1), z) for x, z in KB] # kas
        P_ = [V((s*x, yb(LT, s*x, z)-.0022, z)) for x in [t*K.get('kx', 1) for t in (.0110, .0180, .0260, .0350, .0440, .0540)] for z in [egri(KB, x)]]; u = P_[1]+(P_[1]-P_[2])*.85; P_[0] = V((u.x, u.y*.7+P_[0].y*.3, u.z)); kama(A, P_, [V((p.x*9, -1, .25)).normalized() for p in P_], K.get('kk', .0060), .0040, .9, .92)
    if K.get('yara'):
        Z = [.066, .061, .056, .051, .046, .010, .004, -.002, -.008, -.014]; X = [-.0415-.13*(z_-.050) for z_ in Z]
        for i in (0, 1, 2, 3, 5, 6, 7, 8): A.ek([V((X[j]+w, yb(LT, X[j]+w, Z[j])-.0009, Z[j])) for j in (i, i+1) for w in (-.0014*(j not in (0, 9)), .0014*(j not in (0, 9)))], [(0, 2, 3, 1)], 'Ten', (1.10, .72, .64))
    # --- sac
    A.ad = 'sac'
    if S == 'dagin':
        kabuk(A, TK, [(0, .080), (30, .078), (48, .050), (60, .010), (75, -.020), (100, -.036), (130, -.060), (180, -.066)], 24, 4, .0125, .0058, .0105, dar=.87)
        for a, b, l in ((-34, .118, .070), (-17, .121, .066), (-2, .122, .074), (14, .121, .062), (30, .118, .072), (-52, .100, .085), (50, .100, .085)): s = math.radians(a+rn(-3, 3)); q = V((math.sin(s)*.045, .02-math.cos(s)*.055, b)); P_, N_ = yol(TK, q, lambda p, m, s=s: (math.sin(s)*.5+.32, -math.cos(s)*.45, -.75), l, .0080, .0160, 5); kama(A, P_, N_, .0125, .0078, rn(.95, 1.15))
        for a, b, l in ((-88, .080, .105), (-70, .082, .095), (74, .084, .098), (92, .078, .104), (122, .078, .125), (-122, .080, .122), (150, .075, .135), (-150, .078, .132), (180, .082, .138)): s = math.radians(a+rn(-5, 5)); P_, N_ = yol(TK, V((math.sin(s)*.09, .035-math.cos(s)*.10, b)), lambda p, m: (rn(-.25, .25), rn(-.1, .3), -1), l, .0040, .0165, 6, .35); kama(A, P_, N_, .0165, .0110, rn(.95, 1.12))
        for a in (20, 95, 165, 235, 310): s = math.radians(a); P_, N_ = yol(TK, TEPE+V((math.sin(s)*.012, -math.cos(s)*.012, 0)), lambda p, m, s=s: (math.sin(s+.5), -math.cos(s+.5), -.4), .070, .0085, .0125, 5); kama(A, P_, N_, .0150, .0080, rn(1., 1.15))
    if S == 'kisa':
        kabuk(A, TK, [(a, b+.002) for a, b in SINIR], 24, 5, .0080, .0028, .0045, dus=0, aln=K.get('aln', 0))
        for i, a in enumerate((-40, -24, -8, 8, 24, 40)): s = math.radians(a); P_, N_ = yol(TK, V((math.sin(s)*.052, .030-math.cos(s)*.060, .118)), lambda p, m, s=s: (.85, -math.cos(s)*.55, -.10), .050, .0080, .0175, 5); kama(A, P_, N_, .0125, .0080, rn(.98, 1.14))
        for a in (30, 100, 170, 240, 310): s = math.radians(a); P_, N_ = yol(TK, TEPE+V((math.sin(s)*.010, -math.cos(s)*.010, 0)), lambda p, m, s=s: (math.sin(s+.6), -math.cos(s+.6), -.3), .058, .0050, .0085, 5); kama(A, P_, N_, .0130, .0062, rn(1., 1.12))
    if S == 'kel':
        U = [(0, .06), (70, .040), (84, .062), (110, .068), (180, .058)]
        kabuk(A, TK, [(a, min(b, .036 if 80 < a < 112 else 1)-(.014 if a > 112 else 0)) for a, b in SINIR], 18, 3, .0095, .0036, .0070, 72, 288, U, 0)
        for a in (118, 142, 166, 190, 216, 242): s = math.radians(a+rn(-4, 4)); P_, N_ = yol(TK, V((math.sin(s)*.09, .035-math.cos(s)*.10, .040)), lambda p, m: (rn(-.3, .3), .25, -1), .085, .0010, .0150, 5); kama(A, P_, N_, .0140, .0088, rn(.95, 1.1))
    if S == 'geri':
        kabuk(A, TK, SINIR, 26, 5, .0060, .0026, .0016, dus=0, aln=K.get('aln', 0)); C = V((0, .152, .092)); nn, mm = 8, 5
        v = [C+V((.021*math.sin(math.pi*j/mm)*math.cos(i*TAU/nn+j*.35), .021*math.cos(math.pi*j/mm)*.9, .021*math.sin(math.pi*j/mm)*math.sin(i*TAU/nn+j*.35))) for j in range(1, mm) for i in range(nn)]+[C+V((0, .021, 0)), C-V((0, .021, 0))]
        A.ek(v, [(j*nn+i, j*nn+(i+1) % nn, (j+1)*nn+(i+1) % nn, (j+1)*nn+i) for j in range(mm-2) for i in range(nn)]+[((i+1) % nn, i, len(v)-2) for i in range(nn)]+[((mm-2)*nn+i, (mm-2)*nn+(i+1) % nn, len(v)-1) for i in range(nn)], 'Sac', 1.08)
        rr = [(.0125, 0), (.0150, .004), (.0125, .008)]; e = V((0, .93, .36)).normalized(); e2 = V((0, -.36, .93)); C2 = V((0, .130, .084)); A.ek([C2+e*h+(V((1, 0, 0))*math.cos(i*TAU/8)+e2*math.sin(i*TAU/8))*r for r, h in rr for i in range(8)], [(j*8+i, j*8+(i+1) % 8, (j+1)*8+(i+1) % 8, (j+1)*8+i) for j in range(2) for i in range(8)], 'Bag')
    if S == 'orgu': # siki taranmis sac, omuzdan one dusen tek orgu
        kabuk(A, TK, SINIR, 26, 5, .0070, .0026, .0016, dus=0, aln=K.get('aln', 0)); P_ = [V(p) for p in ((.010, .128, -.010), (.030, .128, -.050), (.062, .098, -.092), (.086, .048, -.128), (.092, .000, -.165), (.090, -.030, -.210), (.086, -.044, -.255), (.082, -.048, -.300))]; Q = []; n = 6
        for i in range(len(P_)-1): Q += [P_[i], P_[i].lerp(P_[i+1], .5)]
        v = []; u = V((1, .35, 0)).normalized()
        for i, p in enumerate(Q): r = (.0195 if i % 2 else .0125)*(1-.35*i/len(Q)); d = (Q[min(i+1, len(Q)-1)]-Q[max(i-1, 0)]).normalized(); a = d.cross(u).normalized(); b = d.cross(a); v += [p+a*r*math.cos(k*TAU/n)+b*r*math.sin(k*TAU/n) for k in range(n)]
        v += [Q[-1]+V((0, 0, -.030)), Q[0]]; m = len(Q); A.ek(v, [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(m-1) for i in range(n)]+[((m-1)*n+i, (m-1)*n+(i+1) % n, m*n) for i in range(n)]+[((i+1) % n, i, m*n+1) for i in range(n)], 'Sac', 1.05)
    if S == 'uzun':
        kabuk(A, TK, [(0, .098), (24, .094), (42, .074), (52, .040), (60, -.060), (70, -.104), (110, -.116), (180, -.120)], 26, 6, .0140, .0060, .0090, dar=.90, ay=.0045)
        for s in (-1, 1):
            for x0, y0, l in ((.012, -.026, .190), (.014, .005, .200), (.014, .045, .205), (.014, .085, .205)): P_, N_ = yol(TK, V((s*x0, y0, .15)), lambda p, m, s=s: (s*1.0, .10, 0) if p.z > .085 else (s*.12, .12, -1), l*1.35, .0080, .0170, 9, .45); kama(A, P_, N_, .0175, .0090, rn(1., 1.14))
    # --- sakal
    A.ad = 'sakal'
    U = [(0, -.0575), (14, -.0575), (20, -.0480), (28, -.0420), (42, -.0290), (56, -.0100), (68, .008), (80, .014)]
    if K.get('sakal') == 'kisa': sakal(A, LS, U, [(0, .008), (40, .006), (80, .002)], 16, 4, .0085, .0016, .0036, K=K); biyik(A, LT, .006, .0062, .0052, K)
    if K.get('sakal') == 'orta': sakal(A, LS, U, [(0, .036), (22, .028), (45, .014), (80, .003)], 16, 5, .0100, .0020, .0055, K=K); biyik(A, LT, .010, .0062, .0054, K)
    if K.get('sakal') == 'uzun': sakal(A, LS, U, [(0, .098), (18, .080), (36, .045), (55, .018), (80, .004)], 16, 6, .0115, .0024, .0095, K=K); biyik(A, LT, .026, .0072, .0062, K)
    if K.get('sakal') == 'biyik':
        biyik(A, LT, .026, .0058, .0054, K)
        for x, l in ((-.0085, .026), (0, .034), (.0085, .026)): q = LT.ray_cast(V((x, -.3, -.0635-kay(K, -.0635))), V((0, 1, 0)))[0]; kama(A, [q+V((0, -.002, 0)), q+V((0, -.0065, -l*.35)), q+V((-x*.25, -.0060, -l*.7)), q+V((-x*.6, -.0015, -l))], [V((x*9, -1, 0)).normalized()]*4, .0072, .0055, rn(1., 1.12), .7)
    A.KI = KI; return A
# ---------------------------------------------------------------- mesh, normal, golge, renk, cikti
RENK = dict(Ak=(.90, .88, .84), Goz=(.050, .030, .020), Isik=(1, 1, 1), Bag=(.42, .10, .07)); O = []
if __name__ == '__main__':
    for no, K in enumerate(KISI):
        A = kur(no, K); me = bpy.data.meshes.new('Kafa%d' % (no+1)); me.from_pydata(A.v, [], A.f); ML = ['Ten', 'Sac', 'Ak', 'Goz', 'Isik', 'Bag']; ML = [m for m in ML if m in A.m]
        for m in ML:
            q = bpy.data.materials.new('M_%s_%d' % (m, no+1)); q.use_nodes = True; b = q.node_tree.nodes['Principled BSDF']; r = K['ten'] if m == 'Ten' else K['sac'] if m == 'Sac' else RENK[m]; lin = tuple(((c+.055)/1.055)**2.4 if c > .04045 else c/12.92 for c in r); b.inputs['Base Color'].default_value = (*lin, 1); b.inputs['Roughness'].default_value = .3 if m in ('Goz',) else .8; me.materials.append(q)
        me.polygons.foreach_set('material_index', [ML.index(m) for m in A.m]); bm = bmesh.new(); bm.from_mesh(me); CL = bm.faces.layers.float_vector.new('r')
        bm.faces.ensure_lookup_table()
        for f, c in zip(bm.faces, A.c): f[CL] = c
        sac = {i for i, m in enumerate(ML) if m in ('Sac', 'Bag')}; G = [f for f in bm.faces if f.material_index in sac]; bmesh.ops.recalc_face_normals(bm, faces=G); bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='SHORT_EDGE')
        for e in bm.edges: # yumusak yuzey, keskin kenar
            e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(4) < math.radians(24 if e.link_faces[0].material_index in sac else 38)
            if e.link_faces[0].material_index == 0 and len(e.link_faces) == 2: # kas ortasi, burun koku ve sirti yumusak gecer
                c = (e.verts[0].co+e.verts[1].co)/2
                if -.104-K.get('boy', 0) < c.z < -.030 and c.y < .060 and not (abs(c.x) < .020 and c.z > -.036) and not any(.60 < f[CL].y < .81 for f in e.link_faces): e.smooth = True # cene yumusak
                if abs(c.x) < .036 and -.006 < c.z < .100 and c.y < -.025: e.smooth = True
        for f in bm.faces: f.smooth = True
        T = BVHTree.FromBMesh(bm); L = bm.loops.layers.float_color.new('Color'); H = [V((math.sqrt(1-((i+.5)/40)**2)*math.cos(i*2.39996), math.sqrt(1-((i+.5)/40)**2)*math.sin(i*2.39996), (i+.5)/40)) for i in range(40)]; bm.normal_update(); on_ = {}
        for f in bm.faces: # kose golgesi: girinti koyu, cikinti acik
            for l in f.loops:
                n = f.normal; k = (l.vert.index, round(n.x, 1), round(n.y, 1), round(n.z, 1))
                if k not in on_:
                    q = V((0, 0, 1)).rotation_difference(n); p = l.vert.co*.9+f.calc_center_median()*.1+n*.0012; on_[k] = sum(1-(1-(h[3] or 0)/.05) if (h := T.ray_cast(p, q@d, .05))[0] else 1 for d in H)/len(H)
                g = lerp(.92 if ML[f.material_index] == 'Ten' and f[CL].y < .81 else .72 if ML[f.material_index] == 'Ten' else .50, 1.04, min(1, on_[k]*1.15)) if ML[f.material_index] in ('Ten', 'Sac', 'Bag') else 1; c = f[CL]; l[L] = (min(1, c.x*g), min(1, c.y*g*(.97+.03*g)), min(1, c.z*g*(.94+.06*g)), 1)
        bm.faces.layers.float_vector.remove(bm.faces.layers.float_vector['r']); bm.to_mesh(me); bm.free(); me.color_attributes.active_color_index = me.color_attributes.render_color_index = 0; o = bpy.data.objects.new('Kafa%d' % (no+1), me); COL.objects.link(o); O.append(o)
        ps = [p.material_index for p in me.polygons]; print('##', K['ad'], 'ucgen', len(ps), {m: ps.count(i) for i, m in enumerate(ML)})
        for m in me.materials: # onizleme icin kose rengi carpani
            t = m.node_tree; bs = t.nodes['Principled BSDF']; at = t.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Color'; mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[6].default_value = bs.inputs['Base Color'].default_value; t.links.new(at.outputs[0], mx.inputs[7]); t.links.new(mx.outputs[2], bs.inputs['Base Color'])
    bpy.ops.export_scene.gltf(filepath=D, export_format='GLB', export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_texcoords=False, export_animations=False)
    bpy.data.libraries.write(D.replace('.glb', '.blend'), set(O), fake_user=True)
