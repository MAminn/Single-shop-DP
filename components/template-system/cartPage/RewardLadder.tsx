import React, { useEffect, useState } from "react";
import { Check, Gift, Percent, Truck } from "lucide-react";
import { trpc } from "#root/shared/trpc/client";
import { cn } from "#root/lib/utils";
import {
  buildRewardLadders,
  type LadderCartItem,
  type LadderOffer,
  type LadderStep,
} from "#root/shared/cart/reward-ladder";
import { OfferProgressBanner } from "./OfferProgressBanner";
import type { AppliedOfferSummary } from "./AppliedOffersSavings";

interface RewardLadderProps {
  items: LadderCartItem[];
  appliedOffers?: AppliedOfferSummary[];
  currency?: string;
}

function stepIcon(label: string) {
  const l = label.toLowerCase();
  if (l.includes("shipping")) return Truck;
  if (l.includes("free")) return Gift;
  return Percent;
}

function nextMessage(
  kind: "quantity" | "total",
  remaining: number,
  step: LadderStep,
  currency: string,
): string {
  const need =
    kind === "quantity"
      ? `${remaining} more ${remaining === 1 ? "bottle" : "bottles"}`
      : `${currency} ${Math.ceil(remaining).toLocaleString("en-US")} more`;
  return `Add ${need} to unlock ${step.rewardLabel.toLowerCase()}`;
}

/**
 * "Reward ladder" at the top of the cart: a progress bar with a milestone for
 * each active quantity / spend offer, and one line saying what the next one
 * needs. Falls back to the plain offer banner when no offer can be a
 * milestone.
 */
export function RewardLadder({
  items,
  appliedOffers = [],
  currency = "EGP",
}: RewardLadderProps) {
  const [offers, setOffers] = useState<LadderOffer[] | null>(null);

  useEffect(() => {
    trpc.offer.listActive
      .query()
      .then((res) => {
        setOffers(res.success && res.result ? (res.result as LadderOffer[]) : []);
      })
      .catch(() => setOffers([]));
  }, []);

  if (offers === null) return null;

  const ladders = buildRewardLadders(offers, items, currency);
  if (ladders.length === 0) {
    return (
      <OfferProgressBanner
        cartSubtotal={items.reduce((s, i) => s + i.price * i.quantity, 0)}
        cartQuantity={items.reduce((s, i) => s + i.quantity, 0)}
        appliedOffers={appliedOffers}
        currency={currency}
      />
    );
  }

  return (
    <div className="mb-6 space-y-3">
      {ladders.map((ladder) => {
        const n = ladder.steps.length;
        return (
          <div
            key={ladder.kind}
            className="rounded-lg border border-stone-200 bg-stone-50 px-4 pb-4 pt-3.5">
            <p
              className={cn(
                "text-[13px] font-medium leading-snug",
                ladder.next ? "text-stone-800" : "text-emerald-700",
              )}>
              {ladder.next
                ? nextMessage(
                    ladder.kind,
                    ladder.next.remaining,
                    ladder.next.step,
                    currency,
                  )
                : "You have unlocked every reward"}
            </p>

            <div className="relative mt-4 mb-9">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${Math.round(ladder.progress * 100)}%` }}
                />
              </div>
              {ladder.steps.map((step, i) => {
                const Icon = stepIcon(step.rewardLabel);
                return (
                  <div
                    key={step.offerId}
                    className="absolute top-1/2 flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                    style={{ left: `${((i + 1) / n) * 100}%` }}>
                    <span
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full border-2 bg-white",
                        step.unlocked
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-stone-300 text-stone-400",
                      )}>
                      {step.unlocked ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Icon className="h-3 w-3" />
                      )}
                    </span>
                    <span
                      className={cn(
                        "mt-1.5 text-center text-[10px] leading-tight",
                        step.unlocked
                          ? "font-semibold text-emerald-700"
                          : "text-stone-500",
                      )}>
                      {step.rewardLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
