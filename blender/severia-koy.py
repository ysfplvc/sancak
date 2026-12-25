# SANCAK - SEVERIA KOYU (gezinti icin yapi seti)
# Calistirma: blender -b --factory-startup -P blender/severia-koy.py -- <gecici klasor> [1 2 3 ... | all | kontrol]
# Uretir: assets/Koy_Severia.glb (her parca ayri nesne: Severia_*), blender/Koy_Severia.blend, istenirse blender/onizleme/severia_*.png
# Haritadaki Village_Severia'nin buyuk hali: tas temelli kutuk evler, gri tahta catilar, oymali pencere sovelleri, catili kuyu, camlar.
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import koyortak as K
from koyortak import *
K.basla('Severia', 41)

c, h = tex_blocks(512, rows=6, cols=4, base=(.5, .49, .46), mortar=(.3, .29, .26), jit=.34, asp=1.4, tone=(.7, 1.2))
iSt = save('severia_tas', c); nSt = save('severia_tas_n', normal(h, 4), True)
c, h = tex_logs(512, 4, (.4, .27, .15)); iLg = save('severia_kutuk', c)
c, h = tex_tiles(512, 11, 9, (.36, .38, .42), .3, .06, False); iSh = save('severia_padavra', c)
iDo = save('severia_kapi', tex_door(256, None, (.3, .3, .3), (.1, .1, .1), 'straps')); iPa = save('severia_boya', D.tex_planks(256, 4, (.8, .78, .7)))
iBl = save('severia_kepenk', D.tex_planks(256, 4, (.22, .36, .52))); iWh = save('severia_badana', tex_plaster(256, (.88, .87, .84), (.6, .58, .55)))
ortak_malzeme()
M.update(STONE=mat('Mat_Stone_Wall', iSt, nrm=nSt, scale=2.0), STONED=mat('Mat_Stone_Trim', iSt, (.9, .9, .88), scale=1.4),
    LOG=mat('Mat_Wood_Logs', iLg, scale=1.12), ROOF=mat('Mat_Roof_Shingle', iSh, rough=.85, scale=1.5), DOOR=mat('Mat_Kapi_Boya', iDo, rough=.75),
    PAINT=mat('Mat_Wood_Painted', iPa, rough=.7, scale=1.), SHUT=mat('Mat_Shutter_Blue', iBl, rough=.7, scale=1.), WHITE=mat('Mat_Plaster_White', iWh, scale=2.),
    BROOM=mat('Mat_Hay_Broom', col=(.32, .3, .14), rough=1.))
S, LG, RF, PA = M['STONE'], M['LOG'], M['ROOF'], M['PAINT']
P35 = math.radians(35)

def pen(o, w, h, z):
    """oymali sovelli pencere: mavi kepenkler, ucgen alinlik, alt oyma tahta"""
    window(o, 0, 0, w, h, z, -1, shutters=True, frame=PA, sh=M['SHUT'], bars=1)
    o.bx(-w/2-.2, w/2+.2, -.2, -.1, z+h+.08, z+h+.16, PA)
    o.poly([(-w/2-.16, -.2, z+h+.16), (w/2+.16, -.2, z+h+.16), (w/2*.3, -.2, z+h+.46), (-w/2*.3, -.2, z+h+.46)], [(0, 1, 2, 3)], PA)
    n = 7; P = [(w/2+.1, -.2, z-.12), (-w/2-.1, -.2, z-.12)]+[(-w/2-.1+(w+.2)*k/n, -.2, z-.3 if k % 2 else z-.42) for k in range(n+1)] # alt oyma tahta (disli)
    o.poly(P, [tuple(range(len(P)))], PA)
def susle(o, W, Dp, Hw, ovg, pitch, rm=None):
    """alinlik suslemesi: boyali saçak tahtalari, sarkan tahta, mahyada at basi"""
    half = Dp/2; rise = half*math.tan(pitch)
    for sx in (-1, 1):
        x = sx*(W/2+ovg+.04)
        for sg in (-1, 1): o.box(x, sg*(half+.2)/2, Hw+rise/2-.12, .06, (half+.25)/math.cos(pitch), .3, PA, rot=(-sg*pitch, 0, 0))
        o.bx(x-.03, x+.03, -.14, .14, Hw+rise-1.05, Hw+rise-.15, PA); o.poly([(x+sx*.031, -.14, Hw+rise-1.05), (x+sx*.031, .14, Hw+rise-1.05), (x+sx*.031, 0, Hw+rise-1.3)][::sx], [(0, 1, 2)], PA)
    x0 = W/2+ovg; z = Hw+rise+.04 # at basi (mahya kutugunun ucu)
    Q = [(x0-.2, 0), (x0+.35, 0), (x0+.55, .35), (x0+.48, .62), (x0+.28, .7), (x0+.32, .48), (x0+.12, .25), (x0-.2, .2)]
    for sy in (-1, 1): o.poly([(x, sy*.07, z+zz) for x, zz in (Q if sy < 0 else Q[::-1])], [tuple(range(len(Q)))], rm or M['DARK'])
    for a, b in zip(Q, Q[1:]+Q[:1]): o.poly([(a[0], -.07, z+a[1]), (a[0], .07, z+a[1]), (b[0], .07, z+b[1]), (b[0], -.07, z+b[1])], [(3, 2, 1, 0)], rm or M['DARK'])

# ================= PARCALAR =================
def izba():
    """kutuk ev: tas temel, oymali pencereler, gri tahta cati, sundurmali giris, badanali baca"""
    o = O('Severia_Izba'); W, Dp, Hw, z0, t = 6.4, 5.2, 3.0, .55, .3; dx, dw, dh = -1.4, .95, 1.9
    o.bx(-W/2-.05, W/2+.05, -Dp/2-.05, Dp/2+.05, 0, z0, S, world=True)
    pens = [(.4, .7, .9, 1.45, 'f'), (1.9, .7, .9, 1.45, 'f'), (-1.0, .65, .85, 1.5, 'r'), (1.0, .65, .85, 1.5, 'r'), (0, .65, .85, 1.5, 'l'), (-1.6, .7, .9, 1.45, 'b'), (1.2, .7, .9, 1.45, 'b')]
    holes = {'f': [(dx-dw/2-.02, dx+dw/2+.02, z0, z0+dh)]}
    for u, w, h, z, yon in pens: holes.setdefault(yon, []).append((u-w/2-.02, u+w/2+.02, z, z+h))
    logwall(o, W, Dp, z0, Hw, t, LG, holes)
    for u, w, h, z, yon in pens:
        with yuzde(o, *{'f': (u, -Dp/2+.12), 'b': (u, Dp/2-.12), 'l': (-W/2+.12, u), 'r': (W/2-.12, u)}[yon], yon): pen(o, w, h, z)
    door(o, dx, -Dp/2+.14, dw, dh, z0, M['DOOR'], M['DARK'], fr=.12, step=M['PLANK'])
    for i in range(3): o.bx(dx-.6, dx+.6, -Dp/2-.35-i*.32, -Dp/2-.05, 0, z0-i*.17, M['PLANK'])
    for sx in (-1, 1): o.cyl((dx+sx*.75, -Dp/2-1.25, 0), (dx+sx*.75, -Dp/2-1.25, 2.55), .07, M['DARK'], seg=6)
    with o.at(dx, -Dp/2-.65, 0, PI/2): gable(o, 1.5, 1.7, 2.55, .15, .1, math.radians(38), .1, RF, ridge='box', rm=M['DARK'])
    for sx in (-1, 1): gwall(o, sx*(W/2-t/2), Dp, Hw, P35, t, LG)
    gable(o, W, Dp, Hw-.0, .5, .5, P35, .16, RF, ridge='cyl', rm=M['WOOD'], rr=.17); susle(o, W, Dp, Hw, .5, P35)
    baca(o, .9, .4, Hw, Hw+Dp/2*math.tan(P35)+.9, M['WHITE'], .65, M['WHITE'])
    o.bx(.0, 2.6, -Dp/2-.45, -Dp/2-.05, .35, .42, M['PLANK']); [o.bx(x-.05, x+.05, -Dp/2-.4, -Dp/2-.1, 0, .35, M['DARK']) for x in (.2, 2.4)]
    return o.done()
K.KIT.append(izba())

def ev_buyuk():
    """iki katli kutuk ev: ust katta catida pencereli cikma, sundurmali giris, iki baca"""
    o = O('Severia_Ev_Buyuk'); W, Dp, H1, Hw, z0, t = 8.4, 6.6, 3.2, 5.6, .7, .32; dx, dw, dh = -2.4, 1.0, 2.0
    o.bx(-W/2-.05, W/2+.05, -Dp/2-.05, Dp/2+.05, 0, z0, S, world=True)
    pens = [(-.6, .75, .95, 1.6, 'f'), (1.0, .75, .95, 1.6, 'f'), (2.7, .75, .95, 1.6, 'f'), (-2.7, .75, 1.0, H1+.5, 'f'), (-.9, .75, 1.0, H1+.5, 'f'), (.9, .75, 1.0, H1+.5, 'f'), (2.7, .75, 1.0, H1+.5, 'f'),
            (-1.3, .7, .9, 1.6, 'r'), (1.3, .7, .9, H1+.5, 'r'), (0, .7, .9, 1.6, 'l'), (0, .7, .9, H1+.5, 'l'), (-2.2, .75, .95, 1.6, 'b'), (2.2, .75, 1.0, H1+.5, 'b'), (0, .75, 1.0, H1+.5, 'b')]
    holes = {'f': [(dx-dw/2-.02, dx+dw/2+.02, z0, z0+dh)]}
    for u, w, h, z, yon in pens: holes.setdefault(yon, []).append((u-w/2-.02, u+w/2+.02, z, z+h))
    logwall(o, W, Dp, z0, Hw, t, LG, holes)
    for u, w, h, z, yon in pens:
        with yuzde(o, *{'f': (u, -Dp/2+.12), 'b': (u, Dp/2-.12), 'l': (-W/2+.12, u), 'r': (W/2-.12, u)}[yon], yon): pen(o, w, h, z)
    kusak(o, W, Dp, H1-.02, H1+.12, PA, out=.06)
    door(o, dx, -Dp/2+.14, dw, dh, z0, M['DOOR'], M['DARK'], fr=.12, step=M['PLANK'])
    o.bx(dx-1.0, dx+1.0, -Dp/2-1.6, -Dp/2-.05, z0-.12, z0, M['PLANK'])
    for i in range(3): o.bx(dx-.55, dx+.55, -Dp/2-1.6-(i+1)*.3, -Dp/2-1.6-i*.3, 0, z0-.12-i*.19, M['PLANK'])
    for sx in (-1, 1): o.cyl((dx+sx*.9, -Dp/2-1.5, 0), (dx+sx*.9, -Dp/2-1.5, 2.95), .08, M['DARK'], seg=6)
    for sx in (-1, 1): o.cyl((dx+sx*.9, -Dp/2-1.5, z0+.85), (dx+sx*.9, -Dp/2-.1, z0+.85), .04, M['DARK'], seg=5)
    with o.at(dx, -Dp/2-.85, 0, PI/2): gable(o, 2.0, 2.2, 2.95, .15, .1, math.radians(38), .1, RF, ridge='box', rm=M['DARK'])
    for sx in (-1, 1): gwall(o, sx*(W/2-t/2), Dp, Hw, P35, t, LG)
    gable(o, W, Dp, Hw, .55, .5, P35, .17, RF, ridge='cyl', rm=M['WOOD'], rr=.18); susle(o, W, Dp, Hw, .5, P35)
    # catida cikma (pencereli kucuk alinlik)
    tn = math.tan(P35); yd = -Dp/2+.55; zs = Hw+.55*tn+.05
    o.bx(.1-1.0, .1+1.0, yd, yd+2.2, Hw, zs+1.5, LG, world=True)
    with yuzde(o, .1, yd+.12, 'f'): pen(o, .7, .85, zs+.35)
    with o.at(.1, yd+1.0, 0, PI/2): gable(o, 2.5, 2.0, zs+1.5, .25, .05, math.radians(40), .12, RF, ridge='box', rm=M['DARK'])
    with o.at(.1, yd+1.0, 0, PI/2): gwall(o, -1.25+.15, 2.0, zs+1.5, math.radians(40), .3, LG)
    for x, y in ((-2.6, .9), (2.7, .4)): baca(o, x, y, Hw, Hw+Dp/2*tn+.9, M['WHITE'], .65, M['WHITE'])
    return o.done()
K.KIT.append(ev_buyuk())

def banya():
    """kutuk hamam: alcak kapi, kucuk pencere, demir boru baca, onunde sundurma, supurgeler, odun"""
    o = O('Severia_Banya'); W, Dp, Hw, z0, t = 3.8, 3.2, 2.2, .3, .28; pb = math.radians(28); Zr = Hw+Dp/2*math.tan(pb)+.14/math.cos(pb)+.03
    o.bx(-W/2-.05, W/2+.05, -Dp/2-.05, Dp/2+.05, 0, z0, S, world=True)
    logwall(o, W, Dp, z0, Hw, t, LG, {'f': [(-1.0, -.25, z0, z0+1.6)], 'r': [(-.3, .3, 1.2, 1.6)]})
    door(o, -.625, -Dp/2+.12, .75, 1.6, z0, M['DOOR'], M['DARK'], fr=.1, step=M['PLANK'])
    with yuzde(o, W/2-.1, 0, 'r'): window(o, 0, 0, .6, .4, 1.2, -1, shutters=False, frame=M['DARK'], bars=0)
    for sx in (-1, 1): gwall(o, sx*(W/2-t/2), Dp, Hw, pb, t, LG)
    gable2(o, W, Dp, Zr, (1.35, .35), .3, pb, .14, RF, ridge='box', rm=M['DARK'])
    for x in (-W/2+.1, W/2-.1): o.cyl((x, -Dp/2-1.1, 0), (x, -Dp/2-1.1, Zr-(Dp/2+1.1)*math.tan(pb)-.2), .07, M['DARK'], seg=6)
    o.cyl((-W/2-.1, -Dp/2-1.1, Zr-(Dp/2+1.1)*math.tan(pb)-.22), (W/2+.1, -Dp/2-1.1, Zr-(Dp/2+1.1)*math.tan(pb)-.22), .06, M['DARK'], seg=6)
    o.cyl((.9, .7, Hw), (.9, .7, Zr+.5), .1, M['IRON'], seg=8); o.lathe(.9, .7, Zr+.5, [(.1, 0), (.2, .05), (.16, .12), (0, .14)], M['IRON'], 8)
    o.bx(.2, 1.7, -Dp/2-.5, -Dp/2-.1, .4, .46, M['PLANK']); [o.bx(x-.05, x+.05, -Dp/2-.45, -Dp/2-.15, 0, .4, M['DARK']) for x in (.35, 1.55)]
    o.lathe(1.2, -Dp/2-.3, .46, [(0, 0), (.15, 0), (.17, .26), (0, .26)], M['WOOD'], 9); o.ring(1.2, -Dp/2-.3, .62, .17, .015, M['IRON'], 9, 3)
    for i in range(3): x = -1.55+i*.2; o.cyl((x, -Dp/2-.12, Hw-.75), (x, -Dp/2-.12, Hw-1.1), .015, M['ROPE'], seg=3); o.lathe(x, -Dp/2-.12, Hw-1.55, [(0, 0), (.1, .1), (.09, .35), (.03, .45), (0, .45)], M['BROOM'], 6, jit=.02)
    logpile(o, W/2+.6, -.4, 4, 1.4, .12, PI/2)
    return o.done()
K.KIT.append(banya())

def kuyu():
    """kutuk bilezikli kuyu, iki direk, tahta cati, cikrik ve kova"""
    o = O('Severia_Kuyu'); r = .13
    for i in range(6):
        z = r+i*r*1.85
        for s in (-1, 1):
            if i % 2 == 0: o.cyl((-.95, s*.68, z), (.95, s*.68, z), r, M['WOOD'], seg=7)
            else: o.cyl((s*.68, -.95, z), (s*.68, .95, z), r, M['WOOD'], seg=7)
    o.bx(-.6, .6, -.6, .6, .45, .5, M['WATER'])
    for sx in (-1, 1): o.bx(sx*.95-.08, sx*.95+.08, -.1, .1, 0, 2.3, M['DARK'])
    o.cyl((-1.0, 0, 1.55), (1.0, 0, 1.55), .1, M['WOOD'], seg=8); o.bx(1.08, 1.14, -.04, .04, 1.36, 1.56, M['IRON']); o.bx(1.08, 1.14, -.04, .32, 1.36, 1.42, M['IRON'])
    o.cyl((.15, 0, 1.47), (.15, 0, 1.0), .012, M['ROPE'], seg=4); o.lathe(.15, -.1, .72, [(0, 0), (.14, 0), (.17, .28), (0, .28)], M['WOOD'], 9); o.ring(.15, -.1, .98, .17, .015, M['IRON'], 9, 3)
    gable(o, 2.4, 1.7, 2.2, .1, .1, math.radians(36), .12, RF, ridge='box', rm=M['DARK'])
    for sx in (-1, 1): o.poly([(sx*1.25, -.95, 2.22), (sx*1.25, .95, 2.22), (sx*1.25, 0, 2.22+.95*math.tan(math.radians(36))-.05)][::sx], [(0, 1, 2)], M['PLANK'])
    o.bx(1.3, 2.6, -.35, .35, 0, .45, M['WOOD']); o.bx(1.36, 2.54, -.29, .29, .38, .4, M['WATER'])
    return o.done()
K.KIT.append(kuyu())

def ambar():
    """tahil ambari: taslar ustunde kutuk govde, onde direkli sundurma, demirli kapi"""
    o = O('Severia_Ambar'); W, Dp, z0, Hw, t = 4.4, 3.2, .45, 2.75, .28; pt = math.radians(24); Zr = Hw+Dp/2*math.tan(pt)+.15/math.cos(pt)+.03 # cati alinlik duvarinin ustunde
    for x in (-1.9, 0, 1.9):
        for y in (-1.3, 1.3): o.box(x, y, z0/2, .45, .45, z0, S, bev=.04, jit=.03)
    logwall(o, W, Dp, z0, Hw, t, LG, {'f': [(-.5, .5, z0, z0+1.85)]})
    door(o, 0, -Dp/2+.12, 1.0, 1.85, z0, M['DOOR'], M['DARK'], fr=.12, step=M['PLANK'])
    for sx in (-1, 1): gwall(o, sx*(W/2-t/2), Dp, Hw, pt, t, LG)
    gable2(o, W, Dp, Zr, (1.9, .45), .35, pt, .15, RF, ridge='box', rm=M['DARK'])
    o.bx(-W/2-.2, W/2+.2, -Dp/2-1.7, -Dp/2, z0-.1, z0, M['PLANK'])
    ze = Zr-(Dp/2+1.6)*math.tan(pt)
    for x in (-W/2, 0, W/2): o.cyl((x, -Dp/2-1.55, 0), (x, -Dp/2-1.55, ze-.08), .08, M['DARK'], seg=6)
    o.cyl((-W/2-.2, -Dp/2-1.55, ze-.06), (W/2+.2, -Dp/2-1.55, ze-.06), .07, M['DARK'], seg=6)
    sack(o, -1.4, -Dp/2-.5, z0); sack(o, -1.0, -Dp/2-.4, z0, .9); sack(o, -1.2, -Dp/2-.9, z0, 1.05); barrel(o, 1.5, -Dp/2-.6, z0, .28, .75)
    return o.done()
K.KIT.append(ambar())

def kovan():
    """kutuk ari kovanlari: kesilmis kutuk, ustunde tahta kapak"""
    o = O('Severia_Kovan')
    for i, x in enumerate((-2.1, -.7, .7, 2.1)):
        o.cyl((x, 0, 0), (x, 0, .35), .3, M['DARK'], seg=8)
        h = R(.95, 1.15); o.cyl((x, 0, .35), (x, 0, .35+h), .27, M['WOOD'], seg=9)
        o.box(x, 0, .4+h, .78, .78, .07, M['PLANK'], rot=(R(-.06, .06), R(-.06, .06), R(0, .5))); o.box(x, 0, .5+h, .2, .2, .12, S, jit=.03)
        o.bx(x-.06, x+.06, -.28, -.2, .35+h*.55, .35+h*.55+.1, M['WIN'])
    return o.done()
K.KIT.append(kovan())

K.KIT.append(p_cit('kalas')); K.KIT.append(p_agil(cati='ROOF', cit='kalas')); K.KIT += hayvanlar('sigir'); K.KIT += [p_tezgah('Tezgah', 'sebze', 'cati', M['ROOF']), p_tezgah('Tezgah_Esnaf', 'esnaf', 'cati', M['ROOF']), p_bank('kutuk', M['LOG'])]; K.KIT.append(p_tarla()); K.KIT.append(p_saman())
K.KIT.append(p_sancak('flama', 'mizrak', 'tas')); K.KIT.append(p_erzak()); K.KIT.append(p_araba()); K.KIT.append(p_odun())

# ================= ORNEK KOY (yalniz onizleme) =================
def duzen():
    C0 = (0, 2)
    put('Severia_Kuyu', 0, 2, rz=.15); put('Severia_Sancak', 4.6, -2.5)
    put('Severia_Izba', -10.5, -11, face=(0, -11)); put('Severia_Izba', 10.5, -11.5, face=(0, -11.5)); put('Severia_Izba', 12, 7, face=C0); put('Severia_Izba', -12, 8, face=C0)
    put('Severia_Ev_Buyuk', 0, 15, face=(0, 0)); put('Severia_Banya', -17, -2, face=C0); put('Severia_Ambar', 17.5, -1, face=C0)
    put('Severia_Kovan', -8, 19, rz=.2); put('Severia_Saman', 22, 14, rz=.4); agil_koy(25, -12, C0)
    put('Severia_Araba', 5, -7.5, rz=-.4); put('Severia_Erzak', 6, 10.5, rz=-.3); put('Severia_Odun', -6.5, 9.5, rz=.2)
    for (x, y) in ((-28, -14), (-28, -4)): put('Severia_Tarla', x, y, rz=PI/2)
    for i in range(5): put('Severia_Cit', -21.6, -16+i*4.0, rz=PI/2)
    t1 = put('Severia_Tezgah', -4.2, -6.8, face=(0, -2)); t2 = put('Severia_Tezgah_Esnaf', 7, 2.5, face=C0)
    b1 = put('Severia_Bank', -3.6, 5.6); b2 = put('Severia_Bank', 3.4, 6.2, rz=-.2); koy_halki([t1, t2], [b1, b2], (4.6, -2.5))
    zemin(cim=(.2, .28, .1), toprak=(.34, .28, .2))
    agaclar(((-6, 24), (-2, 26), (7, 25), (16, 23), (-22, 14), (-25, 8), (19, -17), (27, 2), (-34, 6), (30, 14), (-15, 22), (33, -4)), ('Agac_Cam', 'Agac_Cam', 'Agac_Kayin', 'Agac_Cam'))
    for x, y, c in ((-1.5, -4.5, (.5, .15, .1)), (2.4, -3.0, (.15, .25, .45)), (-6.5, 1.5, (.35, .3, .2)), (1.5, 9, (.2, .35, .3)), (-8, -7, (.4, .35, .15))): kisi(x, y, c)
bitir(duzen, {'1_genel': ((38, -46, 31), (0, 1, 0), 30), '2_giris': ((-1.2, -27, 1.75), (0, 4, 2.8), 28),
    '3_izba': ((-2.5, -4.5, 1.8), (-10.5, -11, 2.6), 30), '4_buyuk_ev': ((-3.5, 2.5, 1.8), (0, 15, 3.6), 30),
    '5_kuyu': ((4.5, -6, 2.0), (-1, 3, 1.6), 30), '6_banya': ((-9, -7, 2.0), (-17, -2, 1.5), 32), '7_kovan': ((-9.5, 13.3, 1.6), (-8, 19, .8), 32), '8_ambar': ((9.5, -4.5, 2.0), (17.5, -1, 1.6), 32)},
    gok=(.55, .66, .82), gunes=(1, .95, .88), gunes_e=4.0)
