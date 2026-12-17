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
| Node | 26.x (LTS "Lithium"), fixado em `package.json` e `.nvmrc`; é a versão padrão da Vercel e a mesma da produção |
| Modo | Estático e sem adaptador nesta fase, para não mexer em `/api` |
| Blog | Continua dinâmico. Reavaliar geração estática com webhook só se o volume de posts crescer |
| Banco de dados | Nenhum (sem Supabase sem necessidade comprovada) |
| Diagnóstico | Preservar a lógica atual, sem refatoração durante a migração |
| Analytics | Preservar os IDs (GA4 `G-2E3GCW7FXT`, Clarity `zl5tcz0uqs`, Pixel `2707347273038744`) e validar os eventos |
| Privacidade e 404 | Ficam em `public/` como exceções estáticas deliberadas (decisão de 17/12/2026). Motivos: não usam o `BaseLayout` nem os componentes compartilhados; formam uma família própria (mesma barra superior, cabeçalho e rodapé, e quase o mesmo CSS); converter só para uniformizar a tecnologia acrescentaria uma camada nova, inclusive na página que gerencia o consentimento, sem benefício proporcional; mantidas em `public/`, seguem protegidas pela verificação byte a byte. A 404 do blog continua gerada por `api/blog.js`. Revisar quando o texto da política precisar mudar (revisão de privacidade) ou no fim da migração, como etapa de refatoração própria, se fizer sentido unificar as duas num layout simples |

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
5. [x] Validar a fundação numa prévia da Vercel (build, rotas e inspeção visual em desktop e celular)
6. [ ] Migrar a estrutura visual (menu, rodapé, aviso de cookies) e as páginas estáticas
   - [x] 6a: componentes `Nav`, `Footer` e `CookieBanner` e a página-piloto `/projetos/divina` (HTML normalizado idêntico; idêntica pixel a pixel em desktop e celular; testes de navegação e consentimento aprovados; confirmada também na prévia da Vercel do commit `75a2229`)
   - [x] 6b: `/identidade-visual` (HTML normalizado idêntico, JSON-LD idêntico e válido com `Service`, `FAQPage` e `BreadcrumbList`, idêntica pixel a pixel em desktop e celular, navegação e consentimento aprovados; confirmada também na prévia da Vercel do commit `a5a612a`)
   - [x] 6c: `/site-para-pequenas-empresas` (HTML normalizado idêntico, JSON-LD idêntico e válido, `data-svc` preservado, idêntica pixel a pixel em desktop e celular, navegação e consentimento aprovados; confirmada também na prévia da Vercel do commit `8272d17`, que ficou com a mensagem genérica "commit" por ter sido feito pelo GitHub Desktop; o histórico não foi reescrito)
   - [x] 6d: home `/` (6d-1: espaço opcional `scripts` no `BaseLayout`, depois do `site.js`, sem alterar nenhum byte das páginas já geradas; 6d-2: home com os três JSON-LD na mesma ordem e o script próprio depois do `site.js`; validada localmente, incluindo ficha de sinais, formulário de contato com WhatsApp, e-mail e cópia interceptados, posts do blog e eventos `hcMark` só com consentimento de análise; confirmada também na prévia da Vercel do commit `60de69f`, com posts reais de `/api/posts` e os três JSON-LD idênticos aos da produção)
   - [ ] 6e: `/diagnostico`: **estrutura migrada; equivalência funcional pendente da fase 7 (Regra 4).** Conteúdo, os três blocos de CSS e o script próprio copiados sem alterações, com `is:inline`; o script fica no espaço `scripts`, depois do `site.js`; `robots="noindex"` preserva a diretiva original (propriedade `robots` do `BaseLayout`, commit `3b631e6`); `/api/diagnostico` não foi alterada. Validado localmente: HTML normalizado idêntico; os outros 292 arquivos do build idênticos aos do commit anterior; `api/`, `public/js` e `public/css` idênticos à referência; idêntica pixel a pixel em desktop e celular (animações paradas na captura); formulário de 3 passos com as 7 mensagens de validação, voltar, honeypot, envio com UTMs, tela de sucesso, erro 500, falha de rede e reenvio, com o `fetch` de `/api/diagnostico` interceptado (nenhuma chamada real); eventos `hcMark`, GA, Clarity, Meta Pixel (`PageView` e `Lead`) e `va` comparados nos estados sem consentimento, só análise e todos, com os scripts externos bloqueados e nenhuma requisição saindo da máquina; resultado idêntico ao da página original nos seis cenários. Prévia da Vercel do commit `c040dbf` (17/12/2026, acessada com login, sem link de compartilhamento): C1 `GET /api/diagnostico` → 405 com `Allow: POST` e `{"ok":false}`; C2 `POST` incompleto → 400 com `{"ok":false,"erro":"campos obrigatórios"}`; C3 `POST` só com `empresa_site` → 200 com `{"ok":true}`; nenhum dos três chega ao processamento, portanto sem chamadas à Anthropic nem ao Resend. HTML de `/diagnostico` na prévia idêntico byte a byte ao build local, com `robots` `noindex`, título, canonical e `og:image` preservados; o da produção é idêntico à referência. Geometria de todos os elementos (animações paradas) idêntica à da página original, cujo HTML é o mesmo da produção, em desktop e celular; a única diferença é a barra de comentários da Vercel, que só existe em prévias. A produção não foi aberta no navegador, para não registrar visitas de teste nas análises. **A equivalência funcional continua dependendo da fase 7 (Regra 4):** geração real do relatório e os dois e-mails.
7. [ ] Validar antes de mexer no diagnóstico e no blog
   - **Escopo redefinido em 17/12/2026:** preparação e validação da testabilidade do diagnóstico. A fase não bloqueia a migração da estrutura do `/diagnostico` (HTML, CSS e script da página, sem alterar a lógica), mas é obrigatória para declarar a equivalência funcional (Regra 4) e para qualquer avanço para produção (Regra 1). O que ela exige para o blog será definido quando o blog for migrado.
   - [ ] Confirmar que a prévia consegue executar os testes sem expor credenciais de produção.
   - [ ] Definir como disponibilizar `ANTHROPIC_API_KEY` e `RESEND_API_KEY` em Preview, limitadas à branch `astro`, sem alterar Production. Opção preferida: chaves próprias para testes, com limite de gasto na Anthropic e só de envio, restrita ao domínio, no Resend. Não copiar automaticamente as chaves de Production: limitar à branch restringe onde a chave existe, não o que ela permite.
   - [ ] Definir destinatários de teste controlados, sem alteração de código: `HELLOU_EMAIL` específico de Preview para a cópia da Hellou e um endereço controlado no campo de e-mail do formulário para o lead.
   - [ ] Confirmar que os testes do navegador podem ser feitos sem chamadas pagas nem envios reais. Caminhos identificados na inspeção técnica: interceptar o `fetch` de `/api/diagnostico` no navegador (respostas 202 e 500 simuladas) e, no servidor, `GET` → 405, payload incompleto → 400 e honeypot → 200, que não chamam a Anthropic nem o Resend. O 405 já foi conferido na prévia da fundação; o 405, o 400 e o honeypot foram conferidos na prévia do commit `c040dbf` (ver 6e), e a interceptação no navegador foi usada nos testes locais da 6e.
   - [ ] Registrar quais testes ainda dependem de autorização por envolverem custo ou envio externo: a geração real do relatório (Anthropic) e o recebimento dos dois e-mails (Resend).
   - **Configuração de Preview (17/12/2026):** `ANTHROPIC_API_KEY`, `RESEND_API_KEY` e `HELLOU_EMAIL` cadastradas só em Preview, restritas à branch `astro`, com os mesmos nomes que o código lê (uma primeira versão com sufixo `_PREVIEW` não seria lida e foi apagada, assim como uma cópia da `RESEND_API_KEY` sem restrição de branch). As variáveis de Production não foram alteradas. `DIAG_MODEL` não existe em nenhum ambiente; vale o modelo padrão do código.
   - **Envio real, tentativa 1 (17/12/2026, 23:40 UTC), sem sucesso:** um único envio pelo formulário da prévia `dpl_C9Jnh6pWQSfHUMkwEbF2R8b6kFcQ` (`astro`/`c040dbf`, criada depois das variáveis), analisando a própria Hellou, com destinatários controlados. O navegador recebeu 202 e a tela de sucesso, como esperado, e o processamento começou com as chaves de Preview (prova de que as variáveis chegaram à função). A Anthropic recusou a chamada com 400 por falta de créditos na conta da chave de teste. O código seguiu para os dois avisos de falha, e o Resend recusou ambos com 403 porque o domínio `hcdstudio.com.br` não está verificado na conta da chave de teste. Nenhum relatório foi gerado, nenhum e-mail foi enviado e não houve reenvio. Antes da próxima tentativa, que depende de nova autorização: créditos na conta da chave de teste da Anthropic; chave do Resend criada na conta onde o domínio está verificado (só envio, restrita ao domínio); novo Redeploy da prévia.
   - **Registro do `/diagnostico`:** quando a estrutura for migrada, a entrada fica como "estrutura migrada; equivalência funcional pendente da fase 7 (Regra 4)", sem marcar como concluída, até os dois e-mails serem comprovados.

## Validação da fundação na prévia (17/12/2026)
Prévia da branch `astro` (commit `de1c47b`), protegida por login da Vercel e com `noindex`.
- [x] Build concluído sem erros (`npm ci` + `astro build`, 8 s)
- [x] Funções em `/api` publicadas com o preset Astro: `/blog`, `/blog/<slug>`, `/sitemap.xml`, `/api/posts` e `/api/diagnostico` (405 em GET, como em produção)
- [x] `/studio` abre
- [x] Redirects (`/sobre`, `/briefing`) e 404 funcionam como em produção
- [x] `_arquivos-de-trabalho/` não é mais publicada (404)
- [x] Inspeção visual comparativa com a produção em desktop (1440×900) e celular (390×844), nas 9 páginas: mesmas alturas, imagens, fontes e status; única diferença é a barra de comentários da Vercel, que só existe em prévias
- [ ] Envio dos formulários, consentimento com os scripts reais e Lighthouse (no domínio final ou numa próxima prévia)
- [ ] `waitUntil` do diagnóstico com os dois e-mails (depende de chaves no ambiente Preview)

## Alterações aprovadas no verificador de paridade
A regra continua sendo identidade byte a byte com a referência `baseline-pre-astro` para tudo que não foi migrado. Uma mudança intencional num desses arquivos (por exemplo, o texto da `/privacidade`) só passa se estiver registrada em `scripts/alteracoes-aprovadas.json`:

- **Uma entrada por arquivo e por versão:** caminho exato, relativo à raiz do site (a mesma forma usada em `MIGRADAS` e no relatório, por exemplo `privacidade.html`), sem curinga, prefixo, `./`, `../`, barra invertida ou caminho absoluto.
- **Presa a dois hashes:** `sha256_referencia` (o arquivo na referência) e `sha256_aprovado` (a versão exata aprovada), com 64 caracteres hexadecimais minúsculos. Qualquer outra versão do arquivo reprova.
- **Rastreável:** `motivo`, `autorizado_por`, `data` (AAAA-MM-DD) e `retirar_quando` são obrigatórios; valores de exemplo como `<preencher>` são rejeitados, assim como propriedades desconhecidas e tipos errados.
- **Reprovam também:** entrada duplicada (inclusive caminho equivalente com maiúsculas diferentes), entrada para arquivo que não existe na referência, entrada para página migrada (consultando a própria lista `MIGRADAS`), entrada cujo `sha256_referencia` não bate e entrada não utilizada (o arquivo voltou a ser igual à referência ou a versão aprovada é igual à referência). Assim a lista não acumula exceções esquecidas.
- **Transparência:** cada execução informa o registro usado, "lista vazia" ou o número de entradas, e cada alteração aprovada utilizada, com motivo e autorização.
- **Como criar uma entrada:** `node scripts/paridade.mjs --propor <arquivo>` só consulta (não grava nada nem altera o `dist`): mostra os dois hashes, o tamanho de cada versão e a diferença, e imprime a proposta de entrada. A inclusão no registro é manual, revisada e feita em commit.
- **Como retirar:** apagar a entrada quando o arquivo voltar ao original ou quando a referência for atualizada (por exemplo, depois do merge na `main`); nesses casos o verificador já reprova até a entrada ser retirada.
- **Testes:** a variável `ALTERACOES_APROVADAS` substitui o registro só para testes, e o relatório avisa quando isso acontece. A execução normal (`npm run check:paridade`) não precisa de nenhuma variável ou parâmetro.

## Pendências anteriores à migração (para etapa futura)
- **Selo giratório extrapola a largura no celular:** em `/identidade-visual`, `/site-para-pequenas-empresas` e `/diagnostico`, o `img.selo` animado avança de 8 a 25 px além da borda (conforme o ângulo da rotação), gerando rolagem horizontal leve. Acontece igualmente na produção, portanto não foi introduzido pela migração. Corrigir na fase de componentes, num commit próprio.

- **Eventos personalizados enviados às análises da Vercel sem consentimento de análise:** o `hcMark` do `site.js` chama `va('event', …)` sempre, mesmo quando o visitante recusou a análise (GA e Clarity, por outro lado, só recebem com consentimento). Os eventos `ficha_sinais`, `ficha_cta`, `generate_lead`, `contato_alternativo` e `clique_whatsapp` vão para as análises da Vercel, que funcionam sem cookies. É o comportamento atual da produção, não foi introduzido pela migração e ficou idêntico no Astro. Fazer uma revisão de privacidade separada; não corrigir dentro da migração.

- **Diagnóstico: e-mails contraditórios quando a cópia da Hellou falha:** em `api/diagnostico.js`, se o envio da cópia para a Hellou falhar depois de o relatório já ter chegado ao lead, o caminho de falha manda ao lead o e-mail de que o diagnóstico "não terminou". O lead recebe as duas mensagens, e a Hellou recebe o aviso de "não gerado" (se esse envio também não falhar) mesmo com o relatório já entregue. É o comportamento atual da produção. Não corrigir dentro da migração.

- **Diagnóstico: consentimento não chega ao servidor nem fica registrado:** o formulário envia `consentimento`, mas o campo não está em `LIM` de `api/diagnostico.js` e por isso é descartado; o servidor não registra que a autorização foi dada. A exigência fica só no navegador. É o comportamento atual da produção. Fazer junto da revisão de privacidade; não corrigir dentro da migração.

- **Diagnóstico: sem limite de requisições no endpoint que gera chamadas pagas:** `/api/diagnostico` não limita quantas vezes pode ser chamado, e cada envio válido aciona a Anthropic (com busca e leitura de páginas) e o Resend. O honeypot só barra robôs simples. É o comportamento atual da produção. Não corrigir dentro da migração.

## Riscos avaliados e aceitos temporariamente
### `npm audit`: 4 alertas de severidade moderada (17/12/2026)
- **Origem única:** `css-what` 7.0.0, pela cadeia `astro 7.5.2 → svgo 4.1.0 → css-select 6.0.0 → css-what`. Os 4 alertas (`css-what`, `css-select`, `svgo`, `astro`) são o mesmo problema.
- **Avisos:** GHSA-4x64-245j-54h4 (injeção de CSS em seletores), GHSA-2xp8-p559-r942 e GHSA-9j36-46c5-8qff (estouro de pilha com seletores muito aninhados). CVSS 5.3.
- **Risco de exploração:** considerado baixo no contexto atual, pois o recurso associado à dependência vulnerável não está habilitado e não há fluxo de upload de SVG por usuários. A avaliação deverá ser revista quando houver atualização compatível do Astro/SVGO ou mudança na configuração.
- **Correção:** ainda não existe sem risco. A versão corrigida (`css-what` 8.1.0) é uma versão major nova, e o `svgo` 4.1.0 (o mais recente) ainda exige a 7.x.
- **Não usar `npm audit fix --force`:** ele "corrige" voltando o Astro para a 5.15.9, duas versões major atrás.
- **Não usar `overrides` para forçar a 8.1.0:** só silencia o alerta, com risco de quebrar o `svgo`.
- **Condições para manter o risco aceito:** não ligar o `svgOptimizer`; rodar `npm audit` a cada atualização do Astro ou do `svgo` e reavaliar quando houver versão corrigida.

## Diário da migração
Cada dificuldade, a causa, a solução e o que vira regra para os sites de clientes.

| # | Dificuldade | Causa | Solução | Regra para sites de clientes |
|---|---|---|---|---|
| 1 | Pasta de arquivos de trabalho publicada em produção | O site estático publicava a raiz inteira, e o `.vercelignore` só ignorava `cms/` | No Astro, só `public/` e as páginas vão para o ar | Não guardar arquivos de trabalho em pastas publicadas; conferir o que foi ao ar no primeiro deploy |
| 2 | Ordem dos scripts de consentimento | O Astro agrupa e reordena os `<script>` | `is:inline` em todos os scripts de rastreamento | Consentimento e rastreadores sempre com `is:inline`, no `<head>` |
| 3 | Diagnóstico sem como ser testado na prévia | As chaves da Anthropic e da Resend existem só em Production | Teste adiado; decidir sobre chaves de Preview limitadas à branch | Definir, na criação do projeto, quais variáveis existem em Preview |
| 4 | Push bloqueado a partir do ambiente do Claude | O ambiente só permite baixar do GitHub | Push feito pelo GitHub Desktop | Publicação sempre feita pela pessoa responsável pelo projeto |
| 5 | Sem acesso ao painel da Vercel para conferir as prévias | Não foi possível localizar o app autenticador do 2FA | Prévia validada pela API da Vercel, que acessa deploys protegidos | Guardar 2FA e códigos de recuperação de cada conta em um gerenciador de senhas, nunca no repositório ou na documentação |
| 6 | Versão do Node "solta" | `engines` com `>=` deixava a Vercel trocar de versão major sozinha | `engines` fixado em `26.x` e `.nvmrc` com `26` | Todo projeto nasce com a versão LTS do Node fixada |
| 7 | 4 alertas do `npm audit` | `css-what` antigo dentro do `svgo` (opcional no Astro) | Risco avaliado e aceito temporariamente (ver acima) | Avaliar se o código vulnerável roda de fato antes de "corrigir"; nunca usar `audit fix --force` sem revisar |
| 8 | Prévias protegidas por login | A proteção da Vercel cobre todos os domínios `*.vercel.app` | Testes por navegador logado ou pela API da Vercel | Ferramentas externas (Meta, validadores de SEO) não acessam a prévia; testá-las só no domínio final |
| 9 | Link de compartilhamento criado sem aviso | As consultas a prévias protegidas pela API da Vercel criam ou reutilizam automaticamente um link temporário (23 h) que dá acesso a quem o tiver | Link usado só durante a inspeção e revogado ao final, sem gerar outro; o deploy ficou sem nenhum link ativo | Avisar antes de consultar prévias protegidas pela API; usar o link só pelo tempo necessário, nunca compartilhá-lo e revogá-lo ao terminar |
| 10 | O Astro processa e reescreve `<style>` (escopo, minificação, mudança de posição) | Comportamento padrão do Astro para estilos de componentes | CSS das páginas migradas com `<style is:inline>`: fica exatamente como estava e no mesmo lugar | Ao migrar um site existente, usar `is:inline` no CSS da página; deixar escopo e otimização para quando o visual puder mudar |
| 11 | Risco de erro ao redigitar páginas e componentes | Cópia manual de HTML longo introduz diferenças sutis | Conteúdo, CSS e componentes extraídos do arquivo original por script; só as variações reais (âncoras do menu da home) viraram parâmetro | Migrar copiando por script e comparando; nunca redigitar conteúdo de cliente |
| 12 | Comparar páginas migradas sem esconder diferenças relevantes | Uma página gerada pelo Astro nunca fica idêntica byte a byte (linhas em branco, fim de arquivo) | Verificador com HTML normalizado só para as páginas migradas (tags, atributos, textos, CSS, scripts e comentários; tolera apenas espaço entre blocos) e byte a byte para o resto; o próprio verificador foi testado com alterações propositais | Todo projeto de migração ganha um verificador de paridade antes da primeira página convertida |
| 13 | `Script error` no console ao simular a tecla Esc na prévia da Vercel | Ocorrência da ferramenta de inspeção: o evento de teclado foi disparado direto no documento, e o erro veio de um script de outro domínio, provavelmente a barra de comentários que a Vercel injeta só nas prévias. Causalidade não confirmada | Nenhuma mudança no site: não há evidência de erro no código. O `site.js` e o `consent.js` usam `closest` só em tratadores de clique (protegidos ou restritos ao menu), não no da tecla Esc, e não têm variável `d`; com o evento no botão do menu, ou recarregando a página sem simulação, nenhum erro aparece | Nas prévias, separar erros da página de erros de scripts da Vercel e da própria inspeção antes de mexer em código |
| 14 | Página com dados estruturados (JSON-LD) e classe no `<body>` | A Divina não tinha esses elementos | JSON-LD no espaço `head` do layout com `is:inline` (copiado por script, sem alteração) e classe pelo parâmetro `bodyClass`; o verificador foi testado com alterações propositais no JSON-LD, canonical, CSS e classe | Conferir que o JSON-LD continua idêntico e válido em cada página migrada |
| 15 | Home com script próprio depois do `site.js` e três blocos JSON-LD | O layout não tinha espaço para scripts no fim do `<body>`; e o Astro junta numa só linha os elementos enviados ao mesmo espaço (`</script><script>`) | Espaço `scripts` acrescentado na mesma linha do `site.js`, para não gerar nenhum byte quando vazio (conferido nos 293 arquivos do `dist`); na home, os JSON-LD e o script vão dentro de `<Fragment>`, o que mantém as quebras de linha do original | Mudança em layout compartilhado vai separada da página que a usa e é aceita só se o `dist` das outras páginas continuar idêntico byte a byte |
| 16 | Uma captura de página inteira da home, no desktop, diferiu no texto dos dois `<select>` do formulário | Não reproduzida: na mesma sessão, duas baterias completas, 16 capturas de página inteira e capturas só do formulário saíram idênticas, com estilo e posição dos selects iguais; provável instabilidade de renderização de campo nativo na primeira carga | Registrado sem mudança no site | Diferença visual que não se repete e não aparece em estilo, posição nem HTML é investigada e registrada, nunca escondida nem "corrigida" no verificador |
| 17 | Na prévia, o script da barra de comentários da Vercel aparece colado ao `</html>` das páginas Astro | A Vercel acrescenta esse script no fim do arquivo só nas prévias; as páginas geradas pelo Astro terminam sem quebra de linha, enquanto os originais terminavam com uma | Particularidade das prévias, sem mudança de código; a produção não carrega a barra. Nas comparações da prévia, retirar esse script antes de comparar com o build local | Ao comparar páginas numa prévia, descontar o que a própria Vercel injeta |
| 18 | Primeira rodada de testes da home com análise, na prévia, perdeu o resultado | O botão da ficha leva a `#contato`, e a ferramenta de inspeção tratou a mudança de âncora como navegação e descartou o retorno. Os interceptadores já estavam ativos, e nada saiu da página | Rodada repetida guardando o resultado na sessão do navegador; passou. Falha da ferramenta de teste, não da aplicação | Em testes que mudam a âncora da página, guardar o resultado antes de devolvê-lo |
| 19 | Cada visita de teste à prévia registra uma visita nas análises da Vercel | O script de análises da Vercel carrega com a página, antes de qualquer interceptação; acontece em toda visita a uma prévia | Efeito do ambiente de prévia, fora do escopo da migração; nos testes, os eventos personalizados foram desviados para um registro local e não foram enviados | Considerar visitas de teste a prévias ao ler as análises da Vercel |
