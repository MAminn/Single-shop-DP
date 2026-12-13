/**
 * Puts items in the order the admin picked them. Items whose id is not in the
 * list are dropped (a picked product may have been deleted or hidden).
 */
export function orderByIds<T extends { id: string }>(
  items: T[],
  ids: string[],
): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.flatMap((id) => {
    const item = byId.get(id);
    return item ? [item] : [];
  });
}
