// Kale planı (krokiye göre). 4. sürüm — avlu düzeni biçiminde. x+: kroki batısı (girişte sol), z+: kuzey
// Dış kale: kapı meydanı ve ön sur boyunca çevre yolu boş; evler z=38'den sonra başlar.
// Ortada çeşmeli meydan (0,60). Han ve demirci (batı), arena (doğu) kapılarıyla meydana bakar; pazar tezgâhları meydanın çevresinde.
// Evler sokak boyunca yan yana; iki sıranın arkası arasında ~5 m bahçe boşluğu (sırt sırta değil).
(() => {
  const H = Math.PI / 2, P = Math.PI, T = 10.4, BZ = 152;
  const d = {
    CW: 76, IZ: 100,
    ws: [[76, 18, 76, 100], [76, 100, 76, BZ], [76, BZ, -76, BZ], [-76, BZ, -76, 100], [-76, 100, -76, 18]],
    tw: [[76, 100, 7, 7, 't', T], [-76, 100, 7, 7, 't', T], [76, BZ, 7, 7, 't', T], [-76, BZ, 7, 7, 't', T],
      [19, BZ, 7, 7, 't', T], [-19, BZ, 7, 7, 't', T], [-40, 0, 5.8, 3.8, 'b'], [40, 0, 5.8, 3.8, 'b']],
    st: [[-50, -58.4], [-13.2, -4.8], [13.2, 4.8], [50, 58.4]],
    iw: [[4.2, 100, 76, 100], [-76, 100, -4.2, 100]], ig: [0, 100], itw: [], ist: [[-16, -10, 100], [16, 10, 100]],
    sst: [[76, 60, 76, 68.4], [-76, 26, -76, 34.4], [-76, 110, -76, 118.4], [40, BZ, 31.6, BZ], [-24, BZ, -32.4, BZ]],
    rd: {
      c: [[7, [0, 17], [0, 100]], [6, [0, 100], [0, 124]],
        [5, [-22, 60], [61, 60]], // meydandan arena kapısına ve batı sokaklarına
        [4, [10, 72], [18.5, 72]], [4, [11, 48.4], [18.5, 48.4]]], // han ve demirci kapısının önü
      p: [[0, 31, 8], [0, 60, 16], [0, 110, 7]],
      m: [[4, [-70, 28], [70, 28]], // ön sur boyunca çevre yolu
        [3.6, [37, 28], [37, 96]], [3.6, [61, 28], [61, 96]], [3.6, [-61.5, 28], [-61.5, 96]], // ara sokaklar
        [3.4, [-70, 96], [70, 96]], // iç sur önü
        [4, [0, 110], [-30, 112], [-31, 128], [-44, 130]], [4, [0, 110], [26, 112]], [3.4, [50, 127], [59, 127]]],
      y: [[-46, 116, 11, 10.5], [28.5, 50, 4, 6.5], [-46, 129.5, 13, 2.5]]
    }
  };
  const o = [
    // İç avlu: iç kale arka sura yaslı (şehirdeki gibi), kışla ve talim alanı (batı), ahır (doğu)
    ['keep', 0, BZ - 13.1, 0],
    ['City_Barracks', 66, 117, -H], ['City_Barracks', 66, 136.5, -H],
    ['City_Training_Yard_Large', 40, 127, H],
    ['City_Stable_Large', -46, 140, P], ['City_Stable_Open', -68, 128, H],
    ['well', -22, 112, 0],
    // Ana caddeye bakan evler (meydanın önünde ve arkasında)
    ['House_Single', 9, 41, -H], ['House_Single', -9, 41, H],
    ['House_Row_3x', 9, 85.3, -H], ['House_Row_3x', -9, 85.3, H],
    // Batı 1. sokak (x=37): karşı yüzdeki sıra x=42,5 (hanın ve demircinin arkası sokağa bakar)
    ['House_Single', 42.5, 41.8, -H], ['House_Stone_Dormer', 42.5, 51, -H],
    ['House_Row_3x', 42.5, 71.6, -H], ['House_Stone_Dormer', 42.5, 85.9, -H],
    // Batı 2. sokak (x=61): iki yüzü (x=54 ve x=67,5); 54'ün arkası ile 42,5'in arkası arasında bahçe
    ['House_Stone_Dormer', 54, 43.5, H], ['House_Single', 54, 52.6, H],
    ['House_Stone_Dormer', 54, 68.1, H], ['House_Row_3x', 54, 82.5, H],
    ['House_Stone_Leanto', 67.5, 44.1, -H], ['House_Single', 67.5, 53.6, -H],
    ['House_Single', 67.5, 66.5, -H], ['House_Stone_Leanto', 67.5, 76.4, -H], ['House_Single', 67.5, 86.8, -H],
    // Doğu sokağı (x=-61,5): arenanın arkasında, sura bakan yüzde tek sıra
    ['House_Single', -68.5, 41.8, H], ['House_Stone_Dormer', -68.5, 51, H],
    ['House_Row_3x', -68.5, 71.6, H], ['House_Stone_Dormer', -68.5, 85.9, H],
    // Arenanın kuzeyi: iç sur önündeki yola bakan sıra
    ['House_Single', -26, 89, 0], ['House_Stone_Dormer', -35.2, 89, 0], ['House_Row_3x', -49.6, 89, 0]
  ];
  const v = { market: [-11.5, 74, 2], tavern: [26, 72, 0], smithy: [23, 50, 0], arena: [-40, 60, 0] };
  const p = [
    [0, 60, 'F', 0],
    // meydanın çevresindeki pazarcılar (yüzleri çeşmeye dönük)
    [-9, 47.5, 'sa', -0.6], [9, 47.5, 'sb', 0.6], [-14.2, 54.5, 'sb', -1.25], [-14.2, 65.5, 'sa', -1.9],
    [14.2, 57, 'sa', 1.4], [12.5, 66, 'sb', 2.1], [4.5, 75.4, 'sa', 2.9],
    [5.3, 24, 'L', 0], [-5.3, 24, 'L', 0], [5.3, 34, 'L', 0], [-5.3, 34, 'L', 0], [5.3, 95, 'L', 0], [-5.3, 95, 'L', 0],
    [-16.5, 70, 'L', 0], [16.5, 42, 'L', 0], [-20, 62.8, 'L', 0], [37, 62.8, 'L', 0],
    [-6.5, 97.5, 'ban', 0], [6.5, 97.5, 'ban', 0], [-6, 104, 'ban', 0], [6, 104, 'ban', 0], [-8, 120, 'bra', 0], [8, 120, 'bra', 0],
    [54, 127, 'arm', -H], [55, 112, 'bra', 0], [55, 142, 'bra', 0],
    [-26, 134, 'hay', 0], [-26, 139, 'hay', 0], [-46, 116, 'hay', 0], [-22, 146, 'wag', 0],
    // demircinin arkası
    [31, 46, 'fw', H], [31, 53.5, 'cart', 0], [28, 42.5, 'c', 0],
    // sokak eşyaları
    [34, 82, 'b', 0], [34, 66, 'c', 0], [58.5, 92, 'b', 0], [-58.5, 34, 'c', 0], [-63.8, 93, 'b', 0], [15, 90, 'cart', 0],
    [-20, 124, 'c', 0], [24, 146, 'b', 0],
    // ağaçlar (bahçelerde ve ön boşlukta)
    [-30, 106, 'ta', 0], [20, 147, 'tc', 0], [-66, 144, 'tc', 0], [70, 147, 'ta', 0],
    [48.2, 47, 'tc', 0], [48.2, 77, 'ta', 0], [-44, 34, 'tc', 0], [44, 34, 'ta', 0], [-16, 90, 'ta', 0], [16, 82, 'tc', 0]
  ];
  // çitli ağıl: bağlama direkleri halka (kuzeyde kapı boşluğu)
  for (let x = -36.5; x >= -55.5; x -= 3) { p.push([x, 106, 'hit', 0]); if (x > -41 || x < -48) p.push([x, 126, 'hit', 0]); }
  for (let z = 108.5; z <= 124.5; z += 3) { p.push([-35, z, 'hit', H], [-57, z, 'hit', H]); }
  return { d, o, v, p };
})()
