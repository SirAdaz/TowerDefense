import { describe, expect, it } from "vitest";
import { isDrillView, viewFromHash } from "./pageViews.ts";

describe("viewFromHash", () => {
  it("lit la vue dans l'adresse", () => {
    expect(viewFromHash("#parties")).toBe("parties");
    expect(viewFromHash("#menace")).toBe("menace");
  });

  it("revient aux problèmes quand l'adresse est vide ou inconnue", () => {
    expect(viewFromHash("")).toBe("problemes");
    expect(viewFromHash("#autre")).toBe("problemes");
  });
});

describe("isDrillView", () => {
  it("sépare les exercices des autres vues", () => {
    expect(isDrillView("ouvertures")).toBe(true);
    expect(isDrillView("bilan")).toBe(false);
  });
});
