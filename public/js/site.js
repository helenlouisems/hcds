/* Hellou · comportamento comum a todas as páginas */
(function () {
  var mark = window.hcMark = function (name, data) {
    data = data || {};
    var analise = !!(window.hcConsent && hcConsent.permitido('analytics'));
    try { if (analise && window.gtag) gtag('event', name, data); } catch (_) {}
    try { if (analise && window.clarity) { clarity('event', name); Object.keys(data).forEach(function (k) { clarity('set', k, String(data[k])); }); } } catch (_) {}
    try { if (analise && window.va) va('event', Object.assign({name: name}, data)); } catch (_) {}
  };
  /* Meta Pixel: IntencaoContato (evento personalizado) = o WhatsApp foi aberto. Não prova contato, por isso não usa os padrões Contact nem Lead.
     Só com consentimento de marketing e o Pixel carregado; sem fila: o que acontece antes do consentimento não é enviado depois.
     Devolve true quando o evento foi enviado. */
  var contato = window.hcContato = function (origem) {
    try {
      if (window.hcConsent && hcConsent.permitido('marketing') && typeof window.fbq === 'function') {
        fbq('trackCustom', 'IntencaoContato', {content_name: 'whatsapp', content_category: origem});
        return true;
      }
    } catch (_) {}
    return false;
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me"]');
    if (!a || a.dataset.form) return;
    var area = a.closest('section[id], header, footer');
    var local = area ? (area.id || area.tagName.toLowerCase()) : 'site';
    mark('clique_whatsapp', {local: local});
    contato(local);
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

  /* aviso de cookies (LGPD): escolhas, revogação e carregamento ficam em /js/consent.js */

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
