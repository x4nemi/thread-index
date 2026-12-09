"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CrossStitchIcon, HeartIcon } from "./Icons";
import { useThreadStore } from "@/lib/store";

export function Masthead() {
  const { saved } = useThreadStore();
  const pathname = usePathname();
  const onPalettes = pathname.startsWith("/palettes");

  return (
    <header className="masthead">
      <Link href="/" className="wordmark" aria-label="Thread Index home">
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
        >
          <HeartIcon size={16} />
          <span>My palettes</span>
          <span className="count-pill" aria-label={`${saved.length} saved`}>
            {saved.length}
          </span>
        </Link>
        <p className="material-label">
          <span className="mono-label">DMC / ANCHOR</span>
          <span className="material-divider" aria-hidden="true" />
          <span>Six-strand cotton</span>
        </p>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        Source: <strong>Yarnspirations Anchor conversion chart</strong>
      </p>
      <p className="mono-label">THREAD INDEX / SAMPLE LIBRARY</p>
    </footer>
  );
}
