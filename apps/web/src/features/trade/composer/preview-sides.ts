import type { RatioSide } from "@/features/list/ratio-text";

import type { PostInput } from "../composer-choice";

export type PreviewSide = {
  role: "have" | "want" | "sale";
  slug: string | null;
  ratio: RatioSide | null;
  itemOnly?: true;
};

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
