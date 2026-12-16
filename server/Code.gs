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
function onSheetEdit(e) {
  const sh = e.range.getSheet(); if (sh.getName() !== 'Testler' || e.range.getRow() < 2) return;
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], col = n => h.indexOf(n) + 1;
  if (e.range.getColumn() !== col('Durum')) return;
  for (let r = e.range.getRow(); r < e.range.getRow() + e.range.getNumRows(); r++) {
    const v = sh.getRange(r, 1, 1, h.length).getValues()[0], g = n => v[h.indexOf(n)];
    if (String(g('Durum')).trim() !== 'hazır' || g('Bildirim')) continue;
    const name = g('Ad'), lvl = g('Seviye') || '-', books = g('Kitaplar'), note = g("Sara'nın notu");
    const text = `Merhaba! ${name} için Bookoom okuma raporu hazır.\n\nBaşlangıç kitap seviyesi: ${lvl}\n` +
      (books ? `Önerilen kitaplar: ${books}\n` : '') + (note ? `Not: ${note}\n` : '') +
      `\nRaporun tamamını görmek için Bookoom'u testi yaptığınız telefonda açın: ${APP_URL}\n\nBookoom`;
    let done = '';
    if (g('Veli e-posta')) { MailApp.sendEmail(String(g('Veli e-posta')), `Bookoom: ${name} için okuma raporu hazır`, text, { name: 'Bookoom', replyTo: EMAIL }); done = 'e-posta gönderildi ' + new Date().toLocaleString('tr-TR'); }
    else if (g('Veli telefon')) {
      let ph = String(g('Veli telefon')).replace(/\D/g, ''); if (ph.startsWith('0')) ph = '90' + ph.slice(1); if (ph.length === 10) ph = '90' + ph;
      const link = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(text);
      MailApp.sendEmail(EMAIL, `Bookoom: ${name} veliye WhatsApp ile haber verin`, `Bu velinin e-postası yok. Bağlantıya dokunup mesajı WhatsApp'tan gönderin:\n\n${link}`);
      done = 'WhatsApp bağlantısı Sara\'ya gönderildi ' + new Date().toLocaleString('tr-TR');
    }
    if (done) sh.getRange(r, col('Bildirim')).setValue(done);
  }
}
