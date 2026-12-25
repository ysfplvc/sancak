# SANCAK - VALEN KOYU (gezinti icin yapi seti)
# Calistirma: blender -b --factory-startup -P blender/valen-koy.py -- <gecici klasor> [1 2 3 ... | all | kontrol]
# Uretir: assets/Koy_Valen.glb (her parca ayri nesne: Valen_*), blender/Koy_Valen.blend, istenirse blender/onizleme/valen_*.png
# Haritadaki Village_Valen'in buyuk hali: tas kaideli yarim ahsap (kirisli) beyaz evler, kiremit catilar, saz catili ahsap ahir, konik saman yiginlari.
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import koyortak as K
from koyortak import *
K.basla('Valen', 51)

c, h = tex_blocks(512, rows=7, cols=4, base=(.6, .56, .5), mortar=(.42, .39, .34), jit=.28, asp=1.7, tone=(.8, 1.15))
iSt = save('valen_tas', c); nSt = save('valen_tas_n', normal(h, 4), True)
iWa = save('valen_siva', tex_plaster(512, (.9, .87, .79), (.66, .6, .5)))
c, h = tex_tiles(512, 9, 7, (.64, .3, .17), .2, .1, True); iTi = save('valen_kiremit', c)
iBo = save('valen_tahta', D.tex_planks(512, 7, (.34, .23, .14)).transpose(1, 0, 2))
iDo = save('valen_kapi', tex_door(256, None, (.3, .3, .3), (.1, .1, .1), 'straps'))
ortak_malzeme()
M.update(STONE=mat('Mat_Stone_Wall', iSt, nrm=nSt, scale=2.2), STONED=mat('Mat_Stone_Trim', iSt, (.9, .88, .84), scale=1.5),
    WALL=mat('Mat_Plaster_White', iWa, scale=3.), TILE=mat('Mat_Roof_Tile', iTi, rough=.75, scale=1.6), BOARD=mat('Mat_Wood_Boards', iBo, scale=2.2),
    DOOR=mat('Mat_Kapi_Boya', iDo, rough=.75), FLOWER=mat('Mat_Flower_Red', col=(.62, .07, .06), rough=.8), STREAM=mat('Mat_Water_Stream', col=(.55, .65, .7), rough=.05),
    BRONZE=mat('Mat_Bronze', col=(.42, .3, .14), rough=.4, metal=1.))
S, WA, TI, Sd, DK = M['STONE'], M['WALL'], M['TILE'], M['STONED'], M['DARK']
P38 = math.radians(38)

def pen(o, w, h, z):
    window(o, 0, 0, w, h, z, -1, shutters=False, frame=DK, bars=1)
    o.bx(-w/2-.05, w/2+.05, -.36, -.12, z-.32, z-.1, M['PLANK'])
    for k in range(3): x = -w/2+.12+k*(w-.24)/2; o.lathe(x, -.24, z-.12, [(0, 0), (.1, .04), (.11, .12), (0, .2)], M['FLOWER'] if k != 1 else M['HERB'], 6, jit=.02)
def demirli(o, w, h, z):
    window(o, 0, 0, w, h, z, -1, shutters=False, frame=Sd, bars=3)
def kirisli(o, W, Dp, z0, z1, skips, posts=1.1, face_sides='fblr'):
    """dort yuze yarim ahsap cerceve. skips: {'f': [(a0, a1)], ...} kapı/pencere araliklari"""
    if 'f' in face_sides: timber_face(o, 'x', -Dp/2, -W/2, W/2, z0, z1, DK, posts, True, skips.get('f', ()), face=-1)
    if 'b' in face_sides: timber_face(o, 'x', Dp/2, -W/2, W/2, z0, z1, DK, posts, True, skips.get('b', ()), face=1)
    if 'l' in face_sides: timber_face(o, 'y', -W/2, -Dp/2, Dp/2, z0, z1, DK, posts, True, skips.get('l', ()), face=-1)
    if 'r' in face_sides: timber_face(o, 'y', W/2, -Dp/2, Dp/2, z0, z1, DK, posts, True, skips.get('r', ()), face=1)
def alinlik_kiris(o, W, Dp, Hw, pitch):
    """alinlik ucgeninde dikme ve capraz kirisler"""
    ap = Hw+Dp/2*math.tan(pitch)
    for sx in (-1, 1):
        x0, x1 = sorted((sx*W/2, sx*(W/2+.05))); xc = sx*(W/2+.025)
        o.bx(x0, x1, -.08, .08, Hw, ap-.2, DK)
        for sy in (-1, 1):
            dy, dz = -sy*Dp/2*.62, (ap-Hw)*.5; a = math.atan2(dz, dy); L = math.hypot(dy, dz)
            o.box(xc, sy*Dp/2*.62+dy/2, Hw+.08+dz/2, .05, L, .13, DK, rot=(a, 0, 0))
def skip_of(pens, kapi=None):
    sk = {}
    for u, w, h, z, yon in pens: sk.setdefault(yon, []).append((u-w/2-.12, u+w/2+.12))
    if kapi: sk.setdefault('f', []).append(kapi)
    return sk

# ================= PARCALAR =================
def ev():
    """yarim ahsap ev: tas kaide, beyaz siva ve koyu kirisler, kiremit cati, baca"""
    o = O('Valen_Ev'); W, Dp, Hw, t, zk = 6.6, 5.1, 3.1, .35, .6; dx, dw, dh, zd = -1.5, 1.0, 2.0, .76
    kaide(o, W, Dp, zk, S, [(dx-dw/2-.1, dx+dw/2+.1)])
    pens = [(.6, .7, .9, 1.35, 'f'), (2.0, .7, .9, 1.35, 'f'), (0, .65, .85, 1.4, 'r'), (-.4, .65, .85, 1.4, 'l'), (-1.6, .7, .9, 1.35, 'b'), (1.2, .7, .9, 1.35, 'b')]
    pencereli(o, W, Dp, t, 0, Hw, WA, {'f': [(dx-dw/2, dx+dw/2, 0, zd+dh)]}, pens, pen)
    kirisli(o, W, Dp, zk, Hw, skip_of(pens, (dx-dw/2-.12, dx+dw/2+.12)))
    door(o, dx, -Dp/2+.14, dw, dh, zd, M['DOOR'], DK, fr=.1, step=Sd)
    o.bx(dx-.65, dx+.65, -Dp/2-.95, -Dp/2-.55, 0, .24, Sd, bev=.02)
    for sx in (-1, 1): gwall(o, sx*(W/2-t/2), Dp, Hw, P38, t, WA)
    alinlik_kiris(o, W, Dp, Hw, P38)
    top = gable(o, W, Dp, Hw, .45, .4, P38, .18, TI, ridge='cyl', rm=TI, rr=.13)
    baca(o, 1.7, .6, Hw, top+.7, S, .62, Sd)
    o.bx(dx+dw/2+.4, dx+dw/2+1.8, -Dp/2-.5, -Dp/2-.08, .4, .46, M['PLANK']); [o.bx(x-.05, x+.05, -Dp/2-.45, -Dp/2-.13, 0, .4, DK) for x in (dx+dw/2+.55, dx+dw/2+1.65)]
    barrel(o, -W/2-.45, -1.4, 0, .3, .85)
    return o.done()
K.KIT.append(ev())

def ev_buyuk():
    """iki katli ev: tas alt kat, one tasan yarim ahsap ust kat, yuvarlak kemerli kapi, iki baca"""
    o = O('Valen_Ev_Buyuk'); W, Dp, H1, Hw, t, j = 8.8, 6.2, 3.0, 5.8, .45, .4; dw, dh = 1.3, 1.95; ah = dw/2+.02; z0 = .2
    D2 = Dp+2*j
    pens1 = [(-2.7, .7, .9, 1.2, 'f'), (2.7, .7, .9, 1.2, 'f'), (0, .7, .9, 1.2, 'r'), (0, .7, .9, 1.2, 'l'), (-2.0, .7, .9, 1.2, 'b'), (2.0, .7, .9, 1.2, 'b')]
    pencereli(o, W, Dp, t, 0, H1, S, {'f': [(-dw/2-.02, dw/2+.02, 0, z0+dh+ah+.02)]}, pens1, demirli)
    arch_door(o, 0, -Dp/2+.24, dw, dh, ah, z0, M['DOOR'], Sd, fill=S, t=.26, yf=-Dp/2)
    o.bx(-dw/2-.15, dw/2+.15, -Dp/2-.55, -Dp/2+.05, 0, .14, Sd, bev=.02)
    o.bx(-W/2-.05, W/2+.05, -D2/2-.05, D2/2+.05, H1-.05, H1+.18, DK)
    for k in range(12):
        x = -W/2+.35+k*(W-.7)/11
        for sy in (-1, 1): o.bx(x-.09, x+.09, *sorted((sy*(Dp/2-.05), sy*(D2/2+.12))), H1-.27, H1-.05, DK)
    pens2 = [(-3.0, .7, 1.0, H1+.6, 'f'), (-1.0, .7, 1.0, H1+.6, 'f'), (1.0, .7, 1.0, H1+.6, 'f'), (3.0, .7, 1.0, H1+.6, 'f'),
             (-1.2, .65, .95, H1+.65, 'r'), (1.2, .65, .95, H1+.65, 'r'), (0, .65, .95, H1+.65, 'l'), (-2.0, .7, 1.0, H1+.6, 'b'), (2.0, .7, 1.0, H1+.6, 'b')]
    pencereli(o, W, D2, .32, H1+.18, Hw, WA, {}, pens2, pen)
    kirisli(o, W, D2, H1+.18, Hw, skip_of(pens2), posts=1.0)
    for sx in (-1, 1): gwall(o, sx*(W/2-.16), D2, Hw, P38, .32, WA)
    alinlik_kiris(o, W, D2, Hw, P38)
    top = gable(o, W, D2, Hw, .45, .4, P38, .2, TI, ridge='cyl', rm=TI, rr=.14)
    for x, y in ((-2.8, .8), (3.0, -.4)): baca(o, x, y, Hw, top+.7, S, .62, Sd)
    return o.done()
K.KIT.append(ev_buyuk())

def ahir():
    """ahsap ahir: tas kaide, dikey tahta duvarlar, dik saz cati, acik iki kanatli kapi, samanlik"""
    o = O('Valen_Ahir'); W, Dp, Hw, t, zk = 8.2, 6.2, 3.3, .22, .5; gw, gh = 2.6, 2.75; P45 = math.radians(45)
    kaide(o, W, Dp, zk, S, [(-gw/2, gw/2)], d=.25)
    box4(o, W, Dp, t, zk, Hw, M['BOARD'], {'f': [(-gw/2, gw/2, zk, gh)]})
    o.bx(-gw/2, gw/2, -Dp/2-.04, -Dp/2+t, 0, .06, M['PLANK'])
    for sx in (-1, 1):
        for sy in (-1, 1): o.bx(*sorted((sx*(W/2+.05), sx*(W/2-.15))), *sorted((sy*(Dp/2+.05), sy*(Dp/2-.15))), zk, Hw, DK)
    for x in (-gw/2-.12, gw/2+.12): o.bx(x-.12, x+.12, -Dp/2-.08, -Dp/2+.1, zk, gh+.2, DK)
    o.bx(-gw/2-.24, gw/2+.24, -Dp/2-.08, -Dp/2+.1, gh, gh+.22, DK)
    with o.at(gw/2, -Dp/2-.04, 0, 2.55): o.bx(-gw/2, 0, -.06, .06, .08, gh-.05, M['BOARD']); o.box(-gw/4, -.08, gh/2, gw/2*1.05, .05, .14, DK, rot=(0, math.atan2(gh-.3, gw/2), 0)) # disa acik kanat
    o.card((-gw/2, -Dp/2+.02, .06), (gw/2, 0, 0), (0, 0, gh-.06), M['BOARD']) # kapali kanat
    for sx in (-1, 1): gwall(o, sx*(W/2-t/2), Dp, Hw, P45, t, M['BOARD'])
    top = gable(o, W, Dp, Hw, .55, .45, P45, .32, M['THATCH'], ridge='cyl', rm=M['THATCH'], rr=.24)
    with yuzde(o, W/2+.01, 0, 'r'): o.card((-.65, -.0, Hw+.35), (1.3, 0, 0), (0, 0, 1.1), M['WIN']); o.bx(-.75, .75, -.12, .02, Hw+.25, Hw+.35, DK)
    haypile(o, -1.8, 1.2, 1.4, 1.4, zk); haypile(o, 1.9, 1.6, 1.1, 1.0, zk); o.bx(-3.6, -2.4, -2.6, -1.6, zk, zk+.5, M['WOOD'])
    haypile(o, W/2+.6, 2.0, .9, .8); sack(o, -W/2-.5, -1.5)
    return o.done()
K.KIT.append(ahir())

def kuyu():
    o = O('Valen_Kuyu')
    o.lathe(0, 0, 0, [(.96, 0), (.99, .72), (.92, .82), (.7, .82), (.68, .55)], S, 14, smooth=False)
    o.lathe(0, 0, .55, [(.68, 0), (0, 0)], M['WATER'], 14)
    for sx in (-1, 1): o.bx(sx*1.08-.09, sx*1.08+.09, -.09, .09, 0, 2.2, DK)
    o.cyl((-1.0, 0, 1.4), (1.0, 0, 1.4), .1, M['WOOD'], seg=8); o.bx(1.17, 1.23, -.04, .04, 1.22, 1.42, M['IRON']); o.bx(1.17, 1.23, -.04, .3, 1.22, 1.28, M['IRON'])
    o.cyl((.1, 0, 1.32), (.1, 0, .92), .012, M['ROPE'], seg=4); o.lathe(.55, -.55, .82, [(0, 0), (.14, 0), (.17, .28), (.18, .3), (0, .3)], M['WOOD'], 9); o.ring(.55, -.55, 1.08, .17, .015, M['IRON'], 9, 3)
    top = gable(o, 2.5, 1.9, 2.15, .05, .1, math.radians(34), .14, TI, ridge='cyl', rm=TI, rr=.1)
    for sy in (-1, 1): o.bx(-1.25, 1.25, sy*.92-.05, sy*.92+.05, 2.06, 2.16, DK)
    for sx in (-1, 1): o.poly([(sx*1.2, -.95, 2.16), (sx*1.2, .95, 2.16), (sx*1.2, 0, 2.16+.95*math.tan(math.radians(34))-.04)][::sx], [(0, 1, 2)], M['PLANK'])
    o.bx(-1.25, -.55, -1.6, -1.15, 0, .45, M['WOOD']); o.bx(-1.2, -.6, -1.55, -1.2, .38, .4, M['WATER'])
    return o.done()
K.KIT.append(kuyu())

def cesme():
    """tas havuzlu cesme: dikili tas, bronz oluk, akan su"""
    o = O('Valen_Cesme'); L, B, H = 2.8, 1.5, .75
    o.bx(-L/2, L/2, -B/2, B/2, 0, .12, Sd, world=True)
    for (a0, a1, b0, b1) in ((-L/2, L/2, -B/2, -B/2+.18), (-L/2, L/2, B/2-.18, B/2), (-L/2, -L/2+.18, -B/2+.18, B/2-.18), (L/2-.18, L/2, -B/2+.18, B/2-.18)):
        o.bx(a0, a1, b0, b1, .12, H, S, world=True)
    o.bx(-L/2-.04, L/2+.04, -B/2-.04, -B/2+.22, H, H+.08, Sd); o.bx(-L/2-.04, L/2+.04, B/2-.22, B/2+.04, H, H+.08, Sd)
    o.bx(-L/2-.04, -L/2+.22, -B/2+.22, B/2-.22, H, H+.08, Sd); o.bx(L/2-.22, L/2+.04, -B/2+.22, B/2-.22, H, H+.08, Sd)
    o.bx(-L/2+.18, L/2-.18, -B/2+.18, B/2-.18, H-.15, H-.13, M['WATER'])
    o.bx(-.45, .45, B/2, B/2+.55, 0, 2.3, S, world=True); o.bx(-.55, .55, B/2-.05, B/2+.65, 2.3, 2.45, Sd); o.bx(-.4, .4, B/2+.05, B/2+.5, 2.45, 2.75, Sd, taper=(.5, .5))
    o.lathe(0, B/2-.01, 1.6, [(0, 0), (.28, 0), (.28, .04), (0, .04)], Sd, 12, rot=Matrix.Rotation(PI/2, 4, 'X'))
    o.cyl((0, B/2, 1.15), (0, B/2-.4, 1.12), .05, M['BRONZE'], seg=6); o.cyl((0, B/2-.42, 1.1), (0, B/2-.46, H-.12), .035, M['STREAM'], seg=5)
    return o.done()
K.KIT.append(cesme())

def sundurma():
    """aletlik sundurma: arka tahta duvar, kiremit tek yamacli cati, dirgen, tirpan, tirmik, ficilar"""
    o = O('Valen_Sundurma'); W, Dp = 4.4, 2.6
    o.bx(-W/2, W/2, Dp/2-.15, Dp/2, 0, 2.6, M['BOARD'], world=True)
    for x in (-W/2+.1, 0, W/2-.1): o.cyl((x, -Dp/2+.1, 0), (x, -Dp/2+.1, 2.05), .09, DK, seg=6)
    o.cyl((-W/2-.1, -Dp/2+.1, 2.05), (W/2+.1, -Dp/2+.1, 2.05), .08, DK, seg=6)
    a = math.atan2(.6, Dp); o.box(0, 0, 2.38, W+.5, math.hypot(Dp+.7, .65), .15, TI, rot=(-a, 0, PI), long=0)
    for i, x in enumerate((-1.6, -1.25, -.9)):
        o.cyl((x, Dp/2-.3, 0), (x+.1, Dp/2-.22, 1.75), .025, M['WOOD'], seg=5)
    o.box(-1.5, Dp/2-.22, 1.82, .3, .04, .05, M['IRON'], rot=(0, .1, 0)); [o.cyl((-1.6+k*.1, Dp/2-.22, 1.8), (-1.6+k*.1, Dp/2-.25, 2.05), .012, M['IRON'], seg=3) for k in range(3)]
    o.poly([(-.9, Dp/2-.21, 1.75), (-.3, Dp/2-.21, 1.62), (-.35, Dp/2-.21, 1.7)], [(0, 1, 2)], M['IRON']); o.poly([(-.35, Dp/2-.23, 1.7), (-.3, Dp/2-.23, 1.62), (-.9, Dp/2-.23, 1.75)], [(0, 1, 2)], M['IRON'])
    barrel(o, .8, .3, 0, .32, .9); barrel(o, 1.5, .5, 0, .3, .85); barrel(o, 1.15, .45, .9, .26, .7)
    sack(o, -.3, .2); sack(o, .1, .5, 0, .9); o.bx(-1.9, -.9, -.3, .5, 0, .55, M['PLANK'])
    return o.done()
K.KIT.append(sundurma())

K.KIT.append(p_cit('orgu')); K.KIT.append(p_agil(cati='THATCH', cit='kalas')); K.KIT += hayvanlar('sigir'); K.KIT += [p_tezgah('Tezgah', 'sebze', renk=((.55, .12, .1), (.88, .84, .74)), n=7), p_tezgah('Tezgah_Esnaf', 'esnaf', renk=((.55, .12, .1), (.88, .84, .74)), n=7), p_bank('tahta')]; K.KIT.append(p_tarla()); K.KIT.append(p_saman())
K.KIT.append(p_sancak('asma', 'kartal', 'kare')); K.KIT.append(p_erzak()); K.KIT.append(p_araba()); K.KIT.append(p_odun())

# ================= ORNEK KOY (yalniz onizleme) =================
def duzen():
    C0 = (0, 2)
    put('Valen_Kuyu', 0, 2, rz=.2); put('Valen_Sancak', 4.6, -2.5); put('Valen_Cesme', -7, -3.5, face=(0, -3.5))
    put('Valen_Ev', -10.5, -11, face=(0, -11)); put('Valen_Ev', 10.5, -11.5, face=(0, -11.5)); put('Valen_Ev', 12.5, 6.5, face=C0); put('Valen_Ev', -12, 8, face=C0)
    put('Valen_Ev_Buyuk', 0, 15, face=(0, 0)); put('Valen_Ahir', 19, -1, face=C0); put('Valen_Sundurma', -17.5, -2, face=C0)
    put('Valen_Saman', 25, 11, rz=.4); agil_koy(27, -13, C0)
    put('Valen_Araba', 5, -7.5, rz=-.4); put('Valen_Erzak', 6.5, 10.5, rz=-.3); put('Valen_Odun', -6.5, 10, rz=.2)
    for (x, y) in ((-28, -14), (-28, -4)): put('Valen_Tarla', x, y, rz=PI/2)
    for i in range(5): put('Valen_Cit', -21.6, -16+i*4.0, rz=PI/2)
    t1 = put('Valen_Tezgah', -4.2, -6.8, face=(0, -2)); t2 = put('Valen_Tezgah_Esnaf', 7, 2.5, face=C0)
    b1 = put('Valen_Bank', -3.6, 5.6); b2 = put('Valen_Bank', 3.4, 6.2, rz=-.2); koy_halki([t1, t2], [b1, b2], (4.6, -2.5))
    zemin(cim=(.22, .3, .11), toprak=(.38, .31, .22))
    agaclar(((-6, 24), (-2, 26), (7, 25), (16, 23), (-22, 14), (-25, 8), (19, -17), (29, 3), (-34, 6), (31, 16), (-15, 22), (34, -4)), ('Agac_Mese', 'Agac_Kayin', 'Agac_Mese2', 'Agac_Meyve'))
    for x, y, c in ((-1.5, -4.5, (.5, .15, .1)), (2.4, -3.0, (.15, .25, .45)), (-6.5, 1.5, (.35, .3, .2)), (1.5, 9, (.2, .35, .3)), (-8, -7.5, (.4, .35, .15))): kisi(x, y, c)
bitir(duzen, {'1_genel': ((38, -46, 31), (0, 1, 0), 30), '2_giris': ((-1.2, -27, 1.75), (0, 4, 2.8), 28),
    '3_ev': ((-2.5, -4.5, 1.8), (-10.5, -11, 2.6), 30), '4_buyuk_ev': ((-3.5, 3.0, 1.8), (0, 15, 3.8), 30),
    '5_ahir': ((9, -7, 2.0), (19, -1, 2.4), 32), '6_cesme_kuyu': ((2.5, -10, 2.0), (-4, -1, 1.2), 30), '7_sundurma': ((-9.5, -6.5, 1.8), (-17.5, -2, 1.3), 32)},
    gok=(.54, .66, .84), gunes=(1, .95, .87), gunes_e=4.1)
