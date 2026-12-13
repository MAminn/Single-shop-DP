import { describe, it, expect } from "vitest";
import { presetRange, storeDay } from "../range-presets";

// 2026-12-13 23:30 in Cairo (UTC+2) is still the 13th there, but 21:30 UTC.
const lateEvening = new Date("2026-12-13T21:30:00Z");
// 00:30 in Cairo on the 14th is 22:30 UTC on the 13th.
const justAfterMidnight = new Date("2026-12-13T22:30:00Z");

describe("range presets use the store's days", () => {
  it("counts the day in Cairo time, not UTC", () => {
    expect(storeDay(lateEvening)).toBe("2026-12-13");
    expect(storeDay(justAfterMidnight)).toBe("2026-12-14");
  });

  it("builds each preset", () => {
    const now = new Date("2026-12-13T10:00:00Z");
    expect(presetRange("today", now)).toEqual({ from: "2026-12-13", to: "2026-12-13" });
    expect(presetRange("yesterday", now)).toEqual({ from: "2026-12-12", to: "2026-12-12" });
    expect(presetRange("last7", now)).toEqual({ from: "2026-12-07", to: "2026-12-13" });
    expect(presetRange("last30", now)).toEqual({ from: "2026-11-14", to: "2026-12-13" });
    expect(presetRange("thisMonth", now)).toEqual({ from: "2026-12-01", to: "2026-12-13" });
  });
});
