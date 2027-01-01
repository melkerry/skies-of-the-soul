import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Cloud, Eye, EyeOff, LoaderCircle, LockKeyhole, LogOut, Mail, Sparkles, UserRound } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { usePlannerSession } from "@/components/PlannerSession";
import { WeatherIcon } from "@/components/WeatherIcon";
import { WeatherScene } from "@/components/WeatherScene";
import { supabase } from "@/integrations/supabase/client";
import { requiredEmail, validNewPassword } from "@/lib/account";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "SkyMood — Sign in or create your account" },
      { name: "description", content: "Sign in to SkyMood with your email and password and keep your private mood diary and planner with you on every device." },
      { property: "og:title", content: "SkyMood — Your skies, wherever you go" },
      { property: "og:description", content: "A secure little home for your mood diary, daily plans, goals, and habits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountPage,
});

type Mode = "sign-in" | "create" | "recover";

function AccountPage() {
  const { user, ready } = usePlannerSession();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [identity, setIdentity] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    if (!user) return;
    setDisplayName(typeof user.user_metadata["display_name"] === "string" ? user.user_metadata["display_name"] : "");
  }, [user]);

  function changeMode(next: Mode) {
    setMode(next);
    setError("");
    setNotice("");
    setPassword("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const accountEmail = requiredEmail(identity);
    if (!accountEmail) {
      setError("Enter a valid email address.");
      return;
    }

    if (mode === "create") {
      if (name.trim().length < 2 || name.trim().length > 100) {
        setError("Enter your name using 2 to 100 characters.");
        return;
      }
      if (!validNewPassword(password)) {
        setError("Choose a password with at least 8 characters.");
        return;
      }
      setBusy(true);
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: accountEmail,
        password,
        options: { data: { display_name: name.trim() }, emailRedirectTo: window.location.origin },
      });
      setBusy(false);
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      if (!data.session) {
        changeMode("sign-in");
        setNotice("Check your inbox to confirm your email, then sign in with your password.");
      } else {
        toast.success("Welcome to your synced sky journal.");
        await navigate({ to: "/" });
      }
      return;
    }

    if (mode === "recover") {
      setBusy(true);
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(accountEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (resetError) setError(resetError.message);
      else setNotice("Check your inbox for a secure password-reset link.");
      return;
    }

    if (!password) {
      setError("Enter your password.");
      return;
    }
    setBusy(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: accountEmail, password });
    setBusy(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    toast.success("Welcome back. Your skies are gathering.");
    await navigate({ to: "/" });
  }

  async function signOut() {
    setBusy(true);
    const { error: signOutError } = await supabase.auth.signOut();
    setBusy(false);
    if (signOutError) setError(signOutError.message);
    else {
      setPassword("");
      setNotice("You’re signed out. Your private cloud diary stays safely stored.");
    }
  }

  return (
    <div className="skymood-app sky-breezy auth-app">
      <WeatherScene mood="breezy" />
      <header className="site-header auth-header">
        <Link to="/" className="brand" aria-label="SkyMood home">
          <span className="brand-mark"><WeatherIcon mood="breezy" /></span>
          <span><span className="brand-name">SkyMood</span><span className="brand-tagline">a little weather for your heart</span></span>
        </Link>
        <nav className="diary-planner-nav" aria-label="SkyMood pages">
          <Link to="/" className="soft-button">Mood diary</Link>
          <Link to="/planner" search={{ date: undefined }} className="soft-button">Digital planner</Link>
        </nav>
      </header>
      <main className="auth-main">
        <section className="auth-card glass-panel" aria-labelledby="account-heading">
          <span className="account-hero-icon">{user ? <Cloud size={29} /> : <UserRound size={29} />}</span>
          {!ready ? (
            <p className="auth-loading" role="status"><LoaderCircle className="spin" size={20} /> Checking your account…</p>
          ) : user ? (
            <div className="auth-signed-in">
              <p className="eyebrow">Your skies are connected</p>
              <h1 id="account-heading">Welcome{displayName ? `, ${displayName}` : " back"}.</h1>
              <p className="auth-description">Your private diary and planner are ready to travel with you.</p>
              <div className="sync-status-card status-synced"><Check size={18} /><span><strong>Signed in securely</strong><small>{user.phone ?? user.email ?? "Your SkyMood account"}</small></span></div>
              <div className="auth-destination-buttons">
                <Link to="/" className="save-button">Open my mood diary</Link>
                <Link to="/planner" search={{ date: undefined }} className="soft-button">Open my planner</Link>
              </div>
              <button type="button" className="text-button" onClick={() => void signOut()} disabled={busy}><LogOut size={15} /> Sign out</button>
            </div>
          ) : (
            <>
              <p className="eyebrow"><Sparkles size={14} /> One journal, every device</p>
              <h1 id="account-heading">{mode === "sign-in" ? "Welcome back" : mode === "create" ? "Create your account" : "Reset your password"}</h1>
              <p className="auth-description">{mode === "sign-in" ? "Sign in to bring your little skies with you." : mode === "create" ? "Your notes and plans, privately synced wherever you go." : "We’ll help you get back to your skies securely."}</p>
              {mode !== "recover" && <div className="auth-mode-tabs" role="group" aria-label="Account action">
                <button type="button" className={mode === "sign-in" ? "is-active" : ""} aria-pressed={mode === "sign-in"} onClick={() => changeMode("sign-in")}>Sign in</button>
                <button type="button" className={mode === "create" ? "is-active" : ""} aria-pressed={mode === "create"} onClick={() => changeMode("create")}>Create account</button>
              </div>}
              <form className="auth-form" onSubmit={submit} noValidate>
                {mode === "create" && <>
                  <label htmlFor="account-name">Name</label>
                  <div className="auth-input-wrap"><UserRound size={17} /><input id="account-name" autoComplete="name" required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="What should we call you?" /></div>
                </>}
                <label htmlFor="account-identity">Email</label>
                <div className="auth-input-wrap"><Mail size={17} /><input id="account-identity" type="email" inputMode="email" autoComplete="email" required value={identity} onChange={(event) => setIdentity(event.target.value)} placeholder="you@example.com" /></div>
                {mode !== "recover" && <>
                  <div className="auth-password-label"><label htmlFor="account-password">Password</label>{mode === "sign-in" && <button type="button" className="forgot-link" onClick={() => changeMode("recover")}>Forgot password?</button>}</div>
                  <div className="auth-input-wrap"><LockKeyhole size={17} /><input id="account-password" type={showPassword ? "text" : "password"} autoComplete={mode === "sign-in" ? "current-password" : "new-password"} required minLength={mode === "create" ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === "create" ? "At least 8 characters" : "Your password"} /><button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
                </>}
                {error && <p className="auth-message auth-error" role="alert">{error}</p>}
                {notice && <p className="auth-message auth-notice" role="status">{notice}</p>}
                <button className="save-button account-main-button" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : mode === "recover" ? <Mail size={17} /> : <LockKeyhole size={17} />}{mode === "sign-in" ? "Sign in" : mode === "create" ? "Create account" : "Send reset link"}</button>
                {mode === "recover" && <button type="button" className="text-button" onClick={() => changeMode("sign-in")}><ArrowLeft size={14} /> Back to sign in</button>}
              </form>
              {mode === "create" && <p className="account-privacy">Confirm your email once, then sign in with your password. No SMS needed.</p>}
            </>
          )}
        </section>
        <p className="auth-footnote"><LockKeyhole size={13} /> Only you can read your private skies and plans.</p>
      </main>
    </div>
  );
}
