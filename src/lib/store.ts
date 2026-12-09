"use client";

import { useSyncExternalStore } from "react";
import { getPair } from "@/data/threads";

export interface Palette {
  id: string;
  name: string;
  /** Ordered pair ids (DMC codes). No duplicates within a palette. */
  colors: string[];
}

export interface ThreadState {
  /** Saved pair ids, most recently saved last. */
  saved: string[];
  palettes: Palette[];
}

/**
 * Bump the version to start everyone from an empty state (old keys are removed on load).
 * v1 held test data from before the full DMC library launched.
 */
const STORAGE_KEY = "thread-index:v2";
const OLD_STORAGE_KEYS = ["thread-index:v1"];

/** New visitors start with nothing saved and no palettes. */
const DEFAULT_STATE: ThreadState = { saved: [], palettes: [] };

let state: ThreadState | null = null;
const listeners = new Set<() => void>();

function isValid(value: unknown): value is ThreadState {
  if (!value || typeof value !== "object") return false;
  const v = value as ThreadState;
  return (
    Array.isArray(v.saved) &&
    Array.isArray(v.palettes) &&
    v.palettes.every((p) => typeof p.id === "string" && typeof p.name === "string" && Array.isArray(p.colors))
  );
}

/** Drops ids that are no longer in the library. */
function clean(value: ThreadState): ThreadState {
  return {
    saved: value.saved.filter((id) => getPair(id)),
    palettes: value.palettes.map((p) => ({ ...p, colors: p.colors.filter((id) => getPair(id)) })),
  };
}

function load(): ThreadState {
  if (state) return state;
  try {
    OLD_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    state = isValid(parsed) ? clean(parsed) : DEFAULT_STATE;
  } catch {
    state = DEFAULT_STATE;
  }
  return state;
}

function emit() {
  listeners.forEach((listener) => listener());
}

function update(recipe: (current: ThreadState) => ThreadState) {
  state = recipe(load());
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or blocked (private mode); keep the in-memory state.
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      state = null;
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useThreadStore(): ThreadState {
  return useSyncExternalStore(subscribe, load, () => DEFAULT_STATE);
}

const mapPalette = (id: string, fn: (p: Palette) => Palette) => (s: ThreadState): ThreadState => ({
  ...s,
  palettes: s.palettes.map((p) => (p.id === id ? fn(p) : p)),
});

const insertAt = <T,>(list: T[], item: T, index?: number): T[] => {
  const at = index === undefined || index < 0 || index > list.length ? list.length : index;
  return [...list.slice(0, at), item, ...list.slice(at)];
};

export const threadActions = {
  toggleSaved(pairId: string) {
    update((s) => ({
      ...s,
      saved: s.saved.includes(pairId) ? s.saved.filter((id) => id !== pairId) : [...s.saved, pairId],
    }));
  },

  createPalette(name = "Untitled palette"): string {
    const id = `palette-${Date.now().toString(36)}`;
    update((s) => ({ ...s, palettes: [...s.palettes, { id, name, colors: [] }] }));
    return id;
  },

  renamePalette(paletteId: string, name: string) {
    update(mapPalette(paletteId, (p) => ({ ...p, name })));
  },

  deletePalette(paletteId: string) {
    update((s) => ({ ...s, palettes: s.palettes.filter((p) => p.id !== paletteId) }));
  },

  addToPalette(paletteId: string, pairId: string, index?: number) {
    update(
      mapPalette(paletteId, (p) => (p.colors.includes(pairId) ? p : { ...p, colors: insertAt(p.colors, pairId, index) })),
    );
  },

  removeFromPalette(paletteId: string, pairId: string) {
    update(mapPalette(paletteId, (p) => ({ ...p, colors: p.colors.filter((id) => id !== pairId) })));
  },

  /** Moves a color within a palette or into another palette at `index`. */
  moveColor(fromPaletteId: string, pairId: string, toPaletteId: string, index: number) {
    update((s) => {
      const target = s.palettes.find((p) => p.id === toPaletteId);
      if (!target) return s;
      if (fromPaletteId !== toPaletteId && target.colors.includes(pairId)) return s;
      return {
        ...s,
        palettes: s.palettes.map((p) => {
          let colors = p.colors;
          if (p.id === fromPaletteId) colors = colors.filter((id) => id !== pairId);
          if (p.id === toPaletteId) colors = insertAt(colors, pairId, index);
          return colors === p.colors ? p : { ...p, colors };
        }),
      };
    });
  },
};
