// ---------- 1.93.0: VURUŞ BÖLGELERİ VE KARŞI BLOK ----------
// Bölge: 0 gövde, 1 baş, 2 bacak. Okta okun değdiği yükseklik, yakın dövüşte vuruşun yönü belirler.
// Baş ×1,5 (miğferliye ×1,25), bacak ×0,7 ve kısa süre yavaşlatır. Zırh başta miğfer varsa, bacakta yarım sayılır.
const ZONE_HEAD = 1.5, ZONE_HELM = 1.25, ZONE_LEG = 0.7, LEG_T = 3, LEG_SPD = 0.6, LEG_SPD_PL = 0.75;
const helmed = u => u.player >= 0 ? !!(PL(u.player).eq || {}).a : (u.armor || 0) >= 3; // 1. seviye askerde ve düz kıyafetli komutanda miğfer yok
const zoneMul = (t, z) => z === 1 ? (helmed(t) ? ZONE_HELM : ZONE_HEAD) : z === 2 ? ZONE_LEG : 1;
const zoneArm = (t, z) => z === 1 ? (helmed(t) ? 1 : 0) : z === 2 ? 0.5 : 1;
// Ok: a.y − ayak yüksekliği (atlının ayağı üzengide, ~1 m yukarıda)
const arrowZone = (t, y) => { const h = y - (t.mounted ? 0.85 : 0); return h > 1.5 ? 1 : h < 0.75 ? 2 : 0; };
// Kılıç ve mızrak: tepeden inen başa, yatay vuruş gövdeye, alttan saplama bacağa gelir
function meleeZone(u, t) {
  if (t.mounted && !u.mounted) return 0; // yerden atlının başına yetişilmez
  if (t.kdT > 0) return u.atk === 1 ? 1 : 0;
  if (u.atk === 1 || u.atk === 7 || u.atk === 8) return u.player >= 0 || Math.random() < 0.5 ? 1 : 0;
  if (u.atk === 4) return u.player >= 0 ? ((u.ap || 0) < -0.22 ? 2 : 0) : Math.random() < 0.35 ? 2 : 0;
  return 0;
}
// Bacağından vurulan yaya birkaç saniye yavaş yürür (stepBattle'dan, hareketten sonra çağrılır)
function legSlow(u, px, pz, dt) {
  u.legT -= dt; if (u.mounted) return;
  const f = u.player >= 0 ? LEG_SPD_PL : LEG_SPD; u.x = px + (u.x - px) * f; u.z = pz + (u.z - pz) * f;
}

// Karşı blok: gelen vuruşa tam zamanında ve aynı yönden vurulursa iki kılıç çarpışır, vuruş bloklanmış sayılır.
// Yön kırmızı okla aynıdır (BLK_NEED). Basılı tutulup bekletilen ya da yönsüz (dokunuş) vuruş sayılmaz.
const KB_T = 0.4, KB_NET = 0.14, KB_STA = 5, KB_AI = 0.16; // sn · misafirin bağlantı payı · geri verilen dayanıklılık · usta dövüşçünün şansı
const kbDir = a => a === 7 || a === 8 ? 1 : a;
function kbOk(u, t) { // u vuran, t vurulan
  if (u.atk === 6 || (u.mounted && u.spear) || t.rangedMode) return false;
  if (Math.abs(angDiff(Math.atan2(u.x - t.x, u.z - t.z), t.aim)) > 1.1) return false;
  if (t.player >= 0) return !!t.atk && t.atk !== 6 && !!t.atkM && !t.hitDone && (t.holdT || 0) < 0.08 && (t.atkA || 0) <= KB_T + (t.player === 1 && mode !== 'solo' ? KB_NET : 0) && kbDir(t.atk) === BLK_NEED[u.atk];
  return !!(t.boss || t.champ) && !t.les && u.player >= 0 && !t.block && !t.atk && t.stagger <= 0 && !(t.kdT > 0) && Math.random() < KB_AI; // lord ve arena şampiyonu ara sıra
}
function kbDo(u, t) {
  ev(['c', r2((u.x + t.x) / 2), r2((u.z + t.z) / 2), (t.yOffset || 0) + (t.mounted ? 2.3 : 1.5), u.id, u.atk]);
  ev(['kb', u.id, t.id, u.player, t.player]);
  if (t.player >= 0) { t.sta = Math.min(staMax(t), (t.sta ?? 100) + KB_STA); t.atk = 0; t.atkM = 0; if (pk(t.player, 'cevik')) t.cvT = 1.5; }
  u.stagger = u.player >= 0 ? 0.3 : 0.6; if (u.player < 0) u.cd = Math.max(u.cd, 0.5);
  if (t.arena) lesKb(u, t);
  u.atk = 0;
}
