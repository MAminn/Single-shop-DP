import { db } from "#root/shared/database/drizzle/db";
import { order } from "#root/shared/database/drizzle/schema";
import { and, asc, inArray, isNotNull } from "drizzle-orm";
import { trackBostaDelivery, isBostaEnabled } from "./service";
import { applyBostaStatus } from "./apply-status";
import { BOSTA_STATE_NAMES } from "./status";

const TICK_INTERVAL_MS = 15 * 60_000;
/** Orders checked per round, least recently checked first. */
const BATCH_SIZE = 40;

let tickInFlight = false;

/**
 * Safety net for the webhook: asks Bosta where each still-open shipment is,
 * so a missed or rejected webhook never leaves an order stuck on "processing"
 * waiting for someone to check Bosta by hand.
 */
export async function pollOpenBostaOrders(): Promise<number> {
  if (!isBostaEnabled()) return 0;

  const open = await db()
    .select({
      id: order.id,
      trackingNumber: order.bostaTrackingNumber,
    })
    .from(order)
    .where(
      and(
        isNotNull(order.bostaTrackingNumber),
        inArray(order.status, ["processing", "shipped"]),
      ),
    )
    .orderBy(asc(order.bostaStatusUpdatedAt))
    .limit(BATCH_SIZE)
    .execute();

  let changed = 0;
  for (const row of open) {
    if (!row.trackingNumber) continue;
    const tracked = await trackBostaDelivery(row.trackingNumber);
    if (!tracked || tracked.stateCode === 0) continue;

    const result = await applyBostaStatus(db(), {
      orderId: row.id,
      trackingNumber: row.trackingNumber,
      state: {
        code: tracked.stateCode,
        value: BOSTA_STATE_NAMES[tracked.stateCode] ?? tracked.stateValue,
      },
      updatedAt: tracked.updatedAt,
      raw: { source: "poll", ...tracked },
    });
    if (result.changedTo) changed++;
  }
  return changed;
}

async function tick(): Promise<void> {
  if (tickInFlight) return;
  tickInFlight = true;
  try {
    const changed = await pollOpenBostaOrders();
    if (changed > 0) {
      console.info(`[BostaPoller] Updated ${changed} order(s) from Bosta`);
    }
  } catch (err) {
    console.error("[BostaPoller] Tick failed:", err);
  } finally {
    tickInFlight = false;
  }
}

/**
 * Starts the poller. Only in production, so a developer's machine (which may
 * hold the real Bosta key) never queries live shipments.
 */
export function startBostaStatusPoller(): { stop(): void } | null {
  if (process.env.NODE_ENV !== "production" || !isBostaEnabled()) return null;
  const intervalId = setInterval(() => void tick(), TICK_INTERVAL_MS);
  intervalId.unref?.();
  console.info(
    `[BostaPoller] Started — checking open shipments every ${TICK_INTERVAL_MS / 60_000}m`,
  );
  void tick();
  return { stop: () => clearInterval(intervalId) };
}
