import { query } from "#root/shared/database/drizzle/db";
import { file, product } from "#root/shared/database/drizzle/schema";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { Effect } from "effect";
import { z } from "zod";

export const reorderProductsSchema = z.object({
  /** Every product, in the order the shop should show them. */
  ids: z.array(z.string().uuid()).min(1).max(1000),
});

/** 1, 2, 3… by position. (0 and empty mean "no position", shown last.) */
export function sortOrdersFor(ids: string[]): { id: string; sortOrder: number }[] {
  return ids.map((id, index) => ({ id, sortOrder: index + 1 }));
}

/** All products in the order the shop shows them right now. */
export const listProductsForOrdering = () =>
  query((db) =>
    db
      .select({
        id: product.id,
        name: product.name,
        hidden: product.hidden,
        stock: product.stock,
        imageUrl: file.diskname,
      })
      .from(product)
      .leftJoin(file, eq(product.imageId, file.id))
      .where(eq(product.deleted, false))
      .orderBy(
        sql`(${product.sortOrder} IS NULL OR ${product.sortOrder} = 0)`,
        asc(product.sortOrder),
        desc(product.createdAt),
      ),
  );

/** Save a new order. One transaction, so a failure never leaves a half-saved order. */
export const reorderProducts = (input: z.infer<typeof reorderProductsSchema>) =>
  Effect.gen(function* ($) {
    const rows = sortOrdersFor(input.ids);
    yield* $(
      query((db) =>
        db.transaction(async (tx) => {
          // Only touch products that exist and aren't deleted.
          const existing = await tx
            .select({ id: product.id })
            .from(product)
            .where(and(inArray(product.id, input.ids), eq(product.deleted, false)));
          const valid = new Set(existing.map((p) => p.id));
          for (const row of rows) {
            if (!valid.has(row.id)) continue;
            await tx
              .update(product)
              .set({ sortOrder: row.sortOrder })
              .where(eq(product.id, row.id));
          }
        }),
      ),
    );
    return { count: rows.length };
  });
