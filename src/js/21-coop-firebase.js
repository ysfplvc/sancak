// ---------- 2 KİŞİLİK CO-OP AĞ KATMANI: FIREBASE (Google ile giriş + Realtime Database) ----------
// Kurulum: Firebase Console > Proje ayarları > "Web uygulaması" yapılandırmasındaki değerleri buraya yapıştır.
// Bu değerler gizli değildir; güvenliği Realtime Database kuralları sağlar (README'ye bak).
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCdWTO4_icrB9OiwbnUD_MP91OtA7qDVMA',
  authDomain: 'warbandmobile.firebaseapp.com',
  databaseURL: 'https://warbandmobile-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'warbandmobile',
  storageBucket: 'warbandmobile.firebasestorage.app',
  messagingSenderId: '353796316787',
  appId: '1:353796316787:web:0e0d3e984f54d89d7b5406'
};
const FB_SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const hasFirebaseConfig = () => !!(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.databaseURL);

let fb = null, fbUser = null, roomCode = '', netUnsubs = [];
let hostOnline = false, guestOnline = false, joined = false;
const roomPath = (sub = '') => 'rooms/' + roomCode + (sub ? '/' + sub : '');

// Firebase'i yalnız gerektiğinde yükle (tek kişilik oyun internetsiz de açılır).
// Test için window.SANCAK_FB_MOCK aynı arayüzü sağlayabilir.
async function loadFirebase() {
  if (fb) return fb;
  if (window.SANCAK_FB_MOCK) { fb = await window.SANCAK_FB_MOCK(); return fb; }
  if (!hasFirebaseConfig()) throw new Error('no-config');
  const [A0, A, D] = await Promise.all([import(FB_SDK + 'firebase-app.js'), import(FB_SDK + 'firebase-auth.js'), import(FB_SDK + 'firebase-database.js')]);
  const app = A0.initializeApp(FIREBASE_CONFIG);
  const auth = A.getAuth(app), db = D.getDatabase(app);
  const r = p => D.ref(db, p);
  A.getRedirectResult(auth).catch(() => { });
  fb = {
    onAuth: cb => A.onAuthStateChanged(auth, cb),
    signIn: async () => {
      const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
      try { await A.signInWithPopup(auth, p); }
      catch (e) {
        if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) await A.signInWithRedirect(auth, p);
        else throw e;
      }
    },
    signOut: () => A.signOut(auth),
    set: (p, v) => D.set(r(p), v),
    update: (p, v) => D.update(r(p), v),
    get: async p => (await D.get(r(p))).val(),
    push: (p, v) => D.push(r(p), v),
    remove: p => D.remove(r(p)),
    onValue: (p, cb) => D.onValue(r(p), s => cb(s.val())),
    onChildAdded: (p, cb) => D.onChildAdded(r(p), s => cb(s.key, s.val())),
    onDisconnect: p => D.onDisconnect(r(p)),
    onConnected: cb => D.onValue(r('.info/connected'), s => cb(!!s.val())),
    now: () => D.serverTimestamp(),
  };
  return fb;
}

const genCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
function setStatus(t) { $('status').textContent = t; }

// ---- Giriş (Google) ----
function renderAuth() {
  const ok = !!fbUser;
  $('btnGoogle').classList.toggle('hidden', ok);
  $('userChip').classList.toggle('hidden', !ok);
  if (ok) $('userName').textContent = '👤 ' + (fbUser.displayName || fbUser.email || 'Oyuncu');
  for (const id of ['btnHost', 'btnJoin', 'code']) $(id).disabled = !ok;
  if (ok) listCloudCampaigns(); else $('campList').innerHTML = '';
  $('coopHint').textContent = ok ? '' : (hasFirebaseConfig() || window.SANCAK_FB_MOCK ? 'Arkadaşınla oynamak için Google ile giriş yap.' : 'Çevrimiçi oyun için Firebase ayarı henüz yapılmadı (README).');
}
async function initAuth() {
  renderAuth();
  if (!hasFirebaseConfig() && !window.SANCAK_FB_MOCK) return;
  try {
    await loadFirebase();
    fb.onAuth(u => {
      fbUser = u || null;
      renderAuth();
    });
  } catch (e) { $('coopHint').textContent = 'Firebase yüklenemedi (internet?).'; }
}
$('btnGoogle').onclick = async () => {
  try { await loadFirebase(); await fb.signIn(); }
  catch (e) {
    const c = e && e.code || e.message || '';
    setStatus(c === 'no-config' ? 'Firebase ayarı yapılmadı.' : c === 'auth/unauthorized-domain' ? 'Bu site adresi Firebase\'de yetkili alan olarak eklenmemiş (Authentication > Settings > Authorized domains).' : c === 'auth/popup-closed-by-user' ? 'Giriş penceresi kapatıldı.' : 'Giriş başarısız: ' + c);
  }
};
$('btnSignOut').onclick = async () => { try { await fb.signOut(); } catch (e) { } };

// ---- Mesajlaşma: anlık durum tek kayıtta (üzerine yazılır), olaylar kuyrukta ----
// Gecikmeyi sınırlamak için bir önceki yazma bitmeden yenisi gönderilmez (kuyruk birikmez).
let snapBusy = false, inBusy = false, pendingSnap = null, pendingIn = null;
function writeLatest(key, str) {
  const busy = key === 's' ? snapBusy : inBusy;
  if (busy) { if (key === 's') pendingSnap = str; else pendingIn = str; return; }
  if (key === 's') snapBusy = true; else inBusy = true;
  Promise.resolve(fb.set(roomPath(key), str)).catch(() => { }).finally(() => {
    if (key === 's') { snapBusy = false; if (pendingSnap) { const n = pendingSnap; pendingSnap = null; writeLatest('s', n); } }
    else { inBusy = false; if (pendingIn) { const n = pendingIn; pendingIn = null; writeLatest('i', n); } }
  });
}
function send(m) {
  if (!fb || !roomCode || (mode !== 'host' && mode !== 'client')) return;
  const str = JSON.stringify(m);
  if (mode === 'host') { if (m.t === 's') writeLatest('s', str); else fb.push(roomPath('hq'), str); }
  else { if (m.t === 'i') writeLatest('i', str); else fb.push(roomPath('cq'), str); }
}
const isCoopConnected = () => mode === 'host' ? guestOnline : (mode === 'client' && joined && hostOnline);
const parseMsg = s => { try { return typeof s === 'string' ? JSON.parse(s) : s; } catch (e) { return null; } };

function handleIncomingNetMessage(d) {
  if (!d) return;
  lastRecvAt = performance.now();
  if (d.t === 'pg') { send({ t: 'po', ts: d.ts }); return; }
  if (d.t === 'po') { netRtt = Math.round(performance.now() - d.ts); updateNetPill(); return; }
  if (d.t === 'ver') { if (d.v !== VERSION) showToast(`⚠️ Sürüm farkı: sen v${VERSION}, arkadaşın v${d.v}. İkiniz de sayfayı yenileyin.`); return; }
  if (mode === 'host') {
    if (d.t === 'bye') { coopLeft = true; return; }
    if (d.t === 'msave') { if (d.n === 1 || d.n === 2) saveSlot(d.n); return; }
    if (d.t === 'hello') {
      coopLeft = false;
      names[1] = cleanName(d.name) || 'Müttefik';
      if (d.ch) guestCh = { g: d.ch.g === 'f' ? 'f' : 'm', fn: cleanName(d.ch.fn, 12) || 'Müttefik', ln: cleanName(d.ch.ln, 12), ap: cleanAp(d.ch.ap) };
      send({ t: 'ver', v: VERSION });
      if (d.v && d.v !== VERSION) showToast(`⚠️ Sürüm farkı: sen v${VERSION}, arkadaşın v${d.v}. İkiniz de sayfayı yenileyin.`);
      const rejoin = gameState !== 'menu' && gameState !== 'lobby';
      if (!rejoin) {
        $('lobStatus').textContent = `${names[1]} katıldı! Sefer başlıyor…`;
        $('btnStart').disabled = false;
        setTimeout(() => { if (gameState === 'menu' && guestOnline) startCoop(); }, 1500);
      }
      showToast(rejoin ? `🔄 ${names[1]} yeniden bağlandı` : `🤝 ${names[1]} odaya katıldı!`);
      if (rejoin) {
        if (inBattle()) sendStartBattle();
        else send({ t: 'startWorld', names, ...chInfo() });
        sendCampInfo();
      }
    } else if (d.t === 'move') {
      if (gameState !== 'world') return; // 1.44: savaş ya da gezinti sürerken misafirin haritası donuk
      const P1 = worldState.parties[1];
      if (P1.inS) exitSettlement(1);
      P1.fol = null; worldState.wait = 0;
      [P1.tx, P1.tz] = dryPt(clamp(d.x, -WORLD_HALF, WORLD_HALF), clamp(d.z, -WORLD_HALF, WORLD_HALF));
    } else if (d.t === 'sdl') {
      stGuest(d.k); // 1.68.0: misafir Yoldaş'ın satırını ilerletir
    } else if (d.t === 'bard') {
      if (BARD_TUTORIAL.some(c => c.id === d.k)) bardNow(d.k); // 1.74.0
    } else if (d.t === 'wait') {
      setWait(1, !worldState.wait);
    } else if (d.t === 'fol') {
      setFollow(1, d.k, d.id);
    } else if (d.t === 'talk') {
      handleTalk(1, d.kd, d.id, d.a);
    } else if (d.t === 'settleAct') {
      handleSettlementAction(1, d.settleId, d.action);
    } else if (d.t === 'partyAct') {
      handlePartyManage(1, d.act);
    } else if (d.t === 'dip') {
      handleDip(1, d.a, d.k, d.x);
    } else if (d.t === 'siege') {
      beginSiege(1, SETTLEMENTS.find(x => x.id === d.id), d.j || 0, d.m || '');
    } else if (d.t === 'ts') {
      timeScale = nextTs(timeScale);
    } else if (d.t === 'tm') {
      setTimeMode(1, d.m);
    } else if (d.t === 'army') {
      armyAction(1, d.a, d.id);
    } else if (d.t === 'enc') {
      if (worldState.pending && worldState.pending.dec === 1) resolveEncounter(d.c);
    } else if (d.t === 'i') {
      Object.assign(inputs[1], { mx: d.mx, mz: d.mz, aim: d.aim, block: d.b, bd: clamp(d.bd | 0, 0, 4), hold: !!d.h, ay: d.ay, ap: d.ap, seq: d.q || 0 });
    } else if (d.t === 'a') {
      inputs[1].atkReq = d.d; inputs[1].hold = !!d.h;
    } else if (d.t === 'x') {
      inputs[1].actReq = true;
    } else if (d.t === 'm') {
      inputs[1].mountReq = true;
    } else if (d.t === 'w') {
      inputs[1].wpnReq = true;
    } else if (d.t === 'kal') { // 1.80.0: kalkan modu
      inputs[1].shReq = true;
    } else if (d.t === 'ord') {
      if (d.o && d.o.inf && d.o.rng && d.o.cav) inputs[1].ord = d.o;
      inputs[1].holdFire = !!d.hf;
    } else if (d.t === 'rdy') {
      inputs[1].rdy = true;
    } else if (d.t === 'joint') {
      jointCmd = jointCmd ? 0 : 1; ev(['jc', jointCmd]);
    } else if (d.t === 'ven') {
      venueAct(1, String(d.a || ''), String(d.g ?? '')); // 1.36.10: misafirin mekân işlemi
    } else if (d.t === 'wd') {
      const en = worldState.activeEncounter; // 1.44: yalnız savaşa katılan misafir çekilme borusu çaldırabilir
      if (!en || !en.slots || en.slots.includes(1)) startWithdraw();
    } else if (d.t === 'ret') {
      const en = worldState.activeEncounter; // 1.44: savaşı misafir yaptıysa sonuç ekranından haritaya o da döndürebilir
      if (gameState === 'end' && (!en || (en.slots && !en.slots.includes(0)))) $('btnReturnMap').onclick();
    }
  } else if (mode === 'client') {
    if (d.t === 's') {
      applySnapshot(d);
      reconcilePrediction(d.ak);
    } else if (d.t === 'bye') {
      showToast('🏁 Ev sahibi seferi kaydetti ve ayrıldı. Ana menüye dönülüyor…');
      setTimeout(() => { location.href = location.pathname; }, 2500);
    } else if (d.t === 'startWorld') {
      netCh(d);
      gameState = 'world';
      enterWorldUI();
    } else if (d.t === 'startBattle') {
      clearViews();
      myId = d.you;
      walkKingdom = d.kc | 0;
      netCh(d);
      gameState = 'battle';
      resetPrediction();
      enterBattleUI();
    }
  }
}

function clearNetSubs() { for (const u of netUnsubs) try { u(); } catch (e) { } netUnsubs = []; }

// ---- Oda kur (ev sahibi) ----
async function hostRoom() {
  $('coopScreen').classList.remove('hidden');
  if (!fbUser) { setStatus('Önce Google ile giriş yap.'); return; }
  setStatus('Oda kuruluyor…');
  try {
    // Önceki odamı temizle
    try { const old = localStorage.getItem('sancak-myroom'); if (old) await fb.remove('rooms/' + old); } catch (e) { }
    let code = '';
    for (let i = 0; i < 6; i++) { code = genCode(); if (!(await fb.get('rooms/' + code + '/meta'))) break; }
    roomCode = code; mode = 'host';
    // 1.36.7: kayıtlı seferle kurulan odada, o seferde karakteri olan hesaplar (Firebase UID) odaya yazılır; misafir bununla karakter ekranını atlar
    let cu = [];
    if (coopSave) { try { const u = await fb.get('saves/' + coopSave.id + '/uids'); cu = Object.values(u || {}).filter(x => typeof x === 'string' && x); } catch (e) { } }
    await fb.set(roomPath('meta'), { host: fbUser.uid, hostName: myName(), v: VERSION, created: fb.now(), ...(cu.length ? { cu } : {}) });
    try { localStorage.setItem('sancak-myroom', code); } catch (e) { }
  } catch (e) {
    mode = 'solo'; roomCode = '';
    setStatus(String(e && e.code || e.message).includes('PERMISSION') ? 'Veritabanı izni yok: Realtime Database kurallarını README\'deki gibi ayarla.' : 'Oda kurulamadı: ' + (e.code || e.message));
    return;
  }
  clearNetSubs();
  netUnsubs.push(fb.onConnected(c => {
    netUp = c;
    if (!c) { updateNetPill('🟠 İnternet bağlantın koptu…'); return; }
    fb.onDisconnect(roomPath('hostOnline')).set(false);
    fb.set(roomPath('hostOnline'), true);
    updateNetPill();
  }));
  netUnsubs.push(fb.onValue(roomPath('guest'), g => {
    const was = guestOnline;
    guestOnline = !!(g && g.online);
    if (g && g.uid) guestUid = g.uid;
    if (gameState === 'menu') {
      $('btnStart').disabled = !guestOnline;
      if (!guestOnline) $('lobStatus').textContent = 'Arkadaşın bekleniyor… Sefer ikiniz de odadayken başlar.';
    }
    if (g && g.name && gameState === 'menu') names[1] = cleanName(g.name) || 'Müttefik';
    if (was && !guestOnline) {
      Object.assign(inputs[1], { mx: 0, mz: 0, block: false });
      $('lobStatus').textContent = 'Arkadaşın bağlantısı koptu. Geri dönmesi bekleniyor…';
      showToast(`📡 ${names[1]} bağlantısı koptu, geri dönmesi bekleniyor`);
    }
    updateNetPill();
  }));
  netUnsubs.push(fb.onValue(roomPath('i'), s => handleIncomingNetMessage(parseMsg(s))));
  netUnsubs.push(fb.onChildAdded(roomPath('cq'), (k, s) => { fb.remove(roomPath('cq/' + k)); handleIncomingNetMessage(parseMsg(s)); }));
  for (const id of ['menu', 'coopScreen', 'charScreen']) $(id).classList.add('hidden');
  $('lobby').classList.remove('hidden');
  $('lobTitle').textContent = 'Oda Kuruldu';
  $('lobCode').textContent = roomCode;
  $('lobStatus').textContent = 'Oda hazır! Kodu veya davet linkini arkadaşına gönder. Arkadaşın girince sefer başlar.';
  $('lobSave').textContent = coopSave ? '📜 Kayıtlı sefer: ' + coopSave.title : '🆕 Yeni co-op seferi';
  $('btnStart').classList.remove('hidden'); $('btnStart').disabled = !guestOnline;
  setStatus('');
}

// ---- Odaya katıl (misafir) ----
async function joinRoom() {
  $('coopScreen').classList.remove('hidden');
  if (!fbUser) { setStatus('Önce Google ile giriş yap.'); return; }
  const code = $('code').value.trim().toUpperCase();
  if (code.length !== 5) { setStatus('5 harfli oda kodunu yaz.'); return; }
  setStatus('Odaya bağlanılıyor…');
  let meta, guest;
  try { [meta, guest] = await Promise.all([fb.get('rooms/' + code + '/meta'), fb.get('rooms/' + code + '/guest')]); }
  catch (e) { setStatus('Bağlanılamadı: ' + (e.code || e.message)); return; }
  if (!meta) { setStatus('Oda bulunamadı. Kodu kontrol et.'); return; }
  if (guest && guest.online && guest.uid !== fbUser.uid) { setStatus('Bu oda dolu.'); return; }
  if (meta.v && meta.v !== VERSION) showToast(`⚠️ Sürüm farkı: sen v${VERSION}, ev sahibi v${meta.v}. İkiniz de sayfayı yenileyin.`);
  roomCode = code; mode = 'client'; names[0] = cleanName(meta.hostName) || 'Ev Sahibi';
  clearNetSubs();
  netUnsubs.push(fb.onConnected(c => {
    netUp = c;
    if (!c) { updateNetPill('🟠 İnternet bağlantın koptu…'); return; }
    fb.onDisconnect(roomPath('guest/online')).set(false);
    fb.set(roomPath('guest'), { uid: fbUser.uid, name: myName(), online: true });
    if (joined) send({ t: 'hello', name: myName(), v: VERSION, ch: charProfile() });
    updateNetPill();
  }));
  netUnsubs.push(fb.onValue(roomPath('hostOnline'), v => {
    const was = hostOnline; hostOnline = !!v;
    if (joined && was && !hostOnline) showToast('📡 Ev sahibinin bağlantısı koptu, bekleniyor…');
    if (joined && !was && hostOnline) showToast('✅ Ev sahibi geri geldi');
    updateNetPill();
  }));
  netUnsubs.push(fb.onValue(roomPath('s'), s => { if (joined) handleIncomingNetMessage(parseMsg(s)); }));
  netUnsubs.push(fb.onChildAdded(roomPath('hq'), (k, s) => { fb.remove(roomPath('hq/' + k)); handleIncomingNetMessage(parseMsg(s)); }));
  joined = true;
  send({ t: 'hello', name: myName(), v: VERSION, ch: charProfile() });
  for (const id of ['menu', 'coopScreen', 'charScreen']) $(id).classList.add('hidden');
  $('lobby').classList.remove('hidden');
  $('lobTitle').textContent = 'Odaya bağlandın';
  $('lobSub').textContent = 'Oda kodu:';
  $('lobCode').textContent = code;
  $('lobStatus').textContent = 'Sefer birazdan başlayacak…';
  $('lobSave').textContent = '';
  $('btnStart').classList.add('hidden');
  setStatus('');
}

// ---- Bağlantı göstergesi + ping ----
let lastRecvAt = 0, netRtt = 0;
function updateNetPill(override) {
  const el = $('netPill');
  if (mode !== 'host' && mode !== 'client') { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  if (override) { el.textContent = override; return; }
  if (!isCoopConnected()) { el.textContent = mode === 'host' ? '🟠 Arkadaş bekleniyor…' : '🟠 Ev sahibi bekleniyor…'; return; }
  const q = netRtt ? (netRtt < 200 ? '🟢' : netRtt < 400 ? '🟡' : '🔴') : '🟢';
  el.innerHTML = netRtt ? `${q} <span class="nl">Firebase · </span>${netRtt} ms` : `${q} Firebase`;
  el.title = 'Firebase bağlantısı (gidiş-dönüş süresi)';
  layoutPerf();
}
setInterval(() => { if (isCoopConnected()) send({ t: 'pg', ts: performance.now() }); }, 2000);
window.sancakNet = { get state() { return { mode, roomCode, joined, hostOnline, guestOnline, netRtt, gameState, uid: fbUser && fbUser.uid }; } };

// Telefon ekranını açık tut (destekleniyorsa)
let wakeLock = null;
async function keepAwake() { try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) { } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (mode === 'host' || mode === 'client' || KT.on === 1)) keepAwake(); });

// ---- İstemci tahmini: misafir kendi askerini beklemeden hareket ettirir, ev sahibinin verisiyle düzeltilir ----
let inputSeq = 0;
const predHist = [];
const pred = { on: false, x: 0, z: 0, vx: 0, vz: 0, yaw: 0, speed: 0, mounted: 0, cx: 0, cz: 0 };
function resetPrediction() { pred.on = false; pred.cx = pred.cz = 0; predHist.length = 0; }
function predStep(s, f, me) {
  if (s.mounted) {
    const maxSpd = 11.2 * (1 + 0.03 * PL(1).tr.bin) * (1 + eqv(1, 'h', 'sp')), mag = Math.min(1, Math.hypot(f.mx, f.mz)); let ts = 0;
    if (mag > 0.15) {
      const want = Math.atan2(f.mx, f.mz), diff = Math.abs(angDiff(want, s.yaw));
      s.yaw = turnTo(s.yaw, want, (1.5 + (1 - Math.min(1, s.speed / maxSpd)) * 1.8) * f.dt);
      ts = mag * maxSpd * (diff > 1.6 ? 0.35 : 1);
    }
    s.speed += clamp(ts - s.speed, -9 * f.dt, 5 * f.dt);
    s.x += Math.sin(s.yaw) * s.speed * f.dt; s.z += Math.cos(s.yaw) * s.speed * f.dt;
  } else {
    const moraleSpd = moraleSpdOf(moraleOf(1));
    const sp = (me.stagger > 0 ? 1.2 : (f.b && !me.rangedMode) ? 2.4 : me.atk ? 3.2 : 4.8) * moraleSpd * (f.leg ? LEG_SPD_PL : 1);
    const k = Math.min(1, 12 * f.dt);
    s.vx = lerp(s.vx, f.mx * sp, k); s.vz = lerp(s.vz, f.mz * sp, k);
    s.x += s.vx * f.dt; s.z += s.vz * f.dt;
  }
}
function recordPrediction(dt) {
  const me = cUnits.get(myId);
  if (!pred.on || !me || me.dead || me.sit || gameState !== 'battle') return;
  const f = { q: inputSeq + 1, mx: input.mx, mz: input.mz, b: input.block, dt, leg: myLegT > 0 }; if (myLegT > 0) myLegT -= dt;
  predStep(pred, f, me);
  predHist.push(f);
  if (predHist.length > 400) predHist.shift();
}
function reconcilePrediction(ack) {
  const me = cUnits.get(myId);
  if (typeof ack !== 'number' || !me || me.dead || gameState !== 'battle') { resetPrediction(); return; }
  const h = me.mounted ? cHorses.get(me.horse) : null;
  const ox = pred.x, oz = pred.z, wasOn = pred.on && pred.mounted === (me.mounted ? 1 : 0);
  pred.mounted = me.mounted ? 1 : 0;
  pred.x = h ? h.tx : me.tx; pred.z = h ? h.tz : me.tz;
  if (h) { pred.yaw = h.tyaw; pred.speed = h.speed || 0; }
  while (predHist.length && predHist[0].q <= ack) predHist.shift();
  for (const f of predHist) predStep(pred, f, me);
  if (wasOn) {
    pred.cx += ox - pred.x; pred.cz += oz - pred.z;
    if (Math.hypot(pred.cx, pred.cz) > 4) pred.cx = pred.cz = 0;
  } else pred.cx = pred.cz = 0;
  pred.on = true;
}
function applyPrediction(dt) {
  if (mode !== 'client' || !pred.on) return;
  const me = cUnits.get(myId); if (!me || me.dead || me.sit) return;
  const decay = Math.exp(-dt * 8); pred.cx *= decay; pred.cz *= decay;
  const x = pred.x + pred.cx, z = pred.z + pred.cz;
  me.x = x; me.z = z;
  if (me.mounted) { const h = cHorses.get(me.horse); if (h) { h.x = x; h.z = z; h.yaw = pred.yaw; me.yaw = pred.yaw; } }
  else { me.yaw = turnTo(me.yaw, input.aim, 10 * dt); me.aim = input.aim; }
}

$('btnCopyCode').onclick = () => { copyTextFallback(roomCode); showToast('📋 Oda kodu kopyalandı: ' + roomCode); };
$('btnCopyLink').onclick = () => {
  const u = new URL(location.href);
  u.searchParams.set('oda', roomCode);
  copyTextFallback(u.toString());
  showToast('🔗 Davet bağlantısı kopyalandı!');
};

function sendStartBattle() {
  const p1 = units.find(u => u.player === 1);
  if (p1) send({ t: 'startBattle', you: p1.id, names, kc: walkKingdom, ...chInfo() });
}

// 1.25: karakter profili bu cihazda saklanır; yeni seferde karakter ekranı bununla dolar
let guestCh = null;
function charProfile() {
  let p = {};
  try { p = JSON.parse(localStorage.getItem('sancak-char') || '{}') || {}; } catch (e) { }
  let fn = cleanName(p.fn, 12);
  if (!fn) { try { fn = cleanName(localStorage.getItem('sancak-name'), 12); } catch (e) { } }
  return { g: p.g === 'f' ? 'f' : 'm', fn, ln: cleanName(p.ln, 12), dyn: cleanName(p.dyn, 14), c: DYN_COL[p.c] ? p.c : 'mavi', p: Math.max(0, Math.min(9, p.p | 0)), ap: cleanAp(p.ap), zor: zorKey(p.zor) };
}
const myName = () => fullName(charProfile()) || 'Komutan';
const RND_M = ['Alp', 'Aydın', 'Bora', 'Cengiz', 'Doğan', 'Erkin', 'Kaan', 'Orhan', 'Tolga', 'Yiğit', 'Atilla', 'Kerem', 'Tarkan', 'Oktay'];
const RND_F = ['Almıla', 'Aybike', 'Banu', 'Çiçek', 'Gülbahar', 'İlkay', 'Melike', 'Nilüfer', 'Selcan', 'Tomris', 'Umay', 'Yaren', 'Ayçe', 'Burcu'];
const RND_L = ['Akdoğan', 'Alpaslan', 'Bozkurt', 'Demirtaş', 'Karahan', 'Kayalı', 'Oğuzer', 'Saruhan', 'Tarhan', 'Yazıcı', 'Göktürk', 'Tunalı'];
let chMode = 'solo', chData = null;
const pick = a => a[Math.floor(Math.random() * a.length)];
// 1.32: portre oyundaki 3B komutan modelinden çizilir (ayrı küçük bir çizici ile)
let pRend = null, pScene = null, pCam = null, pModel = null;
function drawPortrait(cv, g, ap, colKey) {
  try {
    if (!pRend) {
      pRend = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      pRend.setSize(cv.width, cv.height, false); pRend.outputColorSpace = THREE.SRGBColorSpace;
      pScene = new THREE.Scene();
      pScene.add(new THREE.HemisphereLight(0xfff4e0, 0x3a2e22, 1.6));
      const key = new THREE.DirectionalLight(0xffe6c4, 2.2); key.position.set(1.2, 2.6, 2.4); pScene.add(key);
      const rim = new THREE.DirectionalLight(0x9fb8ff, 0.9); rim.position.set(-2, 2, -1.5); pScene.add(rim);
      const fill = new THREE.DirectionalLight(0xfff0dc, 1.5); fill.position.set(0.3, 0.6, 3); pScene.add(fill); // yüzün altını aydınlatır
      pCam = new THREE.PerspectiveCamera(24, cv.width / cv.height, 0.1, 20);
      if (AS.ok) { pCam.position.set(0.32, 1.68, 1.28); pCam.lookAt(0, 1.6, 0); } else { pCam.position.set(0.42, 1.76, 1.72); pCam.lookAt(0, 1.66, 0); } // 1.80.0: yeni insanda baş biraz aşağıda
    }
    const C = DYN_COL[colKey] || DYN_COL.mavi, o1 = mat.team[0].color.getHex(), o2 = mat.teamDark[0].color.getHex(), og = plG[0], oa = plA[0];
    mat.team[0].color.setHex(C[1]); mat.teamDark[0].color.setHex(C[2]);
    plG[0] = g; plA[0] = cleanAp(ap); portraitBare = 1;
    if (pModel) pScene.remove(pModel);
    pModel = makeSoldier(0, true, 0, 'inf1', 1, 'w1');
    const v = pModel.userData; if (v.lod) asShow(v, false);
    kolSarkit(v); v.swordGroup.visible = false; if (v.sh) v.sh.visible = false; if (v.bowGroup) v.bowGroup.visible = false;
    v.head.rotation.set(0.04, -0.12, 0);
    pModel.rotation.y = 0.2; pModel.updateMatrixWorld(true);
    pScene.add(pModel);
    pRend.render(pScene, pCam);
    portraitBare = 0; plG[0] = og; plA[0] = oa; mat.team[0].color.setHex(o1); mat.teamDark[0].color.setHex(o2);
    const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(pRend.domElement, 0, 0, cv.width, cv.height);
  } catch (e) { portraitBare = 0; }
}
function chRender() {
  const d = chData, C = DYN_COL[d.c] || DYN_COL.mavi, A = d.ap;
  $('chM').classList.toggle('primary', d.g === 'm'); $('chF').classList.toggle('primary', d.g === 'f');
  for (const b of $('chFaces').children) b.classList.toggle('on', +b.dataset.f === A.f);
  for (const b of $('chHairC').children) b.classList.toggle('on', +b.dataset.h === A.h);
  $('chStyleLbl').textContent = d.g === 'f' ? 'Saç' : 'Sakal';
  $('chSt0').textContent = d.g === 'f' ? '✂️ Kısa saç' : '🙂 Sakalsız'; $('chSt1').textContent = d.g === 'f' ? '🎀 Uzun saç' : '🧔 Sakallı';
  $('chSt0').classList.toggle('on', !A.b); $('chSt1').classList.toggle('on', !!A.b);
  $('chZor').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.z === d.zor)); $('chZorN').innerHTML = zorTxt(d.zor); // 2.3.0
  $('chColBtn').innerHTML = `<span style="width:20px;height:20px;border-radius:5px;background:#${C[1].toString(16).padStart(6, '0')};box-shadow:0 0 0 1px #000"></span>Renk: ${C[3]}`;
  $('chPatBtn').innerHTML = `${flagImgCol(d.c, d.p)}Desen: ${FLAG_P[d.p]}`;
  const fn = cleanName($('chFn').value, 12), ln = cleanName($('chLn').value, 12), dyn = cleanName($('chDyn').value, 14) || ln || 'Sancak';
  $('chFull').textContent = (fullName({ fn, ln }) || 'Adsız') + ' ' + (d.g === 'f' ? 'Hatun' : 'Bey');
  $('chHouse').innerHTML = chMode === 'join' ? 'Arkadaşının hanedanına katılacaksın.' : `${flagImgCol(d.c, d.p)}<span style="color:${txCol(C[0])}">${dyn} Hanesi</span>`;
  drawPortrait($('chPortrait'), d.g, A, d.c);
}
function flagImgCol(c, p = 0) {
  const old = FLAG_BG[0], C = DYN_COL[c] || DYN_COL.mavi;
  FLAG_BG[0] = '#' + C[1].toString(16).padStart(6, '0'); flagPat = p;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 40; drawFlag(0, cv);
  FLAG_BG[0] = old; flagPat = null;
  return `<img src="${cv.toDataURL()}" alt="" style="height:15px;width:24px;vertical-align:-2px;border-radius:2px;margin-right:6px">`;
}
// Karakter ekranını aç: 'solo' yeni sefer, 'host' yeni co-op seferi, 'join' arkadaşın odasına katılma
function openChar(m, back) {
  chMode = m; chData = charProfile();
  if (!chData.fn && fbUser) chData.fn = cleanName((fbUser.displayName || '').split(' ')[0], 12);
  $('chFn').value = chData.fn; $('chLn').value = chData.ln; $('chDyn').value = chData.dyn;
  $('chDynBox').classList.toggle('hidden', m === 'join');
  $('chTitle').textContent = m === 'join' ? 'Karakterin (co-op)' : 'Karakterin';
  $('chGo').textContent = m === 'join' ? '🤝 Odaya katıl' : m === 'host' ? '🤝 Oda kur' : '⚔️ Sefere başla';
  $('chMsg').textContent = '';
  chData.back = back;
  for (const id of ['menu', 'coopScreen']) $(id).classList.add('hidden');
  $('charScreen').classList.remove('hidden');
  chRender();
}
{
  for (let i = 0; i < 5; i++) { const b = document.createElement('button'); b.className = 'btn ch-opt'; b.dataset.f = i; b.textContent = 'Yüz ' + (i + 1); b.onclick = () => { chData.ap.f = i; chRender(); }; $('chFaces').appendChild(b); }
  for (let i = 0; i < 3; i++) { const b = document.createElement('button'); b.className = 'ch-hc'; b.dataset.h = i; b.title = HAIR_N[i]; b.style.background = HAIR_C[i]; b.onclick = () => { chData.ap.h = i; chRender(); }; $('chHairC').appendChild(b); }
  $('chSt0').onclick = () => { chData.ap.b = 0; chRender(); };
  $('chSt1').onclick = () => { chData.ap.b = 1; chRender(); };
  const pop = kind => {
    $('chPopT').textContent = kind === 'c' ? '🎨 Sancak rengi' : '🏳️ Sancak deseni';
    const grid = $('chPopGrid'); grid.innerHTML = '';
    const items = kind === 'c' ? Object.keys(DYN_COL) : FLAG_P.map((_, i) => i);
    for (const it of items) {
      const b = document.createElement('button');
      const on = kind === 'c' ? chData.c === it : chData.p === it;
      b.className = on ? 'on' : '';
      b.innerHTML = flagImgCol(kind === 'c' ? it : chData.c, kind === 'c' ? chData.p : it).replace(/style="[^"]*"/, '') + (kind === 'c' ? DYN_COL[it][3] : FLAG_P[it]);
      b.onclick = () => { if (kind === 'c') chData.c = it; else chData.p = it; chRender(); pop(kind); };
      grid.appendChild(b);
    }
    $('chPop').classList.remove('hidden');
  };
  $('chColBtn').onclick = () => pop('c');
  $('chPatBtn').onclick = () => pop('p');
  $('chPopX').onclick = () => $('chPop').classList.add('hidden');
}
$('chZor').querySelectorAll('button').forEach(b => { b.onclick = () => { chData.zor = b.dataset.z; chRender(); }; });
$('chM').onclick = () => { chData.g = 'm'; chRender(); };
$('chF').onclick = () => { chData.g = 'f'; chRender(); };
for (const id of ['chFn', 'chLn', 'chDyn']) $(id).oninput = chRender;
$('chRand').onclick = () => {
  $('chFn').value = pick(chData.g === 'f' ? RND_F : RND_M); $('chLn').value = pick(RND_L); $('chDyn').value = '';
  chData.ap = { f: Math.floor(Math.random() * 5), h: Math.floor(Math.random() * 3), b: Math.random() < 0.6 ? 1 : 0 };
  if (chMode !== 'join') { chData.c = pick(Object.keys(DYN_COL)); chData.p = Math.floor(Math.random() * 10); }
  chRender();
};
$('chBack').onclick = () => { $('charScreen').classList.add('hidden'); $(chData.back || 'menu').classList.remove('hidden'); };
$('chGo').onclick = () => {
  const fn = cleanName($('chFn').value, 12), ln = cleanName($('chLn').value, 12), dyn = cleanName($('chDyn').value, 14);
  if (fn.length < 2) { $('chMsg').textContent = 'Adın en az 2 harf olmalı.'; return; }
  const prev = charProfile();
  const p = { g: chData.g, fn, ln, dyn: chMode === 'join' ? prev.dyn : dyn, c: chMode === 'join' ? prev.c : chData.c, p: chMode === 'join' ? prev.p : chData.p, ap: cleanAp(chData.ap), zor: chData.zor };
  try { localStorage.setItem('sancak-char', JSON.stringify(p)); localStorage.setItem('sancak-name', fn); } catch (e) { }
  $('charScreen').classList.add('hidden');
  audio(); keepAwake();
  if (chMode === 'solo') { mode = 'solo'; startCampaign(); }
  else if (chMode === 'host') { coopSave = null; hostRoom(); }
  else joinRoom();
};
try {
  const urlRoom = new URLSearchParams(location.search).get('oda');
  if (urlRoom) { $('code').value = urlRoom.toUpperCase().slice(0, 5); $('menu').classList.add('hidden'); $('coopScreen').classList.remove('hidden'); }
} catch (e) { }
initAuth();

