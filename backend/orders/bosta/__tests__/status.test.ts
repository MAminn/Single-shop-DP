import { describe, it, expect } from "vitest";
import {
  mapBostaStateToOrderStatus,
  nextOrderStatus,
  normalizeBostaState,
} from "../status";
import { bostaWebhookSchema } from "../webhook-service";

describe("Bosta state → order status", () => {
  it("maps the states Bosta documents", () => {
    expect(mapBostaStateToOrderStatus(10)).toBe("processing");
    expect(mapBostaStateToOrderStatus(21)).toBe("shipped");
    expect(mapBostaStateToOrderStatus(41)).toBe("shipped"); // out for delivery
    expect(mapBostaStateToOrderStatus(45)).toBe("delivered");
    expect(mapBostaStateToOrderStatus(46)).toBe("cancelled"); // returned
    expect(mapBostaStateToOrderStatus(48)).toBe("cancelled"); // terminated
    expect(mapBostaStateToOrderStatus(49)).toBe("cancelled"); // canceled
  });

  it("leaves the order alone for exceptions, holds and lost parcels", () => {
    for (const code of [47, 100, 101, 102, 103, 104, 105]) {
      expect(mapBostaStateToOrderStatus(code), String(code)).toBeNull();
    }
  });
});

describe("nextOrderStatus", () => {
  it("moves an open order forward", () => {
    expect(nextOrderStatus("processing", "shipped")).toBe("shipped");
    expect(nextOrderStatus("shipped", "delivered")).toBe("delivered");
  });

  it("never changes a delivered or cancelled order", () => {
    expect(nextOrderStatus("delivered", "shipped")).toBeNull();
    expect(nextOrderStatus("delivered", "cancelled")).toBeNull();
    expect(nextOrderStatus("cancelled", "shipped")).toBeNull();
  });

  it("does nothing when there is no change", () => {
    expect(nextOrderStatus("shipped", "shipped")).toBeNull();
    expect(nextOrderStatus("shipped", null)).toBeNull();
  });
});

describe("Bosta webhook payload", () => {
  it("accepts state as a number, as Bosta's docs send it", () => {
    const parsed = bostaWebhookSchema.safeParse({
      _id: "abc",
      trackingNumber: "5156742410",
      state: 45,
      businessReference: "0193a7b2-1234-7abc-def0-123456789abc",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(normalizeBostaState(parsed.data.state)).toEqual({
        code: 45,
        value: "Delivered",
      });
    }
  });

  it("still accepts state as { code, value }", () => {
    const parsed = bostaWebhookSchema.safeParse({
      trackingNumber: "1",
      state: { code: 41, value: "Out for delivery" },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(normalizeBostaState(parsed.data.state)).toEqual({
        code: 41,
        value: "Out for delivery",
      });
    }
  });

  it("rejects a payload with no state", () => {
    expect(bostaWebhookSchema.safeParse({ trackingNumber: "1" }).success).toBe(false);
  });
});
