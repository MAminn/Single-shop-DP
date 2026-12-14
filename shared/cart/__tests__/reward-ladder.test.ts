import { describe, it, expect } from "vitest";
import { buildRewardLadders, type LadderOffer } from "../reward-ladder";

const offers: LadderOffer[] = [
  {
    id: "ship",
    name: "Free shipping",
    condition: { type: "quantity_threshold", minQuantity: 2 },
    reward: { type: "free_shipping" },
  },
  {
    id: "free",
    name: "Buy 3 get 1",
    condition: { type: "quantity_threshold", minQuantity: 3 },
    reward: { type: "free_items", quantity: 1, which: "cheapest" },
  },
  {
    id: "off",
    name: "Spend 3000",
    condition: { type: "cart_total", minTotal: 3000 },
    reward: { type: "fixed_off", amountOff: 500 },
  },
];

const item = (id: string, price = 650, quantity = 1) => ({ id, price, quantity });

describe("buildRewardLadders", () => {
  it("makes one ladder per kind, lowest milestone first", () => {
    const ladders = buildRewardLadders(offers, [item("a")]);
    expect(ladders.map((l) => l.kind)).toEqual(["quantity", "total"]);
    expect(ladders[0]!.steps.map((s) => s.threshold)).toEqual([2, 3]);
  });

  it("is empty when no offer can be a milestone", () => {
    expect(
      buildRewardLadders(
        [{ id: "x", name: "x", condition: { type: "always" }, reward: { type: "free_shipping" } }],
        [item("a")],
      ),
    ).toEqual([]);
  });

  it("fills partway toward the first milestone", () => {
    const [q] = buildRewardLadders(offers, [item("a")]);
    expect(q!.progress).toBeCloseTo(0.25); // 1 of 2 on the first of two segments
    expect(q!.next).toMatchObject({ remaining: 1 });
    expect(q!.next!.step.rewardLabel).toBe("Free shipping");
  });

  it("unlocks steps as the cart grows and reports the next one", () => {
    const [q] = buildRewardLadders(offers, [item("a", 650, 2)]);
    expect(q!.steps.map((s) => s.unlocked)).toEqual([true, false]);
    expect(q!.progress).toBeCloseTo(0.5);
    expect(q!.next!.step.name).toBe("Buy 3 get 1");
  });

  it("is full with nothing left to unlock", () => {
    const [q] = buildRewardLadders(offers, [item("a", 650, 3)]);
    expect(q!.progress).toBe(1);
    expect(q!.next).toBeNull();
  });

  it("does not count products an offer excludes", () => {
    const withExclusion = offers.map((o) =>
      o.id === "ship" ? { ...o, excludedProductIds: ["b"] } : o,
    );
    const [q] = buildRewardLadders(withExclusion, [item("a"), item("b")]);
    expect(q!.steps[0]!.unlocked).toBe(false);
    expect(q!.steps[1]!.unlocked).toBe(false);
  });

  it("works for the spend-amount ladder", () => {
    const ladders = buildRewardLadders(offers, [item("a", 1000, 1)]);
    const total = ladders.find((l) => l.kind === "total")!;
    expect(total.next).toMatchObject({ remaining: 2000 });
    expect(total.steps[0]!.rewardLabel).toBe("EGP 500 off");
  });
});

import { mergeRewardLadders } from "../reward-ladder";

describe("mergeRewardLadders", () => {
  it("puts bottle and spend milestones on ONE track, lowest first", () => {
    const cart = [item("a", 1000, 1)];
    const merged = mergeRewardLadders(buildRewardLadders(offers, cart), cart)!;
    // 2 bottles, 3 bottles, then 3000 EGP ≈ 3 bottles at EGP 1000 each
    expect(merged.steps.map((s) => s.rewardLabel)).toEqual([
      "Free shipping",
      "A free item",
      "EGP 500 off",
    ]);
  });

  it("reports the next step in its own unit", () => {
    const cart = [item("a", 1000, 1)];
    const merged = mergeRewardLadders(buildRewardLadders(offers, cart), cart)!;
    expect(merged.next!.step.name).toBe("Free shipping");
    expect(merged.next!.remaining).toBe(1);
  });

  it("is full once everything is unlocked", () => {
    const cart = [item("a", 1000, 8)];
    const merged = mergeRewardLadders(buildRewardLadders(offers, cart), cart)!;
    expect(merged.progress).toBe(1);
    expect(merged.next).toBeNull();
  });

  it("returns a lone ladder unchanged and nothing for none", () => {
    const only = buildRewardLadders([offers[0]!], [item("a")]);
    expect(mergeRewardLadders(only, [item("a")])).toBe(only[0]);
    expect(mergeRewardLadders([], [])).toBeNull();
  });
});
