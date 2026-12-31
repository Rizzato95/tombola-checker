<script setup lang="ts">
defineProps<{ name: string; lines: string[] }>();
const emit = defineEmits<{ finish: [] }>();
let timer: number;
onMounted(() => {
  timer = window.setTimeout(() => emit("finish"), 3200);
});
onUnmounted(() => window.clearTimeout(timer));
</script>

<template>
  <!-- The existing live region already announces all winning cards. -->
  <div class="prize-toast" aria-hidden="true">
    <div class="medal">
      <svg
        viewBox="0 0 32 32"
        width="30"
        height="30"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path
          d="M9 5h14v6c0 6-3 9-7 9s-7-3-7-9zM9 8H4c0 6 3 8 7 8M23 8h5c0 6-3 8-7 8M16 20v6m-5 1h10"
        />
      </svg>
      <i v-for="i in 6" :key="i" :style="{ '--angle': i * 60 + 'deg' }">✦</i>
    </div>
    <div>
      <strong>{{ name }}!</strong>
      <div v-for="line in lines.slice(0, 3)" :key="line">{{ line }}</div>
      <div v-if="lines.length > 3">+ {{ lines.length - 3 }} in parità</div>
    </div>
  </div>
</template>

<style scoped>
.prize-toast {
  position: fixed;
  top: calc(env(safe-area-inset-top, 0px) + 14px);
  left: 0;
  right: 0;
  margin: auto;
  z-index: 900;
  pointer-events: none;
  width: fit-content;
  max-width: calc(100vw - 24px);
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 13px 26px 13px 18px;
  background: linear-gradient(115deg, #07594a, #103c36);
  color: #fff9e9;
  border-radius: 20px;
  border: 1px solid #ffdc79;
  box-shadow: 0 7px 22px #092b2838;
  font: 600 14px/1.45 system-ui;
  animation: prize-in 3.2s both;
}
strong {
  font:
    bold 26px/1.1 Georgia,
    serif;
  color: #ffdf8a;
  display: block;
  margin-bottom: 3px;
}
.medal {
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: linear-gradient(140deg, #fff1ad, #f7b947);
  color: #674312;
  box-shadow: 0 0 0 3px #ffc44d35;
  animation: medal-in 0.55s 0.12s both;
}
i {
  position: absolute;
  color: #ffdf80;
  font: 15px/1 system-ui;
  animation: spark 0.85s 0.29s both;
}
@keyframes prize-in {
  0% {
    opacity: 0;
    transform: translateY(-28px) scale(0.93);
  }
  10% {
    opacity: 1;
    transform: translateY(3px) scale(1.02);
  }
  15%,
  86% {
    opacity: 1;
    transform: none;
  }
  100% {
    opacity: 0;
    transform: translateY(-12px);
  }
}
@keyframes medal-in {
  0% {
    transform: rotate(-25deg) scale(0.5);
  }
  65% {
    transform: rotate(8deg) scale(1.13);
  }
  100% {
    transform: none;
  }
}
@keyframes spark {
  0% {
    opacity: 0;
    transform: rotate(var(--angle)) translateY(-17px) scale(0.3);
  }
  35% {
    opacity: 1;
    transform: rotate(var(--angle)) translateY(-29px);
  }
  100% {
    opacity: 0;
    transform: rotate(var(--angle)) translateY(-39px) scale(0.25);
  }
}
@media (prefers-reduced-motion: reduce) {
  .prize-toast,
  .medal {
    animation: none;
  }
  i {
    display: none;
  }
}
</style>
