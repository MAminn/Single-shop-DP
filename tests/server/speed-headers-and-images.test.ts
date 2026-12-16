import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { productIdentifierFromUrl } from "#root/backend/products/lcp-image";
import { registerImageResize } from "#root/server/image-resize";
import {
  builtFileCacheControl,
  IMMUTABLE,
  pageCacheControl,
} from "#root/server/static-cache";
import { criticalFontPreloads } from "#root/shared/typography/build-head-css";
import { uploadSrcSet } from "#root/shared/utils/image-sources";

describe("cache headers", () => {
  it("caches hashed build files for a year and leaves others alone", () => {
    expect(builtFileCacheControl("/app/dist/client/assets/chunks/a-1.js")).toBe(IMMUTABLE);
    expect(builtFileCacheControl("C:\\app\\dist\\client\\assets\\static\\f.woff2")).toBe(IMMUTABLE);
    expect(builtFileCacheControl("/app/dist/client/robots.txt")).toBeNull();
  });

  it("relaxes no-store only for anonymous pages that loaded fine", () => {
    const page = { contentType: "text/html;charset=utf-8", statusCode: 200, signedIn: false };
    expect(pageCacheControl(page)).toBe("private, no-cache");
    expect(pageCacheControl({ ...page, signedIn: true })).toBeNull();
    expect(pageCacheControl({ ...page, statusCode: 404 })).toBeNull();
    expect(pageCacheControl({ ...page, contentType: "application/json" })).toBeNull();
  });
});

// Windows: stop sharp holding files open so the temp folder can be removed.
sharp.cache(false);

describe("resized images", () => {
  let root: string;
  const app = Fastify();

  beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), "img-"));
    await mkdir(path.join(root, "uploads", "homepage"), { recursive: true });
    await sharp({ create: { width: 1000, height: 1000, channels: 3, background: "#c00" } })
      .webp()
      .toFile(path.join(root, "uploads", "homepage", "a-1.webp"));
    await writeFile(path.join(root, "secret.webp"), "secret");
    // Same options as server.ts, to prove the header really wins.
    await app.register(fastifyStatic, {
      root: path.join(root, "uploads"),
      prefix: "/uploads",
      cacheControl: false,
      setHeaders: (res) => res.setHeader("Cache-Control", IMMUTABLE),
    });
    registerImageResize(app, root);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await rm(root, { recursive: true, force: true });
  });

  it("sends the long cache header on uploads", async () => {
    const res = await app.inject("/uploads/homepage/a-1.webp");
    expect(res.statusCode).toBe(200);
    expect(res.headers["cache-control"]).toBe(IMMUTABLE);
  });

  it("serves a narrower copy, twice", async () => {
    for (let i = 0; i < 2; i++) {
      const res = await app.inject("/img/480/homepage/a-1.webp");
      expect(res.statusCode).toBe(200);
      expect(res.headers["cache-control"]).toBe(IMMUTABLE);
      expect((await sharp(res.rawPayload).metadata()).width).toBe(480);
    }
  });

  it("refuses other widths and paths that leave the uploads folder", async () => {
    for (const url of [
      "/img/481/homepage/a-1.webp",
      "/img/480/..%2Fsecret.webp",
      "/img/480/%2e%2e/secret.webp",
      "/img/480/homepage/a-1.svg",
    ]) {
      expect((await app.inject(url)).statusCode, url).toBe(404);
    }
  });

  it("falls back to the original address when the file is not there", async () => {
    const res = await app.inject("/img/480/homepage/missing.webp");
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe("/uploads/homepage/missing.webp");
  });
});

describe("page hints", () => {
  it("builds a srcset for uploads only", () => {
    expect(uploadSrcSet("/uploads/ab-1.webp")).toBe(
      "/img/480/ab-1.webp 480w, /img/720/ab-1.webp 720w, /uploads/ab-1.webp 1000w",
    );
    expect(uploadSrcSet("/assets/placeholder-product.png")).toBeUndefined();
    expect(uploadSrcSet("https://x.test/a.webp")).toBeUndefined();
    expect(uploadSrcSet("/uploads/a.gif")).toBeUndefined();
  });

  it("finds the product in a product page address", () => {
    expect(productIdentifierFromUrl("/shop/synt-lina")).toBe("synt-lina");
    expect(productIdentifierFromUrl("/shop/synt-lina?a=1")).toBe("synt-lina");
    expect(productIdentifierFromUrl("/shop")).toBeNull();
    expect(productIdentifierFromUrl("/shop?category=men")).toBeNull();
    expect(productIdentifierFromUrl("/shop/synt-lina/index.pageContext.json")).toBeNull();
  });

  it("preloads only the heading and body font files", () => {
    const font = (familyName: string, weight: number, fileUrl: string) =>
      ({ familyName, weight, style: "normal", format: "ttf", fileUrl }) as never;
    const roles = {
      heading: { familyName: "zoland", weight: 700 },
      body: { familyName: "mons", weight: 400 },
      price: { familyName: "other", weight: 400 },
    };
    expect(
      criticalFontPreloads({ roles } as never, [
        font("zoland", 700, "/uploads/z.ttf"),
        font("mons", 400, "/uploads/m.ttf"),
        font("other", 400, "/uploads/o.ttf"),
      ]),
    ).toEqual([
      { href: "/uploads/z.ttf", type: "font/ttf" },
      { href: "/uploads/m.ttf", type: "font/ttf" },
    ]);
    expect(criticalFontPreloads(undefined, [])).toEqual([]);
  });
});
