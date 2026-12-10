// /blog (lista) e /blog/:slug (texto) · páginas do The Growth Edit geradas a partir do Sanity
import {layout} from './_layout.js';
import {query, POST_FIELDS, portableText, sumario, esc, dataBR} from './_sanity.js';

const BLOG_CSS = `<style>
.b-hero{background:var(--pap);border-bottom:1px solid var(--black)}
.b-hero .wrap{padding-block:88px 64px}
.b-hero h1{margin-top:16px;font:clamp(48px,7vw,104px)/.95 var(--disp);color:var(--wine)}
.b-list{padding-block:72px 112px}
.posts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:28px}
.post{display:flex!important;flex-direction:column;background:var(--off)}
.post .img{aspect-ratio:3/2;border-bottom:1px solid var(--black);background:var(--lav);overflow:hidden}
.post .img img{width:100%;height:100%;object-fit:cover;transition:transform .6s var(--ease)}
.post:hover .img img{transform:scale(1.04)}
.post .bd{display:flex;flex-direction:column;gap:14px;padding:24px 24px 28px;flex:1}
.post h2{font:26px/1.2 var(--tit);color:var(--wine)}
.post .meta{margin-top:auto;padding-top:8px}
.vazio{border:1px dashed var(--wine);padding:48px;text-align:center;color:var(--wine)}
.art-h{background:var(--pap);border-bottom:1px solid var(--black)}
.art-h .wrap{max-width:860px;padding-block:72px 56px}
.art-h h1{margin-top:20px;font:clamp(36px,5vw,64px)/1.08 var(--tit);color:var(--wine)}
.art-h .res{margin-top:20px;font-size:20px;line-height:1.5}
.art-h .meta{margin-top:28px;color:var(--dark)}
.capa{max-width:1080px;margin:56px auto 0;padding-inline:32px}
.capa .frame{transform:rotate(-.6deg)}
.capa img{width:100%;height:auto}
.texto{max-width:720px;margin:0 auto;padding:64px 32px 112px;font-size:19px;line-height:1.7;color:var(--ink)}
.texto>*+*{margin-top:1.1em}
.texto h2{margin-top:1.8em;font:34px/1.15 var(--tit);color:var(--wine)}
.texto h3{margin-top:1.5em;font:26px/1.2 var(--tit);color:var(--wine)}
.texto blockquote{border-left:4px solid var(--orange);padding:4px 0 4px 24px;font:26px/1.35 var(--tit);color:var(--wine)}
.texto a{color:var(--wine);text-underline-offset:3px}
.texto ul,.texto ol{padding-left:24px}
.texto li+li{margin-top:.4em}
.texto figure img{border:1px solid var(--black)}
.texto figcaption{margin-top:8px;color:var(--dark)}
.fim{background:var(--rose);border-top:1px solid var(--black)}
.fim .wrap{display:flex;flex-wrap:wrap;gap:32px;justify-content:space-between;align-items:center;padding-block:72px}
.fim h2{font:clamp(32px,4vw,52px)/1.05 var(--disp);color:var(--wine)}
.fim .acoes{display:flex;flex-wrap:wrap;gap:20px;align-items:center}
.fim p.mono{margin-bottom:12px;color:var(--wine)}
.fim .sub{margin-top:14px;max-width:52ch;font-size:17px}
.toc{max-width:720px;margin:56px auto 0;padding-inline:32px}
.toc details{border:1px solid var(--black);background:var(--off);box-shadow:5px 5px 0 var(--rose)}
.toc summary{cursor:pointer;list-style:none;padding:16px 20px;font:700 12px/1 var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--wine);display:flex;justify-content:space-between}
.toc summary::-webkit-details-marker{display:none}
.toc summary::after{content:"+"}
.toc details[open] summary::after{content:"–"}
.toc ol{margin:0;padding:4px 20px 18px 40px;font-size:16px;line-height:1.5}
.toc li+li{margin-top:8px}
.toc a{color:var(--ink);text-underline-offset:3px}
.toc a:hover{color:var(--wine)}
.texto h2{scroll-margin-top:96px}
@media (max-width:640px){.texto{padding:48px 20px 88px;font-size:18px}.capa{padding-inline:16px;margin-top:40px}.toc{padding-inline:20px;margin-top:40px}.texto h2{font-size:28px}.texto blockquote{font-size:22px}.art-h .res{font-size:18px}}
.mais{background:var(--pap);border-top:1px solid var(--black)}
.mais .wrap{padding-block:72px 96px}
.mais h2{margin:12px 0 36px;font:clamp(30px,3.6vw,44px)/1.05 var(--disp);color:var(--wine)}
</style>
`;

function shell({title, desc, url, og, body, extra = ''}) {
  const vals = {title: esc(title), desc: esc(desc), url: esc(url), og: esc(og), extra, style: BLOG_CSS};
  // o modelo vem do Python: {nome} é um campo, {{ e }} são chaves literais
  const head = layout.head.replace(/\{\{|\}\}|\{(title|desc|url|og|extra|style)\}/g, (m, k) => (k ? vals[k] : m[0]));
  return head + layout.nav + body + layout.foot + '</body>\n</html>\n';
}

// para onde cada categoria leva: serviço da Hellou mais próximo do assunto
const SERVICOS = {
  marca: {kicker: 'Brand Strategy & Identity', h: 'Sua marca acompanhou o seu negócio?', sub: 'Estratégia, posicionamento e identidade visual para empresas que cresceram e precisam ser percebidas à altura.'},
  digital: {kicker: 'Brand & Digital Experience', h: 'Seu site trabalha por você?', sub: 'Sites, landing pages e experiências digitais que explicam, geram confiança e conduzem para o contato.'},
};
const SVC_POR_CAT = {'site-e-experiencia': 'digital', 'trafego-e-conversao': 'digital'};

function card(p) {
  const img = p.capa ? `<img src="${esc(p.capa)}?w=800&h=534&fit=crop&auto=format" width="800" height="534" alt="${esc(p.alt)}" loading="lazy">` : '';
  const tag = p.categoria ? `<span class="tag" style="align-self:flex-start;background:${esc(p.cor || '#F8B6B8')}">${esc(p.categoria)}</span>` : '';
  return `<a class="card post" href="/blog/${esc(p.slug)}" data-reveal><div class="img">${img}</div><div class="bd">${tag}<h2>${esc(p.titulo)}</h2><p>${esc(p.resumo)}</p><p class="meta mono">${dataBR(p.publicadoEm)}${p.leitura ? ' · ' + p.leitura + ' min de leitura' : ''}</p></div></a>`;
}

export default async function handler(req, res) {
  const slug = String(req.query.slug || '').replace(/[^a-z0-9-]/gi, '');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  try {
    if (!slug) {
      const posts = await query(`*[_type == "post" && defined(slug.current) && publicadoEm <= now()] | order(publicadoEm desc){${POST_FIELDS}}`);
      const list = posts && posts.length ? `<div class="posts">${posts.map(card).join('')}</div>` : `<div class="vazio"><p class="mono">Os primeiros textos estão sendo escritos ✶</p></div>`;
      const body = `<main id="conteudo"><section class="b-hero"><div class="wrap"><p class="mono kicker">Conteúdo · Blog da Hellou</p><h1>THE GROWTH EDIT</h1><p class="lead" style="margin-top:20px">Ideias sobre marca, site e crescimento, para ler antes de decidir o próximo passo.</p></div></section><section class="b-list"><div class="wrap">${list}</div></section></main>`;
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
      return res.status(200).send(shell({title: 'The Growth Edit · Blog da Hellou', desc: 'Textos sobre estratégia de marca, identidade visual e experiência digital para empresas em crescimento.', url: 'https://hcdstudio.com.br/blog', og: 'https://hcdstudio.com.br/img/og-hellou.jpg', body}));
    }
    const p = await query(`*[_type == "post" && slug.current == $slug && publicadoEm <= now()][0]{${POST_FIELDS}, corpo}`, {slug});
    if (!p) {
      res.setHeader('Cache-Control', 'public, s-maxage=60');
      const body = `<main id="conteudo"><section class="b-hero"><div class="wrap"><p class="mono kicker">Erro 404</p><h1>TEXTO NÃO ENCONTRADO</h1><p class="lead" style="margin-top:20px">Ele pode ter mudado de endereço. <a class="link" href="/blog">Ver todos os textos →</a></p></div></section></main>`;
      return res.status(404).send(shell({title: 'Texto não encontrado · Hellou', desc: 'Texto não encontrado.', url: 'https://hcdstudio.com.br/blog', og: 'https://hcdstudio.com.br/img/og-hellou.jpg', body}));
    }
    const url = `https://hcdstudio.com.br/blog/${p.slug}`;
    const og = p.capa ? `${p.capa}?w=1200&h=630&fit=crop&auto=format` : 'https://hcdstudio.com.br/img/og-hellou.jpg';
    const ld = `<script type="application/ld+json">${JSON.stringify({'@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.titulo, description: p.resumo, datePublished: p.publicadoEm, dateModified: p._updatedAt || p.publicadoEm, image: og, url, mainEntityOfPage: url, author: {'@type': 'Person', name: 'Helen Louise'}, publisher: {'@id': 'https://hcdstudio.com.br/#estudio'}}).replace(/</g, '\\u003c')}</script>\n`;
    const itens = sumario(p.corpo || []);
    const toc = itens.length >= 4 ? `<nav class="toc" aria-label="Sumário"><details${itens.length >= 6 ? '' : ' open'}><summary>Neste texto</summary><ol>${itens.map((i) => `<li><a href="#${i.id}">${esc(i.t.replace(/^\d+\.\s*/, ''))}</a></li>`).join('')}</ol></details></nav>` : '';
    const svc = SERVICOS[SVC_POR_CAT[p.catSlug] || 'marca'];
    // leia também: primeiro da mesma categoria, depois os mais recentes
    const rel = await query(`{
      "mesma": *[_type == "post" && defined(slug.current) && publicadoEm <= now() && slug.current != $slug && categoria._ref == $cat] | order(publicadoEm desc)[0...3]{${POST_FIELDS}},
      "outros": *[_type == "post" && defined(slug.current) && publicadoEm <= now() && slug.current != $slug && categoria._ref != $cat] | order(publicadoEm desc)[0...3]{${POST_FIELDS}}
    }`, {slug, cat: p.catId || ''}).catch(() => null);
    const lista = rel ? [...(rel.mesma || []), ...(rel.outros || [])].slice(0, 3) : [];
    const mais = lista.length ? `<section class="mais" aria-labelledby="h-mais"><div class="wrap"><p class="mono kicker">Continue lendo</p><h2 id="h-mais">LEIA TAMBÉM</h2><div class="posts">${lista.map(card).join('')}</div></div></section>` : '';
    const capa = p.capa ? `<div class="capa" data-reveal><div class="frame"><img src="${esc(p.capa)}?w=1600&auto=format" alt="${esc(p.alt)}"></div></div>` : '';
    const tag = p.categoria ? `<span class="tag" style="background:${esc(p.cor || '#F8B6B8')}">${esc(p.categoria)}</span>` : '';
    const body = `<main id="conteudo"><article><header class="art-h"><div class="wrap"><p class="mono"><a class="link" href="/blog">← The Growth Edit</a></p><div style="margin-top:24px">${tag}</div><h1>${esc(p.titulo)}</h1><p class="res">${esc(p.resumo)}</p><p class="meta mono">${dataBR(p.publicadoEm)}${p.leitura ? ' · ' + p.leitura + ' min de leitura' : ''} · Por Helen Louise</p></div></header>${capa}${toc}<div class="texto">${portableText(p.corpo)}</div></article>${mais}<section class="fim"><div class="wrap"><div><p class="mono">${esc(svc.kicker)}</p><h2>${esc(svc.h)}</h2><p class="sub">${esc(svc.sub)}</p></div><div class="acoes"><a class="btn" href="/#contato" data-hc="blog_cta_contato">Vamos conversar <span class="arr">→</span></a><a class="link" href="/#servicos" data-hc="blog_cta_servico">Ver o serviço <span class="arr">→</span></a></div></div></section></main>`;
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
    return res.status(200).send(shell({title: (p.seo || p.titulo) + ' · Hellou', desc: p.resumo || '', url, og, body, extra: ld}));
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    const body = `<main id="conteudo"><section class="b-hero"><div class="wrap"><p class="mono kicker">The Growth Edit</p><h1>VOLTAMOS JÁ</h1><p class="lead" style="margin-top:20px">Não conseguimos carregar os textos agora. Tente de novo em alguns minutos.</p></div></section></main>`;
    return res.status(503).send(shell({title: 'The Growth Edit · Hellou', desc: 'Blog da Hellou.', url: 'https://hcdstudio.com.br/blog', og: 'https://hcdstudio.com.br/img/og-hellou.jpg', body}));
  }
}
