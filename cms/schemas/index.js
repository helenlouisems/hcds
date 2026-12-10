import {defineType, defineField, defineArrayMember} from 'sanity'

const categoria = defineType({
  name: 'categoria',
  title: 'Categoria',
  type: 'document',
  fields: [
    defineField({name: 'titulo', title: 'Nome', type: 'string', validation: (r) => r.required()}),
    defineField({
      name: 'slug',
      title: 'Endereço (slug)',
      type: 'slug',
      options: {source: 'titulo'},
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'cor',
      title: 'Cor da etiqueta',
      type: 'string',
      options: {
        list: [
          {title: 'Rosa', value: '#F8B6B8'},
          {title: 'Lima', value: '#C7B73E'},
          {title: 'Amarelo', value: '#FBB94B'},
          {title: 'Lavanda', value: '#E9DCF5'},
          {title: 'Laranja', value: '#F5A06B'},
        ],
        layout: 'radio',
      },
      initialValue: '#F8B6B8',
    }),
  ],
})

const post = defineType({
  name: 'post',
  title: 'Texto do blog',
  type: 'document',
  fields: [
    defineField({name: 'titulo', title: 'Título', type: 'string', validation: (r) => r.required().max(90)}),
    defineField({
      name: 'slug',
      title: 'Endereço (slug)',
      description: 'Aparece no link: hcdstudio.com.br/blog/este-texto',
      type: 'slug',
      options: {source: 'titulo', maxLength: 80},
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'resumo',
      title: 'Resumo',
      description: 'Uma ou duas frases. Aparece no card e no Google.',
      type: 'text',
      rows: 3,
      validation: (r) => r.required().max(180),
    }),
    defineField({name: 'categoria', title: 'Categoria', type: 'reference', to: [{type: 'categoria'}]}),
    defineField({
      name: 'capa',
      title: 'Imagem de capa',
      type: 'image',
      options: {hotspot: true},
      fields: [defineField({name: 'alt', title: 'Descrição da imagem', type: 'string'})],
    }),
    defineField({
      name: 'publicadoEm',
      title: 'Data de publicação',
      type: 'datetime',
      initialValue: () => new Date().toISOString(),
      validation: (r) => r.required(),
    }),
    defineField({name: 'leitura', title: 'Tempo de leitura (min)', type: 'number', initialValue: 5}),
    defineField({
      name: 'corpo',
      title: 'Texto',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [
            {title: 'Parágrafo', value: 'normal'},
            {title: 'Subtítulo', value: 'h2'},
            {title: 'Subtítulo menor', value: 'h3'},
            {title: 'Citação', value: 'blockquote'},
          ],
          lists: [
            {title: 'Lista', value: 'bullet'},
            {title: 'Numerada', value: 'number'},
          ],
          marks: {
            decorators: [
              {title: 'Negrito', value: 'strong'},
              {title: 'Itálico', value: 'em'},
            ],
            annotations: [
              {
                name: 'link',
                title: 'Link',
                type: 'object',
                fields: [{name: 'href', title: 'Endereço', type: 'url', validation: (r) => r.uri({allowRelative: true, scheme: ['http', 'https', 'mailto']})}],
              },
            ],
          },
        }),
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [
            {name: 'alt', title: 'Descrição da imagem', type: 'string'},
            {name: 'legenda', title: 'Legenda', type: 'string'},
          ],
        }),
      ],
    }),
    defineField({
      name: 'seo',
      title: 'Título para o Google (opcional)',
      description: 'Se ficar vazio, usamos o título do texto.',
      type: 'string',
    }),
  ],
  orderings: [{title: 'Mais recentes', name: 'recentes', by: [{field: 'publicadoEm', direction: 'desc'}]}],
  preview: {
    select: {title: 'titulo', media: 'capa', data: 'publicadoEm'},
    prepare: ({title, media, data}) => ({
      title,
      media,
      subtitle: data ? new Date(data).toLocaleDateString('pt-BR') : 'Sem data',
    }),
  },
})

export const schemaTypes = [post, categoria]
