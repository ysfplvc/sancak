# SANCAK - KUSATMA SETI: kule, kopru, kocbasi, mancinik, merdiven, kalkan duvari, siper, sepet, cadirlar, ates
# blender -b --factory-startup -P blender/kusatma.py -- <cikti klasoru> [resim]     (yuzu sura bakan yon +z)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
A = sys.argv[sys.argv.index('--')+1:]; OUT = A[0]; os.makedirs(OUT, exist_ok=True)
reset(); L = []; R = random.Random(41); P2 = math.pi/2; U = lambda a, b: R.uniform(a, b)
M = donor('Prop_Supply_Wagon', ['Mat_Wood_Timber', 'Mat_Wood_Dark', 'Mat_Iron_Dark', 'Mat_Fabric_Neutral', 'Mat_Hay_Straw'])
M.update(donor('Bandit_Hideout_Forest', ['Mat_Tent_Brown', 'Mat_Tent_Dark', 'Mat_Camp_Dirt', 'Mat_Wood_Weathered'])); M.update(donor('Castle_Keep', ['Mat_Stone_Trim', 'Mat_Ember_Glow'])); M.update(donor('City_Barracks', ['Mat_Faction_Accent']))
for n, m in M.items(): m.name = n
M['Mat_Rope'] = plain('Mat_Rope', (.44, .35, .21)); M['Mat_Pit'] = plain('Mat_Pit', (.085, .06, .04)); M['Mat_Soot'] = plain('Mat_Soot', (.03, .03, .032), .7)
WT, WD, WW, IR, FA, HY, HD, DT, ST, EM, AC, RO, PT, SO = 'Mat_Wood_Timber', 'Mat_Wood_Dark', 'Mat_Wood_Weathered', 'Mat_Iron_Dark', 'Mat_Fabric_Neutral', 'Mat_Hay_Straw', 'Mat_Tent_Brown', 'Mat_Camp_Dirt', 'Mat_Stone_Trim', 'Mat_Ember_Glow', 'Mat_Faction_Accent', 'Mat_Rope', 'Mat_Pit', 'Mat_Soot'
WH = 7.2; H2 = 'Mat_Tent_Dark'

class K2(Kit):
    def cyl(s, mat, p, q, r0, r1=None, n=8, cap=None, rot=.2):
        """p -> q yuvarlak kereste / sirik (r1: q ucundaki yaricap)"""
        p, q = V(p), V(q); d = (q-p).normalized(); r1 = r0 if r1 is None else r1
        a = d.cross(UP) if abs(d.y) < .95 else V((1, 0, 0)); a.normalize(); b = a.cross(d); C = [(math.cos(rot+i*TAU/n), math.sin(rot+i*TAU/n)) for i in range(n)]
        A_ = [p+a*x*r0+b*y*r0 for x, y in C]; B_ = [q+a*x*r1+b*y*r1 for x, y in C]; c = (p+q)/2
        for i in range(n):
            j = (i+1) % n; s.face(mat, [A_[i], A_[j], B_[j], B_[i]] if r1 > .001 else [A_[i], A_[j], q], c, d)
        if r0 > .001: s.face(cap or mat, A_, c, a)
        if r1 > .001: s.face(cap or mat, B_, c, a)
    def bag(s, p, w=.09, n=3, ax='y', r=.2):
        """ek yerinde halat sargisi: ust uste ince halkalar"""
        for i in range(n):
            o = (i-(n-1)/2)*w*.62; q = V(p)
            if ax == 'y': s.box(RO, q.x, q.y+o, q.z, r*2, w*.55, r*2, ry=.02*i, skip='')
            elif ax == 'z': s.box(RO, q.x, q.y, q.z+o, r*2, r*2, w*.55)
            else: s.box(RO, q.x+o, q.y, q.z, w*.55, r*2, r*2)
    def ip(s, p, q, r=.022): s.cyl(RO, p, q, r, n=4)
    def taslar(s, cx, cz, r, n, y=0., rr=(.16, .26), mat=ST):
        for i in range(n): a = i*TAU/n; s.tas(cx+math.cos(a)*r, y+.09, cz+math.sin(a)*r, U(*rr), mat)
    def tas(s, x, y, z, r, mat=ST):
        """yuvarlakca tas: bozulmus ikozahedron"""
        t = (1+5**.5)/2; Q = [V(v).normalized()*r*U(.86, 1.1) for v in [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]]
        for f in [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]:
            s.face(mat, [V((x, y, z))+Q[i] for i in f], (x, y, z))
    def teker(s, x, y, z, r, w=.2, on=1):
        """dolu kuşatma tekeri: kalas disk, demir cember, gobek, iki yuzunde takviye"""
        s.cyl(WT, (x-w/2, y, z), (x+w/2, y, z), r, n=18); s.cyl(IR, (x-w*.3, y, z), (x+w*.3, y, z), r+.03, n=18)
        s.cyl(WD, (x-w/2-.1, y, z), (x+w/2+.1, y, z), r*.26, n=10); s.cyl(IR, (x-w/2-.13, y, z), (x+w/2+.13, y, z), r*.11, n=6)
        for q in (-1, 1):
            for a in (.5, .5+P2):
                d = V((0, math.cos(a), math.sin(a)))*r*.86; c = V((x+q*(w/2+.02), y, z)); s.beam(WD, c-d, c+d, .05 if abs(d.y) < 9 else 0, r*.2)
    def kalas(s, mat, x, y0, y1, z0, z1, t=.07, taper=None):
        s.bx(mat, x-t/2, x+t/2, y0, y1, z0, z1)
    def post(s, O, tx, ty, tz, u, v, nx):
        """deri: O merkezli, u (en) ve v (boy) yonunde kenarlari duzensiz, hafif kabarik deri parcasi"""
        O, u, v, nn = V(O), V(u), V(v), V(nx); g = 3; H = []; mt = H2 if R.random() < .68 else HD; O += nn*U(0, .05)
        for j in range(g+1):
            row = []
            for i in range(g+1):
                a, b = i/g-.5, j/g-.5; k = (1-(2*a)**2)*(1-(2*b)**2)
                e = V((0, 0, 0))
                if i in (0, g): e += u*U(-.09, .06)
                if j == g: e += v*U(-.16, .06)
                if j == 0: e += v*U(-.02, .02)
                row.append(O+u*a+v*b+e+nn*(.05+.07*k))
            H.append(row)
        for j in range(g):
            for i in range(g): q = [H[j][i], H[j][i+1], H[j+1][i+1], H[j+1][i]]; s.face(mt, q, sum(q, V((0, 0, 0)))/4-nn*5, v)
    def bitir(s, name, aci=38):
        o = s.build(name); me = o.data
        import bmesh
        b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0008); b.to_mesh(me); b.free()
        me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(aci)); L.append((s, o)); return o

def sivri(k, mat, p, q, r):
    """ucu sivriltilmis kazik"""
    p, q = V(p), V(q); m = q-(q-p).normalized()*r*4.2; k.cyl(mat, p, m, r*1.05, r*.95, n=7); k.cyl(WT, m, q, r*.95, .0, n=7)

# ================= KUSATMA KULESI (kopru kati WH+.15) =================
k = K2(M); BK, TH = WH+.15, 9.95; F = [1.05, 4.2, BK, TH]; w = lambda y: 2.1-(y-.8)*.028 # yukari dogru hafif daralir
for sx in (-1, 1): k.box(WD, sx*1.72, .82, 0, .42, .42, 5.0)
for z in (-2.3, -.45, 1.0, 2.3): k.box(WD, 0, .82, z, 3.9, .34, .34)
for z in (-1.55, 0, 1.55):
    k.cyl(IR, (-2.2, .64, z), (2.2, .64, z), .08, n=6)
    for sx in (-1, 1): k.teker(sx*2.2, .64, z, .64, .22)
for sx in (-1, 1):
    for z in (-1, 1): k.beam(WD, (sx*w(.8), .9, z*w(.8)), (sx*w(11), 11.15, z*w(11)), .32)
    k.beam(WD, (sx*w(.8), .9, .25), (sx*w(TH), TH, .25), .24)
    for i in range(3): # capraz destekler
        y0, y1 = F[i]+.1, F[i+1]-.1; x0, x1 = sx*(w(y0)+.13), sx*(w(y1)+.13)
        k.beam(WD, (x0, y0, -w(y0)), (x1, y1, .25), .1, .2); k.beam(WD, (x0, y1, .25), (x1, y0, w(y0)), .1, .2)
    y = 1.12 # yan kaplama: enine kalaslar, aralarinda ince bosluk
    while y < TH-.1:
        h = U(.34, .46); h = min(h, TH-y); W = w(y+h/2); yk = 5.4 < y+h/2 < 6.0 # okcu yarigi
        for a, b in ([(-W+.12, -.45), (.75, W-.12)] if yk else [(-W+U(0, .1), W-U(0, .1))]): k.bx(R.choice([WW, WT, WT]), sx*(W-.05)-.035, sx*(W-.05)+.035, y, y+h-.03, a, b, rz=0)
        y += h
for i, y in enumerate(F): # katlar
    W = w(y)-.12
    if i < 3:
        z = -.6
        while z < W-.05: d = min(U(.34, .44), W-z); k.bx(WT, -W, W, y-.1, y, z, z+d-.02); z += d # doseme kalaslari
        for sx in (-1, 1): k.bx(WT, *sorted((sx*1.46, sx*W)), y-.1, y, -W, -.62)
        k.box(WD, 0, y-.2, -.52, 2*W, .2, .16)
    else:
        z = -W
        while z < W-.05: d = min(U(.36, .46), W-z); k.bx(WT, -W, W, y-.12, y, z, z+d-.02); z += d
        for x in (-1.1, 0, 1.1): k.box(WD, x, y-.22, 0, .18, .2, 2*W)
    for q in (-1, 1):
        k.box(WD, 0, y-.14, q*w(y), 2*w(y)+.3, .24, .22)
        k.box(WD, q*w(y), y-.14, 0, .22, .24, 2*w(y)+.3)
# on yuz: kalas kaplama + islak ham deriler, ustte kopru agzi
y = 1.12
while y < BK-.25: h = min(U(.34, .46), BK-.2-y); W = w(y); k.bx(WW, -W+.05, W-.05, y, y+h-.03, W-.08, W-.01); y += h
for j in range(4):
    for i in range(3): y = 6.35-j*1.42; k.post(((i-1)*1.27+U(-.08, .08), y+U(-.05, .05), w(y)+.0+.02*(j % 2)), 0, 0, 0, (1.42+U(-.05, .1), 0, 0), (0, -1.62, 0), (0, 0, 1))
for x in (-1.32, 1.32): k.box(WD, x, BK+1.15, w(8.5), .2, 2.5, .24)
k.box(WD, 0, BK+2.28, w(9.5), 3.6, .24, .26)
for sx in (-1, 1):
    x0, x1 = sorted((sx*1.42, sx*1.82)); k.bx(WW, x0, x1, BK, TH-.1, w(8.5)-.06, w(8.5))
# arka: ust kat korkulugu ve perdesi (merdiven agzi acik)
y = TH-1.0
while y < TH-.1: h = min(U(.3, .4), TH-.08-y); k.bx(WW, -1.8, 1.8, y, y+h-.03, -w(9.5)+.02, -w(9.5)+.09); y += h
k.box(WD, 0, BK+1.02, -w(8.4), 3.7, .12, .12)
# yan yana iki merdiven
for x in (-.82, .82):
    for q in (-.31, .31): k.cyl(WT, (x+q, .05, -.72), (x+q, BK+1.0, -.72), .05, n=6)
    y = .36
    while y < BK-.1: k.cyl(WW, (x-.35, y, -.72), (x+.35, y, -.72), .034, n=5); y += .36
# tepe siperi: disli tahta korkuluk
for q in range(4):
    with k.at(0, 0, 0, q*P2):
        W = w(TH)+.02
        for i in range(9):
            x = (i-4)*(2*W-.2)/9; h = 1.12 if i % 2 == 0 else .62; k.box(WW if i % 3 else WT, x, TH+h/2-.06, W, (2*W-.2)/9-.02, h+U(-.03, .04), .08)
        k.box(WD, 0, TH+.32, W-.09, 2*W, .14, .1)
for sx in (-1, 1):
    for z in (-1, 1):
        for y in (BK-.1, 4.1): k.bag((sx*w(y), y, z*w(y)), r=.2)
for sx in (-1, 1): # sancaklar
    x = sx*(w(6.5)+.2); z0 = -1.15
    k.beam(WD, (x, 8.35, z0-.65), (x, 8.35, z0+.65), .08); k.face(AC, [(x, 8.33, z0-.55), (x, 8.33, z0+.55), (x+sx*.12, 5.9, z0+.55), (x+sx*.14, 5.45, z0), (x+sx*.12, 5.9, z0-.55)], (0, 6, z0), (0, 1, 0))
k.cyl(WT, (-w(10), TH, -w(10)), (-w(10), 13.6, -w(10)), .06, .035, n=6); a = -w(10)
for i in range(3): # flama
    z = lambda t: a-.02-t*1.5; e = lambda t: .1*math.sin(t*5)*t; t0, t1 = i/3, (i+1)/3; hh = lambda t: .42*(1-t*.8)
    k.face(AC, [(a+e(t0), 13.1+hh(t0), z(t0)), (a+e(t1), 13.1+hh(t1), z(t1)), (a+e(t1), 13.1-hh(t1), z(t1)), (a+e(t0), 13.1-hh(t0), z(t0))], None, (0, 1, 0))
k.bitir('Siege_Tower')
# asma kopru: menteşe orijinde, +z'ye uzanir (ust yuzu y=.0)
k = K2(M); z = .02
while z < 2.66: d = min(U(.26, .34), 2.7-z); k.bx(R.choice([WT, WW]), -1.17, 1.17, -.09, 0, z, z+d-.02); z += d
for x in (-.95, 0, .95): k.box(WD, x, -.17, 1.35, .2, .16, 2.7)
for z in (.5, 1.3, 2.1): k.box(WD, 0, .025, z, 2.2, .05, .08)
for x in (-1.14, 1.14):
    k.box(WD, x, .12, 1.35, .1, .24, 2.7)
    for z in (.6, 2.2): k.box(IR, x, .1, z, .13, .3, .1)
for x in (-.7, 0, .7): k.beam(IR, (x, -.12, 2.6), (x, -.1, 2.95), .07); k.beam(IR, (x, -.1, 2.93), (x, -.34, 2.98), .06) # sura takilan kancalar
for i in range(2): k.post(((i-.5)*1.12, -.26, 1.3), 0, 0, 0, (1.2, 0, 0), (0, 0, 2.3), (0, -1, 0))
k.bitir('Siege_Bridge')

# ================= KOCBASI (govde / tomruk / teker) =================
PH, RL, HZ = 2.75, 1.4, (-1.6, 1.4); k = K2(M)
for sx in (-1, 1):
    k.box(WD, sx*1.0, .78, 0, .3, .32, 6.3); k.box(WD, sx*1.02, 2.86, 0, .26, .24, 6.4)
    for z in (-2.85, -.95, .95, 2.85): k.box(WD, sx*1.02, 1.82, z, .24, 2.0, .24); k.bag((sx*1.02, 2.7, z), .07, 3, r=.15)
    k.beam(WT, (sx*1.12, 1.0, -2.75), (sx*1.12, 2.65, -1.05), .1, .17); k.beam(WT, (sx*1.12, 2.65, 1.05), (sx*1.12, 1.0, 2.75), .1, .17)
    for z in (-2.0, .3): k.cyl(WT, (sx*1.0, 1.15, z), (sx*1.62, 1.15, z), .055, n=6) # itme kollari
    y0, y1, x0, x1 = 2.72, 4.1, 1.55, .02; n = 5 # besik cati: bindirmeli kalaslar
    for i in range(n):
        a, b = i/n, (i+1.18)/n; p = lambda t, o: (sx*(x0+(x1-x0)*min(t, 1)), y0+(y1-y0)*min(t, 1)+o, 0)
        A_, B_ = p(a, .06), p(b, .0); e = U(-.08, .08); k.slab(WW if i % 2 else WT, [(A_[0], A_[1], -3.35+e), (A_[0], A_[1], 3.35+e), (B_[0], B_[1], 3.35+e), (B_[0], B_[1], -3.35+e)], .06)
    nn = V((sx*(y1-y0), 1.53, 0)).normalized(); d = V((-sx*1.53, y1-y0, 0)).normalized()
    for i in range(4): k.post((sx*.86, 3.41, -2.35+i*1.57+U(-.06, .06)), 0, 0, 0, (0, 0, 1.72+U(-.1, .1)), d*-1.75, nn) # islak deriler
    for z in (-3.1, -1.05, 1.05, 3.1): k.beam(WD, (sx*1.6, 2.86, z), (sx*.02, 4.27, z), .1, .08) # cati cıtalari
    for z in (-3.28, 3.28): k.beam(WD, (sx*1.5, 2.72, z), (0, 4.07, z), .14, .16)
for z in (-2.85, -.95, .95, 2.85): k.box(WD, 0, .78, z, 2.1, .26, .26)
for z in HZ: k.box(WD, 0, PH+.02, z, 2.2, .3, .3); k.bag((-.2, PH, z), .07, 3, 'x', .18); k.bag((.2, PH, z), .07, 3, 'x', .18)
for z in (-3.28, 3.28): k.box(WD, 0, 2.86, z, 2.2, .2, .18)
k.cyl(WD, (0, 4.2, -3.5), (0, 4.2, 3.5), .11, n=7)
for z in (-2.1, 0, 2.1): k.cyl(IR, (-1.25, .56, z), (1.25, .56, z), .08, n=6)
for q in (-1, 1): # alinliklar: tahta; onde sahibin renginde kucuk arma
    for i in range(3): a, b = i/3, (i+1)/3; y = lambda t: 2.9+1.1*t; x = lambda t: 1.22*(1-t)+.02; k.face(WW, [(-x(a), y(a), q*3.24), (x(a), y(a), q*3.24), (x(b), y(b)-.02, q*3.24), (-x(b), y(b)-.02, q*3.24)], (0, 3, 0), (1, 0, 0))
k.face(AC, [(0, 3.72, 3.39), (.26, 3.5, 3.39), (.2, 3.16, 3.39), (0, 2.96, 3.39), (-.2, 3.16, 3.39), (-.26, 3.5, 3.39)], (0, 3, 0))
k.bitir('Siege_Ram')
k = K2(M); k.cyl(WW, (0, 0, -3.35), (0, 0, 2.3), .35, .3, n=12, cap=WT) # tomruk (sarkac merkezi orijin)
for z in (-3.0, HZ[0], HZ[1], 2.1): k.cyl(IR, (0, 0, z-.07), (0, 0, z+.07), .385 if z < 0 else .35, n=12)
for z in (-2.3, -.6, .5): k.bag((0, 0, z), .08, 4, 'z', .28)
k.cyl(IR, (0, 0, 2.2), (0, 0, 2.62), .34, .3, n=10); k.cyl(IR, (0, 0, 2.62), (0, -.04, 3.0), .3, .17, n=10) # koc basi
for sx in (-1, 1): # boynuzlar
    pr = None
    for i in range(8):
        a = i/7*4.6; r = .25-.018*i; p = V((sx*(.26+.02*i), .1+math.sin(a+1.3)*r, 2.42-math.cos(a+1.3)*r))
        if pr is not None: k.cyl(IR, pr, p, .085-.009*(i-1), .085-.009*i, n=6)
        pr = p
k.bitir('Siege_Ram_Log')
k = K2(M); k.teker(0, 0, 0, .57, .19); k.bitir('Siege_Wheel')
k = K2(M); n = 7 # zincir: orijinden asagi RL
for i in range(n):
    y = -(i+.5)*RL/n; h = RL/n+.05; a = (.055, .02) if i % 2 else (.02, .055)
    for q in (-1, 1): k.box(IR, (q*.05 if i % 2 else 0), y, (0 if i % 2 else q*.05), .028, h, .028)
    for q in (-1, 1): k.box(IR, 0, y+q*(h/2-.014), 0, .13 if i % 2 else .028, .028, .028 if i % 2 else .13)
k.bitir('Siege_Chain')

# ================= MANCINIK (karsi agirlikli) =================
CP, LA, SA = 3.3, 3.8, 1.3; k = K2(M)
for sx in (-1, 1):
    k.box(WD, sx*1.12, .74, 0, .34, .36, 6.0); x = sx*.95
    for q in (-1, 1): k.beam(WD, (x+sx*.12, .85, q*1.95), (x, CP-.05, q*.06), .28); k.beam(WT, (x+sx*.1, 1.25, q*.35), (x+sx*.06, 2.2, q*.95), .14)
    k.beam(WT, (x, .85, 0), (x, CP-.1, 0), .22); k.box(WT, x+sx*.16, 1.85, 0, .1, .2, 2.7)
    k.beam(WT, (sx*2.0, .72, 0), (x+sx*.06, 2.7, 0), .18); k.box(WD, sx*1.65, .66, 0, .95, .22, .3) # yan payanda
    k.box(IR, x, CP, 0, .34, .34, .46); k.bag((x, CP-.32, 0), .08, 4, r=.2)
    for z in (-1.9, 1.9): k.cyl(IR, (sx*.7, .57, z), (sx*1.5, .57, z), .08, n=6)
    k.beam(WD, (sx*.85, .85, -2.75), (sx*.85, 1.45, -2.35), .18); k.beam(WD, (sx*.85, .85, -1.95), (sx*.85, 1.45, -2.35), .18)
    for i in range(3): a = i*math.pi/3; d = V((0, math.sin(a), math.cos(a)))*.62; c = V((sx*1.08, 1.2, -2.35)); k.beam(WT, c-d, c+d, .07) # vinc kollari
for z in (-2.85, -.95, .95, 2.85): k.box(WD, 0, .74, z, 2.2, .28, .3)
for z in (-1.2, 1.2): k.box(WT, 0, 1.5, z, 1.9, .15, .15)
k.cyl(IR, (-1.2, CP, 0), (1.2, CP, 0), .12, n=10); k.cyl(WT, (-1.05, 1.2, -2.35), (1.05, 1.2, -2.35), .15, n=10)
for i in range(5): k.box(RO, -.25+i*.12, 1.2, -2.35, .09, .37, .37, rx=.4)
for x in (-.3, 0, .3): k.box(WW, x, .9, -1.7, .27, .06, 2.5)
for x in (-.46, .46): k.box(WD, x, .96, -1.7, .07, .2, 2.5)
k.bitir('Siege_Cat')
k = K2(M) # kol: mil orijinde, uzun uc -z
k.cyl(WT, (0, 0, -.2), (0, 0, -LA), .2, .1, n=9); k.cyl(WT, (0, 0, -.2), (0, 0, SA+.15), .2, .19, n=9); k.cyl(WW, (0, .23, .5), (0, .17, -LA*.62), .1, .06, n=7)
for z in (-LA+.25, -.42, .42, SA-.2): k.cyl(IR, (0, 0, z-.05), (0, 0, z+.05), .22 if z > -1 else .125, n=9)
for z in (-1.0, -1.7, -2.3): k.bag((0, .06, z), .07, 5, 'z', .2-.03*abs(z+1))
k.beam(IR, (0, 0, -LA+.05), (0, .05, -LA-.3), .06); k.bitir('Siege_Cat_Arm')
k = K2(M) # karsi agirlik sandigi: orijinden asilir
for sx in (-1, 1): k.box(IR, sx*.3, -.3, 0, .07, .75, .12); k.box(IR, sx*.3, 0, 0, .1, .22, .22)
a, b = [(-.6, -.55), (.6, -.55), (.6, .55), (-.6, .55)], [(-.72, -.68), (.72, -.68), (.72, .68), (-.72, .68)]
k.prism(WT, a, -1.65, -.66, b, bot=WD); k.prism(PT, [(x*.93, z*.93) for x, z in b], -.8, -.72, top=PT)
for y, t in ((-1.5, .03), (-.78, .02)): 
    f = (y+1.65)/.99
    for sx in (-1, 1): k.box(IR, sx*(.6+.12*f+t), y, 0, .05, .1, 1.2+.26*f); k.box(IR, 0, y, sx*(.55+.13*f+t), 1.3+.24*f, .1, .05)
for sx in (-1, 1):
    for sz in (-1, 1): k.beam(WD, (sx*.61, -1.68, sz*.56), (sx*.73, -.62, sz*.69), .13)
for i in range(9): k.tas((i % 3-1)*.4+U(-.05, .05), -.66+U(-.03, .08), (i//3-1)*.38, U(.2, .27))
k.bitir('Siege_Cat_Box')

# ================= SUR MERDIVENI (boy 8.17, 15 derece yatik kurulur) =================
k = K2(M); LL = (WH+.7)/math.cos(.26)
for q in (-1, 1): k.cyl(WT, (q*.46, 0, 0), (q*.4, LL, 0), .07, .05, n=7); k.beam(IR, (q*.4, LL-.1, 0), (q*.4, LL+.1, .3), .05); k.beam(IR, (q*.4, LL+.1, .28), (q*.4, LL-.15, .4), .045); sivri(k, IR, (q*.46, .1, 0), (q*.46, -.12, 0), .05)
y = .36
while y < LL-.15: t = .46-.06*y/LL; k.cyl(WW, (-t-.09, y, .02), (t+.09, y, .02), .036, n=6); y += .36
for y in (1.8, 4.32, 6.84): 
    for q in (-1, 1): k.bag((q*(.46-.06*y/LL), y, 0), .06, 3, r=.085)
k.bitir('Siege_Ladder')

# ================= TEKERLEKLI KALKAN DUVARI =================
k = K2(M); an = -.2; c, s_ = math.cos(an), math.sin(an); pt = lambda y, z: (y*c-z*s_+.28, y*s_+z*c+.35) # (yerel y, z) -> dunya
x = -1.65; i = 0
while x < 1.6:
    d = min(U(.27, .35), 1.66-x); h = 2.05+U(-.07, .07); g = [(-.95, -.05), (.05, .95)][0:0]
    for a, b in ([(0, 1.18), (1.48, h)] if i in (3, 7) else [(0, h)]): (ya, za), (yb, zb) = pt(a, 0), pt(b, 0); k.beam(R.choice([WT, WW, WW]), (x+d/2, ya, za), (x+d/2, yb, zb), .08 if 0 else d-.02, .08)
    x += d; i += 1
for y in (.28, 1.02, 1.72): (a, b) = pt(y, -.09); k.box(WD, 0, a, b, 3.36, .15, .1, rx=an)
for x in (-.85, .4): (a, b) = pt(.62, .05); k.post((x, a+.0, b), 0, 0, 0, (1.1, 0, 0), (0, -.95*c, -.95*s_), (0, .2, 1))
for sx in (-1, 1):
    a, b = pt(1.75, -.1); k.beam(WD, (sx*1.15, a, b), (sx*1.15, .3, -1.0), .13); k.box(WD, sx*1.15, .34, -.3, .16, .16, 1.55); k.teker(sx*1.5, .36, -.1, .36, .13)
k.cyl(IR, (-1.6, .36, -.1), (1.6, .36, -.1), .05, n=6); k.box(WT, 0, .36, -.98, 2.5, .1, .12)
k.bitir('Siege_Mantlet')

# ================= SEPET SIPER =================
k = K2(M); n = 12
for j in range(6): # orgu: bir ice bir disa kivrilan halkalar
    for i in range(n):
        a0, a1 = i*TAU/n, (i+1)*TAU/n; r = lambda q, y: .5+.035*math.sin(y*2.4)+(.028 if (q+j) % 2 else -.02); y0, y1 = j*.19, j*.19+.185
        k.face(WW, [(math.cos(a0)*r(i, y0), y0, math.sin(a0)*r(i, y0)), (math.cos(a1)*r(i+1, y0), y0, math.sin(a1)*r(i+1, y0)), (math.cos(a1)*r(i+1, y0), y1, math.sin(a1)*r(i+1, y0)), (math.cos(a0)*r(i, y0), y1, math.sin(a0)*r(i, y0))], (0, y0, 0), (math.sin(a0), .01, -math.cos(a0)))
for i in range(0, n, 2): a = i*TAU/n; k.cyl(WD, (math.cos(a)*.5, 0, math.sin(a)*.5), (math.cos(a)*.52, 1.3+U(-.05, .08), math.sin(a)*.52), .03, .02, n=5)
for i in range(n): a0, a1 = i*TAU/n, (i+1)*TAU/n; k.face(DT, [(math.cos(a0)*.5, 1.1, math.sin(a0)*.5), (math.cos(a1)*.5, 1.1, math.sin(a1)*.5), (0, 1.3, 0)], (0, 0, 0))
k.bitir('Siege_Gabion')

# ================= SIPER HENDEGI (orijin: carpisma kutusunun ortasi) =================
def siper(ad, LN):
    k = K2(M); nx = round(LN/.55); H = {}; pr = [(-.05, .8), (.28, .93), (.72, .66), (1.2, .3), (1.72, -.03)]
    for i in range(nx+1):
        x = -LN/2+LN*i/nx; e = min(1, min(i, nx-i)/1.6); e = e*(2-e)
        for j, (z, y) in enumerate(pr): H[i, j] = V((x+(U(-.1, .1) if 0 < i < nx else 0), max(-.03, (y*(.25+.75*e))+(U(-.02, .1) if j < 4 else 0)), z+(U(-.09, .09) if 0 < j else 0)*1.0))
    for i in range(nx):
        for j in range(4): q = [H[i, j], H[i+1, j], H[i+1, j+1], H[i, j+1]]; k.face(DT, q, sum(q, V((0, 0, 0)))/4-V((0, 3, 1)))
        q = [V((H[i, 0].x, -.03, -.06)), V((H[i+1, 0].x, -.03, -.06)), H[i+1, 0], H[i, 0]]; k.face(DT, q, (0, .3, .6))
    for i in (0, nx): k.face(DT, [H[i, j] for j in range(5)]+[V((H[i, 0].x, -.03, -.05))], (0, 0, .6))
    for mat, y, b, r in ((DT, .02, -1.78, .09), (PT, .04, -1.42, .08)): # kazilmis toprak ve golgeli dip: kenarlari duzensiz
        X = [-LN/2+(.0 if mat == DT else .3)+(LN-(.0 if mat == DT else .6))*i/nx for i in range(nx+1)]; Z = [b+U(-r, r)+(.25 if i in (0, nx) else 0) for i in range(nx+1)]
        for i in range(nx): k.face(mat, [(X[i], y, Z[i]), (X[i+1], y, Z[i+1]), (X[i+1], y, -.08), (X[i], y, -.08)], (0, -9, 0))
    m = max(2, round((LN-.4)/2.1))
    for j in range(m): # on duvar: tahta istinat (hendegin icinden gorunur)
        x0, x1 = -LN/2+.2+(LN-.4)*j/m, -LN/2+.2+(LN-.4)*(j+1)/m
        for y in (.02, .27, .52): k.bx(R.choice([WW, WT]), x0+.01, x1-.01+U(-.02, .04), y, y+.235+U(-.01, .02), -.14, -.07)
        for x in ((x0, x1) if j == m-1 else (x0,)): k.cyl(WD, (x, 0, -.2), (x+U(-.03, .03), .98+U(-.08, .1), -.2), .06, .05, n=6)
    for i in range(round(LN/.9)): x = -LN/2+.3+i*.9; k.tas(x+U(-.2, .2), .02, -1.6+U(-.06, .06), U(.1, .2), DT) # arka kenarda atilmis toprak
    n = round(LN/.85) # one dogru yatik sivri kaziklar
    for i in range(n): x = -LN/2+.45+(LN-.9)*i/(n-1)+U(-.12, .12); sivri(k, WD, (x-U(-.1, .1), .2, .85), (x+U(-.16, .16), 1.12+U(-.1, .14), 1.82+U(-.08, .02)), .062)
    for i in range(max(2, round(LN/4))): # cali demetleri
        x = -LN/2+1.2+(LN-2.4)*i/max(1, round(LN/4)-1)+U(-.3, .3); a = U(-.12, .12)
        for q, (oy, oz) in enumerate(((0, 0), (.02, .19), (.16, .09))): p = V((math.cos(a), 0, math.sin(a)))*.8; o = V((x, .98+oy, .16+oz)); k.cyl(WW, o-p, o+p, .11, .1, n=6)
        for t in (-.4, .4): k.box(RO, x+t, 1.03, .25, .06, .36, .42, ry=-a)
    x = LN*.18; k.cyl(WT, (x, .06, -1.2), (x+.35, 1.2, -.3), .025, n=5); k.box(IR, x-.03, .1, -1.27, .2, .3, .04, rx=.6) # kurek
    k.bitir(ad, 50)
siper('Siege_Trench_L', 13.5); siper('Siege_Trench_S', 8.)

# ================= CADIRLAR =================
def bez(k, Q, nu, nv, sark, mat=FA, gr=(0, 1, 0)):
    """dort kose arasinda gerilmis, sarkan bez. sark(u, v) -> yer degistirme"""
    a, b, c, d = [V(p) for p in Q]; H = [[(a*(1-u)+b*u)*(1-v)+(d*(1-u)+c*u)*v+V(sark(u, v)) for u in [i/nu for i in range(nu+1)]] for v in [j/nv for j in range(nv+1)]]
    for j in range(nv):
        for i in range(nu): k.face(mat, [H[j][i], H[j][i+1], H[j+1][i+1], H[j+1][i]], None, gr)
def halat(k, p, q): k.ip(p, q); k.cyl(WD, V(q)-V((0, .05, 0)), V(q)+V((U(-.04, .04), .2, U(-.04, .04))), .03, .022, n=5)
def cadir(ad, W, D, RH, EH=.55):
    """besik cadir: agzi +z"""
    k = K2(M); d = D/2
    for sx in (-1, 1):
        s1 = lambda u, v, sx=sx: (-sx*.16*math.sin(v*math.pi)*(1-.3*abs(2*u-1)), -.1*math.sin(u*math.pi)*(1-v)-.12*math.sin(v*math.pi), 0)
        bez(k, [(0, RH, -d), (0, RH, d), (sx*W, EH, d), (sx*W, EH, -d)], 6, 5, s1) # cati yuzu
        bez(k, [(sx*W, EH, -d), (sx*W, EH, d), (sx*(W+.06), .02, d), (sx*(W+.06), .02, -d)], 6, 1, lambda u, v: (0, 0, 0)) # yan duvar
        n = 9
        for i in range(n): # sacak disleri
            z0, z1 = -d+D*i/n, -d+D*(i+1)/n; x = sx*(W+.03); k.face(AC if i % 2 else FA, [(x, EH+.05, z0), (x, EH+.05, z1), (x+sx*.05, EH-.17, z1-.05), (x+sx*.06, EH-.25, (z0+z1)/2), (x+sx*.05, EH-.17, z0+.05)], None, (0, 1, 0))
        bez(k, [(0, RH, -d), (sx*W, EH, -d), (sx*W, .02, -d-.02), (0, .02, -d-.05)], 3, 4, lambda u, v: (0, 0, -.05*math.sin(v*math.pi))) # arka
        # on kanatlar: yana cekilip baglanmis
        bez(k, [(0, RH, d), (sx*W, EH, d), (sx*W, .02, d+.02), (sx*W*.56, .02, d+.3)], 3, 5, lambda u, v, sx=sx: (sx*.36*math.sin(v*math.pi*.9)*(1-u)*W/2, 0, .12*math.sin(u*math.pi*2)*v))
        k.box(RO, sx*W*.62, 1.02, d+.16, .3, .05, .2)
        for z in (-d+.1, 0, d-.1): halat(k, (sx*(W+.02), EH+.03, z), (sx*(W+.85), .0, z*1.12))
    for z in (-d-.04, d+.04): k.cyl(WD, (0, 0, z), (0, RH+.28, z), .06, .05, n=7); k.cyl(IR, (0, RH+.28, z), (0, RH+.45, z), .035, 0, n=5)
    k.cyl(WD, (0, RH-.04, -d-.2), (0, RH-.04, d+.2), .05, n=6)
    for q in (-1, 1): halat(k, (0, RH+.1, q*(d+.05)), (.25*q, 0, q*(d+1.35)))
    k.face(HY, [(-W+.1, .03, -d+.1), (W-.1, .03, -d+.1), (W-.1, .03, d-.1), (-W+.1, .03, d-.1)], (0, -9, 0))
    for sx in (-1, 1): k.box(HD, sx*W*.58, .14, -.35, .72, .2, 1.9, grain=(0, 0, 1)); k.box(FA, sx*W*.58, .27, -1.1, .55, .14, .32) # yataklar
    k.box(WT, 0, .22, -d+.5, .7, .42, .45); k.box(IR, 0, .24, -d+.5, .74, .06, .49)
    k.bitir(ad, 60)
cadir('Siege_Tent_A', 1.75, 4.4, 2.65); cadir('Siege_Tent_B', 1.5, 3.6, 2.25, .35)
# komutan otagi: yuvarlak, sivri kulahli, agzi +z
k = K2(M); n = 14; r0, r1, hw, hr = 2.45, 2.35, 1.95, 4.3; an = [(i+.5)*TAU/n+P2 for i in range(n)]
ap = {n-1}; p = lambda a, r, y: V((math.cos(a)*r, y, math.sin(a)*r))
for i in range(n):
    a0, a1 = an[i], an[(i+1) % n]+(TAU if i == n-1 else 0); pr = [(r1+.12, hw-.02), (1.5, 2.72), (.72, 3.48), (.07, hr)]
    for j in range(3): k.face(FA, [p(a0, *pr[j]), p(a1, *pr[j]), p(a1, *pr[j+1]), p(a0, *pr[j+1])], (0, 1, 0), (0, 1, 0))
    m = (a0+a1)/2; k.face(AC if i % 2 else FA, [p(a0, r1+.13, hw), p(a1, r1+.13, hw), p(a1-.03, r1+.17, hw-.26), p(m, r1+.18, hw-.4), p(a0+.03, r1+.17, hw-.26)], None, (0, 1, 0))
    if i not in ap: k.face(FA, [p(a0, r0, .02), p(a1, r0, .02), p(a1, r1, hw), p(a0, r1, hw)], (0, 1, 0), (0, 1, 0))
    if i % 2 == 0 and math.sin(a0) < .85: halat(k, p(a0, r1+.12, hw), p(a0, r1+1.35, 0)); k.cyl(WD, p(a0, r0-.05, 0), p(a0, r1-.05, hw), .04, n=5)
for sx in (-1, 1): # kapi kanatlari toplanmis
    a = P2+sx*TAU/n*.5; q0, q1 = p(a, r1, hw), p(a, r0, .02); g = V((sx*-.34, 0, .12)); bez(k, [q0, q0+g*1.3, q1+V((sx*.12, 0, .2)), q1], 2, 5, lambda u, v, sx=sx: (sx*.2*math.sin(v*math.pi)*u, 0, .06*math.sin(u*6)))
k.cyl(WD, (0, 0, 0), (0, hr+.7, 0), .08, .05, n=8); k.cyl(IR, (0, hr+.7, 0), (0, hr+.95, 0), .06, 0, n=6)
for i in range(3): t0, t1 = i/3, (i+1)/3; e = lambda t: .1*math.sin(t*5)*t; y = hr+.45; h = lambda t: .24*(1-t*.85); k.face(AC, [(t0*1.1+.05, y+h(t0), e(t0)), (t1*1.1+.05, y+h(t1), e(t1)), (t1*1.1+.05, y-h(t1), e(t1)), (t0*1.1+.05, y-h(t0), e(t0))], None, (0, 1, 0))
k.prism(HD, [(x*.98, z*.98) for x, z in ngon(2.3, 14)], .0, .035, top=HD); k.box(AC, 0, .05, .7, 1.1, .03, 2.4)
k.box(WT, 0, .8, -.9, 1.7, .08, .8); [k.box(WD, x, .4, z, .09, .78, .09) for x in (-.75, .75) for z in (-1.2, -.6)]; k.box(FA, .2, .85, -.9, .6, .02, .45, ry=.2) # harita masasi
k.box(HD, -1.45, .26, -.2, .8, .3, 1.8, grain=(0, 0, 1)); k.box(WT, 1.5, .3, -.4, .55, .55, .9); k.box(IR, 1.5, .32, -.4, .59, .07, .94)
k.bitir('Siege_Tent_Lord', 48)

# ================= KAMP ATESI, TAS YIGINI, KERESTE =================
k = K2(M); k.taslar(0, 0, .72, 9)
k.prism(PT, ngon(.62, 9), .0, .05, top=PT)
for i in range(5): a = i*TAU/5+.3; k.cyl(WD, (math.cos(a)*.6, .08, math.sin(a)*.6), (-math.cos(a)*.08, .34, -math.sin(a)*.08), .07, .06, n=6)
for i in range(4): a = i*1.7; k.prism(EM, [(x*.5+math.cos(a)*.17, z*.5+math.sin(a)*.17) for x, z in ngon(.26, 5)], .12, .5+.14*(i % 2), [(math.cos(a)*.1+x*.05, math.sin(a)*.1+z*.05) for x, z in ngon(.26, 5)])
for i in range(3): a = i*TAU/3+.5; k.cyl(WD, (math.cos(a)*1.0, 0, math.sin(a)*1.0), (-math.cos(a)*.08, 1.95, -math.sin(a)*.08), .04, .03, n=5)
k.bag((0, 1.82, 0), .06, 3, r=.09); k.ip((0, 1.8, 0), (0, 1.12, 0), .015)
for j, (ra, ya, rb, yb) in enumerate(((.12, .66, .3, .74), (.3, .74, .35, .93), (.35, .93, .29, 1.1))): k.prism(SO, ngon(ra, 10), ya, yb, ngon(rb, 10), bot=SO if j == 0 else None)
k.prism(HD, ngon(.29, 10), 1.04, 1.06, top=HD); k.bitir('Siege_Campfire')
k = K2(M); k.cyl(WW, (-.95, .24, 0), (.95, .24, 0), .24, .22, n=9, cap=WT); [k.beam(WD, (x, .0, q*.3), (x, .14, q*.16), .1) for x in (-.6, .6) for q in (-1, 1)]; k.bitir('Siege_Log_Seat')
k = K2(M)
for ly, m in ((0, 4), (1, 3), (2, 2)):
    for i in range(m):
        for j in range(max(1, m-1)): k.tas((i-(m-1)/2)*.62, .27+ly*.42, (j-(max(1, m-1)-1)/2)*.6, .31)
for x in (-1.35, 1.35): k.box(WD, x, .12, 0, .16, .24, 2.1)
k.bitir('Siege_Stones', 20)
k = K2(M)
for ly, m in ((0, 4), (1, 3), (2, 2)):
    for i in range(m): z = (i-(m-1)/2)*.42; k.cyl(R.choice([WW, WT]), (-1.6+U(-.12, .12), .22+ly*.36, z), (1.6+U(-.12, .12), .22+ly*.36, z), .2, .18, n=8, cap=WT)
for x in (-1.0, 1.0):
    for q in (-1, 1): k.cyl(WD, (x, 0, q*.92), (x, 1.0, q*.88), .055, n=6)
k.bitir('Siege_Timber')

export([o for _, o in L], f'{OUT}/Siege_Kit.glb'); print('## Siege_Kit', os.path.getsize(f'{OUT}/Siege_Kit.glb')//1024, 'KB', [(o.name, sum(len(p.vertices)-2 for p in o.data.polygons), len(o.data.materials)) for k, o in L])
if 'resim' in A:
    stage(); D = {o.name: o for _, o in L}
    for o in D.values(): o.hide_render = True
    def goster(n, x=0, z=0, y=0, ry=0, rx=0):
        o = D[n].copy(); o.hide_render = False; bpy.context.scene.collection.objects.link(o)
        o.matrix_world = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))) @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
    goster('Siege_Tower'); goster('Siege_Bridge', 0, 1.95, BK)
    goster('Siege_Tower', 8, 0, 0, math.pi); goster('Siege_Bridge', 8, -1.95, BK, math.pi, -P2)
    shot(f'{OUT}/k_kule.png', (4, 5.6, 0), (-.75, .22, 1), 25, 38, (1300, 1000))
    g = 40; goster('Siege_Ram', g); goster('Siege_Ram_Log', g, 0, PH-RL)
    for x in (-1, 1):
        for z in (-2.1, 0, 2.1): goster('Siege_Wheel', g+x*1.25, z, .57)
        for z in HZ: goster('Siege_Chain', g+x*.2, z, PH)
    goster('Siege_Cat', g+8); goster('Siege_Cat_Arm', g+8, 0, CP, 0, -.65); q = Matrix.Rotation(-.65, 3, 'X') @ V((0, 0, SA)); goster('Siege_Cat_Box', g+8, q.z, CP+q.y); goster('Siege_Stones', g+11.5, -2)
    for x in (-1, 1):
        for z in (-1.9, 1.9): goster('Siege_Wheel', g+8+x*1.45, z, .57)
    shot(f'{OUT}/k_arac.png', (g+4.5, 1.7, 0), (-.55, .3, 1), 17, 38, (1500, 850))
    g = 80; goster('Siege_Trench_S', g); goster('Siege_Mantlet', g-1.5, 5); goster('Siege_Gabion', g+4.6, .3); goster('Siege_Gabion', g+5.7, .3); goster('Siege_Ladder', g+3.5, 4, 0, 0, .26); goster('Siege_Timber', g+7, 4)
    shot(f'{OUT}/k_siper_on.png', (g+1, 1.2, 1.5), (-.4, .38, 1), 16, 38, (1500, 850)); shot(f'{OUT}/k_siper_arka.png', (g+1, .9, 1.5), (.35, .4, -1), 14, 38, (1500, 850))
    g = 130; goster('Siege_Tent_Lord', g, -2); goster('Siege_Tent_A', g-6.5, 0, 0, .25); goster('Siege_Tent_B', g+6, 0, 0, -.35); goster('Siege_Campfire', g, 4.5); goster('Siege_Log_Seat', g-2, 4.8, 0, 1.4); goster('Siege_Log_Seat', g+1.3, 6.1, 0, .7)
    shot(f'{OUT}/k_kamp.png', (g, 1.5, 1), (.1, .24, 1), 21, 38, (1500, 850)); shot(f'{OUT}/k_kamp2.png', (g-5.5, 1.2, 1), (.3, .2, 1), 9, 38, (1300, 850))
