import {
  runBackendEffect,
  serializeBackendEffectResult,
} from "#root/shared/backend/effect";
import { adminProcedure, provideDatabase } from "#root/shared/trpc/server";
import {
  listProductsForOrdering,
  reorderProducts,
  reorderProductsSchema,
} from "./service";

export const listProductsForOrderingProcedure = adminProcedure.query(
  async ({ ctx }) =>
    runBackendEffect(listProductsForOrdering().pipe(provideDatabase(ctx))).then(
      serializeBackendEffectResult,
    ),
);

export const reorderProductsProcedure = adminProcedure
  .input(reorderProductsSchema)
  .mutation(async ({ ctx, input }) =>
    runBackendEffect(reorderProducts(input).pipe(provideDatabase(ctx))).then(
      serializeBackendEffectResult,
    ),
  );
