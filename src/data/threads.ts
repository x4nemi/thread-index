import { ANCHOR_COLORS } from "./anchor-colors";
// DMC code → Anchor code. Each Anchor shade's name and swatch color come from anchor-colors.ts.
import { ANCHOR_MATCHES } from "./anchor-matches";
import { DMC_COLORS } from "./dmc-colors";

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
  /** The Anchor match, or null while the full conversion chart is not loaded yet. */
  anchor: Thread | null;
}

export const BRAND_LABEL: Record<Brand, string> = {
  dmc: "DMC",
  anchor: "Anchor",
};

export const otherBrand = (brand: Brand): Brand => (brand === "dmc" ? "anchor" : "dmc");

/** Every Anchor shade (see anchor-colors.ts), keyed by its four-digit code. */
const ANCHOR_BY_CODE = new Map<string, Thread>(ANCHOR_COLORS.map(([code, name, hex]) => [code, { code, name, hex }]));

/** Every DMC shade (see dmc-colors.ts), in colour-card order, with its Anchor match when known. */
/** Orders DMC codes the way DMC's numbered charts do: B5200, BLANC and ECRU first, then 150 … 3866. */
const byDmcCode = (a: string, b: string): number => {
  const [na, nb] = [Number(a), Number(b)];
  const [namedA, namedB] = [Number.isNaN(na), Number.isNaN(nb)];
  if (namedA && namedB) return a.localeCompare(b);
  if (namedA || namedB) return namedA ? -1 : 1;
  return na - nb;
};

/** Every DMC shade, sorted by DMC code (dmc-colors.ts itself is in colour-card order). */
export const THREAD_PAIRS: ThreadPair[] = DMC_COLORS.map(([code, name, hex]) => {
  const anchorCode = ANCHOR_MATCHES[code];
  const anchor = anchorCode ? ANCHOR_BY_CODE.get(anchorCode) : undefined;
  if (anchorCode && !anchor && process.env.NODE_ENV !== "production") {
    console.warn(`threads.ts: Anchor ${anchorCode} (match for DMC ${code}) is not in anchor-colors.ts`);
  }
  return { id: code, dmc: { code, name, hex }, anchor: anchor ?? null };
}).sort((a, b) => byDmcCode(a.dmc.code, b.dmc.code));

export const ANCHOR_MATCH_COUNT = THREAD_PAIRS.filter((p) => p.anchor).length;

const PAIRS_BY_ID = new Map(THREAD_PAIRS.map((p) => [p.id, p]));

export const getPair = (id: string): ThreadPair | undefined => PAIRS_BY_ID.get(id);

/** Shown in place of the Anchor code while a pair has no Anchor match. */
export const PENDING_CODE = "—";

/** "0046", "46", "anchor 46" and "Anchor 0046" all normalize to "46"; "white" and "blanco" find BLANC. */
const normalizeCode = (value: string): string => {
  const code = value
    .trim()
    .toLowerCase()
    .replace(/^(dmc|anchor|anc)\s*/, "")
    .replace(/^0+(?=\d)/, "");
  return code === "white" || code === "blanco" ? "blanc" : code;
};

/** Every pair whose `brand` code matches. One Anchor shade can be the match for several DMC shades. */
export function findPairs(brand: Brand, query: string): ThreadPair[] {
  const wanted = normalizeCode(query);
  if (!wanted) return [];
  return THREAD_PAIRS.filter((p) => {
    const thread = p[brand];
    return thread !== null && normalizeCode(thread.code) === wanted;
  });
}

export const findPair = (brand: Brand, query: string): ThreadPair | undefined => findPairs(brand, query)[0];

export const EXAMPLE_PAIR_IDS = ["666", "3816", "310"];
