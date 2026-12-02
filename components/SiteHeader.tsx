import Link from "next/link";
import { AuthNav, type InitialAuthSummary } from "@/components/AuthNav";
import { SiteHeaderMenu } from "@/components/SiteHeaderMenu";
import { WikiMeLogo } from "@/components/WikiMeLogo";

export function SiteHeader({
  variant = "default",
  initialUser = null,
  initialIsAdmin = false,
}: {
  variant?: "default" | "landing";
  initialUser?: InitialAuthSummary;
  initialIsAdmin?: boolean;
}) {
  return (
    <header
      className={`site-header no-print ${variant === "landing" ? "site-header--landing" : ""}`}
    >
      <div className="site-header-inner">
        <WikiMeLogo variant="header" />
        <nav className="site-header-nav" aria-label="Main">
          <div className="site-header-links">
            <Link href="/generate" className="site-header-link">
              Create
            </Link>
            <AuthNav
              initialUser={initialUser}
              initialIsAdmin={initialIsAdmin}
            />
          </div>
          <SiteHeaderMenu
            initialUser={initialUser}
            initialIsAdmin={initialIsAdmin}
          />
        </nav>
      </div>
    </header>
  );
}
