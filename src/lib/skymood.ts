export const MOODS = [
  {
    id: "sunny",
    name: "Sunny & Warm",
    shortName: "Sunny",
    feeling: "Happy · Energized",
    message: "A pocket full of sunshine, just for you.",
  },
  {
    id: "breezy",
    name: "Breezy & Light",
    shortName: "Breezy",
    feeling: "Calm · Refreshed",
    message: "Let the little worries drift away for a while.",
  },
  {
    id: "rain",
    name: "Cozy Rain",
    shortName: "Rainy",
    feeling: "Melancholic · Reflective",
    message: "Even rainy thoughts deserve a soft place to land.",
  },
  {
    id: "star",
    name: "Starry Night",
    shortName: "Starry",
    feeling: "Peaceful · Sleepy",
    message: "The quiet in you is worth listening to.",
  },
  {
    id: "cloudy",
    name: "Partly Cloudy",
    shortName: "Cloudy",
    feeling: "Neutral · Overwhelmed",
    message: "Not every feeling needs to be figured out today.",
  },
  {
    id: "rainbow",
    name: "Rainbow After Storm",
    shortName: "Rainbow",
    feeling: "Hopeful · Grateful",
    message: "Look at you, finding color after the clouds.",
  },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];

export const SKY_TAGS = [
  { id: "cozy-drink", emoji: "☕", label: "Cozy Drink" },
  { id: "music", emoji: "🎵", label: "Music" },
  { id: "nature", emoji: "🌿", label: "Nature" },
  { id: "tired", emoji: "😴", label: "Tired" },
  { id: "proud", emoji: "✨", label: "Proud" },
  { id: "overthinking", emoji: "💭", label: "Overthinking" },
] as const;

export interface SkyEntry {
  id: string;
  date: string;
  mood: MoodId;
  note: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  isSample: boolean;
  deletedAt?: string | null;
}

export const SKYMOOD_STORAGE_KEY = "skymood.entries.v1";

export function getMood(id: MoodId) {
  return MOODS.find((mood) => mood.id === id) ?? MOODS[0];
}

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fromDateKey(key: string): Date {
  const [year = 2000, month = 1, day = 1] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function createSampleEntries(now = new Date()): SkyEntry[] {
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  const availableDays = today - 1;
  const count = Math.min(5, availableDays);

  if (count <= 0) return [];

  const blueprints: Array<Pick<SkyEntry, "mood" | "note" | "tags">> = [
    {
      mood: "breezy",
      note: "A slow morning and a little fresh air made everything feel lighter.",
      tags: ["nature", "cozy-drink"],
    },
    {
      mood: "rain",
      note: "Missing someone today. Letting the feeling be here without rushing it away.",
      tags: ["music", "overthinking"],
    },
    {
      mood: "sunny",
      note: "I finished the thing I had been putting off. Tiny victory, big sunshine!",
      tags: ["proud"],
    },
    {
      mood: "cloudy",
      note: "A lot on my mind, so I am taking the evening one small thing at a time.",
      tags: ["tired", "overthinking"],
    },
    {
      mood: "rainbow",
      note: "A kind message turned my whole day around. Feeling grateful for my people.",
      tags: ["music", "proud"],
    },
  ];

  return Array.from({ length: count }, (_, index) => {
    const day =
      count === 1
        ? availableDays
        : Math.max(1, Math.round(1 + (index * (today - 2)) / (count - 1)));
    const date = new Date(year, month, day, 12);
    const key = toDateKey(date);
    const blueprint = blueprints[index % blueprints.length]!;
    const timestamp = date.toISOString();

    return {
      id: `sample-${key}`,
      date: key,
      mood: blueprint.mood,
      note: blueprint.note,
      tags: [...blueprint.tags],
      createdAt: timestamp,
      updatedAt: timestamp,
      isSample: true,
    };
  });
}

export function getCheckInStreak(entries: SkyEntry[], now = new Date()): number {
  const dates = new Set(entries.map((entry) => entry.date));
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (!dates.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (dates.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function getMostFrequentMood(
  entries: SkyEntry[],
  year: number,
  month: number,
): MoodId | null {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthEntries = entries.filter((entry) => entry.date.startsWith(prefix));
  if (monthEntries.length === 0) return null;

  const counts = new Map<MoodId, { count: number; latest: string }>();
  for (const entry of monthEntries) {
    const current = counts.get(entry.mood);
    counts.set(entry.mood, {
      count: (current?.count ?? 0) + 1,
      latest: current && current.latest > entry.date ? current.latest : entry.date,
    });
  }

  return (
    [...counts.entries()].sort(([, a], [, b]) => {
      return b.count - a.count || b.latest.localeCompare(a.latest);
    })[0]?.[0] ?? null
  );
}

function isMoodId(value: unknown): value is MoodId {
  return typeof value === "string" && MOODS.some((mood) => mood.id === value);
}

function sanitizeEntry(value: unknown): SkyEntry | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<SkyEntry>;
  if (
    typeof candidate.id !== "string" ||
    typeof candidate.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(candidate.date) ||
    !isMoodId(candidate.mood)
  ) {
    return null;
  }

  const knownTags = new Set<string>(SKY_TAGS.map((tag) => tag.id));
  const now = new Date().toISOString();

  return {
    id: candidate.id,
    date: candidate.date,
    mood: candidate.mood,
    note: typeof candidate.note === "string" ? candidate.note.slice(0, 280) : "",
    tags: Array.isArray(candidate.tags)
      ? candidate.tags.filter((tag): tag is string => typeof tag === "string" && knownTags.has(tag))
      : [],
    createdAt: typeof candidate.createdAt === "string" ? candidate.createdAt : now,
    updatedAt: typeof candidate.updatedAt === "string" ? candidate.updatedAt : now,
    isSample: candidate.isSample === true,
    deletedAt: typeof candidate.deletedAt === "string" ? candidate.deletedAt : null,
  };
}

export function parseSkyEntries(raw: string | null): SkyEntry[] | null {
  if (raw === null) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const uniqueByDate = new Map<string, SkyEntry>();

    for (const value of parsed) {
      const entry = sanitizeEntry(value);
      if (entry) uniqueByDate.set(entry.date, entry);
    }

    return [...uniqueByDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  } catch {
    return null;
  }
}
