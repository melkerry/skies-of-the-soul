import * as Dialog from '@radix-ui/react-dialog';
import { useState, type FormEvent } from 'react';
import { X, Mail, LockKeyhole } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export function PlannerAccount({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const email = String(values.get('email') ?? '');
    const password = String(values.get('password') ?? '');
    setBusy(true); setMessage('');
    try {
      const result = create
        ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/planner` } })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (result.data.session) onOpenChange(false);
      else setMessage('Check your inbox to confirm your email, then sign in here.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Sign-in failed. Please try again.'); }
    finally { setBusy(false); }
  }
  return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal>
    <Dialog.Overlay className="memory-overlay" />
    <Dialog.Content className="memory-dialog account-dialog">
      <Dialog.Close className="dialog-close" aria-label="Close planner account"><X size={19} /></Dialog.Close>
      <span className="account-hero-icon"><LockKeyhole size={28} /></span>
      <p className="eyebrow">Your plans, privately yours</p>
      <Dialog.Title>{create ? 'Create your SkyMood account' : 'Welcome back'}</Dialog.Title>
      <Dialog.Description>Sign in to save your planner and open it on another device. No profile needed.</Dialog.Description>
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="planner-email">Email</label><div className="auth-input-wrap"><Mail size={17}/><input id="planner-email" name="email" type="email" autoComplete="email" required /></div>
        <label htmlFor="planner-password">Password</label><div className="auth-input-wrap"><LockKeyhole size={17}/><input id="planner-password" name="password" type="password" minLength={6} required autoComplete={create ? 'new-password' : 'current-password'} /></div>
        {message && <p className="auth-message" role="status">{message}</p>}
        <button className="save-button account-main-button" disabled={busy}>{busy ? 'Please wait…' : create ? 'Create account' : 'Sign in with email'}</button>
      </form>
      <button type="button" className="text-button" disabled={busy} onClick={() => { setCreate(!create); setMessage(''); }}>{create ? 'Already have an account? Sign in' : 'New here? Create account'}</button>
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>;
}
