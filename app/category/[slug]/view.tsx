import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PostGrid from '@/components/blog/PostGrid'
import Breadcrumbs from '@/components/ui/Breadcrumbs'
import JsonLd from '@/components/ui/JsonLd'
import Pagination from '@/components/ui/Pagination'
import SectionHeading from '@/components/ui/SectionHeading'
import { PAGE_SIZE } from '@/lib/config'
import { getCountry } from '@/lib/country'
import { breadcrumbSchema } from '@/lib/schema'
import { buildMetadata } from '@/lib/seo'
import { isCategoryIndexable } from '@/lib/category-index'
import { getSettings } from '@/lib/settings'
import { categoryAncestors, categorySubtree } from '@/lib/category-tree'
import { countPostsInCategories, getCategories, getCategoryBySlug, getNavCategories, getPostsInCategories } from '@/sanity/queries'

/**
 * Every category, plus the ids this page lists articles from: the category itself and
 * everything below it (sub-categories and their topics), so a parent page is never thinner
 * than the section it stands for.
 */
async function categoryTree(categoryId: string) {
  const all = await getCategories()
  const self = all.find((c) => c._id === categoryId)
  return { all, ids: self ? categorySubtree(self, all).map((c) => c._id) : [categoryId] }
}

export async function categoryMetadata(slug: string, page: number): Promise<Metadata> {
  const [settings, category] = await Promise.all([getSettings(), getCategoryBySlug(slug)])
  if (!settings.modules.blog || !category) return {}
  const total = await countPostsInCategories((await categoryTree(category._id)).ids)
  return buildMetadata({
    settings,
    title: page > 1 ? `${category.title} — page ${page}` : category.title,
    description: category.description?.replace(/\s+/g, ' ').trim() || `The latest ${category.title} articles from ${settings.siteName}.`,
    path: page > 1 ? `/category/${slug}/page/${page}` : `/category/${slug}`,
    // Category pages stay out of Google unless the site owner sets a minimum article count (Site Settings, SEO).
    noIndex: !isCategoryIndexable(total, settings.seo?.indexCategoriesMinPosts),
  })
}

export default async function CategoryView({ slug, page }: { slug: string; page: number }) {
  const [settings, category] = await Promise.all([getSettings(), getCategoryBySlug(slug)])
  if (!settings.modules.blog || !category) notFound()

  const { all: allCategories, ids } = await categoryTree(category._id)
  const total = await countPostsInCategories(ids)
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  if (page > totalPages) notFound()
  const posts = await getPostsInCategories(ids, { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE })
  // A sub-category is shown when it has articles anywhere below it, not only directly in it.
  const children = allCategories.filter((c) => c.parentSlug === category.slug && (c.totalCount ?? 0) > 0)
  const basePath = `/category/${category.slug}`
  // Full path above this category (main category → sub-category), from the list the header already loads.
  const parents = categoryAncestors(category._id, await getNavCategories()).map((c) => ({ name: c.title, path: `/category/${c.slug}` }))

  return (
    <div className="max-w-page mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, ...parents, { name: category.title, path: basePath }])} />
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, ...parents, { name: category.title }]} />
      <div className="mt-6">
        <SectionHeading as="h1" title={`${category.icon ? `${category.icon} ` : ''}${category.title}`} subtitle={category.description} wideSubtitle />
      </div>

      {children.length > 0 && (
        <ul className="flex flex-wrap gap-2 mb-8" aria-label="Sub-categories">
          {children.map((c) => (
            <li key={c._id}>
              <a href={`/category/${c.slug}`} className="inline-flex items-center min-h-[40px] px-4 rounded-full border border-surface-border bg-surface-card text-sm font-medium hover:border-brand-primary/50 hover:text-brand-primary">
                {c.title}
              </a>
            </li>
          ))}
        </ul>
      )}

      <PostGrid posts={posts} country={getCountry(settings.country)} priorityFirst emptyText="No articles in this category yet." />
      <Pagination page={page} totalPages={totalPages} basePath={basePath} />
    </div>
  )
}
