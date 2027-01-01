<script setup lang="ts">
import {
  UserRound,
  Users,
  Link2,
  ArrowLeft,
  Grid3X3,
  Tickets,
} from "@lucide/vue";
defineProps<{ busy: boolean; error: string }>();
const emit = defineEmits<{
  solo: [];
  create: [caller: boolean];
  join: [input: string];
  clear: [];
}>();
const step = ref<"home" | "join" | "create">("home");
const invite = ref("");
function go(to: typeof step.value) {
  emit("clear");
  step.value = to;
}
</script>
<template>
  <main>
    <header class="mast">
      <h1>Tombola<span>Checker</span></h1>
      <button v-if="step !== 'home'" :disabled="busy" @click="go('home')">
        <ArrowLeft /> Indietro
      </button>
    </header>
    <section class="start">
      <TicketArt />
      <div>
        <template v-if="step === 'home'">
          <h2>Come vuoi giocare?</h2>
          <p>
            Segui le tue cartelle o gioca insieme agli altri, ognuno dal suo
            telefono.
          </p>
          <div class="sources lobby">
            <button class="primary" @click="emit('solo')">
              <UserRound />Giocatore singolo
            </button>
            <button @click="go('create')"><Users />Crea partita</button>
            <button @click="go('join')"><Link2 />Unisciti a una partita</button>
          </div>
        </template>
        <template v-else-if="step === 'create'">
          <h2>Scegli il tuo ruolo</h2>
          <p>
            Il tomboliere segna le estrazioni sul tabellone. I giocatori le
            ricevono sulle cartelle.
          </p>
          <div class="sources lobby">
            <button
              class="primary"
              :disabled="busy"
              @click="emit('create', true)"
            >
              <Grid3X3 />Faccio il tomboliere
            </button>
            <button :disabled="busy" @click="emit('create', false)">
              <Tickets />Gioco con le cartelle
            </button>
          </div>
        </template>
        <form v-else @submit.prevent="emit('join', invite)">
          <h2>Entra in partita</h2>
          <p>
            Incolla il link che hai ricevuto oppure aprilo direttamente dal
            messaggio.
          </p>
          <div class="sources lobby">
            <input
              v-model.trim="invite"
              placeholder="Link della partita"
              aria-label="Link della partita"
              required
              autocapitalize="off"
              autocomplete="off"
            />
            <button class="primary" :disabled="busy"><Link2 />Entra</button>
          </div>
        </form>
        <p v-if="busy" role="status">Connessione in corso…</p>
        <p v-if="error" role="alert">{{ error }}</p>
      </div>
    </section>
  </main>
</template>
<style scoped>
.lobby {
  grid-template-columns: 1fr;
}
input {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 14px;
}
</style>
