"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ARTICLE_CLAIMED_EVENT,
  ARTICLE_CLAIM_PENDING_EVENT,
  syncPendingArticleClaims,
} from "@/lib/pendingClaim";

export function PendingClaimSync() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    const sync = async () => {
      const claimed = await syncPendingArticleClaims();
      if (!cancelled && claimed > 0) {
        window.dispatchEvent(new Event(ARTICLE_CLAIMED_EVENT));
        router.refresh();
      }
    };
    void sync();
    window.addEventListener(ARTICLE_CLAIM_PENDING_EVENT, sync);
    return () => {
      cancelled = true;
      window.removeEventListener(ARTICLE_CLAIM_PENDING_EVENT, sync);
    };
  }, [router]);

  return null;
}
