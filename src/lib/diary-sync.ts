import type { MoodId, SkyEntry } from "./skymood";

export type DiarySyncStatus = "local" | "syncing" | "synced" | "error";

export interface DiaryEntryInput {
  date: string;
  mood: MoodId;
  note: string;
  tags: string[];
  updatedAt: string;
}

export function toDiaryEntryInput(entry: SkyEntry): DiaryEntryInput {
  return {
    date: entry.date,
    mood: entry.mood,
    note: entry.note,
    tags: entry.tags,
    updatedAt: entry.updatedAt,
  };
}

export function accountStorageKey(userId: string): string {
  return `skymood.entries.v1.account.${userId}`;
}

/** Groups are ordered by priority: an equally-new entry in an earlier group wins. */
export function mergeDiaryEntries(...groups: SkyEntry[][]): SkyEntry[] {
  const byDate = new Map<string, SkyEntry>();

  for (const group of groups) {
    for (const entry of group) {
      const existing = byDate.get(entry.date);
      if (!existing || entry.updatedAt > existing.updatedAt) {
        byDate.set(entry.date, entry);
      }
    }
  }

  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function entriesNeedingUpload(merged: SkyEntry[], remote: SkyEntry[]): SkyEntry[] {
  const remoteByDate = new Map(remote.map((entry) => [entry.date, entry]));

  return merged.filter((entry) => {
    if (entry.isSample) return false;
    const remoteEntry = remoteByDate.get(entry.date);
    return !remoteEntry || entry.updatedAt > remoteEntry.updatedAt;
  });
}
