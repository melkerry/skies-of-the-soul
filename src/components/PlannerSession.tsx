import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
type PlannerSyncStatus = 'local' | 'connecting' | 'live' | 'retrying' | 'offline';
const SessionContext = createContext<{ user: User | null; ready: boolean; syncStatus: PlannerSyncStatus }>({ user: null, ready: false, syncStatus: 'local' });
export function PlannerSession({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<{ user: User | null; ready: boolean }>({ user: null, ready: false });
  const cache = useQueryClient();
  const [syncStatus, setSyncStatus] = useState<PlannerSyncStatus>('local');
  useEffect(() => {
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (!active) return;
      setSession({ user: next?.user ?? null, ready: true });
      if (event === 'SIGNED_OUT') {
        void cache.cancelQueries({ queryKey: ['planner'] });
        cache.removeQueries({ queryKey: ['planner'] });
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        void cache.invalidateQueries({ queryKey: ['planner'] });
      }
    });
    void supabase.auth.getSession().then(({ data: next }) => {
      if (active) setSession({ user: next.session?.user ?? null, ready: true });
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [cache]);
  const userId = session.user?.id;
  useEffect(() => {
    if (!userId) { setSyncStatus('local'); return; }
    let active = true;
    let subscribed = false;
    let connectedBefore = false;
    let pending: ReturnType<typeof setTimeout> | undefined;
    const key = ['planner', userId];
    const refresh = () => {
      if (!active || !navigator.onLine) return;
      if (pending) clearTimeout(pending);
      pending = setTimeout(() => {
        pending = undefined;
        if (active) void cache.invalidateQueries({ queryKey: key });
      }, 100);
    };
    setSyncStatus(navigator.onLine ? 'connecting' : 'offline');
    const channel = supabase.channel(`planner:${userId}`, { config: { private: true } })
      .on('broadcast', { event: 'changed' }, refresh)
      .subscribe(status => {
        if (!active) return;
        subscribed = status === 'SUBSCRIBED';
        if (subscribed) {
          setSyncStatus('live');
          const stale = cache.getQueryCache().findAll({ queryKey: key }).some(query =>
            query.state.fetchStatus !== 'fetching' && Date.now() - query.state.dataUpdatedAt > 10_000);
          if (connectedBefore || stale) refresh();
          connectedBefore = true;
        } else {
          setSyncStatus(navigator.onLine ? 'retrying' : 'offline');
        }
      });
    const onOnline = () => { setSyncStatus(subscribed ? 'live' : 'connecting'); refresh(); };
    const onOffline = () => setSyncStatus('offline');
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    window.addEventListener('focus', refresh);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisible);
    // Recover changes even when a device cannot keep a live connection open.
    const fallback = setInterval(() => {
      if (!subscribed && document.visibilityState === 'visible') refresh();
    }, 30_000);
    return () => {
      active = false;
      if (pending) clearTimeout(pending);
      clearInterval(fallback);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisible);
      void supabase.removeChannel(channel);
    };
  }, [cache, userId]);
  return <SessionContext.Provider value={{ ...session, syncStatus }}>{children}</SessionContext.Provider>;
}
export function usePlannerSession() { return useContext(SessionContext); }
