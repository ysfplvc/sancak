// ---------- 2.5.0: KUŞATMA TESTİ ----------
// Unity ısınma denemesiyle (SancakDeneme) aynı şartlarda, bitmeyen kuşatma sahnesi: kapalı kale kapısının önünde 36'ya 36 yaya asker,
// ölen 6 sn sonra kendi safının gerisinden yeniden girer (yük ölçüm boyunca aynı kalır), komutan yaya ve ölmez. Açık hava, 60 FPS, "Yüksek" kalite, ses kapalı.
// Asker dizilişi ve yerleri Unity'deki Savas.cs ile aynı; z ekseni kapıya göre kaydırıldı (orada kapı 28, burada sur 18). Hiçbir yere kayıt yazılmaz.
Object.assign(KT, { Z: -11.5 }); // KT 02y'de tanımlı: ses kodu daha önce yüklenir
const KT_TUR = Array.from({ length: 12 }, (_, i) => { const t = 1 + i % 5; return i % 3 === 1 ? 'spr' + Math.max(3, t) : 'inf' + t; }); // Unity: 12 asker çeşidi, seviye 1-5, üçte biri mızraklı
function ktYer(u, i, takviye) { // Unity: Savas.Diz
  const x = (i % 12 - 5.5) * 1.5 + (Math.random() - 0.5) * 0.4, sira = Math.floor(i / 12) * 1.8;
  u.x = x; u.z = KT.Z + (u.team === 0 ? (takviye ? -34 : -24) - sira : (takviye ? 21 : 10) + sira * 0.8);
  u.plz = u.z; u.yaw = u.aim = u.team ? Math.PI : 0;
}
function ktCanlan(u) { // aynı asker yeniden girer: yeni model kurulmaz
  Object.assign(u, { dead: 0, deadT: 0, hp: u.max, vx: 0, vz: 0, atk: 0, atkT: 0, block: 0, blockT: 0, stagger: 0, kdT: 0, kd: 0, legT: 0, cd: 0.5 + Math.random(), tgt: null, think: 0, react: {}, backT: 0, yOffset: 0 });
  ktYer(u, Math.floor(Math.random() * 24), true);
}
function ktStep() { // stepBattle'dan her adım: moral, yedek ve kazanma/kaybetme yerine
  for (const u of units) {
    if (u.player >= 0) { if (u.dead) { u.dead = 0; u.deadT = 0; } u.hp = u.max; u.legT = 0; u.z = Math.min(u.z, KT.Z + 24); continue; }
    if (u.dead) { if (u.deadT > 6) ktCanlan(u); } else u.z = Math.min(u.z, KT.Z + 24);
  }
}
function ktSahne() {
  const s = SETTLEMENTS.find(x => x.type === 'castle' && x.owner > 0 && x.id % 2 === 1) || SETTLEMENTS.find(x => x.type === 'castle');
  BF = { k: 'ova', sd: 1, w: 'acik', se: 3 }; // hep aynı arazi ve açık hava
  isSiegeMode = true; updateTerrainGeometry(); applyWeatherLook(false);
  worldState.activeEncounter = { kind: 'siege', targetId: s.id, name: s.name, pre: worldState.parties.map(p => ({ ...p.roster })), orig: {}, spawn: {}, epow: 0, slots: [0] };
  worldState.allyReinforced = false; bxp = { cmd: [0, 0], kills: [0, 0], troop: [{}, {}], tk: [{}, {}] };
  units = []; horses = []; arrows = []; nextId = 1; evQueue = []; waves = []; waveInfo = [0, 0]; eOrd = null; walkKingdom = 0;
  inputs[0] = blankInput(); inputs[1] = blankInput(); ordS = [{}, {}]; ordT = [{}, {}]; jointLive = false;
  siegeState = newSiegeState(true, { meth: 'none' }, s); siegeState.kt = 1;
  const me = addPlayer(0, true); me.x = 0; me.z = me.plz = KT.Z - 30;
  for (const team of [0, 1]) for (let i = 0; i < 36; i++) ktYer(newUnit(team, 0, 0, { owner: team ? 2 : 0, troopKey: KT_TUR[i % 12], role: 'inf', formIdx: i }), i, false);
  gameState = 'battle'; result = ''; deployT = 0;
  initBattleMorale('siege'); assignGroupSlots(); myId = me.id; enterBattleUI();
}
function ktAc() {
  KT.on = 1; audio(); keepAwake(); readyOn = 2; mode = 'solo'; // readyOn 2: kayıt yazılmaz
  for (const id of ['slotModal', 'setScreen']) $(id).classList.add('hidden');
  startCampaign(null, W => { readyWorld(); W = worldState; W.parties[0].roster = createEmptyRoster(); W.pl[0].cmp = []; });
  fpsCap = 60; if (qual !== 'y') applyQuality('y', true); perfLabels(); // yalnız test sürerken; ayarların değişmez
  ktSahne(); if (OLC.on) olcSifirla(); else olcAc();
  showToast('🏰 Kuşatma testi: ölçüm başladı. Savaş bitmez; bitirmek için 🏃 ÇEKİL.', 6000);
}
async function ktBit() { // ÇEKİL: ölçümü bitirir, sonucu gösterir; pencere kapanınca ana menüye döner
  if (KT.on !== 1) return; KT.on = 2; $('gameMenu').classList.add('hidden'); result = 'kt'; X_DO.olcModal = () => { location.href = location.pathname; };
  await olcKapat();
}
function ktRow(box) { // Kayıtlı Seferler penceresinde ayrı satır
  const r = document.createElement('div'); r.className = 'list-row'; r.style.cssText = 'display:flex;align-items:center;gap:8px;text-align:left';
  r.innerHTML = '<div style="flex:1"><b>🏰 Kuşatma testi</b><div style="font-size:11.5px;opacity:.75">Unity denemesiyle aynı şartlar · 36\'ya 36 yaya, savaş bitmez<br>Ölçüm kendiliğinden başlar</div></div><button class="btn sm primary" style="margin:0;width:auto;padding:8px 14px">▶ Başlat</button>';
  r.querySelector('button').onclick = ktAc; box.appendChild(r);
}
