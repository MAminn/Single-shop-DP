import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) =>
  fs.readFileSync(path.resolve(__dirname, "../..", file), "utf8");

describe("every Bosta send path maps the address the same way", () => {
  it.each([
    "backend/orders/create-order/service.ts",
    "backend/orders/bosta/trpc.ts",
    "backend/payments/confirm-online-payment.ts",
  ])("%s uses buildBostaDropOff", (file) => {
    expect(read(file)).toContain("buildBostaDropOff(");
  });
});
