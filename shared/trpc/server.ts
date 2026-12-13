import { initTRPC, TRPCError } from "@trpc/server";
import {
	DatabaseClientService,
	type DatabaseClient,
} from "#root/shared/database/drizzle/db.js";
import { Effect } from "effect";
import superjson from "superjson";
import type { Context } from "./context.server";
import { ServerError } from "#root/shared/error/server.js";
import { isFullAdmin, isViewer } from "#root/shared/auth/roles";

/**
 * Initialization of tRPC backend
 * Should be done only once per backend!
 */
export const t = initTRPC.context<Context>().create({
	transformer: superjson,
});

/**
 * Export reusable router and procedure helpers
 * that can be used throughout the router
 */
export const router = t.router;
export const publicProcedure = t.procedure;

/**
 * Protected procedure - requires logged-in user
 * Blocks guest users
 */
export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
	if (!ctx.clientSession) {
		throw new TRPCError({
			code: "UNAUTHORIZED",
			message: "You must be logged in to access this resource",
		});
	}
	return next({
		ctx: {
			...ctx,
			clientSession: ctx.clientSession,
		},
	});
});

/**
 * Admin procedure - requires admin role (superadmin also passes: it's a superset of admin).
 *
 * A "viewer" account passes too, but only for reads: any attempt to change
 * something (a mutation) is refused. That keeps a look-but-don't-touch role
 * safe without every procedure having to know about it.
 */
export const adminProcedure = protectedProcedure.use(async ({ ctx, next, type }) => {
	const role = ctx.clientSession.role;
	if (isViewer(role)) {
		if (type !== "query") {
			throw new TRPCError({
				code: "FORBIDDEN",
				message: "This account is view-only",
			});
		}
	} else if (!isFullAdmin(role)) {
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "Admin access required",
		});
	}
	return next({
		ctx: {
			...ctx,
			clientSession: ctx.clientSession,
		},
	});
});

/**
 * Full-admin procedure - admin or superadmin, for reads as well as changes.
 * For things a viewer must not even see: user accounts, ad-platform keys.
 */
export const fullAdminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
	if (!isFullAdmin(ctx.clientSession.role)) {
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "Admin access required",
		});
	}
	return next({
		ctx: {
			...ctx,
			clientSession: ctx.clientSession,
		},
	});
});

/**
 * Superadmin procedure - requires the superadmin role specifically.
 * Reserved for the hidden prod->dev environment-sync tooling; regular
 * admins (even ones with full dashboard access) do not pass this gate.
 */
export const superadminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
	if (ctx.clientSession.role !== "superadmin") {
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "Superadmin access required",
		});
	}
	return next({
		ctx: {
			...ctx,
			clientSession: ctx.clientSession,
		},
	});
});

export const provideDatabase = (ctx: { db: DatabaseClient }) =>
	Effect.provideService(DatabaseClientService, ctx.db);
