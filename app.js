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
let S = { consent: null, contact: null, kids: [], tests: {}, reports: {} };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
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
  try { const r = await fetch(`${API}?t=${encodeURIComponent(API_TOKEN)}&kid=${encodeURIComponent(kid.id)}`); const j = await r.json(); if (j.ok) { S.reports[kid.id] = j.rows; save(); } } catch (e) {}
}

// ---------- speech + recording ----------
let voice = null;
const loadVoice = () => { const v = speechSynthesis.getVoices() || []; voice = v.find(x => /^tr/i.test(x.lang)) || null; };
if ('speechSynthesis' in window) { loadVoice(); speechSynthesis.onvoiceschanged = loadVoice; }
function speak(text) {
  return new Promise(res => {
    if (!text || !('speechSynthesis' in window)) return res();
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'tr-TR'; if (voice) u.voice = voice; u.rate = .9;
    let done = false; const end = () => { if (!done) { done = true; res(); } };
    u.onend = end; u.onerror = end; setTimeout(end, 4000 + text.length * 120); speechSynthesis.speak(u);
  });
}
let stream = null, rec = null, tick = null;
async function mic() { if (stream && stream.active) return stream; stream = await navigator.mediaDevices.getUserMedia({ audio: true }); return stream; }
const mime = () => { if (!window.MediaRecorder) return ''; for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']) if (MediaRecorder.isTypeSupported(m)) return m; return ''; };
function record(seconds, onTick) {
  return new Promise(async (res, rej) => {
    try { await mic(); } catch (e) { return rej(e); }
    const m = mime(); rec = new MediaRecorder(stream, m ? { mimeType: m } : undefined); const ch = [];
    rec.ondataavailable = e => e.data.size && ch.push(e.data);
    rec.onstop = () => { clearInterval(tick); const r = rec; rec = null; res(new Blob(ch, { type: (r && r.mimeType) || m || 'audio/webm' })); };
    const t0 = Date.now(); rec.start(1000);
    tick = setInterval(() => { const left = Math.max(0, seconds - Math.floor((Date.now() - t0) / 1000)); onTick && onTick(left); if (left <= 0) stopRec(); }, 250);
  });
}
function stopRec() { clearInterval(tick); if (rec && rec.state !== 'inactive') rec.stop(); }
function stopAll() { stopRec(); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
const beep = () => { try { navigator.vibrate && navigator.vibrate(200); } catch (e) {} };

// ---------- views ----------
let view = { name: 'home' }, synced = false;
function go(v) { stopAll(); view = v; render(); window.scrollTo(0, 0); }
document.getElementById('home').onclick = e => { e.preventDefault(); go({ name: 'home' }); };
function render() {
  if (!S.consent) return welcome();
  if (!S.contact && view.name !== 'contact') return contactForm();
  ({ home, kid: kidForm, test: testView, report, contact: contactForm, books: booksView }[view.name] || home)();
}

function welcome() {
  app.innerHTML = `<h1>Çocuğunuzun okuma seviyesini birlikte bulalım</h1>
  <p>Bookoom, yaklaşık 15 dakikalık bir okuma kontrolüyle çocuğunuzun seviyesini bulur ve ona uygun kitapları önerir. Çocuk testi telefonda kendisi yapar: uygulama soruları sesli okur, çocuğun cevaplarını kaydeder. Sonucu Bookoom ekibi değerlendirir.</p>
  <div class="card"><h2>Veri ve onay</h2>
  <div class="consent"><p><b>Hangi veriler?</b> Çocuğun adı (veya takma adı), sınıfı ve testteki ses kayıtları.</p>
  <ul><li><b>Ne için?</b> Yalnızca okuma seviyesini belirlemek ve kitap önermek için.</li>
  <li><b>Nerede?</b> Kayıtlar Bookoom'un Google Drive hesabında (bookoom.kids@gmail.com) saklanır ve yalnızca Bookoom ekibi dinler.</li>
  <li><b>İletişim:</b> E-posta adresiniz veya telefon numaranız yalnızca rapor hazır olduğunda size haber vermek ve çocuğunuzun panosundaki güncellemeleri bildirmek için kullanılır.</li>
  <li><b>Ne kadar süre?</b> Test dönemi bitince silinir.</li>
  <li><b>Silme:</b> Uygulamadan çocuğu silebilir, bookoom.kids@gmail.com adresine yazarak kayıtların silinmesini isteyebilirsiniz.</li></ul></div>
  <label class="check" style="margin-top:12px"><input type="checkbox" id="ok"> Velisi olarak bu bilgileri okudum ve çocuğumun okuma kayıtlarının yukarıdaki amaçla alınmasına onay veriyorum.</label>
  <p style="margin-top:12px"><button class="btn" id="go" disabled>Başlayalım</button></p></div>`;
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
    if (st.last) action += `<button class="btn sec" data-r="${k.id}">Raporu gör</button>`;
    action += `<button class="btn sec" data-b="${k.id}">Kitaplarım</button>`;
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
  app.querySelectorAll('[data-b]').forEach(b => b.onclick = () => go({ name: 'books', kid: b.dataset.b }));
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const k = S.kids.find(x => x.id === b.dataset.del), box = b.closest('.card');
    b.disabled = true;
    box.insertAdjacentHTML('beforeend', `<div class="status wait">${esc(k.name)} ve bu telefondaki kayıtları silinsin mi?<div class="row" style="margin-top:8px"><button class="btn warn" data-yes>Evet, sil</button><button class="btn sec" data-no>Vazgeç</button></div></div>`);
    box.querySelector('[data-yes]').onclick = async () => {
      for (const id of Object.keys(S.tests)) if (S.tests[id].kid === k.id) { for (const key of await keys()) if (String(key).startsWith(id + '|')) await del(key); delete S.tests[id]; }
      S.kids = S.kids.filter(x => x.id !== k.id); delete S.reports[k.id]; save(); render();
    };
    box.querySelector('[data-no]').onclick = () => render();
  });
  app.querySelector('#wipe').onclick = () => {
    const c = app.querySelector('#delall');
    c.innerHTML = `<span class="sm">Tüm çocuklar ve kayıtlar bu telefondan silinecek. Geri alınamaz.</span><span class="row" style="margin-top:8px"><button class="btn warn" id="yes">Evet, hepsini sil</button><button class="btn sec" id="no">Vazgeç</button></span>`;
    c.querySelector('#yes').onclick = async () => { await clearAll(); localStorage.removeItem(KEY); S = { consent: null, kids: [], tests: {}, reports: {} }; go({ name: 'home' }); };
    c.querySelector('#no').onclick = () => render();
  };
  if (!synced && API) { synced = true; Promise.all([retryPending(), ...S.kids.map(fetchReports)]).then(() => { if (view.name === 'home') render(); }); }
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
    S.contact = { email, phone }; save(); go({ name: S.kids.length ? 'home' : 'kid' });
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
    <div class="row"><button class="btn" id="go">● Başla</button><button class="btn sec" id="stop" hidden>Bitirdim</button></div><p id="msg" class="sm mute"></p></div>`;
  function runTimed(part, secs, next, say) {
    const goB = app.querySelector('#go'), stop = app.querySelector('#stop'), ring = app.querySelector('#ring'), msg = app.querySelector('#msg');
    goB.onclick = async () => {
      goB.hidden = true;
      if (say) { msg.textContent = 'Dinle…'; await speak(say); }
      msg.textContent = 'Kayıt yapılıyor…'; ring.classList.add('on'); stop.hidden = false;
      try {
        const blob = await record(secs, l => ring.textContent = l);
        beep(); ring.classList.remove('on'); await saveRec(part, blob); next();
      } catch (e) { goB.hidden = false; stop.hidden = true; ring.classList.remove('on'); msg.innerHTML = '<span style="color:var(--red)">Mikrofon açılamadı. Tarayıcıya mikrofon izni verin ve tekrar deneyin.</span>'; }
    };
    stop.onclick = () => stopRec();
  }
  if (T.step === 'intro') {
    app.innerHTML = prog + `<div class="card center"><h1>Merhaba ${esc(kid.name)}!</h1><p>Şimdi birlikte okuyacağız. Telefon sana kelimeler ve bir hikâye gösterecek, bazı soruları sesli soracak. Sen de yüksek sesle okuyup cevap vereceksin.</p>
    <p class="sm mute">Veli için: sessiz bir yer seçin, telefonu çocuğa verin. Yardım etmeyin, ipucu vermeyin. Her bölüm süre dolunca kendiliğinden biter. (${F.n} formu)</p>
    <div class="row"><button class="btn sec" id="mic">Mikrofonu ve sesi dene</button><button class="btn" id="start">Başlayalım</button></div><p id="m" class="sm"></p></div>`;
    app.querySelector('#mic').onclick = async () => { const m = app.querySelector('#m'); try { await mic(); m.textContent = 'Mikrofon hazır.'; await speak('Merhaba! Beni duyuyor musun?'); m.textContent += voice ? ' Ses de hazır.' : ' Türkçe ses bulunamadı; sorular ekranda yazılı olacak.'; } catch (e) { m.textContent = 'Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verin.'; } };
    app.querySelector('#start').onclick = () => set('A');
  } else if (T.step === 'A' || T.step === 'B') {
    const list = T.step === 'A' ? W.real : W.non;
    app.innerHTML = prog + `<div class="card"><h2>${T.step === 'A' ? 'Kelimeleri oku' : 'Uydurma kelimeler'}</h2>
    ${timed(LIMIT[T.step], T.step === 'A' ? '"Başla"ya bas ve kelimeleri sırayla yüksek sesle oku.' : 'Bunlar gerçek kelime değil. "Başla"ya bas ve sadece oku.')}
    <div class="grid big" style="margin-top:12px">${list.map((w, i) => `<div class="tick" style="cursor:default">${i + 1}. ${esc(w)}</div>`).join('')}</div></div>`;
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
    <div class="center"><div class="ring" id="ring">${LIMIT.E}</div><div class="row"><button class="btn" id="go">● Başla</button><button class="btn sec" id="stop" hidden>Bitirdim</button></div><p id="msg" class="sm mute"></p></div></div>`;
    const goB = app.querySelector('#go'), stop = app.querySelector('#stop'), ring = app.querySelector('#ring'), msg = app.querySelector('#msg');
    goB.onclick = async () => {
      goB.hidden = true; msg.textContent = 'Dinle…'; await speak(q);
      msg.textContent = 'Kayıt yapılıyor…'; ring.classList.add('on'); stop.hidden = false;
      try { const blob = await record(LIMIT.E, l => ring.textContent = l); beep(); const part = 'Q' + (T.i + 1); await put(T.id + '|' + part, blob); T.up[part] = false; save(); upload(T.id, part); T.i + 1 < Q.length ? set('q', T.i + 1) : set('qwp'); }
      catch (e) { goB.hidden = false; stop.hidden = true; ring.classList.remove('on'); msg.innerHTML = '<span style="color:var(--red)">Mikrofon açılamadı. Tarayıcıya mikrofon izni verin.</span>'; }
    };
    stop.onclick = () => stopRec();
  } else if (T.step === 'qwp') {
    T.done = true; T.finished = new Date().toISOString(); save(); finish(T.id);
    app.innerHTML = `<div class="card center"><h1>Bitti!</h1><p>Cevapların Bookoom'a gönderiliyor. Şimdi bu kitaptaki kelimelerle küçük bir oyun oynamak ister misin?</p>
    <div class="row">${WP[T.book] ? '<button class="btn" id="w">Kelime oyunu</button>' : ''}<button class="btn sec" id="b">Kitaplarıma dön</button></div></div>`;
    const w = app.querySelector('#w'); if (w) w.onclick = () => wordPlay(T.book, () => go({ name: 'books', kid: kid.id }));
    app.querySelector('#b').onclick = () => go({ name: 'books', kid: kid.id });
  }
}

function report() {
  const kid = S.kids.find(k => k.id === view.kid); if (!kid) return go({ name: 'home' });
  const rows = (S.reports[kid.id] || []).filter(r => r['Durum'] === 'hazır'), r = rows[rows.length - 1];
  if (!r) return go({ name: 'home' });
  const n = x => x === '' || x == null ? '–' : x;
  const lvl = String(r['Seviye'] || ''), m = lvl.match(/(\d+)\D+(\d+)/), lo = m ? +m[1] : null, hi = m ? +m[2] : null;
  const books = recommended(r).map(b => b.t);
  const rowsT = [['Kelime okuma', n(r['A /20']) + '/20'], ['Uydurma kelime', n(r['B /10']) + '/10'], ['Kelime bilgisi', n(r['C /20']) + '/20'], ['1 dakikada doğru kelime', n(r['DDS'])], ['Doğruluk', '%' + n(r['Doğruluk %'])], ['Anlama', n(r['E /12']) + '/12']];
  app.innerHTML = `<h1>${esc(kid.name)} için okuma raporu</h1>
  <div class="card"><p class="mute sm" style="margin:0">Başlangıç kitap seviyesi</p><div class="level">${esc(lvl || '–')}</div>
  ${r['Anlama yükü'] ? `<p class="sm" style="margin-top:8px">Anlama yükü: <span class="pill">${esc(r['Anlama yükü'])}</span></p>` : ''}
  <table class="sm" style="width:100%;border-collapse:collapse;margin-top:8px">${rowsT.map(([a, b]) => `<tr><td style="padding:6px 0;border-bottom:1px solid var(--line)">${a}</td><td style="text-align:right;border-bottom:1px solid var(--line)">${esc(b)}</td></tr>`).join('')}</table>
  ${r["Sara'nın notu"] ? `<p class="sm" style="margin-top:10px"><b>Bookoom'un notu:</b> ${esc(r["Sara'nın notu"])}</p>` : ''}</div>
  <div class="card"><h3>Önerilen kitaplar</h3>${books.length ? books.map(t => `<div class="book">${esc(t)}</div>`).join('') : '<p class="sm mute">Kitap önerileri yakında.</p>'}</div>
  <p class="sm mute">Tarama sonucudur, tanı değildir.</p><p class="row"><button class="btn" id="bk">Kitaplarım</button><button class="btn sec" id="h">Ana sayfa</button></p>`;
  app.querySelector('#bk').onclick = () => go({ name: 'books', kid: kid.id });
  app.querySelector('#h').onclick = () => go({ name: 'home' });
}

function recommended(r) {
  if (!r) return [];
  const named = String(r['Kitaplar'] || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
  if (named.length) return named.map(t => BOOKS.find(b => b.t.toLocaleLowerCase('tr') === t.toLocaleLowerCase('tr')) || { id: null, t });
  const m = String(r['Seviye'] || '').match(/(\d+)\D+(\d+)/); if (!m) return [];
  const lo = +m[1], hi = +m[2];
  return BOOKS.filter(b => b.s >= lo - 3 && b.s <= hi + 2).sort((a, b) => Math.abs(a.s - lo) - Math.abs(b.s - lo)).slice(0, 5);
}

function booksView() {
  const kid = S.kids.find(k => k.id === view.kid); if (!kid) return go({ name: 'home' });
  const st = kidStatus(kid), rec = recommended(st.last), recIds = rec.map(b => b.id);
  const quizzes = Object.values(S.tests).filter(t => t.kid === kid.id && t.kind === 'quiz');
  const rows = S.reports[kid.id] || [];
  const state = b => {
    const q = quizzes.filter(t => t.book === b.id).sort((x, y) => y.started.localeCompare(x.started))[0];
    if (!q) return '';
    if (!q.done) return `<div class="status wait">Yarım kalan quiz</div>`;
    const row = rows.find(r => r['Test kodu'] === q.label);
    if (row && row['Durum'] === 'hazır') return `<div class="status">Quiz puanı: <b>${esc(row['E /12'])}/12</b>${row["Sara'nın notu"] ? ' · ' + esc(row["Sara'nın notu"]) : ''}</div>`;
    return `<div class="status wait">Quiz gönderildi, puanlanıyor.</div>`;
  };
  const card = b => {
    const q = quizzes.find(t => t.book === b.id && !t.done);
    return `<div class="card stack"><div><h2 style="margin:0;font-size:19px">${esc(b.t)}</h2>${b.id && recIds.includes(b.id) && st.last ? '<span class="pill">Önerilen</span>' : ''}</div>${state(b)}
    ${b.id && QUIZ[b.id] ? `<div class="row">${q ? `<button class="btn" data-t="${q.id}">Quize devam et</button>` : `<button class="btn" data-q="${b.id}">Bu kitabı bitirdim</button>`}${WP[b.id] ? `<button class="btn sec" data-w="${b.id}">Kelime oyunu</button>` : ''}</div>` : ''}</div>`;
  };
  const others = BOOKS.filter(b => !recIds.includes(b.id));
  app.innerHTML = `<h1>${esc(kid.name)} için kitaplar</h1>
  <p class="sm">Kitabı bitirince "Bu kitabı bitirdim"e basın. Uygulama 5 soruyu sesli soracak, çocuğun cevaplarını kaydedip Bookoom'a gönderecek. Kitapları kendiniz edinebilir veya Bookoom'dan ödünç isteyebilirsiniz.</p>
  ${rec.length ? `<h3>Önerilen kitaplar</h3>${rec.map(card).join('')}<h3>Diğer kitaplar</h3>` : `<p class="status wait">Rapor hazır olunca seviyeye uygun kitaplar burada en üstte görünecek.</p>`}
  ${others.map(card).join('')}
  <p><button class="btn sec" id="h">Ana sayfa</button></p>`;
  app.querySelector('#h').onclick = () => go({ name: 'home' });
  app.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    const id = uid(), d = new Date();
    S.tests[id] = { id, kid: kid.id, kind: 'quiz', book: b.dataset.q, label: `${d.toISOString().slice(0, 10)} quiz ${b.dataset.q} ${id.slice(-4)}`, started: d.toISOString(), step: 'qintro', i: 0, done: false, up: {} };
    save(); go({ name: 'test', id });
  });
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => go({ name: 'test', id: b.dataset.t }));
  app.querySelectorAll('[data-w]').forEach(b => b.onclick = () => go({ name: 'test', id: null, wp: b.dataset.w, kid: kid.id }));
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

render();
}
