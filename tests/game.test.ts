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
  winningLines,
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
  it("dopo la tombola assegna il tombolino alla cartella successiva", () => {
    expect(round(numbers.slice(0, 10)).nextPrize).toBe("Tombola");
    expect(round(numbers.slice(0, 10)).results[0].win).toBe("");
    expect(round(numbers).nextPrize).toBe("Tombolino");
    const all = [...new Set([...numbers, ...other.filter(Boolean)])];
    expect(round(all).results[1].win).toBe("Tombolino!");
    expect(round(all).nextPrize).toBeNull();
  });
});

it("mantiene la posizione al pareggio e cambia solo al sorpasso", () => {
  const second = card.map((n) => (n === 3 ? 4 : n === 22 ? 23 : n));
  const cards = [card, second];
  const draw: number[] = [];
  let previous: number[] = [];
  function tap(n: number) {
    toggleDraw(draw, n);
    previous = rankedCards(scoreGame({ cards, draw }).results, previous).map(
      (x) => x.i,
    );
    return previous;
  }
  expect(tap(4)).toEqual([1, 0]);
  expect(tap(3)).toEqual([1, 0]);
  expect(tap(41)).toEqual([1, 0]);
  expect(tap(22)).toEqual([0, 1]);
  expect(tap(23)).toEqual([0, 1]);
  expect(cards[0]).toBe(card);
});

it("conserva l'ordine dopo annullamento, salvataggio e aggiunta di una cartella", () => {
  const second = card.map((n) => (n === 3 ? 4 : n));
  const game = restore(
    JSON.stringify({ cards: [card, second], draw: [4, 22], order: [1, 0] }),
  );
  toggleDraw(game.draw, 4);
  game.cards.push(card);
  const results = scoreGame(game).results;
  expect(rankedCards(results, game.order).map((x) => x.i)).toEqual([1, 0, 2]);
  expect(rankedCards(results, []).map((x) => x.i)).toEqual([0, 1, 2]);
});

describe("Premi già assegnati ad altri giocatori", () => {
  it("ignora i premi fino alla quaterna, poi assegna cinquina e tombola", () => {
    const round = (n: number) =>
      scoreGame({ cards: [card], draw: numbers.slice(0, n), prizeFloor: 5 });
    for (const n of [0, 1, 2, 3, 4]) {
      expect(round(n).nextPrize).toBe("Cinquina");
      expect(round(n).results[0].win).toBe("");
    }
    expect(round(5).results[0].win).toContain("Cinquina");
    expect(round(5).nextPrize).toBe("Tombola");
    expect(round(15).results[0].win).toBe("Tombola!");
    expect(round(15).nextPrize).toBe("Tombolino");
  });
  it("mantiene la scelta al ripristino e dopo la correzione di un estratto", () => {
    const game = restore(
      JSON.stringify({
        cards: [card],
        draw: numbers.slice(0, 5),
        prizeFloor: 6,
      }),
    );
    expect(scoreGame(game).results[0].win).toBe("");
    game.draw.pop();
    expect(scoreGame(game).nextPrize).toBe("Tombola");
    expect(scoreGame(game).localLevel).toBe(5);
  });
});

it("anima solo la cinquina selezionata anche con più cartelle", () => {
  const cards = [card, card];
  const draw: number[] = [];
  for (const n of numbers.slice(0, 5)) {
    const before = scoreGame({ cards, draw, prizeFloor: 5 });
    draw.push(n);
    const after = scoreGame({ cards, draw, prizeFloor: 5 });
    expect(winningLines(after.results, before.nextPrize!)).toEqual(
      draw.length === 5 ? ["Cartella 1 · Riga 1", "Cartella 2 · Riga 1"] : [],
    );
  }
});
it("scarta una vincita precedente quando il premio attivo cambia", () => {
  for (const size of [2, 3, 4]) {
    const { results } = scoreGame({
      cards: [card],
      draw: numbers.slice(0, size),
    });
    expect(winningLines(results, "Cinquina")).toEqual([]);
  }
});

describe("Tombolino", () => {
  const second = card.map((n) => (n === 90 ? 89 : n));
  const third = card.map((n) => (n === 90 ? 88 : n));
  const round = (draw: number[]) =>
    scoreGame({ cards: [card, card, second, second, third], draw });
  it("assegna i pari merito nello stesso turno senza consumare il premio successivo", () => {
    const first = round(numbers);
    expect(first.results.map((r) => r.win)).toEqual([
      "Tombola!",
      "Tombola!",
      "",
      "",
      "",
    ]);
    expect(first.nextPrize).toBe("Tombolino");
    const next = round([...numbers, 89]);
    expect(next.results.map((r) => r.win)).toEqual([
      "",
      "",
      "Tombolino!",
      "Tombolino!",
      "",
    ]);
    expect(next.nextPrize).toBeNull();
    expect(round([...numbers, 89, 88]).results.every((r) => !r.win)).toBe(true);
  });
  it("se un altro giocatore ha fatto tombola, avvisa al primo completamento locale", () => {
    const game = restore(
      JSON.stringify({
        cards: [card],
        draw: numbers.slice(0, 14),
        prizeFloor: 7,
      }),
    );
    expect(scoreGame(game).nextPrize).toBe("Tombolino");
    game.draw.push(90);
    expect(scoreGame(game).results[0].win).toBe("Tombolino!");
    expect(scoreGame(game).nextPrize).toBeNull();
    toggleDraw(game.draw, 90);
    expect(scoreGame(game).nextPrize).toBe("Tombolino");
  });
});

describe("Ordine per premio", () => {
  const sample = (rows: number[]) => ({
    rows,
    total: rows.reduce((sum, n) => sum + n, 0),
    hits: [],
    win: "",
    award: null,
  });
  const results = [sample([3, 3, 3]), sample([4, 1, 1]), sample([4, 3, 1])];
  it("privilegia la riga migliore e conserva la parità", () => {
    const rank = rankedCards(results, [0, 2, 1], 5);
    expect(rank.map((x) => x.i)).toEqual([2, 1, 0]);
    expect(rank.map((x) => x.distance)).toEqual([1, 1, 2]);
  });
  it("usa il totale per tombola e consente di scegliere l'ordine classico", () => {
    expect(rankedCards(results, [], 6).map((x) => x.i)).toEqual([0, 2, 1]);
    expect(rankedCards(results, [], 5, false).map((x) => x.i)).toEqual([
      0, 2, 1,
    ]);
  });
  it("esclude dai candidati al tombolino le cartelle complete", () => {
    const rank = rankedCards([sample([5, 5, 5]), sample([5, 5, 4])], [], 7);
    expect(rank.map((x) => x.i)).toEqual([1, 0]);
    expect(rank.map((x) => x.distance)).toEqual([1, Infinity]);
  });
});
