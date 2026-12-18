/* Hellou · consentimento de cookies (LGPD)
   Dois grupos independentes, cada um com a sua chave no navegador:
     hellou-analytics → Google Analytics 4 e Microsoft Clarity
     hellou-marketing → Meta Pixel
   Cada chave guarda {"v":"sim"|"nao","t":<data da escolha em ms>,"p":<versão do aviso>}.
   A escolha vale 12 meses. A chave antiga (hellou-cookies) nunca conta como consentimento:
   quem só tem ela vê o aviso de novo e nada opcional carrega até escolher. */
(function () {
  'use strict';
  var GA = 'G-2E3GCW7FXT', CLARITY = 'zl5tcz0uqs';
  var VERSAO = 2, VALIDADE = 365 * 864e5; // 12 meses
  /* VERSAO 2 (dez/2026): o aviso passou a incluir o Vercel Web Analytics na análise e a descrever o Meta Pixel só como medição.
     Mudança relevante nas ferramentas ou finalidades = aumentar VERSAO: escolhas de versões anteriores deixam de valer. */
  var CHAVE = {analytics: 'hellou-analytics', marketing: 'hellou-marketing'};
  var ANTIGA = 'hellou-cookies';
  var COOKIES = {
    analytics: /^(_ga(_.+)?|_gid|_gat(_.+)?|_clck|_clsk)$/,
    marketing: /^(_fbp|_fbc)$/
  };
  var script = document.currentScript;
  var soGestao = !!(script && script.hasAttribute('data-apenas-gestao')); // página de privacidade: só gerencia, nunca carrega
  var memoria = {}; // usado só se o navegador bloquear o localStorage (a escolha vale até fechar a página)
  var LS = (function () { try { var k = '__hc'; localStorage.setItem(k, k); localStorage.removeItem(k); return localStorage; } catch (_) { return null; } })();
  var carregado = {analytics: false, marketing: false};
  var ligado = {analytics: false, marketing: false};

  /* ---------- armazenamento ---------- */
  function ler(k) { if (LS) { try { return LS.getItem(k); } catch (_) { return null; } } return memoria[k] || null; }
  function gravar(k, v) { if (LS) { try { LS.setItem(k, v); return; } catch (_) {} } memoria[k] = v; }
  function apagar(k) { delete memoria[k]; if (LS) { try { LS.removeItem(k); } catch (_) {} } }

  function registro(g) {
    var r; try { r = JSON.parse(ler(CHAVE[g])); } catch (_) { return null; }
    if (!r || r.p !== VERSAO || (r.v !== 'sim' && r.v !== 'nao') || typeof r.t !== 'number') return null;
    var agora = Date.now();
    if (agora - r.t > VALIDADE || r.t - agora > 864e5) return null; // vencida ou com data no futuro
    return r;
  }
  function decidido() { return !!(registro('analytics') && registro('marketing')); }
  function permitido(g) { return decidido() && registro(g).v === 'sim'; }

  /* ---------- cookies opcionais: apaga em todos os domínios e caminhos possíveis ---------- */
  function apagarCookies(g) {
    var nomes = document.cookie.split(';').map(function (c) { return c.split('=')[0].trim(); })
      .filter(function (n) { return COOKIES[g].test(n); });
    if (!nomes.length) return;
    var partes = location.hostname.split('.'), dominios = [''];
    for (var i = 0; i < partes.length - 1; i++) { var d = partes.slice(i).join('.'); dominios.push(';domain=' + d, ';domain=.' + d); }
    var caminhos = ['/'], atual = '';
    location.pathname.split('/').filter(Boolean).forEach(function (s) { atual += '/' + s; caminhos.push(atual, atual + '/'); });
    nomes.forEach(function (n) { caminhos.forEach(function (p) { dominios.forEach(function (d) {
      document.cookie = n + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;max-age=0;path=' + p + d;
    }); }); });
  }

  /* ---------- tráfego interno da Helen (?interno=1 / ?interno=0), como antes ---------- */
  var interno = false;
  try {
    var q = new URLSearchParams(location.search).get('interno');
    if (q === '1') localStorage.setItem('hellou-interno', 'sim');
    if (q === '0') localStorage.removeItem('hellou-interno');
    interno = localStorage.getItem('hellou-interno') === 'sim';
  } catch (_) {}

  /* ---------- análise: Google Analytics 4 + Microsoft Clarity ---------- */
  function ligarAnalise() {
    if (ligado.analytics) return;
    ligado.analytics = true;
    window['ga-disable-' + GA] = false;
    if (!carregado.analytics) {
      carregado.analytics = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      gtag('consent', 'default', {analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'});
      gtag('js', new Date());
      gtag('config', GA, interno ? {traffic_type: 'internal'} : {});
      var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
      document.head.appendChild(s);
      (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",CLARITY);
    } else {
      gtag('consent', 'update', {analytics_storage: 'granted'});
    }
    window.clarity('consentv2', {ad_Storage: 'denied', analytics_Storage: 'granted'}); // retoma depois de uma revogação, sem carregar o script de novo
  }
  function desligarAnalise() {
    if (ligado.analytics) {
      window['ga-disable-' + GA] = true; // o GA para de enviar nesta página
      try { gtag('consent', 'update', {analytics_storage: 'denied'}); } catch (_) {}
      try { window.clarity('consentv2', {ad_Storage: 'denied', analytics_Storage: 'denied'}); } catch (_) {}
      try { window.clarity('consent', false); } catch (_) {} // apaga os cookies do Clarity e interrompe a gravação até um novo consentimento
    }
    ligado.analytics = false;
    apagarCookies('analytics');
  }

  /* ---------- publicidade: Meta Pixel ---------- */
  function ligarPublicidade() {
    if (ligado.marketing) return;
    ligado.marketing = true;
    if (!carregado.marketing) {
      carregado.marketing = true;
      /* Meta Pixel Code (código-base oficial) */
      !function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      fbq('consent', 'grant');
      fbq('set', 'autoConfig', false, '2707347273038744'); // sem eventos automáticos (ex.: SubscribedButtonClick): só o que a política descreve
      fbq('init', '2707347273038744');
      fbq('track', 'PageView');
      /* End Meta Pixel Code */
    } else {
      fbq('consent', 'grant'); // reautorizado na mesma página: não repete o PageView
    }
  }
  function desligarPublicidade() {
    if (ligado.marketing) { try { fbq('consent', 'revoke'); } catch (_) {} } // pausa qualquer envio novo
    ligado.marketing = false;
    apagarCookies('marketing');
  }

  var LIGA = {analytics: ligarAnalise, marketing: ligarPublicidade};
  var DESLIGA = {analytics: desligarAnalise, marketing: desligarPublicidade};

  /* ---------- aplica o estado salvo ---------- */
  function aviso() { var ck = document.getElementById('cookie'); if (ck) ck.hidden = decidido(); }
  function aplicar() {
    ['analytics', 'marketing'].forEach(function (g) {
      if (!permitido(g)) DESLIGA[g]();
      else if (!soGestao) LIGA[g]();
    });
    aviso();
  }
  function escolher(analise, publicidade) {
    var t = Date.now();
    gravar(CHAVE.analytics, JSON.stringify({v: analise ? 'sim' : 'nao', t: t, p: VERSAO}));
    gravar(CHAVE.marketing, JSON.stringify({v: publicidade ? 'sim' : 'nao', t: t, p: VERSAO}));
    apagar(ANTIGA);
    aplicar();
  }
  function revogar() {
    apagar(CHAVE.analytics); apagar(CHAVE.marketing); apagar(ANTIGA);
    aplicar();
  }

  window.hcConsent = Object.freeze({
    permitido: permitido, decidido: decidido, escolher: escolher, revogar: revogar,
    escolha: function () { var a = registro('analytics'), m = registro('marketing'); return a && m ? {analise: a.v === 'sim', publicidade: m.v === 'sim', em: a.t, ate: a.t + VALIDADE} : null; }
  });

  /* botões do aviso */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#cookie button[data-c]');
    if (!b) return;
    var c = b.getAttribute('data-c');
    if (c === 'todos') escolher(true, true);
    else if (c === 'analise') escolher(true, false);
    else if (c === 'nenhum') escolher(false, false);
  });
  /* outras abas mudaram a escolha */
  window.addEventListener('storage', function (e) {
    if (e.key === null || e.key === CHAVE.analytics || e.key === CHAVE.marketing || e.key === ANTIGA) aplicar();
  });
  /* volta pelo histórico (cache do navegador) e aba que fica aberta muito tempo */
  window.addEventListener('pageshow', function (e) { if (e.persisted) aplicar(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') aplicar(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aviso);

  aplicar();
})();
