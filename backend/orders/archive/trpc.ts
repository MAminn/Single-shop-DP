import {
  runBackendEffect,
  serializeBackendEffectResult,
} from "#root/shared/backend/effect";
import { adminProcedure, provideDatabase, t } from "#root/shared/trpc/server";
import {
  listArchivedOrders,
  listArchivedOrdersSchema,
  restoreArchivedOrder,
  restoreArchivedOrderSchema,
} from "./service";

export const archivedOrdersRouter = t.router({
  list: adminProcedure.input(listArchivedOrdersSchema).query(async ({ ctx, input }) =>
    runBackendEffect(listArchivedOrders(input).pipe(provideDatabase(ctx))).then(
      serializeBackendEffectResult,
    ),
  ),
  restore: adminProcedure
    .input(restoreArchivedOrderSchema)
    .mutation(async ({ ctx, input }) =>
      runBackendEffect(
        restoreArchivedOrder(input).pipe(provideDatabase(ctx)),
      ).then(serializeBackendEffectResult),
    ),
});
