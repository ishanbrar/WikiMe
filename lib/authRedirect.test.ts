import { describe, expect, it } from "vitest";
import {
  getConfiguredOAuthProviders,
  sanitizeNextPath,
} from "@/lib/authRedirect";

describe("sanitizeNextPath", () => {
  it("allows safe internal relative paths", () => {
    expect(sanitizeNextPath("/account")).toBe("/account");
    expect(sanitizeNextPath("/article?slug=abc123&mode=creative")).toBe(
      "/article?slug=abc123&mode=creative",
    );
    expect(sanitizeNextPath("/generate")).toBe("/generate");
  });

  it("rejects protocol-relative, backslash, and external URLs", () => {
    expect(sanitizeNextPath("//evil.com/phish")).toBe("/account");
    expect(sanitizeNextPath("/\\evil.com")).toBe("/account");
    expect(sanitizeNextPath("https://evil.com")).toBe("/account");
    expect(sanitizeNextPath("javascript:alert(1)")).toBe("/account");
    expect(sanitizeNextPath("/account\r\nLocation: https://evil.com")).toBe(
      "/account",
    );
    expect(sanitizeNextPath(null)).toBe("/account");
  });
});

describe("getConfiguredOAuthProviders", () => {
  it("defaults to google when unset", () => {
    expect(getConfiguredOAuthProviders(undefined)).toEqual(["google"]);
    expect(getConfiguredOAuthProviders("")).toEqual(["google"]);
  });

  it("returns empty list when disabled", () => {
    expect(getConfiguredOAuthProviders("none")).toEqual([]);
    expect(getConfiguredOAuthProviders("off")).toEqual([]);
  });

  it("parses and deduplicates valid providers", () => {
    expect(getConfiguredOAuthProviders("google, apple, twitter, google")).toEqual([
      "google",
      "apple",
      "twitter",
    ]);
  });
});
