<script setup lang="ts">
import { type Card, winningLines } from "./lib/game";
const { sound, haptics, smart, canVibrate, canSound, play } = useFeedback();
const { compact, manual, switchMode } = usePlayMode();
const settings = ref<HTMLDialogElement>();
const adding = ref(false);
const historyStrip = ref<HTMLElement>();

const {
  game,
  results,
  ordered,
  nextPrize,
  availablePrizes,
  choosePrize,
  warning,
  error,
  mark,
  toggle,
  reset,
  remove,
} = useGame(smart);
function record(n: number, fromCard = false) {
  const count = game.draw.length;
  const alreadyNear = new Set(
    ordered.value
      .filter((entry) => entry.distance === 1)
      .map((entry) => entry.i),
  );
  if (fromCard) toggle(n);
  else mark(n);
  if (game.draw.length === count) return;
  if (game.draw.length < count) return play("undo");
  const award = results.value.find((r) => r.award)?.award;
  if (award)
    return play(
      award.name === "Tombola" || award.name === "Tombolino" ? "full" : "win",
    );
  const near = ordered.value.some(
    ({ distance, i }) =>
      distance === 1 && !alreadyNear.has(i) && game.cards[i].includes(n),
  );
  play(near ? "near" : "mark");
}
function undo() {
  if (game.draw.length) record(game.draw[game.draw.length - 1], true);
}

function addCards(cards: Card[]) {
  game.cards.push(...cards);
  adding.value = false;
}
watch(
  () => game.draw.length,
  () => {
    const strip = historyStrip.value;
    if (strip) strip.scrollLeft = 0;
  },
  { flush: "post" },
);
const next = ref("");
const celebration = ref<{ name: string; winners: number[] } | null>(null);
const milestone = ref<{ name: string; count: number; lines: string[] } | null>(
  null,
);

// Register after useGame restores the saved round, so reloads never replay the show.
onMounted(() => {
  watch(
    [nextPrize, () => game.draw.length, () => game.cards.length],
    ([prize, count, cards], [previous, oldCount, oldCards]) => {
      milestone.value = null;
      celebration.value = null;
      if (
        cards !== oldCards ||
        count !== oldCount + 1 ||
        !previous ||
        prize === previous
      )
        return;
      if (previous === "Tombola" || previous === "Tombolino") {
        const winners = results.value.flatMap((r, i) =>
          r.award?.name === previous ? [i + 1] : [],
        );
        if (winners.length) celebration.value = { name: previous, winners };
        return;
      }
      const lines = winningLines(results.value, previous);
      if (lines.length) milestone.value = { name: previous, count, lines };
    },
  );
});
function submit() {
  record(/^\d{1,2}$/.test(next.value) ? Number(next.value) : 0);
  if (!error.value) next.value = "";
}
</script>
<template>
  <main :class="{ compact }">
    <PrizeToast
      v-if="milestone"
      :key="milestone.count"
      :name="milestone.name"
      :lines="milestone.lines"
      @finish="milestone = null"
    />
    <TombolaCelebration
      v-if="celebration"
      :key="celebration.name"
      v-bind="celebration"
      @finish="celebration = null"
    />
    <div v-show="!compact">
      <small>● &nbsp; TOMBOLA CHECKER</small>
      <div class="top heading">
        <h1>Le mie cartelle</h1>
        <button
          v-if="game.cards.length"
          :aria-expanded="adding"
          @click="adding = !adding"
        >
          {{ adding ? "Chiudi" : "+ Aggiungi" }}
        </button>
      </div>
      <p v-if="warning" role="alert">{{ warning }}</p>
      <div v-show="adding || !game.cards.length">
        <CardImporter @save="addCards" />
      </div>
    </div>
    <section class="controls">
      <div class="play-tools">
        <button
          class="primary"
          :disabled="!game.cards.length && !compact"
          :aria-pressed="compact"
          @click="switchMode"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path
              :d="
                compact
                  ? 'M7 2v5H2M13 2v5h5M7 18v-5H2M13 18v-5h5'
                  : 'M2 7V2h5M13 2h5v5M2 13v5h5M13 18h5v-5'
              "
            /></svg
          >{{ compact ? "Esci" : "Schermo intero" }}
        </button>
        <button
          v-if="compact"
          aria-label="Inserimento manuale"
          :aria-expanded="manual"
          @click="manual = !manual"
        >
          123
        </button>
        <button
          v-if="compact"
          :disabled="!game.draw.length"
          @click="undo"
          aria-label="Annulla ultimo"
        >
          ↶ Annulla
        </button>
        <button
          class="options"
          aria-label="Impostazioni partita"
          aria-haspopup="dialog"
          @click="settings?.showModal()"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M3 7h3m6 0h9M3 17h9m6 0h3" />
            <circle cx="9" cy="7" r="3" />
            <circle cx="15" cy="17" r="3" /></svg
          ><span v-if="!compact">Impostazioni</span>
        </button>
      </div>
      <dialog
        ref="settings"
        class="settings"
        aria-labelledby="prefs-title"
        @click.self="settings?.close()"
      >
        <div>
          <div class="top">
            <h2 id="prefs-title">Impostazioni</h2>
            <button aria-label="Chiudi impostazioni" @click="settings?.close()">
              ×
            </button>
          </div>
          <label
            >Ordina per<select v-model="smart">
              <option :value="true">Vicinanza al premio</option>
              <option :value="false">Numeri segnati</option>
            </select></label
          >
          <p>Più il verde è intenso, meno numeri mancano al prossimo premio.</p>
          <label
            >Suoni<input
              type="checkbox"
              v-model="sound"
              :disabled="!canSound"
              @change="sound && play('mark')"
          /></label>
          <label
            >Vibrazione<input
              type="checkbox"
              v-model="haptics"
              :disabled="!canVibrate"
              @change="haptics && play('mark')"
          /></label>
          <p v-if="!canVibrate">
            Vibrazione non disponibile in questo browser.
          </p>
          <p v-if="!canSound">Audio non disponibile in questo browser.</p>
        </div>
      </dialog>
      <form v-show="!compact || manual" class="bar" @submit.prevent="submit">
        <input
          v-model="next"
          inputmode="numeric"
          placeholder="1–90"
          maxlength="2"
          aria-label="Numero estratto"
          required
        />
        <button class="hot">Segna</button>
        <button
          v-if="!compact"
          type="button"
          :disabled="!game.draw.length"
          @click="undo"
        >
          Annulla ultimo
        </button>
      </form>
      <p v-if="error" role="alert">{{ error }}</p>
      <div id="past">
        <strong>Estratti ({{ game.draw.length }})</strong>
        <DrawBoard :draw="game.draw" />
        <div
          ref="historyStrip"
          class="history-strip"
          tabindex="0"
          role="region"
          aria-label="Estratti dal più recente al meno recente"
        >
          <span v-for="n in game.draw.slice().reverse()" :key="n">{{ n }}</span>
          <span v-if="!game.draw.length">—</span>
        </div>
      </div>
      <div aria-live="polite">
        <p v-if="game.cards.length" class="prize-line">
          <strong>{{
            nextPrize ? "Prossimo premio · " + nextPrize : "Partita conclusa"
          }}</strong>
          <label
            v-if="nextPrize && availablePrizes.length > 1"
            class="prize-picker"
          >
            Cambia <span aria-hidden="true">▾</span>
            <select
              aria-label="Cambia prossimo premio"
              :value="nextPrize"
              @change="choosePrize(($event.target as HTMLSelectElement).value)"
            >
              <option v-for="name in availablePrizes" :key="name" :value="name">
                {{ name }}
              </option>
            </select>
          </label>
        </p>
        <template v-if="!compact"
          ><template v-for="(r, i) in results" :key="i"
            ><p v-if="r.win" class="win">
              Cartella {{ i + 1 }} · {{ r.win }}
            </p></template
          >
        </template>
      </div>
    </section>
    <div v-if="!compact" class="top">
      <h2>Cartelle · {{ game.cards.length }}</h2>
      <button :disabled="!game.draw.length && !game.prizeFloor" @click="reset">
        Azzera estrazioni
      </button>
    </div>
    <p v-if="compact && !game.cards.length">
      Esci dalla modalità partita per aggiungere le cartelle.
    </p>
    <div class="tickets">
      <article
        v-for="{ r, i, distance } in ordered"
        :key="i"
        class="ticket"
        :data-gap="r.total && distance <= 5 ? distance : undefined"
      >
        <div class="top">
          <b>Cartella {{ i + 1 }} · {{ r.total }}/15</b
          ><button v-if="!compact" @click="remove(i)">Rimuovi</button>
        </div>
        <div class="grid">
          <template v-for="(n, k) in game.cards[i]" :key="k">
            <button
              v-if="n"
              type="button"
              :aria-pressed="r.hits[k]"
              :class="{ hit: r.hits[k] }"
              :aria-label="'Numero ' + n"
              @click="record(n, true)"
            >
              {{ n }}
            </button>
            <span v-else aria-hidden="true"></span>
          </template>
        </div>
        <small v-if="!compact">
          {{
            r.rows.map((n, j) => "R" + (j + 1) + " " + n + "/5").join(" · ")
          }}</small
        >
      </article>
    </div>
  </main>
</template>
