import { order } from "#root/shared/database/drizzle/schema";
import type { DatabaseClient } from "#root/shared/database/drizzle/db";
import { eq, or } from "drizzle-orm";
import { logOrderEvent } from "#root/backend/orders/order-log";
import { enqueueReviewCheckForOrder } from "#root/backend/email-automations/triggers/order-delivered";
import { mapBostaStateToOrderStatus, nextOrderStatus } from "./status";

export interface BostaStatusUpdate {
  /** Our order ID (the businessReference we gave Bosta), if the message has one. */
  orderId?: string | null;
  trackingNumber?: string | null;
  state: { code: number; value: string };
  updatedAt?: string | Date | null;
  exceptionReason?: string | null;
  /** The raw webhook or tracking response, kept on the order for reference. */
  raw: Record<string, unknown>;
}

/**
 * Record a Bosta state on the matching order and, where it means the order
 * has moved on, move its status too. Shared by the webhook and the
 * background poller so both behave identically.
 */
export async function applyBostaStatus(
  db: DatabaseClient,
  update: BostaStatusUpdate,
): Promise<{ matched: boolean; changedTo: string | null }> {
  const match = [
    update.orderId ? eq(order.id, update.orderId) : undefined,
    update.trackingNumber
      ? eq(order.bostaTrackingNumber, update.trackingNumber)
      : undefined,
  ].filter((c): c is NonNullable<typeof c> => c !== undefined);
  if (match.length === 0) return { matched: false, changedTo: null };

  const [existing] = await db
    .select({
      id: order.id,
      status: order.status,
      customerEmail: order.customerEmail,
      customerName: order.customerName,
    })
    .from(order)
    .where(or(...match))
    .limit(1)
    .execute();

  // Not an order of ours (e.g. a delivery made straight in Bosta).
  if (!existing) return { matched: false, changedTo: null };

  const newStatus = nextOrderStatus(
    existing.status,
    mapBostaStateToOrderStatus(update.state.code),
  );

  await db
    .update(order)
    .set({
      ...(newStatus ? { status: newStatus } : {}),
      bostaStatus: update.state.value,
      bostaStatusCode: String(update.state.code),
      bostaStatusUpdatedAt: update.updatedAt ? new Date(update.updatedAt) : new Date(),
      bostaWebhookData: update.raw,
      updatedAt: new Date(),
    })
    .where(eq(order.id, existing.id))
    .execute();

  if (newStatus) {
    await logOrderEvent({
      orderId: existing.id,
      action: "bosta_status_updated",
      oldStatus: existing.status,
      newStatus,
      note: `Bosta reported "${update.state.value}" (code ${update.state.code})`,
    });

    if (newStatus === "delivered") {
      await enqueueReviewCheckForOrder({
        orderId: existing.id,
        customerEmail: existing.customerEmail,
        customerName: existing.customerName,
      });
    }
  } else if (update.state.code === 47 && update.exceptionReason) {
    // The order stays where it is, but the admin should see why Bosta stalled.
    await logOrderEvent({
      orderId: existing.id,
      action: "bosta_status_updated",
      oldStatus: existing.status,
      newStatus: existing.status,
      note: `Bosta exception: ${update.exceptionReason}`,
    });
  }

  return { matched: true, changedTo: newStatus };
}
