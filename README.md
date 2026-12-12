# Bookoom

Bookoom test sürümü (MVP): çocuğun okuma seviyesini bulan, sesli okuma kaydı alan ve sonucu ebeveynin telefonundan Bookoom'a gönderen basit web sitesi.

- `index.html`, `app.js`, `style.css`: uygulama
- `data.js`: okuma kontrolü formları (Filiz, Yaprak, Dal, Ağaç, Orman)
- `child.html`: çocuğun okuyacağı büyük yazılı ekran

Veriler sunucuya gitmez: puanlar `localStorage`, ses kayıtları `IndexedDB` içinde, yalnızca ebeveynin telefonunda saklanır.
