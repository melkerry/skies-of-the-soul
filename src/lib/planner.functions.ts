import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { plannerDate, plannerInput } from './planner';

export const fetchPlanner = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ start: plannerDate, end: plannerDate }))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const results = await Promise.all([
      db.from('planner_tasks').select('id,title,task_date,priority,completed').eq('user_id', context.userId).gte('task_date', data.start).lte('task_date', data.end).order('created_at').limit(1000),
      db.from('planner_events').select('id,title,event_date,start_time,end_time').eq('user_id', context.userId).gte('event_date', data.start).lte('event_date', data.end).order('start_time').limit(1000),
      db.from('planner_goals').select('id,title,target_date,progress').eq('user_id', context.userId).order('target_date').limit(500),
      db.from('planner_habits').select('id,title').eq('user_id', context.userId).order('created_at').limit(500),
      db.from('planner_habit_logs').select('id,habit_id,log_date').eq('user_id', context.userId).gte('log_date', data.start).lte('log_date', data.end).limit(3500),
    ]);
    if (results.some(result => result.error)) throw new Error('Your planner could not be loaded. Please try again.');
    return { tasks: results[0]?.data ?? [], events: results[1]?.data ?? [], goals: results[2]?.data ?? [], habits: results[3]?.data ?? [], logs: results[4]?.data ?? [] };
  });

export const savePlannerItem = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(plannerInput)
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const base = { user_id: context.userId, ...(data.id ? { id: data.id } : {}) };
    // Updates only target an existing owner row; never upsert a supplied ID.
    const result = data.kind === 'task'
      ? data.id ? await db.from('planner_tasks').update({ title: data.title, task_date: data.date, priority: data.priority, completed: data.completed }).eq('id', data.id).eq('user_id', context.userId).select('id').single()
        : await db.from('planner_tasks').insert({ ...base, title: data.title, task_date: data.date, priority: data.priority, completed: data.completed }).select('id').single()
      : data.kind === 'event'
      ? data.id ? await db.from('planner_events').update({ title: data.title, event_date: data.date, start_time: data.start, end_time: data.end }).eq('id', data.id).eq('user_id', context.userId).select('id').single()
        : await db.from('planner_events').insert({ ...base, title: data.title, event_date: data.date, start_time: data.start, end_time: data.end }).select('id').single()
      : data.kind === 'goal'
      ? data.id ? await db.from('planner_goals').update({ title: data.title, target_date: data.date, progress: data.progress }).eq('id', data.id).eq('user_id', context.userId).select('id').single()
        : await db.from('planner_goals').insert({ ...base, title: data.title, target_date: data.date, progress: data.progress }).select('id').single()
      : data.id ? await db.from('planner_habits').update({ title: data.title }).eq('id', data.id).eq('user_id', context.userId).select('id').single()
        : await db.from('planner_habits').insert({ ...base, title: data.title }).select('id').single();
    if (result.error) throw new Error('Your change was not saved. Please try again.');
    return { saved: true };
  });

export const deletePlannerItem = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ kind: z.enum(['task','event','goal','habit']), id: z.uuid() }))
  .handler(async ({ data, context }) => {
    const table = { task: 'planner_tasks', event: 'planner_events', goal: 'planner_goals', habit: 'planner_habits' } as const;
    const { error } = await context.supabase.from(table[data.kind]).delete().eq('id', data.id).eq('user_id', context.userId);
    if (error) throw new Error('Your item was not deleted. Please try again.');
    return { deleted: true };
  });

export const setHabitCheckIn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ habitId: z.uuid(), date: plannerDate, completed: z.boolean() }))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const { data: habit, error: habitError } = await db.from('planner_habits').select('id').eq('id',data.habitId).eq('user_id',context.userId).single();
    if (habitError || !habit) throw new Error('This habit is not available.');
    const result = data.completed
      ? await db.from('planner_habit_logs').upsert({ user_id: context.userId, habit_id: data.habitId, log_date: data.date }, { onConflict: 'habit_id,log_date' })
      : await db.from('planner_habit_logs').delete().eq('user_id', context.userId).eq('habit_id', data.habitId).eq('log_date', data.date);
    if (result.error) throw new Error('Your habit check-in was not saved. Please try again.');
    return { saved: true };
  });
