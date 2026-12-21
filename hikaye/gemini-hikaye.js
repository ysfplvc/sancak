// ============================================================
// SANCAK — Hikâye, Öğretici ve Çok Turlu NPC Diyalog Verisi
// Yer tutucular: {hanedan} -> dynName(), {unvan} -> plTitle(slot)
// ============================================================

export function storyFmt(text, ctx = {}) {
  const hanedan = ctx.hanedan ?? (typeof dynName === "function" ? dynName() : "Sancak");
  const unvan = ctx.unvan ?? (typeof plTitle === "function" ? plTitle(ctx.slot ?? 0) : "Bey");
  return String(text || "")
    .replaceAll("{hanedan}", hanedan)
    .replaceAll("{unvan}", unvan);
}

// 4 Sayfalık Giriş: "Yanan Gece"
export const STORY_INTRO = [
  {
    id: "intro_1",
    title: "Kıvılcım",
    text:
      "Yıl 1250. Diyar beş taht arasında bölünmüş durumda: doğuda Kayra, güneyde Safarid, batıda Arion, kuzeydoğuda Severia, kuzeybatıda Valen.\n" +
      "Sen ne bir beyin çocuğuydun ne de bir kalenin varisi. Kayra bozkırındaki Yeşilova köyünde, toprağın kokusuyla ve babandan kalma eski bir kılıcın hikâyeleriyle büyüdün.\n" +
      "O gece rüzgâr duman kokusuyla döndü. Kapılar tekmelendi, samanlıklar tutuştu. Karanlığın içinden kara sancaklı, yüzleri örtülü atlılar çıktı: Kara Sancak Kaçakları. Ne vergi sordular ne de merhamet gösterdiler."
  },
  {
    id: "intro_2",
    title: "Çığlık ve Kaçış",
    text:
      "Evin çatısı çatırdarken eline geçen tek şey babandan kalan eski kılıç oldu. Avluda kimsesiz kalan dostunla göz göze geldin; etraf alev duvarına dönmüştü.\n" +
      "\"Anne! Baba!\" diye seslendin; cevap yerine düşen bir kirişin gümbürtüsü geldi. Dostun kolundan çekti, çöken çitin arasından arka tarlalara attınız kendinizi. Atlıların bağırtıları, ağlayan çocukların sesleri ve geceyi yaran alevler arkanızda kaldı."
  },
  {
    id: "intro_3",
    title: "Geride Kalanlar",
    text:
      "Tepenin sırtına vardığınızda soluk soluğaydınız. İkiniz de henüz gençtiniz; bir gecede evinizi, yurdunuzu ve ailenizi kaybetmiştiniz. Aşağıda büyüdüğünüz bütün evler birer birer karanlığa gömülürken elinizde ne bir at ne de dönecek bir kapı kalmıştı.\n" +
      "İkiniz de yanan köye son kez baktınız. O an aranızda konuşulmayan bir yemin kuruldu: bu ateşi yakanların kim olduğunu bulacak ve hesabı kapatmadan durmayacaktınız."
  },
  {
    id: "intro_4",
    title: "Şafak Yolu",
    text:
      "Sabahın soluk ışığı bozkıra düştüğünde Yeşilova'dan geriye yalnız gri bir duman sütunu kalmıştı. Ayaklarınızda tozla Yeşilova ile Kayıbalık arasındaki toprak yoldasınız.\n" +
      "Ne gidecek bir yuvanız var ne de sırtınızı yaslayacak bir ocağınız. Sadece iki genç, bir eski kılıç ve birbirinize kalan sadakatiniz..."
  }
];

// Yaşlı Ozan (Ozan Korkut) — 8 Bölümlük Öğretici Hikâye
export const BARD_TUTORIAL = [
  {
    id: 1,
    speaker: "Ozan Korkut",
    topic: "Ekonomi ve Harita",
    title: "İlk Altın, İlk Ekmek",
    text: "Delikanlı, kılıç karın doyurmaz. Yola çıkmadan önce kesene ve heybenin dibine bak. Şehirler tahılı, demiri, kumaşı başka fiyata alır satar; bir köyün ucuz sattığı, ötekinin altın ettiği olur. Haritayı iyi oku: taş köprüler kısa yoldur, sığ geçitler atı yavaşlatır, kış gelince yollar ağırlaşır."
  },
  {
    id: 2,
    speaker: "Ozan Korkut",
    topic: "Ordu, Moral ve Maaş",
    title: "On İki Kişinin Sesi",
    text: "Sana uyan adamlar sadece sayı değildir. Her gün ekmek isterler, gün sonunda gümüş beklerler. Ücretini ödeyemediğin kılıç bir sabah sessizce çadırdan kaybolur. Birlikte kazanan adamın omuzları dikleşir; ama aç ve korkmuş er, ilk ok yağmurunda arkasına bakar."
  },
  {
    id: 3,
    speaker: "Ozan Korkut",
    topic: "Meydan Savaşı ve Arazi",
    title: "Taş, Ağaç ve Yokuş",
    text: "Büyük komutanlar savaşı kılıç sallamadan önce kazanır. Askerini düz ovaya gelişigüzel salma. Tepeyi tutanın oku uzağa gider, kılıcı ağır iner. Kalkan duvarını öne kur, atlıyı kanada çek, okçuyu dere kenarına sakla. Unutma: düşman beyi düşerse, ardındakilerin cesareti de düşer."
  },
  {
    id: 4,
    speaker: "Ozan Korkut",
    topic: "Silah Ustalığı ve Demirci",
    title: "Tahta, Demir ve Kül",
    text: "Paslı bir kılıç ilk savaşa yeter, ikincisine yetmez. Şehre girdiğinde demircinin örsüne uğra; iyi dövülmüş çelik, zayıf kolu bile taşır. Hangi silahı çok sallarsan elin ona alışır: kalkanla yakın durmak başka, at üstünde kargı sürmek başka, tepeden ok bırakmak başkadır."
  },
  {
    id: 5,
    speaker: "Ozan Korkut",
    topic: "Kuşatma ve Savunma",
    title: "Kuşatmanın Sabrı",
    text: "Taş duvarlar öfkeyle yıkılmaz. Sabır ister: merdiven çabuk kurulur ama kanlıdır, koçbaşı kapıyı döver, kule askeri sura taşır, mancınık taşı konuşturur. İstersen kapıyı hiç çalmadan açlıkla teslim alırsın. Ama gün gelir o surun üstünde sen durursun; kızgın yağ ve kule arbaleti o gün dostun olur."
  },
  {
    id: 6,
    speaker: "Ozan Korkut",
    topic: "Şehir Gezintisi, Han ve Yoldaşlar",
    title: "Hanın Söylentileri",
    text: "Meydanda kılıç konuşur, handa ise haber. Hancıların kulağı bütün diyarı duyar; hangi köyün yağmalandığını, hangi kervanın yola çıktığını önce onlar bilir. Köşedeki masalara iyi bak: bazen bir hekim, bazen bir tüccar, bazen de eski bir akıncı seninle aynı ateşi paylaşmayı bekler."
  },
  {
    id: 7,
    speaker: "Ozan Korkut",
    topic: "Diplomasi, İlişki ve Casusluk",
    title: "Mühür ve Gölge",
    text: "Her savaşta kan dökülmez. Onurlu lord sözünü tutar, hırslı lord toprak ister, açgözlü lord gümüşün sesini dinler. Düşmanın kalesine bazen bir ordudan önce tek bir casus girer; içerideki öfke, dışarıdaki mancınıktan daha çok duvar yıkar."
  },
  {
    id: 8,
    speaker: "Ozan Korkut",
    topic: "Krallık, Vasallar ve Sorumluluk",
    title: "Küller ve Taç",
    text: "Bir gün kendi sancağını dikeceksin. O gün işin daha zor olacak: tek başına savaşmak kolaydır, ama başkalarını yönetmek ağır yüktür. Kalelerine güvendiğin beyleri, hatunları koy; yasalarını halkı ezmeyecek kadar sert, düşmanı korkutacak kadar adil tut. Taç başa konur ama yükü omuza biner."
  }
];

// 19 Adımlık Ana Hikâye Zinciri ve Çok Turlu NPC Diyalogları
export const STORY_STEPS = [
  {
    step: 1,
    key: "yarali_iz",
    type: "dialog",
    location: "Köy–Şehir Yolu",
    title: "Yaralı İz",
    npc: "Yoldaş",
    objective: "Kayıbalık şehrine gir ve handa yaralı köylülerle konuş.",
    dialog: [
      { who: "npc", name: "Yoldaş", text: "Dur... İlerideki yolu görüyor musun? Bizim köyden birkaç kişi... Yaralılar, Kayıbalık'a doğru sürükleniyorlar." },
      { who: "player", text: "Onlar sağ kurtulanlar olabilir. Ne dersin, peşlerinden gidip yardım mı edelim?" },
      { who: "npc", name: "Yoldaş", text: "Aynen öyle. Biz burada beklersek ne başımıza geleni öğreniriz ne de yiyecek bulabiliriz. Şehirde han var; yaralılar kesin oraya sığınır." },
      { who: "player", text: "O gece kimler vardı, köyü gerçekten kim bastı... Belki görmüşlerdir." },
      { who: "npc", name: "Yoldaş", text: "Konuşacaklarsa handa, sıcak ateşin başında konuşurlar. Acele et, atlılar henüz uzaklaşmadan şehre varalım." }
    ],
    questOffer: "Kayıbalık şehrine gir ve handa yaralı köylülerle konuş.",
    acceptText: "Tamam. Kayıbalık'a gidiyoruz.",
    onAccept: null,
    next: 2
  },
  {
    step: 2,
    key: "handaki_yaralilar",
    type: "dialog",
    location: "Kayıbalık Hanı",
    title: "Ateşten Kurtulanlar",
    npc: "Yaralı Köylü",
    objective: "Yaralıları birliğe al ve çevre köylere kaçan Yeşilovalı gönüllüleri toplayarak 10 kişilik birlik kur.",
    dialog: [
      { who: "player", text: "Şükürler olsun... Siz bizim köydensiniz! Gece ne oldu, kim bastı Yeşilova'yı?" },
      { who: "npc", name: "Yaralı Köylü", text: "Ah... Seni sağ görmek ne güzel... Uykuda yakalandık. Gece yarısı etrafı sardılar, tek bir evi bile bırakmadılar. Ne tahılı aldılar ne hayvanları... Sadece yaktılar." },
      { who: "player", text: "Yağma değildi yani... Nasıllardı? Yüzlerini, sancaklarını, konuştukları dili hatırlıyor musun?" },
      { who: "npc", name: "Yaralı Köylü", text: "Siyah bezli bir sancakları vardı, yüzleri sarılıydı. Ama yakınımdan geçen birinin sesi hiç bozkır şivesine benzemiyordu... Çizmeleri kalın, ağır demir tokalıydı. Bir de aralarında biri vardı, sürekli 'İz bırakmayın, kuzeye dönmeden iş bitsin' diye bağırıyordu." },
      { who: "player", text: "Başka kurtulan oldu mu? Bizimkilerden sağ kalanları gören var mı?" },
      { who: "npc", name: "Yaralı Köylü", text: "Gördük... Gençlerden ve eli kılıç tutanlardan birkaçı dere boyundan kaçıp çevredeki köylere sığındı. Bizim artık dönecek köyümüz yok. Bizi yanına alırsan kılıç tutmaya gücümüz var; birlikte çevre köyleri gezip bizimkileri toplayalım." }
    ],
    questOffer: "Yaralıları birliğe al ve çevre köylerden gönüllü toplayıp 10 kişiye ulaş.",
    acceptText: "Kabul. Tek bir Yeşilovalıyı bile yolda bırakmayacağız. Çevre köyleri dolaşıp toplanıyoruz.",
    onAccept: "addWoundedVillagers",
    next: 3
  },
  {
    step: 3,
    key: "on_kilic",
    type: "dialog",
    location: "Çevre Kayra Köyleri",
    title: "On Kılıç",
    npc: "Yeşilovalı Gönüllü",
    objective: "Birlikte 10 kişiye ulaşınca Kayıbalık Hanı'na dön ve Hancı ile konuş.",
    dialog: [
      { who: "player", text: "Korkma, Yeşilova'dan geliyoruz. Seni de sağ kalanların arasında gördük." },
      { who: "npc", name: "Yeşilovalı Gönüllü", text: "Gerçekten mi? Bütün köy bitti sanıyordum... Burada birkaç gün kalıp saklanmaya çalıştım ama içim içimi yiyor." },
      { who: "player", text: "Biz de aynı ateşin içinden çıktık. Artık kaçmıyoruz; bu işi kimin yaptığını bulmak için bir araya geliyoruz. Bize katılır mısın?" },
      { who: "npc", name: "Yeşilovalı Gönüllü", text: "Eğer sen öne düşersen, elimde orak da olsa kılıç da olsa gelirim. Peki nereye gideceğiz?" },
      { who: "player", text: "On kişi olunca Kayıbalık Hanı'na dönüyoruz. Hancının duydukları olabilir. Eşyanı topla, yola çıkıyoruz." }
    ],
    questOffer: "10 kişilik birliği tamamla ve Kayıbalık Hanı'na dön.",
    acceptText: "Yola çıkıyoruz.",
    trigger: { type: "partySize", min: 10 },
    onAccept: null,
    next: 4
  },
  {
    step: 4,
    key: "hanci_soylenti",
    type: "dialog",
    location: "Kayıbalık Hanı",
    title: "Karanlık Söylentiler",
    npc: "Hancı",
    objective: "Kayıbalık yakınındaki eşkıya çetesini yen ve Kara Sancak'a dair kanıt ara.",
    dialog: [
      { who: "player", text: "Usta, masandaki gürültüye bakma, bir derdimiz var. Yeşilova'yı yakan kara sancaklıları duydun mu? Geçen gün buraya uğrayan yabancı oldu mu?" },
      { who: "npc", name: "Hancı", text: "(Etrafı süzer, sesini alçaltır) İki gündür bütün şehir aynı dumanı konuşuyor... Ama seninki gibi on kişi birden sorunca susmak zor. Evet, o geceden iki gün önce burada iki yabancı atlı içti. Boz kürk giymişlerdi ama bozkır adamına hiç benzemiyorlardı." },
      { who: "player", text: "Nasıl anladın? Ne konuştular, nereye gittiler, hiç dikkat ettin mi?" },
      { who: "npc", name: "Hancı", text: "Paralarını verirken gördüm; keselerinde Kayra sikkesi yoktu, eski batı damgalı gümüş çıkardılar. Ayakkabılarındaki ağır demir tokaları da bir garson fark etti. Giderken biri, 'Kapının dışındaki adamlar işi ağırdan alıyor, demir sandıkları geç teslim ettiler' dedi." },
      { who: "player", text: "Bu 'kapının dışındaki adamlar' kim? Şu yolları kesen eşkıya çetesi mi?" },
      { who: "npc", name: "Hancı", text: "Büyük ihtimalle. Bir haftadır şehrin dışındaki yolu tutuyor, kervanlara korku salıyorlar. O çeteyi dağıtabilirsen hem şehir rahat nefes alır hem de üstlerinden bir iz çıkar. Unutma, köylü öfkesiyle olmaz; kılıçlarınızı hazır tutun." }
    ],
    questOffer: "Kayıbalık yakınındaki eşkıya çetesini yen ve kanıt bul.",
    acceptText: "Anlaştık usta. O çeteyi dağıtıp elimize geçeni sana göstereceğim.",
    trigger: { type: "banditWin", count: 1 },
    onAccept: null,
    next: 5
  },
  {
    step: 5,
    key: "ilk_kan",
    type: "window",
    location: "Savaş Meydanı",
    title: "İlk Kan — Bozkırda Eşkıya",
    objective: "Kayıbalık Demircisi'ne gidip bulunan demir tokayı göster.",
    windowText: "Düşen çete adamlarının birinin kuşağından siyah boyalı bir bez parçası ve yarı yanmış bir yük kâğıdı çıkıyor. Kâğıdın kenarında tek bir kelime okunabiliyor: 'Batı demiri.' Bu adamlar yalnızca yol kesen serseriler değil; birileri onlara düzenli mal taşıyor.",
    next: 6
  },
  {
    step: 6,
    key: "demircinin_suphesi",
    type: "dialog",
    location: "Kayıbalık Demircisi",
    title: "Yabancı Çelik",
    npc: "Demirci",
    objective: "Batı yolundaki bir ticaret kervanıyla buluş ve eşkıya tehdidini konuş.",
    dialog: [
      { who: "player", text: "Usta, şu eşkıyadan çıkan demir tokaya ve kâğıttaki 'batı demiri' notuna bir bakar mısın? Bu bizim oralarda mı dövülmüş?" },
      { who: "npc", name: "Demirci", text: "(Tokayı örse bırakır, ışığa tutup çınlatır) Hayır. Bu çeliğin su verilişi farklı, kenarı ağır dövülmüş. Kayra ocağından çıkmaz; Safarid'in ince işçiliği de değil." },
      { who: "player", text: "Peki kimin işi bu? Kim getirir böyle demiri buraya?" },
      { who: "npc", name: "Demirci", text: "Arion tarafının işi bu. Kervanların taşıdığı ağır kalkan ve çizme tokalarında aynı kalıbı gördüm. Ama hangi kaleye ya da hangi lorda ait olduğunu bir demirci bilemez. Bu sırrı ancak batıdan gelen kervan başları bilir." },
      { who: "player", text: "Demek bir kervancı konuşturmamız gerek. Bana yardım edebileceğin başka bir şey var mı?" },
      { who: "npc", name: "Demirci", text: "Yakındaki yoldan Arion sınırına işleyen bir ticaret kervanı geçecek. Ama yollardaki eşkıyalar yüzünden duraklayıp duruyorlar. Önce güvenlerini kazan, yoldaki tehdidi temizleyip kervanbaşıyla konuş; bildiğini o zaman anlatır." }
    ],
    questOffer: "Batı yolundaki bir ticaret kervanıyla buluş ve kervanbaşını konuştur.",
    acceptText: "Tamam usta, toka bende kalıyor. Kervan yoluna çıkıyorum.",
    trigger: { type: "talkCaravan" },
    onAccept: null,
    next: 7
  },
  {
    step: 7,
    key: "kervan_yolu",
    type: "dialog",
    location: "Ticaret Kervanı",
    title: "Sessiz Tanık",
    npc: "Kervanbaşı",
    objective: "Kastron ile Sideron kaleleri arasındaki gizli Kara Sancak kampını bas.",
    dialog: [
      { who: "player", text: "Selam kervanbaşı. Yolumuz kısa değil ama sana bir şey sormam gerek. Arion damgalı demir taşıyan kara sancaklı adamlarla hiç karşılaştın mı?" },
      { who: "npc", name: "Kervanbaşı", text: "(Atının yularını kasar, arkadaki arabaları kontrol eder) Yolda her soruya cevap verilmez, genç. Adını yeni duymaya başladım ama kara sancak adı bile bizim tayfanın uykusunu kaçırır." },
      { who: "player", text: "Ne gördün? Bizim köyümüzü yaktılar, ailelerimizi aldılar. Para istemiyoruz, sadece nereye gittiklerini söyle." },
      { who: "npc", name: "Kervanbaşı", text: "(Derin nefes alır) İki hafta önce iki arabamızı çevirdiler. Kumaşa, tahıla el sürmediler. Yalnızca Arion sınırından alınan mühürlü bir tahta sandığı indirip kuzeye doğru uzaklaştılar." },
      { who: "player", text: "Sandığı nereye götürdüler? Yönü, bir kale ya da orman adı hatırlıyor musun?" },
      { who: "npc", name: "Kervanbaşı", text: "Kastron ile Sideron kaleleri arasındaki sık ormana girdiklerini gözlerimle gördüm. Orada gizli bir kamp kurmuşlar. Eğer o yuvalarını dağıtmazsan bizim arabalar bir daha o geçitten sağ geçmez." }
    ],
    questOffer: "Kastron ile Sideron arasındaki Kara Sancak kampını bas ve sandıktaki belgeyi al.",
    acceptText: "Yolun açık olsun kervanbaşı. O kampı dağıtacağız.",
    trigger: { type: "banditCamp", between: ["Kastron", "Sideron"] },
    onAccept: null,
    next: 8
  },
  {
    step: 8,
    key: "kara_sancak_kampi",
    type: "window",
    location: "Kara Sancak Kampı",
    title: "İlk Mühür",
    objective: "Ödül avcılarıyla (Ak Kurtlar, Ak Şahinler veya Ak Yeminliler) görüşüp mektuptaki armayı sor.",
    windowText: "Kamp dağılıp çadırlar boşaldığında çete reisinin sandığından kırık balmumu mühürlü bir mektup çıkıyor. İmza yerinde isim yok; yalnızca yarım aslan ve kırık mızrak arması basılı. Satırlar kısa ve buz gibi:\n'Yeşilova yandı, Kayra huzursuzlandı. Bir sonraki hamle sınır beylerinde.'\nBu bir eşkıya işi değil, bir hanedanın gizli oyunu. Ama bu armayı kimin kullandığını bilen biri gerek.",
    next: 9
  },
  {
    step: 9,
    key: "beyaz_avcilar",
    type: "dialog",
    location: "Ödül Avcıları Birliği",
    title: "Armanın Sırrı",
    npc: "Avcı Başı",
    objective: "Beş krallıktan birine paralı asker olarak yazıl ve işverenin için 3 savaş kazan.",
    dialog: [
      { who: "player", text: "Durun avcı başı, kılıca davranmayın. Şu mektuptaki yarım aslan ve kırık mızrak armasını tanıyor musunuz?" },
      { who: "npc", name: "Avcı Başı", text: "(Mühre uzun uzun bakar, yüzü sertleşir) Bu mühür nereden eline geçti? Biz yıllardır kara sancaklıların peşindeyiz ama bu kadar yükseğe çıkan bir izi hiç görmedik." },
      { who: "player", text: "Kastron ile Sideron arasındaki kamptan çıkardık. Kimin arması bu?" },
      { who: "npc", name: "Avcı Başı", text: "Eskiden Arion'da iki hane bu damgayı kullanırdı. Biri on yıl önce dağıldı... Geriye kalanı ise batı siyasetinin en karanlık isimlerinden biri: Dük Palas'ın kan bağı taşıyan hanesi." },
      { who: "player", text: "O zaman doğrudan Arion'a gidip bu mektubu Kral Andron'un önüne koysam olmaz mı?" },
      { who: "npc", name: "Avcı Başı", text: "(Acı acı güler) Köyden çıkmış, adı sanı bilinmeyen bir genci kralın kapısından bile sokmazlar. Önce adını duyur, bir krallığın sancağı altında kılıç salla, savaş meydanında kanıtla kendini. Ancak o zaman sözün ağırlık taşır." }
    ],
    questOffer: "Beş krallıktan birine paralı asker olarak yazıl ve 3 savaş kazan.",
    acceptText: "Haklısın. Madem kılıç konuşmadan mektup okunmuyor, önce adımı duyuracağım.",
    trigger: { type: "mercWins", count: 3 },
    onAccept: null,
    next: 10
  },
  {
    step: 10,
    key: "kilic_kirasi",
    type: "window",
    location: "Sefer Meydanı",
    title: "Kılıç Kirası — Üç Zafer",
    objective: "Han veya loncadaki haberciyle konuşup Arion içine casus sokma planını öğren.",
    windowText: "Üçüncü zaferden sonra artık kimse sana sıradan köylü gözüyle bakmıyor. Askerler adını güvenle anıyor, hanlarda ozanlar bölüğünden bahsediyor. Artık büyüklerin kapısı aralandı; sıradaki adım Dük Palas'ın suçunu kesinleştirecek canlı bir kanıt bulmak.",
    next: 11
  },
  {
    step: 11,
    key: "golgedeki_mektup",
    type: "dialog",
    location: "Han / Lonca",
    title: "Kaledeki Casus",
    npc: "Lonca Habercisi",
    objective: "Arion'a bağlı bir kaleye casus gönder ve Palas'ın yeni planlarına dair rapor al.",
    dialog: [
      { who: "player", text: "Artık beni dinleyecek lordlar var ama elimde hâlâ tek bir yarım mühürlü kâğıt duruyor. Dük Palas'ın elini nasıl açık ederim?" },
      { who: "npc", name: "Lonca Habercisi", text: "Açık saldırı seni asi yapar. Palas'ın Arion içindeki yazışmalarını gören bir göz gerek. Sınır kalelerinden birine bir casus sokabilirsek, yeni emirleri yakalayabiliriz." },
      { who: "player", text: "Gerçekten riskli değil mi? Arion'da kim ona karşı çıkacak kadar cesur?" },
      { who: "npc", name: "Lonca Habercisi", text: "Sandığından fazla düşmanı var. Özellikle Dük Niketas, Palas'ın bu sınır oyunlarından nefret ediyor. Sen önce bir kaleye casus gönderip ikinci bir kanıt al; sonra Niketas'la konuşmanın yolu açılır." }
    ],
    questOffer: "Arion'a bağlı bir kaleye casus gönder ve kanıt raporunu ele geçir.",
    acceptText: "Tamam. Gölgeyle oynamamız gerekiyorsa oynayalım.",
    trigger: { type: "spyCastle", kingdom: 3 },
    onAccept: null,
    next: 12
  },
  {
    step: 12,
    key: "soylunun_itirafi",
    type: "dialog",
    location: "Arion Toprağı",
    title: "Arion'da Bir Dost",
    npc: "Dük Niketas",
    objective: "Dük Palas'ın ordusunu meydanda yen.",
    dialog: [
      { who: "player", text: "Dük Niketas, elimde iki belge var. İkisi de Yeşilova'yı yaktıranın Dük Palas olduğunu gösteriyor. Kral Andron bunu bilmiyor mu?" },
      { who: "npc", name: "Dük Niketas", text: "(Mektupları hızlıca gözden geçirir, başını çevirir) Bunu burada yüksek sesle söyleme... Andron, Palas'a batı sınırını tuttuğu için güveniyor. Benim sözüm tek başına eski bir rekabet gibi görünür." },
      { who: "player", text: "Peki ne yapmam gerekiyor? Köylü kanı böyle mi örtbas edilecek?" },
      { who: "npc", name: "Dük Niketas", text: "Hayır. Palas kibirli bir adamdır; sancağı altında yenilmeyi kaldırmaz. Eğer onun ordusunu açık meydanda kırarsan, hem askerleri hem beyler arkasındaki gerçeği sorgulamaya başlar. İşte o gün mektuplarını Kral'ın önüne ben taşıyacağım." }
    ],
    questOffer: "Dük Palas'ın ordusunu meydanda yen.",
    acceptText: "Bu anı Yeşilova yandığı geceden beri bekliyordum. Kabul.",
    trigger: { type: "defeatLord", lordId: 9 },
    onAccept: null,
    next: 13
  },
  {
    step: 13,
    key: "kacan_kurt",
    type: "window",
    location: "Savaş Meydanı",
    title: "Kaçan Kurt — Eski Hesap",
    objective: "Beş kraldan birinin huzuruna çık, yemin et ve ilk köy tımarını al.",
    windowText: "Sancakları devrildi, safı dağıldı. Ama toz dindiğinde Dük Palas yine yoktu; yedek atıyla tepelerin ardına kaçmayı başardı. Yerde kalan yaralı yaveri kesik kesik fısıldıyor:\n'O yalnız değil... İkinci mektubu kuzeye, soğuk topraklara yolladı... Bu yangın bir köyle bitmeyecek.'\nPalas kaçtı ama artık bütün diyar onun adını biliyor.",
    next: 14
  },
  {
    step: 14,
    key: "yemin",
    type: "dialog",
    location: "Taht Salonu",
    title: "Toprak ve Söz",
    npc: "Kral",
    objective: "Bir kralın huzurunda yemin et ve ilk köy tımarını al.",
    dialog: [
      { who: "player", text: "Hükümdarım, artık paralı asker olarak değil, sancağınızın altında sürekli hizmet eden bir {unvan} olarak durmak istiyorum." },
      { who: "npc", name: "Kral", text: "Adını meydanlarda duydum. Yeşilova'nın küllerinden buraya gelmek kolay iş değildir. Ama yemin kolay verilmez, geri de alınmaz." },
      { who: "player", text: "Benden ne beklersiniz? Verdiğim sözün karşılığı ne olacak?" },
      { who: "npc", name: "Kral", text: "Sınırlar yanıyor; sefer borusu çaldığında ordunla gelmeni ve düşmanımın yüzüne durmanı beklerim. Karşılığında sana bir köy tımarı ve soylular meclisinde bir yer veririm. Hazır mısın?" }
    ],
    questOffer: "Hükümdara yemin et ve ilk köy tımarını al.",
    acceptText: "Kılıcım ve sözüm sizindir. Kabul ediyorum.",
    trigger: { type: "swearOath" },
    onAccept: null,
    next: 15
  },
  {
    step: 15,
    key: "kendi_burcun",
    type: "window",
    location: "Kale Burcu",
    title: "Kendi Burcun — Taş Duvarlar",
    objective: "Hükümdarının sefer çağrısına uy ve bir kuşatmaya katıl.",
    windowText: "Kalenin burcunda durup aşağı bakıyorsun. Artık ne kaçak bir gençsin ne de han köşesinde uyuyan bir yolcu. Kendi demircin örs dövüyor, kendi nöbetçin kapıda duruyor. Ama ufukta hâlâ duman var.",
    trigger: { type: "ownCastle" },
    next: 16
  },
  {
    step: 16,
    key: "sefer_cagrisi",
    type: "dialog",
    location: "Kuşatma Meydanı",
    title: "Kralın Borusu",
    npc: "Sefer Komutanı",
    objective: "Kendi krallığını ilan et veya hükümdarına isyan et.",
    dialog: [
      { who: "npc", name: "Sefer Komutanı", text: "İşte bizim düzenimiz bu: bir kale düşer, öteki yanar. Surlara ilk çıkan sen oldun; ganimetten payın hazır." },
      { who: "player", text: "Bütün bu kuşatmalardan sonra bir gün bu topraklar gerçekten huzur bulacak mı?" },
      { who: "npc", name: "Sefer Komutanı", text: "(Omuz silker) Beş taht olduğu sürece kılıç dinmez. Biri barış istese öbürü açık arar. Önemli olan kimin daha uzun süre ayakta kaldığıdır." }
    ],
    windowText: "O an anlıyorsun: taç başkasının başında oldukça ne Yeşilova'nın hesabı tam kapanacak ne de başka köyler yanmaktan kurtulacak.",
    trigger: { type: "answerCall" },
    next: 17
  },
  {
    step: 17,
    key: "tac",
    type: "window",
    location: "Başkent",
    title: "Taç — {hanedan} Krallığı",
    objective: "Kalelerine güvenilir lordlar veya soylu yoldaşlar ata.",
    windowText: "Kızgın demir ve soğuk taşla yoğrulan kendi sancağın ilk kez özgürce dalgalanıyor. Ne bir dükün gölgesi ne bir kralın emri artık üstünde değil. Beş tahtın gözü sende; küllerden doğan isim, artık taç taşıyor.",
    trigger: { type: "foundRealm" },
    next: 18
  },
  {
    step: 18,
    key: "vasallar",
    type: "dialog",
    location: "Kale Meclisi",
    title: "Meclis Kuruluyor",
    npc: "Yoldaş / Sadık Lord",
    objective: "Bütün şehir ve kaleleri {hanedan} Krallığı sancağı altında birleştir.",
    dialog: [
      { who: "player", text: "Artık tek bir kılıç beş cepheye yetişmiyor. Kalelerden birini senin ellerine bırakmak istiyorum." },
      { who: "npc", name: "Yoldaş / Sadık Lord", text: "Bunu benden istemen büyük onur. Ama bilirsin, sınır çok sıcak; düşman ilk oraya vurur." },
      { who: "player", text: "Çünkü sana güveniyorum. Yıllar önce iki gençken yalnız biz kalmıştık; şimdi bütün diyarı bir arada tutacak bir meclis kuruyoruz." },
      { who: "npc", name: "Yoldaş / Sadık Lord", text: "O hâlde sancağını burca dik. Ben yaşarken o kapı açılmayacak." }
    ],
    questOffer: "Kalelerine sadık bir vasal lord ata.",
    acceptText: "Sancağı burca dik.",
    trigger: { type: "appointVassal" },
    onAccept: null,
    next: 19
  },
  {
    step: 19,
    key: "tek_sancak",
    type: "ending",
    location: "Tüm Diyar",
    title: "Tek Sancak — Diyar Birleşiyor",
    objective: "Bütün şehir ve kaleleri kendi sancağın altında topla.",
    trigger: { type: "uniteRealm" },
    next: null
  }
];

// Zafer ve Yenilgi Sonları
export const STORY_ENDINGS = {
  win: {
    title: "Tek Sancak",
    text:
      "Beş krallığın boruları sustu. Kayra'nın bozkırından Safarid'in çölüne, Arion'un taş şehirlerinden Severia'nın karlı surlarına ve Valen'in yeşil tepelerine kadar artık tek bir sancak dalgalanıyor: {hanedan} Krallığı.\n" +
      "Bir gecede evsiz kalan iki gencin yemininden, tarihin en büyük birliği doğdu. Akşam vakti yeniden inşa edilen Yeşilova'nın tepesine çıkıp babandan kalan o eski kılıcı toprağa bırakıyorsun. Artık kılıca değil, barışa yer var."
  },
  lose: {
    title: "Kırılan Sancak",
    text:
      "Son kalen de düştüğünde elinde yalnız yırtık bir sancak ve birkaç yorgun asker kaldı. Yıllar önce yanan köy gibi, kurduğun ocak da dağıldı. Yine de ikiniz de hayattasınız; uzak bir dağ köyünde ateşin başında otururken gözleriniz hâlâ ufukta. Kılıç kırıldı belki ama demir hâlâ sıcak."
  }
};