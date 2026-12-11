CREATE TABLE public.mood_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  entry_date DATE NOT NULL,
  mood TEXT NOT NULL CHECK (mood IN ('sunny', 'breezy', 'rain', 'star', 'cloudy', 'rainbow')),
  note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 280),
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, entry_date)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mood_entries TO authenticated;
GRANT ALL ON public.mood_entries TO service_role;

ALTER TABLE public.mood_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can read their mood entries"
ON public.mood_entries FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "Owners can add their mood entries"
ON public.mood_entries FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Owners can update their mood entries"
ON public.mood_entries FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Owners can delete their mood entries"
ON public.mood_entries FOR DELETE TO authenticated
USING ((select auth.uid()) = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE public.mood_entries;