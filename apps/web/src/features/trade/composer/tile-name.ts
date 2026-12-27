import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

export function tileName(name: string, { length }: readonly unknown[]) {
  return length > 1 ? m.want_count_name({ name, count: formatCount(length) }) : name;
}
