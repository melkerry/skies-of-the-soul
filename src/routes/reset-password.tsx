import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { validNewPassword } from "@/lib/account";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Reset your password — SkyMood" },
    { name: "description", content: "Choose a new password for your private SkyMood account." },
    { property: "og:title", content: "Reset your password — SkyMood" },
    { property: "og:description", content: "Securely return to your skies and plans." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [recovery, setRecovery] = useState(false);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const isRecovery = hash.get("type") === "recovery";
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) setRecovery(true);
    });
    if (isRecovery) {
      void supabase.auth.getSession().then(({ data: sessionData }) => {
        if (sessionData.session) setRecovery(true);
      });
    }
    return () => data.subscription.unsubscribe();
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!recovery) return;
    if (!validNewPassword(password)) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) setError(updateError.message);
      else { setDone(true); setPassword(""); }
    } catch {
      setError("We could not update your password. Please try again.");
    } finally { setBusy(false); }
  }
  return <div className="skymood-app sky-breezy auth-app">
    <main className="auth-main">
      <section className="auth-card glass-panel">
        <span className="account-hero-icon"><LockKeyhole size={29} /></span>
        <h1>Reset your password</h1>
        {done ? <p role="status">Your password has been updated.</p> : recovery ?
          <form className="auth-form" onSubmit={submit} noValidate>
            <label htmlFor="reset-password">New password</label>
            <div className="auth-input-wrap">
              <input id="reset-password" type={visible ? "text" : "password"} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 8 characters" />
              <button type="button" className="password-toggle" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
            {error && <p className="auth-message auth-error" role="alert">{error}</p>}
            <button className="save-button account-main-button" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
          </form> : <p role="status">Open the password-reset link from your email. If it has expired, request a new link.</p>}
        <Link to="/auth" className="text-button">Back to sign in</Link>
      </section>
    </main>
  </div>;
}