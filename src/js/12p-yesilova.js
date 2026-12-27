// ---------- 1.97.0: YEŞİLOVA'YI YENİDEN KURMAK (isteğe bağlı yan görev) ----------
// Hikâyenin 8. adımından sonra Yeşilova muhtarı yardım ister. Üç aşama: kereste ve taş, bir usta, ilk baskın.
// worldState.yo = { lv harabe düzeyi 3..0, s aşama, d başladığı gün, no reddedildi, k/t kereste ve taş (0 yok, 1 yanında, 2 köyde), u usta yanında, b inşaatın bittiği gün, rd baskın günü, e/ed eğitim }
// s: 0 teklif · 1 malzeme · 2 usta ve inşaat · 3 baskın · 4 tamam · 5 köy kendi kendine düzeldi
const YO_ID = 7, YO_KOY_F = 80, YO_PZR_F = 140, YO_USTA_F = 200, YO_INSA = 5, YO_KENDI = 20, YO_TEKRAR = 8, YO_REL = 50;
const yoS = () => SETTLEMENTS.find(s => s.id === YO_ID);
const yoOf = () => worldState.yo || null;
const yoLv = s => s.id === YO_ID && worldState.yo ? worldState.yo.lv : 0;
const yoTamam = s => s.id === YO_ID && !!worldState && !!worldState.yo && worldState.yo.s === 4;
const volP = (slot, s, b) => Math.max(1, Math.round(priceOf(slot, b) * (yoTamam(s) ? 0.6 : 1))); // gönüllü ücreti
const YO_MAL = { k: ['Kereste', '🪵', 'Lumber', 'keresteci'], t: ['Taş', '🪨', 'Mining', 'taş ocağı olan'] };

function yoDay() { // her gün, ev sahibinde
  const W = worldState, q = W.quest, d = W.day || 0, s = yoS();
  if (!W.yo) {
    if (!q || !(q.skip || q.step >= 8) || s.raid > 0) return;
    W.yo = { lv: 3, s: 0, d, no: 0, k: 0, t: 0, u: 0, b: 0, rd: 0, e: 0, ed: -1 };
    wnews('🏚️ Yeşilova\'nın sağ kalanları köye döndü. Muhtar, köyü yeniden kurmak için yardım arıyor.', 1); return;
  }
  const y = W.yo;
  if (y.s === 0 && y.lv > 0 && d - y.d >= YO_KENDI * (4 - y.lv)) { y.lv--; if (!y.lv) { y.s = 5; ev(['k', '🏘️ Yeşilova halkı köyünü kendi elleriyle yeniden kurdu.']); } }
  if (y.s === 2 && y.b && d >= y.b) { y.s = 3; y.lv = 1; y.b = 0; y.rd = d + 4; wnews('🔨 Yeşilova\'da evler yeniden yükseldi! Ama haydutlar da duydu: birkaç güne baskın bekleniyor.', 1); }
  if (y.s === 3 && d >= y.rd && !tmpOf('yo', 0) && !(s.raid > 0) && !s.bs) baskinCik(0, s, 'yo', gvPow(0, 0.8, 120, 900));
}
function yoLost(s) { const y = worldState.yo; y.rd = day0() + YO_TEKRAR; wnews(`🔥 Baskıncılar Yeşilova'yı yağmaladı. Evler ayakta; ama ${YO_TEKRAR} gün sonra yine gelecekler.`, 1); }
function yoWin() {
  const y = worldState.yo, s = yoS(); if (!y || y.s !== 3) return;
  y.s = 4; y.lv = 0; s.raid = 0; addSRel(s, YO_REL); ypSync(s);
  while (s.pool.length < s.maxStock) s.pool.push(rollTier1Unit(s.type)); s.stock = s.pool.length;
  for (const sl of activeSlots()) { const ps = PL(sl); cmpMood(sl, 'zay'); gunSay(sl, 'h'); gunYaz(sl, '🏘️', 'Yeşilova yeniden kuruldu.'); ps.renown = (ps.renown || 0) + 10; ps.ql = (ps.ql || []).concat([`${dateText(worldState.day)} · Yan görev: Yeşilova yeniden kuruldu`]).slice(-25); }
  lastRenderedSettleKey = ''; wnews(`🎉 Yeşilova yeniden kuruldu! Köyle ilişki +${YO_REL}, +10 ün. Gönüllüler artık daha çok ve daha ucuz.`, 1);
}

// Yerleşkedeki işler (gvActs'ten): [yazı, iş, kapalı, not]
function yoActs(slot, s) {
  const y = yoOf(), out = []; if (!y || s.raid > 0) return out;
  if (y.s === 1) for (const m of ['k', 't']) if (y[m] === 0 && s.type === 'village' && koyIs(s) === YO_MAL[m][2]) { const f = priceOf(slot, YO_KOY_F); out.push([`${YO_MAL[m][1]} Yeşilova için ${YO_MAL[m][0].toLowerCase()} al (${f}🪙)`, 'yo:' + m, PL(slot).gold < f, 'Arabalar birliğinle gelir; yük sayılmaz.']); }
  if (s.id !== YO_ID) return out;
  if (y.s === 0 && y.lv > 0) out.push(['🤝 Köyü kurmaya yardım et', 'yo:ok', false, '“Evlerimiz kül oldu. Kereste, taş, bir de usta lazım. Bize el uzatır mısın?” Zorunlu değil.'], ...(y.no ? [] : [['✖️ Şimdi olmaz', 'yo:no', false, 'Köy yavaş yavaş kendi toparlanır; fikrini sonra değiştirebilirsin.']]));
  if (y.s === 1) out.push(y.k === 1 || y.t === 1 ? [`📦 ${['k', 't'].filter(m => y[m] === 1).map(m => YO_MAL[m][0]).join(' ve ')} bırak`, 'yo:ver', false, 'Malzeme köye indirilir.'] : ['⏳ Kereste ve taş bekleniyor', 'yo:bekle', true, yoNote()]);
  if (y.s === 2) out.push(y.b ? [`🔨 İnşaat sürüyor (${Math.max(1, y.b - day0())} gün)`, 'yo:bekle', true, 'Usta işinin başında.'] : y.u ? ['🔨 Ustayı işe başlat', 'yo:usta', false, `Evler ${YO_INSA} günde ayağa kalkar.`] : ['⏳ Usta bekleniyor', 'yo:bekle', true, yoNote()]);
  if (y.s === 3) out.push([y.e >= GV_EGIT ? '🗡️ Köylüler hazır (3/3)' : y.ed === day0() ? `🗡️ Bugünkü talim bitti (${y.e}/${GV_EGIT})` : `🗡️ Köylüleri eğit (${y.e}/${GV_EGIT})`, 'yo:egit', y.e >= GV_EGIT || y.ed === day0(), 'Günde bir kez. Eğitilen köylü baskında daha iyi dövüşür.']);
  return out;
}
function yoAct(slot, s, a, say) {
  const y = yoOf(), ps = PL(slot);
  if (a === 'ok') { y.s = 1; y.no = 0; say('Muhtar: “Allah razı olsun! Önce kereste ve taş lazım. Keresteci köylerde ve taş ocaklarında ucuza bulursun.”'); }
  else if (a === 'no') { y.no = 1; say('Muhtar: “Anlarım, senin de derdin çok. Kapımız açık; ne zaman istersen gel.”'); }
  else if (a === 'k' || a === 't') { ps.gold -= priceOf(slot, YO_KOY_F); y[a] = 1; say(`${YO_MAL[a][1]} ${YO_MAL[a][0]} arabalara yüklendi. Yeşilova'ya götür.`); }
  else if (a === 'ver') {
    for (const m of ['k', 't']) if (y[m] === 1) y[m] = 2; addSRel(s, 3);
    if (y.k === 2 && y.t === 2) { y.s = 2; y.lv = 2; say('Muhtar: “Hepsi tamam! Yıkıntıları kaldırmaya başladık. Şimdi bize işin ehli bir usta gerek; şehir hanlarına bak.”'); }
    else say(`Muhtar: “Eline sağlık! Bir de ${y.k === 2 ? 'taş' : 'kereste'} gelirse işe koyuluruz.”`);
  } else if (a === 'usta') { y.b = day0() + YO_INSA; y.u = 0; say(`Usta: “Temeller sağlam. ${YO_INSA} güne kalmaz çatıları örteriz.”`); }
  else if (a === 'egit') { y.e++; y.ed = day0(); gainCmdXp(slot, 15); say(`Gençler talimde. (Eğitim ${y.e}/${GV_EGIT})`); }
}

// Şehirde: handa usta, pazarda pahalı malzeme (11 renderVenue)
function yoRow(vid, sl, row, bt) {
  const y = yoOf(), ps = PL(sl), s = setlOf((worldState.activeEncounter || {}).targetId); if (!y || !s || s.type !== 'city') return '';
  if (vid === 'tavern' && y.s === 2 && !y.u && !y.b) { const f = priceOf(sl, YO_USTA_F); return row('🔨 Yapı Ustası Harun', '“Yeşilova mı? Duydum olanları. Ücretimi ver, takımlarımı alıp seninle geleyim.”', bt(`Tut (${f}🪙)`, 'yoc', 'u', 'btn xs primary', ps.gold < f)); }
  if (vid === 'market' && y.s === 1) { const f = priceOf(sl, YO_PZR_F), L = ['k', 't'].filter(m => y[m] === 0); return L.length ? row('🏚 Yeşilova için malzeme', 'Şehirde pahalıdır; keresteci ve taş ocağı köylerinde neredeyse yarı fiyatına bulursun.', L.map(m => bt(`${YO_MAL[m][1]} ${YO_MAL[m][0]} (${f}🪙)`, 'yoc', m, 'btn xs primary', ps.gold < f)).join('')) : ''; }
  return '';
}
function yoCity(slot, s, a, say, pay) { // ev sahibinde (venueAct)
  const y = yoOf(); if (!y || s.type !== 'city') return;
  if (a === 'u' && y.s === 2 && !y.u && !y.b && pay(priceOf(slot, YO_USTA_F))) { y.u = 1; say('🔨 Harun Usta sana katıldı. Onu Yeşilova\'ya götür.'); }
  if ((a === 'k' || a === 't') && y.s === 1 && y[a] === 0 && pay(priceOf(slot, YO_PZR_F))) { y[a] = 1; say(`${YO_MAL[a][1]} ${YO_MAL[a][0]} yüklendi. Yeşilova'ya götür.`); }
}

// Görevler ekranı
const yoYakin = m => { const p = worldState.parties[mySlot()]; return SETTLEMENTS.filter(s => s.type === 'village' && koyIs(s) === YO_MAL[m][2] && !hostileToPlayer(s.owner, mySlot()) && !(s.raid > 0)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; };
function yoNote() {
  const y = yoOf();
  if (y.s === 0) return 'Muhtar yardım istiyor. Zorunlu değil; istersen köye git ve kabul et.';
  if (y.s === 1) return ['k', 't'].map(m => { const [n, ic, , ad] = YO_MAL[m]; if (y[m]) return `${ic} ${n}: ${y[m] === 2 ? '✅ köyde' : 'yanında, köye götür'}`; const v = yoYakin(m); return `${ic} ${n}: ${v ? `en yakın ${ad} köy ${yerBag(v)}` : 'şehir pazarlarına bak'}`; }).join('<br>') + '<br>İkisi de şehir pazarlarında bulunur, ama pahalıdır.';
  if (y.s === 2) return y.b ? `İnşaat sürüyor: ${Math.max(1, y.b - day0())} gün kaldı.` : y.u ? 'Harun Usta yanında. Onu köye götür.' : 'Herhangi bir şehrin hanında yapı ustası ara.';
  return tmpOf('yo', 0) ? '<b style="color:var(--kir)">🔥 Baskıncılar yolda!</b> Köyde bekle ya da yolda karşıla.' : `Baskına yaklaşık ${Math.max(1, y.rd - day0())} gün var. Köylü eğitimi: ${y.e}/${GV_EGIT}.`;
}
const yoQuest = () => { const y = yoOf(); return !y || y.s > 3 ? [] : [['yo', `🏚 Yeşilova'yı yeniden kurmak`, `${y.s ? `<b>Aşama ${y.s}/3:</b> ${['', 'Kereste ve taş getir', 'Bir usta bul', 'Köyü ilk baskından koru'][y.s]}<br>` : ''}${yoNote()}<br>Ödül: köyle ilişki +${YO_REL}, 10 ün, daha çok ve ucuz gönüllü.<br><button class="btn xs primary" style="margin-top:6px" data-gvmap="yo">🗺️ Haritada göster</button>`]]; };
const yoYer = () => { const b = tmpOf('yo', 0); return b && !b.dead ? b : yoS(); };

// ---- Gezintideki köyde yıkıntılar: harabe düzeyi 3 → 7 yapı, 2 → 4, 1 → 1 ----
function yoHarap(K, lv) { // koyPlan'dan: evlerin bir bölümünü yıkık diye işaretler
  if (!(lv > 0)) return;
  const ev = K.items.map((it, i) => [it, i]).filter(([it]) => /_(Ev_|Otag|Ambar)/.test(it.k)).sort((a, b) => b[0].z - a[0].z).slice(0, [0, 1, 4, 7][lv]);
  for (const [it] of ev) {
    const b = modelBox(it.k); if (!b) continue; const h = b.max.y * it.s, r = dgHash(it.z, it.x), a = r * TAU;
    it.ru = { h: h * (0.3 + r * 0.16), tx: Math.cos(a) * 0.2, tz: Math.sin(a) * 0.2 }; K.leke.push([it.x, it.z, 5.5]);
    for (const o of K.obs) if (o[0] === it.x && o[1] === it.z) o[8] = Math.min(o[8], h * 0.5);
  }
}
function yoYikik(items) { // üstü eğik bir düzlemle kesilmiş, is tutmuş yapılar; kömürleşmiş kirişler, moloz ve kül
  const g = new THREE.Group(), B = new Map(), M4 = new THREE.Matrix4(), v = new THREE.Vector3(), sv = new THREE.Vector3();
  const kir = [], tas = [];
  for (const it of items) {
    M4.makeRotationY(it.r).scale(sv.setScalar(it.s)).setPosition(it.x, it.y || 0, it.z);
    const R = it.ru, ust = (x, y, z) => R.h + (x - it.x) * R.tx + (z - it.z) * R.tz + Math.sin(x * 2.3 + z * 1.7) * 0.22 - y;
    for (const p of bakeWorldModel(it.k) || []) {
      let b = B.get(p.mat.uuid); if (!b) B.set(p.mat.uuid, b = { m: p.mat, P: [], U: [] });
      const pa = p.geo.attributes.position, ua = p.geo.attributes.uv, ix = p.geo.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        const T = [0, 1, 2].map(j => { const q = ix[i + j]; v.fromBufferAttribute(pa, q).applyMatrix4(M4); return [v.x, v.y, v.z, ua.getX(q), ua.getY(q), ust(v.x, v.y, v.z)]; }), O = [];
        for (let j = 0; j < 3; j++) { const a = T[j], c = T[(j + 1) % 3]; if (a[5] >= 0) O.push(a); if ((a[5] >= 0) !== (c[5] >= 0)) { const t = a[5] / (a[5] - c[5]); O.push(a.map((w, k) => w + (c[k] - w) * t)); } }
        for (let j = 1; j + 1 < O.length; j++) for (const w of [O[0], O[j], O[j + 1]]) { b.P.push(w[0], w[1], w[2]); b.U.push(w[3], w[4]); }
      }
    }
    const bx = modelBox(it.k), hw = (bx.max.x - bx.min.x) * it.s / 2, hd = (bx.max.z - bx.min.z) * it.s / 2, c = Math.cos(it.r), sn = Math.sin(it.r), r = rng(Math.round(it.x * 31 + it.z * 17) + 991);
    const at = (lx, lz) => [it.x + lx * c + lz * sn, it.z - lx * sn + lz * c];
    for (let i = 0; i < 9; i++) { const [x, z] = at((r() * 2 - 1) * hw * 0.8, (r() * 2 - 1) * hd * 0.8), L = 1.6 + r() * 2.4; kir.push([x, L * 0.32, z, 0.09 + r() * 0.06, L, (r() - 0.5) * 1.9, r() * TAU]); }
    for (let i = 0; i < 16; i++) { const [x, z] = at((r() * 2 - 1) * (hw + 0.9), (r() * 2 - 1) * (hd + 0.9)); tas.push([x, 0.08, z, 0.14 + r() * 0.26, r() * TAU]); }
  }
  for (const b of B.values()) {
    if (!b.P.length) continue;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2)); geo.computeVertexNormals(); geo.computeBoundingSphere();
    const m = b.m.clone(); if (m.color) m.color.multiplyScalar(0.34); m.side = THREE.DoubleSide;
    const e = new THREE.Mesh(geo, m); e.castShadow = e.receiveShadow = true; e.userData.koyGeo = e.userData.koyMat = 1; g.add(e);
  }
  const o3 = new THREE.Object3D(), ek = (geo, col, L, f) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 1 }), L.length); L.forEach((q, i) => { f(q); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.koyGeo = m.userData.koyMat = 1; g.add(m); };
  ek(new THREE.BoxGeometry(1, 1, 1), 0x17120f, kir, q => { o3.position.set(q[0], q[1], q[2]); o3.rotation.set(q[5], q[6], 0); o3.scale.set(q[3] * 2, q[4], q[3] * 2); });
  ek(new THREE.DodecahedronGeometry(1, 0), 0x4a4540, tas, q => { o3.position.set(q[0], q[1], q[2]); o3.rotation.set(q[4], q[4] * 2, 0); o3.scale.set(q[3], q[3] * 0.7, q[3]); });
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x2 = cv.getContext('2d'), gr = x2.createRadialGradient(32, 32, 6, 32, 32, 32); gr.addColorStop(0, 'rgba(14,11,9,.85)'); gr.addColorStop(0.6, 'rgba(20,16,13,.5)'); gr.addColorStop(1, 'rgba(20,16,13,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
  const km = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }), items.length);
  items.forEach((it, i) => { o3.position.set(it.x, 0.045, it.z); o3.rotation.set(0, it.r, 0); o3.scale.set(15, 1, 15); o3.updateMatrix(); km.setMatrixAt(i, o3.matrix); });
  km.renderOrder = -2; km.frustumCulled = false; km.userData.koyOwn = 1; g.add(km);
  return g;
}
