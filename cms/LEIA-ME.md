# Sanity Studio da Hellou (blog The Growth Edit)

Código do painel onde os textos do blog são escritos. O painel compilado fica em `/studio` no site
(https://hcdstudio.com.br/studio) e o site lê os textos publicados pelo `/api/blog` e `/api/posts`.

- Projeto Sanity: `w56rlah1` · dataset: `production`
- Tipos: `post` (texto do blog) e `categoria`.

Para mudar os campos: edite `schemas/index.js`, rode `npm install` e `npm run build` nesta pasta
(o resultado vai para `../studio`) e publique o site.

No painel do Sanity (sanity.io/manage), em API → CORS origins, o endereço `https://hcdstudio.com.br`
precisa estar liberado com "Allow credentials" para o Studio funcionar.
