import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const BOT_USER_AGENT =
  /bot|crawler|spider|crawling|facebookexternalhit|facebot|twitterbot|slackbot|discordbot|linkedinbot|whatsapp|telegrambot|pinterest|preview|embedly|quora link preview|google-inspectiontool|bingpreview/i;
const REQUIRE_AUTH_FOR_PUBLIC_ARTICLES = true;

function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("auth-token"));
}

function isPublicArticlePath(pathname: string): boolean {
  if (/^\/a\/[^/]+\/?$/.test(pathname)) return true;
  if (/^\/[^/]+\/?$/.test(pathname)) {
    return ![
      "/",
      "/account",
      "/admin",
      "/article",
      "/generate",
      "/login",
      "/robots.txt",
      "/signup",
      "/sitemap.xml",
    ].includes(pathname);
  }
  return false;
}

function shouldBlockBot(request: NextRequest): boolean {
  const pathname = request.nextUrl.pathname;
  const userAgent = request.headers.get("user-agent") ?? "";
  if (!BOT_USER_AGENT.test(userAgent)) return false;
  return (
    pathname === "/sitemap.xml" ||
    pathname.startsWith("/api/") ||
    isPublicArticlePath(pathname)
  );
}

export async function middleware(request: NextRequest) {
  const hasAuthCookie = hasSupabaseAuthCookie(request);

  if (shouldBlockBot(request)) {
    return new NextResponse("Not available to crawlers", {
      status: 403,
      headers: {
        "Cache-Control": "public, max-age=86400",
        "X-Robots-Tag": "noindex, nofollow, noimageindex",
      },
    });
  }

  if (
    REQUIRE_AUTH_FOR_PUBLIC_ARTICLES &&
    !hasAuthCookie &&
    (isPublicArticlePath(request.nextUrl.pathname) ||
      (request.nextUrl.pathname === "/api/articles" &&
        (request.method === "GET" || request.method === "HEAD")))
  ) {
    return new NextResponse("Public article access is temporarily unavailable.", {
      status: 503,
      headers: {
        "Cache-Control": "public, max-age=300",
        "Retry-After": "300",
        "X-Robots-Tag": "noindex, nofollow, noimageindex",
      },
    });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !hasAuthCookie) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
