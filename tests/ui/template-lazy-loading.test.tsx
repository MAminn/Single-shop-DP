import { readFileSync } from "node:fs";
import React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { lazyTemplate } from "#root/components/template-system/lazyTemplate";
import { templateForPage } from "#root/components/template-system/pageTemplates";
import { templateConfig } from "#root/components/template-system/templateConfig";

describe("lazyTemplate", () => {
  it("renders straight away on the server once preloaded", async () => {
    const load = vi.fn(async () => () => <p>template body</p>);
    const Template = lazyTemplate(load);

    await Template.preload();
    await Template.preload();

    expect(renderToString(<Template />)).toContain("template body");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("can be retried after a failed download", async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error("chunk gone"))
      .mockResolvedValue(() => null);
    const Template = lazyTemplate(load);

    await expect(Template.preload()).rejects.toThrow("chunk gone");
    await expect(Template.preload()).resolves.toBeUndefined();
  });
});

describe("templateConfig", () => {
  it("imports no template code up front", () => {
    const source = readFileSync(
      "components/template-system/templateConfig.ts",
      "utf8",
    );
    const staticImports = source.match(/^import .*?from "[^"]+";/gms) ?? [];

    expect(staticImports.join("\n")).not.toMatch(
      /\.\/(landing|home|sorting|productPage|categoryPage|cartPage|checkoutPage|searchResults|noir|previews)\//,
    );
  });

  it("can load every template it lists", async () => {
    const entries = Object.values(templateConfig).flat();

    await Promise.all(
      entries.flatMap((entry) => [
        entry.component.preload(),
        entry.previewComponent.preload(),
      ]),
    );
  }, 60_000);
});

describe("templateForPage", () => {
  const selection = { landing: "landing-minimal", cartPage: "cart-modern" };

  it("picks the selected template for the page", () => {
    expect(templateForPage({ pageId: "/pages/index", selection })?.id).toBe(
      "landing-minimal",
    );
  });

  it("uses the minimal product page on the minimal theme", () => {
    expect(
      templateForPage({
        pageId: "/pages/featured/products/@productId",
        selection: { productPage: "product-noir" },
        isMinimal: true,
      })?.id,
    ).toBe("product-minimal");
  });

  it("loads nothing extra for the minimal shop or unrelated pages", () => {
    expect(
      templateForPage({ pageId: "/pages/shop", selection, isMinimal: true }),
    ).toBeUndefined();
    expect(templateForPage({ pageId: "/pages/login" })).toBeUndefined();
  });

  it("falls back to the first template and honours a preview", () => {
    expect(templateForPage({ pageId: "/pages/checkout" })?.id).toBe(
      "checkout-modern",
    );
    expect(
      templateForPage({
        pageId: "/pages/index",
        selection,
        previewId: "landing-noir",
      })?.id,
    ).toBe("landing-noir");
  });
});
