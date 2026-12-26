export type OgArt = { src: string; backgroundColor: string };

type TradeTag = "wtt" | "wtb" | "wts";
type TradeSide = { role: "have" | "want" | "sale"; count: number; art: OgArt[] };

/** What a social card shows, already reduced to what a signed-out visitor may see. */
export type OgCard =
  | { kind: "page"; title: string; description: string; art: OgArt[] }
  | {
      kind: "profile";
      name: string;
      counts: { owned: number; collections: number } | null;
      art: OgArt[];
    }
  | {
      kind: "list";
      name: string;
      owner: string | null;
      listType: "general" | "sale" | "have" | "want";
      count: number;
      art: OgArt[];
    }
  | { kind: "person"; name: string; postCount: number; tags: TradeTag[]; art: OgArt[] }
  | { kind: "post"; name: string; tags: TradeTag[]; sides: TradeSide[] }
  | {
      kind: "objekt";
      name: string;
      artist: string;
      season: string;
      class: string;
      art: OgArt;
    };
