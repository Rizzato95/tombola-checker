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
  "Tombolino",
];

// Replaying the draw keeps awards consistent after undo, corrections and reloads.
export function scoreGame(
  { cards, draw, prizeFloor = 2 }: Game,
  eligibleFrom: number[] = [],
) {
  const wins: { name: string; index: number; card: number; row: number }[] = [];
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
    // Both final prizes require 15 hits. A Tombola on another player’s card
    // makes the first local full card eligible for Tombolino.
    const active = target === 6 && prizeFloor === 7 ? 7 : target;
    for (const [i, card] of cards.entries()) {
      const cell = card.indexOf(n);
      if (cell < 0) continue;
      const result = results[i];
      const row = Math.floor(cell / 9);
      result.hits[cell] = true;
      result.total++;
      result.rows[row]++;
      if (active >= prizes.length || index < (eligibleFrom[i] ?? 0)) continue;
      if (active >= 6 ? result.total !== 15 : result.rows[row] !== active)
        continue;
      awarded = true;
      wins.push({ name: prizes[active], index, card: i, row: row + 1 });
      if (index === draw.length - 1 && active >= prizeFloor) {
        result.award = { name: prizes[active], row: row + 1 };
        result.win =
          active >= 6
            ? prizes[active] + "!"
            : prizes[active] + " alla riga " + (row + 1);
      }
    }
    // Advance only after checking every card for ties on this draw.
    if (awarded) target = active + 1;
  }
  // Local wins and prizes claimed elsewhere both determine the next award.
  const nextLevel = Math.max(target, prizeFloor);
  return {
    results,
    wins,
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
  if (
    !Number.isInteger(g.prizeFloor) ||
    g.prizeFloor < 2 ||
    g.prizeFloor >= prizes.length
  )
    delete g.prizeFloor;
  return g;
}

export function toggleDraw(draw: number[], n: number) {
  if (!validNumber(n)) return;
  const index = draw.indexOf(n);
  if (index === -1) draw.push(n);
  else draw.splice(index, 1);
}

type Result = ReturnType<typeof scoreGame>["results"][number];

// Completed cards cannot also win Tombolino on a later draw.
export function distanceToPrize(
  result: Pick<Result, "rows" | "total">,
  level: number,
) {
  if (level >= prizes.length || result.total === 15) return Infinity;
  return level < 6 ? level - Math.max(...result.rows) : 15 - result.total;
}

// Sort the previous display order stably. Card indices remain the source of identity.
export function rankedCards(
  results: ReturnType<typeof scoreGame>["results"],
  previous: number[] = [],
  level = prizes.length,
  smart = true,
) {
  const order = new Set<number>();
  if (Array.isArray(previous)) {
    for (const i of previous) {
      if (Number.isInteger(i) && i >= 0 && i < results.length) order.add(i);
    }
  }
  results.forEach((_, i) => order.add(i));
  return Array.from(order, (i) => {
    const r = results[i];
    const distance = distanceToPrize(r, level);
    const rank = smart && level < prizes.length ? distance : -r.total;
    return { r, i, distance, rank };
  }).sort((a, b) => (a.rank === b.rank ? 0 : a.rank - b.rank));
}
