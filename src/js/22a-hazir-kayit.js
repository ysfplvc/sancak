
// ---------- 1.79.0: TEST KAYDI ----------
// "Tek Kişilik Kayıtlar" penceresinde ayrı bir satır. Krallık kurulmuş, 1 şehir + 1 kale, yanında 30 seçkin asker.
// Kayıt dosyası yerine her açılışta baştan kurulur: harita ya da asker listesi değişse de bozulmaz.
// Otomatik kaydı ayrı yere (READY_KEY) yazılır; oyuncunun asıl seferine dokunmaz.
const READY = { city: 32, castle: 33, war: 2, gold: 20000, renown: 45, roster: { inf5: 10, rng3: 6, hxb: 4, cav5: 10 } };
function readyWorld() {
  const W = worldState, ps = W.pl[0], P = W.parties[0], q = W.quest;
  q.in = 1; q.skip = 1; for (let i = 1; i <= 8; i++) q.bard['b' + i] = 1; // hikâye ve ozan dersleri araya girmez
  W.realm = 1;
  const C = SETTLEMENTS.find(s => s.id === READY.city), K = SETTLEMENTS.find(s => s.id === READY.castle);
  for (const s of [C, K]) { s.owner = 0; s.stock = s.maxStock; s.pool = []; refillSettlementPool(s); }
  C.bey = K.bey = -1; linkVillages(); updateCastleColors(); syncRealmName();
  for (const L of W.lords) { const h = SETTLEMENTS.find(s => s.id === L.home); if (h && h.owner === 0) { const n = nearestSeat(L.k, h.x, h.z); if (n) { L.home = n.id; L.x = n.x + 14; L.z = n.z + 14; [L.x, L.z] = dryPt(L.x, L.z); } } }
  for (const k of AI_KS) settleAll(k); // 1.81.0: yerini kaybeden lord başka bir yere geçer
  W.kw[READY.war] = 1; warRec(READY.war); // komşu Safarid ile savaş: kuşatma ve meydan savaşı hemen denenir
  Object.assign(ps, { gold: READY.gold, food: 90, fd: { ek: 30, sb: 20, et: 20, th: 10, br: 10 }, morale: 95, lvl: 12, pts: 5, renown: READY.renown, inf: 60, wsel: 'w1', own: { w2: 1, sp: 1 }, eq: { w: 'w3', k: 'k3', a: 'a3', h: 'h3', b: 'b3' } });
  Object.assign(ps.tr, { guc: 4, bin: 4, ok: 3, lid: 5 });
  Object.assign(ps.ws, { t1: 50, t2: 40, mz: 40, kg: 40, ok: 50 });
  P.roster = { ...createEmptyRoster(), ...READY.roster };
  [P.x, P.z] = dryPt(C.x + 30, C.z + 34); P.tx = P.x; P.tz = P.z;
}
function startReady(sv) {
  readyOn = 1; mode = 'solo';
  startCampaign(sv || null, sv ? null : readyWorld);
  showToast(sv ? '🧪 Test kaydı kaldığı yerden sürüyor.' : `🧪 Test kaydı: ${KINGDOMS[0].n}, 30 seçkin asker. Asıl seferine dokunmaz.`);
}
function readyRow(box) {
  let sv = null; try { sv = JSON.parse(localStorage.getItem(READY_KEY) || 'null'); } catch (e) { }
  const row = document.createElement('div'); row.className = 'list-row'; row.id = 'readyRow'; row.style.cssText = 'display:flex;align-items:center;gap:8px;text-align:left';
  row.innerHTML = `<div style="flex:1"><b>🧪 Test kaydı</b><div style="font-size:11.5px;opacity:.75">Kendi krallığın · 1 şehir, 1 kale · 30 seçkin asker${sv ? '<br>Son: ' + slotInfo(sv).split(' · ').slice(1).join(' · ') : ''}</div></div>`;
  const add = (t, cls, f) => { const b = document.createElement('button'); b.className = 'btn sm' + cls; b.style.cssText = 'margin:0;width:auto;padding:8px 14px'; b.textContent = t; b.onclick = () => { $('slotModal').classList.add('hidden'); f(); }; row.appendChild(b); };
  if (sv) add('▶ Sürdür', ' primary', () => startReady(sv)); // 2.5.0: sürdürmek asıl düğme
  add(sv ? 'Baştan' : '▶ Aç', sv ? '' : ' primary', () => startReady());
  box.appendChild(row);
}
$('btnSoloCont').classList.remove('hidden');
