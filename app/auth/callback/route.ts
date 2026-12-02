import { NextResponse } from "next/server";
import { sanitizeNextPath } from "@/lib/authRedirect";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = sanitizeNextPath(searchParams.get("next"), "/account");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return new NextResponse(null, {
        status: 307,
        headers: { Location: `/login?error=auth_callback_failed&next=${encodeURIComponent(next)}` },
      });
    }
  }

  return new NextResponse(null, { status: 307, headers: { Location: next } });
}
