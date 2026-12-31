export type Card = number[];
export interface Game {
  cards: Card[];
  order?: number[];
  prizeFloor?: number;
  draw: number[];
}
export const blank = (): Card => Array(27).fill(0);
export const col = (n: number) => Math.min(8, Math.floor(n / 10));
export const validNumber = (n: number) =>
  Number.isInteger(n) && n >= 1 && n <= 90;
export function invalidCell(card: Card, i: number) {
  const n = card[i];
  return (
    n !== 0 &&
    (!validNumber(n) ||
      col(n) !== i % 9 ||
      card.indexOf(n) !== card.lastIndexOf(n))
  );
}
export function problem(card: Card) {
  if (card.length !== 27 || card.some((_, i) => invalidCell(card, i)))
    return "Controlla decine e numeri duplicati.";
  for (let r = 0; r < 3; r++)
    if (card.slice(r * 9, r * 9 + 9).filter(Boolean).length !== 5)
      return "Servono 5 numeri nella riga " + (r + 1) + ".";
  return "";
}
export const prizes = [
  "",
  "",
  "Ambo",
  "Terna",
  "Quaterna",
  "Cinquina",
  "Tombola",
];

// Replaying the draw keeps awards consistent after undo, corrections and reloads.
export function scoreGame({ cards, draw, prizeFloor = 2 }: Game) {
  const results = cards.map(() => ({
    hits: Array<boolean>(27).fill(false),
    rows: [0, 0, 0],
    total: 0,
    win: "",
    award: null as { name: string; row: number } | null,
  }));
  let target = 2;
  for (const [index, n] of draw.entries()) {
    let awarded = false;
    for (const [i, card] of cards.entries()) {
      const cell = card.indexOf(n);
      if (cell < 0) continue;
      const result = results[i];
      const row = Math.floor(cell / 9);
      result.hits[cell] = true;
      result.total++;
      result.rows[row]++;
      const reached = result.total === 15 ? 6 : result.rows[row];
      if (reached !== target) continue;
      awarded = true;
      if (
        index === draw.length - 1 &&
        reached === Math.max(target, prizeFloor)
      ) {
        result.award = { name: prizes[reached], row: row + 1 };
        result.win =
          target === 6
            ? "Tombola!"
            : prizes[target] + " alla riga " + (row + 1);
      }
    }
    // Advance only after checking every card for ties on this draw.
    if (awarded) target++;
  }
  // Local wins and prizes claimed elsewhere both determine the next award.
  const nextLevel = Math.max(target, prizeFloor);
  return {
    results,
    localLevel: target,
    nextLevel,
    nextPrize: prizes[nextLevel] ?? null,
  };
}

// A change of target alone is never a win. Only celebrate the active prize.
export function winningLines(
  results: ReturnType<typeof scoreGame>["results"],
  active: string,
) {
  return results.flatMap(({ award }, i) =>
    award?.name === active
      ? ["Cartella " + (i + 1) + " · Riga " + award.row]
      : [],
  );
}

export function restore(raw: string): Game {
  const g = JSON.parse(raw);
  if (
    !Array.isArray(g?.cards) ||
    !g.cards.every((c: Card) => Array.isArray(c) && !problem(c)) ||
    !Array.isArray(g.draw) ||
    !g.draw.every(validNumber) ||
    new Set(g.draw).size !== g.draw.length
  )
    throw Error("Partita non valida");
  if (!Number.isInteger(g.prizeFloor) || g.prizeFloor < 2 || g.prizeFloor > 6)
    delete g.prizeFloor;
  return g;
}

export function toggleDraw(draw: number[], n: number) {
  if (!validNumber(n)) return;
  const index = draw.indexOf(n);
  if (index === -1) draw.push(n);
  else draw.splice(index, 1);
}

// Sort the previous display order stably. Card indices remain the source of identity.
export function rankedCards(
  results: ReturnType<typeof scoreGame>["results"],
  previous: number[] = [],
) {
  const order = new Set<number>();
  if (Array.isArray(previous)) {
    for (const i of previous) {
      if (Number.isInteger(i) && i >= 0 && i < results.length) order.add(i);
    }
  }
  results.forEach((_, i) => order.add(i));
  return Array.from(order, (i) => ({ r: results[i], i })).sort(
    (a, b) => b.r.total - a.r.total,
  );
}
