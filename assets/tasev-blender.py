import bpy, bmesh, math, random, sys, os
import numpy as np
from mathutils import Matrix, Vector, Euler
try: OUT
except NameError: OUT = sys.argv[sys.argv.index('--')+1]
try: LIVE
except NameError: LIVE = False
rng = np.random.default_rng(11); random.seed(5)
os.makedirs(OUT + '/tex', exist_ok=True)
sc = bpy.context.scene
if not LIVE:
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    COL = sc.collection
else:
    old = bpy.data.collections.get('Sancak_Tas_Ev')
    if old:
        for o in list(old.objects): bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(old)
    COL = bpy.data.collections.new('Sancak_Tas_Ev'); sc.collection.children.link(COL)

# ================= DOKULAR (numpy, dikissiz tekrarlanir) =================
def vn(nx, ny, S):
    g = rng.random((ny, nx))
    xs = np.arange(S)*nx/S; ys = np.arange(S)*ny/S
    x0 = np.floor(xs).astype(int); y0 = np.floor(ys).astype(int)
    fx = xs-x0; fy = ys-y0; fx = fx*fx*(3-2*fx); fy = fy*fy*(3-2*fy)
    x1 = (x0+1) % nx; y1 = (y0+1) % ny
    a = g[np.ix_(y0, x0)]; b = g[np.ix_(y0, x1)]; c = g[np.ix_(y1, x0)]; d = g[np.ix_(y1, x1)]
    t = a*(1-fx)[None, :]+b*fx[None, :]; u = c*(1-fx)[None, :]+d*fx[None, :]
    return t*(1-fy)[:, None]+u*fy[:, None]
def fbm(n, S, octs=5, ax=1.0, ay=1.0):
    t = np.zeros((S, S)); amp = 1.0; tot = 0.0
    for k in range(octs):
        t += amp*vn(max(1, int(n*ax*2**k)), max(1, int(n*ay*2**k)), S); tot += amp; amp *= 0.5
    return t/tot
def sstep(x, a, b):
    t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def lerp(a, b, t): return a*(1-t[..., None]) + b*t[..., None]

def tex_stone(S=512):
    img = np.zeros((S, S, 3)); mort = np.array([0.17, 0.16, 0.14]); img[:] = mort
    nz = fbm(7, S, 5); y = 0
    while y < S:
        h = int(rng.integers(52, 86))
        if S-y < 64: h = S-y
        sh = int(rng.integers(0, S)); xs = []; cur = 0
        while cur < S:
            w = int(rng.integers(90, 175))
            if S-cur-w < 90: w = S-cur
            xs.append((cur, w)); cur += w
        row = np.zeros((h, S, 3)); row[:] = mort
        for bx, w in xs:
            hh = h-4; ww = w-5
            if hh < 8 or ww < 8: continue
            yy, xx = np.mgrid[0:hh, 0:ww]
            d = np.minimum(np.minimum(xx, ww-1-xx), np.minimum(yy, hh-1-yy)).astype(float)
            d = d + (rng.random((hh, ww))-0.5)*2.2
            shade = np.clip(d/10.0, 0, 1)**0.55
            base = np.array([0.43, 0.40, 0.35])*rng.uniform(0.72, 1.22)*np.array([1.0, rng.uniform(.95, 1.03), rng.uniform(.88, 1.02)])
            n = nz[y:y+hh, bx:bx+ww]
            col = base[None, None, :]*(0.55+0.75*n[..., None])*(0.62+0.38*shade[..., None])
            mask = (d > 1.2)[..., None]
            row[2:2+hh, bx+2:bx+2+ww] = np.where(mask, col, row[2:2+hh, bx+2:bx+2+ww])
        img[y:y+h] = np.roll(row, sh, axis=1); y += h
    moss = sstep(fbm(3, S, 4), 0.58, 0.78)
    img = lerp(img, np.array([0.22, 0.30, 0.12])*(0.7+0.6*fbm(20, S, 3))[..., None], moss*0.55)
    img *= (0.93+0.14*rng.random((S, S, 1)))
    return np.clip(img, 0, 1)

def tex_plaster(S=512):
    a = fbm(3, S, 5); b = fbm(9, S, 4); st = fbm(5, S, 3, ax=3.0, ay=0.25)
    cream = np.array([0.82, 0.74, 0.55]); ochre = np.array([0.62, 0.50, 0.28]); dirty = np.array([0.40, 0.36, 0.24])
    img = lerp(np.broadcast_to(cream, (S, S, 3)).copy(), np.broadcast_to(ochre, (S, S, 3)).copy(), sstep(a, 0.40, 0.68))
    img = lerp(img, np.broadcast_to(dirty, (S, S, 3)).copy(), sstep(st, 0.55, 0.85)*0.45)
    img *= (0.88+0.24*b[..., None]); img *= (0.95+0.1*rng.random((S, S, 1)))
    return np.clip(img, 0, 1)

def tex_wood(S=512, base=(0.20, 0.125, 0.07)):
    g = 0.5*vn(2, 44, S)+0.3*vn(3, 110, S)+0.2*fbm(4, S, 3)
    crack = (vn(3, 90, S) < 0.07)*1.0
    img = np.array(base)[None, None, :]*(0.55+0.9*g[..., None])*(1-0.6*crack[..., None])
    w = sstep(fbm(3, S, 4), 0.55, 0.8)
    img = lerp(img, np.array([0.30, 0.28, 0.20])*np.ones((S, S, 3)), w*0.25)
    return np.clip(img*(0.94+0.12*rng.random((S, S, 1))), 0, 1)

def tex_shingle(S=512):
    rows = 8; rh = S//rows; cw = S//8
    pal = [(0.36, 0.27, 0.17), (0.30, 0.27, 0.19), (0.42, 0.33, 0.21), (0.26, 0.22, 0.16), (0.34, 0.30, 0.20), (0.45, 0.36, 0.25)]
    img = np.zeros((S, S, 3)); wear = fbm(10, S, 4)
    for r in range(rows):
        off = (cw//2 if r % 2 else 0) + int(rng.integers(-6, 7))
        row = np.zeros((rh, S, 3))
        for c in range(8):
            col = np.array(pal[int(rng.integers(0, len(pal)))])*rng.uniform(0.8, 1.15)
            x0 = c*cw; yy = np.arange(rh)[:, None]/rh
            grad = 0.65+0.55*yy
            blk = np.ones((rh, cw, 3))*col[None, None, :]*grad[..., None]
            blk[-3:, :, :] *= 0.25; blk[:, -2:, :] *= 0.3; blk[:, :1, :] *= 0.5
            row[:, x0:x0+cw] = blk
        img[r*rh:(r+1)*rh] = np.roll(row, off, axis=1)
    img *= (0.7+0.6*wear[..., None])
    moss = sstep(fbm(3, S, 5), 0.52, 0.72)
    img = lerp(img, np.array([0.26, 0.34, 0.12])*(0.6+0.8*fbm(18, S, 3))[..., None], moss*0.8)
    img *= (0.92+0.16*rng.random((S, S, 1)))
    return np.clip(img, 0, 1)

def tex_plank(S=512):
    img = np.zeros((S, S, 3)); n = 6; pw = S//n; g = 0.6*vn(2, 60, S)+0.4*fbm(5, S, 3)
    for i in range(n):
        c = np.array([0.30, 0.17, 0.09])*rng.uniform(0.75, 1.2)
        blk = c[None, None, :]*(0.6+0.8*g[:, i*pw:(i+1)*pw][..., None]); blk[:, :3] *= 0.25
        img[:, i*pw:(i+1)*pw] = blk
    return np.clip(img, 0, 1)

def save_tex(name, arr):
    S = arr.shape[0]; img = bpy.data.images.new(name, S, S, alpha=False)
    rgba = np.ones((S, S, 4), dtype=np.float32); rgba[..., :3] = arr
    img.pixels.foreach_set(rgba.ravel()); img.filepath_raw = OUT + '/tex/' + name + '.png'; img.file_format = 'PNG'; img.save()
    return img

MAT = {}; TILE = {}
def mat_tex(name, img, rough=0.95, tile=2.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
    nt.links.new(t.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough
    MAT[name] = m; TILE[name] = tile
def mat_flat(name, col, rough=0.9, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    MAT[name] = m; TILE[name] = 2.0
mat_tex('tas', save_tex('tas', tex_stone()), 0.95, 2.2)
mat_tex('siva', save_tex('siva', tex_plaster()), 0.95, 2.6)
mat_tex('ahsap', save_tex('ahsap', tex_wood()), 0.85, 1.6)
mat_tex('cati', save_tex('cati', tex_shingle()), 0.9, 2.0)
mat_tex('kapi', save_tex('kapi', tex_plank()), 0.85, 1.4)
mat_flat('tas2', (0.50, 0.47, 0.40), 0.95)
mat_flat('cam', (0.04, 0.06, 0.08), 0.15)
mat_flat('kepenk', (0.13, 0.25, 0.20), 0.85)
mat_flat('metal', (0.10, 0.10, 0.11), 0.5, 0.6)

# ================= GEOMETRI =================
OBJS = []
def assign_uv(bm, tile):
    uvl = bm.loops.layers.uv.verify(); bm.normal_update()
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            c = l.vert.co
            uv = (c.y, c.z) if ax == 0 else ((c.x, c.z) if ax == 1 else (c.x, c.y))
            l[uvl].uv = (uv[0]/tile, uv[1]/tile)
def finish(bm, m, T, uv='w'):
    tile = TILE[m]
    if uv == 'l': assign_uv(bm, tile)
    bmesh.ops.transform(bm, matrix=T, verts=bm.verts)
    if uv == 'w': assign_uv(bm, tile)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(m); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(m, me); COL.objects.link(o); me.materials.append(MAT[m]); OBJS.append(o); return o
def box(c, s, m, rot=(0, 0, 0), M=None, uv='w'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co.x *= s[0]; v.co.y *= s[1]; v.co.z *= s[2]
    T = (M if M is not None else Matrix.Identity(4)) @ Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()
    return finish(bm, m, T, uv)
def cyl(c, r1, r2, depth, m, rot=(0, 0, 0), seg=14, M=None):
    bm = bmesh.new(); h = depth/2
    a = [bm.verts.new((r1*math.cos(2*math.pi*i/seg), r1*math.sin(2*math.pi*i/seg), -h)) for i in range(seg)]
    b = [bm.verts.new((r2*math.cos(2*math.pi*i/seg), r2*math.sin(2*math.pi*i/seg), h)) for i in range(seg)]
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(seg):
        j = (i+1) % seg; bm.faces.new((a[i], a[j], b[j], b[i]))
    T = (M if M is not None else Matrix.Identity(4)) @ Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()
    return finish(bm, m, T)
def tri(pts, x0, x1, m, M=None):      # (y,z) ucgen/cokgen, x boyunca uzar
    bm = bmesh.new()
    a = [bm.verts.new((x0, y, z)) for y, z in pts]; b = [bm.verts.new((x1, y, z)) for y, z in pts]
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(len(a)):
        j = (i+1) % len(a); bm.faces.new((a[i], a[j], b[j], b[i]))
    return finish(bm, m, M if M is not None else Matrix.Identity(4))

def S3(ax, du, dd, dz): return (du, dd, dz) if ax == 'x' else (dd, du, dz)
def P3(ax, u, p, d, z): return (u, p+d, z) if ax == 'x' else (p+d, u, z)
def seg(ax, p, d, u0, z0, u1, z1, t=0.13, th=0.13, m='ahsap'):
    ln = math.hypot(u1-u0, z1-z0); ang = math.atan2(z1-z0, u1-u0)
    c = P3(ax, (u0+u1)/2, p, d, (z0+z1)/2)
    if ax == 'x': box(c, (ln, th, t), m, (0, -ang, 0))
    else: box(c, (th, ln, t), m, (ang, 0, 0))
def timber(ax, p, n, u0, u1, z0, z1, step=1.6, t=0.15, braces=True):
    d = n*0.07; L = u1-u0; k = max(2, int(round(L/step)))
    seg(ax, p, d, u0, z1-t/2, u1, z1-t/2, t); seg(ax, p, d, u0, z0+t/2, u1, z0+t/2, t)
    pos = [u0+L*i/k for i in range(k+1)]
    for u in pos: seg(ax, p, d, u, z0, u, z1, t)
    mid = (z0+z1)/2
    seg(ax, p, d, u0, mid, u1, mid, t*0.8)
    for i in range(k):
        ua, ub = pos[i], pos[i+1]
        if i % 2 == 0: seg(ax, p, d, ua+t/2, z0+t, ub-t/2, mid-t/2, t*0.85); seg(ax, p, d, ua+t/2, z1-t, ub-t/2, mid+t/2, t*0.85)
        else: seg(ax, p, d, ub-t/2, z0+t, ua+t/2, mid-t/2, t*0.85); seg(ax, p, d, ub-t/2, z1-t, ua+t/2, mid+t/2, t*0.85)
def window(ax, p, n, u, z, w=0.85, h=1.05, shut=True):
    box(P3(ax, u, p, n*0.05, z), S3(ax, w+0.24, 0.12, h+0.24), 'ahsap')
    box(P3(ax, u, p, n*0.10, z), S3(ax, w, 0.08, h), 'cam')
    box(P3(ax, u, p, n*0.15, z), S3(ax, 0.05, 0.05, h), 'ahsap'); box(P3(ax, u, p, n*0.15, z), S3(ax, w, 0.05, 0.05), 'ahsap')
    box(P3(ax, u, p, n*0.14, z-h/2-0.14), S3(ax, w+0.4, 0.3, 0.08), 'ahsap')
    if shut:
        for s in (-1, 1): box(P3(ax, u+s*(w/2+0.27), p, n*0.10, z), S3(ax, 0.42, 0.06, h+0.14), 'kepenk')
def arch(ax, p, n, u, zb, w, h, m_in, m_out='tas2', depth=0.1):
    def prof(ww, hh):
        r = ww/2; zc = zb+hh
        pts = [(u-r, zb), (u+r, zb)]
        for i in range(1, 12): a = math.pi*i/12; pts.append((u+r*math.cos(a), zc+r*math.sin(a)))
        pts.append((u-r, zc)); pts = pts[:2] + pts[2:]
        return pts
    def one(ww, hh, d, m, th):
        r = ww/2; zc = zb+hh
        pts = [(u-r, zb), (u+r, zb), (u+r, zc)] + [(u+r*math.cos(math.pi*i/12), zc+r*math.sin(math.pi*i/12)) for i in range(1, 12)] + [(u-r, zc)]
        x0 = p+n*d-th/2; x1 = p+n*d+th/2
        M = Matrix.Identity(4) if ax == 'y' else Matrix(((0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))
        tri(pts, x0, x1, m, M)
    one(w+0.55, h+0.28-0.275*0, 0.03, m_out, 0.14)
    one(w, h, 0.08, m_in, 0.10)
def roof(cx, cy, L, half, zE, zR, rz, ov=0.5, ovr=0.5, gables=True):
    ang = math.atan2(zR-zE, half); Mb = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(rz, 4, 'Z')
    Lr = L+2*ovr; reach = half+ov; ln = reach/math.cos(ang)+0.05; tn = math.tan(ang)
    for s in (-1, 1):
        c = (0, s*reach/2, zR - tn*reach/2 + 0.03)
        box(c, (Lr, ln, 0.16), 'cati', (-s*ang, 0, 0), Mb, 'l')
        for e in (-1, 1):
            box((e*(Lr/2-0.02), s*reach/2, zR - tn*reach/2 + 0.12), (0.09, ln+0.02, 0.26), 'ahsap', (-s*ang, 0, 0), Mb, 'l')
    box((0, 0, zR+0.1), (Lr+0.05, 0.32, 0.18), 'ahsap', M=Mb)
    if gables:
        for e in (-1, 1): tri([(-half, zE-0.02), (half, zE-0.02), (0, zR-0.06)], e*(L/2)-0.06, e*(L/2)+0.06, 'siva', Mb)

# ---- ana yapı A (zirve Y boyunca), kanat B (zirve X boyunca) ----
ZG = 2.7; ZU0, ZU1 = 2.95, 5.4
Axs = (-3.1, 3.1); Ays = (-3.2, 3.2)
box((0, 0, ZG/2), (6.2, 6.4, ZG), 'tas')
box((4.85, 1.3, ZG/2), (3.5, 3.8, ZG), 'tas')
# ust kat (cikmali): A
UAx = (-3.4, 3.4); UAy = (-3.65, 3.2)
box(((UAx[0]+UAx[1])/2, (UAy[0]+UAy[1])/2, (ZG+ZU0)/2+0.02), (6.8+0.1, 6.85+0.1, ZU0-ZG+0.05), 'ahsap')
box(((UAx[0]+UAx[1])/2, (UAy[0]+UAy[1])/2, (ZU0+ZU1)/2), (6.8, 6.85, ZU1-ZU0), 'siva')
UBx = (3.3, 6.9); UBy = (-0.9, 3.5); ZB1 = 5.0
box(((UBx[0]+UBx[1])/2, (UBy[0]+UBy[1])/2, (ZG+ZU0)/2+0.02), (3.6+0.1, 4.4+0.1, ZU0-ZG+0.05), 'ahsap')
box(((UBx[0]+UBx[1])/2, (UBy[0]+UBy[1])/2, (ZU0+ZB1)/2), (3.6, 4.4, ZB1-ZU0), 'siva')
# iskeletler
timber('x', UAy[0]-0.0, -1, UAx[0], UAx[1], ZU0, ZU1, 1.7)
timber('x', UAy[1], 1, UAx[0], UAx[1], ZU0, ZU1, 1.7)
timber('y', UAx[0], -1, UAy[0], UAy[1], ZU0, ZU1, 1.7)
timber('y', UAx[1], 1, UAy[0], UAy[1], ZU0, ZU1, 1.7)
timber('y', UBx[1], 1, UBy[0], UBy[1], ZU0, ZB1, 1.6)
timber('x', UBy[0], -1, UBx[0], UBx[1], ZU0, ZB1, 1.6)
timber('x', UBy[1], 1, UBx[0], UBx[1], ZU0, ZB1, 1.6)
# ciklar
roof(0, (UAy[0]+UAy[1])/2, 6.85, 3.4, ZU1, 8.4, math.pi/2, 0.5, 0.55)
roof((3.4+6.9)/2, (UBy[0]+UBy[1])/2, 3.5, 2.2, ZB1, 7.0, 0.0, 0.5, 0.45)
# on alin (A) ahsap iskelet
pf = UAy[0]-0.08
seg('x', pf, 0, 0, ZU1, 0, 8.15, 0.16); seg('x', pf, 0, -2.3, 6.4, 2.3, 6.4, 0.14)
seg('x', pf, 0, -2.3, ZU1+0.05, -0.2, 6.35, 0.13); seg('x', pf, 0, 2.3, ZU1+0.05, 0.2, 6.35, 0.13)
seg('x', pf, 0, -1.2, 6.45, -0.15, 7.6, 0.12); seg('x', pf, 0, 1.2, 6.45, 0.15, 7.6, 0.12)
window('x', pf+0.02, -1, 0.0, 7.0, 0.55, 0.7, False)
# B alin
pe = 6.9+0.08
seg('y', pe, 0, UBy[0]+0.1, ZB1, (UBy[0]+UBy[1])/2, 6.85, 0.14); seg('y', pe, 0, UBy[1]-0.1, ZB1, (UBy[0]+UBy[1])/2, 6.85, 0.14)
# pencereler: ust kat
for u in (-2.3, -0.5): window('x', UAy[0], -1, u, 4.2)
window('x', UAy[1], 1, -1.5, 4.2); window('x', UAy[1], 1, 1.5, 4.2)
window('y', UAx[0], -1, -0.6, 4.2); window('y', UAx[0], -1, 1.8, 4.2)
window('x', UBy[0], -1, 5.1, 3.85, 0.8, 0.95); window('x', UBy[1], 1, 5.1, 3.85, 0.8, 0.95)
window('y', UBx[1], 1, 0.6, 3.85, 0.8, 0.95); window('y', UBx[1], 1, 2.2, 3.85, 0.8, 0.95)
# zemin kat: kemerli pencere ve kapilar
yf = -3.2
arch('x', yf, -1, 1.7, 0.75, 1.0, 1.0, 'cam')
box((1.7, yf-0.18, 0.75-0.05), (1.6, 0.32, 0.12), 'tas2')
arch('x', yf, -1, -1.5, 0.12, 1.15, 1.95, 'kapi')
for i in range(2): box((-1.5, yf-0.35-0.3*i, 0.1+0.06*(1-i)), (1.7-0.2*i, 0.6, 0.2+0.12*(1-i)), 'tas')
box((-1.1, yf-0.17, 1.1), (0.07, 0.06, 0.07), 'metal')
arch('y', Axs[0], -1, 0.2, 0.9, 0.8, 0.95, 'cam')
arch('y', Axs[0], -1, 2.2, 0.9, 0.8, 0.95, 'cam')
arch('x', Ays[1], 1, 0.0, 0.9, 0.9, 1.0, 'cam')
arch('y', 6.6, 1, 1.2, 0.12, 0.95, 1.8, 'kapi')
# on direkler (cikmayi tasir) ve payandalar
for x in (-3.2, 0.2, 3.2):
    box((x, UAy[0]+0.18, ZG/2), (0.24, 0.24, ZG), 'ahsap')
for x in (-3.2, 0.2, 3.2):
    for s in (-1, 1):
        if x-0.0 and not (x == -3.2 and s == -1):
            seg('y', x+s*0.0, 0, 0, 0, 0, 0, 0.001) if False else None
    box((x, UAy[0]+0.18, ZG-0.08), (0.9, 0.2, 0.2), 'ahsap')   # baslik kirisi
    box((x-0.35, UAy[0]+0.18, ZG-0.4), (0.12, 0.16, 0.7), 'ahsap', (0, 0, 0)); 
# on yuz: ahsap tekerlek
rw = 0.6; wc = (1.9, UAy[0]-0.1, 4.2*0+4.25)
bpy.ops.mesh.primitive_torus_add(major_radius=rw, minor_radius=0.06, major_segments=20, minor_segments=6, location=wc, rotation=(math.pi/2, 0, 0))
tor = bpy.context.object; tor.data.materials.append(MAT['ahsap']); [c.objects.unlink(tor) for c in tor.users_collection]; COL.objects.link(tor); OBJS.append(tor)
for k in range(8):
    a = k*math.pi/4
    box((wc[0]+math.cos(a)*rw/2, wc[1], wc[2]+math.sin(a)*rw/2), (rw, 0.07, 0.07), 'ahsap', (0, -a, 0))
cyl(wc, 0.1, 0.1, 0.18, 'ahsap', (math.pi/2, 0, 0))
# yan siperlik (sol): duvara yaslanir, dis uc dikmelere oturur
ang = math.radians(14); reach = 1.6; zw = 2.50; zo = zw - reach*math.tan(ang)   # duvar ucu / dis uc (alt yuz)
for s in (-1, 1): box((-4.65, s*1.5, (zo-0.2)/2), (0.16, 0.16, zo-0.2), 'ahsap')            # dikmeler
box((-4.65, 0, zo-0.1), (0.2, 3.3, 0.2), 'ahsap')                                           # dis kiris (uzerine cati oturur)
box((-3.12, 0, zw-0.02), (0.14, 3.3, 0.16), 'ahsap')                                        # duvar kirisi
ln = reach/math.cos(ang)+0.12
box((-(3.1+reach/2)-0.0, 0, (zw+zo)/2+0.09), (ln, 3.4, 0.14), 'cati', (0, -ang, 0), None, 'l')   # cati: duvar tarafi yukarda
for s in (-1, 1): box((-3.9, s*1.5, (zw+zo)/2-0.12), (0.1, 0.1, 0.5), 'ahsap', (0, -ang-math.radians(35), 0))  # payanda
# baca
box((-1.3, 1.6, 7.9), (0.95, 0.95, 3.4), 'tas'); box((-1.3, 1.6, 9.66), (1.15, 1.15, 0.18), 'tas2'); box((-1.3, 1.6, 9.78), (0.6, 0.6, 0.08), 'cam')
# varil, sandik, tekerlek
def varil(x, y):
    cyl((x, y, 0.23), 0.30, 0.40, 0.46, 'ahsap'); cyl((x, y, 0.69), 0.40, 0.30, 0.46, 'ahsap')
    for z, r in ((0.12, 0.34), (0.46, 0.415), (0.80, 0.34)): cyl((x, y, z), r+0.01, r+0.01, 0.05, 'metal')
varil(0.6, -4.5); varil(1.4, -4.4); varil(-3.9, -4.0)
def sandik(x, y, z=0.0, s=0.8):
    box((x, y, z+s/2), (s, s, s), 'kapi')
    for dx in (-1, 1):
        for dy in (-1, 1): box((x+dx*(s/2-0.03), y+dy*(s/2-0.03), z+s/2), (0.07, 0.07, s+0.02), 'ahsap')
sandik(-3.2, -4.4); sandik(-3.2, -4.4, 0.8, 0.62); sandik(3.6, -4.1)
box((3.9, -3.9, 0.45), (0.9, 0.1, 0.9), 'ahsap', (0.3, 0.0, 0.0))
# ---- malzemeye gore birlestir ----
for o in bpy.context.selected_objects: o.select_set(False)
bym = {}
for o in OBJS: bym.setdefault(o.data.materials[0].name, []).append(o)
FINAL = []
for mn, lst in bym.items():
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in lst: o.select_set(True)
    bpy.context.view_layer.objects.active = lst[0]; bpy.ops.object.join(); j = bpy.context.object; j.name = 'tasev_'+mn; FINAL.append(j)
tris = 0
for o in FINAL: o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
bpy.ops.object.select_all(action='DESELECT')

if not LIVE:
    bpy.ops.mesh.primitive_plane_add(size=70, location=(0, 0, 0)); g = bpy.context.object; g.name = 'ZEMIN'
    gm = bpy.data.materials.new('cim'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.17, 0.26, 0.08, 1); g.data.materials.append(gm)
    bpy.ops.object.light_add(type='SUN', location=(8, -6, 12)); s = bpy.context.object
    s.data.energy = 4.0; s.rotation_euler = (math.radians(52), 0, math.radians(-30)); s.data.angle = math.radians(2)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.55, 0.70, 0.90, 1); bg.inputs[1].default_value = 1.0
    bpy.ops.object.camera_add(location=(-9.5, -16.0, 6.2)); cam = bpy.context.object; sc.camera = cam
    d = bpy.data.objects.new('t', None); sc.collection.objects.link(d); d.location = (1.2, 0, 3.8)
    c = cam.constraints.new('TRACK_TO'); c.target = d; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'; cam.data.lens = 34
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 40; sc.cycles.use_denoising = True
    sc.render.resolution_x = 1200; sc.render.resolution_y = 800
    sc.render.filepath = os.path.join(OUT, 'tasev1.png'); bpy.ops.render.render(write_still=True)
    cam.location = (14.0, -11.0, 6.0); d.location = (2.2, 0.5, 3.8); sc.render.filepath = os.path.join(OUT, 'tasev2.png'); bpy.ops.render.render(write_still=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in FINAL: o.select_set(True)
    try:
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'tasev.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=80)
    except TypeError:
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'tasev.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
print('NESNE', len(FINAL), 'UCGEN', tris)
