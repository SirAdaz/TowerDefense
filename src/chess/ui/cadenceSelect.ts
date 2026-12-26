import { requireElement } from "../../shared/dom.ts";
import type { KeyValueStore } from "../../shared/storage.ts";
import { loadCadence, parseCadence, saveCadence } from "../game/cadence.ts";
import type { Cadence } from "../game/cadence.ts";

export interface CadenceSelect {
  current(): Cadence;
  setDisabled(isDisabled: boolean): void;
}

/** Choix de la cadence à analyser, gardé d'une visite à l'autre. */
export function createCadenceSelect(keyValueStore: KeyValueStore): CadenceSelect {
  const select = requireElement("cadence", HTMLSelectElement);
  select.value = loadCadence(keyValueStore);
  select.addEventListener("change", () => {
    saveCadence(keyValueStore, parseCadence(select.value));
  });
  return {
    current: () => parseCadence(select.value),
    setDisabled: (isDisabled) => {
      select.disabled = isDisabled;
    },
  };
}
