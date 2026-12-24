# SANCAK - KISI: oyundaki butun insanlar, orta yuzeyli (mid-poly), dokusuz. Yuz, sac, sakal, miger ve kiyafet AYRI parcadir; oyunda birlestirilir (06b-yeni-asker.js)
# blender -b --factory-startup -P blender/kisi.py -- <human_base_meshes_bundle.blend> <cikti.bin>      (blender ekseni: z yukari, yuz -y)
# Bir parcayi degistirmek icin yalniz o parcanin islevini duzenleyip dosyayi yeniden uretmek yeter.
import sys, os, math, json, struct, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh; import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
import kafa as KF
T0 = time.time(); TAU = math.tau; lerp = KF.lerp; sm = lambda a, b, x: float(KF.sm(a, b, x)); ga = lambda x, s: math.exp(-(x/s)**2); egri = KF.egri; D = sys.argv[-1]
MAT = ['Ten', 'Sac', 'Ak', 'Goz', 'Isik', 'Bag', 'Tm', 'Td', 'Kumas', 'Keten', 'Pantolon', 'Deri', 'Kosele', 'Eldiven', 'Zincir', 'Celik', 'Koyu', 'Altin', 'Hasir', 'Tuy']
METAL = {'Zincir', 'Celik', 'Koyu', 'Altin'}
E = dict(kalca=(.095, -.010, .935), diz=(.140, .012, .505), ayak=(.183, .056, .110), omuz=(.190, .012, 1.475), dirsek=(.300, .007, 1.185), yumruk=(.402, -.098, .862)); E = {k: V(p) for k, p in E.items()}
BS, BO = 1.05, V((0, -.088, 1.667)) # basin olcegi ve yeri
bas = lambda p: V(p)*BS+BO
# ---------------------------------------------------------------- iskelet agirliklari: (kemik1, kemik2, ikincinin payi)
KEM = dict(Govde=0, BacakS=1, BaldirS=2, BacakG=3, BaldirG=4, Ust=5, Bas=6, KolG=7, OnKolG=8, ElG=9, KolS=10, OnKolS=11, ElS=12)
def oran(p, a, b): d = b-a; return (p-a).dot(d)/d.length_squared
boyun = lambda p: sm(lerp(1.555, 1.60, sm(-.07, 0, p.y)), 1.515, p.z)
def agirlik(k, p):
    k, s = k if isinstance(k, tuple) else (k, 1); q = V((p.x*s, p.y, p.z)); N = 'S' if s > 0 else 'G'; B = lambda a, b, w: (KEM[a], KEM[b], min(1, max(0, w)))
    if k == 'govde': return B('Govde', 'Ust', sm(1.00, 1.13, p.z))
    if k in ('etek', 'elbise'):
        y = 'S' if p.x > 0 else 'G'; a = abs(p.x)
        if k == 'etek': return B('Govde', 'Bacak'+y, .98*sm(.985, .86, p.z)*sm(0, .13, a))
        if p.z < .50 and a > .05: return B('Bacak'+y, 'Baldir'+y, sm(.53, .44, p.z)) # uzun elbise: oturunca dizden asagi sarkar
        if p.z < .90 and a <= .05: q = 'Bacak' if p.z > .50 else 'Baldir'; return B(q+'S', q+'G', sm(.10, -.10, p.x)) # orta: iki bacagin arasi
        return B('Govde', 'Bacak'+y, sm(.99, .80, p.z)*sm(0, .06, a))
    if k == 'kol':
        t, u = oran(q, E['omuz'], E['dirsek']), oran(q, E['dirsek'], E['yumruk'])
        if t < .5: return B('Ust', 'Kol'+N, sm(-.22, .20, t))
        return B('Kol'+N, 'OnKol'+N, sm(-.10, .10, u))
    if k == 'onkol': return B('Kol'+N, 'OnKol'+N, sm(-.10, .10, oran(q, E['dirsek'], E['yumruk'])))
    if k == 'el': return B('OnKol'+N, 'El'+N, sm(.82, .90, oran(q, E['dirsek'], E['yumruk'])))
    if k == 'bilek': return B('OnKol'+N, 'OnKol'+N, 0)
    if k == 'omuzluk': return B('Ust', 'Kol'+N, .62)
    if k == 'bacak':
        t, u = oran(q, E['kalca'], E['diz']), oran(q, E['diz'], E['ayak'])
        if t < .5: return B('Govde', 'Bacak'+N, sm(-.12, .14, t))
        return B('Bacak'+N, 'Baldir'+N, sm(-.10, .12, u))
    if k == 'baldir': return B('Baldir'+N, 'Baldir'+N, 0)
    if k == 'dizlik': return B('Bacak'+N, 'Baldir'+N, .5)
    if k == 'uyluk': return B('Bacak'+N, 'Bacak'+N, 0)
    if k == 'kalcalik': return B('Govde', 'Bacak'+N, .62)
    if k == 'bas': return B('Bas', 'Bas', 0)
    if k == 'yuz': return B('Bas', 'Ust', boyun(p))
    if k == 'sac': return B('Bas', 'Ust', .75*sm(1.575, 1.48, p.z))
    if k == 'sakal': return B('Bas', 'Ust', .35*sm(1.54, 1.45, p.z))
    if k == 'zincirbas': return B('Bas', 'Ust', boyun(p))
    if k == 'pelerin': return B('Ust', 'Govde', sm(1.30, .90, p.z))
    return B('Ust', 'Ust', 0)
# ---------------------------------------------------------------- parca toplayici
class Par:
    def __init__(s): s.v = []; s.f = []; s.m = []; s.c = []; s.k = []; s.t = []; s.ad = ''; s.on = set()
    def ek(s, v, f, m, k, c=1.):
        b = len(s.v); s.v += [V(p) for p in v]
        for i, q in enumerate(f): s.f.append(tuple(b+j for j in q)); s.m.append(m if isinstance(m, str) else m[i]); x = c[i] if isinstance(c, list) else c; s.c.append(x if isinstance(x, tuple) else (x, x, x)); s.k.append(k); s.t.append(s.ad)
    def ayna(s, i0): # i0. yuzden sonrasini sag yana kopyala
        f = s.f[i0:]; idx = sorted({j for q in f for j in q}); mp = {j: len(s.v)+n for n, j in enumerate(idx)}; s.v += [V((-s.v[j].x, s.v[j].y, s.v[j].z)) for j in idx]
        for n, q in enumerate(f): i = i0+n; s.f.append(tuple(mp[j] for j in reversed(q))); s.m.append(s.m[i]); s.c.append(s.c[i]); k = s.k[i]; s.k.append((k[0], -k[1]) if isinstance(k, tuple) else k); s.t.append(s.t[i])
P = Par()
def cift(fn): i = len(P.f); fn(); P.ayna(i)
us = lambda x, e: math.copysign(abs(x)**e, x)
def tur(R, n, m, k, kat=0., e=.88, a0=-180, a1=180, c=1., ic=0, iz=.02, kay=0., on=None):
    """R: [(z, yari en, on, arka[, cy])] yukaridan asagi halkalar; kat: kumas kivrimi (sayi ya da z islevi); ic > 0: alt kenar iceri kivrilir"""
    tam = a1-a0 > 359; ns = n if tam else n+1; v = []; f = []; C = []; kf = kat if callable(kat) else (lambda z: kat); nr = len(R)
    for i in range(ns):
        a = math.radians(lerp(a0, a1, (i+kay)/n)); sg = 1 if i % 2 else -1
        for r in R:
            z, rx, rf, rb = r[:4]; cy = r[4] if len(r) > 4 else 0; q = 1+kf(z)*sg; o = on(a, z) if on else 0; cs = math.cos(a); v.append((us(math.sin(a), e)*rx*q, cy-us(cs, e)*(rf if cs > 0 else rb)*q-o, z))
    for i in range(n):
        for j in range(nr-1): f.append((i*nr+j, i*nr+j+1, ((i+1) % ns)*nr+j+1, ((i+1) % ns)*nr+j)); x = c[j] if isinstance(c, list) else c; C.append(x*(1.05 if i % 2 else .95) if kf(R[j+1][0]) else x)
    if ic:
        b = len(v)
        for i in range(ns): x, y, z = v[i*nr+nr-1]; v.append((x*(1-ic), y*(1-ic), z+iz))
        for i in range(n): f.append((i*nr+nr-1, b+i, b+(i+1) % ns, ((i+1) % ns)*nr+nr-1)); C.append(.45)
    P.ek(v, f, m, k, C)
def boru(L, n, m, k, c=1., ust=0, alt=0, kat=0., a0=-180, a1=180, e=1.):
    """L: [(merkez, yan, on, arka)] boyunca boru (kol, bacak)"""
    tam = a1-a0 > 359; ns = n if tam else n+1; v = []; f = []; C = []; nr = len(L); Q = [V(l[0]) for l in L]
    for j, l in enumerate(L):
        d = (Q[min(nr-1, j+1)]-Q[max(0, j-1)]); d = d.normalized() if d.length > 1e-6 else V((0, 0, -1)); g = V((0, -1, 0)); g = (g-d*g.dot(d)).normalized(); u = g.cross(d); ru = l[1]; rf = l[2] if len(l) > 2 else ru; rb = l[3] if len(l) > 3 else rf
        for i in range(ns): a = math.radians(lerp(a0, a1, i/n)); q = 1+kat*(1 if i % 2 else -1); cs = math.cos(a); v.append(Q[j]+u*us(math.sin(a), e)*ru*q+g*us(cs, e)*(rf if cs > 0 else rb)*q)
    for j in range(nr-1):
        for i in range(n): f.append((j*ns+i, (j+1)*ns+i, (j+1)*ns+(i+1) % ns, j*ns+(i+1) % ns)); C.append(c[j] if isinstance(c, list) else c)
    if ust: f.append(tuple(range(n))); C.append(1.)
    if alt: f.append(tuple((nr-1)*ns+i for i in reversed(range(n)))); C.append(alt if alt != 1 else (c[-1] if isinstance(c, list) else c))
    P.ek(v, f, m, k, C)
def kutu(o, x, y, z, m, k, rz=0., rx=0., c=1., tp=1.): # tp: ust yuz daralmasi
    v = [V((sx*x*(tp if sz > 0 else 1), sy*y, sz*z)) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]; from mathutils import Euler; M = Euler((rx, 0, rz)).to_matrix(); P.ek([M@p+V(o) for p in v], [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], m, k, c)
# ---------------------------------------------------------------- vucut bolumleri
GR = [(1.000, .160, .128, .092), (1.080, .162, .128, .084), (1.160, .170, .136, .084), (1.240, .184, .146, .092), (1.320, .196, .144, .102), (1.395, .198, .126, .106), (1.445, .182, .103, .100), (1.482, .142, .084, .085), (1.508, .100, .074, .070), (1.524, .076, .066, .058)][::-1] # govde kesitleri (boyundan bele)
def govde(m, off=0., kat=0., c=1., ust=None, z0=9., z1=0., on=None, n=16, kd=0):
    R = [(z, rx+off, f+off, b+off) for z, rx, f, b in GR if z1 <= z <= z0]
    if kd: R = [(z, rx*lerp(.93, .84, ga(z-1.10, .09)), f*lerp(.95, .80, ga(z-1.08, .08))+.018*ga(z-1.30, .055), b*.95) for z, rx, f, b in R]
    tur(R, n, m, 'govde', kat, c=c, on=on)
def etek(m, z1, kat=.035, off=0., c=1., gen=1., k='etek', n=16, a0=-180, a1=180, ust=.985, kd=0, ters=0):
    T = [(.985, .166, .134, .100), (.92, .181, .142, .124), (.85, .197, .152, .146), (.76, .214, .166, .156), (.66, .230, .182, .166), (.56, .242, .196, .178), (.40, .262, .216, .200), (.24, .284, .238, .224), (.075, .310, .262, .250)]
    if kd: T = [(z, rx*(.90 if z > .97 else 1.0), f*(.86 if z > .97 else 1), b*(.92 if z > .97 else 1.05)) for z, rx, f, b in T]
    f = lambda z: [KF.egri([(-t[0], t[i]) for t in T], -z) for i in (1, 2, 3)]; Z = [ust]+[t[0] for t in T if z1+.03 < t[0] < ust-.02]+[z1]
    tur([(z, *[(r+off)*lerp(1, gen, sm(ust, z1, z)) for r in f(z)]) for z in Z], n, m, k, lambda z: (-kat if ters else kat)*sm(ust, ust-.16, z), c=c, ic=.10, a0=a0, a1=a1)
def kemer(m='Deri', toka='Celik', off=0., z=.992, kese=1, kd=0):
    q = .90 if kd else 1; tur([(z+.026, .168*q+off, .136*q+off, .100+off), (z+.022, .174*q+off, .142*q+off, .106+off), (z-.022, .176*q+off, .145*q+off, .110+off), (z-.026, .168*q+off, .138*q+off, .103+off)], 16, m, 'govde')
    kutu((0, -.147*q-off, z), .026, .008, .024, toka, 'govde'); kutu((0, -.153*q-off, z), .012, .006, .011, m, 'govde', c=.6)
    if kese: kutu((.128, -.112-off, z-.055), .036, .024, .040, m, 'etek', rz=.75, c=.86, tp=.8); kutu((.131, -.118-off, z-.036), .038, .025, .016, m, 'etek', rz=.75, c=1.05)
def omuzyolu(t): # omuz basi kavisi: -.2 govdenin ici, .30'dan sonrasi duz kol
    O, B, Y = E['omuz'], E['dirsek'], E['yumruk']
    if t > 1: return B.lerp(Y, t-1)
    if t >= .30: return O.lerp(B, t)
    return V([egri([(-.21, a), (-.10, b), (0, c), (.12, d), (.30, e)], t) for a, b, c, d, e in zip((.108, .010, 1.428), (.150, .010, 1.430), (.180, .010, 1.424), (.203, .010, 1.412), O.lerp(B, .30))])
def kol(m, t1=1.72, off=.010, c=1., manset=None, kat=0., n=8, m2=None, t2=9.): # t: 0 omuz, 1 dirsek, 2 yumruk; m2: t2'den sonrasi baska malzeme
    O, B, Y = E['omuz'], E['dirsek'], E['yumruk']; at = omuzyolu
    R = [(-.20, .046, .060, .058), (-.10, .058, .068, .064), (.0, .064, .070, .066), (.12, .066, .070, .068), (.30, .060, .062, .062), (.55, .053, .054, .056), (.80, .047, .048, .050), (1.0, .045, .043, .049), (1.12, .048, .045, .050), (1.32, .048, .044, .048), (1.55, .041, .038, .040), (1.76, .033, .031, .032)]
    f = lambda t: [egri([(r[0], r[i]) for r in R], t)+off for i in (1, 2, 3)]
    def yap(a, b, mm, cc): T = [a]+[r[0] for r in R if a+.04 < r[0] < b-.04]+[b]; boru([(at(t), *f(t)) for t in T], n, mm, ('kol', 1), cc, kat=kat, alt=.45)
    if m2: yap(-.20, t2, m, c); yap(t2-.02, t1, m2, c)
    else: yap(-.20, t1, m, c)
    if manset: boru([(at(t1+d), *[x+o for x in f(t1+d)]) for d, o in ((-.10, .003), (-.085, .008), (.0, .008), (.012, .002))], n, manset, ('onkol', 1))
def elek(): # el ekseni: q(yan, on, boy); boy bilekten parmaga dogru
    B, Y = E['dirsek'], E['yumruk']; d = (Y-B).normalized(); g = V((0, -1, 0)); g = (g-d*g.dot(d)).normalized(); u = g.cross(d); return lambda x, y, z: Y+u*x+g*y+d*z
def el(m): # yumruk: koseleri yumusak kutu govde, ustune kapanan tek parmak blogu, basparmak
    q = elek(); boru([(q(0, 0, -.125), .034, .030), (q(0, 0, -.060), .031, .028), (q(0, 0, -.022), .028, .026)], 8, m, ('bilek', 1))
    boru([(q(-.003, -.004, z), a, b) for z, a, b in ((-.046, .024, .022), (-.040, .033, .031), (.036, .035, .031), (.043, .026, .023))], 8, m, ('el', 1), ust=1, alt=1, e=.62)
    boru([(q(.004, .010, z), a, b) for z, a, b in ((-.042, .026, .024), (-.037, .035, .033), (.030, .037, .033), (.039, .028, .025))], 8, m, ('el', 1), c=.97, ust=1, alt=1, e=.62)
    boru([(q(-.030, .006, -.040), .013), (q(-.027, .036, -.030), .0145), (q(-.004, .046, -.020), .0135), (q(.012, .044, -.014), .008)], 6, m, ('el', 1), c=1.04, alt=1)
def el_acik(m): # gevsek duran bos el: avuc, birlesik parmaklar, basparmak
    q = elek(); boru([(q(0, 0, -.125), .031, .027), (q(0, 0, -.085), .027, .029), (q(.001, .001, -.060), .024, .037), (q(.001, .002, -.022), .0215, .043), (q(-.001, .001, .012), .019, .041), (q(-.007, -.001, .042), .0165, .036), (q(-.018, -.003, .068), .013, .029), (q(-.027, -.004, .082), .006, .016)], 8, m, ('el', 1), alt=1, e=.85)
    boru([(q(-.004, .024, -.062), .013), (q(-.010, .046, -.034), .0145), (q(-.015, .053, -.006), .0125), (q(-.018, .051, .014), .006)], 6, m, ('el', 1), c=1.03, alt=1)
def bacak(m, z1=.10, off=.010, c=1., kat=.02, t0=-.10):
    K, Dz, A = E['kalca'], E['diz'], E['ayak']; at = lambda t: K.lerp(Dz, t) if t <= 1 else Dz.lerp(A, t-1)
    R = [(-.10, .056, .070, .062), (.12, .062, .076, .070), (.36, .076, .088, .088), (.70, .074, .078, .082), (.92, .064, .068, .066), (1.05, .060, .063, .062), (1.25, .058, .052, .072), (1.45, .056, .046, .076), (1.70, .047, .040, .058), (1.95, .040, .040, .044)]
    t1 = 1+(Dz.z-z1)/(Dz.z-A.z) if z1 < Dz.z else (K.z-z1)/(K.z-Dz.z); T = [t0]+[r[0] for r in R if t0+.05 < r[0] < t1-.05]+[t1]
    boru([(at(t), *[egri([(r[0], r[i]) for r in R], t)+off for i in (1, 2, 3)]) for t in T], 8, m, ('bacak', 1), c, kat=kat, alt=.5)
def ayak(m='Kosele', taban='Koyu', boy=.215, c=1., sivri=0): # ayakkabi: topuktan buruna kesitler
    A = E['ayak']; d = V((.24, -.97, 0)).normalized(); u = V((d.y, -d.x, 0))*-1; S = [(-.066, .022, .062), (-.052, .036, .092), (-.010, .040, .120), (.045, .044, .100), (.100, .050, .074), (.155, .047, .056), (.196, .034, .043), (boy, .016, .030)]; v = []; f = []; mm = []; cc = []
    boru([(A+V((0, 0, .062)), .041, .042, .045), (A+V((0, 0, .058)), .046, .047, .050), (A+V((0, 0, .0)), .043, .046, .050), (A+V((0, 0, -.050)), .040, .050, .050)], 8, m, ('baldir', 1), c)
    O = V((A.x, A.y, 0))
    for s, w, h in S:
        for x, z in ((-w*.92, 0), (-w*1.04, .016), (-w, h*.45), (-w*.55, h*.88), (0, h), (w*.55, h*.88), (w, h*.45), (w*1.04, .016), (w*.92, 0)): v.append(O+d*(s*(1+(.06 if sivri and s > .15 else 0)))+u*x+V((0, 0, z)))
    n = 9
    for j in range(len(S)-1):
        for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i)); t = i in (0, 7, 8); mm.append(taban if t else m); cc.append(.55 if t else c)
    f += [tuple(reversed(range(n))), tuple((len(S)-1)*n+i for i in range(n))]; mm += [m, m]; cc += [c, c]; P.ek(v, f, mm, ('baldir', 1), cc)
def bot(m='Kosele', zu=.36, c=1., kivrim=1, off=.017): # cizme: konc ve ayakkabi
    Dz, A = E['diz'], E['ayak']; at = lambda z: Dz.lerp(A, (Dz.z-z)/(Dz.z-A.z)); T = [(.44, .056, .050, .072), (.36, .056, .046, .076), (.26, .049, .041, .062), (.17, .041, .040, .047), (.10, .040, .044, .044), (.06, .036, .044, .040)]
    f = lambda z: [egri([(-t[0], t[i]) for t in T], -z)+off-.010 for i in (1, 2, 3)]; Z = [zu]+[t[0] for t in T if t[0] < zu-.03]; boru([(at(z), *f(z)) for z in Z], 8, m, ('baldir', 1), c)
    if kivrim: boru([(at(z), *[x+o for x in f(z)]) for z, o in ((zu+.010, .001), (zu+.006, .008), (zu-.045, .010), (zu-.050, .001))], 8, m, ('baldir', 1), c*1.22)
    ayak(m, c=c)
def dolak(m='Keten'): # baldira sarilan bez
    Dz, A = E['diz'], E['ayak']; at = lambda z: Dz.lerp(A, (Dz.z-z)/(Dz.z-A.z)); Z = [.43, .375, .374, .315, .314, .255, .254, .195, .194, .135]; r = lambda z, i: egri([(-.43, (.068, .062, .084)[i]), (-.36, (.070, .058, .090)[i]), (-.26, (.061, .052, .074)[i]), (-.135, (.051, .050, .056)[i])], -z)
    boru([(at(z)+V(), *[r(z, a)+(.0015 if i % 2 else .006) for a in range(3)]) for i, z in enumerate(Z)], 8, m, ('baldir', 1), [1. if j % 2 == 0 else .8 for j in range(9)])
def yaka(m, z=1.515, r=1., c=1., h=.030): tur([(z+h, .066*r, .070*r, .064*r), (z+h-.004, .076*r, .080*r, .074*r), (z-.006, .092*r, .086*r, .084*r), (z-.020, .108*r, .086*r, .088*r)], 12, m, 'govde', c=c)
def omuzluk(m, kenar=None, n=8, kat=3, b=1.): # ust uste binen yaylar
    O, B = E['omuz'], E['dirsek']; at = lambda t: V((.180, .010, 1.426))+(B-O)*t; L = [(-.19, .026), (-.16, .055), (-.06, .080), (.05, .087)]
    for i in range(kat-1): t = .05+.115*i; L += [(t+.004, .081-.003*i), (t+.115, .086-.004*i)]
    boru([(at(t)+V((0, 0, .004)), r*b, r*b*1.02, r*b*1.02) for t, r in L], n, m, ('omuzluk', 1), ust=1, alt=.45)
    if kenar: t = L[-1][0]; r = L[-1][1]*b; boru([(at(t-.035), r+.001), (at(t-.03), r+.006), (at(t+.006), r+.006), (at(t+.010), r-.002)], n, kenar, ('omuzluk', 1))
def kolluk(m, kenar=None, dirsek=1, t0=1.20, t1=1.74):
    B, Y = E['dirsek'], E['yumruk']; at = lambda t: B.lerp(Y, t-1); R = lambda t: egri([(1.2, .066), (1.4, .063), (1.74, .049)], t); boru([(at(t), R(t), R(t)*.95) for t in (t0, 1.45, t1)], 8, m, ('onkol', 1), alt=.45)
    for t in (t0, t1): boru([(at(t-.035), R(t)), (at(t-.03), R(t)+.006), (at(t+.03), R(t)+.006), (at(t+.035), R(t))], 8, kenar or m, ('onkol', 1), c=1.0 if kenar else .82)
    if dirsek: O = E['omuz']; boru([(O.lerp(B, .82), .050), (O.lerp(B, .88), .066), (B, .072), (B.lerp(Y, .10), .066), (B.lerp(Y, .16), .052)], 8, m, ('onkol', 1), c=1.05)
def dizlik(m, kenar=None):
    Dz = E['diz']; K, A = E['kalca'], E['ayak']; boru([(Dz.lerp(K, .15), .066, .070, .066), (Dz.lerp(K, .09), .078, .088, .072), (Dz+V((0, -.006, 0)), .083, .100, .072), (Dz.lerp(A, .10), .078, .088, .070), (Dz.lerp(A, .17), .064, .066, .066)], 8, m, ('dizlik', 1), c=1.06)
    if kenar: boru([(Dz.lerp(K, .02), .0835, .1005, .0725), (Dz.lerp(K, .02), .088, .105, .076), (Dz.lerp(A, .025), .088, .105, .076), (Dz.lerp(A, .025), .0835, .1005, .0725)], 8, kenar, ('dizlik', 1))
def baldirlik(m, kenar=None):
    Dz, A = E['diz'], E['ayak']; at = lambda z: Dz.lerp(A, (Dz.z-z)/(Dz.z-A.z)); T = [(.42, .072, .066, .086), (.33, .073, .064, .094), (.22, .061, .056, .074), (.115, .055, .060, .062)]; boru([(at(z), a, b, c) for z, a, b, c in T], 8, m, ('baldir', 1), alt=.45)
    if kenar: boru([(at(.146), .056, .058, .064), (at(.144), .063, .065, .070), (at(.120), .063, .065, .069), (at(.118), .054, .056, .060)], 8, kenar, ('baldir', 1))
def uylukluk(m): K, Dz = E['kalca'], E['diz']; boru([(K.lerp(Dz, t), a, b, c) for t, a, b, c in ((.62, .086, .094, .094), (.86, .079, .087, .083))], 8, m, ('uyluk', 1), alt=.45)
def gogus(m, kenar=None, off=.022): # gogus plakasi: ortasi sirtli, belde kat kat etek
    sirt = lambda a, z: .016*math.exp(-(math.degrees(a)/14)**2)*sm(1.02, 1.12, z)*sm(1.47, 1.38, z); R = [(z, rx*1.0+off, f+off+.006*ga(z-1.30, .10), b+off) for z, rx, f, b in GR if 1.07 < z < 1.45]
    R = [(R[0][0]+.028, R[0][1]*.90, R[0][2]*.86, R[0][3]*.92)]+R; tur(R, 16, m, 'govde', on=sirt)
    L = []
    for i in range(3): z = 1.080-.040*i; q = off+.004+.009*i; L += [(z, .162+q, .128+q, .086+q), (z-.040, .168+q, .135+q, .094+q)]
    tur(L, 16, m, 'govde', c=[1., .7]*3, ic=.08)
    if kenar: z, rx, f, b = R[0]; tur([(z+.004, rx-.004, f-.004, b-.004), (z+.006, rx+.004, f+.004, b+.004), (z-.014, rx+.010, f+.010, b+.010), (z-.016, rx+.002, f+.002, b+.002)], 16, kenar, 'govde')
def cuppe(z1, off=.020, kat=.03, m='Tm', kenar=None, ust=1.49): # zirhin ustune giyilen kolsuz cuppe: ust govde + onu ve arkasi yirtmacli etek
    govde(m, off, 0, z0=ust)
    for a0, a1 in ((-74, 74), (106, 254)): etek(m, z1, kat, off+.017, a0=a0, a1=a1, n=6)
    if kenar:
        for a0, a1 in ((-74, 74), (106, 254)): z = z1; q = off+.021; f = [KF.egri(L, -z)+q for L in ([(-.76, .214), (-.66, .230), (-.56, .242)], [(-.76, .166), (-.66, .182), (-.56, .196)], [(-.76, .156), (-.66, .166), (-.56, .178)])]; tur([(z+.030, f[0]-.002, f[1]-.002, f[2]-.002), (z-.002, *f)], 6, kenar, 'etek', kat, a0=a0, a1=a1)
def pelerin(m='Td', kenar='Altin', z1=.40):
    n = 8; Z = [(1.496, .120, .118), (1.480, .160, .138), (1.44, .205, .164), (1.30, .220, .186), (1.08, .240, .206), (.84, .262, .238), (.62, .284, .280), (z1, .300, .312)]; v = []; f = []; C = []; M = []
    for j, (z, w, y) in enumerate(Z):
        for i in range(n+1): a = lerp(-1, 1, i/n); v.append((a*w, y*(1-.42*abs(a)**2.6*(1 if j > 2 else .9))+(.014+.012*sm(1.3, .5, z))*(1 if i % 2 else -1)*sm(1.48, 1.2, z)-.01, z))
    w = n+1
    for j in range(len(Z)-1):
        for i in range(n): f.append((j*w+i, j*w+i+1, (j+1)*w+i+1, (j+1)*w+i)); C.append(1.06 if i % 2 else .92); M.append(m)
    b = len(v); v += [(x*.97, y-.014, z) for x, y, z in v]
    for j in range(len(Z)-1):
        for i in range(n): f.append((b+j*w+i, b+(j+1)*w+i, b+(j+1)*w+i+1, b+j*w+i+1)); C.append(.6); M.append(m)
    e = len(Z)-1; S = [(j*w, (j+1)*w) for j in range(e)]; f += [(p, q, b+q, b+p) for p, q in S]+[(p+n, b+p+n, b+q+n, q+n) for p, q in S]+[(e*w+i, e*w+i+1, b+e*w+i+1, b+e*w+i) for i in range(n)]; C += [1.]*(2*e+n); M += [kenar]*(2*e+n); P.ek(v, f, M, 'pelerin', C)
    for s in (-1, 1): boru([(V((s*.108, -.100, 1.478)), .003), (V((s*.108, -.122, 1.474)), .021), (V((s*.108, -.134, 1.472)), .013)], 8, kenar, 'ust', alt=1)
    tur([(1.505, .142, .098, .120), (1.500, .156, .112, .134), (1.462, .182, .136, .162), (1.452, .180, .126, .150)], 16, m, 'govde')
# ---------------------------------------------------------------- kiyafetler
def kf_1(): # kademe 1: yunlu gomlek, dolak, bez pantolon
    govde('Tm'); etek('Tm', .66, .045, .002); kemer(); yaka('Keten', r=.96, h=.018)
    def y(): kol('Tm', manset='Td'); el('Ten'); bacak('Pantolon', .39); dolak('Keten'); ayak('Kosele')
    cift(y)
def kf_2(): # kademe 2: kapitone ceket, deri eldiven, cizme
    dik = lambda z: .030*sm(1.47, 1.40, z); govde('Kumas', .010, dik, n=20); etek('Kumas', .64, .030, .008, n=20); cuppe(.70, .026, .02); kemer(off=.040); yaka('Kumas', r=1.04)
    def y():
        kol('Kumas', off=.014, kat=.0); O, B, Y = E['omuz'], E['dirsek'], E['yumruk']
        for t, r in ((.30, .078), (.62, .069), (.94, .061), (1.26, .066), (1.52, .058)): p = O.lerp(B, t) if t < 1 else B.lerp(Y, t-1); d = (B-O if t < 1 else Y-B).normalized(); boru([(p-d*.012, r-.006), (p-d*.003, r), (p+d*.003, r), (p+d*.012, r-.006)], 8, 'Kumas', ('kol', 1), c=.80)
        el('Eldiven'); boru([(B.lerp(Y, .60), .058), (B.lerp(Y, .78), .044)], 8, 'Eldiven', ('onkol', 1), alt=.5); bacak('Pantolon', .30); bot(zu=.33)
    cift(y)
def kf_3(): # kademe 3: zincir zirh, ustunde sancakli cuppe
    govde('Zincir', .008, z0=1.51); etek('Zincir', .57, .025, .008); cuppe(.66, .020, .03); kemer(off=.036); yaka('Zincir', r=1.05)
    def y(): kol('Zincir', 1.30, .008, .95); kolluk('Deri', 'Celik', 0); el('Eldiven'); bacak('Pantolon', .30); bot(zu=.35); dizlik('Celik'); omuzluk('Celik', kat=2, b=1.15)
    cift(y)
def kf_4(k=None, cizgi=None): # kademe 4-5: levha zirh; 5'te yaldizli kenarlar
    govde('Zincir', .006, z0=1.51); etek('Zincir', .60, .025, .006); cuppe(.70, .010, .03, kenar=k, ust=1.44); gogus('Celik', k); kemer('Kosele', 'Altin' if k else 'Celik', .030, 1.0, 0); yaka('Celik', r=1.16, h=.034)
    def y(): kol('Zincir', 1.25, .006, .95); kolluk('Celik', k); el('Kosele' if not k else 'Eldiven'); bacak('Pantolon', .40, .006); uylukluk('Celik'); dizlik('Celik', k); baldirlik('Celik', k); ayak('Koyu', sivri=1); omuzluk('Celik', k, b=1.17)
    cift(y)
def kf_v(): # vatandas: keten gomlek, yelek
    govde('Keten', c=.96); govde('Tm', .010, z0=1.485, z1=.99); etek('Tm', .74, .045, .006); kemer(kese=1, off=.010); yaka('Keten', r=.98, h=.014)
    def y(): kol('Keten', 1.42, .016, manset='Keten'); boru([(E['dirsek'].lerp(E['yumruk'], t), r, r*.93) for t, r in ((.36, .046), (.55, .041), (.80, .032))], 8, 'Ten', ('onkol', 1)); bacak('Pantolon', .10); ayak('Kosele')
    cift(y)
def kf_k(): # kadin: korsajli uzun elbise, onluk
    govde('Keten', kd=1); govde('Tm', .008, z0=1.41, z1=.99, kd=1); etek('Tm', .10, .040, .0, k='elbise', kd=1, n=18); etek('Keten', .34, .040, .013, a0=-60, a1=60, n=6, k='elbise', kd=1, c=1.02); kemer('Deri', 'Deri', .004, kese=0, kd=1)
    for i in range(4): z = 1.12+.065*i; kutu((0, -.136-.032*ga(z-1.30, .07)-.010*sm(1.12, 1.25, z), z), .030, .008, .005, 'Keten', 'govde', c=.9)
    def y(): kol('Keten', 1.66, .008, manset='Tm'); bacak('Pantolon', .12, -.012, t0=.6); ayak('Kosele', boy=.200)
    cift(y)
def onluk(): # demirci ve hanci onlugu
    tur([(1.36, .070, .172, .1), (1.20, .120, .176, .1), (1.02, .160, .162, .1)], 4, 'Deri', 'govde', a0=-52, a1=52); etek('Deri', .52, .045, .030, a0=-67.5, a1=67.5, n=6, ters=1); kemer('Kosele', 'Koyu', .032, 1.0, 0)
    for s in (-1, 1): boru([(V((s*.048, -.170, 1.355)), .009, .004), (V((s*.075, -.140, 1.43)), .009, .004), (V((s*.078, -.092, 1.498)), .009, .004), (V((s*.066, .01, 1.535)), .009, .004)], 4, 'Deri', 'ust', c=.8)
def sadak(): # sag omuzda: oku sag el ceker
    a, b = V((-.15, .175, 1.52)), V((.02, .165, 1.05)); boru([(a, .050, .044), (a.lerp(b, .06), .056, .050), (a.lerp(b, .10), .050, .044), (b, .038, .034)], 8, 'Deri', 'ust', c=[1.1, .75, 1.], alt=1); d = (a-b).normalized()
    for i, (x, y) in enumerate(((.022, .010), (-.020, .014), (.0, -.018), (-.022, -.012), (.024, -.012))):
        o = a+V((x, y, 0)); boru([(o-d*.03, .0045), (o+d*.10, .0045)], 4, 'Hasir', 'ust'); kutu(o+d*.085, .013, .002, .034, 'Tuy', 'ust', rz=i*.9, rx=-.35)
    boru([(V((-.135, .130, 1.44)), .016, .006), (V((-.125, .02, 1.512)), .016, .006), (V((-.110, -.128, 1.43)), .016, .006), (V((-.05, -.172, 1.32)), .016, .006), (V((.06, -.174, 1.18)), .016, .006), (V((.186, -.07, 1.04)), .016, .006)], 4, 'Kosele', 'ust')
# ---------------------------------------------------------------- basliklar (bas ekseninde cizilir)
HEP = []; HK = [dict(k, aln=k.get('aln', 0)*.6) for k in KF.KISI]
def basagi():
    if not HEP: HEP.extend(BVHTree.FromPolygons([V(p) for p in KF.bicim(KF.KS3, k)], KF.F3) for k in HK)
    return HEP
def capi(d, o=KF.MK): L = [(q-o).dot(d) for T in basagi() for e in (-.003, .004) if (q := T.ray_cast(o+d*.4+V((-d.y, d.x, 0))*e, -d)[0]) is not None]; return max(L) if L else .058 # butun kafalarin en genisi
def yonu(az, el): a, e = math.radians(az), math.radians(el); return V((math.cos(e)*math.sin(a), -math.cos(e)*math.cos(a), math.sin(e)))
def tas(m, off, kenar_z, n=16, sivri=0., kat=0., c=1., ic=1, alt=None): # miger tasi: kenardan tepeye; sivri: tepenin yukselmesi
    O = KF.MK; v = []; f = []; C = []; EL = [0, 22, 42, 60, 76]
    for i in range(n):
        az = 360*i/n; ab = abs((az+180) % 360-180); zk = egri(kenar_z, ab) if isinstance(kenar_z, list) else kenar_z; r0 = capi(yonu(az, 0)); e0 = math.degrees(math.atan2(zk-O.z, r0))
        for e in EL: el = lerp(e0, 90, e/90); d = yonu(az, el); r = capi(d)+off*(1+kat*(1 if i % 2 else -1)); p = O+d*r; k = sm(35, 90, el); p.z += sivri*k**1.3; v.append(bas(p))
    p = O+V((0, 0, 1))*(capi(V((0, 0, 1)))+off+sivri*1.25); v.append(bas(p)); w = len(EL)
    for i in range(n):
        k = (i+1) % n
        for j in range(w-1): f.append((i*w+j, k*w+j, k*w+j+1, i*w+j+1)); C.append(c*(1.05 if i % 2 else .95) if kat else c)
        f.append((i*w+w-1, k*w+w-1, len(v)-1)); C.append(c)
    b = len(v); v += [v[i*w]*.93+bas(O)*.07+V((0, 0, .012)) for i in range(n)]; f += [(i*w, b+i, b+(i+1) % n, ((i+1) % n)*w) for i in range(n)]; C += [.4]*n; P.ek(v, f, m, 'bas', C)
def serit(m, off, kenar_z, h, kal=.006, n=16, c=1.): # miger kenar seridi
    v = []; f = []
    for i in range(n):
        az = 360*i/n; ab = abs((az+180) % 360-180); zk = egri(kenar_z, ab) if isinstance(kenar_z, list) else kenar_z; d = yonu(az, 0)
        for dz, o in ((h, 0), (h-.003, kal), (-.002, kal), (-.004, 0)): z = zk+dz; q = V((0, KF.MK.y, z)); v.append(bas(q+d*(capi(d, V((0, KF.MK.y, min(z, .075))))+off+o)))
    f = [(i*4+j, i*4+j+1, ((i+1) % n)*4+j+1, ((i+1) % n)*4+j) for i in range(n) for j in range(3)]; P.ek(v, f, m, 'bas', c)
def burunluk(m, off, zu, za, w=.0105):
    y = lambda z: -capi(V((0, -1, 0)), V((0, .035, max(-.012, min(.07, z)))))+.035-off; Z = [zu, lerp(zu, za, .55), za]; v = []
    for i, z in enumerate(Z): ww = w*(1 if i < 2 else 1.25); yy = min(y(z), y(-.004)-.002 if z < .01 else y(z)); v += [bas(p) for p in ((-ww, yy, z), (0, yy-.005, z), (ww, yy, z), (0, yy+.004, z))]
    f = [(i*4+j, (i+1)*4+j, (i+1)*4+(j+1) % 4, i*4+(j+1) % 4) for i in range(2) for j in range(4)]+[(8, 11, 10, 9)]; P.ek(v, f, m, 'bas', 1.05)
def baslik(m, off, UST, Z, kat=.0, c=1., n=20, sp=(.150, .120, .125), k='zincirbas'): # zincir baslik / kukuleta: yuzu acik, omuza iner. UST: aciya gore ust kenar
    v = []; f = []; C = []; nr = 7
    for i in range(n):
        az = 360*i/n; ab = abs((az+180) % 360-180); d = yonu(az, 0); zu = egri(UST, ab); sg = 1 if i % 2 else -1
        for j in range(nr):
            z = lerp(zu, Z, (j/(nr-1))**.85); o = V((0, KF.MK.y+.03*sm(-.02, -.10, z), z)); cs = math.cos(math.radians(az)); r = max(capi(d, V((0, o.y, max(q, z)))) for q in ((-.080, -.100, -.125) if cs < .2 and z < -.02 else (-.080,)))+off+.006*sm(.2, -.6, cs)*sm(-.02, -.05, z)
            if cs < .2: r = max(r, ((math.sin(math.radians(az))/.070)**2+(cs/lerp(.066, .092, sm(-.04, -.14, z)))**2)**-.5+off) # ense: boynun arkasi hep ortulu
            t = sm(-.075, Z, z); hd = V((us(math.sin(math.radians(az)), .9)*sp[0], -us(cs, .9)*(sp[1] if cs > 0 else sp[2]), 0)); q = (V((0, o.y, z))+d*r).lerp(V((0, .078, z))+hd, t); q += d*(kat*sg*sm(.02, -.12, z)); v.append(bas(q))
    for i in range(n):
        for j in range(nr-1): f.append((i*nr+j, i*nr+j+1, ((i+1) % n)*nr+j+1, ((i+1) % n)*nr+j)); C.append(c*(1.05 if i % 2 else .95) if kat else c)
    b = len(v); O = bas((0, .035, 0)); v += [V((lerp(v[i*nr].x, O.x, .10), lerp(v[i*nr].y, O.y, .10), v[i*nr].z)) for i in range(n)]; f += [(i*nr, ((i+1) % n)*nr, b+(i+1) % n, b+i) for i in range(n)]; C += [.55]*n
    P.ek(v, f, m, k, C)
YA = [(0, -.100), (22, -.098), (36, -.070), (50, -.020), (62, .035), (76, .060), (180, .060)] # yuz acikligi
def bs_1(): tas('Deri', .013, .056, kat=.0); serit('Kosele', .013, .052, .026)
def bs_2(): tas('Celik', .017, .056); serit('Koyu', .017, .052, .024); burunluk('Celik', .020, .062, -.006)
def bs_3(): baslik('Zincir', .012, YA, -.155); tas('Celik', .021, .058, sivri=.045); serit('Koyu', .021, .054, .022); burunluk('Celik', .024, .064, -.006)
def bs_4(k='Koyu'): baslik('Zincir', .012, YA, -.160); Q = [(0, .062), (48, .060), (66, .020), (84, -.020), (110, -.034), (180, -.040)]; tas('Celik', .022, Q, sivri=.030); serit(k, .022, Q, .016, .005); serit(k, .020, .092, .010, .004)
def bs_5():
    bs_4('Altin'); O = bas(V((0, .035, .035))+V((0, 0, 1))*(capi(V((0, 0, 1)))+.060)) # yaldizli kenar ve tug
    boru([(O+V((0, 0, .050)), .010), (O+V((0, 0, -.020)), .017)], 8, 'Altin', 'bas', ust=1)
    for i, (a, l) in enumerate(((0, .20), (.5, .17), (-.5, .17), (.2, .23), (-.25, .22))): boru([(O+V((0, 0, .035)), .009), (O+V((math.sin(a)*.03, .05, .10*l/.2)), .034, .017), (O+V((math.sin(a)*.05, .11, .10*l/.2)), .032, .015), (O+V((math.sin(a)*.06, .11+l*.35, .03-.1*i % .04)), .004)], 5, 'Tm', 'bas', c=1.1-.07*i, alt=1)
def bs_kukuleta():
    U = [(0, -.095), (18, -.092), (34, -.066), (48, -.012), (60, .050), (70, .070), (180, .070)]; baslik('Td', .016, U, -.185, .006, sp=(.205, .150, .150), k='zincirbas'); Q = [(0, .090), (36, .084), (56, .060), (72, .055), (180, .055)]; tas('Td', .020, Q, kat=.05)
    a = [(V((0, .150, .080)), .050, .046), (V((0, .185, .062)), .036, .034), (V((0, .215, .028)), .022, .020), (V((0, .228, -.018)), .006, .006)]; boru([(bas(p), r*BS, q*BS) for p, r, q in a], 8, 'Td', 'bas', c=.95)
def bs_hasir():
    tas('Hasir', .012, .070, sivri=.012); v = []; f = []; n = 18
    for i in range(n):
        az = 360*i/n; d = yonu(az, 0); r = capi(d, V((0, .035, .075)))
        for q, z in ((r+.006, .080), (r+.055, .070), (r+.112, .066+(.010 if i % 3 == 0 else 0)), (r+.108, .058+(.010 if i % 3 == 0 else 0)), (r+.002, .066)): v.append(bas(V((0, .035, z))+d*q))
    f = [(i*5+j, i*5+j+1, ((i+1) % n)*5+j+1, ((i+1) % n)*5+j) for i in range(n) for j in range(4)]; P.ek(v, f, 'Hasir', 'bas', [1.05, .95, .8, .7]*n); serit('Deri', .013, .078, .022, .004)
def bs_yemeni(): # basortusu: sac cizgisinden enseye, arkada dugum
    Q = [(0, .094), (30, .088), (52, .060), (72, .010), (92, -.030), (120, -.062), (180, -.075)]; tas('Td', .013, Q, kat=.03); serit('Td', .013, Q, .014, .004, c=1.12)
    for s in (-1, 1): boru([(bas((0, .128, -.050)), .016, .014), (bas((s*.022, .148, -.082)), .024, .012), (bas((s*.032, .150, -.150)), .021, .008), (bas((s*.030, .146, -.190)), .006, .004)], 5, 'Td', 'zincirbas', c=.95)
# ---------------------------------------------------------------- isleme: normal, golge, yakin ve uzak hal
CIK = []; H = [V((math.sqrt(1-((i+.5)/36)**2)*math.cos(i*2.39996), math.sqrt(1-((i+.5)/36)**2)*math.sin(i*2.39996), (i+.5)/36)) for i in range(36)]
def yaz(ad, parcalar): # parcalar: [(mesh, tur)]
    B = bytearray(); I = []; nv = 0
    for me, kind in parcalar:
        me.update(); cn = me.corner_normals; col = me.color_attributes['Color'].data; mp = {}; vs = me.vertices; lv = [l.vertex_index for l in me.loops]
        for p in me.polygons:
            if p.area < 1e-9: continue
            for li in p.loop_indices:
                n = cn[li].vector; c = col[li].color; key = (lv[li], p.material_index, *[round(x*24) for x in n], *[round(c[i]*40) for i in range(3)]); k = mp.get(key)
                if k is None:
                    co = vs[lv[li]].co; a, b, w = agirlik(kind, co); k = mp[key] = nv; nv += 1; q = lambda x: max(-32767, min(32767, round(x*8192))); u8 = lambda x: max(0, min(255, round(x*170)))
                    B += struct.pack('<hhhBBbbbBBBBBxxxx', q(co.x), q(co.z), q(-co.y), p.material_index, round(w*255), round(n.x*127), round(n.z*127), round(-n.y*127), a | b << 4, u8(c[0]), u8(c[1]), u8(c[2]), 0)
                I.append(k)
    CIK.append((ad, nv, len(I), bytes(B), struct.pack('<%dH' % len(I), *I)))
def ufak(bm, kd): # uzak halde toka, dugme gibi kucuk parcalar atilir
    if kd != 'govde': return
    gor = set(); sil = []
    for s in bm.verts:
        if s in gor: continue
        L = [s]; gor.add(s)
        for a in L:
            for e in a.link_edges:
                b = e.other_vert(a)
                if b not in gor: gor.add(b); L.append(b)
        if max((a.co-s.co).length for a in L) < .075: sil += L
    bmesh.ops.delete(bm, geom=sil, context='VERTS')
def isle(v, f, m, c, k, t, kafami=0, K={}, al=None, oran_=.30, uzak=None):
    """al: yazilacak parcalar {etiket: ad}; digerleri yalniz golge icin"""
    me = bpy.data.meshes.new('x'); me.from_pydata(v, [], f)
    for x in MAT:
        q = bpy.data.materials.get(x) or bpy.data.materials.new(x); me.materials.append(q)
    G = sorted({(a, b) for a, b in zip(t, k)}, key=str); gi = {g: i for i, g in enumerate(G)}
    bm = bmesh.new(); bm.from_mesh(me); CL = bm.faces.layers.float_vector.new('r'); GL = bm.faces.layers.int.new('g'); bm.faces.ensure_lookup_table()
    for i, q in enumerate(bm.faces): q[CL] = c[i]; q.material_index = MAT.index(m[i]); q[GL] = gi[(t[i], k[i])]
    if kafami: bmesh.ops.recalc_face_normals(bm, faces=[q for q in bm.faces if q.material_index in (1, 5)])
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='SHORT_EDGE'); SA = (1, 5)
    for e in bm.edges:
        L = e.link_faces
        if len(L) != 2: e.smooth = False; continue
        mi = L[0].material_index; aci = e.calc_face_angle(4); e.smooth = aci < math.radians((24 if mi in SA else 38) if kafami else 34 if MAT[mi] in METAL else 48) and mi == L[1].material_index
        if kafami and mi == 0:
            p = (e.verts[0].co+e.verts[1].co)/2; p = (p-BO)/BS
            if -.104-K.get('boy', 0) < p.z < -.030 and p.y < .060 and not (abs(p.x) < .020 and p.z > -.036) and not any(.60 < q[CL].y < .81 for q in L): e.smooth = True
            if abs(p.x) < .036 and -.006 < p.z < .100 and p.y < -.025: e.smooth = True
    T = BVHTree.FromBMesh(bm); CO = bm.loops.layers.float_color.new('Color'); bm.normal_update(); on = {}; istenen = {i for g, i in gi.items() if al is None or g[0] in al}; mes = .05 if kafami else .11
    for q in bm.faces:
        q.smooth = True; x = q[CL]; mt = MAT[q.material_index]; dus = 1 if mt in ('Ak', 'Goz', 'Isik') else 0
        if q[GL] not in istenen: continue
        for l in q.loops:
            if dus: g = 1
            else:
                n = q.normal; key = (l.vert.index, round(n.x, 1), round(n.y, 1), round(n.z, 1))
                if key not in on:
                    r = V((0, 0, 1)).rotation_difference(n); p = l.vert.co*.9+q.calc_center_median()*.1+n*.0015; on[key] = sum(((h[3] or 0)/mes) if (h := T.ray_cast(p, r@d, mes))[0] else 1 for d in H)/len(H)
                g = lerp((.92 if x.y < .81 else .72) if mt == 'Ten' else .50, 1.04, min(1, on[key]*1.15))
            l[CO] = (x.x*g, x.y*g*(.97+.03*g), x.z*g*(.94+.06*g), 1)
    for tg in sorted({g[0] for g in G if al is None or g[0] in al}):
        N = []; U = []; ad = al[tg] if al else tg
        for (a, kd), i in gi.items():
            if a != tg: continue
            b2 = bm.copy(); g2 = b2.faces.layers.int['g']; bmesh.ops.delete(b2, geom=[q for q in b2.faces if q[g2] != i], context='FACES'); m2 = bpy.data.meshes.new('p'); [m2.materials.append(x) for x in me.materials]; b2.to_mesh(m2); b2.free(); N.append((m2, kd))
            o = bpy.data.objects.new('p', m2.copy()); KF.COL.objects.link(o); b3 = bmesh.new(); b3.from_mesh(o.data) # uzak hal: ic yuzler ve goz isigi atilir, sadelesir
            bmesh.ops.delete(b3, geom=[q for q in b3.faces if q.material_index == 4], context='FACES'); bmesh.ops.remove_doubles(b3, verts=b3.verts, dist=.0008); ufak(b3, kd); b3.to_mesh(o.data); b3.free()
            if len(o.data.polygons) > 14 and kd != ('el', 1) and kd != ('el', -1): d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .62 if kd in ('etek', 'elbise') else .38 if not kafami else oran_; d.use_collapse_triangulate = True
            elif kd in (('el', 1), ('el', -1)): d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .42
            dg = bpy.context.evaluated_depsgraph_get(); dg.update(); m3 = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); bpy.data.objects.remove(o); b3 = bmesh.new(); b3.from_mesh(m3)
            for e in b3.edges: e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(4) < math.radians(50)
            b3.to_mesh(m3); b3.free(); U.append((m3, kd))
        yaz(ad, N); yaz(ad+'~', U); print('##', ad, 'yakin', CIK[-2][2]//3, 'uzak', CIK[-1][2]//3, flush=True)
    bm.free()
def yap(ad, fn, **q): # govde ya da baslik
    global P; P = Par(); P.ad = ad; fn(); isle(P.v, P.f, P.m, P.c, P.k, P.t, **q)
if __name__ == '__main__':
    IS = os.environ.get('KISI_IS', 'hepsi') # yalniz bir bolum: govde | kafa
    if IS in ('hepsi', 'govde'):
        for ad, fn in (('G1', kf_1), ('G2', kf_2), ('G3', kf_3), ('G4', kf_4), ('G5', lambda: kf_4('Altin')), ('GV', kf_v), ('GK', kf_k), ('EA', lambda: cift(lambda: el_acik('Ten'))), ('EY', lambda: cift(lambda: el('Ten'))), ('Onluk', onluk), ('Sadak', sadak), ('Pelerin', pelerin)): yap(ad, fn)
        for ad, fn in (('B1', bs_1), ('B2', bs_2), ('B3', bs_3), ('B4', bs_4), ('B5', bs_5), ('BK', bs_kukuleta), ('BH', bs_hasir), ('BY', bs_yemeni)): yap(ad, fn)
    # yuzler: 0-8 erkek (Kafa1-9), 9-11 kadin
    dar = lambda q: [(-.090, .84*q), (-.070, .88*q), (-.045, .93), (-.015, .975), (.02, .985), (.10, .97)]
    KD = [dict(ad='Kadin1', en=dar(1), boy=-.004, kas=-.0010, kz=.0055, burun=-.0040, bgen=-.12, kk=.0036, elm=.0010, fem=1), dict(ad='Kadin2', en=dar(1.10), boy=-.007, kas=-.0010, kz=.0060, burun=-.0045, bgen=-.05, yanak=.0025, kk=.0034, fem=1), dict(ad='Kadin3', en=dar(.96), boy=.002, kas=-.0008, kz=.0050, burun=-.0015, bgen=-.14, kemer=.0008, elm=.0025, kk=.0038, fem=1)]
    if IS in ('hepsi', 'kafa'):
        SG = {5: 'A', 6: 'B', 7: 'C', 8: 'D', 9: 'K'} # sac: kafa bicimi ayni olanlar ortak kullanir
        for no, K in enumerate([dict(k) for k in KF.KISI]+KD):
            K.setdefault('ten', (.8, .6, .5)); K.setdefault('sac', (.3, .2, .1)); fem = no > 8
            L = [('kisa', None), ('dagin', 'kisa'), ('kel', 'orta'), ('geri', 'uzun'), ('uzun', 'biyik')] if not fem else [('geri', None), ('uzun', None), ('orgu', None)]
            for i, (sc, sk) in enumerate(L):
                A = KF.kur(no, dict(K, sacb=sc, sakal=sk)); n0 = len(A.KI); kul = [float(KF.KUL(KF.P3[j][None])[0]) for j in A.KI]; v = [bas(p) for p in A.v]; t = ['kulak' if a == 'yuz' and all(j < n0 for j in q) and any(kul[j] > .02 for j in q) else a for a, q in zip(A.p, A.f)]
                al = {}
                if i == 0: al.update(yuz='Y%d' % no, kulak='Y%dk' % no)
                if sc == 'uzun': al['kulak'] = 'Y%dg' % no # sacin altinda kalan (gizli) kulak
                if sk: al['sakal'] = 'S%d_%s' % (no, sk)
                if no in SG: al['sac'] = 'H%s_%s' % (SG[no], sc)
                if al: isle(v, A.f, A.m, A.c, [a if a != 'kulak' else 'bas' for a in t], t, 1, K, al, .32)
    hd = json.dumps(dict(mat=MAT, parca=[(a, n, i) for a, n, i, _, _ in CIK])).encode(); hd += b' '*(-(len(hd)+4) % 4); out = struct.pack('<I', len(hd))+hd
    for _, n, i, b, x in CIK: out += b+x+b'\0'*(-(len(b)+len(x)) % 4)
    open(D, 'wb').write(out); print('## TOPLAM parca', len(CIK), 'yakin ucgen', sum(c[2]//3 for c in CIK if '~' not in c[0]), 'uzak', sum(c[2]//3 for c in CIK if '~' in c[0]), 'boy', len(out), '%.0f sn' % (time.time()-T0))
