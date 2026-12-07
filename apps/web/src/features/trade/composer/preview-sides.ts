import type { RatioSide } from "@/features/list/ratio-text";

import type { PostInput } from "../composer-choice";

export type PreviewSide = {
  role: "have" | "want" | "sale";
  slug: string | null;
  /** the side's ratio, or null where it takes none: a sale list, or a Buy post's want list */
  ratio: RatioSide | null;
  /** a Want with no list, holding only "Open to other offers": a Sell post without swaps */
  itemOnly?: true;
};

/**
 * The sides the preview draws for what posting would send, offering side first. A post kind with no
 * want side still shows a Want, for the item "Open to other offers" alone.
 */
export function previewSides(request: PostInput): PreviewSide[] {
  switch (request.kind) {
    case "swap":
      return [
        { role: "have", slug: request.have, ratio: "have" },
        { role: "want", slug: request.want, ratio: "want" },
      ];
    case "sell":
      return [
        { role: "sale", slug: request.sale, ratio: null },
        request.alsoSwap
          ? { role: "want", slug: request.want, ratio: "want" }
          : { role: "want", slug: null, ratio: null, itemOnly: true },
      ];
    case "buy":
      return [{ role: "want", slug: request.want, ratio: null }];
  }
}
