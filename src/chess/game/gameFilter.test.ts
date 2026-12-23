import { describe, expect, it } from "vitest";
import { MATED_PGN, analysedGame } from "../../../tests/chessFixtures.ts";
import { GAMES_PER_PAGE, isFiltering, NO_FILTER, opponentName, selectGamePage } from "./gameFilter.ts";

const timeline = { pgn: MATED_PGN, scores: [], bestMoves: [] };
const moves = [{ ply: 1, san: "e5", cpBefore: 0, cpAfter: 0, quality: "good", phase: "opening", clockSeconds: null }] as const;
const manyGames = Array.from({ length: 23 }, (_, index) => analysedGame({ id: `g${index}`, endTime: index, moves }));

describe("selectGamePage", () => {
  it("donne les parties les plus récentes par pages de 10", () => {
    const first = selectGamePage(manyGames, NO_FILTER, 0);
    expect(first.games).toHaveLength(GAMES_PER_PAGE);
    expect(first.games[0]?.id).toBe("g22");
    expect(first).toMatchObject({ pageIndex: 0, pageCount: 3, matchCount: 23 });
    expect(selectGamePage(manyGames, NO_FILTER, 2).games.map((game) => game.id)).toEqual(["g2", "g1", "g0"]);
  });

  it("reste sur une page qui existe", () => {
    expect(selectGamePage(manyGames, NO_FILTER, 9).pageIndex).toBe(2);
    expect(selectGamePage(manyGames, NO_FILTER, -1).pageIndex).toBe(0);
    expect(selectGamePage([], NO_FILTER, 4)).toMatchObject({ pageIndex: 0, pageCount: 1, matchCount: 0 });
  });

  it("écarte les parties sans coup évalué", () => {
    expect(selectGamePage([analysedGame({ moves: [] })], NO_FILTER, 0).matchCount).toBe(0);
  });

  it("combine les filtres", () => {
    const games = [
      analysedGame({ id: "a", moves, result: "win", timeClass: "blitz", playerColor: "white" }),
      analysedGame({ id: "b", moves, result: "win", timeClass: "rapid", playerColor: "black" }),
      analysedGame({ id: "c", moves, result: "loss", timeClass: "blitz", playerColor: "black" }),
    ];
    const idsFor = (filter: Partial<typeof NO_FILTER>) => selectGamePage(games, { ...NO_FILTER, ...filter }, 0).games.map((game) => game.id);
    expect(idsFor({ result: "win" })).toEqual(["a", "b"]);
    expect(idsFor({ result: "win", timeClass: "rapid" })).toEqual(["b"]);
    expect(idsFor({ playerColor: "black" })).toEqual(["b", "c"]);
  });

  it("cherche l'adversaire sans tenir compte des majuscules ; une partie sans PGN n'est pas trouvée", () => {
    const games = [analysedGame({ id: "a", moves, playerColor: "black", timeline }), analysedGame({ id: "b", moves })];
    const found = selectGamePage(games, { ...NO_FILTER, opponent: " ADVERSAIRE " }, 0);
    expect(found.games.map((game) => game.id)).toEqual(["a"]);
  });
});

describe("opponentName", () => {
  it("lit l'autre joueur dans le PGN", () => {
    expect(opponentName(analysedGame({ playerColor: "black", timeline }))).toBe("adversaire-test");
  });
});

describe("isFiltering", () => {
  it("dit si un filtre est posé", () => {
    expect(isFiltering(NO_FILTER)).toBe(false);
    expect(isFiltering({ ...NO_FILTER, opponent: "  " })).toBe(false);
    expect(isFiltering({ ...NO_FILTER, result: "loss" })).toBe(true);
  });
});
