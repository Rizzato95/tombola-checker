import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { change, isId, snapshot, type Room } from "../../shared/room";
const id = () => randomUUID().replaceAll("-", "");
function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export default async function handle(request: Request) {
  if (
    request.method !== "POST" ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return reply("Richiesta non valida", 400);
  const raw = await request.text();
  if (raw.length > 6000) return reply("Richiesta troppo grande", 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply("Richiesta non valida", 400);
  }
  if (!isId(body?.key)) return reply("Accesso non valido", 403);
  const store = getStore({ name: "tombola-rooms", consistency: "strong" });
  if (body.op === "create") {
    const code = id();
    const room: Room = {
      caller: id(),
      expires: Date.now() + 86400000,
      draw: [],
      players: [],
      revision: 0,
    };
    const { modified } = await store.setJSON(code, room, {
      onlyIfNew: true,
      metadata: { expires: room.expires },
    });
    if (!modified) return reply("Riprova a creare la partita.", 409);
    return reply({ code, caller: room.caller });
  }
  if (!isId(body.code)) return reply("Link non valido", 400);
  for (let attempt = 0; attempt < 4; attempt++) {
    const item = await store.getWithMetadata(body.code, { type: "json" });
    if (!item || item.data.expires <= Date.now())
      return reply("Partita scaduta o inesistente.", 404);
    const room: Room = item.data;
    if (body.host && body.key !== room.caller)
      return reply("Link del tomboliere non valido.", 403);
    if (body.op === "read") {
      if (room.revision === body.revision) return reply(null);
      return reply(snapshot(room, body.key));
    }
    if (
      ["undo", "reset", "remove"].includes(body.op) &&
      room.revision !== body.revision
    )
      return reply("La partita è cambiata. Riprova.", 409);
    const error = change(room, body.key, body);
    if (error) return reply(error, body.key !== room.caller ? 403 : 400);
    const result = await store.setJSON(body.code, room, {
      onlyIfMatch: item.etag,
      metadata: { expires: room.expires },
    });
    if (result.modified) return reply(snapshot(room, body.key));
  }
  return reply("Partita in aggiornamento. Riprova.", 409);
}
