import { NextResponse } from "next/server";
import { z } from "zod";
import {
  claimGuestArticleServer,
  getArticleBySlugServer,
} from "@/lib/articleStore";
import { verifyArticleClaimReceipt } from "@/lib/articleClaimReceipt";
import { getAuthUser } from "@/lib/supabase/server";

const claimSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(120),
        slug: z.string().min(1).max(120),
        receipt: z.string().regex(/^[a-f0-9]{64}$/),
      }),
    )
    .max(6),
});

export async function POST(req: Request) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = claimSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    let claimed = 0;
    for (const item of parsed.data.items) {
      const existing = await getArticleBySlugServer(item.slug);
      if (
        existing?.id === item.id &&
        !existing.userId &&
        !existing.creatorEmail &&
        verifyArticleClaimReceipt(existing, item.receipt) &&
        await claimGuestArticleServer(existing, user)
      ) {
        claimed += 1;
      }
    }
    return NextResponse.json({ claimed });
  } catch (error) {
    console.error("[WikiMe] Article claim failed", error);
    return NextResponse.json({ error: "Could not claim articles. Try again shortly." }, { status: 500 });
  }
}
