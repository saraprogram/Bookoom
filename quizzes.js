// Kitap sonrası 5 soruluk quizler. Her kitapta 1–3 metinde açıkça yazan bilgi (2 puan), 4–5 çıkarım (3 puan), toplam 12.
// Sorular Claude tarafından kitap metinlerinden yazıldı; Sara kontrol edecek. [soru, puan, cevap anahtarı]
const QUIZ = {
BK001: [ // Dünyayı Okuyan Çocuk
 ['Öğretmen akıllı tahtada hangi resmi gösterdi?', 2, 'Masada yemek yiyen bir tavşan ailesi.'],
 ['Gökyüzü pembe olunca ne söylüyordu?', 2, '"Güneş gidiyor."'],
 ['Atlas, arkadaşı Arda\'nın gözlerinden ne okudu?', 2, 'Arda\'nın oyun oynamak istediğini.'],
 ['Öğretmen "Okumak sadece harfleri bilmek değildir" derken ne anlatmak istiyor?', 3, 'Anladığımız her şeyi okuyabiliriz: resimleri, gökyüzünü, sesleri, yüzleri.'],
 ['Sen bugün etrafında harf olmadan neyi "okuyabilirsin"? Örnek ver.', 3, 'Kendi örneği; bir şeye bakıp ne anlama geldiğini açıklarsa tam puan (ör. kara bulut = yağmur gelecek).']
],
BK002: [ // Tıfıl Şerlok
 ['Tıfıl Şerlok gece yarısı pencereden nerede ışık gördü?', 2, 'Okulunda, kendi sınıfında.'],
 ['Ertesi gün akvaryumda ne değişmişti?', 2, 'Dört balık yerine beş balık vardı.'],
 ['Cem\'in notları neden işe yaramadı?', 2, 'Kol saati bir buçuk saat ileri gidiyordu, saatleri yanlış yazdı.'],
 ['Çocuklar neden öğretmenlerinin kaçırıldığını düşündüler?', 3, 'Işıklar, "KAÇAK" mesajı, yeni öğretmen ve yırtık kâğıttaki adres gibi ipuçlarını yanlış yorumladılar.'],
 ['Aslında "kaçak" ne demekti ve öğretmenin başına ne gelmişti?', 3, 'Evdeki su kaçağıydı (patlayan boru); öğretmen üşütüp rapor almıştı, kaçırılmamıştı.']
],
BK003: [ // Bay Pisboğaz
 ['Bay Pisboğaz yürüyüşte karşısına ne çıktı?', 2, 'Bir mağara (içinde kocaman bir merdiven vardı).'],
 ['Devin masasında hangi yiyecekler vardı?', 2, 'Yastık kadar sosisler, plaj topu kadar patatesler, kavun kadar bezelyeler.'],
 ['Dev, Bay Pisboğaz\'a nasıl bir ders verdi?', 2, 'Tabaktaki her şeyi ona yedirdi.'],
 ['Bay Pisboğaz neden "söz veriyorum" dedi?', 3, 'Çok fazla yediği için kendini çok kötü hissetti ve bir daha pisboğazlık yapmamak istedi.'],
 ['Bu hikâye bize ne anlatıyor?', 3, 'Aşırı yemek sağlığa zararlıdır; ölçülü olmak gerekir.']
],
BK004: [ // Çizgili
 ['Annesi ve babası Çizgili\'nin neyi yapmasına izin vermiyordu?', 2, 'Ormana tek başına gitmesine.'],
 ['Arılar Çizgili\'yi nereye kadar kovaladı?', 2, 'Nehre kadar.'],
 ['Çizgili mağara sandığı yer aslında neydi?', 2, 'Bir balinanın ağzı.'],
 ['Çizgili balinanın ağzından nasıl kurtuldu?', 3, 'Kuyruğuyla balinanın damağını gıdıkladı, balina hapşırınca havaya fırladı.'],
 ['Çizgili sonunda ne anladı?', 3, 'Annesiyle babasının onu korumak için izin vermediğini; sözlerini dinlemesi gerektiğini.']
],
BK005: [ // İşte Mert! Okul Konseri
 ['Mert seçmelere tek başına gitmek yerine ne yaptı?', 2, 'En yakın arkadaşı Beren\'den yanında durmasını istedi.'],
 ['Seçmelerde Mert\'e ne oldu?', 2, 'Çok gerildi, ağzını açtı ama sesi çıkmadı.'],
 ['Konserde Beren\'in sesi çıkmayınca Mert ne yaptı?', 2, 'Yanına geçti, mikrofonu tutup şarkıyı söylemeye başladı.'],
 ['Mert neden Beren\'e kötü sözler söyledi? Sonra ne yaptı?', 3, 'Kıskandı ve üzüldü; sonra hatasını anlayıp özür diledi.'],
 ['Mert, konserde Beren\'in ne hissettiğini neden çok iyi anladı?', 3, 'Çünkü seçmelerde aynı şeyi kendisi yaşamıştı.']
],
BK006: [ // Bir Kedi Daha
 ['Nazoşi Teyze\'nin evinde kaç kedi vardı?', 2, 'Elli.'],
 ['Nazoşi Teyze yeni bir kedi bulmak için ne hazırladı?', 2, 'Bir afiş (ilan) hazırlayıp mahalleye astı.'],
 ['Sonunda ağacın dibinde ne buldu?', 2, 'Bitkin, yalnız bir ördek.'],
 ['Nazoşi Teyze neden bir kedi daha istedi?', 3, 'Mutluydu ama başka birine yuva olmak, yardıma ihtiyacı olan birine bakmak istedi.'],
 ['Ördeğe "Senin adın kedi olsun" demesi ve gülümsemesi ne gösteriyor?', 3, 'Aradığı şeyin kedi değil, yardım edebileceği bir dost olduğunu; mutlu olduğunu (hiç gülmeyen biri gülümsedi).']
],
BK007: [ // Kaybolan Kurabiyeler
 ['Mutfakta kurabiyeleri kim pişiriyordu?', 2, 'Kutup ayısı Mörfi.'],
 ['Meri\'nin kaybolan eşyası neydi?', 2, 'Örgü şişleri.'],
 ['Kurabiyeleri kim aldı?', 2, 'En küçük mirket.'],
 ['Mirket dolabın üstüne nasıl çıktı? Bunu nereden öğrenmişti?', 3, 'Örgü şişini sırık gibi kullanıp atladı; televizyondaki sırıkla yüksek atlamadan.'],
 ['Mirket neden kurabiyeleri sakladı?', 3, 'Evde gizli işler yapılıyordu, kimse onlara bir şey söylemiyordu; dikkat çekmek istedi.']
],
BK008: [ // Pelin'in Dili Masaya Nasıl Yapıştı?
 ['Pelin masaya ne döktü?', 2, 'Gül reçeli.'],
 ['Pelin\'in dili neden masaya yapıştı?', 2, 'Masaya dökülen reçeli yaladı.'],
 ['Sınıfta arkadan kim itiraz etti?', 2, 'Ahmet Enes Pembeli (tahtayı göremiyordu).'],
 ['Pelin okula masayla gitmek zorunda kalınca neler yaşadı?', 3, 'Servise binemedi, masayı sürükleyerek yürüdü, derste ve teneffüste hiçbir şey yapamadı, mutsuz oldu.'],
 ['Hikâyenin sonunda ne oldu? Sence bu gerçek miydi?', 3, 'Pelin uyandı, dili serbestti; belki rüyaydı ama dilindeki sızı bunun gerçek olabileceğini düşündürüyor. Kendi gerekçesiyle cevap tam puan.']
],
BK009: [ // Sihirli Fasulye / Mavi Çakal
 ['Jack ineği neyle değiştirdi?', 2, 'Sihirli bir fasulye tohumuyla.'],
 ['Fasulye sırığının ucunda ne vardı?', 2, 'Bulutların üstünde, devin yaşadığı taştan büyük bir şato.'],
 ['Mavi Çakal hikâyesinde hayvanlara kendini kim olarak tanıttı?', 2, 'Uzak ülkelerden gelen yeni kralları olarak.'],
 ['Jack\'in annesi altınlara sevindiği hâlde neden korktu?', 3, 'Oğlu tehlikeli bir şey yapmıştı; çalışarak, tehlikeye girmeden kazanmalarını istedi.'],
 ['Aslan çakaldan neden şüphelendi ve gerçek nasıl ortaya çıktı?', 3, 'Güçlü bir kral kendi yiyeceğini bulurdu; çakal diğer çakallara uluyarak cevap verince tavşan gördü ve aslana anlattı.']
],
BK010: [ // Çizgi Roman Faresi
 ['Çizgi roman faresi nerede yaşamaktan bıkmıştı?', 2, 'Gazetenin sayfaları arasında.'],
 ['Diğer fareler ona hangi adı taktılar?', 2, 'Kim Bilir.'],
 ['Değirmende geceleyin karşısına kim çıktı?', 2, 'Bir çizgi roman kedisi.'],
 ['Diğer fareler neden onu değirmende tek başına bıraktılar?', 3, 'Onların dilinden konuşmuyor, farklı ses çıkarıyordu; onu tuhaf bulup aralarında istemediler.'],
 ['Fare ile kedi neden dost oldular?', 3, 'İkisi de hayal dünyasından geliyordu, aynı dili konuşuyordu ve ikisi de dışlanmıştı.']
],
BK015: [ // Para Nasıl Harcanır?
 ["Anne ve baba bir şey almadan önce hep ne diyor?", 2, "\"Bir kez daha düşünelim.\""],
 ["Baba, anneye sürpriz olarak ne aldı?", 2, "Kocaman bir buket çiçek."],
 ["Yerli ürün pazarındaki ürünleri kimler üretiyor?", 2, "Yakın çevredeki çiftçiler."],
 ["Anne ve baba neden bazen daha pahalı olan ürünü seçiyor?", 3, "Yalnız fiyata bakmıyorlar; ürünün kaliteli, sağlıklı ya da doğa dostu olması, çiftçilere ve ihtiyacı olanlara yardım etmesi de önemli. Bir neden söyleyip açıklarsa tam puan."],
 ["Kız önce çiçek almayı akıllıca bulmadı. Sonra fikri neden değişti?", 3, "Annesinin doğum gününde ne kadar mutlu olduğunu gördü; bazen sevdiğini mutlu etmek fiyattan daha önemlidir."]
],
BK016: [ // Robin Hood
 ["Robin Hood ve adamları hangi ormanda yaşıyordu?", 2, "Sherwood Ormanı'nda."],
 ["Okçuluk yarışmasının ödülü neydi?", 2, "Altın bir ok."],
 ["Değirmenci, Robin ve arkadaşlarının yüzüne ne fırlattı?", 2, "Un (bir avuç un)."],
 ["Şerif okçuluk yarışmasını aslında neden düzenledi? Planı neden işe yaramadı?", 3, "Robin'i yakalamak için tuzak kurdu; Robin dilenci kılığına girdiği için onu tanıyamadı, ödülü bile ona kendi eliyle verdi. İki bölümü de söylerse tam puan."],
 ["Robin zenginlerden çalıyordu ama halk onu neden kahraman sayıyordu? Sence doğru mu yapıyordu?", 3, "Aldıklarını fakirlere veriyor, çocuklara ve kadınlara zarar vermiyor, halkı ezen yöneticilere karşı çıkıyordu. \"Doğru\" ya da \"yanlış\" demesi fark etmez; nedenini açıklarsa tam puan."]
],
BK017: [ // Görünmez Uli
 ["Uli nelere bakıp onları saymayı severdi? İki örnek ver.", 2, "Pencereler, basamaklar, adımlar, kapılar, çiller. İki örnek tam puan, bir örnek 1 puan."],
 ["Sınıftaki çocuklar Uli'ye hangi adı taktılar?", 2, "Puhu (puhu kuşu)."],
 ["Sınıfa yeni gelen kızın adı neydi?", 2, "Uli (Ulrike)."],
 ["Kitabın adı neden \"Görünmez Uli\"? Uli gerçekten görünmez miydi?", 3, "Hayır. Kimse onunla konuşmuyor, ona bakmıyor, düştüğünde bile fark etmiyordu; kendini görünmez gibi hissediyordu."],
 ["Puhu kuşu kitabın sonunda neden kayboldu?", 3, "Kuş, Uli'nin korkusunu ve üzüntüsünü gösteriyordu; arkadaşları özür dileyip sınıf kurallar koyunca Uli artık yalnız ve korkmuş değildi. Kendi açıklaması mantıklıysa tam puan."]
],
BK018: [ // Bir Şeftali Bin Şeftali
 ["Pulat ile Sahibali şeftaliyi yedikten sonra çekirdeğini ne yaptılar?", 2, "Bağın bir köşesinde toprağa ektiler (gömdüler)."],
 ["Çocuklar fidanın yanına neden bir yılan gömdüler?", 2, "Toprağı güçlendirsin, ağaç büyüsün diye (gübre gibi)."],
 ["Kışın toprağın altında uyuyan çekirdeği kim uyandırdı?", 2, "Badem çiçeği (kokusuyla)."],
 ["Küçük şeftali ağacı neden bahçıvana hiç meyve vermiyor?", 3, "Onu Pulat ile Sahibali dikip büyüttü; şeftalilerin onların hakkı olduğunu düşünüyor. Bahçıvan emek vermedi, meyveler zengin ağaya gidecekti."],
 ["Kitabın adı neden \"Bir Şeftali Bin Şeftali\" olabilir?", 3, "Bir şeftalinin çekirdeğinden bir ağaç çıkar, o ağaç da binlerce şeftali verebilir. Ağaç da şeftalilerinin sayısını bine çıkarmak istiyordu. Kendi açıklaması mantıklıysa tam puan."]
],
BK019: [ // Bunun Adı Findel
 ["\"Findel\" ne demek?", 2, "Kalem."],
 ["Bayan Granger, \"findel\" diyen öğrencilere ne ceza verdi?", 2, "Dersten sonra okulda kalıp yüz kere \"Bu cezayı bir kalemle yazıyorum\" cümlesini yazmak."],
 ["Nick on yıl sonra Bayan Granger'a yılbaşında ne armağan etti?", 2, "Altın bir dolmakalem. (Onun adına kurulan burs vakfı da doğru sayılır.)"],
 ["Bayan Granger gerçekten findel sözcüğüne karşı mıydı? Bunu nereden anlıyoruz?", 3, "Hayır. Başta kızmıştı, ama sonra bilerek \"kötü adam\" oldu; savaş sözcüğün yayılmasına yardım etti. Mektubunda bunu anlatıyor. \"Hayır\" 1 puan, açıklaması 2 puan."],
 ["Nick öğle yemeği fikrini neden önce kimseye söylemedi?", 3, "Findel olayından sonra çekingen olmuştu; yine başının derde girmesinden, gazetelere çıkmaktan korktu."]
],
BK020: [ // Dedektif Zebra ve Kayıp Kurabiyelerin Gizemi
 ["Oyuncak evden ne kayboldu?", 2, "Marmelatlı kurabiyeler."],
 ["Elektrikli süpürge Vuvu gelirken Nokta nereye girdi?", 2, "Kırıntıların gittiği deliğe."],
 ["Kurabiyeleri kimler yemişti?", 2, "İki genç fare, Koko ve Jojo."],
 ["Nokta kırıntıları ve pati izlerini neden takip etti?", 3, "İzlerin onu kurabiyeleri alanlara götüreceğini düşündü. Kırıntılar kurabiyelerden dökülmüştü."],
 ["Dedektif Zebra kurabiyeleri yiyen farelerin yiyecek bulmasına neden yardım etti?", 3, "Fareler kışın yiyecek bulamadıkları için kurabiyeleri almıştı. Yiyecekleri olursa bunu bir daha yapmaları gerekmez."]
],
BK021: [ // Komik Hayvan İsimleri Bakanlığı
 ["Hayvanlar bakanlığa neden geliyor?", 2, "İsimlerini değiştirmek için."],
 ["Pencerenin arkasında hayvanlarla kim konuşuyor?", 2, "Sekreter Kuşu."],
 ["Yabanarısının ilk ismi neydi?", 2, "Aha Ha."],
 ["Yabanarısı “Ben bir Aha Ha'yım,” deyince ne oldu? Yabanarısı neden sinirlendi?", 3, "Herkes güldü. İsmi gülme sesine benzediği için kimse onu ciddiye almadı."],
 ["Komik isimli hayvanlar gülmeyeceklerine söz verdi ama yine güldü. Sence Püsküllü Halı Köpekbalığı ne hissetti? Neden?", 3, "Üzüldü ya da utandı. Derin bir iç çekti ve ona verilen söz tutulmadı. Duyguyu söyleyip nedenini açıklarsa tam puan."]
],
BK022: [ // Siyah Beyazlılar Kulübü
 ["Siyah Beyazlılar Kulübü'nün kapısında kimler bekliyordu?", 2, "Penguenler."],
 ["Züri'nin en yakın arkadaşının adı ne?", 2, "Babu."],
 ["Züri'nin herkesin geldiği yeni kulübünün adı neydi?", 2, "Kısalar ve Uzunlar Kulübü."],
 ["Kısalar ve Uzunlar Kulübü'ne neden herkes üye olabildi?", 3, "Çünkü herkes birine göre kısa ya da uzundur. Züri de kimseyi dışarıda bırakmak istemedi."],
 ["Züri o gece neden hiç uyuyamadı?", 3, "Kulübe alınmadığı için üzüldü, kendini dışlanmış hissetti. Arkadaşı içerideyken o yalnız kaldı."]
],
BK023: [ // Müzedeki Sandalye
 ["Hayri müzeye değil, nereye gitmek istiyordu?", 2, "Denize."],
 ["Hayri'nin en sevdiği renk hangisi?", 2, "Mavi."],
 ["Boş odada sandalyeden başka ne vardı?", 2, "Karmaşık görünen bir makine."],
 ["Müze rehberi Hayri'ye neden kızmadı, hatta onu tebrik etti?", 3, "Sanatçı otuz yıldır birinin sandalyeye oturmasını bekliyordu. Hayri sanat eserini bozmadı, onu tamamladı."],
 ["Hayri'nin sanat hakkındaki düşüncesi nasıl değişti?", 3, "Önce sanatın çok ciddi olduğunu sanıyordu. Sonra sanatın eğlenceli de olabileceğini, önemli olanın ne hissettirdiği olduğunu anladı."]
],
BK024: [ // Neşeli Günler İlkokulu: Dino Civcivi
 ["Kuluçka makinesinin içinde kaç yumurta vardı?", 2, "Dört."],
 ["Lili'nin babası kimdi?", 2, "Okulun müdürü Bay Elvis."],
 ["Çocuklar kütüphaneyi kurtarmak için ne yapıp satmayı planladı?", 2, "Kapkek."],
 ["Mor ve yeşil yumurta gerçekten bir dinozor yumurtası mıydı? Rengi neden değişmişti?", 3, "Hayır. Suzi yumurtaları çok sevdiği için onu kalemle süslemişti. Çocuk \"Evet, çünkü civciv kükredi, gözleri kırmızı parladı\" derse nedenini açıkladığı için bu da kabul edilir."],
 ["Lili kuralları çiğneyen çocukların arasında kendini neden iyi hissetti?", 3, "Müdürün kızı olduğu için kimsenin onunla arkadaş olmak istemeyeceğinden korkuyordu. O gün kendini onlardan biri gibi hissetti."]
],
BK025: [ // Bir Çorap
 ["Bir çorap kukla olunca ne yapabilir?", 2, "Seni eğlendirebilir."],
 ["Bir çorap bez olunca ne yapabilir?", 2, "Yerleri silebilir."],
 ["Eldiven olan çorap, kardan adamın burnuna ne takabilir?", 2, "Havuç."],
 ["Çorap gerçekten balık oldu mu? Çocuk ne yapıyor?", 3, "Hayır. Çocuk oyun oynuyor, hayal kuruyor."],
 ["Sen bir çorabı neye dönüştürürdün? Onunla ne yapardın?", 3, "Kitapta olmayan her fikir doğru. Ne yapacağını da anlatırsa tam puan."]
],
BK026: [ // Yerime Geç Ayı!
 ["Derin bir şey yapmak istemediğinde ne diye bağırır?", 2, "\"Dayanamıyorum!\""],
 ["Derin'in yerine kim geçiyor?", 2, "Ayı."],
 ["Babası öğle yemeği için masaya ne koydu?", 2, "Bir kâse yeşil salata."],
 ["Kitabın sonunda Ayı nereye gidiyor? Neden?", 3, "Uçağa binip uzaklara gidiyor. Derin'in istemediği işleri hep o yaptı ve artık dayanamadı."],
 ["Derin, Ayı'ya iyi davranıyor mu? Neden böyle düşünüyorsun?", 3, "Hayır; istemediği her işi ona yaptırıyor ve ona hiç sormuyor. \"Evet\" derse ve nedenini kitaptan açıklarsa bu da kabul edilir."]
],
BK027: [ // Annem, Ben ve Duygularımız
 ["Annenin başı bulutlu olunca neyi unutur?", 2, "Meyve saatini."],
 ["Annenin başı güneşliyken birlikte ne pişirirler?", 2, "Kurabiye."],
 ["Annesi çocuğa ne verdi?", 2, "Sihirli bir gözlük."],
 ["Annenin başında şimşekler çakınca anne ne hissediyor? Bunu nereden anladın?", 3, "Kızgın. Yüksek sesle ve dişlerini sıkarak konuşuyor, yalnız kalmak istiyor."],
 ["Kitap duyguları neden havaya benzetiyor olabilir?", 3, "Duygular da hava gibi değişir: Bulut gelir, geçer, sonra güneş açar. Kendi açıklaması mantıklıysa tam puan."]
],
BK028: [ // İyi Yürekli Dev Memo
 ["Memo'nun kravatı zürafa için ne oldu?", 2, "Atkı."],
 ["Fareler yeni ev olarak nereye yerleşti?", 2, "Memo'nun ayakkabısının içine."],
 ["Hayvanlar Memo'ya hediye olarak ne verdi?", 2, "Kâğıttan bir taç ve bir kart. Birini söylemesi yeter."],
 ["Memo giysilerini verirken neden hep \"Zaten...\" diye başlıyor?", 3, "Hayvanlar üzülmesin, hediyeyi rahatça alsın diye. Onlara giysisine ihtiyacı yokmuş gibi söylüyor."],
 ["Memo başta kentin en yakışıklı devi olmak istiyordu. Sonunda onu mutlu eden ne oldu?", 3, "Güzel giysiler değil; yardım etmek, hayvanların onu sevmesi ve rahat olmak. Birini nedeniyle açıklarsa tam puan."]
],
BK029: [ // Safari Park'ta Dev Pancar Çılgınlığı
 ["Parkın yakında kapatılacağını kim söyledi?", 2, "Penguen."],
 ["Hayvanlar bitkileri büyütmek için ne kullandı?", 2, "Gübre (kendi kakaları)."],
 ["Zebra pancarı yiyince ne renk oldu?", 2, "Mor."],
 ["Zebra dev pancarı neden yemeye karar verdi?", 3, "Pancar o kadar büyüdü ki parkta ziyaretçilere yer kalmadı. Yer açmak istedi."],
 ["Zebra ile Penguen birbirinden nasıl farklı?", 3, "Zebra umutlu, kararlı ve yeni şeyler deniyor. Penguen hiçbir şeyin işe yaramayacağını düşünüyor, hep karşı çıkıyor."]
],
BK030: [ // Neşeli Günler İlkokulu: Teneffüs Tavşanları
 ["Çocuklar çimenlikte ilk önce kaç tavşan gördü?", 2, "Dört."],
 ["Özel misafir Bay Pavıl öğretmenler odasında ne yiyordu?", 2, "Sandviç."],
 ["Bay Elvis arabasına götürdüğü tavşana hangi adı verdi?", 2, "Hophop."],
 ["Emma öğretmen neden ellerini tuhaf hareket ettiriyor ve kalemlerini düşürüyordu? Çocuklar ne sandı?", 3, "Gergindi, çünkü bir okul müfettişi dersini izliyordu. Çocuklar el dansı yaptığını, yetenek yarışması için seçmelere katıldığını sandı."],
 ["Çocuklar Bayan Stella'nın neden cadı olduğunu düşündü? Sence haklılar mıydı?", 3, "Uzun siyah kıyafeti, ürkütücü hali ve Bobi'nin birden çok iyi çalması yüzünden. Gerçekte o bir keman öğretmeni, Bobi de çok yetenekli. \"Haklılardı, gizli kapı vardı\" derse ve nedenini açıklarsa bu da kabul edilir."]
],
BK031: [ // Neşeli Günler İlkokulu: Spor Şenliği Tavuğu
 ["Fotoğraf çekilirken tavuk ne diye bağırdı?", 2, "\"Gıdaaak!\""],
 ["Karıncaları sonunda nerede buldular?", 2, "Anne-Marie'nin beslenme çantasının içinde."],
 ["Yeşil \"slime\" aslında neydi?", 2, "Krema."],
 ["Tavuk sence neden koştu? Gerçekten yarışı kazanmak istiyor muydu?", 3, "O gün çocuklar ne yaptıysa taklit etti: esnedi, dans etti, zıpladı. Onlar koşunca o da koşmuş olabilir. \"Yumurtalarını geri istiyordu\" ya da \"kazanmak istedi\" derse ve nedenini açıklarsa bu da kabul edilir."],
 ["Anne-Marie camın arkasından bağıran arkadaşlarını neden duymadı? Arkadaşları ne sandı?", 3, "Kulağında kulaklık vardı. Arkadaşları onun kraliçe karınca olduğunu, artık kulaklarını kullanmadığını sandı."]
],
BK032: [ // Çekilin, Ben Okurum!
 ["Benekli Fil'in büyükannesinin adı ne?", 2, "Çizgisiz."],
 ["Ahtapot Çillipot aynı anda kaç kitap okuyabiliyor?", 2, "Sekiz."],
 ["Koala Ko geceleri kitap okumak için nereye gidiyor?", 2, "Bahçedeki çadıra."],
 ["Bilmiş Baykuş, Guguk'un yanında kitabı neden anlatamadı?", 3, "Çünkü o kitabı okumamıştı. Karşısında kitabı gerçekten okumuş biri vardı, yalanı ortaya çıkacaktı."],
 ["Çita Kita okuma yarışında önce çok gergindi. Sonra neden rahatladı?", 3, "Görevlinin kitabı keyifle okuduğunu gördü. Hep kazanmak ve acele etmek zorunda olmadığını, okumanın tadını çıkarabileceğini anladı."]
],
BK013: [ // Şifayı Kaptık Hastanesi
 ["Babaanne kaç ülke gezmişti?", 2, "162."],
 ["Babaanne Zeynoş'a hangi hediyeyi getirdi?", 2, "Pembe bir oyuncak ahtapot."],
 ["Babaannenin en sevdiği, teki kaybolan çorabın deseni neydi?", 2, "Zebra deseni."],
 ["Ezgiş dalı ilk gördüğünde neden üzüldü? Sonunda dal hakkında ne düşündü?", 3, "Güzel, özel bir oyuncak bekliyordu; dal sıradan göründü. Sonunda dalın hayal gücüyle binlerce şeye dönüşebileceğini anladı."],
 ["“Bir çorap, sadece bir çorap değildir.” Sence babaanne bu sözle ne demek istiyor?", 3, "Küçük ve sıradan görünen bir şeyin de hikâyesi vardır; küçük şeylerle büyük işler başarılabilir. Nedenini açıklayan benzer cevaplar kabul edilir."]
],
BK033: [ // Dünyanın En Korkak Hayvanı
 ["Yavru Vombat korkunca ona ne oluyor?", 2, "Bayılıyor."],
 ["Yavru Vombat ilk deneyinde balonu ne ile patlattı?", 2, "Portakal kabuğu ile (kabuktan çıkan damlalarla)."],
 ["Yavru Aslan'ın ağaçta kaldığını Yavru Vombat'a kim haber verdi?", 2, "Arkadaşı Kirpicik."],
 ["Kirpicik, aslanın korkmasına pek üzülmemişti. Yavru Vombat neden yine de yardım etti?", 3, "Herkes zorda kalabilir. Yardım etmezse, onunla alay eden aslan gibi davranmış olacağını düşündü."],
 ["Aslan sonunda Yavru Vombat'a neden “korkak değilsin” dedi? Sence bayılan biri cesur olabilir mi?", 3, "Çünkü kimse yardım etmezken o bir çözüm buldu. Cesaret hiç korkmamak değil, korksan da denemektir. Nedenini açıklayan her cevap kabul edilir."]
],
BK034: [ // Kankalar Sahilde
 ["İki arkadaşı plaja kim getirdi?", 2, "Aylin'in annesi."],
 ["Aylin'in “deniz canavarı” sandığı şey aslında neydi?", 2, "Üzeri deniz yosunuyla kaplı Aykut."],
 ["İpek yerden aldığı çubukla neyi dürtmek istedi?", 2, "Denizyıldızını."],
 ["Aykut neden “Kovalamak yok! Dürtmek yok! Fırlatmak yok!” dedi?", 3, "Deniz hayvanlarının canı yanmasın, korkmasınlar diye. Onları izlemeyi ve çizmeyi seviyor."],
 ["Aylin, Ozan ve İpek'le eğlendi ama yine Aykut'la yürümeyi seçti. Sence neden?", 3, "Ozan ve İpek eğlenceliydi ama onu yordu. Aykut onun en yakın arkadaşı; yanında rahat ediyor. Nedenini açıklayan benzer cevaplar kabul edilir."]
],
BK035: [ // Denizin Derinlikleri
 ["Derin ve Deniz'in balıklarının adları ne?", 2, "Pol ve Ponponpoli."],
 ["Gizemli Kapı kızlara kaç cevap hakkı verdi?", 2, "Üç."],
 ["Kızlar Işık Kristali'ni gölün içinde neyin içinde buldu?", 2, "Dev bir istiridyenin içinde."],
 ["Bilmecenin doğru cevabı neydi? Derin ilk iki hakkı neden kaybetti?", 3, "Cevap “Akvaryum”. Derin acele etti ve kardeşini dinlemedi; Deniz akrebin suda yaşamadığını fark etmişti."],
 ["Kızlar Gölge Mağarası'ndan nasıl çıkabildi?", 3, "Yalnız olmadıklarını, birbirlerine güvendiklerini hatırladılar. Korktuklarını kabul ettiler ve gölgeleriyle yüzleştiler."]
],
BK036: [ // Çekilin, Ben Yazarım!
 ["Cüce Ahtapot'un yarışmada kazanacağı ödül neydi?", 2, "1000 kitap."],
 ["Flamingo'nun bisikleti ne renkti?", 2, "Kırmızı."],
 ["Kakapu müzeye hangi kitabını bağışladı?", 2, "“Kayıp Papağan'ın Sırrı”."],
 ["Öykü yarışmasına gelenlerden neden sadece Cüce Ahtapot kazanabildi?", 3, "Ötekiler Deniz İneği'nin yemeğini bitirmesini beklemeden döndü. O sabretti, beklerken kitap okudu."],
 ["Papuçgaga neden güzel bir bahçede değil de bataklıkta yazmayı seviyor?", 3, "Herkesin çirkin bulduğu yerde güzellikleri fark ediyor, ilhamı kendisi arıyor. Orada rahat hissediyor."]
],
BK037: [ // Balıkların Rüyası
 ["Aycan'ın kuşunun adı neydi?", 2, "Maviş."],
 ["Dedesinin Ahmet'e aldığı kaleci eldivenleri ne renkti?", 2, "Lacivert (parmak uçlarında sarı çizgiler vardı)."],
 ["Finalde, top çizgiyi geçecekken topu kim uzaklaştırdı?", 2, "Arda."],
 ["Yarı finalde Ahmet kaleye dönmekten korktu. Dedesi telefonda ona nasıl yardım etti?", 3, "Kendisinin de bazen korktuğunu söyledi, onu zorlamadı, telefonu kapatmadı. Ahmet yalnız olmadığını hissetti."],
 ["“Bence balığın evi, sesinin duyulduğu yerdir.” Ahmet bu sözle ne demek istiyor?", 3, "Ev sadece bir bina değildir; seni duyan, seven insanların yanıdır. Nedenini açıklayan benzer cevaplar kabul edilir."]
],
BK038: [ // İşte Mert! Haftanın Yıldızı
 ["Haftanın Yıldızı seçilen çocuk kim?", 2, "Mert."],
 ["Okula gelen ünlü kişi Tolga Küçük'ün işi ne?", 2, "Futbolcu."],
 ["Mert'in köpeğinin adı ne?", 2, "Kırpık."],
 ["Mert neden sahneye kendisi çıkmak yerine Ahmet'in çıkmasını istedi?", 3, "Ahmet'in köpeği hastaydı ve çok üzgündü. Mert onu neşelendirmek istedi."],
 ["Mert sahnede “Kolga Tüçük” deyince ünlü futbolcu kızdı mı? Neden “Ert Merdal” dedi?", 3, "Kızmadı, güldü. Mert utanmasın diye o da şaka yapıp Mert'in adını karıştırdı."]
],
BK039: [ // İşte Mert! Mert'in Cesareti
 ["Mert ile Beren köprüyü ne ile yaptı?", 2, "Tahta bir kalas ile."],
 ["Mert düşmeden hemen önce onu ne ürküttü?", 2, "Kanatlarını çırpan tavuk."],
 ["Hemşire, cesur olduğu için Mert'e ne ikram etti?", 2, "Bir lolipop."],
 ["Mert canı çok yandığı hâlde neden ağlamadı?", 3, "Ağlarsa Beren onun cesur olmadığını düşünür diye korktu."],
 ["Sence Mert'in en cesur davranışı hangisiydi: köprüye çıkmak mı, korktuğunu söylemek mi? Neden?", 3, "Korktuğunu söylemek ve tehlikeli şeye “Hayır” demek. Nedenini açıklayan her cevap kabul edilir."]
],
BK040: [ // Neşeli Günler İlkokulu: Havuzdaki Köpekbalığı
 ["Mavin havuzdan çıkınca onu neyin ısırdığını söyledi?", 2, "Bir köpekbalığının."],
 ["Sebze bahçesindeki kemikleri oraya kim gömmüştü?", 2, "Küçük köpek Rita."],
 ["Kayra paraşüt oyununda nereye saklanmıştı?", 2, "Ara öğün masasının altına."],
 ["Anlatan çocuk suda yüzen yara bandını neden piranha sandı?", 3, "Herkes piranhalardan korkuyordu. Yara bandı da kahverengi ve biraz kırmızıydı, İrfan'ın gösterdiği piranha resmine benziyordu."],
 ["Anlatan çocuk Kayra'ya nasıl iyi bir arkadaş oldu?", 3, "Kayra'nın paraşütten korktuğunu kimseye söylemedi, sırrını tuttu. Şimdi de görünmez olmuş gibi oyun oynuyorlar."]
],
BK041: [ // Nohut Adam
 ["Nohut Adam dükkânında ne yapıyor?", 2, "Şapka tasarlıyor."],
 ["Nohut Adam'ın en yakın dostunun adı ne?", 2, "Uzunçorap."],
 ["Uzunçorap'ın saçları neden döküldü?", 2, "Saçına toka olarak taktığı mantarlar zararlıydı."],
 ["Nohut Adam en güzel şapkasını neden kendisi takmadı da Uzunçorap'a verdi?", 3, "Dostu saçları döküldüğü için çok üzgündü. Nohut Adam için arkadaşını mutlu etmek, herkesin beğenisini kazanmaktan daha önemliydi."],
 ["Dükkândaki tabelada “Umutlu ol, umut ol!” yazıyor. Nohut Adam kime, nasıl umut oldu?", 3, "Uzunçorap'a şapkasını vererek; saçları dökülen orman halkına, ona kötü davrandıkları hâlde yardım ederek. Kitaptan örnek veren her cevap kabul edilir."]
],
BK042: [ // Neşeli Günler İlkokulu: Süper Köpek
 ["Suzi Dion Süper Köpek'e yemesi için ne verdi?", 2, "Peynirli sandviçini."],
 ["Okuldaki gizemli püre aslında neyden yapılmıştı?", 2, "Patates tozundan."],
 ["Suzi Dion yumurtasına hangi adı vermişti?", 2, "Tarzçor."],
 ["Çocuklar Barni'nin sırtındaki plastik torbayı neden pelerin sandı?", 3, "Onun uçabilen bir süper köpek olduğuna inanıyorlardı. Torba da rüzgârda pelerin gibi savruluyordu."],
 ["Sunita gözlükleri takınca neden kendini hasta hissetti? Çocuklar ne sandı?", 3, "Finola'nın gözlük numarası Sunita'nın gözleri için çok yüksekti. Çocuklar ise onu gizemli pürenin hasta ettiğini sandı."]
],
BK043: [ // Neşeli Günler İlkokulu: Sihirli Hamster
 ["Sınıfın hamsterına hangi isim verildi?", 2, "Mantı."],
 ["Eva yanlışlıkla ne yuttu?", 2, "Büyük bir sinek."],
 ["Teo'nun çantasından gelen bip sesleri aslında neyin sesiydi?", 2, "Cep telefonunun."],
 ["Mantı Sunita'yı neden ısırdı?", 3, "Sunita onu baş aşağı tutup kafasını sıkmıştı. Mantı da çok korkmuştu."],
 ["Çocuklar Eva'nın kurbağaya dönüştüğünü sandı. Eva aslında neden o kadar hareketliydi?", 3, "Çok fazla şeker yemişti: reçelli sandviç, çikolatalı bisküvi, kek ve reçel."]
],
BK044: [ // Cin Ali'nin Topu
 ["Cin Ali'ye topu kim aldı?", 2, "Babası."],
 ["Top nereye kaçtı?", 2, "Bahçeye."],
 ["Ağaçta elmalardan başka ne vardı?", 2, "Küçük bir kuş."],
 ["Küçük kuş neden uçup gitti?", 3, "Çocuklar koşarak ağacın yanına gelince ürktü."],
 ["Cin Ali iyi bir arkadaş mı? Nereden anladın?", 3, "Evet. Topuyla herkesi oynattı, arkadaşlarına elma verdi."]
],
BK046: [ // Cin Ali ile Berber Fil
 ["Babası kaç bilet aldı?", 2, "Beş."],
 ["Fil usturayı neresiyle tuttu?", 2, "Hortumuyla."],
 ["Ayı neyin üzerine çıktı?", 2, "Büyük bir topun."],
 ["Babası neden tam beş bilet aldı?", 3, "Cin Ali, Suna, ablaları, anneleri ve kendisi için. Hepsi beraber gidecekti."],
 ["Seyirciler neden kahkahalarla güldü?", 3, "Fil, sabunlu suyu adamın başından aşağı döktü. Adam bembeyaz oldu."]
],
BK047: [ // Bay Kocaburun
 ["Bay Kocaburun hangi köyde yaşıyordu?", 2, "Bücürköy'de."],
 ["Bay Fırça boyayınca Bay Kocaburun'un burnu hangi renk oldu?", 2, "Kırmızı."],
 ["Bay Çekiç ne iş yapıyordu?", 2, "Marangozdu."],
 ["Köylüler “Çok özür dilerim!” derken gerçekten üzgün müydü? Nereden anladın?", 3, "Hayır. Bunu birlikte planlamışlardı, için için gülüyorlardı."],
 ["Bay Kocaburun ormanda neden ağacın arkasına bakmaktan vazgeçti?", 3, "Daha önce başına gelenleri hatırladı. Burnu yine acısın istemedi."]
],
BK048: [ // Küçük Bayan Aceleci
 ["Küçük Bayan Aceleci her sabah saat kaçta uyanırdı?", 2, "Üçte."],
 ["Bay Güçlü ona ne getirdi?", 2, "Yetmiş iki yumurta."],
 ["Bay Saçma ona neye ihtiyacı olduğunu söyledi?", 2, "Tatile."],
 ["Küçük Bayan Aceleci neden her seferinde güm diye düştü?", 3, "“Dinlenmelisin” ya da “tatil” sözünü duydu. Çalışmayı çok sevdiği için dinlenmek ona felaket gibi geldi."],
 ["Tatile hazırlanırken gerçekten dinlendi mi? Nereden anladın?", 3, "Hayır. Bütün hafta planladı, alışveriş yaptı, bavul hazırladı, koşturdu."]
],
BK045: [ // Cin Ali'nin Topacı
 ["Cin Ali'ye topacı kim aldı?", 2, "Dayısı."],
 ["Oyunda ilk kim yoruldu?", 2, "Kaya."],
 ["Çetin'le ağabeyini pencereden kim çağırdı?", 2, "Halası."],
 ["Cin Ali topacını döndürmek için neden düz ve temiz bir yer aradı?", 3, "Topaç düz yerde daha iyi döner, taşlı yerde düşer."],
 ["Kaya, Can ve Çetin neden evlerine gidip topaçlarını getirdi?", 3, "Cin Ali'yi oynarken gördüler, onunla birlikte oynamak istediler."]
],
BK049: [ // Cin Ali'nin Atı
 ["Cin Ali'ye atı kim aldı?", 2, "Babası."],
 ["At kovadan ne içti?", 2, "Su."],
 ["Arabaya ilk binen iki çocuk kimdi?", 2, "Suna ve Can."],
 ["Ayşe ile Gül neden arabaya el salladı?", 3, "Arabayı gördüler, sevindiler ve selam vermek istediler."],
 ["Çocuklar sonunda ata neden ot ve su verdi?", 3, "At arabayı çekti, yoruldu ve acıktı. Çocuklar atı çok sevdi, ona iyi baktılar."]
],
BK050: [ // Cin Ali'nin Karagözlü Kuzusu
 ["Cin Ali'ye kuzuyu kim verdi?", 2, "Halası."],
 ["Cin Ali kuzunun boynuna ne bağladı?", 2, "Bir ip."],
 ["Çoban ne çalıyordu?", 2, "Kaval."],
 ["Cin Ali kuzusuna neden Karagözlü adını verdi?", 3, "Kuzunun gözleri kapkaraydı."],
 ["Kuzu neden Cin Ali'nin yanından kalkıp koştu?", 3, "Annesinin sesini duydu, onu özlemişti ve karnı acıkmıştı."]
],
BK051: [ // Cin Ali'nin Oyuncakları
 ["Cin Alilere halasıyla birlikte kim geldi?", 2, "Ömer, halasının küçük oğlu."],
 ["Oyuncaklar nerenin içindeydi?", 2, "Sandığın."],
 ["Çocuklar gemiyi nereye bıraktı?", 2, "Havuza."],
 ["Cin Ali halasının eline neden kolonya döktü?", 3, "Halası misafirdi. Bizde misafire kolonya ikram edilir."],
 ["Cin Ali misafirini mutlu etmek için ne yaptı?", 3, "Ömer'i bahçeye çıkardı ve bütün oyuncaklarını onunla paylaştı."]
],
BK052: [ // Cin Ali Okula Başlıyor
 ["Cin Ali'nin ablası hangi okulda okuyordu?", 2, "Atatürk İlkokulu'nda."],
 ["Babası çantayla birlikte ne aldı?", 2, "Defter, kalem ve silgi."],
 ["Cin Ali'nin öğretmeninin adı neydi?", 2, "Gülşen Hanım."],
 ["Cin Ali o gece neden uyuyamadı?", 3, "Ertesi gün okula yazılacaktı, çok sevinçli ve heyecanlıydı."],
 ["Cin Ali “Okuyup Atatürk olacağım.” derken ne demek istedi?", 3, "Çok çalışıp Atatürk gibi büyük işler yapan bir insan olmak istiyordu."]
],
BK053: [ // Cin Ali Okulda
 ["Öğretmen her gün birinci dersten önce ne yapıyor?", 2, "Temizlik yoklaması."],
 ["Okumayı öğrenince öğretmeni Cin Ali'ye ne taktı?", 2, "Kurdele."],
 ["“Tazı tavşan” oyununda tavşan kimdi?", 2, "Cin Ali."],
 ["Cin Ali neden herkesten önce okumayı öğrendi?", 3, "Oyuncaklarındaki ve kartlarındaki yazıları oynarken okudu, yani her gün oynayarak çalıştı."],
 ["Cin Ali'nin temizliğe önem verdiğini nereden anlıyoruz?", 3, "Ellerini ve yüzünü yıkıyor, tırnaklarını kesiyor, temiz mendil ve yakayla okula geliyor."]
],
BK054: [ // Cin Ali Çocuk Bahçesinde
 ["Annesi çocukları her hafta hangi gün çocuk bahçesine götürürdü?", 2, "Çarşamba günü."],
 ["Bahçenin kapısındaki simitçiden ne aldılar?", 2, "Birer tane simit."],
 ["Mehmet ile Cin Ali kum havuzunda ayaklarını neyle örttüler?", 2, "Kumla."],
 ["Teyzesi çocuk bahçesine gitmelerine neden izin verdi?", 3, "Yolun kenarından yürüyeceklerine ve yaramazlık yapmayacaklarına söz verdiler, yanlarında Selma ablaları da vardı."],
 ["Tek kişilik salıncaklarda çocuklar nasıl anlaştı?", 3, "Sırayla bindiler: önce ikisi bindi, ötekiler salladı; sonra yer değiştirdiler."]
],
BK055: [ // Cin Ali Kır Gezisinde
 ["Kır gezisi hangi gün yapıldı?", 2, "Çarşamba günü."],
 ["Nuri topu tutarken ayağı neye takıldı?", 2, "Taşa."],
 ["Kaplumbağa çocuklardan korkunca ne yaptı?", 2, "Başını kabuğunun içine çekti."],
 ["Nuri düşünce Cin Ali nasıl bir arkadaş olduğunu gösterdi?", 3, "Yardımsever bir arkadaş olduğunu; koşup Nuri'yi yerden kaldırdı."],
 ["Kaplumbağa neden sonra yeniden yürümeye başladı?", 3, "Çocuklar ona zarar vermedi, korkusu geçti."]
],
BK056: [ // Bay Unutkan
 ["Bay Unutkan yanlışlıkla nereye girdi?", 2, "Gardırobun içine."],
 ["Bay Unutkan postaneden ne alacaktı?", 2, "Pul."],
 ["Yolun ortasında hangi hayvan vardı?", 2, "Koyun."],
 ["Bay Unutkan mesajı neden durmadan tekrar etti?", 3, "Unutmaktan korkuyordu, aklında tutmaya çalışıyordu."],
 ["Bay Çiftçi neden “Bence asıl şu an sen bir pancarsın!” dedi?", 3, "Bay Unutkan utandı ve yüzü pancar gibi kıpkırmızı oldu. Bay Çiftçi şaka yaptı."]
],
BK057: [ // Küçük Bayan Bilge
 ["Küçük Bayan Pisboğaz ne taşıyordu?", 2, "Pembe kremalı kocaman bir pasta."],
 ["Bay Haylaz'ın paketinden ne çıktı?", 2, "Hapşırtma tozu."],
 ["Bay Saçma'nın uçağı aslında neydi?", 2, "Bir kapı paspası."],
 ["Küçük Bayan Bilge cumartesi günü neden üzgündü?", 3, "Her şeye hayır diyordu, hiç arkadaşı kalmayacak diye korktu."],
 ["Bay Saçma'nın uçağına binmek neden tehlikeli değildi?", 3, "Kanadı, motoru ve tekerleği yoktu, sadece bir paspastı; yani uçamazdı."]
],
BK058: [ // Küçük Bayan İnatçı
 ["Küçük Bayan İnatçı ne pişirmek istiyordu?", 2, "Omlet."],
 ["Otobüs onu nereye götürdü?", 2, "Soğukdiyar'a."],
 ["Karların arasından çıkıp onu kim uyardı?", 2, "Bir solucan."],
 ["Küçük Bayan İnatçı kayıp düşünce neden “Bu çok eğlenceliydi!” dedi?", 3, "İnatçıydı, yanıldığını kabul etmek istemedi."],
 ["“Ben asla üşütmem!” dedi ama aslında ne oldu? Nereden anladın?", 3, "Üşüttü, çünkü durmadan hapşırıyordu."]
],
BK059: [ // Şu Yaramaz Tavşanlar
 ["Tavşan komşu Koca Ayı'dan ilk önce ne istedi?", 2, "Bal."],
 ["Koca Ayı çayına kaç kaşık bal ekledi?", 2, "On kaşık."],
 ["Kapıya bırakılan sepette pastadan başka neler vardı?", 2, "Odun, kitap ve bir not."],
 ["Koca Ayı “Bende hiç bal yok” derken doğru mu söylüyordu? Nereden anladın?", 3, "Hayır. Hemen sonra çayına on kaşık bal koydu."],
 ["Koca Ayı o gece neden uyuyamadı?", 3, "Tavşanların iyiliği onu düşündürdü, yalnız olduğunu ilk kez hissetti."]
],
BK060: [ // Sihirli Dokunuş
 ["Nejla'nın köpeğinin adı ne?", 2, "Leydi."],
 ["Leydi arabanın nesini yırttı?", 2, "Brandasını, yani örtüsünü."],
 ["Nejla ile Memo sözlükte hangi komik kelimeyi buldu?", 2, "Püskürük."],
 ["Memo brandaları neden değiştirdi?", 3, "Leydi gönderilmesin diye. Ona bir gün dokunmayı çok istiyordu, Nejla'yı da korudu."],
 ["Nejla'nın Memo hakkındaki düşüncesi nasıl değişti?", 3, "Önce onu hantal ve sıkıcı sanıyordu. Tanıyınca meraklı, bilgili ve çok cesur olduğunu anladı."]
],
BK061: [ // Hıhıcık
 ["Anne ve babası Hıhıcık'a hangi iki harfi öğretmişti?", 2, "I ve H."],
 ["Hıhıcık uykuyla ilgili kelimeleri nereye sakladı?", 2, "Yastığının altına."],
 ["Hıhıcık kelime çuvalını mutfağa kadar neyle taşıdı?", 2, "Büyük oyuncak kamyonuyla."],
 ["Öğretmen “doksan dokuz, yüz” deyince Hıhıcık neden “Nerede yüzeyim?” diye sordu?", 3, "Yüz kelimesini sayı değil, suda yüzmek sandı."],
 ["Hıhıcık kelimeleri neden anne ve babasının üstüne attı?", 3, "Onların da konuşmasını istiyordu. Parkta babasıyla konuşan küçük kızı görünce aklına bu fikir geldi."]
],
BK062: [ // Pekicik
 ["Bu hikâyeyi anlatan kadının mesleği ne?", 2, "Gazeteci."],
 ["Pekicik doğduğu gün iş yerindeki arkadaşlar ne göndermişti?", 2, "Bir çiçek: küçük bir devetabanı."],
 ["Babası Pekicik'ten hangi resmi yapmasını istedi?", 2, "Doğa resmi: iki dağ, bir güneş, beş kuş, inekler ve çiçekler."],
 ["“Brokoli mi yemek istersin yoksa brokoli mi?” Bu soruda neden gerçek bir seçim yok?", 3, "İki seçenek de aynı; Pekicik ne seçerse seçsin brokoli yiyecek."],
 ["Sonunda Pekicik değişti mi? Nereden anladın?", 3, "Evet. “Hayır, yemeyeceğim!” diye bağırdı ve panayırda öteki çocuklarla oynadı."]
],
BK063: [ // Sevgi Masalı
 ["Kuş, prensesin nesini istedi?", 2, "Uykusunu."],
 ["Koçali kız kardeşine hangi adı verdi?", 2, "Lale."],
 ["Yedi kardeş kılıçla neyi ikiye böldü?", 2, "Bir örsü."],
 ["Çoban aslında kimdi? Nereden anladın?", 3, "Koçali'ydi. Prensesin başından geçenleri biliyordu, sonunda “Beni bu saraydan kovan padişah baban” dedi."],
 ["Prenses masalın başından sonuna nasıl değişti?", 3, "Önce kibirliydi, herkesi küçük görüyordu. Sonunda sevmeyi öğrendi, halkın arasında yaşamak istedi."]
],
BK064: [ // Üç Huysuz Keçi
 ["Köprünün altında kim yaşarmış?", 2, "Bir trol."],
 ["Keçiler dağdaki otlaklara neden gitmek istemiş?", 2, "Karınlarını doyurmak, otlanmak için."],
 ["Büyük keçi trole neyle toslamış?", 2, "Boynuzlarıyla."],
 ["Trol küçük keçiyi neden yemeden bırakmış?", 3, "Daha büyük bir keçi gelecek diye bekledi, daha çok yemek istedi."],
 ["Küçük ve ortanca keçi trolü nasıl kandırmış?", 3, "“Arkamdan gelen ağabeyim benden daha büyük” diyerek."]
],
BK065: [ // Mülteci Kimdir?
 ["Ayla'nın ülkesi neresi?", 2, "Suriye."],
 ["Mülteciler yeni bir ülke bulana kadar nerede kalıyor?", 2, "Kamplarda."],
 ["Majid en çok hangi oyunu sever?", 2, "Top oynamayı, yani futbolu."],
 ["İnsanlar evlerini ve ülkelerini neden bırakıp gitti? İki neden söyle.", 3, "Savaş vardı, tehlikedeydiler; bazılarının dini, fikri ya da farklılığı kabul edilmedi."],
 ["Yazar neden iki kez “tıpkı senin ve benim gibi” diyor?", 3, "Mültecilerin de bizim gibi insanlar olduğunu anlatmak için: okula gitmek, arkadaş bulmak, oynamak istiyorlar."]
],
BK066: [ // Tıfıl Şerlok: Kayıp Patateslerin Gizemi
 ["Torba patlayınca patatesler nereye yuvarlandı?", 2, "Merdivenden aşağı."],
 ["Yerde bulunan çantanın üzerinde hangi harfler vardı?", 2, "A ve L."],
 ["Son patatesi kim buldu?", 2, "Bıdık."],
 ["İki adamın kapıyı açamadığını Tıfıl Şerlok nasıl anladı?", 3, "Kapının önünde iki farklı ayak izi vardı ama üst köşedeki örümcek ağı bozulmamıştı."],
 ["Aykut Bey aslında hırsız mıydı? Nereden anladın?", 3, "Hayır. Apartmana yeni taşınmıştı; deposunun anahtarı uymamıştı ve kaybettiği çantasını arıyordu."]
],
BK067: [ // Tıfıl Şerlok: Gizli Hayran
 ["Tıfıl Şerlok paspasın üzerinde ne buldu?", 2, "Bir hediye paketi. İçinden ahududulu pasta çıktı."],
 ["İkinci adres aslında neresiydi?", 2, "İtfaiye istasyonu."],
 ["Üçüncü pastayı hangi hayvan yedi?", 2, "Su aygırı."],
 ["Gizli hayran kimdi? Çocuklar bunu nasıl anladı?", 3, "Ella. Adreslerdeki hataları yan yana koyunca “adım ella” yazısı çıktı."],
 ["Ella neden böyle bir oyun hazırladı?", 3, "Tıfıl Şerlok dedektifliği çok seviyordu; onu sevindirmek istedi."]
],
BK068: [ // Tıfıl Şerlok: Yaz Kampı Macerası
 ["Cem yelken yapmayı kimden öğrendi?", 2, "Babasından."],
 ["Gece yarısı binada dolaşan kişi kimdi?", 2, "Lale Öğretmen."],
 ["Çocuklar yolu bulmak için gökyüzünde neyi aradı?", 2, "Büyük Ayı Takımyıldızı'nı."],
 ["“İsmi lazım değil” aslında neydi? Denizciler ona neden böyle diyordu?", 3, "Tavşandı. Denizciler adını söylemenin uğursuzluk getireceğine inanıyordu."],
 ["Bella neden Kakao'yu herkesten sakladı?", 3, "Kampa gizlice getirmişti, çünkü evde kalırsa çok mutsuz olacağını düşündü."]
],
BK069: [ // Tıfıl Şerlok: Londra Macerası
 ["Cem bit pazarından ne satın aldı?", 2, "Bir düdük."],
 ["Kayıp kuzgunun adı neydi?", 2, "Roki (Rocky)."],
 ["Bella kuş evlerinin önüne ne serpti?", 2, "Kekikli cips."],
 ["Sarışın çocuk kimdi? Kuzgunu neden bu kadar çok arıyordu?", 3, "Prens George. Efsaneye göre kuzgunlardan biri eksik olursa krallık düşecekti; o da kral olmak istiyordu."],
 ["Roki sonunda neden geri geldi?", 3, "Cem'in düdüğünün sesini duydu. O bir kuzgun düdüğüydü."]
],
BK070: [ // Görünmez İp
 ["İkizler gece neden uyandı?", 2, "Gök çok gürledi."],
 ["Görünmez ip neyden yapılmıştı?", 2, "Sevgiden."],
 ["Anneleri kızınca ip kopuyor mu?", 2, "Hayır, asla kopmuyor."],
 ["İp görünmüyorsa orada olduğunu nasıl anlarız?", 3, "Gözümüzle değil, yüreğimizle hissederiz."],
 ["İkizler sonunda neden korkmadan uyudu?", 3, "Annelerinin yanında olmasalar da onunla bağlı olduklarını anladılar."]
],
BK071: [ // Kaybolan Eldiven
 ["Yaşlı adam ormana ne toplamaya gitmiş?", 2, "Odun."],
 ["Eldivenin içine ilk önce kim girmiş?", 2, "Farecik."],
 ["Yaşlı adamın köpeğinin adı ne?", 2, "Benekli."],
 ["Hayvanlar neden eldivene girmek istemiş?", 3, "Hava çok soğukmuş, ısınmak istemişler."],
 ["Sence Farecik yeşil bereyi görünce ne düşündü?", 3, "Orası da sıcacık, yeni bir yuva olabilir diye düşündü."]
],
BK072: [ // Komik Yer İsimleri Oteli
 ["Kuşlar nerede tatil yapıyordu?", 2, "Otelde, havuz kenarında."],
 ["Ördek hangi yerden geliyordu?", 2, "Tavuk'tan."],
 ["Başta hiç gülmeyen kuş hangisiydi?", 2, "Kukabura."],
 ["Kukabura “Memleket neresi?” diye sorunca “Hiçbir Yer” cevabına neden şaşırdı?", 3, "Yerkoşarının bir yerde yaşamadığını sandı. Oysa Hiçbir Yer bir yerin adıydı."],
 ["Kukabura komik isimlere kızıyordu. Kendi memleketinin adı neydi ve neden komikti?", 3, "Tepetaklak. Onun yeri de komik isimliydi, sonunda o da güldü."]
],
BK073: [ // Büyük Macera
 ["Tavuk kimi görmek istiyordu?", 2, "Teyzesini."],
 ["Dört arkadaş yola çıkmadan önce neyi inceledi?", 2, "Haritalarını."],
 ["Köydeki evlerin damları ne renkti?", 2, "Kırmızı."],
 ["Büyük Macera'dan önceki gece üç arkadaş neden uyuyamadı?", 3, "Korkuyor ve endişeleniyorlardı: Ya fırtına, yangın çıkarsa diye düşündüler."],
 ["Tavuk neden “Bazen küçük maceralar büyüklerden iyidir” dedi?", 3, "Uzağa gitmeden, yakındaki köyde güvenle ve çok eğlendiler."]
],
BK074: [ // Ben Bir Dinozorum!
 ["Farecik ne gibi kükremek istiyordu?", 2, "Dinozor gibi."],
 ["İlk aşamada iki neyin üzerinde dikilmek gerekiyordu?", 2, "Bacağının üzerinde."],
 ["Farecik sonunda kendini ne sandı?", 2, "Kuş."],
 ["“Roar” diye kükreyen aslında kimdi? Resimlerden nasıl anladın?", 3, "Arkadaki gerçek dinozor. Resimde kocaman kuyruğu ve ayağı görünüyor."],
 ["Farecik dinozora neden “Tavuk Kardeş” dedi?", 3, "Arkasındakinin gerçek dinozor olduğunu anlamadı, onu tavuk sandı."]
],
BK075: [ // Peppa Pig: Büyüyünce Ne Olsam?
 ["Tavşan Rebecca büyüyünce ne olmak istiyor?", 2, "Kraliçe."],
 ["Koyun Suzy hangi işi yapmak istiyor?", 2, "Doktor ya da hemşire olmak istiyor."],
 ["Babacık nerede çalışıyor?", 2, "Kocaman bir ofiste."],
 ["Peppa neden “Eh, iyi değilmiş o hâlde!” dedi?", 3, "Annesi işinde başkalarına ne yapacaklarını söylemiyordu. Peppa bunun önemli olduğunu sandı."],
 ["Peppa sonunda nasıl bir iş buldu? Neden onu seçti?", 3, "Herkese çamur birikintilerine atlamayı gösterecek, çünkü en çok bunu yapmaktan hoşlanıyor."]
],
BK076: [ // Annem Bir Melek
 ["Annenin mavi elbisesinin üzerinde ne var?", 2, "Küçük bulutlar."],
 ["Anne şarkı söyleyince onu kimler dinliyor?", 2, "Kelebekler."],
 ["Doğum günü pastası neredeyse ne kadar büyüktü?", 2, "Bir roket kadar."],
 ["Çocuk annesine nasıl yardım ediyor? İki örnek söyle.", 3, "Odasını topluyor, oyuncaklarını ve kıyafetlerini topluyor, ayakkabıları diziyor, yastıkları yerine koyuyor."],
 ["Annesi öykü okuyunca yatak gerçekten gemiye mi dönüşüyor?", 3, "Hayır. Hayal kuruyorlar; öykü o kadar güzel ki kendilerini yolculukta sanıyorlar."]
],
BK077: [ // Kelime Koleksiyoncusu
 ["Can hangi şeyleri topluyordu?", 2, "Kelimeleri."],
 ["Can kelimeleri neyin üzerine yan yana dizdi?", 2, "İpe."],
 ["Can, arabasını çekerek nereye gitti?", 2, "Çok yüksek bir tepeye."],
 ["Can neden topladığı bütün kelimeleri havaya savurdu?", 3, "Onları başka çocuklarla paylaşmak istedi."],
 ["Yeni kelimeler öğrenmek Can'a nasıl yardım etti?", 3, "Düşüncelerini, duygularını ve hayallerini daha kolay anlatabildi; şiirler ve şarkılar yazdı."]
],
BK078: [ // Mış Gibi
 ["Ramon ne yapmayı çok seviyordu?", 2, "Resim yapmayı."],
 ["Ağabeyi Leon resme bakınca ne yaptı?", 2, "Kahkahalarla güldü."],
 ["Marisol buruşuk resimleri nereye asmıştı?", 2, "Odasının duvarlarına."],
 ["Ramon neden aylarca güzel resim çizemedi?", 3, "Ağabeyi ona gülmüştü. Her resmin tam doğru olması gerektiğini sandı."],
 ["“Vazoymuş gibi” sözü Ramon'u nasıl değiştirdi?", 3, "Resmin aynısı olmasına gerek olmadığını anladı, yine özgürce ve mutlu çizdi."]
],
BK079: [ // Minik Elif Anaokuluna Başlıyor
 ["Elif kaç yaşına girdi?", 2, "Dört."],
 ["Elif hangi resimli askıyı seçti?", 2, "Güneş resimli askıyı."],
 ["Teraziye konan oyuncakların en ağırı hangisiydi?", 2, "Koyun."],
 ["Elif annesine neden “Gitmesen olmaz mı?” dedi?", 3, "İlk günüydü, yeni bir yerde annesinden ayrılmak ona zor geldi."],
 ["Elif anaokulunu sevdi mi? Nereden anladın?", 3, "Evet. Arkadaş buldu, kahkahalarla güldü ve ertesi gün yine geleceği için sevindi."]
],
BK080: [ // Gündüz ve Gece
 ["Gaye o gün neyi kutlamıştı?", 2, "Doğum gününü."],
 ["Gökyüzünden geçen parlak şerit neydi?", 2, "Kayan bir yıldız."],
 ["Çocuklar hafta sonu babalarıyla nereye gitti?", 2, "Kamp yapmaya."],
 ["Dünya dönmeseydi gece ve gündüz nasıl olurdu?", 3, "Birbirini böyle izlemezdi; bir yarısı uzun süre aydınlık, öbür yarısı karanlık kalırdı."],
 ["Çadırdaki siyah resmi kim yaptı? Nasıl?", 3, "Güneş. Gaye'nin gölgesi çadıra düştü."]
],
BK081: [ // Ay'ı Kim Çaldı?
 ["Berk en çok neye bakmayı seviyor?", 2, "Ay'a."],
 ["Berk bahçede ilk önce hangi hayvanı gördü?", 2, "Kirpi'yi."],
 ["Berk büyüyünce ne olmayı hayal ediyor?", 2, "Astronot."],
 ["O gece Ay aslında neredeydi?", 3, "Bulutların arkasındaydı. Onu kimse çalmadı."],
 ["Köstebek Berk'i neden Baykuş'a gönderdi?", 3, "Baykuş çok şey biliyordu ve ağacın tepesinden bütün bahçeyi görüyordu."]
],
BK082: [ // Benim Duygularım ve Annem
 ["Kitabın başında ne çıktı?", 2, "Fırtına."],
 ["Yağmur bitince ortaya ne çıkar?", 2, "Gökkuşağı."],
 ["Gök gürülderken anne ne yapmak istiyor?", 2, "Birlikte dans etmek ve yüksek sesle şarkı söylemek."],
 ["Bu kitaptaki fırtına aslında ne?", 3, "Kızgınlık, üzüntü, korku gibi büyük duygular."],
 ["Anne neden “Bazen anneler de ağlar” diyor?", 3, "Kızı yalnız olmadığını bilsin; herkes bazen üzülür."]
]
};
