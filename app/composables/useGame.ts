import {
  prizes,
  rankedCards,
  restore,
  scoreGame,
  toggleDraw,
  validNumber,
  type Game,
} from "../lib/game";
import type { Snapshot } from "../../shared/room";
export function useGame(
  smart: Ref<boolean>,
  remote: () => Snapshot | undefined = () => undefined,
) {
  const game = reactive<Game>({ cards: [], draw: [] }),
    warning = ref(""),
    error = ref("");
  if (remote())
    watch(
      remote,
      (s) => {
        if (s) {
          game.cards = s.cards;
          game.draw = s.draw;
        }
      },
      { immediate: true, flush: "sync" },
    );
  onMounted(() => {
    if (remote()) return;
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
  const round = computed(() => remote()?.round ?? scoreGame(game));
  const results = computed(() => round.value.results);
  const ordered = computed(() =>
    rankedCards(results.value, game.order, round.value.nextLevel, smart.value),
  );
  // Persist the order with the draw, including ties after an undo.
  watch([results, smart], () => {
    game.order = ordered.value.map(({ i }) => i);
  });
  const nextPrize = computed(() => round.value.nextPrize);
  const availablePrizes = computed(() => prizes.slice(round.value.localLevel));
  function choosePrize(name: string) {
    if (!availablePrizes.value.includes(name)) return;
    const level = prizes.indexOf(name);
    if (level === round.value.localLevel) delete game.prizeFloor;
    else game.prizeFloor = level;
  }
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
    if (
      confirm(
        "Azzerare gli estratti e ripartire dall’ambo mantenendo le cartelle?",
      )
    ) {
      delete game.prizeFloor;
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
    availablePrizes,
    choosePrize,
    warning,
    error,
    mark,
    toggle,
    reset,
    remove,
  };
}
