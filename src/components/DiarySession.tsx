import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { usePlannerSession } from './PlannerSession';
import { fetchDiaryEntries, saveDiaryEntries } from '@/lib/diary.functions';
import { accountStorageKey, entriesNeedingUpload, mergeDiaryEntries, toDiaryEntryInput, type DiarySyncStatus } from '@/lib/diary-sync';
import { SKYMOOD_STORAGE_KEY, createSampleEntries, parseSkyEntries, type SkyEntry } from '@/lib/skymood';

type DiaryState = { owner: string | null; entries: SkyEntry[]; ready: boolean; status: DiarySyncStatus };
const DiaryContext = createContext<{ entries: SkyEntry[]; ready: boolean; status: DiarySyncStatus; update: (change: (entries: SkyEntry[]) => SkyEntry[]) => void; retry: () => void }>({ entries: [], ready: false, status: 'local', update: () => {}, retry: () => {} });

export function DiarySession({ children }: { children: ReactNode }) {
  const { user, ready: accountReady } = usePlannerSession();
  const owner = user?.id ?? null;
  const [state, setState] = useState<DiaryState>({ owner: null, entries: [], ready: false, status: 'local' });
  const current = useRef(state);
  const syncNow = useRef<() => void>(() => {});
  const fetch = useServerFn(fetchDiaryEntries);
  const save = useServerFn(saveDiaryEntries);
  const keyFor = (id: string | null) => id ? accountStorageKey(id) : SKYMOOD_STORAGE_KEY;
  function commit(next: DiaryState) {
    current.current = next;
    setState(next);
    try { window.localStorage.setItem(keyFor(next.owner), JSON.stringify(next.entries)); }
    catch { toast.error('Device storage is full. Export your journal to keep it safe.'); }
  }
  useEffect(() => {
    if (!accountReady) return;
    let active = true;
    let running = false;
    let again = false;
    let imported: SkyEntry[] = [];
    try {
      imported = owner ? (parseSkyEntries(window.localStorage.getItem(SKYMOOD_STORAGE_KEY)) ?? []).filter(entry => !entry.isSample) : [];
      const cached = parseSkyEntries(window.localStorage.getItem(keyFor(owner)));
      commit({ owner, entries: owner ? mergeDiaryEntries(cached ?? [], imported) : cached ?? createSampleEntries(), ready: true, status: owner ? 'syncing' : 'local' });
    } catch { commit({ owner, entries: [], ready: true, status: owner ? 'error' : 'local' }); }
    async function sync() {
      if (!active || !owner) return;
      if (running) { again = true; return; }
      running = true;
      try {
        do {
          again = false;
          if (!active) return;
          commit({ ...current.current, status: 'syncing' });
          const remote = await fetch();
          if (!active) return;
          const merged = mergeDiaryEntries(remote, current.current.entries);
          const pending = entriesNeedingUpload(merged, remote);
          let accepted: SkyEntry[] = [];
          for (let index = 0; index < pending.length; index += 100) {
            if (!active) return;
            accepted.push(...await save({ data: { entries: pending.slice(index, index + 100).map(toDiaryEntryInput) } }));
          }
          if (!active) return;
          const result = mergeDiaryEntries(accepted, remote, current.current.entries);
          commit({ owner, entries: result, ready: true, status: again ? 'syncing' : 'synced' });
          // Transfer only confirmed imports; never copy one account's cache into another.
          if (imported.length) {
            const local = parseSkyEntries(window.localStorage.getItem(SKYMOOD_STORAGE_KEY)) ?? [];
            const moved = new Map(imported.map(entry => [entry.date, entry.updatedAt]));
            window.localStorage.setItem(SKYMOOD_STORAGE_KEY, JSON.stringify(local.filter(entry => moved.get(entry.date) !== entry.updatedAt)));
            imported = [];
          }
        } while (again && active);
      } catch {
        if (active) commit({ ...current.current, status: 'error' });
      } finally { running = false; }
    }
    syncNow.current = () => { void sync(); };
    void sync();
    const onFocus = () => { void sync(); };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== keyFor(owner)) return;
      const other = parseSkyEntries(event.newValue);
      if (other) { commit({ ...current.current, entries: mergeDiaryEntries(other, current.current.entries) }); void sync(); }
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    window.addEventListener('storage', onStorage);
    const timer = owner ? window.setInterval(onFocus, 30000) : undefined;
    return () => {
      active = false;
      syncNow.current = () => {};
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
      window.removeEventListener('storage', onStorage);
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, [owner, accountReady, fetch, save]);
  const ready = accountReady && state.ready && state.owner === owner;
  const update = (change: (entries: SkyEntry[]) => SkyEntry[]) => {
    if (!ready) return;
    commit({ ...current.current, entries: change(current.current.entries), status: owner ? 'syncing' : 'local' });
    syncNow.current();
  };
  return <DiaryContext.Provider value={{ entries: ready ? state.entries.filter(entry => !entry.deletedAt) : [], ready, status: ready ? state.status : 'syncing', update, retry: () => syncNow.current() }}>{children}</DiaryContext.Provider>;
}
export function useDiarySession() { return useContext(DiaryContext); }
