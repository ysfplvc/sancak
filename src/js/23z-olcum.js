// ---------- PERFORMANS ÖLÇÜMÜ ----------
// Ayarlar → Performans ve ısı → "Ölçümü başlat". Kapalıyken frame() içinde yalnız bir "açık mı" sorusu sorulur.
// Kare ortalamalarına yalnız savaş kareleri girer (menü, harita, gezinti, diziliş ve duraklama girmez). Ölçüm 5 saniyede bir ve sayfa gizlenince kaydedilir;
// sayfa yenilenirse kaldığı yerden sürer. Tarayıcı pil sıcaklığını ve mAh'yi okuyamaz: bunlar için değer gösterilmez.
const OLC_KEY = 'sancak-olcum', OLC_SON = 'sancak-olcum-son', OLC_KUTU = 2000; // kare süresi kutuları: 0,1 ms'lik, 200 ms'ye kadar
const OLC = { on: false, d: null, h: null, t: 0, pv: 0, sav: false, vis: 0, sv: 0, ext: null, bos: [], bek: [], hud: '' };
const olcYeni = () => ({ t0: Date.now(), son: Date.now(), ak: 0, n: 0, kt: 0, ust: 0, cn: 0, ct: 0, gn: 0, gt: 0, dc: 0, uc: 0, ek: {}, p0: null, p1: null, sj: 0, gx: 0 });
const olcV = (x, k = 1) => x.toFixed(k).replace('.', ',');
const olcSn = s => { s = Math.max(0, Math.round(s)); return s >= 3600 ? `${Math.floor(s / 3600)} sa ${Math.floor(s % 3600 / 60)} dk` : s >= 60 ? `${Math.floor(s / 60)} dk ${s % 60} sn` : `${s} sn`; };

// ---- frame() kancaları ----
function olcBas(now, cap) { // karenin başı: kare sınırına takılan çağrılar buraya hiç gelmez
  OLC.t = performance.now();
  OLC.sav = gameState === 'battle' && !siegeState.walk && deployT <= 0 && !result && cap === fpsCap;
  if (!OLC.sav) { OLC.pv = 0; return; }
  if (OLC.pv) { const k = now - OLC.pv, D = OLC.d; D.n++; D.kt += k; const i = Math.min(OLC_KUTU, Math.round(k * 10)); OLC.h[i]++; if (i === OLC_KUTU) D.ust += k; }
  OLC.pv = now;
}
function olcCiz() { // ana çizim: ekran kartı süresi + çizim sayısı (gölge çizimi de içinde)
  const x = OLC.ext, gl = renderer.getContext(), q = OLC.sav && x && OLC.bek.length < 8 ? OLC.bos.pop() || gl.createQuery() : null, I = renderer.info;
  I.autoReset = false; I.reset();
  if (q) gl.beginQuery(x.TIME_ELAPSED_EXT, q);
  renderer.render(scene, camera);
  if (q) { gl.endQuery(x.TIME_ELAPSED_EXT); OLC.bek.push(q); }
  I.autoReset = true;
  if (x && OLC.bek.length && gl.getQueryParameter(OLC.bek[0], gl.QUERY_RESULT_AVAILABLE)) { // sonuç birkaç kare sonra hazır olur
    if (gl.getParameter(x.GPU_DISJOINT_EXT)) { for (const b of OLC.bek) gl.deleteQuery(b); OLC.bek.length = 0; } // saat bozuldu: bekleyen örnekler atılır
    else while (OLC.bek.length && gl.getQueryParameter(OLC.bek[0], gl.QUERY_RESULT_AVAILABLE)) { const b = OLC.bek.shift(); OLC.d.gt += gl.getQueryParameter(b, gl.QUERY_RESULT) / 1e6; OLC.d.gn++; OLC.bos.push(b); }
  }
  if (OLC.sav) { const D = OLC.d; D.dc += I.render.calls; D.uc += I.render.triangles; D.ct += performance.now() - OLC.t; D.cn++; }
}
const _olcB = new THREE.Vector2();
function olcTick() { // yarım saniyede bir (perfTick)
  const D = OLC.d, t = performance.now(); if (OLC.vis) D.ak += t - OLC.vis; OLC.vis = t; D.son = Date.now();
  if (OLC.sav) { const b = renderer.getDrawingBufferSize(_olcB), k = `${b.x}×${b.y}|${QUALITY[qual].n}|${fpsCap || 'yok'}|${innerWidth}×${innerHeight}|${olcV(devicePixelRatio, 2)}`; D.ek[k] = (D.ek[k] || 0) + 1; }
  if (t - OLC.sv > 5000) olcYaz();
  const s = `● Ölçüm ${olcSn(D.ak / 1000)}` + (OLC.sav && D.cn ? ` · işlemci ${olcV(D.ct / D.cn)}` + (D.gn ? ` · ekran k. ${olcV(D.gt / D.gn)}` : '') + ' ms' : '');
  if (s !== OLC.hud) $('olcTxt').textContent = OLC.hud = s;
}

// ---- kayıt ----
function olcYaz() { OLC.sv = performance.now(); const h = []; OLC.h.forEach((n, i) => { if (n) h.push(i, n); }); lsSet(OLC_KEY, JSON.stringify({ d: OLC.d, h })); }
function olcGizli(e) { // sekme gizlenince etkin süre durur
  if (document.hidden || e.type === 'pagehide') { const t = performance.now(); if (OLC.vis) OLC.d.ak += t - OLC.vis; OLC.vis = 0; OLC.d.son = Date.now(); olcYaz(); }
  else { OLC.vis = performance.now(); OLC.pv = 0; }
}
async function olcPil(ilk) { // pil yüzdesi (tarayıcı %1'lik adımla verir)
  if (!navigator.getBattery) return; const D = OLC.d;
  try {
    const b = await navigator.getBattery(), oku = () => { D.p1 = Math.round(b.level * 100); if (ilk && D.p0 === null) D.p0 = D.p1; if (b.charging) D.sj = 1; };
    oku(); if (ilk) { OLC.pil = b; OLC.pilF = oku; b.addEventListener('levelchange', oku); b.addEventListener('chargingchange', oku); }
  } catch (e) { }
}
function olcAc(kayit) {
  const D = OLC.d = kayit ? Object.assign(olcYeni(), kayit.d) : olcYeni(); OLC.h = new Uint32Array(OLC_KUTU + 1);
  if (kayit) for (let i = 0; i < kayit.h.length; i += 2) OLC.h[kayit.h[i]] = kayit.h[i + 1];
  OLC.ext = renderer.getContext().getExtension('EXT_disjoint_timer_query_webgl2'); if (OLC.ext) D.gx = 1;
  OLC.pv = 0; OLC.sv = performance.now(); OLC.vis = document.hidden ? 0 : performance.now(); OLC.hud = ''; OLC.on = true;
  $('olcTxt').textContent = '● Ölçüm'; $('olcTxt').classList.remove('hidden');
  document.addEventListener('visibilitychange', olcGizli); addEventListener('pagehide', olcGizli);
  olcPil(true); olcEtiket(); olcYaz();
}
function olcSifirla() { OLC.d = olcYeni(); OLC.h = new Uint32Array(OLC_KUTU + 1); if (OLC.ext) OLC.d.gx = 1; OLC.pv = 0; OLC.vis = performance.now(); if (OLC.pilF) OLC.pilF(); OLC.d.p0 = OLC.d.p1; olcYaz(); } // 2.5.0: kuşatma testi temiz ölçümle başlar
async function olcKapat() {
  const D = OLC.d; if (OLC.vis) D.ak += performance.now() - OLC.vis; D.son = Date.now(); OLC.on = false;
  document.removeEventListener('visibilitychange', olcGizli); removeEventListener('pagehide', olcGizli);
  await olcPil(false); if (OLC.pil) { OLC.pil.removeEventListener('levelchange', OLC.pilF); OLC.pil.removeEventListener('chargingchange', OLC.pilF); OLC.pil = null; }
  const gl = renderer.getContext(); for (const q of OLC.bek.concat(OLC.bos)) gl.deleteQuery(q); OLC.bek = []; OLC.bos = [];
  $('olcTxt').classList.add('hidden'); lsSet(OLC_SON, JSON.stringify(olcSonuc(D, OLC.h))); try { localStorage.removeItem(OLC_KEY); } catch (e) { }
  olcEtiket(); olcGoster();
}

// ---- sonuç ----
function olcSonuc(D, H) { // satırlar: [ad, değer]
  let kal = Math.ceil(D.n * 0.05), top = 0; const pay = kal;
  for (let i = OLC_KUTU; i >= 0 && kal > 0; i--) { const n = Math.min(kal, H[i]); if (n) { top += n * (i === OLC_KUTU ? D.ust / H[i] : i / 10); kal -= n; } }
  const ek = Object.entries(D.ek).sort((a, b) => b[1] - a[1]), [coz, kal2, sin, ekr, po] = ek.length ? ek[0][0].split('|') : ['–', '–', '–', '–', '–'], gpu = D.gn ? D.gt / D.gn : 0;
  const R = [
    ['Ortalama FPS', D.n ? olcV(D.n * 1000 / D.kt) : '–'], ['En yavaş %5 kare', pay ? olcV(top / pay) + ' ms' : '–'],
    ['İşlemci', D.cn ? olcV(D.ct / D.cn, 2) + ' ms' : '–'], ['Ekran kartı', gpu > 0.005 ? olcV(gpu, 2) + ' ms' : D.gx && !D.cn ? '–' : 'okunamıyor'],
    ['Çizim sayısı', D.cn ? String(Math.round(D.dc / D.cn)) : '–'], ['Üçgen', D.cn ? Math.round(D.uc / D.cn).toLocaleString('tr-TR') : '–'],
    ['Çizim çözünürlüğü', coz], ['Kalite · FPS sınırı', `${kal2} · ${sin}`], ['Ekran · piksel oranı', `${ekr} · ${po}`],
    ['Pil', D.p0 === null ? 'okunamıyor' : `başta %${D.p0}, sonda %${D.p1}`], ['Toplam süre', olcSn((D.son - D.t0) / 1000)], ['Ekranda etkin', olcSn(D.ak / 1000)], ['Ölçülen savaş', olcSn(D.kt / 1000)]
  ], N = [];
  if (!D.n) N.push('Savaş karesi yok: ölçüm açıkken bir savaşa gir.');
  if (ek.length > 1) N.push('Ölçüm sırasında çözünürlük ya da kalite değişti; en uzun kullanılan yazıldı.');
  if (D.sj) N.push('Cihaz şarja takılıydı: pil sonucu geçersiz.');
  if (D.p0 !== null) N.push('Pil %1\'lik adımla okunur; kısa ölçümde değişmeyebilir.');
  N.push('Pil sıcaklığı ve mAh tarayıcıdan okunamaz.');
  return { v: VERSION, z: new Date(D.son).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }), R, N };
}
const olcSonOku = () => { try { return JSON.parse(lsGet(OLC_SON)); } catch (e) { return null; } };
function olcGoster() {
  const S = olcSonOku(); if (!S) return;
  $('olcBody').innerHTML = `<div class="olc-t">${S.R.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div><div class="olc-n">${S.N.join(' ')}<br>Sancak ${S.v} · ${S.z}</div>`;
  $('olcModal').classList.remove('hidden');
}
function olcEtiket() { $('btnOlc').textContent = OLC.on ? '📈 Ölçümü bitir' : '📈 Ölçümü başlat'; $('btnOlcSon').classList.toggle('hidden', OLC.on || !lsGet(OLC_SON)); }
$('btnOlc').onclick = () => { if (OLC.on) olcKapat(); else { olcAc(); showToast('📈 Ölçüm başladı. Savaşa gir, bitince Ayarlar’dan bitir.'); } };
$('btnOlcSon').onclick = olcGoster;
$('olcKopya').onclick = async () => {
  const S = olcSonOku(); if (!S) return; const t = [`Sancak ${S.v} ölçümü · ${S.z}`, ...S.R.map(r => r.join(': ')), ...S.N].join('\n'); let ok = false;
  try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = document.createElement('textarea'); a.value = t; $('olcModal').append(a); a.select(); try { ok = document.execCommand('copy'); } catch (_) { } a.remove(); }
  $('olcKopya').textContent = ok ? 'Kopyalandı' : 'Kopyalanamadı, ekran görüntüsü al'; setTimeout(() => { $('olcKopya').textContent = 'Kopyala'; }, 2000);
};
olcEtiket();
{ let k = null; try { k = JSON.parse(lsGet(OLC_KEY)); } catch (e) { } if (k && k.d && k.h) olcAc(k); } // yarım kalan ölçüm sürer
