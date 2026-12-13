import { describe, it, expect } from "vitest";
import { shouldFirePurchase } from "../should-fire-purchase";

const base = {
  orderId: "o1",
  isCod: false,
  paymentState: "success" as const,
  verifiedPaymentStatus: "paid" as string | null,
};

describe("shouldFirePurchase", () => {
  it("fires for an online payment the server says is paid", () => {
    expect(shouldFirePurchase(base)).toBe(true);
  });
  it("does not fire for a bare confirmation link", () => {
    expect(
      shouldFirePurchase({ ...base, paymentState: "none", verifiedPaymentStatus: null }),
    ).toBe(false);
  });
  it("does not fire for cash on delivery", () => {
    expect(shouldFirePurchase({ ...base, isCod: true })).toBe(false);
  });
  it.each(["pending", "cancelled", "failed"] as const)(
    "does not fire for %s",
    (paymentState) => {
      expect(shouldFirePurchase({ ...base, paymentState })).toBe(false);
    },
  );
  it.each([null, "pending", "failed", "processing", "not_required"])(
    "does not fire while the server status is %s",
    (verifiedPaymentStatus) => {
      expect(shouldFirePurchase({ ...base, verifiedPaymentStatus })).toBe(false);
    },
  );
  it("does not fire without an order id", () => {
    expect(shouldFirePurchase({ ...base, orderId: "" })).toBe(false);
  });
});
