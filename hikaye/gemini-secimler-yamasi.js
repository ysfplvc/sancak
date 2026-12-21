// STORY_STEPS içindeki ilgili 7 adımın güncel hâli (onurlu / sert / kurnaz seçimleriyle)
// Önceki 19 adımın kalan 12 adımı aynı kalır.

export const STORY_STEP_CHOICES_PATCH = [
  // 4) HANCI — Kayıbalık Hanı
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
    choices: [
      {
        tone: "onurlu",
        label: "Sözün temiz usta. O çeteyi karşılık istemeden dağıtıp yolları açacağım.",
        reply: "Hancı başını sallar, tezgâhtan bir çıkın uzatır: \"Köylü çocuğusun ama yüreğin ağır. Erzakınız benden olsun.\"",
        effect: { relSettlement: 4, renown: 1, morale: 5, food: 5 }
      },
      {
        tone: "sert",
        label: "Bozkırlı değillerdi de niye şehre soktunuz? Eksiksiz anlat, yoksa hesabını sorarım.",
        reply: "Hancı kaşlarını çatar: \"Haddini bil genç. Söylentiyi verdim; kapıdaki çeteyle uğraş, benimle değil.\"",
        effect: { relSettlement: -3, fear: 1 }
      },
      {
        tone: "kurnaz",
        label: "Al şu 20 altını; belki garsona bahşiş olur, aklına yeni bir ayrıntı daha gelir.",
        reply: "Hancı sikkeyi avucunda kaybeder, fısıldar: \"Atlılardan biri çete reisinin batı geçidinde buluştuğunu ağzından kaçırmış. Gözün orada olsun.\"",
        reqGold: 20,
        effect: { gold: -20, relSettlement: 2, questHint: "Çete reisi batı geçidine yakın dolaşıyor." }
      }
    ],
    questOffer: "Kayıbalık yakınındaki eşkıya çetesini yen ve kanıt bul.",
    acceptText: "Anlaştık usta. O çeteyi dağıtıp elimize geçeni sana göstereceğim.",
    startTrigger: { type: "visitTavern", settlementName: "Kayıbalık", minPartySize: 10 },
    trigger: { type: "banditWin", count: 1 },
    onAccept: null,
    next: 5
  },

  // 6) DEMİRCİ — Kayıbalık Demircisi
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
    choices: [
      {
        tone: "onurlu",
        label: "Sağ olasın usta. Köyümün hesabını sorarken emeğini unutmayacağım.",
        reply: "Demirci örsün kenarına vurur: \"Doğru konuşan eline kılıç alır. Bir dahaki geliştirmende benden indirim al.\"",
        effect: { relSettlement: 3, renown: 1, smithDiscount: 0.15 }
      },
      {
        tone: "sert",
        label: "Boş laf istemem. Kimin dövdüğünü saklıyorsan muhafızları buraya yığarım.",
        reply: "Demirci çekicini sertçe bırakır: \"Beni tehdit etme. Arion işi dedim, gerisi kervancılarda. Çık dükkânımdan!\"",
        effect: { relSettlement: -4, fear: 1 }
      },
      {
        tone: "kurnaz",
        label: "Al şu 25 altını; bana güvendikleri bir kervanbaşının adını ve yolunu söyle.",
        reply: "Parayı tartıp gülümser: \"Akıllı baş, kılıçtan önce altın kullanır. Batı yolundaki ilk büyük kervanın başı eski dostumdur; adımı ver.\"",
        reqGold: 25,
        effect: { gold: -25, relCaravan: 5, questHint: "Demircinin selamı kervanbaşının güvenini artıracak." }
      }
    ],
    questOffer: "Batı yolundaki bir ticaret kervanıyla buluş ve kervanbaşını konuştur.",
    acceptText: "Tamam usta, toka bende kalıyor. Kervan yoluna çıkıyorum.",
    startTrigger: { type: "visitSmithy", settlementName: "Kayıbalık" },
    trigger: { type: "talkCaravan" },
    onAccept: null,
    next: 7
  },

  // 7) KERVANBAŞI — Ticaret Kervanı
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
    choices: [
      {
        tone: "onurlu",
        label: "Köylülerimin kanı yerde kalmayacak, ama senin mallarına tek bir el sürülmeyecek.",
        reply: "Kervanbaşı başını sallar: \"Sözün temiz. Al şu erzakı, kuzey yolu uzundur.\"",
        effect: { relSettlement: 4, renown: 2, food: 8 }
      },
      {
        tone: "sert",
        label: "Lafı uzatma! O sandığın gittiği yeri söyle, yoksa arabalarını aratırım.",
        reply: "Kervanbaşı irkilir, dizginlere asılır: \"Dur! Kastron ile Sideron arasındaki ormana gittiler. Bir daha yoluma çıkma.\"",
        effect: { relKingdom: -3, relSettlement: -3, fear: 1 }
      },
      {
        tone: "kurnaz",
        label: "Al şu 30 altını; hem yükünü koru hem de nöbet düzenlerine dair gördüğünü anlat.",
        reply: "Keseyi cebine atar: \"Kastron ile Sideron arasındaki sık ormandalar. Gece yarısı nöbetleri gevşer; o vakitte bastır.\"",
        reqGold: 30,
        effect: { gold: -30, morale: 5, relCaravan: 4, questHint: "Kara Sancak kampının nöbeti gece yarısı gevşer." }
      }
    ],
    questOffer: "Kastron ile Sideron arasındaki Kara Sancak kampını bas ve sandıktaki belgeyi al.",
    acceptText: "Yolun açık olsun kervanbaşı. O kampı dağıtacağız.",
    startTrigger: { type: "talkCaravan" },
    trigger: { type: "banditCamp", between: ["Kastron", "Sideron"] },
    onAccept: null,
    next: 8
  },

  // 9) AVCI BAŞI — Ödül Avcıları Birliği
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
    choices: [
      {
        tone: "onurlu",
        label: "Öyleyse temiz bir sancağın altında savaşıp adımı hakkımla kazanacağım.",
        reply: "Avcı Başı elini göğsüne koyar: \"Yeşilova'nın ateşi bizi de üzdü. Yolda bizim avcıları görürsen dost bil.\"",
        effect: { renown: 2, morale: 4, relHunters: 6 }
      },
      {
        tone: "sert",
        label: "Kral kapıyı kapatırsa kırarak girerim. Palas'ın kellesini almadan durmayacağım.",
        reply: "Avcı Başı soğukça güler: \"Öfke tek başına atı uçurmaz; ama o hırsla büyürsen bir gün o kapının önünde durursun.\"",
        effect: { renown: 1, fear: 2, morale: 2 }
      },
      {
        tone: "kurnaz",
        label: "Al şu 40 altını; en çabuk ün ve fırsat hangi cephede birikir, onu söyle.",
        reply: "Parayı yoklar: \"Savaş hâlindeki bir krallığa paralı asker yazıl; ganimet de lordların dikkati de en hızlı sınırda toplanır.\"",
        reqGold: 40,
        effect: { gold: -40, renown: 3, relHunters: 4, questHint: "Savaş hâlindeki krallıklar en hızlı ün ve ganimet kazandırır." }
      }
    ],
    questOffer: "Beş krallıktan birine paralı asker olarak yazıl ve 3 savaş kazan.",
    acceptText: "Haklısın. Madem kılıç konuşmadan mektup okunmuyor, önce adımı duyuracağım.",
    startTrigger: { type: "talkHunter" },
    trigger: { type: "mercWins", count: 3 },
    onAccept: null,
    next: 10
  },

  // 12) DÜK NİKETAS — Arion Toprağı
  {
    step: 12,
    key: "soylunun_itirafi",
    type: "dialog",
    location: "Arion Toprağı",
    title: "Arion'da Bir Dost",
    npc: "Dük Niketas",
    targetLordId: 7,
    objective: "Dük Palas'ın ordusunu meydanda yen.",
    dialog: [
      { who: "player", text: "Dük Niketas, elimde iki belge var. İkisi de Yeşilova'yı yaktıranın Dük Palas olduğunu gösteriyor. Kral Andron bunu bilmiyor mu?" },
      { who: "npc", name: "Dük Niketas", text: "(Mektupları hızlıca gözden geçirir, başını çevirir) Bunu burada yüksek sesle söyleme... Andron, Palas'a batı sınırını tuttuğu için güveniyor. Benim sözüm tek başına eski bir rekabet gibi görünür." },
      { who: "player", text: "Peki ne yapmam gerekiyor? Köylü kanı böyle mi örtbas edilecek?" },
      { who: "npc", name: "Dük Niketas", text: "Hayır. Palas kibirli bir adamdır; sancağı altında yenilmeyi kaldırmaz. Eğer onun ordusunu açık meydanda kırarsan, hem askerleri hem beyler arkasındaki gerçeği sorgulamaya başlar. İşte o gün mektuplarını Kral'ın önüne ben taşıyacağım." }
    ],
    choices: [
      {
        tone: "onurlu",
        label: "Kılıcım adalet için inecek Dük. Palas'ı yenip gerçeği bütün Arion'a duyuracağım.",
        reply: "Dük Niketas derin nefes alır: \"Arion'da sözüne güvenilir adamlar olduğunu bilmek güzel. Zafer gününde arkandayım.\"",
        effect: { relLord: 10, relKingdom: 3, renown: 3 }
      },
      {
        tone: "sert",
        label: "Beni oyalama Dük. Ben Palas'ı kırarken kenara çekilirsen sıradaki hesap senindir.",
        reply: "Niketas'ın yüzü kararır: \"Yardım elimi uzattım ama dilin sivri. Palas'ı önce gerçekten yen, sonra konuşuruz.\"",
        effect: { relLord: -6, fear: 2 }
      },
      {
        tone: "kurnaz",
        label: "Bu iş yalnız onurla bitmez; Palas'a karşı çıkacaksam sefer masrafıma destek ol.",
        reply: "Kısa bir an düşünür, mühürsüz bir kese uzatır: \"Kurnazsın... Al şu 120 altını, ama adım bu keseyle anılmasın.\"",
        effect: { relLord: -2, trust: -1, gold: 120 }
      }
    ],
    questOffer: "Dük Palas'ın ordusunu meydanda yen.",
    acceptText: "Bu anı Yeşilova yandığı geceden beri bekliyordum. Kabul.",
    startTrigger: { type: "talkLord", lordId: 7 },
    trigger: { type: "defeatLord", lordId: 9 },
    onAccept: null,
    next: 13
  },

  // 14) KRAL — Taht Salonu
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
    choices: [
      {
        tone: "onurlu",
        label: "Sözüm ölümden ağırdır hükümdarım. Toprağınızı kendi ocağım gibi koruyacağım.",
        reply: "Kral memnuniyetle başını sallar: \"İşte bir {unvan} böyle konuşur. Adın saray defterinde onurla yazılacak.\"",
        effect: { relKing: 8, relKingdom: 5, renown: 4, trust: 3 }
      },
      {
        tone: "sert",
        label: "Kılıcımı veriyorum; ama hakkım olan toprak ve pay kesilirse sessiz kalmam.",
        reply: "Taht salonu bir an susar; Kral gözlerini kısar: \"Cesaretin büyük ama diline sahip çık. Sözünü tuttuğun sürece hakkın teslim edilir.\"",
        effect: { relKing: -4, relKingdom: -2, fear: 2, morale: 5 }
      },
      {
        tone: "kurnaz",
        label: "Bağlılığım sağlamdır; ancak ilk tımarımı donatmam için hazineden kuruluş yardımı uygun olmaz mı?",
        reply: "Kral hafifçe gülümser: \"Pazarlığı iyi biliyorsun. 150 altın sefer yardımı yazılsın; sınırda sağlam dur.\"",
        effect: { relKing: -2, trust: -1, gold: 150 }
      }
    ],
    questOffer: "Hükümdara yemin et ve ilk köy tımarını al.",
    acceptText: "Kılıcım ve sözüm sizindir. Kabul ediyorum.",
    startTrigger: { type: "talkKing" },
    trigger: { type: "swearOath" },
    onAccept: null,
    next: 15
  },

  // 18) VASAL — Kale Meclisi
  {
    step: 18,
    key: "vasallar",
    type: "dialog",
    location: "Kale Meclisi",
    title: "Meclis Kuruluyor",
    npc: "Yoldaş / Sadık Lord",
    objective: "Kalelerine sadık bir vasal lord ata.",
    dialog: [
      { who: "player", text: "Artık tek bir kılıç beş cepheye yetişmiyor. Kalelerden birini senin ellerine bırakmak istiyorum." },
      { who: "npc", name: "Yoldaş / Sadık Lord", text: "Bunu benden istemen büyük onur. Ama bilirsin, sınır çok sıcak; düşman ilk oraya vurur." },
      { who: "player", text: "Çünkü sana güveniyorum. Yıllar önce iki gençken yalnız biz kalmıştık; şimdi bütün diyarı bir arada tutacak bir meclis kuruyoruz." },
      { who: "npc", name: "Yoldaş / Sadık Lord", text: "O hâlde sancağını burca dik. Ben yaşarken o kapı açılmayacak." }
    ],
    choices: [
      {
        tone: "onurlu",
        label: "Yükün ağır ama senden başkasına güvenemem. Adaletle yönet, kapımız birbirine hep açık kalsın.",
        reply: "Dostun kılıcını göğsüne vurur: \"Gözün arkada kalmasın. Bu duvarlar halkımızın sığınağı olacak.\"",
        effect: { relVassal: 12, morale: 6, renown: 3 }
      },
      {
        tone: "sert",
        label: "Bana mazeret değil itaat gerek. O kapı düşmana açılırsa hesabını senden sorarım.",
        reply: "Karşındaki irkilir ama başını eğer: \"Emrin başım üstüne. Kale düşmeden ben düşerim.\"",
        effect: { relVassal: -6, fear: 2, garrisonBonus: 2 }
      },
      {
        tone: "kurnaz",
        label: "Kalede adın geçsin ama ticaret ve vergi akışını sağlam tut. Sadık el, dolu kese taşır.",
        reply: "Gülümseyerek başını sallar: \"Akılcı bir düzen. Yolları açık tutar, payını aksatmadan yollarım.\"",
        effect: { relVassal: 3, trust: -1, gold: 100 }
      }
    ],
    questOffer: "Kalelerine sadık bir vasal lord ata.",
    acceptText: "Sancağı burca dik.",
    startTrigger: { type: "openVassalAssign" },
    trigger: { type: "appointVassal" },
    onAccept: null,
    next: 19
  }
];