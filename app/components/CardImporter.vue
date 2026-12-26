<script setup lang="ts">
import { blank, invalidCell, problem, type Card } from "../lib/game";
import { demo } from "../lib/demo";
import type { Detection, recognize } from "../lib/ocr";
const emit = defineEmits<{ save: [cards: Card[]] }>();
interface Draft {
  id: number;
  name: string;
  cells: Card;
  uncertain: number[];
}
const drafts = ref<Draft[]>([]);
const photos = shallowRef<
  { canvas: HTMLCanvasElement; scan: ReturnType<typeof recognize> }[]
>([]);
const busy = ref(false),
  message = ref("");
const valid = computed(
  () => drafts.value.length > 0 && drafts.value.every((d) => !problem(d.cells)),
);
let seq = 0;
function add(name: string, card?: Detection) {
  drafts.value.push({
    id: ++seq,
    name: name + (card?.slider ? " · Tombolissima" : ""),
    cells: card?.v.slice() ?? blank(),
    uncertain: card?.uncertain?.slice() ?? [],
  });
}
function edit(d: Draft, k: number, e: Event) {
  const value = (e.target as HTMLInputElement).value;
  d.cells[k] = !value ? 0 : /^[1-9]\d?$/.test(value) ? Number(value) : -1;
  d.uncertain = d.uncertain.filter((i) => i !== k);
}
function clear() {
  photos.value = [];
  drafts.value = [];
  message.value = "";
}
function save() {
  if (valid.value) {
    emit(
      "save",
      drafts.value.map((d) => d.cells.slice()),
    );
    clear();
  }
}
async function read(blob: Blob) {
  const img = new Image(),
    url = URL.createObjectURL(blob);
  try {
    await new Promise<void>((ok, fail) => {
      img.onload = () => ok();
      img.onerror = fail;
      img.src = url;
    });
    const canvas = document.createElement("canvas"),
      s = Math.min(1, 1750 / Math.max(img.width, img.height));
    canvas.width = img.width * s;
    canvas.height = img.height * s;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const { recognize } = await import("../lib/ocr");
    const scan = recognize(ctx.getImageData(0, 0, canvas.width, canvas.height));
    const id = photos.value.length + 1;
    photos.value = [...photos.value, { canvas, scan }];
    scan.cards.forEach((card, i) => add("Foto " + id + " · " + (i + 1), card));
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function load(e?: Event) {
  if (busy.value) return;
  const input = e?.target as HTMLInputElement | undefined;
  busy.value = true;
  const before = drafts.value.length;
  let errors = 0;
  try {
    const files = input ? Array.from(input.files ?? []) : [await demo()];
    for (const [i, file] of files.entries()) {
      message.value = "Lettura foto " + (i + 1) + " di " + files.length + "…";
      try {
        await read(file);
      } catch {
        errors++;
      }
    }
    const count = drafts.value.length - before;
    message.value =
      (count
        ? "Cartelle rilevate: " + count + "."
        : errors === files.length
          ? ""
          : "Nessuna cartella rilevata. Seleziona la griglia sulla foto.") +
      (errors
        ? " Foto non leggibili: " + errors + ". Prova con un JPEG o PNG."
        : "");
  } catch {
    message.value = "Impossibile leggere l’immagine.";
  } finally {
    busy.value = false;
    if (input) input.value = "";
  }
}
</script>
<template>
  <div class="bar">
    <label class="primary"
      >Scatta foto<input
        hidden
        type="file"
        accept="image/*"
        capture="environment"
        :disabled="busy"
        @change="load"
    /></label>
    <label
      >Galleria<input
        hidden
        type="file"
        multiple
        accept="image/*"
        :disabled="busy"
        @change="load"
    /></label>
    <button :disabled="busy" @click="add('Manuale')">+ Manuale</button>
  </div>
  <p>
    Fotografa le cartelle dall’alto, dritte, ben illuminate e separate. Le foto
    restano sul dispositivo.
  </p>
  <button :disabled="busy" @click="load()">Prova con 2 cartelle</button>
  <p id="notice" role="status">{{ message }}</p>
  <section v-if="photos.length || drafts.length">
    <h2>Controlla le cartelle</h2>
    <div v-for="(p, i) in photos" :key="i">
      <p>
        Foto {{ i + 1 }} · {{ p.scan.cards.length }} rilevate. Se manca una
        cartella, trascina da un angolo della griglia a quello opposto.
      </p>
      <PhotoSelection
        v-bind="p"
        @select="(card) => add('Foto ' + (i + 1) + ' · selezione', card)"
      />
    </div>
    <p>
      Controlla le cifre, soprattutto quelle con bordo giallo. Tocca una casella
      per correggerla. Inserisci 5 numeri per riga in ordine di decina.
    </p>
    <article v-for="(d, i) in drafts" :key="d.id">
      <div class="top">
        <b>{{ d.name }}</b
        ><button :disabled="busy" @click="drafts.splice(i, 1)">Escludi</button>
      </div>
      <div class="grid">
        <input
          v-for="(n, k) in d.cells"
          :key="k"
          :value="n > 0 ? n : ''"
          :class="{
            bad: invalidCell(d.cells, k),
            check: d.uncertain.includes(k),
          }"
          inputmode="numeric"
          maxlength="2"
          :aria-label="
            'Riga ' + (1 + Math.floor(k / 9)) + ' colonna ' + (1 + (k % 9))
          "
          @focus="($event.target as HTMLInputElement).select()"
          @input="edit(d, k, $event)"
        />
      </div>
      <small>{{ problem(d.cells) || "Formato valido" }}</small>
    </article>
    <div class="bar">
      <button class="primary" :disabled="busy || !valid" @click="save">
        Aggiungi ({{ drafts.length }})</button
      ><button :disabled="busy" @click="clear">Annulla</button>
    </div>
  </section>
</template>
