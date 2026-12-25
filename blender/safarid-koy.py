# SANCAK - SAFARID KOYU (gezinti icin yapi seti)
# Calistirma: blender -b --factory-startup -P blender/safarid-koy.py -- <gecici klasor> [1 2 3 ... | all | kontrol]
# Uretir: assets/Koy_Safarid.glb (her parca ayri nesne: Safarid_*), blender/Koy_Safarid.blend, istenirse blender/onizleme/safarid_*.png
# Haritadaki Village_Safarid'in buyuk hali: kum tasi kubbeli evler, duz damlar ve kiris uclari, gozcu kulesi, cinili havuz, hurmalar, pazar tentesi.
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import koyortak as K
from koyortak import *
K.basla('Safarid', 21)

def tex_lattice(S=256):
    yy, xx = np.mgrid[0:S, 0:S]/S; a = (xx*7+yy*7) % 1; b = (xx*7-yy*7) % 1
    bar = (np.minimum(a, 1-a) < .13) | (np.minimum(b, 1-b) < .13)
    col = np.where(bar[..., None], np.array([.34, .21, .11])*(.8+.4*fbm(6, S, 3))[..., None], np.array([.03, .025, .02]))
    col[(xx < .07) | (xx > .93) | (yy < .07) | (yy > .93)] = (.27, .16, .08); return np.clip(col, 0, 1)

c, h = tex_blocks(512, rows=9, cols=4, base=(.80, .66, .47), mortar=(.62, .52, .38), jit=.14, asp=2.1, tone=(.86, 1.1), joint=(1.5, 6))
iSa = save('safarid_tas', c); nSa = save('safarid_tas_n', normal(h, 3), True)
iPs = save('safarid_siva', tex_plaster(512, (.84, .72, .55), (.6, .48, .34))); iWh = save('safarid_ak', tex_plaster(256, (.93, .91, .87), (.74, .7, .64)))
iTw = save('safarid_cini', tex_tilework(256)); iAw = save('safarid_tente', tex_stripes(256, ((.6, .13, .07), (.9, .84, .7), (.14, .3, .44), (.9, .84, .7)), 8))
iLf = save('safarid_yaprak', tex_leaf()); iBk = save('safarid_govde', tex_bark_palm())
iDo = save('safarid_kapi', tex_door(256, (.1, .32, .36), (.78, .62, .3), (.06, .1, .2), 'star')); iKf = save('safarid_kafes', tex_lattice())
ortak_malzeme()
M.update(STONE=mat('Mat_Stone_Wall', iSa, nrm=nSa, scale=2.2), STONED=mat('Mat_Stone_Trim', iSa, (.88, .84, .78), scale=1.6),
    PLAS=mat('Mat_Plaster_Sand', iPs, scale=3.), WHITE=mat('Mat_Plaster_White', iWh, scale=2.5), ROOF=mat('Mat_Roof_Clay', iPs, (.7, .45, .34), scale=3.),
    TILE=mat('Mat_Tile_Band', iTw, rough=.35), AWN=mat('Mat_Fabric_Awning', iAw, rough=1.), LEAF=mat('Mat_Palm_Leaf', iLf, rough=.8), BARK=mat('Mat_Palm_Trunk', iBk),
    DOOR=mat('Mat_Kapi_Boya', iDo, rough=.7), KAFES=mat('Mat_Kafes', iKf, rough=.8), SPICE=mat('Mat_Spice', col=(.6, .22, .05)), FRUIT=mat('Mat_Fruit', col=(.6, .46, .08), rough=.5),
    BREAD=mat('Mat_Bread', col=(.62, .42, .2)), DATE=mat('Mat_Dates', col=(.42, .16, .05), rough=.5))
S, P_, RF, WH, TL = M['STONE'], M['PLAS'], M['ROOF'], M['WHITE'], M['TILE']

def pencere(o, x, y, w, h, z, yon='f', fr=None):
    """kafesli pencere: koyu oyuk, onunde ahsap kafes, sivali cerceve, esik"""
    with yuzde(o, x, y, yon):
        o.bx(-w/2, w/2, -.04, .1, z, z+h, M['WIN']); o.card((-w/2, -.06, z), (w, 0, 0), (0, 0, h), M['KAFES'])
        f = fr or RF
        for sx in (-1, 1): o.bx(sx*w/2-.07, sx*w/2+.07, -.1, .02, z-.07, z+h+.07, f)
        o.bx(-w/2-.1, w/2+.1, -.14, .02, z-.12, z-.04, f); o.bx(-w/2-.07, w/2+.07, -.1, .02, z+h, z+h+.1, f)
def pencereli(o, W, Dp, t, z0, z1, m, kapi, pens, rec=.12):
    """dort duvar, kapi ve pencere bosluklari ile. pens: [(u, w, h, z, yon)], u duvar boyunca konum (f/b: x, l/r: y)"""
    holes = {k: list(v) for k, v in kapi.items()}
    for u, w, h, z, yon in pens: holes.setdefault(yon, []).append((u-w/2-.02, u+w/2+.02, z, z+h))
    box4(o, W, Dp, t, z0, z1, m, holes)
    for u, w, h, z, yon in pens: pencere(o, *{'f': (u, -Dp/2+rec), 'b': (u, Dp/2-rec), 'l': (-W/2+rec, u), 'r': (W/2-rec, u)}[yon], w, h, z, yon)
def kirisler(o, x0, x1, y, z, yon, n, L=.4, at=None):
    """duvardan tasan kiris uclari, esit aralikli; at: kendi esit aralikli dizisi (kapi iki kirisin tam ortasina gelsin diye)"""
    for i, a in enumerate(at if at is not None else [x0+(x1-x0)*(i+.5)/n for i in range(n)]):
        with yuzde(o, *((a, y) if yon in 'fb' else (y, a)), yon): o.cyl((0, .05, z), (0, -L, z+R(-.02, .02)), .09, M['DARK'], seg=6)
def damlik(o, W, Dp, Hw, t, hp, m=None, cap=None, cx=0., cy=0., holes=None):
    """duz dam: icte tavan dosemesi, duvarlar hp kadar korkuluk olarak yukselir (duvarin ustu), korkulugun basligi"""
    c = cap or RF
    o.bx(cx-W/2+t-.02, cx+W/2-t+.02, cy-Dp/2+t-.02, cy+Dp/2-t+.02, Hw-.16, Hw, c, world=True)
    for (a0, a1, b0, b1) in ((-W/2-.04, W/2+.04, -Dp/2-.04, -Dp/2+t+.02), (-W/2-.04, W/2+.04, Dp/2-t-.02, Dp/2+.04), (-W/2-.04, -W/2+t+.02, -Dp/2+t+.02, Dp/2-t-.02), (W/2-t-.02, W/2+.04, -Dp/2+t+.02, Dp/2-t-.02)):
        o.bx(cx+a0, cx+a1, cy+b0, cy+b1, Hw+hp, Hw+hp+.1, c, world=True)
    for sx in (-1, 1):
        for sy in (-1, 1): o.bx(*sorted((cx+sx*(W/2+.05), cx+sx*(W/2-.4))), *sorted((cy+sy*(Dp/2+.05), cy+sy*(Dp/2-.4))), Hw+hp+.1, Hw+hp+.34, c) # kose babalari

# ================= PARCALAR =================
def ev_kubbe():
    """kum tasi ev: duz dam, damda beyaz kubbe, kiris uclari, sivri kemerli kapi, cini serit"""
    o = O('Safarid_Ev_Kubbe'); W, Dp, Hw, t, hp = 6.0, 6.0, 3.3, .5, .55; z0 = .3; dx, dw, dh, ah = -1.1, 1.1, 1.65, .75
    o.bx(-W/2-.06, W/2+.06, -Dp/2-.06, Dp/2+.06, 0, z0, RF, world=True)
    pencereli(o, W, Dp, t, z0, Hw+hp, S, {'f': [(dx-dw/2-.02, dx+dw/2+.02, z0, z0+dh+ah+.02)]},
        [(1.3, .7, .85, 1.35, 'f'), (-1.2, .6, .75, 1.45, 'r'), (1.2, .6, .75, 1.45, 'r'), (-1.2, .6, .75, 1.45, 'l'), (1.2, .6, .75, 1.45, 'l'), (0, .7, .85, 1.35, 'b')])
    damlik(o, W, Dp, Hw, t, hp)
    arch_door(o, dx, -Dp/2+.22, dw, dh, ah, z0, M['DOOR'], RF, fill=S, t=.14, yf=-Dp/2)
    o.bx(dx-dw/2-.1, dx+dw/2+.1, -Dp/2-.5, -Dp/2+.04, 0, z0*.55, M['STONED'], bev=.02)
    frieze(o, -W/2, W/2, -Dp/2, Dp/2, Hw-.78, .3, TL, k=.3)
    kirisler(o, -W/2, W/2, -Dp/2, Hw-.22, 'f', 6); kirisler(o, -Dp/2, Dp/2, W/2, Hw-.22, 'r', 6); kirisler(o, -Dp/2, Dp/2, -W/2, Hw-.22, 'l', 6)
    dome(o, .3, .4, Hw, 1.45, WH, 18, drum=.45, dm=WH, h=.82); o.lathe(.3, .4, Hw+.45+1.45*.82-.04, [(0, 0), (.08, 0), (.1, .12), (.03, .32), (0, .38)], RF, 8)
    o.bx(.8, 2.6, -Dp/2-.55, -Dp/2+.02, 0, .48, RF, bev=.03, world=True); o.bx(.85, 2.55, -Dp/2-.5, -Dp/2-.02, .48, .52, M['RUG']) # sedir ve minder
    jar(o, -2.35, -Dp/2-.4, 0, 1.); jar(o, -2.75, -Dp/2-.25, 0, .8); pot(o, 2.85, -Dp/2-.3, 0, .9)
    return o.done()
K.KIT.append(ev_kubbe())

def ev_avlu():
    """iki katli siva ev: damda oda, teras tentesi, dis merdiven, kafesli cikma"""
    o = O('Safarid_Ev_Avlu'); W, Dp, Hw, t, hp = 8.5, 6.5, 3.2, .5, .6; z0 = .45; dx, dw, dh, ah = -1.5, 1.2, 1.75, .8
    o.bx(-W/2-.06, W/2+.06, -Dp/2-.06, Dp/2+.06, 0, z0, M['STONED'], world=True)
    sty0, run, n = -2.3, .42, 11; rise = (Hw-z0)/n; ys1 = sty0+n*run # merdiven -X yuzunde, ondan arkaya cikar
    pencereli(o, W, Dp, t, z0, Hw+hp, P_, {'f': [(dx-dw/2-.02, dx+dw/2+.02, z0, z0+dh+ah+.02)], 'l': [(ys1-.1, ys1+.75, Hw, Hw+hp)]},
        [(1.0, .65, .8, 1.4, 'f'), (2.9, .65, .8, 1.4, 'f'), (0, .65, .8, 1.4, 'r'), (0, .65, .8, 1.4, 'b'), (-2.4, .65, .8, 1.4, 'b')])
    damlik(o, W, Dp, Hw, t, hp)
    for i in range(n): o.bx(-W/2-1.05, -W/2, sty0+i*run, ys1+.75, 0, z0+(i+1)*rise, P_, world=True)
    arch_door(o, dx, -Dp/2+.22, dw, dh, ah, z0, M['DOOR'], RF, fill=P_, t=.14, yf=-Dp/2)
    o.bx(dx-dw/2-.1, dx+dw/2+.1, -Dp/2-.5, -Dp/2+.04, 0, z0*.55, M['STONED'], bev=.02)
    kirisler(o, -W/2, W/2, -Dp/2, Hw-.12, 'f', 0, at=[dx+.69+k*1.38 for k in range(-2, 4)])
    # damdaki oda (sag arka)
    X0, X1, Y0, Y1, H2, t2 = .7, W/2, -1.1, Dp/2, Hw+2.7, .4; w2, d2 = X1-X0, Y1-Y0; cx, cy = (X0+X1)/2, (Y0+Y1)/2
    with o.at(cx, cy, 0):
        box4(o, w2, d2, t2, Hw, H2+.45, P_, {'l': [(-.3, .65, Hw, Hw+2.05)], 'f': [(-.2, 1.0, Hw+.9, Hw+1.9)]})
        damlik(o, w2, d2, H2, t2, .45)
        with yuzde(o, -w2/2+.18, .18, 'l'): o.card((-.45, -.005, Hw), (.9, 0, 0), (0, 0, 2.0), M['DOOR']); o.bx(-.55, .55, -.08, .04, Hw+2.0, Hw+2.12, M['DARK'])
        with yuzde(o, .4, -d2/2, 'f'): # kafesli cikma
            o.bx(-.75, .75, -.55, 0, Hw+.75, Hw+.85, M['DARK']); o.bx(-.75, .75, -.55, 0, Hw+2.05, Hw+2.15, M['DARK'])
            o.card((-.7, -.555, Hw+.85), (1.4, 0, 0), (0, 0, 1.2), M['KAFES'])
            for sx in (-1, 1): o.card((sx*.7, -.555 if sx > 0 else 0, Hw+.85), (0, .555 if sx > 0 else -.555, 0), (0, 0, 1.2), M['KAFES']) # yan kafesler disa bakar
            for sx in (-1, 1): o.cyl((sx*.6, -.5, Hw+.75), (sx*.6, -.05, Hw+.35), .05, M['DARK'], seg=5)
        frieze(o, -w2/2, w2/2, -d2/2, d2/2, H2-.62, .26, TL, k=.26, sides='fl')
    kirisler(o, X0, X1, Y0, H2-.2, 'f', 4)
    # teras tentesi
    for x in (-3.7, -.5):
        for y in (-2.6, .9): o.cyl((x, y, Hw), (x, y, Hw+(2.25 if y < 0 else 2.55)), .06, M['DARK'], seg=6)
    o.card((-3.95, -2.9, Hw+2.22), (3.7, 0, 0), (0, 4.05, .36), M['AWN'], uv=((0, 0), (1, 0), (1, 1), (0, 1)))
    P = []; xs = np.linspace(-3.95, -.25, 11)
    for i, x in enumerate(xs): P += [(x, -2.9, Hw+2.22), (x, -2.9, Hw+(1.92 if i % 2 else 2.02))]
    F = [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(len(xs)-1)]; o.poly(P, F, M['AWN'], [[(i/10, 1), ((i+1)/10, 1), ((i+1)/10, .85), (i/10, .85)] for i in range(len(F))])
    o.bx(-3.4, -1.0, -.6, .4, Hw, Hw+.12, M['RUG']); jar(o, -3.6, .7, Hw, .7); jar(o, -3.2, .85, Hw, .6)
    jar(o, 3.6, -Dp/2-.45, 0, 1.); sack(o, 3.0, -Dp/2-.5); pot(o, -W/2-1.4, sty0-.6, 0, .9)
    return o.done()
K.KIT.append(ev_avlu())

def kule():
    """gozcu / guvercin kulesi: tas kaide, hafif daralan govde, mazgalli ust"""
    o = O('Safarid_Kule'); B, Tp, H, zb = 3.9, 3.35, 8.2, 2.6
    o.bx(-B/2, B/2, -B/2, B/2, 0, zb, S, world=True); o.bx(-B/2-.08, B/2+.08, -B/2-.08, B/2+.08, zb-.12, zb+.06, RF, world=True)
    o.box(0, 0, zb+(H-zb)/2, B-.1, B-.1, H-zb, S, world=True, taper=(Tp/(B-.1), Tp/(B-.1)))
    hw = lambda z: (B-.1)/2-((B-.1)-Tp)/2*(z-zb)/(H-zb)
    o.bx(-Tp/2-.12, Tp/2+.12, -Tp/2-.12, Tp/2+.12, H, H+.22, RF, world=True)
    e = Tp/2+.06; tp = .32; zt = H+.22
    for (a0, a1, b0, b1) in ((-e, e, -e, -e+tp), (-e, e, e-tp, e), (-e, -e+tp, -e+tp, e-tp), (e-tp, e, -e+tp, e-tp)): o.bx(a0, a1, b0, b1, zt, zt+.55, S, world=True)
    for k in range(4):
        for i in range(4):
            u = -e+(i+.5)*2*e/4
            with yuzde(o, *[(u, -e), (e, u), (-u, e), (-e, -u)][k], 'frbl'[k]): o.bx(-.27, .27, 0, tp, zt+.55, zt+.98, S, world=True)
    o.bx(-e+tp, e-tp, -e+tp, e-tp, zt-.02, zt+.06, RF)
    with yuzde(o, 0, -B/2, 'f'): # kapi
        o.card((-.5, -.01, 0), (1., 0, 0), (0, 0, 1.75), M['DOOR'])
        o.bx(-.62, -.5, -.08, .02, 0, 1.85, RF); o.bx(.5, .62, -.08, .02, 0, 1.85, RF); o.bx(-.7, .7, -.1, .02, 1.75, 1.97, RF)
        o.bx(-.6, .6, -.5, 0, 0, .14, M['STONED'], bev=.02)
    for k, yon in enumerate('frbl'):
        for z, xs in ((4.0, (0,)), (5.9, (-.7, .7))):
            for u in xs:
                f = hw(z+.35)
                with yuzde(o, *[(u, -f), (f, u), (-u, f), (-f, -u)][k], yon): o.bx(-.13, .13, -.05, .06, z, z+.75, M['WIN']); o.bx(-.2, .2, -.1, .04, z-.08, z, RF)
        f = hw(7.3)
        for i in range(5):
            u = -1.05+i*.525
            with yuzde(o, *[(u, -f), (f, u), (-u, f), (-f, -u)][k], yon): o.bx(-.09, .09, -.04, .05, 7.2, 7.4, M['WIN'])
    return o.done()
K.KIT.append(kule())

def havuz():
    """sekizgen cinili havuz, ortada fiskiye"""
    o = O('Safarid_Havuz'); Sd = M['STONED']
    o.lathe(0, 0, 0, [(3.3, 0), (3.3, .05), (2.4, .05)], Sd, 8, smooth=False)
    o.lathe(0, 0, 0, [(2.35, 0), (2.35, .62), (2.48, .66), (2.48, .78), (2.02, .78), (1.98, .5)], Sd, 8, smooth=False)
    o.lathe(0, 0, 0, [(2.37, .16), (2.37, .56)], TL, 8, smooth=False, uo=0, rep=16)
    o.lathe(0, 0, .5, [(2.0, 0), (0, 0)], M['WATER'], 8)
    o.lathe(0, 0, .45, [(.55, 0), (.5, .25), (.26, .4), (.2, 1.15), (.32, 1.2), (.75, 1.32), (.78, 1.45), (.68, 1.45), (.3, 1.36)], Sd, 12)
    o.lathe(0, 0, 1.78, [(.68, 0), (0, 0)], M['WATER'], 12)
    o.lathe(0, 0, 1.78, [(.12, -.02), (.12, .3), (.2, .36), (.2, .44), (.06, .5), (.06, .62), (0, .66)], Sd, 8)
    return o.done()
K.KIT.append(havuz())

def hurma(name, H=7.0, lean=.7, n=13, seed=0):
    o = O(name); random.seed(seed)
    pts = [(lean*t*t, .15*lean*t*t, H*t) for t in np.linspace(0, 1, 9)]
    o.lathe(0, 0, 0, [(.48, 0), (.36, .2), (.3, .55)], M['BARK'], 9)
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        r0 = .3-.11*i/8; r1 = .3-.11*(i+1)/8; o.cyl(a, b, r0, M['BARK'], r1=r1, seg=8)
        if i % 2: o.ring(*b, r1+.015, .03, M['BARK'], 8, 3)
    top = Vector(pts[-1]); o.lathe(top.x, top.y, top.z-.35, [(.24, 0), (.32, .25), (.2, .55), (0, .62)], M['BARK'], 8)
    def frond(a, e0, L, droop, m, w0=.48):
        d = Vector((math.cos(a), math.sin(a), 0)); side = Vector((-math.sin(a), math.cos(a), 0)); N = 9; P, U, F = [], [], []
        p = top+Vector((0, 0, .1)); ang = e0
        for i in range(N+1):
            s = i/N; w = w0*min(1, s*3.5)*(1-s)**.5*(1 if i % 2 else .72)
            up = Vector((0, 0, 1)); fold = w*.38
            P += [tuple(p), tuple(p+side*w-up*fold), tuple(p-side*w-up*fold)]; U += [(s*3, .5), (s*3, 0), (s*3, 1)]
            p = p+(d*math.cos(ang)+Vector((0, 0, math.sin(ang))))*L/N; ang -= droop/N
        for i in range(N):
            a0 = 3*i; b0 = 3*(i+1); F += [(a0, b0, b0+1, a0+1), (a0, a0+2, b0+2, b0)]
        o.poly(P, F, m, [[U[k] for k in f] for f in F])
    for i in range(n):
        a = 2*PI*i/n+R(-.15, .15); e = R(.15, .85) if i % 3 else R(.75, 1.15); frond(a, e, R(2.5, 3.2), R(1.2, 1.9), M['LEAF'])
    for i in range(3): frond(2*PI*i/3+.4, -1.0, 1.3, .3, M['HAY'], .16)
    for i in range(3):
        a = 2*PI*i/3+.9; c = top+Vector((math.cos(a)*.35, math.sin(a)*.35, -.45))
        o.lathe(c.x, c.y, c.z-.4, [(0, 0), (.08, .08), (.13, .26), (.07, .38), (0, .4)], M['DATE'], 7, jit=.02)
    return o.done()
K.KIT.append(hurma('Safarid_Hurma', 7.2, .8, 14, 3)); K.KIT.append(hurma('Safarid_Hurma_Kisa', 4.6, .45, 12, 8))

def tente():
    """pazar tezgahi: cizgili tente, tezgahta sepetler, cuvallar, kupler"""
    o = O('Safarid_Tente'); W, Dp = 3.4, 2.2
    for sx in (-1, 1):
        o.cyl((sx*W/2, -Dp/2, 0), (sx*W/2, -Dp/2, 2.3), .06, M['DARK'], seg=6); o.cyl((sx*W/2, Dp/2, 0), (sx*W/2, Dp/2, 2.75), .06, M['DARK'], seg=6)
    o.card((-W/2-.2, -Dp/2-.4, 2.22), (W+.4, 0, 0), (0, Dp+.6, .58), M['AWN'])
    P = []; xs = np.linspace(-W/2-.2, W/2+.2, 13)
    for i, x in enumerate(xs): P += [(x, -Dp/2-.4, 2.22), (x, -Dp/2-.4, 1.98 if i % 2 else 2.08)]
    F = [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(len(xs)-1)]; o.poly(P, F, M['AWN'], [[(i/12, 1), ((i+1)/12, 1), ((i+1)/12, .9), (i/12, .9)] for i in range(len(F))])
    o.card((W/2-.05, Dp/2+.02, .7), (-W+.1, 0, 0), (0, 0, 1.6), M['RUG']); o.card((-W/2+.05, Dp/2-.02, .7), (W-.1, 0, 0), (0, 0, 1.6), M['RUG'])
    o.bx(-W/2+.15, W/2-.15, -Dp/2+.05, -Dp/2+.75, .78, .86, M['PLANK']); o.bx(-W/2+.15, W/2-.15, -Dp/2+.05, -Dp/2+.12, 0, .78, M['PLANK'])
    for x, m in ((-1.15, M['SPICE']), (-.4, M['FRUIT']), (.35, M['DATE']), (1.1, M['SPICE'])):
        o.lathe(x, -Dp/2+.42, .86, [(0, 0), (.24, 0), (.32, .14), (.33, .16), (.3, .16), (0, .12)], M['WOOD'], 10)
        o.lathe(x, -Dp/2+.42, .97, [(.29, 0), (.2, .1), (.05, .17), (0, .18)], m, 9, jit=.02)
    for x, m in ((-1.0, M['SPICE']), (-.3, M['FRUIT']), (.5, M['SPICE'])):
        o.lathe(x, -Dp/2-.45, 0, [(0, 0), (.24, 0), (.29, .15), (.28, .45), (.3, .5), (.26, .52)], M['SACK'], 9, jit=.015); o.lathe(x, -Dp/2-.45, .48, [(.27, 0), (.15, .08), (0, .12)], m, 9, jit=.02)
    jar(o, 1.25, -Dp/2-.4, 0, .9); jar(o, W/2+.4, .3, 0, 1.); pot(o, W/2+.35, -.4, 0, .8)
    o.bx(-.5, .7, .3, .95, 0, .42, M['PLANK']); o.bx(-.45, .65, .35, .9, .42, .44, M['RUG'])
    return o.done()
K.KIT.append(tente())

def firin():
    """kubbeli kil firin (tannur): sekide, onunde ekmekler, odun"""
    o = O('Safarid_Firin'); A = M['PLAS']
    o.bx(-1.7, 1.7, -1.1, 1.3, 0, .4, RF, bev=.06, world=True)
    o.lathe(0, .35, .4, [(1.0, 0), (1.0, .3), (.86, .74), (.55, 1.04), (.28, 1.16), (.24, 1.24), (.14, 1.24), (.12, 1.1)], A, 14)
    o.bx(-.48, .48, -.82, -.3, .4, .98, A, world=True); o.cyl((0, -.82, .98), (0, -.3, .98), .48, A, seg=10)
    Q = [(-.3, -.825, .42), (.3, -.825, .42)]+[(.3*math.cos(a), -.825, .8+.3*math.sin(a)) for a in np.linspace(0, PI, 8)]
    o.poly(Q, [tuple(range(len(Q)))], M['WIN'])
    for i in range(6): o.lathe(1.05, -.55, .4+i*.035, [(0, 0), (.24, 0), (.24, .03), (0, .03)], M['BREAD'], 10)
    o.cyl((-1.1, -.9, .46), (-.2, -1.9, .1), .03, M['WOOD'], seg=5); o.box(-.12, -1.98, .09, .28, .4, .03, M['WOOD'], rot=(0, 0, .73))
    logpile(o, -1.1, .8, 3, 1.0, .1, .3); jar(o, 1.3, .7, .4, .7); pot(o, -1.45, -.55, .4, .7)
    return o.done()
K.KIT.append(firin())

def kuyu():
    """kare tas bilezikli kuyu, tas sivri kemer, makara, yalak"""
    o = O('Safarid_Kuyu'); Sd = M['STONED']
    box4(o, 2.0, 2.0, .32, 0, .85, S)
    for (a0, a1, b0, b1) in ((-1.05, 1.05, -1.05, -.66), (-1.05, 1.05, .66, 1.05), (-1.05, -.66, -.66, .66), (.66, 1.05, -.66, .66)): o.bx(a0, a1, b0, b1, .85, .95, RF)
    o.bx(-.7, .7, -.7, .7, .45, .5, M['WATER'])
    for sx in (-1, 1): o.bx(sx*.85-.18, sx*.85+.18, -.18, .18, .95, 2.75, S, world=True); o.bx(sx*.85-.24, sx*.85+.24, -.24, .24, 2.75, 2.85, RF)
    for sx in (-1, 1):
        a = math.atan2(.75, .85); o.box(sx*.45, 0, 3.2, 1.2, .34, .3, S, rot=(0, sx*a, 0), world=True)
    o.lathe(0, 0, 3.5, [(.16, 0), (.12, .12), (0, .2)], RF, 8)
    o.cyl((-.85, 0, 2.62), (.85, 0, 2.62), .07, M['DARK'], seg=6)
    o.ring(0, 0, 2.45, .16, .035, M['WOOD'], 10, 4, rot=Matrix.Rotation(PI/2, 4, 'Y')); o.cyl((0, 0, 2.62), (0, 0, 2.45), .02, M['IRON'], seg=4)
    o.cyl((0, -.16, 2.45), (0, -.16, 1.35), .012, M['ROPE'], seg=4); o.lathe(0, -.16, 1.05, [(0, 0), (.14, 0), (.17, .28), (0, .28)], M['WOOD'], 9); o.ring(0, -.16, 1.3, .17, .015, M['IRON'], 9, 3)
    o.bx(1.35, 2.85, -.45, .45, 0, .55, RF, world=True); o.bx(1.43, 2.77, -.37, .37, .46, .48, M['WATER'])
    jar(o, -1.5, -.6, 0, .9); jar(o, -1.55, .2, 0, .75)
    return o.done()
K.KIT.append(kuyu())

K.KIT.append(p_cit('kerpic', m=P_, cap=RF)) # Safarid_Duvar
K.KIT.append(p_agil(cati='HAY', cit='duvar', duvar=P_)); K.KIT += hayvanlar('sigir'); K.KIT.append(p_bank('tas', M['STONED'], M['RUG'])); K.KIT.append(p_tarla(kanal=True))
K.KIT.append(p_sancak('flama', 'mizrak', 'kare')); K.KIT.append(p_erzak())

# ================= ORNEK KOY (yalniz onizleme) =================
def duzen():
    C0 = (0, 2)
    put('Safarid_Havuz', 0, 2); put('Safarid_Sancak', 4.6, -2.5)
    put('Safarid_Ev_Kubbe', -11, 9, face=C0); put('Safarid_Ev_Avlu', 2, 14.5, face=(2, 0)); put('Safarid_Ev_Kubbe', 13, 8, face=C0)
    put('Safarid_Ev_Kubbe', -9.5, -11.5, face=(0, -11.5)); put('Safarid_Kule', 15, -6, face=C0)
    t1 = put('Safarid_Tente', -6.5, -3.2, face=(0, -3)); t2 = put('Safarid_Tente', -6.8, 1.5, face=(0, 1.5)); put('Safarid_Erzak', -7.2, -6.5, rz=.3)
    put('Safarid_Firin', 8.6, 13, face=C0); put('Safarid_Kuyu', 6.5, -10, face=(0, -10)); agil_koy(25, 12, C0)
    for i, (x, y, s) in enumerate(((-3.8, 6.5, 1), (4.2, 6.8, 1), (-15, 1, 1), (9.5, 1.5, 1), (-3.5, -12, 1), (20, 3, 1), (-18, 13, 1))):
        put('Safarid_Hurma' if i % 3 else 'Safarid_Hurma_Kisa', x, y, rz=R(0, 6), s=R(.9, 1.1))
    for (x, y) in ((-26, -14), (-26, -4)): put('Safarid_Tarla', x, y, rz=PI/2)
    for i in range(4): put('Safarid_Duvar', -19.4, -16.5+i*4.05, rz=PI/2)
    b1 = put('Safarid_Bank', -3.2, 5.0); b2 = put('Safarid_Bank', 3.4, 5.4, rz=-.2); koy_halki([t1, t2], [b1, b2], (4.6, -2.5))
    zemin(cim=(.3, .3, .13), toprak=(.5, .41, .29)); agaclar(((-30, 12), (30, -14), (-6, 25), (22, 24)), ('Agac_Cali', 'Agac_Meyve'))
    for x, y, c in ((-1.5, -4.5, (.5, .15, .1)), (2.4, -3.0, (.15, .25, .45)), (-5.0, -2.5, (.35, .3, .2)), (1.5, 9, (.2, .35, .3)), (-9, -8, (.4, .35, .15))): kisi(x, y, c)
bitir(duzen, {'1_genel': ((38, -46, 31), (0, 1, 0), 30), '2_giris': ((-1.2, -27, 1.75), (0, 4, 2.8), 28),
    '3_kubbe_ev': ((-3.5, -2.5, 1.8), (-11, 9, 2.6), 30), '4_avlu_ev': ((-4, 3.5, 2.4), (2, 14.5, 3.6), 30),
    '5_kule': ((4, -16, 2.0), (12, -4, 4.0), 30), '7_kapi': ((-1.5, 4.5, 1.7), (.5, 11.25, 2.0), 32), '6_pazar': ((1.5, -7.5, 1.9), (-6.5, -.5, 1.3), 30)}, gok=(.56, .68, .86), gunes=(1, .93, .8), gunes_e=4.6)
