"use client";

import { useState, type FormEvent } from "react";
import {
  ANCHOR_MATCH_COUNT,
  BRAND_LABEL,
  EXAMPLE_PAIR_IDS,
  PENDING_CODE,
  THREAD_PAIRS,
  findPairs,
  getPair,
  otherBrand,
  type Brand,
  type Thread,
  type ThreadPair,
} from "@/data/threads";
import { ArrowRightIcon, CloseIcon, InfoIcon, SearchIcon } from "./Icons";
import { SaveButton } from "./SaveButton";
import { swatchProps } from "./swatch";

/**
 * `others`: further pairs with the same code (an Anchor shade can match several DMC shades).
 * `unmatched`: the shade that was selected before switching to Anchor, when it has no Anchor match.
 */
type Lookup = { query: string; pair: ThreadPair | undefined; others?: ThreadPair[]; unmatched?: ThreadPair };

export function ConverterWorkspace() {
  const [brand, setBrand] = useState<Brand>("dmc");
  const [query, setQuery] = useState("666");
  const [lookup, setLookup] = useState<Lookup>({ query: "666", pair: getPair("666") });

  const runLookup = (value: string, forBrand: Brand = brand) => {
    const [pair, ...others] = findPairs(forBrand, value);
    setLookup({ query: value, pair, others });
  };

  const switchBrand = (next: Brand) => {
    if (next === brand) return;
    // Keep the same thread selected, shown in the new brand's numbering.
    const thread = lookup.pair ? lookup.pair[next] : null;
    const code = thread?.code ?? "";
    setBrand(next);
    setQuery(code);
    if (lookup.pair && !thread) {
      setLookup({ query: "", pair: undefined, unmatched: lookup.pair });
      return;
    }
    runLookup(code, next);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    runLookup(query);
  };

  return (
    <div className="workspace">
      <section className="card lookup" aria-labelledby="lookup-title">
        <div className="section-heading">
          <p className="mono-label kicker">01 / THREAD LOOKUP</p>
          <h2 id="lookup-title" className="card-title">
            Convert a thread
          </h2>
        </div>

        <form className="lookup-controls" onSubmit={onSubmit}>
          <div className="field-label-row">
            <label htmlFor="thread-number" className="field-label">
              {BRAND_LABEL[brand]} thread number
            </label>
            <BrandToggle value={brand} onChange={switchBrand} />
          </div>
          <div className="search-bar">
            <div className="search-field">
              <SearchIcon className="muted-icon" />
              <input
                id="thread-number"
                inputMode="numeric"
                autoComplete="off"
                value={query}
                placeholder={brand === "dmc" ? "e.g. 666" : "e.g. 0046"}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" className="icon-button" aria-label="Clear" onClick={() => setQuery("")}>
                  <CloseIcon />
                </button>
              )}
            </div>
            <button type="submit" className="primary-button">
              Find match <ArrowRightIcon />
            </button>
          </div>
          <div className="examples">
            <span>Try:</span>
            {EXAMPLE_PAIR_IDS.map((id) => {
              const code = getPair(id)?.[brand]?.code;
              if (!code) return null;
              return (
                <button
                  key={id}
                  type="button"
                  className="example-chip"
                  onClick={() => {
                    setQuery(code);
                    runLookup(code);
                  }}
                >
                  {code}
                </button>
              );
            })}
          </div>
        </form>

        <hr className="divider" />

        <MatchDetails brand={brand} lookup={lookup} />

        <p className="accuracy-note">
          <InfoIcon className="muted-icon" />
          Screen colors are approximate. Check actual floss before substituting.
        </p>
      </section>

      <ShadeLibrary brand={brand} />
    </div>
  );
}

function BrandToggle({ value, onChange }: { value: Brand; onChange: (brand: Brand) => void }) {
  return (
    <div className="segmented" role="group" aria-label="Convert from">
      {(["dmc", "anchor"] as const).map((b) => (
        <button
          key={b}
          type="button"
          className={value === b ? "is-active" : ""}
          aria-pressed={value === b}
          onClick={() => onChange(b)}
        >
          {BRAND_LABEL[b]}
        </button>
      ))}
    </div>
  );
}

function MatchDetails({ brand, lookup }: { brand: Brand; lookup: Lookup }) {
  const { pair, query, others = [], unmatched } = lookup;
  const match = pair ? pair[otherBrand(brand)] : null;
  return (
    <div className="match" aria-live="polite">
      <div className="match-heading">
        <h3>Suggested match</h3>
        {match && <span className="tag">APPROXIMATE</span>}
      </div>
      {pair ? (
        <>
          <ThreadRow brand={brand} thread={pair[brand]!} tone="source" />
          <ThreadRow brand={otherBrand(brand)} thread={pair[otherBrand(brand)]} tone="match" />
          {others.length > 0 && (
            <p className="also-matches">
              Also a close match for{" "}
              {others.map((p, i) => (
                <span key={p.id}>
                  {i > 0 && ", "}
                  <strong>DMC {p.dmc.code}</strong> {p.dmc.name}
                </span>
              ))}
            </p>
          )}
          <div className="match-save">
            <SaveButton pairId={pair.id} />
            <span>Save this pair to your palettes</span>
          </div>
        </>
      ) : unmatched ? (
        <div className="no-match">
          <p className="no-match-title">No Anchor match for DMC {unmatched.dmc.code} yet</p>
          <p>
            {unmatched.dmc.name} isn&rsquo;t in our Anchor chart yet. Enter an Anchor number, or switch back to DMC.
          </p>
        </div>
      ) : (
        <div className="no-match">
          <p className="no-match-title">
            {query.trim() ? `No match for “${query.trim()}”` : `Enter a ${BRAND_LABEL[brand]} number`}
          </p>
          <p>Check the number or try one of the example codes.</p>
        </div>
      )}
    </div>
  );
}

function ThreadRow({ brand, thread, tone }: { brand: Brand; thread: Thread | null; tone: "source" | "match" }) {
  return (
    <div className={`thread-row is-${tone} ${thread ? "" : "is-pending"}`}>
      <span {...swatchProps(thread, "thread-swatch swatch-grain")} />
      <div className="thread-row-text">
        <span className="mono-label">{BRAND_LABEL[brand].toUpperCase()}</span>
        <strong>{thread ? thread.name : `${BRAND_LABEL[brand]} match pending`}</strong>
      </div>
      <span className="thread-row-code">{thread ? thread.code : PENDING_CODE}</span>
    </div>
  );
}

function ShadeLibrary({ brand }: { brand: Brand }) {
  const second = otherBrand(brand);
  // Browsing by Anchor only makes sense for shades that have an Anchor match.
  const pairs = brand === "dmc" ? THREAD_PAIRS : THREAD_PAIRS.filter((p) => p.anchor);
  return (
    <section className="library" aria-labelledby="library-title">
      <div className="section-heading">
        <p className="mono-label kicker">02 / COLOR LIBRARY</p>
        <h2 id="library-title" className="card-title">
          Browse thread shades
        </h2>
      </div>
      <div className="library-guidance">
        <p>
          {brand === "dmc"
            ? "Every DMC shade, next to its Anchor match where our chart has one."
            : "Each card shows an Anchor shade next to its DMC match."}
        </p>
        <p className="mono-label">
          {brand === "dmc"
            ? `${pairs.length} DMC SHADES · ${String(ANCHOR_MATCH_COUNT).padStart(2, "0")} WITH ANCHOR MATCH`
            : `${String(pairs.length).padStart(2, "0")} SHADE PAIRS`}
        </p>
      </div>
      <ul className="shade-grid">
        {pairs.map((pair) => (
          <li key={pair.id} className="shade-card">
            <div className="shade-swatches">
              {[brand, second].map((b) => (
                <span key={b} {...swatchProps(pair[b], "swatch-grain")} />
              ))}
              <SaveButton pairId={pair.id} className="on-card" />
            </div>
            <div className="shade-details">
              {[brand, second].map((b) => {
                const thread = pair[b];
                return (
                  <div key={b}>
                    <span className="mono-label">{BRAND_LABEL[b].toUpperCase()}</span>
                    <span className="shade-code">{thread ? thread.code : PENDING_CODE}</span>
                    <span className="shade-name">{thread ? thread.name : "Match pending"}</span>
                  </div>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
