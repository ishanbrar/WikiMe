"use client";

import type { IntakeData } from "@/types/article";

/**
 * Live-updating preview of the Wikipedia-style right-hand infobox ("bio box")
 * shown right before the Bio fields so users see exactly where each detail lands.
 */
export function BioInfoboxExample({
  intake,
  headshot,
}: {
  intake: IntakeData;
  headshot?: string;
}) {
  const name =
    intake.articleTitle.trim() || intake.fullName.trim() || "Alex Johnson";
  const isDefaultName =
    !intake.articleTitle.trim() && !intake.fullName.trim();

  const rows: {
    label: string;
    value: string;
    isExample: boolean;
  }[] = [
    {
      label: "Born",
      value:
        [intake.birthday.trim(), intake.birthplace.trim()]
          .filter(Boolean)
          .join(" · ") || "12 August 1990 · Austin, Texas",
      isExample: !intake.birthday.trim() && !intake.birthplace.trim(),
    },
    {
      label: "Location",
      value: intake.currentLocation.trim() || "Brooklyn, New York",
      isExample: !intake.currentLocation.trim(),
    },
    {
      label: "Education",
      value: intake.education.trim() || "MIT (B.S. Computer Science)",
      isExample: !intake.education.trim(),
    },
    {
      label: "Occupation",
      value:
        intake.occupation.trim() || "Software engineer, Founder & CEO",
      isExample: !intake.occupation.trim(),
    },
  ];

  const socialCount = [
    intake.instagramUrl,
    intake.linkedinUrl,
    intake.xUrl,
  ].filter((v) => v.trim().length > 0).length;

  return (
    <div className="bio-infobox-guide" aria-label="Bio box preview">
      <div className="bio-infobox-guide-copy">
        <p className="bio-infobox-guide-title">
          Where this goes: your Wikipedia bio box
        </p>
        <p className="bio-infobox-guide-text">
          Details you enter below populate the right-hand summary infobox at the
          top of your article—just like a real Wikipedia entry.
        </p>
      </div>

      <table className="bio-infobox-sample" aria-label="Example Wikipedia bio box">
        <caption
          className={`bio-infobox-sample-title${isDefaultName ? " bio-infobox-sample-muted" : ""}`}
        >
          {name}
        </caption>
        <tbody>
          <tr>
            <td colSpan={2} className="bio-infobox-sample-photo-cell">
              {headshot ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={headshot}
                  alt={name}
                  className="bio-infobox-sample-img"
                />
              ) : (
                <div className="bio-infobox-sample-placeholder">
                  <span>Portrait from Uploads</span>
                </div>
              )}
            </td>
          </tr>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="bio-infobox-sample-label">
                {row.label}
              </th>
              <td
                className={`bio-infobox-sample-val${row.isExample ? " bio-infobox-sample-muted" : ""}`}
              >
                {row.value}
              </td>
            </tr>
          ))}
          <tr>
            <th scope="row" className="bio-infobox-sample-label">
              Links
            </th>
            <td
              className={`bio-infobox-sample-val${socialCount === 0 ? " bio-infobox-sample-muted" : ""}`}
            >
              {socialCount > 0
                ? `${socialCount} profile icon${socialCount === 1 ? "" : "s"} linked`
                : "Optional social icons"}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
