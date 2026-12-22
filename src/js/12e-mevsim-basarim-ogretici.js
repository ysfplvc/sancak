// ---------- 1.57.0: MEVSİMLER, BAŞARIMLAR VE HİKÂYELİ ÖĞRETİCİ ----------
// MEVSİMLER: takvimden gelir (21 günde bir değişir; ev sahibi ve misafir aynı günü bildiği için ağdan ayrıca bir şey gitmez).
//  İlkbahar: gönüllüler daha çabuk yazılır. Yaz: kuru yollar, birlikler biraz hızlı.
//  Sonbahar: hasat, erzak ucuz, yapraklar sararır. Kış: kar, yollar yavaş, erzak pahalı, gönüllü az.
function seasonIdx(d) { return Math.floor((d ?? (worldState.day || 0)) / SEASON_DAYS) % 4; }
const SEASON_IC = ['🌸', '☀️', '🍂', '❄️'];
function seasonSpd() { const s = seasonIdx(); return s === 3 ? 0.8 : s === 1 ? 1.05 : 1; }
function seasonFood() { const s = seasonIdx(); return s === 3 ? 1.4 : s === 2 ? 0.8 : 1; }
function seasonRegenT() { const s = seasonIdx(); return s === 0 ? 0.83 : s === 3 ? 1.2 : 1; } // gönüllü yenilenme süresi çarpanı
const SEASON_NEWS = [
  '🌸 İlkbahar geldi: karlar eridi, köylüler gönüllü yazılmaya istekli.',
  '☀️ Yaz geldi: yollar kurudu, birlikler biraz daha hızlı yürüyor.',
  '🍂 Sonbahar geldi: hasat kaldırıldı, erzak ucuzladı.',
  '❄️ Kış geldi: yollar karla kaplandı (%20 yavaş), erzak pahalandı, gönüllü azaldı.'
];
const SEASON_FX = ['Gönüllüler %20 çabuk gelir', 'Yollar kuru: birlikler %5 hızlı', 'Hasat: erzak %20 ucuz', 'Kar: yollar %20 yavaş, erzak %40 pahalı'];
// Görünüm: arazi ve ağaç malzemelerine küçük bir renk eki (kar beyazı, güz turuncusu). Değer değişince yeniden derleme gerekmez.
const SEASON_U = { snow: { value: 0 }, aut: { value: 0 }, spr: { value: 0 } }; // 1.73.0: spr: ilkbahar (yeni ekin)
const SEASON_GLSL = {
  g: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.88, 0.94) * (0.62 + 0.9 * dot(diffuseColor.rgb, vec3(0.33))), uSnow * 0.66);\n' +
     'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.25, 0.94, 0.58), uAut * 0.6);',
  p: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.95), uSnow * 0.42);',
  r: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.45, 0.4), uSnow * 0.62);\n' +
     'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.46, 0.12) * (0.7 + diffuseColor.g), uAut * 0.68);',
  // 1.73.0: çatı, yol ve ekin
  c: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.95) * (0.72 + 0.6 * dot(diffuseColor.rgb, vec3(0.33))), uSnow * 0.8);',
  y: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88) * (0.5 + 1.4 * dot(diffuseColor.rgb, vec3(0.33))), uSnow * 0.55);',
  f: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.27, 0.06) * (0.6 + diffuseColor.g), uSpr * 0.85);\n' +
     'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.24, 0.12) * (0.6 + diffuseColor.g), uAut * 0.8);\n' +
     'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.88, 0.94), uSnow * 0.78);'
};
function seasonMat(m, kind) {
  if (!m || !SEASON_GLSL[kind]) return;
  m.onBeforeCompile = sh => {
    sh.uniforms.uSnow = SEASON_U.snow; sh.uniforms.uAut = SEASON_U.aut; sh.uniforms.uSpr = SEASON_U.spr;
    sh.fragmentShader = 'uniform float uSnow;\nuniform float uAut;\nuniform float uSpr;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + SEASON_GLSL[kind]);
  };
  m.customProgramCacheKey = () => 'season_' + kind;
  m.needsUpdate = true;
}
// Mevsim görünümü mevsimin ilk ve son iki gününde yumuşakça geçer
function applySeasonLook() {
  const d = (worldState && worldState.day) || 0, s = seasonIdx(d), f = d % SEASON_DAYS;
  let snow = s === 3 ? 1 : 0, aut = s === 2 ? 1 : 0;
  if (s === 3 && f < 2) snow = (f + 1) / 3;
  if (s === 0 && f < 2 && d >= SEASON_DAYS * 4) snow = 1 - (f + 1) / 3; // ilk baharda erimeyecek kar yok
  if (s === 2 && f < 2) aut = (f + 1) / 3;
  if (s === 3 && f < 2) aut = 1 - (f + 1) / 3;
  SEASON_U.snow.value = snow; SEASON_U.aut.value = aut;
  SEASON_U.spr.value = s === 0 ? 1 : s === 1 && f < 2 ? 1 - (f + 1) / 3 : 0;
}
function seasonDay() {
  const d = worldState.day || 0;
  if (d > 0 && d % SEASON_DAYS === 0) wnews(SEASON_NEWS[seasonIdx(d)], 1);
}

// ---------- BAŞARIMLAR: küçük hedefler, küçük ödüller (oyuncu kaydında: PL(slot).ach = { kimlik: gün }) ----------
const ownsAny = (slot, ty) => SETTLEMENTS.some(s => s.fief === slot + 1 && (!ty || ty.includes(s.type)));
const friendLords = slot => { const lr = PL(slot).lr || {}; return Object.values(lr).filter(v => v >= 50).length; };
const ACHS = [
  ['ilkkan', '🗡️', 'İlk kan', 'İlk savaşını kazan', (ps) => (ps.bw || 0) >= 1, { g: 50 }],
  ['bolukbasi', '👥', 'Bölükbaşı', 'Birliğini 30 askere çıkar', (ps, sl) => partyCount(worldState.parties[sl]) >= 30, { r: 5 }],
  ['yoldas', '🤝', 'Yol arkadaşı', 'Bir yoldaş kirala', (ps, sl) => cmpCnt(sl) >= 1, { r: 3 }],
  ['sampiyon', '🏆', 'Şampiyon', 'Bir turnuva kazan', (ps) => (ps.twN || 0) >= 1, { r: 10 }],
  ['savasbeyi', '⚔️', 'Savaş beyi', '25 savaş kazan', (ps) => (ps.bw || 0) >= 25, { g: 400, r: 10 }],
  ['timar', '🏡', 'Tımar sahibi', 'Bir yerleşkenin sahibi ol', (ps, sl) => ownsAny(sl), { r: 10 }],
  ['fatih', '🏰', 'Fatih', 'Bir kaleyi ya da şehri kuşatarak al', (ps) => (ps.sw || 0) >= 1, { g: 300, r: 15 }],
  ['esirci', '⛓️', 'Esir avcısı', 'Bir lordu esir al', (ps) => (ps.capN || 0) >= 1, { r: 8 }],
  ['dostmeclisi', '🫱', 'Dost meclisi', '5 lordla ilişkini +50 yap', (ps, sl) => friendLords(sl) >= 5, { i: 20 }],
  ['hanedan', '💍', 'Hanedan', 'Evlen', (ps) => !!ps.spouse, { r: 10 }],
  ['fitne', '🕵️', 'Fitne', 'Bir casusla isyan çıkar', (ps) => (ps.riotN || 0) >= 1, { r: 5 }],
  ['hazine', '💰', 'Hazine', 'Kesende 5000 altın biriksin', (ps) => ps.gold >= 5000, { r: 10 }],
  ['unlu', '⭐', 'Dillere destan', 'Ününü 500\'e çıkar', (ps) => (ps.renown || 0) >= 500, { i: 30 }],
  ['taht', '👑', 'Taht', 'Kendi krallığını kur', () => !!worldState.realm, { r: 25 }]
];
const achRewardTxt = w => [w.g ? `+${w.g}🪙` : '', w.r ? `+${w.r} ün` : '', w.i ? `+${w.i}🔷` : ''].filter(Boolean).join(', ');
function achCheck() {
  if (mode === 'client' || gameState !== 'world') return;
  for (const sl of activeSlots()) {
    const ps = PL(sl); if (!ps) continue;
    ps.ach = ps.ach || {};
    for (const [id, ic, n, , ok, w] of ACHS) {
      if (ps.ach[id] !== undefined) continue;
      let done = false; try { done = !!ok(ps, sl); } catch (e) { }
      if (!done) continue;
      ps.ach[id] = worldState.day || 0;
      ps.gold += w.g || 0; ps.renown = (ps.renown || 0) + (w.r || 0); ps.inf = (ps.inf || 0) + (w.i || 0);
      wnews(`🏅 ${names[sl]} başarım kazandı: ${ic} ${n} (${achRewardTxt(w)})`, 1);
      if (sl === mySlot()) showToast(`🏅 Başarım: ${ic} ${n} · ${achRewardTxt(w)}`);
    }
  }
}
function achHtml(ms) {
  const a = PL(ms).ach || {}, got = ACHS.filter(x => a[x[0]] !== undefined).length;
  let h = `<div class="sec-h">🏅 Başarımlar (${got}/${ACHS.length})</div>`;
  for (const [id, ic, n, desc, , w] of ACHS) {
    const on = a[id] !== undefined;
    h += `<div class="list-row" style="opacity:${on ? 1 : 0.55}"><span>${on ? ic : '🔒'} <b>${n}</b> <small style="opacity:.85">· ${desc}</small></span><small>${on ? '✔ ' + dateText(a[id]) : achRewardTxt(w)}</small></div>`;
  }
  return h;
}
