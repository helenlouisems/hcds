// Compara o build (dist/) com o site publicado antes da migração (tag baseline-pre-astro).
// Uso: npm run build && npm run check:paridade
//
// Regras:
// - Arquivos ainda não migrados: igualdade byte a byte.
// - Páginas migradas para Astro (lista MIGRADAS): igualdade do HTML normalizado. Tags, atributos
//   (em qualquer ordem), textos, scripts, CSS e comentários precisam ser iguais. A única tolerância
//   é espaço em branco entre elementos de bloco (quebras de linha e indentação), que o navegador
//   ignora. Espaços junto de elementos em linha (a, span, b, img...) continuam sendo comparados.
// - Alterações aprovadas (scripts/alteracoes-aprovadas.json): um arquivo não migrado só pode
//   diferir da referência se houver uma entrada para o caminho exato, presa ao hash da referência
//   e ao hash exato da versão aprovada, com motivo e autorização. Qualquer outra versão reprova,
//   e entradas inválidas, duplicadas ou não utilizadas também reprovam.
//   Consulta (não grava nada): node scripts/paridade.mjs --propor <arquivo>
//   Só para testes: ALTERACOES_APROVADAS=<caminho> substitui o registro.
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync, statSync, existsSync} from 'node:fs';
import {join, relative} from 'node:path';
import {createHash} from 'node:crypto';

const BASE = process.env.BASELINE || 'baseline-pre-astro';
const DIST = 'dist';
// Páginas já convertidas para src/pages/*.astro (caminho igual no build e na referência)
const MIGRADAS = new Set(['projetos/divina.html', 'identidade-visual.html', 'site-para-pequenas-empresas.html', 'index.html', 'diagnostico.html']);
// O que não era servido como arquivo estático no site antigo (código, CMS, configuração)
const FORA = [/^api\//, /^cms\//, /^_arquivos-de-trabalho\//, /^\./, /^(package(-lock)?\.json|vercel\.json)$/];
// Novos no build que são esperados nesta fase
const NOVOS_OK = [/^fundacao\.html$/, /^_astro\//];

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const git = (...a) => execFileSync('git', a, {maxBuffer: 1 << 30});

/* ---------- alterações aprovadas ---------- */
const REGISTRO_PADRAO = 'scripts/alteracoes-aprovadas.json';
const REGISTRO = process.env.ALTERACOES_APROVADAS || REGISTRO_PADRAO;
const CAMPOS = ['arquivo', 'sha256_referencia', 'sha256_aprovado', 'motivo', 'autorizado_por', 'data', 'retirar_quando'];
const HASH = /^[0-9a-f]{64}$/;
// Caminho relativo à raiz do site (a mesma forma da lista MIGRADAS e do relatório), já na forma canônica
function caminhoValido(p) {
  if (typeof p !== 'string' || p === '' || p !== p.trim()) return 'caminho vazio ou com espaços nas pontas';
  if (p.normalize('NFC') !== p) return 'caminho fora da forma Unicode NFC';
  if (p.includes('\\')) return 'caminho com barra invertida';
  if (p.startsWith('/') || /^[a-zA-Z]:/.test(p)) return 'caminho absoluto';
  if (/[*?[\]{}]/.test(p)) return 'caminho com curinga';
  const partes = p.split('/');
  if (partes.some((x) => x === '' || x === '.' || x === '..')) return 'caminho com "//", "./", "../" ou barra no fim';
  return null;
}
// Três situações: inexistente na referência; existente mas excluído da comparação (FORA); elegível
function escopo(f, todosSet, elegiveisSet) {
  if (!todosSet.has(f)) return `arquivo não existe na referência ${BASE}`;
  if (!elegiveisSet.has(f)) return 'arquivo existe na referência, mas está fora do escopo da verificação (lista FORA)';
  return null;
}
function lerRegistro(todosSet, elegiveisSet) {
  const erros = [];
  let bruto;
  try { bruto = JSON.parse(readFileSync(REGISTRO, 'utf8')); } catch (e) { return {entradas: [], total: 0, erros: [`não foi possível ler ${REGISTRO}: ${e.message}`]}; }
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return {entradas: [], total: 0, erros: ['o registro deve ser um objeto {"alteracoes": [...]}']};
  const extras = Object.keys(bruto).filter((k) => k !== 'alteracoes');
  if (extras.length) erros.push(`propriedades desconhecidas no registro: ${extras.join(', ')}`);
  if (!Array.isArray(bruto.alteracoes)) return {entradas: [], total: 0, erros: [...erros, '"alteracoes" deve ser uma lista']};
  const entradas = [], chaves = new Map();
  bruto.alteracoes.forEach((e, i) => {
    const id = `entrada ${i + 1}`;
    if (!e || typeof e !== 'object' || Array.isArray(e)) { erros.push(`${id}: deve ser um objeto`); return; }
    const desconhecidas = Object.keys(e).filter((k) => !CAMPOS.includes(k));
    const faltam = CAMPOS.filter((k) => !(k in e));
    const ruins = CAMPOS.filter((k) => k in e && (typeof e[k] !== 'string' || e[k].trim() === ''));
    const probs = [];
    if (desconhecidas.length) probs.push(`propriedades desconhecidas: ${desconhecidas.join(', ')}`);
    if (faltam.length) probs.push(`faltam: ${faltam.join(', ')}`);
    if (ruins.length) probs.push(`devem ser texto não vazio: ${ruins.join(', ')}`);
    const exemplo = CAMPOS.filter((k) => typeof e[k] === 'string' && /^<.*>$/.test(e[k].trim()));
    if (exemplo.length) probs.push(`valores de exemplo não preenchidos: ${exemplo.join(', ')}`);
    if (!probs.length) {
      const c = caminhoValido(e.arquivo); if (c) probs.push(c);
      for (const k of ['sha256_referencia', 'sha256_aprovado']) if (!HASH.test(e[k])) probs.push(`${k} deve ter exatamente 64 caracteres hexadecimais minúsculos`);
      const dt = new Date(e.data + 'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e.data) || isNaN(dt) || dt.toISOString().slice(0, 10) !== e.data) probs.push('data deve estar no formato AAAA-MM-DD e ser válida');
    }
    if (probs.length) { erros.push(`${id} (${typeof e.arquivo === 'string' ? e.arquivo : '?'}): ${probs.join('; ')}`); return; }
    const chave = e.arquivo.normalize('NFC').toLowerCase(); // colisões em sistemas que não diferenciam maiúsculas
    if (chaves.has(chave)) { erros.push(`${id} (${e.arquivo}): duplica a entrada ${chaves.get(chave)} (mesmo caminho ou caminho equivalente)`); return; }
    chaves.set(chave, i + 1);
    if (MIGRADAS.has(e.arquivo)) { erros.push(`${id} (${e.arquivo}): página migrada usa a comparação normalizada; não aceita alteração aprovada`); return; }
    const esc = escopo(e.arquivo, todosSet, elegiveisSet);
    if (esc) { erros.push(`${id} (${e.arquivo}): ${esc}`); return; }
    if (e.sha256_aprovado === e.sha256_referencia) { erros.push(`${id} (${e.arquivo}): não utilizada, a versão aprovada é igual à referência`); return; }
    entradas.push({...e, n: i + 1});
  });
  return {entradas, total: bruto.alteracoes.length, erros};
}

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
const args = process.argv.slice(2);
if (args.length && !(args[0] === '--propor' && args.length === 2)) { console.error('Uso: node scripts/paridade.mjs  |  node scripts/paridade.mjs --propor <arquivo>'); process.exit(2); }
const erros = [];
for (const f of MIGRADAS) if (existsSync(join('public', f))) erros.push(`public/${f} ainda existe: a página migrada não pode ficar também em public/`);

const todosRef = git('ls-tree', '-r', '--name-only', BASE).toString().trim().split('\n');
const antigos = todosRef.filter((f) => !FORA.some((r) => r.test(f)));

if (args[0] === '--propor') { // só consulta: não grava nada e não altera o dist
  const f = args[1], c = caminhoValido(f);
  if (c) { console.error(`Caminho inválido: ${c}`); process.exit(2); }
  if (MIGRADAS.has(f)) { console.error(`${f} é página migrada: usa a comparação normalizada, não alteração aprovada.`); process.exit(2); }
  const esc = escopo(f, new Set(todosRef), new Set(antigos));
  if (esc) { console.error(`${f}: ${esc}.`); process.exit(2); }
  if (!existsSync(join(DIST, f))) { console.error(`${f} não existe no build (dist/).`); process.exit(2); }
  const antes = git('show', `${BASE}:${f}`), depois = readFileSync(join(DIST, f));
  console.log(`Arquivo: ${f}`);
  console.log(`Referência ${BASE}: ${antes.length} bytes, sha256 ${sha(antes)}`);
  console.log(`Build atual (dist/): ${depois.length} bytes, sha256 ${sha(depois)}`);
  console.log(`Diferença de tamanho: ${depois.length - antes.length >= 0 ? '+' : ''}${depois.length - antes.length} bytes`);
  if (sha(antes) === sha(depois)) { console.log('O build é idêntico à referência: não há o que aprovar.'); process.exit(0); }
  console.log('Proposta de entrada (não foi gravada; incluir no registro só depois de revisada e autorizada):');
  console.log(JSON.stringify({arquivo: f, sha256_referencia: sha(antes), sha256_aprovado: sha(depois), motivo: '<preencher>', autorizado_por: '<preencher>', data: '<AAAA-MM-DD>', retirar_quando: '<preencher>'}, null, 2));
  process.exit(0);
}
const registro = lerRegistro(new Set(todosRef), new Set(antigos));
const aprovacoes = new Map(registro.entradas.map((e) => [e.arquivo, e]));
const usadas = [];
const lista = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? lista(p) : [relative(DIST, p)]; });
const gerados = new Set(lista(DIST));

let iguais = 0; const alterados = [], faltando = [], migradas = [];
for (const f of antigos) {
  if (!gerados.has(f)) {
    faltando.push(f);
    const ap = aprovacoes.get(f);
    if (ap) registro.erros.push(`entrada ${ap.n} (${f}): não utilizada, o arquivo não está no build; revise ou retire a entrada`);
    continue;
  }
  const antes = git('show', `${BASE}:${f}`), depois = readFileSync(join(DIST, f));
  gerados.delete(f);
  if (MIGRADAS.has(f)) {
    const ta = tokens(antes.toString('utf8')), tb = tokens(depois.toString('utf8'));
    const d = diff(ta, tb);
    migradas.push({f, tokens: ta.length, byteIgual: sha(antes) === sha(depois), d});
  } else {
    const ap = aprovacoes.get(f), hDepois = sha(depois);
    if (sha(antes) === hDepois) { iguais++; if (ap) registro.erros.push(`entrada ${ap.n} (${f}): não utilizada, o build é idêntico à referência; retire a entrada`); }
    else if (!ap) alterados.push(f);
    else if (ap.sha256_referencia !== sha(antes)) { alterados.push(f); registro.erros.push(`entrada ${ap.n} (${f}): sha256_referencia não corresponde ao arquivo em ${BASE}; revise ou retire a entrada`); }
    else if (ap.sha256_aprovado !== hDepois) { alterados.push(f); registro.erros.push(`entrada ${ap.n} (${f}): o build não corresponde à versão aprovada (sha256 ${hDepois})`); }
    else usadas.push(ap);
  }
}
const naoMigradas = antigos.length - MIGRADAS.size;
const novos = [...gerados].filter((f) => !NOVOS_OK.some((r) => r.test(f)));
const esperados = [...gerados].filter((f) => NOVOS_OK.some((r) => r.test(f)));

console.log(`Referência: ${BASE} (${git('rev-parse', '--short', BASE + '^{commit}').toString().trim()})`);
console.log(`Não migrados, idênticos byte a byte: ${iguais}/${naoMigradas}`);
console.log(`Não migrados, alterados com aprovação: ${usadas.length}${usadas.map((e) => `\n  ${e.arquivo}: ${e.motivo} (autorizado por ${e.autorizado_por} em ${e.data}; retirar quando ${e.retirar_quando})`).join('')}`);
console.log(`Não migrados, alterados sem aprovação: ${alterados.length}${alterados.length ? '\n  ' + alterados.join('\n  ') : ''}`);
for (const p of migradas) {
  console.log(`Migrada ${p.f}: ${p.d.length ? `${p.d.length} DIFERENÇA(S) no HTML normalizado` : `HTML normalizado idêntico (${p.tokens} itens comparados)`}${p.byteIgual ? ', idêntica byte a byte' : ''}`);
  p.d.forEach((x) => console.log('  ' + corta(x)));
}
console.log(`Faltando no build: ${faltando.length}${faltando.length ? '\n  ' + faltando.join('\n  ') : ''}`);
console.log(`Novos esperados: ${esperados.length}${esperados.length ? '\n  ' + esperados.join('\n  ') : ''}`);
console.log(`Novos inesperados: ${novos.length}${novos.length ? '\n  ' + novos.join('\n  ') : ''}`);
console.log(`Registro de alterações aprovadas: ${REGISTRO}${REGISTRO !== REGISTRO_PADRAO ? ' (SUBSTITUÍDO por ALTERACOES_APROVADAS)' : ''}: ${registro.total === 0 ? 'lista vazia' : `${registro.total} entrada(s)`}`);
registro.erros.forEach((e) => console.log('ERRO no registro: ' + e));
erros.forEach((e) => console.log('ERRO: ' + e));
process.exit(alterados.length || faltando.length || novos.length || erros.length || registro.erros.length || migradas.some((p) => p.d.length) ? 1 : 0);
