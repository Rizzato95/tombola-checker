import { problem, validNumber, scoreGame, type Card } from "../app/lib/game";
export type Room = {
  caller: string;
  expires: number;
  revision: number;
  draw: number[];
  players: { key: string; cards: Card[]; start: number[] }[];
};
export type Action =
  | { op: "read" | "undo" | "reset" | "create" }
  | { op: "draw"; n: number }
  | { op: "cards"; cards: Card[] }
  | { op: "remove"; index: number };
export const isId = (s: unknown): s is string =>
  typeof s === "string" && /^[a-f0-9]{32}$/.test(s);
export function snapshot(room: Room, key: string) {
  const players = room.players;
  const mine = players.findIndex((p) => p.key === key);
  const entries = players.flatMap((p, player) =>
    p.cards.map((card, i) => ({ player, card, i, start: p.start[i] })),
  );
  const round = scoreGame(
    { cards: entries.map((x) => x.card), draw: room.draw },
    entries.map((x) => x.start),
  );
  const awards = round.wins.map(({ card, ...award }) => ({
    ...award,
    player: entries[card].player + 1,
    card: entries[card].i + 1,
  }));
  return {
    revision: room.revision,
    expires: room.expires,
    draw: room.draw,
    player: mine + 1,
    count: entries.length,
    cards: players[mine]?.cards ?? [],
    awards,
    round: {
      ...round,
      wins: [],
      results: round.results.filter((_, i) => entries[i].player === mine),
    },
  };
}
export type Snapshot = ReturnType<typeof snapshot>;
export function change(room: Room, key: string, action: Action) {
  const { draw, players } = room;
  const mine = players.find((p) => p.key === key);
  if (action.op === "cards") {
    const cards = action.cards;
    if (
      !Array.isArray(cards) ||
      !cards.length ||
      cards.length + (mine?.cards.length ?? 0) > 24 ||
      cards.some((c) => !Array.isArray(c) || problem(c))
    )
      return "Controlla le cartelle. Massimo 24 per giocatore.";
    if (
      players.reduce((n, p) => n + p.cards.length, 0) + cards.length > 300 ||
      (!mine && players.length >= 100)
    )
      return "Partita piena.";
    const player = mine ?? { key, cards: [] as Card[], start: [] as number[] };
    if (!mine) players.push(player);
    player.cards.push(...cards);
    player.start.push(...cards.map(() => draw.length));
  } else if (action.op === "remove") {
    if (
      draw.length ||
      !mine ||
      !Number.isInteger(action.index) ||
      !mine.cards[action.index]
    )
      return "Puoi rimuovere cartelle solo prima della prima estrazione.";
    mine.cards.splice(action.index, 1);
    mine.start.splice(action.index, 1);
  } else {
    if (key !== room.caller)
      return "Solo il tomboliere può modificare le estrazioni.";
    if (
      action.op === "draw" &&
      validNumber(action.n) &&
      !draw.includes(action.n)
    )
      draw.push(action.n);
    else if (action.op === "undo" && draw.length) draw.pop();
    else if (action.op === "reset") draw.length = 0;
    else return "Estrazione non valida o già presente.";
    for (const p of players)
      p.start = p.start.map((n) => Math.min(n, draw.length));
  }
  room.revision++;
}
