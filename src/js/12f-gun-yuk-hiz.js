// ---------- 1.58.0: HARİTA HIZI, YÜK (TAŞIMA SINIRI), GECE-GÜNDÜZ ----------
// Gün uzunluğu DAY_SEC (01-ayarlar). Ordu haritada en yavaş askerinin hızıyla yürür.
const SPD_FOOT = 12, SPD_HEAVY = 10.8, SPD_CAV = 16;
const troopMapSpd = k => { const T = TROOP_TYPES[k]; return T.branch === 'cav' ? SPD_CAV : T.armor >= 6 ? SPD_HEAVY : SPD_FOOT; };
function partyBaseSpd(p) {
  let s = SPD_CAV; // asker yoksa komutan atıyla tek başına
  if (p && p.roster) for (const k of ALL_TROOP_KEYS) if ((p.roster[k] || 0) > 0) s = Math.min(s, troopMapSpd(k));
  return s;
}
const spdName = s => s >= SPD_CAV ? 'atlı ordu' : s >= SPD_FOOT ? 'yaya' : 'ağır zırhlı piyade';

// Yük: erzak (2 erzak = 1 yük), ticaret malı (1 = 1 yük), çantadaki eşya (2 yük).
// Taşıma sınırı: komutan ve yük hayvanları 30, her yaya +2, her atlı +4. Aşılırsa ordu %25 yavaşlar.
const LOAD_BASE = 30, LOAD_FOOT = 2, LOAD_CAV = 4, FOOD_PER_LOAD = 2, ITEM_LOAD = 2, INV_HARD = 30;
function loadCap(slot) {
  const p = worldState.parties[slot]; let c = LOAD_BASE;
  if (p && p.roster) for (const k of ALL_TROOP_KEYS) c += (p.roster[k] || 0) * (TROOP_TYPES[k].branch === 'cav' ? LOAD_CAV : LOAD_FOOT);
  return c;
}
const foodLoad = ps => Math.ceil((ps.food || 0) / FOOD_PER_LOAD);
const itemLoad = ps => (ps.inv || []).length * ITEM_LOAD;
const loadUsed = slot => { const ps = PL(slot); return foodLoad(ps) + goodsTotal(ps) + itemLoad(ps); };
const loadFree = slot => loadCap(slot) - loadUsed(slot);
const overLoad = slot => !PL(slot).test && loadFree(slot) < 0;
const loadSpdMul = slot => overLoad(slot) ? 0.75 : 1;
const foodRoom = slot => PL(slot).test ? 999 : Math.max(0, loadFree(slot) * FOOD_PER_LOAD + ((PL(slot).food || 0) % 2));
const invRoom = slot => (PL(slot).inv || []).length < INV_HARD && (PL(slot).test || loadFree(slot) >= ITEM_LOAD);
// Erzak ekler; yer yoksa sığanı alır. Kaç erzak alındığını döndürür.
function addFood(slot, n) { const ps = PL(slot), k = Math.max(0, Math.min(n, foodRoom(slot))); ps.food = (ps.food || 0) + k; return k; }
function loadHtml(slot) {
  const ps = PL(slot), cap = loadCap(slot), used = loadUsed(slot), g = plGoods(ps), gt = goodsTotal(ps), inv = ps.inv || [];
  const pc = Math.min(100, Math.round(used / Math.max(1, cap) * 100)), over = used > cap;
  let h = `<div class="troop-row" style="display:block"><b>📦 Yük ${used}/${cap}</b>${over ? ' <span class="neg">· aşırı yük: ordu %25 yavaş</span>' : ''}`;
  h += `<div class="sp-bar" style="margin:5px 0"><i style="width:${Math.max(2, pc)}%;background:${over ? '#e53e3e' : 'var(--gold)'}"></i></div>`;
  h += `<div style="font-size:12px;margin-top:3px">🍖 Erzak: <b>${ps.food || 0}</b> <span style="opacity:.7">(${foodLoad(ps)} yük · günde ${foodNeed(worldState.parties[slot])} yenir)</span></div>`;
  h += `<div style="font-size:12px;margin-top:3px">⚖️ Ticaret malı: <b>${gt}</b> <span style="opacity:.7">(tahıl ${g.tahil || 0} · demir ${g.demir || 0} · kumaş ${g.kumas || 0} · ${gt} yük)</span></div>`;
  h += `<div style="font-size:12px;margin-top:3px">🎁 Ganimet ve eşya: <b>${inv.length}</b> <span style="opacity:.7">(${itemLoad(ps)} yük)</span></div>`;
  h += `<div style="font-size:11px;opacity:.7;margin-top:5px">Taşıma sınırı: komutan ve yük hayvanları ${LOAD_BASE}, her yaya +${LOAD_FOOT}, her atlı +${LOAD_CAV}. 2 erzak 1 yük, 1 mal 1 yük, 1 eşya ${ITEM_LOAD} yük.</div></div>`;
  return h;
}

// Gece-gündüz: gün 06:00'da başlar ve DAY_SEC saniyede 24 saat geçer. Geceler hafif karanlık.
const dayFrac = () => clamp((worldState.foodTick || 0) / DAY_SEC, 0, 1);
const dayHour = () => (6 + dayFrac() * 24) % 24;
function nightK(h = dayHour()) { // 0 gündüz, 1 gece; 19-21 akşam, 4-6 şafak
  if (h >= 21 || h < 4) return 1;
  if (h >= 19) return (h - 19) / 2;
  if (h < 6) return 1 - (h - 4) / 2;
  return 0;
}
const isNight = () => nightK() >= 0.5;
const NIGHT_W = { bg: 0x5a6683, hc: 0x95a5d2, gc: 0x4c4b55, hi: 0.74, sc: 0xaab9f2, si: 1.0, fi: 0.34, ex: 1.02, dome: 0x5a6683 };
let nightNow = -1;
const _dlA = new THREE.Color(), _dlB = new THREE.Color();
const dlMix = (c, a, b, k) => c.copy(_dlA.setHex(a)).lerp(_dlB.setHex(b), k);
function dayLight(dt, off) {
  const want = off ? 0 : nightK();
  const prev = nightNow;
  nightNow = prev < 0 ? want : prev + (want - prev) * Math.min(1, dt * 4);
  if (prev >= 0 && Math.abs(nightNow - prev) < 0.002 && Math.abs(want - nightNow) < 0.002) return;
  const A = WX_LOOK.acik, N = NIGHT_W, k = nightNow;
  dlMix(scene.background, A.bg, N.bg, k); scene.fog.color.copy(scene.background);
  dlMix(hemi.color, A.hc, N.hc, k); dlMix(hemi.groundColor, A.gc, N.gc, k); hemi.intensity = A.hi + (N.hi - A.hi) * k;
  dlMix(sun.color, A.sc, N.sc, k); sun.intensity = A.si + (N.si - A.si) * k;
  fillL.intensity = A.fi + (N.fi - A.fi) * k; renderer.toneMappingExposure = A.ex + (N.ex - A.ex) * k;
  if (skyDome) dlMix(skyDome.material.color, A.dome, N.dome, k);
}
// Dünya görünümüne dönülünce ışık yeniden hesaplansın
const dayLightReset = () => { nightNow = -1; };
