// Compara o build (dist/) com o site publicado antes da migração (tag baseline-pre-astro).
// Uso: npm run build && npm run check:paridade
//
// Regras:
// - Arquivos ainda não migrados: igualdade byte a byte.
// - Páginas migradas para Astro (lista MIGRADAS): igualdade do HTML normalizado. Tags, atributos
//   (em qualquer ordem), textos, scripts, CSS e comentários precisam ser iguais. A única tolerância
//   é espaço em branco entre elementos de bloco (quebras de linha e indentação), que o navegador
//   ignora. Espaços junto de elementos em linha (a, span, b, img...) continuam sendo comparados.
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync, statSync, existsSync} from 'node:fs';
import {join, relative} from 'node:path';
import {createHash} from 'node:crypto';

const BASE = process.env.BASELINE || 'baseline-pre-astro';
const DIST = 'dist';
// Páginas já convertidas para src/pages/*.astro (caminho igual no build e na referência)
const MIGRADAS = new Set(['projetos/divina.html', 'identidade-visual.html', 'site-para-pequenas-empresas.html', 'index.html']);
// O que não era servido como arquivo estático no site antigo (código, CMS, configuração)
const FORA = [/^api\//, /^cms\//, /^_arquivos-de-trabalho\//, /^\./, /^(package(-lock)?\.json|vercel\.json)$/];
// Novos no build que são esperados nesta fase
const NOVOS_OK = [/^fundacao\.html$/, /^_astro\//];

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const git = (...a) => execFileSync('git', a, {maxBuffer: 1 << 30});

/* ---------- normalização de HTML (só para as páginas migradas) ---------- */
const BLOCO = new Set(('html head body title meta link script style base div section header footer main nav article aside ' +
  'ul ol li dl dt dd p h1 h2 h3 h4 h5 h6 figure figcaption form fieldset table thead tbody tr td th hr br noscript details summary').split(' '));
const ent = (s) => s.replace(/&(amp|lt|gt|quot|#39|#x27|nbsp);/g, (m, e) => ({amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#x27': "'", nbsp: '\u00a0'}[e]));
const espaco = (s) => s.replace(/[ \t\r\n\f]+/g, ' ');

function tag(raw) {
  const fecha = raw.startsWith('</');
  const nome = raw.match(/^<\/?([a-zA-Z][\w-]*)/)[1].toLowerCase();
  if (fecha) return {k: 'tag', nome, t: `</${nome}>`};
  const corpo = raw.replace(/^<[a-zA-Z][\w-]*/, '').replace(/\/?>$/, '');
  const attrs = [...corpo.matchAll(/([^\s=/>]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+)))?/g)]
    .map((m) => `${m[1].toLowerCase()}=${JSON.stringify(ent(m[3] ?? m[4] ?? m[5] ?? ''))}`).sort();
  return {k: 'tag', nome, t: `<${nome}${attrs.length ? ' ' + attrs.join(' ') : ''}>`};
}

function tokens(html) {
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?[a-zA-Z][^>]*>|[^<]+/gi;
  const out = [];
  for (const m of html.matchAll(re)) {
    const s = m[0];
    if (s.startsWith('<!--')) out.push({k: 'bloco', t: s});
    else if (/^<!doctype/i.test(s)) out.push({k: 'bloco', t: s.toLowerCase()});
    else if (m[1]) { // script/style: tag + conteúdo (espaços colapsados) + fechamento
      const abre = s.match(/^<[^>]*>/)[0], nome = m[1].toLowerCase();
      out.push(tag(abre), {k: 'texto', t: espaco(s.slice(abre.length, s.lastIndexOf('</'))).trim(), cru: true}, {k: 'tag', nome, t: `</${nome}>`});
    } else if (s.startsWith('<')) out.push(tag(s));
    else out.push({k: 'texto', t: ent(s)});
  }
  // espaço em branco: descarta só o que fica ao lado de elemento de bloco
  const ehBloco = (x) => !x || x.k === 'bloco' || (x.k === 'tag' && BLOCO.has(x.nome));
  const res = [];
  out.forEach((x, i) => {
    if (x.k !== 'texto' || x.cru) { if (!(x.cru && x.t === '')) res.push(x.t); return; }
    let t = espaco(x.t);
    if (ehBloco(out[i - 1])) t = t.replace(/^ /, '');
    if (ehBloco(out[i + 1])) t = t.replace(/ $/, '');
    if (t !== '') res.push(t === ' ' ? '␠' : t);
  });
  return res;
}

function diff(a, b) { // LCS: lista do que saiu (-) e entrou (+), com o vizinho anterior como contexto
  const n = a.length, m = b.length, L = Array.from({length: n + 1}, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const d = []; let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) d.push(`+ ${b[j]}   (depois de: ${b[j - 1] ?? 'início'})`), j++;
    else d.push(`- ${a[i]}   (depois de: ${a[i - 1] ?? 'início'})`), i++;
  }
  return d;
}
const corta = (s) => (s.length > 160 ? s.slice(0, 160) + '…' : s);

/* ---------- comparação ---------- */
if (!existsSync(DIST)) { console.error('Rode "npm run build" antes.'); process.exit(2); }
const erros = [];
for (const f of MIGRADAS) if (existsSync(join('public', f))) erros.push(`public/${f} ainda existe: a página migrada não pode ficar também em public/`);

const antigos = git('ls-tree', '-r', '--name-only', BASE).toString().trim().split('\n').filter((f) => !FORA.some((r) => r.test(f)));
const lista = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? lista(p) : [relative(DIST, p)]; });
const gerados = new Set(lista(DIST));

let iguais = 0; const alterados = [], faltando = [], migradas = [];
for (const f of antigos) {
  if (!gerados.has(f)) { faltando.push(f); continue; }
  const antes = git('show', `${BASE}:${f}`), depois = readFileSync(join(DIST, f));
  gerados.delete(f);
  if (MIGRADAS.has(f)) {
    const ta = tokens(antes.toString('utf8')), tb = tokens(depois.toString('utf8'));
    const d = diff(ta, tb);
    migradas.push({f, tokens: ta.length, byteIgual: sha(antes) === sha(depois), d});
  } else sha(antes) === sha(depois) ? iguais++ : alterados.push(f);
}
const naoMigradas = antigos.length - MIGRADAS.size;
const novos = [...gerados].filter((f) => !NOVOS_OK.some((r) => r.test(f)));
const esperados = [...gerados].filter((f) => NOVOS_OK.some((r) => r.test(f)));

console.log(`Referência: ${BASE} (${git('rev-parse', '--short', BASE + '^{commit}').toString().trim()})`);
console.log(`Não migrados, idênticos byte a byte: ${iguais}/${naoMigradas}`);
console.log(`Não migrados, alterados: ${alterados.length}${alterados.length ? '\n  ' + alterados.join('\n  ') : ''}`);
for (const p of migradas) {
  console.log(`Migrada ${p.f}: ${p.d.length ? `${p.d.length} DIFERENÇA(S) no HTML normalizado` : `HTML normalizado idêntico (${p.tokens} itens comparados)`}${p.byteIgual ? ', idêntica byte a byte' : ''}`);
  p.d.forEach((x) => console.log('  ' + corta(x)));
}
console.log(`Faltando no build: ${faltando.length}${faltando.length ? '\n  ' + faltando.join('\n  ') : ''}`);
console.log(`Novos esperados: ${esperados.length}${esperados.length ? '\n  ' + esperados.join('\n  ') : ''}`);
console.log(`Novos inesperados: ${novos.length}${novos.length ? '\n  ' + novos.join('\n  ') : ''}`);
erros.forEach((e) => console.log('ERRO: ' + e));
process.exit(alterados.length || faltando.length || novos.length || erros.length || migradas.some((p) => p.d.length) ? 1 : 0);
