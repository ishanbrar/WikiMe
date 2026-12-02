"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { MayaChenLinkedInMock } from "@/components/MayaChenLinkedInMock";
import { getExampleArticleSlug } from "@/lib/exampleArticle";
import {
  EXAMPLE_SCREENSHOT,
  EXAMPLE_SCREENSHOT_REALISM,
  MAYA_SCREENSHOT_BLUR,
} from "@/lib/exampleImages";
import { useIsMobile } from "@/hooks/useIsMobile";
import type { ArticleMode } from "@/types/article";

const COPY: Record<
  ArticleMode,
  { title: string; desc: string; screenshotCaption: string; demoLabel: string }
> = {
  realism: {
    title: "From source profile to Realism biography",
    desc: "Facts are extracted from screenshots and pasted links, then written in neutral, third-person Wikipedia prose without invented milestones.",
    screenshotCaption: "Open full Realism article",
    demoLabel: "Generated Realism article",
  },
  creative: {
    title: "From source profile to Creative biography",
    desc: "The same profile inputs become a serialized lore entry with attributed quotes, subplots, and an expanded infobox.",
    screenshotCaption: "Open full Creative article",
    demoLabel: "Generated Creative article",
  },
};

export function HomeExampleArticle({ mode }: { mode: ArticleMode }) {
  const isMobile = useIsMobile();
  const [howOpen, setHowOpen] = useState(false);
  const copy = COPY[mode];
  const slug = getExampleArticleSlug(mode);
  const shot = mode === "creative" ? EXAMPLE_SCREENSHOT : EXAMPLE_SCREENSHOT_REALISM;

  const screenshotBlock = (
    <Link href={`/a/${slug}`} className="home-example-screenshot-link">
      <Image
        src={shot.src}
        alt={`Screenshot of the WikiMe ${mode} mode example article for Maya Chen`}
        width={shot.width}
        height={shot.height}
        className="home-example-screenshot"
        priority={mode === "realism"}
        placeholder="blur"
        blurDataURL={MAYA_SCREENSHOT_BLUR}
        sizes="(max-width: 640px) 100vw, 600px"
      />
      <span className="home-example-screenshot-caption">{copy.screenshotCaption}</span>
    </Link>
  );

  const panel = (
    <div key={mode} className="home-example-panel">
      {isMobile ? (
        <>
          <div className="home-example-header">
            <h2 id="home-example-heading" className="home-example-title">
              {copy.title}
            </h2>
            <Link href={`/a/${slug}`} className="home-example-cta">
              Read full article
            </Link>
          </div>

          {screenshotBlock}

          <button
            type="button"
            className="home-example-accordion-trigger"
            aria-expanded={howOpen}
            onClick={() => setHowOpen((v) => !v)}
          >
            Inspect source profile
            <span aria-hidden>{howOpen ? "−" : "+"}</span>
          </button>
          {howOpen && (
            <div className="home-example-accordion-panel">
              <p className="home-example-desc mb-3">{copy.desc}</p>
              <MayaChenLinkedInMock />
            </div>
          )}
        </>
      ) : (
        <>
          <div className="home-example-header">
            <div>
              <h2 id="home-example-heading" className="home-example-title">
                {copy.title}
              </h2>
              <p className="home-example-desc">{copy.desc}</p>
            </div>
            <Link href={`/a/${slug}`} className="home-example-cta">
              Read full article
            </Link>
          </div>

          <div className="home-example-split">
            <div className="home-example-demo-col">
              <p className="home-example-demo-label">Source input</p>
              <MayaChenLinkedInMock />
            </div>
            <div className="home-example-demo-col">
              <p className="home-example-demo-label">{copy.demoLabel}</p>
              {screenshotBlock}
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <section
      className={`home-example${isMobile ? " home-example--mobile" : ""}`}
      aria-labelledby="home-example-heading"
    >
      {panel}
    </section>
  );
}
