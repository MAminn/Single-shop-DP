/**
 * Resolves a nav dropdown's categories in the order the admin set them in
 * `categoryIds`, not in the order the category list happens to load.
 * IDs with no matching category (deleted) are skipped.
 */
export function orderNavCategories<T extends { id: string }>(
  categories: readonly T[],
  categoryIds: readonly string[],
): T[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const out: T[] = [];
  const seen = new Set<string>();
  for (const id of categoryIds) {
    const c = byId.get(id);
    if (c && !seen.has(id)) {
      seen.add(id);
      out.push(c);
    }
  }
  return out;
}
