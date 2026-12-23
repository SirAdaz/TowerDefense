/** Vues de la page Échecs : une seule est affichée à la fois. Le nom sert aussi d'adresse (`/echecs/#parties`). */
export const DRILL_VIEWS = ["problemes", "convertir", "menace", "ouvertures"] as const;
const OTHER_VIEWS = ["parties", "bilan"] as const;

export type DrillView = (typeof DRILL_VIEWS)[number];
export type PageView = DrillView | (typeof OTHER_VIEWS)[number];

export function isDrillView(view: PageView): view is DrillView {
  return DRILL_VIEWS.some((drillView) => drillView === view);
}

/** Vue demandée par l'adresse ; une adresse vide ou inconnue mène aux problèmes. */
export function viewFromHash(hash: string): PageView {
  const name = hash.replace(/^#/, "");
  return [...DRILL_VIEWS, ...OTHER_VIEWS].find((view) => view === name) ?? "problemes";
}
