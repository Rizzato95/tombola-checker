<script setup lang="ts">
import { isId, type Action, type Snapshot } from "../shared/room";
import { Share2, X, Copy } from "@lucide/vue";
const solo = ref(location.hash === "#solo");
const state = shallowRef<Snapshot>();
const code = ref(""),
  caller = ref(""),
  secret = ref(""),
  busy = ref(false),
  error = ref(""),
  offline = ref(false);
const invite = ref<HTMLDialogElement>(),
  copied = ref("");
const link = computed(() => location.origin + "/#room/" + code.value);
const privateLink = computed(() => link.value + "/" + secret.value);
let timer: ReturnType<typeof setTimeout>,
  member = "";
function identity(id: string) {
  const key = "tombola.member." + id;
  let token = localStorage.getItem(key);
  if (!isId(token)) {
    token = crypto.randomUUID().replaceAll("-", "");
    localStorage.setItem(key, token);
  }
  return token;
}
class RoomError extends Error {}
async function post(data: object) {
  const response = await fetch("/.netlify/functions/room", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10000),
  });
  const result = await response.json();
  if (!response.ok)
    throw new RoomError(
      typeof result === "string" ? result : "Servizio non disponibile.",
    );
  return result;
}
async function sync(action: Action = { op: "read" }) {
  const read = action.op === "read";
  if (!read && busy.value) return false;
  if (!read) {
    busy.value = true;
    error.value = "";
  }
  try {
    const result: Snapshot | null = await post({
      ...action,
      code: code.value,
      key: caller.value || member,
      host: !!caller.value,
      revision: state.value?.revision,
    });
    if (result && (!state.value || state.value.revision < result.revision))
      state.value = result;
    offline.value = false;
    return true;
  } catch (e) {
    if (e instanceof RoomError) {
      error.value = e.message;
      if (read) offline.value = true;
    } else {
      offline.value = true;
      if (!read || !state.value)
        error.value = "Connessione non riuscita. Riprova.";
    }
    return false;
  } finally {
    if (!read) busy.value = false;
  }
}
async function poll() {
  clearTimeout(timer);
  if (
    !document.hidden &&
    !busy.value &&
    state.value &&
    Date.now() >= state.value.expires
  ) {
    offline.value = true;
    error.value = "Partita scaduta. Torna al menu dalle impostazioni.";
    return;
  }
  if (!document.hidden && !busy.value) await sync();
  clearTimeout(timer);
  timer = setTimeout(poll, offline.value ? 5000 : 2000);
}
function resume() {
  if (!document.hidden && state.value) void poll();
}
function leave() {
  history.replaceState(null, "", location.pathname);
  location.reload();
}
function openSolo() {
  history.replaceState(null, "", "#solo");
  solo.value = true;
}
async function join(input: string, created = false) {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    error.value = "Incolla il link completo della partita.";
    return;
  }
  const [route, id, token, extra] = url.hash.split("/");
  if (
    url.origin !== location.origin ||
    route !== "#room" ||
    !isId(id) ||
    extra !== undefined ||
    (token !== undefined && !isId(token))
  ) {
    error.value = "Link della partita non valido.";
    return;
  }
  code.value = id;
  caller.value = token || "";
  try {
    member = identity(id);
    secret.value = token || localStorage.getItem("tombola.invite." + id) || "";
  } catch {
    error.value =
      "Abilita il salvataggio dei dati del sito per giocare online.";
    return;
  }
  busy.value = true;
  error.value = "";
  const ok = await sync();
  busy.value = false;
  if (!ok) return;
  history.replaceState(null, "", url.hash);
  timer = setTimeout(poll, 2000);
  await nextTick();
  if (created) invite.value?.showModal();
}
async function create(host: boolean) {
  busy.value = true;
  error.value = "";
  try {
    const key = identity("creator");
    const result = await post({ op: "create", key });
    code.value = result.code;
    secret.value = result.caller;
    localStorage.setItem("tombola.invite." + code.value, secret.value);
    await join(host ? privateLink.value : link.value, true);
  } catch {
    error.value =
      "Impossibile creare la partita. Controlla la connessione e riprova.";
  } finally {
    busy.value = false;
  }
}
async function share(url: string, copy = false) {
  copied.value = "";
  try {
    if (!copy && navigator.share)
      await navigator.share({ title: "Tombola Checker", url });
    else {
      await navigator.clipboard.writeText(url);
      copied.value = url;
    }
  } catch (e) {
    if ((e as Error).name !== "AbortError") window.prompt("Copia il link", url);
  }
}
function reload() {
  location.reload();
}
onMounted(() => {
  if (location.hash.startsWith("#room/")) void join(location.href);
  document.addEventListener("visibilitychange", resume);
  window.addEventListener("hashchange", reload);
});
onUnmounted(() => {
  clearTimeout(timer);
  document.removeEventListener("visibilitychange", resume);
  window.removeEventListener("hashchange", reload);
});
</script>
<template>
  <GameLobby
    v-if="!solo && !state"
    :busy="busy"
    :error="error"
    @clear="error = ''"
    @solo="openSolo"
    @create="create"
    @join="join"
  />
  <template v-else>
    <dialog ref="invite" class="settings" aria-label="Inviti">
      <div>
        <div class="top">
          <h2>Invita al tavolo</h2>
          <button aria-label="Chiudi inviti" @click="invite?.close()">
            <X />
          </button>
        </div>
        <p>La partita dura 24 ore. Chi ha il link può entrare.</p>
        <div
          v-for="url in secret ? [link, privateLink] : [link]"
          :key="url"
          class="share"
        >
          <b>{{
            url === link ? "Link giocatori" : "Link riservato al tomboliere"
          }}</b>
          <p v-if="url !== link">
            Invialo solo a chi deve gestire le estrazioni. Chiunque lo riceve
            può modificare la partita.
          </p>
          <div class="bar">
            <button class="primary" @click="share(url)">
              <Share2 />Condividi</button
            ><button @click="share(url, true)">
              <Copy />{{ copied === url ? "Copiato" : "Copia" }}
            </button>
          </div>
        </div>
      </div>
    </dialog>
    <GameTable
      :room="state"
      :host="!!caller && !solo"
      :send="sync"
      :busy="busy"
      :offline="offline"
      :issue="solo ? '' : error"
      @leave="leave"
      @invite="invite?.showModal()"
    />
  </template>
</template>
<style scoped>
.share {
  border-top: 1px solid var(--line);
  padding: 16px 0 4px;
}
.share p {
  font-size: 14px;
}
</style>
