# SANCAK - ARION KOYU (gezinti icin yapi seti)
# Calistirma: blender -b --factory-startup -P blender/arion-koy.py -- <gecici klasor> [1 2 3 ... | all | kontrol]
# Uretir: assets/Koy_Arion.glb (her parca ayri nesne: Arion_*), blender/Koy_Arion.blend, istenirse blender/onizleme/arion_*.png
# Haritadaki Village_Arion'un buyuk hali: tas kaideli beyaz sivali evler, kiremit catilar, yuvarlak catili kuyu, tas duvarlar, selviler.
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import koyortak as K
from koyortak import *
K.basla('Arion', 31)

def tex_foliage(S=256):
    """yaprak obekleri: acik-koyu yesil lekeler, aralarda golge"""
    a = .55*vn(S//10, S//10, S)+.3*vn(S//24, S//24, S)+.15*D.rng.random((S, S)); b = vn(S//5, S//5, S)
    col = lerp(np.array([.07, .13, .04]), np.array([.3, .45, .14]), ss(a, .35, .75)); col = lerp(col, np.array([.4, .5, .18]), ss(b, .75, .95)*.6)
    return np.clip(col, 0, 1)
def tex_slats(S=256, n=10, base=(.42, .29, .17)):
    w = D.tex_wood(S, base).transpose(1, 0, 2); xx = np.mgrid[0:S, 0:S][1]/S; f = (xx*n) % 1
    col = w*(.75+.35*D.rng.random(64)[np.floor(xx*n).astype(int)])[..., None]; col[f > .72] = np.array([.03, .025, .02]); return np.clip(col, 0, 1)

c, h = tex_blocks(512, rows=7, cols=4, base=(.56, .54, .5), mortar=(.4, .38, .34), jit=.3, asp=1.6, tone=(.78, 1.15))
iSt = save('arion_tas', c); nSt = save('arion_tas_n', normal(h, 4), True)
iWa = save('arion_siva', tex_plaster(512, (.9, .88, .83), (.68, .62, .52)))
c, h = tex_tiles(512, 8, 7, (.62, .28, .15)); iTi = save('arion_kiremit', c); iTiL = save('arion_kiremit_d', c.transpose(1, 0, 2)[:, ::-1])
iDo = save('arion_kapi', tex_door(256, (.36, .2, .1), (.5, .32, .16), (.1, .06, .04), 'panels')); iSl = save('arion_cita', tex_slats())
iLf = save('arion_asma', tex_foliage()); iSh = save('arion_kepenk', D.tex_planks(256, 5, (.2, .36, .26)))
ortak_malzeme()
M.update(STONE=mat('Mat_Stone_Wall', iSt, nrm=nSt, scale=2.2), STONED=mat('Mat_Stone_Trim', iSt, (.9, .88, .84), scale=1.5), NICHE=mat('Mat_Stone_Niche', iSt, (.55, .53, .5), scale=1.2),
    WALL=mat('Mat_Plaster_White', iWa, scale=3.), BAND=mat('Mat_Plaster_Band', iWa, (.72, .4, .28), scale=3.), TILE=mat('Mat_Roof_Tile', iTi, rough=.75, scale=1.6),
    TILEL=mat('Mat_Roof_Tile_Round', iTiL, rough=.75, scale=1.4), DOOR=mat('Mat_Kapi_Boya', iDo, rough=.7), SLAT=mat('Mat_Wood_Slats', iSl, scale=1.2),
    SHUT=mat('Mat_Shutter_Green', iSh, scale=1.2), VINE=mat('Mat_Foliage_Vine', iLf, rough=.8), GRAPE=mat('Mat_Grape', col=(.2, .07, .2), rough=.35),
    FLOWER=mat('Mat_Flower_Red', col=(.62, .07, .06), rough=.8), BREAD=mat('Mat_Bread', col=(.62, .42, .2)), STREAM=mat('Mat_Water_Stream', col=(.55, .65, .7), rough=.05))
S, WA, TI, Sd = M['STONE'], M['WALL'], M['TILE'], M['STONED']
P28 = math.radians(28)

def pen(o, w, h, z):
    """yesil kepenkli pencere, tas cerceve, esikte saksi"""
    window(o, 0, 0, w, h, z, -1, shutters=True, frame=Sd, sh=M['SHUT'], bars=1)
    if z < 2.5: pot(o, -w/4, -.18, z-.1, .55); o.lathe(-w/4, -.18, z+.15, [(0, 0), (.13, .05), (.14, .14), (0, .22)], M['FLOWER'], 7, jit=.02)
def tas_kapi(o, x, y, w, h, z, m=None):
    """dikdortgen kapi, tas sovelli (lento ve yan taslar duvardan tasar)"""
    door(o, x, y+.14, w, h, z, m or M['DOOR'], Sd, fr=.1, step=Sd)
    o.bx(x-w/2-.28, x+w/2+.28, y-.06, y+.02, z+h, z+h+.3, Sd, bev=.02)
    for sx in (-1, 1): o.bx(x+sx*(w/2+.14)-.14, x+sx*(w/2+.14)+.14, y-.05, y+.02, z, z+h, Sd, bev=.02)

# ================= PARCALAR =================
def ev():
    o = O('Arion_Ev'); W, Dp, Hw, t = 6.5, 5.2, 3.0, .4; dx, dw, dh, z0 = -1.3, 1.05, 2.05, .25
    kaide(o, W, Dp, .55, S, [(dx-dw/2-.3, dx+dw/2+.3)])
    pencereli(o, W, Dp, t, 0, Hw, WA, {'f': [(dx-dw/2, dx+dw/2, 0, z0+dh)]},
        [(1.35, .75, 1.0, 1.1, 'f'), (0, .7, .95, 1.15, 'r'), (.6, .7, .95, 1.15, 'l'), (-1.4, .75, 1.0, 1.1, 'b'), (1.4, .75, 1.0, 1.1, 'b')], pen)
    tas_kapi(o, dx, -Dp/2, dw, dh, z0)
    kusak(o, W, Dp, Hw-.32, Hw-.14, M['BAND']); koseler(o, W, Dp, .55, Hw-.32, Sd)
    top = gable(o, W, Dp, Hw, .45, .35, P28, .18, TI, ridge='cyl', rm=TI, rr=.13)
    for sx in (-1, 1): gwall(o, sx*(W/2-t/2), Dp, Hw, P28, t, WA)
    baca(o, 1.9, .7, Hw, top+.75, S, .62, Sd)
    o.bx(dx+dw/2+.45, dx+dw/2+1.85, -Dp/2-.5, -Dp/2-.06, 0, .45, Sd, bev=.03)
    pot(o, dx-dw/2-.55, -Dp/2-.35, 0, .9); o.lathe(dx-dw/2-.55, -Dp/2-.35, .42, [(0, 0), (.22, .06), (.24, .2), (0, .34)], M['FLOWER'], 8, jit=.03)
    return o.done()
K.KIT.append(ev())

def ev_buyuk():
    """iki katli ev: kemerli kapi, ust katta ahsap balkon, iki baca"""
    o = O('Arion_Ev_Buyuk'); W, Dp, H1, Hw, t, z0 = 8.6, 6.6, 2.95, 5.7, .45, .3; dw, dh, ah = 1.4, 1.85, .72
    kaide(o, W, Dp, .6, S, [(-dw/2-.25, dw/2+.25)])
    pens = [(-2.75, .8, 1.1, 1.0, 'f'), (2.75, .8, 1.1, 1.0, 'f'), (-2.75, .8, 1.2, H1+.6, 'f'), (2.75, .8, 1.2, H1+.6, 'f'),
            (0, .75, 1.05, 1.05, 'r'), (0, .75, 1.1, H1+.6, 'r'), (-1.2, .75, 1.05, 1.05, 'l'), (1.2, .75, 1.1, H1+.6, 'l'),
            (-2.4, .8, 1.1, 1.0, 'b'), (2.4, .8, 1.1, H1+.6, 'b'), (-.6, .8, 1.1, H1+.6, 'b')]
    pencereli(o, W, Dp, t, 0, Hw, WA, {'f': [(-dw/2-.02, dw/2+.02, 0, z0+dh+ah+.02), (-.6, .6, H1+.2, H1+2.4)]}, pens, pen)
    arch_door(o, 0, -Dp/2+.24, dw, dh, ah, z0, M['DOOR'], Sd, fill=WA, t=.24, yf=-Dp/2)
    o.bx(-dw/2-.15, dw/2+.15, -Dp/2-.5, -Dp/2+.05, 0, z0*.6, Sd, bev=.02)
    kusak(o, W, Dp, H1, H1+.18, M['BAND']); kusak(o, W, Dp, Hw-.32, Hw-.14, M['BAND']); koseler(o, W, Dp, .6, Hw-.32, Sd)
    door(o, 0, -Dp/2+.14, 1.1, 2.15, H1+.22, M['DOOR'], M['DARK'], fr=.1, step=M['PLANK'])
    # balkon
    yb = -Dp/2-1.0; zb = H1+.22
    o.bx(-1.8, 1.8, yb, -Dp/2, zb-.12, zb, M['PLANK'])
    for x in (-1.45, 1.45): o.cyl((x, -Dp/2, zb-.85), (x, yb+.15, zb-.13), .08, M['DARK'], seg=5) # destekler kemerin disinda
    for (a, b) in (((-1.75, yb+.05), (1.75, yb+.05)), ((-1.75, yb+.05), (-1.75, -Dp/2)), ((1.75, yb+.05), (1.75, -Dp/2))):
        o.cyl((*a, zb+1.0), (*b, zb+1.0), .045, M['DARK'], seg=5); L = math.hypot(b[0]-a[0], b[1]-a[1]); n = int(L/.2)
        for k in range(n+1): p = (a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n); o.cyl((*p, zb), (*p, zb+1.0), .022 if 0 < k < n else .05, M['DARK'], seg=4)
    for x in (-1.3, 1.2): pot(o, x, yb+.35, zb, .6); o.lathe(x, yb+.35, zb+.28, [(0, 0), (.15, .05), (.17, .16), (0, .26)], M['FLOWER'], 7, jit=.02)
    top = gable(o, W, Dp, Hw, .5, .38, math.radians(26), .2, TI, ridge='cyl', rm=TI, rr=.14)
    for sx in (-1, 1): gwall(o, sx*(W/2-t/2), Dp, Hw, math.radians(26), t, WA)
    for x, y in ((-2.6, .9), (2.9, -.6)): baca(o, x, y, Hw, top+.7, S, .62, Sd)
    return o.done()
K.KIT.append(ev_buyuk())

def kuyu():
    """yuvarlak tas kuyu, dort tas sutun, konik kiremit cati, cikrik"""
    o = O('Arion_Kuyu')
    o.lathe(0, 0, 0, [(1.0, 0), (1.02, .72), (.95, .84), (.72, .84), (.7, .55)], S, 14, smooth=False)
    o.lathe(0, 0, .55, [(.7, 0), (0, 0)], M['WATER'], 14)
    for i in range(4):
        a = PI/4+i*PI/2; x, y = math.cos(a)*.88, math.sin(a)*.88
        o.lathe(x, y, .84, [(0, 0), (.15, 0), (.15, .1), (.11, .16), (.1, 1.75), (.16, 1.82), (.16, 1.92), (0, 1.92)], Sd, 8)
    z = .84+1.92
    o.lathe(0, 0, z, [(1.12, 0), (1.12, .16), (.95, .16)], Sd, 14, smooth=False)
    o.lathe(0, 0, z+.1, [(1.5, 0), (1.25, .22), (.75, .72), (.3, 1.1), (.12, 1.2)], M['TILEL'], 14, uo=0, rep=10)
    o.lathe(0, 0, z+.1, [(.15, 1.13), (.75, .64), (1.3, .1), (1.5, -.01)], M['DARK'], 14)
    o.lathe(0, 0, z+1.18, [(.15, 0), (.2, .1), (.12, .28), (0, .36)], Sd, 8)
    a = PI/4; p = Vector((math.cos(a)*.88, math.sin(a)*.88, 2.25)); o.cyl((-p.x, -p.y, 2.25), tuple(p), .08, M['WOOD'], seg=8) # cikrik
    o.cyl(tuple(p), tuple(p+Vector((.12, .12, 0))), .025, M['IRON'], seg=4); o.cyl(tuple(p+Vector((.12, .12, 0))), tuple(p+Vector((.12, .12, -.3))), .025, M['IRON'], seg=4)
    o.cyl((0, 0, 2.2), (0, 0, 1.45), .012, M['ROPE'], seg=4); o.lathe(0, 0, 1.15, [(0, 0), (.14, 0), (.17, .3), (0, .3)], M['WOOD'], 9); o.ring(0, 0, 1.4, .17, .015, M['IRON'], 9, 3)
    o.bx(1.3, 2.7, -.4, .4, 0, .5, Sd, world=True); o.bx(1.38, 2.62, -.32, .32, .42, .44, M['WATER'])
    return o.done()
K.KIT.append(kuyu())

def horreo():
    """tas ayaklar ustunde tahil ambari (mantar baslikli ayaklar, citali yanlar, kiremit cati)"""
    o = O('Arion_Ambar'); L, B = 4.6, 1.9; zf = 1.35
    for x in (-1.9, 0, 1.9):
        for y in (-.7, .7): o.bx(x-.17, x+.17, y-.17, y+.17, 0, 1.0, Sd, world=True); o.cyl((x, y, 1.0), (x, y, 1.12), .42, Sd, seg=10)
    o.bx(-L/2-.1, L/2+.1, -B/2-.12, B/2+.12, 1.12, zf, Sd, world=True)
    Hw = zf+1.75
    for sx in (-1, 1): o.bx(*sorted((sx*L/2, sx*(L/2-.3))), -B/2, B/2, zf, Hw, S, world=True); gwall(o, sx*(L/2-.15), B, Hw, math.radians(30), .3, S)
    for sy in (-1, 1):
        o.bx(-L/2+.3, L/2-.3, *sorted((sy*B/2, sy*(B/2-.08))), zf, Hw, M['SLAT'], world=True)
        for x in (-L/2+.3, 0, L/2-.3): o.bx(x-.07, x+.07, *sorted((sy*(B/2+.03), sy*(B/2-.1))), zf, Hw, M['DARK'])
        o.bx(-L/2+.25, L/2-.25, *sorted((sy*(B/2+.04), sy*(B/2-.1))), Hw-.14, Hw, M['DARK'])
    o.card((-.42, -B/2-.04, zf+.15), (.84, 0, 0), (0, 0, 1.3), M['DOOR']); o.bx(-.5, .5, -B/2-.08, -B/2+.02, zf+1.45, zf+1.55, M['DARK'])
    top = gable(o, L, B, Hw, .45, .35, math.radians(30), .16, TI, ridge='cyl', rm=TI, rr=.12)
    for sx in (-1, 1): o.lathe(sx*(L/2+.1), 0, top-.05, [(.16, 0), (.16, .12), (.08, .2), (.06, .55), (.12, .62), (0, .8)], Sd, 8)
    for i in range(4): o.bx(-.6, .6, -B/2-2.1+i*.45, -B/2-1.65+i*.45, 0, .3+i*.26, Sd, bev=.02, world=True)
    return o.done()
K.KIT.append(horreo())

def pergola():
    """asmali cardak: tas direkler, ahsap kirisler, asma yapraklari ve uzum salkimlari, masa ve sedirler"""
    o = O('Arion_Cardak'); X, Y, H = 1.9, 1.45, 2.45
    for sx in (-1, 1):
        for sy in (-1, 1): o.bx(sx*X-.15, sx*X+.15, sy*Y-.15, sy*Y+.15, 0, H, Sd, world=True)
    for sy in (-1, 1): o.bx(-X-.4, X+.4, sy*Y-.08, sy*Y+.08, H, H+.2, M['DARK'])
    for k in range(8): x = -X-.2+k*(2*X+.4)/7; o.bx(x-.05, x+.05, -Y-.35, Y+.35, H+.2, H+.3, M['DARK'])
    for i in range(34): # asma ortusu: duzensiz yaprak obekleri, iki kat
        x, y = R(-X-.3, X+.3), R(-Y-.3, Y+.3); s = R(.4, .75); z = H+.36+R(-.02, .22); a = R(0, 6); n = 6
        P = [(x+math.cos(a+k*2*PI/n)*s*R(.6, 1.2), y+math.sin(a+k*2*PI/n)*s*R(.6, 1.2), z+R(-.12, .12)) for k in range(n)]
        o.poly(P, [tuple(range(n))], M['VINE'], [[((p[0]-x)/1.4+.5, (p[1]-y)/1.4+.5) for p in P]])
    for sy in (-1, 1):
        for i in range(7): # kenarlardan sarkan duzensiz yaprak obekleri
            x = -X+i*2*X/6+R(-.2, .2); y = sy*(Y+.3); d = R(.25, .6)
            P = [(x-R(.15, .3), y, H+.38), (x+R(.15, .3), y, H+.38), (x+R(.1, .22), y+sy*R(.02, .1), H+.38-d*.45), (x+R(-.06, .06), y+sy*.06, H+.38-d), (x-R(.1, .22), y+sy*R(.02, .1), H+.38-d*.55)]
            o.poly(P, [(0, 1, 2, 3, 4)], M['VINE'], [[((q[0]-x)/.8+.5, (q[2]-H)/.8) for q in P]])
    for sx in (-1, 1): o.tube([(sx*X+.2, -Y+.2, 0), (sx*X+.25, -Y+.12, .8), (sx*X+.18, -Y+.24, 1.6), (sx*X+.22, -Y+.16, H+.3)], .06, M['DARK'], 5)
    for i in range(9): x, y = R(-X+.3, X-.3), R(-Y+.3, Y-.3); o.lathe(x, y, H-.05, [(0, -.38), (.07, -.3), (.12, -.12), (.1, 0), (0, .02)], M['GRAPE'], 6, jit=.02)
    o.bx(-1.1, 1.1, -.45, .45, .74, .8, M['PLANK'])
    for sx in (-1, 1):
        for sy in (-1, 1): o.bx(sx*.95-.04, sx*.95+.04, sy*.35-.04, sy*.35+.04, 0, .74, M['DARK'])
    for sy in (-1, 1): o.bx(-1.0, 1.0, sy*.85-.15, sy*.85+.15, .42, .48, M['PLANK']); [o.bx(x-.04, x+.04, sy*.85-.1, sy*.85+.1, 0, .42, M['DARK']) for x in (-.85, .85)]
    jar(o, -.3, .05, .8, .45); o.lathe(.25, -.1, .8, [(0, 0), (.05, 0), (.06, .12), (0, .1)], M['CLAY'], 7); o.lathe(.45, .15, .8, [(0, 0), (.05, 0), (.06, .12), (0, .1)], M['CLAY'], 7)
    o.lathe(.6, -.2, .8, [(0, 0), (.16, 0), (.18, .06), (0, .06)], M['WOOD'], 9); o.lathe(.6, -.2, .86, [(.13, 0), (.08, .06), (0, .08)], M['BREAD'], 8)
    barrel(o, X+.7, .6, 0, .32, .9)
    return o.done()
K.KIT.append(pergola())

def cesme():
    """duvar cesmesi: tas ayna, kemerli nis, oluk, uzun yalak, kiremit sacak"""
    o = O('Arion_Cesme')
    o.bx(-1.4, 1.4, 0, .55, 0, 2.4, S, world=True); o.bx(-1.5, 1.5, -.05, .6, 2.4, 2.52, Sd)
    gable(o, 2.6, .55, 2.52, .25, .22, math.radians(30), .12, TI, ridge='cyl', rm=TI, rr=.09)
    arch_door(o, 0, -.02, 1.0, .75, .52, .8, M['NICHE'], Sd, fill=None, t=.12)
    o.cyl((0, -.03, 1.15), (0, -.32, 1.12), .045, M['IRON'], seg=6); o.cyl((0, -.32, 1.1), (0, -.34, .62), .03, M['STREAM'], seg=5)
    o.bx(-1.3, 1.3, -1.05, 0, 0, .7, Sd, world=True); o.bx(-1.18, 1.18, -.93, -.1, .62, .64, M['WATER'])
    jar(o, -1.75, -.5, 0, .8); jar(o, 1.7, -.7, 0, .7)
    return o.done()
K.KIT.append(cesme())

def firin():
    """koy firini: tas kubbeli firin, kiremit sundurma, odun"""
    o = O('Arion_Firin')
    o.bx(-2.0, 2.0, 1.0, 1.45, 0, 2.55, S, world=True)
    o.bx(-1.3, 1.3, -.55, 1.0, 0, .95, S, world=True); o.lathe(0, .25, .95, [(1.05, 0), (.98, .35), (.75, .65), (.4, .84), (0, .9)], S, 14)
    o.bx(-.5, .5, -.75, -.4, .95, 1.6, S, world=True); o.cyl((0, -.75, 1.6), (0, -.4, 1.6), .5, S, seg=10)
    Q = [(-.32, -.755, .98), (.32, -.755, .98)]+[(.32*math.cos(a), -.755, 1.4+.32*math.sin(a)) for a in np.linspace(0, PI, 8)]; o.poly(Q, [tuple(range(len(Q)))], M['WIN'])
    o.cyl((.6, .7, 1.5), (.6, .7, 2.9), .14, Sd, seg=8)
    for x in (-1.85, 1.85): o.cyl((x, -1.3, 0), (x, -1.3, 2.1), .09, M['DARK'], seg=6)
    o.cyl((-2.1, -1.3, 2.1), (2.1, -1.3, 2.1), .08, M['DARK'], seg=6)
    a = math.atan2(.5, 2.9); o.box(0, -.08, 2.38, 4.6, 3.0, .16, TI, rot=(-a, 0, PI), long=0)
    logpile(o, -1.6, .2, 3, 1.1, .11, PI/2)
    o.bx(1.25, 1.95, -.95, .2, 0, .72, M['PLANK'])
    for i in range(3): o.lathe(1.6, -.75+i*.38, .72, [(0, 0), (.16, 0), (.17, .07), (.1, .13), (0, .14)], M['BREAD'], 9, sq=(1, 1.4))
    o.cyl((-.9, -1.0, .1), (.1, -1.9, .9), .03, M['WOOD'], seg=5)
    return o.done()
K.KIT.append(firin())

K.KIT.append(p_cit('tas', m=S, cap=Sd)) # Arion_Duvar
K.KIT.append(p_agil(cati='TILE', cit='duvar', duvar=S)); K.KIT += hayvanlar('sigir'); K.KIT += [p_tezgah('Tezgah', 'sebze', 'cati', TI), p_tezgah('Tezgah_Esnaf', 'esnaf', 'cati', TI), p_bank('tas', S)]; K.KIT.append(p_tarla()); K.KIT.append(p_sancak('asma', 'top', 'kare'))
K.KIT.append(p_erzak()); K.KIT.append(p_araba()); K.KIT.append(p_odun())

# ================= ORNEK KOY (yalniz onizleme) =================
def duzen():
    C0 = (0, 2)
    put('Arion_Kuyu', 0, 2, rz=.2); put('Arion_Sancak', 4.5, -2.5); put('Arion_Cesme', -10, 2.5, face=(0, 2.5))
    put('Arion_Ev', -10.5, -11, face=(0, -11)); put('Arion_Ev', 10.5, -11.5, face=(0, -11.5)); put('Arion_Ev', 12.5, 6, face=C0)
    put('Arion_Ev_Buyuk', 0, 14.5, face=(0, 0)); put('Arion_Cardak', 8, 13.5, rz=.1); put('Arion_Ev', -11, 12, face=C0)
    put('Arion_Ambar', 17, 14, rz=PI/2+.2); put('Arion_Firin', -16.5, -2, face=C0); agil_koy(26, -2, C0)
    put('Arion_Araba', 4.5, -8, rz=-.4); put('Arion_Erzak', -5.5, 9.5, rz=.2); put('Arion_Odun', -15.5, 6.5, rz=.3)
    for (x, y) in ((-28, -14), (-28, -4)): put('Arion_Tarla', x, y, rz=PI/2)
    for i in range(5): put('Arion_Duvar', -22, -18+i*4.05, rz=PI/2)
    for i in range(4): put('Arion_Duvar', -20+i*4.05, -20)
    t1 = put('Arion_Tezgah', -4.2, -6.8, face=(0, -2)); t2 = put('Arion_Tezgah_Esnaf', 7, 2.5, face=C0)
    b1 = put('Arion_Bank', -3.6, 5.6); b2 = put('Arion_Bank', 3.4, 6.2, rz=-.2); koy_halki([t1, t2], [b1, b2], (4.5, -2.5))
    zemin(cim=(.24, .3, .11), toprak=(.44, .37, .28))
    agaclar(((-6, 22), (-3, 23), (6, 23), (21, 22), (-22, 14), (-24, 10), (18, -16), (24, -10), (-34, 6), (30, 12)), ('Agac_Kavak', 'Agac_Kavak', 'Agac_Meyve', 'Agac_Mese'))
    for x, y, c in ((-1.5, -4.5, (.5, .15, .1)), (2.4, -3.0, (.15, .25, .45)), (-6.5, 1.5, (.35, .3, .2)), (1.5, 9, (.2, .35, .3)), (-8, -7, (.4, .35, .15))): kisi(x, y, c)
bitir(duzen, {'1_genel': ((38, -46, 31), (0, 1, 0), 30), '2_giris': ((-1.2, -27, 1.75), (0, 4, 2.8), 28),
    '3_ev': ((-2.5, -3.5, 1.8), (-10.5, -11, 2.4), 30), '4_buyuk_ev': ((-3.5, 2.5, 1.8), (0, 14.5, 3.4), 30),
    '5_kuyu': ((5.5, -6.5, 2.0), (-4, 2.5, 1.8), 30), '6_ambar': ((9, 4, 2.2), (17, 14, 2.4), 32), '7_cardak': ((2.5, 6, 1.9), (8, 13.5, 1.6), 32), '8_kose': ((-6.5, 8.6, 2.2), (-4.3, 11.2, 2.4), 40)},
    gok=(.53, .67, .87), gunes=(1, .95, .86), gunes_e=4.3)
