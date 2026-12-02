import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getArticleBySlugServer,
  saveArticleServer,
} from "@/lib/articleStore";
import { getAuthUser } from "@/lib/supabase/server";

const claimSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(120),
        slug: z.string().min(1).max(120),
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

  let claimed = 0;
  for (const item of parsed.data.items) {
    const existing = await getArticleBySlugServer(item.slug);
    if (
      existing &&
      existing.id === item.id &&
      !existing.userId &&
      !existing.creatorEmail
    ) {
      await saveArticleServer({
        ...existing,
        userId: user.id,
        creatorEmail: user.email ?? undefined,
        updatedAt: new Date().toISOString(),
      });
      claimed += 1;
    }
  }

  return NextResponse.json({ claimed });
}
