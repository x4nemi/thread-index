@AGENTS.md

# Thread Index

A DMC ↔ Anchor embroidery floss converter. Users look up a thread number in either brand, browse a
library of paired shades, save colors (heart button) and build palettes they can drag into any order.
Every color shows both brands: the DMC shade and its Anchor match (or "match pending" until the Anchor chart is loaded).

The design lives in Figma (file "Untitled", key `aMCbvLZKVAotUs67PcyzNG`): frames
"Thread Index · DMC to Anchor", "Thread Index · Anchor to DMC" and "Thread Index · My palettes",
plus a "Components" section (Save button, Palette chip, Saved shade row, Palette strip).

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript, plain CSS (`src/app/globals.css`)
- `@dnd-kit/core` + `@dnd-kit/sortable` for drag and drop
- Fonts via `next/font/google`: DM Serif Display (headings), Inter (body), IBM Plex Mono (codes/labels)
- No backend yet: saved colors and palettes persist in `localStorage` (`thread-index:v2`;
  bump the version in `store.ts` to reset everyone, and add the old key to `OLD_STORAGE_KEYS`)

## Commands

- `npm run dev` – dev server on http://localhost:3000
- `npm run build` – production build (needs network for Google Fonts)
- `npm run lint` – ESLint
- `npx tsc --noEmit` – type-check
- `npm run deploy` – static build (`out/`) and upload to Azure Static Web Apps (needs `az login`)

## Hosting

- Live at https://dmc-anchor.com (and www). Azure Static Web App `dmc-anchor` (Free), resource group `thread`.
- `next.config.ts` uses `output: "export"`, so no server features (route handlers with POST, `cookies()`,
  `cacheComponents`, etc.). DNS is the Azure DNS zone `dmc-anchor.com` in the same group (apex ALIAS → the app,
  `www` CNAME, `_dnsauth` TXT for validation). `public/staticwebapp.config.json` serves the app's 404 page.

## Layout

- `src/data/dmc-colors.ts` – generated list of all 454 DMC shades (code, name, hex) from the MIT-licensed
  `sharlagelfand/dmc` data set, with 24 outlier colors corrected (listed in its header); keep its license
  header. Don't edit by hand.
- `src/data/anchor-colors.ts` – generated list of 442 Anchor shades (four-digit code, name, hex) from the
  MIT-licensed `lindsaylandry/go-cross-stitch` palette; keep its license header. Used for Anchor swatch colors
  and names only. Don't derive DMC↔Anchor pairings from these colors: nearest-color matching agreed with a
  published chart for only ~9% of shades, because the two community color lists aren't measured the same way.
- `src/data/anchor-matches.ts` – generated DMC code → Anchor code table (453 matches) from the chart rows of
  The Cross Stitch Pattern Maker's DMC → Anchor table (code pairings only); its closest-color guesses are
  replaced by the Cyberstitchers chart (PDF in `data-sources/`, gitignored, never deploy it). Never pick
  between pairings by swatch color.
- `src/data/threads.ts` – the shade library (`THREAD_PAIRS`: one pair per DMC shade, `anchor` is null when
  no match is known), the DMC → Anchor pairing from `anchor-matches.ts`, `findPairs`, lookup helpers (`findPair`
  accepts "46", "0046", "anchor 46", "white").
- `src/lib/i18n.ts` – English/Spanish UI strings (`useT()`), language choice in `localStorage`
  (`thread-index:locale`, else the browser language). Pages pre-render in English and switch on load.
  Add every new UI string to both `en` and `es`; thread names stay in English as the makers publish them.
- `src/lib/store.ts` – client store (`useThreadStore`, `threadActions`) built on `useSyncExternalStore`
  and `localStorage`. Pair ids are DMC codes.
- `src/components/ConverterWorkspace.tsx` – lookup card (DMC/Anchor toggle, search, match) + shade library
- `src/components/PaletteBoard.tsx` – My palettes page: saved tray, palettes, drag and drop
- `src/components/Masthead.tsx` – header (My palettes link, EN/ES toggle) and footer
- `src/app/page.tsx` (converter) and `src/app/palettes/page.tsx`

## Conventions

- Design tokens are CSS variables at the top of `globals.css`; match the Figma values.
- Always show both brands for a color; a missing Anchor match shows a striped swatch (`swatchProps` in
  `src/components/swatch.ts`) and "—". Mark colors as approximate.
- Keep drag and drop accessible: drag handles are buttons, keyboard sorting works, and each palette has a
  "pick one…" select as a non-drag way to add a color.

## Ideas / next steps

- Search and filter in the library.
- Accounts or sync so palettes follow the user across devices.
