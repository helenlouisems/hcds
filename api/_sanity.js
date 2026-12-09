// Leitura do Sanity (projeto w56rlah1) e conversão do texto (Portable Text) para HTML.
export const PROJECT_ID = process.env.SANITY_PROJECT_ID || 'w56rlah1';
export const DATASET = process.env.SANITY_DATASET || 'production';
const API = '2025-02-19';

export async function query(groq, params = {}) {
  const url = new URL(`https://${PROJECT_ID}.apicdn.sanity.io/v${API}/data/query/${DATASET}`);
  url.searchParams.set('query', groq);
  for (const [k, v] of Object.entries(params)) url.searchParams.set('$' + k, JSON.stringify(v));
  const headers = {};
  if (process.env.SANITY_READ_TOKEN) headers.Authorization = 'Bearer ' + process.env.SANITY_READ_TOKEN;
  const r = await fetch(url, {headers});
  if (!r.ok) throw new Error('Sanity ' + r.status);
  const j = await r.json();
  return j.result;
}

export const POST_FIELDS = `titulo, "slug": slug.current, resumo, publicadoEm, leitura, seo,
  "categoria": categoria->titulo, "cor": categoria->cor,
  "capa": capa.asset->url, "alt": capa.alt`;

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

export const dataBR = (iso) => {
  try { return new Date(iso).toLocaleDateString('pt-BR', {day: '2-digit', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo'}); } catch { return ''; }
};

function imageUrl(ref) {
  // image-<id>-<w>x<h>-<ext>
  const m = /^image-([a-f0-9]+)-(\d+x\d+)-(\w+)$/.exec(ref || '');
  if (!m) return '';
  return `https://cdn.sanity.io/images/${PROJECT_ID}/${DATASET}/${m[1]}-${m[2]}.${m[3]}`;
}

function spans(block) {
  const defs = Object.fromEntries((block.markDefs || []).map((d) => [d._key, d]));
  return (block.children || []).map((c) => {
    let t = esc(c.text).replace(/\n/g, '<br>');
    for (const m of c.marks || []) {
      if (m === 'strong') t = `<strong>${t}</strong>`;
      else if (m === 'em') t = `<em>${t}</em>`;
      else if (defs[m] && defs[m]._type === 'link') {
        const href = esc(defs[m].href || '#');
        const ext = /^https?:/.test(defs[m].href || '') && !/hcdstudio\.com\.br/.test(defs[m].href);
        t = `<a href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
      }
    }
    return t;
  }).join('');
}

export function portableText(blocks = []) {
  let html = '', list = null;
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const b of blocks) {
    if (b._type === 'block' && b.listItem) {
      const tag = b.listItem === 'number' ? 'ol' : 'ul';
      if (list !== tag) { close(); html += `<${tag}>`; list = tag; }
      html += `<li>${spans(b)}</li>`;
      continue;
    }
    close();
    if (b._type === 'block') {
      const s = b.style || 'normal';
      const tag = s === 'h2' ? 'h2' : s === 'h3' ? 'h3' : s === 'blockquote' ? 'blockquote' : 'p';
      html += `<${tag}>${spans(b)}</${tag}>`;
    } else if (b._type === 'image' && b.asset) {
      const src = imageUrl(b.asset._ref);
      if (src) html += `<figure><img src="${src}?w=1200&auto=format" alt="${esc(b.alt)}" loading="lazy">${b.legenda ? `<figcaption class="mono">${esc(b.legenda)}</figcaption>` : ''}</figure>`;
    }
  }
  close();
  return html;
}
