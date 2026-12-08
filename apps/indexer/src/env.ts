import * as z from "zod";

const envSchema = z.object({
  RPC_RATE_LIMIT: z.coerce.number().positive().default(2),
  RPC_FINALITY: z.coerce.number().positive().default(60),
  RPC_ENDPOINT: z.url(),
  // optional: unset or empty reads every block from RPC_ENDPOINT. The v2 archive has no
  // Base data past block 49.3M, and this processor version cannot read SQD Portal.
  SQD_ENDPOINT: z.preprocess((x) => (x === "" ? undefined : x), z.url().optional()),
  SQD_API_KEY: z.string().optional(),
  ENABLE_OBJEKTS: z.preprocess((x) => x === "true", z.coerce.boolean()),
  ENABLE_GRAVITY: z.preprocess((x) => x === "true", z.coerce.boolean()),
  COSMO_PARALLEL_COUNT: z.coerce.number().positive().default(500),
  // diagnostic-only speed-up flag, not for production use
  SKIP_OUTBOX: z.preprocess((x) => x === "true", z.coerce.boolean()).default(false),
  // the block the processor starts from when its saved height is lower (apps/indexer/AGENTS.md, Resync scope).
  // empty string is treated as unset so docker-compose can always pass the var.
  START_BLOCK: z.preprocess(
    (x) => (x === "" || x === undefined ? undefined : x),
    // Cosmo's first block on Base; the Abstract and Polygon eras are already in the database
    z.coerce.number().nonnegative().default(62393001),
  ),
  DB_URL: z.url(),
  // legacy variables for backwards compatibility
  DB_NAME: z.string(),
  DB_READ_USER: z.string(),
  DB_READ_PASS: z.string(),
  REDIS_URL: z.string(),
});

export const env = envSchema.parse(process.env);
