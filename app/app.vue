<script setup lang="ts">
const {
  game,
  results,
  nextPrize,
  warning,
  error,
  mark,
  toggle,
  reset,
  remove,
} = useGame();
const next = ref("");
const winners = ref<number[]>([]);

// Register after useGame restores the saved round, so reloads never replay the show.
onMounted(() => {
  watch(
    [nextPrize, () => game.draw.length, () => game.cards.length],
    ([prize, count, cards], [previous, oldCount, oldCards]) => {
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
    <TombolaCelebration
      v-if="winners.length"
      :winners="winners"
      @finish="winners = []"
    />
    <small>● &nbsp; TOMBOLA CHECKER</small>
    <h1>Le mie cartelle</h1>
    <p v-if="warning" role="alert">{{ warning }}</p>
    <CardImporter @save="(cards) => game.cards.push(...cards)" />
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
      <p id="past">
        {{
          game.draw.length
            ? "Estratti (" +
              game.draw.length +
              ") · " +
              game.draw.slice().reverse().join(" · ")
            : "Nessun numero estratto"
        }}
      </p>
      <div aria-live="polite">
        <p v-if="game.cards.length">
          <strong>{{
            nextPrize ? "Prossimo premio · " + nextPrize : "Partita conclusa"
          }}</strong>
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
      <button :disabled="!game.draw.length" @click="reset">
        Azzera estrazioni
      </button>
    </div>
    <p v-if="game.cards.length">
      Tocca un numero per segnarlo. Toccalo di nuovo per rimuoverlo da tutte le
      cartelle.
    </p>
    <article v-for="(r, i) in results" :key="i">
      <div class="top">
        <b>Cartella {{ i + 1 }}</b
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
      <small
        >{{ r.total }}/15 ·
        {{
          r.rows.map((n, j) => "R" + (j + 1) + " " + n + "/5").join(" · ")
        }}</small
      >
    </article>
  </main>
</template>
