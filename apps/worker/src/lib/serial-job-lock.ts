import { withRedisLock } from "./redis-lock";

const LOCK = { ttlMs: 5 * 60 * 1000, refreshMs: 60 * 1000 };
const ATTEMPTS = 24;
const WAIT_MS = 5000;

export type SerialJob = "serial-online" | "serial-offline";

// A script that writes serials or stored ranges reads, plans and writes inside the job's lock:
// a job run in flight planned from the rows before the script's write and would put them back.
// False when the job kept its lock for the whole two minutes: `run` never started.
export async function underSerialJobLock(job: SerialJob, label: string, run: () => Promise<void>) {
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    if (attempt > 0) await Bun.sleep(WAIT_MS);
    if (await withRedisLock(`worker:lock:${job}`, { ...LOCK, label }, run)) return true;
  }
  return false;
}
