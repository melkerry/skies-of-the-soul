import { describe, expect, it } from "vitest";

import { entriesNeedingUpload, mergeDiaryEntries } from "@/lib/diary-sync";
import type { MoodId, SkyEntry } from "@/lib/skymood";

function entry(date: string, updatedAt: string, mood: MoodId = "sunny", isSample = false): SkyEntry {
  return {
    id: `${date}-${updatedAt}`,
    date,
    mood,
    note: "",
    tags: [],
    createdAt: updatedAt,
    updatedAt,
    isSample,
  };
}

describe("account diary merging", () => {
  it("keeps the newest version of each day across devices", () => {
    const remote = [entry("2026-12-11", "2026-12-11T10:00:00.000Z", "rain")];
    const local = [entry("2026-12-11", "2026-12-11T11:00:00.000Z", "rainbow")];

    expect(mergeDiaryEntries(remote, local)[0]?.mood).toBe("rainbow");
    expect(mergeDiaryEntries(local, remote)[0]?.mood).toBe("rainbow");
  });

  it("retains remote ties so a download does not replace an identical cloud entry", () => {
    const timestamp = "2026-12-11T10:00:00.000Z";
    const remote = [{ ...entry("2026-12-11", timestamp), id: "cloud-id" }];
    const cached = [{ ...entry("2026-12-11", timestamp), id: "local-id" }];

    expect(mergeDiaryEntries(remote, cached)[0]?.id).toBe("cloud-id");
  });

  it("keeps a newer deletion instead of resurrecting an older device edit", () => {
    const edited = entry("2026-12-11", "2026-12-11T10:00:00.000Z", "rain");
    const deleted = { ...entry("2026-12-11", "2026-12-11T11:00:00.000Z"), deletedAt: "2026-12-11T11:00:00.000Z" };

    expect(mergeDiaryEntries([edited], [deleted])[0]?.deletedAt).toBe("2026-12-11T11:00:00.000Z");
    expect(mergeDiaryEntries([deleted], [edited])[0]?.deletedAt).toBe("2026-12-11T11:00:00.000Z");
  });

  it("uploads a deletion that is newer than the cloud entry", () => {
    const remote = [entry("2026-12-11", "2026-12-11T10:00:00.000Z")];
    const deleted = { ...entry("2026-12-11", "2026-12-11T11:00:00.000Z"), deletedAt: "2026-12-11T11:00:00.000Z" };

    expect(entriesNeedingUpload([deleted], remote)).toHaveLength(1);
  });

  it("uploads only non-sample entries that are missing or newer in the cloud", () => {
    const remote = [
      entry("2026-12-01", "2026-12-01T10:00:00.000Z"),
      entry("2026-12-02", "2026-12-02T10:00:00.000Z"),
    ];
    const merged = [
      ...remote,
      entry("2026-12-02", "2026-12-02T11:00:00.000Z", "rain"),
      entry("2026-12-03", "2026-12-03T10:00:00.000Z"),
      entry("2026-12-04", "2026-12-04T10:00:00.000Z", "cloudy", true),
    ];

    expect(entriesNeedingUpload(merged, remote).map((item) => item.date)).toEqual([
      "2026-12-02",
      "2026-12-03",
    ]);
  });
});
