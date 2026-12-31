import {
  rankedCards,
  restore,
  scoreGame,
  toggleDraw,
  validNumber,
  type Game,
} from "../lib/game";
export function useGame() {
  const game = reactive<Game>({ cards: [], draw: [] }),
    warning = ref(""),
    error = ref("");
  onMounted(() => {
    try {
      const raw = localStorage.getItem("tombola03");
      if (raw) Object.assign(game, restore(raw));
      watch(game, () => {
        try {
          localStorage.setItem("tombola03", JSON.stringify(game));
        } catch {
          warning.value = "Salvataggio locale non disponibile.";
        }
      });
    } catch {
      warning.value =
        "Partita non recuperabile. Salvataggio disattivato per proteggere i dati.";
    }
  });
  const round = computed(() => scoreGame(game));
  const results = computed(() => round.value.results);
  const ordered = computed(() => rankedCards(results.value, game.order));
  // Persist the order with the draw, including ties after an undo.
  watch(results, () => {
    game.order = ordered.value.map(({ i }) => i);
  });
  const nextPrize = computed(() => round.value.nextPrize);
  function mark(n: number) {
    if (!validNumber(n)) error.value = "Inserisci un numero da 1 a 90.";
    else if (game.draw.includes(n)) error.value = n + " è già uscito.";
    else {
      game.draw.push(n);
      error.value = "";
    }
  }
  function toggle(n: number) {
    toggleDraw(game.draw, n);
    error.value = "";
  }
  function reset() {
    if (confirm("Azzerare gli estratti mantenendo le cartelle?")) {
      game.order = [];
      game.draw = [];
      error.value = "";
    }
  }
  function remove(i: number) {
    if (!confirm("Rimuovere la cartella?")) return;
    game.order = ordered.value
      .filter((entry) => entry.i !== i)
      .map((entry) => (entry.i > i ? entry.i - 1 : entry.i));
    game.cards.splice(i, 1);
  }
  return {
    game,
    results,
    ordered,
    nextPrize,
    warning,
    error,
    mark,
    toggle,
    reset,
    remove,
  };
}
