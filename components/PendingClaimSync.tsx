"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { syncPendingArticleClaims } from "@/lib/pendingClaim";

export function PendingClaimSync() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    void syncPendingArticleClaims().then((claimed) => {
      if (!cancelled && claimed > 0) {
        router.refresh();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  return null;
}
