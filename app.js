// Bookoom test sürümü 0.1 — okuma kontrolü, ses kaydı, rapor, Sara'ya gönderme.
// Veriler yalnızca bu cihazda: localStorage (puanlar) + IndexedDB (ses kayıtları).
{
const ORDER = ['filiz', 'yaprak', 'dal', 'agac', 'orman'];
const BAND = { filiz: [15, 29], yaprak: [30, 44], dal: [45, 59], agac: [60, 74], orman: [75, 89] };
const DDS_TARGET = { 1: 40, 2: 70, 3: 90, 4: 110 }; // 5+ = 120 (geçici)
const START = g => g <= 1 ? 'filiz' : g == 2 ? 'yaprak' : g <= 4 ? 'dal' : g <= 6 ? 'agac' : 'orman';
const PARTS = ['A', 'B', 'C', 'D', 'E'];
const PART_NAME = { A: 'Kelime okuma', B: 'Uydurma kelimeler', C: 'Kelime bilgisi', D: 'Metin okuma', E: 'Anlama' };
const KEY = 'bookoom.v1';
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- storage ----------
let S = { consent: null, kids: [], checks: {} };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open('bookoom', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('rec');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function idb(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('rec', mode), st = t.objectStore('rec'), q = fn(st);
    t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error);
  });
}
const recPut = (k, v) => idb('readwrite', s => s.put(v, k));
const recGet = k => idb('readonly', s => s.get(k)).catch(() => null);
const recKeys = () => idb('readonly', s => s.getAllKeys()).catch(() => []);
const recClear = () => idb('readwrite', s => s.clear()).catch(() => {});

// ---------- recorder ----------
let active = null; // current Rec
function pickMime() {
  if (!window.MediaRecorder) return null;
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac', 'audio/ogg']) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
  return '';
}
class Rec {
  constructor(el, key, label) { this.el = el; this.key = key; this.label = label; this.mr = null; this.t0 = 0; this.draw(); }
  async draw() {
    const blob = await recGet(this.key);
    const can = pickMime() !== null && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    this.el.className = 'rec';
    this.el.innerHTML = can
      ? `<button class="btn" data-a="go"><span class="dot"></span> ${blob ? 'Yeniden kaydet' : 'Kaydı başlat'}</button><span class="sm mute">${esc(this.label)}</span>${blob ? `<audio controls src="${URL.createObjectURL(blob)}"></audio>` : ''}`
      : `<label class="sm">Ses kaydı: telefonun kayıt uygulamasıyla kaydedin <input type="file" accept="audio/*" capture></label>${blob ? `<audio controls src="${URL.createObjectURL(blob)}"></audio>` : ''}`;
    const b = this.el.querySelector('[data-a=go]'); if (b) b.onclick = () => this.mr ? this.stop() : this.start();
    const f = this.el.querySelector('input[type=file]'); if (f) f.onchange = async () => { if (f.files[0]) { await recPut(this.key, f.files[0]); this.draw(); } };
  }
  async start() {
    if (active && active !== this) active.stop();
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) { this.el.insertAdjacentHTML('beforeend', '<p class="sm" style="color:var(--red)">Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verin.</p>'); return false; }
    const mime = pickMime();
    this.mr = new MediaRecorder(this.stream, mime ? { mimeType: mime } : undefined);
    const chunks = []; this.mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    this.mr.onstop = async () => {
      const blob = new Blob(chunks, { type: this.mr.mimeType || mime || 'audio/webm' });
      this.stream.getTracks().forEach(t => t.stop()); this.mr = null; if (active === this) active = null;
      await recPut(this.key, blob); this.draw();
    };
    this.mr.start(); active = this; this.t0 = Date.now();
    this.el.className = 'rec on';
    this.el.innerHTML = `<button class="btn warn" data-a="go"><span class="dot"></span> Kaydı durdur</button><span class="sm" data-t>0:00</span><span class="sm mute">${esc(this.label)}</span>`;
    this.el.querySelector('[data-a=go]').onclick = () => this.stop();
    const tl = this.el.querySelector('[data-t]');
    this.iv = setInterval(() => { const s = Math.floor((Date.now() - this.t0) / 1000); tl.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, 500);
    return true;
  }
  stop() { clearInterval(this.iv); if (this.mr && this.mr.state !== 'inactive') this.mr.stop(); }
}
const mountRecs = () => app.querySelectorAll('[data-rec]').forEach(el => { el._rec = new Rec(el, el.dataset.rec, el.dataset.label || ''); });

// ---------- scoring ----------
const passWords = k => FORMS[k].p.split(/\s+/);
function score(f) {
  const N = passWords(f.k).length;
  const A = f.A.filter(Boolean).length, B = f.B.filter(Boolean).length;
  const C = f.C.reduce((a, b) => a + (b || 0), 0), cDone = f.C.every(x => x !== null);
  const err = f.D.err.length, acc = Math.round((N - err) / N * 1000) / 10;
  const dds = f.D.min != null ? f.D.min + 1 - f.D.err.filter(i => i <= f.D.min).length : (f.D.secs >= 15 && f.D.secs < 60 ? Math.round((N - err) * 60 / f.D.secs) : null);
  const E = f.E.reduce((a, b) => a + (b || 0), 0), inf = (f.E[3] || 0) + (f.E[4] || 0);
  const v = acc >= 97 && E >= 10 ? 'easy' : (acc < 90 || E <= 6) ? 'hard' : 'fit';
  return { N, A, B, C, cDone, err, acc, dds, E, inf, v };
}
const VTXT = { easy: 'Kolay', fit: 'Uygun', hard: 'Zor' };
function nextForm(ch) {
  const fs = ch.forms, last = fs[fs.length - 1], s = score(last), i = ORDER.indexOf(last.k);
  if (fs.length >= 3) return null;
  const did = k => fs.find(f => f.k === k);
  if (s.v === 'easy' && i < 4 && !did(ORDER[i + 1])) return ORDER[i + 1];
  if (s.v === 'hard' && i > 0 && !did(ORDER[i - 1])) return ORDER[i - 1];
  return null;
}
function result(ch) {
  const fs = ch.forms.map(f => ({ f, s: score(f), i: ORDER.indexOf(f.k) }));
  const fit = fs.filter(x => x.s.v === 'fit').pop();
  const easy = fs.filter(x => x.s.v === 'easy').sort((a, b) => b.i - a.i)[0];
  const hard = fs.filter(x => x.s.v === 'hard').sort((a, b) => a.i - b.i)[0];
  let k, lo, hi, note, sure = true, base;
  if (fit) { base = fit; k = fit.f.k; [lo, hi] = BAND[k]; note = 'Bu formda zorlanmadan ama gelişerek okuyor.'; }
  else if (easy) { base = easy; k = easy.f.k; const b = BAND[k]; lo = Math.round((b[0] + b[1]) / 2); hi = b[1]; note = easy.i === 4 ? 'En üst formda kolay okudu.' : 'Bu form kolay, bir üstü zor geldi: seviye bu formun üst bandı.'; }
  else if (hard) {
    base = hard; sure = false;
    if (hard.i === 0) { k = 'filiz'; lo = 10; hi = 20; note = 'Filiz formu da zor geldi. Tohum–Filiz arası kitaplarla başlayın.'; }
    else { k = ORDER[hard.i - 1]; [lo, hi] = BAND[k]; note = `Seviye henüz kesin değil. Başka bir gün ${FORMS[k].n} formunu deneyin.`; }
  }
  const inf = base.s.inf, load = inf >= 5 ? 'derin' : inf >= 3 ? 'orta' : 'hafif';
  return { k, lo, hi, note, sure, base, load };
}
function color(part, s, grade) {
  const g = (x, a, b) => x >= a ? 'grn' : x >= b ? 'amb' : 'red';
  if (part === 'A') return g(s.A, 16, 10); if (part === 'B') return g(s.B, 8, 5); if (part === 'C') return g(s.C, 15, 10);
  if (part === 'E') return g(s.E, 10, 7);
  return g(s.acc, 97, 90);
}

// ---------- views ----------
let view = { name: 'home' };
function go(v) { if (active) active.stop(); view = v; render(); window.scrollTo(0, 0); }
document.getElementById('home').onclick = e => { e.preventDefault(); go({ name: 'home' }); };

function render() {
  if (!S.consent) return welcome();
  ({ home, kid: kidForm, check: checkStep, report, send }[view.name] || home)();
  mountRecs();
}

function welcome() {
  app.innerHTML = `<h1>Çocuğunuzun okuma seviyesini birlikte bulalım</h1>
  <p>Bookoom, 15 dakikalık bir okuma kontrolüyle çocuğunuzun seviyesini bulur ve ona uygun kitapları önerir. Bu bir test sürümüdür; görüşleriniz Bookoom'u şekillendirecek.</p>
  <div class="card"><h2>Veri ve onay</h2>
  <div class="consent"><p><b>Hangi veriler?</b> Çocuğun adı (veya takma adı), sınıfı, test puanları ve sesli okuma kayıtları.</p>
  <ul><li><b>Nerede?</b> Yalnızca bu telefonda. Hiçbir sunucuya gönderilmez.</li>
  <li><b>Kime?</b> Siz "Sara'ya gönder" düğmesine basarsanız, kayıtlar ve özet WhatsApp veya e-posta ile Bookoom'a (Sara) gider. Sara bunları yalnızca seviyeyi doğrulamak için kullanır ve test dönemi bitince siler.</li>
  <li><b>Silme:</b> "Verilerimi sil" ile her şeyi bu telefondan silebilirsiniz; Sara'dan da silmesini isteyebilirsiniz.</li></ul></div>
  <label class="check" style="margin-top:12px"><input type="checkbox" id="ok"> Velisi olarak bu bilgileri okudum ve çocuğumun okuma kaydının yukarıdaki amaçla alınmasına onay veriyorum.</label>
  <p style="margin-top:12px"><button class="btn" id="go" disabled>Başlayalım</button></p></div>`;
  const ok = app.querySelector('#ok'), b = app.querySelector('#go');
  ok.onchange = () => b.disabled = !ok.checked;
  b.onclick = () => { S.consent = { at: new Date().toISOString() }; save(); go({ name: S.kids.length ? 'home' : 'kid' }); };
}

function home() {
  const kids = S.kids.map(k => {
    const chs = Object.values(S.checks).filter(c => c.kid === k.id).sort((a, b) => b.started.localeCompare(a.started));
    const last = chs[0]; const r = last && last.done ? result(last) : null;
    return `<div class="card"><div><h2 style="margin:0">${esc(k.name)}</h2><span class="mute sm">${k.grade}. sınıf${r ? ` · Seviye: <b>${FORMS[r.k].n} ${r.lo}–${r.hi}</b>` : ''}</span></div>
    <div class="row">${last && !last.done ? `<button class="btn" data-c="${last.id}">Kontrole devam et</button>` : `<button class="btn" data-new="${k.id}">Okuma kontrolü başlat</button>`}
    ${r ? `<button class="btn sec" data-r="${last.id}">Rapor</button>` : ''}</div></div>`;
  }).join('');
  app.innerHTML = `<h1>Çocuklarım</h1><div class="kids">${kids || '<p class="mute">Henüz çocuk eklenmedi.</p>'}</div>
  <p class="row"><button class="btn sec" id="add">+ Çocuk ekle</button></p>
  <div class="card"><h3>Nasıl çalışır?</h3><ol class="sm"><li>Sessiz bir yerde çocuğunuzla oturun (yaklaşık 15 dakika).</li><li>Çocuk okur, siz telefondan doğruları işaretlersiniz. Okuma sesli kaydedilir.</li><li>Sonuçta okuma seviyesi ve rapor çıkar. "Sara'ya gönder" ile kayıtları paylaşın.</li></ol></div>
  <p><button class="btn warn" id="del">Verilerimi sil</button></p>`;
  app.querySelector('#add').onclick = () => go({ name: 'kid' });
  app.querySelectorAll('[data-new]').forEach(b => b.onclick = () => newCheck(b.dataset.new));
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => go({ name: 'check', id: b.dataset.c }));
  app.querySelectorAll('[data-r]').forEach(b => b.onclick = () => go({ name: 'report', id: b.dataset.r }));
}

function kidForm() {
  app.innerHTML = `<h1>Çocuk ekle</h1><div class="card stack">
  <div><label for="n">Adı veya takma adı</label><input type="text" id="n" autocomplete="off" maxlength="30"></div>
  <div><label for="g">Sınıfı</label><select id="g">${[1, 2, 3, 4, 5, 6, 7, 8].map(g => `<option value="${g}">${g}. sınıf</option>`).join('')}</select></div>
  <p class="sm mute">Soyadı, okul veya fotoğraf istemiyoruz.</p>
  <div class="row"><button class="btn" id="s">Kaydet</button><button class="btn sec" id="c">Vazgeç</button></div></div>`;
  app.querySelector('#s').onclick = () => {
    const n = app.querySelector('#n').value.trim(); if (!n) { app.querySelector('#n').focus(); return; }
    S.kids.push({ id: uid(), name: n, grade: +app.querySelector('#g').value }); save(); go({ name: 'home' });
  };
  app.querySelector('#c').onclick = () => go({ name: 'home' });
}

function blankForm(k) {
  return { k, step: 'A', A: Array(20).fill(false), B: Array(10).fill(false), C: Array(10).fill(null), D: { err: [], min: null, done: false }, E: Array(5).fill(null) };
}
function newCheck(kidId) {
  const kid = S.kids.find(k => k.id === kidId), id = uid();
  S.checks[id] = { id, kid: kidId, started: new Date().toISOString(), forms: [blankForm(START(kid.grade))], F: {}, done: false };
  save(); go({ name: 'check', id });
}

function checkStep() {
  const ch = S.checks[view.id], kid = S.kids.find(k => k.id === ch.kid), fi = ch.forms.length - 1, f = ch.forms[fi], F = FORMS[f.k];
  const rk = p => `${ch.id}|${fi}|${f.k}|${p}`, rl = p => `${kid.name} · ${F.n} · ${p}`;
  const steps = [...PARTS, 'Sonuç'];
  const head = `<p class="mute sm" style="margin:0">${esc(kid.name)} · ${F.n} formu (${F.g}) · form ${fi + 1}/3 en fazla</p>
  <ul class="steps">${steps.map(s => `<li class="${s === f.step ? 'on' : steps.indexOf(s) < steps.indexOf(f.step) ? 'done' : ''}">${s === 'Sonuç' ? s : s + '. ' + PART_NAME[s]}</li>`).join('')}</ul>`;
  const nav = (back, next, label = 'Devam') => `<div class="row" style="margin-top:14px">${back ? `<button class="btn sec" data-go="${back}">Geri</button>` : ''}<button class="btn" data-go="${next}">${label}</button></div>`;
  let body = '';
  if (f.step === 'A' || f.step === 'B') {
    const list = f.step === 'A' ? WORDS[f.k].real : WORDS[f.k].non, arr = f[f.step];
    body = `<div class="card"><h2>${f.step}. ${PART_NAME[f.step]}</h2>
    <p class="sm">${f.step === 'A' ? 'Çocuk kelimeleri sırayla sesli okusun.' : 'Çocuğa söyleyin: "Bunlar gerçek kelime değil, sadece oku."'} <b>Doğru okuduğu kelimelere dokunun.</b> Çocuk kelimeleri bu ekrandan veya <a href="child.html?f=${f.k}&p=${f.step}" target="_blank">çocuk ekranından</a> okuyabilir. Düzeltmeyin, ipucu vermeyin. Art arda 5 hata olursa bölümü bitirin.</p>
    <div data-rec="${rk(f.step)}" data-label="${esc(rl(f.step))}"></div>
    <div class="grid big">${list.map((w, i) => `<button class="tick" data-t="${i}" aria-pressed="${arr[i]}">${esc(w)}</button>`).join('')}</div>
    <p class="sm mute" style="margin-top:8px">Doğru: <b data-n>${arr.filter(Boolean).length}</b>/${list.length}</p>
    ${nav(f.step === 'B' ? 'A' : null, f.step === 'A' ? 'B' : 'C')}</div>`;
  } else if (f.step === 'C') {
    body = `<div class="card"><h2>C. Kelime bilgisi</h2><p class="sm">Kelimeyi siz sesli söyleyin ve sorun: <b>"Bu ne demek?"</b> 0 = bilmiyor, 1 = kısmen, 2 = tam.</p>
    <div class="voc">${F.v.map((w, i) => `<div class="vrow"><b>${esc(w)}</b><div class="pts">${[0, 1, 2].map(p => `<button data-c="${i}" data-p="${p}" aria-pressed="${f.C[i] === p}">${p}</button>`).join('')}</div></div>`).join('')}</div>
    ${nav('B', 'D')}</div>`;
  } else if (f.step === 'D') {
    const words = passWords(f.k), s = score(f);
    body = `<div class="card"><h2>D. Metin okuma</h2>
    <p class="sm">Çocuk metni bu ekrandan okusun, siz yanında olun. İsterseniz metni <a href="child.html?f=${f.k}&p=D" target="_blank">çocuk ekranında</a> ikinci bir cihazda açın. <b>"Başla"</b>ya basınca kayıt ve 1 dakikalık süre başlar. Çocuk okurken <b>yanlış okuduğu veya atladığı kelimeye dokunun</b>. Kendi düzelttiği hata sayılmaz.</p>
    <div class="row"><button class="btn" id="startD">${f.D.done ? 'Yeniden başla' : 'Başla'}</button><span class="timer" id="tm">1:00</span><button class="btn sec" id="endD" ${f.D.done ? 'disabled' : ''}>Bitti</button></div>
    <div id="ban" style="margin:10px 0"></div>
    <div data-rec="${rk('D')}" data-label="${esc(rl('D metin'))}" id="recD"></div>
    <div class="passage">${words.map((w, i) => `<button class="w${f.D.err.includes(i) ? ' err' : ''}${f.D.min === i ? ' min' : ''}" data-w="${i}">${esc(w)}</button>`).join(' ')}</div>
    <p class="sm mute" style="margin-top:8px">Hata: <b>${s.err}</b> · Doğruluk: <b>%${s.acc}</b>${s.dds != null ? ` · 1 dakikada doğru kelime (DDS): <b>${s.dds}</b>` : ''} · <button class="w" id="setMin" style="text-decoration:underline">1. dakika işaretini değiştir</button></p>
    ${nav('C', 'E')}</div>`;
  } else if (f.step === 'E') {
    body = `<div class="card"><h2>E. Anlama</h2><p class="sm">Metni kapatın. Soruları sırayla sorun, çocuğun cevabını kaydedin ve puan verin. Cevap anahtarı her sorunun altında.</p>
    <div data-rec="${rk('E')}" data-label="${esc(rl('E cevaplar'))}"></div>
    ${F.q.map(([q, max, key], i) => `<div class="q"><p style="margin:0 0 6px"><b>${i + 1}.</b> ${esc(q)} <span class="pill">${max} puan</span></p>
    <div class="pts">${Array.from({ length: max + 1 }, (_, p) => `<button data-e="${i}" data-p="${p}" aria-pressed="${f.E[i] === p}">${p}</button>`).join('')}</div>
    <p class="key">Anahtar: ${esc(key)}</p></div>`).join('')}
    ${nav('D', 'Sonuç', 'Sonucu gör')}</div>`;
  } else {
    const s = score(f), nx = nextForm(ch);
    const missing = f.E.some(x => x === null) || !f.D.done;
    body = `<div class="card"><h2>${F.n} formu: <span style="color:var(--${s.v === 'fit' ? 'grn' : s.v === 'easy' ? 'leaf' : 'red'})">${VTXT[s.v]}</span></h2>
    ${missing ? '<p class="banner">Bazı bölümler eksik (metin okuma veya anlama puanları). Sonuç bu yüzden yaklaşık.</p>' : ''}
    <p class="sm">Doğruluk %${s.acc} · Anlama ${s.E}/12 · Kelime okuma ${s.A}/20 · Uydurma ${s.B}/10 · Kelime bilgisi ${s.C}/20</p>
    <p class="sm mute">${s.v === 'easy' ? 'Doğruluk %97+ ve anlama 10+: bir üst form verilir.' : s.v === 'hard' ? 'Doğruluk %90 altı veya anlama 6 ve altı: bir alt form verilir.' : 'Doğruluk %90–96 veya anlama 7–9: çocuğun seviyesi bu formdur.'}</p>
    ${nx ? `<p><b>Sıradaki: ${FORMS[nx].n} formu.</b> Çocuk yorulduysa kısa bir mola verin. İsterseniz burada bitirip başka gün devam edebilirsiniz.</p>
    <div class="row"><button class="btn sec" data-go="E">Geri</button><button class="btn" id="nextF">${FORMS[nx].n} formuna geç</button><button class="btn sec" id="fin">Burada bitir</button></div>`
      : `<div class="row"><button class="btn sec" data-go="E">Geri</button><button class="btn" id="fin">Kontrolü bitir</button></div>`}</div>`;
  }
  app.innerHTML = head + body;
  // handlers
  app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { if (active) active.stop(); f.step = b.dataset.go; save(); render(); window.scrollTo(0, 0); });
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const a = f[f.step], i = +b.dataset.t; a[i] = !a[i]; b.setAttribute('aria-pressed', a[i]); app.querySelector('[data-n]').textContent = a.filter(Boolean).length; save(); });
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { f.C[+b.dataset.c] = +b.dataset.p; save(); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  app.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { f.E[+b.dataset.e] = +b.dataset.p; save(); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  if (f.step === 'D') dHandlers(ch, f);
  const nb = app.querySelector('#nextF'); if (nb) nb.onclick = () => { ch.forms.push(blankForm(nextForm(ch))); save(); render(); window.scrollTo(0, 0); };
  const fb = app.querySelector('#fin'); if (fb) fb.onclick = () => go({ name: 'check', id: ch.id, obs: true });
}

let dTimer = null, minMode = false, dStart = 0;
function dHandlers(ch, f) {
  const tm = app.querySelector('#tm'), ban = app.querySelector('#ban');
  const stopTimer = () => { clearInterval(dTimer); dTimer = null; };
  app.querySelector('#startD').onclick = async () => {
    f.D = { err: [], min: null, done: false }; save();
    app.querySelectorAll('.w[data-w]').forEach(w => w.classList.remove('err', 'min'));
    const recEl = app.querySelector('#recD'); if (recEl._rec) await recEl._rec.start();
    stopTimer(); const t0 = Date.now(); dStart = t0; minMode = false; ban.innerHTML = '';
    app.querySelector('#endD').disabled = false;
    dTimer = setInterval(() => {
      const left = Math.max(0, 60 - Math.floor((Date.now() - t0) / 1000));
      tm.textContent = '0:' + String(left).padStart(2, '0');
      if (left === 0) { stopTimer(); minMode = true; if (navigator.vibrate) navigator.vibrate(300); ban.innerHTML = '<div class="banner">1 dakika doldu. Çocuğun o anda okuduğu kelimeye dokunun. Çocuk metni bitirsin, sonra "Bitti"ye basın.</div>'; }
    }, 250);
  };
  app.querySelector('#endD').onclick = () => {
    stopTimer(); const recEl = app.querySelector('#recD'); if (recEl._rec) recEl._rec.stop();
    if (dStart) f.D.secs = Math.round((Date.now() - dStart) / 1000); dStart = 0;
    f.D.done = true; save(); setTimeout(render, 300);
  };
  app.querySelector('#setMin').onclick = () => { minMode = true; ban.innerHTML = '<div class="banner">1. dakikanın sonunda okunan kelimeye dokunun.</div>'; };
  app.querySelectorAll('.w[data-w]').forEach(b => b.onclick = () => {
    const i = +b.dataset.w;
    if (minMode) { f.D.min = i; minMode = false; app.querySelectorAll('.w.min').forEach(x => x.classList.remove('min')); b.classList.add('min'); ban.innerHTML = ''; save(); return; }
    const k = f.D.err.indexOf(i); if (k >= 0) f.D.err.splice(k, 1); else f.D.err.push(i);
    b.classList.toggle('err', k < 0); save();
  });
}

function obsForm(ch) {
  if (active) active.stop();
  const o = ch.F || {};
  app.innerHTML = `<h1>Son birkaç soru</h1><div class="card stack"><p class="sm mute">F. Ebeveyn gözlemi: puanlanmaz, önerileri kişiselleştirir.</p>
  <div><label for="m">Günde kaç dakika okuyor?</label><select id="m">${['', '0–10', '10–20', '20–30', '30+'].map(x => `<option ${o.min === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
  <div><label for="a">Tek başına okur mu?</label><select id="a">${['', 'evet', 'bazen', 'hayır'].map(x => `<option ${o.alone === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
  <div><label for="l">Okumayı ne kadar sever? (1–5)</label><select id="l">${['', '1', '2', '3', '4', '5'].map(x => `<option ${o.like === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
  <div><label for="t">Sevdiği konular</label><input type="text" id="t" value="${esc(o.topics)}" placeholder="hayvanlar, uzay, macera…"></div>
  <div><label for="x">Eklemek istediğiniz bir not</label><textarea id="x" rows="3">${esc(o.note)}</textarea></div>
  <button class="btn" id="s">Raporu göster</button></div>`;
  app.querySelector('#s').onclick = () => {
    ch.F = { min: app.querySelector('#m').value, alone: app.querySelector('#a').value, like: app.querySelector('#l').value, topics: app.querySelector('#t').value.trim(), note: app.querySelector('#x').value.trim() };
    ch.done = true; ch.finished = new Date().toISOString(); save(); go({ name: 'report', id: ch.id });
  };
}

function report() {
  const ch = S.checks[view.id], kid = S.kids.find(k => k.id === ch.kid), r = result(ch), s = r.base.s;
  const tgt = DDS_TARGET[kid.grade] || 120;
  const m = [['A. Kelime okuma', `${s.A}/20`, s.A / 20, color('A', s)], ['B. Uydurma kelime', `${s.B}/10`, s.B / 10, color('B', s)], ['C. Kelime bilgisi', `${s.C}/20`, s.C / 20, color('C', s)], ['D. Doğruluk', `%${s.acc}`, s.acc / 100, color('D', s)], ['E. Anlama', `${s.E}/12`, s.E / 12, color('E', s)]];
  const dec = (s.A / 20 + s.B / 10 + s.acc / 100) / 3, lang = (s.C / 20 + s.E / 12) / 2;
  const verdict = dec >= .5 && lang >= .5 ? 'Kelimeleri iyi çözüyor ve okuduğunu anlıyor.' : dec >= .5 ? 'Kelimeleri iyi çözüyor; anlama ve kelime bilgisinde desteğe ihtiyacı var.' : lang >= .5 ? 'Okuduğunu anlıyor; kelime çözmede desteğe ihtiyacı var.' : 'Hem kelime çözmede hem anlamada desteğe ihtiyacı var.';
  const tips = [];
  if (lang < .5) tips.push('<b>Okuduktan sonra anlattırın:</b> her bölümden sonra "Kim, ne yaptı, neden?" diye sorun.');
  if (s.C < 15) tips.push('<b>Yeni kelimeler:</b> okurken 2–3 yeni kelimeyi konuşun, kendi cümlesinde kullansın.');
  if (s.B < 8) tips.push('<b>Ses-harf oyunu:</b> uydurma kelimeleri heceleyerek okuma oyunu oynayın.');
  if (s.acc < 97) tips.push('<b>Tekrarlı okuma:</b> kısa bir sayfayı 2–3 kez birlikte okuyun.');
  if (!tips.length) tips.push('<b>Okumaya devam:</b> seviyesine uygun, sevdiği konularda kitaplar seçin.');
  app.innerHTML = `<h1>${esc(kid.name)} için okuma raporu</h1>
  <div class="card"><p class="mute sm" style="margin:0">Başlangıç kitap seviyesi${r.sure ? '' : ' (geçici)'}</p>
  <div class="level">${FORMS[r.k].n} ${r.lo}–${r.hi}</div>
  <p class="sm" style="margin-top:8px">${esc(r.note)} Anlama yükü: <span class="pill">${r.load}</span> kitaplar.</p>
  <p class="sm"><b>${verdict}</b></p>
  ${m.map(([n, v, p, c]) => `<div class="meter"><span>${n}</span><div class="bar"><i style="width:${Math.round(p * 100)}%;background:var(--${c})"></i></div><span style="text-align:right">${v}</span></div>`).join('')}
  ${s.dds != null ? `<p class="sm mute">1 dakikada doğru kelime: ${s.dds} (${kid.grade}. sınıf için geçici hedef ${tgt})</p>` : ''}</div>
  <div class="card"><h3>Uygulanan formlar</h3><div class="trail">${ch.forms.map((f, i) => { const x = score(f); return `<div><b>${i + 1}. ${FORMS[f.k].n}</b> · ${VTXT[x.v]} · doğruluk %${x.acc}, anlama ${x.E}/12</div>`; }).join('')}</div></div>
  <div class="card"><h3>Ebeveyn için bu ay</h3><ul class="sm">${tips.map(t => `<li>${t}</li>`).join('')}</ul>
  <p class="sm mute">Kitap önerileri bir sonraki sürümde bu ekranda olacak. Sara, kaydı dinledikten sonra seviyeyi doğrulayacak.</p></div>
  <div class="row"><button class="btn" id="send">Sara'ya gönder</button><button class="btn sec" id="h">Ana sayfa</button></div>
  <p class="sm mute" style="margin-top:12px">Tarama sonucudur, tanı değildir. Eşikler geçicidir.</p>`;
  app.querySelector('#send').onclick = () => go({ name: 'send', id: ch.id });
  app.querySelector('#h').onclick = () => go({ name: 'home' });
}

function summary(ch) {
  const kid = S.kids.find(k => k.id === ch.kid), r = result(ch);
  const L = [`Bookoom okuma kontrolü — ${kid.name}, ${kid.grade}. sınıf`, `Tarih: ${new Date(ch.started).toLocaleDateString('tr-TR')}`, `Seviye${r.sure ? '' : ' (geçici)'}: ${FORMS[r.k].n} ${r.lo}–${r.hi} · anlama yükü ${r.load}`, ''];
  ch.forms.forEach((f, i) => {
    const s = score(f), w = passWords(f.k);
    L.push(`${i + 1}. ${FORMS[f.k].n} formu: ${VTXT[s.v]}`);
    L.push(`A ${s.A}/20 · B ${s.B}/10 · C ${s.C}/20 · D doğruluk %${s.acc}${s.dds != null ? `, DDS ${s.dds}` : ''} · E ${s.E}/12 (çıkarım ${s.inf}/6)`);
    const missA = WORDS[f.k].real.filter((_, j) => !f.A[j]), missB = WORDS[f.k].non.filter((_, j) => !f.B[j]);
    if (missA.length) L.push(`A hatalar: ${missA.join(', ')}`);
    if (missB.length) L.push(`B hatalar: ${missB.join(', ')}`);
    if (f.D.err.length) L.push(`D hatalı kelimeler: ${f.D.err.sort((a, b) => a - b).map(j => w[j]).join(', ')}`);
    L.push(`C puanları: ${FORMS[f.k].v.map((v, j) => `${v} ${f.C[j] ?? '-'}`).join(', ')}`);
    L.push(`E puanları: ${f.E.map(x => x ?? '-').join(', ')}`, '');
  });
  const o = ch.F || {};
  L.push(`Gözlem: günde ${o.min || '-'} dk · tek başına: ${o.alone || '-'} · sever: ${o.like || '-'}/5 · konular: ${o.topics || '-'}`);
  if (o.note) L.push(`Not: ${o.note}`);
  return L.join('\n');
}
async function recFiles(ch) {
  const kid = S.kids.find(k => k.id === ch.kid), keys = (await recKeys()).filter(k => String(k).startsWith(ch.id + '|'));
  const out = [];
  for (const k of keys) {
    const b = await recGet(k); if (!b) continue;
    const [, fi, form, part] = String(k).split('|');
    const ext = (b.type || '').includes('mp4') || (b.type || '').includes('aac') ? 'm4a' : (b.type || '').includes('ogg') ? 'ogg' : 'webm';
    out.push(new File([b], `${kid.name}-${+fi + 1}-${form}-${part}.${ext}`.replace(/\s+/g, '_'), { type: b.type || 'audio/webm' }));
  }
  return out;
}
async function send() {
  const ch = S.checks[view.id], txt = summary(ch), files = await recFiles(ch);
  const sumFile = new File([txt], 'bookoom-ozet.txt', { type: 'text/plain' });
  const all = [sumFile, ...files];
  const canFiles = navigator.canShare && navigator.canShare({ files: all });
  app.innerHTML = `<h1>Sara'ya gönder</h1><div class="card">
  <p>${files.length} ses kaydı ve bir özet hazır.</p>
  ${canFiles ? `<p><button class="btn" id="share">Paylaş (WhatsApp veya e-posta)</button></p><p class="sm mute">Açılan listeden WhatsApp'ı seçip Sara'ya gönderin.</p>` :
      `<p class="sm">Bu tarayıcı dosya paylaşmayı desteklemiyor. Dosyaları indirin, sonra WhatsApp'ta Sara'ya ekleyin.</p>
  <ul class="sm">${all.map((f, i) => `<li><a href="${URL.createObjectURL(f)}" download="${esc(f.name)}">${esc(f.name)}</a></li>`).join('')}</ul>`}
  <h3 style="margin-top:12px">Özet</h3><textarea rows="10" readonly style="font-size:13px">${esc(txt)}</textarea>
  <p class="row" style="margin-top:8px"><button class="btn sec" id="copy">Özeti kopyala</button><button class="btn sec" id="back">Rapora dön</button></p><p id="msg" class="sm mute"></p></div>`;
  const msg = app.querySelector('#msg');
  const sb = app.querySelector('#share'); if (sb) sb.onclick = async () => { try { await navigator.share({ files: all, title: 'Bookoom okuma kontrolü', text: txt.split('\n')[0] }); msg.textContent = 'Paylaşım ekranı açıldı.'; } catch (e) { msg.textContent = 'Paylaşım iptal edildi veya açılamadı.'; } };
  app.querySelector('#copy').onclick = async () => { try { await navigator.clipboard.writeText(txt); msg.textContent = 'Özet kopyalandı.'; } catch (e) { msg.textContent = 'Kopyalanamadı; metni seçip kopyalayın.'; } };
  app.querySelector('#back').onclick = () => go({ name: 'report', id: ch.id });
}

// delete confirm (inline override of home button)
const _home = home;
home = function () {
  _home();
  app.querySelector('#del').onclick = () => {
    const c = app.querySelector('#del').parentNode;
    c.innerHTML = `<span class="sm">Tüm çocuklar, puanlar ve ses kayıtları bu telefondan silinecek. Geri alınamaz.</span> <button class="btn warn" id="yes">Evet, sil</button> <button class="btn sec" id="no">Vazgeç</button>`;
    c.querySelector('#yes').onclick = async () => { await recClear(); localStorage.removeItem(KEY); S = { consent: null, kids: [], checks: {} }; go({ name: 'home' }); };
    c.querySelector('#no').onclick = () => render();
  };
};

// observation step routing
const _check = checkStep;
checkStep = function () { if (view.obs) return obsForm(S.checks[view.id]); _check(); };

render();
}
