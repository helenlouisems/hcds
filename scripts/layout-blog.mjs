// Layout do blog: api/_layout.js é gerado a partir do BaseLayout (Nav, Footer, CookieBanner).
// A página src/pages/modelo-layout-blog.astro é renderizada pelo build com marcadores; este script a
// recorta em cabeçalho, menu e rodapé no formato que api/blog.js usa e a apaga de dist/.
//
// Uso:
//   node scripts/layout-blog.mjs --verificar   (padrão; roda no npm run build) só compara: se o
//                                              api/_layout.js versionado divergir, falha e não escreve nada.
//   node scripts/layout-blog.mjs --gerar       (npm run layout:blog) escreve api/_layout.js.
// Rodar depois de astro build. Ver docs/migracao-astro.md, "Layout do blog".
import {readFileSync, writeFileSync, rmSync, existsSync} from 'node:fs';

const MODELO = 'dist/modelo-layout-blog.html';
const ARTEFATO = 'api/_layout.js';
const SITE = 'https://hcdstudio.com.br/';
const CABECALHO = '// Gerado por scripts/layout-blog.mjs a partir do BaseLayout (npm run layout:blog). Não editar.\n';

function falha(msg) {
  console.error(`layout do blog: ${msg}`);
  process.exit(1);
}

const args = process.argv.slice(2);
const desconhecidos = args.filter((a) => a !== '--gerar' && a !== '--verificar');
if (desconhecidos.length || args.length > 1) falha(`argumentos inválidos: ${args.join(' ')} (use --verificar ou --gerar)`);
const modo = args[0] === '--gerar' ? 'gerar' : 'verificar';

// 1. Ler a página-modelo e apagá-la de dist/ antes de qualquer outra coisa, para que nunca seja publicada.
if (!existsSync(MODELO)) falha(`${MODELO} não existe. Rode astro build antes deste script.`);
const html = readFileSync(MODELO, 'utf8');
rmSync(MODELO);

// Substitui um trecho que precisa existir exatamente uma vez.
function trocaUma(texto, de, para, onde) {
  const n = texto.split(de).length - 1;
  if (n !== 1) falha(`âncora ${JSON.stringify(de)} aparece ${n} vez(es) em ${onde}; esperado 1. O BaseLayout mudou de estrutura?`);
  return texto.replace(de, () => para);
}
// Recorta de `inicio` (incluso) até o fim de `fim` (incluso); os dois precisam existir uma única vez.
function recorta(texto, inicio, fim, onde) {
  for (const a of [inicio, fim]) {
    const n = texto.split(a).length - 1;
    if (n !== 1) falha(`âncora ${JSON.stringify(a)} aparece ${n} vez(es) no modelo (${onde}); esperado 1.`);
  }
  const i = texto.indexOf(inicio), j = texto.indexOf(fim) + fim.length;
  if (j <= i) falha(`âncoras fora de ordem em ${onde}.`);
  return texto.slice(i, j);
}

// 2. Recortar os três trechos.
let head = recorta(html, '<!DOCTYPE html>', '<body>\n', 'head');
const nav = recorta(html, '<a class="sr" href="#conteudo">', '</header>\n', 'nav');
const foot = recorta(html, '<footer>', '<script src="/js/site.js?v=3" defer></script>\n', 'foot');

// 3. Chaves literais viram {{ e }} (formato do modelo lido por api/blog.js); depois entram os campos.
head = head.replace(/[{}]/g, (c) => c + c);
head = trocaUma(head, 'content="@@DESC@@">\n\n<meta property="og:type"', 'content="@@DESC@@">\n<meta property="og:type"', 'head (linha vazia do robots)');
head = trocaUma(head, '@@EXTRA@@\n', '{extra}', 'head');
head = trocaUma(head, '@@STYLE@@\n', '{style}', 'head');
head = head.replaceAll(`${SITE}@@URL@@`, '{url}').replaceAll(`${SITE}@@OG@@`, '{og}');
head = head.replaceAll('@@TITLE@@', '{title}').replaceAll('@@DESC@@', '{desc}');

// 4. Conferências.
for (const [nome, t] of Object.entries({head, nav, foot})) {
  if (t.includes('@@')) falha(`sobrou marcador @@ em ${nome}.`);
}
const campos = (t) => (t.match(/\{\{|\}\}|\{[a-z]+\}/g) || []).filter((m) => m !== '{{' && m !== '}}');
// Quantas vezes cada campo aparece no head atual do blog (title e desc: <title>/description e og;
// url: og:url e canonical; og: og:image e twitter:image).
const esperado = '{desc}:2 {extra}:1 {og}:2 {style}:1 {title}:2 {url}:2';
const contagem = {};
for (const m of campos(head)) contagem[m] = (contagem[m] || 0) + 1;
const achado = Object.keys(contagem).sort().map((k) => `${k}:${contagem[k]}`).join(' ');
if (achado !== esperado) falha(`campos do head diferentes do esperado: "${achado}" (esperado "${esperado}").`);
if (!head.includes('{{') || !head.includes('}}')) falha('o head deveria ter chaves literais escritas como {{ e }}.');
if (campos(nav).length || campos(foot).length || /[{}]/.test(nav + foot)) falha('nav e foot não podem ter campos nem chaves.');

// 5. Montar o módulo (determinístico) e verificar ou gravar.
const modulo = CABECALHO + `export const layout = {"head": ${JSON.stringify(head)}, "nav": ${JSON.stringify(nav)}, "foot": ${JSON.stringify(foot)}};\n`;

if (modo === 'gerar') {
  writeFileSync(ARTEFATO, modulo);
  console.log(`layout do blog: ${ARTEFATO} gerado.`);
} else {
  if (!existsSync(ARTEFATO)) falha(`${ARTEFATO} não existe. Rode npm run layout:blog e versione o arquivo.`);
  const atual = readFileSync(ARTEFATO, 'utf8');
  if (atual !== modulo) {
    let i = 0;
    while (i < atual.length && atual[i] === modulo[i]) i++;
    falha(`${ARTEFATO} diverge do layout gerado a partir do BaseLayout (primeira diferença no caractere ${i}):\n` +
      `  versionado: ${JSON.stringify(atual.slice(Math.max(0, i - 40), i + 60))}\n` +
      `  gerado:     ${JSON.stringify(modulo.slice(Math.max(0, i - 40), i + 60))}\n` +
      `Se a mudança nos componentes foi intencional, rode npm run layout:blog, revise o diff e versione o arquivo. Nada foi alterado.`);
  }
  console.log(`layout do blog: ${ARTEFATO} confere com o BaseLayout.`);
}
