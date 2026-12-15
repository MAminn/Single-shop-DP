import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { trpc } from "#root/shared/trpc/client";
import { useCart } from "#root/lib/context/CartContext";
import { useLayoutSettings } from "#root/frontend/contexts/LayoutSettingsContext";
import { pickCartSuggestions } from "./suggestions";

interface QuickProduct {
  id: string;
  name: string;
  price: number;
  stock: number;
  imageUrl?: string;
  categoryName?: string;
}

/**
 * "Add another" chips under the reward ladder: a few in-stock products that
 * are not in the cart yet, one tap to add.
 */
export function CartQuickAdd({ limit = 5 }: { limit?: number }) {
  const { addItem, items } = useCart();
  const [products, setProducts] = useState<QuickProduct[]>([]);
  const curatedIds = useLayoutSettings().cartSuggestionIds;
  const curatedKey = (curatedIds ?? []).join(",");

  useEffect(() => {
    const ids = curatedKey ? curatedKey.split(",") : [];
    trpc.product.search
      .query(
        ids.length > 0
          ? { limit: Math.min(100, ids.length), includeOutOfStock: false, productIds: ids }
          : { limit: 12, includeOutOfStock: false },
      )
      .then((res) => {
        if (!res.success || !res.result) return;
        setProducts(
          res.result.items
            .filter((p) => p.stock > 0)
            .map((p) => ({
              id: p.id,
              name: p.name,
              price: Number(p.discountPrice ?? p.price),
              stock: p.stock,
              imageUrl: p.imageUrl
                ? p.imageUrl.startsWith("http")
                  ? p.imageUrl
                  : `/uploads/${p.imageUrl}`
                : undefined,
              categoryName: p.categoryName || undefined,
            })),
        );
      })
      .catch(() => {});
  }, [curatedKey]);

  const inCart = new Set(items.map((i) => i.id));
  const chips = pickCartSuggestions(
    products,
    curatedIds,
    inCart,
    curatedKey ? 12 : limit,
  );
  if (chips.length === 0) return null;

  return (
    <div className="mt-1 flex gap-2 sm:mt-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {chips.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() =>
            addItem(
              {
                id: p.id,
                name: p.name,
                price: p.price,
                stock: p.stock,
                imageUrl: p.imageUrl,
                categoryName: p.categoryName,
                available: true,
              },
              1,
              {},
            )
          }
          aria-label={`Add ${p.name}`}
          className="flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/10 py-1 pl-1 pr-1.5 text-left transition-colors hover:bg-white/20">
          {p.imageUrl ? (
            <img
              src={p.imageUrl}
              alt=""
              className="h-[30px] w-[30px] rounded-full bg-white object-cover sm:h-8 sm:w-8"
            />
          ) : (
            <span className="h-[30px] w-[30px] rounded-full bg-white/20 sm:h-8 sm:w-8" />
          )}
          <span className="max-w-[140px] truncate text-[12.5px] font-medium text-white sm:text-[13px] sm:font-semibold">
            {p.name}
          </span>
          <span
            className="flex h-[26px] w-[26px] items-center justify-center rounded-full text-[#0f1412] sm:h-7 sm:w-7"
            style={{ background: "#4fe3c1" }}>
            <Plus className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
        </button>
      ))}
    </div>
  );
}
