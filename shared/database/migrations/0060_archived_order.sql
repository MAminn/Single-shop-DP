CREATE TABLE IF NOT EXISTS "archived_order" (
	"id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"customer_name" text NOT NULL,
	"customer_email" text NOT NULL,
	"customer_phone" text NOT NULL,
	"total" text NOT NULL,
	"status" text NOT NULL,
	"order_created_at" timestamp with time zone NOT NULL,
	"snapshot" jsonb NOT NULL,
	"deleted_by" text,
	"deleted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "archived_order_order_id_unique" UNIQUE("order_id")
);
