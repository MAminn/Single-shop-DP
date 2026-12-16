import type React from "react";
import { lazyTemplate, type LazyTemplate } from "./lazyTemplate";

// Each template is its own download; see lazyTemplate.
const HomeFeaturedProducts = lazyTemplate(() =>
  import("./home/HomeFeaturedProducts").then((m) => m.HomeFeaturedProducts),
);
const ModernHomeTemplateV2 = lazyTemplate(() =>
  import("./home/ModernHomeTemplateV2").then((m) => m.ModernHomeTemplateV2),
);
const LandingTemplateModern = lazyTemplate(() =>
  import("./landing/LandingTemplateModern").then((m) => m.LandingTemplateModern),
);
const LandingTemplateClassic = lazyTemplate(() =>
  import("./landing/LandingTemplateClassic").then((m) => m.LandingTemplateClassic),
);
const LandingTemplateEditorial = lazyTemplate(() =>
  import("./landing/LandingTemplateEditorial").then((m) => m.LandingTemplateEditorial),
);
const LandingTemplateMinimal = lazyTemplate(() =>
  import("./landing/LandingTemplateMinimal").then((m) => m.LandingTemplateMinimal),
);
const ProductPageModernSplit = lazyTemplate(() =>
  import("./productPage/ProductPageModernSplit").then((m) => m.ProductPageModernSplit),
);
const ProductPageClassic = lazyTemplate(() =>
  import("./productPage/ProductPageClassic").then((m) => m.ProductPageClassic),
);
const ProductPageEditorial = lazyTemplate(() =>
  import("./productPage/ProductPageEditorial").then((m) => m.ProductPageEditorial),
);
const ProductPageTechnical = lazyTemplate(() =>
  import("./productPage/ProductPageTechnical").then((m) => m.ProductPageTechnical),
);
const ProductPageMinimal = lazyTemplate(() =>
  import("./productPage/ProductPageMinimal").then((m) => m.ProductPageMinimal),
);
const ProductPagePerce = lazyTemplate(() =>
  import("./productPage/ProductPagePerce").then((m) => m.ProductPagePerce),
);
const CategoryPageGridWithFilters = lazyTemplate(() =>
  import("./categoryPage/CategoryPageGridWithFilters").then((m) => m.CategoryPageGridWithFilters),
);
const CategoryGridClassic = lazyTemplate(() =>
  import("./categoryPage/CategoryGridClassic").then((m) => m.CategoryGridClassic),
);
const CategoryHeroSplit = lazyTemplate(() =>
  import("./categoryPage/CategoryHeroSplit").then((m) => m.CategoryHeroSplit),
);
const CategoryMinimal = lazyTemplate(() =>
  import("./categoryPage/CategoryMinimal").then((m) => m.CategoryMinimal),
);
const CategoryShowcase = lazyTemplate(() =>
  import("./categoryPage/CategoryShowcase").then((m) => m.CategoryShowcase),
);
const SortingMinimalTemplate = lazyTemplate(() =>
  import("./sorting/SortingMinimalTemplate").then((m) => m.SortingMinimalTemplate),
);
const CartPageModernTemplate = lazyTemplate(() =>
  import("./cartPage/CartPageModernTemplate").then((m) => m.CartPageModernTemplate),
);
const CheckoutPageModernTemplate = lazyTemplate(() =>
  import("./checkoutPage/CheckoutPageModernTemplate").then((m) => m.CheckoutPageModernTemplate),
);
const SearchResultsGrid = lazyTemplate(() =>
  import("./searchResults/SearchResultsGrid").then((m) => m.SearchResultsGrid),
);
const SearchResultsMinimal = lazyTemplate(() =>
  import("./searchResults/SearchResultsMinimal").then((m) => m.SearchResultsMinimal),
);
const SortingEditorialTemplate = lazyTemplate(() =>
  import("./sorting/SortingEditorialTemplate").then((m) => m.SortingEditorialTemplate),
);
const CartPageEditorialTemplate = lazyTemplate(() =>
  import("./cartPage/CartPageEditorialTemplate").then((m) => m.CartPageEditorialTemplate),
);
const CartPageMinimalTemplate = lazyTemplate(() =>
  import("./cartPage/CartPageMinimalTemplate").then((m) => m.CartPageMinimalTemplate),
);
const CheckoutPageEditorialTemplate = lazyTemplate(() =>
  import("./checkoutPage/CheckoutPageEditorialTemplate").then((m) => m.CheckoutPageEditorialTemplate),
);
const SearchResultsEditorial = lazyTemplate(() =>
  import("./searchResults/SearchResultsEditorial").then((m) => m.SearchResultsEditorial),
);
const LandingTemplateNoir = lazyTemplate(() =>
  import("./noir/LandingTemplateNoir").then((m) => m.LandingTemplateNoir),
);
const LandingNoirPreview = lazyTemplate(() =>
  import("./noir/LandingNoirPreview").then((m) => m.LandingNoirPreview),
);
const ProductPageNoir = lazyTemplate(() =>
  import("./noir/ProductPageNoir").then((m) => m.ProductPageNoir),
);
const SortingNoirTemplate = lazyTemplate(() =>
  import("./noir/SortingNoirTemplate").then((m) => m.SortingNoirTemplate),
);
const ProductPageNoirPreview = lazyTemplate(() =>
  import("./noir/NoirPreviews").then((m) => m.ProductPageNoirPreview),
);
const SortingNoirPreview = lazyTemplate(() =>
  import("./noir/NoirPreviews").then((m) => m.SortingNoirPreview),
);
const LandingModernPreview = lazyTemplate(() =>
  import("./previews/LandingPreviews").then((m) => m.LandingModernPreview),
);
const LandingClassicPreview = lazyTemplate(() =>
  import("./previews/LandingPreviews").then((m) => m.LandingClassicPreview),
);
const LandingEditorialPreview = lazyTemplate(() =>
  import("./previews/LandingPreviews").then((m) => m.LandingEditorialPreview),
);
const LandingMinimalPreview = lazyTemplate(() =>
  import("./previews/LandingPreviews").then((m) => m.LandingMinimalPreview),
);
const ProductPageClassicPreview = lazyTemplate(() =>
  import("./previews/ProductPagePreviews").then((m) => m.ProductPageClassicPreview),
);
const ProductPageEditorialPreview = lazyTemplate(() =>
  import("./previews/ProductPagePreviews").then((m) => m.ProductPageEditorialPreview),
);
const ProductPageTechnicalPreview = lazyTemplate(() =>
  import("./previews/ProductPagePreviews").then((m) => m.ProductPageTechnicalPreview),
);
const ProductPageMinimalPreview = lazyTemplate(() =>
  import("./previews/ProductPagePreviews").then((m) => m.ProductPageMinimalPreview),
);
const ProductPageModernSplitPreview = lazyTemplate(() =>
  import("./previews/ProductPagePreviews").then((m) => m.ProductPageModernSplitPreview),
);
const ProductPagePercePreview = lazyTemplate(() =>
  import("./previews/ProductPagePreviews").then((m) => m.ProductPagePercePreview),
);
const CategoryGridClassicPreview = lazyTemplate(() =>
  import("./previews/CategoryPagePreviews").then((m) => m.CategoryGridClassicPreview),
);
const CategoryHeroSplitPreview = lazyTemplate(() =>
  import("./previews/CategoryPagePreviews").then((m) => m.CategoryHeroSplitPreview),
);
const CategoryMinimalPreview = lazyTemplate(() =>
  import("./previews/CategoryPagePreviews").then((m) => m.CategoryMinimalPreview),
);
const CategoryShowcasePreview = lazyTemplate(() =>
  import("./previews/CategoryPagePreviews").then((m) => m.CategoryShowcasePreview),
);
const CategoryGridWithFiltersPreview = lazyTemplate(() =>
  import("./previews/CategoryPagePreviews").then((m) => m.CategoryGridWithFiltersPreview),
);
const HomeFeaturedProductsPreview = lazyTemplate(() =>
  import("./previews/OtherPreviews").then((m) => m.HomeFeaturedProductsPreview),
);
const ModernHomeTemplateV2Preview = lazyTemplate(() =>
  import("./previews/OtherPreviews").then((m) => m.ModernHomeTemplateV2Preview),
);
const SearchResultsGridPreview = lazyTemplate(() =>
  import("./previews/OtherPreviews").then((m) => m.SearchResultsGridPreview),
);
const SearchResultsMinimalPreview = lazyTemplate(() =>
  import("./previews/OtherPreviews").then((m) => m.SearchResultsMinimalPreview),
);
const SortingMinimalPreview = lazyTemplate(() =>
  import("./previews/OtherPreviews").then((m) => m.SortingMinimalPreview),
);
const CartPageModernPreview = lazyTemplate(() =>
  import("./previews/OtherPreviews").then((m) => m.CartPageModernPreview),
);
const CheckoutPageModernPreview = lazyTemplate(() =>
  import("./previews/OtherPreviews").then((m) => m.CheckoutPageModernPreview),
);
const SortingEditorialPreview = lazyTemplate(() =>
  import("./previews/EditorialPreviews").then((m) => m.SortingEditorialPreview),
);
const CartPageEditorialPreview = lazyTemplate(() =>
  import("./previews/EditorialPreviews").then((m) => m.CartPageEditorialPreview),
);
const CheckoutPageEditorialPreview = lazyTemplate(() =>
  import("./previews/EditorialPreviews").then((m) => m.CheckoutPageEditorialPreview),
);
const SearchResultsEditorialPreview = lazyTemplate(() =>
  import("./previews/EditorialPreviews").then((m) => m.SearchResultsEditorialPreview),
);


/**
 * Template System Configuration
 *
 * Central registry for all template components in the system.
 * Provides type-safe access to template components by category and ID.
 */

// Define valid template categories
export type TemplateCategory =
  | "landing"
  | "home"
  | "sorting"
  | "productPage"
  | "categoryPage"
  | "cartPage"
  | "checkoutPage"
  | "searchResults";

// Define the structure for a template entry
export interface TemplateEntry<TProps = any> {
  id: string;
  label: string;
  component: React.FC<TProps> & Pick<LazyTemplate, "preload">;
  previewComponent: LazyTemplate; // Preview-safe component for admin
}

// Define the structure for the entire template config
export interface TemplateConfig {
  landing: TemplateEntry[];
  home: TemplateEntry[];
  sorting: TemplateEntry[];
  productPage: TemplateEntry[];
  categoryPage: TemplateEntry[];
  cartPage: TemplateEntry[];
  checkoutPage: TemplateEntry[];
  searchResults: TemplateEntry[];
}

/**
 * Template Registry
 *
 * Centralized configuration for all available templates.
 * Add new templates here to make them available throughout the application.
 */
// Reserved template IDs — Noir (Demo 5):
//   "landing-noir" — registered below (Phase 2)
//   "product-noir", "sorting-noir" — registered below (Phase 3)
//   "cart-noir", "checkout-noir" — land in Phase 4.
// Do NOT register the remaining IDs yet — the admin selector must not show them.
export const templateConfig: TemplateConfig = {
  landing: [
    {
      id: "landing-modern",
      label: "Demo 1: Modern (Default)",
      component: LandingTemplateModern,
      previewComponent: LandingModernPreview,
    },
    {
      id: "landing-editorial",
      label: "Demo 2: Editorial (Premium Luxury)",
      component: LandingTemplateEditorial,
      previewComponent: LandingEditorialPreview,
    },
    {
      id: "landing-classic",
      label: "Demo 3: Classic (Commerce-First)",
      component: LandingTemplateClassic,
      previewComponent: LandingClassicPreview,
    },
    {
      id: "landing-minimal",
      label: "Demo 4: Minimal (Typography-First)",
      component: LandingTemplateMinimal,
      previewComponent: LandingMinimalPreview,
    },
    {
      id: "landing-noir",
      label: "Demo 5: Noir (Dark Luxury)",
      component: LandingTemplateNoir,
      previewComponent: LandingNoirPreview,
    },
  ],

  home: [
    {
      id: "featured-products-modern",
      label: "Featured Products (Modern)",
      component: HomeFeaturedProducts,
      previewComponent: HomeFeaturedProductsPreview,
    },
    {
      id: "home-modern-v2",
      label: "Modern Home Template V2",
      component: ModernHomeTemplateV2,
      previewComponent: ModernHomeTemplateV2Preview,
    },
  ],

  sorting: [
    {
      id: "sorting-minimal",
      label: "Minimal Grid",
      component: SortingMinimalTemplate,
      previewComponent: SortingMinimalPreview,
    },
    {
      id: "sorting-editorial",
      label: "Editorial Collection",
      component: SortingEditorialTemplate,
      previewComponent: SortingEditorialPreview,
    },
    {
      id: "sorting-noir",
      label: "Demo 5: Noir (Dark Luxury)",
      component: SortingNoirTemplate,
      previewComponent: SortingNoirPreview,
    },
  ],

  productPage: [
    {
      id: "product-perce",
      label: "Percé (Premium — Default)",
      component: ProductPagePerce,
      previewComponent: ProductPagePercePreview,
    },
    {
      id: "product-classic",
      label: "Demo 1: Classic (Conversion-Focused)",
      component: ProductPageClassic,
      previewComponent: ProductPageClassicPreview,
    },
    {
      id: "product-editorial",
      label: "Demo 2: Editorial (Luxury Storytelling)",
      component: ProductPageEditorial,
      previewComponent: ProductPageEditorialPreview,
    },
    {
      id: "product-technical",
      label: "Demo 3: Technical (Specs-First)",
      component: ProductPageTechnical,
      previewComponent: ProductPageTechnicalPreview,
    },
    {
      id: "product-minimal",
      label: "Demo 4: Minimal (Premium Clean)",
      component: ProductPageMinimal,
      previewComponent: ProductPageMinimalPreview,
    },
    {
      id: "product-modern-split",
      label: "Modern Split Layout (Legacy)",
      component: ProductPageModernSplit,
      previewComponent: ProductPageModernSplitPreview,
    },
    {
      id: "product-noir",
      label: "Demo 5: Noir (Dark Luxury)",
      component: ProductPageNoir,
      previewComponent: ProductPageNoirPreview,
    },
  ],

  categoryPage: [
    {
      id: "category-grid-classic",
      label: "Classic Grid Layout",
      component: CategoryGridClassic,
      previewComponent: CategoryGridClassicPreview,
    },
    {
      id: "category-hero-split",
      label: "Hero Split Layout",
      component: CategoryHeroSplit,
      previewComponent: CategoryHeroSplitPreview,
    },
    {
      id: "category-minimal",
      label: "Minimal Layout",
      component: CategoryMinimal,
      previewComponent: CategoryMinimalPreview,
    },
    {
      id: "category-showcase",
      label: "Showcase Layout",
      component: CategoryShowcase,
      previewComponent: CategoryShowcasePreview,
    },
    {
      id: "category-grid-with-filters",
      label: "Category Grid with Filters (Legacy)",
      component: CategoryPageGridWithFilters,
      previewComponent: CategoryGridWithFiltersPreview,
    },
  ],

  cartPage: [
    {
      id: "cart-modern",
      label: "Modern Cart Page",
      component: CartPageModernTemplate,
      previewComponent: CartPageModernPreview,
    },
    {
      id: "cart-editorial",
      label: "Editorial Cart Page",
      component: CartPageEditorialTemplate,
      previewComponent: CartPageEditorialPreview,
    },
    {
      id: "cart-minimal",
      label: "Minimal Cart Page",
      component: CartPageMinimalTemplate,
      previewComponent: CartPageModernPreview,
    },
  ],

  checkoutPage: [
    {
      id: "checkout-modern",
      label: "Modern Checkout Page",
      component: CheckoutPageModernTemplate,
      previewComponent: CheckoutPageModernPreview,
    },
    {
      id: "checkout-editorial",
      label: "Editorial Checkout Page",
      component: CheckoutPageEditorialTemplate,
      previewComponent: CheckoutPageEditorialPreview,
    },
  ],

  searchResults: [
    {
      id: "search-results-grid",
      label: "Grid Layout (Standard)",
      component: SearchResultsGrid,
      previewComponent: SearchResultsGridPreview,
    },
    {
      id: "search-results-minimal",
      label: "Minimal Layout (Clean)",
      component: SearchResultsMinimal,
      previewComponent: SearchResultsMinimalPreview,
    },
    {
      id: "search-results-editorial",
      label: "Editorial Layout",
      component: SearchResultsEditorial,
      previewComponent: SearchResultsEditorialPreview,
    },
  ],
};

/**
 * Get a template component by category and ID
 *
 * @param category - The template category
 * @param id - The unique template ID
 * @returns The template entry or undefined if not found
 */
export function getTemplateComponent(
  category: TemplateCategory,
  id: string,
): TemplateEntry | undefined {
  const categoryTemplates = templateConfig[category];
  return categoryTemplates.find((template) => template.id === id);
}

/**
 * Get all templates for a specific category
 *
 * @param category - The template category
 * @returns Array of template entries for the category
 */
export function getTemplatesByCategory(
  category: TemplateCategory,
): TemplateEntry[] {
  return templateConfig[category] || [];
}

/**
 * Check if a template exists
 *
 * @param category - The template category
 * @param id - The unique template ID
 * @returns True if the template exists
 */
export function templateExists(
  category: TemplateCategory,
  id: string,
): boolean {
  return getTemplateComponent(category, id) !== undefined;
}

/**
 * Get all available template IDs for a category
 *
 * @param category - The template category
 * @returns Array of template IDs
 */
export function getTemplateIds(category: TemplateCategory): string[] {
  return templateConfig[category].map((template) => template.id);
}
