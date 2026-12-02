export type PendingClaimItem = {
  id: string;
  slug: string;
  receipt: string;
};

const PENDING_CLAIM_KEY = "wikime_pending_claim";
export const ARTICLE_CLAIMED_EVENT = "wikime:articles-claimed";
export const ARTICLE_CLAIM_PENDING_EVENT = "wikime:article-claim-pending";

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
    window.dispatchEvent(new Event(ARTICLE_CLAIM_PENDING_EVENT));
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
        typeof (item as PendingClaimItem).slug === "string" &&
        typeof (item as PendingClaimItem).receipt === "string" &&
        /^[a-f0-9]{64}$/.test((item as PendingClaimItem).receipt),
    );
  } catch {
    return [];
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
    const sent = new Set(items.map(({ receipt }) => receipt));
    const remaining = readPendingArticleClaims().filter(({ receipt }) => !sent.has(receipt));
    window.localStorage.setItem(PENDING_CLAIM_KEY, JSON.stringify(remaining));
    return data.claimed ?? 0;
  } catch {
    return 0;
  }
}
