export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

/** Bosta's delivery state codes (docs.bosta.co → "Bosta States"). */
export const BOSTA_STATE_NAMES: Record<number, string> = {
  10: "Pickup requested",
  11: "Waiting for route",
  20: "Route Assigned",
  21: "Picked up from business",
  22: "Picking up from consignee",
  23: "Picked up from consignee",
  24: "Received at warehouse",
  25: "Fulfilled",
  30: "In transit between Hubs",
  40: "Picking up",
  41: "Out for delivery",
  45: "Delivered",
  46: "Returned to business",
  47: "Exception",
  48: "Terminated",
  49: "Canceled",
  60: "Returned to stock",
  100: "Lost",
  101: "Damaged",
  102: "Investigation",
  103: "Awaiting your action",
  104: "Archived",
  105: "On hold",
};

/**
 * Where a Bosta state moves our order. `null` means "the order's status
 * doesn't change" (an exception, a hold, a lost parcel): the Bosta status
 * is still recorded so an admin can see it and decide.
 */
export function mapBostaStateToOrderStatus(stateCode: number): OrderStatus | null {
  switch (stateCode) {
    case 10: // Pickup requested
    case 11: // Waiting for route
    case 20: // Route assigned
      return "processing";
    case 21: // Picked up from business
    case 22:
    case 23:
    case 24: // Received at warehouse
    case 30: // In transit between hubs
    case 40:
    case 41: // Out for delivery
      return "shipped";
    case 45: // Delivered
      return "delivered";
    case 46: // Returned to business
    case 48: // Terminated
    case 49: // Canceled
      return "cancelled";
    default:
      // 47 Exception, 100 Lost, 101 Damaged, 102-105 investigation/hold/etc.
      return null;
  }
}

/**
 * The status the order should end up with after Bosta reports `mapped`.
 * Delivered and cancelled are final: a late or out-of-order message from
 * Bosta (or a status an admin set by hand) is never overwritten by it.
 */
export function nextOrderStatus(
  current: string,
  mapped: OrderStatus | null,
): OrderStatus | null {
  if (!mapped || mapped === current) return null;
  if (current === "delivered" || current === "cancelled") return null;
  return mapped;
}

/** Webhooks send `state` as a number; the tracking API sends { code, value }. */
export function normalizeBostaState(
  state: number | { code: number; value?: string },
): { code: number; value: string } {
  const code = typeof state === "number" ? state : state.code;
  const value =
    (typeof state === "object" && state.value) ||
    BOSTA_STATE_NAMES[code] ||
    `State ${code}`;
  return { code, value };
}
