import type { PageContextClient } from "vike/types";
import { templateForPage } from "#root/components/template-system/pageTemplates";

/**
 * Downloads the page's template before React renders it, so hydration matches
 * the server HTML and navigation never flashes an empty page.
 */
export async function onBeforeRenderClient(pageContext: PageContextClient) {
  const context = pageContext as PageContextClient & {
    templateSelection?: Record<string, string>;
    layoutSettingsData?: { header?: { navbarStyle?: string } } | null;
  };

  const entry = templateForPage({
    pageId: context.pageId,
    selection: context.templateSelection,
    isMinimal: context.layoutSettingsData?.header?.navbarStyle === "minimal",
    previewId: new URLSearchParams(window.location.search).get(
      "templatePreview",
    ),
  });

  try {
    await entry?.component.preload();
  } catch (error) {
    // A new deployment removes the old files. Loading the page afresh picks up
    // the new ones; never do that on a first load, which could loop.
    if (!context.isHydration) window.location.href = context.urlOriginal;
    console.error("Failed to load the page template:", error);
  }
}
