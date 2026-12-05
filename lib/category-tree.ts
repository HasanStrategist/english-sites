// Kept dependency-free: plain helpers for the category tree (parent → sub-category → topic).

interface TreeNode {
  slug: string
  parentSlug?: string
  postCount?: number
}

/**
 * A category plus every category below it, at any depth (the category itself comes first).
 * Safe against a loop in the data (A is the parent of B, B is the parent of A).
 */
export function categorySubtree<T extends TreeNode>(root: T, all: T[]): T[] {
  const out: T[] = [root]
  const seen = new Set<string>([root.slug])
  for (let i = 0; i < out.length; i++) {
    for (const c of all) {
      if (c.parentSlug === out[i].slug && !seen.has(c.slug)) {
        seen.add(c.slug)
        out.push(c)
      }
    }
  }
  return out
}

/**
 * Adds totalCount to every category: its own articles plus the articles of everything below it.
 * A parent whose articles all sit in its topics therefore still counts as having articles.
 */
export function withTotalCounts<T extends TreeNode>(all: T[]): (T & { totalCount: number })[] {
  return all.map((c) => ({
    ...c,
    totalCount: categorySubtree(c, all).reduce((sum, x) => sum + (x.postCount ?? 0), 0),
  }))
}
