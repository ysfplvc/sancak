// ---------- 2.3.0: YAN HİKÂYELER ----------
// İsteğe bağlı kısa hikâyeler. Köyde, şehirde ya da kalede biri derdini anlatır; oyuncu seçer, hikâye seçime göre sürer ve biter.
// PL(slot).yh = { a süren hikâye {i, s aşama, p yerler {A,B}, d aşamanın başladığı gün, h denenmiş seçenekler}, of teklif {i, p, d}, dn bitenler {i: son}, rd reddedilen {i: yeniden çıkacağı gün}, nx sıradaki teklif günü }
// Aşama: { w [ad, iş, tür, tohum], at 'A'|'B' yer ya da '*' (nerede olursan), t söz, q görev notu, o seçenekler }
//        { c [çete, güç katı, en az, en çok], at çevresinde, say, q, n } savaş   ·   { b gün, n, q, hb haber } bekleme
// Seçenek: { l yazı, n sonraki ('.x' hikâyenin sonu, '-' reddet), e etki, s karşılık, p şans, fs tutmayınca karşılık }
// Etki: g altın · u ün · m moral · x komutan deneyimi · f korku · er erzak · it eşya · t asker {tür: sayı} · r [yer, köyle ilişki] · k [yer, krallıkla ilişki]
const YH = {
  ogul: { n: 'Dönmeyen oğul', y: { A: 'v', B: 'c' }, st: {
    a: { at: 'A', w: ['Döne Nine', 'Yaşlı bir ana', 'civf', 9941], q: '{A} içinde yaşlı bir kadın gelen geçen askeri durdurup oğlunu soruyor.', t: '“Evladım, bir soluk dur. Oğlum Kerem iki güz önce asker yazıldı, {B} garnizonuna gitti. Ne mektubu geldi ne haberi. Orada eski bölüğünden birileri olurmuş. Benim yerime sorar mısın?”',
      o: [{ l: 'Sorarım, nine.', n: 'b', s: '“Allah yolunu açık etsin. Boynunda mavi boncuk vardır, ondan tanırsın.”' }, { l: 'Şimdi vaktim yok.', n: '-', s: '“Olsun evladım. Ben beklemeye alışığım.”' }] },
    b: { at: 'B', w: ['Topal Hasan', 'Eski asker', 'civ', 42], q: '{B} içinde Kerem\'in eski bölüğünden birini bul.', t: '“Kerem mi? Mavi boncuklu… Bunu benden duymadın: ölmedi, kaçtı. Geçen kış maaş kesilince beş on kişi dağa çıktılar, şimdi yol kesiyorlar. Yerlerini bilirim; ama kesem boş. Elli dinar yeter.”',
      o: [{ l: 'Al paranı, yerlerini söyle.', n: 'c', e: { g: -50 }, s: '“Eyvallah. Haritana çizdim. Kötü çocuk değildir; aç kaldı, o kadar.”' },
        { l: 'Bir ananın gözyaşından para mı istiyorsun?', n: 'c', p: 0.45, s: '“…Haklısın, utandırdın beni. Dur, yerlerini çizeyim. Para istemem.”', fs: '“Utanç karın doyurmuyor komutan. Elli dinar.”' }] },
    c: { at: 'B', c: ['Kaçak Askerler', 0.7, 100, 800], say: 'Dur! Biz haydut değiliz, ama aç da duramayız. Keseni bırak, git.', q: 'Kaçak askerlerin kampı haritada işaretli. Kerem onların arasında.', n: 'd' },
    d: { at: '*', w: ['Kerem', 'Kaçak asker', 'inf1', 43], q: 'Kerem elinde. Kararını ver.', t: '“Vurma, teslim oluyorum! …Anam mı? Seni anam mı yolladı? Ben o kapıya hangi yüzle dönerim? Kaçak askerin başını isterler.”',
      o: [{ l: 'Anana dön. Gerisini ben hallederim.', n: 'e', s: '“Bunu unutmam. Gece yürürüm, sabaha kapıdayım.”' },
        { l: 'Kılıç tutuyorsan benim sancağımda tut.', n: 'f', e: { t: { inf3: 2 } }, s: '“Bana adam yerine baktın. Bir arkadaşım daha var; ikimiz de ardındayız.”' },
        { l: 'Kaçağın yeri zindandır.', n: 'g', e: { g: 120, k: ['B', 4], m: -3 }, s: 'Kerem başını öne eğdi. {B} garnizonu onu teslim aldı ve ödülünü ödedi.' }] },
    e: { at: 'A', w: ['Döne Nine', 'Yaşlı bir ana', 'civf', 9941], q: '{A} içinde Döne Nine\'ye uğra.', t: '“Dün gece geldi! Kapıda durdu, içeri giremedi; elinden tutup ben çektim. Uyuyor şimdi. Sana verecek bir şeyim yok evladım, duamdan başka.”',
      o: [{ l: 'Duan yeter, nine.', n: '.don', e: { r: ['A', 25], u: 5, m: 5 }, s: 'Köylüler seni köyün çıkışına kadar geçirdi.' }] },
    f: { at: 'A', w: ['Döne Nine', 'Yaşlı bir ana', 'civf', 9941], q: '{A} içinde Döne Nine\'ye haber ver.', t: '“Demek senin sancağının altında… Yaşıyor ya, bana yeter. Şu heybeyi al, yolda yersiniz. Ona söyle, sırtını üşütmesin.”',
      o: [{ l: 'Söylerim. Gözüm üstünde olacak.', n: '.asker', e: { r: ['A', 14], er: 12, u: 3 }, s: 'Kerem heybeyi görünce uzun süre konuşmadı.' }] },
    g: { at: 'A', w: ['Döne Nine', 'Yaşlı bir ana', 'civf', 9941], q: '{A} içinde Döne Nine seni bekliyor.', t: '“Yüzün gülmüyor evladım. Buldun mu oğlumu? Ne olduysa söyle, ben dayanırım.”',
      o: [{ l: 'Kaçmıştı. Zindanda, ama sağ.', n: '.zindan', e: { r: ['A', -10], u: 2 }, s: '“Sağ mı?.. O zaman yola çıkayım. Zindan kapısında beklerim ben de.”' },
        { l: 'Savaşta düştü. Başı dikti.', n: '.yalan', e: { r: ['A', 8], m: -5 }, s: '“Başı dik öldü demek… Allah senden razı olsun.” Arkandaki askerler yere baktı; doğruyu biliyorlar.' }] } },
    E: { don: 'Döne Nine\'nin oğlu Kerem evine döndü.', asker: 'Kaçak asker Kerem senin sancağına girdi.', zindan: 'Kerem\'i zindana teslim ettin; anası doğruyu senden duydu.', yalan: 'Kerem\'i zindana verdin, anasına savaşta öldüğünü söyledin.' } },
  su: { n: 'İki köyün suyu', y: { A: 'v', B: 'v' }, st: {
    a: { at: 'A', w: ['Değirmenci Rüstem', '{A} halkından', 'civ', 44], q: '{A} halkı komşu köye öfkeli: dereleri kurumuş.', t: '“Dere bizim tarladan geçerdi. {B} halkı yukarıya bent çekti, toprağımız çatladı. Gençler kazma sapı biliyor; bu gidişle kan dökülecek. Sen yabancısın, sözün iki yana da geçer. Git, konuş onlarla.”',
      o: [{ l: 'Önce onları da dinleyeyim.', n: 'b', s: '“Dinle, ama çok dinleme. Bizim mısır beklemez.”' }, { l: 'Köy kavgasına karışmam.', n: '-', s: '“Karışmazsan biz karışırız. Sonra duymadım deme.”' }] },
    b: { at: 'B', w: ['Gelin Ana', '{B} halkının sözcüsü', 'civf', 45], q: '{B} halkıyla bendi konuş.', t: '“Bent mi? Yıkarsak bu yaz çocuklarımız susuz kalır. Onlar tarla suluyor, biz içecek su arıyoruz. Kuyucu Nazım yüz seksen dinara yeni kuyu açarım diyor; bizde o para ne gezer?”',
      o: [{ l: 'Kuyunun parası benden.', n: 'c', e: { g: -180 }, s: '“Sen… ciddi misin? Nazım! Kazmanı al! Kuyu açılsın, bendi kendi elimle yıkarım.”' },
        { l: 'Suyu gün gün paylaşın.', n: '.pay', p: 0.45, e: { r: ['A', 10], r2: ['B', 10], u: 5 }, s: '“Bir gün onlar, bir gün biz… Olur. Ama sözünden döneni sana şikâyet ederim.”', fs: '“Söz uçar, su akar. Geçen yıl da paylaştık, gece gelip kapağı açtılar. Başka yol bul.”' },
        { l: 'Bent yıkılacak. Su herkesindir.', n: '.yik', e: { r: ['A', 18], r2: ['B', -18], u: 2 }, s: '“Kılıcın var, dediğin olur. Ama çocuklara suyu sen taşıyacak mısın?”' },
        { l: 'Haklısınız. Bent kalsın.', n: '.kal', e: { r: ['A', -18], r2: ['B', 18], u: 2 }, s: '“Allah senden razı olsun. Rüstem\'e de sen söyle; bizi görünce taş atıyor.”' }] },
    c: { b: 4, at: 'B', q: 'Kuyucu Nazım {B} içinde kuyu kazıyor.', n: 'd', hb: '{B} içinde kuyu tamamlandı; seni çağırıyorlar.' },
    d: { at: 'B', w: ['Gelin Ana', '{B} halkının sözcüsü', 'civf', 45], q: '{B} içinde yeni kuyuyu gör.', t: '“Buz gibi su çıktı, buz gibi! Bendi bu sabah yıktık. Rüstem bir çuval un getirdi, yüzüme bakmadan kapıya bıraktı. Bizde buna barış derler.”',
      o: [{ l: 'Kuyunuz hiç kurumasın.', n: '.kuyu', e: { r: ['A', 20], r2: ['B', 20], u: 8, m: 4 }, s: 'Kuyunun taşına adını kazıdılar.' }] } },
    E: { pay: '{A} ile {B} suyu gün gün paylaşıyor.', yik: '{B} halkının bendini yıktırdın; {A} suyuna kavuştu.', kal: 'Bent yerinde kaldı; {A} halkı sana kırgın.', kuyu: '{B} içinde açtırdığın kuyu iki köyü barıştırdı.' } },
  kilic: { n: 'Ustanın kılıcı', y: { A: 'c' }, st: {
    a: { at: 'A', w: ['Demirci Varol', 'Kılıç ustası', 'civ', 46], q: '{A} demircisi çalınan bir kılıcın peşinde.', t: '“Şu boş çiviyi görüyor musun? Orada ustamın kılıcı asılıydı; kırk yıl kimseye satmadı. Çolak Sadri denen eşkıya gece girip almış, şimdi belinde geziyor. Getirirsen sana borçlu kalırım.”',
      o: [{ l: 'Kılıcı getiririm.', n: 'b', s: '“Kabzasında kırık bir ay vardır. Sahtesini verirse anlarım.”' }, { l: 'Başka işlerim var.', n: '-', s: '“Çivi yerinde durur. Fikrin değişirse gel.”' }] },
    b: { at: 'A', c: ['Çolak Sadri Çetesi', 0.85, 130, 950], say: 'Bu kılıç mı? Güzel kesiyor. Gel, sen de gör!', q: 'Çolak Sadri\'nin kampı haritada işaretli.', n: 'c' },
    c: { at: '*', w: ['Çolak Sadri', 'Yaralı eşkıya', 'inf2', 47], q: 'Çolak Sadri elinde.', t: '“Dur… Kılıç da sende, canım da. Ama dinle: demirci sana doğrusunu söylemedi. Ustası o kılıcı bana kumarda kaybetti. Ben çalmadım, kazandım. Varol bunu bilir, sor yüzüne.”',
      o: [{ l: 'Git. Bir daha gözüme görünme.', n: 'd', e: { m: 2 }, s: '“İnsafın varmış. Yolunu kesmem bir daha.”' }, { l: 'Yalana karnım tok. Götürün.', n: 'e', e: { g: 90, f: 1 }, s: 'Sadri\'yi şehir muhafızları aldı; başına konan ödül sana verildi.' }] },
    d: { at: 'A', w: ['Demirci Varol', 'Kılıç ustası', 'civ', 46], q: 'Kılıç yanında. {A} demircisine git.', t: '“Kılıç!.. Neden öyle bakıyorsun? Sadri konuştu, değil mi? Evet, ustam kumarda kaybetti. Utandım, çalındı dedim. Yalanımın bedeli olsun: istersen kılıç senindir.”',
      o: [{ l: 'Bu kılıcın yeri şu çividir.', n: '.duvar', e: { u: 7, k: ['A', 5], it: 'k2' }, s: '“Ustam seni görseydi kılıcı kumara değil sana verirdi. Şu kalkanı al; kendi elimle dövdüm.”' }, { l: 'Bedelini alıyorum.', n: '.sen', e: { it: 'w3' }, s: '“Hakkındır. Ona iyi bak; onu bileyen el benimkiydi.”' }] },
    e: { at: 'A', w: ['Demirci Varol', 'Kılıç ustası', 'civ', 46], q: 'Kılıç yanında. {A} demircisine git.', t: '“Getirdin! Kabzasında kırık ay… ta kendisi. Söz verdiğim gibi: iki yüz dinar, helal olsun.” Kılıcı alırken gözlerini kaçırdı.',
      o: [{ l: 'Al kılıcını.', n: '.para', e: { g: 200, u: 4, k: ['A', 3] }, s: '“Sağ ol komutan. Sadri… bir şey söyledi mi? Yok mu? İyi, iyi.”' }, { l: 'Bu kılıç bende kalacak.', n: '.gasp', e: { it: 'w3', u: -3, k: ['A', -6] }, s: '“Demek eşkıyadan aldın, eşkıya oldun. Çık dükkânımdan.”' }] } },
    E: { duvar: 'Ustanın kılıcını {A} demircisine geri verdin.', sen: 'Demirci Varol yalanının bedeli olarak kılıcı sana bıraktı.', para: 'Ustanın kılıcını ödül karşılığı teslim ettin.', gasp: 'Ustanın kılıcını kendine aldın; {A} bunu unutmadı.' } },
  kacak: { n: 'Kaçan iki kişi', y: { A: 's', B: 'v' }, st: {
    a: { at: 'A', w: ['Kethüda Orhan', '{A} kethüdası', 'civ', 48], q: '{A} kethüdası sessizce halledilecek bir iş için birini arıyor.', t: '“Bu konuşma aramızda kalsın. Kızım Nazlı üç gün önce gitti; yanında demirci çırağı Ufuk. Ben onu bir beye söz verdim, duyulursa iki hane düşman olur. {B} tarafında görülmüşler. Getir onları.”',
      o: [{ l: 'Bulurum.', n: 'b', s: '“Sessizce, komutan. Ödülün hazır olacak.”' }, { l: 'Bu bir aile işi, ben karışmam.', n: '-', s: '“Haklısın belki. Kapıyı arkandan kapat.”' }] },
    b: { at: 'B', w: ['Nazlı', 'Kethüdanın kızı', 'civf', 49], q: '{B} içinde Nazlı ile Ufuk\'u bul.', t: '“Babam yolladı, değil mi? Dönmem. O beyin iki karısı da mezarda; ikisi de ‘hastalıktan’. Ufuk\'un bir çekici var, bir de sözü. Bize elli dinar yol parası bile yeterdi. Bizi götüreceksen neye götürdüğünü bil.”',
      o: [{ l: 'Babanla ben konuşurum. Burada bekleyin.', n: 'e', s: '“Onu yumuşatabilen çıkmadı. Ama bekleriz.”' }, { l: 'Alın yol parasını. Sizi görmedim.', n: 'd', e: { g: -50, m: 3 }, s: 'Ufuk çekicini omzuna attı, Nazlı arkasına bakmadan yürüdü.' }, { l: 'Toplanın, dönüyoruz.', n: 'c', e: { m: -3 }, s: 'Nazlı tek kelime etmeden atına bindi.' }] },
    c: { at: 'A', w: ['Kethüda Orhan', '{A} kethüdası', 'civ', 48], q: 'Kaçakları {A} içine getir.', t: '“İkisini de getirdin. İki yüz dinar, söz verdiğim gibi. …Kızım yüzüme bakmıyor. Sana bir şey söyledi mi?”',
      o: [{ l: 'O beyin iki karısı nasıl öldü, sor.', n: '.sorgu', e: { g: 200, k: ['A', 3], u: 4 }, s: '“İki karısı mı?.. Bunu bana kimse söylemedi. Düğün beklesin; önce o beyi bir araştırayım.”' }, { l: 'Bir şey demedi. Paramı ver.', n: '.dondu', e: { g: 200, k: ['A', 6] }, s: 'Düğün hazırlığı o gün başladı. Ufuk\'u şehirden sürdüler.' }] },
    d: { at: 'A', w: ['Kethüda Orhan', '{A} kethüdası', 'civ', 48], q: '{A} içinde kethüdaya haber ver.', t: '“Yalnız dönmüşsün. Bulamadın mı? Gözlerin öyle demiyor, komutan.”',
      o: [{ l: 'İzleri kayboldu.', n: '.kacti', p: 0.6, e: { u: 2 }, s: '“Demek kayboldu… Belki de böylesi iyi oldu.”', fn: '.yakalandi', fe: { k: ['A', -8] }, fs: '“Yalan söylemeyi bilmiyorsun. Bunu not ettim.”' }, { l: 'Kızın mutlu. Fazlasını sorma.', n: '.kacti', e: { k: ['A', -4], u: 5, m: 3 }, s: 'Uzun süre sustu. “Mutlu, öyle mi?.. Çık git, komutan. Yüzümü görme.”' }] },
    e: { at: 'A', w: ['Kethüda Orhan', '{A} kethüdası', 'civ', 48], q: '{A} içinde kethüdayı ikna et.', t: '“Ne demek dönmez? Beye söz verdim ben! Bir çırağa kız mı verilir; çeyizi yok, düğünü yok. Yüz elli dinar düğün parasını kim verecek, çekiç mi?”',
      o: [{ l: 'Düğün benden olsun.', n: 'f', e: { g: -150 }, s: '“Sen… Peki. Peki! Ama sofra benim avluda kurulacak. Git, söyle, gelsinler.”' }, { l: 'Kızını üçüncü mezara mı gelin vereceksin?', n: 'f', p: 0.5, s: 'Sandalyeye çöktü. “Üçüncü mü?.. Git, söyle ona. Gelsin. İkisi de gelsin.”', fs: '“Haddini bil! …O laf nereden çıktı? Dedikoduya karnım tok.”' }] },
    f: { at: 'B', w: ['Nazlı', 'Kethüdanın kızı', 'civf', 49], q: '{B} içindeki gençlere müjdeyi ver.', t: '“Babam ‘gelsinler’ mi dedi? İkimiz için mi? Ufuk, duydun mu? Çekici bırak, duydun mu!”',
      o: [{ l: 'Düğüne geç kalmayın.', n: '.dugun', e: { r: ['B', 12], k: ['A', 8], u: 8, m: 6 }, s: 'O akşam {B} halkı davul çaldı; askerlerin de halaya durdu.' }] } },
    E: { sorgu: 'Nazlı\'yı babasına götürdün; düğün durduruldu.', dondu: 'Nazlı\'yı istemediği düğüne geri götürdün.', kacti: 'Nazlı ile Ufuk\'un kaçmasına göz yumdun.', yakalandi: 'Nazlı ile Ufuk\'u kolladığın anlaşıldı.', dugun: 'Nazlı ile Ufuk\'u babasıyla barıştırdın; düğünleri oldu.' } },
  ilac: { n: 'Hekimin ilacı', y: { A: 'v', B: 'c' }, st: {
    a: { at: 'A', w: ['Ebe Gülsüm', '{A} ebesi', 'civf', 50], q: '{A} içinde çocuklar hasta; ebe yardım arıyor.', t: '“Altı çocuk ateşler içinde yatıyor. {B} şehrinde Hekim Yakup\'un ilacı varmış. Ben başlarından ayrılamam. Atın var, sen git, ne olur.”',
      o: [{ l: 'Hemen yola çıkıyorum.', n: 'b', s: '“Allah atına kanat versin.”' }, { l: 'Yolum o yana düşmüyor.', n: '-', s: 'Ebe cevap vermedi; içeriden bir çocuk ağladı.' }] },
    b: { at: 'B', w: ['Hekim Yakup', 'Şehrin hekimi', 'civm', 51], q: '{B} içinde Hekim Yakup\'tan ilacı al.', t: '“İlaç var, ama az. Garnizon komutanı hepsini yüz yirmi dinara ayırttı; aynı parayı verirsen senindir. Ya da bana kara kantaron getir: aktarımı yolda soydular, otlar onlarda.”',
      o: [{ l: 'Parası burada.', n: 'd', e: { g: -120 }, s: '“Al. Günde üç kez, ılık suyla. Aç karna verme.”' }, { l: 'Otları ben geri alırım.', n: 'c', s: '“Kamplarını tarif edeyim. Çuvalın üstünde yeşil mühür vardır.”' }, { l: 'Çocuklar ölürken pazarlık mı ediyoruz?', n: 'd', p: 0.4, e: { u: 2 }, s: '“…Komutana ben bir şey uydururum. Al, git, çabuk ol.”', fs: '“Her gün biri bunu söylüyor, komutan. Hepsine bedava versem yarın kime ne vereceğim?”' }] },
    c: { at: 'B', c: ['Aktarı Soyanlar', 0.7, 100, 800], say: 'Ot mu istiyorsun? Çuvalı da canını da bırak, öyle git!', q: 'Aktarı soyanların kampı haritada işaretli.', n: 'c2' },
    c2: { at: 'B', w: ['Hekim Yakup', 'Şehrin hekimi', 'civm', 51], q: 'Otlar yanında. {B} şehrindeki hekime götür.', t: '“Yeşil mühür! Yarısını yemişler mi bunun? Neyse, yeter. İlacın hazır; bunu da askerlerin için al, yaraya iyi gelir.”',
      o: [{ l: 'Sağ ol, hekim.', n: 'd', e: { m: 4, x: 20 }, s: '“Oyalanma. Ateş gece yükselir.”' }] },
    d: { at: 'A', w: ['Ebe Gülsüm', '{A} ebesi', 'civf', 50], q: 'İlaç yanında. Çabuk {A} içine götür.', t: '“Geldin! Ver, hemen kaynatayım. Altı çocuğa ancak yeter…”',
      o: [{ l: 'Hepsini kullan.', n: '.iyi', e: { r: ['A', 28], u: 6, m: 4 }, s: 'Üç gün sonra haber geldi: altısı da ayakta, sokakta senin adını bağırarak kılıç oynuyorlarmış.' }, { l: 'Yarısı askerlerime lazım.', n: '.yarim', e: { r: ['A', -6], m: 6 }, s: '“Yarısı mı?.. Peki. Hangi üçüne vereceğimi de sen söyle o zaman.”' }] } },
    E: { iyi: '{A} çocukları getirdiğin ilaçla iyileşti.', yarim: 'İlacın yarısını {A} çocuklarına, yarısını askerlerine ayırdın.' } },
  para: { n: 'Kurşun dinar', y: { A: 'c', B: 'c' }, st: {
    a: { at: 'A', w: ['Sarraf Aleksi', 'Lonca sarrafı', 'civ', 52], q: '{A} çarşısında sahte para dolaşıyor.', t: '“Şu iki dinara bak. Biri darphaneden, öbürü kurşun. Çarşı bununla doldu; kervancılar {A} parasını almaz oldu. İz {B} şehrine gidiyor. Kim basıyor, öğren; lonca emeğini boş bırakmaz.”',
      o: [{ l: 'İzin peşine düşerim.', n: 'b', s: '“Kâtip Selman\'ı bul. Çok borcu vardı, birden kapandı.”' }, { l: 'Bu sizin derdiniz.', n: '-', s: '“Bugün bizim. Yarın maaş dağıtırken senin.”' }] },
    b: { at: 'B', w: ['Kâtip Selman', 'Borcu kapanmış bir kâtip', 'civ', 53], q: '{B} içinde Kâtip Selman\'ı konuştur.', t: '“Kurşun mu? Sesini alçalt! …Kalıbı ben kazdım. Borcum vardı, zorladılar. Körük, kazan, hepsi şehrin dışında bir kampta. Yerini gösteririm; yeter ki adım geçmesin.”',
      o: [{ l: 'Göster yerini.', n: 'c', s: '“Şu tepenin ardında. Beni unutursan ben de seni unuturum.”' }] },
    c: { at: 'B', c: ['Kalpazanlar', 0.9, 140, 1000], say: 'Selman öttü demek! Bunların tek kuruşu sağ çıkmasın!', q: 'Kalpazanların kampı haritada işaretli.', n: 'd' },
    d: { at: '*', w: ['Kalpazan kampı', 'Dağılan kamp', 'inf2', 54], q: 'Kalpazanların sandıkları ortada.', t: 'Körük hâlâ sıcak. Kalıplar tezgâhta, yanında ağzına kadar kurşun dinar dolu iki sandık. Askerlerin sana bakıyor: çarşıda kimse farkı hemen anlamaz.',
      o: [{ l: 'Kalıpları kırın, sandıkları gömün.', n: 'e', e: { u: 2 }, s: 'Kalıplar kırıldı. Askerlerden biri iç çekti, ama kimse ses etmedi.' }, { l: 'Sandıkları yükleyin.', n: 'f', e: { g: 380 }, s: 'Sandıklar arabaya kondu. Üstünü örttürdün.' }] },
    e: { at: 'A', w: ['Sarraf Aleksi', 'Lonca sarrafı', 'civ', 52], q: '{A} şehrindeki sarrafa haber ver.', t: '“Kalıplar kırıldı, öyle mi? Lonca sana iki yüz yirmi dinar ayırdı. Kalıbı kazanın adını da verirsen üstüne yüz daha koyarım.”',
      o: [{ l: 'Kampta kimse kalmamıştı.', n: '.temiz', e: { g: 220, u: 6, k: ['A', 5] }, s: '“Öyle olsun. Temiz iş, temiz para.”' }, { l: 'Kâtip Selman.', n: '.ele', e: { g: 320, k: ['A', 6], m: -4 }, s: 'Selman\'ı ertesi sabah aldılar. Giderken kalabalıkta seni aradı.' }] },
    f: { at: 'A', w: ['Sarraf Aleksi', 'Lonca sarrafı', 'civ', 52], q: '{A} şehrindeki sarraf seninle konuşmak istiyor.', t: '“Kampı dağıtmışsın, sağ ol. Yalnız dün çarşıda yeni kurşun dinarlar çıktı; harcayanlar senin askerlerinmiş. Üç yüz seksen dinar gerçek para bırakırsan bu defteri kapatırım.”',
      o: [{ l: 'Al, defteri kapat.', n: '.gomdu', e: { g: -380, k: ['A', 2] }, s: '“Akıllıca. Kimse duymadı, kimse görmedi.”' }, { l: 'İspatla.', n: '.sahte', p: 0.35, s: '“…İspatlayamam. Ama gözüm üstünde, komutan.”', fn: '.sahte', fe: { k: ['A', -12], u: -6 }, fs: '“İspat mı? İşte heybendeki kurşun toz. Bunu bütün lonca duyacak.”' }] } },
    E: { temiz: 'Kalpazanların kampını dağıttın, kalıpları kırdın.', ele: 'Kalpazanları dağıttın, Kâtip Selman\'ı ele verdin.', gomdu: 'Sahte paranın zararını {A} loncasına geri ödedin.', sahte: 'Kalpazanların sandıklarını kendine sakladın.' } }
};
const YH_IDS = Object.keys(YH), YH_ILK = 4, YH_ARA = 9, YH_TEKLIF = 25, YH_UNUT = 60, YH_RED = 40;
const yhOf = slot => PL(slot).yh || null;
const yhCur = slot => { const y = yhOf(slot), c = y && (y.a || (y.of ? { i: y.of.i, s: 'a', p: y.of.p, d: y.of.d, h: 0 } : null)); return c && YH[c.i] && YH[c.i].st[c.s] ? c : null; }; // süren hikâye ya da teklif
const yhSt = c => YH[c.i].st[c.s];
const yhFill = (t, p) => String(t || '').replace(/\{([AB])\}/g, (m, k) => { const s = setlOf(p[k]); return s ? yerAd(s) : m; });
const yhNerede = c => { const S = yhSt(c); return S.at === '*' ? null : setlOf(c.p[S.at]); };
const yhGiris = (slot, s) => canEnter(slot, s) && !hostileToPlayer(s.owner, slot) && !(s.raid > 0) && !s.bs;
function yhBurada(slot, s) { const p = worldState.parties[slot], e = worldState.activeEncounter; return !!s && (p.inS === s.id + 1 || Math.hypot(p.x - s.x, p.z - s.z) < 45 || gameState === 'battle' && !!e && e.kind === 'walk' && e.targetId === s.id); }
const yhGez = slot => { const e = worldState.activeEncounter; return gameState === 'battle' && !!e && e.kind === 'walk' && (e.slots || [0]).includes(slot); }; // şehir ve köy gezintisinde de konuşulur

// ---- Yer seçimi ve teklif (ev sahibinde, her gün) ----
const yhTur = (s, t) => t === 'v' ? s.type === 'village' : t === 'c' ? s.type === 'city' : s.type !== 'village';
function yhYerler(slot, i) {
  const p = worldState.parties[slot], Y = YH[i].y, uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ok = t => SETTLEMENTS.filter(s => yhTur(s, t) && s.id !== YO_ID && yhGiris(slot, s));
  const A = ok(Y.A).filter(s => uz(s, p) < 420).sort((a, b) => uz(a, p) - uz(b, p)).slice(0, 3), a = A[Math.floor(Math.random() * A.length)]; if (!a) return null;
  if (!Y.B) return { A: a.id };
  const B = ok(Y.B).filter(s => s !== a && uz(s, a) < 650).sort((q, w) => uz(q, a) - uz(w, a)).slice(0, 2), b = B[Math.floor(Math.random() * B.length)]; return b ? { A: a.id, B: b.id } : null;
}
function yhDay() {
  const d = day0(), q = worldState.quest; if (!q || stCalm() || !(q.skip || q.step >= 5)) return;
  for (const sl of activeSlots()) {
    const ps = PL(sl), y = ps.yh = ps.yh || { a: null, of: null, dn: {}, rd: {}, nx: d + YH_ILK };
    if (y.a) {
      const S = yhSt(y.a);
      if (S.b && d - y.a.d >= S.b) { const c = y.a; ev(['k', `📖 ${yhFill(S.hb, c.p)}`]); yhGec(sl, S.n); }
      else if (d - y.a.d > YH_UNUT) { ev(['k', `📖 ${YH[y.a.i].n}: çok geciktin, iş sensiz kapandı.`]); yhBirak(sl); }
    } else if (y.of) { if (d - y.of.d > YH_TEKLIF || !yhGiris(sl, setlOf(y.of.p.A))) { y.of = null; y.nx = d + 3; } }
    else if (d >= y.nx && ps.captive <= 0) {
      const L = YH_IDS.filter(i => !y.dn[i] && !(y.rd[i] > d)), i = L[Math.floor(Math.random() * L.length)], p = i && yhYerler(sl, i);
      if (!p) { y.nx = d + 3; continue; }
      y.of = { i, p, d }; ev(['k', `📖 ${names[sl]}: ${yhFill(YH[i].st.a.q, p)} (Görevler ekranında)`]);
    }
  }
}
const yhBirak = slot => { const y = yhOf(slot), i = (y.a || y.of || {}).i; if (!i) return; y.rd[i] = day0() + YH_RED; y.a = y.of = null; y.nx = day0() + YH_ARA; const b = tmpOf('yh', slot); if (b) tmpDrop(b); };

// ---- İlerleme ----
function yhGec(slot, n) { // sıradaki aşama ya da son
  const y = yhOf(slot), c = y.a; if (!c) return; lastRenderedSettleKey = '';
  if (n[0] === '.') {
    const k = n.slice(1), t = yhFill(YH[c.i].E[k], c.p); y.dn[c.i] = k; y.a = null; y.nx = day0() + YH_ARA;
    gunSay(slot, 'h'); gunYaz(slot, '📖', t); PL(slot).ql = (PL(slot).ql || []).concat([`${dateText(day0())} · Yan hikâye: ${YH[c.i].n}`]).slice(-25); return;
  }
  c.s = n; c.d = day0(); c.h = 0; if (yhSt(c).c) yhCete(slot, c);
}
function yhCete(slot, c) { const S = yhSt(c), s = setlOf(c.p[S.at]), [x, z] = gvSpot(s.x, s.z, 80, 140); return tmpBand('yh', slot, S.c[0], x, z, gvPow(slot, S.c[1], S.c[2], S.c[3]), { aiState: 'KAMP' }); }
function yhWin(slot) { const y = yhOf(slot), c = y && y.a; if (c && yhSt(c).c) yhGec(slot, yhSt(c).n); }
const yhCeteVar = slot => { const y = yhOf(slot); return !!(y && y.a && YH[y.a.i] && yhSt(y.a).c); };
function yhStep() { for (const sl of activeSlots()) if (yhCeteVar(sl) && !tmpOf('yh', sl)) yhCete(sl, yhOf(sl).a); } // eski kayıtta kaybolduysa
function yhEtki(slot, e, p) {
  const ps = PL(slot), P = worldState.parties[slot]; if (!e) return '';
  const out = [], im = (n, t) => { if (n) out.push(`${t} ${n > 0 ? '+' : '−'}${Math.abs(n)}`); };
  if (e.g) { ps.gold = Math.max(0, ps.gold + e.g); im(e.g, 'altın'); }
  if (e.u) { ps.renown = Math.max(0, (ps.renown || 0) + e.u); im(e.u, 'ün'); }
  if (e.m) { ps.morale = clamp(ps.morale + e.m, 10, 100); im(e.m, 'moral'); }
  if (e.x) gainCmdXp(slot, e.x);
  if (e.f) { ps.fear = (ps.fear || 0) + e.f; im(e.f, 'korku'); }
  if (e.er) { const n = addFood(slot, e.er); im(n || 0, 'erzak'); }
  if (e.it) { const had = invRoom(slot); giveItem(slot, e.it); out.push(had ? `${ITEMS[e.it].n} çantanda` : `çantan dolu: ${ITEMS[e.it].n} satıldı`); }
  if (e.t) for (const k in e.t) { const n = Math.min(e.t[k], Math.max(0, partyCap(slot) - partyCount(P))); if (n) { P.roster[k] = (P.roster[k] || 0) + n; out.push(`${n} ${TROOP_TYPES[k].name}`); } else out.push('birliğin dolu, geride kaldılar'); }
  for (const r of [e.r, e.r2]) if (r) { const s = setlOf(p[r[0]]); addSRel(s, r[1]); im(r[1], s.name); }
  if (e.k) { const s = setlOf(p[e.k[0]]); if (s.owner > 0) { addKRel(slot, s.owner, e.k[1]); im(e.k[1], KINGDOMS[s.owner].n); } }
  return out.length ? `\n(${out.join(', ')})` : '';
}
function yhTalk(slot, a, say) { // ev sahibinde: konuşma penceresinden
  const c = yhCur(slot), y = yhOf(slot); if (!c) return;
  if (a === 'birak') return yhBirak(slot);
  const S = yhSt(c), k = /^y[0-9]$/.test(a) ? +a[1] : -1, o = (S.o || [])[k]; if (!o || (c.h & (1 << k))) return;
  const s = yhNerede(c); if (s && (!yhBurada(slot, s) || !yhGiris(slot, s))) return say('Yerinde değilsin; önce oraya git.');
  if (o.e && o.e.g < 0 && PL(slot).gold < -o.e.g) return say('Kesende o kadar para yok.');
  if (o.n === '-') { yhBirak(slot); return say(yhFill(o.s, c.p)); }
  if (y.of) { y.a = { i: c.i, s: 'a', p: c.p, d: day0(), h: 0 }; y.of = null; }
  const A = y.a, ok = o.p === undefined || Math.random() < clamp(o.p + 0.06 * (PL(slot).tr.tak || 0), 0, 0.9), n = ok ? o.n : o.fn, e = ok ? o.e : o.fe, t = yhFill(ok ? o.s : o.fs, A.p) + yhEtki(slot, e, A.p);
  if (n) yhGec(slot, n); else A.h |= 1 << k; // tutmadı: başka bir yol denenir
  say(t); lastRenderedSettleKey = '';
}

// ---- Pencereler ----
const yhPort = ms => { const c = yhCur(ms), w = c && yhSt(c).w; return w ? { k: 'yh' + w[3], t: w[2], seed: w[3] } : { k: 'ulk', t: 'civ', seed: 23 }; };
function yhView(ms) { // renderTalk'tan (kd 'Y')
  const c = yhCur(ms), S = c && yhSt(c); if (!S || !S.w || S.at !== '*' && !yhBurada(ms, yhNerede(c))) return null;
  const g = PL(ms).gold;
  return { title: '📖 ' + S.w[0], role: yhFill(S.w[1], c.p), text: yhFill(S.t, c.p), son: S.at === '*',
    btn: S.o.map((o, i) => [`“${o.l}”`, 'y' + i, false, i ? 'btn' : 'btn primary', o.e && o.e.g < 0 && g < -o.e.g ? { no: 'Kesende o kadar para yok.' } : null]).filter((b, i) => !(c.h & (1 << i))) };
}
function yhPrompt() { // savaştan hemen sonra süren konuşma ('*') kendiliğinden açılır
  const c = yhCur(mySlot()), S = c && yhSt(c); if (!S || S.at !== '*' || talkUI || dvnUI || gameState !== 'world' || worldState.pending || encResult || document.querySelector('.screen:not(.hidden)')) return;
  openTalk('Y', 0);
}
function yhAc() { if (walkUI && typeof closeVenue === 'function') closeVenue(); openTalk('Y', 0); }
window.yhAc = yhAc;
// Yerleşkedeki satır (gvActs'ten): [yazı, iş, kapalı, not]
function yhActs(slot, s) { const c = yhCur(slot), S = c && yhSt(c); return S && S.w && yhNerede(c) === s && !(s.raid > 0) ? [[`📖 ${S.w[0]} ile konuş`, 'yh:', false, `Yan hikâye: ${YH[c.i].n}`]] : []; }
function yhRow(vid, sl, row) { // gezintide: şehirde han, köyde muhtarın yanı
  const e = worldState.activeEncounter || {}, s = setlOf(e.targetId), c = yhCur(sl), S = c && yhSt(c); if (vid !== 'tavern' && vid !== 'kmuhtar' || !S || !S.w || !s || yhNerede(c) !== s) return '';
  return row(`📖 ${S.w[0]}`, `${yhFill(S.w[1], c.p)}. Yan hikâye: ${YH[c.i].n}`, '<button class="btn xs primary" onclick="yhAc()">Konuş</button>');
}
function yhYer(ms) { const c = yhCur(ms); if (!c) return null; const b = tmpOf('yh', ms); return b && !b.dead ? b : yhNerede(c); }
function yhQuest(ms) { // Görevler ekranı
  const y = yhOf(ms), c = yhCur(ms); if (!c) return []; const S = yhSt(c), s = yhNerede(c), kap = s && !S.b && !yhGiris(ms, s);
  return [['yh' + c.i + c.s, `📖 ${y.a ? 'Yan hikâye' : 'Söylenti'}: ${YH[c.i].n}`, `${yhFill(S.q, c.p)}${S.b ? ` Yaklaşık ${Math.max(1, S.b - (day0() - c.d))} gün sürer.` : ''}${kap ? '<br><b style="color:var(--kir)">Şu an kapıları sana kapalı.</b>' : ''}${y.a ? '' : '<br>Zorunlu değil; istersen git, dinle.'}<br>${yhYer(ms) ? '<button class="btn xs primary" style="margin-top:6px" data-gvmap="yh">🗺️ Haritada göster</button> ' : ''}<button class="btn xs" style="margin-top:6px" data-yhx>${y.a ? 'Vazgeç' : 'İlgilenmiyorum'}</button>`]];
}
