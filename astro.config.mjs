// Astro da Hellou · fundação da migração (branch astro)
// Modo estático e sem adaptador: o site atual fica em public/ e é copiado sem alterações,
// e as funções em /api e os rewrites do vercel.json continuam como hoje.
import {defineConfig} from 'astro/config';

export default defineConfig({
  site: 'https://hcdstudio.com.br',
  output: 'static',
  trailingSlash: 'never', // igual ao vercel.json (trailingSlash: false)
  build: {format: 'file'}, // /pagina.html, servido como /pagina pelo cleanUrls do vercel.json
  compressHTML: false,
  devToolbar: {enabled: false},
});
