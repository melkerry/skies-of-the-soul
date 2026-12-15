ALTER TABLE public.mood_entries ADD COLUMN deleted_at timestamptz;
CREATE FUNCTION public.keep_newest_mood_entry() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$ BEGIN IF NEW.updated_at <= OLD.updated_at THEN RETURN OLD; END IF; RETURN NEW; END; $$;
CREATE TRIGGER keep_newest_mood_entry BEFORE UPDATE ON public.mood_entries FOR EACH ROW EXECUTE FUNCTION public.keep_newest_mood_entry();
REVOKE ALL ON FUNCTION public.keep_newest_mood_entry() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.keep_newest_mood_entry() TO authenticated, service_role;