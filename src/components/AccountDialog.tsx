import * as Dialog from "@radix-ui/react-dialog";
import type { User } from "@supabase/supabase-js";
import {
  Check,
  Cloud,
  CloudOff,
  Heart,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Mail,
  RefreshCw,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import type { DiarySyncStatus } from "@/lib/diary-sync";

interface AccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User | null;
  syncStatus: DiarySyncStatus;
  onSignOut: () => Promise<void>;
  onRetrySync: () => void;
}

export function AccountDialog({
  open,
  onOpenChange,
  user,
  syncStatus,
  onSignOut,
  onRetrySync,
}: AccountDialogProps) {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!open) {
      setError("");
      setNotice("");
      setBusy(false);
      setPassword("");
    }
  }, [open]);

  async function handleEmailAuth(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (password.length < 6) {
      setError("Use at least 6 characters for your password.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "sign-up") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setNotice("Check your inbox to confirm your email, then come back to sign in.");
          setMode("sign-in");
          setPassword("");
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      }
      onOpenChange(false);
      toast.success("Welcome to your synced sky journal.");
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "We could not sign you in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleOAuth(provider: "google" | "lovable") {
    setBusy(true);
    setError("");
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setError(result.error.message || "That sign-in method is not available right now.");
      setBusy(false);
      return;
    }
    if (result.redirected) return;
    setBusy(false);
    onOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="memory-overlay" />
        <Dialog.Content className="memory-dialog account-dialog">
          <Dialog.Close className="dialog-close" aria-label="Close account window">
            <X size={19} />
          </Dialog.Close>

          {user ? (
            <div className="account-summary">
              <span className={`account-hero-icon ${syncStatus === "error" ? "has-error" : ""}`}>
                {syncStatus === "error" ? <CloudOff size={30} /> : <Cloud size={30} />}
              </span>
              <p className="eyebrow">Your SkyMood account</p>
              <Dialog.Title>
                {syncStatus === "synced"
                  ? "Your skies are synced"
                  : syncStatus === "syncing"
                    ? "Gathering your skies…"
                    : "Your diary is safely cached"}
              </Dialog.Title>
              <Dialog.Description>{user.email}</Dialog.Description>

              <div className={`sync-status-card status-${syncStatus}`}>
                {syncStatus === "syncing" ? (
                  <LoaderCircle className="spin" size={18} />
                ) : syncStatus === "synced" ? (
                  <Check size={18} />
                ) : (
                  <CloudOff size={18} />
                )}
                <span>
                  <strong>
                    {syncStatus === "synced"
                      ? "Up to date"
                      : syncStatus === "syncing"
                        ? "Syncing changes"
                        : "Sync needs attention"}
                  </strong>
                  <small>
                    {syncStatus === "error"
                      ? "Your latest changes remain on this device. Retry when you are online."
                      : "New saves and edits appear on your other signed-in devices."}
                  </small>
                </span>
              </div>

              {syncStatus === "error" && (
                <button type="button" className="save-button account-main-button" onClick={onRetrySync}>
                  <RefreshCw size={16} /> Retry sync
                </button>
              )}
              <button
                type="button"
                className="soft-button account-signout"
                onClick={() => void onSignOut()}
              >
                <LogOut size={16} /> Sign out
              </button>
              <p className="account-privacy">Only you can read, change, or delete your cloud diary.</p>
            </div>
          ) : (
            <>
              <span className="account-hero-icon"><UserRound size={29} /></span>
              <p className="eyebrow">One journal, every device</p>
              <Dialog.Title>{mode === "sign-in" ? "Welcome back" : "Create your SkyMood account"}</Dialog.Title>
              <Dialog.Description>
                {mode === "sign-in"
                  ? "Sign in to bring your little skies with you."
                  : "Your existing notes will be merged after you confirm your email."}
              </Dialog.Description>

              <div className="auth-mode-tabs" role="group" aria-label="Account action">
                <button
                  type="button"
                  className={mode === "sign-in" ? "is-active" : ""}
                  onClick={() => { setMode("sign-in"); setError(""); setNotice(""); }}
                  aria-pressed={mode === "sign-in"}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  className={mode === "sign-up" ? "is-active" : ""}
                  onClick={() => { setMode("sign-up"); setError(""); setNotice(""); }}
                  aria-pressed={mode === "sign-up"}
                >
                  Create account
                </button>
              </div>

              <form className="auth-form" onSubmit={handleEmailAuth}>
                <label htmlFor="account-email">Email</label>
                <div className="auth-input-wrap">
                  <Mail size={17} />
                  <input
                    id="account-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <label htmlFor="account-password">Password</label>
                <div className="auth-input-wrap">
                  <LockKeyhole size={17} />
                  <input
                    id="account-password"
                    type="password"
                    autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 6 characters"
                  />
                </div>
                {error && <p className="auth-message auth-error" role="alert">{error}</p>}
                {notice && <p className="auth-message auth-notice" role="status">{notice}</p>}
                <button type="submit" className="save-button account-main-button" disabled={busy}>
                  {busy ? <LoaderCircle className="spin" size={17} /> : <Mail size={17} />}
                  {mode === "sign-in" ? "Sign in with email" : "Create account"}
                </button>
              </form>

              <div className="auth-divider"><span>or continue with</span></div>
              <div className="auth-providers">
                <button type="button" className="soft-button" onClick={() => void handleOAuth("google")} disabled={busy}>
                  <span className="google-mark" aria-hidden="true">G</span> Google
                </button>
                <button type="button" className="soft-button" onClick={() => void handleOAuth("lovable")} disabled={busy}>
                  <Heart size={16} /> Lovable
                </button>
              </div>
              <p className="account-privacy">No account? No problem. You can keep using SkyMood privately on this device.</p>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
