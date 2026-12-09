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
import { useT } from "@/lib/i18n";

/**
 * `others`: further pairs with the same code (an Anchor shade can match several DMC shades).
 * `unmatched`: the shade that was selected before switching to Anchor, when it has no Anchor match.
 */
type Lookup = { query: string; pair: ThreadPair | undefined; others?: ThreadPair[]; unmatched?: ThreadPair };

export function ConverterWorkspace() {
  const t = useT().lookup;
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
          <p className="mono-label kicker">{t.kicker}</p>
          <h2 id="lookup-title" className="card-title">
            {t.title}
          </h2>
        </div>

        <form className="lookup-controls" onSubmit={onSubmit}>
          <div className="field-label-row">
            <label htmlFor="thread-number" className="field-label">
              {t.fieldLabel(BRAND_LABEL[brand])}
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
                placeholder={t.placeholder(brand === "dmc" ? "666" : "0046")}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" className="icon-button" aria-label={t.clear} onClick={() => setQuery("")}>
                  <CloseIcon />
                </button>
              )}
            </div>
            <button type="submit" className="primary-button">
              {t.find} <ArrowRightIcon />
            </button>
          </div>
          <div className="examples">
            <span>{t.try}</span>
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
          {t.accuracy}
        </p>
      </section>

      <ShadeLibrary brand={brand} />
    </div>
  );
}

function BrandToggle({ value, onChange }: { value: Brand; onChange: (brand: Brand) => void }) {
  const t = useT().lookup;
  return (
    <div className="segmented" role="group" aria-label={t.convertFrom}>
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
  const t = useT().lookup;
  return (
    <div className="match" aria-live="polite">
      <div className="match-heading">
        <h3>{t.suggested}</h3>
        {match && <span className="tag">{t.approximate}</span>}
      </div>
      {pair ? (
        <>
          <ThreadRow brand={brand} thread={pair[brand]!} tone="source" />
          <ThreadRow brand={otherBrand(brand)} thread={pair[otherBrand(brand)]} tone="match" />
          {others.length > 0 && (
            <p className="also-matches">
              {t.alsoMatch}{" "}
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
            <span>{t.savePair}</span>
          </div>
        </>
      ) : unmatched ? (
        <div className="no-match">
          <p className="no-match-title">{t.noAnchorTitle(unmatched.dmc.code)}</p>
          <p>{t.noAnchorBody(unmatched.dmc.name)}</p>
        </div>
      ) : (
        <div className="no-match">
          <p className="no-match-title">
            {query.trim() ? t.noMatchTitle(query.trim()) : t.enterNumber(BRAND_LABEL[brand])}
          </p>
          <p>{t.noMatchBody}</p>
        </div>
      )}
    </div>
  );
}

function ThreadRow({ brand, thread, tone }: { brand: Brand; thread: Thread | null; tone: "source" | "match" }) {
  const t = useT().lookup;
  return (
    <div className={`thread-row is-${tone} ${thread ? "" : "is-pending"}`}>
      <span {...swatchProps(thread, "thread-swatch swatch-grain")} />
      <div className="thread-row-text">
        <span className="mono-label">{BRAND_LABEL[brand].toUpperCase()}</span>
        <strong>{thread ? thread.name : t.pending(BRAND_LABEL[brand])}</strong>
      </div>
      <span className="thread-row-code">{thread ? thread.code : PENDING_CODE}</span>
    </div>
  );
}

function ShadeLibrary({ brand }: { brand: Brand }) {
  const second = otherBrand(brand);
  // Browsing by Anchor only makes sense for shades that have an Anchor match.
  const pairs = brand === "dmc" ? THREAD_PAIRS : THREAD_PAIRS.filter((p) => p.anchor);
  const t = useT().library;
  return (
    <section className="library" aria-labelledby="library-title">
      <div className="section-heading">
        <p className="mono-label kicker">{t.kicker}</p>
        <h2 id="library-title" className="card-title">
          {t.title}
        </h2>
      </div>
      <div className="library-guidance">
        <p>
          {brand === "dmc" ? t.guideDmc : t.guideAnchor}
        </p>
        <p className="mono-label">
          {brand === "dmc" ? t.countDmc(pairs.length, ANCHOR_MATCH_COUNT) : t.countAnchor(pairs.length)}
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
                    <span className="shade-name">{thread ? thread.name : t.pending}</span>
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
