import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { trpc } from "#root/shared/trpc/client";
import { useCart } from "#root/lib/context/CartContext";
import { STORE_CURRENCY } from "#root/shared/config/branding";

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
export function CartQuickAdd({ limit = 4 }: { limit?: number }) {
  const { addItem, items } = useCart();
  const [products, setProducts] = useState<QuickProduct[]>([]);

  useEffect(() => {
    trpc.product.search
      .query({ limit: 12, includeOutOfStock: false })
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
  }, []);

  const inCart = new Set(items.map((i) => i.id));
  const chips = products.filter((p) => !inCart.has(p.id)).slice(0, limit);
  if (chips.length === 0) return null;

  return (
    <div className="mb-6">
      <p className="mb-2 text-[11px] uppercase tracking-wider text-stone-400">
        Add another
      </p>
      <div className="flex gap-2 overflow-x-auto pb-1">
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
            className="flex shrink-0 items-center gap-2 rounded-full border border-stone-200 bg-white py-1.5 pl-1.5 pr-3 text-left transition-colors hover:border-stone-900">
            {p.imageUrl ? (
              <img
                src={p.imageUrl}
                alt=""
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <span className="h-8 w-8 rounded-full bg-stone-100" />
            )}
            <span className="max-w-[120px] truncate text-xs font-medium text-stone-800">
              {p.name}
            </span>
            <span className="text-xs text-stone-500">
              {p.price.toFixed(0)} {STORE_CURRENCY}
            </span>
            <Plus className="h-3.5 w-3.5 text-stone-700" />
          </button>
        ))}
      </div>
    </div>
  );
}
