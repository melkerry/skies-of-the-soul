import { describe, expect, it } from "vitest";

import {
  createSampleEntries,
  getCheckInStreak,
  getMostFrequentMood,
  toDateKey,
  type MoodId,
  type SkyEntry,
} from "@/lib/skymood";

function entry(date: string, mood: MoodId = "sunny"): SkyEntry {
  return {
    id: `test-${date}`,
    date,
    mood,
    note: "",
    tags: [],
    createdAt: `${date}T12:00:00.000Z`,
    updatedAt: `${date}T12:00:00.000Z`,
    isSample: false,
  };
}

describe("SkyMood diary rules", () => {
  it("creates five sample memories only on earlier days of the current month", () => {
    const samples = createSampleEntries(new Date(2026, 11, 11, 12));

    expect(samples).toHaveLength(5);
    expect(samples.every((sample) => sample.isSample)).toBe(true);
    expect(samples.every((sample) => sample.date.startsWith("2026-12"))).toBe(true);
    expect(samples.every((sample) => Number(sample.date.slice(-2)) < 11)).toBe(true);
    expect(new Set(samples.map((sample) => sample.date)).size).toBe(5);
  });

  it("creates no future or previous-month samples on the first day of a month", () => {
    expect(createSampleEntries(new Date(2026, 0, 1, 12))).toEqual([]);
  });

  it("counts only the unbroken check-in streak ending today", () => {
    const today = new Date(2026, 11, 11, 12);
    const entries = [
      entry("2026-12-11"),
      entry("2026-12-10"),
      entry("2026-12-09"),
      entry("2026-12-05"),
    ];

    expect(getCheckInStreak(entries, today)).toBe(3);
  });

  it("keeps a streak alive until today when yesterday was the latest check-in", () => {
    const today = new Date(2026, 11, 11, 12);
    const entries = [entry("2026-12-10"), entry("2026-12-09"), entry("2026-12-07")];

    expect(getCheckInStreak(entries, today)).toBe(2);
    expect(toDateKey(today)).toBe("2026-12-11");
  });

  it("chooses the most frequent mood from the requested month only", () => {
    const entries = [
      entry("2026-12-01", "rain"),
      entry("2026-12-03", "rain"),
      entry("2026-12-04", "sunny"),
      entry("2026-11-04", "sunny"),
      entry("2026-11-05", "sunny"),
    ];

    expect(getMostFrequentMood(entries, 2026, 11)).toBe("rain");
    expect(getMostFrequentMood(entries, 2026, 10)).toBe("sunny");
    expect(getMostFrequentMood(entries, 2026, 9)).toBeNull();
  });
});
