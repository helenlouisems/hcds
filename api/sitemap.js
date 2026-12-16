// /sitemap.xml · páginas fixas + textos publicados do The Growth Edit (Sanity)
import {query} from './_sanity.js';

const FIXAS = [
  ['https://hcdstudio.com.br/', '1.0'],
  ['https://hcdstudio.com.br/projetos/divina', '0.8'],
  ['https://hcdstudio.com.br/identidade-visual', '0.9'],
  ['https://hcdstudio.com.br/site-para-pequenas-empresas', '0.9'],
  ['https://hcdstudio.com.br/rebranding', '0.9'],
  ['https://hcdstudio.com.br/blog', '0.7'],
  ['https://hcdstudio.com.br/privacidade', '0.3'],
];

export default async function handler(req, res) {
  let posts = [];
  try {
    posts = (await query(`*[_type == "post" && defined(slug.current) && publicadoEm <= now()] | order(publicadoEm desc){"slug": slug.current, publicadoEm, _updatedAt}`)) || [];
  } catch (e) { /* sem o Sanity, segue só com as páginas fixas */ }
  const dia = (d) => String(d || '').slice(0, 10);
  const ultimo = posts.reduce((m, p) => (dia(p._updatedAt) > m ? dia(p._updatedAt) : m), '2026-12-10');
  const url = (loc, mod, pr) => `  <url><loc>${loc}</loc><lastmod>${mod}</lastmod><priority>${pr}</priority></url>`;
  const linhas = [
    ...FIXAS.map(([loc, pr]) => url(loc, loc.endsWith('/blog') ? ultimo : '2026-12-16', pr)),
    ...posts.map((p) => url(`https://hcdstudio.com.br/blog/${p.slug}`, dia(p._updatedAt || p.publicadoEm), '0.6')),
  ];
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${linhas.join('\n')}\n</urlset>\n`);
}
