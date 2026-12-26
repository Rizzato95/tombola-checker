<script setup lang="ts">
import type { Detection, recognize } from "../lib/ocr";
const props = defineProps<{
  canvas: HTMLCanvasElement;
  scan: ReturnType<typeof recognize>;
}>();
const emit = defineEmits<{ select: [card: Detection] }>();
const preview = ref<HTMLCanvasElement>();
type Point = { x: number; y: number };
let start: Point | undefined;
function draw(end?: Point) {
  const c = preview.value!,
    ctx = c.getContext("2d")!;
  ctx.drawImage(props.canvas, 0, 0);
  const size = Math.max(15, c.width / 32);
  ctx.lineWidth = size / 8;
  ctx.strokeStyle = "#00ae85";
  ctx.font = "bold " + size + "px sans-serif";
  props.scan.cards.forEach(({ x, y, w, h }, i) => {
    const l = Math.max(0, x - w / 2),
      t = Math.max(0, y - h / 2);
    ctx.strokeRect(l, t, w, h);
    ctx.fillStyle = "#09644f";
    ctx.fillRect(l, t, size * 1.6, size * 1.2);
    ctx.fillStyle = "white";
    ctx.fillText(String(i + 1), l + 2, t + size);
  });
  if (start && end)
    ctx.strokeRect(start.x, start.y, end.x - start.x, end.y - start.y);
}
onMounted(() => draw());
function point(e: PointerEvent) {
  const c = preview.value!,
    r = c.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * c.width) / r.width,
    y: ((e.clientY - r.top) * c.height) / r.height,
  };
}
function move(e: PointerEvent) {
  if (start) draw(point(e));
}
function down(e: PointerEvent) {
  preview.value!.setPointerCapture(e.pointerId);
  start = point(e);
}
function cancel() {
  start = undefined;
  draw();
}
function up(e: PointerEvent) {
  if (!start) return;
  const { x, y } = point(e),
    w = Math.abs(x - start.x),
    h = Math.abs(y - start.y);
  if (w >= 80 && h >= 30)
    emit(
      "select",
      props.scan.select(Math.min(x, start.x), Math.min(y, start.y), w, h),
    );
  cancel();
}
</script>
<template>
  <canvas
    ref="preview"
    :width="canvas.width"
    :height="canvas.height"
    @pointerdown="down"
    @pointermove="move"
    @pointercancel="cancel"
    @pointerup="up"
  />
</template>
