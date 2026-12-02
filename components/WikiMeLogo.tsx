import Link from "next/link";

type WikiMeLogoProps = {
  className?: string;
  /** Header vs footer class hooks */
  variant?: "header" | "footer";
};

/**
 * Clean typographic WikiMe wordmark in Newsreader display serif.
 */
export function WikiMeLogo({
  className,
  variant = "header",
}: WikiMeLogoProps) {
  const base =
    variant === "header" ? "site-header-logo" : "site-footer-logo";

  return (
    <Link
      href="/"
      className={`${base} wikime-lockup ${className ?? ""}`.trim()}
      aria-label="WikiMe home"
    >
      <span className="wikime-lockup-text">WikiMe</span>
    </Link>
  );
}
