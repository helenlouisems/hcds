// Compara o build (dist/) com o site publicado antes da migração (tag baseline-pre-astro).
// Uso: npm run build && npm run check:paridade
// Saída: arquivos idênticos, alterados, faltando no build e novos no build.
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync, statSync, existsSync} from 'node:fs';
import {join, relative} from 'node:path';
import {createHash} from 'node:crypto';

const BASE = process.env.BASELINE || 'baseline-pre-astro';
const DIST = 'dist';
// O que não era servido como arquivo estático no site antigo (código, CMS, configuração)
const FORA = [/^api\//, /^cms\//, /^_arquivos-de-trabalho\//, /^\./, /^(package(-lock)?\.json|vercel\.json)$/];
// Novos no build que são esperados nesta fase
const NOVOS_OK = [/^fundacao\.html$/, /^_astro\//];

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const git = (...a) => execFileSync('git', a, {maxBuffer: 1 << 30});

if (!existsSync(DIST)) { console.error('Rode "npm run build" antes.'); process.exit(2); }
const antigos = git('ls-tree', '-r', '--name-only', BASE).toString().trim().split('\n').filter((f) => !FORA.some((r) => r.test(f)));
const lista = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? lista(p) : [relative(DIST, p)]; });
const gerados = new Set(lista(DIST));

let iguais = 0; const alterados = [], faltando = [];
for (const f of antigos) {
  if (!gerados.has(f)) { faltando.push(f); continue; }
  sha(git('show', `${BASE}:${f}`)) === sha(readFileSync(join(DIST, f))) ? iguais++ : alterados.push(f);
  gerados.delete(f);
}
const novos = [...gerados].filter((f) => !NOVOS_OK.some((r) => r.test(f)));
const esperados = [...gerados].filter((f) => NOVOS_OK.some((r) => r.test(f)));

console.log(`Referência: ${BASE} (${git('rev-parse', '--short', BASE + '^{commit}').toString().trim()})`);
console.log(`Idênticos: ${iguais}/${antigos.length}`);
console.log(`Alterados: ${alterados.length}${alterados.length ? '\n  ' + alterados.join('\n  ') : ''}`);
console.log(`Faltando no build: ${faltando.length}${faltando.length ? '\n  ' + faltando.join('\n  ') : ''}`);
console.log(`Novos esperados: ${esperados.length}${esperados.length ? '\n  ' + esperados.join('\n  ') : ''}`);
console.log(`Novos inesperados: ${novos.length}${novos.length ? '\n  ' + novos.join('\n  ') : ''}`);
process.exit(alterados.length || faltando.length || novos.length ? 1 : 0);
