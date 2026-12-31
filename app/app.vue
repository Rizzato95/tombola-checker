<script setup lang="ts">
import { type Card } from "./lib/game";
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
} = useGame();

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
const winners = ref<number[]>([]);
const milestone = ref<{ name: string; count: number; lines: string[] } | null>(
  null,
);

// Register after useGame restores the saved round, so reloads never replay the show.
onMounted(() => {
  watch(
    [nextPrize, () => game.draw.length, () => game.cards.length],
    ([prize, count, cards], [previous, oldCount, oldCards]) => {
      if (cards !== oldCards || count < oldCount || prize !== previous) {
        milestone.value = null;
      }
      if (
        cards === oldCards &&
        count > oldCount &&
        previous &&
        prize &&
        prize !== previous
      ) {
        const last = game.draw[count - 1];
        const lines = results.value.flatMap((result, index) => {
          if (!result.win) return [];
          const row = Math.floor(game.cards[index].indexOf(last) / 9) + 1;
          return ["Cartella " + (index + 1) + " · Riga " + row];
        });
        if (lines.length) milestone.value = { name: previous, count, lines };
      }
      if (prize !== null || cards !== oldCards || count < oldCount) {
        winners.value = [];
      } else if (previous === "Tombola" && count > oldCount) {
        winners.value = results.value.flatMap((r, i) =>
          r.total === 15 ? [i + 1] : [],
        );
      }
    },
  );
});
function submit() {
  mark(/^\d{1,2}$/.test(next.value) ? Number(next.value) : 0);
  if (!error.value) next.value = "";
}
</script>
<template>
  <main>
    <PrizeToast
      v-if="milestone"
      :key="milestone.count"
      :name="milestone.name"
      :lines="milestone.lines"
      @finish="milestone = null"
    />
    <TombolaCelebration
      v-if="winners.length"
      :winners="winners"
      @finish="winners = []"
    />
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
    <section>
      <form class="bar" @submit.prevent="submit">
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
          type="button"
          :disabled="!game.draw.length"
          @click="
            game.draw.pop();
            error = '';
          "
        >
          Annulla ultimo
        </button>
      </form>
      <p v-if="error" role="alert">{{ error }}</p>
      <div id="past">
        <strong>Estratti ({{ game.draw.length }})</strong>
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
        <template v-for="(r, i) in results" :key="i"
          ><p v-if="r.win" class="win">
            Cartella {{ i + 1 }} · {{ r.win }}
          </p></template
        >
      </div>
    </section>
    <div class="top">
      <h2>Cartelle · {{ game.cards.length }}</h2>
      <button :disabled="!game.draw.length && !game.prizeFloor" @click="reset">
        Azzera estrazioni
      </button>
    </div>
    <article v-for="{ r, i } in ordered" :key="i">
      <div class="top">
        <b>Cartella {{ i + 1 }} · {{ r.total }}/15</b
        ><button @click="remove(i)">Rimuovi</button>
      </div>
      <div class="grid">
        <template v-for="(n, k) in game.cards[i]" :key="k">
          <button
            v-if="n"
            type="button"
            :aria-pressed="r.hits[k]"
            :class="{ hit: r.hits[k] }"
            :aria-label="'Numero ' + n"
            @click="toggle(n)"
          >
            {{ n }}
          </button>
          <span v-else aria-hidden="true"></span>
        </template>
      </div>
      <small>
        {{
          r.rows.map((n, j) => "R" + (j + 1) + " " + n + "/5").join(" · ")
        }}</small
      >
    </article>
  </main>
</template>
