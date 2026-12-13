import type { ClientSession } from "#root/backend/auth/shared/entities";
import { query } from "#root/shared/database/drizzle/db";
import { product, storeSettings } from "#root/shared/database/drizzle/schema";
import { ServerError } from "#root/shared/error/server";
import { and, asc, count, eq, gt, lte } from "drizzle-orm";
import { Effect } from "effect";
import { z } from "zod";

export const getProductStatsSchema = z.object({});

export interface LowStockItem {
  id: string;
  name: string;
  stock: number;
}

export interface ProductStats {
  total: number;
  outOfStock: number;
  lowStock: number;
  /** Products with this many units left or fewer (set in Settings). */
  lowStockThreshold: number;
  /** The lowest-stocked products, fewest first. */
  lowStockItems: LowStockItem[];
  newThisWeek: number;
}

function normalizeCount(rows: { count: number }[]): number {
  return rows[0]?.count ?? 0;
}

export const getProductStats = (
  input: z.infer<typeof getProductStatsSchema>,
  session?: ClientSession,
) =>
  Effect.gen(function* ($) {
    // Check for authorization
    if (!session) {
      return yield* $(
        Effect.fail(
          new ServerError({
            tag: "Unauthorized",
            statusCode: 401,
            clientMessage: "Unauthorized",
          }),
        ),
      );
    }

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    return yield* $(
      query(async (db) => {
        // Get total products count (exclude soft-deleted)
        const totalCount = await db
          .select({ count: count() })
          .from(product)
          .where(eq(product.deleted, false))
          .then(normalizeCount);

        // Get out of stock products count
        const outOfStockCount = await db
          .select({ count: count() })
          .from(product)
          .where(and(eq(product.stock, 0), eq(product.deleted, false)))
          .then(normalizeCount);

        // The store-wide "running low" number from Settings
        const settingsRow = await db
          .select({ threshold: storeSettings.lowStockThreshold })
          .from(storeSettings)
          .where(eq(storeSettings.key, "default"))
          .limit(1);
        const lowStockThreshold = settingsRow[0]?.threshold ?? 5;

        const lowStockWhere = and(
          gt(product.stock, 0),
          lte(product.stock, lowStockThreshold),
          eq(product.deleted, false),
        );

        const lowStockItems = await db
          .select({ id: product.id, name: product.name, stock: product.stock })
          .from(product)
          .where(lowStockWhere)
          .orderBy(asc(product.stock), asc(product.name))
          .limit(10);

        // Get low stock products count
        const lowStockCount = await db
          .select({ count: count() })
          .from(product)
          .where(lowStockWhere)
          .then(normalizeCount);

        // Get new products count (created in the last 7 days)
        const newProductsCount = await db
          .select({ count: count() })
          .from(product)
          .where(and(gt(product.createdAt, oneWeekAgo), eq(product.deleted, false)))
          .then(normalizeCount);

        // Return product stats
        const productStats: ProductStats = {
          total: totalCount,
          outOfStock: outOfStockCount,
          lowStock: lowStockCount,
          lowStockThreshold,
          lowStockItems,
          newThisWeek: newProductsCount,
        };

        return productStats;
      }),
    );
  });
