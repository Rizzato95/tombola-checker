import { expect, test } from "vitest";
import { BlobsServer } from "@netlify/blobs/server";
import { setEnvironmentContext } from "@netlify/blobs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import handle from "../netlify/functions/room.mts";
import { change, snapshot, type Room } from "../shared/room";
const card = [
  3, 0, 22, 0, 41, 0, 63, 0, 82, 0, 14, 26, 34, 0, 54, 0, 74, 0, 8, 19, 0, 0,
  49, 0, 69, 0, 90,
];
function empty(): Room {
  return {
    caller: "host",
    revision: 0,
    expires: Date.now() + 1000,
    players: [],
    draw: [],
  };
}
test("same draw ties, undo and reset apply to all", () => {
  const r = empty();
  for (const key of ["a", "b"]) change(r, key, { op: "cards", cards: [card] });
  for (const n of [3, 22]) change(r, "host", { op: "draw", n });
  expect(snapshot(r, "a").awards.map((x) => x.player)).toEqual([1, 2]);
  expect(snapshot(r, "b").round.nextPrize).toBe("Terna");
  change(r, "host", { op: "undo" });
  expect(snapshot(r, "b").awards).toHaveLength(0);
  change(r, "host", { op: "reset" });
  expect(snapshot(r, "a").cards).toEqual([card]);
  expect(r.draw).toEqual([]);
});
test("late arrivals cannot take past prizes and other cards stay private", () => {
  const r = empty();
  for (const n of [3, 22]) change(r, "host", { op: "draw", n });
  change(r, "a", { op: "cards", cards: [card] });
  expect(snapshot(r, "a").awards).toHaveLength(0);
  expect(snapshot(r, "b").cards).toHaveLength(0);
  expect(change(r, "a", { op: "remove", index: 0 })).toBeTruthy();
});
test("players cannot draw, undo or reset", () => {
  const r = empty();
  change(r, "host", { op: "draw", n: 1 });
  for (const op of ["reset", "undo", "draw"] as const)
    expect(change(r, "guest", { op, n: 2 })).toBeTruthy();
  expect(r.draw).toEqual([1]);
});
test("function round trip with local Netlify Blobs", async () => {
  const directory = await mkdtemp(tmpdir() + "/rooms-");
  const server = new BlobsServer({ directory, token: "test" });
  try {
    const { port } = await server.start();
    const edgeURL = "http://localhost:" + port;
    setEnvironmentContext({
      edgeURL,
      uncachedEdgeURL: edgeURL,
      siteID: "test",
      token: "test",
    });
    const key = "a".repeat(32);
    const call = (action: object) =>
      handle(
        new Request("http://localhost/", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ key, ...action }),
        }),
      );
    const { caller, code } = await (await call({ op: "create" })).json();
    expect(code).toHaveLength(32);
    expect((await call({ op: "draw", code, n: 3 })).status).toBe(403);
    expect((await call({ op: "cards", code, cards: [card] })).status).toBe(200);
    for (const n of [3, 22])
      expect((await call({ key: caller, op: "draw", code, n })).status).toBe(
        200,
      );
    const result = await (await call({ op: "read", code })).json();
    expect(result.round.results[0].win).toContain("Ambo");
    expect(JSON.stringify(result)).not.toContain(caller);
  } finally {
    await server.stop();
    await rm(directory, { force: true, recursive: true });
  }
});
