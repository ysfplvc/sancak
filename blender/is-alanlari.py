# SANCAK - KOY IS ALANLARI (gezinti icin): balikcilik, yel degirmeni, kerestecilik, madencilik
# Calistirma: blender -b --factory-startup -P blender/is-alanlari.py -- <gecici klasor> [1 2 3 ... | all | kontrol]
# Uretir: assets/Koy_Is.glb (her parca ayri nesne: Is_*), blender/Koy_Is.blend, istenirse blender/onizleme/is_*.png
# Oyundaki koy meslekleri (05a: Fishing, GrainMill, Livestock, Lumber, Mining) icin koyun kenarina konan is alanlari.
# Parcalar kulturden bagimsiz (ahsap, tas, saz): her krallikta ayni is alani kullanilir.
# Hayvancilik koyu icin yeni parca yok: kulturun kendi agili (<Kultur>_Agil) ve hayvanlari cogaltilir. Degirmen koyunde kulturun tarlalari da konur.
# Is_Degirmen_Pervane ayri parca: orijini gobek; oyunda Is_Degirmen'in (0, -2.95, 6.4) noktasina (Blender ekseni) konur, kendi Y ekseninde doner.
# Is_Kayik ayri parca: suda hafifce sallanabilir. Is_Iskele: kara ucu +Y, tahta ust yuzu z .62, direkler z -1.2'ye iner (su yuzu ~0).
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import koyortak as K
from koyortak import *
K.basla('Is', 61)

# ================= DOKULAR =================
def tex_rock(S=512, base=(.46, .43, .39)):
    yy = np.mgrid[0:S, 0:S][0]/S; nz = fbm(3, S, 6); nz2 = fbm(12, S, 4); g = grit(S); cr = D.crack(S)
    st = .5+.5*np.sin(yy*2*PI*5+fbm(2, S, 3)*5) # kat kat tabakalar
    col = np.array(base)*(.6+.62*nz[..., None])*(.85+.25*nz2[..., None])*(.9+.12*st[..., None])*(.85+.25*g[..., None])
    col = col*(1-.55*cr)[..., None]; col = lerp(col, np.array([.24, .27, .13]), ss(fbm(4, S, 4), .62, .82)*.35)
    return np.clip(col, 0, 1), .6*nz+.3*nz2-.4*cr
def tex_ore(S=256):
    c, h = tex_rock(S, (.28, .24, .21)); sp = (.6*vn(S//6, S//6, S)+.4*vn(S//14, S//14, S)) > .68
    c[sp] = np.array([.58, .3, .12])*(.8+.3*fbm(6, S, 3))[sp][..., None]; return np.clip(c, 0, 1)
def tex_net(S=256):
    yy, xx = np.mgrid[0:S, 0:S]/S; n = 12; L = 0.
    for v in ((xx+yy)*n % 1, (xx-yy)*n % 1): d = np.minimum(v, 1-v); L = np.maximum(L, 1-ss(d, .03, .075))
    col = lerp(np.array([.1, .09, .075])*(.8+.4*fbm(5, S, 3))[..., None], np.array([.5, .42, .28]), L)
    return np.clip(col, 0, 1)
def tex_sail(S=256):
    xx = np.mgrid[0:S, 0:S][1]/S; col = np.array([.84, .79, .66])*(.85+.2*fbm(5, S, 3))[..., None]
    sm = np.abs(((xx*5) % 1)-.5) > .47; col[sm] *= .7 # dikis yerleri
    return np.clip(col*(.92+.1*fbm(2, S, 3))[..., None], 0, 1)

c, h = tex_blocks(512, rows=8, cols=5, base=(.56, .53, .47), mortar=(.38, .35, .3), jit=.3, asp=1.6, tone=(.75, 1.2))
iSt = save('is_tas', c); nSt = save('is_tas_n', normal(h, 4), True)
c, h = tex_rock(base=(.4, .36, .31)); iRo = save('is_kaya', c); nRo = save('is_kaya_n', normal(h, 6), True)
iDo = save('is_kapi', tex_door(256, None, (.3, .3, .3), (.1, .1, .1), 'straps'))
ortak_malzeme()
M.update(STONE=mat('Mat_Stone_Wall', iSt, nrm=nSt, scale=2.2), STONED=mat('Mat_Stone_Trim', iSt, (.88, .86, .82), scale=1.5),
    ROCK=mat('Mat_Rock', iRo, (.78, .72, .62), nrm=nRo, scale=4.), DOOR=mat('Mat_Kapi_Boya', iDo, rough=.75),
    NET=mat('Mat_Fabric_Net', save('is_ag', tex_net()), rough=1.), SAIL=mat('Mat_Fabric_Sail', save('is_yelken', tex_sail()), rough=1.),
    FISH=mat('Mat_Fish', col=(.5, .52, .5), rough=.35, metal=.25), ORE=mat('Mat_Ore', save('is_cevher', tex_ore()), rough=.6, scale=1.2),
    END=mat('Mat_Wood_EndGrain', col=(.62, .47, .3), rough=.85), DUST=mat('Mat_Sawdust', col=(.7, .56, .36), rough=1.),
    GLOW=mat('Mat_Lantern_Glow', col=(.9, .6, .25), emis=(1, .6, .2), es=4.),
    HULL=mat('Mat_Wood_Hull', save('is_kayik', D.tex_planks(512, 7, (.3, .2, .12)).transpose(1, 0, 2)), scale=1.2)) # kayik tahtalari boyuna
DK, PL, WD, Sd = M['DARK'], M['PLANK'], M['WOOD'], M['STONED']

# ================= KUCUK YARDIMCILAR =================
BALIK = [(0, 0), (.03, .02), (.055, .1), (.06, .16), (.035, .25), (.012, .27), (.05, .32), (0, .33)] # bastan kuyruga (torna ekseni boyunca)
def balik(o, x, y, z, yat=True, a=0.):
    """balik: yat=True yere yatik (a yonunde), yoksa basasagi asili"""
    if yat: o.lathe(x, y, z, BALIK, M['FISH'], 6, rot=Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(PI/2, 4, 'Y'), sq=(.4, 1))
    else: o.lathe(x, y, z, BALIK, M['FISH'], 6, rot=Matrix.Rotation(PI, 4, 'X'), sq=(.4, 1))
def sepet(o, x, y, z=0., r=.32, h=.34, n=3):
    """hasir sepet (ici acik, iki yuzlu saz malzemesi), icinde baliklar"""
    o.lathe(x, y, z, [(0, 0), (r*.8, 0), (r, h), (r*1.05, h+.03)], M['HAY'], 10)
    for k in range(n): a = k*2.1+.4; balik(o, x+math.cos(a)*r*.3-math.cos(a)*.15, y+math.sin(a)*r*.3-math.sin(a)*.15, z+h*.6+k*.04, a=a)
def fener(o, x, y, z):
    """asili fener: (x, y, z) asma noktasi"""
    o.cyl((x, y, z), (x, y, z-.12), .008, M['IRON'], seg=3); o.lathe(x, y, z-.2, [(0, 0), (.13, 0), (.02, .09), (0, .1)], M['IRON'], 4, smooth=False)
    o.bx(x-.09, x+.09, y-.09, y+.09, z-.44, z-.2, M['GLOW']); o.bx(x-.12, x+.12, y-.12, y+.12, z-.48, z-.44, M['IRON'])
def kutuk(o, p0, p1, r, m=None):
    """uclari kesik (kesit renkli) kutuk"""
    p0, p1 = Vector(p0), Vector(p1); d = (p1-p0).normalized(); o.cyl(p0, p1, r, m or WD, seg=8)
    for p, s in ((p0, -1), (p1, 1)): o.cyl(p, p+d*s*.02, r*.9, M['END'], seg=8)
def kazma(o, x, y, rz=0.):
    """duvara dayali kazma: sap ucu yerde, -Y tarafinda"""
    with o.at(x, y, 0, rz):
        o.cyl((0, -.42, 0), (0, 0, 1.0), .028, WD, seg=5)
        o.box(0, .01, 1.0, .62, .05, .06, M['IRON'], rot=(0, 0, 0), taper=(.6, 1)); o.box(0, .01, 1.0, .1, .07, .1, M['IRON'])

# ================= PARCALAR =================
def iskele():
    """balikci iskelesi: kara ucu +Y (y=3, tas basamakli), suya -Y yonunde uzanir; uc direkler baba olarak yukselir"""
    o = O('Is_Iskele'); W, y0, y1, zt = 2.4, -9., 3., .62; xs = (-(W/2-.12), W/2-.12)
    ys = [y1-.3-k*2.3 for k in range(6)]
    for i, y in enumerate(ys):
        for x in xs: o.cyl((x, y, -1.2), (x, y, zt+.75 if i == len(ys)-1 else zt-.14), .13, DK, seg=7)
        o.bx(-W/2+.02, W/2-.02, y-.08, y+.08, zt-.3, zt-.14, DK) # enine kiris
    for x in xs: o.bx(x-.08, x+.08, y0+.05, y1-.05, zt-.46, zt-.3, DK) # boyuna kiris
    n = int((y1-y0)/.3)
    for i in range(n): o.box(R(-.04, .04), y0+.15+i*.3, zt-.06, W+R(-.05, .1), .26, .12, PL, rot=(0, 0, R(-.012, .012)))
    for x in (-.35, .35): o.cyl((x, y0-.1, zt+.2), (x, y0-.18, -1.0), .035, DK, seg=5) # merdiven
    for k in range(5): z = zt-.15-k*.33; o.cyl((-.37, y0-.1-.08*(zt+.2-z)/1.82, z), (.37, y0-.1-.08*(zt+.2-z)/1.82, z), .025, DK, seg=4)
    o.bx(-.9, .9, y1, y1+.5, 0, .42, Sd, bev=.02); o.bx(-.9, .9, y1+.5, y1+1.0, 0, .2, Sd, bev=.02)
    for r_, y in ((.22, -7.4), (.17, -7.4)): o.ring(.55, y, zt+.04+(.22-r_)*.4, r_, .04, M['ROPE'], 10, 4)
    o.cyl((W/2+.2, -4.2, -1.2), (W/2+.2, -4.2, 2.7), .09, DK, seg=6); o.cyl((W/2+.2, -4.2, 2.6), (W/2-.35, -4.2, 2.6), .04, DK, seg=5); fener(o, W/2-.3, -4.2, 2.58)
    sepet(o, -.6, -2.2, zt); sepet(o, -.75, -1.5, zt, .27, .3, 2); barrel(o, .65, .9, zt, .28, .75)
    return o.done()
K.KIT.append(iskele())

def kayik():
    """kayik: boyu Y boyunca 4.2 m, ici bos (cift cidar), iki oturak, iki kurek. z 0 govde dibi"""
    o = O('Is_Kayik')
    o.lathe(0, 0, 0, [(0, 0), (1.5, .03), (1.95, .26), (2.12, .66), (2.03, .67), (1.87, .31), (1.43, .12), (0, .1)], M['HULL'], 16, sq=(.3, 1))
    o.bx(-.04, .04, -1.95, 1.95, -.06, .04, DK) # omurga
    for y in (-.75, .8): o.bx(-.5, .5, y-.13, y+.13, .4, .46, DK)
    for sx in (-1, 1):
        o.cyl((sx*.24, -1.45, .5), (sx*.2, .6, .5), .03, WD, seg=5); o.box(sx*.2, 1.0, .5, .16, .8, .03, WD)
    return o.done()
K.KIT.append(kayik())

def balik_sergi():
    """ag kurutma (onde, uc direk arasinda sarkan ag), balik kurutma sergisi (arkada), sepetler, temizleme tezgahi"""
    o = O('Is_Balik_Sergi')
    for x in (-2.2, 0, 2.2): o.cyl((x, 0, 0), (x+R(-.03, .03), 0, 2.3), .07, DK, seg=6)
    o.cyl((-2.35, 0, 2.15), (2.35, 0, 2.15), .03, M['ROPE'], seg=4)
    P, U = [], []; xs = np.linspace(-2.15, 2.15, 13)
    for i, x in enumerate(xs):
        zt = 2.1-.14*math.sin(abs(x)/2.2*PI); zb = .4+.15*math.sin(i*1.7); y = .05*math.sin(i*2.3)
        P += [(x, y, zb), (x, y, zt)]; U += [(x/1.2, zb/1.2), (x/1.2, zt/1.2)]
    F = [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(len(xs)-1)]; o.poly(P, F, M['NET'], [[U[a] for a in f] for f in F])
    yr = 2.6
    for x in (-1.8, 1.8):
        for sy in (-1, 1): o.cyl((x, yr+sy*.55, 0), (x, yr-sy*.05, 2.0), .06, DK, seg=5)
    for z in (1.9, 1.2): o.cyl((-2.0, yr, z), (2.0, yr, z), .045, WD, seg=6)
    for z in (1.86, 1.16):
        for k in range(9): balik(o, -1.45+k*.36+R(-.04, .04), yr, z, yat=False)
    o.bx(2.9, 4.5, .6, 1.3, .78, .86, PL)
    for x in (3.0, 4.4):
        for y in (.7, 1.2): o.bx(x-.05, x+.05, y-.05, y+.05, 0, .78, DK)
    for k in range(3): balik(o, 3.2+k*.38, .95+R(-.1, .1), .89, a=PI/2+R(-.3, .3))
    o.box(4.2, .8, .875, .22, .03, .015, M['IRON'], rot=(0, 0, .4))
    o.lathe(3.7, 1.95, 0, [(0, 0), (.22, 0), (.25, .38), (.27, .4)], WD, 10); o.lathe(3.7, 1.95, .3, [(.235, 0), (0, 0)], M['WATER'], 10)
    sepet(o, -3.3, .9); sepet(o, -3.0, 1.6, 0, .28, .3, 2); barrel(o, 4.2, 2.8)
    return o.done()
K.KIT.append(balik_sergi())

def degirmen():
    """yel degirmeni: yuvarlak tas govde, konik saz baslik, kuyruk sirigi. Pervane ayri parca, gobegi (0, -2.95, 6.4)"""
    o = O('Is_Degirmen'); S = M['STONE']; H = 6.0
    o.lathe(0, 0, 0, [(2.7, 0), (2.72, .22), (2.42, .26)], Sd, 18, smooth=False) # kaide
    o.lathe(0, 0, 0, [(2.42, .15), (2.42, 2.4), (2.25, 3.6), (2.0, H)], S, 18)
    o.lathe(0, 0, H-.25, [(2.02, 0), (2.12, .1), (2.12, .3), (2.0, .3)], Sd, 18, smooth=False) # ust silme
    o.lathe(0, 0, H+.05, [(0, 0), (2.35, 0)], M['DARK'], 16) # basligin alti
    o.lathe(0, 0, H+.05, [(2.35, 0), (2.4, .12), (1.5, 1.3), (.6, 2.1), (0, 2.4)], M['THATCH'], 16) # konik saz baslik
    o.lathe(0, 0, H+2.3, [(0, 0), (.08, .02), (.06, .35), (0, .4)], DK, 6)
    o.bx(-.5, .5, -2.5, -1.5, H+.08, H+.85, PL); o.cyl((0, -1.2, 6.4), (0, -2.7, 6.4), .17, DK, seg=8) # mil
    o.cyl((0, 1.6, H+.6), (0, 5.4, .25), .1, DK, seg=6); o.bx(-.3, .3, 5.1, 5.7, 0, .3, Sd, bev=.02) # kuyruk sirigi
    door(o, 0, -2.43, 1.0, 1.95, .26, M['DOOR'], DK, fr=.1, step=Sd)
    for sx in (-1, 1): windowx(o, sx*2.3, -.3, .5, .7, 3.1, face=sx, shutters=False, bars=1)
    with yuzde(o, 0, 2.3, 'b'): window(o, 0, 0, .5, .7, 3.1, -1, shutters=False, bars=1)
    sack(o, -1.25, -2.95); sack(o, -.85, -3.3, 0, .9); sack(o, 1.3, -3.0, 0, 1.05); sack(o, 1.05, -3.45, 0, .85)
    o.lathe(-2.98, -.9, .72, [(0, 0), (.7, 0), (.7, .22), (0, .22)], Sd, 14, rot=Matrix.Rotation(PI/2-.22, 4, 'Y'), smooth=False) # degirmen tasi
    o.bx(1.9, 3.1, -2.2, -1.4, 0, .5, M['PLANK']); sack(o, 2.5, -1.8, .5, .8)
    return o.done()
K.KIT.append(degirmen())

def pervane():
    """dort kollu yel pervanesi: orijin gobek, -Y'ye bakar, XZ duzleminde doner"""
    o = O('Is_Degirmen_Pervane')
    o.cyl((0, .35, 0), (0, -.35, 0), .3, DK, seg=10); o.lathe(0, -.35, 0, [(.3, 0), (.2, .15), (0, .2)], DK, 10, rot=Matrix.Rotation(PI/2, 4, 'X'))
    for k in range(4):
        a = PI/4+k*PI/2; d = Vector((math.cos(a), 0, math.sin(a))); p = Vector((-math.sin(a), 0, math.cos(a))); fy = Vector((0, -1, 0))
        o.box(*(d*2.75), 5.5, .14, .2, DK, rot=(0, -a, 0))
        o.card(d*1.0+p*.12+fy*.11, d*4.2, p*1.15, M['SAIL'], uv=((0, 0), (1, 0), (1, 1), (0, 1)))
        for r in np.linspace(1.0, 5.2, 7): o.cyl(d*r+p*.08+fy*.17, d*r+p*1.3+fy*.17, .028, WD, seg=4)
        o.cyl(d*1.0+p*1.3+fy*.17, d*5.2+p*1.3+fy*.17, .035, WD, seg=4)
    return o.done()
K.KIT.append(pervane())

def kereste():
    """kereste yeri: uzun kutuk yigini, bicki sehpasi ve iki kisilik testere, sundurma altinda tahta yigini, balta saplanmis kutuk"""
    o = O('Is_Kereste')
    n, L, r = 4, 5.0, .27
    for k in range(n):
        for j in range(n-k):
            y = -1.2-(n-1)*r+j*2*r+k*r; z = r+k*r*1.8; dx = R(-.15, .15); rr = r+R(-.02, .02)
            kutuk(o, (-3.2-L/2+dx, y, z), (-3.2+L/2+dx, y+R(-.04, .04), z), rr)
    for x in (1.4, 3.8):
        for sy in (-1, 1): o.cyl((x, -1.0+sy*.55, 0), (x, -1.0-sy*.08, 1.45), .07, DK, seg=5)
    kutuk(o, (.4, -1.0, 1.55), (4.9, -1.02, 1.55), .3)
    o.bx(2.19, 2.21, -1.14, -.86, .55, 2.5, M['IRON']) # iki kisilik testere
    for z in (.62, 2.45): o.cyl((2.2, -1.25, z), (2.2, -.75, z), .03, WD, seg=5)
    o.lathe(2.2, -1.0, 0, [(0, 0), (.75, 0), (.4, .08), (0, .14)], M['DUST'], 10, jit=.05)
    # sundurma ve tahta yigini
    for x in (-2.4, 0, 2.4):
        o.cyl((x, 2.0, 0), (x, 2.0, 2.35), .09, DK, seg=6); o.cyl((x, 4.4, 0), (x, 4.4, 1.85), .09, DK, seg=6)
    o.cyl((-2.6, 2.0, 2.3), (2.6, 2.0, 2.3), .08, DK, seg=6); o.cyl((-2.6, 4.4, 1.8), (2.6, 4.4, 1.8), .08, DK, seg=6)
    a = math.atan2(.5, 2.4); o.box(0, 3.2, 2.2, 5.6, math.hypot(3.1, .64), .18, M['THATCH'], rot=(-a, 0, 0), long=0)
    for x in (-1.6, 0, 1.6): o.bx(x-.06, x+.06, 2.5, 4.0, 0, .12, DK)
    for l in range(6):
        z0 = .12+l*.115
        for b in range(5): o.bx(-2.05+R(-.04, .04), 2.05+R(-.04, .04), 2.55+b*.3, 2.83+b*.3, z0, z0+.06, PL)
        if l < 5:
            for x in (-1.6, 0, 1.6): o.bx(x-.04, x+.04, 2.5, 4.0, z0+.06, z0+.115, WD)
    # balta kutugu, yongalar, kesik kutukler
    o.cyl((-1.0, -4.0, 0), (-1.0, -4.0, .55), .38, WD, seg=9); o.cyl((-1.0, -4.0, .55), (-1.0, -4.0, .57), .34, M['END'], seg=9)
    o.box(-1.0, -4.0, .62, .05, .22, .14, M['IRON'], rot=(.3, 0, .5)); o.cyl((-1.0, -4.0, .62), (-.55, -4.25, 1.05), .025, WD, seg=5)
    for i in range(12): o.box(-1.0+R(-1.0, 1.0), -4.0+R(-.9, .9), .02, R(.08, .2), R(.05, .1), .025, M['END'], rot=(0, 0, R(0, 3)))
    for k in range(5): a = k*1.3; o.box(-2.0+math.cos(a)*.3, -4.4+math.sin(a)*.25, .14+(k > 2)*.2, .42, .14, .14, WD, rot=(0, 0, a))
    for x, y, rr in ((4.6, 3.6, .32), (5.3, -3.5, .36), (-5.7, 3.0, .3)):
        o.cyl((x, y, 0), (x, y, .35), rr, WD, seg=8); o.cyl((x, y, .35), (x, y, .37), rr*.9, M['END'], seg=8)
    return o.done()
K.KIT.append(kereste())

def maden():
    """maden ocagi: kayalik tepe (merkezi y 6), onunde ahsap destekli galeri agzi, cikan raylar ve vagonet, cevher yigini, eritme ocagi"""
    o = O('Is_Maden'); RK = M['ROCK']
    o.lathe(0, 6, 0, [(7.8, -.2), (7.5, .8), (7.0, 1.7), (6.2, 2.6), (5.3, 3.4), (4.0, 4.1), (2.6, 4.7), (1.2, 5.1), (0, 5.3)], RK, 22, sq=(1.15, .85), jit=.55)
    for x, y, z, s in ((-3.2, 4.2, 3.4, 1.5), (3.6, 7.0, 3.6, 1.3), (.4, 9.0, 3.9, 1.6), (5.8, 3.8, 2.2, 1.4), (-6.2, 7.2, 1.8, 1.5), (-1.5, 11.0, 2.0, 1.2)):
        o.box(x, y, z, s*1.3, s, s*.8, RK, rot=(R(-.3, .3), R(-.3, .3), R(0, 3)), jit=s*.15, bev=.06) # kaya cikintilari
    for x, y, s in ((-6.5, 1.5, 1.3), (6.8, 2.5, 1.1), (-4.2, -.2, .8), (4.6, .4, .9), (-8.2, 5.5, 1.0)):
        o.box(x, y, s*.35, s*1.4, s*1.1, s*.9, RK, rot=(R(-.2, .2), R(-.2, .2), R(0, 3)), jit=s*.12, bev=.05)
    o.bx(-1.13, 1.13, -.92, 2.5, 0, 2.38, M['WIN']) # galeri (karanlik), yalniz agizdan gorunur
    wall(o, 'x', -1.3, .8, -2.8, 2.8, 0, 3.2, M['STONE'], [(-1.15, 1.15, 0, 2.4)]) # tas orgu alinlik duvari
    o.bx(-2.95, 2.95, -1.8, -.8, 3.2, 3.38, Sd, bev=.02)
    o.box(0, .6, 2.95, 5.4, 3.0, 1.1, RK, jit=.2, bev=.05) # duvarin ustu tepeye baglanir
    for sx in (-1, 1): o.box(sx*3.4, -.6, .85, 1.5, 2.0, 1.7, RK, rot=(0, 0, sx*.3), jit=.2, bev=.05)
    for sx in (-1, 1): o.cyl((sx*1.1, -1.82, 0), (sx*1.1, -1.82, 2.45), .14, DK, seg=7)
    o.cyl((-1.45, -1.82, 2.52), (1.45, -1.82, 2.52), .16, DK, seg=7)
    for x in (-.45, .45): o.bx(x-.03, x+.03, -9.5, -.5, .095, .17, M['IRON'])
    for y in np.arange(-9.2, -1.0, .7): o.bx(-.75, .75, y-.11, y+.11, 0, .1, WD)
    # vagonet (raylarin uzerinde)
    yv = -5.5
    for sx in (-1, 1):
        for sy in (-1, 1): o.cyl((sx*.44, yv+sy*.38, .37), (sx*.5, yv+sy*.38, .37), .2, M['IRON'], seg=10)
    for sy in (-1, 1): o.cyl((-.44, yv+sy*.38, .37), (.44, yv+sy*.38, .37), .04, M['IRON'], seg=5)
    o.bx(-.55, .55, yv-.65, yv+.65, .5, .58, PL)
    for sx in (-1, 1): o.bx(*sorted((sx*.55, sx*.49)), yv-.65, yv+.65, .58, 1.0, PL)
    for sy in (-1, 1): o.bx(-.49, .49, *sorted((yv+sy*.65, yv+sy*.59)), .58, 1.0, PL)
    for sx in (-1, 1):
        for sy in (-1, 1): o.bx(*sorted((sx*.56, sx*.5)), *sorted((yv+sy*.66, yv+sy*.6)), .5, 1.02, M['IRON'])
    o.lathe(0, yv, .93, [(.45, 0), (.3, .12), (0, .2)], M['ORE'], 8, sq=(1, 1.3), jit=.03)
    o.cyl((0, yv-.65, .8), (0, yv-1.1, .8), .03, M['IRON'], seg=4); o.cyl((-.25, yv-1.1, .8), (.25, yv-1.1, .8), .03, M['IRON'], seg=4)
    # cevher yigini, eritme ocagi, komur
    o.lathe(3.3, -5.5, 0, [(0, 0), (1.3, 0), (.9, .45), (.35, .78), (0, .85)], M['ORE'], 10, jit=.09)
    for i in range(6): o.box(3.3+R(-1.8, 1.8), -5.5+R(-1.6, 1.6), .1, R(.15, .3), R(.15, .3), R(.12, .22), M['ORE'], rot=(R(0, 1), R(0, 1), R(0, 3)), jit=.03)
    xf, yf = -4.0, -5.0
    o.lathe(xf, yf, 0, [(1.0, 0), (.98, .9), (.72, 1.9), (.45, 2.5), (.33, 2.5), (.3, 2.3), (0, 2.3)], Sd, 12, jit=.04)
    o.lathe(xf, yf, 2.31, [(.3, 0), (0, 0)], M['EMBER'], 8)
    o.bx(xf-.28, xf+.28, yf-1.04, yf-.8, .05, .55, M['EMBER']); o.bx(xf-.4, xf+.4, yf-1.08, yf-.82, .55, .7, Sd)
    o.lathe(xf-1.7, yf+.9, 0, [(0, 0), (.75, 0), (.5, .3), (.2, .45), (0, .48)], M['ASH'], 10, jit=.05)
    o.bx(xf+1.2, xf+1.9, yf-.5, yf+.3, 0, .45, WD); o.lathe(xf+1.55, yf-.1, .45, [(.3, 0), (.2, .12), (0, .18)], M['ORE'], 7, jit=.02)
    kazma(o, 1.85, -1.76, -.1); kazma(o, 2.25, -1.76, .15); kazma(o, -2.1, -1.76, .05)
    o.cyl((-2.9, -2.4, 0), (-2.9, -2.4, 2.5), .08, DK, seg=6); o.cyl((-2.9, -2.4, 2.4), (-2.4, -2.4, 2.4), .04, DK, seg=5); fener(o, -2.45, -2.4, 2.38)
    return o.done()
K.KIT.append(maden())

# ================= ORNEK YERLESIM (yalniz onizleme) =================
def duzen():
    su = O('Su', col='Duzen'); mW = mat('Mat_Lake_Preview', col=(.04, .1, .12), rough=.04)
    su.poly([(-60, -46, .04), (-20, -46, .04), (-20, -4.5, .04), (-60, -4.5, .04)], [(0, 1, 2, 3)], mW); su.done()
    put('Is_Iskele', -38, -1.5); k = put('Is_Kayik', -35.4, -8.6, rz=.12); k.location.z = -.2
    put('Is_Balik_Sergi', -40.5, 7)
    put('Is_Degirmen', -12, 4); pv = put('Is_Degirmen_Pervane', -12, 4-2.95); pv.location.z = 6.4; pv.rotation_euler.y = .25
    put('Is_Kereste', 13, 1); put('Is_Maden', 40, -2)
    zemin(cim=(.22, .3, .11), toprak=(.4, .33, .22), rx=.5, ry=.5, cy=-300, yol=False, lekeler=((-38, 3.5, 7), (-41, 8, 5), (-12, 1, 6.5), (13, 0, 7.5), (40, -6, 7.5)))
    agaclar(((6, 14), (10, 18), (15, 15), (20, 19), (24, 12), (3, 11), (27, 6), (-22, 16), (-28, 12), (-3, 16), (54, 10), (52, -12), (-52, 10)))
    for x, y, c in ((-36.6, 3.8, (.3, .35, .45)), (-9.3, .4, (.6, .55, .45)), (15.2, -.9, (.45, .3, .2)), (15.2, .9, (.35, .3, .25)), (12.4, -3.6, (.5, .2, .15)), (41.1, -7.2, (.3, .28, .26)), (36.6, -8.4, (.4, .2, .12))): kisi(x, y, c)
bitir(duzen, {'1_genel': ((0, -72, 40), (0, 2, 0), 24), '2_balikci': ((-27, -15, 5), (-38, -2, .6), 28), '3_degirmen': ((-3, -13, 3), (-12, 3, 4.6), 26),
    '4_kereste': ((22, -10, 3.8), (13, 1, 1.1), 28), '5_maden': ((49, -15, 4.5), (40, -3, 1.8), 28), '6_sergi': ((-34, -1.5, 2.3), (-40.5, 7, 1.3), 30),
    '7_kayik': ((-31, -12, 3.2), (-35.4, -8.4, .3), 32)}, gok=(.53, .66, .85), gunes=(1, .95, .86), gunes_e=4.2)
