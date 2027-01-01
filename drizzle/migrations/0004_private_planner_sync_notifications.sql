CREATE FUNCTION public.notify_planner_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner_id uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    FOR owner_id IN SELECT DISTINCT user_id FROM new_rows LOOP
      PERFORM realtime.send('{}'::jsonb, 'changed', 'planner:' || owner_id::text, true);
    END LOOP;
  ELSIF TG_OP = 'DELETE' THEN
    FOR owner_id IN SELECT DISTINCT user_id FROM old_rows LOOP
      PERFORM realtime.send('{}'::jsonb, 'changed', 'planner:' || owner_id::text, true);
    END LOOP;
  ELSE
    FOR owner_id IN
      WITH changed AS (SELECT n.user_id AS new_owner, o.user_id AS old_owner FROM new_rows n FULL JOIN old_rows o USING (id) WHERE n IS DISTINCT FROM o)
      SELECT new_owner FROM changed WHERE new_owner IS NOT NULL UNION SELECT old_owner FROM changed WHERE old_owner IS NOT NULL
    LOOP
      PERFORM realtime.send('{}'::jsonb, 'changed', 'planner:' || owner_id::text, true);
    END LOOP;
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.notify_planner_change() FROM PUBLIC, anon, authenticated;
DO $$ DECLARE table_name text; BEGIN
  FOREACH table_name IN ARRAY ARRAY['planner_tasks','planner_events','planner_goals','planner_habits','planner_habit_logs'] LOOP
    EXECUTE format('CREATE TRIGGER planner_sync_insert AFTER INSERT ON public.%I REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.notify_planner_change()', table_name);
    EXECUTE format('CREATE TRIGGER planner_sync_update AFTER UPDATE ON public.%I REFERENCING NEW TABLE AS new_rows OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.notify_planner_change()', table_name);
    EXECUTE format('CREATE TRIGGER planner_sync_delete AFTER DELETE ON public.%I REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.notify_planner_change()', table_name);
  END LOOP;
END $$;
CREATE POLICY "Read own planner sync notifications" ON realtime.messages FOR SELECT TO authenticated USING (realtime.topic() = 'planner:' || (SELECT auth.uid())::text);