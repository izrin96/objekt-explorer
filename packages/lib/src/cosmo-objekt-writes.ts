const WORDS = ["anchors", "online-anchors", "untransferable", "transferable"] as const;

export function objektWriteModes(raw: string | undefined) {
  const words = (raw ?? "")
    .split(",")
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);
  const known = new Set<string>(WORDS);
  return {
    anchors: words.includes("anchors"),
    onlineAnchors: words.includes("online-anchors"),
    untransferable: words.includes("untransferable"),
    transferable: words.includes("transferable"),
    unknown: words.filter((w) => !known.has(w)),
  };
}
export type ObjektWriteModes = ReturnType<typeof objektWriteModes>;
