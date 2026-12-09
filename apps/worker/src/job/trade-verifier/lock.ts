/**
 * The verifier's Valkey lock. The `address-map` job takes it too, so an entry is never half
 * applied while offers and trades are judged.
 */
export const VERIFIER_LOCK_KEY = "trade-verifier:lock";
// longer than any run, and refreshed while one lasts, so a crashed holder frees it on its own
export const VERIFIER_LOCK = { ttlMs: 5 * 60 * 1000, refreshMs: 60 * 1000 };
