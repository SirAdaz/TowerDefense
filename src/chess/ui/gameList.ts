import { requireElement, setText } from "../../shared/dom.ts";
import { isFiltering, NO_FILTER, opponentName, selectGamePage } from "../game/gameFilter.ts";
import type { GameFilter } from "../game/gameFilter.ts";
import { sideName } from "../game/reviewFormat.ts";
import type { AnalysedGame, GameResult, PlayerColor, TimeClass } from "../game/types.ts";
import { formatDay, formatDecimal, pluralize, TIME_CLASS_NAMES } from "./format.ts";

const RESULT_NAMES: Readonly<Record<GameResult, string>> = { win: "Victoire", draw: "Nulle", loss: "Défaite" };
const RESULTS: readonly GameResult[] = ["win", "draw", "loss"];
const TIME_CLASSES: readonly TimeClass[] = ["bullet", "blitz", "rapid"];
const COLORS: readonly PlayerColor[] = ["white", "black"];

export interface GameList {
  setGames(games: readonly AnalysedGame[]): void;
  /** Remet le focus sur la partie qu'on vient de quitter, sinon sur la première de la page. */
  focusGame(gameId: string | null): void;
}

interface Elements {
  readonly list: HTMLElement;
  readonly count: HTMLElement;
  readonly result: HTMLSelectElement;
  readonly timeClass: HTMLSelectElement;
  readonly color: HTMLSelectElement;
  readonly opponent: HTMLInputElement;
  readonly clear: HTMLButtonElement;
  readonly pager: HTMLElement;
  readonly newer: HTMLButtonElement;
  readonly older: HTMLButtonElement;
  readonly page: HTMLElement;
}

function collectElements(): Elements {
  return {
    list: requireElement("game-list", HTMLElement),
    count: requireElement("game-count", HTMLElement),
    result: requireElement("game-filter-result", HTMLSelectElement),
    timeClass: requireElement("game-filter-time", HTMLSelectElement),
    color: requireElement("game-filter-color", HTMLSelectElement),
    opponent: requireElement("game-filter-opponent", HTMLInputElement),
    clear: requireElement("game-filter-clear", HTMLButtonElement),
    pager: requireElement("game-pager", HTMLElement),
    newer: requireElement("game-newer", HTMLButtonElement),
    older: requireElement("game-older", HTMLButtonElement),
    page: requireElement("game-page", HTMLElement),
  };
}

function element(tagName: string, className: string, text = ""): HTMLElement {
  const created = document.createElement(tagName);
  created.className = className;
  created.textContent = text;
  return created;
}

function gameButton(game: AnalysedGame, onOpen: (game: AnalysedGame) => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `game-item result-${game.result}`;
  button.dataset["gameId"] = game.id;
  const opponent = opponentName(game);
  const who = opponent === null ? "adversaire à relire" : `contre ${opponent}`;
  const details = `${TIME_CLASS_NAMES[game.timeClass]} · avec les ${sideName(game.playerColor)} · précision ${formatDecimal(game.accuracy)} %`;
  button.append(
    element("span", "game-result", RESULT_NAMES[game.result]),
    element("span", "game-main", `${formatDay(game.endTime * 1000)} · ${who}`),
    element("span", "game-details", details),
  );
  button.addEventListener("click", () => {
    onOpen(game);
  });
  return button;
}

function readFilter(elements: Elements): GameFilter {
  return {
    result: RESULTS.find((result) => result === elements.result.value) ?? null,
    timeClass: TIME_CLASSES.find((timeClass) => timeClass === elements.timeClass.value) ?? null,
    playerColor: COLORS.find((color) => color === elements.color.value) ?? null,
    opponent: elements.opponent.value,
  };
}

function writeFilter(elements: Elements, filter: GameFilter): void {
  elements.result.value = filter.result ?? "";
  elements.timeClass.value = filter.timeClass ?? "";
  elements.color.value = filter.playerColor ?? "";
  elements.opponent.value = filter.opponent;
}

/** Liste des parties analysées : filtres et pages de 10, gardés quand on ouvre puis quitte une partie. */
export function createGameList(onOpen: (game: AnalysedGame) => void): GameList {
  const elements = collectElements();
  let games: readonly AnalysedGame[] = [];
  let pageIndex = 0;

  const render = () => {
    const filter = readFilter(elements);
    const page = selectGamePage(games, filter, pageIndex);
    pageIndex = page.pageIndex;
    elements.list.replaceChildren(
      ...page.games.map((game) => {
        const item = document.createElement("li");
        item.append(gameButton(game, onOpen));
        return item;
      }),
    );
    setText(elements.count, page.matchCount === 0 ? "Aucune partie ne correspond à ces filtres." : pluralize(page.matchCount, "partie", "parties"));
    setText(elements.page, `Page ${page.pageIndex + 1} sur ${page.pageCount}`);
    elements.pager.hidden = page.pageCount === 1;
    elements.newer.disabled = page.pageIndex === 0;
    elements.older.disabled = page.pageIndex === page.pageCount - 1;
    elements.clear.hidden = !isFiltering(filter);
  };
  const showPage = (nextIndex: number) => {
    pageIndex = nextIndex;
    render();
  };

  for (const field of [elements.result, elements.timeClass, elements.color, elements.opponent]) {
    field.addEventListener("input", () => {
      showPage(0);
    });
  }
  elements.clear.addEventListener("click", () => {
    writeFilter(elements, NO_FILTER);
    showPage(0);
    elements.result.focus();
  });
  elements.newer.addEventListener("click", () => {
    showPage(pageIndex - 1);
  });
  elements.older.addEventListener("click", () => {
    showPage(pageIndex + 1);
  });

  return {
    setGames: (nextGames) => {
      games = nextGames;
      render();
    },
    focusGame: (gameId) => {
      const buttons = [...elements.list.querySelectorAll<HTMLButtonElement>("button")];
      (buttons.find((button) => button.dataset["gameId"] === gameId) ?? buttons[0])?.focus();
    },
  };
}

export function describeGameTitle(game: AnalysedGame): string {
  const opponent = opponentName(game);
  const who = opponent === null ? "" : ` contre ${opponent}`;
  return `${RESULT_NAMES[game.result]}${who}, ${TIME_CLASS_NAMES[game.timeClass]} du ${formatDay(game.endTime * 1000)}`;
}
