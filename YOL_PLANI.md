# Sancak — Yol Planı

*Son güncelleme: 27 Aralık 2026 · Şu anki sürüm: 2.5.0 (yayındaki: 2.5.0) · 1.87–1.91 ve 1.93–2.1 planları tamamlandı*

## Temel kararlar

- **Oyunun kalbi kuşatma ve saldırıdır.** Her aşamada kuşatmaya da bir iyileştirme girer.
- **Önce telefon:** Oyun telefonda oynanmak için geliştirilir. Masaüstünde de tam oynanabilir kalır. Her görsel eklemeden sonra çizim yükü ölçülür.
- **Oyunun sonu:** Bütün harita tek bir krallığın eline geçince oyun biter.
  - O krallık senin krallığınsa zafer olur.
  - Başka bir krallıksa yenilgi olur.
- **Sandbox:** zafer ya da yenilgi oyunu kapatmaz; oyuncu isterse oynamaya devam eder.

---

## 🟡 2.3 genel geliştirmeler (27 Aralık 2026)

- ✅ **2.3.0**: Zorluk ayarı (Kolay, Normal, Zor), Sefer günlüğü, altı yan hikâye (23 farklı son)
- ✅ **2.3.1**: Gerçek ses kayıtları (kılıç, ok, kalkan, at, çığlık, kalabalık, savaş borusu) ve ayrı ses ayarı. Bilgisayarda çaldığı ölçüldü; gerçek telefonda dinlenmedi.
- ✅ **2.4.0**: Performans ölçümü (Ayarlar → Performans ve ısı): Unity denemesiyle karşılaştırmak için. Gerçek telefonda denenmedi.
- ✅ **2.5.0**: Pencereler tam ekran, yerleşke menüsü daha okunur (ince üst bar), Unity ile aynı şartlarda kuşatma testi (Kayıtlı Seferler). Gerçek telefonda denenmedi.

---

## ✅ 1.93–2.1 planı (26 Aralık 2026, kullanıcı kararları)

Ayrıntı: `rapor/plan-1.93-2.1.html`. Numaralar öneri raporundaki maddeler.

- ✅ **1.93.0 Savaş Meydanı** (3, 4, 2): Karşı blok, Vuruş bölgeleri, Esir asker
- ✅ **1.94.0 Büyük Seferler** (10, 1): Savaş sebebi, Savaş yorgunluğu, Kral seferi
- ✅ **1.95.0 Tanışma** (18, 12): Tanınan Karakterler, İkna yolları ve görünüş, Haberci
- ✅ **1.96.0 Toprağın Beyi** (6, 11, 8): Yerleşke yapıları, Subaşı, Köy davaları
- ✅ **1.97.0 Yollar ve İşler** (9, 7): Yeni görev türleri, Yeşilova’yı yeniden kurmak
- ✅ **1.98.0 Komutanın Yolu** (17, 19): Yetenek dalları, Yoldaş huyları ve 30 yoldaş
- ✅ **1.99.0 Divan** (14, 13): Divan ve oylama, Topraksız lorda tazminat (1.99.1: divan yılda iki kez, ilkbahar ve sonbaharda)
- ✅ **2.0.0 Salon ve Ziyafet** (15): İç hisarda salon, divanın salonda toplanması, lord ziyafeti
- ✅ **2.1.0 Taht İddiacıları** (16): Beş iddiacı, taht davası, üç son (başkomutan, evlilik, yarı yolda bırakma)
- ✅ **2.2.0 Asi Devlet**: İddiacının kendi devleti, her üç yerden biri oyuncuya, iddiacının birliği, asi lordlar, 21 günlük ateşkes ve tanınma
- Çıkarıldı: gizli giriş ve zindandan kaçırma (belki sonra), zar oyunu, hazinedar ve vezir.
- 2.0'ın salon sahnesi Blender'da yapıldı (`blender/salon-ici.py`).

---

## 📋 Durum özeti (20 Aralık 2026, 1.51.0)

✅ yapıldı · 🟡 bir kısmı yapıldı · ❌ henüz yapılmadı

### Aşamalar
- ✅ **Aşama 2 — Diplomasi:** saldırmazlık paktı, ittifak, güven, kral kişilikleri (1.38.7 – 1.38.9).
- ✅ **Aşama 3 — Büyük harita, 5 krallık** (1.37.0, 1.38.0'da yeniden çizildi).
- ✅ **Aşama 4 — Ekonomi:** mal ticareti (1.39.0), kendi kervanın (1.41.0), işletmeler (1.42.0).
- ✅ **Aşama 5 — Yerleşke ilişkisi** (1.38.5).
- ✅ **Aşama 6 — NPC ve lord havuzu:** 1. bölüm (1.48.0): 15 meslekli NPC hanlarda, açılır pencerede konuşma, en çok 3 yoldaş, meslek etkileri. 2. bölüm (1.49.0): lordları yalnız ya da toprağıyla kendi krallığına çekme, yerine yeni lord, soylu yoldaşı bey atama.
- 🟡 **Aşama 7 — Yaşayan şehirler:** pazar, han, meşaleler, dolaşan halk, han içi (1.50.0: içeri girme, oturma, hancı, askerler ve NPC'lerle yanlarına giderek konuşma) var. Gece ışıklı pencereler yok.
- 🟡 **Ses:** müzik yenilendi (1.47.14, üretilen müzik; dinlenip onaylanmadı). Savaş sesleri eski; gerçek ses kayıtlarıyla yapılacak.

### Blender modelleri (1.46 – 1.48.0)
- ✅ Dünya haritası: 95 yerleşke modeli (şehir, kale, köy), haydut sığınakları, yerleşim düzenleyici, nihai yerleşim (1.47.9–1.47.10).
- ✅ Şehir gezintisi: büyütülmüş şehir (128 x 88 m), mahalle evleri, han, demirci, arena, lonca (han modeli), pazar tezgâhları, kuyu, eşyalar.
- ✅ Sur takımı: düz sur, kapı binası, kapı kanatları, sur merdiveni (şehir ve kale). Parıldama ve iç içe geçme düzeltildi (1.47.14–1.47.15).
- ✅ Köşe kuleleri ve burçlar: dış gövde kule modellerinden, içteki oda (tahta taban, merdiven, tepe kapağı) kodla korunuyor; burcun dışa bakan fazla kapısı taşla örülü (1.47.16).
- ✅ Balista (dönen ve eğilen parçalarıyla) ve kaynar yağ kazanı (eğilen kazan) modelleri kuşatmada (1.47.16). Balista modelinde dolum kolu yok; kodla ekli.
- ✅ Kale mekânları: kale büyütüldü (112 x 58 m avlu), han, demirci, pazar ve arena şehirdekiyle aynı modeller (1.48.0).

### Bilinen eksikler ve denenmeyenler
- **1.51.0 ve 1.52.0 yayında** (20 Aralık 2026; yerleşke paneli, kervanlar, işletmeler, herkesle portreli konuşma, ansiklopedi Karakterler); bilgisayarda denendi. Han içi bilgisayarda denendi; telefonda ve iki gerçek cihazla co-op denenmedi. Yayın yalnız "Yayınla" denince yapılır.
- Telefonda ısınma: 1.45'te ısı ayarları eklendi, **gerçek telefonda denenmedi** → [ISI_PLANI.md](ISI_PLANI.md). Modeller açılışa ~5 MB indirme ekledi; telefonda hız ölçülmedi.
- İki gerçek telefonla co-op denenmedi.
- Arena altın ödülü kapalı (1.45); maçlar 1.47.13'ten beri yeniden başlıyor, yalnız silah ustalığı veriyor.
- Köylerde gezinti yok.

## ✅ Yeni arayüz: karanlık ve aydınlık mod — 1.85.0–1.85.1 (yayın onayı bekliyor)

- ✅ Bütün pencereler, düğmeler ve etiketler deri + demir + çini tarzında; ana düğmeler pirinç çerçeveli. Emoji yerine 155 parçalık kendi simge takımımız.
- ✅ Ayarlar → Görünüm: Karanlık (koyu deri) / Aydınlık (parşömen deri). Yerleşim aynı, yalnız renkler değişir; seçim cihazda saklanır.
- ✅ Harita ekranı ve yoldaş teçhizatı penceresi yeniden düzenlendi; eşyalar resimle görünür, vermeden önce değişim sayıyla yazılır.
- ✅ Dokular önceden resme çevrildi (`arayuz/` → `assets/ui/`, toplam ~180 KB). Hız (844×390, sınırsız kare, bu bilgisayar): harita 219 → 273, birlik penceresi 225 → 321, klan 203 → 357, savaş aynı.
- ✅ 1.85.1: Yazı tipleri oyunla gelir (Alegreya başlık, Alegreya Sans metin; `assets/yazi/`, 184 KB, serbest lisans). Her cihazda aynı görünür, Google'dan yazı tipi çekilmez.
- ✅ 1.85.2: Yavaş ağda modeller 12 saniyede bırakılmaz; veri geldikçe beklenir (eski insan modellerine düşme düzeltildi).
- ✅ 1.86.0: Köyde gezinti: beş kültürün köyü, meslek alanları, muhtar, tüccar ve gönüllüler.
- ✅ 1.87.0: Harita etiketleri ülke renginde, savaşta kırmızı; yeni bilgi şeridi; kalıcı yaralar; oyunun kendi onay penceresi; Konakla ve gez ayrı; görevlerde yer adı dokunulur, süreler gün.
- ✅ 1.87.1: Bilgi şeridi tek satır, adsız; ikinci satır sağdaki düğmeyle açılır. İtibar yeniden "Nüfuz".
- ✅ 1.88.0: Her pencerede sabit X; Komutan, Teçhizat ve Birlik ayrı pencereler; komutan teçhizatı yoldaş ekranı gibi; klan sırası; Krallığım penceresi ve yasalar; birlik ağacı, kademeler ve düğme açıklamaları ansiklopedide; bilgi şeridinin çerçevesi.
- ✅ 1.89.0: Seviyeyle büyüyen çanta (20 + her seviyede 1), dokununca açılan bilgi kutusu, slotlu yük penceresi; konuşmada düğmeler yalın, şartı karşı taraf söyler; muhtar ve komutanla görüşme, görevi kabul/ret; kendiliğinden gelen casus raporu; kuşatmada kaleyi teslim isteme.
- ✅ 1.90.0: Balıkçı köyleri nehir kıyısında, iskele suda; ağaçlar yalnız ormanlarda ve orman (ağaçlı yamaçlar da) yavaşlatır, "Orman: yavaş" etiketi; savaştaki dere boydan boya; mızrak hareketi yenilendi.
- ✅ 1.91.0: Krallık başına 5 yeni lord (toplam 55); şehir, kale ve köyler tek tek bağışlanır, köy geliri kendi lorduna gider; kral adalete, emeğe ve ilişkiye bakar; hakkı yenen lord küser; oyuncu vasalken aday olur, kendi krallığında köy bağışlar.
- 🟡 Gerçek telefonda denenmedi.
- 🟡 Oyuncunun kendi Teçhizat sekmesi eski liste düzeninde; istenirse o da resimli kareye çevrilir.

---

## ✅ Yoldaşlar: teçhizat ve kendi birlikleri — 1.82.0–1.84.0 (yayın onayı bekliyor)

- ✅ 1.82.0: Kutay haritada ayrı gezmez, baştan birliğin içindedir (Savaşçı). Yoldaşa silah, kalkan, zırh, at ve yay verilir; savaşta görünür ve işler. Handaki yoldaşlar kendi mütevazı eşyasıyla gelir (`11f-yoldas-techizat.js`).
- ✅ 1.83.0: Klan 2. kademede 1 yoldaş birlik kurar, her kademede 1 tane daha (15 / 20 / 25 / 30 asker). Emirler: yanımda gel, asker topla, haydut avla, burada bekle. Kendi kesesi var; yenilince 3 gün sonra döner (`12i-yoldas-birligi.js`).
- ✅ 1.84.0: Birlikler co-op'ta da çalışır; sınır her oyuncu için ayrı.
- 🟡 İki gerçek cihazla denenmedi (misafir tarafı bilgisayarda taklit edilerek denendi).

---

## ✅ Garnizon, beyler ve lord ekonomisi — 1.81.0 (yayında)

- ✅ Garnizon ekranı: her asker türü tek tek eklenir ve alınır. Garnizonlar kendiliğinden dolmaz; yarım maaş alır, yavaşça tecrübe kazanır, terfi paralıdır.
- ✅ Beyi olan yerin geliri %80 beye, %20 hükümdara. Köy geliri 10 → 20. Gelir ve gider klan ekranında kalem kalem.
- ✅ Lordlar ordularını gelir ve ganimetle, köylerden parayla asker alarak kurar.
- ✅ Bey atama bedava: katılmış lordlar ve yoldaşlar. Yoldaş bey görevden alınır; yerleşik lord ancak krallıktan atılır.
- ✅ Bağımsız lordlar. Bağış yap: günde 1 kez 100 altın (+2), 2 kez asker (0–3); lord teşekkür eder.
- 🟡 İki gerçek cihazla ortak oyun denenmedi (misafir tarafı bilgisayarda taklit edilerek denendi).

---

## ✅ Yeni insanlar ve silah duruşları — 1.80.0 (yayında)
- ✅ Bütün insanlar yeni: 5 asker kademesi, okçu, arbaletçi, mızrakçı, süvari, komutan (kadın ve erkek), halk, demirci, hancı, soylular, konuşma portreleri ve karakter yaratma. Kademe 4–5 miğferleri açık, yüz görünür.
- ✅ Parçalar ayrı: 9 erkek + 3 kadın yüzü, saçlar (6 tür), sakallar (4 tür), 8 başlık, 7 kıyafet, önlük, sadak, pelerin. `blender/kafa.py` (yüz, saç, sakal) ve `blender/kisi.py` (kıyafet, başlık, paketleme) → `assets/Kisi.bin` (3,1 MB). Oyunda `06b-yeni-insanlar.js` birleştirir; kimin ne giyeceği `asLook` içinde.
- Değiştirmek için: yalnız ilgili parçanın işlevi düzenlenir, `blender -b --factory-startup -P blender/kisi.py -- <human_base_meshes_bundle.blend> assets/Kisi.bin` çalıştırılır (yaklaşık 25 sn). Kaynak kafa ağı: Blender Studio Human Base Meshes v1.4.1 (CC0, depoda yok).
- ✅ Hareket kodu ortak; 13 kemik, gerçek vücut ölçüsü (1,80 m). Dosya yüklenmezse eski model çizilir. Silahlar eskisi (kılıç biraz inceltildi, arbalet küçültüldü, okçunun yan kılıcı kısa).
- ✅ Denendi: savaş, kuşatma, atlı, okçu, ölüm, oturma, şehir pazarı, han içi, karakter yaratma, telefon boyutunda ekran; hata yok.
- ✅ Kalkanlar (`06c-kalkanlar.js`, ölçüler `SHB` içinde): yuvarlak 60 cm, üçgen 46×62 cm, damla 46×92 cm; hafif bombeli, sancaklı.
- ✅ Mızrakçılar damla kalkanlı ve kalkan gerçekten korur (ok, blok, atlı darbesi, kalkan duvarı). Komutan da mızrakla kalkan taşır. Güç puanları değişmedi; denge oynanarak izlenecek.
- ✅ Silah duruşları: savaş tek el silah + kalkanla başlar. Kalkan düğmesi (`bSh`, klavyede Z) kalkanı sırta asar, kılıç ya da mızrak iki elle tutulur; yay düğmesi (X) yaya geçirir, yaydan kalkana doğrudan dönülür. İki elle: kılıç hasarı +%20 (hızı −%7), mızrak hasarı +%15 ve menzili +0,2 m; kalkan koruması ve itme yok. Kalkanı olmayan komutan kendiliğinden iki elle tutar. Atlıyken silah tek elde kalır. Çift elli kılıç hep kalkansızdır. Kod: `shToggle`, `ikiEl`, `IKI_HASAR` (08); duruşlar `IKI`, `swordArms` (18). Co-op'ta `kal` iletisi ve anlık görüntüde bir bit.
- ✅ Yaya mızrak (`spearPose`): alttan ve omuz üstünden saplama, kalkan duvarı, diz çökme. Okçu (`bowArms`): yan duruş, kirişi çeneye çekme, sadaktan ok alma; arbalette kurma. Duran askerin ayağı yere tam basar.
- Yük (69 askerli savaş, bilgisayarda): eski 1043 çizim ve 14–17 ms, yeni 451 çizim ve yaklaşık 10 ms.
- Denenmedi: gerçek telefon ve iki oyunculu mod.
- Önceki gerçekçi deneme (`Insan.glb`) beğenilmedi, kaldırıldı.

## ✅ Test kaydı ve yeni atlar — 1.79.0 (yayında)
- ✅ Test kaydı (`22a-hazir-kayit.js`, herkese açık): "Tek Kişilik Kayıtlar" penceresinde ayrı satır. Tonyuk (şehir) + Karataş (kale), 10 muhafız, 6 arbaletçi, 4 ağır arbaletçi, 10 şövalye, 20.000 altın; Safarid ile savaşta, hikâye kapalı. Her açılışta baştan kurulur; "Sürdür" son hâlden açar. Kayıt yeri ayrı (`READY_KEY`). Oyun başkalarına açılınca kaldırılabilir.
- ✅ Yeni at (`blender/at.py` → `assets/At.glb`, `06a-yeni-at.js`): savaşta, haritada ve ahırda. Tek parça, 12 kemik; yakın 5480, uzak 1478 üçgen (eski 1456 üçgen, 18 çizim). Model yüklenmezse eski at çizilir.
- ✅ Zırhlı at: kademe 3 alın ve göğüs zırhı, 4 boyun ve sağrı da (tunç kenar), 5 altın kenar ve tuylu sorguç. Tam zırhlı yakın 6790 üçgen.
- Yük (50 at, bilgisayarda): eski 2,1 ms, yeni zırhlı 1,3 ms. Telefonda sade at 18 metreden sonra, bilgisayarda 30 metreden sonra çizilir.
- Denenmedi: gerçek telefon ve iki oyunculu mod.
- ⬜ Sırada: asker ve karakter için tek örnek (yüz seçimi, zırh, sancaklı kalkan ve hareketler korunur).

## ✅ Kuşatma meydanı ve imleç — 1.78.0 (yayında)
- ✅ İmleç (`stepCursor`): oyun içinde bir menü açılınca fare kilidi bırakılır, menü kapanınca geri alınır. Ayrı bir Chrome'da eski ve yeni sürümle denendi.
- ✅ Kuşatma modelleri (`blender/kusatma.py` → `assets/Siege_Kit.glb`, 1,7 MB): kule, koçbaşı, mancınık, merdiven, siper, hendek, çadırlar, ocak, taş yığını. Model yüklenmezse eski çizimler kullanılır.
- ✅ Kulede iki merdiven (`towLad`, `ladHold`): merdiven başına en çok 2 kişi, sırayla.
- ✅ Kulenin içindekilere taş işlemez (`inTower`, `towerCovers`).
- ✅ Köprünün indiği yerde mazgal kırılır (`sgTowGap`, `towBreak`).
- Yük (askersiz sahne, bilgisayarda): üçgen +%6–8, çizim çağrısı benzer.
- Denenmedi: gerçek telefon ve iki oyunculu mod.
- ⬜ Sırada: at için tek örnek, eskisiyle yan yana. Beğenilirse asker ve karakter için tek örnek (yüz seçimi, zırh, sancaklı kalkan ve hareketler korunur).

## 🎯 Sıradaki işler (öncelik sırası)
1. **Telefonda deneme:** 1.49.0 yayında; telefonda ısınma, hız, açılış süresi, sur üstü parıldama, büyüyen kale ve yeni müzik denensin.
2. **Gece pencere ışıkları:** geceleri han ve evlerin pencereleri ışıklı görünsün. (Han içi 1.50.0'da yapıldı: model `blender/han-ici.py`, kod `src/js/11b-han-ici.js`.)
3. ✅ **Arena ödülü:** 1.54.0 turnuvalarıyla çözüldü (ödül seyrek turnuvada; sıradan maç yalnız ustalık verir).
4. **Ses:** gerçek, lisanslı küçük ses dosyaları; önce kısa bir ses deneme sayfası.

---

## 💡 Yeni güncelleme planı (beyin fırtınası, 20 Aralık 2026)

Model notu: **Opus** = çok dosyaya dokunan, kayıt / co-op / yapay zekâ ya da 3B sahne değiştiren büyük işler. **Sonnet** = tek bir alana dokunan, kuralları belli, daha basit işler. Her işe başlarken önce tasarım konuşulur.

### Öncelikli üç fikir
1. ✅ **Esir lord ve fidye** (1.53.0) — *Opus.* Sahada yenilen lord esir alınabilir. Seçenekler: fidye (altın), serbest bırak (ilişki çok artar, 1.49'daki lord çekmeye yol açar), zindanda tut (kralı öfkelenir, lord bir süre savaşamaz). Kayıt, co-op eşlemesi ve lord yeniden doğma kuralı değişir.
2. ✅ **Turnuvalar** (1.54.0) — *Opus.* Birkaç haftada bir rastgele şehirde turnuva duyurulur. Tek oyunculu da girilir (şu an yalnız co-op). Ödül altın + ün + lord ilişkisi; turnuva seyrek olduğu için sınırlı. Bekleyen "arena ödülü" işini de çözer.
3. ✅ **Rastgele olaylar** (1.54.0) — *Sonnet.* Kıtlık (erzak pahalanır), salgın (asker kaybı), hasat bayramı (ilişki artar), göçmenler (asker), haydut ayaklanması. Bazıları seçim sorar ("200 altın ver ya da reddet").

### Krallık ve hanedan
- ✅ **Evlilik** (1.55.0) — *Opus.* Lord ya da kral ailesinden biriyle evlilik: ittifak + çeyiz.
- ✅ **Krallık yasaları** (1.55.0) — *Sonnet.* Vergi oranı, asker toplama kuralı gibi seçimler; lordlar memnun ya da küs olur.
- ✅ **Casusluk** (1.55.0) — *Opus.* Düşman şehrine casus: garnizonu öğren, isyan çıkar.
- ✅ **Lord kişilikleri** (1.55.0) — *Sonnet.* Lordlara da kişilik (onurlu, hırslı, açgözlü): açgözlü lord altınla, onurlu lord iyilikle daha kolay ikna olur.

### Savaş
- ✅ **Arazi etkisi** (1.56.0: eğimli meydan, yüksekten vuruş ve uzun ok menzili) — *Opus.* Tepedeki okçu daha uzağa atar, orman süvariyi yavaşlatır.
- ✅ **Diziliş** (1.56.0: 15 sn kuş bakışı diziliş; grup seç, yerleştir, taktik ver) — *Opus.* Sıkı saf, kalkan duvarı, kama.
- ✅ **Yoldaş savaşta yanında** (1.57.0) — *Opus.* Kıdemli asker yoldaş sahada karakter olarak dövüşür.
- ❌ **Kuşatmada lağım kazma** (kullanıcı istemedi, plandan çıkarıldı) — *Opus.* Surun altına tünel kazıp bir bölümünü çökertmek.

### Dünya
- ✅ **Mevsimler** (1.57.0) — *Opus.* Kışın kar, yollar yavaş, erzak pahalı; baharda hasat. Harita görünümü de değişir.
- ⏸️ **Köylerde gezinti** (bekliyor: köy evleri hazır değil) — *Opus.* Köye girip yürüyebilmek (yeni 3B sahne).
- ✅ **Zindan** (1.53.0) — *Opus.* Esir fikriyle birlikte: kalede esir lordları ziyaret edip konuşmak.

### Oyuncu deneyimi
- ✅ **Öğretici (tutorial)** (1.57.0: hikâyeli, açılıp kapatılabilir) — *Sonnet.* İlk 10 dakikada adım adım yol gösteren kısa rehber.
- ✅ **Başarımlar** (1.57.0) — *Sonnet.* "İlk kaleni al", "5 lordu kendine çek" gibi küçük ödüller.
- ✅ **Birden çok kayıt yuvası** (zaten 1.33'ten beri var: 1 otomatik + 2 elle kayıt) — *Sonnet.* (Önce şu anki kayıt düzenine bakılacak.)

---

## ✅ Oyun geliştirme notları — 4 adımlı plan (23 Aralık 2026)

**Kullanıcının kararları**
- Başta kalkan ve yay yok, yalnız basit bir kılıç. Kalkan ve yay yağmadan şans eseri çıkar ya da satın alınır. Eski kayıtlar kalkanını ve yayını korur.
- Blok tuşu: tut, kaydır, bırak. Kaydırma yönü bloğun yönüdür; doğru yön az, yanlış yön çok dayanıklılık harcar ama yine tutar.
- Talim: arenada adım adım kılıç ve kalkan dersi (vuruş yönleri, blok, kısa düello). Düello kaybedilse de görev ilerler.
- Kara Sancak: kamp basılınca kamp, Dük Palas yenilince kalan dört çete dağılır. Yerlerine başka haydutlar gelir.
- Kalkandaki sancak: oyuncu, yoldaşlar ve askerler. Oyunu yavaşlatırsa yalnız oyuncu ve yoldaşlar.

**Adımlar**
- ✅ 1. Hızlı düzeltmeler (1.74.0, aşağıda).
- ✅ 2. Şehir, han, pazar (1.75.0, aşağıda): yerleşke ekranında Han ve Pazar düğmeleri, pazar ekranı, 5 yiyecek (ekmek, sebze, et, tahıl, bira) ve çeşide göre moral, handa içki ısmarlama (30 altın, +2 ilişki, +3 moral, günde bir), binaya bakınca adı, etkileşimli yapıları gösteren düğme.
- ✅ 3. Başlangıç ve talim (1.76.0, aşağıda): basit kılıç, düz kıyafet, zırhsız at; görünüm teçhizata uyar; kalkanda sancak; talim görevi; yönlü blok tuşu.
- ✅ 4. Haydutlar ve Kara Sancak (1.77.0, aşağıda): haydutla konuşma ve haraç, reddedilince savaş; Kara Sancak'a özel konuşma; çetelerin dağılması.

## ✅ Haydutlar ve Kara Sancak — 1.77.0 (yayında)
- ✅ Haydutla konuşma (12g, `banditOpen`, `banditTalk`, `banditView`): durum `W.pending.ph` içinde (open, give, fight). Sen bastıysan haraç istersin, onlar bastıysa senden isterler. Reddedilince savaş seçenekleri açılır.
- ✅ Pazarlık bir kez: tutarsa bedel ×0,6, tutmazsa ×1,2. Haraç veren çetenin kesesi 5 dakika boş kalır.
- ✅ Kara Sancak konuşması hikâyeye göre üç aşamalı (`BT_KARA`). Haraç vermez, bedeli 1,5 kat. Başka çetelerle birleşmez.
- ✅ Dağılma (`stepKaraEnd`, `KARA_NEXT`): kamp basılınca 5 numaralı çete, Dük Palas yenilince 12, 13, 28 ve 31. Yerlerine başka haydutlar 220–480 m ötede doğar; toplam çete sayısı aynı. Eski kayıt açılışta düzelir.
- ✅ 7. adım yalnız işaretli kamp basılınca biter (önceden herhangi bir Kara Sancak çetesi yeterdi).
- Denenmedi: iki oyunculu mod ve gerçek telefon.

## ✅ Başlangıç ve talim — 1.76.0 (yayında)
- ✅ Yeni sefer basit kılıç, düz kıyafet ve zırhsız atla başlar (08, `EQ_BASE`). Yeni kalkan yuvası: `eq.k`, `k1`–`k3`; başlangıç yayı `b0`. Kalkan ve yay yağmadan çıkar, demircide satılır.
- ✅ Çift elli kılıç ve mızrak demirciden bir kez alınır (`WBUY`, `ps.own`).
- ✅ Eski kayıt: kalkanı, yayı ve silah türleri kalır (`eqMigrate`). Atın canı artık kuşanılan ata göre (eşyasız 140, eskiden herkeste 190).
- ✅ Görünüm teçhizata uyar (06 `makeSoldier`, `plLook`): savaş, gezinti, portre ve harita. Kuşanılan değişince model yeniden kurulur (`getView` `sig`).
- ✅ Kalkanda sancak (`flagFace`): oyuncu, yoldaşlar, askerler; yabancı şehirde nöbetçi kendi krallığının sancağını taşır. Hız farkı yok (42 asker: 9,2 ve 9,3 ms).
- ✅ Yönlü blok (20a, `BLK_NEED`, `BLK_K`): doğru yön ×0,5, yönsüz ×1, ters yön ×1,5 dayanıklılık; kalkansız ×1,35. Oku yalnız kalkan durdurur. Kırmızı ok gelen vuruşu gösterir.
- ✅ Talim dersi (11e, `LESSON`): 4 vuruş yönü, blok, 3 yönlü blok, kısa düello. Hikâyede 4. adımın ilk yarısı (`quest.tr`); çeteyi talimsiz yenen de ilerler. Çeteler talim bitene kadar oyuncunun peşine düşmez.
- Denenmedi: iki oyunculu mod ve gerçek telefon.

## ✅ Şehir, han ve pazar — 1.75.0 (yayında)
- ✅ Beş yiyecek (12f, `FOODS`, `foodsOf`): `ps.food` toplam, `ps.fd` döküm. Eski kayıtların erzağı ekmek olur. Moral sınırı çeşide göre %80, 85, 90, 95, 100.
- ✅ Pazar ekranı (19, `renderMarketPage`): köy, kale ve şehirde; ticaret malları yalnız şehirde. Eski "+25 Erzak" ve "Ticaret" düğmelerinin yerine geçti. Gezintideki pazarcı aynı fiyatlarla satar.
- ✅ Han düğmesi doğrudan han içine götürür (11b, `innGoFrom`). Köyde gezinti olmadığı için "Köy ziyafeti" kaldı.
- ✅ Handa içki ısmarlama: günde bir, 30 altın, ilişki +2, moral +3.
- ✅ Bakılan binanın adı ve 📍 düğmesi (klavyede H): girilebilen yapılar ekranda ve küçük haritada (11d).
- Ticaret malı "Tahıl" yiyecekle karışmasın diye "Tahıl Çuvalı" oldu.

## ✅ Hızlı düzeltmeler — 1.74.0 (yayında)
- ✅ Hikâye konuşmasında sıra sayacı ve simge yok (17a, `noIc`).
- ✅ Ödül yalnız birinin verdiği görevde (13 Dük Niketas, 16 kral). 8, 15 ve 18. adımın ödülü kalktı; 9. adım gereken 10 ünü ve şimdikini yazar.
- ✅ Yeşilova 8. adıma dek yanık: duman, gönüllü yok, ambar boş (`stBurnt`).
- ✅ Görev birlikleri turkuaz işaretli ve hep görünür (`stMark`, `stNear`, `stWhere`).
- ✅ Çeteler yürüdüğü yöne bakar (18, `pawnFace`).
- ✅ Han: mini harita yok, tek kaydırma, çıkışta kararma (`innLeave`), hikâye konuşması hancıyla başlar.
- ✅ Ozan Korkut dersi eylemden hemen önce verir (`bardNow`).
- ✅ Birlik düğmesinde terfi edebilecek asker sayısı (`promoN`).

## ✅ Ödül avcısı görevi düzeltmesi — 1.73.1 (yayında)
- ✅ 8. hikâye adımı avcıların yerini söylemiyordu. Artık hedefte en yakın avcının yeri, uzaklığı ve yönü yazıyor; haritada hep görünüyorlar, mini haritada sarı halkalılar, görev ekranında "Haritada göster" var (17a, `stHunter`, `stHuntOn`).

## ✅ Doğa, şehir dışı, mevsimler ve arena seyircisi — 1.73.0 (yayında)
- ✅ Arena seyircisi: normal dövüşte 26, turnuvada 68 kişi (telefonda 14 / 38). Tribünde oturur, çitin dışında sandık üstünde izler; vuruşta ve maç sonunda coşar, sonra dağılır (`11c-arena-seyircisi.js`). Misafire turnuva bilgisi `sg[16]=2` ile gider.
- ✅ Yeni ağaçlar (`blender/agaclar.py`, `assets/Prop_Agaclar.glb`): meşe, huş, çam, elma, çalı ve uzak ağaçlar. Renkleri köşelerde, dokusuz.
- ✅ Şehir ve kale dışı: köy evleri, yel değirmeni, tarlalar, çitler, saman yığınları, koruluklar, yollar (`05b-doga-ve-cevre.js`, `sgDisCevre`). Yalnız görüntü; surun önündeki savaş alanı boş.
- ✅ Kuşatma ve gezintide doğal zemin rengi ve ince ot dokusu. Meydan savaşının zemini ve ağaçları eskisi gibi.
- ✅ Mevsimler şehirde: ilkbaharda yeşil ekin, yazın sarı başak, sonbaharda sararan ağaç, kışın karlı çatı, yol ve tarla.
- Kare süresi 1.72.0'a göre en çok 0,5 ms arttı (bilgisayarda).
- Denenmedi: gerçek telefonda hız, iki kişilik oyun.
- Sonraya kaldı: yağan kar, kışın yapraksız ağaç, meydan savaşına yeni ağaç ve zemin.

## ✅ Yeni burçlar, iç hisar ve yapılar — 1.72.0 (yayında)
- ✅ Burçlar yeni Blender modeli (`blender/burclar.py`, `assets/Castle_Burclar.glb`): düz, 150°, 120°, 90° ve ön burç. Kule ayak izi artık çokgen (05, `twE`, `twIn`, `sgBurcFit`); çarpışma, yol bulma ve kamera buna uyar.
- ✅ Ön surdaki burçlarda ve iç surun ana surla birleştiği iki kulede demir parmaklık (toplam 10). Gezintide hep açık, kuşatmada kapalı: savunan geçer, saldıran kırmak zorunda (320 can; 15, `grBlock`, `grBash`, `grHit`; ağda `sg[17]`).
- ✅ Düzeltmeler: binaya çarpınca kayma yok, sur üstünde mazgala gömülme yok, takılan insanlar yana adım atıp dolanıyor (11, `walkGo`), arena 3,5 m kaydırıldı (sur merdiveninin önü açık), sıra ev ahırın karşısına alındı.
- ✅ Şehrin iç hisarı 24 × 30 m, üç katman, tek kule, arka sura yaslı, surdan kapısı yok (`blender/ic-avlu.py`). Kalelerde eski donjon duruyor.
- ✅ Yan, eğik ve arka surlara 10 merdiven (`d.sst`). Yalnız oyuncu kullanır; yapay zekâ ön surdakileri kullanır.
- ✅ Evlerin çatı boşlukları kapandı, bitişik nizam sıralar, iki yeni ev (`blender/evler.py`). Büyük ahır, açık ahır (2 süs atı), ikinci kışla, büyük talim alanı.
- Denenmedi: telefonda hız, iki kişilik oyun.

## ✅ Şehir ölçüleri ve doğal yollar — 1.71.0 (yayında)
- ✅ Arka sur 128 m (z=175), yan surlar x=±100 ve z 70–115, iç sur z=122. Alan yaklaşık 27.700 m². Yapılar buna göre yeniden dizildi (02y).
- ✅ Toprak yollar kıvrımlı, kenarları çimene karışır; saydamlık haritasıyla çizilir (05, `sgRoadLine`, `sgGround`).
- ✅ Avlu düzenleyicide sis kapalı.
- Denenmedi: telefonda hız, iki kişilik oyun.

## ✅ Yeni şehir planı — 1.70.0 (yayında)
- ✅ Sekizgen şehir: ön sur 140 m, alan eskisinin 3 katı (yaklaşık 40.000 m²). Arkada iç avlu, ortada ticaret meydanı, batıda zanaatkârlar, doğuda arena, güneyde mahalleler. Veri: `DEFAULT_AVLU` (02y).
- ✅ Taş meydan ve ana yollar, toprak sokaklar, çimen ve ağaçlar (`d.rd`, `sgGround`). Küçük harita bütün yerleşkeyi gösterir.
- Denenmedi: telefonda hız, iki kişilik oyun.
- Sırada: iç kale için yeni Blender modeli; düzenleyicide yol taşıma yok.

## ✅ Avlu düzenleyicide bağımsız iç sur — 1.69.0 (yayında)
- ✅ İç sur duvarı, iç kapı, iç sur kulesi ve iç merdiven tek tek eklenir, silinir, taşınır; duvar bölünür ve döndürülür. İç sur yan surlara bağlı değildir. Veri: `d.iw`, `d.ig`, `d.itw`, `d.ist` (05, `sgInnerUp`, `sgInnerBuild`).
- ✅ Çarpışma, okçu yerleri, oklar ve asker yolu yeni parçalara uyar. İç sur bir alanı kapatmıyorsa askerler kapıyı kırmak yerine çevresinden dolaşır (`sgIn2`, `sgIRoute`).
- İç kapı bir tanedir ve yüzü ön sura bakar; iç merdiven yalnız sağa-sola uzanan duvara yaslanır.

## ✅ Yeni hikâye, Kutay ve Rehber — 1.68.0 (yayında)
- ✅ 4 sayfalık giriş, 19 adımlık ana hikâye, konuşma penceresi ve iki son.
- ✅ 7 adımda Onurlu / Sert / Kurnaz seçimi. Etkileri: korku (haraç), kervan dostluğu (ucuz erzak), avcı dostluğu (savaşta yardım). Komutan sayfasında görünür.
- ✅ Kutay: tek kişilikte ücretsiz, sınıra girmeyen, yanında savaşan yoldaş. İki kişilikte onun rolünü misafir oynar.
- ✅ Eski öğretici ve ipuçları kaldırıldı. Ozan Korkut'un 8 bölümü ve ansiklopedide Rehber sekmesi geldi.
- ✅ Dük Palas'la kişisel husumet (Arion'la savaş açmaz). Ödül avcılarıyla konuşma.
- ✅ Eski kayıtlar silinir, oyun sıfırdan başlar.
- ❌ İki gerçek telefonla iki kişilik deneme yapılmadı (misafir ekranı yalnız benzetimle denendi).

## ✅ Avlu düzenleyicide ok tuşları ve koordinat — 1.67.0 (yayında)
- ✅ Seçili parça ok tuşlarıyla 0,5 m (Shift ile 5 m) kayar; x / z / yön kutularına sayı yazıp tam konuma yerleştirilir; duvarda iki ucun koordinatları yazılır

## ✅ Avlu düzenleyicide geri al — 1.66.0 (yayında)
- ✅ ↶ Geri al (Ctrl+Z) ve ↷ Yinele (Ctrl+Y ya da Ctrl+Shift+Z) düğmeleri; taşıma, döndürme, ekleme, silme, duvar bölme, sur ölçüleri ve varsayılana dönüş geri alınabilir (en çok 100 adım)

## ✅ Sur duvarları tek tek — 1.65.0 (yayında)

- Sur verisi `ws: [[x0, z0, x1, z1]]` (05 `sgWallD`; 1.64.0 `pts` ve eski biçim kendiliğinden çevrilir). Duvarlar açık uçlu, istenen yerde.
- `sgPolyBuild`: avlu alanı `poly` = ön sur + duvar uçları + yapıların dışbükey zarfı (en az 24 m derin); `hsegs` zarf kenarları. `segs` duvarlar, içe dik avlu ortasına bakar.
- `sgKeepIn`: yerdeki birim duvarların içinden geçmez (bulunduğu yana itilir), zarfın dışına çıkmaz. Kulesiz duvar birleşimleri `vj` (uçlar 1 m yakın).
- Düzenleyici (25): duvar ekle / sil / sürükle / 15° döndür / böl; uçlar 2 m'de yapışır, birleşik uçlar birlikte gider; seçili duvara kule ortasına konur.

## ✅ Serbest surlar — 1.64.0 (yayında)

- Sur verisi (05 `sgWallD`): `{CW, IZ, pts, tw, st, ist}`. Ön sur düz, kapı ortada, ön köşe kuleleri sabit; diğer köşeler `pts` çokgeni. Eski biçim kendiliğinden çevrilir.
- `sgDims`: `poly`, `segs` (iç yön normali), `tt` kuleler (kapı kaydırması `dof`, merdiven), yürüyüş yolu `wnet` (eğik kenarlarda dörtgen), kulesiz köşelerde `vj` eklemi. Zemin çokgen (`sgPolyGeo`), ağaçlar `sgNature` ile sur dışında.
- Savaş motoru (15) ve kamera (20) çokgen surlarla çalışır: `wallZone` her kenar için ayrı bölge, `wallGraph` köşe eklemleri, `sgKeepIn` içeride tutar.
- Düzenleyici (25): sur köşesi sürükle/ekle/sil, kule/burç/merdiven ekle-taşı-döndür-sil, her şey döner; çakışma engel değil, kırmızı çerçeve ve liste. `gbFresh` (03) önbellekteki eski geometriyi atar.
- Sıradaki: kullanıcının son düzeni gelince şehir içi yürüyüş rotaları elle çizilecek (şimdilik `sgAutoGraph`).

## ✅ Avlu düzenleyici ve geliştirici kilidi — 1.63.0 (yayında)

- Geliştirici kilidi: `DEV` (01), gizli bağlantı `?gelistirici=...` ile açılır, `?gelistirici=kapat` kapatır (25). Kodda yalnız SHA-256 özeti. Harita düzenleyici, avlu düzenleyici ve test modu yalnız `DEV`; düzenleyiciler ayrıca `DESKTOP`.
- Avlu düzenleyici (25, F9): yapı/mekân/eşya taşı, döndür, sil, ekle; sur ölçüleri (genişlik, derinlik, iç sur, yan merdiven, ön burç). Kaydet: `sancak_avlu` (localStorage). Dışa aktar: `sancak-avlu.json` → `DEFAULT_AVLU` (02y) herkes için varsayılan.
- Düzen verisi `AVLU` (05): `sgD`, `sgObsBuild`, `sgLayoutApply`, `sgRebuildWalls`; mekânlar `sgVenuesApply` (11).
- Düzenlenmiş avluda yol ağı kendiliğinden: `sgAutoGraph` (6 m ızgara), kasabalılar `sgPath` ile uzak noktalara yürür, ara düğümlerde durmaz.

## ✅ Büyük arena ve yeni yapılar — 1.62.0 (yayında)

- `City_Arena_4x` (eskisinin iki katı). Şehir CW 64→76, iç sur 66→74; kale CW 56→72, BZ 76→92 (05 `sgDims`). `SG.city` bayrağı (`SG.CW > 60` yerine).
- Arena dövüş alanı uçlardaki sundurmaları dışarıda bırakır (hz en çok 17,4); dövüşçüler en çok 8 m açıkta başlar (11).
- Yeni yapılar `SG_OBS` içinde `SGH` ile: kışla, ahır, talim alanı (kale), kışla ve ahır (şehir); lonca `City_Guildhall`.
- İç kapı: `Castle_Tower_Short` + `Castle_Gate_Bridge`; merdivenler `Castle_Stairs_Wall_V2` (iç surda da). `Castle_Stairs_Short` kullanılmadı (2 m yüksekliğinde duvar yok).
- Yeni eşyalar `SG_PM` (F, L, ban, bra, hay, wag, arm, grd). Yol ağları ve vatandaş yerleri yeni plana göre (10).

## ✅ Müzik sesi ayarı — 1.61.1 (yayında)

- Ayarlar'a "🔊 Müzik sesi" kaydırıcısı (%0–100, varsayılan %40, cihazda saklanır). Gerçek ses = kaydırıcı × 0,5; varsayılan eskisinin yarısı (`MUS_VOL()`, 23).

## ✅ Müzik — 1.61.0 (yayında)

- Üç gerçek parça (`assets/muzik/`: Castle Breeze, Medieval Theme, Medieval Echoes) sırayla çalar, başa döner. Menüde, haritada, gezintide çalar; savaşta ve kuşatmada yumuşakça susar, haritaya dönünce kaldığı yerden sürer (`musicWanted`, 23). Ses ilk dokunuşta başlar (tarayıcı kuralı). Eski sentezle üretilen müzik kaldırıldı; Müzik düğmesi aynen çalışır. `sw.js` mp3'leri önbelleğe yazmaz.
- Ses ayarı: parça sesi %40 (`MUS_VOL`).

## ✅ Yükleniyor ekranı — 1.60.1 (yayında)

- Açılışta menü, oyun kodu ve modeller gelmeden görünüyor, düğmeler tıklanmıyordu. Artık `#loading` ekranı (ilerleme çubuğu: yüklenen model sayısı) menüyü örter; en son dosya `99-yukleme-bitti.js` her şey hazır olunca kaldırır. 25 sn sonra hâlâ gelmediyse "sayfayı yenile" uyarısı çıkar.

## ✅ Karşılaşma sohbeti ve savaş planı — 1.60.0 (yayında)

- **Eğimli yerleşke kalktı:** `_Sloped` görünümleri yüklenirken `_Flat` olur, `nf` (doğal zemin) yok sayılır; Tonyuk ve Valenburg da düz zeminde, taban eteği (koyu duvar) yok (04, 02z).
- **Savaş raporunda yoldaşlar:** `bxp.cs` (savaşa katılan), `bxp.ck` (indirdiği), `bxp.cf` (yaralandı) → `ps.last.cp` → rapor tablosunda komutanın altında (11, 11a, 12, 13, 22).
- **Karşılaşma sohbeti (12, 23):** güç oranı ≥ 2 ise çete korkar, haraç teklif eder (+20 + güç×0,25). Çeteye haraç ödenebilir (30 + güç×0,5, moral −3). Düşman lordla müzakere (şans: güç oranı, ilişki, taktik, kişilik; bir kez denenir) ya da savaşmama bedeli (60 + güç×0,6, açgözlüde %25 ucuz; onurlu reddeder). Saldırırken komutan narası.
- **Savaş kendiliğinden başlamaz:** diziliş süresi kalktı (`stepDeploy` artık `deployT`'yi azaltmaz); ⚔️ SALDIR ile başlar.
- **Savaş planı ekranı:** emir düğmeleri yukarıda, mini harita küçük (130 px), bilgi kutusu açılır kapanır (cihazda saklanır). Kamera hedef çevresinde döner (iki parmak çevir / sağ tuş), yatar, yakınlaşır (kıstır / tekerlek); varsayılan ~34° yatık. Tepeler yükseldi (3,2–7,8 m; tepelik sırt 10 m), arazide yamaç gölgesi ve yükseklik tonu (05).

## ✅ Düzeltmeler ve harita birlikleri — 1.59.0 (yayında)

- **Hata:** 1.53.0'da zindan düğmesi eklenirken "içeri gir ve konakla" düğmesi kayboldu; şehir ve kaleye girilemiyor, gezinti açılmıyordu. Düzeltildi (19-yerleske-paneli). Gezinti yalnız şehir ve kalede; köyde gezinti yok.
- **İşletmeler yalnız şehirde** (`BIZ_TYPES.where`, `bizBuildBlock`, panel). Köy ve kaledeki eski işletmeler ilk ödemede kapanır, kurulum bedeli geri ödenir. Ödeme 21 günde bir (`BIZ_DAYS`).
- **Haritadaki birlikler:** `makeMapPawn` yeniden yapıldı: gerçek oranlı at (savaştaki atın gövdesi), miğferli, zincir zırhlı, pelerinli süvari, elinde sancak. Gövde malzeme başına tek parça, dört bacak ayrı; `pawnGait` yürürken adım attırır, dururken durdurur. Lord, çete ve kervan muhafızı da aynı modeli kullanır (at donu kişiye göre değişir).

## ✅ Zaman, ekonomi, yük ve gece-gündüz — 1.58.0 (yayında)
- Gün 6 sn → 15 sn (`DAY_SEC`, 01-ayarlar). Günlük erzak ve maaş aynı kaldı: aynı yolculuk 2,5 kat az gün sürer, o kadar ucuzdur. Pasif gelir günde ×2: şehir 44, kale 24 (`SEAT_INC`), tımar köy 10 / kale 28 / şehir 48, paralı asker ücreti ×2, işletme 30 yerine 15 günde bir öder (`BIZ_DAYS`). Kuşatma aracı yapımı gerçek saniyeyle aynı, gün sayısı DAY_SEC'e göre yazılır. Gün sayısıyla ölçülen süreler (olaylar 30–45 gün, mevsim 21 gün, ateşkes, casus, yasa kilidi) gerçek zamanda 2,5 kat uzadı; bilerek böyle bırakıldı.
- Kayıbalık – Yeşilova 216 m. 12 m/sn ile tek yön 18 sn: eskiden 3 gün, şimdi 1,2 gün.
- Harita hızı en yavaş askere göre: yaya 12, ağır zırhlı yaya (zırh 6+) 10,8, atlı 16 m/sn. Lord ve kervan hızları değişmedi.
- Yük: erzak 2 = 1 yük, ticaret malı 1 = 1 yük, eşya 2 yük. Sınır 30 + yaya ×2 + atlı ×4; aşılırsa %25 yavaş. Erzak alımı, kervandan erzak ve ganimet yük sınırına bakar; çanta 8 eşya sınırı kalktı (en çok 30). Ticaret malı sınırı artık ortak yükten.
- Çete (field) zaferi: altın formülü aynı (75 + güç×0,45), ayrıca 5 + güç×0,04 + 0–6 erzak; %30 şansla 1. sv. kılıç ya da gambeson (güç 300+ ise %20 ihtimalle 2. sv.).
- Maaş borcu: para bitince borç birikir (`ps.debt`, `ps.owe`), 3 gün moral −1 ve uyarı; 4. günden sonra eski ceza (moral −4, %50 kaçış). Para gelince borç kendiliğinden ödenir.
- Gece-gündüz: gün 06:00'da başlar; 19–21 akşam, 21–04 gece, 04–06 şafak (gecenin payı ~%37). Dünya ışığı hafif karanlık bir gece görünümüne yumuşak geçer. Gezinti gece başlarsa 'gece' havası, gündüz başlarsa gece havası çıkmaz. Misafire saat `ft` ile gider.
- Düzeltme: alt bardaki erzak sayısı hiç güncellenmiyordu (hep 45).
- Kod: `src/js/12f-gun-yuk-hiz.js`. Denenmedi: iki cihazla co-op, telefon, uzun oyunda ekonomi dengesi.

## ✅ Yeni plan Aşama 5–6: yoldaşlar savaşta, mevsimler, başarımlar, hikâyeli öğretici — 1.57.0 (yayında)
- Yoldaşlar savaşta: komutanın yanında doğar, başında adı yazar. Komutanın 11 m yakınına gelen düşmana dalar, yoksa yanında yürür; komutan düşünce serbest dövüşür. Silah mesleğe ve ustalığa göre (asker: 3–5. sv. piyade, kadın asker okçu; diğerleri 1–4. sv.), can 1.6–2 kat. Saf dizilişine, morale, birlik sayısına ve asker XP'sine karışmaz; düşen yoldaş yalnız yaralanır.
- Mevsimler (takvim 21 günlük mevsim): İlkbahar gönüllü süresi ×0.83; Yaz yol hızı ×1.05; Sonbahar erzak ×0.8; Kış yol hızı ×0.8, erzak ×1.4, gönüllü süresi ×1.2. Hız çarpanı lordları ve herkesi etkiler. Görünüm: dünya ve meydan arazisine, ağaçlara gölgelendirici renk eki (kar, güz turuncusu, kışın çıplak yapraklı ağaç); karda meydan çimeni gizli. Mevsimin ilk iki günü yumuşak geçiş (ilk baharda kar yok). Tarihte mevsim simgesi, mevsim başında haber, klan penceresinde etkisi.
- Başarımlar: 14 tane (ACHS), günlük denetim, küçük ödül (altın / ün / nüfuz), klan penceresinde liste. Sayaçlar: bw (zafer), sw (kuşatma zaferi), capN (esir), twN (turnuva), riotN (isyan).
- Hikâyeli öğretici: oyunun giriş hikâyesi kapanınca "Yaşlı Ozan" 8 bölüm anlatır, her bölümün tek hedefi; hedef üstte şerit olarak görünür. İlk sayfada "Hikâyeyle başla / Öğreticiyi kapat"; menüde "📖 Öğretici: Açık/Kapalı" (kapalıysa ipuçları da susar). Eski kayıtta baştan başlamaz. Yalnız tek kişilikte ve ev sahibinde.
- Kod: `src/js/12e-mevsim-basarim-ogretici.js`. Denenmedi: iki cihazla co-op (misafirde yoldaş adı ve mevsim görünümü), gerçek telefon.

## ✅ Yeni plan Aşama 4: savaş derinliği — 1.56.0 (yayında)
- Meydan büyüdü: açık arazide ordular ±45'te (90 m arayla) başlar; meydanın şekillendiği alan yarıçapı 50 → 74, savaş haritası yarıçapı 60 → 76.
- Kuş bakışı diziliş (15 sn): kamera ordunun 58 m üstünde ve 44 m gerisinde. Sürükle = kaydır, dokun = seçili grubu araziye diz (kendi yarımız, z < −14). Yerleştirilen grup sonra HÜCUM/KANAT seçilse de yerinden başlar. Savaş haritasında tepeler açık, çukurlar koyu, su mavi, orman koyu yeşil.
- Eğimli arazi: her meydanın tohumundan 3–4 yumuşak tepe/çukur ve hafif yatıklık (toplam 6–8 m fark). Çimen ve çiçekler yeni yüzeye oturur. Yüksekteki okçunun menzili yükseklik farkı × 1.3 m (en çok +10) uzar; yakın dövüşte yukarıdan vuruş zaten güçlü. Düşman kendi yarısındaki en yüksek yeri bulur, yükseklik lehineyse orada bekler.
- Daha az ağaç: orman eşiği 0.35 → 0.55, ızgara seyreldi, yarısı atlanır; iki ordunun diziliş yeri boş; meydan içinde (92 m) dağınık ağaç yok.
- Asker zekâsı: hedef dağıtımı (2'den çok kişinin sardığı düşman cezalı), atlı mızrakçı duvarından kaçar, okçuya ve kaçana dalar; piyade grubunun önüne fırlamaz; ok yiyen kalkanlı piyade 3 sn kalkan kaldırarak ilerler; okçu dost askerle boğuşan düşmana atmaz, yaklaşan piyadeden en çok 5 sn geri adım atar; yaralı (%35 altı) asker daha sık savunur.
- Denenmedi: iki cihazla co-op'ta kuş bakışı diziliş, gerçek telefonda performans.

## ✅ Yeni plan Aşama 3: krallık ve hanedan — 1.55.0 (yayında)
- Lord kişilikleri (kimlikten hesaplanır, 10'ar lord): ⚖️ Onurlu (görev ve serbest bırakma ilişkisi 1.5 kat, hediyeden +2), 🔥 Hırslı (krallığın onunkinden güçlüyse ikna eşiği −10, hediyeden +4), 💰 Açgözlü (hediyeden +9, ikna bedeli %25 ucuz, eşik −5). Lord konuşmasında "🎁 Hediye ver (150🪙)". Konuşma penceresinde ve ansiklopedide yazar.
- Krallık yasaları (kendi krallığın varken, klan penceresinde): vergi düşük / olağan / ağır (gelir %70 / %100 / %135; 10 günde bir lordlarla +2 / 0 / −2, yerleşkelerle +1 / 0 / −1) ve asker toplama olağan / halk milisi (gönüllüler %40 hızlı, lordlar −1) / feodal hizmet (lordların asker toplaması %40 hızlı, lordlar +1, gönüllüler %30 yavaş). Değiştirmek 25🔷 nüfuz, 20 gün kilit.
- Evlilik (ün 120+, bir kez): lordun ailesinden (ilişki 40+, çeyiz 300🪙, lord +15, kral +5) ya da kral hanedanından (bakış 30+, çeyiz 600🪙; kendi krallığın varsa 90 gün pakt + ittifak). Eş klan penceresinde; günde +0.2🔷.
- Casusluk: yabancı kale/şehre casus (150🪙), 2 gün sonra rapor (garnizon dökümü, içerideki lordlar, krallığın seferleri), 30 gün kalır. İsyan (400🪙, şans %15–60 garnizona göre): garnizon %45 erir; yakalanırsa krallıkla −15, kralla −10.
- Kod: `src/js/12d-krallik-hanedan.js`. Denenmedi: iki cihazla co-op.

## ✅ Yeni plan Aşama 2: rastgele olaylar ve turnuvalar — 1.54.0 (yayında)
- 30–45 günde bir olay (1.55.0'da 12–20 günden seyreltildi): kıtlık (bir krallıkta erzak 25 gün %60 pahalı, gönüllüler yarıya), salgın (şehrin garnizonu erir, 20 gün yakınında kalan ordu her gün ~%4 asker kaybeder), hasat bayramı (15 gün erzak %30 ucuz, köyler dolu), göçmenler, haydut ayaklanması (çevredeki çeteler 1.6 kat büyür, köy yağmalanır).
- Seçim soran olaylarda ulak portreli pencereyle gelir: ambarları aç (200🪙, kendi krallığında kıtlık), bayrama bağış (100🪙 → ün +4, lordlarla +3), göçmenleri askere al ya da köyüne yerleştir. Süren olaylar yerleşke adının altında yazar.
- Turnuva: 30–45 günde bir dost şehirde 15 gün. Şehirde gez → Arena: giriş 60🪙, 3 tur (Kılıç ustası, Yeniçeri şampiyonu, Turnuva şampiyonu). Şampiyon 450🪙 + 10 ün + o krallığın lordlarıyla +5. Yenilen ya da çekilen elenir. Bekleyen "arena ödülü" işi böylece çözüldü (sıradan arena maçları yine yalnız ustalık verir).
- Esir lordu karşılıksız bırakmak artık lordla +12, kralıyla +2 (zindandan +10 / +2).
- Kod: `src/js/12c-dunya-olaylari.js`. Denenmedi: iki cihazla co-op'ta olay ve turnuva.

## ✅ Yeni plan Aşama 1: esir lord, fidye ve zindan — 1.53.0 (yayında)
- Sahada ordusu yenilen lord %65 olasılıkla esir düşer (Kara Bey hep kaçar). Karar penceresi savaştan sonra kendiliğinden açılır.
- Seçenekler: fidye (krallığı hemen öder), karşılıksız serbest bırak (lordla ilişki +12, kralıyla +2), en yakın kale/şehrinin zindanına at (lord −15, kral −10).
- Zindandaki lord yeni ordu kuramaz; fidyesi günde %2 artar (en çok 1.6 kat). Yerleşke panelinden "⛓️ Zindan" ile ziyaret: konuş, fidyeyle bırak, serbest bırak, krallığına katılmaya ikna et (şans esir gün sayısı ve ilişkiyle artar; katılırsa eski krallığına yeni lord gelir).
- Günde ~%1 kaçma şansı; kale el değiştirirse esirler kurtulur. Ansiklopedide "zindanında esir" yazar; kayıt ve co-op eşlemesi var (kod: `src/js/12b-esir-lord.js`).
- Denenmedi: iki cihazla co-op'ta esir kararı.

## ✅ Herkesle portreli konuşma, ansiklopedi Karakterler — 1.52.0 (yayında)
- Konuşma penceresi herkesle açılır: lord (krallık renginde), kral (açık miğfer + altın taç), kervanbaşı, haydut başı, demirci, pazarcı, hancı, paralı asker, lonca kâhyası, arena ustası. Solda kıpırdayan 3B portre, sağda söylediği söz.
- Eylem düğmeleri "… ile konuş" yazar (ör. "💬 Genç Bey Orhan ile konuş").
- Ansiklopedi sırası: Krallıklar, Lordlar, Yerleşkeler, Karakterler, Birlikler. Karakterler sekmesinde meslek, ustalık, etkisi, ücreti, şu an nerede olduğu ve hikâyesi.

## ✅ Yerleşke paneli, kervanlar, işletmeler, konuşma ekranı — 1.51.0 (yayında)
- Yerleşke adının altında oranın lordu yazar (kralın oturduğu yerde kral; lordu olmayan yer "doğrudan krala bağlı"). 40 kale ve şehrin 11'inde lord yaşamıyor.
- "Lord olmak için…" yerine "… ile görüşme talep et" (lord ya da kral); orada değilse düğme gri.
- Bağışla ilişki artırma kaldırıldı. Paralı askerlik sol sütunda.
- Garnizon kartında piyade / okçu / atlı sayısı ve "Detay" listesi. "Birlik alımı" başlığının yerinde gönüllü sayıları.
- Ticaret, Kervanlar ve İşletmeler ayrı düğme ve ayrı sayfa.
- Kervan: oyuncu başına en çok 4; kurulduğu şehre en yakın 10 şehir arasında kendi dolaşır, her durakta en kârlıyı seçer; kurulduğu krallığın savaştığı krallığın şehirlerine ve sana düşman şehirlere gitmez. Kod: `src/js/09a-kervan.js`.
- İşletme: yerleşke başına en çok 3; ilişki +20 / +35 / +50 ile 1 / 2 / 3; kendi yerinde şart yok; her türden bir tane.
- Kuşatma hazırlığı bitince küçük pencerede de "Hücum et".
- Handa konuşma: solda konuşulan kişinin 3B modeli, sağda sözü, altta seçenekler.
- **Denenmedi:** telefon, iki cihazla co-op (garnizon dökümü misafire yalnız yerleşkenin yakınındayken gider).

## ✅ Şehir gezintisi, sur ve kuşatma modelleri — 1.47.11 – 1.47.16 (yayınlandı)

- 1.47.11: gezinti modelleri (donjon, evler, kuyu, eşyalar, tezgâhlar), kapıdan doğru giriş, haritada boş yere dokununca yerleşkeye gitme düzeltildi, haydut sığınağı modelleri.
- 1.47.12: şehir büyüdü; evler mahalle mahalle; girişte sağda arena, solda han, demirci, pazar, lonca.
- 1.47.13: sur takımı modelleri; arena maçları yeniden başlıyor (ödül 0 iken maç engelleniyordu); arena zemini toprak.
- 1.47.14: merdiven korkuluğu avlu tarafında, merdiven çıkışı açık; sur kulelerde kesiliyor (oda temiz); kale 8 m genişledi (burç ile köşe kulesi ayrık); arena sonuç yazısı ve 4 sn bekleme; masaüstünde Eylem = E, silah değiştir = X; haritada WASD; yeni müzik; şehir uğultusu kaldırıldı.
- 1.47.15: sur yolu döşemesi ve süs taşları gövdeyle aynı düzlemdeydi (parıldama) → düzeltildi; eski evler ve kışla yerine yeni ev modelleri; lonca han modeliyle.
- 1.47.16: balista ve kaynar yağ kazanı modelleri (dönen, eğilen parçalar eski animasyonla); köşe kuleleri ve burçların dış gövdesi kule modellerinden, içteki oda aynı.

---

## ✅ Yerleşim düzenleme modu — 1.47.0 (yayınlandı)

- **Giriş:** ☰ menüsü → 🛠️ Yerleşim düzenle (yalnız tek kişilik oyun, dünya haritasında). Oyun durur, savaş sisi kalkar (bütün birlikler görünür), kamera serbest: tam kuş bakışı (eğim 86°), en çok ~2900 m yükseklik, 🗺️ Tüm harita düğmesi bütün haritayı gösterir.
- **Araçlar:** Seç, Taşı, ➕ Şehir / Kale / Köy ekle, 🗑️ Sil; seçiliyken krallık, görünüm (model stili, köy mesleği) ve ad değiştirilir. Yeşilova (hikâye köyü) silinemez; nehire, dağ zirvesine ve başka yerleşkeye çok yakın yere konmaz.
- **Kaydet ve uygula:** düzen localStorage'a yazılır (`sancak_yerlesim`), oyun otomatik kaydedilip yeniden açılır; yollar, ağaç temizliği ve zemin düzlemesi yeni yerlere göre kurulur. ♻️ Varsayılan düzeni geri getirir.
- **Bilinen:** düzenleme sırasında yollar eski yerlere göre görünür (uygulayınca güncellenir); tüm haritayı gösteren görünüm telefonda ağır olabilir.

---

## ✅ Dünya haritası Blender modelleri — 1.46.0 (yayınlandı)

- **Haritadaki 85 yerleşke** artık Blender modelleriyle çizilir: 15 şehir (`City_*`), 25 kale (`Castle_*`), 45 köy (`Village_*`). Yerleşke yerleri ve harita **değişmedi**.
- **Kültür:** bina stili yerleşkenin ilk krallığına göre (Kayra, Safarid, Arion, Severia, Valen). Ele geçirilince bina aynı kalır; sancak ve renk şeridi (`Mat_Faction_Accent`) yeni sahibinin rengine boyanır.
- **Köy meslekleri** arazine göre: yüksek yer → madenci (6), nehir 70 m içinde → balıkçı (9), gür orman → oduncu (6), ova → değirmen (7), hayvancılık (8) ya da krallık köyü (9), sıra numarasıyla.
- **Yön:** her yerleşkenin kapısı kendine bağlanan en uzun yola bakar.
- **Çizim yükü:** her model malzemeye göre birleştirilir (40–90 parça → 7–18 çizim çağrısı); geometri bütün örnekler arasında paylaşılır. Dünya haritasında tipik görünümde ~50–60 çizim çağrısı, ~40 bin üçgen.
- **Yedek yol:** model yüklenemezse eski kodla çizilen yapılar kullanılır. Oyun açılırken 20 model (~3 MB) birlikte yüklenir, en çok 12 sn beklenir. `sw.js` önbelleğine eklendi.
- Kullanılmayanlar: `Medieval_House`, `Medieval_Town_Square`, `Sancak_WorldMap`, `Sancak_Map_2880m` (yeni yerleşim düzeni sonraya; harita şimdilik değişmeyecek), `Sancak_Ev`, `Sancak_Tas_Ev`.
- **Sıradaki:** 1.47 — şehir gezintisi modelleri (han, demirci, arena, evler, tezgâhlar, kale parçaları, kuşatma savunma silahları).

---

## ✅ Isı ve güç ayarları, küçük düzeltmeler — 1.45.0 (yayınlandı)

- **Güç tasarrufu (kare sınırı):** Ayarlar → 🔋 Güç tasarrufu: 60 FPS (varsayılan) / 30 FPS / Sınırsız. 120 Hz ekranda gereksiz kareler atlanır; ısıyı en çok bu düşürür. FPS göstergesi gerçekten çizilen kareyi gösterir.
- **Boşta az çizme:** ana menüde en çok 24, ortak oyun duraklayınca ve tek kişilik oyunda telefon dikeyken 8 kare/sn çizilir. Oyun sürerken etkilenmez.
- **Kalite:** Ayarlar → ✨ Kalite: Düşük / Orta / Yüksek / Ultra. Düşük gölgesiz; Orta ve Yüksek sade gölge (PCF) ve gölgeyi iki karede bir yeniler; Ultra eski görüntü (yumuşak gölge, her kare). Çözünürlük üst sınırı (telefon / bilgisayar): Düşük 1 / 1,25 · Orta 1 / 1,5 · Yüksek 1,25 / 2 · Ultra 1,5 / 2. Varsayılan: telefonda Yüksek, bilgisayarda Ultra. Kalite anında uygulanır.
- **Yüksek performans modu:** Ayarlar → ⚡ Açık/Kapalı. Telefona "tam güç ver" ya da "kendin karar ver" der; yalnız oyun yeniden açılınca geçerli olur. Varsayılan: telefonda Kapalı, bilgisayarda Açık.
- **Arena altını kapalı:** arena ödülü şimdilik 0; silah ustalığı kazanılır. Arena güncellemesinde yeniden düzenlenecek (`ARENA_PRIZE`, 11-gezinti-mekanlari.js).
- **Ağır Arbalet:** kuşanan komutanın elinde artık yay değil arbalet görünür.
- **Kuşatma hazırlığı kayda girer** (kuran, yöntem, ilerleme, katılanlar). Kervanlar zaten kayıtlıydı; eski "kayda girmiyor" notu yanlıştı, kaldırıldı.
- **Not:** ısı etkisi yalnız gerçek telefonda ölçülebilir; bilgisayarda yalnız ayarların çalıştığı doğrulandı (kare sınırı, kalite, kayıt).

---

## ✅ Köprüler, paneller, co-op seyirci ve ortak kuşatma — 1.44.0 (yayınlandı)

- **Nehir ve köprü:** kolun ağzı ana nehre dikişsiz bağlanır (su opak, renk geçişli). Köprüler kısa, kemerli taş köprü: kambur kaldırım güverte, taş korkuluk, sudaki ayaklar ve akıntıyı yaran taş burunlar. Birlikler kamburun üstünden yürür.
- **Yerleşke paneli:** ✕ yanında − / + (küçült) düğmesi. Kuşatma hazırlığı başlayınca panel kendiliğinden küçülür; başlıkta yöntem, yüzde, kalan gün ve ilerleme çubuğu durur.
- **Şehir ticaret sayfası:** ana sayfada "⚖️ Ticaret" düğmesi. Ticaret sayfasında solda mal alım-satımı, sağda Kervan kur ve İşletme kur; sağ üstte ← Geri. Köy ve kalede işletme ana sayfada kalır.
- **Co-op 20 birim kuralı:** iki birlik en çok 20 birim arayla "birlikte" sayılır (savaş, kuşatma hücumu, karşılaşma). Eskiden 28'di.
- **Co-op seyirci:** ortak tek başına saldırıya uğrarsa savaşı gerçekten o yapar (sahne kurucunun cihazında yürür); kurucu yukarıdan, geniş açıyla izler. Kurucu tek başına savaşırken uzaktaki ortak da izler. Seyircide kontrol düğmeleri gizlenir; ekran sürüklenerek kamera çevrilir. Sonuç ekranında "izledin" yazar, seyircinin hanesine kayıp ya da ganimet yazılmaz. Savaşı misafir yaptıysa haritaya dönüşü o da başlatabilir.
- **Co-op şehir gezintisi:** biri tek başına gezerken öbürü dünya haritasında bekler (misafir), harita donuktur. İkisi de aynı şehirde konaklıyorsa ikisi de tam kontrolle gezer. Misafir de gezinti başlatabilir (kurucu dışarıdaysa yukarıdan izler).
- **Yerleşkede tek kuşatma:** kuşatma yerleşkeye aittir (kuran + katılanlar). Ortak ayrı kuşatma kuramaz, "Kuşatmaya katıl" ile katılır. Kuran vazgeçerse kuşatma herkes için kalkar; katılan yalnız kendisi ayrılır. Araya düşman girip meydan savaşı olursa: kazanılırsa kuşatma kaldığı yüzdeden sürer, kaybedilirse (ya da çekilinirse) dağılır. Hücumda katılanlar da birlikte savaşır. Aç bırakmaya da katılınabilir.
- **Bilinmeyen:** iki gerçek telefonda co-op denenmedi (testler iki sekmeli tarayıcıda yapıldı). Kuşatma hazırlığı eskisi gibi kayda girmez.

---

## ✅ İzohips arazisi ve yeni yerleşim — 1.43.0 (yayınlandı)

- Arazi, kullanıcının gri tonlu yükseklik haritasından (siyah = vadi, beyaz = tepe) okunan 128 × 128 yükseklik tablosundan gelir. Ova ve tepeler yumuşak; 560 m üstünde dağ sertçe yükselir, 1200 m zirve ~100 birim. Yalnız zirveler (1000 m üstü) yürünemez; aradaki boyunlar ve geçitler açık, yollar zirveden geçmez.
- Eski çizgisel sıradağlar (1.41.2) kaldırıldı. Irmaklar haritadaki vadilerden geçer.
- Dağ başları kayalık. Kuzeydoğu (Severia) karlı. Ova ve tepeler krallığın kimliğine göre renklenir: Valen gür yeşil, Arion zeytin, Kayra bozkır, Safarid kum, Severia ayaz.
- Yerleşim geçici (kullanıcı ayrıca düzenleyecek): şehirler vadide ve ırmağa yakın, kaleler tepede, köyler ova ve eteklerde. Aetolya ortadaki vadide (haritadaki Şehir), Kastron Kale tepesinde; haritadaki 4 köyün yerine birer köy taşındı.
- Zemin rengi yüksekliğe göre: yeşil vadi, kuru ot, toprak, kaya. Tepe yamaçlarında çam, meşe ve kaya. Mini haritada kabartma ve eş yükselti çizgileri.
- Eski kayıtlarda birlikler eski yerlerinde açılabilir. Telefonda hız ölçülmedi.

## ✅ İşletmeler — 1.42.0 (yayınlandı)

- Değirmen (500), demirhane (900), dokuma atölyesi (900) ve han (700) kurulabilir. Kendi yerleşkende ya da ilişkisi 30 ve üstü olan yerde; yerleşke başına 1, oyuncu başına en çok 4.
- Her 30 günde bir: mal üretenler malını en yakın şehrin pazar fiyatıyla satar (fiyatı da biraz düşürür), bakım gideri düşülür. Han, ilişkiden ve o ay uğrayan kervanlardan kazanır.
- Üst üste 3 ay zarar eden işletme kapanır. Yağmalanan yerde gelir yok, gider var. Düşman krallık ele geçirirse kapanır. Satınca maliyetin yarısı geri gelir.
- Kayda girer, co-op ortağına görünür. Yapay zekâ müttefik işletme kurmaz.

## ✅ Harita çizimi yenilendi — 1.41.1 (yayınlandı, Antigravity)

- Her krallık bölgesinin kendi toprak görünümü var: çayır, orman, bozkır, çöl.
- Yamaçlar ve yükseklikler gölgeli; zeminde yumuşak doku var. Tepeler daha doğal.
- Ağaçlar ve kayalar bölgeye göre değişir; çölde orman yok.
- Ormanlar belirgin bölgeler oldu; ormanda yürüme yavaşlar (oyuncu, lord ve kervan).
- ⚠️ Yolda hızlı gitme (1,45 kat) bu güncellemede kalktı; geri gelip gelmeyeceği kullanıcıya soruldu.
- Telefonda hız (FPS) henüz ölçülmedi.

## ✅ Kendi kervanın — 1.41.0 (yayınlandı)

- Dost ya da tarafsız şehirde 800 altına kurulur (200'ü sermaye). Varış şehri seçilir; her seçenekte o anki fiyatlarla tahmini kâr görünür.
- Sabit gelir yok: kervan en kârlı malı alıp öbür şehirde pazar fiyatıyla satar, fiyatları da kaydırır. Kârın %80'i oyuncuya, %20'si kervanın sermayesine; zarar sermayeden düşer.
- Düşman lord ya da haydut durdurursa 20 saniye içinde yetişip savaşabilirsin; yetişemezsen sonuç hesaplanır. Soyulan kervan malını ve sermayesini kaybeder.
- Şehirde dağıtılırsa 300 altın ve sermaye geri döner. Kayda girer, co-op ortağına görünür.

## ✅ Yerleşkeye dokunma ve yeni pencere — 1.40.0 (yayınlandı)

- Her yerleşkeye dokunulur; birlik girişine yürür (kale ve şehirde güney kapısı, köyde her yön) ve pencere varınca açılır. Yanından geçmek artık pencere açmaz.
- Üç sütunlu yeni pencere: ilişki ve garnizon çubukları, başlıkta yerleşkenin o anki görüntüsü.

## ✅ Ticaret malları — 1.39.0 (yayınlandı)

- Tahıl 12, demir 50, kumaş 120 (taban). Yalnız 15 şehirde; her bölgede bir mal ucuz, biri pahalı. Satış alışın %85'i.
- Alınan her birim fiyatı %1 artırır, satılan düşürür (en çok ±%40); her 10 günde kayma yarıya iner.
- Yük sınırı asker sayısı × 2; yenilip ordu dağılınca ya da esir düşünce mallar kaybolur. Kodu Gemini yazdı (Adım 7A).

## ✅ İttifak — 1.38.9

- Güven en az 70 ve pakt varsa teklif edilir; müttefik savaş açmaz. Güven 40 altına düşerse biter; sen bitirirsen −15, müttefike saldırırsan o krallıkta −60, diğerlerinde −15.
- 300 m içindeki en çok 2 müttefik lord kuşatma ve savunmalarında yardıma gelebilir (gelmeyebilir). Kodu Gemini yazdı (Adım 6C).

## ✅ Saldırmazlık paktı — 1.38.8

- 30 / 60 / 90 gün (200 / 350 / 500 altın); güven en az 40. Pakt sürerken o krallık savaş açmaz.
- Sen bozarsan o krallıkta güven −40, diğerlerinde −10; bozmadan önce onay sorulur.
- Kuşatmayla savaş başlatmak da artık güveni düşürüyor. Kodu Gemini yazdı (Adım 6B).

## ✅ Güven ve kral kişiliği — 1.38.7

- Her krallığın Sancak'a güveni (0–100, başlangıç 50). Ateşkes bozmak −20 (diğerlerinde −5), başka yoldan savaş başlatmak (ilan, lorda ya da kervana saldırı) −10, hediye +3, savaşta olunmayan krallıklarda her 30 günde +5.
- Kral kişilikleri: Savaşçı (Turak Han, Knez Yaropolk), Tüccar (Sultan Kalav), Temkinli (Kral Andron, Kral Lothar). Savaş ilanı olasılığını, barış şartlarını ve hediyenin etkisini değiştirir. Güven 30 altındaysa savaş ilanı daha olası.
- Krallıklar ve Diplomasi ekranında görünür. Kodu Gemini yazdı (Adım 6A).

## ✅ İlişki kademeleri — 1.38.6

| Yerleşke ilişkisi | Sonuç |
|---|---|
| −20 ve altı | düşmanca: girilmez, etkileşim yok; yalnız lord ya da kralla görüşme istenebilir |
| −10 … −19 | şüpheci: gönüllü gelmez, diğer işler açık |
| −1 … −9 | 1 gönüllü (havuz doluyken) |
| 0 … 29 | havuzun yarısı |
| 30 ve üstü | tamamı |

Kendi yerlerin (kale, şehir, tımar) ilişki ne olursa olsun açık kalır.

## ✅ Ordugâh ve yerleşke ilişkisi — 1.38.5

- Kuşatılan kale ve şehrin yanında dünya haritasında 4 çadırlı ordugâh.
- Her yerleşkenin ilişki puanı (−100..+100, başlangıç 0): 0 altında gönüllü yok, 30 altında havuzun yarısı, 30 ve üstü tamamı. Bağış (100🪙) +6, muhtar görevi +12, yakında çete yenmek +8; senin yerinin yağmalanması −50, yakında kaybedilen savaş −10.
- Kodu Gemini yazdı (Adım 4 ve 5).

## ✅ Surdan taş atma — 1.38.4

- Ön surda 3 yığın (her biri 5 taş, koyu renkli). Savunan oyuncu yanında Eylem ile atar (2,5 sn bekleme). Taş yakındaki saldıranın üstüne düşer, yere serer, merdivenden düşürür. Yapay zekâ savunucu 8 sn'de bir atar.
- Kodu Gemini yazdı (Adım 3); taş mantığının kızgın yağın erken çıkışına takılması düzeltildi.
- Bilinen: yapay zekâ yığınları kendisi de tüketir (yakında savunucu varsa).

## ✅ Yenilgi sonu — 1.38.3

- Bütün kale ve şehirler tek bir yapay zekâ krallığının olursa "Düşen sancak" hikâyesi bir kez çıkar (köyler sayılmaz). Kapatınca oynamaya devam edilebilir (sandbox). Kodu Gemini yazdı (Adım 2).

## ✅ Kapalı kapılar — 1.38.2

- Kapısı kapalı yerleşkede (ilişki −20 ve altı ya da savaş) erzak, han ziyafeti, asker toplama ve yeni görev alma yok; panel nedenini yazar. Savaştaki krallığın köylerinden de artık alınamaz.
- Görev teslimi, görev bırakma, paralı askerlik, garnizon, kuşatma ve kralın huzuru eskisi gibi.
- Kodu Gemini yazdı (YAPILACAKLAR.md Adım 1A).

## ✅ Açık kapılar — 1.38.1 (yayınlandı)

- Düşman olmayan her yerleşkeye girilir. Savaş olmasa da ilişkisi **−20 ve altında** olan krallık düşmanca sayılır: şehir, kale ve köylerinin kapıları kapalıdır (panelde nedeni yazar). Eskiden kale/şehir sınırı −10 idi, köyler her zaman açıktı. Yemin ya da paralı askerlik bağın olan krallık yine açık.
- **Gezinti** artık yalnız kendi yerinde değil, girebildiğin her kale ve şehirde. Yabancı yerde nöbetçiler o krallığın rengini giyer. Köylerde gezinti sahnesi yok.

## ✅ Yeniden çizilen dünya — 1.38.0 (yayınlandı)

- **Harita kenarı %50 uzadı:** 2880 x 2880 m (kenar dağları ±1350'den sonra). Arazi, ırmak ve yol bulma ızgaraları, kamera ve mini harita yeni boyuta göre.
- **Krallıklar bölgelere yerleşti:** Kayra doğuda, Safarid güneyde, Arion batıda, Severia kuzeydoğuda, Valen kuzeybatıda. Her krallıkta tam 3 şehir, 5 kale, 9 köy (toplam 85 yerleşke). Başkente 2, diğer şehirlere ve her kaleye 1 köy bağlı; köy her zaman bağlı olduğu kalenin/şehrin sahibini alır.
- Şehir ve kaleler kullanıcının mini haritada çizdiği sınırlara göre yerleşti (dünya metresiyle): Valen kuzeybatı, Severia kuzeydoğu (Kuzey Buzçay iki yakasında), Arion batı-orta (Doğu ve Güney Çayı'nın batısı), Kayra doğu (güneydoğu köşesi dahil), Safarid güney şerit. Hiçbir yerleşke suya düşmedi, kaydırma gerekmedi.
- Oyun Yeşilova Köyü'nün (Kayıbalık'a bağlı, doğu) yanında başlar. Zayıf çeteler başlangıç çevresinde, güçlüler uzakta. Başlangıçta komşu krallıklar savaşta: Kayra–Safarid, Safarid–Arion, Severia–Valen, Arion–Valen.
- **Irmaklar:** 3 ana hat (Batı Ulu Irmak, Kuzey Buzçay, Doğu ve Güney Çayı). Kol ırmak ana ırmağın tam ortasında biter, suyu son 160 m'de ana ırmağın seviyesine iner, ağzı ana ırmaktan geniş olmaz; buluşma yerinde iki yatak birlikte oyulur, su taşmaz.
- **Köprüler kıyıya dik ve kısa** (22–37 m); aynı ırmakta 120 m içinde tek köprü. Yollar köprü ağzına yönlenir; ırmak kıvrımını kesen ya da kıyıya paralel giden yollar kıvrımın dışından dolaşır (hiçbir yol suya girmez). 5 köprü, 5 sığ geçit.
- **Mini harita sadeleşti:** yol ve köy yok; şehir, kale, ırmak, beyaz nokta köprüler, açık mavi geçitler, kervanlar ve keşfedilmiş kamplar.
- **5 bölgesel haydut kampı** (Batı Karaorman, Kuzeybatı Meşe, Kuzeydoğu Çamlık, Doğu Bozkır, Güney Kaya Geçidi): başta gizli, 180 m'ye yaklaşınca keşfedilir (haber çıkar, mini haritaya işlenir). Temizlenince 6 dk sonra kendi bölgesinde başka bir yerde, yine gizli kurulur. Kamp yerindeki ağaçlar kalkar.
- **Eski kayıtlar:** oyuncunun kendisi, ordusu, görevleri, diplomasi ve elindeki kale/şehirler korunur; birlik Yeşilova'nın yanına gelir, lordlar ve çeteler yeni dünyadan başlar.
- Bilinen: yollar arazide soluk görünür (eskisi gibi). Büyük haritanın telefondaki performansı ölçülmedi.

## ✅ Büyük dünya, 5 krallık, kervanlar, sığınaklar — 1.37.0 (yayınlandı)

- **Harita 2 kat:** dünya 1920 m kare (eskiden 1350). Eski yerleşkeler yerinde kaldı, harita dışa doğru büyüdü. 3 ırmak kenarlara kadar uzadı, kuzeyde yeni **Buzçay** ırmağı akıyor (2 geçit). 77 yerleşke, yol ağı en yakın komşulara göre yeniden kuruldu ve hepsi birbirine bağlı. Suya düşen 2 yerleşke (Tonyuk, Vespera) birkaç metre kuruya kaydırıldı.
- **Yeni krallıklar:** Severia Knezliği (Knez Yaropolk, başkent Severgrad, buz mavisi, çift balta sancağı; ağır piyade + atlı okçu) ve Valen Krallığı (Kral Lothar, başkent Valenburg, zümrüt yeşili, taçlı kalkan sancağı; lejyon piyadesi + ağır arbaletçi + şövalye).
- Her yapay zekâ krallığında 4 şehir, 5 kale, 6 lord var (toplam 30 lord). Başlangıçta savaşta olanlar: Kayra–Safarid, Safarid–Arion, Severia–Arion, Valen–Kayra. Bir krallık en çok 3 cephede savaşır.
- Diplomasi, Krallıklar ekranı, Ansiklopedi, kral sohbeti ve kayıt 5 krallığa göre çalışır. **Eski kayıtlar** açılır: eksik krallık dizileri güvenli değerlerle doldurulur, yeni lordlar ve yerleşkeler sefer başındaki hâliyle gelir.
- **Ticaret kervanları:** 10 kervan yollar üzerinden şehirden şehre gider (12 muhafız, 140–280 mal, 25 erzak). Dost kervandan erzak alınır (+15 erzak / 28🪙). "Pusu kur ve yağmala" ilişkiyi −20 düşürür ve o krallıkla savaş başlatır; kazanınca malın değeri ganimet olur. Düşman lordlar ve güçlü çeteler de kervan soyar. Haritada ve mini haritada (baklava) görünür.
- **Haydut sığınakları:** ormanlık 7 yerde kazıklı çit, 3 çadır, kamp ateşi ve haydut sancağı. İçeride 26 haydut ve "Sığınak Reisi". Temizleyince 95–160🪙, +5 ün, %55 olasılıkla 2–5 esir asker kurtarılır (birlik sınırı içinde). 6 dk sonra başka bir yerde yeniden kurulur. Mini haritada turuncu çarpı.
- Co-op: kervanlar ve sığınaklar misafire de gider; misafir de kervanla konuşur, sığınağa baskın yapar.
- Bilinen: kervanlar kayda girmez (açılışta yeniden yola çıkar). Misafirde sığınağın temizlendiği birkaç saniye geç görünür. Büyük haritanın telefondaki performansı henüz ölçülmedi.

## ✅ İlk Blender modeli — 1.36.12 (yayınlandı)

- Şehir dış avlusunda (gezinti ve kuşatma sahnesi) taş duvarlı, ahşap iskeletli ev: kemerli kapı ve pencereler, çıkmalı üst kat, yosunlu şingle çatı ve çapraz çatı, baca, yan siperlik, varil, sandık, duvarda tekerlek.
- Model Blender'da kodla üretilir: `assets/tasev-blender.py` (Blender 5.3, komut satırı: `blender -b --python tasev-blender.py -- <çıktı klasörü>`); çıktı `assets/tasev.glb` (479 KB, ~4.700 üçgen, 9 çizim çağrısı).
- Oyun GLB'yi yükler (GLTFLoader), en çok 8 sn bekler; dosya yoksa eski kodla çizilen ev çıkar (yedek yol sınandı). Çarpışma evin ayak izine göre iki kutu.
- Bilinen: yalnız şehir sahnesinde var (kalede ve köylerde yok; köylerde gezinti yok, haritada ev boyutları 2 m). Siperlik dikmelerinde ve varillerde çarpışma yok. Üçgen ve çizim yükü telefonda ölçülmedi.
- Sıradaki iş: telefonda performansı ölç; iyiyse han, kale kapısı, kule gibi yapıları aynı yöntemle yap.

## ✅ Arena ve ses düzeni — 1.36.11 (yayınlandı)

- Demirci sesi yalnız tezgâhın birkaç metre yakınında duyulur, ~9 m'de tamamen kesilir. Gezintide hafif insan uğultusu çalar (kalabalığa yaklaşınca biraz artar); gezintiden çıkınca kapanır.
- Arena: herkes tahta talim kılıcı/sopası ve tahta kalkanla dövüşür; gerçek teçhizat gizlenir, maç bitince aynen görünür. Vuruşta kan yok, toz ve tahta sesi var. Durum yazısı "Arena Dövüşü" olur, can kutusu ve dövüş düğmeleri açılır.
- Canı biten bayılır, ~3,4 sn yerde yatar, kalkıp kapıdan arena önüne yürür. Yapay zekâ dövüşçüler oradan ayrılır; oyuncu kontrolü geri alır ama maç bitene dek içeri giremez.
- Arenada ÇEKİL yalnız maçı bitirir: oyuncu arena girişinin önünde gezintiye döner, ödül yok.
- Sağ dokunmatik düğmeler her yerde aynı düzende: üstte Eylem · İT · AT · YAY, hemen altında BLOK ve SALDIR.

## ✅ Yaşayan şehir — 1.36.10 (yayınlandı)

- Gezintide avlunun boş köşelerinde mekânlar var: şehirde Pazar, Demirci, Han, Lonca ve Arena; kalede Demirci, Pazar, Han ve Talim Arenası. Girişte Eylem ile penceresi açılır.
- Demirci: kuşanılan silah, zırh, at ve yayı +3'e kadar geliştirir (kalıcı, kayda girer); usta işi teçhizat satar.
- Pazar: erzak al/sat, atlı kirala. Han: ziyafet (+15 moral), 2 Kıdemli Piyade, savaş söylentileri. Lonca (şehir): kontrat ve bağış (+5 ün).
- Arena: tek kişilik düello ve grup talimi; 2P co-op düello ve ortak turnuva. Kimse ölmez, canı biten yenilir. Kazanan altın ve silah ustalığı alır.
- Canlı şehir: meşaleler, baca dumanı, örse vuran demirci ve kıvılcım, tezgâhta satıcı-müşteri, han önünde sohbet, çuval taşıyan hamallar.
- Düzeltmeler: ev/kuyu/kuşatma aracı kirişleri yeniden koyu ahşap (1.36.8'de malzeme bir açıklama satırının içinde kalmıştı); mancınık sura vururken surdaki askerler sağlam bölüme kaçar, gedik açılınca havada asker kalmaz; demirci önlüklü, elinde çekiç, örse vurur (kıvılcım, kısık metal sesi), yanına gelince de Eylem dükkânı açar.
- Test modu açıkken savaş ekranında sol üstte ☠️ Düşmanı öldür butonu çıkar: bütün düşmanı bir anda indirir, savaş hemen kazanılır.
- Bilinen eksik: arenada sınırsız tekrar edilebildiği için altın kasılabilir (bekleme süresi yok).
- Sıradaki: Aşama 4 — 2 kat büyük dünya, yeni krallıklar, haydut sığınakları, kervanlar.

## ✅ Kuşatma silahları — 1.36.9 (yayınlandı)

- Kale ve şehirlerin ön köşe burçlarının tepesinde savunma balistası var. Yapay zekâ önce koçbaşını/kuleyi iteni hedefler. Savunan oyuncu burç tepesinde Eylem ile balistaya geçer, nişangâhla döndürür, saldırı tuşuyla atar, Eylem ile bırakır.
- Balista cıriti kalkanı parçalar (hasarın %75'i geçer), askeri yere serer, koçbaşına/kuleye saplanınca kıymıklar iticileri yaralar.
- Kapı üstünde kızgın yağ kazanı: 12 sn kaynar, devrilir, kapı önü alev ve dumanla yanar. Yapay zekâ kalabalık ya da koçbaşı kapıdayken döker; oyuncu Eylem ile döker. Eski görünmez yağın yerini aldı.
- Yeni birlik: 3. Sv. Ağır Arbaletçi (Kıdemli Okçu'dan ikinci dal). Lord ordularında ve garnizonlarda da var.
- Yeni eşya: Ağır Arbalet — germe yok, 1,9 sn kurulur, zırh ve kalkan deler.
- Denge: yapay zekâ balistası 10 sn'de bir ve biraz sapmalı atar (şehir koçbaşı saldırısı fazla zorlaşmasın diye).
- Bilinen eksik: oyuncunun elindeki model Ağır Arbalet kuşanınca da yay görünür.

## ✅ Görsel yükseltme — 1.36.8 (yayınlandı)

- Zırh, miğfer ve kılıçlar gökyüzünü yansıtarak parlıyor (yalnız metaller; toprak ve duvar ışığı aynı). Yağmurda, siste ve gecede parlama azalır.
- Taş sur, kiremit, saman çatı, sıva, tahta, arnavut kaldırımı ve avlu toprağında hafif kabartma var.
- Kameraya yakın asker ve atların altında yumuşak temas gölgesi var (tek çizim; co-op misafirde de).
- Asker detayları: kemer kesesi, etek ucu şeridi; ağır zırhlıda göğüs plakası sırtı, kalça plakaları ve omuzluk perçinleri.
- Daha ayrıntılı ağır arbalet modeli: dipçik, çelik yay kolu, kurma üzengisi, takılı ok ve tetik.

## ✅ Ara düzeltme — 1.36.7 (yayınlandı)

- Dünya haritasında görüş alanı %50 geniş (70 → 105); harita ve miniharita aynı alanı gösterir.
- Haritada devriye gezen çete sayısı %50 arttı (16 → 24). Kamplar nehre, yerleşkelere ve harita kenarına düşmez. Eski kayıtlara yeni çeteler kendiliğinden eklenir.
- Co-op: misafirin karakteri kayıtta Firebase hesabına bağlı. Aynı hesapla aynı kayda dönünce karakter ekranı açılmaz. Kayıtta olmayan yeni bir hesap kendi karakterini oluşturur.
- Savaş sonu raporunda ayrı bir "Müttefik Birlikler" bölümü var: co-op arkadaşı, ordudaki lordlar, kale garnizonu. Tek başına savaşta görünmez.
- Bağlantı (ms) göstergesi sol alttan sol üste taşındı, yanında canlı FPS sayacı var. Emir çubuğu, menüler ve miniharitayla çakışmaz.
- Kaçan çeteler nehir kıyısında ve köprü başında titremiyor. Kaçış kararı sınırda gidip gelmez, yön kuru yollar arasından seçilip yavaşça döner. Oyuncunun beklediği kampa geri yürümezler.

## ✅ Ara düzeltme — 1.36.6 (yayınlandı)

- Dünya haritasında olaylar kutusu, açık yerleşke panelinin üstüne çıkıyor; panel kapanınca yerine dönüyor.
- Yeni mancınık: vinç, karşı ağırlık, sapan; savrulma, bırakma, geri sarma ve yeniden yükleme. Taş sapandan çıkıyor.
- Yeni koçbaşı: deri örtülü çatı, zincirler, demir baş; geri çekme, vuruş ve geri tepme. Tekerlekler dönüyor, kapı sarsılıyor.
- Kuşatma alanında hendek, kum torbası, barikat, kazık ve mancınık artık içinden geçilmiyor. Yapay zekâ bunların etrafından dolaşıyor.
- Gedik: havada duran taş şerit ve okçular yok. Basamaklı moloz rampadan inilip çıkılıyor, gediğin yanları sağlam.
- Avlu eşyaları merdiven ve gedik önünden uzakta. Askerler araba ve sandıklara takılmıyor, yanlarından kayıyor.
- Merdiven tırmanırken ve gezintide kılıç belde (mızrak ve iki elli silah sırtta), kalkan ve yay sırtta. İnince ellere geri geliyor.
- Avlu taş yolu ve çamur yollar titremiyor; zemin katmanları üst üste binmiyor.
- Krallıklar ekranında kendi hanende "Savaşta: …" yazıyor; hükümdarının ya da işvereninin savaşları da gösteriliyor.
- Savunanlar merdiven sahanlığında takılmıyor; kule kuşatmaları sorunsuz bitiyor.

## ✅ Ara düzeltme — 1.36.5 (yayınlandı)

- Şehrin iç kapısının üstünde havada duran asker yok; iç sur yolunda kapı kuleleri ve boşluğu yürünmez.
- Işık daha aydınlık ve net: gölgesiz karşı dolgu ışığı, açık gök/yer yansıması, daha yumuşak sis.
- Sur yolundan inen taş merdivenler surun iç yüzüne yaslı (sura paralel), tepede sur yoluyla aynı yükseklikte sahanlık var. Mancınık gediği kapı merdiveninin arkasına düşmesin diye biraz dışa alındı.
- Avlu eşyaları duvar, burç, merdiven ve yapılara girmiyor (yerleşimde çakışma kontrolü).
- Ev çatıları ~30° eğimli ve geniş saçaklı; kuyunun alçak tahta çatısı var.
- İç kalenin köşe kuleleri taş mazgallı (kırmızı sivri koni yok).
- Mazgal taşları burç odalarının içinden geçmiyor; odadaki tahta merdivenin içine girilmiyor.
- İç sur merdiveninin tepe sahanlığı yerden yükseliyor, son basamağa ve sur yoluna bitişik.

## ✅ Ara düzeltme — 1.36.4 (yayınlandı)

- Sur yolunda mazgallara, sur gövdesine ve burç duvarlarına girilmiyor.
- Yeni **Eylem** düğmesi İT'in solunda (masaüstünde C): merdiveni kullan, in, kuleye tırman, koçbaşını it/bırak. Merdivenler artık kendiliğinden tırmanılmıyor.
- Burç tepesinde İT/AT/YAY ve Eylem, BLOK/SALDIR'ın üstüne çıkıyor; inince eski yerine dönüyor.
- Burç tepesindeki merdiven boşluğu açık ve korkuluklu; içine yürünmüyor, "İn" ile iniliyor.
- Küçük burçlar dahil her burç odasında kamera yakına gelip odanın içinde kalıyor.
- Şehirde iç sur merdivenleri iç avlu tarafında; saldıranlar önce iç kapıyı geçmeli.
- Kuşatma kulesi yeni: katlar, çapraz destekler, akslı tekerlekler, iç merdiven, korkuluklu köprü.
- Tırmanma basamak basamak; çubukla durulup geri inilebiliyor. Kule tepesinden köprüden yürüyerek sura geçiliyor, geri dönülüp inilebiliyor.
- Savunmada müttefikler boş durmuyor: kendi katındaki tehdide gidiyor, merdiven/kule/koçbaşı üstündeki sur kesimini tutuyor.
- Kaçan saldıranlar kule tepesinde sıkışmıyor; köprüdekiler köprü ucunu tutanla dövüşüyor.

## ✅ Ara düzeltme — 1.36.3 (yayınlandı)

- Harita: yerleşimlerdeki evler, belediye binası, varoşlar, değirmenler, köy tarlaları ve saman yığınları birbirine, sura, burçlara ve yola girmiyor (her yapının etrafında boşluk bırakılıp yer kontrol ediliyor).
- Arka surda yürürken öndeki taş merdivene ışınlanma bitti.
- Askerler sur yolunda burç odalarından, burç merdiveninden burç tepesine ve yan/arka surlara yol buluyor.
- Burç tepesindeki merdiven kapağının tahta çerçevesi var, çıkış kolay görünüyor.
- Şehirde iç sura dış avludan iki taş merdiven çıkıyor; oyuncu ve askerler çıkıp inebiliyor.
- Surdan inen savunucuların sur bilgisi siliniyor; kuşatma takılı kalan okçu yüzünden bitmez olmuyor.

## ✅ Ara düzeltme — 1.36.2 (yayınlandı)

- Ok fiziği gerçekçi: tam gerilmiş yay ~55 m/sn, gerçek yerçekimi. 35 m'de ok ~2 m düşer; uzak hedefe biraz yukarıdan nişan alınır. Kamera daha yukarı bakabilir.
- Burçlar içi boş: sur yolu köşe kulelerinin içinden geçer; yan ve arka surlarda da yürünür.
- Her burcun içinde tahta merdiven var; tavandaki kapaktan tepeye çıkılır (öndeki okçu burçları dahil).
- Burçtaki nöbetçi okçular dışarıya bakar.
- Donjon kapısının basamaklarına çıkılır; kapı geçidindeki taş eteğin içinden geçme sorunu bitti.
- Kapıya giden yol 30 m boyunca çimene karışarak kaybolur. Halk duraklarda tek noktaya yığılmaz.

## ✅ Ara düzeltme — 1.36.1 (yayınlandı)

Notlar: Ok artık nişan yönünde çıkar, otomatik düzeltme yok; uzun gerince kol titrer. Yapı saydamlaşmak yerine kamera yapının önünde durur (yapılar tek parça çizildiği için tek tek saydamlaşamıyor). Bildirim tek satır olur, 4 saniyede söner.

Telefonda deneme sonrası bulunan hatalar:

**Ok atma**
- Nişan göğe kayınca ok birden çok yukarı fırlıyor. Ok, nişan açısını yumuşak biçimde izleyecek.
- Surdaki okçuyu vurmak çok zor. Nişan ve okun gittiği yer aynı olacak.

**Kuşatma ve gezinti sahnesi**
- Ağaçlar havada duruyor ya da yere gömülüyor (gömülenler kaya gibi görünüyor ve içine girilebiliyor). Ağaçlar yere oturacak, avlunun içinde olmayacak.
- Uzaktaki ağaçlar azaltılacak.
- Karakterin önünü kapatan yapı saydamlaşacak; kamera yapının içine girmeyecek.
- Üstteki kuşatma bildirimi küçülecek.

**Gezinti**
- Vatandaşlar merdivenlere ve binalara takılmadan, belirli yollardan yürüyecek.
- Vatandaşların kolları aşağıda olacak.
- Askerler nöbet duruşunda olacak (silah dik ve uzatılmış durmayacak).
- Telefonda gezintide kalan BLOK, SALDIR, İT, AT, YAY düğmeleri gizlenecek.

---

## ✅ Tamamlandı — 1.36 (Gezinti ve kuşatma)

Not: Kapı sorununun asıl sebebi bekleme değildi. Askerler içeri giriyordu, ama morali çöken askerler avluda binalara takılıp kalıyordu. Artık kırık kapıdan ya da gedikten dışarı kaçıyorlar.

### Gezinti modu
- Karakterin elinde silah ve kalkan olmayacak.
- Üstteki "Müttefik / Düşman" çubuğu gezintide gösterilmeyecek.
- Yerleşkeye girince ekranda "Çıkmak için ÇEKİL butonuna basınız" yazısı çıkacak ve 5 saniye sonra kaybolacak.
- Alttaki emir düğmeleri gizlenecek. Tuş bilgisi şeridi de gezintide görünmeyecek.
- Yerleşkenin içinde **vatandaşlar** olacak: bir kısmı duracak, bir kısmı gezecek. Örneğin köylüler, tüccarlar, çocuklar.
- Kale ve şehir kapılarının önünde nöbet tutan **garnizon askerleri** olacak.

### Kuşatma
- **Hendekler daha gerçekçi olacak.** Şimdiki üçgen tümsekler kaldırılacak; yerine şunlar gelecek:
  - kazılmış hendek çukuru,
  - çukurun kenarında atılmış toprak yığını (yuvarlak ve düzensiz),
  - kenarlarında tahta destekler ve çalı demetleri.
- **Bulunan sorun:** Kapı kırılınca askerler, oyuncu emir vermese de avluya dalacak. Şu an kapının önünde bekliyorlar.
- Saldıranın okçuları kalkan duvarlarının arkasına geçip oradan ok atacak.

---

## Aşama 2 — Diplomasi (1.37)

- **Saldırmazlık paktı:** belli bir süre boyunca iki taraf birbirine savaş açamaz.
  - Süre pakt yapılırken seçilir: **30, 60 ya da 90 gün.**
  - Pakt bozulabilir, ama bozan tarafın **güveni düşer**; öbür krallıklar onunla daha zor pakt ve ittifak yapar.
- **İttifak:** müttefik krallık seninle birlikte savaşır.
  - Müttefikin ordusu **yakınlardaysa** yardıma gelir.
  - Müttefik **istemezse gelmez** (ilişki, güven ve kralın kişiliğine göre karar verir).
- **Krallıklar kendi aralarında savaşır:** sen karışmasan da sınırlar değişir.
- Kralların kişiliği (savaşçı, tüccar, temkinli) kararlarını etkiler.

## Aşama 3 — Daha büyük harita, 5 krallık (✅ 1.37.0'da yapıldı)

- Harita büyüyecek ve krallık sayısı 3'ten **5'e** çıkacak.
- Yerleşke sayısı da artacak.
- **Telefon önceliği:** Yeni bölgeler yalnız kamera yaklaşınca çizilecek, böylece telefon yavaşlamayacak.
- **Eski kayıtlar:** Bu değişiklik büyük. Eski kayıtların yeni haritaya nasıl taşınacağı o aşamada kararlaştırılacak.

## Aşama 4 — Ekonomi (1.39–1.40)

- **Ticaret:** tahıl, demir, kumaş gibi mallar olacak. Fiyat şehirden şehre değişecek; ucuz yerden alıp pahalı yerde satabileceksin.
- **Kervanlar:** Haritada mal taşıyan kervanlar dolaşacak. Kendi kervanını kurabileceksin. Kervanlar soyulabilir ya da korunabilir.
- **İşletmeler:** Yerleşkelerde işletme açılabilecek (değirmen, demirhane, dokuma atölyesi, han). Bunlar her ay **pasif gelir** getirecek.

## Aşama 5 — Yerleşkelerle ilişki ve asker toplama (1.41)

- Her yerleşkenin sana karşı bir **ilişki puanı** olacak.
- **Asker toplamak için** ilişki nötr ya da olumlu olmalı.
  - İlişki ne kadar iyiyse o kadar çok gönüllü alınır.
  - İlişki olumsuzsa asker verilmez.
- **İlişkiyi düzelten şeyler:** köyü korumak, haydut temizlemek, bağış yapmak.
- **İlişkiyi bozan şeyler:** yağma, ağır vergi, köyün yakınında kaybedilen savaş.

## Aşama 6 — NPC ve lord havuzu (1.48.0'da başladı)

**1. bölüm (1.48.0, yapıldı):** 15 adlı NPC (her meslekten 3, ustalık 1-3) şehir ve kale hanlarında oturur, 10 günde bir başka hana geçer (yer günden hesaplanır, co-op'ta iki cihazda aynı). Handa açılır pencerede konuşulur: geçmişi, becerisi, teklif. Kiralama peşin ücret (180 / 360 / 600) ve günlük ücret (2 / 3 / 5). En çok 3 yoldaş; aynı meslekten ikincisi etkiyi büyütmez. Etkiler: kıdemli asker askerlerin deneyimi +%20/35/50; tüccar fiyatlar -%4/7/10, satış +%4/7/10; hekim düşenlerin %15/25/35'i yaralı kurtulur; mühendis kuşatma aracı %25/40/60 hızlı; soylu zafer ünü ve lord ilişki kazancı +%15/25/40. Hancı başka hanlardaki iki NPC'yi söyler. Yoldaşlar klan panelinde listelenir. Kod: `src/js/11a-yoldaslar-ve-han-sohbeti.js`.

**2. bölüm — lordları kendi tarafına çekme (1.49.0, yapıldı; kod: `src/js/12a-lord-ikna.js`):**
- **Şart:** kendi krallığını kurmuş olmalısın ve lordla ilişkin en az +50 olmalı. Lord kendi kralına küsse (krallığı savaşta kaybediyor ya da toprağı yok) şart +30'a iner. Yanında soylu yoldaş varsa ikna şansı artar.
- **Bedel:** altın + nüfuz. Topraksız lord yaklaşık 500 altın + 20 nüfuz; topraklı lord daha pahalı (yaklaşık 1500 altın + 50 nüfuz, toprağıyla gelirse).
- **Toprak, iki seçenek:** konuşmada oyuncu seçer.
  - *"Toprağını bırak, yalnız gel":* lord ordusuyla gelir, kalesi eski krallıkta kalır. Daha ucuz; eski krallık biraz kırılır.
  - *"Toprağınla gel":* lord kalesi ya da şehriyle krallığına geçer. Pahalı; eski krallık sana karşı öfkelenir (o krallığın lordlarıyla ilişki ciddi düşer, savaş çıkabilir).
- **Soylu yoldaşı bey atama:** krallık kurulunca yeni fethedilen yere bey atarken rastgele isim yerine soylu yoldaş seçilebilir. Yoldaşlıktan ayrılır, sadık bir lord olur (ilişki +60, ustalığına göre daha güçlü ordu).
- Lord krallık değiştirirse eski krallıkta yerine yeni biri geçer (havuz boşalmaz). Ölen lord zaten yeni orduyla geri döner; krallık değiştiren lord yeni krallığında döner.
- Kral, hikâyenin kötüsü Dük Palas ve seferdeki (yürüyen, kuşatan, akın eden, orduya katılmış) lord ikna edilemez.

**Eski tasarım notları:**


- Lordlar artık yoktan var olmayacak. Oyunda sabit bir **lord havuzu** ve bir **NPC havuzu** olacak.
- **NPC'ler** şehirlerde bulunacak ve birliğine alınabilecek. Her NPC'nin bir mesleği olacak:
  - **Asker:** savaşta yanında dövüşür, askerleri güçlendirir.
  - **Tüccar:** ticarette daha iyi fiyat sağlar, kervan yönetir.
  - **Doktor:** savaş sonrası daha az asker ölür, yaralılar çabuk iyileşir.
  - **Mühendis:** kuşatma araçlarını daha hızlı kurar, surları onarır.
  - **Soylu:** krallık kurulunca **lord olarak atanabilir.**
- **Lordlarla ilişki:** İlişkin arttıkça başka krallığın lordlarını kendi krallığına çekebileceksin.
- Lord ölürse ya da krallık değiştirirse havuzdaki yerine biri geçecek.

## Aşama 7 — Yaşayan şehirler (1.44)

- Gezintide pazar tezgâhları olacak; yürüyerek alışveriş yapılabilecek.
- Handa NPC'lerle konuşulabilecek.
- Gece meşaleler yanacak ve pencerelerde ışık olacak.

---

## Sürekli işler (her sürümde biraz)

- **Kuşatma:** Her aşamada kuşatmaya da bir iyileştirme girecek. Örnekler:
  - savunan okçuların gediğe ve kapıya geçmesi,
  - görünen kızgın yağ ve taş atışı,
  - haritada kuşatılan kalenin önünde ordugâh.
- **Telefon performansı** ve dokunmatik kontroller her sürümde ölçülecek.
- **Co-op:** Yeni özellikler iki kişiyle de denenecek.
- **Ses:** Şimdilik ertelendi; ileride gerçek ses kayıtlarıyla yapılacak.


## 🗂️ Kaynak dosyalara bölündü (1.36.11 sonrası)
- Oyun artık `src/` altında parçalı: `src/css/stil.css`, `src/sayfa/` (kafa, gövde, son), `src/js/01…23-*.js`.
- `node build.js` parçaları birleştirip `index.html` üretir (GitHub Pages bunu yayınlar). `node build.js --kontrol` ikisi uyumlu mu diye bakar.
- Kural: hep `src/` düzenlenir, sonra `node build.js`. `index.html`'e elle dokunulmaz. Sürüm artırma (`rel.js`) da src'yi günceller ve build'i çalıştırır.
- Bölme davranışı değiştirmez: üretilen index.html eski dosyayla bayt bayt aynı doğrulandı. Parçalar tek modül kapsamında birleştiği için dosyalar arası ortak değişkenler eskisi gibi çalışır.
