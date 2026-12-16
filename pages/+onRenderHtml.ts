import { onRenderHtml as vikeReactOnRenderHtml } from "vike-react/__internal/integration/onRenderHtml";
import type { OnRenderHtmlAsync } from "vike/types";

/**
 * Wraps vike-react's own onRenderHtml (identical HTML output) and adds an
 * injectFilter that drops Vike's font preloads.
 *
 * layouts/style.css imports the @fontsource families, and Vike preloads every
 * file they reference, all at the same moment as the main picture. A font the
 * page actually uses is still downloaded when needed (font-display: swap); the
 * heading and body fonts chosen in the dashboard are preloaded by +Head.
 */
const FONT_FILE = /\.(woff2?|ttf|otf)(\?|$)/;

const onRenderHtml: OnRenderHtmlAsync = async (pageContext) => {
  // vike-react returns the escapeInject`...` template (the documentHtml) directly
  const documentHtml = await vikeReactOnRenderHtml(pageContext);
  return {
    documentHtml: documentHtml as never,
    injectFilter(
      assets: { src: string; inject: false | "HTML_BEGIN" | "HTML_END" }[],
    ) {
      for (const asset of assets) {
        if (FONT_FILE.test(asset.src)) asset.inject = false;
      }
    },
  };
};

export { onRenderHtml };
