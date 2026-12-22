# SANCAK - IC AVLU YAPILARI: ic hisar, buyuk ahir, acik ahir, buyuk talim alani
# blender -b --factory-startup -P blender/ic-avlu.py -- <cikti klasoru> [resim]     (on yuz +z)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
A = sys.argv[sys.argv.index('--')+1:]; OUT = A[0]; os.makedirs(OUT, exist_ok=True)
reset(); L = []; P2 = math.pi/2
KM = donor('Castle_Keep', ['Mat_Stone_Wall', 'Mat_Stone_Trim', 'Mat_Stone_Floor', 'Mat_Wood_Dark', 'Mat_Window_Dark', 'Mat_Iron_Dark', 'Mat_Ember_Glow']); KM.update(donor('City_Barracks', ['Mat_Roof_Slate', 'Mat_Faction_Accent', 'Mat_Wood_Timber']))
W, T, F, DK, GL, IR, EM, SL, AC, WD = 'Mat_Stone_Wall', 'Mat_Stone_Trim', 'Mat_Stone_Floor', 'Mat_Wood_Dark', 'Mat_Window_Dark', 'Mat_Iron_Dark', 'Mat_Ember_Glow', 'Mat_Roof_Slate', 'Mat_Faction_Accent', 'Mat_Wood_Timber'
sq = lambda x0, x1, z0, z1: [(1, 0, x1), (0, 1, z1), (-1, 0, -x0), (0, -1, -z0)]
def oct_(cx, cz, r, n=8): return [(math.cos(a), math.sin(a), r+cx*math.cos(a)+cz*math.sin(a)) for a in [i*TAU/n for i in range(n)]]
# ================= IC HISAR (24 x 30 m, uc katman, tek kule) =================
k = Kit(KM, .385)
def pen(x, y, z, w, h, ry, kemer=True): # tas soveli dar pencere
    with k.at(x, y, z, ry):
        k.box(GL, 0, 0, .02, w, h, .05, skip='kbtlr'); k.box(IR, 0, 0, .05, .05, h, .04, skip='ktb'); k.box(IR, 0, h*.1, .05, w, .05, .04, skip='klr')
        for q in (-1, 1): k.box(T, q*(w/2+.13), 0, .06, .26, h, .2, skip='kbt')
        k.box(T, 0, h/2+.16, .08, w+.78, .32, .26, skip='k'); k.box(T, 0, -h/2-.12, .1, w+.7, .24, .32, skip='k')
def mazgal(x, y, z, ry):
    with k.at(x, y, z, ry): k.box(GL, 0, 0, .02, .2, 1.4, .04, skip='kbt'); k.box(T, 0, .8, .04, .6, .2, .12, skip='k'); k.box(T, 0, -.8, .04, .6, .2, .12, skip='k')
def mesale(x, y, z, ry):
    with k.at(x, y, z, ry): k.beam(IR, (0, -.3, 0), (0, .1, .35), .07); k.box(IR, 0, .16, .37, .22, .16, .22); k.prism(EM, [(a, b+.37) for a, b in ngon(.1, 5)], .24, .62, [(a*.2, b*.2+.37) for a, b in ngon(.1, 5)])
def sancak(x, y, z, ry, w=1.1, h=3.6):
    with k.at(x, y, z, ry):
        k.beam(WD, (-w/2-.15, 0, .16), (w/2+.15, 0, .16), .09); a, b, c, d, e = (-w/2, 0, .17), (w/2, 0, .17), (w/2, -h, .17), (0, -h-.5, .17), (-w/2, -h, .17); k.face(AC, [a, b, c, d, e], (0, -1, -1), (0, 1, 0))
def kat(E, y0, y1, plinth=0., cr=(.62, .75), kor=.3, doseme=True):
    P = halfpoly(E); k.prism(W, P, y0, y1)
    if plinth: k.prism(T, halfpoly(E, plinth), y0, y0+.7); k.prism(T, halfpoly(E, plinth), y0+.7, y0+1.5, halfpoly(E, .05))
    k.ring(T, E, -.05, kor+.08, y1-.35, y1); n = len(E)
    for i in range(n): # konsollar
        a, b = P[i], P[(i+1) % n]; Lk = math.hypot(b[0]-a[0], b[1]-a[1]); c = max(2, round(Lk/1.3)); e = E[i]
        for j in range(c): t = (j+.5)/c; k.box(T, a[0]+(b[0]-a[0])*t+e[0]*.12, y1-.6, a[1]+(b[1]-a[1])*t+e[1]*.12, .38, .5, .28, ry=math.atan2(e[0], e[1]), skip='tk')
    k.crenel(W, T, E, kor-.5, kor, y1, ph=cr[0], mh=cr[1], mw=1.15, gap=.85)
    if doseme: k.face(F, [(p[0], y1+.04, p[1]) for p in halfpoly(E, -.1)], (0, 0, 0))
Y1, Y2, Y3 = 8.6, 15.0, 20.6
# 1. katman: genis taban, kose kuleleri, payandalar
B = 11.2; Z0, Z1 = -11.8, 11.4; kat(sq(-B, B, Z0, Z1), 0, Y1, .5); k.ring(T, sq(-B, B, Z0, Z1), -.05, .14, 4.55, 4.85)
for sx in (-1, 1):
    for z, on in ((Z1-.9, 1), (Z0+2.6, 0)): E = oct_(sx*(B-.9), z, 2.6); kat(E, 0, Y1+2.6, .4); k.ring(T, E, -.05, .13, Y1-.25, Y1+.05); [mazgal(sx*(B-.9)+math.sin(a)*2.6, y, z+math.cos(a)*2.6, a) for a in ((0, sx*P2) if on else (sx*P2,)) for y in (3.4, 9.6)]
for sx in (-1, 1): # yan payandalar ve pencereler
    for z in (-5.2, -1.6, 2.2, 6.6): k.prism(T, [(sx*B, z-.55), (sx*(B+.75), z-.55), (sx*(B+.75), z+.55), (sx*B, z+.55)], 0, 5.2); k.solid(T, [[(sx*B, 5.2, z+q*.55), (sx*(B+.75), 5.2, z+q*.55), (sx*B, 6.6, z+q*.55)] for q in (-1, 1)]+[[(sx*(B+.75), 5.2, z-.55), (sx*(B+.75), 5.2, z+.55), (sx*B, 6.6, z+.55), (sx*B, 6.6, z-.55)]])
    for z in (-3.4, .3, 4.4): pen(sx*B, 6.2, z, .75, 1.7, sx*P2); mazgal(sx*B, 2.7, z, sx*P2)
# arka yuz arka sura yaslanir: pencere ve kapi yok, sur yolundan iceri girilmez
for sx in (-1, 1): pen(sx*6.1, 6.1, Z1, .85, 1.9, 0); pen(sx*6.1, 2.8, Z1, .7, 1.3, 0); sancak(sx*3.75, 7.7, Z1, 0)
# giris: one cikan kapi kutlesi ve genis basamaklar
g0, g1 = Z1, Z1+1.7
k.bx(W, -2.75, -1.35, 0, 6.6, g0, g1, skip='bk'); k.bx(W, 1.35, 2.75, 0, 6.6, g0, g1, skip='bk'); k.bx(W, -1.35, 1.35, 4.9, 6.6, g0, g1, skip='bklr')
k.box(T, 0, 6.7, (g0+g1)/2+.1, 6.0, .3, g1-g0+.3); [k.box(W, x, 7.15, g1-.05, .95, .7, .5, skip='b') for x in (-2.3, -.77, .77, 2.3)]; [k.box(T, x, 7.55, g1-.05, 1.05, .12, .6) for x in (-2.3, -.77, .77, 2.3)]
for q in (-1, 1): k.box(T, q*1.42, 3.0, g1+.03, .34, 3.4, .22, skip='k'); k.solid(T, [[(q*1.35, 4.9, z), (q*1.35, 4.2, z), (q*.7, 4.9, z)] for z in (g0+.3, g1)]+[[(q*1.35, 4.2, g0+.3), (q*1.35, 4.2, g1), (q*.7, 4.9, g1), (q*.7, 4.9, g0+.3)]]); mesale(q*2.1, 3.6, g1, 0)
k.box(T, 0, 5.05, g1+.04, 3.4, .42, .26, skip='k'); k.box(AC, 0, 5.85, g1+.04, .9, .9, .05, skip='k'); k.box(T, 0, 5.85, g1+.02, 1.2, 1.2, .05, skip='k')
for a in range(8): k.box(DK, -1.35+(a+.5)*.3375, 3.0, g0+.35, .315, 3.8, .1+.02*(a % 2), skip='kb')
for y in (1.9, 3.1, 4.2): k.box(IR, 0, y, g0+.43, 2.6, .12, .05, skip='k')
k.box(F, 0, .6, g0+1.0, 5.6, 1.2, 2.2, skip='b'); n = 6
for a in range(n): k.bx(F, -2.6, 2.6, 0, 1.2-(a+1)*1.2/(n+1), g1+.4+a*.42, g1+.82+a*.42, skip='bk')
for q in (-1, 1): k.bx(T, q*2.6-.25, q*2.6+.25, 0, 1.55, g1+.1, g1+1.7, skip='b'); k.bx(T, q*2.6-.25, q*2.6+.25, 0, .95, g1+1.7, g1+3.1, skip='b'); k.box(IR, q*2.6, 1.75, g1+.9, .5, .4, .5); k.prism(EM, [(a+q*2.6, b+g1+.9) for a, b in ngon(.2, 6)], 1.95, 2.45, [(a*.2+q*2.6, b*.2+g1+.9) for a, b in ngon(.2, 6)])
# 2. katman
C, z0, z1 = 8.0, -9.6, 5.6; kat(sq(-C, C, z0, z1), Y1, Y2); k.ring(T, sq(-C, C, z0, z1), -.05, .16, Y1+.04, Y1+.6)
for x in (-5.2, -1.75, 1.75, 5.2): pen(x, 11.7, z1, .85, 2.3, 0)
for x in (-4.5, 0, 4.5): pen(x, 11.7, z0, .8, 2.1, math.pi)
for sx in (-1, 1):
    for z in (-6.5, -2, 2.5): pen(sx*C, 11.7, z, .8, 2.1, sx*P2)
    for z in (z1, z0): # kose payandasi ve gozcu cikmasi
        E = oct_(sx*C, z, 1.25); k.prism(T, [(sx*C+.05*a, z+.05*b) for a, b in ngon(1.35, 8, math.pi/8)], Y2-3.0, Y2-1.4, halfpoly(E, 0)); k.prism(W, halfpoly(E), Y2-1.4, Y2+1.7); k.ring(T, E, -.1, .16, Y2+1.55, Y2+1.8); k.prism(SL, halfpoly(E, .25), Y2+1.8, Y2+3.9, [(sx*C+a*.05, z+b*.05) for a, b in ngon(1, 8, math.pi/8)])
    k.box(T, sx*3.5, 11.6, z1+.1, .5, 6.0, .3, skip='kb')
sancak(0, 14.0, z1, 0, 1.0, 3.2)
# 3. katman
D, y0, y1 = 5.0, -8.6, 1.2; kat(sq(-D, D, y0, y1), Y2, Y3); k.ring(T, sq(-D, D, y0, y1), -.05, .16, Y2+.04, Y2+.55)
for x in (-2.6, 0, 2.6): pen(x, 17.9, y1, .8, 2.2, 0); pen(x, 17.9, y0, .7, 1.8, math.pi)
for z in (-6.2, -3.6, -1): pen(D, 17.9, z, .75, 2.0, P2); pen(-D, 17.9, z, .75, 2.0, -P2)
q0 = halfpoly(sq(-D+1.1, D-1.1, y0+1.1, y1-1.1)); zc = (y0+y1)/2 # kisa arduvaz cati
k.prism(W, q0, Y3, Y3+1.0); q1 = halfpoly(sq(-D+.7, D-.7, y0+.7, y1-.7)); k.prism(SL, q1, Y3+1.0, Y3+3.6, [(1.5 if a > 0 else -1.5, zc+(.05 if b > zc else -.05)) for a, b in q1], bot=DK); k.box(T, 0, Y3+3.62, zc, 3.1, .16, .3)
# tek yuksek kule: 2. katmanin arka kosesinden yukselir
cx, cz, r = -6.2, -7.4, 3.1; YT = 30.5; E = oct_(cx, cz, r); k.prism(W, halfpoly(E), Y1, YT)
for y in (Y2+.3, 20.8, 25.8): k.ring(T, E, -.05, .18, y, y+.32)
for i, e in enumerate(E):
    a = math.atan2(e[0], e[1])
    for y, h in ((23.2, 1.7), (28.0, 1.9)):
        if i % 2 == 0: pen(cx+e[0]*r, y, cz+e[1]*r, .6, h, a)
        elif y > 25: mazgal(cx+e[0]*r, y, cz+e[1]*r, a)
kat(E, YT-.01, YT+1.3, 0, (.6, .8), .75); k.prism(T, halfpoly(E, .02), YT-.5, YT+.4, halfpoly(E, .5))
E2 = oct_(cx, cz, 2.05); k.prism(W, halfpoly(E2), YT+1.3, YT+4.0); k.ring(T, E2, -.1, .22, YT+3.8, YT+4.1)
for i in (0, 2, 4, 6): e = E2[i]; pen(cx+e[0]*2.05, YT+2.7, cz+e[1]*2.05, .55, 1.2, math.atan2(e[0], e[1]))
k.prism(SL, halfpoly(E2, .45), YT+4.1, YT+9.2, [(cx+a, cz+b) for a, b in ngon(.06, 8, math.pi/8)], bot=DK); k.beam(IR, (cx, YT+9, cz), (cx, YT+12, cz), .1)
k.face(AC, [(cx+.05, YT+11.8, cz), (cx+2.6, YT+11.2, cz+.25), (cx+.05, YT+10.5, cz)], (cx, 0, cz-9), (0, 1, 0))
L.append((k, k.build('Castle_Keep_Grand')))

# ================= AHIRLAR =================
HM = donor('City_Stable', ['Mat_Stone_Wall', 'Mat_Stone_Trim', 'Mat_Stone_Floor', 'Mat_Wood_Timber', 'Mat_Wood_Dark', 'Mat_Roof_Thatch', 'Mat_Hay_Straw', 'Mat_Water_Well', 'Mat_Iron_Dark', 'Mat_Ember_Glow']); HM['Mat_Window_Dark'] = KM['Mat_Window_Dark']; HM['Mat_Roof_Tile'] = donor('House_Single', ['Mat_Roof_Tile'])['Mat_Roof_Tile']; HM['Mat_Training_Dirt'] = donor('City_Training_Yard', ['Mat_Training_Dirt'])['Mat_Training_Dirt']
TH, HY, WA, DI, RT = 'Mat_Roof_Thatch', 'Mat_Hay_Straw', 'Mat_Water_Well', 'Mat_Training_Dirt', 'Mat_Roof_Tile'
def tahta(k, x0, x1, y0, y1, z, n, m=DK, dz=.07): # dik tahta kaplama (+z)
    for a in range(n): w = (x1-x0)/n; k.box(m, x0+(a+.5)*w, (y0+y1)/2, z, w-.03, y1-y0, dz+.02*(a % 2), skip='k')
def balya(k, x, y, z, ry=0): k.box(HY, x, y+.24, z, 1.0, .48, .55, ry=ry, skip='b'); [k.box(WD, x+q*math.cos(ry), y+.24, z-q*math.sin(ry), .04, .5, .57, ry=ry, skip='b') for q in (-.25, .25)]
def yalak(k, x, z, ry=0, m=WA):
    with k.at(x, 0, z, ry): k.box(DK, 0, .28, .32, 2.0, .5, .07); k.box(DK, 0, .28, -.32, 2.0, .5, .07); k.box(DK, -1, .28, 0, .07, .5, .6); k.box(DK, 1, .28, 0, .07, .5, .6); k.box(m, 0, .3, 0, 1.94, .3, .58, skip='b')
def yarimkapi(k, x, y, z, w, h, ry=0, acik=False):
    with k.at(x, y, z, ry):
        k.box(GL, 0, h/2, .0, w, h, .04, skip='kbtlr'); tahta(k, -w/2, w/2, 0, h*.5, .06, 5); k.box(WD, 0, h*.27, .13, w, .12, .05, skip='k')
        for q in (-1, 1): k.box(WD, q*(w/2+.1), h/2, .05, .2, h, .2, skip='kb'); k.box(DK, q*(w+.28), h*.76, .04, w*.94, h*.46, .07, skip='k') if acik else 0
        k.box(WD, 0, h+.12, .06, w+.7, .24, .24, skip='k')
# --- buyuk ahir: 26 x 11 m, tas zemin kat, ahsap samanlik, ortada kosumluk kapisi ve cati kalkani ---
k = Kit(HM, .455); X, Z, H, H2, R = 13.0, 5.2, 3.6, 4.7, 4.6
k.bx(T, -X-.1, X+.1, 0, .4, -Z-.1, Z+.1, skip='b'); k.bx(W, -X, X, .4, H, -Z, Z, skip='bt'); k.bx(WD, -X-.08, X+.08, H-.12, H+.12, -Z-.08, Z+.08)
for q, ry in ((1, 0), (-1, math.pi)):
    with k.at(0, 0, q*Z, ry): tahta(k, -X, X, H+.12, H2, .0, 52)
    with k.at(q*X, 0, 0, q*P2): # kalkan: tahta kaplama
        for a in range(22):
            w = 2*Z/22; x = -Z+(a+.5)*w; k.box(DK, x, (H+H2+R*(1-abs(x)/Z))/2, 0, w-.03, H2+R*(1-(abs(x))/Z)-H-.02, .08+.02*(a % 2), skip='k')
        k.box(WD, 0, H2+.1, .08, 2*Z, .2, .1, skip='k'); k.box(GL, 0, H2+1.5, .06, 1.2, 1.4, .04, skip='k'); k.box(WD, 0, H2+2.3, .1, 1.7, .18, .14, skip='k'); k.box(WD, 0, H2+.75, .1, 1.6, .14, .14, skip='k')
        for s_ in (-3.1, 0, 3.1): k.box(GL, s_, 2.1, .02, .9, .8, .05, skip='k'); k.box(WD, s_, 2.6, .05, 1.3, .18, .16, skip='k'); k.box(WD, s_, 1.62, .05, 1.2, .12, .18, skip='k'); k.box(WD, s_, 2.1, .05, .06, .8, .06, skip='k')
o = .5; sl = R/Z
for q in (-1, 1): k.slab(TH, [(-X-.35, H2+R+.3, 0), (X+.35, H2+R+.3, 0), (X+.35, H2-o*sl+.3, q*(Z+o)), (-X-.35, H2-o*sl+.3, q*(Z+o))], .32, DK)
k.box(DK, 0, H2+R+.34, 0, 2*X+.8, .22, .5)
# orta kapi kutlesi
g, gz = 2.5, Z+1.3
for q in (-1, 1): k.bx(W, q*2.05-.45, q*2.05+.45, 0, H+.1, Z, gz, skip='b'); k.box(T, q*2.05, .2, (Z+gz)/2, 1.1, .4, gz-Z+.2, skip='b'); k.box(EM, q*2.05, 2.75, gz+.16, .16, .24, .16); k.box(IR, q*2.05, 2.55, gz+.12, .24, .1, .24)
k.box(WD, 0, H+.15, (Z+gz)/2, 5.2, .36, gz-Z+.1); tahta(k, -g, g, H+.33, H2+.4, gz-.1, 12)
for a in range(12): w = 2*g/12; x = -g+(a+.5)*w; k.box(DK, x, H2+.4+(2.7*(1-abs(x)/g))/2, gz-.1, w-.03, 2.7*(1-abs(x)/g)+.05, .08+.02*(a % 2), skip='k')
for q in (-1, 1): k.face(DK, [(q*g, H+.3, gz), (q*g, H2+.4, gz), (q*g, H2+.4, Z-.4), (q*g, H+.3, Z-.4)], (0, 4, 0)); zr = 1.4; k.slab(TH, [(0, H2+3.4, gz+.45), (0, H2+3.4, zr), (q*(g+.45), H2+.25, Z-.35), (q*(g+.45), H2+.25, gz+.45)], .3, DK)
k.box(DK, 0, H2+3.45, (gz+.5+zr)/2, .45, .2, gz+.5-zr); k.box(GL, 0, H2+1.0, gz-.03, 1.3, 1.5, .05, skip='k'); k.box(WD, 0, H2+1.85, gz, 1.8, .18, .16); k.box(WD, 0, H2+.2, gz, 1.7, .14, .18); k.beam(WD, (0, H2+2.45, gz-.2), (0, H2+2.45, gz+1.3), .18); k.beam(HY, (0, H2+2.4, gz+1.15), (0, H2+1.3, gz+1.15), .05); k.box(IR, 0, H2+1.2, gz+1.15, .16, .24, .16) # samanlik kapagi ve vinci
k.box(GL, 0, H/2, Z+.03, 3.2, H, .04, skip='kbt')
for q in (-1, 1): # iceri acilmis kanatlar
    with k.at(q*1.6, 0, Z+.1, -q*1.15): tahta(k, min(0, -q*1.5), max(0, -q*1.5), .1, H-.25, .0, 6); [k.box(WD, -q*.75, y, .08, 1.45, .16, .06) for y in (.7, 2.6)]
for x in (-11.2, -8.4, -5.6, 5.6, 8.4, 11.2): yarimkapi(k, x, .4, Z, 1.25, 2.3)
for x in (-10, -6, -2, 2, 6, 10): k.box(GL, x, 2.2, -Z-.02, 1.0, .8, .05, skip='f'); k.box(WD, x, 2.7, -Z-.05, 1.4, .18, .16, skip='f'); k.box(WD, x, 1.72, -Z-.05, 1.3, .12, .18, skip='f')
for sx in (-1, 1):
    for sz in (-1, 1):
        for a in range(8): w, d = ((.6, .36), (.36, .6))[a % 2]; k.box(T, sx*(X-w/2+.06), .62+a*.4, sz*(Z-d/2+.06), w, .38, d, skip='tb')
for x in (-6.5, 6.5): # havalandirma kulesi
    k.box(DK, x, H2+R+.6, 0, 1.3, 1.2, 1.3, skip='b'); [k.box(GL, x+a*.67, H2+R+.75, b*.67, .04 if a else .9, .6, .04 if b else .9) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    P = [(x-.95, -.95), (x+.95, -.95), (x+.95, .95), (x-.95, .95)]; k.prism(TH, P, H2+R+1.2, H2+R+2.3, [(x, 0)]*4, bot=DK)
k.bx(F, -X-.1, X+.1, 0, .06, Z, Z+2.2, skip='b')
yalak(k, -4.0, Z+1.1); yalak(k, 9.9, Z+1.1, m=HY); [balya(k, *p) for p in ((-9.8, 0, Z+.8), (-8.7, 0, Z+.85), (-9.25, .48, Z+.8))]
L.append((k, k.build('City_Stable_Large')))
# --- acik ahir: 13 x 6 m, dort bolme, arkasi tahta, onu acik; iki orta bolmede at durur (at oyunda eklenir: x -1.6 ve 1.6, z .3) ---
k = Kit(HM, .455); X, Z, H, R = 6.4, 2.7, 2.7, 1.9
k.bx(DI, -X, X, 0, .08, -Z, Z+.5, skip='b'); k.bx(T, -X-.1, X+.1, 0, .7, -Z-.15, -Z+.2, skip='b')
with k.at(0, 0, -Z+.03, 0): tahta(k, -X, X, .7, H, .0, 26); 
with k.at(0, 0, -Z+.03, math.pi): tahta(k, -X, X, .7, H, .02, 26)
for x in (-6.4, -3.2, 0, 3.2, 6.4):
    for z in (-Z+.05, Z): k.box(WD, x, H/2+.06, z, .24, H, .24, skip='tb'); k.box(T, x, .14, z, .44, .28, .44, skip='b')
    for q in (-1, 1):
        if abs(x+q*.7) < 6.6: k.beam(WD, (x, 1.9, Z), (x+q*.75, H, Z), .12)
    k.beam(WD, (x, H+.02, -Z), (x, H+.02, Z), .18); k.beam(WD, (x, H, 0), (x, H+R, 0), .16)
    for y in (.55, 1.0, 1.4): k.beam(DK, (x, y, -Z+.1), (x, y, Z-.15), .1, .16)
for z in (-Z, Z): k.beam(WD, (-X-.3, H+.05, z), (X+.3, H+.05, z), .22)
sl = R/Z; o = .55
for q in (-1, 1): k.slab(TH, [(-X-.45, H+R+.32, 0), (X+.45, H+R+.32, 0), (X+.45, H-o*sl+.32, q*(Z+o)), (-X-.45, H-o*sl+.32, q*(Z+o))], .26, DK)
k.box(DK, 0, H+R+.36, 0, 2*X+1.0, .2, .42)
for x in (-4.8, -1.6, 1.6, 4.8): # yemlik ve kuru ot
    k.box(DK, x, .95, -Z+.55, 2.5, .08, .7); k.box(DK, x, 1.12, -Z+.9, 2.5, .36, .07); k.box(HY, x, 1.12, -Z+.52, 2.4, .3, .6, skip='b'); k.box(HY, x, .1, 0, 2.4, .08, 3.2, skip='b')
for x in (-4.8, 4.8): k.box(WD, x, 1.25, Z, 3.0, .12, .1); k.box(WD, x, .75, Z, 3.0, .12, .1)
[balya(k, *p) for p in ((4.3, .1, .6), (5.4, .1, .5), (4.85, .58, .55), (4.6, .1, -.4), (5.5, 1.06, .5))]; k.beam(WD, (-5.6, .1, -.6), (-5.2, 1.7, -1.9), .06); yalak(k, -4.6, .9)
for x in (-3.2, 3.2): k.box(IR, x, 2.1, Z+.17, .2, .1, .2); k.box(EM, x, 2.27, Z+.17, .13, .22, .13)
L.append((k, k.build('City_Stable_Open')))

# ================= BUYUK TALIM ALANI (30 x 20 m): hazir alanin parcalari yeniden dizilir =================
old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(AS, 'City_Training_Yard.glb')); src = [o for o in set(bpy.data.objects)-old if o.type == 'MESH']
polys = []; TM = {}
for o in src:
    me = o.data; uv = me.uv_layers.active.data
    for m in me.materials: TM.setdefault(m.name.split('.')[0], m)
    for p in me.polygons: polys.append((me.materials[p.material_index].name.split('.')[0], [o.matrix_world @ me.vertices[i].co for i in p.vertices], [tuple(uv[i].uv) for i in p.loop_indices]))
for o in set(bpy.data.objects)-old: bpy.data.objects.remove(o, do_unlink=True)
# bagli parcalar -> ustundeki nesneler
key, par = {}, list(range(len(polys)))
def f(i):
    while par[i] != i: par[i] = par[par[i]]; i = par[i]
    return i
for i, (m, P, U) in enumerate(polys):
    for p in P:
        q = tuple(round(c, 3) for c in p)
        if q in key: par[f(i)] = f(key[q])
        else: key[q] = i
G = {}
for i in range(len(polys)): G.setdefault(f(i), []).append(i)
P_ = []
for g in G.values():
    pts = [p for i in g for p in polys[i][1]]; lo = [min(p[a] for p in pts) for a in range(3)]; hi = [max(p[a] for p in pts) for a in range(3)]; P_.append((polys[g[0]][0], g, lo, hi))
k = Kit(TM, .455)
def kopya(sec, dx, dz, sx=1):
    for m, g, lo, hi in P_:
        if m in ('Mat_Training_Dirt', 'Mat_Arena_Sand') and hi[0]-lo[0] > 3: continue
        c = ((lo[0]+hi[0])/2, -(lo[1]+hi[1])/2)
        if not sec(*c): continue
        for i in g: k.F.append((polys[i][0], [V((p.x*sx+dx, p.z, -p.y+dz)) for p in (polys[i][1] if sx > 0 else polys[i][1][::-1])], polys[i][2] if sx > 0 else polys[i][2][::-1]))
SA = 'Mat_Arena_Sand'
k.bx('Mat_Training_Dirt', -15, 15, 0, .05, -10, 10, skip='b')
sol = lambda x, z: x < -.35; sag = lambda x, z: x >= -.35
kopya(sol, -4.9, 3.4) # onde citli kilic talim yeri
kopya(lambda x, z: sag(x, z) and z < 3.5, 5, -3.4); kopya(lambda x, z: sag(x, z) and z >= 3.5, 5, 3.3) # hedefler arkada, atis cizgisi onde: 20 m menzil
k.bx(SA, -14.7, -5.4, .05, .09, -3, 9.8, skip='b')
WD_, DK_, IR_, ST_, HY_ = 'Mat_Wood_Timber', 'Mat_Wood_Dark', 'Mat_Iron_Dark', 'Mat_Steel_Bright', 'Mat_Hay_Straw'
def cit(p, q, n):
    for i in range(n+1): t = i/n; k.box(WD_, p[0]+(q[0]-p[0])*t, .55, p[1]+(q[1]-p[1])*t, .13, 1.1, .13, skip='b')
    for y in (.5, .92): k.beam(WD_, (p[0], y, p[1]), (q[0], y, q[1]), .09)
CX = [(lo[0]+5, hi[0]+5, -hi[1]-3.4, -lo[1]-3.4) for m, g, lo, hi in P_ if 'Wood' in m and hi[1]-lo[1] > 1.5 and hi[0]-lo[0] < .4 and -.35 <= (lo[0]+hi[0])/2 < 3 and -(lo[1]+hi[1])/2 < 3.5] # kopyalanan yan cit
print('## cit', [[round(v, 2) for v in c] for c in CX])
cx_ = sum(c[0]+c[1] for c in CX)/2/len(CX); cz_ = max(c[3] for c in CX); cit((cx_, cz_), (cx_, 5.6), max(1, round((5.6-cz_)/2.2)))
def manken(x, z, ry): # donen kollu talim diregi
    with k.at(x, 0, z, ry):
        k.box(WD_, 0, 1.0, 0, .2, 1.9, .2, skip='b'); k.beam(WD_, (-.75, 1.45, 0), (.75, 1.45, 0), .1); k.box(DK_, 0, .1, 0, 1.1, .14, .16); k.box(DK_, 0, .1, 0, .16, .14, 1.1)
        k.prism(HY_, ngon(.27, 8), .8, 1.75); k.prism(ST_, ngon(.2, 8), 1.95, 2.35, ngon(.05, 8)); k.solid(DK_, [[(-.72+.33*math.cos(a), 1.42+.33*math.sin(a), d) for a in [i*TAU/8 for i in range(8)]] for d in (.08, .15)]+[[(-.72+.33*math.cos(a), 1.42+.33*math.sin(a), d) for a, d in ((i*TAU/8, .08), ((i+1)*TAU/8, .08), ((i+1)*TAU/8, .15), (i*TAU/8, .15))] for i in range(8)]); k.box(ST_, -.72, 1.42, .17, .14, .14, .06)
        k.beam(DK_, (.72, 1.45, 0), (.72, 1.45, .8), .06)
for i in range(4): manken(-13.3+i*2.5, -6.6, 0) # arkada dort direkli sira
def aski(x, z, ry): # silah askisi: mizrak ve kiliclar
    with k.at(x, 0, z, ry):
        for q in (-1.2, 1.2): k.beam(WD_, (q, 0, -.35), (q, 1.6, 0), .1); k.beam(WD_, (q, 0, .35), (q, 1.6, 0), .1)
        for y in (.7, 1.45): k.beam(WD_, (-1.35, y, .1), (1.35, y, .1), .09)
        for i in range(7): X = -1.0+i*.333; k.beam(WD_ if i % 2 else ST_, (X, .1, .32), (X, 2.2 if i % 2 else 1.5, .12), .05); k.prism(ST_, [(X+a, b+.12) for a, b in ngon(.06, 4)], 2.2, 2.5, [(X, .12)]*4) if i % 2 else k.box(IR_, X, 1.2, .16, .22, .06, .06)
aski(-1.8, -8.8, 0); aski(2.2, -8.8, 0)
k.prism(SA, ngon(3.6, 16), .05, .1, top=SA) # gures halkasi
for i in range(12):
    a = i*TAU/12
    if i != 3: k.box(WD_, 3.7*math.cos(a)-.3, .45, 3.7*math.sin(a)-.6+.6, .14, .9, .14, skip='b')
    if i not in (2, 3): b_ = (i+1)*TAU/12; k.beam(DK_, (3.7*math.cos(a)-.3, .8, 3.7*math.sin(a)), (3.7*math.cos(b_)-.3, .8, 3.7*math.sin(b_)), .06)
def quintain(x, z): # binici talimi: donen kol, kalkan ve kum torbasi
    k.box(WD_, x, 1.4, z, .22, 2.8, .22, skip='b'); k.box(DK_, x, .1, z, 1.5, .16, .2); k.box(DK_, x, .1, z, .2, .16, 1.5); k.beam(WD_, (x-1.5, 2.75, z), (x+1.5, 2.75, z), .14); k.box(DK_, x-1.35, 2.1, z, .75, .95, .09); k.box(ST_, x-1.35, 2.1, z+.06, .2, .2, .05); k.beam(HY_, (x+1.35, 2.7, z), (x+1.35, 2.2, z), .04); k.prism(HY_, [(x+1.35+a, z+b) for a, b in ngon(.22, 7)], 1.6, 2.2)
quintain(0, 7.6)
L.append((k, k.build('City_Training_Yard_Large')))
for k, o in L: export([o], f'{OUT}/{o.name}.glb'); print('##', o.name, 'ucgen', k.tri, os.path.getsize(f'{OUT}/{o.name}.glb')//1024, 'KB', [round(v, 2) for v in o.dimensions], 'z', round(min(-v.co.y for v in o.data.vertices), 2), round(max(-v.co.y for v in o.data.vertices), 2))
if 'resim' in A:
    stage(); D_ = {o.name: o for _, o in L}
    def tek(n):
        for q in D_.values(): q.hide_render = q.name != n
    tek('Castle_Keep_Grand'); shot(f'{OUT}/hisar_on.png', (0, 15, 0), (-.5, .22, 1), 74, 42, (900, 1000)); shot(f'{OUT}/hisar_arka.png', (0, 15, 0), (.8, .4, -.8), 74, 42, (900, 1000)); shot(f'{OUT}/hisar_kapi.png', (0, 4.5, 13), (.35, .1, 1), 20, 34, (1000, 760))
    tek('City_Stable_Large'); shot(f'{OUT}/ahir_buyuk.png', (0, 4, 0), (-.5, .35, 1), 40, 42, (1200, 720))
    tek('City_Stable_Open'); shot(f'{OUT}/ahir_acik.png', (0, 2, 0), (-.45, .22, 1), 20, 40, (1200, 720))
    tek('City_Training_Yard_Large'); shot(f'{OUT}/talim.png', (0, 0, 0), (-.35, .6, 1), 42, 42, (1200, 720))
