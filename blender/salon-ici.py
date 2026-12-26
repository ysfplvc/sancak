# SANCAK - KRAL SALONU (Salon_Ici)
# Calistirma: blender -b --factory-startup -P blender/salon-ici.py -- <gecici klasor> [all | 1 2 3 ...] [manken]
# Uretir: assets/Salon_Ici.glb, blender/Salon_Ici.blend, istenirse onizleme resimleri (gecici klasore).
# Olculer metre, rapor/salon-olculeri.html ile ayni. Blender'da Z yukari, kapi -Y yonunde (oyunda +z), taht +Y ucunda.
# Oda: x -6..6, y -10..10, tavan 6. Ic hisar modelinin (Castle_Keep_Grand) ilk katina sigar, kapi genisligi (2.7) distakiyle ayni.
# Doku, malzeme ve parca kurucu alet kutusu han-ici.py'nin basindan alinir (YAPI bolumune kadar olan kisim).
import os
HERE = os.path.dirname(os.path.abspath(__file__))
_s = open(os.path.join(HERE, 'han-ici.py'), encoding='utf8').read(); _i = _s.index('# ================= YAPI: ZEMIN')
_s = _s[:_i].replace('tex_wall()', 'tex_wall(64)').replace('tex_floor()', 'tex_floor(64)').replace('tex_rug()', 'tex_rug(64)').replace('tex_straw()', 'tex_straw(64)').replace('quality=82', 'quality=78') # hanin kullanilmayan dokulari kucuk uretilsin (hiz)
exec(compile(_s, os.path.join(HERE, 'han-ici.py'), 'exec'))
X0, X1, Y0, Y1, H = -6., 6., -10., 10., 6.
MAIN = 'Salon_Ici'; O.__init__.__defaults__ = ((0, 0, 0), 0., MAIN)
E, W_, N_, S_ = -math.pi/2, math.pi/2, 0, math.pi # duvara dayali esyada yerel +y duvarin disina, -y odaya bakar

# ================= YENI DOKULAR =================
def blocks(S, rows, lo, hi, off=0.):
    """duz sirali kesme tas: kenara uzaklik (piksel) + tas numarasi"""
    yy, xx = np.mgrid[0:S, 0:S].astype(float); wx = (fbm(8, S, 4)-.5)*9*S/1024; wy = (fbm(8, S, 4)-.5)*9*S/1024
    yy2 = (yy+wy) % S; ch = S/rows; r = np.minimum((yy2//ch).astype(int), rows-1); ey = np.minimum(yy2 % ch, ch-yy2 % ch); d = np.zeros((S, S)); idx = np.zeros((S, S), int); n = 0
    for k in range(rows):
        w = [];
        while sum(w) < 1: w.append(R(lo, hi))
        w = np.array(w)/sum(w); c = (np.cumsum(w)-w[0]+R(0, 1)+off*k) % 1; c = np.sort(c)*S; m = r == k; x = (xx[m]+wx[m]) % S
        j = np.searchsorted(c, x) % len(c); a = (x-c[j-1]) % S; b = (c[j]-x) % S; d[m] = np.minimum(np.minimum(a, b), ey[m]); idx[m] = n+j; n += len(c)
    return d, idx, n
def tex_ashlar(S=1024):
    e, idx, n = blocks(S, 6, .2, .36); px = S/1024; j = ss(e, 2*px, 8*px); dome = ss(e, 3*px, 30*px); tone = rng.uniform(.8, 1.15, n)[idx]; hue = rng.uniform(-1, 1, n)[idx]
    a = fbm(8, S, 6); b = fbm(44, S, 3); g = grit(S); cr = crack(S); base = np.stack([.41+.03*hue, .355+.012*hue, .28-.018*hue], -1)
    col = base*tone[..., None]*(.62+.76*a[..., None])*(.74+.26*dome[..., None])*(.84+.32*b[..., None]); col = lerp(np.array([.17, .145, .11])*(.6+.8*b[..., None]), col, j)
    col = col*(.76+.48*g[..., None])*(1-.35*(cr*j)[..., None]); return np.clip(col*1.1, 0, 1), dome*.45*j+.16*a+.1*b+.08*tone*j+.06*g-.05*cr
def tex_slab(S=1024):
    n = 4; c = S//n; yy, xx = np.mgrid[0:S, 0:S]; ck = ((xx//c+yy//c) % 2).astype(float); ex = np.minimum(xx % c, c-xx % c); ey = np.minimum(yy % c, c-yy % c); e = np.minimum(ex, ey).astype(float)
    idx = (yy//c)*n+xx//c; j = ss(e, 1, 6); dome = ss(e, 1, 16); tone = rng.uniform(.86, 1.12, n*n)[idx]; a = fbm(6, S, 6); b = fbm(40, S, 3); g = grit(S); cr = crack(S); vein = 1-ss(np.abs(fbm(4, S, 6)-.5), 0, .02)
    col = lerp(np.ones((S, S, 3))*np.array([.37, .315, .245]), np.array([.17, .135, .115]), ck)*tone[..., None]*(.6+.8*a[..., None])*(.86+.28*b[..., None]); col = col*(1+.22*vein[..., None])
    col = lerp(np.array([.08, .066, .05]), col, j)*(.84+.32*g[..., None])*(1-.4*(cr*j)[..., None]); return np.clip(col*1.1, 0, 1), dome*.3+.07*a+.04*b+.03*g-.06*cr
def kumas(img, S): w = np.sin(np.arange(S)*math.pi/2); return np.clip(img*((.84+.16*w[:, None]*w[None, :])*(.62+.7*fbm(5, S, 5)))[..., None], 0, 1)
RED, NAVY, GLD, CREAM = np.array([.33, .035, .03]), np.array([.045, .055, .13]), np.array([.55, .36, .12]), np.array([.55, .46, .32])
def tex_runner(S=512):
    """yol halisi: u enine, v boyuna; 1.8 x 1.8 m'de bir tekrarlar"""
    y, x = np.mgrid[0:S, 0:S]/S; X = (x-.5)*1.8; Y = (y-.5)*1.8; img = np.ones((S, S, 3))*RED; b = .9-np.abs(X)
    def put(m, c): img[m] = c
    d = np.abs(X)/.46+np.abs(Y)/.62; put(d < 1, GLD); put(d < .93, NAVY); put(d < .74, GLD); put(d < .69, RED*.75); q = np.hypot(X, Y); an = np.arctan2(Y, X); put(q < .2*(1+.28*np.cos(8*an)), GLD); put(q < .13*(1+.28*np.cos(8*an)), CREAM); put(q < .05, RED)
    for sy in (-1, 1): d2 = np.abs(X)/.2+np.abs(Y-sy*.9)/.26; put(d2 < 1, GLD); put(d2 < .8, NAVY); put(d2 < .4, CREAM)
    put(b < .24, GLD); put(b < .225, NAVY); z = np.abs((Y*10/1.8) % 1-.5)*2; put((b < .2) & (b > .06) & (np.abs((b-.13)/.07) < 1-z), GLD); put((b < .16) & (b > .1) & (np.abs((b-.13)/.03) < 1-z), RED); put(b < .035, GLD); put(b < .02, RED*.5)
    return kumas(img, S)
def tex_tapestry(S=512):
    """duvar halisi: hayat agaci, iki kus, cicekli kenar"""
    y, x = np.mgrid[0:S, 0:S]/S; X = (x-.5)*2; Y = y*2-1; img = np.ones((S, S, 3))*np.array([.05, .10, .085]); G1, G2 = np.array([.16, .25, .09]), np.array([.27, .33, .11]); BR = np.array([.24, .13, .06])
    def put(m, c): img[m] = c
    put(Y < -.52+.05*np.sin(X*7), np.array([.12, .17, .06]))
    put((np.abs(X-.03*np.sin(Y*6)) < .045+.05*np.clip(-.3-Y, 0, 1)*2) & (Y > -.62) & (Y < .35), BR)
    for s in (-1, 1):
        for a, l in ((.0, .42), (.22, .34), (-.2, .3)): t = np.clip(s*X/l, 0, 1); put((np.abs(Y-(a+.32*t*t+.05)) < .018) & (s*X > 0) & (s*X < l), BR)
    for i in range(46): a = i*2.399; r = .56*math.sqrt((i+.5)/46); cx, cy = r*math.cos(a)*1.05, .26+r*math.sin(a)*.78; q = np.hypot(X-cx, Y-cy); put(q < .085, G1 if i % 2 else G2); put(q < .03, [GLD, RED*1.5, CREAM][i % 3])
    for s in (-1, 1): # kuslar
        u, v = (s*X-.52), Y+.36; put((u/.17)**2+((v+.25*u)/.085)**2 < 1, CREAM); put(np.hypot(u+.17, v-.1) < .05, CREAM); put((np.abs(v-.1) < .014) & (u+.17 < -.04) & (u+.17 > -.1), GLD); put((np.abs(v+.12+.45*(u-.2)) < .045) & (u > .1) & (u < .34), GLD); put((np.abs(u) < .012) & (v < -.05) & (v > -.18), GLD); put((u/.1)**2+((v+.2*u)/.045)**2 < 1, NAVY*2)
    b = 1-np.maximum(np.abs(X), np.abs(Y)); put(b < .17, GLD); put(b < .155, RED); w = np.where(np.abs(X) > np.abs(Y), Y, X); q = np.hypot(((w*6.5) % 1-.5)/6.5, b-.085); put((b < .155) & (q < .045), GLD); put((b < .155) & (q < .02), CREAM); put(b < .02, GLD)
    return kumas(img, S)
c, h = tex_ashlar(); i1, n1 = save('salon_kesme_tas', c), save('salon_kesme_tas_n', normal(h, 4.5), True)
c, h = tex_slab(); i2, n2 = save('salon_zemin', c), save('salon_zemin_n', normal(h, 3.5), True)
WALL = mat('Mat_Stone_Ashlar', i1, nrm=n1, scale=3.0); TRIM = mat('Mat_Stone_Carved', i1, (1., .95, .86), scale=6.5); SOOT = mat('Mat_Stone_Soot_Salon', i1, (.22, .19, .17), scale=3.0); FLOOR = mat('Mat_Stone_Slab', i2, nrm=n2, rough=.6, scale=3.2)
RUNNER = mat('Mat_Fabric_Runner', save('salon_yol_halisi', tex_runner()), rough=1.); TAP = mat('Mat_Fabric_Tapestry', save('salon_duvar_halisi', tex_tapestry()), rough=1.)
next(n for n in STEW.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Roughness'].default_value = .7
GOLD = mat('Mat_Gold_Trim', col=(.66, .42, .12), rough=.38, metal=.35); COPPER = GOLD; FAT = BONE; SACK = DARK # malzeme sayisi az kalsin

# Hafifletme: minik yuvarlak parcalar az kenarla dondurulur (telefon icin)
_lathe = O.lathe
def lathe_(s, x, y, z, prof, m, seg=10, rot=None, smooth=True, sq=(1, 1), jit=0.):
    r = max(p[0] for p in prof); return _lathe(s, x, y, z, prof, m, min(seg, 4 if r < .015 else 5 if r < .035 else 8 if r < .07 else 10 if r < .13 else 12 if r < .45 else seg), rot, smooth, sq, jit)
O.lathe = lathe_
def cyl_(s, p0, p1, r0, m, r1=None, seg=8, smooth=True): # uclari acik ince cubuk; kalinlarda uclar kapali
    p0, p1 = Vector(p0), Vector(p1); d = p1-p0; r1 = r0 if r1 is None else r1; q = [(r0, 0), (r1, d.length)]; q = q if r0 < .03 else [(0, 0), *q, (0, d.length)]
    return s.lathe(*p0, q, m, seg, d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), smooth)
O.cyl = cyl_
_done = O.done
def done_(s): # yiyecekler az kenarla da yuvarlak gorunsun
    ob = _done(s)
    if s.name.startswith(('Ziyafet', 'Masa_Gunluk', 'Bufe')): ob.data.set_sharp_from_angle(angle=math.radians(66))
    return ob
O.done = done_
def kucuk_alev(o, x, y, z, r, h): _lathe(o, x, y, z, [(0, 0), (r, h*.3), (0, h)], FLAMEI, 4)
def candle(o, x, y, z, h=.13): _lathe(o, x, y, z, [(.055, 0), (.06, .016), (0, .012)], IRON, 7); _lathe(o, x, y, z, [(.02, .01), (.018, h), (0, h)], WAX, 5); kucuk_alev(o, x, y, z+h, .015, .065)
def plate(o, x, y, z, m=None, s=1., rot=None): _lathe(o, x, y, z, [(.07*s, 0), (.115*s, .018), (.068*s, .008), (0, .008)], m or PEWTER, 10, rot)
def bowl(o, x, y, z): _lathe(o, x, y, z, [(.04, 0), (.085, .055), (.07, .044)], WOOD, 9); _lathe(o, x, y, z+.044, [(.07, 0), (0, .003)], STEW, 9)

def face(o, p, m, d, uv=None):
    """yuzu d yonune bakar"""
    a, b, c = Vector(p[0]), Vector(p[1]), Vector(p[2]); n = (b-a).cross(c-a); f = tuple(range(len(p)))
    if n.dot(Vector(d)) < 0: f = f[::-1]
    return o.poly(p, [f], m, uvs=[[uv[i] for i in f]] if uv else None)
def arc(a, h, n): # sivri kemer: (x, z) sagdan sola; a yari en, h yukseklik
    r = (a*a+h*h)/(2*a); t1 = math.atan2(h, r-a); R_ = [(a-r+r*math.cos(t1*i/n), r*math.sin(t1*i/n)) for i in range(n+1)]; return R_+[(-x, z) for x, z in R_[-2::-1]]
def opening(o, a, z0, zs, za, dep, n=6, rib=.2, bv=.012):
    """duvardaki sivri kemerli acikligin susu: kemer ustu dolgu, ic yuzler, soveler. yerel: y 0 duvar yuzu, +y disari"""
    P = [(x, zs+z) for x, z in arc(a, za-zs, n)]
    for (x, z), (u, w) in zip(P, P[1:]):
        face(o, [(x, 0, z), (u, 0, w), (u, 0, za+.001), (x, 0, za+.001)], WALL, (0, -1, 0)); face(o, [(x, 0, z), (u, 0, w), (u, dep, w), (x, dep, z)], TRIM, (-(x+u)/2, 0, zs-(z+w)/2))
        L = math.hypot(u-x, w-z); nx, nz = (w-z)/L, -(u-x)/L; q = 1 if nx*(x+u)/2+nz*((z+w)/2-zs) > 0 else -1
        o.box((x+u)/2+q*nx*rib/2, -.03, (z+w)/2+q*nz*rib/2, L+.03, .16, rib, TRIM, rot=(0, -math.atan2(w-z, u-x), 0), bev=bv, long=0)
    k = max(2, round((zs-z0)/.42)); hh = (zs-z0)/k
    for s in (-1, 1):
        for i in range(k): w = rib if i % 2 else rib*1.5; o.box(s*(a+w/2), -.03, z0+hh*(i+.5), w, .16, hh-.01, TRIM, bev=bv, long=0)

# ================= YAPI: ZEMIN, DUVAR, TAVAN =================
TH = .45; BY = (-6., -2., 2., 6.); PD, PW2 = .35, .8 # payanda cikintisi ve eni
KA, KS, KH = 1.35, 1.9, 3.7; PA, PZ0, PS, PZ1 = .5, 3.0, 3.95, 4.8 # kapi ve pencere: yari en, (alt), kemer basi, tepe
SY, SA, SS, SH_ = 4.2, .55, 1.55, 2.2 # yan kapi (sol duvar)
o = O('Zemin'); face(o, [(X0-.5, Y0-.5, 0), (X1+.5, Y0-.5, 0), (X1+.5, Y1, 0), (X0-.5, Y1, 0)], FLOOR, (0, 0, 1)); o.done()
def wall(name, a, b, opens):
    o = O(name); a, b = Vector(a), Vector(b); d = (b-a).normalized(); out = Vector((d.y, -d.x)); Ln = (b-a).length; inn = (-out.x, -out.y, 0)
    P = lambda t, z, k=0.: (*(a+d*t+out*k), z)
    us = sorted({0, Ln, *[q for w in opens for q in w[:2]]}); zs = sorted({0, H, *[q for w in opens for q in w[2:]]})
    for u0, u1 in zip(us, us[1:]):
        for z0, z1 in zip(zs, zs[1:]):
            if not any(w[0] <= u0 and u1 <= w[1] and w[2] <= z0 and z1 <= w[3] for w in opens): face(o, [P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], WALL, inn)
    for u0, u1, z0, z1 in opens: # yan ve alt girinti yuzleri (ust yuz kemerde)
        face(o, [P(u0, z0), P(u0, z1), P(u0, z1, TH), P(u0, z0, TH)], WALL, d.to_3d()); face(o, [P(u1, z0), P(u1, z1), P(u1, z1, TH), P(u1, z0, TH)], WALL, -d.to_3d())
        if z0 > 0: face(o, [P(u0, z0), P(u1, z0), P(u1, z0, TH), P(u0, z0, TH)], TRIM, (0, 0, 1))
    o.done()
op = lambda t, a, z0, z1: (t-a, t+a, z0, z1)
WL, WR = (-4., 0., 4.), (-4., 0.) # pencereler: sol, sag
wall('Duvar_Guney', (X0, Y0), (X1, Y0), [op(6, KA, 0, KH)]); wall('Duvar_Kuzey', (X1, Y1), (X0, Y1), [])
wall('Duvar_Dogu', (X1, Y0), (X1, Y1), [op(y-Y0, PA, PZ0, PZ1) for y in WR]); wall('Duvar_Bati', (X0, Y1), (X0, Y0), [op(Y1-y, PA, PZ0, PZ1) for y in WL]+[op(Y1-SY, SA, 0, SH_)])
o = O('Supurgelik') # duvar dibi ve kemer hizasi silmesi
def band(x0, y0, x1, y1, z, h, t, bv=.02): o.box((x0+x1)/2, (y0+y1)/2, z+h/2, max(abs(x1-x0), t), max(abs(y1-y0), t), h, TRIM, bev=bv)
for s in (-1, 1):
    x = s*(X1-.04); cut = [Y0, SY-SA-.3, SY+SA+.3, Y1] if s < 0 else [Y0, 2.9, 5.5, Y1]
    for a, b in ((cut[0], cut[1]), (cut[2], cut[3])): band(x, a, x, b, 0, .32, .1)
    band(s*(KA+.32), Y0+.04, s*X1, Y0+.04, 0, .32, .1); band(s*3.85, Y1-.04, s*X1, Y1-.04, 0, .32, .1)
o.done()
for i, (x, y, rz) in enumerate([(X0, y, W_) for y in WL]+[(X1, y, E) for y in WR]):
    o = O(f'Pencere_{i+1}', (x, y, 0), rz); opening(o, PA, PZ0, PS, PZ1, TH, 5, .17, 0); P = [(x, PS+z) for x, z in arc(PA, PZ1-PS, 5)]
    for (u, a), (v, b) in zip(P, P[1:]): face(o, [(u, TH-.06, PZ0), (v, TH-.06, PZ0), (v, TH-.06, b), (u, TH-.06, a)], NIGHT, (0, -1, 0))
    o.box(0, TH-.09, (PZ0+PZ1)/2, .06, .06, PZ1-PZ0, TRIM); o.box(0, -.05, PZ0-.06, 1.5, .24, .12, TRIM, bev=.02)
    for z in (3.45, 3.95): o.box(0, TH-.08, z, 2*PA, .03, .03, IRON)
    for u in (-.25, .25): o.box(u, TH-.08, 3.75, .02, .03, 1.5, IRON)
    o.done()
def leaf(o, a, zs, za, y, n=7): # kemerli kapi kanatlari
    A = arc(a, za-zs, 10); top = lambda x: zs+np.interp(x, [q[0] for q in A[::-1]], [q[1] for q in A[::-1]])
    for k in range(n): x0, x1 = -a+2*a*k/n, -a+2*a*(k+1)/n; g = .006; face(o, [(x0+g, y, .02), (x1-g, y, .02), (x1-g, y, top(x1)), ((x0+x1)/2, y, top((x0+x1)/2)), (x0+g, y, top(x0))], WOOD, (0, -1, 0)); face(o, [(x0+g, y, .02), (x0+g, y, top(x0)), (x0-g, y+.03, top(x0)), (x0-g, y+.03, .02)], DARK, (-1, 0, 0)) if k else None
    return top
o = O('Kapi', (0, Y0, 0), S_); opening(o, KA, 0, KS, KH, TH, 8, .28); top = leaf(o, KA, KS, KH, .3, 10)
for s in (-1, 1):
    for z in (.55, 1.65, 2.6):
        w = KA-.1 if z < 2 else .86; o.box(s*w/2+s*.03, .28, z, w-.06, .025, .1, IRON)
        for k in range(4): o.lathe(s*(.12+k*(w-.2)/3.), .268, z, [(0, 0), (.026, 0), (.016, .016), (0, .02)], IRON, 6, T(rx=math.pi/2))
    o.ring(s*.16, .25, 1.15, .09, .014, GOLD, 12, 5, T(rx=math.pi/2)); o.box(s*.16, .275, 1.24, .07, .02, .09, IRON)
o.box(0, .26, KH/2-.05, .1, .05, KH-.35, DARK, bev=.01); o.box(0, .02, .02, 2.68, .5, .05, TRIM, bev=.01); o.done()
o = O('Kapi_Yan', (X0, SY, 0), W_); opening(o, SA, 0, SS, SH_, TH, 5, .18, 0); leaf(o, SA, SS, SH_, .22, 5)
for z in (.4, 1.4): o.box(0, .2, z, 1.0, .025, .08, IRON)
o.ring(.36, .17, 1.05, .06, .011, IRON, 10, 5, T(rx=math.pi/2)); o.done()

o = O('Payandalar') # tas payandalar: kaide, govde, baslik
for s in (-1, 1):
    for y in BY:
        cx = lambda d: s*(X1-d/2)
        o.box(cx(PD+.09), y, .25, PD+.09, PW2+.16, .5, TRIM, bev=.03, world=True); o.box(cx(PD+.04), y, .56, PD+.04, PW2+.08, .12, TRIM, bev=.03)
        o.box(cx(PD-.02), y, 2.4, PD-.02, PW2-.06, 3.6, WALL, bev=.045, world=True)
        for k, (d, z, h) in enumerate(((.38, 4.23, .1), (.46, 4.34, .14), (.56, 4.5, .18))): o.box(cx(d), y, z, d, PW2-.06+k*.1, h, TRIM, bev=.025)
o.done()
o = O('Tavan'); face(o, [(X0, Y0, H), (X1, Y0, H), (X1, Y1, H), (X0, Y1, H)], PLANK, (0, 0, -1), [(X0/1.7, Y0/1.7), (X1/1.7, Y0/1.7), (X1/1.7, Y1/1.7), (X0/1.7, Y1/1.7)]); o.done()
o = O('Kirisler')
for y in BY:
    o.box(0, y, 5.5, 12, .34, .4, WOOD, bev=.035, jit=.01)
    for s in (-1, 1):
        o.box(s*5.76, y, 4.95, .34, .32, .72, WOOD, bev=.03); Q = [(5.62-1.75*(1-math.cos(t)), 4.62+.7*math.sin(t)) for t in np.linspace(0, math.pi/2, 6)] # kavisli payanda
        for (a, z), (b, w) in zip(Q, Q[1:]): L = math.hypot(b-a, w-z); o.box(s*(a+b)/2, y, (z+w)/2+.02, L+.06, .2, .24, DARK, rot=(0, -s*math.atan2(w-z, b-a) if s > 0 else math.atan2(w-z, b-a), 0), long=0)
    for x in (-3, 0, 3): o.lathe(x, y, 5.3, [(0, -.07), (.09, -.045), (.13, 0)], GOLD, 10)
for x in (-4.8, -2.4, 0, 2.4, 4.8): o.box(x, 0, 5.82, .22, 20, .24, WOOD, bev=.02)
for k in range(21):
    y = -9.5+k*.95
    if min(abs(y-b) for b in BY) > .3: o.box(0, y, 5.93, 12, .12, .13, DARK)
for s in (-1, 1): o.box(s*5.93, 0, 5.62, .16, 20, .24, WOOD, bev=.02)
for y in (Y0+.07, Y1-.07): o.box(0, y, 5.62, 12, .16, .24, WOOD, bev=.02)
o.done()

# ================= KURSU, TAHT, KOLTUKLAR =================
DZ_ = .36; o = O('Kursu')
for y, z in ((6.4, 0), (6.8, .18)):
    for k in range(8): o.box(-3.325+k*.95, y+.22, z+.09, .944, .44, .18, TRIM, bev=.018)
for s in (-1, 1):
    for z, y0 in ((0, 6.84), (.18, 7.24)): o.box(s*3.7, (y0+Y1)/2, z+.09, .2, Y1-y0, .18, TRIM, bev=.014)
face(o, [(-3.62, 7.2, DZ_-.004), (3.62, 7.2, DZ_-.004), (3.62, Y1, DZ_-.004), (-3.62, Y1, DZ_-.004)], FLOOR, (0, 0, 1)); o.done()
def knob(o, x, y, z, r, m=None): o.lathe(x, y, z, [(0, 0), (r*.6, .1*r), (r*.45, .35*r), (r*.8, .7*r), (r, 1.3*r), (r*.75, 1.95*r), (0, 2.3*r)], m or GOLD, 9)
def cushion(o, x, y, z, sx, sy, h, m, rot=(0, 0, 0)): o.box(x, y, z+h/2, sx, sy, h, m, bev=h*.38, rot=rot)
o = O('Taht', (0, 8.72, DZ_)) # yuzu -y
o.box(0, -.06, .05, 1.3, 1.02, .1, DARK, bev=.02); o.box(0, -.06, .115, 1.24, .96, .04, GOLD)
for s in (-1, 1):
    o.box(s*.48, -.4, .37, .13, .13, .5, WOOD, bev=.015); o.box(s*.48, .34, 1.12, .13, .13, 2.0, WOOD, bev=.015); knob(o, s*.48, .34, 2.12, .085) # on ayak, arka direk
    o.box(s*.48, -.02, .27, .07, .7, .28, WOOD); o.box(s*.485, -.02, .27, .085, .5, .16, GOLD, bev=.008); o.box(s*.485, -.02, .27, .095, .42, .09, DARK) # yan pano
    o.box(s*.48, -.4, .72, .1, .1, .26, DARK, bev=.012); o.box(s*.48, -.05, .87, .15, .82, .08, WOOD, bev=.02); o.lathe(s*.48, -.47, .87, [(.0, -.06), (.085, -.05), (.1, 0), (.085, .05), (0, .06)], GOLD, 10, T(rx=math.pi/2)); cushion(o, s*.48, .02, .905, .12, .5, .04, ACC)
    for z in (.62, 1.5): o.box(s*.48, .34, z, .15, .15, .035, GOLD)
o.box(0, -.4, .3, .84, .07, .2, WOOD); o.box(0, -.44, .3, .7, .02, .11, GOLD, bev=.008); o.box(0, -.05, .43, .9, .78, .06, DARK, bev=.01); cushion(o, 0, -.06, .455, .8, .7, .09, ACC)
B_ = [(x, 1.98+z) for x, z in arc(.42, .52, 5)] # sirtlik: sivri tepeli
def panel(y, k, z0, m, d=(0, -1, 0)):
    p = [(x*k, y, 1.98+(z-1.98)*k) for x, z in B_]; face(o, [(-.42*k, y, z0), (.42*k, y, z0)]+p, m, d); return p
panel(.3, 1, .46, WOOD); panel(.4, 1, .1, WOOD, (0, 1, 0)); panel(.285, .84, .56, GOLD); panel(.27, .77, .6, ACC)
for (x, z), (u, w) in zip(B_, B_[1:]): L = math.hypot(u-x, w-z); o.box((x+u)/2, .34, (z+w)/2+.03, L+.05, .17, .08, GOLD, rot=(0, -math.atan2(w-z, u-x), 0), long=0)
knob(o, 0, .34, 2.52, .075); o.lathe(0, .262, 1.93, [(0, 0), (.13, 0), (.13, .018), (.1, .03), (0, .03)], GOLD, 14, T(rx=math.pi/2)); o.lathe(0, .235, 1.93, [(0, 0), (.06, 0), (.045, .03), (0, .045)], APPLE, 10, T(rx=math.pi/2))
for z in (.8, 1.15, 1.5):
    for x in ((-.18, .18) if z != 1.15 else (0, -.27, .27)): o.lathe(x, .268, z, [(0, 0), (.018, 0), (.01, .012), (0, .015)], GOLD, 6, T(rx=math.pi/2))
o.done()
for i, s in enumerate((-1, 1)):
    o = O(f'Koltuk_{i+1}', (s*1.8, 8.75, DZ_), -s*.12)
    for q in (-1, 1): o.box(q*.27, -.24, .33, .08, .08, .66, WOOD, bev=.01); o.box(q*.27, .24, .62, .08, .08, 1.24, WOOD, bev=.01); knob(o, q*.27, .24, 1.24, .045); o.box(q*.27, 0, .68, .09, .58, .055, DARK, bev=.012); o.box(q*.27, 0, .2, .05, .42, .06, DARK)
    o.box(0, 0, .4, .58, .54, .07, DARK, bev=.01); cushion(o, 0, -.02, .43, .5, .48, .06, ACC); o.box(0, .24, .9, .46, .05, .6, WOOD); o.box(0, .21, .9, .4, .02, .5, GOLD); o.box(0, .2, .9, .35, .02, .44, ACC); o.box(0, .24, 1.22, .54, .07, .07, GOLD, bev=.012); o.box(0, -.24, .2, .5, .05, .06, DARK); o.done()

# ================= MASALAR VE SIRALAR =================
MX, MY, ML, SP = 3.2, -1., 6.4, 1.2; TZ = .782
def lying(name, s): # masa, ustundeki dar ortu
    o = O(name, (s*MX, MY, 0), math.pi/2)
    for k in range(4): o.box(R(-.015, .015), -.336+k*.224, .745, ML+R(-.03, .03), .218, .07, TABLE, bev=.01, jit=.003)
    for q in (-1, 1): o.box(q*(ML/2-.04), 0, .74, .07, .92, .06, DARK, bev=.01)
    for q in (-2.75, -.92, .92, 2.75):
        o.box(q, 0, .67, .12, .8, .08, DARK); o.box(q, 0, .05, .14, .8, .1, DARK, bev=.015)
        for r in (-1, 1): o.box(q, r*.17, .37, .1, .1, .66, WOOD, rot=(r*.34, 0, 0))
    o.box(0, 0, .3, 5.6, .07, .12, WOOD); w = .19 # orta ortu (sancak rengi, altin kenarli)
    for m, a, dz in ((GOLD, w, 0), (ACC, w-.022, .0025)):
        face(o, [(-ML/2-.03, -a, TZ+dz), (ML/2+.03, -a, TZ+dz), (ML/2+.03, a, TZ+dz), (-ML/2-.03, a, TZ+dz)], m, (0, 0, 1))
        for q in (-1, 1): x = q*(ML/2+.032+dz); face(o, [(x, -a, TZ+dz), (x, a, TZ+dz), (x, a, .48+dz*9), (x, 0, .38+dz*9), (x, -a, .48+dz*9)], m, (q, 0, 0))
    o.done()
def benches(n0, s):
    for j, q in enumerate((-1, 1)):
        o = O(f'Sira_{n0+j}', (s*MX+q*.8, MY, 0), math.pi/2)
        for k in (0, 1): o.box(0, -.077+k*.154, .45, ML-.1, .148, .055, TABLE, bev=.01, jit=.003)
        for x in (-2.7, -.9, .9, 2.7): o.box(x, 0, .21, .07, .27, .42, DARK, taper=(1, .8)); o.box(x, 0, .03, .1, .32, .06, DARK)
        o.box(0, 0, .22, 5.5, .04, .08, WOOD); o.done()
        for k in range(5): spot(f'Seat_M{1 if s < 0 else 2}_{j*5+k+1}', s*MX+q*.8, MY+(k-2)*SP, .475, (s*MX, MY+(k-2)*SP))
for i, s in enumerate((-1, 1)): lying(f'Masa_{i+1}', s); benches(1+i*2, s)

# ================= YOL HALISI, KURSU HALISI =================
o = O('Hali'); a, y0, y1 = .9, -8.6, 6.0; n = 16
for k in range(n): p, q = y0+(y1-y0)*k/n, y0+(y1-y0)*(k+1)/n; face(o, [(-a, p, .008), (a, p, .008), (a, q, .008), (-a, q, .008)], RUNNER, (0, 0, 1), [(0, p/1.8), (1, p/1.8), (1, q/1.8), (0, q/1.8)])
for y, s in ((y0, -1), (y1, 1)):
    for k in range(20): o.box((k/19-.5)*1.74, y+s*.04, .006, .018, .09, .005, GOLD, rot=(0, 0, R(-.2, .2)))
z = DZ_+.004; a0, a1, b0, b1 = -2.3, 2.3, 7.35, 9.35; face(o, [(a0, b0, z), (a1, b0, z), (a1, b1, z), (a0, b1, z)], RUNNER, (0, 0, 1), [(0, -1.28), (0, 1.28), (1, 1.28), (1, -1.28)]); o.done()

# ================= OCAK =================
def shield(o, x, y, z, s=1., m=None): # kalkan: altin kenar, sancak rengi yuz
    P = [(-.3, .34), (.3, .34), (.3, 0), (.24, -.2), (.13, -.35), (0, -.46), (-.13, -.35), (-.24, -.2), (-.3, 0)]
    for k, d, mm in ((1., 0, GOLD), (.86, .014, m or ACC)): face(o, [(x+a*s*k, y-d, z+b*s*k) for a, b in P], mm, (0, -1, 0))
    for (a, b), (c, d) in zip(P, P[1:]+P[:1]): face(o, [(x+a*s, y, z+b*s), (x+c*s, y, z+d*s), (x+c*s, y+.05, z+d*s), (x+a*s, y+.05, z+b*s)], GOLD, (a+c, 0, b+d))
FY = 4.2; o = O('Ocak', (X1, FY, 0), E) # yerel: x boyuna, -y odaya
def blk(x0, x1, y0, y1, z0, z1, m=TRIM, b=.025): o.box((x0+x1)/2, (y0+y1)/2, (z0+z1)/2, abs(x1-x0), y1-y0, z1-z0, m, bev=b)
blk(-1.42, 1.42, -.95, 0, 0, .1, TRIM, .03)
for s in (-1, 1):
    for k in range(4): e = 1.3 if k % 2 else 1.26; blk(s*.8, s*e, -.74, 0, .1+k*.31+.002, .1+(k+1)*.31-.002, TRIM, .009)
    blk(s*.76, s*.8, -.7, 0, .1, 1.35, SOOT, 0); o.box(s*1.03, -.77, .74, .26, .1, 1.14, TRIM, bev=.03); o.box(s*1.03, -.8, 1.4, .4, .2, .16, TRIM, bev=.03) # yarim sutun ve basligi
face(o, [(-.8, -.04, .1), (.8, -.04, .1), (.8, -.04, 1.4), (-.8, -.04, 1.4)], SOOT, (0, -1, 0)); face(o, [(-.8, -.7, 1.36), (.8, -.7, 1.36), (.8, 0, 1.36), (-.8, 0, 1.36)], SOOT, (0, 0, -1)); face(o, [(-.8, -.74, .104), (.8, -.74, .104), (.8, 0, .104), (-.8, 0, .104)], SOOT, (0, 0, 1))
for k in range(5): x = -1.04+k*.52; o.box(x, -.38, 1.53, .512, .78, .34, TRIM, bev=.02)
o.box(0, -.4, 1.75, 2.86, .9, .1, TRIM, bev=.03); o.box(0, -.4, 1.83, 2.7, .82, .07, DARK, bev=.015)
b0, b1, zb, zt = 1.22, .66, 1.86, H; B, C = [(-b0, -.72, zb), (b0, -.72, zb), (b0, 0, zb), (-b0, 0, zb)], [(-b1, -.42, zt), (b1, -.42, zt), (b1, 0, zt), (-b1, 0, zt)]
face(o, [B[0], B[1], C[1], C[0]], WALL, (0, -1, 0)); face(o, [B[1], B[2], C[2], C[1]], WALL, (1, 0, 0)); face(o, [B[3], B[0], C[0], C[3]], WALL, (-1, 0, 0))
o.T = T(0, -.69, 2.85, rx=-.072); shield(o, 0, 0, 0, 1.25); o.T = I4
for s in (-1, 1): # odunluk ayaklari
    o.cyl((s*.5, -.62, .1), (s*.5, -.62, .5), .022, IRON, seg=6); o.lathe(s*.5, -.62, .5, [(0, 0), (.035, .02), (.035, .05), (0, .075)], GOLD, 8); o.cyl((s*.5, -.62, .2), (s*.5, -.1, .2), .02, IRON, seg=6)
for k, (y, z, r) in enumerate(((-.45, .29, .085), (-.24, .29, .08), (-.35, .44, .075), (-.5, .42, .05))): o.cyl((-.66+R(0, .1), y, z), (.62+R(0, .1), y+R(-.05, .05), z+R(-.02, .03)), r, DARK if k % 2 else SOOT, seg=8)
for k in range(16): a, q = R(-.62, .62), R(-.6, -.12); o.box(a, q, .13, R(.05, .1), R(.05, .1), .05, EMBER, rot=(R(0, 1), R(0, 1), R(0, 3)))
candle(o, -1.1, -.55, 1.865, .2); candle(o, -.92, -.6, 1.865, .13); candle(o, 1.1, -.55, 1.865, .2); jug(o, .82, -.58, 1.865, .95, PEWTER); jug(o, -.62, -.62, 1.865, .7, GOLD)
o.done(); o = O('Alev_Ocak', (X1, FY, 0), E)
for x, y, r, hh in ((-.42, -.36, .13, .55), (-.18, -.28, .17, .78), (.1, -.38, .16, .7), (.36, -.3, .14, .6), (-.05, -.5, .1, .42), (.55, -.4, .08, .32), (-.6, -.42, .08, .3)): flame(o, x, y, .34, r, hh)
o.done(); spot('Light_Ocak', X1-1.1, FY, .9); LIGHTS = [('Light_Ocak', (X1-1.15, FY, .8), 260, .3)]

# ================= ISIKLAR: MESALE, MANGAL, AVIZE =================
def torch(i, x, y, rz):
    zz = 2.15; o = O(f'Mesale_{i}', (x, y, zz), rz); o.box(0, -.02, 0, .13, .03, .38, IRON, bev=.006); o.tube([(0, -.02, -.1), (0, -.18, -.07), (0, -.23, .0)], .014, IRON, 5); o.ring(0, -.23, .02, .05, .01, IRON, 9, 4); o.ring(0, -.265, .19, .068, .011, GOLD, 10, 4); o.box(0, -.12, .17, .016, .24, .016, IRON)
    o.cyl((0, -.2, -.22), (0, -.275, .24), .026, WOOD, r1=.036, seg=7); o.lathe(0, -.28, .22, [(0, 0), (.05, .01), (.068, .07), (.055, .14), (0, .15)], SOOT, 8); o.done()
    o = O(f'Alev_Mesale_{i}', (x, y, zz), rz); flame(o, 0, -.285, .29, .07, .34); flame(o, .02, -.27, .3, .045, .23); o.done()
    p = T(x, y, 0, rz=rz) @ Vector((0, -.5, zz+.45)); spot(f'Light_Mesale_{i}', *p); LIGHTS.append((f'Light_Mesale_{i}', tuple(p), 60, .08))
px = X1-PD+.02
for i, a in enumerate([(-px, -6, W_), (px, -6, E), (-px, 2, W_), (px, 2, E), (-2.1, Y0, S_), (2.1, Y0, S_)]): torch(i+1, *a)
for i, s in enumerate((-1, 1)):
    o = O(f'Mangal_{i+1}', (s*4.7, 7.3, 0))
    for k in range(3): a = k*math.tau/3+.5; o.tube([(math.cos(a)*.25, math.sin(a)*.25, 0), (math.cos(a)*.1, math.sin(a)*.1, .3), (math.cos(a)*.1, math.sin(a)*.1, .55), (math.cos(a)*.2, math.sin(a)*.2, .84)], .02, IRON, 6); o.lathe(math.cos(a)*.25, math.sin(a)*.25, 0, [(0, 0), (.04, 0), (.03, .035), (0, .04)], GOLD, 7)
    o.ring(0, 0, .42, .1, .014, GOLD, 12, 5); o.lathe(0, 0, .8, [(0, 0), (.12, .01), (.22, .08), (.26, .2), (.28, .21), (.26, .23), (.22, .2), (0, .17)], IRON, 16); o.ring(0, 0, 1.0, .27, .015, GOLD, 16, 5)
    for k in range(9): a = k*2.4; q = .19*math.sqrt(k/9); o.box(math.cos(a)*q, math.sin(a)*q, 1.0, .09, .08, .06, EMBER if k % 3 else SOOT, rot=(R(0, 1), R(0, 1), R(0, 3)))
    o.done(); o = O(f'Alev_Mangal_{i+1}', (s*4.7, 7.3, 0))
    for x, y, r, hh in ((0, 0, .13, .55), (-.1, .05, .09, .36), (.1, -.04, .09, .4)): flame(o, x, y, 1.0, r, hh)
    o.done(); spot(f'Light_Mangal_{i+1}', s*4.7, 7.3, 1.6); LIGHTS.append((f'Light_Mangal_{i+1}', (s*4.6, 7.2, 1.75), 90, .15))
for i, y in enumerate((-1., 4.3)):
    z0 = 3.4; o = O(f'Avize_{i+1}', (0, y, z0)); q = .8
    o.lathe(0, 0, .06, [(q-.05, 0), (q, 0), (q, .09), (q-.05, .09), (q-.05, 0)], IRON, 24, smooth=False); o.ring(0, 0, .15, q-.005, .014, GOLD, 24, 4); o.ring(0, 0, .06, q-.005, .014, GOLD, 24, 4); o.ring(0, 0, .62, .38, .02, IRON, 16, 4)
    o.lathe(0, 0, 0, [(0, 0), (.05, .02), (.09, .09), (.05, .16), (.03, .3), (.05, .6), (.03, .7), (.02, 1.0), (0, 1.0)], GOLD, 10)
    for k in range(6): a = k*math.pi/3; o.box(math.cos(a)*.42, math.sin(a)*.42, .1, .74, .03, .035, IRON, rot=(0, 0, a))
    for k in range(12): a = k*math.pi/6+.26; candle(o, math.cos(a)*(q-.02), math.sin(a)*(q-.02), .15, .13)
    for k in range(6): a = k*math.pi/3+.5; candle(o, math.cos(a)*.38, math.sin(a)*.38, .63, .13)
    for k in range(4): a = k*math.pi/2+.2; o.cyl((math.cos(a)*(q-.03), math.sin(a)*(q-.03), .14), (math.cos(a)*.03, math.sin(a)*.03, 1.35), .009, IRON, seg=4); o.cyl((math.cos(a)*.38, math.sin(a)*.38, .62), (math.cos(a)*.03, math.sin(a)*.03, 1.0), .007, IRON, seg=4)
    o.cyl((0, 0, 1.0), (0, 0, 5.72-z0), .016, IRON, seg=6); o.lathe(0, 0, 5.62-z0, [(.1, .1), (.09, .04), (.03, 0), (0, 0)], IRON, 10); o.done(); spot(f'Light_Avize_{i+1}', 0, y, z0+.5); LIGHTS.append((f'Light_Avize_{i+1}', (0, y, z0-.1), 170, .5))

# ================= SANCAKLAR, DUVAR HALILARI, SUSLER =================
def banner(name, x, y, z, rz, w, h, off=.06, gold=.05, tac=False):
    o = O(name, (x, y, z), rz); o.cyl((-w/2-.12, -off, 0), (w/2+.12, -off, 0), .024, DARK, seg=7); [knob(o, s*(w/2+.12), -off, -.05, .045) for s in (-1, 1)]; n = 8; m = 6
    def P(u, t, d=0.): return ((u-.5)*w, -off-.012-d-.022*math.sin(u*10+t*2)*min(1, t*3), -h*t*(1 if t < .999 else 1.0+.09*(1-abs(u-.5)*2)))
    g = gold/w
    for j in range(n):
        for i in range(m):
            t0, t1 = j/n, (j+1)/n; us = [0, g]+[g+(1-2*g)*k/(m-2) for k in range(1, m-2)]+[1-g, 1]; u0, u1 = us[i], us[i+1]
            face(o, [P(u0, t1), P(u1, t1), P(u1, t0), P(u0, t0)], GOLD if i in (0, m-1) else ACC, (0, -1, 0))
    for k in range(int(w/.07)): u = (k+.5)/int(w/.07); p = P(u, 1); o.box(p[0], p[1], p[2]-.05, .028, .012, .12, GOLD)
    if tac: # altin tac: yazisiz, her kralliga uyar
        s = w*.24; cz = -h*.4; pts = [(-1, -.55), (1, -.55), (1.12, .55), (.55, -.02), (0, .8), (-.55, -.02), (-1.12, .55)]
        for tri in ((0, 1, 4), (0, 4, 5), (1, 3, 4), (0, 5, 6), (1, 2, 3)): face(o, [(pts[i][0]*s, -off-.055, cz+pts[i][1]*s) for i in tri], GOLD, (0, -1, 0))
        for a, b in (pts[2], pts[4], pts[6]): o.lathe(a*s, -off-.045, cz+b*s, [(0, 0), (.055, 0), (.04, .03), (0, .04)], GOLD, 9, T(rx=math.pi/2))
        o.box(0, -off-.055, cz-.72*s, 2.05*s, .02, .16*s, GOLD); [o.lathe(q*s*.62, -off-.06, cz-.3*s, [(0, 0), (.045, 0), (.03, .025), (0, .03)], APPLE, 8, T(rx=math.pi/2)) for q in (-1, 0, 1)]
    o.done()
banner('Sancak_Taht', 0, Y1, 5.42, N_, 2.0, 3.55, .1, .07, True)
for i, (s, y) in enumerate(((-1, -2), (1, -2), (-1, 6), (1, 6))): banner(f'Sancak_{i+1}', s*(X1-PD+.02), y, 4.1, E if s > 0 else W_, .6, 2.0, .07, .035)
def tapestry(i, x, y, rz, w=1.6, h=1.7, z=2.72):
    o = O(f'Duvar_Halisi_{i}', (x, y, z), rz); o.cyl((-w/2-.12, -.06, 0), (w/2+.12, -.06, 0), .022, DARK, seg=7); [knob(o, s*(w/2+.12), -.06, -.045, .04) for s in (-1, 1)]; n = 6
    P = lambda i, j: ((i/n-.5)*w, -.075-.014*math.sin(i*1.9+j*.7)*(j/4), -h*j/4)
    for j in range(4):
        for a in range(n): face(o, [P(a, j+1), P(a+1, j+1), P(a+1, j), P(a, j)], TAP, (0, -1, 0), [(a/n, 1-(j+1)/4), ((a+1)/n, 1-(j+1)/4), ((a+1)/n, 1-j/4), (a/n, 1-j/4)])
    o.done()
for i, a in enumerate([(X0, -4, W_), (X0, 0, W_), (X1, -4, E), (X1, 0, E), (-4.75, Y1, N_, 1.6, 1.7, 3.6), (4.75, Y1, N_, 1.6, 1.7, 3.6)]): tapestry(i+1, *a)
o = O('Kapi_Armasi', (0, Y0, 4.55), S_) # kapinin ustunde kalkan ve capraz kiliclar
for s in (-1, 1): o.T = T(0, -.05-.012*s, .02, ry=s*.95); o.box(0, 0, .16, .055, .014, 1.25, PEWTER); o.box(0, 0, -.5, .26, .035, .04, GOLD); o.cyl((0, 0, -.5), (0, 0, -.7), .017, DARK, seg=6); o.lathe(0, 0, -.76, [(0, 0), (.03, .02), (.03, .05), (0, .07)], GOLD, 7)
o.T = I4; shield(o, 0, -.12, .02, 1.05); o.done()
for i, s in enumerate((-1, 1)): # zirh askisi, yuzu odaya
    o = O(f'Zirh_{i+1}', (s*2.75, Y0+.5, 0), S_); o.lathe(0, 0, 0, [(0, 0), (.27, 0), (.27, .05), (.22, .09), (0, .09)], DARK, 14); o.cyl((0, 0, .08), (0, 0, 1.45), .03, WOOD, seg=7); o.box(0, 0, 1.36, .44, .05, .05, WOOD)
    o.lathe(0, 0, .52, [(.25, 0), (.235, .12), (.17, .38), (.165, .46)], IRON, 14, sq=(1, .72)); o.lathe(0, 0, .95, [(.15, 0), (.17, .06), (.215, .25), (.2, .42), (.09, .5), (.075, .53)], PEWTER, 14, sq=(1, .7)); o.ring(0, 0, .97, .165, .018, DARK, 14, 4)
    for q in (-1, 1): o.lathe(q*.225, 0, 1.3, [(0, .12), (.08, .1), (.1, .02), (.095, -.06), (.07, -.12)][::-1], PEWTER, 9)
    o.lathe(0, 0, 1.5, [(.1, 0), (.125, .1), (.12, .2), (.07, .29), (0, .32)], PEWTER, 12); o.box(0, -.115, 1.61, .17, .03, .022, SOOT); o.box(0, -.12, 1.56, .025, .03, .14, GOLD); o.lathe(0, 0, 1.8, [(0, 0), (.02, .01), (.012, .05), (0, .06)], GOLD, 6); o.T = T(-.2, -.3, .5, rx=-.16); shield(o, 0, 0, 0, .95); o.T = I4; o.done()

# ================= BUFE, FICILAR, GUNLUK MASA =================
def goblet(o, x, y, z, m=PEWTER): _lathe(o, x, y, z, [(.034, 0), (.009, .02), (.009, .06), (.04, .09), (.042, .14), (0, .1)], m, 8)
def platter(o, x, y, z, s, m=PEWTER, sq=(1, 1)): o.lathe(x, y, z, [(0, 0), (.13*s, 0), (.2*s, .028), (.19*s, .034), (.125*s, .012), (0, .012)], m, 16, sq=sq)
def fruit(o, x, y, z, s=1.): # ayakli meyve tasi
    o.lathe(x, y, z, [(.08*s, 0), (.025*s, .03), (.025*s, .09), (.1*s, .12), (.17*s, .19), (.16*s, .19), (.09*s, .135), (0, .13)], GOLD, 12)
    for k in range(10): a = k*2.4; q = .115*s*math.sqrt(k/9); o.lathe(x+q*math.cos(a), y+q*math.sin(a), z+.15+.05*(1-k/9), [(.015, 0), (.037, .025), (.03, .06), (0, .066)], (APPLE, APPLE, GREEN, CHEESE)[k % 4], 6)
BZ = .9; o = O('Bufe', (X0+.4, -7.8, 0), W_)
for q in (-1.16, 0, 1.16): o.box(q, 0, .44, .08, .56, .84, DARK, bev=.012)
for q in (-.58, .58): o.box(q, -.25, .5, 1.08, .04, .6, WOOD); o.box(q, -.275, .5, .86, .03, .4, DARK, bev=.012); o.box(q, -.295, .5, .7, .02, .26, WOOD, bev=.01); knob(o, q*.35, -.3, .47, .022)
o.box(0, 0, BZ-.035, 2.46, .68, .07, TABLE, bev=.014); o.box(0, 0, .1, 2.36, .58, .06, DARK); o.box(0, .24, .5, 2.3, .03, .8, WOOD)
candle(o, -1.05, .1, BZ, .2); candle(o, 1.05, .1, BZ, .2); jug(o, .78, .05, BZ, 1.05, PEWTER); jug(o, .52, .12, BZ, .9, CLAY)
for k in range(4): goblet(o, -.8+k*.13, .12 if k % 2 else -.02, BZ, GOLD if k == 1 else PEWTER)
for k in range(5): plate(o, -.12, .06, BZ+k*.012, PEWTER, 1.2)
o.done()
o = O('Ficilar', (X1-.42, -8.55, 0)); barrel(o, 0, -.42, 0, .37, 1.0); barrel(o, .02, .42, 0, .35, .95); mug(o, -.05, .4, .93, PEWTER); jug(o, .1, -.45, .98, 1.); o.done()
def mum(o, x, y, z): # uc kollu samdan
    o.lathe(x, y, z, [(0, 0), (.075, 0), (.06, .02), (.016, .04), (.014, .2), (.022, .21), (0, .22)], GOLD, 9)
    for q in (-1, 0, 1): a = (x+q*.1, y); o.tube([(x, y, z+.14), (x+q*.1, y, z+.16), (x+q*.1, y, z+.2+.03*(q == 0))], .008, GOLD, 4) if q else None; h = z+.2+.02*(q == 0); o.lathe(*a, h, [(0, 0), (.028, 0), (.03, .012), (0, .012)], GOLD, 7); _lathe(o, *a, h+.01, [(.013, 0), (.012, .1), (0, .1)], WAX, 5); kucuk_alev(o, *a, h+.11, .013, .055)
o = O('Masa_Gunluk') # her zaman masada
for s in (-1, 1):
    for y in (-3, 1): mum(o, s*MX, y, TZ+.003)
    jug(o, s*MX+.03, -1.0, TZ+.003, 1., PEWTER)
    for x, y in ((.28, -2.3), (-.3, -.2), (.3, .55), (-.27, -3.1)): goblet(o, s*MX+x, y, TZ)
o.done()

# ================= ZIYAFET: UC SEVIYE (ayri nesneler, yalniz ziyafette gorunur) =================
SEATY = [MY+(k-2)*SP for k in range(5)]
o = O('Ziyafet_1') # sade: tabak, kadeh, ekmek, peynir, corba
for s in (-1, 1):
    for q in (-1, 1):
        for k, y in enumerate(SEATY):
            x = s*MX+q*.31
            if (k+q) % 2: plate(o, x, y, TZ, PEWTER, 1.1)
            else: bowl(o, x, y, TZ)
            goblet(o, s*MX+q*.27, y+.2, TZ, PEWTER)
    for y in (-3.55, -1.55, .45): o.box(s*MX, y, TZ+.012, .22, .34, .02, WOOD, bev=.006); bread(o, s*MX, y-.05, TZ+.022, .3); bread(o, s*MX+.01, y+.09, TZ+.022, 1.4)
    for y in (-2.55, .05): cheese(o, s*MX+.02, y, TZ+.003)
o.done()
o = O('Ziyafet_2') # iyi: but, meyve, sarap
def joint(o, x, y, z, a, s=1.): # yatik but
    L = T(rx=0, ry=math.pi/2-.12, rz=0); o.lathe(x, y, z+.075*s, [(0, -.17*s), (.06*s, -.15*s), (.09*s, -.05*s), (.075*s, .06*s), (.035*s, .14*s), (.02*s, .17*s)], MEAT, 9, T(rz=a) @ L); o.lathe(x, y, z+.075*s, [(.014*s, .15*s), (.013*s, .24*s), (.025*s, .26*s), (0, .28*s)], BONE, 6, T(rz=a) @ L)
for s in (-1, 1):
    fruit(o, s*MX, -2.05, TZ+.003, 1.05)
    for y, a in ((-2.8, 1.3), (.75, 1.9)): platter(o, s*MX, y, TZ+.003, .95, PEWTER, (.85, 1.1)); joint(o, s*MX, y, TZ+.012, a); [o.lathe(s*MX+math.cos(t)*.12, y+math.sin(t)*.16, TZ+.02, [(0, 0), (.03, .008), (.015, .03), (0, .035)], GREEN, 5, smooth=False) for t in (0, 1.1, 2.3, 3.4, 4.6, 5.5)]
    for y in (-.72, 1.35): jug(o, s*MX+.05, y, TZ+.003, 1.05, GOLD)
o.done()
o = O('Ziyafet_3') # gorkemli: butun kizartma, uzum, tatli
def grapes(o, x, y, z): [o.lathe(x+R(-.05, .05), y+R(-.07, .07), z+R(0, .04), [(.012, 0), (.018, .014), (0, .032)], APPLE if k % 5 else GREEN, 5) for k in range(12)]
for s in (-1, 1):
    x, y, z = s*MX, -1.32, TZ+.003; platter(o, x, y, z, 1.35, GOLD, (.85, 1.4)); L = T(rz=math.pi/2) @ T(ry=math.pi/2)
    o.lathe(x, y, z+.125, [(0, -.26), (.07, -.24), (.115, -.12), (.12, .04), (.085, .18), (.04, .25), (0, .27)], MEAT, 12, L, sq=(.85, 1)) # govde
    for q in (-1, 1):
        o.lathe(x+q*.1, y-.12, z+.12, [(0, -.1), (.05, -.07), (.045, .03), (.018, .12)], MEAT, 7, T(rz=math.pi/2-q*.25) @ T(ry=-math.pi/2+.35)); o.cyl((x+q*.13, y-.22, z+.16), (x+q*.145, y-.3, z+.19), .011, BONE, seg=5); o.lathe(x+q*.11, y+.06, z+.13, [(0, -.09), (.025, -.05), (.03, .02), (0, .09)], MEAT, 6, T(rz=math.pi/2) @ T(ry=math.pi/2))
    for k in range(10): t = k*.628; o.lathe(x+math.cos(t)*.165, y+math.sin(t)*.29, z+.02, [(0, 0), (.03, .015), (.034, .035), (.02, .058), (0, .055)] if k % 2 else [(0, 0), (.035, .008), (.018, .035), (0, .04)], APPLE if k % 2 else GREEN, 6)
    for yy in (-3.2, 1.05): grapes(o, x+.02, yy+.02, z)
    platter(o, x, .33, z, .8, GOLD); [o.lathe(x+math.cos(t)*.08*(k > 0), .33+math.sin(t)*.08*(k > 0), z+.012, [(.03, 0), (.036, .012), (.022, .034), (0, .038)], BREAD if k % 2 else CHEESE, 6) for k, t in enumerate(np.linspace(0, math.tau*6/7, 7))]
o2 = T(X0+.4, -7.8, 0, rz=W_) # bufeye de
def onb(x, y): p = o2 @ Vector((x, y, 0)); return p.x, p.y
fruit(o, *onb(.15, -.12), BZ, 1.1); platter(o, *onb(-.62, -.14), BZ, 1., GOLD); joint(o, *onb(-.62, -.14), BZ+.01, 1.2); o.done()

# ================= OYUN ISARETLERI =================
for n, p, z, f in [('Spawn_Oyuncu', (0, -6.8), 0, (0, 0)), ('Cikis_Kapi', (0, -9.6), 0, (0, -12)), ('Muhafiz_1', (-3.3, 6.0), 0, (-3.3, 0)), ('Muhafiz_2', (3.3, 6.0), 0, (3.3, 0)), ('Seat_Taht', (0, 8.62), DZ_+.52, (0, 0)), ('Seat_Koltuk_1', (-1.8, 8.72), DZ_+.47, (-1.4, 5)), ('Seat_Koltuk_2', (1.8, 8.72), DZ_+.47, (1.4, 5))]+[(f'Divan_{i*5+k+1}', (s*2.2, 2.85+k*.7), 0, (0, 2.85+k*.7)) for i, s in enumerate((-1, 1)) for k in range(5)]: spot(n, *p, z, f)

# ================= ISIK + KAMERA (yalniz Blender onizlemesi) =================
BK = 'Blender_Isik_Kamera'
for n, p, e, r in LIGHTS:
    l = bpy.data.lights.new('B_'+n, 'POINT'); l.energy = e; l.color = (1, .76, .52) if 'Avize' in n else (1, .62, .33); l.shadow_soft_size = r; ob = bpy.data.objects.new('B_'+n, l); ob.location = p; coll(BK).objects.link(ob)
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.35, .42, .6, 1); bg.inputs[1].default_value = .06
CAMS = {'1_kapidan': ((.0, -9.3, 1.9), (0, 4, 1.75), 19), '2_tahttan': ((0, 7.9, 2.1), (0, -6, 1.3), 17), '3_taht': ((-1.3, 4.6, 1.75), (.1, 8.9, 1.75), 24), '4_masa': ((-4.9, -5.2, 1.9), (-2.2, 1.5, .85), 21), '5_ustten': ((0, 0, 30), (0, 0, 0), 48), '6_ocak': ((.6, 1.5, 1.8), (5.8, 4.9, 1.45), 19), '7_ziyafet': ((2.25, -3.4, 1.45), (3.35, -.6, .8), 26)}
for k, (p, t, ln) in CAMS.items():
    cd = bpy.data.cameras.new('Kamera_'+k); cd.clip_start = .05; cd.lens = ln; ob = bpy.data.objects.new('Kamera_'+k, cd); ob.location = p; ob.rotation_euler = (Vector(t)-Vector(p)).to_track_quat('-Z', 'Y').to_euler() if k[0] != '5' else (0, 0, math.pi/2); coll(BK).objects.link(ob)
sc.camera = bpy.data.objects['Kamera_1_kapidan']
MAN = mat('Manken', col=(.45, .45, .42)) # olcu mankenleri: gizli, oyuna gitmez
def man(n, sit):
    e = bpy.data.objects[n]; o = O('Manken_'+n, tuple(e.location), e.rotation_euler.z, 'Olcu_Mankenleri'); b = 0 if sit else .88
    o.lathe(0, 0, b, [(0, 0), (.17, .02), (.15, .25), (.2, .48), (.07, .56), (.06, .6)], MAN, 10, sq=(1, .65)); o.lathe(0, -.01, b+.6, [(0, 0), (.075, .04), (.095, .13), (.07, .22), (0, .25)], MAN, 10)
    for s in (-1, 1):
        if sit: o.cyl((s*.1, 0, .07), (s*.1, -.42, .07), .07, MAN).cyl((s*.1, -.42, .07), (s*.1, -.42, -.46), .055, MAN).cyl((s*.22, 0, .45), (s*.24, -.1, .2), .045, MAN).cyl((s*.24, -.1, .2), (s*.15, -.35, .36), .04, MAN)
        else: o.cyl((s*.1, 0, 0), (s*.1, 0, .92), .07, MAN).cyl((s*.22, 0, 1.33), (s*.27, -.03, .8), .045, MAN)
    o.done()
for n in [q.name for q in coll('Isaretler').objects if q.name.startswith(('Seat_', 'Spawn_', 'Divan_', 'Muhafiz_'))]: man(n, n.startswith('Seat_'))
def hide(v): coll('Olcu_Mankenleri').hide_render = v; coll('Olcu_Mankenleri').hide_viewport = v
hide(True)

# ================= CIKTI =================
tri = lambda q: sum(len(p.vertices)-2 for p in q.data.polygons); L = sorted(coll(MAIN).objects, key=tri, reverse=True)
print('UCGEN', sum(map(tri, L)), 'NESNE', len(L), 'MALZEME', len({m.name for q in L for m in q.data.materials})); print('EN AGIR', [(q.name, tri(q)) for q in L[:14]])
bpy.ops.object.select_all(action='DESELECT')
for q in [*coll(MAIN).objects, *coll('Isaretler').objects]: q.select_set(True)
GLB = os.path.join(ROOT, 'assets', 'Salon_Ici.glb'); bpy.ops.export_scene.gltf(filepath=GLB, export_format='GLB', use_selection=True, export_lights=False, export_cameras=False, export_yup=True, export_image_format='AUTO'); print('GLB', os.path.getsize(GLB)//1024, 'KB')
bpy.ops.object.select_all(action='DESELECT')
sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = 1120, 630; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = .95
bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'Salon_Ici.blend'), compress=True)
if RENDER:
    pr = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try: pr.compute_device_type = t; pr.get_devices()
        except Exception: continue
        if any(d.type == t for d in pr.devices):
            for d in pr.devices: d.use = d.type == t
            sc.cycles.device = 'GPU'; print('GPU', t); break
    hide('manken' not in RENDER)
    for k in CAMS:
        if 'all' not in RENDER and k[0] not in RENDER: continue
        for n in ('Tavan', 'Kirisler', 'Avize_1', 'Avize_2'): bpy.data.objects[n].hide_render = k[0] == '5'
        for n in ('Ziyafet_1', 'Ziyafet_2', 'Ziyafet_3'): bpy.data.objects[n].hide_render = k[0] in '13' # gunluk hali
        sc.camera = bpy.data.objects['Kamera_'+k]; sc.render.filepath = os.path.join(OUT, 'salon_'+k+'.png'); sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); print('RESIM', k)
