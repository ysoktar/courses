// Stories to be turned into models. lp is one right model; any typed model with the same objective and the same plans is accepted.
// { title, story, vars: [[name, what it stands for]], lp, labels: [what each constraint stands for] } – texts are [Turkish, English].
export const CASES = {
  bakery: {
    title: ["Simit ve poğaça", "Bagels and buns"],
    story: ["Bir fırın sabahları simit ve poğaça tepsileri hazırlıyor. Bir tepsi simit 3 kg un ve 20 dakika fırın, bir tepsi poğaça 2 kg un ve 30 dakika fırın istiyor. Elde 36 kg un, 340 dakika fırın süresi var. Simit tepsisi 90 TL, poğaça tepsisi 100 TL kâr bırakıyor. En çok 9 tepsi poğaça satılabiliyor.", "A bakery makes trays of bagels and buns in the morning. A tray of bagels takes 3 kg of flour and 20 minutes of oven time, a tray of buns 2 kg of flour and 30 minutes. There are 36 kg of flour and 340 oven minutes. A tray of bagels earns 90 TL, a tray of buns 100 TL. At most 9 trays of buns can be sold."],
    vars: [["x1", ["simit tepsisi sayısı", "trays of bagels"]], ["x2", ["poğaça tepsisi sayısı", "trays of buns"]]],
    lp: "max 90x1 + 100x2; 3x1 + 2x2 <= 36; 20x1 + 30x2 <= 340; x2 <= 9", labels: [["un", "flour"], ["fırın süresi", "oven time"], ["poğaça talebi", "demand for buns"]],
  },
  tiles: {
    title: ["Seramik atölyesi", "A tile workshop"],
    story: ["Bir atölye mat ve parlak karo üretiyor. Bir kutu mat karo preste 1, fırında 2 saat; parlak karo preste 1, fırında 3, cilada 1 saat harcıyor. Haftalık süreler: pres 50, fırın 120, cila 25 saat. Kutu başına kâr mat için 40, parlak için 55 TL. Bir müşteriye en az 10 kutu mat karo sözü verildi.", "A workshop makes matt and glossy tiles. A box of matt tiles needs 1 hour of pressing and 2 of firing; glossy tiles need 1 of pressing, 3 of firing and 1 of glazing. Weekly hours: press 50, kiln 120, glazing 25. The profit per box is 40 TL for matt and 55 TL for glossy. A customer was promised at least 10 boxes of matt tiles."],
    vars: [["m", ["mat karo (kutu)", "boxes of matt tiles"]], ["p", ["parlak karo (kutu)", "boxes of glossy tiles"]]],
    lp: "max 40m + 55p; m + p <= 50; 2m + 3p <= 120; p <= 25; m >= 10", labels: [["pres", "press"], ["fırın", "kiln"], ["cila", "glazing"], ["verilen söz", "the promise"]],
  },
  feed: {
    title: ["Yem karışımı", "A feed mix"],
    story: ["100 kg yem arpa, soya ve yoncadan karıştırılacak. Kilogram fiyatları 8, 18 ve 6 TL. Protein oranları %10, %44 ve %17; karışımda en az %20 protein istenir. Yonca karışımın en çok %40'ı olabilir.", "100 kg of feed is mixed from barley, soya and alfalfa. They cost 8, 18 and 6 TL per kilogram. Their protein content is 10%, 44% and 17%; the mix needs at least 20% protein. Alfalfa may be at most 40% of the mix."],
    vars: [["a", ["arpa (kg)", "barley (kg)"]], ["s", ["soya (kg)", "soya (kg)"]], ["y", ["yonca (kg)", "alfalfa (kg)"]]],
    lp: "min 8a + 18s + 6y; a + s + y = 100; 0.1a + 0.44s + 0.17y >= 20; y <= 40", labels: [["100 kg toplam", "the total of 100 kg"], ["protein", "protein"], ["yonca payı", "the share of alfalfa"]],
  },
  paint: {
    title: ["Boya harmanı", "Blending paint"],
    story: ["Bir boya iki bazdan karışıyor: A'nın litresi 30, B'nin 50 TL. En az 200 litre boya gerekiyor. A'nın miktarı B'nin miktarının 3 katını geçemez; B de karışımın yarısını geçemez.", "A paint is blended from two bases: a litre of A costs 30 TL and of B 50 TL. At least 200 litres are needed. The amount of A may not exceed 3 times the amount of B, and B may not be more than half of the blend."],
    vars: [["a", ["A bazı (litre)", "base A (litres)"]], ["b", ["B bazı (litre)", "base B (litres)"]]],
    lp: "min 30a + 50b; a + b >= 200; a - 3b <= 0; b - a <= 0", labels: [["en az 200 litre", "at least 200 litres"], ["A, B'nin 3 katını geçemez", "A at most 3 times B"], ["B en çok yarısı", "B at most half"]],
  },
  desk: {
    title: ["Danışma masası", "A help desk"],
    story: ["Bir danışma masası günün dört diliminde sırasıyla en az 3, 6, 8 ve 4 kişi istiyor. Çalışan 1., 2. ya da 3. dilimin başında gelir ve iki dilim üst üste çalışır. Toplam çalışan sayısı en az olsun.", "A help desk needs at least 3, 6, 8 and 4 people in the four parts of the day. Staff arrive at the start of part 1, 2 or 3 and work two parts in a row. Use as few people as possible."],
    vars: [["x1", ["1. dilimde başlayan", "starting in part 1"]], ["x2", ["2. dilimde başlayan", "starting in part 2"]], ["x3", ["3. dilimde başlayan", "starting in part 3"]]],
    lp: "min x1 + x2 + x3; x1 >= 3; x1 + x2 >= 6; x2 + x3 >= 8; x3 >= 4", labels: [["1. dilim", "part 1"], ["2. dilim", "part 2"], ["3. dilim", "part 3"], ["4. dilim", "part 4"]],
  },
  candles: {
    title: ["Mum siparişi", "An order of candles"],
    story: ["Bir mum atölyesinin üç aylık siparişi 40, 70 ve 60 kutu. Ayda en çok 60 kutu üretilebiliyor. Üretim maliyeti aylara göre kutu başına 50, 54 ve 60 TL; ay sonunda elde kalan her kutunun saklama maliyeti 3 TL. Başlangıç stoku yok, 3. ay sonunda stok istenmiyor. p üretimi, s ay sonu stokunu göstersin.", "A candle workshop has orders for 40, 70 and 60 boxes over three months. It can make at most 60 boxes a month. Production costs 50, 54 and 60 TL a box in the three months; each box left at the end of a month costs 3 TL to store. There is no starting stock and none is wanted after month 3. Let p be production and s stock at the end of a month."],
    vars: [["p1", ["1. ay üretimi", "production in month 1"]], ["p2", ["2. ay üretimi", "production in month 2"]], ["p3", ["3. ay üretimi", "production in month 3"]], ["s1", ["1. ay sonu stoku", "stock after month 1"]], ["s2", ["2. ay sonu stoku", "stock after month 2"]]],
    lp: "min 50p1 + 54p2 + 60p3 + 3s1 + 3s2; p1 - s1 = 40; s1 + p2 - s2 = 70; s2 + p3 = 60; p1 <= 60; p2 <= 60; p3 <= 60", labels: [["1. ay stok dengesi", "the balance of month 1"], ["2. ay stok dengesi", "the balance of month 2"], ["3. ay stok dengesi", "the balance of month 3"], ["1. ay kapasitesi", "capacity in month 1"], ["2. ay kapasitesi", "capacity in month 2"], ["3. ay kapasitesi", "capacity in month 3"]],
  },
  books: {
    title: ["İki depo, iki kitapçı", "Two depots, two bookshops"],
    story: ["1. depoda 80, 2. depoda 70 koli kitap var. A kitapçısı 60, B kitapçısı 75 koli bekliyor. Koli başına taşıma: 1→A 9, 1→B 12, 2→A 11, 2→B 8 TL. a harfi A'ya, b harfi B'ye gideni, rakam depoyu göstersin.", "Depot 1 holds 80 and depot 2 holds 70 crates of books. Shop A expects 60 crates and shop B 75. Shipping a crate costs 9 TL from 1 to A, 12 from 1 to B, 11 from 2 to A and 8 from 2 to B. The letter is the shop and the digit the depot."],
    vars: [["a1", ["1. depodan A'ya", "from depot 1 to A"]], ["b1", ["1. depodan B'ye", "from depot 1 to B"]], ["a2", ["2. depodan A'ya", "from depot 2 to A"]], ["b2", ["2. depodan B'ye", "from depot 2 to B"]]],
    lp: "min 9a1 + 12b1 + 11a2 + 8b2; a1 + b1 <= 80; a2 + b2 <= 70; a1 + a2 >= 60; b1 + b2 >= 75", labels: [["1. deponun stoku", "the stock of depot 1"], ["2. deponun stoku", "the stock of depot 2"], ["A'nın beklediği", "what A expects"], ["B'nin beklediği", "what B expects"]],
  },
  maxmin: {
    title: ["Adil bölüşüm", "A fair share"],
    story: ["100 saatlik gönüllü emeği iki mahalleye bölünecek. 1. mahallede bir saat 3, 2. mahallede 2 kişiye ulaşıyor. Daha az ulaşılan mahalledeki kişi sayısı en büyük olsun. t bu en küçük sayı, x1 ve x2 saatler.", "100 volunteer hours are shared between two districts. An hour reaches 3 people in district 1 and 2 people in district 2. The smaller of the two numbers of people reached should be as large as possible. Let t be that smaller number, x1 and x2 the hours."],
    vars: [["t", ["daha az ulaşılan mahalledeki kişi", "people reached in the district with fewer"]], ["x1", ["1. mahalleye saat", "hours in district 1"]], ["x2", ["2. mahalleye saat", "hours in district 2"]]],
    lp: "max t; x1 + x2 <= 100; t - 3x1 <= 0; t - 2x2 <= 0", labels: [["toplam saat", "the total hours"], ["t, 1. mahalledekini geçemez", "t at most district 1"], ["t, 2. mahalledekini geçemez", "t at most district 2"]],
  },
};
