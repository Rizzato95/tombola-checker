import { describe, expect, it } from "vitest";
import {
  blank,
  col,
  problem,
  restore,
  score,
  toggleDraw,
} from "../app/lib/game";
const numbers = [3, 22, 41, 63, 82, 14, 26, 34, 54, 74, 8, 19, 49, 69, 90];
const card = blank();
numbers.forEach((n, i) => (card[Math.floor(i / 5) * 9 + col(n)] = n));
describe("Cartelle e partita", () => {
  it("accetta il 90 nella nona colonna", () => expect(problem(card)).toBe(""));
  it("rifiuta duplicati, colonne errate e righe incomplete", () => {
    for (const value of [8, 12, 0, 91])
      expect(problem([value, ...card.slice(1)])).toBeTruthy();
  });
  it.each([
    [2, "Ambo"],
    [3, "Terna"],
    [4, "Quaterna"],
    [5, "Cinquina"],
    [15, "Tombola"],
  ] as const)("segnala il premio alla %iª estrazione", (n, name) =>
    expect(score(card, numbers.slice(0, n)).win).toContain(name),
  );
  it("non somma righe diverse e non ripete gli avvisi", () => {
    expect(score(card, [3, 14]).win).toBe("");
    expect(score(card, [3, 22, 77]).win).toBe("");
  });
  it("recupera le partite della versione precedente", () => {
    const game = { cards: [card], draw: [3, 14] };
    expect(restore(JSON.stringify(game))).toEqual(game);
    for (const draw of [[3, 3], [0], [91]])
      expect(() => restore(JSON.stringify({ ...game, draw }))).toThrow();
  });
});

it("rimuove un numero intermedio e ricalcola il premio", () => {
  const draw = [3, 22, 41];
  toggleDraw(draw, 22);
  expect(draw).toEqual([3, 41]);
  expect(score(card, draw).win).toContain("Ambo");
  toggleDraw(draw, 22);
  expect(draw).toEqual([3, 41, 22]);
  expect(score(card, draw).win).toContain("Terna");
});

it("un secondo tocco annulla il primo", () => {
  const draw: number[] = [];
  toggleDraw(draw, 90);
  toggleDraw(draw, 90);
  expect(draw).toEqual([]);
  expect(score(card, draw).total).toBe(0);
});
