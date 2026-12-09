@AGENTS.md

# Thread Index

A DMC ↔ Anchor embroidery floss converter. Users look up a thread number in either brand, browse a
library of paired shades, save colors (heart button) and build palettes they can drag into any order.
Every color always shows both brands: the DMC shade and its Anchor match.

The design lives in Figma (file "Untitled", key `aMCbvLZKVAotUs67PcyzNG`): frames
"Thread Index · DMC to Anchor", "Thread Index · Anchor to DMC" and "Thread Index · My palettes",
plus a "Components" section (Save button, Palette chip, Saved shade row, Palette strip).

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript, plain CSS (`src/app/globals.css`)
- `@dnd-kit/core` + `@dnd-kit/sortable` for drag and drop
- Fonts via `next/font/google`: DM Serif Display (headings), Inter (body), IBM Plex Mono (codes/labels)
- No backend yet: saved colors and palettes persist in `localStorage` (`thread-index:v1`)

## Commands

- `npm run dev` – dev server on http://localhost:3000
- `npm run build` – production build (needs network for Google Fonts)
- `npm run lint` – ESLint
- `npx tsc --noEmit` – type-check

## Layout

- `src/data/threads.ts` – the shade library (`THREAD_PAIRS`), lookup helpers (`findPair` accepts "46",
  "0046", "anchor 46"). Currently the 8 sample pairs from the design.
- `src/lib/store.ts` – client store (`useThreadStore`, `threadActions`) built on `useSyncExternalStore`
  and `localStorage`. Pair ids are DMC codes.
- `src/components/ConverterWorkspace.tsx` – lookup card (DMC/Anchor toggle, search, match) + shade library
- `src/components/PaletteBoard.tsx` – My palettes page: saved tray, palettes, drag and drop
- `src/components/Masthead.tsx` – header (My palettes link with saved count) and footer
- `src/app/page.tsx` (converter) and `src/app/palettes/page.tsx`

## Conventions

- Design tokens are CSS variables at the top of `globals.css`; match the Figma values.
- Always show both brands for a color. Mark colors as approximate.
- Keep drag and drop accessible: drag handles are buttons, keyboard sorting works, and each palette has a
  "pick one…" select as a non-drag way to add a color.

## Ideas / next steps

- Load the full DMC ↔ Anchor conversion chart instead of the 8 samples.
- Search and filter in the library.
- Accounts or sync so palettes follow the user across devices.
