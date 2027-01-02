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
const APP_URL = 'https://saraprogram.github.io/Bookoom/reading/';
const HEAD = ['Zaman', 'Çocuk kodu', 'Ad', 'Sınıf', 'Test kodu', 'Tür', 'Form veya kitap', 'Kayıt klasörü', 'Veli notu',
  'Durum', 'A /20', 'B /10', 'C /20', 'DDS', 'Doğruluk %', 'E /12', 'Çıkarım /6', 'Seviye', 'Anlama yükü', 'Sonraki form', 'Kitaplar', 'Sara\'nın notu',
  'Veli e-posta', 'Veli telefon', 'Bildirim', 'Ayrıntılar'];

const TABS = {
  'Çocuklar': ['Kayıt zamanı', 'Çocuk kodu', 'Ad', 'Sınıf', 'Veli e-posta', 'Veli telefon', 'Durum'],
  'Sorular': ['Zaman', 'Soru kodu', 'Çocuk kodu', 'Ad', 'Veli e-posta', 'Veli telefon', 'Soru', 'Cevap', 'Durum', 'Bildirim'],
  'Kitap istekleri': ['Zaman', 'Çocuk kodu', 'Ad', 'Veli e-posta', 'Kitap adı', 'Yazar', 'Not', 'Durum'],
  'Adımlar': ['Zaman', 'Gün', 'Adım', 'Cihaz', 'Çocuk kodu'],
  'Devam': ['Zaman', 'Aile', 'Çocuk', 'Veli e-posta', 'Veli telefon', 'Devam', 'Ücretsiz bitiş', 'Teklif', 'Teklif gönderildi', 'Katılım', 'Neden', 'Ödedi'],
  'Hata kayıtları': ['Zaman', 'Ne oldu', 'Çocuk kodu', 'Ad', 'Test kodu', 'Ayrıntı', 'Telefon / tarayıcı']
};
const book = () => SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET'));
function tab(name) {
  const ss = book(); let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name); sh.appendRow(TABS[name]); sh.setFrozenRows(1); sh.getRange(1, 1, 1, TABS[name].length).setFontWeight('bold');
    if (name === 'Sorular') sh.getRange('I2:I1000').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['bekliyor', 'onaylandı'], true).build());
    if (name === 'Devam') { sh.getRange('H2:H1000').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['bekliyor', 'gönder', 'gönderme'], true).build()); sh.getRange('L2:L1000').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['evet', 'hayır'], true).build()); }
  }
  return sh;
}
const rowsOf = sh => { const v = sh.getDataRange().getValues(), h = v[0]; return { h, rows: v.slice(1).map((r, i) => { const o = { _r: i + 2 }; h.forEach((k, j) => o[k] = r[j]); return o; }) }; };
const append = (sh, val) => { const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]; sh.appendRow(h.map(k => k in val ? val[k] : '')); };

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
  Object.keys(TABS).forEach(tab);
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'onSheetEdit'))
    ScriptApp.newTrigger('onSheetEdit').forSpreadsheet(p.getProperty('SHEET')).onEdit().create();
  // Bildirim kontrolü her dakika çalışır (eski 5 dakikalık tetikleyici varsa değiştirilir).
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'notifyPending').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('notifyPending').timeBased().everyMinutes(1).create();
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

// ---------- giriş: e-posta veya telefon (şifresiz; Sara'nın kararı, 24.12.2026) ----------
const digits10 = x => String(x || '').replace(/\D/g, '').slice(-10);
function doLogin(d) {
  const id = String(d.id || '').trim(), email = id.includes('@') ? id.toLowerCase() : '', phone = email ? '' : digits10(id);
  if (!email && phone.length < 10) return { ok: false, error: 'yok' };
  const kids = rowsOf(tab('Çocuklar')).rows.filter(x => x['Durum'] !== 'silindi' && (email ? String(x['Veli e-posta']).trim().toLowerCase() === email : digits10(x['Veli telefon']) === phone));
  if (!kids.length) return { ok: false, error: 'yok' };
  return { ok: true, email: String(kids[0]['Veli e-posta'] || ''), phone: String(kids[0]['Veli telefon'] || ''), kids: kids.map(x => ({ id: String(x['Çocuk kodu']), name: x['Ad'], grade: +x['Sınıf'] || 2 })) };
}

// ---------- devam, fiyat ve adım sayacı ----------
// Fiyat değişirse yalnızca buradaki sayıyı ve reading/shelf.js içindeki PRICE değerini değiştirin.
const PRICE = 250, FREE_DAYS = 30, OFFER_QUIZZES = 2;
const famKey = x => String(x['Veli e-posta'] || '').trim().toLowerCase() || digits10(x['Veli telefon']);
// "Çocuklar" sekmesine Grup sütununu ekler. Bu sürümden önce kayıtlı aileler "arkadaş" yazılır; sonra kayıt olanlar boş kalır ve "yeni" sayılır.
function kidsTab() {
  const sh = tab('Çocuklar'), h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  if (h.indexOf('Grup') < 0) {
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const now = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      if (now.indexOf('Grup') < 0) {
        const c = sh.getLastColumn() + 1, n = sh.getLastRow() - 1;
        sh.getRange(1, c).setValue('Grup').setFontWeight('bold');
        if (n > 0) sh.getRange(2, c, n, 1).setValues(Array.from({ length: n }, () => ['arkadaş']));
        sh.getRange(2, c, 999, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['yeni', 'arkadaş', 'test'], true).build());
      }
    } finally { lock.releaseLock(); }
  }
  return sh;
}
function families() {
  const by = {}, ofKid = {};
  rowsOf(kidsTab()).rows.forEach(x => {
    const k = famKey(x); if (!k) return;
    const f = by[k] = by[k] || { key: k, kids: [], email: String(x['Veli e-posta'] || ''), phone: String(x['Veli telefon'] || ''), group: '' };
    f.kids.push({ id: String(x['Çocuk kodu']), name: x['Ad'], gone: x['Durum'] === 'silindi' });
    f.group = f.group || String(x['Grup'] || '').trim(); ofKid[String(x['Çocuk kodu'])] = f;
  });
  Object.keys(by).forEach(k => { by[k].group = by[k].group || 'yeni'; });
  return { by, ofKid };
}
const quizCount = (tests, f) => Math.max(0, ...f.kids.map(k => tests.filter(t => t['Tür'] === 'kitap quizi' && String(t['Çocuk kodu']) === k.id).length));
function planOf(kid) {
  const f = families().ofKid[String(kid)]; if (!f) return null;
  const r = rowsOf(tab('Devam')).rows.find(x => String(x['Aile']) === f.key) || {};
  const until = r['Ücretsiz bitiş'] instanceof Date ? r['Ücretsiz bitiş'].toISOString() : '';
  return { group: f.group, answer: r['Devam'] || '', until, offer: !!r['Teklif gönderildi'], join: r['Katılım'] || '' };
}
function step(d) {
  const ev = String(d.ev), day = Utilities.formatDate(new Date(), 'Europe/Istanbul', 'yyyy-MM-dd');
  if (ev === 'ziyaret' || ev === 'rapor') {
    const c = CacheService.getScriptCache(), key = 'EV' + day, n = +(c.get(key) || 0); if (n > 3000) return { ok: true, ev: true };
    c.put(key, String(n + 1), 21600);
    append(tab('Adımlar'), { 'Zaman': new Date(), 'Gün': day, 'Adım': ev, 'Cihaz': ev === 'ziyaret' ? String(d.d || '').replace(/\W/g, '').slice(0, 20) : '', 'Çocuk kodu': ev === 'rapor' ? String(d.kid || '').replace(/\W/g, '').slice(0, 40) : '' });
    return { ok: true, ev: true };
  }
  const f = families().ofKid[String(d.kid)], a = d.a === 'evet' ? 'evet' : 'hayır'; if (!f) return { ok: false, error: 'yok' };
  if (ev !== 'devam' && ev !== 'katil') return { ok: false, error: 'ev' };
  const sh = tab('Devam'), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    let { h, rows } = rowsOf(sh), r = rows.find(x => String(x['Aile']) === f.key);
    if (!r) { append(sh, { 'Zaman': new Date(), 'Aile': f.key, 'Çocuk': f.kids.filter(k => !k.gone).map(k => k.name).join(', '), 'Veli e-posta': f.email, 'Veli telefon': f.phone ? "'" + f.phone : '' }); ({ h, rows } = rowsOf(sh)); r = rows.find(x => String(x['Aile']) === f.key); }
    const set = (n, v) => sh.getRange(r._r, h.indexOf(n) + 1).setValue(v);
    if (ev === 'devam') {
      set('Devam', a); set('Zaman', new Date());
      if (a === 'evet' && !r['Ücretsiz bitiş']) set('Ücretsiz bitiş', new Date(Date.now() + FREE_DAYS * 864e5));
    } else {
      const why = String(d.why || '').slice(0, 200).replace(/^[=+\-@]/, "'$&");
      set('Katılım', a); set('Neden', why);
      MailApp.sendEmail(EMAIL, `Bookoom: ${f.kids[0].name} ailesi "${a}" dedi (${PRICE} TL)`, a === 'evet' ? `Aile aylık ${PRICE} TL ile katılmak istiyor. Henüz ödeme alınmadı; veliye siz yazın.\n\nE-posta: ${f.email || '-'}\nTelefon: ${f.phone || '-'}\n\nPara gelince "Devam" sekmesinde Ödedi = evet yazın.\n\n${book().getUrl()}` : `Aile katılmak istemedi. Neden: ${why || '-'}\n\n${book().getUrl()}`);
    }
  } finally { lock.releaseLock(); }
  return { ok: true, ev: true, plan: planOf(d.kid) };
}
// Süresi gelen aileleri "bekliyor" yapıp Sara'ya haber verir. Fiyat teklifi yalnızca Sara Teklif = gönder yazınca gider; arkadaş ve test ailelerine gitmez.
function checkOffers() {
  const sh = tab('Devam'), { h, rows } = rowsOf(sh), fam = families().by, tests = rowsOf(book().getSheetByName('Testler')).rows, due = [];
  rows.filter(r => r['Devam'] === 'evet' && !r['Teklif'] && !r['Teklif gönderildi']).forEach(r => {
    const f = fam[r['Aile']]; if (!f || f.group !== 'yeni' || !f.kids.some(k => !k.gone)) return;
    const over = r['Ücretsiz bitiş'] instanceof Date && r['Ücretsiz bitiş'].getTime() <= Date.now(), q = quizCount(tests, f);
    if (!over && q < OFFER_QUIZZES) return;
    sh.getRange(r._r, h.indexOf('Teklif') + 1).setValue('bekliyor'); due.push(`${r['Çocuk']} (${over ? 'ücretsiz ay bitti' : q + ' kitap quizi bitti'})`);
  });
  if (due.length) MailApp.sendEmail(EMAIL, `Bookoom: ${due.length} aileye fiyat sorma zamanı`, `${due.join('\n')}\n\n"Devam" sekmesinde Teklif = gönder yazarsanız veliye aylık ${PRICE} TL sorusu gider. Göndermek istemezseniz "gönderme" yazın.\n\n${book().getUrl()}`);
}
function sendOffers() {
  const sh = tab('Devam'), { h, rows } = rowsOf(sh), todo = rows.filter(r => String(r['Teklif']).trim() === 'gönder' && !r['Teklif gönderildi']); if (!todo.length) return;
  const fam = families().by;
  todo.forEach(r => {
    const f = fam[r['Aile']], kid = f && f.kids.find(k => !k.gone); if (!kid) return;
    if (f.group !== 'yeni') { sh.getRange(r._r, h.indexOf('Teklif') + 1).setValue('gönderme'); return; }
    const until = r['Ücretsiz bitiş'] instanceof Date && r['Ücretsiz bitiş'].getTime() > Date.now() ? ` Ücretsiz döneminiz ${Utilities.formatDate(r['Ücretsiz bitiş'], 'Europe/Istanbul', 'dd.MM.yyyy')} tarihine kadar sürüyor.` : '';
    const link = openLink(kid.id, '', f.email, f.phone, true) + '&p=1';
    const text = `Merhaba! ${kid.name} bir süredir Bookoom ile okuyor.${until}\n\n${until ? 'Sonrasında' : 'Bundan sonra'} aile başına aylık ${PRICE} TL ile devam etmek ister misiniz? Cevabınız "hayır" da olsa bizim için çok değerli:\n${link}\n\nOtomatik ödeme yoktur.\n\nBookoom`;
    let done = '';
    if (f.email) { MailApp.sendEmail(f.email, 'Bookoom ile devam etmek ister misiniz?', text, { name: 'Bookoom', replyTo: EMAIL }); done = 'e-posta '; }
    else if (f.phone) { MailApp.sendEmail(EMAIL, `Bookoom: ${kid.name} velisine teklifi WhatsApp ile gönderin`, 'https://wa.me/' + waPhone(f.phone) + '?text=' + encodeURIComponent(text)); done = 'WhatsApp bağlantısı Sara\'ya '; }
    if (done) sh.getRange(r._r, h.indexOf('Teklif gönderildi') + 1).setValue(done + new Date().toLocaleString('tr-TR'));
  });
}
// "Özet" sekmesi: her adımda kaç aile var. Test aileleri sayılmaz.
function summary() {
  const { by, ofKid } = families(), tests = rowsOf(book().getSheetByName('Testler')).rows, steps = rowsOf(tab('Adımlar')).rows, dv = rowsOf(tab('Devam')).rows;
  const all = Object.keys(by).map(k => by[k]).filter(f => f.group !== 'test');
  const has = rows => { const s = {}; rows.forEach(x => { const f = ofKid[String(x['Çocuk kodu'])]; if (f) s[f.key] = 1; }); return f => !!s[f.key]; };
  const dvIs = (n, v) => { const s = {}; dv.forEach(x => { if (String(x[n]).trim() === v) s[x['Aile']] = 1; }); return f => !!s[f.key]; };
  const visits = steps.filter(x => x['Adım'] === 'ziyaret'), dev = {}; visits.forEach(x => { dev[x['Cihaz']] = 1; });
  const S = [['Kayıt oldu', () => true], ['Testi bitirdi', has(tests.filter(t => t['Tür'] !== 'kitap quizi'))], ['Raporu açtı', has(steps.filter(x => x['Adım'] === 'rapor'))],
    ['"Devam" dedi', dvIs('Devam', 'evet')], ['Kitap quizi bitirdi', has(tests.filter(t => t['Tür'] === 'kitap quizi'))], [`"${PRICE} TL olur" dedi`, dvIs('Katılım', 'evet')], ['Ödedi', dvIs('Ödedi', 'evet')]];
  const yeni = all.filter(f => f.group === 'yeni'), ark = all.filter(f => f.group !== 'yeni');
  const out2 = [['Adım', 'Yeni aileler', 'Yeni ailelerin yüzdesi', 'Arkadaşlar'], ['Siteyi açan cihaz (grup bilinmez)', Object.keys(dev).length, '', '']];
  S.forEach(s => { const n = yeni.filter(s[1]).length; out2.push([s[0], n, yeni.length ? Math.round(n / yeni.length * 100) + '%' : '', ark.filter(s[1]).length]); });
  out2.push(['Toplam ziyaret (cihaz × gün)', visits.length, '', ''], ['Güncellendi', Utilities.formatDate(new Date(), 'Europe/Istanbul', 'dd.MM.yyyy HH:mm'), '', '']);
  const ss = book(), sh = ss.getSheetByName('Özet') || ss.insertSheet('Özet');
  sh.getRange(1, 1, out2.length, 4).setValues(out2); sh.getRange(1, 1, 1, 4).setFontWeight('bold');
}
// Bildirim tetikleyicisiyle çalışır: teklifler her seferinde, sayım ve süre kontrolü saatte bir.
function planJobs() {
  kidsTab();
  const lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return;
  try {
    sendOffers();
    const p = PropertiesService.getScriptProperties(); if (Date.now() - (+p.getProperty('SUMMARY_AT') || 0) < 3600e3) return;
    p.setProperty('SUMMARY_AT', String(Date.now())); checkOffers(); summary();
  } finally { lock.releaseLock(); }
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.t !== TOKEN) return out({ ok: false, error: 'token' });
    if (d.kind === 'log') {
      append(tab('Hata kayıtları'), { 'Zaman': new Date(), 'Ne oldu': String(d.what || '').slice(0, 100), 'Çocuk kodu': d.kid || '', 'Ad': d.name || '', 'Test kodu': d.test || '', 'Ayrıntı': String(d.info || '').slice(0, 1000), 'Telefon / tarayıcı': String(d.ua || '').slice(0, 300) });
      return out({ ok: true });
    }
    if (d.kind === 'kid') {
      const sh = tab('Çocuklar'), { h, rows } = rowsOf(sh), r = rows.find(x => String(x['Çocuk kodu']) === String(d.kid));
      const val = { 'Çocuk kodu': d.kid, 'Ad': d.name, 'Sınıf': d.grade, 'Veli e-posta': String(d.email || '').toLowerCase(), 'Veli telefon': d.phone ? "'" + d.phone : '', 'Durum': 'aktif' };
      if (r) h.forEach((k, j) => { if (k in val) sh.getRange(r._r, j + 1).setValue(val[k]); });
      else append(sh, Object.assign({ 'Kayıt zamanı': new Date() }, val));
      return out({ ok: true });
    }
    if (d.kind === 'login2') return out(doLogin(d));
    if (d.kind === 'login') {
      const email = String(d.email || '').trim().toLowerCase();
      const has = rowsOf(tab('Çocuklar')).rows.some(x => String(x['Veli e-posta']).toLowerCase() === email && x['Durum'] !== 'silindi');
      if (has) {
        const token = Utilities.getUuid().replace(/-/g, '');
        CacheService.getScriptCache().put('L' + token, email, 1800);
        MailApp.sendEmail(email, 'Bookoom giriş bağlantınız', `Merhaba!\n\nBookoom'u bu cihazda açmak için bağlantıya dokunun (30 dakika geçerlidir):\n\n${APP_URL}?giris=${token}\n\nBu isteği siz yapmadıysanız bu e-postayı silebilirsiniz.\n\nBookoom`, { name: 'Bookoom', replyTo: EMAIL });
      }
      return out({ ok: true });
    }
    if (d.kind === 'verify') {
      const c = CacheService.getScriptCache(), p = PropertiesService.getScriptProperties();
      let email = c.get('L' + d.token), phone = '';
      if (email) c.remove('L' + d.token);
      else { const a = JSON.parse(p.getProperty('A' + d.token) || 'null'); if (!a || a.exp < Date.now()) return out({ ok: false, error: 'expired' }); email = a.email; phone = a.phone; }
      const digits = x => String(x || '').replace(/\D/g, '').slice(-10);
      const mine = rowsOf(tab('Çocuklar')).rows.filter(x => x['Durum'] !== 'silindi' && (email ? String(x['Veli e-posta']).toLowerCase() === email : phone && digits(x['Veli telefon']) === digits(phone)));
      return out({ ok: true, email: email || '', phone: String((mine[0] || {})['Veli telefon'] || phone || ''), kids: mine.map(x => ({ id: String(x['Çocuk kodu']), name: x['Ad'], grade: +x['Sınıf'] || 2 })) });
    }
    if (d.kind === 'pdf') {
      const v = book().getSheetByName('Testler').getDataRange().getValues(), h = v[0], row = v.find((x, i) => i && String(x[h.indexOf('Çocuk kodu')]) === String(d.kid) && String(x[h.indexOf('Test kodu')]) === String(d.code) && String(x[h.indexOf('Durum')]).trim() === 'hazır');
      if (!row) return out({ ok: false, error: 'yok' });
      const pdf = reportPdf(n => row[h.indexOf(n)]);
      return out({ ok: true, name: pdf.getName(), b64: Utilities.base64Encode(pdf.getBytes()) });
    }
    if (d.kind === 'question') {
      const text = String(d.text || '').slice(0, 2000); if (!text.trim()) return out({ ok: false, error: 'empty' });
      append(tab('Sorular'), { 'Zaman': new Date(), 'Soru kodu': Utilities.getUuid().slice(0, 8), 'Çocuk kodu': d.kid, 'Ad': d.name, 'Veli e-posta': d.email || '', 'Veli telefon': d.phone ? "'" + d.phone : '', 'Soru': text, 'Durum': 'bekliyor' });
      MailApp.sendEmail(EMAIL, `Bookoom: ${d.name} için yeni veli sorusu`, `Soru:\n${text}\n\nCevabı "Sorular" sekmesine yazıp Durum = onaylandı yapın; veliye otomatik gider. 24 saat içinde yanıt sözü verdik.\n\n${book().getUrl()}`);
      return out({ ok: true });
    }
    if (d.kind === 'bookreq') {
      const title = String(d.title || '').slice(0, 200); if (!title.trim()) return out({ ok: false, error: 'empty' });
      append(tab('Kitap istekleri'), { 'Zaman': new Date(), 'Çocuk kodu': d.kid, 'Ad': d.name, 'Veli e-posta': d.email || '', 'Kitap adı': title, 'Yazar': String(d.author || '').slice(0, 200), 'Not': String(d.note || '').slice(0, 1000), 'Durum': 'yeni' });
      MailApp.sendEmail(EMAIL, `Bookoom: kitap isteği — ${title}`, `${d.name} için bir veli yeni kitap istedi.\n\nKitap: ${title}\nYazar: ${d.author || '-'}\nNot: ${d.note || '-'}\n\n${book().getUrl()}`);
      return out({ ok: true });
    }
    if (d.kind === 'delete') {
      try { const cs = tab('Çocuklar'), { h: ch, rows: cr } = rowsOf(cs); cr.filter(x => String(x['Çocuk kodu']) === String(d.kid)).forEach(x => cs.getRange(x._r, ch.indexOf('Durum') + 1).setValue('silindi')); } catch (e) {}
      // Veli çocuğu uygulamadan sildi: satırlar ve kayıtlar silinmez, yalnızca işaretlenir; bildirim gitmez.
      const sh = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET')).getSheetByName('Testler');
      const v = sh.getDataRange().getValues(), h = v[0], iK = h.indexOf('Çocuk kodu'), iB = h.indexOf('Bildirim'), msg = 'Veli çocuğu uygulamadan sildi ' + new Date().toLocaleString('tr-TR');
      let n = 0;
      for (let i = 1; i < v.length; i++) if (String(v[i][iK]) === String(d.kid)) { sh.getRange(i + 1, iB + 1).setValue(msg); sh.getRange(i + 1, 1, 1, h.length).setBackground('#eeeeee').setFontColor('#888888'); n++; }
      if (n) MailApp.sendEmail(EMAIL, `Bookoom: ${d.name} uygulamadan silindi`, `Bir veli ${d.name} (${d.kid}) kaydını uygulamadan sildi. Tablodaki ${n} satır gri yapıldı; kayıtlar Drive'da duruyor. Tamamen silmek isterseniz bunu siz yapın.`);
      return out({ ok: true, rows: n });
    }
    if (d.kind !== 'rec' && d.kind !== 'done') return out({ ok: false, error: 'kind' });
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
  if (q.t === TOKEN && q.ev) { try { return out(step(q)); } catch (err) { return out({ ok: false, error: String(err) }); } }
  if (q.t !== TOKEN || !q.kid) return out({ ok: false });
  const sh = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET')).getSheetByName('Testler');
  const v = sh.getDataRange().getValues(), h = v[0], rows = [];
  for (let i = 1; i < v.length; i++) {
    if (String(v[i][1]) !== q.kid) continue;
    const r = {}; h.forEach((k, j) => r[k] = v[i][j] instanceof Date ? v[i][j].toISOString() : v[i][j]);
    delete r['Kayıt klasörü']; delete r['Veli e-posta']; delete r['Veli telefon']; delete r['Bildirim'];
    rows.push(r);
  }
  let questions = [];
  try { questions = rowsOf(tab('Sorular')).rows.filter(x => String(x['Çocuk kodu']) === q.kid).map(x => ({ at: x['Zaman'] instanceof Date ? x['Zaman'].toISOString() : String(x['Zaman']), q: x['Soru'], a: x['Durum'] === 'onaylandı' ? x['Cevap'] : '' })); } catch (e) {}
  let plan = null; try { plan = planOf(q.kid); } catch (e) {}
  return out({ ok: true, rows, questions, plan });
}

/** Durum "hazır" yapılınca veliye haber verir: e-posta varsa e-posta gönderir; yalnızca telefon varsa
 *  Sara'ya, veliye WhatsApp'tan tek dokunuşla gönderebileceği bir bağlantı yollar. */
const BOOKS = { BK001: ['Dünyayı Okuyan Çocuk', 28, 'orta'], BK002: ['Tıfıl Şerlok', 34, 'derin'], BK003: ['Bay Pisboğaz', 24, 'orta'], BK004: ['Çizgili', 30, 'hafif'],
  BK005: ['İşte Mert! Okul Konseri', 26, 'orta'], BK006: ['Bir Kedi Daha', 30, 'orta'], BK007: ['Kaybolan Kurabiyeler', 33, 'derin'],
  BK008: ["Pelin'in Dili Masaya Nasıl Yapıştı?", 20, 'orta'], BK009: ['Sihirli Fasulye / Mavi Çakal', 33, 'orta'], BK010: ['Çizgi Roman Faresi', 37, 'derin'],
  BK015: ["Para Nasıl Harcanır?", 25, 'orta'],
  BK016: ["Robin Hood", 50, 'derin'],
  BK017: ["Görünmez Uli", 46, 'derin'],
  BK018: ["Bir Şeftali Bin Şeftali", 54, 'derin'],
  BK019: ["Bunun Adı Findel", 55, 'derin'],
  BK020: ["Dedektif Zebra ve Kayıp Kurabiyelerin Gizemi", 27, 'orta'],
  BK021: ["Komik Hayvan İsimleri Bakanlığı", 31, 'derin'],
  BK022: ["Siyah Beyazlılar Kulübü", 18, 'orta'],
  BK023: ["Müzedeki Sandalye", 25, 'orta'],
  BK024: ["Neşeli Günler İlkokulu: Dino Civcivi", 56, 'derin'],
  BK025: ["Bir Çorap", 8, 'hafif'],
  BK026: ["Yerime Geç Ayı!", 22, 'hafif'],
  BK027: ["Annem, Ben ve Duygularımız", 29, 'orta'],
  BK028: ["İyi Yürekli Dev Memo", 31, 'orta'],
  BK029: ["Safari Park'ta Dev Pancar Çılgınlığı", 14, 'hafif'],
  BK030: ["Neşeli Günler İlkokulu: Teneffüs Tavşanları", 54, 'derin'],
  BK031: ["Neşeli Günler İlkokulu: Spor Şenliği Tavuğu", 48, 'orta'],
  BK032: ["Çekilin, Ben Okurum!", 46, 'orta'],
  BK013: ["Şifayı Kaptık Hastanesi", 43, 'derin'],
  BK033: ["Dünyanın En Korkak Hayvanı", 31, 'hafif'],
  BK034: ["Kankalar Sahilde", 26, 'hafif'],
  BK035: ["Denizin Derinlikleri", 44, 'derin'],
  BK036: ["Çekilin, Ben Yazarım!", 47, 'orta'],
  BK037: ["Balıkların Rüyası", 46, 'derin'],
  BK038: ["İşte Mert! Haftanın Yıldızı", 26, 'orta'],
  BK039: ["İşte Mert! Mert'in Cesareti", 27, 'orta'],
  BK040: ["Neşeli Günler İlkokulu: Havuzdaki Köpekbalığı", 49, 'derin'],
  BK041: ["Nohut Adam", 46, 'orta'],
  BK042: ["Neşeli Günler İlkokulu: Süper Köpek", 54, 'derin'],
  BK043: ["Neşeli Günler İlkokulu: Sihirli Hamster", 56, 'derin'],
  BK044: ["Cin Ali'nin Topu", 0, 'hafif'],
  BK046: ["Cin Ali ile Berber Fil", 23, 'hafif'],
  BK047: ["Bay Kocaburun", 31, 'orta'],
  BK048: ["Küçük Bayan Aceleci", 26, 'orta'],
  BK045: ["Cin Ali'nin Topacı", 19, 'hafif'],
  BK049: ["Cin Ali'nin Atı", 0, 'hafif'],
  BK050: ["Cin Ali'nin Karagözlü Kuzusu", 19, 'hafif'],
  BK051: ["Cin Ali'nin Oyuncakları", 13, 'hafif'],
  BK052: ["Cin Ali Okula Başlıyor", 23, 'hafif'],
  BK053: ["Cin Ali Okulda", 25, 'hafif'],
  BK054: ["Cin Ali Çocuk Bahçesinde", 24, 'hafif'],
  BK055: ["Cin Ali Kır Gezisinde", 26, 'hafif'],
  BK056: ["Bay Unutkan", 21, 'orta'],
  BK057: ["Küçük Bayan Bilge", 26, 'orta'],
  BK058: ["Küçük Bayan İnatçı", 23, 'orta'],
  BK059: ["Şu Yaramaz Tavşanlar", 18, 'orta'],
  BK060: ["Sihirli Dokunuş", 56, 'derin'],
  BK061: ["Hıhıcık", 39, 'orta'],
  BK062: ["Pekicik", 38, 'orta'],
  BK063: ["Sevgi Masalı", 52, 'derin'],
  BK064: ["Üç Huysuz Keçi", 34, 'hafif'],
  BK065: ["Mülteci Kimdir?", 19, 'hafif'],
  BK066: ["Tıfıl Şerlok: Kayıp Patateslerin Gizemi", 35, 'derin'],
  BK067: ["Tıfıl Şerlok: Gizli Hayran", 36, 'derin'],
  BK068: ["Tıfıl Şerlok: Yaz Kampı Macerası", 38, 'derin'],
  BK069: ["Tıfıl Şerlok: Londra Macerası", 41, 'derin'],
  BK070: ["Görünmez İp", 25, 'orta'],
  BK071: ["Kaybolan Eldiven", 21, 'hafif'],
  BK072: ["Komik Yer İsimleri Oteli", 34, 'derin'],
  BK073: ["Büyük Macera", 28, 'orta'],
  BK074: ["Ben Bir Dinozorum!", 19, 'orta'],
  BK075: ["Peppa Pig: Büyüyünce Ne Olsam?", 30, 'orta'],
  BK076: ["Annem Bir Melek", 20, 'hafif'],
  BK077: ["Kelime Koleksiyoncusu", 30, 'orta'],
  BK078: ["Mış Gibi", 30, 'orta'],
  BK079: ["Minik Elif Anaokuluna Başlıyor", 29, 'hafif'],
  BK080: ["Gündüz ve Gece", 28, 'hafif'],
  BK081: ["Ay'ı Kim Çaldı?", 25, 'orta'],
  BK082: ["Benim Duygularım ve Annem", 22, 'hafif'] };
const LV = { filiz: 'Filiz', yaprak: 'Yaprak', dal: 'Dal', agac: 'Ağaç', orman: 'Orman' };
const bookList = s => String(s || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean).map(x => BOOKS[x.toUpperCase()] ? BOOKS[x.toUpperCase()][0] : x);
const understood = e => e === '' || e == null ? 'puanlandı' : +e >= 10 ? 'çok iyi anladı' : +e >= 7 ? 'iyi anladı' : 'biraz zorlandı';
const waPhone = p => { let ph = String(p).replace(/\D/g, ''); if (ph.startsWith('0')) ph = '90' + ph.slice(1); if (ph.length === 10) ph = '90' + ph; return ph; };
// "Raporu aç" bağlantısı: 30 gün geçerli, şifresiz giriş yapar ve raporu açar.
function openLink(kid, code, email, phone, quiz) {
  const token = Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('A' + token, JSON.stringify({ email: String(email || '').toLowerCase(), phone: String(phone || '').replace(/\D/g, ''), exp: Date.now() + 30 * 864e5 }));
  return APP_URL + '?ac=' + token + '&k=' + encodeURIComponent(kid) + (quiz ? '' : '&r=' + encodeURIComponent(code));
}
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
  const formName = String(g('Form veya kitap') || '').replace(/ formu$/, '');
  const place = ACC == null || E == null ? '' : ACC >= 97 && E >= 10 ? 'Kolay' : ACC < 90 || E <= 6 ? 'Zor' : 'Uygun';
  // Okur profili haritası: tablo ile çizilir (PDF dönüştürücü SVG çizmez).
  let map = '';
  if (dec != null && lang != null) {
    const cx = Math.min(9, Math.floor(dec * 10)), cy = 9 - Math.min(9, Math.floor(lang * 10));
    const quad = (qx, qy, l1, l2, bg) => {
      let t = '<td style="background:' + bg + ';border:1px solid #9fb2a5;padding:4px;vertical-align:top;width:50%"><div style="text-align:center;color:#5b6b60;font-size:8.5pt;line-height:1.2;height:24px">' + l1 + '<br>' + l2 + '</div><table style="width:100%;border-collapse:collapse">';
      for (let y = 0; y < 5; y++) { t += '<tr>'; for (let x = 0; x < 5; x++) { const hit = qx * 5 + x === cx && qy * 5 + y === cy; t += '<td style="height:17px;width:20%;padding:0;text-align:center;font-size:15pt;line-height:17px;color:#f2b632">' + (hit ? '●' : '') + '</td>'; } t += '</tr>'; }
      return t + '</table></td>';
    };
    map = '<div class="tag">Okur profili haritası (' + hx(formName) + ' formu)</div><div class="m" style="font-size:8.5pt">↑ Dil ve anlama</div>'
      + '<table style="width:100%;border-collapse:collapse;border:1.5px solid #5b6b60"><tr>' + quad(0, 0, 'Anlıyor,', 'okumada destek', '#ffffff') + quad(1, 0, 'Güçlü', 'okur', '#e3f1e7') + '</tr><tr>'
      + quad(0, 1, 'İki alanda', 'destek', '#ffffff') + quad(1, 1, 'Çözüyor,', 'anlamda destek', '#ffffff') + '</tr></table>'
      + '<div class="m" style="text-align:right;font-size:8.5pt">Kelime çözme →</div><div style="font-size:9.5pt;margin-top:4px"><span style="color:#f2b632;font-size:13pt">●</span> <b>' + hx(name) + ' · ' + hx(formName) + '</b>: ' + profile + '</div>';
  }
  const meters = '<table style="width:100%;border-collapse:collapse;margin-top:6px">' + M.map(m => { const w = m[1] == null ? 0 : Math.max(3, Math.min(100, Math.round(m[1] / m[2] * 100))); return '<tr><td style="padding:3px 4px 3px 0;font-size:9.5pt;width:34%">' + m[0] + '</td><td style="padding:3px 0;width:44%"><table style="width:100%;border-collapse:collapse;background:#e3f1e7"><tr><td style="width:' + w + '%;background:' + m[4] + ';height:9px;padding:0"></td><td style="padding:0"></td></tr></table></td><td style="padding:3px 0 3px 6px;text-align:right;font-size:9.5pt;white-space:nowrap">' + hx(m[3]) + '</td></tr>'; }).join('') + '</table>'
    + '<div class="m" style="font-size:8.5pt;margin-top:4px"><span style="color:#1f8a4c">●</span> iyi &nbsp; <span style="color:#d98e04">●</span> takip et &nbsp; <span style="color:#c8432f">●</span> destek ver</div>';
  const steps = '<table style="width:100%;border-collapse:separate;border-spacing:6px 0"><tr>'
    + '<td style="border:1px solid #d6e0d6;padding:6px 8px;font-size:9.5pt;vertical-align:top"><b>1. ' + hx(formName) + '</b><br>' + (place ? '<span style="color:' + (place === 'Zor' ? '#c8432f' : place === 'Kolay' ? '#d98e04' : '#1f8a4c') + ';font-weight:bold">' + place + '</span> · ' : '') + 'doğruluk %' + (ACC ?? '–') + ', anlama ' + (E ?? '–') + '/12</td>'
    + (nf ? '<td style="border:2px solid #1f7a45;background:#e3f1e7;padding:6px 8px;font-size:9.5pt;vertical-align:top"><b>2. ' + nf + ' · sıradaki</b><br>' + hx(d.n || nf + ' formunu başka bir gün, çocuk dinlenmişken Bookoom uygulamasından yapın.') + '</td>' : '<td style="border:2px solid #1f7a45;background:#e3f1e7;padding:6px 8px;font-size:9.5pt"><b>Seviye belirlendi</b><br>Önerilen kitaplarla başlayın; her kitaptan sonra uygulamadan quizi yapın.</td>')
    + '</tr></table>';
  const box = (t, body) => '<div class="box"><h3>' + t + '</h3>' + body + '</div>';
  const detA = det.filter(x => /Kelime okuma|Kelime bilgisi/.test(x)), detB = det.filter(x => /Uydurma/.test(x)), detR = det.filter(x => /Metin okuma|Anlama:/.test(x));
  const plan = [nf ? nf + ' formu sonucuna göre başlangıç seviyesini kesinleştirir.' : 'Seviyeye uygun kitapları önerir ve ilerlemeyi izler.',
    'Şimdilik ' + hx(g('Seviye') || 'bu') + ' düzeyinde' + (g('Anlama yükü') ? ', anlama yükü ' + hx(g('Anlama yükü')) : '') + ' kitaplar önerir.',
    'Her kitaptan sonra 5 soruluk quiz ve eş–zıt kelime oyunu ile anlamayı ve kelime bilgisini destekler.'];
  const html = '<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;color:#14251b;font-size:10.5pt;line-height:1.4;margin:0}h1{font-size:22pt;margin:2px 0 0}h2{font-size:13pt;margin:14px 0 4px}h3{font-size:11pt;color:#1f7a45;margin:0 0 4px}'
    + '.m{color:#5b6b60}.tag{color:#5b6b60;font-size:9pt}.v{color:#1f8a4c}.x{color:#c8432f}.verdict{font-size:14pt;font-weight:bold;line-height:1.25;margin:4px 0 6px}'
    + '.box{border-top:1px solid #d6e0d6;padding-top:8px;margin-top:10px}table{border-collapse:collapse}.t{width:100%}.t td,.t th{border-bottom:1px solid #d6e0d6;padding:3px 5px;text-align:left;vertical-align:top;font-size:9.5pt}.t th{color:#5b6b60}'
    + '.note{font-size:8.5pt;color:#5b6b60;border-left:3px solid #f2b632;padding:3px 8px;margin-top:12px}ul{margin:4px 0;padding-left:18px}li{margin-bottom:4px;font-size:9.5pt}</style></head><body>'
    + '<table style="width:100%;border-bottom:3px solid #1f7a45;margin-bottom:10px"><tr><td style="vertical-align:bottom;padding-bottom:6px"><div class="tag">Bookoom Okuma Kontrolü · Sonuç raporu</div><h1>Okur Profili: ' + hx(name) + '</h1></td>'
    + '<td style="vertical-align:bottom;text-align:right;padding-bottom:6px" class="tag">' + hx([date, formName + ' formu', grade + '. sınıf'].join(' · ')) + '</td></tr></table>'
    + '<table style="width:100%"><tr><td style="width:44%;vertical-align:top;padding-right:16px">' + map + '</td><td style="vertical-align:top">'
    + '<div class="tag">Sonuç</div>' + (verdict ? '<div class="verdict">' + hx(verdict) + '</div>' : '') + (d.s ? '<div style="font-size:9.5pt">' + hx(d.s) + '</div>' : '')
    + '<div style="margin-top:6px;font-size:9.5pt">Başlangıç kitap seviyesi: <b style="color:#1f7a45;font-size:12pt">' + hx(g('Seviye') || 'belirleniyor') + '</b>' + (g('Anlama yükü') ? ' · anlama yükü ' + hx(g('Anlama yükü')) : '') + '</div>'
    + meters + '</td></tr></table>'
    + box(nf ? 'Sıradaki adım: ' + nf + ' formu' : 'Sıradaki adım', steps)
    + (g("Sara'nın notu") ? box('Bookoom\'un notu', '<div style="font-size:9.5pt">' + hx(g("Sara'nın notu")) + '</div>') : '')
    + '<table style="width:100%;margin-top:4px"><tr><td style="width:50%;vertical-align:top;padding-right:12px">' + box('Ebeveyn için', '<ul>' + tips.map(t => '<li>' + t + '</li>').join('') + '</ul>') + '</td>'
    + '<td style="vertical-align:top;padding-left:12px">' + box('Bookoom ne yapacak', '<ul>' + plan.map(t => '<li>' + t + '</li>').join('') + '</ul>') + '</td></tr></table>'
    + (books.length ? box('Önerilen kitaplar', '<ul>' + books.map(b => '<li>' + b + '</li>').join('') + '</ul>') : '')
    + (det.length ? '<h2>' + hx(formName) + ' formu ayrıntıları</h2>'
      + ((detA.length || detB.length) ? '<table style="width:100%"><tr><td style="width:50%;vertical-align:top;padding-right:12px">' + detA.map(x => '<div class="box">' + x + '</div>').join('') + '</td><td style="vertical-align:top;padding-left:12px">' + detB.map(x => '<div class="box">' + x + '</div>').join('') + '</td></tr></table>' : '')
      + detR.map(x => '<div class="box">' + x + '</div>').join('') : '')
    + '<div class="note">Puanlar ses kayıtları dinlenerek verildi; kısmi puanlar yaklaşıktır. Eşikler geçicidir. Bu bir tarama sonucudur, tanı değildir. · ' + APP_URL + '</div></body></html>';
  return Utilities.newBlob(html, 'text/html', 'rapor.html').getAs('application/pdf').setName('Bookoom raporu - ' + String(name).replace(/[\\/:*?"<>|]/g, '') + '.pdf');
}

function onSheetEdit(e) {
  const sh = e.range.getSheet(); if (e.range.getRow() < 2) return;
  if (sh.getName() === 'Sorular') { notifyAnswers(); return; }
  if (sh.getName() !== 'Testler') return;
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  if (e.range.getColumn() !== h.indexOf('Durum') + 1) return;
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try { for (let r = e.range.getRow(); r < e.range.getRow() + e.range.getNumRows(); r++) notifyRow(sh, h, r); } finally { lock.releaseLock(); }
}

// Her dakika: Durum = hazır olup henüz bildirilmemiş satırlara bildirim gönderir
// (tablo Claude tarafından ya da başka bir yoldan güncellendiğinde de çalışır).
function notifyPending() {
  const sh = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET')).getSheetByName('Testler');
  const v = sh.getDataRange().getValues(), h = v[0], iD = h.indexOf('Durum'), iB = h.indexOf('Bildirim');
  const lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return;
  try { for (let i = 1; i < v.length; i++) if (String(v[i][iD]).trim() === 'hazır' && !v[i][iB]) notifyRow(sh, h, i + 1); notifyAnswers(); } finally { lock.releaseLock(); }
  try { planJobs(); } catch (e) { Logger.log(e); }
}

// Onaylanan cevapları veliye gönderir.
function notifyAnswers() {
  const sh = tab('Sorular'), { h, rows } = rowsOf(sh), col = n => h.indexOf(n) + 1;
  rows.filter(x => String(x['Durum']).trim() === 'onaylandı' && String(x['Cevap']).trim() && !x['Bildirim']).forEach(x => {
    const text = `Merhaba!\n\n${x['Ad']} hakkındaki sorunuz:\n"${x['Soru']}"\n\nBookoom'un cevabı:\n${x['Cevap']}\n\nCevabı uygulamada, ${x['Ad']} panosundaki "Sorular" bölümünde de görebilirsiniz: ${APP_URL}\n\nBookoom`;
    let done = '';
    if (x['Veli e-posta']) { MailApp.sendEmail(String(x['Veli e-posta']), `Bookoom: sorunuzun cevabı`, text, { name: 'Bookoom', replyTo: EMAIL }); done = 'e-posta gönderildi ' + new Date().toLocaleString('tr-TR'); }
    else if (x['Veli telefon']) {
      let ph = String(x['Veli telefon']).replace(/\D/g, ''); if (ph.startsWith('0')) ph = '90' + ph.slice(1); if (ph.length === 10) ph = '90' + ph;
      MailApp.sendEmail(EMAIL, `Bookoom: ${x['Ad']} velisine cevabı WhatsApp ile gönderin`, 'https://wa.me/' + ph + '?text=' + encodeURIComponent(text));
      done = 'WhatsApp bağlantısı Sara\'ya gönderildi ' + new Date().toLocaleString('tr-TR');
    } else done = 'iletişim yok (cevap uygulamada görünür)';
    sh.getRange(x._r, col('Bildirim')).setValue(done);
  });
}

function notifyRow(sh, h, r) {
  const col = n => h.indexOf(n) + 1;
  const v = sh.getRange(r, 1, 1, h.length).getValues()[0], g = n => v[h.indexOf(n)];
  if (String(g('Durum')).trim() !== 'hazır' || g('Bildirim')) return;
  const quiz = g('Tür') === 'kitap quizi';
  // Puanlar boşsa bildirimi gönderme, Durum'u geri al.
  if (quiz ? g('E /12') === '' : (g('A /20') === '' || g('E /12') === '' || g('Seviye') === '')) {
    const c = sh.getRange(r, col('Durum')); c.setValue('bekliyor');
    c.setNote('Bildirim gönderilmedi: önce puanları' + (quiz ? ' (E /12)' : ', Seviye ve Sonraki form') + ' doldurun, sonra Durum = hazır yapın.');
    return;
  }
  sh.getRange(r, col('Durum')).clearNote();
  const name = g('Ad'), lvl = g('Seviye') || '-', books = bookList(g('Kitaplar')), note = g("Sara'nın notu");
  const link = openLink(g('Çocuk kodu'), g('Test kodu'), g('Veli e-posta'), g('Veli telefon'), quiz);
  const text = quiz
    ? `Merhaba! ${name}, "${g('Form veya kitap')}" kitabının quizini tamamladı: ${understood(g('E /12'))}.\n` + (note ? `Not: ${note}\n` : '') + `\nAyrıntılar Bookoom'da: ${link}\n\nBookoom`
    : `Merhaba! ${name} için Bookoom okuma raporu hazır.\n\nBaşlangıç kitap seviyesi: ${lvl}\n` +
      (LV[g('Sonraki form')] ? `Sıradaki adım: ${LV[g('Sonraki form')]} formu\n` : '') +
      `\nRaporun tamamını, önerilen kitapları ve notlarımızı görmek için açın:\n${link}\n\nBookoom`;
  const html = '<div style="font-family:Arial,sans-serif;color:#14251b;font-size:15px;line-height:1.5;max-width:520px">'
    + '<div style="font-size:22px;font-weight:bold;color:#1f7a45;margin-bottom:8px">Bookoom</div>'
    + (quiz ? `<p>Merhaba! <b>${hx(name)}</b>, <b>${hx(g('Form veya kitap'))}</b> kitabının quizini tamamladı: <b>${understood(g('E /12'))}</b>.</p>`
            : `<p>Merhaba! <b>${hx(name)}</b> için okuma raporu hazır.</p><p>Başlangıç kitap seviyesi: <b style="color:#1f7a45">${hx(lvl)}</b>` + (LV[g('Sonraki form')] ? `<br>Sıradaki adım: <b>${LV[g('Sonraki form')]} formu</b>` : '') + '</p>')
    + `<p style="margin:22px 0"><a href="${link}" style="background:#1f7a45;color:#fff;text-decoration:none;padding:14px 22px;border-radius:12px;font-weight:bold;display:inline-block">${quiz ? 'Bookoom\'da aç' : 'Raporu aç'}</a></p>`
    + `<p style="color:#5b6b60;font-size:13px">Bağlantı ${name} panosunu bu cihazda açar, şifre gerekmez. Raporun PDF'ini uygulamadaki "PDF indir" düğmesiyle alabilirsiniz.</p></div>`;
  let done = '';
  if (g('Veli e-posta')) {
    MailApp.sendEmail(String(g('Veli e-posta')), quiz ? `Bookoom: ${name} quiz sonucu` : `Bookoom: ${name} için okuma raporu hazır`, text, { name: 'Bookoom', replyTo: EMAIL, htmlBody: html });
    done = 'e-posta gönderildi ' + new Date().toLocaleString('tr-TR');
  } else if (g('Veli telefon')) {
    const wa = 'https://wa.me/' + waPhone(g('Veli telefon')) + '?text=' + encodeURIComponent(text);
    MailApp.sendEmail(EMAIL, `Bookoom: ${name} veliye WhatsApp ile haber verin`, `Bu velinin e-postası yok. Bağlantıya dokunun, WhatsApp hazır mesajla açılır; "Gönder"e basın:\n\n${wa}`,
      { htmlBody: `<p>Bu velinin e-postası yok (${hx(name)}).</p><p><a href="${wa}" style="background:#25d366;color:#fff;text-decoration:none;padding:12px 20px;border-radius:12px;font-weight:bold;display:inline-block">WhatsApp'ta aç ve gönder</a></p><p style="color:#5b6b60;font-size:13px">Gidecek mesaj:</p><pre style="white-space:pre-wrap;font-family:Arial,sans-serif;background:#f3f6f2;padding:10px;border-radius:8px">${hx(text)}</pre>` });
    done = 'WhatsApp bağlantısı Sara\'ya gönderildi ' + new Date().toLocaleString('tr-TR');
  }
  if (done) sh.getRange(r, col('Bildirim')).setValue(done);
}

// Bir satırın PDF'ini denemek için: satır numarasını yazıp çalıştırın; PDF Bookoom kayıtları klasörüne kaydedilir.
function testPdf() {
  const ROW = 2;
  const sh = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET')).getSheetByName('Testler');
  const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], v = sh.getRange(ROW, 1, 1, h.length).getValues()[0];
  const f = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER')).createFile(reportPdf(n => v[h.indexOf(n)]));
  Logger.log(f.getUrl());
}
