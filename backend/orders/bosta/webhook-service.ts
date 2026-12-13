import { query } from "#root/shared/database/drizzle/db";
import { Effect } from "effect";
import { z } from "zod";
import { ServerError } from "#root/shared/error/server";
import { recordWebhookLog } from "#root/backend/orders/order-log";
import { applyBostaStatus } from "./apply-status";
import { normalizeBostaState } from "./status";

// ─── Webhook payload schema ───────────────────────────────────────────────────
// Bosta POSTs this JSON to our webhook URL on every status change.
// Their docs send `state` as a plain number (45 = Delivered); the tracking API
// sends { code, value } — accept both.

export const bostaWebhookSchema = z
  .object({
    state: z.union([
      z.number(),
      z.object({ code: z.number(), value: z.string().optional() }),
    ]),
    trackingNumber: z.string().optional().nullable(),
    /** The businessReference we set when creating the delivery = our order ID */
    businessReference: z.string().optional().nullable(),
    type: z.union([z.number(), z.string()]).optional(),
    cod: z.number().optional(),
    exceptionReason: z.string().optional().nullable(),
    exceptionCode: z.number().optional().nullable(),
    updatedAt: z.string().optional(),
    timeStamp: z.number().optional(),
  })
  .passthrough();

export type BostaWebhookPayload = z.infer<typeof bostaWebhookSchema>;

// ─── Processing ───────────────────────────────────────────────────────────────

export const processBostaWebhook = (
  payload: BostaWebhookPayload,
  authToken: string,
  expectedSecret: string,
) =>
  Effect.gen(function* ($) {
    // Validate secret
    if (authToken !== expectedSecret) {
      return yield* $(
        Effect.fail(
          new ServerError({
            tag: "Unauthorized",
            message: "Invalid Bosta webhook token",
            statusCode: 401,
            clientMessage: "Unauthorized",
          }),
        ),
      );
    }

    const orderId = payload.businessReference || null;
    const trackingNumber = payload.trackingNumber || null;
    if (!orderId && !trackingNumber) {
      // Nothing to match it to — ignore silently
      return { success: true, skipped: true };
    }

    const state = normalizeBostaState(payload.state);
    const updatedAt = payload.updatedAt
      ? payload.updatedAt
      : payload.timeStamp
        ? new Date(payload.timeStamp)
        : null;

    // Append-only, independent of the order row's single-slot bostaWebhookData.
    if (orderId) {
      yield* $(
        Effect.promise(() =>
          recordWebhookLog({
            webhookType: "delivery_status",
            provider: "bosta",
            payload: payload as unknown as Record<string, unknown>,
            orderId,
          }),
        ),
      );
    }

    return yield* $(
      query(async (db) => {
        const result = await applyBostaStatus(db, {
          orderId,
          trackingNumber,
          state,
          updatedAt,
          exceptionReason: payload.exceptionReason ?? null,
          raw: payload as unknown as Record<string, unknown>,
        });

        if (!result.matched) {
          // Delivery not linked to an order we know about — ignore
          return { success: true, skipped: true };
        }

        console.log(
          `[Bosta Webhook] ${orderId ?? trackingNumber} → ${result.changedTo ?? "status unchanged"} (Bosta: ${state.value})`,
        );
        return { success: true, skipped: false };
      }),
    );
  });
