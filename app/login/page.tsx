import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <div className="auth-page">
      <div className="auth-spread">
        <aside className="auth-marginalia">
          <p className="auth-kicker">Register</p>
          <p className="auth-aside-display">Your entries stay with you.</p>
          <p className="auth-aside-note">
            Both editions, and the link you share, stay on the account.
          </p>
        </aside>
        <div>
          <Suspense fallback={<p className="text-ink/70">Loading…</p>}>
            <AuthForm mode="login" />
          </Suspense>
          <p className="auth-page-back">
            <Link href="/">Back to WikiMe</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
