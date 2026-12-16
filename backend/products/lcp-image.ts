import { and, eq, or } from "drizzle-orm";
import type { DatabaseClient } from "#root/shared/database/drizzle/db";
import {
  file,
  product,
  productImage,
} from "#root/shared/database/drizzle/schema";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** "/shop/synt-lina?x=1" -> "synt-lina"; null for every other URL. */
export function productIdentifierFromUrl(url: string): string | null {
  const match = url.match(/^\/shop\/([^/?#]+)\/?(?:[?#]|$)/);
  // Vike's own data requests end in .pageContext.json
  if (!match?.[1] || match[1].includes(".")) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

/**
 * The first gallery picture of a product — the same one the page shows first
 * (same ordering as get-product-by-id) — so the server can ask the browser to
 * fetch it before any JavaScript has run.
 */
export async function getProductLcpImage(
  db: DatabaseClient,
  identifier: string,
): Promise<string | null> {
  try {
    const rows = await db
      .select({ diskname: file.diskname })
      .from(product)
      .innerJoin(productImage, eq(productImage.productId, product.id))
      .innerJoin(file, eq(productImage.fileId, file.id))
      .where(
        and(
          UUID_RE.test(identifier)
            ? or(eq(product.slug, identifier), eq(product.id, identifier))
            : eq(product.slug, identifier),
          eq(product.deleted, false),
          eq(product.hidden, false),
        ),
      )
      .orderBy(productImage.sortOrder, productImage.isPrimary)
      .limit(1)
      .execute();

    const diskname = rows[0]?.diskname;
    return diskname ? `/uploads/${diskname}` : null;
  } catch {
    // Only a speed hint: it must never break the page.
    return null;
  }
}
