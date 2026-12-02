const STEPS = [
  {
    title: "Upload screenshots or paste links",
    text: "Drop in a portrait for the infobox plus LinkedIn, Instagram, or portfolio screenshots. Links and screenshots are extracted concurrently.",
  },
  {
    title: "Review structured biography fields",
    text: "Only your name and article title are required. Optional location, education, occupation, and pasted notes populate the bio box and body sections.",
  },
  {
    title: "Edit, switch editions, and publish",
    text: "Stream your draft live, refine individual sections or Wikipedia cross-links inline, and share a permanent link.",
  },
] as const;

export function LandingHowItWorks() {
  return (
    <section className="landing-how-it-works" aria-label="How WikiMe works">
      <div className="landing-ledger-grid">
        <div className="landing-ledger-intro">
          <h2 className="landing-section-title">How a profile becomes an entry</h2>
          <p className="landing-ledger-note">
            Every section follows standard Wikipedia structure: lead summary,
            right-hand infobox, table of contents, and numbered citations.
          </p>
        </div>

        <ol className="landing-steps">
          {STEPS.map((step) => (
            <li key={step.title} className="landing-step-item">
              <article className="landing-step">
                <h3 className="landing-step-title">{step.title}</h3>
                <p className="landing-step-text">{step.text}</p>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
