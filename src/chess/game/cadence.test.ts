import { describe, expect, it } from "vitest";
import type { KeyValueStore } from "../../shared/storage.ts";
import { CADENCE_KEY, historyStart, loadCadence, matchesCadence, parseCadence, saveCadence } from "./cadence.ts";

function memoryStore(): KeyValueStore {
  const entries = new Map<string, string>();
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => {
      entries.set(key, value);
    },
    removeItem: (key) => {
      entries.delete(key);
    },
  };
}

describe("cadence to analyse", () => {
  it("reads a known cadence and falls back to all of them", () => {
    expect(parseCadence("rapid")).toBe("rapid");
    expect(parseCadence("daily")).toBe("all");
    expect(parseCadence(null)).toBe("all");
  });

  it("keeps the games of the chosen cadence only", () => {
    expect(matchesCadence({ timeClass: "blitz" }, "all")).toBe(true);
    expect(matchesCadence({ timeClass: "blitz" }, "blitz")).toBe(true);
    expect(matchesCadence({ timeClass: "blitz" }, "rapid")).toBe(false);
  });

  it("starts the history of each cadence at its own oldest known game", () => {
    const knownGames = [
      { timeClass: "blitz", endTime: 100 },
      { timeClass: "rapid", endTime: 300 },
      { timeClass: "rapid", endTime: 200 },
    ] as const;
    expect(historyStart(knownGames, "rapid")).toBe(200);
    expect(historyStart(knownGames, "all")).toBe(100);
    expect(historyStart(knownGames, "bullet")).toBeNull();
  });
});

describe("cadence kept in the browser", () => {
  it("is all at first, then read back once saved", () => {
    const store = memoryStore();
    expect(loadCadence(store)).toBe("all");
    expect(saveCadence(store, "rapid")).toBe(true);
    expect(store.getItem(CADENCE_KEY)).toBe("rapid");
    expect(loadCadence(store)).toBe("rapid");
  });

  it("never breaks the page when storage is refused", () => {
    const deny = () => {
      throw new Error("denied");
    };
    const refusingStore: KeyValueStore = { getItem: deny, setItem: deny, removeItem: deny };
    expect(loadCadence(refusingStore)).toBe("all");
    expect(saveCadence(refusingStore, "blitz")).toBe(false);
  });
});
