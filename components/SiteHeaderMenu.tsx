"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MenuIcon } from "@/components/icons/ArticleToolbarIcons";
import { IconButton } from "@/components/IconButton";
import { useHeaderAuth, type HeaderAuthUser } from "@/hooks/useHeaderAuth";

export function SiteHeaderMenu({
  initialUser = null,
  initialIsAdmin = false,
}: {
  initialUser?: HeaderAuthUser;
  initialIsAdmin?: boolean;
}) {
  const { user, isAdmin, signOut } = useHeaderAuth(
    initialUser,
    initialIsAdmin,
  );
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleSignOut = async () => {
    setOpen(false);
    await signOut();
  };

  return (
    <div className="site-header-menu" ref={menuRef}>
      <div className="site-header-mobile-links" aria-label="Quick links">
        <Link href="/generate" className="site-header-mobile-link">
          Create
        </Link>
        {user ? (
          <>
            <Link href="/account" className="site-header-mobile-link">
              My articles
            </Link>
            {isAdmin && (
              <Link href="/admin" className="site-header-mobile-link">
                Admin
              </Link>
            )}
          </>
        ) : (
          <Link href="/signup" className="site-header-mobile-link">
            Sign up
          </Link>
        )}
      </div>
      <IconButton
        label="Site menu"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="site-header-menu-trigger"
      >
        <MenuIcon />
      </IconButton>
      {open && (
        <div className="site-header-menu-dropdown" role="menu">
          <Link
            href="/generate"
            role="menuitem"
            className="site-header-menu-item site-header-menu-item--cta"
            onClick={() => setOpen(false)}
          >
            Create article
          </Link>
          {user ? (
            <>
              {isAdmin && (
                <Link
                  href="/admin"
                  role="menuitem"
                  className="site-header-menu-item"
                  onClick={() => setOpen(false)}
                >
                  Admin
                </Link>
              )}
              <Link
                href="/account"
                role="menuitem"
                className="site-header-menu-item"
                onClick={() => setOpen(false)}
              >
                My articles
              </Link>
              <button
                type="button"
                role="menuitem"
                className="site-header-menu-item"
                onClick={() => void handleSignOut()}
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              href="/signup"
              role="menuitem"
              className="site-header-menu-item"
              onClick={() => setOpen(false)}
            >
              Sign up
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
