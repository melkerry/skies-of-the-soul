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
