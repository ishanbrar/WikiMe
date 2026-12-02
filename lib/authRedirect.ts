export type OAuthProviderId = "google" | "apple" | "twitter";

/**
 * Validates a post-authentication `next` redirect path so open redirects
 * (`https://...`, `//evil.com`, `/\evil.com`, control chars) are rejected.
 */
export function sanitizeNextPath(
  next: string | null | undefined,
  fallback = "/account",
): string {
  if (!next || typeof next !== "string") return fallback;
  const trimmed = next.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (/[\r\n\t\0]/.test(trimmed)) return fallback;
  const url = new URL(trimmed, "https://wikime.invalid");
  if (url.pathname.startsWith("//")) return fallback;
  return url.pathname + url.search + url.hash;
}

/**
 * Reads enabled OAuth providers from `NEXT_PUBLIC_OAUTH_PROVIDERS`
 * (comma-separated: google, apple, twitter). Only list providers enabled
 * in the Supabase project.
 */
export function getConfiguredOAuthProviders(
  raw = process.env.NEXT_PUBLIC_OAUTH_PROVIDERS,
): OAuthProviderId[] {
  if (!raw?.trim()) return [];
  const normalized = raw.trim().toLowerCase();
  if (normalized === "none" || normalized === "off" || normalized === "false") {
    return [];
  }
  const allowed = new Set<OAuthProviderId>(["google", "apple", "twitter"]);
  return normalized
    .split(",")
    .map((part) => part.trim() as OAuthProviderId)
    .filter((part, idx, arr) => allowed.has(part) && arr.indexOf(part) === idx);
}
