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
]
};
