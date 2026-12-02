export type PendingClaimItem = {
  id: string;
  slug: string;
};

const PENDING_CLAIM_KEY = "wikime_pending_claim";

export function recordPendingArticleClaims(items: PendingClaimItem[]): void {
  if (typeof window === "undefined") return;
  const valid = items.filter((i) => i.id.trim() && i.slug.trim());
  if (!valid.length) return;
  try {
    const existing = readPendingArticleClaims();
    const bySlug = new Map<string, PendingClaimItem>();
    for (const item of [...existing, ...valid]) {
      bySlug.set(item.slug, item);
    }
    window.localStorage.setItem(
      PENDING_CLAIM_KEY,
      JSON.stringify(Array.from(bySlug.values()).slice(-6)),
    );
  } catch {
    /* ignore storage quota errors */
  }
}

export function readPendingArticleClaims(): PendingClaimItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PENDING_CLAIM_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PendingClaimItem =>
        Boolean(item) &&
        typeof (item as PendingClaimItem).id === "string" &&
        typeof (item as PendingClaimItem).slug === "string",
    );
  } catch {
    return [];
  }
}

export function clearPendingArticleClaims(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PENDING_CLAIM_KEY);
  } catch {
    /* ignore */
  }
}

export async function syncPendingArticleClaims(): Promise<number> {
  const items = readPendingArticleClaims();
  if (!items.length) return 0;
  try {
    const res = await fetch("/api/articles/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    if (!res.ok) return 0;
    const data = (await res.json()) as { claimed?: number };
    clearPendingArticleClaims();
    return data.claimed ?? 0;
  } catch {
    return 0;
  }
}
