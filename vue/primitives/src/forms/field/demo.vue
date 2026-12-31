<script setup lang="ts">
import { computed, ref } from 'vue';
import { FieldDescription, FieldError, FieldLabel, FieldRoot } from './index';

const email = ref('invalid-email');
const error = computed(() => (email.value.includes('@') ? undefined : 'Enter a valid email address.'));
</script>

<template>
  <FieldRoot
    name="email"
    required
    :error="error"
    class="demo-card flex w-full max-w-sm flex-col gap-1.5 p-5 text-fg"
    v-slot="{ control }"
  >
    <div class="flex items-center justify-between">
      <FieldLabel class="text-xs font-semibold text-fg">
        Email address
      </FieldLabel>
      <span
        class="font-mono text-[11px]"
        :class="error ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'"
      >
        {{ error ? 'invalid' : 'valid' }}
      </span>
    </div>
    <input
      v-model="email"
      v-bind="control"
      type="email"
      placeholder="you@domain.com"
      class="demo-input data-[invalid]:border-red-500 data-[invalid]:focus:ring-red-500/30"
    >
    <FieldDescription class="text-xs text-fg-muted">
      We only use this for account alerts.
    </FieldDescription>
    <FieldError class="text-xs font-medium text-red-600 dark:text-red-400" />
  </FieldRoot>
</template>
