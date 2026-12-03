import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) =>
  fs.readFileSync(path.resolve(__dirname, "../../components/ui", file), "utf8");

const layer = (source: string, slot: string) => {
  const block = source.slice(source.indexOf(`data-slot="${slot}"`));
  const match = block.match(/\bz-(?:\[(\d+)\]|(\d+))/);
  return Number(match?.[1] ?? match?.[2]);
};

describe("floating menus open above the mobile order sheet", () => {
  const sheet = layer(read("sheet.tsx"), "sheet-content");

  it("select menu", () => {
    expect(layer(read("select.tsx"), "select-content")).toBeGreaterThan(sheet);
  });

  it("popover (used by the comboboxes)", () => {
    expect(layer(read("popover.tsx"), "popover-content")).toBeGreaterThan(sheet);
  });
});
