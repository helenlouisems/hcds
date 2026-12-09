import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemas'

export default defineConfig({
  name: 'hellou',
  title: 'Hellou · The Growth Edit',
  projectId: 'w56rlah1',
  dataset: 'production',
  basePath: '/studio',
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Conteúdo')
          .items([
            S.documentTypeListItem('post').title('Textos do blog'),
            S.documentTypeListItem('categoria').title('Categorias'),
          ]),
    }),
    visionTool(),
  ],
  schema: {types: schemaTypes},
})
