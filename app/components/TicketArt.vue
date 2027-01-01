<script setup lang="ts">
const numbers = [
  0, 13, 0, 30, 0, 52, 0, 75, 80, 2, 0, 23, 0, 42, 0, 67, 0, 87, 8, 19, 0, 37,
  0, 55, 0, 78, 0,
];
</script>
<template>
  <svg viewBox="0 0 360 224" class="art" aria-hidden="true">
    <defs>
      <pattern
        id="lines"
        width="4"
        height="4"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <path d="M0 0v4" stroke="#a3b8f5" stroke-width="1.5" />
      </pattern>
      <path
        id="paper"
        d="M0 0H268V57a9 9 0 0 0 0 18V132H0V75a9 9 0 0 0 0-18Z"
      />
    </defs>
    <g transform="rotate(9 180 110) translate(49 41)" class="back">
      <use href="#paper" fill="#204edb" />
      <rect
        x="12"
        y="10"
        width="244"
        height="112"
        stroke="white"
        fill="url(#lines)"
      />
    </g>
    <g transform="rotate(-8 180 110) translate(40 43)" class="front">
      <use href="#paper" stroke="#1b3577" fill="#fffdf5" stroke-width="1.5" />
      <g fill="#183781" font-weight="900">
        <text x="14" y="24" font-size="16" letter-spacing="2">TOMBOLA</text>
        <text x="253" y="24" font-size="13" text-anchor="end">N° 26</text>
        <path d="M116 19h80" stroke="currentColor" stroke-dasharray="2 3" />
      </g>
      <g
        v-for="(n, k) in numbers"
        :key="k"
        :transform="
          'translate(' +
          (12.5 + (k % 9) * 27) +
          ' ' +
          (34 + Math.floor(k / 9) * 29) +
          ')'
        "
      >
        <rect
          width="27"
          height="29"
          :fill="n ? 'none' : 'url(#lines)'"
          stroke="#254892"
          stroke-width=".9"
        />
        <circle
          v-if="n === 13 || n === 42 || n === 55"
          cx="13.5"
          cy="14.5"
          r="12"
          fill="var(--orange)"
        />
        <text
          v-if="n"
          x="13.5"
          y="20.5"
          text-anchor="middle"
          fill="#112859"
          font-weight="850"
          font-size="17"
        >
          {{ n }}
        </text>
      </g>
    </g>
    <g
      v-for="(ball, i) in [90, 8]"
      :key="ball"
      :transform="
        i
          ? 'translate(39 34) rotate(-17) scale(.7)'
          : 'translate(296 169) rotate(13)'
      "
      class="token"
    >
      <circle cy="4" r="36" :fill="i ? '#133484' : '#cb481b'" />
      <circle r="36" :fill="i ? '#2655e9' : 'var(--orange)'" />
      <circle r="29" fill="#fffdf5" />
      <circle r="25" fill="none" stroke="currentColor" stroke-width="1.3" />
      <text
        text-anchor="middle"
        y="11"
        font-size="32"
        font-weight="900"
        letter-spacing="-1"
      >
        {{ ball }}
      </text>
    </g>
  </svg>
</template>
<style scoped>
.art {
  width: 100%;
  overflow: visible;
}
.front,
.back,
.token {
  filter: drop-shadow(0 6px 5px #11285928);
}
</style>
