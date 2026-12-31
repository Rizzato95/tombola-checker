export type Card = number[];
export interface Game {
  cards: Card[];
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
export const prizes = ["", "", "Ambo", "Terna", "Quaterna", "Cinquina"];
export function score(card: Card, draw: number[]) {
  const hits = card.map((n) => !!n && draw.includes(n));
  const rows = [0, 1, 2].map(
    (r) => hits.slice(9 * r, 9 * r + 9).filter(Boolean).length,
  );
  const total = hits.filter(Boolean).length;
  const row = Math.floor(card.indexOf(draw.at(-1) ?? -1) / 9);
  const win =
    row < 0
      ? ""
      : total === 15
        ? "Tombola!"
        : rows[row] >= 2
          ? prizes[rows[row]] + " alla riga " + (row + 1)
          : "";
  return { hits, rows, total, win };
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
  return g;
}

export function toggleDraw(draw: number[], n: number) {
  if (!validNumber(n)) return;
  const index = draw.indexOf(n);
  if (index === -1) draw.push(n);
  else draw.splice(index, 1);
}
