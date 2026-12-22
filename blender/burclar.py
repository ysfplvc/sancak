# SANCAK - BURCLAR VE DEMIR PARMAKLIK
# blender -b --factory-startup -P blender/burclar.py -- <cikti klasoru> [resim]
# Sur yolu y=7.2'de. Dis yuz +z. Surlar burcun iki kapisina girer: sagdan (cos h, -sin h), soldan (-cos h, -sin h); h = donusun yarisi.
# Olculer oyundaki SG_BURC tablosuyla AYNI olmali (src/js/05-3d-cevre-insasi.js).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
A = sys.argv[sys.argv.index('--')+1:]; OUT = A[0]; os.makedirs(OUT, exist_ok=True)
reset()
M = donor('Castle_Wall_Straight', ['Mat_Stone_Wall', 'Mat_Stone_Trim', 'Mat_Stone_Floor']); M.update(donor('Castle_Tower_Corner', ['Mat_Wood_Timber'])); M.update(donor('Castle_Keep', ['Mat_Iron_Dark', 'Mat_Window_Dark']))
W, T, F, WD, IR, DK = 'Mat_Stone_Wall', 'Mat_Stone_Trim', 'Mat_Stone_Floor', 'Mat_Wood_Timber', 'Mat_Iron_Dark', 'Mat_Window_Dark'
WH, RH, RY, TH, DW, DH = 7.2, 10.8, 11.23, .7, 1.8, 2.5 # sur yolu, oda tavani, tepe yuzeyi, duvar, kapi
def kenar(bend, a, b, c):
    h = math.radians(bend)/2; s, k = math.sin(h), math.cos(h)
    E = [(k, -s, a), (s, k, c)] + ([(-s, k, c)] if bend else []) + [(-k, -s, a), (0, -1, b)]
    return E
def slit(k, e, y, hh=1.25):
    ry = math.atan2(e[0], e[1])
    with k.at(e[0]*e[2], y, e[1]*e[2], ry):
        k.box(DK, 0, 0, .012, .2, hh, .03, skip='kbt'); k.box(T, 0, hh/2+.1, .04, .62, .2, .12); k.box(T, 0, -hh/2-.08, .05, .56, .16, .14)
        for q in (-.19, .19): k.box(T, q, 0, .03, .18, hh, .1, skip='kbt')
def burc(name, E, doors, lad, ln, iron=False, sl=()):
    k = Kit(M, .417); n = len(E); P = halfpoly(E); Q = halfpoly(E, -TH)
    k.prism(T, halfpoly(E, .42), 0, .55, sides=True); k.prism(T, halfpoly(E, .42), .55, .95, halfpoly(E, .04))
    k.prism(W, P, 0, WH); k.ring(T, E, -.1, .13, WH-.42, WH-.16)
    for i in range(n): # oda duvarlari
        e = E[i]; p0, p1, q0, q1 = P[i], P[(i+1) % n], Q[i], Q[(i+1) % n]; t = (-e[1], e[0])
        if (p1[0]-p0[0])*t[0]+(p1[1]-p0[1])*t[1] < 0: t = (-t[0], -t[1])
        al = lambda p: p[0]*t[0]+p[1]*t[1]
        def seg(so0, so1, si0, si1, y0, y1, b=None): # dis kenarda so0..so1, icte si0..si1
            g = lambda u, o: (e[0]*o+t[0]*u, e[1]*o+t[1]*u); k.prism(W, [g(so0, e[2]), g(so1, e[2]), g(si1, e[2]-TH), g(si0, e[2]-TH)], y0, y1, bot=b)
        if i in doors:
            seg(al(p0), -DW/2, al(q0), -DW/2, WH, RH+.2); seg(DW/2, al(p1), DW/2, al(q1), WH, RH+.2); seg(-DW/2, DW/2, -DW/2, DW/2, WH+DH, RH+.2, T)
            with k.at(e[0]*e[2], WH, e[1]*e[2], math.atan2(e[0], e[1])): # sove, lento, esik
                for q in (-1, 1): k.box(T, q*(DW/2+.13), DH/2, .03, .26, DH, .14, skip='kb')
                k.box(T, 0, DH+.2, .04, DW+.75, .4, .18, skip='k'); k.box(T, 0, .02, -TH/2, DW, .06, TH+.1, skip='b')
                if iron: # parmakligin raylari ve yuvasi
                    for q in (-1, 1): k.box(IR, q*(DW/2-.03), DH/2, -.16, .07, DH, .16, skip='tb')
                    k.box(IR, 0, DH-.03, -.16, DW, .08, .2, skip='t')
                    for q in (-1, 1): k.box(IR, q*.55, DH+.2, .14, .16, .16, .05, skip='k')
        else: seg(al(p0), al(p1), al(q0), al(q1), WH, RH+.2)
    k.face(WD, [(p[0], WH+.04, p[1]) for p in Q], (0, 0, 0), (1, 0, 0)) # tahta taban
    for i in sl: slit(k, E[i], 3.9); slit(k, E[i], 8.75, 1.1)
    # kornis, konsollar, korkuluk
    k.ring(T, E, -.05, .38, RH-.12, RH+.22)
    for i in range(n):
        p0, p1 = P[i], P[(i+1) % n]; L = math.hypot(p1[0]-p0[0], p1[1]-p0[1]); c = max(2, round(L/1.15)); e = E[i]
        for j in range(c):
            t = (j+.5)/c; k.box(T, p0[0]+(p1[0]-p0[0])*t+e[0]*.13, RH-.33, p0[1]+(p1[1]-p0[1])*t+e[1]*.13, .34, .44, .3, ry=math.atan2(e[0], e[1]), skip='tk')
    k.crenel(W, T, E, -.14, .34, RH+.22, ph=.62, mh=.62, mw=1.05, gap=.8)
    # tepe dosemesi (merdiven boslugu acik)
    lx, lz = lad; hx0, hx1, hz0, hz1 = lx-.65, lx+.65, lz-.65, lz+.65; R = halfpoly(E, -.1)
    for c in ([(1, 0, hx0)], [(-1, 0, -hx1)], [(-1, 0, -hx0), (1, 0, hx1), (0, 1, hz0)], [(-1, 0, -hx0), (1, 0, hx1), (0, -1, -hz1)]):
        p = R
        for q in c: p = clip(p, *q) if p else p
        if area(p) > .03: k.prism(WD, p, RH-.02, RY, top=F, bot=WD)
    for x0, x1, z0, z1 in ((hx0, hx1, hz0, hz0), (hx0, hx1, hz1, hz1), (hx0, hx0, hz0, hz1), (hx1, hx1, hz0, hz1)): k.box(WD, (x0+x1)/2, RY+.05, (z0+z1)/2, max(.16, x1-x0+.16), .1, max(.16, z1-z0+.16))
    for (x0, z0), (x1, z1), o in (((hx0, hz0), (hx0, hz1), (-1, 0)), ((hx1, hz0), (hx1, hz1), (1, 0)), ((hx0, hz0), (hx1, hz0), (0, -1)), ((hx0, hz1), (hx1, hz1), (0, 1))):
        if o[0]*ln[0]+o[1]*ln[1] > .5: continue # cikis yani acik
        for y in (.5, .95): k.beam(WD, (x0, RY+y, z0), (x1, RY+y, z1), .07)
    for x in (hx0, hx1):
        for z in (hz0, hz1): k.box(WD, x, RY+.5, z, .1, 1.0, .1)
    sx = (abs(ln[1])*.32, abs(ln[0])*.32) # tahta merdiven
    for q in (-1, 1): k.box(WD, lx+q*sx[0], WH+(RY+.95-WH)/2, lz+q*sx[1], .09, RY+.95-WH, .09)
    y = WH+.3
    while y < RY+.1: k.box(WD, lx, y, lz, .64 if sx[0] else .06, .06, .64 if sx[1] else .06); y += .36
    # koseye mesale halkalari yerine demir kusak
    return k, k.build(name)
def parmaklik():
    k = Kit(M, .4); w, h = 1.66, 2.42 # ustten asagi: y 0 .. -h
    for i in range(7):
        x = -w/2+.05+i*(w-.1)/6; k.box(IR, x, -h/2+.09, 0, .065, h-.18, .065, skip='t'); P = [(x-.045, -.045), (x+.045, -.045), (x+.045, .045), (x-.045, .045)]
        k.prism(IR, [(x, 0)]*4, -h, -h+.2, P)
    for i in range(6): k.box(IR, 0, -.12-i*(h-.5)/5, 0, w, .06, .09)
    return k, k.build('Castle_Iron_Grille')
L = []
L.append(burc('Castle_Burc_Duz', kenar(0, 3.5, 3.5, 3.5), (0, 2), (0, -2.1), (0, 1), sl=(1, 3)))
L.append(burc('Castle_Burc_150', kenar(30, 3.5, 3.5, 3.4), (0, 3), (0, -2.1), (0, 1), sl=(1, 2, 4)))
L.append(burc('Castle_Burc_Duz_Demir', kenar(0, 3.5, 3.5, 3.5), (0, 2), (0, -2.1), (0, 1), iron=True, sl=(1, 3)))
L.append(burc('Castle_Burc_150_Demir', kenar(30, 3.5, 3.5, 3.4), (0, 3), (0, -2.1), (0, 1), iron=True, sl=(1, 2, 4)))
L.append(burc('Castle_Burc_120', kenar(60, 3.5, 3.5, 3.4), (0, 3), (0, -2.1), (0, 1), sl=(1, 2, 4)))
L.append(burc('Castle_Burc_120_Demir', kenar(60, 3.5, 3.5, 3.4), (0, 3), (0, -2.1), (0, 1), iron=True, sl=(1, 2, 4)))
L.append(burc('Castle_Burc_90', kenar(90, 3.5, 3.5, 3.4), (0, 3), (0, -2.1), (0, 1), sl=(1, 2, 4)))
L.append(burc('Castle_Burc_90_Demir', kenar(90, 3.5, 3.5, 3.4), (0, 3), (0, -2.1), (0, 1), iron=True, sl=(1, 2, 4)))
L.append(burc('Castle_Burc_On', [(1, 0, 2.9), (0, 1, 1.9), (-1, 0, 2.9), (0, -1, 1.9)], (3,), (1.4, .95), (0, -1), iron=True, sl=(1,)))
L.append(parmaklik())
export([o for _, o in L], f'{OUT}/Castle_Burclar.glb'); print('## Castle_Burclar', os.path.getsize(f'{OUT}/Castle_Burclar.glb')//1024, 'KB', [(o.name, k.tri) for k, o in L])
if 'resim' in A:
    stage(); D = {o.name: o for _, o in L}
    for o in D.values(): o.hide_render = True
    def goster(n, x=0, z=0, y=0): o = D[n]; o.hide_render = False; o.location = (x, -z, y)
    goster('Castle_Burc_Duz', -11); goster('Castle_Burc_150'); goster('Castle_Burc_120_Demir', 11); goster('Castle_Burc_On', 21)
    g = D['Castle_Iron_Grille']; h = math.radians(30)
    for x, z, ry in ((11+math.cos(h)*3.34, -math.sin(h)*3.34, math.pi/2+h), ): 
        o = g.copy(); o.hide_render = False; bpy.context.scene.collection.objects.link(o); o.location = (x, -z, WH+DH); o.rotation_euler = (0, 0, ry)
    shot(f'{OUT}/burc_dis.png', (5, 6, 0), (-.25, .42, 1), 40, 38, (1500, 800))
    shot(f'{OUT}/burc_ic.png', (5, 6, 0), (.45, .62, -1), 40, 38, (1500, 800))
    shot(f'{OUT}/burc_kapi.png', (13, 9, -1), (1, .25, -.55), 11, 32, (1100, 800))
