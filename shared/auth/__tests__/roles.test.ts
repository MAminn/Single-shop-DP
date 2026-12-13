import { describe, it, expect } from "vitest";
import { canViewDashboard, isFullAdmin, isViewer } from "../roles";

describe("roles", () => {
  it("lets admins and superadmins change things", () => {
    expect(isFullAdmin("admin")).toBe(true);
    expect(isFullAdmin("superadmin")).toBe(true);
    expect(isFullAdmin("viewer")).toBe(false);
    expect(isFullAdmin("user")).toBe(false);
    expect(isFullAdmin(undefined)).toBe(false);
  });

  it("lets viewers see the dashboard but not manage it", () => {
    expect(isViewer("viewer")).toBe(true);
    expect(canViewDashboard("viewer")).toBe(true);
    expect(isFullAdmin("viewer")).toBe(false);
  });

  it("keeps customers and vendors out of the dashboard", () => {
    expect(canViewDashboard("user")).toBe(false);
    expect(canViewDashboard("vendor")).toBe(false);
    expect(canViewDashboard(null)).toBe(false);
  });
});
