import { ogImage, type OgTarget } from "@/features/og/target";
import { generateMetadata, type SocialPreview } from "@/lib/meta";
import { m } from "@/paraglide/messages";

import type { SharePreview } from "./share-preview";

export function pagePreview(
  { title, description }: SharePreview,
  path: string,
  card: Extract<OgTarget, { kind: "person" | "post" }>,
) {
  return { title, description, url: path, image: ogImage(card) } satisfies SocialPreview;
}

export function personPageHead(
  data: { preview: ReturnType<typeof pagePreview> | null } | undefined,
) {
  const preview = data?.preview;
  if (!preview) return generateMetadata({ title: m.page_titles_trade() });
  return generateMetadata({ title: preview.title, social: preview });
}
