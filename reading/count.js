// İsimsiz ziyaret sayacı: her cihaz günde en çok bir kez sayılır. ?ben=1 ile açılan cihaz (Sara'nınki) sayılmaz, ?ben=0 geri alır.
{
  const url = 'https://script.google.com/macros/s/AKfycbyz3cuRJV3z20RHIHJ621M0az2sO9HFqDWsoHhfqWauIkCoWypQsWQFdEVcvIuIjTgV/exec';
  try {
    const me = new URLSearchParams(location.search).get('ben');
    if (me === '1') { localStorage.setItem('bookoom.me', '1'); document.body.insertAdjacentHTML('afterbegin', '<p style="margin:0;padding:12px 16px;background:#1f6e44;color:#fff;font:600 15px system-ui,sans-serif;text-align:center">Bu cihaz artık ziyaretçi olarak sayılmayacak.</p>'); }
    if (me === '0') localStorage.removeItem('bookoom.me');
    const day = new Date().toLocaleDateString('sv-SE'), skip = localStorage.getItem('bookoom.me') || navigator.webdriver && !window.COUNT_TEST;
    if (!skip && localStorage.getItem('bookoom.visit') !== day) {
      let d = localStorage.getItem('bookoom.dev'); if (!d) { d = Math.random().toString(36).slice(2, 12); localStorage.setItem('bookoom.dev', d); }
      // Sayfa hızla değişirse iki kez sayılmasın diye önce işaretlenir; ulaşmazsa işaret kalkar.
      const undo = () => localStorage.removeItem('bookoom.visit'); localStorage.setItem('bookoom.visit', day);
      fetch(url + '?' + new URLSearchParams({ t: 'bookoom-pilot-2026', ev: 'ziyaret', d }), { keepalive: true }).then(r => r.json()).then(j => { if (!j.ev) undo(); }).catch(e => { if (document.visibilityState === 'visible' && !window.leaving) undo(); });
      addEventListener('pagehide', () => { window.leaving = true; });
    }
  } catch (e) {}
}
