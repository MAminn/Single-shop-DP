import type {
  OfferCondition,
  OfferReward,
} from "#root/shared/database/drizzle/schema";

export interface LadderOffer {
  id: string;
  name: string;
  condition: OfferCondition;
  reward: OfferReward;
  excludedProductIds?: string[] | null;
}

export interface LadderCartItem {
  id: string;
  price: number;
  quantity: number;
}

export interface LadderStep {
  offerId: string;
  name: string;
  /** What the customer gets, e.g. "Free shipping" or "EGP 500 off". */
  rewardLabel: string;
  /** Quantity or amount needed, depending on the ladder kind. */
  threshold: number;
  unlocked: boolean;
  /** What `threshold` and `remaining` are measured in. */
  unit: "quantity" | "total";
  /** How much more the cart needs to unlock this step (0 when unlocked). */
  remaining: number;
}

export interface RewardLadder {
  kind: "quantity" | "total";
  steps: LadderStep[];
  /** 0..1 position of the cart along the bar. Steps are evenly spaced. */
  progress: number;
  /** The next locked step, with how much more is needed. */
  next: { step: LadderStep; remaining: number } | null;
}

export function rewardLabel(reward: OfferReward, currency: string): string {
  switch (reward.type) {
    case "percentage_off":
      return `${reward.percentOff}% off`;
    case "fixed_off":
      return `${currency} ${reward.amountOff} off`;
    case "free_shipping":
      return "Free shipping";
    case "free_items":
      return reward.quantity > 1
        ? `${reward.quantity} free items`
        : "A free item";
    default:
      return "A discount";
  }
}

/**
 * Turns the store's active offers into "reward ladders": rows of milestones
 * the cart climbs (e.g. 2 bottles = free shipping, 3 = free bottle). Only
 * offers whose condition is a quantity or a cart total can be a milestone.
 * Products an offer excludes are left out of the count for that offer, the
 * same way the server does it. Nothing here is hard-coded: the milestones are
 * whatever offers are active.
 */
export function buildRewardLadders(
  offers: LadderOffer[],
  items: LadderCartItem[],
  currency = "EGP",
): RewardLadder[] {
  const ladders: RewardLadder[] = [];

  for (const kind of ["quantity", "total"] as const) {
    const wanted = kind === "quantity" ? "quantity_threshold" : "cart_total";
    const rungs = offers
      .filter((o) => o.condition.type === wanted)
      .map((offer) => {
        const excluded = new Set(offer.excludedProductIds ?? []);
        const counted = items.filter((i) => !excluded.has(i.id));
        const have =
          kind === "quantity"
            ? counted.reduce((s, i) => s + i.quantity, 0)
            : counted.reduce((s, i) => s + i.price * i.quantity, 0);
        const threshold =
          offer.condition.type === "quantity_threshold"
            ? offer.condition.minQuantity
            : offer.condition.type === "cart_total"
              ? offer.condition.minTotal
              : 0;
        return { offer, have, threshold };
      })
      .filter((r) => r.threshold > 0)
      .sort((a, b) => a.threshold - b.threshold);

    if (rungs.length === 0) continue;

    const steps: LadderStep[] = rungs.map((r) => ({
      offerId: r.offer.id,
      name: r.offer.name,
      rewardLabel: rewardLabel(r.offer.reward, currency),
      threshold: r.threshold,
      unlocked: r.have >= r.threshold,
      unit: kind,
      remaining: Math.max(0, r.threshold - r.have),
    }));

    // Evenly spaced milestones. Every unlocked step fills its segment; the
    // first locked step fills partway, based on how close the cart is to it.
    const n = steps.length;
    const nextIndex0 = steps.findIndex((s) => !s.unlocked);
    let progress = 1;
    let remaining = 0;
    if (nextIndex0 >= 0) {
      const rung = rungs[nextIndex0]!;
      const from = nextIndex0 === 0 ? 0 : steps[nextIndex0 - 1]!.threshold;
      const fraction = (rung.have - from) / (rung.threshold - from);
      progress = (nextIndex0 + Math.min(1, Math.max(0, fraction))) / n;
      remaining = Math.max(0, rung.threshold - rung.have);
    }

    const nextStep = nextIndex0 >= 0 ? steps[nextIndex0]! : null;
    ladders.push({
      kind,
      steps,
      progress: Math.min(1, Math.max(0, progress)),
      next: nextStep
        ? {
            step: nextStep,
            remaining,
          }
        : null,
    });
  }

  return ladders;
}

/**
 * One track for the whole cart. Offers measured in bottles and offers measured
 * in money can't share a number line, so spend milestones are converted to
 * "about this many bottles" using the cart's average price. Steps keep their
 * own unit for the "how much more" message; only their position on the track
 * uses the estimate. With a single ladder this just returns it.
 */
export function mergeRewardLadders(
  ladders: RewardLadder[],
  items: LadderCartItem[],
): RewardLadder | null {
  if (ladders.length === 0) return null;
  if (ladders.length === 1) return ladders[0]!;

  const qty = items.reduce((s, i) => s + i.quantity, 0);
  const value = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const avgPrice = qty > 0 && value > 0 ? value / qty : 1;
  const eq = (st: LadderStep) =>
    st.unit === "quantity" ? st.threshold : st.threshold / avgPrice;

  const steps = ladders.flatMap((l) => l.steps).sort((a, b) => eq(a) - eq(b));
  const n = steps.length;
  const nextIdx = steps.findIndex((st) => !st.unlocked);

  let progress = 1;
  if (nextIdx >= 0) {
    const from = nextIdx === 0 ? 0 : eq(steps[nextIdx - 1]!);
    const to = eq(steps[nextIdx]!);
    const fraction = to > from ? (qty - from) / (to - from) : 0;
    progress = (nextIdx + Math.min(1, Math.max(0, fraction))) / n;
  }

  const next = nextIdx >= 0 ? steps[nextIdx]! : null;
  return {
    kind: "quantity",
    steps,
    progress: Math.min(1, Math.max(0, progress)),
    next: next ? { step: next, remaining: next.remaining } : null,
  };
}
