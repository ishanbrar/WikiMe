const STEPS = [
  {
    title: "Upload screenshots or paste links",
    text: "A portrait for the infobox, plus LinkedIn, Instagram, or a portfolio. Links and screenshots are read together.",
  },
  {
    title: "Review the biography fields",
    text: "Only your name and article title are required. Location, education, occupation, and notes fill the infobox and the body.",
  },
  {
    title: "Edit, switch editions, and publish",
    text: "The draft streams in. Refine a section or a Wikipedia link, then share a permanent URL.",
  },
] as const;

export function LandingHowItWorks() {
  return (
    <section className="landing-how-it-works" aria-label="How WikiMe works">
      <div className="landing-ledger-grid">
        <div className="landing-ledger-intro">
          <p className="landing-kicker">Method</p>
          <h2 className="landing-section-title">How a profile becomes an entry</h2>
          <p className="landing-ledger-note">
            The page follows a Wikipedia entry: a lead, an infobox, a table of
            contents, and numbered citations.
          </p>
        </div>

        <ol className="landing-steps">
          {STEPS.map((step, index) => (
            <li key={step.title} className="landing-step-item">
              <article className="landing-step">
                <span className="landing-step-num">
                  {String(index + 1).padStart(2, "0")}
                </span>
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
