# SANCAK - ortak doku ve parca araclari (koy betikleri kullanir: kayra-koy.py ...)
# han-ici.py'deki doku ureticileri ve parca kurucu (O) buraya alindi; han-ici.py kendi kopyasini kullanmaya devam eder.
# Blender ekseni: Z yukari, parcanin onu -Y (oyunda +z). Olculer metre.
# Kullanim: import doku as D; D.basla(cikti_klasoru, tohum); ... D.O('Ad').box(...).done()
import bpy, bmesh, math, random, os
import numpy as np
from mathutils import Matrix, Vector, Euler

OUT = '.'; rng = np.random.default_rng(7)
def R(a, b): return random.uniform(a, b)
def basla(out, seed=7):
    global OUT, rng
    OUT = out; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(seed); random.seed(seed)

# ================= GURULTU =================
def vn(nx, ny, S):
    nx, ny = max(1, int(nx)), max(1, int(ny))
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
def cells(S, rows, cols, jx, jy, asp, warpk=4):
    """egri sirali tas dokusu: en yakin iki hucreye uzaklik + hucre numarasi (rows cift olmali)"""
    warp = 10*S/1024
    yy, xx = np.mgrid[0:S, 0:S].astype(float); xx += (fbm(6, S, 4)-.5)*warp*warpk; yy += (fbm(6, S, 4)-.5)*warp*warpk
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

# ================= ORTAK DOKULAR =================
def tex_wood(S=512, base=(.30, .19, .105)):
    g = .42*vn(2, 40, S)+.3*vn(3, 120, S)+.28*fbm(4, S, 4, 1, 4); cr = (vn(4, 100, S) < .07)*1.
    img = np.array(base)*(.45+1.1*g[..., None])*(1-.6*cr[..., None])
    for _ in range(5): # budak
        cx, cy, r = R(0, S), R(0, S), R(6, 13); yy, xx = np.mgrid[0:S, 0:S]
        dx = (xx-cx+S/2) % S-S/2; dy = (yy-cy+S/2) % S-S/2; d = np.sqrt((dx/2.1)**2+dy**2)
        k = np.exp(-(d/r)**2); img = lerp(img, np.array(base)*.28, k*(.6+.4*np.sin(d*1.5)))
    return np.clip(img, 0, 1)
def tex_planks(S=512, n=6, base=(.27, .175, .10)):
    """yan yana tahtalar (damar u boyunca)"""
    w = tex_wood(S, base); out = np.zeros_like(w); ph = S//n
    for i in range(n):
        out[i*ph:(i+1)*ph] = np.roll(w, int(R(0, S)), 1)[i*ph:(i+1)*ph]*R(.7, 1.15)
        j = int(R(0, S-4)); out[i*ph:(i+1)*ph, j:j+3] *= .25
    y = np.arange(S) % ph; e = np.minimum(y, ph-1-y); out *= (.18+.82*ss(e.astype(float), 0, 4))[:, None, None]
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

# ================= KAYIT =================
def srgb(a): return np.where(a <= .0031308, a*12.92, 1.055*np.clip(a, 1e-6, 1)**(1/2.4)-.055)
def save(name, a, data=False, q=84):
    S0, S1 = a.shape[0], a.shape[1]; im = bpy.data.images.new(name+'_g', S1, S0)
    px = np.ones((S0, S1, 4), np.float32); px[..., :3] = a if data else srgb(a); im.pixels.foreach_set(px.ravel())
    p = os.path.join(OUT, name+'.jpg'); im.filepath_raw = p; im.file_format = 'JPEG'; im.save(quality=q); bpy.data.images.remove(im)
    im = bpy.data.images.load(p); im.name = name
    if data: im.colorspace_settings.name = 'Non-Color'
    im.pack(); return im
def normal(h, k):
    dx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*k; dy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k
    l = np.sqrt(dx*dx+dy*dy+1); return np.stack([-dx/l, -dy/l, 1/l], -1)*.5+.5

# ================= MALZEME =================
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

# ================= PARCA KURUCU =================
COLS = {}
def coll(n, parent=None):
    if n not in COLS: COLS[n] = bpy.data.collections.new(n); (parent or bpy.context.scene.collection).children.link(COLS[n])
    return COLS[n]
I4 = Matrix.Identity(4)
def T(x=0, y=0, z=0, rx=0, ry=0, rz=0): return Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz)).to_matrix().to_4x4()
class O:
    """tek nesne: icine kutu, silindir, torna parcalari eklenir; done() ile sahneye girer.
    with o.at(x, y, z, rz): ... -> icindeki parcalar o yerel eksende"""
    def __init__(s, name, pos=(0, 0, 0), rz=0., col='Kit'):
        s.name = name; s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new('UVMap'); s.mats = []; s.T = I4; s.pos = pos; s.rz = rz; s.col = col; s.M = T(*pos, rz=rz); s.stack = []
    def at(s, x=0, y=0, z=0, rz=0.):
        o = s
        class C:
            def __enter__(c): o.stack.append(o.T); o.T = o.T @ T(x, y, z, rz=rz)
            def __exit__(c, *a): o.T = o.stack.pop()
        return C()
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
    def bx(s, x0, x1, y0, y1, z0, z1, m, **k): return s.box((x0+x1)/2, (y0+y1)/2, (z0+z1)/2, x1-x0, y1-y0, z1-z0, m, **k)
    def poly(s, verts, faces, m, uvs=None, local=False):
        vs = [s.bm.verts.new(v) for v in verts]; fs = [s.bm.faces.new([vs[i] for i in f]) for f in faces]
        if uvs:
            for f, u in zip(fs, uvs):
                for l, q in zip(f.loops, u): l[s.uv].uv = q
        return s.fin(fs, m, I4, None, not local, uvf=bool(uvs))
    def card(s, p, a, b, m, two=False, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
        """p kose, a ve b kenar vektorleri: dortgen (iki yuzlu): kapi yuzu, hali, bayrak"""
        p, a, b = Vector(p), Vector(a), Vector(b); P = [p, p+a, p+a+b, p+b]; f = [(0, 1, 2, 3)]; u = [list(uv)]
        if two: P = P+[q.copy() for q in P]; f.append((7, 6, 5, 4)); u.append(list(uv)[::-1])
        return s.poly(P, f, m, u, local=True)
    def lathe(s, x, y, z, prof, m, seg=10, rot=None, smooth=True, sq=(1, 1), jit=0., uo=None, rep=None, cap=False):
        """profil (yaricap, yukseklik) z ekseni cevresinde dondurulur. uo: u kaymasi (desenli seritte 0); rep: cevre boyunca tekrar"""
        k = SCALE[m.name]; rings = []; fs = []; L = T(x, y, z) @ (rot if rot is not None else I4); ln = [0.]
        for a, b in zip(prof, prof[1:]): ln.append(ln[-1]+math.hypot(a[0]-b[0], a[1]-b[1]))
        rep = rep or max(1, round(2*math.pi*max(p[0] for p in prof)/k)); ou = R(0, 9) if uo is None else uo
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
        if cap and len(rings[-1]) > 2:
            f = s.bm.faces.new(rings[-1]); fs.append(f)
            for l in f.loops: l[s.uv].uv = (l.vert.co.x/k, l.vert.co.y/k)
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
def tris(ob): return sum(len(p.vertices)-2 for p in ob.data.polygons)
