import type { CSSProperties } from "react";
import type { Thread } from "@/data/threads";

/** Props for a color swatch; a missing thread (Anchor match pending) gets a striped placeholder. */
export function swatchProps(thread: Thread | null, className = ""): { className: string; style?: CSSProperties } {
  return thread
    ? { className, style: { backgroundColor: thread.hex } }
    : { className: `${className} swatch-pending`.trim() };
}
