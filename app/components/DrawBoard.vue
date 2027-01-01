<script setup lang="ts">
const props = defineProps<{ draw: number[] }>();
const rows = Array.from({ length: 9 }, (_, r) =>
  Array.from({ length: 10 }, (_, i) => 10 * r + i + 1),
);
const board = ref<HTMLDialogElement>();
const drawn = computed(() => new Set(props.draw));
const last = computed(() => props.draw.at(-1));
</script>
<template>
  <button
    type="button"
    class="open-board"
    aria-label="Apri tabellone"
    title="Tabellone"
    aria-haspopup="dialog"
    @click="board?.showModal()"
  >
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="4" />
      <path d="M2 9h20M2 15h20M9 2v20M15 2v20" />
    </svg>
  </button>
  <dialog
    ref="board"
    aria-labelledby="board-title"
    @click.self="board?.close()"
  >
    <div class="sheet">
      <header>
        <div>
          <h2 id="board-title">Tabellone</h2>
          <div>
            {{ draw.length }} estratti su 90 · {{ 90 - draw.length }} rimasti
          </div>
        </div>
        <button
          type="button"
          autofocus
          aria-label="Chiudi tabellone"
          @click="board?.close()"
        >
          ×
        </button>
      </header>
      <div class="numbers">
        <div v-for="(row, index) in rows" :key="index" class="number-row">
          <span v-for="n in row" :key="n">
            <b :class="{ drawn: drawn.has(n), last: last === n }">
              {{ n
              }}<span class="sr-only">{{
                last === n
                  ? " ultimo estratto"
                  : drawn.has(n)
                    ? " estratto"
                    : " da estrarre"
              }}</span>
            </b>
          </span>
        </div>
      </div>
      <footer>
        <span class="key">Estratti</span>
        <span v-if="last" class="key latest">Ultimo estratto · {{ last }}</span>
      </footer>
    </div>
  </dialog>
</template>
<style scoped>
.open-board,
header button {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  padding: 0;
  color: var(--blue);
}
header button {
  font-size: 25px;
  border-radius: 50%;
}
dialog {
  padding: 0;
  border: none;
  border-radius: 22px;
  width: min(550px, 96vw);
  max-width: 96vw;
  max-height: 92dvh;
  background: white;
  color: var(--ink);
  white-space: normal;
  box-shadow: 0 12px 64px #042c2740;
  overscroll-behavior: contain;
}
dialog::backdrop {
  background: #0f204aba;
}
:global(body:has(dialog[open])) {
  overflow: hidden;
}
.sheet {
  padding: clamp(10px, 3vw, 20px);
}
header,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  font-weight: 600;
}
h2 {
  font: 800 26px var(--font);
  margin: 0 0 4px;
}
.numbers {
  margin: 16px 0;
  display: grid;
  gap: 4px;
}
.number-row {
  display: grid;
  grid-template-columns: repeat(5, 1fr) 5px repeat(5, 1fr);
  gap: 3px;
}
.number-row:nth-child(3n + 4) {
  border-top: 1px solid var(--line);
  padding-top: 7px;
  margin-top: 3px;
}
.number-row > span:nth-child(6) {
  grid-column: 7;
}
.number-row > span {
  min-width: 0;
}
b {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  width: 100%;
  font-size: clamp(13px, 4vw, 20px);
  background: var(--paper);
  color: var(--muted);
  border-radius: 6px;
}
.drawn,
.key::before {
  background: var(--blue);
  color: white;
  border-radius: 50%;
}
.last,
.latest::before {
  background: var(--orange);
  color: var(--ink);
}
.last {
  box-shadow: 0 0 0 2px #ffc664;
}
.key {
  display: flex;
  align-items: center;
  gap: 6px;
}
.key::before {
  content: "";
  width: 11px;
  height: 11px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
@media (max-width: 360px) {
  .number-row {
    gap: 2px;
  }
}
</style>
