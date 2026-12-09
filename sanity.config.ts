import { defineConfig } from 'sanity'
import { structureTool, type ListBuilder, type StructureBuilder } from 'sanity/structure'
import { schemaTypes } from './sanity/schemas'

// Works both embedded in Next.js (NEXT_PUBLIC_*) and when deployed as a hosted
// Studio with `npm run studio:deploy` (SANITY_STUDIO_*).
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || process.env.SANITY_STUDIO_PROJECT_ID || 'unconfigured'
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || process.env.SANITY_STUDIO_DATASET || 'production'

const SINGLETONS = ['siteSettings']

const LEVEL_NAMES = ['', 'Main categories', 'Sub-categories (level 2)', 'Topics (level 3)']

/**
 * One category in the tree view: open it to edit it, or to see the categories directly under it.
 * Level 3 (topics) is the deepest, so a topic opens straight into the editor.
 */
function categoryNode(S: StructureBuilder, id: string, level: number): ListBuilder {
  const children = S.documentList()
    .id(`below-${id}`)
    .title(LEVEL_NAMES[level + 1])
    .schemaType('category')
    .filter('_type == "category" && parent._ref == $id')
    .params({ id })
    .defaultOrdering([
      { field: 'order', direction: 'asc' },
      { field: 'title', direction: 'asc' },
    ])
  return S.list()
    .id(`cat-${id}`)
    .title('Category')
    .items([
      S.documentListItem().schemaType('category').id(id),
      S.listItem()
        .id('below')
        .title(LEVEL_NAMES[level + 1])
        .child(level + 1 < 3 ? children.child((childId: string): ListBuilder => categoryNode(S, childId, level + 1)) : children),
    ])
}

/** Categories: a tree you can open level by level, plus the plain list of all of them. */
function categoriesItem(S: StructureBuilder) {
  return S.listItem()
    .id('category')
    .title('Categories')
    .schemaType('category')
    .child(
      S.list()
        .title('Categories')
        .items([
          S.listItem()
            .id('tree')
            .title('Category tree (by level)')
            .child(
              S.documentList()
                .id('main')
                .title(LEVEL_NAMES[1])
                .schemaType('category')
                .filter('_type == "category" && !defined(parent)')
                .defaultOrdering([
                  { field: 'order', direction: 'asc' },
                  { field: 'title', direction: 'asc' },
                ])
                .child((id) => categoryNode(S, id, 1)),
            ),
          S.listItem().id('all').title('All categories').schemaType('category').child(S.documentTypeList('category').title('All categories')),
        ]),
    )
}

export default defineConfig({
  basePath: process.env.SANITY_STUDIO_PROJECT_ID ? undefined : '/studio',
  name: 'site-studio',
  title: 'Site Studio',
  projectId,
  dataset,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Content')
          .items([
            S.listItem()
              .title('Site Settings')
              .id('siteSettings')
              .child(S.document().schemaType('siteSettings').documentId('siteSettings').title('Site Settings')),
            S.divider(),
            S.documentTypeListItem('post').title('Articles'),
            categoriesItem(S),
            S.documentTypeListItem('author').title('Authors'),
            S.divider(),
            S.documentTypeListItem('offer').title('Offers (software / hosting)'),
            S.documentTypeListItem('affiliateLink').title('Affiliate links'),
            S.divider(),
            S.documentTypeListItem('staticPage').title('Pages (About, Privacy…)'),
          ]),
    }),
  ],
  schema: {
    types: schemaTypes,
  },
  document: {
    // Site Settings is a singleton: hide it from the global "New document" menu. (Its starting
    // values, such as the pre-filled home page, still apply when the document is first opened.)
    newDocumentOptions: (prev, { creationContext }) =>
      creationContext.type === 'global' ? prev.filter(({ templateId }) => !SINGLETONS.includes(templateId)) : prev,
    // …and don't allow duplicate / delete / unpublish on it.
    actions: (input, { schemaType }) =>
      SINGLETONS.includes(schemaType) ? input.filter(({ action }) => action && ['publish', 'discardChanges', 'restore'].includes(action)) : input,
  },
})
