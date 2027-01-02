// Bookoom test sürümü 0.2 — çocuk testi kendisi yapar: uygulama soruları sesli okur, cevapları süreli kaydeder,
// kayıtları Bookoom'un Google Drive'ına yükler. Sara puanlar; rapor hazır olunca uygulamada görünür.
{
const START = g => g <= 1 ? 'filiz' : g == 2 ? 'yaprak' : g <= 4 ? 'dal' : g <= 6 ? 'agac' : 'orman';
const LIMIT = { A: 60, B: 45, C: 20, D: 60, E: 45 };
const KEY = 'bookoom.v2';
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const bookTitle = id => (BOOKS.find(b => b.id === id) || {}).t || id;
const LV = { filiz: 'Filiz', yaprak: 'Yaprak', dal: 'Dal', agac: 'Ağaç', orman: 'Orman' };

// ---------- local storage ----------
let S = { consent: null, contact: null, kids: [], tests: {}, reports: {}, questions: {} };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
S.questions = S.questions || {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
let dbp;
const db = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open('bookoom2', 1); r.onupgradeneeded = () => r.result.createObjectStore('rec'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
const idb = async (m, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('rec', m), q = fn(t.objectStore('rec')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
const put = (k, v) => idb('readwrite', s => s.put(v, k));
const get = k => idb('readonly', s => s.get(k)).catch(() => null);
const keys = () => idb('readonly', s => s.getAllKeys()).catch(() => []);
const del = k => idb('readwrite', s => s.delete(k)).catch(() => {});
const clearAll = () => idb('readwrite', s => s.clear()).catch(() => {});

// ---------- server ----------
const b64 = blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(blob); });
async function post(body) {
  if (!API) throw new Error('no api');
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ t: API_TOKEN, ...body }) });
  const j = await r.json(); if (!j.ok) throw new Error(j.error || 'server'); return j;
}
function logIssue(what, info) {
  try {
    const T = view.name === 'test' && view.id ? S.tests[view.id] : null, kid = T ? S.kids.find(k => k.id === T.kid) : null;
    post({ kind: 'log', what, kid: kid ? kid.id : '', name: kid ? kid.name : '', test: T ? T.label : '', info: JSON.stringify(info || {}), ua: navigator.userAgent }).catch(() => {});
  } catch (e) {}
}
window.addEventListener('error', e => logIssue('uygulama hatası', { msg: e.message, line: e.lineno }));
window.addEventListener('unhandledrejection', e => logIssue('uygulama hatası', { msg: String(e.reason && (e.reason.message || e.reason)) }));
const ext = t => (t || '').includes('mp4') || (t || '').includes('aac') ? 'm4a' : (t || '').includes('ogg') ? 'ogg' : 'webm';
async function upload(test, part) {
  const T = S.tests[test]; if (!T) return; const kid = S.kids.find(k => k.id === T.kid), blob = await get(test + '|' + part);
  if (!blob || !kid) return;
  try {
    await post({ kind: 'rec', kid: kid.id, name: kid.name, grade: kid.grade, test: T.label, file: `${part}.${ext(blob.type)}`, mime: blob.type || 'audio/webm', b64: await b64(blob) });
    T.up[part] = true; save();
  } catch (e) { /* tekrar denenecek */ }
}
async function finish(test) {
  const T = S.tests[test], kid = S.kids.find(k => k.id === T.kid);
  const mine = (await keys()).map(String).filter(k => k.startsWith(test + '|')).map(k => k.split('|')[1]);
  for (const part of mine) if (!T.up[part]) await upload(test, part);
  if (!mine.every(p => T.up[p])) return false;
  try { await post({ kind: 'done', kid: kid.id, name: kid.name, grade: kid.grade, test: T.label, type: T.kind === 'quiz' ? 'kitap quizi' : 'okuma kontrolü', what: T.kind === 'quiz' ? bookTitle(T.book) : LV[T.form] + ' formu', note: T.note || '', email: (S.contact || {}).email || '', phone: (S.contact || {}).phone || '' }); T.sent = true; save(); return true; }
  catch (e) { return false; }
}
async function retryPending() { for (const id in S.tests) { const T = S.tests[id]; if (T.done && !T.sent) await finish(id); } }
async function fetchReports(kid) {
  if (!API) return;
  try { const r = await fetch(`${API}?t=${encodeURIComponent(API_TOKEN)}&kid=${encodeURIComponent(kid.id)}`); const j = await r.json(); if (j.ok) { S.reports[kid.id] = j.rows; if (S.plan && S.plan.pending) await flushPlan(); else if (j.plan) S.plan = j.plan; if (j.questions) S.questions[kid.id] = j.questions.map(q => Object.assign(q, { seen: ((S.questions[kid.id] || []).find(o => o.q === q.q && o.a) || {}).seen })); save(); } } catch (e) {}
}

// ---------- speech + recording ----------
// Ses sırası: 1) cihazdaki bilinen Türkçe kadın sesi, 2) uygulamayla gelen kadın sesi kaydı (ses/),
// 3) cihazdaki başka bir Türkçe ses. Türkçe olmayan bir sesle Türkçe soru okunmaz: çocuk anlayamaz.
const FEMALE = /emel|yelda|filiz|seda|female|kad[ıi]n/i, CLIPS = typeof VOICE_CLIPS === 'undefined' ? {} : VOICE_CLIPS;
let voice = null, goodVoice = false;
const loadVoice = () => {
  const tr = (speechSynthesis.getVoices() || []).filter(x => /^tr/i.test(x.lang)), f = tr.filter(x => FEMALE.test(x.name));
  voice = f.find(x => /natural|enhanced|premium/i.test(x.name)) || f[0] || tr[0] || null; goodVoice = !!f.length;
};
if ('speechSynthesis' in window) { loadVoice(); speechSynthesis.onvoiceschanged = loadVoice; }
// Veli "Sesi değiştir" ile seçerse bu cihazda o ses kullanılır.
const VOICE_KEY = 'bookoom.voice';
const useClips = () => { let v = ''; try { v = localStorage.getItem(VOICE_KEY) || ''; } catch (e) {} return v === 'clip' || (v !== 'device' || !voice) && !goodVoice; };
const player = new Audio(); let stopClip = null;
function hush() { if (stopClip) stopClip(); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
function speakClip(text) {
  return new Promise(res => {
    const end = ok => { if (stopClip !== halt) return; stopClip = null; clearTimeout(t); player.onended = player.onerror = null; player.pause(); res(ok); }, halt = () => end(true);
    const t = setTimeout(() => end(player.currentTime > 0), 15000);
    stopClip = halt; player.onended = () => end(true); player.onerror = () => end(false);
    player.src = 'ses/' + CLIPS[text] + '.mp3'; player.play().catch(() => end(false));
  });
}
function speakDevice(text) {
  return new Promise(res => {
    if (!voice) return res();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'tr-TR'; u.voice = voice; u.rate = .85; u.volume = 1;
    let done = false; const end = () => { if (!done) { done = true; res(); } };
    u.onend = end; u.onerror = end; setTimeout(end, 4000 + text.length * 120); speechSynthesis.speak(u);
  });
}
async function speak(text) {
  if (!text) return;
  hush();
  if (CLIPS[text] && useClips() && await speakClip(text)) return;
  return speakDevice(text);
}
let stream = null, rec = null, tick = null;
function releaseMic() { try { if (stream) stream.getTracks().forEach(t => t.stop()); } catch (e) {} stream = null; }
async function mic() { if (stream && stream.active) return stream; stream = await navigator.mediaDevices.getUserMedia({ audio: true }); return stream; }
const mime = () => { if (!window.MediaRecorder) return ''; for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']) if (MediaRecorder.isTypeSupported(m)) return m; return ''; };
function record(seconds, onTick) {
  return new Promise(async (res, rej) => {
    try { await mic(); } catch (e) { return rej(e); }
    const m = mime(); rec = new MediaRecorder(stream, m ? { mimeType: m } : undefined); const ch = [];
    rec.ondataavailable = e => e.data.size && ch.push(e.data);
    rec.onstop = () => { clearInterval(tick); const r = rec; rec = null; releaseMic(); res(new Blob(ch, { type: (r && r.mimeType) || m || 'audio/webm' })); };
    const t0 = Date.now(); rec.start(1000);
    tick = setInterval(() => { const left = Math.max(0, seconds - Math.floor((Date.now() - t0) / 1000)); onTick && onTick(left); if (left <= 0) stopRec(); }, 250);
  });
}
function stopRec() { clearInterval(tick); if (rec && rec.state !== 'inactive') rec.stop(); }
function stopAll() { stopRec(); hush(); }
const beep = () => { try { navigator.vibrate && navigator.vibrate(200); } catch (e) {} };

// ---------- views ----------
let view = { name: 'home' }, lastSync = 0;
document.addEventListener('visibilitychange', () => { if (!document.hidden && view.name === 'home') render(); });
function go(v) { stopAll(); view = v; render(); window.scrollTo(0, 0); }
document.getElementById('home').onclick = e => { e.preventDefault(); go({ name: 'home' }); };
function render() {
  if (view.name === 'login') return loginView();
  if (!S.consent) return welcome();
  if (!S.contact && view.name !== 'contact') return contactForm();
  if (view.name === 'books') view = { name: 'dash', kid: view.kid, tab: 'kitaplar' };
  ({ home, kid: kidForm, test: testView, report, contact: contactForm, dash }[view.name] || home)();
}

function welcome() {
  app.innerHTML = `<h1>Çocuğunuzun okuma seviyesini birlikte bulalım</h1>
  <p>Bookoom, yaklaşık 15 dakikalık bir okuma kontrolüyle çocuğunuzun seviyesini bulur ve ona uygun kitapları önerir. Çocuk testi telefonda kendisi yapar: uygulama soruları sesli okur, çocuğun cevaplarını kaydeder. Sonucu Bookoom ekibi değerlendirir.</p>
  <div class="card"><h2>Veri ve onay</h2>
  <div class="consent"><p><b>Hangi veriler?</b> Çocuğun adı (veya takma adı), sınıfı ve testteki ses kayıtları.</p>
  <ul><li><b>Ne için?</b> Yalnızca okuma seviyesini belirlemek ve kitap önermek için.</li>
  <li><b>Nerede?</b> Kayıtlar Bookoom'un Google Drive hesabında (bookoom.kids@gmail.com) saklanır ve yalnızca Bookoom ekibi dinler.</li>
  <li><b>İletişim:</b> E-posta adresiniz veya telefon numaranız yalnızca rapor hazır olduğunda size haber vermek ve çocuğunuzun panosundaki güncellemeleri bildirmek ve ücretsiz dönemin sonunda devam etmek isteyip istemediğinizi sormak için kullanılır.</li>
  <li><b>Sayım:</b> Siteyi kaç cihazın açtığını isimsiz sayarız. Kayıtlı ailelerde testin bittiğini, raporun açıldığını ve quizlerin yapıldığını Bookoom'u geliştirmek için görürüz.</li>
  <li><b>Ne kadar süre?</b> Test dönemi bitince silinir.</li>
  <li><b>Silme:</b> Uygulamadan çocuğu silebilir, bookoom.kids@gmail.com adresine yazarak kayıtların silinmesini isteyebilirsiniz.</li></ul></div>
  <label class="check" style="margin-top:12px"><input type="checkbox" id="ok"> Velisi olarak bu bilgileri okudum ve çocuğumun okuma kayıtlarının yukarıdaki amaçla alınmasına onay veriyorum.</label>
  <p style="margin-top:12px"><button class="btn" id="go" disabled>Başlayalım</button></p></div>
  <p class="sm">Daha önce başka bir telefonda kayıt oldunuz mu? <button class="linkbtn" id="lg">E-posta ile giriş yapın</button></p>`;
  app.querySelector('#lg').onclick = () => go({ name: 'login' });
  const ok = app.querySelector('#ok'), b = app.querySelector('#go');
  ok.onchange = () => b.disabled = !ok.checked;
  b.onclick = () => { S.consent = { at: new Date().toISOString() }; save(); go({ name: S.kids.length ? 'home' : 'kid' }); };
}

function kidStatus(k) {
  const tests = Object.values(S.tests).filter(t => t.kid === k.id && t.kind !== 'quiz').sort((a, b) => b.started.localeCompare(a.started));
  const open = tests.find(t => !t.done);
  const all = (S.reports[k.id] || []).filter(r => r['Tür'] !== 'kitap quizi'), ready = all.filter(r => r['Durum'] === 'hazır'), last = ready[ready.length - 1];
  const pending = tests.find(t => t.done && !ready.some(r => r['Test kodu'] === t.label));
  const nf = last && last['Sonraki form'];
  const nextForm = nf && LV[nf] && !tests.some(t => t.form === nf && t.started > String(last['Zaman'] || '')) ? nf : null;
  return { tests, open, last, pending, nextForm };
}

function home() {
  const cards = S.kids.map(k => {
    const st = kidStatus(k);
    let status = '', action = '';
    if (st.open) { status = `<div class="status wait">Yarım kalan test: ${LV[st.open.form]} formu</div>`; action = `<button class="btn" data-t="${st.open.id}">Teste devam et</button>`; }
    else if (st.pending) status = `<div class="status wait">${st.pending.sent ? 'Raporunuz hazırlanıyor. Bookoom ekibi kayıtları dinliyor.' : 'Kayıtlar henüz gönderilemedi. İnternete bağlanınca otomatik gönderilecek.'}</div>`;
    else if (st.nextForm) { status = `<div class="status">Yeni form hazır: <b>${LV[st.nextForm]}</b></div>`; action = `<button class="btn" data-new="${k.id}" data-f="${st.nextForm}">${LV[st.nextForm]} formunu başlat</button>`; }
    else if (!st.tests.length) action = `<button class="btn" data-new="${k.id}">Okuma kontrolü başlat</button>`;
    const unread = (S.questions[k.id] || []).some(q => q.a && !q.seen);
    action += `<button class="btn ${action ? 'sec' : ''}" data-d="${k.id}">${esc(k.name)} panosu${unread ? ' • yeni cevap' : ''}</button>`;
    if (st.last) action += `<button class="btn sec" data-r="${k.id}">Son rapor</button>`;
    return `<div class="card stack"><div class="row" style="justify-content:space-between"><div><h2 style="margin:0">${esc(k.name)}</h2><span class="mute sm">${k.grade}. sınıf${st.last && st.last['Seviye'] ? ` · Seviye: <b>${esc(st.last['Seviye'])}</b>` : ''}</span></div>
    <button class="btn sec" data-del="${k.id}" aria-label="${esc(k.name)} adlı çocuğu sil">Sil</button></div>${status}${action ? `<div class="row">${action}</div>` : ''}</div>`;
  }).join('');
  app.innerHTML = `<h1>Çocuklarım</h1>${API ? '' : '<p class="banner">Test modu: sunucu bağlantısı henüz kurulmadı, kayıtlar bu telefonda bekliyor.</p>'}
  ${cards || '<p class="mute">Henüz çocuk eklenmedi.</p>'}
  <p class="row"><button class="btn sec" id="add">+ Çocuk ekle</button></p>
  <div class="card"><h3>Nasıl çalışır?</h3><ol class="sm"><li>Çocuğunuzu sessiz bir yere oturtun, telefonu ona verin (yaklaşık 15 dakika).</li><li>Uygulama soruları sesli okur, çocuğun okumasını ve cevaplarını kaydeder.</li><li>Kayıtlar Bookoom ekibine otomatik gider. Rapor hazır olunca burada görünür.</li></ol></div>
  <p class="row"><button class="btn sec" id="ct">İletişim bilgilerim</button></p>
  <p id="delall"><button class="btn warn" id="wipe">Tüm verilerimi sil</button></p>`;
  app.querySelector('#ct').onclick = () => go({ name: 'contact' });
  app.querySelector('#add').onclick = () => go({ name: 'kid' });
  app.querySelectorAll('[data-new]').forEach(b => b.onclick = () => newTest(b.dataset.new, b.dataset.f));
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => go({ name: 'test', id: b.dataset.t }));
  app.querySelectorAll('[data-r]').forEach(b => b.onclick = () => go({ name: 'report', kid: b.dataset.r }));
  app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => go({ name: 'dash', kid: b.dataset.d }));
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const k = S.kids.find(x => x.id === b.dataset.del), box = b.closest('.card');
    b.disabled = true;
    box.insertAdjacentHTML('beforeend', `<div class="status wait">${esc(k.name)} ve bu telefondaki kayıtları silinsin mi?<div class="row" style="margin-top:8px"><button class="btn warn" data-yes>Evet, sil</button><button class="btn sec" data-no>Vazgeç</button></div></div>`);
    box.querySelector('[data-yes]').onclick = async () => {
      for (const id of Object.keys(S.tests)) if (S.tests[id].kid === k.id) { for (const key of await keys()) if (String(key).startsWith(id + '|')) await del(key); delete S.tests[id]; }
      post({ kind: 'delete', kid: k.id, name: k.name }).catch(() => {});
      S.kids = S.kids.filter(x => x.id !== k.id); delete S.reports[k.id]; save(); render();
    };
    box.querySelector('[data-no]').onclick = () => render();
  });
  app.querySelector('#wipe').onclick = () => {
    const c = app.querySelector('#delall');
    c.innerHTML = `<span class="sm">Tüm çocuklar ve kayıtlar bu telefondan silinecek. Geri alınamaz.</span><span class="row" style="margin-top:8px"><button class="btn warn" id="yes">Evet, hepsini sil</button><button class="btn sec" id="no">Vazgeç</button></span>`;
    c.querySelector('#yes').onclick = async () => { S.kids.forEach(k => post({ kind: 'delete', kid: k.id, name: k.name }).catch(() => {})); await clearAll(); localStorage.removeItem(KEY); S = { consent: null, kids: [], tests: {}, reports: {}, questions: {} }; go({ name: 'home' }); };
    c.querySelector('#no').onclick = () => render();
  };
  if (API && Date.now() - lastSync > 20000) { lastSync = Date.now(); const before = JSON.stringify(S.reports); Promise.all([registerKids(), retryPending(), ...S.kids.map(fetchReports)]).then(() => { if (view.name === 'home' && JSON.stringify(S.reports) !== before) render(); }); }
}

function contactForm() {
  const c = S.contact || {};
  app.innerHTML = `<h1>Size nasıl haber verelim?</h1><div class="card stack">
  <p>Rapor hazır olduğunda size haber vereceğiz. E-posta adresinizi yazın; e-postanız yoksa telefon numaranızı yazın.</p>
  <div><label for="em">E-posta</label><input type="text" id="em" inputmode="email" autocomplete="email" value="${esc(c.email)}" placeholder="ornek@gmail.com"></div>
  <div><label for="ph">Telefon (e-posta yoksa)</label><input type="text" id="ph" inputmode="tel" autocomplete="tel" value="${esc(c.phone)}" placeholder="05xx xxx xx xx"></div>
  <p class="sm mute">Bu bilgi yalnızca bildirim ve çocuğunuzun panosundaki güncellemeler için kullanılır. Reklam veya başka bir amaçla kullanılmaz, kimseyle paylaşılmaz.</p>
  <p id="err" class="sm" style="color:var(--red)"></p>
  <div class="row"><button class="btn" id="s">Kaydet</button>${S.contact ? '<button class="btn sec" id="c">Vazgeç</button>' : ''}</div></div>`;
  app.querySelector('#s').onclick = () => {
    const email = app.querySelector('#em').value.trim(), phone = app.querySelector('#ph').value.trim(), err = app.querySelector('#err');
    if (!email && !phone) { err.textContent = 'Lütfen e-posta veya telefon numarası yazın.'; return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'E-posta adresi doğru görünmüyor.'; return; }
    if (!email && phone.replace(/\D/g, '').length < 10) { err.textContent = 'Telefon numarası eksik görünüyor.'; return; }
    S.contact = { email, phone }; S.kids.forEach(k => k.reg = false); save(); go({ name: S.kids.length ? 'home' : 'kid' });
  };
  const cb = app.querySelector('#c'); if (cb) cb.onclick = () => go({ name: 'home' });
}

function kidForm() {
  app.innerHTML = `<h1>Çocuk ekle</h1><div class="card stack">
  <div><label for="n">Adı veya takma adı</label><input type="text" id="n" autocomplete="off" maxlength="30"></div>
  <div><label for="g">Sınıfı</label><select id="g">${[1, 2, 3, 4, 5, 6, 7, 8].map(g => `<option value="${g}">${g}. sınıf</option>`).join('')}</select></div>
  <p class="sm mute">Soyadı, okul veya fotoğraf istemiyoruz.</p>
  <div class="row"><button class="btn" id="s">Kaydet</button><button class="btn sec" id="c">Vazgeç</button></div></div>`;
  app.querySelector('#s').onclick = () => { const n = app.querySelector('#n').value.trim(); if (!n) return app.querySelector('#n').focus(); S.kids.push({ id: uid(), name: n, grade: +app.querySelector('#g').value }); save(); go({ name: 'home' }); };
  app.querySelector('#c').onclick = () => go({ name: 'home' });
}

function newTest(kidId, form) {
  const kid = S.kids.find(k => k.id === kidId), id = uid(), f = form || START(kid.grade);
  const d = new Date(), label = `${d.toISOString().slice(0, 10)} ${LV[f]} ${id.slice(-4)}`;
  S.tests[id] = { id, kid: kidId, form: f, label, started: d.toISOString(), step: 'intro', i: 0, done: false, up: {} };
  save(); go({ name: 'test', id });
}

const STEPS = ['intro', 'A', 'B', 'C', 'D', 'E', 'note', 'end'];
function testView() {
  if (view.wp) return wordPlay(view.wp, () => go({ name: 'books', kid: view.kid }));
  const T = S.tests[view.id]; if (!T) return go({ name: 'home' });
  if (T.kind === 'quiz') return quizView(T);
  const kid = S.kids.find(k => k.id === T.kid), F = FORMS[T.form], W = WORDS[T.form];
  const set = (step, i = 0) => { stopAll(); T.step = step; T.i = i; save(); testView(); window.scrollTo(0, 0); };
  const prog = `<ul class="steps">${['A', 'B', 'C', 'D', 'E'].map(s => `<li class="${s === T.step ? 'on' : STEPS.indexOf(s) < STEPS.indexOf(T.step) ? 'done' : ''}">${s}</li>`).join('')}</ul>`;
  const saveRec = async (part, blob) => { await put(T.id + '|' + part, blob); T.up[part] = false; save(); upload(T.id, part); };
  const timed = (secs, intro) => `<div class="center"><p class="say">${intro}</p><div class="ring" id="ring">${secs}</div>
    <div class="row"><button class="btn" id="go">● Başla</button><button class="btn sec" id="again" hidden>🔊 Tekrar dinle</button><button class="btn sec" id="stop" hidden>Bitirdim</button></div><p id="msg" class="sm mute"></p></div>`;
  function runTimed(part, secs, next, say) {
    const goB = app.querySelector('#go'), stop = app.querySelector('#stop'), ring = app.querySelector('#ring'), msg = app.querySelector('#msg'), again = app.querySelector('#again');
    let busy = false;
    if (say && again) { again.hidden = false; again.onclick = () => speak(say); }
    goB.onclick = async () => {
      if (busy) return; busy = true; goB.hidden = true; if (again) again.hidden = true;
      if (say) { msg.textContent = 'Dinle…'; await speak(say); }
      msg.textContent = 'Kayıt yapılıyor… Konuş!'; ring.classList.add('on');
      // "Bitirdim" ilk 3 saniye kapalı: "Başla"ya iki kez dokunan çocuk kaydı yanlışlıkla bitirmesin.
      stop.hidden = false; stop.disabled = true; const en = setTimeout(() => stop.disabled = false, 3000);
      const t0 = Date.now();
      try {
        const blob = await record(secs, l => ring.textContent = l);
        clearTimeout(en); const ms = Date.now() - t0;
        beep(); ring.classList.remove('on');
        if (ms < 2000 || blob.size < 3000) {
          logIssue('kısa kayıt', { part, ms, size: blob.size, type: blob.type });
          busy = false; goB.hidden = false; stop.hidden = true; ring.textContent = secs; if (say && again) again.hidden = false;
          msg.innerHTML = '<span style="color:var(--red)">Kayıt olmadı. Lütfen tekrar "Başla"ya bas.</span>';
          return;
        }
        await saveRec(part, blob); next();
      } catch (e) {
        clearTimeout(en); logIssue('mikrofon hatası', { part, err: String(e && (e.name || e.message) || e) });
        busy = false; goB.hidden = false; stop.hidden = true; ring.classList.remove('on');
        msg.innerHTML = '<span style="color:var(--red)">Mikrofon açılamadı. Tarayıcıya mikrofon izni verin ve tekrar deneyin.</span>';
      }
    };
    stop.onclick = () => { if (!stop.disabled) stopRec(); };
  }
  if (T.step === 'intro') {
    app.innerHTML = prog + `<div class="card center"><h1>Merhaba ${esc(kid.name)}!</h1><p>Şimdi birlikte okuyacağız. Telefon sana kelimeler ve bir hikâye gösterecek, bazı soruları sesli soracak. Sen de yüksek sesle okuyup cevap vereceksin.</p>
    <p class="sm mute">Veli için: sessiz bir yer seçin, telefonu çocuğa verin. Yardım etmeyin, ipucu vermeyin. Her bölüm süre dolunca kendiliğinden biter. Sesi duymakta zorlanırsanız telefonun yan tuşuyla <b>medya sesini</b> sonuna kadar açın. (${F.n} formu)</p>
    <div class="row"><button class="btn sec" id="mic">Mikrofonu ve sesi dene</button><button class="btn" id="start">Başlayalım</button></div><p id="m" class="sm"></p></div>`;
    app.querySelector('#mic').onclick = async () => { const m = app.querySelector('#m'); try { await mic(); releaseMic(); m.textContent = 'Mikrofon hazır.'; await speak('Merhaba! Beni duyuyor musun?'); m.innerHTML = 'Mikrofon hazır. Sesi net duydunuz mu?' + (voice ? ' <button class="linkbtn" id="vsw">Sesi değiştir</button>' : '');
      const sw = m.querySelector('#vsw'); if (sw) sw.onclick = () => { try { localStorage.setItem(VOICE_KEY, useClips() ? 'device' : 'clip'); } catch (e) {} speak('Merhaba! Beni duyuyor musun?'); }; } catch (e) { m.textContent = 'Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verin.'; } };
    app.querySelector('#start').onclick = () => set('A');
  } else if (T.step === 'A' || T.step === 'B') {
    const list = T.step === 'A' ? W.real : W.non;
    app.innerHTML = prog + `<div class="card"><h2>${T.step === 'A' ? 'Kelimeleri oku' : 'Uydurma kelimeler'}</h2>
    ${timed(LIMIT[T.step], T.step === 'A' ? '"Başla"ya bas ve kelimeleri sırayla yüksek sesle oku.' : 'Bunlar gerçek kelime değil. "Başla"ya bas ve sadece oku.')}
    <div class="grid big" style="margin-top:12px;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(${Math.ceil(list.length / 2)},auto)">${list.map((w, i) => `<div class="tick" style="cursor:default">${i + 1}. ${esc(w)}</div>`).join('')}</div></div>`;
    runTimed(T.step, LIMIT[T.step], () => set(T.step === 'A' ? 'B' : 'C'), T.step === 'B' ? 'Bunlar gerçek kelime değil. Sadece oku.' : '');
  } else if (T.step === 'C') {
    const w = F.v[T.i];
    app.innerHTML = prog + `<div class="card"><h2>Kelime ${T.i + 1} / ${F.v.length}</h2><div class="huge">${esc(w)}</div>
    ${timed(LIMIT.C, '"Başla"ya bas. Bu kelime ne demek? Kendi sözlerinle anlat.')}</div>`;
    runTimed('C' + String(T.i + 1).padStart(2, '0'), LIMIT.C, () => T.i + 1 < F.v.length ? set('C', T.i + 1) : set('D'), `${w}. Bu ne demek?`);
  } else if (T.step === 'D') {
    app.innerHTML = prog + `<div class="card"><h2>Hikâyeyi oku</h2>
    ${timed(LIMIT.D, '"Başla"ya bas ve hikâyeyi yüksek sesle oku. Süre bitse de hikâyeyi sonuna kadar oku, çünkü sonra sorular gelecek.')}
    <div class="passage" style="margin-top:12px">${esc(F.p)}</div>
    <p id="after" hidden class="banner" style="margin-top:12px">Süre doldu. Hikâyeyi sonuna kadar oku, bitince aşağıdaki düğmeye bas.</p>
    <p class="row" style="margin-top:12px"><button class="btn" id="readDone" hidden>Okudum, sorulara geç</button></p></div>`;
    runTimed('D', LIMIT.D, () => { app.querySelector('#after').hidden = false; app.querySelector('#readDone').hidden = false; app.querySelector('#stop').hidden = true; app.querySelector('#msg').textContent = 'Kayıt kaydedildi.'; });
    app.querySelector('#readDone').onclick = () => set('E');
  } else if (T.step === 'E') {
    const q = F.q[T.i][0];
    app.innerHTML = prog + `<div class="card"><h2>Soru ${T.i + 1} / ${F.q.length}</h2><p class="say"><b>${esc(q)}</b></p>
    ${timed(LIMIT.E, '"Başla"ya bas, soruyu dinle ve cevabını söyle.')}</div>`;
    runTimed('E' + (T.i + 1), LIMIT.E, () => T.i + 1 < F.q.length ? set('E', T.i + 1) : set('note'), q);
  } else if (T.step === 'note') {
    app.innerHTML = prog + `<div class="card stack"><h2>Bitti! Aferin ${esc(kid.name)}!</h2><p class="sm">Veli için son birkaç soru (isteğe bağlı):</p>
    <div><label for="m">Günde kaç dakika okuyor?</label><select id="m"><option></option><option>0–10</option><option>10–20</option><option>20–30</option><option>30+</option></select></div>
    <div><label for="l">Okumayı ne kadar sever? (1–5)</label><select id="l"><option></option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></div>
    <div><label for="x">Sevdiği konular veya eklemek istediğiniz not</label><textarea id="x" rows="3"></textarea></div>
    <button class="btn" id="send">Testi bitir ve gönder</button><p id="r" class="sm"></p></div>`;
    app.querySelector('#send').onclick = async () => {
      const b = app.querySelector('#send'), r = app.querySelector('#r'); b.disabled = true; r.textContent = 'Kayıtlar gönderiliyor…';
      const v = id => app.querySelector(id).value.trim();
      T.note = [v('#m') && 'Günde ' + v('#m') + ' dk', v('#l') && 'Okumayı sevme ' + v('#l') + '/5', v('#x')].filter(Boolean).join(' · ');
      T.done = true; T.finished = new Date().toISOString(); save();
      await finish(T.id); set('end');
    };
  } else {
    app.innerHTML = `<div class="card center"><h1>Teşekkürler!</h1>
    <p>${T.sent ? 'Kayıtlar Bookoom ekibine ulaştı. Raporunuz hazır olunca uygulamanın ana sayfasında görünecek.' : 'Kayıtlar bu telefonda saklandı ve internete bağlanınca otomatik gönderilecek. Uygulamayı daha sonra tekrar açmanız yeterli.'}</p>
    <div class="row"><button class="btn" id="h">Ana sayfa</button></div></div>`;
    app.querySelector('#h').onclick = () => go({ name: 'home' });
  }
}

function quizView(T) {
  const kid = S.kids.find(k => k.id === T.kid), Q = QUIZ[T.book], title = bookTitle(T.book);
  const set = (step, i = 0) => { stopAll(); T.step = step; T.i = i; save(); quizView(T); window.scrollTo(0, 0); };
  if (T.step === 'qintro') {
    app.innerHTML = `<div class="card center"><h1>${esc(title)}</h1><p>Aferin ${esc(kid.name)}, kitabı bitirdin! Şimdi sana kitapla ilgili 5 soru soracağım. Soruyu dinle, "Başla"ya bas ve cevabını söyle.</p>
    <div class="row"><button class="btn" id="s">Başlayalım</button></div></div>`;
    app.querySelector('#s').onclick = () => set('q', 0);
  } else if (T.step === 'q') {
    const q = Q[T.i][0];
    app.innerHTML = `<div class="card"><h2>Soru ${T.i + 1} / ${Q.length}</h2><p class="say"><b>${esc(q)}</b></p>
    <div class="center"><div class="ring" id="ring">${LIMIT.E}</div><div class="row"><button class="btn" id="go">● Başla</button><button class="btn sec" id="again">🔊 Tekrar dinle</button><button class="btn sec" id="stop" hidden>Bitirdim</button></div><p id="msg" class="sm mute"></p></div></div>`;
    const goB = app.querySelector('#go'), stop = app.querySelector('#stop'), ring = app.querySelector('#ring'), msg = app.querySelector('#msg'), again = app.querySelector('#again');
    let busy = false;
    again.onclick = () => speak(q);
    goB.onclick = async () => {
      if (busy) return; busy = true; goB.hidden = true; again.hidden = true; msg.textContent = 'Dinle…'; await speak(q);
      msg.textContent = 'Kayıt yapılıyor… Konuş!'; ring.classList.add('on'); stop.hidden = false; stop.disabled = true;
      const en = setTimeout(() => stop.disabled = false, 3000), t0 = Date.now(), part = 'Q' + (T.i + 1);
      try {
        const blob = await record(LIMIT.E, l => ring.textContent = l); clearTimeout(en); beep(); ring.classList.remove('on');
        if (Date.now() - t0 < 2000 || blob.size < 3000) {
          logIssue('kısa kayıt', { part, ms: Date.now() - t0, size: blob.size, type: blob.type });
          busy = false; goB.hidden = false; stop.hidden = true; ring.textContent = LIMIT.E;
          msg.innerHTML = '<span style="color:var(--red)">Kayıt olmadı. Lütfen tekrar "Başla"ya bas.</span>'; return;
        }
        await put(T.id + '|' + part, blob); T.up[part] = false; save(); upload(T.id, part); T.i + 1 < Q.length ? set('q', T.i + 1) : set('qwp');
      } catch (e) {
        clearTimeout(en); logIssue('mikrofon hatası', { part, err: String(e && (e.name || e.message) || e) });
        busy = false; goB.hidden = false; stop.hidden = true; ring.classList.remove('on'); msg.innerHTML = '<span style="color:var(--red)">Mikrofon açılamadı. Tarayıcıya mikrofon izni verin.</span>';
      }
    };
    stop.onclick = () => { if (!stop.disabled) stopRec(); };
  } else if (T.step === 'qwp') {
    T.done = true; T.finished = new Date().toISOString(); save(); finish(T.id);
    app.innerHTML = `<div class="card center"><h1>Bitti!</h1><p>Cevapların Bookoom'a gönderiliyor. Şimdi bu kitaptaki kelimelerle küçük bir oyun oynamak ister misin?</p>
    <div class="row">${WP[T.book] ? '<button class="btn" id="w">Kelime oyunu</button>' : ''}<button class="btn sec" id="b">Kitaplarıma dön</button></div></div>`;
    const w = app.querySelector('#w'); if (w) w.onclick = () => wordPlay(T.book, () => go({ name: 'books', kid: kid.id }));
    app.querySelector('#b').onclick = () => go({ name: 'books', kid: kid.id });
  }
}

// ---------- pano (dashboard) ----------
const FIT = (b, bd) => !bd || b.s == null ? '' : b.s < bd[0] - 3 ? 'Rahat okur' : b.s > bd[1] + 2 ? 'Biraz zorlar' : 'Tam seviyesinde';
const DEPTH = { hafif: 'Kolay takip edilir', orta: 'Düşündürür', derin: 'Derin' };
const LVL_OF = s => s < 15 ? 'Tohum' : s < 30 ? 'Filiz' : s < 45 ? 'Yaprak' : s < 60 ? 'Dal' : s < 75 ? 'Ağaç' : s < 90 ? 'Orman' : 'Gökyüzü';
const UNDERSTOOD = e => e == null || e === '' ? '' : +e >= 10 ? 'Çok iyi anladı' : +e >= 7 ? 'İyi anladı' : 'Biraz zorlandı';
const trDate = x => { const d = new Date(x); return isNaN(d) ? String(x || '').slice(0, 10) : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); };
const TABS = [['gelisim', 'Gelişim'], ['kitaplar', 'Kitaplar'], ['notlar', 'Notlar'], ['sorular', 'Sorular']];

function dash() {
  const kid = S.kids.find(k => k.id === view.kid); if (!kid) return go({ name: 'home' });
  const tabId = view.tab || 'gelisim', st = kidStatus(kid);
  const body = { gelisim: progressHtml, kitaplar: booksHtml, notlar: notesHtml, sorular: questionsHtml }[tabId](kid, st);
  app.innerHTML = `<h1 style="margin-bottom:2px">${esc(kid.name)}</h1><p class="mute sm">${kid.grade}. sınıf${st.last && st.last['Seviye'] ? ` · Seviye: <b>${esc(st.last['Seviye'])}</b>` : ''}</p>
  <div class="tabs" role="tablist">${TABS.map(([id, n]) => `<button role="tab" aria-selected="${id === tabId}" data-tab="${id}">${n}${id === 'sorular' && (S.questions[kid.id] || []).some(q => q.a && !q.seen) ? ' •' : ''}</button>`).join('')}</div>
  <div id="tabbody">${body}</div>
  <p style="margin-top:16px"><button class="btn sec" id="h">Ana sayfa</button></p>`;
  app.querySelector('#h').onclick = () => go({ name: 'home' });
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go({ name: 'dash', kid: kid.id, tab: b.dataset.tab }));
  ({ gelisim: bindProgress, kitaplar: bindBooks, notlar: () => {}, sorular: bindQuestions }[tabId])(kid, st);
  if (tabId === 'sorular') { (S.questions[kid.id] || []).forEach(q => { if (q.a) q.seen = true; }); save(); }
  if (!view.fresh) { view.fresh = true; const before = JSON.stringify([S.reports[kid.id], S.questions[kid.id]]); fetchReports(kid).then(() => { if (view.name === 'dash' && view.kid === kid.id && JSON.stringify([S.reports[kid.id], S.questions[kid.id]]) !== before) render(); }); }
}

function progressHtml(kid, st) {
  const rows = (S.reports[kid.id] || []).filter(r => r['Durum'] === 'hazır');
  const checks = rows.filter(r => r['Tür'] !== 'kitap quizi'), quizzes = rows.filter(r => r['Tür'] === 'kitap quizi');
  let next = '';
  if (st.open) next = `<div class="status wait">Yarım kalan test: ${LV[st.open.form]} formu</div><button class="btn" data-t="${st.open.id}">Teste devam et</button>`;
  else if (st.pending) next = `<div class="status wait">Raporunuz hazırlanıyor. Bookoom ekibi kayıtları dinliyor.</div>`;
  else if (st.nextForm) next = `<div class="status">Sıradaki adım: <b>${LV[st.nextForm]} formu</b></div><button class="btn" data-new="${kid.id}" data-f="${st.nextForm}">${LV[st.nextForm]} formunu başlat</button>`;
  else if (!st.tests.length) next = `<button class="btn" data-new="${kid.id}">Okuma kontrolü başlat</button>`;
  else next = `<div class="status">Önerilen kitaplarla devam edin; her kitaptan sonra quizi yapın.</div>`;
  const n = x => x === '' || x == null ? null : +String(x).replace('%', '').replace(',', '.');
  const pts = checks.map(r => ({ code: r['Test kodu'], d: r['Zaman'], form: String(r['Form veya kitap'] || '').replace(/ formu$/, ''), E: n(r['E /12']), DDS: n(r['DDS']), ACC: n(r['Doğruluk %']), lvl: r['Seviye'] }));
  let chart = '';
  if (pts.length >= 2) {
    const W = 320, H = 150, x = i => 30 + i * (W - 50) / (pts.length - 1), y = v => 120 - v * 100;
    const line = (f, c) => { const p = pts.map((q, i) => f(q) == null ? null : [x(i), y(f(q))]).filter(Boolean); return p.length ? `<polyline fill="none" stroke="${c}" stroke-width="2.5" points="${p.map(a => a.join(',')).join(' ')}"/>${p.map(a => `<circle cx="${a[0]}" cy="${a[1]}" r="4" fill="${c}"/>`).join('')}` : ''; };
    chart = `<svg viewBox="0 0 ${W} ${H}" class="rp-map" style="max-width:420px" role="img" aria-label="Anlama ve okuma hızı gelişimi">
      <line x1="30" y1="20" x2="30" y2="120" stroke="var(--line)"/><line x1="30" y1="120" x2="${W - 10}" y2="120" stroke="var(--line)"/>
      ${line(q => q.E == null ? null : q.E / 12, 'var(--leaf)')}${line(q => q.DDS == null ? null : Math.min(1, q.DDS / 120), 'var(--sun)')}
      ${pts.map((q, i) => `<text x="${x(i)}" y="138" text-anchor="middle" font-size="10" fill="var(--mute)">${esc(q.form)}</text>`).join('')}</svg>
      <p class="sm mute"><span class="rp-dot" style="background:var(--leaf)"></span>anlama <span class="rp-dot" style="background:var(--sun);margin-left:10px"></span>okuma hızı</p>`;
  }
  const qAvg = quizzes.length ? quizzes.reduce((s, r) => s + (+r['E /12'] || 0), 0) / quizzes.length : null;
  return `<div class="card stack"><h3>Şu an</h3>${st.last ? `<div class="rp-lvl"><span class="mute sm">Kitap seviyesi</span><b>${esc(st.last['Seviye'] || 'belirleniyor')}</b></div>` : '<p class="sm">İlk okuma kontrolünden sonra seviye burada görünür.</p>'}
    ${next}${st.last ? `<div class="row"><button class="btn sec" data-r="${kid.id}">Son raporu gör</button></div>` : ''}</div>
  <div class="card"><h3>Okuma kontrolleri</h3>${pts.length ? chart + pts.slice().reverse().map(q => `<div class="tl"><b>${esc(trDate(q.d))} · ${esc(q.form)} formu</b><span class="sm">Anlama ${q.E ?? '–'}/12 · Doğruluk %${q.ACC ?? '–'}${q.DDS != null ? ` · Dakikada ${q.DDS} kelime` : ''}${q.lvl ? ` · Seviye: ${esc(q.lvl)}` : ''}</span><button class="linkbtn" data-rc="${esc(q.code)}" style="align-self:flex-start">Bu raporu gör</button></div>`).join('') : '<p class="sm mute">Henüz değerlendirilmiş okuma kontrolü yok.</p>'}</div>
  <div class="card"><h3>Okunan kitaplar</h3>${quizzes.length ? `<p class="sm"><b>${quizzes.length}</b> kitap okundu${qAvg != null ? ` · genel olarak <b>${UNDERSTOOD(qAvg).toLocaleLowerCase('tr')}</b>` : ''}.</p>` + quizzes.slice().reverse().map(r => `<div class="tl"><b>${esc(r['Form veya kitap'])}</b><span class="sm">${esc(trDate(r['Zaman']))} · ${UNDERSTOOD(r['E /12'])}</span></div>`).join('') : '<p class="sm mute">Bir kitabı bitirince Kitaplar bölümünden "Bu kitabı bitirdim"e basın.</p>'}</div>`;
}
function bindProgress(kid) {
  app.querySelectorAll('[data-new]').forEach(b => b.onclick = () => newTest(b.dataset.new, b.dataset.f));
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => go({ name: 'test', id: b.dataset.t }));
  app.querySelectorAll('[data-r]').forEach(b => b.onclick = () => go({ name: 'report', kid: b.dataset.r }));
  app.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => go({ name: 'report', kid: kid.id, code: b.dataset.rc }));
}

function booksHtml(kid, st) {
  const rec = recommended(st.last, kid).filter(b => ageOk(kid, b)), recIds = rec.map(b => b.id), bd = band(st.last);
  const quizzes = Object.values(S.tests).filter(t => t.kid === kid.id && t.kind === 'quiz'), rows = S.reports[kid.id] || [];
  const state = b => {
    const q = quizzes.filter(t => t.book === b.id).sort((x, y) => y.started.localeCompare(x.started))[0];
    const row = q ? rows.find(r => r['Test kodu'] === q.label) : rows.find(r => r['Tür'] === 'kitap quizi' && r['Form veya kitap'] === b.t && r['Durum'] === 'hazır');
    if (row && row['Durum'] === 'hazır') return `<div class="status"><b>Okudu</b> · ${UNDERSTOOD(row['E /12'])}${row["Sara'nın notu"] ? ' · ' + esc(row["Sara'nın notu"]) : ''}</div>`;
    if (!q) return '';
    if (!q.done) return `<div class="status wait">Yarım kalan quiz</div>`;
    return `<div class="status wait">Okudu · quiz değerlendiriliyor</div>`;
  };
  const card = b => {
    const q = quizzes.find(t => t.book === b.id && !t.done), fit = FIT(b, bd);
    return `<div class="card stack"><div><h2 style="margin:0;font-size:19px">${esc(b.t)}</h2>
    <div class="row" style="gap:6px;margin-top:6px">${recIds.includes(b.id) && st.last ? '<span class="pill">Önerilen</span>' : ''}${fit ? `<span class="pill ${fit === 'Biraz zorlar' ? 'p-hard' : fit === 'Rahat okur' ? 'p-easy' : ''}">${fit}</span>` : ''}${b.ul ? `<span class="pill p-soft">${DEPTH[b.ul] || esc(b.ul)}</span>` : ''}</div></div>${state(b)}
    ${b.id && QUIZ[b.id] ? `<div class="row">${q ? `<button class="btn" data-t="${q.id}">Quize devam et</button>` : `<button class="btn" data-q="${b.id}">Bu kitabı bitirdim</button>`}${WP[b.id] ? `<button class="btn sec" data-w="${b.id}">Kelime oyunu</button>` : ''}</div>` : ''}</div>`;
  };
  const others = BOOKS.filter(b => !recIds.includes(b.id) && ageOk(kid, b)).sort((a, b) => a.s - b.s), groups = {};
  others.forEach(b => (groups[LVL_OF(b.s)] = groups[LVL_OF(b.s)] || []).push(b));
  return `<p class="sm">Kitabı bitirince "Bu kitabı bitirdim"e basın: uygulama 5 soruyu sesli sorar ve cevapları Bookoom'a gönderir.</p>
  <details class="card sm"><summary><b>Etiketler ne anlama geliyor?</b></summary><ul class="rp-ul"><li><b>Tam seviyesinde:</b> çocuğunuzun seviyesine uygun.</li><li><b>Rahat okur:</b> seviyesinin altında; keyifle, hızlı okur.</li><li><b>Biraz zorlar:</b> seviyesinin üstünde; birlikte okumanız iyi olur.</li><li><b>Kolay takip edilir / Düşündürür / Derin:</b> hikâyeyi anlamanın ne kadar düşünme gerektirdiği.</li></ul></details>
  ${rec.length && st.last ? `<h3>Önerilen kitaplar</h3>${rec.map(card).join('')}` : `<p class="status wait">Rapor hazır olunca seviyeye uygun kitaplar burada en üstte görünecek.</p>`}
  <h3 style="margin-top:18px">Tüm kitaplar</h3>${Object.keys(groups).map(g => `<p class="mute sm" style="margin:10px 0 4px"><b>${g} seviyesi</b></p>${groups[g].map(card).join('')}`).join('')}
  <div class="card stack" id="req"><h3>Listede olmayan bir kitap mı?</h3><p class="sm">Okumak istediğiniz kitabı yazın; Bookoom inceleyip listeye ekler.</p>
  <div><label for="bt">Kitap adı</label><input type="text" id="bt" maxlength="200"></div><div><label for="ba">Yazar (biliyorsanız)</label><input type="text" id="ba" maxlength="200"></div>
  <div><label for="bn">Not (isteğe bağlı)</label><input type="text" id="bn" maxlength="500"></div><p id="bm" class="sm"></p><div><button class="btn sec" id="bs">Kitap isteği gönder</button></div></div>`;
}
function bindBooks(kid) {
  app.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    const id = uid(), d = new Date();
    S.tests[id] = { id, kid: kid.id, kind: 'quiz', book: b.dataset.q, label: `${d.toISOString().slice(0, 10)} quiz ${b.dataset.q} ${id.slice(-4)}`, started: d.toISOString(), step: 'qintro', i: 0, done: false, up: {} };
    save(); go({ name: 'test', id });
  });
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => go({ name: 'test', id: b.dataset.t }));
  app.querySelectorAll('[data-w]').forEach(b => b.onclick = () => go({ name: 'test', id: null, wp: b.dataset.w, kid: kid.id }));
  const bs = app.querySelector('#bs'), m = app.querySelector('#bm');
  bs.onclick = async () => {
    const title = app.querySelector('#bt').value.trim(); if (!title) { m.textContent = 'Lütfen kitabın adını yazın.'; return; }
    bs.disabled = true; m.textContent = 'Gönderiliyor…';
    try { await post({ kind: 'bookreq', kid: kid.id, name: kid.name, email: (S.contact || {}).email || '', title, author: app.querySelector('#ba').value.trim(), note: app.querySelector('#bn').value.trim() }); m.textContent = 'Teşekkürler! İsteğiniz Bookoom\'a ulaştı.'; ['#bt', '#ba', '#bn'].forEach(s => app.querySelector(s).value = ''); }
    catch (e) { m.textContent = 'Gönderilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.'; }
    bs.disabled = false;
  };
}

function notesHtml(kid) {
  const rows = (S.reports[kid.id] || []).filter(r => r['Durum'] === 'hazır' && String(r["Sara'nın notu"] || '').trim()).slice().reverse();
  return rows.length ? rows.map(r => `<div class="card"><p class="mute sm" style="margin:0 0 4px">${esc(trDate(r['Zaman']))} · ${r['Tür'] === 'kitap quizi' ? 'Kitap: ' + esc(r['Form veya kitap']) : 'Okuma kontrolü: ' + esc(r['Form veya kitap'])}</p><p style="margin:0">${esc(r["Sara'nın notu"])}</p></div>`).join('')
    : '<div class="card"><p class="sm mute">Bookoom\'un notları her rapordan ve kitap quizinden sonra burada birikir.</p></div>';
}

function questionsHtml(kid) {
  const qs = (S.questions[kid.id] || []).slice().reverse();
  return `<div class="card stack"><h3>Bookoom'a sorun</h3><p class="sm">Çocuğunuzun okuması, kitaplar veya raporla ilgili her şeyi sorabilirsiniz. <b>24 saat içinde</b> yanıtlıyoruz; cevap buraya ve e-postanıza gelir.</p>
  <div><label for="qt">Sorunuz</label><textarea id="qt" rows="4" maxlength="2000"></textarea></div><p id="qm" class="sm"></p><div><button class="btn" id="qs">Gönder</button></div></div>
  ${qs.map(q => `<div class="card"><p class="mute sm" style="margin:0 0 4px">${esc(trDate(q.at))}</p><p><b>${esc(q.q)}</b></p>${q.a ? `<div class="answer"><span class="mute sm">Bookoom'un cevabı</span><p style="margin:2px 0 0">${esc(q.a)}</p></div>` : '<div class="status wait">Cevap bekleniyor (24 saat içinde)</div>'}</div>`).join('')}`;
}
function bindQuestions(kid) {
  const b = app.querySelector('#qs'), m = app.querySelector('#qm');
  b.onclick = async () => {
    const text = app.querySelector('#qt').value.trim(); if (!text) { m.textContent = 'Lütfen sorunuzu yazın.'; return; }
    b.disabled = true; m.textContent = 'Gönderiliyor…';
    try {
      await post({ kind: 'question', kid: kid.id, name: kid.name, email: (S.contact || {}).email || '', phone: (S.contact || {}).phone || '', text });
      (S.questions[kid.id] = S.questions[kid.id] || []).push({ at: new Date().toISOString(), q: text, a: '' }); save(); go({ name: 'dash', kid: kid.id, tab: 'sorular' });
    } catch (e) { m.textContent = 'Gönderilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.'; b.disabled = false; }
  };
}

// ---------- e-posta ile giriş ----------
function loginView() {
  app.innerHTML = `<h1>E-posta ile giriş</h1><div class="card stack">
  <p>Bookoom'u başka bir telefonda kullandıysanız, aynı e-posta adresini yazın. Size bir giriş bağlantısı göndereceğiz; şifre yok.</p>
  <div><label for="le">E-posta</label><input type="text" id="le" inputmode="email" autocomplete="email" placeholder="ornek@gmail.com"></div>
  <p id="lm" class="sm"></p><div class="row"><button class="btn" id="ls">Bağlantı gönder</button><button class="btn sec" id="lc">Vazgeç</button></div></div>`;
  const b = app.querySelector('#ls'), m = app.querySelector('#lm');
  app.querySelector('#lc').onclick = () => go({ name: 'home' });
  b.onclick = async () => {
    const email = app.querySelector('#le').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { m.textContent = 'E-posta adresi doğru görünmüyor.'; return; }
    b.disabled = true; m.textContent = 'Gönderiliyor…';
    try { await post({ kind: 'login', email }); m.innerHTML = `<b>Bağlantı gönderildi.</b> ${esc(email)} adresine gelen e-postadaki bağlantıyı <b>bu telefonda</b> açın (30 dakika geçerli). E-posta gelmediyse önemsiz (spam) klasörüne bakın.`; }
    catch (e) { m.textContent = 'Gönderilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.'; b.disabled = false; }
  };
}
async function checkLoginLink() {
  const q = new URLSearchParams(location.search), token = q.get('giris') || q.get('ac'), kidId = q.get('k'), code = q.get('r'); if (!token) return;
  history.replaceState(null, '', location.pathname);
  app.innerHTML = '<p class="status wait">Açılıyor…</p>';
  try {
    const j = await post({ kind: 'verify', token });
    S.consent = S.consent || { at: new Date().toISOString(), via: 'giriş' };
    S.contact = { email: j.email || (S.contact || {}).email || '', phone: (S.contact || {}).phone || j.phone || '' };
    j.kids.forEach(k => { if (!S.kids.some(x => x.id === k.id)) S.kids.push(Object.assign(k, { reg: true })); });
    save(); lastSync = 0;
    const kid = kidId && S.kids.find(k => k.id === kidId);
    if (kid) { await fetchReports(kid); return go(q.get('p') ? { name: 'offer', kid: kid.id } : code ? { name: 'report', kid: kid.id, code } : { name: 'dash', kid: kid.id }); }
    go({ name: 'home' });
  } catch (e) {
    if (kidId && S.kids.some(k => k.id === kidId)) return go(q.get('p') ? { name: 'offer', kid: kidId } : code ? { name: 'report', kid: kidId, code } : { name: 'dash', kid: kidId });
    app.innerHTML = '<div class="card"><p>Bu bağlantının süresi dolmuş.</p><button class="btn" id="again">E-posta ile yeni giriş bağlantısı iste</button></div>'; app.querySelector('#again').onclick = () => go({ name: 'login' });
  }
}
async function registerKids() {
  if (!API || !S.contact) return;
  for (const k of S.kids) if (!k.reg) { try { await post({ kind: 'kid', kid: k.id, name: k.name, grade: k.grade, email: S.contact.email || '', phone: S.contact.phone || '' }); k.reg = true; save(); } catch (e) {} }
}

function report() {
  const kid = S.kids.find(k => k.id === view.kid); if (!kid) return go({ name: 'home' });
  const rows = (S.reports[kid.id] || []).filter(r => r['Durum'] === 'hazır' && r['Tür'] !== 'kitap quizi'), r = (view.code && rows.find(x => String(x['Test kodu']) === view.code)) || rows[rows.length - 1];
  if (!r) return go({ name: 'home' });
  if (!view.fresh) { view.fresh = true; const before = JSON.stringify([S.reports[kid.id], S.plan]); fetchReports(kid).then(() => { if (view.name === 'report' && view.kid === kid.id && JSON.stringify([S.reports[kid.id], S.plan]) !== before) render(); }); }
  let d = {}; try { d = JSON.parse(r['Ayrıntılar'] || '{}') || {}; } catch (e) { d = {}; }
  const num = x => { if (x === '' || x == null) return null; const v = parseFloat(String(x).replace('%', '').replace(',', '.')); return isNaN(v) ? null : v; };
  const A = num(r['A /20']), B = num(r['B /10']), Cc = num(r['C /20']), DDS = num(r['DDS']), ACC = num(r['Doğruluk %']), E = num(r['E /12']), INF = num(r['Çıkarım /6']);
  const grade = +kid.grade || 2, target = grade <= 1 ? 40 : grade == 2 ? 70 : grade == 3 ? 90 : grade == 4 ? 110 : 120;
  const col = (v, g, a) => v == null ? 'var(--line)' : v >= g ? 'var(--grn)' : v >= a ? 'var(--amb)' : 'var(--red)';
  const meters = [
    ['Kelime okuma', A, 20, A == null ? '–' : A + '/20', col(A, 16, 10)],
    ['Uydurma kelime', B, 10, B == null ? '–' : B + '/10', col(B, 8, 5)],
    ['Kelime bilgisi', Cc, 20, Cc == null ? '–' : Cc + '/20', col(Cc, 15, 10)],
    ['Doğru okuma', ACC, 100, ACC == null ? '–' : '%' + ACC, col(ACC, 97, 90)],
    ['Okuma hızı', DDS, target, DDS == null ? '–' : DDS + ' / ' + target, col(DDS == null ? null : DDS / target, 0.9, 0.7)],
    ['Anlama', E, 12, E == null ? '–' : E + '/12', col(E, 10, 7)]];
  const avg = a => { a = a.filter(x => x != null); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; };
  const dec = avg([A == null ? null : A / 20, B == null ? null : B / 10, ACC == null ? null : Math.max(0, Math.min(1, (ACC - 80) / 20))]);
  const lang = avg([Cc == null ? null : Cc / 20, E == null ? null : E / 12]);
  const nm = esc(kid.name);
  let verdict = d.v;
  if (!verdict && dec != null && lang != null) verdict = dec >= .6 && lang >= .6 ? `${kid.name} güçlü bir okur: hem doğru okuyor hem okuduğunu anlıyor.` : dec >= .6 ? `${kid.name} kelimeleri iyi çözüyor; kelime bilgisi ve anlamada desteğe ihtiyacı var.` : lang >= .6 ? `${kid.name} okuduğunu anlıyor; okuma akıcılığında desteğe ihtiyacı var.` : `${kid.name} hem okumada hem anlamada biraz desteğe ihtiyaç duyuyor.`;
  const form = String(r['Form veya kitap'] || ''), date = String(r['Zaman'] || '').slice(0, 10);
  const nf = r === rows[rows.length - 1] && r['Sonraki form'] && LV[r['Sonraki form']] ? r['Sonraki form'] : null;
  const books = recommended(r, r === rows[rows.length - 1] ? kid : null).filter(b => ageOk(kid, b));
  // tips: explicit, else by weakest areas
  let tips = Array.isArray(d.tips) ? d.tips : [];
  if (!tips.length) {
    if (DDS != null && DDS < target * .8 || ACC != null && ACC < 97) tips.push('<b>Sesli okuma, her gün 10 dakika:</b> aynı kısa sayfayı 2–3 kez okusun; her seferinde biraz daha akıcı olur.');
    if (A != null && A < 16 || B != null && B < 8) tips.push('<b>Uzun kelimeler:</b> kelimeyi parmakla hecelere bölün ve sonuna kadar okusun; tahmin etmek yerine sonuna bakmayı alışkanlık yapsın.');
    if (Cc != null && Cc < 15) tips.push('<b>Kelime sohbeti:</b> kitapta geçen 2–3 yeni kelimeyi konuşun; "Bunu başka nasıl söyleriz?" diye sorun. Kitaplarım\'daki kelime oyunu da yardımcı olur.');
    if (E != null && E < 10) tips.push('<b>Okuduktan sonra anlattırın:</b> her bölümden sonra "Kim, ne yaptı, neden?" diye sorun; kitabı kapatıp 3 ayrıntı söylesin.');
    if (!tips.length) tips.push('<b>Okumaya devam:</b> önerilen kitaplardan birini seçsin; bitirince Kitaplarım\'dan quizi yapsın.');
  }
  // map
  const mx = v => 30 + 260 * v, my = v => 270 - 260 * v;
  const map = dec == null || lang == null ? '' : `<svg viewBox="0 0 300 300" class="rp-map" role="img" aria-label="Okur profili haritası">
    <rect x="160" y="10" width="130" height="130" fill="var(--leaf2)"/>
    <line x1="160" y1="10" x2="160" y2="270" stroke="var(--line)" stroke-width="1.5"/><line x1="30" y1="140" x2="290" y2="140" stroke="var(--line)" stroke-width="1.5"/>
    <rect x="30" y="10" width="260" height="260" fill="none" stroke="var(--ink)" stroke-opacity=".35"/>
    ${[[95, 70, 'Anlıyor,', 'okumada destek'], [225, 70, 'Güçlü', 'okur'], [95, 200, 'İki alanda', 'destek'], [225, 200, 'Çözüyor,', 'anlamda destek']].map(([x, y, a, b]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="12" fill="var(--mute)"><tspan x="${x}">${a}</tspan><tspan x="${x}" dy="1.2em">${b}</tspan></text>`).join('')}
    <text x="160" y="292" text-anchor="middle" font-size="12" fill="var(--ink)">Kelime çözme →</text>
    <text transform="translate(16 140) rotate(-90)" text-anchor="middle" font-size="12" fill="var(--ink)">Dil ve anlama →</text>
    <circle cx="${mx(dec)}" cy="${my(lang)}" r="13" fill="var(--sun)" opacity=".35"/><circle cx="${mx(dec)}" cy="${my(lang)}" r="7" fill="var(--sun)" stroke="var(--ink)" stroke-width="1.5"/>
  </svg>`;
  const row2 = (cells, cls) => `<tr>${cells.map((c, i) => `<td${cls && cls[i] ? ` class="${cls[i]}"` : ''}>${esc(c)}</td>`).join('')}</tr>`;
  const tbl = (head, body) => `<table class="rp-t"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
  const det = [];
  if (Array.isArray(d.A)) det.push(`<h3>Kelime okuma: ${A ?? '–'}/20</h3>${tbl(['Formda', nm + ' okudu'], d.A.map(([w, x, ok]) => row2([w, x], ['', ok ? 'v' : 'x'])).join(''))}`);
  if (Array.isArray(d.B)) det.push(`<h3>Uydurma kelimeler: ${B ?? '–'}/10</h3>${tbl(['Formda', nm + ' okudu'], d.B.map(([w, x, ok]) => row2([w, x], ['', ok ? 'v' : 'x'])).join(''))}`);
  if (Array.isArray(d.C)) det.push(`<h3>Kelime bilgisi: ${Cc ?? '–'}/20</h3>${tbl(['Kelime', 'Açıklaması', 'Puan'], d.C.map(([w, x, p]) => row2([w, x, p], ['', '', 'n'])).join(''))}`);
  if (Array.isArray(d.D)) det.push(`<h3>Metin okuma: doğruluk %${ACC ?? '–'}${DDS != null ? ' · DDS ' + DDS : ''}</h3>${d.D.length ? tbl(['Metinde', nm + ' okudu', 'Hata'], d.D.map(x => row2(x, ['', 'x', ''])).join('')) : ''}${d.Dn ? `<p class="sm mute">${esc(d.Dn)}</p>` : ''}`);
  if (Array.isArray(d.E)) det.push(`<h3>Anlama: ${E ?? '–'}/12${INF != null ? ' · çıkarım ' + INF + '/6' : ''}</h3>${d.E.map(([q, a, k, p]) => `<div class="rp-q"><b>${esc(q)}</b><div><span class="mute">${nm}:</span> ${esc(a)}</div><div><span class="mute">Beklenen:</span> ${esc(k)}</div><div class="rp-p">${esc(p)}</div></div>`).join('')}${d.En ? `<p class="sm mute">${esc(d.En)}</p>` : ''}`);
  app.innerHTML = `<div class="rp-head"><div class="mute sm">Bookoom Okuma Kontrolü · Sonuç raporu</div><h1>Okur Profili: ${nm}</h1>
  <div class="mute sm">${esc([date, form, kid.grade ? kid.grade + '. sınıf' : ''].filter(Boolean).join(' · '))}</div></div>
  <div class="card">
    ${verdict ? `<div class="rp-verdict">${esc(verdict)}</div>` : ''}
    ${d.s ? `<p class="sm">${esc(d.s)}</p>` : ''}
    <div class="rp-lvl"><span class="mute sm">Başlangıç kitap seviyesi</span><b>${esc(r['Seviye'] || 'belirleniyor')}</b>${r['Anlama yükü'] ? `<span class="pill">Anlama yükü: ${esc(r['Anlama yükü'])}</span>` : ''}</div>
    ${map}
    ${meters.map(([n, v, max, lab, c]) => `<div class="rp-m"><span>${n}</span><div class="rp-bar"><i style="width:${v == null ? 0 : Math.max(4, Math.min(100, v / max * 100))}%;background:${c}"></i></div><span>${esc(lab)}</span></div>`).join('')}
    <p class="sm mute"><span class="rp-dot" style="background:var(--grn)"></span>iyi <span class="rp-dot" style="background:var(--amb);margin-left:10px"></span>takip et <span class="rp-dot" style="background:var(--red);margin-left:10px"></span>destek ver</p>
  </div>
  ${nf ? `<div class="card rp-next"><h3>Sıradaki adım: ${LV[nf]} formu</h3><p class="sm">${esc(d.n || `Seviyeyi kesinleştirmek için ${LV[nf]} formunu başka bir gün, çocuk dinlenmişken yapın.`)}</p><button class="btn" id="nf">${LV[nf]} formunu başlat</button></div>` : ''}
  ${r["Sara'nın notu"] ? `<div class="card"><h3>Bookoom'un notu</h3><p class="sm">${esc(r["Sara'nın notu"])}</p></div>` : ''}
  <div class="card"><h3>Ebeveyn için</h3><ul class="sm rp-ul">${tips.map(t => `<li>${t}</li>`).join('')}</ul></div>
  <div class="card"><h3>Önerilen kitaplar</h3>${books.length ? books.map(b => `<div class="book"><b>${esc(b.t)}</b>${b.s != null ? `<span class="pill">Bookoom ${b.s}${b.ul ? ' · ' + esc(b.ul) : ''}</span>` : ''}</div>`).join('') : '<p class="sm mute">Kitap önerileri yakında.</p>'}</div>
  ${det.length ? `<details class="card"><summary><b>Ayrıntılı puanlar</b></summary>${det.map(x => `<div class="rp-sec">${x}</div>`).join('')}</details>` : ''}
  <p class="sm mute">Puanlar ses kayıtları dinlenerek verildi. Eşikler geçicidir. Bu bir tarama sonucudur, tanı değildir.</p>
  <p class="row"><button class="btn sec" id="pdf">PDF indir / paylaş</button></p><p id="pdfm" class="sm"></p>
  <p class="row"><button class="btn" id="bk">Panoya dön</button><button class="btn sec" id="h">Ana sayfa</button></p>`;
  app.querySelector('#bk').onclick = () => go({ name: 'dash', kid: kid.id });
  const pb = app.querySelector('#pdf'), pm = app.querySelector('#pdfm');
  pb.onclick = async () => {
    pb.disabled = true; pm.textContent = 'PDF hazırlanıyor…';
    try {
      const j = await post({ kind: 'pdf', kid: kid.id, code: String(r['Test kodu']) });
      const bytes = Uint8Array.from(atob(j.b64), c => c.charCodeAt(0)), file = new File([bytes], j.name || 'Bookoom raporu.pdf', { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: j.name }); pm.textContent = ''; } catch (e) { pm.textContent = ''; } }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); pm.textContent = 'PDF indirildi.'; }
    } catch (e) { pm.textContent = 'PDF alınamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.'; logIssue('pdf hatası', { err: String(e && e.message || e) }); }
    pb.disabled = false;
  };
  app.querySelector('#h').onclick = () => go({ name: 'home' });
  const b = app.querySelector('#nf'); if (b) b.onclick = () => newTest(kid.id, nf);
}

function band(r) {
  const t = String((r && r['Seviye']) || ''), m = t.match(/(\d+)\D+(\d+)/);
  if (m) return [+m[1], +m[2]];
  const w = t.toLocaleLowerCase('tr').match(/tohum|filiz|yaprak|dal|ağaç|agac|orman|gökyüzü/);
  return w ? BAND[w[0]] : null;
}
// Güncel raporda öneriler her açılışta bugünkü kitaplıktan seçilir; eski raporlar o günkü listeyi gösterir.
const readBooks = kid => BOOKS.filter(b => Object.values(S.tests).some(t => t.kid === kid.id && t.kind === 'quiz' && t.done && t.book === b.id) || (S.reports[kid.id] || []).some(r => r['Tür'] === 'kitap quizi' && r['Form veya kitap'] === b.t));
function targetScore(r) {
  const t = String(r['Seviye'] || ''), m = t.match(/≈\s*(\d{1,3})/); if (m) return +m[1];
  const s = shScore(t); if (s != null) return s;
  const bd = band(r); return bd ? Math.round((bd[0] + bd[1]) / 2) : null;
}
function recommended(r, kid) {
  if (!r) return [];
  if (kid) {
    const t = targetScore(r); if (t == null) return [];
    const words = b => +(CAT(b.id) || {}).w || 0, read = readBooks(kid), wpm = shNum(r['DDS']) || 60;
    // 1-4. sınıf: en çok 3 rahat oturuşluk (45 dk) kitap, ya da bitirdiği en uzun kitap kadar
    const cap = +kid.grade >= 5 ? Infinity : Math.max(wpm * 45, ...read.map(words));
    return BOOKS.filter(b => ageOk(kid, b) && !read.includes(b) && b.s <= t + 3 && words(b) <= cap)
      .sort((a, b) => Math.abs(a.s - t) - Math.abs(b.s - t) || words(a) - words(b)).slice(0, 6);
  }
  const named = String(r['Kitaplar'] || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
  return named.map(t => BOOKS.find(b => b.id.toLowerCase() === t.toLowerCase() || b.t.toLocaleLowerCase('tr') === t.toLocaleLowerCase('tr')) || { id: null, t });
}


function wordPlay(bookId, onDone) {
  const cards = WP[bookId] || []; let i = 0;
  const show = () => {
    if (i >= cards.length) return onDone();
    const [k, w, ans, sent] = cards[i];
    const html = esc(sent).replace(/\[(.+?)\]/, '<b style="color:var(--leaf)">$1</b>');
    const q = k === 'z' ? `"${w}" kelimesinin zıttı ne?` : `"${w}" yerine aynı anlamda hangi kelimeyi söyleriz?`;
    app.innerHTML = `<div class="card center"><p class="mute sm">Kelime oyunu · ${i + 1}/${cards.length} · ${k === 'z' ? 'Zıt anlamlı' : 'Eş anlamlı'}</p>
    <p class="say">${html}</p><p class="say"><b>${esc(q)}</b></p>
    <div class="row"><button class="btn" id="rv">Cevabı göster</button></div><div id="ans" hidden><div class="huge">${esc(ans)}</div><p class="sm">${k === 'z' ? 'Cümleyi bu kelimeyle oku. Anlam nasıl değişti?' : 'Cümleyi bu kelimeyle oku. Anlam aynı kaldı mı?'}</p>
    <div class="row"><button class="btn" id="nx">${i + 1 < cards.length ? 'Sonraki' : 'Bitir'}</button></div></div></div>`;
    app.querySelector('#rv').onclick = () => { app.querySelector('#ans').hidden = false; app.querySelector('#rv').hidden = true; };
    app.querySelector('#nx').onclick = () => { i++; show(); window.scrollTo(0, 0); };
    speak(q);
  };
  show();
}

/*SHELF-START*/
// ---------- Bookoom rafları görünümü (Çocuklarım, Kitaplığım, Okuma panom) ----------
// Bu blok app.js'in içine, başlatma satırından hemen önce eklenir (build: reading/shelf.js -> app.js).
const BAND = { tohum: [0, 14], filiz: [15, 29], yaprak: [30, 44], dal: [45, 59], 'ağaç': [60, 74], agac: [60, 74], orman: [75, 89], 'gökyüzü': [90, 100] }; // band() için seviye aralıkları
const SH_LV = [['Tohum', 0, 14, '#8fae8b'], ['Filiz', 15, 29, '#79b47f'], ['Yaprak', 30, 44, '#4fa865'], ['Dal', 45, 59, '#2e8b57'], ['Ağaç', 60, 74, '#1f6e44'], ['Orman', 75, 89, '#145232'], ['Gökyüzü', 90, 100, '#3a7bbf']];
const SH_DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], SH_GOAL = 105;
const CAT = id => (typeof CATALOG !== 'undefined' && CATALOG.find(b => b.id === id)) || null;
// Konusu küçük çocuğa uygun olmayan kitap (min yaş) puan uysa da önerilmez, rafa konmaz. Sınıf 1 = en az 6 yaş.
const ageOk = (kid, b) => { const m = b && (b.min || (CAT(b.id) || {}).min); return !m || (+(kid || {}).grade || 1) + 5 >= m; };
const shBook = b => { const c = b && b.id ? CAT(b.id) : null; return Object.assign({ c: '#6b4a2a', pg: 24 }, c || {}, b || {}); };
const shLevelName = t => { const m = String(t || '').match(/tohum|filiz|yaprak|dal|ağaç|agac|orman|gökyüzü/i); if (!m) return ''; const w = m[0].toLocaleLowerCase('tr'); return SH_LV.find(l => l[0].toLocaleLowerCase('tr') === (w === 'agac' ? 'ağaç' : w))?.[0] || ''; };
const shScore = t => { const m = String(t || '').match(/(?:tohum|filiz|yaprak|dal|ağaç|agac|orman|gökyüzü)\s*(\d{1,3})(?!\s*[–-]\s*\d)/i); return m ? +m[1] : null; };
const shNum = x => x === '' || x == null ? null : (v => isNaN(v) ? null : v)(parseFloat(String(x).replace('%', '').replace(',', '.')));
const shDkey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shMy = kid => { S.shelf = S.shelf || {}; const m = S.shelf[kid.id] = S.shelf[kid.id] || {}; m.want = m.want || []; m.log = m.log || {}; return m; };
const gen = n => { const v = [...String(n)].reverse().find(c => 'aeıioöuü'.includes(c.toLocaleLowerCase('tr'))) || 'a'; const back = 'aıou'.includes(v), round = 'oöuü'.includes(v); return n + "'" + 'n' + (round ? (back ? 'un' : 'ün') : (back ? 'ın' : 'in')); };
const firstName = n => String(n || '').trim().split(/\s+/)[0] || n;

function shInfo(kid) {
  const st = kidStatus(kid), rows = S.reports[kid.id] || [];
  const checks = rows.filter(r => r['Durum'] === 'hazır' && r['Tür'] !== 'kitap quizi');
  const last = st.last, lvlTxt = last ? String(last['Seviye'] || '') : '';
  const lv = shLevelName(lvlTxt), sc = shScore(lvlTxt), wpm = last ? shNum(last['DDS']) : null;
  const quizzes = Object.values(S.tests).filter(t => t.kid === kid.id && t.kind === 'quiz');
  const readIds = BOOKS.filter(b => quizzes.some(q => q.book === b.id && q.done) || rows.some(r => r['Tür'] === 'kitap quizi' && r['Form veya kitap'] === b.t)).map(b => b.id);
  return { st, rows, checks, last, lvlTxt, lv, sc, wpm, quizzes, readIds };
}
function shStatusLine(kid, I) {
  const st = I.st;
  if (st.open) return `Yarım kalan test: ${LV[st.open.form]} formu`;
  if (st.pending) return 'Rapor hazırlanıyor';
  if (st.nextForm) return `Sıradaki: ${LV[st.nextForm]} formu`;
  if (!st.tests.length && !I.last) return 'Okuma kontrolü bekliyor';
  return '';
}

// ----- Çocuklarım -----
const _oldHome = home;
home = function () {
  if (view.manage) return _oldHome();
  document.body.dataset.view = '';
  const cards = S.kids.map(k => {
    const I = shInfo(k), s = shStatusLine(k, I);
    return `<button class="card kidcard" data-kid="${esc(k.id)}"><span class="kav">${esc(String(k.name || '?').trim()[0] || '?')}</span><b>${esc(k.name)}</b>
    <span class="sm">${k.grade}. sınıf${I.lvlTxt ? ' · ' + esc(I.lv && I.sc != null ? I.lv + ' ' + I.sc : I.lvlTxt) : ''}</span>
    ${I.last ? `<span class="sm">Son test ${esc(trDate(I.last['Zaman']))}</span>` : ''}${s ? `<span class="kst">${esc(s)}</span>` : ''}</button>`;
  }).join('');
  app.innerHTML = `<div class="pagehead"><h1>Çocuklarım</h1><p>Bir çocuk seçin; kişisel kitaplığı ve okuma panosu açılır.</p></div>
  ${API ? '' : '<p class="banner">Test modu: sunucu bağlantısı henüz kurulmadı, kayıtlar bu telefonda bekliyor.</p>'}
  <div class="kidcards">${cards}<button class="card kidcard add" id="add"><span class="kav">+</span><b>Çocuk ekle</b><span class="sm">Okuma seviyesi testiyle başlayın</span></button></div>
  <div class="kmanage"><button class="btn sec" id="ct">İletişim bilgilerim</button><button class="btn sec" id="mg">Çocukları düzenle / sil</button></div>`;
  app.querySelectorAll('[data-kid]').forEach(b => b.onclick = () => go({ name: 'dash', kid: b.dataset.kid }));
  app.querySelector('#add').onclick = () => go({ name: 'kid' });
  app.querySelector('#ct').onclick = () => go({ name: 'contact' });
  app.querySelector('#mg').onclick = () => go({ name: 'home', manage: true });
  if (API && Date.now() - lastSync > 20000) { lastSync = Date.now(); const before = JSON.stringify(S.reports); Promise.all([registerKids(), retryPending(), ...S.kids.map(fetchReports)]).then(() => { if (view.name === 'home' && JSON.stringify(S.reports) !== before) render(); }); }
};

// ----- raf parçaları -----
const shDims = b => { const p = +b.pg || 25; return { h: Math.round(205 + Math.min(85, p * 1.6)), w: Math.round(28 + Math.min(30, p * 0.55)) }; };
const shCover = b => b.cov ? `<img src="../covers/${esc(b.id)}.jpg" alt="" loading="lazy">` : `<span class="nocov">${esc(b.t)}</span>`;
// Raf düzeni: çoğu kitap dik durur; bazıları yanındakine yaslanır, bazıları küçük bir yığında yatar.
const SARR=['uuluu3uuruuluu3uuru','uu3uuluuruuu3uuluuu','uruu3uuluuu3uuruulu'];
function sarrange(list,seed,dims,draw){
 const P=SARR[seed%3],n=list.length,out=[];let i=0,k=0,prev=null;
 while(i<n){const c=P[k++%P.length],b=list[i],d=dims(b),a=3.5+(i*7+seed)%3;
  if(c==='3'&&n-i>=5){const pile=[];let t=0;while(pile.length<4&&i<n-1&&t+Math.max(30,dims(list[i]).w)<=150){t+=Math.max(30,dims(list[i]).w);pile.push(list[i++])}
   pile.sort((x,y)=>dims(y).h-dims(x).h);let above=t;
   out.push(`<span class="spile">${pile.map((x,j)=>{const w=Math.max(30,dims(x).w);above-=w;return draw(x,'flat',`--w:${w}px;--b:${above}px;--dx:${[0,7,-6,4][j]}px`)}).join('')}</span>`);prev=null;continue}
  const sh=o=>Math.round(Math.min(d.h,o.h)*Math.sin(a*Math.PI/180))+'px';
  if(c==='l'&&prev){out.push(draw(b,'lean',`--a:-${a}deg;--o:left;--ml:${sh(prev)}`));prev=null}
  else if(c==='r'&&i<n-1){out.push(draw(b,'lean',`--a:${a}deg;--o:right;--mr:${sh(dims(list[i+1]))}`));prev=null}
  else{out.push(draw(b,'',''));prev=d}
  i++}
 return out.join('')}
function shSbk(b, mark, cls, sty) {
  const { h, w } = shDims(b);
  return `<button class="sbk${cls ? ' ' + cls : ''}" data-sid="${esc(b.id || '')}" style="--c:${esc(b.c)};--h:${h}px;--w:${w}px;${sty || ''}" aria-label="${esc(b.t)}${b.a ? ', ' + esc(b.a) : ''}"><span class="ssp"><span>${esc(b.t)}</span>${mark ? `<b>${mark}</b>` : ''}</span><span class="scv">${shCover(b)}<span class="sstrip">Bu kitabı aç</span></span></button>`;
}
function shFill(i) { const cs = ['#6b3b2a', '#2c4b5a', '#5a5230', '#3a4f38', '#4a3552']; return `<span class="sbk sfill" aria-hidden="true" style="--c:${cs[i % 5]};--h:${215 + (i * 37) % 70}px;--w:${28 + (i * 13) % 20}px"><span class="ssp"><span></span></span></span>`; }
function shShelf(title, list, o = {}) {
  const pad = Math.max(0, 14 - list.length), pl = Math.floor(pad / 2), pr = pad - pl, def = list[0] ? list[0].id || '' : '';
  return `<section class="kshelf"><span class="kplate">${esc(title)}</span><div class="srx"><div class="srow" data-def="${esc(def)}">${Array.from({ length: pl }, (_, i) => shFill(i + title.length)).join('')}${sarrange(list, title.length, shDims, (b, cls, sty) => shSbk(b, o.mark && o.mark(b), cls, sty))}${Array.from({ length: pr }, (_, i) => shFill(i + 5 + title.length)).join('')}</div></div><div class="splank"></div>${list.length ? '' : `<p class="kempty">${esc(o.empty || 'Bu raf yakında dolacak.')}</p>`}</section>`;
}
function shOpenRow(row, id) { if (row) row.querySelectorAll('.sbk[data-sid]').forEach(b => b.classList.toggle('on', b.dataset.sid === id)); }

// ----- çocuk sayfası -----
const _oldDash = dash;
dash = function () {
  const kid = S.kids.find(k => k.id === view.kid); if (!kid) return go({ name: 'home' });
  const I = shInfo(kid);
  const tab = view.tab || (I.last ? 'kitaplar' : 'gelisim');
  document.body.dataset.view = 'kid';
  const nm = firstName(kid.name);
  const head = tab === 'kitaplar' ? [`${esc(gen(nm))} <em>kitaplığı</em>`, I.lv ? `Okuma seviyesi ${esc(I.sc != null ? I.lv + ' ' + I.sc : I.lv)}${I.wpm ? ` · okuma süreleri ${esc(gen(nm))} hızına (${I.wpm} kelime/dk) göre hesaplanır.` : ''}` : 'İlk okuma kontrolünden sonra seviyesine göre raflar burada açılır.']
    : tab === 'gelisim' ? [`${esc(gen(nm))} <em>okuma panosu</em>`, 'Seviye, haftalık okuma ve Bookoom notları bir arada.']
    : tab === 'notlar' ? [`Bookoom <em>notları</em>`, 'Her rapordan ve kitap quizinden sonra Bookoom\'un notları.'] : [`Sorular`, 'Bookoom ekibine sorun; cevap burada görünür.'];
  const unread = (S.questions[kid.id] || []).some(q => q.a && !q.seen);
  const tabs = [['kitaplar', 'Kitaplığım'], ['gelisim', 'Okuma panom'], ['notlar', 'Notlar'], ['sorular', 'Sorular' + (unread ? ' •' : '')]];
  let body = '';
  const locked = I.last && !planOn() && (tab === 'kitaplar' || tab === 'gelisim');
  if (locked) body = `${planCard(kid, I)}<div class="card kintro">${shNextHtml(kid, I)}<p class="row" style="justify-content:center"><button class="btn sec" data-r="${kid.id}">Son raporu gör</button></p></div>`;
  else if (tab === 'kitaplar') body = shShelvesHtml(kid, I);
  else if (tab === 'gelisim') body = shBoardHtml(kid, I);
  else if (tab === 'notlar') body = `<div style="margin-top:22px">${notesHtml(kid)}</div>`;
  else body = `<div style="margin-top:22px">${questionsHtml(kid)}</div>`;
  app.innerHTML = `<div class="pagehead"><h1>${head[0]}</h1><p>${head[1]}</p></div>
  <div class="ktabs" role="tablist">${tabs.map(([id, n]) => `<button role="tab" aria-selected="${id === tab}" data-ktab="${id}">${n}</button>`).join('')}</div>
  ${S.plan && S.plan.offer && !S.plan.join ? `<div class="card kintro"><h3>Bookoom ile devam etmek ister misiniz?</h3><p class="row" style="justify-content:center"><button class="btn" id="of">Cevap ver</button></p></div>` : ''}<div id="tabbody">${body}</div><div class="kdlg" id="kdlg" role="dialog" aria-modal="true" aria-label="Kitap ayrıntısı"></div>
  <p style="margin-top:24px"><button class="btn sec back" id="h">← Çocuklarım</button></p>`;
  app.querySelector('#h').onclick = () => go({ name: 'home' });
  app.querySelectorAll('[data-ktab]').forEach(b => b.onclick = () => go({ name: 'dash', kid: kid.id, tab: b.dataset.ktab, fresh: true }));
  const of = app.querySelector('#of'); if (of) of.onclick = () => go({ name: 'offer', kid: kid.id });
  if (locked) { shBindBoard(kid, I); bindPlan(kid); }
  else if (tab === 'kitaplar') shBindShelves(kid, I);
  else if (tab === 'gelisim') shBindBoard(kid, I);
  if (tab === 'sorular') { bindQuestions(kid); (S.questions[kid.id] || []).forEach(q => { if (q.a) q.seen = true; }); save(); }
  if (!view.fresh) { view.fresh = true; const before = JSON.stringify([S.reports[kid.id], S.questions[kid.id], S.plan]); fetchReports(kid).then(() => { if (view.name === 'dash' && view.kid === kid.id && JSON.stringify([S.reports[kid.id], S.questions[kid.id], S.plan]) !== before) render(); }); }
};

function shShelvesHtml(kid, I) {
  const m = shMy(kid), every = BOOKS.map(shBook), all = every.filter(b => ageOk(kid, b));
  const mark = b => I.readIds.includes(b.id) ? '✓' : m.want.includes(b.id) ? '★' : '';
  let h = '';
  if (!I.last) {
    h += `<div class="card kintro"><h3 style="font:700 24px 'Cormorant Garamond',serif">Önce seviyesini bulalım</h3><p>${esc(firstName(kid.name))} için okuma kontrolü yapılınca Bookoom önerisi ve seviye rafları burada açılır. Bu arada tüm kitaplara göz atabilirsiniz.</p>${shNextHtml(kid, I)}</div>`;
    h += shShelf('Tüm Bookoom kitapları', all.slice().sort((a, b) => a.s - b.s), { mark });
  } else {
    const rec = recommended(I.last, kid).filter(b => ageOk(kid, b)).map(shBook);
    h += shShelf('Bookoom önerisi', rec, { mark, empty: 'Bookoom önerileri raporla birlikte gelir.' });
    h += shShelf('Okumak istediklerim', m.want.map(id => all.find(b => b.id === id)).filter(Boolean), { mark, empty: 'Henüz yok. Bir kitabı açıp "Okumak istiyorum"a dokun.' });
    h += shShelf('Okuduklarım', I.readIds.map(id => every.find(b => b.id === id)).filter(Boolean), { mark, empty: 'Bitirdiğin kitaplar burada birikecek. Kitabı bitirince açıp "Bu kitabı bitirdim"e dokun.' });
    const i = SH_LV.findIndex(l => l[0] === I.lv);
    if (i >= 0) for (const [j, t] of [[i, 'Benim seviyem: '], [i - 1, 'Biraz daha kolay: '], [i + 1, 'Meydan okuma: ']]) {
      if (!SH_LV[j]) continue; const [n, lo, hi] = SH_LV[j];
      h += shShelf(t + n, all.filter(b => b.s >= lo && b.s <= hi).sort((a, b) => a.s - b.s), { mark, empty: `Henüz ${n} seviyesinde kitabımız yok. Yeni kitaplar eklendikçe bu raf dolacak.` });
    } else h += shShelf('Tüm Bookoom kitapları', all.slice().sort((a, b) => a.s - b.s), { mark });
  }
  h += `<div class="card stack" id="req" style="max-width:720px;margin:34px auto 0"><h3>Listede olmayan bir kitap mı?</h3><p class="sm">Okumak istediğiniz kitabı yazın; Bookoom inceleyip listeye ekler.</p>
  <div><label for="bt">Kitap adı</label><input type="text" id="bt" maxlength="200"></div><div><label for="ba">Yazar (biliyorsanız)</label><input type="text" id="ba" maxlength="200"></div>
  <div><label for="bn">Not (isteğe bağlı)</label><input type="text" id="bn" maxlength="500"></div><p id="bm" class="sm"></p><div><button class="btn sec" id="bs">Kitap isteği gönder</button></div></div>`;
  return h;
}
function shBindShelves(kid, I) {
  bindBooks(kid);
  const rows = [...app.querySelectorAll('.srow[data-def]')];
  rows.forEach(r => shOpenRow(r, r.dataset.def));
  requestAnimationFrame(() => setTimeout(() => rows.forEach(r => { const sc = r.closest('.srx'), el = r.querySelector('.sbk.on'); if (sc && el && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = el.offsetLeft - (sc.clientWidth - el.offsetWidth) / 2; }), 600));
  let touch = false;
  const tb = app.querySelector('#tabbody');
  tb.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; }, true);
  tb.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const b = e.target.closest('.sbk[data-sid]'); if (b && !b.classList.contains('on')) shOpenRow(b.closest('.srow'), b.dataset.sid); });
  tb.addEventListener('pointerout', e => { if (e.pointerType === 'touch') return; const r = e.target.closest('.srow[data-def]'); if (r && !r.contains(e.relatedTarget)) shOpenRow(r, r.dataset.def); });
  tb.addEventListener('focusin', e => { const b = e.target.closest('.sbk[data-sid]'); if (b) shOpenRow(b.closest('.srow'), b.dataset.sid); });
  tb.addEventListener('click', e => {
    const b = e.target.closest('.sbk[data-sid]'); if (!b) return;
    if (touch && !b.classList.contains('on')) { shOpenRow(b.closest('.srow'), b.dataset.sid); touch = false; return; }
    touch = false; if (b.dataset.sid) shOpenBook(kid, I, b.dataset.sid);
  });
}
function shTime(b, wpm) {
  if (!b.w) return '';
  if (!wpm) return 'Okuma süresi ilk okuma kontrolünden sonra hesaplanır.';
  const m = b.w / wpm, lo = Math.max(1, Math.round(m * 0.75)), hi = Math.max(lo + 1, Math.round(m * 1.25));
  return `${lo}–${hi} dakika`;
}
function shOpenBook(kid, I, id) {
  const b = shBook(BOOKS.find(x => x.id === id) || { id }), m = shMy(kid), d = app.querySelector('#kdlg');
  const q = I.quizzes.filter(t => t.book === b.id).sort((x, y) => y.started.localeCompare(x.started))[0];
  const row = q ? I.rows.find(r => r['Test kodu'] === q.label) : I.rows.find(r => r['Tür'] === 'kitap quizi' && r['Form veya kitap'] === b.t && r['Durum'] === 'hazır');
  let state = '';
  if (row && row['Durum'] === 'hazır') state = `<div class="status"><b>Okudu</b> · ${UNDERSTOOD(row['E /12'])}${row["Sara'nın notu"] ? ' · ' + esc(row["Sara'nın notu"]) : ''}</div>`;
  else if (q && !q.done) state = '<div class="status wait">Yarım kalan quiz</div>';
  else if (q) state = '<div class="status wait">Okudu · quiz değerlendiriliyor</div>';
  const lv = LVL_OF(b.s), fit = FIT(b, band(I.last)), t = shTime(b, I.wpm);
  const open = q && !q.done;
  d.innerHTML = `<div class="kopen"><button class="kx" id="kx" aria-label="Kapat">×</button><div><div class="kc" style="--c:${esc(b.c)}">${shCover(b)}</div></div>
  <div><h2>${esc(b.t)}</h2><p class="mute sm" style="margin:0">${esc([b.a, b.p].filter(Boolean).join(' · '))}</p>
  <div class="kfacts"><div>Seviye<b>${esc(lv)} ${b.s ?? ''}</b></div><div>Okuma süresi<b style="font-size:14px">${esc(t || '–')}</b></div><div>Sayfa<b>${b.pg || '–'}</b></div></div>
  <div class="row" style="gap:6px">${fit ? `<span class="pill">${fit}</span>` : ''}${b.ul ? `<span class="pill">${DEPTH[b.ul] || esc(b.ul)}</span>` : ''}</div>
  ${b.an ? `<p class="anl"><b>Anlama notu:</b> ${esc(b.an)}</p>` : ''}
  ${state ? `<div style="margin-top:10px">${state}</div>` : ''}
  ${b.d ? `<h4>Kısa tanıtım</h4><p>${esc(b.d)}</p>` : ''}${b.l ? `<h4>Çocuk ne öğrenir?</h4><p>${esc(b.l)}</p>` : ''}${b.why ? `<h4>Neden öneriyoruz?</h4><p>${esc(b.why).replace(/ ?Veliye not:/, '</p><p class="vn"><b>Veliye not:</b>')}</p>` : ''}
  <div class="row" style="margin-top:12px">${QUIZ[b.id] ? (open ? `<button class="btn" data-t="${q.id}">Quize devam et</button>` : `<button class="btn" data-q="${b.id}">Bu kitabı bitirdim</button>`) : ''}
  ${WP[b.id] ? `<button class="btn sec" data-w="${b.id}">Kelime oyunu</button>` : ''}
  <button class="btn sec" id="kw">${m.want.includes(b.id) ? '★ İstek listemde' : '+ Okumak istiyorum'}</button></div></div></div>`;
  d.classList.add('on');
  const close = () => { d.classList.remove('on'); d.innerHTML = ''; };
  d.querySelector('#kx').onclick = close;
  d.onclick = e => { if (e.target === d) close(); };
  d.querySelector('#kw').onclick = () => { const i = m.want.indexOf(b.id); if (i >= 0) m.want.splice(i, 1); else m.want.push(b.id); save(); go({ name: 'dash', kid: kid.id, tab: 'kitaplar', fresh: true }); shOpenBook(kid, shInfo(kid), b.id); };
  d.querySelectorAll('[data-q]').forEach(x => x.onclick = () => { const id2 = uid(), dt = new Date(); S.tests[id2] = { id: id2, kid: kid.id, kind: 'quiz', book: x.dataset.q, label: `${dt.toISOString().slice(0, 10)} quiz ${x.dataset.q} ${id2.slice(-4)}`, started: dt.toISOString(), step: 'qintro', i: 0, done: false, up: {} }; save(); go({ name: 'test', id: id2 }); });
  d.querySelectorAll('[data-t]').forEach(x => x.onclick = () => go({ name: 'test', id: x.dataset.t }));
  d.querySelectorAll('[data-w]').forEach(x => x.onclick = () => go({ name: 'test', id: null, wp: x.dataset.w, kid: kid.id }));
  d.querySelector('#kx').focus();
}
addEventListener('keydown', e => { if (e.key === 'Escape') { const d = document.getElementById('kdlg'); if (d && d.classList.contains('on')) { d.classList.remove('on'); d.innerHTML = ''; } } });

function shNextHtml(kid, I) {
  const st = I.st;
  if (st.open) return `<div class="status wait">Yarım kalan test: ${LV[st.open.form]} formu</div><p class="row" style="margin-top:10px"><button class="btn" data-t="${st.open.id}">Teste devam et</button></p>`;
  if (st.pending) return `<div class="status wait">${st.pending.sent ? 'Raporunuz hazırlanıyor. Bookoom ekibi kayıtları dinliyor.' : 'Kayıtlar henüz gönderilemedi. İnternete bağlanınca otomatik gönderilecek.'}</div>`;
  if (st.nextForm) return `<div class="status">Sıradaki adım: <b>${LV[st.nextForm]} formu</b></div><p class="row" style="margin-top:10px"><button class="btn" data-new="${kid.id}" data-f="${st.nextForm}">${LV[st.nextForm]} formunu başlat</button></p>`;
  if (!st.tests.length && !I.last) return `<p class="row"><button class="btn" data-new="${kid.id}">Okuma kontrolü başlat</button></p>`;
  return '';
}
function shWeek(m) { const now = new Date(), dow = (now.getDay() + 6) % 7, mon = new Date(now); mon.setDate(now.getDate() - dow); return SH_DAYS.map((d, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); return [d, m.log[shDkey(x)] || 0, i === dow]; }); }
function shStreak(m) { let n = 0; const d = new Date(); if (!m.log[shDkey(d)]) d.setDate(d.getDate() - 1); while (m.log[shDkey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
function shBoardHtml(kid, I) {
  const m = shMy(kid), w = shWeek(m), tot = w.reduce((a, x) => a + x[1], 0), mx = Math.max(30, ...w.map(x => x[1])), today = w.find(x => x[2])[1];
  const i = SH_LV.findIndex(l => l[0] === I.lv), pct = i >= 0 && I.sc != null ? (I.sc - SH_LV[i][1]) / (SH_LV[i][2] - SH_LV[i][1] + 1) * 100 : i >= 0 ? 50 : 0;
  const notes = I.rows.filter(r => r['Durum'] === 'hazır' && String(r["Sara'nın notu"] || '').trim());
  const note = notes.length ? notes[notes.length - 1]["Sara'nın notu"] : '';
  const next = shNextHtml(kid, I);
  const info = [`${kid.grade}. sınıf`, I.lvlTxt ? 'Okuma seviyesi ' + (I.lv && I.sc != null ? I.lv + ' ' + I.sc : I.lvlTxt) : 'Seviye ilk okuma kontrolünden sonra belirlenir', I.wpm ? `Okuma hızı ${I.wpm} kelime/dk` : '', I.last ? 'Son test ' + trDate(I.last['Zaman']) : ''].filter(Boolean).join(' · ');
  return `<div class="kdash">
  <section class="card c-hero"><div class="badge" style="--p:${pct}%"><div><b>${I.sc != null ? I.sc : esc(I.lv || '–')}</b><span>${I.sc != null ? esc(I.lv) : 'seviye'}</span></div></div>
  <div><h3>Okur Profili haritası</h3><div class="lmap">${SH_LV.map((l, j) => `<div class="${j === i ? 'on' : ''}" style="background:${l[3]};flex:${j == 6 ? 11 : 15}">${l[0]}</div>`).join('')}${I.sc != null ? `<span class="pin" style="left:calc(${I.sc}% - 2px)"></span>` : ''}</div>
  <p class="sm mute" style="margin:0">${esc(info)}</p>${I.last ? `<p class="row" style="margin-top:10px"><button class="btn sec" data-r="${kid.id}">Son raporu gör</button></p>` : ''}</div></section>
  ${next ? `<section class="card c-next"><h3>Sıradaki adım</h3>${next}</section>` : ''}
  <div class="kstats"><section class="card kstat"><b>${tot}</b><span>dakika bu hafta (hedef ${SH_GOAL})</span><div class="goal"><i style="width:${Math.min(100, tot / SH_GOAL * 100)}%"></i></div></section>
  <section class="card kstat"><b>${shStreak(m)}</b><span>günlük okuma serisi</span></section><section class="card kstat"><b>${I.readIds.length}</b><span>okuduğu kitap</span></section><section class="card kstat"><b>${m.want.length}</b><span>okumak istediği kitap</span></section></div>
  <section class="card c-week"><h3>Bu haftanın okuması</h3><div class="bars">${w.map(([d, v, t]) => `<div>${v ? `<em>${v}</em>` : ''}<i class="${v ? '' : 'zero'}" style="height:${v / mx * 120}px"></i><span style="${t ? 'color:var(--gold2);font-weight:800' : ''}">${d}</span></div>`).join('')}</div></section>
  <section class="card c-log"><h3>Bugün ne kadar okudun?</h3><p class="sm">Bugün: ${today} dakika.</p><div class="mins">${[10, 15, 20, 30].map(v => `<button data-min="${v}">+${v} dk</button>`).join('')}</div>${today ? '<button class="btn sec" data-min="0">Bugünü sıfırla</button>' : ''}</section>
  <section class="card c-jour"><h3>Seviye yolculuğu</h3>${I.checks.length ? `<ol class="jsteps">${I.checks.map(r => { const f = String(r['Form veya kitap'] || '').replace(/ formu$/, ''), l = SH_LV.find(x => x[0] === shLevelName(f)) || SH_LV[2]; return `<li><span class="dot" style="background:${l[3]}">${esc(f[0] || '?')}</span><div><b>${esc(r['Seviye'] || f)}</b><p class="sm mute">${esc(trDate(r['Zaman']))} · ${esc(f)} formu</p><button class="linkbtn" data-rc="${esc(r['Test kodu'])}">Bu raporu gör</button></div></li>`; }).join('')}</ol>` : '<p class="sm mute">Değerlendirilmiş okuma kontrolleri burada sıralanır.</p>'}</section>
  <section class="card c-note"><h3>Bookoom notu</h3>${note ? `<p class="knote">${esc(note)}</p>` : '<p class="sm mute">Bookoom\'un notları rapordan sonra burada görünür.</p>'}<button class="btn" data-ktab2="kitaplar">Kitaplığıma git</button></section></div>`;
}
function shBindBoard(kid, I) {
  const m = shMy(kid);
  app.querySelectorAll('[data-min]').forEach(b => b.onclick = () => { const k = shDkey(new Date()), v = +b.dataset.min; m.log[k] = v ? (m.log[k] || 0) + v : 0; save(); go({ name: 'dash', kid: kid.id, tab: 'gelisim', fresh: true }); });
  app.querySelectorAll('[data-new]').forEach(b => b.onclick = () => newTest(b.dataset.new, b.dataset.f));
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => go({ name: 'test', id: b.dataset.t }));
  app.querySelectorAll('[data-r]').forEach(b => b.onclick = () => go({ name: 'report', kid: b.dataset.r }));
  app.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => go({ name: 'report', kid: kid.id, code: b.dataset.rc }));
  app.querySelectorAll('[data-ktab2]').forEach(b => b.onclick = () => go({ name: 'dash', kid: kid.id, tab: b.dataset.ktab2, fresh: true }));
}

// ----- devam: rapordan sonra aile "devam" deyince kitaplık, quizler ve takip açılır -----
const PRICE = 250; // server/Code.gs içindeki PRICE ile aynı olmalı
// Sunucu (Code.gs) plan bilgisini gönderene kadar hiçbir şey kilitlenmez.
const planOn = () => !S.plan || !S.plan.group || S.plan.answer === 'evet';
const planFriend = () => !!S.plan && !!S.plan.group && S.plan.group !== 'yeni';
async function sendStep(p) {
  const r = await fetch(`${API}?${new URLSearchParams({ t: API_TOKEN, ...p })}`), j = await r.json();
  if (!j.ev) throw new Error(j.error || 'server'); return j;
}
// Cevap önce telefonda saklanır; sunucuya ulaşmazsa sonraki açılışta yeniden gönderilir.
async function flushPlan() {
  const P = S.plan && S.plan.pending; if (!P) return;
  try { const j = await sendStep(P); if (S.plan.pending === P) { S.plan = j.plan || Object.assign({}, S.plan, { pending: null }); save(); } } catch (e) {}
}
function planCard(kid, I) {
  const nm = firstName(kid.name), l = SH_LV.find(x => x[0] === I.lv), none = l && !BOOKS.some(b => b.s >= l[1] && b.s <= l[2]), no = S.plan && S.plan.answer === 'hayır';
  return `<div class="card kintro" id="plan"><h3 style="font:700 26px 'Cormorant Garamond',serif">Devam etmek ister misiniz?</h3>
  <p>${esc(nm)} için kitaplık, kitap quizleri, kelime oyunları ve okuma takibi açılsın.</p>
  ${planFriend() ? '<p><b>Bookoom sizin için ücretsiz.</b></p>' : `<p><b>İlk ay ücretsiz. Sonra aile başına aylık ${PRICE} TL.</b><br><span class="sm">Kart bilgisi istemiyoruz, otomatik ödeme yok. Ay sonunda size sorarız.</span></p>`}
  ${none ? `<p class="sm">${esc(I.lv)} seviyesindeki kitaplarımızı hazırlıyoruz; bu raf şimdilik boş.</p>` : ''}
  ${no ? '<p class="sm mute">"Şimdi değil" dediniz. Fikriniz değişirse buradan devam edebilirsiniz.</p>' : ''}
  <div class="row" style="justify-content:center"><button class="btn" id="py">Evet, devam edelim</button>${no ? '' : '<button class="btn sec" id="pn">Şimdi değil</button>'}</div></div>`;
}
function bindPlan(kid) {
  const answer = a => { S.plan = Object.assign({}, S.plan, { answer: a, pending: { ev: 'devam', kid: kid.id, a } }); save(); flushPlan(); };
  const y = app.querySelector('#py'), n = app.querySelector('#pn');
  if (y) y.onclick = () => { answer('evet'); go({ name: 'dash', kid: kid.id, tab: 'kitaplar', fresh: true }); };
  if (n) n.onclick = () => { answer('hayır'); const v = view; render(); if (v.name === 'report') { const c = app.querySelector('#plan'); if (c) c.scrollIntoView({ block: 'center' }); } };
}
const _oldReport = report;
report = function () {
  _oldReport(); if (view.name !== 'report') return;
  const kid = S.kids.find(k => k.id === view.kid), I = kid && shInfo(kid); if (!I || !I.last) return;
  const code = String(view.code || I.last['Test kodu'] || ''), seen = S.seen = S.seen || {}, key = kid.id + '|' + code;
  if (!seen[key]) sendStep({ ev: 'rapor', kid: kid.id }).then(() => { seen[key] = 1; save(); }).catch(() => {});
  if (planOn()) return;
  const bk = app.querySelector('#bk'); bk.closest('p').insertAdjacentHTML('beforebegin', planCard(kid, I)); bk.classList.add('sec'); bindPlan(kid);
};
// ----- ücretsiz ayın sonundaki soru (ödeme burada alınmaz) -----
function offerView() {
  const kid = S.kids.find(k => k.id === view.kid); if (!kid) return go({ name: 'home' });
  const P = S.plan || {}, end = P.until ? new Date(P.until) : null, nm = esc(firstName(kid.name));
  const thanks = a => { app.innerHTML = `<div class="card kintro"><h1>Teşekkürler!</h1><p>${a === 'evet' ? 'Bookoom ekibi ödeme bilgisi için sizinle iletişime geçecek. Şu anda sizden ödeme alınmadı.' : 'Cevabınız Bookoom\'u geliştirmemize yardım ediyor.'}</p><p class="row" style="justify-content:center"><button class="btn" id="d">${nm} panosuna git</button></p></div>`; app.querySelector('#d').onclick = () => go({ name: 'dash', kid: kid.id }); };
  if (P.join) return thanks(P.join);
  if (planFriend()) return go({ name: 'dash', kid: kid.id });
  app.innerHTML = `<div class="card kintro"><h1>Bookoom ile devam etmek ister misiniz?</h1>
  <p>${nm} için kitaplık, kitap quizleri, okuma takibi ve yeni okuma kontrolleri.</p><p><b>Aile başına aylık ${PRICE} TL</b><br><span class="sm">${end && end > new Date() ? `Ücretsiz döneminiz ${esc(trDate(P.until))} tarihine kadar sürüyor. ` : ''}Otomatik ödeme yok.</span></p>
  <div class="row" style="justify-content:center"><button class="btn" id="oy">Evet, katılmak istiyorum</button><button class="btn sec" id="on">Hayır</button></div>
  <div id="why" hidden><p>En önemli neden hangisi?</p><div class="row" style="justify-content:center">${['Fiyat yüksek', 'Az kullandık', 'Kitap az', 'Faydasını görmedik', 'Başka'].map(w => `<button class="btn sec" data-why="${w}">${w}</button>`).join('')}</div></div><p id="om" class="sm"></p></div>`;
  const send = async (a, why) => {
    const m = app.querySelector('#om'); app.querySelectorAll('.btn').forEach(b => b.disabled = true); m.textContent = 'Gönderiliyor…';
    try { const j = await sendStep({ ev: 'katil', kid: kid.id, a, why: why || '' }); S.plan = j.plan || Object.assign({}, S.plan, { join: a }); save(); thanks(a); }
    catch (e) { app.querySelectorAll('.btn').forEach(b => b.disabled = false); m.textContent = 'Gönderilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.'; }
  };
  app.querySelector('#oy').onclick = () => send('evet');
  app.querySelector('#on').onclick = () => { app.querySelector('#why').hidden = false; };
  app.querySelectorAll('[data-why]').forEach(b => b.onclick = () => send('hayır', b.dataset.why));
}

// ----- giriş sayfası: üstte giriş (e-posta veya telefon + şifre), altta yeni kayıt -----
const LOGIN_ERR = { yok: 'Bu e-posta veya telefonla kayıtlı bir aile bulamadık. Kayıt olurken yazdığınız bilgiyi deneyin ya da aşağıdan kayıt olun.', kind: 'Giriş şu anda kullanılamıyor. Biraz sonra tekrar deneyin.' };
const _oldWelcome = welcome;
welcome = function () {
  _oldWelcome();
  const h1 = app.querySelector('h1'); if (h1) h1.remove();
  const lg = app.querySelector('#lg'); if (lg && lg.closest('p')) lg.closest('p').remove();
  app.insertAdjacentHTML('afterbegin', `<div class="pagehead"><h1>Giriş yap</h1><p>Bookoom'a kayıtlı aileler buradan girer.</p></div>
  <form class="card stack" id="signin" style="margin-top:14px">
  <div><label for="lid">E-posta veya telefon</label><input type="text" id="lid" autocomplete="username" placeholder="ornek@gmail.com veya 05xx xxx xx xx"></div>
  <p class="sm mute" style="margin:0">Kayıt olurken yazdığınız e-posta adresini veya telefon numarasını girin.</p>
  <p id="lm" class="sm" style="margin:0;color:var(--red)"></p><div><button class="btn" id="ls" type="submit">Giriş yap</button></div></form>
  <h2 style="margin:34px 0 6px">Yeni kayıt</h2>`);
  const f = app.querySelector('#signin'), b = app.querySelector('#ls'), m = app.querySelector('#lm');
  f.onsubmit = async e => {
    e.preventDefault();
    const id = app.querySelector('#lid').value.trim();
    if (!id) { m.textContent = 'Lütfen e-posta veya telefon numaranızı yazın.'; return; }
    b.disabled = true; m.style.color = 'var(--mute)'; m.textContent = 'Giriş yapılıyor…';
    try {
      const j = await post({ kind: 'login2', id });
      S.consent = S.consent || { at: new Date().toISOString(), via: 'giriş' };
      S.contact = { email: j.email || '', phone: j.phone || '' };
      j.kids.forEach(k => { if (!S.kids.some(x => x.id === k.id)) S.kids.push(Object.assign(k, { reg: true })); });
      save(); lastSync = 0; go({ name: 'home' });
    } catch (err) { m.style.color = 'var(--red)'; m.textContent = LOGIN_ERR[err.message] || 'Giriş yapılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.'; b.disabled = false; }
  };
};
// diğer sayfalarda koyu ahşap arka plan kapalı
const _render0 = render;
render = function () {
  document.body.dataset.view = '';
  const lo = document.getElementById('logout'); if (lo) lo.hidden = !(S.contact || S.kids.length);
  if (view.name === 'logout') return logoutView();
  if (view.name === 'offer') return offerView();
  return _render0();
};
// ----- çıkış: yalnızca bu cihazdaki bilgiler silinir; tablo ve Drive'daki kayıtlar kalır -----
function logoutView() {
  const unsent = Object.values(S.tests).filter(t => t.done && !t.sent).length, open = Object.values(S.tests).filter(t => !t.done && t.kind !== 'quiz').length;
  const warn = unsent ? `<div class="status wait"><b>${unsent} test henüz Bookoom'a gönderilmedi.</b> Çıkış yaparsanız bu kayıtlar silinir. Önce internete bağlanıp birkaç dakika bekleyin.</div>`
    : open ? `<div class="status wait">Yarım kalan bir test var. Çıkış yaparsanız bu teste bu cihazdan devam edemezsiniz.</div>` : '';
  app.innerHTML = `<div class="pagehead"><h1>Çıkış yap</h1><p>Bu cihazdaki giriş bilgileri silinir. Çocuklarınızın raporları ve kayıtları Bookoom'da kalır.</p></div>
  <div class="card stack" style="margin-top:18px">${warn}<p style="margin:0">Tekrar girmek için Giriş yap sayfasına e-posta adresinizi veya telefon numaranızı yazın; çocuklarınız ve raporları geri gelir.</p>
  <div class="row"><button class="btn" id="lo-yes">${unsent ? 'Yine de çıkış yap' : 'Çıkış yap'}</button><button class="btn sec" id="lo-no">Vazgeç</button></div></div>`;
  app.querySelector('#lo-no').onclick = () => go({ name: 'home' });
  app.querySelector('#lo-yes').onclick = async () => {
    stopAll(); await clearAll();
    try { localStorage.removeItem(KEY); } catch (e) {}
    location.href = '../';
  };
}
{ const lo = document.getElementById('logout'); if (lo) lo.onclick = e => { e.preventDefault(); go({ name: 'logout' }); }; }
/*SHELF-END*/
{ const q = new URLSearchParams(location.search); if (q.get('giris') || q.get('ac')) checkLoginLink(); else render(); }
}
