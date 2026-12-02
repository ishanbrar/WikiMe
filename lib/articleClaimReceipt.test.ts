import { afterEach, describe, expect, it, vi } from "vitest";
import { createArticleClaimReceipt, verifyArticleClaimReceipt } from "./articleClaimReceipt";

afterEach(() => vi.unstubAllEnvs());

describe("guest article receipts", () => {
  const article = { id: "saved-article", slug: "test-article", createdAt: "2026-12-01T00:00:00.000Z" };

  it("binds the private receipt to the saved article across timestamp formats", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test-secret");
    const receipt = createArticleClaimReceipt(article)!;
    expect(verifyArticleClaimReceipt({ ...article, createdAt: "2026-12-01T00:00:00+00:00" }, receipt)).toBe(true);
    expect(verifyArticleClaimReceipt({ ...article, id: "another-id" }, receipt)).toBe(false);
    expect(verifyArticleClaimReceipt({ ...article, slug: "another-slug" }, receipt)).toBe(false);
    expect(verifyArticleClaimReceipt(article, "0".repeat(64))).toBe(false);
  });

  it("fails closed without a server key", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(createArticleClaimReceipt(article)).toBeNull();
    expect(verifyArticleClaimReceipt(article, "0".repeat(64))).toBe(false);
  });
});
