"use client";

import { HeartIcon } from "./Icons";
import { threadActions, useThreadStore } from "@/lib/store";
import { getPair } from "@/data/threads";
import { useT } from "@/lib/i18n";

export function SaveButton({ pairId, className = "" }: { pairId: string; className?: string }) {
  const { saved } = useThreadStore();
  const t = useT().save;
  const isSaved = saved.includes(pairId);
  const pair = getPair(pairId);
  const label = pair ? `DMC ${pair.dmc.code}${pair.anchor ? ` / Anchor ${pair.anchor.code}` : ""}` : pairId;

  return (
    <button
      type="button"
      className={`save-button ${isSaved ? "is-saved" : ""} ${className}`}
      aria-pressed={isSaved}
      aria-label={isSaved ? t.remove(label) : t.add(label)}
      onClick={() => threadActions.toggleSaved(pairId)}
    >
      <HeartIcon size={15} filled={isSaved} />
    </button>
  );
}
