ALTER TABLE "cart_offer" ADD COLUMN IF NOT EXISTS "excluded_product_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;
