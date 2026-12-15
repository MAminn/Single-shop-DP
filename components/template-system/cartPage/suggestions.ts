export interface SuggestionCandidate {
  id: string;
  stock: number;
}

/**
 * Chooses which products the cart's quick-add chips offer.
 *
 * - `curatedIds` non-empty: only those products, in the admin's order.
 * - otherwise: the shop's own order (automatic).
 * Either way, out-of-stock products and products already in the cart are
 * dropped, and the result is capped at `limit`.
 */
export function pickCartSuggestions<T extends SuggestionCandidate>(
  products: T[],
  curatedIds: readonly string[] | undefined,
  inCartIds: ReadonlySet<string>,
  limit: number,
): T[] {
  const available = products.filter(
    (p) => p.stock > 0 && !inCartIds.has(p.id),
  );
  if (!curatedIds || curatedIds.length === 0) return available.slice(0, limit);
  const byId = new Map(available.map((p) => [p.id, p]));
  const picked: T[] = [];
  for (const id of curatedIds) {
    const p = byId.get(id);
    if (p) picked.push(p);
  }
  return picked.slice(0, limit);
}
