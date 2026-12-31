<script setup lang="ts">
import { maskNumberOptions } from '@robonen/vue';
import { ref } from 'vue';
import { MaskedInputClear, MaskedInputInput, MaskedInputRoot } from './index';

const phone = ref('');
const amount = ref('1250.50');
const currencyMask = maskNumberOptions({
  thousandSeparator: ',',
  precision: 2,
  prefix: '$',
});
</script>

<template>
  <div class="demo-card flex w-full max-w-sm flex-col gap-5 p-5 text-fg">
    <div class="flex flex-col gap-1.5">
      <label for="demo-phone" class="demo-label">
        Phone (unmasked v-model)
      </label>
      <MaskedInputRoot
        id="demo-phone"
        v-model="phone"
        mask="+1 (###) ###-####"
        value-mode="unmasked"
        clear-on-escape
        class="flex items-center gap-1.5 rounded-lg border border-border bg-bg px-3 py-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-ring data-[complete]:border-emerald-500"
        v-slot="{ complete, masked }"
      >
        <MaskedInputInput
          placeholder="+1 (555) 123-4567"
          inputmode="tel"
          class="w-full bg-transparent font-mono text-sm text-fg placeholder:text-fg-subtle outline-none"
        />
        <MaskedInputClear
          aria-label="Clear phone"
          class="rounded px-1.5 py-0.5 text-xs text-fg-muted hover:bg-bg-inset hover:text-fg disabled:opacity-30"
        >
          ×
        </MaskedInputClear>
        <span class="sr-only">{{ complete ? 'Complete' : masked }}</span>
      </MaskedInputRoot>
      <span class="font-mono text-xs text-fg-muted">
        raw: {{ phone || 'empty' }}
      </span>
    </div>

    <div class="flex flex-col gap-1.5">
      <label for="demo-amount" class="demo-label">
        Currency (maskNumberOptions)
      </label>
      <MaskedInputRoot
        id="demo-amount"
        v-model="amount"
        :mask="currencyMask"
        value-mode="unmasked"
        class="flex items-center gap-1.5 rounded-lg border border-border bg-bg px-3 py-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-ring"
      >
        <MaskedInputInput
          placeholder="$0.00"
          inputmode="decimal"
          class="w-full bg-transparent font-mono text-sm text-fg placeholder:text-fg-subtle outline-none"
        />
      </MaskedInputRoot>
      <span class="font-mono text-xs text-fg-muted">
        unmasked: {{ amount || 'empty' }}
      </span>
    </div>
  </div>
</template>
