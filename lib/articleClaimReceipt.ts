import { createHmac, timingSafeEqual } from "node:crypto";
import type { SavedArticle } from "@/types/article";

type ClaimIdentity = Pick<SavedArticle, "id" | "slug" | "createdAt">;

export function createArticleClaimReceipt(article: ClaimIdentity): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createHmac("sha256", key)
    .update(JSON.stringify(["wikime-guest-claim-v1", article.id, article.slug, new Date(article.createdAt).getTime()]))
    .digest("hex");
}

export function verifyArticleClaimReceipt(article: ClaimIdentity, receipt: string): boolean {
  if (!/^[a-f0-9]{64}$/.test(receipt)) return false;
  const expected = createArticleClaimReceipt(article);
  return expected !== null && timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(receipt, "hex"));
}
