"use client";

import Image from "next/image";
import Link from "next/link";
import { getExampleArticleSlug } from "@/lib/exampleArticle";
import {
  EXAMPLE_SCREENSHOT,
  EXAMPLE_SCREENSHOT_REALISM,
  MAYA_SCREENSHOT_BLUR,
} from "@/lib/exampleImages";
import type { ArticleMode } from "@/types/article";

const COPY: Record<
  ArticleMode,
  { title: string; desc: string; screenshotCaption: string; demoLabel: string }
> = {
  realism: {
    title: "From résumé to wiki biography",
    desc: "WikiMe turns Maya Chen’s job titles and bullet points into a biography that tells the story behind her work.",
    screenshotCaption: "Open full Realism article",
    demoLabel: "Generated Realism article",
  },
  creative: {
    title: "From résumé to Creative biography",
    desc: "The same résumé becomes an imagined biography with fictional quotes, rivalries, and career lore.",
    screenshotCaption: "Open full Creative article",
    demoLabel: "Generated Creative article",
  },
};

export function HomeExampleArticle({ mode }: { mode: ArticleMode }) {
  const copy = COPY[mode];
  const slug = getExampleArticleSlug(mode);
  const shot = mode === "creative" ? EXAMPLE_SCREENSHOT : EXAMPLE_SCREENSHOT_REALISM;

  return (
    <section className="home-example" aria-labelledby="home-example-heading">
      <div key={mode} className="home-example-panel">
        <div className="home-example-header">
          <p className="landing-kicker">Proof</p>
          <h2 id="home-example-heading" className="home-example-title">
            {copy.title}
          </h2>
          <p className="home-example-desc">{copy.desc}</p>
        </div>

        <div className="home-example-split">
          <figure className="home-example-demo-col">
            <Image
              src="/examples/maya-chen-resume-crop.webp"
              alt="Top of Maya Chen’s résumé listing her work as Lumen Labs co-founder and CEO, OpenGrid co-creator, and her Stanford computer science degree."
              width={1020}
              height={678}
              className="home-example-screenshot home-example-resume"
              loading="eager"
              sizes="(max-width: 899px) calc(100vw - 2rem), 440px"
            />
            <figcaption className="home-example-caption">
              <span className="home-example-fig">Fig. 01</span>
              <span>Before · Maya Chen’s résumé</span>
            </figcaption>
          </figure>
          <figure className="home-example-demo-col">
            <Link href={`/a/${slug}`} className="home-example-screenshot-link">
              <Image
                src={shot.src}
                alt={`Screenshot of the WikiMe ${mode} article for Maya Chen`}
                width={shot.width}
                height={shot.height}
                className="home-example-screenshot"
                loading="eager"
                placeholder="blur"
                blurDataURL={MAYA_SCREENSHOT_BLUR}
                sizes="(max-width: 899px) calc(100vw - 2rem), 600px"
              />
              <span className="home-example-screenshot-caption">
                <span className="home-example-fig">Fig. 02</span>
                <span>{copy.screenshotCaption}</span>
              </span>
            </Link>
          </figure>
        </div>
      </div>
    </section>
  );
}
