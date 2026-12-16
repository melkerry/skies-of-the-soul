import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Cloud, Eye, EyeOff, LoaderCircle, LockKeyhole, LogOut, Mail, Phone, Sparkles, UserRound } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { usePlannerSession } from "@/components/PlannerSession";
import { WeatherIcon } from "@/components/WeatherIcon";
import { WeatherScene } from "@/components/WeatherScene";
import { supabase } from "@/integrations/supabase/client";
import { normalizePhone, optionalEmail, validNewPassword } from "@/lib/account";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "SkyMood — Sign in or create your account" },
      { name: "description", content: "Sign in to SkyMood with your mobile number and keep your private mood diary and planner with you on every device." },
      { property: "og:title", content: "SkyMood — Your skies, wherever you go" },
      { property: "og:description", content: "A secure little home for your mood diary, daily plans, goals, and habits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountPage,
});

type Mode = "sign-in" | "create" | "recover";
type Verification = { kind: "create" | "recover"; phone: string; password: string; email?: string };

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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verification, setVerification] = useState<Verification | null>(null);
  const [code, setCode] = useState("");
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    if (!user) return;
    setDisplayName(typeof user.user_metadata["display_name"] === "string" ? user.user_metadata["display_name"] : "");
  }, [user]);

  function changeMode(next: Mode) {
    setMode(next);
    setError("");
    setNotice("");
    setVerification(null);
    setCode("");
    setPassword("");
  }

  function readIdentity(value: string): { phone?: string; email?: string } | null {
    if (value.includes("@")) {
      const validEmail = optionalEmail(value);
      if (!validEmail) {
        setError("Enter a valid email address.");
        return null;
      }
      return { email: validEmail };
    }
    const phone = normalizePhone(value);
    if (!phone) {
      setError("Use an international mobile number, for example +1 415 555 0132.");
      return null;
    }
    return { phone };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const parsedIdentity = readIdentity(identity);
    if (!parsedIdentity) return;

    if (mode === "create") {
      if (!parsedIdentity.phone) {
        setError("Use a mobile number to create your account. Existing email accounts can still sign in.");
        return;
      }
      if (name.trim().length < 2 || name.trim().length > 100) {
        setError("Enter your name using 2 to 100 characters.");
        return;
      }
      const optional = optionalEmail(email);
      if (optional === null) {
        setError("Enter a valid email address or leave it blank.");
        return;
      }
      if (!validNewPassword(password)) {
        setError("Choose a password with at least 8 characters.");
        return;
      }
      setBusy(true);
      const { error: signUpError } = await supabase.auth.signUp({
        phone: parsedIdentity.phone,
        password,
        options: { data: { display_name: name.trim() }, channel: "sms" },
      });
      setBusy(false);
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      setVerification({ kind: "create", phone: parsedIdentity.phone, password, ...(optional ? { email: optional } : {}) });
      setNotice("We sent a verification code to your mobile number.");
      return;
    }

    if (mode === "recover") {
      setBusy(true);
      if (parsedIdentity.email) {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(parsedIdentity.email, {
          redirectTo: `${window.location.origin}/auth`,
        });
        setBusy(false);
        if (resetError) setError(resetError.message);
        else setNotice("Check your inbox for a secure password-reset link.");
        return;
      }
      const phone = parsedIdentity.phone;
      if (!phone) return;
      const { error: recoveryError } = await supabase.auth.signInWithOtp({
        phone,
        options: { channel: "sms", shouldCreateUser: false },
      });
      setBusy(false);
      if (recoveryError) {
        setError(recoveryError.message);
        return;
      }
      setVerification({ kind: "recover", phone, password: "" });
      setNotice("Enter the code from your SMS, then choose a new password.");
      return;
    }

    if (!password) {
      setError("Enter your password.");
      return;
    }
    setBusy(true);
    const credentials = parsedIdentity.phone
      ? { phone: parsedIdentity.phone, password }
      : { email: parsedIdentity.email ?? "", password };
    const { error: signInError } = await supabase.auth.signInWithPassword(credentials);
    setBusy(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    toast.success("Welcome back. Your skies are gathering.");
    await navigate({ to: "/" });
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!verification) return;
    setError("");
    setNotice("");
    if (!/^\d{6}$/.test(code.trim())) {
      setError("Enter the 6-digit code from your SMS.");
      return;
    }
    if (verification.kind === "recover" && !validNewPassword(verification.password)) {
      setError("Choose a new password with at least 8 characters.");
      return;
    }
    setBusy(true);
    const { error: verifyError } = await supabase.auth.verifyOtp({
      phone: verification.phone,
      token: code.trim(),
      type: "sms",
    });
    if (verifyError) {
      setBusy(false);
      setError(verifyError.message);
      return;
    }
    if (verification.kind === "recover") {
      const { error: updateError } = await supabase.auth.updateUser({ password: verification.password });
      if (updateError) {
        setBusy(false);
        setError(`Your code worked, but the password could not be changed: ${updateError.message}`);
        return;
      }
    } else if (verification.email) {
      const { error: emailError } = await supabase.auth.updateUser({ email: verification.email });
      if (emailError) setNotice(`Your account is ready. Your optional email could not be added: ${emailError.message}`);
      else setNotice("Your account is ready. Check your inbox to confirm your optional email address.");
    }
    setBusy(false);
    toast.success(verification.kind === "recover" ? "Your password has been updated." : "Welcome to your synced sky journal.");
    await navigate({ to: "/" });
  }

  async function signOut() {
    setBusy(true);
    const { error: signOutError } = await supabase.auth.signOut();
    setBusy(false);
    if (signOutError) setError(signOutError.message);
    else {
      setVerification(null);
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
          ) : user && !verification ? (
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
          ) : verification ? (
            <>
              <p className="eyebrow">One last little step</p>
              <h1 id="account-heading">Check your messages</h1>
              <p className="auth-description">Enter the 6-digit code sent to {verification.phone}.</p>
              <form className="auth-form" onSubmit={verify}>
                <label htmlFor="verification-code">SMS verification code</label>
                <input id="verification-code" className="auth-code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} placeholder="123456" autoFocus />
                {verification.kind === "recover" && <>
                  <label htmlFor="new-password">New password</label>
                  <div className="auth-input-wrap"><LockKeyhole size={17} /><input id="new-password" type={showPassword ? "text" : "password"} minLength={8} required autoComplete="new-password" value={verification.password} onChange={(event) => setVerification({ ...verification, password: event.target.value })} placeholder="At least 8 characters" /><button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
                </>}
                {error && <p className="auth-message auth-error" role="alert">{error}</p>}
                {notice && <p className="auth-message auth-notice" role="status">{notice}</p>}
                <button className="save-button account-main-button" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <Check size={17} />}{verification.kind === "recover" ? "Verify and update password" : "Verify and create account"}</button>
                <button type="button" className="text-button" disabled={busy} onClick={() => changeMode(verification.kind === "create" ? "create" : "recover")}><ArrowLeft size={14} /> Use a different number</button>
              </form>
            </>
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
                <label htmlFor="account-identity">{mode === "create" ? "Mobile number" : "Mobile number or existing email"}</label>
                <div className="auth-input-wrap">{identity.includes("@") ? <Mail size={17} /> : <Phone size={17} />}<input id="account-identity" type={identity.includes("@") ? "email" : "tel"} inputMode={identity.includes("@") ? "email" : "tel"} autoComplete={identity.includes("@") ? "email" : "tel"} required value={identity} onChange={(event) => setIdentity(event.target.value)} placeholder={mode === "create" ? "+1 415 555 0132" : "+1 415 555 0132 or you@example.com"} /></div>
                {mode === "create" && <>
                  <label htmlFor="account-email">Email <span className="optional-label">(optional)</span></label>
                  <div className="auth-input-wrap"><Mail size={17} /><input id="account-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></div>
                </>}
                {mode !== "recover" && <>
                  <div className="auth-password-label"><label htmlFor="account-password">Password</label>{mode === "sign-in" && <button type="button" className="forgot-link" onClick={() => changeMode("recover")}>Forgot password?</button>}</div>
                  <div className="auth-input-wrap"><LockKeyhole size={17} /><input id="account-password" type={showPassword ? "text" : "password"} autoComplete={mode === "sign-in" ? "current-password" : "new-password"} required minLength={mode === "create" ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === "create" ? "At least 8 characters" : "Your password"} /><button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
                </>}
                {error && <p className="auth-message auth-error" role="alert">{error}</p>}
                {notice && <p className="auth-message auth-notice" role="status">{notice}</p>}
                <button className="save-button account-main-button" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : mode === "recover" ? <Mail size={17} /> : <LockKeyhole size={17} />}{mode === "sign-in" ? "Sign in" : mode === "create" ? "Create account" : "Send recovery code"}</button>
                {mode === "recover" && <button type="button" className="text-button" onClick={() => changeMode("sign-in")}><ArrowLeft size={14} /> Back to sign in</button>}
              </form>
              {mode === "create" && <p className="account-privacy">We’ll text you a code to verify your number. Message rates may apply.</p>}
            </>
          )}
        </section>
        <p className="auth-footnote"><LockKeyhole size={13} /> Only you can read your private skies and plans.</p>
      </main>
    </div>
  );
}
