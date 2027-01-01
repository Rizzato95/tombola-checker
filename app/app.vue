<script setup lang="ts">
import {
  Plus,
  X,
  SlidersHorizontal,
  Maximize,
  Minimize,
  Undo2,
  ChevronDown,
  Trophy,
  Trash2,
  Keyboard,
  RotateCcw,
} from "@lucide/vue";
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
  window.scrollTo(0, 0);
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
    <header class="mast" v-if="!compact">
      <h1>
        <svg viewBox="0 0 36 36" width="32" aria-hidden="true">
          <circle cx="18" cy="18" r="17" fill="var(--blue)" />
          <path
            d="M9 17l6 7L28 10"
            stroke="white"
            fill="none"
            stroke-width="4"
          />
          <circle
            cx="29"
            cy="27"
            r="6"
            fill="var(--orange)"
            stroke="var(--paper)"
            stroke-width="2"
          /></svg
        >Tombola<span>Checker</span>
      </h1>
      <button
        v-if="game.cards.length"
        @click="adding = !adding"
        :aria-label="adding ? 'Torna alla partita' : 'Aggiungi cartelle'"
      >
        <X v-if="adding" /><Plus v-else />
      </button>
      <button
        v-if="game.cards.length && !adding"
        aria-label="Schermo intero"
        @click="switchMode"
      >
        <Maximize />
      </button>
      <button aria-label="Impostazioni partita" @click="settings?.showModal()">
        <SlidersHorizontal />
      </button>
    </header>
    <p v-if="warning" role="alert">{{ warning }}</p>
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
            <X />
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
        <p v-if="!canVibrate">Vibrazione non disponibile in questo browser.</p>
        <p v-if="!canSound">Audio non disponibile in questo browser.</p>

        <button
          v-if="!game.cards.length"
          @click="
            manual = true;
            settings?.close();
          "
        >
          Segna numeri senza cartelle
        </button>
        <button
          class="danger"
          :disabled="!game.draw.length && !game.prizeFloor"
          @click="
            reset();
            settings?.close();
          "
        >
          <RotateCcw /> Azzera estrazioni
        </button>
      </div>
    </dialog>

    <section
      class="controls"
      v-if="!adding && (game.cards.length || manual || game.draw.length)"
    >
      <div id="past">
        <DrawBoard :draw="game.draw" />
        <strong>{{ game.draw.length }}<span>/90</span></strong>
        <div
          ref="historyStrip"
          class="history-strip"
          tabindex="0"
          role="region"
          aria-label="Estratti dal più recente al meno recente"
        >
          <span v-for="n in game.draw.slice().reverse()" :key="n">{{ n }}</span>

          <small v-if="!game.draw.length">Nessun estratto</small>
        </div>
        <button
          :disabled="!game.draw.length"
          @click="undo"
          aria-label="Annulla ultimo"
        >
          <Undo2 />
        </button>
        <button
          v-if="compact"
          aria-label="Esci da schermo intero"
          @click="switchMode"
        >
          <Minimize />
        </button>
      </div>
      <div class="tools">
        <div class="prize-line" aria-live="polite">
          <Trophy /><span v-if="game.cards.length">{{
            nextPrize ? "Prossimo premio" : "Partita conclusa"
          }}</span>
          <span v-else>Estrazioni</span>
          <strong v-if="game.cards.length && nextPrize">{{ nextPrize }}</strong>
          <label
            v-if="game.cards.length && nextPrize && availablePrizes.length > 1"
            class="prize-picker"
          >
            <ChevronDown />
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
        </div>
        <button
          v-if="compact"
          aria-label="Impostazioni partita"
          @click="settings?.showModal()"
        >
          <SlidersHorizontal />
        </button>
        <button
          aria-label="Inserimento manuale"
          :aria-expanded="manual"
          @click="
            manual = !manual;
            error = '';
          "
        >
          <Keyboard />
        </button>
      </div>
      <form v-show="manual" class="bar" @submit.prevent="submit">
        <input
          v-model="next"
          inputmode="numeric"
          placeholder="1–90"
          maxlength="2"
          aria-label="Numero estratto"
          required
        />
        <button class="primary">Segna</button>
      </form>
      <p v-if="error" role="alert">{{ error }}</p>
    </section>
    <div v-show="adding || !game.cards.length">
      <CardImporter @save="addCards" />
    </div>
    <section v-show="!adding && game.cards.length" aria-label="Le mie cartelle">
      <div class="announcer" role="status">
        <template v-for="(r, i) in results" :key="i"
          ><span v-if="r.win"
            >Cartella {{ i + 1 }}, {{ r.win }}.
          </span></template
        >
      </div>
      <div class="tickets">
        <article
          v-for="{ r, i, distance } in ordered"
          :key="i"
          class="ticket"
          :data-gap="r.total && distance <= 5 ? distance : undefined"
        >
          <div class="ticket-head">
            <b>Cartella {{ String(i + 1).padStart(2, "0") }}</b>
            <strong>{{ r.total }}<span>/15</span></strong>
            <small v-if="r.win">{{ r.win }}</small>
            <small
              v-else-if="!compact"
              :aria-label="'Numeri per riga ' + r.rows.join(', ')"
              >{{ r.rows.map((n) => n + "/5").join(" · ") }}</small
            >
            <button
              v-if="!compact"
              :aria-label="'Rimuovi cartella ' + (i + 1)"
              @click="remove(i)"
            >
              <Trash2 />
            </button>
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
        </article>
      </div>
    </section>
  </main>
</template>
