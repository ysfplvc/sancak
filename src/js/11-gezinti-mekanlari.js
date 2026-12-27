// ---------- 1.36.10: GEZİNTİ MEKÂNLARI (DEMİRCİ, PAZAR, HAN, LONCA, ARENA) VE CANLI ŞEHİR ----------
// Yalnız gezintide görünür. Konumlar avlunun boş köşeleri: yollara, merdiven diplerine, kuyulara ve evlere değmez (yerel koordinat).
// ex/ez: girişte Eylem'in çıktığı nokta; an: örsün yeri; gs: arena kapısının yönü (+x / -x)
const VENUES = {
  // 1.47.12: büyütülmüş şehir. Girişten sonra sağda (-x) arena (kapısı ana caddeye bakar), solda (+x) han, demirci, pazar ve lonca.
  // mdl: Blender modeli kullanılır (yoksa eski çizim). Pazarda dört tezgâh (ortadaki ikisinde satıcı).
  t: [
    { id: 'market', n: 'Şehir Pazarı', ic: '⚖️', x: 38, z: 30, hx: 8.2, hz: 1.2, ex: 38, ez: 33.4, sp: 1.65, mdl: 1 },
    { id: 'smithy', n: 'Demirci Dükkânı', ic: '⚒️', x: 19, z: 47, hx: 3.7, hz: 5.9, ex: 13.8, ez: 45.4, an: [14.2, 50.2], w: 5.4, d: 3.0, mdl: 1 },
    { id: 'tavern', n: 'Altın Kadeh Hanı', ic: '🍺', x: 20, z: 31, hx: 7.0, hz: 8.6, ex: 11.6, ez: 31, mdl: 1 },
    { id: 'guild', n: 'Tüccar ve Savaşçı Loncası', ic: '🏛️', x: 35, z: 57, hx: 7.2, hz: 9.0, ex: 26.3, ez: 57, mdl: 1 }, // 1.62.0: lonca binası modeli
    { id: 'arena', n: 'Şehir Arenası', ic: '⚔️', x: -32, z: 47, hx: 18.2, hz: 21.9, ex: -11.6, ez: 47, gs: 1, gw: 2.2, mdl: 1 } // 1.62.0: büyük arena (36 x 44 m)
  ],
  // 1.47.17: kale de şehirdeki yapılarla (aynı modeller, aynı ölçüler); kale büyütüldü. Solda arena ve pazar, sağda han ve demirci.
  c: [
    { id: 'market', n: 'İkmal Pazarı', ic: '⚖️', x: 16, z: 29, hx: 8.2, hz: 1.2, ex: 16, ez: 32.4, sp: 1.65, mdl: 1 },
    { id: 'smithy', n: 'Kale Demircisi', ic: '⚒️', x: 22, z: 52, hx: 3.7, hz: 5.9, ex: 16.8, ez: 50.4, an: [17.2, 55.2], w: 5.4, d: 3.0, mdl: 1 },
    { id: 'tavern', n: 'Garnizon Hanı', ic: '🍺', x: 40, z: 36, hx: 7.0, hz: 8.6, ex: 31.6, ez: 36, mdl: 1 },
    { id: 'arena', n: 'Talim Arenası', ic: '⚔️', x: -38, z: 47, hx: 18.2, hz: 21.9, ex: -17.4, ez: 47, gs: 1, gw: 2.2, mdl: 1 } // 1.62.0: kalede de büyük arena
  ]
};
// 1.63.0: avlu düzenleyicisinde taşınan mekânlar (giriş, örs birlikte kayar)
const VENUES_BASE = JSON.parse(JSON.stringify(VENUES));
function sgVenuesApply(ck) {
  const A = AVLU[ck] && AVLU[ck].v;
  VENUES[ck] = VENUES_BASE[ck].map(b => {
    const v = JSON.parse(JSON.stringify(b)), p = A && A[b.id]; if (!p) return v;
    // 1.64.0: dörtte bir tur dönüş (p[2]); pazar ve arena yalnız yarım tur döner (tezgâhlar ve kapı yönü)
    const q = ((p[2] || 0) % 4 + 4) % 4, rot = (ox, oz) => q === 1 ? [oz, -ox] : q === 2 ? [-ox, -oz] : q === 3 ? [-oz, ox] : [ox, oz];
    const e = rot(b.ex - b.x, b.ez - b.z); v.x = p[0]; v.z = p[1]; v.ex = p[0] + e[0]; v.ez = p[1] + e[1];
    if (v.an) { const a = rot(b.an[0] - b.x, b.an[1] - b.z); v.an = [p[0] + a[0], p[1] + a[1]]; }
    if (q & 1) [v.hx, v.hz] = [v.hz, v.hx]; if (v.gs && q === 2) v.gs = -v.gs; v.q = q;
    return v;
  });
}
sgVenuesApply('t'); sgVenuesApply('c');
let walkVenueGroup = null, walkVenues = [], walkLife = null, venueOpen = '', venueTimer = 0;
// gbHouse'un baca yeri (dönüşe göre): dumanın çıktığı nokta
function gbChimney(x, z, w, d, h, ry, two) {
  const ov = two ? Math.min(0.35, w * 0.08) : 0, W2 = w + ov * 2, D2 = d + ov * 2, rise = Math.min((W2 + 0.9) * 0.29, 2.4);
  const lx = W2 * 0.22, lz = D2 * 0.28, c = Math.cos(ry), sn = Math.sin(ry);
  return { x: x + lx * c + lz * sn, y: h + rise + 1.1, z: z - lx * sn + lz * c };
}
function buildWalkVenues(city) {
  clearWalkVenues();
  const list = VENUES[city ? 't' : 'c'], B = GB(), torches = [], smoke = [], anvils = [], vob = [], mods = [], extra = []; // mods: 1.47.11 Blender modelleri; extra: hazır mesh'ler
  const torch = (x, z) => {
    if (MODELS.Prop_Torch_Stand) { mods.push(['Prop_Torch_Stand', x, z, 0, 1]); torches.push({ x, y: modelBox('Prop_Torch_Stand').max.y + 0.12, z }); return; }
    B.add('wood', CYL(0.06, 0.08, 2.1, 6), x, 1.05, z); B.add('dark', CYL(0.12, 0.07, 0.26, 6), x, 2.18, z); torches.push({ x, y: 2.42, z });
  };
  for (const v of list) {
    walkVenues.push(v);
    const side = Math.abs(v.ez - v.z) > Math.abs(v.ex - v.x) ? 'z' : 'x'; // giriş hangi yüzde
    if (v.id !== 'arena') vob.push([v.x, v.z, v.hx, v.hz, 'b']);
    const M = v.mdl && { smithy: 'City_Blacksmith', tavern: 'City_Tavern', guild: MODELS.City_Guildhall ? 'City_Guildhall' : 'City_Tavern', arena: 'City_Arena_4x' }[v.id]; // 1.62.0: lonca binası, büyük arena
    if (M && MODELS[M]) { // 1.47.12: Blender yapısı; kapısı girişe (ex, ez) bakar
      const ry = side === 'x' ? Math.sign(v.ex - v.x) * Math.PI / 2 : (v.ez > v.z ? 0 : Math.PI);
      const r2 = v.id === 'arena' ? v.gs * Math.PI / 2 : ry, b = modelBox(M), ox = (b.max.x + b.min.x) / 2, oz = (b.max.z + b.min.z) / 2; // 1.47.13: modelin merkez kayması düzeltilir (kutu v.x, v.z'de ortalanır)
      mods.push([M, v.x - ox * Math.cos(r2) - oz * Math.sin(r2), v.z + ox * Math.sin(r2) - oz * Math.cos(r2), r2, 1, v.id === 'arena' ? /^Mat_(Arena_Sand|Stone_Floor)$/ : null]);
      if (v.id === 'arena') { // 1.47.13: arenanın düz kum levhası yerine sahnenin toprak zemini (dövüş izli, kenarı yumuşak)
        const fl = new THREE.Mesh(GPLANE(v.hx * 2 - 1.2, v.hz * 2 - 0.6, 10), mat.arenaFloor || (mat.arenaFloor = Object.assign(mat.mud.clone(), { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 }))); fl.position.set(v.x, 0.035, v.z); fl.receiveShadow = true; fl.userData.arenaFloor = 1; extra.push(fl);
      }
      if (v.id === 'guild' && MODELS.Prop_Notice_Board) { const sx = Math.sign(v.ex - v.x) || 1; mods.push(['Prop_Notice_Board', v.x + sx * (v.hx + 0.7), v.z + 4.2, sx * Math.PI / 2, 1]); } // lonca ilan panosu kapının yanında
      if (v.id === 'smithy') { // örs dükkânın önünde: demirci orada çalışır
        B.add('beam', CYL(0.3, 0.34, 0.5, 8), v.an[0], 0.25, v.an[1]); B.add('steelDark', BOX(0.62, 0.22, 0.26), v.an[0], 0.6, v.an[1]);
        B.add('steelDark', CONE(0.12, 0.34, 6), v.an[0] + 0.45, 0.6, v.an[1], 0, 0, -Math.PI / 2); anvils.push({ x: v.an[0], z: v.an[1] });
      }
      if (v.id === 'arena') {
        const hw = v.hx, hd = v.hz, gx = v.x + v.gs * hw, cx = v.x - v.gs * hw, gw = v.gw || 1.3;
        vob.push([v.x, v.z - hd, hw, 0.2, 'f'], [v.x, v.z + hd, hw, 0.2, 'f'], [cx, v.z, 0.2, hd, 'f'],
          [gx, v.z - (hd + gw) / 2, 0.2, (hd - gw) / 2, 'f'], [gx, v.z + (hd + gw) / 2, 0.2, (hd - gw) / 2, 'f'], [v.x, v.z, hw + 0.1, hd + 0.1, 'A']);
        torch(gx + v.gs * 0.5, v.z - gw - 0.9); torch(gx + v.gs * 0.5, v.z + gw + 0.9);
        continue;
      }
    } else if (v.id === 'smithy') { // açık önlü demirhane: arkada bacalı dükkân, önde taş ocak, örs, su fıçısı, silah rafı
      const hz0 = v.z - 0.9;
      gbHouse(B, v.x, hz0, v.w, v.d, 3.3, Math.PI, { ch: 1, roof: 'roofH' });
      smoke.push(gbChimney(v.x, hz0, v.w, v.d, 3.3, Math.PI, 0));
      const fz = v.an[1] - 0.25, fx = v.x - v.w * 0.32;
      B.add('stoneTD', SBOX(1.3, 1.0, 1.1), fx, 0.5, fz);                     // taş ocak
      B.add('stoneT', SBOX(0.7, 1.5, 0.6), fx, 1.75, fz - 0.25);             // ocak bacası
      B.add('dark', BOX(0.95, 0.12, 0.75), fx, 1.06, fz);                    // kömür
      B.add('leather', BOX(0.5, 0.3, 0.7), fx + 0.85, 0.75, fz - 0.1, 0, 0, 0.5); // körük
      B.add('beam', CYL(0.3, 0.34, 0.5, 8), v.an[0], 0.25, v.an[1]);       // örs kütüğü
      B.add('steelDark', BOX(0.62, 0.22, 0.26), v.an[0], 0.6, v.an[1]);    // örs
      B.add('steelDark', CONE(0.12, 0.34, 6), v.an[0] + 0.45, 0.6, v.an[1], 0, 0, -Math.PI / 2); // örs boynuzu
      B.add('wood', CYL(0.33, 0.33, 0.7, 8), v.x + v.w * 0.4, 0.35, fz);   // su fıçısı
      B.add('beam', BOX(0.12, 1.5, 1.4), v.x + v.w / 2 - 0.1, 0.75, hz0 + v.d / 2 + 0.25); // silah rafı
      for (let k = -1; k <= 1; k++) B.add('metal', BOX(0.03, 1.0, 0.06), v.x + v.w / 2 - 0.02, 0.85, hz0 + v.d / 2 + 0.25 + k * 0.4);
      anvils.push({ x: v.an[0], z: v.an[1] });
      torches.push({ x: fx, y: 1.25, z: fz, fire: 1 }); // ocak ateşi
    } else if (v.id === 'market') { // iki renkli tenteli iki tezgâh, kasalar, çuvallar, meyve, terazi
      const stalls = city ? ['Prop_Market_Stall_A', 'Prop_Market_Stall_C'] : ['Prop_Market_Stall_B', 'Prop_Market_Stall_D'];
      if (stalls.every(k => MODELS[k])) { // 1.47.11: Blender tezgâhları (önleri müşteriye, girişe bakar)
        const ry = Math.sign(v.ez - v.z) >= 0 ? 0 : Math.PI;
        [-1, 1].forEach((k, i) => { const b = modelBox(stalls[i]), tw = v.sp * 2 - 0.35; mods.push([stalls[i], v.x + k * v.sp, v.z, ry, Math.min(1, (tw + 0.3) / (b.max.x - b.min.x))]); });
        if (v.mdl) [['Prop_Market_Stall_B', -6.5], ['Prop_Market_Stall_D', 6.5]].forEach(([k, o]) => MODELS[k] && mods.push([k, v.x + o, v.z, ry, 1])); // 1.47.12: şehir pazarında iki tezgâh daha
      } else
      for (const [k, rm] of [[-1, 'roofRed'], [1, 'roofBlue']]) {
        const tx = v.x + k * v.sp, tw = v.sp * 2 - 0.35;
        B.add('plank', BOX(tw, 0.12, 1.1), tx, 0.95, v.z);
        for (const sx of [-1, 1]) for (const sz of [-0.5, 0.5]) B.add('wood', BOX(0.1, 2.25, 0.1), tx + sx * (tw / 2 - 0.08), 1.12, v.z + sz);
        B.add(rm, BOX(tw + 0.2, 0.06, 1.6), tx, 2.22, v.z + 0.1, 0.22);       // eğimli tente
        B.add('wood', BOX(0.55, 0.38, 0.5), tx - tw * 0.25, 1.2, v.z);        // kasa
        B.add('thatch', SPH(0.3), tx + tw * 0.22, 1.2, v.z, 0, 0, 0, 1.1, 0.85, 1);
        for (let a = 0; a < 5; a++) B.add(k < 0 ? 'roofRed' : 'gold', SPH(0.08), tx - tw * 0.25 + (a - 2) * 0.12, 1.45, v.z + (a % 2) * 0.1); // meyve
        B.add('wood', BOX(0.6, 0.55, 0.6), tx + tw * 0.3, 0.28, v.z - 0.9);   // arkada yedek kasa
      }
      if (!mods.some(m => m[0].startsWith('Prop_Market'))) { B.add('gold', CYL(0.03, 0.05, 0.45, 6), v.x - v.sp, 1.24, v.z + 0.3); B.add('gold', BOX(0.45, 0.03, 0.03), v.x - v.sp, 1.44, v.z + 0.3); } // terazi
    } else if (v.id === 'tavern') { // iki katlı han, asılı kadeh tabelası, kapı önünde fıçı
      const ry = side === 'z' ? Math.PI : Math.PI / 2, w = side === 'z' ? 6.2 : 5.2, d = side === 'z' ? 4.0 : 4.2;
      gbHouse(B, v.x, v.z, w, d, 5.2, ry, { two: 1, ch: 1, roof: 'roofH' });
      smoke.push(gbChimney(v.x, v.z, w, d, 5.2, ry, 1));
      if (side === 'z') { const fz = v.z + d / 2 + 0.38; B.add('beam', BOX(0.08, 0.08, 0.9), v.x - 2.0, 2.95, fz); B.add('gold', BOX(0.7, 0.55, 0.06), v.x - 2.0, 2.55, fz + 0.38); gbBarrel(B, v.x + 2.4, v.z + d / 2 + 0.2, 1); }
      else { const fx = v.x - d / 2 - 0.38; B.add('beam', BOX(0.9, 0.08, 0.08), fx, 2.95, v.z + 1.6); B.add('gold', BOX(0.06, 0.55, 0.7), fx - 0.38, 2.55, v.z + 1.6); gbBarrel(B, v.x - d / 2 - 0.2, v.z - 2.0, 1); }
    } else if (v.id === 'guild') { // taş kaideli iki katlı lonca, kapıda sancaklar, yanında ilan panosu
      const sx = Math.sign(v.ex - v.x) || 1; // 1.47.12: kapı girişin yanında (+x ya da -x)
      gbHouse(B, v.x, v.z, 6.4, 4.8, 5.0, -sx * Math.PI / 2, { two: 1, st: 1, roof: 'roofH' });
      const fx = v.x + sx * 2.4;
      for (const oz of [-1.5, 1.5]) B.add('team', BOX(0.05, 1.5, 0.6), fx + sx * 0.38, 3.35, v.z + oz);
      if (MODELS.Prop_Notice_Board) mods.push(['Prop_Notice_Board', fx + sx * 0.15, v.z + 2.55, sx * Math.PI / 2, 1]); // 1.47.11: Blender ilan panosu (yüzü dışarı)
      else { B.add('beam', BOX(0.12, 1.7, 1.35), fx + sx * 0.05, 1.05, v.z + 2.55); B.add('canvas', BOX(0.05, 0.85, 1.05), fx + sx * 0.13, 1.35, v.z + 2.55); } // pano ve ilanlar
    } else if (v.id === 'arena') { // kum zemin, çit (kapı aralığı ile), köşelerde bayraklı direkler
      const hw = v.hx, hd = v.hz, gx = v.x + v.gs * hw, cx = v.x - v.gs * hw;
      B.add('sand', GPLANE(hw * 2 - 0.3, hd * 2 - 0.3, 4), v.x, 0.1, v.z);
      gbFence(B, v.x - hw, v.z - hd, v.x + hw, v.z - hd); gbFence(B, v.x - hw, v.z + hd, v.x + hw, v.z + hd);
      gbFence(B, cx, v.z - hd, cx, v.z + hd);
      gbFence(B, gx, v.z - hd, gx, v.z - (v.gw || 1.3)); gbFence(B, gx, v.z + (v.gw || 1.3), gx, v.z + hd);
      vob.push([v.x, v.z - hd, hw, 0.2, 'f'], [v.x, v.z + hd, hw, 0.2, 'f'], [cx, v.z, 0.2, hd, 'f'],
        [gx, v.z - (hd + 1.3) / 2, 0.2, (hd - 1.3) / 2, 'f'], [gx, v.z + (hd + 1.3) / 2, 0.2, (hd - 1.3) / 2, 'f'], [v.x, v.z, hw + 0.1, hd + 0.1, 'A']);
      for (const sx of [-hw, hw]) for (const sz of [-hd, hd]) {
        B.add('beam', CYL(0.1, 0.13, 2.9, 6), v.x + sx, 1.45, v.z + sz);
        B.add(sx * v.gs > 0 ? 'roofRed' : 'roofBlue', BOX(0.05, 0.6, 0.8), v.x + sx, 2.5, v.z + sz + (sz > 0 ? -0.43 : 0.43));
      }
      for (const oz of [-1.3, 1.3]) B.add('beam', CYL(0.12, 0.14, 2.6, 6), gx, 1.3, v.z + oz); // kapı dikmeleri
      B.add('beam', BOX(0.14, 0.2, 2.9), gx, 2.6, v.z);                                         // kapı kirişi
      torch(gx + v.gs * 0.5, v.z - 1.75); torch(gx + v.gs * 0.5, v.z + 1.75);
      continue;
    }
    // girişin yanında bir meşale
    if (side === 'z') torch(v.ex + 1.9, v.z + Math.sign(v.ez - v.z) * (v.hz + 0.45));
    else torch(v.x + Math.sign(v.ex - v.x) * (v.hx + 0.45), v.ez - 1.9);
  }
  { const v = salVenue(city); if (v) walkVenues.push(v); } // 2.0.0: iç hisarın kapısı (salon)
  torch(-3.8, SG.WZ + SG.WT + 5.0); torch(3.8, SG.WZ + SG.WT + 5.0); // kapı meydanı
  gbFresh('walkVen' + (city ? 'T' : 'C')); // 1.64.0: taşınan mekânlar eski yerinde çizilmesin
  const g = B.build('walkVen' + (city ? 'T' : 'C'), k => k === 'sand' ? (mat.sandA || (mat.sandA = new THREE.MeshStandardMaterial({ color: 0xc8a468, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }))) : mat[k]);
  g.userData.city = city;
  for (const [k, x, z, ry, s, skip] of mods) {
    if (!walkModel(g, k, x, z, ry, s) || !skip) continue;
    const m = g.children[g.children.length - 1]; for (const c of [...m.children]) if (skip.test(c.material.name || '')) m.remove(c); // 1.47.13: modelin istenmeyen parçası (arena kumu)
  }
  for (const e of extra) g.add(e);
  // alevler ve bacadan tüten duman (yalnız görüntü)
  const fm = new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0.92, depthWrite: false });
  const fl = torches.map(t => { const m = new THREE.Mesh(CONE(t.fire ? 0.3 : 0.1, t.fire ? 0.45 : 0.34, 6), fm); m.position.set(t.x, t.y, t.z); g.add(m); return m; });
  const sm = new THREE.MeshBasicMaterial({ color: 0x5b5650, transparent: true, opacity: 0.38, depthWrite: false });
  const puffs = [];
  for (const s of smoke) for (let k = 0; k < 6; k++) { const q = new THREE.Mesh(SPH(1), sm); q.userData.s = s; q.userData.ph = k / 6; g.add(q); puffs.push(q); }
  walkLife = { torches, fl, puffs, anvils, emT: 0 };
  walkVenueGroup = g; siegeDecorGroup.add(g);
  SG.vob = vob;
}
function clearWalkVenues() {
  if (walkVenueGroup) siegeDecorGroup.remove(walkVenueGroup);
  walkVenueGroup = null; walkVenues = []; walkLife = null; SG.vob = null;
  if (venueOpen) closeVenue();
}
// Görüntü tarafı (ev sahibi ve misafir): meşale titremesi, kıvılcım, baca dumanı, örsten sıçrayan kıvılcım
function animWalkLife(dt, ulist) {
  const L = walkLife; if (!L) return;
  const t = performance.now() * 0.001;
  L.fl.forEach((m, i) => { const k = 0.85 + Math.sin(t * 11 + i * 1.7) * 0.12 + Math.sin(t * 23 + i) * 0.06; m.scale.set(k, k * 1.1, k); });
  if ((L.emT -= dt) <= 0) { L.emT = 0.25; const tc = L.torches[Math.floor(Math.random() * L.torches.length)]; if (tc) burst('f', tc.x, tc.y + 0.2, tc.z * siegeState.sw, 1); }
  for (const q of L.puffs) {
    const s = q.userData.s, a = ((t / 4.5 + q.userData.ph) % 1);
    q.position.set(s.x + Math.sin(t * 0.7 + q.userData.ph * 6) * 0.25 + a * 1.2, s.y + a * 5.5, s.z + a * 0.6);
    q.scale.setScalar(0.22 + a * 0.85);
  }
  for (const u of ulist) { // demirci çekici örse indirdiği an: kıvılcım ve kısık metal sesi
    if (u.troopKey !== 'civs' || u.dead) continue;
    const ph = smithPhase(u), hit = ph >= 0.7 && ph < 0.85;
    if (hit && !u._sp) {
      const an = L.anvils.find(a => Math.hypot(a.x - u.x, a.z - u.z * siegeState.sw) < 2);
      if (an) {
        burst('c', an.x, 0.78, an.z * siegeState.sw, 6);
        // 1.36.11: ses yalnız demirci tezgâhının birkaç metre yakınında duyulur; uzaklaştıkça yumuşakça azalır, ~9 m'de tamamen kesilir
        const me = myUnitNow(), d = me ? Math.hypot(me.x - an.x, me.z - an.z * siegeState.sw) : 99;
        const k = clamp(1 - (d - 2.5) / 6.5, 0, 1), vm = 0.3 * k * k;
        if (vm > 0.02) sfx('c', camera.position.x, camera.position.z, vm); // yön/uzaklık payı zaten oyuncuya göre hesaplandı (kamera konumu = tam ses)
      }
    }
    u._sp = hit;
  }
}
function syncWalkVenues(dt, ulist) {
  const S = siegeState, on = S.active && S.walk && !S.koy, city = !!SG.city; // 1.86.0: köyde şehir mekânları kurulmaz (köyün kendi kişileri var)
  if (on && (!walkVenueGroup || walkVenueGroup.userData.city !== city)) buildWalkVenues(city);
  else if (!on && walkVenueGroup) clearWalkVenues();
  if (walkVenueGroup) animWalkLife(dt, ulist);
  if (venueOpen && !(S.active && S.walk)) closeVenue();
}
// Mekânların esnafı ve canlı şehir: örs başında demirci, tezgâhta satıcı ve müşteri, han önünde sohbet, çuval taşıyan hamal
function spawnVenueLife(city) {
  const sw = siegeState.sw, cr = rng(city ? 977 : 577);
  const mk = (x, z, wy, work, key = 'civ', vw = 0) => {
    const u = newUnit(0, x, z * sw, { owner: 0, troopKey: key, role: 'inf', formIdx: 160 + units.length % 40 });
    Object.assign(u, { walkG: 1, civ: 1, shield: 0, work, wy, vw, plz: z }); u.yaw = u.aim = wy; return u;
  };
  for (const v of walkVenues) {
    if (v.id === 'smithy') mk(v.an[0], v.an[1] + 1.05, Math.PI, 1, 'civs', 1); // önlüklü, çekiçli demirci ustası
    else if (v.id === 'market') for (const k of [-1, 1]) {
      mk(v.x + k * v.sp, v.z - 0.95, 0, 2, cr() < 0.5 ? 'civf' : 'civ', 1);                 // satıcı
      mk(v.x + k * v.sp + (cr() - 0.5) * 0.6, v.z + v.hz + 0.5, Math.PI, 2, cr() < 0.5 ? 'civf' : 'civ'); // müşteri
    } else if (v.id === 'tavern') {
      const zside = Math.abs(v.ez - v.z) > Math.abs(v.ex - v.x), o = zside ? [1, 0] : [0, 1];
      const bx = v.ex + (zside ? 2.6 : 0), bz = v.ez + (zside ? 0 : 2.6);
      mk(bx - o[0] * 0.55, bz - o[1] * 0.55, Math.atan2(o[0], o[1]), 2); mk(bx + o[0] * 0.55, bz + o[1] * 0.55, Math.atan2(-o[0], -o[1]), 2, 'civf');
    }
  }
  let n = 0; for (const u of units) if (u.civ && u.gph && !u.carry && n < (city ? 3 : 2)) { u.carry = 1; u.troopKey = 'civ'; n++; } // hamallar yol ağında yük taşır
}
// demircinin çekiç döngüsü (ev sahibi ve misafirde aynı saatle): 0..0,6 kaldırır, 0,6..0,7 indirir, 0,7'de örse vurur
const smithPhase = u => (performance.now() * 0.00085 + u.id * 0.37) % 1;
// --- Eylem ve pencere ---
function walkVenueAt(u) {
  const S = siegeState;
  if (!S.active || !S.walk || S.arena || !u || u.dead || u.mounted || u.onWall || Math.abs(u.yOffset || 0) > 0.5) return null;
  const lz = u.z * S.sw;
  for (const v of walkVenues) if (Math.hypot(u.x - v.ex, lz - v.ez) < 2.4) return v;
  const sm = walkVenues.find(v => v.id === 'smithy'); // demirci ustasının yanına gelince de dükkân açılır
  if (sm && Math.hypot(u.x - sm.an[0], lz - (sm.an[1] + 1.05)) < 2.2) return sm;
  return null;
}
const myUnitNow = () => mode === 'client' ? cUnits.get(myId) : units.find(u => u.id === myId);
const walkPlayersIn = () => { const L = mode === 'client' ? [...cUnits.values()] : units; return [0, 1].map(k => L.find(u => u.player === k && !u.dead)); };
function openVenue(id) {
  let m = $('venueModal');
  if (!m) {
    m = document.createElement('div'); m.id = 'venueModal'; m.className = 'screen hidden'; m.style.zIndex = '46';
    m.innerHTML = `<div class="card wide npc-dlg ven-dlg">${X_HTML}<div class="npc-top">
        <div class="npc-pic" id="venPic"><div class="npc-face" id="venFace"></div><div class="npc-tag"><b id="venWho"></b><span id="venTitle"></span></div></div>
        <div class="npc-say"><div class="npc-who" id="venSayWho"></div><div id="venSay" style="font-style:italic"></div><p class="sub" id="venSub" style="margin:8px 0 0;text-align:left"></p></div>
      </div>
      <div id="venBody" style="display:flex;flex-direction:column;gap:2px;margin-top:8px"></div></div>`;
    document.body.appendChild(m); X_DO.venueModal = closeVenue;
  }
  venueOpen = id; m.classList.remove('hidden'); renderVenue(); venuePortrait(); venueDo('story', id);
  clearInterval(venueTimer); venueTimer = setInterval(renderVenue, 600);
}
// 1.52.0: her mekânda konuşulan kişi (portre, adı ve ilk sözü)
const VENUE_PPL = {
  smithy: { n: 'Demirci Usta', t: 'civs', seed: 9, say: ['Örs soğumadan söyle, ne dövelim?', 'Kılıcın körelmiş; bir bileyle, yeni gibi olsun.'] },
  market: { n: 'Pazarcı', t: 'civ', seed: 6, say: ['Taze erzak, sağlam at, ucuz mal! Gel bak, komutan.', 'Pazarlık serbest, ama bugün fiyatlar iyi.'] },
  tavern: { n: 'Hancı', t: 'civb', seed: 2, say: ['Hoş geldin! Ateş sıcak, çorba kaynıyor.', 'Yorgun görünüyorsun komutan; bir kupa ister misin?'] },
  innmerc: { n: 'Paralı Asker', t: 'inf3', seed: 3, mrc: 1, say: ['Kılıcımız keskin, kesemiz boş. Altını göster, sancağının altına girelim komutan.'] },
  kahya: { n: 'Saray Kâhyası', t: 'civ', seed: 17, say: ['Salona hoş geldin, komutan. Kiminle görüşmek istersin?', 'Buradaki herkesi tanırım. Sor, söyleyeyim.'] }, // 2.0.0
  ziyafet: { n: 'Saray Kâhyası', t: 'civ', seed: 17, say: ['Konuklarımız gelecekse sofra dolu olmalı, efendim.', 'Yemek çeşidi ne kadar çoksa ziyafet o kadar konuşulur.'] },
  guild: { n: 'Lonca Kâhyası', t: 'civ', seed: 13, say: ['Lonca iş bilene iş verir. Kontrat mı arıyorsun?'] },
  arena: { n: 'Arena Ustası', t: 'inf2', seed: 5, say: ['Tahta kılıç da acıtır, ama kimse ölmez. Hazır mısın?'] }
};
function venuePortrait() {
  const P = VENUE_PPL[venueOpen]; if (!P) return;
  talkPortrait('venPic', { k: 'v_' + venueOpen, t: P.t, seed: P.seed, mrc: P.mrc });
}
function closeVenue() { npcClose(); venueOpen = ''; clearInterval(venueTimer); const m = $('venueModal'); if (m) m.classList.add('hidden'); }
const SMITH_STOCK = { t: ['w1', 'w2', 'w3', 'k1', 'k2', 'k3', 'a1', 'a2', 'a3', 'h1', 'h2', 'b0', 'b2', 'b4'], c: ['w1', 'w2', 'k1', 'k2', 'a1', 'a2', 'h1', 'b0', 'b2'] }; // 1.76.0: kalkan ve başlangıç teçhizatı da satılır
const upgCost = (sl, lv) => Math.round(smithP(sl, 140 + 110 * lv) * (1 - (PL(sl).smithDisc || 0))); // 1.68.0: demircinin sözü (bir kez)
const DRINK_COST = 30; // 1.75.0: handakilere içki (günde bir): ilişki +2, moral +3
const feastCost = p => Math.max(35, partyCount(p) * 3);
// 1.45: arena altını şimdilik kapalı (sınırsız tekrarla altın kasılıyordu); arena güncellemesinde yeniden düzenlenecek. Anahtarlar doğrulama için kalır.
const ARENA_PRIZE = { solo1: 0, solo3: 0, coopTeam: 0, coopPvp: 0, tour1: 0, tour2: 0, tour3: 0, talim: 0 }; // 1.54.0: turnuva turları (ödül turnuvada)
const prizeTxt = k => ARENA_PRIZE[k] ? `Ödül: ${ARENA_PRIZE[k]}🪙 + ` : "Ödül: ";
function renderVenue() {
  const m = $('venueModal'); if (!m || !venueOpen) return;
  const v = venueOpen === 'innmerc' ? { id: 'innmerc', ic: '🗡️', n: 'Paralı Askerler' } : SAL_VEN[venueOpen] || walkVenues.find(q => q.id === venueOpen); if (!v) return closeVenue();
  const sl = mySlot(), ps = PL(sl), p = worldState.parties[sl], eq = ps.eq || {}, up = ps.upg || {}, city = !!SG.city;
  const row = (title, note, btn) => `<div class="list-row"><div class="rh"><span><b>${title}</b>${note ? `<br><small style="opacity:.85">${note}</small>` : ''}</span>${btn}</div></div>`;
  const bt = (lab, act, arg, cls = 'btn xs primary', off = false) => off ? `<span style="opacity:.8;font-size:11px">${lab}</span>` : `<button class="${cls}" onclick="venueDo('${act}','${arg}')">${lab}</button>`;
  let sub = `Hazine: ${ps.gold}🪙`, h = '';
  if (v.id === 'smithy') {
    sub += ' · Kuşandığın teçhizatı usta işçilikle geliştir ya da yeni teçhizat al.';
    h += `<div class="sec-h">Kuşanılan teçhizatı geliştir (en çok +3)</div>`;
    for (const s of EQ_SLOTS) {
      const id = eq[s], it = ITEMS[id], lv = up[id] || 0, c = upgCost(sl, lv);
      const bonus = s === 'k' ? `seviye başına blok yorgunluğu −%4` : s === 'a' ? `seviye başına zırh +1, can +5` : s === 'h' ? `seviye başına hız ve çarpma +%4` : `seviye başına hasar +%4`;
      h += row(`${SLOT_NAMES[s]}: ${it ? it.n + (lv ? ' +' + lv : '') : EQ_BASE[s] || 'yok'}`, it ? `${itemDesc(it)} · ${bonus}` : EQ_BASE[s] ? 'Başlangıç eşyası geliştirilmez; aşağıdan daha iyisini al.' : 'Önce bu yuvaya bir teçhizat kuşan.',
        !it ? bt('—', '', '', '', true) : lv >= 3 ? bt('Tam ustalık', '', '', '', true) : bt(`Geliştir +${lv + 1} (${c}🪙)`, 'upg', s, 'btn xs primary', false));
    }
    h += `<div class="sec-h">Usta işi teçhizat</div>`;
    for (const id of SMITH_STOCK[city ? 't' : 'c']) { const it = ITEMS[id]; h += row(it.n, itemDesc(it), bt(`Satın al (${smithP(sl, it.p)}🪙)`, 'buy', id, 'btn xs')); }
    h += `<div class="sec-h">Silah türü (bir kez alınır, Teçhizat ekranından seçilir)</div>`;
    for (const k in WBUY) { const w = WBUY[k], c = smithP(sl, w.p); h += row(w.n, w.d, (ps.own || {})[k] ? bt('Sende var', '', '', '', true) : bt(`Satın al (${c}🪙)`, 'wbuy', k, 'btn xs', ps.gold < c)); }
  } else if (v.id === 'market') {
    const enc = worldState.activeEncounter || {}, st = SETTLEMENTS.find(x => x.id === enc.targetId);
    sub += ` · Erzak: ${ps.food} · Birlik: ${partyCount(p)}/${partyCap(sl)}`;
    if (st) { // 1.75.0: beş yiyecek (yerleşke ekranındaki pazarla aynı fiyatlar)
      const f = foodsOf(ps), rm = foodRoom(sl);
      h += `<div class="sec-h">Yiyecek</div><div class="tp-note" style="margin:0 0 4px">${foodVarTxt(ps)}.</div>`;
      for (const F of FOODS) h += row(`${F.ic} ${F.n} (${f[F.k]})`, '', `<span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">` + [5, 20].map(n => { const c = foodPrice(sl, st, F, n); return bt(`+${n} (${c}🪙)`, 'fb', `${F.k}:${n}`, 'btn xs primary', rm < n || ps.gold < c); }).join('') + bt(`−5 (+${foodSell(st, F, 5, sl)}🪙)`, 'fs', F.k + ':5', 'btn xs', f[F.k] < 5) + '</span>');
    }
    h += row('🐎 At tüccarı (+1 Acemi Atlı)', 'Pazardaki at tüccarından binekli nefer kirala.', bt(`Kirala (${priceOf(sl, 65)}🪙)`, 'cav', 1, 'btn xs'));
    if (st && st.type === 'city' && canEnter(sl, st) && !st.bs) {
      const g = plGoods(ps), used = goodsTotal(ps), cap = goodsCap(sl);
      h += `<div class="sec-h">Ticaret Malları · Yük: ${used}/${cap}</div>`;
      for (const tg of TRADE_GOODS) {
        const bp = goodBuyPrice(sl, st, tg.k), sp = goodSellPrice(sl, st, tg.k), hv = g[tg.k] || 0;
        const noBuy = used >= cap || ps.gold < bp, noSell = hv <= 0;
        const btns = `<span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">`
          + bt('+1', 'tbuy', `${tg.k}:1`, 'btn xs primary', noBuy)
          + bt('+10', 'tbuy', `${tg.k}:10`, 'btn xs primary', noBuy)
          + bt('−1', 'tsell', `${tg.k}:1`, 'btn xs', noSell)
          + bt('−10', 'tsell', `${tg.k}:10`, 'btn xs', noSell) + `</span>`;
        h += row(`${tg.ic} ${tg.n} (${hv})`, `Alış ${bp}🪙 · Satış ${sp}🪙`, btns);
      }
    }
  } else if (v.id === 'tavern') {
    sub += ` · Moral: %${Math.round(ps.morale)} · Ün: ${Math.round(ps.renown || 0)}`;
    h += stTavernRow(row, bt);
    { const st = SETTLEMENTS.find(x => x.id === (worldState.activeEncounter || {}).targetId), dn = ps.drk === (worldState.day || 0) + 1; // 1.75.0
      if (st) h += row('🍻 Handakilere içki ısmarla', `Günde bir: ${st.name} ile ilişki +2 (şimdi ${st.rel || 0}), moral +3.`, dn ? bt('Bugün ısmarladın', '', '', '', true) : bt(`Ismarla (${priceOf(sl, DRINK_COST)}🪙)`, 'drink', 1)); }
    h += washRow(sl, row, bt); // 1.95.0
    h += row('🍗 Askerlere han ziyafeti', 'Birlik morali +15.', bt(`Ziyafet (${feastCost(p)}🪙)`, 'feast', 1, 'btn xs primary', ps.morale >= 100));
    if (esrN(ps)) h += row('⛓️ Esirlerini sat', `Yanında ${esrN(ps)} esir var. Hancı işçi arayan birini tanıyor.`, `<button class="btn xs primary" onclick="openEsr()">Esirler</button>`); // 1.93.0
    h += row('🗡️ Kıdemli paralı askerler (2 Kıdemli Piyade)', 'Handa iş bekleyen deneyimli savaşçılar.', bt(`Kirala (${priceOf(sl, 190)}🪙)`, 'merc', 1, 'btn xs'));
    h += cmpTavernHtml(sl, (worldState.activeEncounter || {}).targetId ?? -1); // 1.48.0: handaki NPC'ler ve yoldaşlar
    h += `<div class="list-row"><b>🗣️ Hancıdan söylentiler</b><div style="font-size:11.5px;margin-top:4px;opacity:.9">${rumorTxt()}</div></div>`;
  } else if (v.id === 'innmerc') { // 1.50.0: han içinde askerin yanına gelince
    sub += ` · Birlik: ${partyCount(p)}/${partyCap(sl)}`;
    h += row('🗡️ 2 Kıdemli Piyade', 'Deneyimli savaşçılar; hemen birliğine katılır.', bt(`Kirala (${priceOf(sl, 190)}🪙)`, 'merc', 1, 'btn xs primary', partyCount(p) + 2 > partyCap(sl)));
  } else if (v.id === 'guild') {
    const wsid = (worldState.activeEncounter || {}).targetId;
    sub += ` · Klan kademesi: ${clanTier()} · Ün: ${Math.round(clanRen())}`;
    h += row('📜 Lonca kontratı', ps.task ? 'Elindeki görev: ' + taskText(ps.task) : openOffer(ps, 's', wsid) ? offerText(ps.tOf) : 'Eşkıya temizliği ya da sefer kontratı üstlen.', ps.task ? bt('Görev var', '', '', '', true) : openOffer(ps, 's', wsid) ? bt('Kabul et', 'tok', 1) + bt('Reddet', 'tno', 1, 'btn xs') : bt('Kontratı sor', 'task', 1));
    h += row('🏅 Lonca kasasına bağış (+5 ün)', 'Şehirde ününü artırır.', bt(`Bağış (${priceOf(sl, 150)}🪙)`, 'donate', 1, 'btn xs'));
  } else if (v.id === 'arena') {
    const pp = walkPlayersIn(), coop = mode !== 'solo' && !!(pp[0] && pp[1]) && isCoopConnected();
    sub = 'Tahta talim silahlarıyla dövüş. Canı biten bayılır, kalkıp arenadan çıkar; kimse ölmez. Kazanan silah ustalığı alır. Gerçek teçhizatın yerinde kalır.';
    { const nd = stNeedLes(), r = row('🪵 Silah talimi (kılıç ve kalkan dersi)', (nd ? '<b class="g">Görev:</b> ' : '') + 'Arena Ustası vuruş yönlerini, bloğu ve yönlü bloğu gösterir; sonunda kısa bir düello. Kılıç ve kalkan arenadan.', bt('Derse başla', 'arena', 'talim')); h += nd ? r + tourRow(sl, row, bt) : tourRow(sl, row, bt) + r; } // 1.54.0: turnuva; 1.76.0: talim
    h += row('🤺 Düello (1’e 1)', `Arena şampiyonuna karşı. ${prizeTxt("solo1")}silah ustalığı`, bt('Başla', 'arena', 'solo1'));
    h += row('🛡️ Grup talimi (sen + 2 muhafız, 3 gladyatöre karşı)', `${prizeTxt("solo3")}silah ustalığı`, bt('Başla', 'arena', 'solo3'));
    h += row(`🤝 Co-op düello: ${names[0]} ↔ ${names[1] || 'Müttefik'}`, `İki oyuncu karşı karşıya. ${ARENA_PRIZE.coopPvp ? "Kazanana " + ARENA_PRIZE.coopPvp + "🪙" : "Kazanan silah ustalığı alır"}`, bt(coop ? 'Düelloyu başlat' : '2P co-op gerekir', 'arena', 'coopPvp', 'btn xs info', !coop));
    h += row('👑 Co-op turnuva (2 oyuncu, 4 şampiyona karşı)', `${ARENA_PRIZE.coopTeam ? "Kişi başı " + ARENA_PRIZE.coopTeam + "🪙 + " : ""}Silah ustalığı kazanılır`, bt(coop ? 'Turnuvaya gir' : '2P co-op gerekir', 'arena', 'coopTeam', 'btn xs info', !coop));
  } else if (SAL_VEN[v.id]) [sub, h] = salVenHtml(v.id, sl, ps, row, bt); // 2.0.0: kâhya ve ziyafet hazırlığı
  else if (v.koy) [sub, h] = koyVenueHtml(v.id, sl, ps, row, bt); // 1.86.0: muhtar, köy tüccarı, gönüllüler
  if (!v.koy && !SAL_VEN[v.id]) h = casRow(v.id, sl, row, bt) + yoRow(v.id, sl, row, bt) + yhRow(v.id, sl, row) + h; // 1.97.0
  renderNpc();
  const P = VENUE_PPL[v.id] || { n: v.n, say: [''] };
  $('venTitle').textContent = v.n; $('venFace').textContent = v.ic; $('venWho').textContent = P.n; $('venSayWho').textContent = P.n + ':';
  if ($('venSay').dataset.v !== v.id) { $('venSay').dataset.v = v.id; $('venSay').textContent = '“' + P.say[Math.floor(Math.random() * P.say.length)] + '”'; }
  $('venSub').textContent = sub;
  const body = $('venBody'); if (body.dataset.h !== h) { body.dataset.h = h; body.innerHTML = h; }
}
function venueDo(act, arg) {
  if (act === 'arena') closeVenue();
  if (mode === 'client') send({ t: 'ven', a: act, g: arg }); else venueAct(0, act, arg);
  setTimeout(renderVenue, 120);
}
window.venueDo = venueDo;
// Ev sahibinde uygulanır (misafirinki 'ven' mesajıyla gelir); para ve kayıt burada güncellenir
function venueAct(slot, act, arg) {
  if (act === 'story') { if (gameState === 'battle' && siegeState.walk) stVenue(slot, String(arg).replace('!', ''), String(arg).endsWith('!')); return; } // 1.68.0
  if (act === 'inn') { if (gameState === 'battle' && siegeState.walk) innAct(slot, arg); return; } // 1.50.0: hana gir / çık / otur
  if (act === 'sal') { if (gameState === 'battle' && siegeState.walk && !siegeState.koy) innAct(slot, arg, IN_S); return; } // 2.0.0: salona gir / çık / otur
  if (act === 'zy') return zyAct(slot, String(arg)); // 2.0.0: ziyafet
  if (act === 'kv') { if (gameState === 'battle' && siegeState.koy) koyVenueAct(slot, arg); return; } // 1.86.0: köydeki kişilerle işlem
  const S = siegeState; if (gameState !== 'battle' || !S.walk || S.arena && act !== 'x') return;
  const ps = PL(slot), p = worldState.parties[slot], enc = worldState.activeEncounter || {}, s = SETTLEMENTS.find(x => x.id === enc.targetId);
  if (!p || !s) return;
  const local = (slot === 0 && mode !== 'client') || (slot === 1 && mode === 'client');
  const say = m => { if (local) showToast(m); else ev(['k', m]); };
  const pay = c => { if (ps.gold < c) { say('🪙 Altın yetmiyor.'); return false; } ps.gold -= c; return true; };
  const me = units.find(u => u.player === slot), city = s.type === 'city';
  if (act === 'gvc') return casAct(slot, s, String(arg), say); // 1.97.0: casus sorgusu
  if (act === 'yoc') return yoCity(slot, s, arg, say, pay);
  if (act === 'hire' || act === 'fire') { if (s.type !== 'village') cmpAct(slot, act, arg, say, pay, s); return; } // 1.48.0: yoldaş
  if (act === 'tbuy' || act === 'tsell') {
    const [gk, q] = String(arg || '').split(':');
    tradeGood(slot, s, gk, +q || 1, act === 'tbuy', say);
    return;
  }
  if (act === 'upg') {
    const id = (ps.eq || {})[arg], it = ITEMS[id]; ps.upg = ps.upg || {};
    const lv = ps.upg[id] || 0; if (!it || lv >= 3) return;
    const b = [eqv(slot, 'w', 'v'), eqv(slot, 'a', 'ar'), eqv(slot, 'a', 'hp')];
    if (!pay(upgCost(slot, lv))) return;
    ps.upg[id] = lv + 1; ps.smithDisc = 0;
    if (me) { // kuşanılı silah ve zırhın yeni değeri hemen işlenir
      me.baseDmg = Math.round(me.baseDmg * (1 + eqv(slot, 'w', 'v')) / (1 + b[0]));
      me.armor += eqv(slot, 'a', 'ar') - b[1]; const dh = eqv(slot, 'a', 'hp') - b[2]; me.max += dh; me.hp = Math.min(me.max, me.hp + dh);
    }
    say(`⚒️ ${it.n} +${lv + 1} oldu!`);
  } else if (act === 'buy') {
    const it = ITEMS[arg]; if (!it || !SMITH_STOCK[city ? 't' : 'c'].includes(arg)) return;
    if (!invRoom(slot)) return say('🎒 Çantan dolu: yeni eşyaya yer yok.');
    if (!pay(smithP(slot, it.p))) return;
    giveItem(slot, arg); say(`⚒️ ${it.n} alındı (çantada).`);
  } else if (act === 'wbuy') { // 1.76.0
    const w = WBUY[arg]; ps.own = ps.own || {}; if (!w || ps.own[arg] || !pay(smithP(slot, w.p))) return;
    ps.own[arg] = 1; say(`⚒️ ${w.n} alındı. 🎒 Teçhizat ekranından seç.`);
  } else if (act === 'fb' || act === 'fs') { const [k, n] = String(arg || '').split(':'); tradeFood(slot, s, k, +n || 5, act === 'fb', say); }
  else if (act === 'wash') { if (bloody(slot) && pay(WASH_COST)) { ps.bl = 0; say('⛲ Yıkandın, üstün başın temizlendi.'); } } // 1.95.0
  else if (act === 'tani') { const i = +arg; if (npcsAt(s.id).includes(i)) ps.kn = { ...(ps.kn || {}), ['c' + i]: [1, worldState.day || 0, s.id] }; }
  else if (act === 'drink') { // 1.75.0
    if (ps.drk === (worldState.day || 0) + 1) return say('🍻 Bugün zaten ısmarladın; yarın yine gel.');
    if (!pay(priceOf(slot, DRINK_COST))) return;
    ps.drk = (worldState.day || 0) + 1; addSRel(s, 2); ps.morale = Math.min(100, ps.morale + 3); say(`🍻 Handakilere içki ısmarladın: ${s.name} ile ilişki +2, moral +3.`);
  }
  else if (act === 'cav') {
    if (partyCount(p) >= partyCap(slot)) return say('👥 Birlik dolu.');
    if (!pay(priceOf(slot, 65))) return; p.roster.cav1 = (p.roster.cav1 || 0) + 1; say('🐎 1 Acemi Atlı birliğe katıldı.');
  } else if (act === 'feast') {
    if (ps.morale >= 100) return; if (!pay(feastCost(p))) return; ps.morale = clamp(ps.morale + 15, 10, 100); say('🍗 Ziyafet verildi, moral +15.');
  } else if (act === 'merc') {
    if (partyCount(p) + 2 > partyCap(slot)) return say('👥 Birlikte yer yok.');
    if (!pay(priceOf(slot, 190))) return; p.roster.inf3 = (p.roster.inf3 || 0) + 2; say('🗡️ 2 Kıdemli Piyade birliğe katıldı.');
  } else if (act === 'task') {
    if (!city) return; const err = offerTask(slot, 's', s.id, `${s.name} loncası`, s.owner, s); if (err) say(err);
  } else if (act === 'tok' || act === 'tno') { const e = answerTask(slot, act === 'tok'); if (e) say(e);
  } else if (act === 'donate') {
    if (!city || !pay(priceOf(slot, 150))) return; ps.renown = (ps.renown || 0) + 5; say('🏅 Lonca bağışı: +5 ün.');
  } else if (act === 'arena') { if (tourGate(slot, arg)) startArenaMatch(arg, slot); }
}
// --- Arena: tek kişilik ve 2P co-op. Kimse ölmez: canı biten "yenilir", yere düşer ve dövüşten çıkar ---
function startArenaMatch(sub, slot) {
  const S = siegeState, v = walkVenues.find(q => q.id === 'arena');
  if (gameState !== 'battle' || !S.walk || S.arena || !v || !(sub in ARENA_PRIZE)) return; // 1.47.13: ödül 0 olsa da maç başlar (eskiden 0 ödül maçı engelliyordu)
  const pp = [0, 1].map(k => units.find(u => u.player === k && !u.dead)), coop = sub.startsWith('coop');
  const who = coop ? pp : [pp[slot]];
  if (who.some(u => !u) || (coop && !isCoopConnected())) { ev(['k', '⚔️ Arena için iki oyuncunun da gezintide olması gerekir.']); return; }
  const sw = S.sw, A = { sub, t: 0, x: v.x, z: v.z, hx: v.hx - 0.55, hz: Math.min(v.hz - 0.55, 17.4), home: [] }; // 1.62.0: büyük arenada uçlardaki seyirci sundurmalarına girilmez
  // side +1: kapı tarafı (oyuncular), -1: karşı taraf. 1.62.0: büyük arenada dövüşçüler ortaya yakın başlar (en çok 8 m)
  const at = (side, off) => [v.x + v.gs * side * Math.min(v.hx - 1.5, 8), v.z + off];
  const face = x => x < v.x ? Math.PI / 2 : -Math.PI / 2;
  const put = (u, team, side, off) => {
    const [x, z] = at(side, off);
    Object.assign(u, { arena: 1, aOut: 0, team, x, z: z * sw, plz: z, yOffset: 0, sit: 0, onWall: 0, wz: 0, roof: 0, stair: 0, istair: 0, vx: 0, vz: 0, atk: 0, block: 0, stagger: 0, kdT: 0, rangedMode: 0, drawing: 0, drw: 0, sta: 100, hp: u.max, tgt: null });
    if (u.player >= 0) { u.gk = [u.wk, u.eqSh, u.spear]; if (sub === 'talim') { u.wk = 'w1'; u.spear = 0; } u.eqSh = u.wk !== 'w2' ? 1 : 0; u.shOff = 0; shSync(u); } // 1.76.0: arena tahta kalkanı ödünç verir
    u.yaw = u.aim = face(x);
  };
  const npc = (team, side, off, key, hm = 1) => {
    const [x, z] = at(side, off);
    const u = newUnit(team, x, z * sw, { owner: team ? 2 : slot, troopKey: key, role: 'inf', formIdx: 150 + units.length % 30 });
    u.hp = u.max = Math.round(u.max * hm); put(u, team, side, off); if (team && sub !== 'talim' && sub !== 'solo3') u.champ = 1; return u; // 1.93.0: şampiyonlar ara sıra karşı blok yapar
  };
  for (const u of who) { if (u.mounted) toggleMount(u); A.home.push([u.id, u.team]); }
  let msg;
  if (sub === 'talim') { put(who[0], 0, 0.35, 0); const t = npc(1, -0.35, 0, 'inf3'); t.max = t.hp = 400; lesStart(A, slot, t); msg = `🪵 Silah talimi: Arena Ustası ${names[slot]} ile çalışıyor.`; }
  else if (sub === 'coopPvp') { put(pp[0], 0, 1, 0); put(pp[1], 1, -1, 0); msg = `⚔️ Arena düellosu: ${names[0]} ↔ ${names[1]}!`; }
  else if (sub === 'coopTeam') {
    put(pp[0], 0, 1, -1.2); put(pp[1], 0, 1, 1.2);
    ['inf4', 'inf4', 'inf4', 'inf3'].forEach((k, i) => npc(1, -1, (i - 1.5) * 1.3, k, 1.15));
    msg = '👑 Co-op turnuva: 4 arena şampiyonunu yenin!';
  } else if (sub === 'solo3') {
    put(who[0], 0, 1, 0); npc(0, 1, -1.5, 'inf3'); npc(0, 1, 1.5, 'inf3');
    for (let i = 0; i < 3; i++) npc(1, -1, (i - 1) * 1.5, 'inf3');
    msg = `🛡️ Grup talimi: ${names[slot]} ve muhafızları gladyatörlere karşı!`;
  } else if (sub.startsWith('tour')) { // 1.54.0: turnuva turu
    const R = tourFoe(sub); put(who[0], 0, 1, 0); npc(1, -1, 0, R[2], R[3]); msg = `🏆 Turnuva: ${names[slot]}, ${R[1]} ile karşı karşıya!`;
  } else { put(who[0], 0, 1, 0); npc(1, -1, 0, 'inf4', 1.25); msg = `🤺 Arena düellosu: ${names[slot]} şampiyona karşı!`; }
  S.arena = A; ev(['k', msg]);
}
function stepArena(dt) {
  const A = siegeState.arena; if (!A) return;
  A.t += dt;
  if (units.some(u => u.aGone)) units = units.filter(u => !u.aGone); // kapıdan çıkan yenik arena dövüşçüleri sahneden ayrılır
  if (A.les && !A.fin && A.les.i < LES_DUEL) { A.t = 0; if (units.some(u => u.player === A.les.slot && u.arena && !u.dead)) return; }
  const live = k => units.some(u => u.arena && !u.dead && !u.aOut && u.team === k);
  if (A.fin) { if (A.t - A.fin.t >= ARENA_END_WAIT) endArenaMatch(A.fin.win); return; } // 1.47.14: sonuç yazısı okunsun diye bekler, sonra dışarı alır
  const a0 = live(0), a1 = live(1);
  if (a0 && a1 && A.t < 150) return;
  const win = a0 && !a1 ? 0 : !a0 && a1 ? 1 : -1, res = [null, null];
  for (const [id] of A.home) { const u = units.find(q => q.id === id); if (u && u.player >= 0) res[u.player] = win < 0 ? 'd' : (A.sub === 'coopPvp' ? u.team === win : win === 0) ? 'w' : 'l'; }
  if (A.les) res[A.les.slot] = 't' + (res[A.les.slot] === 'w' ? 'w' : 'l');
  A.fin = { win, t: A.t }; ev(['ab', res]);
}
// 1.47.14: arena sonucu ekranın ortasında büyük yazı (her oyuncu kendi sonucunu görür)
const ARENA_END_WAIT = 4;
function arenaBanner(r) {
  if (!r) return;
  let el = $('arenaBan');
  if (!el) { el = document.createElement('div'); el.id = 'arenaBan'; document.body.appendChild(el); }
  const T = { w: ['🏆 KAZANDIN!', 'Arena seni alkışlıyor. Silah ustalığın arttı.', '#f6d365'], l: ['⚔️ KAYBETTİN', 'Yine de biraz ustalık kazandın.', '#fc8181'], d: ['⚖️ BERABERE', 'Süre doldu.', '#e2e8f0'],
    tw: ['🪵 TALİM TAMAM', 'Ustayı da yendin!', '#f6d365'], tl: ['🪵 TALİM TAMAM', 'Usta bu kez kazandı ama ders bitti.', '#f6d365'] }[r];
  el.innerHTML = '<b style="color:' + T[2] + '">' + T[0] + '</b><span>' + T[1] + '</span>';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), ARENA_END_WAIT * 1000 + 600);
}
function arenaClamp(u) {
  const S = siegeState, A = S.arena; if (!A || !u.arena || u.dead || u.aOut > 1) return; // kapıya yürüyen / dışarı çıkmış yenikler sınırlandırılmaz
  const lz = clamp(u.z * S.sw, A.z - A.hz, A.z + A.hz); u.x = clamp(u.x, A.x - A.hx, A.x + A.hx); u.z = lz * S.sw; u.plz = lz;
}
// 1.36.11: yenilen (bayılan) dövüşçü: önce ~3,4 sn yerde yatar (kdT), sonra kalkıp kapıdan arena önüne yürür; AI'lar orada sahneden çıkar, oyuncu kontrolünü geri alır
function stepArenaOut(u, dt) {
  const S = siegeState, A = S.arena, v = walkVenues.find(q => q.id === 'arena');
  if (!A || !v) { u.aOut = 0; return; }
  if (u.aOut === 1) { u.aOut = 2; u.aS = 0; u.hp = Math.max(1, u.hp); }
  u.atk = 0; u.block = 0; u.tgt = null; u.qAtk = 0;
  if (u.aOut === 3) { // dışarıda
    if (u.player < 0) { u.vx = u.vz = 0; u.aGone = 1; }
    return;
  }
  const inx = v.x + v.gs * (v.hx - 1.0), lz = u.z * S.sw;
  if (!u.aS && Math.hypot(inx - u.x, v.z - lz) < 0.9) u.aS = 1; // kapının içine geldi: şimdi dışarı
  const tx = u.aS ? v.ex : inx, tz = u.aS ? v.ez : v.z;
  siegeMove(u, tx, tz, dt, 2.1);
  if (u.aS && Math.hypot(v.ex - u.x, v.ez - lz) < 0.9) { u.aOut = 3; u.vx = u.vz = 0; }
}
function endArenaMatch(win) {
  const S = siegeState, A = S.arena, v = walkVenues.find(q => q.id === 'arena'); S.arena = null;
  units = units.filter(u => !(u.arena && u.player < 0));
  const les = A.les ? lesEnd(A) : false;
  const pl = [];
  for (const [id, tm] of A.home) {
    const u = units.find(q => q.id === id); if (!u) continue;
    const wonIt = A.sub === 'coopPvp' ? u.team === win : win === 0;
    if (u.gk) { [u.wk, u.eqSh, u.spear] = u.gk; u.gk = null; u.shOff = 0; shSync(u); }
    Object.assign(u, { team: tm, arena: 0, aOut: 0, aS: 0, dead: 0, hp: u.max, sta: 100, atk: 0, block: 0, stagger: 0, kdT: 0, vx: 0, vz: 0, qAtk: 0 });
    if (v) { u.x = v.ex + v.gs * 0.3; const z = v.ez + (u.player ? 0.8 : -0.8); u.z = z * S.sw; u.plz = z; u.yaw = u.aim = Math.atan2(-v.gs, 0); } // arena girişinin hemen önü, arenaya bakar
    pl.push([u, wonIt]);
  }
  if (A.sub.startsWith('tour')) for (const [u, w] of pl) if (u.player >= 0) tourResult(u.player, win >= 0 && w); // 1.54.0: çekilme ve beraberlik de eler
  if (les) saveCampaign();
  if (A.les && win === -2) { ev(['k', les ? '🪵 Talim bitti.' : '🏃 Talimi yarıda bıraktın; istediğinde yeniden başlayabilirsin.']); return; }
  if (win === -2) { ev(['k', '🏃 Arenadan çekildin; ödül yok, silah ve kıyafetlerin yerinde.']); return; }
  if (win < 0) { ev(['k', '⚔️ Arena dövüşü berabere bitti.']); return; }
  for (const [u, w] of pl) {
    const prize = w ? ARENA_PRIZE[A.sub] : 0;
    if (prize) PL(u.player).gold += prize;
    gainWs(u, w ? 60 : 20); // silah ustalığı (kazanan daha çok)
    ev(['k', w ? `🏆 ${names[u.player]} arenada kazandı!${prize ? ` +${prize}🪙 ve` : ""} silah ustalığı` : `⚔️ ${names[u.player]} arenada yenildi; yine de biraz ustalık kazandı.`]);
  }
}
// 1.72.0: gezinen halk ve nöbetçi: 0,7 sn boyunca ilerleyemiyorsa (direk, ağaç, köşe, başka biri) yana adım atıp çevresinden dolaşır;
// üst üste dört kez olmazsa hedefinden vazgeçer (true döner)
function walkGo(u, gx, gz, dt, spd) {
  if (u.sdT > 0) { // yana adım: önce geri çekilerek, sonra çaprazdan
    u.sdT -= dt; const dx = gx - u.x, dz = gz - u.z, d = Math.hypot(dx, dz) || 1, b = u.sdT > 0.6 ? -0.5 : 0.7;
    siegeMove(u, u.x + (-dz / d * u.sdS + dx / d * b) * 2, u.z + (dx / d * u.sdS + dz / d * b) * 2, dt, spd); u.skT = 0; u.skX = u.x; u.skZ = u.z; return false;
  }
  u.skT = (u.skT || 0) + dt;
  if (u.skX === undefined || u.skT > 0.7) {
    if (u.skX !== undefined && Math.hypot(u.x - u.skX, u.z - u.skZ) < 0.3) { u.skN = (u.skN || 0) + 1; u.sdS = u.skN % 2 ? (u.id % 2 ? 1 : -1) : -(u.sdS || 1); u.sdT = 0.9 + u.skN * 0.25; if (u.skN >= 4) { u.skN = 0; u.skT = 0; u.skX = undefined; return true; } }
    else if (u.skX !== undefined) { u.skOk = (u.skOk || 0) + 1; if (u.skOk > 4) { u.skN = 0; u.skOk = 0; } }
    u.skT = 0; u.skX = u.x; u.skZ = u.z;
  }
  siegeMove(u, gx, gz, dt, spd); return false;
}
// Nöbetçi davranışı: devriye noktaları arasında yürür ya da yerinde durur
function walkGuard(u, dt) {
  if (u.inn) return innNpcStep(u, dt); // 1.50.0: han halkı
  if (u.koy) return koyNpcStep(u, dt); // 1.86.0: köy halkı
  if (u.work) { // 1.36.10: esnaf yerinde çalışır: demirci örse vurur, satıcı ve müşteri konuşurken döner
    u.vx = u.vz = 0; u.tgt = null; u.block = 0;
    if (u.work === 1) { u.atk = 0; u.yaw = u.aim = u.wy; } // demirci: çekiç vuruşu yalnız görüntüde (smithPhase)
    else { u.atk = 0; u.yaw = u.aim = turnTo(u.yaw, u.wy + Math.sin(performance.now() * 0.002 + u.id * 1.7) * 0.4, 1.5 * dt); }
    return;
  }
  u.tgt = null; u.atk = 0; u.block = 0;
  if (u.onWall || (!u.wp && !u.gph)) { u.vx *= 0.8; u.vz *= 0.8; return; }
  if (u.gph) { // 1.36.1: açık yollardan oluşan ağda düğümden düğüme yürür (merdivene, eve takılmaz)
    const G = u.gph, gx = G.n[u.gt][0] + (u.gox || 0), gz = G.n[u.gt][1] + (u.goz || 0); // 1.36.2: durakta herkes aynı noktaya yığılmaz
    const thru = G.auto && u.path && u.path.length; // 1.63.0: kendiliğinden kurulan ağda yol üstündeki ara düğümlerde durulmaz
    if (Math.hypot(gx - u.x, gz - u.z) < (thru ? 1.6 : 0.9)) {
      if (thru) { u.gp = u.gt; u.gt = u.path.shift(); u.gox = (Math.random() - 0.5) * 1.2; u.goz = (Math.random() - 0.5) * 1.2; return; }
      u.wait = (u.wait || 0) + dt; u.vx *= 0.7; u.vz *= 0.7;
      if (u.wait > (u.civ ? 1 + (u.id * 7 % 5) : 2 + (u.id % 3))) {
        u.wait = 0;
        if (G.auto) { u.path = sgPath(G, u.gt, Math.floor(Math.random() * G.n.length)); u.gp = u.gt; if (u.path.length) u.gt = u.path.shift(); u.gox = (Math.random() - 0.5) * 1.8; u.goz = (Math.random() - 0.5) * 1.8; return; }
        const nb = G.adj[u.gt], opts = nb.length > 1 ? nb.filter(k => k !== u.gp) : nb;
        u.gp = u.gt; u.gt = opts[Math.floor(Math.random() * opts.length)]; u.gox = (Math.random() - 0.5) * 1.8; u.goz = (Math.random() - 0.5) * 1.8;
      }
      u.skX = undefined; u.skT = 0; return;
    }
    if (walkGo(u, gx, gz, dt, u.civ ? 1.25 : 1.6)) { // yolu tıkalı: en yakın düğümden başka bir yere
      let b = 0, bd = 1e9; G.n.forEach((p, i) => { const d = Math.hypot(p[0] - u.x, p[1] - u.z); if (i !== u.gt && d < bd) { bd = d; b = i; } });
      u.path = []; u.gp = u.gt; u.gt = b; u.gox = u.goz = 0; u.wait = 0;
    }
    return;
  }
  let [gx, gz] = u.wp[u.wi];
  if (sgSep() && sgIn2(u.x, u.z) !== sgIn2(gx, gz)) { // iç surdan kapıdan geçer: önce kapının bu yanına, sonra öbür yanına
    const near = sgIn2(u.x, u.z) ? 1 : -1;
    siegeMove(u, SG.ig[0], Math.abs(u.x - SG.ig[0]) > 1.2 ? SG.IZ + near * 2.5 : SG.IZ - near * 2.5, dt, u.civ ? 1.25 : 1.6); return;
  }
  if (Math.hypot(gx - u.x, gz - u.z) < 0.8) { u.wait = (u.wait || 0) + dt; u.vx *= 0.7; u.vz *= 0.7; if (u.wait > (u.civ ? 2 + (u.id % 7) : 3 + (u.id % 4))) { u.wait = 0; u.wi = (u.wi + 1) % u.wp.length; } u.skX = undefined; u.skT = 0; return; }
  if (walkGo(u, gx, gz, dt, u.civ ? 1.25 : 1.6)) u.wi = (u.wi + 1) % u.wp.length;
}
function endWalk() {
  const enc = worldState.activeEncounter;
  for (const p of worldState.parties) if (p.wlk) { p.inS = 0; p.x = p.tx = p.wlk.x; p.z = p.tz = p.wlk.z; p.wlk = null; } // 1.87.0: konaklamadan gezen dışarı döner
  gameState = 'world'; result = '';
  units = []; horses = []; arrows = [];
  siegeState = { active: false, sw: 1, at: 0 };
  clearWalkVenues(); // 1.36.10
  koyClear(); // 1.86.0
  walkKingdom = 0;
  worldState.activeEncounter = null; worldState.allyReinforced = false;
  enterWorldUI();
  send({ t: 'startWorld', names, ...chInfo() });
  lastRenderedSettleKey = '';
  if (enc) showToast(`🏰 ${enc.name} gezintisi bitti.`);
}
// Savaş içi kişisel XP sayaçları: komutan eylemleri ve asker türü başına deneyim
let bxp = { cmd: [0, 0], kills: [0, 0], troop: [{}, {}], tk: [{}, {}] };
function creditHit(by, dmg, killed) {
  if (!by || by.team !== 0) return;
  const slot = by.owner === 1 ? 1 : 0;
  if (by.player >= 0) {
    bxp.cmd[by.player] += dmg * 0.12 + (killed ? 6 : 0);
    gainWs(by, dmg);
    if (killed) bxp.kills[by.player]++;
  } else if (by.troopKey && (by.al || by.gar)) {
    // 1.36.7: müttefik lord ve garnizon askerlerinin öldürdükleri raporda ayrı gösterilir
    if (killed) { const ak = bxp.ak || (bxp.ak = {}), key = by.al ? 'L' + by.al : 'G', g = ak[key] || (ak[key] = {}); g[by.troopKey] = (g[by.troopKey] || 0) + 1; }
  } else if (by.cmp) { // 1.60.0: yoldaşın indirdikleri raporda
    if (killed) { const c = bxp.ck || (bxp.ck = {}); c[by.cmp] = (c[by.cmp] || 0) + 1; }
  } else if (by.troopKey && !by.al && !by.cmp) {
    const t = bxp.troop[slot];
    t[by.troopKey] = (t[by.troopKey] || 0) + dmg * 0.08 + (killed ? 3 : 0);
    if (killed && bxp.tk) bxp.tk[slot][by.troopKey] = (bxp.tk[slot][by.troopKey] || 0) + 1;
  }
}

function syncSurvivingRoster(party, ownerSlot) {
  const nextRoster = createEmptyRoster();
  // 1.3: savaş alanından kaçıp kurtulanlar da birliğe döner
  const mine = units.filter(u => (!u.dead || u.fled) && u.team === 0 && u.player < 0 && u.owner === ownerSlot && !u.gar && !u.al && !u.cmp); // 1.57.0: yoldaş asker sayılmaz
  for (const u of mine) {
    if (nextRoster[u.troopKey] !== undefined) nextRoster[u.troopKey]++;
  }
  // 1.7: sahaya hiç çıkmayan yedekler de birliğe döner
  for (const w of waves) if (w.team === 0 && w.owner === ownerSlot && !w.al) for (const k in w.r) if (nextRoster[k] !== undefined) nextRoster[k] += w.r[k];
  // 1.48.0: hekim yoldaş: düşenlerin bir kısmı yaralı olarak kurtulur
  const hek = cmpB(ownerSlot, 'hekim'); let saved = 0;
  if (hek > 0) for (const u of units) if (u.dead && !u.fled && u.team === 0 && u.player < 0 && u.owner === ownerSlot && !u.gar && !u.al && !u.civ && !u.cmp && nextRoster[u.troopKey] !== undefined && Math.random() < hek) { nextRoster[u.troopKey]++; saved++; }
  if (saved) ev(['k', `⚕️ Hekim ${saved} yaralı askeri kurtardı.`]);
  // Asker türü XP havuzu: sağ kalanlar kendi kazandıklarını korur, tamamen yok olan türün havuzu sıfırlanır
  party.txp = party.txp || {};
  const earned = bxp.troop[ownerSlot] || {}, xm = 1 + cmpB(ownerSlot, 'asker') + (pk(ownerSlot, 'talim') ? 0.4 : 0); // 1.48.0: kıdemli asker yoldaş
  for (const k of ALL_TROOP_KEYS) {
    if (!nextRoster[k]) { delete party.txp[k]; continue; }
    party.txp[k] = Math.round((party.txp[k] || 0) + (earned[k] || 0) * xm);
  }
  party.roster = nextRoster;
}

function nearestFriendly(x, z) {
  // Önce Sancak'ın yerleri, yoksa en yakın köy
  let best = null, bd = 1e9;
  const pick = f => {
    for (const s of SETTLEMENTS) {
      if (!f(s)) continue;
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < bd) { bd = d; best = s; }
    }
  };
  pick(s => s.owner === 0);
  if (!best) pick(s => s.type === 'village');
  return best || SETTLEMENTS[0];
}
function placeAtFriendly(p) {
  const s = nearestFriendly(p.x, p.z);
  p.x = s.x + 4 + p.slot * 2; p.z = s.z + 4; p.tx = p.x; p.tz = p.z;
}

// Birlik dünya haritasında geldiği yöne 14 birim geri çekilir
function stepBackParty(p) {
  const fx = p.x - Math.sin(p.yaw) * 14, fz = p.z - Math.cos(p.yaw) * 14;
  [p.x, p.z] = dryPt(clamp(fx, -WORLD_HALF, WORLD_HALF), clamp(fz, -WORLD_HALF, WORLD_HALF)); p.tx = p.x; p.tz = p.z; p.nv = null;
}
// Yenilgi: önce kaçma zarı (Taktik), olmazsa birlik kaybı ya da esirlik
function resolveDefeat(slot, pre) {
  const p = worldState.parties[slot], ps = PL(slot);
  const kept = p.roster || {}; // 1.3: savaştan kaçarak kurtulanlar
  if (Math.random() < escapeChance(slot)) {
    // Kaçış: dağılan askerlerin bir kısmı komutanın etrafında toplanır
    const r = createEmptyRoster(); let n = 0;
    for (const k of ALL_TROOP_KEYS) { r[k] = Math.max(Math.round((pre[k] || 0) * 0.4), kept[k] || 0); n += r[k]; }
    if (!n) r.inf1 = 2;
    p.roster = r;
    stepBackParty(p);
    return 'escape';
  }
  const r = createEmptyRoster(); r.inf1 = 2; p.roster = r; p.txp = {};
  ps.goods = { tahil: 0, demir: 0, kumas: 0 };
  if (Math.random() < 0.5) { placeAtFriendly(p); return 'lost'; }
  ps.captive = (ps.sworn || ps.merc) ? CAPTIVE_LONG : CAPTIVE_SHORT;
  return 'captive';
}

// Sahada sağ kalan düşmanlar, asıl ordu ölçeğine geri çevrilir
function enemySurvivors(orig, spawn) {
  const surv = {};
  for (const u of units) if ((!u.dead || u.fled) && u.team === 1 && !u.boss && !u.mil) surv[u.troopKey] = (surv[u.troopKey] || 0) + 1;
  for (const w of waves) if (w.team === 1) for (const k in w.r) surv[k] = (surv[k] || 0) + w.r[k]; // 1.7: savaşa girmemiş yedekler
  const out = createEmptyRoster();
  for (const k in orig) {
    if (!orig[k]) continue;
    out[k] = spawn[k] ? Math.round(orig[k] * (surv[k] || 0) / spawn[k]) : orig[k];
  }
  return out;
}
const encSurvivors = enc => enc.auto ? enc.autoSurv : enemySurvivors(enc.orig, enc.spawn);

