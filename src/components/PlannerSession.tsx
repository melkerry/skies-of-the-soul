import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
const SessionContext = createContext<{ user: User | null; ready: boolean }>({ user: null, ready: false });
export function PlannerSession({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<{ user: User | null; ready: boolean }>({ user: null, ready: false });
  const cache = useQueryClient();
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
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
export function usePlannerSession() { return useContext(SessionContext); }
