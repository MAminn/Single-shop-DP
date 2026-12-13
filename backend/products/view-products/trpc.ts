import {
	runBackendEffect,
	serializeBackendEffectResult,
} from "#root/shared/backend/effect";
import { provideDatabase, publicProcedure } from "#root/shared/trpc/server";
import { viewProducts, viewProductsSchema } from "./service";
import { canViewDashboard } from "#root/shared/auth/roles";

export const viewProductsProcedure = publicProcedure
	.input(viewProductsSchema)
	.query(async ({ ctx, input }) => {
		const isAdmin = canViewDashboard(ctx.clientSession?.role);
		const safeInput =
			input.includeHidden && !isAdmin ? { ...input, includeHidden: false } : input;

		return await runBackendEffect(
			viewProducts(safeInput).pipe(provideDatabase(ctx)),
		).then(serializeBackendEffectResult);
	});
