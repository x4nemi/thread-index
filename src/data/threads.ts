export type Brand = "dmc" | "anchor";

export interface Thread {
  code: string;
  name: string;
  hex: string;
}

export interface ThreadPair {
  /** Stable id for the pair: the DMC code. */
  id: string;
  dmc: Thread;
  anchor: Thread;
}

export const BRAND_LABEL: Record<Brand, string> = {
  dmc: "DMC",
  anchor: "Anchor",
};

export const otherBrand = (brand: Brand): Brand => (brand === "dmc" ? "anchor" : "dmc");

/**
 * Sample library from the Figma design.
 * Source: Yarnspirations Anchor conversion chart.
 * Screen colors are approximate.
 */
export const THREAD_PAIRS: ThreadPair[] = [
  { id: "666", dmc: { code: "666", name: "Bright Red", hex: "#D90028" }, anchor: { code: "0046", name: "Crimson Red", hex: "#D50305" } },
  { id: "947", dmc: { code: "947", name: "Burnt Orange", hex: "#E66007" }, anchor: { code: "0330", name: "Dark Melon", hex: "#F65104" } },
  { id: "307", dmc: { code: "307", name: "Lemon", hex: "#FEE73D" }, anchor: { code: "0289", name: "Medium Light Canary Yellow", hex: "#F2D636" } },
  { id: "3816", dmc: { code: "3816", name: "Celadon Green", hex: "#78B48A" }, anchor: { code: "0876", name: "Pine", hex: "#6B826D" } },
  { id: "809", dmc: { code: "809", name: "Delft Blue", hex: "#82A8C9" }, anchor: { code: "0130", name: "Medium Light Cobalt Blue", hex: "#88A7C9" } },
  { id: "3807", dmc: { code: "3807", name: "Cornflower Blue", hex: "#5B648F" }, anchor: { code: "0122", name: "Medium Blueberry", hex: "#546191" } },
  { id: "603", dmc: { code: "603", name: "Cranberry", hex: "#EE6195" }, anchor: { code: "0057", name: "Medium Beauty Rose", hex: "#C82A6F" } },
  { id: "310", dmc: { code: "310", name: "Black", hex: "#000000" }, anchor: { code: "0403", name: "Black", hex: "#161516" } },
];

const PAIRS_BY_ID = new Map(THREAD_PAIRS.map((p) => [p.id, p]));

export const getPair = (id: string): ThreadPair | undefined => PAIRS_BY_ID.get(id);

/** "0046", "46", "anchor 46" and "Anchor 0046" all normalize to "46". */
const normalizeCode = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/^(dmc|anchor|anc)\s*/, "")
    .replace(/^0+(?=\d)/, "");

export function findPair(brand: Brand, query: string): ThreadPair | undefined {
  const wanted = normalizeCode(query);
  if (!wanted) return undefined;
  return THREAD_PAIRS.find((p) => normalizeCode(p[brand].code) === wanted);
}

export const EXAMPLE_PAIR_IDS = ["666", "3816", "310"];
