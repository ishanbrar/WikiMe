"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ModeSelector } from "@/components/ModeSelector";
import { HomeExampleArticle } from "@/components/HomeExampleArticle";
import { HomeExampleModeTabs } from "@/components/HomeExampleModeTabs";
import { LandingHowItWorks } from "@/components/LandingHowItWorks";
import { EXAMPLE_REALISM_SLUG, getExampleArticleSlug } from "@/lib/exampleArticle";
import { withViewTransition } from "@/lib/viewTransition";
import type { ArticleMode } from "@/types/article";

const HERO_SPECIMEN: Record<
  ArticleMode,
  {
    subtitle: string;
    lead: string;
    rows: { label: string; value: string }[];
  }
> = {
  realism: {
    subtitle: "Software engineer and founder",
    lead: "Maya Chen is an American software engineer and entrepreneur, known as co-creator of OpenGrid and chief executive of Lumen Labs.",
    rows: [
      { label: "Born", value: "San Francisco, California" },
      { label: "Education", value: "Stanford University (B.S.)" },
      { label: "Occupation", value: "Software engineer, founder" },
      { label: "Honors", value: "Forbes 30 Under 30" },
    ],
  },
  creative: {
    subtitle: "Known as The Silicon Archmage",
    lead: "Maya Chen is a Bay Area systems architect whose career spans the Telemetry Schism, disputed Patagonia keynotes, and the founding of Lumen Labs.",
    rows: [
      { label: "Epithet", value: "The Silicon Archmage" },
      { label: "Known for", value: "OpenGrid, Telemetry Schism" },
      { label: "Keynote", value: "Patagonia Summit (disputed)" },
      { label: "Affiliation", value: "Lumen Labs" },
    ],
  },
};

export function LandingPage() {
  const [exampleMode, setExampleMode] = useState<ArticleMode>("realism");

  const handleExampleModeChange = (next: ArticleMode) => {
    if (next === exampleMode) return;
    withViewTransition(() => setExampleMode(next));
  };

  const specimen = HERO_SPECIMEN[exampleMode];
  const specimenSlug = getExampleArticleSlug(exampleMode);

  return (
    <div className="landing">
      <div className="landing-container">
        <p className="landing-nameplate">
          <span>Vol. I</span>
          <span>A personal encyclopaedia</span>
          <span>Two editions</span>
        </p>

        <section className="landing-hero">
          <div className="landing-hero-grid">
            <div className="landing-hero-copy">
              <p className="landing-kicker">Biography</p>
              <h1 className="landing-title">
                Your life, <em>as a Wikipedia article</em>
              </h1>
              <p className="landing-lead">
                A portrait, a few screenshots, or the links you already have.
                WikiMe drafts the entry: an infobox, a table of contents, and
                citations.
              </p>
              <div className="landing-hero-actions">
                <Link
                  href={`/generate?mode=${exampleMode}`}
                  className="landing-cta-primary"
                >
                  Start your article
                </Link>
                <Link
                  href={`/a/${EXAMPLE_REALISM_SLUG}`}
                  className="landing-cta-secondary"
                >
                  Read the Maya Chen example
                </Link>
              </div>
            </div>

            <aside className="landing-specimen-wrap" aria-label="Infobox preview">
              <div className="landing-specimen-controls">
                <span className="landing-specimen-label">Edition</span>
                <HomeExampleModeTabs
                  value={exampleMode}
                  onChange={handleExampleModeChange}
                />
              </div>

              <div
                key={exampleMode}
                className={`landing-infobox-card landing-infobox-card--${exampleMode} home-example-panel`}
              >
                <p className="landing-infobox-kicker">
                  {exampleMode === "realism" ? "Grounded edition" : "Mythic edition"}
                </p>
                <h2 className="landing-infobox-title">Maya Chen</h2>
                <p className="landing-infobox-sub">{specimen.subtitle}</p>
                <Image
                  src="/examples/maya-chen-headshot.jpg"
                  alt="Maya Chen sample infobox portrait"
                  width={96}
                  height={118}
                  className="landing-infobox-photo"
                  priority
                />
                <p className="landing-infobox-lead">{specimen.lead}</p>
                <dl className="landing-infobox-rows">
                  {specimen.rows.map((row) => (
                    <div key={row.label} className="landing-infobox-row">
                      <dt>{row.label}</dt>
                      <dd>{row.value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="landing-infobox-foot">
                  <span>Sample entry</span>
                  <Link href={`/a/${specimenSlug}`}>Open the entry</Link>
                </div>
              </div>
            </aside>
          </div>
        </section>

        <HomeExampleArticle mode={exampleMode} />

        <LandingHowItWorks />

        <section className="landing-modes">
          <div className="landing-modes-head">
            <p className="landing-kicker">Editions</p>
            <h2>Choose your narrative mode</h2>
            <p className="landing-modes-sub">
              Generate both versions together, or start in the voice you want.
            </p>
          </div>
          <ModeSelector
            value={"realism" as ArticleMode}
            onChange={() => {}}
            readOnly
          />
          <div className="landing-mode-actions">
            <Link href="/generate?mode=realism" className="landing-cta-primary">
              Start in Realism Mode
            </Link>
            <Link href="/generate?mode=creative" className="landing-cta-outline">
              Start in Creative Mode
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
