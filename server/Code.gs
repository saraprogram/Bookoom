/**
 * Bookoom sunucusu (Google Apps Script) — test sürümü
 * - Uygulamadan gelen ses kayıtlarını Google Drive'a kaydeder.
 * - Biten her testi "Bookoom puanlama" tablosuna yazar ve e-posta gönderir.
 * - Sara puanlayıp Durum = "hazır" yazınca, raporu uygulamaya geri verir.
 *
 * KURULUM: 1) Bu dosyanın tamamını script.google.com'daki Code.gs içine yapıştırın.
 *          2) Üstteki fonksiyon listesinden "setup" seçip Çalıştır'a basın, izin verin.
 *          3) Dağıt > Yeni dağıtım > Web uygulaması: "Ben" olarak çalıştır, erişim "Herkes".
 */
const EMAIL = 'bookoom.kids@gmail.com';
const TOKEN = 'bookoom-pilot-2026';
const APP_URL = 'https://saraprogram.github.io/Bookoom/';
const HEAD = ['Zaman', 'Çocuk kodu', 'Ad', 'Sınıf', 'Test kodu', 'Tür', 'Form veya kitap', 'Kayıt klasörü', 'Veli notu',
  'Durum', 'A /20', 'B /10', 'C /20', 'DDS', 'Doğruluk %', 'E /12', 'Çıkarım /6', 'Seviye', 'Anlama yükü', 'Sonraki form', 'Kitaplar', 'Sara\'nın notu',
  'Veli e-posta', 'Veli telefon', 'Bildirim', 'Ayrıntılar'];

function setup() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('FOLDER')) p.setProperty('FOLDER', DriveApp.createFolder('Bookoom kayıtları').getId());
  if (!p.getProperty('SHEET')) {
    const ss = SpreadsheetApp.create('Bookoom puanlama');
    const sh = ss.getSheets()[0]; sh.setName('Testler');
    sh.appendRow(HEAD); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold');
    sh.getRange('J2:J1000').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['bekliyor', 'hazır'], true).build());
    sh.getRange('T2:T1000').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['', 'filiz', 'yaprak', 'dal', 'agac', 'orman'], true).build());
    p.setProperty('SHEET', ss.getId());
  }
  const sh = SpreadsheetApp.openById(p.getProperty('SHEET')).getSheetByName('Testler');
  const have = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  HEAD.forEach(h => { if (have.indexOf(h) < 0) { sh.getRange(1, sh.getLastColumn() + 1).setValue(h).setFontWeight('bold'); have.push(h); } });
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'onSheetEdit'))
    ScriptApp.newTrigger('onSheetEdit').forSpreadsheet(p.getProperty('SHEET')).onEdit().create();
  Logger.log('Klasör: https://drive.google.com/drive/folders/' + p.getProperty('FOLDER'));
  Logger.log('Tablo: https://docs.google.com/spreadsheets/d/' + p.getProperty('SHEET'));
}

const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
function sub(parent, name) { const it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function testFolder(d) {
  const root = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER'));
  const kid = sub(root, String(d.name).slice(0, 30) + ' - ' + String(d.kid).slice(0, 12));
  return sub(kid, String(d.test).slice(0, 40));
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.t !== TOKEN) return out({ ok: false, error: 'token' });
    const folder = testFolder(d);
    if (d.kind === 'rec') {
      const blob = Utilities.newBlob(Utilities.base64Decode(d.b64), d.mime || 'audio/webm', String(d.file).slice(0, 80));
      const old = folder.getFilesByName(blob.getName()); while (old.hasNext()) old.next().setTrashed(true);
      folder.createFile(blob);
      return out({ ok: true });
    }
    if (d.kind === 'done') {
      const ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET'));
      const sh = ss.getSheetByName('Testler'), h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      const val = { 'Zaman': new Date(), 'Çocuk kodu': d.kid, 'Ad': d.name, 'Sınıf': d.grade, 'Test kodu': d.test, 'Tür': d.type, 'Form veya kitap': d.what,
        'Kayıt klasörü': folder.getUrl(), 'Veli notu': d.note || '', 'Durum': 'bekliyor', 'Veli e-posta': d.email || '', 'Veli telefon': d.phone ? "'" + d.phone : '' };
      sh.appendRow(h.map(k => k in val ? val[k] : ''));
      MailApp.sendEmail(EMAIL, `Bookoom: yeni ${d.type} — ${d.name} (${d.what})`,
        `${d.name}, ${d.grade}. sınıf, ${d.what} ${d.type} bitirdi.\n\nKayıtlar: ${folder.getUrl()}\nPuanlama tablosu: ${ss.getUrl()}\n\nVeli notu: ${d.note || '-'}\n\nPuanlayıp Durum sütununa "hazır" yazınca rapor uygulamada görünür.`);
      return out({ ok: true });
    }
    return out({ ok: false, error: 'kind' });
  } catch (err) { return out({ ok: false, error: String(err) }); }
}

function doGet(e) {
  const q = e.parameter || {};
  if (q.t !== TOKEN || !q.kid) return out({ ok: false });
  const sh = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET')).getSheetByName('Testler');
  const v = sh.getDataRange().getValues(), h = v[0], rows = [];
  for (let i = 1; i < v.length; i++) {
    if (String(v[i][1]) !== q.kid) continue;
    const r = {}; h.forEach((k, j) => r[k] = v[i][j] instanceof Date ? v[i][j].toISOString() : v[i][j]);
    delete r['Kayıt klasörü']; delete r['Veli e-posta']; delete r['Veli telefon']; delete r['Bildirim'];
    rows.push(r);
  }
  return out({ ok: true, rows });
}

/** Durum "hazır" yapılınca veliye haber verir: e-posta varsa e-posta gönderir; yalnızca telefon varsa
 *  Sara'ya, veliye WhatsApp'tan tek dokunuşla gönderebileceği bir bağlantı yollar. */
const BOOKS = { BK001: ['Dünyayı Okuyan Çocuk', 21, 'orta'], BK002: ['Tıfıl Şerlok', 35, 'derin'], BK003: ['Bay Pisboğaz', 32, 'derin'], BK004: ['Çizgili', 28, 'hafif'],
  BK005: ['İşte Mert! Okul Konseri', 32, 'orta'], BK006: ['Bir Kedi Daha', 31, 'orta'], BK007: ['Kaybolan Kurabiyeler', 32, 'derin'],
  BK008: ["Pelin'in Dili Masaya Nasıl Yapıştı?", 20, 'orta'], BK009: ['Sihirli Fasulye / Mavi Çakal', 32, 'orta'], BK010: ['Çizgi Roman Faresi', 35, 'derin'] };
const LV = { filiz: 'Filiz', yaprak: 'Yaprak', dal: 'Dal', agac: 'Ağaç', orman: 'Orman' };
const bookList = s => String(s || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean).map(x => BOOKS[x.toUpperCase()] ? BOOKS[x.toUpperCase()][0] : x);
const hx = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Raporun PDF'i: uygulamadaki raporun aynısı (harita hariç).
function reportPdf(g) {
  const num = x => { if (x === '' || x == null) return null; const v = parseFloat(String(x).replace('%', '').replace(',', '.')); return isNaN(v) ? null : v; };
  let d = {}; try { d = JSON.parse(g('Ayrıntılar') || '{}') || {}; } catch (e) { d = {}; }
  const name = g('Ad'), grade = +g('Sınıf') || 2, target = grade <= 1 ? 40 : grade == 2 ? 70 : grade == 3 ? 90 : grade == 4 ? 110 : 120;
  const A = num(g('A /20')), B = num(g('B /10')), C = num(g('C /20')), DDS = num(g('DDS')), ACC = num(g('Doğruluk %')), E = num(g('E /12')), INF = num(g('Çıkarım /6'));
  const col = (v, gd, am) => v == null ? '#d6e0d6' : v >= gd ? '#1f8a4c' : v >= am ? '#d98e04' : '#c8432f';
  const M = [['Kelime okuma', A, 20, A == null ? '–' : A + '/20', col(A, 16, 10)], ['Uydurma kelime', B, 10, B == null ? '–' : B + '/10', col(B, 8, 5)],
    ['Kelime bilgisi', C, 20, C == null ? '–' : C + '/20', col(C, 15, 10)], ['Doğru okuma', ACC, 100, ACC == null ? '–' : '%' + ACC, col(ACC, 97, 90)],
    ['Okuma hızı', DDS, target, DDS == null ? '–' : DDS + ' / ' + target, col(DDS == null ? null : DDS / target, 0.9, 0.7)], ['Anlama', E, 12, E == null ? '–' : E + '/12' + (INF != null ? ' (çıkarım ' + INF + '/6)' : ''), col(E, 10, 7)]];
  const avg = a => { a = a.filter(x => x != null); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; };
  const dec = avg([A == null ? null : A / 20, B == null ? null : B / 10, ACC == null ? null : Math.max(0, Math.min(1, (ACC - 80) / 20))]), lang = avg([C == null ? null : C / 20, E == null ? null : E / 12]);
  const verdict = d.v || (dec == null || lang == null ? '' : dec >= .6 && lang >= .6 ? name + ' güçlü bir okur: hem doğru okuyor hem okuduğunu anlıyor.' : dec >= .6 ? name + ' kelimeleri iyi çözüyor; kelime bilgisi ve anlamada desteğe ihtiyacı var.' : lang >= .6 ? name + ' okuduğunu anlıyor; okuma akıcılığında desteğe ihtiyacı var.' : name + ' hem okumada hem anlamada biraz desteğe ihtiyaç duyuyor.');
  const profile = dec == null || lang == null ? '' : dec >= .5 && lang >= .5 ? 'Güçlü okur' : dec >= .5 ? 'Kelimeleri çözüyor, anlamda destek' : lang >= .5 ? 'Anlıyor, okumada destek' : 'İki alanda destek';
  let tips = Array.isArray(d.tips) ? d.tips : [];
  if (!tips.length) {
    if (DDS != null && DDS < target * .8 || ACC != null && ACC < 97) tips.push('<b>Sesli okuma, her gün 10 dakika:</b> aynı kısa sayfayı 2–3 kez okusun; her seferinde biraz daha akıcı olur.');
    if (A != null && A < 16 || B != null && B < 8) tips.push('<b>Uzun kelimeler:</b> kelimeyi parmakla hecelere bölün ve sonuna kadar okusun.');
    if (C != null && C < 15) tips.push('<b>Kelime sohbeti:</b> kitapta geçen 2–3 yeni kelimeyi konuşun; "Bunu başka nasıl söyleriz?" diye sorun.');
    if (E != null && E < 10) tips.push('<b>Okuduktan sonra anlattırın:</b> "Kim, ne yaptı, neden?" diye sorun; kitabı kapatıp 3 ayrıntı söylesin.');
    if (!tips.length) tips.push('<b>Okumaya devam:</b> önerilen kitaplardan birini seçsin; bitirince uygulamadan quizi yapsın.');
  }
  const nf = LV[g('Sonraki form')];
  const books = String(g('Kitaplar') || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean).map(x => { const b = BOOKS[x.toUpperCase()]; return b ? hx(b[0]) + ' <span class="m">(Bookoom ' + b[1] + ' · ' + b[2] + ')</span>' : hx(x); });
  const T = (h, rows) => '<table class="t"><tr>' + h.map(x => '<th>' + x + '</th>').join('') + '</tr>' + rows.join('') + '</table>';
  const det = [];
  if (Array.isArray(d.A)) det.push('<h3>Kelime okuma: ' + (A ?? '–') + '/20</h3>' + T(['Formda', 'Okudu'], d.A.map(r => '<tr><td>' + hx(r[0]) + '</td><td class="' + (r[2] ? 'v' : 'x') + '">' + hx(r[1]) + '</td></tr>')));
  if (Array.isArray(d.B)) det.push('<h3>Uydurma kelimeler: ' + (B ?? '–') + '/10</h3>' + T(['Formda', 'Okudu'], d.B.map(r => '<tr><td>' + hx(r[0]) + '</td><td class="' + (r[2] ? 'v' : 'x') + '">' + hx(r[1]) + '</td></tr>')));
  if (Array.isArray(d.C)) det.push('<h3>Kelime bilgisi: ' + (C ?? '–') + '/20</h3>' + T(['Kelime', 'Açıklaması', 'Puan'], d.C.map(r => '<tr><td>' + hx(r[0]) + '</td><td>' + hx(r[1]) + '</td><td>' + hx(r[2]) + '</td></tr>')));
  if (Array.isArray(d.D)) det.push('<h3>Metin okuma: doğruluk %' + (ACC ?? '–') + (DDS != null ? ' · 1 dakikada ' + DDS + ' doğru kelime' : '') + '</h3>' + (d.D.length ? T(['Metinde', 'Okudu', 'Hata'], d.D.map(r => '<tr><td>' + hx(r[0]) + '</td><td class="x">' + hx(r[1]) + '</td><td>' + hx(r[2]) + '</td></tr>')) : '') + (d.Dn ? '<p class="m">' + hx(d.Dn) + '</p>' : ''));
  if (Array.isArray(d.E)) det.push('<h3>Anlama: ' + (E ?? '–') + '/12</h3>' + T(['Soru', 'Cevabı', 'Beklenen', 'Puan'], d.E.map(r => '<tr><td>' + hx(r[0]) + '</td><td>' + hx(r[1]) + '</td><td>' + hx(r[2]) + '</td><td>' + hx(r[3]) + '</td></tr>')) + (d.En ? '<p class="m">' + hx(d.En) + '</p>' : ''));
  const date = g('Zaman') instanceof Date ? Utilities.formatDate(g('Zaman'), 'Europe/Istanbul', 'dd.MM.yyyy') : String(g('Zaman')).slice(0, 10);
  const html = '<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;color:#14251b;font-size:11pt;line-height:1.4}h1{font-size:22pt;margin:2px 0}h2{font-size:14pt;color:#1f7a45;margin:16px 0 4px}h3{font-size:11.5pt;color:#1f7a45;margin:12px 0 4px}'
    + '.m{color:#5b6b60;font-size:9.5pt}.top{border-bottom:3px solid #1f7a45;padding-bottom:6px;margin-bottom:10px}.v{color:#1f8a4c}.x{color:#c8432f}.verdict{font-size:15pt;font-weight:bold;margin:6px 0}'
    + '.box{background:#e3f1e7;border:1.5px solid #1f7a45;padding:8px 12px;margin:10px 0}table{border-collapse:collapse;width:100%}.t td,.t th{border-bottom:1px solid #d6e0d6;padding:4px 6px;text-align:left;vertical-align:top;font-size:10pt}.t th{color:#5b6b60}'
    + '.bar td{padding:4px 6px;font-size:10.5pt}</style></head><body>'
    + '<div class="top"><div class="m">Bookoom Okuma Kontrolü · Sonuç raporu</div><h1>Okur Profili: ' + hx(name) + '</h1><div class="m">' + hx([date, g('Form veya kitap'), grade + '. sınıf'].join(' · ')) + '</div></div>'
    + (verdict ? '<div class="verdict">' + hx(verdict) + '</div>' : '') + (d.s ? '<p>' + hx(d.s) + '</p>' : '')
    + '<p>Başlangıç kitap seviyesi: <b style="color:#1f7a45;font-size:14pt">' + hx(g('Seviye') || 'belirleniyor') + '</b>' + (g('Anlama yükü') ? ' &nbsp; <span class="m">Anlama yükü: ' + hx(g('Anlama yükü')) + '</span>' : '') + (profile ? '<br><span class="m">Okur profili: ' + profile + '</span>' : '') + '</p>'
    + '<table class="bar">' + M.map(m => { const w = m[1] == null ? 0 : Math.max(3, Math.min(100, Math.round(m[1] / m[2] * 100))); return '<tr><td width="28%">' + m[0] + '</td><td width="50%"><table style="width:100%;background:#e3f1e7"><tr><td style="width:' + w + '%;background:' + m[4] + ';height:10px;padding:0"></td><td style="padding:0"></td></tr></table></td><td width="22%" style="text-align:right">' + hx(m[3]) + '</td></tr>'; }).join('') + '</table>'
    + '<p class="m">Yeşil: iyi · turuncu: takip et · kırmızı: destek ver</p>'
    + (nf ? '<div class="box"><b>Sıradaki adım: ' + nf + ' formu</b><br>' + hx(d.n || 'Seviyeyi kesinleştirmek için ' + nf + ' formunu başka bir gün, çocuk dinlenmişken Bookoom uygulamasından yapın.') + '</div>' : '')
    + (g("Sara'nın notu") ? '<h2>Bookoom\'un notu</h2><p>' + hx(g("Sara'nın notu")) + '</p>' : '')
    + '<h2>Ebeveyn için</h2><ul>' + tips.map(t => '<li>' + t + '</li>').join('') + '</ul>'
    + (books.length ? '<h2>Önerilen kitaplar</h2><ul>' + books.map(b => '<li>' + b + '</li>').join('') + '</ul>' : '')
    + (det.length ? '<h2>Ayrıntılı puanlar</h2>' + det.join('') : '')
    + '<p class="m" style="margin-top:16px">Puanlar ses kayıtları dinlenerek verildi. Eşikler geçicidir. Bu bir tarama sonucudur, tanı değildir. · ' + APP_URL + '</p></body></html>';
  return Utilities.newBlob(html, 'text/html', 'rapor.html').getAs('application/pdf').setName('Bookoom raporu - ' + String(name).replace(/[\\/:*?"<>|]/g, '') + '.pdf');
}

function onSheetEdit(e) {
  const sh = e.range.getSheet(); if (sh.getName() !== 'Testler' || e.range.getRow() < 2) return;
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], col = n => h.indexOf(n) + 1;
  if (e.range.getColumn() !== col('Durum')) return;
  for (let r = e.range.getRow(); r < e.range.getRow() + e.range.getNumRows(); r++) {
    const v = sh.getRange(r, 1, 1, h.length).getValues()[0], g = n => v[h.indexOf(n)];
    if (String(g('Durum')).trim() !== 'hazır' || g('Bildirim')) continue;
    const quiz = g('Tür') === 'kitap quizi';
    // Puanlar boşsa bildirimi gönderme, Durum'u geri al.
    if (quiz ? g('E /12') === '' : (g('A /20') === '' || g('E /12') === '' || g('Seviye') === '')) {
      const c = sh.getRange(r, col('Durum')); c.setValue('bekliyor');
      c.setNote('Bildirim gönderilmedi: önce puanları' + (quiz ? ' (E /12)' : ', Seviye ve Sonraki form') + ' doldurun, sonra Durum = hazır yapın.');
      continue;
    }
    sh.getRange(r, col('Durum')).clearNote();
    const name = g('Ad'), lvl = g('Seviye') || '-', books = bookList(g('Kitaplar')), note = g("Sara'nın notu");
    const text = quiz
      ? `Merhaba! ${name}, "${g('Form veya kitap')}" kitabının quizini tamamladı. Puan: ${g('E /12')}/12.\n` + (note ? `Not: ${note}\n` : '') + `\nBookoom: ${APP_URL}`
      : `Merhaba! ${name} için Bookoom okuma raporu hazır. Raporun tamamı ekteki PDF dosyasında.\n\nBaşlangıç kitap seviyesi: ${lvl}\n` +
        (books.length ? `Önerilen kitaplar: ${books.join(', ')}\n` : '') + (note ? `Not: ${note}\n` : '') +
        (LV[g('Sonraki form')] ? `Sıradaki adım: ${LV[g('Sonraki form')]} formu (uygulamada hazır).\n` : '') +
        `\nRaporu uygulamada da görebilirsiniz; testi yaptığınız telefonda Bookoom'u açın: ${APP_URL}\n\nBookoom`;
    const att = quiz ? [] : [reportPdf(g)];
    let done = '';
    if (g('Veli e-posta')) {
      MailApp.sendEmail(String(g('Veli e-posta')), quiz ? `Bookoom: ${name} quiz sonucu` : `Bookoom: ${name} için okuma raporu hazır`, text, { name: 'Bookoom', replyTo: EMAIL, attachments: att });
      done = 'e-posta gönderildi ' + new Date().toLocaleString('tr-TR');
    } else if (g('Veli telefon')) {
      let ph = String(g('Veli telefon')).replace(/\D/g, ''); if (ph.startsWith('0')) ph = '90' + ph.slice(1); if (ph.length === 10) ph = '90' + ph;
      const link = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(text.replace(' Raporun tamamı ekteki PDF dosyasında.', ''));
      MailApp.sendEmail(EMAIL, `Bookoom: ${name} veliye WhatsApp ile haber verin`, `Bu velinin e-postası yok. Bağlantıya dokunup mesajı WhatsApp'tan gönderin` + (att.length ? `, sonra ekteki PDF'i de WhatsApp'tan iletin` : '') + `:\n\n${link}`, { attachments: att });
      done = 'WhatsApp bağlantısı Sara\'ya gönderildi ' + new Date().toLocaleString('tr-TR');
    }
    if (done) sh.getRange(r, col('Bildirim')).setValue(done);
  }
}

// Bir satırın PDF'ini denemek için: satır numarasını yazıp çalıştırın; PDF Bookoom kayıtları klasörüne kaydedilir.
function testPdf() {
  const ROW = 2;
  const sh = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET')).getSheetByName('Testler');
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], v = sh.getRange(ROW, 1, 1, h.length).getValues()[0];
  const f = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER')).createFile(reportPdf(n => v[h.indexOf(n)]));
  Logger.log(f.getUrl());
}
