import { pgnHeader } from "./pgn.ts";
import type { AnalysedGame, GameResult, PlayerColor, TimeClass } from "./types.ts";

/** Parties affichées d'un coup : la liste garde la même hauteur quel que soit le nombre de parties analysées. */
export const GAMES_PER_PAGE = 10;

/** Filtres de la liste ; `null` ou texte vide : pas de filtre. */
export interface GameFilter {
  readonly result: GameResult | null;
  readonly timeClass: TimeClass | null;
  readonly playerColor: PlayerColor | null;
  readonly opponent: string;
}

export const NO_FILTER: GameFilter = { result: null, timeClass: null, playerColor: null, opponent: "" };

export interface GamePage {
  readonly games: readonly AnalysedGame[];
  /** Page réellement affichée, à partir de 0 : la dernière si celle demandée n'existe plus. */
  readonly pageIndex: number;
  readonly pageCount: number;
  /** Parties qui passent les filtres, toutes pages confondues. */
  readonly matchCount: number;
}

/** Adversaire lu dans le PGN gardé ; les parties analysées avant la revue ne l'ont pas encore. */
export function opponentName(game: AnalysedGame): string | null {
  if (game.timeline === undefined) {
    return null;
  }
  return pgnHeader(game.timeline.pgn, game.playerColor === "white" ? "Black" : "White");
}

export function isFiltering(filter: GameFilter): boolean {
  return filter.result !== null || filter.timeClass !== null || filter.playerColor !== null || filter.opponent.trim() !== "";
}

function matches(game: AnalysedGame, filter: GameFilter): boolean {
  const searched = filter.opponent.trim().toLowerCase();
  return (
    (filter.result === null || game.result === filter.result) &&
    (filter.timeClass === null || game.timeClass === filter.timeClass) &&
    (filter.playerColor === null || game.playerColor === filter.playerColor) &&
    (searched === "" || (opponentName(game)?.toLowerCase().includes(searched) ?? false))
  );
}

/** Une page de parties filtrées, la plus récente d'abord ; les parties illisibles (sans coup évalué) n'y sont pas. */
export function selectGamePage(games: readonly AnalysedGame[], filter: GameFilter, wantedPage: number): GamePage {
  const found = games.filter((game) => game.moves.length > 0 && matches(game, filter)).sort((a, b) => b.endTime - a.endTime);
  const pageCount = Math.max(1, Math.ceil(found.length / GAMES_PER_PAGE));
  const pageIndex = Math.min(Math.max(0, wantedPage), pageCount - 1);
  const start = pageIndex * GAMES_PER_PAGE;
  return { games: found.slice(start, start + GAMES_PER_PAGE), pageIndex, pageCount, matchCount: found.length };
}
