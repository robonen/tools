<script setup lang="ts">
import { reactive } from 'vue';
import { reactiveOmit } from './index';

const user = reactive({
  name: 'Ada Lovelace',
  email: 'ada@analytical.engine',
  role: 'admin',
  token: 'sk_live_8f2a91c3',
  active: true,
});

// Omit listed keys — stays reactive as the source changes.
const safeUser = reactiveOmit(user, 'token', ['email']);

// Predicate form — drop every boolean field.
const noFlags = reactiveOmit(user, value => typeof value === 'boolean');

const roles = ['admin', 'editor', 'viewer'] as const;
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="demo-card space-y-3 p-4">
      <p class="demo-label">
        Source object
      </p>

      <label class="flex flex-col gap-1">
        <span class="text-xs font-medium text-fg-muted">name</span>
        <input
          v-model="user.name"
          class="demo-input"
        >
      </label>

      <div class="flex items-center justify-between gap-3">
        <span class="text-xs font-medium text-fg-muted">role</span>
        <div class="flex gap-1.5">
          <button
            v-for="r in roles"
            :key="r"
            type="button"
            class="rounded-md border px-2 py-0.5 text-xs font-medium transition cursor-pointer"
            :class="user.role === r
              ? 'border-transparent bg-accent text-accent-fg'
              : 'border-border bg-bg-inset text-fg-muted hover:border-border-strong'"
            @click="user.role = r"
          >
            {{ r }}
          </button>
        </div>
      </div>

      <label class="flex items-center justify-between gap-3">
        <span class="text-xs font-medium text-fg-muted">active</span>
        <button
          type="button"
          class="relative h-5 w-9 cursor-pointer rounded-full border transition"
          :class="user.active ? 'border-transparent bg-accent' : 'border-border-strong bg-bg-inset'"
          role="switch"
          :aria-checked="user.active"
          @click="user.active = !user.active"
        >
          <span
            class="absolute top-0.5 size-3.5 rounded-full shadow-xs transition-all"
            :class="user.active
              ? 'left-4.5 bg-accent-fg'
              : 'left-0.5 bg-white ring-1 ring-black/10 dark:bg-fg dark:ring-0'"
          />
        </button>
      </label>
    </div>

    <div class="demo-card p-4">
      <div class="mb-2.5 flex items-center justify-between">
        <p class="demo-label">
          Omit <code class="font-mono text-fg">token</code>, <code class="font-mono text-fg">email</code>
        </p>
        <span class="demo-badge font-mono">{{ Object.keys(safeUser).length }} keys</span>
      </div>
      <dl class="divide-y divide-border rounded-lg border border-border bg-bg-inset px-3 font-mono text-xs">
        <div
          v-for="(val, key) in safeUser"
          :key="key"
          class="flex items-center justify-between gap-3 py-1.5"
        >
          <dt class="text-fg-muted">{{ key }}</dt>
          <dd class="truncate font-medium text-fg">{{ String(val) }}</dd>
        </div>
      </dl>
    </div>

    <div class="demo-card p-4">
      <div class="mb-2.5 flex items-center justify-between">
        <p class="demo-label">
          Predicate: drop booleans
        </p>
        <span class="demo-badge font-mono">{{ Object.keys(noFlags).length }} keys</span>
      </div>
      <dl class="divide-y divide-border rounded-lg border border-border bg-bg-inset px-3 font-mono text-xs">
        <div
          v-for="(val, key) in noFlags"
          :key="key"
          class="flex items-center justify-between gap-3 py-1.5"
        >
          <dt class="text-fg-muted">{{ key }}</dt>
          <dd class="truncate font-medium text-fg">{{ String(val) }}</dd>
        </div>
      </dl>
    </div>
  </div>
</template>
