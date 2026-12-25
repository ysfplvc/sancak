# SANCAK - KAYRA KOYU (gezinti icin yapi seti)
# Calistirma: blender -b --factory-startup -P blender/kayra-koy.py -- <gecici klasor> [resim]
# Uretir: assets/Koy_Kayra.glb (her parca ayri nesne: Kayra_*), blender/Koy_Kayra.blend, istenirse blender/onizleme/kayra_*.png
# Haritadaki Village_Kayra'nin buyuk hali: beyaz keceli otaglar, saz catili bozkir tas evleri, duz damli kerpic ev, kuyu, tug, agil, tarla.
# Her parca kendi ekseninde: tabani z=0, onu (kapisi) -Y (oyunda +z). Onizleme icin ornek bir koy meydani da kurulur (disa aktarilmaz).
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector, Matrix
import doku as D
from doku import O, mat, save, vn, fbm, ss, lerp, cells, grit, normal, R, T, coll, tris
ARG = sys.argv[sys.argv.index('--')+1:]; OUT = os.path.abspath(ARG[0]); RENDER = ARG[1:]
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
D.basla(OUT, 11); PI = math.pi
import koyortak as K; K.AD = 'Kayra' # ortak hayvanlar ve zemin

# ================= DOKULAR =================
def tex_felt(S=512):
    nz = fbm(5, S, 5); fib = .5*vn(S//2, S//2, S)+.5*D.rng.random((S, S)); smudge = ss(fbm(3, S, 4), .58, .8)
    yy, xx = np.mgrid[0:S, 0:S]; st = np.abs(((xx+yy)/S*10) % 1-.5) < .012 # dikis sirasi
    col = np.array([.80, .765, .69])*(.84+.26*nz[..., None])*(.94+.09*fib[..., None])
    col = lerp(col, np.array([.60, .53, .43]), smudge*.45); col = col*(1-.09*st[..., None])
    return np.clip(col, 0, 1)
def tex_band(S=256):
    """oyali kece serit: x serit enine (0..1), y cevre boyunca (bir desen boyu)"""
    yy, xx = np.mgrid[0:S, 0:S]/S; t = (xx-.5)/.36; v = yy
    red = np.array([.42, .05, .04]); navy = np.array([.05, .07, .17]); cream = np.array([.80, .72, .55])
    img = np.ones((S, S, 3))*red; at = np.abs(xx-.5)
    img[at > .36] = navy; img[(at > .37) & (at < .41)] = cream
    w = np.abs(t-.55*np.sin(v*2*PI)); img[(at < .36) & (w < .12)] = cream # dalga
    for vc, wc in ((.25, -.42), (.75, .42)): # koc boynuzu kivrimlari
        d = np.sqrt(((v-vc)*2.6)**2+(t-wc)**2); img[(at < .36) & (np.abs(d-.27) < .075)] = cream; img[(at < .36) & (d < .09)] = navy
    return np.clip(img*(.78+.3*fbm(8, S, 4))[..., None], 0, 1)
def tex_stone(S=512):
    e, idx, n = cells(S, 8, 5, .26, .2, 1.5)
    px = S/512; joint = ss(e, 2*px, 9*px); dome = ss(e, 2*px, 30*px)
    tone = D.rng.uniform(.74, 1.2, n)[idx]; hue = D.rng.uniform(-1, 1, n)[idx]; nz = fbm(8, S, 5); nz2 = fbm(32, S, 3)
    base = np.stack([.52+.03*hue, .50+.012*hue, .455-.02*hue], -1)
    col = base*tone[..., None]*(.62+.62*nz[..., None])*(.74+.26*dome[..., None])*(.86+.28*nz2[..., None])
    col = lerp(np.array([.36, .33, .28])*(.7+.6*nz2[..., None]), col, joint)
    g = grit(S); col = col*(.8+.4*g[..., None])
    return np.clip(col, 0, 1), dome*.7*joint+.2*nz+.1*nz2+.06*g
def tex_thatch(S=512, n=5):
    yy, xx = np.mgrid[0:S, 0:S]; ph = S//n; col = np.zeros((S, S, 3))
    for i in range(n):
        a = .55*vn(150, 5, S)+.45*vn(60, 3, S); y0 = i*ph
        cut = (vn(40, 1, S)[0]*ph*.18).astype(int) # sirlarin pürüzlü alt ucu
        rows = slice(y0, y0+ph); yl = (yy[rows]-y0).astype(float)
        sh = .45+.55*ss(yl, 0, ph*.55)  # alt sira ustune gölge
        c = np.array([.52, .43, .26])*(.55+.75*a[rows][..., None])*sh[..., None]
        col[rows] = c
        for x in range(S): col[y0:y0+max(0, cut[x]), x] *= .55
    gray = ss(fbm(3, S, 4), .45, .75); col = lerp(col, col.mean(-1, keepdims=True)*np.array([.95, .96, 1.0]), gray*.55)
    return np.clip(col*(.8+.35*fbm(6, S, 4))[..., None], 0, 1)
def tex_adobe(S=512):
    nz = fbm(4, S, 5); nz2 = fbm(20, S, 3); yy = np.mgrid[0:S, 0:S][0]
    tro = .5+.5*np.sin(yy/S*2*PI*7+fbm(3, S, 3)*6)
    col = np.array([.60, .47, .33])*(.78+.36*nz[..., None])*(.9+.14*nz2[..., None])*(.95+.06*tro[..., None])
    fl = vn(S//14, S//2, S) > .86; col[fl] = col[fl]*.55+np.array([.78, .66, .42])*.45 # saman lifleri
    pit = vn(S//3, S//3, S) < .1; col[pit] *= .8
    return np.clip(col, 0, 1)
def tex_door(S=512):
    p = D.tex_planks(S, 5, (.30, .2, .12)).transpose(1, 0, 2); g = p.mean(-1)/max(1e-3, p.mean())
    yy, xx = np.mgrid[0:S, 0:S]/S; X = (xx-.5)*2; Y = (yy-.5)*2
    col = np.array([.50, .16, .06])*(.55+.55*g[..., None])
    gold = np.array([.72, .52, .2]); navy = np.array([.06, .08, .18])
    b = np.minimum(1-np.abs(X), 1-np.abs(Y))
    col[(b > .06) & (b < .11)] = gold*(.7+.3*g[(b > .06) & (b < .11)][..., None])
    d = np.abs(X)/.55+np.abs(Y)/.42; col[d < 1] = gold; col[d < .85] = navy; col[d < .55] = np.array([.50, .16, .06]); col[d < .3] = gold
    for sx in (-1, 1):
        for sy in (-1, 1):
            d2 = np.abs(X-sx*.6)/.16+np.abs(Y-sy*.68)/.16; col[d2 < 1] = gold
    return np.clip(col, 0, 1)
def tex_crop(S=256):
    """ekin saplari: dikey ince cizgiler, ustte basaklar (v yukari)"""
    yy, xx = np.mgrid[0:S, 0:S]; a = .6*vn(90, 3, S)+.4*vn(40, 2, S); v = yy/S
    col = lerp(np.array([.34, .36, .12]), np.array([.78, .62, .26]), ss(v, .05, .7)*(.6+.4*fbm(4, S, 3)))
    col = col*(.55+.7*a[..., None]); head = (v > .72)*(vn(60, 12, S) > .45); col[head] = col[head]*.6+np.array([.85, .68, .3])*.4
    return np.clip(col, 0, 1)
def tex_dirt(S=512):
    nz = fbm(4, S, 6); g = grit(S); pb = vn(S//6, S//6, S) > .83
    col = np.array([.36, .29, .20])*(.7+.55*nz[..., None])*(.85+.3*g[..., None]); col[pb] = col[pb]*.6+np.array([.55, .52, .46])*.4
    return np.clip(col, 0, 1)

c, h = tex_stone(); iSt = save('kayra_tas', c); nSt = save('kayra_tas_n', normal(h, 4), True)
iFe = save('kayra_kece', tex_felt()); iBa = save('kayra_serit', tex_band()); iTh = save('kayra_saz', tex_thatch()); iAd = save('kayra_kerpic', tex_adobe())
iCr = save('kayra_ekin', tex_crop()); iWd = save('kayra_ahsap', D.tex_wood()); iPl = save('kayra_tahta', D.tex_planks()); iRu = save('kayra_kilim', D.tex_rug(256)); iDo = save('kayra_kapi', tex_door(256))

# oyun (03a) adinda Fabric/Felt/Hay/Crop/Banner/Faction gecen malzemeyi iki yuzlu, otekileri tek yuzlu cizer
FELT = mat('Mat_Felt_Yurt', iFe, scale=2.2); FELT2 = mat('Mat_Felt_Dark', iFe, (.66, .6, .52), scale=2.2); BAND = mat('Mat_Felt_Band', iBa, rough=1., scale=.38)
STONE = mat('Mat_Stone_Wall', iSt, nrm=nSt, scale=2.4); STONED = mat('Mat_Stone_Trim', iSt, (.72, .7, .66), scale=1.8)
THATCH = mat('Mat_Roof_Thatch', iTh, rough=1., scale=1.9); HAY = mat('Mat_Hay_Straw', iTh, (1., .93, .74), rough=1., scale=1.2)
ADOBE = mat('Mat_Adobe_Warm', iAd, scale=2.6); ROOFE = mat('Mat_Adobe_Roof', iAd, (.78, .7, .6), scale=2.6); SOIL = mat('Mat_Field_Soil', iAd, (.5, .4, .3), scale=1.8)
WOOD = mat('Mat_Wood_Timber', iWd, scale=1.3); DARK = mat('Mat_Wood_Dark', iWd, (.55, .5, .46), scale=1.5); PLANK = mat('Mat_Wood_Planks', iPl, scale=1.7)
RUG = mat('Mat_Fabric_Rug', iRu, rough=1., scale=1.); DOOR = mat('Mat_Kapi_Boya', iDo, rough=.75, scale=1.)
ROPE = mat('Mat_Rope', col=(.29, .21, .13), rough=1.); WIN = mat('Mat_Window_Dark', col=(.035, .03, .028), rough=.8)
IRON = mat('Mat_Iron_Dark', col=(.07, .07, .075), rough=.55, metal=.7); GOLD = mat('Mat_Gold', col=(.78, .56, .2), rough=.35, metal=1.)
HAIR = mat('Mat_Horse_Hair', col=(.10, .075, .06), rough=1.); HAIRW = mat('Mat_Horse_Hair_Light', col=(.74, .7, .63), rough=1.)
ACC = mat('Mat_Faction_Accent', col=(.36, .035, .03), rough=.95) # oyunda sahip kralligin rengi
HIDE = mat('Mat_Fabric_Hide', col=(.47, .33, .2), rough=.9); LEATHER = mat('Mat_Leather', col=(.26, .12, .05), rough=.6)
WATER = mat('Mat_Water_Well', col=(.03, .07, .09), rough=.08); ASH = mat('Mat_Ash', col=(.09, .085, .08), rough=1.)
EMBER = mat('Mat_Ember_Glow', col=(.5, .1, .02), emis=(1, .2, .03), es=3.); CROP = mat('Mat_Crop_Wheat', iCr, rough=1., scale=.82); WASH = mat('Mat_Plaster_White', iAd, (1., .97, .9), scale=2.6)
STEW = mat('Mat_Stew', col=(.3, .14, .05), rough=.3); HERB = mat('Mat_Herb', col=(.2, .25, .1))
SACK = mat('Mat_Fabric_Sack', col=(.45, .37, .24), rough=1.)
CLAY = mat('Mat_Clay_Pot', col=(.43, .21, .1), rough=.8)

# ================= YARDIMCILAR =================
def wall(o, ax, c, t, a0, a1, z0, z1, m, holes=()):
    """duz duvar (ax 'x': x boyunca, y=c) bosluklu: holes [(a0, a1, z0, z1)]"""
    cuts = sorted({a0, a1, *[h[0] for h in holes], *[h[1] for h in holes]})
    for p, q in zip(cuts, cuts[1:]):
        hh = next((h for h in holes if h[0] <= p+1e-6 and q <= h[1]+1e-6), None)
        for za, zb in ([(z0, z1)] if not hh else [(z0, hh[2]), (hh[3], z1)]):
            if zb-za < .01: continue
            if ax == 'x': o.bx(p, q, c-t/2, c+t/2, za, zb, m, world=True)
            else: o.bx(c-t/2, c+t/2, p, q, za, zb, m, world=True)
def gable(o, W, Dp, Hw, ove, ovg, pitch, t, m, ridge=True):
    """beşik cati: mahya x boyunca. Doner: mahya ust yuksekligi"""
    half = Dp/2+ove; rise = half*math.tan(pitch); L = half/math.cos(pitch)+.06
    for sg in (-1, 1):
        n = Vector((0, sg*math.sin(pitch), math.cos(pitch))); mid = Vector((0, sg*half/2, Hw+rise/2))-n*t/2
        o.box(mid.x, mid.y, mid.z, W+2*ovg, L, t, m, rot=(-sg*pitch, 0, 0), long=0)
    if ridge: o.cyl((-W/2-ovg-.05, 0, Hw+rise-.02), (W/2+ovg+.05, 0, Hw+rise-.02), .2, m, seg=7)
    return Hw+rise
def gwall(o, x, Dp, Hw, pitch, t, m):
    """kalkan ucgeni (x yerinde, kalinlik t)"""
    ap = Hw+Dp/2*math.tan(pitch); P = []
    for xx in (x-t/2, x+t/2): P += [(xx, -Dp/2, Hw), (xx, Dp/2, Hw), (xx, 0, ap)]
    o.poly(P, [(2, 1, 0), (3, 4, 5), (1, 4, 3, 0), (2, 5, 4, 1), (0, 3, 5, 2)], m)
def door(o, x, y, w, h, z=0., m=DOOR, frame=DARK, fr=.11):
    """kapi kanadi (on yuz -Y) ve kasa"""
    o.card((x-w/2, y-.005, z), (w, 0, 0), (0, 0, h), m)
    for sx in (-1, 1): o.bx(x+sx*(w/2+fr/2)-fr/2, x+sx*(w/2+fr/2)+fr/2, y-.1, y+.06, z, z+h+fr, frame)
    o.bx(x-w/2-fr, x+w/2+fr, y-.12, y+.06, z+h, z+h+fr*1.2, frame); o.bx(x-w/2-.05, x+w/2+.05, y-.16, y+.06, z-.04, z+.04, STONED)
    if z > .15: o.bx(x-w/2-.08, x+w/2+.08, y-.62, y-.12, 0, z*.5, STONED, bev=.02) # esik basamagi
def window(o, x, y, w, h, z, face=-1, shutters=True):
    """pencere: on yuzu face (-1: -Y, +1: +Y) yonunde; acik kepenkli"""
    o.bx(x-w/2, x+w/2, y-.04, y+.04, z, z+h, WIN)
    yo = y+face*.06
    for sx in (-1, 1): o.bx(x+sx*w/2-.05, x+sx*w/2+.05, yo-.05, yo+.05, z-.05, z+h+.05, DARK)
    o.bx(x-w/2-.1, x+w/2+.1, yo-.07, yo+.07, z-.1, z-.02, DARK); o.bx(x-w/2-.08, x+w/2+.08, yo-.06, yo+.06, z+h, z+h+.1, DARK)
    o.bx(x-.025, x+.025, yo-.02, yo+.02, z, z+h, DARK)
    if shutters:
        for sx in (-1, 1): o.box(x+sx*(w/2+.26), yo+face*.12, z+h/2, w/2, .04, h, PLANK, rot=(0, 0, sx*face*-.55))
def pot(o, x, y, z=0., s=1.): o.lathe(x, y, z, [(0, 0), (.14*s, 0), (.22*s, .18*s), (.2*s, .36*s), (.1*s, .46*s), (.12*s, .52*s), (0, .5*s)], CLAY, 10)
def sack(o, x, y, z=0., s=1.): o.lathe(x, y, z, [(0, 0), (.2*s, 0), (.26*s, .12*s), (.25*s, .32*s), (.15*s, .46*s), (.055*s, .52*s), (.1*s, .6*s), (0, .56*s)], SACK, 9, jit=.016*s)
def haypile(o, x, y, r=.9, h=.8): o.lathe(x, y, 0, [(0, 0), (r, 0), (r*.95, h*.35), (r*.7, h*.75), (r*.3, h*.97), (0, h)], HAY, 10, jit=.05)

# ================= PARCALAR =================
KIT = []
def otag(name, Rr, Hw, Hr, seg, rc, dw, dh, big=False):
    """keceli otag (yurt): kapisi -Y. seg 2 mod 4 olmali (kapi bir yuzun ortasina gelir)"""
    o = O(name); ap = Rr*math.cos(PI/seg)
    o.lathe(0, 0, 0, [(Rr+.05, 0), (Rr+.05, .3), (Rr, .34)], FELT2, seg, smooth=False)
    o.lathe(0, 0, 0, [(Rr, .3), (Rr+.03, Hw*.55), (Rr, Hw)], FELT, seg, smooth=False)
    o.lathe(0, 0, 0, [(Rr+.03, Hw-.52), (Rr+.035, Hw-.14)], BAND, seg, smooth=False, uo=0, rep=max(4, round(2*PI*Rr/.4)))
    if big: o.lathe(0, 0, 0, [(Rr+.055, .36), (Rr+.06, .74)], BAND, seg, smooth=False, uo=0, rep=max(4, round(2*PI*Rr/.4)))
    for z in ((.85, Hw-.62) if not big else (.82, Hw-.62)): o.ring(0, 0, z, Rr+.04, .03, ROPE, seg, 4)
    e0, e1 = (Rr+.24, Hw-.14), (Rr+.06, Hw+.06); m1 = (Rr*.6, Hw+(Hr-Hw)*.6); top = (rc+.12, Hr-.04)
    o.lathe(0, 0, 0, [e0, e1, m1, top, (rc+.04, Hr)], FELT, seg)
    o.lathe(0, 0, 0, [(Rr, Hw-.04), e0], FELT2, seg, smooth=False)
    d = Vector((m1[0]-e1[0], m1[1]-e1[1])).normalized(); nn = Vector((d.y, -d.x)) # catı seridi (sacagin ustunde)
    if nn.y < 0: nn = -nn
    p0 = Vector(e1)+d*.25+nn*.02; p1 = p0+d*.4
    o.lathe(0, 0, 0, [tuple(p0), tuple(p1)], BAND, seg, uo=0, rep=max(4, round(2*PI*p0.x/.4)))
    nr = 10 if big else 8 # catidaki baglama ipleri
    for i in range(nr):
        a = 2*PI*(i+.5)/nr; ca, sa = math.cos(a), math.sin(a)
        pts = [(ca*(r+.03), sa*(r+.03), z+.03) for r, z in (e0, e1, m1, top)]
        o.tube(pts, .022, ROPE, 4)
    o.ring(0, 0, Hr+.02, rc, .075, DARK, seg, 4); o.lathe(0, 0, 0, [(rc, Hr-.01), (0, Hr-.12)], WIN, seg)
    for ang in (0, PI/2): # tundugun capraz kemerleri
        ca, sa = math.cos(ang), math.sin(ang); o.tube([(ca*rc*k, sa*rc*k, Hr+.02+.3*(1-k*k)) for k in (-1, -.6, -.2, .2, .6, 1)], .035, DARK, 5)
    dy = -Rr-.1; door(o, 0, dy, dw, dh, .08)
    o.cyl((-dw/2-.12, dy-.12, dh+.3), (dw/2+.12, dy-.12, dh+.3), .1, RUG, seg=8) # sarili kapi orfusu
    if big:
        for sx in (-1, 1): o.bx(sx*.35-.45, sx*.35+.45, dy-.95, dy-.2, 0, .14, STONED, bev=.03, jit=.02) # basamak taslari
        o.bx(-.6, .6, dy-.55, dy-.06, .14, .24, STONED, bev=.02)
    return o.done()
KIT.append(otag('Kayra_Otag_Buyuk', 4.0, 2.05, 4.6, 26, .75, 1.2, 1.78, True))
KIT.append(otag('Kayra_Otag', 2.9, 1.75, 3.6, 22, .55, 1.0, 1.55))

def ev_tas():
    """bozkir tas evi: saz cati, ahsap kusaklar, ocak bacasi"""
    o = O('Kayra_Ev_Tas'); W, Dp, Hw, t = 6.4, 5.0, 2.55, .45; z0 = .3; dx, dw, dh = -1.0, 1.05, 1.95
    o.bx(-W/2-.1, W/2+.1, -Dp/2-.1, Dp/2+.1, 0, z0, STONED, world=True)
    wall(o, 'x', -Dp/2+t/2, t, -W/2, W/2, z0, Hw, STONE, [(dx-dw/2, dx+dw/2, z0, dh), (1.05, 1.75, 1.05, 1.65)])
    wall(o, 'x', Dp/2-t/2, t, -W/2, W/2, z0, Hw, STONE, [(-1.6, -.9, 1.05, 1.65), (.9, 1.6, 1.05, 1.65)])
    for sx in (-1, 1): wall(o, 'y', sx*(W/2-t/2), t, -Dp/2+t, Dp/2-t, z0, Hw, STONE, [(-.35, .35, 1.05, 1.65)])
    o.bx(-W/2+t, W/2-t, -Dp/2+t, Dp/2-t, z0, z0+.05, PLANK)
    for z in (1.0, 2.28): # ahsap kusak
        for sy in (-1, 1):
            y0, y1 = sorted((sy*(Dp/2+.04), sy*(Dp/2-.06))); x0, x1 = sorted((sy*(W/2+.04), sy*(W/2-.06)))
            if z < 1.5 and sy < 0: # kapinin iki yani
                o.bx(-W/2-.04, dx-dw/2-.12, y0, y1, z, z+.13, DARK); o.bx(dx+dw/2+.12, W/2+.04, y0, y1, z, z+.13, DARK)
            else: o.bx(-W/2-.04, W/2+.04, y0, y1, z, z+.13, DARK)
            o.bx(x0, x1, -Dp/2+.06, Dp/2-.06, z, z+.13, DARK) # on/arka kusaklarin arasina oturur
    door(o, dx, -Dp/2+.16, dw, dh-z0, z0, DOOR)
    window(o, 1.4, -Dp/2+.12, .7, .6, 1.05, -1)
    for x in (-1.25, 1.25): window(o, x, Dp/2-.12, .7, .6, 1.05, 1)
    for sx in (-1, 1):
        o.bx(sx*(W/2)-.04, sx*(W/2)+.04, -.35, .35, 1.05, 1.65, WIN)
        o.bx(sx*(W/2+.06)-.05, sx*(W/2+.06)+.05, -.45, .45, .95, 1.05, DARK); o.bx(sx*(W/2+.06)-.05, sx*(W/2+.06)+.05, -.45, .45, 1.65, 1.75, DARK)
    pitch = math.radians(40)
    for sx in (-1, 1): gwall(o, sx*(W/2-t/2), Dp, Hw, pitch, t, STONE)
    hr = gable(o, W, Dp, Hw, .55, .4, pitch, .3, THATCH)
    o.bx(-W/2-.5, W/2+.5, -.09, .09, hr+.08, hr+.24, DARK) # mahya mertegi
    o.bx(1.6, 2.2, .45, 1.05, Hw, hr+.75, STONE, world=True); o.bx(1.52, 2.28, .37, 1.13, hr+.75, hr+.9, STONED)
    o.bx(dx+.9, dx+2.0, -Dp/2-.75, -Dp/2-.35, .38, .46, WOOD) # kapi onu sedir
    for x in (dx+1.0, dx+1.9): o.bx(x-.06, x+.06, -Dp/2-.7, -Dp/2-.4, 0, .38, DARK)
    pot(o, dx-.95, -Dp/2-.45); pot(o, dx-1.35, -Dp/2-.35, s=.75)
    for k in range(3): # yan duvarda odun yigini
        for j in range(4-k): y = -1.9+j*.32+k*.16; o.cyl((-W/2-.15, y, .14+k*.25), (-W/2-1.15, y, .14+k*.25), .13, WOOD, seg=7)
    return o.done()
KIT.append(ev_tas())

def ev_kerpic():
    """duz damli kerpic ev: tas temel, cikik mertek uclari, sundurma, merdiven, tandir yaninda"""
    o = O('Kayra_Ev_Kerpic'); W, Dp, Hw, t = 7.6, 5.6, 2.95, .5; z0 = .45; dx, dw, dh = -1.6, 1.25, 2.1
    o.bx(-W/2-.08, W/2+.08, -Dp/2-.08, Dp/2+.08, 0, z0, STONE, world=True)
    wall(o, 'x', -Dp/2+t/2, t, -W/2, W/2, z0, Hw, ADOBE, [(dx-dw/2, dx+dw/2, z0, dh), (.9, 1.55, 1.25, 1.85), (2.5, 3.15, 1.25, 1.85)])
    wall(o, 'x', Dp/2-t/2, t, -W/2, W/2, z0, Hw, ADOBE, [(-.3, .35, 1.25, 1.85)])
    for sx in (-1, 1): wall(o, 'y', sx*(W/2-t/2), t, -Dp/2+t, Dp/2-t, z0, Hw, ADOBE, [(-.3, .3, 1.3, 1.8)] if sx > 0 else [])
    o.bx(-W/2+t, W/2-t, -Dp/2+t, Dp/2-t, z0, z0+.05, PLANK)
    o.bx(-W/2-.12, W/2+.12, -Dp/2-.12, Dp/2+.12, Hw, Hw+.22, ROOFE, world=True) # dam
    for sy in (-1, 1): o.bx(-W/2-.12, W/2+.12, sy*(Dp/2+.12)-(.26 if sy > 0 else 0), sy*(Dp/2+.12)+(0 if sy > 0 else .26), Hw+.22, Hw+.55, ADOBE, world=True)
    for sx in (-1, 1): o.bx(sx*(W/2+.12)-(.26 if sx > 0 else 0), sx*(W/2+.12)+(0 if sx > 0 else .26), -Dp/2+.14, Dp/2-.14, Hw+.22, Hw+.55, ADOBE, world=True)
    for i in range(9): # mertek uclari
        x = -W/2+.5+i*(W-1)/8
        for sy in (-1, 1): o.cyl((x, sy*(Dp/2-.2), Hw-.12), (x, sy*(Dp/2+.42), Hw-.12), .085, DARK, seg=6)
    for x in (-2.5, 1.4): o.cyl((x, -Dp/2-.1, Hw+.36), (x, -Dp/2-.6, Hw+.3), .07, DARK, seg=5) # oluk
    door(o, dx, -Dp/2+.16, dw, dh-z0, z0, DOOR)
    for x0 in (.9, 2.5): # pencere kafesi
        o.bx(x0, x0+.65, -Dp/2+.17, -Dp/2+.21, 1.25, 1.85, WIN)
        for k in range(4): o.bx(x0+.08+k*.165-.02, x0+.08+k*.165+.02, -Dp/2+.08, -Dp/2+.13, 1.25, 1.85, DARK)
        o.bx(x0-.06, x0+.71, -Dp/2+.02, -Dp/2+.14, 1.18, 1.25, DARK); o.bx(x0-.06, x0+.71, -Dp/2+.02, -Dp/2+.14, 1.85, 1.94, DARK)
    o.bx(-.3, .35, Dp/2-.21, Dp/2-.17, 1.25, 1.85, WIN); o.bx(W/2-.21, W/2-.17, -.3, .3, 1.3, 1.8, WIN)
    def wash(ax, c, a0, a1, b0, b1, w, bottom=True):
        """acikligin (a0..a1, b0..b1) cevresinde kirecli serit; ax 'x': y=c duvarinda, 'y': x=c duvarinda"""
        R4 = [(a0-w, a0, b0-(w if bottom else 0), b1+w), (a1, a1+w, b0-(w if bottom else 0), b1+w), (a0, a1, b1, b1+w)]+([(a0, a1, b0-w, b0)] if bottom else [])
        for p0, p1, q0, q1 in R4:
            if ax == 'x': o.bx(p0, p1, c-.025, c+.025, q0, q1, WASH)
            else: o.bx(c-.025, c+.025, p0, p1, q0, q1, WASH)
    wash('x', -Dp/2-.005, dx-dw/2, dx+dw/2, z0+.02, dh, .2, False)
    for x0 in (.9, 2.5): wash('x', -Dp/2-.005, x0, x0+.65, 1.25, 1.85, .15)
    wash('x', Dp/2+.005, -.3, .35, 1.25, 1.85, .15); wash('y', W/2+.005, -.3, .3, 1.3, 1.8, .15)
    o.bx(-W/2+.02, W/2-.02, -Dp/2-.035, -Dp/2+.02, Hw-.38, Hw-.3, WASH) # saçak alti kusak
    # sundurma
    px0, px1, py = -3.3, .1, -Dp/2-2.0
    for x in (px0+.12, px1-.12): o.cyl((x, py+.12, 0), (x, py+.12, 2.42), .1, DARK, seg=7); o.bx(x-.2, x+.2, py-.05, py+.3, 2.38, 2.5, DARK)
    o.bx(px0, px1, py-.02, py+.22, 2.45, 2.6, DARK)
    for i in range(6): x = px0+.2+i*(px1-px0-.4)/5; o.box(x, (py-Dp/2)/2, 2.66, .1, -Dp/2-py+.35, .1, DARK, rot=(-.07, 0, 0))
    o.box((px0+px1)/2, (py-.2-Dp/2)/2, 2.78, px1-px0+.4, -Dp/2-py+.6, .12, THATCH, rot=(-.07, 0, 0), long=0)
    o.bx(px0+.3, px0+1.6, py+.5, py+.9, .4, .48, WOOD); [o.bx(x-.05, x+.05, py+.55, py+.85, 0, .4, DARK) for x in (px0+.4, px0+1.5)]
    # merdiven (dama)
    lx = W/2+.25
    for sy in (-1, 1): o.cyl((lx+.75, sy*.28+.9, 0), (lx, sy*.28+.9, Hw+.95), .045, DARK, seg=5)
    for k in range(9):
        f = (k+.6)/9.6; o.cyl((lx+.75*(1-f), .62, (Hw+.95)*f), (lx+.75*(1-f), 1.18, (Hw+.95)*f), .035, WOOD, seg=5)
    with o.at(0, 0, Hw+.22): haypile(o, 2.1, .9, .9, .55) # damda saman
    sack(o, -2.6, -.9+0, Hw+.22); sack(o, -2.1, -1.2, Hw+.22, .85)
    # tandir
    tx, ty = 2.3, -Dp/2-1.25
    o.lathe(tx, ty, 0, [(.72, 0), (.76, .32), (.62, .78), (.3, 1.0), (.22, 1.04)], ADOBE, 12)
    o.lathe(tx, ty, 0, [(.22, 1.04), (0, .96)], ASH, 12); o.lathe(tx, ty, 1.02, [(0, 0), (.27, 0), (.27, .05), (.05, .1), (0, .14)], DARK, 10)
    o.bx(tx-.18, tx+.18, ty-.72, ty-.6, .06, .36, ASH); pot(o, tx+.95, ty+.2, s=.9); pot(o, tx+1.2, ty-.25, s=.7)
    return o.done()
KIT.append(ev_kerpic())

def ambar():
    o = O('Kayra_Ambar'); W, Dp = 3.2, 2.6
    for sx in (-1, 1):
        for sy in (-1, 1): o.bx(sx*(W/2-.2)-.2, sx*(W/2-.2)+.2, sy*(Dp/2-.2)-.2, sy*(Dp/2-.2)+.2, 0, .45, STONED, bev=.03, jit=.02)
    o.bx(-W/2, W/2, -Dp/2, Dp/2, .45, .58, DARK)
    for sy in (-1, 1): o.bx(-W/2+.05, W/2-.05, sy*(Dp/2-.06)-.06, sy*(Dp/2-.06)+.06, .58, 2.2, PLANK, long=0)
    for sx in (-1, 1): o.bx(sx*(W/2-.06)-.06, sx*(W/2-.06)+.06, -Dp/2+.05, Dp/2-.05, .58, 2.2, PLANK, long=1)
    for sx in (-1, 1):
        for sy in (-1, 1): o.bx(sx*(W/2)-.09, sx*(W/2)+.09, sy*(Dp/2)-.09, sy*(Dp/2)+.09, .45, 2.25, DARK)
    o.card((-.42, -Dp/2-.015, .62), (.84, 0, 0), (0, 0, 1.4), DOOR); o.bx(-.5, .5, -Dp/2-.08, -Dp/2+.02, 2.02, 2.12, DARK)
    p = math.radians(38)
    for sx in (-1, 1): gwall(o, sx*(W/2-.06), Dp, 2.2, p, .12, PLANK)
    gable(o, W, Dp, 2.2, .4, .35, p, .22, THATCH)
    o.cyl((-.5, -Dp/2-.55, .15), (.5, -Dp/2-.55, .15), .16, WOOD, seg=7) # basamak kutugu
    sack(o, 1.05, -Dp/2-.55); sack(o, 1.45, -Dp/2-.4, s=.9); sack(o, 1.2, -Dp/2-.95, s=.8)
    return o.done()
KIT.append(ambar())

def kuyu():
    o = O('Kayra_Kuyu')
    o.lathe(0, 0, 0, [(.96, 0), (.99, .72), (.92, .82), (.7, .82), (.68, .55)], STONE, 14, smooth=False)
    o.lathe(0, 0, .55, [(.68, 0), (0, 0)], WATER, 14)
    for sx in (-1, 1): o.bx(sx*1.08-.08, sx*1.08+.08, -.08, .08, 0, 2.15, DARK)
    o.cyl((-1.0, 0, 1.38), (1.0, 0, 1.38), .1, WOOD, seg=8); o.bx(1.16, 1.22, -.04, .04, 1.2, 1.4, IRON); o.bx(1.16, 1.22, -.04, .3, 1.2, 1.26, IRON)
    o.cyl((.1, 0, 1.3), (.1, 0, .9), .012, ROPE, seg=4)
    o.lathe(.55, -.55, .82, [(0, 0), (.14, 0), (.17, .28), (.18, .3), (0, .3)], WOOD, 9); o.ring(.55, -.55, 1.08, .17, .015, IRON, 9, 3)
    p = math.radians(32)
    gable(o, 2.5, 1.9, 2.05, .0, .1, p, .16, THATCH, ridge=False); o.bx(-1.4, 1.4, -.07, .07, 2.05+.95*math.tan(p), 2.05+.95*math.tan(p)+.12, DARK)
    for sy in (-1, 1): o.bx(-1.25, 1.25, sy*.92-.05, sy*.92+.05, 2.0, 2.1, DARK)
    o.bx(-1.25, -.55, -1.6, -1.15, 0, .45, WOOD); o.bx(-1.2, -.6, -1.55, -1.2, .38, .4, WATER) # suluk
    return o.done()
KIT.append(kuyu())

def tug():
    """tug direği: at kili sorguclar, altin tepelik, krallik renginde flama"""
    o = O('Kayra_Tug')
    o.lathe(0, 0, 0, [(1.0, 0), (.88, .32), (.55, .58), (.22, .7), (0, .72)], STONED, 11, jit=.06, smooth=False)
    o.cyl((0, 0, .5), (0, 0, 6.6), .1, DARK, r1=.07, seg=8)
    o.lathe(0, 0, 6.6, [(0, 0), (.08, 0), (.16, .12), (.05, .38), (0, .62)], GOLD, 8, smooth=False); o.ring(0, 0, 6.55, .09, .035, GOLD, 8, 4)
    for i, (a, m) in enumerate(((0, HAIR), (2.1, HAIR), (4.2, HAIRW), (1.05, HAIR), (3.15, HAIR))):
        r = .1 if i < 3 else .07; ca, sa = math.cos(a)*r, math.sin(a)*r; L = 1.15 if i < 3 else .85
        o.lathe(ca, sa, 6.5, [(0, -L-.03), (.04, -L), (.11, -L*.7), (.15, -.32), (.1, -.04), (0, 0)], m, 8, jit=.012)
    o.ring(0, 0, 6.48, .11, .04, GOLD, 8, 4)
    P = [(0, 0, 5.3), (2.0, .06, 4.9), (1.55, -.04, 4.62), (2.0, .08, 4.35), (0, 0, 3.95)]; P = [(x+.08, y, z) for x, y, z in P]
    U = [(0, 1), (1, .7), (.78, .5), (1, .3), (0, 0)]
    o.poly(P, [(0, 1, 2, 3, 4)], ACC, [U])
    return o.done()
KIT.append(tug())

def ocak():
    o = O('Kayra_Ocak')
    for i in range(11):
        a = 2*PI*i/11; o.box(math.cos(a)*.78, math.sin(a)*.78, .12, .34, .26, .25, STONED, rot=(0, 0, a), bev=.04, jit=.04)
    o.lathe(0, 0, .02, [(.7, 0), (0, 0)], ASH, 12)
    for a in (0, 1.1, 2.3): o.cyl((math.cos(a)*.55, math.sin(a)*.55, .08), (-math.cos(a)*.45, -math.sin(a)*.45, .2), .08, DARK, seg=6)
    for i in range(7): o.box(R(-.3, .3), R(-.3, .3), .07, R(.08, .16), R(.08, .16), .06, EMBER, rot=(0, 0, R(0, 3)))
    ap = (0, 0, 2.0)
    for i in range(3): a = 2*PI*i/3+.3; o.cyl((math.cos(a)*1.15, math.sin(a)*1.15, 0), ap, .045, DARK, seg=5)
    o.cyl(ap, (0, 0, 1.18), .015, IRON, seg=4)
    o.lathe(0, 0, .62, [(0, 0), (.22, .02), (.38, .2), (.37, .46), (.41, .5), (.39, .52), (.3, .44)], IRON, 14)
    o.lathe(0, 0, 1.03, [(.3, 0), (0, 0)], STEW, 12)
    o.tube([(-.4, 0, 1.12), (-.3, 0, 1.2), (0, 0, 1.24), (.3, 0, 1.2), (.4, 0, 1.12)], .012, IRON, 4)
    for a in (.6, 3.6): # oturma kutuklari
        ca, sa = math.cos(a), math.sin(a); c0 = Vector((ca*2.1, sa*2.1, .2)); tg = Vector((-sa, ca, 0))*.85
        o.cyl(tuple(c0-tg), tuple(c0+tg), .2, DARK, seg=7)
    return o.done()
KIT.append(ocak())

def at_direk():
    o = O('Kayra_At_Direk')
    for x in (-1.8, 0, 1.8): o.cyl((x, 0, 0), (x, 0, 1.25), .1, DARK, seg=7)
    o.cyl((-2.05, 0, 1.1), (2.05, 0, 1.1), .07, WOOD, seg=6)
    o.bx(-1.45, 1.45, -.95, -.45, 0, .5, WOOD); o.bx(-1.37, 1.37, -.88, -.52, .4, .42, WATER)
    for sy in (-1, 1): o.card((-1.25, sy*.09, .55), (.75, 0, 0), (0, -sy*.0, .58), RUG)
    o.box(-.88, 0, 1.2, .78, .5, .05, RUG)
    o.lathe(.95, 0, 1.12, [(0, 0), (.24, 0), (.22, .1), (.12, .16), (0, .14)], LEATHER, 8, sq=(1.5, 1.)) # eyer
    for sy in (-1, 1): o.cyl((.95, sy*.22, 1.12), (.95, sy*.28, .7), .012, LEATHER, seg=3); o.ring(.95, sy*.28, .66, .05, .012, IRON, 6, 3)
    return o.done()
KIT.append(at_direk())

def kurutma():
    o = O('Kayra_Kurutma')
    for x in (-1.7, 1.7):
        for sy in (-1, 1): o.cyl((x, sy*.75, 0), (x, -sy*.06, 2.25), .055, DARK, seg=5)
    o.cyl((-2.0, 0, 2.1), (2.0, 0, 2.1), .06, WOOD, seg=6)
    o.card((-1.45, -.04, .75), (1.5, 0, 0), (0, 0, 1.3), RUG); o.card((-1.45, .04, .75), (1.5, 0, 0), (0, 0, 1.3), RUG)
    P = [(.25, 0, 2.08), (1.45, 0, 2.08), (1.5, 0, 1.6), (1.35, 0, 1.0), (1.05, 0, .7), (.65, 0, .72), (.35, 0, 1.05), (.2, 0, 1.6)]
    P = [(x, .03 if i % 2 else -.03, z) for i, (x, y, z) in enumerate(P)]; n = len(P)
    o.poly(P, [tuple(range(n))], HIDE)
    for i in range(4): x = -1.6+i*.08; o.cyl((x, 0, 2.06), (x, 0, 1.55-i*.06), .04, HERB, seg=4)
    return o.done()
KIT.append(kurutma())

def agil():
    """agil: direk-ve-kalasli citle cevrili, arkada saz catili barinak, onde acik kapi"""
    o = O('Kayra_Agil'); W, Dp = 9.0, 7.0; gx = .9
    pts = []
    for sy in (-1, 1):
        for k in range(7): pts.append((-W/2+k*W/6, sy*Dp/2))
    for sx in (-1, 1):
        for k in range(1, 5): pts.append((sx*W/2, -Dp/2+k*Dp/5))
    for x, y in pts:
        if y < 0 and abs(x) < gx-.01: continue
        o.cyl((x, y, 0), (x, y, 1.35), .085, WOOD, seg=6)
    o.cyl((-gx, -Dp/2, 0), (-gx, -Dp/2, 1.4), .1, DARK, seg=6); o.cyl((gx, -Dp/2, 0), (gx, -Dp/2, 1.4), .1, DARK, seg=6)
    def rails(a, b):
        for z in (.62, 1.12): o.cyl((a[0], a[1], z), (b[0], b[1], z), .05, WOOD, seg=5)
    C = [(-W/2, -Dp/2), (-W/2, Dp/2), (W/2, Dp/2), (W/2, -Dp/2)]
    rails(C[0], C[1]); rails(C[1], C[2]); rails(C[2], C[3]); rails(C[3], (gx, -Dp/2)); rails((-gx, -Dp/2), C[0])
    with o.at(gx, -Dp/2, 0, -1.25): # acik kapi kanadi
        for z in (.35, .8, 1.22): o.bx(0, 1.75, -.04, .04, z-.06, z+.06, PLANK)
        o.box(.87, 0, .8, .1, .06, 1.15, PLANK, rot=(0, .55, 0))
    for x in (-3.6, -.2, 3.2):
        for y in (1.6, 3.35): o.cyl((x, y, 0), (x, y, 2.3 if y > 2 else 1.95), .1, DARK, seg=6)
    o.cyl((-3.8, 1.6, 1.95), (3.4, 1.6, 1.95), .08, DARK, seg=6); o.cyl((-3.8, 3.35, 2.3), (3.4, 3.35, 2.3), .08, DARK, seg=6)
    a = math.atan2(.35, 1.75); o.box(-.2, 2.45, 2.25, 7.8, 2.45, .2, THATCH, rot=(a, 0, 0), long=0)
    o.bx(-3.2, -1.2, 2.6, 3.3, 0, .45, WOOD); haypile(o, -2.2, 2.95, .6, .45); haypile(o, 2.0, 2.6, 1.1, 1.0); haypile(o, 3.0, 2.9, .8, .7)
    o.bx(1.5, 3.7, -2.4, -1.9, 0, .4, WOOD); o.bx(1.58, 3.62, -2.33, -1.97, .32, .34, WATER)
    return o.done()
KIT.append(agil())
KIT += K.hayvanlar('sigir', 'koyun') # bozkir halki: sigir ve koyun
K.M.update(DARK=DARK, PLANK=PLANK, WOOD=WOOD, SACK=SACK, IRON=IRON, STONE=STONE, STONED=STONED)
KIT += [K.p_tezgah('Tezgah', 'sebze', renk=((.55, .1, .07), (.85, .78, .62), (.1, .12, .25), (.85, .78, .62)), n=8), K.p_tezgah('Tezgah_Esnaf', 'esnaf', renk=((.55, .1, .07), (.85, .78, .62), (.1, .12, .25), (.85, .78, .62)), n=8), K.p_bank('tahta', minder=RUG)]

def cit():
    """orgu cit, 4 m (x boyunca, ortasi 0)"""
    o = O('Kayra_Cit'); xs = [-2+i*.5 for i in range(9)]
    for x in xs: o.cyl((x, 0, 0), (x+R(-.02, .02), R(-.02, .02), 1.15+R(-.05, .08)), .045, DARK, seg=5)
    for z in (.3, .6, .9):
        for i, (a, b) in enumerate(zip(xs, xs[1:])):
            y = (.04 if (i+int(z*10)) % 2 else -.04); o.box((a+b)/2, y, z, b-a+.06, .05, .2, WOOD, rot=(0, 0, (-1 if y > 0 else 1)*.16))
    return o.done()
KIT.append(cit())

def tarla():
    o = O('Kayra_Tarla'); W, Dp = 10., 7.
    o.bx(-W/2, W/2, -Dp/2, Dp/2, 0, .1, SOIL, world=True, bev=.06)
    k = .82 # ekin: ust kenari tirtikli (basakli) ince seritler, iki yuzlu malzeme
    for i in range(9):
        y0 = -Dp/2+.55+i*(Dp-1.1)/8
        for dy in (-.1, .1):
            xs = [-W/2+.4+n*.24 for n in range(int((W-.8)/.24)+1)]; P, F, U = [], [], []
            for n, x in enumerate(xs):
                zt = R(.62, .82) if n % 2 == 0 else R(.42, .55); y = y0+dy+R(-.03, .03)+.04*math.sin(x*1.3+i)
                P += [(x, y, .1), (x, y, zt)]; U += [(x/k, .1/k), (x/k, zt/k)]
            for n in range(len(xs)-1): F.append((2*n, 2*n+2, 2*n+3, 2*n+1))
            o.poly(P, F, CROP, [[U[a] for a in f] for f in F])
    for sy in (-1, 1): o.box(0, sy*(Dp/2+.05), .07, W, .3, .14, SOIL, world=True, taper=(1, .4))
    # korkuluk
    o.cyl((3.2, .1, 0), (3.2, .1, 2.0), .05, DARK, seg=5); o.cyl((2.6, .1, 1.5), (3.8, .1, 1.5), .04, DARK, seg=5)
    o.lathe(3.2, .1, 1.9, [(0, 0), (.16, .04), (.17, .2), (0, .34)], SACK, 7); o.lathe(3.2, .1, 2.1, [(0, 0), (.36, 0), (.2, .1), (.1, .28), (0, .3)], HAY, 8)
    o.box(3.2, .1, 1.3, .62, .22, .7, SACK, taper=(1.5, 1))
    return o.done()
KIT.append(tarla())

def odun():
    o = O('Kayra_Odun')
    for k in range(4):
        for j in range(4-k):
            y = -.6+j*.34+k*.17; z = .15+k*.27; o.cyl((-.65, y, z), (.65, y+R(-.04, .04), z), .14+R(-.02, .02), WOOD, seg=7)
    o.cyl((1.4, .1, 0), (1.4, .1, .48), .3, DARK, seg=9)
    o.cyl((1.25, .0, .48), (1.75, -.5, 1.05), .03, WOOD, seg=5); o.box(1.25, 0, .5, .08, .22, .14, IRON, rot=(.0, -.5, .8))
    for i in range(4): o.box(1.0+R(0, .9), -.6+R(-.2, .2), .06, .45, .12, .1, WOOD, rot=(0, 0, R(0, 3)))
    return o.done()
KIT.append(odun())

# ================= DISA AKTAR =================
os.makedirs(os.path.join(ROOT, 'assets'), exist_ok=True); GLB = os.path.join(ROOT, 'assets', 'Koy_Kayra.glb')
bpy.ops.object.select_all(action='DESELECT')
for k in KIT: k.select_set(True)
bpy.ops.export_scene.gltf(filepath=GLB, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_image_format='AUTO', export_animations=False)
print('PARCA', '\n'.join(f'{k.name}: {tris(k)} ucgen, {[round(d, 1) for d in k.dimensions]} m' for k in KIT))
print('TOPLAM UCGEN', sum(tris(k) for k in KIT), 'GLB', round(os.path.getsize(GLB)/1024), 'KB')

# ================= ORNEK KOY (yalniz onizleme) =================
bpy.data.collections['Kit'].hide_render = True; DZ = coll('Duzen')
def put(key, x, y, rz=0., face=None):
    src = bpy.data.objects[key]; ob = src.copy(); ob.location = (x, y, 0)
    if face is not None: ob.rotation_euler = (0, 0, math.atan2(face[0]-x, -(face[1]-y)))
    else: ob.rotation_euler = (0, 0, rz)
    DZ.objects.link(ob); return ob
C0 = (0, 2)
put('Kayra_Otag_Buyuk', 0, 15, face=(0, 0)); put('Kayra_Tug', 5.6, 10.5); put('Kayra_Kuyu', 0, 1, rz=.3); put('Kayra_Ocak', -6.5, 5)
put('Kayra_Otag', -12, 10, face=C0); put('Kayra_Otag', 12.5, 11, face=C0); put('Kayra_Otag', -14.5, -2, face=C0)
put('Kayra_Ev_Tas', -9.5, -13, face=(0, -13)); put('Kayra_Ev_Kerpic', 10.5, -13.5, face=(0, -13.5)); put('Kayra_Ev_Tas', 15, 1.5, face=C0)
put('Kayra_Ambar', -15.5, -10, rz=-PI/2-.2); K.agil_koy(24, 15, C0, 'sigir', pf=put, ad='Kayra'); K.agil_koy(26, 1, C0, 'koyun', pf=put, ad='Kayra'); put('Kayra_Kurutma', -6.5, 15, face=C0)
t1 = put('Kayra_Tezgah', -4.2, -6.8, face=(0, -2)); t2 = put('Kayra_Tezgah_Esnaf', 7, 2.5, face=C0)
b1 = put('Kayra_Bank', -3.6, 5.6); b2 = put('Kayra_Bank', 3.4, 6.2, rz=-.2); K.koy_halki([t1, t2], [b1, b2], (5.6, 10.5))
put('Kayra_At_Direk', 5.5, -7, rz=PI/2); put('Kayra_Odun', -13.8, -15.5, rz=.2)
for (x, y) in ((-26, -14), (-26, -4)): put('Kayra_Tarla', x, y, rz=PI/2)
for i in range(4): put('Kayra_Cit', -31.2, -15.5+i*4.1, rz=PI/2)
for i in range(3): put('Kayra_Cit', -28.6+i*4.1, -19.6)
# zemin: cimen + koy meydaninin topragi + yol
K.zemin()
try: # agaclar (oyundaki agac modelleri)
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'assets', 'Prop_Agaclar.glb'))
    tr = [o for o in set(bpy.data.objects)-old if o.type == 'MESH' and 'Uzak' not in o.name and 'Cali' not in o.name]
    for o in set(bpy.data.objects)-old:
        for c in list(o.users_collection): c.objects.unlink(o)
    tr.sort(key=lambda o: o.name)
    for i, (x, y) in enumerate(((-22, 18), (-25, 9), (22, -15), (33, -9), (-4, 26), (9, 24), (30, 26), (-34, 4))):
        ob = tr[i % len(tr)].copy(); ob.parent = None; ob.location = (x, y, 0); ob.rotation_euler = (0, 0, R(0, 6)); ob.scale = (1, 1, 1); DZ.objects.link(ob)
except Exception as e: print('AGAC YOK', e)
def kisi(x, y, c):
    m = mat('Manken_'+str(len(D.SCALE)), col=c); o = O('Manken', col='Duzen'); o.lathe(x, y, 0, [(0, 0), (.22, 0), (.25, .9), (.2, 1.45), (.12, 1.5), (0, 1.5)], m, 10); o.lathe(x, y, 1.5, [(0, 0), (.06, .02), (.12, .14), (.1, .27), (0, .31)], m, 10); o.done()
for x, y, c in ((-1.5, -4, (.5, .15, .1)), (2.2, -3.2, (.15, .25, .45)), (-5.5, 2.5, (.35, .3, .2)), (1.3, 11, (.2, .35, .3)), (-8, -10, (.4, .35, .15))): kisi(x, y, c)
# parca dizisi (her parca ayri, yan yana)
xs = 200.
for k in KIT:
    w = max(k.dimensions.x, k.dimensions.y); ob = k.copy(); ob.location = (xs+w/2, 0, 0); DZ.objects.link(ob); xs += w+2.5
SETX = (200, xs)
dz = [o for o in DZ.objects if o.name.split('.')[0] in [k.name for k in KIT]]
print('KOY ORNEGI', len(dz), 'parca,', sum(tris(o) for o in dz), 'ucgen,', sum(len(o.data.materials) for o in dz), 'cizim (parca x malzeme),', len({m.name for k in KIT for m in k.data.materials}), 'farkli malzeme')

# ================= ISIK VE KAMERA =================
w = bpy.data.worlds.new('gok'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.52, .66, .86, 1); b.inputs[1].default_value = 1.1
l = bpy.data.lights.new('gunes', 'SUN'); l.energy = 4.2; l.color = (1, .94, .84); l.angle = .03; so = bpy.data.objects.new('gunes', l); so.rotation_euler = (math.radians(48), 0, math.radians(35)); sc.collection.objects.link(so)
CAMS = {}
def cam(k, loc, tgt, lens=32):
    c = bpy.data.cameras.new(k); c.lens = lens; c.clip_end = 1000; o = bpy.data.objects.new('Kamera_'+k, c); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); CAMS[k] = o
cam('1_genel', (36, -44, 30), (0, 0, 0), 30)
cam('2_giris', (-1.2, -27, 1.75), (0, 4, 2.6), 28)
cam('3_otag', (8.5, 1.5, 2.0), (-.5, 14, 2.4), 28)
cam('4_tas_ev', (2.5, -5.5, 1.8), (-9.5, -13.5, 2.2), 30)
cam('5_kerpic_ev', (-1.5, -6.5, 1.8), (10, -15, 2.0), 30)
cam('6_agil_tarla', (-14, 4, 3.5), (-27, -10, .5), 30)
cam('0_koyun', *K.AGIL_CAM[1], 30); cam('p_pazar', *K.HALK_CAM[0], 30); cam('m_meydan', (-1, -5.5, 2.2), (0, 6, 1.0), 30); cam('8_sigir', *K.AGIL_CAM[0], 30)
cam('7_parcalar', ((SETX[0]+SETX[1])/2, -48, 30), ((SETX[0]+SETX[1])/2, 0, 1), 34)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5
sc.render.resolution_x, sc.render.resolution_y = 1280, 720; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'Koy_Kayra.blend'), compress=True)
if RENDER:
    pr = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try: pr.compute_device_type = t; pr.get_devices()
        except Exception: continue
        if any(d.type == t for d in pr.devices):
            for d in pr.devices: d.use = d.type == t
            sc.cycles.device = 'GPU'; print('GPU', t); break
    PV = os.path.join(HERE, 'onizleme'); os.makedirs(PV, exist_ok=True)
    for k, c in CAMS.items():
        if 'all' not in RENDER and k[0] not in RENDER and 'resim' not in RENDER: continue
        sc.camera = c; sc.render.filepath = os.path.join(PV, 'kayra_'+k+'.png'); sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); print('RESIM', k)
# ================= OYUNDAKI GIBI DENETIM (tek yuzlu malzemelerde ters yuz gorunmez) =================
if 'kontrol' in RENDER:
    import re
    for m in bpy.data.materials:
        if not re.search('Fabric|Awning|Foliage|Palm|Pine|Cypress|Hay|Crop|Felt|Linen|Banner|Faction', m.name, re.I): m.use_backface_culling = True
    en = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]; sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in en else 'BLENDER_EEVEE_NEXT'
    mx = (SETX[0]+SETX[1])/2; half = (SETX[1]-SETX[0])/2
    for k, (a, b) in {'on_sol': ((SETX[0]-4, -14, 4), (SETX[0]+half*.45, 0, 1.5)), 'on_sag': ((SETX[1]+4, -14, 4), (SETX[1]-half*.45, 0, 1.5)),
                      'arka_sol': ((SETX[0]-4, 14, 4), (SETX[0]+half*.45, 0, 1.5)), 'arka_sag': ((SETX[1]+4, 14, 4), (SETX[1]-half*.45, 0, 1.5))}.items():
        cam('k_'+k, a, b, 22); sc.camera = CAMS['k_'+k]; sc.render.filepath = os.path.join(OUT, 'kontrol_'+k+'.png'); bpy.ops.render.render(write_still=True); print('KONTROL', k)
