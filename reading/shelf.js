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
