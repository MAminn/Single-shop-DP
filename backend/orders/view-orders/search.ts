import { ilike, or, sql, type SQL } from "drizzle-orm";
import { order, orderItem } from "#root/shared/database/drizzle/schema";

/** `%`, `_` and `\` are LIKE syntax; treat what the admin typed literally. */
export function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, "\\$&")}%`;
}

/**
 * Digits to look for when the term looks like a phone number, without the
 * country code or leading zero so "010…", "+2010…" and "2010…" all match.
 */
export function phoneDigits(term: string): string | null {
  if (!/^\+?[\d\s()-]+$/.test(term)) return null;
  const digits = term
    .replace(/\D/g, "")
    .replace(/^(0020|20(?=1)|0)/, "");
  return digits.length >= 6 ? digits : null;
}

/** Matches across every order, not just the page on screen. */
export function orderSearchCondition(search: string | undefined): SQL | undefined {
  const term = search?.trim();
  if (!term) return undefined;
  const pattern = likePattern(term);
  const digits = phoneDigits(term);

  return or(
    ilike(order.customerName, pattern),
    ilike(order.customerEmail, pattern),
    ilike(order.customerPhone, pattern),
    ilike(order.bostaTrackingNumber, pattern),
    sql`${order.id}::text ilike ${pattern}`,
    sql`exists (select 1 from ${orderItem} where ${orderItem.orderId} = ${order.id} and ${orderItem.name} ilike ${pattern})`,
    digits
      ? sql`regexp_replace(${order.customerPhone}, '[^0-9]', '', 'g') like ${`%${digits}%`}`
      : undefined,
  );
}
