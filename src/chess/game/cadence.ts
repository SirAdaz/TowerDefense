import type { KeyValueStore } from "../../shared/storage.ts";
import { TIME_CLASSES } from "./report.ts";
import type { TimeClass } from "./types.ts";

/** Parties que l'analyse va chercher : une seule cadence, ou toutes. */
export type Cadence = TimeClass | "all";

export const CADENCE_KEY = "echecs.cadence.v1";

/** Lit une cadence écrite dans la page ou le stockage ; une valeur inconnue vaut « toutes ». */
export function parseCadence(input: string | null): Cadence {
  return TIME_CLASSES.find((timeClass) => timeClass === input) ?? "all";
}

export function matchesCadence(game: { readonly timeClass: TimeClass }, cadence: Cadence): boolean {
  return cadence === "all" || game.timeClass === cadence;
}

/** Fin de la plus ancienne partie connue dans cette cadence ; `null` si aucune n'a encore été analysée. */
export function historyStart(
  knownGames: readonly { readonly timeClass: TimeClass; readonly endTime: number }[],
  cadence: Cadence,
): number | null {
  const endTimes = knownGames.filter((game) => matchesCadence(game, cadence)).map((game) => game.endTime);
  return endTimes.length === 0 ? null : Math.min(...endTimes);
}

export function loadCadence(store: KeyValueStore): Cadence {
  try {
    return parseCadence(store.getItem(CADENCE_KEY));
  } catch {
    return "all";
  }
}

/** Renvoie faux si le navigateur a refusé de garder le choix : il vaut alors pour cette visite. */
export function saveCadence(store: KeyValueStore, cadence: Cadence): boolean {
  try {
    store.setItem(CADENCE_KEY, cadence);
    return true;
  } catch {
    return false;
  }
}
