<script setup lang="ts">
defineProps<{ name: string; winners: number[] }>();
const emit = defineEmits<{ finish: [] }>();
const canvas = ref<HTMLCanvasElement>();
let frame = 0;
let timeout: number;
const colors = [
  "#ffce45",
  "#ff5e55",
  "#29d6a2",
  "#79b6ff",
  "#f77bc0",
  "#fff2c2",
  "#9266ee",
];

function burst(surface: HTMLCanvasElement) {
  const ctx = surface.getContext("2d");
  if (!ctx) return;
  const w = surface.clientWidth,
    h = surface.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  surface.width = w * ratio;
  surface.height = h * ratio;
  ctx.scale(ratio, ratio);
  const pieces = Array.from({ length: w < 600 ? 140 : 240 }, (_, i) => {
    const side = i % 2;
    const speed = 0.8 + Math.random() * 0.95;
    return {
      side,
      delay: Math.floor((i % 6) / 2) * 0.34 + Math.random() * 0.15,
      vx: (side ? -1 : 1) * (0.12 + Math.random() * 0.67),
      vy: speed,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 16,
      size: 5 + Math.random() * 6,
      color: colors[i % colors.length],
      round: i % 5 === 0,
    };
  });
  const start = performance.now();
  function paint(now: number) {
    if (!ctx) return;
    const elapsed = (now - start) / 1000;
    ctx.clearRect(0, 0, w, h);
    for (const p of pieces) {
      const t = elapsed - p.delay;
      if (t < 0) continue;
      // Gravity pulls each piece down while horizontal drag slows the initial burst.
      const x =
        w * (p.side + p.vx * (1 - Math.exp(-1.35 * t))) +
        16 * Math.sin(p.phase + t * 5);
      const y = h * (0.78 - p.vy * t + 0.62 * t * t);
      if (y > h + 20 || y < -20) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.phase + p.spin * t);
      ctx.scale(1, 0.15 + 0.85 * Math.abs(Math.cos(t * 7 + p.phase)));
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else
        ctx.fillRect(
          -p.size * 0.42,
          -p.size * 0.85,
          p.size * 0.84,
          p.size * 1.7,
        );
      ctx.restore();
    }
    if (elapsed < 4) frame = requestAnimationFrame(paint);
  }
  frame = requestAnimationFrame(paint);
}
onMounted(() => {
  timeout = window.setTimeout(() => emit("finish"), 4200);
  if (
    canvas.value &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    burst(canvas.value);
});
onUnmounted(() => {
  cancelAnimationFrame(frame);
  window.clearTimeout(timeout);
});
</script>
<template>
  <div class="celebration" aria-hidden="true">
    <canvas ref="canvas" />
    <div class="ticket">
      <div class="stars">✦　★　✦</div>
      <strong>{{ name }}!</strong>
      <div class="winners">
        {{ winners.length === 1 ? "Cartella" : "Cartelle" }}
        {{ winners.join(" · ") }}
      </div>
    </div>
  </div>
</template>
<style scoped>
.celebration {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 1000;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: radial-gradient(ellipse at center, #07332855, transparent 72%);
  animation: fade 4.2s both;
}
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: 0;
}
.ticket {
  position: relative;
  text-align: center;
  padding: 1.1rem 2rem 1.5rem;
  color: #fff9e6;
  background: var(--blue);
  border: 4px solid #fff2cb;
  outline: 1px solid #ffe39c;
  outline-offset: -10px;
  border-radius: 28px;
  box-shadow: 0 12px 45px #082c2860;
  max-width: 90vw;
  animation: pop 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.stars {
  color: #fff2cb;
  font-size: 21px;
}
strong {
  display: block;
  font:
    bold clamp(30px, 10.5vw, 76px)/1.13 var(--font),
    serif;
  letter-spacing: -0.04em;
  text-shadow: 0 3px #122858;
}
.winners {
  margin-top: 8px;
  font-size: 17px;
  font-weight: 700;
  color: #fff2cb;
  max-height: 24vh;
  overflow: hidden;
}
@keyframes pop {
  from {
    transform: scale(0.35) rotate(-8deg);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}
@keyframes fade {
  0%,
  85% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .ticket,
  .celebration {
    animation: none;
  }
}
</style>
