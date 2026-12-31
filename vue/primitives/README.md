# @robonen/primitives

Accessible, headless UI primitives, canvas/media editors, and renderer-agnostic composables for Vue 3.5+ and Vue 3.6 Vapor, with an opt-in Agent Bridge.

## Install

```bash
pnpm add @robonen/primitives
```

## Entry points

- `@robonen/primitives` — VDOM components + headless L2 composables (`useDialog`, `useSelect`, `useTabs`, `useSlider`, `useFlow`, …)
- `@robonen/primitives/vapor` — native Vue 3.6 Vapor components (with SSR node condition) sharing contexts with VDOM
- `@robonen/primitives/agent` — zero-overhead semantic Agent Bridge (`createAgent`, `snapshot`, `query`, `act`, WebMCP tools)

## Usage

```vue
<script setup lang="ts">
import { SwitchRoot, SwitchThumb } from '@robonen/primitives';
import { ref } from 'vue';

const enabled = ref(true);
</script>

<template>
  <SwitchRoot v-model="enabled">
    <SwitchThumb />
  </SwitchRoot>
</template>
```
