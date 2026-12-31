import { describe, expect, it } from "vitest";
import {
  blank,
  col,
  problem,
  rankedCards,
  restore,
  scoreGame,
  type Card,
  toggleDraw,
} from "../app/lib/game";
function score(card: Card, draw: number[]) {
  return scoreGame({ cards: [card], draw }).results[0]!;
}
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

describe("Premi condivisi", () => {
  const other = card.map((n) =>
    n === 0
      ? 0
      : n === 90
        ? 89
        : n === 19
          ? 18
          : n === 49
            ? 48
            : n === 69
              ? 68
              : n + 1,
  );
  const cards = [card, other];
  const round = (draw: number[]) => scoreGame({ cards, draw });
  it("dopo la quaterna ignora ambo, terna e quaterna su altre cartelle", () => {
    expect(problem(other)).toBe("");
    const draw = [3, 22, 41, 63];
    for (const n of [4, 23, 42, 64]) {
      draw.push(n);
      expect(round(draw).results.map((r) => r.win)).toEqual(["", ""]);
      expect(round(draw).nextPrize).toBe("Cinquina");
    }
    expect(round([...draw, 83]).results[1].win).toContain("Cinquina");
  });
  it("accetta i pari merito sulla stessa estrazione", () => {
    const tied = scoreGame({ cards: [card, card], draw: [3, 22] });
    expect(tied.results.map((r) => r.win)).toEqual([
      "Ambo alla riga 1",
      "Ambo alla riga 1",
    ]);
    expect(tied.nextPrize).toBe("Terna");
  });
  it("ricalcola dopo una correzione e riparte da ambo dopo il reset", () => {
    const draw = [3, 22, 41, 63];
    toggleDraw(draw, 22);
    expect(round(draw).nextPrize).toBe("Quaterna");
    expect(round([]).nextPrize).toBe("Ambo");
  });
  it("dopo la cinquina aspetta la tombola e non premia una seconda tombola", () => {
    expect(round(numbers.slice(0, 10)).nextPrize).toBe("Tombola");
    expect(round(numbers.slice(0, 10)).results[0].win).toBe("");
    expect(round(numbers).nextPrize).toBeNull();
    const all = [...new Set([...numbers, ...other.filter(Boolean)])];
    expect(round(all).results[1].win).toBe("");
  });
});

it("ordina per numeri segnati senza cambiare identità, anche dopo annullamento e reset", () => {
  const second = card.map((n) => (n === 3 ? 4 : n));
  const cards = [card, second];
  const draw = [4, 22];
  const order = () =>
    rankedCards(scoreGame({ cards, draw }).results).map((x) => x.i);
  expect(order()).toEqual([1, 0]);
  toggleDraw(draw, 4);
  expect(order()).toEqual([0, 1]);
  toggleDraw(draw, 3);
  expect(order()).toEqual([0, 1]);
  draw.length = 0;
  expect(order()).toEqual([0, 1]);
  expect(cards[0]).toBe(card);
});
