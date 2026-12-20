# SANCAK - HAN ICI (Tavern_Interior)
# Calistirma: blender -b --factory-startup -P blender/han-ici.py -- <gecici klasor> [all | 1 2 3 ...] [manken]
# Uretir: assets/Tavern_Interior.glb, blender/Han_Ici.blend, istenirse onizleme resimleri (gecici klasore).
# Olculer metre. Blender'da Z yukari, kapi -Y yonunde (oyunda +z). Oda: x -7.4..7.4, y -5.3..5.3, tavan 3.45.
# DIS BINAYA UYUMLU (assets/City_Tavern.glb): tas duvarin dis yuzu x +-7.8, y +-5.7 (duvar .4 m). Kapi, pencereler, kat kirisleri ve
# bacanin x yeri dis modelden olculdu. Ic zemin, dis modelin esigi hizasinda: dis modele konursa ic mekan z = +DZ (.16) kaldirilir.
import bpy, bmesh, math, random, sys, os
import numpy as np
from mathutils import Matrix, Vector, Euler
ARG = sys.argv[sys.argv.index('--')+1:]
OUT = os.path.abspath(ARG[0]); RENDER = ARG[1:]
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
rng = np.random.default_rng(7); random.seed(7)
R = random.uniform
X0, X1, Y0, Y1, H, DZ = -7.4, 7.4, -5.3, 5.3, 3.45, .16
PENCERE = [(-4.4, Y0), (4.4, Y0), (X1, 0), (X0, 0)]; PW, PZ0, PZ1 = 1.05, 1.36-DZ, 2.54-DZ; KW, KH = 1.86, 2.68-DZ # dis modeldeki pencere ve kapi olculeri

# ================= DOKULAR (dikissiz tekrarlanir) =================
def vn(nx, ny, S):
    g = rng.random((ny, nx)); xs = np.arange(S)*nx/S; ys = np.arange(S)*ny/S
    x0 = np.floor(xs).astype(int); y0 = np.floor(ys).astype(int); fx = xs-x0; fy = ys-y0
    fx = fx*fx*(3-2*fx); fy = fy*fy*(3-2*fy); x1 = (x0+1) % nx; y1 = (y0+1) % ny
    t = g[np.ix_(y0, x0)]*(1-fx)+g[np.ix_(y0, x1)]*fx; u = g[np.ix_(y1, x0)]*(1-fx)+g[np.ix_(y1, x1)]*fx
    return t*(1-fy)[:, None]+u*fy[:, None]
def fbm(n, S, o=5, ax=1., ay=1.):
    t = 0; a = 1.; tot = 0
    for k in range(o): t = t+a*vn(max(1, int(n*ax*2**k)), max(1, int(n*ay*2**k)), S); tot += a; a *= .5
    return t/tot
def ss(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def lerp(a, b, t): return a*(1-t[..., None])+np.asarray(b)*t[..., None]
def cells(S, rows, cols, jx, jy, asp):
    """egri sirali tas dokusu: en yakin iki hucreye uzaklik + hucre numarasi (rows cift olmali)"""
    warp = 10*S/1024
    yy, xx = np.mgrid[0:S, 0:S].astype(float); xx += (fbm(6, S, 4)-.5)*warp*4; yy += (fbm(6, S, 4)-.5)*warp*4
    f1 = np.full((S, S), 1e9); f2 = f1.copy(); idx = np.zeros((S, S), int); n = 0
    ch, cw = S/rows, S/cols
    for r in range(rows):
        for c in range(cols):
            px = (c+.5*(r % 2)+.5+R(-jx, jx))*cw; py = (r+.5+R(-jy, jy))*ch; g = R(-.05, .05)*S/rows
            dx = (xx-px+S/2) % S-S/2; dy = (yy-py+S/2) % S-S/2
            d = (np.abs(dx/asp)**2.6+np.abs(dy)**2.6)**(1/2.6)+g
            m = d < f1; f2 = np.where(m, f1, np.minimum(f2, d)); f1 = np.where(m, d, f1); idx = np.where(m, n, idx); n += 1
    return f2-f1, idx, n
def grit(S): return np.clip(.5+(.45*vn(S//3, S//3, S)+.35*vn(S//7, S//7, S)+.2*rng.random((S, S))-.5)*1.7, 0, 1)
def crack(S): return (1-ss(np.abs(fbm(5, S, 5)-.5), 0, .006))*ss(fbm(4, S, 3), .5, .62)
def tex_wall(S=1024):
    e, idx, n = cells(S, 12, 8, .24, .2, 1.45)
    px = S/1024; joint = ss(e, 2*px, 13*px); dome = ss(e, 3*px, 52*px)
    tone = rng.uniform(.62, 1.25, n)[idx]; hue = rng.uniform(-1, 1, n)[idx]
    nz = fbm(10, S, 6); nz2 = fbm(40, S, 3)
    base = np.stack([.36+.035*hue, .32+.012*hue, .265-.02*hue], -1)
    col = base*tone[..., None]*(.5+1.0*nz[..., None])*(.62+.38*dome[..., None])*(.82+.36*nz2[..., None])
    col = lerp(np.array([.12, .105, .085])*(.6+.8*nz2[..., None]), col, joint)
    g = grit(S); col = col*(.72+.56*g[..., None]); cr = crack(S); col = col*(1-.45*(cr*joint)[..., None])
    return np.clip(col*1.12, 0, 1), dome*.7*joint+.22*nz+.1*nz2+.1*tone*joint+.07*g-.05*cr
def tex_floor(S=1024):
    e, idx, n = cells(S, 8, 5, .26, .2, 1.45)
    px = S/1024; joint = ss(e, 1*px, 9*px); dome = ss(e, 2*px, 24*px)
    tone = rng.uniform(.72, 1.18, n)[idx]; hue = rng.uniform(-1, 1, n)[idx]; nz = fbm(7, S, 6); nz2 = fbm(48, S, 3)
    base = np.stack([.275+.02*hue, .25+.01*hue, .215-.012*hue], -1)
    col = base*tone[..., None]*(.55+.9*nz[..., None])*(.78+.22*dome[..., None])*(.85+.3*nz2[..., None])
    dirt = ss(fbm(3, S, 5), .5, .75); col = lerp(col, col*np.array([.75, .62, .48]), dirt*.8)
    col = lerp(np.array([.085, .07, .052])*(.6+.8*nz2[..., None]), col, joint)
    g = grit(S); col = col*(.74+.52*g[..., None]); cr = crack(S); col = col*(1-.45*(cr*joint)[..., None])
    return np.clip(col*1.15, 0, 1), dome*.5+.14*nz+.06*nz2+.12*tone*joint+.05*g-.05*cr
def tex_wood(S=512, base=(.30, .19, .105)):
    g = .42*vn(2, 40, S)+.3*vn(3, 120, S)+.28*fbm(4, S, 4, 1, 4); cr = (vn(4, 100, S) < .07)*1.
    img = np.array(base)*(.45+1.1*g[..., None])*(1-.6*cr[..., None])
    for _ in range(5): # budak
        cx, cy, r = R(0, S), R(0, S), R(6, 13); yy, xx = np.mgrid[0:S, 0:S]
        dx = (xx-cx+S/2) % S-S/2; dy = (yy-cy+S/2) % S-S/2; d = np.sqrt((dx/2.1)**2+dy**2)
        k = np.exp(-(d/r)**2); img = lerp(img, np.array(base)*.28, k*(.6+.4*np.sin(d*1.5)))
    return np.clip(img, 0, 1)
def tex_planks(S=1024, n=8):
    """yan yana tahtalar (damar u boyunca)"""
    w = tex_wood(S, (.27, .175, .10)); out = np.zeros_like(w); ph = S//n
    for i in range(n):
        out[i*ph:(i+1)*ph] = np.roll(w, int(R(0, S)), 1)[i*ph:(i+1)*ph]*R(.7, 1.15)
        j = int(R(0, S-4)); out[i*ph:(i+1)*ph, j:j+4] *= .25
        for k in (j-14, j+18):
            k %= S
            for q in (ph//4, 3*ph//4): out[i*ph+q:i*ph+q+6, k:k+6] *= .3
    y = np.arange(S) % ph; e = np.minimum(y, ph-1-y); out *= (.18+.82*ss(e.astype(float), 0, 6))[:, None, None]
    return np.clip(out, 0, 1)
def tex_rug(S=512):
    y, x = np.mgrid[0:S, 0:S]/S; X = (x-.5)*2.0; Y = (y-.5)*4.6; b = np.minimum(1.0-np.abs(X), 2.3-np.abs(Y)) # kenara uzaklik (m)
    red = np.array([.30, .045, .035]); navy = np.array([.05, .06, .13]); gold = np.array([.50, .34, .13]); cream = np.array([.50, .42, .30])
    img = np.ones((S, S, 3))*red
    def put(m, c): img[m] = c
    for k in range(-3, 4): # madalyonlar
        d = np.abs(X)/.56+np.abs(Y-k*.86)/.42; put(d < 1, navy); put(d < .84, gold); put(d < .76, red*.8); put(d < .42, cream); put(d < .3, navy)
        for sx in (-1, 1):
            d2 = np.abs(X-sx*.5)/.15+np.abs(Y-(k+.5)*.86)/.19; put(d2 < 1, gold); put(d2 < .6, navy)
    put(b < .3, cream); put(b < .27, navy)
    zz = np.abs(((X+Y)*6) % 1-.5); put((b < .24) & (b > .08) & (zz < .16), gold); zz = np.abs(((X-Y)*6) % 1-.5); put((b < .24) & (b > .08) & (zz < .12), red*1.2)
    put(b < .05, red*.6)
    w = np.sin(np.arange(S)*math.pi/2); img *= ((.82+.18*w[:, None]*w[None, :])*(.55+.8*fbm(5, S, 5)))[..., None]
    return np.clip(img, 0, 1)
def tex_straw(S=512):
    n = 32; c = S//n; a = vn(8, 170, S); bb = vn(170, 8, S)
    yy, xx = np.mgrid[0:S, 0:S]; ck = ((yy//c+xx//c) % 2) == 0
    g = np.where(ck, a, bb); ex = np.minimum(xx % c, c-1-xx % c); ey = np.minimum(yy % c, c-1-yy % c); e = ss(np.minimum(ex, ey).astype(float), -1, 5)
    return np.clip(np.array([.40, .295, .145])*(.6+.6*g[..., None])*(.74+.26*e[..., None])*np.where(ck, 1., .88)[..., None]*(.6+.75*fbm(4, S, 5)[..., None]), 0, 1)
def srgb(a): return np.where(a <= .0031308, a*12.92, 1.055*np.clip(a, 1e-6, 1)**(1/2.4)-.055)
def save(name, a, data=False):
    S = a.shape[0]; im = bpy.data.images.new(name+'_g', S, S)
    px = np.ones((S, S, 4), np.float32); px[..., :3] = a if data else srgb(a); im.pixels.foreach_set(px.ravel())
    p = os.path.join(OUT, name+'.jpg'); im.filepath_raw = p; im.file_format = 'JPEG'; im.save(quality=82); bpy.data.images.remove(im)
    im = bpy.data.images.load(p); im.name = name
    if data: im.colorspace_settings.name = 'Non-Color'
    im.pack(); return im
def normal(h, k):
    dx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*k; dy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k
    l = np.sqrt(dx*dx+dy*dy+1); return np.stack([-dx/l, -dy/l, 1/l], -1)*.5+.5

# ================= MALZEMELER =================
SCALE = {}
def mat(name, tex=None, col=(1, 1, 1), rough=.9, metal=0., emis=None, es=0., nrm=None, scale=1.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Base Color'].default_value = (*col, 1)
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = tex; o = t.outputs[0]
        if col != (1, 1, 1):
            x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
            nt.links.new(o, x.inputs[6]); x.inputs[7].default_value = (*col, 1); o = x.outputs[2]
        nt.links.new(o, b.inputs['Base Color'])
    if nrm:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = nrm; n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs['Normal'])
    if emis: b.inputs['Emission Color'].default_value = (*emis, 1); b.inputs['Emission Strength'].default_value = es
    SCALE[name] = scale; return m
c, h = tex_wall(); iW = save('han_tas_duvar', c); nW = save('han_tas_duvar_n', normal(h, 5), True)
c, h = tex_floor(); iF = save('han_tas_zemin', c); nF = save('han_tas_zemin_n', normal(h, 4.5), True)
iWd = save('han_ahsap', tex_wood()); iP = save('han_tahta', tex_planks()); iR = save('han_hali', tex_rug()); iS = save('han_hasir', tex_straw())
WALL = mat('Mat_Stone_Wall', iW, nrm=nW, scale=3.6); SOOT = mat('Mat_Stone_Soot', iW, (.30, .26, .23), scale=3.0); TRIM = mat('Mat_Stone_Trim', iW, (.95, .9, .84), scale=5.0)
FLOOR = mat('Mat_Stone_Floor', iF, nrm=nF, rough=.82, scale=4.2)
WOOD = mat('Mat_Wood_Timber', iWd, scale=1.3); DARK = mat('Mat_Wood_Dark', iWd, (.52, .47, .43), scale=1.5); TABLE = mat('Mat_Wood_Table', iWd, (1., .93, .85), rough=.7, scale=1.1)
PLANK = mat('Mat_Wood_Planks', iP, scale=1.7); RUG = mat('Mat_Fabric_Rug', iR, rough=1.); STRAW = mat('Mat_Fabric_Straw', iS, rough=1., scale=1.6)
IRON = mat('Mat_Iron_Dark', col=(.075, .075, .08), rough=.5, metal=.7); PEWTER = mat('Mat_Pewter', col=(.42, .41, .39), rough=.38, metal=.8); COPPER = mat('Mat_Copper', col=(.50, .22, .10), rough=.4, metal=.8)
CLAY = mat('Mat_Clay_Pot', col=(.36, .17, .09), rough=.8); GLASS = mat('Mat_Bottle', col=(.035, .085, .045), rough=.16); WAX = mat('Mat_Wax', col=(.78, .68, .48), rough=.6, emis=(1, .5, .15), es=.25)
MEAT = mat('Mat_Meat', col=(.40, .075, .05), rough=.55); FAT = mat('Mat_Meat_Fat', col=(.66, .46, .34), rough=.6); BREAD = mat('Mat_Bread', col=(.52, .29, .11), rough=.85); CHEESE = mat('Mat_Cheese', col=(.78, .52, .16), rough=.6)
STEW = mat('Mat_Stew', col=(.34, .13, .035), rough=.3); GREEN = mat('Mat_Herb', col=(.15, .22, .07)); APPLE = mat('Mat_Apple', col=(.55, .07, .04), rough=.4); BONE = mat('Mat_Bone', col=(.60, .52, .38), rough=.7); SACK = mat('Mat_Fabric_Sack', col=(.38, .29, .17), rough=1.)
FLAME = mat('Mat_Flame', col=(.05, .01, 0), emis=(1, .27, .012), es=1.7); FLAMEI = mat('Mat_Flame_Core', col=(.05, .03, 0), emis=(1, .52, .07), es=2.8); EMBER = mat('Mat_Ember_Glow', col=(.5, .1, .02), emis=(1, .16, .02), es=3.)
NIGHT = mat('Mat_Window_Glass', col=(.06, .09, .14), rough=.25, emis=(.16, .27, .5), es=.35); LANT = mat('Mat_Lantern_Glass', col=(.9, .5, .15), emis=(1, .40, .07), es=1.3)
ACC = mat('Mat_Faction_Accent', col=(.36, .035, .03), rough=.95) # oyunda sahip kralligin rengi

# ================= PARCA KURUCU =================
COLS = {}
def coll(n):
    if n not in COLS: COLS[n] = bpy.data.collections.new(n); sc.collection.children.link(COLS[n])
    return COLS[n]
MAIN = 'Han_Ici'; I4 = Matrix.Identity(4)
def T(x=0, y=0, z=0, rx=0, ry=0, rz=0): return Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz)).to_matrix().to_4x4()
class O:
    """tek nesne: icine kutu, silindir, torna parcalari eklenir; done() ile sahneye girer"""
    def __init__(s, name, pos=(0, 0, 0), rz=0., col=MAIN):
        s.name = name; s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new('UVMap'); s.mats = []; s.T = I4; s.pos = pos; s.rz = rz; s.col = col; s.M = T(*pos, rz=rz)
    def fin(s, faces, m, L, long=None, world=False, uvf=False, smooth=False):
        if m not in s.mats: s.mats.append(m)
        k = SCALE[m.name]; ou, ov = (0, 0) if world else (R(0, 9), R(0, 9)); i = s.mats.index(m); A = s.T @ L; W = s.M @ A; vs = {}
        for f in faces:
            f.material_index = i; f.smooth = smooth
            for v in f.verts: vs[v] = 1
            if uvf: continue
            f.normal_update(); n = (W.to_3x3() @ f.normal) if world else f.normal; ax = max(range(3), key=lambda a: abs(n[a]))
            a, b = [q for q in range(3) if q != ax]
            if not world and long == b: a, b = b, a
            for l in f.loops:
                p = W @ l.vert.co if world else l.vert.co; l[s.uv].uv = (p[a]/k+ou, p[b]/k+ov)
        for v in vs: v.co = A @ v.co
        return s
    def box(s, x, y, z, sx, sy, sz, m, rot=(0, 0, 0), bev=0., jit=0., world=False, taper=None, long=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            t = taper if (taper and v.co.z > 0) else (1, 1); v.co = Vector((v.co.x*sx*t[0]+R(-jit, jit), v.co.y*sy*t[1]+R(-jit, jit), v.co.z*sz+R(-jit, jit)))
        if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=1, affect='EDGES')
        mp = {v: s.bm.verts.new(v.co) for v in bm.verts}; fs = [s.bm.faces.new([mp[v] for v in f.verts]) for f in bm.faces]; bm.free()
        return s.fin(fs, m, T(x, y, z, *rot), long if long is not None else max(range(3), key=lambda a: (sx, sy, sz)[a]), world)
    def poly(s, verts, faces, m, uvs=None):
        vs = [s.bm.verts.new(v) for v in verts]; fs = [s.bm.faces.new([vs[i] for i in f]) for f in faces]
        if uvs:
            for f, u in zip(fs, uvs):
                for l, q in zip(f.loops, u): l[s.uv].uv = q
        return s.fin(fs, m, I4, None, True, uvf=bool(uvs))
    def lathe(s, x, y, z, prof, m, seg=10, rot=None, smooth=True, sq=(1, 1), jit=0.):
        """profil (yaricap, yukseklik) z ekseni cevresinde dondurulur"""
        k = SCALE[m.name]; rings = []; fs = []; L = T(x, y, z) @ (rot if rot is not None else I4); ln = [0.]
        for a, b in zip(prof, prof[1:]): ln.append(ln[-1]+math.hypot(a[0]-b[0], a[1]-b[1]))
        rep = max(1, round(2*math.pi*max(p[0] for p in prof)/k)); ou = R(0, 9)
        for r, zz in prof:
            if r < 1e-5: rings.append([s.bm.verts.new((0, 0, zz))])
            else: rings.append([s.bm.verts.new((r*math.cos(2*math.pi*i/seg)*sq[0]+R(-jit, jit), r*math.sin(2*math.pi*i/seg)*sq[1]+R(-jit, jit), zz)) for i in range(seg)])
        for j in range(len(prof)-1):
            A, B = rings[j], rings[j+1]
            if len(A) == 1 and len(B) == 1: continue
            for i in range(seg):
                q = (i+1) % seg
                if len(A) == 1: vs, us = [A[0], B[q], B[i]], [(ln[j], i+.5), (ln[j+1], i+1), (ln[j+1], i)]
                elif len(B) == 1: vs, us = [A[i], A[q], B[0]], [(ln[j], i), (ln[j], i+1), (ln[j+1], i+.5)]
                else: vs, us = [A[i], A[q], B[q], B[i]], [(ln[j], i), (ln[j], i+1), (ln[j+1], i+1), (ln[j+1], i)]
                f = s.bm.faces.new(vs); fs.append(f)
                for l, u in zip(f.loops, us): l[s.uv].uv = (u[0]/k+ou, u[1]/seg*rep)
        return s.fin(fs, m, L, uvf=True, smooth=smooth)
    def cyl(s, p0, p1, r0, m, r1=None, seg=8, smooth=True):
        p0, p1 = Vector(p0), Vector(p1); d = p1-p0; r1 = r0 if r1 is None else r1
        return s.lathe(*p0, [(0, 0), (r0, 0), (r1, d.length), (0, d.length)], m, seg, d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), smooth)
    def tube(s, pts, r, m, seg=6):
        for a, b in zip(pts, pts[1:]): s.cyl(a, b, r, m, seg=seg)
        return s
    def ring(s, x, y, z, rad, r, m, seg=12, sec=5, rot=None):
        return s.lathe(x, y, z, [(rad+r*math.cos(2*math.pi*i/sec), r*math.sin(2*math.pi*i/sec)) for i in range(sec+1)], m, seg, rot)
    def done(s):
        me = bpy.data.meshes.new(s.name); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(m)
        me.set_sharp_from_angle(angle=math.radians(48)); ob = bpy.data.objects.new(s.name, me); ob.location = s.pos; ob.rotation_euler = (0, 0, s.rz); coll(s.col).objects.link(ob); return ob
def spot(name, x, y, z, face=None):
    """oyun icin isaret noktasi; face: baktigi nokta (Blender -Y = oyunda +z yonu)"""
    e = bpy.data.objects.new(name, None); e.empty_display_type = 'ARROWS'; e.empty_display_size = .3; e.location = (x, y, z)
    if face: e.rotation_euler = (0, 0, math.atan2(face[0]-x, -(face[1]-y)))
    coll('Isaretler').objects.link(e); return e

# ================= KUCUK ESYALAR (bir nesnenin icine eklenir) =================
def mug(o, x, y, z, m=None):
    m = m or random.choice([WOOD, PEWTER, CLAY]); a = R(0, 6.3)
    o.lathe(x, y, z, [(0, .003), (.044, 0), (.047, .115), (.039, .115), (.037, .085), (0, .085)], m, 9)
    if m is WOOD: o.ring(x, y, z+.03, .046, .004, IRON, 9, 4).ring(x, y, z+.09, .048, .004, IRON, 9, 4)
    o.tube([(x+math.cos(a)*r, y+math.sin(a)*r, z+h) for r, h in [(.042, .095), (.078, .09), (.082, .045), (.043, .025)]], .007, m, 4)
def plate(o, x, y, z, m=None, s=1., rot=None): o.lathe(x, y, z, [(0, 0), (.07*s, 0), (.115*s, .018), (.11*s, .022), (.068*s, .008), (0, .008)], m or random.choice([PEWTER, WOOD]), 12, rot)
def bowl(o, x, y, z):
    o.lathe(x, y, z, [(0, 0), (.04, 0), (.085, .055), (.078, .055), (.066, .04), (0, .04)], WOOD, 10); o.lathe(x, y, z+.042, [(.07, 0), (0, .004)], STEW, 10)
def bottle(o, x, y, z, s=1., m=None): o.lathe(x, y, z, [(0, 0), (.042*s, 0), (.045*s, .15*s), (.016*s, .21*s), (.014*s, .28*s), (.019*s, .285*s), (.017*s, .3*s), (0, .3*s)], m or GLASS, 8)
def jug(o, x, y, z, s=1., m=None):
    m = m or CLAY; o.lathe(x, y, z, [(0, 0), (.06*s, 0), (.1*s, .09*s), (.085*s, .18*s), (.045*s, .24*s), (.058*s, .29*s), (.045*s, .288*s), (.035*s, .24*s), (0, .22*s)], m, 11)
    a = R(0, 6.3); o.tube([(x+math.cos(a)*r*s, y+math.sin(a)*r*s, z+h*s) for r, h in [(.05, .26), (.12, .25), (.135, .17), (.09, .1)]], .01*s, m, 4)
def flame(o, x, y, z, r, h, core=True):
    rt = T(rx=R(-.1, .1), ry=R(-.1, .1))
    o.lathe(x, y, z, [(0, 0), (r*.75, h*.1), (r, h*.28), (r*.62, h*.58), (r*.2, h*.85), (0, h)], FLAME if core else FLAMEI, 9 if core else 6, rt)
    if core: o.lathe(x, y-r*.35, z+h*.02, [(0, 0), (r*.8, h*.12), (r*.55, h*.36), (0, h*.6)], FLAMEI, 6, rt)
def candle(o, x, y, z, h=.13):
    o.lathe(x, y, z, [(0, 0), (.055, 0), (.065, .018), (.05, .01), (0, .01)], IRON, 9)
    o.lathe(x, y, z, [(0, 0), (.021, 0), (.018, h), (0, h-.004)], WAX, 7); flame(o, x, y, z+h, .016, .06, False)
def bread(o, x, y, z, a=0.): o.lathe(x, y, z-.005, [(.085, 0), (.1, .03), (.075, .07), (0, .088)], BREAD, 10, T(rz=a), sq=(1.35, .85))
def cheese(o, x, y, z): o.lathe(x, y, z, [(0, 0), (.1, 0), (.104, .03), (.1, .065), (0, .065)], CHEESE, 12)
def ham(o, x, y, z, s=1., rz=0.):
    """kancadan sarkan but; z = kanca ucu"""
    o.cyl((x, y, z), (x, y, z-.12*s), .006, IRON, seg=4)
    o.lathe(x, y, z-.6*s, [(0, 0), (.07*s, .02*s), (.125*s, .11*s), (.125*s, .2*s), (.07*s, .34*s), (.03*s, .42*s)], MEAT, 9, T(rz=rz), sq=(1, .62))
    o.lathe(x, y, z-.2*s, [(.032*s, 0), (.022*s, .06*s), (.034*s, .1*s), (0, .115*s)], BONE, 7, T(rz=rz)); o.lathe(x, y, z-.6*s, [(.129*s, .1*s), (.131*s, .2*s), (.078*s, .335*s)], FAT, 9, T(rz=rz), sq=(.75, .66))
def sausage(o, x, y, z, n=4):
    for k in range(n): o.lathe(x+(.02 if k % 2 else -.02), y, z-.14*(k+1), [(0, 0), (.022, .02), (.026, .07), (.022, .12), (0, .14)], MEAT, 6)
def herbs(o, x, y, z):
    o.cyl((x, y, z), (x, y, z-.1), .012, SACK, seg=5); 
    for k in range(11): a = k*2.4; q = .03+.075*(k/10); h = R(.24, .4); o.lathe(x, y, z-.06, [(0, 0), (.012, -.05), (.026, -h*.6), (0, -h)][::-1], GREEN, 4, T(rx=math.sin(a)*q*3, ry=math.cos(a)*q*3), smooth=False)
def barrel(o, x, y, z, r=.3, h=.85, L=I4, tap=False):
    old = o.T; o.T = old @ T(x, y, z) @ L; p = [(r*.82, 0), (r*.95, h*.2), (r, h*.5), (r*.95, h*.8), (r*.82, h)]
    o.lathe(0, 0, 0, [(0, .03), (r*.75, .03), (r*.75, 0), *p, (r*.75, h), (r*.75, h-.03), (0, h-.03)], WOOD, 14)
    for q, w in ((.06, .85), (.26, .968), (.74, .968), (.94, .85)): o.lathe(0, 0, h*q-.02, [(r*.78, 0), (r*w+.012, 0), (r*w+.012, .045), (r*.78, .045)], IRON, 14)
    if tap: o.cyl((0, -r*.45, h-.03), (0, -r*.45, h+.14), .018, DARK, seg=6).box(0, -r*.45+.05, h+.09, .018, .1, .018, DARK)
    o.T = old
def sack(o, x, y, z, s=1.): o.lathe(x, y, z, [(0, 0), (.2*s, 0), (.26*s, .12*s), (.25*s, .32*s), (.15*s, .46*s), (.055*s, .52*s), (.1*s, .6*s), (0, .56*s)], SACK, 10, jit=.016*s)
def apples(o, x, y, z):
    o.lathe(x, y, z, [(0, 0), (.14, 0), (.2, .12), (.19, .12), (.14, .03), (0, .03)], SACK, 11)
    for k in range(8): a = k*.9; q = .1 if k < 7 else 0; o.lathe(x+q*math.cos(a), y+q*math.sin(a), z+(.08 if k == 7 else .04), [(0, 0), (.037, .02), (.042, .045), (.025, .075), (0, .07)], APPLE, 7)
def stool(name, x, y, rz=0.):
    o = O(name, (x, y, 0), rz); o.lathe(0, 0, .42, [(0, 0), (.165, 0), (.185, .02), (.185, .05), (.17, .062), (0, .062)], TABLE, 12)
    for k in range(4):
        a = math.pi/4+k*math.pi/2; b = a+math.pi/2; o.cyl((math.cos(a)*.19, math.sin(a)*.19, 0), (math.cos(a)*.11, math.sin(a)*.11, .43), .024, DARK, seg=6)
        o.cyl((math.cos(a)*.155, math.sin(a)*.155, .18), (math.cos(b)*.155, math.sin(b)*.155, .18), .013, DARK, seg=5)
    o.done()

# ================= YAPI: ZEMIN, DUVAR, TAVAN =================
o = O('Zemin'); o.poly([(X0-.38, Y0-.38, 0), (X1+.38, Y0-.38, 0), (X1+.38, Y1+.38, 0), (X0-.38, Y1+.38, 0)], [(0, 1, 2, 3)], FLOOR); o.done()
TH = .38 # duvar kalinligi (pencere ve kapi girintisi)
def wall(name, a, b, opens):
    """a->b duvar, oda solda kalir; opens: (bas, son, alt, ust)"""
    o = O(name); a, b = Vector(a), Vector(b); d = (b-a).normalized(); out = Vector((d.y, -d.x)); Ln = (b-a).length
    P = lambda t, z, k=0.: (*(a+d*t+out*k), z)
    us = sorted({0, Ln, *[q for w in opens for q in w[:2]]}); zs = sorted({0, H+.05, *[q for w in opens for q in w[2:]]})
    for u0, u1 in zip(us, us[1:]):
        for z0, z1 in zip(zs, zs[1:]):
            if any(w[0] <= u0 and u1 <= w[1] and w[2] <= z0 and z1 <= w[3] for w in opens): continue
            o.poly([P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], [(3, 2, 1, 0)], WALL)
    for u0, u1, z0, z1 in opens: # girinti yuzleri acikligin ortasina bakar
        F, K = [P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], [P(u0, z0, TH), P(u1, z0, TH), P(u1, z1, TH), P(u0, z1, TH)]
        for i in range(4): j = (i+1) % 4; o.poly([F[i], F[j], K[j], K[i]], [(3, 2, 1, 0)], WALL)
    o.done()
op = lambda t, w, z0, z1: (t-w/2, t+w/2, z0, z1)
wall('Duvar_Guney', (X0, Y0), (X1, Y0), [op(-X0, KW, 0, KH), op(-4.4-X0, PW, PZ0, PZ1), op(4.4-X0, PW, PZ0, PZ1)]); wall('Duvar_Dogu', (X1, Y0), (X1, Y1), [op(-Y0, PW, PZ0, PZ1)])
wall('Duvar_Kuzey', (X1, Y1), (X0, Y1), []); wall('Duvar_Bati', (X0, Y1), (X0, Y0), [op(Y1, PW, PZ0, PZ1)])
E, W_, N_, S_ = -math.pi/2, math.pi/2, 0, math.pi # duvara asilan esyalarda yerel +y duvarin disina, -y odaya bakar
CURT = mat('Mat_Fabric_Curtain', col=(.40, .33, .22), rough=1.)
def window(i, x, y, rz, item):
    o = O(f'Pencere_{i}', (x, y, 0), rz); a, b, c = PW/2+.02, PZ0-.02, PZ1+.02; k = TH-.05; zm = (PZ0+PZ1)/2; hh = PZ1-PZ0
    o.poly([(-a, k, b), (a, k, b), (a, k, c), (-a, k, c)], [(0, 1, 2, 3)], NIGHT)
    for q in (-1, 1): o.box(q*(PW/2-.035), k-.03, zm, .07, .06, hh, WOOD); o.box(0, k-.03, zm+q*(hh/2-.035), PW, .06, .07, WOOD)
    o.box(0, k-.03, zm, .06, .05, hh, WOOD); o.box(0, k-.03, zm, PW, .05, .06, WOOD) # distaki gibi arti bicimli kayit
    o.box(0, 0, PZ1+.08, PW+.4, .16, .18, DARK, bev=.02, jit=.01).box(0, -.02, PZ0-.04, PW+.25, .2, .08, TABLE, bev=.015)
    for q in (-1, 1): o.box(q*(PW/2+.06), -.01, zm, .12, .1, hh, DARK, bev=.012)
    o.cyl((-PW/2-.28, -.13, PZ1+.03), (PW/2+.28, -.13, PZ1+.03), .014, IRON, seg=6)
    for q in (-1, 1): # perde: ortada baglanmis kumas
        V = []; n = 8; W = [.36, .34, .27, .15, .22, .27, .29]
        for j, w in enumerate(W):
            for e in range(n+1): V.append((q*(PW/2+.24-w*e/n), -.13-.028*math.cos(e*math.pi), PZ1+.02-j/(len(W)-1)*(hh+.12)))
        o.poly(V, [(j*(n+1)+e, j*(n+1)+e+1, (j+1)*(n+1)+e+1, (j+1)*(n+1)+e)[::q] for j in range(len(W)-1) for e in range(n)], CURT)
    if item: jug(o, .22, .12, PZ0, .8)
    else: candle(o, -.15, .12, PZ0)
    o.done()
for i, ((x, y), rz) in enumerate(zip(PENCERE, (S_, S_, E, W_))): window(i+1, x, y, rz, i % 2)
o = O('Kapi', (0, Y0, 0), S_) # cift kanat (distaki gibi)
for k in range(8): o.box((k-3.5)*KW/8+(.006 if k > 3 else -.006), TH-.1, KH/2, KW/8-.008, .07, KH-.02, WOOD, long=2, jit=.003)
for sx in (-1, 1):
    for z in (.59, 1.99): o.box(sx*KW/4, TH-.145, z, KW/2-.06, .02, .09, IRON)
    o.ring(sx*.13, TH-.17, 1.05, .07, .012, IRON, 12, 5, T(rx=math.pi/2)); o.box(sx*(KW/2+.1), -.02, KH/2, .2, .18, KH, DARK, bev=.02, jit=.01)
o.box(0, TH-.17, 1.3, KW-.2, .05, .14, TABLE, bev=.01).box(0, -.03, KH+.12, KW+.7, .24, .24, DARK, bev=.025, jit=.012).box(0, .17, .02, KW, .42, .05, TRIM, bev=.01)
for sx in (-1, 1): o.box(sx*.55, TH-.16, 1.3, .06, .09, .22, IRON)
o.done()

HX, HY = -6.0, -1.3 # merdiven boslugu: x<HX, y<HY
o = O('Tavan')
def ceil(x0, y0, x1, y1): o.poly([(x0, y1, H), (x1, y1, H), (x1, y0, H), (x0, y0, H)], [(0, 1, 2, 3)], PLANK, uvs=[[(x/1.7, y/1.7) for x, y in ((x0, y1), (x1, y1), (x1, y0), (x0, y0))]])
ceil(HX, Y0, X1, Y1); ceil(X0, HY, HX, Y1)
o.poly([(x, y, z) for z in (H, 5.2) for x, y in ((X0, Y0), (HX, Y0), (HX, HY), (X0, HY))], [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (7, 6, 5, 4)], PLANK); o.done() # ust kat boslugu
PX, PY = 2.45, (-2.0, 1.4) # direkler; arkadaki sag direk tezgahin kosesinde
o = O('Kirisler')
for k in range(-7, 8): y0 = HY if k < HX else Y0; o.box(k, (y0+Y1)/2, H-.09+R(-.008, .008), .16, Y1-y0, .2, DARK, jit=.01) # kat kirisleri: distaki cikmalarla ayni hizada (1 m ara)
o.box((X0+HX)/2, HY, H-.06, HX-X0, .16, .3, DARK, bev=.02)
for y in PY: x0 = X0 if y > HY else HX; o.box((x0+X1)/2, y, H-.33, X1-x0, .28, .3, WOOD, bev=.03, jit=.012)
for y in (-5.18, *PY, 5.18): o.box(X1-.1, y, H/2, .22, .26, H, DARK, bev=.025, jit=.012)
for y in (PY[1], 5.18): o.box(X0+.1, y, H/2, .22, .26, H, DARK, bev=.025, jit=.012)
o.box(0, Y1-.1, H-.29, X1-X0, .2, .2, DARK, bev=.02); o.box((HX+X1)/2, Y0+.1, H-.29, X1-HX, .2, .2, DARK, bev=.02); o.done()
o = O('Direkler')
for x in (-PX, PX):
    for y in PY:
        if not (x > 0 and y > 0): o.box(x, y, .11, .46, .46, .22, TRIM, bev=.04)
        o.box(x, y, (H-.4)/2+.1, .27, .27, H-.55, WOOD, bev=.035, jit=.01)
        for z in (.62, 2.35): o.box(x, y, z, .285, .285, .05, IRON)
        for dx in (-1, 1): o.box(x+dx*.36, y, H-.8, .12, .12, .95, DARK, rot=(0, dx*math.pi/4, 0), bev=.015) # capraz payanda
o.done()

o = O('Merdiven'); N = 15; rise = (H+.02)/N; run = .27; sy = -1.05; w = HX-X0-.1; cx = X0+w/2; xs = X0+w
for k in range(N): o.box(cx, sy-k*run-run/2, (k+1)*rise-.03, w, run+.05, .06, TABLE, bev=.008); o.box(cx, sy-k*run-.02, k*rise+rise/2-.03, w, .03, rise-.03, DARK)
ang = math.atan2(rise, run); L = math.hypot(N*rise, N*run)
o.box(xs-.03, sy-N*run/2, N*rise/2-.16, .07, L, .3, WOOD, rot=(-ang, 0, 0))
for k in (0, 4, 8): o.box(xs-.04, sy-k*run-.13, (k+1)*rise+.42, .08, .08, .9, WOOD, bev=.01)
for hh in (.45, .84): o.box(xs-.04, sy-4*run-.13, 5*rise+hh, .06, 8*run/math.cos(ang)+.1, .07, TABLE, rot=(-ang, 0, 0))
o.poly([(xs-.07, sy-.1, 0), (xs-.07, sy-N*run, 0), (xs-.07, sy-N*run, N*rise-.3)], [(2, 1, 0)], PLANK); o.poly([(X0, sy-N*run, 0), (xs-.07, sy-N*run, 0), (xs-.07, sy-N*run, N*rise-.1), (X0, sy-N*run, N*rise-.1)], [(0, 1, 2, 3)], PLANK)
o.box(cx, (Y0+sy-N*run)/2, H, w, abs(Y0-sy+N*run), .06, PLANK); o.done()

# ================= OCAK =================
FX = -2.9; OC = (-1.7, -1.2, 0); o = O('Ocak', OC) # FX yerel; odadaki yeri FX+OC = -4.6 (distaki bacanin x'i)
def blk(x0, x1, y0, y1, z0, z1, m=WALL, b=.03): o.box((x0+x1)/2, (y0+y1)/2, (z0+z1)/2, x1-x0, y1-y0, z1-z0, m, bev=b, world=True)
blk(FX-1.85, FX+1.85, 4.75, 6.5, 0, .2, TRIM, .04)
for sx in (-1, 1):
    blk(*sorted((FX+sx*1.08, FX+sx*1.68)), 5.2, 6.5, .2, 1.78)
    for k in range(4): e = FX+sx*1.08; blk(*sorted((e-sx*.035, e+sx*(.5 if k % 2 else .38))), 5.15, 5.5, .2+k*.395+.006, .2+(k+1)*.395-.006, TRIM) # kose taslari
    blk(*sorted((FX+sx*1.04, FX+sx*1.1)), 5.5, 6.5, .2, 1.78, SOOT, 0)
blk(FX-1.1, FX+1.1, 6.38, 6.5, .2, 1.8, SOOT, 0); blk(FX-1.1, FX+1.1, 5.3, 6.5, 1.76, 1.84, SOOT, 0); blk(FX-1.04, FX+1.04, 5.3, 6.4, .2, .225, SOOT, 0)
o.box(FX, 5.22, 1.92, 3.75, .42, .28, DARK, bev=.035, jit=.012); o.box(FX, 5.17, 2.09, 3.95, .56, .07, TABLE, bev=.012)
o.poly([(FX-1.68, 5.24, 2.1), (FX+1.68, 5.24, 2.1), (FX+1.68, 6.5, 2.1), (FX-1.68, 6.5, 2.1), (FX-.85, 5.72, H), (FX+.85, 5.72, H), (FX+.85, 6.5, H), (FX-.85, 6.5, H)], [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], WALL)
for k in range(7): # odunlar
    a = R(-.5, .5)+(k % 2)*math.pi; l = R(.32, .46); px, py = FX+R(-.22, .22), 5.9+R(-.1, .1)
    o.cyl((px-math.cos(a)*l, py-math.sin(a)*l, .27+.035*k), (px+math.cos(a)*l, py+math.sin(a)*l, .29+.035*k+R(-.04, .04)), R(.045, .065), DARK if k % 3 else SOOT, seg=7)
o.lathe(FX, 5.88, .222, [(.62, 0), (.4, .05), (0, .075)], SOOT, 12, sq=(1, .6), jit=.02)
for k in range(16): a = R(0, 6.3); q = R(.05, .42); o.box(FX+math.cos(a)*q, 5.88+math.sin(a)*q*.6, .285, R(.05, .09), R(.05, .09), .05, EMBER, rot=(R(0, 1), R(0, 1), R(0, 3)))
o.cyl((FX-.95, 6.0, .2), (FX-.95, 6.0, 1.66), .028, IRON).cyl((FX-.95, 6.0, 1.56), (FX+.12, 5.82, 1.56), .022, IRON).cyl((FX-.95, 6.0, 1.15), (FX-.4, 5.91, 1.55), .016, IRON) # vinc
KX, KY, KZ = FX, 5.84, .74 # kazan
o.lathe(KX, KY, KZ, [(0, 0), (.16, .015), (.29, .1), (.335, .23), (.30, .36), (.335, .40), (.315, .405), (.28, .36), (.29, .31)], IRON, 18); o.lathe(KX, KY, KZ+.325, [(.295, 0), (.15, .012), (0, .006)], STEW, 14)
o.tube([(KX+math.cos(a)*.33, KY, KZ+.36+math.sin(a)*.36) for a in np.linspace(0, math.pi, 8)], .011, IRON, 5); o.cyl((KX, KY, KZ+.71), (KX, KY, 1.57), .01, IRON, seg=5)
for a, m in enumerate((MEAT, CHEESE, GREEN, BREAD, MEAT)): o.lathe(KX+.17*math.cos(a*1.3), KY+.17*math.sin(a*1.3), KZ+.325, [(.035, 0), (.025, .018), (0, .025)], m, 6)
o.cyl((KX+.1, KY-.1, KZ+.3), (KX+.28, KY-.3, KZ+.75), .012, WOOD, seg=5)
o.cyl((FX+1.33, 5.06, .2), (FX+1.4, 5.16, 1.25), .013, IRON, seg=5).box(FX+1.325, 5.05, .3, .16, .03, .2, IRON); o.cyl((FX+1.52, 5.06, .2), (FX+1.5, 5.16, 1.2), .011, IRON, seg=5) # kurek, masa
jug(o, FX-1.5, 5.12, 2.125); candle(o, FX-.95, 5.08, 2.125, .16); bottle(o, FX+.9, 5.12, 2.125); bottle(o, FX+1.05, 5.15, 2.125, .85, CLAY); mug(o, FX+1.35, 5.08, 2.125, PEWTER); candle(o, FX+1.6, 5.06, 2.125, .1)
plate(o, FX-.3, 5.14, 2.28, PEWTER, 1.35, T(rx=1.35)); plate(o, FX+.25, 5.14, 2.27, COPPER, 1.25, T(rx=1.35))
sausage(o, FX-1.45, 4.98, 1.87, 4); herbs(o, FX+1.45, 4.98, 1.9); o.done()
o = O('Alev_Ocak', OC)
for dx, dy, r, hh in ((-.3, 0, .12, .5), (-.1, .12, .14, .6), (.12, -.02, .13, .48), (.32, .08, .11, .52), (0, -.14, .09, .34), (-.42, .1, .07, .3), (.45, -.04, .07, .28)): flame(o, FX+dx, 5.9+dy, .33, r, hh)
o.done(); spot('Light_Ocak', -4.6, 4.1, .85)
o = O('Odun_Yigini', (-1.45, -1.2, 0)) # ocagin solunda
for r in range(5):
    for k in range(5-r % 2): x = -5.74+(k+.5*(r % 2))*.17; o.cyl((x, 5.35+R(-.05, .05), .09+r*.148), (x, 6.35+R(-.05, .05), .09+r*.148), .08, WOOD if (k+r) % 3 else DARK, seg=7)
o.done()

# ================= TEZGAH (BAR) =================
BX = X1-1.; o = O('Tezgah', (1., -1.2, 0)); TZ = 1.08; bx0 = 1.2
for x0, x1, y0, y1 in ((bx0, BX, 2.3, 2.95), (bx0, bx0+.62, 2.95, 4.35)):
    o.box((x0+x1)/2, (y0+y1)/2, TZ-.035-(.003 if y1 > 4 else 0), x1-x0+.1, y1-y0+.1, .075, TABLE, bev=.014)
    o.box((x0+x1)/2, (y0+y1)/2, TZ-.11, x1-x0, y1-y0, .08, DARK); o.box((x0+x1)/2, (y0+y1)/2, .06, x1-x0, y1-y0, .12, DARK)
for k in range(19): q = (BX-bx0-.08)/19; o.box(bx0+.04+q*(k+.5), 2.36, .52, q-.008, .05, .82, WOOD, long=2, jit=.004)
for k in range(8): o.box(bx0+.06, 2.33+.25*(k+.5), .52, .05, .242, .82, WOOD, long=2, jit=.004)
for k in range(5): o.box(bx0+.1+k*1.23, 2.325, .55, .11, .05, .95, DARK, bev=.008)
o.box(bx0+.035, 4.28, .55, .06, .13, .95, DARK, bev=.008); o.box(bx0+.6, 3.65, .52, .04, 1.35, .84, WOOD); o.box(bx0+.31, 4.33, .52, .6, .04, .84, WOOD); o.box((bx0+BX)/2+.3, 2.9, .52, BX-bx0-.7, .04, .84, WOOD)
o.cyl((bx0+.1, 2.16, .17), (BX, 2.16, .17), .028, DARK, seg=6)
for x in (1.5, 3.2, 4.9): o.box(x, 2.24, .15, .05, .2, .05, IRON)
z = TZ+.004
for x, y in ((2.15, 2.5), (2.45, 2.68), (3.3, 2.45), (4.45, 2.55), (4.62, 2.72), (4.8, 2.5), (5.35, 2.6)): mug(o, x, y, z)
jug(o, 2.8, 2.72, z, 1.05); candle(o, 2.0, 2.78, z, .15); candle(o, 5.1, 2.75, z, .12); plate(o, 3.75, 2.6, z, WOOD, 1.3); bread(o, 3.75, 2.6, z+.02, .5); cheese(o, 4.1, 2.75, z); bottle(o, 3.05, 2.8, z); bowl(o, 3.5, 2.82, z)
o.box(1.52, 3.9, z+.03, .3, .34, .06, DARK); barrel(o, 1.52, 4.1, z+.22, .17, .42, T(rx=math.pi/2), tap=True); mug(o, 1.5, 3.4, z, PEWTER); mug(o, 1.42, 3.2, z, WOOD); o.done()
o = O('Bar_Arkasi', (1., -1.2, 0))
for zz in (1.35, 1.85, 2.35): o.box(3.95, 6.33, zz, 3.6, .3, .05, TABLE, bev=.008)
for x in (2.17, 3.95, 5.73): o.box(x, 6.36, 1.75, .07, .26, 1.4, DARK)
o.box(3.95, 6.3, 2.48, 3.8, .36, .08, DARK, bev=.015)
for zz in (1.377, 1.877):
    x = 2.32
    while x < 5.6:
        if abs(x-3.95) < .1: x += .18
        t = random.random(); y = 6.3+R(-.04, .04)
        if t < .4: bottle(o, x, y, zz, R(.85, 1.15), random.choice([GLASS, GLASS, CLAY]))
        elif t < .68: mug(o, x, y, zz)
        elif t < .86: jug(o, x+.03, y, zz, R(.8, 1.05), random.choice([CLAY, PEWTER, COPPER])); x += .07
        else: cheese(o, x+.04, y, zz); x += .08
        x += R(.13, .22)
for y in (6.0, 5.6): o.box(3.95, y, .1, 3.7, .12, .2, DARK)
for k in range(4): barrel(o, 2.5+k*.96, 6.42, .56, .41, .98, T(rx=math.pi/2), tap=True) # yatik ficilar
o.done()
o = O('Et_Askisi', (-.6, -1.2, 0)) # ocak ile tezgah arasinda duvarda
o.box(0, 6.42, 2.5, 2.0, .1, .16, DARK, bev=.015); o.cyl((-1.0, 6.0, 2.5), (1.0, 6.0, 2.5), .025, IRON, seg=6)
for x in (-.85, .85): o.box(x, 6.2, 2.5, .08, .5, .08, DARK)
ham(o, -.68, 6.0, 2.49, 1.1, .3); ham(o, -.28, 6.0, 2.49, 1.25, -.3); sausage(o, .08, 6.0, 2.48, 5); sausage(o, .17, 6.0, 2.48, 4); ham(o, .48, 6.0, 2.49, 1.1, .5); herbs(o, .78, 6.0, 2.48)
barrel(o, -.55, 6.08, 0, .32, .88); apples(o, -.55, 6.08, .88); sack(o, .1, 6.1, 0, 1.); sack(o, .55, 6.2, 0, .8); o.done()
for k, x in enumerate((3.55, 4.8, 6.05)): stool(f'Tabure_Bar_{k+1}', x, .52, R(0, 1)); spot(f'Seat_Bar_{k+1}', x, .52, .48, (x, 3))

# ================= UC MASA =================
def trestle(name, x, y, rz, L=2.5):
    o = O(name, (x, y, 0), rz); th = .78
    for k in range(4): o.box(R(-.02, .02), -.315+k*.21, th-.035, L+R(-.04, .04), .203, .07, TABLE, bev=.01, jit=.003)
    for sx in (-1, 1):
        q = sx*(L/2-.38); o.box(q, 0, th-.11, .1, .74, .08, DARK); o.box(q, 0, .05, .12, .78, .1, DARK, bev=.015)
        for s in (-1, 1): o.box(q, s*.17, .39, .09, .09, .72, WOOD, rot=(s*.35, 0, 0))
    o.box(0, 0, .3, L-.7, .06, .12, WOOD)
    for s in (-1, 1): # banklar
        for k in (0, 1): o.box(0, s*(.72+k*.155), .445, L-.1, .148, .055, TABLE, bev=.009, jit=.003)
        for sx in (-1, 1): q = sx*(L/2-.42); o.box(q, s*.8, .21, .07, .3, .42, DARK, taper=(1, .8)); o.box(q, s*.8, .03, .09, .36, .06, DARK)
        o.box(0, s*.8, .22, L-.85, .04, .08, WOOD)
    return o, th+.002
def seats(tag, x, y, rz, pts, center=False):
    r = Matrix.Rotation(rz, 4, 'Z')
    for i, (a, b) in enumerate(pts): p = r @ Vector((a, b, 0)); q = Vector((0, 0, 0)) if center else r @ Vector((a, 0, 0)); spot(f'Seat_{tag}_{i+1}', x+p.x, y+p.y, .475, (x+q.x, y+q.y))
LS = [(-.6, -.8), (.6, -.8), (-.6, .8), (.6, .8)]
A1 = (-4.45, .45, 0); o, z = trestle('Masa_1', *A1)
candle(o, 0, .02, z, .14); jug(o, .25, -.05, z); plate(o, -.6, -.22, z, None, 1.25); bread(o, -.6, -.22, z+.015); mug(o, -.35, -.2, z); mug(o, .5, .24, z); bowl(o, .68, -.2, z); mug(o, -.72, .22, z); bowl(o, -.45, .24, z); cheese(o, -.18, .12, z); o.done(); seats('M1', *A1, LS)
A2 = (4.9, -2.1, 0); o, z = trestle('Masa_2', *A2, L=2.6)
candle(o, .1, 0, z, .12); plate(o, .6, .2, z, PEWTER, 1.2); o.lathe(.6, .2, z+.01, [(0, 0), (.06, .01), (.07, .04), (.03, .08), (0, .085)], BREAD, 8, sq=(1.2, .8)); mug(o, .32, .25, z); mug(o, -.6, -.25, z); bowl(o, -.35, -.22, z); jug(o, -.2, .1, z, 1., PEWTER); bread(o, -.85, .1, z, 1.); mug(o, .9, -.2, z); bottle(o, .3, -.1, z); plate(o, -.65, .22, z); o.done(); seats('M2', *A2, LS)
A3 = (-3.9, -3.35, 0); o = O('Masa_3', (A3[0], A3[1], 0)); z = .782 # yuvarlak oyun masasi
o.lathe(0, 0, .71, [(0, 0), (.64, 0), (.67, .015), (.67, .06), (.655, .07), (0, .07)], TABLE, 22); o.lathe(0, 0, .64, [(0, 0), (.5, 0), (.5, .07)], DARK, 16); o.cyl((0, 0, 0), (0, 0, .7), .1, WOOD, seg=10)
for k in range(4): a = k*math.pi/2+math.pi/4; o.box(math.cos(a)*.24, math.sin(a)*.24, .06, .48, .11, .1, DARK, rot=(0, 0, a), bev=.015); o.box(math.cos(a)*.16, math.sin(a)*.16, .22, .06, .07, .34, DARK, rot=(0, 0, a))
candle(o, 0, 0, z, .15); mug(o, .35, .1, z); mug(o, -.1, -.4, z); mug(o, -.38, .15, z); jug(o, .12, .28, z, .9)
for k in range(5): o.box(-.14+k*.055, -.2+R(-.03, .03), z+.003+k*.0015, .05, .075, .003, BONE, rot=(0, 0, R(-.5, .5))) # kagit oyunu
for k in range(5): o.lathe(.22+R(-.06, .06), -.22+R(-.06, .06), z+.003*k, [(0, 0), (.013, 0), (.013, .004), (0, .004)], COPPER, 7)
o.done()
P3 = [(math.cos(a)*.98, math.sin(a)*.98) for a in (math.pi/4+.1, 3*math.pi/4, 5*math.pi/4-.1, 7*math.pi/4)]
for i, (a, b) in enumerate(P3): stool(f'Tabure_M3_{i+1}', A3[0]+a, A3[1]+b, R(0, 1))
seats('M3', *A3, P3, True)

# ================= ORTULER =================
def cloth(name, x, y, sx, sy, m, rz=0., fringe=False):
    o = O(name, (x, y, 0), rz); nx, ny = 5, 9; vs = []; fs = []; us = []
    for j in range(ny):
        for i in range(nx): e = i in (0, nx-1) or j in (0, ny-1); vs.append(((i/(nx-1)-.5)*sx+(R(-.015, .015) if e else 0), (j/(ny-1)-.5)*sy+(R(-.015, .015) if e else 0), .012+(0 if e else R(0, .006))))
    for j in range(ny-1):
        for i in range(nx-1): q = [(i, j), (i+1, j), (i+1, j+1), (i, j+1)]; fs.append([b*nx+a for a, b in q]); us.append([(a/(nx-1), b/(ny-1)) if fringe else (a/(nx-1)*sx/1.6, b/(ny-1)*sy/1.6) for a, b in q])
    o.poly(vs, fs, m, uvs=us)
    if fringe:
        for s in (-1, 1):
            for k in range(22): o.box((k/21-.5)*(sx-.06), s*(sy/2+.045), .008, .018, .1, .006, BONE, rot=(0, 0, R(-.25, .25)))
    o.done()
cloth('Hali', 0, -2.5, 2.0, 4.6, RUG, fringe=True); cloth('Hasir_1', A2[0], A2[1], 3.7, 2.7, STRAW); cloth('Hasir_2', A1[0], A1[1], 3.4, 2.6, STRAW, .03); cloth('Hasir_3', A3[0], A3[1], 2.9, 2.9, STRAW, -.05)

# ================= ISIKLAR: MESALE, FENER, AVIZE =================
LIGHTS = [('Light_Ocak', (-4.6, 4.1, .85), 150, .25)]
def torch(i, x, y, rz):
    o = O(f'Mesale_{i}', (x, y, 1.95), rz); o.box(0, -.02, 0, .12, .03, .34, IRON, bev=.006); o.tube([(0, -.02, -.08), (0, -.16, -.06), (0, -.2, .0)], .013, IRON, 5); o.ring(0, -.2, .02, .05, .01, IRON, 9, 4)
    o.ring(0, -.235, .17, .062, .009, IRON, 9, 4); o.box(0, -.11, .15, .015, .2, .015, IRON)
    o.cyl((0, -.17, -.2), (0, -.245, .22), .024, WOOD, r1=.032, seg=7); o.lathe(0, -.25, .2, [(0, 0), (.045, .01), (.062, .07), (.05, .13), (0, .14)], SOOT, 8); o.done()
    o = O(f'Alev_Mesale_{i}', (x, y, 1.95), rz); flame(o, 0, -.255, .27, .065, .3); flame(o, .02, -.24, .28, .04, .2); o.done()
    p = T(x, y, 0, rz=rz) @ Vector((0, -.42, 2.38)); spot(f'Light_Mesale_{i}', *p); LIGHTS.append((f'Light_Mesale_{i}', tuple(p), 42, .07))
for i, a in enumerate([(X0, 1.75, W_), (1.35, Y1, N_), (X1, -3.1, E), (X1, 2.4, E), (-1.75, Y0, S_), (1.75, Y0, S_)]): torch(i+1, *a)
def lantern(i, x, y, z):
    o = O(f'Fener_{i}', (x, y, z)); o.cyl((0, 0, .3), (0, 0, H-z), .007, IRON, seg=4); o.lathe(0, 0, 0, [(0, 0), (.085, 0), (.085, .025), (0, .025)], IRON, 8, smooth=False); o.lathe(0, 0, .025, [(.062, 0), (.066, .17)], LANT, 8, smooth=False); o.lathe(0, 0, .195, [(0, 0), (.095, 0), (.085, .02), (.03, .08), (0, .085)], IRON, 8, smooth=False); o.ring(0, 0, .29, .025, .006, IRON, 8, 4, T(rx=math.pi/2))
    for k in range(4): a = k*math.pi/2; o.cyl((math.cos(a)*.078, math.sin(a)*.078, .02), (math.cos(a)*.078, math.sin(a)*.078, .2), .006, IRON, seg=4)
    o.done(); spot(f'Light_Fener_{i}', x, y, z+.1); LIGHTS.append((f'Light_Fener_{i}', (x, y, z-.12), 20, .08))
lantern(1, 4.1, 2.05, 2.2); lantern(2, 6.1, 2.05, 2.25); lantern(3, A3[0], A3[1], 2.15)
o = O('Avize', (0, -.3, 2.42)); o.lathe(0, 0, 0, [(.62, 0), (.7, 0), (.7, .08), (.62, .08), (.62, 0)], WOOD, 20, smooth=False); o.lathe(0, 0, -.03, [(0, 0), (.1, 0), (.1, .14), (0, .14)], DARK, 10)
for k in range(6): a = k*math.pi/3; o.box(math.cos(a)*.36, math.sin(a)*.36, .04, .56, .06, .045, WOOD, rot=(0, 0, a)); candle(o, math.cos(a+.5)*.66, math.sin(a+.5)*.66, .08, .12)
for k in range(3): a = k*math.pi*2/3+.5; o.cyl((math.cos(a)*.6, math.sin(a)*.6, .08), (0, 0, .75), .008, IRON, seg=4)
o.cyl((0, 0, .75), (0, 0, H-2.5), .01, IRON, seg=5); o.done(); spot('Light_Avize', 0, -.3, 2.7); LIGHTS.append(('Light_Avize', (0, -.3, 2.25), 60, .4))

# ================= DUVAR SUSLERI VE KOSELER =================
RX = T(rx=math.pi/2); o = O('Geyik_Boynuzu', (X0, 2.65, 2.3), W_)
o.lathe(0, 0, 0, [(0, 0), (.19, 0), (.17, .035), (0, .035)], WOOD, 12, RX, sq=(.8, 1)); o.lathe(0, -.03, .02, [(0, 0), (.06, 0), (.045, .1), (0, .12)], BONE, 8, RX)
for s in (-1, 1):
    o.tube([(s*.03, -.1, .07), (s*.16, -.16, .16), (s*.3, -.17, .33), (s*.28, -.15, .52)], .015, BONE, 6)
    for a, b in (((s*.16, -.16, .16), (s*.14, -.24, .32)), ((s*.26, -.168, .27), (s*.42, -.2, .38)), ((s*.3, -.17, .36), (s*.43, -.18, .5))): o.cyl(a, b, .012, BONE, r1=.004, seg=5)
o.done()
o = O('Kalkan_Kilic', (X1, 3.85, 2.1), E)
for s in (-1, 1): o.T = T(0, -.05-.015*s, 0, ry=s*.75); o.box(0, 0, .08, .05, .012, .95, PEWTER); o.box(0, 0, -.42, .2, .03, .03, IRON); o.cyl((0, 0, -.43), (0, 0, -.6), .015, DARK, seg=6)
o.T = I4; o.lathe(0, -.08, 0, [(0, 0), (.33, 0), (.335, .02), (.2, .05), (0, .065)], WOOD, 18, RX); o.ring(0, -.09, 0, .33, .014, IRON, 18, 5, RX); o.lathe(0, -.125, 0, [(0, 0), (.09, 0), (.07, .04), (0, .06)], IRON, 10, RX); o.done()
def banner(name, x, y, z, rz, w, h):
    o = O(name, (x, y, z), rz); o.cyl((-w/2-.1, -.08, 0), (w/2+.1, -.08, 0), .018, DARK, seg=6); n = 7; V = []
    for j in range(n):
        for i in range(5): u = i/4; t = j/(n-1); V.append(((u-.5)*w, -.085-.02*math.sin(u*9+t*2)*t, -h*t*(1 if j < n-1 else 1.12-.24*abs(u-.5)*2)))
    o.poly(V, [(j*5+i+5, j*5+i+6, j*5+i+1, j*5+i) for j in range(n-1) for i in range(4)], ACC); o.done()
banner('Sancak_Bar', 4.95, Y1, 3.12, N_, 1.4, .52); banner('Sancak_Bati', X0, 3.85, 3.05, W_, .75, 1.3)
o = O('Kose_Esyalari') # on sag kose ve merdivenin yani
barrel(o, 6.95, -4.8, 0, .36, .95); barrel(o, 6.1, -4.9, 0, .33, .9); barrel(o, 6.95, -3.55, .33, .32, .8, T(rx=math.pi/2))
o.box(5.35, -4.85, .25, .7, .6, .5, WOOD, rot=(0, 0, .12), bev=.012)
for q in (-.22, .22): o.box(5.35, -4.85, .25+q, .73, .63, .06, DARK, rot=(0, 0, .12))
apples(o, 5.35, -4.85, .5); sack(o, 6.95, -3.05, 0, .95); barrel(o, -5.6, -4.9, 0, .33, .9); mug(o, -5.55, -4.85, .87); o.done()

# ================= OYUN ISARETLERI =================
for n, p, f in (('Spawn_Oyuncu', (0, -4.3), (0, 0)), ('Spawn_Hanci', (4.6, 2.55), (4.6, 0)), ('Spawn_Asci', (-3.7, 3.1), (-4.6, 5)), ('Spawn_Asker_1', (-6.6, .9), (-4.5, .3)), ('Spawn_Asker_2', (1.5, 3.1), (0, 0)), ('Spawn_Garson', (1.3, -1.2), (4, -2)), ('Cikis_Kapi', (0, -4.9), (0, -8))): spot(n, *p, 0, f)

# ================= ISIK + KAMERA (yalniz Blender onizlemesi) =================
BK = 'Blender_Isik_Kamera'
for n, p, e, r in LIGHTS:
    l = bpy.data.lights.new('B_'+n, 'POINT'); l.energy = e; l.color = (1, .74, .48) if 'Avize' in n else (1, .62, .33); l.shadow_soft_size = r; ob = bpy.data.objects.new('B_'+n, l); ob.location = p; coll(BK).objects.link(ob)
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.35, .42, .6, 1); bg.inputs[1].default_value = .05
CAMS = {'1_kapidan': ((.1, -5.0, 1.75), (-.1, 4, 1.25), 16), '2_tezgah': ((-.1, -1.5, 1.8), (5.2, 3.5, 1.1), 21), '3_ocak': ((-4.1, 1.15, 1.7), (-4.5, 4.7, 1.1), 19), '4_masalar': ((1.75, 4.5, 2.15), (-.9, -3.6, .75), 16), '5_ustten': ((0, -.6, 22), (0, -.1, 0), 34), '6_kesit': ((0, 0, 30), (0, 0, 0), 0)}
for k, (p, t, ln) in CAMS.items():
    cd = bpy.data.cameras.new('Kamera_'+k); cd.clip_start = .05
    if ln == 0: cd.type = 'ORTHO'; cd.ortho_scale = 27; cd.clip_start = 30-1.75 # yatay kesit: pencere hizasinda bicilmis plan, dis bina dahil
    else: cd.lens = ln
    ob = bpy.data.objects.new('Kamera_'+k, cd); ob.location = p; ob.rotation_euler = (Vector(t)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); coll(BK).objects.link(ob)
sc.camera = bpy.data.objects['Kamera_1_kapidan']

# olcu mankenleri (yalniz oturma ve boy denetimi; gizlidir, oyuna gitmez)
MAN = mat('Manken', col=(.45, .45, .42))
def man(n, sit):
    e = bpy.data.objects[n]; o = O('Manken_'+n, tuple(e.location), e.rotation_euler.z, 'Olcu_Mankenleri'); b = 0 if sit else .88
    o.lathe(0, 0, b, [(0, 0), (.17, .02), (.15, .25), (.2, .48), (.07, .56), (.06, .6)], MAN, 10, sq=(1, .65)); o.lathe(0, -.01, b+.6, [(0, 0), (.075, .04), (.095, .13), (.07, .22), (0, .25)], MAN, 10)
    for s in (-1, 1):
        if sit: o.cyl((s*.1, 0, .07), (s*.1, -.42, .07), .07, MAN).cyl((s*.1, -.42, .07), (s*.1, -.42, -.46), .055, MAN).cyl((s*.22, 0, .45), (s*.24, -.1, .2), .045, MAN).cyl((s*.24, -.1, .2), (s*.15, -.35, .36), .04, MAN)
        else: o.cyl((s*.1, 0, 0), (s*.1, 0, .92), .07, MAN).cyl((s*.22, 0, 1.33), (s*.27, -.03, .8), .045, MAN)
    o.done()
for n in [q.name for q in coll('Isaretler').objects if q.name.startswith(('Seat_', 'Spawn_'))]: man(n, n.startswith('Seat_'))
def hide(v): coll('Olcu_Mankenleri').hide_render = v; coll('Olcu_Mankenleri').hide_viewport = v
hide(True)

# ================= CIKTI =================
print('UCGEN', sum(len(p.vertices)-2 for q in coll(MAIN).objects for p in q.data.polygons), 'NESNE', len(coll(MAIN).objects))
bpy.ops.object.select_all(action='DESELECT')
for q in [*coll(MAIN).objects, *coll('Isaretler').objects]: q.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'assets', 'Tavern_Interior.glb'), export_format='GLB', use_selection=True, export_lights=False, export_cameras=False, export_yup=True, export_image_format='AUTO')
bpy.ops.object.select_all(action='DESELECT')
# dis bina: yalniz uyumu gormek icin, gizli koleksiyon (Blender'da 'Dis_Bina_Referans' gozunu ac)
before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'assets', 'City_Tavern.glb')); new = [q for q in bpy.data.objects if q not in before]
for q in new:
    for c in list(q.users_collection): c.objects.unlink(q)
    coll('Dis_Bina_Referans').objects.link(q)
    if q.parent is None: q.location.z -= DZ
bpy.context.view_layer.update()
def isl(words): # dis modelin ayri parcalari: (malzeme, en kucuk, en buyuk)
    out = []
    for q in new:
        if q.type != 'MESH': continue
        bm = bmesh.new(); bm.from_mesh(q.data); bm.transform(q.matrix_world); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4); seen = set()
        for f in bm.faces:
            n = q.data.materials[f.material_index].name
            if f in seen or not any(w in n for w in words): continue
            st = [f]; seen.add(f); vs = []
            while st:
                g = st.pop(); vs += [v.co.copy() for v in g.verts]
                for e in g.edges:
                    for h2 in e.link_faces:
                        if h2 not in seen: seen.add(h2); st.append(h2)
            out.append((n, [min(v[i] for v in vs) for i in range(3)], [max(v[i] for v in vs) for i in range(3)]))
        bm.free()
    return out
P_ = isl(['Window_Dark', 'Stone_Wall', 'Stone_Trim', 'Wood_Dark']); ok = True
def chk(t, a, b, tol=.03):
    global ok; d = max(abs(x-y) for x, y in zip(a, b)); ok &= d <= tol; print('UYUM', t, 'ic', [round(x, 2) for x in a], 'dis', [round(x, 2) for x in b], 'TAMAM' if d <= tol else 'UYUMSUZ')
G = [p for p in P_ if 'Window' in p[0] and p[2][2] < 3]; print('UYUM zemin kat pencere sayisi ic', len(PENCERE), 'dis', len(G)); ok &= len(G) == len(PENCERE)
for x, y in PENCERE:
    g = min(G, key=lambda p: abs((p[1][0]+p[2][0])/2-x)+abs((p[1][1]+p[2][1])/2-y)); a = 1 if abs(x) > 7 else 0; c = (x, y)[a]; chk('pencere', (c-PW/2, c+PW/2, PZ0, PZ1), (g[1][a], g[2][a], g[1][2], g[2][2]))
d = next(p for p in P_ if 'Wood_Dark' in p[0] and abs(p[2][2]-KH) < .05 and p[1][0] < -.8); chk('kapi', (-KW/2, KW/2, 0, KH), (d[1][0], d[2][0], d[1][2], d[2][2]))
b = next(p for p in P_ if 'Stone_Trim' in p[0] and p[2][2] > 11 and p[1][2] < 9); chk('baca-ocak x', (FX+OC[0],), ((b[1][0]+b[2][0])/2,))
t = next(p for p in P_ if 'Stone_Wall' in p[0]); vs = [q.matrix_world @ v.co for q in coll(MAIN).objects for v in q.data.vertices]
lim = (t[2][0], t[2][1]); e = (max(abs(v.x) for v in vs), max(abs(v.y) for v in vs)); ok &= e[0] < lim[0] and e[1] < lim[1]; print('UYUM sinir: ic en dis nokta', [round(x, 2) for x in e], 'dis duvar yuzu', [round(x, 2) for x in lim])
print('UYUM SONUC', 'HEPSI TAMAM' if ok else 'SORUN VAR')
for q in new: # referans kopyada ic zemini orten yatay yuzler silinir (asil dosya degismez)
    if q.type == 'MESH':
        bm = bmesh.new(); bm.from_mesh(q.data); W = q.matrix_world; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_area() > 50 and abs((W.to_3x3() @ f.normal).z) > .9 and (W @ f.calc_center_median()).z < 3.6], context='FACES'); bm.to_mesh(q.data); bm.free()
def hideD(v): coll('Dis_Bina_Referans').hide_render = v; coll('Dis_Bina_Referans').hide_viewport = v
hideD(True)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = 1280, 720; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = .95
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'Han_Ici.blend'), compress=True)
if RENDER:
    pr = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try: pr.compute_device_type = t; pr.get_devices()
        except Exception: continue
        if any(d.type == t for d in pr.devices):
            for d in pr.devices: d.use = d.type == t
            sc.cycles.device = 'GPU'; print('GPU', t); break
    JOBS = [(k, False) for k in CAMS if 'all' in RENDER or k[0] in RENDER]+([(k, True) for k in CAMS if k[0] in '1245'] if 'manken' in RENDER else [])
    for k, MK in JOBS:
        hide(not MK); hideD(k[0] != '6')
        for n in ('Tavan', 'Kirisler', 'Avize'): bpy.data.objects[n].hide_render = k[0] == '5'
        sc.view_settings.exposure = 2.6 if k[0] == '6' else .95
        sc.camera = bpy.data.objects['Kamera_'+k]; sc.render.filepath = os.path.join(OUT, 'han_'+k+('_olcu' if MK else '')+'.png'); sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); print('RESIM', k)
