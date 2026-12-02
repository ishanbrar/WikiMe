"use client";

import Link from "next/link";
import { useHeaderAuth, type HeaderAuthUser } from "@/hooks/useHeaderAuth";

export type InitialAuthSummary = HeaderAuthUser;

export function AuthNav({
  initialUser = null,
  initialIsAdmin = false,
}: {
  initialUser?: InitialAuthSummary;
  initialIsAdmin?: boolean;
}) {
  const { supabaseEnabled, user, isAdmin, signOut } = useHeaderAuth(
    initialUser,
    initialIsAdmin,
  );

  if (!supabaseEnabled || !user) {
    return (
      <Link href="/signup" className="site-header-cta">
        Sign up
      </Link>
    );
  }

  return (
    <div className="site-header-auth">
      {isAdmin && (
        <Link href="/admin" className="site-header-link">
          Admin
        </Link>
      )}
      <Link href="/account" className="site-header-link">
        My articles
      </Link>
      <button
        type="button"
        className="site-header-link site-header-btn"
        onClick={() => void signOut()}
      >
        Sign out
      </button>
    </div>
  );
}
