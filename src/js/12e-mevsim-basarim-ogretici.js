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
const SEASON_U = { snow: { value: 0 }, aut: { value: 0 } };
const SEASON_GLSL = {
  g: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.88, 0.94) * (0.62 + 0.9 * dot(diffuseColor.rgb, vec3(0.33))), uSnow * 0.66);\n' +
     'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.25, 0.94, 0.58), uAut * 0.6);',
  p: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.95), uSnow * 0.42);',
  r: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.45, 0.4), uSnow * 0.62);\n' +
     'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.46, 0.12) * (0.7 + diffuseColor.g), uAut * 0.68);'
};
function seasonMat(m, kind) {
  if (!m || !SEASON_GLSL[kind]) return;
  m.onBeforeCompile = sh => {
    sh.uniforms.uSnow = SEASON_U.snow; sh.uniforms.uAut = SEASON_U.aut;
    sh.fragmentShader = 'uniform float uSnow;\nuniform float uAut;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + SEASON_GLSL[kind]);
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
  ['yoldas', '🤝', 'Yol arkadaşı', 'Bir yoldaş kirala', (ps, sl) => cmpList(sl).length >= 1, { r: 3 }],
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

// ---------- HİKÂYELİ ÖĞRETİCİ: yaşlı ozan anlatır, her bölümün küçük bir hedefi var ----------
// İlk seferde sorulur; kapatılırsa ipuçlarıyla birlikte susar. Menüden yeniden açılabilir. Bölüm oyuncu kaydında: PL(slot).tut
let tutPref = localStorage.getItem('sancak-tut'); // null: hiç sorulmadı, '1' açık, '0' kapalı
const tutOn = () => tutPref !== '0';
const TUT = [
  { t: 'Kül ve sancak', s: 'Otur da dinle, yiğit. Köyünü yakan haydutların dumanı hâlâ gökte. Elinde babandan kalan sancak, yanında bir avuç cesur adam var. Hikâye burada başlar. Önce yola düş: haritada bir yere dokun, birliğin oraya yürüsün.', g: 'Haritada bir yere yürü', ok: (ps, p) => p && Math.hypot(p.x - (ps.tutX ?? p.x), p.z - (ps.tutZ ?? p.z)) > 25 },
  { t: 'İlk konak', s: 'Yol yorar, yürek bilenir. En yakın köye, kaleye ya da şehre gir. Orada ekmek var, insan var, umut var.', g: 'Bir yerleşkeye gir', ok: (ps, p) => p && p.inS > 0 },
  { t: 'Gönüllüler', s: 'Köylüler zayıf görünür ama göğüslerinde kor yanar. Yerleşke panelinden gönüllü topla. On kişi olunca yollar sana daha az korkunç gelir.', g: 'Birliğini 10 askere çıkar', ok: (ps, p) => p && partyCount(p) >= 10 },
  { t: 'Azık', s: 'Aç asker savaşmaz, kaçar. Pazardan ya da panelden erzak al. Erzak biterse moral erir, askerler dağılır.', g: 'Erzağını 60\'a çıkar', ok: ps => ps.food >= 60 },
  { t: 'İlk kan', s: 'Yollarda haydutlar dolaşır; ilk sınavın onlar. Bir çeteye yürü ve savaş. Savaştan önce 15 saniye kuş bakışı askerlerini dizebilirsin: grubu seç, araziye dokun, emrini ver. Tepeyi tutan avantajlıdır.', g: 'Bir savaş kazan', ok: ps => (ps.bw || 0) >= 1 },
  { t: 'Kılıç bilenir', s: 'Sağ kalan asker deneyim kazanır. Komutan & Birlik ekranında askerlerini bir üst basamağa terfi ettir. Usta asker, üç acemiye bedeldir.', g: 'Bir askerini 2. seviyeye çıkar', ok: (ps, p) => p && Object.keys(p.roster || {}).some(k => (p.roster[k] || 0) > 0 && TROOP_TYPES[k] && TROOP_TYPES[k].tier >= 2) },
  { t: 'Yol arkadaşı', s: 'Tek kanatla kuş uçmaz. Şehir ve kale hanlarında iş arayan ustalar oturur: asker, tüccar, hekim, mühendis, soylu. Birini yanına al. Yoldaşların savaşta da yanında dövüşür.', g: 'Bir yoldaş kirala', ok: (ps, p, sl) => cmpList(sl).length >= 1 },
  { t: 'Ad kazanmak', s: 'Ün kapıları açar. Zaferler, görevler ve turnuvalarla ününü 50\'ye çıkar; lordlar seni ciddiye almaya başlar.', g: 'Ününü 50\'ye çıkar', ok: ps => (ps.renown || 0) >= 50 }
];
const TUT_END = 'Benim anlatacaklarım bu kadar, yiğit. Bundan sonrasını sen yazacaksın: lordlara katıl ya da onlara kafa tut, kale al, krallık kur. Sancağın yere düşmesin.';
let storyOpen = 0;
function storyShow(title, text, btns) {
  let m = $('tutModal');
  if (!m) return;
  $('tutTitle').textContent = title; $('tutText').textContent = text;
  const b = $('tutBtns'); b.innerHTML = '';
  for (const [lab, fn, cls] of btns) { const x = document.createElement('button'); x.className = 'btn ' + (cls || ''); x.textContent = lab; x.onclick = () => { storyClose(); fn && fn(); }; b.appendChild(x); }
  m.classList.remove('hidden'); storyOpen = 1;
  talkPortrait('tutPic', { k: 'ozan', t: 'civ', seed: 77 });
}
function storyClose() { const m = $('tutModal'); if (m) m.classList.add('hidden'); storyOpen = 0; }
function setTutPref(on) {
  tutPref = on ? '1' : '0'; try { localStorage.setItem('sancak-tut', tutPref); } catch (e) { }
  const b = $('btnTutToggle'); if (b) b.textContent = '📖 Öğretici: ' + (on ? 'Açık' : 'Kapalı');
  if (!on) { tipQueue.length = 0; showTip(); }
  tutGoalUI();
}
function tutStart(ps, p) { ps.tutX = p ? p.x : 0; ps.tutZ = p ? p.z : 0; }
function tutShowChapter(i, first) {
  const c = TUT[i]; if (!c) return;
  const head = `📖 Bölüm ${i + 1}/${TUT.length} · ${c.t}`;
  const txt = c.s + '\n\n🎯 Hedef: ' + c.g;
  if (first) storyShow(head, txt, [['📖 Hikâyeyle başla', () => setTutPref(true), 'primary'], ['Öğreticiyi kapat', () => setTutPref(false)]]);
  else storyShow(head, txt, [['Devam', null, 'primary'], ['Öğreticiyi kapat', () => setTutPref(false)]]);
}
function tutGoalUI() {
  const el = $('tutGoal'); if (!el) return;
  const ps = PL(mySlot()), i = ps && ps.tut;
  const show = tutOn() && gameState === 'world' && ps && i !== undefined && i < TUT.length && !storyOpen;
  el.classList.toggle('hidden', !show);
  if (show) { const t = `📖 ${i + 1}/${TUT.length} · ${TUT[i].g}`; if (el.textContent !== t) el.textContent = t; }
}
let tutT = 0;
function tutTick(dt) {
  tutT -= dt || 0.1; if (tutT > 0) return; tutT = 0.5;
  tutGoalUI();
  if (gameState !== 'world' || !tutOn() || storyOpen || mode === 'client' || !$('storyModal').classList.contains('hidden')) return; // giriş hikâyesi bitince başlar // misafirin kaydı ev sahibinden gelir
  const sl = mySlot(), ps = PL(sl), p = worldState.parties[sl];
  if (!ps || !p) return;
  if (ps.tut === undefined) { // eski kayıtta ya da ilerlemiş seferde öğretici baştan başlamaz
    ps.tut = (worldState.day || 0) > 2 || (ps.bw || 0) > 0 ? TUT.length : 0;
    if (ps.tut === 0) { tutStart(ps, p); tutShowChapter(0, tutPref === null); }
    return;
  }
  if (ps.tut >= TUT.length) return;
  let ok = false; try { ok = TUT[ps.tut].ok(ps, p, sl); } catch (e) { }
  if (!ok) return;
  ps.tut++; tutStart(ps, p);
  if (ps.tut < TUT.length) tutShowChapter(ps.tut);
  else storyShow('📖 Son söz', TUT_END, [['Yola devam', null, 'primary']]);
}
