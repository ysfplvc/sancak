# Sancak — Isınma ve Güç Tasarrufu Planı

*Hazırlandığı sürüm: 1.43.0 · 17 Aralık 2026 · Durum: 🟡 1.45.0'da adım 1–5 yapıldı (kare sınırı, gölge, kalite ayarı, yüksek performans ayarı, boşta az çizme); gerçek telefonda denenmedi. Adım 6 (ısı algılama) ve ağaç/kaya azaltma yapılmadı.*

## Sorun

Samsung S24 Ultra'da FPS ve MS (gecikme) iyi; co-op ve arenada co-op akıcı. **Ama telefon aşırı ısınıyor.**

FPS'in iyi olması ısınmanın olmadığı anlamına gelmez: telefon her kareyi hızlı çiziyor, ama çip bunu hiç dinlenmeden, tam güçte yapıyor.

## Bulunan sebepler (kodda doğrulandı)

| # | Sebep | Nerede | Etkisi |
|---|---|---|---|
| 1 | **Kare sınırı yok.** Oyun ekran kaç kare gösteriyorsa o kadar çiziyor (S24 Ultra'da 120'ye kadar). | `23-menu-ipuclari-muzik-pwa.js` — `frame()` | Çok yüksek |
| 2 | **Gölge her karede çiziliyor** (yumuşak tür, PCFSoft). 14 nesne türü gölge atıyor. | `03-renderer-ve-malzemeler.js` | Yüksek |
| 3 | **Çözünürlük yüksek:** telefonda ekranın 1,5 katı. Bu, 1 katına göre ~2,25 kat daha fazla nokta. | `03-…` — `setPixelRatio` | Yüksek |
| 4 | **`high-performance`** istenmiş: telefona "ısıya bakma, tam güç ver" demek. | `03-…` | Orta |
| 5 | **Dünya büyük:** 85 yerleşke, ağaçlar, kayalar, askerler. 1.43'te tepelere ağaç ve kaya eklendi. | `05-3d-cevre-insasi.js` | Orta |
| 6 | **Ekran hep açık** (co-op'ta uyku engeli). | `21-coop-firebase.js` — `keepAwake` | Düşük |
| 7 | **Co-op ağ trafiği.** | `16-ag-senkron-ve-efektler.js` | Düşük |

## Yapılacaklar (adım adım)

### Adım 1 — Kare sınırı (en etkili, en basit)
- Oyun en çok **60 FPS** çizsin; 120 Hz ekranda gereksiz kareler atlansın.
- Ayarlara **"Güç tasarrufu"** seçeneği: 30 FPS / 60 FPS (varsayılan) / Sınırsız.
- Sekme arka plana geçince çizimi durdur.
- **Dosyalar:** `23-menu-ipuclari-muzik-pwa.js`, `22-…` (ayarın kaydı), `govde.html` (menü).
- **Beklenen:** 120 → 60 FPS ısıyı kabaca yarıya indirir; gözle fark edilmez.

### Adım 2 — Gölgeyi hafifletme
- Yumuşak gölge (PCFSoft) yerine sade gölge (PCF) — telefonda.
- Gölgeyi her karede değil, **iki karede bir** güncelle.
- Uzak nesnelerde gölgeyi kapat; küçük süslerde (kaya, çalı) gölge atma.
- **Dosyalar:** `03-renderer-ve-malzemeler.js`, `05-3d-cevre-insasi.js`.

### Adım 3 — Çözünürlük ayarı
- Telefonda 1,5 yerine **1,25** (kasarsa kendiliğinden düşen **otomatik kalite**: FPS birkaç saniye 45'in altında kalırsa çözünürlüğü bir kademe azalt).
- **Dosya:** `03-renderer-ve-malzemeler.js`.

### Adım 4 — Çizim ayarını yumuşatma
- `powerPreference: 'high-performance'` yerine `default` (telefon kendi karar versin).
- **Dosya:** `03-…`.

### Adım 5 — Boştayken az çizme
- Oyun duraklatılmışsa ya da menüdeyse çizimi neredeyse durdur.
- Dünya haritasında hiçbir şey hareket etmiyorsa kare hızını düşür.
- **Dosya:** `23-…`.

### Adım 6 — Isı algılama (isteğe bağlı)
- FPS uzun süre düşük kalırsa (ısınan telefon kendini yavaşlatır) kaliteyi otomatik azalt, oyuncuya "Güç tasarrufu açıldı" de.

## Nasıl denenecek

- Ölçüm yalnız **gerçek telefonda** yapılabilir. Bilgisayarda ısı ölçülemez.
- Her adımdan sonra S24 Ultra'da 10–15 dakika co-op ve dünya haritası oyna; telefonun sıcaklığına ve FPS göstergesine bak.
- Ayarlar kolay değiştirilebilir olacak: kötü olan adım geri alınabilsin.
- Her adımda mevcut testler (tek kişilik, kervan, işletme, co-op) çalıştırılır; hiçbir şeyin bozulmadığı doğrulanır.

## Önerilen sıra

1 → 2 → 3 ile başla (en çok ısıyı bunlar düşürür, görüntü pek değişmez). Sonuca bakıp 4–6'ya karar ver.

## Şimdilik yapılmayacaklar

- Ses işi (ertelendi).
- Haritadaki ağaç ve kaya sayısını azaltmak: yalnız adım 1–3 yetmezse.
