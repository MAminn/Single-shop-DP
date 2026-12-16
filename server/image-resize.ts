import { randomUUID } from "node:crypto";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import sharp from "sharp";
import { RESIZE_WIDTHS } from "#root/shared/utils/image-sources";
import { IMMUTABLE } from "./static-cache";

// Plain upload names only: no "..", no leading dot, raster formats.
const SAFE_PATH = /^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:webp|jpe?g|png)$/;

/**
 * GET /img/<width>/<upload path> — a narrower WebP copy of an uploaded image,
 * made on first request and kept on disk. Upload names are unique per file, so
 * a copy never goes stale.
 */
export function registerImageResize(app: FastifyInstance, root: string): void {
  app.get("/img/:width/*", async (request, reply) => {
    const params = request.params as { width: string; "*": string };
    const width = Number(params.width);
    const file = params["*"];
    if (!RESIZE_WIDTHS.includes(width) || !SAFE_PATH.test(file)) {
      return reply.code(404).send({ error: "File not found" });
    }

    const source = path.join(root, "uploads", file);
    // Lets /uploads handle it (including the dev fallback to production).
    if (!existsSync(source)) return reply.redirect(`/uploads/${file}`, 302);

    const target = path.join(root, ".image-cache", String(width), `${file}.webp`);
    try {
      if (!existsSync(target)) {
        await mkdir(path.dirname(target), { recursive: true });
        const temp = `${target}.${randomUUID()}.tmp`;
        try {
          await sharp(source)
            .rotate()
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: 80 })
            .toFile(temp);
          await rename(temp, target);
        } finally {
          await rm(temp, { force: true });
        }
      }
    } catch (err) {
      console.error(`[image-resize] ${file} at ${width}px failed:`, err);
      // The original still works.
      if (!existsSync(target)) return reply.redirect(`/uploads/${file}`, 302);
    }

    reply.header("Cache-Control", IMMUTABLE);
    reply.header("Cross-Origin-Resource-Policy", "cross-origin");
    return reply.type("image/webp").send(createReadStream(target));
  });
}
