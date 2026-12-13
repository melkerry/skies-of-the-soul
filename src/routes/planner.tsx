import * as Dialog from '@radix-ui/react-dialog';
import { createFileRoute, Link, useHydrated } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Cloud, Flag, Leaf, ListTodo, LogOut, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { WeatherIcon } from '@/components/WeatherIcon';
import { WeatherScene } from '@/components/WeatherScene';
import { PlannerAccount } from '@/components/PlannerAccount';
import { usePlannerSession } from '@/components/PlannerSession';
import { supabase } from '@/integrations/supabase/client';
import { fromDateKey, toDateKey } from '@/lib/skymood';
import { habitWeekCount, plannerDate, plannerInput, shiftDate, weekDates, type PlannerInput, type PlannerKind } from '@/lib/planner';
import { deletePlannerItem, fetchPlanner, savePlannerItem, setHabitCheckIn } from '@/lib/planner.functions';

export const Route = createFileRoute('/planner')({
  validateSearch: z.object({ date: z.string().optional() }),
  head: () => ({ meta: [
    { title: 'SkyMood — Your gentle digital planner' },
    { name: 'description', content: 'Make room for what matters with daily tasks, a weekly schedule, goals and daily habits in your private SkyMood planner.' },
    { property: 'og:title', content: 'SkyMood — Your gentle digital planner' },
    { property: 'og:description', content: 'A softer way to plan your days, grow your goals, and care for your habits.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: PlannerPage,
});
const labels = { task: 'task', event: 'event', goal: 'goal', habit: 'habit' };
const fullDay = new Intl.DateTimeFormat('en-US', { weekday:'long', month:'short', day:'numeric' });
const shortDay = new Intl.DateTimeFormat('en-US', { weekday:'short' });

function PlannerPage() {
  const hydrated = useHydrated();
  const { user, ready } = usePlannerSession();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const today = hydrated ? toDateKey(new Date()) : '2000-01-01';
  const selectedDate = search.date && plannerDate.safeParse(search.date).success ? search.date : today;
  const week = weekDates(selectedDate);
  const start = week[0] ?? selectedDate;
  const end = week[6] ?? selectedDate;
  const cache = useQueryClient();
  const fetch = useServerFn(fetchPlanner);
  const save = useServerFn(savePlannerItem);
  const remove = useServerFn(deletePlannerItem);
  const checkIn = useServerFn(setHabitCheckIn);
  const [accountOpen, setAccountOpen] = useState(false);
  const [draft, setDraft] = useState<PlannerInput | null>(null);
  const [confirm, setConfirm] = useState<{ kind: PlannerKind; id: string; title: string } | null>(null);
  const [formError, setFormError] = useState('');
  const [progress, setProgress] = useState(0);
  const query = useQuery({ queryKey:['planner', user?.id, start, end], queryFn: () => fetch({ data:{ start, end } }), enabled:ready && !!user && hydrated, retry:1 });
  const refresh = () => cache.invalidateQueries({ queryKey:['planner', user?.id] });
  const fail = (error: Error) => toast.error(error.message);
  const saving = useMutation({ mutationFn:save, onSuccess: async () => { setDraft(null); await refresh(); toast.success('A little plan, safely saved.'); }, onError:fail });
  const deleting = useMutation({ mutationFn:remove, onSuccess: async () => { setConfirm(null); await refresh(); toast.success('Item deleted.'); }, onError:fail });
  const checking = useMutation({ mutationFn:checkIn, onSuccess:refresh, onError:fail });
  const busy = saving.isPending || deleting.isPending || checking.isPending;
  const data = user ? query.data : undefined;
  const tasks = data?.tasks.filter(task => task.task_date === selectedDate) ?? [];
  const completed = tasks.filter(task => task.completed).length;
  const daysDone = (data?.logs ?? []).filter(log => log.log_date === selectedDate).length;
  const changeDate = (date: string) => void navigate({ search: { date }, replace:true });
  function openDraft(value: PlannerInput) {
    if (!user) { setAccountOpen(true); return; }
    setFormError(''); setProgress(value.kind === 'goal' ? value.progress : 0); setDraft(value);
  }
  function add(kind: PlannerKind) {
    const common = { title:'', date:selectedDate };
    openDraft(kind === 'task' ? { ...common, kind, priority:'normal', completed:false }
      : kind === 'event' ? { ...common, kind, start:'09:00', end:'10:00' }
      : kind === 'goal' ? { ...common, kind, progress:0 } : { kind, title:'' });
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const fields = new FormData(event.currentTarget);
    const value = { ...draft, title:fields.get('title'), ...(draft.kind !== 'habit' ? { date:fields.get('date') } : {}),
      ...(draft.kind === 'task' ? { priority:fields.get('priority') } : {}),
      ...(draft.kind === 'event' ? { start:fields.get('start'), end:fields.get('end') } : {}),
      ...(draft.kind === 'goal' ? { progress } : {}) };
    const parsed = plannerInput.safeParse(value);
    if (!parsed.success) { setFormError(parsed.error.issues[0]?.message ?? 'Please check your plan.'); return; }
    saving.mutate({ data:parsed.data });
  }
  async function signOut() {
    if (busy) return;
    await cache.cancelQueries({ queryKey:['planner'] });
    cache.removeQueries({ queryKey:['planner'] });
    const { error } = await supabase.auth.signOut();
    if (error) { toast.error('Could not sign out. Please try again.'); return; }
    setDraft(null); setConfirm(null);
  }
  return <div className="skymood-app sky-breezy planner-app">
    <WeatherScene mood="breezy" />
    <header className="site-header planner-header">
      <Link to="/" className="brand" aria-label="SkyMood diary"><span className="brand-mark"><WeatherIcon mood="breezy"/></span><span><span className="brand-name">SkyMood</span><span className="brand-tagline">a little space for your days</span></span></Link>
      <nav className="planner-nav" aria-label="SkyMood pages"><Link to="/" className="soft-button">Mood diary</Link><Link to="/planner" className="soft-button is-active">Digital planner</Link></nav>
    </header>
    <main className="main-content planner-main">
      <section className="intro"><div><p className="eyebrow"><Sparkles size={14}/> Small steps, softer days</p><h1>A little plan for<br/>a brighter day.</h1><p className="intro-copy">Make room for what matters. Leave a little room to breathe.</p></div><span className="planner-art"><WeatherIcon mood="breezy" /></span></section>
      <div className="planner-account-strip">
        <span><Cloud size={18}/>{!ready ? 'Checking your account…' : user ? query.isError ? 'Could not load your planner' : query.isFetching || busy ? 'Updating your planner…' : 'Your private cloud planner' : 'Keep your plans with you, wherever you go.'}</span>
        {user ? <div className="planner-account-actions"><span className="planner-email">{user.email}</span><button className="text-button" disabled={busy} onClick={() => void query.refetch()}>Refresh</button><button className="soft-button" disabled={busy} onClick={() => void signOut()}><LogOut size={14}/> Sign out</button></div> : <button className="soft-button" disabled={!ready} onClick={() => setAccountOpen(true)}>Sign in / Create account</button>}
      </div>
      {query.isError && user && <p className="planner-error" role="alert">Your planner could not be loaded. Refresh to try again; no changes have been lost.</p>}
      <section className="planner-toolbar" aria-label="Planner dates"><div className="planner-date-controls"><button className="icon-button" aria-label="Previous day" onClick={() => changeDate(shiftDate(selectedDate,-1))}><ChevronLeft size={18}/></button><label className="planner-date-label"><CalendarDays size={18}/><input type="date" aria-label="Planner date" value={hydrated ? selectedDate : ''} onChange={event => { if(plannerDate.safeParse(event.target.value).success) changeDate(event.target.value); }}/></label><button className="icon-button" aria-label="Next day" onClick={() => changeDate(shiftDate(selectedDate,1))}><ChevronRight size={18}/></button><button className="soft-button" onClick={() => changeDate(today)}>Today</button></div><span>{completed} of {tasks.length} tasks done · {daysDone} habits checked</span></section>
      {user && query.isPending ? <p role="status" className="planner-loading">Gathering your plans…</p> : <>
      <div className="planner-grid">
        <section className="planner-card" aria-labelledby="tasks-heading"><div className="planner-card-heading"><div><p className="eyebrow"><ListTodo size={14}/> One thing at a time</p><h2 id="tasks-heading">Daily tasks</h2><p>{hydrated ? fullDay.format(fromDateKey(selectedDate)) : 'Your day, at your pace'}</p></div><button className="soft-button" onClick={() => add('task')} disabled={busy}><Plus size={15}/> Add task</button></div>
          {tasks.length === 0 ? <div className="planner-empty"><ListTodo size={28}/><h3>A little breathing room</h3><p>{user ? 'Add your first task for this day. Small counts, too.' : 'Sign in to start your daily to-do list.'}</p></div> : <ul className="planner-items">{tasks.map(task => <li key={task.id} className={task.completed ? 'is-done' : ''}><button className="planner-check" role="checkbox" aria-checked={task.completed} aria-label={`Complete ${task.title}`} disabled={busy} onClick={() => saving.mutate({ data:{ kind:'task',id:task.id,title:task.title,date:task.task_date,priority:task.priority === 'important' ? 'important' : 'normal',completed:!task.completed } })}>{task.completed && <Check size={16}/>}</button><div className="planner-item-copy"><strong>{task.title}</strong>{task.priority === 'important' && <small className="planner-important">Important</small>}</div><button className="icon-button" aria-label={`Edit ${task.title}`} disabled={busy} onClick={() => openDraft({ kind:'task',id:task.id,title:task.title,date:task.task_date,priority:task.priority === 'important' ? 'important' : 'normal',completed:task.completed })}><Pencil size={14}/></button><button className="icon-button" aria-label={`Delete ${task.title}`} disabled={busy} onClick={() => setConfirm({kind:'task',id:task.id,title:task.title})}><Trash2 size={14}/></button></li>)}</ul>}
          <p className="planner-card-note">Progress, not perfection. You’re doing enough.</p>
        </section>
        <section className="planner-card" aria-labelledby="goals-heading"><div className="planner-card-heading"><div><p className="eyebrow"><Flag size={14}/> Something to grow toward</p><h2 id="goals-heading">Goals</h2><p>Big dreams, little steps.</p></div><button className="soft-button" onClick={() => add('goal')} disabled={busy}><Plus size={15}/> Add goal</button></div>
          {!data?.goals.length ? <div className="planner-empty"><Flag size={28}/><h3>Plant a little intention</h3><p>Choose a goal and watch your progress grow.</p></div> : <ul className="planner-items planner-goals">{data.goals.map(goal => <li key={goal.id}><div className="planner-item-copy"><strong>{goal.title}</strong><small>Target {fullDay.format(fromDateKey(goal.target_date))} · {goal.progress === 100 ? 'Complete!' : `${goal.progress}%`}</small><progress max={100} value={goal.progress} aria-label={`${goal.title} progress`}/></div><button className="icon-button" aria-label={`Edit ${goal.title}`} disabled={busy} onClick={() => openDraft({kind:'goal',id:goal.id,title:goal.title,date:goal.target_date,progress:goal.progress})}><Pencil size={14}/></button><button className="icon-button" aria-label={`Delete ${goal.title}`} disabled={busy} onClick={() => setConfirm({kind:'goal',id:goal.id,title:goal.title})}><Trash2 size={14}/></button></li>)}</ul>}
        </section>
      </div>
      <section className="planner-card planner-week" aria-labelledby="week-heading"><div className="planner-card-heading"><div><p className="eyebrow"><CalendarDays size={14}/> Make space for your week</p><h2 id="week-heading">Weekly schedule</h2><p>{hydrated ? `${fullDay.format(fromDateKey(start))} — ${fullDay.format(fromDateKey(end))}` : 'Monday through Sunday'}</p></div><div className="planner-week-actions"><button className="icon-button" aria-label="Previous week" onClick={() => changeDate(shiftDate(selectedDate,-7))}><ChevronLeft size={17}/></button><button className="icon-button" aria-label="Next week" onClick={() => changeDate(shiftDate(selectedDate,7))}><ChevronRight size={17}/></button><button className="soft-button" onClick={() => add('event')} disabled={busy}><Plus size={15}/> Add event</button></div></div>
        <div className="planner-week-grid">{week.map(date => <section className={`planner-day ${date === selectedDate ? 'is-selected' : ''}`} key={date} aria-label={fullDay.format(fromDateKey(date))}><button className="planner-day-title" aria-pressed={date === selectedDate} onClick={() => changeDate(date)}><span>{shortDay.format(fromDateKey(date))}</span><strong>{fromDateKey(date).getDate()}</strong>{date === today && <small>Today</small>}</button><div className="planner-day-events">{(data?.events ?? []).filter(event => event.event_date === date).map(event => <div className="planner-event" key={event.id}><button disabled={busy} aria-label={`Edit ${event.title}`} onClick={() => openDraft({kind:'event',id:event.id,title:event.title,date:event.event_date,start:event.start_time.slice(0,5),end:event.end_time.slice(0,5)})}><small>{event.start_time.slice(0,5)}–{event.end_time.slice(0,5)}</small><strong>{event.title}</strong></button><button className="icon-button" disabled={busy} aria-label={`Delete ${event.title}`} onClick={() => setConfirm({kind:'event',id:event.id,title:event.title})}><Trash2 size={12}/></button></div>)}{!(data?.events ?? []).some(event => event.event_date === date) && <span className="planner-free">Room to breathe</span>}</div></section>)}</div>
      </section>
      <section className="planner-card" aria-labelledby="habits-heading"><div className="planner-card-heading"><div><p className="eyebrow"><Leaf size={14}/> Little rituals, lasting roots</p><h2 id="habits-heading">Daily habits</h2><p>One gentle check-in each day. {hydrated ? `Showing ${fullDay.format(fromDateKey(selectedDate))}.` : ''}</p></div><button className="soft-button" onClick={() => add('habit')} disabled={busy}><Plus size={15}/> Add habit</button></div>
        {!data?.habits.length ? <div className="planner-empty planner-habits-empty"><Leaf size={28}/><h3>Care for your everyday</h3><p>A glass of water, a page of a book, a moment outside. Start small.</p></div> : <ul className="planner-items">{data.habits.map(habit => { const checked = data.logs.some(log => log.habit_id === habit.id && log.log_date === selectedDate); return <li key={habit.id}><button className="planner-check" role="checkbox" aria-checked={checked} aria-label={`Check in ${habit.title}`} disabled={busy || selectedDate > today} onClick={() => checking.mutate({data:{habitId:habit.id,date:selectedDate,completed:!checked}})}>{checked && <Check size={16}/>}</button><div className="planner-item-copy"><strong>{habit.title}</strong><small>{habitWeekCount(data.logs,habit.id,week)} of 7 days this week</small></div><div className="planner-habit-dots" aria-hidden="true">{week.map(date => <span key={date} className={data.logs.some(log => log.habit_id === habit.id && log.log_date === date) ? 'is-checked' : ''}>{shortDay.format(fromDateKey(date)).slice(0,1)}</span>)}</div><button className="icon-button" disabled={busy} aria-label={`Edit ${habit.title}`} onClick={() => openDraft({kind:'habit',id:habit.id,title:habit.title})}><Pencil size={14}/></button><button className="icon-button" disabled={busy} aria-label={`Delete ${habit.title}`} onClick={() => setConfirm({kind:'habit',id:habit.id,title:habit.title})}><Trash2 size={14}/></button></li>; })}</ul>}
        {selectedDate > today && <p className="planner-card-note">Future habit check-ins unlock when that day arrives.</p>}
      </section>
      </>}
      <footer className="planner-footer">Your pace is the right pace. <Sparkles size={14}/></footer>
    </main>
    <PlannerAccount open={accountOpen} onOpenChange={setAccountOpen}/>
    <Dialog.Root open={!!draft && !!user} onOpenChange={open => { if(!open && !saving.isPending) setDraft(null); }}><Dialog.Portal><Dialog.Overlay className="memory-overlay"/><Dialog.Content className="memory-dialog planner-dialog"><Dialog.Close className="dialog-close" aria-label="Close planner item" disabled={saving.isPending}><X size={18}/></Dialog.Close><p className="eyebrow">A little space for what matters</p><Dialog.Title>{draft?.id ? 'Edit' : 'Add'} {draft ? labels[draft.kind] : 'item'}</Dialog.Title><Dialog.Description>{draft?.kind === 'habit' ? 'Make it a small daily ritual you can check in on.' : 'Make a plan that feels good for you.'}</Dialog.Description>
      {draft && <form className="planner-form" onSubmit={submit}><label htmlFor="plan-title">Title</label><input id="plan-title" name="title" defaultValue={draft.title} maxLength={160} required autoFocus placeholder={draft.kind === 'habit' ? 'e.g. Take a little walk' : 'What would you like to do?'}/>{draft.kind !== 'habit' && <><label htmlFor="plan-date">{draft.kind === 'goal' ? 'Target date' : 'Date'}</label><input id="plan-date" name="date" type="date" defaultValue={draft.date} required/></>}{draft.kind === 'task' && <><label htmlFor="plan-priority">Priority</label><select name="priority" id="plan-priority" defaultValue={draft.priority}><option value="normal">Normal</option><option value="important">Important</option></select></>}{draft.kind === 'event' && <div className="planner-time-fields"><label>Start time<input name="start" type="time" defaultValue={draft.start} required/></label><label>End time<input name="end" type="time" defaultValue={draft.end} required/></label></div>}{draft.kind === 'goal' && <><label htmlFor="plan-progress">Progress — {progress}%</label><input id="plan-progress" type="range" min={0} max={100} step={5} value={progress} onChange={event => setProgress(Number(event.target.value))}/></>}{formError && <p role="alert" className="planner-error">{formError}</p>}<button className="save-button" disabled={saving.isPending}>{saving.isPending ? 'Saving…' : 'Save plan'}</button></form>}
    </Dialog.Content></Dialog.Portal></Dialog.Root>
    <Dialog.Root open={!!confirm && !!user} onOpenChange={open => { if(!open && !deleting.isPending) setConfirm(null); }}><Dialog.Portal><Dialog.Overlay className="memory-overlay"/><Dialog.Content className="memory-dialog planner-dialog"><Dialog.Title>Let this plan go?</Dialog.Title><Dialog.Description>Delete “{confirm?.title}”?{confirm?.kind === 'habit' ? ' Its check-in history will be deleted too.' : ''} This cannot be undone.</Dialog.Description><div className="planner-confirm"><button className="soft-button" disabled={deleting.isPending} onClick={() => setConfirm(null)}>Keep it</button><button className="danger-button" disabled={deleting.isPending} onClick={() => { if(confirm) deleting.mutate({ data:{kind:confirm.kind,id:confirm.id} }); }}>{deleting.isPending ? 'Deleting…' : 'Delete item'}</button></div></Dialog.Content></Dialog.Portal></Dialog.Root>
  </div>;
}
