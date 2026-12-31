<script setup lang="ts">defineProps<{
  kind: string;
  size?: 'sm' | 'md';
}>();

const kindLabels: Record<string, string> = {
  function: 'fn',
  class: 'C',
  interface: 'I',
  type: 'T',
  enum: 'E',
  variable: 'V',
  component: '◇',
  guide: '¶',
};
</script>

<template>
  <span
    :class="[
      'inline-flex items-center justify-center rounded font-mono font-medium shrink-0 border',
      kind === 'component'
        ? 'border-border-strong bg-accent-subtle text-fg'
        : 'border-border bg-bg-inset text-fg-muted',
      size === 'sm' ? 'w-5 h-5 text-[10px]' : 'w-6 h-6 text-xs',
    ]"
    :title="kind"
  >
    {{ kindLabels[kind] ?? '?' }}
  </span>
</template>
