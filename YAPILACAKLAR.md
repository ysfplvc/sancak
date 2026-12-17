# Sancak — Yapılacaklar (adım adım)

*Hazırlandığı sürüm: 1.38.1. Kodu Gemini yazacak; Claude kontrol edip oyuna yerleştirecek ve deneyecek.*

Bu belgedeki sayılar (altın, süre, puan) **öneridir**. Bir adıma başlamadan değiştirmek istediğini söylemen yeter.

## Nasıl çalışacağız (her adımda aynı)

1. Sıradaki adımı seç. Bir seferde **tek adım**.
2. Gemini'de **yeni sohbet** aç. Önce aşağıdaki "Ortak giriş metni"ni yapıştır.
3. Adımda yazan **dosyaları** ekle. Dosyalar bilgisayarında `sancak\src\js\` klasöründe (GitHub'da da aynı yerde).
4. Adımın **"Gemini'ye istek"** metnini yapıştır.
5. Gemini'nin cevabının **tamamını** Claude'a ver ve "Adım X'in kodu" de.
6. Claude: kodu kontrol eder, `src`'ye yerleştirir, derler (`node build.js`), tarayıcıda dener.
7. Sen telefonda dener, "Yayınla" dersen yayınlanır. Sonra bu belgede adım ✅ olur.

Dosyalar her adımdan sonra değişir: Gemini'ye hep **güncel** dosyayı ver.

## Ortak giriş metni (her Gemini sohbetinin başına)

```text
Sancak adlı, mobil tarayıcıda çalışan bir ortaçağ strateji oyununa kod yazacaksın.
Teknoloji: Three.js 0.160, saf JavaScript, kütüphane ve paket yok. Arayüz ve oyun metinleri Türkçe.

Kod yapısı: src/js/ içindeki dosyalar ada göre sıralanıp TEK bir ES modülünde birleştirilir.
import/export yazma. Üst seviyede aynı adı iki kez tanımlama (const/let/function).
Üst seviyede hemen çalışan kod, daha sonraki dosyada tanımlı const/let kullanamaz.
HTML src/sayfa/govde.html, stil src/css/stil.css içindedir.

Temel kurallar:
- Oyun iki kişilik co-op destekler. Kurallar yalnız ev sahibinde (host) çalışır.
  Misafirin (client) isteği mesajla ev sahibine gider (örnek: sendDip -> handleDip,
  sendSettleAction -> handleSettlementAction). Ekranda görünen yeni durum snapshot ile
  misafire de gönderilmelidir (16-ag-senkron-ve-efektler.js).
- Yeni kalıcı veri kayda girmelidir: buildSave / applySave (22-ekran-akisi-kayit-ve-dongu.js).
  Eski kayıtlar açılmaya devam etmeli; eksik alanlara güvenli varsayılan ver.
- Telefon önceliklidir: düğmeler parmakla basılabilir olsun, her karede yeni nesne üretme,
  yeni 3D parçaları az çizim çağrısıyla yap.
- Yeni ses ekleme.

Cevap biçimi:
- Dosyanın tamamını yazma.
- Her değişiklik için: DOSYA ADI, "BUNU BUL" (dosyada aynen ve tek geçen satırlar),
  "BUNUNLA DEĞİŞTİR" (yeni kod).
- Büyük yeni bölümler için yeni dosya adı öner (örnek: 12a-diplomasi.js).
- Görmediğin bir fonksiyon ya da değişken gerekirse uydurma; hangi dosyayı istediğini söyle.
```

## Sıra ve büyüklük

| Adım | İş | Büyüklük |
|---|---|---|
| 1 | Bilinen küçük eksikler | Küçük |
| 2 | Yenilgi sonu | Küçük |
| 3 | Surdan taş atma | Orta |
| 4 | Haritada kuşatma ordugâhı | Küçük |
| 5 | Yerleşke ilişki puanı | Orta |
| 6 | Diplomasi (3 parça) | Büyük |
| 7 | Ekonomi (3 parça) | Büyük |
| 8 | NPC ve lord havuzu (2 parça) | Büyük |
| 9 | Yaşayan şehirler | Orta |
| — | Ses, telefonda hız ölçümü | Ayrı |

Sıra küçükten büyüğe. 6 ve 8, adım 5'teki alışkanlıkların (kayıt, co-op) üstüne kurulur.

---

## Adım 1 — Bilinen küçük eksikler

Her biri ayrı ayrı yapılabilir.

### 1A. Kapalı kapıda düğmeler ✅ (1.38.2)
- **Sorun:** Düşman yerleşkeye girilemiyor ama alışveriş, asker toplama ve görev dışarıdan çalışıyor.
- **Kural:** `canEnter` yanlışsa bu düğmeler görünmez ya da soluk olur; ev sahibi de isteği reddeder. Kuşatma, savunma ve yağma düğmeleri çalışmaya devam eder.
- **Dosyalar:** `19-yerleske-paneli-ve-birlik-yonetimi.js`, `09-konak.js`
- **Gemini'ye istek:** "canEnter(slot, s) false olan yerleşkede alışveriş, asker toplama ve görev işlemlerini hem updateSettlementPanel'de gizle hem handleSettlementAction'da reddet. Kuşatma, savunma, yağma etkilenmesin."
- **Sen dene:** Düşman köye yaklaş; asker toplama düğmesi olmamalı.

### 1B. Arenada altın kasma
- **Kural:** Aynı yerleşkenin arenasından altın ödülü **2 sefer gününde bir** alınır. Dövüş yine yapılabilir.
- **Dosyalar:** `11-gezinti-mekanlari.js`, `22-ekran-akisi-kayit-ve-dongu.js`
- **Gemini'ye istek:** "Arena altın ödülünü her yerleşke için worldState.day'e göre 2 günde bir ver; bekleme varken arena penceresinde 'Ödül N gün sonra' yaz. Kayda girsin, co-op'ta çalışsın."

### 1C. Ağır Arbalet elde yay gibi görünüyor
- **Kural:** Ağır Arbalet kuşanınca oyuncunun elinde arbalet modeli görünür (birlikteki ağır arbaletçinin modeli).
- **Dosyalar:** `06-asker-ve-at-modelleri.js`, `18-3d-render-ve-minimap.js`, `08-sefer-durumu-ganimet-lordlar.js` (plXb)
- **Gemini'ye istek:** "Oyuncu Ağır Arbalet kuşandığında asker modelinde yay yerine ağır arbaletçinin arbalet modelini göster. Kuşanma değişince model güncellensin."

---

## Adım 2 — Yenilgi sonu ✅ (1.38.3)

- **Amaç:** Başka bir krallık bütün haritayı alırsa oyun yenilgiyle biter.
- **Kural:** Bütün şehir ve kalelerin sahibi aynı yapay zekâ krallığıysa (köyler sayılmaz) yenilgi. Bir kez gösterilir, hikâye penceresiyle. Oyun sandbox: istenirse oynamaya devam edilir (toprak geri alınabilir) ya da ana menüye dönülür.
- **Dosyalar:** `12-karar-lord-divan-kral.js` (checkVictory), `17-gorev-olay-klan-ordu-ansiklopedi.js` (hikâye metinleri), `08-sefer-durumu-ganimet-lordlar.js` (setOwner)
- **Gemini'ye istek:** "checkVictory'ye yenilgi koşulunu ekle: village olmayan tüm yerleşkelerin owner'ı aynı k>0 ise bir kez 'lose' hikâyesi göster. Sahiplik her değiştiğinde (setOwner) kontrol edilsin. Metin Türkçe ve 3-4 cümle."
- **Claude dener:** Test modunda bütün yerleri bir krallığa verip pencerenin çıktığını.

---

## Adım 3 — Surdan taş atma ✅ (1.38.4)

- **Amaç:** Kuşatma savunmasına yeni silah.
- **Kural:** Ön surda 3 taş yığını. Savunan oyuncu yanında **Eylem** ile taş atar; taş merdiven dibine ya da koçbaşı iticilerine düşer, yere serer. Yığın başına 5 taş. Yapay zekâ savunucu da 8 sn'de bir atar.
- **Dosyalar:** `15-balista-ve-savas-motoru.js`, `10-savas-ve-kusatma-simulasyonu.js`, `16-ag-senkron-ve-efektler.js`
- Dosyalar büyük: Gemini'ye önce yalnız "kızgın yağ" kodunun geçtiği kısımları örnek olarak gösterebilirsin.
- **Gemini'ye istek:** "Kuşatma savaşına, kızgın yağ kazanının çalışma biçimini örnek alarak surdan atılan taş ekle. (Yukarıdaki kurallar.) Misafir de taşı görsün ve atabilsin."
- **Sen dene:** Kale savun, merdivendeki düşmana taş at.

---

## Adım 4 — Haritada kuşatma ordugâhı ✅ (1.38.5)

- **Kural:** Bir yerleşke kuşatılırken (lord ya da oyuncu) dünya haritasında önünde 3–4 çadır ve ateş görünür; kuşatma bitince kalkar.
- **Dosyalar:** `18-3d-render-ve-minimap.js`, `09b-siginak.js` (sığınak çadırları örnek alınır), `09-konak.js` (s.bs = kuşatan lord)
- **Gemini'ye istek:** "Kuşatılan yerleşkelerin (s.bs dolu ya da oyuncunun kuşatma hazırlığı/aç bırakması sürerken) önüne makeHideoutMesh'teki çadırlara benzer küçük bir ordugâh çiz. Görünüm anahtarıyla bir kez üretilsin, kuşatma bitince silinsin."

---

## Adım 5 — Yerleşke ilişki puanı ✅ (1.38.5)

- **Amaç:** Her yerleşkenin sana karşı kendi puanı olur; asker toplamayı etkiler.
- **Kural:**
  - Puan −100 ile +100 arası, başlangıç 0. İki oyuncu için ortak.
  - Gönüllü: puan < 0 ise verilmez; 0–29 havuzun yarısı; 30 ve üstü tamamı.
  - Artıran: yakındaki çeteyi temizlemek +8, muhtar görevi +12, 100 altın bağış +6.
  - Azaltan: yağma −50, yakınında kaybedilen savaş −10.
  - Panelde "İlişki: +12" yazar.
- **Dosyalar:** `19-…`, `09-konak.js`, `12-…`, `22-…`, `16-…`
- **Gemini'ye istek:** "Yukarıdaki kurallarla s.rel alanını ekle. Kayıtta st dizisine yeni eleman olarak ekle, eski kayıtta 0 olsun. Misafire senkronla. Panelde göster ve bağış düğmesi ekle."
- **Sen dene:** Bir köye bağış yap, gönüllü sayısının arttığını gör.

---

## Adım 6 — Diplomasi

Not: Diplomasi ancak **kendi krallığını kurunca** yapılabiliyor (şimdiki kural). Aynen kalıyor.

### 6A. Güven puanı ve kral kişiliği ✅ (1.38.7)
- Her krallığın sana **güveni** (0–100, başlangıç 50). Ateşkes bozmak −20, herkeste −5. Sözünde durmak her 30 günde +5.
- Kişilikler: **savaşçı** (daha sık savaş açar, barışı zor kabul eder), **tüccar** (hediyeyi sever, barışa yatkın), **temkinli** (güçlüye saldırmaz). Krallıklar ekranında görünür.
- **Dosyalar:** `09-konak.js` (stepDiplomacy), `12-…` (handleDip), `23-…` (renderDip), `22-…`, `16-…`
- **Gemini'ye istek:** "Yukarıdaki güven puanı ve 3 kral kişiliğini ekle. Kişilik stepDiplomacy kararlarını etkilesin. Kayıt ve co-op dahil. Mevcut TRAITS adını kullanma."

### 6B. Saldırmazlık paktı ✅ (1.38.8)
- Süre seçilir: **30, 60 ya da 90 gün** (fiyat 200 / 350 / 500 altın; güven en az 40).
- Pakt sürerken iki taraf savaş açamaz. Sen bozarsan güven −40 ve diğer krallıklarda −10.
- **Gemini'ye istek:** "6A'nın üstüne saldırmazlık paktı ekle: handleDip'e yeni eylem, renderDip'e düğmeler, stepDiplomacy pakta uysun, kalan gün gösterilsin."

### 6C. İttifak ✅ (1.38.9)
- Güven en az 70 ve pakt varsa teklif edilebilir.
- Sen kuşatırken ya da kuşatılırken **yakındaki** müttefik lordlar yardıma gelir. Güven, ilişki ve kişiliğe göre **gelmeyebilir**.
- **Ek dosyalar:** `08-…` (ordu fonksiyonları), `12-…` (summonVassals örnek)
- **Gemini'ye istek:** "İttifak ekle; müttefik lordların yardıma gelmesini summonVassals mantığına benzet."

---

## Adım 7 — Ekonomi

### 7A. Mallar ve fiyatlar ✅ (1.39.0)
- 3 mal: **tahıl, demir, kumaş**. Her şehrin kendi fiyatı; ucuz satan ve pahalı alan şehirler belli. Alınıp satıldıkça fiyat kayar, zamanla geri döner.
- Taşıma sınırı: birlik sayısı × 2.
- Gezintideki **Pazar**da ve yerleşke panelinde alım satım.
- **Dosyalar:** `04-…` (yerleşkeler), `11-…` (pazar), `19-…`, `22-…`, `16-…`
- **Gemini'ye istek:** "Yukarıdaki kurallarla 3 mallı ticaret ekle. Başlangıç fiyatları her yeni oyunda aynı olsun. Ev sahibi hesaplasın."

### 7B. Kendi kervanın ✅ (1.41.0)
- 800 altına kurulur (200 sermaye), iki şehir arasında gidip gelir, mal alıp satarak kâr getirir (%80 oyuncuya, %20 sermayeye). Haydutlar ve düşman lordlar soyabilir; yakınındaysan **savunursun**.
- **Dosyalar:** `09a-kervan.js` (tamamı), `12-…`, `22-…`
- **Gemini'ye istek:** "09a-kervan.js'i temel alıp oyuncuya ait kervan ekle. Bu kervan kayda girsin."

### 7C. İşletmeler ✅ (1.42.0)
- Değirmen (500), demirhane (900), dokuma atölyesi (900), han (700). Kendi ya da ilişkisi 30+ yerleşkede, yerleşke başına 1.
- **Ayda (30 sefer günü)** bir gelir; yerleşke yağmalanırsa gelir durur, düşman eline geçerse işletme kapanır.
- **Gemini'ye istek:** "İşletmeleri ekle. Geliri 09-konak.js'teki gün döngüsünde, fiefTick yanında öde."

---

## Adım 8 — NPC ve lord havuzu

### 8A. Handa NPC'ler
- Sabit **20 kişilik havuz**; şehir hanlarında dolaşırlar. Birliğine en çok 3 kişi alınır.
- Meslekler: **asker** (birlik daha güçlü), **tüccar** (%10 iyi fiyat), **doktor** (savaşta ölenlerin bir kısmı yaralı kurtulur), **mühendis** (kuşatma hazırlığı %30 hızlı), **soylu** (lord atanabilir).
- **Dosyalar:** `11-…` (han), `12-…`, `19-…`, `22-…`, `16-…`
- **Gemini'ye istek:** "Sabit isimli 20 NPC'lik havuz ve 5 meslek ekle; etkilerini ilgili hesaplara bağla (gerekli dosyaları benden iste)."

### 8B. Lord havuzu
- Lord ölür ya da taraf değiştirirse havuzdan yenisi gelir; isimler tekrar etmez.
- İlişkin 40+ olan yabancı lordu, kendi krallığın varsa, tarafına çekebilirsin (güce göre altın).
- **Dosyalar:** `08-…`, `09-konak.js`, `12-…`
- **Gemini'ye istek:** "Sabit lord havuzu ve lordu tarafına çekme ekle. Eski kayıtlar açılmalı."

---

## Adım 9 — Yaşayan şehirler

- Handa NPC ile **konuşma** (söylenti, küçük görev).
- **Gece** havasında pencerelerde ışık (yeni ışık kaynağı değil, parlayan malzeme; telefonu yormasın).
- **Dosyalar:** `11-…`, `05-3d-cevre-insasi.js`
- **Gemini'ye istek:** "Gece havasında ev pencerelerini paylaşılan tek bir parlayan malzemeyle aydınlat; gündüz sönük olsun."

---

## Gemini'lik olmayan işler

- **Ses:** Gerçek ses kayıtları bulunması gerekiyor; kayıtlar hazır olunca Claude bağlar.
- **Telefonda hız:** Sol üstteki FPS sayacına bak. Dünya haritasında, şehirde gezintide ve kuşatmada sayıyı yaz. 30'un altındaysa önce bu düzeltilir.
- **Harita çizimi:** Boş haritaya yerleşke yerlerini çizip verdiğinde Claude oyuna işler.
