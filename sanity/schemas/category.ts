import { defineField, defineType } from 'sanity'

export const categorySchema = defineType({
  name: 'category',
  title: 'Category',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      title: 'Slug (URL)',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
      description: 'Appears in the URL: /category/your-slug',
      validation: (r) => r.required(),
    }),
    defineField({ name: 'description', title: 'Description', type: 'text', rows: 3, description: 'Shown on the category page and used as its meta description.' }),
    defineField({
      name: 'parent',
      title: 'Parent category',
      type: 'reference',
      to: [{ type: 'category' }],
      description:
        'Leave empty for a top-level category. Categories go 3 levels deep (main category → sub-category → topic), so only parents that keep this category within 3 levels are offered.',
      options: {
        // Offer only parents that keep the whole branch within 3 levels, and never the category itself.
        filter: async ({ document, getClient }) => {
          const id = String(document._id ?? '').replace(/^drafts\./, '')
          let below = 0 // how many levels sit under this category: 0, 1 or 2
          try {
            below = await getClient({ apiVersion: '2024-01-01' }).fetch<number>(
              `select(
                count(*[_type == "category" && parent._ref == $id && count(*[_type == "category" && parent._ref == ^._id]) > 0]) > 0 => 2,
                count(*[_type == "category" && parent._ref == $id]) > 0 => 1,
                0
              )`,
              { id },
            )
          } catch {
            below = 0
          }
          const self = '!(_id in [$id, "drafts." + $id])'
          if (below >= 2) return { filter: 'false', params: {} } // already has topics under it: it must stay top-level
          if (below === 1) return { filter: `${self} && !defined(parent)`, params: { id } } // only a main category can hold it
          return { filter: `${self} && !defined(parent->parent)`, params: { id } } // a main category or a sub-category
        },
      },
    }),
    defineField({ name: 'icon', title: 'Icon (one emoji)', type: 'string', description: 'e.g. 🏠 💻 🍳' }),
    defineField({ name: 'order', title: 'Display order', type: 'number', description: 'Lower numbers come first in menus and grids.' }),
  ],
  preview: {
    select: { title: 'title', icon: 'icon', p1: 'parent.title', p2: 'parent.parent.title', p3: 'parent.parent.parent.title' },
    prepare: ({ title, icon, p1, p2, p3 }) => {
      const path = [p3, p2, p1].filter(Boolean) as string[]
      const level = path.length + 1
      const name = `${icon ?? ''} ${title ?? ''}`.trim()
      return {
        title: name,
        subtitle:
          level === 1
            ? 'Level 1 · Top-level'
            : `Level ${level}${level > 3 ? ' (too deep, max is 3)' : ''} · ${path.join(' › ')}`,
      }
    },
  },
  orderings: [{ title: 'Display order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
})
