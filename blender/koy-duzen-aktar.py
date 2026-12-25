# SANCAK - KOY YERLESIMLERINI OYUNA AKTARMA
# Calistirma: blender -b --factory-startup -P blender/koy-duzen-aktar.py
# Her Koy_<Kultur>.blend dosyasinin 'Duzen' (ornek koy) koleksiyonundaki parca kopyalarini okur, src/js/02x-koy-duzenleri.js dosyasina yazar.
# Oyun ekseni: x = Blender x, z = -Blender y, donus (y ekseni) = Blender z donusu. Parca dizisi (x >= 150) ve onizleme mankenleri alinmaz.
import bpy, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = {}
for K in ('Kayra', 'Safarid', 'Arion', 'Severia', 'Valen'):
    bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'Koy_'+K+'.blend'))
    kit = {o.data.name for o in bpy.data.collections['Kit'].objects if o.type == 'MESH'}
    L, T = [], []
    for o in bpy.data.collections['Duzen'].objects:
        if o.type != 'MESH' or o.location.x >= 150: continue
        n = o.data.name.split('.')[0]
        r = [round(o.location.x, 2), round(-o.location.y, 2), round(o.rotation_euler.z % (2*math.pi), 3)]
        s = round(o.scale.x, 2)
        if s != 1: r.append(s)
        if n in kit: L.append([n[len(K)+1:]]+r)
        elif n.startswith('Agac_'): T.append([n]+r)
    L.sort(key=lambda a: (a[0], a[1], a[2])); OUT[K] = {'p': L, 't': T}
    print(K, len(L), 'parca', len(T), 'agac')
js = '// 1.86.0: KOY GEZINTISI YERLESIMLERI — blender/koy-duzen-aktar.py uretir, elle duzenlenmez.\n'
js += '// Her kultur: p: [parca, x, z, donus, (olcek)] (parca adi Koy_<Kultur>.glb icinde <Kultur>_<ad>), t: agaclar (Prop_Agaclar). Koy meydaninin ortasi (0, 0); giris yolu +z yonunden gelir.\n'
js += 'const KOY_DUZEN = ' + json.dumps(OUT, separators=(',', ':')) + ';\n'
open(os.path.join(ROOT, 'src', 'js', '02x-koy-duzenleri.js'), 'w', encoding='utf-8').write(js)
print('YAZILDI', len(js), 'karakter')
