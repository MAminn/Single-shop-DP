import React, { useEffect, useState } from "react";
import { Check, Gift, Percent, Truck } from "lucide-react";
import { trpc } from "#root/shared/trpc/client";
import { cn } from "#root/lib/utils";
import {
  buildRewardLadders,
  mergeRewardLadders,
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

function remainingText(step: LadderStep, remaining: number, currency: string): string {
  return step.unit === "quantity"
    ? `${remaining} more`
    : `${formatMoney(currency, Math.ceil(remaining))} more`;
}

function Track({ ladder }: { ladder: Ladder }) {
  const n = ladder.steps.length;
  const nextIdx = ladder.steps.findIndex((st) => !st.unlocked);
  return (
    // Line sits 15px down so it lines up with the headline's first row; the
    // right margin leaves room for the last label to stay inside the card.
    <div className="relative mb-[30px] me-9 ms-2.5 mt-5 sm:mb-8 sm:ms-2 sm:mt-[15px]">
      <div className="h-[3px] w-full -translate-y-[1.5px] rounded-full bg-white/15">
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
        const isNext = i === nextIdx;
        return (
          <div
            key={step.offerId}
            className="absolute top-0 flex w-28 -translate-x-1/2 flex-col items-center"
            style={{ left: `${((i + 1) / n) * 100}%` }}>
            <span
              className={cn(
                "flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border-2 text-[10px] font-bold sm:h-[22px] sm:w-[22px] sm:text-[11px]",
                step.unlocked
                  ? "text-[#0f1412]"
                  : isNext
                    ? "bg-[#1c1a18] text-white"
                    : "border-white/30 bg-[#1c1a18] text-white/80",
              )}
              style={
                step.unlocked
                  ? { background: TEAL, borderColor: TEAL }
                  : isNext
                    ? { borderColor: TEAL }
                    : undefined
              }>
              {step.unlocked ? (
                <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3" strokeWidth={3.5} />
              ) : step.unit === "quantity" ? (
                step.threshold
              ) : (
                <Icon className="h-3 w-3" />
              )}
            </span>
            <span
              className={cn(
                "-mt-0.5 whitespace-nowrap text-[10px] font-medium sm:text-[12px] sm:font-semibold sm:text-white",
                step.unlocked || isNext ? "text-white" : "text-[#a8a29e]",
              )}>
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

  // The chips are white-on-dark, so they keep a dark card without a ladder too
  const chips = children && (
    <div className="mb-4 rounded-2xl bg-[#1c1a18] px-3 py-2 empty:hidden sm:mb-6 sm:px-4">
      {children}
    </div>
  );

  if (offers === null) return <>{chips}</>;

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
        {chips}
      </>
    );
  }

  const ladder = mergeRewardLadders(ladders, items)!;
  const next = ladder.next;

  return (
    <div
      className="mb-4 overflow-hidden rounded-[22px] px-4 pb-3.5 pt-4 text-white sm:mb-6 sm:rounded-2xl sm:px-6 sm:py-4"
      style={{
        background:
          "radial-gradient(90% 160% at 100% 0%, rgba(79,227,193,0.12) 0%, rgba(79,227,193,0) 60%), linear-gradient(120deg,#1c1a18 0%,#201f1d 55%,#2a2d2a 100%)",
      }}>
      <div className="grid items-start gap-x-8 gap-y-1 sm:gap-y-3 md:grid-cols-[minmax(170px,auto)_1fr]">
        <div>
          {next ? (
            <>
              <p className="text-[15px] font-bold leading-tight sm:text-2xl sm:font-extrabold">
                {remainingText(next.step, next.remaining, currency)}{" "}
                <span className="me-1.5 ms-0.5 font-normal">→</span>
                <span style={{ color: TEAL }}>{next.step.rewardLabel}</span>
              </p>
              <p className="mt-0.5 hidden text-[12px] text-white/55 sm:block">{next.step.name}</p>
            </>
          ) : (
            <p className="text-lg font-extrabold leading-tight" style={{ color: TEAL }}>
              Every reward unlocked
            </p>
          )}
        </div>
        <Track ladder={ladder} />
      </div>

      {children && <div className="mt-1">{children}</div>}
    </div>
  );
}
