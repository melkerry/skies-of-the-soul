import { z } from 'zod';
import { fromDateKey, toDateKey } from './skymood';

export const plannerDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => toDateKey(fromDateKey(value)) === value, 'Choose a valid date.');
const title = z.string().trim().min(1, 'Add a title.').max(160);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const taskInput = z.object({ kind: z.literal('task'), id: z.uuid().optional(), title, date: plannerDate, priority: z.enum(['normal', 'important']), completed: z.boolean() });
export const eventInput = z.object({ kind: z.literal('event'), id: z.uuid().optional(), title, date: plannerDate, start: time, end: time }).refine(value => value.end > value.start, { message: 'End time must be after start time.', path: ['end'] });
export const goalInput = z.object({ kind: z.literal('goal'), id: z.uuid().optional(), title, date: plannerDate, progress: z.number().int().min(0).max(100) });
export const habitInput = z.object({ kind: z.literal('habit'), id: z.uuid().optional(), title });
export const plannerInput = z.union([taskInput, eventInput, goalInput, habitInput]);
export type PlannerInput = z.infer<typeof plannerInput>;
export type PlannerKind = PlannerInput['kind'];
export function weekDates(date: string): string[] {
  const start = fromDateKey(date);
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, offset) => {
    const day = new Date(start);
    day.setDate(day.getDate() + offset);
    return toDateKey(day);
  });
}
export function shiftDate(date: string, offset: number): string {
  const day = fromDateKey(date);
  day.setDate(day.getDate() + offset);
  return toDateKey(day);
}
export function habitWeekCount(logs: { habit_id: string; log_date: string }[], habitId: string, week: string[]): number {
  return new Set(logs.filter(log => log.habit_id === habitId && week.includes(log.log_date)).map(log => log.log_date)).size;
}

export type CalendarPlan = { id: string; kind: PlannerKind; title: string; detail: string; completed: boolean };
type CalendarPlannerData = {
  tasks: { id: string; title: string; task_date: string; completed: boolean }[];
  events: { id: string; title: string; event_date: string; start_time: string; end_time: string }[];
  goals: { id: string; title: string; target_date: string; progress: number }[];
  habits: { id: string; title: string }[];
  logs: { habit_id: string; log_date: string }[];
};
export function calendarPlansForDate(data: CalendarPlannerData | undefined, date: string): CalendarPlan[] {
  if (!data) return [];
  return [
    ...data.events.filter(item => item.event_date === date).map(item => ({ id:item.id, kind:'event' as const, title:item.title, detail:`${item.start_time.slice(0,5)}–${item.end_time.slice(0,5)}`, completed:false })),
    ...data.tasks.filter(item => item.task_date === date).map(item => ({ id:item.id, kind:'task' as const, title:item.title, detail:item.completed ? 'Task · Done' : 'Task', completed:item.completed })),
    ...data.goals.filter(item => item.target_date === date).map(item => ({ id:item.id, kind:'goal' as const, title:item.title, detail:`Goal · ${item.progress}%`, completed:item.progress === 100 })),
    ...data.habits.filter(item => data.logs.some(log => log.habit_id === item.id && log.log_date === date)).map(item => ({ id:item.id, kind:'habit' as const, title:item.title, detail:'Habit · Checked in', completed:true })),
  ];
}
