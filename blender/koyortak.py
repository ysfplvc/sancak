# SANCAK - KOY SETLERI ICIN ORTAK ARACLAR (safarid-koy.py, arion-koy.py, severia-koy.py, valen-koy.py kullanir)
# kayra-koy.py ilk ornek; buradaki yardimcilar onun genellestirilmis hali. Blender ekseni: Z yukari, parcanin onu -Y (oyunda +z).
# Kullanim:  import koyortak as K; K.basla('Safarid', 21); ... K.M.update(DARK=..., ...); K.KIT.append(...); K.bitir(duzen, kameralar)
import sys, os, math, random, re
import bpy
import numpy as np
from mathutils import Vector, Matrix
import doku as D
from doku import O, mat, save, vn, fbm, ss, lerp, cells, grit, normal, R, T, coll, tris
PI = math.pi
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
ARG = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['.']; OUT = os.path.abspath(ARG[0]); RENDER = ARG[1:]
AD = ''; KIT = []; M = {}
def basla(ad, seed):
    global AD
    AD = ad; bpy.ops.wm.read_factory_settings(use_empty=True); D.basla(OUT, seed)

# ================= DOKULAR =================
def tex_blocks(S=512, rows=8, cols=5, base=(.52, .5, .455), mortar=(.36, .33, .28), jit=.26, asp=1.5, tone=(.74, 1.2), warpk=4, joint=(2, 9)):
    """tas / blok duvar: renk ve yukseklik"""
    e, idx, n = cells(S, rows, cols, jit, .2, asp, warpk)
    px = S/512; jo = ss(e, joint[0]*px, joint[1]*px); dome = ss(e, 2*px, 30*px)
    tn = D.rng.uniform(*tone, n)[idx]; hue = D.rng.uniform(-1, 1, n)[idx]; nz = fbm(8, S, 5); nz2 = fbm(32, S, 3)
    b = np.stack([base[0]+.03*hue, base[1]+.012*hue, base[2]-.02*hue], -1)
    col = b*tn[..., None]*(.62+.62*nz[..., None])*(.74+.26*dome[..., None])*(.86+.28*nz2[..., None])
    col = lerp(np.array(mortar)*(.7+.6*nz2[..., None]), col, jo)
    g = grit(S); col = col*(.8+.4*g[..., None])
    return np.clip(col, 0, 1), dome*.7*jo+.2*nz+.1*nz2+.06*g
def tex_plaster(S=512, base=(.82, .8, .74), stain=(.6, .55, .45)):
    nz = fbm(4, S, 5); nz2 = fbm(24, S, 3); st = ss(fbm(3, S, 4), .6, .82)
    col = np.array(base)*(.88+.2*nz[..., None])*(.95+.08*nz2[..., None]); col = lerp(col, np.array(stain), st*.35)
    pit = vn(S//4, S//4, S) < .08; col[pit] *= .9
    return np.clip(col, 0, 1)
def tex_adobe(S=512, base=(.60, .47, .33)):
    nz = fbm(4, S, 5); nz2 = fbm(20, S, 3); yy = np.mgrid[0:S, 0:S][0]
    tro = .5+.5*np.sin(yy/S*2*PI*7+fbm(3, S, 3)*6)
    col = np.array(base)*(.78+.36*nz[..., None])*(.9+.14*nz2[..., None])*(.95+.06*tro[..., None])
    fl = vn(S//14, S//2, S) > .86; col[fl] = col[fl]*.55+np.array(base)*1.25*.45
    pit = vn(S//3, S//3, S) < .1; col[pit] *= .8
    return np.clip(col, 0, 1)
def tex_thatch(S=512, n=5, base=(.52, .43, .26)):
    yy, xx = np.mgrid[0:S, 0:S]; ph = S//n; col = np.zeros((S, S, 3))
    for i in range(n):
        a = .55*vn(150, 5, S)+.45*vn(60, 3, S); y0 = i*ph; cut = (vn(40, 1, S)[0]*ph*.18).astype(int)
        rows = slice(y0, y0+ph); yl = (yy[rows]-y0).astype(float); sh = .45+.55*ss(yl, 0, ph*.55)
        col[rows] = np.array(base)*(.55+.75*a[rows][..., None])*sh[..., None]
        for x in range(S): col[y0:y0+max(0, cut[x]), x] *= .55
    gray = ss(fbm(3, S, 4), .45, .75); col = lerp(col, col.mean(-1, keepdims=True)*np.array([.95, .96, 1.0]), gray*.55)
    return np.clip(col*(.8+.35*fbm(6, S, 4))[..., None], 0, 1)
def tex_tiles(S=512, rows=8, cols=6, base=(.55, .25, .14), var=.22, gap=.1, round_=True):
    """kiremit / kaplama: v boyunca siralar (asagidan yukari), her sira bir oncekinin ustune biner"""
    yy, xx = np.mgrid[0:S, 0:S]/S; r = np.floor(yy*rows).astype(int); fy = yy*rows-r
    cx = xx*cols+.5*(r % 2); c = np.floor(cx).astype(int); fx = cx-c
    tid = (r*131+c*71) % 997; tone = (1-var)+2*var*D.rng.random(997)[tid]; hue = D.rng.uniform(-1, 1, 997)[tid]
    b = np.stack([base[0]*(1+.08*hue), base[1]*(1+.04*hue), base[2]*(1-.05*hue)], -1)
    shade = .55+.45*ss(fy, 0, .55) # alt kenar ustteki siranin golgesinde
    if round_: shade = shade*(.72+.28*np.sin(fx*PI)) # yuvarlak kiremit
    edge = ss(np.minimum(fx, 1-fx), 0, gap)
    col = b*tone[..., None]*shade[..., None]*(.55+.45*edge[..., None])*(.8+.35*fbm(6, S, 4)[..., None])
    moss = ss(fbm(3, S, 4), .62, .85)*(fy < .35); col = lerp(col, np.array([.22, .25, .12]), moss*.35)
    return np.clip(col, 0, 1), shade*edge
def tex_logs(S=512, n=4, base=(.36, .23, .13)):
    """yatay kutukler (v boyunca n kutuk)"""
    w = D.tex_wood(S, base); yy = np.mgrid[0:S, 0:S][0]/S; f = (yy*n) % 1; r = np.floor(yy*n).astype(int)
    roundn = np.sin(f*PI)**.6; tone = (.8+.4*D.rng.random(64))[r]
    gap = ss(np.minimum(f, 1-f), 0, .06)
    col = w*np.roll(np.ones(1), 0)*(.35+.65*roundn[..., None])*tone[..., None]*(.3+.7*gap[..., None])
    chink = (np.minimum(f, 1-f) < .03); col[chink] = np.array([.25, .22, .16])*(.6+.4*fbm(10, S, 3)[chink][..., None])
    return np.clip(col, 0, 1), roundn*gap
def tex_door(S=256, paint=(.5, .16, .06), trim=(.72, .52, .2), deep=(.06, .08, .18), style='diamond'):
    p = D.tex_planks(S, 5, (.30, .2, .12)).transpose(1, 0, 2); g = p.mean(-1)/max(1e-3, p.mean())
    yy, xx = np.mgrid[0:S, 0:S]/S; X = (xx-.5)*2; Y = (yy-.5)*2
    if paint is None: col = p*1.1
    else: col = np.array(paint)*(.55+.55*g[..., None])
    b = np.minimum(1-np.abs(X), 1-np.abs(Y)); tr = np.array(trim)
    if style == 'diamond':
        col[(b > .06) & (b < .11)] = tr*(.7+.3*g[(b > .06) & (b < .11)][..., None])
        d = np.abs(X)/.55+np.abs(Y)/.42; col[d < 1] = tr; col[d < .85] = deep; col[d < .55] = np.array(paint); col[d < .3] = tr
    elif style == 'straps': # demir kusakli tahta kapi
        for yc in (-.62, .62): col[np.abs(Y-yc) < .05] = np.array([.08, .08, .085])
        for yc in (-.62, .62):
            for xc in np.linspace(-.8, .8, 5): col[(np.abs(Y-yc) < .03) & (np.abs(X-xc) < .03)] = np.array([.3, .3, .3])
    elif style == 'panels': # cakma tablali
        for yc in (-.45, .45): pm = (np.abs(X) < .72) & (np.abs(Y-yc) < .36); col[pm] *= .78; col[pm & ((np.abs(np.abs(X)-.72) < .04) | (np.abs(np.abs(Y-yc)-.36) < .04))] = tr
    elif style == 'star': # geometrik yildiz (Safarid)
        col[(b > .05) & (b < .1)] = tr
        for yc in (-.45, .45):
            a = np.arctan2(Y-yc, X); rr = np.hypot(X, Y-yc); st = rr < (.32+.1*np.cos(8*a)); col[st] = tr; col[rr < .16] = deep
    return np.clip(col, 0, 1)
def tex_tilework(S=256, a=(.07, .25, .45), b=(.85, .82, .72), c=(.1, .45, .5)):
    """sirli cini serit (Safarid): x serit enine, y boyunca tekrar"""
    yy, xx = np.mgrid[0:S, 0:S]/S; X = (xx-.5)*2; Y = (yy % .5)/.5*2-1
    col = np.ones((S, S, 3))*np.array(b); ad = np.abs(X)
    col[ad > .8] = np.array(a); col[(ad > .72) & (ad < .8)] = np.array(c)
    ang = np.arctan2(Y, X); rr = np.hypot(X, Y); star = rr < .5+.18*np.cos(8*ang); col[(ad < .72) & star] = np.array(a); col[(ad < .72) & (rr < .22)] = np.array(c)
    d = np.abs(np.abs(X)+np.abs(Y)-1.); col[(ad < .72) & (d < .06)] = np.array(c)
    return np.clip(col*(.85+.2*fbm(8, S, 3))[..., None], 0, 1)
def tex_crop(S=256, low=(.34, .36, .12), high=(.78, .62, .26), head=(.85, .68, .3)):
    yy, xx = np.mgrid[0:S, 0:S]; a = .6*vn(90, 3, S)+.4*vn(40, 2, S); v = yy/S
    col = lerp(np.array(low), np.array(high), ss(v, .05, .7)*(.6+.4*fbm(4, S, 3)))
    col = col*(.55+.7*a[..., None]); hd = (v > .72)*(vn(60, 12, S) > .45); col[hd] = col[hd]*.6+np.array(head)*.4
    return np.clip(col, 0, 1)
def tex_dirt(S=512, base=(.36, .29, .20)):
    nz = fbm(4, S, 6); g = grit(S); pb = vn(S//6, S//6, S) > .83
    col = np.array(base)*(.7+.55*nz[..., None])*(.85+.3*g[..., None]); col[pb] = col[pb]*.6+np.array([.55, .52, .46])*.4
    return np.clip(col, 0, 1)

# ================= YARDIMCILAR (malzemeler M sozlugunden) =================
def wall(o, ax, c, t, a0, a1, z0, z1, m, holes=()):
    """duz duvar (ax 'x': x boyunca, y=c) bosluklu: holes [(a0, a1, z0, z1)]"""
    cuts = sorted({a0, a1, *[h[0] for h in holes], *[h[1] for h in holes]})
    for p, q in zip(cuts, cuts[1:]):
        hh = next((h for h in holes if h[0] <= p+1e-6 and q <= h[1]+1e-6), None)
        for za, zb in ([(z0, z1)] if not hh else [(z0, hh[2]), (hh[3], z1)]):
            if zb-za < .01: continue
            if ax == 'x': o.bx(p, q, c-t/2, c+t/2, za, zb, m, world=True)
            else: o.bx(c-t/2, c+t/2, p, q, za, zb, m, world=True)
def box4(o, W, Dp, t, z0, z1, m, holes=None):
    """dort duvar: holes {'f': [...], 'b': [...], 'l': [...], 'r': [...]} (on -Y, arka +Y, sol -X, sag +X)"""
    h = holes or {}
    wall(o, 'x', -Dp/2+t/2, t, -W/2, W/2, z0, z1, m, h.get('f', ())); wall(o, 'x', Dp/2-t/2, t, -W/2, W/2, z0, z1, m, h.get('b', ()))
    wall(o, 'y', -W/2+t/2, t, -Dp/2+t, Dp/2-t, z0, z1, m, h.get('l', ())); wall(o, 'y', W/2-t/2, t, -Dp/2+t, Dp/2-t, z0, z1, m, h.get('r', ()))
def gable(o, W, Dp, Hw, ove, ovg, pitch, t, m, ridge='cyl', rm=None, rr=.2):
    """besik cati: mahya x boyunca. ridge: 'cyl' (saz rulo / kiremit mahya), 'box', None. Doner: mahya ust yuksekligi"""
    half = Dp/2+ove; rise = half*math.tan(pitch); L = half/math.cos(pitch)+.06
    for sg in (-1, 1):
        n = Vector((0, sg*math.sin(pitch), math.cos(pitch))); mid = Vector((0, sg*half/2, Hw+rise/2))-n*t/2
        o.box(mid.x, mid.y, mid.z, W+2*ovg, L, t, m, rot=(-sg*pitch, 0, 0) if sg < 0 else (pitch, 0, PI), long=0) # iki yamacta doku ayni yone (sacaga dogru) bakar
    if ridge == 'cyl': o.cyl((-W/2-ovg-.05, 0, Hw+rise-.02), (W/2+ovg+.05, 0, Hw+rise-.02), rr, rm or m, seg=7)
    elif ridge == 'box': o.bx(-W/2-ovg-.04, W/2+ovg+.04, -.1, .1, Hw+rise-.06, Hw+rise+.1, rm or m)
    return Hw+rise
def gwall(o, x, Dp, Hw, pitch, t, m):
    ap = Hw+Dp/2*math.tan(pitch); P = []
    for xx in (x-t/2, x+t/2): P += [(xx, -Dp/2, Hw), (xx, Dp/2, Hw), (xx, 0, ap)]
    o.poly(P, [(2, 1, 0), (3, 4, 5), (1, 4, 3, 0), (2, 5, 4, 1), (0, 3, 5, 2)], m)
def door(o, x, y, w, h, z=0., m=None, frame=None, fr=.11, step=None):
    """kapi kanadi (on yuz -Y) ve kasa"""
    m = m or M['DOOR']; frame = frame or M['DARK']
    o.card((x-w/2, y-.005, z), (w, 0, 0), (0, 0, h), m)
    for sx in (-1, 1): o.bx(x+sx*(w/2+fr/2)-fr/2, x+sx*(w/2+fr/2)+fr/2, y-.1, y+.06, z, z+h+fr, frame)
    o.bx(x-w/2-fr, x+w/2+fr, y-.12, y+.06, z+h, z+h+fr*1.2, frame); o.bx(x-w/2-.05, x+w/2+.05, y-.16, y+.06, z-.04, z+.04, step or M['STONED'])
    if z > .15: o.bx(x-w/2-.08, x+w/2+.08, y-.62, y-.12, 0, z*.5, step or M['STONED'], bev=.02)
def window(o, x, y, w, h, z, face=-1, shutters=True, frame=None, sh=None, bars=1):
    """pencere: on yuzu face (-1: -Y, +1: +Y)"""
    fr = frame or M['DARK']; o.bx(x-w/2, x+w/2, y-.04, y+.04, z, z+h, M['WIN']); yo = y+face*.06
    for sx in (-1, 1): o.bx(x+sx*w/2-.05, x+sx*w/2+.05, yo-.05, yo+.05, z-.05, z+h+.05, fr)
    o.bx(x-w/2-.1, x+w/2+.1, yo-.07, yo+.07, z-.1, z-.02, fr); o.bx(x-w/2-.08, x+w/2+.08, yo-.06, yo+.06, z+h, z+h+.1, fr)
    for k in range(bars): xx = x-w/2+(k+1)*w/(bars+1); o.bx(xx-.022, xx+.022, yo-.02, yo+.02, z, z+h, fr)
    if shutters:
        for sx in (-1, 1): o.box(x+sx*(w/2+.26), yo+face*.12, z+h/2, w/2, .04, h, sh or M['PLANK'], rot=(0, 0, sx*face*-.55))
YON = {'f': 0., 'b': PI, 'l': -PI/2, 'r': PI/2} # on -Y, arka +Y, sol -X, sag +X
def yuzde(o, x, y, yon):
    """with yuzde(o, x, y, 'r'): icinde cizilen sey, -Y'ye bakan on yuz gibi cizilir ve o duvara doner"""
    return o.at(x, y, 0, YON[yon])
def windowx(o, x, y, w, h, z, face=-1, **k):
    """yan duvarda (x yuzunde) pencere: face -1 -X, +1 +X"""
    with o.at(x, y, 0, face*PI/2): window(o, 0, 0, w, h, z, -1, **k)
def pot(o, x, y, z=0., s=1., m=None): o.lathe(x, y, z, [(0, 0), (.14*s, 0), (.22*s, .18*s), (.2*s, .36*s), (.1*s, .46*s), (.12*s, .52*s), (0, .5*s)], m or M['CLAY'], 10)
def jar(o, x, y, z=0., s=1., m=None): o.lathe(x, y, z, [(0, 0), (.12*s, 0), (.3*s, .3*s), (.32*s, .55*s), (.2*s, .82*s), (.13*s, .9*s), (.16*s, .96*s), (0, .94*s)], m or M['CLAY'], 12)
def sack(o, x, y, z=0., s=1.): o.lathe(x, y, z, [(0, 0), (.2*s, 0), (.26*s, .12*s), (.25*s, .32*s), (.15*s, .46*s), (.055*s, .52*s), (.1*s, .6*s), (0, .56*s)], M['SACK'], 9, jit=.016*s)
def haypile(o, x, y, r=.9, h=.8, z=0.): o.lathe(x, y, z, [(0, 0), (r, 0), (r*.95, h*.35), (r*.7, h*.75), (r*.3, h*.97), (0, h)], M['HAY'], 10, jit=.05)
def barrel(o, x, y, z=0., r=.3, h=.85):
    o.lathe(x, y, z, [(0, 0), (r*.86, 0), (r, h*.5), (r*.86, h), (0, h)], M['WOOD'], 12)
    for f in (.12, .88): o.ring(x, y, z+h*f, r*(.86+.14*math.sin(f*PI)), .015, M['IRON'], 12, 3)
def logpile(o, x, y, n=4, L=1.3, r=.13, rz=0.):
    with o.at(x, y, 0, rz):
        for k in range(n):
            for j in range(n-k): yy = -(n-1)*r+j*2*r+k*r; z = r+k*r*1.8; o.cyl((-L/2, yy, z), (L/2, yy+R(-.04, .04), z), r+R(-.02, .02), M['WOOD'], seg=7)
def wheat(o, W, Dp, rows=9, m=None, k=.82, hi=(.62, .82), lo=(.42, .55), step=.24):
    """ekin: ust kenari tirtikli ince seritler (iki yuzlu malzeme)"""
    m = m or M['CROP']
    for i in range(rows):
        y0 = -Dp/2+.55+i*(Dp-1.1)/max(1, rows-1)
        for dy in (-.1, .1):
            xs = [-W/2+.4+n*step for n in range(int((W-.8)/step)+1)]; P, F, U = [], [], []
            for n, x in enumerate(xs):
                zt = R(*hi) if n % 2 == 0 else R(*lo); y = y0+dy+R(-.03, .03)+.04*math.sin(x*1.3+i)
                P += [(x, y, .1), (x, y, zt)]; U += [(x/k, .1/k), (x/k, zt/k)]
            F = [(2*n, 2*n+2, 2*n+3, 2*n+1) for n in range(len(xs)-1)]
            o.poly(P, F, m, [[U[a] for a in f] for f in F])
def railfence(o, pts, h=1.3, gate=None, post=None, rail=None, r=.085, rails=(.62, 1.12)):
    """direk-ve-kalasli cit: pts kapali olmayan kose dizisi; gate (a, b) indeksli kenarda bosluk birakilmaz (pts ile ayarlanir)"""
    post = post or M['WOOD']; rail = rail or M['WOOD']
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        L = math.hypot(bx-ax, by-ay); n = max(1, round(L/1.6))
        for k in range(n+1):
            t = k/n; o.cyl((ax+(bx-ax)*t, ay+(by-ay)*t, 0), (ax+(bx-ax)*t, ay+(by-ay)*t, h), r, post, seg=6)
        for z in rails: o.cyl((ax, ay, z), (bx, by, z), .05, rail, seg=5)
def quoins(o, x, y, sx, sy, z0, z1, m, hgt=.36, L=.6, t=.07):
    """kose taslari: (x, y) duvar kosesi, sx/sy kosenin disa yonu (+-1); taslar iki yuzden t kadar tasar, sira sira uzun-kisa"""
    z = z0; k = 0
    while z < z1-.05:
        h = min(hgt, z1-z); a, b = (L, .3) if k % 2 == 0 else (.3, L)
        o.bx(*sorted((x-sx*a, x+sx*t)), *sorted((y-sy*.02, y+sy*t)), z, z+h-.03, m)
        o.bx(*sorted((x-sx*.02, x+sx*t)), *sorted((y-sy*b, y-sy*.02)), z, z+h-.03, m) # ust uste binmez (oyunda titreme olmasin)
        z += h; k += 1
def logcorners(o, W, Dp, z0, z1, n, r, m, out=.32):
    """kutuk evin koselerinde disari tasan kutuk uclari (kat kat yon degistirir)"""
    dz = (z1-z0)/n
    for i in range(n):
        z = z0+dz*(i+.5)
        for sx in (-1, 1):
            for sy in (-1, 1):
                if i % 2 == 0: o.cyl((sx*(W/2-r), sy*(Dp/2), z), (sx*(W/2-r), sy*(Dp/2+out), z), r, m, seg=6)
                else: o.cyl((sx*(W/2), sy*(Dp/2-r), z), (sx*(W/2+out), sy*(Dp/2-r), z), r, m, seg=6)
def timber_face(o, ax, c, a0, a1, z0, z1, m, posts=1.2, braces=True, skip=(), t=.16, d=.05, face=-1):
    """yarim ahsap (cerceve) duvar yuzu: ax 'x' -> y=c yuzunde. skip: [(a0, a1)] direk konmayacak araliklar (kapi, pencere)"""
    def B(p0, p1, q0, q1):
        if ax == 'x': o.bx(p0, p1, *sorted((c, c+face*d)), q0, q1, m)
        else: o.bx(*sorted((c, c+face*d)), p0, p1, q0, q1, m)
    B(a0, a1, z0, z0+t); B(a0, a1, z1-t, z1)
    n = max(1, round((a1-a0)/posts)); xs = [a0+(a1-a0)*k/n for k in range(n+1)]
    for k, p in enumerate(xs):
        if any(s0-t < p < s1+t for s0, s1 in skip) and 0 < k < n: continue
        B(p-t/2 if k else p, p+t/2 if k < n else p, z0, z1)
    if braces:
        for k in range(n):
            p, q = xs[k], xs[k+1]
            if any(s0 < q and p < s1 for s0, s1 in skip): continue
            a = math.atan2(z1-z0-2*t, q-p); L = math.hypot(q-p, z1-z0-2*t); mid = ((p+q)/2, (z0+z1)/2)
            sgn = 1 if k % 2 == 0 else -1
            if ax == 'x': o.box(mid[0], c+face*d/2, mid[1], L, d, t*.9, m, rot=(0, -sgn*a, 0))
            else: o.box(c+face*d/2, mid[0], mid[1], d, L, t*.9, m, rot=(sgn*a, 0, 0))
def dome(o, x, y, z, r, m, seg=16, drum=.0, dm=None, h=1.):
    if drum: o.lathe(x, y, z, [(r+.02, 0), (r+.02, drum)], dm or m, seg, smooth=False)
    o.lathe(x, y, z+drum, [(r, 0)]+[(r*math.cos(a), r*h*math.sin(a)) for a in np.linspace(.2, PI/2-.12, 5)]+[(0, r*h)], m, seg)
def arch_door(o, x, y, w, h, ah, z=0., m=None, frame=None, fill=None, t=.12, yf=None):
    """sivri kemerli kapi. y: kanadin duzlemi (duvarin icinde girintili olabilir), yf: duvarin dis yuzu (cerceve ve kose dolgulari orada da olur).
    duvardaki bosluk (x-w/2, x+w/2, z, z+h+ah) dikdortgen acilir; kemerin iki yanindaki koseler fill malzemesiyle kapanir"""
    m = m or M['DOOR']; frame = frame or M['DARK']; n = 7; ah = max(ah, w/2+.01)
    r = (ah*ah+w*w/4)/w; c = x+w/2-r; th = math.acos((x-c)/r) # sag yay: merkezi solda (sivri kemer)
    right = [(c+r*math.cos(a), z+h+r*math.sin(a)) for a in np.linspace(0, th, n+1)]; right[-1] = (x, z+h+ah)
    left = [(2*x-px, pz) for px, pz in right]; apex = right[-1]
    outline = [(x-w/2, z), (x+w/2, z)]+right+left[::-1][1:]
    o.poly([(px, y-.005, pz) for px, pz in outline], [tuple(range(len(outline)))], m, [[((px-x+w/2)/w, (pz-z)/(h+ah)) for px, pz in outline]])
    for yy in ([y] if yf is None else [y, yf]):
        if not fill: break
        Q = [right[0], (x+w/2+.02, z+h+ah+.02), apex]+right[-2:0:-1]; o.poly([(px, yy-.005, pz) for px, pz in Q], [tuple(range(len(Q)))], fill)
        Q = [apex, (x-w/2-.02, z+h+ah+.02), left[0]]+left[1:-1]; o.poly([(px, yy-.005, pz) for px, pz in Q], [tuple(range(len(Q)))], fill)
    yt = (y if yf is None else yf)-.04; e = lambda px, pz, d: (px+(d if px > x else -d if px < x else 0)*1.0, yt, pz+(d if pz > z+h+.01 else 0))
    pp = [(x-w/2-t/2, yt, z)]+[e(px, pz, t/2) for px, pz in left]+[e(px, pz, t/2) for px, pz in right[::-1][1:]]+[(x+w/2+t/2, yt, z)]
    o.tube(pp, t/2, frame, 5)

# ================= DISA AKTARMA VE ONIZLEME =================
def disa_aktar():
    GLB = os.path.join(ROOT, 'assets', 'Koy_'+AD+'.glb')
    bpy.ops.object.select_all(action='DESELECT')
    for k in KIT: k.select_set(True)
    bpy.ops.export_scene.gltf(filepath=GLB, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_image_format='AUTO', export_animations=False)
    print('PARCA', '\n'.join(f'{k.name}: {tris(k)} ucgen, {[round(d, 1) for d in k.dimensions]} m, {len(k.data.materials)} malzeme' for k in KIT))
    print('TOPLAM UCGEN', sum(tris(k) for k in KIT), 'GLB', round(os.path.getsize(GLB)/1024), 'KB')
DZ = None
def put(key, x, y, rz=0., face=None, s=1.):
    src = bpy.data.objects[key]; ob = src.copy(); ob.location = (x, y, 0); ob.scale = (s, s, s)
    ob.rotation_euler = (0, 0, math.atan2(face[0]-x, -(face[1]-y)) if face is not None else rz)
    DZ.objects.link(ob); return ob
def dikissiz(a):
    """doku kenarlari birbirine ulansin (yan yana dizilince dikis cizgisi gorunmesin)"""
    S = a.shape[0]; f = np.sin(np.pi*(np.arange(S)+.5)/S)**2
    a = a*f[None, :, None]+np.roll(a, S//2, 1)*(1-f[None, :, None]); return a*f[:, None, None]+np.roll(a, S//2, 0)*(1-f[:, None, None])
LEKE = [] # zeminde ek toprak lekeleri (x, y, yaricap): agil icleri
def tex_grass(S=512, base=(.22, .29, .1)):
    nz = fbm(4, S, 6); g = grit(S); col = np.array(base)*(.74+.5*nz[..., None])*(.9+.2*g[..., None])
    dry = ss(fbm(3, S, 4), .55, .78); col = lerp(col, np.array(base)*np.array([1.45, 1.25, .85]), dry*.55)
    return np.clip(col, 0, 1)
def zemin(cim=(.22, .29, .1), toprak=(.36, .29, .20), rx=19, ry=17, cy=2, yol=True, lekeler=()):
    """cimen ve toprak tek malzemede: aradaki gecis bir maske resmiyle yumusak ve duzensiz (oyunda sehir zemini gibi)"""
    E, Sm = 64., 1024; a = AD.lower()
    yy, xx = ((np.mgrid[0:Sm, 0:Sm]+.5)/Sm*2*E-E); w = fbm(3, Sm, 4)-.5; w2 = fbm(10, Sm, 3)-.5
    d = np.sqrt((xx/rx)**2+((yy-cy)/ry)**2)+w*.3+w2*.06; m = 1-ss(d, .82, 1.14)
    if yol: # yol: kenari yumusak, ortasi cignenmis, koye yaklastikca genisler
        hw = np.interp(yy, [-E, -cy-ry+3], [2.3, 3.0]); rd = 1-ss(np.abs(xx)+w*1.6+w2*.5, hw-1.0, hw+.9); m = np.maximum(m, rd*(yy < cy))
    for (x, y, r) in list(lekeler)+LEKE: m = np.maximum(m, .9*(1-ss(np.sqrt((xx-x)**2+(yy-y)**2)/r+w*.5+w2*.15, .55, 1.05)))
    m = np.clip(m*(.92+.16*(fbm(14, Sm, 3)-.5)*2), 0, 1) # gecis bolgesinde cimen tutamlari
    iM = save(a+'_zemin_maske', np.repeat(m[..., None], 3, -1), True); iG = save(a+'_zemin_cim', dikissiz(tex_grass(base=cim))); iD = save(a+'_zemin_toprak', dikissiz(tex_dirt(base=toprak)))
    mt = bpy.data.materials.new('Zemin'); mt.use_nodes = True; nt = mt.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .95
    tc = nt.nodes.new('ShaderNodeTexCoord')
    def img(im, sc, loc=(0, 0, 0), ext='REPEAT'):
        mp = nt.nodes.new('ShaderNodeMapping'); nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); mp.inputs['Scale'].default_value = (sc, sc, 1); mp.inputs['Location'].default_value = loc
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; t.extension = ext; nt.links.new(mp.outputs[0], t.inputs[0]); return t
    tg = img(iG, 1/4.5); td = img(iD, 1/5.); tm = img(iM, 1/(2*E), (.5, .5, 0), 'CLIP')
    x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; nt.links.new(tm.outputs['Color'], x.inputs[0]); nt.links.new(tg.outputs['Color'], x.inputs[6]); nt.links.new(td.outputs['Color'], x.inputs[7])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .035; nt.links.new(tc.outputs['Object'], nz.inputs['Vector']) # genis alanda acik-koyu lekeler: tekrar gorunmesin
    cr = nt.nodes.new('ShaderNodeMapRange'); cr.inputs['To Min'].default_value = .8; cr.inputs['To Max'].default_value = 1.2; cr.inputs['From Min'].default_value = .3; cr.inputs['From Max'].default_value = .7; nt.links.new(nz.outputs['Fac'], cr.inputs['Value'])
    y = nt.nodes.new('ShaderNodeMix'); y.data_type = 'RGBA'; y.blend_type = 'MULTIPLY'; y.inputs[0].default_value = 1; nt.links.new(x.outputs[2], y.inputs[6]); nt.links.new(cr.outputs['Result'], y.inputs[7])
    nt.links.new(y.outputs[2], b.inputs['Base Color']); D.SCALE['Zemin'] = 1.
    z = O('Zemin', col='Duzen'); z.poly([(-600, -600, -.02), (600, -600, -.02), (600, 600, -.02), (-600, 600, -.02)], [(0, 1, 2, 3)], mt); z.done()

# ================= PAZAR TEZGAHI VE BANK =================
TZ = {}
def _tz():
    if not TZ: TZ.update(RED=mat('Mat_Produce_Red', col=(.55, .08, .05), rough=.5), GRN=mat('Mat_Produce_Green', col=(.3, .45, .12), rough=.7), YEL=mat('Mat_Produce_Yellow', col=(.78, .58, .2), rough=.6),
        BRD=mat('Mat_Bread_Loaf', col=(.62, .38, .16), rough=.8), CLAY=mat('Mat_Clay_Ware', col=(.6, .32, .18), rough=.8),
        CL1=mat('Mat_Fabric_Cloth_Blue', col=(.14, .24, .45), rough=1.), CL2=mat('Mat_Fabric_Cloth_Red', col=(.55, .12, .08), rough=1.), CL3=mat('Mat_Fabric_Cloth_Cream', col=(.82, .76, .6), rough=1.))
    return TZ
def p_tezgah(ad='Tezgah', mal='sebze', stil='tente', cati=None, renk=((.6, .12, .08), (.88, .82, .68)), n=6):
    """pazar tezgahi: onu (musteri) -Y, satici arkada (+Y) taburede; stil 'tente' cizgili bez, 'cati' kultur catisi"""
    T_ = _tz(); o = O(AD+'_'+ad); W, Dp, Hf, Hb = 2.8, 1.6, 2.1, 2.5; DK, PL, WD = M['DARK'], M['PLANK'], M['WOOD']
    for sx in (-1, 1):
        o.cyl((sx*W/2, -Dp/2, 0), (sx*W/2, -Dp/2, Hf-.04), .06, DK, seg=6); o.cyl((sx*W/2, Dp/2, 0), (sx*W/2, Dp/2, Hb-.04), .06, DK, seg=6) # direk ucu ortunun altinda
        o.cyl((sx*W/2, -Dp/2, Hf-.06), (sx*W/2, Dp/2, Hb-.06), .045, DK, seg=5)
    o.cyl((-W/2-.08, -Dp/2, Hf-.06), (W/2+.08, -Dp/2, Hf-.06), .045, DK, seg=5); o.cyl((-W/2-.08, Dp/2, Hb-.06), (W/2+.08, Dp/2, Hb-.06), .045, DK, seg=5)
    if stil == 'tente':
        k = 'AW'+str(renk)
        if k not in TZ: TZ[k] = mat('Mat_Fabric_Awning_Tezgah'+str(len(TZ)), save(AD.lower()+'_tezgah_tente'+str(len(TZ)), tex_stripes(256, renk, n)), rough=1.)
        aw = TZ[k]; e = .35; s_ = (Hb-Hf)/Dp; o.card((-W/2-.2, -Dp/2-e, Hf-e*s_), (W+.4, 0, 0), (0, Dp+2*e, (Dp+2*e)*s_), aw)
        P = []; xs = np.linspace(-W/2-.2, W/2+.2, 11)
        for i, x in enumerate(xs): P += [(x, -Dp/2-e, Hf-e*s_), (x, -Dp/2-e, Hf-e*s_-(.26 if i % 2 else .16))]
        F = [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(len(xs)-1)]; o.poly(P, F, aw, [[(i/10, 1), ((i+1)/10, 1), ((i+1)/10, .9), (i/10, .9)] for i in range(len(F))])
    else:
        a = math.atan2(Hb-Hf, Dp); L = (Dp+.7)/math.cos(a); o.box(0, 0, (Hf+Hb)/2+.04, W+.5, L, .13, cati, rot=(-a, 0, PI), long=0)
    o.bx(-W/2+.12, W/2-.12, -Dp/2+.02, -Dp/2+.75, .8, .88, PL); o.bx(-W/2+.12, W/2-.12, -Dp/2+.02, -Dp/2+.1, 0, .8, PL)
    for sx in (-1, 1): o.bx(*sorted((sx*(W/2-.12), sx*(W/2-.2))), -Dp/2+.1, -Dp/2+.75, 0, .8, PL)
    y = -Dp/2+.42; z = .88
    if mal == 'sebze':
        for x, m, j in ((-.95, T_['RED'], .02), (-.3, T_['GRN'], .05), (.35, T_['YEL'], .03)):
            o.lathe(x, y, z, [(0, 0), (.24, 0), (.3, .14), (.31, .16), (.28, .16), (0, .12)], WD, 10); o.lathe(x, y, z+.11, [(.28, 0), (.2, .1), (.06, .18), (0, .19)], m, 9, jit=j)
        for k in range(3): o.lathe(.85+k*.17, y+(k % 2)*.12-.06, z, [(0, 0), (.08, 0), (.085, .05), (.05, .1), (0, .11)], T_['BRD'], 8, sq=(1, 1.9), rot=Matrix.Rotation(.3*k, 4, 'Z'))
        for x, m in ((-.9, T_['RED']), (.2, T_['GRN'])): sack(o, x, -Dp/2-.45); o.lathe(x, -Dp/2-.45, .5, [(.2, 0), (.12, .08), (0, .11)], m, 8, jit=.02)
        o.bx(.75, 1.35, -Dp/2-.75, -Dp/2-.2, 0, .32, WD); o.lathe(1.05, -Dp/2-.47, .32, [(.25, 0), (.18, .07), (0, .1)], T_['YEL'], 8, jit=.02, sq=(1, .9))
    else:
        for x, s in ((-1.05, .55), (-.7, .45), (-.4, .5)): pot(o, x, y, z, s, T_['CLAY'])
        for i, m in enumerate((T_['CL1'], T_['CL2'], T_['CL3'])): o.cyl((.05+i*.27, y-.28, z+.1), (.05+i*.27, y+.28, z+.1), .1, m, seg=8)
        o.bx(.85, 1.2, y-.2, y+.2, z, z+.18, WD)
        for i, m in enumerate((T_['CL2'], T_['CL1'], T_['CL3'])): o.card((-1.0+i*.75, Dp/2-.08, .95), (.6, 0, 0), (0, 0, 1.25), m, two=True) # arkada asili kumaslar
        jar(o, -.9, -Dp/2-.4, 0, .9, T_['CLAY']); jar(o, -.45, -Dp/2-.35, 0, .7, T_['CLAY']); o.bx(.5, 1.2, -Dp/2-.7, -Dp/2-.2, 0, .45, WD)
    o.bx(-.22, .22, .2, .6, 0, .44, WD) # saticinin taburesi
    return o.done()
def p_bank(stil='tahta', m=None, minder=None, L=1.9):
    """oturma banki (koyun yaslisi, koyluler): onu -Y, oturak yuksekligi ~.5"""
    o = O(AD+'_Bank')
    if stil == 'tahta':
        o.bx(-L/2, L/2, -.22, .22, .42, .5, M['PLANK'])
        for sx in (-1, 1): o.bx(sx*(L/2-.22)-.06, sx*(L/2-.22)+.06, -.18, .18, 0, .42, M['DARK'])
        top = .5
    elif stil == 'tas':
        o.bx(-L/2+.12, L/2-.12, -.2, .2, 0, .4, m or M['STONE'], world=True); o.bx(-L/2, L/2, -.26, .26, .4, .5, M['STONED'], bev=.02, world=True); top = .5
    else: # kutuk: yarim kutuk iki kutuk ayak ustunde
        for sx in (-1, 1): o.cyl((sx*(L/2-.3), 0, 0), (sx*(L/2-.3), 0, .38), .19, m or M['WOOD'], seg=8)
        o.lathe(-L/2, 0, .38, [(0, 0), (.22, 0), (.22, L), (0, L)], m or M['WOOD'], 10, rot=Matrix.Rotation(PI/2, 4, 'Y'), sq=(.55, 1), smooth=False); top = .5
    if minder: o.bx(-L/2+.12, L/2-.12, -.2, .2, top, top+.06, minder)
    return o.done()
def koy_halki(tezgahlar, banklar, sancak, oturan=True):
    """onizlemede NPC yerleri: muhtar (koyun yaslisi, bankta, asali), tuccar (ilk tezgahin arkasinda), gonullu temsilcisi (sancak yaninda, mizrakli), koyluler"""
    def w(ob, lx, ly): r = ob.rotation_euler.z; return ob.location.x+lx*math.cos(r)-ly*math.sin(r), ob.location.y+lx*math.sin(r)+ly*math.cos(r), r
    x, y, r = w(banklar[0], 0, 0); kisi_otur(x, y, r, (.78, .75, .68), asa=True) # muhtar
    if oturan and len(banklar) > 1: x, y, r = w(banklar[1], -.45, 0); kisi_otur(x, y, r, (.3, .42, .25)) # oturan koylu
    x, y, r = w(tezgahlar[0], 0, .42); kisi(x, y, (.4, .12, .32)) # tuccar
    x, y, r = w(tezgahlar[1], .3, -1.6); kisi(x, y, (.55, .45, .2)) # alisveris eden koylu
    kisi(sancak[0]+1.0, sancak[1]-.9, (.42, .28, .14), mizrak=True) # gonullu temsilcisi
    x, y, r = w(tezgahlar[0], 2.6, -6.5); HALK_CAM[:] = [((x, y, 2.3), (*w(tezgahlar[0], 0, -.2)[:2], 1.0))]
HALK_CAM = []
# ================= HAYVANLAR (agillar icin; her biri ayri parca, oyunda kipirdatilabilir) =================
HM = {}
def hayvan_malzeme():
    if HM: return HM
    S = 256
    def hide(base, spots):
        col = np.array(base)*(.82+.3*fbm(5, S, 4))[..., None]
        if spots: sp = (.65*vn(4, 4, S)+.35*vn(11, 11, S)) > .6; col[sp] = np.array([.86, .83, .77])*(.9+.1*fbm(6, S, 3))[sp][..., None]
        return np.clip(col, 0, 1)
    wl = .6*vn(S//5, S//5, S)+.4*vn(S//11, S//11, S); wool = np.clip(np.array([.86, .82, .72])*(.72+.4*wl)[..., None]*(.9+.15*fbm(4, S, 3))[..., None], 0, 1)
    HM.update(HIDE=mat('Mat_Cow_Hide', save('hayvan_inek', hide((.36, .2, .1), True)), rough=.85, scale=1.1),
        RED=mat('Mat_Cow_Red', save('hayvan_inek_kizil', hide((.42, .2, .08), False)), rough=.85, scale=1.1),
        DARK=mat('Mat_Animal_Dark', col=(.06, .05, .045), rough=.6), HORN=mat('Mat_Animal_Horn', col=(.72, .65, .52), rough=.5),
        SKIN=mat('Mat_Animal_Skin', col=(.72, .47, .42), rough=.7), WOOL=mat('Mat_Sheep_Wool', save('hayvan_yun', wool), rough=1., scale=.45),
        FACE=mat('Mat_Sheep_Face', col=(.12, .09, .07), rough=.8))
    return HM
RX = Matrix.Rotation(PI/2, 4, 'X') # torna ekseni -Y yonune (hayvanin onu)
def _bas(o, s, NB, NE, HE, rn, rh, deri, burun, kulak, boynuz=None):
    v = lambda p: tuple(c*s for c in p)
    o.cyl(v(NB), v(NE), rn[0]*s, deri, r1=rn[1]*s, seg=9); o.cyl(v(NE), v(HE), rh[0]*s, deri, r1=rh[1]*s, seg=9)
    d = (Vector(HE)-Vector(NE)).normalized(); o.cyl(v(Vector(HE)-d*.04), v(Vector(HE)+d*.05), rh[1]*s*1.02, burun, r1=rh[1]*s*.8, seg=9)
    for sx in (-1, 1):
        e = Vector(NE)+Vector((sx*rh[0]*1.05, 0, .02)); o.cyl(v(e), v(e+Vector((sx*kulak, .03, -.04))), .05*s, deri, r1=.03*s, seg=4)
        if boynuz: b0 = Vector(NE)+Vector((sx*rh[0]*.75, .02, rh[0]*.55)); o.tube([v(b0), v(b0+Vector((sx*.14, -.04, .04))), v(b0+Vector((sx*.22, -.1, .16)))], .035*s, boynuz, seg=5)
def p_inek(ad='Inek', s=1., otla=False, kost='HIDE', buzagi=False):
    """sigir: govde -Y yonune bakar; otla: basi yerde"""
    H = hayvan_malzeme(); o = O(AD+'_'+ad); hd = H[kost]; v = lambda *p: tuple(c*s for c in p)
    o.lathe(*v(0, .98, 1.0), [(0, 0), (.2*s, .03*s), (.36*s, .16*s), (.42*s, .45*s), (.43*s, .95*s), (.41*s, 1.42*s), (.34*s, 1.74*s), (.2*s, 1.92*s), (0, 1.96*s)], hd, 12, rot=RX, sq=(.86, 1.))
    NB = (0, -.7, 1.12); NE, HE = ((0, -1.1, .8), (0, -1.28, .14)) if otla else ((0, -1.12, 1.32), (0, -1.5, .98))
    _bas(o, s, NB, NE, HE, (.27, .2), (.19, .13), hd, H['DARK'] if not buzagi else H['SKIN'], .17, None if buzagi else H['HORN'])
    for x in (-.2, .2):
        for y in (-.62, .7):
            o.cyl(v(x, y, .7), v(x*1.05, y+(.05 if y > 0 else 0), .08), .085*s, hd, r1=.06*s, seg=7); o.cyl(v(x*1.05, y+(.05 if y > 0 else 0), .08), v(x*1.05, y+(.05 if y > 0 else 0), 0), .07*s, H['DARK'], seg=7)
    if not buzagi: o.lathe(*v(0, .42, .5), [(0, 0), (.08*s, .01*s), (.15*s, .07*s), (.15*s, .14*s), (.1*s, .17*s), (0, .17*s)], H['SKIN'], 9)
    o.cyl(v(0, .97, 1.3), v(0, 1.07, .55), .028*s, hd, seg=5); o.cyl(v(0, 1.07, .6), v(0, 1.08, .4), .055*s, H['DARK'], r1=.03*s, seg=5)
    return o.done()
def p_koyun(ad='Koyun', s=1., otla=False):
    """koyun: yunlu govde, kara bas ve bacaklar"""
    H = hayvan_malzeme(); o = O(AD+'_'+ad); v = lambda *p: tuple(c*s for c in p)
    o.lathe(*v(0, .5, .64), [(0, 0), (.17*s, .03*s), (.27*s, .14*s), (.31*s, .38*s), (.31*s, .66*s), (.26*s, .86*s), (.14*s, .98*s), (0, 1.0*s)], H['WOOL'], 10, rot=RX, sq=(.9, 1.), jit=.022*s)
    NE, HE = ((0, -.58, .5), (0, -.66, .1)) if otla else ((0, -.6, .86), (0, -.82, .66))
    _bas(o, s, (0, -.4, .72), NE, HE, (.15, .12), (.11, .075), H['FACE'], H['FACE'], .13)
    o.lathe(*v(0, -.44, .86 if not otla else .62), [(0, 0), (.13*s, .02*s), (.14*s, .08*s), (.08*s, .14*s), (0, .15*s)], H['WOOL'], 8, jit=.012*s) # tepe yunu
    for x in (-.13, .13):
        for y in (-.3, .32): o.cyl(v(x, y, .42), v(x, y, 0), .04*s, H['FACE'], r1=.032*s, seg=5)
    o.cyl(v(0, .5, .66), v(0, .6, .42), .06*s, H['WOOL'], r1=.04*s, seg=5)
    return o.done()
def hayvanlar(*turler):
    r = []
    if 'sigir' in turler: r += [p_inek(), p_inek('Inek_Otlayan', otla=True, kost='RED'), p_inek('Buzagi', .6, buzagi=True)]
    if 'koyun' in turler: r += [p_koyun(), p_koyun('Koyun_Otlayan', otla=True), p_koyun('Kuzu', .62)]
    return r
AGIL_HAYVAN = {'sigir': [('Inek', -2.4, -.5, .5), ('Inek_Otlayan', 2.4, -.4, -.1), ('Buzagi', -.2, -1.9, .3)],
    'koyun': [('Koyun', -2.8, -1.2, .4), ('Koyun_Otlayan', -1.2, .4, 1.2), ('Koyun', 1.0, -1.0, -.6), ('Koyun_Otlayan', 2.6, -.2, 2.2), ('Koyun', -.2, -2.4, 3.0), ('Kuzu', -2.0, -.3, .9), ('Kuzu', .6, -2.3, -1.2)]}
AGIL_CAM = []
def agil_koy(x, y, face, tur='sigir', pf=None, ad=None):
    """agili kapisi face noktasina (koye) bakacak bicimde koyar, hayvanlari icine yerlestirir"""
    pf = pf or put; ad = ad or AD; ob = pf(ad+'_Agil', x, y, face=face); r = ob.rotation_euler.z
    for nm, lx, ly, lr in AGIL_HAYVAN[tur]: pf(ad+'_'+nm, x+lx*math.cos(r)-ly*math.sin(r), y+lx*math.sin(r)+ly*math.cos(r), rz=r+lr)
    LEKE.append((x, y, 5.2)); fx, fy = math.sin(r), -math.cos(r)
    AGIL_CAM.append(((x+fx*9.5-fy*3.5, y+fy*9.5+fx*3.5, 4.2), (x, y+0, .4)))
    return ob
def agaclar(yerler, adlar=('Agac_Kavak', 'Agac_Mese', 'Agac_Kayin', 'Agac_Meyve')):
    try:
        old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'assets', 'Prop_Agaclar.glb'))
        new = set(bpy.data.objects)-old; tr = {o.name.split('.')[0]: o for o in new if o.type == 'MESH'}
        for o in new:
            for c in list(o.users_collection): c.objects.unlink(o)
        for i, (x, y) in enumerate(yerler):
            nm = adlar[i % len(adlar)]; src = tr.get(nm) or bpy.data.objects.get(nm)
            if src is None: continue
            ob = src.copy(); ob.parent = None; ob.location = (x, y, 0); ob.rotation_euler = (0, 0, R(0, 6)); ob.scale = (1, 1, 1); DZ.objects.link(ob)
    except Exception as e: print('AGAC YOK', e)
def kisi(x, y, c, mizrak=False):
    m = mat('Manken_'+str(len(D.SCALE)), col=c); o = O('Manken', col='Duzen'); o.lathe(x, y, 0, [(0, 0), (.22, 0), (.25, .9), (.2, 1.45), (.12, 1.5), (0, 1.5)], m, 10); o.lathe(x, y, 1.5, [(0, 0), (.06, .02), (.12, .14), (.1, .27), (0, .31)], m, 10)
    if mizrak: o.cyl((x+.32, y, 0), (x+.32, y, 2.3), .025, M['DARK'], seg=5); o.cyl((x+.32, y, 2.3), (x+.32, y, 2.55), .05, M['IRON'], r1=.002, seg=5)
    o.done()
def kisi_otur(x, y, rz, c, z=.5, asa=False):
    """oturan manken (onizlemede NPC yeri): onu -Y"""
    m = mat('Manken_'+str(len(D.SCALE)), col=c); o = O('Manken', (x, y, 0), rz, col='Duzen')
    o.lathe(0, .06, z, [(0, 0), (.2, 0), (.22, .42), (.18, .64), (.11, .69), (0, .69)], m, 10); o.lathe(0, .06, z+.69, [(0, 0), (.06, .02), (.12, .14), (.1, .27), (0, .31)], m, 10)
    o.bx(-.2, .2, -.42, .08, z-.02, z+.16, m); o.bx(-.19, .19, -.46, -.3, 0, z, m)
    if asa: o.cyl((.3, -.4, 0), (.26, -.2, 1.35), .025, M['WOOD'], seg=5)
    o.done()
CAMS = {}
def cam(k, loc, tgt, lens=32):
    sc = bpy.context.scene; c = bpy.data.cameras.new(k); c.lens = lens; c.clip_end = 1000; o = bpy.data.objects.new('Kamera_'+k, c); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); CAMS[k] = o
def bitir(duzen, kameralar, gok=(.52, .66, .86), gunes=(1, .94, .84), gunes_e=4.2):
    """disa aktar, ornek koyu kur, kaydet, istenirse resimleri ciz"""
    global DZ
    disa_aktar(); sc = bpy.context.scene
    bpy.data.collections['Kit'].hide_render = True; DZ = coll('Duzen')
    duzen()
    dz = [o for o in DZ.objects if o.name.split('.')[0] in [k.name for k in KIT]]
    print('KOY ORNEGI', len(dz), 'parca,', sum(tris(o) for o in dz), 'ucgen,', sum(len(o.data.materials) for o in dz), 'cizim,', len({m.name for k in KIT for m in k.data.materials}), 'farkli malzeme')
    xs, ys, PARTS = 200., 0., [] # parca dizisi: 60 m'de bir yeni sira
    for k in KIT:
        w = max(k.dimensions.x, k.dimensions.y)
        if xs+w > 262: xs, ys = 200., ys+16.
        ob = k.copy(); ob.location = (xs+w/2, ys, 0); DZ.objects.link(ob); PARTS.append((xs+w/2, ys, w, k.dimensions.z)); xs += w+2.5
    w = bpy.data.worlds.new('gok'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*gok, 1); b.inputs[1].default_value = 1.1
    l = bpy.data.lights.new('gunes', 'SUN'); l.energy = gunes_e; l.color = gunes; l.angle = .03; so = bpy.data.objects.new('gunes', l); so.rotation_euler = (math.radians(48), 0, math.radians(35)); sc.collection.objects.link(so)
    for k, v in kameralar.items(): cam(k, *v)
    if AGIL_CAM: cam('0_agil', *AGIL_CAM[0], 30)
    if HALK_CAM: cam('p_pazar', *HALK_CAM[0], 30); cam('m_meydan', (-1, -5.5, 2.2), (0, 6, 1.0), 30)
    my = ys/2; cam('9_parcalar', (231, my-42-ys*.4, 30+ys*.35), (231, my+1, 0), 34)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5
    sc.render.resolution_x, sc.render.resolution_y = 1280, 720; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'Koy_'+AD+'.blend'), compress=True)
    if RENDER and any(r != 'kontrol' for r in RENDER):
        pr = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
            try: pr.compute_device_type = t; pr.get_devices()
            except Exception: continue
            if any(d.type == t for d in pr.devices):
                for d in pr.devices: d.use = d.type == t
                sc.cycles.device = 'GPU'; break
        PV = os.path.join(HERE, 'onizleme'); os.makedirs(PV, exist_ok=True)
        for k, c in CAMS.items():
            if 'all' not in RENDER and k[0] not in RENDER: continue
            sc.camera = c; sc.render.filepath = os.path.join(PV, AD.lower()+'_'+k+'.png'); sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); print('RESIM', k)
    if 'kontrol' in RENDER: # oyundaki gibi: tek yuzlu malzemede ters yuz gorunmez
        for m in bpy.data.materials:
            if not re.search('Fabric|Awning|Foliage|Palm|Pine|Cypress|Hay|Crop|Felt|Linen|Banner|Faction', m.name, re.I): m.use_backface_culling = True
        en = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]; sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in en else 'BLENDER_EEVEE_NEXT'
        for i in range(0, len(PARTS), 4): # parcalar 4'erli gruplar halinde onden ve arkadan
            grp = [g for g in PARTS[i:i+4] if g[1] == PARTS[i][1]]; a = grp[0][0]-grp[0][2]/2; b = grp[-1][0]+grp[-1][2]/2; m_ = (a+b)/2; span = max(b-a, 8); hz = max(g[3] for g in grp); y0 = grp[0][1]
            for tag, sy in (('on', -1), ('arka', 1)):
                cam('k', (m_-span*.25, y0+sy*span*.62, hz*1.3+2), (m_, y0, hz*.4), 26); sc.camera = CAMS['k']
                sc.render.filepath = os.path.join(OUT, f'{AD.lower()}_kontrol_{i//4}_{tag}.png'); bpy.ops.render.render(write_still=True)
        print('KONTROL TAMAM')

# ================= ORTAK MALZEMELER (her kultur ayri dosyada, kendi adiyla) =================
def tex_stripes(S=256, cols=((.62, .12, .08), (.88, .82, .68)), n=6, scallop=False):
    xx = np.mgrid[0:S, 0:S][1]/S; k = (np.floor(xx*n).astype(int)) % len(cols); col = np.array(cols)[k]
    return np.clip(col*(.82+.25*fbm(6, S, 3))[..., None]*(.9+.1*vn(S, 6, S))[..., None], 0, 1)
def tex_leaf(S=256, base=(.2, .34, .12), rib=(.42, .45, .22)):
    yy, xx = np.mgrid[0:S, 0:S]/S; col = np.array(base)*(.7+.5*fbm(6, S, 3))[..., None]
    lf = np.abs(((xx*14+yy*5) % 1)-.5) < .06; col[lf] *= .55
    col[np.abs(yy-.5) < .03] = np.array(rib); return np.clip(col, 0, 1)
def tex_bark_palm(S=256):
    yy, xx = np.mgrid[0:S, 0:S]/S; a = ((xx*6+yy*6) % 1); b = ((xx*6-yy*6) % 1)
    d = np.minimum(np.minimum(a, 1-a), np.minimum(b, 1-b)); col = np.array([.4, .31, .21])*(.72+.4*ss(d, 0, .22))[..., None]
    fb = vn(S//3, 8, S) > .62; col[fb] *= .82 # lifli kabuk
    return np.clip(col*(.78+.4*fbm(8, S, 3))[..., None], 0, 1)
def ortak_malzeme():
    a = AD.lower()
    iWd = save(a+'_ahsap', D.tex_wood()); iPl = save(a+'_tahta', D.tex_planks()); iTh = save(a+'_saz', tex_thatch()); iCr = save(a+'_ekin', tex_crop())
    iRu = save(a+'_kilim', D.tex_rug(256)); iSo = save(a+'_toprak', tex_adobe(256, (.42, .33, .24)))
    M.update(WOOD=mat('Mat_Wood_Timber', iWd, scale=1.3), DARK=mat('Mat_Wood_Dark', iWd, (.55, .5, .46), scale=1.5), PLANK=mat('Mat_Wood_Planks', iPl, scale=1.7),
        HAY=mat('Mat_Hay_Straw', iTh, (1., .93, .74), rough=1., scale=1.2), THATCH=mat('Mat_Roof_Thatch', iTh, rough=1., scale=1.9),
        CROP=mat('Mat_Crop_Wheat', iCr, rough=1., scale=.82), SOIL=mat('Mat_Field_Soil', iSo, scale=1.8), RUG=mat('Mat_Fabric_Rug', iRu, rough=1.),
        ROPE=mat('Mat_Rope', col=(.29, .21, .13), rough=1.), WIN=mat('Mat_Window_Dark', col=(.035, .03, .028), rough=.8),
        IRON=mat('Mat_Iron_Dark', col=(.07, .07, .075), rough=.55, metal=.7), GOLD=mat('Mat_Gold', col=(.78, .56, .2), rough=.35, metal=1.),
        ACC=mat('Mat_Faction_Accent', col=(.36, .035, .03), rough=.95), LEATHER=mat('Mat_Leather', col=(.26, .12, .05), rough=.6),
        WATER=mat('Mat_Water_Well', col=(.03, .07, .09), rough=.08), ASH=mat('Mat_Ash', col=(.09, .085, .08), rough=1.),
        EMBER=mat('Mat_Ember_Glow', col=(.5, .1, .02), emis=(1, .2, .03), es=3.), STEW=mat('Mat_Stew', col=(.3, .14, .05), rough=.3),
        SACK=mat('Mat_Fabric_Sack', col=(.45, .37, .24), rough=1.), CLAY=mat('Mat_Clay_Pot', col=(.43, .21, .1), rough=.8),
        HIDE=mat('Mat_Fabric_Hide', col=(.47, .33, .2), rough=.9), HERB=mat('Mat_Herb', col=(.2, .25, .1)))

# ================= HER KOYDE OLAN PARCALAR =================
def baca(o, x, y, z0, z1, m, w=.6, cap=None):
    o.bx(x-w/2, x+w/2, y-w/2, y+w/2, z0, z1, m, world=True); c = cap or m
    o.bx(x-w/2-.07, x+w/2+.07, y-w/2-.07, y+w/2+.07, z1, z1+.1, c); o.bx(x-w/2+.1, x+w/2-.1, y-w/2+.1, y+w/2-.1, z1+.1, z1+.12, M['WIN'])
def p_ocak():
    o = O(AD+'_Ocak')
    for i in range(11):
        a = 2*PI*i/11; o.box(math.cos(a)*.78, math.sin(a)*.78, .12, .34, .26, .25, M['STONED'], rot=(0, 0, a), bev=.04, jit=.04)
    o.lathe(0, 0, .02, [(.7, 0), (0, 0)], M['ASH'], 12)
    for a in (0, 1.1, 2.3): o.cyl((math.cos(a)*.55, math.sin(a)*.55, .08), (-math.cos(a)*.45, -math.sin(a)*.45, .2), .08, M['DARK'], seg=6)
    for i in range(7): o.box(R(-.3, .3), R(-.3, .3), .07, R(.08, .16), R(.08, .16), .06, M['EMBER'], rot=(0, 0, R(0, 3)))
    ap = (0, 0, 2.0)
    for i in range(3): a = 2*PI*i/3+.3; o.cyl((math.cos(a)*1.15, math.sin(a)*1.15, 0), ap, .045, M['DARK'], seg=5)
    o.cyl(ap, (0, 0, 1.18), .015, M['IRON'], seg=4)
    o.lathe(0, 0, .62, [(0, 0), (.22, .02), (.38, .2), (.37, .46), (.41, .5), (.39, .52), (.3, .44)], M['IRON'], 14)
    o.lathe(0, 0, 1.03, [(.3, 0), (0, 0)], M['STEW'], 12)
    for a in (.6, 3.6):
        ca, sa = math.cos(a), math.sin(a); c0 = Vector((ca*2.1, sa*2.1, .2)); tg = Vector((-sa, ca, 0))*.85
        o.cyl(tuple(c0-tg), tuple(c0+tg), .2, M['DARK'], seg=7)
    return o.done()
def p_odun():
    o = O(AD+'_Odun')
    for k in range(4):
        for j in range(4-k):
            y = -.6+j*.34+k*.17; z = .15+k*.27; o.cyl((-.65, y, z), (.65, y+R(-.04, .04), z), .14+R(-.02, .02), M['WOOD'], seg=7)
    o.cyl((1.4, .1, 0), (1.4, .1, .48), .3, M['DARK'], seg=9)
    o.cyl((1.25, .0, .48), (1.75, -.5, 1.05), .03, M['WOOD'], seg=5); o.box(1.25, 0, .5, .08, .22, .14, M['IRON'], rot=(.0, -.5, .8))
    for i in range(4): o.box(1.0+R(0, .9), -.6+R(-.2, .2), .06, .45, .12, .1, M['WOOD'], rot=(0, 0, R(0, 3)))
    return o.done()
def p_tarla(W=10., Dp=7., kanal=False):
    o = O(AD+'_Tarla')
    o.bx(-W/2, W/2, -Dp/2, Dp/2, 0, .1, M['SOIL'], world=True, bev=.06); wheat(o, W, Dp)
    for sy in (-1, 1): o.box(0, sy*(Dp/2+.05), .07, W, .3, .14, M['SOIL'], world=True, taper=(1, .4))
    if kanal: # sulama arki: on kenar boyunca
        y = -Dp/2-.55; o.bx(-W/2-.3, W/2+.3, y-.35, y+.35, 0, .08, M['SOIL'], world=True); o.bx(-W/2-.3, W/2+.3, y-.2, y+.2, .03, .05, M['WATER'])
        for sy in (-1, 1): o.box(0, y+sy*.3, .1, W+.6, .16, .12, M['SOIL'], world=True, taper=(1, .5))
    o.cyl((3.2, .1, 0), (3.2, .1, 2.0), .05, M['DARK'], seg=5); o.cyl((2.6, .1, 1.5), (3.8, .1, 1.5), .04, M['DARK'], seg=5)
    o.lathe(3.2, .1, 1.9, [(0, 0), (.16, .04), (.17, .2), (0, .34)], M['SACK'], 7); o.lathe(3.2, .1, 2.1, [(0, 0), (.36, 0), (.2, .1), (.1, .28), (0, .3)], M['HAY'], 8)
    o.box(3.2, .1, 1.3, .62, .22, .7, M['SACK'], taper=(1.5, 1))
    return o.done()
def p_cit(stil='kalas', m=None, cap=None, L=4.):
    """cit/duvar parcasi, L metre (x boyunca, ortasi 0). stil: kalas (direk+kalas), orgu (dal orgu), tas (kuru tas duvar), kerpic"""
    o = O(AD+'_Cit' if stil in ('kalas', 'orgu') else AD+'_Duvar')
    if stil == 'kalas':
        for x in (-L/2, 0, L/2): o.cyl((x, 0, 0), (x, 0, 1.25), .08, M['DARK'], seg=6)
        for z in (.55, 1.05): o.box(0, -.09, z, L+.2, .05, .16, M['PLANK'], rot=(0, R(-.02, .02), 0))
    elif stil == 'orgu':
        xs = [-L/2+i*.5 for i in range(int(L/.5)+1)]
        for x in xs: o.cyl((x, 0, 0), (x+R(-.02, .02), R(-.02, .02), 1.15+R(-.05, .08)), .045, M['DARK'], seg=5)
        for z in (.3, .6, .9):
            for i, (a, b) in enumerate(zip(xs, xs[1:])):
                y = (.04 if (i+int(z*10)) % 2 else -.04); o.box((a+b)/2, y, z, b-a+.06, .05, .2, M['WOOD'], rot=(0, 0, (-1 if y > 0 else 1)*.16))
    elif stil == 'tas':
        x = -L/2; m = m or M['STONED']
        for r, (z0, h) in enumerate(((0, .32), (.3, .3), (.58, .28), (.84, .26))):
            x = -L/2+(.22 if r % 2 else 0)
            while x < L/2-.1:
                w = min(R(.4, .75), L/2-x); o.box(x+w/2, R(-.03, .03), z0+h/2, w-.03, .6-r*.07, h, m, jit=.035, rot=(0, 0, R(-.05, .05))); x += w
        o.bx(-L/2, L/2, -.18, .18, 1.08, 1.16, cap or m, jit=.02)
    else: # kerpic
        o.box(0, 0, .9, L, .45, 1.8, m, world=True, taper=(1, .85)); o.box(0, 0, 1.86, L+.04, .42, .14, cap or m, bev=.05, world=True)
    return o.done()
def p_agil(cati='THATCH', cit='kalas', duvar=None, W=9., Dp=7.):
    """agil: cit veya alcak duvarla cevrili, arkada barinak, onde acik kapi"""
    o = O(AD+'_Agil'); gx = .9; C = [(-W/2, -Dp/2), (-W/2, Dp/2), (W/2, Dp/2), (W/2, -Dp/2)]
    segs = [(C[0], C[1]), (C[1], C[2]), (C[2], C[3]), (C[3], (gx, -Dp/2)), ((-gx, -Dp/2), C[0])]
    for a, b in segs:
        L = math.hypot(b[0]-a[0], b[1]-a[1]); n = max(1, round(L/1.6)); ang = math.atan2(b[1]-a[1], b[0]-a[0])
        if cit == 'kalas':
            for k in range(n+1): t = k/n; o.cyl((a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, 0), (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, 1.35), .085, M['WOOD'], seg=6)
            for z in (.62, 1.12): o.cyl((a[0], a[1], z), (b[0], b[1], z), .05, M['WOOD'], seg=5)
        else: # alcak duvar
            m = duvar or M['STONED']; c = ((a[0]+b[0])/2, (a[1]+b[1])/2); ex = -.4 if abs(b[0]-a[0]) < .01 else .4 # y yonundekiler x yonundekilerin arasina oturur
            o.box(c[0], c[1], .55, L+ex*.9, .4, 1.1, m, rot=(0, 0, ang), world=True); o.box(c[0], c[1], 1.14, L+ex*1.15, .46, .1, M['STONED'], rot=(0, 0, ang), world=True)
    for sx in (-1, 1): o.cyl((sx*gx, -Dp/2, 0), (sx*gx, -Dp/2, 1.45), .1, M['DARK'], seg=6)
    with o.at(gx, -Dp/2, 0, -1.25):
        for z in (.35, .8, 1.22): o.bx(0, 1.75, -.04, .04, z-.06, z+.06, M['PLANK'])
        o.box(.87, 0, .8, .1, .06, 1.15, M['PLANK'], rot=(0, .55, 0))
    for x in (-3.6, -.2, 3.2):
        for y in (1.6, 3.35): o.cyl((x, y, 0), (x, y, 2.3 if y > 2 else 1.95), .1, M['DARK'], seg=6)
    o.cyl((-3.8, 1.6, 1.95), (3.4, 1.6, 1.95), .08, M['DARK'], seg=6); o.cyl((-3.8, 3.35, 2.3), (3.4, 3.35, 2.3), .08, M['DARK'], seg=6)
    a = math.atan2(.35, 1.75); o.box(-.2, 2.45, 2.25, 7.8, 2.45, .2, M[cati], rot=(a, 0, 0), long=0)
    o.bx(-3.2, -1.2, 2.6, 3.3, 0, .45, M['WOOD']); haypile(o, -2.2, 2.95, .6, .45); haypile(o, 2.0, 2.6, 1.1, 1.0); haypile(o, 3.0, 2.9, .8, .7)
    o.bx(1.5, 3.7, -2.4, -1.9, 0, .4, M['WOOD']); o.bx(1.58, 3.62, -2.33, -1.97, .32, .34, M['WATER'])
    return o.done()
def p_sancak(stil='flama', tepe='mizrak', taban='tas', H=6.8):
    """koy sancagi: bayrak kumas Mat_Faction_Accent (oyunda sahip kralligin rengi)"""
    o = O(AD+'_Sancak'); S = M['STONED']
    if taban == 'tas': o.lathe(0, 0, 0, [(1.0, 0), (.88, .32), (.55, .58), (.22, .7), (0, .72)], S, 11, jit=.06, smooth=False)
    else: o.bx(-.6, .6, -.6, .6, 0, .35, S, bev=.04); o.bx(-.42, .42, -.42, .42, .35, .75, S, bev=.03); o.bx(-.5, .5, -.5, .5, .75, .85, S, bev=.03)
    o.cyl((0, 0, .5), (0, 0, H), .09, M['DARK'], r1=.065, seg=8)
    if tepe == 'mizrak': o.lathe(0, 0, H, [(0, 0), (.06, 0), (.1, .1), (.04, .5), (0, .62)], M['IRON'], 6, smooth=False)
    elif tepe == 'top': o.lathe(0, 0, H, [(0, 0), (.08, .02), (.16, .14), (.12, .3), (0, .34)], M['GOLD'], 10)
    elif tepe == 'kartal': # kanatli altin tepelik
        o.lathe(0, 0, H, [(0, 0), (.1, 0), (.12, .1), (0, .14)], M['GOLD'], 8)
        for sx in (-1, 1): o.poly([(0, 0, H+.12), (sx*.55, 0, H+.55), (sx*.42, 0, H+.38), (sx*.3, 0, H+.42), (sx*.1, 0, H+.25)], [(0, 1, 2, 3, 4) if sx > 0 else (4, 3, 2, 1, 0)], M['GOLD'])
        o.lathe(0, 0, H+.12, [(0, 0), (.07, .05), (.05, .3), (0, .36)], M['GOLD'], 6)
    if stil == 'flama': # direge bagli dalgali bayrak
        n = 7; P, U = [], []
        for i in range(n+1):
            t = i/n; x = .1+t*2.1; y = .12*math.sin(t*PI*1.6)*t
            P += [(x, y, H-.25), (x, y, H-1.6)]; U += [(t, 1), (t, 0)]
        F = [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(n)]; o.poly(P, F, M['ACC'], [[U[a] for a in f] for f in F])
    else: # capraz cubuktan sarkan bayrak (vexillum)
        zt = H-.45; o.cyl((-.8, 0, zt), (.8, 0, zt), .04, M['DARK'], seg=6)
        for sx in (-1, 1): o.lathe(sx*.8, 0, zt-.04, [(0, 0), (.05, 0), (.06, .08), (0, .1)], M['GOLD'], 6)
        P = [(-.7, -.06, zt-.05), (.7, -.06, zt-.05), (.7, -.06, zt-1.75), (0, -.06, zt-2.1), (-.7, -.06, zt-1.75)]
        o.poly(P, [(4, 3, 2, 1, 0)], M['ACC'], [[(0, .17), (.5, 0), (1, .17), (1, 1), (0, 1)]])
        for sx in (-1, 1): o.cyl((sx*.7, -.06, zt-1.75), (sx*.72, -.06, zt-2.1), .03, M['GOLD'], seg=4)
    return o.done()
def p_araba():
    """iki tekerlekli yuk arabasi (oku -Y yonunde yere dayali)"""
    o = O(AD+'_Araba'); z = .82; rw = .62
    o.bx(-.75, .75, -1.2, 1.2, z, z+.08, M['PLANK'])
    for sx in (-1, 1): o.bx(sx*.75-.04, sx*.75+.04, -1.2, 1.2, z+.08, z+.5, M['PLANK'])
    o.bx(-.75, .75, 1.16, 1.24, z+.08, z+.5, M['PLANK'])
    for sx in (-1, 1):
        for y in (-1.1, 0, 1.1): o.bx(sx*.79-.04, sx*.79+.04, y-.04, y+.04, z, z+.62, M['DARK'])
    o.cyl((-1.0, 0, rw), (1.0, 0, rw), .05, M['DARK'], seg=6)
    rot = Matrix.Rotation(PI/2, 4, 'Y')
    for sx in (-1, 1):
        o.ring(sx*.95, 0, rw, rw-.05, .06, M['WOOD'], 16, 4, rot=rot); o.cyl((sx*.86, 0, rw), (sx*1.06, 0, rw), .11, M['DARK'], seg=8)
        for k in range(8):
            a = 2*PI*k/8; o.cyl((sx*.95, 0, rw), (sx*.95, math.cos(a)*(rw-.08), rw+math.sin(a)*(rw-.08)), .025, M['WOOD'], seg=4)
    for sx in (-1, 1): o.cyl((sx*.5, -1.0, z+.02), (sx*.42, -3.1, .12), .06, M['DARK'], seg=6)
    o.cyl((-.42, -2.95, .14), (.42, -2.95, .14), .04, M['DARK'], seg=5)
    sack(o, -.35, -.5, z+.08); sack(o, .3, -.6, z+.08, .9); sack(o, -.1, .2, z+.08, 1.1); barrel(o, .35, .7, z+.08, .26, .7)
    return o.done()
def p_erzak():
    """cuval, fici, sandik, kup yigini"""
    o = O(AD+'_Erzak')
    barrel(o, -1.1, .3); barrel(o, -.45, .55, 0, .28, .8); o.box(-.75, .4, 1.02, .9, .5, .3, M['PLANK'])
    for x, y, s in ((.4, .3, 1.), (.85, .5, .9), (.6, -.15, 1.05), (.65, .2, .85)): sack(o, x, y, .0 if s > .9 else .5, s)
    o.bx(1.2, 1.9, -.3, .4, 0, .55, M['PLANK']); o.bx(1.25, 1.85, -.25, .35, .55, .95, M['PLANK']); o.bx(1.22, 1.88, -.28, .38, .5, .56, M['DARK'])
    jar(o, -1.6, -.4, 0, 1.); pot(o, -1.05, -.5, 0, .9); pot(o, -.6, -.45, 0, .7)
    return o.done()
def p_saman(n=3):
    """sirikli konik saman yiginlari"""
    o = O(AD+'_Saman')
    for i, (x, y, r, h) in enumerate(((0, 0, 1.5, 3.4), (2.8, .8, 1.2, 2.7), (1.2, 2.6, 1.0, 2.3))[:n]):
        o.lathe(x, y, 0, [(0, 0), (r, 0), (r*1.03, h*.28), (r*.82, h*.58), (r*.42, h*.86), (r*.12, h*.98), (0, h)], M['HAY'], 12, jit=.05)
        o.cyl((x, y, h-.3), (x+R(-.05, .05), y, h+.7), .05, M['DARK'], seg=5)
        for k in range(2): a = R(0, 6); o.cyl((x+math.cos(a)*(r*.55), y+math.sin(a)*(r*.55), h*.72), (x+math.cos(a)*(r*.95), y+math.sin(a)*(r*.95), .05), .04, M['DARK'], seg=4)
    return o.done()
def frieze(o, x0, x1, y0, y1, z, h, m, k=.35, off=.02, sides='fblr'):
    """kutunun cevresine desen seridi (karttan). Doku: u serit enine (0 alt, 1 ust), v serit boyunca k metrede bir tekrar"""
    W, Dp = x1-x0, y1-y0; uv = lambda L: ((0, 0), (0, L/k), (1, L/k), (1, 0))
    if 'f' in sides: o.card((x0, y0-off, z), (W, 0, 0), (0, 0, h), m, uv=uv(W))
    if 'b' in sides: o.card((x1, y1+off, z), (-W, 0, 0), (0, 0, h), m, uv=uv(W))
    if 'r' in sides: o.card((x1+off, y0, z), (0, Dp, 0), (0, 0, h), m, uv=uv(Dp))
    if 'l' in sides: o.card((x0-off, y1, z), (0, -Dp, 0), (0, 0, h), m, uv=uv(Dp))

# ================= AVRUPA TIPI EVLER ICIN (Arion, Valen, Severia) =================
def kaide(o, W, Dp, h, m, kapilar=(), out=.06, d=.3):
    """duvar dibinde disari tasan tas kaide; on yuzde kapilar [(x0, x1)] araliklari bos"""
    e = out
    o.bx(-W/2-e, W/2+e, Dp/2-d, Dp/2+e, 0, h, m, world=True)
    for sx in (-1, 1): o.bx(*sorted((sx*(W/2+e), sx*(W/2-d))), -Dp/2-e, Dp/2-d, 0, h, m, world=True)
    cuts = [-W/2+d]+[v for a, b in sorted(kapilar) for v in (a, b)]+[W/2-d]
    for a, b in zip(cuts[::2], cuts[1::2]):
        if b-a > .01: o.bx(a, b, -Dp/2-e, -Dp/2+d, 0, h, m, world=True)
def kusak(o, W, Dp, z0, z1, m, out=.04, skip=()):
    """binanin cevresinde yatay serit (kat silmesi). skip: on yuzde atlanacak x araliklari"""
    e = out; o.bx(-W/2-e, W/2+e, Dp/2-.02, Dp/2+e, z0, z1, m, world=True)
    for sx in (-1, 1): o.bx(*sorted((sx*(W/2+e), sx*(W/2-.02))), -Dp/2+.02, Dp/2-.02, z0, z1, m, world=True)
    cuts = [-W/2-e]+[v for a, b in sorted(skip) for v in (a, b)]+[W/2+e]
    for a, b in zip(cuts[::2], cuts[1::2]):
        if b-a > .01: o.bx(a, b, -Dp/2-e, -Dp/2+.02, z0, z1, m, world=True)
def pencereli(o, W, Dp, t, z0, z1, m, kapi, pens, fn, rec=.12):
    """dort duvar, kapi ve pencere bosluklariyla. pens: [(u, w, h, z, yon)] u duvar boyunca (f/b: x, l/r: y). fn(o, w, h, z): -Y'ye bakan pencere cizer"""
    holes = {k: list(v) for k, v in kapi.items()}
    for u, w, h, z, yon in pens: holes.setdefault(yon, []).append((u-w/2-.02, u+w/2+.02, z, z+h))
    box4(o, W, Dp, t, z0, z1, m, holes)
    for u, w, h, z, yon in pens:
        x, y = {'f': (u, -Dp/2+rec), 'b': (u, Dp/2-rec), 'l': (-W/2+rec, u), 'r': (W/2-rec, u)}[yon]
        with yuzde(o, x, y, yon): fn(o, w, h, z)
def koseler(o, W, Dp, z0, z1, m, **k):
    for sx in (-1, 1):
        for sy in (-1, 1): quoins(o, sx*W/2, sy*Dp/2, sx, sy, z0, z1, m, **k)
def gable2(o, W, Dp, Zr, oves, ovg, pitch, t, m, ridge='cyl', rm=None, rr=.18):
    """besik cati, iki yamacin sacak tasmasi farkli olabilir: oves=(on, arka). Zr: mahyada cati ust yuzu. mahya x boyunca"""
    tn = math.tan(pitch)
    for sg, ove in ((-1, oves[0]), (1, oves[1])):
        half = Dp/2+ove; L = half/math.cos(pitch)+.06; n = Vector((0, sg*math.sin(pitch), math.cos(pitch))); mid = Vector((0, sg*half/2, Zr-half*tn/2))-n*t/2
        o.box(mid.x, mid.y, mid.z, W+2*ovg, L, t, m, rot=(-sg*pitch, 0, 0) if sg < 0 else (pitch, 0, PI), long=0)
    if ridge == 'cyl': o.cyl((-W/2-ovg-.05, 0, Zr-.02), (W/2+ovg+.05, 0, Zr-.02), rr, rm or m, seg=7)
    elif ridge == 'box': o.bx(-W/2-ovg-.04, W/2+ovg+.04, -.1, .1, Zr-.06, Zr+.1, rm or m)
def logwall(o, W, Dp, z0, z1, t, m, holes=None, ends=None, r=.15):
    """kutuk duvarlar ve koselerde tasan kutuk uclari"""
    box4(o, W, Dp, t, z0, z1, m, holes); n = max(2, round((z1-z0)/(2*r*.95)))
    logcorners(o, W, Dp, z0, z1, n, r, ends or M['WOOD'], out=.3)
