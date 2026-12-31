<script setup lang="ts">
import { ref } from 'vue';
import { RatingItem, RatingRoot } from './index';

const score = ref(3.5);
const labels = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
</script>

<template>
  <div class="demo-card flex flex-col gap-3 p-5 text-fg">
    <div class="flex items-center justify-between gap-6">
      <span class="demo-label">Product rating</span>
      <span class="demo-badge font-mono tabular-nums">{{ score }} / 5</span>
    </div>

    <RatingRoot
      v-slot="{ items }"
      v-model="score"
      aria-label="Product rating"
      :max="5"
      allow-half
      class="inline-flex items-center gap-1"
    >
      <RatingItem
        v-for="i in items"
        :key="i"
        v-slot="{ state }"
        :index="i"
        class="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg select-none transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <svg class="size-6" viewBox="0 0 24 24" aria-hidden="true">
          <defs v-if="state === 'half'">
            <linearGradient :id="`half-star-${i}`" x1="0" x2="1" y1="0" y2="0">
              <stop offset="50%" stop-color="#f59e0b" />
              <stop offset="50%" stop-color="transparent" />
            </linearGradient>
          </defs>
          <path
            d="M12 2.5l2.94 5.95 6.56.96-4.75 4.63 1.12 6.54L12 17.49l-5.87 3.09 1.12-6.54L2.5 9.41l6.56-.96L12 2.5z"
            :fill="state === 'full' ? '#f59e0b' : state === 'half' ? `url(#half-star-${i})` : 'none'"
            :stroke="state === 'empty' ? 'var(--border-strong)' : '#f59e0b'"
            stroke-width="1.6"
            stroke-linejoin="round"
          />
        </svg>
      </RatingItem>
    </RatingRoot>

    <div class="text-xs text-fg-muted">
      {{ score > 0 ? labels[Math.min(labels.length - 1, Math.ceil(score) - 1)] : 'Click a star or use arrow keys' }}
    </div>
  </div>
</template>
