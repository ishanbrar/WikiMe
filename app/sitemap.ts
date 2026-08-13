import type { MetadataRoute } from "next";
import { CANONICAL_APP_URL } from "@/lib/appUrl";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: CANONICAL_APP_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${CANONICAL_APP_URL}/generate`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];
  return staticRoutes;
}
