<script setup lang="ts">
import { ref } from 'vue';
import { FieldError, FieldLabel, FieldRoot } from '../field';
import { FormReset, FormRoot, FormSubmit } from './index';

const submitted = ref<string | null>(null);
</script>

<template>
  <FormRoot
    :initial-values="{ name: '', email: '' }"
    class="demo-card flex w-full max-w-sm flex-col gap-4 p-5 text-fg"
    @submit="vals => submitted = JSON.stringify(vals)"
  >
    <FieldRoot
      name="name"
      required
      :validate="v => String(v ?? '').trim().length >= 2 || 'Name must be at least 2 characters'"
      class="flex flex-col gap-1.5"
      v-slot="{ control, field }"
    >
      <FieldLabel class="text-xs font-semibold text-fg">
        Name
      </FieldLabel>
      <input
        :value="field?.value.value"
        v-bind="control"
        placeholder="Ada Lovelace"
        class="demo-input data-[invalid]:border-red-500 data-[invalid]:focus:ring-red-500/30"
        @input="e => field && (field.value.value = (e.target as HTMLInputElement).value)"
      >
      <FieldError class="text-xs font-medium text-red-600 dark:text-red-400" />
    </FieldRoot>

    <FieldRoot
      name="email"
      :validate="v => !v || String(v).includes('@') || 'Enter a valid email address'"
      class="flex flex-col gap-1.5"
      v-slot="{ control, field }"
    >
      <FieldLabel class="text-xs font-semibold text-fg">
        Email <span class="font-normal text-fg-subtle">(optional)</span>
      </FieldLabel>
      <input
        :value="field?.value.value"
        v-bind="control"
        type="email"
        placeholder="ada@analytical.org"
        class="demo-input data-[invalid]:border-red-500 data-[invalid]:focus:ring-red-500/30"
        @input="e => field && (field.value.value = (e.target as HTMLInputElement).value)"
      >
      <FieldError class="text-xs font-medium text-red-600 dark:text-red-400" />
    </FieldRoot>

    <div class="flex items-center gap-2 pt-1">
      <FormSubmit class="demo-btn-primary text-xs">
        Submit
      </FormSubmit>
      <FormReset class="demo-btn text-xs">
        Reset
      </FormReset>
    </div>

    <div v-if="submitted" class="rounded-lg border border-border bg-bg-subtle px-3 py-2 font-mono text-xs text-fg-muted">
      Submitted: {{ submitted }}
    </div>
  </FormRoot>
</template>
