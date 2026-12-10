/* Hellou · comportamento comum a todas as páginas */
(function () {
  var mark = window.hcMark = function (name, data) {
    data = data || {};
    try { if (window.gtag) gtag('event', name, data); } catch (_) {}
    try { if (window.clarity) { clarity('event', name); Object.keys(data).forEach(function (k) { clarity('set', k, String(data[k])); }); } } catch (_) {}
    try { if (window.va) va('event', Object.assign({name: name}, data)); } catch (_) {}
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me"]');
    if (!a || a.dataset.form) return;
    var area = a.closest('section[id], header, footer');
    mark('clique_whatsapp', {local: area ? (area.id || area.tagName.toLowerCase()) : 'site'});
  });

  /* menu no celular */
  var mb = document.querySelector('.menu-btn'), menu = document.getElementById('menu');
  if (mb && menu) {
    mb.addEventListener('click', function () { var o = mb.getAttribute('aria-expanded') !== 'true'; mb.setAttribute('aria-expanded', o); menu.classList.toggle('open', o); });
    var fecha = function () { mb.setAttribute('aria-expanded', 'false'); menu.classList.remove('open'); };
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) fecha(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) { fecha(); mb.focus(); } });
    document.addEventListener('click', function (e) { if (menu.classList.contains('open') && !e.target.closest('.nav')) fecha(); });
  }

  /* menu com sombra ao rolar */
  var nav = document.querySelector('.nav');
  if (nav) { var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 40); }; window.addEventListener('scroll', onScroll, {passive: true}); onScroll(); }

  /* aviso de cookies (LGPD) */
  var ck = document.getElementById('cookie');
  if (ck) {
    var choice = null; try { choice = localStorage.getItem('hellou-cookies'); } catch (_) {}
    if (!choice) ck.hidden = false;
    ck.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-c]'); if (!b) return;
      var v = b.dataset.c; try { localStorage.setItem('hellou-cookies', v); } catch (_) {}
      ck.hidden = true;
      if (v === 'sim') { try { gtag('consent', 'update', {analytics_storage: 'granted'}); } catch (_) {} try { hcClarity('zl5tcz0uqs'); } catch (_) {} }
    });
  }

  /* entrada suave ao rolar */
  var targets = document.querySelectorAll('[data-reveal]');
  targets.forEach(function (el) { el.classList.add('reveal'); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
    }, {threshold: 0.12, rootMargin: '0px 0px -40px 0px'});
    targets.forEach(function (el) { io.observe(el); });
  } else targets.forEach(function (el) { el.classList.add('on'); });
})();
