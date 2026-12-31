<script setup lang="ts">defineProps<{
  label: string;
  variant?: 'since' | 'test' | 'demo' | 'wip' | 'neutral';
}>();

const variantClasses: Record<string, string> = {
  since: 'bg-bg-inset text-fg-muted border border-border',
  neutral: 'bg-bg-inset text-fg-muted border border-border',
  test: 'bg-accent-subtle text-fg border border-border-strong',
  demo: 'bg-accent-subtle text-fg border border-border-strong',
  wip: 'bg-bg-inset text-fg-subtle border border-border',
};
</script>

<template>
  <span
    :class="[
      'inline-flex items-center px-1.5 py-0.5 font-mono text-[10px] font-medium rounded leading-none h-4.5 lowercase',
      variantClasses[variant ?? 'since'],
    ]"
  >
    {{ label }}
  </span>
</template>
