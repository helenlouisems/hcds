# Migração do site da Hellou para Astro

Projeto-piloto da arquitetura de referência da Hellou para sites de clientes.
Referência do estado anterior: tag `baseline-pre-astro` (commit `eca50f7`, em produção em 17/12/2026).

## Arquitetura de referência (não obrigatória em todo cliente)
- Claude Code: desenvolvimento, manutenção e evolução
- Astro: estrutura e componentes
- GitHub: código e versionamento
- Vercel: deploy e hospedagem
- Sanity: CMS, quando necessário
- Complementos conforme o projeto: GA4, Meta Pixel, Clarity, APIs, Resend, Supabase

## Decisões deste projeto
| Tema | Decisão |
|---|---|
| Framework | Astro 7.5.2, versão fixada |
| Modo | Estático e sem adaptador nesta fase, para não mexer em `/api` |
| Blog | Continua dinâmico. Reavaliar geração estática com webhook só se o volume de posts crescer |
| Banco de dados | Nenhum (sem Supabase sem necessidade comprovada) |
| Diagnóstico | Preservar a lógica atual, sem refatoração durante a migração |
| Analytics | Preservar os IDs (GA4 `G-2E3GCW7FXT`, Clarity `zl5tcz0uqs`, Pixel `2707347273038744`) e validar os eventos |

## Regras
1. Nada de deploy de produção enquanto a equivalência funcional não estiver comprovada.
2. A `main` não é tocada durante a migração; todo o trabalho fica na branch `astro`.
3. Cada página migrada precisa passar pelo `npm run check:paridade` (o verificador mostra o que mudou em relação à referência) e pelos testes de consentimento e Lead.
4. O diagnóstico só é considerado equivalente quando os testes comprovarem o recebimento dos **dois** e-mails (lead e cópia da Hellou), não apenas a resposta HTTP.
5. Limite de esforço: o objetivo é aprender e criar uma base reutilizável, não aperfeiçoar a infraestrutura.

## Como a fundação está montada
- `public/`: o site atual, sem alterações (páginas, CSS, JS, imagens, fontes, Studio). O Astro copia tudo para `dist/` como está.
- `src/layouts/BaseLayout.astro`: `<head>` comum (monitoramento, `consent.js`, fontes, CSS). Todo `<script>` usa `is:inline` para manter a ordem de carregamento do consentimento.
- `src/pages/fundacao.astro`: página técnica com `noindex`. **Apagar antes do merge.**
- `api/`: funções da Vercel, intocadas (blog, posts, sitemap, diagnóstico).
- `vercel.json`: passa a declarar `framework: astro`, `npm ci`, `npm run build` e `dist`. Redirects, rewrites e cabeçalhos continuam iguais.
- `scripts/paridade.mjs`: compara `dist/` com a tag de referência, byte a byte.
- Migrar uma página = criar `src/pages/<nome>.astro` e apagar `public/<nome>.html` no mesmo commit.

## Fases
1. [x] Registrar a referência (tag `baseline-pre-astro`)
2. [x] Investigar `_arquivos-de-trabalho/`: está público em produção (sitemap antigo e builds antigos do Studio, sem chaves). Na branch `astro` deixa de ser publicado. Na `main`, a decisão está pendente.
3. [x] Criar a branch `astro`
4. [x] Configurar Astro + Vercel (fundação)
5. [ ] Validar a fundação numa prévia da Vercel (ver pendências)
6. [ ] Migrar a estrutura visual (menu, rodapé, aviso de cookies) e as páginas estáticas
7. [ ] Validar antes de mexer no diagnóstico e no blog

## Pendências de validação da fundação (só numa prévia da Vercel)
- As funções em `/api` continuam publicadas com o preset Astro? (`/blog`, `/blog/<slug>`, `/sitemap.xml`, `/api/posts`)
- O `/studio` continua abrindo?
- As URLs limpas, os redirects e o 404 funcionam como em produção?
- O `waitUntil` do diagnóstico se comporta igual (teste com os dois e-mails)
