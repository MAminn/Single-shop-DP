import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { likePattern, orderSearchCondition, phoneDigits } from "../search";

const toQuery = (term: string) => new PgDialect().sqlToQuery(orderSearchCondition(term)!);

describe("order search", () => {
  it("adds no condition for an empty term", () => {
    expect(orderSearchCondition(undefined)).toBeUndefined();
    expect(orderSearchCondition("   ")).toBeUndefined();
  });

  it("searches name, email, phone, tracking number, order ID and item name", () => {
    const { sql } = toQuery("rahaf");
    for (const column of ["customer_name", "customer_email", "customer_phone", "bosta_tracking_number", '"id"::text', "order_item"]) {
      expect(sql).toContain(column);
    }
  });

  it("treats LIKE wildcards literally", () => {
    expect(likePattern("a_b%")).toBe("%a\\_b\\%%");
  });

  it("matches a phone number however its prefix is written", () => {
    for (const typed of ["01227675177", "+201227675177", "0020 122 767 5177", "201227675177"]) {
      expect(phoneDigits(typed)).toBe("1227675177");
    }
  });

  it("does not treat names or short numbers as phones", () => {
    expect(phoneDigits("Rahaf 12")).toBeNull();
    expect(phoneDigits("123")).toBeNull();
  });
});
