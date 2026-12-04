import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <div className="auth-page">
      <div className="auth-spread">
        <aside className="auth-marginalia">
          <p className="auth-kicker">Register</p>
          <p className="auth-aside-display">Claim the article.</p>
          <p className="auth-aside-note">
            An account saves both editions and the link you share.
          </p>
        </aside>
        <div>
          <Suspense fallback={<p className="text-ink/70">Loading…</p>}>
            <AuthForm mode="signup" />
          </Suspense>
          <p className="auth-page-back">
            <Link href="/">Back to WikiMe</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
