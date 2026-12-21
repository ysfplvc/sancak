# Hikâye taslağı (Gemini)

Bu klasördeki hikâye henüz oyuna eklenmedi. Oyuna eklemeden önce aşağıdaki sorular yanıtlanacak.

## Dosyalar
- `gemini-hikaye.js`: hikâyenin metinleri:
  - 4 sayfalık giriş ("Yanan Gece")
  - Ozan Korkut'un 8 bölümlük öğreticisi
  - 19 adımlık ana hikâye ve konuşmaları
  - zafer ve yenilgi sonları
- `gemini-secimler-yamasi.js`: 4, 6, 7, 9, 12, 14 ve 18. adımlara gelen Onurlu / Sert / Kurnaz seçimleri.
- `gemini-entegrasyon-promptu.md`: Gemini'nin Claude'a yazdığı ekleme talimatı.

## Yanıt bekleyen sorular (Claude'un önerileriyle)
1. **Yoldaş kim?** Tek kişilik oyunda köyden birlikte kaçılan dost şu an bir karakter değil, metinde yalnızca "can dostun" diye geçiyor. İki kişilik oyunda bu dost zaten arkadaşın.
   - Öneri: Tek kişilik oyunda baştan yanına bedava bir yoldaş katılsın. Yoldaş sınırını (3) doldurmasın, 18. adımda bey olarak atanabilsin. İki kişilik oyunda bu satırları arkadaşının karakteri söylesin.
2. **Ozan Korkut öğreticisi:** Şu anki öğretici, ilk adımlar için 8 küçük hedef veriyor. Gemini'nin metinleri ise kuşatma, diplomasi ve krallık gibi oyunun sonlarına ait konuları da anlatıyor.
   - Öneri: Öğretici yine ilk adımları öğretsin, anlatıcısı Ozan Korkut olsun. Sonraki konular oyuncu o duruma ilk geldiğinde bir kez çıksın.
3. **Seçimlerin anlamı:** "korku", "kervan dostluğu" ve "avcı dostluğu" etkilerinin oyunda bir karşılığı yok.
   - Öneri: Bu etkiler oyunda zaten olan şeylere bağlansın:
     - Korku: eşkıyalar daha sık haraç teklif eder.
     - Kervan dostluğu: kervanlardan erzak daha ucuz olur.
     - Avcı dostluğu: ödül avcıları yardım eder.
     - Komutan sayfasında hangi yolu seçtiğin görünsün.
4. **Dük Palas:** Oyuncu Arion'a paralı asker olursa Palas'la savaşamaz.
   - Öneri: 12. adımdan sonra Palas, Arion ile savaşta olmasan da sana düşman sayılsın.
5. **Eski kayıtlar:** Eski hikâyenin ortasındaki oyuncu, yeni hikâyede en yakın adıma geçirilsin.

Notlar:
- Ödül avcılarıyla konuşma özelliği eklenecek. Bulunamazlarsa takılıp kalmamak için handa da bir ipucu çıkacak.
- Hikâye, her zamanki gibi `src/` klasöründe yazılacak.
