import { requireElement, setText } from "../../shared/dom.ts";
import { DRILL_VIEWS, isDrillView, viewFromHash } from "../game/pageViews.ts";
import type { DrillView } from "../game/pageViews.ts";

export interface PageNav {
  /** Sans partie analysée, il n'y a rien à ranger : seuls le formulaire et les problèmes s'affichent. */
  setHasGames(hasGames: boolean): void;
  /** Nombre d'exercices à faire aujourd'hui, affiché dans chaque onglet. */
  setDueCounts(counts: Readonly<Record<DrillView, number>>): void;
}

function markCurrent(link: HTMLElement, isCurrent: boolean): void {
  if (isCurrent) {
    link.setAttribute("aria-current", "page");
  } else {
    link.removeAttribute("aria-current");
  }
}

/**
 * Onglets de la page. Ce sont de vrais liens (`#parties`) : le bouton « précédent » du navigateur,
 * le clavier et un rechargement ramènent à la bonne vue sans code de plus.
 */
export function createPageNav(): PageNav {
  const nav = requireElement("page-nav", HTMLElement);
  const drillNav = requireElement("drill-nav", HTMLElement);
  const trainLink = requireElement("nav-train", HTMLAnchorElement);
  const views = [...document.querySelectorAll<HTMLElement>("[data-view]")];
  const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-view-link]")];
  let hasAnyGame = false;

  const render = () => {
    const current = hasAnyGame ? viewFromHash(window.location.hash) : "problemes";
    const isTraining = isDrillView(current);
    views.forEach((view) => {
      view.hidden = view.dataset["view"] !== current;
    });
    links.forEach((link) => {
      markCurrent(link, link.dataset["viewLink"] === current);
    });
    markCurrent(trainLink, isTraining);
    if (isTraining) {
      // « S'entraîner » ramène au dernier exercice ouvert.
      trainLink.setAttribute("href", `#${current}`);
    }
    nav.hidden = !hasAnyGame;
    drillNav.hidden = !hasAnyGame || !isTraining;
  };

  window.addEventListener("hashchange", render);
  render();
  return {
    setHasGames: (hasGames) => {
      if (hasGames !== hasAnyGame) {
        hasAnyGame = hasGames;
        render();
      }
    },
    setDueCounts: (counts) => {
      for (const view of DRILL_VIEWS) {
        setText(requireElement(`due-${view}`, HTMLElement), String(counts[view]));
      }
    },
  };
}
