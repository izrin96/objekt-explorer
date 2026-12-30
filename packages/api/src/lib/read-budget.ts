import { isIP } from "node:net";

import { clientIp } from "@repo/lib/client-ip";

const CLIENT_READS = 60;
const NETWORK_READS = 300;
export const READ_WINDOW_SECONDS = 60;

/** What the public document says of the limits. */
export const READ_LIMIT_TEXT = `a limit of ${CLIENT_READS} calls a minute from one client, its network and user agent together, and ${NETWORK_READS} from one network. Over that the answer is 429, and \`Retry-After\` gives the seconds to wait.`;

export type Surface = "rpc" | "v1";
export type LimitedRead = "activity" | "holders";
export type Budget = { key: string; max: number };

function groupsOf(address: string): string[] | null {
  // `isIP` takes a few spellings that URL refuses, such as 1:2:3:4::1.2.3.4
  const canonical = URL.parse(`http://[${address}]`)?.hostname.slice(1, -1);
  if (canonical === undefined) return null;
  const [head, tail] = canonical.split("::").map((part) => (part === "" ? [] : part.split(":")));
  if (!head) return null;
  if (!tail) return head;
  return [...head, ...Array<string>(8 - head.length - tail.length).fill("0"), ...tail];
}

/** The /24 of an IPv4 address or the /48 of an IPv6 one: a script can change address inside its own. */
export function networkOf(address: string | undefined): string {
  if (address === undefined) return "unknown";
  const version = isIP(address);
  if (version === 4) return `${address.split(".").slice(0, 3).join(".")}.0/24`;
  const groups = version === 6 ? groupsOf(address) : null;
  if (groups === null) return address;
  const mapped = groups[5] === "ffff" && groups.slice(0, 5).every((group) => group === "0");
  if (!mapped) return `${groups.slice(0, 3).join(":")}::/48`;
  const high = Number.parseInt(groups[6]!, 16);
  const low = Number.parseInt(groups[7]!, 16);
  return `${high >> 8}.${high & 255}.${low >> 8}.0/24`;
}

/**
 * What a read counts against, the client's own budget first: a call it refuses must not reach the
 * network's, or one loud tool would use up what the others there need. `headers` are the real HTTP
 * request's: a script writes the headers of a batch item itself.
 */
export function readBudgets({
  read,
  surface,
  userId,
  headers,
}: {
  read: LimitedRead;
  surface: Surface | undefined;
  userId?: string;
  headers: Headers;
}): Budget[] {
  if (surface === undefined || (read === "activity" && surface === "rpc")) return [];
  const scope = `read:${read}:rl`;
  if (userId !== undefined) return [{ key: `${scope}:user:${userId}`, max: CLIENT_READS }];
  const network = networkOf(clientIp(headers));
  const agent = new Bun.CryptoHasher("sha256")
    .update(headers.get("user-agent") ?? "")
    .digest("hex");
  return [
    { key: `${scope}:client:${network}:${agent}`, max: CLIENT_READS },
    { key: `${scope}:network:${network}`, max: NETWORK_READS },
  ];
}

export async function firstOver(
  budgets: readonly Budget[],
  isOver: (budget: Budget) => Promise<boolean>,
): Promise<Budget | null> {
  for (const budget of budgets) if (await isOver(budget)) return budget;
  return null;
}
