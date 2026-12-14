import { describe, expect, it } from 'vitest';
import { calendarPlansForDate, eventInput, goalInput, habitWeekCount, plannerDate, taskInput, weekDates } from '@/lib/planner';
describe('digital planner rules', () => {
  it('automatically places dated planner details on the matching calendar day', () => {
    const data = {
      tasks:[{ id:'t',title:'Walk',task_date:'2026-12-14',completed:true },{ id:'other',title:'Tomorrow',task_date:'2026-12-15',completed:false }],
      events:[{ id:'e',title:'Meet',event_date:'2026-12-14',start_time:'09:00:00',end_time:'10:00:00' }],
      goals:[{ id:'g',title:'Read',target_date:'2026-12-14',progress:60 }],
      habits:[{ id:'h',title:'Water' },{ id:'unchecked',title:'Stretch' }],
      logs:[{ habit_id:'h',log_date:'2026-12-14' },{ habit_id:'h',log_date:'2026-12-14' }],
    };
    expect(calendarPlansForDate(data,'2026-12-14')).toEqual([
      { id:'e',kind:'event',title:'Meet',detail:'09:00–10:00',completed:false },
      { id:'t',kind:'task',title:'Walk',detail:'Task · Done',completed:true },
      { id:'g',kind:'goal',title:'Read',detail:'Goal · 60%',completed:false },
      { id:'h',kind:'habit',title:'Water',detail:'Habit · Checked in',completed:true },
    ]);
    expect(calendarPlansForDate(data,'2026-12-15').map(plan => plan.title)).toEqual(['Tomorrow']);
    expect(calendarPlansForDate(undefined,'2026-12-14')).toEqual([]);
  });
  it('groups a weekly schedule from Monday through Sunday across a year boundary', () => {
    expect(weekDates('2027-01-03')).toEqual(['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
  });
  it('rejects invalid dates rather than silently moving a task', () => {
    expect(plannerDate.safeParse('2026-02-30').success).toBe(false);
    expect(plannerDate.safeParse('2028-02-29').success).toBe(true);
  });
  it('supports completion and important priority on daily tasks', () => {
    expect(taskInput.parse({ kind:'task', title:' Walk ', date:'2026-12-13', priority:'important', completed:true })).toMatchObject({ title:'Walk', priority:'important', completed:true });
    expect(taskInput.safeParse({ kind:'task', title:' ', date:'2026-12-13', priority:'normal', completed:false }).success).toBe(false);
  });
  it('requires a schedule event to end after it starts', () => {
    const event = { kind:'event', title:'Focus', date:'2026-12-13', start:'10:00', end:'11:00' };
    expect(eventInput.safeParse(event).success).toBe(true);
    expect(eventInput.safeParse({ ...event, end:'10:00' }).success).toBe(false);
    expect(eventInput.safeParse({ ...event, end:'09:00' }).success).toBe(false);
  });
  it('keeps goal progress between zero and one hundred', () => {
    const goal = { kind:'goal', title:'Read', date:'2026-12-31', progress:100 };
    expect(goalInput.safeParse(goal).success).toBe(true);
    expect(goalInput.safeParse({ ...goal, progress:101 }).success).toBe(false);
    expect(goalInput.safeParse({ ...goal, progress:-1 }).success).toBe(false);
  });
  it('counts a habit once per day and excludes other habits and weeks', () => {
    const week = weekDates('2026-12-13');
    expect(habitWeekCount([{ habit_id:'a',log_date:'2026-12-13' },{ habit_id:'a',log_date:'2026-12-13' },{ habit_id:'a',log_date:'2026-12-12' },{ habit_id:'b',log_date:'2026-12-11' },{ habit_id:'a',log_date:'2026-12-06' }], 'a', week)).toBe(2);
  });
});
