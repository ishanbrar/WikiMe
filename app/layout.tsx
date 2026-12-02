import type { Metadata } from "next";
import { Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { PendingClaimSync } from "@/components/PendingClaimSync";
import { isAdminUser } from "@/lib/admin";
import { CANONICAL_APP_URL } from "@/lib/appUrl";
import { getAuthUser } from "@/lib/supabase/server";
import { wikiTitleFont } from "@/lib/wikiFonts";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const siteTitle = "WikiMe — Your Wikipedia-style biography";
const siteDescription =
  "Generate a realistic Wikipedia-style article about yourself from photos, screenshots, and a short questionnaire.";

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_APP_URL),
  title: siteTitle,
  description: siteDescription,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "WikiMe",
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: "/og-image.png",
        width: 512,
        height: 512,
        alt: "WikiMe",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: siteTitle,
    description: siteDescription,
    images: ["/og-image.png"],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const authUser = await getAuthUser();
  const initialUser = authUser
    ? { id: authUser.id, email: authUser.email }
    : null;
  const initialIsAdmin = authUser ? isAdminUser(authUser) : false;

  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${plusJakarta.variable} ${wikiTitleFont.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        {initialUser ? <PendingClaimSync key={initialUser.id} /> : null}
        <SiteHeader
          initialUser={initialUser}
          initialIsAdmin={initialIsAdmin}
        />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
