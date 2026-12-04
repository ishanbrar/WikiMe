"use client";

import type { ArticleMode } from "@/types/article";

export function ModeSelector({
  value,
  onChange,
  readOnly,
}: {
  value: ArticleMode;
  onChange: (m: ArticleMode) => void;
  readOnly?: boolean;
}) {
  const cards: { mode: ArticleMode; tag: string; title: string; desc: string }[] = [
    {
      mode: "realism",
      tag: "Grounded",
      title: "Realism Mode",
      desc: "Neutral encyclopedic biography grounded strictly in your Q&A, screenshots, and linked sources. Zero invented major facts.",
    },
    {
      mode: "creative",
      tag: "Mythic",
      title: "Creative Mode",
      desc: "Turns the same profile into a mythic biography with rivalries, quotes, and fresh subplots on every run.",
    },
  ];

  return (
    <div
      className={readOnly ? "mode-grid" : "mode-grid grid md:grid-cols-2 gap-4"}
      role="group"
      aria-label="Article mode"
    >
      {cards.map((c) => {
        const selected = !readOnly && value === c.mode;
        const dimmed = !readOnly && !selected;
        const isCreative = c.mode === "creative";

        return (
          <button
            key={c.mode}
            type="button"
            disabled={readOnly}
            aria-pressed={selected}
            onClick={() => !readOnly && onChange(c.mode)}
            className={[
              "mode-card text-left",
              isCreative ? "mode-card--creative" : "mode-card--realism",
              selected ? "mode-card--selected" : "",
              dimmed ? "mode-card--dimmed" : "",
              readOnly ? "cursor-default" : "cursor-pointer",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <span className="mode-card-sheen" aria-hidden />
            <div className="mode-card-head">
              <h3>{c.title}</h3>
              <span className="mode-card-pill">
                {selected && !readOnly ? `Active · ${c.tag}` : c.tag}
              </span>
            </div>
            <p className="mt-2 text-sm mode-card-desc">{c.desc}</p>
          </button>
        );
      })}
    </div>
  );
}
