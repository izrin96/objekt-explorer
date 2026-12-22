CREATE TABLE "want_alert_waiting" (
	"entry_id" integer,
	"list_id" integer,
	"recipient_id" text NOT NULL,
	"partner_id" text NOT NULL,
	"since" timestamp with time zone DEFAULT now() NOT NULL,
	"for_alert" boolean DEFAULT true NOT NULL,
	CONSTRAINT "want_alert_waiting_pkey" PRIMARY KEY("entry_id","list_id")
);
--> statement-breakpoint
CREATE INDEX "want_alert_waiting_recipient_idx" ON "want_alert_waiting" ("recipient_id");--> statement-breakpoint
CREATE INDEX "want_alert_waiting_partner_idx" ON "want_alert_waiting" ("partner_id");--> statement-breakpoint
CREATE INDEX "want_alert_waiting_since_idx" ON "want_alert_waiting" ("since");