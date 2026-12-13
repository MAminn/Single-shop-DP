import { query } from "#root/shared/database/drizzle/db";
import {
  archivedOrder,
  order,
  orderItem,
  orderLog,
  product,
} from "#root/shared/database/drizzle/schema";
import { ServerError } from "#root/shared/error/server";
import { desc, eq, ilike, or, sql, count } from "drizzle-orm";
import { Effect } from "effect";
import { z } from "zod";
import {
  reviveRow,
  stockToReserveOnRestore,
} from "#root/backend/orders/archive/snapshot";

export const listArchivedOrdersSchema = z.object({
  page: z.number().int().min(1).default(1),
  search: z.string().max(100).optional(),
});

export const restoreArchivedOrderSchema = z.object({
  archiveId: z.string().uuid(),
});

const PAGE_SIZE = 20;

export const listArchivedOrders = (
  input: z.infer<typeof listArchivedOrdersSchema>,
) =>
  query(async (db) => {
    const term = input.search?.trim();
    const where = term
      ? or(
          ilike(archivedOrder.customerName, `%${term}%`),
          ilike(archivedOrder.customerEmail, `%${term}%`),
          ilike(archivedOrder.customerPhone, `%${term}%`),
        )
      : undefined;

    const rows = await db
      .select({
        id: archivedOrder.id,
        orderId: archivedOrder.orderId,
        customerName: archivedOrder.customerName,
        customerEmail: archivedOrder.customerEmail,
        customerPhone: archivedOrder.customerPhone,
        total: archivedOrder.total,
        status: archivedOrder.status,
        orderCreatedAt: archivedOrder.orderCreatedAt,
        deletedBy: archivedOrder.deletedBy,
        deletedAt: archivedOrder.deletedAt,
        snapshot: archivedOrder.snapshot,
      })
      .from(archivedOrder)
      .where(where)
      .orderBy(desc(archivedOrder.deletedAt))
      .limit(PAGE_SIZE)
      .offset((input.page - 1) * PAGE_SIZE);

    const totalRows = await db
      .select({ value: count() })
      .from(archivedOrder)
      .where(where);

    return {
      items: rows.map(({ snapshot, ...row }) => ({
        ...row,
        items: (
          (snapshot as { items?: { name?: string; quantity?: number }[] })
            .items ?? []
        ).map((i) => ({ name: i.name ?? "", quantity: i.quantity ?? 1 })),
      })),
      total: totalRows[0]?.value ?? 0,
      pageSize: PAGE_SIZE,
    };
  });

/** Put a deleted order back exactly as it was. */
export const restoreArchivedOrder = (
  input: z.infer<typeof restoreArchivedOrderSchema>,
) =>
  Effect.gen(function* ($) {
    return yield* $(
      query((db) =>
        db.transaction(async (tx) => {
          const [archived] = await tx
            .select()
            .from(archivedOrder)
            .where(eq(archivedOrder.id, input.archiveId))
            .limit(1);

          if (!archived) {
            throw new ServerError({
              tag: "NotFound",
              statusCode: 404,
              clientMessage: "That deleted order was not found",
            });
          }

          const snap = archived.snapshot as {
            order: Record<string, unknown>;
            items: Record<string, unknown>[];
            logs: Record<string, unknown>[];
          };

          const orderRow = reviveRow(order, snap.order);
          const itemRows = snap.items.map((r) => reviveRow(orderItem, r));
          const logRows = snap.logs.map((r) => reviveRow(orderLog, r));

          await tx.insert(order).values(orderRow);
          if (itemRows.length > 0) await tx.insert(orderItem).values(itemRows);
          if (logRows.length > 0) await tx.insert(orderLog).values(logRows);

          if (stockToReserveOnRestore(snap.order)) {
            for (const item of itemRows) {
              await tx
                .update(product)
                .set({
                  stock: sql`GREATEST(${product.stock} - ${item.quantity}, 0)`,
                })
                .where(eq(product.id, item.productId));
            }
          }

          await tx.delete(archivedOrder).where(eq(archivedOrder.id, archived.id));
          return { orderId: archived.orderId };
        }),
      ).pipe(
        Effect.catchAll((err) =>
          Effect.fail(
            err instanceof ServerError
              ? err
              : new ServerError({
                  tag: "RestoreFailed",
                  statusCode: 500,
                  clientMessage:
                    "Could not restore this order. A product in it may have been removed.",
                }),
          ),
        ),
      ),
    );
  });
