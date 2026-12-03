import { sql } from "drizzle-orm";
import { db } from "#root/shared/database/drizzle/db";

/**
 * Boot-time guard for migration 0057. Deploys don't run migrations on their
 * own, and without this column every checkout would fail. Safe on every boot.
 */
export async function ensureBostaDistrictColumn(): Promise<void> {
  await db().execute(
    sql`ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "bosta_district_id" text`,
  );
}
