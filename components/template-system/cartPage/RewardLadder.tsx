import React, { useEffect, useState } from "react";
import { Check, Gift, Percent, Truck } from "lucide-react";
import { trpc } from "#root/shared/trpc/client";
import { cn } from "#root/lib/utils";
import {
  buildRewardLadders,
  type LadderCartItem,
  type LadderOffer,
  type LadderStep,
  type RewardLadder as Ladder,
} from "#root/shared/cart/reward-ladder";
import { OfferProgressBanner } from "./OfferProgressBanner";
import type { AppliedOfferSummary } from "./AppliedOffersSavings";
import { formatMoney } from "./CartExtras";

interface RewardLadderProps {
  items: LadderCartItem[];
  appliedOffers?: AppliedOfferSummary[];
  currency?: string;
  /** Quick-add chips etc. — rendered inside the dark card, under the track. */
  children?: React.ReactNode;
}

const TEAL = "#4fe3c1";

function stepIcon(label: string) {
  const l = label.toLowerCase();
  if (l.includes("shipping")) return Truck;
  if (l.includes("free")) return Gift;
  return Percent;
}

function remainingText(ladder: Ladder, currency: string): string {
  const r = ladder.next!.remaining;
  return ladder.kind === "quantity"
    ? `${r} more`
    : `${formatMoney(currency, Math.ceil(r))} more`;
}

function Track({ ladder }: { ladder: Ladder }) {
  const n = ladder.steps.length;
  return (
    <div className="relative mx-3 mb-6 mt-2">
      <div className="h-[3px] w-full rounded-full bg-white/15">
        <div
          className="h-full rounded-full"
          style={{
            width: `${Math.round(ladder.progress * 100)}%`,
            background: TEAL,
          }}
        />
      </div>
      {ladder.steps.map((step: LadderStep, i) => {
        const Icon = stepIcon(step.rewardLabel);
        return (
          <div
            key={step.offerId}
            className="absolute top-[1.5px] flex w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ left: `${((i + 1) / n) * 100}%` }}>
            <span
              className={cn(
                "flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 text-[9px] font-bold",
                step.unlocked
                  ? "text-[#0f1412]"
                  : "border-white/40 bg-[#1c1917] text-white",
              )}
              style={
                step.unlocked
                  ? { background: TEAL, borderColor: TEAL }
                  : undefined
              }>
              {step.unlocked ? (
                <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
              ) : ladder.kind === "quantity" ? (
                step.threshold
              ) : (
                <Icon className="h-2.5 w-2.5" />
              )}
            </span>
            <span className="mt-2 whitespace-nowrap text-[10px] font-medium text-white/80">
              {step.rewardLabel}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Reward ladder: one dark card at the top of the cart. Left, what the next
 * reward needs; right, a track with a milestone for every active quantity /
 * spend offer; under it, the quick-add chips (children). Falls back to the
 * plain offer banner when no offer can be a milestone.
 */
export function RewardLadder({
  items,
  appliedOffers = [],
  currency = "EGP",
  children,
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

  if (offers === null) return <>{children}</>;

  const ladders = buildRewardLadders(offers, items, currency);
  if (ladders.length === 0) {
    return (
      <>
        <OfferProgressBanner
          cartSubtotal={items.reduce((s, i) => s + i.price * i.quantity, 0)}
          cartQuantity={items.reduce((s, i) => s + i.quantity, 0)}
          appliedOffers={appliedOffers}
          currency={currency}
        />
        {children}
      </>
    );
  }

  const primary = ladders.find((l) => l.next) ?? ladders[0]!;
  const allDone = ladders.every((l) => !l.next);

  return (
    <div
      className="mb-6 overflow-hidden rounded-2xl px-5 py-4 text-white sm:px-6"
      style={{
        background:
          "radial-gradient(120% 140% at 100% 0%, rgba(79,227,193,0.14) 0%, rgba(79,227,193,0) 55%), linear-gradient(135deg,#1b1917 0%,#12100f 100%)",
      }}>
      <div className="grid items-center gap-x-8 gap-y-3 md:grid-cols-[minmax(170px,auto)_1fr]">
        <div>
          {allDone ? (
            <p className="text-lg font-extrabold leading-tight" style={{ color: TEAL }}>
              Every reward unlocked
            </p>
          ) : (
            <p className="text-xl font-extrabold leading-tight sm:text-2xl">
              {remainingText(primary, currency)} <span className="font-normal">→</span>{" "}
              <span style={{ color: TEAL }}>{primary.next!.step.rewardLabel}</span>
            </p>
          )}
          {!allDone && (
            <p className="mt-0.5 text-[11px] text-white/60">
              {primary.next!.step.name}
            </p>
          )}
        </div>

        <div>
          {ladders.map((ladder) => (
            <div key={ladder.kind}>
              {ladders.length > 1 && ladder.next && ladder !== primary && (
                <p className="mb-1 text-[11px] text-white/60">
                  {remainingText(ladder, currency)} →{" "}
                  {ladder.next.step.rewardLabel.toLowerCase()}
                </p>
              )}
              <Track ladder={ladder} />
            </div>
          ))}
        </div>
      </div>

      {children && <div className="mt-1">{children}</div>}
    </div>
  );
}
