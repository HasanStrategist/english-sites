// Kept dependency-free: plain helpers for the category tree (parent → sub-category → topic).

interface TreeNode {
  slug: string
  parentSlug?: string
  postCount?: number
}

/** Sub-categories grouped by their parent's slug, built in one pass. */
function childrenByParent<T extends TreeNode>(all: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>()
  for (const c of all) {
    if (!c.parentSlug) continue
    const list = map.get(c.parentSlug)
    if (list) list.push(c)
    else map.set(c.parentSlug, [c])
  }
  return map
}

/**
 * A category plus every category below it, at any depth (the category itself comes first).
 * Safe against a loop in the data (A is the parent of B, B is the parent of A).
 */
export function categorySubtree<T extends TreeNode>(root: T, all: T[], children: Map<string, T[]> = childrenByParent(all)): T[] {
  const out: T[] = [root]
  const seen = new Set<string>([root.slug])
  for (let i = 0; i < out.length; i++) {
    for (const c of children.get(out[i].slug) ?? []) {
      if (!seen.has(c.slug)) {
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
  const children = childrenByParent(all) // built once, shared by every category
  return all.map((c) => ({
    ...c,
    totalCount: categorySubtree(c, all, children).reduce((sum, x) => sum + (x.postCount ?? 0), 0),
  }))
}

/**
 * The categories above a category, top-level first (the category itself is not included).
 * Used for breadcrumbs. Safe against a loop or a missing parent in the data, and never
 * longer than a few steps.
 */
export function categoryAncestors<T extends { _id: string; parentId?: string }>(id: string, all: T[]): T[] {
  const byId = new Map(all.map((c) => [c._id, c]))
  const out: T[] = []
  const seen = new Set<string>([id])
  let parentId = byId.get(id)?.parentId
  while (parentId && !seen.has(parentId) && out.length < 5) {
    const parent = byId.get(parentId)
    if (!parent) break
    seen.add(parentId)
    out.unshift(parent)
    parentId = parent.parentId
  }
  return out
}
