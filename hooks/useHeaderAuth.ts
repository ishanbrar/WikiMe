"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createClient,
  hasSupabaseBrowserSession,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

export type HeaderAuthUser = {
  id: string;
  email?: string;
} | null;

export function useHeaderAuth(
  initialUser: HeaderAuthUser = null,
  initialIsAdmin = false,
) {
  const router = useRouter();
  const supabaseEnabled = isSupabaseBrowserConfigured();
  const [user, setUser] = useState<HeaderAuthUser>(initialUser);
  const [isAdmin, setIsAdmin] = useState(initialIsAdmin);

  useEffect(() => {
    if (!supabaseEnabled) return;
    const supabase = createClient();

    const syncAdmin = (hasUser: boolean) => {
      if (!hasUser) {
        setIsAdmin(false);
        return;
      }
      fetch("/api/admin/status")
        .then((r) => r.json())
        .then((body: { isAdmin?: boolean }) => setIsAdmin(Boolean(body.isAdmin)))
        .catch(() => setIsAdmin(false));
    };

    if (!initialUser && hasSupabaseBrowserSession()) {
      supabase.auth.getUser().then(({ data }) => {
        const nextUser = data.user
          ? { id: data.user.id, email: data.user.email }
          : null;
        setUser(nextUser);
        syncAdmin(Boolean(nextUser));
      });
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user
        ? { id: session.user.id, email: session.user.email }
        : null;
      setUser(next);
      syncAdmin(Boolean(next));
    });

    return () => subscription.unsubscribe();
  }, [initialUser, supabaseEnabled]);

  const signOut = async () => {
    if (!supabaseEnabled) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
    router.push("/");
    router.refresh();
  };

  return { supabaseEnabled, user, isAdmin, signOut };
}
