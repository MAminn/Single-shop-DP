import { describe, it, expect, vi, beforeEach } from "vitest";
import { purchaseEventId } from "#root/shared/tracking/purchase-event-id";

const processTrackingBeacon = vi.fn(async () => {});
vi.mock("#root/backend/pixel-tracking/delivery-pipeline", () => ({
  processTrackingBeacon: (...args: unknown[]) =>
    (processTrackingBeacon as (...a: unknown[]) => unknown)(...args),
}));
vi.mock("#root/server/routes/track", () => ({ hashIp: () => "hash" }));

import { sendDeferredCodPurchaseEvent } from "../deferred-cod-purchase";

const fakeDb = {
  select: () => ({
    from: () => ({ where: () => ({ execute: async () => [] }) }),
  }),
} as never;

const order = {
  id: "order-123",
  customerName: "Test Customer",
  customerEmail: "test@example.com",
  customerPhone: "01000000000",
  shippingCountry: "EG",
  total: "650",
  checkoutFbp: null,
  checkoutFbc: null,
  checkoutIp: null,
  checkoutUserAgent: null,
};

describe("deferred COD purchase event", () => {
  beforeEach(() => processTrackingBeacon.mockClear());

  it("uses the same event ID for the same order every time", async () => {
    await sendDeferredCodPurchaseEvent(fakeDb, order);
    await sendDeferredCodPurchaseEvent(fakeDb, order);

    const ids = processTrackingBeacon.mock.calls.map(
      (call) => (call as unknown as [{ eventId: string }[]])[0][0]!.eventId,
    );
    expect(ids).toEqual([purchaseEventId("order-123"), purchaseEventId("order-123")]);
  });

  it("uses a different event ID for a different order", () => {
    expect(purchaseEventId("a")).not.toBe(purchaseEventId("b"));
  });
});
