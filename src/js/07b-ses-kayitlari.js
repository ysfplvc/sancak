// ---------- GERÇEK SES KAYITLARI ----------
// Bütün savaş sesleri tek dosyada (assets/ses/savas.mp3); SES_YER her sesin başını ve süresini tutar: { tür: [[baş sn, süre sn], …] }.
// Dosya gelmezse ya da açılamazsa 07'deki eski üretilmiş sesler çalar. Kaynaklar README'de (hepsi CC0 ya da kamu malı).
const SES_YER = {"c":[[0.2,0.6],[1,0.6],[1.8,0.6],[2.6,0.6],[3.4,0.6],[4.2,0.6],[5,0.6],[5.8,0.6]],"w":[[6.6,0.3],[7.1,0.32],[7.62,0.3],[8.12,0.4],[8.72,0.4]],"h":[[9.32,0.28],[9.8,0.28],[10.28,0.28],[10.76,0.28],[11.24,0.28]],"hv":[[11.72,0.34],[12.26,0.34],[12.8,0.4]],"hp":[[13.4,0.4],[14,0.5],[14.7,0.4]],"hm":[[15.3,0.35],[15.85,0.28]],"b":[[16.33,0.28],[16.81,0.28]],"thk":[[17.29,0.18],[17.67,0.2]],"thw":[[18.07,0.17],[18.44,0.2]],"bash":[[18.84,0.32],[19.36,0.32]],"brk":[[19.88,0.5]],"ram":[[20.58,0.7]],"gr":[[21.48,0.42],[22.1,0.42],[22.72,0.42],[23.34,0.42],[23.96,0.42],[24.58,0.42],[25.2,0.42],[25.82,0.42]],"die":[[26.44,1.38],[28.02,0.8],[29.02,1.6],[30.82,1.15],[32.17,0.86],[33.23,0.98],[34.41,1.24],[35.85,1.28],[37.33,0.98]],"neigh":[[38.51,2.2]],"hoof":[[40.91,0.17],[41.28,0.17],[41.65,0.17],[42.02,0.17],[42.39,0.17]],"boru":[[42.76,4.8]],"kal":[[47.76,10.4]]};
// tür: [ses şiddeti, hız oynaması, aynı türden iki ses arası en az sn]
const SES_AYAR = { c: [0.85, 0.07, 0.03], w: [0.6, 0.1, 0.03], h: [0.75, 0.1, 0.03], hv: [0.95, 0.08, 0.05], hp: [0.5, 0.1, 0.05], hm: [0.5, 0.1, 0.05], b: [0.6, 0.08, 0.03], thk: [0.7, 0.12, 0.03], thw: [0.7, 0.12, 0.03], bash: [0.85, 0.08, 0.05], brk: [0.9, 0.06, 0.05], ram: [1, 0.05, 0.1], gr: [0.5, 0.09, 0.12], die: [0.85, 0.09, 0.15], neigh: [0.8, 0.08, 0.3], hoof: [0.35, 0.12, 0.02], boru: [0.55, 0, 2] };
const SES = { b: null, yuk: 0, son: {}, ge: {}, cikis: null, boru: 0, lvl: Math.max(0, Math.min(100, +(localStorage.getItem('sancak-sesvol') ?? 80) || 0)) };
function sesCikis() { // bütün savaş sesleri buradan geçer: ses ayarı + üst üste binince patlamayı önleyen sıkıştırıcı
  if (!SES.cikis) { const g = actx.createGain(), k = actx.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 6; k.attack.value = 0.003; k.release.value = 0.2; g.gain.value = SES.lvl / 80; g.connect(k); k.connect(actx.destination); SES.cikis = g; }
  return SES.cikis;
}
function sesKes(ab, bas, sur, bosluk) { // mp3 açılınca birkaç ms kayabilir: baştaki sessizlik burada atılır
  const sr = ab.sampleRate, d = ab.getChannelData(0); let i = Math.max(0, Math.round((bas - 0.06) * sr)); const n = Math.round(sur * sr);
  if (!bosluk) { const son = i + Math.round(0.16 * sr); let j = i; while (j < son && Math.abs(d[j]) < 0.015) j++; i = j < son ? Math.max(i, j - Math.round(0.002 * sr)) : i + Math.round(0.06 * sr); }
  const b = actx.createBuffer(1, n, sr); b.getChannelData(0).set(d.subarray(i, i + n)); return b;
}
async function sesYukle() { // ilk dokunuşta bir kez; gelmezse 30 sn sonra yeniden denenebilir
  if (SES.b || SES.yuk || !actx) return; SES.yuk = 1;
  try {
    const r = await fetch('assets/ses/savas.mp3'); if (!r.ok) throw 0;
    const veri = await r.arrayBuffer(), ab = await new Promise((ok, no) => { const p = actx.decodeAudioData(veri, ok, no); if (p && p.catch) p.catch(no); }), B = {};
    for (const k in SES_YER) B[k] = SES_YER[k].map(([a, s]) => sesKes(ab, a, s, k === 'kal'));
    SES.b = B; if (amb) { amb.src.stop(); amb = null; } // kalabalık uğultusu kayıtla yeniden kurulur
  } catch (e) { setTimeout(() => { SES.yuk = 0; }, 30000); }
}
function sesCal(tur, vol) { // kayıt çaldıysa true
  const L = SES.b && SES.b[tur], A = SES_AYAR[tur]; if (!L || !A) return false;
  const t = actx.currentTime; if (t - (SES.son[tur] ?? -9) < A[2]) return true; SES.son[tur] = t;
  let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === SES.ge[tur]) i = (i + 1) % L.length; SES.ge[tur] = i; // aynı kayıt art arda çalmaz
  const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = L[i]; s.playbackRate.value = 1 + (Math.random() * 2 - 1) * A[1]; g.gain.value = A[0] * vol;
  s.connect(g); g.connect(sesCikis()); s.start(); return true;
}
function sesBoru() { // savaş başlarken bir kez savaş borusu
  if (gameState !== 'battle' || siegeState.walk || result) { SES.boru = 0; return; }
  if (deployT > 0 || SES.boru || !actx) return; SES.boru = 1; sesCal('boru', 1);
}
