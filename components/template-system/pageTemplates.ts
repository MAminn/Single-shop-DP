import {
  templateConfig,
  type TemplateCategory,
  type TemplateEntry,
} from "./templateConfig";

/** Which template category each page renders. */
const PAGE_CATEGORY: Record<string, TemplateCategory> = {
  "/pages/index": "landing",
  "/pages/shop": "sorting",
  "/pages/categories/@slug": "sorting",
  "/pages/featured/products": "sorting",
  "/pages/featured/brands": "sorting",
  "/pages/featured/men": "sorting",
  "/pages/featured/women": "sorting",
  "/pages/featured/products/@productId": "productPage",
  "/pages/featured/men/categories/@categoryId": "categoryPage",
  "/pages/featured/women/categories/@categoryId": "categoryPage",
  "/pages/cart": "cartPage",
  "/pages/checkout": "checkoutPage",
  "/pages/search": "searchResults",
};

/** These draw their own page on the minimal theme, so need no template. */
const OWN_PAGE_WHEN_MINIMAL = ["/pages/shop", "/pages/categories/@slug"];

/**
 * The template a page is about to render, so it can be downloaded first.
 * A wrong guess only costs a brief placeholder: the template then loads when
 * it renders.
 */
export function templateForPage(options: {
  pageId: string | null | undefined;
  selection?: Record<string, string | null | undefined>;
  isMinimal?: boolean;
  previewId?: string | null;
}): TemplateEntry | undefined {
  const { pageId, selection, isMinimal, previewId } = options;
  const category = pageId ? PAGE_CATEGORY[pageId] : undefined;
  if (!pageId || !category) return undefined;
  if (isMinimal && OWN_PAGE_WHEN_MINIMAL.includes(pageId)) return undefined;

  const entries = templateConfig[category];
  const find = (id: string | null | undefined) =>
    entries.find((entry) => entry.id === id);

  if (isMinimal && category === "productPage") return find("product-minimal");
  return find(previewId) ?? find(selection?.[category]) ?? entries[0];
}
