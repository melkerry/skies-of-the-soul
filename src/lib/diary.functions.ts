import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { MoodId, SkyEntry } from "./skymood";
import { SKY_TAGS } from "./skymood";

const moodSchema = z.enum(["sunny", "breezy", "rain", "star", "cloudy", "rainbow"]);
const tagSchema = z.enum(["cozy-drink", "music", "nature", "tired", "proud", "overthinking"]);
const entrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mood: moodSchema,
  note: z.string().max(280),
  tags: z.array(tagSchema).max(SKY_TAGS.length),
  updatedAt: z.iso.datetime(),
});

type MoodEntryRow = Omit<Database["public"]["Tables"]["mood_entries"]["Row"], "user_id">;

function fromRow(row: MoodEntryRow): SkyEntry {
  return {
    id: row.id,
    date: row.entry_date,
    mood: row.mood as MoodId,
    note: row.note,
    tags: row.tags,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isSample: false,
  };
}

export const fetchDiaryEntries = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SkyEntry[]> => {
    const { data, error } = await context.supabase
      .from("mood_entries")
      .select("id, entry_date, mood, note, tags, created_at, updated_at")
      .eq("user_id", context.userId)
      .order("entry_date", { ascending: true })
      .limit(5000);

    if (error) {
      console.error("Could not read diary entries", error);
      throw new Error("Your synced diary could not be loaded.");
    }

    return data.map(fromRow);
  });

export const saveDiaryEntries = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ entries: z.array(entrySchema).min(1).max(1000) }))
  .handler(async ({ data, context }): Promise<SkyEntry[]> => {
    const rows = data.entries.map((entry) => ({
      user_id: context.userId,
      entry_date: entry.date,
      mood: entry.mood,
      note: entry.note,
      tags: entry.tags,
      updated_at: entry.updatedAt,
    }));

    const { data: saved, error } = await context.supabase
      .from("mood_entries")
      .upsert(rows, { onConflict: "user_id,entry_date" })
      .select("id, entry_date, mood, note, tags, created_at, updated_at");

    if (error) {
      console.error("Could not save diary entries", error);
      throw new Error("Your diary could not be synced.");
    }

    return saved.map(fromRow);
  });

export const deleteDiaryEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
  .handler(async ({ data, context }): Promise<{ deleted: true }> => {
    const { error } = await context.supabase
      .from("mood_entries")
      .delete()
      .eq("user_id", context.userId)
      .eq("entry_date", data.date);

    if (error) {
      console.error("Could not delete diary entry", error);
      throw new Error("Your diary change could not be synced.");
    }

    return { deleted: true };
  });
