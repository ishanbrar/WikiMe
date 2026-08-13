import { getAppBaseUrl } from "@/lib/appUrl";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const baseUrl = getAppBaseUrl(request);
  return Response.redirect(new URL("/og-image.png", baseUrl).href, 302);
}
