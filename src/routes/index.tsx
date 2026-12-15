import * as Dialog from "@radix-ui/react-dialog";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Download,
  Flame,
  Heart,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { toast } from "sonner";

import { SkyAmbience } from "@/lib/ambience";
import {
  MOODS,
  SKY_TAGS,
  SKYMOOD_STORAGE_KEY,
  createSampleEntries,
  fromDateKey,
  getCheckInStreak,
  getMood,
  getMostFrequentMood,
  parseSkyEntries,
  toDateKey,
  type MoodId,
  type SkyEntry,
} from "@/lib/skymood";
import { WeatherIcon } from "@/components/WeatherIcon";
import { WeatherScene } from "@/components/WeatherScene";
import { useDiarySession } from "@/components/DiarySession";
import { supabase } from "@/integrations/supabase/client";
import { usePlannerSession } from "@/components/PlannerSession";
import { fetchPlanner } from "@/lib/planner.functions";
import { calendarPlansForDate } from "@/lib/planner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SkyMood — A little weather for your heart" },
      {
        name: "description",
        content:
          "A cozy weather-based mood diary with illustrated skies, gentle ambient sound, calendar memories, and private local storage.",
      },
      { property: "og:title", content: "SkyMood — A little weather for your heart" },
      {
        property: "og:description",
        content:
          "Check in with your feelings as a little piece of weather, then watch your month fill with color.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SkyMoodApp,
});

const fullDateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
});

const memoryDateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

type ParticleStyle = CSSProperties & Record<`--${string}`, string | number>;

function toggleTag(tags: string[], tag: string): string[] {
  return tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag];
}

function SkyMoodApp() {
  const { entries, ready, status: syncStatus, update: setEntries, retry: retrySync } = useDiarySession();
  const [selectedMood, setSelectedMood] = useState<MoodId>("sunny");
  const [note, setNote] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const { user, ready: accountReady } = usePlannerSession();
  const fetchPlans = useServerFn(fetchPlanner);
  const monthStart = toDateKey(visibleMonth);
  const monthEnd = toDateKey(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0));
  const plannerQuery = useQuery({
    queryKey: ['planner', user?.id, monthStart, monthEnd],
    queryFn: () => fetchPlans({ data: { start: monthStart, end: monthEnd } }),
    enabled: accountReady && !!user && ready,
    retry: 1,
  });
  const plannerData = user ? plannerQuery.data : undefined;
  const [soundOn, setSoundOn] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [burst, setBurst] = useState(0);
  const [memoryDate, setMemoryDate] = useState<string | null>(null);
  const [memoryMood, setMemoryMood] = useState<MoodId>("sunny");
  const [memoryNote, setMemoryNote] = useState("");
  const [memoryTags, setMemoryTags] = useState<string[]>([]);
  const [memoryEditing, setMemoryEditing] = useState(false);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const ambience = useRef<SkyAmbience | null>(null);

  const now = new Date();
  const todayKey = toDateKey(now);
  const activeMood = memoryDate ? memoryMood : selectedMood;
  const activeMoodInfo = getMood(activeMood);
  const selectedMoodInfo = getMood(selectedMood);
  const todayEntry = entries.find((entry) => entry.date === todayKey);
  const memoryEntry = memoryDate ? entries.find((entry) => entry.date === memoryDate) : undefined;
  const memoryPlans = calendarPlansForDate(plannerData, memoryDate ?? '');
  const futureMemory = !!memoryDate && memoryDate > todayKey;

  const loadedOwner = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!ready) return;
    if (loadedOwner.current === (user?.id ?? null)) return;
    loadedOwner.current = user?.id ?? null;
    const saved = entries.find(entry => entry.date === todayKey);
    setSelectedMood(saved?.mood ?? 'sunny'); setNote(saved?.note ?? ''); setTags(saved?.tags ?? []);
    closeMemory();
  }, [ready, user?.id, entries, todayKey]);

  useEffect(() => {
    if (soundOn) ambience.current?.setMood(activeMood);
  }, [activeMood, soundOn]);

  useEffect(() => {
    ambience.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    return () => ambience.current?.dispose();
  }, []);

  const entryMap = useMemo(() => new Map(entries.map((entry) => [entry.date, entry])), [entries]);

  const calendarCells = useMemo(() => {
    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leadingDays = (new Date(year, month, 1).getDay() + 6) % 7;

    return Array.from({ length: 42 }, (_, index) => {
      const day = index - leadingDays + 1;
      return day >= 1 && day <= daysInMonth ? new Date(year, month, day, 12) : null;
    });
  }, [visibleMonth]);

  const streak = useMemo(() => getCheckInStreak(entries), [entries]);
  const mostFrequent = useMemo(
    () => getMostFrequentMood(entries, visibleMonth.getFullYear(), visibleMonth.getMonth()),
    [entries, visibleMonth],
  );
  const sampleCount = entries.filter((entry) => entry.isSample).length;
  const currentMonthIndex = now.getFullYear() * 12 + now.getMonth();
  const visibleMonthIndex = visibleMonth.getFullYear() * 12 + visibleMonth.getMonth();

  async function toggleAmbience() {
    if (soundOn) {
      ambience.current?.stop();
      setSoundOn(false);
      return;
    }

    try {
      ambience.current ??= new SkyAmbience();
      await ambience.current.start(activeMood, volume);
      setSoundOn(true);
    } catch {
      toast.error("Your browser couldn't start the ambience. Try tapping once more.");
    }
  }

  function saveCheckIn() {
    if (!ready) return;
    const timestamp = new Date().toISOString();

    setEntries((current) => {
      const existing = current.find((entry) => entry.date === todayKey);
      const saved: SkyEntry = {
        id: existing?.id ?? `sky-${todayKey}-${Date.now()}`,
        date: todayKey,
        mood: selectedMood,
        note: note.trim(),
        tags,
        createdAt: existing?.createdAt ?? timestamp,
        updatedAt: timestamp,
        isSample: false,
      };
      return existing
        ? current.map((entry) => (entry.date === todayKey ? saved : entry))
        : [...current, saved];
    });

    setBurst((value) => value + 1);
    toast.success(todayEntry ? "Today's sky is refreshed." : "Today's sky is tucked away safely.");
  }

  function openMemory(date: string) {
    const entry = entryMap.get(date);
    setMemoryDate(date);
    setMemoryMood(entry?.mood ?? selectedMood);
    setMemoryNote(entry?.note ?? "");
    setMemoryTags(entry?.tags ?? []);
    setMemoryEditing(!entry);
    setDeleteArmed(false);
  }

  function closeMemory() {
    setMemoryDate(null);
    setMemoryEditing(false);
    setDeleteArmed(false);
  }

  function saveMemory() {
    if (!memoryDate || memoryDate > todayKey) return;
    const timestamp = new Date().toISOString();
    const existing = entries.find((entry) => entry.date === memoryDate);
    const saved: SkyEntry = {
      id: existing?.id ?? `sky-${memoryDate}-${Date.now()}`,
      date: memoryDate,
      mood: memoryMood,
      note: memoryNote.trim(),
      tags: memoryTags,
      createdAt: existing?.createdAt ?? timestamp,
      updatedAt: timestamp,
      isSample: false,
    };

    setEntries((current) =>
      existing
        ? current.map((entry) => (entry.date === memoryDate ? saved : entry))
        : [...current, saved],
    );

    if (memoryDate === todayKey) {
      setSelectedMood(saved.mood);
      setNote(saved.note);
      setTags(saved.tags);
    }
    setMemoryEditing(false);
    setDeleteArmed(false);
    toast.success("This little memory is safe.");
  }

  function deleteMemory() {
    if (!memoryDate) return;
    const deletedDate = memoryDate;
    setEntries((current) => user ? current.map(entry => entry.date === deletedDate ? { ...entry, deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : entry) : current.filter((entry) => entry.date !== deletedDate));
    if (deletedDate === todayKey) {
      setNote("");
      setTags([]);
    }
    closeMemory();
    toast.success("That sky has been gently cleared.");
  }

  function clearSamples() {
    setEntries((current) => current.filter((entry) => !entry.isSample));
    toast.success("Sample skies cleared. Your own memories stayed put.");
  }

  function exportJournal() {
    const payload = {
      app: "SkyMood",
      version: 1,
      exportedAt: new Date().toISOString(),
      entries: [...entries].sort((a, b) => a.date.localeCompare(b.date)),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `skymood-journal-${todayKey}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Your journal backup is ready.");
  }

  return (
    <div className={`skymood-app sky-${activeMood}`}>
      <WeatherScene mood={activeMood} />

      <header className="site-header">
        <div className="brand" aria-label="SkyMood">
          <span className="brand-mark">
            <WeatherIcon mood={activeMood} />
          </span>
          <span>
            <span className="brand-name">SkyMood</span>
            <span className="brand-tagline">a little weather for your heart</span>
          </span>
        </div>

        <div className={`ambience-control ${soundOn ? "is-playing" : ""}`}>
          <button
            type="button"
            className="ambience-toggle"
            onClick={toggleAmbience}
            aria-pressed={soundOn}
            aria-label={soundOn ? "Turn ambience off" : "Turn ambience on"}
          >
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
            <span>Ambience {soundOn ? "on" : "off"}</span>
            <span className="sound-dot" />
          </button>
          <span className="volume-divider" />
          <input
            className="volume-slider"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(event) => setVolume(Number(event.target.value))}
            aria-label="Ambience volume"
          />
        </div>
      </header>

      <nav className="diary-planner-nav" aria-label="SkyMood pages">
        <Link to="/" className="soft-button is-active">Mood diary</Link>
        <Link to="/planner" className="soft-button">Digital planner</Link>
      </nav>

      <main className="main-content">
        <div className="planner-account-strip diary-account-strip">
          <span role="status">{!ready ? 'Gathering your skies…' : !user ? 'Your diary stays on this device. Sign in to sync.' : syncStatus === 'synced' ? 'Your skies are synced' : syncStatus === 'error' ? 'Sync needs attention. Your changes are saved on this device.' : 'Syncing your skies…'}</span>
          {user ? <div className="planner-account-actions"><button className="soft-button" onClick={retrySync}>{syncStatus === 'error' ? 'Retry sync' : 'Sync now'}</button><button className="text-button" onClick={async () => { const { error } = await supabase.auth.signOut(); if (error) toast.error('Could not sign out. Please try again.'); }}>Sign out</button></div> : <Link to="/auth" className="soft-button">Sign in / Create account</Link>}
        </div>
        <section className="intro" aria-labelledby="check-in-heading">
          <div>
            <p className="eyebrow">
              <Sparkles size={14} /> Your daily sky report
            </p>
            <h1 id="check-in-heading">What’s the weather inside your mind today?</h1>
            <p className="intro-copy">
              No scores. No fixing. Just a soft little moment to notice how you feel.
            </p>
          </div>
          <div className="today-stamp">
            <CalendarDays size={20} />
            <span>
              <small>Today</small>
              {fullDateFormatter.format(now)}
            </span>
          </div>
        </section>

        <form
          className="checkin-card glass-panel"
          onSubmit={(event) => {
            event.preventDefault();
            saveCheckIn();
          }}
        >
          <div className="mood-preview">
            <div className="preview-label">
              <CloudSun size={15} /> Today’s inner forecast
            </div>
            <div className="preview-art-wrap">
              <span className="preview-orbit preview-orbit-one" />
              <span className="preview-orbit preview-orbit-two" />
              <WeatherIcon mood={selectedMood} className="preview-art" />
            </div>
            <div className="preview-copy" key={selectedMood}>
              <p>{selectedMoodInfo.feeling}</p>
              <h2>{selectedMoodInfo.name}</h2>
              <span>“{selectedMoodInfo.message}”</span>
            </div>
            {todayEntry && (
              <div className="saved-chip">
                <Check size={14} /> Sky saved today
              </div>
            )}
          </div>

          <div className="checkin-form">
            <div className="form-heading">
              <div>
                <span className="step-label">01 · Pick your sky</span>
                <h2>Choose what feels most like you</h2>
              </div>
              <Heart className="form-heading-heart" size={23} />
            </div>

            <div className="weather-grid" role="group" aria-label="Choose today's weather mood">
              {MOODS.map((mood) => (
                <button
                  type="button"
                  key={mood.id}
                  className={`weather-choice ${selectedMood === mood.id ? "is-selected" : ""}`}
                  onClick={() => setSelectedMood(mood.id)}
                  aria-pressed={selectedMood === mood.id}
                  aria-label={`${mood.name}: ${mood.feeling}`}
                >
                  <WeatherIcon mood={mood.id} />
                  <span className="weather-choice-name">{mood.name}</span>
                  <span className="weather-choice-feeling">{mood.feeling}</span>
                  <span className="choice-check">
                    <Check size={12} />
                  </span>
                </button>
              ))}
            </div>

            <div className="note-section">
              <div className="field-label-row">
                <label htmlFor="sky-note">
                  <span className="step-label">02 · A little note</span>
                </label>
                <span>{note.length}/280</span>
              </div>
              <textarea
                id="sky-note"
                value={note}
                maxLength={280}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Add a little sky note..."
                rows={3}
              />
            </div>

            <fieldset className="tag-section">
              <legend>
                <span className="step-label">
                  03 · Little things from today <em>(optional)</em>
                </span>
              </legend>
              <div className="tag-list">
                {SKY_TAGS.map((tag) => (
                  <button
                    type="button"
                    key={tag.id}
                    className={`tag-button ${tags.includes(tag.id) ? "is-selected" : ""}`}
                    onClick={() => setTags((current) => toggleTag(current, tag.id))}
                    aria-pressed={tags.includes(tag.id)}
                  >
                    <span aria-hidden="true">{tag.emoji}</span> {tag.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="save-row">
              <p>
                <ShieldCheck size={15} /> Private on this device
              </p>
              <div className="save-button-wrap">
                <button className="save-button" type="submit" disabled={!ready}>
                  <Sparkles size={18} />
                  {todayEntry ? "Update Today’s Sky" : "Save Today’s Sky"}
                </button>
                {burst > 0 && (
                  <span className="save-burst" key={burst} aria-hidden="true">
                    {Array.from({ length: 18 }, (_, index) => {
                      const angle = (index / 18) * Math.PI * 2;
                      const distance = 82 + (index % 4) * 17;
                      return (
                        <span
                          key={index}
                          style={
                            {
                              "--x": `${Math.cos(angle) * distance}px`,
                              "--y": `${Math.sin(angle) * distance}px`,
                              "--r": `${index * 37}deg`,
                            } as ParticleStyle
                          }
                        >
                          {index % 3 === 0 ? "♥" : index % 3 === 1 ? "✦" : "●"}
                        </span>
                      );
                    })}
                  </span>
                )}
              </div>
            </div>
          </div>
        </form>

        <section className="insights" aria-label="Sky forecast insights">
          <article className="insight-card glass-panel">
            <span className="insight-icon insight-icon-streak">
              <Flame size={22} />
            </span>
            <div>
              <p>Current streak</p>
              <strong>
                {streak} <small>{streak === 1 ? "day" : "days"}</small>
              </strong>
            </div>
            <span className="insight-caption">Keep your little rhythm</span>
          </article>
          <article className="insight-card glass-panel">
            <span className="insight-icon insight-icon-total">
              <CloudSun size={22} />
            </span>
            <div>
              <p>Skies collected</p>
              <strong>
                {entries.length} <small>{entries.length === 1 ? "memory" : "memories"}</small>
              </strong>
            </div>
            <span className="insight-caption">Every feeling counts</span>
          </article>
          <article className="insight-card glass-panel">
            <span className="insight-icon insight-icon-frequent">
              {mostFrequent ? <WeatherIcon mood={mostFrequent} /> : <Sparkles size={22} />}
            </span>
            <div>
              <p>Most frequent sky</p>
              <strong className="mood-stat">
                {mostFrequent ? getMood(mostFrequent).shortName : "Not yet"}
              </strong>
            </div>
            <span className="insight-caption">
              In {visibleMonth.toLocaleDateString("en-US", { month: "long" })}
            </span>
          </article>
        </section>

        <section className="calendar-card glass-panel" aria-labelledby="calendar-heading">
          <div className="calendar-header">
            <div>
              <p className="eyebrow">
                <CalendarDays size={14} /> Your sky collection
              </p>
              <h2 id="calendar-heading">A month of little moments</h2>
              <p>Tap a day to see its sky and plans. Tasks, events, goal dates and habit check-ins appear automatically.</p>
            </div>
            <div className="calendar-actions">
              <button
                type="button"
                className="soft-button"
                onClick={exportJournal}
                disabled={!ready}
              >
                <Download size={16} /> Export journal
              </button>
              {sampleCount > 0 && (
                <button type="button" className="text-button" onClick={clearSamples}>
                  <RotateCcw size={14} /> Clear sample data
                </button>
              )}
            </div>
          </div>

          <div className="month-switcher">
            <button
              type="button"
              className="icon-button"
              aria-label="Previous month"
              onClick={() =>
                setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))
              }
            >
              <ChevronLeft size={20} />
            </button>
            <h3>{visibleMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3>
            <button
              type="button"
              className="icon-button"
              aria-label="Next month"
              onClick={() =>
                setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))
              }
            >
              <ChevronRight size={20} />
            </button>
            {visibleMonthIndex !== currentMonthIndex && (
              <button
                type="button"
                className="today-button"
                onClick={() => setVisibleMonth(new Date(now.getFullYear(), now.getMonth(), 1))}
              >
                Back to today
              </button>
            )}
          </div>

          {!user && <p className="calendar-planner-status">Sign in from the <Link to="/planner">digital planner</Link> to see your plans here.</p>}
          {user && plannerQuery.isPending && <p className="calendar-planner-status" role="status">Gathering your calendar plans…</p>}
          {user && plannerQuery.isError && <p className="calendar-planner-status" role="alert">Your plans could not be loaded. <button className="text-button" onClick={() => void plannerQuery.refetch()}>Retry calendar plans</button></p>}

          <div className="calendar-grid weekdays" aria-hidden="true">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="calendar-grid calendar-days">
            {calendarCells.map((date, index) => {
              if (!date)
                return (
                  <span className="calendar-blank" key={`blank-${index}`} aria-hidden="true" />
                );
              const key = toDateKey(date);
              const entry = entryMap.get(key);
              const isFuture = key > todayKey;
              const plans = calendarPlansForDate(plannerData, key);
              return (
                <button
                  type="button"
                  key={key}
                  className={`day-cell ${entry ? `has-entry day-${entry.mood}` : "is-empty"} ${plans.length ? "has-plans" : ""} ${key === todayKey ? "is-today" : ""}`}
                  onClick={() => openMemory(key)}
                  disabled={isFuture && plans.length === 0}
                  aria-label={`${memoryDateFormatter.format(date)}${entry ? `, ${getMood(entry.mood).name}` : ", no sky logged"}${plans.length ? `, ${plans.length} plans: ${plans.map(plan => plan.title).join(', ')}` : ''}`}
                >
                  <span className="day-number">{date.getDate()}</span>
                  {entry ? (
                    <WeatherIcon mood={entry.mood} className="calendar-weather" />
                  ) : (
                    <span className="empty-day-mark">{isFuture ? "·" : "+"}</span>
                  )}
                  {entry?.isSample && <span className="sample-dot" title="Sample memory" />}
                  {plans.length > 0 && <span className="calendar-plan-preview"><span className="calendar-plan-count">{plans.length} {plans.length === 1 ? 'plan' : 'plans'}</span><span className="calendar-plan-title">{plans[0]?.title}</span></span>}
                </button>
              );
            })}
          </div>
          <div className="calendar-footer">
            <span>
              <span className="legend-dot" /> A tiny sky means a memory lives here
            </span>
            <span>
              {
                entries.filter((entry) =>
                  entry.date.startsWith(
                    `${visibleMonth.getFullYear()}-${String(visibleMonth.getMonth() + 1).padStart(2, "0")}`,
                  ),
                ).length
              }{" "}
              skies this month
            </span>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <span className="footer-sparkle">✦</span>
        <p>Your feelings are yours. SkyMood keeps every note on this device.</p>
        <span className="footer-sparkle">✦</span>
      </footer>

      <Dialog.Root open={memoryDate !== null} onOpenChange={(open) => !open && closeMemory()}>
        <Dialog.Portal>
          <Dialog.Overlay className="memory-overlay" />
          <Dialog.Content
            className="memory-dialog"
            onOpenAutoFocus={(event) => event.preventDefault()}
          >
            <Dialog.Close className="dialog-close" aria-label="Close memory">
              <X size={19} />
            </Dialog.Close>
            {memoryDate && (
              <>
                <div className="memory-heading">
                  <p className="eyebrow">
                    <Sparkles size={13} /> A page from your sky journal
                  </p>
                  <Dialog.Title>
                    {memoryEntry && !memoryEditing
                      ? getMood(memoryEntry.mood).name
                      : memoryEntry
                        ? "Edit this sky"
                        : futureMemory ? "Plans for this day" : "A blank little sky"}
                  </Dialog.Title>
                  <Dialog.Description>
                    {memoryDateFormatter.format(fromDateKey(memoryDate))}
                  </Dialog.Description>
                </div>

                {memoryPlans.length > 0 && <section className="calendar-day-plans" aria-label="Plans for this day"><h3>Plans for this day</h3><ul>{memoryPlans.map(plan => <li key={`${plan.kind}-${plan.id}`}><span>{plan.completed ? <Check size={15} /> : <CalendarDays size={15} />}</span><div><strong>{plan.title}</strong><small>{plan.detail}</small></div></li>)}</ul><Link to="/planner" search={{ date: memoryDate }} className="soft-button" onClick={closeMemory}>Open this day in planner</Link></section>}
                {futureMemory && <p className="calendar-planner-status">Your plans are ready. Add a mood check-in when this day arrives.</p>}

                {!futureMemory && (memoryEntry && !memoryEditing ? (
                  <div className="polaroid">
                    <div className={`polaroid-art sky-${memoryEntry.mood}`}>
                      <WeatherIcon mood={memoryEntry.mood} />
                    </div>
                    <div className="polaroid-body">
                      <p className="memory-feeling">{getMood(memoryEntry.mood).feeling}</p>
                      <blockquote>
                        {memoryEntry.note ||
                          "No sky note this day — just a feeling worth remembering."}
                      </blockquote>
                      {memoryEntry.tags.length > 0 && (
                        <div className="memory-tags">
                          {memoryEntry.tags.map((tagId) => {
                            const tag = SKY_TAGS.find((item) => item.id === tagId);
                            return tag ? (
                              <span key={tag.id}>
                                {tag.emoji} {tag.label}
                              </span>
                            ) : null;
                          })}
                        </div>
                      )}
                      <span className="polaroid-caption">a little moment, kept ♡</span>
                    </div>
                  </div>
                ) : (
                  <div className="memory-edit-form">
                    <span className="step-label">What did this day feel like?</span>
                    <div className="memory-mood-grid">
                      {MOODS.map((mood) => (
                        <button
                          type="button"
                          key={mood.id}
                          className={`memory-mood ${memoryMood === mood.id ? "is-selected" : ""}`}
                          onClick={() => setMemoryMood(mood.id)}
                          aria-pressed={memoryMood === mood.id}
                          aria-label={mood.name}
                        >
                          <WeatherIcon mood={mood.id} />
                          <span>{mood.shortName}</span>
                        </button>
                      ))}
                    </div>
                    <label htmlFor="memory-note" className="step-label">
                      Sky note
                    </label>
                    <textarea
                      id="memory-note"
                      value={memoryNote}
                      maxLength={280}
                      onChange={(event) => setMemoryNote(event.target.value)}
                      placeholder="What would you like to remember?"
                      rows={4}
                    />
                    <div className="tag-list memory-tag-list">
                      {SKY_TAGS.map((tag) => (
                        <button
                          type="button"
                          key={tag.id}
                          className={`tag-button ${memoryTags.includes(tag.id) ? "is-selected" : ""}`}
                          onClick={() => setMemoryTags((current) => toggleTag(current, tag.id))}
                          aria-pressed={memoryTags.includes(tag.id)}
                        >
                          <span aria-hidden="true">{tag.emoji}</span> {tag.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                {!futureMemory && (deleteArmed ? (
                  <div className="delete-confirm">
                    <p>Clear this memory forever?</p>
                    <div>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => setDeleteArmed(false)}
                      >
                        Keep it
                      </button>
                      <button type="button" className="danger-button" onClick={deleteMemory}>
                        <Trash2 size={15} /> Yes, delete
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="memory-actions">
                    {memoryEntry && !memoryEditing && (
                      <button
                        type="button"
                        className="danger-text-button"
                        onClick={() => setDeleteArmed(true)}
                      >
                        <Trash2 size={15} /> Delete
                      </button>
                    )}
                    <div>
                      {memoryEditing && (
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => (memoryEntry ? setMemoryEditing(false) : closeMemory())}
                        >
                          Cancel
                        </button>
                      )}
                      {memoryEntry && !memoryEditing ? (
                        <button
                          type="button"
                          className="save-button small-button"
                          onClick={() => {
                            setMemoryMood(memoryEntry.mood);
                            setMemoryNote(memoryEntry.note);
                            setMemoryTags(memoryEntry.tags);
                            setMemoryEditing(true);
                          }}
                        >
                          <Pencil size={15} /> Edit memory
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="save-button small-button"
                          onClick={saveMemory}
                        >
                          <Check size={16} /> Save memory
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
