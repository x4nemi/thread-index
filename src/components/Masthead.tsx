"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CrossStitchIcon, HeartIcon } from "./Icons";
import { LOCALES, setLocale, useLocale, useT } from "@/lib/i18n";

export function Masthead() {
  const locale = useLocale();
  const t = useT();
  const pathname = usePathname();
  const onPalettes = pathname.startsWith("/palettes");

  // The pages are pre-rendered in English: keep the document language and tab title in step.
  // Next writes the English metadata title after hydration and on navigation, so re-apply ours.
  useEffect(() => {
    document.documentElement.lang = locale;
    const title = onPalettes ? t.pageTitle.palettes : t.pageTitle.home;
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [locale, onPalettes, t]);

  return (
    <header className="masthead">
      <Link href="/" className="wordmark" aria-label={t.masthead.home}>
        <span className="wordmark-mark">
          <CrossStitchIcon size={20} />
        </span>
        <span className="wordmark-text">Thread Index</span>
      </Link>

      <div className="masthead-actions">
        <Link
          href="/palettes"
          className={`palettes-link ${onPalettes ? "is-current" : ""}`}
          aria-current={onPalettes ? "page" : undefined}
          aria-label={t.masthead.palettes}
          title={t.masthead.palettes}
        >
          <HeartIcon size={16} />
        </Link>
        <div className="segmented language-toggle" role="group" aria-label={t.language.label}>
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              lang={l}
              className={locale === l ? "is-active" : ""}
              aria-pressed={locale === l}
              aria-label={t.language[l]}
              onClick={() => setLocale(l)}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <p className="material-label">
          <span className="mono-label">DMC / ANCHOR</span>
          <span className="material-divider" aria-hidden="true" />
          <span>{t.masthead.material}</span>
        </p>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const t = useT();
  return (
    <footer className="site-footer">
      <p className="mono-label">{t.masthead.footer}</p>
    </footer>
  );
}
