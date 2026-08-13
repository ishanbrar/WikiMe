import type { MetadataRoute } from "next";
import { CANONICAL_APP_URL } from "@/lib/appUrl";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: "/",
    },
    host: CANONICAL_APP_URL,
  };
}
