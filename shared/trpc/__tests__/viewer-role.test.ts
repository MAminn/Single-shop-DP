import { describe, it, expect } from "vitest";
import {
  adminProcedure,
  fullAdminProcedure,
  t,
} from "#root/shared/trpc/server";

const router = t.router({
  readOrders: adminProcedure.query(() => "orders"),
  deleteOrder: adminProcedure.mutation(() => "deleted"),
  readUsers: fullAdminProcedure.query(() => "users"),
});

const callerAs = (role: string | null) =>
  t.createCallerFactory(router)({
    clientSession: role ? { role } : undefined,
  } as never);

describe("view-only (viewer) accounts", () => {
  it("can read what admin procedures expose", async () => {
    await expect(callerAs("viewer").readOrders()).resolves.toBe("orders");
  });

  it("cannot change or delete anything", async () => {
    await expect(callerAs("viewer").deleteOrder()).rejects.toThrow(
      "This account is view-only",
    );
  });

  it("cannot read the full-admin-only areas (users, ad keys)", async () => {
    await expect(callerAs("viewer").readUsers()).rejects.toThrow(
      "Admin access required",
    );
  });

  it("leaves admins and superadmins unchanged", async () => {
    for (const role of ["admin", "superadmin"]) {
      await expect(callerAs(role).readOrders()).resolves.toBe("orders");
      await expect(callerAs(role).deleteOrder()).resolves.toBe("deleted");
      await expect(callerAs(role).readUsers()).resolves.toBe("users");
    }
  });

  it("still keeps customers and vendors out", async () => {
    for (const role of ["user", "vendor"]) {
      await expect(callerAs(role).readOrders()).rejects.toThrow("Admin access required");
    }
    await expect(callerAs(null).readOrders()).rejects.toThrow();
  });
});
